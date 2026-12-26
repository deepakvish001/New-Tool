/** Staff haazri: attendance, month pay and balance. No page here. Money is in paise, hours in hundredths, dates yyyy-mm-dd, months yyyy-mm. */
import { entries, int, okDate, okId, newId, str } from '../utilities/_family-store';
import { dates, lastDay, shift, weekday } from '../utilities/_supply-core';

export { dates, lastDay, shift, weekday };
export type Kind = 'month' | 'day' | 'hour';
/** Present, absent, half day, paid leave, week off. */
export type Mark = 'P' | 'A' | 'H' | 'L' | 'W';
export const MARKS: Mark[] = ['P', 'A', 'H', 'L', 'W'];
export type Rule = '30' | 'month' | 'work';
export interface Rate {
  /** First month it counts; '' = from the beginning. */
  from: string;
  kind: Kind;
  pay: number;
  /** Hours of a full day. */
  hours: number;
  /** Overtime per hour; 0 = same as an hour of normal work. */
  ot: number;
}
export interface Staff {
  id: string;
  name: string;
  post: string;
  phone: string;
  rates: Rate[];
  /** Counted from this day. */
  start: string;
  end: string;
  /** Weekdays off, 0 = Sunday. */
  off: number[];
  /** Balance on the first day: above zero is still owed to the person, below zero is an old advance. */
  open: number;
}
export interface Day {
  s?: Mark;
  /** Hours worked, when paid by the hour and different from a full day. */
  h?: number;
  /** Overtime hours. */
  o?: number;
}
export type PayKind = 'salary' | 'advance' | 'bonus' | 'cut';
export const PAY_KINDS: PayKind[] = ['salary', 'advance', 'bonus', 'cut'];
export interface Pay {
  id: string;
  staff: string;
  date: string;
  amount: number;
  kind: PayKind;
  note: string;
}
export interface Data {
  shop: string;
  rule: Rule;
  /** Monthly staff: a day without a mark counts as present or as absent. */
  blank: 'P' | 'A';
  staff: Staff[];
  days: Record<string, Record<string, Day>>;
  pays: Pay[];
}
export const empty = (): Data => ({ shop: '', rule: 'month', blank: 'P', staff: [], days: {}, pays: [] });

export function rateOn(s: Staff, month: string): Rate {
  let r = s.rates[0];
  for (const x of s.rates) if (x.from <= month) r = x;
  return r;
}
export const inside = (s: Staff, date: string) => date >= s.start && (!s.end || date <= s.end);
/** The mark that counts on a day, and whether somebody set it. Null = not marked and nothing assumed. */
export function markOn(d: Data, s: Staff, date: string, today: string): { m: Mark | null; set: boolean } {
  const x = d.days[s.id]?.[date]?.s;
  if (x) return { m: x, set: true };
  if (!inside(s, date)) return { m: null, set: false };
  if (s.off.includes(weekday(date))) return { m: 'W', set: false };
  if (date >= today || rateOn(s, date.slice(0, 7)).kind !== 'month') return { m: null, set: false };
  return { m: d.blank, set: false };
}
/** The pay of one full day and one hour, not rounded. */
export function unit(d: Data, s: Staff, month: string): { day: number; hour: number; base: number; ot: number } {
  const r = rateOn(s, month);
  let base = 1;
  if (r.kind === 'month') base = d.rule === '30' ? 30 : d.rule === 'month' ? lastDay(month) : dates(month).filter((x) => !s.off.includes(weekday(x))).length || 1;
  const day = r.kind === 'hour' ? (r.pay * r.hours) / 100 : r.pay / base;
  const hour = r.kind === 'hour' ? r.pay : day / (r.hours / 100);
  return { day, hour, base, ot: r.ot || hour };
}
export interface Sheet {
  month: string;
  kind: Kind;
  rate: Rate;
  base: number;
  perDay: number;
  otRate: number;
  P: number;
  A: number;
  H: number;
  L: number;
  W: number;
  /** Past days of monthly staff without a mark. */
  blank: number;
  /** Worked on a weekly day off. */
  extra: number;
  hours: number;
  ot: number;
  /** Days that are cut or paid, halves count. */
  lost: number;
  paidDays: number;
  /** How the monthly pay was found: the whole pay minus cuts, or the days that count times the pay of a day. */
  way: 'cut' | 'days';
  basic: number;
  extraPay: number;
  otPay: number;
  bonus: number;
  cut: number;
  earned: number;
  pays: Pay[];
  paid: number;
  before: number;
  total: number;
  /** Counted up to this day. */
  until: string;
  open: boolean;
}
const rupee = (p: number) => Math.round(p / 100) * 100;
function sums(d: Data, s: Staff, month: string, today: string): Omit<Sheet, 'before' | 'total'> {
  const r = rateOn(s, month);
  const u = unit(d, s, month);
  const all = dates(month);
  const last = all[all.length - 1];
  const until = last <= today ? last : today < all[0] ? '' : today;
  const n = { P: 0, A: 0, H: 0, L: 0, W: 0 };
  let blank = 0;
  let extra = 0;
  let hours = 0;
  let ot = 0;
  let lost = 0;
  let paidDays = 0;
  for (const date of all) {
    const x = d.days[s.id]?.[date];
    ot += x?.o ?? 0;
    const { m, set } = markOn(d, s, date, today);
    if (!m || (!set && date > until)) continue;
    n[m]++;
    if (!set && m !== 'W') blank++;
    const offDay = s.off.includes(weekday(date));
    if (r.kind === 'hour') {
      hours += m === 'P' ? (x?.h ?? r.hours) : m === 'H' ? (x?.h ?? r.hours / 2) : m === 'L' ? r.hours : 0;
      continue;
    }
    const worth = m === 'P' || m === 'L' ? 1 : m === 'H' ? 0.5 : 0;
    if (r.kind === 'day') {
      paidDays += worth;
      continue;
    }
    if (offDay && (m === 'P' || m === 'H')) {
      // The weekly day off is part of the monthly pay already, so work on it comes on top.
      extra += worth;
      if (d.rule !== 'work') paidDays += 1;
    } else if (m === 'W') {
      if (!offDay || d.rule !== 'work') paidDays += 1;
    } else {
      paidDays += worth;
      lost += 1 - worth;
    }
  }
  let basic = 0;
  let way: Sheet['way'] = 'days';
  if (r.kind === 'hour') basic = (hours * r.pay) / 100;
  else if (r.kind === 'day') basic = paidDays * r.pay;
  else {
    const whole = s.start <= all[0] && (!s.end || s.end >= last) && until === last;
    // A whole month gets the whole pay minus the days that were missed. Somebody who came or left in the month,
    // missed more than half of it, or whose month is still running gets the days that count.
    if (whole && lost <= u.base / 2) {
      way = 'cut';
      basic = r.pay - lost * u.day;
    } else basic = Math.min(r.pay, paidDays * u.day);
  }
  const pays = d.pays.filter((p) => p.staff === s.id && p.date.startsWith(month)).sort((a, b) => (a.date < b.date ? -1 : 1));
  const of = (k: PayKind[]) => pays.filter((p) => k.includes(p.kind)).reduce((a, p) => a + p.amount, 0);
  const out = { basic: rupee(Math.max(0, basic)), extraPay: rupee(extra * u.day), otPay: rupee((ot * u.ot) / 100), bonus: of(['bonus']), cut: of(['cut']) };
  return {
    month, kind: r.kind, rate: r, base: u.base, perDay: u.day, otRate: u.ot, ...n, blank, extra, hours, ot, lost, paidDays, way, ...out,
    earned: out.basic + out.extraPay + out.otPay + out.bonus - out.cut, pays, paid: of(['salary', 'advance']), until, open: until !== last,
  };
}
export function firstMonth(d: Data, s: Staff): string {
  const all = [s.start, ...Object.keys(d.days[s.id] ?? {}), ...d.pays.filter((p) => p.staff === s.id).map((p) => p.date)];
  return all.reduce((a, b) => (b < a ? b : a)).slice(0, 7);
}
export function sheet(d: Data, s: Staff, month: string, today: string): Sheet {
  let before = s.open;
  for (let m = firstMonth(d, s), i = 0; m < month && i < 1200; m = shift(m, 1), i++) {
    const x = sums(d, s, m, today);
    before += x.earned - x.paid;
  }
  const x = sums(d, s, month, today);
  return { ...x, before, total: before + x.earned - x.paid };
}
export function setDay(d: Data, id: string, date: string, day: Day) {
  const list = (d.days[id] ??= {});
  const out: Day = {};
  if (day.s) out.s = day.s;
  if (day.h !== undefined && (day.s === 'P' || day.s === 'H')) out.h = day.h;
  if (day.o) out.o = day.o;
  if (Object.keys(out).length) list[date] = out;
  else delete list[date];
}

