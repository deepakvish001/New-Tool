import { h, stack, panel, button, setChildren, copyText, toast, createCanvas, debounce, tabs, textarea, downloadText, downloadBlob, canvasToBlob, baseName } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import type { ToolMount } from '../types';
import { singleImageShell } from './_a-single';
import { decodedToCanvas } from './_a-decode';
import { samplePixels, dominantColors, sortSwatches, inkFor, slug, type Swatch } from './_a-color';
import { ctx2d, rgbToHsl } from './_a-img';

const FORMATS = [
  { id: 'css', label: 'CSS', ext: 'css' },
  { id: 'scss', label: 'SCSS', ext: 'scss' },
  { id: 'tw4', label: 'Tailwind v4', ext: 'css' },
  { id: 'tw3', label: 'Tailwind v3', ext: 'js' },
  { id: 'json', label: 'JSON', ext: 'json' },
  { id: 'hex', label: 'HEX list', ext: 'txt' },
  { id: 'gpl', label: 'GIMP / Inkscape', ext: 'gpl' },
];

function names(list: Swatch[], mode: string, prefix: string): string[] {
  const used = new Map<string, number>();
  return list.map((s, i) => {
    let n = mode === 'named' ? slug(s.name) : `${slug(prefix) || 'color'}-${i + 1}`;
    if (mode === 'named' && prefix) n = `${slug(prefix)}-${n}`;
    const c = used.get(n) ?? 0;
    used.set(n, c + 1);
    return c ? `${n}-${c + 1}` : n;
  });
}

function code(fmt: string, list: Swatch[], nm: string[], title: string): string {
  const pct = (s: Swatch) => `${(s.share * 100).toFixed(1)}%`;
  const dollar = '$';
  switch (fmt) {
    case 'css':
      return `:root {\n${list.map((s, i) => `  --${nm[i]}: ${s.hex}; /* ${s.name}, ${pct(s)} */`).join('\n')}\n}\n`;
    case 'scss':
      return (
        list.map((s, i) => `${dollar}${nm[i]}: ${s.hex}; // ${s.name}, ${pct(s)}`).join('\n') +
        `\n\n${dollar}palette: (\n${list.map((s, i) => `  "${nm[i]}": ${s.hex}`).join(',\n')}\n);\n`
      );
    case 'tw4':
      return `@import "tailwindcss";\n\n@theme {\n${list.map((s, i) => `  --color-${nm[i]}: ${s.hex};`).join('\n')}\n}\n`;
    case 'tw3':
      return `/** @type {import('tailwindcss').Config} */\nmodule.exports = {\n  theme: {\n    extend: {\n      colors: {\n${list.map((s, i) => `        '${nm[i]}': '${s.hex}',`).join('\n')}\n      },\n    },\n  },\n};\n`;
    case 'json':
      return JSON.stringify(
        list.map((s, i) => ({ name: nm[i], label: s.name, hex: s.hex, rgb: [s.r, s.g, s.b], hsl: rgbToHsl(s.r, s.g, s.b), share: Math.round(s.share * 1000) / 1000 })),
        null,
        2,
      );
    case 'gpl':
      return `GIMP Palette\nName: ${title}\nColumns: ${Math.min(8, list.length)}\n#\n${list.map((s, i) => `${String(s.r).padStart(3)} ${String(s.g).padStart(3)} ${String(s.b).padStart(3)}\t${nm[i]}`).join('\n')}\n`;
    default:
      return list.map((s) => s.hex).join('\n');
  }
}

