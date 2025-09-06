const fs = require('fs');
const { calculateGoodStanding } = require('./goodStandingCalculator.js');

// Read and parse the CSV exactly like the HTML does
const csvText = fs.readFileSync('ChronicleAllEntries-03-09-2025-21_53_56.csv', 'utf8');
const lines = csvText.trim().split('\n');
const headers = lines[0].split(',').map(header => header.trim());

const csvData = [];

for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',');
    const record = {};
    
    headers.forEach((header, index) => {
        record[header] = values[index] ? values[index].trim() : '';
    });
    
    csvData.push(record);
}

console.log('=== Headers found in CSV ===');
console.log(headers);

console.log('\n=== Rey STAR records from parsed CSV ===');
const reyRecords = csvData.filter(record => record.Students === 'Rey STAR');
reyRecords.forEach((record, i) => {
    console.log(`${i + 1}. ${record['Date Created']} - ${record.Name}`);
});

console.log('\n=== Running calculation exactly like HTML ===');
const referenceDate = new Date();
const holidays = null; // No holidays for this test
const atRiskStudents = calculateGoodStanding(csvData, referenceDate, holidays);

const reyResult = atRiskStudents.find(s => s.name === 'Rey STAR');
if (reyResult) {
    console.log('\n=== Rey STAR calculation result ===');
    console.log('Major count:', reyResult.majorCount);
    console.log('Incidents in window:', reyResult.incidents.length);
    
    console.log('\n=== Incidents details ===');
    reyResult.incidents
        .sort((a, b) => a.date - b.date)
        .forEach((incident, i) => {
            console.log(`${i + 1}. ${incident.date.toLocaleDateString()} - ${incident.type} (${incident.majorValue} major)`);
        });
        
    console.log('\n=== Window dates ===');
    console.log('Start:', reyResult.calculationWindow.start.toLocaleDateString());
    console.log('End:', reyResult.calculationWindow.end.toLocaleDateString());
} else {
    console.log('No result found for Rey STAR');
}