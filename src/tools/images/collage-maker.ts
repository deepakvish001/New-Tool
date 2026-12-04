/**
 * Collage Maker: 2–9 photos in many layouts, spacing, rounded corners, background,
 * size presets, drag-to-pan and zoom per cell.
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
  formatBytes,
  icon,
  range,
  notice,
} from '../../lib/ui';
import { roundRectPath } from './_fx-core';
import { exportControls, canvasPoint, copyCanvas, ensureFxStyles } from './_fx-ui';

type Cell = [number, number, number, number]; // x, y, w, h (0..1)
interface Photo {
  img: HTMLImageElement;
  url: string;
  zoom: number;
  ox: number;
  oy: number;
}
const MAX = 9;

function rowsLayout(counts: number[], weights?: number[]): Cell[] {
  const cells: Cell[] = [];
  const total = weights ? weights.reduce((a, b) => a + b, 0) : counts.length;
  let y = 0;
  counts.forEach((n, r) => {
    const hgt = (weights ? weights[r] : 1) / total;
    for (let i = 0; i < n; i++) cells.push([i / n, y, 1 / n, hgt]);
    y += hgt;
  });
  return cells;
}
const transpose = (cells: Cell[]): Cell[] => cells.map(([x, y, w, hh]) => [y, x, hh, w]);
function splits(n: number, parts: number): number[][] {
  // balanced splits of n into `parts` positive integers, plus a few variations
  const out: number[][] = [];
  const rec = (left: number, k: number, acc: number[]) => {
    if (k === 1) {
      if (left >= 1 && left <= 4) out.push([...acc, left]);
      return;
    }
    for (let i = 1; i <= Math.min(4, left - (k - 1)); i++) rec(left - i, k - 1, [...acc, i]);
  };
  rec(n, parts, []);
  // keep reasonably balanced ones
  return out.filter((s) => Math.max(...s) - Math.min(...s) <= 1 || (parts === 2 && n <= 4));
}
function layoutsFor(n: number): { id: string; cells: Cell[] }[] {
  const list: { id: string; cells: Cell[] }[] = [];
  const add = (id: string, cells: Cell[]) => {
    if (cells.length !== n) return;
    const key = cells.map((c) => c.map((v) => v.toFixed(3)).join(',')).join('|');
    if (!list.some((l) => l.cells.map((c) => c.map((v) => v.toFixed(3)).join(',')).join('|') === key)) list.push({ id, cells });
  };
  if (n === 1) return [{ id: 'single', cells: [[0, 0, 1, 1]] }];
  const cols = Math.ceil(Math.sqrt(n));
  const rows = Math.ceil(n / cols);
  const gridCounts = Array.from({ length: rows }, (_, r) => (r < rows - 1 ? cols : n - cols * (rows - 1)));
  add('grid', rowsLayout(gridCounts));
  add('grid-t', transpose(rowsLayout(gridCounts)));
  if (n <= 4) {
    add('row', rowsLayout([n]));
    add('col', transpose(rowsLayout([n])));
  }
  // hero layouts: one big photo + the rest
  const rest = n - 1;
  if (rest >= 1) {
    add('hero-left', [[0, 0, 0.62, 1] as Cell, ...heroSide(rest, 'right')]);
    add('hero-top', [[0, 0, 1, 0.62] as Cell, ...heroSide(rest, 'bottom')]);
    add('hero-right', [[0.38, 0, 0.62, 1] as Cell, ...heroSide(rest, 'left')]);
  }
  for (const parts of [2, 3]) for (const s of splits(n, parts)) {
    add('rows-' + s.join(''), rowsLayout(s));
    add('cols-' + s.join(''), transpose(rowsLayout(s)));
  }
  return list.slice(0, 12);
}
function heroSide(rest: number, where: 'right' | 'bottom' | 'left'): Cell[] {
  // rest photos arranged in a strip (1 column/row if <=4, else 2)
  const strip = rest <= 4 ? Array(rest).fill(1) : [Math.ceil(rest / 2), Math.floor(rest / 2)];
  if (where === 'bottom') {
    // rows inside the bottom 38%
    const cells = rest <= 4 ? rowsLayout([rest]) : rowsLayout(strip);
    return cells.map(([x, y, w, hh]) => [x, 0.62 + y * 0.38, w, hh * 0.38]);
  }
  const cells = rest <= 4 ? rowsLayout(strip.map(() => 1)) : transpose(rowsLayout(strip));
  const x0 = where === 'right' ? 0.62 : 0;
  return cells.map(([x, y, w, hh]) => [x0 + x * 0.38, y, w * 0.38, hh]);
}

const SIZES: { value: string; label: string; w: number; h: number }[] = [
  { value: '1080x1080', label: 'Square 1080×1080', w: 1080, h: 1080 },
  { value: '1080x1350', label: 'Portrait 4:5 1080×1350', w: 1080, h: 1350 },
  { value: '1080x1920', label: 'Story 9:16 1080×1920', w: 1080, h: 1920 },
  { value: '1920x1080', label: 'Landscape 16:9 1920×1080', w: 1920, h: 1080 },
  { value: '1200x630', label: 'Link preview 1200×630', w: 1200, h: 630 },
  { value: '1500x1000', label: 'Photo 3:2 1500×1000', w: 1500, h: 1000 },
  { value: '2048x2048', label: 'Large square 2048×2048', w: 2048, h: 2048 },
  { value: '1800x1200', label: 'Print 6×4 in (300 dpi)', w: 1800, h: 1200 },
  { value: '2480x3508', label: 'Print A4 portrait (300 dpi)', w: 2480, h: 3508 },
];

const mount: ToolMount = (root, ctx) => {
  let photos: Photo[] = [];
  let layoutIdx = 0;
  let selected = 0;
  const opts = renderOptions(
    [
      { key: 'size', label: 'Collage size', type: 'select', default: '1080x1080', options: SIZES.map((s) => ({ value: s.value, label: s.label })) },
      { key: 'spacing', label: 'Spacing', type: 'range', min: 0, max: 80, default: 16, unit: 'px' },
      { key: 'outer', label: 'Spacing around the edge', type: 'checkbox', default: true },
      { key: 'radius', label: 'Corner radius', type: 'range', min: 0, max: 120, default: 12, unit: 'px' },
      { key: 'bg', label: 'Background', type: 'color', default: '#ffffff' },
    ],
    () => draw(),
    { stack: true },
  );
  const exp = exportControls({ value: 'jpeg', quality: 0.92 });
  const view = createCanvas(10, 10);
  view.style.cssText = 'max-width:100%;max-height:72vh;height:auto;display:block;touch-action:none;cursor:grab;box-shadow:0 2px 12px rgba(0,0,0,.12)';
  const viewBox = h('div', { class: 'tk-preview plain', style: 'min-height:280px' }, view);
  const layoutGrid = h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:8px' });
  const photoList = h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' });
  const status = h('div', { class: 'tk-hint' });
  const warn = h('div');
  const zoomVal = h('span', { class: 'tk-val' }, '100%');
  const zoom = range({
    min: 100,
    max: 300,
    value: 100,
    onInput: (v) => {
      const p = photos[selected];
      if (!p) return;
      p.zoom = v / 100;
      zoomVal.textContent = v + '%';
      draw();
    },
  });

  const size = () => SIZES.find((s) => s.value === opts.values.size) ?? SIZES[0];
  const layouts = () => layoutsFor(Math.max(1, photos.length));
  function cellRects(W: number, H: number, k = 1) {
    const v = opts.values;
    const sp = v.spacing * k;
    const outer = v.outer ? sp : 0;
    const L = layouts()[layoutIdx] ?? layouts()[0];
    const iw = W - 2 * outer + sp, ih = H - 2 * outer + sp;
    return L.cells.map(([x, y, w, hh]) => ({
      x: outer + x * iw,
      y: outer + y * ih,
      w: Math.max(1, w * iw - sp),
      h: Math.max(1, hh * ih - sp),
    }));
  }
  function render(c: HTMLCanvasElement, k: number, showSel: boolean) {
    const v = opts.values;
    const g = c.getContext('2d')!;
    g.fillStyle = v.bg;
    g.fillRect(0, 0, c.width, c.height);
    const rects = cellRects(c.width, c.height, k);
    rects.forEach((r, i) => {
      const p = photos[i];
      g.save();
      roundRectPath(g, r.x, r.y, r.w, r.h, v.radius * k);
      g.clip();
      if (p) {
        const iw = p.img.naturalWidth, ih = p.img.naturalHeight;
        const s = Math.max(r.w / iw, r.h / ih) * p.zoom;
        const dw = iw * s, dh = ih * s;
        g.imageSmoothingQuality = 'high';
        g.drawImage(p.img, r.x + (r.w - dw) * p.ox, r.y + (r.h - dh) * p.oy, dw, dh);
      } else {
        g.fillStyle = '#e5e7eb';
        g.fillRect(r.x, r.y, r.w, r.h);
      }
      g.restore();
      if (showSel && i === selected && photos.length > 1) {
        g.strokeStyle = '#6d5efc';
        g.lineWidth = Math.max(3, c.width / 300);
        roundRectPath(g, r.x + g.lineWidth / 2, r.y + g.lineWidth / 2, r.w - g.lineWidth, r.h - g.lineWidth, v.radius * k);
        g.stroke();
      }
    });
  }
  function draw() {
    if (!photos.length) return;
    const s = size();
    const k = Math.min(1, 1100 / Math.max(s.w, s.h));
    view.width = Math.round(s.w * k);
    view.height = Math.round(s.h * k);
    render(view, k, true);
    status.textContent = `${s.w} × ${s.h}px · ${photos.length} photo${photos.length === 1 ? '' : 's'} · drag a photo to reposition it, click to select it`;
  }
  function renderLayouts() {
    const ls = layouts();
    layoutIdx = Math.min(layoutIdx, ls.length - 1);
    setChildren(
      layoutGrid,
      ls.map((L, i) => {
        const c = createCanvas(64, 64);
        const g = c.getContext('2d')!;
        g.fillStyle = i === layoutIdx ? '#6d5efc' : '#9ca3af';
        for (const [x, y, w, hh] of L.cells) {
          roundRectPath(g, x * 64 + 2, y * 64 + 2, w * 64 - 4, hh * 64 - 4, 3);
          g.fill();
        }
        c.style.cssText = 'width:100%;height:auto;display:block';
        return h(
          'button',
          {
            type: 'button',
            title: 'Layout ' + (i + 1),
            style: `padding:6px;border-radius:10px;border:2px solid ${i === layoutIdx ? 'var(--accent)' : 'var(--border)'};background:var(--surface);cursor:pointer`,
            onClick: () => {
              layoutIdx = i;
              renderLayouts();
              draw();
            },
          },
          c,
        );
      }),
    );
  }
  function renderPhotos() {
    setChildren(
      photoList,
      photos.map((p, i) =>
        h(
          'div',
          {
            style: `position:relative;width:76px;border-radius:10px;border:2px solid ${i === selected ? 'var(--accent)' : 'var(--border)'};overflow:hidden;cursor:pointer;background:var(--surface)`,
            onClick: () => select(i),
          },
          h('img', { src: p.url, alt: '', style: 'width:100%;height:56px;object-fit:cover;display:block' }),
          h(
            'div',
            { style: 'display:flex;justify-content:space-between' },
            button('', { size: 'sm', variant: 'ghost', icon: 'chevron-left', title: 'Move earlier', disabled: i === 0, onClick: (e) => (e.stopPropagation(), move(i, i - 1)) }),
            button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Remove', onClick: (e) => (e.stopPropagation(), remove(i)) }),
            button('', { size: 'sm', variant: 'ghost', icon: 'chevron-right', title: 'Move later', disabled: i === photos.length - 1, onClick: (e) => (e.stopPropagation(), move(i, i + 1)) }),
          ),
        ),
      ),
    );
  }
  function select(i: number) {
    selected = i;
    const p = photos[i];
    if (p) {
      zoom.value = String(Math.round(p.zoom * 100));
      zoomVal.textContent = Math.round(p.zoom * 100) + '%';
    }
    renderPhotos();
    draw();
  }
  function move(a: number, b: number) {
    const [p] = photos.splice(a, 1);
    photos.splice(b, 0, p);
    selected = b;
    renderPhotos();
    draw();
  }
  function remove(i: number) {
    const [p] = photos.splice(i, 1);
    URL.revokeObjectURL(p.url);
    selected = Math.min(selected, photos.length - 1);
    refreshAll();
  }
  function refreshAll() {
    work.hidden = photos.length === 0;
    drop.classList.toggle('compact', photos.length > 0);
    renderLayouts();
    renderPhotos();
    draw();
  }

  // drag to pan inside a cell
  let drag: { i: number; sx: number; sy: number; ox: number; oy: number; moved: boolean } | null = null;
  view.addEventListener('pointerdown', (e) => {
    const { x, y } = canvasPoint(view, e);
    const k = view.width / size().w;
    const rects = cellRects(view.width, view.height, k);
    const i = rects.findIndex((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
    if (i < 0 || !photos[i]) return;
    if (i !== selected) select(i);
    drag = { i, sx: x, sy: y, ox: photos[i].ox, oy: photos[i].oy, moved: false };
    view.setPointerCapture(e.pointerId);
    view.style.cursor = 'grabbing';
  });
  view.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const { x, y } = canvasPoint(view, e);
    const k = view.width / size().w;
    const r = cellRects(view.width, view.height, k)[drag.i];
    const p = photos[drag.i];
    const iw = p.img.naturalWidth, ih = p.img.naturalHeight;
    const s = Math.max(r.w / iw, r.h / ih) * p.zoom;
    const freeX = r.w - iw * s, freeY = r.h - ih * s; // negative when the photo overflows
    if (freeX < -0.5) p.ox = Math.min(1, Math.max(0, drag.ox + (x - drag.sx) / freeX));
    if (freeY < -0.5) p.oy = Math.min(1, Math.max(0, drag.oy + (y - drag.sy) / freeY));
    draw();
  });
  const end = () => {
    drag = null;
    view.style.cursor = 'grab';
  };
  view.addEventListener('pointerup', end);
  view.addEventListener('pointercancel', end);
  view.addEventListener(
    'wheel',
    (e) => {
      const p = photos[selected];
      if (!p || !e.ctrlKey) return;
      e.preventDefault();
      p.zoom = Math.min(3, Math.max(1, p.zoom * (e.deltaY < 0 ? 1.06 : 1 / 1.06)));
      zoom.value = String(Math.round(p.zoom * 100));
      zoomVal.textContent = Math.round(p.zoom * 100) + '%';
      draw();
    },
    { passive: false },
  );

  const drop = dropzone({
    accept: 'image/*',
    multiple: true,
    ctx,
    label: 'Drop 2 to 9 photos here or click to choose',
    hint: 'PNG, JPEG, WebP · you can add more later · stays on your device',
    onFiles: async (files) => {
      const room = MAX - photos.length;
      if (room <= 0) return toast(`A collage can hold up to ${MAX} photos`, 'error');
      if (files.length > room) toast(`Only the first ${room} photo(s) were added (maximum ${MAX})`, 'error', 3500);
      for (const f of files.slice(0, room)) {
        try {
          const img = await loadImage(f);
          photos.push({ img, url: img.src, zoom: 1, ox: 0.5, oy: 0.5 });
        } catch (e: any) {
          toast(`${f.name}: ${e.message}`, 'error', 4000);
        }
      }
      layoutIdx = 0;
      refreshAll();
      setChildren(warn, photos.length === 1 ? notice('Add at least one more photo to make a collage.', 'info') : null);
    },
  });
  const renderFull = () => {
    const s = size();
    const c = createCanvas(s.w, s.h);
    render(c, 1, false);
    return c;
  };
  const dl = button('Download', {
    variant: 'primary',
    icon: 'download',
    onClick: () =>
      busy(dl, async () => {
        const blob = await exp.encode(renderFull(), opts.values.bg);
        const name = exp.name('collage', `-${size().value}`);
        downloadBlob(blob, name);
        toast(`Saved ${name} (${formatBytes(blob.size)})`);
      }),
  });
  const cp = button('Copy', { icon: 'copy', onClick: () => busy(cp, async () => void (await copyCanvas(renderFull()))) });
  const shuffle = button('Shuffle', {
    size: 'sm',
    icon: 'shuffle',
    onClick: () => {
      for (let i = photos.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [photos[i], photos[j]] = [photos[j], photos[i]];
      }
      renderPhotos();
      draw();
    },
  });
  const resetCell = button('Reset photo position', {
    size: 'sm',
    variant: 'ghost',
    icon: 'rotate-ccw',
    onClick: () => {
      const p = photos[selected];
      if (!p) return;
      p.zoom = 1;
      p.ox = p.oy = 0.5;
      select(selected);
    },
  });

  const work = h(
    'div',
    { class: 'tk-side' },
    h(
      'div',
      { class: 'tk-col' },
      panel('Layout', layoutGrid),
      panel('Style', opts.el),
      panel({ title: 'Selected photo' }, h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Zoom', zoomVal), zoom), h('div', { style: 'margin-top:8px' }, resetCell), h('div', { class: 'tk-hint', style: 'margin-top:6px' }, 'Tip: Ctrl + mouse wheel over the collage also zooms.')),
      panel('Export', exp.el, h('div', { class: 'tk-row', style: 'margin-top:12px' }, dl, cp)),
    ),
    h(
      'div',
      { class: 'tk-col fx-mobile-first' },
      panel({ title: 'Collage' }, viewBox, h('div', { style: 'margin-top:8px' }, status), warn),
      panel({ title: 'Photos (order = position in layout)', actions: [shuffle] }, photoList),
    ),
  );
  work.hidden = true;
  ensureFxStyles();
  root.append(stack(drop, work));
  void icon;
};

export default mount;
