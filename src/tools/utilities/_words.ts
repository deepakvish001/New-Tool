/** Numbers and money amounts in English words (international and Indian lakh/crore systems). */

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const SCALES = ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion', 'septillion', 'octillion', 'nonillion', 'decillion', 'undecillion', 'duodecillion', 'tredecillion', 'quattuordecillion', 'quindecillion', 'sexdecillion', 'septendecillion', 'octodecillion', 'novemdecillion', 'vigintillion'];

export type NumSystem = 'intl' | 'indian';
export interface WordOpts {
  system?: NumSystem;
  hyphen?: boolean;
  and?: boolean; // British "one hundred and five"
}

function under1000(n: number, o: WordOpts): string {
  const parts: string[] = [];
  const hund = Math.floor(n / 100);
  const rest = n % 100;
  if (hund) parts.push(`${ONES[hund]} hundred`);
  if (rest) {
    if (hund && o.and) parts.push('and');
    if (rest < 20) parts.push(ONES[rest]);
    else {
      const t = TENS[Math.floor(rest / 10)];
      const u = rest % 10;
      parts.push(u ? `${t}${o.hyphen === false ? ' ' : '-'}${ONES[u]}` : t);
    }
  }
  return parts.join(' ');
}

/** Words for a non-negative integer. */
export function intToWords(n: bigint, o: WordOpts = {}): string {
  if (n < 0n) return 'minus ' + intToWords(-n, o);
  if (n === 0n) return 'zero';
  if (o.system === 'indian') {
    const parts: string[] = [];
    const crore = n / 10000000n;
    let rest = Number(n % 10000000n);
    if (crore > 0n) parts.push(`${intToWords(crore, o)} crore`);
    const lakh = Math.floor(rest / 100000);
    rest %= 100000;
    if (lakh) parts.push(`${under1000(lakh, o)} lakh`);
    const th = Math.floor(rest / 1000);
    rest %= 1000;
    if (th) parts.push(`${under1000(th, o)} thousand`);
    if (rest) parts.push((parts.length && rest < 100 && o.and ? 'and ' : '') + under1000(rest, o));
    return parts.join(' ');
  }
  const groups: number[] = [];
  let x = n;
  while (x > 0n) {
    groups.push(Number(x % 1000n));
    x /= 1000n;
  }
  if (groups.length > SCALES.length) throw new Error('That number is too large to spell out (more than 66 digits).');
  const parts: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    const g = groups[i];
    if (!g) continue;
    const w = (i === 0 && parts.length && g < 100 && o.and ? 'and ' : '') + under1000(g, o);
    parts.push(SCALES[i] ? `${w} ${SCALES[i]}` : w);
  }
  return parts.join(' ');
}

const ORD_IRREG: Record<string, string> = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth' };
export function toOrdinalWords(words: string): string {
  const m = /([a-z]+)$/.exec(words);
  if (!m) return words;
  const last = m[1];
  let ord: string;
  if (ORD_IRREG[last]) ord = ORD_IRREG[last];
  else if (last.endsWith('y')) ord = last.slice(0, -1) + 'ieth';
  else ord = last + 'th';
  return words.slice(0, -last.length) + ord;
}

export type Case = 'lower' | 'title' | 'upper' | 'sentence';
export function applyCase(s: string, c: Case): string {
  if (c === 'upper') return s.toUpperCase();
  if (c === 'title') return s.replace(/\b([a-z])/g, (m) => m.toUpperCase());
  if (c === 'sentence') return s.charAt(0).toUpperCase() + s.slice(1);
  return s;
}

/** Parse "1,23,456.78" style input into sign, integer BigInt and decimal digits. */
export function parseDecimal(input: string): { neg: boolean; int: bigint; frac: string } | null {
  const t = String(input).trim().replace(/[,\s_]/g, '');
  const m = /^([-+]?)(\d*)(?:\.(\d*))?$/.exec(t);
  if (!m || (!m[2] && !m[3])) return null;
  return { neg: m[1] === '-', int: BigInt(m[2] || '0'), frac: m[3] ?? '' };
}

