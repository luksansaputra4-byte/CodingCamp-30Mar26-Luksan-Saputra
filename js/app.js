// Budget Tracker - js/app.js

// ── Constants ────────────────────────────────────────────────────────────────

const DEFAULT_CATEGORIES = ['Food', 'Transport', 'Fun'];

const STORAGE_KEYS = {
  transactions: 'budget_tracker_txns',
  categories:   'budget_tracker_categories',
  theme:        'budget_tracker_theme',
};

// ── Storage helpers ──────────────────────────────────────────────────────────

/**
 * Load full application state from localStorage.
 * Falls back to defaults on any parse or read failure.
 * @returns {{ transactions: object[], categories: string[], theme: string }}
 */
function loadState() {
  let transactions = [];
  let customCategories = [];
  let theme = 'light';

  try {
    const raw = localStorage.getItem(STORAGE_KEYS.transactions);
    if (raw !== null) {
      transactions = JSON.parse(raw);
    }
  } catch (e) {
    console.warn('Budget Tracker: could not load transactions from storage.', e);
    transactions = [];
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEYS.categories);
    if (raw !== null) {
      customCategories = JSON.parse(raw);
    }
  } catch (e) {
    console.warn('Budget Tracker: could not load categories from storage.', e);
    customCategories = [];
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEYS.theme);
    if (raw === 'dark' || raw === 'light') {
      theme = raw;
    }
  } catch (e) {
    console.warn('Budget Tracker: could not load theme from storage.', e);
    theme = 'light';
  }

  return {
    transactions,
    categories: DEFAULT_CATEGORIES.concat(customCategories),
    theme,
  };
}

/**
 * Persist the transactions array to localStorage.
 * @param {object[]} transactions
 */
function saveTransactions(transactions) {
  try {
    localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
  } catch (e) {
    console.warn('Budget Tracker: could not persist transactions.', e);
  }
}

/**
 * Persist only the custom (non-default) categories to localStorage.
 * @param {string[]} categories - Full category list (defaults + custom)
 */
function saveCategories(categories) {
  try {
    const custom = categories.filter(c => !DEFAULT_CATEGORIES.includes(c));
    localStorage.setItem(STORAGE_KEYS.categories, JSON.stringify(custom));
  } catch (e) {
    console.warn('Budget Tracker: could not persist categories.', e);
  }
}

/**
 * Persist the theme preference to localStorage.
 * @param {'light'|'dark'} theme
 */
function saveTheme(theme) {
  try {
    localStorage.setItem(STORAGE_KEYS.theme, theme);
  } catch (e) {
    console.warn('Budget Tracker: could not persist theme.', e);
  }
}

// ── Validation ───────────────────────────────────────────────────────────────

/**
 * Validate a transaction before adding it.
 * @param {string} name
 * @param {number|string} amount
 * @param {string} category
 * @returns {{ valid: boolean, errors: { name?: string, amount?: string, category?: string } }}
 */
