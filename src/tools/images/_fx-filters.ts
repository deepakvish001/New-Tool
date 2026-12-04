/**
 * Film-look colour grading presets for the "Image Filters" tool.
 * A preset is a small set of grading parameters; `grade()` applies them per pixel.
 */
import type { RGB } from './_fx-core';
import { getData, putData, rng, gaussRand, luma } from './_fx-core';

export interface Grade {
  exposure?: number; // -1..1 (stops-ish)
  brightness?: number; // -0.3..0.3 additive
  contrast?: number; // -1..1
  saturation?: number; // -1..1
  vibrance?: number; // -1..1
  temperature?: number; // -1..1 (warm +)
  tint?: number; // -1..1 (magenta +, green -)
  fade?: number; // 0..1 lifts blacks
  crush?: number; // 0..1 lowers whites
  sepia?: number; // 0..1
  gray?: number; // 0..1
  shadows?: RGB; // split-tone colour for shadows (0..255)
  highlights?: RGB; // split-tone colour for highlights
  split?: number; // 0..1 split-tone strength
  redBoost?: number; // -1..1
  vignette?: number; // 0..1
  grain?: number; // 0..1
  sCurve?: number; // 0..1 extra film S-curve
}

export const FILTER_PRESETS: { id: string; name: string; grade: Grade }[] = [
  { id: 'vivid', name: 'Vivid', grade: { contrast: 0.18, saturation: 0.3, vibrance: 0.3, brightness: 0.01 } },
  { id: 'warm', name: 'Warm', grade: { temperature: 0.4, saturation: 0.08, brightness: 0.02, tint: 0.03 } },
  { id: 'cool', name: 'Cool', grade: { temperature: -0.4, contrast: 0.05, tint: -0.02 } },
  { id: 'noir', name: 'Noir', grade: { gray: 1, contrast: 0.55, sCurve: 0.5, brightness: -0.03, vignette: 0.5, grain: 0.18 } },
  { id: 'mono', name: 'Mono', grade: { gray: 1, contrast: 0.12 } },
  { id: 'sepia', name: 'Sepia', grade: { sepia: 1, contrast: 0.06, vignette: 0.25, fade: 0.08 } },
  { id: 'vintage', name: 'Vintage', grade: { sepia: 0.35, fade: 0.35, saturation: -0.2, temperature: 0.2, vignette: 0.4, grain: 0.22, contrast: -0.05, shadows: [40, 30, 80], split: 0.25 } },
  { id: 'matte', name: 'Matte', grade: { fade: 0.45, crush: 0.12, contrast: 0.06, saturation: -0.12 } },
  { id: 'fade', name: 'Fade', grade: { fade: 0.55, saturation: -0.35, brightness: 0.04, contrast: -0.08 } },
  { id: 'teal-orange', name: 'Teal & Orange', grade: { contrast: 0.15, saturation: 0.12, shadows: [0, 120, 140], highlights: [255, 150, 60], split: 0.55 } },
  { id: 'golden', name: 'Golden Hour', grade: { temperature: 0.5, tint: 0.08, contrast: 0.08, saturation: 0.12, highlights: [255, 200, 90], split: 0.35, brightness: 0.02 } },
  { id: 'lomo', name: 'Lomo', grade: { contrast: 0.42, saturation: 0.32, vignette: 0.75, shadows: [20, 70, 90], highlights: [255, 240, 150], split: 0.4 } },
  { id: 'polaroid', name: 'Instant', grade: { fade: 0.25, temperature: 0.12, tint: -0.06, contrast: -0.06, saturation: -0.1, highlights: [210, 255, 240], split: 0.25, vignette: 0.15 } },
  { id: 'cinematic', name: 'Cinematic', grade: { contrast: 0.22, saturation: -0.15, fade: 0.1, shadows: [10, 70, 100], highlights: [255, 190, 120], split: 0.35, vignette: 0.3, sCurve: 0.3 } },
  { id: 'dramatic', name: 'Dramatic', grade: { contrast: 0.5, saturation: -0.3, vignette: 0.45, brightness: -0.05, sCurve: 0.4 } },
  { id: 'pastel', name: 'Pastel', grade: { fade: 0.3, brightness: 0.08, contrast: -0.25, saturation: -0.25, highlights: [255, 210, 230], split: 0.2 } },
  { id: 'retro', name: 'Retro Film', grade: { contrast: 0.2, saturation: 0.18, temperature: 0.15, redBoost: 0.15, fade: 0.12, grain: 0.3, vignette: 0.2 } },
  { id: 'winter', name: 'Frost', grade: { temperature: -0.5, saturation: -0.2, brightness: 0.05, fade: 0.15, highlights: [200, 230, 255], split: 0.3 } },
  { id: 'summer', name: 'Summer', grade: { brightness: 0.06, saturation: 0.25, vibrance: 0.2, temperature: 0.22, contrast: 0.05 } },
  { id: 'chrome', name: 'Chrome', grade: { contrast: 0.28, saturation: 0.18, highlights: [180, 210, 255], split: 0.25, sCurve: 0.2 } },
  { id: 'moody', name: 'Moody', grade: { brightness: -0.08, saturation: -0.28, temperature: -0.1, fade: 0.15, vignette: 0.35, shadows: [20, 40, 90], split: 0.35 } },
  { id: 'cross', name: 'Cross Process', grade: { contrast: 0.25, saturation: 0.2, shadows: [20, 40, 160], highlights: [255, 240, 110], split: 0.6, tint: -0.05 } },
  { id: 'bleach', name: 'Bleach Bypass', grade: { saturation: -0.55, contrast: 0.45, brightness: 0.02, sCurve: 0.3 } },
  { id: 'faded-bw', name: 'Faded B&W', grade: { gray: 1, fade: 0.35, contrast: -0.05, grain: 0.15 } },
];

