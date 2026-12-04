import type { Actor } from '../sim/types';

// Base CRM records: people, company facts, tasks and activity history. All fictional.
// Each company in this prototype has one deal, so company and deal share the deal id.

export interface Contact {
  id: string;
  name: string;
  role: string;
  dealId: string;
  phone: string;
  email: string;
  consent: 'given' | 'withdrawn' | 'missing';
  language: string;
}

export interface CompanyInfo {
  dealId: string;
  sector: string;
  vintageYears: number;
  turnoverLakh: number; // annual turnover, ₹ lakh
}

const C = (id: string, name: string, role: string, dealId: string, phone: string, email: string, language: string, consent: Contact['consent'] = 'given'): Contact => ({
  id, name, role, dealId, phone, email, language, consent,
});

export const CONTACTS: Contact[] = [
  C('c-01', 'Ravi Menon', 'Proprietor', 'L-2041', '98•• •• 4417', 'ravi@menonagro.example', 'Tamil, English'),
  C('c-02', 'Senthil Kumar', 'Managing Partner', 'L-1912', '94•• •• 2210', 'senthil@srimurugan.example', 'Tamil'),
  C('c-03', 'Lakshmi Narayanan', 'Owner', 'L-1940', '99•• •• 7731', 'lakshmi@kongufeeds.example', 'Tamil, English'),
  C('c-04', 'Suresh Sundaram', 'Director', 'L-1987', '98•• •• 1180', 'suresh@sundaramtex.example', 'Tamil, English'),
  C('c-05', 'Anitha Raghavan', 'Finance Head', 'L-2003', '90•• •• 5562', 'anitha@kavericold.example', 'English'),
  C('c-06', 'Joseph Mathew', 'Proprietor', 'L-2017', '97•• •• 3309', 'joseph@nilgirispice.example', 'Malayalam, English'),
  C('c-07', 'Murali Krishnan', 'Owner', 'L-2032', '93•• •• 8846', 'murali@lakshmiauto.example', 'Tamil', 'missing'),
  C('c-08', 'Revathi Palanisamy', 'Secretary', 'L-2038', '95•• •• 6623', 'revathi@palanidairy.example', 'Tamil'),
  C('c-09', 'Kannan Pillai', 'Proprietor', 'L-1955', '96•• •• 4402', 'kannan@maduraibrass.example', 'Tamil'),
  C('c-10', 'Sachin Kulkarni', 'Managing Director', 'L-1901', '98•• •• 9015', 'sachin@deccanagro.example', 'Marathi, English'),
  C('c-11', 'Prakash Deshmukh', 'Chairman', 'L-1933', '91•• •• 3378', 'prakash@nashikgrapes.example', 'Marathi'),
  C('c-12', 'Hitesh Mehta', 'Partner', 'L-1971', '99•• •• 2041', 'hitesh@suratzari.example', 'Gujarati, Hindi'),
  C('c-13', 'Bhavesh Patel', 'Owner', 'L-1994', '97•• •• 6650', 'bhavesh@rajkotcast.example', 'Gujarati'),
  C('c-14', 'Shubhangi Jadhav', 'Proprietor', 'L-2011', '90•• •• 1127', 'shubhangi@kolhapurjaggery.example', 'Marathi'),
  C('c-15', 'Amit Joshi', 'Director', 'L-2026', '94•• •• 7783', 'amit@puneprecision.example', 'Marathi, English'),
  C('c-16', 'Nilesh Shah', 'Owner', 'L-1920', '98•• •• 5590', 'nilesh@vapichem.example', 'Gujarati', 'withdrawn'),
  C('c-17', 'Gurpreet Singh', 'Proprietor', 'L-1915', '98•• •• 3364', 'gurpreet@ludhianahosiery.example', 'Punjabi, Hindi'),
  C('c-18', 'Ritu Sharma', 'Owner', 'L-1962', '99•• •• 8812', 'ritu@jaipurblue.example', 'Hindi, English'),
  C('c-19', 'Mohammed Arif', 'Partner', 'L-1999', '93•• •• 4457', 'arif@kanpurleather.example', 'Hindi, Urdu'),
  C('c-20', 'Harjit Kaur', 'Owner', 'L-2021', '95•• •• 2296', 'harjit@amritsardryfruits.example', 'Punjabi'),
  C('c-21', 'Vivek Malik', 'Director', 'L-2035', '96•• •• 7741', 'vivek@panipathandloom.example', 'Hindi'),
  C('c-22', 'Subhash Banerjee', 'Managing Director', 'L-1908', '98•• •• 6603', 'subhash@howrahsteel.example', 'Bengali, English'),
  C('c-23', 'Pradeep Mohanty', 'Owner', 'L-1949', '94•• •• 3315', 'pradeep@odishaseafood.example', 'Odia, English'),
  C('c-24', 'Bijoy Baruah', 'Proprietor', 'L-1983', '97•• •• 8820', 'bijoy@assamtea.example', 'Assamese, Hindi'),
  C('c-25', 'Moumita Sen', 'Finance Head', 'L-2008', '90•• •• 4471', 'moumita@bengaljute.example', 'Bengali'),
  C('c-26', 'Sanjay Rout', 'Owner', 'L-2029', '91•• •• 5538', 'sanjay@cuttacksilver.example', 'Odia'),
];

