import { useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import { formatINR } from '../../config/scenario';
import { COMP_PLAN, REPS } from '../../data/org';
import { useRecord } from '../../sim/hooks';
import { commissionFor, statement, useDeals, type CommissionLine } from '../../sim/intel';
import { ActorTag, Callout, Card, Illustrative, SimBadge } from '../../components/ui';
import { ModuleHeader, Stat, pct } from './common';

/** Template-written explanation of a rules-engine result. The numbers come from the engine, not the text. */
function explain(l: CommissionLine, repName: string) {
  const parts = [`${l.deal.company} disbursed ${formatINR(l.deal.ask)}, so the base is ${COMP_PLAN.baseRatePct}% of that: ${formatINR(l.base)}.`];
  parts.push(
    l.accelerator
      ? `${repName.split(' ')[0]} was already at ${pct(l.attainmentBefore)} of quota when it closed, so the ${COMP_PLAN.acceleratorPct}% accelerator adds ${formatINR(l.accelerator)}.`
      : `Attainment was ${pct(l.attainmentBefore)} before this deal, below 100%, so no accelerator.`,
  );
  parts.push(
    l.concessionAdj
      ? `The approved concession (${l.deal.concessionPct}%) is above the ${COMP_PLAN.repAuthorityPct}% rep authority, so ${COMP_PLAN.concessionPenaltyPct}% of base comes off: ${formatINR(l.concessionAdj)}.`
      : `The concession (${l.deal.concessionPct ?? 0}%) is within rep authority, so no adjustment.`,
  );
  parts.push(`Total: ${formatINR(l.total)}.`);
  return parts.join(' ');
}

export default function SalesComp() {
  const deals = useDeals();
  const rec = useRecord();
  const approved = rec.commission?.status === 'Approved';
  const [repId, setRepId] = useState('priya');
  const all = useMemo(() => REPS.map((r) => statement(r, deals, approved)), [deals, approved]);
  const s = all.find((x) => x.rep.id === repId)!;
  const [lineId, setLineId] = useState<string | null>(null);
  const line = s.lines.find((l) => l.deal.id === lineId) ?? s.lines.find((l) => l.deal.demo) ?? s.lines[0];

  // What-if: pick an open committed deal and a concession; the engine recomputes the payout.
  const candidates = useMemo(
    () => deals.filter((d) => d.rep === repId && d.status === 'open').map((d) => ({ deal: d, attainmentBefore: s.attainment })),
    [deals, repId, s.attainment],
  );
  const [wiDeal, setWiDeal] = useState<string>('');
  const [wiPct, setWiPct] = useState(0);
  const wi = candidates.find((l) => l.deal.id === wiDeal) ?? candidates[0];
  const wiResult = wi ? commissionFor({ ...wi.deal, concessionPct: wiPct }, wi.attainmentBefore) : null;
  const wiZero = wi ? commissionFor({ ...wi.deal, concessionPct: 0 }, wi.attainmentBefore) : null;

  return (
    <div className="p-5 space-y-4 max-w-[1600px] mx-auto">
      <ModuleHeader
        title="SalesComp"
        sub="Incentives reps can understand: the rules engine calculates, an agent explains in plain language, and a manager approves."
        right={
          <select className="btn" value={repId} onChange={(e) => { setRepId(e.target.value); setLineId(null); setWiDeal(''); }} aria-label="Rep">
            {REPS.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        }
      />

      <div className="grid grid-cols-[minmax(0,1fr)_380px] gap-4">
        <div className="space-y-4 min-w-0">
          <Card title={`${s.rep.name} · this month`} right={<SimBadge />}>
            <div className="grid grid-cols-4 gap-4">
              <Stat label="Disbursed" value={formatINR(s.disbursed)} sub={`quota ${formatINR(s.rep.quota)}`} />
              <Stat label="Attainment" value={pct(s.attainment)} tone={s.attainment >= 1 ? '#15803D' : '#B45309'} />
              <Stat label="Earned (approved)" value={formatINR(s.earned)} tone="#0F766E" sub={s.pending ? `+ ${formatINR(s.pending)} pending approval` : undefined} />
              <Stat label="Projected (committed deals)" value={formatINR(s.projected)} sub="if commits close" />
            </div>
            <div className="mt-3 h-2 rounded-full bg-line overflow-hidden relative">
              <div className="h-full bg-accent transition-all" style={{ width: `${Math.min(100, s.attainment * 100)}%` }} />
            </div>
            <div className="flex justify-between text-xs text-muted mt-1"><span>0%</span><span>Accelerator unlocks at 100%</span></div>
          </Card>

          <Card title="Statement · rules engine output">
            {s.lines.length === 0 ? (
              <p className="text-[13px] text-muted">No won deals yet this month.</p>
            ) : (
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="text-left text-xs text-muted">
                    <th className="py-2 font-medium">Deal</th><th className="py-2 font-medium text-right">Base</th><th className="py-2 font-medium text-right">Accelerator</th>
                    <th className="py-2 font-medium text-right">Concession adj.</th><th className="py-2 font-medium text-right">Total</th><th className="py-2 font-medium pl-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {[...s.lines, ...s.projectedLines].map((l) => (
                    <tr key={l.deal.id} onClick={() => l.status !== 'Projected' && setLineId(l.deal.id)} className={`border-t border-line ${l.status === 'Projected' ? 'text-muted' : 'cursor-pointer hover:bg-bg'} ${line?.deal.id === l.deal.id ? 'bg-accent-soft/30' : ''}`}>
                      <td className="py-2 pr-2">
                        <span className="font-medium">{l.deal.company}</span>
                        {l.deal.demo && <span className="chip bg-accent text-white ml-2" style={{ fontSize: 11 }}>Demo lead</span>}
                        <div className="text-xs text-muted tnum">{formatINR(l.deal.ask)} · concession {l.deal.concessionPct ?? 0}%</div>
                      </td>
                      <td className="py-2 text-right tnum">{formatINR(l.base)}</td>
                      <td className="py-2 text-right tnum">{l.accelerator ? `+${formatINR(l.accelerator)}` : '—'}</td>
                      <td className={`py-2 text-right tnum ${l.concessionAdj ? 'text-bad' : ''}`}>{l.concessionAdj ? formatINR(l.concessionAdj) : '—'}</td>
                      <td className="py-2 text-right tnum font-semibold">{formatINR(l.total)}</td>
                      <td className="py-2 pl-3">
                        <span className={`chip ${l.status === 'Approved' ? 'bg-[#DCFCE7] text-ok' : l.status === 'Pending approval' ? 'bg-[#FEF3C7] text-human' : 'bg-bg text-muted border border-line'}`}>{l.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {repId === 'priya' && !s.lines.some((l) => l.deal.demo) && (
              <p className="text-xs text-muted mt-2">Menon Agro Traders appears here once Priya marks it Closed-Won in the simulation. Its payout stays pending until Arjun Rao approves it in the Inbox.</p>
            )}
          </Card>

          <Card title="Team">
            <table className="w-full text-[13px]">
              <thead><tr className="text-left text-xs text-muted"><th className="py-2 font-medium">Rep</th><th className="py-2 font-medium text-right">Attainment</th><th className="py-2 font-medium text-right">Earned</th><th className="py-2 font-medium text-right">Pending</th><th className="py-2 font-medium text-right">Projected</th></tr></thead>
              <tbody>
                {[...all].sort((a, b) => b.attainment - a.attainment).map((x) => (
                  <tr key={x.rep.id} onClick={() => setRepId(x.rep.id)} className={`border-t border-line cursor-pointer hover:bg-bg ${x.rep.id === repId ? 'bg-accent-soft/30' : ''}`}>
                    <td className="py-1.5 font-medium">{x.rep.name}</td>
                    <td className="py-1.5 text-right tnum">{pct(x.attainment)}</td>
                    <td className="py-1.5 text-right tnum">{formatINR(x.earned)}</td>
                    <td className="py-1.5 text-right tnum text-muted">{x.pending ? formatINR(x.pending) : '—'}</td>
                    <td className="py-1.5 text-right tnum text-muted">{formatINR(x.projected)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>

        <aside className="space-y-4">
          <Card title="Plain-language explanation" right={<Illustrative />}>
            {line ? (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-1.5"><ActorTag actor="agent" /><span className="text-xs text-muted">explains</span><ActorTag actor="rule" /><span className="text-xs text-muted">calculates</span><ActorTag actor="human" /><span className="text-xs text-muted">approves</span></div>
                <p className="text-[13px] leading-relaxed">{explain(line, s.rep.name)}</p>
                <p className="text-xs text-muted">Every figure above is read from the rules engine. The agent cannot change a number, only describe it.</p>
              </div>
            ) : (
              <p className="text-[13px] text-muted">Select a statement line.</p>
            )}
          </Card>

          <Card title="What if I concede?">
            {wi && wiResult && wiZero ? (
              <div className="space-y-3 text-[13px]">
                <select className="btn w-full" value={wi.deal.id} onChange={(e) => setWiDeal(e.target.value)} aria-label="Open deal">
                  {candidates.map((l) => <option key={l.deal.id} value={l.deal.id}>{l.deal.company} · {formatINR(l.deal.ask)}</option>)}
                </select>
                <label className="block">
                  <span className="flex justify-between"><span>Concession</span><span className="tnum font-medium">{wiPct}%</span></span>
                  <input type="range" min={0} max={15} value={wiPct} onChange={(e) => setWiPct(Number(e.target.value))} className="w-full accent-[#0F766E]" />
                </label>
                <div className="flex justify-between"><span className="text-muted">Payout at 0%</span><span className="tnum">{formatINR(wiZero.total)}</span></div>
                <div className="flex justify-between font-medium"><span>Payout at {wiPct}%</span><span className={`tnum ${wiResult.total < wiZero.total ? 'text-bad' : ''}`}>{formatINR(wiResult.total)}</span></div>
                {wiPct > COMP_PLAN.repAuthorityPct && (
                  <Callout tone="warn">
                    <Lock size={12} className="inline mr-1" />Above {COMP_PLAN.repAuthorityPct}% needs approval ({wiPct > 10 ? 'regional head' : 'sales head'}) and costs {formatINR(wiZero.total - wiResult.total)} in commission. The plan makes margin and incentive point the same way.
                  </Callout>
                )}
              </div>
            ) : (
              <p className="text-[13px] text-muted">No open deals for this rep.</p>
            )}
          </Card>

          <Card title={COMP_PLAN.name}>
            <ul className="space-y-1.5 text-[13px] list-disc pl-4">
              {COMP_PLAN.rules.map((r) => <li key={r}>{r}</li>)}
            </ul>
            <p className="text-xs text-muted mt-2">Plan values are assumptions in <code>data/org.ts</code>.</p>
          </Card>
        </aside>
      </div>
    </div>
  );
}
