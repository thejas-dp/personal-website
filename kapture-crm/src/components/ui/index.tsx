import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Bot, Cog, GitBranch, Info, User, type LucideIcon } from 'lucide-react';
import { ACTOR_META, COST_TOOLTIP, LOW_CONFIDENCE_THRESHOLD } from '../../config/constants';
import { formatINR } from '../../config/scenario';
import type { Actor } from '../../sim/types';

const ACTOR_ICON: Record<Actor, LucideIcon> = { agent: Bot, rule: GitBranch, human: User, system: Cog };

export function ActorTag({ actor, size = 'md' }: { actor: Actor; size?: 'sm' | 'md' }) {
  const m = ACTOR_META[actor];
  const Icon = ACTOR_ICON[actor];
  return (
    <span className="chip" style={{ color: m.fg, background: m.bg, fontSize: size === 'sm' ? 11 : 12 }}>
      <Icon size={size === 'sm' ? 11 : 13} aria-hidden />
      {m.label}
    </span>
  );
}

export function ConfidenceBar({ value }: { value: number }) {
  const low = value < LOW_CONFIDENCE_THRESHOLD;
  const color = low ? '#B45309' : value < 0.85 ? '#0F766E' : '#15803D';
  return (
    <span className="inline-flex items-center gap-2 text-xs text-muted" title={`Agent confidence ${value.toFixed(2)}`}>
      <span className="relative h-1.5 w-16 rounded-full bg-line overflow-hidden" aria-hidden>
        <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${value * 100}%`, background: color }} />
      </span>
      <span className="tnum" style={{ color: low ? color : undefined }}>
        {value.toFixed(2)} {low && '· low'}
      </span>
    </span>
  );
}

export function Illustrative() {
  return (
    <span className="chip border border-dashed border-line text-muted" style={{ fontSize: 11, padding: '0 6px', lineHeight: '18px' }} title="Scripted output. No live AI.">
      Illustrative
    </span>
  );
}

export function SimBadge({ text = 'Simulated' }: { text?: string }) {
  return <span className="chip bg-[#F1F1EE] text-muted border border-line">{text}</span>;
}

export function Popover({ trigger, children, label }: { trigger: ReactNode; children: ReactNode; label: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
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
  return (
    <span ref={ref} className="relative inline-block">
      <button type="button" aria-label={label} aria-expanded={open} onClick={() => setOpen(!open)} className="text-xs text-accent hover:underline">
        {trigger}
      </button>
      {open && (
        <span role="dialog" className="absolute z-30 left-0 top-6 w-72 card p-3 shadow-lg text-[13px] leading-snug text-ink enter">
          {children}
        </span>
      )}
    </span>
  );
}

export function CostOfWaiting({ value, compact }: { value: number; compact?: boolean }) {
  const tone = value > 1000 ? '#B91C1C' : value > 300 ? '#B45309' : '#15803D';
  return (
    <span className="inline-flex items-center gap-1.5" title={COST_TOOLTIP}>
      <span className="tnum font-semibold" style={{ color: tone, fontSize: compact ? 13 : 20 }}>
        {formatINR(value)}
      </span>
      {!compact && <span className="text-muted text-xs">at risk per idle day</span>}
      {!compact && <Info size={13} className="text-muted" aria-label={COST_TOOLTIP} />}
    </span>
  );
}

export function Callout({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' | 'bad' }) {
  const c = { info: ['#0F766E', '#F0FDFA'], warn: ['#B45309', '#FFFBEB'], bad: ['#B91C1C', '#FEF2F2'] }[tone];
  return (
    <div className="rounded-lg border-l-4 px-3 py-2 text-[13px]" style={{ borderColor: c[0], background: c[1] }}>
      {children}
    </div>
  );
}

export function Card({ title, right, children, className = '' }: { title?: ReactNode; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      {title && (
        <header className="flex items-center justify-between px-4 pt-3 pb-2">
          <h2 className="label">{title}</h2>
          {right}
        </header>
      )}
      <div className="px-4 pb-4">{children}</div>
    </section>
  );
}
