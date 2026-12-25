/** Animated GIF tools: compress, resize, change speed, reverse, convert to video. */
import { GIFEncoder, applyPalette, quantize } from 'gifenc';
import { fileTool, type FileResult, type RunApi } from '../../lib/factories';
import { baseName, createCanvas, formatBytes, h, notice, panel, sleep } from '../../lib/ui';
import type { OptionSpec, OptionValues } from '../../lib/options';
import { decodeGif, rgbaToCanvas, type GifInfo } from '../images/_a-gif';
import { fmtTime } from './_audio';
import { ensureStyle } from './_style';
import { bitrateFor, formatOption, pickFormat, recordScene, runClock, throwIfAborted, videoElement } from './_vid-render';
import type { ToolMount } from '../types';

interface Frame {
  data: Uint8ClampedArray;
  delay: number;
}
interface Plan {
  w: number;
  h: number;
  frames: Frame[];
  colors: number;
  /** Pixels that differ by no more than this are kept from the previous frame. */
  tolerance: number;
  loop: number | null;
}

/** Browsers play delays under 20 ms at 100 ms; use the same timing. */
const shown = (d: number) => (d < 20 ? 100 : d);

async function encodeGif(p: Plan, api: RunApi): Promise<Blob> {
  const { w, h: hh, frames } = p;
  const gif = GIFEncoder();
  const repeat = p.loop === null ? -1 : p.loop;
  const hasAlpha = frames.some((f) => {
    for (let i = 3; i < f.data.length; i += 4) if (f.data[i] < 128) return true;
    return false;
  });
  const n = w * hh;
  const screen = new Uint8ClampedArray(n * 3); // what the viewer currently shows
  let prev: Uint8ClampedArray | null = null;
  // Identical neighbouring frames only need a longer delay.
  const same = (a: Uint8ClampedArray, b: Uint8ClampedArray) => {
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  };
  const list: Frame[] = [];
  for (const f of frames) {
    const last = list[list.length - 1];
    if (last && last.delay + f.delay < 60000 && same(last.data, f.data)) last.delay += f.delay;
    else list.push({ ...f });
  }
  p.frames = list;
  for (let k = 0; k < list.length; k++) {
    throwIfAborted(api.signal);
    const f = list[k];
    const first = k === 0;
    if (hasAlpha) {
      // Transparent GIF: full frames, cleared between frames.
      const solid = new Uint8Array(n);
      const d = f.data;
      let count = 0;
      for (let i = 0; i < n; i++) if (d[i * 4 + 3] >= 128) (solid[i] = 1), count++;
      const buf = new Uint8ClampedArray(Math.max(1, count) * 4);
      for (let i = 0, j = 0; i < n; i++)
        if (solid[i]) {
          buf[j++] = d[i * 4];
          buf[j++] = d[i * 4 + 1];
          buf[j++] = d[i * 4 + 2];
          buf[j++] = 255;
        }
      const pal: number[][] = quantize(buf, Math.max(2, p.colors - 1), { format: 'rgb565' });
      const idx = applyPalette(buf, pal, 'rgb565');
      const t = pal.length;
      const index = new Uint8Array(n).fill(t);
      for (let i = 0, j = 0; i < n; i++) if (solid[i]) index[i] = idx[j++];
      gif.writeFrame(index, w, hh, { palette: [...pal, [0, 0, 0]], delay: f.delay, transparent: true, transparentIndex: t, dispose: 2, repeat: first ? repeat : undefined });
    } else {
      const d = f.data;
      const tol = p.tolerance;
      const changed = new Uint8Array(n);
      let count = 0;
      for (let i = 0; i < n; i++) {
        const a = i * 4;
        const s = i * 3;
        const keep =
          prev !== null &&
          ((d[a] === prev[a] && d[a + 1] === prev[a + 1] && d[a + 2] === prev[a + 2]) ||
            (Math.abs(d[a] - screen[s]) <= tol && Math.abs(d[a + 1] - screen[s + 1]) <= tol && Math.abs(d[a + 2] - screen[s + 2]) <= tol));
        if (!keep) (changed[i] = 1), count++;
      }
      const buf = new Uint8ClampedArray(Math.max(1, count) * 4);
      for (let i = 0, j = 0; i < n; i++)
        if (changed[i]) {
          buf[j++] = d[i * 4];
          buf[j++] = d[i * 4 + 1];
          buf[j++] = d[i * 4 + 2];
          buf[j++] = 255;
        }
      const pal: number[][] = quantize(buf, first ? p.colors : Math.max(2, p.colors - 1), { format: 'rgb565' });
      const idx = applyPalette(buf, pal, 'rgb565');
      const t = first ? -1 : pal.length;
      const index = new Uint8Array(n).fill(Math.max(0, t));
      for (let i = 0, j = 0; i < n; i++)
        if (changed[i]) {
          const c = idx[j++];
          index[i] = c;
          screen[i * 3] = pal[c][0];
          screen[i * 3 + 1] = pal[c][1];
          screen[i * 3 + 2] = pal[c][2];
        }
      gif.writeFrame(index, w, hh, first ? { palette: pal, delay: f.delay, dispose: 1, repeat } : { palette: [...pal, [0, 0, 0]], delay: f.delay, transparent: true, transparentIndex: t, dispose: 1 });
      prev = d;
    }
    if (k % 3 === 0) {
      api.progress((k + 1) / list.length, `Encoding frame ${k + 1} of ${list.length}…`);
      await sleep(0);
    }
  }
  gif.finish();
  return new Blob([gif.bytes() as Uint8Array<ArrayBuffer>], { type: 'image/gif' });
}

