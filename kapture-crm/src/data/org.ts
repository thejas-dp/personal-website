import type { StageId } from '../sim/types';

// Fictional organisation and pipeline used by every intelligence module.
// Static, deterministic, illustrative. The demo lead is merged in live from the simulation (see sim/intel.ts).

export type ZoneId = 'south' | 'west' | 'north' | 'east';

export const ZONES: { id: ZoneId; label: string; head: string; cities: string }[] = [
  { id: 'south', label: 'South', head: 'Meera Iyer', cities: 'Coimbatore, Tiruppur, Erode, Salem, Madurai' },
  { id: 'west', label: 'West', head: 'Vikram Joshi', cities: 'Pune, Nashik, Surat, Rajkot' },
  { id: 'north', label: 'North', head: 'Harpreet Sandhu', cities: 'Ludhiana, Jaipur, Kanpur' },
  { id: 'east', label: 'East', head: 'Debashis Roy', cities: 'Kolkata, Bhubaneswar, Guwahati' },
];

export interface Rep {
  id: string;
  name: string;
  zone: ZoneId;
  /** Monthly disbursal quota, ₹. */
  quota: number;
  capacity: number;
  /** Open leads currently assigned (simulated). */
  openLeads: number;
  /** Median minutes to first response this month (simulated). */
  firstResponseMin: number;
  /** Share of this rep's proposals that ended in a concession above 5% (simulated). */
  concessionRate: number;
}

export const REPS: Rep[] = [
  { id: 'priya', name: 'Priya Nair', zone: 'south', quota: 5000000, capacity: 20, openLeads: 14, firstResponseMin: 6, concessionRate: 0.18 },
  { id: 'karthik', name: 'Karthik Subramanian', zone: 'south', quota: 5000000, capacity: 20, openLeads: 19, firstResponseMin: 41, concessionRate: 0.12 },
  { id: 'neha', name: 'Neha Patil', zone: 'west', quota: 6000000, capacity: 22, openLeads: 15, firstResponseMin: 9, concessionRate: 0.09 },
  { id: 'rohan', name: 'Rohan Shah', zone: 'west', quota: 6000000, capacity: 22, openLeads: 21, firstResponseMin: 14, concessionRate: 0.34 },
  { id: 'aman', name: 'Aman Gill', zone: 'north', quota: 4500000, capacity: 18, openLeads: 12, firstResponseMin: 22, concessionRate: 0.15 },
  { id: 'simran', name: 'Simran Kaur', zone: 'north', quota: 4500000, capacity: 18, openLeads: 13, firstResponseMin: 7, concessionRate: 0.11 },
  { id: 'sourav', name: 'Sourav Ghosh', zone: 'east', quota: 4000000, capacity: 16, openLeads: 16, firstResponseMin: 63, concessionRate: 0.2 },
  { id: 'ananya', name: 'Ananya Das', zone: 'east', quota: 4000000, capacity: 16, openLeads: 9, firstResponseMin: 11, concessionRate: 0.08 },
];

export type BlockerType = 'approval' | 'documents' | 'no_reply' | 'low_confidence' | 'handoff';

export const BLOCKER_META: Record<BlockerType, { label: string; owner: string }> = {
  approval: { label: 'Approval pending', owner: 'Human (approval chain)' },
  documents: { label: 'Documents missing', owner: 'Rule blocks; rep chases' },
  no_reply: { label: 'No reply', owner: 'Rule cadence, then nurture' },
  low_confidence: { label: 'Low-confidence data', owner: 'Human reviews' },
  handoff: { label: 'Handoff incomplete', owner: 'Rule blocks handoff' },
};

export interface Deal {
  id: string;
  company: string;
  city: string;
  zone: ZoneId;
  rep: string; // Rep id
  ask: number;
  stage: StageId;
  status: 'open' | 'won' | 'lost';
  idleDays: number;
  /** Rep has committed this deal for the month. */
  committed: boolean;
  concessionPct?: number;
  blocker?: { type: BlockerType; text: string; days: number };
  /** Won deals: onboarding status. */
  onboarding?: { owner: string; packet: 'complete' | 'incomplete'; acceptedDay?: number; missing?: string };
  demo?: boolean;
}

