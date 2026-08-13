// ── Unique ID helper ──────────────────────────────────────────────────────────
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

let expenses = [];

async function fetchExpenses() {
  try {
    const res = await fetch('http://localhost:3000/api/expenses');
    if (res.ok) {
      const data = await res.json();
      // MySQL DECIMAL comes back as a string, parse it to float
      expenses = data.map(e => ({ ...e, amount: parseFloat(e.amount) }));
      renderExpenses();
    }
  } catch (err) {
    console.error('Error fetching expenses:', err);
  }
}

// ── Active filter state: 'all' | 'month' | 'year' ────────────────────────────
let currentFilter = 'all';

// ── DOM References ─────────────────────────────────────────────────────────────
const form            = document.getElementById('expenseForm');
const expenseList     = document.getElementById('expenseList');
const totalExpense    = document.getElementById('totalExpense');
const monthlyExpense  = document.getElementById('monthlyExpense');
const yearlyExpense   = document.getElementById('yearlyExpense');
const expenseCtx      = document.getElementById('expenseChart');
const themeToggle     = document.getElementById('themeToggle');
const exportBtn       = document.getElementById('exportBtn');
const dateInput       = document.getElementById('expenseDate');

const filterAllCard   = document.getElementById('btnFilterAll');
const filterMonthCard = document.getElementById('btnFilterMonth');
const filterYearCard  = document.getElementById('btnFilterYear');
const filterMonthSelect = document.getElementById('filterMonthSelect');
const filterYearSelect  = document.getElementById('filterYearSelect');

let expenseChart;

// ── Build year dropdown dynamically (Fix: was hardcoded 2026-2030) ────────────
function buildYearDropdown() {
  const currentYear = new Date().getFullYear();
  filterYearSelect.innerHTML = '';
  for (let y = currentYear - 5; y <= currentYear + 5; y++) {
    const opt = document.createElement('option');
    opt.value = y;
    opt.textContent = y;
    filterYearSelect.appendChild(opt);
  }
  filterYearSelect.value = currentYear;
}
buildYearDropdown();

// Initialise month dropdown to current month
const initialDate = new Date();
if (filterMonthSelect) filterMonthSelect.value = initialDate.getMonth();

// Initialise date picker to today
if (dateInput) {
  const today = new Date();
  dateInput.value = today.toISOString().split('T')[0];
}

// ── Restore persisted theme (Fix: theme was not saved) ────────────────────────
if (localStorage.getItem('theme') === 'light') {
  document.body.classList.add('dark-mode');
  themeToggle.textContent = '☀️';
}

// ── Theme toggle ──────────────────────────────────────────────────────────────
themeToggle.addEventListener('click', () => {
  document.body.classList.toggle('dark-mode');
  const isLight = document.body.classList.contains('dark-mode');
  themeToggle.textContent = isLight ? '☀️' : '🌙';
  localStorage.setItem('theme', isLight ? 'light' : 'dark');
  renderExpenses(); // Re-render so chart legend colour updates (Fix: legend was always dark)
});

// ── Form submit ───────────────────────────────────────────────────────────────
form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const title    = document.getElementById('title').value.trim();
  const amount   = Number(document.getElementById('amount').value);
  const category = document.getElementById('category').value;
  const dateVal  = dateInput ? dateInput.value : '';

  if (!title || amount <= 0) return;

  // Use noon UTC to avoid timezone-shift date issues
  const date = dateVal ? new Date(dateVal + 'T12:00:00') : new Date();

  const expense = {
    id: generateId(),
    title,
    amount,
    category,
    date: date.toISOString(),
  };

  try {
    await fetch('http://localhost:3000/api/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(expense)
    });
    
    form.reset();
    if (dateInput) {
      dateInput.value = new Date().toISOString().split('T')[0];
    }
    
    fetchExpenses(); // Re-fetch from DB
  } catch (err) {
    console.error('Error saving expense:', err);
  }
});

