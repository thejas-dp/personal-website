import mainEvents from '../data/events.main.json';
import { scenario } from '../config/scenario';
import { branchById } from '../data/branches';
import type { BranchId, LeadRecord, SimEvent } from './types';

export const MAIN: SimEvent[] = mainEvents as SimEvent[];

/** Splices a branch into the main timeline. Returns the events and the index where they diverge. */
export function buildTimeline(branch: BranchId): { events: SimEvent[]; joinIndex: number } {
  const b = branch === 'main' ? undefined : branchById(branch);
  if (!b) return { events: MAIN, joinIndex: MAIN.length };
  const from = MAIN.findIndex((e) => e.id === b.replaceFrom);
  const rejoin = b.rejoinAt ? MAIN.findIndex((e) => e.id === b.rejoinAt) : MAIN.length;
  return { events: [...MAIN.slice(0, from), ...b.events, ...(b.rejoinAt ? MAIN.slice(rejoin) : [])], joinIndex: from };
}

/** Deterministic: the lead record is a pure reduction of the events applied so far. */
export function deriveRecord(events: SimEvent[], cursor: number, ownerRemoved = false): LeadRecord {
  const L = scenario.lead;
  const rec: LeadRecord = {
    id: L.id,
    name: L.company,
    contact: `${L.contact}, ${L.contactRole}`,
    loanAsk: L.loanAsk,
    source: L.source,
    state: 'New',
    stage: 'capture',
    owner: 'Unassigned',
    fields: {},
    commitments: [],
    exceptions: [],
  };
  for (const e of events.slice(0, cursor)) {
    rec.state = e.stateAfter;
    rec.stage = e.stage;
    if (e.patch?.fields) rec.fields = { ...rec.fields, ...e.patch.fields };
    if (e.patch?.owner) rec.owner = e.patch.owner;
    if (e.patch?.concession) rec.concession = e.patch.concession;
    if (e.patch?.commission) rec.commission = e.patch.commission;
    if (e.patch?.handoffPacket) rec.handoffPacket = e.patch.handoffPacket;
    if (e.commitments) rec.commitments = e.commitments;
    if (e.exception) rec.exceptions = [...rec.exceptions, { ...e.exception, open: e.exception.open ?? true }];
    if (e.closesException)
      rec.exceptions = rec.exceptions.map((x) => (x.id === e.closesException ? { ...x, open: false } : x));
  }
  if (ownerRemoved) rec.commitments = rec.commitments.map((c) => (c.id === 'C2' ? { ...c, owner: '' } : c));
  return rec;
}
