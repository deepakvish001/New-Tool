/**
 * Pixel helpers shared by the images-b tools (effects, filters, generators).
 * Everything here works on plain canvases / ImageData, no libraries.
 */
import { createCanvas } from '../../lib/ui';

export type RGB = [number, number, number];

export const clamp8 = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const luma = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

export function ctx2d(c: HTMLCanvasElement): CanvasRenderingContext2D {
  return c.getContext('2d', { willReadFrequently: true })!;
}
export function getData(c: HTMLCanvasElement): ImageData {
  return ctx2d(c).getImageData(0, 0, c.width, c.height);
}
export function putData(c: HTMLCanvasElement, d: ImageData): HTMLCanvasElement {
  ctx2d(c).putImageData(d, 0, 0);
  return c;
}
export function canvasFrom(d: ImageData): HTMLCanvasElement {
  const c = createCanvas(d.width, d.height);
  return putData(c, d);
}
export function cloneCanvas(src: HTMLCanvasElement): HTMLCanvasElement {
  const c = createCanvas(src.width, src.height);
  c.getContext('2d')!.drawImage(src, 0, 0);
  return c;
}
/** Run fn over every pixel (r,g,b) -> [r,g,b]; alpha is kept. Mutates and returns the canvas. */
export function mapPixels(c: HTMLCanvasElement, fn: (r: number, g: number, b: number, i: number) => RGB | void): HTMLCanvasElement {
  const d = getData(c);
  const p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const res = fn(p[i], p[i + 1], p[i + 2], i);
    if (res) {
      p[i] = res[0];
      p[i + 1] = res[1];
      p[i + 2] = res[2];
    }
  }
  return putData(c, d);
}
/** Apply per-channel lookup tables (256 entries each). */
export function applyLut(c: HTMLCanvasElement, lr: ArrayLike<number>, lg = lr, lb = lr): HTMLCanvasElement {
  const d = getData(c);
  const p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    p[i] = lr[p[i]];
    p[i + 1] = lg[p[i + 1]];
    p[i + 2] = lb[p[i + 2]];
  }
  return putData(c, d);
}
export function makeLut(fn: (v: number) => number): Uint8ClampedArray {
  const l = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i++) l[i] = Math.round(fn(i));
  return l;
}

/** Blend `fx` over `orig` with amount 0..1 (both same size). Returns fx canvas. */
export function mixCanvas(orig: HTMLCanvasElement, fx: HTMLCanvasElement, amount: number): HTMLCanvasElement {
  if (amount >= 1) return fx;
  const out = createCanvas(fx.width, fx.height);
  const g = out.getContext('2d')!;
  g.drawImage(orig, 0, 0, fx.width, fx.height);
  g.globalAlpha = Math.max(0, amount);
  g.drawImage(fx, 0, 0);
  return out;
}

// ---------------------------------------------------------------------------
// Colour helpers
// ---------------------------------------------------------------------------
export function hexToRgb(hex: string): RGB {
  let s = String(hex || '#000').trim().replace(/^#/, '');
  if (s.length === 3) s = s.split('').map((c) => c + c).join('');
  const n = parseInt(s.slice(0, 6).padEnd(6, '0'), 16);
  return Number.isFinite(n) ? [(n >> 16) & 255, (n >> 8) & 255, n & 255] : [0, 0, 0];
}
export function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((v) => Math.round(clamp8(v)).toString(16).padStart(2, '0')).join('');
}
/** r,g,b 0..255 -> h 0..360, s,l 0..1 */
export function rgbToHsl(r: number, g: number, b: number): RGB {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [h, s, l];
}
function hue2rgb(p: number, q: number, t: number) {
  if (t < 0) t += 1;
  if (t > 1) t -= 1;
  if (t < 1 / 6) return p + (q - p) * 6 * t;
  if (t < 1 / 2) return q;
  if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
  return p;
}
export function hslToRgb(h: number, s: number, l: number): RGB {
  h = (((h % 360) + 360) % 360) / 360;
  if (s <= 0) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [hue2rgb(p, q, h + 1 / 3) * 255, hue2rgb(p, q, h) * 255, hue2rgb(p, q, h - 1 / 3) * 255];
}

