/**
 * Wording of the ready applications, in Hindi and English. Every sentence comes from an answer;
 * what is not answered stays a blank line to fill in by hand. Nothing is claimed that was not asked.
 */
import type { OptionSpec } from '../../lib/options';
import { rupeesInWords } from '../india/_words';

export type Lang = 'hi' | 'en';
export type A = Record<string, any>;
export interface Letter {
  to: string;
  subject: string;
  body: string;
  /** Sign-off. An empty line leaves room for the signature. */
  close: string;
}
export type Family = 'school' | 'office' | 'bank' | 'other';
export interface Kind {
  id: string;
  fam: Family;
  label: string;
  /** Officer the paper goes to: Hindi, English. */
  post: [string, string];
  /** What the office is called in the form. */
  org: string;
  orgHint?: string;
  ask: OptionSpec[];
  tip?: string;
  encl?: string;
  write: (c: Ctx) => { subject: string; paras: string[]; greet?: string; close?: string[]; plainTo?: boolean };
}

const GAP = '__________';
export const blank = (v: unknown, gap = GAP) => String(v ?? '').trim() || gap;
const has = (v: unknown) => !!String(v ?? '').trim();
/** End a free text with one full stop. */
const stop = (t: string, hi: boolean) => (/[.।!?]$/.test(t.trim()) ? t.trim() : t.trim() + (hi ? '।' : '.'));
/** The same as a sentence of its own. */
const sentence = (t: string, hi: boolean) => { const x = stop(t, hi); return x.charAt(0).toUpperCase() + x.slice(1); };
const ymd = (iso: string): [number, number, number] | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '');
  return m ? [+m[1], +m[2], +m[3]] : null;
};
export function day(iso: string, lang: Lang): string {
  const d = ymd(iso);
  return d ? new Date(d[0], d[1] - 1, d[2]).toLocaleDateString(lang === 'hi' ? 'hi-IN-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : GAP;
}
export const daysBetween = (a: string, b: string): number | null => {
  const [x, y] = [ymd(a), ymd(b)];
  return x && y ? Math.round((Date.UTC(y[0], y[1] - 1, y[2]) - Date.UTC(x[0], x[1] - 1, x[2])) / 864e5) + 1 : null;
};
/** Rs 12,500 (Rupees Twelve Thousand Five Hundred Only) */
function rupees(v: unknown, lang: Lang, words = true): string {
  const n = Number(v);
  const cur = lang === 'hi' ? 'रु.' : 'Rs';
  if (!Number.isFinite(n) || n <= 0) return `${cur} ${GAP}`;
  const t = `${cur} ${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
  return words && n < 1e11 ? `${t} (${rupeesInWords(n.toFixed(2), { lang })})` : t;
}

/** Everything a letter needs to know about the writer and the reader. */
export interface Ctx {
  a: A;
  hi: boolean;
  /** Word form for the writer: man, woman, or both. */
  g: (m: string, f: string) => string;
  /** Word form for the pupil (the child when a parent writes). */
  s: (m: string, f: string) => string;
  /** A parent writes for the child. */
  parent: boolean;
  /** Pupil in English: I, he, she. */
  p: { sub: string; am: string; was: string; have: string; my: string; me: string };
  college: boolean;
  /** "school" or "college" in the language of the letter. */
  inst: string;
  b: (key: string, gap?: string) => string;
  d: (key: string) => string;
  /** Dates of a leave as part of a sentence. */
  span: { text: string; one: boolean; past: boolean };
}
export function context(a: A): Ctx {
  const hi = a.lang === 'hi';
  const by = (sex: string) => (m: string, f: string) => (sex === 'm' ? m : sex === 'f' ? f : m === f ? m : `${m}/${f}`);
  const g = by(a.sex);
  const parent = a.by === 'parent';
  const s = parent ? by(a.csex) : g;
  const e = (m: string, f: string) => by(a.csex)(m, f);
  const college = a.inst === 'college';
  const n = daysBetween(a.from, a.to || a.from);
  if (n !== null && n < 1) throw new Error('The last day is before the first day. Check the dates.');
  const one = has(a.from) && n === 1;
  const text = hi
    ? one ? `${day(a.from, 'hi')} को` : `${day(a.from, 'hi')} से ${day(a.to, 'hi')} तक${n ? ` (${n} दिन)` : ''}`
    : one ? `on ${day(a.from, 'en')}` : `from ${day(a.from, 'en')} to ${day(a.to, 'en')}${n ? ` (${n} days)` : ''}`;
  return {
    a, hi, g, s, parent, college,
    p: parent ? { sub: e('he', 'she'), am: 'is', was: 'was', have: 'has', my: e('his', 'her'), me: e('him', 'her') } : { sub: 'I', am: 'am', was: 'was', have: 'have', my: 'my', me: 'me' },
    inst: hi ? (college ? 'महाविद्यालय' : 'विद्यालय') : college ? 'college' : 'school',
    b: (key, gap) => blank(a[key], gap),
    d: (key) => day(a[key], hi ? 'hi' : 'en'),
    span: { text, one, past: !!(a.to || a.from) && !!a.date && (a.to || a.from) < a.date },
  };
}
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

// ---------------------------------------------------------------------------
// Sentences used by several kinds
// ---------------------------------------------------------------------------
/** Who the pupil is. `ex`: no longer studies there. */
function pupil(c: Ctx, ex = false): string {
  const { a, hi } = c;
  const roll = has(a.roll) ? (hi ? ` (अनुक्रमांक ${a.roll.trim()})` : ` (roll no. ${a.roll.trim()})`) : '';
  const cls = hi ? (c.college ? c.b('cls') : `कक्षा ${c.b('cls')}`) : c.college ? c.b('cls') : `class ${c.b('cls')}`;
  if (hi) {
    if (c.parent) return `${c.s('मेरा पुत्र', 'मेरी पुत्री')} ${c.b('child')} आपके ${c.inst} में ${cls}${roll} में ${ex ? c.s('पढ़ता था', 'पढ़ती थी') : c.s('पढ़ता है', 'पढ़ती है')}।`;
    return `मैं ${c.b('name')} आपके ${c.inst} में ${cls} ${c.s('का छात्र', 'की छात्रा')} ${ex ? c.s('था', 'थी') : 'हूँ'}${roll}।`;
  }
  const what = `a student of ${cls} in your ${c.inst}${roll}`;
  return c.parent ? `My ${c.s('son', 'daughter')} ${c.b('child')} ${ex ? 'was' : 'is'} ${what}.` : `I, ${c.b('name')}, ${ex ? 'was' : 'am'} ${what}.`;
}
/** Leave: why, and on which days. The office and the school differ only in the place. */
function away(c: Ctx, place: string): string[] {
  const { a, hi, p, span } = c;
  const r = a.why;
  const own = blank(a.whyText);
  if (hi) {
    const who = c.parent ? 'वह' : 'मैं';
    const fam = c.parent ? 'हमारे' : 'मेरे';
    const be = span.past ? c.s('था', 'थी') : c.parent ? 'है' : 'हूँ';
    const tail = span.past ? c.s('सका', 'सकी') : c.parent ? c.s('सकेगा', 'सकेगी') : c.s('सकूँगा', 'सकूँगी');
    const miss = `${span.text} ${place} नहीं आ ${tail}।`;
    const me = c.parent ? 'उसे' : 'मुझे';
    const cause: Record<string, string> = {
      ill: `${who} बीमार ${be}`,
      wedding: `${fam} परिवार में विवाह ${span.past ? 'था' : 'है'}`,
      urgent: `घर पर ज़रूरी काम ${span.past ? 'था' : 'है'}`,
      travel: `${me} परिवार के साथ शहर से बाहर जाना ${span.past ? 'था' : 'है'}`,
      death: `${fam} परिवार में मृत्यु हो गई है`,
    };
    return cause[r] ? [`${cause[r]}, इसलिए ${who} ${miss}`] : [`${who} ${miss} इसका कारण यह है: ${stop(own, true)}`];
  }
  const miss = `${p.sub} ${span.past ? 'could not' : 'will not be able to'} come to ${place} ${span.text}.`;
  const fam = c.parent ? 'our' : 'my';
  const cause: Record<string, string> = {
    ill: `${cap(p.sub)} ${span.past ? p.was : p.am} ill`,
    wedding: `There ${span.past ? 'was' : 'is'} a wedding in ${fam} family`,
    urgent: `There ${span.past ? 'was' : 'is'} urgent work at home`,
    travel: `${cap(p.sub)} ${span.past ? 'had' : p.have} to go out of town with ${p.my} family`,
    death: `There has been a death in ${fam} family`,
  };
  return cause[r] ? [`${cause[r]}, so ${miss}`] : [`${cap(miss)} The reason is this: ${stop(own, false)}`];
}
const REASONS = [
  { value: 'ill', label: 'Illness' }, { value: 'wedding', label: 'Wedding in the family' }, { value: 'urgent', label: 'Urgent work at home' },
  { value: 'travel', label: 'Going out of town' }, { value: 'death', label: 'Death in the family' }, { value: 'other', label: 'Other, in my own words' },
];
const own = (key: string, label = 'In your own words', placeholder = '') =>
  ({ key: key + 'Text', label, type: 'text', width: 'full', placeholder, showIf: (v: A) => v[key] === 'other' }) as OptionSpec;
const dates: OptionSpec[] = [
  { key: 'from', label: 'First day', type: 'date' },
  { key: 'to', label: 'Last day', type: 'date', hint: 'Leave empty for one day.' },
];
const formalPlease = 'अतः आपसे निवेदन है कि';

/** Purpose of a certificate. */
const PURPOSE: Record<string, [string, string]> = {
  admission: ['दूसरे संस्थान में प्रवेश', 'admission to another institution'],
  job: ['नौकरी के आवेदन', 'a job application'],
  scholarship: ['छात्रवृत्ति के आवेदन', 'a scholarship application'],
  bank: ['बैंक खाता खोलने', 'opening a bank account'],
  pass: ['बस या रेल पास बनवाने', 'a bus or train pass'],
  passport: ['पासपोर्ट के आवेदन', 'a passport application'],
};
const purpose = (keys: string[]): OptionSpec[] => [
  { key: 'use', label: 'What do you need it for?', type: 'select', options: [
    ...keys.map((k) => ({ value: k, label: { admission: 'Admission somewhere else', job: 'A job', scholarship: 'Scholarship', bank: 'Bank account', pass: 'Bus or train pass', passport: 'Passport' }[k]! })),
    { value: 'other', label: 'Something else' },
  ], default: keys[0] },
  own('use', 'What for, in the language of the letter'),
];
const useOf = (c: Ctx) => (c.a.use === 'other' ? blank(c.a.useText) : (PURPOSE[c.a.use] ?? PURPOSE.admission)[c.hi ? 0 : 1]);
const EX: OptionSpec = { key: 'ex', label: 'Is this still your school or college?', type: 'segmented', options: [{ value: 'now', label: 'Yes' }, { value: 'was', label: 'No, earlier' }], default: 'now' };

const job = (c: Ctx) => (c.hi ? `मैं ${c.b('name')}, ${c.b('org')} में ${c.b('job')} के पद पर काम ${c.g('करता', 'करती')} हूँ${has(c.a.emp) ? ` (कर्मचारी संख्या ${c.a.emp.trim()})` : ''}।`
  : `I, ${c.b('name')}, work as ${c.b('job')} at ${c.b('org')}${has(c.a.emp) ? ` (employee no. ${c.a.emp.trim()})` : ''}.`);
const account = (c: Ctx) => {
  const t = c.a.acct === 'current' ? ['चालू', 'current'] : ['बचत', 'savings'];
  return c.hi ? `आपकी शाखा में मेरा ${t[0]} खाता है। खाता संख्या ${c.b('acc')} है और खाता ${c.b('name')} के नाम से है।` : `I have a ${t[1]} account in your branch. The account number is ${c.b('acc')} and it is in the name of ${c.b('name')}.`;
};

const SCHOOL = { fam: 'school' as Family, post: ['प्रधानाचार्य', 'The Principal'] as [string, string], org: 'School or college' };
const OFFICE = { fam: 'office' as Family, post: ['प्रबंधक', 'The Manager'] as [string, string], org: 'Company or office' };
const BANK = { fam: 'bank' as Family, post: ['शाखा प्रबंधक', 'The Branch Manager'] as [string, string], org: 'Bank and branch', orgHint: 'State Bank of India, Civil Lines branch' };

export const KINDS: Kind[] = [
  // ------------------------------------------------------------------ school or college
  {
    ...SCHOOL, id: 'school-leave', label: 'Leave',
    ask: [{ key: 'why', label: 'Reason', type: 'select', options: REASONS, default: 'ill' }, own('why'), ...dates],
    write: (c) => {
      const { hi, p, span } = c;
      const what = c.parent ? 'उसे' : 'मुझे';
      return {
        subject: hi ? 'अवकाश के लिए प्रार्थना पत्र' : 'Application for leave',
        paras: [
          `${pupil(c)} ${away(c, c.inst)[0]}`,
          hi ? `${formalPlease} ${what} ${span.one ? 'इस दिन' : 'इन दिनों'} का अवकाश देने की कृपा करें।` : `Please grant ${p.me} leave for ${span.one ? 'this day' : 'these days'}.`,
        ],
      };
    },
  },
  {
    ...SCHOOL, id: 'fee', label: 'Fee concession',
    ask: [
      { key: 'feeask', label: 'What do you ask for?', type: 'select', options: [{ value: 'less', label: 'Lower fee' }, { value: 'time', label: 'More time to pay' }, { value: 'parts', label: 'Pay in instalments' }], default: 'less' },
      { key: 'till', label: 'Can pay by', type: 'date', showIf: (v) => v.feeask === 'time' },
      { key: 'why', label: 'Reason', type: 'select', options: [{ value: 'income', label: 'Low income' }, { value: 'job', label: 'Loss of work' }, { value: 'health', label: 'Serious illness of the earning member' }, { value: 'gone', label: 'Death of the earning member' }, { value: 'more', label: 'More than one child studies' }, { value: 'other', label: 'Other, in my own words' }], default: 'income' },
      own('why'),
      { key: 'income', label: 'Yearly family income in rupees (optional)', type: 'number', min: 0 },
    ],
    encl: 'Income certificate',
    write: (c) => {
      const { a, hi, p } = c;
      const why = a.why === 'other' ? sentence(blank(a.whyText), hi) : (hi
        ? { income: 'हमारे परिवार की आमदनी कम है।', job: 'हमारे परिवार के कमाने वाले सदस्य का काम छूट गया है।', health: 'हमारे परिवार के कमाने वाले सदस्य गंभीर रूप से बीमार हैं।', gone: 'हमारे परिवार के कमाने वाले सदस्य का निधन हो गया है।', more: 'हमारे परिवार के एक से अधिक बच्चे पढ़ रहे हैं।' }
        : { income: 'The income of our family is low.', job: 'The earning member of our family has lost his or her work.', health: 'The earning member of our family is seriously ill.', gone: 'The earning member of our family has passed away.', more: 'More than one child of our family is studying.' } as Record<string, string>)[a.why as 'income'];
      const inc = Number(a.income) > 0 ? (hi ? ` परिवार की सालाना आमदनी ${rupees(a.income, 'hi', false)} है।` : ` Our yearly family income is ${rupees(a.income, 'en', false)}.`) : '';
      const ask = hi
        ? { less: `${c.parent ? 'उसकी' : 'मेरी'} फ़ीस में छूट देने की कृपा करें।`, time: `फ़ीस जमा करने के लिए ${c.d('till')} तक का समय देने की कृपा करें।`, parts: 'फ़ीस किस्तों में जमा करने की अनुमति देने की कृपा करें।' }
        : { less: `Please reduce ${p.my} fee.`, time: `Please give us time until ${c.d('till')} to pay the fee.`, parts: 'Please allow us to pay the fee in instalments.' };
      const sub = hi
        ? { less: 'फ़ीस में छूट के लिए प्रार्थना पत्र', time: 'फ़ीस जमा करने के लिए समय माँगने हेतु प्रार्थना पत्र', parts: 'फ़ीस किस्तों में जमा करने की अनुमति हेतु प्रार्थना पत्र' }
        : { less: 'Request for fee concession', time: 'Request for more time to pay the fee', parts: 'Request to pay the fee in instalments' };
      const k = a.feeask as 'less';
      return {
        subject: sub[k],
        paras: [pupil(c), hi ? `${why}${inc} इस कारण ${k === 'less' ? 'पूरी फ़ीस देना' : 'अभी पूरी फ़ीस एक साथ देना'} हमारे लिए कठिन है।` : `${why}${inc} It is hard for us to pay the full fee${k === 'less' ? '' : ' at once'}.`, hi ? `${formalPlease} ${ask[k]}` : ask[k]],
      };
    },
  },
  {
    ...SCHOOL, id: 'tc', label: 'Transfer certificate (TC)',
    ask: [
      { key: 'why', label: 'Reason', type: 'select', options: [{ value: 'move', label: 'Family is moving' }, { value: 'join', label: 'Admission somewhere else' }, { value: 'done', label: 'Studies here are complete' }, { value: 'other', label: 'Other, in my own words' }], default: 'move' },
      own('why'),
      { key: 'newplace', label: 'New place', type: 'text', placeholder: 'Lucknow', showIf: (v) => v.why === 'move' },
    ],
    write: (c) => {
      const { a, hi, p } = c;
      const why = a.why === 'other' ? `${hi ? 'कारण' : 'The reason is this'}: ${stop(blank(a.whyText), hi)}` : (hi
        ? { move: `हमारा परिवार अब ${c.b('newplace')} जा रहा है, इसलिए ${c.parent ? 'उसे' : 'मुझे'} वहाँ प्रवेश लेना है।`, join: `${c.parent ? 'उसे' : 'मुझे'} दूसरे संस्थान में प्रवेश लेना है।`, done: `${c.parent ? 'उसने' : 'मैंने'} यहाँ की पढ़ाई पूरी कर ली है।` }
        : { move: `Our family is moving to ${c.b('newplace')}, so ${p.sub} ${p.have} to take admission there.`, join: `${cap(p.sub)} ${p.have} to take admission in another institution.`, done: `${cap(p.sub)} ${p.have} completed ${p.my} studies here.` } as Record<string, string>)[a.why as 'move'];
      return {
        subject: hi ? 'स्थानांतरण प्रमाण पत्र (TC) के लिए प्रार्थना पत्र' : 'Request for transfer certificate (TC)',
        paras: [`${pupil(c)} ${why}`, hi ? `${formalPlease} ${c.parent ? 'उसका' : 'मेरा'} स्थानांतरण प्रमाण पत्र देने की कृपा करें। अगर कोई फ़ीस बाकी हो, तो कृपया बता दें।` : `Please issue ${p.my} transfer certificate. If any fee is due, please let ${c.parent ? 'us' : 'me'} know.`],
      };
    },
  },
  {
    ...SCHOOL, id: 'character', label: 'Character certificate', ask: [EX, ...purpose(['admission', 'job', 'scholarship', 'passport'])],
    write: (c) => ({
      subject: c.hi ? 'चरित्र प्रमाण पत्र के लिए प्रार्थना पत्र' : 'Request for character certificate',
      paras: c.hi
        ? [`${pupil(c, c.a.ex === 'was')} ${c.parent ? 'उसे' : 'मुझे'} ${useOf(c)} के लिए चरित्र प्रमाण पत्र की ज़रूरत है।`, `${formalPlease} ${c.parent ? 'उसका' : 'मेरा'} चरित्र प्रमाण पत्र देने की कृपा करें।`]
        : [`${pupil(c, c.a.ex === 'was')} ${cap(c.p.sub)} ${c.parent ? 'needs' : 'need'} a character certificate for ${useOf(c)}.`, `Please issue ${c.p.my} character certificate.`],
    }),
  },
  {
    ...SCHOOL, id: 'marksheet', label: 'Duplicate marksheet',
    ask: [
      EX,
      { key: 'exam', label: 'Examination', type: 'text', placeholder: 'Class 12 annual examination' },
      { key: 'year', label: 'Year', type: 'text', placeholder: '2025' },
      { key: 'eroll', label: 'Roll number in that examination', type: 'text' },
      { key: 'why', label: 'What happened to it?', type: 'segmented', options: [{ value: 'lost', label: 'Lost' }, { value: 'torn', label: 'Damaged' }], default: 'lost' },
      { key: 'gd', label: 'Police report number (if you have one)', type: 'text', showIf: (v) => v.why !== 'torn' },
    ],
    tip: 'Board marksheets are usually replaced by the board, not the school. Ask the school first, or change "To" to the board.',
    encl: 'Copy of the old marksheet',
    write: (c) => {
      const { a, hi, p } = c;
      const lost = a.why !== 'torn';
      return {
        subject: hi ? 'अंकतालिका (मार्कशीट) की दूसरी प्रति के लिए प्रार्थना पत्र' : 'Request for a duplicate marksheet',
        paras: hi
          ? [
              `${pupil(c, a.ex === 'was')} ${c.parent ? 'उसने' : 'मैंने'} वर्ष ${c.b('year', '______')} में ${c.b('exam')} दी थी। इस परीक्षा में ${c.parent ? 'उसका' : 'मेरा'} अनुक्रमांक ${c.b('eroll')} था।`,
              `${c.parent ? 'उसकी' : 'मेरी'} अंकतालिका ${lost ? 'खो गई है' : 'ख़राब हो गई है और पढ़ी नहीं जाती'}।${lost && has(a.gd) ? ` इसकी सूचना पुलिस को दी गई है (संख्या ${a.gd.trim()})।` : ''}`,
              `${formalPlease} ${c.parent ? 'उसे' : 'मुझे'} अंकतालिका की दूसरी प्रति देने की कृपा करें। इसके लिए जो फ़ॉर्म या शुल्क ज़रूरी हो, कृपया बता दें।`,
            ]
          : [
              `${pupil(c, a.ex === 'was')} ${cap(p.sub)} took the ${c.b('exam')} in ${c.b('year', '______')} with roll number ${c.b('eroll')}.`,
              `${cap(p.my)} marksheet ${lost ? 'is lost' : 'is damaged and cannot be read'}.${lost && has(a.gd) ? ` The loss has been reported to the police (no. ${a.gd.trim()}).` : ''}`,
              `Please issue a duplicate marksheet to ${p.me}. Please also tell ${c.parent ? 'us' : 'me'} which form and fee are needed.`,
            ],
      };
    },
  },
  {
    ...SCHOOL, id: 'subject', label: 'Subject change',
    ask: [{ key: 'old', label: 'Subject now', type: 'text', placeholder: 'Mathematics' }, { key: 'neu', label: 'Subject wanted', type: 'text', placeholder: 'Biology' }, { key: 'note', label: 'Reason (optional)', type: 'text', width: 'full' }],
    write: (c) => ({
      subject: c.hi ? 'विषय बदलने के लिए प्रार्थना पत्र' : 'Request to change a subject',
      paras: c.hi
        ? [`${pupil(c)} ${c.parent ? 'उसका' : 'मेरा'} वर्तमान विषय ${c.b('old')} है और ${c.parent ? 'वह' : 'मैं'} इसकी जगह ${c.b('neu')} पढ़ना ${c.s('चाहता', 'चाहती')} ${c.parent ? 'है' : 'हूँ'}।${has(c.a.note) ? ` कारण: ${stop(c.a.note, true)}` : ''}`, `${formalPlease} ${c.parent ? 'उसे' : 'मुझे'} विषय बदलने की अनुमति देने की कृपा करें।`]
        : [`${pupil(c)} ${cap(c.p.my)} present subject is ${c.b('old')} and ${c.p.sub} ${c.parent ? 'wants' : 'want'} to study ${c.b('neu')} instead.${has(c.a.note) ? ` The reason is this: ${stop(c.a.note, false)}` : ''}`, `Please allow ${c.p.me} to change the subject.`],
    }),
  },
  {
    ...SCHOOL, id: 'bonafide', label: 'Bonafide certificate', ask: purpose(['scholarship', 'bank', 'pass', 'passport']),
    write: (c) => ({
      subject: c.hi ? 'बोनाफ़ाइड प्रमाण पत्र के लिए प्रार्थना पत्र' : 'Request for bonafide certificate',
      paras: c.hi
        ? [`${pupil(c)} ${c.parent ? 'उसे' : 'मुझे'} ${useOf(c)} के लिए यह प्रमाण पत्र चाहिए कि ${c.parent ? 'वह' : 'मैं'} इस ${c.inst} ${c.s('का छात्र', 'की छात्रा')} ${c.parent ? 'है' : 'हूँ'}।`, `${formalPlease} ${c.parent ? 'उसका' : 'मेरा'} बोनाफ़ाइड प्रमाण पत्र देने की कृपा करें।`]
        : [`${pupil(c)} ${cap(c.p.sub)} ${c.parent ? 'needs' : 'need'} a certificate that ${c.p.sub} ${c.p.am} a student of this ${c.inst}, for ${useOf(c)}.`, `Please issue ${c.p.my} bonafide certificate.`],
    }),
  },
  // ------------------------------------------------------------------ office
  {
    ...OFFICE, id: 'office-leave', label: 'Leave from work',
    ask: [{ key: 'why', label: 'Reason', type: 'select', options: REASONS, default: 'ill' }, own('why'), ...dates, { key: 'cover', label: 'Who can be asked about your work meanwhile? (optional)', type: 'text', width: 'full' }],
    write: (c) => ({
      subject: c.hi ? 'अवकाश के लिए आवेदन' : 'Application for leave',
      paras: [
        `${job(c)} ${away(c, c.hi ? 'काम पर' : 'work')[0]}`,
        c.hi ? `${formalPlease} मुझे ${c.span.one ? 'इस दिन' : 'इन दिनों'} का अवकाश देने की कृपा करें।${has(c.a.cover) ? ` इस दौरान मेरे काम के बारे में ${c.a.cover.trim()} से पूछा जा सकता है।` : ''}`
          : `Please grant me leave for ${c.span.one ? 'this day' : 'these days'}.${has(c.a.cover) ? ` Meanwhile, ${c.a.cover.trim()} can be asked about my work.` : ''}`,
      ],
    }),
  },
  {
    ...OFFICE, id: 'half-day', label: 'Half-day leave',
    ask: [
      { key: 'on', label: 'Day', type: 'date' },
      { key: 'half', label: 'Which half?', type: 'segmented', options: [{ value: 'first', label: 'First half' }, { value: 'second', label: 'Second half' }], default: 'second' },
      { key: 'why', label: 'Reason', type: 'select', options: [{ value: 'doctor', label: 'Visit to a doctor' }, { value: 'bank', label: 'Bank or government office' }, { value: 'home', label: 'Work at home' }, { value: 'other', label: 'Other, in my own words' }], default: 'doctor' },
      own('why'),
    ],
    write: (c) => {
      const { a, hi } = c;
      const why = a.why === 'other' ? `${hi ? 'कारण' : 'The reason is this'}: ${stop(blank(a.whyText), hi)}` : (hi
        ? { doctor: 'मुझे डॉक्टर के पास जाना है।', bank: 'मुझे बैंक या सरकारी दफ़्तर का काम है।', home: 'मुझे घर का ज़रूरी काम है।' }
        : { doctor: 'I have to see a doctor.', bank: 'I have work at a bank or government office.', home: 'I have urgent work at home.' } as Record<string, string>)[a.why as 'bank'];
      return {
        subject: hi ? 'आधे दिन के अवकाश के लिए आवेदन' : 'Application for half-day leave',
        paras: hi
          ? [`${job(c)} ${why}`, `${formalPlease} मुझे ${c.d('on')} को दिन के ${a.half === 'first' ? 'पहले' : 'दूसरे'} हिस्से में आधे दिन का अवकाश देने की कृपा करें।`]
          : [`${job(c)} ${why}`, `Please grant me half-day leave in the ${a.half === 'first' ? 'first' : 'second'} half of ${c.d('on')}.`],
      };
    },
  },
  {
    ...OFFICE, id: 'resign', label: 'Resignation',
    ask: [{ key: 'last', label: 'Last working day', type: 'date', hint: 'Check the notice period in your appointment letter.' }, { key: 'note', label: 'Reason (optional)', type: 'text', width: 'full' }],
    write: (c) => ({
      subject: c.hi ? `${c.b('job')} के पद से इस्तीफ़ा` : `Resignation from the post of ${c.b('job')}`,
      paras: c.hi
        ? [`${job(c)} मैं इस पद से इस्तीफ़ा दे ${c.g('रहा', 'रही')} हूँ। मेरा अंतिम कार्य दिवस ${c.d('last')} होगा।${has(c.a.note) ? ` कारण: ${stop(c.a.note, true)}` : ''}`, 'कृपया मेरा इस्तीफ़ा स्वीकार करें और बता दें कि मुझे अपना काम किसे सौंपना है।', 'मेरा अंतिम हिसाब, अनुभव प्रमाण पत्र और कार्यमुक्ति पत्र (रिलीविंग लेटर) देने की कृपा करें।']
        : [`${job(c)} I am resigning from this post. My last working day will be ${c.d('last')}.${has(c.a.note) ? ` The reason is this: ${stop(c.a.note, false)}` : ''}`, 'Please accept my resignation and tell me to whom I should hand over my work.', 'Please also arrange my final settlement, experience certificate and relieving letter.'],
    }),
  },
  {
    ...OFFICE, id: 'advance', label: 'Advance salary',
    ask: [
      { key: 'amount', label: 'Amount in rupees', type: 'number', min: 1 },
      { key: 'parts', label: 'Deduct in how many months?', type: 'number', min: 1, max: 36, step: 1, default: 1 },
      { key: 'why', label: 'Reason', type: 'select', options: [{ value: 'health', label: 'Medical treatment' }, { value: 'fees', label: 'School or college fees' }, { value: 'wedding', label: 'Wedding in the family' }, { value: 'house', label: 'House repair or rent' }, { value: 'other', label: 'Other, in my own words' }], default: 'health' },
      own('why', 'What for, in the language of the letter'),
    ],
    write: (c) => {
      const { a, hi } = c;
      const why = a.why === 'other' ? blank(a.whyText) : (hi ? { health: 'इलाज', fees: 'स्कूल या कॉलेज की फ़ीस', wedding: 'परिवार में विवाह', house: 'घर की मरम्मत या किराए' } : { health: 'medical treatment', fees: 'school or college fees', wedding: 'a wedding in my family', house: 'house repair or rent' } as Record<string, string>)[a.why as 'fees'];
      const n = Math.round(Number(a.parts));
      return {
        subject: hi ? 'अग्रिम वेतन के लिए आवेदन' : 'Request for advance salary',
        paras: hi
          ? [`${job(c)} मुझे ${why} के लिए ${rupees(a.amount, 'hi')} की ज़रूरत है।`, `${formalPlease} मुझे यह राशि अग्रिम वेतन के रूप में देने की कृपा करें। यह राशि मेरे ${n > 1 ? `वेतन से ${n} मासिक किस्तों में` : 'अगले वेतन से'} काटी जा सकती है।`]
          : [`${job(c)} I need ${rupees(a.amount, 'en')} for ${why}.`, `Please give me this amount as an advance on my salary. It can be deducted from my ${n > 1 ? `salary in ${n} monthly instalments` : 'next salary'}.`],
      };
    },
  },
  {
    ...OFFICE, id: 'experience', label: 'Experience certificate',
    ask: [{ key: 'from', label: 'Joined on', type: 'date' }, { key: 'to', label: 'Left on', type: 'date', hint: 'Leave empty if you still work there.' }],
    write: (c) => ({
      subject: c.hi ? 'अनुभव प्रमाण पत्र के लिए आवेदन' : 'Request for experience certificate',
      paras: c.hi
        ? [has(c.a.to) ? `मैंने ${c.d('from')} से ${c.d('to')} तक ${c.b('org')} में ${c.b('job')} के पद पर काम किया है${has(c.a.emp) ? ` (कर्मचारी संख्या ${c.a.emp.trim()})` : ''}।` : `मैं ${c.d('from')} से ${c.b('org')} में ${c.b('job')} के पद पर काम कर ${c.g('रहा', 'रही')} हूँ${has(c.a.emp) ? ` (कर्मचारी संख्या ${c.a.emp.trim()})` : ''}।`, `${formalPlease} मुझे अनुभव प्रमाण पत्र देने की कृपा करें, जिसमें मेरा पद और काम की अवधि लिखी हो।`]
        : [has(c.a.to) ? `I worked as ${c.b('job')} at ${c.b('org')} from ${c.d('from')} to ${c.d('to')}${has(c.a.emp) ? ` (employee no. ${c.a.emp.trim()})` : ''}.` : `I have been working as ${c.b('job')} at ${c.b('org')} since ${c.d('from')}${has(c.a.emp) ? ` (employee no. ${c.a.emp.trim()})` : ''}.`, 'Please issue an experience certificate that states my post and the period of my work.'],
    }),
  },
  // ------------------------------------------------------------------ bank
  {
    ...BANK, id: 'bank-transfer', label: 'Move account to another branch',
    ask: [
      { key: 'branch', label: 'New branch', type: 'text', placeholder: 'Gomti Nagar, Lucknow' }, { key: 'ifsc', label: 'IFSC of the new branch (optional)', type: 'text', mono: true },
      { key: 'why', label: 'Reason', type: 'select', options: [{ value: 'home', label: 'Moved home' }, { value: 'job', label: 'Job transfer' }, { value: 'near', label: 'New branch is nearer' }, { value: 'other', label: 'Other, in my own words' }], default: 'home' },
      own('why'),
    ],
    encl: 'Passbook copy, proof of new address',
    write: (c) => {
      const { a, hi } = c;
      const why = a.why === 'other' ? sentence(blank(a.whyText), hi) : (hi ? { home: 'मैंने अपना घर बदल लिया है।', job: 'नौकरी में मेरा तबादला हो गया है।', near: 'नई शाखा मेरे घर से पास है।' } : { home: 'I have moved to a new home.', job: 'I have been transferred in my job.', near: 'The new branch is nearer to my home.' } as Record<string, string>)[a.why as 'job'];
      const br = `${c.b('branch')}${has(a.ifsc) ? ` (IFSC: ${a.ifsc.trim().toUpperCase()})` : ''}`;
      return {
        subject: hi ? 'खाता दूसरी शाखा में भेजने के लिए आवेदन' : 'Request to transfer my account to another branch',
        paras: hi ? [`${account(c)} ${why}`, `${formalPlease} मेरा खाता इस शाखा में भेजने की कृपा करें: ${br}।`] : [`${account(c)} ${why}`, `Please transfer my account to this branch: ${br}.`],
      };
    },
  },
  {
    ...BANK, id: 'bank-change', label: 'Address or mobile number change',
    ask: [
      { key: 'what', label: 'What changes?', type: 'segmented', options: [{ value: 'mobile', label: 'Mobile number' }, { value: 'address', label: 'Address' }], default: 'mobile' },
      { key: 'old', label: 'Old one', type: 'text' }, { key: 'neu', label: 'New one', type: 'text', width: 'lg' },
    ],
    encl: 'Aadhaar copy, passbook copy',
    write: (c) => {
      const m = c.a.what !== 'address';
      return {
        subject: c.hi ? (m ? 'खाते में मोबाइल नंबर बदलने के लिए आवेदन' : 'खाते में पता बदलने के लिए आवेदन') : m ? 'Request to change my mobile number' : 'Request to change my address',
        paras: c.hi
          ? [`${account(c)} ${m ? 'मेरा मोबाइल नंबर' : 'मेरा पता'} बदल गया है।`, `पुराना ${m ? 'नंबर' : 'पता'}: ${c.b('old')}\nनया ${m ? 'नंबर' : 'पता'}: ${c.b('neu')}`, `${formalPlease} मेरे खाते में नया ${m ? 'मोबाइल नंबर' : 'पता'} दर्ज करने की कृपा करें।`]
          : [`${account(c)} My ${m ? 'mobile number' : 'address'} has changed.`, `Old ${m ? 'number' : 'address'}: ${c.b('old')}\nNew ${m ? 'number' : 'address'}: ${c.b('neu')}`, `Please enter the new ${m ? 'mobile number' : 'address'} in my account.`],
      };
    },
  },
  {
    ...BANK, id: 'bank-lost', label: 'Lost ATM card, passbook or cheque book',
    ask: [
      { key: 'what', label: 'What is lost?', type: 'segmented', options: [{ value: 'atm', label: 'ATM card' }, { value: 'passbook', label: 'Passbook' }, { value: 'cheque', label: 'Cheque book' }], default: 'atm' },
      { key: 'on', label: 'Lost on', type: 'date' },
      { key: 'last4', label: 'Last 4 digits of the card (optional)', type: 'text', showIf: (v) => v.what === 'atm', hint: 'Never write the full card number, PIN or CVV.' },
      { key: 'leaf', label: 'Cheque numbers (optional)', type: 'text', placeholder: '001251 to 001275', showIf: (v) => v.what === 'cheque' },
    ],
    tip: 'Block a lost card or cheque at once through the bank\'s helpline or app. A letter is slower.',
    write: (c) => {
      const { a, hi } = c;
      const l4 = String(a.last4 ?? '').replace(/\D/g, '').slice(-4);
      const thing = { atm: ['ATM कार्ड', 'ATM card'], passbook: ['पासबुक', 'passbook'], cheque: ['चेक बुक', 'cheque book'] }[(a.what as 'atm') || 'atm'];
      const more = a.what === 'atm' && l4 ? (hi ? ` कार्ड के अंतिम 4 अंक ${l4} हैं।` : ` The last 4 digits of the card are ${l4}.`) : a.what === 'cheque' && has(a.leaf) ? (hi ? ` चेक नंबर: ${a.leaf.trim()}।` : ` Cheque numbers: ${a.leaf.trim()}.`) : '';
      const male = a.what === 'atm';
      const ask = hi
        ? { atm: 'इस कार्ड को तुरंत बंद करके मुझे नया ATM कार्ड देने की कृपा करें।', passbook: 'मुझे दूसरी पासबुक देने की कृपा करें।', cheque: 'इन चेकों का भुगतान रोकने और मुझे नई चेक बुक देने की कृपा करें।' }
        : { atm: 'Please block this card at once and issue a new ATM card to me.', passbook: 'Please issue a duplicate passbook to me.', cheque: 'Please stop payment on these cheques and issue a new cheque book to me.' };
      return {
        subject: hi ? `${thing[0]} खो जाने की सूचना और ${male ? 'नया कार्ड' : a.what === 'cheque' ? 'नई चेक बुक' : 'दूसरी पासबुक'} देने के लिए आवेदन` : `Lost ${thing[1]} and request for a ${a.what === 'passbook' ? 'duplicate' : 'new one'}`,
        paras: [account(c), hi ? `${male ? 'मेरा' : 'मेरी'} ${thing[0]} ${c.d('on')} को खो ${male ? 'गया' : 'गई'} है।${more}` : `My ${thing[1]} was lost on ${c.d('on')}.${more}`, hi ? `${formalPlease} ${ask[a.what as 'atm']}` : ask[a.what as 'atm']],
      };
    },
  },
  {
    ...BANK, id: 'bank-close', label: 'Close the account',
    ask: [
      { key: 'pay', label: 'What should happen to the balance?', type: 'segmented', options: [{ value: 'account', label: 'Send to another account' }, { value: 'cash', label: 'Pay me at the branch' }], default: 'account' },
      { key: 'acc2', label: 'Other account number', type: 'text', showIf: (v) => v.pay !== 'cash' }, { key: 'ifsc', label: 'IFSC', type: 'text', mono: true, showIf: (v) => v.pay !== 'cash' }, { key: 'bank2', label: 'Bank of that account', type: 'text', showIf: (v) => v.pay !== 'cash' },
      { key: 'note', label: 'Reason (optional)', type: 'text', width: 'full' },
    ],
    encl: 'Passbook, cheque book, ATM card',
    write: (c) => {
      const { a, hi } = c;
      const note = has(a.note) ? (hi ? ` कारण: ${stop(a.note, true)}` : ` The reason is this: ${stop(a.note, false)}`) : '';
      const pay = a.pay === 'cash' ? (hi ? 'खाते में बची राशि मुझे शाखा में देने की कृपा करें।' : 'Please pay the balance to me at the branch.')
        : hi ? `खाते में बची राशि इस खाते में भेजने की कृपा करें: खाता संख्या ${c.b('acc2')}, IFSC ${c.b('ifsc')}, ${c.b('bank2')}।` : `Please send the balance to this account: account number ${c.b('acc2')}, IFSC ${c.b('ifsc')}, ${c.b('bank2')}.`;
      return {
        subject: hi ? 'बैंक खाता बंद करने के लिए आवेदन' : 'Request to close my bank account',
        paras: hi ? [`${account(c)} मैं यह खाता बंद कराना ${c.g('चाहता', 'चाहती')} हूँ।${note}`, pay, 'खाता बंद होने की लिखित पुष्टि भी देने की कृपा करें।'] : [`${account(c)} I want to close this account.${note}`, pay, 'Please also confirm in writing that the account is closed.'],
      };
    },
  },
  {
    ...BANK, id: 'cheque-book', label: 'New cheque book',
    ask: [
      { key: 'leaves', label: 'Number of cheques', type: 'select', options: ['10', '20', '25', '50', '100'], default: '25' },
      { key: 'get', label: 'How do you want it?', type: 'segmented', options: [{ value: 'post', label: 'By post' }, { value: 'self', label: 'Collect at the branch' }], default: 'post' },
    ],
    write: (c) => ({
      subject: c.hi ? 'नई चेक बुक के लिए आवेदन' : 'Request for a new cheque book',
      paras: c.hi
        ? [account(c), `${formalPlease} मुझे ${c.a.leaves} चेक वाली नई चेक बुक देने की कृपा करें। ${c.a.get === 'self' ? `मैं इसे शाखा से ले ${c.g('लूँगा', 'लूँगी')}।` : 'इसे मेरे खाते में दर्ज पते पर भेज दें।'}`]
        : [account(c), `Please issue a new cheque book with ${c.a.leaves} cheques. ${c.a.get === 'self' ? 'I will collect it at the branch.' : 'Please send it to the address registered in my account.'}`],
    }),
  },
  {
    ...BANK, id: 'kyc', label: 'KYC update',
    ask: [{ key: 'docs', label: 'Documents you give', type: 'text', width: 'full', placeholder: 'Aadhaar copy, PAN copy, one photo' }, { key: 'held', label: 'The account is on hold because of KYC', type: 'checkbox' }],
    tip: 'Banks do not ask for KYC through links or phone calls. Give the papers at the branch.',
    write: (c) => ({
      subject: c.hi ? 'खाते का KYC अपडेट करने के लिए आवेदन' : 'Request to update the KYC of my account',
      paras: c.hi
        ? [`${account(c)}${c.a.held ? ' KYC पूरा न होने के कारण इस खाते में लेन-देन रुका हुआ है।' : ''}`, `KYC अपडेट करने के लिए मैं ये दस्तावेज़ दे ${c.g('रहा', 'रही')} हूँ: ${stop(c.b('docs'), true)}`, `${formalPlease} मेरे खाते का KYC अपडेट करने${c.a.held ? ' और खाता फिर से चालू करने' : ''} की कृपा करें।`]
        : [`${account(c)}${c.a.held ? ' Transactions are on hold because the KYC is not complete.' : ''}`, `I am giving these documents for the KYC update: ${stop(c.b('docs'), false)}`, `Please update the KYC of my account${c.a.held ? ' and allow transactions again' : ''}.`],
    }),
  },
  // ------------------------------------------------------------------ other offices
  {
    id: 'police-lost', fam: 'other', label: 'Lost item: information to the police', post: ['थाना प्रभारी', 'The Station House Officer'], org: 'Police station',
    ask: [
      { key: 'item', label: 'What is lost?', type: 'select', options: [{ value: 'phone', label: 'Mobile phone' }, { value: 'wallet', label: 'Wallet or purse' }, { value: 'papers', label: 'Documents' }, { value: 'keys', label: 'Keys' }, { value: 'bag', label: 'Bag' }, { value: 'other', label: 'Something else' }], default: 'phone' },
      own('item', 'What is it, in the language of the letter'),
      { key: 'on', label: 'Lost on', type: 'date' }, { key: 'time', label: 'About what time? (optional)', type: 'text', placeholder: '6:30 pm' },
      { key: 'where', label: 'Where?', type: 'text', width: 'lg', placeholder: 'Bus stand, Hazratganj' },
      { key: 'more', label: 'Details to recognise it', type: 'textarea', rows: 3, width: 'full', placeholder: 'Phone: make, colour, IMEI, number. Documents: which ones and their numbers.' },
    ],
    tip: 'This is for a lost item. If something was stolen, ask the police to register an FIR. Many states also take lost reports online.',
    write: (c) => {
      const { a, hi } = c;
      const when = `${c.d('on')}${hi ? ' को' : ''}${has(a.time) ? (hi ? ` लगभग ${a.time.trim()}` : ` at about ${a.time.trim()}`) : ''}`;
      const it: Record<string, [string, string]> = {
        phone: ['मेरा मोबाइल फ़ोन खो गया है।', 'I lost my mobile phone'], wallet: ['मेरा पर्स खो गया है।', 'I lost my wallet'], papers: ['मेरे दस्तावेज़ खो गए हैं।', 'I lost my documents'],
        keys: ['मेरी चाबियाँ खो गई हैं।', 'I lost my keys'], bag: ['मेरा बैग खो गया है।', 'I lost my bag'], other: [`मेरा यह सामान खो गया है: ${stop(blank(a.itemText), true)}`, `I lost this: ${blank(a.itemText).replace(/\.$/, '')}`],
      };
      const x = it[a.item] ?? it.phone;
      const so = a.item === 'phone' ? ['ताकि मैं सिम बंद कराकर दूसरी सिम ले सकूँ', 'so that I can block the SIM and get a new one'] : ['ताकि ज़रूरत पड़ने पर मैं इसे दिखा सकूँ', 'so that I can show it where needed'];
      return {
        subject: hi ? 'सामान खो जाने की सूचना' : 'Information about a lost item',
        paras: hi
          ? [`मैं ${c.b('name')}, ${c.b('addr')} में ${c.g('रहता', 'रहती')} हूँ। ${when} ${c.b('where')} के पास ${x[0]}`, `विवरण: ${stop(c.b('more'), true)}`, `${formalPlease} यह सूचना दर्ज करें और मुझे इसकी एक प्रति देने की कृपा करें, ${so[0]}।`]
          : [`I, ${c.b('name')}, live at ${c.b('addr')}. ${a.item === 'other' ? `On ${when}, near ${c.b('where')}, ${x[1]}` : `${x[1]} on ${when} near ${c.b('where')}`}.`, `Details: ${stop(c.b('more'), false)}`, `Please record this information and give me a copy, ${so[1]}.`],
      };
    },
  },
  {
    id: 'electricity', fam: 'other', label: 'Electricity meter or bill problem', post: ['उपखंड अधिकारी (बिजली विभाग)', 'The Sub-Divisional Officer (Electricity)'], org: 'Electricity office',
    ask: [
      { key: 'cons', label: 'Consumer number', type: 'text' },
      { key: 'what', label: 'Problem', type: 'select', options: [{ value: 'high', label: 'Bill is too high' }, { value: 'fast', label: 'Meter runs fast' }, { value: 'dead', label: 'Meter has stopped' }, { value: 'burnt', label: 'Meter is burnt or damaged' }, { value: 'supply', label: 'No supply or low voltage' }], default: 'high' },
      { key: 'month', label: 'Month of the bill', type: 'text', placeholder: 'November 2026', showIf: (v) => v.what === 'high' },
      { key: 'amount', label: 'Amount of the bill in rupees', type: 'number', min: 1, showIf: (v) => v.what === 'high' },
      { key: 'usual', label: 'Usual bill in rupees (optional)', type: 'number', min: 1, showIf: (v) => v.what === 'high' },
      { key: 'on', label: 'Since when?', type: 'date', showIf: (v) => v.what !== 'high' },
    ],
    encl: 'Copy of the latest bill',
    write: (c) => {
      const { a, hi } = c;
      const bill = Number(a.amount) > 0 ? rupees(a.amount, hi ? 'hi' : 'en', false) : rupees(0, hi ? 'hi' : 'en');
      const usual = Number(a.usual) > 0 ? rupees(a.usual, hi ? 'hi' : 'en', false) : '';
      const T: Record<string, [string, string, string, string, string, string]> = {
        high: ['बिजली का बिल ज़्यादा आने की शिकायत', `मेरा ${c.b('month')} का बिल ${bill} आया है, जो मुझे बहुत ज़्यादा लगता है।${usual ? ` मेरा बिल आमतौर पर लगभग ${usual} आता है।` : ''}`, 'मीटर और बिल की जाँच कराएँ और बिल ग़लत हो तो उसे ठीक करने की कृपा करें।',
          'Complaint about a high electricity bill', `My bill for ${c.b('month')} is ${bill}, which seems much too high.${usual ? ` My bill is usually about ${usual}.` : ''}`, 'Please have the meter and the bill checked, and correct the bill if it is wrong.'],
        fast: ['बिजली का मीटर तेज़ चलने की शिकायत', `मुझे लगता है कि मेरा मीटर ${c.d('on')} से तेज़ चल रहा है।`, 'मीटर की जाँच कराने और ख़राब होने पर उसे बदलने की कृपा करें।', 'Complaint about a fast electricity meter', `I think my meter has been running fast since ${c.d('on')}.`, 'Please have the meter tested and replace it if it is faulty.'],
        dead: ['बिजली का मीटर बंद होने की सूचना', `मेरा मीटर ${c.d('on')} से बंद है।`, 'मीटर की जाँच कराने और उसे ठीक करने या बदलने की कृपा करें।', 'Information about a stopped electricity meter', `My meter has not been working since ${c.d('on')}.`, 'Please have the meter checked and repair or replace it.'],
        burnt: ['बिजली का मीटर जलने या ख़राब होने की सूचना', `मेरा मीटर ${c.d('on')} को जल गया या ख़राब हो गया है।`, 'जल्द से जल्द मीटर बदलवाने की कृपा करें।', 'Information about a burnt or damaged electricity meter', `My meter was burnt or damaged on ${c.d('on')}.`, 'Please have the meter replaced as soon as possible.'],
        supply: ['बिजली न आने या कम वोल्टेज की शिकायत', `मेरे यहाँ ${c.d('on')} से बिजली ठीक से नहीं आ रही है या वोल्टेज बहुत कम है।`, 'जाँच कराकर बिजली की सप्लाई ठीक कराने की कृपा करें।', 'Complaint about no supply or low voltage', `Since ${c.d('on')}, the supply at my address has failed often or the voltage has been very low.`, 'Please have this checked and restore a proper supply.'],
      };
      const t = T[a.what] ?? T.high;
      return hi
        ? { subject: t[0], paras: [`मेरे बिजली कनेक्शन की उपभोक्ता संख्या ${c.b('cons')} है। कनेक्शन का पता: ${stop(c.b('addr'), true)}`, t[1], `${formalPlease} ${t[2]}`] }
        : { subject: t[3], paras: [`The consumer number of my electricity connection is ${c.b('cons')}. Address of the connection: ${stop(c.b('addr'), false)}`, t[4], t[5]] };
    },
  },
  {
    id: 'municipality', fam: 'other', label: 'Water, road, street light or garbage complaint', post: ['नगर आयुक्त', 'The Municipal Commissioner'], org: 'Municipal office', orgHint: 'Nagar Nigam, Lucknow',
    ask: [
      { key: 'what', label: 'Problem', type: 'select', options: [{ value: 'nowater', label: 'No water supply' }, { value: 'dirty', label: 'Dirty water' }, { value: 'road', label: 'Broken road' }, { value: 'light', label: 'Street light not working' }, { value: 'garbage', label: 'Garbage not collected' }, { value: 'drain', label: 'Blocked drain or sewer' }], default: 'nowater' },
      { key: 'where', label: 'Exact place', type: 'text', width: 'lg', placeholder: 'Lane 4, Indira Nagar, ward 32' }, { key: 'on', label: 'Since when?', type: 'date' },
      { key: 'note', label: 'More about it (optional)', type: 'textarea', rows: 2, width: 'full' },
    ],
    encl: 'Photos of the place',
    write: (c) => {
      const T: Record<string, [string, string, string, string, string, string]> = {
        nowater: ['पानी न आने की शिकायत', 'पानी नहीं आ रहा है', 'पानी की सप्लाई ठीक कराने', 'Complaint about no water supply', 'there has been no proper water supply', 'restore the water supply'],
        dirty: ['गंदा पानी आने की शिकायत', 'नल में गंदा पानी आ रहा है', 'पाइपलाइन की जाँच कराने और साफ़ पानी दिलाने', 'Complaint about dirty water', 'dirty water has been coming from the taps', 'have the pipeline checked and provide clean water'],
        road: ['टूटी सड़क की शिकायत', 'सड़क टूटी हुई है और आने-जाने में परेशानी होती है', 'सड़क की मरम्मत कराने', 'Complaint about a broken road', 'the road has been broken and it is hard to use', 'have the road repaired'],
        light: ['स्ट्रीट लाइट बंद होने की शिकायत', 'स्ट्रीट लाइट बंद है और रात में अँधेरा रहता है', 'स्ट्रीट लाइट ठीक कराने', 'Complaint about a street light', 'the street light has not been working and it is dark at night', 'have the street light repaired'],
        garbage: ['कूड़ा न उठने की शिकायत', 'कूड़ा नहीं उठाया जा रहा है', 'कूड़ा उठवाने और नियमित सफ़ाई कराने', 'Complaint about garbage', 'garbage has not been collected', 'have the garbage removed and collected regularly'],
        drain: ['नाली या सीवर जाम होने की शिकायत', 'नाली या सीवर जाम है और गंदा पानी बाहर आ रहा है', 'नाली या सीवर की सफ़ाई कराने', 'Complaint about a blocked drain or sewer', 'the drain or sewer has been blocked and dirty water is coming out', 'have the drain or sewer cleaned'],
      };
      const t = T[c.a.what] ?? T.nowater;
      const note = has(c.a.note) ? ' ' + stop(c.a.note, c.hi) : '';
      return c.hi
        ? { subject: t[0], paras: [`मैं आपका ध्यान ${c.b('where')} की ओर दिलाना ${c.g('चाहता', 'चाहती')} हूँ। यहाँ ${c.d('on')} से ${t[1]}।${note}`, `${formalPlease} जल्द से जल्द ${t[2]} की कृपा करें।`] }
        : { subject: t[3], paras: [`I want to draw your attention to a problem at ${c.b('where')}. Since ${c.d('on')}, ${t[4]}.${note}`, `Please ${t[5]} as soon as possible.`] };
    },
  },
  {
    id: 'rti', fam: 'other', label: 'RTI application', post: ['लोक सूचना अधिकारी', 'The Public Information Officer'], org: 'Public office that has the information', orgHint: 'Office of the District Magistrate, Lucknow',
    ask: [
      { key: 'info', label: 'Information you want, one point per line', type: 'textarea', rows: 6, width: 'full', placeholder: 'Copy of the work order for the repair of Lane 4\nTotal amount spent on this work\nName of the contractor', hint: 'Ask for records, dates, amounts and copies. You do not have to give a reason.' },
      { key: 'period', label: 'For which period? (optional)', type: 'text', placeholder: 'April 2025 to March 2026' },
      { key: 'form', label: 'How do you want it?', type: 'select', options: [{ value: 'copy', label: 'Copies' }, { value: 'cert', label: 'Certified copies' }, { value: 'see', label: 'See the records in person' }, { value: 'mail', label: 'By email' }], default: 'copy' },
      { key: 'fee', label: 'Fee', type: 'select', options: [{ value: 'ipo', label: 'Indian postal order' }, { value: 'dd', label: 'Demand draft or banker\'s cheque' }, { value: 'stamp', label: 'Court fee stamp' }, { value: 'cash', label: 'Cash against a receipt' }, { value: 'bpl', label: 'No fee, I hold a BPL card' }], default: 'ipo' },
      { key: 'feeRs', label: 'Fee in rupees', type: 'number', min: 0, default: 10, showIf: (v) => v.fee !== 'bpl', hint: '10 rupees for central government offices. States set their own fee and ways to pay.' },
      { key: 'feeNo', label: 'Number of the order, draft or card (optional)', type: 'text', showIf: (v) => v.fee !== 'cash' && v.fee !== 'stamp' },
      { key: 'email', label: 'Your email (optional)', type: 'text' },
    ],
    tip: 'Central government offices also take RTI applications online at rtionline.gov.in. Many states have their own site.',
    write: (c) => {
      const { a, hi } = c;
      const list = String(a.info ?? '').split('\n').map((x) => x.trim().replace(/^(\d+[.)]|[-•])\s*/, '')).filter(Boolean);
      const points = (list.length ? list : [GAP + GAP + GAP, GAP + GAP + GAP, GAP + GAP + GAP]).map((x, i) => `${i + 1}. ${x}`).join('\n');
      const rs = Number(a.feeRs) >= 0 && Number.isFinite(Number(a.feeRs)) ? `${hi ? 'रु.' : 'Rs'} ${Number(a.feeRs)}` : rupees(0, hi ? 'hi' : 'en');
      const no = has(a.feeNo) ? a.feeNo.trim() : '';
      const fee = hi
        ? { ipo: `${rs} का शुल्क पोस्टल ऑर्डर से दिया जा रहा है${no ? ` (संख्या ${no})` : ''}।`, dd: `${rs} का शुल्क डिमांड ड्राफ़्ट या बैंकर्स चेक से दिया जा रहा है${no ? ` (संख्या ${no})` : ''}।`, stamp: `${rs} के शुल्क के लिए कोर्ट फ़ीस स्टांप लगाया गया है।`, cash: `${rs} का शुल्क नकद जमा किया जा रहा है। कृपया रसीद दें।`, bpl: `मैं गरीबी रेखा से नीचे (BPL) की श्रेणी में ${c.g('आता', 'आती')} हूँ${no ? ` (कार्ड संख्या ${no})` : ''}, इसलिए अधिनियम की धारा 7(5) के अनुसार मुझसे शुल्क नहीं लिया जाना है। BPL कार्ड की प्रति साथ लगी है।` }
        : { ipo: `The fee of ${rs} is paid by Indian postal order${no ? ` (no. ${no})` : ''}.`, dd: `The fee of ${rs} is paid by demand draft or banker's cheque${no ? ` (no. ${no})` : ''}.`, stamp: `A court fee stamp is attached for the fee of ${rs}.`, cash: `The fee of ${rs} is paid in cash. Please give me a receipt.`, bpl: `I am in the below poverty line (BPL) category${no ? ` (card no. ${no})` : ''}, so no fee is due from me under section 7(5) of the Act. A copy of my BPL card is attached.` };
      const mail = a.form === 'mail' ? blank(a.email) : '';
      const form = hi
        ? { copy: 'कृपया यह सूचना प्रतियों के रूप में नीचे दिए पते पर भेजें।', cert: 'कृपया यह सूचना प्रमाणित प्रतियों के रूप में नीचे दिए पते पर भेजें।', see: `मैं संबंधित रिकॉर्ड स्वयं देखना ${c.g('चाहता', 'चाहती')} हूँ। कृपया इसके लिए तारीख और समय बताएँ।`, mail: `कृपया यह सूचना ईमेल से भेजें: ${mail}` }
        : { copy: 'Please send this information as copies to the address below.', cert: 'Please send this information as certified copies to the address below.', see: 'I want to inspect the records in person. Please give me a date and time.', mail: `Please send this information by email: ${mail}` };
      const k = a.fee as 'ipo';
      const f = a.form as 'copy';
      return hi
        ? { subject: 'सूचना का अधिकार अधिनियम, 2005 की धारा 6(1) के अंतर्गत सूचना के लिए आवेदन', paras: [`मैं भारत ${c.g('का', 'की')} नागरिक हूँ। सूचना का अधिकार अधिनियम, 2005 के अंतर्गत कृपया मुझे नीचे लिखी सूचना दें${has(a.period) ? ` (अवधि: ${a.period.trim()})` : ''}:`, points, form[f], fee[k], 'अगर यह सूचना किसी दूसरे लोक प्राधिकरण के पास है, तो अधिनियम की धारा 6(3) के अनुसार यह आवेदन वहाँ भेजें और मुझे इसकी जानकारी दें।', 'अगर सूचना का कोई हिस्सा देने से मना किया जाए, तो कृपया धारा 7(8) के अनुसार कारण और प्रथम अपीलीय अधिकारी का नाम-पता बताएँ।'] }
        : { subject: 'Application for information under section 6(1) of the Right to Information Act, 2005', paras: [`I am a citizen of India. Under the Right to Information Act, 2005, please give me the following information${has(a.period) ? ` (period: ${a.period.trim()})` : ''}:`, points, form[f], fee[k], 'If this information is held by another public authority, please transfer this application to it under section 6(3) of the Act and inform me.', 'If any part of the information is refused, please give the reasons and the details of the first appellate authority, as section 7(8) requires.'] };
    },
  },
  {
    id: 'post', fam: 'other', label: 'Post office', post: ['पोस्टमास्टर', 'The Postmaster'], org: 'Post office',
    ask: [
      { key: 'what', label: 'Problem', type: 'segmented', options: [{ value: 'late', label: 'Article not received' }, { value: 'move', label: 'Send my post to a new address' }], default: 'late' },
      { key: 'track', label: 'Tracking number', type: 'text', mono: true, showIf: (v) => v.what !== 'move' }, { key: 'on', label: 'Booked on', type: 'date', showIf: (v) => v.what !== 'move' },
      { key: 'where', label: 'Booked at', type: 'text', showIf: (v) => v.what !== 'move' }, { key: 'neu', label: 'Addressed to (name and place)', type: 'text', width: 'full', showIf: (v) => v.what !== 'move' },
      { key: 'old', label: 'Old address', type: 'text', width: 'full', showIf: (v) => v.what === 'move' }, { key: 'new2', label: 'New address', type: 'text', width: 'full', showIf: (v) => v.what === 'move' }, { key: 'from', label: 'From which day?', type: 'date', showIf: (v) => v.what === 'move' },
    ],
    encl: 'Copy of the booking receipt',
    write: (c) => {
      const mv = c.a.what === 'move';
      return c.hi
        ? mv
          ? { subject: 'मेरी डाक नए पते पर भेजने के लिए आवेदन', paras: ['मेरा पता बदल गया है।', `पुराना पता: ${c.b('old')}\nनया पता: ${c.b('new2')}`, `${formalPlease} ${c.d('from')} से मेरे नाम की डाक नए पते पर भेजने की कृपा करें।`] }
          : { subject: 'डाक न मिलने की शिकायत', paras: [`${c.d('on')} को ${c.b('where')} से भेजी गई डाक अब तक नहीं मिली है।`, `ट्रैकिंग नंबर: ${c.b('track')}\nपाने वाले का नाम और पता: ${c.b('neu')}`, `${formalPlease} इस डाक का पता लगाकर मुझे बताएँ और इसे जल्द पहुँचाने की कृपा करें।`] }
        : mv
          ? { subject: 'Request to send my post to a new address', paras: ['My address has changed.', `Old address: ${c.b('old')}\nNew address: ${c.b('new2')}`, `Please send the post in my name to the new address from ${c.d('from')}.`] }
          : { subject: 'Complaint about an article not received', paras: [`An article booked at ${c.b('where')} on ${c.d('on')} has not been received so far.`, `Tracking number: ${c.b('track')}\nAddressed to: ${c.b('neu')}`, 'Please trace this article, tell me where it is, and have it delivered soon.'] };
    },
  },
  {
    id: 'landlord', fam: 'other', label: 'Letter to the landlord', post: ['', ''], org: 'Name of the landlord', orgHint: 'Shri R. K. Gupta',
    ask: [
      { key: 'what', label: 'About', type: 'select', options: [{ value: 'repair', label: 'Something needs repair' }, { value: 'leave', label: 'Moving out and deposit' }, { value: 'receipt', label: 'Rent receipts' }], default: 'repair' },
      { key: 'more', label: 'What needs repair?', type: 'textarea', rows: 2, width: 'full', placeholder: 'Water leaks from the bathroom ceiling', showIf: (v) => v.what === 'repair' },
      { key: 'on', label: 'Moving out on', type: 'date', showIf: (v) => v.what === 'leave' }, { key: 'amount', label: 'Deposit in rupees', type: 'number', min: 1, showIf: (v) => v.what === 'leave' },
      { key: 'period', label: 'For which months?', type: 'text', placeholder: 'April 2026 to March 2027', showIf: (v) => v.what === 'receipt' },
    ],
    write: (c) => {
      const { a, hi } = c;
      const greet = has(a.org) ? (hi ? `आदरणीय ${a.org.trim()} जी,` : `Dear ${a.org.trim()},`) : undefined;
      const home = hi ? `मैं ${c.b('addr')} में आपका किराएदार हूँ।` : `I am your tenant at ${c.b('addr')}.`;
      const T: Record<string, [string, string[], string, string[]]> = {
        repair: ['किराए के मकान में मरम्मत के लिए', [`${home} यहाँ यह समस्या है: ${stop(c.b('more'), true)}`, 'कृपया इसकी मरम्मत जल्द करा दें और बता दें कि मिस्त्री कब आएगा।'], 'Repair needed in the rented home', [`${home} There is this problem: ${stop(c.b('more'), false)}`, 'Please have it repaired soon and let me know when the worker will come.']],
        leave: ['मकान खाली करने की सूचना', [`${home} मैं ${c.d('on')} को यह मकान खाली कर ${c.g('दूँगा', 'दूँगी')}।`, `कृपया उस दिन मकान देख लें और मेरी जमा राशि ${rupees(a.amount, 'hi')} हमारे समझौते के अनुसार लौटा दें।`], 'Notice of moving out', [`${home} I will move out on ${c.d('on')}.`, `Please inspect the home on that day and return my deposit of ${rupees(a.amount, 'en')} as agreed between us.`]],
        receipt: ['किराए की रसीद के लिए', [`${home} मुझे ${c.b('period')} के किराए की रसीदों की ज़रूरत है।`, 'कृपया ये रसीदें अपने हस्ताक्षर के साथ दे दें।'], 'Request for rent receipts', [`${home} I need the rent receipts for ${c.b('period')}.`, 'Please give me these receipts with your signature.']],
      };
      const t = T[a.what] ?? T.repair;
      return { subject: t[hi ? 0 : 2], paras: t[hi ? 1 : 3] as string[], greet, plainTo: true };
    },
  },
];
export const KIND = Object.fromEntries(KINDS.map((k) => [k.id, k]));
export const FAMILY: Record<Family, string> = { school: 'School or college', office: 'Office', bank: 'Bank', other: 'Other offices' };

