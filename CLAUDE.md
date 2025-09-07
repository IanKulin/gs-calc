# Claude Code Configuration

This file contains commands and information for Claude Code to help with development tasks.

## Testing

To run tests, use:
```bash
node --test
```

This project uses Node.js built-in test runner instead of npm/package.json.

## Project Structure

### Core Files
- `goodStandingCalculator.js` - Core calculation logic for determining student good standing status based on major behavioral incidents and suspensions over 5-week periods
- `goodStandingCalculator.test.js` - Tests for the good standing calculator logic
- `schoolCalendar.js` - School calendar and holiday management system with functions to handle school days, holidays, and date calculations that exclude weekends and holiday periods
- `schoolCalendar.test.js` - Tests for school calendar and holiday functions

### Web Interface
- `index.html` - Main web interface with file upload area, holiday configuration, and results display for the good standing calculator
- `app.js` - Client-side JavaScript handling file uploads, CSV parsing, holiday period management, and UI interactions for the web interface
- `styles.css` - Complete CSS styling system with design tokens, responsive layout, and styled components for the web interface

### Documentation and Rules
- `good-standing-rules.md` - Business rules documentation explaining the 5-week rolling calculation period, major forms, suspensions, and reinstatement logic
- `README.md` - Project documentation
- `CLAUDE.md` - This configuration file for Claude Code development assistance

### Data Files  
- `ChronicleAllEntries-*.csv` - Sample CSV data files containing behavioral incident records from Compass (school management system)

## Common Tasks

### Running Tests
```bash
node --test
```

### Using the Web Interface
Open `index.html` in a web browser to:
- Upload Chronicle CSV files via drag-and-drop or file selection
- Configure holiday periods for accurate school day calculations
- View good standing analysis and at-risk student reports
