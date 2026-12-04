/**
 * Media group: signal synthesis (tones, sweeps, noise, DTMF) and small live-audio helpers.
 */
import { audioCtx, makeBuffer } from './_audio';

export type Wave = 'sine' | 'square' | 'sawtooth' | 'triangle';
export const WAVES: { value: Wave; label: string }[] = [
  { value: 'sine', label: 'Sine' },
  { value: 'square', label: 'Square' },
  { value: 'sawtooth', label: 'Sawtooth' },
  { value: 'triangle', label: 'Triangle' },
];

/** Band-limited-ish oscillator sample for phase in [0, 1). */
export function oscSample(type: Wave, ph: number): number {
  switch (type) {
    case 'square':
      return ph < 0.5 ? 1 : -1;
    case 'sawtooth':
      return 2 * ph - 1;
    case 'triangle':
      return ph < 0.5 ? 4 * ph - 1 : 3 - 4 * ph;
    default:
      return Math.sin(2 * Math.PI * ph);
  }
}

/** Additive (alias-free) version for square/saw/triangle up to Nyquist. */
function bandLimited(type: Wave, ph: number, f: number, sr: number): number {
  if (type === 'sine') return Math.sin(2 * Math.PI * ph);
  const maxH = Math.max(1, Math.floor(sr / 2 / Math.max(1, f)));
  if (maxH > 60) return oscSample(type, ph) * (type === 'square' ? 0.9 : 1);
  let v = 0;
  for (let k = 1; k <= maxH; k++) {
    const s = Math.sin(2 * Math.PI * k * ph);
    if (type === 'sawtooth') v += ((k % 2 ? 1 : -1) * s) / k;
    else if (type === 'square') {
      if (k % 2) v += s / k;
    } else if (k % 2) v += ((((k - 1) / 2) % 2 ? -1 : 1) * s) / (k * k);
  }
  return type === 'sawtooth' ? (2 / Math.PI) * v : type === 'square' ? (4 / Math.PI) * v * 0.9 : (8 / (Math.PI * Math.PI)) * v;
}

export function fadeEdges(d: Float32Array, sr: number, ms = 10) {
  const n = Math.min(Math.floor(d.length / 2), Math.round((sr * ms) / 1000));
  for (let i = 0; i < n; i++) {
    const g = i / n;
    d[i] *= g;
    d[d.length - 1 - i] *= g;
  }
}

export function toneSamples(type: Wave, freq: number, seconds: number, sr: number, volume: number): Float32Array {
  const n = Math.max(1, Math.round(seconds * sr));
  const d = new Float32Array(n);
  let ph = 0;
  const inc = freq / sr;
  for (let i = 0; i < n; i++) {
    d[i] = bandLimited(type, ph, freq, sr) * volume;
    ph += inc;
    ph -= Math.floor(ph);
  }
  fadeEdges(d, sr);
  return d;
}

export function sweepSamples(type: Wave, f1: number, f2: number, seconds: number, mode: 'linear' | 'log', sr: number, volume: number): Float32Array {
  const n = Math.max(1, Math.round(seconds * sr));
  const d = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const f = mode === 'log' ? f1 * Math.pow(f2 / f1, t) : f1 + (f2 - f1) * t;
    d[i] = bandLimited(type, ph, f, sr) * volume;
    ph += f / sr;
    ph -= Math.floor(ph);
  }
  fadeEdges(d, sr, 15);
  return d;
}
export function sweepFreqAt(f1: number, f2: number, t: number, mode: 'linear' | 'log') {
  return mode === 'log' ? f1 * Math.pow(f2 / f1, t) : f1 + (f2 - f1) * t;
}

export type NoiseColor = 'white' | 'pink' | 'brown' | 'blue' | 'violet';
export function noiseSamples(color: NoiseColor, n: number): Float32Array {
  const d = new Float32Array(n);
  let b0 = 0,
    b1 = 0,
    b2 = 0,
    b3 = 0,
    b4 = 0,
    b5 = 0,
    b6 = 0,
    last = 0,
    prevW = 0,
    prevD = 0;
  for (let i = 0; i < n; i++) {
    const w = Math.random() * 2 - 1;
    switch (color) {
      case 'pink': {
        // Paul Kellet's refined method
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856;
        b4 = 0.55 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.016898;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
        b6 = w * 0.115926;
        break;
      }
      case 'brown':
        last = (last + 0.02 * w) / 1.02;
        d[i] = last * 3.5;
        break;
      case 'blue': {
        d[i] = (w - prevW) * 0.5;
        prevW = w;
        break;
      }
      case 'violet': {
        const diff = w - prevW;
        d[i] = (diff - prevD) * 0.25;
        prevD = diff;
        prevW = w;
        break;
      }
      default:
        d[i] = w * 0.5;
    }
  }
  return d;
}

/** Make a buffer loop seamlessly by crossfading its tail into its head. */
export function makeLoopable(d: Float32Array, sr: number, xfadeSec = 0.25): Float32Array {
  const x = Math.min(Math.floor(d.length / 3), Math.round(xfadeSec * sr));
  const out = d.slice(0, d.length - x);
  for (let i = 0; i < x; i++) {
    const t = i / x;
    out[i] = out[i] * Math.sin((t * Math.PI) / 2) + d[d.length - x + i] * Math.cos((t * Math.PI) / 2);
  }
  return out;
}

