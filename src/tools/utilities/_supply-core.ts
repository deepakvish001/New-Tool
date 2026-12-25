/** Doodh hisab: the sums and the stored data. No page here. Money is in paise, dates are yyyy-mm-dd, months yyyy-mm. */
export type Kind = 'milk' | 'paper' | 'water' | 'tiffin' | 'help' | 'cook' | 'own';
export const KINDS: Kind[] = ['milk', 'paper', 'water', 'tiffin', 'help', 'cook', 'own'];
export interface Rate {
  /** First day it counts; '' = from the beginning. */
  from: string;
  /** Usual quantity on a day. Always 1 for monthly pay. */
  qty: number;
  /** Per unit, or for a whole month when the item is paid by the month. */
  rate: number;
  /** Other rate on Sundays, for newspapers. */
  sunday?: number;
}
export interface Item {
  id: string;
  kind: Kind;
  name: string;
  unit: string;
  pay: 'day' | 'month';
  rates: Rate[];
  /** First day with this supplier. */
  start: string;
  /** Last day; '' = still running. */
  end: string;
  /** Weekdays on which it comes, 0 = Sunday. */
  days: number[];
  /** Monthly pay: days off that are not cut. */
  leave: number;
  step: number;
  person: string;
  phone: string;
}
export interface Extra {
  name: string;
  amount: number;
}
export interface Day {
  /** Quantity taken, when it is not the usual one. */
  q?: number;
  extras?: Extra[];
}
export interface Pay {
  id: string;
  item: string;
  date: string;
  amount: number;
  advance: boolean;
}
export interface Data {
  items: Item[];
  /** item id -> date -> what was different */
  days: Record<string, Record<string, Day>>;
  pays: Pay[];
}
export const empty = (): Data => ({ items: [], days: {}, pays: [] });
export const newId = () => `${Date.now().toString(36)}${Math.floor(Math.random() * 46656).toString(36)}`;

const two = (n: number) => String(n).padStart(2, '0');
export const lastDay = (month: string) => new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7), 0)).getUTCDate();
export const dates = (month: string) => Array.from({ length: lastDay(month) }, (_, i) => `${month}-${two(i + 1)}`);
export const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();
export function shift(month: string, n: number): string {
  const d = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7) - 1 + n, 1));
  return `${d.getUTCFullYear()}-${two(d.getUTCMonth() + 1)}`;
}
/** A real date from 2000 to 2100. A half-typed year such as 0202 would mean 1800 years of milk. */
export const okDate = (s: unknown): s is string => typeof s === 'string' && /^(20\d\d|2100)-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;

export function rateOn(i: Item, date: string): Rate {
  let r = i.rates[0];
  for (const x of i.rates) if (x.from <= date) r = x;
  return r;
}
/** Does it normally come on this day? */
export const comes = (i: Item, date: string) => date >= i.start && (!i.end || date <= i.end) && i.days.includes(weekday(date));
export function taken(d: Data, i: Item, date: string): number {
  const q = d.days[i.id]?.[date]?.q;
  return q ?? (comes(i, date) ? rateOn(i, date).qty : 0);
}

