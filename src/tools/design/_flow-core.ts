/**
 * Flowchart maker: the chart itself. Data, shapes, line routing, tidy layout and the three outputs
 * (page SVG, SVG file, canvas or PDF surface). Nothing here touches the page.
 * Lengths are CSS pixels; a surface of the document makers works in millimetres.
 */
import { PT, tw, wrap, type Cmd, type Surf } from '../documents/_docs-draw';
import { escapeHtml } from '../../lib/ui';

export type Kind = 'start' | 'step' | 'choice' | 'data' | 'doc' | 'note' | 'round';
export const KINDS: Kind[] = ['start', 'step', 'choice', 'data', 'doc', 'note', 'round'];
export type Side = 't' | 'r' | 'b' | 'l';
export interface Nd {
  id: string;
  k: Kind;
  /** Centre. */
  x: number;
  y: number;
  t: string;
  /** Size set by hand; the height still grows with the text. */
  w?: number;
  h?: number;
  c?: string;
}
export interface Ln {
  id: string;
  a: string;
  b: string;
  /** Side of each shape; empty = the best one is found. */
  as?: Side;
  bs?: Side;
  /** Way around the shapes and how far the middle part was moved. */
  va?: number;
  m?: number;
  t?: string;
  /** Place of the words along the line, 0 to 1. */
  p?: number;
  dash?: boolean;
  /** 0 no arrow, 1 at the end, 2 at both ends. */
  ar?: number;
}
export type Type = 'flow' | 'org' | 'mind';
export interface Chart {
  v: 1;
  id: string;
  name: string;
  type: Type;
  dir: 'TB' | 'LR';
  route: 'elbow' | 'straight' | 'curve';
  look: 'colour' | 'plain';
  size: number;
  nodes: Nd[];
  lines: Ln[];
  at: number;
}
export const MAX_NODES = 300;
export const MAX_LINES = 600;
let seq = 0;
export const uid = () => `${Date.now().toString(36)}${(seq++ % 1296).toString(36).padStart(2, '0')}${Math.floor(Math.random() * 1296).toString(36)}`;
export const blank = (name = ''): Chart => ({ v: 1, id: uid(), name, type: 'flow', dir: 'TB', route: 'elbow', look: 'colour', size: 14, nodes: [], lines: [], at: Date.now() });

/** Everything is checked field by field, so an old or damaged file can not break the page. */
export function clean(j: any): Chart | null {
  if (!j || typeof j !== 'object' || !Array.isArray(j.nodes)) return null;
  const s = (v: unknown, n: number) => (typeof v === 'string' ? v.slice(0, n) : '');
  const n = (v: unknown, d: number, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
  const one = <T extends string>(v: unknown, list: readonly T[], d: T): T => (list.includes(v as T) ? (v as T) : d);
  const c = blank(s(j.name, 80));
  c.id = s(j.id, 40) || c.id;
  c.type = one(j.type, ['flow', 'org', 'mind'] as const, 'flow');
  c.dir = one(j.dir, ['TB', 'LR'] as const, 'TB');
  c.route = one(j.route, ['elbow', 'straight', 'curve'] as const, 'elbow');
  c.look = one(j.look, ['colour', 'plain'] as const, 'colour');
  c.size = n(j.size, 14, 10, 24);
  c.at = n(j.at, Date.now(), 0, 1e14);
  const ids = new Set<string>();
  for (const x of j.nodes.slice(0, MAX_NODES)) {
    const id = s(x?.id, 60);
    if (!id || ids.has(id)) continue;
    ids.add(id);
    const nd: Nd = { id, k: one(x.k, KINDS, 'step'), x: n(x.x, 0, -1e5, 1e5), y: n(x.y, 0, -1e5, 1e5), t: s(x.t, 500) };
    if (typeof x.w === 'number') nd.w = n(x.w, 140, 40, 900);
    if (typeof x.h === 'number') nd.h = n(x.h, 50, 24, 900);
    if (typeof x.c === 'string' && Object.hasOwn(COLOURS, x.c)) nd.c = x.c;
    c.nodes.push(nd);
  }
  const lid = new Set<string>();
  for (const x of (Array.isArray(j.lines) ? j.lines : []).slice(0, MAX_LINES)) {
    if (!x || x.a === x.b || !ids.has(x.a) || !ids.has(x.b)) continue;
    let id = s(x.id, 60) || uid();
    if (lid.has(id)) id = uid();
    lid.add(id);
    const l: Ln = { id, a: x.a, b: x.b };
    if ('trbl'.includes(x.as) && x.as?.length === 1) l.as = x.as;
    if ('trbl'.includes(x.bs) && x.bs?.length === 1) l.bs = x.bs;
    if (typeof x.va === 'number') l.va = Math.round(n(x.va, 0, 0, 4));
    if (typeof x.m === 'number') l.m = n(x.m, 0, -5000, 5000);
    if (typeof x.p === 'number') l.p = n(x.p, 0.5, 0, 1);
    if (s(x.t, 200)) l.t = s(x.t, 200);
    if (x.dash === true) l.dash = true;
    if (typeof x.ar === 'number') l.ar = Math.round(n(x.ar, 1, 0, 2));
    c.lines.push(l);
  }
  return c;
}

// ---------------------------------------------------------------------------
// Looks
// ---------------------------------------------------------------------------
/** ground, edge, words */
export const COLOURS: Record<string, [string, string, string]> = {
  green: ['#d9f2e4', '#1c8a5a', '#0d3b27'],
  blue: ['#e1edfc', '#3a72c4', '#152f57'],
  amber: ['#fdeec9', '#c58a12', '#463005'],
  violet: ['#ebe4fb', '#7a5bc7', '#2f2158'],
  teal: ['#d8f1f2', '#22858d', '#0c3a3e'],
  red: ['#fde1de', '#c9483f', '#521814'],
  grey: ['#eceff1', '#6b7c86', '#25323a'],
  white: ['#ffffff', '#33444d', '#17303b'],
};
const BY_KIND: Record<Kind, string> = { start: 'green', step: 'blue', choice: 'amber', data: 'violet', doc: 'teal', note: 'grey', round: 'blue' };
export const BRANCH = ['blue', 'green', 'amber', 'violet', 'teal', 'red'];
export const paint = (c: Chart, n: Nd): [string, string, string] => (c.look === 'plain' ? ['#ffffff', '#1c1c22', '#1c1c22'] : COLOURS[n.c ?? BY_KIND[n.k]] ?? COLOURS.white);

export const MM = 25.4 / 96;
/** CSS pixels -> points */
const pt = (px: number) => (px * MM) / PT;
export const textW = (s: string, px: number, b = false) => tw(s, { z: pt(px), b }) / MM;
const wrapPx = (s: string, w: number, px: number, b: boolean) => wrap(s, w * MM, { z: pt(px), b });

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  l: number;
  t: number;
  r: number;
  b: number;
  lines: string[];
}
const memo = new WeakMap<Nd, { key: string; w: number; h: number; lines: string[] }>();
const WIDE: Record<Kind, number> = { start: 170, step: 190, choice: 140, data: 170, doc: 190, note: 200, round: 170 };
const LINE = 1.36;
const bold = (n: Nd) => n.k === 'start' || n.k === 'round';
/** Inner width for words at a given outer width, and the other way round. */
const inner = (k: Kind, w: number) => (k === 'choice' ? w * 0.62 : k === 'data' ? w - 46 : k === 'start' ? w - 30 : w - 24);
const outer = (k: Kind, w: number) => (k === 'choice' ? w / 0.62 : k === 'data' ? w + 46 : k === 'start' ? w + 30 : w + 24);
export function box(n: Nd, size: number): Box {
  const key = `${n.k}|${n.w}|${n.h}|${size}|${n.t}|${fontsVersion}`;
  let m = memo.get(n);
  if (!m || m.key !== key) {
    const k = size / 14;
    const b = bold(n);
    const lines = n.t.trim() ? wrapPx(n.t, n.w ? Math.max(20, inner(n.k, n.w)) : WIDE[n.k] * k, size, b) : [''];
    const tw_ = Math.max(0, ...lines.map((l) => textW(l, size, b)));
    const th = lines.length * size * LINE;
    const w = n.w ?? Math.max((n.k === 'choice' ? 130 : 110) * k, Math.ceil(outer(n.k, tw_ + 2)));
    const need = n.k === 'choice' ? th / Math.max(0.3, 1 - (tw_ + 4) / w) + 8 : th + (n.k === 'doc' ? 32 : 22);
    m = { key, w, h: Math.max(n.h ?? (n.k === 'choice' ? 74 : 44) * k, Math.ceil(need)), lines };
    memo.set(n, m);
  }
  return { x: n.x, y: n.y, w: m.w, h: m.h, l: n.x - m.w / 2, t: n.y - m.h / 2, r: n.x + m.w / 2, b: n.y + m.h / 2, lines: m.lines };
}
let fontsVersion = 0;
/** Letters were loaded: measure again. */
export const remeasure = () => void fontsVersion++;

