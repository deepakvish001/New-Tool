/**
 * Reads a photo or scan of a sheet made by _exampack-omr-layout.ts. Steps: find the four corner marks, read the
 * small QR code (it holds the layout), map millimetres to pixels, correct small bends block by block with the
 * printed rings, and measure how dark every bubble is. Nothing here touches the page.
 */
import { decode, place, SIZE, type Cfg, type Place, type Spot } from './_exampack-omr-layout';

export interface Gray {
  w: number;
  h: number;
  d: Uint8Array;
}
/** -1 blank, -2 more than one, otherwise the choice. `sure` false: a person should look at it. */
export interface Row {
  pick: number;
  sure: boolean;
  /** How full every bubble is, 0 to 1. */
  f: number[];
}
export interface Read {
  cfg: Cfg;
  rows: Row[];
  roll: Row[];
  set: Row | null;
  /** 3 × 3 map from millimetres to picture points. */
  H: number[];
  /** Small shifts per block, mm, for drawing on the straightened picture. */
  warn: string[];
}
export class SheetError extends Error {}

// ---------------------------------------------------------------------------
// Pixels
// ---------------------------------------------------------------------------
export function toGray(rgba: Uint8ClampedArray, w: number, h: number): Gray {
  const d = new Uint8Array(w * h);
  for (let i = 0, j = 0; i < d.length; i++, j += 4) d[i] = (rgba[j] * 77 + rgba[j + 1] * 150 + rgba[j + 2] * 29) >> 8;
  return { w, h, d };
}
export function shrinkTo(g: Gray, side: number): { g: Gray; k: number } {
  const k = Math.max(1, Math.max(g.w, g.h) / side);
  if (k === 1) return { g, k };
  const w = Math.floor(g.w / k);
  const h = Math.floor(g.h / k);
  const d = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.floor(y * k);
    const y1 = Math.max(y0 + 1, Math.floor((y + 1) * k));
    for (let x = 0; x < w; x++) {
      const x0 = Math.floor(x * k);
      const x1 = Math.max(x0 + 1, Math.floor((x + 1) * k));
      let s = 0;
      for (let yy = y0; yy < y1; yy++) for (let xx = x0, o = yy * g.w; xx < x1; xx++) s += g.d[o + xx];
      d[y * w + x] = s / ((y1 - y0) * (x1 - x0));
    }
  }
  return { g: { w, h, d }, k };
}
export function sample(g: Gray, x: number, y: number): number {
  if (x < 0) x = 0;
  else if (x > g.w - 1.001) x = g.w - 1.001;
  if (y < 0) y = 0;
  else if (y > g.h - 1.001) y = g.h - 1.001;
  const x0 = x | 0;
  const y0 = y | 0;
  const fx = x - x0;
  const fy = y - y0;
  const o = y0 * g.w + x0;
  const { d, w } = g;
  return (d[o] * (1 - fx) + d[o + 1] * fx) * (1 - fy) + (d[o + w] * (1 - fx) + d[o + w + 1] * fx) * fy;
}

