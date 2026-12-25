/**
 * "vid" pack: canvas scene recording (canvas + Web Audio -> MediaRecorder) and the
 * sceneTool factory (one video in, live preview with an effect, re-encoded video out).
 */
import type { ToolMount } from '../types';
import {
  h,
  stack,
  panel,
  row,
  button,
  notice,
  dropzone,
  setChildren,
  formatBytes,
  baseName,
  icon,
  type Child,
} from '../../lib/ui';
import { renderOptions, type OptionSpec, type OptionValues } from '../../lib/options';
import { VIDEO_ACCEPT, audioCtx, fmtTime, releaseAudioOn } from './_audio';
import { canReencode, defaultFormat, disposeVideo, even, fixWebmDuration, loadVideo, seekTo, videoFormats, type VideoFormat } from './_video';
import { REALTIME_NOTE, encodeRunner, outputControls, resultCard } from './_video-ui';
import { ensureStyle } from './_style';

export const NO_ENCODER = 'Your browser cannot record video from a canvas. Please use a recent version of Chrome, Edge, Firefox or Safari.';

export interface Scene {
  canvas: HTMLCanvasElement;
  g: CanvasRenderingContext2D;
  W: number;
  H: number;
  ac: AudioContext | null;
  dest: MediaStreamAudioDestinationNode | null;
  /** Start (or continue) recording. */
  resume(): void;
  /** Pause recording, e.g. while the next clip is loading. */
  pause(): void;
  signal?: AbortSignal;
}

const abortError = () => new DOMException('Cancelled', 'AbortError');
export function throwIfAborted(s?: AbortSignal) {
  if (s?.aborted) throw abortError();
}

