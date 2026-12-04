import type { ReactNode } from 'react';
import { SimBadge } from '../../components/ui';

export const pct = (v: number) => `${Math.round(v * 100)}%`;

export function ModuleHeader({ title, sub, right }: { title: string; sub: string; right?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-[20px] font-semibold">{title}</h1>
          <SimBadge text="Reads the shared lead record" />
        </div>
        <p className="text-[13px] text-muted mt-0.5">{sub}</p>
      </div>
      {right}
    </div>
  );
}

export function Stat({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: string }) {
  return (
    <div>
      <div className="text-xs text-muted">{label}</div>
      <div className="text-[20px] font-semibold tnum" style={{ color: tone }}>{value}</div>
      {sub && <div className="text-xs text-muted">{sub}</div>}
    </div>
  );
}
