import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { repById } from '../../sim/intel';
import { useContacts, useCrm, useScopedDeals } from '../../sim/crm';
import { Card } from '../../components/ui';
import { ModuleHeader } from '../modules/common';

const CONSENT = { given: ['Consent given', 'bg-[#DCFCE7] text-ok'], missing: ['No consent yet', 'bg-[#FEF2F2] text-bad'], withdrawn: ['Consent withdrawn', 'bg-[#FEF2F2] text-bad'] } as const;

export default function Contacts() {
  const deals = useScopedDeals();
  const all = useContacts();
  const openDeal = useCrm((s) => s.openDeal);
  const [q, setQ] = useState('');
  const [consent, setConsent] = useState('all');
  const byId = useMemo(() => new Map(deals.map((d) => [d.id, d])), [deals]);
  const rows = all.filter((c) => byId.has(c.dealId) && (consent === 'all' || c.consent === consent) && (!q || `${c.name} ${byId.get(c.dealId)!.company} ${c.email}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <div className="px-8 py-7 space-y-4 max-w-[1400px] mx-auto">
      <ModuleHeader title="Contacts" sub={`${rows.length} people you can see. Outreach to anyone without consent is blocked by a rule.`} />
      <div className="flex gap-2">
        <label className="relative">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
          <input className="btn !pl-8 w-72 text-left" placeholder="Search name, business or email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search contacts" />
        </label>
        <select className="btn" value={consent} onChange={(e) => setConsent(e.target.value)} aria-label="Filter by consent">
          <option value="all">Any consent</option><option value="given">Consent given</option><option value="missing">No consent yet</option><option value="withdrawn">Consent withdrawn</option>
        </select>
      </div>
      <Card>
        <table className="w-full text-[13px]">
          <thead><tr className="text-left text-xs text-muted"><th className="py-2 font-medium">Name</th><th className="py-2 font-medium">Business</th><th className="py-2 font-medium">Phone</th><th className="py-2 font-medium">Language</th><th className="py-2 font-medium">Owner</th><th className="py-2 font-medium">Consent</th></tr></thead>
          <tbody>
            {rows.slice(0, 200).map((c) => {
              const d = byId.get(c.dealId)!;
              const [label, cls] = CONSENT[c.consent];
              return (
                <tr key={c.id} onClick={() => openDeal(d.id)} className="border-t border-line cursor-pointer hover:bg-bg">
                  <td className="py-2"><div className="font-medium">{c.name}</div><div className="text-xs text-muted">{c.role} · {c.email}</div></td>
                  <td className="py-2">{d.company}<div className="text-xs text-muted">{d.city}</div></td>
                  <td className="py-2 tnum">{c.phone}</td>
                  <td className="py-2">{c.language}</td>
                  <td className="py-2">{repById(d.rep)?.name}</td>
                  <td className="py-2"><span className={`chip ${cls}`}>{label}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length > 200 && <p className="text-xs text-muted mt-2">Showing 200 of {rows.length}. Search to narrow down.</p>}
        {rows.length === 0 && <p className="text-[13px] text-muted py-4">No one matches. Clear the search or the consent filter.</p>}
      </Card>
    </div>
  );
}
