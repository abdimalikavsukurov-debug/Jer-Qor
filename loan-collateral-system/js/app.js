// Main Application Controller for "Syrdariya-1" KS LLP
import {
  initDB, getClients, getLoans, getCollaterals, getLogs, logAction,
  getClientById, getLoanById, getCollateralById,
  saveClient, saveLoan, saveCollateral, addLoanDocument, deleteClient,
  getPortfolioStats, validateIinBin, calculatePledgeValue, calculatePaymentSchedule
} from './db.js';

import {
  formatKZT, drawLoanStatusChart, drawCollateralChart,
  drawClientDetails, drawLoanDetails, generateContractTemplate,
  formatDate
} from './components.js';

import { t } from './translations.js';

// Global SPA State
const STATE = {
  currentView: 'dashboard',
  currentId: null,
  theme: 'light',
  language: 'en', // 'en' | 'ru' | 'kk'
  searchQuery: '',
  filters: {
    clientType: 'all',
    loanStatus: 'all',
    collateralType: 'all'
  }
};

// Start application
window.addEventListener('DOMContentLoaded', () => {
  initDB();
  loadSavedTheme();
  loadSavedLanguage();
  initRouter();
  bindGlobalEvents();
  translatePage();
  routeView(); // initial routing
});

// Theme Management
function loadSavedTheme() {
  const saved = localStorage.getItem('sd_theme') || 'light';
  setTheme(saved);
}

function setTheme(theme) {
  STATE.theme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('sd_theme', theme);
  const icon = document.getElementById('theme-toggle-icon');
  if (icon) {
    icon.textContent = theme === 'dark' ? '☀️' : '🌙';
  }
}

// Language Localization Management
function loadSavedLanguage() {
  const saved = localStorage.getItem('sd_lang') || 'en';
  STATE.language = saved;
  const select = document.getElementById('lang-select');
  if (select) {
    select.value = saved;
  }
}

function translatePage() {
  const lang = STATE.language;

  // 1. Translate all static markup nodes with data-i18n
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    el.textContent = t(key, lang);
  });

  // 2. Translate global search input placeholder
  const searchInput = document.getElementById('global-search-input');
  if (searchInput) {
    searchInput.setAttribute('placeholder', t('search_placeholder', lang));
  }
}

// Simple Hash Router
function initRouter() {
  window.addEventListener('hashchange', () => {
    routeView();
  });
}

function routeView() {
  const hash = window.location.hash || '#dashboard';
  
  // Close any open modals when navigating
  closeAllModals();

  // Reset active links
  document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));

  // Parse path
  // e.g. #client/c-101 or #dashboard
  const parts = hash.split('/');
  const mainView = parts[0].substring(1); // strip '#'
  const id = parts[1] || null;

  STATE.currentView = mainView;
  STATE.currentId = id;

  // Active link highlighter
  const menuLink = document.querySelector(`.nav-item a[href="#${mainView}"]`);
  if (menuLink) {
    menuLink.parentElement.classList.add('active');
  }

  // Switch viewport containers
  document.querySelectorAll('.view-section').forEach(sec => sec.classList.remove('active-view'));
  
  const targetSec = document.getElementById(`view-${mainView}`);
  if (targetSec) {
    targetSec.classList.add('active-view');
    renderView(mainView, id);
  } else {
    // Fallback to dashboard
    window.location.hash = '#dashboard';
  }
}

// Router render dispatch
function renderView(view, id) {
  const viewTitle = document.getElementById('page-title');
  const lang = STATE.language;
  
  switch(view) {
    case 'dashboard':
      viewTitle.textContent = t('nav_dashboard', lang);
      renderDashboard();
      break;
    case 'clients':
      viewTitle.textContent = t('nav_clients', lang);
      renderClients();
      break;
    case 'client':
      viewTitle.textContent = t('dossier', lang);
      renderClientDetail(id);
      break;
    case 'loans':
      viewTitle.textContent = t('nav_loans', lang);
      renderLoans();
      break;
    case 'loan':
      viewTitle.textContent = t('loan_specs', lang);
      renderLoanDetail(id);
      break;
    case 'collaterals':
      viewTitle.textContent = t('nav_collaterals', lang);
      renderCollaterals();
      break;
    case 'logs':
      viewTitle.textContent = t('nav_logs', lang);
      renderLogs();
      break;
  }
}

