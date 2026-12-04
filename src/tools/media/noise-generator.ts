/**
 * Noise Generator: white / pink / brown / blue / violet noise, live spectrum, sleep timer, export.
 */
import type { ToolMount } from '../types';
import { h, stack, panel, button, setChildren, icon, numberInput, select, persisted } from '../../lib/ui';
import { audioCtx, hasWebAudio, makeBuffer, releaseAudioOn } from './_audio';
import { noiseSamples, makeLoopable, drawSpectrum, fadeEdges, type NoiseColor } from './_synth';
import { exportPanel, unsupportedAudioNotice } from './_audio-ui';
import { ensureStyle, themeColor } from './_style';

const COLORS: { id: NoiseColor; name: string; desc: string; swatch: string }[] = [
  { id: 'white', name: 'White', desc: 'Equal energy at all frequencies. Bright hiss, good for masking.', swatch: '#e5e7eb' },
  { id: 'pink', name: 'Pink', desc: 'Softer, balanced like rain. Popular for sleep and focus.', swatch: '#f9a8d4' },
  { id: 'brown', name: 'Brown', desc: 'Deep rumble like a waterfall or strong wind.', swatch: '#a16207' },
  { id: 'blue', name: 'Blue', desc: 'Emphasizes high frequencies. Sharp hiss.', swatch: '#60a5fa' },
  { id: 'violet', name: 'Violet', desc: 'Very high-frequency hiss, used in tinnitus relief.', swatch: '#a78bfa' },
];

