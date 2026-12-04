/**
 * Letter / Emoji Favicon: build a favicon package from 1–3 letters or an emoji.
 */
import type { ToolMount } from '../types';
import { renderOptions } from '../../lib/options';
import { h, stack, panel, button, busy, toast, createCanvas, downloadBlob, downloadZip, progressBar, debounce, escapeHtml } from '../../lib/ui';
import { roundRectPath, ensureFont } from './_fx-core';
import { buildIco } from './_fx-ico';
import { buildFaviconFiles, faviconPreview, codePanels, type IconVariant, type PackageCfg } from './_fx-favicon';

const FONTS = [
  { value: '"Inter Variable", Inter, system-ui, sans-serif', label: 'Inter (modern sans)' },
  { value: 'Georgia, "Times New Roman", serif', label: 'Georgia (serif)' },
  { value: '"JetBrains Mono Variable", ui-monospace, monospace', label: 'Monospace' },
  { value: '"Arial Black", "Arial Bold", sans-serif', label: 'Arial Black' },
  { value: '"Trebuchet MS", sans-serif', label: 'Trebuchet' },
  { value: '"Segoe Print", "Bradley Hand", "Comic Sans MS", cursive', label: 'Handwriting' },
  { value: '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif', label: 'Emoji' },
];
const PRESETS: { label: string; v: Record<string, any> }[] = [
  { label: 'Violet', v: { bgType: 'gradient', bg1: '#7b6cff', bg2: '#b26bff', color: '#ffffff', shape: 'rounded' } },
  { label: 'Sunset', v: { bgType: 'gradient', bg1: '#ff7e5f', bg2: '#feb47b', color: '#ffffff', shape: 'circle' } },
  { label: 'Ink', v: { bgType: 'solid', bg1: '#111827', color: '#f9fafb', shape: 'rounded' } },
  { label: 'Mint', v: { bgType: 'solid', bg1: '#d1fae5', color: '#065f46', shape: 'square' } },
  { label: 'Ocean', v: { bgType: 'gradient', bg1: '#2193b0', bg2: '#6dd5ed', color: '#ffffff', shape: 'circle' } },
  { label: 'Plain', v: { bgType: 'transparent', color: '#111827', shape: 'square' } },
];

