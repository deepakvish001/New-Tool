/**
 * Reusable batchImageTool configurations for images-a: compress, convert, resize, geometry.
 */
import { h, createCanvas, canEncode, type Child } from '../../lib/ui';
import type { OptionSpec, OptionValues } from '../../lib/options';
import type { BatchApi, BatchConfig, ExportValues } from './_a-batch';
import {
  encodeCanvas,
  encodePNGQuantized,
  FMT,
  fmtOfFile,
  resizeHQ,
  toCanvas,
  rotateCanvas,
  flipCanvas,
  ctx2d,
  parseRatio,
  type OutFmt,
} from './_a-img';
import { chips } from './_a-ui';

// ---------------------------------------------------------------------------
// Compression
// ---------------------------------------------------------------------------
const MAXDIM: OptionSpec = {
  key: 'maxdim',
  label: 'Also shrink large photos',
  type: 'select',
  options: [
    { value: '0', label: 'No, keep dimensions' },
    { value: '3840', label: 'Longest side 3840 px (4K)' },
    { value: '2560', label: 'Longest side 2560 px' },
    { value: '1920', label: 'Longest side 1920 px (Full HD)' },
    { value: '1600', label: 'Longest side 1600 px' },
    { value: '1280', label: 'Longest side 1280 px' },
    { value: '1024', label: 'Longest side 1024 px' },
    { value: '800', label: 'Longest side 800 px' },
  ],
  default: '0',
  hint: 'Resizing is the biggest saving for camera photos.',
};

export function shrinkTo(src: HTMLCanvasElement, maxdim: number, scale = 1): HTMLCanvasElement {
  const m = maxdim * scale;
  if (!maxdim || Math.max(src.width, src.height) <= m) return src;
  const s = m / Math.max(src.width, src.height);
  return resizeHQ(src, src.width * s, src.height * s);
}

/** Resolve a compress-style format choice ('same' | fmt) for a file. */
export function pickFmt(choice: string, file: File): OutFmt {
  if (choice && choice !== 'same') return choice as OutFmt;
  const f = fmtOfFile(file);
  return f === 'jpeg' || f === 'png' || f === 'webp' || f === 'avif' ? f : f === 'bmp' || f === 'gif' ? 'png' : 'jpeg';
}

export function compressConfig(over: Partial<BatchConfig> & { defaultQuality?: number } = {}): BatchConfig {
  const q = over.defaultQuality ?? 75;
  return {
    options: [
      {
        key: 'fmt',
        label: 'Output format',
        type: 'select',
        options: [
          { value: 'same', label: 'Same as input' },
          { value: 'jpeg', label: 'JPG – best for photos' },
          { value: 'webp', label: 'WebP – smaller, modern' },
          { value: 'avif', label: 'AVIF – smallest (if supported)' },
          { value: 'png', label: 'PNG – graphics & transparency' },
        ],
        default: 'same',
      },
      {
        key: 'quality',
        label: 'Quality',
        type: 'range',
        min: 5,
        max: 100,
        default: q,
        unit: '%',
        hint: '60–80% looks the same to most people and saves a lot.',
        showIf: (v) => v.fmt !== 'png',
      },
      {
        key: 'colors',
        label: 'PNG colors',
        type: 'select',
        options: [
          { value: '256', label: '256 colors (recommended)' },
          { value: '128', label: '128 colors' },
          { value: '64', label: '64 colors' },
          { value: '32', label: '32 colors' },
          { value: '16', label: '16 colors' },
          { value: '0', label: 'Lossless (no color reduction)' },
        ],
        default: '256',
        hint: 'Reducing colors (like TinyPNG) makes PNGs much smaller.',
        showIf: (v) => v.fmt === 'png' || v.fmt === 'same',
      },
      { key: 'dither', label: 'Smooth gradients (dithering)', type: 'checkbox', default: true, showIf: (v) => (v.fmt === 'png' || v.fmt === 'same') && v.colors !== '0' },
      MAXDIM,
      { key: 'bg', label: 'Background for transparent areas (JPG)', type: 'color', default: '#ffffff', showIf: (v) => v.fmt === 'jpeg' },
    ],
    process: (src, o, info) => shrinkTo(src, Number(o.maxdim), info.scale),
    encode: async (out, o, _ex, info) => {
      let fmt = pickFmt(o.fmt, info.item.file);
      let note: string | undefined;
      if (fmt === 'avif' && !(await canEncode('image/avif'))) {
        fmt = 'webp';
        note = 'This browser cannot write AVIF, so WebP was used instead.';
      }
      if (fmt === 'png' && Number(o.colors) > 0) return { blob: await encodePNGQuantized(out, Number(o.colors), !!o.dither), fmt };
      const r = await encodeCanvas(out, fmt, Number(o.quality) / 100, o.bg || '#ffffff');
      return { blob: r.blob, fmt: r.fmt, note: r.note ?? note };
    },
    fixedFormat: true,
    defaultFormat: 'same',
    quality: false,
    showBg: false,
    keepSmaller: true,
    previewMode: 'encoded',
    compare: true,
    auto: true,
    suffix: '-compressed',
    zipName: 'compressed-images.zip',
    ...over,
  };
}