async function readGif(f: File): Promise<GifInfo> {
  try {
    return decodeGif(await f.arrayBuffer());
  } catch (e: any) {
    throw new Error(`${f.name}: ${e?.message ?? 'this GIF could not be read.'}`);
  }
}

function scaleFrames(frames: Frame[], w: number, hh: number, W: number, H: number, smooth: boolean): Frame[] {
  if (w === W && hh === H) return frames;
  const c = createCanvas(W, H);
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingEnabled = smooth;
  g.imageSmoothingQuality = 'high';
  return frames.map((f) => {
    g.clearRect(0, 0, W, H);
    g.drawImage(rgbaToCanvas(f.data, w, hh), 0, 0, W, H);
    return { data: g.getImageData(0, 0, W, H).data, delay: f.delay };
  });
}

function preview(blob: Blob, alt: string, signal: AbortSignal) {
  const url = URL.createObjectURL(blob);
  signal.addEventListener('abort', () => URL.revokeObjectURL(url));
  return h('img', { src: url, alt, style: 'max-width:100%;max-height:360px;display:block;margin:0 auto;border-radius:10px;background:var(--checker)' });
}

function gifTool(cfg: { options: OptionSpec[]; runLabel: string; suffix: string; plan: (g: GifInfo, frames: Frame[], o: OptionValues) => Plan; warnBigger?: boolean }): ToolMount {
  const m = fileTool({
    accept: 'image/gif,.gif',
    multiple: true,
    label: 'Drop animated GIFs here or click to choose',
    hint: 'One or more GIF files · Processed on your device',
    options: cfg.options,
    runLabel: cfg.runLabel,
    async run(files, o, api): Promise<FileResult> {
      const out: { name: string; blob: Blob }[] = [];
      const cards: HTMLElement[] = [];
      let before = 0;
      let after = 0;
      for (const f of files) {
        api.progress(null, `Reading ${f.name}…`);
        await sleep(0);
        const info = await readGif(f);
        const p = cfg.plan(info, info.frames.map((x) => ({ data: x.data, delay: shown(x.delay) })), o);
        let blob = await encodeGif(p, api);
        let note = '';
        if (cfg.warnBigger && blob.size >= f.size) {
          blob = f;
          note = 'Already well compressed: the original was kept. Try fewer colors, a smaller width or fewer frames.';
        }
        out.push({ name: `${baseName(f.name)}${cfg.suffix}.gif`, blob });
        before += f.size;
        after += blob.size;
        const dur = p.frames.reduce((a, x) => a + x.delay, 0) / 1000;
        cards.push(
          panel(
            f.name,
            h('div', { class: 'tk-grid-2' }, h('div', null, h('div', { class: 'tk-hint' }, `Original · ${info.width}×${info.height} · ${info.frames.length} frames · ${formatBytes(f.size)}`), preview(f, 'Original GIF', api.ctx.signal)), h('div', null, h('div', { class: 'tk-hint' }, note ? 'Result' : `Result · ${p.w}×${p.h} · ${p.frames.length} frames · ${dur.toFixed(2)} s · ${formatBytes(blob.size)}`), preview(blob, 'Resulting GIF', api.ctx.signal))),
            note ? h('div', { style: 'margin-top:10px' }, notice(note, 'warn')) : null,
          ),
        );
      }
      const diff = before ? Math.round((1 - after / before) * 100) : 0;
      return {
        files: out,
        zipName: 'gifs.zip',
        stats: [
          { label: 'Before', value: formatBytes(before) },
          { label: 'After', value: formatBytes(after) },
          { label: diff >= 0 ? 'Saved' : 'Larger by', value: `${Math.abs(diff)}%` },
        ],
        element: h('div', { class: 'tk-col' }, cards),
      };
    },
  });
  return (root, ctx) => {
    ensureStyle();
    return m(root, ctx);
  };
}

