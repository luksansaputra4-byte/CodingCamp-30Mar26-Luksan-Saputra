# Design Document: Budget Tracker

## Overview

A fully client-side budget tracker web application built with HTML, CSS, and vanilla JavaScript. The app runs entirely in the browser with no backend or build tools. All state is persisted in `localStorage`. The UI is a single-page application (SPA) rendered from a single `index.html`, styled by `css/style.css`, and driven by `js/app.js`.

Key capabilities:
- Record spending transactions (name, amount, category)
- View running total balance
- Visualise spending by category via a Chart.js pie chart
- Delete transactions
- Define custom categories
- View monthly spending summaries
- Toggle dark/light theme

---

## Architecture

The application follows a simple **Model → State → Render** cycle with no framework:

```
User Action
    │
    ▼
Event Handler (js/app.js)
    │
    ├─► Mutate State (in-memory JS objects)
    │
    ├─► Persist to localStorage
    │
    └─► Re-render affected UI regions
```

All state lives in a single `AppState` object in memory. On every mutation the relevant slice is serialised to `localStorage` and the affected DOM regions are re-rendered. There is no virtual DOM — targeted `innerHTML` replacement keeps re-renders cheap.

### File Structure

```
index.html          – markup skeleton, Chart.js CDN script tag
css/style.css       – all styles, CSS custom properties for theming
js/app.js           – all application logic
```

Chart.js is loaded from a CDN (`<script src="https://cdn.jsdelivr.net/npm/chart.js">`). No other external dependencies are required.

---

## Components and Interfaces

### DOM Regions

| Region ID            | Purpose                                      |
|----------------------|----------------------------------------------|
| `#balance`           | Displays current total balance               |
| `#transaction-form`  | Add-transaction form                         |
| `#transaction-list`  | Scrollable list of transaction entries       |
| `#chart-container`   | Wraps the Chart.js `<canvas>`                |
| `#monthly-summary`   | Monthly grouped spending table               |
| `#category-form`     | Add-custom-category form                     |
| `#theme-toggle`      | Dark/light mode toggle button                |

### JavaScript Module Boundaries (within `js/app.js`)

Although everything lives in one file, the code is organised into clearly separated sections:

```
Storage        – read/write helpers for localStorage keys
State          – in-memory AppState object + mutation helpers
Validation     – pure functions: validateTransaction, validateCategory
Render         – pure functions: renderBalance, renderList, renderChart,
                 renderMonthlySummary, renderCategoryOptions
Handlers       – DOM event listeners wired up in init()
init()         – entry point: load state, render all, attach listeners
```

#### Key Function Signatures

```js
// Storage
function loadState()                          // → AppState
function saveTransactions(transactions)       // → void
function saveCategories(categories)           // → void
function saveTheme(theme)                     // → void

// Validation
function validateTransaction(name, amount, category)  // → { valid, errors }
function validateCategory(name, existingCategories)   // → { valid, error }

// State mutations
function addTransaction(tx)                   // mutates state, persists, re-renders
function deleteTransaction(id)                // mutates state, persists, re-renders
function addCategory(name)                    // mutates state, persists, re-renders
function setTheme(theme)                      // mutates state, persists, applies class

// Render
function renderBalance()                      // → void
function renderList()                         // → void
function renderChart()                        // → void
function renderMonthlySummary()               // → void
function renderCategoryOptions()              // → void
```

---

## Data Models

### Transaction

```js
{
  id:        string,   // crypto.randomUUID() or Date.now().toString()
  name:      string,   // non-empty item name
  amount:    number,   // positive number (spending amount)
  category:  string,   // category name (default or custom)
  timestamp: number    // Date.now() at creation time (used for monthly grouping)
}
```

### AppState

```js
{
  transactions: Transaction[],   // ordered by insertion (newest first for display)
  categories:   string[],        // default ["Food","Transport","Fun"] + custom
  theme:        "light" | "dark"
}
```

### localStorage Keys

