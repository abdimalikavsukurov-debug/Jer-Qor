// Mock Data for "Syrdariya-1" KS LLP
// Contains realistic clients, loans, collaterals, and system audit logs.

export const MOCK_CLIENTS = [
  {
    id: "c-101",
    name: "LLP 'Kaskasu Agro'",
    iinBin: "150640023456",
    type: "legal_entity",
    contactPhone: "+7 (701) 555-1234",
    contactEmail: "info@kaskasu-agro.kz",
    address: "Kazakhstan, Kyzylorda Region, Syrdariya District, Terenozek v., Abay str., 14",
    createdDate: "2025-03-12T10:00:00Z",
    financialRating: "A"
  },
  {
    id: "c-102",
    name: "IP 'Zhasulan'",
    iinBin: "850412350789",
    type: "individual",
    contactPhone: "+7 (777) 222-9876",
    contactEmail: "zhasulan.e@mail.ru",
    address: "Kazakhstan, Kyzylorda, Astrakhan str., 45B",
    createdDate: "2025-06-20T14:30:00Z",
    financialRating: "B"
  },
  {
    id: "c-103",
    name: "LLP 'Syrdariya-Agro-2020'",
    iinBin: "200840019283",
    type: "legal_entity",
    contactPhone: "+7 (702) 888-4455",
    contactEmail: "syrdariya.agro2020@gmail.com",
    address: "Kazakhstan, Kyzylorda Region, Zhalagash District, Shamenov v., Auezov str., 8",
    createdDate: "2025-11-05T09:15:00Z",
    financialRating: "A"
  },
  {
    id: "c-104",
    name: "IP 'Nurlan Askarovich'",
    iinBin: "720815300456",
    type: "individual",
    contactPhone: "+7 (707) 345-6789",
    contactEmail: "nurlan.k@gmail.com",
    address: "Kazakhstan, Kyzylorda, Gani Muratbayev str., 112, apt. 5",
    createdDate: "2026-02-18T16:45:00Z",
    financialRating: "C"
  },
  {
    id: "c-105",
    name: "IP 'Tursynbekov K.'",
    iinBin: "910902301844",
    type: "individual",
    contactPhone: "+7 (747) 111-2233",
    contactEmail: "k.tursynbekov@agro.kz",
    address: "Kazakhstan, Kyzylorda Region, Syrdariya District, Shogan v., 30 years of Victory str., 2",
    createdDate: "2026-05-10T11:20:00Z",
    financialRating: "B"
  }
];

export const MOCK_LOANS = [
  {
    id: "SD-2026-0001",
    clientId: "c-101",
    amount: 45000000, // 45M KZT
    termMonths: 12,
    interestRate: 6.0, // subsidized agricultural loan
    repaymentType: "equal_principal",
    purpose: "Purchase of certified rice seed material and diesel fuel for sowing",
    status: "disbursed",
    requestDate: "2026-03-01T09:00:00Z",
    disbursementDate: "2026-03-15T14:00:00Z",
    documents: [
      { id: "doc-101a", name: "Credit_Committee_Resolution_No14.pdf", type: "committee_resolution", uploadDate: "2026-03-10T15:30:00Z" },
      { id: "doc-101b", name: "Loan_Agreement_SD_0001_signed.pdf", type: "loan_agreement", uploadDate: "2026-03-14T11:00:00Z" },
      { id: "doc-101c", name: "Pledge_Agreement_PA_0001_registered.pdf", type: "pledge_agreement", uploadDate: "2026-03-14T11:15:00Z" }
    ]
  },
  {
    id: "SD-2026-0002",
    clientId: "c-102",
    amount: 18000000, // 18M KZT
    termMonths: 36,
    interestRate: 8.0,
    repaymentType: "annuity",
    purpose: "Purchase of a new Belarus MTZ-82.1 tractor with attachments",
    status: "approved",
    requestDate: "2026-04-10T11:30:00Z",
    disbursementDate: null,
    documents: [
      { id: "doc-102a", name: "Tractor_Commercial_Offer.pdf", type: "invoice", uploadDate: "2026-04-10T11:35:00Z" },
      { id: "doc-102b", name: "Valuation_Report_MTZ82.pdf", type: "valuation_report", uploadDate: "2026-04-14T16:20:00Z" }
    ]
  },
  {
    id: "SD-2026-0003",
    clientId: "c-103",
    amount: 120000000, // 120M KZT
    termMonths: 18,
    interestRate: 6.0,
    repaymentType: "equal_principal",
    purpose: "Working capital replenishment for harvesting campaign and grain storage facilities",
    status: "under_review",
    requestDate: "2026-05-20T10:00:00Z",
    disbursementDate: null,
    documents: [
      { id: "doc-103a", name: "Audit_Financial_Report_2025.pdf", type: "financials", uploadDate: "2026-05-20T10:05:00Z" },
      { id: "doc-103b", name: "Valuation_Commercial_Property_Kyzylorda.pdf", type: "valuation_report", uploadDate: "2026-05-22T09:40:00Z" }
    ]
  },
  {
    id: "SD-2026-0004",
    clientId: "c-104",
    amount: 85000000, // 85M KZT
    termMonths: 24,
    interestRate: 7.5,
    repaymentType: "annuity",
    purpose: "Modernization of drip irrigation system for vegetable farm",
    status: "new",
    requestDate: "2026-06-02T15:00:00Z",
    disbursementDate: null,
    documents: [
      { id: "doc-104a", name: "Drip_Irrigation_Project_Plan.pdf", type: "project_plan", uploadDate: "2026-06-02T15:10:00Z" }
    ]
  }
];

