/** "Photo and signature for a form" engine: one slot per upload, each with crop, exact size, KB range and pass/fail checks. */
import {
  h, stack, panel, button, busy, tabs, table, badge, notice, kv, previewBox, setChildren, createCanvas,
  debounce, downloadBlob, downloadZip, toast, clamp,
  withFilter,
} from '../../lib/ui';
import { renderOptions, type OptionSpec, type OptionValues } from '../../lib/options';
import type { ToolContext, ToolMount } from '../types';
import { singleImageShell } from '../images/_a-single';
import { cropBox } from '../images/_a-crop';
import { decodedToCanvas } from '../images/_a-decode';
import { alphaBounds, cropCanvas, ctx2d, resizeHQ } from '../images/_a-img';
import { colorKey, composeOver, detectBorderColor, extractInk, toHex } from '../images/_a-bg';
import { dmy, drawStrip, encodeToRange, fromPx, kb, rotate90, safeBand, todayIso, toPx, type LenUnit } from './_exam-engine';

export interface QuickSize {
  label: string;
  w: number;
  h: number;
  unit: LenUnit;
  dpi: number;
  minKB: number;
  maxKB: number;
}
export interface SlotSpec {
  id: string;
  label: string;
  kind: 'photo' | 'signature' | 'thumb' | 'document';
  w: number;
  h: number;
  unit: LenUnit;
  dpi: number;
  minKB: number;
  maxKB: number;
  /** Allowed pixel range, when the authority gives one instead of an exact size. */
  range?: { minW: number; maxW?: number; minH: number; maxH?: number };
  /** Head height as a share of the photo height, for the guide overlay. */
  head?: [number, number];
  /** Plain light background required. */
  whiteBg?: boolean;
  bgColor?: string;
  /** Turn the name + date strip on by default. */
  strip?: boolean;
  /** Text shown in the limits table instead of the generated one. */
  limits?: string;
  tip?: string;
  /** Download name without extension. */
  file?: string;
  quick?: QuickSize[];
}
export interface FormSpec {
  /** Used in file names, e.g. "ssc". */
  prefix: string;
  /** e.g. "SSC CGL 2026 notification". Omit for generic tools. */
  basis?: string;
  /** What was checked against an official document, and what was not. Shown to the user. */
  confirmed?: string;
  slots: SlotSpec[];
  notes?: string[];
  /** Official site to check, shown as text. */
  site?: string;
}

const sizeText = (s: { w: number; h: number; unit: LenUnit; dpi: number }) =>
  s.unit === 'px' ? `${s.w} × ${s.h} px` : `${s.w} × ${s.h} ${s.unit} (${toPx(s.w, s.unit, s.dpi)} × ${toPx(s.h, s.unit, s.dpi)} px at ${s.dpi} DPI)`;
export const rangeText = (r: NonNullable<SlotSpec['range']>) =>
  r.maxW && r.maxH ? `${r.minW} × ${r.minH} to ${r.maxW} × ${r.maxH} px` : `at least ${r.minW} × ${r.minH} px`;
export const kbText = (a: number, b: number) => (a > 0 ? `${a}–${b} KB` : `up to ${b} KB`);

export function headGuide(head: [number, number]): HTMLElement {
  const mid = (head[0] + head[1]) / 2;
  const top = (1 - mid) * 0.4 * 100;
  const hh = mid * 100;
  const svg = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" style="width:100%;height:100%;display:block"><g fill="none" stroke="#fff" stroke-width="1.6" stroke-dasharray="5 4"><ellipse cx="50" cy="${top + hh / 2}" rx="29" ry="${hh / 2}" vector-effect="non-scaling-stroke"/><line x1="0" x2="100" y1="${top}" y2="${top}" vector-effect="non-scaling-stroke"/><line x1="0" x2="100" y1="${top + hh}" y2="${top + hh}" vector-effect="non-scaling-stroke"/></g></svg>`;
  return h('div', { style: 'position:absolute;inset:0;pointer-events:none;mix-blend-mode:difference', html: svg });
}

