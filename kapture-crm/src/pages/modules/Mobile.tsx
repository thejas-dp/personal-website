import { Link } from 'react-router-dom';
import { ArrowRight, Bell } from 'lucide-react';
import { formatINR, scenario } from '../../config/scenario';
import { REPS } from '../../data/org';
import { useBlocked, useRecord } from '../../sim/hooks';
import { riskOf, statement, useDeals } from '../../sim/intel';
import { valueAtRiskPerDay } from '../../sim/cost';
import { Callout } from '../../components/ui';
import { isLocked } from '../../sim/autonomy';
import { ModuleHeader } from './common';

export default function Mobile() {
  const deals = useDeals();
  const rec = useRecord();
  const blocked = useBlocked();
  const priya = REPS.find((r) => r.id === 'priya')!;
  const s = statement(priya, deals, rec.commission?.status === 'Approved');
  const mine = deals.filter((d) => d.rep === 'priya' && d.status === 'open').sort((a, b) => riskOf(b) - riskOf(a));
  const task = blocked?.kind === 'task' && blocked.event.inboxTask;
  const forPriya = task && (blocked.event.actorName === scenario.people.rep.name || (blocked.event.actor !== 'human' && !(blocked.event.autonomyAction && isLocked(blocked.event.autonomyAction))));

  return (
    <div className="px-8 py-7 space-y-4 max-w-[1600px] mx-auto">
      <ModuleHeader title="Mobile companion" sub="The rep’s day on a phone: one next action, deals ranked by cost of waiting, and what they have earned. Same record, smaller screen." />
      <div className="flex gap-8 items-start">
        <div className="w-[340px] h-[660px] shrink-0 rounded-[40px] border-[10px] border-ink bg-bg overflow-hidden shadow-xl flex flex-col" role="img" aria-label="Phone preview of the rep's brief">
          <div className="bg-surface px-5 pt-4 pb-3 border-b border-line">
            <div className="flex justify-between text-[11px] text-muted"><span>9:41</span><span>Simulated</span></div>
            <div className="flex items-center justify-between mt-2">
              <div><div className="text-xs text-muted">Good morning</div><div className="font-semibold">{priya.name}</div></div>
              <Bell size={18} className="text-muted" />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            <div className={`rounded-xl p-3 ${forPriya ? 'bg-accent text-white' : 'bg-surface border border-line'}`}>
              <div className={`text-[11px] uppercase tracking-wide ${forPriya ? 'opacity-80' : 'text-muted'}`}>Do this next</div>
              <div className="text-[14px] font-medium mt-1">{forPriya && task ? task.ask : rec.state === 'Onboarding' ? 'Menon Agro is with onboarding. Nothing waiting on you.' : 'Nothing waiting on you. Menon Agro is moving.'}</div>
              {forPriya && <Link to="/inbox" className="inline-flex items-center gap-1 text-xs mt-2 underline">Open <ArrowRight size={12} /></Link>}
            </div>
            <div className="rounded-xl bg-surface border border-line p-3">
              <div className="text-[11px] uppercase tracking-wide text-muted">This month</div>
              <div className="flex justify-between mt-1 text-[13px]"><span>Earned</span><span className="tnum font-semibold">{formatINR(s.earned)}</span></div>
              {s.pending > 0 && <div className="flex justify-between text-[12px] text-human"><span>Pending approval</span><span className="tnum">{formatINR(s.pending)}</span></div>}
              <div className="flex justify-between text-[12px] text-muted"><span>Attainment</span><span className="tnum">{Math.round(s.attainment * 100)}%</span></div>
            </div>
            <div className="text-[11px] uppercase tracking-wide text-muted px-1">My deals by cost of waiting</div>
            {mine.map((d) => (
              <div key={d.id} className="rounded-xl bg-surface border border-line p-3">
                <div className="flex justify-between text-[13px]"><span className="font-medium truncate">{d.company}</span><span className="tnum text-bad">{formatINR(valueAtRiskPerDay(d.ask, d.stage))}/d</span></div>
                <div className="text-[12px] text-muted">{d.blocker ? d.blocker.text : `Idle ${d.idleDays}d`}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="max-w-md space-y-3">
          <Callout>Read-only preview. It shows the same next action as Lead 360 and the same commission as SalesComp, because it reads the same record.</Callout>
          <p className="text-[13px] text-muted">Play the simulation and come back: when a task is waiting for Priya, it becomes the top card. After Closed-Won, the commission appears as pending until the manager approves it.</p>
        </div>
      </div>
    </div>
  );
}
