/** Report cards: the mark book of a class and the sums. No page and no drawing here. */
import { byRoll, inGroup, latin, newId, numberIn, plainHead, str, headOf, findPerson, nobody, groupName, type Student } from './_school-core';

/** A number, absent (counts 0) or exempt (left out); null = not entered. */
export type Mark = number | 'AB' | 'EX' | null;
export interface Subject {
  name: string;
  /** Highest marks for each exam; null = this subject does not have it. */
  max: (number | null)[];
  /** Shown with its grade, but not counted in the total and the result. */
  extra: boolean;
}
export interface Grade {
  /** Lowest percent of this grade. */
  from: number;
  grade: string;
  word: string;
}
export interface Rules {
  pass: number;
  /** Each exam or part has to be passed too, for example theory and practical. */
  each: boolean;
  /** Percent is rounded to a whole number before grade and pass are read. */
  round: boolean;
  grace: number;
  graceSubjects: number;
  graceAdd: boolean;
  /** Up to this many failed subjects give a compartment or second exam. */
  comp: number;
  rank: boolean;
  rankPassed: boolean;
  /** After two on rank 1: 2 (true) or 3 (false). */
  dense: boolean;
}
export interface Book {
  id: string;
  /** Class, as in the list of students. */
  key: string;
  title: string;
  parts: string[];
  subjects: Subject[];
  scale: Grade[];
  rules: Rules;
  /** Areas without marks: discipline, art, sport. */
  areas: string[];
  marks: Record<string, Mark[][]>;
  areaGrades: Record<string, string[]>;
  present: Record<string, number>;
  days: number;
  remarks: Record<string, string>;
}

export const SCALES: Record<string, { label: string; rows: (hi: boolean) => Grade[] }> = {
  cbse8: {
    label: '8 grades, A1 to E',
    rows: (hi) => ([[91, 'A1'], [81, 'A2'], [71, 'B1'], [61, 'B2'], [51, 'C1'], [41, 'C2'], [33, 'D'], [0, 'E']] as [number, string][]).map(([from, grade]) => ({ from, grade, word: from ? '' : hi ? 'सुधार ज़रूरी' : 'Needs improvement' })),
  },
  five: { label: '5 grades, A to E', rows: (hi) => ([[80, 'A', 'Excellent', 'उत्कृष्ट'], [60, 'B', 'Very good', 'बहुत अच्छा'], [45, 'C', 'Good', 'अच्छा'], [33, 'D', 'Fair', 'संतोषजनक'], [0, 'E', 'Needs improvement', 'सुधार ज़रूरी']] as [number, string, string, string][]).map(([from, grade, a, b]) => ({ from, grade, word: hi ? b : a })) },
  division: { label: 'Division: first, second, third', rows: (hi) => ([[60, 'I', 'First division', 'प्रथम श्रेणी'], [45, 'II', 'Second division', 'द्वितीय श्रेणी'], [33, 'III', 'Third division', 'तृतीय श्रेणी'], [0, '-', '', '']] as [number, string, string, string][]).map(([from, grade, a, b]) => ({ from, grade, word: hi ? b : a })) },
};
export const PLANS: { id: string; label: string; parts: (hi: boolean) => string[]; max: number[] }[] = [
  { id: 'one', label: 'One exam, 100 marks', parts: (hi) => [hi ? 'प्राप्तांक' : 'Marks'], max: [100] },
  { id: 'theory', label: 'Theory 80 and practical 20', parts: (hi) => (hi ? ['लिखित', 'प्रायोगिक'] : ['Theory', 'Practical']), max: [80, 20] },
  { id: 'three', label: 'Unit test, half-yearly, yearly', parts: (hi) => (hi ? ['यूनिट टेस्ट', 'अर्धवार्षिक', 'वार्षिक'] : ['Unit test', 'Half-yearly', 'Yearly']), max: [20, 80, 100] },
  { id: 'terms', label: 'Two terms with periodic test, notebook, activity and exam', parts: (hi) => (hi ? ['टेस्ट 1', 'कॉपी 1', 'गतिविधि 1', 'अर्धवार्षिक', 'टेस्ट 2', 'कॉपी 2', 'गतिविधि 2', 'वार्षिक'] : ['Test 1', 'Notebook 1', 'Activity 1', 'Half-yearly', 'Test 2', 'Notebook 2', 'Activity 2', 'Yearly']), max: [10, 5, 5, 80, 10, 5, 5, 80] },
];
export const defaultRules = (): Rules => ({ pass: 33, each: false, round: true, grace: 0, graceSubjects: 2, graceAdd: true, comp: 2, rank: true, rankPassed: true, dense: false });
export function newBook(key: string, hi: boolean, like?: Book): Book {
  const plan = PLANS[2];
  const base: Book = like
    ? { ...structuredClone(like) }
    : {
        id: '', key, title: hi ? 'वार्षिक परीक्षाफल' : 'Annual result', parts: plan.parts(hi),
        subjects: (hi ? ['हिन्दी', 'अंग्रेज़ी', 'गणित', 'विज्ञान', 'सामाजिक विज्ञान', 'संस्कृत'] : ['Hindi', 'English', 'Mathematics', 'Science', 'Social Science', 'Sanskrit']).map((name) => ({ name, max: [...plan.max], extra: false })),
        scale: SCALES.cbse8.rows(hi), rules: defaultRules(), areas: hi ? ['अनुशासन', 'कला', 'खेल और स्वास्थ्य'] : ['Discipline', 'Art', 'Health and sport'], marks: {}, areaGrades: {}, present: {}, days: 0, remarks: {},
      };
  return { ...base, id: newId(), key, marks: {}, areaGrades: {}, present: {}, days: 0, remarks: {} };
}