// ---------------------------------------------------------------------------
// Drawing instructions, shared by all outputs
// ---------------------------------------------------------------------------
export type Prim =
  | { k: 'p'; d: Cmd[]; fill?: string; stroke?: string; lw?: number; dash?: number[] }
  | { k: 't'; s: string; x: number; y: number; px: number; b?: boolean; c: string };
const rectPath = (l: number, t: number, r: number, b: number, q: number): Cmd[] => {
  q = Math.min(q, (r - l) / 2, (b - t) / 2);
  const k = q * 0.4477;
  return [
    ['M', l + q, t], ['L', r - q, t], ['C', r - k, t, r, t + k, r, t + q],
    ['L', r, b - q], ['C', r, b - k, r - k, b, r - q, b],
    ['L', l + q, b], ['C', l + k, b, l, b - k, l, b - q],
    ['L', l, t + q], ['C', l, t + k, l + k, t, l + q, t], ['Z'],
  ];
};
export function outline(k: Kind, b: Box): Cmd[] {
  const { l, t, r, b: d, x, y } = b;
  if (k === 'start') return rectPath(l, t, r, d, Math.min(b.h / 2, 26));
  if (k === 'round') return rectPath(l, t, r, d, 12);
  if (k === 'choice') return [['M', x, t], ['L', r, y], ['L', x, d], ['L', l, y], ['Z']];
  if (k === 'data') return [['M', l + 16, t], ['L', r, t], ['L', r - 16, d], ['L', l, d], ['Z']];
  if (k === 'doc') return [['M', l, t], ['L', r, t], ['L', r, d - 7], ['C', r - b.w * 0.25, d - 20, l + b.w * 0.3, d + 10, l, d - 5], ['Z']];
  if (k === 'note') return [['M', l, t], ['L', r - 12, t], ['L', r, t + 12], ['L', r, d], ['L', l, d], ['Z']];
  return rectPath(l, t, r, d, 5);
}
export function nodePrims(c: Chart, n: Nd): Prim[] {
  const b = box(n, c.size);
  const [fill, stroke, ink] = paint(c, n);
  const out: Prim[] = [{ k: 'p', d: outline(n.k, b), fill, stroke, lw: 1.6, dash: n.k === 'note' ? [5, 3] : undefined }];
  if (n.k === 'note') out.push({ k: 'p', d: [['M', b.r - 12, b.t], ['L', b.r - 12, b.t + 12], ['L', b.r, b.t + 12]], stroke, lw: 1.2 });
  const lh = c.size * LINE;
  const up = n.k === 'doc' ? 5 : 0;
  b.lines.forEach((s, i) => s && out.push({ k: 't', s, x: b.x, y: b.y - up + (i - (b.lines.length - 1) / 2) * lh + c.size * 0.35, px: c.size, b: bold(n), c: ink }));
  return out;
}