export const COMPANY_INFO: CompanyInfo[] = [
  { dealId: 'L-2041', sector: 'Agri-input wholesale', vintageYears: 7, turnoverLakh: 240 },
  { dealId: 'L-1912', sector: 'Rice milling', vintageYears: 15, turnoverLakh: 900 },
  { dealId: 'L-1940', sector: 'Poultry feed', vintageYears: 9, turnoverLakh: 620 },
  { dealId: 'L-1987', sector: 'Textiles', vintageYears: 22, turnoverLakh: 1800 },
  { dealId: 'L-2003', sector: 'Cold storage', vintageYears: 6, turnoverLakh: 450 },
  { dealId: 'L-2017', sector: 'Spice export', vintageYears: 11, turnoverLakh: 380 },
  { dealId: 'L-2032', sector: 'Auto parts', vintageYears: 4, turnoverLakh: 160 },
  { dealId: 'L-2038', sector: 'Dairy co-operative', vintageYears: 18, turnoverLakh: 210 },
  { dealId: 'L-1955', sector: 'Brass manufacturing', vintageYears: 30, turnoverLakh: 520 },
  { dealId: 'L-1901', sector: 'Farm equipment', vintageYears: 12, turnoverLakh: 1400 },
  { dealId: 'L-1933', sector: 'Farmer producer organisation', vintageYears: 8, turnoverLakh: 760 },
  { dealId: 'L-1971', sector: 'Zari and textiles trading', vintageYears: 25, turnoverLakh: 2600 },
  { dealId: 'L-1994', sector: 'Metal castings', vintageYears: 14, turnoverLakh: 1100 },
  { dealId: 'L-2011', sector: 'Food processing', vintageYears: 5, turnoverLakh: 300 },
  { dealId: 'L-2026', sector: 'Precision engineering', vintageYears: 3, turnoverLakh: 680 },
  { dealId: 'L-1920', sector: 'Packaging', vintageYears: 10, turnoverLakh: 540 },
  { dealId: 'L-1915', sector: 'Hosiery', vintageYears: 20, turnoverLakh: 1300 },
  { dealId: 'L-1962', sector: 'Handicraft export', vintageYears: 9, turnoverLakh: 350 },
  { dealId: 'L-1999', sector: 'Leather goods', vintageYears: 16, turnoverLakh: 880 },
  { dealId: 'L-2021', sector: 'Dry fruit trading', vintageYears: 7, turnoverLakh: 290 },
  { dealId: 'L-2035', sector: 'Handloom', vintageYears: 13, turnoverLakh: 640 },
  { dealId: 'L-1908', sector: 'Steel fabrication', vintageYears: 19, turnoverLakh: 1250 },
  { dealId: 'L-1949', sector: 'Seafood processing', vintageYears: 11, turnoverLakh: 1500 },
  { dealId: 'L-1983', sector: 'Tea supply', vintageYears: 6, turnoverLakh: 420 },
  { dealId: 'L-2008', sector: 'Jute products', vintageYears: 28, turnoverLakh: 950 },
  { dealId: 'L-2029', sector: 'Silver handicrafts', vintageYears: 4, turnoverLakh: 120 },
];

export type ActivityKind = 'call' | 'whatsapp' | 'email' | 'meeting' | 'note';

export interface Activity {
  id: string;
  dealId: string;
  kind: ActivityKind;
  text: string;
  by: string;
  actor: Actor;
  when: string;
  order: number; // higher is more recent
}