// --- GLOBAL EVENT BINDING ---
function bindGlobalEvents() {
  // Theme Toggle Button
  const themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      setTheme(STATE.theme === 'light' ? 'dark' : 'light');
    });
  }

  // Language Dropdown selector
  const langSelect = document.getElementById('lang-select');
  if (langSelect) {
    langSelect.addEventListener('change', (e) => {
      const selectedLang = e.target.value;
      STATE.language = selectedLang;
      localStorage.setItem('sd_lang', selectedLang);
      
      // Update page translations & redraw active view
      translatePage();
      routeView();
      logAction('officer_main', `Switched interface language to ${selectedLang.toUpperCase()}`);
    });
  }

  // Global Search bar
  const searchInput = document.getElementById('global-search-input');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      STATE.searchQuery = e.target.value.toLowerCase().trim();
      // Re-trigger current view render to apply search filter
      renderView(STATE.currentView, STATE.currentId);
    });
  }

  // Bind close buttons for modals
  document.querySelectorAll('.modal-close-btn, .close-modal-btn').forEach(btn => {
    btn.addEventListener('click', closeAllModals);
  });
}

function closeAllModals() {
  document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('active-modal'));
}

// --- VIEW RENDERING LOGIC ---

// 1. Dashboard View
function renderDashboard() {
  const stats = getPortfolioStats();
  const lang = STATE.language;
  
  // Update numbers
  document.getElementById('stat-disbursed-volume').textContent = formatKZT(stats.totalDisbursed);
  document.getElementById('stat-disbursed-count').textContent = `${stats.totalActiveLoansCount} ${t('active_loans', lang)}`;
  
  document.getElementById('stat-collateral-volume').textContent = formatKZT(stats.totalCollateralValue);
  document.getElementById('stat-collateral-coverage').textContent = `${t('ltv_coverage', lang)}: ${stats.coverageRatio.toFixed(1)}%`;
  
  document.getElementById('stat-pending-volume').textContent = formatKZT(stats.totalPending);
  document.getElementById('stat-pending-count').textContent = `${getLoans().filter(l => ['new', 'under_review'].includes(l.status)).length} ${t('requests_pending', lang)}`;

  document.getElementById('stat-borrowers-count').textContent = stats.clientsCount;

  // Draw status charts
  const loans = getLoans();
  const statusCounts = { new: 0, under_review: 0, approved: 0, disbursed: 0, rejected: 0, closed: 0 };
  loans.forEach(l => { if (statusCounts[l.status] !== undefined) statusCounts[l.status]++; });
  
  document.getElementById('dashboard-status-chart').innerHTML = drawLoanStatusChart(statusCounts);

  // Draw collateral categories chart
  const collaterals = getCollaterals();
  const colTotals = { real_estate: 0, land_plot: 0, vehicle: 0, machinery: 0, livestock: 0, other: 0 };
  collaterals.forEach(c => {
    if (colTotals[c.type] !== undefined && c.status === 'active') {
      colTotals[c.type] += c.pledgeValue;
    }
  });
  document.getElementById('dashboard-collateral-chart').innerHTML = drawCollateralChart(colTotals);

  // Render recent audit logs on dashboard (last 5)
  const logs = getLogs().slice(0, 5);
  const logRows = logs.map(log => `
    <div class="log-item" style="padding: 8px 12px; margin-bottom: 4px;">
      <div>
        <span class="log-user">${log.username}</span>
        <span style="color:var(--color-text-main); margin-left: 8px;">${log.action}</span>
      </div>
      <span class="log-time">${new Date(log.timestamp).toLocaleTimeString()}</span>
    </div>
  `).join('');
  document.getElementById('dashboard-recent-logs').innerHTML = logRows || '<p class="empty-state">No operations logged.</p>';

  // Bind actions
  const reqCount = loans.filter(l => l.status === 'under_review').length;
  const alertContainer = document.getElementById('dashboard-alerts');
  if (reqCount > 0) {
    alertContainer.innerHTML = `
      <div class="action-banner">
        <span class="action-banner-text">⚠️ Warning: There are ${reqCount} loan applications awaiting review.</span>
        <button class="action-banner-btn" onclick="window.location.hash='#loans'">Go to Review</button>
      </div>
    `;
  } else {
    alertContainer.innerHTML = '';
  }
}

