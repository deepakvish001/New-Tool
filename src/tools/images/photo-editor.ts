/**
 * Photo Editor: non-destructive editing document (geometry, adjustments, filter, text & drawings)
 * rendered from the original at preview size while editing and at full size on export. Undo/redo.
 */
import {
  h,
  stack,
  panel,
  button,
  busy,
  downloadBlob,
  toast,
  formatBytes,
  baseName,
  setChildren,
  createCanvas,
  tabs,
  select,
  textarea,
  colorInput,
  checkbox,
  icon,
  type Child,
} from '../../lib/ui';
import type { ToolMount } from '../types';
import { singleImageShell } from './_a-single';
import { cropBox } from './_a-crop';
import { decodedToCanvas } from './_a-decode';
import { ctx2d, blurRGBA, encodeCanvas, toCanvas, hexToRgb, FMT, type OutFmt } from './_a-img';
import { chips, fieldRow } from './_a-ui';

// ---------------------------------------------------------------------------
// Document model
// ---------------------------------------------------------------------------
const ADJ_KEYS = ['exposure', 'brightness', 'contrast', 'highlights', 'shadows', 'saturation', 'vibrance', 'temperature', 'tint', 'hue', 'sharpen', 'blur', 'vignette', 'grain', 'fade'] as const;
type AdjKey = (typeof ADJ_KEYS)[number];
type Adjust = Record<AdjKey, number> & { mono?: number; sepia?: number };
interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface Geo {
  rot: number;
  flipH: boolean;
  flipV: boolean;
  angle: number;
  crop: Rect | null;
}
interface TextObj {
  id: number;
  type: 'text';
  x: number;
  y: number;
  text: string;
  font: string;
  size: number;
  color: string;
  bold: boolean;
  italic: boolean;
  align: 'left' | 'center' | 'right';
  stroke: number;
  strokeColor: string;
  shadow: boolean;
  bg: boolean;
  bgColor: string;
  bgOpacity: number;
  opacity: number;
}
type DrawKind = 'brush' | 'highlighter' | 'line' | 'arrow' | 'rect' | 'ellipse';
interface DrawObj {
  id: number;
  type: DrawKind;
  pts: number[];
  color: string;
  width: number;
  fill: boolean;
  opacity: number;
}
type Obj = TextObj | DrawObj;
interface Doc {
  geo: Geo;
  adj: Adjust;
  filter: string;
  filterAmt: number;
  objs: Obj[];
}

const zeroAdj = (): Adjust => Object.fromEntries(ADJ_KEYS.map((k) => [k, 0])) as Adjust;
const newDoc = (): Doc => ({ geo: { rot: 0, flipH: false, flipV: false, angle: 0, crop: null }, adj: zeroAdj(), filter: 'none', filterAmt: 100, objs: [] });

const SLIDERS: { group: string; items: [AdjKey, string, number, number][] }[] = [
  {
    group: 'Light',
    items: [
      ['exposure', 'Exposure', -100, 100],
      ['brightness', 'Brightness', -100, 100],
      ['contrast', 'Contrast', -100, 100],
      ['highlights', 'Highlights', -100, 100],
      ['shadows', 'Shadows', -100, 100],
    ],
  },
  {
    group: 'Color',
    items: [
      ['saturation', 'Saturation', -100, 100],
      ['vibrance', 'Vibrance', -100, 100],
      ['temperature', 'Temperature', -100, 100],
      ['tint', 'Tint', -100, 100],
      ['hue', 'Hue', -180, 180],
    ],
  },
  {
    group: 'Detail & effects',
    items: [
      ['sharpen', 'Sharpen', 0, 100],
      ['blur', 'Blur', 0, 100],
      ['vignette', 'Vignette', -100, 100],
      ['grain', 'Grain', 0, 100],
      ['fade', 'Fade', 0, 100],
    ],
  },
];

const FILTERS: { id: string; name: string; adj: Partial<Adjust> }[] = [
  { id: 'none', name: 'Original', adj: {} },
  { id: 'vivid', name: 'Vivid', adj: { saturation: 30, vibrance: 25, contrast: 15 } },
  { id: 'pop', name: 'Pop', adj: { saturation: 45, contrast: 28, vibrance: 20, highlights: -10 } },
  { id: 'warm', name: 'Warm', adj: { temperature: 38, saturation: 8, exposure: 4 } },
  { id: 'golden', name: 'Golden', adj: { temperature: 45, tint: -8, highlights: 12, saturation: 15, contrast: 8 } },
  { id: 'cool', name: 'Cool', adj: { temperature: -38, tint: 4, contrast: 6 } },
  { id: 'cinema', name: 'Cinema', adj: { temperature: -12, contrast: 22, saturation: -18, fade: 18, tint: 6, vignette: 25 } },
  { id: 'dramatic', name: 'Dramatic', adj: { contrast: 42, highlights: -35, shadows: 30, saturation: -12, vignette: 35, sharpen: 25 } },
  { id: 'matte', name: 'Matte', adj: { fade: 35, contrast: -12, shadows: 18, saturation: -8 } },
  { id: 'fade', name: 'Faded', adj: { fade: 50, contrast: -18, saturation: -20, exposure: 6 } },
  { id: 'vintage', name: 'Vintage', adj: { sepia: 0.35, fade: 30, vignette: 35, saturation: -25, temperature: 18, grain: 25 } },
  { id: 'lomo', name: 'Lomo', adj: { contrast: 38, saturation: 32, vignette: 65, exposure: 5 } },
  { id: 'sepia', name: 'Sepia', adj: { sepia: 1, contrast: 6 } },
  { id: 'bw', name: 'B&W', adj: { mono: 1, contrast: 18 } },
  { id: 'noir', name: 'Noir', adj: { mono: 1, contrast: 48, exposure: -8, vignette: 45, grain: 20 } },
  { id: 'softbw', name: 'Soft B&W', adj: { mono: 1, fade: 30, contrast: -10 } },
];

