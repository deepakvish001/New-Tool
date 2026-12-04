/**
 * Polaroid Frame: instant-photo border with a handwritten-style caption, tilt and shadow.
 */
import { imageTool } from '../../lib/factories';
import { createCanvas } from '../../lib/ui';
import { rng } from './_fx-core';
import { grade } from './_fx-filters';

const HAND = [
  { value: '"Segoe Print", "Bradley Hand", "Comic Sans MS", "Comic Neue", cursive', label: 'Handwriting' },
  { value: '"Marker Felt", "Comic Sans MS", "Chalkboard SE", cursive', label: 'Marker' },
  { value: '"Brush Script MT", "Snell Roundhand", "Segoe Script", cursive', label: 'Script' },
  { value: '"Courier New", Courier, monospace', label: 'Typewriter' },
  { value: '"Inter Variable", system-ui, sans-serif', label: 'Clean sans' },
];
const FRAMES: Record<string, string> = { white: '#fbfaf7', cream: '#f4ecd8', black: '#1d1d1f', pink: '#f7d6dc', mint: '#d6efe4', sky: '#d6e6f7' };

export default imageTool({
  options: [
    { key: 'caption', label: 'Caption', type: 'text', default: 'Summer days ☀', placeholder: 'Write something…' },
    { key: 'font', label: 'Caption font', type: 'select', default: HAND[0].value, options: HAND },
    { key: 'frame', label: 'Frame colour', type: 'select', default: 'white', options: [
      { value: 'white', label: 'Classic white' },
      { value: 'cream', label: 'Vintage cream' },
      { value: 'black', label: 'Black' },
      { value: 'pink', label: 'Pink' },
      { value: 'mint', label: 'Mint' },
      { value: 'sky', label: 'Sky blue' },
    ] },
    { key: 'ink', label: 'Caption colour', type: 'color', default: '#2b2b33' },
    { key: 'square', label: 'Crop photo to square (classic instant)', type: 'checkbox', default: true },
    { key: 'look', label: 'Instant-film colour look', type: 'checkbox', default: true },
    { key: 'tilt', label: 'Tilt', type: 'range', min: -12, max: 12, step: 0.5, default: -3, unit: '°' },
    { key: 'shadow', label: 'Shadow', type: 'checkbox', default: true },
    { key: 'bg', label: 'Background', type: 'segmented', default: 'transparent', options: [{ value: 'transparent', label: 'Transparent' }, { value: 'color', label: 'Colour' }] },
    { key: 'bgColor', label: 'Background colour', type: 'color', default: '#e9e4dc', showIf: (v) => v.bg === 'color' },
  ],
  process: async (src, o, info) => {
    let photo = src;
    if (o.square) {
      const s = Math.min(src.width, src.height);
      const c = createCanvas(s, s);
      c.getContext('2d')!.drawImage(src, (src.width - s) / 2, (src.height - s) / 2, s, s, 0, 0, s, s);
      photo = c;
    }
    // (src is a fresh canvas for every render, so grading in place is safe)
    if (o.look) photo = grade(photo, { fade: 0.18, temperature: 0.12, tint: -0.04, contrast: 0.04, saturation: -0.08, highlights: [255, 240, 210], split: 0.25, vignette: 0.18 }, src.width / Math.max(1, info.width));
    const pw = photo.width, ph = photo.height;
    const unit = Math.min(pw, ph);
    const side = unit * 0.06;
    const bottom = unit * 0.26;
    const fw = pw + 2 * side, fh = ph + side + bottom;
    const frame = createCanvas(fw, fh);
    const g = frame.getContext('2d')!;
    g.fillStyle = FRAMES[o.frame] ?? FRAMES.white;
    g.fillRect(0, 0, fw, fh);
    // paper grain
    const d = g.getImageData(0, 0, fw, fh);
    const r = rng(5);
    for (let i = 0; i < d.data.length; i += 4) {
      const n = (r() - 0.5) * 7;
      d.data[i] += n;
      d.data[i + 1] += n;
      d.data[i + 2] += n;
    }
    g.putImageData(d, 0, 0);
    g.drawImage(photo, side, side);
    g.strokeStyle = 'rgba(0,0,0,0.12)';
    g.lineWidth = Math.max(1, unit / 600);
    g.strokeRect(side, side, pw, ph);
    const text = String(o.caption ?? '').trim();
    if (text) {
      let fs = bottom * 0.36;
      try {
        await document.fonts?.load(`${fs}px ${o.font}`, text);
      } catch {
        /* ignore */
      }
      g.font = `${fs}px ${o.font}`;
      const maxW = fw - 2 * side * 1.5;
      const tw = g.measureText(text).width;
      if (tw > maxW) {
        fs *= maxW / tw;
        g.font = `${fs}px ${o.font}`;
      }
      g.fillStyle = o.ink;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.save();
      g.translate(fw / 2, ph + side + bottom * 0.5);
      g.rotate(-0.012);
      g.globalAlpha = 0.9;
      g.fillText(text, 0, 0);
      g.restore();
    }
    // rotate + shadow onto final canvas
    const a = (o.tilt * Math.PI) / 180;
    const cos = Math.abs(Math.cos(a)), sin = Math.abs(Math.sin(a));
    const bw = fw * cos + fh * sin, bh = fw * sin + fh * cos;
    const margin = o.shadow ? unit * 0.08 : unit * 0.02;
    const out = createCanvas(bw + 2 * margin, bh + 2 * margin);
    const og = out.getContext('2d')!;
    if (o.bg === 'color') {
      og.fillStyle = o.bgColor;
      og.fillRect(0, 0, out.width, out.height);
    }
    og.translate(out.width / 2, out.height / 2);
    og.rotate(a);
    if (o.shadow) {
      og.shadowColor = 'rgba(0,0,0,0.35)';
      og.shadowBlur = unit * 0.05;
      og.shadowOffsetY = unit * 0.018;
    }
    og.imageSmoothingQuality = 'high';
    og.drawImage(frame, -fw / 2, -fh / 2);
    return out;
  },
  suffix: '-polaroid',
  previewMax: 1400,
  formats: ['png', 'jpeg', 'webp'],
  defaultFormat: 'png',
});
