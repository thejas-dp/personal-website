import { create } from 'zustand';
import { useMemo } from 'react';
import type { PersonaId } from '../config/personas';
import { personaById } from '../config/personas';
import { ACTIVITIES, COMPANY_INFO, CONTACTS, TASKS, type Activity, type CompanyInfo, type Contact, type CrmTask } from '../data/crm';
import type { Deal } from '../data/org';
import { REPS } from '../data/org';
import type { StageId } from './types';
import { useDeals } from './intel';
import { useSampleData } from './sampleStore';

// Base-CRM state a person changes in this session: new leads, stage moves, logged activity, finished tasks.
interface CrmState {
  persona: PersonaId | null;
  setPersona: (p: PersonaId | null) => void;
  newDeals: Deal[];
  newContacts: Contact[];
  newCompanies: CompanyInfo[];
  stageOverride: Record<string, StageId>;
  wonOverride: Record<string, boolean>;
  activities: Activity[];
  tasks: CrmTask[];
  doneTasks: string[];
  hiddenIntros: string[];
  openDealId: string | null;
  openDeal: (id: string | null) => void;
  addLead: (deal: Deal, contact: Contact, company: CompanyInfo, extraTasks: CrmTask[], activity: Activity) => void;
  moveStage: (dealId: string, stage: StageId | 'won') => void;
  logActivity: (a: Omit<Activity, 'id' | 'order'>) => void;
  toggleTask: (id: string) => void;
  hideIntro: (key: string) => void;
}

let seq = 100;

export const useCrm = create<CrmState>((set, get) => ({
  persona: null,
  setPersona: (persona) => set({ persona }),
  newDeals: [],
  newContacts: [],
  newCompanies: [],
  stageOverride: {},
  wonOverride: {},
  activities: [],
  tasks: [],
  doneTasks: [],
  hiddenIntros: [],
  openDealId: null,
  openDeal: (openDealId) => set({ openDealId }),
  addLead: (deal, contact, company, extraTasks, activity) =>
    set((s) => ({
      newDeals: [deal, ...s.newDeals],
      newContacts: [contact, ...s.newContacts],
      newCompanies: [company, ...s.newCompanies],
      tasks: [...extraTasks, ...s.tasks],
      activities: [activity, ...s.activities],
    })),
  moveStage: (dealId, stage) =>
    set((s) =>
      stage === 'won'
        ? { wonOverride: { ...s.wonOverride, [dealId]: true } }
        : { stageOverride: { ...s.stageOverride, [dealId]: stage }, wonOverride: { ...s.wonOverride, [dealId]: false } },
    ),
  logActivity: (a) => set((s) => ({ activities: [{ ...a, id: `a-${++seq}`, order: 1000 + seq }, ...s.activities] })),
  toggleTask: (id) => set((s) => ({ doneTasks: s.doneTasks.includes(id) ? s.doneTasks.filter((x) => x !== id) : [...s.doneTasks, id] })),
  hideIntro: (key) => set({ hiddenIntros: [...get().hiddenIntros, key] }),
}));

export function usePersona() {
  const id = useCrm((s) => s.persona);
  return id ? personaById(id) : null;
}

/** Every deal, including leads added this session and stage moves made on the board. */
export function useAllDeals(): Deal[] {
  const base = useDeals();
  const { newDeals, stageOverride, wonOverride } = useCrm();
  return useMemo(
    () =>
      [...newDeals, ...base].map((d) => {
        if (d.demo) return d;
        const stage = stageOverride[d.id] ?? d.stage;
        const won = wonOverride[d.id];
        if (won === true) return { ...d, stage: 'handoff' as StageId, status: 'won' as const, committed: true, blocker: undefined, onboarding: d.onboarding ?? { owner: 'Unassigned', packet: 'incomplete' as const, missing: 'Packet not compiled yet' } };
        return stage !== d.stage ? { ...d, stage, idleDays: 0 } : d;
      }),
    [base, newDeals, stageOverride, wonOverride],
  );
}

/** The deals this persona is allowed to see. */
export function useScopedDeals(): Deal[] {
  const all = useAllDeals();
  const p = usePersona();
  return useMemo(() => {
    if (!p || p.scope === 'all') return all;
    if (p.scope === 'own') return all.filter((d) => d.rep === p.repId);
    return all.filter((d) => d.zone === p.zone);
  }, [all, p]);
}

export function useScopedReps() {
  const p = usePersona();
  if (!p || p.scope === 'all') return REPS;
  if (p.scope === 'own') return REPS.filter((r) => r.id === p.repId);
  return REPS.filter((r) => r.zone === p.zone);
}

export function useContacts() {
  const added = useCrm((s) => s.newContacts);
  const extra = useSampleData().contacts;
  return useMemo(() => [...added, ...CONTACTS, ...extra], [added, extra]);
}

export function useCompanyInfo() {
  const added = useCrm((s) => s.newCompanies);
  const extra = useSampleData().companies;
  return useMemo(() => [...added, ...COMPANY_INFO, ...extra], [added, extra]);
}

export function useActivities() {
  const added = useCrm((s) => s.activities);
  const extra = useSampleData().activities;
  return useMemo(() => [...added, ...ACTIVITIES, ...extra], [added, extra]);
}

export function useTasks() {
  const added = useCrm((s) => s.tasks);
  const extra = useSampleData().tasks;
  return useMemo(() => [...added, ...TASKS, ...extra], [added, extra]);
}
