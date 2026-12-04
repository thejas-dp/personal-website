import { useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Check, ChevronsUpDown, Lock, ShieldCheck, X } from 'lucide-react';
import { canSee, PERMISSION_LABEL, PERSONAS, ROLE_PERMISSIONS, type Permission, type PersonaId } from '../../config/personas';
import { useCrm, usePersona } from '../../sim/crm';
import { scenario } from '../../config/scenario';

const initials = (n: string) => n.split(' ').map((x) => x[0]).join('').slice(0, 2);

/** First screen: pick who you are. Every screen and button after this follows that role's permissions. */
export function PersonaPicker() {
  const setPersona = useCrm((s) => s.setPersona);
  const navigate = useNavigate();
  const choose = (id: PersonaId) => {
    setPersona(id);
    navigate(PERSONAS.find((p) => p.id === id)!.home);
  };
  return (
    <div className="h-full overflow-y-auto bg-bg">
      <div className="max-w-5xl mx-auto px-6 py-12">
        <h1 className="text-[28px] font-semibold tracking-tight">Who are you today?</h1>
        <p className="text-[15px] text-muted mt-2 max-w-2xl">
          One loan lead, {scenario.lead.company}, moves from first contact to onboarding. Each person below sees only the screens and decisions their job needs. You can switch at any time from the bottom of the menu.
        </p>
        <div className="grid grid-cols-2 gap-4 mt-8">
          {PERSONAS.map((p) => (
            <button key={p.id} onClick={() => choose(p.id)} className={`card p-5 text-left hover:border-accent focus-visible:border-accent ${p.id === 'evaluator' ? 'col-span-2 bg-surface' : ''}`} aria-label={`Continue as ${p.name}`}>
              <div className="flex items-center gap-3">
                <span className={`h-10 w-10 rounded-full grid place-items-center font-semibold text-sm ${p.id === 'evaluator' ? 'bg-ink text-white' : 'bg-accent-soft text-accent'}`}>{p.id === 'evaluator' ? <ShieldCheck size={18} /> : initials(p.name)}</span>
                <div>
                  <div className="font-semibold text-[15px]">{p.name}</div>
                  <div className="text-[13px] text-muted">{p.role}</div>
                </div>
              </div>
              <p className="text-[13px] mt-3">{p.job}</p>
              <div className="flex flex-wrap gap-1.5 mt-3">
                {ROLE_PERMISSIONS[p.id].filter((x) => x !== 'story.control').slice(0, p.id === 'evaluator' ? 0 : 6).map((perm) => (
                  <span key={perm} className="chip bg-bg border border-line text-muted" style={{ fontSize: 11 }}>{PERMISSION_LABEL[perm]}</span>
                ))}
                {p.id === 'evaluator' && <span className="chip bg-bg border border-line text-muted" style={{ fontSize: 11 }}>Every permission</span>}
              </div>
            </button>
          ))}
        </div>
        <p className="text-xs text-muted mt-6">{scenario.honestyChip}</p>
      </div>
    </div>
  );
}

/** Sidebar footer: current role, switcher and what this role is allowed to do. */
export function PersonaSwitcher() {
  const p = usePersona();
  const setPersona = useCrm((s) => s.setPersona);
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [access, setAccess] = useState(false);
  if (!p) return null;
  return (
    <div className="relative bg-white rounded-2xl shadow-[0_1px_2px_rgba(28,35,33,.05)] p-1.5">
      <button className="w-full flex items-center gap-2.5 rounded-xl px-2 py-2 hover:bg-bg text-left" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Switch person">
        <span className={`h-8 w-8 shrink-0 rounded-full grid place-items-center font-semibold text-xs ${p.id === 'evaluator' ? 'bg-ink text-white' : 'bg-accent-soft text-accent'}`}>{p.id === 'evaluator' ? <ShieldCheck size={15} /> : initials(p.name)}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-medium truncate">{p.name}</span>
          <span className="block text-xs text-muted truncate">{p.role}</span>
        </span>
        <ChevronsUpDown size={14} className="text-muted" />
      </button>
      <button className="text-[12.5px] text-accent px-2 pb-1 hover:underline" onClick={() => setAccess(true)}>What can I do here?</button>
      {open && (
        <div className="absolute top-full left-0 right-0 mt-1 card shadow-xl p-1.5 z-30" role="menu">
          {PERSONAS.map((x) => (
            <button key={x.id} role="menuitem" className="w-full flex items-center gap-2 rounded px-2 py-1.5 text-left text-[13px] hover:bg-bg" onClick={() => { setPersona(x.id); setOpen(false); navigate(x.home); }}>
              <span className="flex-1"><span className="font-medium">{x.name}</span><span className="block text-xs text-muted">{x.role}</span></span>
              {x.id === p.id && <Check size={14} className="text-accent" />}
            </button>
          ))}
        </div>
      )}
      {access && <AccessDialog onClose={() => setAccess(false)} />}
    </div>
  );
}

