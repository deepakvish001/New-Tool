/** Audio tools: silence generator, splitter, track mixer, 8D audio, bass booster, voice changer. */
import { fileTool } from '../../lib/factories';
import { h, stack, panel, row, button, notice, dropzone, setChildren, statGrid, baseName, formatBytes, debounce, toast } from '../../lib/ui';
import { renderOptions, type OptionValues } from '../../lib/options';
import {
  AUDIO_ACCEPT,
  AUDIO_OR_VIDEO_ACCEPT,
  AUDIO_RECORDER_MIMES,
  channelsOf,
  decodeAudioFile,
  describeBuffer,
  encodeMp3,
  encodeWav,
  extForMime,
  fmtTime,
  fromDb,
  dB,
  fmtDb,
  hasWebAudio,
  makeBuffer,
  mixDown,
  parseTime,
  peakOf,
  releaseAudioOn,
  renderOffline,
  silence,
  sliceBuffer,
  supportedMime,
  toChannels,
} from './_audio';
import { audioEffectTool, exportPanel, playButton, unsupportedAudioNotice, wavePlayer } from './_audio-ui';
import { biquadCoeffs, biquadRun, limit } from './_dsp';
import { resampleRatio, wsola } from './_stretch';
import { Recorder, hasGetUserMedia, mediaError, stopStream } from './_rec';
import { ensureStyle } from './_style';
import type { ToolMount } from '../types';

// ---------------------------------------------------------------------------
// Silence generator
// ---------------------------------------------------------------------------
const silenceGen: ToolMount = (root, ctx) => {
  ensureStyle();
  if (!hasWebAudio()) return void root.append(stack(unsupportedAudioNotice()));
  const info = h('div');
  const stats = statGrid();
  const opts = renderOptions(
    [
      { key: 'len', label: 'Length', type: 'text', default: '0:10', placeholder: '0:10', hint: 'Seconds (2.5), minutes (1:30) or hours (1:00:00).' },
      { key: 'rate', label: 'Sample rate', type: 'select', default: '44100', options: [{ value: '44100', label: '44.1 kHz (music, CD)' }, { value: '48000', label: '48 kHz (video)' }, { value: '22050', label: '22.05 kHz' }, { value: '16000', label: '16 kHz (speech)' }, { value: '8000', label: '8 kHz (telephone)' }] },
      { key: 'ch', label: 'Channels', type: 'segmented', default: '2', options: [{ value: '1', label: 'Mono' }, { value: '2', label: 'Stereo' }] },
    ],
    () => update(),
    { stack: true },
  );
  const seconds = () => {
    const s = parseTime(String(opts.values.len));
    if (!Number.isFinite(s) || s <= 0) throw new Error('Write the length as 10, 1:30 or 1:00:00.');
    const bytes = s * Number(opts.values.rate) * Number(opts.values.ch) * 4;
    if (bytes > 800e6) throw new Error('That is too long for your browser’s memory. Use mono, a lower sample rate or a shorter length.');
    return s;
  };
  function update() {
    try {
      const s = seconds();
      const samples = Math.round(s * Number(opts.values.rate));
      setChildren(info);
      stats.update([
        { label: 'Length', value: fmtTime(s, 3) },
        { label: 'Samples per channel', value: samples.toLocaleString() },
        { label: 'Size as 16-bit WAV', value: formatBytes(44 + samples * Number(opts.values.ch) * 2) },
      ]);
      exp.button.disabled = false;
    } catch (e: any) {
      setChildren(info, notice(e.message, 'error'));
      stats.update([]);
      exp.button.disabled = true;
    }
  }
  const exp = exportPanel({
    getBuffer: () => silence(seconds(), Number(opts.values.rate), Number(opts.values.ch)),
    getName: () => `silence-${String(opts.values.len).trim().replace(/:/g, '-')}`,
    key: 'vid-silence',
    label: 'Download silence',
    signal: ctx.signal,
  });
  root.append(stack(h('div', { class: 'tk-side' }, h('div', { class: 'tk-col' }, panel('Settings', opts.el)), h('div', { class: 'tk-col' }, panel('Silent file', stats, info), exp.el))));
  update();
};

