/** White noise mixer: synthesised rain, wind, waves, fire, fan... with a sleep timer and loop export. */
import type { ToolMount } from '../types';
import { h, stack, panel, button, setChildren, icon, persisted, range, toast, select } from '../../lib/ui';
import { audioCtx, channelsOf, fmtTime, fromDb, hasWebAudio, makeBuffer, releaseAudioOn, renderOffline } from './_audio';
import { exportPanel, unsupportedAudioNotice } from './_audio-ui';
import { biquadCoeffs, biquadRun, limit } from './_dsp';
import { makeLoopable, noiseSamples } from './_synth';
import { ensureStyle } from './_style';

const TAU = Math.PI * 2;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const bp = (d: Float32Array, lo: number, hi: number, sr: number) => biquadRun(biquadRun(d, biquadCoeffs('highpass', lo, sr)), biquadCoeffs('lowpass', Math.min(hi, sr * 0.45), sr));

/** Slowly wandering value between 0 and 1 (sum of whole-cycle sines, so it loops). */
function wander(n: number, cycles: number[]) {
  const ph = cycles.map(() => rnd(0, TAU));
  return (i: number) => 0.5 + cycles.reduce((a, c, k) => a + Math.sin((TAU * c * i) / n + ph[k]), 0) / (2 * cycles.length);
}
/** Add a decaying burst at a random place, wrapped so the loop has no seam. */
function burst(d: Float32Array, at: number, len: number, fn: (k: number) => number) {
  for (let k = 0; k < len; k++) d[(at + k) % d.length] += fn(k);
}