export const DTMF: Record<string, [number, number]> = {
  '1': [697, 1209], '2': [697, 1336], '3': [697, 1477], A: [697, 1633],
  '4': [770, 1209], '5': [770, 1336], '6': [770, 1477], B: [770, 1633],
  '7': [852, 1209], '8': [852, 1336], '9': [852, 1477], C: [852, 1633],
  '*': [941, 1209], '0': [941, 1336], '#': [941, 1477], D: [941, 1633],
};
export function dtmfSequence(seq: string, toneMs: number, gapMs: number, pauseMs: number, sr: number, volume: number) {
  const parts: { ch: string; start: number; len: number }[] = [];
  let t = 0;
  for (const ch of seq) {
    if (ch === ',') {
      t += pauseMs / 1000;
      continue;
    }
    if (!DTMF[ch]) continue;
    parts.push({ ch, start: t, len: toneMs / 1000 });
    t += (toneMs + gapMs) / 1000;
  }
  const n = Math.max(1, Math.round(t * sr));
  const d = new Float32Array(n);
  for (const p of parts) {
    const [lo, hi] = DTMF[p.ch];
    const s0 = Math.round(p.start * sr);
    const len = Math.round(p.len * sr);
    const seg = new Float32Array(len);
    for (let i = 0; i < len; i++) seg[i] = (Math.sin((2 * Math.PI * lo * i) / sr) + Math.sin((2 * Math.PI * hi * i) / sr)) * 0.5 * volume;
    fadeEdges(seg, sr, 5);
    d.set(seg, s0);
  }
  return { samples: d, parts, duration: t };
}

/** Mono samples -> AudioBuffer (optionally stereo with pan -1..1). */
export function toBuffer(d: Float32Array, sr: number, stereo = false, pan = 0): AudioBuffer {
  if (!stereo) return makeBuffer([d], sr);
  const a = (pan + 1) * (Math.PI / 4);
  const l = d.map((v) => v * Math.cos(a) * Math.SQRT2);
  const r = d.map((v) => v * Math.sin(a) * Math.SQRT2);
  return makeBuffer([l, r], sr);
}

/** A live oscillator with click-free start/stop and smooth parameter changes. */
export class LiveTone {
  private osc: OscillatorNode | null = null;
  private gain: GainNode | null = null;
  private pan: StereoPannerNode | null = null;
  analyser: AnalyserNode | null = null;
  playing = false;
  constructor(public type: Wave = 'sine', public freq = 440, public volume = 0.3, public balance = 0) {}
  start() {
    if (this.playing) return;
    const ac = audioCtx();
    this.osc = ac.createOscillator();
    this.osc.type = this.type;
    this.osc.frequency.value = this.freq;
    this.gain = ac.createGain();
    this.gain.gain.value = 0;
    this.pan = ac.createStereoPanner();
    this.pan.pan.value = this.balance;
    this.analyser = ac.createAnalyser();
    this.analyser.fftSize = 2048;
    this.osc.connect(this.gain).connect(this.pan).connect(this.analyser).connect(ac.destination);
    this.osc.start();
    this.gain.gain.setTargetAtTime(this.volume, ac.currentTime, 0.015);
    this.playing = true;
  }
  stop() {
    if (!this.playing || !this.osc || !this.gain) return;
    const ac = audioCtx();
    const o = this.osc;
    this.gain.gain.setTargetAtTime(0, ac.currentTime, 0.015);
    o.stop(ac.currentTime + 0.12);
    this.osc = null;
    this.playing = false;
  }
  set(p: { type?: Wave; freq?: number; volume?: number; balance?: number }) {
    Object.assign(this, p);
    if (!this.playing) return;
    const ac = audioCtx();
    if (p.type && this.osc) this.osc.type = p.type;
    if (p.freq !== undefined && this.osc) this.osc.frequency.setTargetAtTime(p.freq, ac.currentTime, 0.01);
    if (p.volume !== undefined && this.gain) this.gain.gain.setTargetAtTime(p.volume, ac.currentTime, 0.02);
    if (p.balance !== undefined && this.pan) this.pan.pan.setTargetAtTime(p.balance, ac.currentTime, 0.02);
  }
}

/** Draw an analyser's spectrum (log frequency) into a canvas. */
export function drawSpectrum(c: HTMLCanvasElement, an: AnalyserNode, color: string, bg: string) {
  const r = c.getBoundingClientRect();
  const dpr = Math.min(2, devicePixelRatio || 1);
  if (c.width !== Math.round(r.width * dpr)) c.width = Math.round(r.width * dpr);
  if (c.height !== Math.round(r.height * dpr)) c.height = Math.round(r.height * dpr);
  const g = c.getContext('2d')!;
  const W = c.width,
    H = c.height;
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  const data = new Float32Array(an.frequencyBinCount);
  an.getFloatFrequencyData(data);
  const sr = an.context.sampleRate;
  g.fillStyle = color;
  for (let x = 0; x < W; x += 2) {
    const f = 20 * Math.pow(1000, x / W);
    const k = Math.min(data.length - 1, Math.round((f / (sr / 2)) * data.length));
    const db = data[k];
    const v = Math.max(0, Math.min(1, (db + 110) / 90));
    g.fillRect(x, H - v * H, 2, v * H);
  }
}
