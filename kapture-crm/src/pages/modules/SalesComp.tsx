import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Lock, RotateCcw, Send, XCircle } from 'lucide-react';
import { formatINR } from '../../config/scenario';
import { AUTHORITY_MATRIX } from '../../config/constants';
import { useRecord } from '../../sim/hooks';
import { commissionFor, explainCommission as explain, statement } from '../../sim/intel';
import { useAllDeals, usePersona, useScopedReps } from '../../sim/crm';
import { diffPlans, FIELD_LABEL, formatField, usePlan, type PlanParams } from '../../sim/plan';
import { simulatePlan, type PlanCheck } from '../../sim/planCheck';
import { ActorTag, Callout, Card, Illustrative, SimBadge } from '../../components/ui';
import { can } from '../../config/personas';
import { ModuleHeader, Stat, pct } from './common';

type Tab = 'plan' | 'earnings' | 'team' | 'edit';

export default function SalesComp() {
  const persona = usePersona();
  const isRep = persona?.scope === 'own';
  const canEdit = !persona || persona.id === 'manager' || persona.id === 'head' || persona.id === 'evaluator';
  const reps = useScopedReps();
  const deals = useAllDeals();
  const rec = useRecord();
  const approved = rec.commission?.status === 'Approved';
  const live = usePlan((s) => s.live);
  const [repId, setRepId] = useState(reps.find((r) => r.id === 'priya')?.id ?? reps[0].id);
  const [tab, setTab] = useState<Tab>('plan');
  const s = useMemo(() => statement(reps.find((r) => r.id === repId) ?? reps[0], deals, approved, live.params), [reps, repId, deals, approved, live]);

  const tabs: { id: Tab; label: string }[] = [
    { id: 'plan', label: isRep ? 'My plan' : 'The plan' },
    { id: 'earnings', label: isRep ? 'What I have earned' : 'Earnings' },
    ...(!isRep ? [{ id: 'team' as Tab, label: 'Team' }] : []),
    ...(canEdit ? [{ id: 'edit' as Tab, label: 'Change the plan' }] : []),
  ];

  return (
    <div className="px-8 py-7 space-y-5 max-w-[1400px] mx-auto">
      <ModuleHeader
        title={isRep ? 'My incentives' : 'Incentives'}
        sub={
          isRep
            ? 'How you get paid, in plain words, with your own numbers. A rule calculates every rupee; your manager approves each payout.'
            : 'The plan reps see, their earnings, and a safe way to change the plan: edit a draft, simulate it on real numbers, check it, then publish.'
        }
        right={
          !isRep && tab !== 'edit' && tab !== 'team' ? (
            <select className="btn" value={repId} onChange={(e) => setRepId(e.target.value)} aria-label="Show plan for rep">
              {reps.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          ) : undefined
        }
      />
      <div className="flex gap-1 border-b border-line" role="tablist">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={`px-3 py-2 text-[13px] font-medium -mb-px border-b-2 ${tab === t.id ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-ink'}`}>
            {t.label}
          </button>
        ))}
        <span className="ml-auto self-center text-xs text-muted">Plan version {live.version}</span>
      </div>

      {tab === 'plan' && <PlanExplainer s={s} isRep={isRep} />}
      {tab === 'earnings' && <Earnings s={s} />}
      {tab === 'team' && <Team onPick={(id) => { setRepId(id); setTab('earnings'); }} />}
      {tab === 'edit' && <PlanEditor />}
    </div>
  );
}

type Stmt = ReturnType<typeof statement>;

