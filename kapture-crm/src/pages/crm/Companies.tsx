import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { formatINR } from '../../config/scenario';
import { repById } from '../../sim/intel';
import { useCompanyInfo, useCrm, useScopedDeals } from '../../sim/crm';
import { stageLabel } from '../../components/crm/DealDrawer';
import { Card } from '../../components/ui';
import { ModuleHeader } from '../modules/common';

export default function Companies() {
  const deals = useScopedDeals();
  const info = useCompanyInfo();
  const openDeal = useCrm((s) => s.openDeal);
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<'ask' | 'turnover' | 'name'>('ask');
  const map = useMemo(() => new Map(info.map((i) => [i.dealId, i])), [info]);
  const rows = deals
    .filter((d) => !q || `${d.company} ${d.city} ${map.get(d.id)?.sector ?? ''}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (sort === 'name' ? a.company.localeCompare(b.company) : sort === 'ask' ? b.ask - a.ask : (map.get(b.id)?.turnoverLakh ?? 0) - (map.get(a.id)?.turnoverLakh ?? 0)));
  return (
    <div className="px-8 py-7 space-y-4 max-w-[1400px] mx-auto">
      <ModuleHeader title="Companies" sub={`${rows.length} businesses. Each has one loan request in this prototype.`} />
      <div className="flex gap-2">
        <label className="relative">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
          <input className="btn !pl-8 w-72 text-left" placeholder="Search name, city or sector" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search companies" />
        </label>
        <select className="btn" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sort">
          <option value="ask">Biggest loan first</option><option value="turnover">Biggest turnover first</option><option value="name">A to Z</option>
        </select>
      </div>
      <Card>
        <table className="w-full text-[13px]">
          <thead><tr className="text-left text-xs text-muted"><th className="py-2 font-medium">Business</th><th className="py-2 font-medium">Sector</th><th className="py-2 font-medium text-right">Years</th><th className="py-2 font-medium text-right">Turnover</th><th className="py-2 font-medium text-right">Loan asked</th><th className="py-2 font-medium pl-4">Stage</th><th className="py-2 font-medium">Owner</th></tr></thead>
          <tbody>
            {rows.slice(0, 200).map((d) => {
              const i = map.get(d.id);
              return (
                <tr key={d.id} onClick={() => openDeal(d.id)} className="border-t border-line cursor-pointer hover:bg-bg">
                  <td className="py-2"><span className="font-medium">{d.company}</span>{d.demo && <span className="chip bg-accent text-white ml-2" style={{ fontSize: 10.5 }}>Demo deal</span>}<div className="text-xs text-muted">{d.city}</div></td>
                  <td className="py-2">{i?.sector ?? '—'}</td>
                  <td className="py-2 text-right tnum">{i?.vintageYears ?? '—'}</td>
                  <td className="py-2 text-right tnum">{i ? `₹${i.turnoverLakh} L` : '—'}</td>
                  <td className="py-2 text-right tnum">{formatINR(d.ask)}</td>
                  <td className="py-2 pl-4">{stageLabel(d)}</td>
                  <td className="py-2">{repById(d.rep)?.name}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length > 200 && <p className="text-xs text-muted mt-2">Showing 200 of {rows.length}. Search to narrow down.</p>}
      </Card>
    </div>
  );
}
