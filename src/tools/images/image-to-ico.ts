/**
 * Image to ICO: build a multi-size Windows .ico from any image.
 */
import type { ToolMount } from '../types';
import { renderOptions } from '../../lib/options';
import { h, stack, panel, button, busy, dropzone, toast, createCanvas, downloadBlob, formatBytes, baseName, setChildren, debounce, notice } from '../../lib/ui';
import { roundRectPath } from './_fx-core';
import { buildIco } from './_fx-ico';
import { IconSource } from './_fx-iconsrc';

const SIZES = [16, 20, 24, 32, 40, 48, 64, 96, 128, 256];
const DEFAULT = new Set([16, 24, 32, 48, 64, 128, 256]);

const mount: ToolMount = (root, ctx) => {
  const source = new IconSource(createCanvas(1, 1));
  let loaded = false;
  const opts = renderOptions(
    [
      { key: 'fit', label: 'Fit', type: 'segmented', default: 'contain', options: [{ value: 'contain', label: 'Fit inside' }, { value: 'cover', label: 'Fill (crop)' }, { value: 'stretch', label: 'Stretch' }] },
      { key: 'padding', label: 'Padding', type: 'range', min: 0, max: 30, default: 0, unit: '%' },
      { key: 'bg', label: 'Background', type: 'segmented', default: 'transparent', options: [{ value: 'transparent', label: 'Transparent' }, { value: 'solid', label: 'Colour' }] },
      { key: 'bgColor', label: 'Background colour', type: 'color', default: '#ffffff', showIf: (v) => v.bg === 'solid' },
      { key: 'shape', label: 'Shape', type: 'segmented', default: 'square', options: [{ value: 'square', label: 'Square' }, { value: 'rounded', label: 'Rounded' }, { value: 'circle', label: 'Circle' }] },
    ],
    () => refresh(),
    { stack: true },
  );
  const chosen = new Set(DEFAULT);
  const sizeBoxes = h(
    'div',
    { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:6px' },
    SIZES.map((s) => {
      const inp = h('input', { type: 'checkbox', checked: chosen.has(s) }) as HTMLInputElement;
      inp.addEventListener('change', () => {
        if (inp.checked) chosen.add(s);
        else chosen.delete(s);
        refresh();
      });
      return h('label', { class: 'tk-check' }, inp, h('span', null, `${s} px`));
    }),
  );

  function render(size: number): HTMLCanvasElement {
    const v = opts.values;
    const c = createCanvas(size, size);
    const g = c.getContext('2d')!;
    const path = () => {
      if (v.shape === 'circle') {
        g.beginPath();
        g.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
      } else if (v.shape === 'rounded') roundRectPath(g, 0, 0, size, size, size * 0.2);
      else {
        g.beginPath();
        g.rect(0, 0, size, size);
      }
    };
    if (v.bg === 'solid') {
      path();
      g.fillStyle = v.bgColor;
      g.fill();
    }
    g.save();
    path();
    g.clip();
    const pad = (v.padding / 100) * size;
    source.draw(g, pad, pad, size - 2 * pad, size - 2 * pad, v.fit);
    g.restore();
    return c;
  }

  const prevBox = h('div', {
    style: 'display:flex;flex-wrap:wrap;align-items:flex-end;gap:18px;padding:16px;border-radius:var(--radius);border:1px solid var(--border);background:var(--checker);min-height:120px',
  });
  const info = h('div', { class: 'tk-hint' });
  const err = h('div');
  const dl = button('Download .ico', { variant: 'primary', icon: 'download', size: 'lg', onClick: () => busy(dl, download, 'Building…') });
  async function download() {
    if (!loaded) return toast('Add an image first', 'error');
    const sizes = [...chosen].sort((a, b) => a - b);
    if (!sizes.length) return toast('Choose at least one size', 'error');
    const ico = await buildIco(sizes.map(render));
    const name = `${baseName(source.file?.name ?? 'icon')}.ico`;
    downloadBlob(new Blob([ico as BlobPart], { type: 'image/x-icon' }), name);
    toast(`Saved ${name} (${formatBytes(ico.length)})`);
  }
  const refresh = debounce(() => {
    if (!loaded) return;
    const sizes = [...chosen].sort((a, b) => a - b);
    setChildren(
      prevBox,
      sizes.map((s) => {
        const c = render(s);
        c.style.width = s + 'px';
        c.style.height = s + 'px';
        return h('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:6px' }, c, h('span', { class: 'tk-hint' }, `${s}`));
      }),
    );
    setChildren(err, sizes.length ? null : notice('Choose at least one size.', 'warn'));
    info.textContent = `${source.w} × ${source.h}px source · ${sizes.length} size${sizes.length === 1 ? '' : 's'} in the icon${source.w < Math.max(...sizes, 0) && !source.isSvg ? ' · source is smaller than the largest size, it will be upscaled' : ''}`;
  }, 40);

  const drop = dropzone({
    accept: 'image/*,.svg',
    ctx,
    label: 'Drop an image here or click to choose',
    hint: 'PNG, SVG, JPEG, WebP, GIF · square images work best · stays on your device',
    onFiles: async (f) => {
      try {
        await source.load(f[0]);
        loaded = true;
        work.hidden = false;
        drop.classList.add('compact');
        refresh();
      } catch (e: any) {
        toast(e.message, 'error', 4000);
      }
    },
  });
  const work = h(
    'div',
    { class: 'tk-side' },
    h('div', { class: 'tk-col' }, panel('Sizes', sizeBoxes), panel('Options', opts.el)),
    h('div', { class: 'tk-col' }, panel('Preview (actual size)', prevBox, h('div', { style: 'margin-top:8px' }, info), err), panel('Download', dl, h('p', { class: 'tk-hint', style: 'margin:10px 0 0' }, 'Sizes up to 64 px are stored as 32-bit bitmaps for maximum compatibility; larger sizes are stored as PNG inside the .ico.'))),
  );
  work.hidden = true;
  root.append(stack(drop, work));
};

export default mount;