interface Slot {
  el: HTMLElement;
  show(): void;
  result(): { name: string; blob: Blob } | null;
}

function buildSlot(spec: SlotSpec, form: FormSpec, ctx: ToolContext, onResult: () => void): Slot {
  const isInk = spec.kind !== 'photo';
  let base: HTMLCanvasElement | null = null;
  let turns = 0;
  let original: HTMLCanvasElement | null = null;
  let unit: LenUnit = spec.unit;
  let out: { name: string; blob: Blob } | null = null;
  let url = '';
  let seq = 0;
  const crop = cropBox();

  const quick = spec.quick ?? [];
  const specs: OptionSpec[] = [
    ...(quick.length
      ? [{ key: 'quick', label: 'Quick size', type: 'select', default: '0', width: 'full', options: [...quick.map((q, i) => ({ value: String(i), label: q.label })), { value: 'custom', label: 'Custom' }] } as OptionSpec]
      : []),
    { key: 'unit', label: 'Size in', type: 'segmented', options: ['px', 'cm', 'mm'], default: spec.unit },
    { key: 'w', label: 'Width', type: 'number', min: 0.5, default: spec.w, width: 'sm' },
    { key: 'h', label: 'Height', type: 'number', min: 0.5, default: spec.h, width: 'sm' },
    { key: 'dpi', label: 'DPI', type: 'number', min: 30, max: 1200, step: 1, default: spec.dpi, width: 'sm' },
    { key: 'minKB', label: 'Min KB', type: 'number', min: 0, default: spec.minKB, width: 'sm' },
    { key: 'maxKB', label: 'Max KB', type: 'number', min: 1, default: spec.maxKB, width: 'sm' },
    {
      key: 'fit', label: 'Fit', type: 'segmented', default: isInk ? 'contain' : 'cover',
      options: [{ value: 'cover', label: 'Crop to fill' }, { value: 'contain', label: 'Fit with margins' }],
    },
    ...(isInk
      ? ([
          { key: 'clean', label: 'Clean paper to pure white', type: 'checkbox', default: spec.kind === 'signature' },
          { key: 'sens', label: 'Keep faint strokes', type: 'range', min: 10, max: 90, default: 50, unit: '%', showIf: (v) => !!v.clean },
          { key: 'ink', label: 'Ink colour', type: 'select', default: 'keep', options: [{ value: 'keep', label: 'Keep original' }, { value: 'black', label: 'Make black' }, { value: 'blue', label: 'Make dark blue' }], showIf: (v) => !!v.clean },
        ] as OptionSpec[])
      : ([
          { key: 'bg', label: 'Background', type: 'select', default: 'keep', options: [{ value: 'keep', label: 'Keep original' }, { value: 'replace', label: 'Replace plain background' }] },
          { key: 'bgColor', label: 'New background', type: 'color', default: spec.bgColor ?? '#ffffff', showIf: (v) => v.bg === 'replace' },
          { key: 'tol', label: 'Background tolerance', type: 'range', min: 5, max: 80, default: 30, unit: '%', hint: 'Raise it if patches of the old wall remain; lower it if clothes or hair disappear.', showIf: (v) => v.bg === 'replace' },
          { key: 'bright', label: 'Brightness', type: 'range', min: -40, max: 40, default: 0, unit: '%' },
          { key: 'strip', label: 'Add name and date strip', type: 'checkbox', default: !!spec.strip },
          { key: 'name', label: 'Name', type: 'text', default: '', placeholder: 'As on your application', showIf: (v) => !!v.strip },
          { key: 'date', label: 'Photo date', type: 'date', default: todayIso(), showIf: (v) => !!v.strip },
          { key: 'stripH', label: 'Strip height', type: 'range', min: 8, max: 30, default: 16, unit: '%', showIf: (v) => !!v.strip },
        ] as OptionSpec[])),
  ];

  const opts = renderOptions(specs, (v, key) => {
    if (key === 'quick' && v.quick !== 'custom') {
      const q = quick[Number(v.quick)];
      if (q) {
        unit = q.unit;
        for (const k of ['unit', 'w', 'h', 'dpi', 'minKB', 'maxKB'] as const) opts.set(k, q[k]);
      }
    } else if (quick.length && ['w', 'h', 'minKB', 'maxKB'].includes(key)) opts.set('quick', 'custom');
    if (key === 'unit' && v.unit !== unit) {
      const dpi = validDpi(v);
      if (Number.isFinite(v.w)) opts.set('w', fromPx(toPx(v.w, unit, dpi), v.unit, dpi));
      if (Number.isFinite(v.h)) opts.set('h', fromPx(toPx(v.h, unit, dpi), v.unit, dpi));
      unit = v.unit;
    }
    if (['quick', 'w', 'h', 'dpi', 'unit', 'fit', 'strip', 'name', 'date', 'stripH'].includes(key)) applyAspect();
    schedule();
  }, { stack: true });
  unit = opts.values.unit; // a page can open the tool in another unit

  function validDpi(v: OptionValues) {
    return Number.isFinite(v.dpi) && v.dpi >= 30 ? clamp(v.dpi, 30, 1200) : spec.dpi;
  }
  function stripLines(v: OptionValues): string[] {
    if (isInk || !v.strip) return [];
    return [String(v.name || '').trim(), v.date ? dmy(String(v.date)) : ''].filter(Boolean);
  }
  /** Validated output geometry, or a readable error. */
  function geometry() {
    const v = opts.values;
    const dpi = validDpi(v);
    if (!(v.w > 0) || !(v.h > 0)) throw new Error('Enter a width and height greater than zero.');
    const W = toPx(v.w, v.unit, dpi);
    const H = toPx(v.h, v.unit, dpi);
    if (W < 10 || H < 10) throw new Error('That size is smaller than 10 pixels. Check the unit (px, cm or mm).');
    if (W > 6000 || H > 6000) throw new Error('That size is above 6000 pixels. Check the unit and DPI.');
    const lines = stripLines(v);
    const strip = lines.length ? Math.round((H * clamp(v.stripH, 8, 30)) / 100) : 0;
    return { v, dpi, W, H, lines, strip, PH: H - strip };
  }
  function applyAspect() {
    if (!base) return;
    try {
      const g = geometry();
      crop.setAspect(g.v.fit === 'cover' ? g.W / g.PH : null);
      crop.setOverlay(spec.head && g.v.fit === 'cover' ? headGuide(spec.head) : null);
    } catch {
      /* the error is shown by update() */
    }
  }

  function render(): HTMLCanvasElement {
    const { v, W, PH, H, lines, strip } = geometry();
    const r = crop.get();
    let c = cropCanvas(base!, r.x, r.y, r.w, r.h);
    const k = v.fit === 'cover' ? 0 : Math.min(W / c.width, PH / c.height);
    let edge = '#ffffff';
    if (isInk && v.clean) {
      // Work at up to twice the output size so thin strokes survive.
      const s = Math.min(1, (Math.max(W, PH) * 2) / Math.max(c.width, c.height));
      if (s < 1) c = resizeHQ(c, c.width * s, c.height * s);
      const ink: [number, number, number] | null = v.ink === 'black' ? [17, 17, 17] : v.ink === 'blue' ? [16, 32, 110] : null;
      c = composeOver(extractInk(c, { sensitivity: v.sens / 100, smooth: 0.4, fixLight: true, color: ink }), '#ffffff');
    } else if (!k) c = resizeHQ(c, W, PH);
    if (!isInk && v.bg === 'replace') {
      if (Math.max(c.width, c.height) > 1600) c = resizeHQ(c, (c.width * 1600) / Math.max(c.width, c.height), (c.height * 1600) / Math.max(c.width, c.height));
      const topPart = cropCanvas(c, 0, 0, c.width, Math.max(1, Math.round(c.height * 0.35)));
      const seeds: { x: number; y: number }[] = [];
      for (let x = 0; x < c.width; x += 2) seeds.push({ x, y: 0 });
      for (let y = 0; y < c.height * 0.6; y += 2) seeds.push({ x: 0, y }, { x: c.width - 1, y });
      c = composeOver(colorKey(c, detectBorderColor(topPart), { tol: (v.tol / 100) * 0.45, soft: 0.06, contiguous: true, seeds }), v.bgColor);
      edge = v.bgColor;
    } else if (k && !(isInk && v.clean)) edge = toHex(detectBorderColor(c));

    const o = createCanvas(W, H);
    const g = ctx2d(o);
    g.fillStyle = edge;
    g.fillRect(0, 0, W, H);
    g.imageSmoothingQuality = 'high';
    const kk = k ? Math.min(W / c.width, PH / c.height) : 0;
    const s = k ? resizeHQ(c, Math.max(1, c.width * kk), Math.max(1, c.height * kk)) : resizeHQ(c, W, PH);
    withFilter(g, v.bright && !isInk ? `brightness(${100 + v.bright}%)` : 'none', (t) => t.drawImage(s, Math.round((W - s.width) / 2), Math.round((PH - s.height) / 2)));
    if (strip) drawStrip(g, 0, PH, W, strip, lines);
    return o;
  }

  /** Darkest channel average of the two top corners: a quick test for a plain light background. */
  function cornerLight(c: HTMLCanvasElement): number {
    const n = Math.max(2, Math.round(Math.min(c.width, c.height) * 0.08));
    let min = 255;
    for (const x of [0, c.width - n]) {
      const d = ctx2d(c, true).getImageData(x, 0, n, n).data;
      const s = [0, 0, 0];
      for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) s[j] += d[i + j];
      min = Math.min(min, ...s.map((t) => t / (n * n)));
    }
    return min;
  }

  const view = h('img', { alt: `${spec.label} preview`, style: 'border:1px solid var(--border)' }) as HTMLImageElement;
  const results = h('div', { class: 'tk-col' });
  const dl = button(`Download ${spec.label.toLowerCase()}`, { variant: 'primary', icon: 'download', onClick: () => out && downloadBlob(out.blob, out.name) });
  dl.disabled = true;

  async function update() {
    if (!base) return;
    const my = ++seq;
    try {
      const geo = geometry();
      const { v, W, H, dpi } = geo;
      const min = Number.isFinite(v.minKB) ? Math.max(0, v.minKB) : 0;
      const max = v.maxKB;
      if (!Number.isFinite(max) || max <= 0) throw new Error('Enter the maximum file size in KB.');
      if (min > max) throw new Error('The minimum KB is larger than the maximum KB.');
      const c = render();
      const { lo, hi } = safeBand(min, max);
      const fit = await encodeToRange(c, lo, hi, dpi);
      if (my !== seq) return;
      const size = fit.blob.size;
      const sizeOk = size >= min * 1000 && size <= max * 1024;
      const r = spec.range;
      const pxOk = !r || (W >= r.minW && H >= r.minH && W <= (r.maxW ?? Infinity) && H <= (r.maxH ?? Infinity));
      const mark = (ok: boolean, warn = false) => badge(ok ? 'Pass' : warn ? 'Check' : 'Fail', ok ? 'ok' : warn ? 'warn' : 'bad');
      const rows: (string | Node)[][] = [
        ['Dimensions', mark(pxOk), `${W} × ${H} px`, r ? rangeText(r) : `${W} × ${H} px`],
        ['File size', mark(sizeOk), kb(size), kbText(min, max)],
        ['Format', mark(true), 'JPG', 'JPG'],
      ];
      if (spec.whiteBg && !isInk) {
        const light = cornerLight(c);
        rows.push(['Background', mark(light >= 215, true), light >= 215 ? 'Light' : 'Dark or coloured', 'Plain, light']);
      }
      const cr = crop.get();
      const small = v.fit === 'cover' && cr.w < W * 0.7;
      const notes: Node[] = [];
      if (!fit.ok) notes.push(notice(`Even the lowest quality is above ${max} KB at this size. Reduce the width, height or DPI, or raise the limit.`, 'error'));
      else if (fit.quality < 0.35) notes.push(notice('This needed strong compression, so the picture may look blocky. If the form allows it, use fewer pixels or a higher KB limit.', 'warn'));
      if (small) notes.push(notice(`The cropped area is only ${Math.round(cr.w)} px wide and is being enlarged to ${W} px. Use a larger or closer original for a sharper result.`, 'warn'));
      if (fit.padded) notes.push(h('p', { class: 'tk-hint', style: 'margin:0' }, `At top quality the image was only ${kb(size - fit.padded)}, so an invisible JPEG comment was added to reach the minimum size. The picture itself is unchanged.`));
      if (!isInk && v.strip && !String(v.name || '').trim()) notes.push(notice('Type your name in the settings to add it to the strip.', 'info'));
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(fit.blob);
      view.src = url;
      setChildren(results, table(['Check', 'Result', 'Yours', 'Limit'], rows), h('p', { class: 'tk-hint', style: 'margin:0' }, `JPEG quality ${Math.round(fit.quality * 100)}% · ${dpi} DPI · prints at ${((W / dpi) * 2.54).toFixed(2)} × ${((H / dpi) * 2.54).toFixed(2)} cm`), ...notes);
      out = fit.ok ? { name: `${spec.file ?? `${form.prefix}-${spec.id}`}.jpg`, blob: fit.blob } : null;
    } catch (e: any) {
      if (my !== seq) return;
      out = null;
      setChildren(results, notice(e?.message ?? String(e), 'error'));
    }
    dl.disabled = !out;
    onResult();
  }
  const schedule = debounce(() => void update(), 160);
  crop.onChange((_r, final) => final && schedule());

  function cropToInk() {
    if (!base) return;
    const s = Math.min(1, 900 / Math.max(base.width, base.height));
    const small = resizeHQ(base, base.width * s, base.height * s);
    const b = alphaBounds(extractInk(small, { sensitivity: 0.4, smooth: 0.2, fixLight: true, color: null }), 90);
    if (!b) return void toast('No ink found. Drag the crop box around the signature.');
    const pad = Math.max(b.w, b.h) * 0.05;
    const x = Math.max(0, (b.x - pad) / s);
    const y = Math.max(0, (b.y - pad) / s);
    crop.set({ x, y, w: Math.min(base.width - x, (b.w + pad * 2) / s), h: Math.min(base.height - y, (b.h + pad * 2) / s) });
  }
  function loadBase(auto: boolean) {
    base = rotate90(original!, turns);
    crop.setImage(base, base.width, base.height);
    applyAspect();
    requestAnimationFrame(() => crop.layout());
    if (auto && spec.kind === 'signature') cropToInk();
    schedule();
  }

  const reset = button('Reset limits', {
    variant: 'ghost', size: 'sm', icon: 'refresh-cw',
    onClick: () => {
      const q = quick[0];
      const src = q ?? spec;
      unit = src.unit;
      if (q) opts.set('quick', '0');
      for (const k of ['unit', 'w', 'h', 'dpi', 'minKB', 'maxKB'] as const) opts.set(k, src[k]);
      applyAspect();
      schedule();
    },
  });
  const shell = singleImageShell(ctx, {
    label: `Drop your ${spec.label.toLowerCase()} here or click to choose`,
    workspace: [
      h('div', { class: 'tk-side' },
        panel({ title: 'Size and limits', actions: [reset] }, opts.el),
        h('div', { class: 'tk-col' },
          panel(
            {
              title: 'Crop',
              actions: [
                isInk && button('Crop to ink', { size: 'sm', onClick: cropToInk }),
                button('Rotate 90°', { size: 'sm', onClick: () => { turns++; loadBase(false); } }),
                button('Whole image', { size: 'sm', variant: 'ghost', onClick: () => crop.reset() }),
              ],
            },
            crop.el,
            spec.head && h('p', { class: 'tk-hint', style: 'margin:8px 0 0' }, 'Fit the head, chin to crown, between the dashed lines.'),
          ),
          panel({ title: 'Result', actions: [dl] }, previewBox(view, true), results),
        ),
      ),
    ],
    onLoad: (dec) => {
      const s = Math.min(1, 3000 / Math.max(dec.width, dec.height));
      original = decodedToCanvas(dec, Math.max(1, Math.round(dec.width * s)), Math.max(1, Math.round(dec.height * s)));
      turns = 0;
      loadBase(true);
    },
  });
  ctx.signal.addEventListener('abort', () => url && URL.revokeObjectURL(url));
  const el = h('div', { class: 'tk-col' }, spec.tip && h('p', { class: 'tk-hint', style: 'margin:0' }, spec.tip), shell.drop, shell.workspace);
  return { el, show: () => crop.layout(), result: () => out };
}

