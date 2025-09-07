const { describe, it } = require('node:test');
const assert = require('node:assert');
const { 
    addSchoolWeeks, 
    subtractSchoolWeeks, 
    isSchoolDay, 
    calculateGoodStanding 
} = require('./goodStandingCalculator.js');

describe('School Calendar Integration', () => {
    // Test holidays for August-October 2025
    const testHolidays = [
        {
            startDate: new Date('2025-09-22'),
            endDate: new Date('2025-10-06'),
            name: 'Term 3 Break'
        }
    ];

    describe('isSchoolDay', () => {
        it('should identify weekdays as school days', () => {
            const monday = new Date('2025-09-01'); // Monday
            assert.equal(isSchoolDay(monday, testHolidays), true);
            
            const friday = new Date('2025-09-05'); // Friday  
            assert.equal(isSchoolDay(friday, testHolidays), true);
        });

        it('should identify weekends as non-school days', () => {
            const saturday = new Date('2025-09-06'); // Saturday
            assert.equal(isSchoolDay(saturday, testHolidays), false);
            
            const sunday = new Date('2025-09-07'); // Sunday
            assert.equal(isSchoolDay(sunday, testHolidays), false);
        });

        it('should identify holiday dates as non-school days', () => {
            const holidayStart = new Date('2025-09-22'); // First day of Term 3 Break
            assert.equal(isSchoolDay(holidayStart, testHolidays), false);
            
            const holidayMiddle = new Date('2025-09-30'); // Middle of Term 3 Break
            assert.equal(isSchoolDay(holidayMiddle, testHolidays), false);
            
            const holidayEnd = new Date('2025-10-06'); // Last day of Term 3 Break
            assert.equal(isSchoolDay(holidayEnd, testHolidays), false);
        });

        it('should identify days after holidays as school days', () => {
            const afterHoliday = new Date('2025-10-07'); // Day after Term 3 Break ends
            assert.equal(isSchoolDay(afterHoliday, testHolidays), true);
        });
    });

    describe('addSchoolWeeks', () => {
        it('should add school weeks correctly without crossing holidays', () => {
            const startDate = new Date('2025-08-25'); // Monday
            const result = addSchoolWeeks(startDate, 1, testHolidays);
            
            // 1 school week = 5 school days = following Monday
            const expected = new Date('2025-09-01');
            assert.equal(result.toDateString(), expected.toDateString());
        });

        it('should skip holidays when adding school weeks', () => {
            const startDate = new Date('2025-09-15'); // Monday before Term 3 Break
            const result = addSchoolWeeks(startDate, 2, testHolidays);
            
            // Should skip the entire Term 3 Break (22/9 - 6/10) and count school days after
            // 2 weeks = 10 school days from 15/9:
            // Tue 16, Wed 17, Thu 18, Fri 19 = 4 days (before holiday)
            // Then skip holiday break (22/9 - 6/10)
            // Resume 7/10: Tue 7, Wed 8, Thu 9, Fri 10, Mon 13, Tue 14 = 6 more days
            const expected = new Date('2025-10-14'); // Tue Oct 14 2025
            assert.equal(result.toDateString(), expected.toDateString());
        });

        it('should handle weekends correctly when adding school weeks', () => {
            const startDate = new Date('2025-09-03'); // Wednesday
            const result = addSchoolWeeks(startDate, 1, testHolidays);
            
            // 1 school week = 5 school days from Wednesday
            // Thu 4, Fri 5, Mon 8, Tue 9, Wed 10
            const expected = new Date('2025-09-10');
            assert.equal(result.toDateString(), expected.toDateString());
        });
    });

    describe('subtractSchoolWeeks', () => {
        it('should subtract school weeks correctly', () => {
            const startDate = new Date('2025-10-15'); // After Term 3 Break
            const result = subtractSchoolWeeks(startDate, 2, testHolidays);
            
            // Should go back 10 school days, skipping the Term 3 Break
            // Working backwards from 15/10: Tue 14, Mon 13, Fri 10, Thu 9, Wed 8, Tue 7 = 6 days (after holiday)
            // Then skip holiday break (22/9 - 6/10)  
            // Continue back: Fri 19, Thu 18, Wed 17, Tue 16 = 4 more days (before holiday)
            const expected = new Date('2025-09-16'); // Tue Sep 16 2025
            assert.equal(result.toDateString(), expected.toDateString());
        });
    });

    describe('calculateGoodStanding with holidays', () => {
        const sampleDataWithHolidays = [
            {
                "Name": "DOE- Major Form",
                "Students": "Holiday TEST",
                "Date Created": "15/9/2025 10:00"  // Before Term 3 Break
            },
            {
                "Name": "DOE- Major Form",
                "Students": "Holiday TEST",
                "Date Created": "20/9/2025 10:00"  // Just before Term 3 Break
            },
            {
                "Name": "DOE- Major Form",
                "Students": "Holiday TEST",
                "Date Created": "8/10/2025 10:00"   // After Term 3 Break
            }
        ];

        it('should calculate good standing with school holidays', () => {
            const referenceDate = new Date('2025-10-15');
            const result = calculateGoodStanding(sampleDataWithHolidays, referenceDate, testHolidays);
            
            assert.equal(result.length, 1);
            assert.equal(result[0].name, 'Holiday TEST');
            assert.equal(result[0].majorCount, 3);
        });

        it('should calculate different reinstatement dates with holidays vs without', () => {
            const referenceDate = new Date('2025-10-15');
            
            // Calculate without holidays (falls back to calendar weeks)
            const resultWithoutHolidays = calculateGoodStanding(sampleDataWithHolidays, referenceDate);
            
            // Calculate with holidays (excludes holidays and weekends)
            const resultWithHolidays = calculateGoodStanding(sampleDataWithHolidays, referenceDate, testHolidays);
            
            assert.equal(resultWithoutHolidays.length, 1);
            assert.equal(resultWithHolidays.length, 1);
            
            // Reinstatement dates should be different due to holiday adjustment
            const withoutHolidaysDate = resultWithoutHolidays[0].reinstatementDate;
            const withHolidaysDate = resultWithHolidays[0].reinstatementDate;
            
            // With holidays, the reinstatement should be later (more days due to holiday exclusion)
            assert(withHolidaysDate > withoutHolidaysDate, 
                `Holiday-aware calculation should give later date. Without holidays: ${withoutHolidaysDate.toDateString()}, With holidays: ${withHolidaysDate.toDateString()}`);
        });

        it('should handle incidents that span holidays', () => {
            const incidentsDuringHolidays = [
                {
                    "Name": "DOE- Major Form",
                    "Students": "Holiday SPAN",
                    "Date Created": "20/9/2025 10:00"  // Before holiday
                },
                {
                    "Name": "DOE- Major Form", 
                    "Students": "Holiday SPAN",
                    "Date Created": "25/9/2025 10:00"  // During holiday (should still count)
                },
                {
                    "Name": "DOE- Major Form",
                    "Students": "Holiday SPAN", 
                    "Date Created": "8/10/2025 10:00"   // After holiday
                }
            ];

            const referenceDate = new Date('2025-10-15');
            const result = calculateGoodStanding(incidentsDuringHolidays, referenceDate, testHolidays);
            
            // All incidents should count regardless of when they occurred
            assert.equal(result.length, 1);
            assert.equal(result[0].majorCount, 3);
        });
    });
});