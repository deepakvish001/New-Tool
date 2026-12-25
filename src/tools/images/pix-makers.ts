/** Design makers: chat sticker, highlight cover, logo, banner, quote picture, before/after. */
import { generatorTool } from '../../lib/factories';
import type { OptionSpec, OptionValues } from '../../lib/options';
import type { ToolMount } from '../types';
import {
  baseName,
  busy,
  button,
  canvasToBlob,
  canEncode,
  clamp,
  copyButton,
  createCanvas,
  downloadBlob,
  downloadButton,
  downloadZip,
  escapeHtml,
  formatBytes,
  h,
  panel,
  row,
  setChildren,
  toast,
} from '../../lib/ui';
import { IMAGE_ACCEPT } from './_a-decode';
import { iconGroup, iconImage, iconOptions, PIX_ICONS } from './_pix-icons';
import { designer, drawCover, fileToCanvas, imageEditor } from './_pix-editor';
import { ctxOf, limited, luma, pixels, fromPixels, hexRgb, rgba, roundRectPath, scaled, wrapText } from './_pix-core';
import { dropzone, previewBox, sideLayout, stack } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import { encodeAs } from './_pix-editor';

const FONTS: Record<string, string> = {
  modern: '"Inter Variable", system-ui, -apple-system, "Segoe UI", Arial, sans-serif',
  display: '"Bricolage Grotesque Variable", "Trebuchet MS", system-ui, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: '"JetBrains Mono Variable", "Courier New", monospace',
  impact: 'Impact, "Arial Narrow Bold", "Arial Black", sans-serif',
  script: '"Brush Script MT", "Segoe Script", "Snell Roundhand", cursive',
};
const FONT_OPTS = [
  { value: 'modern', label: 'Modern sans' },
  { value: 'display', label: 'Friendly display' },
  { value: 'serif', label: 'Classic serif' },
  { value: 'mono', label: 'Monospace' },
  { value: 'impact', label: 'Bold condensed' },
  { value: 'script', label: 'Script' },
];

/** Wait for a site web font before it is used on a canvas. */
async function useFont(font: string, weight = 700) {
  try {
    await document.fonts.load(`${weight} 40px ${FONTS[font].split(',')[0]}`);
  } catch {
    /* the fallback font is used */
  }
}

function fillBackground(g: CanvasRenderingContext2D, w: number, hh: number, o: OptionValues) {
  if (o.bgType === 'solid') g.fillStyle = o.bg1;
  else {
    const a = ((Number(o.angle) || 0) * Math.PI) / 180;
    // Long enough that the corners get the pure end colours at any angle.
    const len = (Math.abs(w * Math.cos(a)) + Math.abs(hh * Math.sin(a))) / 2;
    const gr = g.createLinearGradient(w / 2 - Math.cos(a) * len, hh / 2 - Math.sin(a) * len, w / 2 + Math.cos(a) * len, hh / 2 + Math.sin(a) * len);
    gr.addColorStop(0, o.bg1);
    gr.addColorStop(1, o.bg2);
    g.fillStyle = gr;
  }
  g.fillRect(0, 0, w, hh);
}
const BG_OPTS = (a: string, b: string, type = 'gradient'): OptionSpec[] => [
  {
    key: 'bgType',
    label: 'Background',
    type: 'segmented',
    options: [
      { value: 'gradient', label: 'Gradient' },
      { value: 'solid', label: 'Solid' },
    ],
    default: type,
  },
  { key: 'bg1', label: 'Background color', type: 'color', default: a },
  { key: 'bg2', label: 'Second color', type: 'color', default: b, showIf: (v) => v.bgType === 'gradient' },
  { key: 'angle', label: 'Gradient angle', type: 'range', min: 0, max: 360, step: 5, default: 45, unit: '°', showIf: (v) => v.bgType === 'gradient' },
];

// --- sticker ---------------------------------------------------------------
/** Clear the background by flood-filling similar colours from the image border. */
function clearBackdrop(src: HTMLCanvasElement, tol: number): HTMLCanvasElement {
  const d = pixels(src);
  const p = d.data;
  const w = src.width;
  const hh = src.height;
  const corner = [0, w - 1, (hh - 1) * w, hh * w - 1].map((i) => [p[i * 4], p[i * 4 + 1], p[i * 4 + 2]]);
  const limit = (tol / 100) * 300;
  const dist = (i: number) => {
    let best = Infinity;
    for (const c of corner) best = Math.min(best, Math.hypot(p[i * 4] - c[0], p[i * 4 + 1] - c[1], p[i * 4 + 2] - c[2]));
    return best;
  };
  const seen = new Uint8Array(w * hh);
  const q: number[] = [];
  const push = (i: number) => {
    if (seen[i]) return;
    if (p[i * 4 + 3] < 10 || dist(i) <= limit) {
      seen[i] = 1;
      q.push(i);
    }
  };
  for (let x = 0; x < w; x++) push(x), push((hh - 1) * w + x);
  for (let y = 0; y < hh; y++) push(y * w), push(y * w + w - 1);
  for (let k = 0; k < q.length; k++) {
    const i = q[k];
    const x = i % w;
    if (x > 0) push(i - 1);
    if (x < w - 1) push(i + 1);
    if (i >= w) push(i - w);
    if (i < w * (hh - 1)) push(i + w);
  }
  for (let i = 0; i < seen.length; i++) {
    if (seen[i]) {
      p[i * 4 + 3] = 0;
      continue;
    }
    // Soften pixels that touch the cleared area.
    const x = i % w;
    const n = (x > 0 && seen[i - 1] ? 1 : 0) + (x < w - 1 && seen[i + 1] ? 1 : 0) + (i >= w && seen[i - w] ? 1 : 0) + (i < w * (hh - 1) && seen[i + w] ? 1 : 0);
    if (n) p[i * 4 + 3] = Math.min(p[i * 4 + 3], 255 - n * 55);
  }
  return fromPixels(d);
}

function visibleBox(c: HTMLCanvasElement) {
  const p = pixels(c).data;
  let x0 = c.width;
  let y0 = c.height;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++)
      if (p[(y * c.width + x) * 4 + 3] > 12) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        y1 = y;
      }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

