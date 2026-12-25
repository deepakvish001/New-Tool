/** Finds tables on a page: by their ruled lines, or by the empty gaps between columns. Shared by PDF to Word and PDF to Excel. */
import { area, inside, join, meet, type Box, type Fill, type PageData, type Rule, type Word } from './_office-read';

export interface Line extends Box {
  words: Word[];
  /** Baseline of most words. */
  y: number;
  size: number;
}
export interface Cell {
  r: number;
  c: number;
  rs: number;
  cs: number;
  lines: Line[];
  fill?: string;
  /** Which sides have a drawn line: its colour. */
  top?: string;
  bottom?: string;
  left?: string;
  right?: string;
}
export interface Table extends Box {
  /** Column and row edges. */
  xs: number[];
  ys: number[];
  cells: Cell[];
  ruled: boolean;
  /** Lines of a table without rulings, kept so that the next page can be cut in the same way. */
  src?: Line[];
  gaps?: [number, number][];
}

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export const median = (a: number[]): number => (a.length ? [...a].sort((x, y) => x - y)[a.length >> 1] : 0);

/** Words on the same baseline, left to right. Raised and lowered small text joins the line it belongs to. */
export function toLines(words: Word[]): Line[] {
  const rows: { y: number; size: number; words: Word[] }[] = [];
  for (const w of [...words].sort((a, b) => a.y - b.y || a.x0 - b.x0)) {
    const row = rows.length ? rows[rows.length - 1] : null;
    const near = (r: { y: number; size: number }) => Math.abs(r.y - w.y) <= Math.max(1.2, Math.min(r.size, w.size) * 0.28);
    const hit = row && near(row) ? row : rows.slice(-3).find(near);
    if (hit) {
      hit.words.push(w);
      if (w.size > hit.size) (hit.size = w.size), (hit.y = w.y);
    } else rows.push({ y: w.y, size: w.size, words: [w] });
  }
  for (let i = rows.length - 1; i >= 0; i--) {
    const r = rows[i];
    if (!r.words.length || r.words.some((w) => w.t.length > 12)) continue;
    for (const o of [rows[i + 1], rows[i - 1]]) {
      if (!o || o.size * 0.82 < r.size || Math.abs(o.y - r.y) > o.size * 0.62) continue;
      const fits = r.words.every((w) => o.words.some((q) => (w.x0 - q.x1 < o.size * 0.35 && w.x0 - q.x1 > -o.size * 0.2) || (q.x0 - w.x1 < o.size * 0.2 && q.x0 - w.x1 > -o.size * 0.2)));
      if (!fits) continue;
      for (const w of r.words) w.up = r.y < o.y ? 'superscript' : 'subscript';
      o.words.push(...r.words);
      rows.splice(i, 1);
      break;
    }
  }
  for (const r of rows) for (const w of r.words) if (!w.up && w.size < r.size * 0.8 && Math.abs(w.y - r.y) > r.size * 0.07 && w.t.length < 13) w.up = w.y < r.y ? 'superscript' : 'subscript';
  return rows.sort((a, b) => a.y - b.y).map((r) => lineOf(r.words));
}

export function lineOf(words: Word[]): Line {
  const rtl = words.filter((w) => w.rtl).length > words.length / 2;
  words = [...words].sort((a, b) => (rtl ? b.x1 - a.x1 : a.x0 - b.x0));
  // The size that most letters have.
  const bySize = new Map<number, number>();
  for (const w of words) if (!w.up) bySize.set(Math.round(w.size * 10) / 10, (bySize.get(Math.round(w.size * 10) / 10) ?? 0) + w.t.length);
  const size = [...bySize].sort((a, b) => b[1] - a[1])[0]?.[0] ?? words[0].size;
  const main = words.filter((w) => !w.up);
  const y = median((main.length ? main : words).map((w) => w.y));
  return { words, y, size, x0: Math.min(...words.map((w) => w.x0)), x1: Math.max(...words.map((w) => w.x1)), y0: y - size * 0.8, y1: y + size * 0.22 };
}