function validateTransaction(name, amount, category) {
  const errors = {};

  if (!name || !name.trim()) {
    errors.name = 'Item name is required.';
  }

  if (!amount || Number(amount) <= 0 || isNaN(Number(amount))) {
    errors.amount = 'Amount must be a positive number.';
  }

  if (!category || !category.trim()) {
    errors.category = 'Please select a category.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

/**
 * Validate a new custom category name.
 * @param {string} name
 * @param {string[]} existingCategories - Combined list of default + custom categories
 * @returns {{ valid: boolean, error?: string }}
 */
function validateCategory(name, existingCategories) {
  if (!name || !name.trim()) {
    return { valid: false, error: 'Category name is required.' };
  }

  if (existingCategories.includes(name)) {
    return { valid: false, error: 'Category already exists.' };
  }

  return { valid: true };
}

// ── State initialisation ─────────────────────────────────────────────────────

/** @type {{ transactions: object[], categories: string[], theme: string }} */
const state = loadState();

// ── Render ───────────────────────────────────────────────────────────────────

/** @type {Chart|null} */
let chartInstance = null;

/**
 * Compute and display the current balance in #balance.
 * Balance decreases with each spending transaction.
 */
function renderBalance() {
  const balance = state.transactions.reduce((sum, tx) => sum - tx.amount, 0);
  const el = document.getElementById('balance');
  if (el) el.textContent = '$' + balance.toFixed(2);
}

/**
 * Render all transactions into #transaction-list.
 * Shows an empty-state message when there are no transactions.
 */
function renderList() {
  const list = document.getElementById('transaction-list');
  if (!list) return;

  if (state.transactions.length === 0) {
    list.innerHTML = '<li class="empty-state">No transactions yet.</li>';
    return;
  }

  list.innerHTML = state.transactions.map(tx =>
    '<li data-id="' + tx.id + '">' +
      '<span class="tx-name">' + escapeHtml(tx.name) + '</span>' +
      '<span class="tx-amount">$' + Number(tx.amount).toFixed(2) + '</span>' +
      '<span class="tx-category">' + escapeHtml(tx.category) + '</span>' +
      '<button class="delete-btn" data-id="' + tx.id + '" aria-label="Delete ' + escapeHtml(tx.name) + '">Delete</button>' +
    '</li>'
  ).join('');
}

/**
 * Escape HTML special characters to prevent XSS.
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Populate the category <select> with default + custom categories.
 */
function renderCategoryOptions() {
  const select = document.getElementById('category-select');
  if (!select) return;

  const current = select.value;
  select.innerHTML = '<option value="">-- Select category --</option>' +
    state.categories.map(c =>
      '<option value="' + escapeHtml(c) + '">' + escapeHtml(c) + '</option>'
    ).join('');

  // Restore previously selected value if still valid
  if (current && state.categories.includes(current)) {
    select.value = current;
  }
}

/**
 * Build or update the Chart.js pie chart showing per-category spending totals.
 * Omits categories with zero spend. Guards against Chart.js CDN failure.
 */
function renderChart() {
  try {
    if (typeof Chart === 'undefined') {
      console.error('Budget Tracker: Chart.js is not available.');
      return;
    }

    const totals = {};
    state.transactions.forEach(tx => {
      totals[tx.category] = (totals[tx.category] || 0) + tx.amount;
    });

    const labels = Object.keys(totals).filter(k => totals[k] > 0);
    const data = labels.map(k => totals[k]);

    const canvas = document.getElementById('spending-chart');
    if (!canvas) return;

    if (chartInstance) {
      chartInstance.destroy();
      chartInstance = null;
    }

    if (labels.length === 0) return;

    chartInstance = new Chart(canvas, {
      type: 'pie',
      data: {
        labels,
        datasets: [{
          data,
          backgroundColor: [
            '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0',
            '#9966FF', '#FF9F40', '#C9CBCF',
          ],
        }],
      },
      options: {
        responsive: true,
        plugins: { legend: { position: 'bottom' } },
      },
    });
  } catch (e) {
    console.error('Budget Tracker: failed to render chart.', e);
  }
}

/**
 * Render the monthly spending summary into #monthly-summary, sorted descending.
 * Omits months with no transactions.
 */
function renderMonthlySummary() {
  const container = document.getElementById('monthly-summary');
  if (!container) return;

  if (state.transactions.length === 0) {
    container.innerHTML = '<p class="empty-state">No transactions yet.</p>';
    return;
  }

  const monthly = {};
  state.transactions.forEach(tx => {
    const key = new Date(tx.timestamp).toISOString().slice(0, 7);
    monthly[key] = (monthly[key] || 0) + tx.amount;
  });

  const sorted = Object.keys(monthly).sort((a, b) => b.localeCompare(a));

  container.innerHTML = '<table><thead><tr><th>Month</th><th>Total</th></tr></thead><tbody>' +
    sorted.map(key =>
      '<tr><td>' + key + '</td><td>$' + monthly[key].toFixed(2) + '</td></tr>'
    ).join('') +
    '</tbody></table>';
}

// ── State mutations ──────────────────────────────────────────────────────────

/**
 * Add a new transaction to state, persist, and re-render.
 * Requirements: 1.2, 1.5, 2.2, 5.2, 8.3
 * @param {{ name: string, amount: number|string, category: string }} tx
 * @returns {{ success: boolean, errors?: object }}
 */
function addTransaction(tx) {
  const { valid, errors } = validateTransaction(tx.name, tx.amount, tx.category);
  if (!valid) {
    return { success: false, errors };
  }

  const newTx = {
    id: (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID()
      : Date.now().toString(),
    name: tx.name.trim(),
    amount: Number(tx.amount),
    category: tx.category,
    timestamp: Date.now(),
  };

  state.transactions.push(newTx);
  saveTransactions(state.transactions);

  renderBalance();
  renderList();
  renderChart();
  renderMonthlySummary();

  const nameEl = document.getElementById('item-name');
  const amountEl = document.getElementById('item-amount');
  const categoryEl = document.getElementById('category-select');
  if (nameEl) nameEl.value = '';
  if (amountEl) amountEl.value = '';
  if (categoryEl) categoryEl.value = '';

  return { success: true };
}

/**
 * Delete a transaction by id, persist, and re-render.
 * Requirements: 4.2, 2.2, 5.2, 8.3
 * @param {string} id
 */
function deleteTransaction(id) {
  state.transactions = state.transactions.filter(tx => tx.id !== id);
  saveTransactions(state.transactions);

  renderBalance();
  renderList();
  renderChart();
  renderMonthlySummary();
}

/**
 * Add a new custom category, persist, and re-render the category selector.
 * Requirements: 7.2, 7.3, 7.5
 * @param {string} name
 * @returns {{ success: boolean, error?: string }}
 */
function addCategory(name) {
  const { valid, error } = validateCategory(name, state.categories);
  if (!valid) {
    return { success: false, error };
  }

  state.categories.push(name);
  saveCategories(state.categories);
  renderCategoryOptions();

  const categoryNameEl = document.getElementById('category-name');
  if (categoryNameEl) categoryNameEl.value = '';

  return { success: true };
}

/**
 * Apply a theme, persist, and update the toggle button label.
 * Requirements: 9.2, 9.3
 * @param {'light'|'dark'} theme
 */
function setTheme(theme) {
  state.theme = theme;

  if (theme === 'dark') {
    document.body.classList.add('dark');
    document.body.classList.remove('light');
  } else {
    document.body.classList.add('light');
    document.body.classList.remove('dark');
  }

  saveTheme(theme);

  const toggleBtn = document.getElementById('theme-toggle');
  if (toggleBtn) {
    toggleBtn.textContent = theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode';
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Show an inline validation error message.
 * @param {string} elementId - The id of the <span> error element
 * @param {string} message
 */
function showError(elementId, message) {
  const el = document.getElementById(elementId);
  if (el) el.textContent = message;
}

/**
 * Clear one or more inline validation error elements.
 * @param {...string} elementIds
 */
function clearErrors(...elementIds) {
  elementIds.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = '';
  });
}

// ─── init() ───────────────────────────────────────────────────────────────────

/**
 * Application entry point.
 * Loads persisted state, applies theme, renders all UI regions, and wires up
 * all event listeners.
 * Requirements: 6.2, 6.3, 9.4, 9.5
 */
function init() {
  // Load persisted state (transactions, custom categories, theme)
  loadState();

  // Apply saved theme before any content renders (Requirements 9.4, 9.5)
  setTheme(state.theme);

  // Render all UI regions
  renderBalance();
  renderCategoryOptions();
  renderList();
  renderChart();
  renderMonthlySummary();

  // ── #transaction-form submit handler ──────────────────────────────────────
  // Requirements: 1.2, 1.3, 1.4, 1.5
  const txForm = document.getElementById('transaction-form');
  if (txForm) {
    txForm.addEventListener('submit', function (e) {
      e.preventDefault();

      // Clear previous errors on each new attempt
      clearErrors('tx-name-error', 'tx-amount-error', 'tx-category-error');

      const name     = document.getElementById('tx-name').value;
      const amount   = parseFloat(document.getElementById('tx-amount').value);
      const category = document.getElementById('category-select').value;

      const { valid, errors } = validateTransaction(name, amount, category);

      if (!valid) {
        if (errors.name)     showError('tx-name-error',     errors.name);
        if (errors.amount)   showError('tx-amount-error',   errors.amount);
        if (errors.category) showError('tx-category-error', errors.category);
        return;
      }

      addTransaction({ name: name.trim(), amount, category });
    });
  }

  // ── #transaction-list click handler (event delegation for delete) ──────────
  // Requirements: 4.2
  const txList = document.getElementById('transaction-list');
  if (txList) {
    txList.addEventListener('click', function (e) {
      const btn = e.target.closest('button.delete-btn[data-id]');
      if (btn) {
        deleteTransaction(btn.dataset.id);
      }
    });
  }

  // ── #category-form submit handler ─────────────────────────────────────────
  // Requirements: 7.2, 7.3, 7.5
  const catForm = document.getElementById('category-form');
  if (catForm) {
    catForm.addEventListener('submit', function (e) {
      e.preventDefault();

      // Clear previous error on each new attempt
      clearErrors('category-name-error');

      const name = document.getElementById('category-name').value;
      const result = addCategory(name);

      if (!result.success) {
        showError('category-name-error', result.error);
      }
    });
  }

  // ── #theme-toggle click handler ───────────────────────────────────────────
  // Requirements: 9.2, 9.3
  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      setTheme(state.theme === 'dark' ? 'light' : 'dark');
    });
  }
}

// Bootstrap the app once the DOM is ready
document.addEventListener('DOMContentLoaded', init);