// 2. Clients List View
function renderClients() {
  const clients = getClients();
  const searchStr = STATE.searchQuery;
  const filterType = STATE.filters.clientType;
  const lang = STATE.language;
  
  // Filter clients
  const filtered = clients.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(searchStr) || 
                          c.iinBin.includes(searchStr) || 
                          c.contactPhone.includes(searchStr);
    const matchesType = filterType === 'all' || c.type === filterType;
    return matchesSearch && matchesType;
  });

  const tableBody = document.querySelector('#clients-table tbody');
  tableBody.innerHTML = filtered.map(c => `
    <tr class="clickable-row" data-client-id="${c.id}" style="cursor:pointer;">
      <td><strong>${c.name}</strong></td>
      <td><code>${c.iinBin}</code></td>
      <td><span class="badge badge-${c.type}">${t(c.type, lang)}</span></td>
      <td>${c.contactPhone}</td>
      <td>${c.contactEmail}</td>
      <td><span class="badge badge-rating-${c.financialRating}">${c.financialRating}</span></td>
    </tr>
  `).join('') || `<tr><td colspan="6" class="empty-state">${t('no_borrowers', lang)}</td></tr>`;

  // Bind row clicks
  tableBody.querySelectorAll('.clickable-row').forEach(row => {
    row.addEventListener('click', () => {
      const id = row.getAttribute('data-client-id');
      window.location.hash = `#client/${id}`;
    });
  });

  // Bind filter triggers
  const typeFilter = document.getElementById('filter-client-type');
  typeFilter.value = filterType;
  typeFilter.onchange = (e) => {
    STATE.filters.clientType = e.target.value;
    renderClients();
  };

  // Bind Add Client button
  const addBtn = document.getElementById('btn-add-client');
  addBtn.onclick = () => {
    openClientModal();
  };
}

// 3. Client Detail Dossier View
function renderClientDetail(clientId) {
  const client = getClientById(clientId);
  const lang = STATE.language;

  if (!client) {
    document.getElementById('view-client').innerHTML = `<div class="empty-state"><h3>Client not found</h3><a class="btn btn-primary" href="#clients">${t('back_to_registry', lang)}</a></div>`;
    return;
  }

  const loans = getLoans().filter(l => l.clientId === clientId);
  const collaterals = getCollaterals().filter(c => c.clientId === clientId);

  const container = document.getElementById('view-client');
  container.innerHTML = `
    <div class="section-header">
      <h2>${t('dossier', lang)}: ${client.name}</h2>
      <div class="header-actions">
        <button class="btn btn-secondary" onclick="window.location.hash='#clients'">${t('back_to_registry', lang)}</button>
        <button class="btn btn-primary" id="client-edit-btn">${t('edit_profile', lang)}</button>
        <button class="btn btn-danger" id="client-delete-btn">${t('delete_borrower', lang)}</button>
      </div>
    </div>
    ${drawClientDetails(client, loans, collaterals)}
  `;

  // Wire up edit
  document.getElementById('client-edit-btn').onclick = () => {
    openClientModal(client);
  };

  // Wire up delete
  document.getElementById('client-delete-btn').onclick = () => {
    if (confirm(`Are you sure you want to delete ${client.name}? All history will remain in logs.`)) {
      if (deleteClient(client.id)) {
        window.location.hash = '#clients';
      }
    }
  };

  // Wire up clicks on sub-tables
  container.querySelectorAll('[data-loan-id]').forEach(el => {
    el.onclick = () => window.location.hash = `#loan/${el.getAttribute('data-loan-id')}`;
  });
  container.querySelectorAll('[data-col-id]').forEach(el => {
    el.onclick = () => window.location.hash = `#collaterals`; // routing directly to list for filter or view
  });
}