const sCurveFn = (v: number, k: number) => {
  // smoothstep-based S curve mixed by k
  const s = v * v * (3 - 2 * v);
  return v + (s - v) * k;
};

/** Apply a grade to the canvas (in place). `s` scales the grain for previews. */
export function grade(c: HTMLCanvasElement, gr: Grade, s = 1): HTMLCanvasElement {
  const w = c.width, h = c.height;
  const d = getData(c);
  const p = d.data;
  // Per-channel LUT 1: exposure, brightness, temperature/tint, contrast, s-curve
  const ex = Math.pow(2, gr.exposure ?? 0);
  const br = gr.brightness ?? 0;
  const t = gr.temperature ?? 0;
  const ti = gr.tint ?? 0;
  const ct = gr.contrast ?? 0;
  const cf = ct >= 0 ? 1 + ct * 1.2 : 1 + ct;
  const sc = gr.sCurve ?? 0;
  const lut1 = [new Float32Array(256), new Float32Array(256), new Float32Array(256)];
  const off = [t * 0.11 + ti * 0.03 + (gr.redBoost ?? 0) * 0.06, -ti * 0.06 + t * 0.02, -t * 0.12 + ti * 0.03];
  for (let ch = 0; ch < 3; ch++) {
    for (let i = 0; i < 256; i++) {
      let v = (i / 255) * ex + br + off[ch];
      v = (v - 0.5) * cf + 0.5;
      v = Math.min(1, Math.max(0, v));
      if (sc) v = sCurveFn(v, sc);
      lut1[ch][i] = v;
    }
  }
  const sat = 1 + (gr.saturation ?? 0);
  const vib = gr.vibrance ?? 0;
  const sep = gr.sepia ?? 0;
  const gray = gr.gray ?? 0;
  const split = gr.split ?? 0;
  const sh = gr.shadows ? gr.shadows.map((v) => v / 255 - 0.5) : null;
  const hi = gr.highlights ? gr.highlights.map((v) => v / 255 - 0.5) : null;
  const fade = gr.fade ?? 0;
  const crush = gr.crush ?? 0;
  const lo = fade * 0.28, top = 1 - crush * 0.25 - fade * 0.04;
  const vig = gr.vignette ?? 0;
  const grain = gr.grain ?? 0;
  const r = rng(99);
  const cx = w / 2, cy = h / 2;
  const maxD = Math.hypot(cx, cy);
  const gsize = Math.max(1, Math.round(1.4 * s * 2)) / 2;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      let R = lut1[0][p[i]], G = lut1[1][p[i + 1]], B = lut1[2][p[i + 2]];
      const L = 0.2126 * R + 0.7152 * G + 0.0722 * B;
      // saturation + vibrance
      let k = sat;
      if (vib) {
        const mx = Math.max(R, G, B), mn = Math.min(R, G, B);
        k += vib * (1 - (mx - mn)) * 0.8;
      }
      if (k !== 1) {
        R = L + (R - L) * k;
        G = L + (G - L) * k;
        B = L + (B - L) * k;
      }
      if (sep) {
        const sr = 0.393 * R + 0.769 * G + 0.189 * B, sg = 0.349 * R + 0.686 * G + 0.168 * B, sb = 0.272 * R + 0.534 * G + 0.131 * B;
        R += (sr - R) * sep;
        G += (sg - G) * sep;
        B += (sb - B) * sep;
      }
      if (gray) {
        const y2 = 0.2126 * R + 0.7152 * G + 0.0722 * B;
        R += (y2 - R) * gray;
        G += (y2 - G) * gray;
        B += (y2 - B) * gray;
      }
      if (split) {
        const l = Math.min(1, Math.max(0, L));
        if (sh) {
          const ws = (1 - l) * (1 - l) * split * 0.5;
          R += sh[0] * ws;
          G += sh[1] * ws;
          B += sh[2] * ws;
        }
        if (hi) {
          const wh = l * l * split * 0.45;
          R += hi[0] * wh;
          G += hi[1] * wh;
          B += hi[2] * wh;
        }
      }
      if (fade || crush) {
        R = lo + R * (top - lo);
        G = lo + G * (top - lo);
        B = lo + B * (top - lo);
      }
      if (vig) {
        const dd = Math.hypot(x - cx, y - cy) / maxD;
        const vv = Math.max(0, dd - 0.35) / 0.65;
        const f = 1 - vv * vv * vig * 0.9;
        R *= f;
        G *= f;
        B *= f;
      }
      if (grain) {
        const n = gaussRand(r) * grain * 0.09 * (0.4 + 2.4 * L * (1 - L)) * (gsize > 1 ? 1.1 : 1);
        R += n;
        G += n;
        B += n;
      }
      p[i] = R * 255;
      p[i + 1] = G * 255;
      p[i + 2] = B * 255;
    }
  }
  void luma;
  return putData(c, d);
}

/** Quick adjustments applied after a preset (Image Filters "Fine-tune"). */
export function fineTune(c: HTMLCanvasElement, o: Record<string, any>, s = 1): HTMLCanvasElement {
  const g: Grade = {
    brightness: (o.brightness ?? 0) / 250,
    contrast: (o.contrast ?? 0) / 100,
    saturation: (o.saturation ?? 0) / 100,
    temperature: (o.warmth ?? 0) / 100,
    vignette: (o.vignette ?? 0) / 100,
    grain: (o.grain ?? 0) / 100,
  };
  if (!g.brightness && !g.contrast && !g.saturation && !g.temperature && !g.vignette && !g.grain) return c;
  return grade(c, g, s);
}