const compressor = gifTool({
  runLabel: 'Compress GIF',
  suffix: '-compressed',
  warnBigger: true,
  options: [
    { key: 'level', label: 'Compression', type: 'range', min: 0, max: 40, step: 2, default: 10, hint: 'Higher ignores small changes between frames: smaller file, slight ghosting.' },
    { key: 'colors', label: 'Colors', type: 'select', default: '128', options: [{ value: '256', label: '256 (best quality)' }, { value: '128', label: '128' }, { value: '64', label: '64' }, { value: '32', label: '32' }, { value: '16', label: '16 (smallest)' }] },
    { key: 'scale', label: 'Size', type: 'range', min: 20, max: 100, step: 5, default: 100, unit: '%' },
    { key: 'drop', label: 'Frames', type: 'select', default: '0', options: [{ value: '0', label: 'Keep all frames' }, { value: '2', label: 'Remove every 2nd frame' }, { value: '3', label: 'Remove every 3rd frame' }, { value: '4', label: 'Remove every 4th frame' }] },
  ],
  plan(g, frames, o) {
    const drop = Number(o.drop);
    let list = frames;
    if (drop && frames.length > 2) {
      list = [];
      frames.forEach((f, i) => {
        if ((i + 1) % drop === 0) list[list.length - 1].delay += f.delay;
        else list.push({ ...f });
      });
    }
    const k = Number(o.scale) / 100;
    const w = Math.max(1, Math.round(g.width * k));
    const hh = Math.max(1, Math.round(g.height * k));
    return { w, h: hh, frames: scaleFrames(list, g.width, g.height, w, hh, true), colors: Number(o.colors), tolerance: Number(o.level), loop: g.loop };
  },
});