const num = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : d);
const map = <T>(x: any, fn: (v: any) => T | undefined): Record<string, T> => {
  const out: Record<string, T> = {};
  if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) if (!['__proto__', 'constructor', 'prototype'].includes(k)) {
    const c = fn(v);
    if (c !== undefined) out[k] = c;
  }
  return out;
};
export function cleanBooks(x: any): Book[] {
  return (Array.isArray(x) ? x : []).slice(0, 200).flatMap((b: any): Book[] => {
    if (!b || typeof b !== 'object' || !str(b.id, 40)) return [];
    const parts = (Array.isArray(b.parts) ? b.parts : []).slice(0, 10).map((p: any) => str(p, 40));
    if (!parts.length) return [];
    const subjects: Subject[] = (Array.isArray(b.subjects) ? b.subjects : []).slice(0, 25).map((s: any) => ({ name: str(s?.name, 60), extra: s?.extra === true, max: parts.map((_: string, i: number) => (s?.max?.[i] === null ? null : num(s?.max?.[i], 1, 1000, 100))) }));
    const d = defaultRules();
    const r = b.rules ?? {};
    const flag = (k: keyof Rules) => (typeof r[k] === 'boolean' ? r[k] : d[k]);
    const scale: Grade[] = (Array.isArray(b.scale) ? b.scale : []).slice(0, 15).map((g: any) => ({ from: num(g?.from, 0, 100, 0), grade: str(g?.grade, 12), word: str(g?.word, 40) }));
    return [{
      id: b.id, key: str(b.key), title: str(b.title, 100), parts, subjects, scale: scale.length ? scale : SCALES.cbse8.rows(false),
      rules: { pass: num(r.pass, 0, 100, d.pass), each: flag('each'), round: flag('round'), grace: num(r.grace, 0, 100, 0), graceSubjects: num(r.graceSubjects, 0, 25, 2), graceAdd: flag('graceAdd'), comp: num(r.comp, 0, 25, 2), rank: flag('rank'), rankPassed: flag('rankPassed'), dense: flag('dense') } as Rules,
      areas: (Array.isArray(b.areas) ? b.areas : []).slice(0, 12).map((a: any) => str(a, 60)),
      marks: map(b.marks, (v) => (Array.isArray(v) ? subjects.map((_, i) => parts.map((_x: string, j: number) => okMark(v[i]?.[j]))) : undefined)),
      areaGrades: map(b.areaGrades, (v) => (Array.isArray(v) ? v.slice(0, 12).map((t: any) => str(t, 20)) : undefined)),
      present: map(b.present, (v) => (typeof v === 'number' && v >= 0 && v <= 400 ? v : undefined)),
      days: num(b.days, 0, 400, 0), remarks: map(b.remarks, (v) => (typeof v === 'string' ? v.slice(0, 300) : undefined)),
    }];
  });
}
const okMark = (v: unknown): Mark => (v === 'AB' || v === 'EX' ? v : typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1000 ? v : null);
/** What was typed: "34", "34.5", "AB", "EX". undefined = can not be read. */
export function readMark(t: string): Mark | undefined {
  const s = latin(t).trim().toLowerCase().replace(/\.$/, '');
  if (!s || s === '-' || s === '–') return null;
  if (/^(ab|a|abs|absent|अनु|अनुपस्थित|अ)$/.test(s)) return 'AB';
  if (/^(ex|exempt|ml|medical|छूट)$/.test(s)) return 'EX';
  const n = numberIn(s);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : undefined;
}
export const markOf = (b: Book, id: string, i: number, j: number): Mark => b.marks[id]?.[i]?.[j] ?? null;
export function setMark(b: Book, id: string, i: number, j: number, m: Mark) {
  const rows = (b.marks[id] ??= []);
  for (let k = 0; k < b.subjects.length; k++) rows[k] ??= b.parts.map(() => null);
  rows[i][j] = m;
}

