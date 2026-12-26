/**
 * OMR sheet geometry and drawing. Everything a reader needs is in Cfg, and Cfg is printed on the sheet as a
 * small QR code, so the printed sheet and the checking tab can never use different places. Millimetres.
 */
import QRCode from 'qrcode';
import type { Doc } from '../documents/_docs-studio';
import { deva, mix, PT, qr as drawQr, wrap, type Surf } from '../documents/_docs-draw';

export interface Cfg {
  /** Sheets on one A4 page. */
  per: 1 | 2 | 4;
  n: number;
  /** Choices per question. */
  o: number;
  cols: number;
  /** Digits of the roll number, 0 = none. */
  roll: number;
  /** Booklet sets, 0 = none. */
  sets: number;
  /** Where the answers begin, mm from the top. */
  hy: number;
  lab: 0 | 1 | 2;
  /** Four characters to tell one test from another. */
  code: string;
}
export const LABELS = [['A', 'B', 'C', 'D', 'E'], ['1', '2', '3', '4', '5'], ['क', 'ख', 'ग', 'घ', 'ङ']];
export const SETS = ['A', 'B', 'C', 'D'];
export const SIZE: Record<number, [number, number]> = { 1: [210, 297], 2: [148.5, 210], 4: [105, 148.5] };
const MARK: Record<number, number> = { 1: 6, 2: 5, 4: 4 };
const INSET: Record<number, number> = { 1: 7, 2: 6, 4: 5 };
const QR: Record<number, number> = { 1: 19, 2: 17, 4: 15 };
const SIDE: Record<number, number> = { 1: 10, 2: 8, 4: 7 };

/**
 * Twelve characters, so the QR code has the smallest size with strong error correction and is still read in a poor
 * photo: "T1", six characters with the packed layout, four with the test code.
 */
const PER = [1, 2, 4] as const;
const SIZES = [3, 191, 2, 6, 13, 5, 256, 3];
export const encode = (c: Cfg) => {
  const v = [PER.indexOf(c.per), c.n - 10, c.o - 4, c.cols - 1, c.roll, c.sets, c.hy, c.lab];
  return `T1${v.reduce((n, x, i) => n * SIZES[i] + x, 0).toString(36).toUpperCase().padStart(6, '0')}${c.code}`;
};
export function decode(s: string): Cfg | null {
  const m = /^T1([0-9A-Z]{6})([0-9A-Z]{4})$/.exec(s.trim());
  if (!m) return null;
  let n = parseInt(m[1], 36);
  const v: number[] = [];
  for (let i = SIZES.length - 1; i >= 0; i--) {
    v[i] = n % SIZES[i];
    n = Math.floor(n / SIZES[i]);
  }
  if (n) return null;
  const c = { per: PER[v[0]], n: v[1] + 10, o: v[2] + 4, cols: v[3] + 1, roll: v[4], sets: v[5], hy: v[6], lab: v[7], code: m[2] } as Cfg;
  try {
    place(c);
    return c;
  } catch {
    return null;
  }
}

