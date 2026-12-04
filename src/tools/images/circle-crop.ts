import { h, stack, panel, row, button, busy, downloadBlob, toast, formatBytes, baseName, setChildren, createCanvas, debounce } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import type { ToolMount } from '../types';
import { singleImageShell } from './_a-single';
import { cropBox } from './_a-crop';
import { decodedToCanvas } from './_a-decode';
import { ctx2d, encodeCanvas, resizeHQ, cropCanvas, toCanvas, FMT, type OutFmt } from './_a-img';

const mount: ToolMount = (root, ctx) => {
  let base: HTMLCanvasElement | null = null;
  let file: File | null = null;
  const crop = cropBox();
  crop.setShape('circle');
  crop.setAspect(1);
  const opts = renderOptions(
    [
      {
        key: 'size',
        label: 'Output size',
        type: 'select',
        options: [
          { value: '0', label: 'Same as crop' },
          { value: '1024', label: '1024 × 1024' },
          { value: '800', label: '800 × 800' },
          { value: '512', label: '512 × 512' },
          { value: '400', label: '400 × 400 (profile picture)' },
          { value: '256', label: '256 × 256' },
          { value: '128', label: '128 × 128' },
        ],
        default: '512',
      },
      { key: 'ring', label: 'Ring width', type: 'range', min: 0, max: 15, step: 0.5, default: 0, unit: '%' },
      { key: 'ringColor', label: 'Ring color', type: 'color', default: '#6d5efc', showIf: (v) => v.ring > 0 },
      { key: 'fill', label: 'Fill outside the circle', type: 'checkbox', default: false, hint: 'Off keeps the corners transparent.' },
      { key: 'bg', label: 'Outside color', type: 'color', default: '#ffffff', showIf: (v) => v.fill },
      {
        key: 'fmt',
        label: 'Format',
        type: 'segmented',
        options: [
          { value: 'png', label: 'PNG' },
          { value: 'webp', label: 'WebP' },
          { value: 'jpeg', label: 'JPG' },
        ],
        default: 'png',
      },
    ],
    () => schedule(),
    { stack: true },
  );

  function render(): HTMLCanvasElement {
    const r = crop.get();
    const v = opts.values;
    let sq = cropCanvas(base!, r.x, r.y, r.w, r.h);
    const size = Number(v.size) || sq.width;
    sq = size < sq.width ? resizeHQ(sq, size, size) : toCanvas(sq, size, size);
    const c = createCanvas(size, size);
    const g = ctx2d(c);
    if (v.fill || v.fmt === 'jpeg') {
      g.fillStyle = v.fill ? v.bg : '#ffffff';
      g.fillRect(0, 0, size, size);
    }
    const ring = (size * v.ring) / 100;
    g.save();
    g.beginPath();
    g.arc(size / 2, size / 2, size / 2 - ring * 0.5, 0, Math.PI * 2);
    g.clip();
    g.drawImage(sq, 0, 0);
    g.restore();
    if (ring > 0) {
      g.beginPath();
      g.arc(size / 2, size / 2, size / 2 - ring / 2, 0, Math.PI * 2);
      g.lineWidth = ring;
      g.strokeStyle = v.ringColor;
      g.stroke();
    }
    return c;
  }

  const previewBox = h('div', { class: 'ia-view', style: 'min-height:160px' });
  const info = h('div', { class: 'tk-hint' });
  const schedule = debounce(() => {
    if (!base) return;
    const c = render();
    const show = createCanvas(160, 160);
    ctx2d(show).drawImage(c, 0, 0, 160, 160);
    show.style.borderRadius = '0';
    setChildren(previewBox, show);
    info.textContent = `${c.width} × ${c.height} px`;
  }, 60);
  crop.onChange((_r, final) => final && schedule());

  const dl = button('Download', {
    variant: 'primary',
    icon: 'download',
    onClick: () =>
      busy(dl, async () => {
        if (!base || !file) return;
        const enc = await encodeCanvas(render(), opts.values.fmt as OutFmt, 0.95, opts.values.bg);
        const name = `${baseName(file.name)}-circle.${FMT[enc.fmt].ext}`;
        downloadBlob(enc.blob, name);
        toast(`Saved ${name} (${formatBytes(enc.blob.size)})`);
      }),
  });

  const side = h('div', { class: 'tk-col' }, panel('Result', previewBox, info), panel('Options', opts.el, row(dl)));
  const main = panel({ title: 'Position the circle' }, crop.el, h('div', { class: 'tk-hint', style: 'margin-top:8px' }, 'Drag the circle to move it and use the corner handles to resize it.'));
  const shell = singleImageShell(ctx, {
    workspace: [h('div', { class: 'tk-side ia-main-first' }, side, main)],
    onLoad: (dec, f) => {
      file = f;
      base = decodedToCanvas(dec);
      crop.setImage(base, base.width, base.height);
      crop.setAspect(1);
      // Start with a centered circle covering 80% of the shorter side.
      const s = Math.min(base.width, base.height) * 0.8;
      crop.set({ x: (base.width - s) / 2, y: (base.height - s) / 2, w: s, h: s });
      requestAnimationFrame(() => crop.layout());
    },
  });
  root.append(stack(shell.drop, shell.workspace));
};

export default mount;
