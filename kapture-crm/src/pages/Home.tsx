import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Hand } from 'lucide-react';
import { STAGES } from '../config/constants';
import { formatINR, scenario } from '../config/scenario';
import { can, permissionFor } from '../config/personas';
import { forecast } from '../sim/intel';
import { valueAtRiskPerDay } from '../sim/cost';
import { useBlocked } from '../sim/hooks';
import { useSim } from '../sim/store';
import { useContacts, useCrm, usePersona, useScopedDeals, useScopedReps, useTasks } from '../sim/crm';
import { nextStep } from '../components/crm/DealDrawer';
import { Bar, Card, Illustrative } from '../components/ui';

const cr = (n: number) => (n >= 1e7 ? `₹${(n / 1e7).toFixed(1)} Cr` : `₹${(n / 1e5).toFixed(1)} L`);

export default function Home() {
  const persona = usePersona();
  const deals = useScopedDeals();
  const reps = useScopedReps();
  const tasks = useTasks();
  const contacts = useContacts();
  const { doneTasks, openDeal } = useCrm();
  const blocked = useBlocked();
  const { events, cursor } = useSim();
  const myDecision = blocked?.kind === 'task' && can(persona, permissionFor(blocked.event)) ? blocked.event : null;
  const next = events[cursor];

  const open = deals.filter((d) => d.status === 'open');
  const ids = new Set(deals.map((d) => d.id));
  const myTasks = tasks.filter((t) => (!t.dealId || ids.has(t.dealId)) && !doneTasks.includes(t.id) && (t.due === 'Overdue' || t.due === 'Today') && (persona?.scope !== 'own' || t.owner === persona.name));
  const overdue = myTasks.filter((t) => t.due === 'Overdue').length;
  const consentOf = useMemo(() => new Map(contacts.map((c) => [c.dealId, c.consent])), [contacts]);

  const ranked = open.map((d) => ({ d, risk: valueAtRiskPerDay(d.ask, d.stage) })).sort((a, b) => b.risk - a.risk);
  const drain = ranked.reduce((s, r) => s + r.risk, 0);
  const byStage = STAGES.filter((s) => s.id !== 'handoff').map((s) => ({ ...s, n: open.filter((d) => d.stage === s.id).length }));
  const maxStage = Math.max(1, ...byStage.map((s) => s.n));
  const quota = reps.reduce((s, r) => s + r.quota, 0);
  const [fc] = forecast(deals, () => 'all', { all: 'All' }, { all: quota });
  const first = persona?.name.split(' ')[0];

  const demoLine = myDecision
    ? myDecision.inboxTask?.ask
    : blocked?.kind === 'task'
      ? `Waiting on someone else: ${blocked.event.inboxTask?.kind}.`
      : next
        ? `Next in the story: ${next.title.toLowerCase()}.`
        : 'Story finished. The customer is in onboarding.';

  return (
    <div className="px-8 py-7 space-y-5 max-w-[1500px] mx-auto">
      <div>
        <div className="text-[13px] text-muted">{persona?.id === 'evaluator' ? 'Product walkthrough' : persona?.role}</div>
        <h1 className="text-[28px] font-normal tracking-[-0.025em] leading-tight">{persona?.id === 'evaluator' ? 'Today' : `Good morning, ${first}`}</h1>
        {persona?.id === 'evaluator' && <p className="text-[14px] text-muted mt-1.5 max-w-2xl leading-relaxed">{scenario.thesis}</p>}
      </div>

      <div className="grid grid-cols-3 gap-5">
        <Card title="Needs you today">
          <div className="flex items-baseline gap-3">
            <span className="big">{(myDecision ? 1 : 0) + myTasks.length}</span>
            <span className="text-[14px] text-muted">{myDecision ? '1 decision, ' : ''}{myTasks.length} tasks{overdue ? `, ${overdue} late` : ''}</span>
          </div>
          {myDecision ? (
            <Link to="/inbox" className="mt-5 flex items-start gap-2.5 rounded-2xl bg-[#FFF6EC] p-3 text-[13.5px] hover:bg-[#FFEFDC]">
              <Hand size={16} className="text-human mt-0.5 shrink-0" />
              <span className="flex-1"><span className="font-medium">{myDecision.inboxTask?.kind}</span><span className="block text-muted text-[12.5px]">{scenario.lead.company}</span></span>
              <ArrowRight size={15} className="mt-0.5" />
            </Link>
          ) : (
            <Link to="/tasks" className="mt-5 inline-flex items-center gap-1.5 text-[13.5px] text-accent hover:underline">See my tasks <ArrowRight size={14} /></Link>
          )}
        </Card>

        <Card title="Open pipeline" right={<Link to="/pipeline" className="text-[13px] text-accent hover:underline">Open board</Link>}>
          <div className="flex items-baseline gap-3">
            <span className="big">{cr(open.reduce((s, d) => s + d.ask, 0))}</span>
            <span className="text-[14px] text-muted">{open.length} deals</span>
          </div>
          <div className="mt-5 space-y-2">
            {byStage.map((s) => <Bar key={s.id} label={s.short} value={s.n} max={maxStage} display={String(s.n)} color="#9BD3B5" />)}
          </div>
        </Card>

        <Card title="₹ lost per day of delay">
          <div className="flex items-baseline gap-3">
            <span className="big">{formatINR(Math.round(drain))}</span>
            <span className="text-[14px] text-muted">a day</span>
          </div>
          <p className="text-[13px] text-muted mt-2 leading-relaxed">If every open deal waits one more day. A rule: loan × chance of closing at this stage × daily decay.</p>
          <div className="mt-4 space-y-2">
            {ranked.slice(0, 4).map(({ d, risk }) => <Bar key={d.id} label={d.company} value={risk} max={ranked[0]?.risk ?? 1} display={formatINR(Math.round(risk))} color="#E7A57B" />)}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_420px] gap-5">
        <Card title="Do these first" right={<span className="text-[12.5px] text-muted">Ranked by ₹ lost per day</span>}>
          <ul className="divide-y divide-line">
            {ranked.slice(0, 6).map(({ d, risk }) => (
              <li key={d.id}>
                {d.demo ? (
                  <Link to="/lead" className="flex items-center gap-4 py-3 hover:bg-bg/60 rounded-xl px-2 -mx-2">
                    <Row company={d.company} sub={`${d.city} · ${formatINR(d.ask)}`} action={demoLine ?? ''} risk={risk} demo />
                  </Link>
                ) : (
                  <button onClick={() => openDeal(d.id)} className="w-full text-left flex items-center gap-4 py-3 hover:bg-bg/60 rounded-xl px-2 -mx-2">
                    <Row company={d.company} sub={`${d.city} · ${formatINR(d.ask)}`} action={nextStep(d, consentOf.get(d.id))} risk={risk} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </Card>

        <Card title="This month" right={can(persona, 'plan.view_team') || persona?.id === 'evaluator' ? <Link to="/forecast" className="text-[13px] text-accent hover:underline">Forecast</Link> : undefined}>
          <div className="flex items-baseline gap-3">
            <span className="big">{quota ? Math.round((fc.committed / quota) * 100) : 0}%</span>
            <span className="text-[14px] text-muted">of {cr(quota)} target is closed or promised</span>
          </div>
          <div className="mt-6 space-y-3">
            <Bar label="Closed" value={fc.actual} max={Math.max(quota, fc.predicted, fc.committed)} display={cr(fc.actual)} color="#3BB273" />
            <Bar label="Promised by reps" value={fc.committed} max={Math.max(quota, fc.predicted, fc.committed)} display={cr(fc.committed)} color="#9BD3B5" />
            <Bar label="AI estimate" value={fc.predicted} max={Math.max(quota, fc.predicted, fc.committed)} display={cr(fc.predicted)} color="#C9B8F0" />
            <Bar label="Target" value={quota} max={Math.max(quota, fc.predicted, fc.committed)} display={cr(quota)} color="#D9DBD5" />
          </div>
          <p className="text-[12.5px] text-muted mt-4 flex items-center gap-2">The AI estimate sits beside the reps' promise and never replaces it. <Illustrative /></p>
        </Card>
      </div>
    </div>
  );
}

function Row({ company, sub, action, risk, demo }: { company: string; sub: string; action: string; risk: number; demo?: boolean }) {
  return (
    <>
      <div className="w-56 shrink-0 min-w-0">
        <div className="text-[14px] font-medium truncate">{company}{demo && <span className="chip bg-[#17302A] text-white ml-2" style={{ fontSize: 10.5 }}>Demo</span>}</div>
        <div className="text-[12.5px] text-muted tnum">{sub}</div>
      </div>
      <div className="flex-1 text-[13.5px] leading-snug">{action}</div>
      <span className="chip bg-[#FDEBDD] text-[#9A3412] tnum">{formatINR(Math.round(risk))}/day</span>
    </>
  );
}