// ---------------------------------------------------------------------------
// Splitter
// ---------------------------------------------------------------------------
/** Find quiet stretches: returns [start, end] in seconds. */
function findSilences(b: AudioBuffer, thresholdDb: number, minLen: number): [number, number][] {
  const m = mixDown(b);
  const win = Math.max(1, Math.round(b.sampleRate * 0.01));
  const thr = fromDb(thresholdDb);
  const out: [number, number][] = [];
  let from = -1;
  const total = Math.ceil(m.length / win);
  for (let w = 0; w <= total; w++) {
    let quiet = false;
    if (w < total) {
      let sum = 0;
      const a = w * win;
      const e = Math.min(m.length, a + win);
      for (let i = a; i < e; i++) sum += m[i] * m[i];
      quiet = Math.sqrt(sum / Math.max(1, e - a)) < thr;
    }
    if (quiet && from < 0) from = w;
    if (!quiet && from >= 0) {
      const s = (from * win) / b.sampleRate;
      const e = Math.min(b.duration, (w * win) / b.sampleRate);
      if (e - s >= minLen) out.push([s, e]);
      from = -1;
    }
  }
  return out;
}

const splitter = fileTool({
  accept: AUDIO_ACCEPT,
  label: 'Drop an audio file here or click to choose',
  hint: 'MP3, WAV, M4A, OGG, FLAC… · Processed on your device',
  runLabel: 'Split audio',
  options: [
    { key: 'mode', label: 'Split', type: 'segmented', default: 'parts', options: [{ value: 'parts', label: 'Equal parts' }, { value: 'every', label: 'Every N seconds' }, { value: 'silence', label: 'At silence' }, { value: 'times', label: 'At set times' }] },
    { key: 'n', label: 'Number of parts', type: 'number', default: 4, min: 2, max: 200, width: 'sm', showIf: (v) => v.mode === 'parts' },
    { key: 'every', label: 'Seconds per part', type: 'number', default: 60, min: 0.1, step: 1, width: 'sm', showIf: (v) => v.mode === 'every' },
    { key: 'times', label: 'Cut at', type: 'text', placeholder: '1:20, 3:05, 7:42', hint: 'Times separated by commas.', width: 'lg', showIf: (v) => v.mode === 'times' },
    { key: 'thr', label: 'Silence is quieter than', type: 'range', min: -70, max: -20, default: -42, unit: ' dB', showIf: (v) => v.mode === 'silence' },
    { key: 'minSil', label: 'Silence lasts at least', type: 'range', min: 0.1, max: 5, step: 0.1, default: 0.6, unit: ' s', showIf: (v) => v.mode === 'silence' },
    { key: 'pad', label: 'Keep around each part', type: 'range', min: 0, max: 1, step: 0.05, default: 0.1, unit: ' s', showIf: (v) => v.mode === 'silence' },
    { key: 'format', label: 'Save as', type: 'segmented', default: 'mp3', options: [{ value: 'mp3', label: 'MP3' }, { value: 'wav', label: 'WAV' }] },
    { key: 'kbps', label: 'Bitrate', type: 'select', default: '192', options: ['96', '128', '192', '256', '320'].map((v) => ({ value: v, label: `${v} kbps` })), showIf: (v) => v.format === 'mp3' },
  ],
  async run([file], o, api) {
    api.progress(null, 'Decoding audio…');
    const b = await decodeAudioFile(file, file.name);
    let parts: [number, number][] = [];
    const fromCuts = (cuts: number[]) => {
      const c = [0, ...[...new Set(cuts)].filter((x) => x > 0.01 && x < b.duration - 0.01).sort((x, y) => x - y), b.duration];
      return c.slice(1).map((e, i) => [c[i], e] as [number, number]);
    };
    if (o.mode === 'parts') {
      if (!Number.isInteger(o.n) || o.n < 2 || o.n > 200) throw new Error('Enter a whole number of parts between 2 and 200.');
      parts = fromCuts(Array.from({ length: o.n - 1 }, (_, i) => (b.duration * (i + 1)) / o.n));
    } else if (o.mode === 'every') {
      if (!Number.isFinite(o.every) || o.every < 0.1) throw new Error('Enter the part length in seconds.');
      if (o.every >= b.duration) throw new Error(`This file is only ${fmtTime(b.duration, 1)} long. Enter a shorter part length.`);
      if (b.duration / o.every > 500) throw new Error('That would create more than 500 files. Enter a longer part length.');
      parts = fromCuts(Array.from({ length: Math.floor(b.duration / o.every) }, (_, i) => (i + 1) * o.every));
    } else if (o.mode === 'times') {
      const cuts = String(o.times ?? '')
        .split(/[,;\s]+/)
        .filter(Boolean)
        .map(parseTime);
      if (!cuts.length || cuts.some((c) => !Number.isFinite(c))) throw new Error('Write the cut times like 1:20, 3:05, 7:42.');
      parts = fromCuts(cuts);
      if (parts.length < 2) throw new Error(`None of these times fall inside the file, which is ${fmtTime(b.duration, 1)} long.`);
    } else {
      const sil = findSilences(b, o.thr, o.minSil);
      let pos = 0;
      for (const [s, e] of sil) {
        if (s - pos > 0.05) parts.push([pos, s]);
        pos = e;
      }
      if (b.duration - pos > 0.05) parts.push([pos, b.duration]);
      // Never reach past the middle of a pause, or a part would contain sound from its neighbour.
      const raw = parts;
      parts = raw.map(([s, e], i) => [Math.max(i ? (raw[i - 1][1] + s) / 2 : 0, s - o.pad), Math.min(i < raw.length - 1 ? (e + raw[i + 1][0]) / 2 : b.duration, e + o.pad)]);
      if (!parts.length) throw new Error('The whole file is quieter than the silence level. Lower the level in dB.');
      if (parts.length < 2) throw new Error('No long enough pause was found. Raise the silence level (for example −30 dB) or shorten the minimum pause.');
      if (parts.length > 500) throw new Error(`That would create ${parts.length} files. Require a longer silence.`);
    }
    const files: { name: string; blob: Blob }[] = [];
    const rows: (string | number)[][] = [];
    const digits = Math.max(2, String(parts.length).length);
    for (let i = 0; i < parts.length; i++) {
      if (api.signal.aborted) break;
      const [s, e] = parts[i];
      const clip = sliceBuffer(b, s, e);
      api.progress(i / parts.length, `Saving part ${i + 1} of ${parts.length}…`);
      const blob = o.format === 'mp3' ? await encodeMp3(clip, Number(o.kbps), { signal: api.signal }) : encodeWav(clip, 16);
      const name = `${baseName(file.name)}-${String(i + 1).padStart(digits, '0')}.${o.format}`;
      files.push({ name, blob });
      rows.push([i + 1, fmtTime(s), fmtTime(e), fmtTime(e - s), formatBytes(blob.size)]);
    }
    return { files, zipName: `${baseName(file.name)}-parts.zip`, stats: [{ label: 'Parts', value: files.length }, { label: 'Original length', value: fmtTime(b.duration) }], table: { headers: ['Part', 'From', 'To', 'Length', 'Size'], rows } };
  },
});