// ---------------------------------------------------------------------------
// Corner marks
// ---------------------------------------------------------------------------
interface Blob2 {
  x: number;
  y: number;
  a: number;
}
/** Solid dark spots that are about as wide as they are tall. */
export function blobs(g: Gray, share: number): Blob2[] {
  const { w, h, d } = g;
  const sum = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let r = 0;
    for (let x = 0; x < w; x++) {
      r += d[y * w + x];
      sum[(y + 1) * (w + 1) + x + 1] = sum[y * (w + 1) + x + 1] + r;
    }
  }
  const half = Math.round(Math.max(w, h) / 22);
  const dark = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - half);
    const y1 = Math.min(h, y + half + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - half);
      const x1 = Math.min(w, x + half + 1);
      const mean = (sum[y1 * (w + 1) + x1] - sum[y0 * (w + 1) + x1] - sum[y1 * (w + 1) + x0] + sum[y0 * (w + 1) + x0]) / ((y1 - y0) * (x1 - x0));
      if (d[y * w + x] < mean * share) dark[y * w + x] = 1;
    }
  }
  const out: Blob2[] = [];
  const stackX = new Int32Array(w * h);
  const biggest = w * h * 0.004;
  for (let s = 0; s < dark.length; s++) {
    if (dark[s] !== 1) continue;
    let n = 0;
    let top = 0;
    stackX[top++] = s;
    dark[s] = 2;
    let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
    let x0 = w, x1 = 0, y0 = h, y1 = 0;
    while (top) {
      const p = stackX[--top];
      const x = p % w;
      const y = (p - x) / w;
      n++;
      sx += x;
      sy += y;
      sxx += x * x;
      syy += y * y;
      sxy += x * y;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      if (x > 0 && dark[p - 1] === 1) (dark[p - 1] = 2), (stackX[top++] = p - 1);
      if (x < w - 1 && dark[p + 1] === 1) (dark[p + 1] = 2), (stackX[top++] = p + 1);
      if (y > 0 && dark[p - w] === 1) (dark[p - w] = 2), (stackX[top++] = p - w);
      if (y < h - 1 && dark[p + w] === 1) (dark[p + w] = 2), (stackX[top++] = p + w);
    }
    if (n < 16 || n > biggest) continue;
    const mx = sx / n;
    const my = sy / n;
    const a = sxx / n - mx * mx + 1 / 12;
    const b = syy / n - my * my + 1 / 12;
    const c = sxy / n - mx * my;
    const det = Math.max(1e-6, a * b - c * c);
    // 0.955 for any solid parallelogram, less for rings, letters and lines.
    const solid = n / (4 * Math.PI * Math.sqrt(det));
    const tr = a + b;
    const dif = Math.sqrt(Math.max(0, tr * tr - 4 * det));
    const long = Math.sqrt((tr + dif) / Math.max(1e-6, tr - dif));
    if (solid < 0.86 || long > 2) continue;
    if (n / ((x1 - x0 + 1) * (y1 - y0 + 1)) < 0.45) continue;
    out.push({ x: mx, y: my, a: n });
  }
  return out;
}

export function homography(from: Spot[], to: Spot[]): number[] {
  // Eight equations, solved by elimination.
  const A: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const { x, y } = from[i];
    const { x: u, y: v } = to[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  }
  for (let c = 0; c < 8; c++) {
    let p = c;
    for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    if (Math.abs(A[c][c]) < 1e-12) throw new SheetError('The four corner marks could not be used.');
    for (let r = 0; r < 8; r++) {
      if (r === c) continue;
      const f = A[r][c] / A[c][c];
      if (f) for (let k = c; k < 9; k++) A[r][k] -= f * A[c][k];
    }
  }
  return [...A.map((r, i) => r[8] / r[i]), 1];
}
export const at = (H: number[], x: number, y: number): Spot => {
  const w = H[6] * x + H[7] * y + H[8];
  return { x: (H[0] * x + H[1] * y + H[2]) / w, y: (H[3] * x + H[4] * y + H[5]) / w };
};

