/**
 * Image effect definitions used by the single-effect tools (effects.ts) and the
 * "Image Effects" gallery tool. Each effect works on a canvas and returns a canvas.
 *
 * `s` is the preview scale (preview width / real width) so pixel-sized options
 * (blur radius, dot size, block size…) look the same in the preview and the download.
 */
import type { OptionSpec, OptionValues } from '../../lib/options';
import { createCanvas } from '../../lib/ui';
import {
  type RGB,
  clamp8,
  luma,
  getData,
  putData,
  canvasFrom,
  makeLut,
  applyLut,
  hexToRgb,
  rgbToHsl,
  hslToRgb,
  blurChannel,
  blurImageData,
  grayChannel,
  sobel,
  rng,
  gaussRand,
  kmeansPalette,
  applyPalette,
  scaleNearest,
  scaleSmooth,
  cloneCanvas,
} from './_fx-core';

export interface EffectDef {
  id: string;
  name: string;
  options: OptionSpec[];
  apply: (src: HTMLCanvasElement, o: OptionValues, s: number) => HTMLCanvasElement;
  /** Slow effect: the gallery/preview uses a smaller preview. */
  heavy?: boolean;
}

const px = (v: number, s: number, min = 0.5) => Math.max(min, v * s);

// ---------------------------------------------------------------------------
// Simple tone effects
// ---------------------------------------------------------------------------
function grayscale(c: HTMLCanvasElement, o: OptionValues) {
  const d = getData(c);
  const p = d.data;
  const a = (o.amount ?? 100) / 100;
  const m = o.method ?? 'luminance';
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i], g = p[i + 1], b = p[i + 2];
    const y =
      m === 'average' ? (r + g + b) / 3 : m === 'lightness' ? (Math.max(r, g, b) + Math.min(r, g, b)) / 2 : m === 'red' ? r : m === 'green' ? g : m === 'blue' ? b : luma(r, g, b);
    p[i] = r + (y - r) * a;
    p[i + 1] = g + (y - g) * a;
    p[i + 2] = b + (y - b) * a;
  }
  return putData(c, d);
}

function sepia(c: HTMLCanvasElement, o: OptionValues) {
  const d = getData(c);
  const p = d.data;
  const a = (o.amount ?? 100) / 100;
  const warm = (o.warmth ?? 50) / 50; // 0..2
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i], g = p[i + 1], b = p[i + 2];
    let sr = 0.393 * r + 0.769 * g + 0.189 * b;
    let sg = 0.349 * r + 0.686 * g + 0.168 * b;
    let sb = 0.272 * r + 0.534 * g + 0.131 * b;
    const y = luma(r, g, b);
    // warmth: 1 = classic sepia, 0 = almost neutral, 2 = deep brown
    sr = y + (sr - y) * warm;
    sg = y + (sg - y) * warm;
    sb = y + (sb - y) * warm;
    p[i] = r + (clamp8(sr) - r) * a;
    p[i + 1] = g + (clamp8(sg) - g) * a;
    p[i + 2] = b + (clamp8(sb) - b) * a;
  }
  return putData(c, d);
}

function invert(c: HTMLCanvasElement, o: OptionValues) {
  const d = getData(c);
  const p = d.data;
  const a = (o.amount ?? 100) / 100;
  const mode = o.mode ?? 'colors';
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i], g = p[i + 1], b = p[i + 2];
    let nr: number, ng: number, nb: number;
    if (mode === 'brightness') {
      const [h, s, l] = rgbToHsl(r, g, b);
      [nr, ng, nb] = hslToRgb(h, s, 1 - l);
    } else if (mode === 'red') [nr, ng, nb] = [255 - r, g, b];
    else if (mode === 'green') [nr, ng, nb] = [r, 255 - g, b];
    else if (mode === 'blue') [nr, ng, nb] = [r, g, 255 - b];
    else [nr, ng, nb] = [255 - r, 255 - g, 255 - b];
    p[i] = r + (nr - r) * a;
    p[i + 1] = g + (ng - g) * a;
    p[i + 2] = b + (nb - b) * a;
  }
  return putData(c, d);
}

export const DUOTONE_PRESETS: { value: string; label: string; colors: [string, string] }[] = [
  { value: 'violet-lemon', label: 'Violet & Lemon', colors: ['#2d0a6b', '#ffe84d'] },
  { value: 'navy-pink', label: 'Navy & Pink', colors: ['#14213d', '#ff7eb6'] },
  { value: 'teal-peach', label: 'Teal & Peach', colors: ['#003d4d', '#ffc49b'] },
  { value: 'berry-mint', label: 'Berry & Mint', colors: ['#5a0f3c', '#9ff5d0'] },
  { value: 'ink-sky', label: 'Ink & Sky', colors: ['#0b1d3a', '#7fd6ff'] },
  { value: 'forest-sand', label: 'Forest & Sand', colors: ['#103a2b', '#f2d9a6'] },
  { value: 'red-cream', label: 'Red & Cream', colors: ['#8b0d1f', '#fff1d6'] },
  { value: 'black-orange', label: 'Black & Orange', colors: ['#111111', '#ff8a1f'] },
  { value: 'plum-coral', label: 'Plum & Coral', colors: ['#3b1347', '#ff6f61'] },
  { value: 'blue-white', label: 'Cyanotype', colors: ['#0d2b6b', '#e8f1ff'] },
];
function duotone(c: HTMLCanvasElement, o: OptionValues) {
  const pre = DUOTONE_PRESETS.find((p) => p.value === o.preset);
  const [dark, light] = pre && o.preset !== 'custom' ? pre.colors : [o.dark ?? '#2d0a6b', o.light ?? '#ffe84d'];
  const A = hexToRgb(dark), B = hexToRgb(light);
  const k = 1 + (o.contrast ?? 0) / 50;
  const lut = makeLut((v) => {
    const t = Math.min(1, Math.max(0, (v / 255 - 0.5) * k + 0.5));
    return t * 255;
  });
  const d = getData(c);
  const p = d.data;
  const a = (o.amount ?? 100) / 100;
  for (let i = 0; i < p.length; i += 4) {
    const t = lut[Math.round(luma(p[i], p[i + 1], p[i + 2]))] / 255;
    const r = A[0] + (B[0] - A[0]) * t, g = A[1] + (B[1] - A[1]) * t, b = A[2] + (B[2] - A[2]) * t;
    p[i] += (r - p[i]) * a;
    p[i + 1] += (g - p[i + 1]) * a;
    p[i + 2] += (b - p[i + 2]) * a;
  }
  return putData(c, d);
}

function posterize(c: HTMLCanvasElement, o: OptionValues) {
  const n = Math.max(2, Math.round(o.levels ?? 4));
  const d = getData(c);
  if (o.dither && o.dither !== 'none') {
    const pal: RGB[] = [];
    for (let r = 0; r < n; r++) for (let g = 0; g < n; g++) for (let b = 0; b < n; b++) pal.push([(r * 255) / (n - 1), (g * 255) / (n - 1), (b * 255) / (n - 1)]);
    if (o.gray) {
      const gp: RGB[] = [];
      for (let i = 0; i < n; i++) gp.push([(i * 255) / (n - 1), (i * 255) / (n - 1), (i * 255) / (n - 1)]);
      grayscaleData(d);
      return putData(c, applyPalette(d, gp, o.dither));
    }
    return putData(c, applyPalette(d, pal, o.dither));
  }
  if (o.gray) grayscaleData(d);
  const step = 255 / (n - 1);
  const lut = makeLut((v) => Math.round(v / step) * step);
  const p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    p[i] = lut[p[i]];
    p[i + 1] = lut[p[i + 1]];
    p[i + 2] = lut[p[i + 2]];
  }
  return putData(c, d);
}
function grayscaleData(d: ImageData) {
  const p = d.data;
  for (let i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = luma(p[i], p[i + 1], p[i + 2]);
}

export function otsu(g: Float32Array): number {
  const hist = new Float64Array(256);
  for (let i = 0; i < g.length; i++) hist[Math.round(g[i])]++;
  const total = g.length;
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * hist[i];
  let sumB = 0, wB = 0, best = 0, bestT = 128;
  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (!wB) continue;
    const wF = total - wB;
    if (!wF) break;
    sumB += t * hist[t];
    const mB = sumB / wB, mF = (sum - sumB) / wF;
    const v = wB * wF * (mB - mF) * (mB - mF);
    if (v > best) {
      best = v;
      bestT = t;
    }
  }
  return bestT;
}

function threshold(c: HTMLCanvasElement, o: OptionValues) {
  const d = getData(c);
  const p = d.data;
  const g = grayChannel(d);
  const dark = hexToRgb(o.dark ?? '#000000');
  const light = hexToRgb(o.light ?? '#ffffff');
  const t = o.auto ? otsu(g) : (o.level ?? 128);
  const mode = o.dither ?? 'none';
  if (mode === 'none') {
    for (let i = 0, j = 0; j < g.length; i += 4, j++) {
      const q = g[j] >= t ? light : dark;
      p[i] = q[0];
      p[i + 1] = q[1];
      p[i + 2] = q[2];
    }
    return putData(c, d);
  }
  // Dithered: shift the gray values so the threshold maps to mid-gray, then dither to 2 levels.
  const shift = 128 - t;
  for (let i = 0, j = 0; j < g.length; i += 4, j++) p[i] = p[i + 1] = p[i + 2] = clamp8(g[j] + shift);
  applyPalette(d, [[0, 0, 0], [255, 255, 255]], mode);
  for (let i = 0; i < p.length; i += 4) {
    const q = p[i] > 127 ? light : dark;
    p[i] = q[0];
    p[i + 1] = q[1];
    p[i + 2] = q[2];
  }
  return putData(c, d);
}

