/**
 * Simple audio effects built on audioEffectTool: volume, fade, normalize, reverse,
 * remove silence, channels, vocal remover, reverb/echo.
 */
import { audioEffectTool, type ProcApi } from './_audio-ui';
import {
  applyFades,
  channelsOf,
  countClipped,
  dB,
  fmtDb,
  fmtTime,
  fromDb,
  makeBuffer,
  mixDown,
  peakOf,
  renderOffline,
  rmsOf,
  scaleChannels,
  type FadeCurve,
} from './_audio';
import { FFT, integratedLoudness, limit, biquadCoeffs, biquadRun } from './_dsp';
import { h, notice } from '../../lib/ui';
import type { ToolMount } from '../types';

const yieldUI = () => new Promise<void>((r) => setTimeout(r, 0));
const lufsText = (v: number) => (Number.isFinite(v) ? `${v.toFixed(1)} LUFS` : '—');

// ---------------------------------------------------------------------------
const volume = audioEffectTool({
  persistKey: 'volume',
  suffix: (o) => (o.gain >= 0 ? '-louder' : '-quieter'),
  options: [
    { key: 'gain', label: 'Volume change', type: 'range', min: -30, max: 30, step: 0.5, default: 6, format: (v) => `${v > 0 ? '+' : ''}${v} dB (${Math.round(fromDb(v) * 100)}%)` },
    { key: 'protect', label: 'Prevent clipping (soft limiter)', type: 'checkbox', default: true, hint: 'Keeps loud peaks from distorting when you boost a lot.' },
  ],
  presets: [
    { label: '−6 dB (half)', values: { gain: -6 } },
    { label: '+3 dB', values: { gain: 3 } },
    { label: '+6 dB (double)', values: { gain: 6 } },
    { label: '+12 dB', values: { gain: 12 } },
  ],
  process: (input, o) => {
    const ch = channelsOf(input);
    scaleChannels(ch, fromDb(o.gain));
    if (o.protect) limit(ch, input.sampleRate, fromDb(-0.3));
    return makeBuffer(ch, input.sampleRate);
  },
  stats: (i, out, o) => {
    const clipped = o.protect ? 0 : countClipped(Array.from({ length: out.numberOfChannels }, (_, k) => out.getChannelData(k)));
    return [
      { label: 'Peak before', value: fmtDb(dB(peakOf(i))) },
      { label: 'Peak after', value: fmtDb(dB(peakOf(out))), hint: clipped ? `${clipped.toLocaleString()} clipped samples` : undefined },
      { label: 'Loudness after', value: lufsText(integratedLoudness(channelsOf(out), out.sampleRate)) },
    ];
  },
  warn: (i, o) => {
    if (o.protect) return null;
    return peakOf(i) * fromDb(o.gain) > 1 ? 'Some peaks go above 0 dB and will clip (distort). Lower the gain or turn on "Prevent clipping".' : null;
  },
});

// ---------------------------------------------------------------------------
const fade = audioEffectTool({
  persistKey: 'fade',
  suffix: '-faded',
  options: [
    { key: 'fin', label: 'Fade in', type: 'range', min: 0, max: 20, step: 0.1, default: 2, unit: ' s' },
    { key: 'fout', label: 'Fade out', type: 'range', min: 0, max: 20, step: 0.1, default: 3, unit: ' s' },
    {
      key: 'curve',
      label: 'Curve',
      type: 'select',
      default: 'scurve',
      options: [
        { value: 'linear', label: 'Linear' },
        { value: 'scurve', label: 'S-curve (smooth)' },
        { value: 'exponential', label: 'Exponential (natural)' },
        { value: 'logarithmic', label: 'Logarithmic (fast)' },
      ],
    },
  ],
  process: (input, o) => {
    const ch = channelsOf(input);
    const total = input.duration;
    let fi = Math.min(o.fin, total);
    let fo = Math.min(o.fout, total);
    if (fi + fo > total) {
      const s = total / (fi + fo);
      fi *= s;
      fo *= s;
    }
    applyFades(ch, input.sampleRate, fi, fo, o.curve as FadeCurve);
    return makeBuffer(ch, input.sampleRate);
  },
  decorate: (wave, input, o) => {
    const r: { start: number; end: number; color: string }[] = [];
    if (o.fin > 0) r.push({ start: 0, end: Math.min(o.fin, input.duration), color: 'color-mix(in srgb, var(--accent) 18%, transparent)' });
    if (o.fout > 0) r.push({ start: Math.max(0, input.duration - o.fout), end: input.duration, color: 'color-mix(in srgb, var(--accent) 18%, transparent)' });
    wave.setRegions(r);
  },
});

