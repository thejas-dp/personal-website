import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { STAGES } from '../../config/constants';
import { formatINR } from '../../config/scenario';
import { BLOCKER_META, type BlockerType } from '../../data/org';
import { valueAtRiskPerDay } from '../../sim/cost';
import { repById, useDeals, zoneLabel } from '../../sim/intel';
import { Card, CostOfWaiting } from '../../components/ui';
import { ModuleHeader } from './common';

export default function Blockers() {
  const deals = useDeals();
  const blocked = deals
    .filter((d) => d.blocker && d.status !== 'lost')
    .map((d) => ({ d, perDay: valueAtRiskPerDay(d.ask, d.stage), lost: valueAtRiskPerDay(d.ask, d.stage) * d.blocker!.days }))
    .sort((a, b) => b.perDay - a.perDay);
  const types = Object.keys(BLOCKER_META) as BlockerType[];
  const totalPerDay = blocked.reduce((s, x) => s + x.perDay, 0);

  return (
    <div className="px-8 py-7 space-y-4 max-w-[1600px] mx-auto">
      <ModuleHeader title="Deal Blocker Centre" sub="Every stuck deal in one queue, ranked by what waiting costs, with the actor type that owns the unblock." />

      <div className="grid grid-cols-6 gap-3">
        <div className="card p-4 col-span-1">
          <div className="text-xs text-muted">At risk per idle day</div>
          <div className="text-[20px] font-semibold tnum text-bad">{formatINR(totalPerDay)}</div>
          <div className="text-xs text-muted">{blocked.length} blocked deals</div>
        </div>
        {types.map((t) => {
          const n = blocked.filter((x) => x.d.blocker!.type === t);
          return (
            <div key={t} className="card p-4">
              <div className="text-xs text-muted">{BLOCKER_META[t].label}</div>
              <div className="text-[20px] font-semibold tnum">{n.length}</div>
              <div className="text-xs text-muted truncate" title={BLOCKER_META[t].owner}>{BLOCKER_META[t].owner}</div>
            </div>
          );
        })}
      </div>

      <Card title="Queue · ranked by ₹ at risk per idle day">
        {blocked.length === 0 ? (
          <p className="text-[13px] text-muted">No blocked deals.</p>
        ) : (
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-xs text-muted">
                <th className="py-2 font-medium">Deal</th><th className="py-2 font-medium">Blocker</th><th className="py-2 font-medium">Who unblocks</th>
                <th className="py-2 font-medium text-right">Stuck</th><th className="py-2 font-medium text-right">At risk / day</th><th className="py-2 font-medium text-right">Lost so far</th><th />
              </tr>
            </thead>
            <tbody>
              {blocked.map(({ d, perDay, lost }) => (
                <tr key={d.id} className={`border-t border-line ${d.demo ? 'bg-accent-soft/25' : ''}`}>
                  <td className="py-2.5 pr-2">
                    <div className="font-medium">{d.company}{d.demo && <span className="chip bg-accent text-white ml-2" style={{ fontSize: 11 }}>Demo lead</span>}</div>
                    <div className="text-xs text-muted tnum">{zoneLabel(d.zone)} · {repById(d.rep).name} · {STAGES.find((s) => s.id === d.stage)?.short} · {formatINR(d.ask)}</div>
                  </td>
                  <td className="py-2.5 pr-2">
                    <span className="chip bg-[#FEF3C7] text-human mr-1">{BLOCKER_META[d.blocker!.type].label}</span>
                    <div className="text-xs text-muted mt-0.5">{d.blocker!.text}</div>
                  </td>
                  <td className="py-2.5 pr-2 text-muted">{BLOCKER_META[d.blocker!.type].owner}</td>
                  <td className="py-2.5 text-right tnum">{d.blocker!.days}d</td>
                  <td className="py-2.5 text-right"><CostOfWaiting value={perDay} compact /></td>
                  <td className="py-2.5 text-right tnum text-muted">{formatINR(lost)}</td>
                  <td className="py-2.5 pl-3 text-right">
                    {d.demo ? <Link to={d.blocker!.type === 'approval' ? '/inbox' : '/lead'} className="btn !py-1">Open <ArrowRight size={13} /></Link> : <span className="text-xs text-muted">read-only</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="text-xs text-muted mt-3">At-risk figures use the same cost-of-waiting rule as Lead 360: value × stage probability × idle decay. Assumptions.</p>
      </Card>
    </div>
  );
}
