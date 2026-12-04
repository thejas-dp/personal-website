import { useState } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, X } from 'lucide-react';
import { CITY_ZONE } from '../../data/crm';
import { REPS, type Deal } from '../../data/org';
import { runLeadRules, type NewLeadInput, type RuleResult } from '../../sim/rules';
import { useAllDeals, useContacts, useCrm, usePersona } from '../../sim/crm';
import { ActorTag, Callout, Illustrative } from '../ui';

const EMPTY: NewLeadInput = { company: '', contact: '', phone: '', email: '', city: '', ask: 0, vintageYears: 0, turnoverLakh: 0, consent: true };

// Ready-made inputs that show each rule doing its job.
const EXAMPLES: { label: string; input: NewLeadInput }[] = [
  { label: 'Good lead', input: { company: 'Velan Cotton Traders', contact: 'Velan Murugesan', phone: '98431 22019', email: 'velan@velancotton.example', city: 'Salem', ask: 1200000, vintageYears: 9, turnoverLakh: 310, consent: true } },
  { label: 'Duplicate', input: { company: 'Menon Agro Trader', contact: 'Ravi M', phone: '98000 44170', email: 'accounts@menon.example', city: 'Coimbatore', ask: 1500000, vintageYears: 7, turnoverLakh: 240, consent: true } },
  { label: 'Too young', input: { company: 'Fresh Start Foods', contact: 'Asha Rao', phone: '99001 23456', email: 'asha@freshstart.example', city: 'Pune', ask: 2000000, vintageYears: 1, turnoverLakh: 40, consent: true } },
  { label: 'No consent', input: { company: 'Brahmaputra Tea Links', contact: 'Hiren Bora', phone: '94350 11122', email: 'hiren@btl.example', city: 'Guwahati', ask: 800000, vintageYears: 6, turnoverLakh: 220, consent: false } },
];

let n = 0;

