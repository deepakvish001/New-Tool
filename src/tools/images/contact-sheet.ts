import { h, stack, panel, button, busy, downloadBlob, downloadZip, toast, setChildren, createCanvas, debounce, dropzone, formatBytes, select } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import type { ToolMount } from '../types';
import { decodeImage, IMAGE_ACCEPT, type Decoded } from './_a-decode';
import { ctx2d, encodeCanvas, toCanvas, FMT, type OutFmt } from './_a-img';
import { ensureStyles, allowFolders, fieldRow } from './_a-ui';

interface Item {
  file: File;
  dec: Decoded;
}

function ellipsize(g: CanvasRenderingContext2D, s: string, w: number) {
  if (g.measureText(s).width <= w) return s;
  let lo = 0;
  let hi = s.length;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (g.measureText(s.slice(0, mid) + '…').width <= w) lo = mid;
    else hi = mid - 1;
  }
  return s.slice(0, lo) + '…';
}

const mount: ToolMount = (root, ctx) => {
  ensureStyles();
  let items: Item[] = [];
  const opts = renderOptions(
    [
      { key: 'title', label: 'Title', type: 'text', default: 'Contact sheet', placeholder: 'Leave empty for no title' },
      { key: 'date', label: 'Show date and image count under the title', type: 'checkbox', default: true },
      { key: 'cols', label: 'Columns', type: 'range', min: 1, max: 12, default: 4 },
      { key: 'cell', label: 'Thumbnail size', type: 'range', min: 80, max: 800, step: 10, default: 300, unit: ' px' },
      { key: 'gap', label: 'Spacing', type: 'range', min: 0, max: 80, default: 20, unit: ' px' },
      {
        key: 'caption',
        label: 'Captions',
        type: 'select',
        options: [
          { value: 'details', label: 'File name, size and dimensions' },
          { value: 'name', label: 'File name only' },
          { value: 'number', label: 'Number only' },
          { value: 'none', label: 'No captions' },
        ],
        default: 'details',
      },
      {
        key: 'sort',
        label: 'Order',
        type: 'segmented',
        options: [
          { value: 'added', label: 'As added' },
          { value: 'name', label: 'By name' },
        ],
        default: 'added',
      },
      { key: 'perSheet', label: 'Rows per sheet (0 = one sheet)', type: 'number', min: 0, max: 100, step: 1, default: 0, hint: 'Split very large sets into several pages.' },
      { key: 'bg', label: 'Background', type: 'color', default: '#ffffff' },
      { key: 'fg', label: 'Text color', type: 'color', default: '#222222' },
      { key: 'frame', label: 'Thin frame around thumbnails', type: 'checkbox', default: true },
    ],
    () => schedule(),
    { stack: true },
  );

  function sorted(): Item[] {
    const arr = [...items];
    if (opts.values.sort === 'name') arr.sort((a, b) => a.file.name.localeCompare(b.file.name, undefined, { numeric: true }));
    return arr;
  }

  function sheets(): HTMLCanvasElement[] {
    const v = opts.values;
    const list = sorted();
    const cols = Math.max(1, Math.min(v.cols, list.length || 1));
    const cell = v.cell;
    const gap = v.gap;
    const pad = Math.max(24, gap);
    const fs = Math.max(11, Math.round(cell * 0.05));
    const lines = v.caption === 'details' ? 2 : v.caption === 'none' ? 0 : 1;
    const capH = lines ? Math.round(lines * fs * 1.35 + 8) : 0;
    const title = String(v.title || '').trim();
    const headH = title ? Math.round(fs * 2.2 + (v.date ? fs * 1.6 : 0) + 16) : 0;
    const rowsTotal = Math.ceil(list.length / cols);
    const per = Number(v.perSheet) > 0 ? Math.round(Number(v.perSheet)) : rowsTotal;
    const out: HTMLCanvasElement[] = [];
    for (let start = 0, page = 0; start < list.length; start += per * cols, page++) {
      const chunk = list.slice(start, start + per * cols);
      const rows = Math.ceil(chunk.length / cols);
      const W = pad * 2 + cols * cell + (cols - 1) * gap;
      const H = pad * 2 + headH + rows * (cell + capH) + (rows - 1) * gap;
      if (W * H > 200e6) throw new Error('The sheet is too large. Use smaller thumbnails or set rows per sheet.');
      const c = createCanvas(W, H);
      const g = ctx2d(c);
      g.fillStyle = v.bg;
      g.fillRect(0, 0, W, H);
      g.fillStyle = v.fg;
      g.textBaseline = 'top';
      if (title) {
        g.font = `700 ${Math.round(fs * 1.8)}px 'Inter Variable', system-ui, sans-serif`;
        g.fillText(ellipsize(g, title + (out.length || list.length > per * cols ? `  (${page + 1})` : ''), W - pad * 2), pad, pad);
        if (v.date) {
          g.globalAlpha = 0.65;
          g.font = `500 ${fs}px 'Inter Variable', system-ui, sans-serif`;
          g.fillText(`${new Date().toLocaleDateString()} · ${list.length} images`, pad, pad + fs * 2.2);
          g.globalAlpha = 1;
        }
      }
      chunk.forEach((it, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = pad + col * (cell + gap);
        const y = pad + headH + row * (cell + capH + gap);
        const d = it.dec;
        const s = Math.min(cell / d.width, cell / d.height);
        const dw = d.width * s;
        const dh = d.height * s;
        const dx = x + (cell - dw) / 2;
        const dy = y + (cell - dh) / 2;
        g.imageSmoothingQuality = 'high';
        const thumb = s < 0.5 ? toCanvas(d.source, dw, dh) : d.source;
        g.drawImage(thumb, dx, dy, dw, dh);
        if (v.frame) {
          g.strokeStyle = 'rgba(0,0,0,.18)';
          g.lineWidth = 1;
          g.strokeRect(Math.round(dx) + 0.5, Math.round(dy) + 0.5, Math.round(dw) - 1, Math.round(dh) - 1);
        }
        if (lines) {
          g.fillStyle = v.fg;
          g.font = `600 ${fs}px 'Inter Variable', system-ui, sans-serif`;
          const n = start + i + 1;
          const first = v.caption === 'number' ? `#${n}` : `${n}. ${it.file.name}`;
          g.fillText(ellipsize(g, first, cell), x, y + cell + 6);
          if (lines > 1) {
            g.globalAlpha = 0.65;
            g.font = `500 ${fs}px 'Inter Variable', system-ui, sans-serif`;
            g.fillText(ellipsize(g, `${d.width} × ${d.height} · ${formatBytes(it.file.size)}`, cell), x, y + cell + 6 + fs * 1.35);
            g.globalAlpha = 1;
          }
        }
      });
      out.push(c);
    }
    return out;
  }

  const view = h('div', { class: 'ia-view' });
  const info = h('div', { class: 'tk-hint' });
  const list = h('div', { class: 'ia-mini' });
  const schedule = debounce(() => {
    if (!items.length) return;
    try {
      const s = sheets();
      const first = s[0];
      const k = Math.min(1, 1200 / Math.max(first.width, first.height));
      setChildren(view, toCanvas(first, first.width * k, first.height * k));
      info.textContent = `${items.length} images · ${s.length} sheet${s.length > 1 ? 's' : ''} · ${first.width} × ${first.height} px${s.length > 1 ? ' (first sheet shown)' : ''}`;
    } catch (e: any) {
      info.textContent = e?.message ?? String(e);
    }
  }, 150);

  const fmtSel = select(
    [
      { value: 'jpeg', label: 'JPG' },
      { value: 'png', label: 'PNG' },
      { value: 'webp', label: 'WebP' },
    ],
    { value: 'jpeg' },
  );
  const dl = button('Download', {
    variant: 'primary',
    icon: 'download',
    onClick: () =>
      busy(dl, async () => {
        try {
          const s = sheets();
          const encs: Awaited<ReturnType<typeof encodeCanvas>>[] = [];
          for (const c of s) encs.push(await encodeCanvas(c, fmtSel.value as OutFmt, 0.9, opts.values.bg));
          const ext = FMT[encs[0].fmt].ext;
          if (encs.length === 1) downloadBlob(encs[0].blob, `contact-sheet.${ext}`);
          else await downloadZip(encs.map((e, i) => ({ name: `contact-sheet-${i + 1}.${ext}`, data: e.blob })), 'contact-sheets.zip');
        } catch (e: any) {
          toast(e?.message ?? String(e), 'error');
        }
      }),
  });
  const add = async (files: File[]) => {
    for (const f of files) {
      try {
        items.push({ file: f, dec: await decodeImage(f) });
      } catch (e: any) {
        toast(`${f.name}: ${e?.message ?? e}`, 'error', 3500);
      }
    }
    refresh();
  };
  const drop = dropzone({
    accept: IMAGE_ACCEPT,
    multiple: true,
    ctx,
    label: 'Drop images (or a whole folder of photos) here',
    hint: 'Add as many as you like · Images never leave your device',
    onFiles: add,
  });
  allowFolders(drop, add);
  function refresh() {
    workspace.hidden = !items.length;
    drop.classList.toggle('compact', items.length > 0);
    list.textContent = `${items.length} image${items.length === 1 ? '' : 's'} added`;
    schedule();
  }
  const clear = button('Clear', {
    size: 'sm',
    variant: 'ghost',
    icon: 'trash',
    onClick: () => {
      items.forEach((i) => i.dec.release());
      items = [];
      refresh();
      setChildren(view);
    },
  });
  const side = h('div', { class: 'tk-col' }, panel('Layout', opts.el), panel('Export', h('div', { class: 'tk-col', style: 'gap:10px' }, fieldRow('Format', fmtSel), dl)));
  const main = panel({ title: 'Preview', actions: [list, clear] }, view, info);
  const workspace = h('div', { class: 'tk-side' }, side, main);
  workspace.hidden = true;
  root.append(stack(drop, workspace));
};

export default mount;
