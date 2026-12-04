/**
 * Frequency Sweep Generator: linear/log chirp, live frequency readout, WAV/MP3 export.
 */
import type { ToolMount } from '../types';
import { h, stack, panel, button, setChildren, icon, persisted } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import { BufferPlayer, hasWebAudio, releaseAudioOn } from './_audio';
import { WAVES, sweepSamples, sweepFreqAt, toBuffer, type Wave } from './_synth';
import { exportPanel, unsupportedAudioNotice } from './_audio-ui';
import { ensureStyle, themeColor, onThemeChange } from './_style';

const PRESETS: { label: string; v: Record<string, any> }[] = [
  { label: 'Full range 20 Hz – 20 kHz', v: { f1: 20, f2: 20000, seconds: 20, mode: 'log' } },
  { label: 'Bass 20 – 200 Hz', v: { f1: 20, f2: 200, seconds: 15, mode: 'log' } },
  { label: 'Hearing test 8 – 20 kHz', v: { f1: 8000, f2: 20000, seconds: 20, mode: 'linear' } },
  { label: 'Speech band 300 – 3400 Hz', v: { f1: 300, f2: 3400, seconds: 10, mode: 'log' } },
  { label: 'Down 20 kHz – 20 Hz', v: { f1: 20000, f2: 20, seconds: 20, mode: 'log' } },
];

const mount: ToolMount = (root, ctx) => {
  ensureStyle();
  if (!hasWebAudio()) return void root.append(stack(unsupportedAudioNotice()));
  releaseAudioOn(ctx.signal);
  const store = persisted<Record<string, any>>('media-sweep', {});
  const opts = renderOptions(
    [
      { key: 'f1', label: 'Start frequency (Hz)', type: 'number', default: 20, min: 1, max: 24000, width: 'sm' },
      { key: 'f2', label: 'End frequency (Hz)', type: 'number', default: 20000, min: 1, max: 24000, width: 'sm' },
      { key: 'seconds', label: 'Duration (s)', type: 'number', default: 10, min: 0.5, max: 600, width: 'sm' },
      { key: 'mode', label: 'Sweep', type: 'segmented', default: 'log', options: [{ value: 'log', label: 'Logarithmic' }, { value: 'linear', label: 'Linear' }], hint: 'Logarithmic spends equal time per octave and sounds even.' },
      { key: 'type', label: 'Waveform', type: 'select', default: 'sine', options: WAVES },
      { key: 'volume', label: 'Volume', type: 'range', min: 1, max: 100, default: 35, unit: '%' },
    ],
    (v) => {
      store.set({ ...v });
      player.stop();
      draw();
    },
    { initial: store.get(), stack: true },
  );
  const valid = () => {
    const v = opts.values;
    const ok = [v.f1, v.f2, v.seconds].every(Number.isFinite) && v.f1 > 0 && v.f2 > 0 && v.seconds > 0;
    return ok ? { f1: v.f1, f2: v.f2, sec: Math.min(600, v.seconds), mode: v.mode as 'log' | 'linear', type: v.type as Wave, vol: (v.volume / 100) ** 2 } : null;
  };
  const make = () => {
    const p = valid();
    if (!p) return null;
    const sr = Math.max(p.f1, p.f2) > 20000 ? 48000 : 44100;
    return toBuffer(sweepSamples(p.type, Math.min(p.f1, sr / 2), Math.min(p.f2, sr / 2), p.sec, p.mode, sr, p.vol), sr);
  };
  const player = new BufferPlayer(ctx.signal);
  const big = h('div', { class: 'mx-big' }, '— Hz');
  const timeEl = h('div', { class: 'mx-sub' });
  const playBtn = button('Play sweep', { variant: 'primary', size: 'lg', icon: 'play', onClick: () => {
    if (player.playing) return player.stop();
    const b = make();
    if (!b) return;
    player.setBuffer(b);
    player.play(0);
  } });
  player.onState = (p) => {
    setChildren(playBtn, icon(p ? 'square' : 'play'), h('span', null, p ? 'Stop' : 'Play sweep'));
    if (!p) big.textContent = '— Hz';
    draw();
  };
  player.onTime = (t) => {
    const p = valid();
    if (!p) return;
    const f = sweepFreqAt(p.f1, p.f2, Math.min(1, t / p.sec), p.mode);
    big.textContent = `${f >= 1000 ? (f / 1000).toFixed(2) + ' k' : f.toFixed(0) + ' '}Hz`;
    timeEl.textContent = `${t.toFixed(1)} / ${p.sec.toFixed(1)} s`;
    draw(t / p.sec);
  };
  const graph = h('canvas', { style: 'width:100%;height:150px;display:block;border-radius:10px;background:var(--surface-2);border:1px solid var(--border)' });
  function draw(pos?: number) {
    const p = valid();
    const r = graph.getBoundingClientRect();
    if (r.width < 10) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    graph.width = Math.round(r.width * dpr);
    graph.height = Math.round(r.height * dpr);
    const g = graph.getContext('2d')!;
    const W = graph.width,
      H = graph.height;
    g.clearRect(0, 0, W, H);
    if (!p) return;
    const lo = 20,
      hi = 24000;
    const y = (f: number) => H - (Math.log(Math.max(lo, f) / lo) / Math.log(hi / lo)) * H * 0.9 - H * 0.05;
    g.fillStyle = themeColor('--text-3', '#888');
    g.font = `${10 * dpr}px ui-monospace, monospace`;
    g.strokeStyle = themeColor('--border', '#ddd');
    for (const f of [20, 100, 1000, 10000]) {
      g.beginPath();
      g.moveTo(0, y(f));
      g.lineTo(W, y(f));
      g.stroke();
      g.fillText(f >= 1000 ? `${f / 1000}k` : `${f}`, 4 * dpr, y(f) - 3 * dpr);
    }
    g.strokeStyle = themeColor('--accent', '#6d5efc');
    g.lineWidth = 2.5 * dpr;
    g.beginPath();
    for (let x = 0; x <= W; x += 2) {
      const yy = y(sweepFreqAt(p.f1, p.f2, x / W, p.mode));
      if (x === 0) g.moveTo(x, yy);
      else g.lineTo(x, yy);
    }
    g.stroke();
    if (pos !== undefined && player.playing) {
      g.fillStyle = themeColor('--danger', 'red');
      g.fillRect(pos * W - dpr, 0, 2 * dpr, H);
    }
  }
  new ResizeObserver(() => draw()).observe(graph);
  onThemeChange(() => draw(), ctx.signal);
  const exp = exportPanel({ title: 'Save as audio file', getBuffer: make, getName: () => { const p = valid(); return p ? `sweep-${p.f1}-${p.f2}hz-${p.mode}` : 'sweep'; }, key: 'sweep', formats: ['wav', 'mp3'] });
  root.append(
    stack(
      h('div', { class: 'mx-pills' }, PRESETS.map((pr) => h('button', { type: 'button', onClick: () => { for (const [k, val] of Object.entries(pr.v)) opts.set(k, val); store.set({ ...opts.values }); player.stop(); draw(); } }, pr.label))),
      h('div', { class: 'tk-side' }, h('div', { class: 'tk-col' }, panel('Sweep settings', opts.el), exp.el), panel('Player', h('div', { class: 'mx-center' }, big, timeEl, playBtn), h('div', { style: 'margin-top:14px' }, graph), h('div', { class: 'tk-hint', style: 'margin-top:8px' }, 'Start quietly: speakers can be damaged by loud high or low frequencies.'))),
    ),
  );
};
export default mount;