type Gen = (sr: number, n: number) => Float32Array;
const noise = (c: Parameters<typeof noiseSamples>[0]): Gen => (sr, n) => makeLoopable(noiseSamples(c, n + Math.round(sr * 0.5)), sr, 0.5).slice(0, n);
interface Sound {
  id: string;
  label: string;
  icon: string;
  gen: Gen;
  /** Loudness trim so that equal sliders sound equally loud. */
  trim: number;
}
const SOUNDS: Sound[] = [
  {
    id: 'rain',
    label: 'Rain',
    icon: 'droplet',
    trim: 1,
    gen(sr, n) {
      const d = bp(noise('white')(sr, n), 900, 9000, sr).map((v) => v * 0.5);
      for (let i = 0; i < (n / sr) * 130; i++) {
        const f = rnd(1800, 6500);
        const a = Math.pow(Math.random(), 3) * 0.22;
        const len = Math.round(sr * rnd(0.004, 0.018));
        burst(d, Math.floor(Math.random() * n), len, (k) => a * Math.sin((TAU * f * k) / sr) * Math.exp((-5 * k) / len));
      }
      return d;
    },
  },
  {
    id: 'storm',
    label: 'Distant thunder',
    icon: 'sparkles',
    trim: 1,
    gen(sr, n) {
      const d = new Float32Array(n);
      const src = biquadRun(biquadRun(noiseSamples('brown', n), biquadCoeffs('lowpass', 140, sr)), biquadCoeffs('highpass', 25, sr));
      for (let i = 0; i < 2; i++) {
        const at = Math.floor(((i + rnd(0.1, 0.7)) / 2) * n);
        const len = Math.floor(sr * rnd(3.5, 6));
        const claps = Array.from({ length: 5 }, () => [rnd(0, 0.45), rnd(0.4, 1)]);
        burst(d, at, len, (k) => {
          const x = k / len;
          let e = 0;
          for (const [c, a] of claps) if (x > c) e += a * Math.exp(-(x - c) * 7) * Math.min(1, (x - c) * 60);
          return src[(at + k) % n] * e * 2.6 * (1 - x);
        });
      }
      return d;
    },
  },
  {
    id: 'wind',
    label: 'Wind',
    icon: 'arrow-right',
    trim: 1.1,
    gen(sr, n) {
      const src = noise('pink')(sr, n);
      const w = wander(n, [1, 2, 5]);
      const w2 = wander(n, [2, 3, 7]);
      const d = new Float32Array(n);
      // State-variable band-pass with a wandering centre; run twice so the state wraps.
      let low = 0;
      let band = 0;
      for (let p = 0; p < 2; p++)
        for (let i = 0; i < n; i++) {
          const f = 2 * Math.sin((Math.PI * (180 + 700 * w(i) * w(i))) / sr);
          low += f * band;
          const high = src[i] - low - 0.55 * band;
          band += f * high;
          d[i] = band * (0.25 + 0.9 * w2(i)) * 1.5;
        }
      return d;
    },
  },
  {
    id: 'waves',
    label: 'Ocean waves',
    icon: 'audio-lines',
    trim: 1.1,
    gen(sr, n) {
      const a = noise('pink')(sr, n);
      const lowN = biquadRun(a, biquadCoeffs('lowpass', 500, sr));
      const hiN = biquadRun(noise('white')(sr, n), biquadCoeffs('highpass', 1500, sr));
      const d = new Float32Array(n);
      const count = 3;
      for (let i = 0; i < n; i++) {
        const x = ((i / n) * count) % 1;
        const swell = x < 0.45 ? Math.pow(Math.sin((x / 0.45) * (Math.PI / 2)), 2) : Math.pow(Math.cos(((x - 0.45) / 0.55) * (Math.PI / 2)), 2);
        const wash = x < 0.38 ? 0 : Math.min(1, (x - 0.38) * 9) * Math.exp(-(x - 0.38) * 5.5);
        d[i] = lowN[i] * (0.25 + 1.7 * swell) + hiN[i] * (0.03 + 0.55 * wash);
      }
      return d;
    },
  },
  {
    id: 'stream',
    label: 'Stream',
    icon: 'droplet',
    trim: 0.9,
    gen(sr, n) {
      const d = bp(noise('pink')(sr, n), 350, 3500, sr).map((v) => v * 0.9);
      for (let i = 0; i < (n / sr) * 28; i++) {
        const f = rnd(380, 1500);
        const a = Math.pow(Math.random(), 2) * 0.16;
        const len = Math.round(sr * rnd(0.03, 0.09));
        let ph = 0;
        burst(d, Math.floor(Math.random() * n), len, (k) => {
          ph += (TAU * f * (1 + (0.7 * k) / len)) / sr; // rising bubble
          return a * Math.sin(ph) * Math.sin((Math.PI * k) / len);
        });
      }
      return d;
    },
  },
  {
    id: 'fire',
    label: 'Campfire',
    icon: 'sun',
    trim: 1.2,
    gen(sr, n) {
      const w = wander(n, [3, 7, 13]);
      const d = biquadRun(noise('brown')(sr, n), biquadCoeffs('lowpass', 420, sr)).map((v, i) => v * (0.35 + 0.5 * w(i)));
      for (let i = 0; i < (n / sr) * 9; i++) {
        const a = Math.pow(Math.random(), 2.5) * 0.7;
        const len = Math.round(sr * rnd(0.002, 0.014));
        burst(d, Math.floor(Math.random() * n), len, (k) => a * (Math.random() * 2 - 1) * Math.exp((-6 * k) / len));
      }
      return d;
    },
  },
  {
    id: 'fan',
    label: 'Fan',
    icon: 'refresh-cw',
    trim: 1,
    gen(sr, n) {
      const a = biquadRun(noise('pink')(sr, n), biquadCoeffs('lowpass', 1400, sr));
      const secs = n / sr;
      const blade = Math.round(23 * secs) / secs; // whole cycles per loop
      const hum = Math.round(96 * secs) / secs;
      return a.map((v, i) => v * (0.85 + 0.15 * Math.sin((TAU * blade * i) / sr)) + 0.035 * Math.sin((TAU * hum * i) / sr) + 0.015 * Math.sin((TAU * hum * 2 * i) / sr));
    },
  },
  { id: 'white', label: 'White noise', icon: 'grid-3x3', trim: 0.45, gen: noise('white') },
  { id: 'pink', label: 'Pink noise', icon: 'grid-3x3', trim: 0.8, gen: noise('pink') },
  { id: 'brown', label: 'Brown noise', icon: 'grid-3x3', trim: 1, gen: noise('brown') },
];
const PRESETS: { label: string; v: Record<string, number> }[] = [
  { label: 'Rainy night', v: { rain: 65, storm: 45, wind: 15 } },
  { label: 'Beach', v: { waves: 75, wind: 20 } },
  { label: 'Campsite', v: { fire: 65, wind: 20, stream: 20 } },
  { label: 'Forest stream', v: { stream: 65, wind: 25 } },
  { label: 'Focus', v: { brown: 60, rain: 20 } },
  { label: 'Baby sleep', v: { pink: 45, fan: 45 } },
];
const LOOP_SECONDS = 24;

