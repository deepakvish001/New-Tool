/**
 * Background removal helpers: color key with flood fill, color-to-alpha, chroma key, signature ink extraction.
 */
import { createCanvas } from '../../lib/ui';
import { ctx2d, blurRGBA, toCanvas } from './_a-img';

export type RGB = [number, number, number];

/** Most common color along the image border (robust to noise). */
export function detectBorderColor(c: HTMLCanvasElement): RGB {
  const { width: w, height: hh } = c;
  const d = ctx2d(c, true).getImageData(0, 0, w, hh).data;
  const bins = new Map<number, { n: number; r: number; g: number; b: number }>();
  const add = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    if (d[i + 3] < 128) return;
    const key = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4);
    const e = bins.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
    e.n++;
    e.r += d[i];
    e.g += d[i + 1];
    e.b += d[i + 2];
    bins.set(key, e);
  };
  const step = Math.max(1, Math.floor(Math.max(w, hh) / 600));
  for (let x = 0; x < w; x += step) {
    add(x, 0);
    add(x, hh - 1);
  }
  for (let y = 0; y < hh; y += step) {
    add(0, y);
    add(w - 1, y);
  }
  let best: { n: number; r: number; g: number; b: number } | null = null;
  for (const e of bins.values()) if (!best || e.n > best.n) best = e;
  if (!best) return [255, 255, 255];
  return [Math.round(best.r / best.n), Math.round(best.g / best.n), Math.round(best.b / best.n)];
}

const MAXD = Math.sqrt(3 * 255 * 255);

/**
 * Make pixels similar to `key` transparent.
 * tol, soft: 0..1 (fraction of max color distance). contiguous: only regions connected to the image border.
 */
export function colorKey(
  c: HTMLCanvasElement,
  key: RGB,
  o: { tol: number; soft: number; contiguous: boolean; decontaminate?: boolean; seeds?: { x: number; y: number }[] },
): HTMLCanvasElement {
  const { width: w, height: hh } = c;
  const g = ctx2d(c, true);
  const img = g.getImageData(0, 0, w, hh);
  const d = img.data;
  const n = w * hh;
  const t = o.tol;
  const s = Math.max(1e-6, o.soft);
  const dist = new Float32Array(n);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    const dr = d[p] - key[0];
    const dg = d[p + 1] - key[1];
    const db = d[p + 2] - key[2];
    dist[i] = Math.sqrt(dr * dr + dg * dg + db * db) / MAXD;
  }
  const alphaOf = (dv: number) => (dv <= t ? 0 : dv >= t + s ? 1 : (dv - t) / s);
  let mask: Uint8Array | null = null;
  if (o.contiguous) {
    mask = new Uint8Array(n);
    const lim = t + s;
    const stack = new Int32Array(n);
    let sp = 0;
    const push = (i: number) => {
      if (!mask![i] && dist[i] <= lim) {
        mask![i] = 1;
        stack[sp++] = i;
      }
    };
    if (o.seeds?.length) for (const sd of o.seeds) push(Math.max(0, Math.min(hh - 1, Math.round(sd.y))) * w + Math.max(0, Math.min(w - 1, Math.round(sd.x))));
    else {
      for (let x = 0; x < w; x++) {
        push(x);
        push((hh - 1) * w + x);
      }
      for (let y = 0; y < hh; y++) {
        push(y * w);
        push(y * w + w - 1);
      }
    }
    while (sp) {
      const i = stack[--sp];
      const x = i % w;
      if (x > 0) push(i - 1);
      if (x < w - 1) push(i + 1);
      if (i >= w) push(i - w);
      if (i < n - w) push(i + w);
    }
  }
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    if (mask && !mask[i]) continue;
    const a = alphaOf(dist[i]);
    if (a >= 1) continue;
    const a0 = d[p + 3] / 255;
    if (o.decontaminate !== false && a > 0.02) {
      // Remove the key color that bled into the edge pixel.
      for (let k = 0; k < 3; k++) d[p + k] = Math.max(0, Math.min(255, (d[p + k] - (1 - a) * key[k]) / a));
    }
    d[p + 3] = Math.round(a * a0 * 255);
  }
  const out = createCanvas(w, hh);
  ctx2d(out).putImageData(img, 0, 0);
  return out;
}

