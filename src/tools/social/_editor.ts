/**
 * Canvas template editor shared by the social image tools (social-image-maker, the platform
 * image makers and the Open Graph image maker). Designs are resolution independent: positions
 * are fractions of the canvas, sizes are "units" where 1 unit = 1px at a 1000px short side.
 */
import type { ToolContext } from '../types';
import { h, panel, stack, sideLayout, setChildren, button, select, segmented, checkbox, field, busy, downloadBlob, canvasToBlob, createCanvas, toast, pickFiles, loadImage, icon, canEncode, type Child, withFilter } from '../../lib/ui';
import { renderOptions, type OptionSpec } from '../../lib/options';
import { ensureStyles } from '../design/_css';
import { paintGradient, defaultGradient, GRADIENT_PRESETS, gradientCss, type Gradient } from '../design/_gradient';
import { parseColor, toHex } from '../design/_color';
import { SIZES, sizeById, type PlatformSize } from './_platforms';

// ---------------------------------------------------------------------------
// Model
// ---------------------------------------------------------------------------
export const FONTS: { value: string; label: string; stack: string }[] = [
  { value: 'inter', label: 'Inter (sans)', stack: "'Inter Variable', Inter, system-ui, sans-serif" },
  { value: 'system', label: 'System UI', stack: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" },
  { value: 'serif', label: 'Serif (Georgia)', stack: "Georgia, 'Times New Roman', serif" },
  { value: 'heavy', label: 'Heavy (Arial Black)', stack: "'Arial Black', 'Helvetica Neue', Impact, sans-serif" },
  { value: 'condensed', label: 'Condensed', stack: "'Arial Narrow', 'Roboto Condensed', 'Helvetica Neue', sans-serif" },
  { value: 'mono', label: 'Monospace', stack: "'JetBrains Mono Variable', ui-monospace, Menlo, monospace" },
  { value: 'hand', label: 'Handwritten', stack: "'Segoe Print', 'Bradley Hand', 'Marker Felt', 'Comic Neue', cursive" },
];
const fontStack = (v: string) => (FONTS.find((f) => f.value === v) ?? FONTS[0]).stack;

interface Base {
  id: number;
  x: number;
  y: number;
  opacity: number;
}
export interface TextLayer extends Base {
  kind: 'text';
  text: string;
  font: string;
  weight: string;
  size: number;
  color: string;
  align: 'left' | 'center' | 'right';
  maxW: number;
  lh: number;
  upper: boolean;
  spacing: number;
  italic: boolean;
  shadow: boolean;
  box: 'none' | 'box' | 'pill';
  boxColor: string;
}
export interface ImageLayer extends Base {
  kind: 'image';
  img: HTMLImageElement | null;
  w: number;
  radius: number;
  border: number;
  borderColor: string;
}
export interface ShapeLayer extends Base {
  kind: 'shape';
  shape: 'rect' | 'circle' | 'line';
  w: number;
  hgt: number;
  color: string;
  radius: number;
}
export type Layer = TextLayer | ImageLayer | ShapeLayer;
export interface Bg {
  type: 'solid' | 'gradient' | 'image';
  color: string;
  g1: string;
  g2: string;
  g3: string;
  three: boolean;
  angle: number;
  img: HTMLImageElement | null;
  zoom: number;
  px: number;
  py: number;
  blur: number;
  overlay: string;
  overlayOpacity: number;
  overlayStyle: 'flat' | 'bottom' | 'top';
}

let nextId = 1;
const T = (p: Partial<TextLayer>): TextLayer => ({
  id: nextId++,
  kind: 'text',
  x: 0.5,
  y: 0.4,
  opacity: 100,
  text: 'Your text',
  font: 'inter',
  weight: '700',
  size: 80,
  color: '#ffffff',
  align: 'center',
  maxW: 0.84,
  lh: 1.15,
  upper: false,
  spacing: 0,
  italic: false,
  shadow: false,
  box: 'none',
  boxColor: '#ffffff33',
  ...p,
});
const S = (p: Partial<ShapeLayer>): ShapeLayer => ({ id: nextId++, kind: 'shape', x: 0.5, y: 0.5, opacity: 100, shape: 'rect', w: 0.3, hgt: 0.02, color: '#ffffff', radius: 8, ...p });

const defaultBg = (): Bg => ({
  type: 'gradient',
  color: '#111827',
  g1: '#6d5efc',
  g2: '#ec4899',
  g3: '#f59e0b',
  three: false,
  angle: 135,
  img: null,
  zoom: 1,
  px: 50,
  py: 50,
  blur: 0,
  overlay: '#000000',
  overlayOpacity: 0,
  overlayStyle: 'flat',
});

export interface Template {
  id: string;
  name: string;
  make: (W: number, H: number) => { bg: Partial<Bg>; layers: Layer[]; stack?: StackSpec };
}

export const TEMPLATES: Template[] = [
  {
    id: 'headline',
    name: 'Bold headline',
    make: () => {
      const a = T({ text: 'NEW POST', size: 30, weight: '700', spacing: 18, box: 'pill', boxColor: '#ffffff2e' });
      const b = T({ text: 'Make something people love', size: 112, weight: '800', lh: 1.08 });
      const c = T({ text: 'Practical tips for creators, every week', size: 42, weight: '500', color: '#ffffffd9', maxW: 0.75 });
      return { bg: { type: 'gradient', g1: '#6d5efc', g2: '#ec4899', angle: 135 }, layers: [a, b, c], stack: { ids: [a.id, b.id, c.id], anchor: 'center', gap: 34 } };
    },
  },
  {
    id: 'quote',
    name: 'Quote',
    make: () => {
      const q = T({ text: '“', font: 'serif', size: 260, color: '#fbbf24', align: 'left', x: 0.1, lh: 0.8 });
      const b = T({ text: 'Simplicity is the ultimate sophistication.', font: 'serif', size: 84, weight: '600', align: 'left', x: 0.1, maxW: 0.8, lh: 1.2 });
      const c = T({ text: '— Leonardo da Vinci', size: 38, weight: '500', color: '#9ca3af', align: 'left', x: 0.1 });
      return { bg: { type: 'solid', color: '#111827' }, layers: [q, b, c], stack: { ids: [q.id, b.id, c.id], anchor: 'center', gap: 30 } };
    },
  },
  {
    id: 'announce',
    name: 'Announcement',
    make: () => {
      const a = T({ text: 'ANNOUNCEMENT', size: 28, weight: '700', spacing: 16, color: '#22d3ee', align: 'left', x: 0.08 });
      const b = T({ text: 'We’re launching something new', size: 104, weight: '800', align: 'left', x: 0.08, maxW: 0.8, lh: 1.08 });
      const c = T({ text: 'Learn more →', size: 36, weight: '700', color: '#0f172a', box: 'pill', boxColor: '#22d3ee', align: 'left', x: 0.08 });
      return { bg: { type: 'gradient', g1: '#0f172a', g2: '#1e3a8a', angle: 160 }, layers: [a, b, c], stack: { ids: [a.id, b.id, c.id], anchor: 'center', gap: 40 } };
    },
  },
  {
    id: 'photo',
    name: 'Photo caption',
    make: () => {
      const a = T({ text: 'TRAVEL DIARY', size: 28, weight: '700', spacing: 16, color: '#fde68a', align: 'left', x: 0.07 });
      const b = T({ text: 'Five days in the mountains', size: 96, weight: '800', align: 'left', x: 0.07, maxW: 0.8, lh: 1.08, shadow: true });
      return { bg: { type: 'gradient', g1: '#0ea5e9', g2: '#14532d', angle: 180, overlay: '#000000', overlayOpacity: 65, overlayStyle: 'bottom' }, layers: [a, b], stack: { ids: [a.id, b.id], anchor: 'bottom', gap: 22, margin: 0.08 } };
    },
  },
  {
    id: 'minimal',
    name: 'Minimal',
    make: () => {
      const b = T({ text: 'Less, but better.', size: 110, weight: '800', color: '#0f172a', align: 'left', x: 0.09, maxW: 0.8, lh: 1.05 });
      const line = S({ x: 0.09, w: 0.12, hgt: 0.012, color: '#6d5efc', radius: 20 });
      const c = T({ text: 'yourwebsite.com', size: 32, weight: '600', color: '#64748b', align: 'left', x: 0.09 });
      return { bg: { type: 'solid', color: '#f8fafc' }, layers: [b, line, c], stack: { ids: [b.id, line.id, c.id], anchor: 'center', gap: 40 } };
    },
  },
  {
    id: 'stat',
    name: 'Big number',
    make: () => {
      const b = T({ text: '87%', size: 280, weight: '900', color: '#b45309', lh: 1 });
      const c = T({ text: 'of readers only see the headline', size: 54, weight: '600', color: '#78350f', maxW: 0.7 });
      return { bg: { type: 'solid', color: '#fef3c7' }, layers: [b, c], stack: { ids: [b.id, c.id], anchor: 'center', gap: 20 } };
    },
  },
  {
    id: 'event',
    name: 'Event',
    make: () => {
      const a = T({ text: 'MAR 14 · 7 PM', size: 32, weight: '700', spacing: 10, color: '#111827', box: 'pill', boxColor: '#fde047' });
      const b = T({ text: 'Design Systems Meetup', size: 104, weight: '800', lh: 1.08 });
      const c = T({ text: 'Online · Free · All welcome', size: 40, weight: '500', color: '#e9d5ff' });
      return { bg: { type: 'gradient', g1: '#111827', g2: '#7c3aed', angle: 145 }, layers: [a, b, c], stack: { ids: [a.id, b.id, c.id], anchor: 'center', gap: 36 } };
    },
  },
  {
    id: 'split',
    name: 'Split',
    make: (W, H) => {
      const wide = W >= H;
      const block = S({ x: wide ? 0.25 : 0.5, y: wide ? 0.5 : 0.25, w: wide ? 0.5 : 1, hgt: wide ? 1 : 0.5, color: '#6d5efc', radius: 0 });
      const b = T({ text: 'Tips & Tricks', size: 96, weight: '800', x: wide ? 0.25 : 0.5, y: wide ? 0.38 : 0.18, maxW: wide ? 0.42 : 0.84, lh: 1.05 });
      const c = T({ text: 'Swipe through ten small changes that make a big difference.', size: 44, weight: '500', color: '#1f2937', x: wide ? 0.75 : 0.5, y: wide ? 0.38 : 0.62, maxW: wide ? 0.4 : 0.8, lh: 1.3 });
      return { bg: { type: 'solid', color: '#ffffff' }, layers: [block, b, c] };
    },
  },
];

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------
interface Box {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

function wrapLines(g: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    const words = para.split(/(\s+)/);
    let line = '';
    for (const w of words) {
      const test = line + w;
      if (line && g.measureText(test.trimEnd()).width > maxW && w.trim()) {
        out.push(line.trimEnd());
        line = w.trimStart();
        // very long single word: hard-break
        while (g.measureText(line).width > maxW && line.length > 1) {
          let k = line.length - 1;
          while (k > 1 && g.measureText(line.slice(0, k)).width > maxW) k--;
          out.push(line.slice(0, k));
          line = line.slice(k);
        }
      } else line = test;
    }
    out.push(line.trimEnd());
  }
  return out;
}

function textMetrics(g: CanvasRenderingContext2D, l: TextLayer, W: number, H: number) {
  const u = Math.min(W, H) / 1000;
  const px = l.size * u;
  g.font = `${l.italic ? 'italic ' : ''}${l.weight} ${px}px ${fontStack(l.font)}`;
  if ('letterSpacing' in g) (g as any).letterSpacing = `${(l.spacing / 100) * px}px`;
  const text = l.upper ? l.text.toUpperCase() : l.text;
  const lines = wrapLines(g, text || ' ', l.maxW * W);
  const lineH = px * l.lh;
  const widths = lines.map((s) => g.measureText(s).width);
  const blockW = Math.max(1, ...widths);
  const pad = l.box !== 'none' ? px * 0.42 : 0;
  return { px, lines, lineH, widths, blockW, blockH: lines.length * lineH, pad };
}

/** Measure a layer's height in output pixels (used to stack template layers). */
function layerHeight(l: Layer, W: number, H: number): number {
  const g = createCanvas(4, 4).getContext('2d')!;
  if (l.kind === 'text') {
    const m = textMetrics(g, l, W, H);
    return m.blockH + m.pad * 2;
  }
  if (l.kind === 'shape') return l.hgt * H;
  return l.img ? (l.w * W * l.img.naturalHeight) / l.img.naturalWidth : 0;
}

export interface StackSpec {
  ids: number[];
  anchor: 'center' | 'top' | 'bottom';
  gap: number;
  margin?: number;
}
type Orig = Map<number, { x: number; maxW: number; size: number; w: number }>;
export const captureOrig = (layers: Layer[], ids: number[]): Orig =>
  new Map(layers.filter((l) => ids.includes(l.id)).map((l) => [l.id, { x: l.x, maxW: l.kind === 'text' ? l.maxW : 0, size: l.kind === 'text' ? l.size : 0, w: l.kind === 'text' ? 0 : l.w }]));

/**
 * Lay out a template's text stack inside a region (x, y, w, h in canvas px): template x / maxW
 * are relative to the region, text shrinks if the stack would not fit, then layers are stacked.
 */
export function layoutStack(layers: Layer[], st: StackSpec, orig: Orig, W: number, H: number, region: [number, number, number, number], fit = true) {
  const [rx, ry, rw, rh] = region;
  const u = Math.min(W, H) / 1000;
  const list = st.ids.map((id) => layers.find((l) => l.id === id)!).filter(Boolean);
  for (const l of list) {
    const o = orig.get(l.id);
    if (!o) continue;
    l.x = (rx + o.x * rw) / W;
    if (l.kind === 'text') {
      l.maxW = (o.maxW * rw) / W;
      if (fit) l.size = o.size;
    } else if (l.kind === 'shape') l.w = (o.w * rw) / W;
  }
  let gap = st.gap * u;
  const measure = () => list.map((l) => layerHeight(l, W, H));
  let heights = measure();
  const avail = rh * (st.anchor === 'center' ? 0.88 : 1 - 2 * (st.margin ?? 0.1));
  for (let i = 0; fit && i < 6; i++) {
    const total = heights.reduce((a, b) => a + b, 0) + gap * (list.length - 1);
    if (total <= avail) break;
    const f = Math.max(0.5, (avail / total) * 0.98);
    for (const l of list) if (l.kind === 'text') l.size = Math.max(10, Math.round(l.size * f));
    gap *= f;
    heights = measure();
  }
  const total = heights.reduce((a, b) => a + b, 0) + gap * (list.length - 1);
  const margin = rh * (st.margin ?? 0.1);
  let y = st.anchor === 'center' ? ry + (rh - total) / 2 : st.anchor === 'top' ? ry + margin : ry + rh - margin - total;
  list.forEach((l, i) => {
    const hh = heights[i];
    if (l.kind === 'text') {
      const pad = l.box !== 'none' ? textMetrics(createCanvas(4, 4).getContext('2d')!, l, W, H).pad : 0;
      l.y = (y + pad) / H;
    } else if (l.kind === 'shape') l.y = (y + hh / 2) / H;
    else l.y = y / H;
    y += hh + gap;
  });
}

function drawBg(g: CanvasRenderingContext2D, bg: Bg, W: number, H: number) {
  if (bg.type === 'solid' || (bg.type === 'image' && !bg.img)) {
    g.fillStyle = bg.type === 'image' ? '#334155' : bg.color;
    g.fillRect(0, 0, W, H);
  } else if (bg.type === 'gradient') {
    const gr: Gradient = { ...defaultGradient(), angle: bg.angle, space: 'oklab', stops: bg.three ? [{ color: bg.g1, pos: 0 }, { color: bg.g2, pos: 50 }, { color: bg.g3, pos: 100 }] : [{ color: bg.g1, pos: 0 }, { color: bg.g2, pos: 100 }] };
    paintGradient(g, gr, 0, 0, W, H);
  } else if (bg.img) {
    const img = bg.img;
    const scale = Math.max(W / img.naturalWidth, H / img.naturalHeight) * bg.zoom;
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    const dx = (W - dw) * (bg.px / 100);
    const dy = (H - dh) * (bg.py / 100);
    g.save();
    if (bg.blur > 0) {
      // overdraw edges so blur doesn't fade to transparent
      withFilter(g, `blur(${(bg.blur * Math.min(W, H)) / 1000}px)`, (x) => x.drawImage(img, dx - 20, dy - 20, dw + 40, dh + 40));
    } else g.drawImage(img, dx, dy, dw, dh);
    g.restore();
  }
  if (bg.overlayOpacity > 0) {
    const c = parseColor(bg.overlay) ?? { r: 0, g: 0, b: 0, a: 1 };
    const a = bg.overlayOpacity / 100;
    if (bg.overlayStyle === 'flat') {
      g.fillStyle = toHex({ ...c, a }, true);
      g.fillRect(0, 0, W, H);
    } else {
      const grd = g.createLinearGradient(0, bg.overlayStyle === 'bottom' ? H : 0, 0, bg.overlayStyle === 'bottom' ? 0 : H);
      grd.addColorStop(0, toHex({ ...c, a }, true));
      grd.addColorStop(0.65, toHex({ ...c, a: 0 }, true));
      g.fillStyle = grd;
      g.fillRect(0, 0, W, H);
    }
  }
}

export function renderDesign(g: CanvasRenderingContext2D, bg: Bg, layers: Layer[], W: number, H: number): Box[] {
  const boxes: Box[] = [];
  g.save();
  drawBg(g, bg, W, H);
  g.restore();
  const u = Math.min(W, H) / 1000;
  for (const l of layers) {
    g.save();
    g.globalAlpha = l.opacity / 100;
    if (l.kind === 'text') {
      const m = textMetrics(g, l, W, H);
      const ax = l.x * W;
      const top = l.y * H;
      const left = l.align === 'left' ? ax : l.align === 'center' ? ax - m.blockW / 2 : ax - m.blockW;
      if (l.box !== 'none') {
        g.fillStyle = l.boxColor;
        g.beginPath();
        const bw = m.blockW + m.pad * 2.4;
        const bh = m.blockH + m.pad * 2;
        g.roundRect(left - m.pad * 1.2, top - m.pad, bw, bh, l.box === 'pill' ? Math.min(bh / 2, m.px * 1.2) : m.px * 0.2);
        g.fill();
      }
      g.fillStyle = l.color;
      g.textBaseline = 'alphabetic';
      if (l.shadow) {
        g.shadowColor = 'rgba(0,0,0,0.45)';
        g.shadowBlur = m.px * 0.25;
        g.shadowOffsetY = m.px * 0.06;
      }
      m.lines.forEach((line, i) => {
        const lw = m.widths[i];
        const x = l.align === 'left' ? ax : l.align === 'center' ? ax - lw / 2 : ax - lw;
        // place the baseline so the cap height sits inside the line box
        g.fillText(line, x, top + i * m.lineH + m.lineH * 0.5 + m.px * 0.36);
      });
      boxes.push({ id: l.id, x: left - m.pad * 1.2, y: top - m.pad, w: m.blockW + m.pad * 2.4, h: m.blockH + m.pad * 2 });
    } else if (l.kind === 'shape') {
      const w = l.w * W;
      const hh = l.shape === 'line' ? Math.max(1, l.hgt * H) : l.hgt * H;
      const x = l.x * W - w / 2;
      const y = l.y * H - hh / 2;
      g.fillStyle = l.color;
      g.beginPath();
      if (l.shape === 'circle') g.ellipse(l.x * W, l.y * H, w / 2, hh / 2, 0, 0, Math.PI * 2);
      else g.roundRect(x, y, w, hh, Math.min(l.radius * u, w / 2, hh / 2));
      g.fill();
      boxes.push({ id: l.id, x, y, w, h: hh });
    } else if (l.img) {
      const w = l.w * W;
      const hh = (w * l.img.naturalHeight) / l.img.naturalWidth;
      const x = l.x * W - w / 2;
      const y = l.y * H;
      const r = (Math.min(w, hh) / 2) * (l.radius / 50);
      g.save();
      g.beginPath();
      g.roundRect(x, y, w, hh, r);
      g.clip();
      g.drawImage(l.img, x, y, w, hh);
      g.restore();
      if (l.border > 0) {
        g.strokeStyle = l.borderColor;
        g.lineWidth = l.border * u;
        g.beginPath();
        g.roundRect(x, y, w, hh, r);
        g.stroke();
      }
      boxes.push({ id: l.id, x, y, w, h: hh });
    }
    g.restore();
  }
  return boxes;
}

// ---------------------------------------------------------------------------
// Editor UI
// ---------------------------------------------------------------------------
const CSS = `
.se-canvas-wrap{position:relative;border-radius:var(--radius);border:1px solid var(--border);background:var(--checker);padding:14px;display:grid;place-items:center}
.se-canvas-wrap canvas{max-width:100%;max-height:72vh;height:auto;display:block;box-shadow:0 4px 20px rgba(0,0,0,.2);touch-action:none;cursor:default}
.se-templates{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px}
.se-tpl{display:flex;flex-direction:column;gap:4px;border:1px solid var(--border);border-radius:10px;padding:5px;background:var(--surface);cursor:pointer;font:inherit;font-size:.72rem;font-weight:600;color:var(--text-2)}
.se-tpl:hover{border-color:var(--accent)}
.se-tpl canvas{width:100%;height:auto;border-radius:6px;display:block}
.se-layers{display:flex;flex-direction:column;gap:5px}
.se-layer{display:flex;align-items:center;gap:8px;padding:6px 6px 6px 10px;border:1px solid var(--border);border-radius:10px;background:var(--surface);cursor:pointer;font-size:.84rem;min-width:0}
.se-layer[aria-selected=true]{border-color:var(--accent);box-shadow:var(--ring)}
.se-layer span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.se-layer .icon{color:var(--text-3)}
.se-gp{display:flex;flex-wrap:wrap;gap:6px}
@media (min-width:861px){.se-sticky{position:sticky;top:calc(var(--header-h) + 12px)}}
@media (max-width:860px){.se-sticky{order:-1}}
.se-gp button{width:30px;height:30px;border-radius:8px;border:1px solid var(--border);cursor:pointer;padding:0}
`;

export interface EditorOptions {
  ctx: ToolContext;
  slug: string;
  /** Fixed platform size id. Without it a size picker is shown. */
  size?: string;
  template?: string;
  intro?: Child;
  /** Extra panel(s) under the preview, given access to the current headline text. */
  extra?: (api: { headline: () => string; size: () => PlatformSize }) => HTMLElement;
}

export function mountEditor(root: HTMLElement, o: EditorOptions) {
  ensureStyles({ id: 'social-editor', css: CSS });
  let size: PlatformSize = sizeById(o.size ?? 'ig-square');
  let bg: Bg = defaultBg();
  let layers: Layer[] = [];
  let sel: number | null = null;
  let boxes: Box[] = [];
  let guidesOn = true;
  let snapLines: { v?: boolean; h?: boolean } = {};
  let lastStack: StackSpec | null = null;
  let orig: Orig = new Map();
  const region = (s: PlatformSize, W = s.w, H = s.h): [number, number, number, number] => {
    const c = s.content ?? [0, 0, s.w, s.h];
    return [(c[0] * W) / s.w, (c[1] * H) / s.h, (c[2] * W) / s.w, (c[3] * H) / s.h];
  };
  const restack = (fit = true) => {
    if (!lastStack) return;
    const ids = lastStack.ids.filter((id) => layers.some((l) => l.id === id));
    if (ids.length) layoutStack(layers, { ...lastStack, ids }, orig, size.w, size.h, region(size), fit);
  };

  const canvas = h('canvas', { 'aria-label': 'Design preview. Drag text to move it.' }) as HTMLCanvasElement;
  const wrap = h('div', { class: 'se-canvas-wrap' }, canvas);
  const info = h('div', { class: 'tk-hint' });
  const layerList = h('div', { class: 'se-layers' });
  const layerForm = h('div');
  const bgForm = h('div');
  const tplBox = h('div', { class: 'se-templates' });
  const sizeSel = select(
    SIZES.map((s) => ({ value: s.id, label: `${s.label} · ${s.w}×${s.h}`, group: s.group })),
    { value: size.id, onChange: (v) => setSize(v) },
  );
  const fmtSel = select([
    { value: 'png', label: 'PNG (sharpest)' },
    { value: 'jpeg', label: 'JPG (smaller)' },
    { value: 'webp', label: 'WebP' },
  ]);
  const guides = checkbox('Show safe-area guides', { checked: true, onChange: (v) => ((guidesOn = v), draw()) });

  const previewScale = () => Math.min(1, 1200 / Math.max(size.w, size.h));
  function draw() {
    const s = previewScale();
    const W = Math.round(size.w * s);
    const H = Math.round(size.h * s);
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
    const g = canvas.getContext('2d')!;
    g.clearRect(0, 0, W, H);
    boxes = renderDesign(g, bg, layers, W, H);
    // overlays (preview only)
    if (guidesOn) {
      for (const gd of size.guides) {
        if (gd.kind === 'safe' && gd.w >= size.w && gd.h >= size.h) continue;
        const x = gd.x * s;
        const y = gd.y * s;
        const w = gd.w * s;
        const hh = gd.h * s;
        g.save();
        g.setLineDash([8, 6]);
        g.lineWidth = 2;
        if (gd.kind === 'cover') {
          g.fillStyle = 'rgba(239,68,68,0.22)';
          g.fillRect(x, y, w, hh);
          g.strokeStyle = 'rgba(239,68,68,0.95)';
        } else g.strokeStyle = 'rgba(34,211,238,0.95)';
        g.strokeRect(x + 1, y + 1, w - 2, hh - 2);
        if (gd.label) {
          g.setLineDash([]);
          g.font = `600 ${Math.max(11, Math.round(13 * (W / 900)))}px system-ui, sans-serif`;
          const tw = g.measureText(gd.label).width;
          g.fillStyle = gd.kind === 'cover' ? 'rgba(185,28,28,0.9)' : 'rgba(14,116,144,0.9)';
          g.fillRect(x + 6, y + 6, tw + 12, 20);
          g.fillStyle = '#fff';
          g.textBaseline = 'middle';
          g.fillText(gd.label, x + 12, y + 16);
        }
        g.restore();
      }
    }
    const b = boxes.find((x) => x.id === sel);
    if (b) {
      g.save();
      g.setLineDash([6, 4]);
      g.lineWidth = 2;
      g.strokeStyle = '#6d5efc';
      g.strokeRect(b.x - 4, b.y - 4, b.w + 8, b.h + 8);
      g.restore();
    }
    if (snapLines.v || snapLines.h) {
      g.save();
      g.strokeStyle = '#ec4899';
      g.lineWidth = 1.5;
      g.beginPath();
      if (snapLines.v) {
        g.moveTo(W / 2, 0);
        g.lineTo(W / 2, H);
      }
      if (snapLines.h) {
        g.moveTo(0, H / 2);
        g.lineTo(W, H / 2);
      }
      g.stroke();
      g.restore();
    }
    info.textContent = `${size.label}: ${size.w} × ${size.h} px. Drag text and shapes to move them; arrow keys nudge the selected layer.`;
  }

  // --- dragging
  canvas.tabIndex = 0;
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    const sx = canvas.width / r.width;
    const px = (e.clientX - r.left) * sx;
    const py = (e.clientY - r.top) * sx;
    const hit = [...boxes].reverse().find((b) => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h);
    if (!hit) {
      sel = null;
      renderLayers();
      draw();
      return;
    }
    if (sel !== hit.id) {
      sel = hit.id;
      renderLayers();
    }
    const l = layers.find((x) => x.id === hit.id)!;
    const start = { x: l.x, y: l.y, px, py };
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = 'grabbing';
    const move = (ev: PointerEvent) => {
      const qx = (ev.clientX - r.left) * sx;
      const qy = (ev.clientY - r.top) * sx;
      let nx = start.x + (qx - start.px) / canvas.width;
      let ny = start.y + (qy - start.py) / canvas.height;
      snapLines = {};
      // snap the layer's visual center to canvas center
      const bx = boxes.find((b) => b.id === l.id);
      if (bx) {
        const cxNow = (bx.x + bx.w / 2) / canvas.width + (nx - l.x);
        if (Math.abs(cxNow - 0.5) < 0.012) {
          nx += 0.5 - cxNow;
          snapLines.v = true;
        }
        const cyNow = (bx.y + bx.h / 2) / canvas.height + (ny - l.y);
        if (Math.abs(cyNow - 0.5) < 0.012) {
          ny += 0.5 - cyNow;
          snapLines.h = true;
        }
      }
      l.x = nx;
      l.y = ny;
      draw();
    };
    const up = () => {
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.style.cursor = '';
      snapLines = {};
      draw();
    };
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
  });
  canvas.addEventListener('keydown', (e) => {
    const l = layers.find((x) => x.id === sel);
    if (!l) return;
    const d: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      removeLayer(l.id);
      return;
    }
    const m = d[e.key];
    if (!m) return;
    e.preventDefault();
    const st = e.shiftKey ? 0.02 : 0.004;
    l.x += m[0] * st;
    l.y += m[1] * st;
    draw();
  });
  canvas.addEventListener('mousemove', (e) => {
    if (canvas.style.cursor === 'grabbing') return;
    const r = canvas.getBoundingClientRect();
    const sx = canvas.width / r.width;
    const px = (e.clientX - r.left) * sx;
    const py = (e.clientY - r.top) * sx;
    canvas.style.cursor = boxes.some((b) => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) ? 'grab' : 'default';
  });

  // --- templates
  function applyTemplate(t: Template) {
    const made = t.make(size.w, size.h);
    bg = { ...defaultBg(), ...made.bg, img: bg.type === 'image' && bg.img ? bg.img : null };
    if (bg.img && made.bg.type !== 'image') {
      // keep the user's photo if they uploaded one
      bg.type = 'image';
      bg.overlayOpacity = Math.max(bg.overlayOpacity, 45);
    }
    layers = made.layers;
    lastStack = made.stack ?? null;
    orig = lastStack ? captureOrig(layers, lastStack.ids) : new Map();
    restack();
    sel = null;
    renderBg();
    renderLayers();
    draw();
  }
  function renderTemplates() {
    const tw = 160;
    const th = Math.round((tw * size.h) / size.w);
    setChildren(
      tplBox,
      TEMPLATES.map((t) => {
        const c = createCanvas(tw * 2, Math.min(th, 320) * 2);
        const made = t.make(size.w, size.h);
        if (made.stack) layoutStack(made.layers, made.stack, captureOrig(made.layers, made.stack.ids), c.width, c.height, region(size, c.width, c.height));
        renderDesign(c.getContext('2d')!, { ...defaultBg(), ...made.bg }, made.layers, c.width, c.height);
        return h('button', { type: 'button', class: 'se-tpl', title: `Use the “${t.name}” template`, onClick: () => applyTemplate(t) }, c, t.name);
      }),
    );
  }

  // --- background panel
  async function choosePhoto() {
    const [f] = await pickFiles('image/*');
    if (f) await setPhoto(f);
  }
  async function setPhoto(f: File) {
    try {
      bg.img = await loadImage(f);
      bg.type = 'image';
      if (!bg.overlayOpacity) bg.overlayOpacity = 35;
      renderBg();
      draw();
    } catch (e: any) {
      toast(e?.message ?? 'Could not open this image', 'error');
    }
  }
  function renderBg() {
    const type = segmented(
      [
        { value: 'solid', label: 'Color' },
        { value: 'gradient', label: 'Gradient' },
        { value: 'image', label: 'Photo' },
      ],
      { value: bg.type, onChange: (v) => ((bg.type = v as Bg['type']), renderBg(), draw()) },
    );
    const specs: OptionSpec[] = [];
    if (bg.type === 'solid') specs.push({ key: 'color', label: 'Color', type: 'color', default: bg.color });
    if (bg.type === 'gradient')
      specs.push(
        { key: 'g1', label: 'Start color', type: 'color', default: bg.g1 },
        { key: 'g2', label: bg.three ? 'Middle color' : 'End color', type: 'color', default: bg.g2 },
        { key: 'three', label: 'Three colors', type: 'checkbox', default: bg.three },
        { key: 'g3', label: 'End color', type: 'color', default: bg.g3, showIf: (v) => v.three },
        { key: 'angle', label: 'Angle', type: 'range', min: 0, max: 360, default: bg.angle, unit: '°' },
      );
    if (bg.type === 'image')
      specs.push(
        { key: 'zoom', label: 'Zoom', type: 'range', min: 1, max: 3, step: 0.01, default: bg.zoom, format: (x) => `${Math.round(x * 100)}%` },
        { key: 'px', label: 'Horizontal position', type: 'range', min: 0, max: 100, default: bg.px, unit: '%' },
        { key: 'py', label: 'Vertical position', type: 'range', min: 0, max: 100, default: bg.py, unit: '%' },
        { key: 'blur', label: 'Blur', type: 'range', min: 0, max: 40, default: bg.blur },
      );
    specs.push(
      { key: 'overlayOpacity', label: 'Darken / tint overlay', type: 'range', min: 0, max: 90, default: bg.overlayOpacity, unit: '%' },
      { key: 'overlay', label: 'Overlay color', type: 'color', default: bg.overlay, showIf: (v) => v.overlayOpacity > 0 },
      {
        key: 'overlayStyle',
        label: 'Overlay style',
        type: 'segmented',
        options: [
          { value: 'flat', label: 'Even' },
          { value: 'bottom', label: 'Bottom fade' },
          { value: 'top', label: 'Top fade' },
        ],
        default: bg.overlayStyle,
        showIf: (v) => v.overlayOpacity > 0,
      },
    );
    const f = renderOptions(specs, (v) => (Object.assign(bg, v), draw()), { stack: true });
    const presets =
      bg.type === 'gradient'
        ? h(
            'div',
            { class: 'se-gp' },
            GRADIENT_PRESETS.filter((p) => (p.g.type ?? 'linear') === 'linear' && !p.g.repeating && (p.g.stops?.length ?? 0) <= 3).map((p) =>
              h('button', {
                type: 'button',
                title: p.name,
                'aria-label': p.name,
                style: { background: gradientCss({ ...defaultGradient(), ...p.g } as Gradient) },
                onClick: () => {
                  const st = p.g.stops!;
                  bg.g1 = st[0].color;
                  bg.three = st.length === 3;
                  bg.g2 = st[1].color;
                  bg.g3 = st[2]?.color ?? bg.g3;
                  bg.angle = p.g.angle ?? 135;
                  renderBg();
                  draw();
                },
              }),
            ),
          )
        : null;
    const photo =
      bg.type === 'image'
        ? h(
            'div',
            { class: 'tk-row' },
            button(bg.img ? 'Replace photo' : 'Choose photo', { variant: bg.img ? 'secondary' : 'primary', icon: 'image', onClick: () => choosePhoto() }),
            bg.img ? h('span', { class: 'tk-hint' }, `${bg.img.naturalWidth} × ${bg.img.naturalHeight}px`) : h('span', { class: 'tk-hint' }, 'Stays on your device'),
          )
        : null;
    setChildren(bgForm, h('div', { class: 'tk-col' }, type, photo, presets, f.el));
  }

  // --- layers panel
  const layerName = (l: Layer) => (l.kind === 'text' ? l.text.split('\n')[0] || 'Text' : l.kind === 'image' ? 'Image' : l.shape === 'circle' ? 'Circle' : l.shape === 'line' ? 'Line' : 'Rectangle');
  function removeLayer(id: number) {
    layers = layers.filter((x) => x.id !== id);
    if (sel === id) sel = null;
    renderLayers();
    draw();
  }
  function move(id: number, dir: -1 | 1) {
    const i = layers.findIndex((x) => x.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= layers.length) return;
    [layers[i], layers[j]] = [layers[j], layers[i]];
    renderLayers();
    draw();
  }
  function renderLayers() {
    setChildren(
      layerList,
      layers.length
        ? [...layers].reverse().map((l) =>
            h(
              'div',
              { class: 'se-layer', 'aria-selected': String(l.id === sel), onClick: () => ((sel = l.id), renderLayers(), draw()) },
              icon(l.kind === 'text' ? 'type' : l.kind === 'image' ? 'image' : 'square'),
              h('span', null, layerName(l)),
              button('', { size: 'sm', variant: 'ghost', icon: 'arrow-up', title: 'Bring forward', onClick: (e) => (e.stopPropagation(), move(l.id, 1)) }),
              button('', { size: 'sm', variant: 'ghost', icon: 'arrow-down', title: 'Send backward', onClick: (e) => (e.stopPropagation(), move(l.id, -1)) }),
              button('', { size: 'sm', variant: 'ghost', icon: 'trash', title: 'Delete layer', onClick: (e) => (e.stopPropagation(), removeLayer(l.id)) }),
            ),
          )
        : h('div', { class: 'tk-hint' }, 'No layers. Add text, an image or a shape.'),
    );
    const l = layers.find((x) => x.id === sel);
    if (!l) {
      setChildren(layerForm, h('div', { class: 'tk-hint' }, 'Select a layer (click it on the canvas or in the list) to edit it.'));
      return;
    }
    let specs: OptionSpec[];
    if (l.kind === 'text')
      specs = [
        { key: 'text', label: 'Text', type: 'textarea', default: l.text, rows: 3 },
        { key: 'font', label: 'Font', type: 'select', options: FONTS.map((f) => ({ value: f.value, label: f.label })), default: l.font },
        { key: 'weight', label: 'Weight', type: 'select', options: [{ value: '400', label: 'Regular' }, { value: '500', label: 'Medium' }, { value: '600', label: 'Semibold' }, { value: '700', label: 'Bold' }, { value: '800', label: 'Extra bold' }, { value: '900', label: 'Black' }], default: l.weight },
        { key: 'size', label: 'Size', type: 'range', min: 12, max: 400, default: l.size },
        { key: 'color', label: 'Color', type: 'color', default: l.color.slice(0, 7) },
        { key: 'align', label: 'Align', type: 'segmented', options: [{ value: 'left', label: 'Left' }, { value: 'center', label: 'Center' }, { value: 'right', label: 'Right' }], default: l.align },
        { key: 'maxW', label: 'Max width', type: 'range', min: 0.1, max: 1, step: 0.01, default: l.maxW, format: (x) => `${Math.round(x * 100)}%` },
        { key: 'lh', label: 'Line height', type: 'range', min: 0.8, max: 2, step: 0.05, default: l.lh },
        { key: 'spacing', label: 'Letter spacing', type: 'range', min: -10, max: 40, default: l.spacing, format: (x) => `${x / 100}em` },
        { key: 'upper', label: 'UPPERCASE', type: 'checkbox', default: l.upper },
        { key: 'italic', label: 'Italic', type: 'checkbox', default: l.italic },
        { key: 'shadow', label: 'Text shadow', type: 'checkbox', default: l.shadow },
        { key: 'box', label: 'Background', type: 'segmented', options: [{ value: 'none', label: 'None' }, { value: 'box', label: 'Box' }, { value: 'pill', label: 'Pill' }], default: l.box },
        { key: 'boxColor', label: 'Background color', type: 'color', default: l.boxColor.slice(0, 7), showIf: (v) => v.box !== 'none' },
        { key: 'opacity', label: 'Opacity', type: 'range', min: 5, max: 100, default: l.opacity, unit: '%' },
      ];
    else if (l.kind === 'shape')
      specs = [
        { key: 'shape', label: 'Shape', type: 'segmented', options: [{ value: 'rect', label: 'Rectangle' }, { value: 'circle', label: 'Ellipse' }, { value: 'line', label: 'Line' }], default: l.shape },
        { key: 'color', label: 'Color', type: 'color', default: l.color.slice(0, 7) },
        { key: 'w', label: 'Width', type: 'range', min: 0.01, max: 1, step: 0.005, default: l.w, format: (x) => `${Math.round(x * 100)}%` },
        { key: 'hgt', label: 'Height', type: 'range', min: 0.002, max: 1, step: 0.002, default: l.hgt, format: (x) => `${Math.round(x * 1000) / 10}%` },
        { key: 'radius', label: 'Corner radius', type: 'range', min: 0, max: 200, default: l.radius, showIf: (v) => v.shape === 'rect' },
        { key: 'opacity', label: 'Opacity', type: 'range', min: 5, max: 100, default: l.opacity, unit: '%' },
      ];
    else
      specs = [
        { key: 'w', label: 'Width', type: 'range', min: 0.03, max: 1, step: 0.005, default: l.w, format: (x) => `${Math.round(x * 100)}%` },
        { key: 'radius', label: 'Rounded corners', type: 'range', min: 0, max: 50, default: l.radius, format: (x) => (x >= 50 ? 'circle' : `${x * 2}%`) },
        { key: 'border', label: 'Border', type: 'range', min: 0, max: 30, default: l.border },
        { key: 'borderColor', label: 'Border color', type: 'color', default: l.borderColor, showIf: (v) => v.border > 0 },
        { key: 'opacity', label: 'Opacity', type: 'range', min: 5, max: 100, default: l.opacity, unit: '%' },
      ];
    const f = renderOptions(
      specs,
      (v, key) => {
        const old = (l as any)[key];
        let val = v[key];
        // keep the alpha of colors like #ffffffd9 when the user picks a new base color
        if ((key === 'color' || key === 'boxColor') && typeof old === 'string' && old.length === 9 && typeof val === 'string' && val.length === 7) val += old.slice(7);
        (l as any)[key] = val;
        if (key === 'text' || key === 'shape') renderLayerNames();
        draw();
      },
      { stack: true },
    );
    const center = h(
      'div',
      { class: 'tk-row' },
      button('Center horizontally', {
        size: 'sm',
        variant: 'ghost',
        onClick: () => {
          const b = boxes.find((x) => x.id === l.id);
          if (b) l.x += 0.5 - (b.x + b.w / 2) / canvas.width;
          draw();
        },
      }),
      button('Center vertically', {
        size: 'sm',
        variant: 'ghost',
        onClick: () => {
          const b = boxes.find((x) => x.id === l.id);
          if (b) l.y += 0.5 - (b.y + b.h / 2) / canvas.height;
          draw();
        },
      }),
    );
    setChildren(layerForm, h('div', { class: 'tk-col' }, center, f.el));
  }
  function renderLayerNames() {
    [...layerList.querySelectorAll('.se-layer span')].forEach((s, i) => {
      const l = [...layers].reverse()[i];
      if (l) s.textContent = layerName(l);
    });
  }
  const addText = button('Text', {
    size: 'sm',
    icon: 'plus',
    onClick: () => {
      const l = T({ text: 'New text', size: 64, y: 0.45, color: bg.type === 'solid' && (parseColor(bg.color)?.r ?? 0) > 200 ? '#111827' : '#ffffff' });
      layers.push(l);
      sel = l.id;
      renderLayers();
      draw();
    },
  });
  const addImage = button('Image / logo', {
    size: 'sm',
    icon: 'plus',
    onClick: async () => {
      const [f] = await pickFiles('image/*');
      if (!f) return;
      try {
        const img = await loadImage(f);
        const l: ImageLayer = { id: nextId++, kind: 'image', x: 0.5, y: 0.08, opacity: 100, img, w: 0.22, radius: 0, border: 0, borderColor: '#ffffff' };
        layers.push(l);
        sel = l.id;
        renderLayers();
        draw();
      } catch (e: any) {
        toast(e?.message ?? 'Could not open this image', 'error');
      }
    },
  });
  const addShape = button('Shape', {
    size: 'sm',
    icon: 'plus',
    onClick: () => {
      const l = S({ y: 0.6, w: 0.25, hgt: 0.012, color: '#ffffff', radius: 20 });
      layers.unshift(l);
      sel = l.id;
      renderLayers();
      draw();
    },
  });

  function setSize(id: string) {
    size = sizeById(id);
    // Re-flow the template's text stack for the new proportions (keeps your text edits).
    restack();
    renderTemplates();
    draw();
  }

  async function exportImage() {
    let fmt = fmtSel.value;
    if (fmt === 'webp' && !(await canEncode('image/webp'))) fmt = 'png';
    const c = createCanvas(size.w, size.h);
    renderDesign(c.getContext('2d')!, bg, layers, size.w, size.h);
    const blob = await canvasToBlob(c, `image/${fmt}`, 0.92);
    downloadBlob(blob, `${o.slug}-${size.w}x${size.h}.${fmt === 'jpeg' ? 'jpg' : fmt}`);
  }
  const dl = button('Download', { variant: 'primary', icon: 'download', onClick: () => busy(dl, exportImage, 'Rendering…') });

  // Files dropped on the home page become the background photo.
  if (o.ctx.handoff.length) {
    const f = o.ctx.handoff.splice(0).find((x) => x.type.startsWith('image/'));
    if (f) queueMicrotask(() => setPhoto(f));
  }
  // Paste an image to use it as background
  const onPaste = (e: ClipboardEvent) => {
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT')) return;
    const f = [...(e.clipboardData?.files ?? [])].find((x) => x.type.startsWith('image/'));
    if (f) {
      e.preventDefault();
      setPhoto(f);
    }
  };
  document.addEventListener('paste', onPaste);
  o.ctx.signal.addEventListener('abort', () => document.removeEventListener('paste', onPaste));

  const left = h(
    'div',
    { class: 'tk-col' },
    o.size ? null : panel('Size', sizeSel),
    panel('Templates', tplBox),
    panel('Background', bgForm),
    panel('Layers', h('div', { class: 'tk-row', style: 'margin-bottom:10px' }, h('span', { class: 'tk-hint' }, 'Add:'), addText, addImage, addShape), layerList, h('div', { class: 'tk-divider', style: 'margin:12px 0' }), layerForm),
  );
  const extra = o.extra?.({ headline: () => (layers.find((l) => l.kind === 'text' && l.size >= 60) as TextLayer | undefined)?.text ?? '', size: () => size });
  const right = h(
    'div',
    { class: 'tk-col se-sticky' },
    panel({ title: 'Preview', actions: [guides] }, wrap, h('div', { style: 'margin-top:8px' }, info)),
    panel('Download', h('div', { class: 'tk-row', style: 'align-items:flex-end' }, h('div', { style: 'width:170px' }, field('Format', fmtSel)), dl), h('div', { class: 'tk-hint', style: 'margin-top:8px' }, 'Guides are only shown in the preview; they are not part of the downloaded image.')),
    extra ?? null,
  );
  root.append(stack(o.intro ?? null, sideLayout(left, right)));
  renderTemplates();
  const first = TEMPLATES.find((t) => t.id === o.template) ?? TEMPLATES[0];
  // Wait for the web font so measurements match, then build the first design.
  const ready = Promise.all([document.fonts.load("800 40px 'Inter Variable'"), document.fonts.load("500 40px 'Inter Variable'")]).catch(() => null);
  applyTemplate(first);
  ready.then(() => {
    renderTemplates();
    restack();
    draw();
  });
  return { draw, getSize: () => size };
}
