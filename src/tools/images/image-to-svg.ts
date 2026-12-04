/**
 * Image to SVG (Trace): posterize a picture to a few colours and trace the regions into SVG paths.
 */
import type { ToolMount } from '../types';
import { renderOptions } from '../../lib/options';
import {
  h,
  stack,
  panel,
  button,
  busy,
  dropzone,
  loadImage,
  toast,
  setChildren,
  downloadBlob,
  copyText,
  formatBytes,
  baseName,
  notice,
  progressBar,
  grid2,
} from '../../lib/ui';
import { scaleSmooth, getData } from './_fx-core';
import { traceImage, type TraceResult } from './_fx-trace';

const PRESETS: Record<string, Record<string, any>> = {
  logo: { colors: 4, detail: 600, simplify: 0.8, despeckle: 2, smooth: true, corner: 75, blur: 0.6 },
  illustration: { colors: 12, detail: 700, simplify: 1, despeckle: 2, smooth: true, corner: 60, blur: 0.8 },
  photo: { colors: 16, detail: 500, simplify: 1.4, despeckle: 3, smooth: true, corner: 50, blur: 1.2 },
  bw: { colors: 2, detail: 800, simplify: 0.7, despeckle: 1, smooth: true, corner: 70, blur: 0.5 },
  pixel: { colors: 16, detail: 400, simplify: 0, despeckle: 0, smooth: false, corner: 90, blur: 0 },
};

