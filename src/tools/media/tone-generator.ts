/**
 * Tone Generator: live oscillator with log frequency slider, note picker, balance and WAV/MP3 export.
 */
import type { ToolMount } from '../types';
import { h, stack, panel, row, button, notice, segmented, select, numberInput, setChildren, icon, persisted } from '../../lib/ui';
import { hasWebAudio, releaseAudioOn } from './_audio';
import { LiveTone, WAVES, toneSamples, toBuffer, oscSample, type Wave } from './_synth';
import { exportPanel, unsupportedAudioNotice } from './_audio-ui';
import { noteOf, midiToFreq, noteName } from './_dsp';
import { ensureStyle, themeColor, onThemeChange } from './_style';

const MIN = 1;
const MAX = 22000;
const toSlider = (f: number) => (Math.log(f / MIN) / Math.log(MAX / MIN)) * 1000;
const fromSlider = (v: number) => MIN * Math.pow(MAX / MIN, v / 1000);
const PRESETS: [string, number][] = [
  ['A4 · 440 Hz', 440],
  ['432 Hz', 432],
  ['Middle C · 261.6 Hz', 261.63],
  ['1 kHz test', 1000],
  ['50 Hz hum', 50],
  ['60 Hz hum', 60],
  ['100 Hz bass', 100],
  ['10 kHz', 10000],
  ['15 kHz', 15000],
  ['17.4 kHz (mosquito)', 17400],
];

