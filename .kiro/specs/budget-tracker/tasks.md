# Implementation Plan: Budget Tracker

## Overview

Implement a single-page client-side budget tracker using HTML, CSS, and vanilla JavaScript. No build tools or frameworks. Chart.js and fast-check are loaded from CDN. All state persists in localStorage. Tests live in `tests/app.test.js` loaded by `tests/index.html`.

## Tasks

- [x] 1. Scaffold project structure and test harness
  - Create `index.html` with semantic skeleton: `#balance`, `#transaction-form`, `#transaction-list`, `#chart-container`, `#monthly-summary`, `#category-form`, `#theme-toggle`
  - Add Chart.js CDN `<script>` tag in `index.html`
  - Create empty `css/style.css` and `js/app.js` linked from `index.html`
  - Create `tests/index.html` loading `js/app.js`, fast-check CDN, and `tests/app.test.js`
  - Create `tests/app.test.js` with a minimal pass/fail assertion helper
  - _Requirements: 1.1, 2.1, 9.1, 7.1_

- [x] 2. Implement storage helpers and state initialisation
  - [x] 2.1 Write `loadState()`, `saveTransactions()`, `saveCategories()`, `saveTheme()` in `js/app.js`
    - Wrap all `localStorage` calls in `try/catch`; fall back to defaults on parse failure
    - Default categories constant: `["Food", "Transport", "Fun"]`
    - _Requirements: 6.1, 6.2, 6.3, 7.4, 9.4, 9.5_

  - [x] 2.2 Write property test for transaction persistence round-trip (Property 7)
    - `// Feature: budget-tracker, Property 7: Transaction persistence round-trip`
    - Use `fc.array(transactionArb)` to generate sequences of transactions
    - Assert `loadState().transactions` equals in-memory list after `saveTransactions()`
    - **Property 7: Transaction persistence round-trip**
    - **Validates: Requirements 6.1, 6.2**

- [x] 3. Implement validation functions
  - [x] 3.1 Write `validateTransaction(name, amount, category)` returning `{ valid, errors }`
    - Reject empty/whitespace name, non-positive amount, missing category
    - _Requirements: 1.3, 1.4_

  - [x] 3.2 Write `validateCategory(name, existingCategories)` returning `{ valid, error }`
    - Reject empty/whitespace name and names already in the combined category list
    - _Requirements: 7.2_

  - [x] 3.3 Write property test for invalid transaction rejection (Property 2)
    - `// Feature: budget-tracker, Property 2: Invalid transaction inputs are rejected`
    - Use `fc.oneof(emptyString, nonPositiveFloat, missingCategory)` arbitraries
    - Assert `validateTransaction` returns `valid: false` for all generated invalid inputs
    - **Property 2: Invalid transaction inputs are rejected**
    - **Validates: Requirements 1.3, 1.4**

  - [x] 3.4 Write property test for category validation (Property 8)
    - `// Feature: budget-tracker, Property 8: Category validation rejects empty and duplicate names`
    - Use `fc.oneof(emptyString, existingCategoryName)` arbitraries
    - Assert `validateCategory` returns `valid: false` for all generated invalid inputs
    - **Property 8: Category validation rejects empty and duplicate names**
    - **Validates: Requirements 7.2**

- [x] 4. Implement core render functions
  - [x] 4.1 Write `renderBalance()` — reads `state.transactions`, computes balance, updates `#balance`
    - Balance formula: `transactions.reduce((sum, tx) => sum - tx.amount, 0)`
    - _Requirements: 2.1, 2.2_

  - [x] 4.2 Write `renderList()` — renders all transactions into `#transaction-list` with name, amount, category, and a delete button per entry; shows empty-state message when list is empty
    - _Requirements: 3.1, 3.2, 3.3, 4.1_

  - [x] 4.3 Write `renderCategoryOptions()` — populates the category `<select>` in `#transaction-form` with default + custom categories
    - _Requirements: 1.1, 7.3_

  - [x] 4.4 Write `renderChart()` — builds/updates Chart.js pie chart in `#chart-container` from per-category totals; omits zero-spend categories; guards against Chart.js CDN failure with `console.error`
    - _Requirements: 5.1, 5.2, 5.3_

  - [x] 4.5 Write `renderMonthlySummary()` — groups transactions by `"YYYY-MM"` key, sums amounts per month, renders into `#monthly-summary` sorted descending; omits months with no transactions
    - _Requirements: 8.1, 8.2, 8.4, 8.5_

  - [x] 4.6 Write property test for list rendering (Property 4)
    - `// Feature: budget-tracker, Property 4: Transaction list renders all fields for every transaction`
    - Use `fc.array(transactionArb)` to set `state.transactions`, call `renderList()`, assert DOM entry count and field presence
    - **Property 4: Transaction list renders all fields for every transaction**
    - **Validates: Requirements 3.1, 4.1**

  - [x] 4.7 Write property test for chart data (Property 6)
    - `// Feature: budget-tracker, Property 6: Chart data reflects per-category totals`
    - Use `fc.array(transactionArb)`, call `renderChart()`, assert one dataset entry per non-zero category with correct summed value
    - **Property 6: Chart data reflects per-category totals**
    - **Validates: Requirements 5.1, 5.3**

  - [ ] 4.8 Write property test for monthly summary (Property 10)
    - `// Feature: budget-tracker, Property 10: Monthly summary groups correctly and sorts descending`
    - Use `fc.array(transactionArb)` with varied timestamps, call `renderMonthlySummary()`, assert one row per month, correct totals, descending order
    - **Property 10: Monthly summary groups correctly and sorts descending**
    - **Validates: Requirements 8.1, 8.2, 8.4**

