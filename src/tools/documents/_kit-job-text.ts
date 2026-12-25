/** Job application kit: the data model, the drafted wording (English and Hindi) and the keyword comparison. */
import { fmtDate, isoToday, linesOf, safeName, type V } from './_docs-studio';
import { deva } from './_docs-draw';

export type Row = Record<string, string>;
export type Lang = 'en' | 'hi';
export type OwnKey = 'subject' | 'to' | 'body' | 'closing' | 'mailSubject' | 'mailBody';
export interface Kit {
  level: 'exp' | 'fresher';
  job: string;
  company: string;
  companyCity: string;
  person: string;
  source: string;
  why: string;
  avail: string;
  name: string;
  head: string;
  phone: string;
  email: string;
  city: string;
  link: string;
  summary: string;
  skills: string;
  langs: string;
  certs: string;
  exp: Row[];
  edu: Row[];
  projects: Row[];
  tpl: string;
  theme: number;
  paper: 'a4' | 'letter';
  size: number;
  letterSize: number;
  /** '' = follow the script the details are written in */
  lang: '' | Lang;
  date: string;
  withLetter: boolean;
  letterFirst: boolean;
  /** Text the user rewrote; null = keep drafting from the details. */
  own: Record<OwnKey, string | null>;
  mailTo: string;
  send: 'one' | 'each';
  jd: string;
  ignored: string[];
  /** bytes, 0 = no limit */
  limit: number;
  step: number;
  seen: number[];
  lastFiles: string[];
  /** A photo was added earlier; it is not stored, so it has to be added again after a reload. */
  hadPhoto: boolean;
}

export const blankKit = (): Kit => ({
  level: 'exp', job: '', company: '', companyCity: '', person: '', source: '', why: '', avail: '',
  name: '', head: '', phone: '', email: '', city: '', link: '', summary: '', skills: '', langs: '', certs: '',
  exp: [{}], edu: [{}], projects: [],
  tpl: 'classic', theme: 0, paper: 'a4', size: 10, letterSize: 11, lang: '', date: '', withLetter: true, letterFirst: true,
  own: { subject: null, to: null, body: null, closing: null, mailSubject: null, mailBody: null },
  mailTo: '', send: 'one', jd: '', ignored: [], limit: 2_000_000, step: 0, seen: [0], lastFiles: [], hadPhoto: false,
});

