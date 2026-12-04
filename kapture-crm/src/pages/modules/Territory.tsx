import { useMemo, useState } from 'react';
import { STAGES } from '../../config/constants';
import { formatINR } from '../../config/scenario';
import { REPS, ZONES, type ZoneId } from '../../data/org';
import { useDeals, useZoneForecast } from '../../sim/intel';
import { Card, SimBadge } from '../../components/ui';
import { ModuleHeader, Stat, pct } from './common';

export default function Territory() {
  const deals = useDeals();
  const fc = useZoneForecast();
  const [zone, setZone] = useState<ZoneId | 'all'>('all');

  const zoneStats = useMemo(
    () =>
      ZONES.map((z) => {
        const ds = deals.filter((d) => d.zone === z.id);
        const won = ds.filter((d) => d.status === 'won');
        const lost = ds.filter((d) => d.status === 'lost');
        const open = ds.filter((d) => d.status === 'open');
        const f = fc.find((r) => r.key === z.id)!;
        return {
          z,
          pipeline: open.reduce((s, d) => s + d.ask, 0),
          winRate: won.length / Math.max(1, won.length + lost.length),
          attainment: f.actual / f.quota,
          blockers: open.filter((d) => d.blocker).length,
          openCount: open.length,
        };
      }),
    [deals, fc],
  );

  const heat = useMemo(() => {
    const open = deals.filter((d) => d.status === 'open');
    const max = Math.max(1, ...ZONES.flatMap((z) => STAGES.map((s) => open.filter((d) => d.zone === z.id && d.stage === s.id).reduce((a, d) => a + d.ask, 0))));
    return { open, max };
  }, [deals]);

  const reps = REPS.filter((r) => zone === 'all' || r.zone === zone);

  return (
    <div className="px-8 py-7 space-y-5 max-w-[1600px] mx-auto">
      <ModuleHeader
        title="Territory & Performance"
        sub="Zonal breakdown of the same pipeline: where value sits, where it is stuck, and which reps are near capacity."
        right={
          <div className="flex rounded-md border border-line overflow-hidden" role="radiogroup" aria-label="Zone filter">
            {(['all', ...ZONES.map((z) => z.id)] as const).map((z) => (
              <button key={z} role="radio" aria-checked={zone === z} onClick={() => setZone(z)} className={`px-3 py-1.5 text-xs font-medium ${zone === z ? 'bg-ink text-white' : 'bg-white hover:bg-bg'}`}>
                {z === 'all' ? 'All zones' : ZONES.find((x) => x.id === z)?.label}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid grid-cols-4 gap-5">
        {zoneStats.map((s) => (
          <button key={s.z.id} onClick={() => setZone(s.z.id)} className={`card p-4 text-left space-y-3 ${zone === s.z.id ? 'ring-2 ring-accent' : ''}`}>
            <div>
              <div className="font-semibold">{s.z.label}</div>
              <div className="text-xs text-muted truncate">{s.z.head} · {s.z.cities}</div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Stat label="Attainment" value={pct(s.attainment)} tone={s.attainment >= 0.8 ? '#15803D' : s.attainment >= 0.5 ? '#B45309' : '#B91C1C'} />
              <Stat label="Open pipeline" value={formatINR(s.pipeline)} sub={`${s.openCount} deals`} />
              <Stat label="Win rate" value={pct(s.winRate)} />
              <Stat label="Blocked deals" value={String(s.blockers)} tone={s.blockers > 1 ? '#B45309' : undefined} />
            </div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-5">
        <Card title="Where open value sits · zone × stage" right={<SimBadge />}>
          <table className="w-full text-xs">
            <thead>
              <tr>
                <th />
                {STAGES.slice(0, 6).map((s) => <th key={s.id} className="py-1.5 font-medium text-muted">{s.short}</th>)}
              </tr>
            </thead>
            <tbody>
              {ZONES.map((z) => (
                <tr key={z.id}>
                  <th className="text-left pr-2 py-1 font-medium text-[13px]">{z.label}</th>
                  {STAGES.slice(0, 6).map((s) => {
                    const ds = heat.open.filter((d) => d.zone === z.id && d.stage === s.id);
                    const v = ds.reduce((a, d) => a + d.ask, 0);
                    const a = v / heat.max;
                    return (
                      <td key={s.id} className="p-0.5">
                        <div
                          className="h-12 rounded grid place-items-center tnum"
                          style={{ background: v ? `rgba(15,118,110,${0.12 + a * 0.75})` : '#F7F7F5', color: a > 0.5 ? 'white' : '#1A1A18' }}
                          title={ds.map((d) => d.company).join(', ') || 'No open deals'}
                        >
                          {v ? <span>{formatINR(v)}<br /><span className="opacity-75">{ds.length} deal{ds.length > 1 ? 's' : ''}</span></span> : '·'}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-xs text-muted mt-2">Hover a cell to see the deals. Darker means more open value.</p>
        </Card>

        <Card title={`Reps${zone === 'all' ? '' : ` · ${ZONES.find((z) => z.id === zone)?.label}`}`}>
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-xs text-muted">
                <th className="py-2 font-medium">Rep</th><th className="py-2 font-medium">Capacity</th>
                <th className="py-2 font-medium text-right">First response</th><th className="py-2 font-medium text-right">Attainment</th>
              </tr>
            </thead>
            <tbody>
              {reps.map((r) => {
                const won = deals.filter((d) => d.rep === r.id && d.status === 'won').reduce((s, d) => s + d.ask, 0);
                const load = r.openLeads / r.capacity;
                return (
                  <tr key={r.id} className="border-t border-line">
                    <td className="py-2 pr-2">
                      <div className="font-medium">{r.name}</div>
                      <div className="text-xs text-muted">{ZONES.find((z) => z.id === r.zone)?.label}</div>
                    </td>
                    <td className="py-2 pr-2">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-24 rounded-full bg-line overflow-hidden">
                          <div className="h-full" style={{ width: `${load * 100}%`, background: load > 0.9 ? '#B91C1C' : load > 0.75 ? '#B45309' : '#0F766E' }} />
                        </div>
                        <span className="text-xs tnum text-muted">{r.openLeads}/{r.capacity}</span>
                      </div>
                    </td>
                    <td className={`py-2 pr-2 text-right tnum ${r.firstResponseMin > 30 ? 'text-warn font-medium' : ''}`}>{r.firstResponseMin} min</td>
                    <td className="py-2 text-right tnum">{pct(won / r.quota)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="text-xs text-muted mt-2">Routing rules skip reps above 90% capacity. Currently skipped: {REPS.filter((r) => r.openLeads / r.capacity > 0.9).map((r) => `${r.name} (${r.openLeads}/${r.capacity})`).join(', ') || 'none'}.</p>
        </Card>
      </div>
    </div>
  );
}
