/**
 * Color math shared by the design tools: parsing, conversions between sRGB, HSL, HSV, HWB, CMYK,
 * CIE Lab/LCH (D50, as in CSS) and OKLab/OKLCH, gamut mapping, WCAG and APCA contrast.
 * Channels: r, g, b in 0..255 (floats allowed), a in 0..1.
 */
import { CSS_NAMED } from './_css-names';

export interface RGBA {
  r: number;
  g: number;
  b: number;
  a: number;
}

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const clamp255 = (v: number) => Math.min(255, Math.max(0, v));
const round = (v: number, d = 0) => {
  const p = 10 ** d;
  const r = Math.round(v * p) / p;
  return Object.is(r, -0) ? 0 : r;
};
const normHue = (h: number) => ((h % 360) + 360) % 360;

// ---------------------------------------------------------------------------
// Named colors
// ---------------------------------------------------------------------------
export const NAMED: Map<string, string> = new Map(
  CSS_NAMED.split(';').map((p) => {
    const [n, h] = p.split(':');
    return [n, '#' + h] as [string, string];
  }),
);

// ---------------------------------------------------------------------------
// sRGB transfer + matrices
// ---------------------------------------------------------------------------
export const toLinear = (c: number) => {
  const v = c / 255;
  const s = Math.sign(v) || 1;
  const a = Math.abs(v);
  return a <= 0.04045 ? v / 12.92 : s * ((a + 0.055) / 1.055) ** 2.4;
};
export const fromLinear = (v: number) => {
  const s = Math.sign(v) || 1;
  const a = Math.abs(v);
  return 255 * (a <= 0.0031308 ? v * 12.92 : s * (1.055 * a ** (1 / 2.4) - 0.055));
};

function linToOklab(r: number, g: number, b: number): [number, number, number] {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
function oklabToLin(L: number, a: number, b: number): [number, number, number] {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

// CIE Lab with D50 white (CSS lab()/lch()). sRGB -> XYZ(D50) via Bradford-adapted matrix.
const D50 = [0.3457 / 0.3585, 1, (1 - 0.3457 - 0.3585) / 0.3585];
const LAB_E = 216 / 24389;
const LAB_K = 24389 / 27;
function linToXyzD50(r: number, g: number, b: number) {
  return [
    0.4360747 * r + 0.3850649 * g + 0.1430804 * b,
    0.2225045 * r + 0.7168786 * g + 0.0606169 * b,
    0.0139322 * r + 0.0971045 * g + 0.7141733 * b,
  ];
}
function xyzD50ToLin(x: number, y: number, z: number) {
  return [
    3.1338561 * x - 1.6168667 * y - 0.4906146 * z,
    -0.9787684 * x + 1.9161415 * y + 0.033454 * z,
    0.0719453 * x - 0.2289914 * y + 1.4052427 * z,
  ];
}

// ---------------------------------------------------------------------------
// Conversions from RGBA
// ---------------------------------------------------------------------------
export function toHsl({ r, g, b }: RGBA): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  const d = max - min;
  if (d > 1e-9) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [normHue(h), s * 100, l * 100];
}
export function toHsv({ r, g, b }: RGBA): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d > 1e-9) {
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [normHue(h), max === 0 ? 0 : (d / max) * 100, max * 100];
}
export function toHwb(c: RGBA): [number, number, number] {
  const [h] = toHsl(c);
  const w = Math.min(c.r, c.g, c.b) / 255;
  const bl = 1 - Math.max(c.r, c.g, c.b) / 255;
  return [h, w * 100, bl * 100];
}
export function toCmyk({ r, g, b }: RGBA): [number, number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const k = 1 - Math.max(r, g, b);
  if (k >= 1 - 1e-9) return [0, 0, 0, 100];
  return [((1 - r - k) / (1 - k)) * 100, ((1 - g - k) / (1 - k)) * 100, ((1 - b - k) / (1 - k)) * 100, k * 100];
}
export function toOklab(c: RGBA): [number, number, number] {
  return linToOklab(toLinear(c.r), toLinear(c.g), toLinear(c.b));
}
export function toOklch(c: RGBA): [number, number, number] {
  const [L, a, b] = toOklab(c);
  const C = Math.hypot(a, b);
  const h = C < 1e-4 ? 0 : normHue((Math.atan2(b, a) * 180) / Math.PI);
  return [L, C, h];
}
export function toLab(c: RGBA): [number, number, number] {
  const [x, y, z] = linToXyzD50(toLinear(c.r), toLinear(c.g), toLinear(c.b));
  const f = (t: number) => (t > LAB_E ? Math.cbrt(t) : (LAB_K * t + 16) / 116);
  const fx = f(x / D50[0]);
  const fy = f(y / D50[1]);
  const fz = f(z / D50[2]);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}
