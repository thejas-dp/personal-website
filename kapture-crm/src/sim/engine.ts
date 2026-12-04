import mainEvents from '../data/events.main.json';
import { scenario } from '../config/scenario';
import type { LeadRecord, SimEvent } from './types';

export const MAIN: SimEvent[] = mainEvents as SimEvent[];

/** Deterministic: the lead record is a pure reduction of the events applied so far. */
export function deriveRecord(events: SimEvent[], cursor: number): LeadRecord {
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
  return rec;
}
