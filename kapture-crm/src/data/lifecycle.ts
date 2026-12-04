import type { Actor, StageId } from '../sim/types';

// Stage × entry × exit × exceptions. Shown on the workflow graph and in Product Notes.
export const LIFECYCLE: { stage: StageId; entry: string; exit: string; exceptions: { text: string; handledBy: Actor }[] }[] = [
  {
    stage: 'capture',
    entry: 'Form, API or call lead arrives',
    exit: 'Valid, de-duplicated, consent recorded',
    exceptions: [
      { text: 'Duplicate: rule merges or flags', handledBy: 'rule' },
      { text: 'Missing consent: rule blocks outreach', handledBy: 'rule' },
      { text: 'Malformed data: rule rejects', handledBy: 'rule' },
    ],
  },
  {
    stage: 'qualify',
    entry: 'Captured lead',
    exit: 'Eligible, not eligible, or nurture',
    exceptions: [
      { text: 'Low-confidence enrichment: human reviews', handledBy: 'human' },
      { text: 'Data conflict: human decides', handledBy: 'human' },
      { text: 'Eligibility fails: rule disqualifies with reason', handledBy: 'rule' },
    ],
  },
  {
    stage: 'route',
    entry: 'Qualified',
    exit: 'Assigned to a rep within capacity',
    exceptions: [
      { text: 'No rep available: rule escalates to manager', handledBy: 'rule' },
      { text: 'Language or territory mismatch: rule reroutes', handledBy: 'rule' },
    ],
  },
  {
    stage: 'engage',
    entry: 'Assigned',
    exit: 'Meeting booked or lead nurtured',
    exceptions: [
      { text: 'No reply: rule cadence, then nurture', handledBy: 'rule' },
      { text: 'Channel window closed: rule switches channel or template', handledBy: 'rule' },
      { text: 'Ambiguous reply: human classifies', handledBy: 'human' },
      { text: 'Consent withdrawn: rule halts all outreach, closes Lost', handledBy: 'rule' },
    ],
  },
  {
    stage: 'propose',
    entry: 'Meeting held',
    exit: 'Proposal sent',
    exceptions: [
      { text: 'Commitment unclear: human confirms', handledBy: 'human' },
      { text: 'Price not in rate card: human decides', handledBy: 'human' },
    ],
  },
  {
    stage: 'negotiate',
    entry: 'Proposal sent',
    exit: 'Won or Lost',
    exceptions: [
      { text: 'Concession over authority: human approval chain', handledBy: 'human' },
      { text: 'Approval SLA breach: rule escalates', handledBy: 'rule' },
      { text: 'Customer withdraws: rule closes Lost with reason', handledBy: 'rule' },
    ],
  },
  {
    stage: 'handoff',
    entry: 'Won',
    exit: 'Onboarding owner accepts a complete packet',
    exceptions: [
      { text: 'Missing documents or commitment owner: rule blocks handoff', handledBy: 'rule' },
      { text: 'Owner rejects packet: human returns it to sales', handledBy: 'human' },
    ],
  },
];