interface Quad {
  p: Spot[];
  a: number;
  score: number;
}
export function quads(b: Blob2[]): Quad[] {
  const list = b.sort((p, q) => q.a - p.a).slice(0, 46);
  const out: Quad[] = [];
  const n = list.length;
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      if (list[i].a > list[j].a * 3.2) break;
      for (let k = j + 1; k < n; k++) {
        if (list[i].a > list[k].a * 3.2) break;
        for (let l = k + 1; l < n; l++) {
          if (list[i].a > list[l].a * 3.2) break;
          const four = [list[i], list[j], list[k], list[l]];
          const cx = (four[0].x + four[1].x + four[2].x + four[3].x) / 4;
          const cy = (four[0].y + four[1].y + four[2].y + four[3].y) / 4;
          four.sort((p, q) => Math.atan2(p.y - cy, p.x - cx) - Math.atan2(q.y - cy, q.x - cx));
          const s = four.map((p, m) => Math.hypot(four[(m + 1) % 4].x - p.x, four[(m + 1) % 4].y - p.y));
          const A = (s[0] + s[2]) / 2;
          const B = (s[1] + s[3]) / 2;
          const long = Math.max(A, B);
          const short = Math.min(A, B);
          const ratio = long / short;
          if (ratio < 1.12 || ratio > 1.95) continue;
          const skew = Math.abs(Math.log(s[0] / s[2])) + Math.abs(Math.log(s[1] / s[3]));
          if (skew > 0.9) continue;
          const area = (list[i].a + list[j].a + list[k].a + list[l].a) / 4;
          const size = Math.sqrt(area) / long;
          if (size < 0.014 || size > 0.042) continue;
          // All corners must turn the same way.
          let turn = 0;
          for (let m = 0; m < 4; m++) {
            const [p, q, r] = [four[m], four[(m + 1) % 4], four[(m + 2) % 4]];
            if ((q.x - p.x) * (r.y - q.y) - (q.y - p.y) * (r.x - q.x) > 0) turn++;
          }
          if (turn !== 4) continue;
          // Clockwise on the screen, beginning so that the first side is a short one.
          const p = A < B ? four : [four[1], four[2], four[3], four[0]];
          out.push({ p: p.map(({ x, y }) => ({ x, y })), a: area, score: Math.log(long) * 1.6 - Math.abs(Math.log(ratio / 1.465)) * 1.5 - skew - Math.log(list[i].a / list[l].a) * 0.5 });
        }
      }
    }
  return out.sort((x, y) => y.score - x.score).slice(0, 14);
}
/** Centre of the dark square near a point of the full picture. */
function refine(g: Gray, c: Spot, half: number): Spot {
  let { x, y } = c;
  for (let round = 0; round < 2; round++) {
    const R = Math.max(3, half * 1.45);
    const x0 = Math.max(0, Math.round(x - R));
    const x1 = Math.min(g.w - 1, Math.round(x + R));
    const y0 = Math.max(0, Math.round(y - R));
    const y1 = Math.min(g.h - 1, Math.round(y + R));
    let lo = 255;
    let hi = 0;
    for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) {
      const v = g.d[yy * g.w + xx];
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
    const mid = (lo + hi) / 2;
    let sx = 0, sy = 0, n = 0;
    for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) {
      const v = g.d[yy * g.w + xx];
      if (v < mid) {
        // Weight by darkness: half-dark edge points count half.
        const k = Math.min(1, (mid - v) / ((hi - lo) * 0.3 + 1));
        sx += xx * k;
        sy += yy * k;
        n += k;
      }
    }
    if (n < 4) return c;
    if (Math.hypot(sx / n - c.x, sy / n - c.y) > half) return c;
    x = sx / n;
    y = sy / n;
  }
  return { x, y };
}

// ---------------------------------------------------------------------------
type QrReader = (d: Uint8ClampedArray, w: number, h: number) => string | null;
/** The QR code cut out straight, with the contrast pulled up. */
function qrCrop(g: Gray, H: number[], q: Place['qr'], side: number, pad: number): Uint8ClampedArray {
  const v = new Float32Array(side * side);
  const step = (q.s + 2 * pad) / side;
  let i = 0;
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    const p = at(H, q.x - pad + (x + 0.5) * step, q.y - pad + (y + 0.5) * step);
    v[i++] = sample(g, p.x, p.y);
  }
  const sorted = Float32Array.from(v).sort();
  const lo = sorted[Math.floor(v.length * 0.04)];
  const hi = Math.max(lo + 12, sorted[Math.floor(v.length * 0.93)]);
  const out = new Uint8ClampedArray(side * side * 4);
  for (let j = 0; j < v.length; j++) {
    out[j * 4] = out[j * 4 + 1] = out[j * 4 + 2] = ((v[j] - lo) / (hi - lo)) * 255;
    out[j * 4 + 3] = 255;
  }
  return out;
}
const dummy = (per: 1 | 2 | 4): Cfg => ({ per, n: 10, o: 4, cols: 1, roll: 0, sets: 0, hy: 60, lab: 0, code: 'AAAA' });

