/** The sums behind the pivot table. No DOM: runs in the worker. */
import { dateOf, numOf, text, ymd, type Cell } from './_sheets-cells';

export type Group = '' | 'day' | 'month' | 'quarter' | 'year' | 'fy' | 'fyq' | 'mon' | 'weekday';
export type Agg = 'sum' | 'count' | 'avg' | 'min' | 'max' | 'distinct';
export type Show = '' | 'all' | 'row' | 'col';
export interface PivotSpec {
  rows: { col: number; group: Group }[];
  cols: { col: number; group: Group }[];
  vals: { col: number; agg: Agg; show: Show }[];
  /** Only rows whose label is in `keep`. */
  filters: { col: number; group: Group; keep: string[] }[];
  sort: { by: 'label' | 'value'; desc: boolean; val: number };
  subtotals: boolean;
}
export interface Label {
  /** Key, text and what it is sorted by. */
  k: string;
  t: string;
  s: number | string;
}
export interface PivotRow {
  labels: string[];
  kind: 'row' | 'sub';
  /** One number per column key and value, then the totals of the row per value. null = nothing there. */
  cells: (number | null)[];
}
export interface PivotResult {
  cols: string[][];
  rows: PivotRow[];
  total: (number | null)[];
  used: number;
  /** Cells that should be numbers but are not. */
  notNumbers: number;
}

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const EMPTY = '(empty)';
const fyName = (y: number, m: number) => {
  const a = m >= 4 ? y : y - 1;
  return `${a}-${String((a + 1) % 100).padStart(2, '0')}`;
};
export function labelOf(c: Cell | undefined, group: Group): Label {
  const t = text(c).replace(/\s+/g, ' ').trim();
  if (!t) return { k: '', t: EMPTY, s: '\uffff' };
  if (group) {
    const d = dateOf(c);
    if (!Number.isFinite(d)) return { k: '?', t: '(not a date)', s: Infinity };
    const { y, m, d: day } = ymd(d);
    const two = (n: number) => String(n).padStart(2, '0');
    let r: [string, number];
    if (group === 'day') r = [`${two(day)}-${two(m)}-${y}`, d];
    else if (group === 'month') r = [`${MON[m - 1]} ${y}`, y * 12 + m];
    else if (group === 'quarter') r = [`${y} Q${Math.ceil(m / 3)} (${['Jan to Mar', 'Apr to Jun', 'Jul to Sep', 'Oct to Dec'][Math.ceil(m / 3) - 1]})`, y * 4 + Math.ceil(m / 3)];
    else if (group === 'year') r = [String(y), y];
    else if (group === 'fy') r = [`FY ${fyName(y, m)}`, m >= 4 ? y : y - 1];
    else if (group === 'fyq') {
      const q = Math.ceil(((m + 8) % 12 + 1) / 3);
      r = [`FY ${fyName(y, m)} Q${q} (${['Apr to Jun', 'Jul to Sep', 'Oct to Dec', 'Jan to Mar'][q - 1]})`, (m >= 4 ? y : y - 1) * 4 + q];
    } else if (group === 'mon') r = [MON[m - 1], (m + 8) % 12];
    else r = [DAYS[(d + 6) % 7], (d + 5) % 7];
    return { k: r[0], t: r[0], s: r[1] };
  }
  const n = numOf(c);
  if (Number.isFinite(n)) return { k: 'n' + n, t, s: n };
  const d = dateOf(c);
  if (Number.isFinite(d)) return { k: 'd' + d, t, s: d };
  return { k: t.toLowerCase(), t, s: t };
}
const names = new Intl.Collator('en-IN', { numeric: true, sensitivity: 'base' });
export const order = (a: Label, b: Label) => {
  if (typeof a.s === 'number' && typeof b.s === 'number') return a.s - b.s;
  if (typeof a.s === 'number') return -1;
  if (typeof b.s === 'number') return 1;
  return a.k === '' ? 1 : b.k === '' ? -1 : names.compare(a.s, b.s);
};

interface Acc {
  n: number;
  nums: number;
  sum: number;
  rest: number;
  min: number;
  max: number;
  set?: Set<string>;
}
const SEP = '\u0001';

