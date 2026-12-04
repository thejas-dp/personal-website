import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Check, Mail, MessageCircle, Phone, StickyNote, X } from 'lucide-react';
import { STAGES } from '../../config/constants';
import { formatINR } from '../../config/scenario';
import { can } from '../../config/personas';
import type { ActivityKind } from '../../data/crm';
import type { Deal } from '../../data/org';
import { repById } from '../../sim/intel';
import { valueAtRiskPerDay } from '../../sim/cost';
import { useActivities, useAllDeals, useCompanyInfo, useContacts, useCrm, usePersona, useTasks } from '../../sim/crm';
import type { StageId } from '../../sim/types';
import { ActorTag, Callout, Illustrative } from '../ui';

export const KIND_ICON: Record<ActivityKind, typeof Phone> = { call: Phone, whatsapp: MessageCircle, email: Mail, meeting: Calendar, note: StickyNote };
export const KIND_LABEL: Record<ActivityKind, string> = { call: 'Call', whatsapp: 'WhatsApp', email: 'Email', meeting: 'Meeting', note: 'Note' };

export const stageLabel = (d: Deal) => (d.status === 'won' ? 'Won' : d.status === 'lost' ? 'Lost' : STAGES.find((s) => s.id === d.stage)?.label ?? d.stage);

/** What a rule says should happen next. Deterministic, so it is tagged Rule, not AI. */
export function nextStep(d: Deal, consent?: string): string {
  if (d.status === 'lost') return 'Closed as lost. Nothing to do.';
  if (d.status === 'won') return d.onboarding?.packet === 'complete' ? 'Handed to onboarding.' : 'Finish the handoff packet so onboarding can accept it.';
  if (consent && consent !== 'given') return 'Record consent first. All outreach is blocked until then.';
  if (d.blocker) return `Clear the blocker: ${d.blocker.text.toLowerCase()}.`;
  const map: Record<StageId, string> = {
    capture: 'Check the details and run eligibility.',
    qualify: 'Confirm turnover and business age, then route.',
    route: 'Assign to the rep with the most room.',
    engage: 'Book a call and collect bank statements.',
    propose: 'Send the proposal from the current rate card.',
    negotiate: 'Agree terms within your discount limit, or ask for approval.',
    handoff: 'Compile the handoff packet.',
  };
  return map[d.stage];
}

export function DealDrawer() {
  const id = useCrm((s) => s.openDealId);
  const close = useCrm((s) => s.openDeal);
  const deals = useAllDeals();
  const d = deals.find((x) => x.id === id);
  if (!id || !d) return null;
  return (
    <div className="fixed inset-0 z-40 flex justify-end" role="dialog" aria-modal="true" aria-label={`Deal ${d.company}`}>
      <button className="absolute inset-0 bg-ink/20" aria-label="Close panel" onClick={() => close(null)} />
      <div className="relative w-[560px] max-w-full h-full bg-surface border-l border-line shadow-2xl overflow-y-auto enter">
        <Body d={d} onClose={() => close(null)} />
      </div>
    </div>
  );
}

