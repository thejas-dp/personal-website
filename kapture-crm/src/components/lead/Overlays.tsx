import type { ReactNode } from 'react';
import { Check, ShieldAlert, X } from 'lucide-react';
import { formatINR, scenario } from '../../config/scenario';
import { HANDOFF_DOCS, HANDOFF_RISKS, SUPPORT_STUB } from '../../data/handoff';
import { REPS } from '../../data/org';
import { useSim } from '../../sim/store';
import { useBlocked, useRecord } from '../../sim/hooks';
import { explainCommission, statement, useDeals } from '../../sim/intel';
import { livePlan, usePlan } from '../../sim/plan';
import { can } from '../../config/personas';
import { usePersona } from '../../sim/crm';
import { ActorTag, Callout, Illustrative } from '../ui';

function Drawer({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-40 flex justify-end" role="dialog" aria-modal="true" aria-label={title}>
      <button className="absolute inset-0 bg-ink/20" aria-label="Close panel" onClick={onClose} />
      <div className="relative w-[520px] max-w-full h-full bg-surface border-l border-line shadow-2xl overflow-y-auto enter">
        <header className="sticky top-0 bg-surface border-b border-line px-5 h-14 flex items-center justify-between z-10">
          <h2 className="font-semibold">{title}</h2>
          <button className="btn !px-2" aria-label="Close" onClick={onClose}><X size={15} /></button>
        </header>
        <div className="p-5 space-y-4">{children}</div>
      </div>
    </div>
  );
}

function CommissionPanel() {
  const deals = useDeals();
  const rec = useRecord();
  const blocked = useBlocked();
  const { resolve, setOverlay } = useSim();
  usePlan((x) => x.live);
  const approved = rec.commission?.status === 'Approved';
  const s = statement(REPS.find((r) => r.id === 'priya')!, deals, approved);
  const line = s.lines.find((l) => l.deal.demo);
  const mayApprove = can(usePersona(), 'commission.approve');
  const pending = mayApprove && blocked?.kind === 'task' && blocked.event.autonomyAction === 'approve_commission';
  if (!line) return <p className="text-[13px] text-muted">The commission is calculated at Closed-Won.</p>;
  const p = livePlan();
  const rows = [
    ['Base', `${p.baseRatePct}% of ${formatINR(line.deal.ask)}`, line.base],
    ['Bonus', `At ${Math.round(line.attainmentBefore * 100)}% of target (bonus from ${p.acceleratorThresholdPct}%): +${p.acceleratorPct}% of base`, line.accelerator],
    ['Discount deduction', `${line.deal.concessionPct}% discount vs ${p.repAuthorityPct}% a rep can give: −${p.concessionPenaltyPct}% of base`, line.concessionAdj],
  ] as const;
  return (
    <>
      <Callout><span className="font-medium">AI explains, rules engine calculates, human approves.</span></Callout>
      <section>
        <div className="flex items-center gap-2 mb-2"><ActorTag actor="rule" /><span className="text-xs text-muted">Commission engine · {scenario.people.rep.name}</span></div>
        <table className="w-full text-[13px]">
          <tbody>
            {rows.map(([k, why, v]) => (
              <tr key={k} className="border-t border-line">
                <td className="py-2 pr-2 font-medium">{k}<div className="text-xs text-muted font-normal">{why}</div></td>
                <td className={`py-2 text-right tnum ${v < 0 ? 'text-bad' : ''}`}>{v ? formatINR(v) : '—'}</td>
              </tr>
            ))}
            <tr className="border-t-2 border-ink"><td className="py-2 font-semibold">Total payout</td><td className="py-2 text-right tnum font-semibold text-[16px]">{formatINR(line.total)}</td></tr>
          </tbody>
        </table>
      </section>
      <section className="rounded-lg border border-line">
        <div className="flex items-center gap-2 px-3 py-2 border-b border-line bg-bg rounded-t-lg"><ActorTag actor="agent" /><span className="text-xs text-muted">Plain-language explanation</span><span className="ml-auto"><Illustrative /></span></div>
        <p className="p-3 text-[13px] leading-relaxed">{explainCommission(line, s.rep.name)}</p>
      </section>
      <section className="flex items-center gap-3">
        <ActorTag actor="human" />
        <span className="text-[13px] flex-1">{scenario.people.manager.name}, {scenario.people.manager.role}</span>
        {approved ? (
          <span className="chip bg-[#DCFCE7] text-ok"><Check size={12} />Approved</span>
        ) : pending ? (
          <>
            <button className="btn" onClick={() => resolve('Dispute')}>Dispute</button>
            <button className="btn btn-primary" onClick={() => { resolve('Approve'); setOverlay(null); }}>Approve payout</button>
          </>
        ) : (
          <span className="text-xs text-muted">{mayApprove ? 'Waiting to reach approval' : 'Only a sales manager can approve payouts'}</span>
        )}
      </section>
      <p className="text-xs text-muted">Commission approval is locked human-only on the Autonomy page. The same line appears in SalesComp.</p>
    </>
  );
}

