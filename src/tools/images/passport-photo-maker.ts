import { h, stack, panel, button, busy, downloadBlob, toast, formatBytes, baseName, setChildren, createCanvas, debounce, canvasToBlob } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import type { ToolMount } from '../types';
import { singleImageShell } from './_a-single';
import { cropBox } from './_a-crop';
import { decodedToCanvas } from './_a-decode';
import { ctx2d, cropCanvas, resizeHQ, toCanvas } from './_a-img';
import { colorKey, composeOver, type RGB } from './_a-bg';
import { setJpegDpi } from './_a-meta';
import { chips } from './_a-ui';

interface Std {
  value: string;
  label: string;
  w: number;
  h: number;
  head: [number, number];
}
const IN = 25.4;
const STANDARDS: Std[] = [
  { value: 'in', label: 'India passport · 35 × 45 mm', w: 35, h: 45, head: [0.7, 0.8] },
  { value: 'in-visa', label: 'India visa / OCI · 2 × 2 in', w: 2 * IN, h: 2 * IN, head: [0.5, 0.69] },
  { value: 'us', label: 'USA passport & visa · 2 × 2 in', w: 2 * IN, h: 2 * IN, head: [0.5, 0.69] },
  { value: 'uk', label: 'UK passport · 35 × 45 mm', w: 35, h: 45, head: [0.64, 0.75] },
  { value: 'eu', label: 'Schengen visa / EU · 35 × 45 mm', w: 35, h: 45, head: [0.7, 0.8] },
  { value: 'ca', label: 'Canada passport · 50 × 70 mm', w: 50, h: 70, head: [0.44, 0.51] },
  { value: 'au', label: 'Australia passport · 35 × 45 mm', w: 35, h: 45, head: [0.71, 0.8] },
  { value: 'cn', label: 'China visa · 33 × 48 mm', w: 33, h: 48, head: [0.58, 0.69] },
  { value: 'jp', label: 'Japan passport · 35 × 45 mm', w: 35, h: 45, head: [0.7, 0.8] },
  { value: 'my', label: 'Malaysia passport · 35 × 50 mm', w: 35, h: 50, head: [0.6, 0.7] },
  { value: 'sg', label: 'Singapore passport · 35 × 45 mm', w: 35, h: 45, head: [0.55, 0.7] },
  { value: 'stamp', label: 'Stamp size (forms) · 20 × 25 mm', w: 20, h: 25, head: [0.6, 0.75] },
  { value: 'custom', label: 'Custom size…', w: 35, h: 45, head: [0.65, 0.75] },
];
const PAPERS: Record<string, { label: string; w: number; h: number }> = {
  '4x6': { label: '4 × 6 in (10 × 15 cm photo paper)', w: 4 * IN, h: 6 * IN },
  '5x7': { label: '5 × 7 in', w: 5 * IN, h: 7 * IN },
  a4: { label: 'A4 (210 × 297 mm)', w: 210, h: 297 },
  letter: { label: 'US Letter (8.5 × 11 in)', w: 8.5 * IN, h: 11 * IN },
};
const BG: Record<string, string> = { white: '#ffffff', offwhite: '#f2f2f0', blue: '#cfe3f7', grey: '#e5e7eb' };
const DPI = 300;
const px = (mm: number) => Math.round((mm / IN) * DPI);

