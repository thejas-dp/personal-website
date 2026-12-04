import { useMemo } from 'react';
import { useSim } from './store';
import { deriveRecord } from './engine';
import { needsHuman } from './autonomy';
import { valueAtRiskPerDay } from './cost';

export function useBlocked() {
  const events = useSim((s) => s.events);
  const cursor = useSim((s) => s.cursor);
  const dial = useSim((s) => s.dial);
  const removed = useSim((s) => s.handoffOwnerRemoved);
  return useMemo(() => {
    const e = events[cursor];
    if (!e) return null;
    if (e.gate === 'handoff_complete' && removed)
      return { kind: 'gate' as const, event: e, reason: 'Commitment C2 has no owner. The handoff cannot proceed until it does.' };
    if (needsHuman(e, dial)) return { kind: 'task' as const, event: e };
    return null;
  }, [events, cursor, dial, removed]);
}

export function useRecord() {
  const events = useSim((s) => s.events);
  const cursor = useSim((s) => s.cursor);
  const removed = useSim((s) => s.handoffOwnerRemoved);
  return useMemo(() => deriveRecord(events, cursor, removed), [events, cursor, removed]);
}

export function useRisk() {
  const rec = useRecord();
  return valueAtRiskPerDay(rec.loanAsk, rec.stage);
}
