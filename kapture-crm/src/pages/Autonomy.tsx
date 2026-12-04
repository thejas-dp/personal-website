import { useMemo, useState } from 'react';
import { Lock, Power, TriangleAlert } from 'lucide-react';
import { ACTIONS, LEVEL_EXPLAIN, LEVEL_LABELS, METRIC_MODEL, STAGES } from '../config/constants';
import { formatINR } from '../config/scenario';
import { useSim } from '../sim/store';
import { computeMetrics } from '../sim/autonomy';
import type { ActionId, Level } from '../sim/types';
import { Callout, Card, SimBadge } from '../components/ui';

function Dial({ value, onChange, disabled, label }: { value: Level; onChange: (l: Level) => void; disabled?: boolean; label: string }) {
  return (
    <div className="inline-flex rounded-md border border-line overflow-hidden" role="radiogroup" aria-label={label}>
      {([0, 1, 2] as Level[]).map((l) => (
        <button
          key={l}
          role="radio"
          aria-checked={value === l}
          disabled={disabled}
          title={LEVEL_EXPLAIN[l]}
          onClick={() => onChange(l)}
          className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap border-r last:border-r-0 border-line disabled:cursor-not-allowed ${
            value === l ? (disabled ? 'bg-[#E5E5E1] text-muted' : 'bg-accent text-white') : 'bg-white text-muted hover:bg-bg disabled:hover:bg-white'
          }`}
        >
          {LEVEL_LABELS[l]}
        </button>
      ))}
    </div>
  );
}

function Metric({ label, value, base, better }: { label: string; value: string; base: number; better: number }) {
  const delta = better - base;
  return (
    <div className="py-3 border-b border-line last:border-0">
      <div className="flex items-center justify-between">
        <span className="text-[13px] text-muted">{label}</span>
        <SimBadge text="simulated" />
      </div>
      <div className="text-[28px] font-semibold tnum leading-tight mt-0.5 transition-all">{value}</div>
      {delta !== 0 && <div className="text-xs text-muted tnum">vs defaults: {delta > 0 ? '+' : ''}{Math.round(delta * 10) / 10}</div>}
    </div>
  );
}

export default function Autonomy() {
  const { dial, overrides, setLevel, killSwitch, prevDial, simulateBadSend } = useSim();
  const [badAction, setBadAction] = useState<ActionId>('send_outreach');
  const m = useMemo(() => computeMetrics(dial, overrides), [dial, overrides]);
  const base = useMemo(
    () => computeMetrics(Object.fromEntries(ACTIONS.map((a) => [a.id, a.defaultLevel])) as typeof dial, {}),
    [],
  );
  const window = METRIC_MODEL.errorBudget.window;

  return (
    <div className="px-8 py-7 grid grid-cols-[minmax(0,1fr)_320px] gap-5 max-w-[1600px] mx-auto">
      <div className="space-y-5">
        <div className="flex items-end justify-between">
          <div>
            <h1 className="text-[20px] font-semibold">Autonomy</h1>
            <p className="text-[13px] text-muted">Set how far each agent may go. Changes apply to the next matching step, even while the simulation runs.</p>
          </div>
          <button className={`btn ${prevDial ? '' : '!border-bad !text-bad'}`} onClick={killSwitch}>
            <Power size={15} />{prevDial ? 'Restore autonomy' : 'Kill switch: all to Suggest'}
          </button>
        </div>

        <Card>
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left">
                <th className="label py-3 font-medium">Action</th>
                <th className="label py-3 font-medium">Stage</th>
                <th className="label py-3 font-medium">Level</th>
                <th className="label py-3 font-medium text-right">Overrides (last {window})</th>
              </tr>
            </thead>
            <tbody>
              {ACTIONS.map((a) => {
                const ov = overrides[a.id]?.filter(Boolean).length ?? 0;
                return (
                  <tr key={a.id} className="border-t border-line">
                    <td className="py-2.5 pr-3">
                      <div className="font-medium flex items-center gap-1.5">{a.locked && <Lock size={13} className="text-human" />}{a.label}</div>
                      {a.locked && <div className="text-xs text-human">{a.lockReason}</div>}
                    </td>
                    <td className="py-2.5 pr-3 text-muted">{STAGES.find((s) => s.id === a.stage)?.label}</td>
                    <td className="py-2.5 pr-3">
                      <Dial label={`Autonomy for ${a.label}`} value={dial[a.id]} disabled={a.locked} onChange={(l) => setLevel(a.id, l)} />
                    </td>
                    <td className={`py-2.5 text-right tnum ${ov >= METRIC_MODEL.errorBudget.maxOverrides - 1 && ov > 0 ? 'text-warn font-medium' : 'text-muted'}`}>
                      {a.locked ? '—' : `${ov} / ${window}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>

        <Card title="Error budget">
          <div className="flex items-center gap-3">
            <p className="text-[13px] flex-1">
              If {METRIC_MODEL.errorBudget.maxOverrides} of the last {window} runs of an action are overridden by a person, the dial drops one level on its own. Autonomy is earned and revocable.
            </p>
            <select className="btn" value={badAction} onChange={(e) => setBadAction(e.target.value as ActionId)} aria-label="Action to simulate a bad output for">
              {ACTIONS.filter((a) => !a.locked).map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
            </select>
            <button className="btn" onClick={() => simulateBadSend(badAction)}><TriangleAlert size={15} className="text-warn" />Simulate a bad send</button>
          </div>
        </Card>
      </div>

      <aside className="space-y-5">
        <Card title="Live metrics per 100 leads">
          <Metric label="Human touches per 100 leads" value={m.touchesPer100.toLocaleString('en-IN')} base={base.touchesPer100} better={m.touchesPer100} />
          <Metric label="Median time to first response" value={`${m.firstResponseMin} min`} base={base.firstResponseMin} better={m.firstResponseMin} />
          <Metric label="Override rate" value={`${m.overridePct}%`} base={base.overridePct} better={m.overridePct} />
          <Metric label="Cost per qualified lead" value={formatINR(m.costPerQualified)} base={base.costPerQualified} better={m.costPerQualified} />
        </Card>
        <Callout>
          Every metric is simulated from assumptions in <code>constants.ts</code> (touches per level, ₹55 per human touch, ₹4 per agent run). They show the direction of the trade-off, not a forecast.
        </Callout>
      </aside>
    </div>
  );
}
