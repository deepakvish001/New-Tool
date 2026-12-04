/**
 * 10-band graphic equalizer with live preview (Web Audio biquads) and offline export.
 */
import type { ToolMount } from '../types';
import { h, stack, panel, row, button, notice, dropzone, setChildren, formatBytes, baseName, checkbox, persisted } from '../../lib/ui';
import {
  AUDIO_ACCEPT,
  BufferPlayer,
  audioCtx,
  channelsOf,
  decodeAudioFile,
  describeBuffer,
  fmtTime,
  fromDb,
  hasWebAudio,
  makeBuffer,
  peakOf,
  releaseAudioOn,
  renderOffline,
} from './_audio';
import { biquadCoeffs, limit } from './_dsp';
import { Waveform } from './_wave';
import { exportPanel, playButton, unsupportedAudioNotice } from './_audio-ui';
import { ensureStyle, themeColor, onThemeChange } from './_style';

const BANDS = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
const Q = 1.41;
const PRESETS: Record<string, number[]> = {
  Flat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  'Bass boost': [7, 6, 5, 3, 1, 0, 0, 0, 0, 0],
  'Bass cut': [-8, -6, -4, -2, 0, 0, 0, 0, 0, 0],
  'Treble boost': [0, 0, 0, 0, 0, 1, 2, 4, 6, 7],
  'Vocal boost': [-3, -2, -1, 0, 2, 4, 4, 3, 1, 0],
  'Voice / podcast': [-8, -6, -2, 0, 1, 2, 3, 3, 1, -2],
  Rock: [5, 4, 3, 1, -1, -1, 1, 3, 4, 5],
  Pop: [-1, 1, 3, 4, 3, 0, -1, -1, 0, 1],
  Jazz: [3, 2, 1, 2, -1, -1, 0, 1, 2, 3],
  Classical: [4, 3, 2, 1, 0, 0, 0, 1, 2, 3],
  Electronic: [5, 4, 1, 0, -2, 1, 0, 1, 4, 5],
  Loudness: [6, 4, 1, 0, -1, 0, 1, 2, 4, 5],
  'Lo-fi / phone': [-12, -12, -8, -2, 4, 6, 3, -4, -12, -12],
};
const fmtHz = (f: number) => (f >= 1000 ? `${f / 1000}k` : String(f));

function response(gains: number[], out: number, f: number, sr = 48000): number {
  let db = out;
  const w = (2 * Math.PI * f) / sr;
  const cw = Math.cos(w),
    sw = Math.sin(w),
    c2 = Math.cos(2 * w),
    s2 = Math.sin(2 * w);
  BANDS.forEach((fc, i) => {
    if (!gains[i]) return;
    const c = biquadCoeffs('peaking', Math.min(fc, sr * 0.45), sr, Q, gains[i]);
    const nr = c.b0 + c.b1 * cw + c.b2 * c2;
    const ni = -(c.b1 * sw + c.b2 * s2);
    const dr = 1 + c.a1 * cw + c.a2 * c2;
    const di = -(c.a1 * sw + c.a2 * s2);
    db += 10 * Math.log10((nr * nr + ni * ni) / (dr * dr + di * di));
  });
  return db;
}