/** sRGB <-> linear lookup helpers. */
export const SRGB_TO_LIN = (() => {
  const t = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    const v = i / 255;
    t[i] = v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  }
  return t;
})();
const LIN_TO_SRGB_TABLE = (() => {
  const n = 4096;
  const t = new Uint8ClampedArray(n + 1);
  for (let i = 0; i <= n; i++) {
    const v = i / n;
    t[i] = Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055));
  }
  return t;
})();
export function linToSrgb(v: number): number {
  if (v <= 0) return 0;
  if (v >= 1) return 255;
  return LIN_TO_SRGB_TABLE[(v * 4096) | 0];
}

// ---------------------------------------------------------------------------
// Blur & convolution
// ---------------------------------------------------------------------------
/** One horizontal + vertical box blur pass on a Float32 channel buffer (in place). */
function boxBlurChannel(src: Float32Array, tmp: Float32Array, w: number, h: number, r: number) {
  if (r < 1) return;
  const div = 2 * r + 1;
  // horizontal
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let acc = src[row] * (r + 1);
    for (let x = 1; x <= r; x++) acc += src[row + Math.min(x, w - 1)];
    for (let x = 0; x < w; x++) {
      tmp[row + x] = acc / div;
      const add = src[row + Math.min(x + r + 1, w - 1)];
      const sub = src[row + Math.max(x - r, 0)];
      acc += add - sub;
    }
  }
  // vertical
  for (let x = 0; x < w; x++) {
    let acc = tmp[x] * (r + 1);
    for (let y = 1; y <= r; y++) acc += tmp[Math.min(y, h - 1) * w + x];
    for (let y = 0; y < h; y++) {
      src[y * w + x] = acc / div;
      const add = tmp[Math.min(y + r + 1, h - 1) * w + x];
      const sub = tmp[Math.max(y - r, 0) * w + x];
      acc += add - sub;
    }
  }
}
/** Box radii for 3 passes approximating a gaussian with the given sigma. */
function boxesForGauss(sigma: number, n = 3): number[] {
  const wIdeal = Math.sqrt((12 * sigma * sigma) / n + 1);
  let wl = Math.floor(wIdeal);
  if (wl % 2 === 0) wl--;
  const wu = wl + 2;
  const mIdeal = (12 * sigma * sigma - n * wl * wl - 4 * n * wl - 3 * n) / (-4 * wl - 4);
  const m = Math.round(mIdeal);
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push(((i < m ? wl : wu) - 1) / 2);
  return out;
}
/** Gaussian blur of a single float channel (in place). */
export function blurChannel(ch: Float32Array, w: number, h: number, sigma: number) {
  if (sigma <= 0.2) return ch;
  const tmp = new Float32Array(ch.length);
  for (const r of boxesForGauss(sigma)) boxBlurChannel(ch, tmp, w, h, Math.max(0, Math.round(r)));
  return ch;
}
/** Gaussian blur of RGBA ImageData (premultiplied so transparent edges don't darken). */
export function blurImageData(d: ImageData, sigma: number): ImageData {
  if (sigma <= 0.2) return d;
  const { width: w, height: h, data: p } = d;
  const n = w * h;
  const chans = [new Float32Array(n), new Float32Array(n), new Float32Array(n), new Float32Array(n)];
  for (let i = 0, j = 0; j < n; i += 4, j++) {
    const a = p[i + 3] / 255;
    chans[0][j] = p[i] * a;
    chans[1][j] = p[i + 1] * a;
    chans[2][j] = p[i + 2] * a;
    chans[3][j] = p[i + 3];
  }
  for (const c of chans) blurChannel(c, w, h, sigma);
  const out = new ImageData(w, h);
  const o = out.data;
  for (let i = 0, j = 0; j < n; i += 4, j++) {
    const a = chans[3][j];
    const k = a > 0 ? 255 / a : 0;
    o[i] = chans[0][j] * k;
    o[i + 1] = chans[1][j] * k;
    o[i + 2] = chans[2][j] * k;
    o[i + 3] = a;
  }
  return out;
}
export function blurCanvas(c: HTMLCanvasElement, sigma: number): HTMLCanvasElement {
  if (sigma <= 0.2) return c;
  return putData(c, blurImageData(getData(c), sigma));
}

/** Luminance channel 0..255 as floats. */
export function grayChannel(d: ImageData): Float32Array {
  const p = d.data;
  const g = new Float32Array(d.width * d.height);
  for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = luma(p[i], p[i + 1], p[i + 2]);
  return g;
}