export function toLch(c: RGBA): [number, number, number] {
  const [L, a, b] = toLab(c);
  const C = Math.hypot(a, b);
  return [L, C, C < 1e-3 ? 0 : normHue((Math.atan2(b, a) * 180) / Math.PI)];
}

// ---------------------------------------------------------------------------
// Conversions to RGBA (unclamped; use inGamut/clampRgb/mapToGamut)
// ---------------------------------------------------------------------------
export function fromHsl(h: number, s: number, l: number, a = 1): RGBA {
  h = normHue(h);
  s = clamp01(s / 100);
  l = clamp01(l / 100);
  const k = (n: number) => (n + h / 30) % 12;
  const A = s * Math.min(l, 1 - l);
  const f = (n: number) => l - A * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return { r: f(0) * 255, g: f(8) * 255, b: f(4) * 255, a };
}
export function fromHsv(h: number, s: number, v: number, a = 1): RGBA {
  h = normHue(h);
  s = clamp01(s / 100);
  v = clamp01(v / 100);
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return { r: f(5) * 255, g: f(3) * 255, b: f(1) * 255, a };
}
export function fromHwb(h: number, w: number, bl: number, a = 1): RGBA {
  w = clamp01(w / 100);
  bl = clamp01(bl / 100);
  if (w + bl >= 1) {
    const g = (w / (w + bl)) * 255;
    return { r: g, g, b: g, a };
  }
  const c = fromHsl(h, 100, 50);
  const t = (x: number) => (x / 255) * (1 - w - bl) + w;
  return { r: t(c.r) * 255, g: t(c.g) * 255, b: t(c.b) * 255, a };
}
export function fromCmyk(c: number, m: number, y: number, k: number, a = 1): RGBA {
  const K = clamp01(k / 100);
  return {
    r: 255 * (1 - clamp01(c / 100)) * (1 - K),
    g: 255 * (1 - clamp01(m / 100)) * (1 - K),
    b: 255 * (1 - clamp01(y / 100)) * (1 - K),
    a,
  };
}
export function fromOklab(L: number, a: number, b: number, alpha = 1): RGBA {
  const [r, g, bb] = oklabToLin(L, a, b);
  return { r: fromLinear(r), g: fromLinear(g), b: fromLinear(bb), a: alpha };
}
export function fromOklchRaw(L: number, C: number, h: number, alpha = 1): RGBA {
  const hr = (h * Math.PI) / 180;
  return fromOklab(L, C * Math.cos(hr), C * Math.sin(hr), alpha);
}
/** OKLCH -> sRGB with CSS Color 4 gamut mapping (reduce chroma until clipping is imperceptible). */
export function fromOklch(L: number, C: number, h: number, alpha = 1): RGBA {
  L = clamp01(L);
  if (L >= 1) return { r: 255, g: 255, b: 255, a: alpha };
  if (L <= 0) return { r: 0, g: 0, b: 0, a: alpha };
  const origin = fromOklchRaw(L, C, h, alpha);
  if (inGamut(origin, 0.0001)) return clampRgb(origin);
  const hr = (h * Math.PI) / 180;
  const dE = (rgb: RGBA, c: number) => {
    const [l2, a2, b2] = toOklab(rgb);
    return Math.hypot(L - l2, c * Math.cos(hr) - a2, c * Math.sin(hr) - b2);
  };
  const JND = 0.02;
  let clipped = clampRgb(origin);
  if (dE(clipped, C) < JND) return clipped;
  let lo = 0;
  let hi = C;
  let minInGamut = true;
  while (hi - lo > 0.0001) {
    const mid = (lo + hi) / 2;
    const cur = fromOklchRaw(L, mid, h, alpha);
    if (minInGamut && inGamut(cur, 0.0001)) {
      lo = mid;
      continue;
    }
    clipped = clampRgb(cur);
    const e = dE(clipped, mid);
    if (e < JND) {
      if (JND - e < 0.0001) return clipped;
      minInGamut = false;
      lo = mid;
    } else hi = mid;
  }
  return clipped;
}
export function fromLab(L: number, a: number, b: number, alpha = 1): RGBA {
  const fy = (L + 16) / 116;
  const fx = a / 500 + fy;
  const fz = fy - b / 200;
  const x = (fx ** 3 > LAB_E ? fx ** 3 : (116 * fx - 16) / LAB_K) * D50[0];
  const y = (L > LAB_K * LAB_E ? fy ** 3 : L / LAB_K) * D50[1];
  const z = (fz ** 3 > LAB_E ? fz ** 3 : (116 * fz - 16) / LAB_K) * D50[2];
  const [r, g, bb] = xyzD50ToLin(x, y, z);
  return { r: fromLinear(r), g: fromLinear(g), b: fromLinear(bb), a: alpha };
}
export function fromLch(L: number, C: number, h: number, alpha = 1): RGBA {
  const hr = (h * Math.PI) / 180;
  return fromLab(L, C * Math.cos(hr), C * Math.sin(hr), alpha);
}

