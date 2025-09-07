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
7. **School weeks**: The system uses school weeks (5 school days each, excluding weekends and holidays)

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
3. Configure holiday periods:
   - **Holiday periods**: Configure holiday periods that should be excluded from the 5-week calculation
4. The application will process the data and display:
   - Students who have lost good standing
   - Number of major incidents for each student
   - Controlling incident date (the incident determining reinstatement)
   - Date when good standing will be reinstated
   - Holiday periods that were excluded

### Detailed View

Each student card includes a "+" button to expand additional details:

- **Calculation Window**: Exact date range used for the 5-week calculation
- **Holiday Impact**: How holiday exclusions affected the calculation
- **Incident List**: All incidents within the calculation window with their impact values
- **Holiday Impact**: Shows how holiday exclusions extended the reinstatement date beyond a simple 5-week calendar calculation

### Settings Persistence

The application automatically saves your configuration settings in the browser's local storage:
- **Holiday periods**: All configured holiday date ranges and names
- **Automatic loading**: Settings are restored when you reload the page
- **Automatic recalculation**: When you modify holiday dates after loading data, results update immediately

This means your holiday configuration will persist between sessions, and any changes to holiday settings will instantly recalculate the good standing analysis for immediate feedback.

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

**Detailed Information:**
- **Calculation window tracking** - Verifies start/end dates and holiday usage flags
- **Incident list validation** - Tests complete incident details with major values
- **Mixed incident types** - Validates suspension (3) vs major form (1) tracking
- **Holiday impact analysis** - Tests detailed calculation window with holiday exclusions

**School Calendar Logic:**
- **School day identification** - Weekends and holidays vs school days
- **School week calculations** - Adding/subtracting school weeks with holiday exclusion
- **Holiday integration** - Proper handling of holiday periods in calculations
- **Holiday impact analysis** - How holidays affect reinstatement calculations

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

**Basic View:**
```
Rey STAR                                                    [+]
Major incidents: 4
Controlling incident: 26/08/2025
Good standing reinstated: 30/09/2025
```

**Expanded View (click + button):**
```
Calculation Window
  30/07/2025 to 03/09/2025
  (Excludes holidays and weekends)

Incidents in Window
  05/08/2025 - DOE- Major Form (1 major)
  20/08/2025 - DOE- Major Form (1 major)
  26/08/2025 - DOE- Major Form (1 major)
  03/09/2025 - DOE- Major Form (1 major)

Holiday Impact
  📅 Without holidays: Would be 30/09/2025
  🏫 With holidays: 08/10/2025
  Difference: 8 days later due to holidays
```

The detailed view shows exactly how the calculation was performed, including the impact of holiday exclusions on the reinstatement timeline.