const resizer = gifTool({
  runLabel: 'Resize GIF',
  suffix: '-resized',
  options: [
    { key: 'mode', label: 'Resize by', type: 'segmented', default: 'width', options: [{ value: 'width', label: 'Width' }, { value: 'height', label: 'Height' }, { value: 'pct', label: 'Percent' }, { value: 'exact', label: 'Exact size' }] },
    { key: 'w', label: 'Width (px)', type: 'number', default: 320, min: 1, max: 4000, width: 'sm', showIf: (v) => v.mode === 'width' || v.mode === 'exact' },
    { key: 'h', label: 'Height (px)', type: 'number', default: 240, min: 1, max: 4000, width: 'sm', showIf: (v) => v.mode === 'height' || v.mode === 'exact' },
    { key: 'pct', label: 'Scale', type: 'range', min: 5, max: 300, step: 5, default: 50, unit: '%', showIf: (v) => v.mode === 'pct' },
    { key: 'pixel', label: 'Pixel art (keep hard edges)', type: 'checkbox', default: false },
  ],
  plan(g, frames, o) {
    let w = g.width;
    let hh = g.height;
    const need = (v: number, what: string) => {
      if (!Number.isFinite(v) || v < 1 || v > 4000) throw new Error(`Enter a ${what} between 1 and 4000 pixels.`);
      return Math.round(v);
    };
    if (o.mode === 'width') (w = need(o.w, 'width')), (hh = Math.round((w * g.height) / g.width));
    else if (o.mode === 'height') (hh = need(o.h, 'height')), (w = Math.round((hh * g.width) / g.height));
    else if (o.mode === 'exact') (w = need(o.w, 'width')), (hh = need(o.h, 'height'));
    else (w = Math.round((g.width * o.pct) / 100)), (hh = Math.round((g.height * o.pct) / 100));
    w = Math.max(1, w);
    hh = Math.max(1, hh);
    if (w * hh * 4 * frames.length > 1.2e9) throw new Error('That size needs too much memory for a GIF with this many frames. Choose a smaller size.');
    return { w, h: hh, frames: scaleFrames(frames, g.width, g.height, w, hh, !o.pixel), colors: 256, tolerance: 2, loop: g.loop };
  },
});

const speed = gifTool({
  runLabel: 'Change speed',
  suffix: '-speed',
  options: [
    { key: 'mode', label: 'Set', type: 'segmented', default: 'x', options: [{ value: 'x', label: 'Speed' }, { value: 'delay', label: 'Frame delay' }, { value: 'total', label: 'Total length' }] },
    { key: 'x', label: 'Speed', type: 'range', min: 0.1, max: 8, step: 0.1, default: 2, format: (v) => `${v}×`, showIf: (v) => v.mode === 'x' },
    { key: 'delay', label: 'Delay per frame (ms)', type: 'number', default: 80, min: 20, max: 10000, step: 10, hint: 'Browsers cannot show frames faster than every 20 ms.', showIf: (v) => v.mode === 'delay' },
    { key: 'total', label: 'Length of one loop (seconds)', type: 'number', default: 2, min: 0.1, max: 600, step: 0.1, showIf: (v) => v.mode === 'total' },
    { key: 'loop', label: 'Repeat', type: 'select', default: 'same', options: [{ value: 'same', label: 'Same as the original' }, { value: '0', label: 'Loop forever' }, { value: 'once', label: 'Play once' }] },
  ],
  plan(g, frames, o) {
    const loop = o.loop === 'same' ? g.loop : o.loop === 'once' ? null : 0;
    const base = { w: g.width, h: g.height, colors: 256, tolerance: 2, loop };
    if (o.mode === 'delay') {
      if (!Number.isFinite(o.delay) || o.delay < 20) throw new Error('Enter a delay of at least 20 milliseconds.');
      return { ...base, frames: frames.map((f) => ({ data: f.data, delay: Math.round(o.delay / 10) * 10 })) };
    }
    let x = Number(o.x);
    if (o.mode === 'total') {
      if (!Number.isFinite(o.total) || o.total <= 0) throw new Error('Enter a length greater than 0 seconds.');
      x = frames.reduce((a, f) => a + f.delay, 0) / 1000 / o.total;
    }
    // Spread the new timing over the 10 ms GIF grid; drop frames that would be shorter than 20 ms.
    const out: Frame[] = [];
    let t = 0;
    let written = 0;
    let held: Frame | null = null;
    for (const f of frames) {
      held ??= f;
      t += f.delay / x;
      const d = Math.round((t - written) / 10) * 10;
      if (d >= 20) {
        out.push({ data: held.data, delay: Math.min(65535 * 10, d) });
        written += d;
        held = null;
      }
    }
    if (held && !out.length) out.push({ data: held.data, delay: 20 });
    return { ...base, frames: out };
  },
});