/** Everything is checked field by field, so a damaged or old file can not break the page. */
export function clean(j: any): Data {
  const out = empty();
  out.shop = str(j?.shop, 80);
  if (['30', 'month', 'work'].includes(j?.rule)) out.rule = j.rule;
  if (j?.blank === 'A') out.blank = 'A';
  for (const x of Array.isArray(j?.staff) ? j.staff : []) {
    if (!okId(x?.id) || out.staff.some((s) => s.id === x.id)) continue;
    const rates: Rate[] = (Array.isArray(x.rates) ? x.rates : [])
      .filter((r: any) => r && typeof r === 'object')
      .map((r: any) => ({ from: /^20\d\d-(0[1-9]|1[0-2])$/.test(r.from) ? r.from : '', kind: ['day', 'hour'].includes(r.kind) ? r.kind : 'month', pay: int(r.pay, 1e10), hours: int(r.hours, 2400, 1) || 800, ot: int(r.ot, 1e9) }))
      .sort((a: Rate, b: Rate) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0));
    if (!rates.length) continue;
    rates[0].from = '';
    out.staff.push({
      id: x.id, name: str(x.name, 40).trim() || '?', post: str(x.post, 40), phone: str(x.phone, 20), rates, start: okDate(x.start) ? x.start : '2026-01-01', end: okDate(x.end) ? x.end : '',
      off: (Array.isArray(x.off) ? x.off : []).filter((n: any, i: number, l: any[]) => Number.isInteger(n) && n >= 0 && n < 7 && l.indexOf(n) === i), open: int(x.open, 1e10, -1e10),
    });
  }
  for (const s of out.staff) {
    const list: Record<string, Day> = {};
    for (const [date, v] of entries(Object.fromEntries(entries(j.days))[s.id])) {
      if (!okDate(date) || !v || typeof v !== 'object') continue;
      const day: Day = {};
      if (MARKS.includes(v.s)) day.s = v.s;
      if (typeof v.h === 'number') day.h = int(v.h, 2400);
      if (int(v.o, 2400, 1)) day.o = int(v.o, 2400, 1);
      if (day.s || day.o) list[date] = day;
    }
    out.days[s.id] = list;
  }
  for (const p of Array.isArray(j?.pays) ? j.pays : [])
    if (int(p?.amount, 1e10, 1) && okDate(p.date) && out.staff.some((s) => s.id === p.staff)) out.pays.push({ id: okId(p.id) ? p.id : newId(), staff: p.staff, date: p.date, amount: int(p.amount, 1e10, 1), kind: PAY_KINDS.includes(p.kind) ? p.kind : 'salary', note: str(p.note, 60) });
  return out;
}