// ---------------------------------------------------------------------------
const normalize = audioEffectTool({
  persistKey: 'normalize',
  suffix: '-normalized',
  options: [
    {
      key: 'mode',
      label: 'Normalize by',
      type: 'segmented',
      default: 'lufs',
      options: [
        { value: 'peak', label: 'Peak' },
        { value: 'lufs', label: 'Loudness (LUFS)' },
        { value: 'rms', label: 'RMS' },
      ],
    },
    { key: 'peak', label: 'Target peak', type: 'range', min: -20, max: 0, step: 0.1, default: -1, unit: ' dBFS', showIf: (v) => v.mode === 'peak' },
    { key: 'lufs', label: 'Target loudness', type: 'range', min: -30, max: -6, step: 0.5, default: -14, unit: ' LUFS', showIf: (v) => v.mode === 'lufs', hint: 'Spotify/YouTube ≈ −14, Apple Music −16, podcasts −16 to −19, broadcast −23.' },
    { key: 'rms', label: 'Target RMS', type: 'range', min: -40, max: -6, step: 0.5, default: -18, unit: ' dBFS', showIf: (v) => v.mode === 'rms' },
    { key: 'ceiling', label: 'Peak ceiling', type: 'range', min: -6, max: 0, step: 0.1, default: -1, unit: ' dBFS', showIf: (v) => v.mode !== 'peak', hint: 'A limiter keeps peaks below this level.' },
    { key: 'separate', label: 'Normalize channels separately', type: 'checkbox', default: false, showIf: (v) => v.mode === 'peak' },
  ],
  presets: [
    { label: 'Streaming −14 LUFS', values: { mode: 'lufs', lufs: -14 } },
    { label: 'Podcast −16 LUFS', values: { mode: 'lufs', lufs: -16 } },
    { label: 'Broadcast −23 LUFS', values: { mode: 'lufs', lufs: -23 } },
    { label: 'Peak −1 dB', values: { mode: 'peak', peak: -1 } },
  ],
  process: (input, o) => {
    const ch = channelsOf(input);
    const sr = input.sampleRate;
    if (o.mode === 'peak') {
      if (o.separate) for (const c of ch) scaleChannels([c], peakOf([c]) > 0 ? fromDb(o.peak) / peakOf([c]) : 1);
      else {
        const p = peakOf(ch);
        if (p > 0) scaleChannels(ch, fromDb(o.peak) / p);
      }
    } else {
      const cur = o.mode === 'lufs' ? integratedLoudness(ch, sr) : dB(rmsOf(ch));
      if (!Number.isFinite(cur)) throw new Error('This audio is silent, so there is nothing to normalize.');
      scaleChannels(ch, fromDb((o.mode === 'lufs' ? o.lufs : o.rms) - cur));
      limit(ch, sr, fromDb(o.ceiling));
    }
    return makeBuffer(ch, sr);
  },
  stats: (i, out) => {
    const a = channelsOf(i);
    const b = channelsOf(out);
    return [
      { label: 'Loudness', value: `${lufsText(integratedLoudness(a, i.sampleRate))} → ${lufsText(integratedLoudness(b, out.sampleRate))}` },
      { label: 'Peak', value: `${fmtDb(dB(peakOf(a)))} → ${fmtDb(dB(peakOf(b)))}` },
      { label: 'RMS', value: `${fmtDb(dB(rmsOf(a)))} → ${fmtDb(dB(rmsOf(b)))}` },
    ];
  },
});