export const ACTIVITIES: Activity[] = [
  { id: 'a-01', dealId: 'L-1987', kind: 'call', text: 'Suresh confirmed the board approved the loan; sanction letter to be signed this week.', by: 'Karthik Subramanian', actor: 'human', when: '3 days ago', order: 30 },
  { id: 'a-02', dealId: 'L-1987', kind: 'email', text: 'Sanction letter sent for e-sign (approved template).', by: 'Send-gate rule', actor: 'rule', when: '3 days ago', order: 29 },
  { id: 'a-03', dealId: 'L-2003', kind: 'meeting', text: 'Site visit at the Erode facility. Wants 12-month tenure.', by: 'Karthik Subramanian', actor: 'human', when: '2 days ago', order: 31 },
  { id: 'a-04', dealId: 'L-2017', kind: 'whatsapp', text: 'Intro message sent. No reply yet.', by: 'Outreach AI (approved by Priya)', actor: 'agent', when: '5 days ago', order: 20 },
  { id: 'a-05', dealId: 'L-2017', kind: 'email', text: 'Follow-up email sent: cadence step 2.', by: 'Cadence rule', actor: 'rule', when: '3 days ago', order: 25 },
  { id: 'a-06', dealId: 'L-1971', kind: 'call', text: 'Hitesh asked for 11% off the fee package; competitor quote attached.', by: 'Rohan Shah', actor: 'human', when: '2 days ago', order: 32 },
  { id: 'a-07', dealId: 'L-1949', kind: 'email', text: 'Proposal sent. Prices from rate card RC-2026-Q4.', by: 'Proposal AI + rate-card rule', actor: 'agent', when: '8 days ago', order: 10 },
  { id: 'a-08', dealId: 'L-1962', kind: 'note', text: 'GST returns for Q1 and Q2 still missing. Ritu says CA is on leave.', by: 'Aman Gill', actor: 'human', when: '6 days ago', order: 15 },
  { id: 'a-09', dealId: 'L-1999', kind: 'meeting', text: 'Met at Kanpur office. Interested in a working-capital line before the export season.', by: 'Aman Gill', actor: 'human', when: '2 days ago', order: 33 },
  { id: 'a-10', dealId: 'L-2008', kind: 'call', text: 'Moumita wants disbursal in two tranches.', by: 'Ananya Das', actor: 'human', when: 'Yesterday', order: 40 },
];

export interface CrmTask {
  id: string;
  title: string;
  dealId?: string;
  owner: string;
  due: 'Overdue' | 'Today' | 'Tomorrow' | 'This week';
  createdBy: Actor;
  why?: string;
}

export const TASKS: CrmTask[] = [
  { id: 'k-01', title: 'Call Joseph: switch to the approved WhatsApp template', dealId: 'L-2017', owner: 'Priya Nair', due: 'Overdue', createdBy: 'rule', why: 'No reply for 5 days and the 24-hour WhatsApp window closed.' },
  { id: 'k-02', title: 'Collect signed sanction letter', dealId: 'L-1987', owner: 'Karthik Subramanian', due: 'Today', createdBy: 'rule', why: 'Deal is committed but the document gate is open.' },
  { id: 'k-03', title: 'Verify turnover for Lakshmi Auto Parts (AI confidence 0.58)', dealId: 'L-2032', owner: 'Karthik Subramanian', due: 'Today', createdBy: 'agent', why: 'AI is unsure, so a person checks before eligibility runs.' },
  { id: 'k-04', title: 'Record consent before any outreach to Murali Krishnan', dealId: 'L-2032', owner: 'Karthik Subramanian', due: 'Today', createdBy: 'rule', why: 'No consent on file. Outreach is blocked until it is recorded.' },
  { id: 'k-05', title: 'Prepare tranche options for Bengal Jute Mills', dealId: 'L-2008', owner: 'Ananya Das', due: 'Tomorrow', createdBy: 'human' },
  { id: 'k-06', title: 'Chase GST returns from Ritu’s CA', dealId: 'L-1962', owner: 'Aman Gill', due: 'Overdue', createdBy: 'rule', why: 'Documents missing for 6 days.' },
  { id: 'k-07', title: 'Decide: move Odisha Seafood to nurture or try a call', dealId: 'L-1949', owner: 'Sourav Ghosh', due: 'Today', createdBy: 'agent', why: 'AI suggests a call: the customer opened the proposal twice but did not reply.' },
  { id: 'k-08', title: 'Send rate-review outcome to Kaveri Cold Storage', dealId: 'L-2003', owner: 'Karthik Subramanian', due: 'This week', createdBy: 'human' },
  { id: 'k-09', title: 'Welcome call for Palani Dairy Co-op', dealId: 'L-2038', owner: 'Priya Nair', due: 'Tomorrow', createdBy: 'human' },
];

// City → zone lookup used by the routing rule for new leads.
export const CITY_ZONE: Record<string, 'south' | 'west' | 'north' | 'east'> = {
  coimbatore: 'south', tiruppur: 'south', erode: 'south', salem: 'south', madurai: 'south', chennai: 'south', ooty: 'south', dindigul: 'south', bengaluru: 'south', kochi: 'south',
  pune: 'west', nashik: 'west', surat: 'west', rajkot: 'west', mumbai: 'west', kolhapur: 'west', ahmedabad: 'west', vapi: 'west',
  ludhiana: 'north', jaipur: 'north', kanpur: 'north', amritsar: 'north', panipat: 'north', delhi: 'north', lucknow: 'north',
  kolkata: 'east', bhubaneswar: 'east', guwahati: 'east', cuttack: 'east', patna: 'east',
};
