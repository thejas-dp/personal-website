import { IDLE_DECAY_PER_DAY, REVENUE_YIELD_PCT, STAGE_PROBABILITY } from '../config/constants';
import type { StageId } from './types';

// Transparent rule, not AI. The AI may explain this number; it never computes it.
export function expectedValue(loanAsk: number, stage: StageId) {
  return loanAsk * REVENUE_YIELD_PCT * STAGE_PROBABILITY[stage];
}

export function valueAtRiskPerDay(loanAsk: number, stage: StageId) {
  return expectedValue(loanAsk, stage) * IDLE_DECAY_PER_DAY;
}
