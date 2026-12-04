import { useEffect, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  BookOpen, Building2, Columns3, Contact, Home, Inbox, ListChecks, Lock, Pause, LineChart, Map, Coins, Ban, PackageCheck, GraduationCap, Smartphone, Play, RotateCcw, SkipBack, SkipForward, SlidersHorizontal, Users, X, Hand,
} from 'lucide-react';
import { scenario } from '../../config/scenario';
import { useSim } from '../../sim/store';
import { useBlocked } from '../../sim/hooks';
import { SimBadge } from '../ui';
import { Overlays } from '../lead/Overlays';
import { DealDrawer } from '../crm/DealDrawer';
import { PersonaPicker, PersonaSwitcher, RouteGuard } from './Persona';
import { usePersona } from '../../sim/crm';
import { can, canSee, permissionFor } from '../../config/personas';

const ROADMAP = ['Field routes', 'Partner management', 'CPQ'];

const GROUPS: { label?: string; items: { to: string; label: string; icon: typeof Home; badge?: boolean }[] }[] = [
  {
    label: 'Work',
    items: [
      { to: '/', label: 'Today', icon: Home },
      { to: '/inbox', label: 'Decisions', icon: Inbox, badge: true },
      { to: '/pipeline', label: 'Pipeline', icon: Columns3 },
      { to: '/tasks', label: 'Tasks', icon: ListChecks },
      { to: '/contacts', label: 'Contacts', icon: Contact },
      { to: '/companies', label: 'Companies', icon: Building2 },
      { to: '/lead', label: 'Demo deal', icon: Users },
    ],
  },
  {
    label: 'Insights',
    items: [
      { to: '/salescomp', label: 'Incentives', icon: Coins },
      { to: '/forecast', label: 'Forecast', icon: LineChart },
      { to: '/territory', label: 'Territory & team', icon: Map },
      { to: '/blockers', label: 'Stuck deals', icon: Ban },
      { to: '/onboarding', label: 'Onboarding queue', icon: PackageCheck },
      { to: '/coaching', label: 'Coaching', icon: GraduationCap },
      { to: '/mobile', label: 'Mobile companion', icon: Smartphone },
    ],
  },
  {
    label: 'How it works',
    items: [
      { to: '/autonomy', label: 'AI controls', icon: SlidersHorizontal },
      { to: '/notes', label: 'Product notes', icon: BookOpen },
    ],
  },
];

