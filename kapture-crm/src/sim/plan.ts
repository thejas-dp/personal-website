import { create } from 'zustand';
import { COMP_PLAN } from '../data/org';
import { AUTHORITY_MATRIX } from '../config/constants';

// The incentive plan as editable data. Reps read the published version; managers edit a draft,
// simulate it on real pipeline numbers, run the safety checks, then publish.

export interface PlanParams {
  baseRatePct: number; // % of disbursed principal
  acceleratorThresholdPct: number; // attainment % at which the bonus starts
  acceleratorPct: number; // % uplift on base above the threshold
  repAuthorityPct: number; // concession a rep may give without penalty
  concessionPenaltyPct: number; // % of base deducted above authority
  capPerRep: number; // ₹ monthly cap; 0 = no cap
}

export interface PlanVersion {
  version: number;
  params: PlanParams;
  publishedBy: string;
  note: string;
  changes: string[];
}

export const DEFAULT_PLAN: PlanParams = {
  baseRatePct: COMP_PLAN.baseRatePct,
  acceleratorThresholdPct: 100,
  acceleratorPct: COMP_PLAN.acceleratorPct,
  repAuthorityPct: COMP_PLAN.repAuthorityPct,
  concessionPenaltyPct: COMP_PLAN.concessionPenaltyPct,
  capPerRep: 0,
};

/** Guardrails the safety checks use. ASSUMPTIONS: replace with your finance team's limits. */
export const GUARDRAILS = {
  baseRange: [0.2, 1.0] as const,
  thresholdRange: [80, 120] as const,
  acceleratorMax: 25,
  maxCostPctOfBusiness: 0.75, // payout as % of disbursed + committed principal
  maxDropPct: 10, // a rep's payout should not fall more than this without warning
};

export const FIELD_LABEL: Record<keyof PlanParams, string> = {
  baseRatePct: 'Base rate',
  acceleratorThresholdPct: 'Bonus starts at',
  acceleratorPct: 'Bonus size',
  repAuthorityPct: 'Discount a rep can give freely',
  concessionPenaltyPct: 'Deduction for bigger discounts',
  capPerRep: 'Monthly cap per rep',
};

export function formatField(k: keyof PlanParams, v: number) {
  if (k === 'capPerRep') return v ? `₹${v.toLocaleString('en-IN')}` : 'no cap';
  if (k === 'acceleratorThresholdPct') return `${v}% of quota`;
  if (k === 'baseRatePct') return `${v}% of the loan`;
  if (k === 'acceleratorPct' || k === 'concessionPenaltyPct') return `${v}% of base`;
  return `${v}%`;
}

export function diffPlans(a: PlanParams, b: PlanParams) {
  return (Object.keys(a) as (keyof PlanParams)[])
    .filter((k) => a[k] !== b[k])
    .map((k) => `${FIELD_LABEL[k]}: ${formatField(k, a[k])} → ${formatField(k, b[k])}`);
}

export const repAuthorityInMatrix = AUTHORITY_MATRIX[0].maxPct;

interface PlanState {
  live: PlanVersion;
  history: PlanVersion[];
  draft: PlanParams;
  setDraft: (p: Partial<PlanParams>) => void;
  resetDraft: () => void;
  publish: (by: string, note: string) => void;
  /** A change drafted by someone without publish rights, waiting for approval. */
  pending: { params: PlanParams; by: string; note: string } | null;
  submit: (by: string, note: string) => void;
  approve: (by: string) => void;
  sendBack: () => void;
}

const first: PlanVersion = { version: 1, params: DEFAULT_PLAN, publishedBy: 'Finance (initial plan)', note: 'Plan for the year.', changes: [] };

export const usePlan = create<PlanState>((set, get) => ({
  live: first,
  history: [first],
  draft: DEFAULT_PLAN,
  setDraft: (p) => set((s) => ({ draft: { ...s.draft, ...p } })),
  resetDraft: () => set((s) => ({ draft: s.live.params })),
  publish: (by, note) => {
    const { live, draft, history } = get();
    const v: PlanVersion = { version: live.version + 1, params: draft, publishedBy: by, note, changes: diffPlans(live.params, draft) };
    set({ live: v, history: [v, ...history], pending: null });
  },
  pending: null,
  submit: (by, note) => set((s) => ({ pending: { params: s.draft, by, note } })),
  approve: (by) => {
    const { live, pending, history } = get();
    if (!pending) return;
    const v: PlanVersion = { version: live.version + 1, params: pending.params, publishedBy: `${pending.by}, approved by ${by}`, note: pending.note, changes: diffPlans(live.params, pending.params) };
    set({ live: v, history: [v, ...history], pending: null, draft: pending.params });
  },
  sendBack: () => set({ pending: null }),
}));

export const livePlan = () => usePlan.getState().live.params;
