/** Pixel helpers shared by the pix-* tools. */
import { createCanvas, clamp } from '../../lib/ui';

export type Pt = [number, number];
export type RGB = [number, number, number];

export function ctxOf(c: HTMLCanvasElement): CanvasRenderingContext2D {
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) throw new Error('Your browser could not create a canvas this large. Try a smaller image.');
  return g;
}

export function pixels(c: HTMLCanvasElement): ImageData {
  return ctxOf(c).getImageData(0, 0, c.width, c.height);
}

export function fromPixels(d: ImageData): HTMLCanvasElement {
  const c = createCanvas(d.width, d.height);
  ctxOf(c).putImageData(d, 0, 0);
  return c;
}

export function scaled(src: HTMLCanvasElement, w: number, h: number): HTMLCanvasElement {
  const tw = Math.max(1, Math.round(w));
  const th = Math.max(1, Math.round(h));
  let cur = src;
  // Halve step by step: one large drawImage reduction aliases.
  while (cur.width / 2 > tw && cur.height / 2 > th) {
    const n = createCanvas(cur.width / 2, cur.height / 2);
    const g = ctxOf(n);
    g.imageSmoothingQuality = 'high';
    g.drawImage(cur, 0, 0, n.width, n.height);
    cur = n;
  }
  const out = createCanvas(tw, th);
  const g = ctxOf(out);
  g.imageSmoothingQuality = 'high';
  g.drawImage(cur, 0, 0, tw, th);
  return out;
}

export function limited(src: HTMLCanvasElement, max: number): HTMLCanvasElement {
  const m = Math.max(src.width, src.height);
  return m <= max ? src : scaled(src, (src.width * max) / m, (src.height * max) / m);
}

export const luma = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b;

export function hexRgb(hex: string): RGB {
  const n = parseInt(hex.replace('#', ''), 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const rgbHex = (r: number, g: number, b: number) =>
  '#' + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');

export function rgba(hex: string, a: number) {
  const [r, g, b] = hexRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

/** Small deterministic generator, so a preview and its full-size export match. */
export function seeded(seed: number) {
  let a = (seed * 2654435761) >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Hist {
  r: Uint32Array;
  g: Uint32Array;
  b: Uint32Array;
  l: Uint32Array;
  n: number;
}
export function histogram(d: ImageData): Hist {
  const r = new Uint32Array(256);
  const g = new Uint32Array(256);
  const b = new Uint32Array(256);
  const l = new Uint32Array(256);
  const p = d.data;
  let n = 0;
  for (let i = 0; i < p.length; i += 4) {
    if (p[i + 3] < 8) continue;
    r[p[i]]++;
    g[p[i + 1]]++;
    b[p[i + 2]]++;
    l[Math.round(luma(p[i], p[i + 1], p[i + 2]))]++;
    n++;
  }
  return { r, g, b, l, n };
}

/** Value below which `frac` of the samples fall. */
export function percentile(h: Uint32Array, n: number, frac: number): number {
  let sum = 0;
  const want = n * frac;
  for (let i = 0; i < 256; i++) {
    sum += h[i];
    if (sum > want) return i;
  }
  return 255;
}

export type Lut = Uint8ClampedArray;
export function makeLut(fn: (v: number) => number): Lut {
  const t = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i++) t[i] = fn(i);
  return t;
}
export function levelsLut(black: number, gamma: number, white: number, outBlack = 0, outWhite = 255): Lut {
  const span = Math.max(1, white - black);
  return makeLut((v) => outBlack + Math.pow(clamp((v - black) / span, 0, 1), 1 / Math.max(0.05, gamma)) * (outWhite - outBlack));
}

export function applyLuts(src: HTMLCanvasElement, r: Lut, g: Lut, b: Lut): HTMLCanvasElement {
  const d = pixels(src);
  const p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    p[i] = r[p[i]];
    p[i + 1] = g[p[i + 1]];
    p[i + 2] = b[p[i + 2]];
  }
  return fromPixels(d);
}

/** Box blur of a single float channel, repeated three times (close to a Gaussian). */
export function blurChannel(src: Float32Array, w: number, h: number, sigma: number): Float32Array {
  const rad = Math.max(1, Math.round(sigma * 0.94));
  let a = src.slice();
  let b = new Float32Array(src.length);
  const span = 2 * rad + 1;
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < h; y++) {
      const o = y * w;
      let s = 0;
      for (let k = -rad; k <= rad; k++) s += a[o + clamp(k, 0, w - 1)];
      for (let x = 0; x < w; x++) {
        b[o + x] = s / span;
        s += a[o + Math.min(w - 1, x + rad + 1)] - a[o + Math.max(0, x - rad)];
      }
    }
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let k = -rad; k <= rad; k++) s += b[clamp(k, 0, h - 1) * w + x];
      for (let y = 0; y < h; y++) {
        a[y * w + x] = s / span;
        s += b[Math.min(h - 1, y + rad + 1) * w + x] - b[Math.max(0, y - rad) * w + x];
      }
    }
  }
  return a;
}