// ---------------------------------------------------------------------------
// Conversion
// ---------------------------------------------------------------------------
export function convertConfig(over: Partial<BatchConfig> = {}): BatchConfig {
  return {
    formats: ['jpeg', 'png', 'webp', 'avif', 'gif', 'bmp'],
    defaultFormat: 'png',
    allowSame: false,
    quality: 0.92,
    previewMode: 'encoded',
    compare: false,
    auto: true,
    suffix: '',
    zipName: 'converted-images.zip',
    describe: (r) => `${r.width} × ${r.height} px`,
    ...over,
  };
}

// ---------------------------------------------------------------------------
// Resize
// ---------------------------------------------------------------------------
const SIZE_PRESETS: { value: string; label: string; w: number; h: number }[] = [
  { value: '1920x1080', label: 'Full HD 1920 × 1080', w: 1920, h: 1080 },
  { value: '1280x720', label: 'HD 1280 × 720', w: 1280, h: 720 },
  { value: '3840x2160', label: '4K 3840 × 2160', w: 3840, h: 2160 },
  { value: '1080x1080', label: 'Instagram square 1080 × 1080', w: 1080, h: 1080 },
  { value: '1080x1350', label: 'Instagram portrait 1080 × 1350', w: 1080, h: 1350 },
  { value: '1080x1920', label: 'Story / Reel 1080 × 1920', w: 1080, h: 1920 },
  { value: '1200x630', label: 'Facebook / OG link 1200 × 630', w: 1200, h: 630 },
  { value: '1600x900', label: 'X (Twitter) post 1600 × 900', w: 1600, h: 900 },
  { value: '1584x396', label: 'LinkedIn banner 1584 × 396', w: 1584, h: 396 },
  { value: '1280x720t', label: 'YouTube thumbnail 1280 × 720', w: 1280, h: 720 },
  { value: '800x600', label: '800 × 600', w: 800, h: 600 },
  { value: '640x480', label: '640 × 480', w: 640, h: 480 },
  { value: '512x512', label: 'Icon 512 × 512', w: 512, h: 512 },
];