export function AddLead({ onClose }: { onClose: () => void }) {
  const persona = usePersona();
  const deals = useAllDeals();
  const contacts = useContacts();
  const { addLead, openDeal } = useCrm();
  const [f, setF] = useState<NewLeadInput>(EMPTY);
  const [out, setOut] = useState<{ results: RuleResult[]; saved: boolean; id?: string; note?: string } | null>(null);
  const set = (p: Partial<NewLeadInput>) => { setF((x) => ({ ...x, ...p })); setOut(null); };

  const submit = () => {
    const load = (r: (typeof REPS)[number]) => deals.filter((d) => d.rep === r.id && d.status === 'open').length;
    const res = runLeadRules(f, load, { companies: deals.map((d) => d.company), contacts });
    if (!res.saved) return setOut({ results: res.results, saved: false });
    const id = `N-${5000 + ++n}`;
    const zone = res.zone;
    const owner = res.rep ?? REPS.find((r) => r.zone === zone)!;
    const deal: Deal = {
      id, company: f.company.trim(), city: f.city.trim(), zone, rep: owner.id, ask: f.ask,
      stage: res.eligible ? 'route' : 'qualify', status: res.eligible ? 'open' : 'lost', idleDays: 0, committed: false,
    };
    const tasks = [
      ...(!f.consent ? [{ id: `${id}-t1`, title: `Record consent from ${f.contact.trim()} before any outreach`, dealId: id, owner: owner.name, due: 'Today' as const, createdBy: 'rule' as const, why: 'No consent on file. Outreach is blocked.' }] : []),
      ...(res.eligible && f.consent ? [{ id: `${id}-t2`, title: `First call to ${f.contact.trim()}`, dealId: id, owner: owner.name, due: 'Today' as const, createdBy: 'rule' as const, why: 'New eligible leads get a first call within 30 minutes.' }] : []),
    ];
    addLead(
      deal,
      { id: `${id}-c`, name: f.contact.trim(), role: 'Owner', dealId: id, phone: f.phone, email: f.email, consent: f.consent ? 'given' : 'missing', language: '—' },
      { dealId: id, sector: 'Not set yet', vintageYears: f.vintageYears, turnoverLakh: f.turnoverLakh },
      tasks,
      { id: `${id}-a`, dealId: id, kind: 'note', text: `Lead created. Rules ran: ${res.results.map((r) => `${r.rule} ${r.outcome}`).join(', ')}.`, by: persona?.name ?? 'You', actor: 'human', when: 'Just now', order: 5000 + n },
    );
    setOut({
      results: res.results,
      saved: true,
      id,
      note: persona?.scope === 'own' && owner.id !== persona.repId ? `It went to ${owner.name}, so it will not appear in your own pipeline.` : undefined,
    });
  };

  const field = (k: keyof NewLeadInput, label: string, type: 'text' | 'number' = 'text', hint?: string) => (
    <label className="block text-[13px]">
      <span className="text-muted">{label}</span>
      <input
        className="btn w-full mt-1 text-left"
        type={type}
        value={type === 'number' ? (f[k] as number) || '' : (f[k] as string)}
        onChange={(e) => set({ [k]: type === 'number' ? Number(e.target.value) : e.target.value } as Partial<NewLeadInput>)}
        aria-label={label}
      />
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  );

  return (
    <div className="fixed inset-0 z-50 grid place-items-center" role="dialog" aria-modal="true" aria-label="Add lead">
      <button className="absolute inset-0 bg-ink/20" aria-label="Close" onClick={onClose} />
      <div className="relative card w-[880px] max-w-[95vw] max-h-[90vh] overflow-y-auto shadow-2xl">
        <header className="flex items-center justify-between px-5 h-14 border-b border-line">
          <h2 className="font-semibold text-[16px]">Add lead</h2>
          <button className="btn !px-2" aria-label="Close" onClick={onClose}><X size={14} /></button>
        </header>
        <div className="grid grid-cols-[1fr_1fr] gap-5 p-5">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-muted">Try an example:</span>
              {EXAMPLES.map((e) => <button key={e.label} className="btn !py-0.5 !px-2 text-xs" onClick={() => set(e.input)}>{e.label}</button>)}
            </div>
            {field('company', 'Business name')}
            {field('contact', 'Contact person')}
            <div className="grid grid-cols-2 gap-3">{field('phone', 'Phone', 'text', '10 digits')}{field('email', 'Email')}</div>
            <div className="grid grid-cols-2 gap-3">
              {field('city', 'City', 'text', Object.keys(CITY_ZONE).length + ' cities have a territory')}
              {field('ask', 'Loan amount (₹)', 'number')}
            </div>
            <div className="grid grid-cols-2 gap-3">{field('vintageYears', 'Years in business', 'number')}{field('turnoverLakh', 'Yearly turnover (₹ lakh)', 'number')}</div>
            <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={f.consent} onChange={(e) => set({ consent: e.target.checked })} />Customer agreed to be contacted about a loan</label>
            <button className="btn btn-primary" onClick={submit}>Save lead</button>
          </div>
          <div className="space-y-3">
            <h3 className="font-medium text-[14px]">What happens when you save</h3>
            {!out ? (
              <p className="text-[13px] text-muted">Five rules run in order: field checks, duplicates, consent, lender eligibility, then routing to the rep with the most room. Each gives a reason. No AI is involved, so the same input always gets the same answer.</p>
            ) : (
              <ol className="space-y-2.5" aria-label="Rule results">
                {out.results.map((r) => (
                  <li key={r.rule} className="flex gap-2.5 text-[13px]">
                    {r.outcome === 'pass' ? <CheckCircle2 size={16} className="text-ok shrink-0 mt-0.5" /> : r.outcome === 'warn' ? <AlertTriangle size={16} className="text-warn shrink-0 mt-0.5" /> : <XCircle size={16} className="text-bad shrink-0 mt-0.5" />}
                    <div className="flex-1"><div className="flex items-center gap-2 font-medium">{r.rule}<ActorTag actor="rule" size="sm" /></div><p className="text-muted">{r.detail}</p></div>
                  </li>
                ))}
              </ol>
            )}
            {out?.saved && (
              <Callout>
                Saved. {out.note ?? ''} {out.id && <button className="underline text-accent" onClick={() => { openDeal(out.id!); onClose(); }}>Open the lead</button>}
              </Callout>
            )}
            {out && !out.saved && <Callout tone="bad">Not saved. Fix what the rule says and save again.</Callout>}
            <div className="rounded-lg border border-dashed border-line p-3 text-xs text-muted flex gap-2">
              <ActorTag actor="agent" size="sm" />
              <span>In the full product, AI would then fill in the sector and check the turnover against public filings, asking a person when it is unsure. <Illustrative /></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
