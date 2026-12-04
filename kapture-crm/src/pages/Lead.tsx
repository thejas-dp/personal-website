import { usePersona } from '../sim/crm';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Check, ChevronDown, ShieldAlert, Zap } from 'lucide-react';
import { STAGES, LEVEL_LABELS } from '../config/constants';
import { formatINR, scenario } from '../config/scenario';
import { useSim } from '../sim/store';
import { useBlocked, useRecord, useRisk } from '../sim/hooks';
import type { Actor, AppliedMeta, SimEvent } from '../sim/types';
import { ActorTag, Card, ConfidenceBar, CostOfWaiting, Illustrative, Popover } from '../components/ui';
import { BreakIt } from '../components/lead/BreakIt';
import { branchById } from '../data/branches';
import { Coins, GitFork, PackageCheck } from 'lucide-react';

function StageTracker({ stage, done }: { stage: string; done: boolean }) {
  const idx = STAGES.findIndex((s) => s.id === stage);
  return (
    <ol className="flex items-center gap-1" aria-label="Lifecycle stage">
      {STAGES.map((s, i) => {
        const complete = i < idx || (done && i === idx);
        const current = i === idx && !done;
        return (
          <li key={s.id} className="flex items-center gap-1 flex-1 min-w-0">
            <div className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap ${current ? 'bg-accent text-white' : complete ? 'bg-accent-soft/70 text-accent' : 'bg-bg text-muted border border-line'}`} aria-current={current ? 'step' : undefined}>
              {complete && <Check size={12} aria-hidden />}
              {s.label}
            </div>
            {i < STAGES.length - 1 && <div className={`h-px flex-1 ${i < idx ? 'bg-accent' : 'bg-line'}`} />}
          </li>
        );
      })}
    </ol>
  );
}

export function NextBestAction() {
  const blocked = useBlocked();
  const { cursor, events, playing } = useSim();
  const next = events[cursor];
  if (!next)
    return <p className="text-[13px]">Journey complete. Onboarding owns the customer; every promise travelled with the packet.</p>;
  if (blocked?.kind === 'gate')
    return (
      <div className="text-[13px] space-y-2">
        <p className="font-medium text-bad flex gap-1.5"><ShieldAlert size={15} className="shrink-0 mt-0.5" />{blocked.reason}</p>
        <p className="text-muted">Fix the packet, then the completeness gate re-runs.</p>
      </div>
    );
  if (blocked?.kind === 'task')
    return (
      <div className="space-y-2">
        <p className="text-[13px] font-medium">{blocked.event.inboxTask?.ask}</p>
        <p className="text-xs text-muted">{blocked.event.inboxTask?.kind} · {blocked.event.actorName}</p>
        <Link to="/inbox" className="btn btn-primary">Open in Inbox <ArrowRight size={14} /></Link>
      </div>
    );
  return (
    <div className="space-y-1">
      <p className="text-[13px] font-medium">No action needed from you.</p>
      <p className="text-xs text-muted">Next up: {next.actorName}: {next.title.toLowerCase()}.{playing ? '' : ' Press Play.'}</p>
    </div>
  );
}

function TimelineItem({ e, meta }: { e: SimEvent; meta?: AppliedMeta }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="relative pl-6 pb-4 enter">
      <span className="absolute left-[7px] top-2 bottom-0 w-px bg-line" aria-hidden />
      <span className="absolute left-0 top-1.5 h-[15px] w-[15px] rounded-full border-2 border-white" style={{ background: { agent: '#6D28D9', rule: '#1D4ED8', human: '#B45309', system: '#9CA3AF' }[e.actor] }} aria-hidden />
      <div className="card p-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          <ActorTag actor={e.actor} />
          {e.coActors?.map((a) => <ActorTag key={a} actor={a} />)}
          <span className="text-xs text-muted">{e.actorName}</span>
          {meta?.auto && (
            <span className="chip bg-[#EDE9FE] text-agent" title={`Ran automatically at dial level: ${LEVEL_LABELS[meta.dialLevel ?? 2]}`}><Zap size={11} />Auto</span>
          )}
          {meta?.resolution && <span className="chip bg-[#FEF3C7] text-human" title="Resolved by a person in the Inbox"><Check size={11} />{meta.resolution}</span>}
          {e.illustrative && <Illustrative />}
          <span className="ml-auto text-xs text-muted tnum">Day {e.day} · {e.clock}</span>
        </div>
        <h3 className="mt-1.5 font-medium text-[14px]">{e.title}</h3>
        <p className="text-[13px] text-muted mt-0.5">{e.detail}</p>
        <div className="flex items-center gap-5 mt-2">
          {e.confidence !== undefined && <ConfidenceBar value={e.confidence} />}
          <Popover label="Why this actor?" trigger="Why this actor?">
            <span className="block label mb-1">Why {e.actor === 'system' ? 'an external event' : `a ${e.actor}`}</span>
            {e.reason}
          </Popover>
          {e.evidence && (
            <button className="text-xs text-accent hover:underline inline-flex items-center gap-0.5" onClick={() => setOpen(!open)} aria-expanded={open}>
              Evidence ({e.evidence.length}) <ChevronDown size={12} className={open ? 'rotate-180' : ''} />
            </button>
          )}
        </div>
        {open && e.evidence && (
          <table className="mt-2 w-full text-xs">
            <tbody>
              {e.evidence.map((ev) => (
                <tr key={ev.label} className="border-t border-line">
                  <td className="py-1 pr-2 text-muted w-32">{ev.label}</td>
                  <td className="py-1 pr-2 font-medium">{ev.value}</td>
                  <td className="py-1 text-muted">{ev.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </li>
  );
}

const FILTERS: ('all' | Actor)[] = ['all', 'agent', 'rule', 'human'];

export default function Lead() {
  const { events, cursor, meta, branch, setBranch, setOverlay } = useSim();
  const rec = useRecord();
  const b = branch === 'main' ? null : branchById(branch);
  const commissionReached = events.findIndex((e) => e.overlay === 'commission') <= cursor && events.some((e) => e.overlay === 'commission');
  const handoffReached = events.some((e, i) => e.overlay === 'handoff' && i < cursor);
  const risk = useRisk();
  const blocked = useBlocked();
  const [filter, setFilter] = useState<'all' | Actor>('all');
  const endRef = useRef<HTMLDivElement>(null);
  const applied = events.slice(0, cursor);
  const shown = applied.filter((e) => filter === 'all' || e.actor === filter || e.coActors?.includes(filter as Actor));

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [cursor]);

  return (
    <div className="px-8 py-7 space-y-5 max-w-[1600px] mx-auto">
      <section className="card p-4 space-y-5">
        <div className="flex items-start gap-6">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-[20px] font-semibold">{rec.name}</h1>
              <span className="chip bg-accent-soft text-accent">{rec.state}</span>
            </div>
            <p className="text-[13px] text-muted mt-0.5">
              {rec.contact} · {scenario.lead.city} · {scenario.lead.product} · <span className="tnum font-medium text-ink">{formatINR(rec.loanAsk)}</span> · Owner: <span className="text-ink">{rec.owner}</span>
            </p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {commissionReached && <button className="btn" onClick={() => setOverlay('commission')}><Coins size={15} />Commission</button>}
            {handoffReached && <button className="btn" onClick={() => setOverlay('handoff')}><PackageCheck size={15} />Handoff packet</button>}
            {usePersona()?.id === "evaluator" && <BreakIt />}
          </div>
        </div>
        {b && (
          <div className="flex items-center gap-2 rounded-lg bg-[#FEF2F2] border border-bad/20 px-3 py-2 text-[13px]">
            <GitFork size={15} className="text-bad" />
            <span className="flex-1"><span className="font-medium">Branch: {b.label}.</span> {b.description}{!b.rejoinAt && ' This path ends the journey.'}</span>
            <button className="btn !py-1" onClick={() => setBranch('main')}>Back to main path</button>
          </div>
        )}
        <StageTracker stage={rec.stage} done={cursor >= events.length} />
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)_340px] gap-5">
        <div className="space-y-5 min-w-0">
          <div className="grid grid-cols-2 gap-5">
            <Card title="Next best action" className={blocked ? 'ring-2 ring-human/40' : ''}><NextBestAction /></Card>
            <Card title="Cost of waiting">
              <CostOfWaiting value={risk} />
              <p className="text-xs text-muted mt-2">Rule-based, not AI: {formatINR(rec.loanAsk)} × 4% yield × stage probability × 3% idle decay. All assumptions.</p>
            </Card>
          </div>

          <Card
            title="Timeline"
            right={
              <div className="flex gap-1" role="radiogroup" aria-label="Filter by actor">
                {FILTERS.map((f) => (
                  <button key={f} role="radio" aria-checked={filter === f} onClick={() => setFilter(f)} className={`chip border ${filter === f ? 'bg-ink text-white border-ink' : 'bg-white border-line text-muted hover:text-ink'}`}>
                    {f === 'all' ? 'All' : f[0].toUpperCase() + f.slice(1)}
                  </button>
                ))}
              </div>
            }
          >
            {applied.length === 0 ? (
              <div className="py-10 text-center text-[13px] text-muted">
                No events yet. Press <span className="font-medium text-ink">Play</span> in the top bar to start the journey from capture.
              </div>
            ) : (
              <ol>
                {shown.map((e) => <TimelineItem key={e.id} e={e} meta={meta[e.id]} />)}
              </ol>
            )}
            {blocked?.kind === 'task' && (
              <div className="pl-6 text-[13px] text-human flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-human pulse" aria-hidden /> Waiting for a person: {blocked.event.inboxTask?.kind}.{' '}
                <Link to="/inbox" className="underline">Open Inbox</Link>
              </div>
            )}
            <div ref={endRef} />
          </Card>
        </div>

        <aside className="space-y-5">
          <Card title="Lead record">
            {Object.keys(rec.fields).length === 0 ? (
              <p className="text-[13px] text-muted">Fields appear as actors write them. Each shows its source and writer.</p>
            ) : (
              <dl className="space-y-2.5">
                {Object.entries(rec.fields).map(([k, f]) => (
                  <div key={k} className="text-[13px]">
                    <dt className="flex items-center justify-between">
                      <span className="text-muted capitalize">{k.replace(/([A-Z])/g, ' $1')}</span>
                      <ActorTag actor={f.actor} size="sm" />
                    </dt>
                    <dd className="font-medium">{f.value}</dd>
                    <dd className="text-xs text-muted flex items-center gap-2">
                      {f.source}
                      {f.confidence !== undefined && <ConfidenceBar value={f.confidence} />}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </Card>
          <Card title="Commitments register">
            {rec.commitments.length === 0 ? (
              <p className="text-[13px] text-muted">No binding promises yet. Agents may extract them; only a person confirms them.</p>
            ) : (
              <ul className="space-y-2">
                {rec.commitments.map((c) => (
                  <li key={c.id} className="text-[13px] flex gap-2">
                    <span className="chip bg-bg border border-line tnum">{c.id}</span>
                    <span>
                      <span className="font-medium">{c.text}</span>
                      <span className="block text-xs text-muted">Owner {c.owner} · due {c.due}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Exceptions">
            {rec.exceptions.length === 0 ? (
              <p className="text-[13px] text-muted">None raised.</p>
            ) : (
              <ul className="space-y-2">
                {rec.exceptions.map((x) => (
                  <li key={x.id} className="text-[13px] flex gap-2">
                    {x.open ? <AlertTriangle size={15} className="text-warn shrink-0 mt-0.5" /> : <Check size={15} className="text-ok shrink-0 mt-0.5" />}
                    <span>
                      {x.text}
                      <span className="block text-xs text-muted">{x.open ? 'Open' : 'Resolved'} · handled by {x.handledBy}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