/** Mean darkness on the ring minus just outside it: high when the rings lie where they should. */
function ringScore(g: Gray, H: number[], spots: Spot[], r: number, dx: number, dy: number): number {
  let s = 0;
  for (const b of spots) {
    const c = at(H, b.x + dx, b.y + dy);
    const ex = at(H, b.x + dx + r, b.y + dy);
    const ey = at(H, b.x + dx, b.y + dy + r);
    const ux = ex.x - c.x, uy = ex.y - c.y, vx = ey.x - c.x, vy = ey.y - c.y;
    for (const [i, j] of CIRCLE) s += sample(g, c.x + (ux * i + vx * j) * 1.34, c.y + (uy * i + vy * j) * 1.34) - sample(g, c.x + ux * i + vx * j, c.y + uy * i + vy * j);
  }
  return s / (spots.length * CIRCLE.length);
}
const CIRCLE = Array.from({ length: 16 }, (_, i) => [Math.cos((i * Math.PI) / 8), Math.sin((i * Math.PI) / 8)]);
const DISC = [[0, 0], ...[0.3, 0.55, 0.76].flatMap((r, k) => Array.from({ length: 6 + k * 5 }, (_, i) => {
  const a = (i / (6 + k * 5)) * Math.PI * 2 + k;
  return [r * Math.cos(a), r * Math.sin(a)];
}))];
const AROUND = Array.from({ length: 12 }, (_, i) => [1.36 * Math.cos((i * Math.PI) / 6 + 0.26), 1.36 * Math.sin((i * Math.PI) / 6 + 0.26)]);

function align(g: Gray, H: number[], spots: Spot[], r: number, from: Spot): { d: Spot; s: number } {
  let best = { x: from.x, y: from.y };
  let top = ringScore(g, H, spots, r, best.x, best.y);
  for (const [reach, step] of [[1.35, 0.45], [0.3, 0.15], [0.08, 0.08]]) {
    const c = { ...best };
    for (let x = -reach; x <= reach + 1e-9; x += step) for (let y = -reach; y <= reach + 1e-9; y += step) {
      const s = ringScore(g, H, spots, r, c.x + x, c.y + y);
      if (s > top + 1e-6) (top = s), (best = { x: c.x + x, y: c.y + y });
    }
  }
  return { d: best, s: top };
}
/** How dark the inside of a bubble is compared with the paper around it, 0 to 1. */
function darkness(g: Gray, H: number[], b: Spot, r: number): number {
  const c = at(H, b.x, b.y);
  const ex = at(H, b.x + r, b.y);
  const ey = at(H, b.x, b.y + r);
  const ux = ex.x - c.x, uy = ex.y - c.y, vx = ey.x - c.x, vy = ey.y - c.y;
  const paper = AROUND.map(([i, j]) => sample(g, c.x + ux * i + vx * j, c.y + uy * i + vy * j)).sort((p, q) => q - p);
  const white = Math.max(20, (paper[1] + paper[2] + paper[3]) / 3);
  let s = 0;
  for (const [i, j] of DISC) s += sample(g, c.x + ux * i + vx * j, c.y + uy * i + vy * j);
  return Math.max(0, Math.min(1, 1 - s / DISC.length / white));
}
const middle = (v: number[], share = 0.5) => (v.length ? [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * share))] : 0);

