/** Group expenses: the sums and the stored data. No page here. Money is in whole paise (or cents), so nothing gets lost by rounding. */
import { allocate } from '../business/_kit-shop-core';
import { entries, int, newId, okDate, okId, str } from './_family-store';

export type Mode = 'equal' | 'share' | 'exact' | 'percent';
export const MODES: Mode[] = ['equal', 'share', 'exact', 'percent'];
export const CATS = ['food', 'travel', 'stay', 'grocery', 'rent', 'bills', 'shopping', 'fun', 'other'] as const;
export type Cat = (typeof CATS)[number];
export interface Person {
  id: string;
  name: string;
  vpa: string;
  phone: string;
  at: number;
  gone?: boolean;
}
export interface Entry {
  id: string;
  /** Time of the last change; the newer one wins when two copies are put together. */
  at: number;
  gone?: boolean;
  kind: 'spend' | 'back';
  what: string;
  cat: Cat;
  date: string;
  total: number;
  /** person -> amount paid */
  paid: Record<string, number>;
  mode: Mode;
  /** person -> 1 (equal), hundredths of a share, amount, or hundredths of a percent */
  split: Record<string, number>;
}
export interface Group {
  id: string;
  name: string;
  cur: string;
  at: number;
  people: Person[];
  items: Entry[];
}
export interface Data {
  groups: Group[];
}
export const MAX = 1e12;
export const sum = (l: number[]) => l.reduce((a, b) => a + b, 0);
export const people = (g: Group) => g.people.filter((p) => !p.gone);
export const items = (g: Group) => g.items.filter((e) => !e.gone).sort((a, b) => (a.date === b.date ? b.at - a.at : a.date < b.date ? 1 : -1));

/** What each person has to carry of an entry. The parts always add up to the total. */
export function owed(e: Entry): Record<string, number> {
  const ids = Object.keys(e.split).filter((i) => e.split[i] > 0).sort();
  if (e.mode === 'exact') return Object.fromEntries(ids.map((i) => [i, e.split[i]]));
  const parts = allocate(e.total, ids.map((i) => (e.mode === 'equal' ? 1 : e.split[i])));
  return Object.fromEntries(ids.map((i, n) => [i, parts[n]]));
}
export interface Line {
  id: string;
  paid: number;
  share: number;
  /** What was paid back to others minus what was received. */
  back: number;
  /** Above zero: gets money. Below zero: has to pay. */
  net: number;
}
export function balances(g: Group): Line[] {
  const by = new Map(g.people.map((p) => [p.id, { id: p.id, paid: 0, share: 0, back: 0, net: 0 }]));
  for (const e of items(g)) {
    const o = owed(e);
    for (const [i, v] of Object.entries(e.paid)) {
      const l = by.get(i);
      if (l) e.kind === 'back' ? (l.back += v) : (l.paid += v), (l.net += v);
    }
    for (const [i, v] of Object.entries(o)) {
      const l = by.get(i);
      if (l) e.kind === 'back' ? (l.back -= v) : (l.share += v), (l.net -= v);
    }
  }
  return g.people.map((p) => by.get(p.id)!).filter((l) => !g.people.find((p) => p.id === l.id)!.gone || l.net);
}

export interface Pay {
  from: string;
  to: string;
  amount: number;
}
/** Inside one group of people whose balances add up to zero: the largest debt to the largest credit, at most n - 1 payments. */
function greedy(list: { id: string; net: number }[]): Pay[] {
  const out: Pay[] = [];
  const l = list.filter((x) => x.net).map((x) => ({ ...x }));
  while (l.length > 1) {
    l.sort((a, b) => a.net - b.net || (a.id < b.id ? -1 : 1));
    const [a, b] = [l[0], l[l.length - 1]];
    if (a.net >= 0 || b.net <= 0) break;
    const amount = Math.min(-a.net, b.net);
    out.push({ from: a.id, to: b.id, amount });
    a.net += amount;
    b.net -= amount;
    for (let i = l.length - 1; i >= 0; i--) if (!l[i].net) l.splice(i, 1);
  }
  return out;
}
/** Up to this many people with an open balance the smallest possible number of payments is found for certain. */
export const EXACT = 16;
export function settle(list: { id: string; net: number }[]): Pay[] {
  const l = list.filter((x) => x.net);
  const n = l.length;
  if (n < 3 || n > EXACT) return greedy(l);
  // Every subset that adds up to zero on its own saves one payment, so find the split into the most such subsets.
  const full = (1 << n) - 1;
  const total = new Float64Array(full + 1);
  const best = new Int8Array(full + 1);
  const from = new Int8Array(full + 1);
  for (let m = 1; m <= full; m++) {
    const low = 31 - Math.clz32(m & -m);
    total[m] = total[m & (m - 1)] + l[low].net;
    let top = -1;
    for (let i = 0; i < n; i++) if (m & (1 << i) && best[m ^ (1 << i)] > top) (top = best[m ^ (1 << i)]), (from[m] = i);
    best[m] = top + (total[m] === 0 ? 1 : 0);
  }
  const out: Pay[] = [];
  let part: typeof l = [];
  for (let m = full; m; m ^= 1 << from[m]) {
    if (total[m] === 0 && part.length) {
      out.push(...greedy(part));
      part = [];
    }
    part.push(l[from[m]]);
  }
  return [...out, ...greedy(part)];
}