/**
 * GIMP-style "color to alpha": removes `key` while keeping anti-aliased edges and shadows.
 * threshold (0..1): colors within this distance become fully transparent.
 */
export function colorToAlpha(c: HTMLCanvasElement, key: RGB, threshold = 0): HTMLCanvasElement {
  const { width: w, height: hh } = c;
  const img = ctx2d(c, true).getImageData(0, 0, w, hh);
  const d = img.data;
  const th = threshold;
  for (let p = 0; p < d.length; p += 4) {
    let a = 0;
    for (let k = 0; k < 3; k++) {
      const v = d[p + k] / 255;
      const b = key[k] / 255;
      let ak = 0;
      if (v > b) ak = b < 1 ? (v - b) / (1 - b) : 0;
      else if (v < b) ak = b > 0 ? (b - v) / b : 0;
      if (ak > a) a = ak;
    }
    if (th > 0) a = a <= th ? 0 : (a - th) / (1 - th);
    if (a <= 0.001) {
      d[p + 3] = 0;
      continue;
    }
    for (let k = 0; k < 3; k++) {
      const v = d[p + k] / 255;
      const b = key[k] / 255;
      const nv = (v - b) / a + b;
      d[p + k] = Math.max(0, Math.min(255, Math.round(nv * 255)));
    }
    d[p + 3] = Math.round(a * d[p + 3]);
  }
  const out = createCanvas(w, hh);
  ctx2d(out).putImageData(img, 0, 0);
  return out;
}

const cb = (r: number, g: number, b: number) => -0.168736 * r - 0.331264 * g + 0.5 * b;
const cr = (r: number, g: number, b: number) => 0.5 * r - 0.418688 * g - 0.081312 * b;

/** Chroma key in CbCr space with spill suppression. similarity/smooth/spill in 0..1. */
export function chromaKey(c: HTMLCanvasElement, key: RGB, o: { similarity: number; smooth: number; spill: number }): HTMLCanvasElement {
  const { width: w, height: hh } = c;
  const img = ctx2d(c, true).getImageData(0, 0, w, hh);
  const d = img.data;
  const kb = cb(...key);
  const kr = cr(...key);
  const sim = o.similarity * 180;
  const sm = Math.max(1, o.smooth * 180);
  // Dominant channel of the key decides which channel spills.
  const dom = key[1] >= key[0] && key[1] >= key[2] ? 1 : key[2] >= key[0] ? 2 : 0;
  const o1 = (dom + 1) % 3;
  const o2 = (dom + 2) % 3;
  for (let p = 0; p < d.length; p += 4) {
    const r = d[p];
    const g = d[p + 1];
    const b = d[p + 2];
    const dist = Math.hypot(cb(r, g, b) - kb, cr(r, g, b) - kr);
    let a = dist <= sim ? 0 : dist >= sim + sm ? 1 : (dist - sim) / sm;
    a = a * a * (3 - 2 * a);
    if (o.spill > 0 && a > 0) {
      const lim = Math.max(d[p + o1], d[p + o2]);
      const ex = d[p + dom] - lim;
      if (ex > 0) d[p + dom] = d[p + dom] - ex * o.spill;
    }
    d[p + 3] = Math.round(d[p + 3] * a);
  }
  const out = createCanvas(w, hh);
  ctx2d(out).putImageData(img, 0, 0);
  return out;
}

/**
 * Extract dark ink (signature, handwriting, stamp) from paper as a transparent image.
 * sensitivity 0..1 (higher keeps fainter strokes), smooth 0..1 edge softness.
 */
