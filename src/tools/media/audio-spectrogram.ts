/**
 * Audio Spectrogram: STFT image with linear/log/mel frequency scale, color maps, axes, PNG export.
 */
import type { ToolMount } from '../types';
import { h, stack, panel, row, button, busy, notice, dropzone, setChildren, formatBytes, baseName, downloadBlob, canvasToBlob, progressBar, debounce } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import { AUDIO_ACCEPT, BufferPlayer, decodeAudioFile, describeBuffer, fmtTime, hasWebAudio, releaseAudioOn } from './_audio';
import { FFT, hann } from './_dsp';
import { playButton, unsupportedAudioNotice } from './_audio-ui';
import { ensureStyle } from './_style';

const MAPS: Record<string, number[][]> = {
  magma: [[0, 0, 4], [28, 16, 68], [79, 18, 123], [129, 37, 129], [181, 54, 122], [229, 80, 100], [251, 135, 97], [254, 194, 135], [252, 253, 191]],
  inferno: [[0, 0, 4], [31, 12, 72], [85, 15, 109], [136, 34, 106], [186, 54, 85], [227, 89, 51], [249, 140, 10], [249, 201, 50], [252, 255, 164]],
  viridis: [[68, 1, 84], [72, 40, 120], [62, 74, 137], [49, 104, 142], [38, 130, 142], [31, 158, 137], [53, 183, 121], [109, 205, 89], [180, 222, 44], [253, 231, 37]],
  plasma: [[13, 8, 135], [84, 2, 163], [139, 10, 165], [185, 50, 137], [219, 92, 104], [244, 136, 73], [254, 188, 43], [240, 249, 33]],
  rainbow: [[0, 0, 80], [0, 0, 255], [0, 255, 255], [0, 255, 0], [255, 255, 0], [255, 128, 0], [255, 0, 0], [128, 0, 0]],
  gray: [[0, 0, 0], [255, 255, 255]],
  'gray-inverted': [[255, 255, 255], [0, 0, 0]],
};
function lut(name: string): Uint8ClampedArray {
  const stops = MAPS[name] ?? MAPS.magma;
  const t = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const x = (i / 255) * (stops.length - 1);
    const k = Math.min(stops.length - 2, Math.floor(x));
    const f = x - k;
    for (let c = 0; c < 3; c++) t[i * 3 + c] = stops[k][c] + (stops[k + 1][c] - stops[k][c]) * f;
  }
  return t;
}
const mel = (f: number) => 2595 * Math.log10(1 + f / 700);
const imel = (m: number) => 700 * (Math.pow(10, m / 2595) - 1);
const fmtF = (f: number) => (f >= 1000 ? `${+(f / 1000).toFixed(1)}k` : `${Math.round(f)}`);

