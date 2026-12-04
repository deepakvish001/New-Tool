/**
 * Instagram Grid Splitter: cut one image into 3×N tiles for a seamless profile grid,
 * numbered in posting order (post the bottom-right tile first).
 */
import type { ToolMount } from '../types';
import { renderOptions } from '../../lib/options';
import { h, stack, panel, button, busy, dropzone, loadImage, toast, setChildren, createCanvas, downloadBlob, downloadZip, baseName, debounce, notice, formatBytes } from '../../lib/ui';
import { exportControls } from './_fx-ui';

const SHAPES: Record<string, { w: number; h: number; label: string }> = {
  square: { w: 1080, h: 1080, label: 'Square 1:1 (1080×1080)' },
  portrait: { w: 1080, h: 1350, label: 'Portrait 4:5 (1080×1350)' },
  grid34: { w: 1080, h: 1440, label: 'Profile grid 3:4 (1080×1440)' },
};

const mount: ToolMount = (root, ctx) => {
  let img: HTMLImageElement | null = null;
  let name = 'grid';
  const opts = renderOptions(
    [
      { key: 'rows', label: 'Grid', type: 'segmented', default: '3', options: [{ value: '1', label: '3×1' }, { value: '2', label: '3×2' }, { value: '3', label: '3×3' }, { value: '4', label: '3×4' }, { value: '5', label: '3×5' }] },
      { key: 'shape', label: 'Tile shape', type: 'select', default: 'square', options: Object.entries(SHAPES).map(([value, s]) => ({ value, label: s.label })) },
      { key: 'zoom', label: 'Zoom', type: 'range', min: 100, max: 300, default: 100, unit: '%' },
      { key: 'x', label: 'Horizontal position', type: 'range', min: 0, max: 100, default: 50, unit: '%' },
      { key: 'y', label: 'Vertical position', type: 'range', min: 0, max: 100, default: 50, unit: '%' },
      { key: 'gap', label: 'Show gaps like the app', type: 'checkbox', default: true },
    ],
    () => schedule(),
    { stack: true },
  );
  const exp = exportControls({ value: 'jpeg', quality: 0.92 });
  const prev = createCanvas(10, 10);
  prev.style.cssText = 'max-width:100%;max-height:70vh;height:auto;display:block';
  const prevBox = h('div', { class: 'tk-preview plain', style: 'min-height:260px' }, prev);
  const info = h('div', { class: 'tk-hint' });
  const warn = h('div');
  const tilesHost = h('div', { style: 'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px' });

  const dims = () => {
    const v = opts.values;
    const rows = Number(v.rows) || 3;
    const s = SHAPES[v.shape] ?? SHAPES.square;
    return { rows, tw: s.w, th: s.h, W: s.w * 3, H: s.h * rows };
  };
  /** Draw the cropped composite at a given scale. */
  function composite(scale: number): HTMLCanvasElement {
    const v = opts.values;
    const { W, H } = dims();
    const c = createCanvas(W * scale, H * scale);
    const g = c.getContext('2d')!;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, c.width, c.height);
    if (!img) return c;
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const k = Math.max(c.width / iw, c.height / ih) * (v.zoom / 100);
    const dw = iw * k, dh = ih * k;
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, (c.width - dw) * (v.x / 100), (c.height - dh) * (v.y / 100), dw, dh);
    return c;
  }
  function tiles(): { canvas: HTMLCanvasElement; post: number; row: number; col: number }[] {
    const { rows, tw, th } = dims();
    const full = composite(1);
    const out: { canvas: HTMLCanvasElement; post: number; row: number; col: number }[] = [];
    const total = rows * 3;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < 3; c++) {
        const t = createCanvas(tw, th);
        t.getContext('2d')!.drawImage(full, c * tw, r * th, tw, th, 0, 0, tw, th);
        // reading order index (0 = top-left); post order: last tile first
        const idx = r * 3 + c;
        out.push({ canvas: t, post: total - idx, row: r, col: c });
      }
    return out;
  }

  const schedule = debounce(() => {
    if (!img) return;
    const v = opts.values;
    const { rows, W, H, tw, th } = dims();
    const scale = Math.min(1, 900 / W);
    const c = composite(scale);
    const gap = v.gap ? Math.max(2, Math.round(6 * scale * 3)) : 0;
    prev.width = c.width + gap * 2;
    prev.height = c.height + gap * (rows - 1);
    const g = prev.getContext('2d')!;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, prev.width, prev.height);
    const stw = tw * scale, sth = th * scale;
    const total = rows * 3;
    for (let r = 0; r < rows; r++)
      for (let col = 0; col < 3; col++) {
        const x = col * (stw + gap), y = r * (sth + gap);
        g.drawImage(c, col * stw, r * sth, stw, sth, x, y, stw, sth);
        if (!v.gap) {
          g.strokeStyle = 'rgba(255,255,255,.8)';
          g.lineWidth = 2;
          g.strokeRect(x + 1, y + 1, stw - 2, sth - 2);
        }
        const n = total - (r * 3 + col);
        const rad = Math.max(12, stw * 0.08);
        g.fillStyle = 'rgba(0,0,0,.6)';
        g.beginPath();
        g.arc(x + rad + 8, y + rad + 8, rad, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#fff';
        g.font = `700 ${rad}px system-ui, sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(String(n), x + rad + 8, y + rad + 9);
      }
    const iw = img.naturalWidth, ih = img.naturalHeight;
    info.textContent = `${rows * 3} tiles of ${tw} × ${th}px · numbers show the order to post them (1 first)`;
    const needW = W / (v.zoom / 100), needH = H / (v.zoom / 100);
    setChildren(warn, iw < needW * 0.5 && ih < needH * 0.5 ? notice(`Your image is ${iw} × ${ih}px; the full grid is ${W} × ${H}px, so tiles will be upscaled and may look soft.`, 'warn') : null);
    renderTileList();
  }, 60);

  function renderTileList() {
    if (!img) return;
    const list = tiles();
    setChildren(
      tilesHost,
      list.map((t) => {
        const thumb = createCanvas(t.canvas.width / 6, t.canvas.height / 6);
        thumb.getContext('2d')!.drawImage(t.canvas, 0, 0, thumb.width, thumb.height);
        thumb.style.cssText = 'width:100%;height:auto;display:block;border-radius:6px';
        return h(
          'div',
          { style: 'display:flex;flex-direction:column;gap:4px' },
          thumb,
          button(`Post #${t.post}`, {
            size: 'sm',
            icon: 'download',
            onClick: async () => {
              const blob = await exp.encode(t.canvas);
              downloadBlob(blob, exp.name(`${name}-post-${String(t.post).padStart(2, '0')}`));
            },
          }),
        );
      }),
    );
  }

  const zipBtn = button('Download all tiles (ZIP)', {
    variant: 'primary',
    icon: 'file-archive',
    onClick: () =>
      busy(zipBtn, async () => {
        if (!img) return;
        const list = tiles();
        const files: { name: string; data: Blob }[] = [];
        for (const t of list.sort((a, b) => a.post - b.post)) files.push({ name: exp.name(`${name}-post-${String(t.post).padStart(2, '0')}`), data: await exp.encode(t.canvas) });
        await downloadZip(files, `${name}-instagram-grid.zip`);
        toast(`${files.length} tiles saved (${formatBytes(files.reduce((s, f) => s + f.data.size, 0))})`);
      }, 'Preparing…'),
  });

  const drop = dropzone({
    accept: 'image/*',
    ctx,
    label: 'Drop an image here or click to choose',
    hint: 'Wide or tall photos and panoramas work great · stays on your device',
    onFiles: async (f) => {
      try {
        if (img) URL.revokeObjectURL(img.src);
        img = await loadImage(f[0]);
        name = baseName(f[0].name);
        work.hidden = false;
        drop.classList.add('compact');
        schedule();
      } catch (e: any) {
        toast(e.message, 'error', 4000);
      }
    },
  });
  const work = h(
    'div',
    { class: 'tk-side' },
    h('div', { class: 'tk-col' }, panel('Grid', opts.el), panel('Export', exp.el, h('div', { style: 'margin-top:12px' }, zipBtn))),
    h(
      'div',
      { class: 'tk-col' },
      panel('Profile preview', prevBox, h('div', { style: 'margin-top:8px' }, info), warn),
      panel('Tiles', tilesHost, h('p', { class: 'tk-hint', style: 'margin:10px 0 0' }, 'Instagram shows the newest post first, so upload Post #1 first and the top-left tile last. Files in the ZIP are numbered in that order.')),
    ),
  );
  work.hidden = true;
  root.append(stack(drop, work));
};

export default mount;
