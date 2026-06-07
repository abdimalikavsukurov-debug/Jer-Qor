// Reusable UI components and HTML template engines for "Syrdariya-1"
import { t } from './translations.js';

// Helper: get current active language
function getActiveLang() {
  return localStorage.getItem('sd_lang') || 'en';
}

// 1. Currency Formatter (Kazakhstani Tenge)
export function formatKZT(value) {
  if (value === undefined || value === null) return '0 ₸';
  return new Intl.NumberFormat('ru-KZ', {
    style: 'currency',
    currency: 'KZT',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(value).replace('KZT', '₸');
}

// 2. Date Formatter
export function formatDate(dateString) {
  if (!dateString) return '-';
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('ru-KZ', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  }).format(date);
}

// 3. SVG Donut Chart for Loan Status
export function drawLoanStatusChart(statusCounts) {
  const lang = getActiveLang();
  const total = Object.values(statusCounts).reduce((a, b) => a + b, 0);
  if (total === 0) {
    return `<div class="empty-state"><h3>No active applications</h3></div>`;
  }

  // Segment colors
  const colors = {
    disbursed: 'hsl(142, 60%, 45%)',   // green
    approved: 'hsl(190, 70%, 45%)',    // blue
    under_review: 'hsl(38, 90%, 50%)', // gold
    new: 'hsl(200, 20%, 60%)',          // slate
    rejected: 'hsl(350, 75%, 50%)',     // red
    closed: 'hsl(215, 20%, 50%)'        // dark slate
  };

  // Build SVG circles
  let accumulatedPercent = 0;
  const radius = 50;
  const circumference = 2 * Math.PI * radius; // ~314.16
  let svgContent = '';

  const sortedStatuses = Object.entries(statusCounts).filter(([_, count]) => count > 0);
  
  sortedStatuses.forEach(([status, count]) => {
    const percent = count / total;
    const strokeLength = percent * circumference;
    const strokeOffset = circumference - (accumulatedPercent * circumference);
    const strokeColor = colors[status] || '#ccc';

    svgContent += `
      <circle 
        r="${radius}" 
        cx="70" 
        cy="70" 
        fill="transparent" 
        stroke="${strokeColor}" 
        stroke-width="16" 
        stroke-dasharray="${strokeLength} ${circumference}" 
        stroke-dashoffset="${strokeOffset}" 
        stroke-linecap="round"
        class="donut-segment"
      />
    `;
    accumulatedPercent += percent;
  });

  const legendItems = sortedStatuses.map(([status, count]) => {
    const color = colors[status] || '#ccc';
    const label = t(status, lang).toUpperCase();
    return `
      <div class="legend-item">
        <span class="legend-color" style="background-color: ${color}"></span>
        <span style="font-weight: 600;">${count}</span>
        <span style="color: var(--color-text-muted);">${label}</span>
      </div>
    `;
  }).join('');

  return `
    <div class="pie-chart-container">
      <svg width="140" height="140" class="svg-donut">
        <circle r="${radius}" cx="70" cy="70" fill="transparent" stroke="var(--color-border)" stroke-width="16" />
        ${svgContent}
        <text x="70" y="76" font-size="14" font-weight="700" text-anchor="middle" fill="var(--color-text-main)" transform="rotate(90 70 70)">
          ${total} ${t('total_label', lang)}
        </text>
      </svg>
      <div class="pie-legend">
        ${legendItems}
      </div>
    </div>
  `;
}

// 4. Bar Chart for Collateral types
export function drawCollateralChart(typeTotals) {
  const maxValue = Math.max(...Object.values(typeTotals), 1000000); // at least 1M threshold
  const lang = getActiveLang();
  
  const labels = {
    real_estate: t('real_estate', lang),
    land_plot: t('land_plot', lang),
    vehicle: t('vehicle', lang),
    machinery: t('machinery', lang),
    livestock: t('livestock', lang),
    other: t('other', lang)
  };

  const colors = {
    real_estate: 'hsl(172, 70%, 26%)',
    land_plot: 'hsl(142, 60%, 45%)',
    vehicle: 'hsl(200, 80%, 45%)',
    machinery: 'hsl(38, 90%, 50%)',
    livestock: 'hsl(260, 60%, 55%)',
    other: 'hsl(215, 20%, 50%)'
  };

  let barContent = '';
  Object.entries(typeTotals).forEach(([type, value]) => {
    const heightPercent = (value / maxValue) * 100;
    const formattedValue = formatKZT(value);
    const color = colors[type] || 'var(--color-primary)';
    
    barContent += `
      <div class="chart-bar-container">
        <div class="chart-bar" style="height: ${heightPercent}%; background: ${color};" title="${labels[type] || type}: ${formattedValue}">
          <div class="chart-bar-tooltip">${formattedValue}</div>
        </div>
        <div class="chart-bar-label">${labels[type] || type}</div>
      </div>
    `;
  });

  return `
    <div class="chart-content">
      ${barContent}
    </div>
  `;
}

// 5. Loan Workflow Progress Timeline
export function drawLoanWorkflow(currentStatus) {
  const lang = getActiveLang();
  const steps = [
    { key: 'new', label: t('status_new', lang) },
    { key: 'under_review', label: t('under_review', lang) },
    { key: 'approved', label: t('approved', lang) },
    { key: 'disbursed', label: t('disbursed', lang) },
    { key: 'closed', label: t('closed', lang) }
  ];

  const currentIdx = steps.findIndex(s => s.key === currentStatus);
  const isRejected = currentStatus === 'rejected';

  let stepHtml = '';
  steps.forEach((step, idx) => {
    let statusClass = '';
    let nodeVal = idx + 1;

    if (isRejected && idx === 2) {
      statusClass = 'active';
      nodeVal = '✖';
      step.label = t('rejected', lang).toUpperCase();
    } else if (idx < currentIdx) {
      statusClass = 'completed';
      nodeVal = '✓';
    } else if (idx === currentIdx) {
      statusClass = 'active';
    }

    if (isRejected && idx > 2) {
      statusClass = '';
    }

    stepHtml += `
      <div class="workflow-step ${statusClass}">
        <div class="step-node" style="${isRejected && idx === 2 ? 'border-color: var(--color-danger); color: var(--color-danger); font-weight: bold;' : ''}">
          ${nodeVal}
        </div>
        <span class="step-label" style="${isRejected && idx === 2 ? 'color: var(--color-danger);' : ''}">${step.label}</span>
      </div>
    `;
  });

  return `
    <div class="timeline-workflow">
      ${stepHtml}
    </div>
  `;
}

// 6. Payment Schedule Table
export function drawPaymentScheduleTable(scheduleData) {
  const lang = getActiveLang();
  const rows = scheduleData.map(row => `
    <tr>
      <td style="text-align: left; font-weight:600;">${t('period', lang)} ${row.month}</td>
      <td>${formatKZT(row.payment)}</td>
      <td>${formatKZT(row.principal)}</td>
      <td>${formatKZT(row.interest)}</td>
      <td>${formatKZT(row.balance)}</td>
    </tr>
  `).join('');

  return `
    <div class="schedule-table-container">
      <table class="schedule-table">
        <thead>
          <tr>
            <th style="text-align: left;">${t('period', lang)}</th>
            <th>${t('monthly_payment', lang)}</th>
            <th>${t('principal_portion', lang)}</th>
            <th>${t('interest_portion', lang)}</th>
            <th>${t('rem_balance', lang)}</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
    </div>
  `;
}

// 7. Client Detail Page Card
export function drawClientDetails(client, clientLoans, clientCollaterals) {
  const lang = getActiveLang();
  const totalLiability = clientLoans
    .filter(l => l.status === 'disbursed')
    .reduce((sum, l) => sum + l.amount, 0);

  const totalCollateralVal = clientCollaterals
    .filter(c => c.status === 'active')
    .reduce((sum, c) => sum + c.pledgeValue, 0);

  const loansHtml = clientLoans.map(loan => `
    <tr class="clickable-row" data-loan-id="${loan.id}" style="cursor: pointer;">
      <td><strong>${loan.id}</strong></td>
      <td>${formatKZT(loan.amount)}</td>
      <td>${loan.interestRate}%</td>
      <td>${loan.termMonths} mo.</td>
      <td><span class="badge badge-${loan.status}">${t(loan.status, lang)}</span></td>
    </tr>
  `).join('');

  const collateralsHtml = clientCollaterals.map(col => `
    <tr class="clickable-row" data-col-id="${col.id}" style="cursor: pointer;">
      <td><strong>${col.id}</strong></td>
      <td>${t(col.type, lang).toUpperCase()}</td>
      <td style="max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${col.description}</td>
      <td>${formatKZT(col.marketValue)}</td>
      <td>${formatKZT(col.pledgeValue)}</td>
      <td><span class="badge badge-${col.status}">${t(col.status, lang)}</span></td>
    </tr>
  `).join('');

  return `
    <div class="split-view-container">
      <div class="card-details">
        <div class="card-title-bar">
          <h3>${t('dossier', lang)}</h3>
          <span class="badge badge-${client.type}">${t(client.type, lang)}</span>
        </div>
        <div class="details-grid">
          <div class="detail-item">
            <span class="detail-label">${t('th_name', lang)}</span>
            <span class="detail-val">${client.name}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">${t('th_iinbin', lang)}</span>
            <span class="detail-val"><code>${client.iinBin}</code></span>
          </div>
          <div class="detail-item">
            <span class="detail-label">${t('th_phone', lang)}</span>
            <span class="detail-val">${client.contactPhone}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">${t('th_email', lang)}</span>
            <span class="detail-val">${client.contactEmail}</span>
          </div>
          <div class="detail-item" style="grid-column: span 2;">
            <span class="detail-label">${t('lbl_client_address', lang)}</span>
            <span class="detail-val">${client.address}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">${t('lbl_client_rating', lang)}</span>
            <span class="detail-val"><span class="badge badge-rating-${client.financialRating}">${client.financialRating}</span></span>
          </div>
          <div class="detail-item">
            <span class="detail-label">${t('th_date', lang)}</span>
            <span class="detail-val">${formatDate(client.createdDate)}</span>
          </div>
        </div>
      </div>
      
      <div class="card-details">
        <h3>${t('credit_summary', lang)}</h3>
        <div class="details-grid">
          <div class="detail-item">
            <span class="detail-label">${t('active_liability', lang)}</span>
            <span class="detail-val-highlight">${formatKZT(totalLiability)}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">${t('pledged_collateral_title', lang)}</span>
            <span class="detail-val-highlight" style="color: var(--color-secondary);">${formatKZT(totalCollateralVal)}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">${t('total_app_count', lang)}</span>
            <span class="detail-val">${clientLoans.length}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">${t('total_col_count', lang)}</span>
            <span class="detail-val">${clientCollaterals.length}</span>
          </div>
        </div>
      </div>
    </div>
    
    <div class="table-panel" style="margin-top: 24px;">
      <div class="table-filter-bar">
        <h3>${t('loan_history', lang)}</h3>
      </div>
      <div class="data-table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th data-i18n="th_loan_id">${t('th_loan_id', lang)}</th>
              <th data-i18n="th_amount">${t('th_amount', lang)}</th>
              <th data-i18n="th_rate">${t('th_rate', lang)}</th>
              <th data-i18n="th_term">${t('th_term', lang)}</th>
              <th data-i18n="th_status">${t('th_status', lang)}</th>
            </tr>
          </thead>
          <tbody>
            ${loansHtml || `<tr><td colspan="5" class="empty-state">${t('no_loans_client', lang)}</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>
    
    <div class="table-panel" style="margin-top: 24px;">
      <div class="table-filter-bar">
        <h3>${t('pledged_records', lang)}</h3>
      </div>
      <div class="data-table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th data-i18n="th_pledge_id">${t('th_pledge_id', lang)}</th>
              <th data-i18n="th_type">${t('th_type', lang)}</th>
              <th data-i18n="th_desc">${t('th_desc', lang)}</th>
              <th data-i18n="th_market_val">${t('th_market_val', lang)}</th>
              <th data-i18n="th_pledge_val">${t('th_pledge_val', lang)}</th>
              <th data-i18n="th_pledge_status">${t('th_pledge_status', lang)}</th>
            </tr>
          </thead>
          <tbody>
            ${collateralsHtml || `<tr><td colspan="6" class="empty-state">${t('no_cols_client', lang)}</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// 8. Loan Detail Page Card
export function drawLoanDetails(loan, client, loanCollaterals, paymentSchedule = null) {
  const lang = getActiveLang();
  const collateralsHtml = loanCollaterals.map(col => `
    <tr class="clickable-row" data-col-id="${col.id}" style="cursor: pointer;">
      <td><strong>${col.id}</strong></td>
      <td>${t(col.type, lang).toUpperCase()}</td>
      <td>${col.description}</td>
      <td>${formatKZT(col.marketValue)}</td>
      <td>${formatKZT(col.pledgeValue)}</td>
      <td><span class="badge badge-${col.status}">${t(col.status, lang)}</span></td>
    </tr>
  `).join('');

  const totalCollateralVal = loanCollaterals
    .filter(c => c.status === 'active')
    .reduce((sum, c) => sum + c.pledgeValue, 0);

  const coverageRatio = loan.amount > 0 ? (totalCollateralVal / loan.amount) * 100 : 0;
  
  const documentsHtml = (loan.documents || []).map(doc => `
    <div class="document-item">
      <div class="doc-info">
        <span class="doc-name">${doc.name}</span>
        <span class="doc-meta">Uploaded: ${formatDate(doc.uploadDate)}</span>
      </div>
      <button class="btn btn-secondary btn-icon-only view-doc-btn" data-doc-id="${doc.id}" title="View document content">
        📄
      </button>
    </div>
  `).join('');

  return `
    ${drawLoanWorkflow(loan.status)}

    <div class="split-view-container" style="margin-top: 24px;">
      <div class="card-details">
        <div class="card-title-bar">
          <h3>${t('loan_specs', lang)}: ${loan.id}</h3>
          <span class="badge badge-${loan.status}">${t(loan.status, lang)}</span>
        </div>
        <div class="details-grid">
          <div class="detail-item">
            <span class="detail-label">${t('borrower_client', lang)}</span>
            <span class="detail-val"><a href="#client/${client.id}" style="color: var(--color-primary); text-decoration: none; font-weight: 700;">${client.name}</a></span>
          </div>
          <div class="detail-item">
            <span class="detail-label">${t('th_iinbin', lang)}</span>
            <span class="detail-val"><code>${client.iinBin}</code></span>
          </div>
          <div class="detail-item">
            <span class="detail-label">${t('credit_sum', lang)}</span>
            <span class="detail-val-highlight">${formatKZT(loan.amount)}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">${t('interest_rate_lbl', lang)}</span>
            <span class="detail-val">${loan.interestRate}% P.A.</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">${t('credit_term_lbl', lang)}</span>
            <span class="detail-val">${loan.termMonths} ${t('th_term', lang)}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">${t('repayment_type_lbl', lang)}</span>
            <span class="detail-val" style="text-transform: capitalize;">${t(loan.repaymentType === 'annuity' ? 'opt_annuity' : 'opt_equal_principal', lang)}</span>
          </div>
          <div class="detail-item" style="grid-column: span 2;">
            <span class="detail-label">${t('intended_purpose', lang)}</span>
            <span class="detail-val">${loan.purpose}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">${t('request_date_lbl', lang)}</span>
            <span class="detail-val">${formatDate(loan.requestDate)}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">${t('disbursed_date_lbl', lang)}</span>
            <span class="detail-val">${formatDate(loan.disbursementDate)}</span>
          </div>
        </div>
      </div>
      
      <div class="card-details">
        <h3>${t('risk_security', lang)}</h3>
        <div class="details-grid">
          <div class="detail-item">
            <span class="detail-label">${t('security_valuation', lang)}</span>
            <span class="detail-val-highlight" style="color: var(--color-secondary);">${formatKZT(totalCollateralVal)}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">${t('security_coverage', lang)}</span>
            <span class="detail-val-highlight" style="color: ${coverageRatio >= 100 ? 'var(--color-success)' : 'var(--color-danger)'};">
              ${coverageRatio.toFixed(1)}%
            </span>
          </div>
          <div class="detail-item" style="grid-column: span 2;">
            <div style="width: 100%; height: 8px; background-color: var(--color-bg-app); border-radius: 4px; overflow: hidden; margin-top: 8px; border: 1px solid var(--color-border);">
              <div style="height: 100%; width: ${Math.min(coverageRatio, 100)}%; background-color: ${coverageRatio >= 100 ? 'var(--color-success)' : 'var(--color-warning)'}; transition: width 0.3s;"></div>
            </div>
            <span style="font-size: 11px; color: var(--color-text-muted); margin-top: 4px; display: inline-block;">
              ${t('sec_warning', lang)}
            </span>
          </div>
        </div>
        
        <div style="border-top: 1px solid var(--color-border); padding-top: 16px; margin-top: 8px;">
          <h4 style="font-size: 13px; font-weight:600; margin-bottom: 12px;">${t('attached_docs', lang)}</h4>
          <div class="documents-container">
            ${documentsHtml || `<p class="empty-state" style="padding: 16px 0; font-size:12px;">No documents attached.</p>`}
          </div>
          
          <div style="margin-top: 16px; display: flex; gap: 8px;">
            <input type="file" id="loan-doc-file" style="display: none;" />
            <button class="btn btn-secondary" id="trigger-upload-btn" style="flex-grow: 1; padding: 8px 12px; font-size: 12px;">
              ${t('upload_doc', lang)}
            </button>
            <button class="btn btn-primary" id="generate-agreement-btn" style="flex-grow: 1; padding: 8px 12px; font-size: 12px;" ${loan.status === 'new' || loan.status === 'rejected' ? 'disabled' : ''}>
              ${t('gen_contract', lang)}
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="table-panel" style="margin-top: 24px;">
      <div class="table-filter-bar">
        <h3>${t('securing_pledges', lang)}</h3>
        <button class="btn btn-secondary" id="bind-collateral-btn">${t('bind_existing', lang)}</button>
      </div>
      <div class="data-table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th data-i18n="th_pledge_id">${t('th_pledge_id', lang)}</th>
              <th data-i18n="th_type">${t('th_type', lang)}</th>
              <th data-i18n="th_desc">${t('th_desc', lang)}</th>
              <th data-i18n="th_market_val">${t('th_market_val', lang)}</th>
              <th data-i18n="th_pledge_val">${t('th_pledge_val', lang)}</th>
              <th data-i18n="th_pledge_status">${t('th_pledge_status', lang)}</th>
            </tr>
          </thead>
          <tbody>
            ${collateralsHtml || `<tr><td colspan="6" class="empty-state">${t('no_cols_loan', lang)}</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>

    ${paymentSchedule ? `
      <div class="card-details" style="margin-top: 24px;">
        <div class="card-title-bar">
          <h3>${t('calc_repay_schedule', lang)}</h3>
          <span style="font-size:12px; color:var(--color-text-muted)">
            ${t('total_repayment_lbl', lang)}: <strong>${formatKZT(paymentSchedule.totalRepayment)}</strong> (${t('interest_lbl', lang)}: ${formatKZT(paymentSchedule.totalInterest)})
          </span>
        </div>
        ${drawPaymentScheduleTable(paymentSchedule.schedule)}
      </div>
    ` : ''}
  `;
}

// 9. Document Mock Print Template Generator
export function generateContractTemplate(loan, client, collaterals) {
  const lang = getActiveLang();
  const totalCollateralVal = collaterals.reduce((sum, c) => sum + c.pledgeValue, 0);
  
  const collateralRows = collaterals.map((col, idx) => `
    <tr>
      <td style="border: 1px solid black; padding: 6px;">${idx + 1}</td>
      <td style="border: 1px solid black; padding: 6px;">${t(col.type, lang).toUpperCase()} - ${col.description}</td>
      <td style="border: 1px solid black; padding: 6px;">${col.cadastralNumber}</td>
      <td style="border: 1px solid black; padding: 6px; text-align: right;">${formatKZT(col.marketValue)}</td>
      <td style="border: 1px solid black; padding: 6px; text-align: right;">${formatKZT(col.pledgeValue)}</td>
    </tr>
  `).join('');

  const titles = {
    en: {
      org: "CREDIT PARTNERSHIP 'SYRDARIYA-1' KS LLP",
      title: "LOAN AGREEMENT NO. " + loan.id + " / PA",
      place: "Kyzylorda city, Republic of Kazakhstan",
      p1: "Credit Partnership 'Syrdariya-1' KS LLP, hereinafter referred to as the 'Lender', in the person of the Director General, acting on the basis of the Charter on the one part, and:",
      p2: "hereinafter referred to as the 'Borrower', on the other part, have concluded this agreement as follows:",
      h1: "1. SUBJECT OF THE AGREEMENT",
      p11: "1.1. The Lender grants the Borrower a credit facility in the amount of <strong>" + formatKZT(loan.amount) + "</strong> at an interest rate of <strong>" + loan.interestRate + "% per annum</strong> for a duration of <strong>" + loan.termMonths + " months</strong>.",
      p12: "1.2. The credit is provided for target use: <em>\"" + loan.purpose + "\"</em>.",
      p13: "1.3. The repayment method is specified as: <strong>" + t(loan.repaymentType === 'annuity' ? 'opt_annuity' : 'opt_equal_principal', lang).toUpperCase() + "</strong> installments according to the attached schedule.",
      h2: "2. COLLATERAL SECURITY",
      p21: "2.1. To secure full and timely fulfillment of obligations, the Borrower pledges the following property records registered under the system:",
      p22: "2.2. The total discount pledge security valuation amounts to <strong>" + formatKZT(totalCollateralVal) + "</strong>.",
      h3: "3. SIGNATURES OF THE PARTIES",
      lender: "LENDER:",
      borrower: "BORROWER:",
      director: "Director: ___________________ / A. Nazarov",
      representative: "Representative: ___________________"
    },
    ru: {
      org: "КРЕДИТНОЕ ТОВАРИЩЕСТВО «СЫРДАРЬЯ-1» ТОО",
      title: "ДОГОВОР ЗАЙМА № " + loan.id + " / PA",
      place: "город Кызылорда, Республика Казахстан",
      p1: "Кредитное товарищество «Сырдарья-1» ТОО, именуемое в дальнейшем «Кредитор», в лице Генерального директора, действующего на основании Устава, с одной стороны, и:",
      p2: "именуемый в дальнейшем «Заемщик», с другой стороны, заключили настоящий Договор о нижеследующем:",
      h1: "1. ПРЕДМЕТ ДОГОВОРА",
      p11: "1.1. Кредитор предоставляет Заемщику кредит в размере <strong>" + formatKZT(loan.amount) + "</strong> по ставке <strong>" + loan.interestRate + "% годовых</strong> сроком на <strong>" + loan.termMonths + " месяцев</strong>.",
      p12: "1.2. Кредит предоставляется на целевое использование: <em>\"" + loan.purpose + "\"</em>.",
      p13: "1.3. Метод погашения установлен как: <strong>" + t(loan.repaymentType === 'annuity' ? 'opt_annuity' : 'opt_equal_principal', lang).toUpperCase() + "</strong> в соответствии с приложенным графиком.",
      h2: "2. ЗАЛОГОВОЕ ОБЕСПЕЧЕНИЕ",
      p21: "2.1. В целях обеспечения полного и своевременного исполнения обязательств Заемщик передает в залог следующее имущество, зарегистрированное в системе:",
      p22: "2.2. Общая залоговая стоимость обеспечения с учетом дисконта составляет <strong>" + formatKZT(totalCollateralVal) + "</strong>.",
      h3: "3. ПОДПИСИ СТОРОН",
      lender: "КРЕДИТОР:",
      borrower: "ЗАЕМЩИК:",
      director: "Директор: ___________________ / А. Назаров",
      representative: "Представитель: ___________________"
    },
    kk: {
      org: "«СЫРДАРЫЯ-1» КРЕДИТТІК СЕРІКТЕСТІГІ ЖШС",
      title: "ҚАРЫЗ ШАРТЫ № " + loan.id + " / PA",
      place: "Қызылорда қаласы, Қазақстан Республикасы",
      p1: "«Сырдария-1» Кредиттік серіктестігі ЖШС, бұдан әрі «Несие беруші» деп аталады, Жарғы негізінде әрекет ететін Бас директордың тұлғасында бір тараптан, және:",
      p2: "бұдан әрі «Қарыз алушы» деп аталады, екінші тараптан, төмендегілер туралы осы Шартты жасасты:",
      h1: "1. ШАРТТЫҢ ТАҚЫРЫБЫ",
      p11: "1.1. Несие беруші Қарыз алушыға <strong>" + formatKZT(loan.amount) + "</strong> көлемінде, жылдық <strong>" + loan.interestRate + "% пайыздық мөлшерлемемен</strong>, <strong>" + loan.termMonths + " ай</strong> мерзімге несие береді.",
      p12: "1.2. Несие келесі мақсатты пайдалануға беріледі: <em>\"" + loan.purpose + "\"</em>.",
      p13: "1.3. Өтеу әдісі келесідей белгіленеді: қоса берілген кестеге сәйкес <strong>" + t(loan.repaymentType === 'annuity' ? 'opt_annuity' : 'opt_equal_principal', lang).toUpperCase() + "</strong> төлемдері.",
      h2: "2. КЕПІЛДІК ҚАМТАМАСЫЗ ЕТУ",
      p21: "2.1. Міндеттемелердің толық және уақтылы орындалуын қамтамасыз ету мақсатында Қарыз алушы жүйеде тіркелген келесі мүлікті кепілге береді:",
      p22: "2.2. Дисконтты ескере отырып, қамтамасыз етудің жалпы кепілдік құны <strong>" + formatKZT(totalCollateralVal) + "</strong> құрайды.",
      h3: "3. ТАРАПТАРДЫҢ ҚОЛДАРЫ",
      lender: "НЕСИЕ БЕРУШІ:",
      borrower: "ҚАРЫЗ АЛУШЫ:",
      director: "Директор: ___________________ / А. Назаров",
      representative: "Өкілі: ___________________"
    }
  };

  const currentText = titles[lang] || titles['en'];

  return `
    <div class="print-layout">
      <div class="print-header">
        <h2>${currentText.org}</h2>
        <h3>${currentText.title}</h3>
        <p>${currentText.place} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Date: ${formatDate(loan.disbursementDate || loan.requestDate)}</p>
      </div>
      
      <div class="print-body">
        <p>${currentText.p1}</p>
        <p><strong>${client.name}</strong>, BIN/IIN: <code>${client.iinBin}</code>, ${currentText.p2}</p>
        
        <h4>${currentText.h1}</h4>
        <p>${currentText.p11}</p>
        <p>${currentText.p12}</p>
        <p>${currentText.p13}</p>
        
        <h4>${currentText.h2}</h4>
        <p>${currentText.p21}</p>
        
        <table style="width: 100%; border-collapse: collapse; margin: 15px 0; font-size: 11px;">
          <thead>
            <tr style="background-color: #f0f0f0;">
              <th style="border: 1px solid black; padding: 6px;">#</th>
              <th style="border: 1px solid black; padding: 6px; text-align: left;">${t('th_desc', lang)}</th>
              <th style="border: 1px solid black; padding: 6px; text-align: left;">${t('th_reg_no', lang)}</th>
              <th style="border: 1px solid black; padding: 6px; text-align: right;">${t('th_market_val', lang)}</th>
              <th style="border: 1px solid black; padding: 6px; text-align: right;">${t('th_pledge_val', lang)}</th>
            </tr>
          </thead>
          <tbody>
            ${collateralRows || `<tr><td colspan="5" style="border: 1px solid black; padding: 12px; text-align: center;">No registered collateral security linked. WARNING: Unsecured credit.</td></tr>`}
          </tbody>
        </table>
        
        <p>${currentText.p22}</p>
        
        <h4>${currentText.h3}</h4>
        <table style="width: 100%; margin-top: 40px; font-size: 13px;">
          <tr>
            <td style="width: 50%; border: none;">
              <strong>${currentText.lender}</strong><br/>
              "Syrdariya-1" KS LLP<br/>
              ${currentText.director}<br/>
              L.S.
            </td>
            <td style="width: 50%; border: none;">
              <strong>${currentText.borrower}</strong><br/>
              ${client.name}<br/>
              ${currentText.representative}<br/>
              L.S.
            </td>
          </tr>
        </table>
      </div>
    </div>
  `;
}
