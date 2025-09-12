let csvData = [];
let holidayCounter = 1;

const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const results = document.getElementById('results');
const recordCount = document.getElementById('recordCount');
const studentsAtRisk = document.getElementById('studentsAtRisk');
const goodStandingResults = document.getElementById('goodStandingResults');
const holidayConfig = document.getElementById('holidayConfig');
const holidayPeriods = document.getElementById('holidayPeriods');

// Drag and drop functionality
uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('dragover');
});

uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('dragover');
});

uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        handleFile(files[0]);
    }
});

uploadArea.addEventListener('click', () => {
    fileInput.click();
});

fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        handleFile(file);
    }
});

function handleFile(file) {
    if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
        alert('Please select a CSV file');
        return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
        const csvText = e.target.result;
        parseCSV(csvText, file.name);
    };
    reader.readAsText(file);
}

function parseCSV(csvText, filename) {
    const lines = csvText.trim().split('\n');
    const headers = lines[0].split(',').map(header => header.trim().replace(/^"(.*)"$/, '$1'));
    
    csvData = [];
    
    for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',');
        const record = {};
        
        headers.forEach((header, index) => {
            const value = values[index] ? values[index].trim().replace(/^"(.*)"$/, '$1') : '';
            record[header] = value;
        });
        
        csvData.push(record);
    }
    
    displayResults(filename);
}


// Local storage functions
function saveSettings() {
    const settings = {
        holidays: []
    };
    
    const holidayItems = document.querySelectorAll('.holiday-item');
    holidayItems.forEach(item => {
        const inputs = item.querySelectorAll('input');
        const startDate = inputs[0].value;
        const endDate = inputs[1].value;
        const name = inputs[2].value;
        
        if (startDate || endDate || name) {
            settings.holidays.push({
                startDate,
                endDate,
                name
            });
        }
    });
    
    localStorage.setItem('goodStandingSettings', JSON.stringify(settings));
    
    // Recalculate results if data is already loaded
    if (csvData.length > 0) {
        displayResults();
    }
}

function loadSettings() {
    try {
        const savedSettings = localStorage.getItem('goodStandingSettings');
        if (!savedSettings) {
            // No saved settings, use defaults
            addDefaultHoliday();
            return;
        }
        
        const settings = JSON.parse(savedSettings);
        
        // Clear existing holidays
        const holidayList = document.getElementById('holidayList');
        holidayList.innerHTML = '';
        
        // Load holiday periods
        if (settings.holidays && settings.holidays.length > 0) {
            settings.holidays.forEach((holiday, index) => {
                const holidayItem = document.createElement('li');
                holidayItem.className = 'holiday-item';
                holidayItem.innerHTML = `
                    <input type="date" placeholder="Start Date" value="${holiday.startDate || ''}">
                    <input type="date" placeholder="End Date" value="${holiday.endDate || ''}">
                    <input type="text" placeholder="Holiday Name" value="${holiday.name || ''}">
                    ${index > 0 ? '<button onclick="removeHolidayPeriod(this)" style="background: #dc2626; margin-left: 10px;">Remove</button>' : ''}
                `;
                holidayList.appendChild(holidayItem);
                
                // Add event listeners for auto-save and recalculation
                const inputs = holidayItem.querySelectorAll('input');
                inputs.forEach(input => {
                    input.addEventListener('change', saveSettings);
                    input.addEventListener('blur', saveSettings); // Also save on blur for better UX
                });
            });
            holidayCounter = settings.holidays.length;
        } else {
            // Add default holiday if none saved
            addDefaultHoliday();
        }
    } catch (error) {
        console.warn('Failed to load settings from localStorage:', error);
        addDefaultHoliday();
    }
}

function addDefaultHoliday() {
    const holidayList = document.getElementById('holidayList');
    
    const defaultHolidays = [
        { startDate: '2025-04-12', endDate: '2025-04-27', name: 'Term 1 Break' },
        { startDate: '2025-07-05', endDate: '2025-07-20', name: 'Term 2 Break' },
        { startDate: '2025-09-27', endDate: '2025-10-12', name: 'Term 3 Break' }
    ];
    
    defaultHolidays.forEach((holiday, index) => {
        const defaultHoliday = document.createElement('li');
        defaultHoliday.className = 'holiday-item';
        defaultHoliday.innerHTML = `
            <input type="date" placeholder="Start Date" value="${holiday.startDate}">
            <input type="date" placeholder="End Date" value="${holiday.endDate}">
            <input type="text" placeholder="Holiday Name" value="${holiday.name}">
            ${index > 0 ? '<button onclick="removeHolidayPeriod(this)" style="background: #dc2626; margin-left: 10px;">Remove</button>' : ''}
        `;
        holidayList.appendChild(defaultHoliday);
        
        // Add event listeners for auto-save and recalculation
        const inputs = defaultHoliday.querySelectorAll('input');
        inputs.forEach(input => {
            input.addEventListener('change', saveSettings);
            input.addEventListener('blur', saveSettings); // Also save on blur for better UX
        });
    });
    
    holidayCounter = defaultHolidays.length;
}