// ---------------------------------------------------------------------------
// Lines between shapes
// ---------------------------------------------------------------------------
export type P = [number, number];
export const DIR: Record<Side, P> = { t: [0, -1], r: [1, 0], b: [0, 1], l: [-1, 0] };
const SIDES: Side[] = ['b', 'r', 'l', 't'];
export const port = (b: Box, s: Side): P => (s === 't' ? [b.x, b.t] : s === 'b' ? [b.x, b.b] : s === 'l' ? [b.l, b.y] : [b.r, b.y]);
export interface Way {
  as: Side;
  bs: Side;
  va: number;
  pts: P[];
  /** Part that can be moved by hand: its index in pts, and whether it moves sideways (x) or up and down (y). */
  move?: { i: number; axis: 'x' | 'y' };
}
const STUB = 22;
const reach = (b: Box, s: Side) => (s === 't' || s === 'b' ? b.h : b.w) / 2;
type Bounds = { lo: number; hi: number };
/** Path with right angles. `va`: 0 normal, 1 to 4 other ways around. */
function elbow(A: Box, B: Box, as: Side, bs: Side, va: number, m: number, bx: Bounds, by: Bounds): Way | null {
  // Written for a start that goes up or down; a sideways start is the same with x and y swapped.
  const swap = as === 'l' || as === 'r';
  const sw = (p: P): P => (swap ? [p[1], p[0]] : p);
  const p = sw(port(A, as));
  const q = sw(port(B, bs));
  const ds = sw(DIR[as])[1];
  const [dx, dy] = sw(DIR[bs]);
  const bound = swap ? by : bx;
  let pts: P[];
  let move: { i: number; axis: 'x' | 'y' } | undefined;
  if (dy) {
    const room = (q[1] - p[1]) * ds;
    if (dy === -ds && (room >= 30 || (room >= 6 && Math.abs(p[0] - q[0]) < 0.6))) {
      if (va > 2) return null;
      const near = Math.min(STUB, Math.abs(q[1] - p[1]) / 2);
      const y = (va === 1 ? p[1] + ds * near : va === 2 ? q[1] - ds * near : (p[1] + q[1]) / 2) + m;
      pts = Math.abs(p[0] - q[0]) < 0.6 && !m ? [p, q] : [p, [p[0], y], [q[0], y], q];
      if (pts.length > 2) move = { i: 1, axis: 'y' };
    } else if (dy === -ds) {
      const a0 = swap ? [A.t, A.b, B.t, B.b] : [A.l, A.r, B.l, B.r];
      const gap = a0[2] - a0[1] > 24 ? (a0[1] + a0[2]) / 2 : a0[0] - a0[3] > 24 ? (a0[0] + a0[3]) / 2 : null;
      if (va === 0 && gap === null) return null;
      const x = (va === 0 ? gap! : va === 1 ? bound.lo - 24 : va === 2 ? bound.hi + 24 : va === 3 ? bound.lo - 42 : bound.hi + 42) + m;
      const y1 = p[1] + ds * STUB;
      const y2 = q[1] + dy * STUB;
      pts = [p, [p[0], y1], [x, y1], [x, y2], [q[0], y2], q];
      move = { i: 2, axis: 'x' };
    } else {
      if (va > 1) return null;
      const y = (ds > 0 ? Math.max(p[1], q[1]) : Math.min(p[1], q[1])) + ds * (va ? 40 : STUB) + m;
      pts = [p, [p[0], y], [q[0], y], q];
      move = { i: 1, axis: 'y' };
    }
  } else if ((q[1] - p[1]) * ds > 8 && (p[0] - q[0]) * dx > 8) {
    if (va) return null;
    pts = [p, [p[0], q[1]], q];
  } else {
    if (va > 1) return null;
    const y = p[1] + ds * (va ? 40 : STUB) + m;
    const x = q[0] + dx * STUB;
    pts = [p, [p[0], y], [x, y], [x, q[1]], q];
    move = { i: 1, axis: 'y' };
  }
  if (swap) {
    pts = pts.map(sw);
    if (move) move.axis = move.axis === 'x' ? 'y' : 'x';
  }
  return { as, bs, va, pts, move };
}
const hits = (a: P, b: P, r: Box, pad: number) => Math.min(a[0], b[0]) < r.r + pad && Math.max(a[0], b[0]) > r.l - pad && Math.min(a[1], b[1]) < r.b + pad && Math.max(a[1], b[1]) > r.t - pad;
function crosses(a: P, b: P, r: Box): boolean {
  if (!hits(a, b, r, 4)) return false;
  if (a[0] === b[0] || a[1] === b[1]) return true;
  // A slanting line: walk along it.
  for (let i = 1; i < 12; i++) {
    const x = a[0] + ((b[0] - a[0]) * i) / 12;
    const y = a[1] + ((b[1] - a[1]) * i) / 12;
    if (x > r.l && x < r.r && y > r.t && y < r.b) return true;
  }
  return false;
}
const along = (a: number, b: number, c: number, d: number) => Math.max(0, Math.min(Math.max(a, b), Math.max(c, d)) - Math.max(Math.min(a, b), Math.min(c, d)));