const mount: ToolMount = (root, ctx) => {
  ensureStyle();
  if (!hasWebAudio()) return void root.append(stack(unsupportedAudioNotice()));
  releaseAudioOn(ctx.signal);
  const store = persisted('media-noise', { color: 'pink' as NoiseColor, volume: 40, timer: '0', seconds: 60 });
  const st = store.get();
  let color: NoiseColor = st.color;
  let vol = st.volume;
  let src: AudioBufferSourceNode | null = null;
  let gain: GainNode | null = null;
  let analyser: AnalyserNode | null = null;
  let raf = 0;
  let timerEnd = 0;
  let timerId: ReturnType<typeof setInterval> | undefined;
  const save = () => store.set({ color, volume: vol, timer: timerSel.value, seconds: Number(secIn.value) || 60 });

  function loopBuffer(c: NoiseColor) {
    const sr = audioCtx().sampleRate;
    const n = sr * 12;
    return makeBuffer([makeLoopable(noiseSamples(c, n), sr), makeLoopable(noiseSamples(c, n), sr)], sr);
  }
  function start() {
    const ac = audioCtx();
    stopNow();
    src = ac.createBufferSource();
    src.buffer = loopBuffer(color);
    src.loop = true;
    gain = gain ?? ac.createGain();
    gain.gain.cancelScheduledValues(ac.currentTime);
    gain.gain.setValueAtTime(0, ac.currentTime);
    gain.gain.linearRampToValueAtTime((vol / 100) ** 2, ac.currentTime + 1.5);
    analyser = analyser ?? ac.createAnalyser();
    analyser.fftSize = 4096;
    analyser.smoothingTimeConstant = 0.85;
    src.connect(gain);
    gain.disconnect();
    gain.connect(analyser);
    analyser.disconnect();
    analyser.connect(ac.destination);
    src.start();
    const mins = Number(timerSel.value);
    timerEnd = mins ? Date.now() + mins * 60000 : 0;
    clearInterval(timerId);
    timerId = setInterval(tick, 500);
    loop();
    sync();
  }
  function tick() {
    if (!timerEnd) return setChildren(timerInfo);
    const left = timerEnd - Date.now();
    if (left <= 0) return stop(8);
    const m = Math.floor(left / 60000);
    const s = Math.floor((left % 60000) / 1000);
    timerInfo.textContent = `Stops in ${m}:${String(s).padStart(2, '0')} (fades out)`;
  }
  function stopNow() {
    if (src) {
      try {
        src.stop();
      } catch {
        /* ignore */
      }
      src.disconnect();
      src = null;
    }
  }
  function stop(fade = 0.4) {
    if (!src || !gain) return;
    const ac = audioCtx();
    const s = src;
    gain.gain.cancelScheduledValues(ac.currentTime);
    gain.gain.setValueAtTime(gain.gain.value, ac.currentTime);
    gain.gain.linearRampToValueAtTime(0, ac.currentTime + fade);
    s.stop(ac.currentTime + fade + 0.05);
    src = null;
    clearInterval(timerId);
    timerEnd = 0;
    timerInfo.textContent = '';
    setTimeout(() => cancelAnimationFrame(raf), fade * 1000 + 100);
    sync();
  }
  ctx.signal.addEventListener('abort', () => {
    clearInterval(timerId);
    cancelAnimationFrame(raf);
    stopNow();
  });
  const spec = h('canvas', { style: 'width:100%;height:120px;display:block;border-radius:10px;border:1px solid var(--border)' });
  function loop() {
    cancelAnimationFrame(raf);
    const draw = () => {
      if (analyser) drawSpectrum(spec, analyser, themeColor('--accent', '#6d5efc'), themeColor('--surface-2', '#f3f3f7'));
      raf = requestAnimationFrame(draw);
    };
    draw();
  }

  const playBtn = button('Play', { variant: 'primary', size: 'lg', icon: 'play', onClick: () => (src ? stop() : start()) });
  const sync = () => {
    setChildren(playBtn, icon(src ? 'square' : 'play'), h('span', null, src ? 'Stop' : `Play ${color} noise`));
    cards.forEach((c) => c.classList.toggle('on', c.dataset.id === color));
  };
  const cards = COLORS.map((c) =>
    h(
      'button',
      {
        type: 'button',
        class: 'mx-spk',
        dataset: { id: c.id },
        style: 'text-align:left;align-items:flex-start;cursor:pointer;font:inherit',
        onClick: () => {
          color = c.id;
          save();
          if (src) start();
          else sync();
        },
      },
      h('span', { style: `display:flex;align-items:center;gap:8px` }, h('span', { style: `width:14px;height:14px;border-radius:50%;background:${c.swatch};border:1px solid var(--border-strong)` }), `${c.name} noise`),
      h('span', { class: 'tk-hint', style: 'font-weight:400' }, c.desc),
    ),
  );
  const volIn = h('input', { type: 'range', class: 'tk-range', min: 0, max: 100, value: vol });
  const volVal = h('span', { class: 'tk-val' }, `${vol}%`);
  volIn.addEventListener('input', () => {
    vol = Number(volIn.value);
    volVal.textContent = `${vol}%`;
    if (gain && src) gain.gain.setTargetAtTime((vol / 100) ** 2, audioCtx().currentTime, 0.05);
    save();
  });
  const timerSel = select(
    [
      { value: '0', label: 'No timer' },
      { value: '5', label: '5 minutes' },
      { value: '15', label: '15 minutes' },
      { value: '30', label: '30 minutes' },
      { value: '60', label: '1 hour' },
      { value: '120', label: '2 hours' },
      { value: '480', label: '8 hours' },
    ],
    {
      value: st.timer,
      onChange: (v) => {
        save();
        timerEnd = src && Number(v) ? Date.now() + Number(v) * 60000 : 0;
        tick();
      },
    },
  );
  const timerInfo = h('div', { class: 'tk-hint' });
  const secIn = numberInput({ value: st.seconds, min: 1, max: 1800, step: 1 });
  const exp = exportPanel({
    title: 'Save as audio file',
    getBuffer: () => {
      const sr = 44100;
      const n = Math.round(Math.max(1, Math.min(1800, Number(secIn.value) || 60)) * sr);
      const g = (vol / 100) ** 2 * 1.4;
      const mk = () => {
        const d = noiseSamples(color, n);
        for (let i = 0; i < n; i++) d[i] = Math.max(-1, Math.min(1, d[i] * g));
        fadeEdges(d, sr, 500);
        return d;
      };
      return makeBuffer([mk(), mk()], sr);
    },
    getName: () => `${color}-noise`,
    key: 'noise',
    formats: ['wav', 'mp3'],
    default: 'mp3',
    extra: h('label', { class: 'tk-field', style: 'margin-top:12px' }, h('span', { class: 'tk-label' }, 'Length (seconds, up to 30 min)'), secIn),
  });
  root.append(
    stack(
      h('div', { class: 'tk-grid-3', style: 'grid-template-columns:repeat(auto-fit,minmax(170px,1fr))' }, cards),
      h(
        'div',
        { class: 'tk-side' },
        h('div', { class: 'tk-col' }, panel('Sleep timer', timerSel, h('div', { style: 'margin-top:8px' }, timerInfo)), exp.el),
        panel(
          'Player',
          h('div', { class: 'mx-center' }, playBtn),
          h('div', { class: 'tk-field', style: 'margin-top:16px' }, h('span', { class: 'tk-label' }, 'Volume', volVal), volIn),
          h('div', { class: 'tk-label', style: 'margin-top:16px;margin-bottom:6px' }, 'Live spectrum (20 Hz – 20 kHz)'),
          spec,
          h('div', { class: 'tk-hint', style: 'margin-top:8px' }, 'Noise fades in gently. It keeps playing while this tab is open, even in the background.'),
        ),
      ),
    ),
  );
  sync();
};
export default mount;