const d = (x: Omit<Deal, 'status' | 'committed' | 'idleDays'> & Partial<Deal>): Deal => ({
  status: 'open',
  committed: false,
  idleDays: 0,
  ...x,
});

export const DEALS: Deal[] = [
  // South
  d({ id: 'L-1912', company: 'Sri Murugan Rice Mills', city: 'Erode', zone: 'south', rep: 'priya', ask: 2800000, stage: 'handoff', status: 'won', committed: true, concessionPct: 4, onboarding: { owner: 'Kiran Das', packet: 'complete', acceptedDay: 2 } }),
  d({ id: 'L-1940', company: 'Kongu Poultry Feeds', city: 'Tiruppur', zone: 'south', rep: 'priya', ask: 2400000, stage: 'handoff', status: 'won', committed: true, concessionPct: 0, onboarding: { owner: 'Kiran Das', packet: 'complete', acceptedDay: 4 } }),
  d({ id: 'L-1987', company: 'Sundaram Textiles', city: 'Tiruppur', zone: 'south', rep: 'karthik', ask: 4000000, stage: 'negotiate', idleDays: 3, committed: true, blocker: { type: 'documents', text: 'Sanction letter unsigned', days: 3 } }),
  d({ id: 'L-2003', company: 'Kaveri Cold Storage', city: 'Erode', zone: 'south', rep: 'karthik', ask: 2500000, stage: 'propose', idleDays: 2, committed: true }),
  d({ id: 'L-2017', company: 'Nilgiri Spice Exports', city: 'Ooty', zone: 'south', rep: 'priya', ask: 1800000, stage: 'engage', idleDays: 5, blocker: { type: 'no_reply', text: 'No reply in 5 days; WhatsApp window closed', days: 5 } }),
  d({ id: 'L-2032', company: 'Lakshmi Auto Parts', city: 'Salem', zone: 'south', rep: 'karthik', ask: 900000, stage: 'qualify', idleDays: 1, blocker: { type: 'low_confidence', text: 'Turnover field confidence 0.58', days: 1 } }),
  d({ id: 'L-2038', company: 'Palani Dairy Co-op', city: 'Dindigul', zone: 'south', rep: 'priya', ask: 600000, stage: 'route' }),
  d({ id: 'L-1955', company: 'Madurai Brass Works', city: 'Madurai', zone: 'south', rep: 'karthik', ask: 1500000, stage: 'handoff', status: 'won', committed: true, concessionPct: 7, onboarding: { owner: 'Kiran Das', packet: 'incomplete', missing: 'Rate-review commitment has no owner' } }),
  // West
  d({ id: 'L-1901', company: 'Deccan Agro Equipments', city: 'Pune', zone: 'west', rep: 'neha', ask: 3500000, stage: 'handoff', status: 'won', committed: true, concessionPct: 3, onboarding: { owner: 'Farah Khan', packet: 'complete', acceptedDay: 1 } }),
  d({ id: 'L-1933', company: 'Nashik Grape Growers FPO', city: 'Nashik', zone: 'west', rep: 'neha', ask: 2200000, stage: 'handoff', status: 'won', committed: true, concessionPct: 0, onboarding: { owner: 'Farah Khan', packet: 'complete', acceptedDay: 3 } }),
  d({ id: 'L-1971', company: 'Surat Zari Traders', city: 'Surat', zone: 'west', rep: 'rohan', ask: 5000000, stage: 'negotiate', idleDays: 1, committed: true, concessionPct: 11, blocker: { type: 'approval', text: '11% concession waiting on regional head', days: 2 } }),
  d({ id: 'L-1994', company: 'Rajkot Castings', city: 'Rajkot', zone: 'west', rep: 'rohan', ask: 3000000, stage: 'propose', idleDays: 4, committed: true }),
  d({ id: 'L-2011', company: 'Kolhapur Jaggery Co', city: 'Kolhapur', zone: 'west', rep: 'neha', ask: 1200000, stage: 'engage', idleDays: 1 }),
  d({ id: 'L-2026', company: 'Pune Precision Tools', city: 'Pune', zone: 'west', rep: 'rohan', ask: 2600000, stage: 'qualify' }),
  d({ id: 'L-1920', company: 'Vapi Chem Packaging', city: 'Vapi', zone: 'west', rep: 'rohan', ask: 1900000, stage: 'negotiate', status: 'lost', concessionPct: 14 }),
  // North
  d({ id: 'L-1915', company: 'Ludhiana Hosiery House', city: 'Ludhiana', zone: 'north', rep: 'simran', ask: 3200000, stage: 'handoff', status: 'won', committed: true, concessionPct: 5, onboarding: { owner: 'Rahul Mehta', packet: 'complete', acceptedDay: 2 } }),
  d({ id: 'L-1962', company: 'Jaipur Blue Pottery Exports', city: 'Jaipur', zone: 'north', rep: 'aman', ask: 1600000, stage: 'negotiate', idleDays: 6, committed: true, blocker: { type: 'documents', text: 'GST returns for 2 quarters missing', days: 6 } }),
  d({ id: 'L-1999', company: 'Kanpur Leather Craft', city: 'Kanpur', zone: 'north', rep: 'aman', ask: 2700000, stage: 'propose', idleDays: 2 }),
  d({ id: 'L-2021', company: 'Amritsar Dry Fruits', city: 'Amritsar', zone: 'north', rep: 'simran', ask: 1100000, stage: 'engage', idleDays: 0, committed: false }),
  d({ id: 'L-2035', company: 'Panipat Handloom Works', city: 'Panipat', zone: 'north', rep: 'simran', ask: 2000000, stage: 'propose', idleDays: 1, committed: true }),
  // East
  d({ id: 'L-1908', company: 'Howrah Steel Fabricators', city: 'Kolkata', zone: 'east', rep: 'ananya', ask: 2900000, stage: 'handoff', status: 'won', committed: true, concessionPct: 2, onboarding: { owner: 'Tania Bose', packet: 'complete', acceptedDay: 5 } }),
  d({ id: 'L-1949', company: 'Odisha Seafood Processors', city: 'Bhubaneswar', zone: 'east', rep: 'sourav', ask: 3800000, stage: 'negotiate', idleDays: 8, committed: true, blocker: { type: 'no_reply', text: 'Customer silent after proposal; 8 days', days: 8 } }),
  d({ id: 'L-1983', company: 'Assam Tea Estates Supply', city: 'Guwahati', zone: 'east', rep: 'sourav', ask: 1400000, stage: 'engage', idleDays: 4 }),
  d({ id: 'L-2008', company: 'Bengal Jute Mills', city: 'Kolkata', zone: 'east', rep: 'ananya', ask: 2100000, stage: 'propose', idleDays: 1, committed: true }),
  d({ id: 'L-2029', company: 'Cuttack Silver Filigree', city: 'Cuttack', zone: 'east', rep: 'ananya', ask: 700000, stage: 'qualify' }),
];

// Commission plan: the rules engine computes; the agent only explains. Assumptions.
export const COMP_PLAN = {
  name: 'SME Lending Sales Plan FY27 (illustrative)',
  baseRatePct: 0.5, // % of disbursed principal
  acceleratorPct: 10, // % uplift on base once attainment ≥ 100% of quota
  concessionPenaltyPct: 20, // % of base deducted when a concession exceeds rep authority
  repAuthorityPct: 5,
  rules: [
    'Base: 0.5% of disbursed principal on each won deal.',
    'Accelerator: +10% on base for deals closed once monthly attainment is at or above 100% of quota.',
    'Concession adjustment: −20% of base when the approved concession exceeds rep authority (5%).',
    'Payout requires manager approval. Disputes reopen the calculation with the full audit trail.',
  ],
};
