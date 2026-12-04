import { can, ownerOf, permissionFor, personaById, PERMISSION_LABEL } from '../config/personas';
import { useCrm, usePersona } from '../sim/crm';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Clock, Inbox as InboxIcon, Lock } from 'lucide-react';
import { AUTHORITY_MATRIX, HITL_META, LEVEL_LABELS } from '../config/constants';
import { scenario } from '../config/scenario';
import { useSim } from '../sim/store';
import { useBlocked } from '../sim/hooks';
import { isLocked } from '../sim/autonomy';
import type { HitlTrigger, SimEvent } from '../sim/types';
import { ActorTag, Callout, Card, ConfidenceBar, Illustrative } from '../components/ui';

function triggerFor(e: SimEvent): HitlTrigger {
  if (e.hitlTrigger) return e.hitlTrigger;
  return e.actor === 'human' ? 'handoff_acceptance' : 'external_side_effect';
}

function why(e: SimEvent, level?: number) {
  if (e.autonomyAction && isLocked(e.autonomyAction)) return 'Locked human-only: money decisions stay human.';
  if (e.confidence !== undefined && e.confidence < 0.7) return `Agent confidence ${e.confidence.toFixed(2)} is below the 0.70 threshold, so a person decides whatever the dial says.`;
  if (e.autonomyAction && level !== undefined)
    return `Dial for this action is “${LEVEL_LABELS[level as 0 | 1 | 2]}”, so a person ${level === 0 ? 'does the work from the agent’s suggestion' : 'confirms the draft before it takes effect'}.`;
  return 'This step is a human commitment by design.';
}

function Sla({ minutes, waited }: { minutes: number; waited: number }) {
  const left = minutes - waited;
  const breached = left < 0;
  const pct = Math.min(100, (waited / minutes) * 100);
  const fmt = (m: number) => (Math.abs(m) >= 60 ? `${Math.floor(Math.abs(m) / 60)}h ${Math.abs(m) % 60}m` : `${Math.abs(m)}m`);
  return (
    <div className="text-xs" title="Simulated clock: 1 second = 1 minute at 1× speed">
      <div className={`flex items-center gap-1 tnum ${breached ? 'text-bad font-medium' : pct > 70 ? 'text-warn' : 'text-muted'}`}>
        <Clock size={12} />
        {breached ? `SLA breached by ${fmt(left)} · Rule escalates` : `SLA ${fmt(minutes)} · ${fmt(left)} left`}
      </div>
      <div className="h-1 rounded-full bg-line mt-1 overflow-hidden w-40">
        <div className="h-full transition-all" style={{ width: `${pct}%`, background: breached ? '#B91C1C' : pct > 70 ? '#B45309' : '#0F766E' }} />
      </div>
    </div>
  );
}