| Key                        | Value                          |
|----------------------------|--------------------------------|
| `budget_tracker_txns`      | JSON array of Transaction      |
| `budget_tracker_categories`| JSON array of custom category strings |
| `budget_tracker_theme`     | `"light"` or `"dark"`          |

Default categories (`Food`, `Transport`, `Fun`) are hardcoded constants and are not stored in `localStorage`. Only user-added custom categories are persisted under `budget_tracker_categories`.

### Balance Calculation

```
balance = transactions.reduce((sum, tx) => sum - tx.amount, 0)
```

Transactions represent spending (outflows), so the balance decreases with each entry.

### Monthly Grouping Key

```js
// key format: "YYYY-MM"
const key = new Date(tx.timestamp).toISOString().slice(0, 7);
```

Months are sorted descending by key string comparison (ISO format sorts correctly lexicographically).

---


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Valid transaction submission adds to list and updates balance

*For any* valid transaction (non-empty name, positive amount, existing category), submitting the add-transaction form should result in the transaction appearing in the transaction list and the displayed balance decreasing by the transaction amount.

**Validates: Requirements 1.2, 2.2**

---

### Property 2: Invalid transaction inputs are rejected

*For any* form submission where the name is empty/whitespace, the amount is non-positive (≤ 0), or the category is unset, the transaction should be rejected, the transaction list should remain unchanged, and a validation error should be displayed.

**Validates: Requirements 1.3, 1.4**

---

### Property 3: Form resets after successful submission

*For any* valid transaction submission, after the transaction is added all form fields (name, amount, category) should be reset to their default empty/unselected state.

**Validates: Requirements 1.5**

---

### Property 4: Transaction list renders all fields for every transaction

*For any* non-empty set of transactions in state, the rendered transaction list should contain one entry per transaction, and each entry should display the transaction's name, amount, category, and a delete control.

**Validates: Requirements 3.1, 4.1**

---

### Property 5: Delete removes transaction and updates balance

*For any* transaction in the list, activating its delete control should remove exactly that transaction from the list and update the displayed balance to equal the sum of the remaining transactions.

**Validates: Requirements 4.2, 2.2**

---

### Property 6: Chart data reflects per-category totals

*For any* set of transactions, the chart dataset should contain exactly one entry per category that has at least one transaction, and each entry's value should equal the sum of amounts for that category. Categories with zero spending should be absent from the chart data.

**Validates: Requirements 5.1, 5.3**

---

### Property 7: Transaction persistence round-trip

*For any* sequence of add and delete operations, the transactions written to `localStorage` should exactly match the in-memory transaction list, and re-initialising the app from that storage should produce an identical rendered state (list, balance, chart).

**Validates: Requirements 6.1, 6.2**

---

### Property 8: Category validation rejects empty and duplicate names

*For any* category submission where the name is empty/whitespace or already exists in the category list, the submission should be rejected, the category list should remain unchanged, and a validation error should be displayed.

**Validates: Requirements 7.2**

---

### Property 9: Category addition round-trip

*For any* valid new category name, after adding it the category selector should contain the new option alongside all previous categories, and `localStorage` should contain the updated category list. Re-initialising the app should restore the custom category in the selector.

**Validates: Requirements 7.3, 7.4, 7.5**

---

### Property 10: Monthly summary groups correctly and sorts descending

*For any* set of transactions spanning one or more calendar months, the monthly summary should contain exactly one entry per month that has transactions, each entry's total should equal the sum of amounts for that month, and the entries should be ordered from most recent to oldest. Months with no transactions should be absent.

**Validates: Requirements 8.1, 8.2, 8.4**

---

### Property 11: Theme toggle applies and persists

*For any* theme toggle action, the document should immediately reflect the selected theme (via a CSS class), `localStorage` should contain the selected theme value, and re-initialising the app should apply the same theme before any content renders.

**Validates: Requirements 9.2, 9.3, 9.4**

---

## Error Handling

### Validation Errors