export function numberToWords(input: string, o: WordOpts & { ordinal?: boolean; decimals?: 'digits' | 'fraction' } = {}): string {
  const p = parseDecimal(input);
  if (!p) throw new Error('Enter a number such as 1234 or 1,234.56');
  let w = intToWords(p.int, o);
  if (o.ordinal) {
    if (p.frac && /[1-9]/.test(p.frac)) throw new Error('Ordinals need a whole number.');
    return (p.neg ? 'minus ' : '') + toOrdinalWords(w);
  }
  const frac = p.frac.replace(/0+$/, '') ? p.frac : '';
  if (frac) {
    if (o.decimals === 'fraction') {
      const den = 10n ** BigInt(frac.length);
      const denWords: Record<number, string> = { 1: 'tenth', 2: 'hundredth', 3: 'thousandth', 4: 'ten-thousandth', 5: 'hundred-thousandth', 6: 'millionth' };
      const num = BigInt(frac);
      w += ` and ${intToWords(num, o)} ${denWords[frac.length] ?? toOrdinalWords(intToWords(den, o))}${num === 1n ? '' : 's'}`;
    } else w += ' point ' + frac.split('').map((d) => ONES[Number(d)]).join(' ');
  }
  return (p.neg && (p.int > 0n || frac) ? 'minus ' : '') + w;
}

// --- money -------------------------------------------------------------------------
export interface CurrencyWords {
  major: [string, string];
  minor: [string, string] | null;
  digits: number;
}
export const CURRENCY_WORDS: Record<string, CurrencyWords> = {
  USD: { major: ['dollar', 'dollars'], minor: ['cent', 'cents'], digits: 2 },
  INR: { major: ['rupee', 'rupees'], minor: ['paisa', 'paise'], digits: 2 },
  EUR: { major: ['euro', 'euros'], minor: ['cent', 'cents'], digits: 2 },
  GBP: { major: ['pound', 'pounds'], minor: ['penny', 'pence'], digits: 2 },
  CAD: { major: ['dollar', 'dollars'], minor: ['cent', 'cents'], digits: 2 },
  AUD: { major: ['dollar', 'dollars'], minor: ['cent', 'cents'], digits: 2 },
  NZD: { major: ['dollar', 'dollars'], minor: ['cent', 'cents'], digits: 2 },
  SGD: { major: ['dollar', 'dollars'], minor: ['cent', 'cents'], digits: 2 },
  HKD: { major: ['dollar', 'dollars'], minor: ['cent', 'cents'], digits: 2 },
  AED: { major: ['dirham', 'dirhams'], minor: ['fils', 'fils'], digits: 2 },
  SAR: { major: ['riyal', 'riyals'], minor: ['halala', 'halalas'], digits: 2 },
  JPY: { major: ['yen', 'yen'], minor: null, digits: 0 },
  CNY: { major: ['yuan', 'yuan'], minor: ['fen', 'fen'], digits: 2 },
  CHF: { major: ['franc', 'francs'], minor: ['centime', 'centimes'], digits: 2 },
  ZAR: { major: ['rand', 'rand'], minor: ['cent', 'cents'], digits: 2 },
  PKR: { major: ['rupee', 'rupees'], minor: ['paisa', 'paise'], digits: 2 },
  NPR: { major: ['rupee', 'rupees'], minor: ['paisa', 'paise'], digits: 2 },
  LKR: { major: ['rupee', 'rupees'], minor: ['cent', 'cents'], digits: 2 },
  BDT: { major: ['taka', 'taka'], minor: ['poisha', 'poisha'], digits: 2 },
  NGN: { major: ['naira', 'naira'], minor: ['kobo', 'kobo'], digits: 2 },
  KES: { major: ['shilling', 'shillings'], minor: ['cent', 'cents'], digits: 2 },
  PHP: { major: ['peso', 'pesos'], minor: ['centavo', 'centavos'], digits: 2 },
  MXN: { major: ['peso', 'pesos'], minor: ['centavo', 'centavos'], digits: 2 },
  BRL: { major: ['real', 'reais'], minor: ['centavo', 'centavos'], digits: 2 },
  MYR: { major: ['ringgit', 'ringgit'], minor: ['sen', 'sen'], digits: 2 },
  THB: { major: ['baht', 'baht'], minor: ['satang', 'satang'], digits: 2 },
  IDR: { major: ['rupiah', 'rupiah'], minor: null, digits: 0 },
  KRW: { major: ['won', 'won'], minor: null, digits: 0 },
  SEK: { major: ['krona', 'kronor'], minor: ['öre', 'öre'], digits: 2 },
  NOK: { major: ['krone', 'kroner'], minor: ['øre', 'øre'], digits: 2 },
  DKK: { major: ['krone', 'kroner'], minor: ['øre', 'øre'], digits: 2 },
  PLN: { major: ['złoty', 'złoty'], minor: ['grosz', 'groszy'], digits: 2 },
  TRY: { major: ['lira', 'lira'], minor: ['kuruş', 'kuruş'], digits: 2 },
  RUB: { major: ['ruble', 'rubles'], minor: ['kopek', 'kopeks'], digits: 2 },
  EGP: { major: ['pound', 'pounds'], minor: ['piastre', 'piastres'], digits: 2 },
};

