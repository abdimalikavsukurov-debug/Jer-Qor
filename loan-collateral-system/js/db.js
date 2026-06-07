// Database layer using localStorage for "Syrdariya-1" KS LLP
import { MOCK_CLIENTS, MOCK_LOANS, MOCK_COLLATERALS, MOCK_LOGS } from './mockData.js';

const KEYS = {
  CLIENTS: 'sd_clients',
  LOANS: 'sd_loans',
  COLLATERALS: 'sd_collaterals',
  LOGS: 'sd_logs'
};

// Initialize DB with mock data if not exists
export function initDB() {
  if (!localStorage.getItem(KEYS.CLIENTS)) {
    localStorage.setItem(KEYS.CLIENTS, JSON.stringify(MOCK_CLIENTS));
  }
  if (!localStorage.getItem(KEYS.LOANS)) {
    localStorage.setItem(KEYS.LOANS, JSON.stringify(MOCK_LOANS));
  }
  if (!localStorage.getItem(KEYS.COLLATERALS)) {
    localStorage.setItem(KEYS.COLLATERALS, JSON.stringify(MOCK_COLLATERALS));
  }
  if (!localStorage.getItem(KEYS.LOGS)) {
    localStorage.setItem(KEYS.LOGS, JSON.stringify(MOCK_LOGS));
  }
}

// Helper: Get data from localstorage
function getCollection(key) {
  return JSON.parse(localStorage.getItem(key)) || [];
}