function solarize(c: HTMLCanvasElement, o: OptionValues) {
  const t = o.threshold ?? 128;
  const mode = o.mode ?? 'classic';
  const lut =
    mode === 'smooth'
      ? makeLut((v) => 255 * Math.abs(Math.sin((Math.PI * v) / 255 / (2 * Math.max(0.15, t / 255)))))
      : mode === 'reverse'
        ? makeLut((v) => (v < t ? 255 - v : v))
        : makeLut((v) => (v > t ? 255 - v : v));
  applyLut(c, lut);
  if (o.normalize) {
    // Stretch the result back to full range (classic solarize tops out at the threshold).
    const d = getData(c);
    const p = d.data;
    let lo = 255, hi = 0;
    for (let i = 0; i < p.length; i += 4) {
      const y = luma(p[i], p[i + 1], p[i + 2]);
      if (y < lo) lo = y;
      if (y > hi) hi = y;
    }
    const k = hi > lo ? 255 / (hi - lo) : 1;
    for (let i = 0; i < p.length; i += 4) {
      p[i] = (p[i] - lo) * k;
      p[i + 1] = (p[i + 1] - lo) * k;
      p[i + 2] = (p[i + 2] - lo) * k;
    }
    putData(c, d);
  }
  return c;
}

function gamma(c: HTMLCanvasElement, o: OptionValues) {
  const G = Math.max(0.05, o.gamma ?? 1);
  const mk = (gg: number) => makeLut((v) => 255 * Math.pow(v / 255, 1 / Math.max(0.05, gg)));
  if (o.perChannel) {
    return applyLut(c, mk(G * (o.r ?? 1)), mk(G * (o.g ?? 1)), mk(G * (o.b ?? 1)));
  }
  return applyLut(c, mk(G));
}

function hueShift(c: HTMLCanvasElement, o: OptionValues) {
  const dh = o.hue ?? 0;
  const ds = (o.saturation ?? 100) / 100;
  const dl = (o.lightness ?? 0) / 100;
  const d = getData(c);
  const p = d.data;
  // Cache by quantized colour (fast for photos with many repeated colours).
  const cache = new Map<number, number>();
  for (let i = 0; i < p.length; i += 4) {
    const key = (p[i] << 16) | (p[i + 1] << 8) | p[i + 2];
    let v = cache.get(key);
    if (v === undefined) {
      const [h, s, l] = rgbToHsl(p[i], p[i + 1], p[i + 2]);
      let nl = l;
      if (dl > 0) nl = l + (1 - l) * dl;
      else if (dl < 0) nl = l * (1 + dl);
      const [r, g, b] = hslToRgb(h + dh, Math.min(1, s * ds), nl);
      v = (Math.round(clamp8(r)) << 16) | (Math.round(clamp8(g)) << 8) | Math.round(clamp8(b));
      if (cache.size < 200000) cache.set(key, v);
    }
    p[i] = (v >> 16) & 255;
    p[i + 1] = (v >> 8) & 255;
    p[i + 2] = v & 255;
  }
  return putData(c, d);
}

function colorize(c: HTMLCanvasElement, o: OptionValues) {
  const col = hexToRgb(o.color ?? '#e0533d');
  const [hue, sat] = rgbToHsl(col[0], col[1], col[2]);
  const a = (o.amount ?? 100) / 100;
  const mode = o.mode ?? 'colorize';
  const d = getData(c);
  const p = d.data;
  const satK = (o.saturation ?? 100) / 100;
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i], g = p[i + 1], b = p[i + 2];
    let nr: number, ng: number, nb: number;
    if (mode === 'tint') {
      // multiply-like tint that keeps detail
      const y = luma(r, g, b) / 255;
      nr = r * (1 - 0.6) + col[0] * y * 0.6 * 1.4;
      ng = g * (1 - 0.6) + col[1] * y * 0.6 * 1.4;
      nb = b * (1 - 0.6) + col[2] * y * 0.6 * 1.4;
    } else if (mode === 'hue') {
      const [, s, l] = rgbToHsl(r, g, b);
      [nr, ng, nb] = hslToRgb(hue, s, l);
    } else {
      const l = luma(r, g, b) / 255;
      [nr, ng, nb] = hslToRgb(hue, Math.min(1, sat * satK), l);
    }
    p[i] = r + (clamp8(nr) - r) * a;
    p[i + 1] = g + (clamp8(ng) - g) * a;
    p[i + 2] = b + (clamp8(nb) - b) * a;
  }
  return putData(c, d);
}

// ---------------------------------------------------------------------------
// Spatial effects
// ---------------------------------------------------------------------------
function vignette(c: HTMLCanvasElement, o: OptionValues) {
  const w = c.width, h = c.height;
  const amount = (o.amount ?? 60) / 100;
  const size = (o.size ?? 50) / 100; // radius where darkening starts (0..1 of half-diagonal)
  const feather = Math.max(0.02, (o.feather ?? 50) / 100);
  const col = hexToRgb(o.color ?? '#000000');
  const round = o.shape === 'circle';
  const d = getData(c);
  const p = d.data;
  const cx = w / 2, cy = h / 2;
  const rx = round ? Math.hypot(cx, cy) : cx * Math.SQRT2;
  const ry = round ? Math.hypot(cx, cy) : cy * Math.SQRT2;
  const inner = size * 0.9;
  for (let y = 0; y < h; y++) {
    const dy = (y + 0.5 - cy) / ry;
    for (let x = 0; x < w; x++) {
      const dx = (x + 0.5 - cx) / rx;
      const dist = Math.sqrt(dx * dx + dy * dy);
      let t = (dist - inner) / feather;
      if (t <= 0) continue;
      if (t > 1) t = 1;
      t = t * t * (3 - 2 * t) * amount;
      const i = (y * w + x) * 4;
      p[i] += (col[0] - p[i]) * t;
      p[i + 1] += (col[1] - p[i + 1]) * t;
      p[i + 2] += (col[2] - p[i + 2]) * t;
    }
  }
  return putData(c, d);
}

function filmGrain(c: HTMLCanvasElement, o: OptionValues, s: number) {
  const w = c.width, h = c.height;
  const amount = (o.amount ?? 30) / 100;
  const size = px(o.size ?? 1.5, s, 0.6);
  const mono = o.color !== true;
  const r = rng(o.seed ?? 7);
  // Generate noise at reduced resolution for bigger grain, then smooth-upscale.
  const gw = Math.max(1, Math.round(w / size)), gh = Math.max(1, Math.round(h / size));
  const noise = createCanvas(gw, gh);
  const nd = new ImageData(gw, gh);
  const np = nd.data;
  for (let i = 0; i < np.length; i += 4) {
    if (mono) {
      const v = 128 + gaussRand(r) * 50;
      np[i] = np[i + 1] = np[i + 2] = v;
    } else {
      np[i] = 128 + gaussRand(r) * 50;
      np[i + 1] = 128 + gaussRand(r) * 50;
      np[i + 2] = 128 + gaussRand(r) * 50;
    }
    np[i + 3] = 255;
  }
  putData(noise, nd);
  const big = size > 1.05 ? scaleSmooth(noise, w, h) : noise;
  const N = getData(big).data;
  const d = getData(c);
  const p = d.data;
  const k = amount * 1.6;
  for (let i = 0; i < p.length; i += 4) {
    const y = luma(p[i], p[i + 1], p[i + 2]) / 255;
    // Grain is most visible in mid-tones, like real film.
    const wgt = k * (0.35 + 2.6 * y * (1 - y));
    p[i] += (N[i] - 128) * wgt;
    p[i + 1] += (N[i + 1] - 128) * wgt;
    p[i + 2] += (N[i + 2] - 128) * wgt;
  }
  return putData(c, d);
}

function motionBlurCanvas(c: HTMLCanvasElement, dist: number, angleDeg: number): HTMLCanvasElement {
  const steps = Math.max(2, Math.min(64, Math.round(dist)));
  const out = createCanvas(c.width, c.height);
  const g = out.getContext('2d')!;
  const a = (angleDeg * Math.PI) / 180;
  const dx = Math.cos(a), dy = Math.sin(a);
  g.drawImage(c, 0, 0);
  for (let i = 1; i < steps; i++) {
    const t = (i / (steps - 1) - 0.5) * dist;
    g.globalAlpha = 1 / (i + 1);
    g.drawImage(c, dx * t, dy * t);
  }
  return out;
}
function zoomBlurCanvas(c: HTMLCanvasElement, strength: number): HTMLCanvasElement {
  const steps = 24;
  const out = createCanvas(c.width, c.height);
  const g = out.getContext('2d')!;
  g.drawImage(c, 0, 0);
  for (let i = 1; i < steps; i++) {
    const k = 1 + (strength / 100) * 0.25 * (i / (steps - 1));
    const w = c.width * k, h = c.height * k;
    g.globalAlpha = 1 / (i + 1);
    g.drawImage(c, (c.width - w) / 2, (c.height - h) / 2, w, h);
  }
  return out;
}
function blur(c: HTMLCanvasElement, o: OptionValues, s: number) {
  const type = o.type ?? 'gaussian';
  if (type === 'motion') return motionBlurCanvas(c, px(o.distance ?? 30, s, 1), o.angle ?? 0);
  if (type === 'zoom') return zoomBlurCanvas(c, o.strength ?? 40);
  const r = px(o.radius ?? 6, s, 0);
  return putData(c, blurImageData(getData(c), r));
}