const mount: ToolMount = (root) => {
  const opts = renderOptions(
    [
      { key: 'text', label: 'Letters or emoji', type: 'text', default: 'T', placeholder: 'e.g. A, TN or 🚀', width: 'full' },
      { key: 'font', label: 'Font', type: 'select', default: FONTS[0].value, options: FONTS },
      { key: 'weight', label: 'Weight', type: 'segmented', default: '700', options: [{ value: '400', label: 'Regular' }, { value: '600', label: 'Semibold' }, { value: '700', label: 'Bold' }, { value: '900', label: 'Black' }] },
      { key: 'color', label: 'Text colour', type: 'color', default: '#ffffff' },
      { key: 'size', label: 'Text size', type: 'range', min: 20, max: 100, default: 62, unit: '%' },
      { key: 'offset', label: 'Vertical offset', type: 'range', min: -20, max: 20, default: 0, unit: '%' },
      { key: 'bgType', label: 'Background', type: 'segmented', default: 'gradient', options: [{ value: 'solid', label: 'Colour' }, { value: 'gradient', label: 'Gradient' }, { value: 'transparent', label: 'None' }] },
      { key: 'bg1', label: 'Background colour', type: 'color', default: '#7b6cff', showIf: (v) => v.bgType !== 'transparent' },
      { key: 'bg2', label: 'Gradient end', type: 'color', default: '#b26bff', showIf: (v) => v.bgType === 'gradient' },
      { key: 'shape', label: 'Shape', type: 'segmented', default: 'rounded', options: [{ value: 'square', label: 'Square' }, { value: 'rounded', label: 'Rounded' }, { value: 'circle', label: 'Circle' }] },
      { key: 'radius', label: 'Corner radius', type: 'range', min: 4, max: 45, default: 22, unit: '%', showIf: (v) => v.shape === 'rounded' },
    ],
    async (_v, key) => {
      if (key === 'font' || key === 'weight') await ensureFont(`${opts.values.weight} 32px ${opts.values.font}`, opts.values.text || 'A');
      refresh();
    },
    { stack: true },
  );
  const siteOpts = renderOptions(
    [
      { key: 'name', label: 'Site / app name', type: 'text', default: 'My Website' },
      { key: 'shortName', label: 'Short name', type: 'text', default: 'Website' },
      { key: 'themeColor', label: 'Theme colour', type: 'color', default: '#7b6cff' },
      { key: 'prefix', label: 'Path on your site', type: 'text', default: '/' },
      { key: 'maskable', label: 'Include Android maskable icon', type: 'checkbox', default: true },
      { key: 'extra', label: 'Extra PNG sizes (64–384 px)', type: 'checkbox', default: false },
    ],
    () => refresh(),
    { stack: true },
  );

  const presetRow = h(
    'div',
    { class: 'tk-row', style: 'margin-bottom:12px' },
    PRESETS.map((p) =>
      button(p.label, {
        size: 'sm',
        onClick: () => {
          for (const [k, val] of Object.entries(p.v)) opts.set(k, val);
          refresh();
        },
      }),
    ),
  );

  function render(size: number, variant: IconVariant): HTMLCanvasElement {
    const v = opts.values;
    const c = createCanvas(size, size);
    const g = c.getContext('2d')!;
    const opaque = variant !== 'plain';
    const shape = opaque ? 'square' : v.shape;
    const path = () => {
      if (shape === 'circle') {
        g.beginPath();
        g.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
      } else if (shape === 'rounded') roundRectPath(g, 0, 0, size, size, (size * v.radius) / 100);
      else {
        g.beginPath();
        g.rect(0, 0, size, size);
      }
    };
    if (v.bgType !== 'transparent' || opaque) {
      path();
      if (v.bgType === 'gradient') {
        const gr = g.createLinearGradient(0, 0, size, size);
        gr.addColorStop(0, v.bg1);
        gr.addColorStop(1, v.bg2);
        g.fillStyle = gr;
      } else g.fillStyle = v.bgType === 'transparent' ? '#ffffff' : v.bg1;
      g.fill();
    }
    const text = String(v.text || '').trim() || ' ';
    let fs = (size * v.size) / 100;
    if (variant === 'maskable') fs *= 0.78;
    g.font = `${v.weight} ${fs}px ${v.font}`;
    // shrink long text to fit
    const maxW = size * (variant === 'maskable' ? 0.66 : 0.86);
    const tw = g.measureText(text).width;
    if (tw > maxW) {
      fs *= maxW / tw;
      g.font = `${v.weight} ${fs}px ${v.font}`;
    }
    g.fillStyle = v.color;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    const m = g.measureText(text);
    const asc = m.actualBoundingBoxAscent || fs * 0.72;
    const desc = m.actualBoundingBoxDescent || 0;
    const y = size / 2 + (asc - desc) / 2 + (size * v.offset) / 100;
    g.fillText(text, size / 2, y);
    return c;
  }

  function svg(): string {
    const v = opts.values;
    const text = escapeHtml(String(v.text || '').trim() || ' ');
    const shapeEl =
      v.bgType === 'transparent'
        ? ''
        : v.shape === 'circle'
          ? `<circle cx="50" cy="50" r="50" fill="${v.bgType === 'gradient' ? 'url(#g)' : v.bg1}"/>`
          : `<rect width="100" height="100" rx="${v.shape === 'rounded' ? v.radius : 0}" fill="${v.bgType === 'gradient' ? 'url(#g)' : v.bg1}"/>`;
    const defs = v.bgType === 'gradient' ? `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${v.bg1}"/><stop offset="1" stop-color="${v.bg2}"/></linearGradient></defs>` : '';
    const fam = escapeHtml(String(v.font).replace(/"/g, "'"));
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${defs}${shapeEl}<text x="50" y="${50 + Number(v.offset)}" dominant-baseline="central" text-anchor="middle" font-family="${fam}" font-weight="${v.weight}" font-size="${v.size}" fill="${v.color}">${text}</text></svg>`;
  }

  const pkgCfg = (): PackageCfg => ({
    name: siteOpts.values.name,
    shortName: siteOpts.values.shortName,
    themeColor: siteOpts.values.themeColor,
    bgColor: opts.values.bgType === 'transparent' ? '#ffffff' : opts.values.bg1,
    prefix: siteOpts.values.prefix,
    maskable: siteOpts.values.maskable,
    extraSizes: siteOpts.values.extra,
    svg: svg(),
  });

  const big = h('div', { class: 'tk-preview', style: 'min-height:200px' });
  const prev = faviconPreview();
  const code = codePanels();
  const refresh = debounce(() => {
    const c = render(256, 'plain');
    c.style.width = '160px';
    c.style.height = '160px';
    big.replaceChildren(c);
    prev.update(render, siteOpts.values.name, siteOpts.values.shortName, siteOpts.values.maskable);
    code.update(pkgCfg());
  }, 50);

  const prog = progressBar();
  prog.hidden = true;
  const zipBtn = button('Download favicon package (ZIP)', {
    variant: 'primary',
    icon: 'file-archive',
    size: 'lg',
    onClick: () =>
      busy(zipBtn, async () => {
        prog.hidden = false;
        try {
          const files = await buildFaviconFiles(render, pkgCfg(), (f) => prog.set(f));
          await downloadZip(files, 'favicons.zip');
          toast(`ZIP with ${files.length} files downloaded`);
        } finally {
          prog.hidden = true;
        }
      }, 'Building…'),
  });
  const icoBtn = button('favicon.ico', {
    icon: 'download',
    onClick: () => busy(icoBtn, async () => downloadBlob(new Blob([(await buildIco([16, 32, 48].map((s) => render(s, 'plain')))) as BlobPart], { type: 'image/x-icon' }), 'favicon.ico')),
  });
  const svgBtn = button('favicon.svg', { icon: 'download', onClick: () => downloadBlob(new Blob([svg()], { type: 'image/svg+xml' }), 'favicon.svg') });

  root.append(
    stack(
      h(
        'div',
        { class: 'tk-side' },
        h('div', { class: 'tk-col' }, panel('Style', presetRow, opts.el), panel('Site details', siteOpts.el)),
        h(
          'div',
          { class: 'tk-col' },
          panel('Your icon', big),
          panel('Preview', prev.el),
          panel('Download', h('div', { class: 'tk-row' }, zipBtn, icoBtn, svgBtn), prog),
        ),
      ),
      code.el,
    ),
  );
  ensureFont(`700 32px ${FONTS[0].value}`).then(() => refresh());
  refresh();
};

export default mount;
