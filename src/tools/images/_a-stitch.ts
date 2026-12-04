/**
 * Stitch / combine images: vertical, horizontal or grid layouts with spacing, alignment,
 * background, matching sizes and (for screenshots) automatic overlap removal.
 */
import { h, stack, panel, button, busy, downloadBlob, toast, formatBytes, setChildren, createCanvas, dropzone, debounce, icon, select, type Child } from '../../lib/ui';
import { renderOptions, type OptionSpec } from '../../lib/options';
import type { ToolMount } from '../types';
import { decodeImage, decodedToCanvas, IMAGE_ACCEPT, type Decoded } from './_a-decode';
import { ctx2d, encodeCanvas, toCanvas, roundRectPath, FMT, type OutFmt } from './_a-img';
import { ensureStyles, fieldRow } from './_a-ui';

interface Item {
  id: number;
  file: File;
  dec: Decoded;
}
let nextId = 1;

/** Find where screenshot b continues screenshot a (same width). Returns rows to keep. */
function findOverlap(a: HTMLCanvasElement, b: HTMLCanvasElement): { cutA: number; startB: number } | null {
  const SW = 160;
  const sa = Math.min(1, SW / a.width);
  const A = toCanvas(a, a.width * sa, a.height * sa);
  const B = toCanvas(b, b.width * sa, b.height * sa);
  const w = Math.min(A.width, B.width);
  const da = ctx2d(A, true).getImageData(0, 0, w, A.height).data;
  const db = ctx2d(B, true).getImageData(0, 0, w, B.height).data;
  const lumRows = (d: Uint8ClampedArray, rows: number) => {
    const out = new Float32Array(rows * w);
    for (let i = 0; i < rows * w; i++) out[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
    return out;
  };
  const la = lumRows(da, A.height);
  const lb = lumRows(db, B.height);
  const ha = A.height;
  const hb = B.height;
  const band = Math.max(6, Math.min(40, Math.floor(hb * 0.15)));
  // Pick a band in B with some detail (skip flat areas, try a few offsets below a possible fixed header).
  const variance = (start: number) => {
    let s = 0;
    let s2 = 0;
    const n = band * w;
    for (let i = start * w; i < (start + band) * w; i++) {
      s += lb[i];
      s2 += lb[i] * lb[i];
    }
    return s2 / n - (s / n) ** 2;
  };
  let bs = -1;
  for (const f of [0.12, 0.2, 0.3, 0.05, 0.4]) {
    const s = Math.floor(hb * f);
    if (s + band <= hb && variance(s) > 40) {
      bs = s;
      break;
    }
  }
  if (bs < 0) return null;
  let best = Infinity;
  let bestY = -1;
  const minY = Math.floor(ha * 0.2);
  for (let y = minY; y + band <= ha; y++) {
    let err = 0;
    const lim = best * band * w;
    for (let r = 0; r < band && err < lim; r++) {
      const ia = (y + r) * w;
      const ib = (bs + r) * w;
      for (let x = 0; x < w; x += 2) err += Math.abs(la[ia + x] - lb[ib + x]);
    }
    const mean = err / ((band * w) / 2);
    if (mean < best) {
      best = mean;
      bestY = y;
    }
  }
  if (bestY < 0 || best > 4) return null;
  // Do not treat an exact repeat at the very bottom of A as overlap if nothing new follows.
  const cutA = Math.round(bestY / sa);
  const startB = Math.round(bs / sa);
  if (startB >= b.height - 2) return null;
  return { cutA, startB };
}

export function stitchTool(o: { layout: 'vertical' | 'horizontal' | 'choose'; overlap?: boolean; suffix: string; minFiles?: number }): ToolMount {
  return (root, ctx) => {
    ensureStyles();
    let items: Item[] = [];
    const specs: OptionSpec[] = [];
    if (o.layout === 'choose')
      specs.push({
        key: 'layout',
        label: 'Layout',
        type: 'segmented',
        options: [
          { value: 'horizontal', label: 'Side by side' },
          { value: 'vertical', label: 'Stacked' },
          { value: 'grid', label: 'Grid' },
        ],
        default: 'horizontal',
      });
    specs.push(
      { key: 'cols', label: 'Columns', type: 'range', min: 1, max: 10, default: 2, showIf: (v) => v.layout === 'grid' },
      { key: 'cell', label: 'Cell size (px)', type: 'number', min: 16, max: 4000, step: 1, default: 600, showIf: (v) => v.layout === 'grid' },
      {
        key: 'cellFit',
        label: 'Fit in cell',
        type: 'segmented',
        options: [
          { value: 'cover', label: 'Fill (crop)' },
          { value: 'contain', label: 'Fit (whole image)' },
        ],
        default: 'cover',
        showIf: (v) => v.layout === 'grid',
      },
      {
        key: 'match',
        label: 'Make images the same size',
        type: 'select',
        options: [
          { value: 'largest', label: 'Yes, scale to the largest' },
          { value: 'smallest', label: 'Yes, scale to the smallest' },
          { value: 'none', label: 'No, keep original sizes' },
        ],
        default: o.overlap ? 'smallest' : 'largest',
        hint: 'Matches widths when stacked, heights when side by side.',
        showIf: (v) => v.layout !== 'grid',
      },
      {
        key: 'align',
        label: 'Align',
        type: 'segmented',
        options: [
          { value: 'start', label: 'Start' },
          { value: 'center', label: 'Center' },
          { value: 'end', label: 'End' },
        ],
        default: 'center',
        showIf: (v) => v.layout !== 'grid' && v.match === 'none',
      },
    );
    if (o.overlap) specs.push({ key: 'overlap', label: 'Remove overlapping parts (scrolling screenshots)', type: 'checkbox', default: true, showIf: (v) => v.layout === 'vertical' });
    specs.push(
      { key: 'gap', label: 'Spacing', type: 'range', min: 0, max: 200, default: o.overlap ? 0 : 16, unit: ' px' },
      { key: 'pad', label: 'Outer padding', type: 'range', min: 0, max: 200, default: o.overlap ? 0 : 16, unit: ' px' },
      { key: 'radius', label: 'Image corner radius', type: 'range', min: 0, max: 100, default: 0, unit: ' px' },
      { key: 'transparent', label: 'Transparent background', type: 'checkbox', default: false },
      { key: 'bg', label: 'Background color', type: 'color', default: '#ffffff', showIf: (v) => !v.transparent },
    );
    const opts = renderOptions(specs, () => schedule(), { stack: true, initial: o.layout === 'choose' ? {} : { layout: o.layout } });
    if (o.layout !== 'choose') opts.values.layout = o.layout;
    opts.refresh();

    const list = h('div', { class: 'ia-gallery', style: 'grid-template-columns:repeat(auto-fill,minmax(110px,1fr))' });
    const view = h('div', { class: 'ia-view' });
    const info = h('div', { class: 'tk-hint' });
    let dragFrom = -1;
    function renderList() {
      setChildren(
        list,
        items.map((it, i) => {
          const tile = h(
            'div',
            { class: 'ia-tile', draggable: 'true', title: 'Drag to reorder' },
            h('div', { class: 'ia-tile-img' }, h('img', { src: it.dec.url, alt: '' })),
            h(
              'div',
              { class: 'ia-tile-cap' },
              h('span', null, String(i + 1)),
              h(
                'span',
                { class: 'tk-row', style: 'gap:2px;flex-wrap:nowrap' },
                button('', { size: 'sm', variant: 'ghost', icon: 'chevron-left', title: 'Move earlier', disabled: i === 0, onClick: () => move(i, i - 1) }),
                button('', { size: 'sm', variant: 'ghost', icon: 'chevron-right', title: 'Move later', disabled: i === items.length - 1, onClick: () => move(i, i + 1) }),
                button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Remove', onClick: () => setItems(items.filter((x) => x !== it)) }),
              ),
            ),
          );
          tile.addEventListener('dragstart', () => (dragFrom = i));
          tile.addEventListener('dragover', (e) => e.preventDefault());
          tile.addEventListener('drop', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (dragFrom >= 0) move(dragFrom, i);
            dragFrom = -1;
          });
          return tile;
        }),
      );
    }
    function move(a: number, b: number) {
      if (b < 0 || b >= items.length) return;
      const arr = [...items];
      const [x] = arr.splice(a, 1);
      arr.splice(b, 0, x);
      setItems(arr);
    }
    function setItems(arr: Item[]) {
      for (const it of items) if (!arr.includes(it)) it.dec.release();
      items = arr;
      workspace.hidden = !items.length;
      drop.classList.toggle('compact', items.length > 0);
      renderList();
      schedule();
    }

    function compose(): HTMLCanvasElement | null {
      if (!items.length) return null;
      const v = opts.values;
      const layout = (v.layout ?? o.layout) as 'vertical' | 'horizontal' | 'grid';
      const gap = Number(v.gap) || 0;
      const pad = Number(v.pad) || 0;
      const radius = Number(v.radius) || 0;
      const srcs = items.map((it) => it.dec);
      type Placed = { c: CanvasImageSource; dx: number; dy: number; dw: number; dh: number; sx?: number; sy?: number; sw?: number; sh?: number };
      const placed: Placed[] = [];
      let W = 0;
      let H = 0;
      if (layout === 'grid') {
        const cols = Math.max(1, Math.min(items.length, Number(v.cols) || 2));
        const cell = Math.max(16, Number(v.cell) || 600);
        const rows = Math.ceil(items.length / cols);
        W = pad * 2 + cols * cell + (cols - 1) * gap;
        H = pad * 2 + rows * cell + (rows - 1) * gap;
        srcs.forEach((d, i) => {
          const x = pad + (i % cols) * (cell + gap);
          const y = pad + Math.floor(i / cols) * (cell + gap);
          if (v.cellFit === 'contain') {
            const s = Math.min(cell / d.width, cell / d.height);
            const dw = d.width * s;
            const dh = d.height * s;
            placed.push({ c: d.source, dx: x + (cell - dw) / 2, dy: y + (cell - dh) / 2, dw, dh });
          } else {
            const s = Math.max(cell / d.width, cell / d.height);
            const sw = cell / s;
            const sh = cell / s;
            placed.push({ c: d.source, dx: x, dy: y, dw: cell, dh: cell, sx: (d.width - sw) / 2, sy: (d.height - sh) / 2, sw, sh });
          }
        });
      } else {
        const vert = layout === 'vertical';
        const dims = srcs.map((d) => (vert ? d.width : d.height));
        const target = v.match === 'smallest' ? Math.min(...dims) : Math.max(...dims);
        let sized = srcs.map((d) => {
          if (v.match === 'none') return { c: d.source as CanvasImageSource, w: d.width, h: d.height, dec: d };
          const s = target / (vert ? d.width : d.height);
          return { c: d.source as CanvasImageSource, w: Math.round(d.width * s), h: Math.round(d.height * s), dec: d };
        });
        // Overlap removal: rasterize to matching widths and trim duplicated rows.
        const crops: { top: number; bottom: number }[] = sized.map((s) => ({ top: 0, bottom: s.h }));
        if (vert && o.overlap && v.overlap && v.match !== 'none' && sized.length > 1) {
          const rasters = sized.map((s) => decodedToCanvas(s.dec, s.w, s.h));
          sized = sized.map((s, i) => ({ ...s, c: rasters[i] }));
          for (let i = 1; i < rasters.length; i++) {
            const ov = findOverlap(rasters[i - 1], rasters[i]);
            if (ov) {
              crops[i - 1].bottom = Math.min(crops[i - 1].bottom, ov.cutA);
              crops[i].top = ov.startB;
            }
          }
        }
        const lens = sized.map((s, i) => (vert ? crops[i].bottom - crops[i].top : s.w));
        const cross = Math.max(...sized.map((s) => (vert ? s.w : s.h)));
        const main = lens.reduce((a, b) => a + b, 0) + gap * (sized.length - 1);
        W = pad * 2 + (vert ? cross : main);
        H = pad * 2 + (vert ? main : cross);
        let pos = pad;
        sized.forEach((s, i) => {
          const len = lens[i];
          const size = vert ? s.w : s.h;
          const off = v.align === 'start' || v.match !== 'none' ? 0 : v.align === 'end' ? cross - size : (cross - size) / 2;
          if (vert) {
            const top = crops[i].top;
            if (s.c === s.dec.source) {
              const k = s.dec.height / s.h;
              placed.push({ c: s.c, dx: pad + off, dy: pos, dw: s.w, dh: len, sx: 0, sy: top * k, sw: s.dec.width, sh: len * k });
            } else placed.push({ c: s.c, dx: pad + off, dy: pos, dw: s.w, dh: len, sx: 0, sy: top, sw: s.w, sh: len });
          } else placed.push({ c: s.c, dx: pos, dy: pad + off, dw: s.w, dh: s.h });
          pos += len + gap;
        });
      }
      const MAXPX = 16384;
      if (W > MAXPX || H > MAXPX || W * H > 260e6) throw new Error(`The result would be ${Math.round(W)} × ${Math.round(H)} px, which is too large for the browser. Use "scale to the smallest" or fewer images.`);
      const c = createCanvas(W, H);
      const g = ctx2d(c);
      if (!v.transparent) {
        g.fillStyle = v.bg;
        g.fillRect(0, 0, W, H);
      }
      g.imageSmoothingQuality = 'high';
      for (const p of placed) {
        g.save();
        if (radius > 0) {
          roundRectPath(g, p.dx, p.dy, p.dw, p.dh, radius);
          g.clip();
        }
        if (p.sw !== undefined) g.drawImage(p.c, p.sx!, p.sy!, p.sw, p.sh!, p.dx, p.dy, p.dw, p.dh);
        else g.drawImage(p.c, p.dx, p.dy, p.dw, p.dh);
        g.restore();
      }
      return c;
    }

    let last: HTMLCanvasElement | null = null;
    const schedule = debounce(() => {
      try {
        last = compose();
        if (!last) return;
        const s = Math.min(1, 1400 / Math.max(last.width, last.height));
        const shown = toCanvas(last, last.width * s, last.height * s);
        setChildren(view, shown);
        info.textContent = `${items.length} image${items.length === 1 ? '' : 's'} → ${last.width} × ${last.height} px`;
      } catch (e: any) {
        setChildren(view);
        info.textContent = e?.message ?? String(e);
      }
    }, 120);

    const fmtSel = select(
      [
        { value: 'png', label: 'PNG' },
        { value: 'jpeg', label: 'JPG' },
        { value: 'webp', label: 'WebP' },
      ],
      { value: o.overlap ? 'png' : 'jpeg' },
    );
    const dl = button('Download', {
      variant: 'primary',
      icon: 'download',
      onClick: () =>
        busy(dl, async () => {
          try {
            const c = last ?? compose();
            if (!c) return toast('Add some images first', 'error');
            if (items.length < (o.minFiles ?? 2)) toast(`Tip: add at least ${o.minFiles ?? 2} images to combine them.`);
            const enc = await encodeCanvas(c, fmtSel.value as OutFmt, 0.92, opts.values.bg);
            const name = `${o.suffix}.${FMT[enc.fmt].ext}`;
            downloadBlob(enc.blob, name);
            toast(`Saved ${name} (${formatBytes(enc.blob.size)})`);
          } catch (e: any) {
            toast(e?.message ?? String(e), 'error', 4000);
          }
        }),
    });
    const drop = dropzone({
      accept: IMAGE_ACCEPT,
      multiple: true,
      ctx,
      label: 'Drop images here or click to choose',
      hint: 'Add as many as you like, then drag them into order · Images never leave your device',
      onFiles: async (files) => {
        const add: Item[] = [];
        for (const f of files) {
          try {
            add.push({ id: nextId++, file: f, dec: await decodeImage(f) });
          } catch (e: any) {
            toast(`${f.name}: ${e?.message ?? e}`, 'error', 4000);
          }
        }
        setItems([...items, ...add]);
      },
    });
    const side = h('div', { class: 'tk-col' }, panel('Layout', opts.el), panel('Export', h('div', { class: 'tk-col', style: 'gap:10px' }, fieldRow('Format', fmtSel), dl)));
    const main = h(
      'div',
      { class: 'tk-col' },
      panel({ title: 'Images', actions: [button('Clear', { size: 'sm', variant: 'ghost', icon: 'trash', onClick: () => setItems([]) })] }, list, h('div', { class: 'tk-hint', style: 'margin-top:8px' }, icon('grip-vertical'), ' Drag tiles or use the arrows to change the order.')),
      panel('Result', view, info),
    );
    const workspace = h('div', { class: 'tk-side' }, side, main);
    workspace.hidden = true;
    root.append(stack(drop, workspace as Child));
  };
}
