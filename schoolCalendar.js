// School Calendar and Holiday Management

function createHolidayPeriod(startDate, endDate, name) {
    return {
        startDate: typeof startDate === 'string' ? new Date(startDate) : startDate,
        endDate: typeof endDate === 'string' ? new Date(endDate) : endDate,
        name: name
    };
}

// Default holiday periods for 2025 - these should be configured for your school
const DEFAULT_HOLIDAYS_2025 = [
    createHolidayPeriod('2025-07-01', '2025-07-27', 'Term 2 Break'),
    createHolidayPeriod('2025-09-22', '2025-10-06', 'Term 3 Break'),
    createHolidayPeriod('2025-12-20', '2026-01-27', 'Summer Holidays')
    // Add more holidays as needed
];

function isDateInHolidays(date, holidays = DEFAULT_HOLIDAYS_2025) {
    return holidays.some(holiday => {
        return date >= holiday.startDate && date <= holiday.endDate;
    });
}

function isSchoolDay(date, holidays = DEFAULT_HOLIDAYS_2025) {
    // Check if it's a weekend
    const dayOfWeek = date.getDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) { // Sunday or Saturday
        return false;
    }
    
    // Check if it's a holiday
    return !isDateInHolidays(date, holidays);
}

function addSchoolWeeks(startDate, weeks, holidays = DEFAULT_HOLIDAYS_2025) {
    // Add the specified number of school weeks (5 school days each)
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

function subtractSchoolWeeks(startDate, weeks, holidays = DEFAULT_HOLIDAYS_2025) {
    // Subtract the specified number of school weeks (5 school days each)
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

function getSchoolDaysInPeriod(startDate, endDate, holidays = DEFAULT_HOLIDAYS_2025) {
    let schoolDays = 0;
    let currentDate = new Date(startDate);
    
    while (currentDate <= endDate) {
        if (isSchoolDay(currentDate, holidays)) {
            schoolDays++;
        }
        currentDate.setDate(currentDate.getDate() + 1);
    }
    
    return schoolDays;
}

function getSchoolWeeksInPeriod(startDate, endDate, holidays = DEFAULT_HOLIDAYS_2025) {
    const schoolDays = getSchoolDaysInPeriod(startDate, endDate, holidays);
    return schoolDays / 5; // 5 school days per week
}

// Export for Node.js
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        createHolidayPeriod,
        DEFAULT_HOLIDAYS_2025,
        isDateInHolidays,
        isSchoolDay,
        addSchoolWeeks,
        subtractSchoolWeeks,
        getSchoolDaysInPeriod,
        getSchoolWeeksInPeriod
    };
}

// Export for browser
if (typeof window !== 'undefined') {
    window.SchoolCalendar = {
        createHolidayPeriod,
        DEFAULT_HOLIDAYS_2025,
        isDateInHolidays,
        isSchoolDay,
        addSchoolWeeks,
        subtractSchoolWeeks,
        getSchoolDaysInPeriod,
        getSchoolWeeksInPeriod
    };
}