const S = 512;
function drawSticker(src: HTMLCanvasElement, o: OptionValues): HTMLCanvasElement {
  let art = limited(src, 1024);
  if (o.bg) art = clearBackdrop(art, o.tol);
  const out = createCanvas(S, S);
  const g = ctxOf(out);
  g.imageSmoothingQuality = 'high';
  const ol = Number(o.outline);
  const text = String(o.text ?? '').trim();
  const room = S - 2 * (o.margin + ol);
  const layer = createCanvas(S, S);
  const l = ctxOf(layer);
  l.imageSmoothingQuality = 'high';
  if (o.shape === 'free') {
    const b = visibleBox(art);
    if (!b) throw new Error('Nothing is left after removing the background. Lower the tolerance.');
    const s = Math.min(room / b.w, room / b.h);
    const cut = createCanvas(b.w, b.h);
    ctxOf(cut).drawImage(art, -b.x, -b.y);
    const fit = scaled(cut, b.w * s, b.h * s);
    l.drawImage(fit, (S - fit.width) / 2, (S - fit.height) / 2);
  } else {
    const a = (S - room) / 2;
    l.save();
    if (o.shape === 'circle') {
      l.beginPath();
      l.arc(S / 2, S / 2, room / 2, 0, Math.PI * 2);
    } else roundRectPath(l, a, a, room, room, room * 0.16);
    l.clip();
    drawCover(l, art, a, a, room, room);
    l.restore();
  }
  if (text) {
    let fs = o.textSize;
    l.textAlign = 'center';
    l.textBaseline = 'alphabetic';
    l.lineJoin = 'round';
    l.font = `800 ${fs}px ${FONTS[o.font]}`;
    const w = l.measureText(text).width;
    if (w > room - 20) fs *= (room - 20) / w;
    l.font = `800 ${fs}px ${FONTS[o.font]}`;
    const y = o.textPos === 'top' ? (S - room) / 2 + fs * 0.95 : S - (S - room) / 2 - fs * 0.3;
    l.lineWidth = fs * 0.22;
    l.strokeStyle = luma(...hexRgb(o.textColor)) > 130 ? '#111111' : '#ffffff';
    l.strokeText(text, S / 2, y);
    l.fillStyle = o.textColor;
    l.fillText(text, S / 2, y);
  }
  if (ol > 0) {
    const sil = createCanvas(S, S);
    const s = ctxOf(sil);
    s.drawImage(layer, 0, 0);
    s.globalCompositeOperation = 'source-in';
    s.fillStyle = o.outlineColor;
    s.fillRect(0, 0, S, S);
    const steps = Math.max(24, Math.round(ol * 5));
    for (const r of [ol, ol * 0.5]) for (let i = 0; i < steps; i++) g.drawImage(sil, Math.cos((i / steps) * Math.PI * 2) * r, Math.sin((i / steps) * Math.PI * 2) * r);
  }
  g.drawImage(layer, 0, 0);
  return out;
}

/** Highest quality whose file stays under the limit. */
async function underLimit(c: HTMLCanvasElement, bytes: number): Promise<Blob> {
  if (!(await canEncode('image/webp'))) throw new Error('This browser cannot write WebP files. Use a current version of Chrome, Edge or Firefox.');
  for (const q of [0.95, 0.88, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.1, 0.02]) {
    const b = await canvasToBlob(c, 'image/webp', q);
    if (b.size < bytes) return b;
  }
  throw new Error('This picture is too detailed to fit in 100 KB. Try a simpler image or a smaller outline.');
}
async function trayIcon(c: HTMLCanvasElement): Promise<Blob> {
  return canvasToBlob(scaled(c, 96, 96), 'image/png');
}

const sticker: ToolMount = (root, ctx) => {
  const pack: { url: string; blob: Blob; tray: Blob }[] = [];
  const strip = h('div', { class: 'tk-row' });
  const count = h('div', { class: 'tk-hint' }, 'Your pack is empty. A pack needs 3 to 30 stickers.');
  const drawPack = () => {
    count.textContent = pack.length ? `${pack.length} sticker${pack.length > 1 ? 's' : ''} in the pack${pack.length < 3 ? ' (at least 3 are needed)' : ''}` : 'Your pack is empty. A pack needs 3 to 30 stickers.';
    setChildren(
      strip,
      pack.map((s, i) =>
        h(
          'button',
          {
            type: 'button',
            class: 'tk-btn ghost',
            title: 'Remove from pack',
            style: 'padding:4px',
            onClick: () => {
              URL.revokeObjectURL(s.url);
              pack.splice(i, 1);
              drawPack();
            },
          },
          h('img', { src: s.url, alt: `Sticker ${i + 1}`, width: 64, height: 64 }),
        ),
      ),
    );
  };
  ctx.signal.addEventListener('abort', () => pack.forEach((s) => URL.revokeObjectURL(s.url)));
  const fail = (e: any) => toast(e?.message ?? String(e), 'error', 4500);
  return imageEditor({
    noExport: true,
    previewMax: 1024,
    dropLabel: 'Drop a photo or drawing to turn it into a sticker',
    options: [
      {
        key: 'shape',
        label: 'Shape',
        type: 'segmented',
        options: [
          { value: 'free', label: 'Cut-out' },
          { value: 'round', label: 'Rounded' },
          { value: 'circle', label: 'Circle' },
        ],
        default: 'free',
      },
      { key: 'bg', label: 'Remove a plain background', type: 'checkbox', default: false, hint: 'Works for even backdrops. For photos, use the Remove Background tool first.' },
      { key: 'tol', label: 'Background tolerance', type: 'range', min: 1, max: 60, default: 14, unit: '%', showIf: (v) => v.bg },
      { key: 'outline', label: 'Outline', type: 'range', min: 0, max: 24, default: 8, unit: ' px' },
      { key: 'outlineColor', label: 'Outline color', type: 'color', default: '#ffffff', showIf: (v) => v.outline > 0 },
      { key: 'margin', label: 'Margin', type: 'range', min: 0, max: 60, default: 16, unit: ' px' },
      { key: 'text', label: 'Text (optional)', type: 'text', default: '', placeholder: 'e.g. Good morning!' },
      { key: 'textColor', label: 'Text color', type: 'color', default: '#ffffff', showIf: (v) => !!v.text },
      { key: 'textSize', label: 'Text size', type: 'range', min: 24, max: 140, default: 72, unit: ' px', showIf: (v) => !!v.text },
      {
        key: 'textPos',
        label: 'Text position',
        type: 'segmented',
        options: [
          { value: 'bottom', label: 'Bottom' },
          { value: 'top', label: 'Top' },
        ],
        default: 'bottom',
        showIf: (v) => !!v.text,
      },
      { key: 'font', label: 'Font', type: 'select', options: FONT_OPTS, default: 'impact', showIf: (v) => !!v.text },
    ],
    setup: (api) => {
      const name = () => baseName(api.file?.name ?? 'sticker');
      const dl = button('Download sticker', {
        variant: 'primary',
        icon: 'download',
        onClick: () =>
          busy(dl, async () => {
            try {
              const b = await underLimit(api.renderFull(), 100 * 1024);
              downloadBlob(b, `${name()}-sticker.webp`);
              toast(`Saved 512 × 512 WebP (${formatBytes(b.size)})`);
            } catch (e) {
              fail(e);
            }
          }),
      });
      const add = button('Add to pack', {
        icon: 'plus',
        onClick: () =>
          busy(add, async () => {
            try {
              if (pack.length >= 30) throw new Error('A sticker pack can hold at most 30 stickers.');
              const c = api.renderFull();
              const blob = await underLimit(c, 100 * 1024);
              pack.push({ blob, url: URL.createObjectURL(blob), tray: await trayIcon(c) });
              drawPack();
            } catch (e) {
              fail(e);
            }
          }),
      });
      const zip = button('Download pack (ZIP)', {
        icon: 'file-archive',
        onClick: () =>
          busy(zip, async () => {
            if (!pack.length) return void toast('Add stickers to the pack first', 'error');
            try {
              await downloadZip([{ name: 'tray.png', data: pack[0].tray }, ...pack.map((s, i) => ({ name: `sticker-${String(i + 1).padStart(2, '0')}.webp`, data: s.blob }))], 'sticker-pack.zip');
            } catch (e) {
              fail(e);
            }
          }),
      });
      return {
        bottom: [
          panel(
            'Export',
            h(
              'div',
              { class: 'tk-col' },
              row(
                dl,
                button('Tray icon (96 px)', {
                  onClick: async () => {
                    try {
                      downloadBlob(await trayIcon(api.renderFull()), `${name()}-tray.png`);
                    } catch (e) {
                      fail(e);
                    }
                  },
                }),
                button('PNG', {
                  onClick: async () => {
                    try {
                      downloadBlob(await canvasToBlob(api.renderFull()), `${name()}-sticker.png`);
                    } catch (e) {
                      fail(e);
                    }
                  },
                }),
              ),
              h('div', { class: 'tk-hint' }, '512 × 512 px WebP under 100 KB, the format chat apps ask for.'),
            ),
          ),
        ],
        below: [panel('Sticker pack', h('div', { class: 'tk-col' }, count, strip, row(add, zip)))],
      };
    },
    render: (src, o) => drawSticker(src, o),
  })(root, ctx);
};