export function resizeOptions(defaults: { mode?: string; long?: number; noUp?: boolean; pct?: number } = {}): OptionSpec[] {
  return [
    {
      key: 'mode',
      label: 'Resize by',
      type: 'segmented',
      options: [
        { value: 'size', label: 'Size (px)' },
        { value: 'pct', label: 'Percent' },
        { value: 'long', label: 'Longest side' },
      ],
      default: defaults.mode ?? 'size',
    },
    {
      key: 'preset',
      label: 'Preset',
      type: 'select',
      options: [{ value: '', label: 'Custom size' }, ...SIZE_PRESETS.map((p) => ({ value: p.value, label: p.label }))],
      default: '',
      showIf: (v) => v.mode === 'size',
    },
    { key: 'w', label: 'Width (px)', type: 'number', min: 1, max: 20000, step: 1, placeholder: 'auto', width: 'sm', showIf: (v) => v.mode === 'size' },
    { key: 'h', label: 'Height (px)', type: 'number', min: 1, max: 20000, step: 1, placeholder: 'auto', width: 'sm', showIf: (v) => v.mode === 'size' },
    { key: 'keep', label: 'Keep aspect ratio', type: 'checkbox', default: true, showIf: (v) => v.mode === 'size' },
    {
      key: 'fit',
      label: 'When the shape differs',
      type: 'select',
      options: [
        { value: 'cover', label: 'Fill and crop (cover)' },
        { value: 'contain', label: 'Fit inside and pad (contain)' },
        { value: 'stretch', label: 'Stretch to exact size' },
      ],
      default: 'cover',
      showIf: (v) => v.mode === 'size' && !v.keep,
    },
    { key: 'pad', label: 'Padding color', type: 'color', default: '#ffffff', showIf: (v) => v.mode === 'size' && !v.keep && v.fit === 'contain' && !v.padT },
    { key: 'padT', label: 'Transparent padding', type: 'checkbox', default: false, showIf: (v) => v.mode === 'size' && !v.keep && v.fit === 'contain' },
    { key: 'pct', label: 'Scale', type: 'range', min: 1, max: 400, default: defaults.pct ?? 50, unit: '%', showIf: (v) => v.mode === 'pct' },
    { key: 'long', label: 'Longest side (px)', type: 'number', min: 1, max: 20000, step: 1, default: defaults.long ?? 1920, showIf: (v) => v.mode === 'long' },
    { key: 'noUp', label: "Don't enlarge smaller images", type: 'checkbox', default: defaults.noUp ?? false },
  ];
}

/** Target size and fitting for an image of W×H. */
export function resizeTarget(W: number, H: number, o: OptionValues): { w: number; h: number; fit: 'stretch' | 'contain' | 'cover'; dw: number; dh: number } {
  const noUp = !!o.noUp;
  const clampS = (s: number) => (noUp ? Math.min(1, s) : s);
  if (o.mode === 'pct') {
    const s = clampS((Number(o.pct) || 100) / 100);
    const w = Math.max(1, Math.round(W * s));
    const hh = Math.max(1, Math.round(H * s));
    return { w, h: hh, fit: 'stretch', dw: w, dh: hh };
  }
  if (o.mode === 'long') {
    const L = Number(o.long);
    const s = clampS(Number.isFinite(L) && L > 0 ? L / Math.max(W, H) : 1);
    const w = Math.max(1, Math.round(W * s));
    const hh = Math.max(1, Math.round(H * s));
    return { w, h: hh, fit: 'stretch', dw: w, dh: hh };
  }
  let tw = Number(o.w);
  let th = Number(o.h);
  const hasW = Number.isFinite(tw) && tw > 0;
  const hasH = Number.isFinite(th) && th > 0;
  if (!hasW && !hasH) return { w: W, h: H, fit: 'stretch', dw: W, dh: H };
  if (o.keep || !hasW || !hasH) {
    let s = hasW && hasH ? Math.min(tw / W, th / H) : hasW ? tw / W : th / H;
    s = clampS(s);
    const w = Math.max(1, Math.round(W * s));
    const hh = Math.max(1, Math.round(H * s));
    return { w, h: hh, fit: 'stretch', dw: w, dh: hh };
  }
  if (noUp) {
    tw = Math.min(tw, W);
    th = Math.min(th, H);
  }
  tw = Math.round(tw);
  th = Math.round(th);
  const fit = (o.fit ?? 'cover') as 'stretch' | 'contain' | 'cover';
  if (fit === 'stretch') return { w: tw, h: th, fit, dw: tw, dh: th };
  const s = fit === 'contain' ? Math.min(tw / W, th / H) : Math.max(tw / W, th / H);
  return { w: tw, h: th, fit, dw: Math.max(1, Math.round(W * s)), dh: Math.max(1, Math.round(H * s)) };
}