const SAMPLE_EN: Partial<Kit> = {
  level: 'exp', job: 'Accounts Executive', company: 'Harbourlight Foods', companyCity: 'Pune', person: '', source: 'your careers page',
  why: 'I have followed your move into regional snack brands and would like to help keep the books of a growing business in order.', avail: 'within 30 days',
  name: 'Kavya Nair', head: 'Accounts Assistant', phone: '+91 90000 12345', email: 'kavya.nair@example.com', city: 'Pune, Maharashtra', link: '',
  summary: 'Accounts assistant with three years of experience in billing, GST returns and bank reconciliation for a trading company. Careful with numbers and used to month-end deadlines.',
  skills: 'Tally Prime, GST returns, Bank reconciliation, Excel, Invoicing, TDS', langs: 'English, Hindi, Malayalam', certs: 'Certificate in Computerised Accounting, 2022',
  exp: [
    { role: 'Accounts Assistant', org: 'Silverbrook Traders', place: 'Pune', dates: 'Jun 2023 – Present', points: 'Prepare about 250 sales invoices a month and follow up on late payments\nFile monthly GST returns with no late fee so far\nReconcile four bank accounts every week' },
    { role: 'Accounts Trainee', org: 'Mehrotra & Rao Associates', place: 'Nashik', dates: 'Jul 2022 – May 2023', points: 'Entered purchase and expense vouchers in Tally for nine clients\nHelped the audit team collect and check documents' },
  ],
  edu: [{ degree: 'B.Com, Accounting', school: 'Modern College, Pune', dates: '2019 – 2022', note: 'First class, 68%' }, { degree: 'Class XII, Commerce', school: 'Sunrise High School, Nashik', dates: '2019', note: '' }],
  projects: [],
};
const SAMPLE_HI: Partial<Kit> = {
  level: 'fresher', job: 'कार्यालय सहायक', company: 'नवदीप सेवा केंद्र', companyCity: 'लखनऊ', person: '', source: 'समाचार पत्र', why: '', avail: 'तुरंत',
  name: 'रोहित वर्मा', head: '', phone: '+91 90000 54321', email: 'rohit.verma@example.com', city: 'लखनऊ, उत्तर प्रदेश', link: '',
  summary: 'बी.ए. स्नातक। कंप्यूटर पर हिन्दी और अंग्रेज़ी टाइपिंग, फ़ाइलें व्यवस्थित रखने और लोगों से विनम्रता से बात करने का अभ्यास। एक साइबर कैफ़े में छह महीने काम किया है।',
  skills: 'हिन्दी टाइपिंग, अंग्रेज़ी टाइपिंग, MS Excel, फ़ाइल रखरखाव, डेटा एंट्री', langs: 'हिन्दी, अंग्रेज़ी', certs: 'कंप्यूटर कोर्स (CCC), 2024',
  exp: [{ role: 'कंप्यूटर ऑपरेटर (अंशकालिक)', org: 'साथी साइबर कैफ़े', place: 'लखनऊ', dates: '2024', points: 'रोज़ 40 से अधिक ऑनलाइन फ़ॉर्म भरे\nग्राहकों के दस्तावेज़ स्कैन और प्रिंट किए' }],
  edu: [{ degree: 'बी.ए. (हिन्दी, राजनीति शास्त्र)', school: 'लखनऊ विश्वविद्यालय', dates: '2021 – 2024', note: '62%' }, { degree: 'कक्षा 12', school: 'राजकीय इंटर कॉलेज, लखनऊ', dates: '2021', note: '70%' }],
  projects: [],
};
export const sampleKit = (l: Lang): Partial<Kit> => structuredClone(l === 'hi' ? SAMPLE_HI : SAMPLE_EN);

const t = (s?: string) => String(s ?? '').trim();
/** What is still word for word from a sample, with the field to jump to. Invented jobs must never reach an employer. */
export function sampleLeft(k: Kit): { label: string; id: string }[] {
  const out: { label: string; id: string }[] = [];
  for (const s of [SAMPLE_EN, SAMPLE_HI]) {
    for (const [key, label] of [['company', 'company'], ['why', 'reason for applying'], ['name', 'name'], ['phone', 'phone'], ['email', 'email'], ['summary', 'summary']] as const)
      if (s[key] && t(k[key]) === s[key]) out.push({ label, id: key });
    const row = (key: 'exp' | 'edu', match: (a: Row, b: Row) => boolean, label: string, field: string) => {
      const i = k[key].findIndex((r) => s[key]!.some((x) => match(r, x)));
      if (i >= 0) out.push({ label, id: `${key}-${i}-${field}` });
    };
    row('exp', (a, b) => t(a.org) === b.org || (!!b.points && t(a.points) === b.points), 'work experience', 'role');
    row('edu', (a, b) => t(a.school) === b.school && t(a.dates) === b.dates, 'education', 'degree');
  }
  return out;
}
/** Nothing was changed since the sample was added, so it can be replaced without asking. */
export const pristineSample = (k: Kit) => [SAMPLE_EN, SAMPLE_HI].some((s) => Object.entries(s).every(([key, v]) => JSON.stringify(k[key as keyof Kit]) === JSON.stringify(v)));
export const items = (s: string) => t(s).split(/[,\n;]/).map((x) => x.trim()).filter(Boolean);
export const filled = (rows: Row[]) => rows.filter((r) => Object.values(r).some((x) => t(x)));
export const langOf = (k: Kit): Lang => k.lang || (deva.test([k.name, k.job, k.summary].join(' ')) ? 'hi' : 'en');
export const validEmail = (s: string) => /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;.]{2,}$/.test(t(s));
export const phoneDigits = (s: string) => t(s).replace(/[०-९]/g, (c) => String(c.charCodeAt(0) - 0x966)).replace(/\D/g, '').length;
/** Two numbers such as "98765 43210 / 98765 43211" are fine. */
export const validPhone = (s: string) => t(s).split(/[/,;|]|\sor\s/).some((x) => phoneDigits(x) >= 10 && phoneDigits(x) <= 15);

