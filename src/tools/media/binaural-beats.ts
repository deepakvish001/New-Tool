/**
 * Binaural Beats Generator: carrier + beat (left/right offset), presets, optional background noise, timer, export.
 */
import type { ToolMount } from '../types';
import { h, stack, panel, button, setChildren, icon, notice, numberInput, select, persisted } from '../../lib/ui';
import { audioCtx, hasWebAudio, makeBuffer, releaseAudioOn } from './_audio';
import { noiseSamples, makeLoopable, fadeEdges, type NoiseColor } from './_synth';
import { exportPanel, unsupportedAudioNotice } from './_audio-ui';
import { ensureStyle } from './_style';

const PRESETS = [
  { id: 'delta', name: 'Delta · 2 Hz', desc: 'Deep sleep', beat: 2, carrier: 150 },
  { id: 'theta', name: 'Theta · 6 Hz', desc: 'Meditation, drowsiness', beat: 6, carrier: 200 },
  { id: 'alpha', name: 'Alpha · 10 Hz', desc: 'Calm, relaxed focus', beat: 10, carrier: 220 },
  { id: 'beta', name: 'Beta · 18 Hz', desc: 'Alert, active thinking', beat: 18, carrier: 250 },
  { id: 'gamma', name: 'Gamma · 40 Hz', desc: 'High concentration', beat: 40, carrier: 300 },
];

