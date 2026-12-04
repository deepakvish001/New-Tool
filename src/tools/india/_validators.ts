/** Offline format/checksum validators for Indian identifiers. They never contact any service. */

export const STATES: Record<string, string> = {
  '01': 'Jammu and Kashmir',
  '02': 'Himachal Pradesh',
  '03': 'Punjab',
  '04': 'Chandigarh',
  '05': 'Uttarakhand',
  '06': 'Haryana',
  '07': 'Delhi',
  '08': 'Rajasthan',
  '09': 'Uttar Pradesh',
  '10': 'Bihar',
  '11': 'Sikkim',
  '12': 'Arunachal Pradesh',
  '13': 'Nagaland',
  '14': 'Manipur',
  '15': 'Mizoram',
  '16': 'Tripura',
  '17': 'Meghalaya',
  '18': 'Assam',
  '19': 'West Bengal',
  '20': 'Jharkhand',
  '21': 'Odisha',
  '22': 'Chhattisgarh',
  '23': 'Madhya Pradesh',
  '24': 'Gujarat',
  '25': 'Daman and Diu (merged into 26)',
  '26': 'Dadra and Nagar Haveli and Daman and Diu',
  '27': 'Maharashtra',
  '28': 'Andhra Pradesh (old)',
  '29': 'Karnataka',
  '30': 'Goa',
  '31': 'Lakshadweep',
  '32': 'Kerala',
  '33': 'Tamil Nadu',
  '34': 'Puducherry',
  '35': 'Andaman and Nicobar Islands',
  '36': 'Telangana',
  '37': 'Andhra Pradesh',
  '38': 'Ladakh',
  '97': 'Other Territory',
  '99': 'Centre Jurisdiction',
};

/** States for "place of supply" pickers (current codes only). */
export const STATE_OPTIONS = Object.entries(STATES)
  .filter(([c]) => !['25', '28', '99'].includes(c))
  .map(([code, name]) => ({ value: code, label: `${code} – ${name}` }));

export const PAN_TYPES: Record<string, string> = {
  P: 'Individual (person)',
  C: 'Company',
  H: 'Hindu Undivided Family (HUF)',
  F: 'Firm / Partnership',
  A: 'Association of Persons (AOP)',
  T: 'Trust',
  B: 'Body of Individuals (BOI)',
  L: 'Local authority',
  J: 'Artificial juridical person',
  G: 'Government agency',
  E: 'Limited Liability Partnership (LLP)',
  K: 'Krish (trust)',
};

export interface Check {
  label: string;
  ok: boolean;
  detail?: string;
}
export interface Validation {
  valid: boolean;
  normalized: string;
  checks: Check[];
  info: [string, string][];
}

const clean = (s: string) => s.replace(/[\s-]/g, '').toUpperCase();

export function validatePAN(raw: string): Validation {
  const v = clean(raw);
  const checks: Check[] = [];
  const info: [string, string][] = [];
  checks.push({ label: 'Length is 10 characters', ok: v.length === 10, detail: `${v.length} characters` });
  const fmt = /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(v);
  checks.push({ label: 'Pattern AAAAA9999A (5 letters, 4 digits, 1 letter)', ok: fmt });
  const t = v[3];
  const known = !!(t && PAN_TYPES[t]);
  checks.push({ label: '4th letter is a known holder type', ok: known, detail: t ? `"${t}"` : undefined });
  if (fmt) {
    info.push(['Holder type (4th letter)', known ? `${t} — ${PAN_TYPES[t]}` : `${t} — unknown`]);
    info.push([t === 'P' ? '5th letter' : '5th letter', t === 'P' ? `${v[4]} — first letter of the surname` : `${v[4]} — first letter of the entity name`]);
    info.push(['Sequence number', v.slice(5, 9)]);
    info.push(['Check character', `${v[9]} (alphabetic check digit; the algorithm is not public)`]);
  }
  return { valid: fmt && known, normalized: v, checks, info };
}

const B36 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** GSTIN check character (15th) computed from the first 14 characters. */
export function gstinCheckChar(first14: string): string {
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const val = B36.indexOf(first14[i]);
    if (val < 0) return '?';
    const p = val * (i % 2 === 0 ? 1 : 2);
    sum += Math.floor(p / 36) + (p % 36);
  }
  return B36[(36 - (sum % 36)) % 36];
}

