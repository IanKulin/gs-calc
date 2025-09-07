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
        parseCSV(csvText);
    };
    reader.readAsText(file);
}

function parseCSV(csvText) {
    const lines = csvText.trim().split('\n');
    const headers = lines[0].split(',').map(header => header.trim());
    
    csvData = [];
    
    for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',');
        const record = {};
        
        headers.forEach((header, index) => {
            record[header] = values[index] ? values[index].trim() : '';
        });
        
        csvData.push(record);
    }
    
    displayResults();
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
    const defaultHoliday = document.createElement('li');
    defaultHoliday.className = 'holiday-item';
    defaultHoliday.innerHTML = `
        <input type="date" placeholder="Start Date" value="2025-09-22">
        <input type="date" placeholder="End Date" value="2025-10-06">
        <input type="text" placeholder="Holiday Name" value="Term 3 Break">
    `;
    holidayList.appendChild(defaultHoliday);
    
    // Add event listeners for auto-save and recalculation
    const inputs = defaultHoliday.querySelectorAll('input');
    inputs.forEach(input => {
        input.addEventListener('change', saveSettings);
        input.addEventListener('blur', saveSettings); // Also save on blur for better UX
    });
    
    holidayCounter = 1;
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

function displayResults() {
    results.style.display = 'block';
    recordCount.textContent = csvData.length;
    
    const holidays = getConfiguredHolidays();
    
    const atRiskStudents = GoodStandingCalculator.calculateGoodStanding(csvData, new Date(), holidays);
    studentsAtRisk.textContent = atRiskStudents.length;
    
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
                
                // Calculate calendar vs school week difference for comparison
                let calendarReinstatement = null;
                if (hasHolidayImpact && student.controllingIncident) {
                    // Calculate what the reinstatement would be using calendar weeks
                    calendarReinstatement = addWeeks(student.controllingIncident, 5);
                }
                
                const incidentsList = student.incidents
                    .sort((a, b) => a.date - b.date)
                    .map(incident => `
                        <li class="incident-item">
                            ${incident.date.toLocaleDateString()} - ${incident.type} 
                            ${incident.majorValue === 3 ? '(= 3 majors)' : '(1 major)'}
                        </li>
                    `).join('');
                    
                return `
                    <article class="student-card">
                        <details>
                            <summary>
                                <h3 class="student-name">${student.name}</h3>
                                <div class="student-details">
                                    Major incidents: ${student.majorCount}<br>
                                    Controlling incident: ${student.controllingIncident.toLocaleDateString()}<br>
                                    <span class="reinstatement-date">Good standing reinstated: ${student.reinstatementDate.toLocaleDateString()}</span>
                                </div>
                            </summary>
                            <div class="student-details-expanded">
                                <section class="detail-section">
                                    <h4 class="detail-label">Behaviour records</h4>
                                    <ul class="incident-list">
                                        ${incidentsList}
                                    </ul>
                                </section>
                                
                                ${hasHolidayImpact && calendarReinstatement ? `
                                    <section class="detail-section">
                                        <h4 class="detail-label">Holiday effect</h4>
                                        <div class="holiday-impact">
                                            Calendar weeks: Would be ${calendarReinstatement.toLocaleDateString()}<br>
                                            School weeks: ${student.reinstatementDate.toLocaleDateString()}<br>
                                            Difference: ${Math.ceil((student.reinstatementDate - calendarReinstatement) / (1000 * 60 * 60 * 24))} days later due to holidays
                                        </div>
                                    </section>
                                ` : `
                                    <section class="detail-section">
                                        <h4 class="detail-label">Holiday Impact</h4>
                                        <div class="holiday-impact none">
                                            No holiday adjustments applied (using calendar weeks)
                                        </div>
                                    </section>
                                `}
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