// ---------------------------------------------------------------------------
const reverse = audioEffectTool({
  suffix: '-reversed',
  process: (input) => {
    const ch = channelsOf(input);
    for (const c of ch) c.reverse();
    return makeBuffer(ch, input.sampleRate);
  },
});

// ---------------------------------------------------------------------------
function findSilence(input: AudioBuffer, thresholdDb: number, minDur: number) {
  const sr = input.sampleRate;
  const frame = Math.max(1, Math.round(sr * 0.01));
  const chans = Array.from({ length: input.numberOfChannels }, (_, i) => input.getChannelData(i));
  const nFrames = Math.ceil(input.length / frame);
  const thr = fromDb(thresholdDb);
  const silent = new Uint8Array(nFrames);
  for (let f = 0; f < nFrames; f++) {
    let peak = 0;
    const a = f * frame;
    const z = Math.min(input.length, a + frame);
    for (const c of chans)
      for (let i = a; i < z; i++) {
        const v = c[i] < 0 ? -c[i] : c[i];
        if (v > peak) peak = v;
      }
    silent[f] = peak < thr ? 1 : 0;
  }
  const runs: { start: number; end: number }[] = [];
  let s = -1;
  for (let f = 0; f <= nFrames; f++) {
    if (f < nFrames && silent[f]) {
      if (s < 0) s = f;
    } else if (s >= 0) {
      const start = (s * frame) / sr;
      const end = Math.min(input.duration, (f * frame) / sr);
      if (end - start >= minDur || s === 0 || f === nFrames) runs.push({ start, end });
      s = -1;
    }
  }
  return runs;
}
const silenceTool = audioEffectTool({
  persistKey: 'silence',
  suffix: '-no-silence',
  options: [
    { key: 'mode', label: 'Remove', type: 'segmented', default: 'all', options: [{ value: 'all', label: 'All silent gaps' }, { value: 'edges', label: 'Start & end only' }] },
    { key: 'threshold', label: 'Silence threshold', type: 'range', min: -80, max: -10, step: 1, default: -45, unit: ' dB', hint: 'Anything quieter than this counts as silence.' },
    { key: 'min', label: 'Minimum silence length', type: 'range', min: 0.1, max: 5, step: 0.05, default: 0.6, unit: ' s', showIf: (v) => v.mode === 'all' },
    { key: 'pad', label: 'Keep around speech', type: 'range', min: 0, max: 1, step: 0.01, default: 0.15, unit: ' s', hint: 'Silence left before and after each sound so cuts feel natural.' },
  ],
  process: (input, o) => {
    const sr = input.sampleRate;
    const runs = findSilence(input, o.threshold, o.mode === 'all' ? o.min : Infinity);
    const remove: { start: number; end: number }[] = [];
    const dur = input.duration;
    for (const r of runs) {
      const atStart = r.start <= 0.0001;
      const atEnd = r.end >= dur - 0.0001;
      if (atStart && atEnd) continue; // the whole file is silent
      if (o.mode === 'edges' && !atStart && !atEnd) continue;
      const a = atStart ? 0 : r.start + o.pad;
      const b = atEnd ? dur : r.end - o.pad;
      if (b - a > 0.005) remove.push({ start: a, end: b });
    }
    const keep: [number, number][] = [];
    let pos = 0;
    for (const r of remove) {
      if (r.start > pos) keep.push([pos, r.start]);
      pos = Math.max(pos, r.end);
    }
    if (pos < input.duration) keep.push([pos, input.duration]);
    if (!keep.length) throw new Error('Everything is below the threshold. Lower the threshold to keep some audio.');
    const xf = Math.round(0.005 * sr);
    const segs = keep.map(([a, b]) => [Math.floor(a * sr), Math.min(input.length, Math.ceil(b * sr))]);
    const total = segs.reduce((t, [a, b]) => t + (b - a), 0);
    const out = Array.from({ length: input.numberOfChannels }, () => new Float32Array(Math.max(1, total)));
    for (let c = 0; c < input.numberOfChannels; c++) {
      const src = input.getChannelData(c);
      let p = 0;
      segs.forEach(([a, b], si) => {
        const len = b - a;
        for (let i = 0; i < len; i++) {
          let g = 1;
          if (si > 0 && i < xf) g = i / xf;
          if (si < segs.length - 1 && len - i <= xf) g = Math.min(g, (len - i) / xf);
          out[c][p + i] = src[a + i] * g;
        }
        p += len;
      });
    }
    return makeBuffer(out, sr);
  },
  stats: (i, out) => [
    { label: 'Original', value: fmtTime(i.duration) },
    { label: 'Result', value: fmtTime(out.duration) },
    { label: 'Removed', value: fmtTime(i.duration - out.duration), hint: `${(((i.duration - out.duration) / i.duration) * 100).toFixed(1)}% shorter` },
  ],
  decorate: (wave, input, o) => {
    const runs = findSilence(input, o.threshold, o.mode === 'all' ? o.min : Infinity).filter(
      (r) => o.mode === 'all' || r.start <= 0.0001 || r.end >= input.duration - 0.0001,
    );
    wave.setRegions(runs.map((r) => ({ ...r, color: 'color-mix(in srgb, var(--danger) 22%, transparent)' })));
  },
  intro: notice('Silent parts that will be removed are highlighted in red on the original waveform.', 'info'),
});

