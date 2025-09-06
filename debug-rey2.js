const { parseDate, subtractSchoolWeeks, isSchoolDay } = require('./goodStandingCalculator.js');

// Test different interpretations of "5 weeks"
const referenceDate = new Date('2025-09-03');
const holidays = [
    {
        startDate: new Date('2025-09-22'),
        endDate: new Date('2025-10-06'),
        name: 'Term 3 Break'
    }
];

console.log('Reference date:', referenceDate.toDateString());

// Rey's incidents
const incidents = [
    { date: parseDate('5/8/2025 13:26'), name: '5/8/2025' },
    { date: parseDate('20/8/2025 13:17'), name: '20/8/2025' },
    { date: parseDate('26/8/2025 14:01'), name: '26/8/2025' },
    { date: parseDate('3/9/2025 11:49'), name: '3/9/2025' }
];

// Method 1: 5 school weeks back from reference date
const method1Start = subtractSchoolWeeks(referenceDate, 5, holidays);
console.log('\nMethod 1 - 5 school weeks back:');
console.log('Window start:', method1Start.toDateString());
incidents.forEach(incident => {
    const inWindow = incident.date >= method1Start;
    console.log(`${incident.name} - ${inWindow ? 'IN' : 'OUT'}`);
});

// Method 2: Maybe it's 5 weeks from the day AFTER the reference?
const method2Ref = new Date(referenceDate);
method2Ref.setDate(method2Ref.getDate() + 1);
const method2Start = subtractSchoolWeeks(method2Ref, 5, holidays);
console.log('\nMethod 2 - 5 school weeks back from day after:');
console.log('Window start:', method2Start.toDateString());
incidents.forEach(incident => {
    const inWindow = incident.date >= method2Start;
    console.log(`${incident.name} - ${inWindow ? 'IN' : 'OUT'}`);
});

// Method 3: Maybe the window should exclude the exact boundary?
console.log('\nMethod 3 - Exclusive boundary:');
console.log('Window start:', method1Start.toDateString(), '(exclusive)');
incidents.forEach(incident => {
    const inWindow = incident.date > method1Start; // Note: > instead of >=
    console.log(`${incident.name} - ${inWindow ? 'IN' : 'OUT'}`);
});

// Method 4: Count forward 25 school days from earliest incident
console.log('\nMethod 4 - 25 school days from earliest incident:');
const earliestIncident = new Date('2025-08-05'); // 5/8/2025
let currentDate = new Date(earliestIncident);
let schoolDaysFound = 0;

while (schoolDaysFound < 25 && currentDate <= new Date('2025-10-01')) {
    if (isSchoolDay(currentDate, holidays)) {
        schoolDaysFound++;
    }
    if (schoolDaysFound === 25) {
        console.log('25 school days from 5/8 ends on:', currentDate.toDateString());
        break;
    }
    currentDate.setDate(currentDate.getDate() + 1);
}

console.log('\n--- Key Question ---');
console.log('If 5/8 should be OUTSIDE the window, then:');
console.log('- Window must start AFTER 5/8');
console.log('- Only 20/8, 26/8, 3/9 would be in window = 3 majors');
console.log('- Controlling incident would be 20/8 (earliest that causes loss)');