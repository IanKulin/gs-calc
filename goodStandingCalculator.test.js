const { describe, it } = require('node:test');
const assert = require('node:assert');
const { parseDate, addWeeks, calculateGoodStanding } = require('./goodStandingCalculator.js');

describe('Good Standing Calculator', () => {
    describe('parseDate', () => {
        it('should parse date format correctly', () => {
            const date1 = parseDate('2/9/2025 16:04');
            assert.equal(date1.getFullYear(), 2025);
            assert.equal(date1.getMonth(), 8); // September (0-indexed)
            assert.equal(date1.getDate(), 2);

            const date2 = parseDate('26/8/2025 15:10');
            assert.equal(date2.getFullYear(), 2025);
            assert.equal(date2.getMonth(), 7); // August (0-indexed)
            assert.equal(date2.getDate(), 26);
        });
    });

    describe('addWeeks', () => {
        it('should add weeks correctly', () => {
            const baseDate = new Date('2025-09-01');
            const result = addWeeks(baseDate, 2);
            assert.equal(result.getDate(), 15);
        });

        it('should subtract weeks with negative input', () => {
            const baseDate = new Date('2025-09-15');
            const result = addWeeks(baseDate, -2);
            assert.equal(result.getDate(), 1);
        });
    });

    describe('calculateGoodStanding', () => {
        const sampleData = [
            {
                "Entry Id": "2179",
                "Name": "DOE- Major Form",
                "Students": "Rey STAR",
                "Date Created": "3/9/2025 11:49"
            },
            {
                "Entry Id": "2083",
                "Name": "DOE- Major Form", 
                "Students": "Rey STAR",
                "Date Created": "26/8/2025 14:01"
            },
            {
                "Entry Id": "2031",
                "Name": "DOE- Major Form",
                "Students": "Rey STAR", 
                "Date Created": "20/8/2025 13:17"
            },
            {
                "Entry Id": "1926",
                "Name": "DOE - Behaviour of Concern",
                "Students": "Rey STAR",
                "Date Created": "7/8/2025 14:51"
            },
            {
                "Entry Id": "1910", 
                "Name": "DOE- Major Form",
                "Students": "Rey STAR",
                "Date Created": "5/8/2025 13:26"
            }
        ];

        it('should identify students with 3+ majors as at risk', () => {
            // Reference date: 3rd September 2025
            const referenceDate = new Date('2025-09-03');
            const result = calculateGoodStanding(sampleData, referenceDate);
            
            assert.equal(result.length, 1);
            assert.equal(result[0].name, 'Rey STAR');
            assert.equal(result[0].majorCount, 4); // 4 major forms (ignoring behaviour of concern)
        });

        it('should ignore Behaviour of Concern records', () => {
            const dataWithOnlyBehaviourOfConcern = [
                {
                    "Name": "DOE - Behaviour of Concern",
                    "Students": "Test STUDENT",
                    "Date Created": "1/9/2025 10:00"
                },
                {
                    "Name": "DOE - Behaviour of Concern", 
                    "Students": "Test STUDENT",
                    "Date Created": "2/9/2025 10:00"
                },
                {
                    "Name": "DOE - Behaviour of Concern",
                    "Students": "Test STUDENT",
                    "Date Created": "3/9/2025 10:00"
                }
            ];

            const referenceDate = new Date('2025-09-03');
            const result = calculateGoodStanding(dataWithOnlyBehaviourOfConcern, referenceDate);
            
            assert.equal(result.length, 0);
        });

        it('should treat suspensions as 3 majors', () => {
            const dataWithSuspension = [
                {
                    "Name": "DOE - Suspension",
                    "Students": "Test STUDENT", 
                    "Date Created": "1/9/2025 10:00"
                }
            ];

            const referenceDate = new Date('2025-09-03');
            const result = calculateGoodStanding(dataWithSuspension, referenceDate);
            
            assert.equal(result.length, 1);
            assert.equal(result[0].majorCount, 3);
        });

        it('should calculate correct reinstatement date for Rey STAR', () => {
            // Reference date: 3rd September 2025
            const referenceDate = new Date('2025-09-03');
            const result = calculateGoodStanding(sampleData, referenceDate);
            
            const reyResult = result.find(s => s.name === 'Rey STAR');
            assert(reyResult);
            
            // Rey has incidents on: 5/8, 20/8, 26/8, 3/9
            // Rolling 5-week calculation:
            // - 9/9/2025 (5/8 + 5 weeks): still 4 incidents in window
            // - 24/9/2025 (20/8 + 5 weeks): still 3 incidents in window (20/8, 26/8, 3/9)  
            // - 30/9/2025 (26/8 + 5 weeks): only 2 incidents in window (26/8, 3/9) - REINSTATED
            const expectedReinstatement = new Date('2025-09-30');
            const expectedControllingIncident = new Date('2025-08-26'); // 26/8 is the controlling incident
            
            // Allow for some date calculation differences
            const daysDiff = Math.abs(reyResult.reinstatementDate.getTime() - expectedReinstatement.getTime()) / (1000 * 60 * 60 * 24);
            assert(daysDiff < 2, `Expected reinstatement around ${expectedReinstatement.toDateString()}, got ${reyResult.reinstatementDate.toDateString()}`);
            
            // Check controlling incident is correct
            const controllingDiff = Math.abs(reyResult.controllingIncident.getTime() - expectedControllingIncident.getTime()) / (1000 * 60 * 60 * 24);
            assert(controllingDiff < 1, `Expected controlling incident around ${expectedControllingIncident.toDateString()}, got ${reyResult.controllingIncident.toDateString()}`);
        });

        it('should only consider incidents within 5 weeks', () => {
            const dataWithOldIncidents = [
                {
                    "Name": "DOE- Major Form",
                    "Students": "Test STUDENT",
                    "Date Created": "1/1/2025 10:00" // Very old
                },
                {
                    "Name": "DOE- Major Form",
                    "Students": "Test STUDENT", 
                    "Date Created": "1/9/2025 10:00" // Recent
                }
            ];

            const referenceDate = new Date('2025-09-03');
            const result = calculateGoodStanding(dataWithOldIncidents, referenceDate);
            
            assert.equal(result.length, 0); // Only 1 recent major, not enough for lost standing
        });

        it('should handle students with exactly 3 majors', () => {
            const dataWithThreeMajors = [
                {
                    "Name": "DOE- Major Form",
                    "Students": "Test STUDENT",
                    "Date Created": "25/8/2025 10:00"
                },
                {
                    "Name": "DOE- Major Form", 
                    "Students": "Test STUDENT",
                    "Date Created": "1/9/2025 10:00"
                },
                {
                    "Name": "DOE- Major Form",
                    "Students": "Test STUDENT",
                    "Date Created": "3/9/2025 10:00"
                }
            ];

            const referenceDate = new Date('2025-09-03');
            const result = calculateGoodStanding(dataWithThreeMajors, referenceDate);
            
            assert.equal(result.length, 1);
            assert.equal(result[0].majorCount, 3);
        });

        it('should handle mixed suspensions and major forms', () => {
            const mixedData = [
                {
                    "Name": "DOE - Suspension",
                    "Students": "Mixed STUDENT",
                    "Date Created": "1/9/2025 10:00"
                },
                {
                    "Name": "DOE- Major Form", 
                    "Students": "Mixed STUDENT",
                    "Date Created": "2/9/2025 10:00"
                }
            ];

            const referenceDate = new Date('2025-09-03');
            const result = calculateGoodStanding(mixedData, referenceDate);
            
            assert.equal(result.length, 1);
            assert.equal(result[0].majorCount, 4); // 3 (suspension) + 1 (major) = 4
        });

        it('should handle multiple students in same dataset', () => {
            const multiStudentData = [
                {
                    "Name": "DOE- Major Form",
                    "Students": "Student A",
                    "Date Created": "1/9/2025 10:00"
                },
                {
                    "Name": "DOE- Major Form",
                    "Students": "Student A",
                    "Date Created": "2/9/2025 10:00"
                },
                {
                    "Name": "DOE- Major Form",
                    "Students": "Student A",
                    "Date Created": "3/9/2025 10:00"
                },
                {
                    "Name": "DOE- Major Form",
                    "Students": "Student B",
                    "Date Created": "1/9/2025 10:00"
                },
                {
                    "Name": "DOE- Major Form",
                    "Students": "Student B",
                    "Date Created": "2/9/2025 10:00"
                }
            ];

            const referenceDate = new Date('2025-09-03');
            const result = calculateGoodStanding(multiStudentData, referenceDate);
            
            assert.equal(result.length, 1); // Only Student A has 3+ majors
            assert.equal(result[0].name, 'Student A');
            assert.equal(result[0].majorCount, 3);
        });

        it('should ignore withdrawal records mixed with valid records', () => {
            const dataWithWithdrawals = [
                {
                    "Name": "DOE - Withdrawal",
                    "Students": "Test STUDENT",
                    "Date Created": "1/9/2025 10:00"
                },
                {
                    "Name": "DOE- Major Form",
                    "Students": "Test STUDENT",
                    "Date Created": "2/9/2025 10:00"
                },
                {
                    "Name": "DOE - Withdrawal",
                    "Students": "Test STUDENT",
                    "Date Created": "3/9/2025 10:00"
                }
            ];

            const referenceDate = new Date('2025-09-03');
            const result = calculateGoodStanding(dataWithWithdrawals, referenceDate);
            
            assert.equal(result.length, 0); // Only 1 major form, withdrawals ignored
        });

        it('should handle suspension vs major form reinstatement differences', () => {
            // Single suspension (counts as 3 majors)
            const suspensionData = [
                {
                    "Name": "DOE - Suspension",
                    "Students": "Suspension STUDENT",
                    "Date Created": "1/9/2025 10:00"
                }
            ];

            const referenceDate = new Date('2025-09-03');
            const suspensionResult = calculateGoodStanding(suspensionData, referenceDate);
            
            assert.equal(suspensionResult.length, 1);
            assert.equal(suspensionResult[0].majorCount, 3);
            
            // Reinstatement should be 5 weeks from the suspension date
            const expectedSuspensionReinstatement = new Date('2025-10-06'); // 1/9 + 5 weeks
            const suspensionDaysDiff = Math.abs(suspensionResult[0].reinstatementDate.getTime() - expectedSuspensionReinstatement.getTime()) / (1000 * 60 * 60 * 24);
            assert(suspensionDaysDiff < 2, `Suspension reinstatement expected around ${expectedSuspensionReinstatement.toDateString()}, got ${suspensionResult[0].reinstatementDate.toDateString()}`);
        });

        it('should handle exact 5-week boundary incidents', () => {
            const referenceDate = new Date('2025-09-03');
            
            const boundaryData = [
                {
                    "Name": "DOE- Major Form",
                    "Students": "Boundary STUDENT",
                    "Date Created": "31/7/2025 10:00" // Just within 5-week boundary
                },
                {
                    "Name": "DOE- Major Form",
                    "Students": "Boundary STUDENT",
                    "Date Created": "1/9/2025 10:00"
                },
                {
                    "Name": "DOE- Major Form",
                    "Students": "Boundary STUDENT",
                    "Date Created": "3/9/2025 10:00"
                }
            ];

            const result = calculateGoodStanding(boundaryData, referenceDate);
            
            assert.equal(result.length, 1);
            assert.equal(result[0].majorCount, 3); // All three should be counted
        });

        it('should exclude incidents exactly at 5-week boundary', () => {
            const referenceDate = new Date('2025-09-03');
            
            const boundaryData = [
                {
                    "Name": "DOE- Major Form",
                    "Students": "Boundary STUDENT",
                    "Date Created": "29/7/2025 10:00" // Just outside 5-week boundary
                },
                {
                    "Name": "DOE- Major Form",
                    "Students": "Boundary STUDENT",
                    "Date Created": "1/9/2025 10:00"
                },
                {
                    "Name": "DOE- Major Form",
                    "Students": "Boundary STUDENT",
                    "Date Created": "3/9/2025 10:00"
                }
            ];

            const result = calculateGoodStanding(boundaryData, referenceDate);
            
            assert.equal(result.length, 0); // Only 2 recent incidents, not enough
        });

        it('should handle empty or undefined student names gracefully', () => {
            const dataWithEmptyNames = [
                {
                    "Name": "DOE- Major Form",
                    "Students": "",
                    "Date Created": "1/9/2025 10:00"
                },
                {
                    "Name": "DOE- Major Form",
                    "Students": null,
                    "Date Created": "2/9/2025 10:00"
                },
                {
                    "Name": "DOE- Major Form",
                    "Students": "Valid STUDENT",
                    "Date Created": "3/9/2025 10:00"
                }
            ];

            const referenceDate = new Date('2025-09-03');
            const result = calculateGoodStanding(dataWithEmptyNames, referenceDate);
            
            // Should not crash and should only process records with valid student names
            assert.equal(result.length, 0); // Valid student only has 1 major
        });

        it('should handle case variations in record names', () => {
            const dataWithCaseVariations = [
                {
                    "Name": "DOE- Major Form",
                    "Students": "Case STUDENT",
                    "Date Created": "1/9/2025 10:00"
                },
                {
                    "Name": "DOE - Major Form", // Note the space difference
                    "Students": "Case STUDENT",
                    "Date Created": "2/9/2025 10:00"
                },
                {
                    "Name": "DOE- MAJOR FORM", // Different case
                    "Students": "Case STUDENT",
                    "Date Created": "3/9/2025 10:00"
                }
            ];

            const referenceDate = new Date('2025-09-03');
            const result = calculateGoodStanding(dataWithCaseVariations, referenceDate);
            
            // Current implementation should handle the first two but not the third (case sensitive)
            // This test documents current behavior - may need adjustment based on requirements
            assert.equal(result.length, 0); // Only 2 would be recognized, not enough for loss of standing
        });
    });
});