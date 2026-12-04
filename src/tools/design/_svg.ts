/** Shared SVG helpers: safe sanitizing (DOMPurify), size detection, PNG rendering, input UI. */
import { h, dropzone, textarea, button, setChildren, readText, toast, tabs, formatBytes } from '../../lib/ui';
import type { ToolContext } from '../types';

export const SAMPLE_SVG = `<?xml version="1.0" encoding="UTF-8"?>
<!-- Generator: Some Design App 1.0 -->
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="240px" height="240px" viewBox="0 0 240 240" version="1.1">
  <title>Sample badge</title>
  <desc>Created with Some Design App.</desc>
  <defs>
    <linearGradient x1="0%" y1="0%" x2="100%" y2="100.000000%" id="linearGradient-1">
      <stop stop-color="#6D5EFC" offset="0%"></stop>
      <stop stop-color="#FF7EB3" offset="100.000000%"></stop>
    </linearGradient>
  </defs>
  <g id="Page-1" stroke="none" stroke-width="1" fill="none" fill-rule="evenodd">
    <g id="Badge" transform="translate(20.000000, 20.000000)">
      <circle id="Oval" fill="url(#linearGradient-1)" cx="100.000000" cy="100.000000" r="100.000000"></circle>
      <path d="M60.000000,104.000000 L88.000000,132.000000 L144.000000,72.000000" id="Check" stroke="#FFFFFF" stroke-width="16.000000" stroke-linecap="round" stroke-linejoin="round"></path>
    </g>
  </g>
</svg>`;

let purifier: Promise<any> | null = null;
async function purify() {
  if (!purifier) purifier = import('dompurify').then((m) => m.default ?? m);
  return purifier;
}

/** Remove scripts, event handlers, external/JS links and foreign content. */
export async function sanitizeSvg(text: string): Promise<{ svg: string; removed: string[] }> {
  const DOMPurify = await purify();
  const clean: string = DOMPurify.sanitize(text, {
    USE_PROFILES: { svg: true, svgFilters: true },
    ADD_TAGS: ['use'],
    FORBID_TAGS: ['foreignObject', 'script', 'iframe', 'embed', 'object'],
  });
  // Ignore parser artifacts (wrapper <body>, comments, XML prolog); report real removals only.
  const removed: string[] = (DOMPurify.removed ?? [])
    .filter((r: any) => !(r.element && (['body', 'html', 'head'].includes(String(r.element.nodeName).toLowerCase()) || r.element.nodeType === 7 || r.element.nodeType === 8 || r.element.nodeType === 3)))
    .map((r: any) => (r.element ? `<${String(r.element.nodeName).toLowerCase()}>` : r.attribute ? `${r.attribute.name}=` : 'item'));
  return { svg: clean, removed };
}

export interface SvgInfo {
  width: number;
  height: number;
  viewBox: [number, number, number, number] | null;
  widthAttr: string | null;
  heightAttr: string | null;
  doc: Document;
  root: SVGSVGElement;
}

/** Parse SVG text with DOMParser (never rendered) and work out its intrinsic size. */
export function parseSvg(text: string): SvgInfo {
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
  const err = doc.querySelector('parsererror');
  const root = doc.documentElement as unknown as SVGSVGElement;
  if (err || !root || root.nodeName.toLowerCase() !== 'svg') throw new Error('This does not look like a valid SVG file. Check that the code starts with <svg and is well-formed XML.');
  const vbRaw = root.getAttribute('viewBox');
  const vb = vbRaw ? (vbRaw.trim().split(/[\s,]+/).map(Number) as [number, number, number, number]) : null;
  const viewBox = vb && vb.length === 4 && vb.every(Number.isFinite) && vb[2] > 0 && vb[3] > 0 ? vb : null;
  const len = (v: string | null) => {
    if (!v) return NaN;
    const m = /^\s*([\d.]+)\s*(px|pt|mm|cm|in|em|ex|pc)?\s*$/.exec(v);
    if (!m) return NaN;
    const n = parseFloat(m[1]);
    const f: Record<string, number> = { px: 1, pt: 4 / 3, pc: 16, mm: 96 / 25.4, cm: 96 / 2.54, in: 96, em: 16, ex: 8 };
    return n * (f[m[2] ?? 'px'] ?? 1);
  };
  let w = len(root.getAttribute('width'));
  let hh = len(root.getAttribute('height'));
  if (!Number.isFinite(w) && !Number.isFinite(hh) && viewBox) {
    w = viewBox[2];
    hh = viewBox[3];
  } else if (!Number.isFinite(w) && viewBox) w = (hh * viewBox[2]) / viewBox[3];
  else if (!Number.isFinite(hh) && viewBox) hh = (w * viewBox[3]) / viewBox[2];
  if (!Number.isFinite(w) || w <= 0) w = 300;
  if (!Number.isFinite(hh) || hh <= 0) hh = 150;
  return { width: w, height: hh, viewBox, widthAttr: root.getAttribute('width'), heightAttr: root.getAttribute('height'), doc, root };
}