// ---------------------------------------------------------------------------
const channels = audioEffectTool({
  persistKey: 'channels',
  suffix: (o) => ({ mix: '-mono', left: '-left', right: '-right', stereo: '-stereo', swap: '-swapped', invert: '-phase-fixed' })[o.mode as string] ?? '-channels',
  split: true,
  options: [
    {
      key: 'mode',
      label: 'Conversion',
      type: 'select',
      default: 'mix',
      options: [
        { value: 'mix', label: 'Stereo → mono (mix both channels)' },
        { value: 'left', label: 'Keep left channel only (mono)' },
        { value: 'right', label: 'Keep right channel only (mono)' },
        { value: 'stereo', label: 'Mono → stereo (copy to both sides)' },
        { value: 'swap', label: 'Swap left and right' },
        { value: 'invert', label: 'Invert right channel phase' },
      ],
    },
  ],
  process: (input, o) => {
    const sr = input.sampleRate;
    const L = input.getChannelData(0);
    const R = input.numberOfChannels > 1 ? input.getChannelData(1) : L;
    switch (o.mode) {
      case 'mix':
        return makeBuffer([mixDown(input)], sr);
      case 'left':
        return makeBuffer([L.slice()], sr);
      case 'right':
        return makeBuffer([R.slice()], sr);
      case 'stereo': {
        const m = input.numberOfChannels > 1 ? mixDown(input) : L.slice();
        return makeBuffer([m, m.slice()], sr);
      }
      case 'swap':
        return makeBuffer([R.slice(), L.slice()], sr);
      default: {
        const r = R.slice();
        for (let i = 0; i < r.length; i++) r[i] = -r[i];
        return makeBuffer([L.slice(), r], sr);
      }
    }
  },
  warn: (input, o) =>
    input.numberOfChannels === 1 && ['mix', 'left', 'right', 'swap', 'invert'].includes(o.mode)
      ? 'This file is already mono (one channel), so this option changes nothing. Try "Mono → stereo".'
      : null,
});