function Body({ d, onClose }: { d: Deal; onClose: () => void }) {
  const persona = usePersona();
  const contacts = useContacts().filter((c) => c.dealId === d.id);
  const info = useCompanyInfo().find((c) => c.dealId === d.id);
  const acts = useActivities().filter((a) => a.dealId === d.id).sort((a, b) => b.order - a.order);
  const tasks = useTasks().filter((t) => t.dealId === d.id);
  const { moveStage, logActivity, doneTasks, toggleTask } = useCrm();
  const [kind, setKind] = useState<ActivityKind>('call');
  const [text, setText] = useState('');
  const rep = repById(d.rep);
  const mayMove = can(persona, 'deal.move_stage') && !d.demo;
  const mayLog = can(persona, 'activity.log') && !d.demo;
  const consent = contacts[0]?.consent;
  const risk = d.status === 'open' ? valueAtRiskPerDay(d.ask, d.stage) : 0;

  return (
    <>
      <header className="sticky top-0 bg-surface border-b border-line px-5 py-3 flex items-start gap-3 z-10">
        <div className="flex-1 min-w-0">
          <h2 className="font-semibold text-[17px] truncate">{d.company}</h2>
          <p className="text-[13px] text-muted">{d.city} · {formatINR(d.ask)} loan · {rep?.name ?? 'Unassigned'}</p>
        </div>
        <button className="btn !px-2" aria-label="Close" onClick={onClose}><X size={15} /></button>
      </header>
      <div className="p-5 space-y-5">
        {d.demo && (
          <Callout>This is the demo deal. It moves with the story. <Link to="/lead" onClick={onClose} className="underline text-accent">Open it</Link></Callout>
        )}
        <section className="grid grid-cols-2 gap-3 text-[13px]">
          <label className="block">
            <span className="text-xs text-muted">Stage</span>
            {mayMove ? (
              <select className="btn w-full mt-1" value={d.status === 'won' ? 'won' : d.stage} onChange={(e) => moveStage(d.id, e.target.value as StageId | 'won')} aria-label="Move to stage">
                {STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                <option value="won">Won</option>
              </select>
            ) : (
              <div className="mt-1 font-medium">{stageLabel(d)}</div>
            )}
          </label>
          <div>
            <span className="text-xs text-muted">₹ lost per day of delay</span>
            <div className="mt-1 font-medium tnum">{risk ? formatINR(Math.round(risk)) : '—'}</div>
          </div>
          {info && (
            <>
              <div><span className="text-xs text-muted">Business</span><div className="mt-1">{info.sector}, {info.vintageYears} years old</div></div>
              <div><span className="text-xs text-muted">Yearly turnover</span><div className="mt-1 tnum">₹{info.turnoverLakh} lakh</div></div>
            </>
          )}
        </section>

        <section className="rounded-lg border border-line p-3 space-y-1.5">
          <div className="flex items-center gap-2"><ActorTag actor="rule" /><span className="text-xs text-muted">What to do next</span></div>
          <p className="text-[13px] font-medium">{nextStep(d, consent)}</p>
          {d.blocker && <p className="text-xs text-muted">Stuck for {d.blocker.days} days.</p>}
        </section>

        {info && (
          <section className="rounded-lg border border-line p-3 space-y-1.5">
            <div className="flex items-center gap-2"><ActorTag actor="agent" /><span className="text-xs text-muted">Summary</span><span className="ml-auto"><Illustrative /></span></div>
            <p className="text-[13px]">
              {d.company} is a {info.vintageYears}-year-old {info.sector.toLowerCase()} business in {d.city} asking for {formatINR(d.ask)}, which is {Math.round((d.ask / (info.turnoverLakh * 100000)) * 100)}% of its yearly turnover.
              {acts[0] ? ` Last contact: ${acts[0].text.replace(/\.$/, '').toLowerCase()} (${acts[0].when}).` : ' No contact logged yet.'}
            </p>
          </section>
        )}

        <section>
          <h3 className="label mb-2">People</h3>
          {contacts.map((c) => (
            <div key={c.id} className="flex items-center gap-3 text-[13px] py-1.5 border-t border-line first:border-0">
              <div className="flex-1"><div className="font-medium">{c.name}</div><div className="text-xs text-muted">{c.role} · {c.phone} · {c.language}</div></div>
              <span className={`chip ${c.consent === 'given' ? 'bg-[#DCFCE7] text-ok' : 'bg-[#FEF2F2] text-bad'}`}>{c.consent === 'given' ? 'Consent given' : c.consent === 'withdrawn' ? 'Consent withdrawn' : 'No consent yet'}</span>
            </div>
          ))}
        </section>

        {tasks.length > 0 && (
          <section>
            <h3 className="label mb-2">Tasks</h3>
            <ul className="space-y-1.5">
              {tasks.map((t) => {
                const done = doneTasks.includes(t.id);
                return (
                  <li key={t.id} className="flex items-start gap-2 text-[13px]">
                    <input type="checkbox" className="mt-0.5" checked={done} disabled={!can(persona, 'task.complete')} onChange={() => toggleTask(t.id)} aria-label={`Done: ${t.title}`} />
                    <span className={`flex-1 ${done ? 'line-through text-muted' : ''}`}>{t.title}<span className="block text-xs text-muted">{t.owner} · {t.due}</span></span>
                    <ActorTag actor={t.createdBy} size="sm" />
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <section>
          <h3 className="label mb-2">Activity</h3>
          {mayLog && (
            <form className="flex gap-2 mb-3" onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; logActivity({ dealId: d.id, kind, text: text.trim(), by: persona?.name ?? 'You', actor: 'human', when: 'Just now' }); setText(''); }}>
              <select className="btn" value={kind} onChange={(e) => setKind(e.target.value as ActivityKind)} aria-label="Activity type">
                {(Object.keys(KIND_LABEL) as ActivityKind[]).map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
              </select>
              <input className="btn flex-1 text-left" placeholder="What happened?" value={text} onChange={(e) => setText(e.target.value)} aria-label="Activity note" />
              <button className="btn btn-primary" type="submit"><Check size={14} />Log</button>
            </form>
          )}
          {acts.length === 0 ? (
            <p className="text-[13px] text-muted">Nothing logged yet.</p>
          ) : (
            <ol className="space-y-2.5">
              {acts.map((a) => {
                const Icon = KIND_ICON[a.kind];
                return (
                  <li key={a.id} className="flex gap-2.5 text-[13px]">
                    <Icon size={15} className="text-muted mt-0.5 shrink-0" aria-label={KIND_LABEL[a.kind]} />
                    <div className="flex-1">
                      <p>{a.text}</p>
                      <p className="text-xs text-muted flex items-center gap-1.5 mt-0.5"><ActorTag actor={a.actor} size="sm" />{a.by} · {a.when}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      </div>
    </>
  );
}
