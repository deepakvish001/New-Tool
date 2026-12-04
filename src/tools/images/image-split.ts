import { h, stack, panel, button, busy, downloadBlob, downloadZip, toast, setChildren, createCanvas, debounce, baseName, select } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import type { ToolMount } from '../types';
import { singleImageShell } from './_a-single';
import { decodedToCanvas } from './_a-decode';
import { ctx2d, encodeCanvas, cropCanvas, fmtOfFile, FMT, type OutFmt } from './_a-img';
import { fieldRow } from './_a-ui';

interface Tile {
  r: number;
  c: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

const mount: ToolMount = (root, ctx) => {
  let full: HTMLCanvasElement | null = null;
  let file: File | null = null;
  let tiles: Tile[] = [];
  const opts = renderOptions(
    [
      {
        key: 'mode',
        label: 'Split by',
        type: 'segmented',
        options: [
          { value: 'grid', label: 'Rows × columns' },
          { value: 'size', label: 'Tile size (px)' },
        ],
        default: 'grid',
      },
      { key: 'rows', label: 'Rows', type: 'range', min: 1, max: 20, default: 3, showIf: (v) => v.mode === 'grid' },
      { key: 'cols', label: 'Columns', type: 'range', min: 1, max: 20, default: 3, showIf: (v) => v.mode === 'grid' },
      { key: 'tw', label: 'Tile width (px)', type: 'number', min: 1, step: 1, default: 512, showIf: (v) => v.mode === 'size' },
      { key: 'th', label: 'Tile height (px)', type: 'number', min: 1, step: 1, default: 512, showIf: (v) => v.mode === 'size' },
      { key: 'square', label: 'Crop to a square first (for Instagram grids)', type: 'checkbox', default: false, showIf: (v) => v.mode === 'grid' },
    ],
    () => schedule(),
    { stack: true },
  );
  const fmtSel = select(
    [
      { value: 'same', label: 'Same as input' },
      { value: 'png', label: 'PNG' },
      { value: 'jpeg', label: 'JPG' },
      { value: 'webp', label: 'WebP' },
    ],
    { value: 'same' },
  );
  const view = createCanvas(1, 1);
  view.style.maxWidth = '100%';
  const gallery = h('div', { class: 'ia-gallery' });
  const info = h('div', { class: 'tk-hint' });

  function source(): HTMLCanvasElement {
    if (!full) throw new Error('No image');
    if (opts.values.mode === 'grid' && opts.values.square) {
      const s = Math.min(full.width, full.height);
      return cropCanvas(full, (full.width - s) / 2, (full.height - s) / 2, s, s);
    }
    return full;
  }
  function compute(src: HTMLCanvasElement): Tile[] {
    const v = opts.values;
    const out: Tile[] = [];
    if (v.mode === 'grid') {
      const R = Math.max(1, v.rows);
      const C = Math.max(1, v.cols);
      for (let r = 0; r < R; r++)
        for (let c = 0; c < C; c++) {
          const x0 = Math.round((c * src.width) / C);
          const x1 = Math.round(((c + 1) * src.width) / C);
          const y0 = Math.round((r * src.height) / R);
          const y1 = Math.round(((r + 1) * src.height) / R);
          out.push({ r, c, x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
        }
    } else {
      const tw = Math.max(1, Math.round(Number(v.tw) || 512));
      const th = Math.max(1, Math.round(Number(v.th) || 512));
      const C = Math.ceil(src.width / tw);
      const R = Math.ceil(src.height / th);
      if (R * C > 2500) throw new Error('That would create more than 2500 tiles. Use a larger tile size.');
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) out.push({ r, c, x: c * tw, y: r * th, w: Math.min(tw, src.width - c * tw), h: Math.min(th, src.height - r * th) });
    }
    return out;
  }
  const schedule = debounce(() => {
    if (!full) return;
    try {
      const src = source();
      tiles = compute(src);
      const s = Math.min(1, 1100 / Math.max(src.width, src.height));
      view.width = Math.round(src.width * s);
      view.height = Math.round(src.height * s);
      const g = ctx2d(view);
      g.drawImage(src, 0, 0, view.width, view.height);
      g.lineWidth = 2;
      g.setLineDash([6, 4]);
      for (const t of tiles) {
        g.strokeStyle = 'rgba(0,0,0,.6)';
        g.strokeRect(t.x * s + 1, t.y * s + 1, t.w * s, t.h * s);
        g.strokeStyle = 'rgba(255,255,255,.9)';
        g.strokeRect(t.x * s, t.y * s, t.w * s, t.h * s);
      }
      const R = Math.max(...tiles.map((t) => t.r)) + 1;
      const C = Math.max(...tiles.map((t) => t.c)) + 1;
      info.textContent = `${tiles.length} tiles (${R} × ${C}) · tile ${tiles[0].w} × ${tiles[0].h} px`;
      gallery.style.gridTemplateColumns = `repeat(${Math.min(C, 6)}, minmax(0, 1fr))`;
      setChildren(
        gallery,
        tiles.slice(0, 120).map((t) => {
          const ts = Math.min(1, 200 / Math.max(t.w, t.h));
          const c = createCanvas(Math.max(1, t.w * ts), Math.max(1, t.h * ts));
          ctx2d(c).drawImage(src, t.x, t.y, t.w, t.h, 0, 0, c.width, c.height);
          return h(
            'div',
            { class: 'ia-tile', style: 'cursor:pointer', title: 'Click to download this tile', onClick: () => saveTile(t) },
            h('div', { class: 'ia-tile-img' }, c),
            h('div', { class: 'ia-tile-cap' }, h('span', null, `Row ${t.r + 1}, col ${t.c + 1}`)),
          );
        }),
        tiles.length > 120 ? h('div', { class: 'tk-hint' }, `…and ${tiles.length - 120} more (all are included in the ZIP)`) : null,
      );
    } catch (e: any) {
      info.textContent = e?.message ?? String(e);
    }
  }, 80);

  const outFmt = (): OutFmt => {
    if (fmtSel.value !== 'same') return fmtSel.value as OutFmt;
    const f = file ? fmtOfFile(file) : null;
    return f === 'jpeg' || f === 'webp' ? f : 'png';
  };
  const tileName = (t: Tile, ext: string) => `${baseName(file?.name ?? 'image')}_r${t.r + 1}_c${t.c + 1}.${ext}`;
  async function saveTile(t: Tile) {
    const enc = await encodeCanvas(cropCanvas(source(), t.x, t.y, t.w, t.h), outFmt(), 0.92);
    downloadBlob(enc.blob, tileName(t, FMT[enc.fmt].ext));
  }
  const zip = button('Download all tiles (ZIP)', {
    variant: 'primary',
    icon: 'file-archive',
    onClick: () =>
      busy(zip, async () => {
        try {
          const src = source();
          const files: { name: string; data: Blob }[] = [];
          for (const t of tiles) {
            const enc = await encodeCanvas(cropCanvas(src, t.x, t.y, t.w, t.h), outFmt(), 0.92);
            files.push({ name: tileName(t, FMT[enc.fmt].ext), data: enc.blob });
          }
          await downloadZip(files, `${baseName(file?.name ?? 'image')}-tiles.zip`);
        } catch (e: any) {
          toast(e?.message ?? String(e), 'error');
        }
      }),
  });
  const side = h('div', { class: 'tk-col' }, panel('Grid', opts.el), panel('Export', h('div', { class: 'tk-col', style: 'gap:10px' }, fieldRow('Format', fmtSel), zip), h('div', { class: 'tk-hint' }, 'Tiles are named by row and column. Click a tile below to save just that one.')));
  const main = h('div', { class: 'tk-col' }, panel('Preview', h('div', { class: 'ia-view' }, view), info), panel('Tiles', gallery));
  const shell = singleImageShell(ctx, {
    workspace: [h('div', { class: 'tk-side' }, side, main)],
    onLoad: (dec, f) => {
      file = f;
      full = decodedToCanvas(dec);
      schedule();
    },
  });
  root.append(stack(shell.drop, shell.workspace));
};

export default mount;