/** The spec behind each mount, so the exam form kit can reuse the same presets. */
export const formSpecs = new WeakMap<ToolMount, FormSpec>();

export function formTool(form: FormSpec): ToolMount {
  const mount: ToolMount = (root, ctx) => {
    const zip = button('Download all as ZIP', {
      icon: 'download',
      onClick: () => busy(zip, async () => downloadZip(ready().map((r) => ({ name: r.name, data: r.blob })), `${form.prefix}-form-files.zip`)),
    });
    const ready = () => slots.map((s) => s.result()).filter((r): r is { name: string; blob: Blob } => !!r);
    zip.hidden = true;
    const slots: Slot[] = form.slots.map((s) => buildSlot(s, form, ctx, () => { zip.hidden = ready().length < 2; }));
    const showSlot = (id: string) => {
      slots.forEach((s, i) => { s.el.hidden = form.slots[i].id !== id; });
      slots[form.slots.findIndex((s) => s.id === id)]?.show();
    };
    const nav = form.slots.length > 1 ? tabs(form.slots.map((s) => ({ id: s.id, label: s.label })), { value: form.slots[0].id, onChange: showSlot }) : null;
    slots.forEach((s, i) => { s.el.hidden = i > 0; });
    const info = form.basis
      ? panel(
          'Limits used by this preset',
          table(['File', 'Size', 'File size'], form.slots.map((s) => [s.label, s.limits ?? (s.range ? rangeText(s.range) : sizeText(s)), kbText(s.minKB, s.maxKB)])),
          form.notes?.length ? h('ul', { class: 'tk-hint', style: 'margin:0;padding-left:18px' }, form.notes.map((n) => h('li', null, n))) : null,
          kv([['Based on', form.basis], ['Confirmed', form.confirmed ?? 'Not confirmed against an official document'], ['Check on', form.site ?? 'the official website']]),
          notice('Check the official notification before you upload. Limits change between cycles, and every value above can be edited.', 'warn'),
        )
      : form.notes?.length
        ? panel('Good to know', h('ul', { class: 'tk-hint', style: 'margin:0;padding-left:18px' }, form.notes.map((n) => h('li', null, n))))
        : null;
    root.append(stack(nav, ...slots.map((s) => s.el), h('div', { class: 'tk-row' }, zip), info));
  };
  formSpecs.set(mount, form);
  return mount;
}