const reverse = gifTool({
  runLabel: 'Reverse GIF',
  suffix: '-reversed',
  options: [{ key: 'mode', label: 'Playback', type: 'segmented', default: 'rev', options: [{ value: 'rev', label: 'Reversed' }, { value: 'boom', label: 'Boomerang (forward, then back)' }] }],
  plan(g, frames, o) {
    const back = [...frames].reverse();
    return { w: g.width, h: g.height, frames: o.mode === 'boom' && frames.length > 2 ? [...frames, ...back.slice(1, -1)] : back, colors: 256, tolerance: 2, loop: g.loop };
  },
});

const toVideo = fileTool({
  accept: 'image/gif,.gif',
  label: 'Drop an animated GIF here or click to choose',
  hint: 'Converted on your device, never uploaded',
  runLabel: 'Convert to video',
  options: [
    formatOption(),
    { key: 'loops', label: 'Play the animation', type: 'range', min: 1, max: 20, default: 1, unit: '×' },
    { key: 'min', label: 'At least this long (seconds)', type: 'number', default: 3, min: 0, max: 300, step: 0.5, hint: 'Many apps reject videos shorter than 3 seconds. The GIF repeats until this length is reached.' },
    { key: 'scale', label: 'Scale', type: 'select', default: '1', options: [{ value: '1', label: 'Original size' }, { value: '2', label: '2× larger' }, { value: '3', label: '3× larger' }] },
    { key: 'bg', label: 'Background for transparent GIFs', type: 'color', default: '#ffffff' },
  ],
  async run([file], o, api) {
    const f = pickFormat(o.format);
    api.progress(null, 'Reading GIF…');
    const info = await readGif(file);
    const once = info.frames.reduce((a, x) => a + shown(x.delay), 0) / 1000;
    const min = Number.isFinite(o.min) ? Math.min(300, o.min) : 0;
    const n = Math.max(Number(o.loops) || 1, Math.ceil(min / once - 1e-6));
    const total = once * n;
    if (total > 1200) throw new Error('The video would be longer than 20 minutes. Choose fewer repeats.');
    const k = Number(o.scale) || 1;
    const w = info.width * k;
    const hh = info.height * k;
    const ends: number[] = [];
    let acc = 0;
    for (const x of info.frames) ends.push((acc += shown(x.delay) / 1000));
    const c = createCanvas(info.width, info.height);
    const cg = c.getContext('2d')!;
    let current = -1;
    const blob = await recordScene({
      width: w,
      height: hh,
      fps: 50,
      format: f,
      audio: false,
      videoBitsPerSecond: bitrateFor(w, hh, 30, 1.5),
      signal: api.signal,
      run: async (s) => {
        const draw = (t: number) => {
          const at = t >= total ? once - 1e-6 : t % once;
          let i = ends.findIndex((e) => at < e);
          if (i < 0) i = info.frames.length - 1;
          if (i !== current) {
            current = i;
            cg.putImageData(new ImageData(info.frames[i].data as Uint8ClampedArray<ArrayBuffer>, info.width, info.height), 0, 0);
          }
          s.g.fillStyle = o.bg;
          s.g.fillRect(0, 0, s.W, s.H);
          s.g.imageSmoothingEnabled = k === 1;
          s.g.drawImage(c, 0, 0, s.W, s.H);
          api.progress(t / total, `Recording · ${fmtTime(total - t, 0)} left (keep this tab visible)`);
        };
        draw(0);
        s.resume();
        await runClock(total, draw, api.signal);
      },
    });
    return {
      files: [{ name: `${baseName(file.name)}.${f.ext}`, blob }],
      stats: [
        { label: 'GIF', value: formatBytes(file.size) },
        { label: 'Video', value: formatBytes(blob.size) },
        { label: 'Length', value: `${total.toFixed(1)} s` },
        { label: 'Frames in GIF', value: info.frames.length },
      ],
      element: videoElement(blob, api.ctx.signal),
    };
  },
});

export default {
  'gif-compressor': compressor,
  'gif-resizer': resizer,
  'gif-speed': speed,
  'gif-reverse': reverse,
  'gif-to-video': ((root, ctx) => {
    ensureStyle();
    return toVideo(root, ctx);
  }) as ToolMount,
};