export interface Spot {
  x: number;
  y: number;
}
export interface Place {
  w: number;
  h: number;
  mark: number;
  /** Centres of the corner marks: top left, top right, bottom right, bottom left. */
  marks: Spot[];
  /** Small bar that tells which way is up. */
  bar: { x: number; y: number; w: number; h: number };
  qr: { x: number; y: number; s: number };
  /** Bubble radius. */
  r: number;
  /** Radius of the roll number and set bubbles. */
  r2: number;
  q: Spot[][];
  roll: Spot[][];
  set: Spot[];
  rowH: number;
  /** Column boxes of the answers. */
  cols: { x: number; w: number; from: number; to: number; num: number }[];
  /** Left edge of the roll number and set block. */
  side: number;
  top: number;
  rollPitch: [number, number];
}
export const rollTop = (per: number) => INSET[per] + QR[per] + 3;
const RP: Record<number, [number, number]> = { 1: [5.4, 5], 2: [5, 4.8], 4: [4.7, 4.4] };
/** Height of the roll number block: words, boxes for the pen, ten rows. */
export const rollHeight = (per: number) => 4 + RP[per][0] + 1.5 + 10 * RP[per][1] + 2;
export const rowsOf = (c: Pick<Cfg, 'n' | 'cols'>) => Math.ceil(c.n / c.cols);
/** Free height for the answers. */
const room = (c: Pick<Cfg, 'per' | 'hy'>) => SIZE[c.per][1] - INSET[c.per] - MARK[c.per] - 1.5 - c.hy;
const NUM: Record<number, number> = { 1: 8, 2: 7.4, 4: 6.6 };
const optPitch = (c: Pick<Cfg, 'per' | 'o' | 'cols'>) => ((SIZE[c.per][0] - 2 * SIDE[c.per]) / c.cols - NUM[c.per] - 1.6) / c.o;
const MIN_ROW = 4.6;
const MIN_OPT = 4.4;
export const fits = (c: Pick<Cfg, 'per' | 'n' | 'o' | 'cols' | 'hy'>) => optPitch(c) >= MIN_OPT && room(c) / rowsOf(c) >= MIN_ROW;
/** Fewest columns with comfortable rows, or the only ones that fit. */
export function bestCols(c: Pick<Cfg, 'per' | 'n' | 'o' | 'hy'>): number | null {
  const ok = [1, 2, 3, 4, 5, 6].filter((cols) => fits({ ...c, cols }));
  const high = (cols: number) => room(c) / rowsOf({ n: c.n, cols });
  const size = (cols: number) => Math.min(high(cols), optPitch({ ...c, cols }));
  return ok.find((cols) => high(cols) >= 6.2) ?? ok.sort((a, b) => size(b) - size(a))[0] ?? null;
}
export function maxQuestions(c: Pick<Cfg, 'per' | 'o' | 'hy'>): number {
  let best = 0;
  for (let cols = 1; cols <= 6; cols++) if (optPitch({ ...c, cols }) >= MIN_OPT) best = Math.max(best, cols * Math.floor(room(c) / MIN_ROW + 1e-9));
  return Math.min(200, best);
}

export function place(c: Cfg): Place {
  const [w, h] = SIZE[c.per];
  if (!(c.n >= 10 && c.n <= 200) || !(c.cols >= 1 && c.cols <= 6) || c.roll > 12 || !fits(c)) throw new Error('This layout does not fit on the sheet.');
  const mark = MARK[c.per];
  const a = INSET[c.per] + mark / 2;
  const L = SIDE[c.per];
  const rows = rowsOf(c);
  const rowH = Math.min(8, room(c) / rows);
  const cw = (w - 2 * L) / c.cols;
  const op = Math.min(7, optPitch(c));
  const r = Math.min(2.4, 0.41 * Math.min(rowH, op));
  const cols: Place['cols'] = [];
  const q: Spot[][] = [];
  for (let k = 0; k < c.cols; k++) {
    const from = k * rows;
    const to = Math.min(c.n, from + rows);
    if (from >= to) break;
    const x = L + k * cw;
    // Wide columns: numbers and bubbles stand in the middle.
    const num = NUM[c.per] + Math.max(0, (cw - NUM[c.per] - 1.6 - op * c.o) / 2);
    cols.push({ x, w: cw, from, to, num });
    for (let i = from; i < to; i++) q.push(Array.from({ length: c.o }, (_, j) => ({ x: x + num + op * (j + 0.5), y: c.hy + rowH * (i - from + 0.5) })));
  }
  const [px, py] = RP[c.per];
  const top = rollTop(c.per);
  const setW = c.sets ? px + 5 : 0;
  const side = w - L - 1 - c.roll * px - setW;
  const y0 = top + 4 + px + 1.5;
  const r2 = 0.41 * Math.min(px, py);
  const roll = Array.from({ length: c.roll }, (_, d) => Array.from({ length: 10 }, (_, v) => ({ x: side + setW + px * (d + 0.5), y: y0 + py * (v + 0.5) })));
  const set = Array.from({ length: c.sets }, (_, v) => ({ x: side + px / 2, y: y0 + py * (v + 0.5) }));
  return {
    w, h, mark, marks: [{ x: a, y: a }, { x: w - a, y: a }, { x: w - a, y: h - a }, { x: a, y: h - a }],
    bar: { x: a + mark / 2 + 1.6, y: a - mark / 2, w: mark * 0.4, h: mark },
    qr: { x: w - INSET[c.per] - mark - 2 - QR[c.per], y: INSET[c.per], s: QR[c.per] },
    r, r2, q, roll, set, rowH, cols, side, top, rollPitch: [px, py],
  };
}