export const inGamut = (c: RGBA, eps = 0.02) =>
  c.r >= -eps && c.r <= 255 + eps && c.g >= -eps && c.g <= 255 + eps && c.b >= -eps && c.b <= 255 + eps;
export const clampRgb = (c: RGBA): RGBA => ({ r: clamp255(c.r), g: clamp255(c.g), b: clamp255(c.b), a: clamp01(c.a) });

// ---------------------------------------------------------------------------
// Parsing
// ---------------------------------------------------------------------------
function parseHexStr(s: string): RGBA | null {
  let h = s.replace(/^#|^0x/i, '');
  if (!/^[0-9a-f]+$/i.test(h) || ![3, 4, 6, 8].includes(h.length)) return null;
  if (h.length <= 4) h = [...h].map((c) => c + c).join('');
  const n = (i: number) => parseInt(h.slice(i, i + 2), 16);
  return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? round(n(6) / 255, 3) : 1 };
}

function num(tok: string, pctScale = 1): number {
  if (tok === 'none') return 0;
  if (tok.endsWith('%')) return parseFloat(tok) * pctScale;
  return parseFloat(tok);
}
function hueOf(tok: string): number {
  if (tok === 'none') return 0;
  const v = parseFloat(tok);
  if (tok.endsWith('rad')) return (v * 180) / Math.PI;
  if (tok.endsWith('grad')) return v * 0.9;
  if (tok.endsWith('turn')) return v * 360;
  return v;
}
function alphaOf(tok: string | undefined): number {
  if (tok === undefined) return 1;
  return clamp01(tok.endsWith('%') ? parseFloat(tok) / 100 : parseFloat(tok));
}

