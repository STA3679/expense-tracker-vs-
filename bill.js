document.addEventListener('DOMContentLoaded', () => {
  const billDateInput = document.getElementById('billDate');
  const receiptBody = document.getElementById('receiptBody');
  const receiptTotal = document.getElementById('receiptTotal');
  const receiptDateDisplay = document.getElementById('receiptDateDisplay');
  const printBtn = document.getElementById('printBtn');

  // Set default date to today
  const today = new Date().toISOString().split('T')[0];
  billDateInput.value = today;

  // Fetch and display expenses
  async function fetchExpensesForDate(dateStr) {
    try {
      const res = await fetch('http://localhost:3000/api/expenses');
      if (res.ok) {
        const allExpenses = await res.json();
        
        // Filter by the selected date
        const filteredExpenses = allExpenses.filter(expense => {
          // The stored date format is ISO string, split to get YYYY-MM-DD
          const expenseDateStr = expense.date.split('T')[0];
          return expenseDateStr === dateStr;
        });
        
        renderBill(filteredExpenses, dateStr);
      }
    } catch (err) {
      console.error('Error fetching expenses:', err);
      receiptBody.innerHTML = `<tr><td colspan="3" style="text-align: center; color: red;">Error connecting to database. Is the server running?</td></tr>`;
    }
  }

  function renderBill(expenses, dateStr) {
    receiptBody.innerHTML = '';
    
    // Format the date nicely for display
    const displayDate = new Date(dateStr + 'T12:00:00').toLocaleDateString();
    receiptDateDisplay.textContent = `Date: ${displayDate}`;

    if (expenses.length === 0) {
      receiptBody.innerHTML = `<tr><td colspan="3" style="text-align: center; padding: 20px;">No expenses found for this date.</td></tr>`;
      receiptTotal.textContent = '₹0.00';
      return;
    }

    let total = 0;
    
    expenses.forEach(expense => {
      total += parseFloat(expense.amount);
      const tr = document.createElement('tr');
      
      const tdTitle = document.createElement('td');
      tdTitle.textContent = expense.title;
      
      const tdCategory = document.createElement('td');
      tdCategory.textContent = expense.category;
      
      const tdAmount = document.createElement('td');
      tdAmount.style.textAlign = 'right';
      tdAmount.textContent = `₹${parseFloat(expense.amount).toFixed(2)}`;
      
      tr.appendChild(tdTitle);
      tr.appendChild(tdCategory);
      tr.appendChild(tdAmount);
      receiptBody.appendChild(tr);
    });

    receiptTotal.textContent = `₹${total.toFixed(2)}`;
  }

  // Event listener for date change
  billDateInput.addEventListener('change', (e) => {
    fetchExpensesForDate(e.target.value);
  });

  // Print button
  printBtn.addEventListener('click', () => {
    window.print();
  });

  // Initial fetch
  fetchExpensesForDate(today);
});