// ── CSV Export ────────────────────────────────────────────────────────────────
if (exportBtn) {
  exportBtn.addEventListener('click', () => {
    if (expenses.length === 0) {
      exportBtn.textContent = 'Nothing to export!';
      setTimeout(() => (exportBtn.textContent = 'Export CSV'), 1800);
      return;
    }

    const headers = ['Title', 'Amount (INR)', 'Category', 'Date'];
    const rows = expenses.map(e => [
      `"${e.title.replace(/"/g, '""')}"`,
      e.amount.toFixed(2),
      e.category,
      new Date(e.date).toLocaleDateString(),
    ]);

    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `expenses-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  });
}

// ── Card click handlers ───────────────────────────────────────────────────────
filterAllCard.addEventListener('click', () => updateFilterState('all'));

filterMonthCard.addEventListener('click', (e) => {
  if (e.target === filterMonthSelect) return;
  updateFilterState('month');
});

filterYearCard.addEventListener('click', (e) => {
  if (e.target === filterYearSelect) return;
  updateFilterState('year');
});

// Dropdown changes activate their parent card filter
filterMonthSelect.addEventListener('change', (e) => {
  e.stopPropagation();
  updateFilterState('month');
});
filterYearSelect.addEventListener('change', (e) => {
  e.stopPropagation();
  updateFilterState('year');
});

// ── Filter state machine ──────────────────────────────────────────────────────
function updateFilterState(filterType) {
  currentFilter = filterType;

  filterAllCard.classList.remove('active');
  filterMonthCard.classList.remove('active');
  filterYearCard.classList.remove('active');

  if (filterType === 'all')   filterAllCard.classList.add('active');
  if (filterType === 'month') filterMonthCard.classList.add('active');
  if (filterType === 'year')  filterYearCard.classList.add('active');

  renderExpenses();
}

// ── Main render ───────────────────────────────────────────────────────────────
function renderExpenses() {
  expenseList.innerHTML = '';

  const targetMonth = parseInt(filterMonthSelect.value, 10);
  const targetYear  = parseInt(filterYearSelect.value, 10);

  let total        = 0;
  let monthlyTotal = 0;
  let yearlyTotal  = 0;
  const categoriesForChart = {};

  expenses.forEach((expense) => {
    const expenseDate = new Date(expense.date);
    const expMonth    = expenseDate.getMonth();
    const expYear     = expenseDate.getFullYear();

    // Always accumulate totals regardless of filter
    total += expense.amount;
    if (expMonth === targetMonth && expYear === targetYear) monthlyTotal += expense.amount;
    if (expYear === targetYear) yearlyTotal += expense.amount;

    // Determine if this item passes the current filter
    let passesFilter = false;
    if (currentFilter === 'all')   passesFilter = true;
    if (currentFilter === 'month' && expMonth === targetMonth && expYear === targetYear) passesFilter = true;
    if (currentFilter === 'year'  && expYear  === targetYear)  passesFilter = true;

    if (!passesFilter) return;

    categoriesForChart[expense.category] = (categoriesForChart[expense.category] || 0) + expense.amount;

    // ── Build DOM safely (Fix: was using innerHTML with raw user data → XSS) ──
    const item = document.createElement('div');
    item.className = 'expense-item'; // starts invisible, animation class added below

    const itemDetails = document.createElement('div');
    itemDetails.className = 'item-details';

    const h3 = document.createElement('h3');
    h3.textContent = expense.title; // textContent = safe, no XSS

    const itemMeta = document.createElement('div');
    itemMeta.className = 'item-meta';

    const badge = document.createElement('span');
    badge.className = `badge badge--${escapeClassName(expense.category)}`;
    badge.textContent = expense.category;

    const dateSpan = document.createElement('span');
    dateSpan.textContent = expenseDate.toLocaleDateString();

    itemMeta.append(badge, dateSpan);
    itemDetails.append(h3, itemMeta);

    const actionDiv = document.createElement('div');
    actionDiv.className = 'item-actions';

    const amountP = document.createElement('p');
    amountP.className = 'expense-value';
    amountP.textContent = `₹${expense.amount.toFixed(2)}`;

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn';
    deleteBtn.type = 'button';
    deleteBtn.dataset.id = expense.id; // Fix: store ID not index
    deleteBtn.textContent = 'Delete';

    actionDiv.append(amountP, deleteBtn);
    item.append(itemDetails, actionDiv);
    expenseList.appendChild(item);

    // Trigger enter animation on next frame
    requestAnimationFrame(() => requestAnimationFrame(() => item.classList.add('visible')));
  });

  // Update stat cards
  totalExpense.textContent   = `₹${total.toFixed(2)}`;
  monthlyExpense.textContent = `₹${monthlyTotal.toFixed(2)}`;
  yearlyExpense.textContent  = `₹${yearlyTotal.toFixed(2)}`;

  updateExpenseChart(categoriesForChart);
  attachDeleteListeners();
}

// ── Delete by ID (Fix: was deleting by rendered index → wrong item deleted in filtered views) ──
function attachDeleteListeners() {
  document.querySelectorAll('.delete-btn').forEach((button) => {
    button.addEventListener('click', async () => {
      const id = button.dataset.id;
      try {
        await fetch(`http://localhost:3000/api/expenses/${id}`, { method: 'DELETE' });
        fetchExpenses(); // Re-fetch from DB
      } catch (err) {
        console.error('Error deleting expense:', err);
      }
    });
  });
}

// ── Chart (Fix: legend colour was always dark regardless of theme) ────────────
function updateExpenseChart(categories) {
  const labels = Object.keys(categories);
  const values = Object.values(categories);
  const isLightMode = document.body.classList.contains('dark-mode');
  const legendColor = isLightMode ? '#334155' : '#cbd5e1';

  if (!expenseCtx) return;
  if (expenseChart) expenseChart.destroy();

  if (labels.length === 0) {
    expenseChart = new Chart(expenseCtx, {
      type: 'doughnut',
      data: {
        labels: ['No Data'],
        datasets: [{ data: [1], backgroundColor: ['#64748b'] }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '70%',
        radius: '60%',
        plugins: { legend: { display: false } },
      },
    });
    return;
  }

  expenseChart = new Chart(expenseCtx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data: values,
        backgroundColor: ['#6366f1', '#22c55e', '#f97316', '#38bdf8', '#c084fc', '#fb7185', '#64748b'],
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '70%',
      radius: '60%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: legendColor }, // Dynamic legend colour fix
        },
      },
    },
  });
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function escapeClassName(name) {
  return name.replace(/[^a-zA-Z0-9_-]/g, '');
}

// ── Initial render ────────────────────────────────────────────────────────────
fetchExpenses();