export const FULL = 0.55;
/** Next to a full bubble a rubbed-out one may stay a little grey; in an empty row even a small tick counts. */
const LEFT = 0.3;
const HINT = 0.11;
/** Printed letters differ by less than this in darkness. */
const LETTERS = 0.09;
/** Decide one row. Anything between empty and full, and any double mark, is left to a person. */
export function decide(f: number[]): Row {
  const on = f.map((x, i) => [x, i]).filter(([x]) => x >= FULL);
  const EMPTY = on.length ? LEFT : HINT;
  const half = f.filter((x) => x > EMPTY && x < FULL).length;
  if (on.length === 1) return { pick: on[0][1], sure: !half, f };
  if (on.length > 1) return { pick: -2, sure: !half && on.length < 4, f };
  if (half) return { pick: half === 1 ? f.findIndex((x) => x > EMPTY) : -1, sure: false, f };
  return { pick: -1, sure: true, f };
}

/** Are there really four dark squares with light paper around them, and the small bar? */
function marksFit(g: Gray, H: number[], pl: Place): boolean {
  const mean = (x: number, y: number, rx: number, ry: number) => {
    let s = 0;
    for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) {
      const p = at(H, x + rx * i, y + ry * j);
      if (p.x < 0 || p.y < 0 || p.x > g.w - 1 || p.y > g.h - 1) return -1;
      s += sample(g, p.x, p.y);
    }
    return s / 9;
  };
  const a = pl.mark;
  const paper = (x: number, y: number) => {
    const v = [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([i, j]) => {
      const p = at(H, x + i * (a / 2 + 1.1), y + j * (a / 2 + 1.1));
      return sample(g, p.x, p.y);
    });
    return Math.min(...v);
  };
  for (const m of pl.marks) {
    const inside = mean(m.x, m.y, a * 0.33, a * 0.33);
    if (inside < 0 || inside > paper(m.x, m.y) * 0.72) return false;
  }
  const b = pl.bar;
  const bar = mean(b.x + b.w / 2, b.y + b.h / 2, 0.1, b.h * 0.3);
  const next = mean(b.x + b.w + 1.3, b.y + b.h / 2, 0.1, b.h * 0.3);
  return bar >= 0 && bar < next * 0.8;
}
/** How well all printed rings fit, small bends allowed. */
function ringFit(g: Gray, H: number[], pl: Place): number {
  const pick = [0, pl.cols.length - 1].flatMap((k) => [pl.cols[k].from, Math.max(pl.cols[k].from, pl.cols[k].to - 4)]);
  return Math.min(...pick.map((i) => align(g, H, pl.q.slice(i, i + 4).flat(), pl.r, { x: 0, y: 0 }).s));
}