/**
 * Gaussian-like blur of a whole canvas. Used instead of ctx.filter, which Safari ignores,
 * and unlike ctx.filter it does not fade to transparent at the picture edges.
 */
export function blurCanvas(src: HTMLCanvasElement, sigma: number): HTMLCanvasElement {
  if (!(sigma > 0.3)) return src;
  // Wide blurs run on a reduced copy: the detail lost there would be blurred away anyway.
  const f = Math.max(1, sigma / 3);
  const small = f > 1 ? scaled(src, src.width / f, src.height / f) : src;
  const w = small.width;
  const h = small.height;
  const d = pixels(small);
  const p = d.data;
  const ch = [0, 1, 2, 3].map((c) => {
    const a = new Float32Array(w * h);
    for (let i = 0; i < a.length; i++) a[i] = c === 3 ? p[i * 4 + 3] : (p[i * 4 + c] * p[i * 4 + 3]) / 255;
    return blurChannel(a, w, h, sigma / f);
  });
  for (let i = 0; i < w * h; i++) {
    const a = ch[3][i];
    for (let c = 0; c < 3; c++) p[i * 4 + c] = a > 0 ? (ch[c][i] * 255) / a : 0;
    p[i * 4 + 3] = a;
  }
  const b = fromPixels(d);
  if (f <= 1) return b;
  const out = createCanvas(src.width, src.height);
  const g = ctxOf(out);
  g.imageSmoothingQuality = 'high';
  g.drawImage(b, 0, 0, out.width, out.height);
  return out;
}

export function grayChannel(d: ImageData): Float32Array {
  const p = d.data;
  const out = new Float32Array(d.width * d.height);
  for (let i = 0, j = 0; i < p.length; i += 4, j++) {
    const a = p[i + 3] / 255;
    out[j] = luma(p[i], p[i + 1], p[i + 2]) * a + 255 * (1 - a);
  }
  return out;
}

/**
 * Even out lighting on paper or a whiteboard: estimate the bare background from a small
 * copy (local maximum removes ink), then divide the photo by it.
 */