// 4. Loans List View
function renderLoans() {
  const loans = getLoans();
  const clients = getClients();
  const searchStr = STATE.searchQuery;
  const filterStatus = STATE.filters.loanStatus;
  const lang = STATE.language;

  const filtered = loans.filter(l => {
    const client = clients.find(c => c.id === l.clientId);
    const clientName = client ? client.name.toLowerCase() : '';
    const matchesSearch = l.id.toLowerCase().includes(searchStr) || 
                          clientName.includes(searchStr) || 
                          (l.purpose && l.purpose.toLowerCase().includes(searchStr));
    const matchesStatus = filterStatus === 'all' || l.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const tableBody = document.querySelector('#loans-table tbody');
  tableBody.innerHTML = filtered.map(l => {
    const client = clients.find(c => c.id === l.clientId);
    return `
      <tr class="clickable-row" data-loan-id="${l.id}" style="cursor:pointer;">
        <td><strong>${l.id}</strong></td>
        <td>${client ? client.name : 'Unknown'}</td>
        <td><strong>${formatKZT(l.amount)}</strong></td>
        <td>${l.interestRate}%</td>
        <td>${l.termMonths} ${t('th_term', lang)}</td>
        <td><span class="badge badge-${l.status}">${t(l.status, lang)}</span></td>
        <td>${formatDate(l.requestDate)}</td>
      </tr>
    `;
  }).join('') || `<tr><td colspan="7" class="empty-state">${t('no_loans', lang)}</td></tr>`;

  // Bind row clicks
  tableBody.querySelectorAll('.clickable-row').forEach(row => {
    row.addEventListener('click', () => {
      const id = row.getAttribute('data-loan-id');
      window.location.hash = `#loan/${id}`;
    });
  });

  // Bind Filters
  const statusFilter = document.getElementById('filter-loan-status');
  statusFilter.value = filterStatus;
  statusFilter.onchange = (e) => {
    STATE.filters.loanStatus = e.target.value;
    renderLoans();
  };

  // Bind Add Application
  document.getElementById('btn-add-loan').onclick = () => {
    openLoanModal();
  };
}

// 5. Loan Application Detail File View
function renderLoanDetail(loanId) {
  const loan = getLoanById(loanId);
  const lang = STATE.language;

  if (!loan) {
    document.getElementById('view-loan').innerHTML = `<div class="empty-state"><h3>Loan file not found</h3><a class="btn btn-primary" href="#loans">${t('back_to_apps', lang)}</a></div>`;
    return;
  }

  const client = getClientById(loan.clientId);
  const collaterals = getCollaterals().filter(c => c.loanId === loan.id);
  
  // Calculate payments if loan is active or approved
  const scheduleData = calculatePaymentSchedule(loan.amount, loan.termMonths, loan.interestRate, loan.repaymentType);

  const container = document.getElementById('view-loan');
  container.innerHTML = `
    <div class="section-header">
      <h2>${t('loan_specs', lang)}: ${loan.id}</h2>
      <div class="header-actions">
        <button class="btn btn-secondary" onclick="window.location.hash='#loans'">${t('back_to_apps', lang)}</button>
        <div id="workflow-action-buttons" style="display:flex; gap:8px;">
          <!-- Injected buttons based on status -->
        </div>
      </div>
    </div>
    ${drawLoanDetails(loan, client, collaterals, scheduleData)}
  `;

  // Inject status state transition controllers
  const actionContainer = document.getElementById('workflow-action-buttons');
  let btnHtml = '';
  
  if (loan.status === 'new') {
    btnHtml = `
      <button class="btn btn-secondary" id="action-reject-btn">✖ ${t('rejected', lang)}</button>
      <button class="btn btn-primary" id="action-review-btn">📋 ${t('under_review', lang)}</button>
    `;
  } else if (loan.status === 'under_review') {
    btnHtml = `
      <button class="btn btn-secondary" id="action-reject-btn">✖ ${t('rejected', lang)}</button>
      <button class="btn btn-primary" id="action-approve-btn">✓ ${t('approved', lang)}</button>
    `;
  } else if (loan.status === 'approved') {
    btnHtml = `
      <button class="btn btn-primary" id="action-disburse-btn">💵 ${t('disbursed', lang)}</button>
    `;
  } else if (loan.status === 'disbursed') {
    btnHtml = `
      <button class="btn btn-secondary" id="action-close-btn">🏁 ${t('closed', lang)}</button>
    `;
  }

  actionContainer.innerHTML = btnHtml;

  // Bind transition buttons
  const setStatus = (newStatus) => {
    loan.status = newStatus;
    saveLoan(loan);
    renderLoanDetail(loanId);
  };

  if (document.getElementById('action-review-btn')) {
    document.getElementById('action-review-btn').onclick = () => setStatus('under_review');
  }
  if (document.getElementById('action-approve-btn')) {
    document.getElementById('action-approve-btn').onclick = () => setStatus('approved');
  }
  if (document.getElementById('action-disburse-btn')) {
    document.getElementById('action-disburse-btn').onclick = () => setStatus('disbursed');
  }
  if (document.getElementById('action-close-btn')) {
    document.getElementById('action-close-btn').onclick = () => setStatus('closed');
  }
  if (document.getElementById('action-reject-btn')) {
    document.getElementById('action-reject-btn').onclick = () => setStatus('rejected');
  }

  // Wire up document upload trigger
  const fileInput = document.getElementById('loan-doc-file');
  const uploadBtn = document.getElementById('trigger-upload-btn');
  if (uploadBtn && fileInput) {
    uploadBtn.onclick = () => fileInput.click();
    fileInput.onchange = (e) => {
      if (e.target.files.length > 0) {
        const file = e.target.files[0];
        addLoanDocument(loan.id, file.name, file.type || 'document/pdf');
        renderLoanDetail(loanId);
      }
    };
  }

  // Wire up contract print generation template
  const printBtn = document.getElementById('generate-agreement-btn');
  if (printBtn) {
    printBtn.onclick = () => {
      const templateHtml = generateContractTemplate(loan, client, collaterals);
      openPrintWindow(templateHtml);
    };
  }

  // Bind Collateral bindings
  document.getElementById('bind-collateral-btn').onclick = () => {
    openBindCollateralModal(loan);
  };

  // Bind row clicks for collaterals
  container.querySelectorAll('[data-col-id]').forEach(row => {
    row.onclick = () => {
      // Go to collateral screen and search/filter for this ID
      STATE.searchQuery = row.getAttribute('data-col-id');
      document.getElementById('global-search-input').value = STATE.searchQuery;
      window.location.hash = '#collaterals';
    };
  });
}

// 6. Collateralized Property Registry View
function renderCollaterals() {
  const collaterals = getCollaterals();
  const clients = getClients();
  const loans = getLoans();
  const searchStr = STATE.searchQuery;
  const filterType = STATE.filters.collateralType;
  const lang = STATE.language;

  const filtered = collaterals.filter(c => {
    const client = clients.find(cl => cl.id === c.clientId);
    const clientName = client ? client.name.toLowerCase() : '';
    const matchesSearch = c.id.toLowerCase().includes(searchStr) || 
                          clientName.includes(searchStr) || 
                          c.description.toLowerCase().includes(searchStr) || 
                          c.cadastralNumber.toLowerCase().includes(searchStr);
    const matchesType = filterType === 'all' || c.type === filterType;
    return matchesSearch && matchesType;
  });

  const tableBody = document.querySelector('#collaterals-table tbody');
  tableBody.innerHTML = filtered.map(c => {
    const client = clients.find(cl => cl.id === c.clientId);
    const loan = loans.find(l => l.id === c.loanId);
    return `
      <tr>
        <td><strong>${c.id}</strong></td>
        <td>${client ? client.name : 'Unknown'}</td>
        <td><span class="badge badge-${c.type}">${t(c.type, lang).toUpperCase()}</span></td>
        <td>${c.description}</td>
        <td><code>${c.cadastralNumber}</code></td>
        <td><strong>${formatKZT(c.marketValue)}</strong></td>
        <td><strong style="color:var(--color-primary);">${formatKZT(c.pledgeValue)}</strong> <span style="font-size:10px; color:var(--color-text-muted)">(${c.ltvRatio}%)</span></td>
        <td>${loan ? `<a href="#loan/${loan.id}" style="color:var(--color-primary); text-decoration:none; font-weight:600;">${loan.id}</a>` : '<span style="color:var(--color-text-muted);">Unlinked</span>'}</td>
        <td><span class="badge badge-${c.status}">${t(c.status, lang)}</span></td>
      </tr>
    `;
  }).join('') || `<tr><td colspan="9" class="empty-state">${t('no_collaterals', lang)}</td></tr>`;

  // Bind Filter
  const typeFilter = document.getElementById('filter-collateral-type');
  typeFilter.value = filterType;
  typeFilter.onchange = (e) => {
    STATE.filters.collateralType = e.target.value;
    renderCollaterals();
  };

  // Bind Add button
  document.getElementById('btn-add-collateral').onclick = () => {
    openCollateralModal();
  };
}

// 7. System Audit Logs View
function renderLogs() {
  const logs = getLogs();
  const searchStr = STATE.searchQuery;

  const filtered = logs.filter(l => {
    return l.action.toLowerCase().includes(searchStr) || 
           l.username.toLowerCase().includes(searchStr);
  });

  const logsContainer = document.getElementById('logs-list-container');
  logsContainer.innerHTML = filtered.map(log => `
    <div class="log-item">
      <div>
        <span class="log-user">${log.username}</span>
        <span class="log-msg" style="margin-left:12px;">${log.action}</span>
      </div>
      <div style="text-align:right;">
        <span class="log-time" style="display:block;">${formatDate(log.timestamp)}</span>
        <span class="log-time" style="font-size:10px;">${new Date(log.timestamp).toLocaleTimeString()}</span>
      </div>
    </div>
  `).join('') || `<div class="empty-state">No actions match search criteria.</div>`;
}

// --- PRINT LAYOUT UTILITY ---
function openPrintWindow(htmlContent) {
  const printWindow = window.open('', '_blank', 'width=800,height=600');
  printWindow.document.write(`
    <html>
      <head>
        <title>Syrdariya-1 Print Document</title>
        <style>
          body { font-family: 'Times New Roman', serif; padding: 40px; line-height: 1.6; color: black; background: white; }
          .print-header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid black; padding-bottom: 15px; }
          h2 { margin: 0 0 5px 0; font-size: 20px; }
          h3 { margin: 0; font-size: 16px; font-weight: normal; }
          h4 { margin-top: 25px; margin-bottom: 10px; font-size: 14px; text-decoration: underline; }
          table { width: 100%; border-collapse: collapse; margin: 15px 0; }
          th, td { border: 1px solid black; padding: 8px; text-align: left; }
          .text-right { text-align: right; }
          @media print {
            body { padding: 0; }
            button { display: none; }
          }
        </style>
      </head>
      <body>
        <div style="text-align: right; margin-bottom: 20px;">
          <button onclick="window.print();" style="padding: 8px 16px; background-color: #0f766e; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: bold;">🖨 Print Document</button>
        </div>
        ${htmlContent}
      </body>
    </html>
  `);
  printWindow.document.close();
}

// --- MODAL DIALOG CONTROLLERS & FORM VALIDATIONS ---

// A. Client Modal (Create/Edit)
function openClientModal(client = null) {
  const modal = document.getElementById('modal-client');
  const title = document.getElementById('modal-client-title');
  const form = document.getElementById('form-client');
  const lang = STATE.language;
  
  // Reset errors
  form.querySelectorAll('.form-control').forEach(el => el.classList.remove('is-invalid'));
  form.querySelectorAll('.invalid-feedback').forEach(el => el.textContent = '');

  if (client) {
    title.textContent = t('modal_client_title_edit', lang);
    document.getElementById('client-id').value = client.id;
    document.getElementById('client-name').value = client.name;
    document.getElementById('client-iinbin').value = client.iinBin;
    document.getElementById('client-type').value = client.type;
    document.getElementById('client-phone').value = client.contactPhone;
    document.getElementById('client-email').value = client.contactEmail;
    document.getElementById('client-address').value = client.address;
    document.getElementById('client-rating').value = client.financialRating;
  } else {
    title.textContent = t('modal_client_title_add', lang);
    form.reset();
    document.getElementById('client-id').value = '';
    document.getElementById('client-rating').value = 'B'; // default rating
  }

  // Live Checksum check for IIN/BIN
  const iinInput = document.getElementById('client-iinbin');
  const iinFeedback = document.getElementById('client-iinbin-feedback');
  const typeSelect = document.getElementById('client-type');
  
  const validateIinLive = () => {
    const val = iinInput.value.trim();
    if (val.length === 12) {
      const checkResult = validateIinBin(val);
      if (!checkResult.isValid) {
        iinInput.classList.add('is-invalid');
        iinFeedback.textContent = checkResult.message;
      } else {
        iinInput.classList.remove('is-invalid');
        iinFeedback.textContent = '';
        // Autofill client type based on IIN validation
        if (checkResult.detectedType) {
          typeSelect.value = checkResult.detectedType;
        }
      }
    }
  };
  
  iinInput.oninput = validateIinLive;
  iinInput.onblur = validateIinLive;

  // Form Submit handler
  form.onsubmit = (e) => {
    e.preventDefault();
    
    const iinVal = iinInput.value.trim();
    const checkResult = validateIinBin(iinVal);
    
    if (!checkResult.isValid) {
      iinInput.classList.add('is-invalid');
      iinFeedback.textContent = checkResult.message;
      return;
    }

    const clientData = {
      id: document.getElementById('client-id').value || null,
      name: document.getElementById('client-name').value.trim(),
      iinBin: iinVal,
      type: typeSelect.value,
      contactPhone: document.getElementById('client-phone').value.trim(),
      contactEmail: document.getElementById('client-email').value.trim(),
      address: document.getElementById('client-address').value.trim(),
      financialRating: document.getElementById('client-rating').value
    };

    saveClient(clientData);
    closeAllModals();
    renderView(STATE.currentView, STATE.currentId);
  };

  modal.classList.add('active-modal');
}

// B. Loan Modal (Create Only)
function openLoanModal() {
  const modal = document.getElementById('modal-loan');
  const form = document.getElementById('form-loan');
  const lang = STATE.language;
  form.reset();

  // Populate client options in select
  const clientSelect = document.getElementById('loan-client-id');
  const clients = getClients();
  clientSelect.innerHTML = `<option value="">-- ${t('lbl_select_borrower', lang).replace(' *', '')} --</option>` + 
    clients.map(c => `<option value="${c.id}">${c.name} (IIN/BIN: ${c.iinBin})</option>`).join('');

  // Live calculator calculation inside the form layout
  const calcPayment = () => {
    const amount = parseFloat(document.getElementById('loan-amount').value) || 0;
    const term = parseInt(document.getElementById('loan-term').value) || 0;
    const rate = parseFloat(document.getElementById('loan-rate').value) || 0;
    const repType = document.getElementById('loan-repayment').value;
    
    const previewDiv = document.getElementById('loan-calc-preview');
    if (amount > 0 && term > 0 && rate > 0) {
      const res = calculatePaymentSchedule(amount, term, rate, repType);
      previewDiv.style.display = 'block';
      previewDiv.innerHTML = `
        <div style="background-color: var(--color-bg-app); border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 12px; margin-bottom: 12px; font-size:13px;">
          <p>${t('monthly_payment', lang)}: <strong>${formatKZT(res.monthlyPayment)}</strong></p>
          <p>${t('interest_lbl', lang)}: <strong>${formatKZT(res.totalInterest)}</strong></p>
          <p>${t('total_repayment_lbl', lang)}: <strong>${formatKZT(res.totalRepayment)}</strong></p>
        </div>
      `;
    } else {
      previewDiv.style.display = 'none';
    }
  };

  document.getElementById('loan-amount').oninput = calcPayment;
  document.getElementById('loan-term').oninput = calcPayment;
  document.getElementById('loan-rate').oninput = calcPayment;
  document.getElementById('loan-repayment').onchange = calcPayment;

  form.onsubmit = (e) => {
    e.preventDefault();
    const clientId = clientSelect.value;
    if (!clientId) {
      clientSelect.classList.add('is-invalid');
      return;
    }

    const loanData = {
      clientId,
      amount: parseFloat(document.getElementById('loan-amount').value),
      termMonths: parseInt(document.getElementById('loan-term').value),
      interestRate: parseFloat(document.getElementById('loan-rate').value),
      repaymentType: document.getElementById('loan-repayment').value,
      purpose: document.getElementById('loan-purpose').value.trim()
    };

    const newLoan = saveLoan(loanData);
    closeAllModals();
    window.location.hash = `#loan/${newLoan.id}`;
  };

  modal.classList.add('active-modal');
}

// C. Collateral Modal (Create Only)
function openCollateralModal() {
  const modal = document.getElementById('modal-collateral');
  const form = document.getElementById('form-collateral');
  const lang = STATE.language;
  form.reset();

  // Populate client select
  const clientSelect = document.getElementById('col-client-id');
  const clients = getClients();
  clientSelect.innerHTML = `<option value="">-- ${t('lbl_select_owner', lang).replace(' *', '')} --</option>` + 
    clients.map(c => `<option value="${c.id}">${c.name}</option>`).join('');

  // Auto calculate Pledge Value and discount LTV representation
  const valInput = document.getElementById('col-market-value');
  const typeSelect = document.getElementById('col-type');
  const pledgeInput = document.getElementById('col-pledge-value');
  const ltvLabel = document.getElementById('col-ltv-label');

  const updateDiscount = () => {
    const val = parseFloat(valInput.value) || 0;
    const type = typeSelect.value;
    if (val > 0 && type) {
      const calc = calculatePledgeValue(val, type);
      pledgeInput.value = calc.pledgeValue;
      ltvLabel.textContent = `Pledge Discount applied (LTV coverage: ${calc.ltvPercentage}%)`;
    } else {
      pledgeInput.value = '';
      ltvLabel.textContent = '';
    }
  };

  valInput.oninput = updateDiscount;
  typeSelect.onchange = updateDiscount;

  form.onsubmit = (e) => {
    e.preventDefault();
    
    const clientId = clientSelect.value;
    if (!clientId) {
      clientSelect.classList.add('is-invalid');
      return;
    }

    const collateralData = {
      clientId,
      loanId: null, // initially unlinked, bound via loan files
      type: typeSelect.value,
      description: document.getElementById('col-desc').value.trim(),
      cadastralNumber: document.getElementById('col-cadastral').value.trim(),
      marketValue: parseFloat(valInput.value),
      pledgeValue: parseFloat(pledgeInput.value),
      ltvRatio: parseFloat(pledgeInput.value) / parseFloat(valInput.value) * 100,
      evaluationDate: document.getElementById('col-date').value
    };

    saveCollateral(collateralData);
    closeAllModals();
    renderView(STATE.currentView, STATE.currentId);
  };

  modal.classList.add('active-modal');
}

// D. Bind Collateral to Loan Modal
function openBindCollateralModal(loan) {
  const modal = document.getElementById('modal-bind');
  const form = document.getElementById('form-bind');
  const lang = STATE.language;
  form.reset();

  const bindSelect = document.getElementById('bind-collateral-select');
  // Get all active collaterals belonging to this loan client that are not yet bound to this specific loan
  const collaterals = getCollaterals().filter(c => c.clientId === loan.clientId && c.loanId !== loan.id && c.status === 'active');

  bindSelect.innerHTML = `<option value="">-- ${t('lbl_choose_col', lang).replace(' *', '')} --</option>` +
    collaterals.map(c => `
      <option value="${c.id}">${c.id} - ${t(c.type, lang).toUpperCase()}: ${c.description.substring(0, 30)}... (${formatKZT(c.pledgeValue)}) ${c.loanId ? `[Linked to ${c.loanId}]` : ''}</option>
    `).join('');

  form.onsubmit = (e) => {
    e.preventDefault();
    const colId = bindSelect.value;
    if (!colId) return;

    const col = getCollateralById(colId);
    if (col) {
      col.loanId = loan.id;
      saveCollateral(col);
      closeAllModals();
      renderLoanDetail(loan.id);
    }
  };

  modal.classList.add('active-modal');
}