export function readSheet(g: Gray, qr: QrReader, fallback: Cfg | null): Read {
  if (Math.max(g.w, g.h) < 700) throw new SheetError('This picture is too small to read. Take a new photo from closer up, or scan at 150 DPI or more.');
  let found = null as { cfg: Cfg; q: Spot[]; s: number } | null;
  let any = false;
  let second = null as { q: Spot[]; s: number } | null;
  // A soft photo needs another size or a stricter idea of "dark".
  let wait: { q: Spot[]; H: number[]; per: number }[] = [];
  for (const [side, share] of [[1000, 0.68], [1500, 0.75], [760, 0.6]]) {
    const small = shrinkTo(g, side);
    for (const c of quads(blobs(small.g, share))) {
      const half = (Math.sqrt(c.a) * small.k) / 2;
      const q = c.p.map((p) => refine(g, { x: (p.x + 0.5) * small.k - 0.5, y: (p.y + 0.5) * small.k - 0.5 }, half));
      const long = (Math.hypot(q[1].x - q[2].x, q[1].y - q[2].y) + Math.hypot(q[0].x - q[3].x, q[0].y - q[3].y)) / 2;
      const size = (half * 2) / long;
      const pers = ([1, 2, 4] as const).slice().sort((a, b) => Math.abs(size - MARKS[a]) - Math.abs(size - MARKS[b]));
      for (const per of pers) {
        const pl = place(dummy(per));
        for (const turn of [0, 2]) {
          const pts = [0, 1, 2, 3].map((i) => q[(i + turn) % 4]);
          let H: number[];
          try {
            H = homography(pl.marks, pts);
          } catch {
            continue;
          }
          if (!marksFit(g, H, pl)) continue;
          any = true;
          let cfg: Cfg | null = null;
          for (const [side2, pad] of [[190, 1.2], [300, 2], [250, 0.6], [360, 3]] as const) {
            const text = qr(qrCrop(g, H, pl.qr, side2, pad), side2, side2);
            cfg = text ? decode(text) : null;
            if (cfg) break;
          }
          if (cfg?.per === per) {
            const s = ringFit(g, H, place(cfg));
            if (!found || s > found.s) found = { cfg, q: pts, s };
          } else if (!cfg) wait.push({ q: pts, H, per });
          if (!cfg && fallback?.per === per) {
            const s = ringFit(g, H, place(fallback));
            if (s > 5 && (!second || s > second.s)) second = { q: pts, s };
          }
        }
      }
    }
    // The code may be readable only through a slightly wrong frame: try it with the other frames too.
    if (found) for (const w of wait) if (w.per === found.cfg.per) {
      const s = ringFit(g, w.H, place(found.cfg));
      if (s > found.s) found = { cfg: found.cfg, q: w.q, s };
    }
    wait = [];
    if (found && found.s > 5) break;
  }
  const warn: string[] = [];
  if (!found) {
    if (fallback && second) {
      found = { cfg: fallback, ...second };
      warn.push('The small code on the sheet could not be read, so the settings of the first tab were used. Check that they belong to this sheet.');
    } else throw new SheetError(any ? 'The small square code on the sheet could not be read. Take a sharper photo from straight above with good light.' : 'The four black corner marks were not found. The whole sheet must be in the picture, flat, on a plain ground, one sheet per picture.');
  }
  const { cfg } = found;
  const pl = place(cfg);
  const H = homography(pl.marks, found.q);
  const px = Math.hypot(found.q[1].x - found.q[0].x, found.q[1].y - found.q[0].y) / (pl.marks[1].x - pl.marks[0].x);
  if (px < 4.6) warn.push('This picture has few details. A closer or sharper photo is read more safely.');

  // Small bends of the paper: every block of about five rows is moved until its printed rings fit.
  const shiftOf = new Map<Spot, Spot>();
  const scores: number[] = [];
  const chain = (groups: Spot[][], r: number) => {
    let d: Spot = { x: 0, y: 0 };
    for (const spots of groups) {
      const a = align(g, H, spots, r, d);
      const b = d.x || d.y ? align(g, H, spots, r, { x: 0, y: 0 }) : a;
      const best = b.s > a.s * 1.15 ? b : a;
      d = Math.hypot(best.d.x, best.d.y) > 3 ? { x: 0, y: 0 } : best.d;
      scores.push(best.s);
      for (const s of spots) shiftOf.set(s, d);
    }
  };
  for (const col of pl.cols) {
    const groups: Spot[][] = [];
    for (let i = col.from; i < col.to; i += 5) {
      const part = pl.q.slice(i, Math.min(col.to, i + 5)).flat();
      if (groups.length && col.to - i < 3) groups[groups.length - 1].push(...part);
      else groups.push(part);
    }
    chain(groups, pl.r);
  }
  if (cfg.roll) {
    const row = (a: number, b: number) => pl.roll.flatMap((c) => c.slice(a, b));
    chain([row(0, 5), row(5, 10)], pl.r2);
  }
  if (cfg.sets) chain([pl.set], pl.r2);
  // Rings that do not lie where they should mean that every answer would be read from the wrong place.
  if (found.s < 5 || Math.min(...scores) < 2.5) throw new SheetError('The bubbles of this sheet could not be lined up. Lay the sheet flat and take a sharper photo from straight above.');
  if (middle(scores) < 9) warn.push('The printed rings are hard to see. Check the reading, or take a photo with more light.');

  const measure = (b: Spot, r: number) => {
    const d = shiftOf.get(b) ?? { x: 0, y: 0 };
    return darkness(g, H, { x: b.x + d.x, y: b.y + d.y }, r);
  };
  const raw = pl.q.map((row) => row.map((b) => measure(b, pl.r)));
  const rawRoll = pl.roll.map((c) => c.map((b) => measure(b, pl.r2)));
  const rawSet = pl.set.map((b) => measure(b, pl.r2));
  // An empty bubble is not white: ring and letter are measured on this very sheet.
  // Many pupils mark one letter most of the time, so a whole column can be full: it may not set its own zero then.
  const empty = middle(raw.flat(), 0.3);
  const own = Array.from({ length: cfg.o }, (_, j) => middle(raw.map((r) => r[j]), 0.3));
  const pale = own.filter((v) => v < empty + LETTERS);
  const base = own.map((v) => (v < empty + LETTERS ? v : Math.max(empty, ...pale)));
  const baseRoll = rawRoll.length ? middle(rawRoll.flat(), 0.4) : middle(rawSet, 0.3);
  const tops = [...raw.map((r) => Math.max(...r.map((v, j) => v - base[j]))), ...rawRoll.map((c) => Math.max(...c) - baseRoll)].filter((v) => v > 0.12);
  // Pencil is paler than a pen: "full" is what this pupil usually does, but never less than a clear grey.
  const full = Math.max(0.3, Math.min(0.75, tops.length >= 3 ? middle(tops, 0.5) * 0.95 : 0.55));
  const f = (v: number, b: number) => Math.max(0, Math.min(1, (v - b) / full));
  return {
    cfg, H, warn,
    rows: raw.map((r) => decide(r.map((v, j) => f(v, base[j])))),
    roll: rawRoll.map((c) => decide(c.map((v) => f(v, baseRoll)))),
    set: rawSet.length ? decide(rawSet.map((v) => f(v, baseRoll))) : null,
  };
}
const MARKS: Record<1 | 2 | 4, number> = { 1: 6 / 277, 2: 5 / 193, 4: 4 / 134.5 };

