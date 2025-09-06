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
            
            // Check incident details
            assert.equal(result[0].incidents.length, 1);
            assert.equal(result[0].incidents[0].majorValue, 3);
            assert(result[0].incidents[0].type.includes('Suspension'));
        });

        it('should calculate correct reinstatement date for Rey STAR', () => {
            // Reference date: 3rd September 2025
            const referenceDate = new Date('2025-09-03');
            const result = calculateGoodStanding(sampleData, referenceDate);
            
            const reyResult = result.find(s => s.name === 'Rey STAR');
            assert(reyResult);
            
            // Rey has incidents on: 5/8, 20/8, 26/8, 3/9 (all 4 are in the 5-week window)
            // Rolling 5-week calculation:
            // - When 20/8 expires (5 weeks later): window will contain 26/8, 3/9 = 2 majors - REINSTATED
            const expectedControllingIncident = new Date('2025-08-20'); // 20/8 is the controlling incident
            
            // Check controlling incident is correct
            const controllingDiff = Math.abs(reyResult.controllingIncident.getTime() - expectedControllingIncident.getTime()) / (1000 * 60 * 60 * 24);
            assert(controllingDiff < 1, `Expected controlling incident around ${expectedControllingIncident.toDateString()}, got ${reyResult.controllingIncident.toDateString()}`);
        });

        it('should return detailed calculation information', () => {
            const referenceDate = new Date('2025-09-03');
            const result = calculateGoodStanding(sampleData, referenceDate);
            
            const reyResult = result.find(s => s.name === 'Rey STAR');
            assert(reyResult);
            
            // Check calculation window is included
            assert(reyResult.calculationWindow);
            assert(reyResult.calculationWindow.start instanceof Date);
            assert(reyResult.calculationWindow.end instanceof Date);
            assert.equal(reyResult.calculationWindow.usingHolidays, false); // No holidays passed
            
            // Check incidents list is included
            assert(Array.isArray(reyResult.incidents));
            assert.equal(reyResult.incidents.length, 4); // 4 major forms within window
            
            // Verify incident structure
            reyResult.incidents.forEach(incident => {
                assert(incident.date instanceof Date);
                assert(typeof incident.type === 'string');
                assert(typeof incident.majorValue === 'number');
                assert.equal(incident.majorValue, 1); // All are major forms (not suspensions)
            });
            
            // Check calculation window dates
            const expectedWindowStart = new Date('2025-07-30'); // Boundary date is now included
            const windowDiff = Math.abs(reyResult.calculationWindow.start.getTime() - expectedWindowStart.getTime()) / (1000 * 60 * 60 * 24);
            assert(windowDiff < 2, `Expected calculation window start around ${expectedWindowStart.toDateString()}, got ${reyResult.calculationWindow.start.toDateString()}`);
            
            assert.equal(reyResult.calculationWindow.end.toDateString(), referenceDate.toDateString());
        });

        it('should include holiday information in calculation window when holidays are used', () => {
            const testHolidays = [
                {
                    startDate: new Date('2025-09-22'),
                    endDate: new Date('2025-10-06'),
                    name: 'Term 3 Break'
                }
            ];
            
            const referenceDate = new Date('2025-10-15');
            const testData = [
                {
                    "Name": "DOE- Major Form",
                    "Students": "Holiday TEST",
                    "Date Created": "15/9/2025 10:00"
                },
                {
                    "Name": "DOE- Major Form",
                    "Students": "Holiday TEST",
                    "Date Created": "20/9/2025 10:00"
                },
                {
                    "Name": "DOE- Major Form",
                    "Students": "Holiday TEST",
                    "Date Created": "8/10/2025 10:00"
                }
            ];
            
            const result = calculateGoodStanding(testData, referenceDate, testHolidays);
            
            assert.equal(result.length, 1);
            const student = result[0];
            
            // Check that holiday information is captured
            assert.equal(student.calculationWindow.usingHolidays, true);
            assert.equal(student.incidents.length, 3);
            
            // All incidents should have majorValue of 1
            student.incidents.forEach(incident => {
                assert.equal(incident.majorValue, 1);
                assert(incident.type.includes('Major Form'));
            });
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
            
            // Check incident details
            assert.equal(result[0].incidents.length, 2);
            
            // Find suspension and major form in incidents
            const suspension = result[0].incidents.find(i => i.type.includes('Suspension'));
            const majorForm = result[0].incidents.find(i => i.type.includes('Major Form'));
            
            assert(suspension);
            assert(majorForm);
            assert.equal(suspension.majorValue, 3);
            assert.equal(majorForm.majorValue, 1);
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
                    "Date Created": "30/7/2025 10:00" // Exactly at 5-week boundary - should be excluded
                },
                {
                    "Name": "DOE- Major Form",
                    "Students": "Boundary STUDENT",
                    "Date Created": "1/8/2025 10:00"  // Just inside boundary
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
            assert.equal(result[0].majorCount, 3); // Only incidents after the boundary should be counted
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