// ---------------------------------------------------------------------------
// The whole letter
// ---------------------------------------------------------------------------
export function letter(kind: Kind, a: A): Letter {
  const c = context(a);
  const { hi } = c;
  const w = kind.write(c);
  const one = (v: unknown) => String(v ?? '').split('\n').map((x) => x.trim()).filter(Boolean);
  const post = blank(a.post, hi ? (kind.fam === 'school' && a.head === 'f' ? 'प्रधानाचार्या' : kind.post[0]) : kind.post[1]);
  const lines = [...(w.plainTo ? [] : [post]), ...(one(a.org).length ? one(a.org) : [GAP + GAP]), ...one(a.place)];
  const to = (w.plainTo ? [] : [hi ? 'सेवा में' : 'To']).concat(lines).map((l, i, all) => (i === 0 && !hi && !w.plainTo ? l : l.replace(/,$/, '') + (i < all.length - 1 ? ',' : ''))).join('\n');
  const greet = w.greet ?? (hi ? { m: 'महोदय,', f: 'महोदया,' }[a.head as 'm'] ?? 'महोदय/महोदया,' : `${kind.fam === 'school' ? 'Respected' : 'Dear'} ${{ m: 'Sir', f: 'Madam' }[a.head as 'm'] ?? 'Sir/Madam'},`);
  const paras = [...w.paras];
  // The usual opening of a Hindi application. An RTI application and a private letter start plainly.
  if (hi && kind.id !== 'rti' && kind.id !== 'landlord') paras[0] = (kind.fam === 'school' ? 'सविनय निवेदन है कि ' : 'निवेदन है कि ') + paras[0];
  paras.push(hi ? 'धन्यवाद।' : 'Thank you.');
  const encl = String(a.encl ?? '').split(/\n|,/).map((x) => x.trim()).filter(Boolean);
  if (encl.length) paras.push(`${hi ? 'संलग्न' : 'Enclosed'}:\n${encl.map((x, i) => `${i + 1}. ${x}`).join('\n')}`);

  const close: string[] = [];
  const student = kind.fam === 'school' && !c.parent;
  close.push(hi ? (student ? c.g('आपका आज्ञाकारी शिष्य', 'आपकी आज्ञाकारिणी शिष्या') : c.g('भवदीय', 'भवदीया')) : (student ? 'Yours obediently,' : kind.id === 'landlord' ? 'Yours sincerely,' : 'Yours faithfully,'), '');
  close.push(c.b('name'));
  if (kind.fam === 'school') {
    const cls = hi ? `कक्षा: ${c.b('cls')}` : `Class: ${c.b('cls')}`;
    if (c.parent) close.push(hi ? `${c.b('child')} ${c.g('के पिता', 'की माता')}` : `${c.g('Father', 'Mother')} of ${c.b('child')}`);
    close.push(c.college ? c.b('cls') : cls);
    if (has(a.roll)) close.push(hi ? `अनुक्रमांक: ${a.roll.trim()}` : `Roll no.: ${a.roll.trim()}`);
  }
  if (kind.fam === 'office') close.push(c.b('job'));
  if (kind.fam === 'bank') close.push(hi ? `खाता संख्या: ${c.b('acc')}` : `Account no.: ${c.b('acc')}`);
  if (kind.fam === 'other' || has(a.addr)) if (kind.fam !== 'school' && kind.fam !== 'office') close.push(...(one(a.addr).length ? one(a.addr) : [(hi ? 'पता: ' : 'Address: ') + GAP]));
  if (has(a.phone)) close.push(hi ? `मोबाइल: ${a.phone.trim()}` : `Mobile: ${a.phone.trim()}`);
  if (kind.id === 'rti' && has(a.email)) close.push(hi ? `ईमेल: ${a.email.trim()}` : `Email: ${a.email.trim()}`);
  return { to, subject: w.subject, body: [greet, ...paras].join('\n\n'), close: close.join('\n') };
}

