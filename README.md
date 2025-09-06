# Good Standing Calculator

A web application that processes student behavior data from CSV files to determine which students have lost their "good standing" status and when it will be reinstated.

## Overview

This application implements a rolling 5-week calculation to determine student good standing based on behavior incidents. It processes CSV files containing student behavior records and identifies students who have lost their good standing due to accumulating major incidents.

## Good Standing Rules

The calculation follows these rules (as defined in `good-standing-rules.md`):

1. Only **Major Forms** and **Suspensions** are considered in the calculation
2. **Withdrawals** and **Behaviours of Concern** are ignored
3. Students lose good standing if they have **3 or more majors** within a 5-week period
4. A **suspension counts as 3 majors**
5. The calculation uses a **rolling 5-week window**
6. Reinstatement date is when the student will have fewer than 3 majors in the rolling 5-week window
7. **School weeks vs Calendar weeks**: The system supports both calendar weeks (7-day periods) and school weeks (5 school days, excluding weekends and holidays)

## Files

- `index.html` - Main web interface with drag-and-drop CSV upload and holiday configuration
- `goodStandingCalculator.js` - Core calculation logic (works in both browser and Node.js)
- `schoolCalendar.js` - School holiday and calendar management (browser and Node.js)
- `goodStandingCalculator.test.js` - Comprehensive test suite for core logic
- `schoolCalendar.test.js` - Test suite for school calendar functionality
- `good-standing-rules.md` - Business rules for the calculation
- `ChronicleAllEntries-03-09-2025-21_53_56.csv` - Sample data file

## Usage

### Web Interface

1. Open `index.html` in a web browser
2. Drop a CSV file onto the upload area or click to browse for a file
3. Configure calculation mode:
   - **Calendar weeks**: Uses 7-day calendar weeks (default)
   - **School weeks**: Check "Use school weeks" to exclude weekends and holidays
   - **Holiday periods**: When using school weeks, configure holiday periods that should be excluded
4. The application will process the data and display:
   - Students who have lost good standing
   - Number of major incidents for each student
   - Controlling incident date (the incident determining reinstatement)
   - Date when good standing will be reinstated
   - Calculation mode used (Calendar Weeks or School Weeks)

### Settings Persistence

The application automatically saves your configuration settings in the browser's local storage:
- **Checkbox status**: Whether "Use school weeks" is enabled
- **Holiday periods**: All configured holiday date ranges and names
- **Automatic loading**: Settings are restored when you reload the page

This means your holiday configuration will persist between sessions, making it convenient for regular use.

### CSV Format

The application expects CSV files with the following columns:
- `Entry Id` - Unique identifier for the record
- `Name` - Type of incident (e.g., "DOE- Major Form", "DOE - Suspension")
- `Students` - Student name
- `Date Created` - Date of the incident in format "DD/M/YYYY HH:MM"
- Other columns are ignored

## Testing

### Running Tests

The project includes comprehensive tests using Node.js built-in test runner:

```bash
node --test goodStandingCalculator.test.js schoolCalendar.test.js
```

### Test Coverage

The test suite covers:

**Core Logic:**
- **Date parsing** - Correctly handles DD/M/YYYY format dates
- **Week calculations** - Adding/subtracting calendar weeks from dates
- **Filtering logic** - Only considers Major Forms and Suspensions
- **Suspension rules** - Treats suspensions as equivalent to 3 majors
- **Rolling window** - 5-week rolling calculation logic
- **Reinstatement dates** - Correct calculation of when good standing returns
- **Edge cases** - Students with exactly 3 majors, old incidents outside window

**School Calendar Logic:**
- **School day identification** - Weekends and holidays vs school days
- **School week calculations** - Adding/subtracting school weeks with holiday exclusion
- **Holiday integration** - Proper handling of holiday periods in calculations
- **Mixed calculation modes** - Comparing calendar weeks vs school weeks results

### Test Data

The tests use sample data based on "Rey STAR" from the provided CSV file:
- 4 Major Form incidents over a 5-week period
- Expected reinstatement date: September 30, 2025
- Demonstrates rolling window calculation

## Development

### Architecture

- **Separation of concerns** - Calculation logic is separated from UI code
- **Universal module** - `goodStandingCalculator.js` works in both browser and Node.js
- **Comprehensive testing** - Full test coverage of business logic
- **Modern web interface** - Responsive design with drag-and-drop functionality

### Adding New Features

1. Update calculation logic in `goodStandingCalculator.js`
2. Add corresponding tests in `goodStandingCalculator.test.js`
3. Run tests to ensure everything works: `node --test goodStandingCalculator.test.js`
4. Update the web interface in `index.html` if needed

## Example Output

For a student with 4 major incidents, the application might show:

```
Rey STAR
Major incidents: 4
Controlling incident: 26/08/2025
Good standing reinstated: 30/09/2025
```

This indicates Rey STAR has lost good standing due to 4 major incidents. The "controlling incident" (26/08/2025) is the incident that determines when good standing is reinstated - specifically, it's the incident that must "fall out" of the 5-week rolling window for the student to regain good standing on September 30, 2025.