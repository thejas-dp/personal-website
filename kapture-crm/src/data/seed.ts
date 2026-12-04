// Fake sample data, generated from a seed so it is the same on every load and can be regenerated.
// Everything here is fictional. It fills the CRM so it can be explored without playing the demo story.
// Generated deals are never won or committed, so they do not change anyone's pay.
import type { StageId } from '../sim/types';
import { REPS, type Deal, type ZoneId } from './org';
import type { Activity, ActivityKind, CompanyInfo, Contact, CrmTask } from './crm';

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 1_000_000) / 1_000_000;
  };
}

const CITIES: Record<ZoneId, string[]> = {
  south: ['Coimbatore', 'Tiruppur', 'Erode', 'Salem', 'Madurai', 'Dindigul', 'Kochi', 'Bengaluru'],
  west: ['Pune', 'Nashik', 'Surat', 'Rajkot', 'Kolhapur', 'Ahmedabad', 'Vapi'],
  north: ['Ludhiana', 'Jaipur', 'Kanpur', 'Amritsar', 'Panipat', 'Lucknow'],
  east: ['Kolkata', 'Bhubaneswar', 'Guwahati', 'Cuttack', 'Patna'],
};
const FIRST: Record<ZoneId, string[]> = {
  south: ['Arun', 'Deepa', 'Ganesh', 'Kavitha', 'Manoj', 'Nithya', 'Rajesh', 'Sangeetha', 'Vijay', 'Divya', 'Shiju', 'Anju'],
  west: ['Rahul', 'Pooja', 'Sagar', 'Snehal', 'Kunal', 'Dhruv', 'Komal', 'Jignesh', 'Tejas', 'Mansi'],
  north: ['Rohit', 'Neelam', 'Sandeep', 'Manpreet', 'Ankit', 'Shalini', 'Varun', 'Jaspreet', 'Deepak', 'Priyanka'],
  east: ['Arindam', 'Sohini', 'Biswajit', 'Rupa', 'Subrat', 'Mitali', 'Ranjan', 'Pallavi', 'Dipankar', 'Ipsita'],
};
const LAST: Record<ZoneId, string[]> = {
  south: ['Krishnan', 'Raman', 'Selvam', 'Pillai', 'Menon', 'Nair', 'Gounder', 'Reddy', 'Varghese'],
  west: ['Pawar', 'Desai', 'Shinde', 'Patel', 'Mehta', 'Kulkarni', 'Thakkar', 'Bhosale'],
  north: ['Verma', 'Sharma', 'Arora', 'Gupta', 'Saini', 'Chauhan', 'Bedi', 'Tiwari'],
  east: ['Chatterjee', 'Das', 'Mishra', 'Bose', 'Nayak', 'Saikia', 'Mukherjee', 'Sahu'],
};
const LANG: Record<ZoneId, string> = { south: 'Tamil, English', west: 'Marathi, Hindi', north: 'Hindi, Punjabi', east: 'Bengali, English' };
const SECTORS = [
  ['Agro', 'Agri-input wholesale'], ['Textiles', 'Textiles'], ['Foods', 'Food processing'], ['Engineering', 'Precision engineering'],
  ['Traders', 'General trading'], ['Pharma Distributors', 'Pharma distribution'], ['Plastics', 'Plastic moulding'], ['Logistics', 'Transport and logistics'],
  ['Spices', 'Spice processing'], ['Auto Components', 'Auto parts'], ['Packaging', 'Packaging'], ['Furniture', 'Furniture making'],
  ['Electricals', 'Electrical goods'], ['Dairy', 'Dairy'], ['Garments', 'Garment export'], ['Hardware', 'Hardware retail'],
] as const;
const PREFIX = ['Sri', 'New', 'Royal', 'Shree', 'Golden', 'Sunrise', 'Star', 'Classic', 'Prime', 'United', 'Modern', 'Lotus', 'Ganga', 'Kaveri', 'Everest', 'Vishal'];
const ROLES = ['Proprietor', 'Owner', 'Partner', 'Director', 'Finance Head', 'Managing Partner'];
// Mostly early-stage, as a real pipeline is.
const STAGE_MIX: StageId[] = ['capture', 'capture', 'capture', 'qualify', 'qualify', 'qualify', 'route', 'route', 'engage', 'engage', 'engage', 'propose', 'propose', 'negotiate'];
const NOTES: Record<ActivityKind, string[]> = {
  call: ['Asked about tenure options.', 'Wants a callback after GST filing.', 'Discussed collateral requirements.', 'Interested; comparing with a bank offer.'],
  whatsapp: ['Intro message sent from the approved template.', 'Shared the document checklist.', 'Customer replied: "please call tomorrow".'],
  email: ['Sent eligibility summary.', 'Follow-up: cadence step 2.', 'Proposal sent from rate card RC-2026-Q4.'],
  meeting: ['Visited the shop floor. Seasonal stock build-up.', 'Met the partners. Decision next week.'],
  note: ['Bank statements for 6 months received.', 'ITR for last two years pending.', 'Prefers Tamil for calls.'],
};
const TASK_TITLES: [string, CrmTask['createdBy'], string | undefined][] = [
  ['Call back about tenure', 'human', undefined],
  ['Collect last 6 months of bank statements', 'rule', 'Document checklist incomplete.'],
  ['Follow up: no reply in 3 days', 'rule', 'Cadence rule: no reply after 3 days.'],
  ['Check turnover figure (AI unsure)', 'agent', 'AI confidence below 0.70, so a person checks.'],
  ['Send proposal', 'agent', 'Customer passed eligibility; AI drafted a proposal for review.'],
  ['Record consent before outreach', 'rule', 'No consent on file.'],
];