const mount: ToolMount = (root, ctx) => {
  ensureStyle();
  if (!hasWebAudio()) return void root.append(stack(unsupportedAudioNotice()));
  releaseAudioOn(ctx.signal);
  const store = persisted('media-binaural', { carrier: 200, beat: 6, volume: 35, noise: 'none', noiseLevel: 20, minutes: 0, seconds: 300 });
  const st = store.get();
  let carrier = st.carrier;
  let beat = st.beat;
  let vol = st.volume;
  let nodes: { l: OscillatorNode; r: OscillatorNode; g: GainNode; n?: AudioBufferSourceNode; ng?: GainNode } | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const save = () => store.set({ carrier, beat, volume: vol, noise: noiseSel.value, noiseLevel: Number(noiseLvl.value), minutes: Number(timerSel.value), seconds: Number(secIn.value) || 300 });

  function start() {
    stop(0);
    const ac = audioCtx();
    const merger = ac.createChannelMerger(2);
    const l = ac.createOscillator();
    const r = ac.createOscillator();
    l.frequency.value = carrier - beat / 2;
    r.frequency.value = carrier + beat / 2;
    l.connect(merger, 0, 0);
    r.connect(merger, 0, 1);
    const g = ac.createGain();
    g.gain.setValueAtTime(0, ac.currentTime);
    g.gain.linearRampToValueAtTime((vol / 100) ** 2, ac.currentTime + 2);
    merger.connect(g).connect(ac.destination);
    l.start();
    r.start();
    nodes = { l, r, g };
    if (noiseSel.value !== 'none') {
      const sr = ac.sampleRate;
      const buf = makeBuffer([makeLoopable(noiseSamples(noiseSel.value as NoiseColor, sr * 10), sr), makeLoopable(noiseSamples(noiseSel.value as NoiseColor, sr * 10), sr)], sr);
      const n = ac.createBufferSource();
      n.buffer = buf;
      n.loop = true;
      const ng = ac.createGain();
      ng.gain.value = (Number(noiseLvl.value) / 100) ** 2;
      n.connect(ng).connect(g);
      n.start();
      nodes.n = n;
      nodes.ng = ng;
    }
    const mins = Number(timerSel.value);
    clearTimeout(timer);
    if (mins) timer = setTimeout(() => stop(6), mins * 60000);
    sync();
  }
  function stop(fade = 0.5) {
    clearTimeout(timer);
    if (!nodes) return;
    const ac = audioCtx();
    const n = nodes;
    n.g.gain.cancelScheduledValues(ac.currentTime);
    n.g.gain.setValueAtTime(n.g.gain.value, ac.currentTime);
    n.g.gain.linearRampToValueAtTime(0, ac.currentTime + fade + 0.01);
    const at = ac.currentTime + fade + 0.05;
    n.l.stop(at);
    n.r.stop(at);
    n.n?.stop(at);
    nodes = null;
    sync();
  }
  ctx.signal.addEventListener('abort', () => stop(0));
  function update() {
    if (!nodes) return;
    const ac = audioCtx();
    nodes.l.frequency.setTargetAtTime(carrier - beat / 2, ac.currentTime, 0.05);
    nodes.r.frequency.setTargetAtTime(carrier + beat / 2, ac.currentTime, 0.05);
    nodes.g.gain.setTargetAtTime((vol / 100) ** 2, ac.currentTime, 0.05);
    if (nodes.ng) nodes.ng.gain.setTargetAtTime((Number(noiseLvl.value) / 100) ** 2, ac.currentTime, 0.05);
  }
  const slider = (min: number, max: number, step: number, value: number, fmt: (v: number) => string, on: (v: number) => void) => {
    const inp = h('input', { type: 'range', class: 'tk-range', min, max, step, value });
    const val = h('span', { class: 'tk-val' }, fmt(value));
    inp.addEventListener('input', () => {
      on(Number(inp.value));
      val.textContent = fmt(Number(inp.value));
      update();
      save();
      syncInfo();
    });
    return { inp, val, set: (v: number) => ((inp.value = String(v)), (val.textContent = fmt(v))) };
  };
  const carrierS = slider(40, 1000, 1, carrier, (v) => `${v} Hz`, (v) => (carrier = v));
  const beatS = slider(0.5, 45, 0.5, beat, (v) => `${v} Hz`, (v) => (beat = v));
  const volS = slider(0, 100, 1, vol, (v) => `${v}%`, (v) => (vol = v));
  const noiseSel = select(
    [
      { value: 'none', label: 'No background noise' },
      { value: 'pink', label: 'Pink noise (rain)' },
      { value: 'brown', label: 'Brown noise (waterfall)' },
      { value: 'white', label: 'White noise' },
    ],
    { value: st.noise, onChange: () => { save(); if (nodes) start(); } },
  );
  const noiseLvl = h('input', { type: 'range', class: 'tk-range', min: 0, max: 100, value: st.noiseLevel });
  noiseLvl.addEventListener('input', () => {
    update();
    save();
  });
  const timerSel = select(
    [
      { value: '0', label: 'No timer' },
      { value: '10', label: '10 minutes' },
      { value: '20', label: '20 minutes' },
      { value: '30', label: '30 minutes' },
      { value: '60', label: '1 hour' },
    ],
    { value: String(st.minutes), onChange: () => save() },
  );
  const info = h('div', { class: 'mx-sub' });
  const syncInfo = () => (info.textContent = `Left ear ${(carrier - beat / 2).toFixed(2)} Hz · Right ear ${(carrier + beat / 2).toFixed(2)} Hz → perceived beat ${beat} Hz`);
  const playBtn = button('Play', { variant: 'primary', size: 'lg', icon: 'play', onClick: () => (nodes ? stop() : start()) });
  const sync = () => {
    setChildren(playBtn, icon(nodes ? 'square' : 'play'), h('span', null, nodes ? 'Stop' : 'Play'));
    cards.forEach((c) => c.classList.toggle('on', Number(c.dataset.beat) === beat));
  };
  const cards = PRESETS.map((p) =>
    h(
      'button',
      {
        type: 'button',
        class: 'mx-spk',
        dataset: { beat: String(p.beat) },
        style: 'font:inherit',
        onClick: () => {
          beat = p.beat;
          carrier = p.carrier;
          beatS.set(beat);
          carrierS.set(carrier);
          update();
          save();
          syncInfo();
          sync();
        },
      },
      h('span', null, p.name),
      h('span', { class: 'tk-hint', style: 'font-weight:400' }, p.desc),
    ),
  );
  const secIn = numberInput({ value: st.seconds, min: 5, max: 3600, step: 5 });
  const exp = exportPanel({
    title: 'Save as audio file',
    getBuffer: () => {
      const sr = 44100;
      const n = Math.round(Math.max(5, Math.min(3600, Number(secIn.value) || 300)) * sr);
      const L = new Float32Array(n);
      const R = new Float32Array(n);
      const a = (vol / 100) ** 2;
      const fl = carrier - beat / 2;
      const fr = carrier + beat / 2;
      for (let i = 0; i < n; i++) {
        L[i] = Math.sin((2 * Math.PI * fl * i) / sr) * a;
        R[i] = Math.sin((2 * Math.PI * fr * i) / sr) * a;
      }
      if (noiseSel.value !== 'none') {
        const nl = (Number(noiseLvl.value) / 100) ** 2 * a;
        const n1 = noiseSamples(noiseSel.value as NoiseColor, n);
        const n2 = noiseSamples(noiseSel.value as NoiseColor, n);
        for (let i = 0; i < n; i++) {
          L[i] += n1[i] * nl;
          R[i] += n2[i] * nl;
        }
      }
      fadeEdges(L, sr, 2000);
      fadeEdges(R, sr, 2000);
      return makeBuffer([L, R], sr);
    },
    getName: () => `binaural-${beat}hz-beat-${carrier}hz`,
    key: 'binaural',
    formats: ['wav', 'mp3'],
    default: 'mp3',
    extra: h('label', { class: 'tk-field', style: 'margin-top:12px' }, h('span', { class: 'tk-label' }, 'Length (seconds)'), secIn),
  });
  const field = (label: string, s: { inp: HTMLElement; val: HTMLElement }) => h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, label, s.val), s.inp);
  root.append(
    stack(
      notice('Use stereo headphones: each ear must hear a different tone for the beat to appear. Not a medical treatment; do not use while driving.', 'info'),
      h('div', { class: 'tk-grid-3', style: 'grid-template-columns:repeat(auto-fit,minmax(150px,1fr))' }, cards),
      h(
        'div',
        { class: 'tk-side' },
        h('div', { class: 'tk-col' }, panel('Background & timer', h('div', { class: 'tk-col' }, noiseSel, h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Noise level'), noiseLvl), timerSel)), exp.el),
        panel('Generator', h('div', { class: 'mx-center' }, playBtn, info), h('div', { class: 'tk-col', style: 'margin-top:16px' }, field('Beat frequency', beatS), field('Carrier tone', carrierS), field('Volume', volS))),
      ),
    ),
  );
  syncInfo();
  sync();
};
export default mount;
