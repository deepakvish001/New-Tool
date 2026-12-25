/** Indian number system words (lakh/crore) in English and Hindi. Works on arbitrarily long integers via BigInt. */

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

/** Hindi words for 0–99 (irregular, so a full table). */
export const HINDI_0_99 = (
  'शून्य एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस ' +
  'बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस ' +
  'चालीस इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ ' +
  'साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उन्यासी ' +
  'अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानबे बानबे तिरानबे चौरानबे पचानबे छियानबे सत्तानबे अट्ठानबे निन्यानबे'
).split(' ');

function en99(n: number, hyphen = true): string {
  if (n < 20) return ONES[n];
  const t = TENS[Math.floor(n / 10)];
  const o = ONES[n % 10];
  return o ? `${t}${hyphen ? '-' : ' '}${o}` : t;
}

function en999(n: number, hyphen = true): string {
  const parts: string[] = [];
  if (n >= 100) parts.push(`${ONES[Math.floor(n / 100)]} Hundred`);
  if (n % 100) parts.push(en99(n % 100, hyphen));
  return parts.join(' ');
}

function hi999(n: number): string {
  const parts: string[] = [];
  if (n >= 100) parts.push(`${HINDI_0_99[Math.floor(n / 100)]} सौ`);
  if (n % 100) parts.push(HINDI_0_99[n % 100]);
  return parts.join(' ');
}

export interface WordOpts {
  /** Use Arab/Kharab (100 crore / 100 arab) instead of repeating "crore". */
  arab?: boolean;
  hyphen?: boolean;
}

/** Integer (as BigInt) to Indian-system words. */
export function intToWords(v: bigint, lang: 'en' | 'hi' = 'en', o: WordOpts = {}): string {
  if (v < 0n) return (lang === 'hi' ? 'ऋण ' : 'Minus ') + intToWords(-v, lang, o);
  if (v === 0n) return lang === 'hi' ? 'शून्य' : 'Zero';
  const w999 = (n: number) => (lang === 'hi' ? hi999(n) : en999(n, o.hyphen !== false));
  const w99 = (n: number) => (lang === 'hi' ? HINDI_0_99[n] : en99(n, o.hyphen !== false));
  const L = lang === 'hi'
    ? { thousand: 'हज़ार', lakh: 'लाख', crore: 'करोड़', arab: 'अरब', kharab: 'खरब' }
    : { thousand: 'Thousand', lakh: 'Lakh', crore: 'Crore', arab: 'Arab', kharab: 'Kharab' };
  const parts: string[] = [];
  let crores = v / 10_000_000n;
  const rest = Number(v % 10_000_000n);
  if (crores > 0n) {
    if (o.arab) {
      const kharab = crores / 10_000n; // 1 kharab = 100 arab = 10,000 crore
      const arab = Number((crores / 100n) % 100n);
      const cr = Number(crores % 100n);
      if (kharab > 0n) parts.push(`${kharab >= 100n ? intToWords(kharab, lang, o) : w99(Number(kharab))} ${L.kharab}`);
      if (arab) parts.push(`${w99(arab)} ${L.arab}`);
      if (cr) parts.push(`${w99(cr)} ${L.crore}`);
    } else {
      parts.push(`${crores >= 1000n ? intToWords(crores, lang, o) : w999(Number(crores))} ${L.crore}`);
    }
    crores = 0n;
  }
  const lakh = Math.floor(rest / 100_000);
  const thousand = Math.floor((rest % 100_000) / 1000);
  const below = rest % 1000;
  if (lakh) parts.push(`${w99(lakh)} ${L.lakh}`);
  if (thousand) parts.push(`${w99(thousand)} ${L.thousand}`);
  if (below) parts.push(w999(below));
  return parts.join(' ');
}

/** International (million/billion) words, for comparison. */
export function intToWordsIntl(v: bigint): string {
  if (v === 0n) return 'Zero';
  if (v < 0n) return 'Minus ' + intToWordsIntl(-v);
  const scales = ['', 'Thousand', 'Million', 'Billion', 'Trillion', 'Quadrillion', 'Quintillion', 'Sextillion', 'Septillion'];
  const parts: string[] = [];
  let i = 0;
  while (v > 0n) {
    const chunk = Number(v % 1000n);
    if (chunk) parts.unshift(en999(chunk) + (scales[i] ? ' ' + (scales[i] ?? '') : ''));
    v /= 1000n;
    i++;
    if (i >= scales.length && v > 0n) return 'Number too large';
  }
  return parts.join(' ');
}

