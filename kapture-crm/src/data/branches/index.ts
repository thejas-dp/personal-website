import type { BranchDef, BranchId, SimEvent } from '../../sim/types';
import lowConf from './low_conf_enrichment.json';
import consent from './consent_withdrawn.json';
import noReply from './no_reply.json';

// Each branch replaces part of the main timeline. rejoinAt: the main event it hands back to; none means the journey ends there.
export const BRANCHES: BranchDef[] = [
  {
    id: 'low_conf_enrichment',
    label: 'Low-confidence enrichment',
    description: 'Enrichment sources conflict; a person verifies before eligibility runs.',
    replaceFrom: 'e04',
    rejoinAt: 'e05',
    events: lowConf as unknown as SimEvent[],
  },
  {
    id: 'consent_withdrawn',
    label: 'Consent withdrawn',
    description: 'Customer replies STOP; rules halt every channel and close the lead.',
    replaceFrom: 'e11',
    events: consent as unknown as SimEvent[],
  },
  {
    id: 'no_reply',
    label: 'No reply for 6 days',
    description: 'Cadence runs, the channel window closes, the lead moves to nurture.',
    replaceFrom: 'e11',
    events: noReply as unknown as SimEvent[],
  },
];

export const branchById = (id: BranchId) => BRANCHES.find((b) => b.id === id);