/** Parse any common color notation. Returns null when the text is not a color. */
export function parseColor(input: string): RGBA | null {
  const s = input.trim().toLowerCase().replace(/;$/, '');
  if (!s) return null;
  if (s === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
  const named = NAMED.get(s.replace(/\s+/g, ''));
  if (named) return parseHexStr(named);
  if (/^(#|0x)?[0-9a-f]{3,8}$/.test(s)) {
    const c = parseHexStr(s);
    if (c && (s.startsWith('#') || s.startsWith('0x') || /[a-f]/.test(s) || s.length === 6)) return c;
  }
  const fn = /^([a-z-]+)\(\s*(.*?)\s*\)$/.exec(s);
  let name: string;
  let parts: string[];
  if (fn) {
    name = fn[1];
    parts = fn[2].replace(/,/g, ' ').replace(/\//g, ' / ').split(/\s+/).filter(Boolean);
  } else {
    // Bare numbers: "109, 94, 252" or "109 94 252"
    const bare = s.split(/[\s,]+/).filter(Boolean);
    if (bare.length >= 3 && bare.length <= 4 && bare.every((t) => /^-?[\d.]+%?$/.test(t))) {
      name = 'rgb';
      parts = bare.length === 4 ? [...bare.slice(0, 3), '/', bare[3]] : bare;
    } else return null;
  }
  let alphaTok: string | undefined;
  const slash = parts.indexOf('/');
  if (slash >= 0) {
    alphaTok = parts[slash + 1];
    parts = parts.slice(0, slash);
  } else if (parts.length === 4 && !['cmyk', 'device-cmyk'].includes(name)) {
    alphaTok = parts[3];
    parts = parts.slice(0, 3);
  }
  const a = alphaOf(alphaTok);
  if (parts.some((p) => p !== 'none' && !/^[-+]?[\d.]+(e[-+]?\d+)?(%|deg|rad|grad|turn)?$/.test(p))) return null;
  try {
    let c: RGBA | null = null;
    switch (name) {
      case 'rgb':
      case 'rgba':
        if (parts.length !== 3) return null;
        c = { r: num(parts[0], 2.55), g: num(parts[1], 2.55), b: num(parts[2], 2.55), a };
        break;
      case 'hsl':
      case 'hsla':
        if (parts.length !== 3) return null;
        c = fromHsl(hueOf(parts[0]), parseFloat(parts[1]), parseFloat(parts[2]), a);
        break;
      case 'hsv':
      case 'hsb':
        if (parts.length !== 3) return null;
        c = fromHsv(hueOf(parts[0]), parseFloat(parts[1]), parseFloat(parts[2]), a);
        break;
      case 'hwb':
        if (parts.length !== 3) return null;
        c = fromHwb(hueOf(parts[0]), parseFloat(parts[1]), parseFloat(parts[2]), a);
        break;
      case 'cmyk':
      case 'device-cmyk': {
        if (parts.length < 4) return null;
        const v = parts.slice(0, 4).map((p) => (p.endsWith('%') ? parseFloat(p) : parseFloat(p) <= 1 ? parseFloat(p) * 100 : parseFloat(p)));
        c = fromCmyk(v[0], v[1], v[2], v[3], parts[4] ? alphaOf(parts[4]) : a);
        break;
      }
      case 'oklab':
        if (parts.length !== 3) return null;
        c = clampRgb(fromOklab(num(parts[0], 0.01), num(parts[1], 0.004), num(parts[2], 0.004), a));
        break;
      case 'oklch':
        if (parts.length !== 3) return null;
        c = fromOklch(num(parts[0], 0.01), num(parts[1], 0.004), hueOf(parts[2]), a);
        break;
      case 'lab':
        if (parts.length !== 3) return null;
        c = clampRgb(fromLab(num(parts[0], 1), num(parts[1], 1.25), num(parts[2], 1.25), a));
        break;
      case 'lch':
        if (parts.length !== 3) return null;
        c = clampRgb(fromLch(num(parts[0], 1), num(parts[1], 1.5), hueOf(parts[2]), a));
        break;
      default:
        return null;
    }
    if (!c || [c.r, c.g, c.b, c.a].some((v) => !Number.isFinite(v))) return null;
    return clampRgb(c);
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------
const h2 = (v: number) => Math.round(clamp255(v)).toString(16).padStart(2, '0');
export function toHex(c: RGBA, withAlpha: boolean | 'auto' = 'auto'): string {
  const base = '#' + h2(c.r) + h2(c.g) + h2(c.b);
  if (withAlpha === true || (withAlpha === 'auto' && c.a < 1)) return base + h2(c.a * 255);
  return base;
}
const fa = (a: number) => String(round(a, 3));
export function fmtRgb(c: RGBA): string {
  const [r, g, b] = [c.r, c.g, c.b].map((v) => Math.round(clamp255(v)));
  return c.a < 1 ? `rgba(${r}, ${g}, ${b}, ${fa(c.a)})` : `rgb(${r}, ${g}, ${b})`;
}
export function fmtHsl(c: RGBA): string {
  const [h, s, l] = toHsl(c);
  const body = `${round(h)}, ${round(s)}%, ${round(l)}%`;
  return c.a < 1 ? `hsla(${body}, ${fa(c.a)})` : `hsl(${body})`;
}
export function fmtHsv(c: RGBA): string {
  const [h, s, v] = toHsv(c);
  return `hsv(${round(h)}, ${round(s)}%, ${round(v)}%)`;
}
export function fmtHwb(c: RGBA): string {
  const [h, w, b] = toHwb(c);
  return `hwb(${round(h)} ${round(w)}% ${round(b)}%${c.a < 1 ? ' / ' + fa(c.a) : ''})`;
}
export function fmtCmyk(c: RGBA): string {
  const v = toCmyk(c).map((x) => round(x));
  return `cmyk(${v[0]}%, ${v[1]}%, ${v[2]}%, ${v[3]}%)`;
}
export function fmtLab(c: RGBA): string {
  const [L, a, b] = toLab(c);
  return `lab(${round(L, 2)}% ${round(a, 2)} ${round(b, 2)}${c.a < 1 ? ' / ' + fa(c.a) : ''})`;
}
export function fmtLch(c: RGBA): string {
  const [L, C, h] = toLch(c);
  return `lch(${round(L, 2)}% ${round(C, 2)} ${round(h, 2)}${c.a < 1 ? ' / ' + fa(c.a) : ''})`;
}
export function fmtOklab(c: RGBA): string {
  const [L, a, b] = toOklab(c);
  return `oklab(${round(L * 100, 2)}% ${round(a, 4)} ${round(b, 4)}${c.a < 1 ? ' / ' + fa(c.a) : ''})`;
}
export function fmtOklch(c: RGBA): string {
  const [L, C, h] = toOklch(c);
  return `oklch(${round(L * 100, 2)}% ${round(C, 4)} ${round(h, 2)}${c.a < 1 ? ' / ' + fa(c.a) : ''})`;
}

export type ColorFormat = 'hex' | 'rgb' | 'hsl' | 'hsv' | 'hwb' | 'cmyk' | 'lab' | 'lch' | 'oklab' | 'oklch';
export function formatColor(c: RGBA, f: ColorFormat): string {
  switch (f) {
    case 'hex':
      return toHex(c);
    case 'rgb':
      return fmtRgb(c);
    case 'hsl':
      return fmtHsl(c);
    case 'hsv':
      return fmtHsv(c);
    case 'hwb':
      return fmtHwb(c);
    case 'cmyk':
      return fmtCmyk(c);
    case 'lab':
      return fmtLab(c);
    case 'lch':
      return fmtLch(c);
    case 'oklab':
      return fmtOklab(c);
    case 'oklch':
      return fmtOklch(c);
  }
}

// ---------------------------------------------------------------------------
// Contrast
// ---------------------------------------------------------------------------
export function luminance(c: RGBA): number {
  return 0.2126 * toLinear(c.r) + 0.7152 * toLinear(c.g) + 0.0722 * toLinear(c.b);
}
/** Blend a (possibly translucent) color over an opaque background. */
export function over(fg: RGBA, bg: RGBA): RGBA {
  const a = fg.a;
  return { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a), a: 1 };
}
/** WCAG 2.x contrast ratio (1..21). */
export function contrastRatio(fg: RGBA, bg: RGBA): number {
  const b = bg.a < 1 ? over(bg, { r: 255, g: 255, b: 255, a: 1 }) : bg;
  const f = fg.a < 1 ? over(fg, b) : fg;
  const l1 = luminance(f);
  const l2 = luminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}
/** APCA (0.0.98G-4g) lightness contrast Lc for text on background. Positive: dark text on light bg. */
export function apcaContrast(text: RGBA, bg: RGBA): number {
  const Y = (c: RGBA) => 0.2126729 * (c.r / 255) ** 2.4 + 0.7151522 * (c.g / 255) ** 2.4 + 0.072175 * (c.b / 255) ** 2.4;
  const clampBlack = (y: number) => (y > 0.022 ? y : y + (0.022 - y) ** 1.414);
  const t = clampBlack(Y(text.a < 1 ? over(text, bg) : text));
  const b = clampBlack(Y(bg));
  if (Math.abs(b - t) < 0.0005) return 0;
  let out: number;
  if (b > t) {
    const sapc = (b ** 0.56 - t ** 0.57) * 1.14;
    out = sapc < 0.1 ? 0 : sapc - 0.027;
  } else {
    const sapc = (b ** 0.65 - t ** 0.62) * 1.14;
    out = sapc > -0.1 ? 0 : sapc + 0.027;
  }
  return out * 100;
}
/** Best readable text color (black or white) on a background. */
export function readableOn(bg: RGBA): '#000000' | '#ffffff' {
  const black = contrastRatio({ r: 0, g: 0, b: 0, a: 1 }, bg);
  const white = contrastRatio({ r: 255, g: 255, b: 255, a: 1 }, bg);
  return black >= white ? '#000000' : '#ffffff';
}

// ---------------------------------------------------------------------------
// Misc helpers
// ---------------------------------------------------------------------------
/** Perceptual distance (Euclidean in OKLab, ~0.02 = just noticeable). */
export function deltaE(a: RGBA, b: RGBA): number {
  const x = toOklab(a);
  const y = toOklab(b);
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}
/** Mix two colors in sRGB (t=0 -> a, t=1 -> b). */
export function mix(a: RGBA, b: RGBA, t: number): RGBA {
  return { r: a.r + (b.r - a.r) * t, g: a.g + (b.g - a.g) * t, b: a.b + (b.b - a.b) * t, a: a.a + (b.a - a.a) * t };
}
/** Mix in OKLab (smoother, perceptual). */
export function mixOklab(a: RGBA, b: RGBA, t: number): RGBA {
  const x = toOklab(a);
  const y = toOklab(b);
  return clampRgb(fromOklab(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t, a.a + (b.a - a.a) * t));
}
export const hex = (s: string): RGBA => parseColor(s) ?? { r: 0, g: 0, b: 0, a: 1 };
export const isHex6 = (s: string) => /^#[0-9a-f]{6}$/i.test(s);
/** Rotate hue (in OKLCH, keeps perceived lightness). */
export function rotateHue(c: RGBA, deg: number): RGBA {
  const [L, C, h] = toOklch(c);
  return fromOklch(L, C, h + deg, c.a);
}
export function withAlpha(c: RGBA, a: number): RGBA {
  return { ...c, a };
}
/** rgba() string for CSS from a hex and an opacity 0..1. */
export function rgbaCss(hexOrColor: string | RGBA, alpha: number): string {
  const c = typeof hexOrColor === 'string' ? hex(hexOrColor) : hexOrColor;
  return fmtRgb({ ...c, a: clamp01(alpha) });
}

/** Random pleasant color (random hue, mid chroma/lightness in OKLCH). */
export function randomColor(rand: () => number = Math.random): RGBA {
  return fromOklch(0.55 + rand() * 0.3, 0.08 + rand() * 0.12, rand() * 360);
}

/** Find the nearest CSS named color. */
export function nearestNamed(c: RGBA): { name: string; hex: string; distance: number } {
  let best = { name: '', hex: '', distance: Infinity };
  const seen = new Set<string>();
  for (const [name, hx] of NAMED) {
    if (seen.has(hx) && /grey/.test(name)) continue;
    seen.add(hx);
    const d = deltaE(c, hex(hx));
    if (d < best.distance) best = { name, hex: hx, distance: d };
  }
  return best;
}

/** Tints/shades scale (Tailwind-like 50..950) in OKLCH from one color. */
export const SCALE_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const SCALE_L = [0.975, 0.94, 0.885, 0.81, 0.71, 0.62, 0.535, 0.455, 0.385, 0.325, 0.245];
export function shadeScale(
  base: RGBA,
  o: { anchor?: boolean; hueShift?: number; chroma?: number } = {},
): { step: number; color: RGBA }[] {
  const [L0, C0, h0] = toOklch(base);
  // Find which step the base color is closest to, so the scale passes through it.
  let idx = 0;
  for (let i = 0; i < SCALE_L.length; i++) if (Math.abs(SCALE_L[i] - L0) < Math.abs(SCALE_L[idx] - L0)) idx = i;
  const shift = o.anchor === false ? 0 : L0 - SCALE_L[idx];
  const chromaMul = o.chroma ?? 1;
  return SCALE_L.map((L, i) => {
    // Spread the anchor shift so the extremes stay near white/black.
    const t = i === idx ? 1 : i < idx ? i / Math.max(1, idx) : (SCALE_L.length - 1 - i) / Math.max(1, SCALE_L.length - 1 - idx);
    const l = clamp01(L + shift * t);
    // Chroma tapers toward the very light and very dark ends.
    const taper = 1 - Math.abs(l - 0.6) ** 2 * 2.5;
    const c = i === idx && o.anchor !== false && chromaMul === 1 ? C0 : Math.max(0, C0 * chromaMul * Math.max(0.15, taper));
    const hue = h0 + (o.hueShift ?? 0) * ((i - idx) / SCALE_L.length);
    const color = i === idx && o.anchor !== false && chromaMul === 1 && !(o.hueShift ?? 0) ? { ...base, a: 1 } : fromOklch(l, c, hue);
    return { step: SCALE_STEPS[i], color };
  });
}
