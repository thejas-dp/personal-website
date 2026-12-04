import type { StageId } from '../sim/types';

// Static, fictional pipeline leads shown on Home so the brief feels like a real day. Read-only.
export interface PipelineLead {
  id: string;
  company: string;
  city: string;
  loanAsk: number;
  stage: StageId;
  idleDays: number;
  nextAction: string;
}

export const OTHER_LEADS: PipelineLead[] = [
  { id: 'L-1987', company: 'Sundaram Textiles', city: 'Tiruppur', loanAsk: 4000000, stage: 'negotiate', idleDays: 3, nextAction: 'Chase sanction letter signature' },
  { id: 'L-2003', company: 'Kaveri Cold Storage', city: 'Erode', loanAsk: 2500000, stage: 'propose', idleDays: 2, nextAction: 'Send proposal: rate review is done' },
  { id: 'L-2017', company: 'Nilgiri Spice Exports', city: 'Ooty', loanAsk: 1800000, stage: 'engage', idleDays: 5, nextAction: 'Switch to approved template: WhatsApp window closed' },
  { id: 'L-2032', company: 'Lakshmi Auto Parts', city: 'Salem', loanAsk: 900000, stage: 'qualify', idleDays: 1, nextAction: 'Review low-confidence turnover field' },
  { id: 'L-2038', company: 'Palani Dairy Co-op', city: 'Dindigul', loanAsk: 600000, stage: 'route', idleDays: 0, nextAction: 'No action: routing in progress' },
];

export const FORECAST = {
  note: 'Kept separate so trust can be audited.',
  items: [
    { key: 'actual', label: 'Actual closed', hint: 'Won this month, from the shared pipeline' },
    { key: 'committed', label: 'Human-committed', hint: 'Won + deals reps have committed' },
    { key: 'predicted', label: 'AI-predicted', hint: 'Simulated model estimate, shown beside the commit, never replacing it' },
  ] as const,
};
