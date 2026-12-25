/** Audio visualizer: animated spectrum / waveform on a canvas, recorded as a video. */
import type { ToolMount } from '../types';
import { h, stack, panel, row, button, notice, dropzone, setChildren, baseName, formatBytes, loadImage, icon } from '../../lib/ui';
import { renderOptions, type OptionValues } from '../../lib/options';
import { AUDIO_ACCEPT, audioCtx, decodeAudioFile, fmtTime, hasWebAudio, makeBuffer, releaseAudioOn } from './_audio';
import { unsupportedAudioNotice } from './_audio-ui';
import { canReencode } from './_video';
import { REALTIME_NOTE, encodeRunner, resultCard } from './_video-ui';
import { NO_ENCODER, bitrateFor, drawFit, drawTextBlock, formatOption, pickFormat, recordScene, runClock } from './_vid-render';
import { ensureStyle } from './_style';

const SIZES: Record<string, [number, number]> = { wide: [1280, 720], square: [1080, 1080], tall: [720, 1280], full: [1920, 1080] };

/** Short built-in tune so the preview moves before a file is chosen. */
function demoTune(): AudioBuffer {
  const sr = 44100;
  const beat = 0.25;
  const notes = [57, 60, 64, 69, 64, 60, 55, 59, 62, 67, 62, 59, 53, 57, 60, 65, 60, 57, 55, 59, 62, 67, 71, 67];
  const d = new Float32Array(Math.round(notes.length * beat * sr) + sr);
  notes.forEach((m, i) => {
    const f = 440 * Math.pow(2, (m - 69) / 12);
    const s = Math.round(i * beat * sr);
    for (let k = 0; k < sr * 0.9 && s + k < d.length; k++) {
      const t = k / sr;
      const env = Math.min(1, t * 120) * Math.exp(-t * 4);
      d[s + k] += env * 0.2 * (Math.sin(2 * Math.PI * f * t) + 0.5 * Math.sin(4 * Math.PI * f * t) + 0.25 * Math.sin(6 * Math.PI * f * t));
      if (i % 6 === 0) d[s + k] += Math.exp(-t * 9) * 0.35 * Math.sin(2 * Math.PI * (55 + 60 * Math.exp(-t * 30)) * t);
    }
  });
  return makeBuffer([d], sr);
}

