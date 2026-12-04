import type { ZoneId } from '../data/org';
import type { SimEvent } from '../sim/types';

// Who is using the app. Each persona sees only the screens and records their job needs.
export type PersonaId = 'rep' | 'manager' | 'head' | 'onboarding' | 'evaluator';

export interface Persona {
  id: PersonaId;
  name: string;
  role: string;
  job: string;
  /** Route paths this persona may open. */
  routes: string[];
  /** Which deals they see: their own, their zone's, or everything. */
  scope: 'own' | 'zone' | 'all';
  repId?: string;
  zone?: ZoneId;
  home: string;
}

const WORK = ['/', '/pipeline', '/contacts', '/companies', '/tasks', '/inbox', '/lead'];

export const PERSONAS: Persona[] = [
  {
    id: 'rep',
    name: 'Priya Nair',
    role: 'Sales rep, Coimbatore',
    job: 'Works her own leads. Sees her pipeline, her tasks, the decisions meant for her and what she has earned.',
    routes: [...WORK, '/salescomp', '/mobile'],
    scope: 'own',
    repId: 'priya',
    zone: 'south',
    home: '/',
  },
  {
    id: 'manager',
    name: 'Arjun Rao',
    role: 'Sales manager, South',
    job: 'Runs a team of reps. Sees the team pipeline, forecast and coaching signals. Approves payouts and drafts incentive plan changes for the regional head to approve.',
    routes: [...WORK, '/forecast', '/territory', '/salescomp', '/blockers', '/coaching'],
    scope: 'zone',
    zone: 'south',
    home: '/',
  },
  {
    id: 'head',
    name: 'Meera Iyer',
    role: 'Regional sales head, South',
    job: 'Owns the region’s number. Approves big discounts, watches stuck deals and approves incentive plan changes.',
    routes: ['/', '/pipeline', '/inbox', '/lead', '/forecast', '/territory', '/salescomp', '/blockers', '/onboarding'],
    scope: 'zone',
    zone: 'south',
    home: '/',
  },
  {
    id: 'onboarding',
    name: 'Kiran Das',
    role: 'Onboarding owner',
    job: 'Takes over won customers. Sees the onboarding queue and accepts handoff packets only when they are complete.',
    routes: ['/', '/inbox', '/onboarding', '/contacts', '/lead'],
    scope: 'zone',
    zone: 'south',
    home: '/onboarding',
  },
  {
    id: 'evaluator',
    name: 'Evaluator',
    role: 'Product walkthrough (sees everything)',
    job: 'For reviewing the prototype. Sees every screen, including the AI controls and the product notes, and can act for anyone.',
    routes: ['*'],
    scope: 'all',
    home: '/',
  },
];

export const personaById = (id: PersonaId) => PERSONAS.find((p) => p.id === id)!;
export const canSee = (p: Persona, path: string) => p.routes.includes('*') || p.routes.includes(path);

/** Who must act on a waiting step. */
export function ownerOf(e: SimEvent): PersonaId {
  if (e.autonomyAction === 'approve_concession') return 'head';
  if (e.autonomyAction === 'approve_commission') return 'manager';
  if (e.stage === 'handoff' && e.actor === 'human') return 'onboarding';
  return 'rep';
}

// ---------- Role-based access control ----------
// One matrix decides what each role may do. Screens and buttons ask can(); nothing checks names.
export type Permission =
  | 'lead.create'
  | 'deal.move_stage'
  | 'activity.log'
  | 'task.complete'
  | 'outreach.approve'
  | 'concession.approve'
  | 'commission.approve'
  | 'handoff.accept'
  | 'plan.view_team'
  | 'plan.edit'
  | 'plan.publish'
  | 'ai.configure'
  | 'story.control';

export const PERMISSION_LABEL: Record<Permission, string> = {
  'lead.create': 'Add leads',
  'deal.move_stage': 'Move deals between stages',
  'activity.log': 'Log calls, meetings and notes',
  'task.complete': 'Complete tasks',
  'outreach.approve': 'Work own leads (check data, approve messages)',
  'concession.approve': 'Approve discounts above 10%',
  'commission.approve': 'Approve commission payouts',
  'handoff.accept': 'Accept onboarding handoffs',
  'plan.view_team': 'See the team’s pay',
  'plan.edit': 'Draft and simulate incentive plan changes',
  'plan.publish': 'Approve and publish plan changes',
  'ai.configure': 'Change what the AI may do alone',
  'story.control': 'Play, pause and branch the demo story',
};

export const ROLE_PERMISSIONS: Record<PersonaId, Permission[]> = {
  rep: ['lead.create', 'deal.move_stage', 'activity.log', 'task.complete', 'outreach.approve', 'story.control'],
  manager: ['lead.create', 'deal.move_stage', 'activity.log', 'task.complete', 'commission.approve', 'plan.view_team', 'plan.edit', 'story.control'],
  head: ['concession.approve', 'plan.view_team', 'plan.edit', 'plan.publish', 'story.control'],
  onboarding: ['activity.log', 'task.complete', 'handoff.accept', 'story.control'],
  evaluator: Object.keys(PERMISSION_LABEL) as Permission[],
};

export const can = (p: Persona | null | undefined, perm: Permission) => !!p && ROLE_PERMISSIONS[p.id].includes(perm);

/** The permission needed to act on a waiting story step. */
export function permissionFor(e: SimEvent): Permission {
  if (e.autonomyAction === 'approve_concession') return 'concession.approve';
  if (e.autonomyAction === 'approve_commission') return 'commission.approve';
  if (e.stage === 'handoff' && e.actor === 'human') return 'handoff.accept';
  return 'outreach.approve';
}
