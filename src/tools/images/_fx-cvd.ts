/**
 * Colour vision deficiency simulation (Machado, Oliveira & Fernandes 2009 matrices,
 * applied in linear RGB; severity interpolates towards the full dichromat matrix).
 */
import type { EffectDef } from './_fx-effects';
import { getData, putData, SRGB_TO_LIN, linToSrgb, type RGB } from './_fx-core';

type M3 = [number, number, number, number, number, number, number, number, number];
const MACHADO: Record<'protan' | 'deutan' | 'tritan', M3> = {
  protan: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  deutan: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  tritan: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
};

export interface CvdType {
  id: string;
  name: string;
  base: 'protan' | 'deutan' | 'tritan' | 'achroma';
  severity: number; // default 0..100
  note: string;
}
export const CVD_TYPES: CvdType[] = [
  { id: 'protanopia', name: 'Protanopia', base: 'protan', severity: 100, note: 'No working red cones: reds look dark and are confused with greens and browns. About 1% of men.' },
  { id: 'deuteranopia', name: 'Deuteranopia', base: 'deutan', severity: 100, note: 'No working green cones: reds and greens are hard to tell apart. About 1% of men.' },
  { id: 'tritanopia', name: 'Tritanopia', base: 'tritan', severity: 100, note: 'No working blue cones: blues look greenish and yellows look pink or grey. Very rare (under 0.01%).' },
  { id: 'protanomaly', name: 'Protanomaly', base: 'protan', severity: 60, note: 'Weak red cones: reds look duller and darker. About 1% of men.' },
  { id: 'deuteranomaly', name: 'Deuteranomaly', base: 'deutan', severity: 60, note: 'Weak green cones, the most common colour vision deficiency: about 5% of men and 0.4% of women.' },
  { id: 'tritanomaly', name: 'Tritanomaly', base: 'tritan', severity: 60, note: 'Weak blue cones: blue and green, and yellow and red, can be confused. Rare.' },
  { id: 'achromatopsia', name: 'Achromatopsia', base: 'achroma', severity: 100, note: 'Complete colour blindness: only brightness is seen. Very rare (about 1 in 30,000).' },
  { id: 'achromatomaly', name: 'Achromatomaly', base: 'achroma', severity: 60, note: 'Partial colour blindness: colours look strongly washed out. Rare.' },
];
export const CVD_MAP: Record<string, CvdType> = Object.fromEntries(CVD_TYPES.map((t) => [t.id, t]));

function matrixFor(t: CvdType, sev: number): M3 | null {
  const s = Math.max(0, Math.min(1, sev / 100));
  if (t.base === 'achroma') return null;
  const m = MACHADO[t.base];
  const I: M3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  return m.map((v, i) => I[i] + (v - I[i]) * s) as M3;
}

/** Simulate one sRGB colour (0..255). */
export function simulate(rgb: RGB, type: string, sev?: number): RGB {
  const t = CVD_MAP[type];
  if (!t) return rgb;
  const s = sev ?? t.severity;
  const r = SRGB_TO_LIN[Math.round(rgb[0])], g = SRGB_TO_LIN[Math.round(rgb[1])], b = SRGB_TO_LIN[Math.round(rgb[2])];
  if (t.base === 'achroma') {
    const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const k = s / 100;
    return [linToSrgb(r + (y - r) * k), linToSrgb(g + (y - g) * k), linToSrgb(b + (y - b) * k)];
  }
  const m = matrixFor(t, s)!;
  return [
    linToSrgb(m[0] * r + m[1] * g + m[2] * b),
    linToSrgb(m[3] * r + m[4] * g + m[5] * b),
    linToSrgb(m[6] * r + m[7] * g + m[8] * b),
  ];
}

export function simulateCanvas(c: HTMLCanvasElement, type: string, sev?: number): HTMLCanvasElement {
  const d = getData(c);
  const p = d.data;
  const cache = new Map<number, number>();
  for (let i = 0; i < p.length; i += 4) {
    const key = (p[i] << 16) | (p[i + 1] << 8) | p[i + 2];
    let v = cache.get(key);
    if (v === undefined) {
      const [r, g, b] = simulate([p[i], p[i + 1], p[i + 2]], type, sev);
      v = (r << 16) | (g << 8) | b;
      if (cache.size < 300000) cache.set(key, v);
    }
    p[i] = (v >> 16) & 255;
    p[i + 1] = (v >> 8) & 255;
    p[i + 2] = v & 255;
  }
  return putData(c, d);
}

/** Effect definitions (for the gallery-style image simulator). */
export const CVD_EFFECTS: EffectDef[] = CVD_TYPES.map((t) => ({
  id: t.id,
  name: t.name,
  options: [{ key: 'severity', label: 'Severity', type: 'range', min: 0, max: 100, default: t.severity, unit: '%' }],
  apply: (c, o) => simulateCanvas(c, t.id, o.severity ?? t.severity),
}));

// ---------------------------------------------------------------------------
// Colour difference (CIE76 in CIELAB) for palette checks
// ---------------------------------------------------------------------------
export function toLab(rgb: RGB): RGB {
  const r = SRGB_TO_LIN[Math.round(rgb[0])], g = SRGB_TO_LIN[Math.round(rgb[1])], b = SRGB_TO_LIN[Math.round(rgb[2])];
  let x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  let y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  let z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  x = f(x);
  y = f(y);
  z = f(z);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
export function deltaE(a: RGB, b: RGB): number {
  const A = toLab(a), B = toLab(b);
  return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
}
