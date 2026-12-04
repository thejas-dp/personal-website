import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Hand } from 'lucide-react';
import { can, permissionFor } from '../../config/personas';
import { useBlocked } from '../../sim/hooks';
import { useCrm, usePersona, useScopedDeals, useTasks } from '../../sim/crm';
import { ActorTag, Callout, Card } from '../../components/ui';
import { ModuleHeader } from '../modules/common';

const DUE = ['Overdue', 'Today', 'Tomorrow', 'This week'] as const;

export default function Tasks() {
  const persona = usePersona();
  const deals = useScopedDeals();
  const all = useTasks();
  const blocked = useBlocked();
  const { doneTasks, toggleTask, openDeal } = useCrm();
  const [who, setWho] = useState<'mine' | 'all'>(persona?.scope === 'own' ? 'mine' : 'all');
  const [showDone, setShowDone] = useState(false);
  const ids = useMemo(() => new Set(deals.map((d) => d.id)), [deals]);
  const rows = all.filter((t) => (!t.dealId || ids.has(t.dealId)) && (who === 'all' || t.owner === persona?.name) && (showDone || !doneTasks.includes(t.id)));
  const mayDo = can(persona, 'task.complete');
  const storyTask = blocked?.kind === 'task' && can(persona, permissionFor(blocked.event)) ? blocked.event : null;
  return (
    <div className="px-8 py-7 space-y-4 max-w-[1100px] mx-auto">
      <ModuleHeader
        title="Tasks"
        sub="Who made each task is shown on the right: a rule, the AI, or a person. Tick a task when it is done."
        right={
          <div className="flex items-center gap-2 text-[13px]">
            {persona?.id !== 'evaluator' && (
              <select className="btn" value={who} onChange={(e) => setWho(e.target.value as 'mine' | 'all')} aria-label="Whose tasks">
                <option value="mine">My tasks</option><option value="all">{persona?.scope === 'own' ? 'All on my deals' : 'My team'}</option>
              </select>
            )}
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} />Show done</label>
          </div>
        }
      />
      {storyTask && (
        <Callout tone="warn"><Hand size={13} className="inline mr-1" />The demo deal needs your decision: <span className="font-medium">{storyTask.inboxTask?.kind}</span>. <Link to="/inbox" className="underline">Open Decisions</Link></Callout>
      )}
      {DUE.map((due) => {
        const list = rows.filter((t) => t.due === due);
        if (!list.length) return null;
        return (
          <Card key={due} title={`${due} (${list.length})`}>
            <ul className="divide-y divide-line">
              {list.map((t) => {
                const done = doneTasks.includes(t.id);
                return (
                  <li key={t.id} className="flex items-start gap-3 py-2 text-[13px]">
                    <input type="checkbox" className="mt-1" checked={done} disabled={!mayDo} onChange={() => toggleTask(t.id)} aria-label={`Done: ${t.title}`} />
                    <div className="flex-1 min-w-0">
                      <button className={`text-left font-medium hover:underline ${done ? 'line-through text-muted' : ''}`} onClick={() => t.dealId && openDeal(t.dealId)}>{t.title}</button>
                      <div className="text-xs text-muted">{t.owner}{t.why ? ` · Why: ${t.why}` : ''}</div>
                    </div>
                    <ActorTag actor={t.createdBy} size="sm" />
                  </li>
                );
              })}
            </ul>
          </Card>
        );
      })}
      {rows.length === 0 && <p className="text-[13px] text-muted">No tasks. Switch to “My team” or show done tasks.</p>}
    </div>
  );
}
