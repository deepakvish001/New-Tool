/**
 * Turns a typed job ("photo ko 50 kb karo", "gst on 2500", "3pm ist to est") into a tool that opens already filled in.
 *
 * How it works: the text is folded into a short pattern in which every known word has one name, numbers are "#",
 * dates "@", clock times "~", sizes like 200x230 "X", filler words are gone and unknown words are "?".
 * Each rule then reads that pattern. A rule only answers when all the other words make sense to it,
 * so a sentence that is about something else gives no answer instead of a wrong one.
 */
import { SMALL, units, wordOf } from './_intent-words';

export interface Job {
  slug: string;
  /** Option keys of that tool to fill in. */
  set: Record<string, string | number | boolean>;
  /** What will happen, e.g. "Bring a photo down to 50 KB". */
  title: string;
}

type Settings = Job['set'];
type Day = { y?: number; m: number; d: number };
type Num = { v: number; /** Written with lakh, crore... */ mult?: string; lead?: number };

const job = (slug: string, title: string, set: Settings = {}): Job => ({ slug, set, title });

const groupIn = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 6 });
const groupUs = new Intl.NumberFormat('en-US', { maximumFractionDigits: 6 });
const nice = (n: number) => groupUs.format(n);
const lakhs = (n: number) => groupIn.format(n);
const inr = (n: number) => `₹${lakhs(n)}`;
const SIGN: Record<string, string> = { INR: '₹', USD: '$', EUR: '€', GBP: '£' };
const plural = (n: number, w: string) => `${nice(n)} ${w}${n === 1 ? '' : 's'}`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** 0.30000000000000004 -> 0.3 */
const tidy = (n: number) => Number(n.toPrecision(12));

