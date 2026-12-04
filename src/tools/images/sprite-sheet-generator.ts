/**
 * Sprite Sheet Generator: pack images into one PNG plus CSS classes and a JSON atlas
 * (TexturePacker "hash" format, readable by Phaser, PixiJS and others).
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
  createCanvas,
  downloadBlob,
  downloadText,
  downloadZip,
  canvasToBlob,
  codeBlock,
  copyButton,
  formatBytes,
  baseName,
  debounce,
  icon,
  tabs,
} from '../../lib/ui';
import { getData } from './_fx-core';

interface Sprite {
  file: File;
  img: HTMLImageElement;
  url: string;
  name: string;
}
interface Placed {
  s: Sprite;
  x: number;
  y: number;
  w: number;
  h: number;
  trim: { x: number; y: number; w: number; h: number };
  srcW: number;
  srcH: number;
  canvas: HTMLCanvasElement;
}

function cssName(n: string) {
  return (
    baseName(n)
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .replace(/^(\d)/, '_$1') || 'sprite'
  );
}

const mount: ToolMount = (root, ctx) => {
  let sprites: Sprite[] = [];
  let placed: Placed[] = [];
  let sheet: HTMLCanvasElement | null = null;
  const opts = renderOptions(
    [
      { key: 'layout', label: 'Layout', type: 'select', default: 'grid', options: [
        { value: 'grid', label: 'Grid (equal cells)' },
        { value: 'packed', label: 'Packed (smallest sheet)' },
        { value: 'row', label: 'Single row' },
        { value: 'column', label: 'Single column' },
      ] },
      { key: 'columns', label: 'Columns (0 = auto)', type: 'number', default: 0, min: 0, max: 100, step: 1, showIf: (v) => v.layout === 'grid' },
      { key: 'padding', label: 'Spacing between sprites', type: 'range', min: 0, max: 32, default: 2, unit: 'px' },
      { key: 'margin', label: 'Outer margin', type: 'range', min: 0, max: 32, default: 0, unit: 'px' },
      { key: 'scale', label: 'Scale', type: 'select', default: '1', options: [
        { value: '0.25', label: '25%' },
        { value: '0.5', label: '50%' },
        { value: '1', label: '100%' },
        { value: '2', label: '200%' },
      ] },
      { key: 'trim', label: 'Trim transparent edges', type: 'checkbox', default: false },
      { key: 'pot', label: 'Power-of-two sheet size', type: 'checkbox', default: false },
      { key: 'prefix', label: 'CSS class prefix', type: 'text', default: 'sprite', mono: true },
      { key: 'sheetName', label: 'Sheet file name', type: 'text', default: 'spritesheet.png', mono: true },
    ],
    () => schedule(),
    { stack: true },
  );

  const list = h('div', { class: 'tk-thumbs' });
  const prev = createCanvas(10, 10);
  prev.style.cssText = 'max-width:100%;max-height:70vh;height:auto;display:block;image-rendering:auto';
  const prevBox = h('div', { class: 'tk-preview', style: 'min-height:240px' }, prev);
  const info = h('div', { class: 'tk-hint' });
  const cssCode = codeBlock('');
  const jsonCode = codeBlock('');
  const htmlCode = codeBlock('');
  cssCode.style.maxHeight = jsonCode.style.maxHeight = htmlCode.style.maxHeight = '320px';
  const codeHost = h('div');
  let codeTab = 'css';
  const showCode = () => setChildren(codeHost, codeTab === 'css' ? cssCode : codeTab === 'json' ? jsonCode : htmlCode);
  const codeTabs = tabs(
    [
      { id: 'css', label: 'CSS' },
      { id: 'json', label: 'JSON atlas' },
      { id: 'html', label: 'HTML example' },
    ],
    { onChange: (id) => ((codeTab = id), showCode()) },
  );
  showCode();

  const drop = dropzone({
    accept: 'image/*',
    multiple: true,
    ctx,
    label: 'Drop sprite images here or click to choose',
    hint: 'PNG with transparency works best · sorted by file name · stays on your device',
    onFiles: async (files) => {
      for (const f of [...files].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))) {
        try {
          const img = await loadImage(f);
          sprites.push({ file: f, img, url: img.src, name: f.name });
        } catch (e: any) {
          toast(`${f.name}: ${e.message}`, 'error', 4000);
        }
      }
      update();
    },
  });
  function update() {
    work.hidden = !sprites.length;
    drop.classList.toggle('compact', sprites.length > 0);
    setChildren(
      list,
      sprites.map((s, i) =>
        h(
          'div',
          { class: 'tk-thumb', title: s.name },
          h('div', { class: 'tk-thumb-img' }, h('img', { src: s.url, alt: '' })),
          h('div', { class: 'tk-thumb-name' }, `${s.name} · ${s.img.naturalWidth}×${s.img.naturalHeight}`),
          h(
            'button',
            {
              class: 'tk-thumb-x',
              type: 'button',
              title: 'Remove',
              onClick: () => {
                URL.revokeObjectURL(s.url);
                sprites.splice(i, 1);
                update();
              },
            },
            icon('x'),
          ),
        ),
      ),
    );
    schedule();
  }

  function prepare(s: Sprite, scale: number, trim: boolean) {
    const sw = Math.max(1, Math.round(s.img.naturalWidth * scale)), sh = Math.max(1, Math.round(s.img.naturalHeight * scale));
    const c = createCanvas(sw, sh);
    const g = c.getContext('2d', { willReadFrequently: true })!;
    g.imageSmoothingEnabled = scale >= 1 ? scale === 1 : true;
    if (scale > 1) g.imageSmoothingEnabled = false;
    g.drawImage(s.img, 0, 0, sw, sh);
    let t = { x: 0, y: 0, w: sw, h: sh };
    if (trim) {
      const d = getData(c).data;
      let x0 = sw, y0 = sh, x1 = -1, y1 = -1;
      for (let y = 0; y < sh; y++)
        for (let x = 0; x < sw; x++)
          if (d[(y * sw + x) * 4 + 3] > 0) {
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
          }
      if (x1 >= 0) t = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
      else t = { x: 0, y: 0, w: 1, h: 1 };
      const tc = createCanvas(t.w, t.h);
      tc.getContext('2d')!.drawImage(c, t.x, t.y, t.w, t.h, 0, 0, t.w, t.h);
      return { canvas: tc, trim: t, srcW: sw, srcH: sh };
    }
    return { canvas: c, trim: t, srcW: sw, srcH: sh };
  }

  function layout() {
    const v = opts.values;
    const pad = v.padding, m = v.margin;
    const scale = Number(v.scale) || 1;
    const items = sprites.map((s) => ({ s, ...prepare(s, scale, v.trim) }));
    const res: Placed[] = [];
    let W = 0, H = 0;
    if (v.layout === 'row' || v.layout === 'column') {
      let pos = m;
      for (const it of items) {
        const w = it.canvas.width, hh = it.canvas.height;
        const x = v.layout === 'row' ? pos : m, y = v.layout === 'row' ? m : pos;
        res.push({ s: it.s, x, y, w, h: hh, trim: it.trim, srcW: it.srcW, srcH: it.srcH, canvas: it.canvas });
        pos += (v.layout === 'row' ? w : hh) + pad;
        W = Math.max(W, x + w);
        H = Math.max(H, y + hh);
      }
    } else if (v.layout === 'grid') {
      const cw = Math.max(...items.map((i) => i.canvas.width)), chh = Math.max(...items.map((i) => i.canvas.height));
      const cols = v.columns > 0 ? Math.round(v.columns) : Math.ceil(Math.sqrt(items.length));
      items.forEach((it, i) => {
        const cx = m + (i % cols) * (cw + pad), cy = m + Math.floor(i / cols) * (chh + pad);
        const x = cx + Math.floor((cw - it.canvas.width) / 2), y = cy + Math.floor((chh - it.canvas.height) / 2);
        res.push({ s: it.s, x, y, w: it.canvas.width, h: it.canvas.height, trim: it.trim, srcW: it.srcW, srcH: it.srcH, canvas: it.canvas });
        W = Math.max(W, cx + cw);
        H = Math.max(H, cy + chh);
      });
    } else {
      // shelf packing, tallest first, aiming for a roughly square sheet
      const order = [...items].sort((a, b) => b.canvas.height - a.canvas.height || b.canvas.width - a.canvas.width);
      const area = order.reduce((s, i) => s + (i.canvas.width + pad) * (i.canvas.height + pad), 0);
      const maxW = Math.max(Math.ceil(Math.sqrt(area) * 1.08), ...order.map((i) => i.canvas.width)) + 2 * m;
      let x = m, y = m, shelf = 0;
      for (const it of order) {
        const w = it.canvas.width, hh = it.canvas.height;
        if (x + w > maxW - m && x > m) {
          x = m;
          y += shelf + pad;
          shelf = 0;
        }
        res.push({ s: it.s, x, y, w, h: hh, trim: it.trim, srcW: it.srcW, srcH: it.srcH, canvas: it.canvas });
        x += w + pad;
        shelf = Math.max(shelf, hh);
        W = Math.max(W, x - pad);
        H = Math.max(H, y + hh);
      }
    }
    W += m;
    H += m;
    if (v.pot) {
      const p2 = (n: number) => 2 ** Math.ceil(Math.log2(Math.max(1, n)));
      W = p2(W);
      H = p2(H);
    }
    return { res, W: Math.max(1, W), H: Math.max(1, H) };
  }

  function texts() {
    const v = opts.values;
    const prefix = cssName(v.prefix || 'sprite');
    const file = String(v.sheetName || 'spritesheet.png').trim() || 'spritesheet.png';
    const used = new Set<string>();
    const named = placed.map((p) => {
      let n = cssName(p.s.name);
      let k = 2;
      const base = n;
      while (used.has(n)) n = `${base}-${k++}`;
      used.add(n);
      return { p, n };
    });
    const css =
      `.${prefix} {\n  display: inline-block;\n  background-image: url('${file}');\n  background-repeat: no-repeat;\n}\n` +
      named.map(({ p, n }) => `.${prefix}-${n} {\n  width: ${p.w}px;\n  height: ${p.h}px;\n  background-position: -${p.x}px -${p.y}px;\n}`).join('\n');
    const frames: Record<string, any> = {};
    for (const { p } of named)
      frames[p.s.name] = {
        frame: { x: p.x, y: p.y, w: p.w, h: p.h },
        rotated: false,
        trimmed: p.trim.w !== p.srcW || p.trim.h !== p.srcH,
        spriteSourceSize: { x: p.trim.x, y: p.trim.y, w: p.trim.w, h: p.trim.h },
        sourceSize: { w: p.srcW, h: p.srcH },
      };
    const json = JSON.stringify(
      { frames, meta: { app: 'ToolNest Sprite Sheet Generator', version: '1.0', image: file, format: 'RGBA8888', size: { w: sheet?.width ?? 0, h: sheet?.height ?? 0 }, scale: '1' } },
      null,
      2,
    );
    const html = `<link rel="stylesheet" href="sprites.css">\n\n` + named.slice(0, 50).map(({ n }) => `<span class="${prefix} ${prefix}-${n}"></span>`).join('\n');
    return { css, json, html, file };
  }

  const schedule = debounce(() => {
    if (!sprites.length) return;
    const { res, W, H } = layout();
    placed = res;
    if (W * H > 16384 * 16384 || W > 16384 || H > 16384) {
      info.textContent = `The sheet would be ${W} × ${H}px, which is too large for browsers. Reduce the scale or use the packed layout.`;
      sheet = null;
      return;
    }
    sheet = createCanvas(W, H);
    const g = sheet.getContext('2d')!;
    for (const p of placed) g.drawImage(p.canvas, p.x, p.y);
    prev.width = W;
    prev.height = H;
    const pg = prev.getContext('2d')!;
    pg.clearRect(0, 0, W, H);
    pg.drawImage(sheet, 0, 0);
    if (outline.checked) {
      pg.strokeStyle = 'rgba(109,94,252,.9)';
      pg.lineWidth = Math.max(1, W / 800);
      for (const p of placed) pg.strokeRect(p.x + 0.5, p.y + 0.5, p.w - 1, p.h - 1);
    }
    prev.style.imageRendering = W < 400 ? 'pixelated' : 'auto';
    if (W < 400) prev.style.width = Math.min(800, W * 3) + 'px';
    else prev.style.width = '';
    const t = texts();
    cssCode.textContent = t.css;
    jsonCode.textContent = t.json;
    htmlCode.textContent = t.html;
    const used = placed.reduce((s, p) => s + p.w * p.h, 0);
    info.textContent = `${placed.length} sprites · sheet ${W} × ${H}px · ${Math.round((used / (W * H)) * 100)}% of the area used`;
  }, 60);

  const outline = h('input', { type: 'checkbox', checked: true, onChange: () => schedule() }) as HTMLInputElement;
  const outlineLbl = h('label', { class: 'tk-check' }, outline, h('span', null, 'Show outlines'));
  const pngBlob = () => (sheet ? canvasToBlob(sheet) : Promise.reject(new Error('Nothing to export')));
  const dlPng = button('PNG', { variant: 'primary', icon: 'download', onClick: () => busy(dlPng, async () => downloadBlob(await pngBlob(), texts().file)) });
  const dlCss = button('CSS', { icon: 'download', onClick: () => downloadText(texts().css + '\n', 'sprites.css', 'text/css') });
  const dlJson = button('JSON', { icon: 'download', onClick: () => downloadText(texts().json + '\n', 'sprites.json', 'application/json') });
  const dlZip = button('All (ZIP)', {
    icon: 'file-archive',
    onClick: () =>
      busy(dlZip, async () => {
        const t = texts();
        const blob = await pngBlob();
        await downloadZip(
          [
            { name: t.file, data: blob },
            { name: 'sprites.css', data: t.css + '\n' },
            { name: 'sprites.json', data: t.json + '\n' },
            { name: 'example.html', data: `<!doctype html>\n<meta charset="utf-8">\n<title>Sprites</title>\n${t.html}\n` },
          ],
          'spritesheet.zip',
        );
        toast(`ZIP ready (sheet ${formatBytes(blob.size)})`);
      }),
  });

  const work = h(
    'div',
    { class: 'tk-col' },
    panel({ title: 'Sprites', actions: [button('Clear', { size: 'sm', variant: 'ghost', icon: 'trash', onClick: () => { sprites.forEach((s) => URL.revokeObjectURL(s.url)); sprites = []; update(); } })] }, list),
    h(
      'div',
      { class: 'tk-side' },
      panel('Settings', opts.el),
      h(
        'div',
        { class: 'tk-col' },
        panel({ title: 'Sprite sheet', actions: [outlineLbl] }, prevBox, h('div', { style: 'margin-top:8px' }, info), h('div', { class: 'tk-row', style: 'margin-top:12px' }, dlPng, dlCss, dlJson, dlZip)),
        panel({ title: 'Code', actions: [copyButton(() => (codeTab === 'css' ? cssCode : codeTab === 'json' ? jsonCode : htmlCode).textContent ?? '')] }, codeTabs, h('div', { style: 'margin-top:10px' }, codeHost)),
      ),
    ),
  );
  work.hidden = true;
  root.append(stack(drop, work));
};

export default mount;