- [ ] 5. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Implement state mutation handlers
  - [x] 6.1 Write `addTransaction(tx)` — validates, pushes to `state.transactions`, calls `saveTransactions()`, calls `renderBalance()`, `renderList()`, `renderChart()`, `renderMonthlySummary()`, resets form
    - _Requirements: 1.2, 1.5, 2.2, 5.2, 8.3_

  - [ ]* 6.2 Write property test for valid transaction submission (Property 1)
    - `// Feature: budget-tracker, Property 1: Valid transaction submission adds to list and updates balance`
    - Use `fc.string({minLength:1})`, `fc.float({min:0.01})`, `fc.constantFrom(...categories)` arbitraries
    - Assert list length increases by 1 and balance decreases by `tx.amount`
    - **Property 1: Valid transaction submission adds to list and updates balance**
    - **Validates: Requirements 1.2, 2.2**

  - [ ]* 6.3 Write property test for form reset (Property 3)
    - `// Feature: budget-tracker, Property 3: Form resets after successful submission`
    - After calling `addTransaction()` with valid input, assert all form fields are empty/default
    - **Property 3: Form resets after successful submission**
    - **Validates: Requirements 1.5**

  - [x] 6.4 Write `deleteTransaction(id)` — filters `state.transactions`, calls `saveTransactions()`, calls `renderBalance()`, `renderList()`, `renderChart()`, `renderMonthlySummary()`
    - _Requirements: 4.2, 2.2, 5.2, 8.3_

  - [ ]* 6.5 Write property test for delete (Property 5)
    - `// Feature: budget-tracker, Property 5: Delete removes transaction and updates balance`
    - Use `fc.array(transactionArb, {minLength:1})` and a random index; call `deleteTransaction()`, assert list shrinks by 1 and balance equals sum of remaining
    - **Property 5: Delete removes transaction and updates balance**
    - **Validates: Requirements 4.2, 2.2**

  - [x] 6.6 Write `addCategory(name)` — validates, pushes to `state.categories`, calls `saveCategories()`, calls `renderCategoryOptions()`, clears category form
    - _Requirements: 7.2, 7.3, 7.5_

  - [ ]* 6.7 Write property test for category addition round-trip (Property 9)
    - `// Feature: budget-tracker, Property 9: Category addition round-trip`
    - Use `fc.string({minLength:1})` filtered to non-duplicates; call `addCategory()`, assert selector contains new option and `localStorage` reflects updated list
    - **Property 9: Category addition round-trip**
    - **Validates: Requirements 7.3, 7.4, 7.5**

  - [x] 6.8 Write `setTheme(theme)` — sets `document.body` class, calls `saveTheme()`, updates toggle button label
    - _Requirements: 9.2, 9.3_

  - [ ]* 6.9 Write property test for theme toggle (Property 11)
    - `// Feature: budget-tracker, Property 11: Theme toggle applies and persists`
    - Use `fc.constantFrom("light", "dark")`; call `setTheme()`, assert body class and `localStorage` value match, then simulate re-init and assert theme applied
    - **Property 11: Theme toggle applies and persists**
    - **Validates: Requirements 9.2, 9.3, 9.4**

- [x] 7. Wire up event listeners and `init()`
  - [x] 7.1 Write `init()` — calls `loadState()`, applies theme, calls all render functions, attaches submit handler on `#transaction-form`, click handler on `#transaction-list` (event delegation for delete), submit handler on `#category-form`, click handler on `#theme-toggle`
    - _Requirements: 6.2, 6.3, 9.4, 9.5_

  - [x] 7.2 Attach inline validation error display to form submit handlers — show errors adjacent to offending fields, clear on next submission attempt
    - _Requirements: 1.3, 1.4, 7.2_

- [x] 8. Implement HTML structure in `index.html`
  - Add all required DOM regions with correct IDs matching the design
  - Include `<canvas id="spending-chart">` inside `#chart-container`
  - Add `<select id="category-select">` inside `#transaction-form`
  - Add error message `<span>` elements adjacent to each form field
  - _Requirements: 1.1, 2.1, 3.1, 5.1, 7.1, 9.1_

- [x] 9. Implement CSS styling in `css/style.css`
  - [x] 9.1 Define CSS custom properties for light theme on `:root` and dark theme on `body.dark`
    - Cover background, surface, text, accent, and border colours
    - _Requirements: 9.2_

  - [x] 9.2 Style layout, typography, form controls, transaction list (scrollable), and chart container
    - _Requirements: 3.2_

  - [x] 9.3 Style the theme toggle button and ensure all interactive elements have visible focus styles
    - _Requirements: 9.1_

- [x] 10. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Property tests use fast-check loaded from CDN — no build step required
- Unit tests for empty-state rendering, default theme fallback, and control presence should be added to `tests/app.test.js` alongside the property tests
 