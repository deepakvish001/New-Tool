import { h, stack, panel, row, button, numberInput, busy, downloadBlob, toast, formatBytes, baseName } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import type { ToolMount } from '../types';
import { singleImageShell } from './_a-single';
import { cropBox } from './_a-crop';
import { chips, fieldRow } from './_a-ui';
import { decodedToCanvas } from './_a-decode';
import { cropCanvas, rotateCanvas, flipCanvas, encodeCanvas, resizeHQ, toCanvas, fmtOfFile, FMT, ratioLabel, type OutFmt } from './_a-img';

const RATIOS = [
  { value: 'free', label: 'Free' },
  { value: 'orig', label: 'Original' },
  { value: '1:1', label: '1:1' },
  { value: '4:5', label: '4:5' },
  { value: '3:4', label: '3:4' },
  { value: '2:3', label: '2:3' },
  { value: '3:2', label: '3:2' },
  { value: '4:3', label: '4:3' },
  { value: '16:9', label: '16:9' },
  { value: '9:16', label: '9:16' },
  { value: 'custom', label: 'Custom' },
];

const mount: ToolMount = (root, ctx) => {
  let base: HTMLCanvasElement | null = null;
  let file: File | null = null;
  const crop = cropBox();
  const inputs = {
    x: numberInput({ min: 0, step: 1 }),
    y: numberInput({ min: 0, step: 1 }),
    w: numberInput({ min: 1, step: 1 }),
    h: numberInput({ min: 1, step: 1 }),
  };
  const cw = numberInput({ value: 5, min: 0.01, step: 'any' as any });
  const ch = numberInput({ value: 4, min: 0.01, step: 'any' as any });
  const customRow = h('div', { class: 'tk-row', style: 'flex-wrap:nowrap' }, cw, h('span', null, ':'), ch);
  customRow.hidden = true;
  const ratioOf = (v: string): number | null => {
    if (v === 'free' || !base) return null;
    if (v === 'orig') return base.width / base.height;
    if (v === 'custom') {
      const a = Number(cw.value);
      const b = Number(ch.value);
      return a > 0 && b > 0 ? a / b : null;
    }
    const [a, b] = v.split(':').map(Number);
    return a / b;
  };
  const ratio = chips(RATIOS, {
    value: 'free',
    onChange: (v) => {
      customRow.hidden = v !== 'custom';
      crop.setAspect(ratioOf(v));
    },
  });
  [cw, ch].forEach((el) => el.addEventListener('input', () => ratio.value === 'custom' && crop.setAspect(ratioOf('custom'))));
  const info = h('div', { class: 'tk-hint' });
  crop.onChange((r) => {
    inputs.x.value = String(Math.round(r.x));
    inputs.y.value = String(Math.round(r.y));
    inputs.w.value = String(Math.round(r.w));
    inputs.h.value = String(Math.round(r.h));
    info.textContent = `Crop ${Math.round(r.w)} × ${Math.round(r.h)} px · ratio ${ratioLabel(Math.round(r.w), Math.round(r.h))}${base ? ` · image ${base.width} × ${base.height}` : ''}`;
  });
  for (const k of ['x', 'y', 'w', 'h'] as const)
    inputs[k].addEventListener('change', () => {
      const r = crop.get();
      const v = Number(inputs[k].value);
      if (!Number.isFinite(v)) return;
      crop.set({ ...r, [k]: v });
    });

  function transform(fn: (c: HTMLCanvasElement) => HTMLCanvasElement) {
    if (!base) return;
    base = fn(base);
    crop.setImage(base, base.width, base.height);
    crop.setAspect(ratioOf(ratio.value));
  }

  const exportOpts = renderOptions(
    [
      {
        key: 'fmt',
        label: 'Format',
        type: 'select',
        options: [
          { value: 'same', label: 'Same as input' },
          { value: 'jpeg', label: 'JPG' },
          { value: 'png', label: 'PNG' },
          { value: 'webp', label: 'WebP' },
        ],
        default: 'same',
      },
      { key: 'q', label: 'Quality', type: 'range', min: 10, max: 100, default: 92, unit: '%', showIf: (v) => v.fmt !== 'png' },
      { key: 'resize', label: 'Resize the result', type: 'checkbox', default: false },
      { key: 'ow', label: 'Width (px)', type: 'number', min: 1, step: 1, default: 1080, showIf: (v) => v.resize, hint: 'Height follows the crop ratio.' },
    ],
    undefined,
    { stack: true },
  );

  async function render(): Promise<{ blob: Blob; name: string }> {
    if (!base || !file) throw new Error('Open an image first.');
    const r = crop.get();
    let out = cropCanvas(base, r.x, r.y, r.w, r.h);
    const v = exportOpts.values;
    if (v.resize && Number(v.ow) > 0) {
      const w = Number(v.ow);
      const hh = (w * out.height) / out.width;
      out = w < out.width ? resizeHQ(out, w, hh) : toCanvas(out, w, hh);
    }
    const f = fmtOfFile(file);
    const fmt: OutFmt = v.fmt === 'same' ? (f === 'jpeg' || f === 'png' || f === 'webp' ? f : /\.(heic|heif|hif)$/i.test(file?.name ?? '') ? 'jpeg' : 'png') : v.fmt;
    const enc = await encodeCanvas(out, fmt, v.q / 100);
    return { blob: enc.blob, name: `${baseName(file.name)}-cropped.${FMT[enc.fmt].ext}` };
  }
  const dl = button('Download cropped image', {
    variant: 'primary',
    icon: 'download',
    onClick: () =>
      busy(dl, async () => {
        try {
          const { blob, name } = await render();
          downloadBlob(blob, name);
          toast(`Saved ${name} (${formatBytes(blob.size)})`);
        } catch (e: any) {
          toast(e?.message ?? String(e), 'error');
        }
      }),
  });

  const posGrid = h('div', { class: 'tk-grid-2', style: 'gap:8px' }, fieldRow('X', inputs.x), fieldRow('Y', inputs.y), fieldRow('Width', inputs.w), fieldRow('Height', inputs.h));
  const side = h(
    'div',
    { class: 'tk-col' },
    panel(
      'Crop',
      fieldRow('Aspect ratio', ratio),
      customRow,
      posGrid,
      h('div', { class: 'tk-hint' }, 'Drag the box or its handles, or draw a new box. Arrow keys nudge it (Shift = 10 px).'),
      h(
        'div',
        { class: 'tk-row' },
        button('', { size: 'sm', icon: 'rotate-ccw', title: 'Rotate left', onClick: () => transform((c) => rotateCanvas(c, -90)) }),
        button('', { size: 'sm', icon: 'rotate-cw', title: 'Rotate right', onClick: () => transform((c) => rotateCanvas(c, 90)) }),
        button('', { size: 'sm', icon: 'arrow-left-right', title: 'Flip horizontally', onClick: () => transform((c) => flipCanvas(c, true, false)) }),
        button('', { size: 'sm', icon: 'arrow-up-down', title: 'Flip vertically', onClick: () => transform((c) => flipCanvas(c, false, true)) }),
        button('Reset', { size: 'sm', variant: 'ghost', icon: 'refresh-cw', onClick: () => crop.reset() }),
      ),
    ),
    panel('Export', exportOpts.el, row(dl)),
  );
  const main = panel({ title: 'Image' }, crop.el, h('div', { style: 'margin-top:8px' }, info));
  const shell = singleImageShell(ctx, {
    workspace: [h('div', { class: 'tk-side ia-main-first' }, side, main)],
    onLoad: (dec, f) => {
      file = f;
      base = decodedToCanvas(dec);
      crop.setImage(base, base.width, base.height);
      crop.setAspect(ratioOf(ratio.value));
      requestAnimationFrame(() => crop.layout());
    },
  });
  root.append(stack(shell.drop, shell.workspace));
};

export default mount;
