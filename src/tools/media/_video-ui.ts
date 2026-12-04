/**
 * Media group: shared video UI (range timeline with thumbnails, output controls, encode runner,
 * and the videoEditTool factory used by crop/compress/resize/mute/rotate/speed/convert).
 */
import type { ToolMount, ToolContext } from '../types';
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
  select,
  checkbox,
  progressBar,
  downloadBlob,
  statGrid,
  icon,
  type Child,
} from '../../lib/ui';
import { renderOptions, type OptionSpec, type OptionValues } from '../../lib/options';
import { VIDEO_ACCEPT, fmtTime } from './_audio';
import { canReencode, defaultFormat, disposeVideo, loadVideo, reencodeVideo, seekTo, videoFormats, type FrameTransform, type VideoFormat } from './_video';
import { ffmpegNotice, runFfmpeg } from './_ffmpeg';
import { ensureStyle } from './_style';

// ---------------------------------------------------------------------------
// Range timeline with thumbnails
// ---------------------------------------------------------------------------
export class RangeTimeline {
  el: HTMLElement;
  duration = 0;
  start = 0;
  end = 0;
  playhead = 0;
  private strip: HTMLDivElement;
  private sel: HTMLDivElement;
  private dimL: HTMLDivElement;
  private dimR: HTMLDivElement;
  private hl: HTMLDivElement;
  private hr: HTMLDivElement;
  private play: HTMLDivElement;
  private hover: HTMLDivElement;
  private thumbJob = 0;
  constructor(private o: { onChange?: (s: number, e: number, done: boolean) => void; onSeek?: (t: number) => void; height?: number; minLen?: number; range?: boolean }) {
    ensureStyle();
    this.strip = h('div', { class: 'mx-strip' });
    this.sel = h('div', { class: 'mx-sel' });
    this.dimL = h('div', { class: 'mx-dim' });
    this.dimR = h('div', { class: 'mx-dim' });
    const mk = (s: string) => h('div', { class: 'mx-handle', dataset: { h: s }, tabindex: 0, role: 'slider', 'aria-label': s === 'l' ? 'Start' : 'End' });
    this.hl = mk('l');
    this.hr = mk('r');
    this.play = h('div', { class: 'mx-play' });
    this.hover = h('div', { class: 'mx-hover', hidden: true });
    const range = o.range !== false;
    this.el = h('div', { class: 'mx-wave mx-timeline', style: { height: (o.height ?? 64) + 'px' } }, this.strip, range ? [this.dimL, this.dimR, this.sel, this.hl, this.hr] : null, this.play, this.hover);
    this.bind();
  }
  setDuration(d: number) {
    this.duration = d;
    this.start = 0;
    this.end = d;
    this.layout();
  }
  setRange(s: number, e: number, fire = false) {
    const min = Math.min(this.o.minLen ?? 0.1, this.duration);
    s = Math.max(0, Math.min(s, this.duration));
    e = Math.max(0, Math.min(e, this.duration));
    if (e < s) [s, e] = [e, s];
    if (e - s < min) {
      if (s + min <= this.duration) e = s + min;
      else s = e - min;
    }
    this.start = s;
    this.end = e;
    this.layout();
    if (fire) this.o.onChange?.(s, e, true);
  }
  setPlayhead(t: number) {
    this.playhead = t;
    this.layout();
  }
  private pct(t: number) {
    return this.duration ? (t / this.duration) * 100 : 0;
  }
  private layout() {
    const a = this.pct(this.start);
    const b = this.pct(this.end);
    this.sel.style.left = a + '%';
    this.sel.style.width = b - a + '%';
    this.hl.style.left = `clamp(8px, ${a}%, calc(100% - 8px))`;
    this.hr.style.left = `clamp(8px, ${b}%, calc(100% - 8px))`;
    this.dimL.style.left = '0';
    this.dimL.style.width = a + '%';
    this.dimR.style.left = b + '%';
    this.dimR.style.right = '0';
    this.play.style.left = this.pct(this.playhead) + '%';
    this.hl.setAttribute('aria-valuetext', fmtTime(this.start));
    this.hr.setAttribute('aria-valuetext', fmtTime(this.end));
  }
  private timeAt(x: number) {
    const r = this.el.getBoundingClientRect();
    return Math.max(0, Math.min(1, (x - r.left) / Math.max(1, r.width))) * this.duration;
  }
  private bind() {
    let mode: 'l' | 'r' | 'move' | 'seek' | null = null;
    let sx = 0;
    let moved = false;
    let anchor = 0;
    let s0 = 0;
    let e0 = 0;
    const range = this.o.range !== false;
    this.el.addEventListener('pointerdown', (e) => {
      if (!this.duration || e.button > 0) return;
      const t = this.timeAt(e.clientX);
      const hEl = (e.target as HTMLElement).closest('[data-h]') as HTMLElement | null;
      mode = hEl && range ? (hEl.dataset.h as 'l' | 'r') : range && t > this.start && t < this.end && this.end - this.start < this.duration - 0.01 ? 'move' : 'seek';
      sx = e.clientX;
      moved = false;
      anchor = t;
      s0 = this.start;
      e0 = this.end;
      this.el.setPointerCapture(e.pointerId);
      if (mode === 'seek') this.o.onSeek?.(t);
      e.preventDefault();
    });
    this.el.addEventListener('pointermove', (e) => {
      if (!this.duration) return;
      const t = this.timeAt(e.clientX);
      if (!mode) {
        this.hover.hidden = false;
        this.hover.textContent = fmtTime(t);
        this.hover.style.left = Math.max(4, Math.min(96, this.pct(t))) + '%';
        return;
      }
      if (Math.abs(e.clientX - sx) > 3) moved = true;
      if (!moved) return;
      this.hover.hidden = true;
      const min = this.o.minLen ?? 0.1;
      if (mode === 'l') this.setRange(Math.min(t, this.end - min), this.end);
      else if (mode === 'r') this.setRange(this.start, Math.max(t, this.start + min));
      else if (mode === 'move') {
        const len = e0 - s0;
        const ns = Math.max(0, Math.min(this.duration - len, s0 + t - anchor));
        this.setRange(ns, ns + len);
      } else this.o.onSeek?.(t);
      if (mode !== 'seek') {
        this.o.onChange?.(this.start, this.end, false);
        this.o.onSeek?.(mode === 'r' ? this.end : this.start);
      }
    });
    const up = (e: PointerEvent) => {
      if (!mode) return;
      if (!moved && mode === 'move') this.o.onSeek?.(this.timeAt(e.clientX));
      if (moved && mode !== 'seek') this.o.onChange?.(this.start, this.end, true);
      mode = null;
    };
    this.el.addEventListener('pointerup', up);
    this.el.addEventListener('pointercancel', up);
    this.el.addEventListener('pointerleave', () => (this.hover.hidden = true));
    const key = (side: 'l' | 'r') => (e: KeyboardEvent) => {
      const step = e.shiftKey ? 1 : 0.1;
      const d = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -step : e.key === 'ArrowRight' || e.key === 'ArrowUp' ? step : 0;
      if (!d) return;
      e.preventDefault();
      if (side === 'l') this.setRange(Math.min(this.start + d, this.end - 0.1), this.end, true);
      else this.setRange(this.start, Math.max(this.end + d, this.start + 0.1), true);
      this.o.onSeek?.(side === 'l' ? this.start : this.end);
    };
    this.hl.addEventListener('keydown', key('l'));
    this.hr.addEventListener('keydown', key('r'));
  }
  /** Fill the strip with thumbnails (progressively). */
  async thumbnails(file: Blob, signal?: AbortSignal) {
    const job = ++this.thumbJob;
    this.strip.replaceChildren();
    let v: HTMLVideoElement | null = null;
    try {
      v = await loadVideo(file);
      const r = this.el.getBoundingClientRect();
      const hh = r.height || 64;
      const tw = Math.max(40, hh * (v.videoWidth / v.videoHeight));
      const n = Math.max(3, Math.min(24, Math.round((r.width || 600) / tw)));
      const cs = Array.from({ length: n }, () => {
        const c = h('canvas', { width: Math.round(tw * 1.5), height: Math.round(hh * 1.5) });
        this.strip.append(c);
        return c;
      });
      for (let i = 0; i < n; i++) {
        if (job !== this.thumbJob || signal?.aborted) return;
        await seekTo(v, ((i + 0.5) / n) * v.duration, 3000);
        const c = cs[i];
        const g = c.getContext('2d')!;
        const s = Math.max(c.width / v.videoWidth, c.height / v.videoHeight);
        g.drawImage(v, (c.width - v.videoWidth * s) / 2, (c.height - v.videoHeight * s) / 2, v.videoWidth * s, v.videoHeight * s);
      }
    } catch {
      /* thumbnails are optional */
    } finally {
      disposeVideo(v);
    }
  }
}