function HandoffPanel() {
  const persona = usePersona();
  const rec = useRecord();
  const blocked = useBlocked();
  const { handoffOwnerRemoved, setHandoffOwnerRemoved, resolve, setOverlay, cursor, events } = useSim();
  const missing = rec.commitments.filter((c) => !c.owner);
  const complete = missing.length === 0;
  const gateIdx = events.findIndex((e) => e.gate === 'handoff_complete');
  const gatePassed = cursor > gateIdx;
  const acceptPending = blocked?.kind === 'task' && blocked.event.hitlTrigger === 'handoff_acceptance' && blocked.event.stage === 'handoff';
  const accepted = rec.handoffPacket?.status === 'Accepted';
  return (
    <>
      <div className={`rounded-lg border-2 p-3 ${complete ? 'border-ok/40 bg-[#F0FDF4]' : 'border-bad/40 bg-[#FEF2F2]'}`}>
        <div className="flex items-center gap-2">
          <ActorTag actor="rule" />
          <span className="text-[13px] font-medium flex-1">Completeness gate</span>
          {complete ? <span className="chip bg-[#DCFCE7] text-ok"><Check size={12} />Complete</span> : <span className="chip bg-[#FEE2E2] text-bad"><ShieldAlert size={12} />Blocked</span>}
        </div>
        <p className="text-xs mt-1.5">
          {complete
            ? 'Every commitment has an owner and a due date; all documents present; concession terms attached.'
            : `Handoff blocked: ${missing.map((c) => c.id).join(', ')} has no owner. ${gatePassed ? 'The gate already passed, so this would re-open it.' : 'The journey cannot proceed past the gate.'}`}
        </p>
        <label className="flex items-center gap-2 text-xs mt-2 cursor-pointer">
          <input type="checkbox" checked={handoffOwnerRemoved} onChange={(e) => setHandoffOwnerRemoved(e.target.checked)} className="accent-[#B91C1C]" />
          Try it: remove the owner of commitment C2
        </label>
      </div>

      <section>
        <div className="label mb-1.5">Commitments</div>
        <ul className="space-y-1.5">
          {rec.commitments.map((c) => (
            <li key={c.id} className="text-[13px] flex gap-2">
              <span className="chip bg-bg border border-line">{c.id}</span>
              <span className="flex-1">{c.text}<span className="block text-xs text-muted">due {c.due}</span></span>
              <span className={c.owner ? '' : 'text-bad font-medium'}>{c.owner || 'No owner'}</span>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <div className="label mb-1.5">Concession terms</div>
        <p className="text-[13px]">{rec.concession?.approvedPct ?? '—'}% on the {scenario.concession.appliesTo}. {rec.concession?.condition}. Approved by {scenario.people.regionalHead.name}.</p>
      </section>
      <section>
        <div className="label mb-1.5">Documents (6 of 6)</div>
        <ul className="grid grid-cols-1 gap-1 text-[13px]">
          {HANDOFF_DOCS.map((d) => <li key={d} className="flex gap-2"><Check size={14} className="text-ok shrink-0 mt-0.5" />{d}</li>)}
        </ul>
      </section>
      <section>
        <div className="label mb-1.5">Risks</div>
        <ul className="list-disc pl-5 text-[13px] space-y-1">{HANDOFF_RISKS.map((r) => <li key={r}>{r}</li>)}</ul>
      </section>
      <p className="text-xs text-muted border-t border-line pt-3">{SUPPORT_STUB}</p>
      <section className="flex items-center gap-3">
        <ActorTag actor="human" />
        <span className="text-[13px] flex-1">{scenario.people.onboarding.name}, {scenario.people.onboarding.role}</span>
        {accepted ? (
          <span className="chip bg-[#DCFCE7] text-ok"><Check size={12} />Accepted</span>
        ) : acceptPending && !can(persona, 'handoff.accept') ? (
          <span className="text-xs text-muted">Only the onboarding owner can accept</span>
        ) : acceptPending ? (
          <button className="btn btn-primary" disabled={!complete} onClick={() => { resolve('Accept packet'); setOverlay(null); }}>Accept packet</button>
        ) : (
          <span className="text-xs text-muted">{complete ? 'Waiting for the gate and acceptance step' : 'Cannot accept an incomplete packet'}</span>
        )}
      </section>
    </>
  );
}

export function Overlays() {
  const { overlay, setOverlay } = useSim();
  if (!overlay) return null;
  return (
    <Drawer title={overlay === 'commission' ? 'Commission · Menon Agro Traders' : 'Handoff packet · Menon Agro Traders'} onClose={() => setOverlay(null)}>
      {overlay === 'commission' ? <CommissionPanel /> : <HandoffPanel />}
    </Drawer>
  );
}