const joinList = (a: string[], l: Lang) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + (l === 'hi' ? ' और ' : ' and ') + a[a.length - 1]);
const isNow = (d: string) => /present|now|current|today|till date|ongoing|वर्तमान|अब तक|जारी|आज/i.test(d);
/** "a clerk", "an accountant", "an HR executive", "a university lecturer" */
const withA = (s: string) => ((/^[A-Z]{2,}\b/.test(s) ? /^[AEFHILMNORSX]/.test(s) : /^[aeiou]/i.test(s) && !/^(uni|use|eu|one\b)/i.test(s)) ? 'an ' : 'a ') + s;
/** "30 days" reads as "within 30 days" in the sentence. */
const joinWhen = (s: string, hi: boolean) => {
  const x = t(s).replace(/[.।]$/, '');
  return /^\d+(\s*[-–]\s*\d+)?\s*\S+$/.test(x) && !/^\d{1,2}(st|nd|rd|th)\b/i.test(x) ? (hi ? `${x} में` : `within ${x}`) : x;
};
const stop = (s: string) => (/[.!?।]$/.test(s) ? s : s + '.');
/** Skill levels such as "Excel: 80" are left out of running text. */
const plainSkills = (k: Kit) =>
  items(k.skills)
    .map((x) => x.replace(/\s*[:=]\s*\d+\s*%?$/, ''))
    // "Bank reconciliation" and "Invoicing" are ordinary words inside a sentence; "Tally Prime" and "Excel" are names.
    .map((x) => (/^(?!Tally|Excel|Word|Google|Microsoft|Python|Java|Photoshop|Canva|English|Hindi|Indian)[A-Z][a-z]+( [a-z]+)+$|^[A-Z][a-z]+ing$/.test(x) ? x[0].toLowerCase() + x.slice(1) : x));

