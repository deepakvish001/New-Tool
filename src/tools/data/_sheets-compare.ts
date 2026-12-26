/** Finding added, removed and changed rows between two tables. No DOM: runs in the worker. */
import { dateOf, numOf, text, ymd, type Cell, type Table } from './_sheets-cells';

export interface Rules {
  spaces: boolean;
  caps: boolean;
  /** Numbers that differ by no more than this are the same. */
  near: number;
  zeros: boolean;
  /** +91 98765 00001, 098765 00001 and 9876500001 are one number. */
  phones: boolean;
}
export interface CompareSpec extends Rules {
  how: 'key' | 'row' | 'match';
  /** Key columns: positions in the old and the new table. */
  keys: [number, number][];
  /** Columns that are compared: old, new. */
  pairs: [number, number][];
}
export type State = 'same' | 'chg' | 'add' | 'del';
export interface Diff {
  s: State;
  /** Row in the old and the new table, -1 when missing. */
  a: number;
  b: number;
  /** Pairs that differ. */
  ch: number[];
}

/** Column names are the same when only capitals, spaces and signs differ. */
export const loose = (s: string) => s.toLowerCase().normalize('NFC').replace(/[\s._\-/:()]+/g, '');
export function pairUp(a: string[], b: string[]): { pairs: [number, number][]; onlyA: number[]; onlyB: number[] } {
  const free = new Map<string, number[]>();
  b.forEach((x, j) => free.set(loose(x), [...(free.get(loose(x)) ?? []), j]));
  const pairs: [number, number][] = [];
  const onlyA: number[] = [];
  a.forEach((x, i) => {
    const j = free.get(loose(x))?.shift();
    if (j === undefined) onlyA.push(i);
    else pairs.push([i, j]);
  });
  return { pairs, onlyA, onlyB: [...free.values()].flat().sort((x, y) => x - y) };
}

/** The ten digits of an Indian mobile number, or the text as it was. */
const tenDigits = (s: string) => (/^\s*(\(?\+?\s*91\)?[\s-]*|0091[\s-]*)?0?[6-9]\d{4}[\s-]?\d{5}\s*$/.test(s) ? s.replace(/\D/g, '').slice(-10) : s);
/** Text for looking up and comparing keys. */
export function keyText(c: Cell | undefined, r: Pick<Rules, 'spaces' | 'caps' | 'zeros' | 'phones'>): string {
  let t = text(c);
  if (r.phones && t.length > 9) t = tenDigits(t);
  if (typeof c === 'object' && c.d) {
    const d = ymd(c.v);
    t = `${d.y}-${d.m}-${d.d}`;
  } else if (typeof c === 'string') {
    const d = dateOf(c);
    if (Number.isFinite(d)) {
      const x = ymd(d);
      return `${x.y}-${x.m}-${x.d}`;
    }
  }
  if (r.spaces) t = t.replace(/[\s\u00a0\u200b]+/g, '');
  if (r.caps) t = t.toLowerCase();
  if (r.zeros && /^0+\d+$/.test(t)) t = t.replace(/^0+(?=\d)/, '');
  return t.normalize('NFC');
}
export function equal(a: Cell | undefined, b: Cell | undefined, r: Rules): boolean {
  if (a === b) return true;
  let s = text(a);
  let t = text(b);
  if (s === t) return true;
  if (r.phones && s.length > 9 && t.length > 9 && tenDigits(s) === tenDigits(t)) return true;
  const x = numOf(a);
  const y = numOf(b);
  if (Number.isFinite(x) && Number.isFinite(y)) {
    const d = Math.abs(x - y);
    // Whole numbers must match to the last digit: they can be account or bill numbers.
    return d <= r.near + (Number.isInteger(x) && Number.isInteger(y) ? 0 : Math.max(Math.abs(x), Math.abs(y)) * 1e-13);
  }
  if ((typeof a === 'object' && a.d) || (typeof b === 'object' && b.d)) {
    const p = dateOf(a);
    if (Number.isFinite(p) && p === dateOf(b)) return true;
  }
  if (r.spaces) {
    s = s.replace(/[\s\u00a0\u200b]+/g, ' ').trim();
    t = t.replace(/[\s\u00a0\u200b]+/g, ' ').trim();
  }
  if (r.caps) {
    s = s.toLowerCase();
    t = t.toLowerCase();
  }
  if (r.zeros && /^\d+$/.test(s) && /^\d+$/.test(t)) return s.replace(/^0+/, '') === t.replace(/^0+/, '');
  return s.normalize('NFC') === t.normalize('NFC');
}

