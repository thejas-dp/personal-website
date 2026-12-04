import type { Actor, StageId } from '../sim/types';

// Hand-positioned lifecycle graph. Lanes by actor type; exceptions in their own lane, joined by dashed edges.
export type Lane = 'agent' | 'rule' | 'human' | 'exception';

export interface FlowNodeDef {
  id: string;
  label: string;
  actor: Actor;
  lane: Lane;
  stage: StageId;
  /** Timeline events this node represents (main and branch). */
  events: string[];
  why: string;
  x: number;
  /** For exception nodes: when the simulation is showing this exception. */
  activeWhen?: 'low_conf_enrichment' | 'no_reply' | 'consent_withdrawn' | 'owner_removed' | 'concession';
}

export const LANE_Y: Record<Lane, number> = { agent: 40, rule: 190, human: 340, exception: 520 };
export const LANE_LABEL: Record<Lane, string> = { agent: 'Agent', rule: 'Rule', human: 'Human', exception: 'Exceptions' };

const N = (id: string, label: string, actor: Actor, stage: StageId, events: string[], x: number, why: string): FlowNodeDef => ({
  id, label, actor, lane: actor === 'system' ? 'rule' : (actor as Lane), stage, events, x, why,
});

export const FLOW_NODES: FlowNodeDef[] = [
  N('n-capture', 'Validate · de-dupe · consent', 'rule', 'capture', ['e01', 'e02', 'e03'], 0, 'Validation, duplicate matching and consent are exact checks; a guess here corrupts everything downstream.'),
  N('n-enrich', 'Enrich business profile', 'agent', 'qualify', ['e04', 'b-lc1'], 200, 'Research across messy sources is pattern work. Every field carries a source and a confidence.'),
  N('n-elig', 'Eligibility rules', 'rule', 'qualify', ['e05'], 400, 'Eligibility is lender policy and must be explainable to an auditor.'),
  N('n-qual', 'Qualification summary', 'agent', 'qualify', ['e06'], 600, 'Summarising judgment signals is where AI helps; the decision stays rule-gated.'),
  N('n-route', 'Route by territory and capacity', 'rule', 'route', ['e07'], 800, 'Fairness and capacity rules must be consistent and visible.'),
  N('n-accept', 'Rep accepts the lead', 'human', 'route', ['e08'], 1000, 'Ownership and accountability sit with a person.'),
  N('n-draft', 'Draft outreach', 'agent', 'engage', ['e09'], 1200, 'Drafting is language work; how far it goes alone depends on the autonomy dial.'),
  N('n-send', 'Send-gate', 'rule', 'engage', ['e10'], 1400, 'Template approval, channel window, quiet hours and consent are hard limits.'),
  N('n-reply', 'Classify reply · book meeting', 'agent', 'engage', ['e11', 'e12'], 1600, 'Intent is pattern work; slots are proposed by AI and guaranteed by the calendar rule.'),
  N('n-extract', 'Extract commitments', 'agent', 'propose', ['e13'], 1800, 'Extraction is language work, but commitments are binding, so a person confirms.'),
  N('n-commit', 'Confirm commitments', 'human', 'propose', ['e14'], 2000, 'Binding promises need a human owner.'),
  N('n-proposal', 'Draft proposal (prices from rate card)', 'agent', 'propose', ['e15'], 2200, 'AI writes the narrative; every price is filled by a rule. AI never invents a price.'),
  N('n-matrix', 'Approval matrix', 'rule', 'negotiate', ['e16', 'e17'], 2400, 'Authority limits are policy, not judgment.'),
  N('n-evidence', 'Concession evidence', 'agent', 'negotiate', ['e18'], 2600, 'AI assembles margin impact and similar deals; it does not decide money.'),
  N('n-approve', 'Approve concession', 'human', 'negotiate', ['e19'], 2800, 'Money and exceptions are human-only and locked on the Autonomy page.'),
  N('n-won', 'Close won', 'human', 'negotiate', ['e20'], 3000, 'Closing is a human commitment.'),
  N('n-commission', 'Commission engine', 'rule', 'negotiate', ['e21'], 3200, 'Rules calculate, an agent explains, a manager approves.'),
  N('n-packet', 'Compile handoff packet', 'agent', 'handoff', ['e22'], 3400, 'Compiling context from the record is language work.'),
  N('n-gate', 'Completeness gate', 'rule', 'handoff', ['e23'], 3600, 'Completeness is a deterministic gate.'),
  N('n-handoff', 'Onboarding owner accepts', 'human', 'handoff', ['e24'], 3800, 'Accountability transfer needs a person.'),
];

export const EXCEPTION_NODES: (FlowNodeDef & { from: string })[] = [
  { id: 'x-dup', from: 'n-capture', label: 'Duplicate → merge or flag', actor: 'rule', lane: 'exception', stage: 'capture', events: [], x: 0, why: 'Fixed thresholds make merges auditable.' },
  { id: 'x-lowconf', from: 'n-enrich', label: 'Low confidence → person verifies', actor: 'human', lane: 'exception', stage: 'qualify', events: ['b-lc2'], x: 200, why: 'Below 0.70 confidence a person decides, whatever the dial says.', activeWhen: 'low_conf_enrichment' },
  { id: 'x-inelig', from: 'n-elig', label: 'Fails eligibility → disqualify with reason', actor: 'rule', lane: 'exception', stage: 'qualify', events: [], x: 400, why: 'A reason code keeps the decision explainable.' },
  { id: 'x-capacity', from: 'n-route', label: 'No rep capacity → manager', actor: 'rule', lane: 'exception', stage: 'route', events: [], x: 800, why: 'Escalation keeps leads from waiting unowned.' },
  { id: 'x-consent', from: 'n-send', label: 'Consent withdrawn → halt, close Lost', actor: 'rule', lane: 'exception', stage: 'engage', events: ['b-cw1', 'b-cw2', 'b-cw3'], x: 1400, why: 'Compliance cannot be probabilistic; no dial overrides it.', activeWhen: 'consent_withdrawn' },
  { id: 'x-noreply', from: 'n-reply', label: 'No reply → cadence → nurture', actor: 'rule', lane: 'exception', stage: 'engage', events: ['b-nr1', 'b-nr2', 'b-nr3'], x: 1600, why: 'Follow-up timing and channel windows are policy.', activeWhen: 'no_reply' },
  { id: 'x-sla', from: 'n-matrix', label: 'Approval SLA breach → escalate', actor: 'rule', lane: 'exception', stage: 'negotiate', events: [], x: 2400, why: 'The SLA clock is visible in the Inbox; a breach escalates by rule.', activeWhen: 'concession' },
  { id: 'x-owner', from: 'n-gate', label: 'Commitment lacks owner → block handoff', actor: 'rule', lane: 'exception', stage: 'handoff', events: [], x: 3600, why: 'Try it in the handoff packet: remove an owner and the gate blocks.', activeWhen: 'owner_removed' },
  { id: 'x-reject', from: 'n-handoff', label: 'Owner rejects packet → back to sales', actor: 'human', lane: 'exception', stage: 'handoff', events: [], x: 3800, why: 'Rejection is a human judgment and is logged.' },
];