export function validateGSTIN(raw: string): Validation {
  const v = clean(raw);
  const checks: Check[] = [];
  const info: [string, string][] = [];
  checks.push({ label: 'Length is 15 characters', ok: v.length === 15, detail: `${v.length} characters` });
  const fmt = /^[0-9]{2}[A-Z0-9]{10}[1-9A-Z][A-Z0-9][0-9A-Z]$/.test(v);
  checks.push({ label: 'Allowed characters in each position', ok: fmt });
  const state = STATES[v.slice(0, 2)];
  checks.push({ label: 'Starts with a valid state code', ok: !!state, detail: v.slice(0, 2) });
  const pan = v.slice(2, 12);
  const panOk = /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan);
  checks.push({ label: 'Characters 3–12 form a valid PAN pattern', ok: panOk, detail: pan });
  const z = v[13];
  checks.push({ label: '14th character is "Z" (default)', ok: z === 'Z', detail: z ? `"${z}"` : undefined });
  const expected = v.length >= 14 ? gstinCheckChar(v.slice(0, 14)) : '?';
  const checkOk = v.length === 15 && expected === v[14];
  checks.push({ label: 'Check digit (15th character) is correct', ok: checkOk, detail: v.length === 15 ? `expected "${expected}", found "${v[14]}"` : undefined });
  if (state) info.push(['State', `${v.slice(0, 2)} — ${state}`]);
  if (panOk) info.push(['PAN', `${pan} (${PAN_TYPES[pan[3]] ?? 'unknown holder type'})`]);
  if (v.length >= 13) info.push(['Registration number for this PAN in the state', v[12]]);
  if (v.length >= 14 && expected !== '?') info.push(['Expected check digit', expected]);
  return { valid: fmt && !!state && panOk && checkOk && z === 'Z', normalized: v, checks, info };
}

// Verhoeff tables
const D = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];
const P = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];
const INV = [0, 4, 3, 2, 1, 5, 6, 7, 8, 9];

export function verhoeffValid(num: string): boolean {
  let c = 0;
  const digits = num.split('').reverse().map(Number);
  for (let i = 0; i < digits.length; i++) c = D[c][P[i % 8][digits[i]]];
  return c === 0;
}
export function verhoeffDigit(num: string): number {
  let c = 0;
  const digits = num.split('').reverse().map(Number);
  for (let i = 0; i < digits.length; i++) c = D[c][P[(i + 1) % 8][digits[i]]];
  return INV[c];
}

export function maskAadhaar(v: string): string {
  return v.length === 12 ? `XXXX XXXX ${v.slice(8)}` : v.replace(/\d(?=\d{4})/g, 'X');
}

export function validateAadhaar(raw: string): Validation {
  const v = raw.replace(/[\s-]/g, '');
  const checks: Check[] = [];
  const digitsOnly = /^\d+$/.test(v);
  checks.push({ label: 'Only digits', ok: digitsOnly });
  checks.push({ label: 'Exactly 12 digits', ok: v.length === 12, detail: `${v.length} digits` });
  checks.push({ label: 'Does not start with 0 or 1', ok: /^[2-9]/.test(v) });
  const vh = digitsOnly && v.length === 12 && verhoeffValid(v);
  checks.push({ label: 'Verhoeff checksum (last digit) is correct', ok: vh });
  const info: [string, string][] = [];
  if (digitsOnly && v.length === 12) info.push(['Masked', maskAadhaar(v)]);
  if (digitsOnly && v.length === 12 && !vh) info.push(['Expected last digit for these 11 digits', String(verhoeffDigit(v.slice(0, 11)))]);
  return { valid: digitsOnly && v.length === 12 && /^[2-9]/.test(v) && vh, normalized: v, checks, info };
}