/** Finds a way for every line: short, few bends, not through other shapes and not on top of another line. */
export function routes(c: Chart, only?: Set<string>, old?: Map<string, Way>): Map<string, Way> {
  const out = new Map<string, Way>();
  const boxes = new Map(c.nodes.map((n) => [n.id, box(n, c.size)] as const));
  const all = [...boxes.entries()];
  const kind = new Map(c.nodes.map((n) => [n.id, n.k] as const));
  const used = new Map<string, number>(); // "id|side|out" -> how often
  const done: { l: Ln; w: Way }[] = [];
  const pref = (s: Side, out_: boolean) => {
    const main: Side = c.dir === 'TB' ? (out_ ? 'b' : 't') : out_ ? 'r' : 'l';
    const back: Side = c.dir === 'TB' ? (out_ ? 't' : 'b') : out_ ? 'l' : 'r';
    return s === main ? 0 : s === back ? 70 : out_ ? 14 : 26;
  };
  const keep = (l: Ln, w: Way) => {
    out.set(l.id, w);
    done.push({ l, w });
    for (const k of [`${l.a}|${w.as}|o`, `${l.b}|${w.bs}|i`]) used.set(k, (used.get(k) ?? 0) + 1);
  };
  const order = only && old ? [...c.lines].sort((a, b) => Number(only.has(a.id)) - Number(only.has(b.id))) : c.lines;
  for (const l of order) {
    const A = boxes.get(l.a);
    const B = boxes.get(l.b);
    if (!A || !B) continue;
    if (only && old && !only.has(l.id) && old.has(l.id)) {
      keep(l, old.get(l.id)!);
      continue;
    }
    // Shapes near enough to be in the way.
    const L = Math.min(A.l, B.l) - 60;
    const R = Math.max(A.r, B.r) + 60;
    const T = Math.min(A.t, B.t) - 60;
    const D = Math.max(A.b, B.b) + 60;
    const near = all.filter(([, r]) => r.r > L && r.l < R && r.b > T && r.t < D);
    const bx: Bounds = { lo: Math.min(A.l, B.l), hi: Math.max(A.r, B.r) };
    const by: Bounds = { lo: Math.min(A.t, B.t), hi: Math.max(A.b, B.b) };
    for (const [, r] of near) {
      if (r.b > Math.min(A.y, B.y) && r.t < Math.max(A.y, B.y)) (bx.lo = Math.min(bx.lo, r.l)), (bx.hi = Math.max(bx.hi, r.r));
      if (r.r > Math.min(A.x, B.x) && r.l < Math.max(A.x, B.x)) (by.lo = Math.min(by.lo, r.t)), (by.hi = Math.max(by.hi, r.b));
    }
    let best: Way | null = null;
    let price = Infinity;
    for (const as of l.as ? [l.as] : SIDES)
      for (const bs of l.bs ? [l.bs] : SIDES)
        for (const va of c.route !== 'elbow' ? [0] : l.va !== undefined ? [l.va] : [0, 1, 2, 3, 4]) {
          const w = c.route === 'elbow' ? elbow(A, B, as, bs, va, l.m ?? 0, bx, by) : ({ as, bs, va: 0, pts: [port(A, as), port(B, bs)] } as Way);
          if (!w) continue;
          let cost = pref(as, true) + pref(bs, false) + reach(A, as) + reach(B, bs) + va * 6 + (w.pts.length - 2) * 26;
          const o1 = used.get(`${l.a}|${as}|o`) ?? 0;
          if (o1) cost += kind.get(l.a) === 'choice' ? 260 : 24;
          if (used.get(`${l.a}|${as}|i`)) cost += 110;
          if (used.get(`${l.b}|${bs}|o`)) cost += 110;
          if (kind.get(l.b) === 'choice' && pref(bs, false)) cost += 60;
          if (c.route !== 'elbow') {
            // Leave and arrive through the side that faces the other shape.
            const [p, q] = w.pts;
            const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
            const f1 = ((q[0] - p[0]) * DIR[as][0] + (q[1] - p[1]) * DIR[as][1]) / len;
            const f2 = ((p[0] - q[0]) * DIR[bs][0] + (p[1] - q[1]) * DIR[bs][1]) / len;
            cost += (2 - f1 - f2) * 90;
          }
          for (let i = 1; i < w.pts.length && cost < price; i++) {
            const a = w.pts[i - 1];
            const b = w.pts[i];
            cost += Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
            for (const [id, r] of near) {
              if (id === l.a || id === l.b) {
                if (hits(a, b, r, -2)) cost += 700;
              } else if (crosses(a, b, r)) cost += 900;
            }
            for (const { l: o, w: v } of done) {
              if (o.b === l.b || (o.a === l.a && kind.get(l.a) !== 'choice')) continue;
              for (let j = 1; j < v.pts.length; j++) {
                const e = v.pts[j - 1];
                const f = v.pts[j];
                if ((a[0] - e[0]) * (b[0] - e[0]) < 0 && (e[1] - a[1]) * (f[1] - a[1]) < 0 && a[1] === b[1] && e[0] === f[0]) cost += 240;
                else if ((a[1] - e[1]) * (b[1] - e[1]) < 0 && (e[0] - a[0]) * (f[0] - a[0]) < 0 && a[0] === b[0] && e[1] === f[1]) cost += 240;
                if (a[0] === b[0] && e[0] === f[0] && Math.abs(a[0] - e[0]) < 7) cost += Math.min(300, along(a[1], b[1], e[1], f[1]) * 5);
                else if (a[1] === b[1] && e[1] === f[1] && Math.abs(a[1] - e[1]) < 7) cost += Math.min(300, along(a[0], b[0], e[0], f[0]) * 5);
              }
            }
          }
          if (cost < price) {
            price = cost;
            best = w;
          }
        }
    // A way chosen by hand can become impossible after the shapes moved: take the plain one.
    best ??= elbow(A, B, l.as ?? 'b', l.bs ?? 't', 0, 0, bx, by) ?? elbow(A, B, l.as ?? 'b', l.bs ?? 't', 2, 0, bx, by) ?? { as: 'b', bs: 't', va: 0, pts: [port(A, 'b'), port(B, 't')] };
    keep(l, best);
  }
  return out;
}