export interface Look {
  school: string;
  exam: string;
  /** One box per line. */
  fields: string[];
  note: string;
  logo?: HTMLImageElement;
  ink: string;
  words: { roll: string; set: string; fill: string };
}
const FIELD_H: Record<number, number> = { 1: 9.4, 2: 8.6, 4: 7.4 };
/** Where the answers begin for these contents, whole millimetres. */
export function answerTop(c: Pick<Cfg, 'per' | 'roll' | 'sets'>, look: Pick<Look, 'fields' | 'note'>): number {
  const top = rollTop(c.per);
  const full = !c.roll && !c.sets;
  // Without roll number bubbles two boxes stand next to each other.
  const lines = full ? Math.ceil(look.fields.length / 2) : 0;
  const left = lines * FIELD_H[c.per] + (look.note.trim() && full ? (c.per === 4 ? 10 : 12) : 0) + 4;
  const block = c.roll ? rollHeight(c.per) : c.sets ? 4 + RP[c.per][0] + 1.5 + c.sets * RP[c.per][1] + 2 : 0;
  // Beside the bubbles stand the boxes and, below them, the instructions.
  const beside = full ? left : look.fields.length * FIELD_H[c.per] + (look.note.trim() ? { 1: 8, 2: 9, 4: 9 }[c.per] : 2);
  return Math.ceil(Math.max(block, beside, 10) + top + 3);
}