export const BANKS: Record<string, string> = {
  SBIN: 'State Bank of India', HDFC: 'HDFC Bank', ICIC: 'ICICI Bank', UTIB: 'Axis Bank', PUNB: 'Punjab National Bank',
  BARB: 'Bank of Baroda', CNRB: 'Canara Bank', UBIN: 'Union Bank of India', BKID: 'Bank of India', IOBA: 'Indian Overseas Bank',
  IDIB: 'Indian Bank', CBIN: 'Central Bank of India', UCBA: 'UCO Bank', PSIB: 'Punjab & Sind Bank', MAHB: 'Bank of Maharashtra',
  KKBK: 'Kotak Mahindra Bank', YESB: 'Yes Bank', INDB: 'IndusInd Bank', IDFB: 'IDFC FIRST Bank', FDRL: 'Federal Bank',
  SIBL: 'South Indian Bank', KVBL: 'Karur Vysya Bank', CIUB: 'City Union Bank', TMBL: 'Tamilnad Mercantile Bank',
  KARB: 'Karnataka Bank', DLXB: 'Dhanlaxmi Bank', CSBK: 'CSB Bank', RATN: 'RBL Bank', BDBL: 'Bandhan Bank',
  IBKL: 'IDBI Bank', JAKA: 'Jammu & Kashmir Bank', NTBL: 'Nainital Bank', AUBL: 'AU Small Finance Bank',
  ESFB: 'Equitas Small Finance Bank', UJVN: 'Ujjivan Small Finance Bank', JSFB: 'Jana Small Finance Bank',
  SURY: 'Suryoday Small Finance Bank', ESMF: 'ESAF Small Finance Bank', UTKS: 'Utkarsh Small Finance Bank',
  FSFB: 'Fincare Small Finance Bank', AIRP: 'Airtel Payments Bank', PYTM: 'Paytm Payments Bank', FINO: 'Fino Payments Bank',
  IPOS: 'India Post Payments Bank', JIOP: 'Jio Payments Bank', DBSS: 'DBS Bank India', HSBC: 'HSBC', SCBL: 'Standard Chartered Bank',
  CITI: 'Citibank', DEUT: 'Deutsche Bank', BOFA: 'Bank of America', BNPA: 'BNP Paribas', CHAS: 'JPMorgan Chase Bank',
  SRCB: 'Saraswat Co-operative Bank', COSB: 'Cosmos Co-operative Bank', SVCB: 'SVC Co-operative Bank',
  ABHY: 'Abhyudaya Co-operative Bank', NKGS: 'NKGSB Co-operative Bank', TJSB: 'TJSB Sahakari Bank',
  APGB: 'Andhra Pragathi Grameena Bank', KVGB: 'Karnataka Vikas Grameena Bank', RBIS: 'Reserve Bank of India',
  HPSC: 'Himachal Pradesh State Co-operative Bank', MSCI: 'Maharashtra State Co-operative Bank', ORBC: 'Oriental Bank of Commerce (merged into PNB)',
  UTBI: 'United Bank of India (merged into PNB)', ALLA: 'Allahabad Bank (merged into Indian Bank)', ANDB: 'Andhra Bank (merged into Union Bank)',
  CORP: 'Corporation Bank (merged into Union Bank)', SYNB: 'Syndicate Bank (merged into Canara Bank)', VIJB: 'Vijaya Bank (merged into Bank of Baroda)',
  LAVB: 'Lakshmi Vilas Bank (merged into DBS)', KCCB: 'Kalupur Commercial Co-op Bank', GSCB: 'Gujarat State Co-op Bank',
};

export function validateIFSC(raw: string): Validation {
  const v = clean(raw);
  const checks: Check[] = [];
  checks.push({ label: 'Length is 11 characters', ok: v.length === 11, detail: `${v.length} characters` });
  checks.push({ label: 'First 4 characters are letters (bank code)', ok: /^[A-Z]{4}/.test(v) });
  checks.push({ label: '5th character is zero', ok: v[4] === '0', detail: v[4] ? `"${v[4]}"` : undefined });
  checks.push({ label: 'Last 6 characters are letters or digits (branch code)', ok: /^[A-Z0-9]{6}$/.test(v.slice(5)) });
  const valid = /^[A-Z]{4}0[A-Z0-9]{6}$/.test(v);
  const info: [string, string][] = [];
  if (/^[A-Z]{4}/.test(v)) info.push(['Bank code', `${v.slice(0, 4)} — ${BANKS[v.slice(0, 4)] ?? 'not in our offline list (may still be valid)'}`]);
  if (valid) info.push(['Branch code', v.slice(5)]);
  return { valid, normalized: v, checks, info };
}