export interface SubjectResult {
  cells: Mark[];
  got: number;
  max: number;
  grace: number;
  pct: number;
  grade: string;
  failed: boolean;
  absent: boolean;
}
export interface Result {
  s: Student;
  rows: SubjectResult[];
  got: number;
  max: number;
  pct: number;
  grade: Grade | null;
  /** 'none' = no marks yet, 'missing' = some marks are missing */
  state: 'pass' | 'comp' | 'fail' | 'missing' | 'none';
  failed: string[];
  grace: number;
  rank: number;
}
const n2 = (n: number) => Math.round(n * 100) / 100;
const pctOf = (got: number, max: number, round: boolean) => {
  if (!max) return 0;
  const p = (got * 100) / max;
  // 32.5 counts as 33. The small addition undoes errors such as 32.499999999.
  return round ? Math.floor(p + 0.5 + 1e-9) : p + 1e-9;
};
export function gradeOf(b: Book, got: number, max: number): Grade | null {
  if (!max || !b.scale.length) return null;
  const p = pctOf(got, max, b.rules.round);
  return [...b.scale].sort((x, y) => y.from - x.from).find((g) => p >= g.from) ?? null;
}
/** Exams that nobody has marks for yet are not counted. */
export const held = (b: Book, list: Student[]) => b.parts.map((_, j) => list.some((s) => b.subjects.some((x, i) => x.max[j] !== null && markOf(b, s.id, i, j) !== null)));
export function work(b: Book, list: Student[]): Result[] {
  const on = held(b, list);
  const r = b.rules;
  const out = list.map((s): Result => {
    let missing = false;
    let any = false;
    const rows = b.subjects.map((x, i): SubjectResult => {
      const cells = b.parts.map((_, j) => markOf(b, s.id, i, j));
      let got = 0;
      let max = 0;
      let partFail = false;
      let absent = false;
      cells.forEach((m, j) => {
        const top = x.max[j];
        if (top === null || !on[j]) return;
        if (m === null) return void (missing ||= !x.extra);
        any = true;
        if (m === 'EX') return;
        const v = m === 'AB' ? 0 : m;
        if (m === 'AB') absent = true;
        got += v;
        max += top;
        if (r.each && pctOf(v, top, r.round) < r.pass) partFail = true;
      });
      got = n2(got);
      const failed = max > 0 && (partFail || pctOf(got, max, r.round) < r.pass);
      return { cells, got, max, grace: 0, pct: 0, grade: '', failed, absent };
    });
    // Grace: the smallest shortage first, and only where it is enough to pass the subject.
    let left = r.grace;
    let times = r.graceSubjects;
    let grace = 0;
    if (left > 0) {
      const need = (q: SubjectResult, i: number) => {
        let g = 0;
        if (r.each)
          q.cells.forEach((m, j) => {
            const top = b.subjects[i].max[j];
            if (top === null || !on[j] || m === null || m === 'EX') return;
            let e = 0;
            while (e <= r.grace && pctOf((m === 'AB' ? 0 : m) + e, top, r.round) < r.pass) e++;
            g += e;
          });
        while (g <= r.grace && pctOf(q.got + g, q.max, r.round) < r.pass) g++;
        return g;
      };
      const short = rows.map((q, i) => ({ q, g: q.failed && !q.absent && !b.subjects[i].extra ? need(q, i) : 0 })).filter((x) => x.g > 0).sort((a, c) => a.g - c.g);
      for (const { q, g } of short) {
        if (times < 1 || g > left) break;
        q.grace = g;
        q.failed = false;
        left -= g;
        grace += g;
        times--;
      }
    }
    let got = 0;
    let max = 0;
    rows.forEach((q, i) => {
      if (r.graceAdd) q.got = n2(q.got + q.grace);
      q.pct = q.max ? (q.got * 100) / q.max : 0;
      // A subject passed with grace keeps at least the passing grade.
      const withGrace = r.graceAdd ? q.got : q.got + q.grace;
      q.grade = q.max ? (gradeOf(b, withGrace, q.max)?.grade ?? '') : '';
      if (!b.subjects[i].extra) (got += q.got), (max += q.max);
    });
    got = n2(got);
    const failed = b.subjects.filter((x, i) => rows[i].failed && !x.extra).map((x) => x.name);
    const state = !any ? 'none' : missing ? 'missing' : !failed.length ? 'pass' : failed.length <= r.comp ? 'comp' : 'fail';
    return { s, rows, got, max, pct: max ? (got * 100) / max : 0, grade: gradeOf(b, got, max), state, failed, grace, rank: 0 };
  });
  if (r.rank) {
    const in1 = out.filter((x) => x.max && (x.state === 'pass' || (!r.rankPassed && (x.state === 'comp' || x.state === 'fail'))));
    // Compared as fractions, so that two equal results are never apart by a rounding error.
    const cmp = (a: Result, c: Result) => Math.round(c.got * 100) * a.max - Math.round(a.got * 100) * c.max;
    in1.sort(cmp);
    in1.forEach((x, i) => {
      const before = in1[i - 1];
      x.rank = before && cmp(before, x) === 0 ? before.rank : r.dense ? (before?.rank ?? 0) + 1 : i + 1;
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// The mark table: out for Excel and in again
// ---------------------------------------------------------------------------
const heading = (b: Book, i: number, j: number) => (b.parts.length === 1 ? b.subjects[i].name : `${b.subjects[i].name} - ${b.parts[j]}`);
export function markTable(b: Book, list: Student[]): (string | number)[][] {
  const cols = b.subjects.flatMap((x, i) => b.parts.flatMap((_, j) => (x.max[j] === null ? [] : [[i, j]])));
  return [
    ['Roll no', 'Admission no', 'Name', ...cols.map(([i, j]) => heading(b, i, j)), ...b.areas, 'Days present', 'Remark'],
    ['', '', 'Max marks', ...cols.map(([i, j]) => b.subjects[i].max[j]!), ...b.areas.map(() => ''), b.days || '', ''],
    ...list.map((s) => [s.roll, s.adm, s.name, ...cols.map(([i, j]) => markOf(b, s.id, i, j) ?? ''), ...b.areas.map((_, i) => b.areaGrades[s.id]?.[i] ?? ''), b.present[s.id] ?? '', b.remarks[s.id] ?? '']),
  ];
}
const SAME = [['maths', 'math', 'mathematics'], ['sst', 'social science', 'social studies', 's st', 's s t'], ['english', 'eng'], ['hindi', 'hin'], ['science', 'sci'], ['computer', 'comp', 'computer science', 'computers'], ['sanskrit', 'skt', 'sans'], ['evs', 'environmental studies'], ['gk', 'g k', 'general knowledge']];
const norm = (t: string) => {
  const k = plainHead(t);
  return SAME.find((g) => g.includes(k))?.[0] ?? k;
};
const MAXROW = /^(max|maximum|max marks|maximum marks|full marks|out of|total marks|पूर्णांक|अधिकतम अंक)$/;
export interface TableRead {
  /** Lines that could be read. */
  n: number;
  added: Student[];
  problems: string[];
  unused: string[];
  /** Columns taken as new subjects. */
  subjects: string[];
}
/**
 * Fill the book from a table. own = take the columns of the table as subjects (one exam).
 * people = everyone in the class; persons who are not there are returned as new.
 */
export function readTable(b: Book, rows: string[][], people: Student[], own: boolean): TableRead {
  const at = rows.slice(0, 10).findIndex((r) => {
    const m = headOf(r);
    return m.includes('name') || m.includes('roll') || m.includes('adm');
  });
  if (at < 0) throw new Error('The first line needs column names: "Name" or "Roll no", and one column for each subject.');
  const head = rows[at];
  const who = headOf(head);
  let body = rows.slice(at + 1).map((r, i) => ({ r, line: at + 2 + i }));
  const nameCol = who.indexOf('name');
  const top = body.find(({ r }) => r.slice(0, 4).some((c) => MAXROW.test(plainHead(c))));
  if (top) body = body.filter((x) => x !== top);
  body = body.filter(({ r }) => !/^(grand )?(total|average|कुल|योग|औसत)$/i.test((nameCol >= 0 ? r[nameCol] : r[0]) ?? ''));
  if (!body.length) throw new Error('No rows with marks were found under the column names.');
  if (body.length > 500) throw new Error('Up to 500 students can be read at a time.');
  type Col = { kind: 'mark'; i: number; j: number } | { kind: 'area'; i: number } | { kind: 'days' } | { kind: 'remark' };
  const cols = new Map<number, Col>();
  const special = (k: string): Col | null => (/^(days present|present|present days|attendance|days attended|उपस्थिति|उपस्थित दिन)$/.test(k) ? { kind: 'days' } : /^(remark|remarks|टिप्पणी)$/.test(k) ? { kind: 'remark' } : null);
  const SKIP = /^(s|sr|sl|serial|s no|sr no|sl no|serial no|total|grand total|percent|percentage|%|rank|result|grade|division|कुल|योग|प्रतिशत|स्थान|परिणाम|क्र सं|क्रम)$/;
  const subjects: string[] = [];
  const free: number[] = [];
  head.forEach((c, x) => {
    const k = plainHead(c);
    if (who[x] || !k || SKIP.test(k)) return;
    const sp = special(k);
    if (sp) return void cols.set(x, sp);
    const a = b.areas.findIndex((t) => plainHead(t) === k);
    if (a >= 0) return void cols.set(x, { kind: 'area', i: a });
    if (!own)
      for (let i = 0; i < b.subjects.length; i++)
        for (let j = 0; j < b.parts.length; j++) {
          const [s, p] = [plainHead(b.subjects[i].name), plainHead(b.parts[j])];
          if (b.subjects[i].max[j] !== null && (k === `${s} ${p}` || k === `${p} ${s}` || (b.parts.length === 1 && (norm(c) === norm(b.subjects[i].name))))) return void cols.set(x, { kind: 'mark', i, j });
        }
    free.push(x);
  });
  if (own) {
    const use = free.filter((x) => body.some(({ r }) => typeof readMark(r[x] ?? '') === 'number'));
    if (!use.length) throw new Error('No column with marks was found.');
    b.parts = [b.parts.length === 1 ? b.parts[0] : /[\u0900-\u097f]/.test(head.join('')) ? 'प्राप्तांक' : 'Marks'];
    b.marks = {};
    b.subjects = use.map((x) => {
      const inHead = Number(/\((\d+)\)/.exec(head[x])?.[1]);
      const inRow = numberIn(top?.r[x] ?? '');
      return { name: head[x].replace(/\s*\(\d+\)\s*/, '').trim(), max: [inRow > 0 ? inRow : inHead > 0 ? inHead : 100], extra: false };
    });
    use.forEach((x, i) => (cols.set(x, { kind: 'mark', i, j: 0 }), subjects.push(b.subjects[i].name)));
  } else if (top)
    for (const [x, c] of cols) {
      const m = numberIn(top.r[x] ?? '');
      if (c.kind === 'mark' && m > 0 && m <= 1000) b.subjects[c.i].max[c.j] = m;
      if (c.kind === 'days' && m > 0 && m <= 400) b.days = m;
    }
  if (![...cols.values()].some((c) => c.kind === 'mark' || c.kind === 'days' || c.kind === 'area' || c.kind === 'remark')) throw new Error('No column fits a subject of this report card. Check the names of the subjects.');
  const problems: string[] = [];
  const added: Student[] = [];
  let n = 0;
  const i0 = b.key.lastIndexOf('|');
  const [cls, sec] = i0 < 0 ? ['', ''] : [b.key.slice(0, i0), b.key.slice(i0 + 1).replace('*', '')];
  for (const { r, line } of body) {
    const p = { ...nobody(), cls, sec };
    who.forEach((k, x) => k && k !== 'cls' && k !== 'sec' && (p[k] = r[x] ?? ''));
    const roll = (t: string) => latin(t).trim().replace(/^0+(?=\d)/, '');
    const hits = p.adm ? [] : people.filter((s) => p.roll && roll(s.roll) === roll(p.roll) && (!p.name || s.name.trim().toLowerCase() === p.name.trim().toLowerCase()));
    let s = findPerson(people, p) ?? (hits.length === 1 ? hits[0] : undefined);
    if (!s) {
      const named = p.name && !p.adm ? people.filter((x) => x.name.trim().toLowerCase() === p.name.trim().toLowerCase() && (!p.roll || !x.roll)) : [];
      if (named.length === 1) s = named[0];
    }
    if (!s) {
      if (!p.name) {
        problems.push(`Line ${line}: nobody in this class has this number.`);
        continue;
      }
      s = p;
      added.push(p);
    }
    n++;
    for (const [x, c] of cols) {
      const cell = (r[x] ?? '').trim();
      if (!cell) continue;
      if (c.kind === 'remark') b.remarks[s.id] = cell.slice(0, 300);
      else if (c.kind === 'area') (b.areaGrades[s.id] ??= b.areas.map(() => ''))[c.i] = cell.slice(0, 20);
      else if (c.kind === 'days') {
        const d = numberIn(cell.split('/')[0]);
        if (d >= 0 && d <= 400) b.present[s.id] = d;
        else problems.push(`Line ${line}: "${cell}" is not a number of days.`);
      } else {
        const m = readMark(cell);
        const max = b.subjects[c.i].max[c.j]!;
        if (m === undefined) problems.push(`Line ${line}: "${cell}" can not be read as marks.`);
        else if (typeof m === 'number' && m > max) problems.push(`Line ${line}: ${m} is more than the highest marks, ${max}.`);
        else setMark(b, s.id, c.i, c.j, m);
      }
    }
  }
  return { n, added, problems, unused: own ? [] : free.map((x) => head[x]), subjects };
}
/** Would the columns of this table make a better list of subjects than the ones in the book? */
export function foreign(b: Book, rows: string[][]): boolean {
  try {
    const c = structuredClone(b);
    const r = readTable(c, rows, [], false);
    return r.unused.length > 0 && !Object.keys(b.marks).length;
  } catch {
    return !Object.keys(b.marks).length;
  }
}
export const classOf = (b: Book) => groupName(b.key);
/** The class or section was filled in after the marks: the book gets it too. */
export function followClass(b: Book, people: Student[]): boolean {
  const i = b.key.lastIndexOf('|');
  const [cls, sec] = [b.key.slice(0, i), b.key.slice(i + 1)];
  if (i < 0 || (cls && sec) || people.some((s) => inGroup(s, b.key))) return false;
  const now = new Set(people.filter((s) => b.marks[s.id]).map((s) => `${s.cls}|${s.sec}`));
  const [key] = now;
  if (now.size !== 1 || (cls && !key.startsWith(`${cls}|`))) return false;
  b.key = key;
  return true;
}
/** The students of the book. When most of them have moved on, it stays the book of those who have marks in it, with their class of then. */
export function studentsOf(b: Book, people: Student[]): Student[] {
  const marked = people.filter((s) => b.marks[s.id]?.some((r) => r?.some((m) => m !== null)));
  if (marked.filter((s) => !inGroup(s, b.key)).length * 2 <= marked.length) return people.filter((s) => inGroup(s, b.key));
  const i = b.key.lastIndexOf('|');
  const [cls, sec] = [b.key.slice(0, i), b.key.slice(i + 1)];
  return marked.map((s) => ({ ...s, cls, sec: sec === '*' ? s.sec : sec }));
}

/** Marks for the sample class. */
export function demoBook(hi: boolean, list: Student[], like?: Book): Book {
  const b = newBook('', hi, like);
  const level = [0.94, 0.88, 0.71, 0.62, 0.97, 0.36, 0.88, 0.55];
  [...list].sort(byRoll).forEach((s, n) => {
    b.subjects.forEach((x, i) => b.parts.forEach((_, j) => x.max[j] !== null && setMark(b, s.id, i, j, Math.min(x.max[j]!, Math.round(x.max[j]! * Math.min(0.99, level[n % 8] + (((n * 7 + i * 5 + j * 3) % 9) - 4) / 60))))));
    b.areaGrades[s.id] = b.areas.map((_, i) => 'AAB'[(n + i) % 3]);
    b.present[s.id] = 214 - n * 6;
  });
  b.days = 220;
  for (const r of work(b, list)) b.remarks[r.s.id] = autoRemark(r, hi);
  return b;
}
/** A remark that fits the result. */
export function autoRemark(r: Result, hi: boolean): string {
  if (r.state === 'none' || r.state === 'missing') return '';
  if (r.state === 'fail') return hi ? 'नियमित अभ्यास और अतिरिक्त मदद की ज़रूरत है।' : 'Needs regular practice and extra help.';
  if (r.state === 'comp') return hi ? `${r.failed.join(', ')} पर ज़्यादा ध्यान दें।` : `Should work more on ${r.failed.join(', ')}.`;
  return r.pct >= 90 ? (hi ? 'बहुत बढ़िया, ऐसे ही आगे बढ़ें।' : 'Excellent work, keep it up.') : r.pct >= 75 ? (hi ? 'बहुत अच्छा काम।' : 'Very good work.') : r.pct >= 60 ? (hi ? 'अच्छा प्रयास, और बेहतर कर सकते हैं।' : 'Good effort, can do even better.') : hi ? 'पास हैं, पर रोज़ अभ्यास ज़रूरी है।' : 'Has passed, but needs daily practice.';
}
export { n2 };