// ---------- The plan, in plain words ----------
function PlanExplainer({ s, isRep }: { s: Stmt; isRep: boolean }) {
  const live = usePlan((x) => x.live);
  const p = live.params;
  const deals = useAllDeals();
  const you = isRep ? 'you' : s.rep.name.split(' ')[0];
  const You = you[0].toUpperCase() + you.slice(1);
  const toBonus = Math.max(0, (p.acceleratorThresholdPct / 100) * s.rep.quota - s.disbursed);
  const open = deals.filter((d) => d.rep === s.rep.id && d.status === 'open');
  const [dealId, setDealId] = useState(open[0]?.id ?? '');
  const [amount, setAmount] = useState(open[0]?.ask ?? 1500000);
  const [disc, setDisc] = useState(0);
  const picked = open.find((d) => d.id === dealId);
  const calcDeal = { ...(picked ?? open[0] ?? { id: 'x', company: 'A new deal', city: '', zone: 'south' as const, rep: s.rep.id, stage: 'propose' as const, status: 'open' as const, idleDays: 0, committed: false }), ask: amount, concessionPct: disc };
  const c = commissionFor(calcDeal, s.attainment, p);
  const line = { deal: calcDeal, ...c, capAdj: 0, attainmentBefore: s.attainment, status: 'Projected' as const };
  const approver = disc <= AUTHORITY_MATRIX[0].maxPct ? 'no one: you can give this yourself' : disc <= AUTHORITY_MATRIX[1].maxPct ? `${AUTHORITY_MATRIX[1].person} (${AUTHORITY_MATRIX[1].role.toLowerCase()})` : `${AUTHORITY_MATRIX[2].person} (${AUTHORITY_MATRIX[2].role.toLowerCase()})`;

  return (
    <div className="space-y-5">
      {live.version > 1 && (
        <Callout tone="warn">
          <span className="font-medium">The plan changed (version {live.version}).</span> {live.publishedBy} published it{live.note ? `: “${live.note}”` : '.'}
          <ul className="list-disc pl-5 mt-1">{live.changes.map((x) => <li key={x}>{x}</li>)}</ul>
        </Callout>
      )}

      <div className="grid grid-cols-3 gap-5">
        <Rule n="1" title={`${You} earn ${formatINR(p.baseRatePct * 1000)} for every ₹1 lakh of loan ${isRep ? 'you close' : 'closed'}.`}>
          That is {p.baseRatePct}% of the loan amount. A ₹15 lakh loan pays {formatINR(15 * p.baseRatePct * 1000)}.
        </Rule>
        <Rule n="2" title={`Pass ${p.acceleratorThresholdPct}% of ${isRep ? 'your' : 'the'} monthly target and every deal after pays ${p.acceleratorPct}% more.`}>
          <div className="h-2 rounded-full bg-line overflow-hidden my-2 relative">
            <div className="h-full bg-accent" style={{ width: `${Math.min(100, (s.attainment * 100 * 100) / Math.max(p.acceleratorThresholdPct, 1))}%` }} />
          </div>
          {toBonus > 0 ? (
            <>{You} {isRep ? 'are' : 'is'} at {pct(s.attainment)}. Close {formatINR(toBonus)} more to reach the bonus.</>
          ) : (
            <>{You} {isRep ? 'are' : 'is'} at {pct(s.attainment)}. The bonus is unlocked for the rest of the month.</>
          )}
        </Rule>
        <Rule n="3" title={`Discounts above ${p.repAuthorityPct}% cost ${isRep ? 'you' : 'the rep'} ${p.concessionPenaltyPct}% of the base.`}>
          {p.concessionPenaltyPct > 0
            ? <>On a ₹15 lakh loan that is {formatINR(15 * p.baseRatePct * 1000 * (p.concessionPenaltyPct / 100))}. A smaller discount is better for {isRep ? 'you' : 'the rep'} and the lender.</>
            : <>Right now a bigger discount costs nothing.</>}
        </Rule>
      </div>
      {p.capPerRep > 0 && <Callout>Payouts stop at {formatINR(p.capPerRep)} a month per rep.</Callout>}

      <div className="grid grid-cols-[minmax(0,1fr)_380px] gap-5">
        <Card title="Try it: what would this deal pay?" right={<ActorTag actor="rule" />}>
          <div className="grid grid-cols-3 gap-5 text-[13px]">
            <label className="block">
              <span className="text-muted">Deal</span>
              <select className="btn w-full mt-1" value={dealId} onChange={(e) => { setDealId(e.target.value); const d = open.find((x) => x.id === e.target.value); if (d) setAmount(d.ask); }} aria-label="Deal">
                {open.map((d) => <option key={d.id} value={d.id}>{d.company}</option>)}
                {open.length === 0 && <option value="">A new deal</option>}
              </select>
            </label>
            <label className="block">
              <span className="flex justify-between text-muted"><span>Loan amount</span><span className="tnum text-ink font-medium">{formatINR(amount)}</span></span>
              <input type="range" min={500000} max={5000000} step={100000} value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="w-full accent-[#0F766E] mt-2" aria-label="Loan amount" />
            </label>
            <label className="block">
              <span className="flex justify-between text-muted"><span>Discount on rate</span><span className="tnum text-ink font-medium">{disc}%</span></span>
              <input type="range" min={0} max={15} value={disc} onChange={(e) => setDisc(Number(e.target.value))} className="w-full accent-[#0F766E] mt-2" aria-label="Discount" />
            </label>
          </div>
          <table className="w-full text-[13px] mt-4">
            <tbody>
              <tr className="border-t border-line"><td className="py-2">Base ({p.baseRatePct}% of loan)</td><td className="py-2 text-right tnum">{formatINR(c.base)}</td></tr>
              <tr className="border-t border-line"><td className="py-2">Bonus {c.accelerator ? `(past ${p.acceleratorThresholdPct}% of target)` : `(not yet: at ${pct(s.attainment)})`}</td><td className="py-2 text-right tnum">{c.accelerator ? `+${formatINR(c.accelerator)}` : '—'}</td></tr>
              <tr className="border-t border-line"><td className="py-2">Discount deduction {c.concessionAdj ? `(${disc}% is above ${p.repAuthorityPct}%)` : ''}</td><td className={`py-2 text-right tnum ${c.concessionAdj ? 'text-bad' : ''}`}>{c.concessionAdj ? formatINR(c.concessionAdj) : '—'}</td></tr>
              <tr className="border-t-2 border-ink"><td className="py-2 font-semibold">{isRep ? 'You would earn' : 'Payout'}</td><td className="py-2 text-right tnum font-semibold text-[16px]">{formatINR(c.total)}</td></tr>
            </tbody>
          </table>
          <p className="text-xs text-muted mt-2">Who must approve a {disc}% discount: {approver}.</p>
        </Card>
        <Card title="The same thing, in a sentence" right={<Illustrative />}>
          <div className="flex items-center gap-1.5 mb-2"><ActorTag actor="agent" /><span className="text-xs text-muted">writes the words; the numbers come from the rule</span></div>
          <p className="text-[13px] leading-relaxed">{explain(line, s.rep.name, p, isRep)}</p>
          <div className="border-t border-line mt-3 pt-3 text-[13px] space-y-1.5">
            <div className="flex items-center gap-2"><ActorTag actor="human" /><span>Your manager approves each payout.</span></div>
            <p className="text-xs text-muted">Think a number is wrong? Dispute it from the statement. The calculation reopens with every step shown.</p>
          </div>
        </Card>
      </div>
    </div>
  );
}