/** Draw one sheet with its corner at 0,0. */
export function drawSheet(s: Surf, c: Cfg, look: Look) {
  const p = place(c);
  const ink = '#111111';
  const soft = look.ink;
  const L = SIDE[c.per];
  const z = { 1: 1, 2: 0.86, 4: 0.72 }[c.per];
  for (const m of p.marks) s.rect(m.x - p.mark / 2, m.y - p.mark / 2, p.mark, p.mark, { fill: ink });
  s.rect(p.bar.x, p.bar.y, p.bar.w, p.bar.h, { fill: ink });
  const m = QRCode.create(encode(c), { errorCorrectionLevel: 'Q' }).modules;
  drawQr(s, { size: m.size, data: m.data as ArrayLike<number> }, p.qr.x - 1, p.qr.y - 1, p.qr.s + 2, ink);
  s.text(c.code, p.qr.x + p.qr.s / 2, p.qr.y + p.qr.s + 1.9, { z: 6.5, c: '#444444', al: 'c', f: 'mono' });

  // Head: logo, school and test between the marks.
  const hx = p.bar.x + p.bar.w + 2.5;
  let hw = p.qr.x - 2 - hx;
  let tx = hx;
  const hh = p.qr.s - 1;
  if (look.logo) {
    s.img(look.logo, hx, p.qr.y, hh * 0.86, hh * 0.86, { fit: 'contain' });
    tx += hh * 0.86 + 2.5;
    hw -= hh * 0.86 + 2.5;
  }
  if (look.school.trim()) s.text(look.school.trim(), tx + hw / 2, p.qr.y + hh * 0.4, { z: 17 * z, b: true, c: ink, al: 'c', max: hw, two: false });
  if (look.exam.trim()) s.text(look.exam.trim(), tx + hw / 2, p.qr.y + hh * (look.school.trim() ? 0.8 : 0.5), { z: 11.5 * z, c: ink, al: 'c', max: hw });

  // Boxes for the pen.
  const block = c.roll || c.sets;
  const right = block ? p.side - 4 : p.w - L;
  const fh = FIELD_H[c.per];
  const two = !block;
  const cw = two ? (right - L - 5) / 2 : right - L;
  const label = { z: 9.5 * z, c: ink } as const;
  look.fields.forEach((f, i) => {
    const x = L + (two && i % 2 ? cw + 5 : 0);
    const y = p.top + (two ? Math.floor(i / 2) : i) * fh;
    if (y + fh > c.hy - 1) return;
    const lw = s.text(f, x, y + fh * 0.66, { ...label, max: cw * 0.6 });
    s.line(x + Math.min(lw, cw * 0.6) + 1.5, y + fh * 0.72, x + cw, y + fh * 0.72, '#555555', 0.2);
  });
  const ny = p.top + (two ? Math.ceil(look.fields.length / 2) : look.fields.length) * fh + 1.5;
  const free = c.hy - 3 - ny;
  if (look.note.trim() && free > 4) {
    let nz = 8.5 * z + (c.per === 4 ? 0.6 : 0);
    const o = () => ({ z: nz, c: ink, lh: deva.test(look.note) ? 1.42 : 1.25 });
    const line = () => nz * PT * o().lh;
    while (wrap(look.note, right - L, o()).length * line() > free && nz > 5) nz -= 0.25;
    s.para(look.note, L, ny, right - L, o(), Math.max(1, Math.floor(free / line())));
  }

  const ring = (b: Spot, r: number, t: string) => {
    s.circle(b.x, b.y, r, { stroke: soft, lw: 0.2 });
    // The letter is pale, so that an empty bubble stays light for the reader.
    s.text(t, b.x, b.y + r * 0.36, { z: r * 2.85, c: mixPale(soft), al: 'c' });
  };
  const [px] = p.rollPitch;
  if (c.sets) {
    s.text(look.words.set, p.side + px / 2, p.top + 2.6, { z: 7.5 * z + 1, c: ink, al: 'c', max: px + 3 });
    s.rect(p.side + 0.4, p.top + 4, px - 0.8, px - 0.4, { stroke: '#555555', lw: 0.2 });
    p.set.forEach((b, i) => ring(b, p.r2, SETS[i]));
  }
  if (c.roll) {
    const x0 = p.roll[0][0].x - px / 2;
    s.text(look.words.roll, x0 + (c.roll * px) / 2, p.top + 2.6, { z: 8.5 * z + 0.6, b: true, c: ink, al: 'c', max: c.roll * px });
    for (let d = 0; d < c.roll; d++) s.rect(x0 + d * px + 0.3, p.top + 4, px - 0.6, px - 0.4, { stroke: '#555555', lw: 0.2 });
    p.roll.forEach((col) => col.forEach((b, v) => ring(b, p.r2, String(v))));
  }

  // Answers.
  s.line(L, c.hy - 1.4, p.w - L, c.hy - 1.4, '#888888', 0.2);
  for (const col of p.cols) {
    if (col.from) s.line(col.x - 0.3, c.hy, col.x - 0.3, c.hy + p.rowH * rowsOf(c), '#bbbbbb', 0.15);
    for (let i = col.from; i < col.to; i++) {
      const y = p.q[i][0].y;
      if (i > col.from && (i - col.from) % 5 === 0) s.line(col.x + 1, y - p.rowH / 2, col.x + col.w - 1.5, y - p.rowH / 2, '#cccccc', 0.12);
      s.text(String(i + 1), col.x + col.num - 1.6, y + 1.05 * (p.r / 2), { z: Math.min(9.5, p.rowH * 1.72), c: ink, al: 'r', b: true });
      p.q[i].forEach((b, j) => ring(b, p.r, LABELS[c.lab][j]));
    }
  }
}
const mixPale = (c: string) => mix(c, '#ffffff', 0.55);

/** The sheets on A4 pages, with cutting lines. */
export function sheetDoc(c: Cfg, look: Look, file: string): Doc {
  place(c);
  const [w, h] = SIZE[c.per];
  const W = c.per === 2 ? 297 : 210;
  const H = c.per === 2 ? 210 : 297;
  return {
    w: W, h: H, file,
    pages: [(s) => {
      const nx = c.per === 1 ? 1 : 2;
      const ny = c.per === 4 ? 2 : 1;
      for (let i = 0; i < c.per; i++) s.sub((i % nx) * w, Math.floor(i / nx) * h, w, h, (z) => drawSheet(z, c, look));
      if (nx > 1) s.line(W / 2, 0, W / 2, H, '#999999', 0.15, [2, 2]);
      if (ny > 1) s.line(0, H / 2, W, H / 2, '#999999', 0.15, [2, 2]);
    }],
  };
}