export function compareTables(A: Table, B: Table, spec: CompareSpec, onProgress?: (f: number) => void): { list: Diff[]; twice: string[] } {
  const twice = new Set<string>();
  const diff = (a: number, b: number): Diff => {
    const ch: number[] = [];
    spec.pairs.forEach(([i, j], k) => {
      if (!equal(A.rows[a][i], B.rows[b][j], spec)) ch.push(k);
    });
    return { s: ch.length ? 'chg' : 'same', a, b, ch };
  };
  let matched: [number, number][] = [];
  const na = A.rows.length;
  const nb = B.rows.length;
  if (spec.how === 'key') {
    const key = (r: Cell[], side: 0 | 1) => spec.keys.map((k) => keyText(r[k[side]], spec)).join('\u0001');
    const where = new Map<string, number[]>();
    for (let i = 0; i < na; i++) {
      const k = key(A.rows[i], 0);
      const l = where.get(k);
      if (l) {
        l.push(i);
        if (k.replace(/\u0001/g, '')) twice.add(spec.keys.map((q) => text(A.rows[i][q[0]])).join(' '));
      } else where.set(k, [i]);
    }
    const seen = new Set<string>();
    for (let j = 0; j < nb; j++) {
      const k = key(B.rows[j], 1);
      if (seen.has(k) && k.replace(/\u0001/g, '')) twice.add(spec.keys.map((q) => text(B.rows[j][q[1]])).join(' '));
      seen.add(k);
      const i = where.get(k)?.shift();
      if (i !== undefined) matched.push([i, j]);
    }
  } else if (spec.how === 'row') matched = Array.from({ length: Math.min(na, nb) }, (_, i) => [i, i]);
  else matched = align(A, B, spec);

  // The order of the new table, with removed rows behind the row they stood after.
  const toB = new Int32Array(na).fill(-1);
  const toA = new Int32Array(nb).fill(-1);
  for (const [i, j] of matched) {
    toB[i] = j;
    toA[j] = i;
  }
  const gone = new Map<number, number[]>();
  let last = -1;
  for (let i = 0; i < na; i++) {
    if (toB[i] >= 0) last = toB[i];
    else gone.set(last, [...(gone.get(last) ?? []), i]);
  }
  const list: Diff[] = (gone.get(-1) ?? []).map((a) => ({ s: 'del' as const, a, b: -1, ch: [] }));
  for (let j = 0; j < nb; j++) {
    if (j % 5000 === 0) onProgress?.(j / nb);
    list.push(toA[j] >= 0 ? diff(toA[j], j) : { s: 'add', a: -1, b: j, ch: [] });
    for (const a of gone.get(j) ?? []) list.push({ s: 'del', a, b: -1, ch: [] });
  }
  return { list, twice: [...twice] };
}