function sharpen(c: HTMLCanvasElement, o: OptionValues, s: number) {
  const amount = (o.amount ?? 100) / 100;
  const sigma = px(o.radius ?? 1.5, s, 0.3);
  const thr = o.threshold ?? 0;
  const d = getData(c);
  const bl = blurImageData(new ImageData(new Uint8ClampedArray(d.data), d.width, d.height), sigma);
  const p = d.data, q = bl.data;
  for (let i = 0; i < p.length; i += 4) {
    for (let k = 0; k < 3; k++) {
      const diff = p[i + k] - q[i + k];
      if (Math.abs(diff) >= thr) p[i + k] = clamp8(p[i + k] + diff * amount);
    }
  }
  return putData(c, d);
}

function emboss(c: HTMLCanvasElement, o: OptionValues, s: number) {
  const w = c.width, h = c.height;
  const d = getData(c);
  const p = d.data;
  const g = grayChannel(d);
  const a = ((o.angle ?? 135) * Math.PI) / 180;
  const depth = px(o.depth ?? 2, s, 0.7);
  const strength = (o.strength ?? 100) / 100;
  const dx = Math.cos(a) * depth, dy = -Math.sin(a) * depth;
  const sample = (x: number, y: number) => {
    // bilinear sample of gray
    x = Math.min(w - 1, Math.max(0, x));
    y = Math.min(h - 1, Math.max(0, y));
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const x1 = Math.min(w - 1, x0 + 1), y1 = Math.min(h - 1, y0 + 1);
    const fx = x - x0, fy = y - y0;
    const v0 = g[y0 * w + x0] * (1 - fx) + g[y0 * w + x1] * fx;
    const v1 = g[y1 * w + x0] * (1 - fx) + g[y1 * w + x1] * fx;
    return v0 * (1 - fy) + v1 * fy;
  };
  const color = o.mode === 'color';
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const v = (sample(x + dx, y + dy) - sample(x - dx, y - dy)) * 1.6 * strength;
      const i = (y * w + x) * 4;
      if (color) {
        const k = 1 + v / 128;
        p[i] = p[i] * k;
        p[i + 1] = p[i + 1] * k;
        p[i + 2] = p[i + 2] * k;
      } else {
        p[i] = p[i + 1] = p[i + 2] = 128 + v;
      }
    }
  }
  return putData(c, d);
}

function edges(c: HTMLCanvasElement, o: OptionValues, s: number) {
  const w = c.width, h = c.height;
  const d = getData(c);
  const p = d.data;
  const g = grayChannel(d);
  blurChannel(g, w, h, px(o.smooth ?? 1, s, 0));
  const { mag, gx, gy } = sobel(g, w, h);
  const gain = (o.strength ?? 100) / 100;
  const thr = o.threshold ?? 20;
  let m = mag;
  if (o.thin) {
    // Non-maximum suppression (Canny-style) for one-pixel lines.
    m = new Float32Array(w * h);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        const v = mag[i];
        if (!v) continue;
        let ang = (Math.atan2(gy[i], gx[i]) * 180) / Math.PI;
        if (ang < 0) ang += 180;
        let a: number, b: number;
        if (ang < 22.5 || ang >= 157.5) {
          a = mag[i - 1];
          b = mag[i + 1];
        } else if (ang < 67.5) {
          a = mag[i - w + 1];
          b = mag[i + w - 1];
        } else if (ang < 112.5) {
          a = mag[i - w];
          b = mag[i + w];
        } else {
          a = mag[i - w - 1];
          b = mag[i + w + 1];
        }
        if (v >= a && v >= b) m[i] = v * 1.6;
      }
    }
  }
  const style = o.style ?? 'white';
  const lineCol = hexToRgb(o.color ?? '#00e5ff');
  for (let i = 0, j = 0; j < m.length; i += 4, j++) {
    let v = (m[j] / 4) * gain;
    v = v < thr ? 0 : Math.min(255, ((v - thr) * 255) / Math.max(1, 255 - thr));
    const t = v / 255;
    if (style === 'black') {
      p[i] = p[i + 1] = p[i + 2] = 255 - v;
    } else if (style === 'color') {
      p[i] = p[i] * t;
      p[i + 1] = p[i + 1] * t;
      p[i + 2] = p[i + 2] * t;
    } else if (style === 'overlay') {
      p[i] = p[i] * (1 - t) + lineCol[0] * t;
      p[i + 1] = p[i + 1] * (1 - t) + lineCol[1] * t;
      p[i + 2] = p[i + 2] * (1 - t) + lineCol[2] * t;
    } else if (style === 'line') {
      p[i] = lineCol[0] * t;
      p[i + 1] = lineCol[1] * t;
      p[i + 2] = lineCol[2] * t;
    } else {
      p[i] = p[i + 1] = p[i + 2] = v;
    }
  }
  return putData(c, d);
}

function sketch(c: HTMLCanvasElement, o: OptionValues, s: number) {
  const w = c.width, h = c.height;
  const d = getData(c);
  const p = d.data;
  const style = o.style ?? 'pencil';
  const gray = grayChannel(d);
  const inv = new Float32Array(gray.length);
  for (let i = 0; i < gray.length; i++) inv[i] = 255 - gray[i];
  blurChannel(inv, w, h, px(o.lines ?? 6, s, 0.8));
  const dark = o.darkness ?? 2;
  // Edge emphasis from Sobel for crisper outlines
  const edgeAmt = style === 'charcoal' ? 1.1 : (o.edges ?? 40) / 100;
  let mag: Float32Array | null = null;
  if (edgeAmt > 0) {
    const g2 = new Float32Array(gray);
    blurChannel(g2, w, h, px(1, s, 0.5));
    mag = sobel(g2, w, h).mag;
  }
  const r = rng(11);
  const paper = o.paper !== false;
  const colorAmt = style === 'color' ? 1 : 0;
  for (let i = 0, j = 0; j < gray.length; i += 4, j++) {
    // colour dodge: base / (1 - blend)
    const b = inv[j];
    let v = b >= 255 ? 255 : Math.min(255, (gray[j] * 255) / (255 - b));
    v = 255 * Math.pow(v / 255, dark);
    if (mag) v *= 1 - Math.min(0.85, (mag[j] / 900) * edgeAmt * 2.2);
    if (style === 'charcoal') v = 255 * Math.pow(v / 255, 1.6);
    if (paper) v += (r() - 0.5) * (style === 'charcoal' ? 26 : 12);
    v = clamp8(v);
    if (colorAmt) {
      // coloured pencil: tint the strokes with the (lightened) original colour
      const t = v / 255;
      const pr = p[i] + (255 - p[i]) * 0.25, pg = p[i + 1] + (255 - p[i + 1]) * 0.25, pb = p[i + 2] + (255 - p[i + 2]) * 0.25;
      p[i] = 255 - (255 - pr) * (1 - t) - (255 - v) * 0.35;
      p[i + 1] = 255 - (255 - pg) * (1 - t) - (255 - v) * 0.35;
      p[i + 2] = 255 - (255 - pb) * (1 - t) - (255 - v) * 0.35;
    } else {
      p[i] = p[i + 1] = p[i + 2] = v;
    }
  }
  return putData(c, d);
}