export interface Group {
  qty: number;
  rate: number;
  days: number;
  amount: number;
}
export interface Bill {
  month: string;
  /** Last day counted. */
  until: string;
  groups: Group[];
  /** Total quantity (or days worked). */
  quantity: number;
  /** Dates on which it should have come but did not. */
  none: string[];
  extras: (Extra & { date: string })[];
  pays: Pay[];
  /** Monthly pay before cuts, days off (halves count) and what was cut for them. */
  monthly: number;
  off: number;
  cut: number;
  supply: number;
  extra: number;
  paid: number;
  /** To pay from earlier months; below zero = paid in advance. */
  before: number;
  total: number;
}
function amounts(d: Data, i: Item, month: string, today: string) {
  const all = dates(month);
  // The pay of a month counts as a whole; other things only up to today.
  const until = i.pay === 'month' || all[all.length - 1] <= today ? all[all.length - 1] : today;
  const groups = new Map<string, Group>();
  const none: string[] = [];
  const extras: Bill['extras'] = [];
  let quantity = 0;
  let monthly = 0;
  let off = 0;
  let cut = 0;
  let free = i.leave;
  for (const date of all) {
    const day = d.days[i.id]?.[date];
    for (const x of day?.extras ?? []) extras.push({ ...x, date });
    if (date > until) continue;
    const r = rateOn(i, date);
    const q = taken(d, i, date);
    const should = comes(i, date);
    if (should && !q) none.push(date);
    quantity += q;
    if (i.pay === 'month') {
      const one = r.rate / all.length;
      const inside = date >= i.start && (!i.end || date <= i.end);
      if (inside) monthly += one; // a weekly day off is part of the pay
      const miss = should ? Math.max(0, 1 - q) : 0;
      if (miss) {
        off += miss;
        const left = Math.max(0, miss - free);
        free = Math.max(0, free - miss);
        cut += left * one;
      }
      const more = Math.max(0, q - (should ? 1 : 0));
      if (more) {
        const g = groups.get('more') ?? { qty: 0, rate: Math.round(one), days: 0, amount: 0 };
        g.qty += more;
        g.days++;
        g.amount += more * one;
        groups.set('more', g);
      }
    } else if (q) {
      const rate = r.sunday !== undefined && weekday(date) === 0 ? r.sunday : r.rate;
      const key = `${q}|${rate}`;
      const g = groups.get(key) ?? { qty: q, rate, days: 0, amount: 0 };
      g.days++;
      g.amount += Math.round(q * rate);
      groups.set(key, g);
    }
  }
  for (const g of groups.values()) g.amount = Math.round(g.amount);
  monthly = Math.round(monthly);
  cut = Math.round(cut);
  const list = [...groups.values()];
  const supply = list.reduce((a, g) => a + g.amount, 0) + monthly - cut;
  const extra = extras.reduce((a, x) => a + x.amount, 0);
  const pays = d.pays.filter((p) => p.item === i.id && p.date.startsWith(month)).sort((a, b) => (a.date < b.date ? -1 : 1));
  return { month, until, groups: list, quantity: Math.round(quantity * 1000) / 1000, none, extras, pays, monthly, off: Math.round(off * 100) / 100, cut, supply, extra, paid: pays.reduce((a, p) => a + p.amount, 0) };
}
/** The first month with anything in it. */
export function firstMonth(d: Data, i: Item): string {
  const all = [i.start, ...Object.keys(d.days[i.id] ?? {}), ...d.pays.filter((p) => p.item === i.id).map((p) => p.date)];
  return all.reduce((a, b) => (b < a ? b : a)).slice(0, 7);
}
export function bill(d: Data, i: Item, month: string, today: string): Bill {
  let before = 0;
  for (let m = firstMonth(d, i), n = 0; m < month && n < 1200; m = shift(m, 1), n++) {
    if (m > today.slice(0, 7)) break;
    const a = amounts(d, i, m, today);
    before += a.supply + a.extra - a.paid;
  }
  const a = month > today.slice(0, 7) && i.pay === 'month' ? { ...amounts(d, i, month, today), monthly: 0, supply: 0, cut: 0, off: 0, groups: [] } : amounts(d, i, month, today);
  return { ...a, before, total: before + a.supply + a.extra - a.paid };
}

/** Drop what says nothing, so the saved data stays small. */
export function setDay(d: Data, i: Item, date: string, day: Day) {
  const list = (d.days[i.id] ??= {});
  const usual = comes(i, date) ? rateOn(i, date).qty : 0;
  const out: Day = {};
  if (day.q !== undefined && day.q !== usual) out.q = Math.max(0, Math.round(day.q * 1000) / 1000);
  if (day.extras?.length) out.extras = day.extras;
  if (out.q === undefined && !out.extras) delete list[date];
  else list[date] = out;
}