// ---------------------------------------------------------------------------
async function spectralCenter(input: AudioBuffer, mode: 'remove' | 'isolate', strength: number, keepBassHz: number, api: ProcApi) {
  const N = 2048;
  const hop = 512;
  const fft = new FFT(N);
  const w = new Float64Array(N);
  for (let i = 0; i < N; i++) w[i] = Math.sqrt(0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
  const L = input.getChannelData(0);
  const R = input.getChannelData(1);
  const len = input.length;
  const outL = new Float32Array(len + N);
  const outR = new Float32Array(len + N);
  const lr = new Float64Array(N),
    li = new Float64Array(N),
    rr = new Float64Array(N),
    ri = new Float64Array(N);
  const bassBin = Math.round((keepBassHz / input.sampleRate) * N);
  const frames = Math.ceil((len + N) / hop);
  let t0 = performance.now();
  for (let f = 0; f < frames; f++) {
    const off = f * hop - N / 2;
    for (let i = 0; i < N; i++) {
      const j = off + i;
      const ok = j >= 0 && j < len;
      lr[i] = ok ? L[j] * w[i] : 0;
      rr[i] = ok ? R[j] * w[i] : 0;
      li[i] = 0;
      ri[i] = 0;
    }
    fft.transform(lr, li);
    fft.transform(rr, ri);
    for (let k = 0; k <= N / 2; k++) {
      const a = lr[k],
        b = li[k],
        c = rr[k],
        d = ri[k];
      const pl = a * a + b * b;
      const pr = c * c + d * d;
      const cross = a * c + b * d; // Re(L * conj(R))
      let sim = pl + pr > 1e-12 ? (2 * cross) / (pl + pr) : 0; // 1 = identical, <=0 = opposite
      if (sim < 0) sim = 0;
      let mask = Math.pow(sim, 4) * strength;
      if (k < bassBin) mask = mode === 'remove' ? 0 : mask;
      const cr = ((a + c) / 2) * mask;
      const ci = ((b + d) / 2) * mask;
      let nl_r: number, nl_i: number, nr_r: number, nr_i: number;
      if (mode === 'remove') {
        nl_r = a - cr;
        nl_i = b - ci;
        nr_r = c - cr;
        nr_i = d - ci;
      } else {
        nl_r = nr_r = cr;
        nl_i = nr_i = ci;
      }
      lr[k] = nl_r;
      li[k] = nl_i;
      rr[k] = nr_r;
      ri[k] = nr_i;
      if (k > 0 && k < N / 2) {
        lr[N - k] = nl_r;
        li[N - k] = -nl_i;
        rr[N - k] = nr_r;
        ri[N - k] = -nr_i;
      }
    }
    fft.transform(lr, li, true);
    fft.transform(rr, ri, true);
    for (let i = 0; i < N; i++) {
      const j = off + i + N / 2;
      if (j < 0 || j >= outL.length) continue;
      outL[j] += (lr[i] / N) * w[i];
      outR[j] += (rr[i] / N) * w[i];
    }
    if (performance.now() - t0 > 50) {
      api.progress(f / frames, 'Separating…');
      await yieldUI();
      if (api.signal.aborted) throw new DOMException('Cancelled', 'AbortError');
      t0 = performance.now();
    }
  }
  // sqrt-Hann analysis * synthesis with 75% overlap sums to 2 → normalize
  const norm = 0.5;
  const a = new Float32Array(len);
  const b = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    a[i] = outL[i + N / 2] * norm;
    b[i] = outR[i + N / 2] * norm;
  }
  return [a, b];
}