// ---------------------------------------------------------------------------
// Drafts
// ---------------------------------------------------------------------------
export function draft(k: Kit, key: OwnKey, files: string[] = []): string {
  const l = langOf(k);
  const hi = l === 'hi';
  const [job, company, name] = [t(k.job), t(k.company), t(k.name)];
  const exp = filled(k.exp)[0];
  const edu = filled(k.edu)[0];
  const org = t(exp?.org);
  const role = t(exp?.role);
  const hello = hi ? (t(k.person) ? `आदरणीय ${t(k.person)},` : 'आदरणीय महोदय/महोदया,') : `Dear ${t(k.person) || 'Hiring Manager'},`;

  const place = hi ? (company ? `${company} में ` : '') + (job ? `${job} पद` : 'उपलब्ध पद') : `${job ? `the position of ${job}` : 'the open position'}${company ? ` at ${company}` : ''}`;
  const nowLine = () => {
    if (role || org) {
      const at = role && org ? (hi ? `${org} में ${role}` : `${role} at ${org}`) : role || org;
      if (hi) return isNow(t(exp.dates)) ? `मैं वर्तमान में ${at} ${role ? 'के पद पर' : 'में'} कार्यरत हूँ।` : `मेरा पिछला कार्य अनुभव: ${at}${t(exp.dates) ? ` (${t(exp.dates)})` : ''}।`;
      if (isNow(t(exp.dates))) return `I currently work ${role ? `as ${withA(at)}` : `at ${org}`}.`;
      return `My most recent ${k.level === 'fresher' ? 'work experience' : 'role'} was ${role ? `as ${withA(at)}` : `at ${org}`}.`;
    }
    return '';
  };
  const studyLine = () => {
    const [d, s] = [t(edu?.degree), t(edu?.school)];
    if (!d) return '';
    return hi ? `मेरी शैक्षणिक योग्यता ${d}${s ? ` (${s})` : ''} है।` : `I have studied ${d}${s ? ` at ${s}` : ''}.`;
  };

  switch (key) {
    case 'subject':
    case 'mailSubject': {
      const base = hi ? `${job ? job + ' पद' : 'नौकरी'} के लिए आवेदन` : `Application for ${job || 'the open position'}`;
      return key === 'subject' ? base : base + (name ? ` – ${name}` : '');
    }
    case 'to':
      return [t(k.person) || (hi ? 'भर्ती प्रबंधक' : 'The Hiring Manager'), company, t(k.companyCity)].filter(Boolean).join('\n');
    case 'closing':
      return hi ? 'सादर,' : 'Yours sincerely,';
    case 'body': {
      const out = [hello];
      const src = t(k.source).replace(/[.।]$/, '');
      out.push(
        hi
          ? `कृपया ${place} के लिए मेरे आवेदन पर विचार करें।${src ? ` इस पद की जानकारी मुझे ${src} से मिली।` : ''} ${k.level === 'fresher' ? studyLine() || nowLine() : nowLine() || studyLine()}`
          : `I would like to apply for ${place}${src ? `, which I found through ${src}` : ''}. ${k.level === 'fresher' ? studyLine() || nowLine() : nowLine() || studyLine()}`,
      );
      const pts = linesOf(exp?.points).slice(0, 3).map((x) => '• ' + x.replace(/^[-•*]\s*/, ''));
      if (pts.length) {
        // For a first job the opening is about studies, so say where this work was done.
        const intro = k.level === 'fresher' && studyLine() ? nowLine() + ' ' : '';
        out.push(`${intro}${hi ? 'वहाँ मेरे काम के कुछ मुख्य बिंदु:' : k.level === 'fresher' ? 'What I did there:' : 'Some of my work there:'}\n${pts.join('\n')}`);
      }
      const sk = plainSkills(k).slice(0, 5);
      const ln = items(k.langs);
      const s = [
        sk.length ? (hi ? `मेरे प्रमुख कौशल ${joinList(sk, l)} हैं।` : `My main skills are ${joinList(sk, l)}.`) : '',
        ln.length ? (hi ? `मुझे ${joinList(ln, l)} भाषा का ज्ञान है।` : `I can work in ${joinList(ln, l)}.`) : '',
      ].filter(Boolean).join(' ');
      if (s) out.push(s);
      if (t(k.why)) out.push(stop(t(k.why)));
      const reach = [t(k.phone), t(k.email)].filter(Boolean);
      out.push(
        hi
          ? `मेरा बायोडाटा संलग्न है।${t(k.avail) ? ` मैं ${joinWhen(k.avail, true)} कार्यभार ग्रहण करने के लिए उपलब्ध हूँ।` : ''}${reach.length ? ` साक्षात्कार के लिए मुझसे ${reach.join(' या ')} पर संपर्क किया जा सकता है।` : ''}`
          : `My resume is attached.${t(k.avail) ? ` I can join ${joinWhen(k.avail, false)}.` : ''} I would be glad to meet you for an interview${reach.length ? ` and can be reached at ${reach.join(' or ')}` : ''}.`,
      );
      out.push(hi ? 'आपके समय के लिए धन्यवाद।' : 'Thank you for your time.');
      return out.map((x) => x.trim()).join('\n\n');
    }
    case 'mailBody': {
      const what = files.length
        ? `${hi ? (files.length > 1 ? 'संलग्न फ़ाइलें:' : 'संलग्न फ़ाइल:') : files.length > 1 ? 'Attached files:' : 'Attached file:'}\n${files.map((f) => '- ' + f).join('\n')}`
        : '';
      const intro = hi ? `कृपया ${place} के लिए मेरा आवेदन संलग्न पाएँ।` : `Please find attached my application for ${place}.`;
      const about = k.level === 'fresher' ? studyLine() || nowLine() : nowLine() || studyLine();
      const sk = plainSkills(k).slice(0, 3);
      return [
        hello,
        intro,
        [about, sk.length ? (hi ? `मेरे प्रमुख कौशल ${joinList(sk, l)} हैं।` : `My main skills are ${joinList(sk, l)}.`) : ''].filter(Boolean).join(' '),
        what,
        hi ? 'यदि किसी और दस्तावेज़ की आवश्यकता हो तो कृपया बताएँ।' : 'Please let me know if you need any other document.',
        [hi ? 'सादर,' : 'Regards,', name, t(k.phone), t(k.email)].filter(Boolean).join('\n'),
      ].filter(Boolean).join('\n\n');
    }
  }
}
export const textOf = (k: Kit, key: OwnKey, files?: string[]) => k.own[key] ?? draft(k, key, files);