const mount: ToolMount = (root, ctx) => {
  let full: HTMLCanvasElement | null = null;
  let fileName = 'palette';
  let list: Swatch[] = [];
  let fmt = 'css';
  const opts = renderOptions(
    [
      { key: 'k', label: 'Colors in the palette', type: 'range', min: 2, max: 16, default: 6 },
      {
        key: 'sort',
        label: 'Order',
        type: 'select',
        options: [
          { value: 'share', label: 'Most used first' },
          { value: 'hue', label: 'By hue (rainbow)' },
          { value: 'light', label: 'Dark to light' },
          { value: 'dark', label: 'Light to dark' },
        ],
        default: 'share',
      },
      {
        key: 'naming',
        label: 'Variable names',
        type: 'segmented',
        options: [
          { value: 'numbered', label: 'Numbered' },
          { value: 'named', label: 'Color names' },
        ],
        default: 'numbered',
      },
      { key: 'prefix', label: 'Prefix', type: 'text', default: 'brand', placeholder: 'e.g. brand' },
    ],
    () => schedule(),
    { stack: true },
  );
  const thumb = createCanvas(1, 1);
  thumb.style.maxWidth = '100%';
  const strip = h('div', { class: 'ia-strip', style: 'height:84px' });
  const out = textarea({ rows: 14, mono: true, readonly: true });
  const fmtTabs = tabs(
    FORMATS.map((f) => ({ id: f.id, label: f.label })),
    {
      value: fmt,
      onChange: (id) => {
        fmt = id;
        render();
      },
    },
  );
  function render() {
    const nm = names(list, opts.values.naming, String(opts.values.prefix || ''));
    out.value = code(fmt, list, nm, baseName(fileName));
    setChildren(
      strip,
      list.map((s, i) =>
        h(
          'div',
          {
            style: { background: s.hex, color: inkFor(s.r, s.g, s.b), display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: '6px 8px', font: '600 11px/1.3 system-ui', cursor: 'pointer', minWidth: '0', overflow: 'hidden' },
            title: 'Click to copy',
            onClick: async () => {
              await copyText(s.hex);
              toast(`Copied ${s.hex}`);
            },
          },
          h('span', null, s.hex.toUpperCase()),
          h('span', { style: 'opacity:.8;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis' }, nm[i]),
        ),
      ),
    );
  }
  const schedule = debounce(() => {
    if (!full) return;
    list = sortSwatches(dominantColors(samplePixels(full, full.width, full.height), opts.values.k), opts.values.sort);
    render();
  }, 80);

  async function pngPalette() {
    const n = list.length;
    if (!n) return;
    const sw = 220;
    const c = createCanvas(sw * n, 300);
    const g = ctx2d(c);
    const nm = names(list, opts.values.naming, String(opts.values.prefix || ''));
    list.forEach((s, i) => {
      g.fillStyle = s.hex;
      g.fillRect(i * sw, 0, sw, 220);
      g.fillStyle = '#ffffff';
      g.fillRect(i * sw, 220, sw, 80);
      g.fillStyle = '#111111';
      g.font = '600 22px system-ui, sans-serif';
      g.fillText(s.hex.toUpperCase(), i * sw + 16, 256);
      g.fillStyle = '#666666';
      g.font = '16px system-ui, sans-serif';
      g.fillText(nm[i], i * sw + 16, 284);
    });
    downloadBlob(await canvasToBlob(c), `${baseName(fileName)}-palette.png`);
  }
  const actions = [
    button('Copy', {
      size: 'sm',
      icon: 'copy',
      onClick: async () => {
        await copyText(out.value);
        toast('Copied');
      },
    }),
    button('Download', {
      size: 'sm',
      icon: 'download',
      onClick: () => {
        const f = FORMATS.find((x) => x.id === fmt)!;
        downloadText(out.value, `${baseName(fileName)}-palette.${f.ext}`, fmt === 'json' ? 'application/json' : 'text/plain');
      },
    }),
    button('PNG swatch', { size: 'sm', icon: 'image', onClick: pngPalette }),
  ];
  const side = h('div', { class: 'tk-col' }, panel('Palette options', opts.el), panel('Image', h('div', { class: 'ia-view', style: 'min-height:120px' }, thumb)));
  const main = h(
    'div',
    { class: 'tk-col' },
    panel('Palette', strip, h('div', { class: 'tk-hint', style: 'margin-top:6px' }, 'Click a color to copy it.')),
    panel({ title: 'Export', actions }, fmtTabs, h('div', { style: 'margin-top:10px' }, out)),
  );
  const shell = singleImageShell(ctx, {
    workspace: [h('div', { class: 'tk-side' }, side, main)],
    onLoad: (dec, f) => {
      fileName = f.name;
      full = decodedToCanvas(dec);
      const s = Math.min(1, 700 / Math.max(full.width, full.height));
      thumb.width = Math.round(full.width * s);
      thumb.height = Math.round(full.height * s);
      ctx2d(thumb).drawImage(full, 0, 0, thumb.width, thumb.height);
      schedule();
    },
  });
  root.append(stack(shell.drop, shell.workspace));
};

export default mount;