interface Paint {
  g: CanvasRenderingContext2D;
  W: number;
  H: number;
  an: AnalyserNode | null;
  t: number;
  dur: number;
  o: OptionValues;
  bg: HTMLImageElement | null;
}
function levels(an: AnalyserNode | null, n: number, t: number): number[] {
  if (!an) return Array.from({ length: n }, (_, i) => 0.18 + 0.12 * Math.sin(i * 0.5 + t * 2));
  const d = new Uint8Array(an.frequencyBinCount);
  an.getByteFrequencyData(d);
  const nyq = an.context.sampleRate / 2;
  const lo = 40;
  const hi = Math.min(14000, nyq * 0.95);
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = Math.floor(((lo * Math.pow(hi / lo, i / n)) / nyq) * d.length);
    const b = Math.max(a + 1, Math.floor(((lo * Math.pow(hi / lo, (i + 1) / n)) / nyq) * d.length));
    let m = 0;
    for (let k = a; k < b && k < d.length; k++) m = Math.max(m, d[k]);
    // Highs are naturally quieter: tilt them up a little.
    out.push(Math.min(1, Math.pow(m / 255, 1.7) * (0.85 + (0.5 * i) / n)));
  }
  return out;
}
function paint({ g, W, H, an, t, dur, o, bg }: Paint) {
  g.globalAlpha = 1;
  if (bg && o.bg === 'image') {
    drawFit(g, bg, bg.naturalWidth, bg.naturalHeight, W, H, 'cover');
    g.fillStyle = `rgba(0,0,0,${o.dim / 100})`;
    g.fillRect(0, 0, W, H);
  } else {
    if (o.bg === 'gradient') {
      const gr = g.createLinearGradient(0, 0, W, H);
      gr.addColorStop(0, o.c1);
      gr.addColorStop(1, o.c2);
      g.fillStyle = gr;
    } else g.fillStyle = o.c1;
    g.fillRect(0, 0, W, H);
  }
  const S = Math.min(W, H);
  const col = g.createLinearGradient(0, H * 0.25, W, H * 0.75);
  col.addColorStop(0, o.a);
  col.addColorStop(1, o.b);
  g.fillStyle = col;
  g.strokeStyle = col;
  const gain = o.gain / 100;
  const cy = o.title ? H * 0.56 : H * 0.5;
  if (o.style === 'bars' || o.style === 'mirror') {
    const n = Math.round(o.count);
    const lv = levels(an, n, t);
    const area = W * 0.86;
    const step = area / n;
    const bw = Math.max(2, step * 0.62);
    const max = H * (o.style === 'mirror' ? 0.3 : 0.5);
    const base = o.style === 'mirror' ? cy : H * 0.84;
    lv.forEach((v, i) => {
      const x = (W - area) / 2 + step * i + (step - bw) / 2;
      const hh = Math.max(bw, Math.min(1.15, v * gain) * max);
      g.beginPath();
      const y = o.style === 'mirror' ? base - hh : base - hh;
      const full = o.style === 'mirror' ? hh * 2 : hh;
      if (g.roundRect) g.roundRect(x, y, bw, full, bw / 2);
      else g.rect(x, y, bw, full);
      g.fill();
    });
  } else if (o.style === 'circle') {
    const n = Math.round(o.count);
    const lv = levels(an, n, t);
    const bass = (lv[0] + lv[1] + lv[2]) / 3;
    const r = S * (0.19 + 0.02 * bass * gain);
    g.lineCap = 'round';
    g.lineWidth = Math.max(2, ((2 * Math.PI * r) / (n * 2)) * 0.55);
    for (let i = 0; i < n * 2; i++) {
      const v = lv[i < n ? i : 2 * n - 1 - i];
      const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
      const len = S * 0.012 + Math.min(1.1, v * gain) * S * 0.2;
      g.beginPath();
      g.moveTo(W / 2 + Math.cos(a) * r, cy + Math.sin(a) * r);
      g.lineTo(W / 2 + Math.cos(a) * (r + len), cy + Math.sin(a) * (r + len));
      g.stroke();
    }
    if (bg) {
      g.save();
      g.beginPath();
      g.arc(W / 2, cy, r * 0.93, 0, Math.PI * 2);
      g.clip();
      g.translate(W / 2 - r, cy - r);
      drawFit(g, bg, bg.naturalWidth, bg.naturalHeight, r * 2, r * 2, 'cover');
      g.restore();
    }
  } else {
    const d = new Uint8Array(an ? an.fftSize : 1024);
    if (an) an.getByteTimeDomainData(d);
    else d.forEach((_, i) => (d[i] = 128 + 30 * Math.sin(i / 40 + t * 3)));
    g.lineWidth = Math.max(3, S * 0.008);
    g.lineJoin = 'round';
    g.beginPath();
    const n = Math.min(d.length, 1024);
    for (let i = 0; i < n; i++) {
      const x = W * 0.05 + (i / (n - 1)) * W * 0.9;
      const edge = Math.sin((i / (n - 1)) * Math.PI); // taper so the ends stay on the centre line
      const y = cy + ((d[i] - 128) / 128) * H * 0.38 * gain * edge;
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    }
    g.stroke();
  }
  const font = 'Inter Variable, Inter, system-ui, sans-serif';
  let below = H * 0.07 + S * 0.1;
  if (String(o.title ?? '').trim()) below = H * 0.07 + S * 0.01 + drawTextBlock(g, o.title, W / 2, H * 0.07, W * 0.86, { font, size: S * 0.07, bold: true, color: o.text, background: 'shadow', bgColor: '#000', bgOpacity: 0 }, 'top').h;
  if (String(o.sub ?? '').trim()) drawTextBlock(g, o.sub, W / 2, below, W * 0.86, { font, size: S * 0.038, bold: false, color: o.text, background: 'shadow', bgColor: '#000', bgOpacity: 0 }, 'top');
  if (o.bar && dur > 0) {
    const w = W * 0.86;
    const y = H * 0.935;
    g.globalAlpha = 0.25;
    g.fillStyle = o.text;
    g.fillRect((W - w) / 2, y, w, S * 0.008);
    g.globalAlpha = 1;
    g.fillStyle = col;
    g.fillRect((W - w) / 2, y, w * Math.min(1, t / dur), S * 0.008);
  }
}