/** A two-sentence summary made only from what is in the form. */
export function draftSummary(k: Kit): string {
  const hi = langOf(k) === 'hi';
  const l = langOf(k);
  const exp = filled(k.exp);
  const edu = filled(k.edu)[0];
  const sk = plainSkills(k).slice(0, 4);
  const orgs = exp.map((e) => t(e.org)).filter(Boolean).slice(0, 2);
  const who = t(exp[0]?.role) || t(k.head);
  const a: string[] = [];
  if (k.level === 'exp' && who) a.push(hi ? `${who}${orgs.length ? `, ${joinList(orgs, l)} में काम का अनुभव` : ''}।` : `${who}${orgs.length ? ` with experience at ${joinList(orgs, l)}` : ''}.`);
  else if (t(edu?.degree)) a.push(hi ? `${t(edu.degree)}${t(edu.school) ? `, ${t(edu.school)}` : ''}।` : `${t(edu.degree)}${t(edu.school) ? ` from ${t(edu.school)}` : ''}.`);
  if (sk.length) a.push(hi ? `${joinList(sk, l)} में कुशल।` : `Skilled in ${joinList(sk, l)}.`);
  if (t(k.job)) a.push(hi ? `${t(k.job)} पद की तलाश।` : `Looking for a role as ${withA(t(k.job))}.`);
  return a.join(' ');
}

// ---------------------------------------------------------------------------
// Input for the resume and letter layouts
// ---------------------------------------------------------------------------
export const resumeValues = (k: Kit): V => ({
  name: t(k.name), role: t(k.head) || t(k.job), phone: k.phone, email: k.email, city: k.city, link: k.link, link2: '',
  summary: k.summary, exp: k.exp, edu: k.edu, projects: k.projects, skills: k.skills.replace(/;/g, ','), langs: k.langs, certs: k.certs, hobbies: '',
  eduFirst: k.level === 'fresher', paper: k.paper, size: k.size, lang: langOf(k),
});
export const letterValues = (k: Kit): V => ({
  name: t(k.name) || (langOf(k) === 'hi' ? 'आपका नाम' : 'Your Name'), role: t(k.head) || t(k.job), phone: k.phone, email: k.email, city: k.city, link: k.link,
  date: fmtDate(k.date || isoToday(), langOf(k) === 'hi' ? 'hi-IN' : 'en-GB'),
  subject: textOf(k, 'subject'), to: textOf(k, 'to'), body: textOf(k, 'body'), closing: textOf(k, 'closing'), paper: k.paper, size: k.letterSize,
});
export const resumeText = (k: Kit) =>
  [t(k.head) || t(k.job), k.city, k.summary, k.skills, k.langs, k.certs, ...[...k.exp, ...k.edu, ...k.projects].flatMap((r) => Object.values(r))].join('\n');
export const letterText = (k: Kit) => (k.withLetter ? [textOf(k, 'subject'), textOf(k, 'body')].join('\n') : '');
export const fileBase = (k: Kit) => safeName(k.name, 'My');