// ---------------------------------------------------------------------------
// Overlay two tracks
// ---------------------------------------------------------------------------
const overlay: ToolMount = (root, ctx) => {
  ensureStyle();
  if (!hasWebAudio()) return void root.append(stack(unsupportedAudioNotice()));
  releaseAudioOn(ctx.signal);
  const tracks: { file: File; buf: AudioBuffer }[] = [];
  let mixed: AudioBuffer | null = null;
  let seq = 0;
  const err = h('div');
  const { player, wave } = wavePlayer(ctx.signal, { height: 120, zoomable: true, emptyText: 'Add both tracks to hear the mix' });
  const info = h('div', { class: 'mx-sub', style: 'margin-top:8px' });
  const opts = renderOptions(
    [
      { key: 'va', label: 'Track 1 volume', type: 'range', min: 0, max: 200, default: 100, unit: '%' },
      { key: 'vb', label: 'Track 2 volume', type: 'range', min: 0, max: 200, default: 40, unit: '%' },
      { key: 'offset', label: 'Track 2 starts at (seconds)', type: 'number', default: 0, min: 0, step: 0.1 },
      { key: 'len', label: 'Length of the mix', type: 'select', default: 'a', options: [{ value: 'a', label: 'Same as track 1' }, { value: 'max', label: 'Until both have finished' }] },
      { key: 'loop', label: 'Repeat track 2 until the end', type: 'checkbox', default: true, showIf: (v) => v.len === 'a' },
      { key: 'fade', label: 'Fade track 2 in and out', type: 'range', min: 0, max: 10, step: 0.5, default: 1, unit: ' s' },
      { key: 'duck', label: 'Lower track 2 while track 1 is loud (speech over music)', type: 'checkbox', default: false },
    ],
    () => later(),
    { stack: true },
  );
  const later = debounce(() => void mix(), 250);

  async function mix() {
    const [a, b] = tracks;
    if (!a || !b) return;
    const my = ++seq;
    const o = { ...opts.values };
    setChildren(err);
    info.textContent = 'Mixing…';
    try {
      const sr = Math.max(a.buf.sampleRate, b.buf.sampleRate, 44100);
      const off = Number.isFinite(o.offset) ? Math.max(0, o.offset) : 0;
      const total = o.len === 'a' ? a.buf.duration : Math.max(a.buf.duration, off + b.buf.duration);
      if (off >= total) throw new Error('Track 2 would start after the mix ends. Enter an earlier start time.');
      const out = await renderOffline(2, total, sr, (oc) => {
        const s1 = oc.createBufferSource();
        s1.buffer = a.buf;
        const g1 = oc.createGain();
        g1.gain.value = o.va / 100;
        s1.connect(g1).connect(oc.destination);
        s1.start(0);
        const s2 = oc.createBufferSource();
        s2.buffer = b.buf;
        const loop = o.len === 'a' && o.loop;
        s2.loop = loop;
        const end = loop ? total : Math.min(total, off + b.buf.duration);
        const g2 = oc.createGain();
        const vol = o.vb / 100;
        const f = Math.min(o.fade, (end - off) / 2);
        if (f > 0) {
          g2.gain.setValueAtTime(0, 0);
          g2.gain.setValueAtTime(0, off);
          g2.gain.linearRampToValueAtTime(vol, off + f);
          g2.gain.setValueAtTime(vol, end - f);
          g2.gain.linearRampToValueAtTime(0, end);
        } else g2.gain.value = vol;
        const duck = oc.createGain();
        if (o.duck) duck.gain.setValueCurveAtTime(duckCurve(a.buf, total), 0, total);
        s2.connect(g2).connect(duck).connect(oc.destination);
        s2.start(off);
        s2.stop(total);
      });
      if (my !== seq) return;
      const ch = channelsOf(out);
      const peak = peakOf(ch);
      const min = limit(ch, sr, fromDb(-0.3));
      mixed = makeBuffer(ch, sr);
      const was = player.playing;
      const pos = player.currentTime;
      player.setBuffer(mixed);
      wave.setBuffer(mixed, true);
      if (was) player.play(Math.min(pos, mixed.duration - 0.05));
      info.textContent = `${describeBuffer(mixed)} · peak ${fmtDb(dB(peak))}${min > 0 && min < 1 ? ', loud moments were limited to avoid distortion' : ''}`;
      exp.button.disabled = false;
    } catch (e: any) {
      if (my !== seq) return;
      info.textContent = '';
      setChildren(err, notice(e?.message ?? String(e), 'error'));
    }
  }
  /** Gain curve that drops to 30% while the first track is active. */
  function duckCurve(b: AudioBuffer, total: number): Float32Array<ArrayBuffer> {
    const step = 0.05;
    const n = Math.max(2, Math.ceil(total / step) + 1);
    const m = mixDown(b);
    const out = new Float32Array(n);
    let g = 1;
    for (let i = 0; i < n; i++) {
      const s = Math.floor(i * step * b.sampleRate);
      const e = Math.min(m.length, s + Math.floor(step * b.sampleRate));
      let sum = 0;
      for (let k = s; k < e; k++) sum += m[k] * m[k];
      const loud = e > s && Math.sqrt(sum / (e - s)) > 0.015;
      const target = loud ? 0.3 : 1;
      g += (target - g) * (loud ? 0.4 : 0.06);
      out[i] = g;
    }
    return out;
  }
  const slot = (i: number, title: string, hint: string) => {
    const status = h('div', { class: 'tk-hint' });
    const drop = dropzone({
      accept: AUDIO_OR_VIDEO_ACCEPT,
      label: 'Choose ' + title.toLowerCase(),
      hint,
      compact: true,
      paste: false,
      onFiles: async (f) => {
        status.textContent = 'Decoding…';
        try {
          const buf = await decodeAudioFile(f[0], f[0].name);
          tracks[i] = { file: f[0], buf };
          status.textContent = `${f[0].name} · ${describeBuffer(buf)}`;
          await mix();
        } catch (e: any) {
          setChildren(status, notice(e?.message ?? String(e), 'error'));
        }
      },
    });
    return panel(title, drop, h('div', { style: 'margin-top:8px' }, status));
  };
  const exp = exportPanel({ getBuffer: () => mixed, getName: () => `${baseName(tracks[0]?.file.name ?? 'audio')}-mix`, key: 'vid-overlay', default: 'mp3', signal: ctx.signal });
  exp.button.disabled = true;
  root.append(
    stack(
      h('div', { class: 'tk-grid-2' }, slot(0, 'Track 1', 'The main track, for example your voice'), slot(1, 'Track 2', 'The background track, for example music')),
      h('div', { class: 'tk-side' }, h('div', { class: 'tk-col' }, panel('Mix settings', opts.el), exp.el), h('div', { class: 'tk-col' }, panel(null, h('div', { class: 'tk-panel-title' }, h('span', null, 'Mix'), row(playButton(player, { label: 'Play mix', variant: 'primary' }))), wave.el, info, err))),
    ),
  );
};

