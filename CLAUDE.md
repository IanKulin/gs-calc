# Claude Code Configuration

This file contains commands and information for Claude Code to help with development tasks.

## Testing

To run tests, use:
```bash
node --test
```

This project uses Node.js built-in test runner instead of npm/package.json.

## Project Structure

- `goodStandingCalculator.js` - Core calculation logic for student good standing
- `goodStandingCalculator.test.js` - Tests for the calculator
- `schoolCalendar.js` - School calendar and holiday logic  
- `schoolCalendar.test.js` - Tests for school calendar functions
- `index.html` - Web interface for the calculator
- `ChronicleAllEntries-*.csv` - Sample data files

## Common Tasks

### Running Tests
```bash
node --test
```

### Testing with Sample Data
```bash
node debug-rey.js
node debug-rey2.js
node debug-display.js
```