// ---------------------------------------------------------------------------
// Words from a job description
// ---------------------------------------------------------------------------
const STOP = new Set(
  `a an the and or but if so as at by for from in into of off on onto out over per than that then there these this those to too under until up upon via with within without while during after before above below between both each either few more most other others some such any all no nor not only own same very
i me my we us our you your he she it its they them their who whom whose which what when where why how here
am is are was were be been being do does did done have has had having can could may might must shall should will would need needs needed want wants like get gets make makes made take takes also just etc eg ie vs
job jobs role roles position positions candidate candidates applicant applicants apply applying application applications work working works worked worker experience experienced experiences year years yrs yr month months day days week weeks minimum min max maximum least plus preferred prefer preferable preferably required require requires requirement requirements responsible responsibility responsibilities duties duty skill skills skilled ability abilities able knowledge good strong excellent great best better proven solid sound well high higher highly level new join joining looking seeking seek hiring hire urgent urgently opening openings vacancy company companies organisation organization team teams member members environment opportunity opportunities salary ctc lpa lakh benefits perks pay paid location based full time part ideal must-have across including include includes included various related relevant using use used uses ensure ensuring provide provides providing support supporting help helping assist assisting handle handling day-to-day daily other us about people person someone passionate dynamic self motivated fast paced highly attention detail-oriented equal employer description summary overview qualification qualifications key ms one two three four five good-to-have understanding familiar familiarity degree bachelor bachelors graduate any field equivalent similar strongly every around right follow following wanted post posts prepare prepares preparing manage manages managing maintain maintains maintaining coordinate coordinating develop developing executive manager officer assistant associate senior junior trainee intern executives shift
  see visit website click details detail know knows knowing basic basics proper properly background fresher freshers immediate immediately joiner joiners interview interviews send share resume resumes cv email mail contact whatsapp welcome offer offers offering offered growing leading reputed established willing willingness comfortable ready prior previous track record hands-on deliver delivering enjoy love believe become grow growth learn learning success successful successfully effective effectively efficient efficiently task tasks come comes start starting day-to-day own clear clearly keep keeping check checking take taking good-looking must-know etc. currently every hours timing timings age male female
और का की के को में से पर है हैं हो होना होनी होने था थी थे एक यह वह ये वे इस उस इन उन जो कि या तो भी ही लिए साथ तथा एवं व नहीं कर करना करने करें किया किए गया गई रहा रही रहे वाले वाला वाली अपने अपना आप हम हमें हमारे अच्छा अच्छी अनुभव वर्ष साल पद नौकरी काम कार्य आवश्यक आवश्यकता चाहिए उम्मीदवार योग्यता ज्ञान कम न्यूनतम अनिवार्य द्वारा आदि
ke ki ka ko mein me hai hain ho aur ya se par ke liye chahiye kaam saal`.split(/\s+/),
);
const PHRASES = new Set(
  `customer service|customer support|customer care|data entry|data analysis|data analytics|data science|machine learning|deep learning|social media|digital marketing|content writing|content marketing|email marketing|search engine|project management|product management|program management|time management|team management|stock management|inventory management|supply chain|quality control|quality assurance|lead generation|cold calling|field sales|inside sales|business development|key account|account management|accounts payable|accounts receivable|bank reconciliation|financial reporting|financial analysis|gst returns|gst filing|tally prime|tally erp|ms office|ms excel|ms word|microsoft office|microsoft excel|google sheets|google ads|power bi|pivot tables|back office|front office|front desk|office administration|human resources|talent acquisition|employee relations|payroll processing|vendor management|event management|problem solving|decision making|critical thinking|public speaking|verbal communication|written communication|communication skills|interpersonal skills|spoken english|graphic design|web development|software development|mobile app|rest api|unit testing|version control|cloud computing|network security|technical support|help desk|root cause|preventive maintenance|machine operation|safety standards|patient care|medical records|lesson planning|classroom management|driving licence|driving license|night shift|rotational shifts|computer knowledge|typing speed|hindi typing|english typing|cash handling|retail sales|market research|relationship management|client servicing|credit control|risk management|internal audit|statutory compliance|tax returns|month end|year end|डेटा एंट्री|हिन्दी टाइपिंग|हिंदी टाइपिंग|अंग्रेज़ी टाइपिंग|ग्राहक सेवा`.split('|'),
);

const TOKEN = /[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N}+#.&'-]*/gu;
const tokens = (s: string) => (s.normalize('NFC').match(TOKEN) ?? []).map((x) => x.replace(/['’]s$/i, '').replace(/[.&'-]+$/, '')).filter(Boolean);
/** "reports", "reported" and "reporting" count as the same word. */
export function stem(w: string): string {
  w = w.toLowerCase();
  if (!/^[a-z]+$/.test(w) || w.length < 5) return w.length === 4 && /[^s]s$/.test(w) && /^[a-z]+$/.test(w) ? w.slice(0, -1) : w;
  if (/ies$/.test(w)) w = w.slice(0, -3) + 'y';
  else if (/(ss|sh|ch|x)es$/.test(w)) w = w.slice(0, -2);
  else if (/[^s]s$/.test(w) && !/[iu]s$/.test(w)) w = w.slice(0, -1);
  if (/ing$/.test(w) && w.length > 6) w = w.slice(0, -3);
  else if (/ed$/.test(w) && w.length > 5) w = w.slice(0, -2);
  if (/([bdglmnprt])\1$/.test(w)) w = w.slice(0, -1);
  return w.length > 4 ? w.replace(/e$/, '') : w;
}
/** People write "Excel" and "MS Excel" for the same thing. */
const MS = /^(ms|microsoft)$/;
const line = (s: string) => ' ' + tokens(s.replace(/\bCI\/CD\b/gi, 'CI-CD').replace(/[/|]/g, ' ').replace(/\bMicrosoft\b/gi, 'MS')).map(stem).join(' ') + ' ';

