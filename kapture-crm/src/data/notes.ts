export const FIVE_WHYS = [
  'Reps don’t act on CRM data because it shows state, not a next move.',
  'It shows state because the record is typed in; nobody infers value, risk or cost of delay from it.',
  'Those answers live in other tools (approvals, commission, support).',
  'Those tools were bought separately, so there is no shared record and no shared decision layer.',
  'Root cause: no decision layer on top of one shared record. That is what the prototype demonstrates.',
];

export const AI_VS_RULE: { action: string; cls: string; why: string; ifWrong: string }[] = [
  { action: 'Capture validation', cls: 'Deterministic', why: 'Schema rules are exact', ifWrong: 'Bad data everywhere' },
  { action: 'Duplicate detection', cls: 'Deterministic', why: 'Fixed fuzzy thresholds, auditable', ifWrong: 'Double outreach' },
  { action: 'Consent / DPDP check', cls: 'Deterministic, human-owned policy', why: 'Compliance cannot be probabilistic', ifWrong: 'Legal exposure' },
  { action: 'Enrichment', cls: 'AI + validation', why: 'Messy sources, pattern work', ifWrong: 'Wrong profile (confidence + source on every field)' },
  { action: 'Eligibility criteria', cls: 'Deterministic', why: 'It is lender policy', ifWrong: 'Mis-qualification' },
  { action: 'Qualification summary', cls: 'AI, human on low confidence', why: 'Judgment signals', ifWrong: 'Wasted rep time' },
  { action: 'Routing', cls: 'Deterministic', why: 'Fairness and capacity must be consistent', ifWrong: 'Disputes' },
  { action: 'Outreach drafting', cls: 'AI + HITL (dial)', why: 'Language work', ifWrong: 'Brand/regulatory misstep' },
  { action: 'Send gating (window, template, quiet hours)', cls: 'Deterministic', why: 'Channel rules are hard limits', ifWrong: 'Blocked channel or complaint' },
  { action: 'Reply intent', cls: 'AI, human on low confidence', why: 'Pattern work', ifWrong: 'Missed or mishandled lead' },
  { action: 'Commitment extraction', cls: 'AI + human confirm', why: 'Promises are binding', ifWrong: 'Broken promise at onboarding' },
  { action: 'Pricing and proposal numbers', cls: 'Deterministic from rate card', why: 'AI never invents a price', ifWrong: 'Money loss' },
  { action: 'Concession approval', cls: 'Human-only', why: 'Money and authority', ifWrong: 'Margin leak' },
  { action: 'Commission calculation', cls: 'Deterministic; AI explains; human approves', why: 'Disputes are costly and need an audit trail', ifWrong: 'Payout error, trust loss' },
  { action: 'Handoff packet', cls: 'AI compiles, rule validates, human accepts', why: 'Context transfer plus accountability', ifWrong: 'Customer repeats themselves' },
];

export const EVIDENCE_PROVENANCE =
  'This page is desk research assembled with AI assistance. I spot-checked every figure below against its source. No customer or Kapture interviews have been done yet.';

export const EVIDENCE: { claim: string; source: string; url: string; status: string; usedFor: string }[] = [
  {
    claim: 'Sales reps spend about 40% of their time selling and 60% on non-selling work.',
    source: 'Salesforce State of Sales, 7th edition (2026), 4,050 sales professionals, global.',
    url: 'https://www.salesforce.com/en-us/wp-content/uploads/sites/4/documents/reports/sales/salesforce-state-of-sales-report-2026.pdf',
    status: 'Verified',
    usedFor: 'Justifies the agent layer',
  },
  {
    claim: '47% of revenue organisations take 3+ days to approve a pricing exception (51% of sales leaders vs 42% of RevOps).',
    source: 'Everstage 2026 research, 195 VP+ revenue leaders, North America, SaaS, fielded by Emporia Research.',
    url: 'https://www.everstage.com/resources/revenue-execution',
    status: 'Verified · vendor-sponsored, self-reported, North American',
    usedFor: 'Justifies the exception/approval path',
  },
  {
    claim: '69% of leaders vs 46% of practitioners say onboarding is documented and followed consistently.',
    source: 'Thinkific State of Customer Onboarding 2026, 699 CS and onboarding professionals (via Centiment).',
    url: 'https://www.thinkific.com/report-state-of-customer-onboarding-2026/',
    status: 'Verified · vendor-sponsored',
    usedFor: 'Justifies the handoff step',
  },
];

export const NOT_CONFIRMED = [
  'India-specific Salesforce percentages',
  'Thinkific’s 54% repetitive-work and 48% early-churn figures',
  'Deloitte, Richardson and SPOTIO figures',
  '“54% of Indian sellers use AI for prospecting” (appears to be a relabelled global figure)',
];

export const ASSUMPTIONS: { item: string; validate: string }[] = [
  { item: 'BFSI lending as the anchor vertical', validate: 'Confirm with Kapture which vertical has the most sales-CRM pull' },
  { item: 'Stage probabilities (5% → 100%)', validate: 'Replace with last two quarters of stage-to-win conversion' },
  { item: 'Idle decay of 3% per day', validate: 'Fit from time-in-stage vs win rate on historical deals' },
  { item: 'Revenue yield of 4% of principal', validate: 'Lender’s product P&L per loan' },
  { item: 'Approval thresholds (5% / 10% / above)', validate: 'Lender’s delegation-of-authority matrix' },
  { item: 'All dashboard and autonomy metrics', validate: 'Baseline measurement before any claim of improvement' },
];

export const HYPOTHESES = [
  'Reps want next-best-action more than more fields.',
  'Managers will trust an AI forecast only if it is shown alongside the human commit.',
  'Lenders will accept bounded autonomy on outreach but never on pricing.',
];

export const NEXT_STEPS = [
  '10–15 sales manager interviews and 8–10 rep interviews in lenders/NBFCs (how do you decide what to do next today? where do deals stall? what do you never let software do?).',
  'One pricing-approval data request: time-to-approve distribution over the last quarter.',
  'Clickable-prototype test with 5 reps: can they find the next action in under 10 seconds?',
  'Measure baselines before claiming any improvement: time to first response, human touches per lead, approval turnaround, handoff rework.',
  'Check Kapture’s actual AgentOS product and adjust the handoff story to fit it.',
];