/** Null when the entry can be saved, otherwise what is wrong with it. */
export function problem(e: Entry): string | null {
  if (!(e.total > 0)) return 'Enter the amount.';
  if (e.total > MAX) return 'This amount is too large.';
  if (!okDate(e.date)) return 'Choose the date.';
  if (sum(Object.values(e.paid)) !== e.total) return 'What the people paid does not add up to the amount.';
  const parts = Object.values(e.split).filter((v) => v > 0);
  if (!parts.length) return 'Choose for whom it was.';
  if (e.mode === 'exact' && sum(parts) !== e.total) return 'The amounts of the people do not add up to the total.';
  if (e.mode === 'percent' && sum(parts) !== 10000) return 'The percentages do not add up to 100.';
  return null;
}

// ---------------------------------------------------------------------------
// Stored data
// ---------------------------------------------------------------------------
const nums = (v: unknown, ok: Set<string>) => {
  const out: Record<string, number> = {};
  for (const [i, n] of entries(v)) if (ok.has(i) && int(n, MAX, 1)) out[i] = int(n, MAX, 1);
  return out;
};
export function cleanGroup(x: any): Group | null {
  if (!okId(x?.id)) return null;
  const g: Group = { id: x.id, name: str(x.name, 60) || '?', cur: /^[A-Z]{3}$/.test(x.cur) ? x.cur : 'INR', at: int(x.at, 1e14), people: [], items: [] };
  for (const p of Array.isArray(x.people) ? x.people.slice(0, 200) : [])
    if (okId(p?.id) && !g.people.some((q) => q.id === p.id)) g.people.push({ id: p.id, name: str(p.name, 40).trim() || '?', vpa: str(p.vpa, 100), phone: str(p.phone, 20), at: int(p.at, 1e14), ...(p.gone === true ? { gone: true } : {}) });
  const ok = new Set(g.people.map((p) => p.id));
  for (const e of Array.isArray(x.items) ? x.items : []) {
    if (!okId(e?.id) || g.items.some((q) => q.id === e.id)) continue;
    const c: Entry = {
      id: e.id, at: int(e.at, 1e14), kind: e.kind === 'back' ? 'back' : 'spend', what: str(e.what, 80), cat: CATS.includes(e.cat) ? e.cat : 'other', date: okDate(e.date) ? e.date : '2000-01-01',
      total: int(e.total, MAX, 1), paid: nums(e.paid, ok), mode: MODES.includes(e.mode) ? e.mode : 'equal', split: nums(e.split, ok), ...(e.gone === true ? { gone: true } : {}),
    };
    // An entry that does not add up would leave a balance that never becomes zero.
    if (c.gone || !problem(c)) g.items.push(c);
  }
  return g;
}
export function clean(j: any): Data {
  const out: Data = { groups: [] };
  for (const x of Array.isArray(j?.groups) ? j.groups : []) {
    const g = cleanGroup(x);
    if (g && !out.groups.some((q) => q.id === g.id)) out.groups.push(g);
  }
  return out;
}
/** Put two copies of a group together: every person and entry once, the newer version of each. */
export function merge(a: Group, b: Group): { group: Group; added: number; changed: number } {
  let added = 0;
  let changed = 0;
  const join = <T extends { id: string; at: number }>(x: T[], y: T[], count: boolean): T[] => {
    const by = new Map(x.map((v) => [v.id, v]));
    for (const v of y) {
      const old = by.get(v.id);
      if (!old) {
        by.set(v.id, v);
        if (count && !(v as any).gone) added++;
      } else if (v.at > old.at) {
        by.set(v.id, v);
        if (count) changed++;
      }
    }
    return [...by.values()];
  };
  const head = b.at > a.at ? b : a;
  return { group: { ...a, name: head.name, cur: head.cur, at: head.at, people: join(a.people, b.people, false), items: join(a.items, b.items, true) }, added, changed };
}
export const person = (name: string): Person => ({ id: newId(), name, vpa: '', phone: '', at: Date.now() });