// ------------------------------------------------------------------ reading the text
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const HINDI_MONTHS = ['जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
const MONTH =
  '(jan(?:uary|vari)?|feb(?:ruary|rwari)?|mar(?:ch)?|apr(?:il)?|may|june?|jul(?:y|ai)?|aug(?:ust)?|agast|sep(?:t|tember|tambar)?|oct(?:ober)?|aktubar|nov(?:ember|ambar)?|dec(?:ember)?|disambar|' +
  HINDI_MONTHS.join('|') + ')(?![a-z\\u0900-\\u097f])';
const ymd = /(?<![\d.])(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?![\d.])/g;
const dmy = /(?<![\d.])(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?![\d.])/g;
const dMonY = new RegExp(`(?<![\\d.])(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:of\\s+)?[-/]?${MONTH}(?:[\\s,./-]*(\\d{4})(?![\\d.]))?`, 'g');
const monDY = new RegExp(`(?<![a-z])${MONTH}\\s+(\\d{1,2})(?:st|nd|rd|th)?(?![\\d.])(?:[\\s,]+(\\d{4})(?![\\d.]))?`, 'g');
const clock12 = /(?<![\d.:])(\d{1,2})(?:[:.](\d{2}))?\s*([ap])\.?m\b\.?/g;
const clock24 = /(?<![\d.:])([01]?\d|2[0-3]):([0-5]\d)(?![\d:])/g;
/** "subah 9 baje", "शाम 5 बजे": a time with the part of the day in words. */
const PART = '(subah|savere|dopahar|dopaher|shaam|sham|raat|rat|सुबह|सवेरे|दोपहर|शाम|रात)';
const spoken = new RegExp(`${PART}\\s+(?:ke?\\s+|के\\s+)?(\\d{1,2})(?::(\\d{2}))?\\s*(?:baje|bje|बजे)|(?<![\\d.:])(\\d{1,2})(?::(\\d{2}))?\\s*(?:baje|bje|बजे)\\s+${PART}`, 'g');
const spokenTime = (all: string, p1: string, h1: string, m1: string, h2: string, m2: string, p2: string) => {
  const part = p1 ?? p2;
  const hour = Number(h1 ?? h2);
  if (hour < 1 || hour > 12) return all;
  const morning = /^(su|sa|सु|स)/.test(part);
  const pm = morning ? false : /^(d|द)/.test(part) ? hour !== 11 : /^(r|र)/.test(part) ? hour >= 6 && hour !== 12 : true;
  return ` ${hour}:${m1 ?? m2 ?? '00'} ${pm ? 'pm' : 'am'} `;
};
const monthNo = (w: string) => {
  const h = HINDI_MONTHS.indexOf(w);
  if (h >= 0) return h + 1;
  if (w === 'agast') return 8;
  if (w === 'aktubar') return 10;
  if (w === 'disambar') return 12;
  return MONTHS.indexOf(w.slice(0, 3)) + 1;
};
const MULT: Record<string, number> = { M_hazar: 1e3, M_lakh: 1e5, M_crore: 1e7, M_million: 1e6, M_billion: 1e9, M_arab: 1e9, sau: 100 };
const TOKEN = /mp[34]\b|m4a\b|3gp\b|[a-z][a-z_]*|[\u0900-\u097f]+|\d+(?:\.\d+)?|\.\d+|[%/='"&?@~]/g;

/** "1/2 kg", "1 1/2 cups": only in front of a unit. */
const FRACTION = /(?<![\d./])(?:(\d{1,3})\s+)?([1-9])\/([2-9])(?=\s*(?:kg|kilo|g|gm|gms|grams?|lbs?|pounds?|oz|cups?|tsp|tbsp|teaspoons?|tablespoons?|lit(?:er|re)s?|l|ml|gallons?|inch(?:es)?|ft|feet|foot|m|km|miles?|hours?|acres?|bigha|tola|किलो|कप|लीटर|इंच|बीघा|एकड)(?![a-z\u0900-\u097f]))/g;

interface Query {
  /** Pattern with a space at both ends. */
  s: string;
  words: Set<string>;
  nums: Num[];
  dates: Day[];
  times: string[];
  dims: [number, number][];
  unknown: number;
  /** A minus sign in front of the first number. */
  neg: boolean;
  raw: string;
  money: 'INR' | 'USD' | 'EUR' | 'GBP';
}

/** Phrases and symbols that have to become one word before the text is cut into words. */
const PHRASES: [RegExp, string][] = [
  [/[’‘′]/g, "'"], [/[“”″]|''/g, '"'], [/₹/g, ' rs '], [/(\d)\s*\/-(?!\d)/g, '$1 '],
  [/(?<=\d),(?=\d)/g, ''],
  [/→|->|=>/g, ' to '], [/\+(?=\s*\d)/g, ' add '],
  [/²/g, '2'],
  [/\b(?:sq(?:uare)?|varg)\b\.?\s*(?=[a-z])/g, 'sq'], [/वर्ग\s*(?=[\u0900-\u097f])/g, 'वर्ग'],
  [/\b(ft|feet)2\b/g, 'sqft'], [/\bm2\b/g, 'sqm'], [/\bcm2\b/g, 'sqcm'], [/\bkm2\b/g, 'sqkm'],
  [/\bfl(?:uid)?\.?\s*(?:oz|ounces?)\b/g, 'floz'], [/\bfoot[ -]?pounds?\b|\bft[ .-]?lbs?\b/g, 'ftlb'], [/\bnewton[ -]?met(?:er|re)s?\b/g, 'nm'],
  [/\bnautical miles?\b/g, 'nmi'], [/\bkilowatt[ -]?hours?\b/g, 'kwh'],
  [/\b(?:km|kms|kilomet(?:er|re)s?)\s*(?:\/|per|prati)\s*(?:h|hr|hour|ghanta)\b/g, 'kmh'], [/\bmiles?\s*(?:\/|per)\s*(?:h|hr|hour)\b/g, 'mph'],
  [/\b(?:m|met(?:er|re)s?)\s*(?:\/|per)\s*(?:s|sec|second)\b/g, 'mps'], [/\bkm\s*(?:\/|per)\s*(?:l|lit(?:er|re))\b/g, 'kml'], [/\bmiles? per gallon\b/g, 'mpg'],
  [/\bmb\s*(?:\/|per)\s*(?:s|sec|second)\b/g, 'mbs'], [/\brad\s*(?:\/|per)\s*(?:s|sec|second)\b/g, 'rads'],
  [/(?:°|\bdeg(?:ree)?s?)\s*(?=(?:c|f|k|celsius|centigrade|fahrenheit|kelvin)\b)/g, ' '], [/°/g, ' degrees '],
  [/(\d)\s*k(?=\s+(?:to|in|me|mein)\s+(?:c|f|celsius|fahrenheit)\b)/g, '$1 kelvin'], [/\b(to|in|me|mein)\s+k\b/g, '$1 kelvin'],
  [/(\d)\s*k\b/g, '$1 hazar'], [/(\d)\s*(?:l|lakhs?|lacs?)\s*p\.?\s?a\b\.?|(\d)\s*lpa\b/g, '$1$2 lakh salary '],
  [/\b(?:per|a|each|every|har|prati)\s+(?:month|mahine|mahina|maheene|mah)\b|\/\s*month\b|\bmahine\s+(?:ka|ki|ke)\b|\bp\.?m\.(?!\w)/g, ' monthly '], [/हर महीने|प्रति माह/g, ' monthly '],
  [/\b(?:per|a|har)\s+(?:year|annum|saal)\b|\bp\.?a\.(?!\w)/g, ' '],
  [/\bhow old\b/g, 'age'], [/\bfixed deposits?\b/g, 'fd'], [/\brecurring deposits?\b/g, 'rd'], [/\bdate of birth\b|\bbirth date\b|\bd\.?o\.?b\.?(?!\w)/g, 'dob'], [/जन्म\s*(?:तिथि|दिन)/g, 'जन्म'],
  [/\b(?:in|take)[ -]?(?:hand|home)\b/g, 'inhand'], [/\bpan card\b/g, 'pancard'], [/\bugc[ -]net\b/g, 'ugcnet'], [/\bbio[ -]data\b/g, 'biodata'],
  [/\bkruti[ -]?dev(?:\s*0?10)?\b/g, 'krutidev'], [/कृति\s*देव/g, 'कृतिदेव'], [/\bq\.?r\.?\s*codes?\b|\bqrs?\b/g, 'qr'], [/\bwi[ -]fi\b/g, 'wifi'], [/\bcurriculum vitae\b/g, 'cv'],
  [/\bnew york(?: city)?\b/g, 'newyork'], [/\blos angeles\b/g, 'losangeles'], [/\bsan francisco\b/g, 'sanfrancisco'], [/\bhong kong\b/g, 'hongkong'], [/\babu dhabi\b/g, 'abudhabi'],
  [/\buttar pradesh\b/g, 'uttarpradesh'], [/\bmadhya pradesh\b/g, 'madhyapradesh'], [/\bwest bengal\b/g, 'westbengal'], [/\bhimachal pradesh\b/g, 'himachal'],
  [/\b(?:shabdo|shabdon|shabd) ?(?:me|mein|mai)\b/g, 'words'],
  [/\bek (?=kar|kr|me\b|mein\b|banao|pdf\b|file\b)|\bone (?=pdf|file)/g, 'merge '], [/एक (?=कर|में|बना)/g, 'merge '],
  [/\b(?:pass\s?word|paasword|pasword)s?\b/g, 'password'], [/\bpower\s?point\b/g, 'ppt'], [/\bback\s?ground\b/g, 'background'],
];

function read(raw: string): Query {
  const dates: Day[] = [];
  const times: string[] = [];
  const dims: [number, number][] = [];
  let t = ` ${raw.toLowerCase()} `
    .replace(/[½¼¾]/g, (c) => ({ '½': ' 1/2', '¼': ' 1/4', '¾': ' 3/4' })[c]!)
    .normalize('NFKC')
    .replace(/\u093c|\u200b|\u200c|\u200d/g, '')
    .replace(/ँ/g, 'ं')
    .replace(/[@~]/g, ' ')
    .replace(/[०-९]/g, (c) => String(c.charCodeAt(0) - 0x966));
  const day = (all: string, y: string | undefined, m: number, d: number) => {
    let yy = y === undefined ? undefined : Number(y);
    if (yy !== undefined && y!.length === 2) yy += yy > 30 ? 1900 : 2000;
    if (m > 12 && d <= 12) [m, d] = [d, m];
    if (m < 1 || d < 1 || d > new Date(yy ?? 2000, m, 0).getDate() || (yy !== undefined && (yy < 1800 || yy > 2200))) return all;
    dates.push({ y: yy, m, d });
    return ' @ ';
  };
  // Dates are numbered in the order they are found, so all shapes are read in one pass per shape only when the text has digits.
  if (/\d/.test(t)) {
    if (/\d[-/.]\d/.test(t)) {
      t = t.replace(ymd, (a, y, m, d) => day(a, y, +m, +d));
      t = t.replace(dmy, (a, d, m, y) => day(a, y, +m, +d));
    }
    const at = dates.length;
    t = t.replace(dMonY, (a, d, m, y) => day(a, y, monthNo(m), +d));
    if (dates.length === at) t = t.replace(monDY, (a, m, d, y) => day(a, y, monthNo(m), +d));
    t = t.replace(spoken, spokenTime);
    t = t.replace(clock12, (a, h, m, ap) => {
      if (+h < 1 || +h > 12 || +(m ?? 0) > 59) return a;
      times.push(`${String((+h % 12) + (ap === 'p' ? 12 : 0)).padStart(2, '0')}:${m ?? '00'}`);
      return ' ~ ';
    });
    t = t.replace(clock24, (_a, h, m) => (times.push(`${h.padStart(2, '0')}:${m}`), ' ~ '));
    t = t.replace(/(?<![\d.])(\d+(?:\.\d+)?)\s*(px|cm|mm|in|inch|inches|)\s*(?:x|×|\*|by|into)\s*(\d+(?:\.\d+)?)(?![\d.])/g, (_a, w, u, h) => {
      dims.push([Number(w), Number(h)]);
      return ` xdimx ${u} `;
    });
  }
  t = t.replace(FRACTION, (_a, whole, a, b) => ` ${tidy(Number(whole ?? 0) + a / b)} `);
  // "10L" is ten lakh next to a money word and ten litres anywhere else.
  if (/\b(?:loan|emi|sip|fd|salary|ctc|tax|income|gst)\b/.test(t)) t = t.replace(/(\d)\s*l\b/g, '$1 lakh');
  const neg = /^[^\d]*(?<![\w\u0900-\u097f])[-\u2212]\s?\d/.test(t) && !dates.length;
  const money = /\$|\b(?:usd|dollars?)\b/.test(t) ? 'USD' : /€|\beuros?\b/.test(t) ? 'EUR' : /£|\bgbp\b/.test(t) ? 'GBP' : 'INR';
  for (const [re, to] of PHRASES) t = t.replace(re, to);

  const out: string[] = [];
  const nums: Num[] = [];
  const tokens = t.match(TOKEN) ?? [];
  const name = (i: number) => (tokens[i] === 'xdimx' ? 'X' : wordOf(tokens[i] ?? ''));
  const counts = (w: string | undefined) => !!w && (w in MULT || units.has(w) || w === 'pdf' || w === 'photo' || w === 'percent');
  let unknown = 0;
  let bonus = 0;
  for (let i = 0; i < tokens.length; i++) {
    const w = tokens[i];
    const digit = /^[\d.]/.test(w);
    if (digit || (w in SMALL && counts(name(i + 1)))) {
      // "ek photo" is just "a photo".
      if (!digit && SMALL[w] === 1 && /^(pdf|photo)$/.test(name(i + 1)!)) continue;
      const lead = digit ? Number(w) : SMALL[w];
      let v = lead + bonus;
      bonus = 0;
      let mult: string | undefined;
      for (let n = name(i + 1); n && n in MULT; n = name(i + 1)) {
        v *= MULT[n];
        if (n !== 'sau') mult = n;
        i++;
      }
      v = tidy(v);
      const last = nums[nums.length - 1];
      // "1 lakh 50 hazar" and "2 lakh 5000" are one amount.
      const after = name(i + 1);
      if (last?.mult && out[out.length - 1] === '#' && v >= 100 && v < MULT[last.mult] && after !== 'percent' && !units.has(after ?? '')) {
        last.v = tidy(last.v + v);
        last.lead = undefined;
      } else {
        nums.push({ v, mult, lead: v / (mult ? MULT[mult] : 1) });
        out.push('#');
      }
      continue;
    }
    if (w === 'sadhe' || w === 'साढे') {
      bonus = 0.5;
      continue;
    }
    if (w === '@' || w === '~') out.push(w);
    else if (w === '%') out.push('percent');
    else if (w === '?') continue;
    else if (w === "'" || w === '"') {
      if (out[out.length - 1] === '#') out.push(w === "'" ? 'feet' : 'inches');
    } else {
      let n = name(i);
      if (n === undefined) {
        unknown++;
        n = '?';
      }
      // "5 in to cm": after a number "in" is the inch when a direction or a unit follows.
      if (w === 'in' && out[out.length - 1] === '#') {
        const next = name(i + 1);
        if (next && (/^(in|to|se|is|many)$/.test(next) || units.has(next))) n = 'inches';
        else if (tokens[i + 1] === undefined && out[out.length - 2] === 'feet') n = 'inches';
      }
      if (n) out.push(n);
    }
  }
  return { s: ` ${out.join(' ')} `, words: new Set(out), nums, dates, times, dims, unknown, neg, raw, money };
}

/** Joining words every rule accepts. */
const LINK = ' # @ ~ X to in se from on of and is many ? ';
/** Words that count as unknown outside the rules that use them ("mobile photo 50 kb"). */
const ASIDE = ' phone people gain marks reverse cgpa ';

// ------------------------------------------------------------------ small helpers for the rules
class Reader {
  constructor(readonly q: Query) {}
  has = (...w: string[]) => w.some((x) => this.q.words.has(x));
  all = (...w: string[]) => w.every((x) => this.q.words.has(x));
  /** True when every word is a joining word or in the list, with at most `strange` unknown words. */
  only(list: string, strange = 0): boolean {
    let odd = this.q.unknown;
    const ok = `${LINK}${list} `;
    for (const w of this.q.words) if (!ok.includes(` ${w} `) && (!ASIDE.includes(` ${w} `) || ++odd > strange)) return false;
    return odd <= strange;
  }
  /** Numbers inside the first match of a pattern, or null. */
  at(re: RegExp): Num[] | null {
    const m = re.exec(this.q.s);
    if (!m) return null;
    const hashes = (x: string) => x.split('#').length - 1;
    const from = hashes(this.q.s.slice(0, m.index));
    return this.q.nums.slice(from, from + hashes(m[0]));
  }
  test = (re: RegExp) => re.test(this.q.s);
  /** Words that start with a prefix, without it: languages, exams, zones, states. */
  tagged(prefix: string): string[] {
    const out: string[] = [];
    for (const w of this.q.s.split(' ')) if (w.startsWith(prefix) && !out.includes(w.slice(prefix.length))) out.push(w.slice(prefix.length));
    return out;
  }
  /** Numbers that are not a percentage or a length of time, plus those two. */
  finance() {
    const rest: number[] = [];
    let rate: number | undefined;
    let months: number | undefined;
    let years = 0;
    let extra = 0;
    let bad = false;
    const w = this.q.s.trim().split(' ');
    let n = 0;
    w.forEach((x, i) => {
      if (x !== '#') return;
      const v = this.q.nums[n++].v;
      const next = w[i + 1];
      if (next === 'percent') rate === undefined ? (rate = v) : (bad = true);
      else if (next === 'years') (years += v), (months = 0);
      else if (next === 'months') (extra += v), (months = 0);
      else if (next === 'days' || next === 'weeks') bad = true;
      else rest.push(v);
    });
    if (months !== undefined) months = tidy(years * 12 + extra);
    return { rest, rate, months, bad: bad || (months !== undefined && months <= 0) };
  }
}

const span = (months: number) => {
  const y = Math.floor(months / 12);
  const m = tidy(months - y * 12);
  return [y ? plural(y, 'year') : '', m ? plural(m, 'month') : ''].filter(Boolean).join(' ');
};

// ------------------------------------------------------------------ QR codes (reads the text as typed, links are case-sensitive)
/** "qr code banao" asks for a new one; "qr code" alone may mean reading one. */
const MAKE = /\b(?:generat\w*|bana\w*|create|make|naya|random)\b|बना/i;

function qrCode(r: Reader): Job[] {
  if (!r.has('qr')) return [];
  const raw = r.q.raw;
  const short = (x: string) => (x.length > 34 ? `${x.slice(0, 32)}…` : x);
  const mail = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/.exec(raw)?.[0];
  if (mail) return [job('qr-generator', `QR code that writes to ${short(mail)}`, { type: 'email', to: mail })];
  const vpa = /(?<![\w.-])[\w.-]{2,60}@[a-z][a-z0-9]{1,30}(?![\w.@-])/i.exec(raw)?.[0];
  if (vpa) {
    const amount = /(?:₹|\brs\.?|\brupees|\bamount)\s*(\d[\d,]*(?:\.\d+)?)|(\d[\d,]*(?:\.\d+)?)\s*(?:₹|\brs\b|\brupees?|\brupaye)/i.exec(raw.replace(vpa, ' '));
    // "qr shop@ybl 500": a lone number next to a UPI id is the amount.
    const lone = raw.replace(vpa, ' ').match(/(?<![\w.])\d[\d,]*(?:\.\d{1,2})?(?![\w.])/g);
    const n = amount ? Number((amount[1] ?? amount[2]).replace(/,/g, '')) : lone?.length === 1 && lone[0].length <= 7 ? Number(lone[0].replace(/,/g, '')) : NaN;
    const paid = Number.isFinite(n) && n > 0;
    return [job('upi-qr-generator', `UPI QR code for ${short(vpa)}${paid ? `, ${inr(n)}` : ''}`, { vpa, name: vpa.split('@')[0], ...(paid ? { amount: n } : {}) })];
  }
  const link = /https?:\/\/[^\s]+|(?<![\w@])(?:[a-z0-9-]+\.)+[a-z]{2,}(?:[/?#][^\s]*)?/i.exec(raw)?.[0];
  if (link && link.length <= 200) return [job('qr-generator', `QR code for ${short(link)}`, { type: 'url', url: link })];
  const phone = /(?<![\w])\+?\d(?:[ -]?\d){9,12}(?!\w)/.exec(raw)?.[0];
  if (phone && r.only('qr number phone')) return [job('qr-generator', `QR code that calls ${phone}`, { type: 'phone', tel: phone })];
  if (r.has('wifi') && r.only('qr wifi password')) return [job('wifi-qr', 'QR code that joins a Wi-Fi network')];
  if (r.has('upi') && r.only('qr upi form')) return [job('upi-qr-generator', 'QR code for UPI payments')];
  if (MAKE.test(raw) && r.only('qr') && !r.q.nums.length) return [job('qr-generator', 'Make a QR code')];
  return [];
}

// ------------------------------------------------------------------ PDF
const TO_PDF: Record<string, [string, string]> = {
  photo: ['images-to-pdf', 'Turn photos into a PDF'], jpg: ['jpg-to-pdf', 'Turn JPG photos into a PDF'], png: ['png-to-pdf', 'Turn PNG images into a PDF'],
  docx: ['docx-to-pdf', 'Turn a Word file into a PDF'], excel: ['excel-to-pdf', 'Turn an Excel sheet into a PDF'], pptx: ['pptx-to-pdf', 'Turn slides into a PDF'],
  html: ['html-to-pdf', 'Turn HTML into a PDF'], text: ['text-to-pdf', 'Turn text into a PDF'], markdown: ['markdown-to-pdf', 'Turn Markdown into a PDF'],
};
const FROM_PDF: Record<string, [string, string]> = {
  jpg: ['pdf-to-jpg', 'Turn PDF pages into JPG photos'], photo: ['pdf-to-images', 'Turn PDF pages into images'], png: ['pdf-to-png', 'Turn PDF pages into PNG images'],
  webp: ['pdf-to-webp', 'Turn PDF pages into WebP images'], text: ['pdf-to-text', 'Get the text out of a PDF'], html: ['pdf-to-html', 'Turn a PDF into a web page'],
  docx: ['pdf-to-word', 'Turn a PDF into a Word file'], excel: ['pdf-to-excel', 'Get the tables of a PDF into Excel'],
};
const PDF_JOBS: [string, string, string, string][] = [
  // words that must be there | other words allowed | tool | title
  ['remove+lock', 'password', 'pdf-unlock', 'Remove the password from a PDF'], ['remove+password', 'unlock', 'pdf-unlock', 'Remove the password from a PDF'], ['unlock', 'password', 'pdf-unlock', 'Remove the password from a PDF'],
  ['add+password', 'lock', 'pdf-protect', 'Put a password on a PDF'], ['lock', 'password', 'pdf-protect', 'Put a password on a PDF'],
  ['password', '', 'pdf-protect', 'Put a password on a PDF'],
  ['remove+page', '', 'pdf-delete-pages', 'Remove pages from a PDF'], ['extract+page', '', 'pdf-extract', 'Take pages out of a PDF'],
  ['page+number', 'add', 'pdf-page-numbers', 'Add page numbers to a PDF'], ['watermark', 'add', 'pdf-watermark', 'Put a watermark on a PDF'],
  ['extract+photo', '', 'pdf-images', 'Get the pictures out of a PDF'], ['extract+text', '', 'pdf-to-text', 'Get the text out of a PDF'],
  ['merge', 'page', 'pdf-merge', 'Merge PDFs into one file'], ['split', 'page', 'pdf-split', 'Split a PDF into parts'],
  ['shrink', 'size', 'pdf-compress', 'Make a PDF smaller'], ['sign', 'add', 'pdf-sign', 'Sign a PDF'], ['rotate', 'page', 'pdf-rotate', 'Rotate PDF pages'],
  ['crop', 'page', 'pdf-crop', 'Crop PDF pages'], ['edit', '', 'pdf-editor', 'Edit a PDF'],
];
const FORMATS = 'photo jpg png webp heic avif gif bmp tiff svg ico docx excel pptx html text markdown';

function pdf(r: Reader): Job[] {
  if (!r.has('pdf')) return [];
  // "pdf 2 mb to 200 kb": the size it has now, then the size wanted.
  const fall = r.at(/# (?:kb|mb) (?:to |in |se )*# (?:kb|mb) /);
  const size = fall ? fall.slice(1) : r.at(/# (?:kb|mb) /);
  if (size) {
    const mb = r.test(fall ? /# (?:kb|mb) (?:to |in |se )*# mb / : /# mb /);
    const label = `${nice(size[0].v)} ${mb ? 'MB' : 'KB'}`;
    if (r.q.nums.length !== (fall ? 2 : 1) || !(size[0].v > 0)) return [];
    if (fall && fall[0].v * (r.test(/# mb .*#/) ? 1024 : 1) <= size[0].v * (mb ? 1024 : 1)) return [];
    if (r.has('split')) return r.only('pdf split kb mb size', 1) ? [job('pdf-split-by-size', `Split a PDF into parts of ${label}`, { limit: size[0].v, unit: mb ? 'MB' : 'KB' })] : [];
    const kb = size[0].v * (mb ? 1024 : 1);
    if (!r.only(`pdf kb mb size shrink convert form scan till ${FORMATS}`, 1)) return [];
    if (r.test(/ pdf (?:to|in|se) (?:photo|jpg|png|webp) /)) return [];
    if (r.has('photo', 'jpg', 'png', 'scan')) return [job('pdf-size-for-forms', `Make a PDF under ${label} from photos`, { max: Math.round(kb) })];
    if (FORMATS.split(' ').some((f) => r.has(f))) return [];
    return [job('pdf-compress', `Shrink a PDF, aiming for ${label}`, kb <= 300 ? { level: 'strong', dpi: '72', quality: 50 } : kb <= 1024 ? { level: 'strong', dpi: '96' } : { level: 'strong' })];
  }
  for (const [need, more, slug, title] of PDF_JOBS) {
    if (r.all(...need.split('+')) && r.only(`pdf kruti_ page ${need.replace('+', ' ')} ${more}`, 1)) return [job(slug, title)];
  }
  if (r.q.unknown || r.q.nums.length || !r.only(`pdf convert ${r.has('photo', 'jpg', 'png') ? 'merge ' : ''}${FORMATS}`)) return [];
  const m = / (?:(\w+) (?:to |in |se )*pdf|pdf (?:to |in |se )*(\w+)) /.exec(r.q.s.replace(/ (?:convert|merge)(?= )/g, ''));
  if (!m) return [];
  const reversed = / pdf from /.test(r.q.s);
  const hit = m[1] && !/^(to|in|se|from)$/.test(m[1]) ? TO_PDF[m[1]] : m[2] ? (reversed ? TO_PDF : FROM_PDF)[m[2]] : undefined;
  return hit ? [job(hit[0], hit[1])] : [];
}

// ------------------------------------------------------------------ photos, other files
const IMAGE = 'jpg png webp heic avif gif bmp tiff svg ico photo';
const CONVERT = ' jpg-png png-jpg jpg-webp png-webp webp-jpg webp-png avif-jpg avif-png bmp-png gif-png heic-jpg heic-png svg-jpg svg-png svg-webp tiff-jpg ico-png webp-gif ';
const DATA = ' csv-excel csv-json csv-sql csv-tsv excel-csv excel-json json-csv json-excel json-sql json-toml json-xml toml-json tsv-csv xml-json yaml-toml html-markdown markdown-html html-text ';
const LABEL: Record<string, string> = { heic: 'HEIC', webp: 'WebP', excel: 'Excel', text: 'plain text', markdown: 'Markdown', docx: 'Word', tiff: 'TIFF', photo: 'image' };
const label = (f: string) => LABEL[f] ?? f.toUpperCase();

function photo(r: Reader): Job[] {
  const { q } = r;
  const isPhoto = r.has('photo', 'jpg', 'png', 'webp', 'heic', 'avif', 'sign', 'thumb') || (q.dims.length > 0 && r.has('size') && /resiz/i.test(q.raw));
  const okWords = 'photo jpg png webp heic avif sign thumb size kb mb px cm mm inches width height shrink grow convert form between till passport crop scan S_up';
  if (!isPhoto) return [];
  const [w, hh] = q.dims[0] ?? [];
  const unit = / X (cm|mm|inches) | X (?:in|size|photo) (cm|mm) /.exec(q.s);
  const mm = unit ? ({ cm: 10, mm: 1, inches: 25.4 } as Record<string, number>)[unit[1] ?? unit[2]] : 0;
  const okDims = q.dims.length === 1 && w > 0 && hh > 0 && (mm ? w * mm >= 5 && hh * mm <= 400 : w >= 10 && hh >= 10 && w <= 10000 && hh <= 10000);
  if (q.dims.length && !okDims) return [];

  // Sizes in KB or MB, with "20 to 50 kb" as a range
  const kbs = [...q.s.matchAll(/# (?:(?:to |se |and |between )?(?=# (?:kb|mb) )|(kb|mb) )/g)].map((m) => m[1]);
  if (r.has('kb', 'mb')) {
    if (!r.only(okWords, 2) || kbs.length !== q.nums.length || !kbs.length || kbs.length > 2) return [];
    const unitOf = (i: number) => (kbs[i] ?? kbs[i + 1]) === 'mb';
    const kb = q.nums.map((n, i) => Math.round(n.v * (unitOf(i) ? 1024 : 1)));
    const say = (i: number) => `${nice(q.nums[i].v)} ${unitOf(i) ? 'MB' : 'KB'}`;
    const end = kb.length - 1;
    if (kb.some((k) => k < 2 || k > 20000)) return kb.length === 2 && kb[0] > 20000 && kb[1] <= 20000 && kb[1] >= 2 ? [job('image-resizer-kb', `Bring a photo down to ${say(1)}`, { kb: kb[1] })] : [];
    const mixed = kb.length === 2 && kb[0] < kb[1] && unitOf(0) !== unitOf(1);
    if ((r.has('grow') || mixed) && !r.has('shrink')) return [job('image-size-increaser-kb', `Raise a photo to ${say(end)}`, { kb: kb[end] })];
    const range = kb.length === 2 && kb[0] < kb[1];
    const kbSet: Settings = range ? { kb: kb[1], minkb: kb[0] } : { kb: kb[end] };
    const sizeText = range ? `${nice(q.nums[0].v)} to ${say(1)}` : say(end);
    if (r.has('sign') && !r.has('photo')) {
      const s: Settings = { quick: 'custom', minKB: range ? kb[0] : 0, maxKB: kb[end] };
      if (okDims) Object.assign(s, mm ? { unit: 'mm', w: tidy(w * mm), h: tidy(hh * mm) } : { unit: 'px', w, h: hh });
      return [job('signature-resizer', `Signature${okDims ? ` ${w} × ${hh} ${unit ? (unit[1] ?? unit[2]).replace('inches', 'in') : 'px'}` : ''} ${range ? 'of' : 'under'} ${sizeText}`, s)];
    }
    if (okDims) {
      const px = (v: number) => (mm ? Math.round((v * mm * 200) / 25.4) : Math.round(v));
      return [job('image-resizer-kb', `Photo of ${mm ? `${w} × ${hh} ${(unit![1] ?? unit![2]).replace('inches', 'in')}` : `${w} × ${hh} px`}, ${range ? sizeText : `under ${sizeText}`}`, { ...kbSet, dims: 'exact', w: px(w), h: px(hh) })];
    }
    const fmt: Settings = q.s.includes(' webp ') && !r.has('jpg') ? { fmt: 'webp' } : {};
    return [job('image-resizer-kb', range ? `Make a photo between ${nice(q.nums[0].v)} and ${say(1)}` : `Bring a photo down to ${sizeText}`, { ...kbSet, ...fmt })];
  }
  if (okDims) {
    if (q.nums.length || !r.only(okWords, 1)) return [];
    if (r.has('sign') && !r.has('photo')) {
      return [job('signature-resizer', `Signature of ${w} × ${hh} ${unit ? (unit[1] ?? unit[2]).replace('inches', 'in') : 'px'}`, { quick: 'custom', ...(mm ? { unit: 'mm', w: tidy(w * mm), h: tidy(hh * mm) } : { unit: 'px', w, h: hh }) })];
    }
    if (mm) {
      const [cw, ch] = [tidy(w * mm), tidy(hh * mm)];
      return cw >= 10 && ch >= 10 && cw <= 100 && ch <= 100 ? [job('passport-photo-maker', `Print photos of ${w} × ${hh} ${(unit![1] ?? unit![2]).replace('inches', 'in')}`, { std: 'custom', cw, ch })] : [];
    }
    return [job('image-resize', `Resize a photo to ${w} × ${hh} px`, { mode: 'size', w, h: hh, keep: false })];
  }
  const side = r.at(/ (width|height) (?:to |is )?# (?:px )?| # (?:px )?(width|height) /);
  if (side && q.nums.length === 1 && side[0].v >= 10 && side[0].v <= 20000 && r.only('photo jpg png webp heic width height px size', 1)) {
    const wide = r.has('width');
    return r.has('width') === r.has('height') ? [] : [job('image-resize', `Resize a photo to ${nice(side[0].v)} px ${wide ? 'wide' : 'tall'}`, { mode: 'size', [wide ? 'w' : 'h']: side[0].v })];
  }
  const pct = r.at(/# percent /);
  if (pct && q.nums.length === 1 && r.has('size', 'shrink', 'grow') && r.only('photo jpg png webp percent size shrink grow') && pct[0].v >= 1 && pct[0].v <= 400) {
    return [job('image-resize', `Scale a photo to ${nice(pct[0].v)}% of its size`, { mode: 'pct', pct: Math.round(pct[0].v) })];
  }
  if (r.has('rotate') && r.only('photo jpg png rotate degrees')) {
    const deg = q.nums[0]?.v ?? 90;
    return q.nums.length < 2 && deg <= 180 && deg > 0 ? [job('image-rotate', `Rotate a photo by ${deg}°`, { angle: deg })] : [];
  }
  if (q.nums.length > (r.has('merge') ? 1 : 0) || q.unknown) return [];
  if (r.has('passport') && r.only('photo passport size stamp')) return [job('passport-photo-maker', 'Make passport size photos to print', { std: 'in' })];
  if (r.has('stamp') && r.only('photo stamp size')) return [job('passport-photo-maker', 'Make stamp size photos to print', { std: 'stamp' })];
  if (r.has('merge', 'and') && r.all('photo', 'sign') && r.only('photo sign merge')) return [job('join-photo-signature', 'Join a photo and signature in one image')];
  if (r.has('photo', 'jpg', 'png')) {
    if (r.has('merge') && r.only('photo jpg png merge')) return [job('image-combine', 'Join photos into one image')];
    if (r.has('text') && r.only('photo jpg png text extract convert')) return [job('image-to-text', 'Copy the text from a photo')];
    if (r.has('crop') && r.only('photo jpg png crop')) return [job('image-crop', 'Crop a photo')];
    if (r.has('blur') && r.only('photo jpg png blur')) return [job('blur-image', 'Blur a photo')];
    if (r.has('shrink') && r.only('photo jpg png shrink size')) return [job('image-compress', 'Make a photo smaller')];
  }
  return [];
}

/** "a to b" for file types. */
function convert(r: Reader): Job[] {
  const { q } = r;
  if (q.unknown || q.nums.length || q.dims.length) return [];
  const all = `${IMAGE} video audio mp3 mp4 mov webm wav m4a ogg flac docx excel html text markdown csv json xml yaml tsv toml sql`;
  if (!r.only(`${all} convert extract`)) return [];
  const list = q.s.trim().split(' ').filter((x) => ` ${all} `.includes(` ${x} `));
  // "heic photo to jpg": the general word adds nothing next to an exact type.
  const found = list.length > 2 ? list.filter((x) => !/^(photo|video|audio)$/.test(x)) : list;
  if (found.length !== 2 || found[0] === found[1]) return [];
  let [a, b] = found;
  if (q.s.includes(` ${a} from ${b} `) || q.s.includes(` from ${b} to ${a} `)) [a, b] = [b, a];
  const key = ` ${a}-${b} `;
  if (CONVERT.includes(key)) return [job(`${a}-to-${b}`, `Turn ${label(a)} into ${label(b)}`)];
  if (DATA.includes(key)) return [job(`${a}-to-${b}`, `Turn ${label(a)} into ${label(b)}`)];
  const img = ` ${IMAGE} `;
  if (img.includes(` ${a} `) && /^(jpg|png|webp|avif|bmp)$/.test(b)) return [job('image-convert', `Turn ${a === 'photo' ? 'photos' : label(a)} into ${label(b)}`, { fmt: b === 'jpg' ? 'jpeg' : b })];
  const film = /^(video|mp4|mov|webm)$/;
  const sound = /^(audio|mp3|wav|m4a|ogg|flac)$/;
  if (film.test(a)) {
    if (b === 'mp3' || b === 'audio') return [job('video-to-mp3', 'Save the sound of a video as MP3')];
    if (b === 'gif') return [job('video-to-gif', 'Turn a video into a GIF')];
    if (b === 'mp4' || b === 'webm') return [job('video-converter', `Turn a video into ${label(b)}`, { target: b })];
  }
  if (a === 'gif' && film.test(b)) return [job('gif-to-video', 'Turn a GIF into a video')];
  if (sound.test(a) && b === 'mp3') return [job('audio-to-mp3', `Turn ${a === 'audio' ? 'audio' : label(a)} into MP3`)];
  if (sound.test(a) && sound.test(b) && b !== 'audio') return [job('audio-converter', `Turn ${a === 'audio' ? 'audio' : label(a)} into ${label(b)}`, { format: b })];
  return [];
}

function video(r: Reader): Job[] {
  if (!r.has('video', 'mp4', 'mov') || !r.only('video mp4 mov shrink size mb kb', r.has('mb', 'kb') ? 1 : 0)) return [];
  const mb = r.at(/# (?:mb|kb) (?!.*#)/);
  if (mb && r.q.nums.length <= 2) {
    const v = r.test(/# kb (?!.*#)/) ? mb[0].v / 1024 : mb[0].v;
    return v >= 0.5 && v <= 4000 ? [job('video-compress', `Shrink a video to about ${nice(tidy(v))} MB`, { mode: 'size', mb: tidy(v) })] : [];
  }
  return r.has('shrink') && !r.q.nums.length ? [job('video-compress', 'Make a video smaller')] : [];
}

function background(r: Reader): Job[] {
  if (r.q.nums.length) return [];
  if (!r.has('background')) {
    if (r.has('sign') && r.has('transparent', 'extract') && r.only('sign photo transparent extract png convert')) return [job('signature-extractor', 'Cut a signature out of its paper')];
    if (r.all('photo', 'transparent') && r.only('photo transparent png convert')) return [job('ai-background-remover', 'Remove the background of a photo'), job('remove-background', 'Make a plain background transparent')];
    return [];
  }
  if (r.has('white', 'blue') && r.only('background photo white blue convert add png jpg passport')) {
    const white = r.has('white');
    return [job('remove-background', `Put a ${white ? 'white' : 'light blue'} background behind a photo`, { replace: true, newBg: white ? '#ffffff' : '#bfdcff' }), job('ai-background-remover', 'Cut out a person from any background')];
  }
  if ((r.has('remove', 'extract', 'transparent') || r.all('photo', 'convert')) && r.only('background photo sign remove extract transparent white black png jpg convert')) {
    if (r.has('sign')) return [job('signature-extractor', 'Remove the paper behind a signature')];
    return [job('ai-background-remover', 'Remove the background of a photo'), job('remove-background', 'Make a plain background transparent')];
  }
  return [];
}

// ------------------------------------------------------------------ exams, documents, typing
const EXAMS: Record<string, [string, string]> = {
  ssc: ['ssc-photo-signature-resizer', 'SSC'], upsc: ['upsc-photo-signature-resizer', 'UPSC'], nda: ['nda-photo-signature-resizer', 'NDA'], ibps: ['ibps-photo-signature-resizer', 'IBPS'],
  sbi: ['sbi-photo-signature-resizer', 'SBI'], rrb: ['rrb-photo-signature-resizer', 'railway (RRB)'], neet: ['neet-photo-signature-resizer', 'NEET'], jee: ['jee-photo-signature-resizer', 'JEE Main'],
  gate: ['gate-photo-signature-resizer', 'GATE'], cuet: ['cuet-photo-signature-resizer', 'CUET'], 'ugc-net': ['ugc-net-photo-signature-resizer', 'UGC NET'], ctet: ['ctet-photo-signature-resizer', 'CTET'],
  pan: ['pan-card-photo-resizer', 'PAN card'],
};
function exam(r: Reader): Job[] {
  const kit = job('exam-form-kit', 'Prepare every file for an exam form');
  const [e, more] = r.tagged('E_');
  const about = r.has('photo', 'sign', 'form', 'thumb', 'size');
  if (e && !more) {
    if (!r.only(`E_${e} post photo sign thumb form size kb jpg shrink merge scan pdf`, 1)) return [];
    if (!about && (r.q.unknown || r.q.nums.length || !/^(ssc|upsc|ibps|neet|cuet|ctet|rrb)$/.test(e))) return [];
    const [slug, name] = EXAMS[e];
    const main = job(slug, `Size a photo and signature for ${name}`);
    // "ssc photo 50 kb": the size on its own is the second choice.
    const kb = r.has('kb') ? photo(new Reader({ ...r.q, s: r.q.s.replace(/ (?:E_[\w-]+|post)(?= )/g, ''), words: new Set([...r.q.words].filter((w) => !/^(E_.*|post)$/.test(w))) }))[0] : undefined;
    const own = e === 'pan' ? [] : [job('exam-form-kit', `Prepare every file for the ${name} form`, { exam: e })];
    return [main, ...(kb ? [kb] : own)];
  }
  if (!e && r.has('form') && r.has('photo', 'sign') && !r.q.nums.length && !r.q.dims.length && r.only('photo sign thumb form size exam', 1)) return [kit];
  if (r.has('visa', 'passport') && r.has('photo') && !r.q.nums.length) {
    const [z] = r.tagged('Z_');
    const s = r.tagged('S_')[0];
    if (/\b(us|usa|america|american)\b/i.test(r.q.raw) && r.only('visa photo size', 1)) return [job('us-visa-photo-maker', 'Photo for a US visa')];
    if ((z === 'london' || s === 'uk') && r.has('visa') && r.only('visa photo size Z_london')) return [job('uk-visa-photo-maker', 'Photo for a UK visa')];
    if (/\bschengen\b/i.test(r.q.raw) && r.only('visa photo size', 1)) return [job('schengen-visa-photo-maker', 'Photo for a Schengen visa')];
    if (/\bcanada\b/i.test(r.q.raw) && r.has('visa') && r.only('visa photo size', 1)) return [job('canada-visa-photo-maker', 'Photo for a Canada visa')];
  }
  return [];
}

function documents(r: Reader): Job[] {
  if (r.q.unknown || r.q.nums.length) return [];
  if (r.has('biodata') && r.only('biodata marriage')) {
    const wed = job('marriage-biodata-maker', 'Make a marriage biodata');
    return r.has('marriage') ? [wed] : [job('resume-builder', 'Write a resume'), wed];
  }
  if (r.has('resume') && r.only('resume edit form post')) return [job('resume-builder', 'Write a resume')];
  if (r.has('kruti')) {
    const toUni = job('krutidev-to-unicode', 'Turn Kruti Dev into Unicode Hindi');
    const toKruti = job('unicode-to-krutidev', 'Turn Unicode Hindi into Kruti Dev');
    if (!r.only('kruti unicode L_hindi convert typing text')) return [];
    if (r.test(/ (?:unicode|L_hindi)(?: \w+)*? kruti /) && !r.test(/ kruti (?:text )?(?:to|se|in) (?:unicode|L_hindi) /)) return [toKruti];
    if (r.has('unicode', 'L_hindi', 'convert')) return [toUni];
    return [toUni, toKruti];
  }
  const [lang, second] = r.tagged('L_');
  if (lang && !second && r.has('typing') && r.only(`L_${lang} typing text`)) {
    const name = cap(lang);
    return [job(`${lang}-typing`, `Type in ${name} with an English keyboard`)];
  }
  return [];
}

// ------------------------------------------------------------------ time
const ZONE: Record<string, [string, string]> = {
  ist: ['Asia/Kolkata', 'India'], est: ['America/New_York', 'New York (EST)'], pst: ['America/Los_Angeles', 'Los Angeles (PST)'], cst: ['America/Chicago', 'Chicago (CST)'],
  gmt: ['UTC', 'GMT'], utc: ['UTC', 'UTC'], gst: ['Asia/Dubai', 'Dubai'], sgt: ['Asia/Singapore', 'Singapore'], aest: ['Australia/Sydney', 'Sydney'], cet: ['Europe/Berlin', 'Central Europe (CET)'],
  london: ['Europe/London', 'London'], tokyo: ['Asia/Tokyo', 'Tokyo'], toronto: ['America/Toronto', 'Toronto'], denver: ['America/Denver', 'Denver'], hongkong: ['Asia/Hong_Kong', 'Hong Kong'],
  auckland: ['Pacific/Auckland', 'Auckland'], qatar: ['Asia/Qatar', 'Qatar'], riyadh: ['Asia/Riyadh', 'Riyadh'], kathmandu: ['Asia/Kathmandu', 'Kathmandu'], dhaka: ['Asia/Dhaka', 'Dhaka'],
};
const ZONE_PAGES = ' ist-est ist-pst ist-gmt ist-cst ist-gst ist-sgt ist-aest ist-cet est-ist pst-ist gmt-ist utc-ist utc-est est-gmt pst-est cet-est ';
const zonePage = (a: string, b: string) => `${a}-to-${b}${b === 'gst' ? '-dubai' : ''}`;

function zones(r: Reader): Job[] {
  const list = r.tagged('Z_');
  // "gst" is a tax everywhere except next to a clock time and another zone.
  if (r.has('gst') && r.q.times.length && list.length === 1) r.q.s.indexOf(' gst ') < r.q.s.indexOf(` Z_${list[0]} `) ? list.unshift('gst') : list.push('gst');
  if (list.length !== 2 || r.q.nums.length || r.q.dates.length || r.q.times.length > 1) return [];
  if (!r.only(`time convert gst diff between today ${list.map((z) => `Z_${z}`).join(' ')}`)) return [];
  let [a, b] = list;
  const near = / ~ (?:on |in |from )?(?:Z_)?([a-z]+) /.exec(r.q.s)?.[1];
  if (near === b || (!near && r.q.s.includes(` from Z_${b} `))) [a, b] = [b, a];
  const time = r.q.times[0];
  const [h, m] = (time ?? '').split(':').map(Number);
  const clock = time ? `${((h + 11) % 12) + 1}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'am' : 'pm'} ` : '';
  const title = time ? `${clock}${ZONE[a][1]} time in ${ZONE[b][1]}` : `${ZONE[a][1]} time to ${ZONE[b][1]} time`;
  if (ZONE_PAGES.includes(` ${a}-${b} `)) return [job(zonePage(a, b), title, time ? { ta: time } : {})];
  if (ZONE_PAGES.includes(` ${b}-${a} `) && time) return [job(zonePage(b, a), title, { tb: time })];
  return ZONE[a][0] === ZONE[b][0] ? [] : [job('timezone-converter', title, { from: ZONE[a][0], to: ZONE[b][0], ...(time ? { time } : {}) })];
}

const TIME_UNIT: Record<string, number> = { seconds: 1, minutes: 60, hours: 3600 };
function timer(r: Reader): Job[] {
  if (!r.has('timer', 'alarm') || !r.q.nums.length || !r.only('timer alarm seconds minutes hours after')) return [];
  if (r.test(/ from | se (?!timer|alarm)/)) return [];
  let sec = 0;
  let n = 0;
  const w = r.q.s.trim().split(' ');
  for (let i = 0; i < w.length; i++) if (w[i] === '#') {
    const k = TIME_UNIT[w[i + 1]];
    if (!k) return [];
    sec += r.q.nums[n++].v * k;
  }
  sec = Math.round(sec);
  if (sec < 1 || sec >= 360000) return [];
  const [hh, mm, ss] = [Math.floor(sec / 3600), Math.floor((sec % 3600) / 60), sec % 60];
  const text = [hh && plural(hh, 'hour'), mm && plural(mm, 'minute'), ss && plural(ss, 'second')].filter(Boolean).join(' ');
  return [job('timer', `Timer for ${text}`, { h: hh, m: mm, s: ss })];
}

const iso = (y: number, d: Day) => `${y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`;
const long = (d: Day, y = d.y) => `${d.d} ${cap(MONTHS[d.m - 1])}${y === undefined ? '' : ` ${y}`}`;
const PERIOD: Record<string, [string, string]> = { days: ['d', 'day'], weeks: ['w', 'week'], months: ['m', 'month'], years: ['y', 'year'] };

function dates(r: Reader): Job[] {
  const { q } = r;
  const now = new Date();
  const [a, b, c] = q.dates;
  if (c || q.times.length) return [];
  if (r.has('age', 'born')) {
    if (!a?.y || q.nums.length || !r.only('age born date today till years between', 1)) return [];
    const set: Settings = { dob: iso(a.y, a) };
    if (b) {
      if (!b.y) return [];
      set.at = iso(b.y, b);
    }
    return a.y > now.getFullYear() ? [] : [job('age-calculator', `Age of someone born on ${long(a)}${b ? `, on ${long(b)}` : ''}`, set)];
  }
  const step = r.at(/# (days|weeks|months|years) /);
  if (step) {
    const unit = PERIOD[/# (days|weeks|months|years) /.exec(q.s)![1]];
    if (q.nums.length !== 1 || b || !r.only('days weeks months years today date after before add shrink remove many till time')) return [];
    if (!(r.has('today', 'date') || a) || !r.has('after', 'before', 'from', 'se', 'add', 'in', 'to')) return [];
    if (!r.has('after', 'before', 'from', 'add') && !r.test(/ (?:today|@) (?:se )?# | se # /)) return [];
    const n = step[0].v;
    if (n % 1 || n > 100000) return [];
    const back = r.has('before', 'remove');
    const set: Settings = { op: back ? '-' : '+', n, unit: unit[0] };
    if (a) set.date = iso(a.y ?? now.getFullYear(), a);
    return [job('add-days', `Date ${plural(n, unit[1])} ${back ? 'before' : 'after'} ${a ? long(a, a.y ?? now.getFullYear()) : 'today'}`, set)];
  }
  if (!a || q.nums.length) return [];
  if (b) {
    if (!r.only('days weeks months years between till diff today date time', 1)) return [];
    if (!r.has('days', 'weeks', 'months', 'years', 'between', 'till', 'diff', 'to', 'se', 'many')) return [];
    const ya = a.y ?? b.y ?? now.getFullYear();
    let yb = b.y ?? ya;
    if (b.y === undefined && (b.m < a.m || (b.m === a.m && b.d < a.d))) yb++;
    return [job('date-difference', `Days from ${long(a, ya)} to ${long(b, yb)}`, { a: iso(ya, a), b: iso(yb, b) })];
  }
  if (r.has('days', 'weeks', 'months') && r.only('days weeks months till today between date after born time') && (r.has('many', 'till', 'today') || r.test(/ days (to|in) @ /))) {
    let y = a.y;
    if (y === undefined) {
      y = now.getFullYear();
      if (a.m < now.getMonth() + 1 || (a.m === now.getMonth() + 1 && a.d < now.getDate())) y++;
    }
    const today = iso(now.getFullYear(), { m: now.getMonth() + 1, d: now.getDate() });
    const day = iso(y, a);
    return [day < today ? job('date-difference', `Days from ${long(a, y)} to today`, { a: day, b: today }) : job('date-difference', `Days from today to ${long(a, y)}`, { a: today, b: day })];
  }
  return [];
}

// ------------------------------------------------------------------ money
/** A lone 2015-2035 with no money word near it is most likely a year. */
const isYear = (r: Reader) => {
  const [n] = r.q.nums;
  return r.q.nums.length === 1 && !n.mult && n.v % 1 === 0 && n.v >= 2015 && n.v <= 2035 && !r.has('rupees', 'currency');
};

function gst(r: Reader): Job[] {
  if (!r.has('gst')) return [];
  const { rest, rate, months, bad } = r.finance();
  if (rest.length !== 1 || months !== undefined || bad || !(rest[0] > 0) || !r.only('gst percent rupees remove reverse extract add merge tax price rate interest number after before without', 0)) return [];
  if (rate !== undefined && (rate <= 0 || rate > 100)) return [];
  // "gst 2026" is a year, not an amount.
  if (isYear(r) && rate === undefined && !r.test(/ (?:on|add|merge|remove|reverse|extract|se|in|of) /)) return [];
  const out = r.has('remove', 'reverse') || r.test(/ # (?:rupees )?(?:to )?(?:se|of) (?:.* )?(?:gst|extract)| extract (?:from )?# (?:rupees )?(?:to )?se | from (?:rupees )?# /);
  const incl = !out && /\b(?:inclusive|including|incl|included)\b/i.test(r.q.raw);
  const p = rate ?? 18;
  const back = out || incl;
  const set: Settings = { amount: rest[0], mode: back ? 'remove' : 'add', ...(['0.25', '3', '5', '12', '18', '28', '40'].includes(String(p)) ? { rate: String(p) } : { rate: 'custom', custom: p }) };
  return [job('gst-calculator', back ? `Take ${p}% GST out of ${inr(rest[0])}` : `Add ${p}% GST to ${inr(rest[0])}`, set)];
}

function money(r: Reader): Job[] {
  const { q } = r;
  if (!q.nums.length) return [];
  const f = r.finance();
  const cur = { currency: q.money };
  const say = (n: number) => `${SIGN[q.money]}${q.money === 'INR' ? lakhs(n) : nice(n)}`;
  const [amount, other] = f.rest;
  const spare = 'rupees percent rate years months interest currency monthly yearly bank E_sbi';

  if (r.has('discount')) {
    if (!r.only('discount percent rupees currency price', 1) || f.months !== undefined || f.bad) return [];
    if (f.rate !== undefined) return amount > 0 && other === undefined && f.rate <= 100 ? [job('discount-calculator', `${nice(f.rate)}% off ${say(amount)}`, { ...cur, price: amount, type: 'pct', off: f.rate })] : [];
    const cutFirst = r.test(/# (?:rupees |currency )?discount/);
    if (f.rest.length !== 2) return [];
    const [off, price] = cutFirst && !r.test(/# (?:rupees |currency )?(?:on|se|price) .*# (?:rupees |currency )?discount/) ? f.rest : [other, amount];
    return off < price ? [job('discount-calculator', `${say(off)} off ${say(price)}`, { ...cur, price, type: 'amt', off })] : [];
  }
  const heads = r.at(/# people /)?.[0].v;
  if (r.has('tip') && heads && f.rate !== undefined && f.rate <= 35 && f.rest.length === 2 && f.rest[1] === heads && amount > 0 && heads % 1 === 0 && heads <= 50 && r.only('tip percent rupees currency people')) {
    return [job('tip-calculator', `${nice(f.rate)}% tip on ${say(amount)}, split by ${heads}`, { ...cur, bill: amount, tip: Math.round(f.rate), people: heads })];
  }
  if (r.has('tip') && f.rate !== undefined && amount > 0 && other === undefined && f.rate <= 35 && r.only('tip percent rupees currency')) {
    return [job('tip-calculator', `${nice(f.rate)}% tip on ${say(amount)}`, { ...cur, bill: amount, tip: Math.round(f.rate), people: 1 })];
  }
  if (r.has('hike') && f.rate !== undefined && amount > 0 && other === undefined && r.only('hike salary percent rupees monthly yearly income')) {
    return [job('salary-hike-calculator', `${inr(amount)} salary after a ${nice(f.rate)}% hike`, { cur: amount, mode: 'pct', pct: f.rate, per: amount < 200000 || r.has('monthly') ? 'month' : 'year' })];
  }
  if (r.has('inhand') && amount >= 1000 && other === undefined && f.rate === undefined && r.only('inhand salary rupees income monthly')) {
    const year = r.has('monthly') ? amount * 12 : amount;
    return year >= 100000 ? [job('salary-in-hand-calculator', `Take-home pay from ${inr(year)} a year`, { ctc: year })] : [];
  }
  if (r.has('tax') && r.has('salary', 'income', 'monthly', 'yearly') && f.rest.length === 1 && f.rate === undefined && f.months === undefined) {
    const year = r.has('monthly') ? amount * 12 : amount;
    return year >= 50000 && r.only('tax salary income rupees monthly yearly') ? [job('income-tax-calculator', `Income tax on ${inr(year)} a year`, { salary: year })] : [];
  }
  // "10 lakh par tax": only large round-the-year sums are taken as an income.
  if (r.has('tax') && f.rest.length === 1 && amount >= 300000 && amount <= 1e9 && f.rate === undefined && f.months === undefined && q.money === 'INR' && r.only('tax rupees')) {
    return [job('income-tax-calculator', `Income tax on ${inr(amount)} a year`, { salary: amount })];
  }
  if (isYear(r)) return [];
  if (f.bad || f.rest.length !== 1 || !(amount > 0) || (f.rate !== undefined && f.rate > 100)) return [];
  const at = f.rate === undefined ? '' : ` at ${nice(f.rate)}%`;
  const time = f.months === undefined ? '' : ` for ${span(f.months)}`;
  const years = f.months === undefined ? undefined : tidy(f.months / 12);
  const have = <T extends Settings>(ok: boolean, s: T) => (ok ? s : {});

  if (r.has('emi', 'loan')) {
    if (!r.only(`emi loan loankind ${spare}`) || amount < (at || time ? 100 : 20000) || (f.months ?? 1) > 600) return [];
    const whole = years !== undefined && years % 1 === 0;
    return [job('emi-calculator', `EMI on ${inr(amount)}${at}${time}`, {
      ...cur, amount, ...have(f.rate !== undefined, { rate: f.rate! }), ...have(f.months !== undefined, { tenure: whole ? years! : f.months!, unit: whole ? 'y' : 'm' }),
    })];
  }
  if (r.has('sip')) {
    if (!r.only(`sip gain ${spare} income`) || (years !== undefined && years < 1) || (amount > 200000 && !at && !time)) return [];
    return [job('sip-calculator', `SIP of ${inr(amount)} a month${at}${time}`, { ...cur, monthly: amount, lump: 0, ...have(f.rate !== undefined, { rate: f.rate! }), ...have(years !== undefined, { years: years! }) })];
  }
  if (r.has('fd')) {
    if (!r.only(`fd ${spare}`) || (years ?? 1) > 20 || (f.rate ?? 1) > 30) return [];
    return [job('fd-calculator', `FD of ${inr(amount)}${at}${time}`, { p: amount, ...have(f.rate !== undefined, { r: f.rate! }), ...have(f.months !== undefined, { y: Math.floor((f.months ?? 0) / 12), m: Math.round((f.months ?? 0) % 12) }) })];
  }
  if (r.has('rd')) {
    if (!r.only(`rd ${spare}`) || (f.rate ?? 1) > 20 || (f.months !== undefined && (f.months < 3 || f.months > 120))) return [];
    return [job('rd-calculator', `RD of ${inr(amount)} a month${at}${time}`, { r0: amount, ...have(f.rate !== undefined, { rate: f.rate! }), ...have(f.months !== undefined, { months: f.months! }) })];
  }
  if (r.has('ppf')) {
    if (!r.only(`ppf ${spare}`) || amount < 500 || amount > 150000 || f.rate !== undefined || (years !== undefined && ![15, 20, 25, 30].includes(years))) return [];
    const yearly = r.has('monthly') ? amount * 12 : amount;
    return yearly > 150000 ? [] : [job('ppf-calculator', `PPF with ${inr(yearly)} a year${time}`, { dep: yearly, ...have(years !== undefined, { years: String(years) }) })];
  }
  if (r.has('lumpsum')) {
    if (!r.only(`lumpsum gain ${spare}`) || (years !== undefined && (years % 1 !== 0 || years > 40)) || (f.rate ?? 1) > 40) return [];
    return [job('lumpsum-calculator', `${inr(amount)} invested once${at}${time}`, { p: amount, ...have(f.rate !== undefined, { r: f.rate! }), ...have(years !== undefined, { y: years! }) })];
  }
  if (r.has('interest') && f.rate !== undefined && years !== undefined && r.only(`interest simple compound ${spare}`)) {
    const easy = job('simple-interest', `Simple interest on ${say(amount)}${at}${time}`, { ...cur, principal: amount, rate: f.rate, time: years % 1 ? f.months! : years, unit: years % 1 ? 'm' : 'y' });
    const grow = job('compound-interest', `Compound interest on ${say(amount)}${at}${time}`, { ...cur, principal: amount, rate: f.rate, years, contrib: 0, freq: '1' });
    return r.has('compound') ? [grow] : r.has('simple') ? [easy] : [easy, grow];
  }
  return [];
}

function percent(r: Reader): Job[] {
  const { nums, raw } = r.q;
  if (r.has('cgpa')) {
    if (nums.length !== 1 || !r.only('cgpa percent convert')) return [];
    const back = r.test(/# percent /);
    const v = nums[0].v;
    if (back) return v > 10 && v <= 100 ? [job('cgpa-to-percentage', `${nice(v)}% as a CGPA`, { dir: 'from', pct: v })] : [];
    return v > 0 && v <= 10 && r.has('percent') ? [job('cgpa-to-percentage', `CGPA ${nice(v)} as a percentage`, { dir: 'to', cgpa: v })] : [];
  }
  // "480 out of 600", "marks 450/500"
  const outOf = nums.length === 2 && nums[0].v > 0 && nums[0].v <= nums[1].v && nums[1].v >= 20 && (r.has('marks') || /\bout\s+of\b/i.test(raw)) && r.test(/# (?:marks |number )*(?:of|over|in|se) (?:se )?# /);
  if (!r.has('percent') && !outOf) return [];
  if (!r.only('percent over rupees convert grow shrink remove diff add merge out marks number')) return [];
  const slug = 'percentage-calculator';
  if (nums.length !== 2) return [];
  const [a, b] = nums.map((n) => n.v);
  const of = (x: number, y: number) => [job(slug, `${nice(x)}% of ${lakhs(y)}`, { mode: 'of', x, y })];
  const part = (x: number, y: number) => (y && !r.has('add', 'merge', 'remove') ? [job(slug, `What percent ${nice(x)} is of ${nice(y)}`, { mode: 'is', x, y })] : []);
  if (outOf && !r.test(/# percent (?:of|on) #/)) return part(a, b);
  // "500 + 10%", "500 - 10%", "increase 500 by 10%"
  const pair = / # percent (?:.* )?# (?!percent)/.test(r.q.s) ? [b, a] : / # (?:.* )?# percent /.test(r.q.s) && !/# percent .*# percent/.test(r.q.s) ? [a, b] : null;
  const dash = /\d\s*[-\u2212]\s*\d[\d.]*\s*(?:%|percent)/i.test(raw);
  const up = r.has('grow') || (r.has('add', 'merge') && !r.has('shrink', 'remove'));
  const down = r.has('shrink', 'remove') || dash;
  if (pair && (up || down) && up !== down && !r.has('diff')) {
    const [y, x] = pair;
    // "10-20%" is a range.
    if (x <= 0 || x > 1000 || (down && x > 100) || (dash && y < 100 && !/\d\s+[-\u2212]\s+\d/.test(raw))) return [];
    const whole = tidy(up ? 100 + x : 100 - x);
    return [job(slug, `${lakhs(y)} ${up ? 'plus' : 'minus'} ${nice(x)}% (${nice(whole)}% of it)`, { mode: 'of', x: whole, y })];
  }
  if (r.has('convert', 'grow', 'shrink', 'diff')) {
    return !r.test(/# percent/) && a ? [job(slug, `Percentage change from ${nice(a)} to ${nice(b)}`, { mode: 'change', x: a, y: b })] : [];
  }
  if (r.test(/# percent (?:of |on |in )?(?:rupees )?# /)) return of(a, b);
  if (r.test(/# over # | percent (?:is )?# (?:is )?(?:of|in) # /)) return part(a, b);
  if (r.test(/# (?:is )?(?:many )?percent (?:is )?of # | # many percent (?:is )?# /)) return part(a, b);
  if (r.test(/# (?:to|in) se # (?:is )?(?:many )?percent /)) return part(b, a);
  if (r.test(/# of # (?:is |in |to )?(?:many )?percent /)) return part(a, b);
  if (r.test(/# (?:rupees )?(?:on |to )?# percent /)) return of(b, a);
  return [];
}

function numbers(r: Reader): Job[] {
  const { nums } = r.q;
  if (nums.length !== 1) return [];
  const { v, mult, lead } = nums[0];
  if (r.has('words') && v >= 0 && v < 1e15) {
    // "500 words" is the length of an essay.
    if (/^\s*[\d,]+\s*words?\s*$/i.test(r.q.raw)) return [];
    if (!r.only('words rupees number cheque convert typing L_hindi') || v % 1 > 0 && String(v).length > 16) return [];
    return r.has('rupees', 'cheque') ? [job('rupees-in-words', `${inr(v)} in words`, { amt: String(v) })] : [job('indian-number-words', `${lakhs(v)} in words`, { n: String(v) })];
  }
  const target = r.tagged('M_');
  if (target.length && mult && lead !== undefined && `M_${target[0]}` !== mult && r.only('M_hazar M_lakh M_crore M_million M_billion M_arab rupees number convert')) {
    const from = mult.slice(2);
    const id = from === 'hazar' ? 'thousand' : from;
    return [job('lakh-crore-converter', `${nice(lead)} ${id} in ${target[0] === 'hazar' ? 'thousand' : target[0]}`, { v: lead, u: id })];
  }
  return [];
}

function secrets(r: Reader): Job[] {
  if (r.q.unknown || r.q.nums.length > 1) return [];
  const n = r.q.nums[0]?.v;
  if (r.has('pin') && n && r.only('pin chars number strong length')) {
    return [4, 5, 6, 8, 10, 12].includes(n) ? [job('pin-generator', `Random PIN of ${n} digits`, { len: String(n) })] : [];
  }
  if (!r.has('password') || !r.only('password strong chars length number new')) return [];
  if (n === undefined) return r.has('strong') || MAKE.test(r.q.raw) ? [job('password-generator', 'Make a strong password')] : [];
  return n % 1 || n < 4 || n > 128 || (!r.has('chars', 'length', 'strong') && !r.test(/(?:of|in|to) # /) && n > 64) ? [] : [job('password-generator', `Password with ${n} characters`, { length: n })];
}

// ------------------------------------------------------------------ units
const PAGES =
  ' kg-lbs lbs-kg grams-ounces ounces-grams stone-kg kg-stone tons-kg cm-inches inches-cm mm-inches inches-mm feet-cm cm-feet meters-feet feet-meters km-miles miles-km yards-meters meters-yards ' +
  'celsius-fahrenheit fahrenheit-celsius celsius-kelvin grams-cups cups-grams cups-ml ml-cups tablespoons-ml teaspoons-ml ounces-ml ml-ounces liters-gallons gallons-liters sqft-sqm sqm-sqft ' +
  'acre-sqft sqft-acre acre-hectare hectare-acre kmh-mph mph-kmh knots-kmh mps-kmh psi-bar bar-psi pascal-psi atm-bar joules-calories calories-joules kwh-joules hp-kw kw-hp btu-kwh nm-ftlb ' +
  'mb-gb gb-tb kb-mb mbps-mbs minutes-hours hours-minutes seconds-hours days-weeks weeks-months degrees-radians radians-degrees rpm-rads mpg-kml kml-mpg ';
const SINGLE: Record<string, string> = { len: 'length-converter', mass: 'weight-converter', temp: 'temperature-converter', area: 'area-converter', vol: 'volume-converter', speed: 'speed-converter', data: 'bytes-converter', gold: 'tola-gram-converter' };
/** Larger unit, smaller unit, how many: for "2 hours 30 minutes" and "5 feet 7 inches". */
const PARTS = ' feet-inches-12 hours-minutes-60 minutes-seconds-60 kg-grams-1000 lbs-ounces-16 stone-lbs-14 meters-cm-100 km-meters-1000 days-hours-24 weeks-days-7 years-months-12 liters-ml-1000 bigha-biswa-20 bigha-katha-20 acre-gunta-40 acre-cent-100 kanal-marla-20 ';
const LAND: Record<string, string> = { sqft: 'sqft', gaj: 'sqyd', sqm: 'sqm', acre: 'acre', hectare: 'ha', bigha: 'bigha', biswa: 'biswa', katha: 'katha', gunta: 'gunta', cent: 'cent', marla: 'marla', kanal: 'kanal' };
const LOCAL = /^(bigha|biswa|katha|gunta|cent|marla|kanal)$/;
const GOLD: Record<string, string> = { tola: 'tola', grams: 'g', kg: 'kg', mg: 'mg', ounces: 'oz', ratti: 'ratti', masha: 'masha' };
const STATES: Record<string, string> = { up: 'Uttar Pradesh', bihar: 'Bihar', jh: 'Jharkhand', wb: 'West Bengal', as: 'Assam', rjp: 'Rajasthan', gj: 'Gujarat', mp: 'Madhya Pradesh', pb: 'Punjab and Haryana', hp: 'Himachal Pradesh', uk: 'Uttarakhand' };

/** "feet" -> "foot", "acres" -> "acre"; symbols stay as they are. */
const oneOf = (n: string) => (n === 'feet' ? 'foot' : n.replace(/inches$/, 'inch').replace(/([a-z]{3})s$/, '$1'));

function unitJob(r: Reader): Job[] {
  const { q } = r;
  if (q.unknown || q.nums.length > 2 || q.dates.length || q.times.length || q.dims.length) return [];
  const w = q.s.trim().split(' ');
  const given: { u: string; v: number }[] = [];
  const asked: string[] = [];
  let n = 0;
  let states = '';
  for (let i = 0; i < w.length; i++) {
    const x = w[i];
    if (x === '#') {
      const u = w[i + 1];
      if (!units.has(u)) return [];
      given.push({ u, v: q.nums[n++].v });
      i++;
    } else if (units.has(x)) asked.push(x);
    else if (x.startsWith('S_')) states = x.slice(2);
    else if (x === 'loankind' && /\b(?:gold|sona|sone)\b/i.test(q.raw)) continue;
    else if (!/^(to|in|se|from|is|many|of|on|convert|and|height)$/.test(x)) return [];
  }
  if (!given.length && asked.length === 2 && /^(to|in|se|from|many)$/.test(w.find((x) => !units.has(x)) ?? '')) {
    // "how many cm in a foot" asks about one foot; "kg to lbs" names the direction only.
    if (w[0] === 'many' || / many \w+ (?:in|is|to) /.test(q.s) && w[0] !== asked[0]) given.push({ u: asked.pop()!, v: 1 });
    else if (/ many /.test(q.s)) given.push({ u: asked.shift()!, v: 1 });
    else if (/^(?:from )?\w+ (?:to|in|se)(?: \w+)?(?: convert)?$/.test(q.s.trim().replace(/ se to| convert to/, ' to'))) {
      const page = PAGES.includes(` ${asked[0]}-${asked[1]} `) ? asked : null;
      return page ? [job(`${page[0]}-to-${page[1]}`, `${cap(units.get(page[0])!.name)} to ${units.get(page[1])!.name}`)] : [];
    } else return [];
  }
  // "180 cm to feet and inches": the feet page shows both.
  if (asked.length === 2 && asked[0] === 'feet' && asked[1] === 'inches') asked.pop();
  if (!given.length || asked.length !== 1 || given.some((g) => !(g.v < 1e15))) return [];
  let { u: from, v } = given[0];
  let text = `${nice(v)} ${v === 1 ? oneOf(units.get(from)!.name) : units.get(from)!.name}`;
  let typed: string | number = v;
  const to = asked[0];
  if (given[1]) {
    const part = new RegExp(` ${from}-${given[1].u}-(\\d+) `).exec(PARTS);
    if (!part) return [];
    text += ` ${nice(given[1].v)} ${units.get(given[1].u)!.name}`;
    typed = from === 'feet' ? `${v}'${given[1].v}"` : 0;
    v = tidy(v + given[1].v / Number(part[1]));
    typed ||= v;
  }
  if (from === to) return [];
  const A = units.get(from)!;
  const B = units.get(to)!;
  if (q.neg) {
    if (A.dim !== 'temp') return [];
    v = -v;
    typed = v;
    text = `-${text}`;
  }
  const title = `${text} in ${B.name}`;
  if (LOCAL.test(from) || LOCAL.test(to)) {
    if (!(from in LAND) || !(to in LAND)) return [];
    const where = states && (LOCAL.test(from) || LOCAL.test(to)) ? ` (${STATES[states]})` : '';
    if ((from === 'bigha' && to === 'acre') || (from === 'acre' && to === 'bigha')) return [job('bigha-to-acre', title + where, { v, dir: from === 'bigha' ? 'ab' : 'ba', ...(states ? { size: states } : {}) })];
    return [job('land-area-converter-india', title + where, { v, from: LAND[from], to: LAND[to], ...(states ? { state: states } : {}) })];
  }
  if (states) return [];
  if (A.dim === 'gold' || B.dim === 'gold') return GOLD[from] && GOLD[to] ? [job('tola-gram-converter', title, { v, from: GOLD[from], to: GOLD[to] })] : [];
  if (PAGES.includes(` ${from}-${to} `)) return [job(`${from}-to-${to}`, title, { v: typed })];
  if (A.dim !== B.dim) return [];
  // No tool lists quintals, so they go in as kilos, or as tonnes when kilos are the answer.
  if (from === 'quintal' && A.dim === B.dim && B.id) {
    const kilo = to !== 'kg';
    const w2 = tidy(kilo ? v * 100 : v / 10);
    return [job('weight-converter', `${text} (${nice(w2)} ${kilo ? 'kg' : 't'}) in ${B.name}`, { v: w2, from: kilo ? 'kg' : 't', to: B.id })];
  }
  if (!A.id || !B.id) return [];
  const single = SINGLE[A.dim];
  return single ? [job(single, title, { v, from: A.id, to: B.id })] : [job('unit-converter', title, { cat: A.dim, v, from: A.id, to: B.id })];
}

function bmi(r: Reader): Job[] {
  if (!r.has('bmi') || !r.only('bmi kg cm feet inches meters height')) return [];
  const kg = r.at(/# kg /)?.[0].v;
  const ftIn = r.at(/# feet # (?:inches )?(?!kg|cm)/);
  const ft = ftIn ? ftIn[0].v * 12 + ftIn[1].v : (r.at(/# feet /)?.[0].v ?? 0) * 12;
  const cm = r.at(/# cm /)?.[0].v ?? (ft ? ft * 2.54 : (r.at(/# meters /)?.[0].v ?? 0) * 100);
  if (!kg || kg > 400 || cm < 50 || cm > 250) return [];
  const tall = Math.round(cm * 10) / 10;
  return [job('bmi-calculator', `BMI at ${nice(tall)} cm and ${nice(kg)} kg`, { units: 'metric', cm: tall, kg })];
}

const RULES = [qrCode, exam, pdf, background, photo, video, convert, documents, zones, timer, gst, money, bmi, dates, numbers, percent, secrets, unitJob];

/** Ready-made actions for what a person typed, best first. Empty when unsure. */
export function understand(q: string): Job[] {
  const raw = q.trim();
  if (raw.length < 2 || raw.length > 300) return [];
  const query = read(raw);
  if (query.words.size === 0) return [];
  const r = new Reader(query);
  for (const rule of RULES) {
    if (query.neg && rule !== unitJob && rule !== qrCode) continue;
    const found = rule(r);
    if (found.length) return found.slice(0, 2);
  }
  return [];
}
