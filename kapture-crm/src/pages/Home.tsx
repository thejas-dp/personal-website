import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { STAGES } from '../config/constants';
import { formatINR, scenario } from '../config/scenario';
import { FORECAST, OTHER_LEADS } from '../data/pipeline';
import { totals, useZoneForecast } from '../sim/intel';
import { valueAtRiskPerDay } from '../sim/cost';
import { useBlocked, useRecord } from '../sim/hooks';
import { useSim } from '../sim/store';
import { ActorTag, Card, CostOfWaiting, Illustrative, SimBadge } from '../components/ui';

export default function Home() {
  const rec = useRecord();
  const blocked = useBlocked();
  const { events, cursor } = useSim();
  const next = events[cursor];
  const demoAction =
    blocked?.kind === 'task'
      ? blocked.event.inboxTask?.ask ?? ''
      : blocked?.kind === 'gate'
        ? blocked.reason
        : next
          ? `No action needed. Next: ${next.title.toLowerCase()}`
          : 'Onboarding underway';

  const rows = [
    { id: rec.id, company: rec.name, city: scenario.lead.city, loanAsk: rec.loanAsk, stage: rec.stage, idleDays: 0, nextAction: demoAction, demo: true },
    ...OTHER_LEADS.map((l) => ({ ...l, demo: false })),
  ]
    .map((r) => ({ ...r, risk: valueAtRiskPerDay(r.loanAsk, r.stage) }))
    .sort((a, b) => b.risk - a.risk);

  const fc = totals(useZoneForecast());
  const ticker = events.slice(0, cursor).slice(-5).reverse();

  return (
    <div className="p-5 space-y-4 max-w-[1600px] mx-auto">
      <section className="card p-6">
        <div className="label mb-2">The thesis</div>
        <p className="text-[28px] leading-tight font-semibold max-w-4xl">{scenario.thesis}</p>
        <p className="text-[13px] text-muted mt-3">One fictional lead, from capture to onboarding handoff. {scenario.vertical}.</p>
        <Link to="/lead" className="btn btn-primary mt-4">Open the demo lead <ArrowRight size={14} /></Link>
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)_340px] gap-4">
        <Card title="Today’s brief · ranked by ₹ at risk per idle day" right={<SimBadge text="Rule-ranked" />}>
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-xs text-muted">
                <th className="py-2 font-medium">Lead</th>
                <th className="py-2 font-medium">Stage</th>
                <th className="py-2 font-medium">Next best action</th>
                <th className="py-2 font-medium text-right">At risk / idle day</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className={`border-t border-line ${r.demo ? 'bg-accent-soft/25' : ''}`}>
                  <td className="py-2.5 pr-3">
                    <div className="font-medium">{r.company}{r.demo && <span className="chip bg-accent text-white ml-2" style={{ fontSize: 11 }}>Demo lead</span>}</div>
                    <div className="text-xs text-muted tnum">{r.city} · {formatINR(r.loanAsk)} · idle {r.idleDays}d</div>
                  </td>
                  <td className="py-2.5 pr-3 text-muted">{STAGES.find((s) => s.id === r.stage)?.label}</td>
                  <td className="py-2.5 pr-3 max-w-md">{r.nextAction}</td>
                  <td className="py-2.5 text-right"><CostOfWaiting value={r.risk} compact /></td>
                  <td className="py-2.5 pl-3 text-right">
                    {r.demo ? (
                      <Link to={blocked?.kind === 'task' ? '/inbox' : '/lead'} className="btn !py-1">Go <ArrowRight size={13} /></Link>
                    ) : (
                      <span className="text-xs text-muted" title="Static pipeline lead for context">read-only</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <div className="space-y-4">
          <Card title="Forecast this month" right={<SimBadge />}>
            <div className="space-y-2">
              {FORECAST.items.map((f) => (
                <div key={f.key} className="flex items-baseline justify-between" title={f.hint}>
                  <span className="text-[13px] text-muted">{f.label}</span>
                  <span className="tnum font-semibold text-[16px]">{formatINR(fc[f.key])}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted mt-2">{FORECAST.note} <Link to="/forecast" className="text-accent underline">By zone</Link></p>
          </Card>
          <Card title="Agent activity">
            {ticker.length === 0 ? (
              <p className="text-[13px] text-muted">Quiet. Press Play to start the demo lead.</p>
            ) : (
              <ul className="space-y-2">
                {ticker.map((e) => (
                  <li key={e.id} className="text-[13px] flex gap-2 items-start enter">
                    <ActorTag actor={e.actor} size="sm" />
                    <span className="flex-1">{e.title}</span>
                    {e.illustrative && <Illustrative />}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