// ---------------------------------------------------------------------------
// Output controls (format + quality)
// ---------------------------------------------------------------------------
export function outputControls(o: { withAudio?: () => boolean; quality?: boolean } = {}) {
  const all = videoFormats(true);
  const fmt = select(all.map((f) => ({ value: f.id, label: f.label })), { value: defaultFormat(all)?.id });
  const quality = select(
    [
      { value: 'auto', label: 'Automatic (match the source)' },
      { value: '0.5', label: 'Smaller file' },
      { value: '1', label: 'Balanced' },
      { value: '2', label: 'High quality' },
    ],
    { value: 'auto' },
  );
  const el = h(
    'div',
    { class: 'tk-col' },
    h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Output format'), fmt),
    o.quality !== false ? h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Quality'), quality) : null,
    h('div', { class: 'tk-hint' }, all.some((f) => f.id === 'mp4') ? 'Your browser can record MP4 and WebM.' : 'Your browser records WebM. Use the optional ffmpeg engine for MP4.'),
  );
  return {
    el,
    formats: all,
    format(): VideoFormat | undefined {
      return all.find((f) => f.id === fmt.value) ?? all[0];
    },
    /** Bits per second for the given output size. */
    bitrate(w: number, hh: number, fps = 30, sourceBps?: number): number {
      const base = Math.max(300_000, Math.min(25_000_000, w * hh * fps * 0.09));
      if (quality.value === 'auto') return sourceBps ? Math.min(base * 2, Math.max(base * 0.6, sourceBps)) : base;
      return base * Number(quality.value);
    },
  };
}