/** Parse a user-typed number (commas, spaces, ₹ allowed). Returns integer and fractional digit strings. */
export function parseAmount(s: string): { neg: boolean; int: bigint; frac: string } | null {
  const t = s.replace(/[₹,\s_]/g, '').replace(/^rs\.?/i, '').replace(/^inr/i, '');
  const m = /^(-)?(\d*)(?:\.(\d*))?$/.exec(t);
  if (!m || (!m[2] && !m[3])) return null;
  return { neg: !!m[1], int: BigInt(m[2] || '0'), frac: m[3] ?? '' };
}

/** Indian digit grouping for a BigInt or digit string: 12,34,56,789. */
export function groupIndian(digits: string): string {
  const neg = digits.startsWith('-');
  const d = neg ? digits.slice(1) : digits;
  if (d.length <= 3) return (neg ? '-' : '') + d;
  const last3 = d.slice(-3);
  const rest = d.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return (neg ? '-' : '') + rest + ',' + last3;
}

export function groupIntl(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function toCase(s: string, mode: string): string {
  if (mode === 'upper') return s.toUpperCase();
  if (mode === 'lower') return s.toLowerCase();
  if (mode === 'sentence') {
    const l = s.toLowerCase();
    return l.charAt(0).toUpperCase() + l.slice(1);
  }
  return s;
}

/** Rupees and two digits of paise, with the third decimal rounded half up: 100.999 is 101. */
export function toPaise(p: { int: bigint; frac: string }): { rupees: bigint; paise: number } {
  let rupees = p.int;
  let paise = Number((p.frac + '00').slice(0, 2));
  if (p.frac.length > 2 && Number(p.frac[2]) >= 5) {
    paise += 1;
    if (paise === 100) {
      paise = 0;
      rupees += 1n;
    }
  }
  return { rupees, paise };
}

/** Rupees and paise in words, e.g. "Rupees One Lakh Twenty Thousand and Fifty Paise Only". */
export function rupeesInWords(
  amount: string,
  o: { lang?: 'en' | 'hi'; style?: 'prefix' | 'suffix' | 'inr'; only?: boolean; arab?: boolean; hyphen?: boolean } = {},
): string {
  const p = parseAmount(amount);
  if (!p) throw new Error('Enter an amount like 125000.50');
  if (p.neg) throw new Error('Enter a positive amount.');
  const lang = o.lang ?? 'en';
  const { rupees, paise } = toPaise(p);
  const wo = { arab: o.arab, hyphen: o.hyphen };
  if (lang === 'hi') {
    const parts: string[] = [];
    if (rupees > 0n || paise === 0) parts.push(`${intToWords(rupees, 'hi', wo)} रुपये`);
    if (paise) parts.push(`${HINDI_0_99[paise]} पैसे`);
    return parts.join(' और ') + (o.only !== false ? ' मात्र' : '');
  }
  const r = intToWords(rupees, 'en', wo);
  const pw = paise ? en99(paise, o.hyphen !== false) : '';
  let out: string;
  const style = o.style ?? 'prefix';
  if (style === 'prefix') out = rupees > 0n || !paise ? `Rupees ${r}` + (pw ? ` and ${pw} Paise` : '') : `${pw} Paise`;
  else if (style === 'inr') out = `INR ${r}` + (pw ? ` and ${pw} Paise` : '');
  else out = (rupees > 0n || !paise ? `${r} Rupees` : '') + (pw ? `${rupees > 0n ? ' and ' : ''}${pw} Paise` : '');
  return out + (o.only !== false ? ' Only' : '');
}

/** Devanagari digits ⇄ Western digits. */
const DEV = '०१२३४५६७८९';
export const toDevanagariDigits = (s: string) => s.replace(/[0-9]/g, (d) => DEV[Number(d)]);
export const toWesternDigits = (s: string) => s.replace(/[०-९]/g, (d) => String(DEV.indexOf(d)));
