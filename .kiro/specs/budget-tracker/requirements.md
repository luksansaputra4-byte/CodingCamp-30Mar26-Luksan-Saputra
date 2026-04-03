# Requirements Document

## Introduction

A client-side budget tracker web application built with HTML, CSS, and vanilla JavaScript.
The app allows users to record spending transactions by name, amount, and category, view a
running total balance, and visualise spending distribution via a pie chart — all without a backend.

## Glossary

- **App**: The budget tracker web application running in the browser.
- **Transaction**: A single spending record with a name, amount, and category.
- **Category**: One of three fixed spending categories: Food, Transport, or Fun.
- **Balance**: The net total calculated as the sum of all Transaction amounts.
- **Transaction_List**: The scrollable collection of all recorded Transactions displayed in the UI.
- **Form**: The HTML input form used to add a new Transaction.
- **Chart**: A pie chart visualising the spending distribution across Categories.
- **Storage**: The browser's Local Storage API used to persist Transaction data client-side.

---

## Requirements

### Requirement 1: Add a Transaction

**User Story:** As a user, I want to fill in a form with an item name, amount, and category, so that I can record a spending transaction.

#### Acceptance Criteria

1. THE Form SHALL include an item name field, an amount field, and a category selector with the options Food, Transport, and Fun.
2. WHEN the user submits the Form with all fields filled in, THE App SHALL add the Transaction to the Transaction_List and update the Balance and Chart.
3. IF the user submits the Form with one or more empty fields, THEN THE App SHALL display an inline validation error and SHALL NOT save the Transaction.
4. IF the user enters a non-positive number in the amount field, THEN THE App SHALL display an inline validation error and SHALL NOT save the Transaction.
5. WHEN a Transaction is successfully added, THE Form SHALL reset all fields to their default empty state.

---

### Requirement 2: Display Total Balance

**User Story:** As a user, I want to see my total balance at the top of the page, so that I can understand my overall spending at a glance.

#### Acceptance Criteria

1. THE App SHALL display the current Balance at the top of the page.
2. WHEN a Transaction is added or deleted, THE App SHALL recalculate and re-render the Balance without requiring a page reload.

---

### Requirement 3: Display Transaction List

**User Story:** As a user, I want to see a scrollable list of all my transactions, so that I can review what I have recorded.

#### Acceptance Criteria

1. THE App SHALL render all Transactions in the Transaction_List showing each Transaction's name, amount, and category.
2. THE Transaction_List SHALL be scrollable when the number of Transactions exceeds the visible area.
3. WHEN no Transactions exist, THE App SHALL display an empty-state message in place of the Transaction_List.

---

### Requirement 4: Delete a Transaction

**User Story:** As a user, I want to delete a transaction, so that I can remove incorrect or unwanted entries.

#### Acceptance Criteria

1. THE App SHALL render a delete control on each Transaction entry in the Transaction_List.
2. WHEN the user activates the delete control for a Transaction, THE App SHALL remove that Transaction from the Transaction_List and update the Balance and Chart immediately.

---

### Requirement 5: Spending Distribution Chart

**User Story:** As a user, I want to see a pie chart of my spending by category, so that I can understand where my money is going.

#### Acceptance Criteria

1. THE App SHALL render a pie chart showing the proportion of total spending for each Category.
2. WHEN a Transaction is added or deleted, THE App SHALL update the Chart to reflect the current spending distribution without requiring a page reload.
3. WHERE no Transactions exist for a Category, THE App SHALL omit that Category from the Chart.

---

### Requirement 6: Persist Data Across Sessions

**User Story:** As a user, I want my transactions to be saved between browser sessions, so that I don't lose my data when I close or refresh the page.

#### Acceptance Criteria

1. WHEN a Transaction is added or deleted, THE App SHALL write the updated Transaction collection to Storage immediately.
2. WHEN the App initialises, THE App SHALL read all Transactions from Storage and render the Transaction_List, Balance, and Chart before accepting user input.
3. IF Storage contains no data on initialisation, THEN THE App SHALL initialise with an empty Transaction collection and display the empty-state message.

---

### Requirement 7: Custom Categories

**User Story:** As a user, I want to create my own spending categories in addition to the defaults, so that I can organise transactions in a way that fits my lifestyle.

#### Acceptance Criteria

1. THE App SHALL provide a control that allows the user to add a new custom Category by entering a name.
2. IF the user submits a custom Category name that is empty or already exists, THEN THE App SHALL display an inline validation error and SHALL NOT save the Category.
3. WHEN a custom Category is successfully added, THE App SHALL make it available as an option in the Form's category selector alongside the default Categories.
4. WHEN the App initialises, THE App SHALL read all custom Categories from Storage and include them in the category selector before accepting user input.
5. WHEN a custom Category is added, THE App SHALL write the updated Category collection to Storage immediately.

---

### Requirement 8: Monthly Summary View

**User Story:** As a user, I want to see a summary of my spending grouped by month, so that I can track how my expenses change over time.

#### Acceptance Criteria

1. THE App SHALL provide a Monthly_Summary view that groups Transactions by calendar month and displays the total spending for each month.
2. THE Monthly_Summary SHALL display each month in descending chronological order.
3. WHEN a Transaction is added or deleted, THE App SHALL update the Monthly_Summary to reflect the current data without requiring a page reload.
4. WHERE no Transactions exist for a given month, THE App SHALL omit that month from the Monthly_Summary.
5. WHEN the App initialises, THE App SHALL render the Monthly_Summary using the Transactions loaded from Storage.

---

### Requirement 9: Dark/Light Mode Toggle

**User Story:** As a user, I want to switch between a dark and light colour theme, so that I can use the app comfortably in different lighting conditions.

#### Acceptance Criteria

1. THE App SHALL provide a toggle control that switches the UI between a dark theme and a light theme.
2. WHEN the user activates the toggle, THE App SHALL apply the selected theme to all UI elements immediately without requiring a page reload.
3. WHEN the user selects a theme, THE App SHALL write the theme preference to Storage immediately.
4. WHEN the App initialises, THE App SHALL read the theme preference from Storage and apply it before rendering any UI content.
5. IF no theme preference exists in Storage on initialisation, THEN THE App SHALL apply the light theme as the default.