// ---------------------------------------------------------------------------
// Encode runner: progress, cancel, live preview, result card
// ---------------------------------------------------------------------------
export function resultCard(blob: Blob, name: string, sourceSize: number, signal: AbortSignal, kind: 'video' | 'image' = 'video'): HTMLElement {
  const url = URL.createObjectURL(blob);
  signal.addEventListener('abort', () => URL.revokeObjectURL(url));
  const media = kind === 'video' ? h('video', { controls: true, src: url, playsInline: true, style: 'width:100%;max-height:60vh;background:#000;border-radius:10px' }) : h('img', { src: url, alt: name, style: 'max-width:100%;border-radius:10px;display:block;margin:0 auto' });
  const pct = sourceSize ? Math.round((blob.size / sourceSize) * 100) : 0;
  return panel(
    { title: 'Result', actions: [button('Download', { variant: 'primary', icon: 'download', onClick: () => downloadBlob(blob, name) })] },
    media,
    h('div', { style: 'margin-top:10px' }, statGrid([
      { label: 'File', value: name },
      { label: 'Size', value: formatBytes(blob.size), hint: sourceSize ? `${pct}% of the original (${formatBytes(sourceSize)})` : undefined },
    ])),
  );
}

export function encodeRunner(signal: AbortSignal) {
  const prog = progressBar();
  const label = h('div', { class: 'tk-hint' });
  const live = h('div', { style: 'margin-top:10px' });
  let ctrl: AbortController | null = null;
  const cancel = button('Cancel', { size: 'sm', variant: 'ghost', icon: 'x', onClick: () => ctrl?.abort() });
  const el = h('div', { class: 'tk-col', hidden: true, style: 'gap:8px' }, h('div', { class: 'tk-row between' }, label, cancel), prog, live);
  signal.addEventListener('abort', () => ctrl?.abort());
  return {
    el,
    previewHost: live,
    async run<T>(fn: (api: { signal: AbortSignal; progress: (f: number | null, text?: string) => void }) => Promise<T>): Promise<T | null> {
      ctrl = new AbortController();
      el.hidden = false;
      prog.set(0);
      label.textContent = 'Starting…';
      try {
        return await fn({
          signal: ctrl.signal,
          progress: (f, text) => {
            prog.set(f);
            if (text) label.textContent = text;
          },
        });
      } catch (e: any) {
        if (e?.name === 'AbortError' || ctrl.signal.aborted) return null;
        throw e;
      } finally {
        el.hidden = true;
        live.replaceChildren();
        ctrl = null;
      }
    },
  };
}