function AccessDialog({ onClose }: { onClose: () => void }) {
  const p = usePersona()!;
  const all = Object.keys(PERMISSION_LABEL) as Permission[];
  return (
    <div className="fixed inset-0 z-50 grid place-items-center" role="dialog" aria-modal="true" aria-label="Access">
      <button className="absolute inset-0 bg-ink/20" aria-label="Close" onClick={onClose} />
      <div className="relative card w-[720px] max-w-[95vw] max-h-[85vh] overflow-y-auto p-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-[16px]">Who can do what</h2>
          <button className="btn !px-2" onClick={onClose} aria-label="Close"><X size={14} /></button>
        </div>
        <p className="text-[13px] text-muted mt-1">Access is set by role, not by person. You are signed in as {p.name}. {p.scope === 'own' ? 'You see only your own deals.' : p.scope === 'zone' ? 'You see your zone’s deals.' : 'You see everything.'}</p>
        <table className="w-full text-[13px] mt-3">
          <thead>
            <tr className="text-xs text-muted text-left">
              <th className="py-1.5 font-medium">Permission</th>
              {PERSONAS.map((x) => <th key={x.id} className={`py-1.5 font-medium text-center ${x.id === p.id ? 'text-accent' : ''}`}>{x.id === 'evaluator' ? 'Evaluator' : x.name.split(' ')[0]}</th>)}
            </tr>
          </thead>
          <tbody>
            {all.map((perm) => (
              <tr key={perm} className="border-t border-line">
                <td className="py-1.5">{PERMISSION_LABEL[perm]}</td>
                {PERSONAS.map((x) => (
                  <td key={x.id} className={`py-1.5 text-center ${x.id === p.id ? 'bg-accent-soft/30' : ''}`}>
                    {ROLE_PERMISSIONS[x.id].includes(perm) ? <Check size={14} className="inline text-ok" aria-label="Allowed" /> : <span className="text-line" aria-label="Not allowed">—</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-xs text-muted mt-3">Defined in <code>config/personas.ts</code>. Screens check the same table; hidden buttons are not just greyed out.</p>
      </div>
    </div>
  );
}

/** Blocks screens the current role may not open. */
export function RouteGuard({ children }: { children: ReactNode }) {
  const p = usePersona();
  const { pathname } = useLocation();
  const setPersona = useCrm((s) => s.setPersona);
  const navigate = useNavigate();
  if (!p || canSee(p, pathname)) return <>{children}</>;
  const who = PERSONAS.filter((x) => x.id !== 'evaluator' && canSee(x, pathname));
  return (
    <div className="p-10 max-w-lg mx-auto text-center space-y-3">
      <Lock className="mx-auto text-muted" size={26} />
      <h1 className="text-[20px] font-semibold">This screen is not part of your role</h1>
      <p className="text-[13px] text-muted">{p.name} ({p.role.toLowerCase()}) does not have access here. {who.length ? `It is for: ${who.map((x) => x.name).join(', ')}.` : 'It is only for the product walkthrough.'}</p>
      <div className="flex justify-center gap-2">
        <button className="btn" onClick={() => navigate(p.home)}>Go to my home</button>
        {who[0] && <button className="btn btn-primary" onClick={() => setPersona(who[0].id)}>Switch to {who[0].name.split(' ')[0]}</button>}
        {!who[0] && <button className="btn btn-primary" onClick={() => setPersona('evaluator')}>Switch to Evaluator</button>}
      </div>
    </div>
  );
}