/** Invented answers to try a kind with. */
export function sample(kind: Kind, lang: Lang, today: (add?: number) => string): A {
  const hi = lang === 'hi';
  const t = (h: string, e: string) => (hi ? h : e);
  const org: Record<string, [string, string]> = {
    school: ['सरस्वती विद्या मंदिर', 'Saraswati Vidya Mandir'], office: ['शर्मा ट्रेडर्स', 'Sharma Traders'], bank: ['भारतीय स्टेट बैंक, सिविल लाइंस शाखा', 'State Bank of India, Civil Lines branch'],
    'police-lost': ['थाना हज़रतगंज', 'Hazratganj Police Station'], electricity: ['विद्युत उपकेंद्र, इंदिरा नगर', 'Electricity Sub-station, Indira Nagar'], municipality: ['नगर निगम', 'Nagar Nigam'],
    rti: ['जिलाधिकारी कार्यालय', 'Office of the District Magistrate'], post: ['प्रधान डाकघर', 'Head Post Office'], landlord: ['श्री राजेश गुप्ता', 'Shri Rajesh Gupta'],
  };
  const o = org[kind.id] ?? org[kind.fam];
  const own: Record<string, A> = {
    tc: { newplace: t('कानपुर', 'Kanpur') }, marksheet: { exam: t('कक्षा 9 की वार्षिक परीक्षा', 'Class 9 annual examination'), year: '2026', eroll: '204517' }, subject: { old: t('गणित', 'Mathematics'), neu: t('जीव विज्ञान', 'Biology') },
    advance: { amount: 15000, parts: 3 }, 'half-day': { on: today(1) }, 'bank-transfer': { branch: t('गोमती नगर, लखनऊ', 'Gomti Nagar, Lucknow') }, 'bank-close': { acc2: '00000098765', ifsc: 'ABCD0001234', bank2: t('यूनियन बैंक, लखनऊ', 'Union Bank, Lucknow') },
    'bank-change': { old: '90000 00001', neu: '90000 00002' }, kyc: { docs: t('आधार की प्रति, PAN की प्रति, एक फ़ोटो', 'Aadhaar copy, PAN copy, one photo') }, resign: { last: today(30) }, fee: { till: today(30) }, experience: { from: '2023-04-03', to: '' },
    'police-lost': { where: t('बस स्टैंड, हज़रतगंज', 'Bus stand, Hazratganj'), more: t('काले रंग का फ़ोन, IMEI 000000000000000', 'Black phone, IMEI 000000000000000') },
    electricity: { cons: '1029384756', month: t('नवंबर 2026', 'November 2026'), amount: 6840, usual: 1500 }, municipality: { where: t('गली नंबर 4, इंदिरा नगर, वार्ड 32', 'Lane 4, Indira Nagar, ward 32') },
    rti: { info: t('गली नंबर 4 की सड़क मरम्मत के कार्य आदेश की प्रति\nइस काम पर ख़र्च हुई कुल राशि\nठेकेदार का नाम', 'Copy of the work order for the road repair in Lane 4\nTotal amount spent on this work\nName of the contractor'), period: t('अप्रैल 2025 से मार्च 2026', 'April 2025 to March 2026') },
    post: { track: 'EU000000000IN', where: t('लखनऊ GPO', 'Lucknow GPO'), neu: t('सुनीता वर्मा, जयपुर', 'Sunita Verma, Jaipur'), old: t('12, इंदिरा नगर, लखनऊ', '12, Indira Nagar, Lucknow'), new2: t('45, गोमती नगर, लखनऊ', '45, Gomti Nagar, Lucknow') },
    landlord: { more: t('बाथरूम की छत से पानी टपकता है', 'Water leaks from the bathroom ceiling'), amount: 20000, period: t('अप्रैल 2026 से मार्च 2027', 'April 2026 to March 2027') },
  };
  return {
    org: o[hi ? 0 : 1], place: kind.id === 'landlord' ? t('इंदिरा नगर, लखनऊ', 'Indira Nagar, Lucknow') : t('लखनऊ', 'Lucknow'), name: t('अमित वर्मा', 'Amit Verma'), child: t('रोहन वर्मा', 'Rohan Verma'), sex: 'm', csex: 'm',
    cls: '10', roll: '24', job: t('लेखा सहायक', 'Accounts Assistant'), acc: '00000012345', phone: '90000 00000', addr: t('मकान 12, इंदिरा नगर, लखनऊ', 'House 12, Indira Nagar, Lucknow'),
    from: today(1), to: today(3), on: today(-2), ...own[kind.id],
  };
}
