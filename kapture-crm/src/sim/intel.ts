import { useMemo } from 'react';
import { IDLE_DECAY_PER_DAY, STAGE_PROBABILITY, STAGES } from '../config/constants';
import { formatINR, scenario } from '../config/scenario';
import { livePlan, type PlanParams } from './plan';
import { DEALS, REPS, ZONES, type Deal, type Rep, type ZoneId } from '../data/org';
import { useBlocked, useRecord } from './hooks';
import { useSampleData } from './sampleStore';
import { valueAtRiskPerDay } from './cost';
import type { LeadRecord } from './types';

// ---------- One shared record: the demo lead joins the pipeline live ----------
export function demoDeal(rec: LeadRecord, gateBlocked: boolean): Deal {
  const won = ['Won', 'Handoff pending', 'Onboarding'].includes(rec.state);
  const lost = ['Lost', 'Disqualified'].includes(rec.state);
  const stageIdx = STAGES.findIndex((s) => s.id === rec.stage);
  const pk = rec.handoffPacket?.status;
  return {
    id: rec.id,
    company: rec.name,
    city: scenario.lead.city,
    zone: 'south',
    rep: 'priya',
    ask: rec.loanAsk,
    stage: rec.stage,
    status: won ? 'won' : lost ? 'lost' : 'open',
    idleDays: 0,
    committed: won || stageIdx >= 4,
    concessionPct: rec.concession?.approvedPct ?? rec.concession?.requestedPct,
    blocker:
      rec.state === 'Pending approval'
        ? { type: 'approval', text: '12% concession above sales-head authority; with Meera Iyer', days: 0 }
        : gateBlocked
          ? { type: 'handoff', text: 'Commitment C2 has no owner', days: 0 }
          : undefined,
    onboarding: pk
      ? {
          owner: scenario.people.onboarding.name,
          packet: gateBlocked ? 'incomplete' : pk === 'Compiled' ? 'incomplete' : 'complete',
          acceptedDay: pk === 'Accepted' ? 7 : undefined,
          missing: gateBlocked ? 'Commitment C2 has no owner' : pk === 'Compiled' ? 'Completeness gate not yet run' : undefined,
        }
      : undefined,
    demo: true,
  };
}

export function useDeals(): Deal[] {
  const rec = useRecord();
  const blocked = useBlocked();
  const gate = blocked?.kind === 'gate';
  const extra = useSampleData().deals;
  return useMemo(() => {
    const demo = rec.stage === 'capture' && rec.state === 'New' ? null : demoDeal(rec, gate);
    return demo ? [demo, ...DEALS, ...extra] : [...DEALS, ...extra];
  }, [rec, gate, extra]);
}

export const repById = (id: string) => REPS.find((r) => r.id === id) as Rep;
export const zoneLabel = (z: ZoneId) => ZONES.find((x) => x.id === z)?.label ?? z;

// ---------- Forecast ----------
export interface Driver {
  label: string;
  effect: number; // multiplier delta, e.g. -0.15
}

/** Simulated "AI" probability: stage base, adjusted by explainable drivers. Every driver is shown. */
export function predict(deal: Deal): { p: number; drivers: Driver[] } {
  if (deal.status === 'won') return { p: 1, drivers: [] };
  if (deal.status === 'lost') return { p: 0, drivers: [] };
  const drivers: Driver[] = [{ label: `Stage: ${STAGES.find((s) => s.id === deal.stage)?.label}`, effect: STAGE_PROBABILITY[deal.stage] }];
  let p = STAGE_PROBABILITY[deal.stage];
  if (deal.idleDays > 0) {
    const e = -Math.min(0.5, deal.idleDays * IDLE_DECAY_PER_DAY * 2);
    drivers.push({ label: `Idle ${deal.idleDays} day${deal.idleDays > 1 ? 's' : ''}`, effect: e });
    p *= 1 + e;
  }
  if (deal.blocker) {
    const e = deal.blocker.type === 'approval' ? -0.1 : deal.blocker.type === 'no_reply' ? -0.35 : -0.2;
    drivers.push({ label: `Blocker: ${deal.blocker.text}`, effect: e });
    p *= 1 + e;
  }
  if ((deal.concessionPct ?? 0) > 10) {
    drivers.push({ label: `Concession ask ${deal.concessionPct}%`, effect: -0.15 });
    p *= 0.85;
  }
  return { p: Math.max(0, Math.min(1, p)), drivers };
}

export interface ForecastRow {
  key: string;
  label: string;
  actual: number;
  committed: number;
  predicted: number;
  quota: number;
}

export function forecast(deals: Deal[], groupBy: (d: Deal) => string, labels: Record<string, string>, quota: Record<string, number>): ForecastRow[] {
  const rows: Record<string, ForecastRow> = {};
  for (const k of Object.keys(labels)) rows[k] = { key: k, label: labels[k], actual: 0, committed: 0, predicted: 0, quota: quota[k] ?? 0 };
  for (const d of deals) {
    const r = rows[groupBy(d)];
    if (!r || d.status === 'lost') continue;
    if (d.status === 'won') r.actual += d.ask;
    if (d.status === 'won' || d.committed) r.committed += d.ask;
    r.predicted += d.ask * predict(d).p;
  }
  return Object.values(rows);
}

export const zoneQuota = (z: ZoneId) => REPS.filter((r) => r.zone === z).reduce((s, r) => s + r.quota, 0);