const vocal = audioEffectTool({
  persistKey: 'vocal',
  live: false,
  applyLabel: 'Process',
  suffix: (o) => (o.mode === 'isolate' ? '-vocals' : '-karaoke'),
  options: [
    {
      key: 'mode',
      label: 'Mode',
      type: 'select',
      default: 'remove',
      options: [
        { value: 'remove', label: 'Remove vocals (spectral, best)' },
        { value: 'classic', label: 'Remove vocals (classic L − R)' },
        { value: 'isolate', label: 'Isolate center / vocals (spectral)' },
      ],
    },
    { key: 'strength', label: 'Strength', type: 'range', min: 10, max: 100, step: 5, default: 100, unit: '%' },
    { key: 'bass', label: 'Keep bass below', type: 'range', min: 0, max: 300, step: 10, default: 120, unit: ' Hz', showIf: (v) => v.mode !== 'isolate', hint: 'Centered bass and kick drum are kept below this frequency.' },
  ],
  process: async (input, o, api) => {
    if (input.numberOfChannels < 2) throw new Error('This file is mono. Vocal removal needs a stereo recording, because it compares the left and right channels.');
    const sr = input.sampleRate;
    const s = o.strength / 100;
    if (o.mode === 'classic') {
      const L = input.getChannelData(0);
      const R = input.getChannelData(1);
      const mid = new Float32Array(input.length);
      for (let i = 0; i < mid.length; i++) mid[i] = (L[i] + R[i]) / 2;
      const bass = o.bass > 0 ? biquadRun(biquadRun(mid, biquadCoeffs('lowpass', o.bass, sr)), biquadCoeffs('lowpass', o.bass, sr)) : new Float32Array(mid.length);
      const a = new Float32Array(input.length);
      const b = new Float32Array(input.length);
      for (let i = 0; i < a.length; i++) {
        const side = (L[i] - R[i]) / 2;
        const m = mid[i] * (1 - s) + bass[i] * s;
        a[i] = m + side;
        b[i] = m - side;
      }
      return makeBuffer([a, b], sr);
    }
    const [a, b] = await spectralCenter(input, o.mode === 'isolate' ? 'isolate' : 'remove', s, o.bass, api);
    return makeBuffer([a, b], sr);
  },
  intro: notice(
    'Works on stereo songs where the lead vocal is mixed in the center. Results vary: reverb and backing vocals often remain. Processing happens on your device.',
    'info',
  ),
});

