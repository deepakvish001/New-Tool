/** Exam form kit: presets (reused from the single-exam tools), naming, file guessing and age maths. */
import examTools from './exam-form-photos';
import { formSpecs, type FormSpec, type SlotSpec } from './_exam-form';

export type Trust = 'full' | 'part' | 'none' | 'own';
export interface Exam {
  id: string;
  name: string;
  sub: string;
  /** Extra words for the search box. */
  words: string;
  trust: Trust;
  form: FormSpec;
  /** Slots that only some notices ask for. */
  optional: string[];
}
export const TRUST_TEXT: Record<Trust, string> = {
  full: 'Limits confirmed',
  part: 'Partly confirmed',
  none: 'Not confirmed',
  own: 'Your own limits',
};

const trustOf = (f: FormSpec): Trust => {
  const c = f.confirmed ?? 'Not confirmed';
  if (/^not confirmed/i.test(c)) return 'none';
  return /^yes[^.]*\.$/i.test(c) ? 'full' : 'part';
};

const LIST: [id: string, name: string, sub: string, words: string, optional?: string[]][] = [
  ['ssc', 'SSC', 'CGL, CHSL, MTS, GD', 'staff selection commission cpo steno je constable', ['photo']],
  ['ibps', 'IBPS', 'PO, MT and Clerk', 'bank probationary officer so rrb gramin officer assistant'],
  ['sbi', 'SBI', 'PO, Clerk and SO', 'state bank of india junior associate probationary officer'],
  ['rrb', 'Railway RRB', 'NTPC, Station Master and others', 'railways group d alp je technician cen', ['photo']],
  ['upsc', 'UPSC Civil Services', 'CSE, IAS, IPS, IFS', 'union public service commission ias prelims upsconline'],
  ['nda', 'NDA and NA', 'UPSC defence entry', 'national defence academy naval cds'],
  ['neet', 'NEET UG', 'Medical entrance, NTA', 'mbbs bds doctor nta', ['postcard-photo']],
  ['jee', 'JEE Main', 'Engineering entrance, NTA', 'iit nit btech b.tech nta'],
  ['gate', 'GATE', 'M.Tech and PSU entrance', 'graduate aptitude test iit mtech psu'],
  ['cuet', 'CUET UG', 'University entrance, NTA', 'central university common du bhu pg nta'],
  ['ugc-net', 'UGC NET', 'Assistant Professor and JRF', 'jrf lecturer net nta phd'],
  ['ctet', 'CTET', 'Teacher eligibility, CBSE', 'teacher tet cbse central'],
];

export const EXAMS: Exam[] = LIST.flatMap(([id, name, sub, words, optional]) => {
  const form = formSpecs.get(examTools[`${id}-photo-signature-resizer`]);
  return form ? [{ id, name, sub, words, optional: optional ?? [], form, trust: trustOf(form) }] : [];
});

/** Files a form may ask for; used for custom limits and as extras on a preset. */
const STANDARD: SlotSpec[] = [
  { id: 'photo', label: 'Photo', kind: 'photo', w: 3.5, h: 4.5, unit: 'cm', dpi: 200, minKB: 20, maxKB: 50, whiteBg: true },
  { id: 'signature', label: 'Signature', kind: 'signature', w: 3.5, h: 1.5, unit: 'cm', dpi: 200, minKB: 10, maxKB: 20 },
  { id: 'thumb', label: 'Thumb impression', kind: 'thumb', w: 240, h: 240, unit: 'px', dpi: 200, minKB: 20, maxKB: 50 },
  { id: 'declaration', label: 'Declaration', kind: 'document', w: 800, h: 400, unit: 'px', dpi: 200, minKB: 50, maxKB: 100 },
];

export const CUSTOM: Exam = {
  id: 'custom', name: 'Another exam', sub: 'Enter the limits yourself', words: '', trust: 'own', optional: ['thumb', 'declaration'],
  form: { prefix: 'form', slots: STANDARD.slice(0, 2) },
};
export const examById = (id: string): Exam => EXAMS.find((e) => e.id === id) ?? CUSTOM;

export interface SlotCfg extends SlotSpec {
  /** Part of this form. */
  on: boolean;
  /** Only some notices ask for it. */
  optional: boolean;
  /** Not in the preset; can be switched on by the user. */
  extra: boolean;
}
export type SlotEdit = Partial<Pick<SlotCfg, 'on' | 'w' | 'h' | 'unit' | 'dpi' | 'minKB' | 'maxKB'>>;

export function slotsFor(e: Exam, edits: Record<string, SlotEdit> = {}): SlotCfg[] {
  const kinds = new Set(e.form.slots.map((s) => s.kind));
  const list: SlotCfg[] = [
    ...e.form.slots.map((s) => ({ ...s, on: true, optional: e.optional.includes(s.id), extra: false, tip: s.tip?.replace('Use this tab', 'Add it') })),
    ...STANDARD.filter((s) => !kinds.has(s.kind)).map((s) => ({ ...s, on: false, optional: false, extra: true })),
  ];
  return list.map((s) => {
    const d = edits[s.id];
    if (!d) return s;
    const sized = d.w !== undefined || d.h !== undefined || d.unit !== undefined;
    return { ...s, ...d, ...(sized ? { range: undefined, limits: undefined } : {}) };
  });
}

/** What is wrong with the limits of a slot, or an empty text. */
export function limitProblem(s: SlotCfg): string {
  if (!(s.w > 0) || !(s.h > 0)) return 'Enter a width and height.';
  if (!(s.maxKB > 0)) return 'Enter the maximum KB.';
  return s.minKB > s.maxKB ? 'The minimum KB is above the maximum KB.' : '';
}