function halftone(c: HTMLCanvasElement, o: OptionValues, s: number) {
  const w = c.width, h = c.height;
  const cell = px(o.size ?? 10, s, 2);
  const mode = o.mode ?? 'mono';
  const shape = o.shape ?? 'circle';
  const scale = (o.dot ?? 100) / 100;
  // Sample colours from an area-averaged copy at ~2 samples per cell (cheap and memory friendly).
  const sw = Math.max(1, Math.ceil((w / cell) * 2)), sh = Math.max(1, Math.ceil((h / cell) * 2));
  const small = scaleSmooth(c, sw, sh);
  const sp = getData(small).data;
  const out = createCanvas(w, h);
  const g = out.getContext('2d')!;
  const paper = o.paper ?? '#ffffff';
  g.fillStyle = paper;
  g.fillRect(0, 0, w, h);
  const kx = sw / w, ky = sh / h;
  const sampleAt = (x: number, y: number) => {
    const xi = Math.min(sw - 1, Math.max(0, Math.floor(x * kx)));
    const yi = Math.min(sh - 1, Math.max(0, Math.floor(y * ky)));
    return (yi * sw + xi) * 4;
  };
  const diag = Math.hypot(w, h);
  const cx = w / 2, cy = h / 2;
  const layer = (angleDeg: number, valueOf: (i: number) => number, color: string, comp: GlobalCompositeOperation) => {
    const a = (angleDeg * Math.PI) / 180;
    const cos = Math.cos(a), sin = Math.sin(a);
    const n = Math.ceil(diag / 2 / cell) + 1;
    g.globalCompositeOperation = comp;
    g.fillStyle = color;
    g.beginPath();
    for (let v = -n; v <= n; v++) {
      for (let u = -n; u <= n; u++) {
        const ux = u * cell, vy = v * cell;
        const x = cx + ux * cos - vy * sin;
        const y = cy + ux * sin + vy * cos;
        if (x < -cell || y < -cell || x > w + cell || y > h + cell) continue;
        const i = sampleAt(x, y);
        if (sp[i + 3] < 8) continue;
        const val = valueOf(i); // 0..1 ink coverage
        if (val <= 0.01) continue;
        if (shape === 'square' || shape === 'diamond') {
          const side = cell * Math.sqrt(val) * scale;
          const hs = side / 2;
          const rot = shape === 'diamond' ? a + Math.PI / 4 : a;
          const rc = Math.cos(rot), rs = Math.sin(rot);
          g.moveTo(x + (-hs * rc - -hs * rs), y + (-hs * rs + -hs * rc));
          g.lineTo(x + (hs * rc - -hs * rs), y + (hs * rs + -hs * rc));
          g.lineTo(x + (hs * rc - hs * rs), y + (hs * rs + hs * rc));
          g.lineTo(x + (-hs * rc - hs * rs), y + (-hs * rs + hs * rc));
          g.closePath();
        } else if (shape === 'line') {
          const th = cell * val * scale;
          const hl = cell / 2 + 0.5;
          // segment along u axis, thickness th
          const nx = -sin * th / 2, ny = cos * th / 2;
          const ex = cos * hl, ey = sin * hl;
          g.moveTo(x - ex + nx, y - ey + ny);
          g.lineTo(x + ex + nx, y + ey + ny);
          g.lineTo(x + ex - nx, y + ey - ny);
          g.lineTo(x - ex - nx, y - ey - ny);
          g.closePath();
        } else {
          // area-true dot size: ink coverage of the cell = val (dots merge above ~78%)
          const v2 = Math.min(1, val);
          const r0 = v2 <= 0.785 ? cell * Math.sqrt(v2 / Math.PI) : cell / 2 + ((v2 - 0.785) / 0.215) * cell * 0.2071;
          const r = r0 * scale;
          g.moveTo(x + r, y);
          g.arc(x, y, r, 0, Math.PI * 2);
        }
      }
    }
    g.fill();
  };
  const angle = o.angle ?? 45;
  if (mode === 'cmyk') {
    const cmyk = (i: number) => {
      const r = sp[i] / 255, gg = sp[i + 1] / 255, b = sp[i + 2] / 255;
      const k = 1 - Math.max(r, gg, b);
      const den = 1 - k || 1;
      return [(1 - r - k) / den, (1 - gg - k) / den, (1 - b - k) / den, k];
    };
    layer(angle - 30, (i) => cmyk(i)[1], '#ec008c', 'multiply');
    layer(angle + 30, (i) => cmyk(i)[0], '#00aeef', 'multiply');
    layer(angle - 45, (i) => cmyk(i)[2], '#ffef00', 'multiply');
    layer(angle, (i) => cmyk(i)[3] * 0.9, '#1d1d1f', 'multiply');
  } else if (mode === 'color') {
    // coloured dots: draw each dot with the sampled colour (slower path)
    const a = (angle * Math.PI) / 180;
    const cos = Math.cos(a), sin = Math.sin(a);
    const n = Math.ceil(diag / 2 / cell) + 1;
    for (let v = -n; v <= n; v++) {
      for (let u = -n; u <= n; u++) {
        const x = cx + u * cell * cos - v * cell * sin;
        const y = cy + u * cell * sin + v * cell * cos;
        if (x < -cell || y < -cell || x > w + cell || y > h + cell) continue;
        const i = sampleAt(x, y);
        if (sp[i + 3] < 8) continue;
        const lum = luma(sp[i], sp[i + 1], sp[i + 2]) / 255;
        const val = 1 - lum * 0.75;
        const r = (cell / 2) * Math.sqrt(val) * 1.3 * scale;
        g.fillStyle = `rgb(${sp[i]},${sp[i + 1]},${sp[i + 2]})`;
        g.beginPath();
        if (shape === 'square' || shape === 'diamond') g.rect(x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8);
        else g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      }
    }
  } else {
    const ink = o.ink ?? '#111111';
    const contrast = 1 + (o.contrast ?? 0) / 50;
    layer(angle, (i) => Math.min(1, Math.max(0, ((1 - luma(sp[i], sp[i + 1], sp[i + 2]) / 255) - 0.5) * contrast + 0.5)), ink, 'source-over');
  }
  g.globalCompositeOperation = 'source-over';
  // keep original transparency
  const srcData = getData(c).data;
  let hasAlpha = false;
  for (let i = 3; i < srcData.length; i += 4 * 97) if (srcData[i] < 250) {
    hasAlpha = true;
    break;
  }
  if (hasAlpha) {
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(c, 0, 0);
    g.globalCompositeOperation = 'source-over';
  }
  return out;
}

export const PIXEL_PALETTES: Record<string, { label: string; colors: string[] }> = {
  gameboy: { label: 'Game Boy (4 greens)', colors: ['#0f380f', '#306230', '#8bac0f', '#9bbc0f'] },
  pico8: {
    label: 'PICO-8 (16)',
    colors: ['#000000', '#1d2b53', '#7e2553', '#008751', '#ab5236', '#5f574f', '#c2c3c7', '#fff1e8', '#ff004d', '#ffa300', '#ffec27', '#00e436', '#29adff', '#83769c', '#ff77a8', '#ffccaa'],
  },
  sweetie: {
    label: 'Sweetie 16',
    colors: ['#1a1c2c', '#5d275d', '#b13e53', '#ef7d57', '#ffcd75', '#a7f070', '#38b764', '#257179', '#29366f', '#3b5dc9', '#41a6f6', '#73eff7', '#f4f4f4', '#94b0c2', '#566c86', '#333c57'],
  },
  c64: {
    label: 'Commodore 64 (16)',
    colors: ['#000000', '#ffffff', '#880000', '#aaffee', '#cc44cc', '#00cc55', '#0000aa', '#eeee77', '#dd8855', '#664400', '#ff7777', '#333333', '#777777', '#aaff66', '#0088ff', '#bbbbbb'],
  },
  cga: { label: 'CGA (4)', colors: ['#000000', '#55ffff', '#ff55ff', '#ffffff'] },
  gray4: { label: 'Grayscale (4)', colors: ['#000000', '#555555', '#aaaaaa', '#ffffff'] },
  bw: { label: 'Black & white', colors: ['#000000', '#ffffff'] },
  sepia: { label: 'Sepia (5)', colors: ['#2b1d0e', '#5e4024', '#9a7049', '#d2ae7f', '#f6e7c8'] },
};

function pixelate(c: HTMLCanvasElement, o: OptionValues, s: number) {
  const w = c.width, h = c.height;
  const block = Math.max(1, px(o.block ?? 8, s, 1));
  const sw = Math.max(1, Math.round(w / block)), sh = Math.max(1, Math.round(h / block));
  const small = scaleSmooth(c, sw, sh);
  const pal = o.palette ?? 'original';
  if (pal !== 'original') {
    const d = getData(small);
    let colors: RGB[];
    if (pal === 'auto') colors = kmeansPalette(d, Math.max(2, Math.round(o.colors ?? 16)), { seed: 3 });
    else colors = (PIXEL_PALETTES[pal]?.colors ?? ['#000', '#fff']).map(hexToRgb);
    applyPalette(d, colors, o.dither ?? 'none', 0.8);
    putData(small, d);
  }
  if (o.grid) {
    const out = scaleNearest(small, w, h);
    const g = out.getContext('2d')!;
    g.strokeStyle = 'rgba(0,0,0,0.18)';
    g.lineWidth = Math.max(1, block / 16);
    g.beginPath();
    for (let x = 0; x <= sw; x++) {
      const xx = Math.round((x * w) / sw) + 0.5;
      g.moveTo(xx, 0);
      g.lineTo(xx, h);
    }
    for (let y = 0; y <= sh; y++) {
      const yy = Math.round((y * h) / sh) + 0.5;
      g.moveTo(0, yy);
      g.lineTo(w, yy);
    }
    g.stroke();
    return out;
  }
  return scaleNearest(small, w, h);
}

function glitch(c: HTMLCanvasElement, o: OptionValues, s: number) {
  const w = c.width, h = c.height;
  const r = rng((o.seed ?? 4) * 977 + 13);
  const amount = (o.amount ?? 50) / 100;
  const shift = px(o.shift ?? 12, s, 0);
  const src = getData(c);
  const sp = src.data;
  const out = new ImageData(w, h);
  const op = out.data;
  // Slice offsets
  const rowOff = new Int32Array(h);
  const slices = Math.round(4 + amount * 26);
  for (let k = 0; k < slices; k++) {
    if (r() > amount + 0.15) continue;
    const y0 = Math.floor(r() * h);
    const hh = Math.max(1, Math.floor(r() * h * 0.08 * (0.3 + amount)));
    const off = Math.round((r() - 0.5) * w * 0.15 * amount * 2);
    for (let y = y0; y < Math.min(h, y0 + hh); y++) rowOff[y] = off;
  }
  const rs = Math.round(shift), bs = -Math.round(shift);
  for (let y = 0; y < h; y++) {
    const off = rowOff[y];
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const xr = Math.min(w - 1, Math.max(0, x - off - rs));
      const xg = Math.min(w - 1, Math.max(0, x - off));
      const xb = Math.min(w - 1, Math.max(0, x - off - bs));
      op[i] = sp[(y * w + xr) * 4];
      op[i + 1] = sp[(y * w + xg) * 4 + 1];
      op[i + 2] = sp[(y * w + xb) * 4 + 2];
      op[i + 3] = sp[(y * w + xg) * 4 + 3];
    }
  }
  // Colour blocks
  const blocks = Math.round(amount * 10);
  for (let k = 0; k < blocks; k++) {
    const bw = Math.floor(r() * w * 0.3) + 4, bh = Math.floor(r() * h * 0.04) + 2;
    const bx = Math.floor(r() * (w - bw)), by = Math.floor(r() * (h - bh));
    const ch = Math.floor(r() * 3);
    for (let y = by; y < by + bh; y++)
      for (let x = bx; x < bx + bw; x++) {
        const i = (y * w + x) * 4;
        op[i + ch] = 255 - op[i + ch];
      }
  }
  if (o.scanlines !== false) {
    const step = Math.max(2, Math.round(3 * s));
    for (let y = 0; y < h; y += step)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        op[i] *= 0.78;
        op[i + 1] *= 0.78;
        op[i + 2] *= 0.78;
      }
  }
  return putData(c, out);
}