export function flattenLighting(
  src: HTMLCanvasElement,
  o: { mode: 'color' | 'gray' | 'bw'; black: number; white: number; saturation?: number; threshold?: number },
): HTMLCanvasElement {
  const small = limited(src, 160);
  const sw = small.width;
  const sh = small.height;
  const sp = pixels(small);
  const R = Math.max(2, Math.round(Math.max(sw, sh) * 0.035));
  const chans: Float32Array[] = [];
  for (let c = 0; c < 3; c++) {
    let ch: Float32Array = new Float32Array(sw * sh);
    for (let i = 0; i < ch.length; i++) ch[i] = sp.data[i * 4 + c];
    const t = new Float32Array(ch.length);
    for (let y = 0; y < sh; y++)
      for (let x = 0; x < sw; x++) {
        let m = 0;
        for (let k = Math.max(0, x - R); k <= Math.min(sw - 1, x + R); k++) m = Math.max(m, ch[y * sw + k]);
        t[y * sw + x] = m;
      }
    for (let x = 0; x < sw; x++)
      for (let y = 0; y < sh; y++) {
        let m = 0;
        for (let k = Math.max(0, y - R); k <= Math.min(sh - 1, y + R); k++) m = Math.max(m, t[k * sw + x]);
        ch[y * sw + x] = m;
      }
    ch = blurChannel(ch, sw, sh, R * 0.8);
    chans.push(ch);
  }
  for (let i = 0; i < sw * sh; i++) {
    for (let c = 0; c < 3; c++) sp.data[i * 4 + c] = Math.max(48, chans[c][i]);
    sp.data[i * 4 + 3] = 255;
  }
  const bgc = createCanvas(src.width, src.height);
  const bgg = ctxOf(bgc);
  bgg.imageSmoothingQuality = 'high';
  bgg.drawImage(fromPixels(sp), 0, 0, src.width, src.height);
  const bg = pixels(bgc).data;
  const d = pixels(src);
  const p = d.data;
  const span = Math.max(1, o.white - o.black);
  const sat = o.saturation ?? 1;
  const thr = o.threshold ?? 170;
  for (let i = 0; i < p.length; i += 4) {
    let r = clamp((((p[i] / bg[i]) * 255 - o.black) / span) * 255, 0, 255);
    let g = clamp((((p[i + 1] / bg[i + 1]) * 255 - o.black) / span) * 255, 0, 255);
    let b = clamp((((p[i + 2] / bg[i + 2]) * 255 - o.black) / span) * 255, 0, 255);
    const l = luma(r, g, b);
    if (o.mode === 'bw') r = g = b = l < thr ? 0 : 255;
    else if (o.mode === 'gray') r = g = b = l;
    else if (sat !== 1) {
      r = l + (r - l) * sat;
      g = l + (g - l) * sat;
      b = l + (b - l) * sat;
    }
    p[i] = r;
    p[i + 1] = g;
    p[i + 2] = b;
  }
  return fromPixels(d);
}

// --- perspective -----------------------------------------------------------

/** Corners in order: top-left, top-right, bottom-right, bottom-left. */
export type Quad = [Pt, Pt, Pt, Pt];

const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function quadSize(q: Quad): { w: number; h: number } {
  return { w: Math.max(dist(q[0], q[1]), dist(q[3], q[2])), h: Math.max(dist(q[0], q[3]), dist(q[1], q[2])) };
}

/**
 * Real width / height of a flat rectangle seen in perspective (Zhang & He, "Whiteboard scanning").
 * Assumes the photo is not cropped, so the optical centre is the middle of the picture.
 */
export function rectAspect(q: Quad, W: number, H: number): number {
  const naive = quadSize(q);
  const guess = naive.w / Math.max(1, naive.h);
  type V = [number, number, number];
  const long = Math.max(W, H);
  const [m1, m2, m4, m3] = q.map((p): V => [(p[0] - W / 2) / long, (p[1] - H / 2) / long, 1]);
  const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const c14 = cross(m1, m4);
  const k2 = dot(c14, m3) / dot(cross(m2, m4), m3);
  const k3 = dot(c14, m2) / dot(cross(m3, m4), m2);
  const n2 = m2.map((v, i) => k2 * v - m1[i]) as V;
  const n3 = m3.map((v, i) => k3 * v - m1[i]) as V;
  let f = Math.sqrt(-(n2[0] * n3[0] + n2[1] * n3[1]) / (n2[2] * n3[2]));
  // Focal length in units of the long side. Tilted in one direction only, it cannot be measured.
  if (!(f > 0.5 && f < 2.5) || Math.min(Math.abs(n2[2]), Math.abs(n3[2])) < 0.02) f = 0.8;
  const len = (n: V) => Math.hypot(n[0] / f, n[1] / f, n[2]);
  const r = len(n2) / len(n3);
  return Number.isFinite(r) && r > guess / 1.8 && r < guess * 1.8 ? r : guess;
}

export function isConvex(q: Pt[]): boolean {
  let sign = 0;
  for (let i = 0; i < q.length; i++) {
    const a = q[i];
    const b = q[(i + 1) % q.length];
    const c = q[(i + 2) % q.length];
    const z = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (Math.abs(z) < 1e-6) return false;
    if (sign && Math.sign(z) !== sign) return false;
    sign = Math.sign(z);
  }
  return true;
}