export function resizeProcess(src: HTMLCanvasElement, o: OptionValues, info: { width: number; height: number; scale: number }): HTMLCanvasElement {
  const t = resizeTarget(info.width, info.height, o);
  const s = info.scale;
  const w = Math.max(1, Math.round(t.w * s));
  const hh = Math.max(1, Math.round(t.h * s));
  const dw = Math.max(1, Math.round(t.dw * s));
  const dh = Math.max(1, Math.round(t.dh * s));
  if (t.fit === 'stretch') return dw === src.width && dh === src.height ? src : scaleTo(src, dw, dh);
  const scaled = scaleTo(src, dw, dh);
  const c = createCanvas(w, hh);
  const g = ctx2d(c);
  if (t.fit === 'contain' && !o.padT) {
    g.fillStyle = o.pad || '#ffffff';
    g.fillRect(0, 0, w, hh);
  }
  g.drawImage(scaled, Math.round((w - dw) / 2), Math.round((hh - dh) / 2));
  return c;
}

function scaleTo(src: HTMLCanvasElement, w: number, hh: number) {
  return w < src.width || hh < src.height ? resizeHQ(src, w, hh) : toCanvas(src, w, hh);
}

/** Wire aspect-ratio syncing and presets for resize options. */
export function resizeBehaviour(key: string, v: OptionValues, api: BatchApi) {
  const it = api.current();
  if (!it) return;
  const W = it.dec.width;
  const H = it.dec.height;
  if (key === 'preset' && v.preset) {
    const p = SIZE_PRESETS.find((x) => x.value === v.preset);
    if (p) {
      api.set('keep', false);
      api.set('w', p.w);
      api.set('h', p.h);
      api.opts?.refresh();
    }
    return;
  }
  if ((key === 'w' || key === 'h') && v.preset) api.set('preset', '');
  if (!v.keep) return;
  if (key === 'w' && Number.isFinite(v.w) && v.w > 0) api.set('h', Math.max(1, Math.round((v.w * H) / W)));
  else if (key === 'h' && Number.isFinite(v.h) && v.h > 0) api.set('w', Math.max(1, Math.round((v.h * W) / H)));
  else if (key === 'keep' && Number.isFinite(v.w) && v.w > 0) api.set('h', Math.max(1, Math.round((v.w * H) / W)));
}

/** Fill width/height with the first image's size when empty. */
export function resizeInit(api: BatchApi) {
  const it = api.current();
  if (!it) return;
  const v = api.values;
  if (!Number.isFinite(v.w) && !Number.isFinite(v.h)) {
    api.set('w', it.dec.width);
    api.set('h', it.dec.height);
  }
}

/** Quick percentage / size chips under resize options. */
export function resizeQuick(api: BatchApi): Child {
  const pick = (w: number | null, pct: number | null) => {
    const it = api.current();
    if (pct !== null) {
      if (api.values.mode === 'pct') api.set('pct', pct, true);
      else if (it) {
        api.set('keep', true);
        api.set('w', Math.max(1, Math.round((it.dec.width * pct) / 100)));
        api.set('h', Math.max(1, Math.round((it.dec.height * pct) / 100)), true);
      }
    }
    void w;
  };
  return h(
    'div',
    { class: 'tk-field' },
    h('span', { class: 'tk-label' }, 'Quick scale'),
    chips(
      [
        { value: '25', label: '25%' },
        { value: '50', label: '50%' },
        { value: '75', label: '75%' },
        { value: '100', label: '100%' },
        { value: '150', label: '150%' },
        { value: '200', label: '200%' },
      ],
      { value: '', onChange: (v) => pick(null, Number(v)) },
    ),
  );
}

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------
export const RATIOS = [
  { value: '1:1', label: '1:1 Square' },
  { value: '4:5', label: '4:5 Portrait (Instagram)' },
  { value: '3:4', label: '3:4' },
  { value: '2:3', label: '2:3' },
  { value: '9:16', label: '9:16 Story / Reel' },
  { value: '4:3', label: '4:3' },
  { value: '3:2', label: '3:2 Photo' },
  { value: '16:9', label: '16:9 Widescreen' },
  { value: '21:9', label: '21:9 Ultra-wide' },
  { value: '1.91:1', label: '1.91:1 Link preview' },
  { value: 'custom', label: 'Custom…' },
];

export type Anchor = 'center' | 'top' | 'bottom' | 'left' | 'right' | 'smart';