/** Box mean over the window [x, x+n-1] x [y, y+n-1] (clamped), for Kuwahara. */
function boxMeanAnchored(src: Float32Array, w: number, h: number, n: number): Float32Array {
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let acc = 0;
    for (let k = 0; k < n; k++) acc += src[row + Math.min(w - 1, k)];
    for (let x = 0; x < w; x++) {
      tmp[row + x] = acc / n;
      acc += src[row + Math.min(w - 1, x + n)] - src[row + Math.min(w - 1, x)];
    }
  }
  for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let k = 0; k < n; k++) acc += tmp[Math.min(h - 1, k) * w + x];
    for (let y = 0; y < h; y++) {
      out[y * w + x] = acc / n;
      acc += tmp[Math.min(h - 1, y + n) * w + x] - tmp[Math.min(h - 1, y) * w + x];
    }
  }
  return out;
}

/** Kuwahara filter (oil-paint look), processed in horizontal bands to limit memory. */
export function kuwahara(d: ImageData, radius: number): ImageData {
  const r = Math.max(1, Math.round(radius));
  const n = r + 1;
  const { width: w, height: H } = d;
  const out = new ImageData(w, H);
  const band = 192;
  for (let y0 = 0; y0 < H; y0 += band) {
    const top = Math.max(0, y0 - r);
    const bot = Math.min(H, y0 + band + r);
    const h = bot - top;
    const N = w * h;
    const R = new Float32Array(N), G = new Float32Array(N), B = new Float32Array(N), L = new Float32Array(N), L2 = new Float32Array(N);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = ((top + y) * w + x) * 4, j = y * w + x;
        R[j] = d.data[i];
        G[j] = d.data[i + 1];
        B[j] = d.data[i + 2];
        const l = luma(R[j], G[j], B[j]);
        L[j] = l;
        L2[j] = l * l;
      }
    const mR = boxMeanAnchored(R, w, h, n), mG = boxMeanAnchored(G, w, h, n), mB = boxMeanAnchored(B, w, h, n);
    const mL = boxMeanAnchored(L, w, h, n), mL2 = boxMeanAnchored(L2, w, h, n);
    const yEnd = Math.min(H, y0 + band);
    for (let yy = y0; yy < yEnd; yy++) {
      const y = yy - top;
      for (let x = 0; x < w; x++) {
        const xs = [Math.max(0, x - r), x, Math.max(0, x - r), x];
        const ys = [Math.max(0, y - r), Math.max(0, y - r), y, y];
        let best = 0, bv = Infinity;
        for (let q = 0; q < 4; q++) {
          const j = ys[q] * w + xs[q];
          const v = mL2[j] - mL[j] * mL[j];
          if (v < bv) {
            bv = v;
            best = j;
          }
        }
        const oi = (yy * w + x) * 4;
        out.data[oi] = mR[best];
        out.data[oi + 1] = mG[best];
        out.data[oi + 2] = mB[best];
        out.data[oi + 3] = d.data[oi + 3];
      }
    }
  }
  return out;
}

function oilPaint(c: HTMLCanvasElement, o: OptionValues, s: number) {
  let d = kuwahara(getData(c), px(o.radius ?? 5, s, 1));
  if ((o.saturation ?? 110) !== 100) {
    const k = (o.saturation ?? 110) / 100;
    const p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const y = luma(p[i], p[i + 1], p[i + 2]);
      p[i] = y + (p[i] - y) * k;
      p[i + 1] = y + (p[i + 1] - y) * k;
      p[i + 2] = y + (p[i + 2] - y) * k;
    }
  }
  if (o.texture !== false) {
    // subtle canvas texture via emboss of the result
    const w = d.width, h = d.height;
    const g = grayChannel(d);
    const p = d.data;
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const j = y * w + x;
        const v = (g[j - w - 1] - g[j + w + 1]) * 0.18;
        const i = j * 4;
        p[i] += v;
        p[i + 1] += v;
        p[i + 2] += v;
      }
  }
  return putData(c, d);
}

function cartoon(c: HTMLCanvasElement, o: OptionValues, s: number) {
  const w = c.width, h = c.height;
  const orig = getData(c);
  const g = grayChannel(orig);
  blurChannel(g, w, h, px(1.2, s, 0.5));
  const { mag } = sobel(g, w, h);
  const d = kuwahara(orig, px(o.smooth ?? 4, s, 1));
  const levels = Math.max(2, o.levels ?? 6);
  const step = 255 / (levels - 1);
  const p = d.data;
  const thr = (100 - (o.edges ?? 60)) * 3 + 40;
  const thick = px(o.thickness ?? 1, s, 0.5);
  let edgeMask = new Float32Array(w * h);
  for (let i = 0; i < mag.length; i++) edgeMask[i] = mag[i] > thr ? 1 : 0;
  if (thick > 1.2) {
    blurChannel(edgeMask, w, h, thick / 2);
    for (let i = 0; i < edgeMask.length; i++) edgeMask[i] = edgeMask[i] > 0.25 ? 1 : edgeMask[i] * 3;
  }
  for (let i = 0, j = 0; j < edgeMask.length; i += 4, j++) {
    // posterize in HSL lightness-ish way: quantize each channel but keep saturation punchy
    let r = Math.round(p[i] / step) * step, gg = Math.round(p[i + 1] / step) * step, b = Math.round(p[i + 2] / step) * step;
    const y = luma(r, gg, b);
    r = y + (r - y) * 1.25;
    gg = y + (gg - y) * 1.25;
    b = y + (b - y) * 1.25;
    const e = 1 - Math.min(1, edgeMask[j]);
    p[i] = r * e;
    p[i + 1] = gg * e;
    p[i + 2] = b * e;
  }
  return putData(c, d);
}

function rgbSplit(c: HTMLCanvasElement, o: OptionValues, s: number) {
  const w = c.width, h = c.height;
  const src = getData(c);
  const sp = src.data;
  const out = new ImageData(w, h);
  const op = out.data;
  const amt = px(o.offset ?? 8, s, 0);
  const radial = (o.mode ?? 'radial') === 'radial';
  const a = ((o.angle ?? 0) * Math.PI) / 180;
  const ox = Math.cos(a) * amt, oy = Math.sin(a) * amt;
  const cx = w / 2, cy = h / 2;
  const maxR = Math.hypot(cx, cy);
  const samp = (x: number, y: number, ch: number) => {
    const xi = Math.min(w - 1, Math.max(0, Math.round(x)));
    const yi = Math.min(h - 1, Math.max(0, Math.round(y)));
    return sp[(yi * w + xi) * 4 + ch];
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      let dx = ox, dy = oy;
      if (radial) {
        const rx = x - cx, ry = y - cy;
        const k = amt / maxR;
        dx = rx * k;
        dy = ry * k;
      }
      op[i] = samp(x - dx, y - dy, 0);
      op[i + 1] = sp[i + 1];
      op[i + 2] = samp(x + dx, y + dy, 2);
      op[i + 3] = sp[i + 3];
    }
  return putData(c, out);
}

function crt(c: HTMLCanvasElement, o: OptionValues, s: number) {
  const w = c.width, h = c.height;
  const glow = blurImageData(getData(c), px(3, s, 1));
  const d = getData(c);
  const p = d.data, q = glow.data;
  const pitch = Math.max(2, Math.round(px(o.lines ?? 4, s, 2)));
  const dark = (o.darkness ?? 45) / 100;
  const mask = o.mask !== false;
  for (let y = 0; y < h; y++) {
    const line = (y % pitch) / pitch;
    const sl = 1 - dark * (0.5 - 0.5 * Math.cos(line * Math.PI * 2)) * 1.0;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      let r = p[i] * 0.85 + q[i] * 0.35, g = p[i + 1] * 0.85 + q[i + 1] * 0.35, b = p[i + 2] * 0.85 + q[i + 2] * 0.35;
      if (mask) {
        const m = Math.floor(x / Math.max(1, pitch / 3)) % 3;
        r *= m === 0 ? 1.08 : 0.9;
        g *= m === 1 ? 1.08 : 0.9;
        b *= m === 2 ? 1.08 : 0.9;
      }
      const vx = x / w - 0.5, vy = y / h - 0.5;
      const vig = 1 - (vx * vx + vy * vy) * 0.9;
      p[i] = r * sl * vig;
      p[i + 1] = g * sl * vig;
      p[i + 2] = b * sl * vig;
    }
  }
  return putData(c, d);
}

const GRADIENTS: Record<string, string[]> = {
  thermal: ['#000004', '#2c105c', '#711f81', '#b63679', '#ee605e', '#fdae78', '#fcfdbf'],
  ironbow: ['#00000a', '#20008c', '#8c00a8', '#e3203c', '#ff8c00', '#ffe14d', '#ffffff'],
  night: ['#000000', '#002b0c', '#0a6b1f', '#3fd45a', '#c6ffcf'],
  xray: ['#ffffff', '#b8d4ea', '#3a6e9a', '#0b1a2b', '#000000'],
  rainbow: ['#30123b', '#4662d7', '#36aaf9', '#1ae4b6', '#72fe5e', '#c8ef34', '#faba39', '#f66b19', '#ca2a04', '#7a0403'],
  sunset: ['#0d0887', '#6a00a8', '#b12a90', '#e16462', '#fca636', '#f0f921'],
  ocean: ['#03051a', '#1b2a6b', '#1f6f8b', '#58c4c6', '#e0fbfc'],
};
export function gradientLut(stops: string[]): RGB[] {
  const cols = stops.map(hexToRgb);
  const out: RGB[] = [];
  for (let i = 0; i < 256; i++) {
    const t = (i / 255) * (cols.length - 1);
    const k = Math.min(cols.length - 2, Math.floor(t));
    const f = t - k;
    const a = cols[k], b = cols[k + 1];
    out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]);
  }
  return out;
}
function gradientMap(c: HTMLCanvasElement, o: OptionValues) {
  const lut = gradientLut(GRADIENTS[o.palette ?? 'thermal'] ?? GRADIENTS.thermal);
  const d = getData(c);
  const p = d.data;
  const k = 1 + (o.contrast ?? 0) / 50;
  for (let i = 0; i < p.length; i += 4) {
    let y = luma(p[i], p[i + 1], p[i + 2]);
    y = clamp8((y - 128) * k + 128);
    const q = lut[Math.round(y)];
    p[i] = q[0];
    p[i + 1] = q[1];
    p[i + 2] = q[2];
  }
  return putData(c, d);
}

