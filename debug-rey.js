const { calculateGoodStanding, addWeeks, subtractSchoolWeeks, parseDate, isSchoolDay } = require('./goodStandingCalculator.js');

// Rey STAR's data
const reyData = [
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

// Holiday configuration
const testHolidays = [
    {
        startDate: new Date('2025-09-22'),
        endDate: new Date('2025-10-06'),
        name: 'Term 3 Break'
    }
];

const referenceDate = new Date('2025-09-05'); // Using 5th Sep as reference per user example
console.log('Reference date:', referenceDate.toDateString());

// Calculate 5 weeks back using school weeks
const fiveSchoolWeeksAgo = subtractSchoolWeeks(referenceDate, 5, testHolidays);
console.log('5 school weeks ago:', fiveSchoolWeeksAgo.toDateString());

// Parse Rey's incident dates
const incidents = reyData
    .filter(record => record.Name.includes('Major Form'))
    .map(record => ({
        date: parseDate(record['Date Created']),
        dateString: record['Date Created'],
        name: record.Name
    }))
    .sort((a, b) => a.date - b.date);

console.log('\nAll Rey STAR major form incidents:');
incidents.forEach((incident, index) => {
    const inWindow = incident.date >= fiveSchoolWeeksAgo;
    console.log(`${index + 1}. ${incident.dateString} (${incident.date.toDateString()}) - ${inWindow ? 'IN' : 'OUT'} of window`);
});

// Count incidents in window
const incidentsInWindow = incidents.filter(incident => incident.date >= fiveSchoolWeeksAgo);
console.log(`\nIncidents in 5-school-week window: ${incidentsInWindow.length}`);

// Run the actual calculation
const result = calculateGoodStanding(reyData, referenceDate, testHolidays);
console.log('\nCalculateGoodStanding result:');
if (result.length > 0) {
    const rey = result[0];
    console.log('Major count:', rey.majorCount);
    console.log('Controlling incident:', rey.controllingIncident.toDateString());
    console.log('Reinstatement date:', rey.reinstatementDate.toDateString());
    console.log('Window start:', rey.calculationWindow.start.toDateString());
    console.log('Window end:', rey.calculationWindow.end.toDateString());
    console.log('Incidents in result:', rey.incidents.length);
} else {
    console.log('No students at risk found');
}

// Test manual school week calculation
console.log('\nManual school week verification:');
const startDate = new Date('2025-08-04'); // About 5 weeks before 6th Sep
let schoolDays = 0;
let currentDate = new Date(startDate);
const endDate = new Date(referenceDate);

console.log(`Counting school days from ${startDate.toDateString()} to ${endDate.toDateString()}:`);
while (currentDate <= endDate) {
    if (isSchoolDay(currentDate, testHolidays)) {
        schoolDays++;
    }
    currentDate.setDate(currentDate.getDate() + 1);
}
console.log(`Total school days: ${schoolDays} (should be ~25 for 5 weeks)`);