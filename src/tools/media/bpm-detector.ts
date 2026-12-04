/**
 * BPM Detector: spectral-flux onset envelope + autocorrelation tempo estimate, beat phase,
 * click-track check, and tap tempo.
 */
import type { ToolMount } from '../types';
import { h, stack, panel, row, button, notice, dropzone, setChildren, formatBytes, progressBar, checkbox, icon } from '../../lib/ui';
import { AUDIO_ACCEPT, BufferPlayer, decodeAudioFile, describeBuffer, hasWebAudio, makeBuffer, releaseAudioOn } from './_audio';
import { FFT, hann } from './_dsp';
import { Waveform } from './_wave';
import { playButton, unsupportedAudioNotice } from './_audio-ui';
import { ensureStyle } from './_style';

interface Result {
  bpm: number;
  confidence: number;
  candidates: { bpm: number; score: number }[];
  offset: number; // seconds of first beat
}

async function analyze(buf: AudioBuffer, onProgress: (f: number) => void, signal: AbortSignal): Promise<Result> {
  // mono mix, decimated to ~11-22 kHz for speed
  const dec = buf.sampleRate > 30000 ? 2 : 1;
  const sr = buf.sampleRate / dec;
  const maxSec = 150;
  const total = Math.floor(buf.length / dec);
  const len = Math.min(total, Math.floor(maxSec * sr));
  const start = Math.max(0, Math.floor((total - len) / 2));
  const x = new Float32Array(len);
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i++) {
      const j = (start + i) * dec;
      x[i] += (dec === 2 ? (d[j] + d[j + 1]) * 0.5 : d[j]) / buf.numberOfChannels;
    }
  }
  const N = 1024;
  const hop = 256;
  const fps = sr / hop;
  const fft = new FFT(N);
  const w = hann(N);
  const re = new Float64Array(N);
  const im = new Float64Array(N);
  const frames = Math.max(1, Math.floor((len - N) / hop));
  let prev = new Float64Array(N / 2);
  let cur = new Float64Array(N / 2);
  const flux = new Float32Array(frames);
  let t0 = performance.now();
  for (let f = 0; f < frames; f++) {
    const o = f * hop;
    for (let i = 0; i < N; i++) {
      re[i] = x[o + i] * w[i];
      im[i] = 0;
    }
    fft.transform(re, im);
    let s = 0;
    for (let k = 1; k < N / 2; k++) {
      cur[k] = Math.log1p(100 * Math.sqrt(re[k] * re[k] + im[k] * im[k]));
      const d = cur[k] - prev[k];
      if (d > 0) s += d;
    }
    flux[f] = s;
    const tmp = prev;
    prev = cur;
    cur = tmp;
    if (performance.now() - t0 > 40) {
      onProgress((f / frames) * 0.8);
      await new Promise((r) => setTimeout(r, 0));
      if (signal.aborted) throw new DOMException('Cancelled', 'AbortError');
      t0 = performance.now();
    }
  }
  // remove local mean, half-wave rectify
  const win = Math.round(fps * 0.5);
  const env = new Float32Array(frames);
  let acc = 0;
  for (let i = 0; i < frames; i++) {
    acc += flux[i];
    if (i >= win) acc -= flux[i - win];
    const mean = acc / Math.min(i + 1, win);
    env[i] = Math.max(0, flux[i] - mean);
  }
  // autocorrelation over tempo range
  const minBpm = 50;
  const maxBpm = 220;
  const minLag = Math.floor((60 * fps) / maxBpm);
  const maxLag = Math.ceil((60 * fps) / minBpm) * 2;
  const acf = new Float64Array(maxLag + 2);
  for (let lag = minLag; lag <= maxLag + 1; lag++) {
    let s = 0;
    for (let i = 0; i + lag < frames; i++) s += env[i] * env[i + lag];
    acf[lag] = s / (frames - lag);
  }
  onProgress(0.9);
  const score = (lag: number) => {
    // include harmonics, weight with a tempo prior centered at 120 BPM
    const bpm = (60 * fps) / lag;
    const prior = Math.exp(-0.5 * Math.pow(Math.log2(bpm / 120) / 0.9, 2));
    const a = acf[Math.round(lag)] ?? 0;
    const a2 = acf[Math.round(lag * 2)] ?? 0;
    return (a + 0.5 * a2) * (0.5 + prior);
  };
  const cands: { lag: number; s: number }[] = [];
  for (let lag = minLag + 1; lag < Math.ceil((60 * fps) / minBpm); lag++) {
    const sc = score(lag);
    if (sc > score(lag - 1) && sc >= score(lag + 1)) cands.push({ lag, s: sc });
  }
  cands.sort((a, b) => b.s - a.s);
  if (!cands.length) throw new Error('Could not find a steady beat in this audio.');
  // refine best lag with parabolic interpolation on the acf
  const refine = (lag: number) => {
    const a = acf[lag - 1],
      b = acf[lag],
      c = acf[lag + 1];
    const den = a - 2 * b + c;
    return den < 0 ? lag + (0.5 * (a - c)) / den : lag;
  };
  const best = refine(cands[0].lag);
  const bpm = (60 * fps) / best;
  const mean = acf.slice(minLag, maxLag).reduce((p, v) => p + v, 0) / (maxLag - minLag);
  const confidence = Math.max(0, Math.min(1, (cands[0].s / (mean * 1.5 + 1e-12) - 1) / 3));
  // beat phase: offset that best lines up with onsets
  const period = best;
  let bestOff = 0;
  let bestSum = -1;
  for (let off = 0; off < period; off += 0.5) {
    let s = 0;
    for (let t = off; t < frames; t += period) s += env[Math.round(t)] ?? 0;
    if (s > bestSum) {
      bestSum = s;
      bestOff = off;
    }
  }
  const startSec = start / sr;
  let offset = startSec + (bestOff * hop + N / 2) / sr;
  const beatSec = 60 / bpm;
  offset = offset - Math.floor(offset / beatSec) * beatSec;
  const seen = new Set<number>();
  const candidates = cands
    .map((c) => ({ bpm: (60 * fps) / refine(c.lag), score: c.s / cands[0].s }))
    .filter((c) => {
      const k = Math.round(c.bpm);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 4);
  onProgress(1);
  return { bpm, confidence, candidates, offset };
}

