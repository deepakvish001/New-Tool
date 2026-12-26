/** Attendance: what is stored and the sums. One record for each class and month. */
import { daysIn, okMonth, str, weekday, two, type School, type Student } from './_school-core';

/** Present, absent, leave, half day, holiday for one person; "." = not marked. */
export type Code = 'P' | 'A' | 'L' | 'F' | 'H' | '.';
export const CODES: Code[] = ['P', 'A', 'L', 'F', 'H'];
export interface MonthBook {
  /** Holidays of the whole class: day -> name. */
  off: Record<string, string>;
  /** Weekly days off that were worked: day numbers. */
  open: number[];
  /** Person -> one letter for each day. */
  marks: Record<string, string>;
}
export interface AttRules {
  /** Weekdays without school, 0 = Sunday. */
  weekly: number[];
  /** Second and fourth Saturday are off. */
  sat24: boolean;
  /** Leave counts as a day missed (true) or is left out of the sum. */
  leave: boolean;
  /** Mark students below this percent. */
  low: number;
}
export const defaultAtt = (): AttRules => ({ weekly: [0], sat24: false, leave: true, low: 75 });
export function cleanAtt(x: any): AttRules {
  const d = defaultAtt();
  if (!x || typeof x !== 'object') return d;
  return {
    weekly: Array.isArray(x.weekly) ? x.weekly.filter((n: any) => Number.isInteger(n) && n >= 0 && n < 7) : d.weekly,
    sat24: x.sat24 === true, leave: x.leave !== false, low: typeof x.low === 'number' && x.low >= 0 && x.low <= 100 ? x.low : 75,
  };
}
export const attKey = (cls: string, month: string) => `att|${month}|${cls}`;
export function cleanMonth(x: any, month: string): MonthBook {
  const n = daysIn(month);
  const day = (d: unknown) => Number.isInteger(Number(d)) && Number(d) >= 1 && Number(d) <= n;
  const out: MonthBook = { off: {}, open: [], marks: {} };
  if (!x || typeof x !== 'object') return out;
  for (const [d, t] of Object.entries(x.off && typeof x.off === 'object' ? x.off : {})) if (day(d)) out.off[String(Number(d))] = str(t, 40);
  if (Array.isArray(x.open)) out.open = x.open.filter(day).map(Number);
  for (const [id, t] of Object.entries(x.marks && typeof x.marks === 'object' ? x.marks : {})) if (typeof t === 'string' && /^[PALFH.]*$/.test(t) && !['__proto__', 'constructor'].includes(id)) out.marks[id] = t.slice(0, n).padEnd(n, '.');
  return out;
}
export const weeklyOff = (r: AttRules, month: string, day: number) => {
  const wd = weekday(month, day);
  const nth = Math.ceil(day / 7);
  return r.weekly.includes(wd) || (r.sat24 && wd === 6 && (nth === 2 || nth === 4));
};
/** Why there is no school on this day: '' = a school day, otherwise the name of the holiday, or "-" for the weekly day off. */
export const closed = (r: AttRules, b: MonthBook, month: string, day: number): string => {
  if (String(day) in b.off) return b.off[String(day)] || '-';
  return weeklyOff(r, month, day) && !b.open.includes(day) ? '-' : '';
};
export const markAt = (b: MonthBook, id: string, day: number): Code => ((b.marks[id]?.[day - 1] as Code) ?? '.');
export function put(b: MonthBook, id: string, day: number, c: Code, n: number) {
  const t = (b.marks[id] ?? '').padEnd(n, '.');
  const next = t.slice(0, day - 1) + c + t.slice(day);
  if (/^\.*$/.test(next)) delete b.marks[id];
  else b.marks[id] = next;
}
export interface Sum {
  p: number;
  a: number;
  l: number;
  f: number;
  /** Days present, half days as 0.5. */
  got: number;
  /** Days that count. */
  of: number;
}
export const noSum = (): Sum => ({ p: 0, a: 0, l: 0, f: 0, got: 0, of: 0 });
export function sum(r: AttRules, b: MonthBook, month: string, id: string): Sum {
  const s = noSum();
  const n = daysIn(month);
  for (let d = 1; d <= n; d++) {
    const c = markAt(b, id, d);
    if (c === '.' || c === 'H' || closed(r, b, month, d)) continue;
    if (c === 'P') s.p++;
    else if (c === 'A') s.a++;
    else if (c === 'L') s.l++;
    else s.f++;
  }
  s.got = s.p + s.f / 2;
  s.of = s.p + s.a + s.f + (r.leave ? s.l : 0);
  return s;
}
export const plus = (a: Sum, b: Sum): Sum => ({ p: a.p + b.p, a: a.a + b.a, l: a.l + b.l, f: a.f + b.f, got: a.got + b.got, of: a.of + b.of });
export const pct = (s: Sum) => (s.of ? (s.got * 100) / s.of : NaN);
/** All stored months of a class within a session. */
export function months(school: School, cls: string, inside: string[]): [string, MonthBook][] {
  return inside.filter((m) => okMonth(m) && school.get(attKey(cls, m))).map((m) => [m, cleanMonth(school.get(attKey(cls, m)), m)]);
}
/** The days of these students in the session, from every register they stand in: somebody may have changed the section. */
export function sessionSums(school: School, inside: string[], r: AttRules, list: Student[], without = ''): Map<string, Sum> {
  const out = new Map(list.map((s) => [s.id, noSum()]));
  for (const k of school.keys('att|')) {
    const m = k.split('|')[1];
    if (k === without || !okMonth(m) || !inside.includes(m)) continue;
    const marks = (school.get(k) as any)?.marks;
    const here = marks && typeof marks === 'object' ? list.filter((s) => s.id in marks) : [];
    if (!here.length) continue;
    const b = cleanMonth(school.get(k), m);
    for (const s of here) out.set(s.id, plus(out.get(s.id)!, sum(r, b, m, s.id)));
  }
  return out;
}
/** Everybody with a mark in one of the registers of a class. */
export function inRegister(school: School, cls: string): Set<string> {
  return new Set(school.keys('att|').filter((k) => k.slice(12) === cls).flatMap((k) => {
    const marks = (school.get(k) as any)?.marks;
    return marks && typeof marks === 'object' ? Object.keys(marks) : [];
  }));
}
export const dayIso = (month: string, day: number) => `${month}-${two(day)}`;