/** Record whatever `run` draws (and plays into scene.dest) and return the finished video. */
export async function recordScene(o: {
  width: number;
  height: number;
  fps?: number;
  format: VideoFormat;
  videoBitsPerSecond?: number;
  audio: boolean;
  signal?: AbortSignal;
  previewHost?: HTMLElement;
  run: (s: Scene) => Promise<void>;
}): Promise<Blob> {
  if (!canReencode()) throw new Error(NO_ENCODER);
  const W = even(o.width);
  const H = even(o.height);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  canvas.style.cssText = 'max-width:100%;max-height:50vh;display:block;margin:0 auto;border-radius:10px;background:#000';
  const g = canvas.getContext('2d', { alpha: false })!;
  g.imageSmoothingQuality = 'high';
  const stream = (canvas as any).captureStream(Math.max(1, Math.min(60, o.fps ?? 30))) as MediaStream;
  let ac: AudioContext | null = null;
  let dest: MediaStreamAudioDestinationNode | null = null;
  if (o.audio) {
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    ac = new AC();
    await Promise.race([ac.resume().catch(() => {}), new Promise((r) => setTimeout(r, 1500))]);
    dest = ac.createMediaStreamDestination();
    for (const t of dest.stream.getAudioTracks()) stream.addTrack(t);
  }
  const mime = o.audio ? o.format.mime : o.format.mime.replace(/,\s*(opus|mp4a[^"]*)/, '');
  let rec: MediaRecorder;
  try {
    rec = new MediaRecorder(stream, {
      mimeType: mime,
      videoBitsPerSecond: Math.round(o.videoBitsPerSecond ?? Math.max(600_000, Math.min(20_000_000, W * H * 30 * 0.09))),
      audioBitsPerSecond: o.audio ? 160000 : undefined,
    });
  } catch {
    stream.getTracks().forEach((t) => t.stop());
    if (ac) void ac.close().catch(() => {});
    throw new Error(`Your browser cannot record ${o.format.label} at ${W}×${H}. Choose another format or a smaller size.`);
  }
  const chunks: Blob[] = [];
  let error: any = null;
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  rec.onerror = (e: any) => (error = e?.error ?? new Error('Recording failed.'));
  const stopped = new Promise<void>((r) => (rec.onstop = () => r()));
  let active = 0;
  let since = 0;
  const pauseClock = () => {
    if (since) active += performance.now() - since;
    since = 0;
  };
  if (o.previewHost) o.previewHost.replaceChildren(canvas);
  try {
    await o.run({
      canvas,
      g,
      W,
      H,
      ac,
      dest,
      signal: o.signal,
      resume() {
        if (rec.state === 'inactive') rec.start(500);
        else if (rec.state === 'paused') rec.resume();
        if (!since) since = performance.now();
      },
      pause() {
        if (rec.state === 'recording') rec.pause();
        pauseClock();
      },
    });
    throwIfAborted(o.signal);
    pauseClock();
    if (rec.state === 'inactive') throw error ?? new Error('Nothing was recorded.');
    rec.stop();
    await stopped;
    if (error) throw error;
    let blob = new Blob(chunks, { type: mime.split(';')[0] });
    if (!blob.size) throw new Error('The browser produced an empty video. Try another output format.');
    if (blob.type.includes('webm')) blob = await fixWebmDuration(blob, active / 1000);
    return blob;
  } finally {
    if (rec.state !== 'inactive') {
      try {
        rec.stop();
      } catch {
        /* ignore */
      }
    }
    stream.getTracks().forEach((t) => t.stop());
    if (ac) void ac.close().catch(() => {});
  }
}

/** Real-time clock: calls draw(t) every animation frame until `seconds` have passed. */
export async function runClock(seconds: number, draw: (t: number) => void, signal?: AbortSignal): Promise<void> {
  const t0 = performance.now();
  await new Promise<void>((resolve, reject) => {
    const next = (fn: () => void) => (document.hidden ? setTimeout(fn, 40) : requestAnimationFrame(fn));
    const step = () => {
      try {
        if (signal?.aborted) return reject(abortError());
        const t = (performance.now() - t0) / 1000;
        draw(Math.min(t, seconds));
        if (t >= seconds) return resolve();
        next(step);
      } catch (e) {
        reject(e);
      }
    };
    step();
  });
}

/** Attach a video (almost) invisibly: some browsers stop decoding detached videos. */
export function attachHidden(v: HTMLVideoElement) {
  v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0.01;pointer-events:none;z-index:-1';
  document.body.append(v);
}

/** Play `v` from its current position to `end`, calling draw(currentTime) for each frame. */
export async function playClip(v: HTMLVideoElement, end: number, draw: (t: number) => void, signal?: AbortSignal): Promise<void> {
  try {
    await v.play();
  } catch (e: any) {
    throw new Error('The video could not be played for encoding: ' + (e?.message ?? e));
  }
  const rvfc = (v as any).requestVideoFrameCallback?.bind(v);
  await new Promise<void>((resolve, reject) => {
    let done = false;
    const finish = (err?: any) => {
      if (done) return;
      done = true;
      clearInterval(poll);
      v.pause();
      if (err) reject(err);
      else resolve();
    };
    const tick = () => {
      if (done) return;
      try {
        if (signal?.aborted) return finish(abortError());
        draw(v.currentTime);
        if (v.ended || v.currentTime >= end - 0.005) finish();
      } catch (e) {
        finish(e);
      }
    };
    const poll = setInterval(tick, 100);
    const loop = () => {
      tick();
      if (!done) rvfc ? rvfc(loop) : requestAnimationFrame(loop);
    };
    loop();
  });
}

/** Rough bitrate for a size and quality multiplier. */
export const bitrateFor = (w: number, hh: number, fps = 30, q = 1) => Math.round(Math.max(400_000, Math.min(25_000_000, w * hh * fps * 0.09)) * q);

/** Options shared by the tools that build a video from scratch. */
export function formatOption(): OptionSpec {
  const all = videoFormats(true);
  return {
    key: 'format',
    label: 'Video format',
    type: 'select',
    options: all.length ? all.map((f) => ({ value: f.id, label: f.label })) : [{ value: '', label: 'Not supported in this browser' }],
    default: defaultFormat(all)?.id ?? '',
  };
}
export function pickFormat(id: unknown): VideoFormat {
  const all = videoFormats(true);
  const f = all.find((x) => x.id === id) ?? defaultFormat(all);
  if (!f) throw new Error(NO_ENCODER);
  return f;
}

/** Video player card for fileTool results. */
export function videoElement(blob: Blob, signal: AbortSignal): HTMLElement {
  const url = URL.createObjectURL(blob);
  signal.addEventListener('abort', () => URL.revokeObjectURL(url));
  return panel('Preview', h('video', { controls: true, playsInline: true, src: url, class: 'mx-video' }));
}

/** Source rect helpers: draw any image source with contain/cover. */
export function drawFit(
  g: CanvasRenderingContext2D,
  src: CanvasImageSource,
  sw: number,
  sh: number,
  W: number,
  H: number,
  fit: 'contain' | 'cover' = 'contain',
  zoom = 1,
  dx = 0,
  dy = 0,
) {
  const s = (fit === 'contain' ? Math.min(W / sw, H / sh) : Math.max(W / sw, H / sh)) * zoom;
  const w = sw * s;
  const hh = sh * s;
  g.drawImage(src, (W - w) / 2 + dx, (H - hh) / 2 + dy, w, hh);
}

const supportsFilter = typeof CanvasRenderingContext2D !== 'undefined' && 'filter' in CanvasRenderingContext2D.prototype;
export const canFilter = () => supportsFilter;

let blurCanvas: HTMLCanvasElement | null = null;
/** Fill the frame with a blurred, cover-fitted copy of the source (works without ctx.filter too). */
export function drawBlurFill(g: CanvasRenderingContext2D, src: CanvasImageSource, sw: number, sh: number, W: number, H: number, strength: number, dim: number) {
  const k = Math.max(2, strength);
  const c = (blurCanvas ??= document.createElement('canvas'));
  const w = Math.max(8, Math.round(W / k));
  const hh = Math.max(8, Math.round(H / k));
  if (c.width !== w || c.height !== hh) {
    c.width = w;
    c.height = hh;
  }
  const b = c.getContext('2d')!;
  b.imageSmoothingQuality = 'high';
  if (supportsFilter) b.filter = 'blur(2px)';
  drawFit(b, src, sw, sh, w, hh, 'cover', 1.12);
  if (supportsFilter) b.filter = 'none';
  g.save();
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(c, 0, 0, W, H);
  if (dim > 0) {
    g.fillStyle = `rgba(0,0,0,${Math.min(1, dim)})`;
    g.fillRect(0, 0, W, H);
  }
  g.restore();
}

// ---------------------------------------------------------------------------
// Text drawing
// ---------------------------------------------------------------------------
export const FONTS = [
  { value: 'Inter Variable, Inter, system-ui, sans-serif', label: 'Clean sans' },
  { value: 'Impact, Haettenschweiler, "Arial Narrow Bold", sans-serif', label: 'Impact' },
  { value: 'Georgia, "Times New Roman", serif', label: 'Serif' },
  { value: '"Courier New", ui-monospace, monospace', label: 'Typewriter' },
  { value: '"Comic Sans MS", "Segoe Print", cursive', label: 'Handwritten' },
];

export function wrapText(g: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = [];
  for (const para of text.split(/\r?\n/)) {
    let line = '';
    for (const word of para.split(/\s+/)) {
      const test = line ? line + ' ' + word : word;
      if (line && g.measureText(test).width > maxW) {
        out.push(line);
        line = word;
      } else line = test;
    }
    out.push(line);
  }
  return out;
}

export interface TextStyle {
  font: string;
  size: number;
  bold: boolean;
  color: string;
  background: 'none' | 'box' | 'outline' | 'shadow';
  bgColor: string;
  bgOpacity: number;
  align?: 'left' | 'center' | 'right';
}
/** Draw wrapped text centred on (cx, cy) by anchor. Returns the block size. */
export function drawTextBlock(g: CanvasRenderingContext2D, text: string, cx: number, cy: number, maxW: number, s: TextStyle, anchor: 'top' | 'middle' | 'bottom' = 'middle') {
  g.save();
  g.font = `${s.bold ? 800 : 500} ${s.size}px ${s.font}`;
  g.textBaseline = 'middle';
  g.textAlign = s.align ?? 'center';
  g.lineJoin = 'round';
  const lines = wrapText(g, text, maxW);
  const lh = s.size * 1.28;
  const bw = Math.max(1, ...lines.map((l) => g.measureText(l).width));
  const bh = lh * lines.length;
  const top = anchor === 'top' ? cy : anchor === 'bottom' ? cy - bh : cy - bh / 2;
  if (s.background === 'box') {
    const px = s.size * 0.45;
    const py = s.size * 0.18;
    const a = g.globalAlpha;
    g.globalAlpha = a * s.bgOpacity;
    g.fillStyle = s.bgColor;
    g.beginPath();
    if (g.roundRect) g.roundRect(cx - bw / 2 - px, top - py, bw + px * 2, bh + py * 2, s.size * 0.22);
    else g.rect(cx - bw / 2 - px, top - py, bw + px * 2, bh + py * 2);
    g.fill();
    g.globalAlpha = a;
  }
  const x = g.textAlign === 'left' ? cx - bw / 2 : g.textAlign === 'right' ? cx + bw / 2 : cx;
  if (s.background === 'shadow') {
    g.shadowColor = 'rgba(0,0,0,.75)';
    g.shadowBlur = s.size * 0.18;
    g.shadowOffsetY = s.size * 0.05;
  }
  lines.forEach((l, i) => {
    const y = top + lh * (i + 0.5);
    if (s.background === 'outline') {
      g.lineWidth = s.size * 0.16;
      g.strokeStyle = s.bgColor;
      g.strokeText(l, x, y);
    }
    g.fillStyle = s.color;
    g.fillText(l, x, y);
  });
  g.restore();
  return { w: bw, h: bh };
}

// ---------------------------------------------------------------------------
// sceneTool: one video in, effect preview, re-encoded video out
// ---------------------------------------------------------------------------
export interface SceneAudio {
  update?(o: OptionValues): void;
  start(at: number): void;
  stop(): void;
}
export type SceneState = Record<string, any>;
export interface SceneConfig {
  options: OptionSpec[] | (() => OptionSpec[]);
  suffix: string;
  runLabel: string;
  intro?: Child;
  /** Extra files (logo, music, subtitles). The loaded value is stored in state[key]. */
  extras?: { key: string; label: string; hint?: string; accept: string; load: (f: File) => Promise<any>; describe?: (v: any) => string }[];
  /** Extra controls rendered under the options. */
  controls?: (st: SceneState, redraw: () => void) => HTMLElement;
  size?: (v: HTMLVideoElement, o: OptionValues) => { w: number; h: number };
  draw: (g: CanvasRenderingContext2D, v: HTMLVideoElement, W: number, H: number, t: number, o: OptionValues, st: SceneState, preview: boolean) => void;
  loops?: (o: OptionValues, duration: number) => number;
  withAudio?: (o: OptionValues) => boolean;
  audio?: (ac: AudioContext, src: AudioNode, out: AudioNode, o: OptionValues, st: SceneState, total: number) => SceneAudio;
  /** Dragging on the preview sets the options "x" and "y" (percent). */
  drag?: boolean;
  /** Throw a readable error when something is missing before encoding. */
  check?: (o: OptionValues, st: SceneState) => void;
  /** Override the output format / bitrate (hides the standard output controls). */
  format?: (o: OptionValues) => VideoFormat;
  bitrate?: (o: OptionValues, w: number, h: number) => number;
  fps?: (o: OptionValues) => number;
}

export function sceneTool(cfg: SceneConfig): ToolMount {
  return (root, ctx) => {
    ensureStyle();
    releaseAudioOn(ctx.signal);
    let file: File | null = null;
    let v: HTMLVideoElement | null = null;
    let graph: { audio: SceneAudio } | null = null;
    const st: SceneState = {};
    const specs = typeof cfg.options === 'function' ? cfg.options() : cfg.options;
    const opts = renderOptions(specs, () => {
      graph?.audio.update?.(opts.values);
      redraw();
    }, { stack: true });
    const out = outputControls();
    if (cfg.format) out.el.hidden = true;

    const canvas = h('canvas', { width: 640, height: 360, style: `max-width:100%;max-height:60vh;display:block${cfg.drag ? ';cursor:move;touch-action:none' : ''}` }) as HTMLCanvasElement;
    const g = canvas.getContext('2d')!;
    const stage = h('div', { class: 'mx-stage' }, canvas);
    const playBtn = button('', { icon: 'play', title: 'Play or pause the preview', onClick: () => toggle() });
    const scrub = h('input', { type: 'range', class: 'tk-range', min: 0, max: 1, step: 0.01, value: 0, 'aria-label': 'Preview position', style: 'flex:1;min-width:120px' }) as HTMLInputElement;
    const timeEl = h('span', { class: 'mx-sub' });
    const info = h('div', { class: 'mx-sub', style: 'margin-top:8px' });
    const planEl = h('div', { class: 'tk-hint', style: 'margin-top:4px' });
    const errHost = h('div', { style: 'margin-top:10px' });
    const resultHost = h('div');
    const runner = encodeRunner(ctx.signal);
    const runBtn = button(cfg.runLabel, { variant: 'primary', size: 'lg', icon: 'play', onClick: () => void go() });

    const sizeOf = () => {
      const s = cfg.size ? cfg.size(v!, opts.values) : { w: v!.videoWidth, h: v!.videoHeight };
      return { w: even(s.w), h: even(s.h) };
    };
    const loops = () => Math.max(1, Math.min(3600, Math.round(cfg.loops?.(opts.values, v?.duration ?? 1) ?? 1)));
    const wantsAudio = () => (cfg.withAudio ? cfg.withAudio(opts.values) : true);
    const sourceBps = () => (file && v?.duration ? (file.size * 8) / v.duration : undefined);
    const rate = (w: number, hh: number) => cfg.bitrate?.(opts.values, w, hh) ?? out.bitrate(w, hh, 30, sourceBps());

    function paint() {
      if (!v) return;
      const { w, h: hh } = sizeOf();
      const k = Math.min(1, 1280 / Math.max(w, hh));
      const cw = Math.round(w * k);
      const ch = Math.round(hh * k);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      g.setTransform(cw / w, 0, 0, ch / hh, 0, 0);
      g.fillStyle = '#000';
      g.fillRect(0, 0, w, hh);
      cfg.draw(g, v, w, hh, v.currentTime, opts.values, st, true);
      scrub.value = String(v.currentTime);
      timeEl.textContent = `${fmtTime(v.currentTime, 1)} / ${fmtTime(v.duration, 1)}`;
    }
    let raf = 0;
    function redraw() {
      if (!v) return;
      const { w, h: hh } = sizeOf();
      const total = v.duration * loops();
      planEl.textContent = `Output ${w}×${hh} · ${fmtTime(total, 0)} · estimated ${formatBytes(((rate(w, hh) + (wantsAudio() ? 128000 : 0)) * total) / 8)}`;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        paint();
        if (v && !v.paused) tick();
      });
    }
    function tick() {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (!v) return;
        paint();
        if (!v.paused && !v.ended) tick();
        else onPause();
      });
    }
    function onPause() {
      graph?.audio.stop();
      setChildren(playBtn, icon('play'));
    }
    function toggle() {
      if (!v) return;
      if (!v.paused) {
        v.pause();
        return onPause();
      }
      if (v.currentTime >= v.duration - 0.05) v.currentTime = 0;
      if (cfg.audio && !graph) {
        try {
          const ac = audioCtx();
          const src = ac.createMediaElementSource(v);
          graph = { audio: cfg.audio(ac, src, ac.destination, opts.values, st, v.duration) };
        } catch {
          graph = null;
        }
      } else if (graph) audioCtx();
      v.muted = !wantsAudio();
      void v.play().then(
        () => {
          graph?.audio.update?.(opts.values);
          graph?.audio.start(v!.currentTime);
          setChildren(playBtn, icon('pause'));
          tick();
        },
        () => setChildren(errHost, notice('The preview could not be played in this browser.', 'warn')),
      );
    }
    scrub.addEventListener('input', () => {
      if (!v) return;
      const wasPlaying = !v.paused;
      if (wasPlaying) {
        v.pause();
        onPause();
      }
      void seekTo(v, Number(scrub.value)).then(paint);
    });
    if (cfg.drag) {
      const move = (e: PointerEvent) => {
        const r = canvas.getBoundingClientRect();
        opts.set('x', Math.round(Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100))));
        opts.set('y', Math.round(Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100))));
        if ('pos' in opts.values) opts.set('pos', 'custom');
        redraw();
      };
      canvas.addEventListener('pointerdown', (e) => {
        canvas.setPointerCapture(e.pointerId);
        move(e);
      });
      canvas.addEventListener('pointermove', (e) => canvas.hasPointerCapture(e.pointerId) && move(e));
    }

    const extrasEl = (cfg.extras ?? []).map((x) => {
      const status = h('div', { class: 'tk-hint' });
      const drop = dropzone({
        accept: x.accept,
        label: x.label,
        hint: x.hint,
        compact: true,
        paste: false,
        onFiles: (f) => {
          status.textContent = 'Loading…';
          x.load(f[0]).then(
            (val) => {
              st[x.key] = val;
              status.textContent = `${f[0].name}${x.describe ? ' · ' + x.describe(val) : ''}`;
              setChildren(errHost);
              if (v && !v.paused) {
                v.pause();
                onPause();
              }
              redraw();
            },
            (e) => {
              status.textContent = '';
              setChildren(status, notice(e?.message ?? 'This file could not be read.', 'error'));
            },
          );
        },
      });
      return h('div', { class: 'tk-col', style: 'gap:6px;margin-bottom:12px' }, drop, status);
    });

    async function go() {
      if (!file || !v) return;
      setChildren(errHost);
      setChildren(resultHost);
      if (!v.paused) {
        v.pause();
        onPause();
      }
      runBtn.disabled = true;
      try {
        cfg.check?.(opts.values, st);
        if (!canReencode()) throw new Error(NO_ENCODER);
        const f = cfg.format ? cfg.format(opts.values) : out.format();
        if (!f) throw new Error(NO_ENCODER);
        const o = { ...opts.values };
        const { w, h: hh } = sizeOf();
        const n = loops();
        const audio = wantsAudio();
        const src = file;
        const blob = await runner.run(async ({ signal, progress }) => {
          const clip = await loadVideo(src, { muted: !audio });
          attachHidden(clip);
          let sa: SceneAudio | null = null;
          try {
            return await recordScene({
              width: w,
              height: hh,
              fps: cfg.fps?.(o) ?? 30,
              format: f,
              videoBitsPerSecond: rate(w, hh),
              audio,
              signal,
              previewHost: runner.previewHost,
              run: async (s) => {
                const dur = clip.duration;
                if (s.ac && s.dest) {
                  const node = s.ac.createMediaElementSource(clip);
                  if (cfg.audio) sa = cfg.audio(s.ac, node, s.dest, o, st, dur * n);
                  else node.connect(s.dest);
                }
                for (let i = 0; i < n; i++) {
                  s.pause();
                  await seekTo(clip, 0);
                  throwIfAborted(signal);
                  const draw = (t: number) => {
                    s.g.fillStyle = '#000';
                    s.g.fillRect(0, 0, s.W, s.H);
                    cfg.draw(s.g, clip, s.W, s.H, t, o, st, false);
                    const at = i * dur + t;
                    const left = dur * n - at;
                    progress(Math.min(1, at / (dur * n)), `Encoding… ${Math.round((at / (dur * n)) * 100)}% · ${fmtTime(Math.max(0, left), 0)} left`);
                  };
                  draw(0);
                  s.resume();
                  if (i === 0) sa?.start(0);
                  await playClip(clip, dur, draw, signal);
                }
              },
            });
          } finally {
            (sa as SceneAudio | null)?.stop();
            clip.remove();
            disposeVideo(clip);
          }
        });
        if (blob) setChildren(resultHost, resultCard(blob, `${baseName(file.name)}${cfg.suffix}.${f.ext}`, file.size, ctx.signal));
      } catch (e: any) {
        setChildren(errHost, notice(e?.message ?? String(e), 'error'));
      } finally {
        runBtn.disabled = false;
      }
    }

    const workspace = h(
      'div',
      { class: 'tk-side', hidden: true },
      h('div', { class: 'tk-col' }, panel('Settings', extrasEl, opts.el, cfg.controls?.(st, redraw) ?? null), cfg.format ? null : panel('Output', out.el)),
      h(
        'div',
        { class: 'tk-col' },
        panel(
          null,
          stage,
          h('div', { class: 'mx-transport', style: 'margin-top:10px' }, playBtn, scrub, timeEl),
          cfg.drag ? h('div', { class: 'tk-hint', style: 'margin-top:6px' }, 'Drag on the preview to move it.') : null,
          info,
          planEl,
          h('div', { style: 'margin-top:12px' }, row(runBtn)),
          h('div', { class: 'tk-hint', style: 'margin-top:8px' }, REALTIME_NOTE),
          h('div', { style: 'margin-top:12px' }, runner.el),
          errHost,
        ),
        resultHost,
      ),
    );
    const status = h('div');
    const drop = dropzone({
      accept: VIDEO_ACCEPT,
      ctx,
      label: 'Drop a video here or click to choose',
      hint: 'MP4, WebM, MOV… · Processed on your device, never uploaded',
      onFiles: (f) => void load(f[0]),
    });
    async function load(f: File) {
      setChildren(status, notice('Opening video…', 'info'));
      setChildren(resultHost);
      try {
        const nv = await loadVideo(f, { muted: false });
        if (v) {
          onPause();
          v.remove();
          disposeVideo(v);
        }
        graph = null;
        v = nv;
        file = f;
        attachHidden(nv);
        nv.addEventListener('ended', onPause);
        scrub.max = String(nv.duration);
        info.textContent = `${f.name} · ${nv.videoWidth}×${nv.videoHeight} · ${fmtTime(nv.duration)} · ${formatBytes(f.size)}`;
        workspace.hidden = false;
        drop.classList.add('compact');
        setChildren(status);
        // Show a frame that is usually not black.
        await seekTo(nv, Math.min(0.5, nv.duration / 4));
        redraw();
      } catch (e: any) {
        setChildren(status, notice(e?.message ?? String(e), 'error'));
      }
    }
    ctx.signal.addEventListener('abort', () => {
      cancelAnimationFrame(raf);
      graph?.audio.stop();
      v?.remove();
      disposeVideo(v);
    });
    root.append(stack(cfg.intro ?? null, canReencode() ? null : notice(NO_ENCODER, 'warn'), drop, status, workspace));
  };
}