export const svgBlobUrl = (svg: string) => URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));

/** Render (sanitized) SVG to a canvas at the given pixel size. */
export function svgToCanvas(svg: string, w: number, hgt: number, background?: string): Promise<HTMLCanvasElement> {
  return new Promise((res, rej) => {
    // Force explicit size so the image renders at the requested resolution.
    const info = parseSvg(svg);
    info.root.setAttribute('width', String(w));
    info.root.setAttribute('height', String(hgt));
    if (!info.viewBox && info.widthAttr && info.heightAttr) info.root.setAttribute('viewBox', `0 0 ${parseFloat(info.widthAttr)} ${parseFloat(info.heightAttr)}`);
    if (!info.root.getAttribute('preserveAspectRatio')) info.root.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    const url = svgBlobUrl(new XMLSerializer().serializeToString(info.doc));
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(w));
      c.height = Math.max(1, Math.round(hgt));
      const g = c.getContext('2d')!;
      if (background) {
        g.fillStyle = background;
        g.fillRect(0, 0, c.width, c.height);
      }
      g.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      res(c);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      rej(new Error('The browser could not render this SVG.'));
    };
    img.src = url;
  });
}

export function toDataUri(svg: string, base64 = false): string {
  if (base64) {
    let bin = '';
    for (const b of new TextEncoder().encode(svg)) bin += String.fromCharCode(b);
    return 'data:image/svg+xml;base64,' + btoa(bin);
  }
  const enc = svg
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/"/g, "'")
    .replace(/%/g, '%25')
    .replace(/#/g, '%23')
    .replace(/</g, '%3C')
    .replace(/>/g, '%3E')
    .replace(/\{/g, '%7B')
    .replace(/\}/g, '%7D');
  return `data:image/svg+xml,${enc.trim()}`;
}

export const bytes = (s: string) => new Blob([s]).size;

/** File drop + paste-code input. Calls onSvg(text, name) for each SVG. */
export function svgInput(o: { ctx: ToolContext; multiple?: boolean; onSvg: (items: { text: string; name: string }[]) => void }) {
  const code = textarea({ rows: 8, mono: true, placeholder: 'Paste SVG code here (starts with <svg …>)' });
  const fileBox = h('div');
  const codeBox = h('div', { class: 'tk-col' });
  const drop = dropzone({
    accept: '.svg,image/svg+xml',
    multiple: o.multiple,
    ctx: o.ctx,
    label: o.multiple ? 'Drop SVG files here or click to choose' : 'Drop an SVG file here or click to choose',
    hint: 'Files stay on your device · You can also paste code in the “Paste code” tab',
    onFiles: async (files) => {
      const items: { text: string; name: string }[] = [];
      for (const f of files) {
        const t = await readText(f);
        if (!/<svg[\s>]/i.test(t)) {
          toast(`${f.name} is not an SVG file`, 'error');
          continue;
        }
        items.push({ text: t, name: f.name });
      }
      if (items.length) o.onSvg(items);
    },
  });
  setChildren(fileBox, drop);
  const useCode = () => {
    const t = code.value.trim();
    if (!t) return toast('Paste some SVG code first', 'error');
    o.onSvg([{ text: t, name: 'pasted.svg' }]);
  };
  setChildren(
    codeBox,
    code,
    h('div', { class: 'tk-row' }, button('Use this code', { variant: 'primary', icon: 'check', onClick: useCode }), button('Load sample', { variant: 'ghost', onClick: () => ((code.value = SAMPLE_SVG), useCode()) })),
  );
  let t: ReturnType<typeof setTimeout>;
  code.addEventListener('input', () => {
    clearTimeout(t);
    t = setTimeout(() => {
      if (/<svg[\s\S]*<\/svg>\s*$/i.test(code.value.trim())) useCode();
    }, 400);
  });
  codeBox.hidden = true;
  const bar = tabs(
    [
      { id: 'file', label: 'Open file' },
      { id: 'code', label: 'Paste code' },
    ],
    {
      onChange: (id) => {
        fileBox.hidden = id !== 'file';
        codeBox.hidden = id !== 'code';
      },
    },
  );
  const sample = button('Try a sample SVG', { size: 'sm', variant: 'ghost', icon: 'sparkles', onClick: () => o.onSvg([{ text: SAMPLE_SVG, name: 'sample.svg' }]) });
  const el = h('div', { class: 'tk-col' }, h('div', { class: 'tk-row between' }, bar, sample), fileBox, codeBox);
  return { el, setCode: (s: string) => (code.value = s) };
}

export { formatBytes };