export type AmountStyle = 'words' | 'cheque-us' | 'cheque-in';
export function amountInWords(
  input: string | number,
  currency: string,
  o: { system?: NumSystem; style?: AmountStyle; only?: boolean; case?: Case; and?: boolean } = {},
): string {
  const cw = CURRENCY_WORDS[currency] ?? { major: [currency, currency], minor: ['cent', 'cents'], digits: 2 };
  const raw = typeof input === 'number' ? input.toFixed(cw.digits) : String(input);
  const p = parseDecimal(raw);
  if (!p) throw new Error('Enter an amount such as 1234.50');
  // round to currency digits
  const fracDigits = (p.frac + '000').slice(0, cw.digits + 1);
  let major = p.int;
  let minor = cw.digits ? Number(fracDigits.slice(0, cw.digits) || '0') : 0;
  if (Number(fracDigits[cw.digits] ?? '0') >= 5) {
    minor += 1;
    if (cw.digits && minor >= 10 ** cw.digits) {
      minor = 0;
      major += 1n;
    } else if (!cw.digits) {
      major += 1n;
      minor = 0;
    }
  }
  const wo: WordOpts = { system: o.system, hyphen: true, and: o.and };
  const majorW = intToWords(major, wo);
  const minorW = minor ? intToWords(BigInt(minor), wo) : '';
  const name = (pair: [string, string], n: bigint | number) => (BigInt(n) === 1n ? pair[0] : pair[1]);
  let out: string;
  if (o.style === 'cheque-us') {
    out = `${majorW} and ${String(minor).padStart(cw.digits, '0')}/${10 ** cw.digits}${cw.digits ? '' : ''} ${cw.major[1]}`;
    if (!cw.digits) out = `${majorW} ${cw.major[1]}`;
  } else if (o.style === 'cheque-in') {
    const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
    out = `${cap(cw.major[1])} ${majorW}${minor && cw.minor ? ` and ${cap(cw.minor[1])} ${minorW}` : ''}`;
  } else {
    out = `${majorW} ${name(cw.major, major)}${minor && cw.minor ? ` and ${minorW} ${name(cw.minor, minor)}` : ''}`;
  }
  if (p.neg && (major > 0n || minor > 0)) out = 'minus ' + out;
  if (o.only) out += ' only';
  return applyCase(out, o.case ?? 'title');
}