function Rule({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <section className="card p-4">
      <div className="flex gap-3">
        <span className="h-7 w-7 shrink-0 rounded-full bg-accent-soft text-accent grid place-items-center text-[13px] font-semibold">{n}</span>
        <div>
          <h3 className="font-semibold text-[15px] leading-snug">{title}</h3>
          <div className="text-[13px] text-muted mt-1.5">{children}</div>
        </div>
      </div>
    </section>
  );
}

// ---------- Earnings statement ----------
function Earnings({ s }: { s: Stmt }) {
  const p = usePlan((x) => x.live.params);
  const [lineId, setLineId] = useState<string | null>(null);
  const line = s.lines.find((l) => l.deal.id === lineId) ?? s.lines.find((l) => l.deal.demo) ?? s.lines[0];
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_380px] gap-5">
      <div className="space-y-5 min-w-0">
        <Card title={`${s.rep.name}, this month`} right={<SimBadge />}>
          <div className="grid grid-cols-4 gap-5">
            <Stat label="Loans closed" value={formatINR(s.disbursed)} sub={`target ${formatINR(s.rep.quota)}`} />
            <Stat label="Of target" value={pct(s.attainment)} tone={s.attainment * 100 >= p.acceleratorThresholdPct ? '#15803D' : '#B45309'} />
            <Stat label="Earned (approved)" value={formatINR(s.earned)} tone="#0F766E" sub={s.pending ? `+ ${formatINR(s.pending)} waiting for approval` : undefined} />
            <Stat label="Likely more" value={formatINR(s.projected)} sub="if committed deals close" />
          </div>
        </Card>
        <Card title="Statement">
          {s.lines.length === 0 && s.projectedLines.length === 0 ? (
            <p className="text-[13px] text-muted">No closed or committed deals yet this month.</p>
          ) : (
            <table className="w-full text-[13px]">
              <thead>
                <tr className="text-left text-xs text-muted">
                  <th className="py-2 font-medium">Deal</th><th className="py-2 font-medium text-right">Base</th><th className="py-2 font-medium text-right">Bonus</th>
                  <th className="py-2 font-medium text-right">Deductions</th><th className="py-2 font-medium text-right">Total</th><th className="py-2 font-medium pl-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {[...s.lines, ...s.projectedLines].map((l) => (
                  <tr key={l.deal.id} onClick={() => l.status !== 'Projected' && setLineId(l.deal.id)} className={`border-t border-line ${l.status === 'Projected' ? 'text-muted' : 'cursor-pointer hover:bg-bg'} ${line?.deal.id === l.deal.id ? 'bg-accent-soft/30' : ''}`}>
                    <td className="py-2 pr-2">
                      <span className="font-medium">{l.deal.company}</span>
                      {l.deal.demo && <span className="chip bg-accent text-white ml-2" style={{ fontSize: 11 }}>Demo deal</span>}
                      <div className="text-xs text-muted tnum">{formatINR(l.deal.ask)}, discount {l.deal.concessionPct ?? 0}%</div>
                    </td>
                    <td className="py-2 text-right tnum">{formatINR(l.base)}</td>
                    <td className="py-2 text-right tnum">{l.accelerator ? `+${formatINR(l.accelerator)}` : '—'}</td>
                    <td className={`py-2 text-right tnum ${l.concessionAdj + l.capAdj ? 'text-bad' : ''}`}>{l.concessionAdj + l.capAdj ? formatINR(l.concessionAdj + l.capAdj) : '—'}</td>
                    <td className="py-2 text-right tnum font-semibold">{formatINR(l.total)}</td>
                    <td className="py-2 pl-3">
                      <span className={`chip ${l.status === 'Approved' ? 'bg-[#DCFCE7] text-ok' : l.status === 'Pending approval' ? 'bg-[#FEF3C7] text-human' : 'bg-bg text-muted border border-line'}`}>{l.status === 'Projected' ? 'If it closes' : l.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {s.rep.id === 'priya' && !s.lines.some((l) => l.deal.demo) && (
            <p className="text-xs text-muted mt-2">Menon Agro Traders appears here once the demo deal is won. Its payout waits for Arjun Rao's approval.</p>
          )}
        </Card>
      </div>
      <aside>
        <Card title="Why this amount?" right={<Illustrative />}>
          {line ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5"><ActorTag actor="rule" /><span className="text-xs text-muted">calculates</span><ActorTag actor="agent" /><span className="text-xs text-muted">explains</span><ActorTag actor="human" /><span className="text-xs text-muted">approves</span></div>
              <p className="text-[13px] leading-relaxed">{explain(line, s.rep.name, p, usePersona()?.scope === 'own')}</p>
              <p className="text-xs text-muted">The AI only describes the numbers. It cannot change them.</p>
            </div>
          ) : (
            <p className="text-[13px] text-muted">Pick a line in the statement.</p>
          )}
        </Card>
      </aside>
    </div>
  );
}

