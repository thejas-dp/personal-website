import { ACTIONS, LOCKED_ACTIONS, LOW_CONFIDENCE_THRESHOLD, METRIC_MODEL } from '../config/constants';
import type { ActionId, Level, SimEvent } from './types';

export type Dial = Record<ActionId, Level>;

export const defaultDial = (): Dial =>
  Object.fromEntries(ACTIONS.map((a) => [a.id, a.defaultLevel])) as Dial;

export const isLocked = (a: ActionId) => LOCKED_ACTIONS.includes(a);

/** True when the event must wait for a person before it takes effect. */
export function needsHuman(e: SimEvent, dial: Dial): boolean {
  if (e.autonomyAction) {
    if (isLocked(e.autonomyAction)) return true;
    // Low confidence routes to a person whatever the dial says.
    if (e.confidence !== undefined && e.confidence < LOW_CONFIDENCE_THRESHOLD) return true;
    return dial[e.autonomyAction] < (e.minLevelToAutoRun ?? 2);
  }
  return e.actor === 'human' && !!e.inboxTask;
}

export interface Metrics {
  touchesPer100: number;
  firstResponseMin: number;
  overridePct: number;
  costPerQualified: number;
}

/** Simulated metrics: a deterministic function of the dial plus logged overrides. */
export function computeMetrics(dial: Dial, overrides: Record<string, boolean[]>): Metrics {
  const m = METRIC_MODEL;
  let touches = m.baseTouchesPerLead;
  let agentRuns = 0;
  let overrideWeighted = 0;
  let autoRuns = 0;
  for (const a of ACTIONS) {
    const lvl = dial[a.id];
    touches += a.perLead * m.touchFactor[lvl];
    if (lvl > 0) {
      agentRuns += a.perLead;
      autoRuns += a.perLead;
      overrideWeighted += a.perLead * m.baseOverridePct[lvl];
    }
  }
  const logged = Object.values(overrides).flat();
  const loggedPct = logged.length ? (logged.filter(Boolean).length / logged.length) * 100 : 0;
  const overridePct = autoRuns ? overrideWeighted / autoRuns + loggedPct * 0.5 : 0;
  const fr = Math.min(
    m.firstResponseMinutes[dial.draft_outreach],
    999,
  ) * 0.4 + m.firstResponseMinutes[dial.send_outreach] * 0.6;
  const costPerLead = touches * m.costPerHumanTouch + agentRuns * m.costPerAgentRun;
  return {
    touchesPer100: Math.round(touches * 100),
    firstResponseMin: Math.round(fr),
    overridePct: Math.round(overridePct * 10) / 10,
    costPerQualified: Math.round(costPerLead / m.qualifiedRate),
  };
}
