import type { ReactNode } from 'react';

export const pct = (v: number) => `${Math.round(v * 100)}%`;

export function ModuleHeader({ title, sub, right }: { title: string; sub: string; right?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-5 pt-1 pb-1">
      <div className="max-w-3xl">
        <h1 className="text-[28px] font-normal tracking-[-0.025em] leading-tight">{title}</h1>
        <p className="text-[14px] text-muted mt-1.5 leading-relaxed">{sub}</p>
      </div>
      {right}
    </div>
  );
}

export function Stat({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: string }) {
  return (
    <div>
      <div className="text-[13px] text-muted">{label}</div>
      <div className="big-md mt-1.5" style={{ color: tone }}>{value}</div>
      {sub && <div className="text-[12.5px] text-muted mt-1">{sub}</div>}
    </div>
  );
}