// ---------------------------------------------------------------------------
function makeImpulse(ctx: BaseAudioContext, seconds: number, decay: number, brightness: number) {
  const sr = ctx.sampleRate;
  const len = Math.max(1, Math.round(seconds * sr));
  const ir = ctx.createBuffer(2, len, sr);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const env = Math.pow(10, (-3 * t) / Math.max(0.05, decay)); // -60 dB at `decay`
      const white = Math.random() * 2 - 1;
      // damping: low-pass gets darker over time
      const k = Math.max(0.02, brightness * (1 - (0.85 * t) / seconds));
      lp += k * (white - lp);
      d[i] = lp * env;
    }
  }
  return ir;
}
const reverb = audioEffectTool({
  persistKey: 'reverb',
  suffix: (o) => (o.type === 'echo' ? '-echo' : '-reverb'),
  options: [
    { key: 'type', label: 'Effect', type: 'segmented', default: 'reverb', options: [{ value: 'reverb', label: 'Reverb' }, { value: 'echo', label: 'Echo / delay' }] },
    { key: 'decay', label: 'Reverb time', type: 'range', min: 0.2, max: 8, step: 0.1, default: 2.2, unit: ' s', showIf: (v) => v.type === 'reverb' },
    { key: 'predelay', label: 'Pre-delay', type: 'range', min: 0, max: 200, step: 5, default: 20, unit: ' ms', showIf: (v) => v.type === 'reverb' },
    { key: 'bright', label: 'Brightness', type: 'range', min: 5, max: 100, step: 5, default: 55, unit: '%', showIf: (v) => v.type === 'reverb' },
    { key: 'delay', label: 'Echo delay', type: 'range', min: 30, max: 1500, step: 10, default: 350, unit: ' ms', showIf: (v) => v.type === 'echo' },
    { key: 'feedback', label: 'Repeats (feedback)', type: 'range', min: 0, max: 85, step: 5, default: 40, unit: '%', showIf: (v) => v.type === 'echo' },
    { key: 'mix', label: 'Wet / dry mix', type: 'range', min: 0, max: 100, step: 1, default: 30, unit: '% wet' },
  ],
  presets: [
    { label: 'Small room', values: { type: 'reverb', decay: 0.6, predelay: 5, bright: 60, mix: 22 } },
    { label: 'Hall', values: { type: 'reverb', decay: 2.4, predelay: 25, bright: 50, mix: 30 } },
    { label: 'Cathedral', values: { type: 'reverb', decay: 6, predelay: 50, bright: 40, mix: 40 } },
    { label: 'Plate', values: { type: 'reverb', decay: 1.6, predelay: 0, bright: 90, mix: 30 } },
    { label: 'Slapback', values: { type: 'echo', delay: 110, feedback: 0, mix: 35 } },
    { label: 'Echo', values: { type: 'echo', delay: 350, feedback: 40, mix: 35 } },
    { label: 'Canyon', values: { type: 'echo', delay: 750, feedback: 60, mix: 40 } },
  ],
  process: async (input, o) => {
    const sr = input.sampleRate;
    const wet = o.mix / 100;
    let tail: number;
    if (o.type === 'reverb') tail = o.decay + o.predelay / 1000;
    else {
      const fb = o.feedback / 100;
      const repeats = fb > 0 ? Math.min(40, Math.ceil(Math.log(0.001) / Math.log(fb))) : 1;
      tail = (o.delay / 1000) * (repeats + 1);
    }
    const out = await renderOffline(2, input.duration + tail, sr, (ctx) => {
      const src = ctx.createBufferSource();
      src.buffer = input;
      const dry = ctx.createGain();
      dry.gain.value = o.type === 'reverb' ? Math.cos((wet * Math.PI) / 2) : 1;
      const wetG = ctx.createGain();
      wetG.gain.value = o.type === 'reverb' ? Math.sin((wet * Math.PI) / 2) * 1.2 : wet;
      src.connect(dry).connect(ctx.destination);
      if (o.type === 'reverb') {
        const pre = ctx.createDelay(1);
        pre.delayTime.value = o.predelay / 1000;
        const conv = ctx.createConvolver();
        conv.normalize = true;
        conv.buffer = makeImpulse(ctx, o.decay, o.decay, o.bright / 100);
        src.connect(pre).connect(conv).connect(wetG).connect(ctx.destination);
      } else {
        const d = ctx.createDelay(2);
        d.delayTime.value = o.delay / 1000;
        const fb = ctx.createGain();
        fb.gain.value = o.feedback / 100;
        const tone = ctx.createBiquadFilter();
        tone.type = 'lowpass';
        tone.frequency.value = 5000;
        src.connect(d);
        d.connect(tone).connect(fb).connect(d);
        d.connect(wetG).connect(ctx.destination);
      }
      src.start();
    });
    const ch = channelsOf(out);
    // trim the inaudible end of the tail
    const thr = fromDb(-70);
    let end = out.length;
    while (end > input.length && Math.abs(ch[0][end - 1]) < thr && Math.abs(ch[1][end - 1]) < thr) end--;
    const trimmed = ch.map((c) => c.slice(0, Math.max(input.length, end)));
    limit(trimmed, sr, fromDb(-0.5));
    applyFades(trimmed, sr, 0, Math.min(0.05, (end - input.length) / sr));
    return makeBuffer(trimmed, sr);
  },
});

const map: Record<string, ToolMount> = {
  'audio-volume': volume,
  'audio-fade': fade,
  'normalize-audio': normalize,
  'reverse-audio': reverse,
  'remove-silence': silenceTool,
  'stereo-to-mono': channels,
  'vocal-remover': vocal,
  'audio-reverb': reverb,
};
export default map;
void h;