function clickTrack(buf: AudioBuffer, bpm: number, offset: number): AudioBuffer {
  const sr = buf.sampleRate;
  const chans = Array.from({ length: buf.numberOfChannels }, (_, i) => buf.getChannelData(i).slice());
  const clickLen = Math.round(sr * 0.04);
  const click = new Float32Array(clickLen);
  for (let i = 0; i < clickLen; i++) click[i] = Math.sin((2 * Math.PI * 1800 * i) / sr) * Math.exp((-i / sr) * 120) * 0.6;
  const step = 60 / bpm;
  for (let t = offset; t < buf.duration; t += step) {
    const s0 = Math.round(t * sr);
    for (const c of chans) for (let i = 0; i < clickLen && s0 + i < c.length; i++) c[s0 + i] = c[s0 + i] * 0.7 + click[i];
  }
  return makeBuffer(chans, sr);
}

const mount: ToolMount = (root, ctx) => {
  ensureStyle();
  if (!hasWebAudio()) return void root.append(stack(unsupportedAudioNotice()));
  releaseAudioOn(ctx.signal);
  let buf: AudioBuffer | null = null;
  let res: Result | null = null;
  let chosen = 0;
  const player = new BufferPlayer(ctx.signal);
  const wave = new Waveform({ height: 120, zoomable: true, signal: ctx.signal, onSeek: (t) => player.seek(t) });
  player.onTime = (t) => wave.setPlayhead(t);
  const big = h('div', { class: 'mx-big' }, '—');
  const sub = h('div', { class: 'mx-sub' });
  const alts = h('div', { class: 'mx-pills', style: 'justify-content:center' });
  const clicks = checkbox('Play with click track', { checked: true, onChange: () => applyTempo() });
  const prog = progressBar();
  const progWrap = h('div', { hidden: true }, h('div', { class: 'tk-hint', style: 'margin-bottom:6px' }, 'Analyzing rhythm…'), prog);
  function applyTempo() {
    if (!buf || !res) return;
    big.textContent = chosen.toFixed(1);
    const step = 60 / chosen;
    const marks: number[] = [];
    for (let t = res.offset; t < buf.duration && marks.length < 4000; t += step) marks.push(t);
    wave.setMarkers(marks);
    const was = player.playing;
    const pos = player.currentTime;
    player.setBuffer(clicks.input.checked ? clickTrack(buf, chosen, res.offset) : buf);
    if (was) player.play(pos);
    setChildren(
      alts,
      [...new Set([res.bpm / 2, ...res.candidates.map((c) => c.bpm), res.bpm * 2].map((b) => Math.round(b * 10) / 10))]
        .filter((b) => b >= 30 && b <= 300)
        .sort((a, b) => a - b)
        .map((b) => h('button', { type: 'button', 'aria-pressed': String(Math.abs(b - chosen) < 0.05), onClick: () => { chosen = b; applyTempo(); } }, `${b} BPM`)),
    );
  }
  const resultPanel = panel(
    'Detected tempo',
    progWrap,
    h('div', { class: 'mx-center' }, big, h('div', { style: 'font-weight:700;color:var(--text-3)' }, 'BPM'), sub, alts),
    h('div', { style: 'margin-top:14px' }, wave.el),
    h('div', { class: 'tk-row', style: 'margin-top:10px' }, playButton(player, { label: 'Play', variant: 'primary', size: 'md' }), clicks),
    h('div', { class: 'tk-hint', style: 'margin-top:6px' }, 'Dashed lines are the detected beats. If the clicks feel twice as fast or slow, pick the half or double tempo.'),
  );
  const workspace = h('div', { class: 'tk-col', hidden: true }, resultPanel);
  const status = h('div');
  const drop = dropzone({ accept: AUDIO_ACCEPT, ctx, label: 'Drop a song here or click to choose', hint: 'MP3, WAV, M4A, OGG, FLAC… · Analyzed on your device', onFiles: (f) => void load(f[0]) });
  async function load(f: File) {
    setChildren(status, notice('Decoding audio…', 'info'));
    player.stop();
    try {
      const b = await decodeAudioFile(f, f.name);
      buf = b;
      setChildren(status);
      workspace.hidden = false;
      drop.classList.add('compact');
      wave.setBuffer(b);
      wave.setMarkers([]);
      big.textContent = '…';
      sub.textContent = `${f.name} · ${describeBuffer(b)} · ${formatBytes(f.size)}`;
      setChildren(alts);
      progWrap.hidden = false;
      res = await analyze(b, (x) => prog.set(x), ctx.signal);
      progWrap.hidden = true;
      chosen = Math.round(res.bpm * 10) / 10;
      sub.textContent = `${f.name} · confidence ${res.confidence > 0.66 ? 'high' : res.confidence > 0.33 ? 'medium' : 'low'} · first beat at ${res.offset.toFixed(2)} s`;
      applyTempo();
    } catch (e: any) {
      progWrap.hidden = true;
      if (e?.name !== 'AbortError') setChildren(status, notice(e?.message ?? String(e), 'error'));
    }
  }

  // tap tempo
  let taps: number[] = [];
  const tapBig = h('div', { class: 'mx-big' }, '—');
  const tapInfo = h('div', { class: 'mx-sub' }, 'Tap at least 4 times in time with the music (or press T).');
  const tap = () => {
    const now = performance.now();
    if (taps.length && now - taps[taps.length - 1] > 2500) taps = [];
    taps.push(now);
    if (taps.length > 16) taps.shift();
    if (taps.length >= 2) {
      const iv = (taps[taps.length - 1] - taps[0]) / (taps.length - 1);
      tapBig.textContent = (60000 / iv).toFixed(1);
      tapInfo.textContent = `${taps.length} taps · ${taps.length < 4 ? 'keep tapping for accuracy' : 'average of the last ' + taps.length}`;
    } else tapInfo.textContent = 'Keep tapping…';
    tapBtn.animate?.([{ transform: 'scale(.95)' }, { transform: 'scale(1)' }], { duration: 120 });
  };
  const tapBtn = h('button', { type: 'button', class: 'tk-btn primary lg', style: 'width:100%;height:90px;font-size:1.3rem', onClick: tap }, icon('circle-dot'), h('span', null, 'Tap'));
  const onKey = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
    if (e.key === 't' || e.key === 'T') tap();
  };
  document.addEventListener('keydown', onKey);
  ctx.signal.addEventListener('abort', () => document.removeEventListener('keydown', onKey));
  const tapPanel = panel({ title: 'Tap tempo', actions: [button('Reset', { size: 'sm', variant: 'ghost', icon: 'rotate-ccw', onClick: () => { taps = []; tapBig.textContent = '—'; tapInfo.textContent = 'Tap at least 4 times in time with the music (or press T).'; } })] }, h('div', { class: 'mx-center' }, tapBig, h('div', { style: 'font-weight:700;color:var(--text-3)' }, 'BPM'), tapInfo, tapBtn));
  root.append(stack(drop, status, h('div', { class: 'tk-side', style: 'grid-template-columns:minmax(0,1fr) minmax(260px,340px)' }, workspace, tapPanel)));
  void row;
};
export default mount;