// Holiday management functions
function addHolidayPeriod() {
    holidayCounter++;
    const holidayList = document.getElementById('holidayList');
    const newHoliday = document.createElement('li');
    newHoliday.className = 'holiday-item';
    newHoliday.innerHTML = `
        <input type="date" placeholder="Start Date" id="holiday${holidayCounter}Start">
        <input type="date" placeholder="End Date" id="holiday${holidayCounter}End">
        <input type="text" placeholder="Holiday Name" id="holiday${holidayCounter}Name">
        <button onclick="removeHolidayPeriod(this)" style="background: #dc2626; margin-left: 10px;">Remove</button>
    `;
    holidayList.appendChild(newHoliday);
    
    // Add event listeners for auto-save and recalculation
    const inputs = newHoliday.querySelectorAll('input');
    inputs.forEach(input => {
        input.addEventListener('change', saveSettings);
        input.addEventListener('blur', saveSettings); // Also save on blur for better UX
    });
    
    saveSettings();
}

function removeHolidayPeriod(button) {
    button.parentElement.remove();
    saveSettings(); // This will trigger recalculation if data is loaded
}

function getConfiguredHolidays() {
    const holidays = [];
    const holidayItems = document.querySelectorAll('.holiday-item');
    
    holidayItems.forEach(item => {
        const inputs = item.querySelectorAll('input');
        const startDate = inputs[0].value;
        const endDate = inputs[1].value;
        const name = inputs[2].value;
        
        if (startDate && endDate) {
            holidays.push({
                startDate: new Date(startDate),
                endDate: new Date(endDate),
                name: name || 'Holiday'
            });
        }
    });
    
    return holidays.length > 0 ? holidays : null;
}



// Make addWeeks available globally for the calculation comparison
function addWeeks(date, weeks) {
    const result = new Date(date);
    result.setDate(result.getDate() + (weeks * 7));
    return result;
}


// Initialize settings on page load
window.addEventListener('DOMContentLoaded', () => {
    loadSettings();
});

function displayResults(filename = null) {
    results.style.display = 'block';
    recordCount.textContent = csvData.length;
    
    // Update the results heading with filename if provided
    if (filename) {
        const resultsHeading = document.querySelector('.results h2');
        if (resultsHeading) {
            resultsHeading.textContent = filename;
        }
    }
    
    const holidays = getConfiguredHolidays();
    
    const atRiskStudents = GoodStandingCalculator.calculateGoodStanding(csvData, new Date(), holidays);
    studentsAtRisk.textContent = atRiskStudents.length;
    
    // Update export button visibility
    const exportSection = document.getElementById('exportSection');
    if (atRiskStudents.length > 0) {
        exportSection.style.display = 'block';
    } else {
        exportSection.style.display = 'none';
    }
    
    // Update calculation window display
    const calculationWindowCard = document.getElementById('calculationWindowCard');
    const calculationWindow = document.getElementById('calculationWindow');
    
    if (atRiskStudents.length > 0) {
        const firstStudent = atRiskStudents[0];
        const windowText = `${firstStudent.calculationWindow.start.toLocaleDateString()} - ${firstStudent.calculationWindow.end.toLocaleDateString()}`;
        calculationWindow.textContent = windowText;
        calculationWindowCard.style.display = 'block';
    } else {
        calculationWindowCard.style.display = 'none';
    }
    
    if (atRiskStudents.length === 0) {
        goodStandingResults.innerHTML = '<div class="no-issues">🎉 All students are in good standing!</div>';
    } else {
        const studentCards = atRiskStudents
            .sort((a, b) => a.reinstatementDate - b.reinstatementDate)
            .map((student, index) => {
                const cardId = `student-${index}`;
                const holidays = getConfiguredHolidays();
                const hasHolidayImpact = holidays && holidays.length > 0;
                
                const incidentsList = student.incidents
                    .sort((a, b) => a.date - b.date)
                    .map(incident => `
                        <li class="detail-list-item">
                            ${incident.date.toLocaleDateString()} - ${incident.type} 
                            ${incident.majorValue === 3 ? '(= 3 majors)' : '(1 major)'}
                        </li>
                    `).join('');
                    
                return `
                    <article class="student-card">
                        <details>
                            <summary>
                                <h3 class="student-name">${student.name}</h3>
                                <ul class="detail-list">
                                    <li class="detail-list-item">Behaviour notes: ${student.majorCount}</li>
                                    <li class="detail-list-item">Controlling incident: ${student.controllingIncident.toLocaleDateString()}</li>
                                    <li class="detail-list-item">Good standing reinstated: ${student.reinstatementDate.toLocaleDateString()}</li>
                                </ul>
                            </summary>
                            <div class="student-details-expanded">
                                <section class="detail-section">
                                    <h4 class="detail-label">Behaviour records</h4>
                                    <ul class="detail-list">
                                        ${incidentsList}
                                    </ul>
                                </section>
                                
                                <section class="detail-section">
                                    <h4 class="detail-label">Holiday effect</h4>
                                    <ul class="detail-list">
                                        ${(() => {
                                            if (!hasHolidayImpact) {
                                                return `<li class="detail-list-item">Uses calendar weeks (no holidays configured)</li>`;
                                            }
                                            
                                            // Calculate what the date would be with calendar weeks
                                            const calendarWeeksDate = addWeeks(student.controllingIncident, 5);
                                            const schoolWeeksDate = student.reinstatementDate;
                                            
                                            // Calculate difference in days
                                            const diffInDays = Math.round((schoolWeeksDate - calendarWeeksDate) / (1000 * 60 * 60 * 24));
                                            
                                            return `
                                                <li class="detail-list-item">Calendar weeks: Would be ${calendarWeeksDate.toLocaleDateString()}</li>
                                                <li class="detail-list-item">School weeks: ${schoolWeeksDate.toLocaleDateString()}</li>
                                                <li class="detail-list-item">Difference: ${diffInDays} days later due to holidays</li>
                                            `;
                                        })()}
                                    </ul>
                                </section>
                            </div>
                        </details>
                    </article>
                `;
            }).join('');
        
        goodStandingResults.innerHTML = studentCards;
    }
    
    console.log('Students at Risk:', atRiskStudents);
    console.log('All CSV Data:', csvData);
}

