/**
 * Video to GIF: range on a thumbnail timeline, size/fps/speed/colors, optional caption,
 * reverse/boomerang, frame-accurate extraction by seeking, gifenc encoding.
 */
import type { ToolMount } from '../types';
import { h, stack, panel, row, button, notice, dropzone, setChildren, formatBytes, baseName, progressBar, persisted, icon } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import { VIDEO_ACCEPT, fmtTime } from './_audio';
import { disposeVideo, loadVideo, seekTo } from './_video';
import { RangeTimeline, resultCard } from './_video-ui';
import { ensureStyle } from './_style';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const mount: ToolMount = (root, ctx) => {
  ensureStyle();
  let file: File | null = null;
  let meta: HTMLVideoElement | null = null;
  let url = '';
  ctx.signal.addEventListener('abort', () => {
    if (url) URL.revokeObjectURL(url);
    disposeVideo(meta);
  });
  const store = persisted<Record<string, any>>('media-gif', {});
  const opts = renderOptions(
    [
      { key: 'width', label: 'Width', type: 'select', default: '480', options: ['240', '320', '400', '480', '540', '640', '800', '1000'].map((v) => ({ value: v, label: `${v} px` })) },
      { key: 'fps', label: 'Frames per second', type: 'range', min: 2, max: 30, step: 1, default: 12, unit: ' fps' },
      { key: 'speed', label: 'Speed', type: 'range', min: 0.25, max: 4, step: 0.25, default: 1, format: (v) => `${v}×` },
      { key: 'colors', label: 'Colors', type: 'select', default: '256', options: [{ value: '256', label: '256 (best)' }, { value: '128', label: '128' }, { value: '64', label: '64 (smaller)' }, { value: '32', label: '32 (smallest)' }] },
      { key: 'dither', label: 'Dithering (smoother gradients, larger file)', type: 'checkbox', default: false },
      { key: 'loop', label: 'Playback', type: 'select', default: 'forever', options: [{ value: 'forever', label: 'Loop forever' }, { value: 'once', label: 'Play once' }, { value: 'boomerang', label: 'Boomerang (forward + back)' }, { value: 'reverse', label: 'Reverse, loop' }] },
      { key: 'caption', label: 'Caption (optional)', type: 'text', default: '', placeholder: 'Text on the GIF' },
      { key: 'capPos', label: 'Caption position', type: 'segmented', default: 'bottom', options: [{ value: 'top', label: 'Top' }, { value: 'bottom', label: 'Bottom' }], showIf: (v) => !!v.caption },
    ],
    (v) => {
      store.set({ ...v, caption: '' });
      estimate();
    },
    { stack: true, initial: store.get() },
  );
  const video = h('video', { playsInline: true, muted: true, preload: 'auto', controls: true, style: 'max-width:100%;max-height:50vh;display:block' }) as HTMLVideoElement;
  video.muted = true;
  const est = h('div', { class: 'tk-hint' });
  const lenEl = h('div', { class: 'mx-time' });
  let raf = 0;
  const tl = new RangeTimeline({
    height: 64,
    minLen: 0.2,
    onSeek: (t) => {
      video.currentTime = t;
      tl.setPlayhead(t);
    },
    onChange: () => estimate(),
  });
  const tick = () => {
    if (!video.paused && video.currentTime >= tl.end) video.currentTime = tl.start;
    tl.setPlayhead(video.currentTime);
    raf = requestAnimationFrame(tick);
  };
  video.addEventListener('play', () => {
    if (video.currentTime < tl.start || video.currentTime >= tl.end) video.currentTime = tl.start;
    cancelAnimationFrame(raf);
    tick();
  });
  video.addEventListener('pause', () => cancelAnimationFrame(raf));
  ctx.signal.addEventListener('abort', () => cancelAnimationFrame(raf));
  function frameCount() {
    const v = opts.values;
    return Math.max(1, Math.round(((tl.end - tl.start) / v.speed) * v.fps));
  }
  function outSize() {
    if (!meta) return { w: 0, h: 0 };
    const w = Math.min(Number(opts.values.width), meta.videoWidth);
    return { w: Math.round(w), h: Math.round((w * meta.videoHeight) / meta.videoWidth) };
  }
  function estimate() {
    if (!meta) return;
    const n = frameCount() * (opts.values.loop === 'boomerang' ? 2 : 1);
    const { w, h: hh } = outSize();
    const bytes = n * w * hh * (Number(opts.values.colors) >= 128 ? 0.55 : 0.4) * (opts.values.dither ? 1.25 : 1);
    lenEl.textContent = `${fmtTime(tl.start)} – ${fmtTime(tl.end)} (${(tl.end - tl.start).toFixed(1)} s)`;
    est.textContent = `${n} frames · ${w}×${hh} px · about ${formatBytes(bytes)} (estimate)${n > 400 ? ' — that is a lot of frames; consider a shorter range or lower fps' : ''}`;
  }

  const prog = progressBar();
  const progLabel = h('div', { class: 'tk-hint' });
  let abort: AbortController | null = null;
  const cancelBtn = button('Cancel', { size: 'sm', variant: 'ghost', icon: 'x', onClick: () => abort?.abort() });
  const progWrap = h('div', { class: 'tk-col', style: 'gap:6px', hidden: true }, h('div', { class: 'tk-row between' }, progLabel, cancelBtn), prog);
  const resultHost = h('div');
  const errHost = h('div');
  const makeBtn = button('Create GIF', { variant: 'primary', size: 'lg', icon: 'image', onClick: () => void make() });

  async function make() {
    if (!file || !meta) return;
    setChildren(errHost);
    setChildren(resultHost);
    video.pause();
    const v = { ...opts.values };
    const n = frameCount();
    if (n > 1500) return void setChildren(errHost, notice(`That would be ${n} frames. Please choose a shorter range or fewer frames per second (max 1500).`, 'error'));
    abort = new AbortController();
    const signal = abort.signal;
    makeBtn.disabled = true;
    progWrap.hidden = false;
    prog.set(0);
    let src: HTMLVideoElement | null = null;
    try {
      const { GIFEncoder, quantize, applyPalette } = await import('gifenc');
      src = await loadVideo(file);
      const { w, h: hh } = outSize();
      const c = h('canvas', { width: w, height: hh });
      const g = c.getContext('2d', { willReadFrequently: true })!;
      const frames: { index: Uint8Array; palette: number[][] }[] = [];
      const colors = Number(v.colors);
      const delay = Math.max(20, Math.round(1000 / v.fps / 10) * 10);
      const step = (1 / v.fps) * v.speed;
      for (let i = 0; i < n; i++) {
        if (signal.aborted || ctx.signal.aborted) throw new DOMException('Cancelled', 'AbortError');
        const t = Math.min(tl.end - 0.001, tl.start + i * step);
        await seekTo(src, t, 4000);
        g.drawImage(src, 0, 0, w, hh);
        if (v.caption) drawCaption(g, String(v.caption), w, hh, v.capPos);
        const img = g.getImageData(0, 0, w, hh);
        const data = img.data;
        if (v.dither) {
          const amp = 256 / Math.cbrt(colors) / 2;
          for (let y = 0; y < hh; y++)
            for (let x = 0; x < w; x++) {
              const k = (y * w + x) * 4;
              const d = (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * amp;
              data[k] = Math.max(0, Math.min(255, data[k] + d));
              data[k + 1] = Math.max(0, Math.min(255, data[k + 1] + d));
              data[k + 2] = Math.max(0, Math.min(255, data[k + 2] + d));
            }
        }
        const palette = quantize(data, colors, { format: 'rgb565' });
        const index = applyPalette(data, palette, 'rgb565');
        frames.push({ index, palette });
        prog.set((i + 1) / n * 0.9);
        progLabel.textContent = `Capturing frame ${i + 1} of ${n}…`;
      }
      let order = frames.map((_, i) => i);
      if (v.loop === 'reverse') order.reverse();
      if (v.loop === 'boomerang') order = [...order, ...order.slice(1, -1).reverse()];
      progLabel.textContent = 'Encoding GIF…';
      await new Promise((r) => setTimeout(r, 0));
      const gif = GIFEncoder();
      order.forEach((idx, k) => {
        const fr = frames[idx];
        gif.writeFrame(fr.index, w, hh, { palette: fr.palette, delay, repeat: k === 0 ? (v.loop === 'once' ? -1 : 0) : undefined });
      });
      gif.finish();
      const blob = new Blob([gif.bytes()], { type: 'image/gif' });
      prog.set(1);
      setChildren(
        resultHost,
        resultCard(blob, `${baseName(file.name)}.gif`, 0, ctx.signal, 'image'),
        h('div', { class: 'tk-hint', style: 'margin-top:8px' }, `${order.length} frames · ${w}×${hh} · ${(order.length * delay) / 1000} s per loop`),
      );
      resultHost.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (e: any) {
      if (e?.name !== 'AbortError') setChildren(errHost, notice(e?.message ?? String(e), 'error'));
    } finally {
      disposeVideo(src);
      makeBtn.disabled = false;
      progWrap.hidden = true;
      abort = null;
    }
  }
  function drawCaption(g: CanvasRenderingContext2D, text: string, w: number, hh: number, pos: string) {
    const size = Math.max(14, Math.round(w / 12));
    g.font = `900 ${size}px Impact, 'Arial Black', 'Helvetica Neue', sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = pos === 'top' ? 'top' : 'bottom';
    g.lineJoin = 'round';
    g.lineWidth = Math.max(2, size / 7);
    g.strokeStyle = '#000';
    g.fillStyle = '#fff';
    const y = pos === 'top' ? size * 0.3 : hh - size * 0.3;
    const t = text.toUpperCase();
    g.strokeText(t, w / 2, y, w * 0.94);
    g.fillText(t, w / 2, y, w * 0.94);
  }

  const titleEl = h('span', null, 'Video');
  const infoEl = h('div', { class: 'mx-sub', style: 'margin:-6px 0 10px' });
  const workspace = h(
    'div',
    { class: 'tk-side', hidden: true },
    h('div', { class: 'tk-col' }, panel('GIF settings', opts.el), panel(null, h('div', { class: 'tk-col' }, est, row(makeBtn), progWrap, errHost))),
    h(
      'div',
      { class: 'tk-col' },
      panel(
        null,
        h('div', { class: 'tk-panel-title' }, titleEl),
        infoEl,
        h('div', { class: 'mx-stage' }, video),
        h('div', { style: 'margin-top:12px' }, tl.el),
        h('div', { class: 'tk-row between', style: 'margin-top:10px' }, lenEl, h('span', { class: 'tk-hint' }, 'Drag the handles to choose the part to turn into a GIF. The preview loops your selection.')),
      ),
      resultHost,
    ),
  );
  const status = h('div');
  const drop = dropzone({ accept: VIDEO_ACCEPT, ctx, label: 'Drop a video here or click to choose', hint: 'MP4, WebM, MOV… · Converted on your device, no watermark', onFiles: (f) => void load(f[0]) });
  async function load(f: File) {
    setChildren(status, notice('Opening video…', 'info'));
    setChildren(resultHost);
    try {
      const m = await loadVideo(f);
      disposeVideo(meta);
      meta = m;
      file = f;
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(f);
      video.src = url;
      titleEl.textContent = f.name;
      infoEl.textContent = `${m.videoWidth}×${m.videoHeight} · ${fmtTime(m.duration)} · ${formatBytes(f.size)}`;
      tl.setDuration(m.duration);
      tl.setRange(0, Math.min(m.duration, 5));
      tl.setPlayhead(0);
      workspace.hidden = false;
      drop.classList.add('compact');
      setChildren(status);
      estimate();
      void tl.thumbnails(f, ctx.signal);
    } catch (e: any) {
      setChildren(status, notice(e?.message ?? String(e), 'error'));
    }
  }
  root.append(stack(drop, status, workspace));
  void icon;
};
export default mount;