const mount: ToolMount = (root, ctx) => {
  ensureStyle();
  if (!hasWebAudio()) return void root.append(stack(unsupportedAudioNotice()));
  releaseAudioOn(ctx.signal);
  const store = persisted<{ v: Record<string, number>; master: number }>('vid-noise-mix', { v: PRESETS[0].v, master: 70 });
  const saved = store.get();
  const vol: Record<string, number> = Object.fromEntries(SOUNDS.map((s) => [s.id, Number(saved.v?.[s.id]) || 0]));
  let masterVol = Number.isFinite(saved.master) ? saved.master : 70;
  const buffers = new Map<string, AudioBuffer>();
  const live = new Map<string, { src: AudioBufferSourceNode; gain: GainNode }>();
  let master: GainNode | null = null;
  let playing = false;
  let endsAt = 0;
  let ticker = 0;
  let again = 0;

  const SR = 44100;
  function bufferOf(s: Sound): AudioBuffer {
    let b = buffers.get(s.id);
    if (!b) {
      const n = SR * LOOP_SECONDS;
      const l = s.gen(SR, n);
      // Same loop, shifted by a prime-ish offset: wide stereo without generating twice.
      const off = Math.floor(n * 0.37);
      const r = new Float32Array(n);
      r.set(l.subarray(off));
      r.set(l.subarray(0, off), n - off);
      buffers.set(s.id, (b = makeBuffer([l, r], SR)));
    }
    return b;
  }
  const curve = (v: number) => Math.pow(v / 100, 1.6);
  function sync() {
    store.set({ v: { ...vol }, master: masterVol });
    if (!playing || !master) return;
    const ac = audioCtx();
    let generated = false;
    for (const s of SOUNDS) {
      const l = live.get(s.id);
      if (vol[s.id] > 0) {
        if (l) l.gain.gain.setTargetAtTime(curve(vol[s.id]) * s.trim, ac.currentTime, 0.08);
        else {
          if (!buffers.has(s.id)) {
            // Generating a loop takes a moment: do one per pass so the page stays responsive.
            if (generated) continue;
            generated = true;
            clearTimeout(again);
            again = window.setTimeout(sync, 15);
          }
          const src = ac.createBufferSource();
          src.buffer = bufferOf(s);
          src.loop = true;
          const gain = ac.createGain();
          gain.gain.value = 0;
          gain.gain.setTargetAtTime(curve(vol[s.id]) * s.trim, ac.currentTime, 0.25);
          src.connect(gain).connect(master);
          src.start(0, Math.random() * LOOP_SECONDS);
          live.set(s.id, { src, gain });
        }
      } else if (l) {
        l.gain.gain.setTargetAtTime(0, ac.currentTime, 0.1);
        l.src.stop(ac.currentTime + 0.6);
        live.delete(s.id);
      }
    }
    if (!endsAt) master.gain.setTargetAtTime(curve(masterVol), ac.currentTime, 0.05);
  }
  function start() {
    if (!SOUNDS.some((s) => vol[s.id] > 0)) return toast('Raise at least one sound first', 'error');
    const ac = audioCtx();
    master = ac.createGain();
    master.gain.value = curve(masterVol);
    // Safety limiter: many layers at full volume could otherwise clip.
    const guard = ac.createDynamicsCompressor();
    guard.threshold.value = -4;
    guard.knee.value = 0;
    guard.ratio.value = 20;
    guard.attack.value = 0.002;
    guard.release.value = 0.2;
    const trim = ac.createGain();
    trim.gain.value = 0.75; // undoes the compressor's built-in make-up gain
    master.connect(guard).connect(trim).connect(ac.destination);
    playing = true;
    setChildren(playBtn, icon('pause'), h('span', null, 'Stop'));
    playBtn.classList.remove('primary');
    // Let the button repaint before generating the loops.
    setTimeout(sync, 20);
    armTimer();
  }
  function stop(fade = 0.4) {
    if (!playing) return;
    playing = false;
    endsAt = 0;
    clearInterval(ticker);
    timeLeft.textContent = '';
    const ac = audioCtx();
    const m = master;
    master = null;
    m?.gain.cancelScheduledValues(ac.currentTime);
    m?.gain.setTargetAtTime(0, ac.currentTime, fade / 4);
    for (const l of live.values()) l.src.stop(ac.currentTime + fade + 0.1);
    live.clear();
    setTimeout(() => m?.disconnect(), (fade + 0.3) * 1000);
    setChildren(playBtn, icon('play'), h('span', null, 'Play'));
    playBtn.classList.add('primary');
  }
  /** `left`: seconds to go; without it the chosen time starts again. */
  function armTimer(left?: number) {
    clearInterval(ticker);
    const mins = Number(timer.value);
    const ac = audioCtx();
    master?.gain.cancelScheduledValues(ac.currentTime);
    endsAt = 0;
    timeLeft.textContent = '';
    if (!playing || !mins || !master) {
      master?.gain.setTargetAtTime(curve(masterVol), ac.currentTime, 0.05);
      return;
    }
    const total = left ?? mins * 60;
    const fade = Math.min(60, mins * 12, total);
    endsAt = ac.currentTime + total;
    // Scheduled on the audio clock, so it works even when the tab is in the background.
    master.gain.setValueAtTime(curve(masterVol), ac.currentTime);
    master.gain.setValueAtTime(curve(masterVol), endsAt - fade);
    master.gain.linearRampToValueAtTime(0, endsAt);
    const show = () => {
      const left = endsAt - audioCtx().currentTime;
      if (left <= 0) return stop(0.1);
      timeLeft.textContent = `Stops in ${fmtTime(left, 0)}`;
    };
    ticker = window.setInterval(show, 1000);
    show();
  }
  ctx.signal.addEventListener('abort', () => {
    clearInterval(ticker);
    playing = false;
  });

  const playBtn = button('Play', { variant: 'primary', size: 'lg', icon: 'play', onClick: () => (playing ? stop() : start()) });
  const timeLeft = h('span', { class: 'mx-time' });
  const timer = select(
    [{ value: '0', label: 'No timer' }, ...[5, 10, 15, 30, 45, 60, 90, 120, 240, 480].map((m) => ({ value: String(m), label: m < 60 ? `${m} minutes` : `${m / 60} hour${m === 60 ? '' : 's'}` }))],
    { value: '0', onChange: () => armTimer(), attrs: { 'aria-label': 'Sleep timer' } },
  );
  const masterRange = range({ min: 0, max: 100, value: masterVol, onInput: (v) => { masterVol = v; store.set({ v: { ...vol }, master: v }); endsAt ? armTimer(Math.max(0.1, endsAt - audioCtx().currentTime)) : sync(); } });
  const sliders: Record<string, HTMLInputElement> = {};
  const labels: Record<string, HTMLElement> = {};
  const cards = SOUNDS.map((s) => {
    const r = range({ min: 0, max: 100, value: vol[s.id], onInput: (v) => { vol[s.id] = v; mark(); sync(); } });
    r.setAttribute('aria-label', `${s.label} volume`);
    sliders[s.id] = r;
    labels[s.id] = h('span', { class: 'mx-sub' });
    return h('div', { class: 'mx-li', dataset: { id: s.id }, style: 'flex-direction:column;align-items:stretch;gap:8px;padding:12px 14px' }, h('div', { class: 'tk-row between' }, h('span', { style: 'display:flex;gap:8px;align-items:center;font-weight:600' }, icon(s.icon), s.label), labels[s.id]), r);
  });
  function mark() {
    SOUNDS.forEach((s, i) => {
      const on = vol[s.id] > 0;
      labels[s.id].textContent = on ? `${vol[s.id]}%` : 'Off';
      cards[i].style.borderColor = on ? 'var(--accent)' : 'var(--border)';
    });
  }
  const setMix = (v: Record<string, number>) => {
    for (const s of SOUNDS) {
      vol[s.id] = v[s.id] ?? 0;
      sliders[s.id].value = String(vol[s.id]);
    }
    mark();
    sync();
  };
  const pills = h('div', { class: 'mx-pills' }, PRESETS.map((p) => h('button', { type: 'button', onClick: () => setMix(p.v) }, p.label)), h('button', { type: 'button', onClick: () => setMix({}) }, 'All off'));

  const mins = select([1, 2, 5, 10].map((m) => ({ value: String(m), label: `${m} minute${m === 1 ? '' : 's'}` })), { value: '1', attrs: { 'aria-label': 'Length of the file' } });
  const exp = exportPanel({
    title: 'Save the mix as a file',
    label: 'Download mix',
    key: 'vid-mixer',
    default: 'mp3',
    signal: ctx.signal,
    getName: () => 'noise-mix-' + SOUNDS.filter((s) => vol[s.id] > 0).map((s) => s.id).join('-'),
    extra: h('label', { class: 'tk-field', style: 'margin-top:10px' }, h('span', { class: 'tk-label' }, 'Length'), mins),
    async getBuffer() {
      const on = SOUNDS.filter((s) => vol[s.id] > 0);
      if (!on.length) return null;
      const secs = Number(mins.value) * 60;
      const out = await renderOffline(2, secs, SR, (oc) => {
        const m = oc.createGain();
        m.gain.setValueAtTime(0, 0);
        m.gain.linearRampToValueAtTime(1, 2);
        m.gain.setValueAtTime(1, secs - 3);
        m.gain.linearRampToValueAtTime(0, secs);
        m.connect(oc.destination);
        for (const s of on) {
          const src = oc.createBufferSource();
          src.buffer = bufferOf(s);
          src.loop = true;
          const g = oc.createGain();
          g.gain.value = curve(vol[s.id]) * s.trim;
          src.connect(g).connect(m);
          src.start(0, Math.random() * LOOP_SECONDS);
        }
      });
      const ch = channelsOf(out);
      limit(ch, SR, fromDb(-1));
      return makeBuffer(ch, SR);
    },
  });
  mark();
  root.append(
    stack(
      panel(null, h('div', { class: 'tk-row', style: 'gap:14px;flex-wrap:wrap;align-items:center' }, playBtn, h('label', { style: 'display:flex;gap:8px;align-items:center;flex:1;min-width:180px' }, icon('volume-2'), h('span', { class: 'tk-label' }, 'Volume'), masterRange), h('label', { style: 'display:flex;gap:8px;align-items:center' }, icon('timer'), timer), timeLeft), h('div', { style: 'margin-top:14px' }, pills)),
      panel('Sounds', h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px' }, cards)),
      exp.el,
      h('div', { class: 'tk-hint' }, 'Keep the volume low for sleep, especially near babies. The timer fades the sound out slowly before it stops.'),
    ),
  );
};
export default mount;
