import { h, stack, panel, button, busy, setChildren, createCanvas, downloadBlob, downloadZip, toast, baseName, statGrid, select, progressBar, fmt } from '../../lib/ui';
import type { ToolMount } from '../types';
import { singleImageShellRaw } from './_a-single';
import { decodeGif, rgbaToCanvas, type GifInfo } from './_a-gif';
import { encodeCanvas, toCanvas, ctx2d, FMT, type OutFmt } from './_a-img';
import { fieldRow, chips } from './_a-ui';

const mount: ToolMount = (root, ctx) => {
  let gif: GifInfo | null = null;
  let name = 'animation';
  let selected: boolean[] = [];
  let playing = true;
  let frameIdx = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const player = createCanvas(1, 1);
  player.style.maxWidth = '100%';
  player.style.imageRendering = 'auto';
  const playerBox = h('div', { class: 'ia-view', style: 'min-height:180px' }, player);
  const frameLabel = h('span', { class: 'ia-mini' });
  const stats = statGrid();
  const gallery = h('div', { class: 'ia-gallery' });
  const prog = progressBar();
  prog.hidden = true;
  const kind = chips(
    [
      { value: 'full', label: 'Full frames' },
      { value: 'raw', label: 'Raw frame patches' },
    ],
    { value: 'full' },
  );
  const fmtSel = select(
    [
      { value: 'png', label: 'PNG' },
      { value: 'webp', label: 'WebP' },
      { value: 'jpeg', label: 'JPG' },
    ],
    { value: 'png' },
  );
  const colsSel = select(['auto', '2', '4', '6', '8', '10', '12', '16'].map((v) => ({ value: v, label: v === 'auto' ? 'Automatic' : `${v} columns` })), { value: 'auto' });
  const delay = (d: number) => (d < 20 ? 100 : d);

  function frameCanvas(i: number): HTMLCanvasElement {
    const f = gif!.frames[i];
    return kind.value === 'raw' ? rgbaToCanvas(f.patch, f.w, f.h) : rgbaToCanvas(f.data, gif!.width, gif!.height);
  }
  function drawFrame(i: number) {
    if (!gif) return;
    const f = gif.frames[i];
    const g = ctx2d(player);
    const img = g.createImageData(gif.width, gif.height);
    img.data.set(f.data);
    g.putImageData(img, 0, 0);
    frameLabel.textContent = `Frame ${i + 1} / ${gif.frames.length} · ${delay(f.delay)} ms`;
  }
  function tick() {
    if (!gif || !playing) return;
    drawFrame(frameIdx);
    const d = delay(gif.frames[frameIdx].delay);
    frameIdx = (frameIdx + 1) % gif.frames.length;
    timer = setTimeout(tick, d);
  }
  function stop() {
    if (timer) clearTimeout(timer);
    timer = null;
  }
  ctx.signal.addEventListener('abort', stop);
  const playBtn = button('Pause', {
    size: 'sm',
    icon: 'pause',
    onClick: () => {
      playing = !playing;
      setChildren(playBtn, playing ? 'Pause' : 'Play');
      if (playing) tick();
      else stop();
    },
  });
  const step = (d: number) => () => {
    if (!gif) return;
    playing = false;
    stop();
    setChildren(playBtn, 'Play');
    frameIdx = (frameIdx + d + gif.frames.length) % gif.frames.length;
    drawFrame(frameIdx);
  };

  function renderGallery() {
    if (!gif) return;
    const show = gif.frames.slice(0, 400);
    setChildren(
      gallery,
      show.map((f, i) => {
        const s = Math.min(1, 140 / Math.max(gif!.width, gif!.height));
        const c = toCanvas(rgbaToCanvas(f.data, gif!.width, gif!.height), gif!.width * s, gif!.height * s);
        const cb = h('input', { type: 'checkbox', checked: selected[i], title: 'Include this frame' });
        cb.addEventListener('change', () => {
          selected[i] = cb.checked;
          tile.setAttribute('aria-selected', String(cb.checked));
          updateCount();
        });
        const tile = h(
          'div',
          { class: 'ia-tile', 'aria-selected': String(selected[i]) },
          cb,
          h('div', { class: 'ia-tile-img', style: 'cursor:pointer', title: 'Show in player', onClick: () => { step(0); frameIdx = i; drawFrame(i); } }, c),
          h('div', { class: 'ia-tile-cap' }, h('b', null, `#${i + 1}`), h('span', null, `${delay(f.delay)} ms`)),
        );
        return tile;
      }),
      gif.frames.length > 400 ? h('div', { class: 'tk-hint' }, `Showing the first 400 of ${gif.frames.length} frames. All selected frames are exported.`) : null,
    );
    updateCount();
  }
  const count = h('span', { class: 'ia-mini' });
  function updateCount() {
    count.textContent = `${selected.filter(Boolean).length} of ${selected.length} selected`;
  }
  function setAll(v: boolean | ((i: number) => boolean)) {
    selected = selected.map((_, i) => (typeof v === 'function' ? v(i) : v));
    renderGallery();
  }

  async function exportZip() {
    if (!gif) return;
    const idx = selected.map((s, i) => (s ? i : -1)).filter((i) => i >= 0);
    if (!idx.length) return toast('Select at least one frame', 'error');
    prog.hidden = false;
    const files: { name: string; data: Blob }[] = [];
    const pad = String(gif.frames.length).length;
    for (let k = 0; k < idx.length; k++) {
      prog.set(k / idx.length);
      const i = idx[k];
      const enc = await encodeCanvas(frameCanvas(i), fmtSel.value as OutFmt, 0.95);
      files.push({ name: `${name}-frame-${String(i + 1).padStart(pad, '0')}.${FMT[enc.fmt].ext}`, data: enc.blob });
      if (k % 10 === 0) await new Promise((r) => setTimeout(r, 0));
    }
    prog.hidden = true;
    if (files.length === 1) downloadBlob(files[0].data, files[0].name);
    else await downloadZip(files, `${name}-frames.zip`);
  }
  async function exportSheet() {
    if (!gif) return;
    const idx = selected.map((s, i) => (s ? i : -1)).filter((i) => i >= 0);
    if (!idx.length) return toast('Select at least one frame', 'error');
    const n = idx.length;
    const cols = colsSel.value === 'auto' ? Math.ceil(Math.sqrt(n)) : Math.min(n, Number(colsSel.value));
    const rows = Math.ceil(n / cols);
    const W = gif.width * cols;
    const H = gif.height * rows;
    if (W > 16384 || H > 16384 || W * H > 200e6) return toast('The sprite sheet would be too large. Select fewer frames.', 'error', 4000);
    const c = createCanvas(W, H);
    const g = ctx2d(c);
    idx.forEach((i, k) => g.drawImage(rgbaToCanvas(gif!.frames[i].data, gif!.width, gif!.height), (k % cols) * gif!.width, Math.floor(k / cols) * gif!.height));
    const enc = await encodeCanvas(c, fmtSel.value === 'jpeg' ? 'jpeg' : (fmtSel.value as OutFmt), 0.95);
    downloadBlob(enc.blob, `${name}-sprite-${cols}x${rows}.${FMT[enc.fmt].ext}`);
    toast(`Sprite sheet: ${n} frames, ${cols} × ${rows} grid, each ${gif.width} × ${gif.height} px`);
  }
  const zipBtn = button('Download selected frames', { variant: 'primary', icon: 'file-archive', onClick: () => busy(zipBtn, exportZip) });
  const sheetBtn = button('Download sprite sheet', { icon: 'grid-3x3', onClick: () => busy(sheetBtn, exportSheet) });

  const side = h(
    'div',
    { class: 'tk-col' },
    panel('Animation', playerBox, h('div', { class: 'tk-row', style: 'margin-top:8px' }, button('', { size: 'sm', icon: 'chevron-left', title: 'Previous frame', onClick: step(-1) }), playBtn, button('', { size: 'sm', icon: 'chevron-right', title: 'Next frame', onClick: step(1) }), frameLabel)),
    panel('Export', h('div', { class: 'tk-col', style: 'gap:10px' }, fieldRow('Frames', kind), h('div', { class: 'tk-hint' }, 'Full frames look exactly like the animation. Raw patches are the pieces stored in the file.'), fieldRow('Format', fmtSel), fieldRow('Sprite sheet layout', colsSel), zipBtn, sheetBtn, prog)),
  );
  const main = h(
    'div',
    { class: 'tk-col' },
    stats,
    panel(
      {
        title: 'Frames',
        actions: [
          count,
          button('All', { size: 'sm', variant: 'ghost', onClick: () => setAll(true) }),
          button('None', { size: 'sm', variant: 'ghost', onClick: () => setAll(false) }),
          button('Every 2nd', { size: 'sm', variant: 'ghost', onClick: () => setAll((i) => i % 2 === 0) }),
        ],
      },
      gallery,
    ),
  );
  const shell = singleImageShellRaw(ctx, {
    accept: '.gif,image/gif',
    label: 'Drop an animated GIF here or click to choose',
    hint: 'Frames are decoded on your device · Nothing is uploaded',
    workspace: [h('div', { class: 'tk-side' }, side, main)],
    onFile: async (f) => {
      stop();
      const buf = await f.arrayBuffer();
      await new Promise((r) => setTimeout(r, 0));
      gif = decodeGif(buf);
      name = baseName(f.name);
      selected = gif.frames.map(() => true);
      player.width = gif.width;
      player.height = gif.height;
      const total = gif.frames.reduce((n, fr) => n + delay(fr.delay), 0);
      stats.update([
        { label: 'Frames', value: gif.frames.length },
        { label: 'Size', value: `${gif.width} × ${gif.height}` },
        { label: 'Duration', value: `${fmt(total / 1000, 2)} s`, hint: `≈ ${fmt((gif.frames.length / total) * 1000, 1)} fps` },
        { label: 'Loop', value: gif.loop === null ? 'Plays once' : gif.loop === 0 ? 'Forever' : `${gif.loop}×` },
      ]);
      frameIdx = 0;
      playing = gif.frames.length > 1;
      setChildren(playBtn, playing ? 'Pause' : 'Play');
      drawFrame(0);
      if (playing) tick();
      renderGallery();
    },
  });
  root.append(stack(shell.drop, shell.workspace));
};

export default mount;