/** The sheet seen straight from above, `k` points per millimetre. */
export function straighten(src: ImageData, H: number[], per: number, k: number): ImageData {
  const [w, h] = SIZE[per];
  const W = Math.round(w * k);
  const HH = Math.round(h * k);
  const out = new ImageData(W, HH);
  const s = src.data;
  const o = out.data;
  const sw = src.width;
  const sh = src.height;
  let j = 0;
  for (let y = 0; y < HH; y++) {
    const my = (y + 0.5) / k;
    for (let x = 0; x < W; x++, j += 4) {
      const mx = (x + 0.5) / k;
      const q = H[6] * mx + H[7] * my + 1;
      const px = (H[0] * mx + H[1] * my + H[2]) / q;
      const py = (H[3] * mx + H[4] * my + H[5]) / q;
      if (px < 0 || py < 0 || px >= sw - 1 || py >= sh - 1) {
        o[j] = o[j + 1] = o[j + 2] = 235;
        o[j + 3] = 255;
        continue;
      }
      const x0 = px | 0;
      const y0 = py | 0;
      const fx = px - x0;
      const fy = py - y0;
      const i = (y0 * sw + x0) * 4;
      const a = (1 - fx) * (1 - fy), b = fx * (1 - fy), c = (1 - fx) * fy, d = fx * fy;
      for (let m = 0; m < 3; m++) o[j + m] = s[i + m] * a + s[i + 4 + m] * b + s[i + sw * 4 + m] * c + s[i + sw * 4 + 4 + m] * d;
      o[j + 3] = 255;
    }
  }
  return out;
}