export const MOCK_COLLATERALS = [
  {
    id: "COL-0001",
    loanId: "SD-2026-0001",
    clientId: "c-101",
    type: "land_plot",
    description: "Agricultural land plot, 150 hectares, target use: crop cultivation (rice fields)",
    cadastralNumber: "19-305-012-045",
    marketValue: 60000000, // 60M KZT
    pledgeValue: 42000000,  // 42M KZT (LTV 70%)
    ltvRatio: 70,
    evaluationDate: "2026-02-25",
    status: "active"
  },
  {
    id: "COL-0002",
    loanId: "SD-2026-0002",
    clientId: "c-102",
    type: "machinery",
    description: "Tractor Belarus MTZ-82.1, 2025 release, Serial: MTZ82X1002345, Engine: D-243",
    cadastralNumber: "REG-MTZ-82-2025",
    marketValue: 12000000,
    pledgeValue: 7200000,  // LTV 60%
    ltvRatio: 60,
    evaluationDate: "2026-04-14",
    status: "active"
  },
  {
    id: "COL-0003",
    loanId: "SD-2026-0003",
    clientId: "c-103",
    type: "real_estate",
    description: "Grain warehouse and production facility, total area 2,400 sq.m.",
    cadastralNumber: "19-298-003-882",
    marketValue: 160000000,
    pledgeValue: 112000000, // LTV 70%
    ltvRatio: 70,
    evaluationDate: "2026-05-21",
    status: "active"
  },
  {
    id: "COL-0004",
    loanId: "SD-2026-0003",
    clientId: "c-103",
    type: "machinery",
    description: "Grain harvesting combine harvester 'Vector 410', 2021 release, Serial: VEC41009876",
    cadastralNumber: "REG-VEC-410-2021",
    marketValue: 35000000,
    pledgeValue: 21000000, // LTV 60%
    ltvRatio: 60,
    evaluationDate: "2026-05-22",
    status: "active"
  }
];

export const MOCK_LOGS = [
  { timestamp: "2026-06-07T10:15:30Z", username: "sys_admin", action: "Database initialized with base agricultural records" },
  { timestamp: "2026-06-07T11:20:12Z", username: "user_a.nazarov", action: "Approved loan application SD-2026-0002" },
  { timestamp: "2026-06-07T14:45:00Z", username: "user_a.nazarov", action: "Uploaded file Audit_Financial_Report_2025.pdf for c-103" },
  { timestamp: "2026-06-07T16:02:11Z", username: "user_s.alibekova", action: "Created loan application SD-2026-0004 for IP 'Nurlan Askarovich'" }
];