const FONTS = [
  { value: "'Inter Variable', system-ui, sans-serif", label: 'Sans' },
  { value: 'Georgia, "Times New Roman", serif', label: 'Serif' },
  { value: 'Impact, "Arial Black", sans-serif', label: 'Impact' },
  { value: '"Comic Sans MS", "Comic Neue", cursive', label: 'Comic' },
  { value: '"Brush Script MT", "Segoe Script", cursive', label: 'Script' },
  { value: '"Courier New", ui-monospace, monospace', label: 'Mono' },
  { value: '"Trebuchet MS", Verdana, sans-serif', label: 'Trebuchet' },
];

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------
function frameSize(g: Geo, W: number, H: number) {
  return g.rot % 2 ? { fw: H, fh: W } : { fw: W, fh: H };
}
function coverScale(fw: number, fh: number, deg: number) {
  const t = Math.abs((deg * Math.PI) / 180);
  const c = Math.cos(t);
  const s = Math.sin(t);
  return Math.max(c + (fh / fw) * s, (fw / fh) * s + c);
}
/** Source px -> frame px. */
function frameMatrix(g: Geo, W: number, H: number): DOMMatrix {
  const { fw, fh } = frameSize(g, W, H);
  const s = coverScale(fw, fh, g.angle);
  return new DOMMatrix()
    .translateSelf(fw / 2, fh / 2)
    .rotateSelf(g.rot * 90 + g.angle)
    .scaleSelf(s * (g.flipH ? -1 : 1), s * (g.flipV ? -1 : 1))
    .translateSelf(-W / 2, -H / 2);
}
function outRect(g: Geo, W: number, H: number): Rect {
  const { fw, fh } = frameSize(g, W, H);
  return g.crop ?? { x: 0, y: 0, w: fw, h: fh };
}
/** Source px -> output px. */
function outMatrix(g: Geo, W: number, H: number): DOMMatrix {
  const r = outRect(g, W, H);
  return new DOMMatrix().translateSelf(-r.x, -r.y).multiplySelf(frameMatrix(g, W, H));
}

// ---------------------------------------------------------------------------
// Pixel pipeline
// ---------------------------------------------------------------------------
function combined(doc: Doc): Adjust {
  const a: Adjust = { ...doc.adj };
  const f = FILTERS.find((x) => x.id === doc.filter);
  const k = doc.filterAmt / 100;
  if (f) for (const [key, v] of Object.entries(f.adj)) (a as any)[key] = ((a as any)[key] ?? 0) + (v as number) * k;
  return a;
}

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

function applyAdjust(c: HTMLCanvasElement, a: Adjust, unit: number) {
  const w = c.width;
  const hh = c.height;
  const g = ctx2d(c, true);
  const img = g.getImageData(0, 0, w, hh);
  const d = img.data;
  // Blur / sharpen first (radius relative to the image so preview matches export).
  const base = Math.max(w, hh);
  if (a.blur > 0) d.set(blurRGBA(d, w, hh, (a.blur / 100) * base * 0.02));
  if (a.sharpen > 0) {
    const bl = blurRGBA(d, w, hh, Math.max(1, base / 900));
    const amt = (a.sharpen / 100) * 1.6;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = d[i] + (d[i] - bl[i]) * amt;
      d[i + 1] = d[i + 1] + (d[i + 1] - bl[i + 1]) * amt;
      d[i + 2] = d[i + 2] + (d[i + 2] - bl[i + 2]) * amt;
    }
  }
  // Tone curve LUT.
  const lut = new Float32Array(256);
  const ex = Math.pow(2, (a.exposure / 100) * 1.5);
  const gam = a.brightness >= 0 ? 1 - (a.brightness / 100) * 0.55 : 1 - (a.brightness / 100) * 0.9;
  const con = a.contrast >= 0 ? 1 + (a.contrast / 100) * 1.1 : 1 + (a.contrast / 100) * 0.75;
  const fade = a.fade / 100;
  for (let v = 0; v < 256; v++) {
    let x = (v / 255) * ex;
    x = Math.pow(Math.max(0, Math.min(1, x)), gam);
    x = (x - 0.5) * con + 0.5;
    x = fade * 0.22 + x * (1 - fade * 0.32);
    lut[v] = Math.max(0, Math.min(255, x * 255));
  }
  const sat = 1 + a.saturation / 100;
  const vib = a.vibrance / 100;
  const temp = a.temperature * 0.32;
  const tint = a.tint * 0.25;
  const hi = a.highlights / 100;
  const sh = a.shadows / 100;
  const mono = Math.max(0, Math.min(1, a.mono ?? 0));
  const sepia = Math.max(0, Math.min(1, a.sepia ?? 0));
  const vig = a.vignette / 100;
  const grain = a.grain * 0.45;
  // Hue rotation matrix.
  let hm: number[] | null = null;
  if (a.hue) {
    const r = (a.hue * Math.PI) / 180;
    const cs = Math.cos(r);
    const sn = Math.sin(r);
    hm = [
      0.213 + cs * 0.787 - sn * 0.213, 0.715 - cs * 0.715 - sn * 0.715, 0.072 - cs * 0.072 + sn * 0.928,
      0.213 - cs * 0.213 + sn * 0.143, 0.715 + cs * 0.285 + sn * 0.14, 0.072 - cs * 0.072 - sn * 0.283,
      0.213 - cs * 0.213 - sn * 0.787, 0.715 - cs * 0.715 + sn * 0.715, 0.072 + cs * 0.928 + sn * 0.072,
    ];
  }
  const cx = w / 2;
  const cy = hh / 2;
  const doLight = hi !== 0 || sh !== 0;
  for (let y = 0, i = 0; y < hh; y++) {
    const dy = (y - cy) / cy;
    for (let x = 0; x < w; x++, i += 4) {
      let r = lut[d[i]];
      let gg = lut[d[i + 1]];
      let b = lut[d[i + 2]];
      if (doLight) {
        const l = (0.299 * r + 0.587 * gg + 0.114 * b) / 255;
        const delta = sh * (1 - smooth(0, 0.55, l)) * 70 + hi * smooth(0.45, 1, l) * 70;
        r += delta;
        gg += delta;
        b += delta;
      }
      if (temp || tint) {
        r += temp + tint * 0.4;
        gg -= tint;
        b += -temp + tint * 0.4;
      }
      if (hm) {
        const nr = hm[0] * r + hm[1] * gg + hm[2] * b;
        const ng = hm[3] * r + hm[4] * gg + hm[5] * b;
        const nb = hm[6] * r + hm[7] * gg + hm[8] * b;
        r = nr;
        gg = ng;
        b = nb;
      }
      if (sat !== 1 || vib) {
        const l = 0.299 * r + 0.587 * gg + 0.114 * b;
        let s = sat;
        if (vib) {
          const mx = Math.max(r, gg, b);
          const mn = Math.min(r, gg, b);
          const cs = Math.max(0, Math.min(1, (mx - mn) / 255));
          s *= 1 + vib * (1 - cs) * 1.2;
        }
        r = l + (r - l) * s;
        gg = l + (gg - l) * s;
        b = l + (b - l) * s;
      }
      if (mono) {
        const l = 0.299 * r + 0.587 * gg + 0.114 * b;
        r += (l - r) * mono;
        gg += (l - gg) * mono;
        b += (l - b) * mono;
      }
      if (sepia) {
        const sr = 0.393 * r + 0.769 * gg + 0.189 * b;
        const sg = 0.349 * r + 0.686 * gg + 0.168 * b;
        const sb = 0.272 * r + 0.534 * gg + 0.131 * b;
        r += (sr - r) * sepia;
        gg += (sg - gg) * sepia;
        b += (sb - b) * sepia;
      }
      if (vig) {
        const dx = (x - cx) / cx;
        const f = smooth(0.35, 1.25, Math.sqrt(dx * dx + dy * dy)) * Math.abs(vig);
        if (vig > 0) {
          r *= 1 - f;
          gg *= 1 - f;
          b *= 1 - f;
        } else {
          r += (255 - r) * f;
          gg += (255 - gg) * f;
          b += (255 - b) * f;
        }
      }
      if (grain) {
        const gx = Math.floor(x / unit);
        const gy = Math.floor(y / unit);
        let n = (gx * 374761393 + gy * 668265263) | 0;
        n = (n ^ (n >>> 13)) * 1274126177;
        const v = ((n ^ (n >>> 16)) & 1023) / 1023 - 0.5;
        r += v * grain;
        gg += v * grain;
        b += v * grain;
      }
      d[i] = r;
      d[i + 1] = gg;
      d[i + 2] = b;
    }
  }
  g.putImageData(img, 0, 0);
}