// ---------------------------------------------------------------------------
// Backup
// ---------------------------------------------------------------------------
const APP = 'tuloza-daily-supply';
export const toBackup = (d: Data) => JSON.stringify({ app: APP, version: 1, savedAt: new Date().toISOString(), ...d });
const str = (v: unknown, max = 60) => (typeof v === 'string' ? v.slice(0, max) : '');
const num = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max ? v : 0);
/** Everything is checked field by field, so a damaged or edited file can not break the page. */
export function clean(j: any): Data {
  const out = empty();
  for (const x of Array.isArray(j?.items) ? j.items : []) {
    const id = str(x?.id, 40);
    if (!id || out.items.some((i) => i.id === id) || ['__proto__', 'constructor', 'prototype'].includes(id)) continue;
    const pay = x.pay === 'month' ? 'month' : 'day';
    const rates: Rate[] = (Array.isArray(x.rates) ? x.rates : [])
      .map((r: any) => ({ from: okDate(r?.from) ? r.from : '', qty: pay === 'month' ? 1 : num(r?.qty, 10000), rate: Math.round(num(r?.rate, 1e10)), ...(typeof r?.sunday === 'number' ? { sunday: Math.round(num(r.sunday, 1e10)) } : {}) }))
      .sort((a: Rate, b: Rate) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0));
    if (!rates.length) continue;
    rates[0].from = '';
    const days = (Array.isArray(x.days) ? x.days : []).filter((n: any) => Number.isInteger(n) && n >= 0 && n < 7);
    out.items.push({
      id, kind: KINDS.includes(x.kind) ? x.kind : 'own', name: str(x.name) || '?', unit: str(x.unit, 20), pay, rates,
      start: okDate(x.start) ? x.start : '2020-01-01', end: okDate(x.end) ? x.end : '', days: days.length ? days : [0, 1, 2, 3, 4, 5, 6],
      leave: num(x.leave, 31), step: num(x.step, 1000) || 1, person: str(x.person), phone: str(x.phone, 20),
    });
  }
  for (const i of out.items) {
    const src = Object.prototype.hasOwnProperty.call(j.days ?? {}, i.id) ? j.days[i.id] : {};
    const list: Record<string, Day> = {};
    for (const [date, v] of Object.entries<any>(src && typeof src === 'object' ? src : {})) {
      if (!okDate(date) || !v) continue;
      const day: Day = {};
      if (typeof v.q === 'number' && Number.isFinite(v.q) && v.q >= 0) day.q = num(v.q, 100000);
      const extras = (Array.isArray(v.extras) ? v.extras : []).map((e: any) => ({ name: str(e?.name), amount: Math.round(num(e?.amount, 1e10)) })).filter((e: Extra) => e.amount);
      if (extras.length) day.extras = extras;
      if (day.q !== undefined || day.extras) list[date] = day;
    }
    out.days[i.id] = list;
  }
  for (const p of Array.isArray(j?.pays) ? j.pays : []) {
    const amount = Math.round(num(p?.amount, 1e10));
    if (amount && okDate(p.date) && out.items.some((i) => i.id === p.item)) out.pays.push({ id: str(p.id, 40) || newId(), item: p.item, date: p.date, amount, advance: !!p.advance });
  }
  return out;
}
export function parseBackup(text: string): Data & { savedAt: string } {
  let j: any;
  try {
    j = JSON.parse(text);
  } catch {
    throw new Error('This is not a readable backup file.');
  }
  if (j?.app !== APP) throw new Error('This file is not a backup of this tool.');
  if (j.version !== 1) throw new Error('This backup comes from a newer version of this tool. Reload the page and try again.');
  return { ...clean(j), savedAt: str(j.savedAt, 40) };
}
