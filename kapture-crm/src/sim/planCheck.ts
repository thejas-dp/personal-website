// Simulate a draft incentive plan against the live one on the same pipeline, and run safety checks.
// Deterministic: these are rules with stated thresholds, not AI.
import type { Deal, Rep } from '../data/org';
import { formatINR } from '../config/scenario';
import { statement } from './intel';
import { GUARDRAILS, repAuthorityInMatrix, type PlanParams } from './plan';

export interface PlanCheck {
  name: string;
  outcome: 'pass' | 'warn' | 'fail';
  detail: string;
}

export function simulatePlan(draft: PlanParams, live: PlanParams, reps: Rep[], deals: Deal[], demoApproved: boolean) {
  const rows = reps.map((rep) => {
    const a = statement(rep, deals, demoApproved, live);
    const b = statement(rep, deals, demoApproved, draft);
    const liveTotal = a.earned + a.pending + a.projected;
    const draftTotal = b.earned + b.pending + b.projected;
    return { rep, live: liveTotal, draft: draftTotal, delta: draftTotal - liveTotal, business: b.committedBusiness, hitCap: b.hitCap, attainment: b.attainment };
  });
  const totalLive = rows.reduce((s, r) => s + r.live, 0);
  const totalDraft = rows.reduce((s, r) => s + r.draft, 0);
  const business = rows.reduce((s, r) => s + r.business, 0);

  const checks: PlanCheck[] = [];
  const [bmin, bmax] = GUARDRAILS.baseRange;
  checks.push(
    draft.baseRatePct >= bmin && draft.baseRatePct <= bmax
      ? { name: 'Base rate within policy', outcome: 'pass', detail: `${draft.baseRatePct}% is inside the allowed ${bmin}–${bmax}% range.` }
      : { name: 'Base rate within policy', outcome: 'fail', detail: `${draft.baseRatePct}% is outside the allowed ${bmin}–${bmax}% range.` },
  );

  const cost = business ? (totalDraft / business) * 100 : 0;
  checks.push(
    cost <= GUARDRAILS.maxCostPctOfBusiness
      ? { name: 'Total cost is affordable', outcome: 'pass', detail: `Payouts are ${cost.toFixed(2)}% of the business they pay for (limit ${GUARDRAILS.maxCostPctOfBusiness}%).` }
      : { name: 'Total cost is affordable', outcome: 'fail', detail: `Payouts would be ${cost.toFixed(2)}% of the business they pay for, above the ${GUARDRAILS.maxCostPctOfBusiness}% limit. Lower the base or the bonus.` },
  );

  const [tmin, tmax] = GUARDRAILS.thresholdRange;
  const bonusOk = draft.acceleratorThresholdPct >= tmin && draft.acceleratorThresholdPct <= tmax && draft.acceleratorPct <= GUARDRAILS.acceleratorMax;
  checks.push(
    bonusOk
      ? { name: 'Bonus rewards beating the target', outcome: 'pass', detail: `Bonus of ${draft.acceleratorPct}% starts at ${draft.acceleratorThresholdPct}% of quota.` }
      : {
          name: 'Bonus rewards beating the target',
          outcome: 'fail',
          detail: `Bonus must start between ${tmin}% and ${tmax}% of quota and be at most ${GUARDRAILS.acceleratorMax}% of base. Now: ${draft.acceleratorPct}% from ${draft.acceleratorThresholdPct}%.`,
        },
  );

  checks.push(
    draft.concessionPenaltyPct > 0
      ? { name: 'Discounts cost the rep too', outcome: 'pass', detail: `Giving more than ${draft.repAuthorityPct}% off costs the rep ${draft.concessionPenaltyPct}% of base, so the rep and the lender both want a smaller discount.` }
      : { name: 'Discounts cost the rep too', outcome: 'fail', detail: 'Reps lose nothing by giving big discounts. The plan would pay them the same to give away margin.' },
  );

  checks.push(
    draft.repAuthorityPct === repAuthorityInMatrix
      ? { name: 'Matches the approval rules', outcome: 'pass', detail: `Reps can approve up to ${repAuthorityInMatrix}% themselves, and the plan uses the same line.` }
      : {
          name: 'Matches the approval rules',
          outcome: 'warn',
          detail: `The approval rules let reps give up to ${repAuthorityInMatrix}%, but this plan uses ${draft.repAuthorityPct}%. Reps would be ${draft.repAuthorityPct < repAuthorityInMatrix ? 'penalised for discounts they were allowed to give' : 'free of penalty on discounts that still need a manager'}.`,
        },
  );

  const losers = rows.filter((r) => r.live > 0 && (r.delta / r.live) * 100 < -GUARDRAILS.maxDropPct);
  checks.push(
    losers.length === 0
      ? { name: 'No one loses a lot without notice', outcome: 'pass', detail: `No rep's pay falls more than ${GUARDRAILS.maxDropPct}% against the current plan.` }
      : {
          name: 'No one loses a lot without notice',
          outcome: 'warn',
          detail: `${losers.map((r) => `${r.rep.name} (${formatINR(r.delta)})`).join(', ')} would earn more than ${GUARDRAILS.maxDropPct}% less. Tell them before this goes live.`,
        },
  );

  const capped = rows.filter((r) => r.hitCap);
  checks.push(
    capped.length === 0
      ? { name: 'Top sellers keep a reason to sell', outcome: 'pass', detail: draft.capPerRep ? `No rep reaches the ${formatINR(draft.capPerRep)} cap this month.` : 'No cap, so every extra deal still pays.' }
      : { name: 'Top sellers keep a reason to sell', outcome: 'warn', detail: `${capped.map((r) => r.rep.name).join(', ')} hit the cap. Deals after that pay nothing, which can push them to delay deals to next month.` },
  );

  return { rows, totalLive, totalDraft, business, checks, fails: checks.filter((c) => c.outcome === 'fail').length, warns: checks.filter((c) => c.outcome === 'warn').length };
}