const POP_PALETTES: string[][] = [
  ['#1b1464', '#ff1493', '#ffe600'],
  ['#0b3d91', '#00c2ff', '#ff7a00'],
  ['#2b0a3d', '#39ff14', '#ff4fd8'],
  ['#7a0019', '#ff6b00', '#fff4a3'],
];
function popArt(c: HTMLCanvasElement, o: OptionValues, s: number) {
  const w = c.width, h = c.height;
  const hw = Math.max(1, Math.floor(w / 2)), hh = Math.max(1, Math.floor(h / 2));
  const small = scaleSmooth(c, hw, hh);
  const base = blurImageData(getData(small), px(1, s, 0.5));
  const g = grayChannel(base);
  // auto levels
  const sorted = Float32Array.from(g).sort();
  const lo = sorted[Math.floor(sorted.length * 0.05)], hi = sorted[Math.floor(sorted.length * 0.95)];
  const out = createCanvas(w, h);
  const og = out.getContext('2d')!;
  const levels = o.levels === 2 ? 2 : 3;
  for (let q = 0; q < 4; q++) {
    const pal = POP_PALETTES[(q + (o.shift ?? 0)) % 4].map(hexToRgb);
    const d = new ImageData(hw, hh);
    for (let j = 0, i = 0; j < g.length; j++, i += 4) {
      const t = Math.min(0.999, Math.max(0, (g[j] - lo) / Math.max(1, hi - lo)));
      const k = levels === 2 ? (t < 0.5 ? 0 : 2) : Math.floor(t * 3);
      const col = pal[k];
      d.data[i] = col[0];
      d.data[i + 1] = col[1];
      d.data[i + 2] = col[2];
      d.data[i + 3] = 255;
    }
    const tile = canvasFrom(d);
    og.drawImage(tile, (q % 2) * (w - hw), Math.floor(q / 2) * (h - hh), hw, hh);
  }
  return out;
}

function wave(c: HTMLCanvasElement, o: OptionValues, s: number) {
  const w = c.width, h = c.height;
  const amp = px(o.amplitude ?? 10, s, 0);
  const len = px(o.wavelength ?? 80, s, 4);
  const dir = o.direction ?? 'horizontal';
  const src = getData(c);
  const sp = src.data;
  const out = new ImageData(w, h);
  const op = out.data;
  const cx = w / 2, cy = h / 2;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let sx = x, sy = y;
      if (dir === 'horizontal') sx = x + amp * Math.sin((2 * Math.PI * y) / len);
      else if (dir === 'vertical') sy = y + amp * Math.sin((2 * Math.PI * x) / len);
      else {
        const dx = x - cx, dy = y - cy;
        const r = Math.hypot(dx, dy) || 1;
        const off = amp * Math.sin((2 * Math.PI * r) / len);
        sx = x + (dx / r) * off;
        sy = y + (dy / r) * off;
      }
      // bilinear
      sx = Math.min(w - 1, Math.max(0, sx));
      sy = Math.min(h - 1, Math.max(0, sy));
      const x0 = Math.floor(sx), y0 = Math.floor(sy);
      const x1 = Math.min(w - 1, x0 + 1), y1 = Math.min(h - 1, y0 + 1);
      const fx = sx - x0, fy = sy - y0;
      const i = (y * w + x) * 4;
      for (let k = 0; k < 4; k++) {
        const a = sp[(y0 * w + x0) * 4 + k] * (1 - fx) + sp[(y0 * w + x1) * 4 + k] * fx;
        const b = sp[(y1 * w + x0) * 4 + k] * (1 - fx) + sp[(y1 * w + x1) * 4 + k] * fx;
        op[i + k] = a * (1 - fy) + b * fy;
      }
    }
  return putData(c, out);
}

function neon(c: HTMLCanvasElement, o: OptionValues, s: number) {
  const w = c.width, h = c.height;
  const d = getData(c);
  const g = grayChannel(d);
  blurChannel(g, w, h, px(1.5, s, 0.5));
  const { mag, gx, gy } = sobel(g, w, h);
  const out = new ImageData(w, h);
  const op = out.data;
  const gain = (o.strength ?? 100) / 100;
  const fixed = o.colors === 'fixed' ? hexToRgb(o.color ?? '#ff2bd6') : null;
  const src = d.data;
  for (let j = 0, i = 0; j < mag.length; j++, i += 4) {
    const v = Math.min(1, Math.max(0, (mag[j] / 4 - 6) / 70) * gain);
    let col: RGB;
    if (fixed) col = fixed;
    else if (o.colors === 'original') {
      const [hh, , ] = rgbToHsl(src[i], src[i + 1], src[i + 2]);
      col = hslToRgb(hh, 1, 0.6);
    } else {
      const ang = (Math.atan2(gy[j], gx[j]) * 180) / Math.PI;
      col = hslToRgb(ang * 2, 1, 0.6);
    }
    op[i] = col[0] * v;
    op[i + 1] = col[1] * v;
    op[i + 2] = col[2] * v;
    op[i + 3] = 255;
  }
  const glow = blurImageData(new ImageData(new Uint8ClampedArray(op), w, h), px(o.glow ?? 6, s, 1));
  const gp = glow.data;
  for (let i = 0; i < op.length; i += 4) {
    op[i] = Math.min(255, op[i] + gp[i] * 2.2);
    op[i + 1] = Math.min(255, op[i + 1] + gp[i + 1] * 2.2);
    op[i + 2] = Math.min(255, op[i + 2] + gp[i + 2] * 2.2);
    op[i + 3] = src[i + 3];
  }
  return putData(c, out);
}

function crosshatch(c: HTMLCanvasElement, o: OptionValues, s: number) {
  const w = c.width, h = c.height;
  const d = getData(c);
  const g = grayChannel(d);
  blurChannel(g, w, h, px(1.5, s, 0.5));
  const sp = px(o.spacing ?? 6, s, 2);
  const ink = hexToRgb(o.ink ?? '#1b1b2f');
  const paper = hexToRgb(o.paper ?? '#fbf8f0');
  const p = d.data;
  const lw = Math.max(0.6, sp * 0.18);
  const line = (v: number) => {
    const m = ((v % sp) + sp) % sp;
    const dd = Math.min(m, sp - m);
    return dd < lw ? 1 - dd / lw : 0;
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const j = y * w + x;
      const t = g[j] / 255;
      let ink1 = 0;
      if (t < 0.78) ink1 = Math.max(ink1, line(x + y));
      if (t < 0.52) ink1 = Math.max(ink1, line(x - y));
      if (t < 0.32) ink1 = Math.max(ink1, line(x));
      if (t < 0.16) ink1 = Math.max(ink1, line(y + sp / 2));
      const i = j * 4;
      p[i] = paper[0] + (ink[0] - paper[0]) * ink1;
      p[i + 1] = paper[1] + (ink[1] - paper[1]) * ink1;
      p[i + 2] = paper[2] + (ink[2] - paper[2]) * ink1;
    }
  return putData(c, d);
}

// ---------------------------------------------------------------------------
// Option specs (shared between the single tools and the gallery)
// ---------------------------------------------------------------------------
const amountOpt = (def = 100): OptionSpec => ({ key: 'amount', label: 'Intensity', type: 'range', min: 0, max: 100, default: def, unit: '%' });
const ditherOpts = [
  { value: 'none', label: 'None' },
  { value: 'floyd', label: 'Floyd–Steinberg' },
  { value: 'atkinson', label: 'Atkinson (retro Mac)' },
  { value: 'ordered', label: 'Ordered (Bayer)' },
];

