import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { STAGES } from '../../config/constants';
import { formatINR } from '../../config/scenario';
import { can } from '../../config/personas';
import type { Deal } from '../../data/org';
import { repById } from '../../sim/intel';
import { useCrm, usePersona, useScopedDeals, useScopedReps } from '../../sim/crm';
import { AddLead } from '../../components/crm/AddLead';
import { ModuleHeader } from '../modules/common';
import { initialsOf, SampleDataControl } from './shared';

const short = (n: number) => (n >= 1e7 ? `₹${(n / 1e7).toFixed(1)} Cr` : `₹${(n / 1e5).toFixed(1)} L`);

export default function Pipeline() {
  const persona = usePersona();
  const deals = useScopedDeals();
  const reps = useScopedReps();
  const openDeal = useCrm((s) => s.openDeal);
  const [q, setQ] = useState('');
  const [rep, setRep] = useState('all');
  const [adding, setAdding] = useState(false);
  const shown = useMemo(
    () => deals.filter((d) => (rep === 'all' || d.rep === rep) && (!q || `${d.company} ${d.city}`.toLowerCase().includes(q.toLowerCase()))),
    [deals, rep, q],
  );
  const cols: { id: string; label: string; items: Deal[] }[] = [
    ...STAGES.filter((s) => s.id !== 'handoff').map((s) => ({ id: s.id, label: s.label, items: shown.filter((d) => d.status === 'open' && d.stage === s.id) })),
    { id: 'won', label: 'Won', items: shown.filter((d) => d.status === 'won' || (d.status === 'open' && d.stage === 'handoff')) },
    { id: 'lost', label: 'Lost', items: shown.filter((d) => d.status === 'lost') },
  ];
  const open = shown.filter((d) => d.status === 'open');

  return (
    <div className="px-8 py-7 space-y-4 h-full flex flex-col">
      <ModuleHeader
        title={persona?.scope === 'own' ? 'My pipeline' : 'Pipeline'}
        sub={`${open.length} open deals worth ${short(open.reduce((s, d) => s + d.ask, 0))}. Click a card to see the deal, log a call or move it to the next stage.`}
        right={
          <div className="flex items-center gap-2">
            <SampleDataControl />
            {can(persona, 'lead.create') && <button className="btn btn-primary" onClick={() => setAdding(true)}><Plus size={14} />Add lead</button>}
          </div>
        }
      />
      <div className="flex items-center gap-2">
        <label className="relative">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
          <input className="btn !pl-8 w-64 text-left" placeholder="Search business or city" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search pipeline" />
        </label>
        {reps.length > 1 && (
          <select className="btn" value={rep} onChange={(e) => setRep(e.target.value)} aria-label="Filter by rep">
            <option value="all">Everyone ({reps.length} reps)</option>
            {reps.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        )}
      </div>
      <div className="flex-1 min-h-0 grid grid-flow-col auto-cols-[minmax(232px,1fr)] gap-3 overflow-x-auto pb-2">
        {cols.map((c) => (
          <section key={c.id} className="flex flex-col min-h-0 rounded-2xl bg-[#E4E6E1]" aria-label={c.label}>
            <header className="px-3 py-2 flex items-baseline justify-between gap-2">
              <h2 className="text-[13px] font-semibold">{c.label}</h2>
              <span className="text-xs text-muted tnum">{c.items.length} · {short(c.items.reduce((s, d) => s + d.ask, 0))}</span>
            </header>
            <div className="flex-1 min-h-0 overflow-y-auto px-2 pb-2 space-y-2 max-h-[calc(100vh-290px)]">
              {c.items.map((d) => (
                <button key={d.id} onClick={() => openDeal(d.id)} className={`w-full text-left card !rounded-xl p-3 hover:border-accent ${d.demo ? 'ring-2 ring-accent/40' : ''}`}>
                  <div className="flex items-start gap-2">
                    <span className="flex-1 text-[13px] font-medium leading-snug">{d.company}</span>
                    <span className="h-6 w-6 shrink-0 rounded-full bg-bg border border-line grid place-items-center text-[10px] font-semibold text-muted" title={repById(d.rep)?.name}>{initialsOf(repById(d.rep)?.name ?? '?')}</span>
                  </div>
                  <div className="text-xs text-muted tnum mt-0.5">{formatINR(d.ask)} · {d.city}</div>
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {d.demo && <span className="chip bg-accent text-white" style={{ fontSize: 10.5 }}>Demo deal</span>}
                    {d.blocker && <span className="chip bg-[#FEF3C7] text-human max-w-full truncate block" style={{ fontSize: 10.5 }} title={d.blocker.text}>{d.blocker.text}</span>}
                    {d.status === 'open' && d.idleDays > 5 && !d.blocker && <span className="chip bg-[#FEF2F2] text-bad" style={{ fontSize: 10.5 }}>Quiet {d.idleDays} days</span>}
                  </div>
                </button>
              ))}
              {c.items.length === 0 && <p className="text-xs text-muted px-1 py-2">No deals here.</p>}
            </div>
          </section>
        ))}
      </div>
      {adding && <AddLead onClose={() => setAdding(false)} />}
    </div>
  );
}