/** Sobel gradient magnitude (0..~1442) and direction for a gray channel. */
export function sobel(g: Float32Array, w: number, h: number): { mag: Float32Array; gx: Float32Array; gy: Float32Array } {
  const mag = new Float32Array(w * h);
  const gx = new Float32Array(w * h);
  const gy = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = (y > 0 ? y - 1 : y) * w;
    const y1 = y * w;
    const y2 = (y < h - 1 ? y + 1 : y) * w;
    for (let x = 0; x < w; x++) {
      const x0 = x > 0 ? x - 1 : x;
      const x2 = x < w - 1 ? x + 1 : x;
      const a = g[y0 + x0], b = g[y0 + x], c = g[y0 + x2];
      const d = g[y1 + x0], f = g[y1 + x2];
      const e = g[y2 + x0], k = g[y2 + x], l = g[y2 + x2];
      const sx = c + 2 * f + l - (a + 2 * d + e);
      const sy = e + 2 * k + l - (a + 2 * b + c);
      gx[y1 + x] = sx;
      gy[y1 + x] = sy;
      mag[y1 + x] = Math.sqrt(sx * sx + sy * sy);
    }
  }
  return { mag, gx, gy };
}

/** 3x3 convolution on RGB (alpha kept). */
export function convolve3(d: ImageData, k: number[], divisor = 1, bias = 0): ImageData {
  const { width: w, height: h, data: p } = d;
  const out = new ImageData(w, h);
  const o = out.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0;
      let ki = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = Math.min(h - 1, Math.max(0, y + dy));
        for (let dx = -1; dx <= 1; dx++) {
          const xx = Math.min(w - 1, Math.max(0, x + dx));
          const i = (yy * w + xx) * 4;
          const kv = k[ki++];
          r += p[i] * kv;
          g += p[i + 1] * kv;
          b += p[i + 2] * kv;
        }
      }
      const i = (y * w + x) * 4;
      o[i] = r / divisor + bias;
      o[i + 1] = g / divisor + bias;
      o[i + 2] = b / divisor + bias;
      o[i + 3] = p[i + 3];
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Random
// ---------------------------------------------------------------------------
/** Small deterministic PRNG (mulberry32) so previews and downloads match. */
export function rng(seed = 1): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Gaussian-ish noise from a PRNG (sum of uniforms). */
export function gaussRand(r: () => number): number {
  return (r() + r() + r() + r() - 2) * 1.2247;
}

// ---------------------------------------------------------------------------
// Palettes / quantization
// ---------------------------------------------------------------------------
/** k-means colour quantization on sampled pixels. Returns palette (RGB). Ignores mostly-transparent pixels. */
export function kmeansPalette(d: ImageData, k: number, opts: { samples?: number; iterations?: number; seed?: number } = {}): RGB[] {
  const p = d.data;
  const total = d.width * d.height;
  const want = Math.min(total, opts.samples ?? 20000);
  const rand = rng(opts.seed ?? 7);
  const pts: number[] = [];
  const step = total / want;
  for (let s = 0; s < want; s++) {
    const j = Math.min(total - 1, Math.floor(s * step + rand() * step));
    const i = j * 4;
    if (p[i + 3] < 128) continue;
    pts.push(p[i], p[i + 1], p[i + 2]);
  }
  const n = pts.length / 3;
  if (n === 0) return [[0, 0, 0]];
  k = Math.max(1, Math.min(k, n));
  // k-means++ init
  const cent: number[] = [];
  const first = Math.floor(rand() * n) * 3;
  cent.push(pts[first], pts[first + 1], pts[first + 2]);
  const dist = new Float64Array(n).fill(Infinity);
  while (cent.length / 3 < k) {
    const c = cent.length - 3;
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const dr = pts[i * 3] - cent[c], dg = pts[i * 3 + 1] - cent[c + 1], db = pts[i * 3 + 2] - cent[c + 2];
      const dd = dr * dr + dg * dg + db * db;
      if (dd < dist[i]) dist[i] = dd;
      sum += dist[i];
    }
    if (sum === 0) break;
    let t = rand() * sum;
    let pick = 0;
    for (let i = 0; i < n; i++) {
      t -= dist[i];
      if (t <= 0) {
        pick = i;
        break;
      }
    }
    cent.push(pts[pick * 3], pts[pick * 3 + 1], pts[pick * 3 + 2]);
  }
  const kk = cent.length / 3;
  const assign = new Int32Array(n);
  const iters = opts.iterations ?? 12;
  for (let it = 0; it < iters; it++) {
    const sums = new Float64Array(kk * 4);
    let moved = 0;
    for (let i = 0; i < n; i++) {
      const r = pts[i * 3], g = pts[i * 3 + 1], b = pts[i * 3 + 2];
      let best = 0, bd = Infinity;
      for (let c = 0; c < kk; c++) {
        const dr = r - cent[c * 3], dg = g - cent[c * 3 + 1], db = b - cent[c * 3 + 2];
        const dd = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11;
        if (dd < bd) {
          bd = dd;
          best = c;
        }
      }
      if (assign[i] !== best) moved++;
      assign[i] = best;
      sums[best * 4] += r;
      sums[best * 4 + 1] += g;
      sums[best * 4 + 2] += b;
      sums[best * 4 + 3]++;
    }
    for (let c = 0; c < kk; c++) {
      const cnt = sums[c * 4 + 3];
      if (cnt) {
        cent[c * 3] = sums[c * 4] / cnt;
        cent[c * 3 + 1] = sums[c * 4 + 1] / cnt;
        cent[c * 3 + 2] = sums[c * 4 + 2] / cnt;
      }
    }
    if (it > 2 && moved < n * 0.002) break;
  }
  const out: RGB[] = [];
  for (let c = 0; c < kk; c++) out.push([Math.round(cent[c * 3]), Math.round(cent[c * 3 + 1]), Math.round(cent[c * 3 + 2])]);
  return out;
}