const mount: ToolMount = (root, ctx) => {
  ensureStyle();
  if (!hasWebAudio()) return void root.append(stack(unsupportedAudioNotice()));
  releaseAudioOn(ctx.signal);
  const store = persisted<{ gains: number[]; out: number }>('media-eq', { gains: PRESETS.Flat.slice(), out: 0 });
  const st = store.get();
  const gains = (st.gains?.length === 10 ? st.gains : PRESETS.Flat).slice();
  let outGain = st.out ?? 0;
  let file: File | null = null;
  let buf: AudioBuffer | null = null;
  let bypass = false;
  let nodes: { filters: BiquadFilterNode[]; gain: GainNode; input: GainNode } | null = null;

  const player = new BufferPlayer(ctx.signal);
  const wave = new Waveform({ height: 110, zoomable: true, signal: ctx.signal, onSeek: (t) => player.seek(t) });
  player.onTime = (t) => {
    wave.setPlayhead(t);
    timeEl.textContent = fmtTime(t);
  };
  const timeEl = h('span', { class: 'mx-time' }, '0:00.00');

  function ensureChain() {
    if (nodes) return nodes;
    const ac = audioCtx();
    const input = ac.createGain();
    const filters = BANDS.map((f) => {
      const b = ac.createBiquadFilter();
      b.type = 'peaking';
      b.frequency.value = Math.min(f, ac.sampleRate * 0.45);
      b.Q.value = Q;
      return b;
    });
    const gain = ac.createGain();
    nodes = { filters, gain, input };
    wire();
    gain.connect(ac.destination);
    player.destination = input;
    return nodes;
  }
  function wire() {
    if (!nodes) return;
    const { filters, gain, input } = nodes;
    input.disconnect();
    filters.forEach((f) => f.disconnect());
    if (bypass) input.connect(gain);
    else {
      input.connect(filters[0]);
      for (let i = 0; i < filters.length - 1; i++) filters[i].connect(filters[i + 1]);
      filters[filters.length - 1].connect(gain);
    }
    applyLive();
  }
  function applyLive() {
    if (!nodes) return;
    const ac = audioCtx();
    nodes.filters.forEach((f, i) => f.gain.setTargetAtTime(gains[i], ac.currentTime, 0.02));
    nodes.gain.gain.setTargetAtTime(bypass ? 1 : fromDb(outGain), ac.currentTime, 0.02);
  }
  function changed() {
    store.set({ gains: gains.slice(), out: outGain });
    applyLive();
    drawCurve();
    sliders.forEach((s, i) => {
      s.input.value = String(gains[i]);
      s.label.textContent = `${gains[i] > 0 ? '+' : ''}${gains[i]}`;
    });
    outIn.value = String(outGain);
    outVal.textContent = `${outGain > 0 ? '+' : ''}${outGain} dB`;
    for (const b of presetBtns) b.setAttribute('aria-pressed', String(PRESETS[b.dataset.name!].every((v, i) => v === gains[i])));
  }

  // --- sliders ---------------------------------------------------------------
  const sliders = BANDS.map((f, i) => {
    const inp = h('input', { type: 'range', min: -12, max: 12, step: 0.5, value: gains[i], 'aria-label': `${fmtHz(f)} Hz` });
    const label = h('b', null, '0');
    inp.addEventListener('input', () => {
      gains[i] = Number(inp.value);
      changed();
    });
    inp.addEventListener('dblclick', () => {
      gains[i] = 0;
      changed();
    });
    return { input: inp, label, el: h('div', { class: 'mx-band' }, label, inp, h('span', null, fmtHz(f))) };
  });
  const outIn = h('input', { type: 'range', class: 'tk-range', min: -12, max: 12, step: 0.5, value: outGain });
  const outVal = h('span', { class: 'tk-val' });
  outIn.addEventListener('input', () => {
    outGain = Number(outIn.value);
    changed();
  });
  const presetBtns = Object.keys(PRESETS).map((name) =>
    h('button', { type: 'button', dataset: { name }, onClick: () => { PRESETS[name].forEach((v, i) => (gains[i] = v)); changed(); } }, name),
  );
  const bypassBox = checkbox('Bypass (hear the original)', {
    onChange: (v) => {
      bypass = v;
      if (nodes) wire();
    },
  });

  // --- response curve ----------------------------------------------------------
  const curve = h('canvas', { style: 'width:100%;height:130px;display:block;border-radius:10px;background:var(--surface-2);border:1px solid var(--border)' });
  function drawCurve() {
    const r = curve.getBoundingClientRect();
    if (r.width < 10) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    curve.width = Math.round(r.width * dpr);
    curve.height = Math.round(r.height * dpr);
    const g = curve.getContext('2d')!;
    const W = curve.width,
      H = curve.height;
    g.clearRect(0, 0, W, H);
    const fx = (f: number) => (Math.log10(f / 20) / Math.log10(1000)) * W;
    const fy = (db: number) => H / 2 - (db / 15) * (H / 2) * 0.9;
    g.strokeStyle = themeColor('--border', '#ddd');
    g.lineWidth = dpr;
    g.fillStyle = themeColor('--text-3', '#888');
    g.font = `${10 * dpr}px ui-monospace, monospace`;
    for (const db of [-12, -6, 0, 6, 12]) {
      g.beginPath();
      g.moveTo(0, fy(db));
      g.lineTo(W, fy(db));
      g.stroke();
      g.fillText(`${db > 0 ? '+' : ''}${db}`, 4 * dpr, fy(db) - 2 * dpr);
    }
    for (const f of BANDS) {
      g.beginPath();
      g.moveTo(fx(f), 0);
      g.lineTo(fx(f), H);
      g.stroke();
    }
    g.strokeStyle = themeColor('--accent', '#6d5efc');
    g.lineWidth = 2.5 * dpr;
    g.beginPath();
    for (let x = 0; x <= W; x += 2) {
      const f = 20 * Math.pow(1000, x / W);
      const y = fy(Math.max(-15, Math.min(15, response(gains, outGain, f))));
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }
  new ResizeObserver(() => drawCurve()).observe(curve);
  onThemeChange(drawCurve, ctx.signal);

  // --- export ------------------------------------------------------------------
  async function renderEq(): Promise<AudioBuffer | null> {
    if (!buf) return null;
    const b = buf;
    const out = await renderOffline(b.numberOfChannels, b.duration, b.sampleRate, (oc) => {
      const src = oc.createBufferSource();
      src.buffer = b;
      let node: AudioNode = src;
      BANDS.forEach((f, i) => {
        if (!gains[i]) return;
        const bq = oc.createBiquadFilter();
        bq.type = 'peaking';
        bq.frequency.value = Math.min(f, b.sampleRate * 0.45);
        bq.Q.value = Q;
        bq.gain.value = gains[i];
        node.connect(bq);
        node = bq;
      });
      const g = oc.createGain();
      g.gain.value = fromDb(outGain);
      node.connect(g).connect(oc.destination);
      src.start();
    });
    const ch = channelsOf(out);
    if (peakOf(ch) > 0.995) limit(ch, b.sampleRate, fromDb(-0.3));
    return makeBuffer(ch, b.sampleRate);
  }
  const exp = exportPanel({ getBuffer: renderEq, getName: () => `${baseName(file?.name ?? 'audio')}-eq`, key: 'eq', signal: ctx.signal, extra: h('div', { class: 'tk-hint', style: 'margin-top:8px' }, 'Peaks that would clip are caught by a limiter.') });

  const titleEl = h('span', null, 'Audio');
  const infoEl = h('div', { class: 'mx-sub', style: 'margin:-6px 0 10px' });
  const playBtn = playButton(player, { label: 'Play', variant: 'primary', size: 'md' });
  const eqPanel = panel(
    { title: 'Equalizer', actions: [button('Reset', { size: 'sm', variant: 'ghost', icon: 'rotate-ccw', onClick: () => { gains.fill(0); outGain = 0; changed(); } })] },
    h('div', { class: 'mx-pills', style: 'margin-bottom:14px' }, presetBtns),
    curve,
    h('div', { class: 'mx-eq', style: 'margin-top:14px' }, sliders.map((s) => s.el)),
    h('div', { class: 'tk-hint', style: 'margin-top:6px;text-align:center' }, 'Drag the sliders (dB). Double-click a slider to reset it.'),
    h('div', { class: 'tk-field', style: 'margin-top:14px;max-width:360px' }, h('span', { class: 'tk-label' }, 'Output gain', outVal), outIn),
  );
  const previewPanel = panel(
    null,
    h('div', { class: 'tk-panel-title' }, titleEl),
    infoEl,
    wave.el,
    h('div', { class: 'tk-row between', style: 'margin-top:12px' }, h('div', { class: 'mx-transport' }, playBtn, bypassBox), timeEl),
    h('div', { class: 'tk-hint', style: 'margin-top:6px' }, 'Changes are heard instantly while playing.'),
  );
  const workspace = h('div', { class: 'tk-col', hidden: true }, previewPanel, eqPanel, exp.el);
  const status = h('div');
  const drop = dropzone({
    accept: AUDIO_ACCEPT,
    ctx,
    label: 'Drop an audio file here or click to choose',
    hint: 'MP3, WAV, M4A, OGG, FLAC… · Stays on your device',
    onFiles: (f) => void load(f[0]),
  });
  async function load(f: File) {
    setChildren(status, notice('Decoding audio…', 'info'));
    player.stop();
    try {
      const b = await decodeAudioFile(f, f.name);
      file = f;
      buf = b;
      ensureChain();
      player.setBuffer(b);
      wave.setBuffer(b);
      titleEl.textContent = f.name;
      infoEl.textContent = `${describeBuffer(b)} · ${formatBytes(f.size)}`;
      workspace.hidden = false;
      drop.classList.add('compact');
      setChildren(status);
      drawCurve();
    } catch (e: any) {
      setChildren(status, notice(e?.message ?? String(e), 'error'));
    }
  }
  root.append(stack(drop, status, workspace));
  changed();
  void row;
};
export default mount;