const handles = (w: Way): [P, P, P, P] => {
  const p = w.pts[0];
  const q = w.pts[w.pts.length - 1];
  const d = Math.max(24, Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.42);
  return [p, [p[0] + DIR[w.as][0] * d, p[1] + DIR[w.as][1] * d], [q[0] + DIR[w.bs][0] * d, q[1] + DIR[w.bs][1] * d], q];
};
/** Points along the line as it is drawn, for the words and for taps. */
export function trace(c: Chart, w: Way): P[] {
  if (c.route !== 'curve') return w.pts;
  const [a, b, d, e] = handles(w);
  return Array.from({ length: 25 }, (_, i) => {
    const t = i / 24;
    const u = 1 - t;
    const f = (k: 0 | 1) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * d[k] + t * t * t * e[k];
    return [f(0), f(1)] as P;
  });
}
export function lengthOf(pts: P[]): number {
  let s = 0;
  for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return s;
}
export function pointAt(pts: P[], d: number): P {
  for (let i = 1; i < pts.length; i++) {
    const s = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (d <= s || i === pts.length - 1) {
      const t = s ? Math.min(1, Math.max(0, d / s)) : 0;
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
    }
    d -= s;
  }
  return pts[0];
}
export interface Label {
  x: number;
  y: number;
  w: number;
  h: number;
  lines: string[];
  px: number;
}
export function label(c: Chart, l: Ln, w: Way): Label | null {
  if (!l.t?.trim()) return null;
  const px = c.size - 1;
  const lines = wrapPx(l.t, 130, px, false);
  const wide = Math.max(...lines.map((s) => textW(s, px))) + 10;
  const high = lines.length * px * LINE + 4;
  const pts = trace(c, w);
  const len = lengthOf(pts);
  const fromChoice = c.nodes.find((n) => n.id === l.a)?.k === 'choice';
  const [dx] = DIR[w.as];
  const d = l.p !== undefined ? l.p * len : fromChoice ? Math.min(len / 2, dx ? wide / 2 + 8 : high / 2 + 6) : len / 2;
  const [x, y] = pointAt(pts, d);
  return { x, y, w: wide, h: high, lines, px };
}
const LINE_INK = '#4a5b66';
function head(tip: P, from: P, c: string): Prim {
  const a = Math.atan2(tip[1] - from[1], tip[0] - from[0]);
  const at = (back: number, side: number): P => [tip[0] - Math.cos(a) * back - Math.sin(a) * side, tip[1] - Math.sin(a) * back + Math.cos(a) * side];
  const p = at(10, 4.8);
  const q = at(10, -4.8);
  return { k: 'p', d: [['M', ...tip], ['L', ...p], ['L', ...q], ['Z']], fill: c };
}
export function linePrims(c: Chart, l: Ln, w: Way): Prim[] {
  const ink = c.look === 'plain' ? '#1c1c22' : LINE_INK;
  const arrows = l.ar ?? (c.type === 'flow' ? 1 : 0);
  const pts = trace(c, w).map((p) => [...p] as P);
  const n = pts.length - 1;
  const tip = pts[n];
  const tail = pts[0];
  const before = c.route === 'curve' ? handles(w)[2] : pts[n - 1];
  const after = c.route === 'curve' ? handles(w)[1] : pts[1];
  // The line ends inside the arrow head, not at its tip.
  const back = (p: P, q: P): P => {
    const s = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const k = Math.min(7, s) / s;
    return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
  };
  const end = arrows ? back(tip, before) : tip;
  const start = arrows === 2 ? back(tail, after) : tail;
  let d: Cmd[];
  if (c.route === 'curve') {
    const [, h1, h2] = handles(w);
    d = [['M', ...start], ['C', ...h1, ...h2, ...end]];
  } else {
    d = [['M', ...start]];
    const q = [start, ...pts.slice(1, n), end];
    for (let i = 1; i < q.length - 1; i++) {
      const [a, b, e] = [q[i - 1], q[i], q[i + 1]];
      const s1 = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const s2 = Math.hypot(e[0] - b[0], e[1] - b[1]);
      const r = Math.min(8, s1 / 2, s2 / 2);
      if (r < 1) {
        d.push(['L', ...b]);
        continue;
      }
      const u: P = [(b[0] - a[0]) / s1, (b[1] - a[1]) / s1];
      const v: P = [(e[0] - b[0]) / s2, (e[1] - b[1]) / s2];
      d.push(['L', b[0] - u[0] * r, b[1] - u[1] * r], ['C', b[0] - u[0] * r * 0.45, b[1] - u[1] * r * 0.45, b[0] + v[0] * r * 0.45, b[1] + v[1] * r * 0.45, b[0] + v[0] * r, b[1] + v[1] * r]);
    }
    d.push(['L', ...end]);
  }
  const out: Prim[] = [{ k: 'p', d, stroke: ink, lw: 1.6, dash: l.dash ? [6, 4] : undefined }];
  if (arrows) out.push(head(tip, before, ink));
  if (arrows === 2) out.push(head(tail, after, ink));
  return out;
}
export function labelPrims(c: Chart, b: Label): Prim[] {
  const out: Prim[] = [{ k: 'p', d: rectPath(b.x - b.w / 2, b.y - b.h / 2, b.x + b.w / 2, b.y + b.h / 2, 5), fill: '#ffffff' }];
  b.lines.forEach((s, i) => out.push({ k: 't', s, x: b.x, y: b.y + (i - (b.lines.length - 1) / 2) * b.px * LINE + b.px * 0.35, px: b.px, c: c.look === 'plain' ? '#1c1c22' : '#24343d' }));
  return out;
}
/** The whole chart, back to front. */
export function prims(c: Chart, ways = routes(c)): Prim[] {
  const lines = c.lines.filter((l) => ways.has(l.id));
  return [
    ...lines.flatMap((l) => linePrims(c, l, ways.get(l.id)!)),
    ...c.nodes.flatMap((n) => nodePrims(c, n)),
    ...lines.flatMap((l) => {
      const b = label(c, l, ways.get(l.id)!);
      return b ? labelPrims(c, b) : [];
    }),
  ];
}
export interface Frame {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** Smallest frame around everything. */
export function frame(c: Chart, ways: Map<string, Way>, pad = 24): Frame {
  if (!c.nodes.length) return { x: 0, y: 0, w: 200, h: 120 };
  let [l, t, r, d] = [Infinity, Infinity, -Infinity, -Infinity];
  const add = (x0: number, y0: number, x1: number, y1: number) => {
    l = Math.min(l, x0);
    t = Math.min(t, y0);
    r = Math.max(r, x1);
    d = Math.max(d, y1);
  };
  for (const n of c.nodes) {
    const b = box(n, c.size);
    add(b.l, b.t, b.r, b.b);
  }
  for (const ln of c.lines) {
    const w = ways.get(ln.id);
    if (!w) continue;
    for (const p of trace(c, w)) add(p[0], p[1], p[0], p[1]);
    const b = label(c, ln, w);
    if (b) add(b.x - b.w / 2, b.y - b.h / 2, b.x + b.w / 2, b.y + b.h / 2);
  }
  return { x: l - pad, y: t - pad, w: r - l + 2 * pad, h: d - t + 2 * pad };
}

// ---------------------------------------------------------------------------
// Outputs
// ---------------------------------------------------------------------------
export const FAMILY = 'Helvetica, Arial, "Liberation Sans", "Noto Sans Devanagari", "Nirmala UI", "Kohinoor Devanagari", "Devanagari MT", "Mangal", "TL Deva", sans-serif';
const r2 = (n: number) => Math.round(n * 100) / 100;
export const pathD = (d: Cmd[]) => d.map(([op, ...n]) => op + n.map((v) => r2(v as number)).join(' ')).join('');
/** Signs that are not allowed in an SVG file (from pasted text) and halves of a cut emoji are left out. */
const xml = (t: string) => escapeHtml(t.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|\p{Cs}/gu, ''));
/** A stand-alone SVG file. All words are escaped. */
export function toSvg(c: Chart, o: { clear?: boolean } = {}): string {
  const ways = routes(c);
  const f = frame(c, ways);
  const body = prims(c, ways).map((p) =>
    p.k === 'p'
      ? `<path d="${pathD(p.d)}" fill="${p.fill ?? 'none'}"${p.stroke ? ` stroke="${p.stroke}" stroke-width="${p.lw ?? 1}" stroke-linejoin="round"` : ''}${p.dash ? ` stroke-dasharray="${p.dash.join(' ')}"` : ''}/>`
      : `<text x="${r2(p.x)}" y="${r2(p.y)}" font-size="${p.px}"${p.b ? ' font-weight="700"' : ''} fill="${p.c}" text-anchor="middle">${xml(p.s)}</text>`,
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${r2(f.w)}" height="${r2(f.h)}" viewBox="${r2(f.x)} ${r2(f.y)} ${r2(f.w)} ${r2(f.h)}" font-family="${escapeHtml(FAMILY)}">
${c.name ? `<title>${xml(c.name)}</title>\n` : ''}${o.clear ? '' : `<rect x="${r2(f.x)}" y="${r2(f.y)}" width="${r2(f.w)}" height="${r2(f.h)}" fill="#ffffff"/>\n`}${body.join('\n')}
</svg>
`;
}
/** Draw on a canvas or PDF surface. mm = millimetres for one pixel of the chart; x, y = where the frame starts. */
export function drawOn(q: Surf, c: Chart, x = 0, y = 0, mm = MM) {
  const ways = routes(c);
  const f = frame(c, ways);
  const X = (v: number) => x + (v - f.x) * mm;
  const Y = (v: number) => y + (v - f.y) * mm;
  for (const p of prims(c, ways))
    if (p.k === 't') q.text(p.s, X(p.x), Y(p.y), { z: (p.px * mm) / PT, b: p.b, c: p.c, al: 'c' });
    else q.path(p.d.map(([op, ...n]) => [op, ...n.map((v, i) => (i % 2 ? Y(v as number) : X(v as number)))] as Cmd), { fill: p.fill, stroke: p.stroke, lw: (p.lw ?? 1) * mm, dash: p.dash?.map((v) => v * mm) });
}

// ---------------------------------------------------------------------------
// Tidy layout
// ---------------------------------------------------------------------------
function parts(c: Chart): Nd[][] {
  const next = new Map<string, string[]>(c.nodes.map((n) => [n.id, []]));
  for (const l of c.lines) {
    next.get(l.a)?.push(l.b);
    next.get(l.b)?.push(l.a);
  }
  const seen = new Set<string>();
  const byId = new Map(c.nodes.map((n) => [n.id, n]));
  const out: Nd[][] = [];
  for (const n of c.nodes) {
    if (seen.has(n.id)) continue;
    const part: Nd[] = [];
    const todo = [n.id];
    seen.add(n.id);
    while (todo.length) {
      const id = todo.pop()!;
      part.push(byId.get(id)!);
      for (const m of next.get(id)!) if (!seen.has(m)) seen.add(m), todo.push(m);
    }
    out.push(c.nodes.filter((x) => part.includes(x)));
  }
  return out;
}

function layered(c: Chart, nodes: Nd[]) {
  const LR = c.dir === 'LR';
  const ids = new Set(nodes.map((n) => n.id));
  const lines = c.lines.filter((l) => ids.has(l.a) && ids.has(l.b) && l.a !== l.b);
  const bx = new Map(nodes.map((n) => [n.id, box(n, c.size)]));
  const across = (id: string) => (LR ? bx.get(id)!.h : bx.get(id)!.w);
  const deep = (id: string) => (LR ? bx.get(id)!.w : bx.get(id)!.h);
  // Lines that go back to an earlier shape are turned round for the ranking.
  const outs = new Map<string, Ln[]>(nodes.map((n) => [n.id, []]));
  const ins = new Map<string, number>(nodes.map((n) => [n.id, 0]));
  for (const l of lines) {
    outs.get(l.a)!.push(l);
    ins.set(l.b, ins.get(l.b)! + 1);
  }
  const state = new Map<string, number>();
  const turned = new Set<string>();
  const found: string[] = [];
  const visit = (id: string) => {
    // No recursion: a long chain must not fill the stack.
    const st: [string, number][] = [[id, 0]];
    state.set(id, 1);
    found.push(id);
    while (st.length) {
      const top = st[st.length - 1];
      const l = outs.get(top[0])![top[1]++];
      if (!l) {
        state.set(top[0], 2);
        st.pop();
      } else if (state.get(l.b) === 1) turned.add(l.id);
      else if (!state.has(l.b)) {
        state.set(l.b, 1);
        found.push(l.b);
        st.push([l.b, 0]);
      }
    }
  };
  const roots = [...nodes].sort((a, b) => Number(ins.get(a.id)! > 0) - Number(ins.get(b.id)! > 0) || Number(b.k === 'start') - Number(a.k === 'start'));
  for (const n of roots) if (!state.has(n.id)) visit(n.id);
  const edges = lines.map((l) => (turned.has(l.id) ? { a: l.b, b: l.a, l, back: true } : { a: l.a, b: l.b, l, back: false }));
  // Rank = longest way from the top.
  const rank = new Map<string, number>(nodes.map((n) => [n.id, 0]));
  const waits = new Map<string, number>(nodes.map((n) => [n.id, 0]));
  for (const e of edges) waits.set(e.b, waits.get(e.b)! + 1);
  const queue = nodes.filter((n) => !waits.get(n.id)).map((n) => n.id);
  for (let i = 0; i < queue.length; i++)
    for (const e of edges)
      if (e.a === queue[i]) {
        rank.set(e.b, Math.max(rank.get(e.b)!, rank.get(e.a)! + 1));
        waits.set(e.b, waits.get(e.b)! - 1);
        if (!waits.get(e.b)) queue.push(e.b);
      }
  // Notes stand next to the shape they belong to.
  for (const n of nodes) {
    if (n.k !== 'note') continue;
    const e = edges.filter((x) => x.a === n.id || x.b === n.id);
    if (e.length === 1) rank.set(n.id, rank.get(e[0].a === n.id ? e[0].b : e[0].a)!);
  }
  const low = Math.min(...rank.values());
  const layers: string[][] = [];
  for (const id of found) (layers[rank.get(id)! - low] ??= []).push(id);
  for (let i = 0; i < layers.length; i++) layers[i] ??= [];
  // Long lines get a place in every row they pass.
  type Link = { a: string; b: string; w: number };
  const links: Link[] = [];
  const size = new Map<string, number>(nodes.map((n) => [n.id, across(n.id)]));
  // The way that goes on longest stays in one straight column, the other answers go to the side.
  const deepest = new Map<string, number>(nodes.map((n) => [n.id, 0]));
  for (const id of [...queue].reverse()) for (const e of edges) if (e.a === id && !e.back) deepest.set(id, Math.max(deepest.get(id)!, deepest.get(e.b)! + 1));
  const goesOn = new Map<string, string>();
  const bestIn = new Map<string, (typeof edges)[number]>();
  for (const e of edges) {
    const had = bestIn.get(e.b);
    if (!e.back && (!had || rank.get(e.a)! > rank.get(had.a)!)) bestIn.set(e.b, e);
  }
  for (const n of nodes) {
    let top: (typeof edges)[number] | null = null;
    for (const e of edges) if (!e.back && e.a === n.id && bestIn.get(e.b) === e && (!top || deepest.get(e.b)! > deepest.get(top.b)!)) top = e;
    if (top) goesOn.set(n.id, top.l.id);
  }
  let k = 0;
  // Very many long lines would make thousands of places and freeze a phone: the longest then go around outside.
  let places = 0;
  const passes = new Set([...edges].sort((a, b) => Math.abs(rank.get(a.b)! - rank.get(a.a)!) - Math.abs(rank.get(b.b)! - rank.get(b.a)!)).filter((e) => (places += Math.abs(rank.get(e.b)! - rank.get(e.a)!)) < 1200));
  for (const e of edges) {
    if (!passes.has(e)) continue;
    const w = e.back ? 0.4 : goesOn.get(e.a) === e.l.id ? 8 : 1;
    const r1 = rank.get(e.a)! - low;
    const r2_ = rank.get(e.b)! - low;
    let prev = e.a;
    for (let r = r1 + 1; r < r2_; r++) {
      const id = `~${k++}`;
      size.set(id, 26);
      layers[r].push(id);
      links.push({ a: prev, b: id, w: prev === e.a ? Math.min(w, 1) : 4 });
      prev = id;
    }
    if (r1 !== r2_) links.push({ a: prev, b: e.b, w: prev === e.a ? w : Math.min(w, 1) });
  }
  const up = new Map<string, Link[]>();
  const down = new Map<string, Link[]>();
  for (const x of links) {
    (up.get(x.b) ?? up.set(x.b, []).get(x.b)!).push(x);
    (down.get(x.a) ?? down.set(x.a, []).get(x.a)!).push(x);
  }
  // Order in each row: average of the neighbours, keep the version with the fewest crossings.
  const crossings = (ls: string[][]) => {
    let s = 0;
    const pos = new Map(ls.flatMap((l) => l.map((id, i) => [id, i] as const)));
    for (const layer of ls) {
      const e = layer.flatMap((id) => (down.get(id) ?? []).map((x) => [pos.get(x.a)!, pos.get(x.b)!]));
      for (let i = 0; i < e.length; i++) for (let j = i + 1; j < e.length; j++) if ((e[i][0] - e[j][0]) * (e[i][1] - e[j][1]) < 0) s++;
    }
    return s;
  };
  let cur = layers.map((l) => [...l]);
  let best = cur;
  let least = crossings(cur);
  for (let pass = 0; pass < 10 && least; pass++) {
    const dn = pass % 2 === 0;
    const seq_ = cur.map((_, i) => (dn ? i : cur.length - 1 - i));
    cur = cur.map((l) => [...l]);
    for (const i of seq_) {
      const other = cur[dn ? i - 1 : i + 1];
      if (!other) continue;
      const pos = new Map(other.map((id, j) => [id, j]));
      const val = new Map(
        cur[i].map((id, j) => {
          const at = ((dn ? up : down).get(id) ?? []).map((x) => pos.get(dn ? x.a : x.b)!).filter((v) => v !== undefined);
          return [id, at.length ? at.reduce((a, b) => a + b, 0) / at.length : j] as const;
        }),
      );
      cur[i].sort((a, b) => val.get(a)! - val.get(b)!);
    }
    const n = crossings(cur);
    if (n < least) {
      least = n;
      best = cur;
    }
  }
  // Place in the row.
  const GAP = LR ? 30 : 44;
  const x = new Map<string, number>();
  const gaps = best.map((l) => l.map((id, i) => (i ? (size.get(l[i - 1])! + size.get(id)!) / 2 + (id[0] === '~' || l[i - 1][0] === '~' ? 22 : GAP) : 0)));
  best.forEach((l) => l.forEach((id) => x.set(id, 0)));
  // Shapes of one straight column move together as a block.
  const lead = new Map<string, string>([...x.keys()].map((id) => [id, id]));
  const members = new Map<string, string[]>([...x.keys()].map((id) => [id, [id]]));
  const right = new Map<string, [string, number][]>();
  const left = new Map<string, [string, number][]>();
  best.forEach((l, r) =>
    l.forEach((id, i) => {
      if (!i) return;
      right.set(l[i - 1], [[id, gaps[r][i]]]);
      left.set(id, [[l[i - 1], gaps[r][i]]]);
    }),
  );
  /** Is there a way to the right from one block to the other? Then they can not stand in one column. */
  const leads = (from: string, to: string) => {
    const seen = new Set([from]);
    const todo = [from];
    while (todo.length)
      for (const m of members.get(todo.pop()!)!)
        for (const [n] of right.get(m) ?? []) {
          const q = lead.get(n)!;
          if (q === to) return true;
          if (!seen.has(q)) {
            seen.add(q);
            todo.push(q);
          }
        }
    return false;
  };
  for (const e of [...links].sort((a, b) => b.w - a.w)) {
    if (e.w < 4) break;
    const p = lead.get(e.a)!;
    const q = lead.get(e.b)!;
    if (p === q || leads(p, q) || leads(q, p)) continue;
    for (const m of members.get(q)!) lead.set(m, p);
    members.get(p)!.push(...members.get(q)!);
    members.delete(q);
  }
  // Start as far left as possible, then pull every block towards its neighbours.
  const pos = new Map<string, number>();
  const place = (q: string): number => {
    const had = pos.get(q);
    if (had !== undefined) return had;
    let at = 0;
    for (const m of members.get(q)!) for (const [n, g] of left.get(m) ?? []) at = Math.max(at, place(lead.get(n)!) + g);
    pos.set(q, at);
    return at;
  };
  const blocks = [...members.keys()];
  blocks.forEach(place);
  for (let pass = 0; pass < 60; pass++)
    for (const q of pass % 2 ? blocks : [...blocks].reverse()) {
      let lo = -Infinity;
      let hi = Infinity;
      let sum = 0;
      let wt = 0;
      for (const m of members.get(q)!) {
        for (const [n, g] of left.get(m) ?? []) lo = Math.max(lo, pos.get(lead.get(n)!)! + g);
        for (const [n, g] of right.get(m) ?? []) hi = Math.min(hi, pos.get(lead.get(n)!)! - g);
        for (const e of [...(up.get(m) ?? []), ...(down.get(m) ?? [])]) {
          const o = lead.get(e.a === m ? e.b : e.a)!;
          if (o === q) continue;
          sum += e.w * pos.get(o)!;
          wt += e.w;
        }
      }
      if (wt) pos.set(q, Math.min(hi, Math.max(lo, sum / wt)));
    }
  for (const id of [...x.keys()]) x.set(id, pos.get(lead.get(id)!)!);
  let y = 0;
  best.forEach((l, r) => {
    const real = l.filter((id) => id[0] !== '~');
    const hh = Math.max(20, ...real.map(deep));
    for (const id of real) {
      const n = nodes.find((v) => v.id === id)!;
      const a = Math.round(x.get(id)!);
      const b = Math.round(y + hh / 2);
      [n.x, n.y] = LR ? [b, a] : [a, b];
    }
    const words = Math.max(0, ...edges.filter((e) => e.l.t && [rank.get(e.a)! - low, rank.get(e.b)! - low - 1].includes(r)).map((e) => (LR ? Math.min(140, textW(e.l.t!, c.size)) : 14)));
    y += hh + (LR ? 56 : 46) + words;
  });
}

/** Org chart (downwards) and mind map (to both sides). */
function tree(c: Chart, nodes: Nd[]) {
  const ids = new Set(nodes.map((n) => n.id));
  const kids = new Map<string, Nd[]>(nodes.map((n) => [n.id, []]));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const taken = new Set<string>();
  const hasIn = new Set(c.lines.filter((l) => ids.has(l.a) && ids.has(l.b)).map((l) => l.b));
  const root = nodes.find((n) => !hasIn.has(n.id)) ?? nodes[0];
  taken.add(root.id);
  const todo = [root];
  const main = new Set<string>();
  for (let i = 0; i < todo.length; i++)
    for (const l of c.lines)
      if (l.a === todo[i].id && byId.has(l.b) && !taken.has(l.b)) {
        taken.add(l.b);
        main.add(l.id);
        kids.get(l.a)!.push(byId.get(l.b)!);
        todo.push(byId.get(l.b)!);
      }
  for (const n of nodes)
    if (!taken.has(n.id)) {
      kids.get(root.id)!.push(n);
      todo.push(n);
      taken.add(n.id);
    }
  const mind = c.type === 'mind';
  const B = (n: Nd) => box(n, c.size);
  const breadth = new Map<string, number>();
  const gap = mind ? 14 : 26;
  for (const n of [...todo].reverse()) {
    const k = kids.get(n.id)!;
    const own = mind ? B(n).h : B(n).w;
    breadth.set(n.id, Math.max(own, k.reduce((a, x) => a + breadth.get(x.id)! + gap, -gap)));
  }
  const setSides = (id: string, as: Side, bs: Side) => {
    const l = c.lines.find((x) => main.has(x.id) && x.b === id);
    if (l) Object.assign(l, { as, bs, m: undefined, va: 0 });
  };
  if (!mind) {
    // One row for each level.
    const level = new Map<string, number>([[root.id, 0]]);
    const high: number[] = [];
    for (const n of todo) {
      const v = level.get(n.id)!;
      high[v] = Math.max(high[v] ?? 0, B(n).h);
      for (const k of kids.get(n.id)!) level.set(k.id, v + 1);
    }
    const top = high.map((_, i) => high.slice(0, i).reduce((a, b) => a + b + 54, 0));
    const put = (n: Nd, x0: number) => {
      const v = level.get(n.id)!;
      const w = breadth.get(n.id)!;
      n.y = Math.round(top[v] + B(n).h / 2);
      const k = kids.get(n.id)!;
      let at = x0 + (w - k.reduce((a, x) => a + breadth.get(x.id)! + gap, -gap)) / 2;
      for (const x of k) {
        put(x, at);
        setSides(x.id, 'b', 't');
        at += breadth.get(x.id)! + gap;
      }
      // In the middle of its boxes, and exactly above one that is nearly there.
      n.x = Math.round(k.length ? (k[0].x + k[k.length - 1].x) / 2 : x0 + w / 2);
      n.x = k.find((c_) => Math.abs(c_.x - n.x) < 10)?.x ?? n.x;
    };
    put(root, 0);
    return;
  }
  root.x = 0;
  root.y = 0;
  const first = kids.get(root.id)!;
  // Fill the right side until it holds half of the height.
  const total = first.reduce((a, x) => a + breadth.get(x.id)! + gap, 0);
  let cut = first.length;
  if (first.length > 2) {
    let sum = 0;
    let off = Infinity;
    first.forEach((n, i) => {
      sum += breadth.get(n.id)! + gap;
      if (Math.abs(sum - total / 2) < off) {
        off = Math.abs(sum - total / 2);
        cut = i + 1;
      }
    });
  }
  const side = (list: Nd[], from: Nd, dir: 1 | -1) => {
    let at = from.y - list.reduce((a, x) => a + breadth.get(x.id)! + gap, -gap) / 2;
    for (const n of list) {
      const b = breadth.get(n.id)!;
      n.y = Math.round(at + b / 2);
      n.x = Math.round(from.x + dir * (B(from).w / 2 + 56 + B(n).w / 2));
      setSides(n.id, dir > 0 ? 'r' : 'l', dir > 0 ? 'l' : 'r');
      side(kids.get(n.id)!, n, dir);
      at += b + gap;
    }
  };
  side(first.slice(0, cut), root, 1);
  side(first.slice(cut), root, -1);
}

/** Puts every shape in its place and lets the lines find their own way again. */
export function tidy(c: Chart) {
  if (!c.nodes.length) return;
  for (const l of c.lines) for (const k of ['as', 'bs', 'va', 'm', 'p'] as const) delete l[k];
  let x = 0;
  for (const part of parts(c)) {
    if (c.type === 'flow') layered(c, part);
    else tree(c, part);
    const bs = part.map((n) => box(n, c.size));
    const l = Math.min(...bs.map((b) => b.l));
    const t = Math.min(...bs.map((b) => b.t));
    const r = Math.max(...bs.map((b) => b.r));
    for (const n of part) {
      n.x = Math.round(n.x - l + x);
      n.y = Math.round(n.y - t);
    }
    x += r - l + 60;
  }
}