export function useZoneForecast() {
  const deals = useDeals();
  return useMemo(
    () =>
      forecast(
        deals,
        (d) => d.zone,
        Object.fromEntries(ZONES.map((z) => [z.id, z.label])),
        Object.fromEntries(ZONES.map((z) => [z.id, zoneQuota(z.id)])),
      ),
    [deals],
  );
}

export function totals(rows: ForecastRow[]) {
  return rows.reduce(
    (t, r) => ({ actual: t.actual + r.actual, committed: t.committed + r.committed, predicted: t.predicted + r.predicted, quota: t.quota + r.quota }),
    { actual: 0, committed: 0, predicted: 0, quota: 0 },
  );
}

// ---------- Commission (rules engine) ----------
export interface CommissionLine {
  deal: Deal;
  base: number;
  accelerator: number;
  concessionAdj: number;
  capAdj: number;
  total: number;
  attainmentBefore: number;
  status: 'Approved' | 'Pending approval' | 'Projected';
}

export function commissionFor(deal: Deal, attainmentBefore: number, p: PlanParams = livePlan()) {
  const base = (deal.ask * p.baseRatePct) / 100;
  const accelerator = attainmentBefore * 100 >= p.acceleratorThresholdPct ? (base * p.acceleratorPct) / 100 : 0;
  const concessionAdj = (deal.concessionPct ?? 0) > p.repAuthorityPct ? -(base * p.concessionPenaltyPct) / 100 : 0;
  return { base, accelerator, concessionAdj, total: base + accelerator + concessionAdj };
}

export function statement(rep: Rep, deals: Deal[], demoCommissionApproved: boolean, p: PlanParams = livePlan()) {
  const mine = deals.filter((d) => d.rep === rep.id);
  // Demo deal closes last in the month, so order it after the static won deals.
  const won = mine.filter((d) => d.status === 'won').sort((a, b) => Number(!!a.demo) - Number(!!b.demo));
  let disbursed = 0;
  let paid = 0;
  const capped = (raw: number) => {
    if (!p.capPerRep) return 0;
    const room = Math.max(0, p.capPerRep - paid);
    return raw > room ? room - raw : 0;
  };
  const lines: CommissionLine[] = [];
  for (const d of won) {
    const c = commissionFor(d, disbursed / rep.quota, p);
    const capAdj = capped(c.total);
    lines.push({ deal: d, ...c, capAdj, total: c.total + capAdj, attainmentBefore: disbursed / rep.quota, status: d.demo && !demoCommissionApproved ? 'Pending approval' : 'Approved' });
    disbursed += d.ask;
    paid += c.total + capAdj;
  }
  const projectedLines: CommissionLine[] = [];
  let projDisbursed = disbursed;
  for (const d of mine.filter((x) => x.status === 'open' && x.committed)) {
    const c = commissionFor(d, projDisbursed / rep.quota, p);
    const capAdj = capped(c.total);
    projectedLines.push({ deal: d, ...c, capAdj, total: c.total + capAdj, attainmentBefore: projDisbursed / rep.quota, status: 'Projected' });
    projDisbursed += d.ask;
    paid += c.total + capAdj;
  }
  const earned = lines.filter((l) => l.status === 'Approved').reduce((s, l) => s + l.total, 0);
  const pending = lines.filter((l) => l.status === 'Pending approval').reduce((s, l) => s + l.total, 0);
  const projected = projectedLines.reduce((s, l) => s + l.total, 0);
  const committedBusiness = projDisbursed;
  return { rep, lines, projectedLines, disbursed, committedBusiness, attainment: disbursed / rep.quota, earned, pending, projected, hitCap: [...lines, ...projectedLines].some((l) => l.capAdj < 0) };
}

/** Template-written explanation of a rules-engine result. The numbers come from the engine, not the text. */
export function explainCommission(l: CommissionLine, repName: string, p: PlanParams = livePlan(), asYou = false) {
  const first = asYou ? 'You' : repName.split(' ')[0];
  const was = asYou ? 'were' : 'was';
  const parts = [`${l.deal.company} took a loan of ${formatINR(l.deal.ask)}. The base is ${p.baseRatePct}% of that: ${formatINR(l.base)}.`];
  parts.push(
    l.accelerator
      ? `${first} ${was} already at ${Math.round(l.attainmentBefore * 100)}% of quota when it closed (bonus starts at ${p.acceleratorThresholdPct}%), so a ${p.acceleratorPct}% bonus adds ${formatINR(l.accelerator)}.`
      : `${first} ${was} at ${Math.round(l.attainmentBefore * 100)}% of quota before this deal, below the ${p.acceleratorThresholdPct}% bonus line, so no bonus.`,
  );
  parts.push(
    l.concessionAdj
      ? `The discount given (${l.deal.concessionPct}%) is above the ${p.repAuthorityPct}% a rep can give freely, so ${p.concessionPenaltyPct}% of base comes off: ${formatINR(l.concessionAdj)}.`
      : `The discount (${l.deal.concessionPct ?? 0}%) is within the ${p.repAuthorityPct}% a rep can give freely, so nothing comes off.`,
  );
  if (l.capAdj) parts.push(`The monthly cap of ${formatINR(p.capPerRep)} was reached, so ${formatINR(-l.capAdj)} is held back.`);
  parts.push(`Total: ${formatINR(l.total)}.`);
  return parts.join(' ');
}

// ---------- Blockers ----------
export function riskOf(d: Deal) {
  return valueAtRiskPerDay(d.ask, d.stage) * Math.max(1, d.idleDays);
}