export interface Word {
  text: string;
  key: string;
  count: number;
  where: 'resume' | 'letter' | 'none';
}
/** The distinctive words of the job description, and where each one appears in the application. */
export function compareWords(jd: string, resume: string, letter: string, skip: string[] = []): Word[] {
  const found = new Map<string, { text: string; n: number; score: number; at: number }>();
  const skipped = new Set(skip);
  const skipName = new Set(skip.flatMap((x) => (x.startsWith('name:') ? tokens(x.slice(5)).map(stem) : [])));
  const segs = jd.replace(/\S+@\S+|https?:\/\/\S+|www\.\S+/gi, ' ').replace(/\bCI\/CD\b/gi, 'CI-CD').split(/[\n\r,;:!?()[\]{}•·●▪*|/"“”।]+|\.\s|\s[-–—]\s/).map(tokens).filter((x) => x.length);
  const low = segs.map((s) => s.map((w) => w.toLowerCase()));
  const usable = (w: string) => !STOP.has(w) && !/^[\d.+%-]+$/.test(w) && [...w].length > 1 && !skipName.has(stem(w));

  // Two-word phrases: well-known ones, or any that the advertisement repeats.
  const pairs = new Map<string, number>();
  low.forEach((s) => s.forEach((w, i) => {
    if (i && usable(w) && usable(s[i - 1])) pairs.set(`${stem(s[i - 1])} ${stem(w)}`, (pairs.get(`${stem(s[i - 1])} ${stem(w)}`) ?? 0) + 1);
  }));
  let at = 0;
  const add = (key: string, text: string, score: number) => {
    const f = found.get(key);
    if (f) f.n++;
    else found.set(key, { text, n: 1, score, at: at++ });
  };
  segs.forEach((s, si) => {
    for (let i = 0; i < s.length; i++) {
      const [w, next] = [low[si][i], low[si][i + 1]];
      if (next && MS.test(w)) {
        // "Excel", "Word" and so on count with or without "MS". "Office" alone is an ordinary word.
        add(/^(excel|word|powerpoint|outlook)$/.test(next) ? stem(next) : `ms ${stem(next)}`, `${s[i]} ${s[i + 1]}`, 3);
        i++;
        continue;
      }
      if (next && /^skills?$/.test(next) && PHRASES.has(`${w} skills`)) {
        add(stem(w), `${s[i]} skills`, 3);
        i++;
        continue;
      }
      if (next && (PHRASES.has(`${w} ${next}`) || (pairs.get(`${stem(w)} ${stem(next)}`) ?? 0) > 1)) {
        add(`${stem(w)} ${stem(next)}`, `${s[i]} ${s[i + 1]}`, 3);
        i++;
        continue;
      }
      if (!usable(w)) continue;
      // Names of tools and standards are usually written with capitals, digits or signs.
      const special = /[A-Z].*[A-Z]|[+#\d]|[a-z]\.[a-z]/.test(s[i]) || (i > 0 && /^[A-Z]/.test(s[i]));
      add(stem(w), s[i], special ? 2 : 1);
    }
  });
  const [r, l] = [line(resume), line(letter)];
  return [...found.entries()]
    .filter(([k]) => !skipped.has(k))
    .sort((a, b) => b[1].score * 1.5 + b[1].n - (a[1].score * 1.5 + a[1].n) || a[1].at - b[1].at)
    .slice(0, 40)
    .map(([key, f]) => ({ key, text: f.text, count: f.n, where: r.includes(` ${key} `) ? 'resume' : l.includes(` ${key} `) ? 'letter' : 'none' }));
}