// ---------- Team ----------
function Team({ onPick }: { onPick: (id: string) => void }) {
  const reps = useScopedReps();
  const deals = useAllDeals();
  const rec = useRecord();
  const p = usePlan((x) => x.live.params);
  const all = useMemo(() => reps.map((r) => statement(r, deals, rec.commission?.status === 'Approved', p)), [reps, deals, rec.commission?.status, p]);
  return (
    <Card title="Team earnings this month">
      <table className="w-full text-[13px]">
        <thead><tr className="text-left text-xs text-muted"><th className="py-2 font-medium">Rep</th><th className="py-2 font-medium text-right">Of target</th><th className="py-2 font-medium text-right">Earned</th><th className="py-2 font-medium text-right">Waiting approval</th><th className="py-2 font-medium text-right">Likely more</th></tr></thead>
        <tbody>
          {[...all].sort((a, b) => b.attainment - a.attainment).map((x) => (
            <tr key={x.rep.id} onClick={() => onPick(x.rep.id)} className="border-t border-line cursor-pointer hover:bg-bg">
              <td className="py-1.5 font-medium">{x.rep.name}</td>
              <td className="py-1.5 text-right tnum">{pct(x.attainment)}</td>
              <td className="py-1.5 text-right tnum">{formatINR(x.earned)}</td>
              <td className="py-1.5 text-right tnum text-muted">{x.pending ? formatINR(x.pending) : '—'}</td>
              <td className="py-1.5 text-right tnum text-muted">{formatINR(x.projected)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

// ---------- Change the plan: edit → simulate → check → publish ----------
const FIELDS: { k: keyof PlanParams; min: number; max: number; step: number; help: string }[] = [
  { k: 'baseRatePct', min: 0.1, max: 1.5, step: 0.05, help: '% of each loan the rep closes.' },
  { k: 'acceleratorThresholdPct', min: 50, max: 150, step: 5, help: '% of monthly target where the bonus starts.' },
  { k: 'acceleratorPct', min: 0, max: 50, step: 5, help: 'Extra % on base for deals after that point.' },
  { k: 'repAuthorityPct', min: 0, max: 15, step: 1, help: 'Discount a rep can give with no deduction.' },
  { k: 'concessionPenaltyPct', min: 0, max: 50, step: 5, help: '% of base removed when the discount is bigger.' },
  { k: 'capPerRep', min: 0, max: 50000, step: 2500, help: 'Most a rep can earn in a month. 0 means no cap.' },
];

function CheckIcon({ o }: { o: PlanCheck['outcome'] }) {
  if (o === 'pass') return <CheckCircle2 size={16} className="text-ok shrink-0" aria-label="Passed" />;
  if (o === 'warn') return <AlertTriangle size={16} className="text-warn shrink-0" aria-label="Warning" />;
  return <XCircle size={16} className="text-bad shrink-0" aria-label="Failed" />;
}

function PlanEditor() {
  const persona = usePersona();
  const { live, draft, setDraft, resetDraft, publish, history, pending, submit, approve, sendBack } = usePlan();
  const mayPublish = can(persona, 'plan.publish');
  const reps = useScopedReps();
  const deals = useAllDeals();
  const rec = useRecord();
  const sim = useMemo(() => simulatePlan(draft, live.params, reps, deals, rec.commission?.status === 'Approved'), [draft, live, reps, deals, rec.commission?.status]);
  const changes = diffPlans(live.params, draft);
  const [note, setNote] = useState('');
  const [ack, setAck] = useState(false);
  const [done, setDone] = useState<number | null>(null);
  const canPublish = changes.length > 0 && sim.fails === 0 && (sim.warns === 0 || ack) && note.trim().length > 2;
  const delta = sim.totalDraft - sim.totalLive;

  return (
    <div className="grid grid-cols-[360px_minmax(0,1fr)] gap-5 items-start">
      <Card title="1. Edit a draft" right={<button className="btn !py-1 text-xs" onClick={() => { resetDraft(); setAck(false); }} disabled={!changes.length}><RotateCcw size={12} />Undo changes</button>}>
        <p className="text-xs text-muted mb-3">Reps keep seeing version {live.version} until you publish. Nothing here touches real pay.</p>
        <div className="space-y-5">
          {FIELDS.map((f) => {
            const changed = draft[f.k] !== live.params[f.k];
            return (
              <label key={f.k} className="block text-[13px]">
                <span className="flex justify-between gap-2">
                  <span className="font-medium">{FIELD_LABEL[f.k]}</span>
                  <span className={`tnum ${changed ? 'text-accent font-semibold' : ''}`}>{formatField(f.k, draft[f.k])}</span>
                </span>
                <input type="range" min={f.min} max={f.max} step={f.step} value={draft[f.k]} onChange={(e) => { setDraft({ [f.k]: Number(e.target.value) }); setAck(false); setDone(null); }} className="w-full accent-[#0F766E]" aria-label={FIELD_LABEL[f.k]} />
                <span className="text-xs text-muted">{f.help}{changed && ` Now: ${formatField(f.k, live.params[f.k])}.`}</span>
              </label>
            );
          })}
        </div>
      </Card>

      <div className="space-y-5 min-w-0">
        <Card title="2. See what it does to pay" right={<SimBadge />}>
          <div className="grid grid-cols-3 gap-5 mb-3">
            <Stat label="Team payout now" value={formatINR(sim.totalLive)} sub={`version ${live.version}`} />
            <Stat label="With your draft" value={formatINR(sim.totalDraft)} tone={delta > 0 ? '#B45309' : delta < 0 ? '#0F766E' : undefined} sub={delta ? `${delta > 0 ? '+' : ''}${formatINR(delta)}` : 'no change'} />
            <Stat label="As % of business" value={`${sim.business ? ((sim.totalDraft / sim.business) * 100).toFixed(2) : '0'}%`} sub={`of ${formatINR(sim.business)} closed or committed`} />
          </div>
          <table className="w-full text-[13px]">
            <thead><tr className="text-left text-xs text-muted"><th className="py-1.5 font-medium">Rep</th><th className="py-1.5 font-medium text-right">Of target</th><th className="py-1.5 font-medium text-right">Now</th><th className="py-1.5 font-medium text-right">Draft</th><th className="py-1.5 font-medium text-right">Change</th></tr></thead>
            <tbody>
              {sim.rows.map((r) => (
                <tr key={r.rep.id} className="border-t border-line">
                  <td className="py-1.5 font-medium">{r.rep.name}{r.hitCap && <span className="chip bg-[#FEF3C7] text-human ml-2" style={{ fontSize: 11 }}>hits cap</span>}</td>
                  <td className="py-1.5 text-right tnum">{pct(r.attainment)}</td>
                  <td className="py-1.5 text-right tnum">{formatINR(r.live)}</td>
                  <td className="py-1.5 text-right tnum">{formatINR(r.draft)}</td>
                  <td className={`py-1.5 text-right tnum ${r.delta < 0 ? 'text-bad' : r.delta > 0 ? 'text-ok' : 'text-muted'}`}>{r.delta ? `${r.delta > 0 ? '+' : ''}${formatINR(r.delta)}` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-[12.5px] text-muted mt-3 leading-relaxed">Pay counts deals already closed plus deals each rep has promised for this month. The bonus applies only to deals closed after a rep passes the target, so a rep with big promised deals can earn more than one who is already past target.</p>
        </Card>

        <Card title="3. Check it is safe" right={<ActorTag actor="rule" />}>
          <ul className="space-y-2" aria-label="Plan checks">
            {sim.checks.map((c) => (
              <li key={c.name} className="flex gap-2.5 text-[13px]">
                <CheckIcon o={c.outcome} />
                <div><span className="font-medium">{c.name}.</span> <span className="text-muted">{c.detail}</span></div>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted mt-3">
            {sim.fails ? `${sim.fails} check${sim.fails > 1 ? 's' : ''} failed: fix ${sim.fails > 1 ? 'them' : 'it'} before publishing.` : sim.warns ? `All required checks pass. ${sim.warns} warning${sim.warns > 1 ? 's' : ''} to read.` : 'Everything checks out.'} The limits are example policy values.
          </p>
        </Card>

        <Card title={mayPublish ? '4. Publish to reps' : '4. Send for approval'}>
          {pending && (
            <div className="rounded-2xl bg-[#FFF6EC] p-4 mb-4 text-[13.5px] space-y-2">
              <div className="font-medium">{pending.by} asked to change the plan: “{pending.note}”</div>
              <ul className="list-disc pl-5">{diffPlans(live.params, pending.params).map((x) => <li key={x}>{x}</li>)}</ul>
              {mayPublish ? (
                <div className="flex gap-2 pt-1">
                  <button className="btn btn-primary" onClick={() => { approve(persona?.name ?? 'Evaluator'); setDone(live.version + 1); }}>Approve and publish</button>
                  <button className="btn" onClick={sendBack}>Send back</button>
                </div>
              ) : (
                <p className="text-muted">Waiting for {AUTHORITY_MATRIX[2].person} (regional head) to approve. Reps still see version {live.version}.</p>
              )}
            </div>
          )}
          {done ? (
            <Callout>Version {done} is live. Reps see the new rules and a note on what changed in “My plan”.</Callout>
          ) : changes.length === 0 ? (
            <p className="text-[13px] text-muted">Move a slider to start a draft. Pay is money, so a plan change needs a second person: managers draft, the regional head approves.</p>
          ) : (
            <div className="space-y-3 text-[13px]">
              <div>
                <div className="font-medium mb-1">What changes</div>
                <ul className="list-disc pl-5">{changes.map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
              <label className="block">
                <span className="font-medium">Note to reps (required)</span>
                <input className="btn w-full mt-1 text-left" placeholder="Why the plan is changing" value={note} onChange={(e) => setNote(e.target.value)} aria-label="Note to reps" />
              </label>
              {sim.warns > 0 && sim.fails === 0 && (
                <label className="flex items-center gap-2"><input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} />I have read the {sim.warns} warning{sim.warns > 1 ? 's' : ''} and still want to publish.</label>
              )}
              <div className="flex items-center gap-3">
                {mayPublish ? (
                  <button className="btn btn-primary" disabled={!canPublish} onClick={() => { publish(persona?.name ?? 'Evaluator', note.trim()); setDone(live.version + 1); setNote(''); setAck(false); }}>
                    <Send size={14} />Publish version {live.version + 1}
                  </button>
                ) : (
                  <button className="btn btn-primary" disabled={!canPublish || !!pending} onClick={() => { submit(persona?.name ?? 'Manager', note.trim()); setNote(''); setAck(false); }}>
                    <Send size={14} />Send to {AUTHORITY_MATRIX[2].person.split(' ')[0]} for approval
                  </button>
                )}
                {!canPublish && !pending && <span className="text-xs text-muted flex items-center gap-1"><Lock size={12} />{sim.fails ? 'Failed checks block publishing.' : note.trim().length <= 2 ? 'Add a note to reps.' : 'Confirm the warnings.'}</span>}
              </div>
            </div>
          )}
        </Card>

        <Card title="Version history">
          <ul className="text-[13px] space-y-2">
            {history.map((v) => (
              <li key={v.version} className="border-t border-line pt-2 first:border-0 first:pt-0">
                <span className="font-medium">Version {v.version}</span> <span className="text-muted">by {v.publishedBy}{v.note ? `: “${v.note}”` : ''}</span>
                {v.changes.length > 0 && <div className="text-xs text-muted">{v.changes.join('; ')}</div>}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
