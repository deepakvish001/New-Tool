/**
 * GIF Maker: turn images into an animated GIF (order, per-frame delay, loop, size,
 * crossfade, boomerang, colours, dithering). Encoded locally with gifenc.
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
  progressBar,
  numberInput,
  notice,
  icon,
  debounce,
} from '../../lib/ui';
import { GIFEncoder, quantize, applyPalette as gifApplyPalette } from 'gifenc';
import { applyPalette, type RGB } from './_fx-core';
import { ensureFxStyles } from './_fx-ui';

interface Frame {
  id: number;
  file: File;
  img: HTMLImageElement;
  url: string;
  delay: number | null; // null = use default
}
let fid = 1;

const mount: ToolMount = (root, ctx) => {
  let frames: Frame[] = [];
  let resultUrl: string | null = null;
  let resultBlob: Blob | null = null;

  const opts = renderOptions(
    [
      { key: 'delay', label: 'Frame delay', type: 'range', min: 20, max: 3000, step: 10, default: 500, unit: ' ms', hint: 'Used for every frame without its own delay.' },
      { key: 'width', label: 'Width (px)', type: 'number', default: 480, min: 16, max: 2000, step: 1 },
      { key: 'ratio', label: 'Height', type: 'select', default: 'first', options: [
        { value: 'first', label: 'Match first image' },
        { value: '1:1', label: 'Square 1:1' },
        { value: '4:3', label: '4:3' },
        { value: '16:9', label: '16:9' },
        { value: '9:16', label: '9:16 (vertical)' },
        { value: '4:5', label: '4:5' },
      ] },
      { key: 'fit', label: 'Fit images', type: 'segmented', default: 'contain', options: [{ value: 'contain', label: 'Fit' }, { value: 'cover', label: 'Fill' }, { value: 'stretch', label: 'Stretch' }] },
      { key: 'bg', label: 'Background', type: 'color', default: '#ffffff', showIf: (v) => v.fit === 'contain' && !v.transparent },
      { key: 'transparent', label: 'Keep transparency', type: 'checkbox', default: false, hint: 'GIF transparency is on/off per pixel, so soft edges may look jagged.' },
      { key: 'loop', label: 'Loop', type: 'select', default: 'forever', options: [
        { value: 'forever', label: 'Forever' },
        { value: 'once', label: 'Play once' },
        { value: '2', label: 'Play 2 times' },
        { value: '3', label: 'Play 3 times' },
        { value: '5', label: 'Play 5 times' },
      ] },
      { key: 'transition', label: 'Transition', type: 'select', default: 'none', options: [
        { value: 'none', label: 'None (cut)' },
        { value: 'fade', label: 'Crossfade' },
      ] },
      { key: 'fadeMs', label: 'Crossfade length', type: 'range', min: 100, max: 2000, step: 50, default: 400, unit: ' ms', showIf: (v) => v.transition === 'fade' },
      { key: 'order', label: 'Playback', type: 'select', default: 'normal', options: [
        { value: 'normal', label: 'Normal' },
        { value: 'reverse', label: 'Reverse' },
        { value: 'boomerang', label: 'Boomerang (forward then back)' },
      ] },
      { key: 'colors', label: 'Colours per frame', type: 'select', default: '256', options: ['256', '128', '64', '32', '16'] },
      { key: 'dither', label: 'Dithering (smoother gradients, bigger file)', type: 'checkbox', default: false },
    ],
    () => {
      invalidate();
      schedulePreview();
    },
    { stack: true },
  );

  const strip = h('div', { style: 'display:flex;gap:10px;overflow-x:auto;padding:4px 2px 10px' });
  const prevCanvas = createCanvas(10, 10);
  prevCanvas.style.cssText = 'max-width:100%;max-height:60vh;height:auto;display:block;box-shadow:0 2px 12px rgba(0,0,0,.12)';
  const prevBox = h('div', { class: 'tk-preview', style: 'min-height:240px' }, prevCanvas);
  const prevInfo = h('div', { class: 'tk-hint' });
  const playBtn = button('Pause', { size: 'sm', icon: 'pause', onClick: () => togglePlay() });
  const resultBox = h('div', { class: 'tk-col' });
  const prog = progressBar();
  prog.hidden = true;
  const makeBtn = button('Create GIF', { variant: 'primary', icon: 'play', size: 'lg', onClick: () => busy(makeBtn, encode, 'Encoding…') });

  const drop = dropzone({
    accept: 'image/*',
    multiple: true,
    ctx,
    label: 'Drop images here (in order) or click to choose',
    hint: 'PNG, JPEG, WebP, GIF (first frame) · add more any time · stays on your device',
    onFiles: (f) => addFiles(f),
  });
  async function addFiles(files: File[]) {
    const sorted = [...files].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    for (const f of sorted) {
      try {
        const img = await loadImage(f);
        frames.push({ id: fid++, file: f, img, url: img.src, delay: null });
      } catch (e: any) {
        toast(`${f.name}: ${e.message}`, 'error', 4000);
      }
    }
    if (frames.length && Number.isFinite(opts.values.width) && frames.length === sorted.length) {
      const w0 = frames[0].img.naturalWidth;
      if (w0 && w0 < 480) opts.set('width', w0);
    }
    update();
  }
  function update() {
    work.hidden = frames.length === 0;
    drop.classList.toggle('compact', frames.length > 0);
    renderStrip();
    invalidate();
    schedulePreview();
  }
  function invalidate() {
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    resultUrl = null;
    resultBlob = null;
    setChildren(resultBox, h('div', { class: 'tk-hint' }, frames.length < 2 ? 'Add at least two images to animate them.' : 'Press "Create GIF" to encode your animation.'));
  }

  let dragIdx = -1;
  function renderStrip() {
    setChildren(
      strip,
      frames.map((f, i) => {
        const delayIn = numberInput({
          value: f.delay ?? '',
          min: 20,
          max: 10000,
          step: 10,
          placeholder: String(opts.values.delay),
          onInput: (v) => {
            const n = Number(v);
            f.delay = v === '' || !Number.isFinite(n) ? null : Math.max(20, n);
            invalidate();
            schedulePreview();
          },
        });
        delayIn.style.cssText += ';padding:4px 6px;font-size:.78rem;height:auto';
        delayIn.title = 'Delay for this frame in ms (empty = default)';
        const card = h(
          'div',
          {
            draggable: 'true',
            style: 'flex:0 0 120px;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface);padding:6px;display:flex;flex-direction:column;gap:6px;cursor:grab',
          },
          h(
            'div',
            { style: 'position:relative;aspect-ratio:1;background:var(--checker);border-radius:8px;overflow:hidden;display:grid;place-items:center' },
            h('img', { src: f.url, alt: '', style: 'width:100%;height:100%;object-fit:contain', draggable: 'false' }),
            h('span', { style: 'position:absolute;top:4px;left:4px;background:rgba(0,0,0,.6);color:#fff;font:600 11px system-ui;padding:2px 6px;border-radius:999px' }, String(i + 1)),
          ),
          h('div', { style: 'display:flex;align-items:center;gap:4px' }, delayIn, h('span', { class: 'tk-hint' }, 'ms')),
          h(
            'div',
            { style: 'display:flex;justify-content:space-between' },
            button('', { size: 'sm', variant: 'ghost', icon: 'chevron-left', title: 'Move left', disabled: i === 0, onClick: () => move(i, i - 1) }),
            button('', { size: 'sm', variant: 'ghost', icon: 'copy', title: 'Duplicate frame', onClick: () => dup(i) }),
            button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Remove frame', onClick: () => remove(i) }),
            button('', { size: 'sm', variant: 'ghost', icon: 'chevron-right', title: 'Move right', disabled: i === frames.length - 1, onClick: () => move(i, i + 1) }),
          ),
        );
        card.addEventListener('dragstart', (e) => {
          dragIdx = i;
          e.dataTransfer?.setData('text/plain', String(i));
          card.style.opacity = '0.5';
        });
        card.addEventListener('dragend', () => (card.style.opacity = '1'));
        card.addEventListener('dragover', (e) => e.preventDefault());
        card.addEventListener('drop', (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (dragIdx >= 0 && dragIdx !== i) move(dragIdx, i);
          dragIdx = -1;
        });
        return card;
      }),
    );
  }
  function move(a: number, b: number) {
    const [f] = frames.splice(a, 1);
    frames.splice(b, 0, f);
    update();
  }
  function dup(i: number) {
    const f = frames[i];
    frames.splice(i + 1, 0, { ...f, id: fid++ });
    update();
  }
  function remove(i: number) {
    const [f] = frames.splice(i, 1);
    if (!frames.some((x) => x.url === f.url)) URL.revokeObjectURL(f.url);
    update();
  }

  // ---------- frame rendering
  function outSize(): { w: number; h: number } {
    const v = opts.values;
    const w = Math.max(16, Math.min(2000, Math.round(Number.isFinite(v.width) ? v.width : 480)));
    let ratio = 1;
    if (v.ratio === 'first' && frames[0]) ratio = frames[0].img.naturalHeight / Math.max(1, frames[0].img.naturalWidth);
    else if (v.ratio !== 'first') {
      const [a, b] = String(v.ratio).split(':').map(Number);
      ratio = b / a;
    }
    return { w, h: Math.max(16, Math.min(2000, Math.round(w * ratio))) };
  }
  function drawFrame(f: Frame, w: number, hh: number): HTMLCanvasElement {
    const v = opts.values;
    const c = createCanvas(w, hh);
    const g = c.getContext('2d', { willReadFrequently: true })!;
    if (!v.transparent) {
      g.fillStyle = v.bg;
      g.fillRect(0, 0, w, hh);
    }
    const iw = f.img.naturalWidth, ih = f.img.naturalHeight;
    g.imageSmoothingQuality = 'high';
    if (v.fit === 'stretch') g.drawImage(f.img, 0, 0, w, hh);
    else {
      const k = v.fit === 'cover' ? Math.max(w / iw, hh / ih) : Math.min(w / iw, hh / ih);
      g.drawImage(f.img, (w - iw * k) / 2, (hh - ih * k) / 2, iw * k, ih * k);
    }
    return c;
  }
  /** Expand frames into the final sequence (order, crossfades). */
  function sequence(w: number, hh: number): { canvas: HTMLCanvasElement; delay: number }[] {
    const v = opts.values;
    let list = frames.map((f) => ({ f, delay: f.delay ?? v.delay }));
    if (v.order === 'reverse') list = list.reverse();
    else if (v.order === 'boomerang' && list.length > 2) list = [...list, ...list.slice(1, -1).reverse()];
    const out: { canvas: HTMLCanvasElement; delay: number }[] = [];
    const cache = new Map<number, HTMLCanvasElement>();
    const get = (f: Frame) => {
      let c = cache.get(f.id);
      if (!c) {
        c = drawFrame(f, w, hh);
        cache.set(f.id, c);
      }
      return c;
    };
    const loops = v.loop !== 'once';
    list.forEach((item, i) => {
      const a = get(item.f);
      if (v.transition === 'fade' && list.length > 1 && (i < list.length - 1 || loops)) {
        const steps = Math.max(2, Math.min(20, Math.round(v.fadeMs / 60)));
        const stepDelay = Math.max(20, Math.round(v.fadeMs / steps));
        out.push({ canvas: a, delay: Math.max(20, item.delay) });
        const b = get(list[(i + 1) % list.length].f);
        for (let s = 1; s < steps; s++) {
          const c = createCanvas(w, hh);
          const g = c.getContext('2d', { willReadFrequently: true })!;
          g.drawImage(a, 0, 0);
          g.globalAlpha = s / steps;
          g.drawImage(b, 0, 0);
          out.push({ canvas: c, delay: stepDelay });
        }
      } else out.push({ canvas: a, delay: Math.max(20, item.delay) });
    });
    return out;
  }

  // ---------- animated preview
  let playing = true;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let seq: { canvas: HTMLCanvasElement; delay: number }[] = [];
  let pos = 0;
  function togglePlay() {
    playing = !playing;
    setChildren(playBtn, icon(playing ? 'pause' : 'play'), h('span', null, playing ? 'Pause' : 'Play'));
    if (playing) tick();
    else clearTimeout(timer);
  }
  const schedulePreview = debounce(() => {
    clearTimeout(timer);
    if (!frames.length) return;
    const { w, h: hh } = outSize();
    // preview at most 640px wide for speed
    const k = Math.min(1, 640 / w);
    seq = sequence(Math.max(8, Math.round(w * k)), Math.max(8, Math.round(hh * k)));
    prevCanvas.width = seq[0].canvas.width;
    prevCanvas.height = seq[0].canvas.height;
    const total = seq.reduce((s, f) => s + f.delay, 0);
    prevInfo.textContent = `${w} × ${hh}px · ${seq.length} frames · ${(total / 1000).toFixed(2)} s per loop`;
    pos = 0;
    tick();
  }, 120);
  function tick() {
    clearTimeout(timer);
    if (!seq.length) return;
    const f = seq[pos % seq.length];
    const g = prevCanvas.getContext('2d')!;
    g.clearRect(0, 0, prevCanvas.width, prevCanvas.height);
    g.drawImage(f.canvas, 0, 0);
    pos++;
    if (playing && !ctx.signal.aborted) timer = setTimeout(tick, f.delay);
  }
  ctx.signal.addEventListener('abort', () => clearTimeout(timer));

  // ---------- encoding
  async function encode() {
    if (frames.length < 1) return;
    const v = opts.values;
    const { w, h: hh } = outSize();
    prog.hidden = false;
    prog.set(0);
    try {
      const list = sequence(w, hh);
      const gif = GIFEncoder();
      const colors = Number(v.colors) || 256;
      const repeat = v.loop === 'forever' ? 0 : v.loop === 'once' ? -1 : Number(v.loop) - 1;
      for (let i = 0; i < list.length; i++) {
        const c = list[i].canvas;
        const d = c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, hh);
        const data = d.data;
        const format = v.transparent ? 'rgba4444' : 'rgb565';
        const palette: number[][] = quantize(data, colors, { format, oneBitAlpha: v.transparent ? true : false });
        if (v.dither) {
          applyPalette(d, palette.map((p) => [p[0], p[1], p[2]] as RGB), 'floyd', 0.85);
          if (v.transparent) for (let j = 3; j < data.length; j += 4) data[j] = data[j] < 128 ? 0 : 255;
        }
        const index = gifApplyPalette(data, palette, format);
        const tIndex = v.transparent ? palette.findIndex((p) => p[3] === 0) : -1;
        gif.writeFrame(index, w, hh, {
          palette,
          delay: list[i].delay,
          repeat: i === 0 ? repeat : undefined,
          transparent: tIndex >= 0,
          transparentIndex: Math.max(0, tIndex),
          dispose: v.transparent ? 2 : -1,
        });
        prog.set((i + 1) / list.length);
        if (i % 2 === 0) await new Promise((r) => setTimeout(r, 0));
      }
      gif.finish();
      const bytes: Uint8Array = gif.bytes();
      resultBlob = new Blob([bytes as BlobPart], { type: 'image/gif' });
      if (resultUrl) URL.revokeObjectURL(resultUrl);
      resultUrl = URL.createObjectURL(resultBlob);
      const dl = button('Download GIF', {
        variant: 'primary',
        icon: 'download',
        onClick: () => resultBlob && downloadBlob(resultBlob, 'animation.gif'),
      });
      setChildren(
        resultBox,
        h('div', { class: 'tk-preview' }, h('img', { src: resultUrl, alt: 'Animated GIF result' })),
        h('div', { class: 'tk-row' }, dl, h('span', { class: 'tk-hint' }, `${w} × ${hh}px · ${list.length} frames · ${formatBytes(resultBlob.size)}`)),
        resultBlob.size > 15 * 1024 * 1024 ? notice('This GIF is large. Reduce the width, number of colours or crossfade length to make it smaller.', 'warn') : null,
      );
    } catch (e: any) {
      setChildren(resultBox, notice(e?.message ?? String(e), 'error'));
    } finally {
      prog.hidden = true;
    }
  }

  const work = h(
    'div',
    { class: 'tk-col' },
    panel({ title: 'Frames', actions: [button('Clear all', { size: 'sm', variant: 'ghost', icon: 'trash', onClick: () => { frames = []; update(); } })] }, strip, h('div', { class: 'tk-hint' }, 'Drag frames to reorder. Leave a frame delay empty to use the default.')),
    h(
      'div',
      { class: 'tk-side' },
      panel('Settings', opts.el),
      h(
        'div',
        { class: 'tk-col fx-mobile-first' },
        panel({ title: 'Live preview', actions: [playBtn] }, prevBox, h('div', { style: 'margin-top:8px' }, prevInfo)),
        panel('Your GIF', h('div', { class: 'tk-col' }, makeBtn, prog, resultBox)),
      ),
    ),
  );
  work.hidden = true;
  ensureFxStyles();
  root.append(stack(drop, work));
  invalidate();
};

export default mount;