// Helper: Set data to localstorage
function setCollection(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

// Add system log entry
export function logAction(username, action) {
  const logs = getCollection(KEYS.LOGS);
  const entry = {
    timestamp: new Date().toISOString(),
    username: username || 'sys_user',
    action
  };
  logs.unshift(entry); // Prepend so newest is first
  setCollection(KEYS.LOGS, logs.slice(0, 100)); // Limit to last 100 logs
}

// --- CLIENTS API ---
export function getClients() {
  return getCollection(KEYS.CLIENTS);
}

export function getClientById(id) {
  return getClients().find(c => c.id === id) || null;
}

export function saveClient(client) {
  const clients = getClients();
  let actionMessage = "";
  if (client.id) {
    // Update
    const idx = clients.findIndex(c => c.id === client.id);
    if (idx !== -1) {
      clients[idx] = { ...clients[idx], ...client };
      actionMessage = `Updated client info for '${client.name}'`;
    }
  } else {
    // Create
    client.id = 'c-' + Date.now();
    client.createdDate = new Date().toISOString();
    clients.push(client);
    actionMessage = `Registered new client '${client.name}' (IIN/BIN: ${client.iinBin})`;
  }
  setCollection(KEYS.CLIENTS, clients);
  logAction('officer_main', actionMessage);
  return client;
}

export function deleteClient(id) {
  const clients = getClients();
  const client = clients.find(c => c.id === id);
  if (!client) return false;
  
  // Clean up client's loans and collaterals first or alert
  const newClients = clients.filter(c => c.id !== id);
  setCollection(KEYS.CLIENTS, newClients);
  logAction('officer_main', `Deleted client '${client.name}'`);
  return true;
}

// --- LOANS API ---
export function getLoans() {
  return getCollection(KEYS.LOANS);
}

export function getLoanById(id) {
  return getLoans().find(l => l.id === id) || null;
}

export function getLoansByClientId(clientId) {
  return getLoans().filter(l => l.clientId === clientId);
}

export function saveLoan(loan) {
  const loans = getLoans();
  let actionMessage = "";
  if (loan.id && loans.some(l => l.id === loan.id)) {
    // Update
    const idx = loans.findIndex(l => l.id === loan.id);
    if (idx !== -1) {
      // Check status transitions for logging
      const oldStatus = loans[idx].status;
      loans[idx] = { ...loans[idx], ...loan };
      actionMessage = `Updated loan application ${loan.id}`;
      if (oldStatus !== loan.status) {
        actionMessage += ` (Status changed from ${oldStatus.toUpperCase()} to ${loan.status.toUpperCase()})`;
        if (loan.status === 'disbursed' && !loans[idx].disbursementDate) {
          loans[idx].disbursementDate = new Date().toISOString();
        }
      }
    }
  } else {
    // Create new
    const year = new Date().getFullYear();
    const count = loans.filter(l => l.id.startsWith(`SD-${year}`)).length + 1;
    loan.id = `SD-${year}-${String(count).padStart(4, '0')}`;
    loan.requestDate = new Date().toISOString();
    loan.status = 'new';
    loan.documents = loan.documents || [];
    loan.disbursementDate = null;
    loans.push(loan);
    actionMessage = `Created new loan application ${loan.id} for Client ID ${loan.clientId}`;
  }
  setCollection(KEYS.LOANS, loans);
  logAction('officer_main', actionMessage);
  return loan;
}

// Add mock document to loan
export function addLoanDocument(loanId, docName, docType) {
  const loans = getLoans();
  const idx = loans.findIndex(l => l.id === loanId);
  if (idx !== -1) {
    const doc = {
      id: 'doc-' + Date.now(),
      name: docName,
      type: docType,
      uploadDate: new Date().toISOString()
    };
    loans[idx].documents = loans[idx].documents || [];
    loans[idx].documents.push(doc);
    setCollection(KEYS.LOANS, loans);
    logAction('officer_main', `Uploaded document '${docName}' to Loan ${loanId}`);
    return doc;
  }
  return null;
}

// --- COLLATERALS API ---
export function getCollaterals() {
  return getCollection(KEYS.COLLATERALS);
}

export function getCollateralById(id) {
  return getCollaterals().find(c => c.id === id) || null;
}

export function getCollateralsByLoanId(loanId) {
  return getCollaterals().filter(c => c.loanId === loanId);
}

export function getCollateralsByClientId(clientId) {
  return getCollaterals().filter(c => c.clientId === clientId);
}

export function saveCollateral(collateral) {
  const collaterals = getCollaterals();
  let actionMessage = "";
  if (collateral.id) {
    // Update
    const idx = collaterals.findIndex(c => c.id === collateral.id);
    if (idx !== -1) {
      collaterals[idx] = { ...collaterals[idx], ...collateral };
      actionMessage = `Updated collateral record ${collateral.id}`;
    }
  } else {
    // Create
    const count = collaterals.length + 1;
    collateral.id = `COL-${String(count).padStart(4, '0')}`;
    collateral.status = 'active';
    collaterals.push(collateral);
    actionMessage = `Registered new collateral '${collateral.description.substring(0, 30)}...' (ID: ${collateral.id})`;
  }
  setCollection(KEYS.COLLATERALS, collaterals);
  logAction('officer_main', actionMessage);
  return collateral;
}

// --- SYSTEM LOGS API ---
export function getLogs() {
  return getCollection(KEYS.LOGS);
}

// --- STATISTICS CALCULATOR ---
export function getPortfolioStats() {
  const loans = getLoans();
  const collaterals = getCollaterals();
  const clients = getClients();

  const totalDisbursed = loans
    .filter(l => l.status === 'disbursed')
    .reduce((sum, l) => sum + l.amount, 0);

  const totalActiveLoansCount = loans.filter(l => l.status === 'disbursed').length;

  const totalApproved = loans
    .filter(l => l.status === 'approved')
    .reduce((sum, l) => sum + l.amount, 0);

  const totalPending = loans
    .filter(l => ['new', 'under_review'].includes(l.status))
    .reduce((sum, l) => sum + l.amount, 0);

  const totalCollateralValue = collaterals
    .filter(c => c.status === 'active')
    .reduce((sum, c) => sum + c.pledgeValue, 0);

  const totalMarketValue = collaterals
    .filter(c => c.status === 'active')
    .reduce((sum, c) => sum + c.marketValue, 0);

  // Calculate Collateral Coverage Ratio for active loans
  // Sum pledge value of collaterals bound to active (disbursed) loans / sum active loan amounts
  const activeLoanIds = new Set(loans.filter(l => l.status === 'disbursed').map(l => l.id));
  const activeCollateralPledgeSum = collaterals
    .filter(c => c.status === 'active' && c.loanId && activeLoanIds.has(c.loanId))
    .reduce((sum, c) => sum + c.pledgeValue, 0);

  const coverageRatio = totalDisbursed > 0 ? (activeCollateralPledgeSum / totalDisbursed) * 100 : 0;

  return {
    totalDisbursed,
    totalActiveLoansCount,
    totalApproved,
    totalPending,
    totalCollateralValue,
    totalMarketValue,
    coverageRatio,
    clientsCount: clients.length,
    loansCount: loans.length,
    collateralsCount: collaterals.length
  };
}

// --- DATA VALIDATION HELPERS ---
// Validate Kazakhstani IIN/BIN
export function validateIinBin(iinBin) {
  if (!iinBin || typeof iinBin !== 'string') return { isValid: false, message: 'IIN/BIN must be a string' };
  
  const cleanStr = iinBin.trim();
  if (!/^\d{12}$/.test(cleanStr)) {
    return { isValid: false, message: 'Must contain exactly 12 digits' };
  }

  // Checksum calculation (Kazakhstan national standard)
  const digits = cleanStr.split('').map(Number);
  
  // First cycle weights
  const w1 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  let sum = 0;
  for (let i = 0; i < 11; i++) {
    sum += digits[i] * w1[i];
  }
  let rem = sum % 11;

  // Second cycle weights if mod is 10
  if (rem === 10) {
    const w2 = [3, 4, 5, 6, 7, 8, 9, 10, 11, 1, 2];
    sum = 0;
    for (let i = 0; i < 11; i++) {
      sum += digits[i] * w2[i];
    }
    rem = sum % 11;
  }

  const checksumVal = digits[11];
  
  // Note: For some newly generated test IINs, the checksum can be 10 and we fallback, but if it is still 10, it's set to 0.
  // We'll perform standard validation, but allow the user to save with warnings in MVP for extreme edge cases if checksum algorithm is outdated.
  if (rem === 10 && checksumVal !== 0) {
    return { isValid: false, message: 'Invalid IIN/BIN checksum (standard verification failed)' };
  }
  if (rem !== 10 && rem !== checksumVal) {
    return { isValid: false, message: 'Invalid IIN/BIN checksum' };
  }

  // Identify type based on digit 5
  // For BIN, digit 5 is usually 4 (legal entities, joint venture, branches, etc.)
  // Let's do a basic length/char review. Generally, if digit 5 is 4, 5 or 6, it indicates legal entities.
  const isBin = [4, 5, 6].includes(digits[4]);
  return { 
    isValid: true, 
    message: isBin ? 'Valid Business Identification Number (BIN)' : 'Valid Individual Identification Number (IIN)',
    detectedType: isBin ? 'legal_entity' : 'individual'
  };
}

// Collateral default discount rates (LTV multiplier)
export const COLLATERAL_LTV_RATES = {
  real_estate: 0.70, // 70% LTV
  land_plot: 0.65,   // 65% LTV
  vehicle: 0.60,     // 60% LTV
  machinery: 0.60,   // 60% LTV
  livestock: 0.40,   // 40% LTV
  other: 0.50        // 50% LTV
};

export function calculatePledgeValue(marketValue, type) {
  const ltv = COLLATERAL_LTV_RATES[type] || 0.50;
  return {
    pledgeValue: Math.round(marketValue * ltv),
    ltvPercentage: ltv * 100
  };
}

// --- LOAN CALCULATOR ---
export function calculatePaymentSchedule(amount, termMonths, annualRate, type) {
  const monthlyRate = (annualRate / 100) / 12;
  const schedule = [];
  let remainingPrincipal = amount;
  let totalInterest = 0;

  if (type === 'annuity') {
    // Annuity Payment Formula: PMT = P * [r(1+r)^n] / [(1+r)^n - 1]
    const x = Math.pow(1 + monthlyRate, termMonths);
    const monthlyPayment = amount * (monthlyRate * x) / (x - 1);

    for (let month = 1; month <= termMonths; month++) {
      const interestPayment = remainingPrincipal * monthlyRate;
      const principalPayment = monthlyPayment - interestPayment;
      remainingPrincipal -= principalPayment;
      if (remainingPrincipal < 0) remainingPrincipal = 0;
      totalInterest += interestPayment;

      schedule.push({
        month,
        payment: Math.round(monthlyPayment),
        principal: Math.round(principalPayment),
        interest: Math.round(interestPayment),
        balance: Math.round(remainingPrincipal)
      });
    }
  } else {
    // Equal Principal: principal payment is constant, interest decreases
    const principalPayment = amount / termMonths;
    for (let month = 1; month <= termMonths; month++) {
      const interestPayment = remainingPrincipal * monthlyRate;
      const monthlyPayment = principalPayment + interestPayment;
      remainingPrincipal -= principalPayment;
      if (remainingPrincipal < 0) remainingPrincipal = 0;
      totalInterest += interestPayment;

      schedule.push({
        month,
        payment: Math.round(monthlyPayment),
        principal: Math.round(principalPayment),
        interest: Math.round(interestPayment),
        balance: Math.round(remainingPrincipal)
      });
    }
  }

  return {
    monthlyPayment: Math.round(schedule[0].payment),
    totalRepayment: Math.round(amount + totalInterest),
    totalInterest: Math.round(totalInterest),
    schedule
  };
}
