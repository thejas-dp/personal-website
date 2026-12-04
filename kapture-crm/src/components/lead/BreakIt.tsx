import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, GitFork, Undo2, Zap } from 'lucide-react';
import { BRANCHES } from '../../data/branches';
import { useSim } from '../../sim/store';

/** "Break it": splice an exception branch into the journey, or jump to the concession beat. */
export function BreakIt() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { branch, setBranch, runTo, events } = useSim();
  const nav = useNavigate();

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  const concession = () => {
    if (branch !== 'main' && !events.some((e) => e.id === 'e16')) setBranch('main');
    useSim.getState().runTo('e17');
    useSim.getState().pause();
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative">
      <button className="btn !border-bad/40 !text-bad" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Zap size={15} />Break it<ChevronDown size={14} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-10 z-40 w-80 card shadow-lg p-1.5 enter">
          <button role="menuitem" className="w-full text-left rounded-md px-3 py-2 hover:bg-bg" onClick={concession}>
            <div className="text-[13px] font-medium">Customer asks for 12%</div>
            <div className="text-xs text-muted">Jumps to the concession beat: exception, approval matrix, SLA.</div>
          </button>
          {BRANCHES.map((b) => (
            <button
              key={b.id}
              role="menuitem"
              className={`w-full text-left rounded-md px-3 py-2 hover:bg-bg ${branch === b.id ? 'bg-accent-soft/40' : ''}`}
              onClick={() => {
                setBranch(b.id);
                // Play up to the divergence so the branch is the next thing that happens.
                const s = useSim.getState();
                const idx = s.events.findIndex((e) => e.branch === b.id);
                runTo(s.events[idx].id);
                useSim.getState().pause();
                setOpen(false);
                nav('/lead');
              }}
            >
              <div className="text-[13px] font-medium flex items-center gap-1.5"><GitFork size={13} />{b.label}</div>
              <div className="text-xs text-muted">{b.description}</div>
            </button>
          ))}
          {branch !== 'main' && (
            <button role="menuitem" className="w-full text-left rounded-md px-3 py-2 hover:bg-bg border-t border-line mt-1" onClick={() => { setBranch('main'); setOpen(false); }}>
              <div className="text-[13px] font-medium flex items-center gap-1.5"><Undo2 size={13} />Back to main path</div>
              <div className="text-xs text-muted">Rewinds to where the branch split off.</div>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
