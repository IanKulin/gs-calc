function parseDate(dateStr) {
    // Handle dates in format "2/9/2025 16:04" or "26/8/2025 15:10"
    const parts = dateStr.split(' ')[0].split('/');
    return new Date(parts[2], parts[1] - 1, parts[0]);
}

function addWeeks(date, weeks) {
    const result = new Date(date);
    result.setDate(result.getDate() + (weeks * 7));
    return result;
}

function addSchoolWeeks(startDate, weeks, holidays) {
    // If no holidays provided, fall back to calendar weeks for backward compatibility
    if (!holidays) {
        return addWeeks(startDate, weeks);
    }
    
    // Use school calendar logic
    const targetSchoolDays = weeks * 5;
    let currentDate = new Date(startDate);
    let schoolDaysAdded = 0;
    
    while (schoolDaysAdded < targetSchoolDays) {
        currentDate.setDate(currentDate.getDate() + 1);
        
        if (isSchoolDay(currentDate, holidays)) {
            schoolDaysAdded++;
        }
    }
    
    return new Date(currentDate);
}

function subtractSchoolWeeks(startDate, weeks, holidays) {
    // If no holidays provided, fall back to calendar weeks for backward compatibility
    if (!holidays) {
        return addWeeks(startDate, -weeks);
    }
    
    // Use school calendar logic
    const targetSchoolDays = weeks * 5;
    let currentDate = new Date(startDate);
    let schoolDaysSubtracted = 0;
    
    while (schoolDaysSubtracted < targetSchoolDays) {
        currentDate.setDate(currentDate.getDate() - 1);
        
        if (isSchoolDay(currentDate, holidays)) {
            schoolDaysSubtracted++;
        }
    }
    
    return new Date(currentDate);
}

function isSchoolDay(date, holidays) {
    // Check if it's a weekend
    const dayOfWeek = date.getDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) { // Sunday or Saturday
        return false;
    }
    
    // Check if it's a holiday
    if (holidays) {
        return !holidays.some(holiday => {
            return date >= holiday.startDate && date <= holiday.endDate;
        });
    }
    
    return true; // If no holidays defined, assume it's a school day
}

function calculateGoodStanding(data, referenceDate = new Date(), holidays = null) {
    // Calculate the window start - incidents must be on or after this date to be in window
    let fiveWeeksAgo = holidays ? 
        subtractSchoolWeeks(referenceDate, 5, holidays) : 
        addWeeks(referenceDate, -5);
    const studentsAtRisk = [];

    // Filter only Major Forms and Suspensions
    const relevantRecords = data.filter(record => 
        record.Name && (
            record.Name.includes('Major Form') || 
            record.Name.includes('Suspension')
        )
    );

    // Group by student
    const studentRecords = {};
    relevantRecords.forEach(record => {
        const student = record.Students;
        if (!studentRecords[student]) {
            studentRecords[student] = [];
        }
        studentRecords[student].push(record);
    });

    // Calculate good standing for each student
    Object.keys(studentRecords).forEach(student => {
        const records = studentRecords[student]
            .map(record => ({
                ...record,
                parsedDate: parseDate(record['Date Created']),
                majorValue: record.Name.includes('Suspension') ? 3 : 1
            }))
            .sort((a, b) => a.parsedDate - b.parsedDate);

        // Count majors in the last 5 weeks from reference date
        let currentMajorCount = 0;
        records.forEach(record => {
            if (record.parsedDate >= fiveWeeksAgo) {
                currentMajorCount += record.majorValue;
            }
        });

        // If student has 3+ majors, they've lost good standing
        if (currentMajorCount >= 3) {
            // Calculate reinstatement date: find when the rolling count drops below 3
            let reinstatementDate = null;
            let controllingIncident = null;
            
            // For students with exactly 3 majors, the controlling incident is the oldest
            // For students with more than 3 majors, we need to find which incident, when it expires, brings count below 3
            
            if (currentMajorCount === 3) {
                // With exactly 3 majors, the oldest incident IN THE WINDOW is controlling
                const incidentsInWindow = records.filter(r => r.parsedDate >= fiveWeeksAgo);
                controllingIncident = incidentsInWindow[0].parsedDate;
                reinstatementDate = holidays ?
                    addSchoolWeeks(controllingIncident, 5, holidays) :
                    addWeeks(controllingIncident, 5);
            } else {
                // With more than 3 majors, find which incident needs to expire to get below 3
                // We need to check each incident to see when the rolling count drops below 3
                
                for (let i = 0; i < records.length; i++) {
                    const checkDate = holidays ? 
                        addSchoolWeeks(records[i].parsedDate, 5, holidays) :
                        addWeeks(records[i].parsedDate, 5);
                    let rollingCount = 0;
                    
                    // Count majors that would still be in window at checkDate
                    records.forEach(record => {
                        if (record.parsedDate > records[i].parsedDate) {
                            // This incident is newer than the one expiring, so it's still in window
                            rollingCount += record.majorValue;
                        }
                    });
                    
                    if (rollingCount < 3) {
                        reinstatementDate = checkDate;
                        controllingIncident = records[i].parsedDate;
                        break;
                    }
                }
                
                // If still no solution, fall back to earliest incident
                if (!reinstatementDate) {
                    controllingIncident = records[0].parsedDate;
                    reinstatementDate = holidays ?
                        addSchoolWeeks(controllingIncident, 5, holidays) :
                        addWeeks(controllingIncident, 5);
                }
            }
            
            // Calculate the actual window dates used for this student
            // Since we use >= fiveWeeksAgo, the actual window starts on fiveWeeksAgo
            const actualWindowStart = new Date(fiveWeeksAgo);
            const actualWindowEnd = referenceDate;
            
            // Get all relevant incidents for this student (within the window)
            const relevantIncidents = records.filter(r => r.parsedDate >= fiveWeeksAgo).map(record => ({
                date: record.parsedDate,
                type: record.Name,
                majorValue: record.majorValue
            }));
            
            studentsAtRisk.push({
                name: student,
                majorCount: currentMajorCount,
                reinstatementDate: reinstatementDate,
                controllingIncident: controllingIncident,
                calculationWindow: {
                    start: actualWindowStart,
                    end: actualWindowEnd,
                    usingHolidays: holidays !== null
                },
                incidents: relevantIncidents
            });
        }
    });

    return studentsAtRisk;
}

// Export for Node.js
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        parseDate,
        addWeeks,
        addSchoolWeeks,
        subtractSchoolWeeks,
        isSchoolDay,
        calculateGoodStanding
    };
}

// Export for browser
if (typeof window !== 'undefined') {
    window.GoodStandingCalculator = {
        parseDate,
        addWeeks,
        addSchoolWeeks,
        subtractSchoolWeeks,
        isSchoolDay,
        calculateGoodStanding
    };
}