function isNeutral(a: Adjust) {
  return ADJ_KEYS.every((k) => !a[k]) && !a.mono && !a.sepia;
}

// ---------------------------------------------------------------------------
// Objects
// ---------------------------------------------------------------------------
function fontOf(t: TextObj) {
  return `${t.italic ? 'italic ' : ''}${t.bold ? 700 : 500} ${t.size}px ${t.font}`;
}
const measureCtx = () => ctx2d(createCanvas(1, 1));
function textBox(t: TextObj): Rect {
  const g = measureCtx();
  g.font = fontOf(t);
  const lines = t.text.split('\n');
  const tw = Math.max(1, ...lines.map((l) => g.measureText(l).width));
  const lh = t.size * 1.22;
  const pad = t.bg ? t.size * 0.35 : t.size * 0.12;
  const w = tw + pad * 2;
  const hh = lh * lines.length + pad * 2;
  return { x: t.x - w / 2, y: t.y - hh / 2, w, h: hh };
}
function rgba(hex: string, a: number) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}
function drawText(g: CanvasRenderingContext2D, t: TextObj) {
  const box = textBox(t);
  const lines = t.text.split('\n');
  const lh = t.size * 1.22;
  g.save();
  g.globalAlpha = t.opacity / 100;
  if (t.bg) {
    g.fillStyle = rgba(t.bgColor, t.bgOpacity / 100);
    const r = t.size * 0.25;
    g.beginPath();
    g.roundRect(box.x, box.y, box.w, box.h, r);
    g.fill();
  }
  g.font = fontOf(t);
  g.textBaseline = 'middle';
  g.textAlign = t.align;
  const pad = t.bg ? t.size * 0.35 : t.size * 0.12;
  const ax = t.align === 'left' ? box.x + pad : t.align === 'right' ? box.x + box.w - pad : t.x;
  lines.forEach((line, i) => {
    const y = box.y + pad + lh * (i + 0.5);
    if (t.shadow) {
      g.shadowColor = 'rgba(0,0,0,.55)';
      g.shadowBlur = t.size * 0.18;
      g.shadowOffsetY = t.size * 0.05;
    }
    if (t.stroke > 0) {
      g.lineJoin = 'round';
      g.lineWidth = t.stroke;
      g.strokeStyle = t.strokeColor;
      g.strokeText(line, ax, y);
      g.shadowColor = 'transparent';
    }
    g.fillStyle = t.color;
    g.fillText(line, ax, y);
  });
  g.restore();
}
function drawShape(g: CanvasRenderingContext2D, o: DrawObj) {
  const p = o.pts;
  if (p.length < 2) return;
  g.save();
  g.globalAlpha = o.opacity / 100;
  g.strokeStyle = o.color;
  g.fillStyle = o.color;
  g.lineWidth = o.width;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  if (o.type === 'brush' || o.type === 'highlighter') {
    if (o.type === 'highlighter') {
      g.globalAlpha = 0.38;
      g.lineCap = 'butt';
      g.globalCompositeOperation = 'multiply';
    }
    g.beginPath();
    g.moveTo(p[0], p[1]);
    if (p.length === 2) g.lineTo(p[0] + 0.01, p[1]);
    for (let i = 2; i < p.length - 2; i += 2) {
      const mx = (p[i] + p[i + 2]) / 2;
      const my = (p[i + 1] + p[i + 3]) / 2;
      g.quadraticCurveTo(p[i], p[i + 1], mx, my);
    }
    if (p.length > 2) g.lineTo(p[p.length - 2], p[p.length - 1]);
    g.stroke();
  } else {
    const [x0, y0] = p;
    const x1 = p[p.length - 2];
    const y1 = p[p.length - 1];
    if (o.type === 'line' || o.type === 'arrow') {
      const ang = Math.atan2(y1 - y0, x1 - x0);
      const head = Math.max(10, o.width * 3.5);
      const ex = o.type === 'arrow' ? x1 - Math.cos(ang) * head * 0.6 : x1;
      const ey = o.type === 'arrow' ? y1 - Math.sin(ang) * head * 0.6 : y1;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(ex, ey);
      g.stroke();
      if (o.type === 'arrow') {
        g.beginPath();
        g.moveTo(x1, y1);
        g.lineTo(x1 - head * Math.cos(ang - 0.45), y1 - head * Math.sin(ang - 0.45));
        g.lineTo(x1 - head * Math.cos(ang + 0.45), y1 - head * Math.sin(ang + 0.45));
        g.closePath();
        g.fill();
      }
    } else {
      const x = Math.min(x0, x1);
      const y = Math.min(y0, y1);
      const w = Math.abs(x1 - x0);
      const hh = Math.abs(y1 - y0);
      g.beginPath();
      if (o.type === 'rect') g.rect(x, y, w, hh);
      else g.ellipse(x + w / 2, y + hh / 2, w / 2, hh / 2, 0, 0, Math.PI * 2);
      if (o.fill) g.fill();
      else g.stroke();
    }
  }
  g.restore();
}
function drawObjects(g: CanvasRenderingContext2D, objs: Obj[]) {
  for (const o of objs) if (o.type === 'text') drawText(g, o);
  else drawShape(g, o);
}
function mapObjects(objs: Obj[], m: DOMMatrix) {
  const tp = (x: number, y: number) => {
    const p = m.transformPoint(new DOMPoint(x, y));
    return [p.x, p.y];
  };
  for (const o of objs) {
    if (o.type === 'text') [o.x, o.y] = tp(o.x, o.y);
    else for (let i = 0; i < o.pts.length; i += 2) [o.pts[i], o.pts[i + 1]] = tp(o.pts[i], o.pts[i + 1]);
  }
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
/** Render geometry + adjustments at scale p (output px * p). src is the source drawn at q × full size. */
function renderBase(doc: Doc, src: HTMLCanvasElement, q: number, W: number, H: number, p: number, noCrop = false): HTMLCanvasElement {
  const geo = noCrop ? { ...doc.geo, crop: null } : doc.geo;
  const r = outRect(geo, W, H);
  const c = createCanvas(Math.max(1, Math.round(r.w * p)), Math.max(1, Math.round(r.h * p)));
  const g = ctx2d(c, true);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  const m = new DOMMatrix().scaleSelf(p, p).multiplySelf(outMatrix(geo, W, H)).scaleSelf(1 / q, 1 / q);
  g.setTransform(m);
  g.drawImage(src, 0, 0);
  g.setTransform(1, 0, 0, 1, 0, 0);
  const a = combined(doc);
  if (!isNeutral(a)) applyAdjust(c, a, Math.max(1, p * Math.max(W, H) / 1500));
  return c;
}

// ---------------------------------------------------------------------------
// UI helpers
// ---------------------------------------------------------------------------
function sliderRow(label: string, min: number, max: number, value: number, onInput: (v: number) => void, onCommit: () => void, step = 1) {
  const val = h('span', { class: 'tk-val' }, String(value));
  const inp = h('input', { type: 'range', class: 'tk-range', min, max, step, style: 'height:28px' });
  inp.value = String(value);
  inp.addEventListener('input', () => {
    val.textContent = inp.value;
    onInput(Number(inp.value));
  });
  inp.addEventListener('change', onCommit);
  const lab = h('label', { class: 'tk-label', title: 'Double-click to reset' }, h('span', null, label), val);
  const el = h('div', { class: 'tk-field', style: 'gap:0' }, lab, inp);
  lab.addEventListener('dblclick', () => {
    inp.value = '0';
    val.textContent = '0';
    onInput(0);
    onCommit();
  });
  return {
    el,
    set(v: number) {
      inp.value = String(v);
      val.textContent = String(Math.round(v * 10) / 10);
    },
  };
}

// ---------------------------------------------------------------------------
// Mount
// ---------------------------------------------------------------------------
const mount: ToolMount = (root, ctx) => {
  let doc: Doc = newDoc();
  let full: HTMLCanvasElement | null = null;
  let prevSrc: HTMLCanvasElement | null = null;
  let q = 1;
  let W = 1;
  let H = 1;
  let file: File | null = null;
  let mode = 'adjust';
  let selected: number | null = null;
  let nextId = 1;
  const history: string[] = [];
  let hIndex = -1;

  // ----- display -----------------------------------------------------------
  const display = createCanvas(1, 1);
  display.style.touchAction = 'none';
  display.style.maxWidth = '100%';
  display.style.display = 'block';
  display.style.boxShadow = '0 2px 14px rgba(0,0,0,.18)';
  const stage = h('div', { class: 'ia-stage', style: 'min-height:clamp(240px,50vh,420px)' }, display);
  const crop = cropBox();
  const cropWrap = h('div', null, crop.el);
  cropWrap.hidden = true;
  const sizeInfo = h('span', { class: 'ia-mini' });

  let previewScale = 1;
  let baseCache: { key: string; c: HTMLCanvasElement } | null = null;
  const PREVIEW_MAX = 1600;

  function previewP() {
    const r = outRect(doc.geo, W, H);
    return Math.min(1, PREVIEW_MAX / Math.max(r.w, r.h));
  }
  function baseKey(p: number) {
    return JSON.stringify([doc.geo, doc.adj, doc.filter, doc.filterAmt, p]);
  }
  function getBase(): HTMLCanvasElement {
    const p = previewP();
    const key = baseKey(p);
    if (!baseCache || baseCache.key !== key) baseCache = { key, c: renderBase(doc, prevSrc!, q, W, H, p) };
    previewScale = p;
    return baseCache.c;
  }

  let rafPending = false;
  let comparing = false;
  function draw() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      rafPending = false;
      paint();
    });
  }
  function paint() {
    if (!prevSrc) return;
    if (comparing) {
      const c = toCanvas(prevSrc);
      display.width = c.width;
      display.height = c.height;
      ctx2d(display).drawImage(c, 0, 0);
      fitDisplay();
      return;
    }
    const base = getBase();
    if (display.width !== base.width || display.height !== base.height) {
      display.width = base.width;
      display.height = base.height;
    }
    const g = ctx2d(display);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, display.width, display.height);
    g.drawImage(base, 0, 0);
    g.setTransform(previewScale, 0, 0, previewScale, 0, 0);
    drawObjects(g, doc.objs);
    if (draft) drawShape(g, draft);
    const sel = doc.objs.find((o) => o.id === selected);
    if (sel && sel.type === 'text' && mode === 'text') {
      const b = textBox(sel);
      g.save();
      g.setLineDash([6 / previewScale, 4 / previewScale]);
      g.lineWidth = 1.5 / previewScale;
      g.strokeStyle = '#ffffff';
      g.strokeRect(b.x, b.y, b.w, b.h);
      g.strokeStyle = '#6d5efc';
      g.lineDashOffset = 5 / previewScale;
      g.strokeRect(b.x, b.y, b.w, b.h);
      g.restore();
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    fitDisplay();
    const r = outRect(doc.geo, W, H);
    sizeInfo.textContent = `${Math.round(r.w)} × ${Math.round(r.h)} px`;
  }
  function fitDisplay() {
    const availW = Math.max(200, stage.clientWidth - 34);
    const availH = Math.max(280, Math.min(window.innerHeight * 0.7, 760));
    const s = Math.min(availW / display.width, availH / display.height, 3);
    display.style.width = Math.round(display.width * s) + 'px';
    display.style.height = Math.round(display.height * s) + 'px';
  }
  const ro = new ResizeObserver(() => prevSrc && fitDisplay());
  ro.observe(stage);

  // ----- history -------------------------------------------------------------
  function commit() {
    const s = JSON.stringify(doc);
    if (history[hIndex] === s) return;
    history.splice(hIndex + 1);
    history.push(s);
    if (history.length > 120) history.shift();
    hIndex = history.length - 1;
    syncHistoryButtons();
  }
  function restore(i: number) {
    if (i < 0 || i >= history.length) return;
    hIndex = i;
    doc = JSON.parse(history[i]);
    if (selected !== null && !doc.objs.some((o) => o.id === selected)) selected = null;
    syncControls();
    syncHistoryButtons();
    if (mode === 'crop') enterCrop();
    draw();
  }
  const undoBtn = button('', { size: 'sm', icon: 'undo-2', title: 'Undo (Ctrl+Z)', onClick: () => restore(hIndex - 1) });
  const redoBtn = button('', { size: 'sm', icon: 'redo-2', title: 'Redo (Ctrl+Y)', onClick: () => restore(hIndex + 1) });
  function syncHistoryButtons() {
    undoBtn.disabled = hIndex <= 0;
    redoBtn.disabled = hIndex >= history.length - 1;
  }
  const compareBtn = button('Compare', { size: 'sm', icon: 'eye', title: 'Hold to see the original' });
  const startCmp = (e: Event) => {
    e.preventDefault();
    comparing = true;
    paint();
  };
  const endCmp = () => {
    if (!comparing) return;
    comparing = false;
    paint();
  };
  compareBtn.addEventListener('pointerdown', startCmp);
  compareBtn.addEventListener('pointerup', endCmp);
  compareBtn.addEventListener('pointerleave', endCmp);
  const resetBtn = button('Reset all', {
    size: 'sm',
    variant: 'ghost',
    icon: 'refresh-cw',
    onClick: () => {
      doc = newDoc();
      selected = null;
      syncControls();
      commit();
      if (mode === 'crop') enterCrop();
      draw();
    },
  });

  // ----- adjust tab ----------------------------------------------------------
  const sliders: Partial<Record<AdjKey, ReturnType<typeof sliderRow>>> = {};
  const adjustPane = h(
    'div',
    { class: 'tk-col', style: 'gap:10px' },
    SLIDERS.map((grp) =>
      h(
        'div',
        { class: 'tk-col', style: 'gap:4px' },
        h('div', { class: 'tk-label', style: 'color:var(--text);margin-top:4px' }, grp.group),
        grp.items.map(([k, label, min, max]) => {
          const s = sliderRow(label, min, max, 0, (v) => {
            doc.adj[k] = v;
            draw();
          }, commit);
          sliders[k] = s;
          return s.el;
        }),
      ),
    ),
    button('Reset adjustments', {
      size: 'sm',
      variant: 'ghost',
      icon: 'refresh-cw',
      onClick: () => {
        doc.adj = zeroAdj();
        syncControls();
        commit();
        draw();
      },
    }),
  );

  // ----- filters tab -----------------------------------------------------------
  const filterGrid = h('div', { class: 'ia-gallery', style: 'grid-template-columns:repeat(3,minmax(0,1fr));gap:8px' });
  const amtSlider = sliderRow('Strength', 0, 100, 100, (v) => {
    doc.filterAmt = v;
    draw();
  }, commit);
  function renderFilterThumbs() {
    if (!prevSrc) return;
    const thumbDoc = { ...doc, adj: zeroAdj(), objs: [] as Obj[] };
    const r = outRect(doc.geo, W, H);
    const p = Math.min(1, 150 / Math.max(r.w, r.h));
    const baseThumb = renderBase({ ...thumbDoc, filter: 'none' }, prevSrc, q, W, H, p);
    setChildren(
      filterGrid,
      FILTERS.map((f) => {
        const c = toCanvas(baseThumb);
        const a = combined({ ...thumbDoc, filter: f.id, filterAmt: 100 });
        if (!isNeutral(a)) applyAdjust(c, a, 1);
        c.style.width = '100%';
        c.style.height = '100%';
        c.style.objectFit = 'cover';
        return h(
          'div',
          {
            class: 'ia-tile',
            'aria-selected': String(doc.filter === f.id),
            style: 'cursor:pointer',
            onClick: () => {
              doc.filter = f.id;
              if (f.id !== 'none' && doc.filterAmt === 0) doc.filterAmt = 100;
              syncControls();
              commit();
              draw();
              filterGrid.querySelectorAll('.ia-tile').forEach((t, i) => t.setAttribute('aria-selected', String(FILTERS[i].id === doc.filter)));
            },
          },
          h('div', { class: 'ia-tile-img', style: 'aspect-ratio:1' }, c),
          h('div', { class: 'ia-tile-cap', style: 'justify-content:center;font-weight:600' }, f.name),
        );
      }),
    );
  }
  const filterPane = h('div', { class: 'tk-col', style: 'gap:10px' }, filterGrid, amtSlider.el);

  // ----- crop tab -------------------------------------------------------------
  const RATIOS = [
    { value: 'free', label: 'Free' },
    { value: 'orig', label: 'Original' },
    { value: '1', label: '1:1' },
    { value: '0.8', label: '4:5' },
    { value: '1.5', label: '3:2' },
    { value: '1.3333', label: '4:3' },
    { value: '1.7778', label: '16:9' },
    { value: '0.5625', label: '9:16' },
  ];
  const ratioChips = chips(RATIOS, {
    value: 'free',
    onChange: (v) => {
      const { fw, fh } = frameSize(doc.geo, W, H);
      crop.setAspect(v === 'free' ? null : v === 'orig' ? fw / fh : Number(v));
    },
  });
  const straighten = sliderRow('Straighten', -45, 45, 0, (v) => {
    changeGeo((g) => {
      g.angle = v;
    }, false);
  }, commit, 0.5);
  function changeGeo(fn: (g: Geo) => void, doCommit = true, cropMap?: (r: Rect, fw: number, fh: number) => Rect) {
    const before = outMatrix(doc.geo, W, H);
    const old = frameSize(doc.geo, W, H);
    const g: Geo = JSON.parse(JSON.stringify(doc.geo));
    fn(g);
    if (cropMap && g.crop) g.crop = cropMap(g.crop, old.fw, old.fh);
    // keep crop inside the frame
    const nf = frameSize(g, W, H);
    if (g.crop) {
      const c = g.crop;
      c.w = Math.min(c.w, nf.fw);
      c.h = Math.min(c.h, nf.fh);
      c.x = Math.max(0, Math.min(nf.fw - c.w, c.x));
      c.y = Math.max(0, Math.min(nf.fh - c.h, c.y));
    }
    doc.geo = g;
    const after = outMatrix(doc.geo, W, H);
    mapObjects(doc.objs, after.multiply(before.inverse()));
    if (doCommit) commit();
    if (mode === 'crop') enterCrop();
    draw();
  }
  const rotL = () => changeGeo((g) => (g.rot = (g.rot + 3) % 4), true, (r, fw) => ({ x: r.y, y: fw - (r.x + r.w), w: r.h, h: r.w }));
  const rotR = () => changeGeo((g) => (g.rot = (g.rot + 1) % 4), true, (r, _fw, fh) => ({ x: fh - (r.y + r.h), y: r.x, w: r.h, h: r.w }));
  const flipH = () =>
    changeGeo((g) => {
      g.rot = (4 - g.rot) % 4;
      g.angle = -g.angle;
      g.flipH = !g.flipH;
    }, true, (r, fw) => ({ ...r, x: fw - r.x - r.w }));
  const flipV = () =>
    changeGeo((g) => {
      g.rot = (4 - g.rot) % 4;
      g.angle = -g.angle;
      g.flipV = !g.flipV;
    }, true, (r, _fw, fh) => ({ ...r, y: fh - r.y - r.h }));
  let cropSilent = false;
  crop.onChange((r, final) => {
    if (mode !== 'crop' || !final || cropSilent) return;
    const { fw, fh } = frameSize(doc.geo, W, H);
    const full = r.x <= 0 && r.y <= 0 && r.w >= fw - 0.5 && r.h >= fh - 0.5;
    const next = full ? null : { x: r.x, y: r.y, w: r.w, h: r.h };
    if (JSON.stringify(next) === JSON.stringify(doc.geo.crop)) return;
    changeGeo((g) => (g.crop = next));
  });
  function enterCrop() {
    if (!prevSrc) return;
    const { fw, fh } = frameSize(doc.geo, W, H);
    const p = Math.min(1, PREVIEW_MAX / Math.max(fw, fh));
    const frame = renderBase(doc, prevSrc, q, W, H, p, true);
    cropSilent = true;
    crop.setImage(frame, fw, fh);
    const v = ratioChips.value;
    crop.setAspect(v === 'free' ? null : v === 'orig' ? fw / fh : Number(v));
    if (doc.geo.crop) crop.set(doc.geo.crop, false);
    cropSilent = false;
    requestAnimationFrame(() => crop.layout());
  }
  const cropPane = h(
    'div',
    { class: 'tk-col', style: 'gap:10px' },
    fieldRow('Aspect ratio', ratioChips),
    h(
      'div',
      { class: 'tk-row' },
      button('', { size: 'sm', icon: 'rotate-ccw', title: 'Rotate left', onClick: rotL }),
      button('', { size: 'sm', icon: 'rotate-cw', title: 'Rotate right', onClick: rotR }),
      button('', { size: 'sm', icon: 'arrow-left-right', title: 'Flip horizontally', onClick: flipH }),
      button('', { size: 'sm', icon: 'arrow-up-down', title: 'Flip vertically', onClick: flipV }),
    ),
    straighten.el,
    button('Remove crop', {
      size: 'sm',
      variant: 'ghost',
      icon: 'x',
      onClick: () => {
        changeGeo((g) => (g.crop = null));
      },
    }),
    h('div', { class: 'tk-hint' }, 'Drag the box to crop. The straighten slider zooms in slightly so no empty corners appear.'),
  );

  // ----- text tab -------------------------------------------------------------
  const textDefaults = { font: FONTS[0].value, color: '#ffffff', bold: true, italic: false, stroke: 0, strokeColor: '#000000', shadow: true, bg: false, bgColor: '#000000', bgOpacity: 60, opacity: 100, align: 'center' as const };
  const tText = textarea({ rows: 3, placeholder: 'Your text' });
  tText.style.minHeight = '0';
  const tFont = select(FONTS, { value: FONTS[0].value });
  const tSize = sliderRow('Size', 8, 400, 64, (v) => updateText((t) => (t.size = v)), commit);
  const tColor = colorInput({ value: '#ffffff', onInput: () => updateText((t) => (t.color = tColor.value)) });
  const tBold = checkbox('Bold', { checked: true, onChange: (v) => updateText((t) => (t.bold = v), true) });
  const tItalic = checkbox('Italic', { checked: false, onChange: (v) => updateText((t) => (t.italic = v), true) });
  const tShadow = checkbox('Shadow', { checked: true, onChange: (v) => updateText((t) => (t.shadow = v), true) });
  const tStroke = sliderRow('Outline', 0, 40, 0, (v) => updateText((t) => (t.stroke = v)), commit);
  const tStrokeColor = colorInput({ value: '#000000', onInput: () => updateText((t) => (t.strokeColor = tStrokeColor.value)) });
  const tBg = checkbox('Background box', { checked: false, onChange: (v) => updateText((t) => (t.bg = v), true) });
  const tBgColor = colorInput({ value: '#000000', onInput: () => updateText((t) => (t.bgColor = tBgColor.value)) });
  const tOpacity = sliderRow('Opacity', 5, 100, 100, (v) => updateText((t) => (t.opacity = v)), commit);
  const tAlign = chips(
    [
      { value: 'left', label: 'Left' },
      { value: 'center', label: 'Center' },
      { value: 'right', label: 'Right' },
    ],
    { value: 'center', onChange: (v) => updateText((t) => (t.align = v as TextObj['align']), true) },
  );
  tText.addEventListener('input', () => updateText((t) => (t.text = tText.value || ' ')));
  tText.addEventListener('change', commit);
  tFont.addEventListener('change', () => updateText((t) => (t.font = tFont.value), true));
  [tColor, tStrokeColor, tBgColor].forEach((c) => c.addEventListener('change', commit));

  function selText(): TextObj | null {
    const o = doc.objs.find((x) => x.id === selected);
    return o && o.type === 'text' ? o : null;
  }
  function updateText(fn: (t: TextObj) => void, doCommit = false) {
    const t = selText();
    if (!t) return;
    fn(t);
    draw();
    if (doCommit) commit();
  }
  function addText(x?: number, y?: number) {
    if (!prevSrc) return;
    const r = outRect(doc.geo, W, H);
    const t: TextObj = {
      id: nextId++,
      type: 'text',
      x: x ?? r.w / 2,
      y: y ?? r.h / 2,
      text: 'Your text',
      size: Math.max(16, Math.round(Math.max(r.w, r.h) / 14)),
      ...textDefaults,
    };
    doc.objs.push(t);
    selected = t.id;
    syncTextControls();
    commit();
    draw();
    tText.focus();
    tText.select();
  }
  function syncTextControls() {
    const t = selText();
    textProps.hidden = !t;
    textEmpty.hidden = !!t;
    if (!t) return;
    tText.value = t.text;
    tFont.value = t.font;
    const sizeInput = tSize.el.querySelector('input')!;
    sizeInput.max = String(Math.max(400, Math.round(t.size * 1.5)));
    tSize.set(t.size);
    tColor.value = t.color;
    tBold.input.checked = t.bold;
    tItalic.input.checked = t.italic;
    tShadow.input.checked = t.shadow;
    tStroke.set(t.stroke);
    tStrokeColor.value = t.strokeColor;
    tBg.input.checked = t.bg;
    tBgColor.value = t.bgColor;
    tOpacity.set(t.opacity);
    tAlign.value = t.align;
  }
  const textEmpty = h('div', { class: 'tk-hint' }, 'Click "Add text", or double-click the photo where you want it. Drag text on the photo to move it.');
  const textProps = h(
    'div',
    { class: 'tk-col', style: 'gap:8px' },
    tText,
    fieldRow('Font', tFont),
    tSize.el,
    fieldRow('Color', tColor),
    h('div', { class: 'tk-row' }, tBold, tItalic, tShadow),
    fieldRow('Align', tAlign),
    tStroke.el,
    fieldRow('Outline color', tStrokeColor),
    tBg,
    fieldRow('Box color', tBgColor),
    tOpacity.el,
    h(
      'div',
      { class: 'tk-row' },
      button('Duplicate', {
        size: 'sm',
        icon: 'copy',
        onClick: () => {
          const t = selText();
          if (!t) return;
          const c: TextObj = { ...t, id: nextId++, x: t.x + t.size * 0.6, y: t.y + t.size * 0.6 };
          doc.objs.push(c);
          selected = c.id;
          syncTextControls();
          commit();
          draw();
        },
      }),
      button('Delete', { size: 'sm', variant: 'danger', icon: 'trash', onClick: () => deleteSelected() }),
    ),
  );
  textProps.hidden = true;
  function deleteSelected() {
    if (selected === null) return;
    doc.objs = doc.objs.filter((o) => o.id !== selected);
    selected = null;
    syncTextControls();
    commit();
    draw();
  }
  const textPane = h('div', { class: 'tk-col', style: 'gap:10px' }, button('Add text', { variant: 'primary', icon: 'type', onClick: () => addText() }), textEmpty, textProps);

  // ----- draw tab -------------------------------------------------------------
  let drawKind: DrawKind = 'brush';
  const dColor = colorInput({ value: '#ff3b30' });
  let dWidth = 8;
  const dWidthRow = sliderRow('Size', 1, 120, 8, (v) => (dWidth = v), () => {});
  let dOpacity = 100;
  const dOpacityRow = sliderRow('Opacity', 10, 100, 100, (v) => (dOpacity = v), () => {});
  const dFill = checkbox('Filled shape', { checked: false });
  const kindChips = chips(
    [
      { value: 'brush', label: 'Brush' },
      { value: 'highlighter', label: 'Highlighter' },
      { value: 'line', label: 'Line' },
      { value: 'arrow', label: 'Arrow' },
      { value: 'rect', label: 'Rectangle' },
      { value: 'ellipse', label: 'Ellipse' },
    ],
    { value: 'brush', onChange: (v) => (drawKind = v as DrawKind) },
  );
  const drawPane = h(
    'div',
    { class: 'tk-col', style: 'gap:10px' },
    fieldRow('Tool', kindChips),
    fieldRow('Color', dColor),
    dWidthRow.el,
    dOpacityRow.el,
    dFill,
    h(
      'div',
      { class: 'tk-row' },
      button('Remove drawings', {
        size: 'sm',
        variant: 'ghost',
        icon: 'eraser',
        onClick: () => {
          const n = doc.objs.length;
          doc.objs = doc.objs.filter((o) => o.type === 'text');
          if (doc.objs.length !== n) {
            commit();
            draw();
          }
        },
      }),
    ),
    h('div', { class: 'tk-hint' }, 'Draw on the photo. Sizes are in pixels of the full-size image. Use Undo to remove the last stroke.'),
  );

  // ----- pointer on display ------------------------------------------------------
  let draft: DrawObj | null = null;
  let dragText: { id: number; dx: number; dy: number; moved: boolean } | null = null;
  const toOut = (e: PointerEvent | MouseEvent) => {
    const r = display.getBoundingClientRect();
    const o = outRect(doc.geo, W, H);
    return { x: ((e.clientX - r.left) / r.width) * o.w, y: ((e.clientY - r.top) / r.height) * o.h };
  };
  function hitText(x: number, y: number): TextObj | null {
    for (let i = doc.objs.length - 1; i >= 0; i--) {
      const o = doc.objs[i];
      if (o.type !== 'text') continue;
      const b = textBox(o);
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return o;
    }
    return null;
  }
  display.addEventListener('pointerdown', (e) => {
    if (!prevSrc || comparing) return;
    const p = toOut(e);
    if (mode === 'draw') {
      display.setPointerCapture(e.pointerId);
      const base = Math.max(1, Math.round(dWidth));
      draft = { id: nextId++, type: drawKind, pts: [p.x, p.y], color: dColor.value, width: base, fill: dFill.input.checked, opacity: dOpacity };
      draw();
      return;
    }
    const t = hitText(p.x, p.y);
    if (t) {
      if (mode !== 'text') setMode('text');
      selected = t.id;
      syncTextControls();
      dragText = { id: t.id, dx: p.x - t.x, dy: p.y - t.y, moved: false };
      display.setPointerCapture(e.pointerId);
      draw();
    } else if (mode === 'text') {
      selected = null;
      syncTextControls();
      draw();
    }
  });
  display.addEventListener('pointermove', (e) => {
    const p = toOut(e);
    if (draft) {
      if (draft.type === 'brush' || draft.type === 'highlighter') draft.pts.push(p.x, p.y);
      else draft.pts = [draft.pts[0], draft.pts[1], p.x, p.y];
      draw();
    } else if (dragText) {
      const t = doc.objs.find((o) => o.id === dragText!.id) as TextObj | undefined;
      if (!t) return;
      t.x = p.x - dragText.dx;
      t.y = p.y - dragText.dy;
      dragText.moved = true;
      draw();
    } else if (mode === 'text' || mode === 'adjust' || mode === 'filters') {
      display.style.cursor = hitText(p.x, p.y) ? 'move' : mode === 'text' ? 'text' : 'default';
    } else if (mode === 'draw') display.style.cursor = 'crosshair';
  });
  const up = () => {
    if (draft) {
      if (draft.pts.length >= 4 || draft.type === 'brush') doc.objs.push(draft);
      draft = null;
      commit();
      draw();
    }
    if (dragText) {
      if (dragText.moved) commit();
      dragText = null;
    }
  };
  display.addEventListener('pointerup', up);
  display.addEventListener('pointercancel', up);
  display.addEventListener('dblclick', (e) => {
    if (mode !== 'text' || hitText(toOut(e).x, toOut(e).y)) return;
    const p = toOut(e);
    addText(p.x, p.y);
  });

  // ----- keyboard -----------------------------------------------------------------
  const onKey = (e: KeyboardEvent) => {
    if (!prevSrc || !root.isConnected) return;
    const tgt = e.target as HTMLElement;
    const typing = tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA' || tgt.isContentEditable);
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'z' && !typing) {
      e.preventDefault();
      restore(e.shiftKey ? hIndex + 1 : hIndex - 1);
    } else if (mod && e.key.toLowerCase() === 'y' && !typing) {
      e.preventDefault();
      restore(hIndex + 1);
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && !typing && selected !== null && mode === 'text') {
      e.preventDefault();
      deleteSelected();
    }
  };
  document.addEventListener('keydown', onKey);
  ctx.signal.addEventListener('abort', () => document.removeEventListener('keydown', onKey));

  // ----- export -------------------------------------------------------------------
  const fmtSel = select(
    [
      { value: 'jpeg', label: 'JPG' },
      { value: 'png', label: 'PNG' },
      { value: 'webp', label: 'WebP' },
    ],
    { value: 'jpeg' },
  );
  const qRow = sliderRow('Quality', 10, 100, 92, () => {}, () => {});
  const scaleSel = select(
    [
      { value: '1', label: 'Full size' },
      { value: '0.75', label: '75%' },
      { value: '0.5', label: '50%' },
      { value: '0.25', label: '25%' },
      { value: '2048', label: 'Max 2048 px' },
      { value: '1080', label: 'Max 1080 px' },
    ],
    { value: '1' },
  );
  fmtSel.addEventListener('change', () => (qRow.el.hidden = fmtSel.value === 'png'));
  async function exportImage() {
    if (!full || !file) return;
    const r = outRect(doc.geo, W, H);
    const sv = Number(scaleSel.value);
    const p = sv > 4 ? Math.min(1, sv / Math.max(r.w, r.h)) : sv;
    const c = renderBase(doc, full, 1, W, H, p);
    const g = ctx2d(c);
    g.setTransform(p, 0, 0, p, 0, 0);
    drawObjects(g, doc.objs);
    g.setTransform(1, 0, 0, 1, 0, 0);
    const qv = Number((qRow.el.querySelector('input') as HTMLInputElement).value) / 100;
    const enc = await encodeCanvas(c, fmtSel.value as OutFmt, qv);
    const name = `${baseName(file.name)}-edited.${FMT[enc.fmt].ext}`;
    downloadBlob(enc.blob, name);
    toast(`Saved ${name} · ${c.width} × ${c.height} · ${formatBytes(enc.blob.size)}`);
  }
  const dl = button('Download', { variant: 'primary', icon: 'download', onClick: () => busy(dl, exportImage, 'Rendering…') });
  const exportPanel = panel('Export', h('div', { class: 'tk-col', style: 'gap:8px' }, fieldRow('Format', fmtSel), qRow.el, fieldRow('Size', scaleSel), dl));

  // ----- tabs ---------------------------------------------------------------------
  const panes: Record<string, HTMLElement> = { adjust: adjustPane, filters: filterPane, crop: cropPane, text: textPane, draw: drawPane };
  const paneBox = h('div', { style: 'margin-top:12px' });
  const tabBar = tabs(
    [
      { id: 'adjust', label: 'Adjust' },
      { id: 'filters', label: 'Filters' },
      { id: 'crop', label: 'Crop' },
      { id: 'text', label: 'Text' },
      { id: 'draw', label: 'Draw' },
    ],
    { value: 'adjust', onChange: (id) => setMode(id) },
  );
  function setMode(m: string) {
    mode = m;
    tabBar.value = m;
    setChildren(paneBox, panes[m]);
    stage.hidden = m === 'crop';
    cropWrap.hidden = m !== 'crop';
    if (m === 'crop') enterCrop();
    if (m === 'filters') renderFilterThumbs();
    if (m !== 'text') {
      selected = null;
      syncTextControls();
    }
    display.style.cursor = m === 'draw' ? 'crosshair' : 'default';
    draw();
  }
  setChildren(paneBox, adjustPane);

  function syncControls() {
    for (const k of ADJ_KEYS) sliders[k]?.set(doc.adj[k]);
    amtSlider.set(doc.filterAmt);
    straighten.set(doc.geo.angle);
    filterGrid.querySelectorAll('.ia-tile').forEach((t, i) => t.setAttribute('aria-selected', String(FILTERS[i]?.id === doc.filter)));
    syncTextControls();
  }

  const toolbar = h('div', { class: 'tk-row' }, undoBtn, redoBtn, h('span', { class: 'ia-sep' }), compareBtn, resetBtn, h('span', { style: 'flex:1' }), sizeInfo);
  const side = h('div', { class: 'tk-col' }, panel(null, tabBar, paneBox), exportPanel);
  const main = panel(null, toolbar, h('div', { style: 'margin-top:10px' }, stage, cropWrap), h('div', { class: 'tk-hint', style: 'margin-top:8px' }, h('span', { class: 'ia-kbd' }, 'Ctrl+Z'), ' undo · ', h('span', { class: 'ia-kbd' }, 'Ctrl+Y'), ' redo · hold ', icon('eye'), ' Compare to see the original'));
  const shell = singleImageShell(ctx, {
    label: 'Drop a photo to start editing',
    workspace: [h('div', { class: 'tk-side ia-main-first' }, side, main) as Child],
    onLoad: (dec, f) => {
      file = f;
      full = decodedToCanvas(dec);
      W = full.width;
      H = full.height;
      q = Math.min(1, 2000 / Math.max(W, H));
      prevSrc = q < 1 ? toCanvas(full, W * q, H * q) : full;
      doc = newDoc();
      selected = null;
      history.length = 0;
      hIndex = -1;
      baseCache = null;
      commit();
      syncControls();
      setMode(mode);
      requestAnimationFrame(() => paint());
    },
  });
  syncHistoryButtons();
  root.append(stack(shell.drop, shell.workspace));
};

export default mount;