const linkCls = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded-xl px-3 py-[7px] text-[14px] ${isActive ? 'bg-white text-ink font-medium shadow-[0_1px_2px_rgba(28,35,33,.06)]' : 'text-[#3E4643] hover:bg-white/60'}`;

function Sidebar() {
  const blocked = useBlocked();
  const persona = usePersona();
  const count = blocked?.kind === 'task' && can(persona, permissionFor(blocked.event)) ? 1 : 0;
  return (
    <nav className="w-60 shrink-0 bg-bg flex flex-col overflow-y-auto px-3" aria-label="Main">
      <div className="px-2 h-16 shrink-0 flex items-center gap-2.5 mt-1">
        <span className="flex" aria-hidden><span className="h-4 w-4 rounded-full bg-[#17302A]" /><span className="h-4 w-4 rounded-full bg-[#3BB273] -ml-1.5" /></span>
        <span className="font-semibold text-[16px] tracking-[-0.02em]">Lead to Onboarding</span>
      </div>
      <PersonaSwitcher />
      {GROUPS.map((g) => {
        const items = g.items.filter((n) => persona && canSee(persona, n.to));
        if (!items.length) return null;
        return (
          <div key={g.label} className="mt-5">
            <div className="px-3 pb-1.5 text-[12.5px] text-muted">{g.label}</div>
            <ul className="space-y-0.5">
              {items.map(({ to, label, icon: Icon, badge }) => (
                <li key={to}>
                  <NavLink to={to} end={to === '/'} className={linkCls}>
                    <Icon size={17} strokeWidth={1.75} aria-hidden />
                    <span className="flex-1 truncate">{label}</span>
                    {badge && count > 0 && <span className="pill-count bg-[#C2410C]" aria-label={`${count} task waiting`}>{count}</span>}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      <div className="mt-5 mb-4">
        <div className="px-3 pb-1.5 text-[12.5px] text-muted">Not built yet</div>
        <ul>
          {ROADMAP.map((r) => (
            <li key={r} className="flex items-center gap-3 px-3 py-[6px] text-[13.5px] text-muted/70" title="Outside one lead's journey">
              <Lock size={15} aria-hidden />{r}
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}

function TopBar() {
  const { cursor, events, playing, speed, play, pause, step, back, reset, setSpeed } = useSim();
  const blocked = useBlocked();
  const day = events[Math.max(0, cursor - 1)]?.day ?? 0;
  const done = cursor >= events.length;
  return (
    <header className="h-16 shrink-0 bg-bg flex items-center gap-4 px-8">
      <div className="min-w-0">
        <div className="text-[12.5px] text-muted">Demo story</div>
        <div className="text-[14px] font-medium truncate">{scenario.name}</div>
      </div>
      <div className="ml-auto flex items-center gap-1.5" role="group" aria-label="Timeline controls">
        <button className="btn !px-2" onClick={back} disabled={cursor === 0} aria-label="Step back"><SkipBack size={15} /></button>
        {playing ? (
          <button className="btn btn-primary w-20 justify-center" onClick={pause} aria-label="Pause"><Pause size={15} />Pause</button>
        ) : (
          <button className="btn btn-primary w-20 justify-center" onClick={play} disabled={done} aria-label="Play"><Play size={15} />Play</button>
        )}
        <button className="btn !px-2" onClick={() => step()} disabled={done || !!blocked} aria-label="Step forward"><SkipForward size={15} /></button>
        <button className="btn !px-2" onClick={reset} aria-label="Reset"><RotateCcw size={15} /></button>
        <div className="flex rounded-md border border-line overflow-hidden ml-1" role="radiogroup" aria-label="Speed">
          {([1, 2, 4] as const).map((s) => (
            <button key={s} role="radio" aria-checked={speed === s} onClick={() => setSpeed(s)} className={`px-2 py-1 text-xs tnum ${speed === s ? 'bg-ink text-white' : 'bg-white hover:bg-bg'}`}>
              {s}×
            </button>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-3 w-64">
        <div className="flex-1">
          <div className="flex justify-between text-xs text-muted tnum">
            <span>Day {day}</span>
            <span>Event {cursor}/{events.length}</span>
          </div>
          <div className="h-1.5 rounded-full bg-line mt-1 overflow-hidden">
            <div className="h-full bg-accent transition-all" style={{ width: `${(cursor / events.length) * 100}%` }} />
          </div>
        </div>
        {blocked && (
          <span className="chip bg-[#FEF3C7] text-human" title="The simulation is waiting for a person">
            <Hand size={12} />Waiting
          </span>
        )}
      </div>
      <SimBadge />
    </header>
  );
}

function Toasts() {
  const { toasts, dismissToast } = useSim();
  return (
    <div className="fixed right-5 bottom-14 z-50 space-y-2 w-96" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`card p-3 shadow-lg flex gap-2 text-[13px] enter ${t.tone === 'warn' ? 'border-l-4 !border-l-warn' : 'border-l-4 !border-l-accent'}`}>
          <p className="flex-1">{t.text}</p>
          <button aria-label="Dismiss" onClick={() => dismissToast(t.id)} className="text-muted"><X size={14} /></button>
        </div>
      ))}
    </div>
  );
}

/** Drives the clock: steps while playing, and counts simulated waiting minutes while a person is needed. */
function Ticker() {
  const playing = useSim((s) => s.playing);
  const speed = useSim((s) => s.speed);
  const blocked = useBlocked();
  useEffect(() => {
    if (!playing || blocked) return;
    const t = setInterval(() => useSim.getState().step(), 1400 / speed);
    return () => clearInterval(t);
  }, [playing, speed, blocked]);
  useEffect(() => {
    if (blocked?.kind !== 'task') return;
    const t = setInterval(() => useSim.getState().tickWait(), 1000 / speed);
    return () => clearInterval(t);
  }, [blocked, speed]);
  return null;
}

export function Shell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const persona = usePersona();
  useEffect(() => {
    document.querySelector('main')?.scrollTo(0, 0);
  }, [pathname]);
  if (!persona) return <PersonaPicker />;
  return (
    <div className="h-full flex flex-col">
      <div className="flex flex-1 min-h-0">
        <Sidebar />
        <div className="flex-1 min-w-0 flex flex-col">
          <TopBar />
          <main className="flex-1 overflow-y-auto"><RouteGuard>{children}</RouteGuard></main>
        </div>
      </div>
      <footer className="h-9 shrink-0 bg-bg flex items-center justify-center">
        <span className="chip bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]">{scenario.honestyChip}</span>
      </footer>
      <Overlays />
      <DealDrawer />
      <Toasts />
      <Ticker />
    </div>
  );
}
