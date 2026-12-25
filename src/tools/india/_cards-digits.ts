/** Finds Aadhaar numbers, VIDs and QR codes on a page. Everything runs on the device. */
import { createCanvas } from '../../lib/ui';
import { charSpan, pdfjs, type PDFPageProxy } from '../pdf/_pdfjs';
import { verhoeffValid } from './_validators';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface Char {
  c: string;
  x0: number;
  x1: number;
}
/** A word that reads as digits. */
export interface Digits {
  chars: Char[];
  y0: number;
  y1: number;
}
export interface Hit {
  kind: 'number' | 'vid';
  /** All digits, kept in memory only to find the same number again. */
  digits: string;
  box: Rect;
  /** How much the line climbs or falls: 0 = level. */
  slope?: number;
}

// Letters the reader takes for digits.
const LIKE: Record<string, string> = { O: '0', o: '0', D: '0', Q: '0', I: '1', l: '1', i: '1', '|': '1', '!': '1', Z: '2', z: '2', S: '5', s: '5', G: '6', b: '6', B: '8', g: '9', q: '9' };

/** Turn a word into digits, or null when it is not one. A slash marks a date or an enrolment number. */
export function asDigits(chars: Char[], y0: number, y1: number): Digits | null {
  while (chars.length && /[^\dA-Za-z|!]/.test(chars[0].c)) chars = chars.slice(1);
  while (chars.length && /[^\dA-Za-z|!]/.test(chars[chars.length - 1].c)) chars = chars.slice(0, -1);
  const real = chars.filter((c) => /\d/.test(c.c)).length;
  if (!chars.length || real < Math.max(1, chars.length * 0.5)) return null;
  const out: Char[] = [];
  for (const c of chars) {
    if (/[-\s.·]/.test(c.c)) continue;
    const d = /\d/.test(c.c) ? c.c : LIKE[c.c];
    if (d === undefined) return null;
    out.push({ ...c, c: d });
  }
  return { chars: out, y0, y1 };
}

/** Words that stand next to each other on one line. */
function runs(words: Digits[]): Digits[][] {
  const left = [...words].sort((a, b) => a.chars[0].x0 - b.chars[0].x0);
  const used = new Set<Digits>();
  const out: Digits[][] = [];
  for (const w of left) {
    if (used.has(w)) continue;
    const run = [w];
    used.add(w);
    for (;;) {
      const a = run[run.length - 1];
      const ha = a.y1 - a.y0;
      const end = a.chars[a.chars.length - 1].x1;
      let best: Digits | null = null;
      for (const b of left) {
        if (used.has(b)) continue;
        const hb = b.y1 - b.y0;
        const gap = b.chars[0].x0 - end;
        const over = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
        if (gap < -0.3 * ha || gap > 1.9 * Math.max(ha, hb) || over < 0.45 * Math.min(ha, hb) || ha / hb > 1.7 || hb / ha > 1.7) continue;
        if (!best || b.chars[0].x0 < best.chars[0].x0) best = b;
      }
      if (!best) break;
      run.push(best);
      used.add(best);
    }
    out.push(run);
  }
  return out;
}

const text = (w: Digits[]) => w.map((x) => x.chars.map((c) => c.c).join('')).join('');
/** Box around some characters of a run, with room for the edges of the ink. `next` is never touched. */
function around(run: Digits[], from: number, to: number): Rect {
  const all = run.flatMap((w) => w.chars.map((c) => ({ ...c, y0: w.y0, y1: w.y1 })));
  const part = all.slice(from, to);
  const y0 = Math.min(...part.map((c) => c.y0));
  const y1 = Math.max(...part.map((c) => c.y1));
  const hh = y1 - y0;
  const x0 = Math.min(...part.map((c) => c.x0)) - hh * 0.22;
  const last = Math.max(...part.map((c) => c.x1));
  const next = all[to];
  const x1 = next ? Math.min(last + hh * 0.22, Math.max(last, (last + next.x0) / 2)) : last + hh * 0.22;
  return { x: x0, y: y0 - hh * 0.2, w: x1 - x0, h: hh * 1.4 };
}
function slopeOf(run: Digits[]): number {
  const a = run[0];
  const b = run[run.length - 1];
  const mid = (w: Digits) => [(w.chars[0].x0 + w.chars[w.chars.length - 1].x1) / 2, (w.y0 + w.y1) / 2];
  const [ax, ay] = mid(a);
  const [bx, by] = mid(b);
  return bx > ax ? (by - ay) / (bx - ax) : 0;
}
const differ = (a: string, b: string) => [...a].reduce((n, c, i) => n + (c === b[i] ? 0 : 1), 0);
const plausible = (d: string) => /^[2-9]/.test(d) && verhoeffValid(d);