/** Wording from the single tools talks about tabs; the kit has cards. */
export const reword = (t: string) => t.replace(/photo tab/g, 'photo card').replace(/\btab\b/g, 'card');

/** Exam names typed in Hindi. Other Hindi words (फ़ोटो, साइज़, परीक्षा) are ignored. */
const HINDI_WORDS: [RegExp, string][] = [
  [/एसएससी|कर्मचारी चयन/g, ' ssc '], [/सीजीएल/g, ' cgl '], [/सीएचएसएल/g, ' chsl '], [/जीडी/g, ' gd '],
  [/रेलवे|रेल|आरआरबी/g, ' rrb '], [/एनटीपीसी/g, ' ntpc '], [/बैंक|आईबीपीएस/g, ' bank '], [/पीओ/g, ' po '], [/क्लर्क/g, ' clerk '], [/एसबीआई/g, ' sbi '],
  [/यूपीएससी|संघ लोक सेवा/g, ' upsc '], [/एनडीए/g, ' nda '], [/नीट/g, ' neet '], [/जेईई/g, ' jee '], [/सीटीईटी|सीटेट|शिक्षक/g, ' ctet '], [/गेट/g, ' gate '],
  [/सीयूईटी|क्यूट/g, ' cuet '], [/यूजीसी/g, ' ugc '], [/नेट/g, ' net '], [/सीडीएस/g, ' cds '],
];
export function searchExams(q: string): Exam[] {
  const hindi = /[\u0900-\u097f]+/g;
  for (const [re, w] of HINDI_WORDS) q = q.replace(re, w);
  if (hindi.test(q) && !q.replace(hindi, '').trim()) return []; // only words we do not know
  q = q.replace(hindi, ' ');
  const parts = q.toLowerCase().split(/[^a-z0-9.]+/).filter(Boolean);
  if (!parts.length) return EXAMS;
  return EXAMS.filter((e) => {
    const hay = `${e.id} ${e.name} ${e.sub} ${e.words}`.toLowerCase().split(/[^a-z0-9.]+/);
    return parts.every((p) => /^(20\d\d|exam|form|photo|sign|signature|size|resizer|kit)$/.test(p) || hay.some((w) => w.startsWith(p)));
  });
}

export const slug = (t: string) =>
  t.trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 60);

// --- documents ---------------------------------------------------------------
export const DOC_TYPES: { value: string; label: string; test?: RegExp }[] = [
  { value: 'class-10-marksheet', label: 'Class 10 marksheet', test: /(10th|class.?10|class.?x\b|matric|sslc|high.?school)/i },
  { value: 'class-12-marksheet', label: 'Class 12 marksheet', test: /(12th|class.?12|class.?xii|inter|hsc|puc)/i },
  { value: 'degree-certificate', label: 'Degree or diploma', test: /(degree|diploma|graduat|b\.?tech|b\.?sc|b\.?com|provisional)/i },
  { value: 'photo-id', label: 'Photo ID', test: /(aadh?aa?r|voter|licen[cs]e|passport.?(copy|scan)|pan.?card|\bid\b|identity)/i },
  { value: 'category-certificate', label: 'Category certificate', test: /(caste|category|obc|\bsc\b|\bst\b|ews)/i },
  { value: 'income-certificate', label: 'Income certificate', test: /income/i },
  { value: 'domicile-certificate', label: 'Domicile certificate', test: /(domicile|residence|niwas)/i },
  { value: 'pwbd-certificate', label: 'PwBD certificate', test: /(pwd|pwbd|disab)/i },
  { value: 'experience-certificate', label: 'Experience certificate', test: /experience/i },
  { value: 'other', label: 'Other document' },
];

const words = (name: string) => name.replace(/\.[^.]*$/, '').replace(/[_\-.]+/g, ' ');
export const guessDoc = (name: string): string => DOC_TYPES.find((t) => t.test?.test(words(name)))?.value ?? 'other';

/** What a file name says the file is: a slot kind, "doc", or null when it says nothing. */
export function guessByName(name: string): SlotSpec['kind'] | 'doc' | null {
  const n = words(name);
  if (/declar|undertaking/i.test(n)) return 'document';
  if (/thumb|finger|angoo?tha|\blti\b/i.test(n)) return 'thumb';
  if (/mark.?sheet|certificate|\bcert\b/i.test(n) || guessDoc(name) !== 'other') return 'doc';
  if (/sign|\bsig\b|hastakshar/i.test(n)) return 'signature';
  if (/photo|passport|selfie|portrait|\bpic\b|\bdp\b/i.test(n)) return 'photo';
  return null;
}

// --- age -----------------------------------------------------------------------
const parts = (iso: string) => {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(iso);
  return m ? { y: +m[1], m: +m[2], d: +m[3] } : null;
};
/** Completed years, months and days between two ISO dates, or null when either is missing or out of order. */
export function ageOn(dobIso: string, onIso: string): { y: number; m: number; d: number } | null {
  const a = parts(dobIso);
  const b = parts(onIso);
  if (!a || !b || a.y < 1900 || dobIso > onIso) return null;
  let y = b.y - a.y;
  let m = b.m - a.m;
  let d = b.d - a.d;
  if (d < 0) {
    m--;
    const len = new Date(b.y, b.m - 1, 0).getDate(); // days in the month before the cut-off
    d = b.d + Math.max(0, len - a.d);
  }
  if (m < 0) {
    y--;
    m += 12;
  }
  return { y, m, d };
}
const n = (v: number, w: string) => `${v} ${w}${v === 1 ? '' : 's'}`;
export const ageText = (a: { y: number; m: number; d: number }) => `${n(a.y, 'year')}, ${n(a.m, 'month')}, ${n(a.d, 'day')}`;
