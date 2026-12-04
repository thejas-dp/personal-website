import { useState } from 'react';
import { Database, Shuffle } from 'lucide-react';
import { useSample } from '../../sim/sampleStore';
import { usePersona } from '../../sim/crm';

/** Evaluator-only control: load a different fake dataset, so the CRM can be explored without the story. */
export function SampleDataControl() {
  const p = usePersona();
  const { seed, size, setSample } = useSample();
  const [open, setOpen] = useState(false);
  if (p?.id !== 'evaluator') return null;
  return (
    <div className="relative">
      <button className="btn" onClick={() => setOpen((o) => !o)} aria-expanded={open}><Database size={14} />Sample data</button>
      {open && (
        <div className="absolute right-0 mt-1 card shadow-xl p-3 w-72 z-30 space-y-2 text-[13px]">
          <p className="text-muted text-xs">Fake leads, people, activity and tasks, generated from a seed. The same seed always gives the same data. They never change anyone's pay.</p>
          <label className="flex items-center justify-between">How many extra leads
            <select className="btn !py-1" value={size} onChange={(e) => setSample(seed, Number(e.target.value))} aria-label="Sample size">
              {[0, 60, 120, 300].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <div className="flex items-center justify-between"><span>Seed <span className="tnum font-medium">{seed}</span></span>
            <button className="btn !py-1" onClick={() => setSample(Math.floor(Math.random() * 90000) + 1000, size)}><Shuffle size={13} />New data</button>
          </div>
        </div>
      )}
    </div>
  );
}

export const initialsOf = (n: string) => n.split(' ').map((x) => x[0]).join('').slice(0, 2);