/** The parts of a line that wide gaps keep apart. */
export function chunks(l: Line, gap = 1.25): Word[][] {
  const out: Word[][] = [];
  let end = -Infinity;
  for (const w of [...l.words].sort((a, b) => a.x0 - b.x0)) {
    if (w.x0 - end > l.size * gap) out.push([w]);
    else out[out.length - 1].push(w);
    end = Math.max(end, w.x1);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Ruled tables
// ---------------------------------------------------------------------------
interface Net extends Box {
  hor: Rule[];
  ver: Rule[];
}
/** Groups of lines that touch or cross each other. */
function nets(hor: Rule[], ver: Rule[]): Net[] {
  const all = [...hor.map((r) => ({ r, h: true })), ...ver.map((r) => ({ r, h: false }))];
  const up = all.map((_, i) => i);
  const root = (i: number): number => (up[i] === i ? i : (up[i] = root(up[i])));
  const T = 2.4;
  for (let i = 0; i < hor.length; i++)
    for (let j = 0; j < ver.length; j++) {
      const h = hor[i];
      const v = ver[j];
      if (v.at >= h.from - T && v.at <= h.to + T && h.at >= v.from - T && h.at <= v.to + T) up[root(i)] = root(hor.length + j);
    }
  const groups = new Map<number, Net>();
  all.forEach((e, i) => {
    const k = root(i);
    const b: Box = e.h ? { x0: e.r.from, x1: e.r.to, y0: e.r.at, y1: e.r.at } : { x0: e.r.at, x1: e.r.at, y0: e.r.from, y1: e.r.to };
    const g = groups.get(k);
    if (!g) groups.set(k, { ...b, hor: e.h ? [e.r] : [], ver: e.h ? [] : [e.r] });
    else Object.assign(g, join(g, b)), (e.h ? g.hor : g.ver).push(e.r);
  });
  return [...groups.values()];
}

/** Values closer than d count as one. */
function snap(vals: number[], d: number): number[] {
  const out: number[][] = [];
  for (const v of [...vals].sort((a, b) => a - b)) {
    const l = out[out.length - 1];
    if (l && v - l[l.length - 1] <= d) l.push(v);
    else out.push([v]);
  }
  return out.map((l) => (l[0] + l[l.length - 1]) / 2);
}

function gridOf(net: Net, words: Word[], fills: Fill[]): Table | null {
  if (net.ver.length < 1 || net.hor.length < 1) return null;
  const { hor, ver } = net;
  const inBand = words.filter((w) => w.y > net.y0 && w.y - w.size * 0.5 < net.y1 && w.x1 > net.x0 && w.x0 < net.x1);
  let xs = snap(ver.map((v) => v.at), 4);
  let ys = snap(hor.map((h) => h.at), 3.5);
  // Tables with open sides: the lines across show where they end.
  const open = { l: xs[0] - net.x0 > 9 && inBand.some((w) => w.x1 < xs[0]), r: net.x1 - xs[xs.length - 1] > 9 && inBand.some((w) => w.x0 > xs[xs.length - 1]) };
  if (open.l) xs = [net.x0, ...xs];
  if (open.r) xs = [...xs, net.x1];
  const openT = ys[0] - net.y0 > 6;
  const openB = net.y1 - ys[ys.length - 1] > 6;
  if (openT) ys = [net.y0, ...ys];
  if (openB) ys = [...ys, net.y1];
  const nc = xs.length - 1;
  const nr = ys.length - 1;
  if (nc < 1 || nr < 1 || nc > 200 || nr > 2000) return null;
  const cover = (list: Rule[], at: number, a: number, b: number, d: number): Rule | null => {
    let got = 0;
    let hit: Rule | null = null;
    for (const r of list) {
      if (Math.abs(r.at - at) > d) continue;
      const o = Math.min(r.to, b) - Math.max(r.from, a);
      if (o > 0) (got += o), (hit = r);
    }
    return got >= (b - a) * 0.55 ? hit : null;
  };
  const V = (i: number, r: number) => cover(ver, xs[i], ys[r], ys[r + 1], 2.6);
  const H = (i: number, c: number) => cover(hor, ys[i], xs[c], xs[c + 1], 2.4);
  // Elementary cells without a line between them belong together.
  const id = Array.from({ length: nr * nc }, (_, i) => i);
  const root = (i: number): number => (id[i] === i ? i : (id[i] = root(id[i])));
  for (let r = 0; r < nr; r++)
    for (let c = 0; c < nc; c++) {
      if (c + 1 < nc && !V(c + 1, r)) id[root(r * nc + c + 1)] = root(r * nc + c);
      if (r + 1 < nr && !H(r + 1, c)) id[root((r + 1) * nc + c)] = root(r * nc + c);
    }
  const groups = new Map<number, [number, number][]>();
  for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) groups.set(root(r * nc + c), [...(groups.get(root(r * nc + c)) ?? []), [r, c]]);
  const cells: Cell[] = [];
  for (const g of groups.values()) {
    const r0 = Math.min(...g.map((e) => e[0]));
    const r1 = Math.max(...g.map((e) => e[0]));
    const c0 = Math.min(...g.map((e) => e[1]));
    const c1 = Math.max(...g.map((e) => e[1]));
    if ((r1 - r0 + 1) * (c1 - c0 + 1) === g.length) cells.push({ r: r0, c: c0, rs: r1 - r0 + 1, cs: c1 - c0 + 1, lines: [] });
    else for (const [r, c] of g) cells.push({ r, c, rs: 1, cs: 1, lines: [] });
  }
  for (const c of cells) {
    c.top = H(c.r, c.c)?.color;
    c.bottom = H(c.r + c.rs, c.c)?.color;
    c.left = V(c.c, c.r)?.color;
    c.right = V(c.c + c.cs, c.r)?.color;
    const b = cellBox({ xs, ys }, c);
    const f = fills.filter((q) => area(meet(q, b)) > area(b) * 0.7);
    if (f.length) c.fill = f[f.length - 1].color;
  }
  return { x0: xs[0], x1: xs[nc], y0: ys[0], y1: ys[nr], xs, ys, cells, ruled: true };
}
export const cellBox = (t: { xs: number[]; ys: number[] }, c: Cell): Box => ({ x0: t.xs[c.c], x1: t.xs[c.c + c.cs], y0: t.ys[c.r], y1: t.ys[c.r + c.rs] });

/** All ruled tables of a page. Frames (one box around text) come back as tables of one cell. Taken words are given to their cells. */
export function ruledTables(p: Pick<PageData, 'words' | 'hor' | 'ver' | 'fills' | 'w' | 'h'>): { tables: Table[]; rest: Word[]; hor: Rule[]; ver: Rule[] } {
  const made: Table[] = [];
  const used = new Set<Rule>();
  for (const n of nets(p.hor, p.ver)) {
    if (n.x1 - n.x0 < 14 || n.y1 - n.y0 < 6) continue;
    const t = gridOf(n, p.words, p.fills);
    if (!t) continue;
    made.push(t);
    for (const r of [...n.hor, ...n.ver]) used.add(r);
  }
  // The smallest table a word is in gets it.
  made.sort((a, b) => area(a) - area(b));
  const put = new Map<Cell, Word[]>();
  const rest: Word[] = [];
  for (const w of p.words) {
    const x = (w.x0 + w.x1) / 2;
    const y = w.y - w.size * 0.3;
    const t = made.find((q) => inside(q, x, y, 0.5));
    const c = t?.cells.find((e) => inside(cellBox(t, e), x, y, 0.5));
    if (c) put.set(c, [...(put.get(c) ?? []), w]);
    else rest.push(w);
  }
  for (const [c, l] of put) c.lines = toLines(l);
  // A net without any words is a drawing; a frame around most of the page only decorates it.
  const tables: Table[] = [];
  for (const t of made) {
    const full = t.cells.filter((c) => c.lines.length).length;
    if (!full && !made.some((o) => o !== t && meetsMost(o, t))) continue;
    tables.push(t);
  }
  return { tables: tables.map(splitRows), rest, hor: p.hor.filter((r) => !used.has(r)), ver: p.ver.filter((r) => !used.has(r)) };
}
export const meetsMost = (small: Box, big: Box) => area(meet(small, big)) > 0.9 * area(small);

/** Many bills and statements draw lines between columns only: one tall row holds all entries. Cut it into real rows. */
function splitRows(t: Table): Table {
  const nr = t.ys.length - 1;
  const nc = t.xs.length - 1;
  if (nc < 3) return t;
  const cuts = new Map<number, { cells: Map<number, Line[]>; y: number }[]>();
  for (let r = 0; r < nr; r++) {
    const row = t.cells.filter((c) => c.r === r && c.rs === 1 && c.cs === 1);
    if (row.length < 3 || t.cells.some((c) => c.r < r && c.r + c.rs > r)) continue;
    const lines = toLines(row.flatMap((c) => c.lines.flatMap((l) => l.words)));
    if (lines.length < 3) continue;
    const shared = lines.filter((l) => new Set(l.words.map((w) => colOf(t.xs, (w.x0 + w.x1) / 2))).size >= 3).length;
    if (shared < 3 && !(shared >= 2 && lines.length >= 4 && row.filter((c) => c.lines.length >= 2).length >= 3)) continue;
    const rows = groupRows(lines, t.xs);
    if (rows.length > 1) cuts.set(r, rows);
  }
  if (!cuts.size) return t;
  const ys: number[] = [t.ys[0]];
  const cells: Cell[] = [];
  const at: number[] = [];
  for (let r = 0; r < nr; r++) {
    at[r] = ys.length - 1;
    const rows = cuts.get(r);
    if (rows) {
      const old = (c: number) => t.cells.find((e) => e.r === r && e.c === c)!;
      rows.forEach((q, i) => {
        for (let c = 0; c < nc; c++) {
          const o = t.cells.find((e) => e.r === r && c >= e.c && c < e.c + e.cs);
          if (!o || o.c !== c) continue;
          let ls: Line[] = [];
          for (let k = c; k < c + o.cs; k++) ls.push(...(q.cells.get(k) ?? []));
          if (o.cs > 1 && ls.length) ls = toLines(ls.flatMap((l) => l.words));
          cells.push({ ...old(c), r: ys.length - 1, c, rs: 1, cs: o.cs, lines: ls, top: i ? undefined : o.top, bottom: i === rows.length - 1 ? o.bottom : undefined });
        }
        ys.push(i === rows.length - 1 ? t.ys[r + 1] : edge(rows, i));
      });
    } else ys.push(t.ys[r + 1]);
  }
  at[nr] = ys.length - 1;
  for (const c of t.cells) if (!(cuts.has(c.r) && c.rs === 1)) cells.push({ ...c, r: at[c.r], rs: at[c.r + c.rs] - at[c.r] });
  return { ...t, ys, cells: cells.sort((a, b) => a.r - b.r || a.c - b.c) };
}
/** The height between row i and the next one. */
function edge(rows: { cells: Map<number, Line[]> }[], i: number): number {
  const a = Math.max(...[...rows[i].cells.values()].flat().map((l) => l.y1));
  const b = Math.min(...[...rows[i + 1].cells.values()].flat().map((l) => l.y0));
  return (a + b) / 2;
}
const colOf = (xs: number[], x: number) => {
  let c = 0;
  while (c < xs.length - 2 && x > xs[c + 1]) c++;
  return c;
};

// ---------------------------------------------------------------------------
// Rows: which lines are one entry
// ---------------------------------------------------------------------------
export function groupRows(lines: Line[], xs: number[], cuts: number[] = []): { cells: Map<number, Line[]>; y: number }[] {
  const L = lines.map((l) => {
    const m = new Map<number, Word[]>();
    for (const w of l.words) {
      const c = colOf(xs, (w.x0 + w.x1) / 2);
      m.set(c, [...(m.get(c) ?? []), w]);
    }
    return { l, m, n: m.size };
  });
  const most = Math.max(...L.map((e) => e.n));
  const strong = L.map((e) => e.n >= Math.max(2, most * 0.55));
  const first = L.filter((e, i) => strong[i] && e.m.has(0)).length >= 0.7 * strong.filter(Boolean).length;
  const starts = new Set<number>([0]);
  const digit = (i: number) => L[i].l.words.some((w) => /\d/.test(w.t));
  // Lines at the top without any number, before lines with numbers, are the title of the columns.
  let head = 0;
  if (digit(L.length - 1) || L.some((_, i) => i && digit(i))) {
    while (head < Math.min(4, L.length - 1) && !digit(head) && (!head || L[head].l.y - L[head - 1].l.y < 1.7 * L[head].l.size)) head++;
    if (head === L.length - 1 || (head > 1 && L.slice(1, head).some((e) => e.n >= L[0].n && e.n === most && e.l.y - L[0].l.y > 1.45 * e.l.size))) head = 1;
  }
  // Lines as full and as tight as the entries below are entries too.
  if (head > 1 && head < L.length - 1) {
    const step = L[head + 1].l.y - L[head].l.y;
    if (L.slice(1, head).some((e, k) => e.n === most && Math.abs(e.l.y - L[k].l.y - step) < step * 0.12)) head = 1;
  }
  // Drawn lines already part the titles from the entries.
  if (cuts.length) head = 0;
  const from = head;
  starts.add(head);
  if (cuts.length) {
    for (let i = 1; i < L.length; i++) if (cuts.some((y) => y > L[i - 1].l.y - 2 && y < L[i].l.y - 1)) starts.add(i);
  } else {
    // Entries stand further apart than the lines of one entry, or the first column tells where an entry begins.
    const inner = L.slice(from).map((e, k) => (k ? e.l.y - L[from + k - 1].l.y : 0)).slice(1).filter((g) => g > 0);
    const sorted = [...inner].sort((a, b) => a - b);
    const jumps: [number, number][] = [];
    for (let i = 1; i < sorted.length; i++) if (sorted[i] / sorted[i - 1] > 1.12 && sorted[i - 1] < 1.6 * L[from].l.size) jumps.push([sorted[i] / sorted[i - 1], (sorted[i] + sorted[i - 1]) / 2]);
    let ok = false;
    let best = 0;
    let picked: number[][] = [];
    for (const [, cut] of jumps.sort((a, b) => b[0] - a[0]).slice(0, 5)) {
      const g: number[][] = [];
      for (let i = from; i < L.length; i++) if (i === from || L[i].l.y - L[i - 1].l.y > cut) g.push([i]);
        else g[g.length - 1].push(i);
      const big = g.filter((e) => e.length > 1);
      // One line of an entry has the most cells; two equal lines would be two entries.
      const good = big.filter((e) => {
        const m = Math.max(...e.map((i) => L[i].n));
        return e.filter((i) => L[i].n === m).length === 1 && e.filter((i) => strong[i] && (!first || L[i].m.has(0))).length <= 1;
      });
      const full = g.filter((e) => e.some((i) => strong[i])).length;
      // The cut that leaves the fewest entries without their main line wins.
      if (g.length > 1 && good.length >= 0.85 * big.length && full >= 0.8 * g.length && full / g.length > best) {
        ok = true;
        best = full / g.length;
        picked = g;
      }
    }
    for (const e of picked) starts.add(e[0]);
    if (!ok) for (let i = from + 1; i < L.length; i++) if (strong[i] && (!first || L[i].m.has(0) || L[i].l.y - L[i - 1].l.y > 1.5 * L[i].l.size)) starts.add(i);
      else if (L[i].l.y - L[i - 1].l.y > 1.75 * L[i].l.size) starts.add(i);
  }
  const rows: { cells: Map<number, Line[]>; y: number }[] = [];
  L.forEach((e, i) => {
    if (starts.has(i)) rows.push({ cells: new Map(), y: e.l.y });
    const row = rows[rows.length - 1];
    for (const [c, w] of e.m) row.cells.set(c, [...(row.cells.get(c) ?? []), lineOf(w)]);
  });
  return rows;
}

/** A drawn line stands between every two entries: at least one column has a single line of text from one drawn line to the next. */
function parted(lines: Line[], xs: number[], cuts: number[]): boolean {
  if (!cuts.length) return false;
  const parts: Line[][] = [];
  lines.forEach((l, i) => {
    if (!i || cuts.some((y) => y > lines[i - 1].y - 2 && y < l.y - 1)) parts.push([l]);
    else parts[parts.length - 1].push(l);
  });
  if (parts.length < 3) return false;
  const n = xs.length - 1;
  const full = Array<number>(n).fill(0);
  const single = Array<number>(n).fill(0);
  for (const p of parts) {
    const count = Array<number>(n).fill(0);
    for (const l of p) for (const c of new Set(l.words.map((w) => colOf(xs, (w.x0 + w.x1) / 2)))) count[c]++;
    count.forEach((k, c) => (k && full[c]++, k === 1 && single[c]++));
  }
  return full.some((f, c) => f >= parts.length * 0.8 && single[c] >= f * 0.95);
}

// ---------------------------------------------------------------------------
// Tables without rulings
// ---------------------------------------------------------------------------
type Span = [number, number];
/** Joins two sorted lists of stretches into one without overlaps. */
const addSpans = (u: Span[], l: Span[]): Span[] => {
  const out: Span[] = [];
  let i = 0;
  let j = 0;
  while (i < u.length || j < l.length) {
    const s = j >= l.length || (i < u.length && u[i][0] <= l[j][0]) ? u[i++] : l[j++];
    const e = out[out.length - 1];
    if (e && s[0] <= e[1]) e[1] = Math.max(e[1], s[1]);
    else out.push([s[0], s[1]]);
  }
  return out;
};
const gapsOf = (u: Span[], min: number): Span[] => u.slice(1).map((s, i) => [u[i][1], s[0]] as Span).filter((g) => g[1] - g[0] >= min);
const spanCache = new WeakMap<Line, Span[]>();
const spans = (l: Line): Span[] => {
  let s = spanCache.get(l);
  if (!s) spanCache.set(l, (s = l.words.map((w) => [w.x0, w.x1] as Span).sort((a, b) => a[0] - b[0])));
  return s;
};

/** Most words of a line start right under a word of the line above: entries of a dense table, not running text. */
export function stacked(a: Line, b: Line): boolean {
  if (b.words.length < 4) return false;
  const hit = b.words.slice(1).filter((w) => a.words.some((q) => Math.abs(q.x0 - w.x0) < 0.7)).length;
  return hit > (b.words.length - 1) * 0.6;
}

/** Looks like running text: long lines of words that fill their width. */
function prose(lines: Line[], x0: number, x1: number, part = 0.55): boolean {
  if (lines.length < 3) return false;
  const long = lines.filter((l) => l.words.length >= 4 && l.x1 - l.x0 > 0.55 * (x1 - x0));
  return long.length >= part * lines.length;
}

/** Column gaps of a group of lines, with lines that run across ignored when they are few. */
export function columnsOf(lines: Line[]): Span[] {
  return columnGaps(lines);
}
function columnGaps(lines: Line[]): Span[] {
  const size = median(lines.map((l) => l.size));
  const min = Math.max(2.5, size * 0.6);
  const strongest = (ls: Line[]) => gapsOf(ls.reduce((u, l) => addSpans(u, spans(l)), [] as Span[]), min);
  let use = lines;
  const all = strongest(lines);
  if (lines.length > 5) {
    // Leave out up to one line in ten if that shows more columns: places that hardly any line covers.
    const tol = Math.max(1, Math.floor(lines.length / 10));
    const ends: [number, number][] = lines.flatMap((l) => addSpans([], spans(l)).flatMap(([a, b]) => [[a, 1], [b, -1]] as [number, number][])).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const free: Span[] = [];
    let n = 0;
    let from: number | null = null;
    let inside = false;
    for (const [x, d] of ends) {
      n += d;
      if (n > tol) inside = true;
      if (n <= tol && inside && from === null) from = x;
      else if (n > tol && from !== null) {
        if (x - from >= min) free.push([from, x]);
        from = null;
      }
    }
    if (free.length > all.length) {
      const calm = lines.filter((l) => !free.some((g) => l.words.some((w) => w.x0 < g[0] + 1 && w.x1 > g[1] - 1)));
      if (calm.length >= lines.length - tol * 1.5 && strongest(calm).length > all.length) use = calm;
    }
  }
  const good = gapsOf(use.reduce((u, l) => addSpans(u, spans(l)), [] as Span[]), use.length > 4 ? size * 0.15 : min).filter((g) => {
    // The words on both sides of the gap, line by line.
    const sides = use.map((l) => {
      let a: Word | undefined;
      let b: Word | undefined;
      for (const w of l.words) {
        if (w.x1 <= g[0] + 0.5 && (!a || w.x1 > a.x1)) a = w;
        if (w.x0 >= g[1] - 0.5 && (!b || w.x0 < b.x0)) b = w;
      }
      return a && b ? { a, b, d: b.x0 - a.x1 } : null;
    }).filter((q): q is { a: Word; b: Word; d: number } => !!q);
    // The two columns never share a line when their texts stand at different heights in the entry.
    if (!sides.length) return g[1] - g[0] > size * 1.5 && use.filter((l) => l.words.some((w) => w.x1 <= g[0] + 0.5)).length > 2 && use.filter((l) => l.words.some((w) => w.x0 >= g[1] - 0.5)).length > 2;
    const mid = median(sides.map((q) => q.d));
    // A real column gap is wide on most of the lines that have words on both sides of it.
    if (g[1] - g[0] >= min && (mid >= size * (sides.length > 3 ? 0.7 : 0.95) || g[1] - g[0] > size * 0.95)) return true;
    // Tight tables from spreadsheets: no line at all covers the place, and it is not one space between the same words.
    if (use.length < 5 || sides.length < use.length * 0.7) return false;
    const ds = sides.map((q) => q.d);
    const money = (t: string) => /^[-(]?[\d,]+\.\d+\)?$/.test(t);
    if (sides.filter((q) => money(q.a.t) && money(q.b.t)).length > sides.length * 0.6) return true;
    return Math.max(...ds) - Math.min(...ds) > size * 0.15 && new Set(sides.map((q) => q.a.t)).size > Math.max(2, sides.length * 0.25);
  });
  // A place hardly wider than a space in one long label is no column: only that label has a word behind it.
  return good.filter((g, i) => {
    if (g[1] - g[0] >= min) return true;
    const end = good[i + 1]?.[0] ?? Infinity;
    const behind = use.filter((l) => l.words.some((w) => w.x0 >= g[1] - 0.5 && w.x1 <= end + 0.5));
    return behind.length >= Math.max(2, use.length * 0.3) || behind.some((l) => {
      const a = l.words.filter((w) => w.x1 <= g[0] + 0.5).sort((p, q) => q.x1 - p.x1)[0];
      const b = l.words.filter((w) => w.x0 >= g[1] - 0.5).sort((p, q) => p.x0 - q.x0)[0];
      return !a || b.x0 - a.x1 > size * 0.6;
    });
  });
}

/** How many parts each line has. Dense tables have gaps hardly wider than a space, but line after line at the same place. */
function partsOf(lines: Line[]): number[] {
  const n = lines.map((l) => chunks(l).length);
  for (let i = 0; i + 3 < lines.length; i++) {
    const four = lines.slice(i, i + 4);
    if (four.some((l, k) => l.words.length < 3 || (k && l.y - four[k - 1].y > l.size * 2.6) || Math.abs(l.size - four[0].size) > 1)) continue;
    const u4 = four.reduce((u, l) => addSpans(u, spans(l)), [] as Span[]);
    const g = gapsOf(u4, four[0].size * 0.6);
    if (g.length > 1) for (let k = i; k < i + 4; k++) n[k] = Math.max(n[k], g.length + 1);
    else if (i + 5 < lines.length && n[i] < 3) {
      const six = lines.slice(i, i + 6);
      if (six.some((l, k) => l.words.length < 3 || (k && l.y - six[k - 1].y > l.size * 2.6) || Math.abs(l.size - six[0].size) > 1)) continue;
      if (gapsOf(addSpans(addSpans(u4, spans(six[4])), spans(six[5])), six[0].size * 0.15).length < 2) continue;
      const c = columnGaps(six).length;
      if (c > 1) for (let k = i; k < i + 6; k++) n[k] = Math.max(n[k], c + 1);
    }
  }
  return n;
}

export function openTables(lines: Line[], hor: Rule[] = [], fills: Fill[] = []): { tables: Table[]; rest: Line[] } {
  const tables: Table[] = [];
  const rest: Line[] = [];
  const parts = partsOf(lines);
  for (let i = 0; i < lines.length; ) {
    if (parts[i] < 2) {
      rest.push(lines[i++]);
      continue;
    }
    const group = [lines[i]];
    const size = lines[i].size;
    // Tight columns are followed by the narrow places that stay free.
    const next6 = lines.slice(i, i + 6);
    const tight = next6.length > 5 && next6.every((l, k) => parts[i + k] > 1 && Math.abs(l.size - size) < 1) && columnGaps(next6).some((g) => g[1] - g[0] < size * 0.6);
    const min = tight ? size * 0.15 : Math.max(2.5, size * 0.6);
    let u = addSpans([], spans(lines[i]));
    let j = i + 1;
    let skipped = 0;
    const pitches: number[] = [];
    for (; j < lines.length; j++) {
      const l = lines[j];
      const step = l.y - lines[j - 1].y;
      if (step > Math.max(size * 3.2, 2.3 * median(pitches)) || Math.abs(l.size - size) > 0.25 * size) break;
      // Behind a line across the page other columns can begin.
      if ((group.length > 1 || chunks(lines[i]).length < 3) && hor.some((r) => r.at > lines[j - 1].y && r.at < l.y - l.size * 0.4 && r.from < group[0].x0 + 8 && r.to > Math.max(...group.map((q) => q.x1)) - 8)) {
        const edges = group.flatMap((q) => chunks(q).flatMap((c) => [c[0].x0, c[c.length - 1].x1]));
        const c = chunks(l);
        if (c.filter((q) => edges.some((e) => Math.abs(e - q[0].x0) < 3 || Math.abs(e - q[q.length - 1].x1) < 3)).length <= c.length / 2) break;
      }
      const now = gapsOf(u, min);
      const v = addSpans(u, spans(l));
      const next = gapsOf(v, min);
      const lost = now.filter((g) => !next.some((n) => n[1] > g[0] && n[0] < g[1])).length;
      if (!lost || (parts[j] > 1 && group.length <= 2 && next.length >= Math.max(2, now.length - 1))) {
        u = v;
        group.push(l);
        skipped = 0;
      } else {
        // One line that runs across (a subtotal, a section name) does not end the table if the next lines fit again.
        const k = lines[j + 1];
        const fits = k && parts[j + 1] > 1 && k.y - l.y < size * 3 && (() => {
          const z = gapsOf(addSpans(u, spans(k)), min);
          return now.length > 1 && now.every((g) => z.some((n) => n[1] > g[0] && n[0] < g[1]));
        })();
        if (!fits || skipped || group.length < 2) break;
        skipped++;
        group.push(l);
      }
      pitches.push(step);
    }
    // Text below the table is not part of it.
    const cols = columnGaps(group);
    const filled = (l: Line) => cols.filter((g) => l.words.some((w) => w.x1 <= g[0] + 0.5) && l.words.some((w) => w.x0 >= g[1] - 0.5)).length;
    while (group.length > 1 && !filled(group[group.length - 1])) {
      const a = group[group.length - 1];
      const close = a.y - group[group.length - 2].y < 1.32 * a.size;
      if (close && cols.length && a.x0 > cols[0][0]) break;
      group.pop();
    }
    // A title above or a note below that runs across the columns.
    const across = (l: Line, g: Span[]) => g.filter((q) => l.words.some((w) => w.x0 < q[0] + 0.5 && w.x1 > q[1] - 0.5)).length;
    let skip = 0;
    if (group.length > 3) {
      const g = columnGaps(group);
      while (group.length > 3 && across(group[0], g)) rest.push(group.shift()!), skip++;
      while (group.length > 3 && across(group[group.length - 1], g) && parts[lines.indexOf(group[group.length - 1])] < 3) group.pop();
    }
    let t = openTable(group, hor, fills);
    // The first entry can begin with lines that have text in one of the later columns only.
    if (t && !skip) {
      const lead: Line[] = [];
      for (let k = i - 1; k >= 0 && rest[rest.length - 1 - lead.length] === lines[k]; k--) {
        const l = lines[k];
        const below = lead[0] ?? group[0];
        if (below.y - l.y > size * 1.5 || l.x0 < t.gaps![0][0] || across(l, t.gaps!) || hor.some((r) => r.at > l.y && r.at < below.y - below.size * 0.4 && ruleOf(r, t!))) break;
        lead.unshift(l);
      }
      const more = lead.length ? openTable([...lead, ...group], hor, fills) : null;
      if (more) (t = more), rest.splice(rest.length - lead.length, lead.length);
    }
    if (!t) rest.splice(rest.length - skip, skip);
    if (t) {
      i += skip;
      tables.push(t);
      i += group.length;
    } else {
      rest.push(lines[i]);
      i++;
    }
  }
  return { tables, rest };
}

/** Is this line across part of the table, and not a longer one that divides the page? */
export const ruleOf = (r: Rule, t: Box) => r.at > t.y0 - 8 && r.at < t.y1 + 8 && r.from < t.x1 && r.to > t.x0 && r.to - r.from < (t.x1 - t.x0) * 1.15 + 12;
/** Makes a table from lines, or nothing when they do not look like one. */
export function openTable(group: Line[], hor: Rule[] = [], fills: Fill[] = [], known?: Span[]): Table | null {
  const gaps = known ?? columnGaps(group);
  const multi = group.filter((l) => gaps.some((g) => l.x0 < g[0] + 1 && l.x1 > g[1] - 1 && !l.words.some((w) => w.x0 < g[0] && w.x1 > g[1]))).length;
  if (!gaps.length || group.length < 2 || multi < 2) return null;
  if (gaps.length === 1 && multi < 3) return null;
  const x0 = Math.min(...group.map((l) => l.x0));
  const x1 = Math.max(...group.map((l) => l.x1));
  const xs = [x0 - 2.5, ...gaps.map((g) => (g[0] + g[1]) / 2), x1 + 4];
  if (!known && gaps.length <= 2) {
    // Two or three columns of running text are not a table.
    const cols = xs.slice(1).map((b, c) => prose(group.map((l) => l.words.filter((w) => (w.x0 + w.x1) / 2 > xs[c] && (w.x0 + w.x1) / 2 < b)).filter((w) => w.length).map(lineOf), xs[c], b));
    if (cols.filter(Boolean).length === cols.length) return null;
  }
  const y0 = group[0].y0 - group[0].size * 0.2;
  const y1 = group[group.length - 1].y1 + group[0].size * 0.15;
  const near = hor.filter((r) => ruleOf(r, { x0, x1, y0, y1 }) && r.to - r.from > 0.5 * (x1 - x0));
  const between = near.filter((r) => r.at > group[0].y && r.at < group[group.length - 1].y - 2).map((r) => r.at);
  const rows = groupRows(group, xs, (between.length >= 3 && between.length >= group.length * 0.3) || parted(group, xs, between) ? between : []);
  if (rows.length < 2) return null;
  const ys = [y0, ...rows.slice(1).map((_, i) => edge(rows, i)), y1];
  const rule = (y: number) => near.find((r) => Math.abs(r.at - y) < Math.max(5, group[0].size * 0.7))?.color;
  const cells: Cell[] = [];
  const nc = xs.length - 1;
  rows.forEach((row, r) => {
    const one = row.cells.size === 1 ? [...row.cells][0] : null;
    for (let c = 0; c < nc; c++) {
      const ls = row.cells.get(c) ?? [];
      const b: Box = { x0: xs[c], x1: xs[c + 1], y0: ys[r], y1: ys[r + 1] };
      const f = fills.filter((q) => area(meet(q, b)) > area(b) * 0.6 && q.color !== '#ffffff');
      cells.push({ r, c, rs: 1, cs: 1, lines: ls, fill: f[f.length - 1]?.color, top: r ? undefined : rule(ys[0]), bottom: rule(ys[r + 1]) });
    }
    // A single text that is wider than its column spans the ones it covers.
    if (one) {
      const l = one[1][0];
      const a = colOf(xs, l.x0 + 1);
      const z = colOf(xs, l.x1 - 1);
      if (z > a) {
        const at = cells.length - nc;
        cells.splice(at + a, z - a + 1, { ...cells[at + a], cs: z - a + 1, lines: one[1] });
      }
    }
  });
  return { x0: xs[0], x1: xs[nc], y0, y1, xs, ys, cells, ruled: false, src: group, gaps };
}

// ---------------------------------------------------------------------------
// Columns of text (a newspaper page, a resume with a side strip)
// ---------------------------------------------------------------------------
export interface Split {
  x: number;
  y0: number;
  y1: number;
}
/** Long lines across the page: columns of text end there. */
export const longRules = (hor: Rule[], w: number): Box[] => hor.filter((r) => r.to - r.from > w * 0.5).map((r) => ({ x0: r.from, x1: r.to, y0: r.at - 0.5, y1: r.at + 0.5 }));
/** The tallest gap that divides running text into a left and a right side. */
export function textColumns(words: Word[], solid: Box[]): Split | null {
  if (words.length < 40) return null;
  const size = median(words.map((w) => w.size));
  const x0 = Math.min(...words.map((w) => w.x0));
  const x1 = Math.max(...words.map((w) => w.x1));
  if (x1 - x0 < size * 22) return null;
  const need = size * 0.9;
  const boxes: Box[] = [...words.map((w) => ({ x0: w.x0, x1: w.x1, y0: w.y - w.size * 0.8, y1: w.y + w.size * 0.2 })), ...solid];
  let best: (Split & { score: number; to: number }) | null = null;
  for (let x = x0 + size * 6; x < x1 - size * 6; x += 2) {
    const walls = boxes.filter((b) => b.x0 < x + need / 2 && b.x1 > x - need / 2).sort((a, b) => a.y0 - b.y0);
    const top = Math.min(...boxes.map((b) => b.y0));
    const end = Math.max(...boxes.map((b) => b.y1));
    let y = top;
    for (const b of [...walls, { x0: 0, x1: 0, y0: end, y1: end }]) {
      if (b.y0 - y > size * 7) {
        const hgt = b.y0 - y;
        if (!best || hgt > best.score * 1.02) best = { x, y0: y, y1: b.y0, score: hgt, to: x };
        else if (Math.abs(hgt - best.score) < 1 && Math.abs(y - best.y0) < 1 && x - best.to < 2.5) best.to = x;
      }
      y = Math.max(y, b.y1);
    }
  }
  if (!best) return null;
  const b = best;
  b.x = (b.x + b.to) / 2;
  const mid = words.filter((w) => w.y > b.y0 && w.y - w.size * 0.5 < b.y1);
  const L = toLines(mid.filter((w) => w.x1 <= b.x));
  const R = toLines(mid.filter((w) => w.x0 >= b.x));
  if (L.length < 4 || R.length < 4) return null;
  const ends = (ls: Line[]): [number, number] => [Math.min(...ls.map((l) => l.x0)), Math.max(...ls.map((l) => l.x1))];
  const shared = L.filter((l) => R.some((r) => Math.abs(r.y - l.y) < 1)).length / Math.min(L.length, R.length);
  // A side can hold more columns itself.
  const text = (ls: Line[]) => prose(ls, ...ends(ls)) || !!textColumns(ls.flatMap((l) => l.words), []);
  const pl = text(L);
  const pr = text(R);
  const some = prose(L, ...ends(L), 0.34) || prose(R, ...ends(R), 0.34);
  // Many short texts side by side, line after line, are a table and no columns of text.
  if (shared > 0.7) {
    const g = columnGaps(toLines(mid));
    const ls = toLines(mid);
    if (g.length > 1 && median(ls.map((l) => l.words.length)) / (g.length + 1) < 3.2) return null;
    if (ls.filter((l, i) => i && stacked(ls[i - 1], l)).length > ls.length * 0.5) return null;
  }
  const wide = (ls: Line[]) => ls.filter((l) => chunks(l, 2).length > 1).length > ls.length * 0.3;
  if ((pl && pr) || (shared < 0.45 && some && !wide(L) && !wide(R))) {
    // A big title over the middle of the page belongs to all columns, not to the one it stands above.
    for (const [a, o] of [[L, R], [R, L]]) while (a.length > 4 && a[0].size > size * 1.25 && a[0].y1 < o[0].y0 + 1) a.shift();
    return { x: b.x, y0: Math.min(L[0].y0, R[0].y0) - 0.5, y1: Math.max(L[L.length - 1].y1, R[R.length - 1].y1) + 0.5 };
  }
  return null;
}
export { sum };