// --- highlight cover -------------------------------------------------------
async function drawHighlight(o: OptionValues, photo: HTMLCanvasElement | null, iconId = o.icon as string): Promise<HTMLCanvasElement> {
  const W = 1080;
  const H = o.size === 'story' ? 1920 : 1080;
  const c = createCanvas(W, H);
  const g = ctxOf(c);
  if (photo) {
    drawCover(g, photo, 0, 0, W, H);
    g.fillStyle = rgba(o.bg1, o.tint / 100);
    g.fillRect(0, 0, W, H);
  } else fillBackground(g, W, H, o);
  const cx = W / 2;
  const cy = H / 2;
  // The visible circle spans the full width of the cover.
  if (o.ring > 0) {
    g.beginPath();
    g.arc(cx, cy, 430, 0, Math.PI * 2);
    g.lineWidth = o.ring;
    g.strokeStyle = o.color;
    g.stroke();
  }
  const label = String(o.label ?? '').trim();
  const s = o.iconSize * 6.4;
  if (o.kind === 'icon') {
    const up = label ? 70 : 0;
    g.drawImage(await iconImage(iconId, s, o.color, o.stroke), cx - s / 2, cy - s / 2 - up, s, s);
  }
  if (o.kind === 'text' || label) {
    const text = o.kind === 'text' ? label || 'ME' : label;
    await useFont(o.font);
    let fs = o.kind === 'text' ? s * 0.75 : 92;
    g.font = `700 ${fs}px ${FONTS[o.font]}`;
    const w = g.measureText(text).width;
    if (w > 700) fs *= 700 / w;
    g.font = `700 ${fs}px ${FONTS[o.font]}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = o.color;
    g.fillText(text, cx, o.kind === 'text' ? cy : cy + s / 2 + 20);
  }
  return c;
}

const highlight = designer({
  photo: true,
  photoLabel: 'Use a photo as background (optional)',
  filename: (o) => `highlight-${o.kind === 'icon' ? o.icon : 'text'}`,
  options: [
    {
      key: 'kind',
      label: 'Content',
      type: 'segmented',
      options: [
        { value: 'icon', label: 'Icon' },
        { value: 'text', label: 'Text or emoji' },
      ],
      default: 'icon',
    },
    { key: 'icon', label: 'Icon', type: 'select', options: iconOptions, default: 'plane', showIf: (v) => v.kind === 'icon' },
    { key: 'label', label: 'Text or emoji', type: 'text', default: '', placeholder: 'Optional, e.g. Travel' },
    { key: 'font', label: 'Font', type: 'select', options: FONT_OPTS, default: 'display', showIf: (v) => v.kind === 'text' || !!v.label },
    { key: 'color', label: 'Icon and text color', type: 'color', default: '#ffffff' },
    { key: 'iconSize', label: 'Size', type: 'range', min: 25, max: 100, default: 60, unit: '%' },
    { key: 'stroke', label: 'Icon line width', type: 'range', min: 0.5, max: 3, step: 0.25, default: 1.5, showIf: (v) => v.kind === 'icon' },
    { key: 'ring', label: 'Inner ring', type: 'range', min: 0, max: 40, default: 0, unit: ' px' },
    ...BG_OPTS('#f4845f', '#7b2d8b'),
    { key: 'tint', label: 'Color over photo', type: 'range', min: 0, max: 90, default: 45, unit: '%' },
    {
      key: 'size',
      label: 'Size',
      type: 'select',
      options: [
        { value: 'story', label: 'Story, 1080 × 1920' },
        { value: 'square', label: 'Square, 1080 × 1080' },
      ],
      default: 'story',
    },
  ],
  draw: (o, photo) => drawHighlight(o, photo),
  note: 'Profiles show only the circle in the middle of the cover, so keep important content there.',
  extra: ({ values, photo }) => {
    const chosen = new Set(['plane', 'utensils', 'heart', 'camera', 'dumbbell']);
    const grid = h('div', { class: 'tk-row', style: 'gap:6px' });
    const label = h('span', { class: 'tk-hint' });
    const sync = () => (label.textContent = `${chosen.size} selected`);
    for (const i of PIX_ICONS) {
      const b = h('button', { type: 'button', class: 'tk-btn sm', title: i.label, 'aria-label': i.label, 'aria-pressed': String(chosen.has(i.id)), html: i.svg });
      const paint = () => {
        const on = chosen.has(i.id);
        b.setAttribute('aria-pressed', String(on));
        b.style.outline = on ? '2px solid var(--accent)' : '';
      };
      paint();
      b.addEventListener('click', () => {
        if (chosen.has(i.id)) chosen.delete(i.id);
        else chosen.add(i.id);
        paint();
        sync();
      });
      grid.append(b);
    }
    sync();
    const zip = button('Download set (ZIP)', {
      icon: 'file-archive',
      onClick: () =>
        busy(zip, async () => {
          if (!chosen.size) return void toast('Choose at least one icon', 'error');
          try {
            const files: { name: string; data: Blob }[] = [];
            for (const id of chosen) files.push({ name: `highlight-${id}.png`, data: await canvasToBlob(await drawHighlight({ ...values, kind: 'icon', label: '' }, photo(), id)) });
            await downloadZip(files, 'highlight-covers.zip');
          } catch (e: any) {
            toast(e?.message ?? String(e), 'error', 4000);
          }
        }),
    });
    return [panel('Matching set', h('div', { class: 'tk-col' }, h('div', { class: 'tk-hint' }, 'Pick several icons to export covers in the same style.'), grid, row(zip, label)))];
  },
});

// --- logo ------------------------------------------------------------------
const measure = (() => {
  let g: CanvasRenderingContext2D | null = null;
  return (text: string, font: string, spacing: number) => {
    g ??= ctxOf(createCanvas(8, 8));
    g.font = font;
    return g.measureText(text).width + spacing * [...text].length;
  };
})();

const logo = generatorTool({
  options: [
    { key: 'name', label: 'Name', type: 'text', default: 'Green Leaf', placeholder: 'Your brand' },
    { key: 'tag', label: 'Tagline (optional)', type: 'text', default: 'Organic kitchen' },
    { key: 'icon', label: 'Icon', type: 'select', options: iconOptions, default: 'leaf', showIf: (v) => v.layout !== 'text' },
    {
      key: 'layout',
      label: 'Layout',
      type: 'segmented',
      options: [
        { value: 'left', label: 'Icon left' },
        { value: 'top', label: 'Icon top' },
        { value: 'icon', label: 'Icon only' },
        { value: 'text', label: 'Text only' },
      ],
      default: 'left',
    },
    {
      key: 'badge',
      label: 'Icon background',
      type: 'select',
      options: [
        { value: 'none', label: 'None' },
        { value: 'circle', label: 'Circle' },
        { value: 'rounded', label: 'Rounded square' },
        { value: 'hexagon', label: 'Hexagon' },
        { value: 'ring', label: 'Ring' },
      ],
      default: 'rounded',
      showIf: (v) => v.layout !== 'text',
    },
    { key: 'accent', label: 'Brand color', type: 'color', default: '#15803d' },
    { key: 'iconColor', label: 'Icon color', type: 'color', default: '#ffffff', showIf: (v) => v.layout !== 'text' && !['none', 'ring'].includes(v.badge) },
    { key: 'textColor', label: 'Text color', type: 'color', default: '#14261b', showIf: (v) => v.layout !== 'icon' },
    { key: 'font', label: 'Font', type: 'select', options: FONT_OPTS, default: 'display', showIf: (v) => v.layout !== 'icon' },
    { key: 'weight', label: 'Boldness', type: 'select', options: ['400', '500', '600', '700', '800'], default: '700', showIf: (v) => v.layout !== 'icon' },
    { key: 'spacing', label: 'Letter spacing', type: 'range', min: -5, max: 40, default: -1, showIf: (v) => v.layout !== 'icon' },
    { key: 'upper', label: 'Capital letters', type: 'checkbox', default: false, showIf: (v) => v.layout !== 'icon' },
    { key: 'stroke', label: 'Icon line width', type: 'range', min: 1, max: 3, step: 0.25, default: 2, showIf: (v) => v.layout !== 'text' },
    { key: 'clear', label: 'Transparent background', type: 'checkbox', default: true },
    { key: 'bg', label: 'Background color', type: 'color', default: '#ffffff', showIf: (v) => !v.clear },
  ],
  generate: async (o) => {
    let name = String(o.name ?? '').trim();
    let tag = String(o.tag ?? '').trim();
    if (o.upper) {
      name = name.toUpperCase();
      tag = tag.toUpperCase();
    }
    const showIcon = o.layout !== 'text';
    const showText = o.layout !== 'icon' && (name || tag);
    if (!showIcon && !showText) throw new Error('Type a name for the logo.');
    if (showText) await useFont(o.font, Number(o.weight));
    const pad = 60;
    const box = 200;
    const fs = 120;
    const ts = 46;
    const nameFont = `${o.weight} ${fs}px ${FONTS[o.font]}`;
    const tagFont = `500 ${ts}px ${FONTS[o.font]}`;
    const ls = Number(o.spacing);
    const tls = Math.max(0, ls * 0.5);
    const nw = name && showText ? measure(name, nameFont, ls) - ls : 0;
    const tw = tag && showText ? measure(tag, tagFont, tls) - tls : 0;
    const textW = Math.max(nw, tw);
    const textH = showText ? (name ? fs * 0.95 : 0) + (tag ? ts * 1.35 : 0) : 0;
    const side = o.layout === 'left';
    const gap = showIcon && showText ? 44 : 0;
    const innerW = side ? box + gap + textW : Math.max(showIcon ? box : 0, textW);
    const innerH = side ? Math.max(box, textH) : (showIcon ? box : 0) + gap + textH;
    const W = Math.ceil(innerW + pad * 2);
    const H = Math.ceil(innerH + pad * 2);
    const ix = side ? pad : (W - box) / 2;
    const iy = side ? (H - box) / 2 : pad;
    const tx = side ? pad + box + gap : W / 2;
    const top = side ? (H - textH) / 2 : pad + (showIcon ? box + gap : 0);
    const nameY = top + fs * 0.78;
    const tagY = top + (name ? fs * 0.95 : 0) + ts * 1.05;

    const filled = !['none', 'ring'].includes(o.badge);
    const iconColor = filled ? o.iconColor : o.accent;
    const is = o.badge === 'none' ? box : box * (o.badge === 'rounded' ? 0.62 : 0.56);
    const hex = Array.from({ length: 6 }, (_, i) => [ix + box / 2 + (box / 2) * Math.sin((i * Math.PI) / 3), iy + box / 2 - (box / 2) * Math.cos((i * Math.PI) / 3)]);
    const n2 = (v: number) => String(Math.round(v * 100) / 100);

    // SVG
    const parts: string[] = [];
    if (!o.clear) parts.push(`<rect width="${W}" height="${H}" fill="${o.bg}"/>`);
    if (showIcon) {
      if (o.badge === 'circle') parts.push(`<circle cx="${n2(ix + box / 2)}" cy="${n2(iy + box / 2)}" r="${box / 2}" fill="${o.accent}"/>`);
      if (o.badge === 'ring') parts.push(`<circle cx="${n2(ix + box / 2)}" cy="${n2(iy + box / 2)}" r="${box / 2 - 6}" fill="none" stroke="${o.accent}" stroke-width="10"/>`);
      if (o.badge === 'rounded') parts.push(`<rect x="${n2(ix)}" y="${n2(iy)}" width="${box}" height="${box}" rx="${box * 0.24}" fill="${o.accent}"/>`);
      if (o.badge === 'hexagon') parts.push(`<polygon points="${hex.map((p) => p.map(n2).join(',')).join(' ')}" fill="${o.accent}" stroke="${o.accent}" stroke-width="12" stroke-linejoin="round"/>`);
      parts.push(iconGroup(o.icon, ix + (box - is) / 2, iy + (box - is) / 2, is, iconColor, o.stroke));
    }
    const anchor = side ? 'start' : 'middle';
    const fam = escapeHtml(FONTS[o.font]);
    // With centred text, trailing letter spacing would push the word off centre.
    const nx = side ? tx : tx + ls / 2;
    const gx = side ? tx : tx + tls / 2;
    if (showText && name) parts.push(`<text x="${n2(nx)}" y="${n2(nameY)}" text-anchor="${anchor}" font-family="${fam}" font-size="${fs}" font-weight="${o.weight}" letter-spacing="${ls}" fill="${o.textColor}">${escapeHtml(name)}</text>`);
    if (showText && tag) parts.push(`<text x="${n2(gx)}" y="${n2(tagY)}" text-anchor="${anchor}" font-family="${fam}" font-size="${ts}" font-weight="500" letter-spacing="${n2(tls)}" fill="${o.accent}">${escapeHtml(tag)}</text>`);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="max-width:100%;height:auto">${parts.join('')}</svg>`;

    // Canvas at 2x, drawn directly because web fonts are not available to SVG images.
    const k = 2;
    const c = createCanvas(W * k, H * k);
    const g = ctxOf(c);
    g.scale(k, k);
    if (!o.clear) {
      g.fillStyle = o.bg;
      g.fillRect(0, 0, W, H);
    }
    if (showIcon) {
      g.fillStyle = g.strokeStyle = o.accent;
      if (o.badge === 'circle' || o.badge === 'ring') {
        g.beginPath();
        g.arc(ix + box / 2, iy + box / 2, o.badge === 'ring' ? box / 2 - 6 : box / 2, 0, Math.PI * 2);
        g.lineWidth = 10;
        if (o.badge === 'ring') g.stroke();
        else g.fill();
      } else if (o.badge === 'rounded') {
        roundRectPath(g, ix, iy, box, box, box * 0.24);
        g.fill();
      } else if (o.badge === 'hexagon') {
        g.beginPath();
        hex.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.closePath();
        g.lineWidth = 12;
        g.lineJoin = 'round';
        g.fill();
        g.stroke();
      }
      g.drawImage(await iconImage(o.icon, is * k, iconColor, o.stroke), ix + (box - is) / 2, iy + (box - is) / 2, is, is);
    }
    const spaced = (t: string, x: number, y: number, font: string, sp: number, color: string, width: number) => {
      g.font = font;
      g.fillStyle = color;
      g.textAlign = 'left';
      let cx = side ? x : x - width / 2;
      if (!sp) return g.fillText(t, cx, y);
      if ('letterSpacing' in (g as object)) {
        (g as any).letterSpacing = `${sp}px`;
        g.fillText(t, cx, y);
        (g as any).letterSpacing = '0px';
        return;
      }
      for (const ch of t) {
        g.fillText(ch, cx, y);
        cx += g.measureText(ch).width + sp;
      }
    };
    if (showText && name) spaced(name, tx, nameY, nameFont, ls, o.textColor, nw);
    if (showText && tag) spaced(tag, tx, tagY, tagFont, tls, o.accent, tw);
    const slug = (name || o.icon).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'my';
    return {
      canvas: c,
      filename: `${slug}-logo.png`,
      element: row(
        downloadButton('SVG (scalable)', () => svg, `${slug}-logo.svg`, 'image/svg+xml'),
        copyButton(() => svg, 'Copy SVG code'),
        h('span', { class: 'tk-hint' }, `PNG ${c.width} × ${c.height} px`),
      ),
    };
  },
});