export function nearestIndex(pal: RGB[], r: number, g: number, b: number): number {
  let best = 0, bd = Infinity;
  for (let c = 0; c < pal.length; c++) {
    const q = pal[c];
    const dr = r - q[0], dg = g - q[1], db = b - q[2];
    // weighted ("redmean"-like) distance for nicer perceptual matching
    const rm = (r + q[0]) / 2;
    const dd = (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db;
    if (dd < bd) {
      bd = dd;
      best = c;
    }
  }
  return best;
}

/** Map ImageData to a palette, optionally with Floyd–Steinberg or ordered dithering. Mutates d. */
export function applyPalette(d: ImageData, pal: RGB[], dither: 'none' | 'floyd' | 'ordered' | 'atkinson' = 'none', strength = 1): ImageData {
  const { width: w, height: h, data: p } = d;
  if (dither === 'floyd' || dither === 'atkinson') {
    const buf = new Float32Array(w * h * 3);
    for (let i = 0, j = 0; i < p.length; i += 4, j += 3) {
      buf[j] = p[i];
      buf[j + 1] = p[i + 1];
      buf[j + 2] = p[i + 2];
    }
    const spread = (x: number, y: number, er: number, eg: number, eb: number, f: number) => {
      if (x < 0 || x >= w || y >= h) return;
      const j = (y * w + x) * 3;
      buf[j] += er * f;
      buf[j + 1] += eg * f;
      buf[j + 2] += eb * f;
    };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const j = (y * w + x) * 3;
        const r = clamp8(buf[j]), g = clamp8(buf[j + 1]), b = clamp8(buf[j + 2]);
        const q = pal[nearestIndex(pal, r, g, b)];
        const i = (y * w + x) * 4;
        p[i] = q[0];
        p[i + 1] = q[1];
        p[i + 2] = q[2];
        const er = (r - q[0]) * strength, eg = (g - q[1]) * strength, eb = (b - q[2]) * strength;
        if (dither === 'floyd') {
          spread(x + 1, y, er, eg, eb, 7 / 16);
          spread(x - 1, y + 1, er, eg, eb, 3 / 16);
          spread(x, y + 1, er, eg, eb, 5 / 16);
          spread(x + 1, y + 1, er, eg, eb, 1 / 16);
        } else {
          const f = 1 / 8;
          spread(x + 1, y, er, eg, eb, f);
          spread(x + 2, y, er, eg, eb, f);
          spread(x - 1, y + 1, er, eg, eb, f);
          spread(x, y + 1, er, eg, eb, f);
          spread(x + 1, y + 1, er, eg, eb, f);
          spread(x, y + 2, er, eg, eb, f);
        }
      }
    }
    return d;
  }
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const spreadAmt = pal.length > 1 ? (255 / Math.max(1, Math.cbrt(pal.length))) * strength : 0;
  const cache = new Map<number, number>();
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      let r = p[i], g = p[i + 1], b = p[i + 2];
      if (dither === 'ordered') {
        const t = (bayer[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * spreadAmt;
        r = clamp8(r + t);
        g = clamp8(g + t);
        b = clamp8(b + t);
      }
      const key = ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2);
      let idx = cache.get(key);
      if (idx === undefined) {
        idx = nearestIndex(pal, r, g, b);
        cache.set(key, idx);
      }
      const q = pal[idx];
      p[i] = q[0];
      p[i + 1] = q[1];
      p[i + 2] = q[2];
    }
  }
  return d;
}

