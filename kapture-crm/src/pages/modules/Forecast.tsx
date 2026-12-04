import { useMemo, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { STAGES } from '../../config/constants';
import { formatINR } from '../../config/scenario';
import { predict, repById, totals, useDeals, useZoneForecast, zoneLabel, type ForecastRow } from '../../sim/intel';
import { Callout, Card, Illustrative, SimBadge } from '../../components/ui';
import { ModuleHeader, pct } from './common';

const SERIES = [
  { key: 'actual', label: 'Actual closed', color: '#0F766E', note: 'Disbursed or won this month' },
  { key: 'committed', label: 'Human-committed', color: '#B45309', note: 'Won + deals reps have committed' },
  { key: 'predicted', label: 'AI-predicted', color: '#6D28D9', note: 'Simulated model with visible drivers' },
] as const;

function ZoneBars({ rows }: { rows: ForecastRow[] }) {
  const max = Math.max(...rows.map((r) => Math.max(r.quota, r.committed, r.predicted)));
  return (
    <div className="space-y-5">
      {rows.map((r) => (
        <div key={r.key}>
          <div className="flex justify-between text-[13px] mb-1">
            <span className="font-medium">{r.label}</span>
            <span className="text-muted tnum">quota {formatINR(r.quota)} · {pct(r.actual / r.quota)} attained</span>
          </div>
          <div className="space-y-1">
            {SERIES.map((s) => (
              <div key={s.key} className="flex items-center gap-2">
                <div className="relative h-3 flex-1 bg-bg rounded-sm overflow-hidden">
                  <div className="absolute inset-y-0 left-0 rounded-sm transition-all duration-500" style={{ width: `${(r[s.key] / max) * 100}%`, background: s.color }} />
                  <div className="absolute inset-y-0 w-px bg-ink" style={{ left: `${(r.quota / max) * 100}%` }} title="Quota" />
                </div>
                <span className="w-24 text-right text-xs tnum">{formatINR(r[s.key])}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
      <div className="flex gap-5 text-xs text-muted pt-1">
        {SERIES.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />{s.label}</span>
        ))}
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-px bg-ink" />Quota</span>
      </div>
    </div>
  );
}

export default function Forecast() {
  const deals = useDeals();
  const rows = useZoneForecast();
  const t = totals(rows);
  const open = useMemo(
    () => deals.filter((d) => d.status === 'open').map((d) => ({ d, ...predict(d) })).sort((a, b) => b.d.ask * b.p - a.d.ask * a.p),
    [deals],
  );
  const atRisk = open.filter((x) => x.d.committed && x.p < 0.5);
  const [sel, setSel] = useState<string | null>(null);
  const selected = open.find((x) => x.d.id === (sel ?? open[0]?.d.id));

  return (
    <div className="px-8 py-7 space-y-5 max-w-[1600px] mx-auto">
      <ModuleHeader title="Forecast" sub="Three numbers, kept separate so trust can be audited. The AI number never overwrites the human commit." />

      <div className="grid grid-cols-4 gap-5">
        {SERIES.map((s) => (
          <div key={s.key} className="card p-4">
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-muted">{s.label}</span>
              {s.key === 'predicted' ? <Illustrative /> : <SimBadge />}
            </div>
            <div className="text-[28px] font-semibold tnum mt-1" style={{ color: s.color }}>{formatINR(t[s.key])}</div>
            <div className="text-xs text-muted">{s.note} · {pct(t[s.key] / t.quota)} of quota</div>
          </div>
        ))}
        <div className="card p-4">
          <span className="text-[13px] text-muted">Commit vs AI gap</span>
          <div className={`text-[28px] font-semibold tnum mt-1 ${t.committed - t.predicted > 0 ? 'text-warn' : 'text-ok'}`}>{formatINR(t.committed - t.predicted)}</div>
          <div className="text-xs text-muted">{atRisk.length} committed deals the model rates below 50%</div>
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-5">
        <Card title="By zone" right={<SimBadge />}>
          <ZoneBars rows={rows} />
        </Card>

        <Card title="Commits the model doubts">
          {atRisk.length === 0 ? (
            <p className="text-[13px] text-muted">Every committed deal is rated 50% or higher.</p>
          ) : (
            <ul className="space-y-2">
              {atRisk.map(({ d, p, drivers }) => (
                <li key={d.id} className="rounded-lg border border-line p-3 text-[13px]">
                  <div className="flex items-center gap-2">
                    <AlertTriangle size={14} className="text-warn" />
                    <span className="font-medium flex-1">{d.company}{d.demo && <span className="chip bg-accent text-white ml-2" style={{ fontSize: 11 }}>Demo lead</span>}</span>
                    <span className="tnum text-muted">{formatINR(d.ask)} · {pct(p)}</span>
                  </div>
                  <div className="text-xs text-muted mt-1">{repById(d.rep).name} · {zoneLabel(d.zone)} · {drivers.slice(1).map((x) => x.label).join(' · ')}</div>
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs text-muted mt-3">The manager sees both numbers and the reasons, then decides. Nothing here changes the rep’s commit.</p>
        </Card>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_360px] gap-5">
        <Card title="Open deals by expected value">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-xs text-muted">
                <th className="py-2 font-medium">Deal</th><th className="py-2 font-medium">Zone · Rep</th><th className="py-2 font-medium">Stage</th>
                <th className="py-2 font-medium">Committed</th><th className="py-2 font-medium text-right">AI probability</th><th className="py-2 font-medium text-right">Expected</th>
              </tr>
            </thead>
            <tbody>
              {open.map(({ d, p }) => (
                <tr key={d.id} onClick={() => setSel(d.id)} className={`border-t border-line cursor-pointer hover:bg-bg ${selected?.d.id === d.id ? 'bg-accent-soft/30' : ''}`}>
                  <td className="py-2 pr-2 font-medium">
                    <button className="text-left" onClick={() => setSel(d.id)}>{d.company}</button>
                    {d.demo && <span className="chip bg-accent text-white ml-2" style={{ fontSize: 11 }}>Demo</span>}
                  </td>
                  <td className="py-2 pr-2 text-muted">{zoneLabel(d.zone)} · {repById(d.rep).name}</td>
                  <td className="py-2 pr-2 text-muted">{STAGES.find((s) => s.id === d.stage)?.short}</td>
                  <td className="py-2 pr-2">{d.committed ? 'Yes' : <span className="text-muted">No</span>}</td>
                  <td className="py-2 pr-2 text-right tnum">{pct(p)}</td>
                  <td className="py-2 text-right tnum">{formatINR(d.ask * p)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card title="Why the model says this" right={<Illustrative />}>
          {selected ? (
            <div className="space-y-3 text-[13px]">
              <div>
                <div className="font-medium">{selected.d.company}</div>
                <div className="text-xs text-muted">{formatINR(selected.d.ask)} · predicted {pct(selected.p)}</div>
              </div>
              <ul className="space-y-1.5">
                {selected.drivers.map((x, i) => (
                  <li key={x.label} className="flex justify-between gap-3">
                    <span className="text-muted">{x.label}</span>
                    <span className={`tnum font-medium ${i === 0 ? '' : 'text-bad'}`}>{i === 0 ? pct(x.effect) + ' base' : `${Math.round(x.effect * 100)}%`}</span>
                  </li>
                ))}
              </ul>
              <Callout>Every driver is listed with its weight. A real model would be trained on your closed deals; here the weights are stated assumptions.</Callout>
            </div>
          ) : (
            <p className="text-[13px] text-muted">Select a deal.</p>
          )}
        </Card>
      </div>
    </div>
  );
}