/** Map a quadrilateral of src (pixel coordinates) onto a w x h rectangle with bilinear sampling. */
export function warpQuad(src: HTMLCanvasElement, q: Quad, w: number, h: number): HTMLCanvasElement {
  if (!isConvex(q)) throw new Error('The four corners cross each other. Drag them so they form a simple four-sided shape.');
  w = Math.max(1, Math.round(w));
  h = Math.max(1, Math.round(h));
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const sx = x0 - x1 + x2 - x3;
  const sy = y0 - y1 + y2 - y3;
  const dx1 = x1 - x2;
  const dx2 = x3 - x2;
  const dy1 = y1 - y2;
  const dy2 = y3 - y2;
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / det;
  const k = (dx1 * sy - sx * dy1) / det;
  const a = x1 - x0 + g * x1;
  const b = x3 - x0 + k * x3;
  const d = y1 - y0 + g * y1;
  const e = y3 - y0 + k * y3;
  const s = pixels(src);
  const sp = s.data;
  const sw = src.width;
  const sh = src.height;
  const out = new ImageData(w, h);
  const op = out.data;
  let o = 0;
  for (let y = 0; y < h; y++) {
    const v = (y + 0.5) / h;
    for (let x = 0; x < w; x++, o += 4) {
      const u = (x + 0.5) / w;
      const z = g * u + k * v + 1;
      const px = clamp((a * u + b * v + x0) / z - 0.5, 0, sw - 1);
      const py = clamp((d * u + e * v + y0) / z - 0.5, 0, sh - 1);
      const ix = Math.floor(px);
      const iy = Math.floor(py);
      const fx = px - ix;
      const fy = py - iy;
      const i00 = (iy * sw + ix) * 4;
      const i10 = ix + 1 < sw ? i00 + 4 : i00;
      const down = iy + 1 < sh ? sw * 4 : 0;
      const w00 = (1 - fx) * (1 - fy);
      const w10 = fx * (1 - fy);
      const w01 = (1 - fx) * fy;
      const w11 = fx * fy;
      for (let c = 0; c < 4; c++) op[o + c] = sp[i00 + c] * w00 + sp[i10 + c] * w10 + sp[i00 + down + c] * w01 + sp[i10 + down + c] * w11;
    }
  }
  return fromPixels(out);
}

