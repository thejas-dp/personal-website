import { useMemo, useState } from 'react';
import { formatINR } from '../../config/scenario';
import { REPS, ZONES, type Rep, type Deal } from '../../data/org';
import { useDeals } from '../../sim/intel';
import { ActorTag, Card, Illustrative } from '../../components/ui';
import { ModuleHeader, pct } from './common';

interface Signal {
  kind: 'strength' | 'watch';
  text: string;
  rule: string;
}

// Deterministic signals: rules detect, an agent drafts the coaching note, the manager decides what to say.
function signals(r: Rep, deals: Deal[]): Signal[] {
  const mine = deals.filter((d) => d.rep === r.id);
  const won = mine.filter((d) => d.status === 'won').reduce((s, d) => s + d.ask, 0);
  const stalled = mine.filter((d) => d.status === 'open' && d.idleDays >= 5);
  const out: Signal[] = [];
  if (r.firstResponseMin > 30) out.push({ kind: 'watch', text: `Median first response ${r.firstResponseMin} min`, rule: 'First response > 30 min' });
  if (r.concessionRate > 0.25) out.push({ kind: 'watch', text: `${pct(r.concessionRate)} of proposals end above 5% concession`, rule: 'Concession rate > 25%' });
  if (stalled.length) out.push({ kind: 'watch', text: `${stalled.length} deal${stalled.length > 1 ? 's' : ''} idle 5+ days (${stalled.map((d) => d.company).join(', ')})`, rule: 'Idle ≥ 5 days' });
  if (r.openLeads / r.capacity > 0.9) out.push({ kind: 'watch', text: `At ${r.openLeads}/${r.capacity} capacity`, rule: 'Load > 90%' });
  if (won / r.quota >= 1) out.push({ kind: 'strength', text: `${pct(won / r.quota)} of quota disbursed`, rule: 'Attainment ≥ 100%' });
  if (r.firstResponseMin <= 10) out.push({ kind: 'strength', text: `Fast first response (${r.firstResponseMin} min)`, rule: 'First response ≤ 10 min' });
  if (r.concessionRate < 0.1) out.push({ kind: 'strength', text: `Holds price: ${pct(r.concessionRate)} concession rate`, rule: 'Concession rate < 10%' });
  return out;
}

function note(r: Rep, s: Signal[], deals: Deal[]) {
  const first = r.name.split(' ')[0];
  const watch = s.filter((x) => x.kind === 'watch');
  const strong = s.filter((x) => x.kind === 'strength');
  if (!watch.length) return `${first} is on track. Ask what is working (${strong.map((x) => x.text.toLowerCase()).join('; ')}) and whether it can be shared with the zone.`;
  const lines = [`Start with what is going well: ${strong.length ? strong[0].text.toLowerCase() : 'consistent activity'}.`];
  for (const w of watch) {
    if (w.rule.startsWith('First')) lines.push('On response time: try letting the outreach agent draft at “Draft & confirm” so the first touch goes out within minutes, and review the drafts together for a week.');
    if (w.rule.startsWith('Concession')) lines.push('On concessions: walk through the last two deals that went above 5%. Did the customer push, or did we offer first? The comp plan now reflects the margin cost.');
    if (w.rule.startsWith('Idle')) {
      const top = deals.filter((d) => d.rep === r.id && d.idleDays >= 5).sort((a, b) => b.ask - a.ask)[0];
      lines.push(`On stalled deals: agree one next step for ${top?.company ?? 'the oldest deal'} (${top ? formatINR(top.ask) : ''}) today, or move it to nurture so capacity frees up.`);
    }
    if (w.rule.startsWith('Load')) lines.push('On load: ask the manager to pause routing for a few days; the routing rule can cap new leads.');
  }
  return lines.join(' ');
}

export default function Coaching() {
  const deals = useDeals();
  const rows = useMemo(() => REPS.map((r) => ({ r, s: signals(r, deals) })), [deals]);
  const [sel, setSel] = useState(rows.find((x) => x.s.some((y) => y.kind === 'watch'))?.r.id ?? 'priya');
  const cur = rows.find((x) => x.r.id === sel)!;

  return (
    <div className="px-8 py-7 space-y-5 max-w-[1600px] mx-auto">
      <ModuleHeader title="Coaching" sub="For managers: rules spot the pattern, an agent drafts a talking point, the manager decides what to say. No rep scoring." />
      <div className="grid grid-cols-[minmax(0,1fr)_420px] gap-5">
        <Card title="Signals by rep">
          <table className="w-full text-[13px]">
            <thead><tr className="text-left text-xs text-muted"><th className="py-2 font-medium">Rep</th><th className="py-2 font-medium">Strengths</th><th className="py-2 font-medium">Worth a conversation</th></tr></thead>
            <tbody>
              {rows.map(({ r, s }) => (
                <tr key={r.id} onClick={() => setSel(r.id)} className={`border-t border-line align-top cursor-pointer hover:bg-bg ${sel === r.id ? 'bg-accent-soft/30' : ''}`}>
                  <td className="py-2 pr-2">
                    <button className="font-medium text-left" onClick={() => setSel(r.id)}>{r.name}</button>
                    <div className="text-xs text-muted">{ZONES.find((z) => z.id === r.zone)?.label}</div>
                  </td>
                  <td className="py-2 pr-2 text-xs">{s.filter((x) => x.kind === 'strength').map((x) => <div key={x.rule} className="text-ok">{x.text}</div>)}</td>
                  <td className="py-2 text-xs">{s.filter((x) => x.kind === 'watch').map((x) => <div key={x.rule} className="text-warn">{x.text}</div>)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <aside className="space-y-5">
          <Card title={`Talking points · ${cur.r.name}`} right={<Illustrative />}>
            <div className="flex items-center gap-1.5 mb-2"><ActorTag actor="rule" size="sm" /><span className="text-xs text-muted">detects</span><ActorTag actor="agent" size="sm" /><span className="text-xs text-muted">drafts</span><ActorTag actor="human" size="sm" /><span className="text-xs text-muted">decides</span></div>
            <p className="text-[13px] leading-relaxed">{note(cur.r, cur.s, deals)}</p>
          </Card>
          <Card title="Rules that fired">
            <ul className="space-y-1 text-[13px]">
              {cur.s.map((x) => <li key={x.rule} className="flex justify-between gap-2"><span className="text-muted">{x.rule}</span><span className={x.kind === 'watch' ? 'text-warn' : 'text-ok'}>{x.kind === 'watch' ? 'watch' : 'strength'}</span></li>)}
            </ul>
            <p className="text-xs text-muted mt-2">Thresholds are assumptions. Rep metrics are simulated.</p>
          </Card>
        </aside>
      </div>
    </div>
  );
}