/** Crop a canvas to a ratio (w/h) at an anchor. 'smart' keeps the most detailed area. */
export function cropToRatio(src: HTMLCanvasElement, ratio: number, anchor: Anchor = 'center'): HTMLCanvasElement {
  const W = src.width;
  const H = src.height;
  const r0 = W / H;
  if (Math.abs(r0 - ratio) < 1e-3) return src;
  let cw = W;
  let ch = H;
  if (r0 > ratio) cw = Math.round(H * ratio);
  else ch = Math.round(W / ratio);
  let x = Math.round((W - cw) / 2);
  let y = Math.round((H - ch) / 2);
  if (anchor === 'top') y = 0;
  if (anchor === 'bottom') y = H - ch;
  if (anchor === 'left') x = 0;
  if (anchor === 'right') x = W - cw;
  if (anchor === 'smart') {
    const off = smartOffset(src, cw, ch);
    x = off.x;
    y = off.y;
  }
  const c = createCanvas(cw, ch);
  ctx2d(c).drawImage(src, x, y, cw, ch, 0, 0, cw, ch);
  return c;
}

/** Find the crop window position with the most edge detail (with a gentle center bias). */
function smartOffset(src: HTMLCanvasElement, cw: number, ch: number) {
  const W = src.width;
  const H = src.height;
  const s = Math.min(1, 160 / Math.max(W, H));
  const sw = Math.max(2, Math.round(W * s));
  const sh = Math.max(2, Math.round(H * s));
  const small = toCanvas(src, sw, sh);
  const d = ctx2d(small, true).getImageData(0, 0, sw, sh).data;
  const lum = new Float32Array(sw * sh);
  for (let i = 0; i < sw * sh; i++) lum[i] = d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114;
  const horizontal = cw < W;
  const n = horizontal ? sw : sh;
  const energy = new Float32Array(n);
  for (let y = 1; y < sh - 1; y++)
    for (let x = 1; x < sw - 1; x++) {
      const i = y * sw + x;
      const gx = lum[i + 1] - lum[i - 1];
      const gy = lum[i + sw] - lum[i - sw];
      const e = Math.sqrt(gx * gx + gy * gy);
      energy[horizontal ? x : y] += e;
    }
  const win = Math.max(1, Math.round((horizontal ? cw : ch) * s));
  let best = 0;
  let bestScore = -1;
  let sum = 0;
  for (let i = 0; i < win && i < n; i++) sum += energy[i];
  const maxStart = Math.max(0, n - win);
  for (let start = 0; start <= maxStart; start++) {
    if (start > 0) sum += (energy[start + win - 1] ?? 0) - energy[start - 1];
    const centerBias = 1 - 0.15 * Math.abs(start - maxStart / 2) / Math.max(1, maxStart / 2);
    const score = sum * centerBias;
    if (score > bestScore) {
      bestScore = score;
      best = start;
    }
  }
  const off = Math.round(best / s);
  return horizontal ? { x: Math.max(0, Math.min(W - cw, off)), y: 0 } : { x: 0, y: Math.max(0, Math.min(H - ch, off)) };
}

export function ratioValue(v: OptionValues, key = 'ratio', customKey = 'custom'): number | null {
  if (v[key] === 'none' || !v[key]) return null;
  if (v[key] === 'custom') return parseRatio(String(v[customKey] || ''));
  return parseRatio(String(v[key]));
}

export function rotateFlip(src: HTMLCanvasElement, rot: number, fh: boolean, fv: boolean): HTMLCanvasElement {
  let c = src;
  if (fh || fv) c = flipCanvas(c, fh, fv);
  if (rot % 360) c = rotateCanvas(c, rot, 'expand');
  return c;
}

/** Add even padding around an image (frame). */
export function padCanvas(src: HTMLCanvasElement, pad: number, color: string | null): HTMLCanvasElement {
  if (pad <= 0) return src;
  const c = createCanvas(src.width + pad * 2, src.height + pad * 2);
  const g = ctx2d(c);
  if (color) {
    g.fillStyle = color;
    g.fillRect(0, 0, c.width, c.height);
  }
  g.drawImage(src, pad, pad);
  return c;
}

export const fmtLabel = (f: OutFmt) => FMT[f].label;
export type { ExportValues };