// ---------------------------------------------------------------------------
// 8D audio
// ---------------------------------------------------------------------------
async function addRoom(b: AudioBuffer, wet: number, seconds: number): Promise<AudioBuffer> {
  if (wet <= 0) return b;
  return renderOffline(2, b.duration + 0.01, b.sampleRate, (oc) => {
    const n = Math.round(seconds * b.sampleRate);
    const ir = oc.createBuffer(2, n, b.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    }
    const src = oc.createBufferSource();
    src.buffer = b;
    const conv = oc.createConvolver();
    conv.buffer = ir;
    const g = oc.createGain();
    g.gain.value = wet;
    src.connect(oc.destination);
    src.connect(conv).connect(g).connect(oc.destination);
    src.start();
  });
}

const eightD = audioEffectTool({
  suffix: '-8d',
  defaultFormat: 'mp3',
  persistKey: 'vid-8d',
  options: [
    { key: 'period', label: 'One full circle takes', type: 'range', min: 2, max: 30, step: 0.5, default: 9, unit: ' s' },
    { key: 'width', label: 'How far it moves', type: 'range', min: 10, max: 100, default: 90, unit: '%' },
    { key: 'room', label: 'Room echo', type: 'range', min: 0, max: 100, default: 25, unit: '%' },
    { key: 'dir', label: 'Direction', type: 'segmented', default: 'cw', options: [{ value: 'cw', label: 'Clockwise' }, { value: 'ccw', label: 'Counter-clockwise' }] },
  ],
  presets: [
    { label: 'Classic 8D', values: { period: 9, width: 90, room: 25 } },
    { label: 'Slow drift', values: { period: 20, width: 75, room: 35 } },
    { label: 'Fast spin', values: { period: 4, width: 100, room: 10 } },
  ],
  async process(input, o) {
    const sr = input.sampleRate;
    const n = input.length;
    const st = toChannels(input, 2);
    const L = st.getChannelData(0);
    const R = st.getChannelData(1);
    const mid = new Float32Array(n);
    for (let i = 0; i < n; i++) mid[i] = (L[i] + R[i]) * 0.5;
    // A darker copy stands in for sound arriving from behind the head.
    const dark = biquadRun(mid, biquadCoeffs('lowpass', Math.min(3200, sr * 0.45), sr));
    const outL = new Float32Array(n);
    const outR = new Float32Array(n);
    const depth = o.width / 100;
    const w = ((o.dir === 'ccw' ? -1 : 1) * 2 * Math.PI) / (o.period * sr);
    const maxDelay = 0.00062 * sr; // interaural time difference
    const at = (x: Float32Array, p: number) => {
      if (p < 0) return 0;
      const i = Math.floor(p);
      const f = p - i;
      return x[i] * (1 - f) + (x[i + 1] ?? 0) * f;
    };
    for (let i = 0; i < n; i++) {
      const a = w * i;
      const side = Math.sin(a) * depth; // -1 left, +1 right
      const behind = Math.max(0, -Math.cos(a)) * depth * 0.65;
      const ang = ((side + 1) * Math.PI) / 4;
      const gl = Math.cos(ang) * 1.2;
      const gr = Math.sin(ang) * 1.2;
      const dl = side > 0 ? side * maxDelay : 0;
      const dr = side < 0 ? -side * maxDelay : 0;
      const s = (L[i] - R[i]) * 0.25;
      const level = 1 - behind * 0.2;
      outL[i] = gl * level * (at(mid, i - dl) * (1 - behind) + at(dark, i - dl) * behind) + s;
      outR[i] = gr * level * (at(mid, i - dr) * (1 - behind) + at(dark, i - dr) * behind) - s;
    }
    const res = await addRoom(makeBuffer([outL, outR], sr), (o.room / 100) * 0.12, 1.4);
    const ch = channelsOf(res);
    limit(ch, sr, fromDb(-0.5));
    return makeBuffer(ch, sr);
  },
  stats: (i, _out, o) => [
    { label: 'Circles in this track', value: (i.duration / o.period).toFixed(1) },
    { label: 'Output', value: 'Stereo' },
  ],
  intro: notice('Listen with headphones. On a phone speaker or a single speaker the movement cannot be heard.', 'info'),
});

