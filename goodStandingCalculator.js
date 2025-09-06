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
    const fiveWeeksAgo = holidays ? 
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
            // Calculate reinstatement date: find the date when rolling 5-week count drops below 3
            let reinstatementDate = null;
            let controllingIncident = null;
            
            // Sort records by date and find when the rolling count drops below 3
            for (let i = 0; i < records.length; i++) {
                const checkDate = holidays ? 
                    addSchoolWeeks(records[i].parsedDate, 5, holidays) :
                    addWeeks(records[i].parsedDate, 5);
                let rollingCount = 0;
                
                // Count majors in 5 weeks prior to checkDate
                const fiveWeeksBefore = holidays ?
                    subtractSchoolWeeks(checkDate, 5, holidays) :
                    addWeeks(checkDate, -5);
                records.forEach(record => {
                    if (record.parsedDate >= fiveWeeksBefore && record.parsedDate < checkDate) {
                        rollingCount += record.majorValue;
                    }
                });
                
                if (rollingCount < 3) {
                    reinstatementDate = checkDate;
                    controllingIncident = records[i].parsedDate;
                    break;
                }
            }
            
            // If no reinstatement date found, calculate from the earliest incident
            if (!reinstatementDate) {
                const earliestIncident = records.find(r => r.parsedDate >= fiveWeeksAgo);
                if (earliestIncident) {
                    reinstatementDate = holidays ?
                        addSchoolWeeks(earliestIncident.parsedDate, 5, holidays) :
                        addWeeks(earliestIncident.parsedDate, 5);
                    controllingIncident = earliestIncident.parsedDate;
                }
            }
            
            studentsAtRisk.push({
                name: student,
                majorCount: currentMajorCount,
                reinstatementDate: reinstatementDate,
                controllingIncident: controllingIncident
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