export function extractInk(
  c: HTMLCanvasElement,
  o: { sensitivity: number; smooth: number; fixLight: boolean; color: RGB | null },
): HTMLCanvasElement {
  const { width: w, height: hh } = c;
  const img = ctx2d(c, true).getImageData(0, 0, w, hh);
  const d = img.data;
  const n = w * hh;
  const lum = new Float32Array(n);
  for (let i = 0, p = 0; i < n; i++, p += 4) lum[i] = 0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2];
  let bg: Float32Array | null = null;
  if (o.fixLight) {
    // Estimate paper brightness with a heavy blur on a small copy (ink is thin, so it disappears).
    const s = Math.min(1, 256 / Math.max(w, hh));
    const sw = Math.max(4, Math.round(w * s));
    const sh = Math.max(4, Math.round(hh * s));
    const small = toCanvas(c, sw, sh);
    const sd = ctx2d(small, true).getImageData(0, 0, sw, sh);
    // Max filter first so dark ink does not darken the paper estimate.
    const src = sd.data;
    const mx = new Uint8ClampedArray(src.length);
    const r = 3;
    for (let y = 0; y < sh; y++)
      for (let x = 0; x < sw; x++) {
        let m = 0;
        for (let yy = Math.max(0, y - r); yy <= Math.min(sh - 1, y + r); yy++)
          for (let xx = Math.max(0, x - r); xx <= Math.min(sw - 1, x + r); xx++) {
            const q = (yy * sw + xx) * 4;
            const l = 0.299 * src[q] + 0.587 * src[q + 1] + 0.114 * src[q + 2];
            if (l > m) m = l;
          }
        const q = (y * sw + x) * 4;
        mx[q] = mx[q + 1] = mx[q + 2] = m;
        mx[q + 3] = 255;
      }
    const bl = blurRGBA(mx, sw, sh, 6);
    sd.data.set(bl);
    ctx2d(small).putImageData(sd, 0, 0);
    const big = toCanvas(small, w, hh);
    const bd = ctx2d(big, true).getImageData(0, 0, w, hh).data;
    bg = new Float32Array(n);
    for (let i = 0; i < n; i++) bg[i] = Math.max(30, bd[i * 4]);
  }
  // Otsu threshold on normalized darkness.
  const dark = new Float32Array(n);
  const hist = new Uint32Array(256);
  for (let i = 0; i < n; i++) {
    const paper = bg ? bg[i] : 255;
    const v = Math.max(0, Math.min(1, 1 - lum[i] / paper));
    dark[i] = v;
    hist[Math.round(v * 255)]++;
  }
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * hist[i];
  let sumB = 0;
  let wB = 0;
  let best = 0;
  let otsu = 40;
  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (!wB) continue;
    const wF = n - wB;
    if (!wF) break;
    sumB += t * hist[t];
    const mB = sumB / wB;
    const mF = (sum - sumB) / wF;
    const between = wB * wF * (mB - mF) * (mB - mF);
    if (between > best) {
      best = between;
      otsu = t;
    }
  }
  // Sensitivity shifts the Otsu threshold (0.5 = Otsu).
  const base = Math.max(6, Math.min(200, otsu * (1.6 - o.sensitivity * 1.2))) / 255;
  const soft = Math.max(0.01, o.smooth * 0.25);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    const v = dark[i];
    let a = v <= base - soft / 2 ? 0 : v >= base + soft / 2 ? 1 : (v - (base - soft / 2)) / soft;
    if (a > 0 && a < 1) a = a * a * (3 - 2 * a);
    if (o.color) {
      d[p] = o.color[0];
      d[p + 1] = o.color[1];
      d[p + 2] = o.color[2];
    } else {
      // Keep the original ink hue but make it richer (paper light removed).
      const k = bg ? 255 / bg[i] : 1;
      for (let j = 0; j < 3; j++) d[p + j] = Math.max(0, Math.min(255, d[p + j] * k * 0.85));
    }
    d[p + 3] = Math.round(a * 255);
  }
  const out = createCanvas(w, hh);
  ctx2d(out).putImageData(img, 0, 0);
  return out;
}

/** Paint a background (color or image, cover-fitted) behind a transparent canvas. */
export function composeOver(fg: HTMLCanvasElement, bg: string | CanvasImageSource | null): HTMLCanvasElement {
  if (!bg) return fg;
  const c = createCanvas(fg.width, fg.height);
  const g = ctx2d(c);
  if (typeof bg === 'string') {
    g.fillStyle = bg;
    g.fillRect(0, 0, c.width, c.height);
  } else {
    const s = bg as any;
    const bw = s.naturalWidth || s.width;
    const bh = s.naturalHeight || s.height;
    const k = Math.max(c.width / bw, c.height / bh);
    g.imageSmoothingQuality = 'high';
    g.drawImage(bg, (c.width - bw * k) / 2, (c.height - bh * k) / 2, bw * k, bh * k);
  }
  g.drawImage(fg, 0, 0);
  return c;
}

export const toHex = (c: RGB) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