// ---------------------------------------------------------------------------
// Bass booster
// ---------------------------------------------------------------------------
const bass = audioEffectTool({
  suffix: '-bass-boosted',
  defaultFormat: 'mp3',
  persistKey: 'vid-bass',
  options: [
    { key: 'gain', label: 'Bass boost', type: 'range', min: 0, max: 24, step: 0.5, default: 9, unit: ' dB' },
    { key: 'freq', label: 'Boost below', type: 'range', min: 40, max: 300, step: 5, default: 110, unit: ' Hz' },
    { key: 'punch', label: 'Punch (60 Hz peak)', type: 'range', min: 0, max: 12, step: 0.5, default: 2, unit: ' dB' },
    { key: 'treble', label: 'Treble', type: 'range', min: -12, max: 12, step: 0.5, default: 0, unit: ' dB' },
    { key: 'pre', label: 'Lower the volume first', type: 'range', min: 0, max: 18, step: 0.5, default: 3, unit: ' dB', hint: 'More room for bass means a cleaner sound with less limiting.' },
  ],
  presets: [
    { label: 'Warm', values: { gain: 5, freq: 140, punch: 0, treble: 0, pre: 2 } },
    { label: 'Club', values: { gain: 9, freq: 110, punch: 3, treble: 2, pre: 4 } },
    { label: 'Car subwoofer', values: { gain: 14, freq: 80, punch: 4, treble: 0, pre: 8 } },
    { label: 'Extreme', values: { gain: 20, freq: 100, punch: 6, treble: 0, pre: 12 } },
  ],
  async process(input, o) {
    const out = await renderOffline(input.numberOfChannels, input.duration, input.sampleRate, (oc) => {
      const src = oc.createBufferSource();
      src.buffer = input;
      const pre = oc.createGain();
      pre.gain.value = fromDb(-o.pre);
      const low = oc.createBiquadFilter();
      low.type = 'lowshelf';
      low.frequency.value = o.freq;
      low.gain.value = o.gain;
      const peak = oc.createBiquadFilter();
      peak.type = 'peaking';
      peak.frequency.value = 60;
      peak.Q.value = 1.1;
      peak.gain.value = o.punch;
      const high = oc.createBiquadFilter();
      high.type = 'highshelf';
      high.frequency.value = Math.min(6000, input.sampleRate * 0.4);
      high.gain.value = o.treble;
      // Inaudible rumble would only waste headroom.
      const hp = oc.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 22;
      src.connect(pre).connect(hp).connect(low).connect(peak).connect(high).connect(oc.destination);
      src.start();
    });
    const ch = channelsOf(out);
    limit(ch, input.sampleRate, fromDb(-0.3));
    return makeBuffer(ch, input.sampleRate);
  },
  stats: (i, out) => [
    { label: 'Peak before', value: fmtDb(dB(peakOf(i))) },
    { label: 'Peak after', value: fmtDb(dB(peakOf(out))) },
  ],
  intro: null,
});