export interface SampleData {
  deals: Deal[];
  contacts: Contact[];
  companies: CompanyInfo[];
  activities: Activity[];
  tasks: CrmTask[];
}

export function generateSample(seed: number, count: number): SampleData {
  const r = rng(seed);
  const pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)];
  const deals: Deal[] = [];
  const contacts: Contact[] = [];
  const companies: CompanyInfo[] = [];
  const activities: Activity[] = [];
  const tasks: CrmTask[] = [];
  const used = new Set<string>();
  for (let i = 0; i < count; i++) {
    const rep = REPS[Math.floor(r() * REPS.length)];
    const z = rep.zone;
    const [word, sector] = pick(SECTORS);
    let company = `${pick(PREFIX)} ${pick(LAST[z])} ${word}`;
    if (used.has(company)) company = `${company} ${['II', 'Co.', 'Group', 'Enterprises'][i % 4]}`;
    used.add(company);
    const id = `S-${3000 + i}`;
    const stage = pick(STAGE_MIX);
    const lost = r() < 0.12;
    const ask = Math.round((3 + r() * 45) * 1) * 100000;
    const idle = Math.floor(r() * (stage === 'capture' ? 4 : 12));
    deals.push({
      id, company, city: pick(CITIES[z]), zone: z, rep: rep.id, ask, stage,
      status: lost ? 'lost' : 'open', idleDays: lost ? 0 : idle, committed: false,
      concessionPct: stage === 'negotiate' || stage === 'propose' ? Math.floor(r() * 9) : undefined,
      blocker: !lost && idle > 7 ? { type: pick(['no_reply', 'documents', 'approval'] as const), text: pick(['No reply after follow-ups', 'Bank statements missing', 'Rate exception waiting for approval']), days: idle } : undefined,
    });
    const fn = pick(FIRST[z]);
    const ln = pick(LAST[z]);
    const consentRoll = r();
    contacts.push({
      id: `sc-${i}`, name: `${fn} ${ln}`, role: pick(ROLES), dealId: id,
      phone: `9${Math.floor(r() * 9)}•• •• ${String(1000 + Math.floor(r() * 8999))}`,
      email: `${fn.toLowerCase()}@${company.toLowerCase().replace(/[^a-z]/g, '').slice(0, 14)}.example`,
      consent: consentRoll < 0.06 ? 'missing' : consentRoll < 0.09 ? 'withdrawn' : 'given', language: LANG[z],
    });
    companies.push({ dealId: id, sector, vintageYears: 2 + Math.floor(r() * 25), turnoverLakh: 60 + Math.floor(r() * 1400) });
    const nAct = 1 + Math.floor(r() * 3);
    for (let k = 0; k < nAct; k++) {
      const kind = pick(['call', 'whatsapp', 'email', 'meeting', 'note'] as const);
      const auto = kind === 'email' || kind === 'whatsapp';
      const byAI = auto && r() < 0.5;
      activities.push({
        id: `sa-${i}-${k}`, dealId: id, kind, text: pick(NOTES[kind]),
        by: !auto ? rep.name : byAI ? `Outreach AI (approved by ${rep.name.split(' ')[0]})` : 'Cadence rule',
        actor: !auto ? 'human' : byAI ? 'agent' : 'rule',
        when: `${1 + idle + k * 2} days ago`, order: 0 - idle * 3 - k,
      });
    }
    if (!lost && r() < 0.45) {
      const [title, createdBy, why] = pick(TASK_TITLES);
      tasks.push({ id: `sk-${i}`, title: `${title}: ${company}`, dealId: id, owner: rep.name, due: idle > 7 ? 'Overdue' : pick(['Today', 'Tomorrow', 'This week'] as const), createdBy, why });
    }
  }
  return { deals, contacts, companies, activities, tasks };
}

const cache = new Map<string, SampleData>();
export function sample(seed: number, count: number) {
  const k = `${seed}:${count}`;
  if (!cache.has(k)) cache.set(k, generateSample(seed, count));
  return cache.get(k)!;
}

export const DEFAULT_SEED = 2041;
export const DEFAULT_SAMPLE_SIZE = 120;