const mount: ToolMount = (root, ctx) => {
  ensureStyle();
  if (!hasWebAudio()) return void root.append(stack(unsupportedAudioNotice()));
  releaseAudioOn(ctx.signal);
  const store = persisted('media-tone', { freq: 440, type: 'sine' as Wave, volume: 30, balance: 0, seconds: 5 });
  const s = store.get();
  const tone = new LiveTone(s.type, s.freq, (s.volume / 100) ** 2, s.balance);
  ctx.signal.addEventListener('abort', () => tone.stop());
  const save = () => store.set({ freq: tone.freq, type: tone.type, volume: vol, balance: tone.balance, seconds: Number(secIn.value) || 5 });
  let vol = s.volume;

  const big = numberInput({ value: s.freq, min: MIN, max: MAX, step: 0.01, attrs: { 'aria-label': 'Frequency in hertz', style: 'font-size:2.4rem;font-weight:800;text-align:center;max-width:260px;height:64px' } });
  const noteEl = h('div', { class: 'mx-sub' });
  const slider = h('input', { type: 'range', class: 'tk-range', min: 0, max: 1000, step: 0.1, value: toSlider(s.freq), 'aria-label': 'Frequency (logarithmic)' });
  const setFreq = (f: number, from?: string) => {
    if (!Number.isFinite(f)) return;
    f = Math.max(MIN, Math.min(MAX, f));
    tone.set({ freq: f });
    if (from !== 'input') big.value = String(Math.round(f * 100) / 100);
    if (from !== 'slider') slider.value = String(toSlider(f));
    const n = noteOf(f);
    noteEl.textContent = f >= 16 ? `Nearest note: ${n.name}${n.octave} (${n.cents >= 0 ? '+' : ''}${n.cents.toFixed(0)} cents) · period ${(1000 / f).toFixed(3)} ms` : `Period ${(1000 / f).toFixed(1)} ms (below hearing; felt as pulses)`;
    save();
    drawScope();
  };
  big.addEventListener('input', () => setFreq(Number(big.value), 'input'));
  slider.addEventListener('input', () => setFreq(fromSlider(Number(slider.value)), 'slider'));
  const nudge = (label: string, fn: (f: number) => number) => button(label, { size: 'sm', onClick: () => setFreq(fn(tone.freq)) });
  const notes = select(
    Array.from({ length: 88 }, (_, i) => i + 21).map((m) => ({ value: String(m), label: `${noteName(m)} · ${midiToFreq(m).toFixed(2)} Hz` })),
    { value: '69', onChange: (v) => setFreq(midiToFreq(Number(v))) },
  );
  const typeSeg = segmented(WAVES, {
    value: s.type,
    onChange: (v) => {
      tone.set({ type: v as Wave });
      save();
      drawScope();
    },
  });
  const volIn = h('input', { type: 'range', class: 'tk-range', min: 0, max: 100, value: vol });
  const volVal = h('span', { class: 'tk-val' }, `${vol}%`);
  volIn.addEventListener('input', () => {
    vol = Number(volIn.value);
    volVal.textContent = `${vol}%`;
    tone.set({ volume: (vol / 100) ** 2 });
    save();
  });
  const balIn = h('input', { type: 'range', class: 'tk-range', min: -1, max: 1, step: 0.05, value: s.balance });
  const balVal = h('span', { class: 'tk-val' });
  const syncBal = () => (balVal.textContent = tone.balance === 0 ? 'Center' : tone.balance < 0 ? `${Math.round(-tone.balance * 100)}% left` : `${Math.round(tone.balance * 100)}% right`);
  balIn.addEventListener('input', () => {
    tone.set({ balance: Number(balIn.value) });
    syncBal();
    save();
  });
  syncBal();

  const playBtn = button('Play', { variant: 'primary', size: 'lg', icon: 'play', onClick: () => toggle() });
  function toggle() {
    if (tone.playing) tone.stop();
    else tone.start();
    setChildren(playBtn, icon(tone.playing ? 'square' : 'play'), h('span', null, tone.playing ? 'Stop' : 'Play'));
  }
  const scope = h('canvas', { style: 'width:100%;height:90px;display:block;border-radius:10px;background:var(--surface-2);border:1px solid var(--border)' });
  function drawScope() {
    const r = scope.getBoundingClientRect();
    if (r.width < 10) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    scope.width = Math.round(r.width * dpr);
    scope.height = Math.round(r.height * dpr);
    const g = scope.getContext('2d')!;
    g.clearRect(0, 0, scope.width, scope.height);
    g.strokeStyle = themeColor('--accent', '#6d5efc');
    g.lineWidth = 2.5 * dpr;
    g.beginPath();
    const W = scope.width,
      H = scope.height;
    for (let x = 0; x <= W; x++) {
      const ph = ((x / W) * 2) % 1;
      const y = H / 2 - oscSample(tone.type, ph) * H * 0.38;
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }
  new ResizeObserver(() => drawScope()).observe(scope);
  onThemeChange(drawScope, ctx.signal);

  const secIn = numberInput({ value: s.seconds, min: 0.1, max: 600, step: 0.1, attrs: { 'aria-label': 'Duration in seconds' } });
  const exp = exportPanel({
    title: 'Save as audio file',
    getBuffer: () => {
      const sec = Math.max(0.1, Math.min(600, Number(secIn.value) || 5));
      const sr = tone.freq > 20000 ? 48000 : 44100;
      return toBuffer(toneSamples(tone.type, tone.freq, sec, sr, (vol / 100) ** 2), sr, tone.balance !== 0, tone.balance);
    },
    getName: () => `tone-${Math.round(tone.freq * 100) / 100}hz-${tone.type}`,
    key: 'tone',
    formats: ['wav', 'mp3'],
    extra: h('label', { class: 'tk-field', style: 'margin-top:12px' }, h('span', { class: 'tk-label' }, 'Duration (seconds)'), secIn),
  });

  root.append(
    stack(
      notice('Start with a low volume, especially with headphones. Very high and very low frequencies can be inaudible but still loud.', 'warn'),
      h(
        'div',
        { class: 'tk-side' },
        h('div', { class: 'tk-col' }, panel('Waveform', typeSeg, h('div', { style: 'margin-top:12px' }, scope)), exp.el),
        panel(
          'Frequency',
          h(
            'div',
            { class: 'mx-center' },
            h('div', { class: 'tk-row', style: 'justify-content:center;align-items:baseline' }, big, h('span', { style: 'font-size:1.5rem;font-weight:700;color:var(--text-3)' }, 'Hz')),
            noteEl,
            slider,
            row(nudge('÷2 (octave down)', (f) => f / 2), nudge('−10', (f) => f - 10), nudge('−1', (f) => f - 1), nudge('+1', (f) => f + 1), nudge('+10', (f) => f + 10), nudge('×2 (octave up)', (f) => f * 2)),
            playBtn,
          ),
          h('div', { class: 'tk-grid-2', style: 'margin-top:16px' }, h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Volume', volVal), volIn), h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Balance', balVal), balIn)),
          h('div', { class: 'tk-field', style: 'margin-top:12px' }, h('span', { class: 'tk-label' }, 'Musical note'), notes),
          h('div', { class: 'mx-pills', style: 'margin-top:12px' }, PRESETS.map(([l, f]) => h('button', { type: 'button', onClick: () => setFreq(f) }, l))),
        ),
      ),
    ),
  );
  setFreq(s.freq);
  const onKey = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (e.code === 'Space' && !(t && /INPUT|TEXTAREA|SELECT|BUTTON/.test(t.tagName))) {
      e.preventDefault();
      toggle();
    }
  };
  document.addEventListener('keydown', onKey);
  ctx.signal.addEventListener('abort', () => document.removeEventListener('keydown', onKey));
};
export default mount;