// ---------------------------------------------------------------------------
// Voice changer
// ---------------------------------------------------------------------------
const VOICES: { label: string; values: OptionValues }[] = [
  { label: 'Chipmunk', values: { pitch: 8, robot: 0, echo: 0, delay: 250, cave: 0, radio: false } },
  { label: 'Deep voice', values: { pitch: -5, robot: 0, echo: 0, delay: 250, cave: 0, radio: false } },
  { label: 'Monster', values: { pitch: -9, robot: 20, echo: 10, delay: 90, cave: 25, radio: false } },
  { label: 'Robot', values: { pitch: 0, robot: 85, echo: 15, delay: 40, cave: 0, radio: false } },
  { label: 'Alien', values: { pitch: 5, robot: 45, echo: 30, delay: 120, cave: 15, radio: false } },
  { label: 'Echo', values: { pitch: 0, robot: 0, echo: 50, delay: 320, cave: 0, radio: false } },
  { label: 'Cave', values: { pitch: 0, robot: 0, echo: 20, delay: 220, cave: 80, radio: false } },
  { label: 'Phone call', values: { pitch: 0, robot: 0, echo: 0, delay: 250, cave: 0, radio: true } },
  { label: 'Original', values: { pitch: 0, robot: 0, echo: 0, delay: 250, cave: 0, radio: false } },
];
const voiceFx = audioEffectTool({
  suffix: '-voice',
  defaultFormat: 'mp3',
  presets: VOICES,
  accept: AUDIO_OR_VIDEO_ACCEPT,
  options: [
    { key: 'pitch', label: 'Pitch', type: 'range', min: -12, max: 12, step: 0.5, default: 8, format: (v) => `${v > 0 ? '+' : ''}${v} semitones` },
    { key: 'robot', label: 'Robot', type: 'range', min: 0, max: 100, default: 0, unit: '%' },
    { key: 'echo', label: 'Echo', type: 'range', min: 0, max: 80, default: 0, unit: '%' },
    { key: 'delay', label: 'Echo delay', type: 'range', min: 30, max: 800, step: 10, default: 250, unit: ' ms', showIf: (v) => v.echo > 0 },
    { key: 'cave', label: 'Cave reverb', type: 'range', min: 0, max: 100, default: 0, unit: '%' },
    { key: 'radio', label: 'Phone / radio sound', type: 'checkbox', default: false },
  ],
  async process(input, o, api) {
    const sr = input.sampleRate;
    let ch = channelsOf(toChannels(input, input.numberOfChannels > 1 ? 2 : 1));
    if (o.pitch) {
      const ratio = Math.pow(2, o.pitch / 12);
      const st = await wsola(ch, sr, 1 / ratio, { onProgress: (f) => api.progress(f * 0.9, 'Changing the pitch…'), signal: api.signal });
      ch = st.map((c) => resampleRatio(c, ratio, sr, input.length));
    }
    if (o.robot > 0) {
      // Ring modulation plus a short comb filter gives the metallic, monotone sound.
      const mix = o.robot / 100;
      const D = Math.round(sr * 0.0085);
      ch = ch.map((c) => {
        const out = new Float32Array(c.length);
        const comb = new Float32Array(c.length);
        for (let i = 0; i < c.length; i++) {
          const ring = c[i] * Math.sin((2 * Math.PI * 58 * i) / sr);
          comb[i] = ring * 0.9 + (i >= D ? comb[i - D] * 0.62 : 0);
          out[i] = c[i] * (1 - mix) + comb[i] * mix * 1.3;
        }
        return out;
      });
    }
    if (o.radio) {
      const lo = biquadCoeffs('highpass', 420, sr);
      const hi = biquadCoeffs('lowpass', Math.min(3000, sr * 0.45), sr);
      ch = ch.map((c) => {
        const f = biquadRun(biquadRun(biquadRun(biquadRun(c, lo), lo), hi), hi);
        for (let i = 0; i < f.length; i++) f[i] = Math.tanh(f[i] * 3) * 0.6;
        return f;
      });
    }
    // Room for the echoes to fade by about 40 dB, at most 10 seconds.
    const tail = o.echo > 0 ? Math.min(10, (o.delay / 1000) * Math.ceil(Math.log(0.01) / Math.log(o.echo / 100))) : 0;
    const room = o.cave > 0 ? 2 : 0;
    const extra = Math.round(Math.max(tail, room) * sr);
    if (extra) ch = ch.map((c) => { const x = new Float32Array(c.length + extra); x.set(c); return x; });
    if (o.echo > 0) {
      const D = Math.max(1, Math.round((o.delay / 1000) * sr));
      const k = o.echo / 100;
      for (const c of ch) for (let i = D; i < c.length; i++) c[i] += c[i - D] * k;
    }
    let out = makeBuffer(ch, sr);
    if (o.cave > 0) {
      api.progress(0.95, 'Adding reverb…');
      out = await addRoom(toChannels(out, 2), (o.cave / 100) * 0.18, 2.2);
    }
    const res = channelsOf(out);
    limit(res, sr, fromDb(-0.5));
    return makeBuffer(res, sr);
  },
});

