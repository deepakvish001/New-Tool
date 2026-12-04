/**
 * Image Upscaler: 2×/3×/4× enlargement with high-quality resampling and optional sharpening.
 * Not AI: it cannot invent detail, but avoids blockiness and keeps edges crisp.
 */
import { imageTool } from '../../lib/factories';
import { createCanvas } from '../../lib/ui';
import { scaleNearest } from './_fx-core';
import { runEffect } from './_fx-effects';

function upscale(src: HTMLCanvasElement, w: number, h: number, o: Record<string, any>): HTMLCanvasElement {
  if (o.method === 'pixel') return scaleNearest(src, w, h);
  // grow in steps of at most 2x with high-quality smoothing (closer to bicubic than one big jump)
  let cur = src;
  while (cur.width * 2 < w || cur.height * 2 < h) {
    const c = createCanvas(Math.min(w, cur.width * 2), Math.min(h, cur.height * 2));
    const g = c.getContext('2d')!;
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(cur, 0, 0, c.width, c.height);
    cur = c;
  }
  const out = createCanvas(w, h);
  const g = out.getContext('2d')!;
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(cur, 0, 0, w, h);
  if (o.sharpen > 0) {
    const k = w / src.width;
    return runEffect('sharpen', out, { amount: o.sharpen, radius: Math.max(0.6, k * 0.55), threshold: 2 }, 1);
  }
  return out;
}

export default imageTool({
  options: [
    { key: 'scale', label: 'Enlarge', type: 'segmented', default: '2', options: [{ value: '1.5', label: '1.5×' }, { value: '2', label: '2×' }, { value: '3', label: '3×' }, { value: '4', label: '4×' }] },
    { key: 'method', label: 'Method', type: 'select', default: 'smooth', options: [
      { value: 'smooth', label: 'Smooth (photos)' },
      { value: 'pixel', label: 'Crisp pixels (pixel art, icons)' },
    ] },
    { key: 'sharpen', label: 'Sharpening', type: 'range', min: 0, max: 200, default: 70, unit: '%', showIf: (v) => v.method !== 'pixel' },
  ],
  process: (src, o, info) => {
    const k = Number(o.scale) || 2;
    const W = Math.round(info.width * k), H = Math.round(info.height * k);
    if (W > 16384 || H > 16384 || W * H > 120e6)
      throw new Error(`The result would be ${W} × ${H} px, which is more than browsers can handle. Choose a smaller factor.`);
    if (info.preview) {
      // Preview: a 100% crop from the centre so you can judge the real detail.
      const cw = Math.min(src.width, Math.round(560 / k)), ch = Math.min(src.height, Math.round(420 / k));
      const crop = createCanvas(cw, ch);
      crop.getContext('2d')!.drawImage(src, (src.width - cw) / 2, (src.height - ch) / 2, cw, ch, 0, 0, cw, ch);
      const out = upscale(crop, Math.round(cw * k), Math.round(ch * k), o);
      out.style.width = out.width + 'px';
      return out;
    }
    return upscale(src, W, H, o);
  },
  describe: (_out, info, o) => {
    const k = Number(o.scale) || 2;
    return `Output ${Math.round(info.width * k)} × ${Math.round(info.height * k)}px · preview shows a 100% crop from the centre`;
  },
  suffix: '-upscaled',
  formats: ['png', 'jpeg', 'webp'],
});