export const EFFECTS: EffectDef[] = [
  {
    id: 'grayscale',
    name: 'Grayscale',
    options: [
      amountOpt(),
      { key: 'method', label: 'Method', type: 'select', default: 'luminance', options: [
        { value: 'luminance', label: 'Luminance (natural)' },
        { value: 'average', label: 'Average of RGB' },
        { value: 'lightness', label: 'Lightness' },
        { value: 'red', label: 'Red channel (high contrast skies)' },
        { value: 'green', label: 'Green channel' },
        { value: 'blue', label: 'Blue channel' },
      ] },
    ],
    apply: (c, o) => grayscale(c, o),
  },
  {
    id: 'sepia',
    name: 'Sepia',
    options: [amountOpt(), { key: 'warmth', label: 'Tone warmth', type: 'range', min: 0, max: 100, default: 50 }],
    apply: (c, o) => sepia(c, o),
  },
  {
    id: 'invert',
    name: 'Invert',
    options: [
      amountOpt(),
      { key: 'mode', label: 'Invert', type: 'select', default: 'colors', options: [
        { value: 'colors', label: 'All colours (negative)' },
        { value: 'brightness', label: 'Brightness only (keep hues)' },
        { value: 'red', label: 'Red channel only' },
        { value: 'green', label: 'Green channel only' },
        { value: 'blue', label: 'Blue channel only' },
      ] },
    ],
    apply: (c, o) => invert(c, o),
  },
  {
    id: 'duotone',
    name: 'Duotone',
    options: [
      { key: 'preset', label: 'Colours', type: 'select', default: 'violet-lemon', options: [...DUOTONE_PRESETS.map((p) => ({ value: p.value, label: p.label })), { value: 'custom', label: 'Custom colours…' }] },
      { key: 'dark', label: 'Shadows colour', type: 'color', default: '#2d0a6b', showIf: (v) => v.preset === 'custom' },
      { key: 'light', label: 'Highlights colour', type: 'color', default: '#ffe84d', showIf: (v) => v.preset === 'custom' },
      { key: 'contrast', label: 'Contrast', type: 'range', min: -50, max: 100, default: 10 },
      amountOpt(),
    ],
    apply: (c, o) => duotone(c, o),
  },
  {
    id: 'posterize',
    name: 'Posterize',
    options: [
      { key: 'levels', label: 'Levels per channel', type: 'range', min: 2, max: 16, default: 4 },
      { key: 'dither', label: 'Dithering', type: 'select', default: 'none', options: ditherOpts },
      { key: 'gray', label: 'Grayscale', type: 'checkbox', default: false },
    ],
    apply: (c, o) => posterize(c, o),
  },
  {
    id: 'threshold',
    name: 'Threshold',
    options: [
      { key: 'auto', label: 'Automatic level (Otsu)', type: 'checkbox', default: false },
      { key: 'level', label: 'Threshold', type: 'range', min: 0, max: 255, default: 128, showIf: (v) => !v.auto },
      { key: 'dither', label: 'Dithering', type: 'select', default: 'none', options: ditherOpts },
      { key: 'dark', label: 'Dark colour', type: 'color', default: '#000000' },
      { key: 'light', label: 'Light colour', type: 'color', default: '#ffffff' },
    ],
    apply: (c, o) => threshold(c, o),
  },
  {
    id: 'dither',
    name: '1-bit Dither',
    options: [
      { key: 'level', label: 'Brightness threshold', type: 'range', min: 40, max: 215, default: 128 },
      { key: 'dither', label: 'Algorithm', type: 'select', default: 'atkinson', options: ditherOpts.slice(1) },
      { key: 'dark', label: 'Dark colour', type: 'color', default: '#1b1b2f' },
      { key: 'light', label: 'Light colour', type: 'color', default: '#f4f1e8' },
    ],
    apply: (c, o) => threshold(c, o),
  },
  {
    id: 'emboss',
    name: 'Emboss',
    options: [
      { key: 'strength', label: 'Strength', type: 'range', min: 10, max: 400, default: 120, unit: '%' },
      { key: 'depth', label: 'Depth', type: 'range', min: 1, max: 10, step: 0.5, default: 2, unit: 'px' },
      { key: 'angle', label: 'Light angle', type: 'range', min: 0, max: 360, default: 135, unit: '°' },
      { key: 'mode', label: 'Style', type: 'segmented', default: 'gray', options: [{ value: 'gray', label: 'Gray relief' }, { value: 'color', label: 'Colour' }] },
    ],
    apply: (c, o, s) => emboss(c, o, s),
  },
  {
    id: 'edges',
    name: 'Edge Detection',
    options: [
      { key: 'style', label: 'Style', type: 'select', default: 'white', options: [
        { value: 'white', label: 'White lines on black' },
        { value: 'black', label: 'Black lines on white' },
        { value: 'color', label: 'Coloured edges' },
        { value: 'line', label: 'Glow colour on black' },
        { value: 'overlay', label: 'Outline over photo' },
      ] },
      { key: 'color', label: 'Line colour', type: 'color', default: '#00e5ff', showIf: (v) => v.style === 'line' || v.style === 'overlay' },
      { key: 'strength', label: 'Strength', type: 'range', min: 20, max: 500, default: 150, unit: '%' },
      { key: 'threshold', label: 'Noise threshold', type: 'range', min: 0, max: 150, default: 15 },
      { key: 'smooth', label: 'Pre-smoothing', type: 'range', min: 0, max: 5, step: 0.5, default: 1, unit: 'px' },
      { key: 'thin', label: 'Thin lines (Canny-style)', type: 'checkbox', default: false },
    ],
    apply: (c, o, s) => edges(c, o, s),
  },
  {
    id: 'sketch',
    name: 'Pencil Sketch',
    options: [
      { key: 'style', label: 'Style', type: 'segmented', default: 'pencil', options: [{ value: 'pencil', label: 'Pencil' }, { value: 'charcoal', label: 'Charcoal' }, { value: 'color', label: 'Colour' }] },
      { key: 'lines', label: 'Stroke width', type: 'range', min: 1, max: 30, step: 0.5, default: 8, unit: 'px' },
      { key: 'darkness', label: 'Darkness', type: 'range', min: 1, max: 5, step: 0.1, default: 2.2 },
      { key: 'edges', label: 'Outline emphasis', type: 'range', min: 0, max: 100, default: 35, unit: '%' },
      { key: 'paper', label: 'Paper texture', type: 'checkbox', default: true },
    ],
    apply: (c, o, s) => sketch(c, o, s),
  },
  {
    id: 'halftone',
    name: 'Halftone',
    heavy: true,
    options: [
      { key: 'mode', label: 'Mode', type: 'select', default: 'mono', options: [
        { value: 'mono', label: 'Single ink (newsprint)' },
        { value: 'cmyk', label: 'CMYK colour print' },
        { value: 'color', label: 'Colour dots' },
      ] },
      { key: 'size', label: 'Dot spacing', type: 'range', min: 3, max: 60, default: 10, unit: 'px' },
      { key: 'shape', label: 'Dot shape', type: 'select', default: 'circle', options: [
        { value: 'circle', label: 'Round dots' },
        { value: 'square', label: 'Squares' },
        { value: 'diamond', label: 'Diamonds' },
        { value: 'line', label: 'Lines' },
      ] },
      { key: 'angle', label: 'Screen angle', type: 'range', min: 0, max: 90, default: 45, unit: '°' },
      { key: 'dot', label: 'Dot size', type: 'range', min: 40, max: 150, default: 100, unit: '%' },
      { key: 'contrast', label: 'Contrast', type: 'range', min: -50, max: 100, default: 10, showIf: (v) => v.mode === 'mono' },
      { key: 'ink', label: 'Ink colour', type: 'color', default: '#111111', showIf: (v) => v.mode === 'mono' },
      { key: 'paper', label: 'Paper colour', type: 'color', default: '#ffffff' },
    ],
    apply: (c, o, s) => halftone(c, o, s),
  },
  {
    id: 'pixelate',
    name: 'Pixel Art',
    options: [
      { key: 'block', label: 'Pixel size', type: 'range', min: 2, max: 64, default: 8, unit: 'px' },
      { key: 'palette', label: 'Palette', type: 'select', default: 'auto', options: [
        { value: 'original', label: 'Original colours' },
        { value: 'auto', label: 'Reduce colours (auto palette)' },
        ...Object.entries(PIXEL_PALETTES).map(([value, p]) => ({ value, label: p.label })),
      ] },
      { key: 'colors', label: 'Number of colours', type: 'range', min: 2, max: 64, default: 16, showIf: (v) => v.palette === 'auto' },
      { key: 'dither', label: 'Dithering', type: 'select', default: 'none', options: ditherOpts, showIf: (v) => v.palette !== 'original' },
      { key: 'grid', label: 'Show pixel grid', type: 'checkbox', default: false },
    ],
    apply: (c, o, s) => pixelate(c, o, s),
  },
  {
    id: 'colorize',
    name: 'Colorize',
    options: [
      { key: 'color', label: 'Colour', type: 'color', default: '#e0533d' },
      { key: 'mode', label: 'Mode', type: 'select', default: 'colorize', options: [
        { value: 'colorize', label: 'Colorize (single hue)' },
        { value: 'hue', label: 'Replace hue (keep saturation)' },
        { value: 'tint', label: 'Soft tint' },
      ] },
      { key: 'saturation', label: 'Saturation', type: 'range', min: 0, max: 200, default: 100, unit: '%', showIf: (v) => v.mode === 'colorize' },
      amountOpt(),
    ],
    apply: (c, o) => colorize(c, o),
  },
  {
    id: 'vignette',
    name: 'Vignette',
    options: [
      { key: 'amount', label: 'Darkness', type: 'range', min: 0, max: 100, default: 65, unit: '%' },
      { key: 'size', label: 'Clear centre size', type: 'range', min: 0, max: 100, default: 45, unit: '%' },
      { key: 'feather', label: 'Softness', type: 'range', min: 5, max: 100, default: 60, unit: '%' },
      { key: 'shape', label: 'Shape', type: 'segmented', default: 'ellipse', options: [{ value: 'ellipse', label: 'Fit image' }, { value: 'circle', label: 'Circle' }] },
      { key: 'color', label: 'Colour', type: 'color', default: '#000000' },
    ],
    apply: (c, o) => vignette(c, o),
  },
  {
    id: 'grain',
    name: 'Film Grain',
    options: [
      { key: 'amount', label: 'Amount', type: 'range', min: 0, max: 100, default: 35, unit: '%' },
      { key: 'size', label: 'Grain size', type: 'range', min: 1, max: 5, step: 0.1, default: 1.4, unit: 'px' },
      { key: 'color', label: 'Colour grain', type: 'checkbox', default: false },
      { key: 'seed', label: 'Pattern', type: 'range', min: 1, max: 50, default: 7 },
    ],
    apply: (c, o, s) => filmGrain(c, o, s),
  },
  {
    id: 'blur',
    name: 'Blur',
    options: [
      { key: 'type', label: 'Type', type: 'segmented', default: 'gaussian', options: [{ value: 'gaussian', label: 'Gaussian' }, { value: 'motion', label: 'Motion' }, { value: 'zoom', label: 'Zoom' }] },
      { key: 'radius', label: 'Radius', type: 'range', min: 0, max: 80, step: 0.5, default: 6, unit: 'px', showIf: (v) => v.type === 'gaussian' },
      { key: 'distance', label: 'Distance', type: 'range', min: 2, max: 150, default: 30, unit: 'px', showIf: (v) => v.type === 'motion' },
      { key: 'angle', label: 'Angle', type: 'range', min: 0, max: 180, default: 0, unit: '°', showIf: (v) => v.type === 'motion' },
      { key: 'strength', label: 'Strength', type: 'range', min: 5, max: 100, default: 40, unit: '%', showIf: (v) => v.type === 'zoom' },
    ],
    apply: (c, o, s) => blur(c, o, s),
  },
  {
    id: 'sharpen',
    name: 'Sharpen',
    options: [
      { key: 'amount', label: 'Amount', type: 'range', min: 0, max: 400, default: 120, unit: '%' },
      { key: 'radius', label: 'Radius', type: 'range', min: 0.3, max: 10, step: 0.1, default: 1.5, unit: 'px' },
      { key: 'threshold', label: 'Threshold (protect smooth areas)', type: 'range', min: 0, max: 40, default: 2 },
    ],
    apply: (c, o, s) => sharpen(c, o, s),
  },
  {
    id: 'gamma',
    name: 'Gamma',
    options: [
      { key: 'gamma', label: 'Gamma', type: 'range', min: 0.1, max: 4, step: 0.05, default: 1.4, format: (v) => v.toFixed(2) },
      { key: 'perChannel', label: 'Adjust channels separately', type: 'checkbox', default: false },
      { key: 'r', label: 'Red', type: 'range', min: 0.25, max: 3, step: 0.05, default: 1, format: (v) => '×' + v.toFixed(2), showIf: (v) => v.perChannel },
      { key: 'g', label: 'Green', type: 'range', min: 0.25, max: 3, step: 0.05, default: 1, format: (v) => '×' + v.toFixed(2), showIf: (v) => v.perChannel },
      { key: 'b', label: 'Blue', type: 'range', min: 0.25, max: 3, step: 0.05, default: 1, format: (v) => '×' + v.toFixed(2), showIf: (v) => v.perChannel },
    ],
    apply: (c, o) => gamma(c, o),
  },
  {
    id: 'hue',
    name: 'Hue Shift',
    options: [
      { key: 'hue', label: 'Hue rotation', type: 'range', min: -180, max: 180, default: 90, unit: '°' },
      { key: 'saturation', label: 'Saturation', type: 'range', min: 0, max: 200, default: 100, unit: '%' },
      { key: 'lightness', label: 'Lightness', type: 'range', min: -100, max: 100, default: 0 },
    ],
    apply: (c, o) => hueShift(c, o),
  },
  {
    id: 'solarize',
    name: 'Solarize',
    options: [
      { key: 'threshold', label: 'Threshold', type: 'range', min: 0, max: 255, default: 128 },
      { key: 'mode', label: 'Curve', type: 'select', default: 'classic', options: [
        { value: 'classic', label: 'Classic (invert highlights)' },
        { value: 'reverse', label: 'Reverse (invert shadows)' },
        { value: 'smooth', label: 'Smooth (Sabattier)' },
      ] },
      { key: 'normalize', label: 'Stretch to full brightness', type: 'checkbox', default: true },
    ],
    apply: (c, o) => solarize(c, o),
  },
  {
    id: 'glitch',
    name: 'Glitch',
    options: [
      { key: 'amount', label: 'Glitchiness', type: 'range', min: 0, max: 100, default: 50, unit: '%' },
      { key: 'shift', label: 'RGB shift', type: 'range', min: 0, max: 60, default: 12, unit: 'px' },
      { key: 'scanlines', label: 'Scanlines', type: 'checkbox', default: true },
      { key: 'seed', label: 'Variation', type: 'range', min: 1, max: 50, default: 4 },
    ],
    apply: (c, o, s) => glitch(c, o, s),
  },
  {
    id: 'oil',
    name: 'Oil Painting',
    heavy: true,
    options: [
      { key: 'radius', label: 'Brush size', type: 'range', min: 1, max: 20, default: 5, unit: 'px' },
      { key: 'saturation', label: 'Saturation', type: 'range', min: 50, max: 200, default: 115, unit: '%' },
      { key: 'texture', label: 'Canvas texture', type: 'checkbox', default: true },
    ],
    apply: (c, o, s) => oilPaint(c, o, s),
  },
  {
    id: 'cartoon',
    name: 'Cartoon',
    heavy: true,
    options: [
      { key: 'smooth', label: 'Smoothing', type: 'range', min: 1, max: 12, default: 4, unit: 'px' },
      { key: 'levels', label: 'Colour levels', type: 'range', min: 2, max: 12, default: 6 },
      { key: 'edges', label: 'Outline amount', type: 'range', min: 0, max: 100, default: 60, unit: '%' },
      { key: 'thickness', label: 'Outline thickness', type: 'range', min: 1, max: 6, step: 0.5, default: 1.5, unit: 'px' },
    ],
    apply: (c, o, s) => cartoon(c, o, s),
  },
  {
    id: 'rgbsplit',
    name: 'Chromatic Aberration',
    options: [
      { key: 'offset', label: 'Offset', type: 'range', min: 0, max: 60, default: 10, unit: 'px' },
      { key: 'mode', label: 'Direction', type: 'segmented', default: 'radial', options: [{ value: 'radial', label: 'Lens (radial)' }, { value: 'linear', label: 'Straight' }] },
      { key: 'angle', label: 'Angle', type: 'range', min: 0, max: 360, default: 0, unit: '°', showIf: (v) => v.mode === 'linear' },
    ],
    apply: (c, o, s) => rgbSplit(c, o, s),
  },
  {
    id: 'crt',
    name: 'Retro CRT',
    options: [
      { key: 'lines', label: 'Line spacing', type: 'range', min: 2, max: 12, default: 4, unit: 'px' },
      { key: 'darkness', label: 'Scanline darkness', type: 'range', min: 0, max: 100, default: 45, unit: '%' },
      { key: 'mask', label: 'RGB phosphor mask', type: 'checkbox', default: true },
    ],
    apply: (c, o, s) => crt(c, o, s),
  },
  {
    id: 'thermal',
    name: 'Thermal / Gradient Map',
    options: [
      { key: 'palette', label: 'Palette', type: 'select', default: 'thermal', options: [
        { value: 'thermal', label: 'Thermal camera' },
        { value: 'ironbow', label: 'Ironbow' },
        { value: 'night', label: 'Night vision' },
        { value: 'xray', label: 'X-ray' },
        { value: 'rainbow', label: 'Rainbow' },
        { value: 'sunset', label: 'Sunset' },
        { value: 'ocean', label: 'Ocean' },
      ] },
      { key: 'contrast', label: 'Contrast', type: 'range', min: -50, max: 100, default: 10 },
    ],
    apply: (c, o) => gradientMap(c, o),
  },
  {
    id: 'popart',
    name: 'Pop Art (4-up)',
    options: [
      { key: 'levels', label: 'Tones', type: 'segmented', default: '3', options: [{ value: '3', label: '3 tones' }, { value: '2', label: '2 tones' }] },
      { key: 'shift', label: 'Colour order', type: 'range', min: 0, max: 3, default: 0 },
    ],
    apply: (c, o, s) => popArt(c, { ...o, levels: Number(o.levels ?? 3) }, s),
  },
  {
    id: 'wave',
    name: 'Wave Distortion',
    options: [
      { key: 'direction', label: 'Direction', type: 'segmented', default: 'horizontal', options: [{ value: 'horizontal', label: 'Horizontal' }, { value: 'vertical', label: 'Vertical' }, { value: 'ripple', label: 'Ripple' }] },
      { key: 'amplitude', label: 'Amplitude', type: 'range', min: 0, max: 80, default: 10, unit: 'px' },
      { key: 'wavelength', label: 'Wavelength', type: 'range', min: 8, max: 400, default: 80, unit: 'px' },
    ],
    apply: (c, o, s) => wave(c, o, s),
  },
  {
    id: 'neon',
    name: 'Neon Glow',
    options: [
      { key: 'colors', label: 'Colours', type: 'select', default: 'rainbow', options: [
        { value: 'rainbow', label: 'Rainbow (by direction)' },
        { value: 'original', label: 'From photo' },
        { value: 'fixed', label: 'Single colour' },
      ] },
      { key: 'color', label: 'Glow colour', type: 'color', default: '#ff2bd6', showIf: (v) => v.colors === 'fixed' },
      { key: 'strength', label: 'Line strength', type: 'range', min: 20, max: 400, default: 130, unit: '%' },
      { key: 'glow', label: 'Glow size', type: 'range', min: 1, max: 30, default: 6, unit: 'px' },
    ],
    apply: (c, o, s) => neon(c, o, s),
  },
  {
    id: 'crosshatch',
    name: 'Crosshatch Ink',
    options: [
      { key: 'spacing', label: 'Line spacing', type: 'range', min: 3, max: 20, default: 6, unit: 'px' },
      { key: 'ink', label: 'Ink colour', type: 'color', default: '#1b1b2f' },
      { key: 'paper', label: 'Paper colour', type: 'color', default: '#fbf8f0' },
    ],
    apply: (c, o, s) => crosshatch(c, o, s),
  },
];

export const EFFECT_MAP: Record<string, EffectDef> = Object.fromEntries(EFFECTS.map((e) => [e.id, e]));

/** Run an effect on a copy of the canvas (never mutates the input). */
export function runEffect(id: string, src: HTMLCanvasElement, o: OptionValues, s = 1): HTMLCanvasElement {
  const e = EFFECT_MAP[id];
  if (!e) return src;
  return e.apply(cloneCanvas(src), o, s);
}
