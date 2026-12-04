import type { ActionId, Actor, HitlTrigger, Level, StageId } from '../sim/types';

// ---------- Lifecycle ----------
export const STAGES: { id: StageId; label: string; short: string }[] = [
  { id: 'capture', label: 'Capture', short: 'Capture' },
  { id: 'qualify', label: 'Qualify', short: 'Qualify' },
  { id: 'route', label: 'Route', short: 'Route' },
  { id: 'engage', label: 'Engage', short: 'Engage' },
  { id: 'propose', label: 'Propose', short: 'Propose' },
  { id: 'negotiate', label: 'Negotiate & Close', short: 'Close' },
  { id: 'handoff', label: 'Onboarding handoff', short: 'Handoff' },
];

// ---------- Cost of waiting (transparent rule, not AI) ----------
// ASSUMPTIONS. Replace with your own conversion data.
export const STAGE_PROBABILITY: Record<StageId, number> = {
  capture: 0.05,
  qualify: 0.15,
  route: 0.2,
  engage: 0.3,
  propose: 0.45,
  negotiate: 0.65,
  handoff: 1,
};
export const REVENUE_YIELD_PCT = 0.04; // ASSUMPTION: 4% of principal is revenue potential
export const IDLE_DECAY_PER_DAY = 0.03; // ASSUMPTION: 3% of expected value lost per idle day
export const COST_TOOLTIP =
  'Rule-based: value × stage probability × idle decay. Probabilities are assumptions; replace with your own conversion data.';

// ---------- Approval authority matrix (pricing concession) ----------
export const AUTHORITY_MATRIX = [
  { role: 'Sales Rep', person: 'Priya Nair', maxPct: 5, slaHours: 0 },
  { role: 'Sales Head', person: 'Arjun Rao', maxPct: 10, slaHours: 4 },
  { role: 'Regional Head', person: 'Meera Iyer', maxPct: Infinity, slaHours: 8 },
] as const;

// ---------- Actors ----------
export const ACTOR_META: Record<Actor, { label: string; fg: string; bg: string; border: string }> = {
  agent: { label: 'Agent', fg: '#6D28D9', bg: '#EDE9FE', border: '#DDD6FE' },
  rule: { label: 'Rule', fg: '#1D4ED8', bg: '#DBEAFE', border: '#BFDBFE' },
  human: { label: 'Human', fg: '#B45309', bg: '#FEF3C7', border: '#FDE68A' },
  system: { label: 'System', fg: '#4B5563', bg: '#F3F4F6', border: '#E5E7EB' },
};

// ---------- HITL taxonomy ----------
export const HITL_META: Record<HitlTrigger, { label: string; explain: string }> = {
  low_confidence: { label: 'Low confidence', explain: 'Agent confidence is below the threshold for this action.' },
  external_side_effect: { label: 'External side effect', explain: 'The action reaches the customer and cannot be unsent.' },
  authority_exceeded: { label: 'Authority exceeded', explain: 'The request is above the actor’s approval limit.' },
  money_or_compliance: { label: 'Money or compliance', explain: 'Money and compliance decisions are human-only.' },
  handoff_acceptance: { label: 'Handoff acceptance', explain: 'Accountability moves to a named person.' },
};
export const LOW_CONFIDENCE_THRESHOLD = 0.7;

// ---------- Autonomy ----------
export const LEVEL_LABELS: Record<Level, string> = {
  0: 'Suggest',
  1: 'Draft & confirm',
  2: 'Bounded autonomy',
};
export const LEVEL_EXPLAIN: Record<Level, string> = {
  0: 'Agent suggests; a human does the work.',
  1: 'Agent drafts; a human confirms before it takes effect.',
  2: 'Agent acts inside hard limits; humans review samples and exceptions.',
};

export interface ActionMeta {
  id: ActionId;
  label: string;
  stage: StageId;
  defaultLevel: Level;
  /** How often the action happens per lead (simulated). */
  perLead: number;
  locked?: boolean;
  lockReason?: string;
}

export const ACTIONS: ActionMeta[] = [
  { id: 'enrich', label: 'Enrich business profile', stage: 'qualify', defaultLevel: 2, perLead: 1 },
  { id: 'qualify_summary', label: 'Write qualification summary', stage: 'qualify', defaultLevel: 2, perLead: 1 },
  { id: 'draft_outreach', label: 'Draft outreach message', stage: 'engage', defaultLevel: 2, perLead: 2.5 },
  { id: 'send_outreach', label: 'Send outreach (within send-gate)', stage: 'engage', defaultLevel: 1, perLead: 2.5 },
  { id: 'classify_reply', label: 'Classify customer reply', stage: 'engage', defaultLevel: 2, perLead: 2 },
  { id: 'propose_slots', label: 'Propose meeting slots', stage: 'engage', defaultLevel: 2, perLead: 0.8 },
  { id: 'extract_commitments', label: 'Extract commitments from call', stage: 'propose', defaultLevel: 1, perLead: 0.6 },
  { id: 'draft_proposal', label: 'Draft proposal (prices from rate card)', stage: 'propose', defaultLevel: 1, perLead: 0.5 },
  { id: 'concession_recommendation', label: 'Recommend concession counter', stage: 'negotiate', defaultLevel: 2, perLead: 0.2 },
  { id: 'handoff_packet', label: 'Compile handoff packet', stage: 'handoff', defaultLevel: 2, perLead: 0.3 },
  {
    id: 'approve_concession',
    label: 'Approve pricing concession',
    stage: 'negotiate',
    defaultLevel: 0,
    perLead: 0.2,
    locked: true,
    lockReason: 'Money decisions stay human',
  },
  {
    id: 'approve_commission',
    label: 'Approve commission payout',
    stage: 'negotiate',
    defaultLevel: 0,
    perLead: 0.3,
    locked: true,
    lockReason: 'Money decisions stay human',
  },
];

export const LOCKED_ACTIONS: ActionId[] = ACTIONS.filter((a) => a.locked).map((a) => a.id);

// Simulated metric model. Every number here is an ASSUMPTION used only to make the dial's effect visible.
export const METRIC_MODEL = {
  touchFactor: { 0: 1, 1: 0.45, 2: 0.08 } as Record<Level, number>, // human touches per occurrence
  baseOverridePct: { 0: 0, 1: 1.5, 2: 4 } as Record<Level, number>, // % of actions a human reverses
  firstResponseMinutes: { 0: 95, 1: 24, 2: 4 } as Record<Level, number>,
  costPerHumanTouch: 55, // ₹, loaded rep cost per touch (assumption)
  costPerAgentRun: 4, // ₹, model + infra per action (assumption)
  baseTouchesPerLead: 3, // calls and meetings that are always human
  qualifiedRate: 0.35,
  errorBudget: { window: 10, maxOverrides: 2 },
};