/** Adds a "record your voice" button that feeds the recording into the effect tool. */
const voice: ToolMount = (root, ctx) => {
  ensureStyle();
  let stream: MediaStream | null = null;
  const rec = new Recorder();
  const status = h('span', { class: 'mx-sub' }, 'Or record up to 5 minutes with your microphone.');
  let timer = 0;
  const btn = button('Record your voice', { icon: 'mic', onClick: () => void toggle() });
  async function toggle() {
    if (rec.state !== 'idle') return void stop();
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      rec.start(stream, supportedMime(AUDIO_RECORDER_MIMES));
      setChildren(btn, h('span', { class: 'mx-rec-dot' }), h('span', null, 'Stop recording'));
      timer = window.setInterval(() => {
        status.textContent = `Recording ${fmtTime(rec.elapsed, 0)}`;
        if (rec.elapsed > 300) void stop();
      }, 250);
    } catch (e) {
      status.textContent = mediaError(e, 'microphone');
    }
  }
  async function stop() {
    clearInterval(timer);
    const r = await rec.stop();
    stopStream(stream);
    btn.replaceChildren('Record again');
    if (!r) return;
    status.textContent = `Recorded ${fmtTime(r.seconds, 1)}`;
    const file = new File([r.blob], `my-voice.${extForMime(r.blob.type)}`, { type: r.blob.type });
    const inp = root.querySelector<HTMLInputElement>('input[type=file]');
    try {
      const dt = new DataTransfer();
      dt.items.add(file);
      inp!.files = dt.files;
      inp!.dispatchEvent(new Event('change', { bubbles: true }));
    } catch {
      toast('The recording could not be opened. Use the Voice Recorder tool and drop the file here.', 'error', 5000);
    }
  }
  ctx.signal.addEventListener('abort', () => {
    clearInterval(timer);
    void rec.stop();
    stopStream(stream);
  });
  if (hasGetUserMedia()) root.append(h('div', { style: 'margin-bottom:14px' }, panel(null, row(btn, status))));
  return voiceFx(root, ctx);
};

export default {
  'audio-silence-generator': silenceGen,
  'audio-splitter': splitter,
  'audio-merger-overlay': overlay,
  '8d-audio': eightD,
  'bass-booster': bass,
  'voice-changer': voice,
};