// --- banner ----------------------------------------------------------------
const BANNERS: Record<string, [number, number]> = {
  web: [1920, 600],
  share: [1200, 628],
  email: [1200, 400],
  leader: [728, 90],
  rect: [300, 250],
  sky: [160, 600],
  billboard: [970, 250],
  print: [3000, 1000],
};

const banner = designer({
  photo: true,
  filename: (o) => `banner-${Math.round(o.w)}x${Math.round(o.h)}`,
  onOption: (key, o, set) => {
    if (key === 'preset' && BANNERS[o.preset]) {
      set('w', BANNERS[o.preset][0]);
      set('h', BANNERS[o.preset][1]);
    } else if (key === 'w' || key === 'h') set('preset', 'custom');
  },
  options: [
    {
      key: 'preset',
      label: 'Size',
      type: 'select',
      options: [
        { value: 'web', label: 'Website header, 1920 × 600' },
        { value: 'share', label: 'Link preview, 1200 × 628' },
        { value: 'email', label: 'Email header, 1200 × 400' },
        { value: 'leader', label: 'Ad leaderboard, 728 × 90' },
        { value: 'rect', label: 'Ad rectangle, 300 × 250' },
        { value: 'sky', label: 'Ad skyscraper, 160 × 600' },
        { value: 'billboard', label: 'Ad billboard, 970 × 250' },
        { value: 'print', label: 'Print banner 3:1, 3000 × 1000' },
        { value: 'custom', label: 'Custom size' },
      ],
      default: 'web',
    },
    { key: 'w', label: 'Width (px)', type: 'number', min: 50, max: 8000, step: 1, default: 1920, width: 'sm' },
    { key: 'h', label: 'Height (px)', type: 'number', min: 50, max: 8000, step: 1, default: 600, width: 'sm' },
    { key: 'title', label: 'Headline', type: 'textarea', rows: 2, default: 'Summer sale starts today' },
    { key: 'sub', label: 'Second line', type: 'text', default: 'Up to 40% off on everything this week' },
    { key: 'cta', label: 'Button text', type: 'text', default: 'Shop now' },
    {
      key: 'align',
      label: 'Alignment',
      type: 'segmented',
      options: [
        { value: 'left', label: 'Left' },
        { value: 'center', label: 'Center' },
        { value: 'right', label: 'Right' },
      ],
      default: 'left',
    },
    { key: 'font', label: 'Font', type: 'select', options: FONT_OPTS, default: 'display' },
    { key: 'textSize', label: 'Text size', type: 'range', min: 30, max: 150, default: 100, unit: '%' },
    { key: 'color', label: 'Text color', type: 'color', default: '#ffffff' },
    { key: 'btn', label: 'Button color', type: 'color', default: '#ffd43b' },
    ...BG_OPTS('#1d3557', '#2a9d8f'),
    {
      key: 'deco',
      label: 'Decoration',
      type: 'select',
      options: [
        { value: 'circles', label: 'Circles' },
        { value: 'stripes', label: 'Diagonal stripes' },
        { value: 'dots', label: 'Dots' },
        { value: 'none', label: 'None' },
      ],
      default: 'circles',
    },
    { key: 'dim', label: 'Color over photo', type: 'range', min: 0, max: 95, default: 55, unit: '%', hint: 'Only used with a background photo.' },
  ],
  draw: async (o, photo) => {
    const W = Math.round(Number(o.w));
    const H = Math.round(Number(o.h));
    if (!(W >= 50 && H >= 50 && W <= 8000 && H <= 8000)) throw new Error('Enter a width and height between 50 and 8000 px.');
    await useFont(o.font);
    const c = createCanvas(W, H);
    const g = ctxOf(c);
    if (photo) {
      drawCover(g, photo, 0, 0, W, H);
      g.globalAlpha = o.dim / 100;
      fillBackground(g, W, H, o);
      g.globalAlpha = 1;
    } else fillBackground(g, W, H, o);
    const m = Math.min(W, H);
    g.save();
    g.globalAlpha = 0.1;
    g.fillStyle = g.strokeStyle = '#ffffff';
    if (o.deco === 'circles') {
      const side = o.align === 'right' ? 0 : 1;
      for (const [x, y, r] of [
        [0.95, 0.1, 0.55],
        [0.82, 0.95, 0.38],
        [0.7, 0.2, 0.14],
      ]) {
        g.beginPath();
        g.arc((side ? x : 1 - x) * W, y * H, r * m, 0, Math.PI * 2);
        g.fill();
      }
    } else if (o.deco === 'stripes') {
      g.lineWidth = m * 0.06;
      for (let x = -H; x < W + H; x += m * 0.2) {
        g.beginPath();
        g.moveTo(x, H + 10);
        g.lineTo(x + H, -10);
        g.stroke();
      }
    } else if (o.deco === 'dots') {
      const st = Math.max(8, m * 0.08);
      for (let y = st / 2; y < H; y += st)
        for (let x = st / 2; x < W; x += st) {
          g.beginPath();
          g.arc(x, y, st * 0.13, 0, Math.PI * 2);
          g.fill();
        }
    }
    g.restore();
    const title = String(o.title ?? '').trim();
    const sub = String(o.sub ?? '').trim();
    const cta = String(o.cta ?? '').trim();
    const flat = W / H > 5; // leaderboard: button sits beside the text
    const pad = Math.max(8, m * (flat ? 0.16 : 0.11));
    const F = FONTS[o.font];
    // Shrink everything together until it fits the box.
    let fs = Math.min(H * (flat ? 0.4 : 0.2), W * (W < H ? 0.17 : 0.09)) * (o.textSize / 100);
    let tl: string[] = [];
    let sl: string[] = [];
    let total = 0;
    let ctaW = 0;
    for (let i = 0; i < 60; i++) {
      g.font = `700 ${fs * 0.4}px ${F}`;
      ctaW = cta ? g.measureText(cta).width + fs * 0.8 : 0;
      const maxW = W - 2 * pad - (flat && cta ? ctaW + pad : 0);
      g.font = `800 ${fs}px ${F}`;
      tl = title ? wrapText(g, title, maxW) : [];
      const over = Math.max(0, ...tl.map((t) => g.measureText(t).width)) > maxW || (!title.includes('\n') && tl.length > 4);
      g.font = `400 ${fs * 0.45}px ${F}`;
      sl = sub ? wrapText(g, sub, maxW) : [];
      total = tl.length * fs * 1.12 + (sl.length ? fs * 0.25 + sl.length * fs * 0.6 : 0) + (cta && !flat ? fs * 1.45 : 0);
      if (!over && total <= H - 2 * pad && ctaW <= W - 2 * pad) break;
      fs *= 0.94;
    }
    const ax = o.align === 'left' ? pad : o.align === 'right' ? W - pad : flat && cta ? (W - ctaW - pad) / 2 : W / 2;
    const shiftLeft = flat && cta && o.align === 'right' ? ctaW + pad : 0;
    g.textAlign = o.align;
    g.textBaseline = 'middle';
    g.fillStyle = o.color;
    let y = (H - total) / 2;
    g.font = `800 ${fs}px ${F}`;
    for (const t of tl) {
      g.fillText(t, ax - shiftLeft, y + fs * 0.56);
      y += fs * 1.12;
    }
    if (sl.length) {
      y += fs * 0.25;
      g.globalAlpha = 0.9;
      g.font = `400 ${fs * 0.45}px ${F}`;
      for (const t of sl) {
        g.fillText(t, ax - shiftLeft, y + fs * 0.3);
        y += fs * 0.6;
      }
      g.globalAlpha = 1;
    }
    if (cta) {
      const bh = fs * 0.95;
      const bx = flat ? W - pad - ctaW : o.align === 'left' ? pad : o.align === 'right' ? W - pad - ctaW : (W - ctaW) / 2;
      const by = flat ? (H - bh) / 2 : y + fs * 0.5;
      roundRectPath(g, bx, by, ctaW, bh, bh * 0.28);
      g.fillStyle = o.btn;
      g.fill();
      g.fillStyle = luma(...hexRgb(o.btn)) > 140 ? '#111111' : '#ffffff';
      g.font = `700 ${fs * 0.4}px ${F}`;
      g.textAlign = 'center';
      g.fillText(cta, bx + ctaW / 2, by + bh * 0.52);
    }
    return c;
  },
});

