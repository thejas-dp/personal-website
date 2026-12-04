import { Link } from 'react-router-dom';
import { Check, ShieldAlert } from 'lucide-react';
import { formatINR } from '../../config/scenario';
import { repById, useDeals, zoneLabel } from '../../sim/intel';
import { ActorTag, Callout, Card } from '../../components/ui';
import { ModuleHeader, Stat } from './common';

export default function Onboarding() {
  const deals = useDeals();
  const won = deals.filter((d) => d.status === 'won' && d.onboarding);
  const accepted = won.filter((d) => d.onboarding!.acceptedDay !== undefined);
  const blocked = won.filter((d) => d.onboarding!.packet === 'incomplete');
  const waiting = won.filter((d) => d.onboarding!.packet === 'complete' && d.onboarding!.acceptedDay === undefined);
  const avg = accepted.length ? accepted.reduce((s, d) => s + d.onboarding!.acceptedDay!, 0) / accepted.length : 0;

  return (
    <div className="px-8 py-7 space-y-5 max-w-[1600px] mx-auto">
      <ModuleHeader title="Onboarding Queue" sub="Won deals arrive with a packet built from the record. A rule blocks incomplete packets; a named person accepts complete ones." />

      <div className="grid grid-cols-4 gap-5">
        <div className="card p-4"><Stat label="Won deals in handoff" value={String(won.length)} /></div>
        <div className="card p-4"><Stat label="Blocked by completeness gate" value={String(blocked.length)} tone={blocked.length ? '#B91C1C' : undefined} /></div>
        <div className="card p-4"><Stat label="Awaiting owner acceptance" value={String(waiting.length)} tone={waiting.length ? '#B45309' : undefined} /></div>
        <div className="card p-4"><Stat label="Avg days to acceptance" value={avg.toFixed(1)} sub="simulated" /></div>
      </div>

      <Card title="Packets">
        <table className="w-full text-[13px]">
          <thead>
            <tr className="text-left text-xs text-muted">
              <th className="py-2 font-medium">Customer</th><th className="py-2 font-medium">Sold by</th><th className="py-2 font-medium">Concession</th>
              <th className="py-2 font-medium">Completeness gate</th><th className="py-2 font-medium">Onboarding owner</th><th className="py-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {won.map((d) => {
              const o = d.onboarding!;
              return (
                <tr key={d.id} className={`border-t border-line align-top ${d.demo ? 'bg-accent-soft/25' : ''}`}>
                  <td className="py-2.5 pr-2">
                    <div className="font-medium">{d.company}{d.demo && <span className="chip bg-accent text-white ml-2" style={{ fontSize: 11 }}>Demo lead</span>}</div>
                    <div className="text-xs text-muted tnum">{d.city} · {formatINR(d.ask)}</div>
                  </td>
                  <td className="py-2.5 pr-2 text-muted">{repById(d.rep).name} · {zoneLabel(d.zone)}</td>
                  <td className="py-2.5 pr-2 tnum">{d.concessionPct ?? 0}%</td>
                  <td className="py-2.5 pr-2">
                    {o.packet === 'complete' ? (
                      <span className="inline-flex items-center gap-1 text-ok"><Check size={14} />Complete</span>
                    ) : (
                      <span className="text-bad"><span className="inline-flex items-center gap-1"><ShieldAlert size={14} />Blocked</span><span className="block text-xs">{o.missing}</span></span>
                    )}
                  </td>
                  <td className="py-2.5 pr-2">{o.owner}</td>
                  <td className="py-2.5">
                    {o.acceptedDay !== undefined ? (
                      <span className="chip bg-[#DCFCE7] text-ok">Accepted · day {o.acceptedDay}</span>
                    ) : o.packet === 'complete' ? (
                      <span className="chip bg-[#FEF3C7] text-human">Awaiting acceptance</span>
                    ) : (
                      <span className="chip bg-[#FEE2E2] text-bad">Returned to sales</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!won.some((d) => d.demo) && <p className="text-xs text-muted mt-2">Menon Agro Traders joins this queue when the simulation reaches Closed-Won. <Link to="/lead" className="text-accent underline">Play it on Lead 360</Link>.</p>}
      </Card>

      <div className="grid grid-cols-3 gap-5">
        <Callout><span className="inline-flex gap-1.5 items-center mb-1"><ActorTag actor="agent" size="sm" /></span><br />Compiles the packet: commitments, concession terms, documents, risks.</Callout>
        <Callout><span className="inline-flex gap-1.5 items-center mb-1"><ActorTag actor="rule" size="sm" /></span><br />Blocks the handoff if any commitment lacks an owner or a document is missing.</Callout>
        <Callout><span className="inline-flex gap-1.5 items-center mb-1"><ActorTag actor="human" size="sm" /></span><br />The onboarding owner accepts, and accountability moves to a named person. Support context is seeded (illustrative stub).</Callout>
      </div>
    </div>
  );
}
