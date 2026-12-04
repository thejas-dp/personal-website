// Real deterministic rules that run on what a person types into the "Add lead" form.
// No AI here: the same input always gives the same answer, with a reason.
import { CITY_ZONE, CONTACTS } from '../data/crm';
import { DEALS, REPS, ZONES, type Rep, type ZoneId } from '../data/org';

export interface NewLeadInput {
  company: string;
  contact: string;
  phone: string;
  email: string;
  city: string;
  ask: number; // ₹
  vintageYears: number;
  turnoverLakh: number;
  consent: boolean;
}

export interface RuleResult {
  rule: string;
  outcome: 'pass' | 'fail' | 'warn';
  detail: string;
}

export const ELIGIBILITY = { minVintage: 3, minTurnoverLakh: 50, maxAskShareOfTurnover: 0.25 };

const digits = (s: string) => s.replace(/\D/g, '');

/** Sørensen–Dice similarity on letter pairs: a fixed, auditable fuzzy match. */
export function similarity(a: string, b: string) {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const pairs = (s: string) => {
    const n = norm(s);
    const out: string[] = [];
    for (let i = 0; i < n.length - 1; i++) out.push(n.slice(i, i + 2));
    return out;
  };
  const pa = pairs(a);
  const pb = pairs(b);
  if (!pa.length || !pb.length) return 0;
  let hits = 0;
  const pool = [...pb];
  for (const p of pa) {
    const i = pool.indexOf(p);
    if (i >= 0) {
      hits++;
      pool.splice(i, 1);
    }
  }
  return (2 * hits) / (pa.length + pb.length);
}

export const DUPLICATE_THRESHOLD = 0.85;

export function runLeadRules(
  input: NewLeadInput,
  repLoad: (r: Rep) => number,
  existing: { companies: string[]; contacts: { email: string; name: string }[] } = { companies: DEALS.map((d) => d.company), contacts: CONTACTS },
) {
  const results: RuleResult[] = [];

  // 1. Field checks
  const problems: string[] = [];
  if (input.company.trim().length < 3) problems.push('company name is too short');
  if (input.contact.trim().length < 3) problems.push('contact name is too short');
  if (digits(input.phone).length !== 10) problems.push('phone must have 10 digits');
  if (input.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(input.email)) problems.push('email format is not valid');
  if (!(input.ask > 0)) problems.push('loan amount is missing');
  results.push(
    problems.length
      ? { rule: 'Field checks', outcome: 'fail', detail: `Not saved: ${problems.join('; ')}.` }
      : { rule: 'Field checks', outcome: 'pass', detail: 'All required fields are present and well formed.' },
  );
  if (problems.length) return { results, saved: false as const };

  // 2. Duplicate check
  const companies = existing.companies;
  let best = { name: '', score: 0 };
  for (const c of companies) {
    const s = similarity(input.company, c);
    if (s > best.score) best = { name: c, score: s };
  }
  const emailHit = input.email && existing.contacts.find((c) => c.email.toLowerCase() === input.email.toLowerCase());
  if (best.score >= DUPLICATE_THRESHOLD || emailHit) {
    results.push({
      rule: 'Duplicate check',
      outcome: 'fail',
      detail: emailHit
        ? `Email already belongs to ${emailHit.name}. Not created; open the existing record instead.`
        : `“${input.company}” matches existing “${best.name}” (similarity ${best.score.toFixed(2)} ≥ ${DUPLICATE_THRESHOLD}). Not created; open the existing record instead.`,
    });
    return { results, saved: false as const };
  }
  results.push({
    rule: 'Duplicate check',
    outcome: 'pass',
    detail: `No match. Closest existing company: ${best.name || 'none'} (similarity ${best.score.toFixed(2)}, threshold ${DUPLICATE_THRESHOLD}).`,
  });

  // 3. Consent
  results.push(
    input.consent
      ? { rule: 'Consent (DPDP)', outcome: 'pass', detail: 'Consent recorded for loan enquiry. Outreach is allowed.' }
      : { rule: 'Consent (DPDP)', outcome: 'warn', detail: 'No consent on file. Lead saved, but all outreach is blocked until consent is recorded. A task was created.' },
  );

  // 4. Eligibility
  const reasons: string[] = [];
  if (input.vintageYears < ELIGIBILITY.minVintage) reasons.push(`business is ${input.vintageYears} yrs old (minimum ${ELIGIBILITY.minVintage})`);
  if (input.turnoverLakh < ELIGIBILITY.minTurnoverLakh) reasons.push(`turnover ₹${input.turnoverLakh} L (minimum ₹${ELIGIBILITY.minTurnoverLakh} L)`);
  const share = input.ask / (input.turnoverLakh * 100000 || 1);
  if (share > ELIGIBILITY.maxAskShareOfTurnover) reasons.push(`ask is ${Math.round(share * 100)}% of turnover (maximum ${ELIGIBILITY.maxAskShareOfTurnover * 100}%)`);
  const eligible = reasons.length === 0;
  results.push(
    eligible
      ? { rule: 'Eligibility (lender policy)', outcome: 'pass', detail: `Eligible: ${input.vintageYears} yrs, ₹${input.turnoverLakh} L turnover, ask is ${Math.round(share * 100)}% of turnover.` }
      : { rule: 'Eligibility (lender policy)', outcome: 'fail', detail: `Not eligible: ${reasons.join('; ')}. Saved as disqualified with this reason.` },
  );

  // 5. Routing
  const zone: ZoneId | undefined = CITY_ZONE[input.city.trim().toLowerCase()];
  let rep: Rep | undefined;
  if (eligible) {
    if (!zone) {
      results.push({ rule: 'Routing', outcome: 'warn', detail: `City “${input.city}” is not in any territory. Sent to the sales manager to assign.` });
    } else {
      const candidates = REPS.filter((r) => r.zone === zone && repLoad(r) / r.capacity < 0.9).sort((a, b) => repLoad(a) / a.capacity - repLoad(b) / b.capacity);
      rep = candidates[0];
      const skipped = REPS.filter((r) => r.zone === zone && repLoad(r) / r.capacity >= 0.9).map((r) => r.name);
      results.push(
        rep
          ? {
              rule: 'Routing',
              outcome: 'pass',
              detail: `${ZONES.find((z) => z.id === zone)?.label} zone. Assigned to ${rep.name} (${repLoad(rep)}/${rep.capacity} leads, lowest load).${skipped.length ? ` Skipped at capacity: ${skipped.join(', ')}.` : ''}`,
            }
          : { rule: 'Routing', outcome: 'warn', detail: 'Every rep in the zone is above 90% capacity. Escalated to the sales manager.' },
      );
    }
  }
  return { results, saved: true as const, eligible, zone: zone ?? 'south', rep };
}