// --- quote -----------------------------------------------------------------
const QUOTE_SIZES: Record<string, [number, number]> = { square: [1080, 1080], portrait: [1080, 1350], story: [1080, 1920], wide: [1600, 900], a4: [1654, 2339] };

const quote = designer({
  photo: true,
  filename: () => 'quote',
  options: [
    { key: 'text', label: 'Quote', type: 'textarea', rows: 4, default: 'Small steps every day add up to a journey worth telling.' },
    { key: 'author', label: 'Author', type: 'text', default: 'Your name' },
    {
      key: 'size',
      label: 'Size',
      type: 'select',
      options: [
        { value: 'square', label: 'Square, 1080 × 1080' },
        { value: 'portrait', label: 'Portrait, 1080 × 1350' },
        { value: 'story', label: 'Story, 1080 × 1920' },
        { value: 'wide', label: 'Wide, 1600 × 900' },
        { value: 'a4', label: 'A4 print, 200 dpi' },
      ],
      default: 'square',
    },
    { key: 'font', label: 'Font', type: 'select', options: FONT_OPTS, default: 'serif' },
    { key: 'italic', label: 'Italic', type: 'checkbox', default: false },
    { key: 'scale', label: 'Text size', type: 'range', min: 40, max: 130, default: 100, unit: '%' },
    {
      key: 'align',
      label: 'Alignment',
      type: 'segmented',
      options: [
        { value: 'left', label: 'Left' },
        { value: 'center', label: 'Center' },
      ],
      default: 'center',
    },
    { key: 'color', label: 'Text color', type: 'color', default: '#fdf6e3' },
    { key: 'accent', label: 'Accent color', type: 'color', default: '#f4a261' },
    { key: 'marks', label: 'Large quotation mark', type: 'checkbox', default: true },
    {
      key: 'frame',
      label: 'Frame',
      type: 'select',
      options: [
        { value: 'none', label: 'None' },
        { value: 'line', label: 'Thin line' },
        { value: 'corners', label: 'Corners' },
      ],
      default: 'corners',
    },
    ...BG_OPTS('#264653', '#1b2a33'),
    { key: 'dim', label: 'Color over photo', type: 'range', min: 0, max: 95, default: 60, unit: '%', hint: 'Only used with a background photo.' },
  ],
  draw: async (o, photo) => {
    const text = String(o.text ?? '').trim();
    if (!text) throw new Error('Type a quote to see the picture.');
    const [W, H] = QUOTE_SIZES[o.size];
    await useFont(o.font, 600);
    const c = createCanvas(W, H);
    const g = ctxOf(c);
    if (photo) {
      drawCover(g, photo, 0, 0, W, H);
      g.globalAlpha = o.dim / 100;
    }
    fillBackground(g, W, H, o);
    g.globalAlpha = 1;
    const m = Math.min(W, H);
    const f = m * 0.055;
    g.strokeStyle = o.accent;
    g.lineWidth = m * 0.004;
    if (o.frame === 'line') g.strokeRect(f, f, W - 2 * f, H - 2 * f);
    else if (o.frame === 'corners') {
      const l = m * 0.11;
      g.lineWidth = m * 0.007;
      for (const [x, y, sx, sy] of [
        [f, f, 1, 1],
        [W - f, f, -1, 1],
        [f, H - f, 1, -1],
        [W - f, H - f, -1, -1],
      ]) {
        g.beginPath();
        g.moveTo(x + l * sx, y);
        g.lineTo(x, y);
        g.lineTo(x, y + l * sy);
        g.stroke();
      }
    }
    const pad = m * 0.13;
    const F = FONTS[o.font];
    const author = String(o.author ?? '').trim();
    const mark = o.marks ? m * 0.13 : 0;
    const style = o.italic ? 'italic ' : '';
    let fs = m * 0.1 * (o.scale / 100);
    let lines: string[] = [];
    const extra = mark + (author ? m * 0.11 : 0);
    for (let i = 0; i < 80; i++) {
      g.font = `${style}600 ${fs}px ${F}`;
      lines = wrapText(g, text, W - 2 * pad);
      if (lines.length * fs * 1.32 + extra <= H - 2 * pad) break;
      fs *= 0.95;
    }
    let y = (H - (lines.length * fs * 1.32 + extra)) / 2;
    const x = o.align === 'left' ? pad : W / 2;
    g.textAlign = o.align;
    if (mark) {
      g.fillStyle = o.accent;
      g.textBaseline = 'top';
      g.font = `700 ${m * 0.26}px Georgia, serif`;
      g.fillText('\u201C', x, y - m * 0.03);
      y += mark;
    }
    g.textBaseline = 'middle';
    g.fillStyle = o.color;
    g.font = `${style}600 ${fs}px ${F}`;
    for (const l of lines) {
      g.fillText(l, x, y + fs * 0.66);
      y += fs * 1.32;
    }
    if (author) {
      const lw = m * 0.08;
      g.fillStyle = o.accent;
      g.fillRect(o.align === 'left' ? x : x - lw / 2, y + m * 0.03, lw, m * 0.006);
      g.font = `600 ${Math.min(fs * 0.7, m * 0.04)}px ${F}`;
      g.fillText(author, x, y + m * 0.08, W - 2 * pad);
    }
    return c;
  },
});