function ApprovalMatrix({ pct }: { pct: number }) {
  const holderIdx = AUTHORITY_MATRIX.findIndex((r) => pct <= r.maxPct);
  return (
    <div>
      <div className="label mb-2">Approval matrix · {scenario.concession.label} on the {scenario.concession.appliesTo}</div>
      <ol className="flex items-stretch gap-2">
        {AUTHORITY_MATRIX.map((r, i) => {
          const current = i === holderIdx;
          const passed = i < holderIdx;
          return (
            <li key={r.role} className={`flex-1 rounded-lg border p-3 text-[13px] ${current ? 'border-human bg-[#FFFBEB] ring-2 ring-human/30' : 'border-line'}`}>
              <div className="font-medium">{r.role}</div>
              <div className="text-xs text-muted">{r.person}</div>
              <div className="mt-1 tnum">{r.maxPct === Infinity ? 'Above 10%' : `Up to ${r.maxPct}%`}</div>
              <div className={`text-xs mt-1 ${current ? 'text-human font-medium' : passed ? 'text-muted' : 'text-muted'}`}>
                {current ? 'Decision sits here' : passed ? `Exceeded (${pct}% > ${r.maxPct}%)` : ''}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default function Inbox() {
  const blocked = useBlocked();
  const { events, cursor, meta, dial, waitMinutes, resolve, setOverlay } = useSim();
  const task = blocked?.kind === 'task' ? blocked.event : null;
  const persona = usePersona();
  const setPersona = useCrm((x) => x.setPersona);
  const allowed = task ? can(persona, permissionFor(task)) : false;
  const owner = task ? personaById(ownerOf(task)) : null;
  const resolved = events.slice(0, cursor).filter((e) => meta[e.id]?.resolution).reverse();
  const level = task?.autonomyAction ? dial[task.autonomyAction] : undefined;
  const t = task?.inboxTask;
  // The concession approver sees the deal-desk agent's evidence pack.
  const evidence =
    task?.evidence ?? (task?.autonomyAction === 'approve_concession' ? events.find((e) => e.autonomyAction === 'concession_recommendation')?.evidence : undefined);

  return (
    <div className="px-8 py-7 grid grid-cols-[360px_minmax(0,1fr)] gap-5 max-w-[1600px] mx-auto">
      <div className="space-y-5">
        <Card title={task && !allowed ? `Waiting on ${owner?.name}` : "Waiting for you"}>
          {task && t ? (
            <button className="w-full text-left rounded-lg border-2 border-human/50 bg-[#FFFBEB] p-3 space-y-1.5">
              <div className="flex items-center gap-1.5">
                <span className="chip bg-white border border-human/40 text-human">{HITL_META[triggerFor(task)].label}</span>
                {task.confidence !== undefined && <ConfidenceBar value={task.confidence} />}
              </div>
              <div className="font-medium text-[14px]">{t.kind}</div>
              <div className="text-xs text-muted">{scenario.lead.company} · {task.actor === 'human' ? 'for' : 'from'} {task.actorName}</div>
              <Sla minutes={t.slaMinutes} waited={waitMinutes} />
            </button>
          ) : (
            <div className="text-center py-6 text-[13px] text-muted space-y-2">
              <InboxIcon className="mx-auto" size={22} />
              <p>Nothing needs you right now. The system asks only at defined moments.</p>
              <Link to="/lead" className="text-accent underline">Watch the lead play out</Link>
            </div>
          )}
        </Card>
        <Card title="Why the system asks (HITL triggers)">
          <ul className="space-y-1.5 text-[13px]">
            {(Object.keys(HITL_META) as HitlTrigger[]).map((k) => (
              <li key={k} className={task && triggerFor(task) === k ? 'font-medium' : ''}>
                {HITL_META[k].label}
                <span className="block text-xs text-muted font-normal">{HITL_META[k].explain}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title={`Resolved (${resolved.length})`}>
          {resolved.length === 0 ? (
            <p className="text-[13px] text-muted">Your decisions will be listed here, as in an audit log.</p>
          ) : (
            <ul className="space-y-1.5 text-[13px]">
              {resolved.map((e) => (
                <li key={e.id} className="flex items-center gap-2">
                  <Check size={14} className="text-ok shrink-0" />
                  <span className="flex-1 truncate">{e.inboxTask?.kind}</span>
                  <span className="text-xs text-muted">{meta[e.id].resolution}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div>
        {task && t ? (
          <Card title="Task detail">
            <div className="space-y-5">
              <div className="flex items-start gap-3">
                <div className="flex-1">
                  <h1 className="text-[20px] font-semibold">{t.kind}</h1>
                  <p className="text-[13px] text-muted mt-0.5">{t.ask}</p>
                </div>
                <Sla minutes={t.slaMinutes} waited={waitMinutes} />
              </div>
              <Callout tone={isLocked(task.autonomyAction ?? 'enrich') && task.autonomyAction ? 'warn' : 'info'}>
                <span className="font-medium">Why you are asked: </span>
                {HITL_META[triggerFor(task)].explain} {why(task, level)}
                {task.autonomyAction && isLocked(task.autonomyAction) && <Lock size={12} className="inline ml-1" />}
              </Callout>

              {task.autonomyAction === 'approve_concession' && <ApprovalMatrix pct={scenario.concession.requestedPct} />}
              {(task.overlay === 'commission' || (task.stage === 'handoff' && task.actor === 'human')) && (
                <button className="btn" onClick={() => setOverlay(task.overlay === 'commission' ? 'commission' : 'handoff')}>
                  {task.overlay === 'commission' ? 'Open the commission breakdown' : 'Open the handoff packet'}
                </button>
              )}

              <div className="rounded-lg border border-line">
                <div className="flex items-center gap-2 px-3 py-2 border-b border-line bg-bg rounded-t-lg">
                  <ActorTag actor={task.actor === 'human' ? 'agent' : task.actor} />
                  <span className="text-xs text-muted">{task.actor === 'human' ? 'Prepared from the record' : `Draft by ${task.actorName}`}</span>
                  <span className="ml-auto"><Illustrative /></span>
                </div>
                <p className="p-3 text-[13px] whitespace-pre-line">{t.draft}</p>
              </div>

              {evidence && (
                <table className="w-full text-xs">
                  <tbody>
                    {evidence.map((ev) => (
                      <tr key={ev.label} className="border-t border-line">
                        <td className="py-1.5 pr-2 text-muted w-40">{ev.label}</td>
                        <td className="py-1.5 pr-2 font-medium">{ev.value}</td>
                        <td className="py-1.5 text-muted">{ev.source}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {!allowed && owner ? (
                <Callout tone="warn">
                  <Lock size={12} className="inline mr-1" />
                  <span className="font-medium">Waiting on {owner.name} ({owner.role.split(',')[0].toLowerCase()}).</span> This step needs the permission “{PERMISSION_LABEL[permissionFor(task)].toLowerCase()}”, which your role does not have, so you can see it but not act on it.
                  <button className="btn !py-1 ml-2" onClick={() => setPersona(owner.id)}>Switch to {owner.name.split(' ')[0]}</button>
                </Callout>
              ) : (
              <div className="flex gap-2 pt-1">
                {t.options.map((o, i) => (
                  <button key={o} className={`btn ${i === 0 ? 'btn-primary' : ''}`} onClick={() => resolve(o)}>
                    {o}
                    {i === 0 && <ArrowRight size={14} />}
                  </button>
                ))}
              </div>
              )}
              <p className="text-xs text-muted">Resolving this advances the simulation. The decision is written to the audit log with your name and the time.</p>
            </div>
          </Card>
        ) : (
          <div className="card p-10 text-center text-[13px] text-muted">
            Select a task to see the agent’s draft, the evidence, and why a person is needed.
          </div>
        )}
      </div>
    </div>
  );
}