function generateReport() {
    const holidays = getConfiguredHolidays();
    const atRiskStudents = GoodStandingCalculator.calculateGoodStanding(csvData, new Date(), holidays);
    
    if (atRiskStudents.length === 0) {
        return 'GOOD STANDING REPORT\n' +
               '====================\n\n' +
               'Generated: ' + new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString() + '\n\n' +
               'All students are in good standing!\n';
    }

    let report = 'GOOD STANDING REPORT\n';
    report += '==================\n\n';
    report += 'Generated: ' + new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString() + '\n';
    report += 'Total Records: ' + csvData.length + '\n';
    report += 'Students at Risk: ' + atRiskStudents.length + '\n';
    
    if (atRiskStudents.length > 0) {
        const firstStudent = atRiskStudents[0];
        report += 'Calculation Window: ' + firstStudent.calculationWindow.start.toLocaleDateString() + 
                 ' - ' + firstStudent.calculationWindow.end.toLocaleDateString() + '\n';
    }
    
    report += '\n' + '='.repeat(60) + '\n\n';
    
    const sortedStudents = atRiskStudents.sort((a, b) => a.reinstatementDate - b.reinstatementDate);
    
    sortedStudents.forEach((student, index) => {
        report += `STUDENT ${index + 1}: ${student.name}\n`;
        report += '-'.repeat(40) + '\n';
        report += `Behaviour Notes: ${student.majorCount}\n`;
        report += `Controlling Incident: ${student.controllingIncident.toLocaleDateString()}\n`;
        report += `Good Standing Reinstated: ${student.reinstatementDate.toLocaleDateString()}\n\n`;
        
        report += 'Behaviour Records:\n';
        const sortedIncidents = student.incidents.sort((a, b) => a.date - b.date);
        sortedIncidents.forEach(incident => {
            report += `  • ${incident.date.toLocaleDateString()} - ${incident.type}`;
            report += incident.majorValue === 3 ? ' (= 3 majors)\n' : ' (1 major)\n';
        });
        
        report += '\nHoliday Effect:\n';
        const hasHolidayImpact = holidays && holidays.length > 0;
        if (!hasHolidayImpact) {
            report += '  • Uses calendar weeks (no holidays configured)\n';
        } else {
            const calendarWeeksDate = addWeeks(student.controllingIncident, 5);
            const schoolWeeksDate = student.reinstatementDate;
            const diffInDays = Math.round((schoolWeeksDate - calendarWeeksDate) / (1000 * 60 * 60 * 24));
            
            report += `  • Calendar weeks: Would be ${calendarWeeksDate.toLocaleDateString()}\n`;
            report += `  • School weeks: ${schoolWeeksDate.toLocaleDateString()}\n`;
            report += `  • Difference: ${diffInDays} days later due to holidays\n`;
        }
        
        report += '\n' + '='.repeat(60) + '\n\n';
    });
    
    // Add summary section
    report += 'SUMMARY\n';
    report += '=======\n\n';
    
    sortedStudents.forEach(student => {
        const firstName = student.name.split(' ')[0];
        const reinstatementDate = student.reinstatementDate;
        const formattedDate = `${reinstatementDate.getDate().toString().padStart(2, '0')}/${(reinstatementDate.getMonth() + 1).toString().padStart(2, '0')}`;
        report += `${firstName} - reinstated ${formattedDate}\n`;
    });
    
    return report;
}

function downloadReport() {
    const reportContent = generateReport();
    const timestamp = new Date().toISOString().split('T')[0].replace(/-/g, ''); // YYYYMMDD format
    const filename = `${timestamp}-good-standing-report.txt`;
    
    const blob = new Blob([reportContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}