// ---------------------------------------------------------------------------
// Video loader panel (drop + preview + info)
// ---------------------------------------------------------------------------
export interface LoadedVideo {
  file: File;
  url: string;
  /** Detached element for metadata (videoWidth etc.). */
  meta: HTMLVideoElement;
}

export const REALTIME_NOTE = 'Browsers re-encode video in real time: a 1-minute clip takes about a minute. Keep this tab open and visible while it works.';

// ---------------------------------------------------------------------------
// videoEditTool factory
// ---------------------------------------------------------------------------
export interface EditPlan extends FrameTransform {
  width: number;
  height: number;
  speed?: number;
  audio: boolean;
  fps?: number;
  /** Override the bitrate (bits/s). */
  bitrate?: number;
}
export interface VideoEditConfig {
  options?: OptionSpec[];
  plan: (v: HTMLVideoElement, o: OptionValues, extra: { crop?: { x: number; y: number; w: number; h: number } }) => EditPlan;
  suffix: string;
  runLabel: string;
  intro?: Child;
  /** Interactive crop rectangle over the preview. */
  cropOverlay?: boolean;
  /** Lossless shortcut; return null to fall back to re-encoding. */
  fastPath?: (file: File, o: OptionValues) => Promise<{ blob: Blob; ext: string } | null>;
  /** Optional ffmpeg command for this edit. */
  ffmpeg?: (o: OptionValues, inName: string, ext: string) => { args: string[]; out: string; mime: string } | null;
  ffmpegLabel?: string;
  /** Decide ffmpeg use from the options instead of showing a checkbox. */
  ffmpegWhen?: (o: OptionValues) => boolean;
  /** Hide the format/quality controls (e.g. the tool sets its own). */
  quality?: boolean;
  describe?: (plan: EditPlan, v: HTMLVideoElement, o: OptionValues) => string;
  /** Preview CSS transform for live feedback (rotate/flip). */
  previewStyle?: (o: OptionValues) => string;
}