/** Scale a canvas by an integer-friendly factor using nearest neighbour (crisp pixels). */
export function scaleNearest(src: HTMLCanvasElement, w: number, h: number): HTMLCanvasElement {
  const c = createCanvas(w, h);
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  g.drawImage(src, 0, 0, w, h);
  return c;
}
/** High-quality downscale/upscale (progressive halving for big reductions). */
export function scaleSmooth(src: HTMLCanvasElement | HTMLImageElement, w: number, h: number): HTMLCanvasElement {
  w = Math.max(1, Math.round(w));
  h = Math.max(1, Math.round(h));
  let cur: HTMLCanvasElement | HTMLImageElement = src;
  let cw = (src as HTMLImageElement).naturalWidth || src.width;
  let ch = (src as HTMLImageElement).naturalHeight || src.height;
  while (cw / 2 >= w && ch / 2 >= h) {
    const nw = Math.round(cw / 2), nh = Math.round(ch / 2);
    const t = createCanvas(nw, nh);
    const g = t.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    g.drawImage(cur, 0, 0, nw, nh);
    cur = t;
    cw = nw;
    ch = nh;
  }
  const c = createCanvas(w, h);
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(cur, 0, 0, w, h);
  return c;
}

/** Draw an image into a box with contain/cover fit. */
export function drawFit(
  g: CanvasRenderingContext2D,
  img: CanvasImageSource & { width: number; height: number },
  x: number,
  y: number,
  w: number,
  h: number,
  mode: 'contain' | 'cover' | 'stretch' = 'contain',
  ox = 0.5,
  oy = 0.5,
) {
  const iw = (img as HTMLImageElement).naturalWidth || img.width;
  const ih = (img as HTMLImageElement).naturalHeight || img.height;
  if (mode === 'stretch') return g.drawImage(img, x, y, w, h);
  const s = mode === 'cover' ? Math.max(w / iw, h / ih) : Math.min(w / iw, h / ih);
  const dw = iw * s, dh = ih * s;
  g.drawImage(img, x + (w - dw) * ox, y + (h - dh) * oy, dw, dh);
}

/** Rounded rectangle path (radius clamped). */
export function roundRectPath(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number | [number, number, number, number]) {
  const rr = Array.isArray(r) ? r : [r, r, r, r];
  const m = Math.min(w, h) / 2;
  const [tl, tr, br, bl] = rr.map((v) => Math.max(0, Math.min(m, v)));
  g.beginPath();
  g.moveTo(x + tl, y);
  g.lineTo(x + w - tr, y);
  g.arcTo(x + w, y, x + w, y + tr, tr);
  g.lineTo(x + w, y + h - br);
  g.arcTo(x + w, y + h, x + w - br, y + h, br);
  g.lineTo(x + bl, y + h);
  g.arcTo(x, y + h, x, y + h - bl, bl);
  g.lineTo(x, y + tl);
  g.arcTo(x, y, x + tl, y, tl);
  g.closePath();
}

/** Encode a canvas to PNG bytes. */
export async function canvasPngBytes(c: HTMLCanvasElement): Promise<Uint8Array> {
  const blob = await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Could not encode PNG'))), 'image/png'));
  return new Uint8Array(await blob.arrayBuffer());
}

/** Wait for a font (if the browser supports the Font Loading API). */
export async function ensureFont(font: string, text = 'Aa') {
  try {
    if (document.fonts?.load) await document.fonts.load(font, text);
  } catch {
    /* ignore */
  }
}
