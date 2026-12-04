export type Actor = 'agent' | 'rule' | 'human' | 'system';
export type StageId = 'capture' | 'qualify' | 'route' | 'engage' | 'propose' | 'negotiate' | 'handoff';
export type Level = 0 | 1 | 2; // 0 Suggest, 1 Draft & confirm, 2 Bounded autonomy
export type ActionId =
  | 'enrich'
  | 'qualify_summary'
  | 'draft_outreach'
  | 'send_outreach'
  | 'classify_reply'
  | 'propose_slots'
  | 'extract_commitments'
  | 'draft_proposal'
  | 'concession_recommendation'
  | 'handoff_packet'
  | 'approve_concession'
  | 'approve_commission';

export type HitlTrigger =
  | 'low_confidence'
  | 'external_side_effect'
  | 'authority_exceeded'
  | 'money_or_compliance'
  | 'handoff_acceptance';

export type BranchId = 'main' | 'discount' | 'consent_withdrawn' | 'low_conf_enrichment' | 'no_reply';

export interface Evidence {
  label: string;
  value: string;
  source?: string;
}

export interface Commitment {
  id: string;
  text: string;
  owner: string;
  due?: string;
}

export interface InboxTaskSpec {
  id: string;
  kind: string;
  slaMinutes: number;
  options: string[];
  /** One-line ask shown on the inbox card. */
  ask?: string;
  /** The agent draft or recommendation shown in the task detail. */
  draft?: string;
}

export interface RecordField {
  value: string;
  source: string;
  confidence?: number;
  writtenBy: string;
  actor: Actor;
}

export interface LeadRecord {
  id: string;
  name: string;
  contact: string;
  loanAsk: number;
  source: string;
  state: string;
  stage: StageId;
  owner: string;
  fields: Record<string, RecordField>;
  commitments: Commitment[];
  concession?: { requestedPct: number; approvedPct?: number; status: string; condition?: string };
  commission?: { amount: number; status: string };
  handoffPacket?: { status: string };
  exceptions: { id: string; text: string; handledBy: Actor; open: boolean }[];
}

export interface SimEvent {
  id: string;
  day: number;
  clock: string;
  stage: StageId;
  actor: Actor;
  /** Additional actors for combined beats (AI proposes, rules guarantee). */
  coActors?: Actor[];
  actorName: string;
  title: string;
  detail: string;
  reason: string;
  confidence?: number;
  evidence?: Evidence[];
  autonomyAction?: ActionId;
  minLevelToAutoRun?: Level;
  hitlTrigger?: HitlTrigger;
  inboxTask?: InboxTaskSpec;
  stateAfter: string;
  patch?: {
    fields?: Record<string, RecordField>;
    owner?: string;
    concession?: LeadRecord['concession'];
    commission?: LeadRecord['commission'];
    handoffPacket?: LeadRecord['handoffPacket'];
  };
  commitments?: Commitment[];
  exception?: { id: string; text: string; handledBy: Actor; open?: boolean };
  closesException?: string;
  /** Special deterministic gates checked by the engine. */
  gate?: 'handoff_complete';
  /** Opens an overlay when applied. */
  overlay?: 'commission' | 'handoff';
  illustrative?: boolean;
  branch?: BranchId;
}

export interface AppliedMeta {
  auto: boolean;
  resolution?: string;
  override?: boolean;
  waitedMinutes?: number;
  dialLevel?: Level;
}

export interface BranchDef {
  id: BranchId;
  label: string;
  description: string;
  /** Event id where the branch replaces the main timeline. */
  replaceFrom: string;
  /** Main-timeline event id where it rejoins (exclusive). Undefined: branch ends the journey. */
  rejoinAt?: string;
  events: SimEvent[];
}