/** Without a key: equal rows are found first, then the rows between them are matched by how alike they are. */
function align(A: Table, B: Table, spec: CompareSpec): [number, number][] {
  const line = (r: Cell[], side: 0 | 1) => spec.pairs.map((p) => {
    let c: Cell | undefined = r[p[side]];
    if (spec.phones && c !== undefined && text(c).length > 9) c = typeof c === 'object' && c.d ? c : tenDigits(text(c));
    const n = numOf(c);
    return Number.isFinite(n) ? String(Number.isInteger(n) ? n : Number(n.toPrecision(12))) : keyText(c, spec);
  }).join('\u0001');
  const ha = A.rows.map((r) => line(r, 0));
  const hb = B.rows.map((r) => line(r, 1));
  const out: [number, number][] = [];
  const work: [number, number, number, number][] = [[0, ha.length, 0, hb.length]];
  while (work.length) {
    let [a0, a1, b0, b1] = work.pop()!;
    while (a0 < a1 && b0 < b1 && ha[a0] === hb[b0]) out.push([a0++, b0++]);
    while (a0 < a1 && b0 < b1 && ha[a1 - 1] === hb[b1 - 1]) out.push([--a1, --b1]);
    if (a0 >= a1 || b0 >= b1) continue;
    // Rows that come once in both parts are safe anchors.
    const count = new Map<string, [number, number, number, number]>();
    for (let i = a0; i < a1; i++) {
      const c = count.get(ha[i]);
      if (c) c[0]++;
      else count.set(ha[i], [1, 0, i, -1]);
    }
    for (let j = b0; j < b1; j++) {
      const c = count.get(hb[j]);
      if (c) {
        c[1]++;
        c[3] = j;
      }
    }
    const both = [...count.values()].filter((c) => c[0] === 1 && c[1] === 1).map((c) => [c[2], c[3]] as [number, number]);
    const chain = rising(both);
    if (chain.length) {
      let [x, y] = [a0, b0];
      for (const [i, j] of [...chain, [a1, b1] as [number, number]]) {
        if (x < i || y < j) work.push([x, i, y, j]);
        if (i < a1 && j < b1) out.push([i, j]);
        x = i + 1;
        y = j + 1;
      }
      continue;
    }
    out.push(...alike(a0, a1, b0, b1));
  }
  return out;

  function similar(i: number, j: number): number {
    let hit = 0;
    let all = 0;
    for (const [p, q] of spec.pairs) {
      const x = A.rows[i][p];
      const y = B.rows[j][q];
      if ((x === undefined || x === '') && (y === undefined || y === '')) continue;
      all++;
      if (equal(x, y, spec)) hit++;
    }
    return all ? hit / all : 0;
  }
  function alike(a0: number, a1: number, b0: number, b1: number): [number, number][] {
    const n = a1 - a0;
    const m = b1 - b0;
    if (n * m > 400_000) {
      const res: [number, number][] = [];
      for (let k = 0; k < Math.min(n, m); k++) if (similar(a0 + k, b0 + k) >= 0.4) res.push([a0 + k, b0 + k]);
      return res;
    }
    const best = Array.from({ length: n + 1 }, () => new Float32Array(m + 1));
    const sim = Array.from({ length: n }, () => new Float32Array(m));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) {
      const s = similar(a0 + i, b0 + j);
      sim[i][j] = s;
      best[i][j] = Math.max(best[i + 1][j], best[i][j + 1], s >= 0.4 ? best[i + 1][j + 1] + s : 0);
    }
    const res: [number, number][] = [];
    for (let i = 0, j = 0; i < n && j < m; ) {
      if (sim[i][j] >= 0.4 && Math.abs(best[i][j] - best[i + 1][j + 1] - sim[i][j]) < 1e-4) res.push([a0 + i++, b0 + j++]);
      else if (best[i + 1][j] >= best[i][j + 1]) i++;
      else j++;
    }
    return res;
  }
}
/** Longest run of pairs that rises on both sides. */
function rising(p: [number, number][]): [number, number][] {
  const tails: number[] = [];
  const prev = new Int32Array(p.length).fill(-1);
  p.forEach(([, y], i) => {
    let lo = 0;
    let hi = tails.length;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (p[tails[m]][1] < y) lo = m + 1;
      else hi = m;
    }
    if (lo) prev[i] = tails[lo - 1];
    tails[lo] = i;
  });
  const out: [number, number][] = [];
  for (let i = tails[tails.length - 1] ?? -1; i >= 0; i = prev[i]) out.push(p[i]);
  return out.reverse();
}
