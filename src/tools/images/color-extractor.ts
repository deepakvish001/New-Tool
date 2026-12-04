import { h, stack, panel, button, setChildren, copyText, toast, createCanvas, debounce } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import type { ToolMount } from '../types';
import { singleImageShell } from './_a-single';
import { decodedToCanvas } from './_a-decode';
import { samplePixels, dominantColors, colorName, type Swatch } from './_a-color';
import { ctx2d, rgbToHex, rgbToHsl } from './_a-img';

const fmtRgb = (s: { r: number; g: number; b: number }) => `rgb(${s.r}, ${s.g}, ${s.b})`;
const fmtHsl = (s: { r: number; g: number; b: number }) => {
  const [hh, ss, l] = rgbToHsl(s.r, s.g, s.b);
  return `hsl(${hh}, ${ss}%, ${l}%)`;
};

function swatchCard(s: Swatch | (Omit<Swatch, 'share'> & { share?: number })): HTMLElement {
  const copy = (v: string) => async () => {
    await copyText(v);
    toast(`Copied ${v}`);
  };
  return h(
    'div',
    { class: 'ia-sw' },
    h('div', { class: 'ia-sw-color', style: { background: s.hex }, title: 'Click to copy HEX', onClick: copy(s.hex) }, s.share !== undefined ? h('span', null, `${(s.share * 100).toFixed(1)}%`) : null),
    h(
      'div',
      { class: 'ia-sw-body' },
      h('b', { style: 'cursor:pointer', title: 'Copy', onClick: copy(s.hex) }, s.hex.toUpperCase()),
      h('span', { style: 'cursor:pointer', title: 'Copy', onClick: copy(fmtRgb(s)) }, fmtRgb(s)),
      h('span', { style: 'cursor:pointer', title: 'Copy', onClick: copy(fmtHsl(s)) }, fmtHsl(s)),
      h('span', { style: 'color:var(--text-3)' }, s.name),
    ),
  );
}

const mount: ToolMount = (root, ctx) => {
  let full: HTMLCanvasElement | null = null;
  let swatches: Swatch[] = [];
  const opts = renderOptions(
    [
      { key: 'k', label: 'Number of colors', type: 'range', min: 2, max: 16, default: 8 },
      { key: 'skip', label: 'Ignore near-white and near-black', type: 'checkbox', default: false },
    ],
    () => schedule(),
    { stack: true },
  );
  const img = createCanvas(1, 1);
  img.style.cursor = 'crosshair';
  img.style.maxWidth = '100%';
  const view = h('div', { class: 'ia-view' }, img);
  const picked = h('div');
  const grid = h('div', { class: 'ia-swatches' });
  const strip = h('div', { class: 'ia-strip' });

  const schedule = debounce(() => {
    if (!full) return;
    let px = samplePixels(full, full.width, full.height);
    if (opts.values.skip) {
      const keep: number[] = [];
      for (let i = 0; i < px.length; i += 3) {
        const l = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
        if (l > 18 && l < 240) keep.push(px[i], px[i + 1], px[i + 2]);
      }
      if (keep.length) px = Float32Array.from(keep);
    }
    swatches = dominantColors(px, opts.values.k);
    setChildren(grid, swatches.map(swatchCard));
    setChildren(
      strip,
      swatches.map((s) => h('div', { style: { background: s.hex, flexGrow: String(Math.max(0.02, s.share)) }, title: `${s.hex} · ${(s.share * 100).toFixed(1)}%` })),
    );
  }, 80);

  img.addEventListener('click', (e) => {
    if (!full) return;
    const r = img.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) / r.width) * full.width);
    const y = Math.floor(((e.clientY - r.top) / r.height) * full.height);
    const d = ctx2d(full, true).getImageData(Math.max(0, Math.min(full.width - 1, x)), Math.max(0, Math.min(full.height - 1, y)), 1, 1).data;
    const s = { r: d[0], g: d[1], b: d[2], hex: rgbToHex(d[0], d[1], d[2]), name: colorName(d[0], d[1], d[2]) };
    setChildren(picked, h('div', { class: 'tk-col', style: 'gap:6px' }, h('span', { class: 'tk-label' }, `Picked at ${x}, ${y}`), h('div', { style: 'max-width:180px' }, swatchCard(s))));
    copyText(s.hex).then(() => toast(`Copied ${s.hex}`));
  });

  const copyAll = button('Copy all HEX', { size: 'sm', icon: 'copy', onClick: async () => {
    await copyText(swatches.map((s) => s.hex).join(', '));
    toast('Copied all colors');
  } });
  const side = h('div', { class: 'tk-col' }, panel('Options', opts.el), panel('Image', view, h('div', { class: 'tk-hint', style: 'margin-top:8px' }, 'Click anywhere on the image to pick that exact color.'), h('div', { style: 'margin-top:10px' }, picked)));
  const main = panel({ title: 'Dominant colors', actions: [copyAll] }, strip, h('div', { style: 'margin-top:12px' }, grid), h('div', { class: 'tk-hint', style: 'margin-top:10px' }, 'Percentages show how much of the image each color covers. Click a value to copy it.'));
  const shell = singleImageShell(ctx, {
    workspace: [h('div', { class: 'tk-side' }, side, main)],
    onLoad: (dec) => {
      full = decodedToCanvas(dec);
      const s = Math.min(1, 900 / Math.max(full.width, full.height));
      img.width = Math.round(full.width * s);
      img.height = Math.round(full.height * s);
      ctx2d(img).drawImage(full, 0, 0, img.width, img.height);
      setChildren(picked);
      schedule();
    },
  });
  root.append(stack(shell.drop, shell.workspace));
};

export default mount;
