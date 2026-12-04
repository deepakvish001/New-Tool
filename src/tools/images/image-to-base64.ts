import { h, stack, panel, button, setChildren, copyText, toast, tabs, textarea, downloadText, readDataURL, formatBytes, baseName, statGrid, notice } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import type { ToolMount } from '../types';
import { singleImageShell } from './_a-single';
import { decodedToCanvas, type Decoded } from './_a-decode';
import { encodeCanvas, resizeHQ, type OutFmt } from './_a-img';

/** Compact, readable SVG data URI (no base64). */
function svgDataUri(svg: string): string {
  const s = svg.trim().replace(/\s+/g, ' ').replace(/"/g, "'");
  const enc = encodeURIComponent(s)
    .replace(/%20/g, ' ')
    .replace(/%3D/g, '=')
    .replace(/%3A/g, ':')
    .replace(/%2F/g, '/')
    .replace(/%27/g, "'")
    .replace(/%2C/g, ',')
    .replace(/%3B/g, ';');
  return `data:image/svg+xml,${enc}`;
}

const OUTPUTS = [
  { id: 'uri', label: 'Data URI' },
  { id: 'b64', label: 'Base64 only' },
  { id: 'css', label: 'CSS' },
  { id: 'html', label: 'HTML <img>' },
  { id: 'md', label: 'Markdown' },
  { id: 'json', label: 'JSON' },
];

const mount: ToolMount = (root, ctx) => {
  let file: File | null = null;
  let dec: Decoded | null = null;
  let isSvg = false;
  let uri = '';
  let out = 'uri';
  const opts = renderOptions(
    [
      {
        key: 'enc',
        label: 'Encode',
        type: 'select',
        options: [
          { value: 'original', label: 'Original file (exact bytes)' },
          { value: 'webp', label: 'Convert to WebP (smaller)' },
          { value: 'jpeg', label: 'Convert to JPG' },
          { value: 'png', label: 'Convert to PNG' },
        ],
        default: 'original',
      },
      { key: 'q', label: 'Quality', type: 'range', min: 10, max: 100, default: 80, unit: '%', showIf: (v) => v.enc === 'webp' || v.enc === 'jpeg' },
      { key: 'max', label: 'Max width (px, 0 = keep)', type: 'number', min: 0, max: 8000, step: 1, default: 0, showIf: (v) => v.enc !== 'original' },
      {
        key: 'svg',
        label: 'SVG encoding',
        type: 'segmented',
        options: [
          { value: 'utf8', label: 'URL-encoded (smaller)' },
          { value: 'base64', label: 'Base64' },
        ],
        default: 'utf8',
        showIf: (v) => v.enc === 'original' && isSvg,
      },
    ],
    () => void build(),
    { stack: true },
  );
  const ta = textarea({ rows: 12, mono: true, readonly: true });
  const stats = statGrid();
  const preview = h('div', { class: 'ia-view', style: 'min-height:140px' });
  const warn = h('div');
  const outTabs = tabs(OUTPUTS, {
    value: out,
    onChange: (id) => {
      out = id;
      fill();
    },
  });

  async function build() {
    if (!file || !dec) return;
    const v = opts.values;
    let blob: Blob = file;
    if (v.enc === 'original' && isSvg && v.svg === 'utf8') {
      uri = svgDataUri(await file.text());
    } else {
      if (v.enc !== 'original') {
        let c = decodedToCanvas(dec);
        const m = Number(v.max);
        if (m > 0 && c.width > m) c = resizeHQ(c, m, (c.height * m) / c.width);
        blob = (await encodeCanvas(c, v.enc as OutFmt, v.q / 100)).blob;
      }
      uri = await readDataURL(blob);
      if (uri.startsWith('data:;') || uri.startsWith('data:application/octet-stream')) uri = uri.replace(/^data:[^;]*;/, `data:${file.type || 'image/png'};`);
    }
    const len = uri.length;
    stats.update([
      { label: 'Image', value: formatBytes(blob.size), hint: `${dec.width} × ${dec.height} px` },
      { label: 'Data URI length', value: `${len.toLocaleString()} chars`, hint: formatBytes(len) },
      { label: 'Overhead', value: `+${Math.round((len / Math.max(1, blob.size) - 1) * 100)}%`, hint: 'Base64 adds about 33%' },
    ]);
    setChildren(preview, h('img', { src: uri, alt: 'Preview', style: 'max-height:220px' }));
    setChildren(warn, len > 100 * 1024 ? notice('Data URIs over ~100 KB slow down pages and CSS. Consider converting to WebP, resizing, or serving the image as a file.', 'warn') : null);
    fill();
  }
  function fill() {
    if (!uri) return;
    const name = baseName(file?.name ?? 'image');
    const b64 = uri.includes(';base64,') ? uri.split(';base64,')[1] : '';
    const map: Record<string, string> = {
      uri,
      b64: b64 || '(This SVG is URL-encoded, not Base64. Switch "SVG encoding" to Base64 to get a Base64 string.)',
      css: `.${name.replace(/[^a-z0-9_-]+/gi, '-').toLowerCase() || 'image'} {\n  background-image: url("${uri}");\n  background-size: contain;\n  background-repeat: no-repeat;\n  width: ${dec?.width}px;\n  height: ${dec?.height}px;\n}`,
      html: `<img src="${uri}" width="${dec?.width}" height="${dec?.height}" alt="${name}">`,
      md: `![${name}](${uri})`,
      json: JSON.stringify({ name: file?.name, mime: uri.slice(5).split(/[;,]/)[0], width: dec?.width, height: dec?.height, dataUri: uri }, null, 2),
    };
    ta.value = map[out];
  }
  const actions = [
    button('Copy', {
      size: 'sm',
      variant: 'primary',
      icon: 'copy',
      onClick: async () => {
        if (!ta.value) return;
        await copyText(ta.value);
        toast('Copied to clipboard');
      },
    }),
    button('Download', { size: 'sm', icon: 'download', onClick: () => ta.value && downloadText(ta.value, `${baseName(file?.name ?? 'image')}-base64.txt`) }),
  ];
  const side = h('div', { class: 'tk-col' }, panel('Options', opts.el), panel('Preview', preview));
  const main = h('div', { class: 'tk-col' }, panel({ title: 'Result', actions }, outTabs, h('div', { style: 'margin-top:10px' }, ta), warn), stats);
  const shell = singleImageShell(ctx, {
    hint: 'PNG, JPG, WebP, GIF, SVG, AVIF, ICO · Converted on your device, nothing is uploaded',
    workspace: [h('div', { class: 'tk-side' }, side, main)],
    onLoad: async (d, f) => {
      file = f;
      dec = d;
      isSvg = d.kind === 'SVG';
      opts.refresh();
      await build();
    },
  });
  root.append(stack(shell.drop, shell.workspace));
};

export default mount;