const mount: ToolMount = (root, ctx) => {
  let img: HTMLImageElement | null = null;
  let name = 'traced';
  let result: TraceResult | null = null;
  let svgUrl: string | null = null;
  const opts = renderOptions(
    [
      { key: 'preset', label: 'Preset', type: 'select', default: 'logo', options: [
        { value: 'logo', label: 'Logo / icon (few colours, crisp)' },
        { value: 'illustration', label: 'Illustration / cartoon' },
        { value: 'photo', label: 'Photo (posterized look)' },
        { value: 'bw', label: 'Black & white (stencil)' },
        { value: 'pixel', label: 'Pixel art (exact squares)' },
        { value: 'custom', label: 'Custom' },
      ] },
      { key: 'colors', label: 'Colours', type: 'range', min: 2, max: 32, default: 4 },
      { key: 'detail', label: 'Detail (trace resolution)', type: 'range', min: 150, max: 1200, step: 50, default: 600, unit: ' px' },
      { key: 'simplify', label: 'Path simplification', type: 'range', min: 0, max: 4, step: 0.1, default: 0.8, format: (v) => (v === 0 ? 'Off' : v.toFixed(1) + ' px') },
      { key: 'despeckle', label: 'Remove speckles', type: 'range', min: 0, max: 5, default: 2, format: (v) => (v === 0 ? 'Off' : `${v} pass${v > 1 ? 'es' : ''}`) },
      { key: 'blur', label: 'Pre-smoothing', type: 'range', min: 0, max: 3, step: 0.1, default: 0.6, unit: ' px' },
      { key: 'smooth', label: 'Smooth curves', type: 'checkbox', default: true },
      { key: 'corner', label: 'Keep corners sharper than', type: 'range', min: 20, max: 120, default: 75, unit: '°', showIf: (v) => v.smooth },
    ],
    (v, key) => {
      if (key === 'preset' && PRESETS[v.preset]) for (const [k, val] of Object.entries(PRESETS[v.preset])) opts.set(k, val);
      else if (key !== 'preset') opts.set('preset', 'custom');
      opts.refresh();
      stale();
    },
    { stack: true },
  );

  const orig = h('div', { class: 'tk-preview', style: 'min-height:220px' });
  const out = h('div', { class: 'tk-preview', style: 'min-height:220px' });
  const stats = h('div', { class: 'tk-hint' });
  const paletteRow = h('div', { class: 'tk-row' });
  const err = h('div');
  const prog = progressBar();
  prog.hidden = true;
  const traceBtn = button('Trace to SVG', { variant: 'primary', icon: 'play', size: 'lg', onClick: () => busy(traceBtn, run, 'Tracing…') });
  const dl = button('Download SVG', { icon: 'download', onClick: () => result && downloadBlob(new Blob([result.svg], { type: 'image/svg+xml' }), `${name}.svg`) });
  const cp = button('Copy SVG code', { icon: 'copy', onClick: async () => result && (await copyText(result.svg), toast('SVG copied')) });
  dl.disabled = cp.disabled = true;

  function stale() {
    if (result) stats.textContent = 'Settings changed: press "Trace to SVG" to update.';
  }

  async function run() {
    if (!img) return;
    const v = opts.values;
    prog.hidden = false;
    prog.set(0);
    await new Promise((r) => setTimeout(r, 20));
    try {
      const iw = img.naturalWidth || 512, ih = img.naturalHeight || 512;
      const k = Math.min(1, v.detail / Math.max(iw, ih));
      const tw = Math.max(8, Math.round(iw * k)), th = Math.max(8, Math.round(ih * k));
      const small = v.preset === 'pixel' ? (() => {
        const c = document.createElement('canvas');
        c.width = tw;
        c.height = th;
        const g = c.getContext('2d')!;
        g.imageSmoothingEnabled = false;
        g.drawImage(img!, 0, 0, tw, th);
        return c;
      })() : scaleSmooth(img, tw, th);
      const t0 = performance.now();
      result = traceImage(getData(small), iw, ih, {
        colors: v.colors,
        simplify: v.simplify,
        despeckle: v.despeckle,
        smooth: v.smooth,
        corner: v.corner,
        minArea: v.despeckle > 0 ? 3 : 0.5,
        blur: v.blur,
      }, (f) => prog.set(f));
      const ms = performance.now() - t0;
      if (svgUrl) URL.revokeObjectURL(svgUrl);
      svgUrl = URL.createObjectURL(new Blob([result.svg], { type: 'image/svg+xml' }));
      setChildren(out, h('img', { src: svgUrl, alt: 'Traced SVG' }));
      const size = new Blob([result.svg]).size;
      stats.textContent = `${result.palette.length} colours · ${result.paths} shapes · ${formatBytes(size)} · traced at ${tw} × ${th}px in ${Math.round(ms)} ms`;
      setChildren(
        paletteRow,
        result.palette.map((c) => h('span', { title: c, style: `width:22px;height:22px;border-radius:6px;background:${c};border:1px solid rgba(0,0,0,.12);display:inline-block` })),
      );
      setChildren(err, size > 3 * 1024 * 1024 ? notice('This SVG is large. Use fewer colours, more simplification or a lower detail setting for a lighter file.', 'warn') : null);
      dl.disabled = cp.disabled = false;
    } catch (e: any) {
      setChildren(err, notice(e?.message ?? String(e), 'error'));
    } finally {
      prog.hidden = true;
    }
  }

  const drop = dropzone({
    accept: 'image/*',
    ctx,
    label: 'Drop a logo, icon or picture here or click to choose',
    hint: 'Simple graphics with flat colours trace best · stays on your device',
    onFiles: async (f) => {
      try {
        if (img) URL.revokeObjectURL(img.src);
        img = await loadImage(f[0]);
        name = baseName(f[0].name) || 'traced';
        setChildren(orig, h('img', { src: img.src, alt: 'Original' }));
        work.hidden = false;
        drop.classList.add('compact');
        await busy(traceBtn, run, 'Tracing…');
      } catch (e: any) {
        toast(e.message, 'error', 4000);
      }
    },
  });
  const work = h(
    'div',
    { class: 'tk-side' },
    h('div', { class: 'tk-col' }, panel('Settings', opts.el), h('div', { class: 'tk-col' }, traceBtn, prog)),
    h(
      'div',
      { class: 'tk-col' },
      panel(
        { title: 'Result', actions: [cp, dl] },
        grid2(h('div', { class: 'tk-col' }, h('div', { class: 'tk-hint' }, 'Original'), orig), h('div', { class: 'tk-col' }, h('div', { class: 'tk-hint' }, 'SVG'), out)),
        h('div', { style: 'margin-top:10px' }, stats),
        h('div', { style: 'margin-top:8px' }, paletteRow),
        err,
      ),
      notice('Tracing turns colour areas into vector shapes. It works best for logos, icons, text and flat illustrations; photos become a stylised poster look.', 'info'),
    ),
  );
  work.hidden = true;
  root.append(stack(drop, work));
};

export default mount;