const mount: ToolMount = (root, ctx) => {
  ensureStyle();
  if (!hasWebAudio()) return void root.append(stack(unsupportedAudioNotice()));
  releaseAudioOn(ctx.signal);
  let file: File | null = null;
  let buf: AudioBuffer = demoTune();
  let bg: HTMLImageElement | null = null;
  let src: AudioBufferSourceNode | null = null;
  let an: AnalyserNode | null = null;
  let startedAt = 0;
  let pos = 0;
  let raf = 0;
  let recording = false;

  const opts = renderOptions(
    [
      { key: 'style', label: 'Style', type: 'select', default: 'mirror', options: [{ value: 'mirror', label: 'Mirrored bars' }, { value: 'bars', label: 'Spectrum bars' }, { value: 'circle', label: 'Circle' }, { value: 'wave', label: 'Waveform line' }] },
      { key: 'size', label: 'Video size', type: 'select', default: 'wide', options: [{ value: 'wide', label: 'Landscape 1280×720' }, { value: 'full', label: 'Landscape 1920×1080' }, { value: 'square', label: 'Square 1080×1080' }, { value: 'tall', label: 'Portrait 720×1280' }] },
      { key: 'title', label: 'Title', type: 'text', default: 'My track' },
      { key: 'sub', label: 'Subtitle', type: 'text', placeholder: 'Artist or episode' },
      { key: 'a', label: 'Color 1', type: 'color', default: '#22d3ee' },
      { key: 'b', label: 'Color 2', type: 'color', default: '#a855f7' },
      { key: 'text', label: 'Text color', type: 'color', default: '#ffffff' },
      { key: 'bg', label: 'Background', type: 'segmented', default: 'gradient', options: [{ value: 'gradient', label: 'Gradient' }, { value: 'solid', label: 'Solid' }, { value: 'image', label: 'Image' }] },
      { key: 'c1', label: 'Background color', type: 'color', default: '#0b1020', showIf: (v) => v.bg !== 'image' },
      { key: 'c2', label: 'Second background color', type: 'color', default: '#2a1450', showIf: (v) => v.bg === 'gradient' },
      { key: 'dim', label: 'Darken the image', type: 'range', min: 0, max: 90, default: 45, unit: '%', showIf: (v) => v.bg === 'image' },
      { key: 'count', label: 'Number of bars', type: 'range', min: 16, max: 128, step: 4, default: 56, showIf: (v) => v.style !== 'wave' },
      { key: 'gain', label: 'Movement', type: 'range', min: 40, max: 200, default: 100, unit: '%' },
      { key: 'smooth', label: 'Smoothness', type: 'range', min: 0, max: 95, default: 78, unit: '%' },
      { key: 'bar', label: 'Show progress bar', type: 'checkbox', default: true },
      formatOption(),
      { key: 'limit', label: 'Record only the first (seconds)', type: 'number', min: 1, step: 1, placeholder: 'Whole track', hint: 'Leave empty to record the whole track.' },
    ],
    () => {
      if (an) an.smoothingTimeConstant = opts.values.smooth / 100;
      redraw();
    },
    { stack: true },
  );
  const canvas = h('canvas', { width: 1280, height: 720 }) as HTMLCanvasElement;
  const g = canvas.getContext('2d')!;
  const info = h('div', { class: 'mx-sub' }, 'Demo tune loaded. Add your own audio file above.');
  const timeEl = h('span', { class: 'mx-sub' });
  const playBtn = button('Play', { icon: 'play', onClick: () => (src ? stop() : play()) });
  const now = () => (src ? Math.min(buf.duration, pos + audioCtx().currentTime - startedAt) : pos);

  function redraw() {
    if (recording) return;
    const [W, H] = SIZES[opts.values.size] ?? SIZES.wide;
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
    const t = now();
    paint({ g, W, H, an: src ? an : null, t, dur: buf.duration, o: opts.values, bg });
    timeEl.textContent = `${fmtTime(t, 0)} / ${fmtTime(buf.duration, 0)}`;
  }
  function loop() {
    if (!src) return;
    redraw();
    raf = requestAnimationFrame(loop);
  }
  function play() {
    const ac = audioCtx();
    stop();
    if (pos >= buf.duration - 0.05) pos = 0;
    an = ac.createAnalyser();
    an.fftSize = 4096;
    an.smoothingTimeConstant = opts.values.smooth / 100;
    const s = ac.createBufferSource();
    s.buffer = buf;
    s.connect(an).connect(ac.destination);
    s.onended = () => {
      if (src !== s) return;
      src = null;
      pos = 0;
      done();
    };
    s.start(0, pos);
    startedAt = ac.currentTime;
    src = s;
    setChildren(playBtn, icon('pause'), h('span', null, 'Pause'));
    loop();
  }
  function done() {
    cancelAnimationFrame(raf);
    setChildren(playBtn, icon('play'), h('span', null, 'Play'));
    redraw();
  }
  function stop() {
    if (!src) return;
    pos = now();
    const s = src;
    src = null;
    s.onended = null;
    try {
      s.stop();
    } catch {
      /* already stopped */
    }
    done();
  }
  ctx.signal.addEventListener('abort', stop);

  const runner = encodeRunner(ctx.signal);
  const err = h('div', { style: 'margin-top:10px' });
  const result = h('div');
  const recBtn = button('Create video', { variant: 'primary', icon: 'video', onClick: () => void record() });
  async function record() {
    stop();
    setChildren(err);
    setChildren(result);
    recBtn.disabled = playBtn.disabled = true;
    recording = true;
    try {
      const o = { ...opts.values };
      const f = pickFormat(o.format);
      const [W, H] = SIZES[o.size] ?? SIZES.wide;
      const total = Number.isFinite(o.limit) && o.limit > 0 ? Math.min(buf.duration, o.limit) : buf.duration;
      const blob = await runner.run(({ signal, progress }) =>
        recordScene({
          width: W,
          height: H,
          format: f,
          audio: true,
          videoBitsPerSecond: bitrateFor(W, H),
          signal,
          previewHost: runner.previewHost,
          run: async (s) => {
            const ac = s.ac!;
            const a = ac.createAnalyser();
            a.fftSize = 4096;
            a.smoothingTimeConstant = o.smooth / 100;
            const node = ac.createBufferSource();
            node.buffer = buf;
            const gain = ac.createGain();
            node.connect(a).connect(gain).connect(s.dest!);
            const draw = (t: number) => {
              paint({ g: s.g, W: s.W, H: s.H, an: a, t, dur: total, o, bg });
              progress(t / total, `Recording ${Math.round((t / total) * 100)}% · ${fmtTime(total - t, 0)} left`);
            };
            draw(0);
            s.resume();
            node.start();
            if (total < buf.duration) {
              const at = ac.currentTime;
              const fade = Math.min(1, total / 4);
              gain.gain.setValueAtTime(1, at + total - fade);
              gain.gain.linearRampToValueAtTime(0, at + total);
            }
            try {
              await runClock(total, draw, signal);
            } finally {
              node.stop();
            }
          },
        }),
      );
      if (blob) setChildren(result, resultCard(blob, `${baseName(file?.name ?? 'demo')}-visualizer.${f.ext}`, 0, ctx.signal));
    } catch (e: any) {
      setChildren(err, notice(e?.message ?? String(e), 'error'));
    } finally {
      recording = false;
      recBtn.disabled = playBtn.disabled = false;
      redraw();
    }
  }
  const drop = dropzone({
    accept: AUDIO_ACCEPT,
    ctx,
    label: 'Drop an audio file here or click to choose',
    hint: 'MP3, WAV, M4A, OGG… · Never uploaded',
    onFiles: async (f) => {
      setChildren(err);
      info.textContent = 'Decoding audio…';
      try {
        const b = await decodeAudioFile(f[0], f[0].name);
        stop();
        buf = b;
        file = f[0];
        pos = 0;
        opts.set('title', baseName(f[0].name));
        info.textContent = `${f[0].name} · ${fmtTime(b.duration)} · ${formatBytes(f[0].size)}`;
        drop.classList.add('compact');
        redraw();
      } catch (e: any) {
        info.textContent = '';
        setChildren(err, notice(e?.message ?? String(e), 'error'));
      }
    },
  });
  const pic = dropzone({
    accept: 'image/*',
    label: 'Cover or background image (optional)',
    hint: 'Shown behind the bars or inside the circle',
    compact: true,
    paste: false,
    onFiles: async (f) => {
      try {
        bg = await loadImage(f[0]);
        if (opts.values.style !== 'circle') opts.set('bg', 'image');
        redraw();
      } catch {
        setChildren(err, notice('This image could not be opened. Use a JPG, PNG or WebP file.', 'error'));
      }
    },
  });
  root.append(
    stack(
      drop,
      canReencode() ? null : notice(NO_ENCODER, 'warn'),
      h(
        'div',
        { class: 'tk-side' },
        h('div', { class: 'tk-col' }, panel('Design', pic, h('div', { style: 'margin-top:12px' }, opts.el))),
        h('div', { class: 'tk-col' }, panel(null, h('div', { class: 'mx-stage' }, canvas), h('div', { style: 'margin-top:12px' }, row(playBtn, recBtn, timeEl)), h('div', { style: 'margin-top:8px' }, info), h('div', { class: 'tk-hint', style: 'margin-top:6px' }, REALTIME_NOTE.replace('re-encode', 'record')), h('div', { style: 'margin-top:12px' }, runner.el), err), result),
      ),
    ),
  );
  redraw();
};
export default mount;