export function videoEditTool(cfg: VideoEditConfig): ToolMount {
  return (root: HTMLElement, ctx: ToolContext) => {
    ensureStyle();
    let file: File | null = null;
    let meta: HTMLVideoElement | null = null;
    let url = '';
    ctx.signal.addEventListener('abort', () => {
      if (url) URL.revokeObjectURL(url);
      disposeVideo(meta);
    });
    const opts = cfg.options?.length ? renderOptions(cfg.options, () => onOpts(), { stack: true }) : null;
    const out = outputControls({ quality: cfg.quality });
    const useFf = checkbox(cfg.ffmpegLabel ?? 'Use the ffmpeg engine (more formats; downloads ~31 MB once)', { checked: false, onChange: () => syncFf() });
    const ffBox = cfg.ffmpeg ? h('div', { class: 'tk-col', style: 'gap:6px' }, cfg.ffmpegWhen ? null : useFf, ffmpegNotice()) : null;
    const wantFf = () => !!cfg.ffmpeg && (cfg.ffmpegWhen ? cfg.ffmpegWhen(opts?.values ?? {}) : useFf.input.checked);
    const syncFf = () => {
      out.el.hidden = wantFf();
      if (ffBox) ffBox.hidden = cfg.ffmpegWhen ? !wantFf() : false;
    };
    const video = h('video', { controls: true, playsInline: true, preload: 'metadata', style: 'max-width:100%;max-height:60vh;display:block' }) as HTMLVideoElement;
    const overlayHost = h('div', { style: 'position:absolute;inset:0;pointer-events:none' });
    const stageInner = h('div', { style: 'position:relative;display:inline-block;max-width:100%' }, video, overlayHost);
    const stage = h('div', { class: 'mx-stage', style: 'background:#000' }, stageInner);
    const info = h('div', { class: 'mx-sub' });
    const planInfo = h('div', { class: 'tk-hint' });
    const resultHost = h('div');
    const errHost = h('div');
    const runner = encodeRunner(ctx.signal);
    const runBtn = button(cfg.runLabel, { variant: 'primary', size: 'lg', icon: 'play', onClick: () => void go() });

    // crop rectangle (in source pixels)
    let crop: { x: number; y: number; w: number; h: number } | undefined;
    let cropBox: HTMLElement | null = null;
    function drawCrop() {
      if (!cropBox || !meta || !crop) return;
      const vw = meta.videoWidth;
      const vh = meta.videoHeight;
      cropBox.style.left = (crop.x / vw) * 100 + '%';
      cropBox.style.top = (crop.y / vh) * 100 + '%';
      cropBox.style.width = (crop.w / vw) * 100 + '%';
      cropBox.style.height = (crop.h / vh) * 100 + '%';
    }
    function setupCrop() {
      if (!cfg.cropOverlay || !meta) return;
      cropBox = h('div', { class: 'mx-crop', style: 'pointer-events:auto' }, ['nw', 'ne', 'sw', 'se'].map((k) => h('b', { dataset: { h: k } })));
      setChildren(overlayHost, cropBox);
      let drag: { mode: string; sx: number; sy: number; c: typeof crop } | null = null;
      cropBox.addEventListener('pointerdown', (e) => {
        if (!crop) return;
        e.preventDefault();
        e.stopPropagation();
        cropBox!.setPointerCapture(e.pointerId);
        drag = { mode: (e.target as HTMLElement).dataset.h ?? 'move', sx: e.clientX, sy: e.clientY, c: { ...crop } };
      });
      cropBox.addEventListener('pointermove', (e) => {
        if (!drag || !meta || !drag.c) return;
        const r = overlayHost.getBoundingClientRect();
        const kx = meta.videoWidth / r.width;
        const ky = meta.videoHeight / r.height;
        const dx = (e.clientX - drag.sx) * kx;
        const dy = (e.clientY - drag.sy) * ky;
        const c = { ...drag.c };
        const ratio = aspectOf();
        const W = meta.videoWidth;
        const H = meta.videoHeight;
        if (drag.mode === 'move') {
          c.x = Math.max(0, Math.min(W - c.w, c.x + dx));
          c.y = Math.max(0, Math.min(H - c.h, c.y + dy));
        } else {
          const left = drag.mode.includes('w');
          const top = drag.mode.includes('n');
          let nw = Math.max(16, left ? c.w - dx : c.w + dx);
          let nh = Math.max(16, top ? c.h - dy : c.h + dy);
          if (ratio) {
            if (Math.abs(dx) > Math.abs(dy)) nh = nw / ratio;
            else nw = nh * ratio;
          }
          const ax = left ? c.x + c.w : c.x;
          const ay = top ? c.y + c.h : c.y;
          nw = Math.min(nw, left ? ax : W - ax);
          nh = Math.min(nh, top ? ay : H - ay);
          if (ratio) {
            if (nw / nh > ratio) nw = nh * ratio;
            else nh = nw / ratio;
          }
          c.w = nw;
          c.h = nh;
          c.x = left ? ax - nw : ax;
          c.y = top ? ay - nh : ay;
        }
        crop = { x: Math.round(c.x), y: Math.round(c.y), w: Math.round(c.w), h: Math.round(c.h) };
        drawCrop();
        updatePlan();
      });
      const end = () => (drag = null);
      cropBox.addEventListener('pointerup', end);
      cropBox.addEventListener('pointercancel', end);
      resetCrop();
    }
    function aspectOf(): number | null {
      const a = opts?.values.aspect as string | undefined;
      if (!a || a === 'free') return null;
      const [x, y] = a.split(':').map(Number);
      return x / y;
    }
    function resetCrop() {
      if (!meta || !cfg.cropOverlay) return;
      const W = meta.videoWidth;
      const H = meta.videoHeight;
      const r = aspectOf();
      let w = W;
      let hh = H;
      if (r) {
        if (W / H > r) w = H * r;
        else hh = W / r;
      } else {
        w = W * 0.8;
        hh = H * 0.8;
      }
      crop = { x: Math.round((W - w) / 2), y: Math.round((H - hh) / 2), w: Math.round(w), h: Math.round(hh) };
      drawCrop();
      updatePlan();
    }
    function onOpts() {
      syncFf();
      if (cfg.cropOverlay) resetCrop();
      if (cfg.previewStyle) video.style.transform = cfg.previewStyle(opts?.values ?? {});
      updatePlan();
    }
    function updatePlan() {
      if (!meta) return;
      try {
        const p = cfg.plan(meta, opts?.values ?? {}, { crop });
        const dur = meta.duration / (p.speed ?? 1);
        const bps = (p.bitrate ?? out.bitrate(p.width, p.height, p.fps ?? 30, sourceBps())) + (p.audio ? 128000 : 0);
        planInfo.textContent = `${cfg.describe ? cfg.describe(p, meta, opts?.values ?? {}) + ' · ' : ''}Output ${Math.round(p.width / 2) * 2}×${Math.round(p.height / 2) * 2}${p.audio ? '' : ', no sound'} · about ${fmtTime(dur, 0)} · estimated ${formatBytes((bps * dur) / 8)}`;
      } catch (e: any) {
        planInfo.textContent = e?.message ?? String(e);
      }
    }
    const sourceBps = () => (file && meta && meta.duration ? (file.size * 8) / meta.duration : undefined);

    async function go() {
      if (!file) return;
      setChildren(errHost);
      setChildren(resultHost);
      const o = opts?.values ?? {};
      runBtn.disabled = true;
      try {
        const srcExt = (file.name.split('.').pop() || 'mp4').toLowerCase();
        if (cfg.fastPath && !wantFf()) {
          const fast = await cfg.fastPath(file, o);
          if (fast) {
            setChildren(resultHost, resultCard(fast.blob, `${baseName(file.name)}${cfg.suffix}.${fast.ext}`, file.size, ctx.signal), notice('Done instantly without re-encoding — the video quality is unchanged.', 'success'));
            return;
          }
        }
        if (wantFf()) {
          const spec = cfg.ffmpeg!(o, 'input.' + srcExt, srcExt);
          if (!spec) throw new Error('This option is not available with ffmpeg.');
          const status = h('div');
          setChildren(resultHost, status);
          const blob = await runFfmpeg({ button: runBtn, status, signal: ctx.signal, input: { name: 'input.' + srcExt, data: file }, args: spec.args, output: spec.out, mime: spec.mime });
          if (blob) setChildren(resultHost, resultCard(blob, `${baseName(file.name)}${cfg.suffix}.${spec.out.split('.').pop()}`, file.size, ctx.signal));
          return;
        }
        if (!meta) throw new Error(cfg.ffmpeg ? 'This browser cannot play this video, so it cannot re-encode it. Turn on the ffmpeg engine option instead.' : 'This browser cannot play this video, so it cannot re-encode it.');
        if (!canReencode()) throw new Error('Your browser cannot re-encode video (MediaRecorder with canvas capture is missing). Try the ffmpeg engine option or a recent Chrome, Edge or Firefox.');
        const p = cfg.plan(meta, o, { crop });
        const f = out.format();
        if (!f) throw new Error('Your browser cannot record video in any supported format.');
        const speed = p.speed ?? 1;
        const blob = await runner.run(({ signal, progress }) =>
          reencodeVideo({
            ...p,
            file: file!,
            start: 0,
            end: meta!.duration,
            mime: p.audio ? f.mime : f.mime.replace(/,\s*(opus|mp4a[^"]*)/, ''),
            videoBitsPerSecond: p.bitrate ?? out.bitrate(p.width, p.height, p.fps ?? 30, sourceBps()),
            signal,
            previewHost: runner.previewHost,
            onProgress: (x) => progress(x, `Encoding… ${Math.round(x * 100)}% · ${fmtTime((meta!.duration * (1 - x)) / speed, 0)} left`),
          }),
        );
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
      h('div', { class: 'tk-col' }, opts ? panel('Settings', opts.el) : null, panel('Output', out.el, ffBox ? h('div', { style: 'margin-top:12px' }, ffBox) : null)),
      h('div', { class: 'tk-col' }, panel(null, stage, h('div', { style: 'margin-top:10px' }, info), h('div', { style: 'margin-top:6px' }, planInfo), h('div', { class: 'tk-row', style: 'margin-top:12px' }, runBtn), h('div', { style: 'margin-top:12px' }, runner.el), errHost), resultHost),
    );
    const status = h('div');
    const drop = dropzone({ accept: VIDEO_ACCEPT, ctx, label: 'Drop a video here or click to choose', hint: 'MP4, WebM, MOV, MKV… · Processed on your device, never uploaded', onFiles: (f) => void load(f[0]) });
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
        stage.hidden = false;
        info.textContent = `${f.name} · ${m.videoWidth}×${m.videoHeight} · ${fmtTime(m.duration)} · ${formatBytes(f.size)}`;
        workspace.hidden = false;
        drop.classList.add('compact');
        setChildren(status);
        setupCrop();
        onOpts();
      } catch (e: any) {
        if (!cfg.fastPath && !cfg.ffmpeg) return void setChildren(status, notice(e?.message ?? String(e), 'error'));
        // The browser cannot play it, but lossless / ffmpeg paths may still work.
        disposeVideo(meta);
        meta = null;
        file = f;
        stage.hidden = true;
        info.textContent = `${f.name} · ${formatBytes(f.size)}`;
        planInfo.textContent = '';
        workspace.hidden = false;
        drop.classList.add('compact');
        setChildren(status, notice(`${e?.message ?? e} You can still try: ${cfg.fastPath ? 'the instant method (MP4/MOV), or ' : ''}the ffmpeg engine.`, 'warn'));
      }
    }
    syncFf();
    root.append(stack(cfg.intro ?? null, canReencode() ? null : notice('Your browser cannot re-encode video natively. You can still use the optional ffmpeg engine where offered.', 'warn'), drop, status, workspace));
    void row;
    void icon;
  };
}
