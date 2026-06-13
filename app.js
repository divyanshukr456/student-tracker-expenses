/**
 * SmartStudent - Expense Tracker & Budget Planner
 * Application Controller Logic
 */

document.addEventListener('DOMContentLoaded', () => {
  // ==========================================================================
  // STATE MANAGEMENT
  // ==========================================================================
  let transactions = [];
  let monthlyAllowance = 500;
  let savingsGoal = 100;
  let activeFilter = 'all';
  let searchQuery = '';
  let expenseChart = null;
  let deletedTransactionUndoStack = null; // Store last deleted transaction for Undo

  // Category Configuration
  const categoryConfig = {
    food: { label: 'Food & Cafe', color: 'hsl(24, 95%, 53%)', icon: 'fa-hamburger' },
    academics: { label: 'Books & Academy', color: 'hsl(199, 89%, 48%)', icon: 'fa-book-open' },
    rent: { label: 'Rent & Hostel', color: 'hsl(142, 71%, 45%)', icon: 'fa-home' },
    transit: { label: 'Transit & Travel', color: 'hsl(45, 93%, 47%)', icon: 'fa-bus' },
    entertainment: { label: 'Social & Fun', color: 'hsl(262, 83%, 58%)', icon: 'fa-gamepad' },
    subscriptions: { label: 'Subscriptions', color: 'hsl(329, 86%, 56%)', icon: 'fa-ticket' },
    other: { label: 'Other Misc', color: 'hsl(215, 20%, 65%)', icon: 'fa-box' }
  };

  // Mock Transactions for Initial Load (to make it look awesome out of the box)
  const defaultTransactions = [
    {
      id: Date.now() - 86400000 * 3, // 3 days ago
      description: 'Calculus textbook & notes',
      amount: 45.00,
      category: 'academics',
      date: getOffsetDateString(-3)
    },
    {
      id: Date.now() - 86400000 * 2, // 2 days ago
      description: 'Hostel Pizza night sharing',
      amount: 15.50,
      category: 'food',
      date: getOffsetDateString(-2)
    },
    {
      id: Date.now() - 86400000 * 1, // 1 day ago
      description: 'Spotify Premium Student',
      amount: 5.99,
      category: 'subscriptions',
      date: getOffsetDateString(-1)
    },
    {
      id: Date.now(), // Today
      description: 'City subway transport pass',
      amount: 25.00,
      category: 'transit',
      date: getOffsetDateString(0)
    }
  ];

  // ==========================================================================
  // DOM ELEMENT SELECTORS
  // ==========================================================================
  
  // Dashboard Values
  const elAllowance = document.getElementById('val-total-allowance');
  const elSavingsGoalFooter = document.getElementById('val-savings-goal-footer');
  const elTotalSpent = document.getElementById('val-total-spent');
  const elRemainingBalance = document.getElementById('val-remaining-balance');
  const elProgressBar = document.getElementById('allowance-progress-bar');
  const elSpentPercentage = document.getElementById('val-spent-percentage');
  const elBalanceStatus = document.getElementById('val-balance-status-text');
  
  // Chart Elements
  const elChartCenterTotal = document.getElementById('chart-center-total-spent');
  const elChartLegend = document.getElementById('chart-legend-container');
  
  // Forms & Inputs
  const formAddExpense = document.getElementById('form-add-expense');
  const inputExpenseDesc = document.getElementById('input-expense-desc');
  const inputExpenseAmount = document.getElementById('input-expense-amount');
  const selectExpenseCategory = document.getElementById('select-expense-category');
  const inputExpenseDate = document.getElementById('input-expense-date');
  
  // Safe Spending widget
  const elSafeSpend = document.getElementById('val-safe-spend-limit');
  const elDaysRemaining = document.getElementById('days-remaining-count');
  const elCurrentMonth = document.getElementById('current-month-name');
  
  // Splitter Widget
  const inputSplitBill = document.getElementById('input-split-bill');
  const inputSplitPeople = document.getElementById('input-split-people');
  const inputSplitDesc = document.getElementById('input-split-description');
  const elSplitResult = document.getElementById('val-split-result');
  const btnCopySplit = document.getElementById('btn-copy-split');
  
  // Logs & Filters
  const inputLogSearch = document.getElementById('input-log-search');
  const listTransactions = document.getElementById('list-transactions');
  const emptyLogState = document.getElementById('empty-log-state');
  const filterButtons = document.querySelectorAll('.filter-btn');
  
  // Settings Modal Elements
  const btnOpenSettings = document.getElementById('btn-open-settings');
  const btnCloseSettings = document.getElementById('btn-close-settings');
  const btnCancelSettings = document.getElementById('btn-cancel-settings');
  const modalSettings = document.getElementById('modal-settings-backdrop');
  const formSettings = document.getElementById('form-settings');
  const inputSettingsAllowance = document.getElementById('input-settings-allowance');
  const inputSettingsSavings = document.getElementById('input-settings-savings');
  
  // Toast container
  const toastContainer = document.getElementById('toast-container');

  // ==========================================================================
  // INITIALIZATION
  // ==========================================================================
  function init() {
    loadSettings();
    loadTransactions();
    setupEventListeners();
    setDefaultDate();
    updateDashboard();
    initChart();
    renderTransactionsList();
    calculateSplit();
  }

  // Load configuration from localStorage
  function loadSettings() {
    const storedAllowance = localStorage.getItem('smartstudent_allowance');
    const storedSavings = localStorage.getItem('smartstudent_savings');

    monthlyAllowance = storedAllowance ? parseFloat(storedAllowance) : 500;
    savingsGoal = storedSavings ? parseFloat(storedSavings) : 100;

    // Apply to modal values initially
    inputSettingsAllowance.value = monthlyAllowance;
    inputSettingsSavings.value = savingsGoal;
  }

  // Load transactions list
  function loadTransactions() {
    const storedTransactions = localStorage.getItem('smartstudent_transactions');
    if (storedTransactions) {
      transactions = JSON.parse(storedTransactions);
    } else {
      // Load mockup transactions
      transactions = [...defaultTransactions];
      saveTransactionsToStorage();
    }
  }

  // Set default date input of quick add form to today
  function setDefaultDate() {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    inputExpenseDate.value = `${yyyy}-${mm}-${dd}`;
  }

  // Save current transactions to Storage
  function saveTransactionsToStorage() {
    localStorage.setItem('smartstudent_transactions', JSON.stringify(transactions));
  }

  // Save current allowance and savings settings
  function saveSettingsToStorage() {
    localStorage.setItem('smartstudent_allowance', monthlyAllowance.toString());
    localStorage.setItem('smartstudent_savings', savingsGoal.toString());
  }

  // Helper date offset generator
  function getOffsetDateString(daysOffset) {
    const date = new Date();
    date.setDate(date.getDate() + daysOffset);
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  // ==========================================================================
  // DASHBOARD CALCULATIONS
  // ==========================================================================
  function updateDashboard() {
    const totalSpent = transactions.reduce((sum, item) => sum + item.amount, 0);
    const remainingBalance = monthlyAllowance - totalSpent;
    
    // Update Header Cards text values
    elAllowance.textContent = formatCurrency(monthlyAllowance);
    elSavingsGoalFooter.textContent = formatCurrency(savingsGoal);
    elTotalSpent.textContent = formatCurrency(totalSpent);
    elRemainingBalance.textContent = formatCurrency(remainingBalance);
    
    // Update Remaining balance styles based on state
    const cardBalance = document.getElementById('card-balance-val');
    if (remainingBalance < 0) {
      elRemainingBalance.className = 'card-value text-expense';
      elBalanceStatus.textContent = 'Oops! You are in debt!';
      elBalanceStatus.style.color = 'var(--color-rose)';
    } else if (remainingBalance < savingsGoal) {
      elRemainingBalance.className = 'card-value text-balance';
      elBalanceStatus.textContent = 'Warning: Dipping into savings!';
      elBalanceStatus.style.color = 'var(--color-amber)';
    } else {
      elRemainingBalance.className = 'card-value text-balance';
      elBalanceStatus.textContent = 'Safe zone. Nice budgeting!';
      elBalanceStatus.style.color = 'var(--color-mint)';
    }

    // Update Allowance progression meter
    const spentPercent = monthlyAllowance > 0 ? (totalSpent / monthlyAllowance) * 100 : 0;
    elSpentPercentage.textContent = `${Math.round(spentPercent)}% spent`;
    elProgressBar.style.width = `${Math.min(spentPercent, 100)}%`;

    // Progress Bar color shifting
    if (spentPercent >= 90) {
      elProgressBar.style.backgroundColor = 'var(--color-rose)';
      elSpentPercentage.style.color = 'var(--color-rose)';
    } else if (spentPercent >= 70) {
      elProgressBar.style.backgroundColor = 'var(--color-amber)';
      elSpentPercentage.style.color = 'var(--color-amber)';
    } else {
      elProgressBar.style.backgroundColor = 'var(--color-blue)';
      elSpentPercentage.style.color = 'var(--text-secondary)';
    }

    // Calculate & Display Daily Safe Limit
    updateDailySafeSpendLimit(remainingBalance);

    // Update central chart sum indicator
    elChartCenterTotal.textContent = formatCurrency(totalSpent);
  }

  // Safe daily spending calculation
  function updateDailySafeSpendLimit(remainingBalance) {
    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonthIndex = today.getMonth();
    
    // Find last day of the current month
    const lastDayOfMonth = new Date(currentYear, currentMonthIndex + 1, 0);
    const totalDaysInMonth = lastDayOfMonth.getDate();
    const currentDay = today.getDate();
    
    // Days remaining inclusive of today
    const daysRemaining = (totalDaysInMonth - currentDay) + 1;
    
    // Safe Spending Cash is (Remaining Balance minus target savings goal)
    // Because savings goal is money we don't want to touch!
    const spendableCashRemaining = remainingBalance - savingsGoal;
    
    let safeDailySpend = 0;
    if (spendableCashRemaining > 0 && daysRemaining > 0) {
      safeDailySpend = spendableCashRemaining / daysRemaining;
    }

    // Update UI elements
    elSafeSpend.textContent = safeDailySpend.toFixed(2);
    elDaysRemaining.textContent = daysRemaining;
    
    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    elCurrentMonth.textContent = monthNames[currentMonthIndex];

    // Card coloring based on safe limit levels
    const safeCard = document.querySelector('.safe-spend-card');
    if (safeDailySpend <= 0) {
      elSafeSpend.style.color = 'var(--color-rose)';
      if (safeCard) safeCard.style.borderColor = 'hsla(346, 84%, 61%, 0.3)';
    } else if (safeDailySpend < 10) {
      elSafeSpend.style.color = 'var(--color-amber)';
      if (safeCard) safeCard.style.borderColor = 'hsla(45, 93%, 47%, 0.3)';
    } else {
      elSafeSpend.style.color = 'var(--color-blue)';
      if (safeCard) safeCard.style.borderColor = 'var(--border-glass)';
    }
  }

  // Currency utility formatter
  function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  }

  // ==========================================================================
  // TRANSACTION LOG ACTIONS & FILTERING
  // ==========================================================================
  
  // Render full list of transactions based on filter & search query
  function renderTransactionsList() {
    // Clear list
    listTransactions.innerHTML = '';
    
    // Filter & search calculation
    const filtered = transactions.filter(t => {
      const matchesCategory = activeFilter === 'all' || t.category === activeFilter;
      const matchesSearch = t.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });

    // Toggle Empty State
    if (filtered.length === 0) {
      emptyLogState.classList.remove('hidden');
      listTransactions.classList.add('hidden');
    } else {
      emptyLogState.classList.add('hidden');
      listTransactions.classList.remove('hidden');
      
      // Sort: Newest transaction dates first.
      filtered.sort((a, b) => new Date(b.date) - new Date(a.date) || b.id - a.id);

      // Render items
      filtered.forEach(item => {
        const itemEl = document.createElement('div');
        itemEl.className = 'transaction-item';
        itemEl.dataset.id = item.id;

        const categoryData = categoryConfig[item.category] || categoryConfig.other;
        
        itemEl.innerHTML = `
          <div class="item-left">
            <div class="item-category-icon-wrapper ${item.category}">
              <i class="fa-solid ${categoryData.icon}"></i>
            </div>
            <div class="item-details">
              <span class="item-title" title="${escapeHTML(item.description)}">${escapeHTML(item.description)}</span>
              <div class="item-meta">
                <span>${categoryData.label}</span>
                <span class="meta-divider"></span>
                <span>${formatDateString(item.date)}</span>
              </div>
            </div>
          </div>
          <div class="item-right">
            <span class="item-amount">-${formatCurrency(item.amount)}</span>
            <button class="btn-delete-item" data-id="${item.id}" title="Delete expense" aria-label="Delete expense">
              <i class="fa-solid fa-trash-can"></i>
            </button>
          </div>
        `;

        listTransactions.appendChild(itemEl);
      });
      
      // Wire delete buttons dynamically
      const deleteButtons = listTransactions.querySelectorAll('.btn-delete-item');
      deleteButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
          const transId = parseFloat(btn.getAttribute('data-id'));
          deleteTransaction(transId);
        });
      });
    }
  }

  // Delete interactive expense with Undo Option
  function deleteTransaction(id) {
    const targetIdx = transactions.findIndex(t => t.id === id);
    if (targetIdx !== -1) {
      // Store in undo stack before deleting
      deletedTransactionUndoStack = {
        index: targetIdx,
        data: transactions[targetIdx]
      };

      // Remove from array
      transactions.splice(targetIdx, 1);
      
      // Save and update
      saveTransactionsToStorage();
      updateDashboard();
      updateChartData();
      renderTransactionsList();
      
      // Trigger undo-able Toast notification
      showUndoToast(`Deleted "${deletedTransactionUndoStack.data.description}"`);
    }
  }

  // Undo delete callback
  function undoLastDelete() {
    if (deletedTransactionUndoStack) {
      // Re-insert at the original place
      transactions.splice(deletedTransactionUndoStack.index, 0, deletedTransactionUndoStack.data);
      deletedTransactionUndoStack = null;
      
      saveTransactionsToStorage();
      updateDashboard();
      updateChartData();
      renderTransactionsList();
      
      showToast('Action restored successfully!', 'success');
    }
  }

  // Format YYYY-MM-DD to cleaner display format (e.g. Jun 13, 2026)
  function formatDateString(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    
    // Create Date using UTC variables to prevent local timezone offsets
    const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    const options = { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' };
    return date.toLocaleDateString('en-US', options);
  }

  // Prevent XSS
  function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
      tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
    );
  }

  // ==========================================================================
  // CHART.JS INTEGRATION
  // ==========================================================================
  
  // Aggregate transactions by categories
  function getCategoryAggregates() {
    const aggregates = {
      food: 0,
      academics: 0,
      rent: 0,
      transit: 0,
      entertainment: 0,
      subscriptions: 0,
      other: 0
    };
    
    transactions.forEach(t => {
      if (aggregates[t.category] !== undefined) {
        aggregates[t.category] += t.amount;
      } else {
        aggregates.other += t.amount;
      }
    });
    
    return aggregates;
  }

  function initChart() {
    // Dynamic loading safety check
    const canvas = document.getElementById('chart-expenses-categories');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const categoryTotals = getCategoryAggregates();
    
    const categories = Object.keys(categoryConfig);
    const dataValues = categories.map(cat => categoryTotals[cat]);
    const backgroundColors = categories.map(cat => categoryConfig[cat].color);
    
    // Determine if we have non-zero data
    const hasData = dataValues.some(val => val > 0);
    
    // Render custom legend HTML
    renderCustomLegend(categoryTotals);

    // Initial setup with fallback values if completely empty
    const finalDataValues = hasData ? dataValues : [1]; // dummy data for display
    const finalColors = hasData ? backgroundColors : ['hsla(223, 47%, 20%, 0.4)'];
    
    // Build Chart configuration
    const config = {
      type: 'doughnut',
      data: {
        labels: hasData ? categories.map(c => categoryConfig[c].label) : ['No transactions'],
        datasets: [{
          data: finalDataValues,
          backgroundColor: finalColors,
          borderWidth: 1,
          borderColor: 'rgba(255, 255, 255, 0.08)',
          hoverOffset: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false // We use our custom gorgeous HTML legend below
          },
          tooltip: {
            enabled: hasData,
            backgroundColor: 'hsl(222, 47%, 11%)',
            titleFont: { family: 'Plus Jakarta Sans', weight: 'bold' },
            bodyFont: { family: 'Plus Jakarta Sans' },
            borderColor: 'rgba(255,255,255,0.08)',
            borderWidth: 1,
            callbacks: {
              label: function(context) {
                return ` Spent: ${formatCurrency(context.raw)}`;
              }
            }
          }
        },
        cutout: '72%'
      }
    };

    if (window.Chart) {
      expenseChart = new Chart(ctx, config);
    } else {
      // Re-try after brief timeout if Chart.js is loading asynchronously
      setTimeout(initChart, 250);
    }
  }

  function updateChartData() {
    if (!expenseChart) return;
    
    const categoryTotals = getCategoryAggregates();
    const categories = Object.keys(categoryConfig);
    const dataValues = categories.map(cat => categoryTotals[cat]);
    const backgroundColors = categories.map(cat => categoryConfig[cat].color);
    
    const hasData = dataValues.some(val => val > 0);
    
    renderCustomLegend(categoryTotals);
    
    if (hasData) {
      expenseChart.data.labels = categories.map(c => categoryConfig[c].label);
      expenseChart.data.datasets[0].data = dataValues;
      expenseChart.data.datasets[0].backgroundColor = backgroundColors;
      expenseChart.options.plugins.tooltip.enabled = true;
    } else {
      expenseChart.data.labels = ['No transactions'];
      expenseChart.data.datasets[0].data = [1];
      expenseChart.data.datasets[0].backgroundColor = ['hsla(223, 47%, 20%, 0.4)'];
      expenseChart.options.plugins.tooltip.enabled = false;
    }
    
    expenseChart.update();
  }

  // Draw details summary in UI under chart
  function renderCustomLegend(categoryTotals) {
    elChartLegend.innerHTML = '';
    
    Object.keys(categoryConfig).forEach(cat => {
      const total = categoryTotals[cat] || 0;
      if (total > 0) {
        const item = categoryConfig[cat];
        const legendItem = document.createElement('div');
        legendItem.className = 'legend-item';
        legendItem.innerHTML = `
          <span class="legend-color-dot" style="background-color: ${item.color}"></span>
          <span>${item.label}: <strong>${formatCurrency(total)}</strong></span>
        `;
        elChartLegend.appendChild(legendItem);
      }
    });
  }

  // ==========================================================================
  // ROOMMATE SPLITTER WIDGET
  // ==========================================================================
  function calculateSplit() {
    const billAmount = parseFloat(inputSplitBill.value);
    const peopleCount = parseInt(inputSplitPeople.value);
    
    if (isNaN(billAmount) || billAmount <= 0 || isNaN(peopleCount) || peopleCount <= 0) {
      elSplitResult.textContent = '$0.00';
      btnCopySplit.disabled = true;
      return;
    }

    const perPerson = billAmount / peopleCount;
    elSplitResult.textContent = formatCurrency(perPerson);
    btnCopySplit.disabled = false;
  }

  // Copy share message content to text clipboard
  function copySplitShare() {
    const billAmount = parseFloat(inputSplitBill.value);
    const peopleCount = parseInt(inputSplitPeople.value);
    const description = inputSplitDesc.value.trim();
    const shareAmt = elSplitResult.textContent;
    
    if (isNaN(billAmount) || isNaN(peopleCount)) return;

    let copyText = '';
    if (description) {
      copyText = `Hey! For "${description}", the total bill is ${formatCurrency(billAmount)}. Split between ${peopleCount} of us, each person owes ${shareAmt}. Thanks!`;
    } else {
      copyText = `Hey! For the split bill, the total is ${formatCurrency(billAmount)}. Between ${peopleCount} of us, our share is ${shareAmt} each.`;
    }

    navigator.clipboard.writeText(copyText)
      .then(() => {
        showToast('Split details copied to clipboard!', 'success');
      })
      .catch(err => {
        console.error('Failed to copy split message', err);
        showToast('Could not copy split message automatically', 'danger');
      });
  }

  // ==========================================================================
  // EVENT LISTENERS & MODAL HANDLERS
  // ==========================================================================
  function setupEventListeners() {
    
    // Quick Add Expense submission
    formAddExpense.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const desc = inputExpenseDesc.value.trim();
      const amount = parseFloat(inputExpenseAmount.value);
      const category = selectExpenseCategory.value;
      const date = inputExpenseDate.value;
      
      if (!desc) {
        showToast('Please specify what you bought', 'warning');
        return;
      }
      if (isNaN(amount) || amount <= 0) {
        showToast('Please specify a positive amount', 'warning');
        return;
      }
      if (!date) {
        showToast('Please select a valid date', 'warning');
        return;
      }

      // Add to array state
      const newTransaction = {
        id: Date.now(),
        description: desc,
        amount: amount,
        category: category,
        date: date
      };

      transactions.push(newTransaction);
      
      // Save and update UI
      saveTransactionsToStorage();
      updateDashboard();
      updateChartData();
      renderTransactionsList();
      
      // Reset Quick form (except date back to today)
      inputExpenseDesc.value = '';
      inputExpenseAmount.value = '';
      selectExpenseCategory.value = 'food';
      setDefaultDate();
      
      showToast('Expense added successfully!', 'success');
    });

    // Roommate Splitter change monitoring
    inputSplitBill.addEventListener('input', calculateSplit);
    inputSplitPeople.addEventListener('input', calculateSplit);
    inputSplitDesc.addEventListener('input', calculateSplit);
    btnCopySplit.addEventListener('click', copySplitShare);

    // Search and Filtering Event Handlers
    inputLogSearch.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      renderTransactionsList();
    });

    filterButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        filterButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        activeFilter = btn.getAttribute('data-filter');
        renderTransactionsList();
      });
    });

    // Modal Control handlers
    btnOpenSettings.addEventListener('click', () => {
      inputSettingsAllowance.value = monthlyAllowance;
      inputSettingsSavings.value = savingsGoal;
      modalSettings.classList.remove('hidden');
    });

    const closeModal = () => {
      modalSettings.classList.add('hidden');
    };

    btnCloseSettings.addEventListener('click', closeModal);
    btnCancelSettings.addEventListener('click', closeModal);
    
    // Click outside modal card to close
    modalSettings.addEventListener('click', (e) => {
      if (e.target === modalSettings) {
        closeModal();
      }
    });

    // Modal settings form submission
    formSettings.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const newAllowance = parseFloat(inputSettingsAllowance.value);
      const newSavings = parseFloat(inputSettingsSavings.value);
      
      if (isNaN(newAllowance) || newAllowance < 1) {
        showToast('Allowance must be at least $1', 'warning');
        return;
      }
      if (isNaN(newSavings) || newSavings < 0) {
        showToast('Savings target must be positive', 'warning');
        return;
      }
      if (newSavings > newAllowance) {
        showToast('Savings cannot exceed monthly budget allowance!', 'warning');
        return;
      }

      // Save state
      monthlyAllowance = newAllowance;
      savingsGoal = newSavings;
      
      saveSettingsToStorage();
      updateDashboard();
      updateChartData();
      
      closeModal();
      showToast('Settings saved successfully!', 'success');
    });
  }

  // ==========================================================================
  // TOAST SYSTEM IMPLEMENTATION
  // ==========================================================================
  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let iconClass = 'fa-info-circle';
    if (type === 'success') iconClass = 'fa-circle-check';
    if (type === 'danger') iconClass = 'fa-circle-xmark';
    if (type === 'warning') iconClass = 'fa-triangle-exclamation';

    toast.innerHTML = `
      <i class="fa-solid ${iconClass} toast-icon"></i>
      <span>${message}</span>
    `;

    toastContainer.appendChild(toast);
    
    // Auto-remove toast in 3.5 seconds
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px) scale(0.9)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

  // Display special undoable deletion toast
  function showUndoToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast toast-warning';
    toast.style.justifyContent = 'space-between';
    toast.style.minWidth = '300px';

    toast.innerHTML = `
      <div style="display:flex; align-items:center; gap:0.75rem;">
        <i class="fa-solid fa-trash-can toast-icon" style="color:var(--color-rose)"></i>
        <span>${message}</span>
      </div>
      <button id="toast-undo-action" class="btn btn-tiny" style="background:var(--color-blue); color:white; border-color:transparent; padding:0.2rem 0.5rem; margin-left:0.5rem;">Undo</button>
    `;

    toastContainer.appendChild(toast);

    const btnUndo = toast.querySelector('#toast-undo-action');
    btnUndo.addEventListener('click', () => {
      undoLastDelete();
      toast.remove();
    });

    // Auto-remove toast in 6 seconds
    setTimeout(() => {
      if (toast.parentNode) {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(10px) scale(0.9)';
        toast.style.transition = 'all 0.3s ease';
        setTimeout(() => toast.remove(), 300);
      }
    }, 6000);
  }

  // Run initialization
  init();
});
