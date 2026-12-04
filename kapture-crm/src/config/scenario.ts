// Scenario configuration. Swap the vertical, lead, people or thresholds here only.
// Every person and company below is fictional.

export const scenario = {
  name: 'Working-capital loan · Menon Agro Traders',
  vertical: 'BFSI lending (working-capital loan to a small business)',
  verticalNote:
    'Assumption: lending is one of Kapture CX’s strongest public verticals. Everything is config-driven, so the vertical can be swapped.',
  thesis:
    'A CRM tells you what happened. This one tells you what to do next and what waiting costs, and every module reads the same lead record.',
  honestyChip: 'Simulated prototype. No live AI, no backend. All numbers are illustrative.',
  locale: 'en-IN',
  currency: 'INR',

  lead: {
    id: 'L-2041',
    company: 'Menon Agro Traders',
    city: 'Coimbatore',
    contact: 'Ravi Menon',
    contactRole: 'Proprietor',
    phone: '+91 98•• •• 4417',
    email: 'ravi@menonagro.example',
    loanAsk: 1500000,
    product: 'Working-capital loan',
    source: 'Web form · “Business loans” landing page',
  },

  people: {
    rep: { name: 'Priya Nair', role: 'Sales Rep' },
    manager: { name: 'Arjun Rao', role: 'Sales Manager' },
    regionalHead: { name: 'Meera Iyer', role: 'Regional Sales Head' },
    onboarding: { name: 'Kiran Das', role: 'Onboarding Owner' },
  },

  concession: {
    label: 'Pricing concession',
    appliesTo: 'quoted fee/rate package (not the principal)',
    requestedPct: 12,
    counterPct: 8,
    condition: 'Condition: 12-month auto-debit mandate set up before disbursal.',
  },
} as const;

export const inr = new Intl.NumberFormat(scenario.locale, {
  style: 'currency',
  currency: scenario.currency,
  maximumFractionDigits: 0,
});

export const num = new Intl.NumberFormat(scenario.locale, { maximumFractionDigits: 1 });

export const formatINR = (v: number) => inr.format(Math.round(v));