All validation is synchronous and client-side. Errors are displayed inline adjacent to the offending field and cleared on the next valid submission attempt.

| Scenario | Error Location | Message |
|---|---|---|
| Empty transaction name | Below name field | "Item name is required." |
| Non-positive amount | Below amount field | "Amount must be a positive number." |
| No category selected | Below category selector | "Please select a category." |
| Empty custom category name | Below category input | "Category name is required." |
| Duplicate custom category | Below category input | "Category already exists." |

### localStorage Errors

`localStorage` can throw in private browsing mode or when storage quota is exceeded. All read/write calls are wrapped in `try/catch`. On read failure the app falls back to default empty state. On write failure a non-blocking console warning is emitted (silent failure to the user — data loss is preferable to a broken UI).

```js
function saveTransactions(transactions) {
  try {
    localStorage.setItem('budget_tracker_txns', JSON.stringify(transactions));
  } catch (e) {
    console.warn('Budget Tracker: could not persist transactions.', e);
  }
}
```

### Malformed Storage Data

On initialisation, if the JSON stored in `localStorage` cannot be parsed (e.g. corrupted data), the app falls back to an empty state and overwrites the corrupted entry.

```js
function loadTransactions() {
  try {
    return JSON.parse(localStorage.getItem('budget_tracker_txns') || '[]');
  } catch {
    return [];
  }
}
```

### Chart.js Unavailable

If Chart.js fails to load from CDN, the chart canvas will be empty. No error is thrown to the user — the rest of the app remains fully functional. A `console.error` is emitted.

---

## Testing Strategy

### Dual Testing Approach

Both unit tests and property-based tests are required. They are complementary:
- Unit tests verify specific examples, edge cases, and integration points.
- Property-based tests verify universal correctness across randomised inputs.

### Unit Tests

Unit tests cover:
- Specific examples of valid and invalid form submissions
- Empty-state rendering (no transactions, no custom categories, no theme preference in storage)
- Default theme fallback (Requirement 9.5)
- Balance display presence (Requirement 2.1)
- Toggle control presence (Requirement 9.1)
- Category control presence (Requirement 7.1)

Framework: plain assertions with a minimal test runner (e.g. `qunit` loaded from CDN, or a hand-rolled `assert` helper) — no build tools required.

### Property-Based Tests

Property-based tests use **fast-check** (loaded from CDN via `<script src="https://cdn.jsdelivr.net/npm/fast-check">`).

Each property test runs a minimum of **100 iterations**.

Each test is tagged with a comment in the format:
`// Feature: budget-tracker, Property N: <property text>`

| Property | Test Description | fast-check Arbitraries |
|---|---|---|
| P1 | Valid transaction grows list and updates balance | `fc.string()`, `fc.float({min:0.01})`, `fc.constantFrom(...categories)` |
| P2 | Invalid inputs are rejected | `fc.oneof(emptyString, nonPositiveFloat, missingCategory)` |
| P3 | Form resets after submission | same as P1 |
| P4 | List renders all fields | `fc.array(transactionArb)` |
| P5 | Delete removes and updates balance | `fc.array(transactionArb, {minLength:1})` + random index |
| P6 | Chart data matches per-category totals | `fc.array(transactionArb)` |
| P7 | Transaction persistence round-trip | `fc.array(transactionArb)` |
| P8 | Category validation rejects bad names | `fc.oneof(emptyString, existingCategoryName)` |
| P9 | Category addition round-trip | `fc.string({minLength:1})` filtered to non-duplicates |
| P10 | Monthly summary grouping and sort | `fc.array(transactionArb)` with varied timestamps |
| P11 | Theme toggle applies and persists | `fc.constantFrom("light", "dark")` |

Each correctness property is implemented by exactly one property-based test.

### Test File Location

Tests live in a single `tests/app.test.js` file loaded by `tests/index.html` (no build step required). The test HTML page loads `js/app.js`, `fast-check`, and the test runner from CDN.