export interface Read {
  hits: Hit[];
  /** Looks like 4 + 4 + 4 digits but the check digit does not fit. */
  near: Hit[];
  /** Runs worth reading again, larger. `slope` is how much the line climbs or falls. */
  again: (Rect & { slope: number })[];
}
/** `known` are numbers already confirmed on this document: the same number read with one or two wrong digits still counts. */
export function pick(words: Digits[], known: string[]): Read {
  const out: Read = { hits: [], near: [], again: [] };
  for (const run of runs(words)) {
    const seen = new Set<number>();
    let hit = false;
    const take = (len: number, ok: (d: string, group: boolean) => 'hit' | 'near' | null) => {
      for (let i = 0; i < run.length; i++) {
        let n = 0;
        let j = i;
        while (j < run.length && n < len) n += run[j++].chars.length;
        if (n !== len || [...Array(j - i)].some((_, k) => seen.has(i + k))) continue;
        const part = run.slice(i, j);
        const d = text(part);
        const verdict = ok(d, part.every((w) => w.chars.length === 4) || part.length === 1);
        if (!verdict) continue;
        const kind = len === 16 ? 'vid' : 'number';
        const box = kind === 'vid' ? around(part, 0, 16) : around(part, 0, 8);
        if (box.w < box.h * 1.4) continue; // specks piled on each other, not a line of digits
        out[verdict === 'hit' ? 'hits' : 'near'].push({ kind, digits: d, box, slope: slopeOf(part) });
        for (let k = i; k < j; k++) seen.add(k);
        hit ||= verdict === 'hit';
      }
    };
    take(16, (d, group) => (verhoeffValid(d) || group ? 'hit' : null));
    take(12, (d) => (plausible(d) || known.some((k) => differ(k, d) <= 2) ? 'hit' : null));
    // Only the first two groups of a known number could be read.
    if (known.length && !hit) {
      for (let i = 0; i + 1 < run.length; i++) {
        const d = text(run.slice(i, i + 2));
        if (d.length === 8 && !seen.has(i) && known.some((k) => differ(k.slice(0, 8), d) <= 1)) {
          out.hits.push({ kind: 'number', digits: known.find((k) => differ(k.slice(0, 8), d) <= 1)!, box: around(run.slice(i, i + 2), 0, 8) });
          seen.add(i).add(i + 1);
          hit = true;
        }
      }
    }
    if (!hit) take(12, (_d, group) => (group ? 'near' : null));
    const n = text(run).length;
    if (!hit && n >= 8 && n <= 20) out.again.push({ ...around(run, 0, n), slope: slopeOf(run) });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Text of a PDF page
// ---------------------------------------------------------------------------
export async function pdfWords(page: PDFPageProxy, k: number): Promise<Digits[]> {
  const vp = page.getViewport({ scale: 1 });
  const tc = await page.getTextContent();
  const out: Digits[] = [];
  for (const it of tc.items as any[]) {
    if (typeof it.str !== 'string' || !/\d/.test(it.str)) continue;
    const m = pdfjs.Util.transform(vp.transform, it.transform);
    if (Math.abs(m[1]) > 0.01 * Math.abs(m[0]) || m[0] < 0) continue; // only level text; the picture is read as well
    const size = Math.hypot(m[2], m[3]);
    const family = (tc.styles as any)[it.fontName]?.fontFamily;
    for (const w of it.str.matchAll(/\S+/g)) {
      const chars = [...w[0]].map((c, i) => {
        const [a, b] = charSpan(it.str, w.index + i, w.index + i + 1, family);
        return { c, x0: (m[4] + a * it.width) * k, x1: (m[4] + b * it.width) * k };
      });
      const d = asDigits(chars, (m[5] - size * 0.74) * k, m[5] * k);
      if (d) out.push(d);
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Reading a picture
// ---------------------------------------------------------------------------
export class Reader {
  private worker: any = null;
  private starting: Promise<any> | null = null;
  stopped = false;
  private halt: () => void = () => {};
  /** The engine never answers a job that was running when it was shut down, so every wait also listens to this. */
  private readonly halted = new Promise<never>((_, no) => (this.halt = () => no(new Stopped())));
  constructor(private onProgress: (label: 'load' | 'read', f: number | null) => void) {
    this.halted.catch(() => {});
  }
  private async get() {
    this.starting ??= (async () => {
      const T: any = await import('tesseract.js');
      const w = await (T.createWorker ?? T.default.createWorker)('eng', 1, {
        logger: (m: any) => this.onProgress(/recogniz/i.test(String(m.status)) ? 'read' : 'load', typeof m.progress === 'number' ? m.progress : null),
        errorHandler: () => {},
      });
      if (this.stopped) await w.terminate();
      return (this.worker = w);
    })();
    try {
      return await this.starting;
    } catch (e) {
      this.starting = null;
      throw e;
    }
  }
  /** Words of digits on a canvas. `line` reads one enlarged line and knows only digits. */
  read(c: HTMLCanvasElement, mode: 'sparse' | 'page' | 'line'): Promise<Digits[]> {
    return Promise.race([this.halted, this.recognize(c, mode)]);
  }
  private async recognize(c: HTMLCanvasElement, mode: 'sparse' | 'page' | 'line'): Promise<Digits[]> {
    const w = await this.get();
    if (this.stopped) throw new Stopped();
    await w.setParameters({
      tessedit_pageseg_mode: mode === 'line' ? '7' : mode === 'page' ? '3' : '11',
      tessedit_char_whitelist: mode === 'line' ? '0123456789 ' : '',
      user_defined_dpi: '300',
      debug_file: '/dev/null', // else the engine writes its statistics to the console
    });
    const res = await w.recognize(c, {}, { text: false, blocks: true });
    if (this.stopped) throw new Stopped();
    const out: Digits[] = [];
    for (const b of res.data.blocks ?? [])
      for (const p of b.paragraphs ?? [])
        for (const l of p.lines ?? [])
          for (const wd of l.words ?? []) {
            // Its own idea of the line height is loose, so take the height from the letters.
            const sy = (wd.symbols ?? []).filter((s: any) => s.text?.trim());
            if (!sy.length) continue;
            // It also reads lines that run up or down the page. Those are found when the picture is turned.
            const [a, z] = [sy[0].bbox, sy[sy.length - 1].bbox];
            if (sy.length > 2 && Math.abs(z.y0 + z.y1 - a.y0 - a.y1) > z.x0 + z.x1 - a.x0 - a.x1) continue;
            // For some of those it gives no place at all. A cover at nowhere would look like a found number.
            if (sy.some((s: any) => s.bbox.x1 - s.bbox.x0 < 1 || s.bbox.y1 - s.bbox.y0 < 2)) continue;
            const d = asDigits(
              sy.map((s: any) => ({ c: s.text, x0: s.bbox.x0, x1: s.bbox.x1 })),
              Math.min(...sy.map((s: any) => s.bbox.y0)),
              Math.max(...sy.map((s: any) => s.bbox.y1)),
            );
            if (d) out.push(d);
          }
    return out;
  }
  stop() {
    this.stopped = true;
    this.halt();
    this.worker?.terminate?.().catch?.(() => {});
  }
}
export class Stopped extends Error {
  constructor() {
    super('Stopped.');
  }
}

const grow = (w: Digits[], k: number): Digits[] => w.map((d) => ({ y0: d.y0 * k, y1: d.y1 * k, chars: d.chars.map((c) => ({ c: c.c, x0: c.x0 * k, x1: c.x1 * k })) }));
export const overlap = (a: Rect, b: Rect) => {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const hh = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && hh > 0 ? (w * hh) / Math.min(a.w * a.h, b.w * b.h) : 0;
};
export function addHits(list: Hit[], more: Hit[]) {
  for (const m of more) {
    const same = list.find((x) => x.kind === m.kind && overlap(x.box, m.box) > 0.4);
    if (!same) list.push(m);
    else {
      // Two readings of the same place: cover both.
      const a = same.box;
      const x = Math.min(a.x, m.box.x);
      const y = Math.min(a.y, m.box.y);
      same.box = { x, y, w: Math.min(Math.max(a.x + a.w, m.box.x + m.box.w) - x, Math.max(a.w, m.box.w) * 1.15), h: Math.max(a.y + a.h, m.box.y + m.box.h) - y };
    }
  }
}

/** Read one picture in one direction: whole page, then the unclear lines again, enlarged. */
export async function readPage(r: Reader, src: HTMLCanvasElement, mode: 'sparse' | 'page', known: string[]): Promise<Read> {
  const long = Math.max(src.width, src.height);
  const k = long < 1500 ? Math.min(2.2, 1700 / long) : long > 2600 ? 2600 / long : 1;
  const c = createCanvas(src.width * k, src.height * k);
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(src, 0, 0, c.width, c.height);
  gray(c);
  const words = grow(await r.read(c, mode), 1 / k);
  c.width = c.height = 0;
  const first = pick(words, known);
  for (const a of first.again.slice(0, 6)) {
    // Straighten the line around its middle, then cut it out and enlarge it.
    const ang = Math.abs(a.slope) > 0.015 ? Math.atan(a.slope) : 0;
    const tall = Math.max(a.h * 0.45, a.h - Math.abs(a.slope) * a.w);
    const cx = a.x + a.w / 2;
    const cy = a.y + a.h / 2;
    const w = a.w + tall * 2.4;
    const hh = tall * 1.8;
    for (const size of [130, 76]) {
      const z = size / hh;
      const s = createCanvas(w * z, size);
      const sg = s.getContext('2d', { willReadFrequently: true })!;
      sg.fillStyle = '#fff';
      sg.fillRect(0, 0, s.width, s.height);
      sg.imageSmoothingQuality = 'high';
      sg.setTransform(z, 0, 0, z, s.width / 2, s.height / 2);
      sg.rotate(-ang);
      sg.drawImage(src, -cx, -cy);
      gray(s);
      const known2 = [...known, ...first.hits.filter((q) => q.kind === 'number').map((q) => q.digits)];
      const better = pick(await r.read(s, 'line'), known2).hits.map((q) => ({ ...q, slope: a.slope, box: unturn(q.box, s.width / 2, s.height / 2, z, ang, cx, cy) }));
      s.width = s.height = 0;
      if (better.length) {
        addHits(first.hits, better);
        first.near = first.near.filter((n) => !better.some((q) => overlap(q.box, n.box) > 0.3));
        break;
      }
    }
  }
  return first;
}

/** Box on a straightened, enlarged strip back to the box around it on the page. */
function unturn(b: Rect, mx: number, my: number, z: number, ang: number, cx: number, cy: number): Rect {
  const cos = Math.cos(ang);
  const sin = Math.sin(ang);
  const pts = [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]].map(([x, y]) => {
    const u = (x - mx) / z;
    const v = (y - my) / z;
    return [cx + u * cos - v * sin, cy + u * sin + v * cos];
  });
  const x = Math.min(...pts.map((p) => p[0]));
  const y = Math.min(...pts.map((p) => p[1]));
  return { x, y, w: Math.max(...pts.map((p) => p[0])) - x, h: Math.max(...pts.map((p) => p[1])) - y };
}

/** Grey picture with the contrast stretched, so pale print on a coloured card stands out. */
function gray(c: HTMLCanvasElement) {
  const g = c.getContext('2d')!;
  const img = g.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  const hist = new Uint32Array(256);
  for (let i = 0; i < d.length; i += 4) hist[(d[i] = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8)]++;
  const at = (f: number) => {
    let n = f * c.width * c.height;
    let v = 0;
    while (v < 255 && (n -= hist[v]) > 0) v++;
    return v;
  };
  const lo = at(0.01);
  const span = Math.max(40, at(0.97) - lo);
  for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = ((d[i] - lo) * 255) / span;
  g.putImageData(img, 0, 0);
}

// ---------------------------------------------------------------------------
// QR codes, also very dense ones that a phone can not decode from a photo
// ---------------------------------------------------------------------------
interface Eye {
  x: number;
  y: number;
  /** size of one module */
  m: number;
  n: number;
}
export function findQr(src: HTMLCanvasElement): Rect[] {
  const k = Math.min(1, 2600 / Math.max(src.width, src.height));
  const c = createCanvas(src.width * k, src.height * k);
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(src, 0, 0, c.width, c.height);
  const W = c.width;
  const H = c.height;
  const d = g.getImageData(0, 0, W, H).data;
  c.width = c.height = 0;
  const lum = new Uint8Array(W * H);
  const sum = new Float64Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++) {
    let row = 0;
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      row += lum[y * W + x] = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
      sum[(y + 1) * (W + 1) + x + 1] = sum[y * (W + 1) + x + 1] + row;
    }
  }
  const hist = new Uint32Array(256);
  for (const v of lum) hist[v]++;
  let white = 255;
  for (let n = lum.length * 0.05; white > 1 && (n -= hist[white]) > 0; ) white--;
  // Next to blank paper the average is high, and the thin light rings of a corner mark would count as dark.
  const cap = white * 0.66;
  const R = Math.round(Math.max(W, H) / 45);
  const dark = new Uint8Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const x0 = Math.max(0, x - R);
      const x1 = Math.min(W, x + R + 1);
      const y0 = Math.max(0, y - R);
      const y1 = Math.min(H, y + R + 1);
      const mean = (sum[y1 * (W + 1) + x1] - sum[y0 * (W + 1) + x1] - sum[y1 * (W + 1) + x0] + sum[y0 * (W + 1) + x0]) / ((x1 - x0) * (y1 - y0));
      dark[y * W + x] = lum[y * W + x] < Math.min(cap, mean * 0.94) ? 1 : 0;
    }
  const shape = (r: number[]) => {
    const m = (r[0] + r[1] + r[2] + r[3] + r[4]) / 7;
    if (m < 1) return 0;
    const t = m * 0.62;
    return Math.abs(r[0] - m) < t && Math.abs(r[1] - m) < t && Math.abs(r[2] - 3 * m) < 2.1 * t && Math.abs(r[3] - m) < t && Math.abs(r[4] - m) < t ? m : 0;
  };
  /** Dark-light-dark-light-dark through a point, along one axis. Returns the centre and module size. */
  const cross = (x: number, y: number, dx: number, dy: number, max: number): [number, number] | null => {
    const at = (t: number) => {
      const px = x + dx * t;
      const py = y + dy * t;
      return px < 0 || py < 0 || px >= W || py >= H ? -1 : dark[py * W + px];
    };
    if (at(0) !== 1) return null;
    const r = [0, 0, 0, 0, 0];
    let a = 0;
    while (at(a - 1) === 1) a--;
    let b = 0;
    while (at(b + 1) === 1) b++;
    r[2] = b - a + 1;
    let t = a - 1;
    while (at(t) === 0 && r[1] < max) t--, r[1]++;
    while (at(t) === 1 && r[0] < max) t--, r[0]++;
    t = b + 1;
    while (at(t) === 0 && r[3] < max) t++, r[3]++;
    while (at(t) === 1 && r[4] < max) t++, r[4]++;
    const m = shape(r);
    return m ? [(a + b) / 2, m] : null;
  };
  const eyes: Eye[] = [];
  for (let y = 1; y < H; y += 1) {
    const r = [0, 0, 0, 0, 0];
    let x = 0;
    while (x < W && !dark[y * W + x]) x++;
    let on = 1;
    let n = 0;
    for (; x <= W; x++) {
      const v = x < W ? dark[y * W + x] : 1 - on;
      if (v === on) {
        n++;
        continue;
      }
      r.shift();
      r.push(n);
      if (on === 1 && r[0]) {
        const m = shape(r);
        if (m) {
          const cx = Math.round(x - r[4] - r[3] - r[2] / 2);
          const v1 = cross(cx, y, 0, 1, m * 3);
          if (v1 && v1[1] < m * 1.8 && v1[1] > m / 1.8) {
            const cy = Math.round(y + v1[0]);
            const h1 = cross(cx, cy, 1, 0, m * 3);
            if (h1) {
              const e = { x: cx + h1[0], y: cy, m: (h1[1] + v1[1]) / 2, n: 1 };
              const old = eyes.find((q) => Math.hypot(q.x - e.x, q.y - e.y) < 3 * q.m);
              if (old) old.n++;
              else eyes.push(e);
            }
          }
        }
      }
      on = 1 - on;
      n = 1;
    }
  }
  const good = eyes.filter((e) => e.n >= 2).sort((a, b) => b.n - a.n).slice(0, 40);
  const found: { r: Rect; good: boolean; area: number; use: Eye[] }[] = [];
  for (const a of good)
    for (let i = 0; i < good.length; i++)
      for (let j = i + 1; j < good.length; j++) {
        const b = good[i];
        const e = good[j];
        if (a === b || a === e) continue;
        const ms = [a.m, b.m, e.m];
        if (Math.max(...ms) > Math.min(...ms) * 1.6) continue;
        const u = [b.x - a.x, b.y - a.y];
        const v = [e.x - a.x, e.y - a.y];
        const lu = Math.hypot(u[0], u[1]);
        const lv = Math.hypot(v[0], v[1]);
        const m = (ms[0] + ms[1] + ms[2]) / 3;
        const cos = Math.abs((u[0] * v[0] + u[1] * v[1]) / (lu * lv));
        const uneven = Math.abs(lu - lv) / Math.max(lu, lv);
        if (Math.min(lu, lv) < 12 * m || Math.max(lu, lv) > 190 * m || cos > 0.28 || uneven > 0.25) continue;
        const pts = [
          [a.x, a.y],
          [b.x, b.y],
          [e.x, e.y],
          [b.x + v[0], b.y + v[1]],
        ];
        const pad = m * 6;
        const x0 = Math.min(...pts.map((p) => p[0])) - pad;
        const y0 = Math.min(...pts.map((p) => p[1])) - pad;
        const x1 = Math.max(...pts.map((p) => p[0])) + pad;
        const y1 = Math.max(...pts.map((p) => p[1])) + pad;
        // A real code is full of short dark and light parts, on every line through it.
        let worst = 1;
        for (let t = 0.2; t < 0.85; t += 0.1) {
          let last = -1;
          let flips = 0;
          let steps = 0;
          for (let s = 0.12; s < 0.9; s += m / 2 / lu) {
            const px = Math.round(a.x + u[0] * s + v[0] * t);
            const py = Math.round(a.y + u[1] * s + v[1] * t);
            if (px < 0 || py < 0 || px >= W || py >= H) continue;
            const q = dark[py * W + px];
            if (last >= 0 && q !== last) flips++;
            last = q;
            steps++;
          }
          worst = Math.min(worst, steps ? flips / steps : 0);
        }
        if (worst < 0.1) continue;
        found.push({ r: { x: x0 / k, y: y0 / k, w: (x1 - x0) / k, h: (y1 - y0) / k }, good: cos < 0.1 && uneven < 0.1, area: lu * lv, use: [a, b, e] });
      }
  // Corner marks that turn up by chance lie inside the real ones, so the largest square wins.
  found.sort((p, q) => Number(q.good) - Number(p.good) || q.area - p.area);
  const used = new Set<Eye>();
  const out: Rect[] = [];
  for (const f of found) {
    if (f.use.some((e) => used.has(e))) continue;
    f.use.forEach((e) => used.add(e));
    if (!out.some((r) => overlap(r, f.r) > 0.2)) out.push(f.r);
  }
  return out;
}