const mount: ToolMount = (root, ctx) => {
  ensureStyle();
  if (!hasWebAudio()) return void root.append(stack(unsupportedAudioNotice()));
  releaseAudioOn(ctx.signal);
  let file: File | null = null;
  let buf: AudioBuffer | null = null;
  let job = 0;
  const player = new BufferPlayer(ctx.signal);
  const opts = renderOptions(
    [
      { key: 'scale', label: 'Frequency scale', type: 'segmented', default: 'log', options: [{ value: 'log', label: 'Log' }, { value: 'mel', label: 'Mel' }, { value: 'linear', label: 'Linear' }] },
      { key: 'map', label: 'Colors', type: 'select', default: 'magma', options: Object.keys(MAPS).map((k) => ({ value: k, label: k.charAt(0).toUpperCase() + k.slice(1).replace('-', ' ') })) },
      { key: 'fft', label: 'Detail (FFT size)', type: 'select', default: '2048', options: ['512', '1024', '2048', '4096', '8192'].map((v) => ({ value: v, label: `${v}${v === '512' ? ' (sharp in time)' : v === '8192' ? ' (sharp in pitch)' : ''}` })) },
      { key: 'range', label: 'Dynamic range', type: 'range', min: 40, max: 140, step: 5, default: 90, unit: ' dB' },
      { key: 'fmax', label: 'Max frequency', type: 'select', default: 'nyquist', options: [{ value: 'nyquist', label: 'Full range' }, { value: '16000', label: '16 kHz' }, { value: '8000', label: '8 kHz (speech)' }, { value: '4000', label: '4 kHz' }, { value: '2000', label: '2 kHz' }] },
      { key: 'channel', label: 'Channel', type: 'select', default: 'mix', options: [{ value: 'mix', label: 'Mix' }, { value: 'left', label: 'Left' }, { value: 'right', label: 'Right' }] },
      { key: 'width', label: 'Image width', type: 'number', default: 1600, min: 200, max: 8000, width: 'sm' },
      { key: 'height', label: 'Image height', type: 'number', default: 600, min: 100, max: 4000, width: 'sm' },
      { key: 'axes', label: 'Show axes and labels', type: 'checkbox', default: true },
    ],
    debounce(() => void draw(), 250),
  );
  const prog = progressBar();
  const progWrap = h('div', { hidden: true, style: 'margin-bottom:10px' }, prog);
  const host = h('div', { class: 'tk-preview plain', style: 'padding:0;min-height:200px' });
  let canvas: HTMLCanvasElement | null = null;

  async function draw() {
    if (!buf) return;
    const my = ++job;
    const o = opts.values;
    const b = buf;
    const sr = b.sampleRate;
    const N = Number(o.fft);
    const W = Math.max(200, Math.min(8000, Math.round(o.width) || 1600));
    const H = Math.max(100, Math.min(4000, Math.round(o.height) || 600));
    const fmax = o.fmax === 'nyquist' ? sr / 2 : Math.min(sr / 2, Number(o.fmax));
    const fmin = o.scale === 'linear' ? 0 : Math.max(20, sr / N);
    const sig = (() => {
      if (o.channel === 'left') return b.getChannelData(0);
      if (o.channel === 'right') return b.getChannelData(Math.min(1, b.numberOfChannels - 1));
      const m = new Float32Array(b.length);
      for (let c = 0; c < b.numberOfChannels; c++) {
        const d = b.getChannelData(c);
        for (let i = 0; i < m.length; i++) m[i] += d[i] / b.numberOfChannels;
      }
      return m;
    })();
    // row -> frequency bin mapping
    const binOf = new Float32Array(H);
    for (let y = 0; y < H; y++) {
      const t = 1 - (y + 0.5) / H;
      let f: number;
      if (o.scale === 'linear') f = fmin + t * (fmax - fmin);
      else if (o.scale === 'mel') f = imel(mel(fmin) + t * (mel(fmax) - mel(fmin)));
      else f = fmin * Math.pow(fmax / fmin, t);
      binOf[y] = (f / sr) * N;
    }
    const fft = new FFT(N);
    const win = hann(N);
    const re = new Float64Array(N);
    const im = new Float64Array(N);
    const pow = new Float64Array(N / 2 + 1);
    const img = new ImageData(W, H);
    const colors = lut(o.map);
    const span = b.length / W;
    const sub = Math.max(1, Math.min(6, Math.round(span / N)));
    const floor = -o.range;
    const norm = 4 / (N * N); // Hann window scaling so a full-scale sine is ~0 dB
    progWrap.hidden = false;
    let t0 = performance.now();
    for (let x = 0; x < W; x++) {
      pow.fill(0);
      for (let s = 0; s < sub; s++) {
        const center = Math.floor((x + (s + 0.5) / sub) * span);
        const off = center - N / 2;
        for (let i = 0; i < N; i++) {
          const j = off + i;
          re[i] = j >= 0 && j < sig.length ? sig[j] * win[i] : 0;
          im[i] = 0;
        }
        fft.transform(re, im);
        for (let k = 0; k <= N / 2; k++) pow[k] += (re[k] * re[k] + im[k] * im[k]) / sub;
      }
      for (let y = 0; y < H; y++) {
        const bf = binOf[y];
        const nextBf = y + 1 < H ? binOf[y + 1] : bf;
        const k0 = Math.floor(Math.min(bf, nextBf));
        const k1 = Math.max(k0, Math.floor(Math.max(bf, nextBf)));
        let p = 0;
        if (k1 > k0 + 1) for (let k = k0; k <= k1 && k <= N / 2; k++) p = Math.max(p, pow[k]);
        else {
          const k = Math.min(N / 2 - 1, Math.floor(bf));
          const f = bf - k;
          p = pow[k] * (1 - f) + pow[k + 1] * f;
        }
        const db = 10 * Math.log10(p * norm + 1e-20);
        const v = Math.max(0, Math.min(255, Math.round(((db - floor) / -floor) * 255)));
        const o4 = (y * W + x) * 4;
        img.data[o4] = colors[v * 3];
        img.data[o4 + 1] = colors[v * 3 + 1];
        img.data[o4 + 2] = colors[v * 3 + 2];
        img.data[o4 + 3] = 255;
      }
      if (performance.now() - t0 > 40) {
        prog.set(x / W);
        await new Promise((r) => setTimeout(r, 0));
        if (my !== job || ctx.signal.aborted) return;
        t0 = performance.now();
      }
    }
    progWrap.hidden = true;
    const axes = !!o.axes;
    const L = axes ? 64 : 0;
    const B = axes ? 36 : 0;
    const T = axes ? 12 : 0;
    const R = axes ? 16 : 0;
    const c = h('canvas', { width: W + L + R, height: H + T + B });
    const g = c.getContext('2d')!;
    if (axes) {
      g.fillStyle = '#111';
      g.fillRect(0, 0, c.width, c.height);
    }
    g.putImageData(img, L, T);
    if (axes) {
      g.fillStyle = '#ddd';
      g.strokeStyle = 'rgba(255,255,255,.35)';
      g.font = '12px ui-monospace, Menlo, monospace';
      g.textAlign = 'right';
      g.textBaseline = 'middle';
      const yOf = (f: number) => {
        let t: number;
        if (o.scale === 'linear') t = (f - fmin) / (fmax - fmin);
        else if (o.scale === 'mel') t = (mel(f) - mel(fmin)) / (mel(fmax) - mel(fmin));
        else t = Math.log(f / fmin) / Math.log(fmax / fmin);
        return T + (1 - t) * H;
      };
      const ticks = o.scale === 'linear'
        ? Array.from({ length: 9 }, (_, i) => fmin + ((fmax - fmin) * i) / 8)
        : [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000].filter((f) => f >= fmin && f <= fmax);
      for (const f of ticks) {
        const y = yOf(f);
        g.fillText(fmtF(f) + ' Hz', L - 6, y);
        g.beginPath();
        g.moveTo(L - 3, y);
        g.lineTo(L, y);
        g.stroke();
      }
      g.textAlign = 'center';
      g.textBaseline = 'top';
      const steps = [0.1, 0.25, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600];
      const step = steps.find((s) => (s / b.duration) * W >= 90) ?? 600;
      for (let t = 0; t <= b.duration + 1e-9; t += step) {
        const x = L + (t / b.duration) * W;
        g.fillText(fmtTime(t, step < 1 ? 2 : 0), x, T + H + 8);
        g.beginPath();
        g.moveTo(x, T + H);
        g.lineTo(x, T + H + 4);
        g.stroke();
      }
    }
    if (my !== job) return;
    canvas = c;
    c.style.maxWidth = '100%';
    c.style.display = 'block';
    setChildren(host, c);
  }

  const dl = button('Download PNG', { variant: 'primary', icon: 'download', onClick: () => busy(dl, async () => { if (canvas) downloadBlob(await canvasToBlob(canvas), `${baseName(file?.name ?? 'audio')}-spectrogram.png`); }) });
  const titleEl = h('span', null, 'Spectrogram');
  const infoEl = h('div', { class: 'mx-sub', style: 'margin:-6px 0 10px' });
  const workspace = h(
    'div',
    { class: 'tk-side', hidden: true },
    panel('Settings', opts.el),
    panel(null, h('div', { class: 'tk-panel-title' }, titleEl, row(playButton(player, { label: 'Play' }), dl)), infoEl, progWrap, host),
  );
  const status = h('div');
  const drop = dropzone({ accept: AUDIO_ACCEPT, ctx, label: 'Drop an audio file here or click to choose', hint: 'MP3, WAV, M4A, OGG, FLAC… · Analyzed on your device', onFiles: (f) => void load(f[0]) });
  async function load(f: File) {
    setChildren(status, notice('Decoding audio…', 'info'));
    try {
      const b = await decodeAudioFile(f, f.name);
      file = f;
      buf = b;
      player.setBuffer(b);
      titleEl.textContent = f.name;
      infoEl.textContent = `${describeBuffer(b)} · ${formatBytes(f.size)}`;
      workspace.hidden = false;
      drop.classList.add('compact');
      setChildren(status);
      await draw();
    } catch (e: any) {
      setChildren(status, notice(e?.message ?? String(e), 'error'));
    }
  }
  root.append(stack(drop, status, workspace));
};
export default mount;