export function pivot(data: Cell[][], p: PivotSpec, onProgress?: (f: number) => void): PivotResult {
  const nv = p.vals.length;
  const accs = new Map<string, Map<string, Acc[]>>();
  const labels = new Map<string, Label>();
  const rowKeys = new Map<string, Label[]>();
  const colKeys = new Map<string, Label[]>();
  const cache = [...p.rows, ...p.cols].map(() => new Map<Cell, Label>());
  const label = (i: number, c: Cell, g: Group) => {
    if (typeof c === 'object') return labelOf(c, g);
    let l = cache[i].get(c);
    if (!l) {
      l = labelOf(c, g);
      // The first way of writing is shown: "Pune" and "pune " are one group.
      const same = labels.get(`${i}${SEP}${l.k}`);
      if (same) l = same;
      else labels.set(`${i}${SEP}${l.k}`, l);
      if (cache[i].size < 200000) cache[i].set(c, l);
    }
    return l;
  };
  const keeps = p.filters.map((f) => ({ ...f, set: new Set(f.keep) }));
  let used = 0;
  const wrong = new Set<number>();
  const at = (r: string, c: string) => {
    let m = accs.get(r);
    if (!m) accs.set(r, (m = new Map()));
    let a = m.get(c);
    if (!a) m.set(c, (a = p.vals.map((v) => ({ n: 0, nums: 0, sum: 0, rest: 0, min: Infinity, max: -Infinity, set: v.agg === 'distinct' ? new Set<string>() : undefined }))));
    return a;
  };
  for (let i = 0; i < data.length; i++) {
    const row = data[i];
    if (i % 20000 === 0) onProgress?.(i / data.length);
    if (keeps.some((f) => !f.set.has(labelOf(row[f.col], f.group).k))) continue;
    used++;
    const rl = p.rows.map((f, k) => label(k, row[f.col] ?? '', f.group));
    const cl = p.cols.map((f, k) => label(p.rows.length + k, row[f.col] ?? '', f.group));
    const rk = rl.map((l) => l.k).join(SEP);
    const ck = cl.map((l) => l.k).join(SEP);
    if (!rowKeys.has(rk)) rowKeys.set(rk, rl);
    if (!colKeys.has(ck)) {
      colKeys.set(ck, cl);
      if (colKeys.size > 500) throw new Error('This gives more than 500 columns. Move that field to the rows, or group it by month or year.');
    }
    const spots = [at('R' + rk, ck), at('R' + rk, '*'), at('*', ck), at('*', '*')];
    if (p.subtotals || p.sort.by === 'value') for (let d = 1; d < rl.length; d++) {
      const s = 'S' + rl.slice(0, d).map((l) => l.k).join(SEP);
      spots.push(at(s, ck), at(s, '*'));
    }
    for (let v = 0; v < nv; v++) {
      const c = row[p.vals[v].col];
      const t = c === undefined || c === '' ? '' : text(c).trim();
      if (!t) continue;
      const num = numOf(c);
      const ok = Number.isFinite(num);
      if (!ok && p.vals[v].agg !== 'count' && p.vals[v].agg !== 'distinct') wrong.add(i);
      const low = p.vals[v].agg === 'distinct' ? (ok ? String(num) : t.toLowerCase()) : '';
      for (const s of spots) {
        const a = s[v];
        a.n++;
        if (a.set) a.set.add(low);
        else if (ok) {
          a.nums++;
          // Keeps the small part that is lost when paise are added to crores.
          const y = num - a.rest;
          const sum = a.sum + y;
          a.rest = sum - a.sum - y;
          a.sum = sum;
          if (num < a.min) a.min = num;
          if (num > a.max) a.max = num;
        }
      }
    }
  }
  const value = (a: Acc | undefined, v: number): number | null => {
    if (!a || !a.n) return null;
    const g = p.vals[v].agg;
    if (g === 'count') return a.n;
    if (g === 'distinct') return a.set!.size;
    if (!a.nums) return null;
    const x = g === 'sum' ? a.sum : g === 'avg' ? a.sum / a.nums : g === 'min' ? a.min : a.max;
    return Number(x.toPrecision(15));
  };
  const cks = [...colKeys].sort((a, b) => compare(a[1], b[1]));
  const line = (r: string): (number | null)[] => {
    const m = accs.get(r);
    const out: (number | null)[] = [];
    for (const [ck] of [...cks, ['*'] as [string]]) {
      const cell = m?.get(ck);
      for (let v = 0; v < nv; v++) {
        let x = value(cell?.[v], v);
        const show = p.vals[v].show;
        if (x !== null && show) {
          const base = value(show === 'all' ? accs.get('*')?.get('*')?.[v] : show === 'row' ? m?.get('*')?.[v] : accs.get('*')?.get(ck)?.[v], v);
          x = base ? x / base : null;
        }
        out.push(x);
      }
    }
    return out;
  };
  /** What a line or a group is sorted by: its own total, also when percentages are shown. */
  const weight = (r: string) => {
    const v = Math.min(p.sort.val, nv - 1);
    return value(accs.get(r)?.get('*')?.[v], v) ?? -Infinity;
  };
  const dir = p.sort.desc ? -1 : 1;
  const byLabel = (a: Label, b: Label) => {
    const o = order(a, b);
    return a.k === '' || b.k === '' ? o : p.sort.by === 'label' ? o * dir : o;
  };
  const lines = new Map([...rowKeys.keys()].map((k) => [k, line('R' + k)]));
  const subs = new Map<string, (number | null)[]>();
  const sub = (k: string) => {
    if (!subs.has(k)) subs.set(k, line('S' + k));
    return subs.get(k)!;
  };
  // Totals of the groups decide the order of the groups when sorting by value.
  const groupSum = new Map<string, number>();
  if (p.sort.by === 'value') for (const [k, ls] of rowKeys) for (let d = 1; d <= ls.length; d++) {
    const g = d === ls.length ? k : ls.slice(0, d).map((l) => l.k).join(SEP);
    if (!groupSum.has(g)) groupSum.set(g, weight((d === ls.length ? 'R' : 'S') + g));
  }
  const rks = [...rowKeys].sort((a, b) => {
    for (let d = 0; d < a[1].length; d++) {
      if (a[1][d].k === b[1][d].k) continue;
      if (p.sort.by === 'value') {
        const g = (x: [string, Label[]]) => groupSum.get(x[1].slice(0, d + 1).map((l) => l.k).join(SEP)) ?? -Infinity;
        const diff = g(a) - g(b);
        if (diff && !Number.isNaN(diff)) return diff * dir;
      }
      return byLabel(a[1][d], b[1][d]);
    }
    return 0;
  });
  const rows: PivotRow[] = [];
  rks.forEach(([k, ls], i) => {
    rows.push({ labels: ls.map((l) => l.t), kind: 'row', cells: lines.get(k)! });
    if (!p.subtotals) return;
    const next = rks[i + 1]?.[1];
    for (let d = ls.length - 1; d >= 1; d--) {
      const mine = ls.slice(0, d).map((l) => l.k).join(SEP);
      if (next && next.slice(0, d).map((l) => l.k).join(SEP) === mine) break;
      rows.push({ labels: ls.slice(0, d).map((l) => l.t), kind: 'sub', cells: sub(mine) });
    }
  });
  return { cols: cks.map(([, l]) => l.map((x) => x.t)), rows, total: line('*'), used, notNumbers: wrong.size };
}
const compare = (a: Label[], b: Label[]) => {
  for (let i = 0; i < a.length; i++) {
    const o = a[i].k === b[i].k ? 0 : order(a[i], b[i]);
    if (o) return o;
  }
  return 0;
};
/** The labels of a column with how often they come. */
export function distinct(data: Cell[][], col: number, group: Group): (Label & { n: number })[] {
  const m = new Map<string, Label & { n: number }>();
  for (const r of data) {
    const l = labelOf(r[col], group);
    const o = m.get(l.k);
    if (o) o.n++;
    else m.set(l.k, { ...l, n: 1 });
  }
  return [...m.values()].sort(order);
}