// --- before / after --------------------------------------------------------
const beforeAfter: ToolMount = (root, ctx) => {
  const img: (HTMLCanvasElement | null)[] = [null, null];
  let name = 'photo';
  let current: HTMLCanvasElement | null = null;
  const box = previewBox();
  const info = h('div', { class: 'tk-hint' }, 'Add both photos to see the comparison.');
  const opts = renderOptions(
    [
      {
        key: 'mode',
        label: 'Layout',
        type: 'select',
        options: [
          { value: 'side', label: 'Side by side' },
          { value: 'stack', label: 'One above the other' },
          { value: 'split', label: 'Split in one picture' },
          { value: 'diagonal', label: 'Diagonal split' },
        ],
        default: 'side',
      },
      { key: 'pos', label: 'Split position', type: 'range', min: 5, max: 95, default: 50, unit: '%', showIf: (v) => v.mode === 'split' || v.mode === 'diagonal' },
      { key: 'labels', label: 'Show labels', type: 'checkbox', default: true },
      { key: 'a', label: 'First label', type: 'text', default: 'Before', showIf: (v) => v.labels },
      { key: 'b', label: 'Second label', type: 'text', default: 'After', showIf: (v) => v.labels },
      {
        key: 'where',
        label: 'Label position',
        type: 'segmented',
        options: [
          { value: 'top', label: 'Top' },
          { value: 'bottom', label: 'Bottom' },
        ],
        default: 'top',
        showIf: (v) => v.labels,
      },
      { key: 'line', label: 'Divider width', type: 'range', min: 0, max: 40, default: 8, unit: ' px' },
      { key: 'color', label: 'Divider color', type: 'color', default: '#ffffff' },
      { key: 'width', label: 'Output width', type: 'select', options: ['1080', '1600', '2400', '3200'].map((v) => ({ value: v, label: `${v} px` })), default: '1600' },
    ],
    () => draw(),
    { stack: true },
  );
  function draw() {
    const [a, b] = img;
    if (!a || !b) return;
    const o = opts.values;
    const W = Number(o.width);
    const k = W / 1600;
    const line = o.line * k;
    const one = o.mode === 'side' ? (W - line) / 2 : W;
    const hh = one * (a.height / a.width);
    const H = o.mode === 'stack' ? hh * 2 + line : hh;
    if (H > 12000) {
      toast('These photos are too tall for this width. Choose a smaller output width.', 'error', 3500);
      return;
    }
    const c = createCanvas(W, H);
    const g = ctxOf(c);
    g.fillStyle = o.color;
    g.fillRect(0, 0, W, H);
    const bx = o.mode === 'side' ? one + line : 0;
    const by = o.mode === 'stack' ? hh + line : 0;
    // The second photo is cropped to the shape of the first, so both match.
    drawCover(g, a, 0, 0, one, hh);
    if (o.mode === 'side' || o.mode === 'stack') drawCover(g, b, bx, by, one, hh);
    else {
      const x = (o.pos / 100) * W;
      const d = o.mode === 'diagonal' ? Math.min(W * 0.18, H * 0.4) : 0;
      g.save();
      g.beginPath();
      g.moveTo(x + d, 0);
      g.lineTo(W, 0);
      g.lineTo(W, H);
      g.lineTo(x - d, H);
      g.closePath();
      if (x + d < W) g.clip();
      else {
        g.beginPath();
        g.moveTo(W, ((x + d - W) / (2 * d)) * H);
        g.lineTo(W, H);
        g.lineTo(x - d, H);
        g.closePath();
        g.clip();
      }
      drawCover(g, b, 0, 0, W, H);
      g.restore();
      if (line) {
        g.beginPath();
        g.moveTo(x + d, 0);
        g.lineTo(x - d, H);
        g.lineWidth = line;
        g.strokeStyle = o.color;
        g.stroke();
      }
    }
    if (o.labels) {
      const fs = clamp(Math.min(one, hh) * 0.055, 18 * k, 64 * k);
      g.font = `700 ${fs}px ${FONTS.modern}`;
      g.textBaseline = 'middle';
      const tag = (t: string, x: number, y0: number, right: boolean) => {
        if (!t) return;
        const w = g.measureText(t).width + fs * 1.2;
        const bh = fs * 1.7;
        const m = fs * 0.7;
        const lx = right ? x - w - m : x + m;
        const ly = o.where === 'top' ? y0 + m : y0 + hh - bh - m;
        roundRectPath(g, lx, ly, w, bh, fs * 0.35);
        g.fillStyle = 'rgba(0,0,0,.62)';
        g.fill();
        g.fillStyle = '#ffffff';
        g.textAlign = 'center';
        g.fillText(t, lx + w / 2, ly + bh * 0.53);
      };
      tag(String(o.a ?? '').trim(), 0, 0, false);
      if (o.mode === 'side') tag(String(o.b ?? '').trim(), bx, 0, false);
      else if (o.mode === 'stack') tag(String(o.b ?? '').trim(), 0, by, false);
      else tag(String(o.b ?? '').trim(), W, 0, true);
    }
    current = c;
    setChildren(box, c);
    info.textContent = `${c.width} × ${c.height} px`;
  }
  const drops = ['Before', 'After'].map((label, i) => {
    const thumb = h('div', { class: 'tk-hint' }, 'No photo yet');
    const load = async (f: File) => {
      try {
        img[i] = limited(await fileToCanvas(f), 3600);
        if (i === 0) name = baseName(f.name);
        thumb.textContent = `${f.name} · ${img[i]!.width} × ${img[i]!.height} px`;
        draw();
      } catch (e: any) {
        toast(`${f.name}: ${e?.message ?? e}`, 'error', 4500);
      }
    };
    return {
      load,
      el: panel(
        `${label} photo`,
        dropzone({
          accept: IMAGE_ACCEPT,
          compact: true,
          multiple: i === 0,
          paste: i === 0,
          ctx: i === 0 ? ctx : undefined,
          label: `Choose the "${label.toLowerCase()}" photo`,
          hint: i === 0 ? 'Drop two photos here to fill both' : 'The photo stays on your device',
          onFiles: (fs) => {
            void load(fs[0]);
            if (i === 0 && fs[1]) void drops[1].load(fs[1]);
          },
        }),
        h('div', { style: 'margin-top:8px' }, thumb),
      ),
    };
  });
  const save = (label: string, fmt: 'jpeg' | 'png', primary: boolean) =>
    button(label, {
      icon: 'download',
      variant: primary ? 'primary' : 'secondary',
      onClick: async () => {
        if (!current) return toast('Add both photos first', 'error');
        const { blob, ext } = await encodeAs(current, fmt);
        downloadBlob(blob, `${name}-before-after.${ext}`);
      },
    });
  root.append(
    stack(
      h('div', { class: 'tk-grid-2' }, drops[0].el, drops[1].el),
      sideLayout(
        h(
          'div',
          { class: 'tk-col' },
          panel(
            'Settings',
            opts.el,
            h(
              'div',
              { style: 'margin-top:12px' },
              button('Swap photos', {
                size: 'sm',
                onClick: () => {
                  img.reverse();
                  draw();
                },
              }),
            ),
          ),
        ),
        panel({ title: 'Preview', actions: [save('JPG', 'jpeg', true), save('PNG', 'png', false)] }, box, h('div', { style: 'margin-top:8px' }, info)),
      ),
    ),
  );
};

export default {
  'whatsapp-sticker-maker': sticker,
  'instagram-highlight-cover': highlight,
  'logo-maker': logo,
  'banner-maker': banner,
  'quote-image-maker': quote,
  'before-after-image': beforeAfter,
};