const mount: ToolMount = (root, ctx) => {
  let base: HTMLCanvasElement | null = null;
  let file: File | null = null;
  const crop = cropBox();
  const opts = renderOptions(
    [
      { key: 'std', label: 'Photo standard', type: 'select', options: STANDARDS.map((s) => ({ value: s.value, label: s.label })), default: 'in' },
      { key: 'cw', label: 'Width (mm)', type: 'number', min: 10, max: 100, step: 0.5, default: 35, width: 'sm', showIf: (v) => v.std === 'custom' },
      { key: 'ch', label: 'Height (mm)', type: 'number', min: 10, max: 100, step: 0.5, default: 45, width: 'sm', showIf: (v) => v.std === 'custom' },
      {
        key: 'bg',
        label: 'Background',
        type: 'select',
        options: [
          { value: 'keep', label: 'Keep original background' },
          { value: 'white', label: 'Replace with white' },
          { value: 'offwhite', label: 'Replace with off-white' },
          { value: 'blue', label: 'Replace with light blue' },
          { value: 'grey', label: 'Replace with light grey' },
          { value: 'custom', label: 'Replace with custom color' },
        ],
        default: 'keep',
        hint: 'Replacement works when you stand in front of a plain, evenly lit wall.',
      },
      { key: 'bgColor', label: 'Background color', type: 'color', default: '#ffffff', showIf: (v) => v.bg === 'custom' },
      { key: 'tol', label: 'Background tolerance', type: 'range', min: 2, max: 60, default: 18, unit: '%', showIf: (v) => v.bg !== 'keep' },
      { key: 'bright', label: 'Brightness', type: 'range', min: -40, max: 40, default: 0 },
      { key: 'contrast', label: 'Contrast', type: 'range', min: -40, max: 40, default: 0 },
      { key: 'paper', label: 'Print sheet', type: 'select', options: Object.entries(PAPERS).map(([value, p]) => ({ value, label: p.label })), default: '4x6' },
      { key: 'copies', label: 'Copies (0 = fill the sheet)', type: 'number', min: 0, max: 60, step: 1, default: 0 },
      { key: 'gap', label: 'Gap between photos (mm)', type: 'number', min: 0, max: 10, step: 0.5, default: 2 },
      { key: 'lines', label: 'Draw cutting guides', type: 'checkbox', default: true },
    ],
    (_v, key) => {
      if (key === 'std' || key === 'cw' || key === 'ch') applyStd();
      schedule();
    },
    { stack: true },
  );

  const std = (): Std => {
    const s = STANDARDS.find((x) => x.value === opts.values.std) ?? STANDARDS[0];
    if (s.value !== 'custom') return s;
    const w = Number(opts.values.cw) || 35;
    const hh = Number(opts.values.ch) || 45;
    return { ...s, w, h: hh };
  };

  function guide(s: Std): SVGElement {
    const head = (s.head[0] + s.head[1]) / 2;
    const oh = head * 100;
    const ow = Math.min((oh * s.h * 0.74) / s.w, 80);
    const top = (100 - oh) * 0.34;
    const cy = top + oh / 2;
    const eye = top + oh * 0.47;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('style', 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible');
    const mk = (tag: string, attrs: Record<string, string | number>) => {
      const el = document.createElementNS(ns, tag);
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
      svg.append(el);
    };
    for (const [color, wdt] of [
      ['rgba(0,0,0,.55)', 3],
      ['#ffffff', 1.5],
    ] as const) {
      mk('ellipse', { cx: 50, cy, rx: ow / 2, ry: oh / 2, fill: 'none', stroke: color, 'stroke-width': wdt, 'stroke-dasharray': '6 4', 'vector-effect': 'non-scaling-stroke' });
      mk('line', { x1: 50 - ow * 0.55, x2: 50 + ow * 0.55, y1: eye, y2: eye, stroke: color, 'stroke-width': wdt, 'stroke-dasharray': '3 3', 'vector-effect': 'non-scaling-stroke' });
      mk('line', { x1: 50, x2: 50, y1: top - 4, y2: top + oh + 4, stroke: color, 'stroke-width': wdt * 0.6, 'stroke-dasharray': '2 4', 'vector-effect': 'non-scaling-stroke' });
    }
    return svg as unknown as SVGElement;
  }

  function applyStd() {
    const s = std();
    crop.setAspect(s.w / s.h);
    crop.setOverlay(guide(s));
  }

  function adjust(c: HTMLCanvasElement) {
    const b = Number(opts.values.bright) || 0;
    const k = Number(opts.values.contrast) || 0;
    if (!b && !k) return c;
    const g = ctx2d(c, true);
    const img = g.getImageData(0, 0, c.width, c.height);
    const d = img.data;
    const f = (259 * (k * 2.55 + 255)) / (255 * (259 - k * 2.55));
    for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) d[i + j] = f * (d[i + j] + b * 1.5 - 128) + 128;
    g.putImageData(img, 0, 0);
    return c;
  }

  function topColor(c: HTMLCanvasElement): RGB {
    const d = ctx2d(c, true).getImageData(0, 0, c.width, Math.max(1, Math.round(c.height * 0.08))).data;
    let r = 0,
      g = 0,
      b = 0,
      n = 0;
    for (let i = 0; i < d.length; i += 4) {
      r += d[i];
      g += d[i + 1];
      b += d[i + 2];
      n++;
    }
    return [r / n, g / n, b / n].map(Math.round) as RGB;
  }

  function renderPhoto(): HTMLCanvasElement {
    const s = std();
    const pw = px(s.w);
    const ph = px(s.h);
    const r = crop.get();
    const cut = cropCanvas(base!, r.x, r.y, r.w, r.h);
    let c = cut.width > pw ? resizeHQ(cut, pw, ph) : toCanvas(cut, pw, ph);
    const v = opts.values;
    if (v.bg !== 'keep') {
      const seeds: { x: number; y: number }[] = [];
      for (let x = 0; x < c.width; x += 2) seeds.push({ x, y: 0 });
      for (let y = 0; y < c.height * 0.6; y += 2) seeds.push({ x: 0, y }, { x: c.width - 1, y });
      const keyed = colorKey(c, topColor(c), { tol: (v.tol / 100) * 0.45, soft: 0.06, contiguous: true, seeds });
      c = composeOver(keyed, v.bg === 'custom' ? v.bgColor : BG[v.bg]);
    }
    return adjust(c);
  }

  function renderSheet(photo: HTMLCanvasElement) {
    const v = opts.values;
    const p = PAPERS[v.paper] ?? PAPERS['4x6'];
    const s = std();
    const gap = Math.max(0, Number(v.gap) || 0);
    const margin = 4;
    const fit = (W: number, H: number) => {
      const cols = Math.max(0, Math.floor((W - 2 * margin + gap) / (s.w + gap)));
      const rows = Math.max(0, Math.floor((H - 2 * margin + gap) / (s.h + gap)));
      return { cols, rows, n: cols * rows, W, H };
    };
    const a = fit(p.w, p.h);
    const b = fit(p.h, p.w);
    const L = b.n > a.n ? b : a;
    if (!L.n) throw new Error('This photo size does not fit on the chosen paper.');
    const want = Number(v.copies) > 0 ? Math.min(L.n, Math.round(Number(v.copies))) : L.n;
    const c = createCanvas(px(L.W), px(L.H));
    const g = ctx2d(c);
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, c.width, c.height);
    const usedCols = Math.min(L.cols, want);
    const usedRows = Math.ceil(want / L.cols);
    const gridW = usedCols * s.w + (usedCols - 1) * gap;
    const gridH = usedRows * s.h + (usedRows - 1) * gap;
    const ox = (L.W - gridW) / 2;
    const oy = Math.min(margin + 2, (L.H - gridH) / 2);
    for (let i = 0; i < want; i++) {
      const col = i % L.cols;
      const row = Math.floor(i / L.cols);
      const x = px(ox + col * (s.w + gap));
      const y = px(oy + row * (s.h + gap));
      g.drawImage(photo, x, y, px(s.w), px(s.h));
      if (v.lines) {
        g.strokeStyle = '#b8b8c0';
        g.lineWidth = 1;
        g.strokeRect(x - 0.5, y - 0.5, px(s.w) + 1, px(s.h) + 1);
      }
    }
    return { c, count: want, max: L.n };
  }

  const photoView = h('div', { class: 'ia-view', style: 'min-height:200px' });
  const sheetView = h('div', { class: 'ia-view', style: 'min-height:200px' });
  const info = h('div', { class: 'tk-hint' });
  const schedule = debounce(() => {
    if (!base) return;
    try {
      const photo = renderPhoto();
      const sheet = renderSheet(photo);
      const p1 = toCanvas(photo, photo.width * 0.5, photo.height * 0.5);
      const sw = 360;
      const p2 = toCanvas(sheet.c, sw, (sw * sheet.c.height) / sheet.c.width);
      setChildren(photoView, p1);
      setChildren(sheetView, p2);
      const s = std();
      info.textContent = `Photo ${s.w.toFixed(1).replace(/\.0$/, '')} × ${s.h.toFixed(1).replace(/\.0$/, '')} mm = ${photo.width} × ${photo.height} px at ${DPI} DPI · Sheet: ${sheet.count} of ${sheet.max} possible copies`;
    } catch (e: any) {
      info.textContent = e?.message ?? String(e);
    }
  }, 120);
  crop.onChange((_r, final) => final && schedule());

  async function save(kind: 'photo' | 'sheet') {
    if (!base || !file) return;
    const photo = renderPhoto();
    const c = kind === 'photo' ? photo : renderSheet(photo).c;
    const blob = await canvasToBlob(c, 'image/jpeg', 0.95);
    const bytes = setJpegDpi(new Uint8Array(await blob.arrayBuffer()), DPI);
    const out = new Blob([bytes as BlobPart], { type: 'image/jpeg' });
    const name = `${baseName(file.name)}-${kind === 'photo' ? 'passport-photo' : 'print-sheet'}.jpg`;
    downloadBlob(out, name);
    toast(`Saved ${name} (${formatBytes(out.size)})`);
  }
  const dlPhoto = button('Download photo', { variant: 'primary', icon: 'download', onClick: () => busy(dlPhoto, () => save('photo')) });
  const dlSheet = button('Download print sheet', { icon: 'printer', onClick: () => busy(dlSheet, () => save('sheet')) });

  const zoom = chips(
    [
      { value: '1', label: 'Whole photo' },
      { value: '0.6', label: 'Head & shoulders' },
      { value: '0.4', label: 'Close-up' },
    ],
    {
      value: '1',
      onChange: (v) => {
        if (!base) return;
        const s = std();
        const a = s.w / s.h;
        const k = Number(v);
        const hh = Math.min(base.height, base.width / a) * k;
        const w = hh * a;
        const r = crop.get();
        const cx = r.x + r.w / 2;
        const cy = r.y + r.h / 2;
        crop.set({ x: cx - w / 2, y: cy - hh / 2, w, h: hh });
      },
    },
  );

  const side = h(
    'div',
    { class: 'tk-col' },
    panel('Settings', opts.el),
    panel('Download', h('div', { class: 'tk-col', style: 'gap:8px' }, dlPhoto, dlSheet), h('div', { class: 'tk-hint' }, 'Saved as 300 DPI JPG. Print at 100% / "actual size" (not "fit to page") to get the exact size.')),
  );
  const main = h(
    'div',
    { class: 'tk-col' },
    panel(
      { title: 'Position your face' },
      h('div', { class: 'tk-row', style: 'margin-bottom:10px' }, zoom),
      crop.el,
      h('div', { class: 'tk-hint', style: 'margin-top:8px' }, 'Fit the face inside the dashed oval with the eyes on the dashed line. Look straight ahead with a neutral expression.'),
    ),
    panel('Preview', h('div', { class: 'tk-grid-2' }, h('div', { class: 'tk-col', style: 'gap:6px' }, h('span', { class: 'tk-label' }, 'Photo'), photoView), h('div', { class: 'tk-col', style: 'gap:6px' }, h('span', { class: 'tk-label' }, 'Print sheet'), sheetView)), info),
  );
  const shell = singleImageShell(ctx, {
    label: 'Drop a portrait photo here or click to choose',
    hint: 'Use a well-lit photo against a plain wall · JPG, PNG, HEIC · Your photo never leaves your device',
    workspace: [h('div', { class: 'tk-side ia-main-first' }, side, main)],
    onLoad: (dec, f) => {
      file = f;
      base = decodedToCanvas(dec);
      crop.setImage(base, base.width, base.height);
      applyStd();
      requestAnimationFrame(() => crop.layout());
      schedule();
    },
  });
  root.append(stack(shell.drop, shell.workspace));
};

export default mount;