/** Look for one large bright region (a page on a darker table). Coordinates are 0..1. */
export function detectPage(src: HTMLCanvasElement): Quad {
  // Nothing found: keep almost everything, so no text is cut off unnoticed.
  const inset: Quad = [
    [0.01, 0.01],
    [0.99, 0.01],
    [0.99, 0.99],
    [0.01, 0.99],
  ];
  const s = limited(src, 240);
  const w = s.width;
  const h = s.height;
  const gray = blurChannel(grayChannel(pixels(s)), w, h, 1.5);
  const hist = new Float64Array(256);
  let total = 0;
  for (const v of gray) {
    hist[Math.min(255, Math.round(v))]++;
    total += v;
  }
  // Otsu threshold
  let wb = 0;
  let sb = 0;
  let best = 0;
  let thr = 128;
  for (let t = 0; t < 256; t++) {
    wb += hist[t];
    if (!wb || wb === gray.length) continue;
    sb += t * hist[t];
    const mb = sb / wb;
    const mf = (total - sb) / (gray.length - wb);
    const score = wb * (gray.length - wb) * (mb - mf) ** 2;
    if (score > best) {
      best = score;
      thr = t;
    }
  }
  const seen = new Uint8Array(w * h);
  let region: number[] = [];
  for (let i = 0; i < seen.length; i++) {
    if (seen[i] || gray[i] <= thr) continue;
    const list = [i];
    seen[i] = 1;
    for (let k = 0; k < list.length; k++) {
      const j = list[k];
      const x = j % w;
      const y = (j / w) | 0;
      for (const n of [x > 0 ? j - 1 : -1, x < w - 1 ? j + 1 : -1, y > 0 ? j - w : -1, y < h - 1 ? j + w : -1])
        if (n >= 0 && !seen[n] && gray[n] > thr) {
          seen[n] = 1;
          list.push(n);
        }
    }
    if (list.length > region.length) region = list;
  }
  const area = region.length / (w * h);
  if (area < 0.12 || area > 0.97) return inset;
  const ext = [Infinity, -Infinity, -Infinity, Infinity];
  const q: Quad = [
    [0, 0],
    [0, 0],
    [0, 0],
    [0, 0],
  ];
  for (const j of region) {
    const x = j % w;
    const y = (j / w) | 0;
    const p: Pt = [(x + 0.5) / w, (y + 0.5) / h];
    if (x + y < ext[0]) (ext[0] = x + y), (q[0] = p);
    if (x - y > ext[1]) (ext[1] = x - y), (q[1] = p);
    if (x + y > ext[2]) (ext[2] = x + y), (q[2] = p);
    if (x - y < ext[3]) (ext[3] = x - y), (q[3] = p);
  }
  const quadArea =
    Math.abs(q.reduce((sum, p, i) => sum + p[0] * q[(i + 1) % 4][1] - q[(i + 1) % 4][0] * p[1], 0)) / 2;
  // A real page fills its own quadrilateral; a random bright blob does not.
  if (!isConvex(q) || quadArea <= 0.12 || area / quadArea <= 0.7) return inset;
  // The page must end in a sharp step. Uneven light on a page that fills the photo only fades.
  const gap = Math.max(3, Math.round(Math.max(w, h) * 0.018));
  let inner = 0;
  for (let i = 0; i < 4; i++) {
    const a: Pt = [q[i][0] * w, q[i][1] * h];
    const b: Pt = [q[(i + 1) % 4][0] * w, q[(i + 1) % 4][1] * h];
    const len = Math.max(1, dist(a, b));
    // Corners run clockwise on screen, so this normal points out of the page.
    const nx = ((b[1] - a[1]) / len) * gap;
    const ny = (-(b[0] - a[0]) / len) * gap;
    const steps: number[] = [];
    for (let t = 0.1; t < 0.95; t += 0.05) {
      const x = a[0] + (b[0] - a[0]) * t;
      const y = a[1] + (b[1] - a[1]) * t;
      const ox = Math.round(x + nx);
      const oy = Math.round(y + ny);
      if (ox < 0 || oy < 0 || ox >= w || oy >= h) continue;
      const ix = clamp(Math.round(x - nx), 0, w - 1);
      const iy = clamp(Math.round(y - ny), 0, h - 1);
      steps.push(gray[iy * w + ix] - gray[oy * w + ox]);
    }
    if (steps.length < 9) continue; // this side is the edge of the photo
    inner++;
    steps.sort((m, n) => m - n);
    if (steps[steps.length >> 1] < 20) return inset;
  }
  if (!inner) return inset;
  // Step slightly inside, so no sliver of the table is left along the edges.
  const mx = q.reduce((s2, p) => s2 + p[0], 0) / 4;
  const my = q.reduce((s2, p) => s2 + p[1], 0) / 4;
  return q.map((p): Pt => [mx + (p[0] - mx) * 0.988, my + (p[1] - my) * 0.988]) as Quad;
}

export function roundRectPath(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const k = Math.max(0, Math.min(r, w / 2, h / 2));
  g.beginPath();
  g.moveTo(x + k, y);
  g.arcTo(x + w, y, x + w, y + h, k);
  g.arcTo(x + w, y + h, x, y + h, k);
  g.arcTo(x, y + h, x, y, k);
  g.arcTo(x, y, x + w, y, k);
  g.closePath();
}

/** Word-wrap for canvas text; honours manual line breaks and splits over-long words. */
export function wrapText(g: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const lines: string[] = [];
  for (const para of text.split(/\r?\n/)) {
    let line = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? line + ' ' + word : word;
      if (g.measureText(next).width <= maxW) {
        line = next;
        continue;
      }
      if (line) lines.push(line);
      line = '';
      for (const ch of word) {
        if (line && g.measureText(line + ch).width > maxW) {
          lines.push(line);
          line = '';
        }
        line += ch;
      }
    }
    lines.push(line);
  }
  return lines;
}
