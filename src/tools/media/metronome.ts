/**
 * Metronome: look-ahead Web Audio scheduling (worker clock), time signatures, accents, subdivisions,
 * tap tempo, several sounds, speed trainer, keyboard shortcuts.
 */
import type { ToolMount } from '../types';
import { h, stack, panel, button, select, segmented, checkbox, numberInput, setChildren, icon, persisted, toast } from '../../lib/ui';
import { audioCtx, hasWebAudio, releaseAudioOn } from './_audio';
import { unsupportedAudioNotice } from './_audio-ui';
import { ensureStyle } from './_style';

type Sound = 'click' | 'wood' | 'beep' | 'cowbell' | 'hihat' | 'clap';
interface Settings {
  bpm: number;
  beats: number;
  unit: number;
  sub: number;
  accents: number[];
  sound: Sound;
  volume: number;
  subVolume: number;
  flash: boolean;
  trainer: boolean;
  trainerStep: number;
  trainerBars: number;
  trainerMax: number;
}
const DEFAULTS: Settings = { bpm: 100, beats: 4, unit: 4, sub: 1, accents: [2, 1, 1, 1], sound: 'click', volume: 80, subVolume: 45, flash: true, trainer: false, trainerStep: 5, trainerBars: 4, trainerMax: 160 };
const MARKINGS: [number, string][] = [
  [40, 'Grave'],
  [60, 'Largo'],
  [66, 'Larghetto'],
  [76, 'Adagio'],
  [108, 'Andante'],
  [120, 'Moderato'],
  [156, 'Allegro'],
  [176, 'Vivace'],
  [200, 'Presto'],
  [1000, 'Prestissimo'],
];
const marking = (b: number) => MARKINGS.find(([m]) => b < m)?.[1] ?? 'Prestissimo';

/** Synthesize a short percussive sample. level: 2 accent, 1 beat, 0.5 subdivision. */
function makeSound(ac: BaseAudioContext, kind: Sound, level: number): AudioBuffer {
  const sr = ac.sampleRate;
  const len = Math.round(sr * (kind === 'cowbell' ? 0.35 : 0.12));
  const b = ac.createBuffer(1, len, sr);
  const d = b.getChannelData(0);
  const acc = level >= 2;
  const amp = level >= 2 ? 1 : level >= 1 ? 0.75 : 0.5;
  let prev = 0;
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    let v = 0;
    switch (kind) {
      case 'click': {
        const f = acc ? 2000 : level >= 1 ? 1500 : 1200;
        v = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 90) + (Math.random() * 2 - 1) * Math.exp(-t * 400) * 0.4;
        break;
      }
      case 'wood': {
        const f = acc ? 1250 : level >= 1 ? 950 : 800;
        v = (Math.sin(2 * Math.PI * f * t) + 0.5 * Math.sin(2 * Math.PI * f * 2.47 * t)) * Math.exp(-t * 60) * 0.8;
        break;
      }
      case 'beep': {
        const f = acc ? 1320 : level >= 1 ? 880 : 660;
        v = Math.sin(2 * Math.PI * f * t) * (t < 0.05 ? 1 : Math.exp(-(t - 0.05) * 200)) * Math.min(1, t * 1000) * 0.7;
        break;
      }
      case 'cowbell': {
        const sq = (f: number) => (Math.sin(2 * Math.PI * f * t) > 0 ? 1 : -1);
        v = (sq(acc ? 587 : 540) + sq(acc ? 870 : 800)) * 0.25 * Math.exp(-t * (acc ? 12 : 16));
        break;
      }
      case 'hihat': {
        const w = Math.random() * 2 - 1;
        v = (w - prev) * Math.exp(-t * (acc ? 35 : 60)) * 0.8;
        prev = w;
        break;
      }
      case 'clap': {
        const w = Math.random() * 2 - 1;
        const env = Math.exp(-t * 45) + (t > 0.01 ? Math.exp(-(t - 0.01) * 300) : 0) + (t > 0.02 ? Math.exp(-(t - 0.02) * 300) : 0);
        v = w * env * 0.5;
        break;
      }
    }
    d[i] = v * amp;
  }
  return b;
}

const mount: ToolMount = (root, ctx) => {
  ensureStyle();
  if (!hasWebAudio()) return void root.append(stack(unsupportedAudioNotice()));
  releaseAudioOn(ctx.signal);
  const store = persisted<Settings>('media-metronome', DEFAULTS);
  const s: Settings = { ...DEFAULTS, ...store.get() };
  if (s.accents.length !== s.beats) s.accents = Array.from({ length: s.beats }, (_, i) => s.accents[i] ?? (i === 0 ? 2 : 1));
  const save = () => store.set({ ...s });

  // ------------------------------------------------------------------ engine
  let running = false;
  let nextTime = 0;
  let step = 0; // subdivision step counter within the bar
  let bar = 0;
  let startedAt = 0;
  let barsSinceStep = 0;
  let sounds: Record<string, AudioBuffer> = {};
  let master: GainNode | null = null;
  const queue: { time: number; beat: number; sub: number; bar: number }[] = [];
  let clock: Worker | null = null;
  let fallbackTimer: ReturnType<typeof setInterval> | undefined;
  let raf = 0;

  function buildSounds() {
    const ac = audioCtx();
    sounds = { a: makeSound(ac, s.sound, 2), n: makeSound(ac, s.sound, 1), s: makeSound(ac, s.sound, 0.5) };
  }
  function schedule() {
    const ac = audioCtx();
    while (nextTime < ac.currentTime + 0.12) {
      const beat = Math.floor(step / s.sub);
      const sub = step % s.sub;
      const level = sub === 0 ? (s.accents[beat] ?? 1) : -1;
      let buf: AudioBuffer | null = null;
      let gain = s.volume / 100;
      if (sub === 0) buf = level === 2 ? sounds.a : level === 1 ? sounds.n : null;
      else {
        buf = sounds.s;
        gain *= s.subVolume / 100;
      }
      if (buf && gain > 0) {
        const src = ac.createBufferSource();
        src.buffer = buf;
        const g = ac.createGain();
        g.gain.value = gain * gain;
        src.connect(g).connect(master!);
        src.start(nextTime);
      }
      queue.push({ time: nextTime, beat, sub, bar });
      nextTime += 60 / s.bpm / s.sub;
      step++;
      if (step >= s.beats * s.sub) {
        step = 0;
        bar++;
        if (s.trainer && running) {
          barsSinceStep++;
          if (barsSinceStep >= s.trainerBars && s.bpm < s.trainerMax) {
            barsSinceStep = 0;
            setBpm(Math.min(s.trainerMax, s.bpm + s.trainerStep), true);
          }
        }
      }
    }
  }
  function start() {
    const ac = audioCtx();
    buildSounds();
    master = ac.createGain();
    master.connect(ac.destination);
    running = true;
    step = 0;
    bar = 0;
    barsSinceStep = 0;
    queue.length = 0;
    nextTime = ac.currentTime + 0.08;
    startedAt = nextTime;
    schedule();
    try {
      const code = 'let t=null;onmessage=e=>{if(e.data==="start"){clearInterval(t);t=setInterval(()=>postMessage(0),20)}else{clearInterval(t)}}';
      const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
      clock = new Worker(url);
      URL.revokeObjectURL(url);
      clock.onmessage = () => running && schedule();
      clock.postMessage('start');
    } catch {
      fallbackTimer = setInterval(() => running && schedule(), 20);
    }
    draw();
    syncRun();
  }
  function stop() {
    running = false;
    clock?.postMessage('stop');
    clock?.terminate();
    clock = null;
    clearInterval(fallbackTimer);
    if (master) {
      const m = master;
      m.gain.setTargetAtTime(0, audioCtx().currentTime, 0.01);
      setTimeout(() => m.disconnect(), 200);
      master = null;
    }
    cancelAnimationFrame(raf);
    dots.forEach((d) => d.classList.remove('on'));
    syncRun();
  }
  ctx.signal.addEventListener('abort', stop);
  function draw() {
    const ac = audioCtx();
    let cur: (typeof queue)[number] | null = null;
    while (queue.length && queue[0].time <= ac.currentTime) cur = queue.shift()!;
    if (cur) {
      if (cur.sub === 0) {
        dots.forEach((d, i) => d.classList.toggle('on', i === cur!.beat));
        if (s.flash) {
          const accent = s.accents[cur.beat] === 2;
          main.style.boxShadow = `0 0 0 ${accent ? 4 : 2}px var(--accent)`;
          setTimeout(() => (main.style.boxShadow = ''), 90);
        }
      }
      const el = Math.max(0, ac.currentTime - startedAt);
      statusEl.textContent = `Bar ${cur.bar + 1} · Beat ${cur.beat + 1}${s.sub > 1 ? '.' + (cur.sub + 1) : ''} · ${Math.floor(el / 60)}:${String(Math.floor(el % 60)).padStart(2, '0')}`;
    }
    raf = requestAnimationFrame(draw);
  }

  // ------------------------------------------------------------------ UI
  const bpmEl = numberInput({ value: s.bpm, min: 20, max: 300, step: 1, attrs: { 'aria-label': 'Tempo in BPM', style: 'font-size:3.4rem;font-weight:800;text-align:center;width:190px;height:78px;letter-spacing:-.03em' } });
  const markEl = h('div', { style: 'font-weight:650;color:var(--accent);letter-spacing:.04em;text-transform:uppercase;font-size:.8rem' });
  const slider = h('input', { type: 'range', class: 'tk-range', min: 20, max: 300, step: 1, value: s.bpm, 'aria-label': 'Tempo', style: 'width:100%' });
  function setBpm(v: number, fromTrainer = false) {
    if (!Number.isFinite(v)) return;
    s.bpm = Math.max(20, Math.min(300, Math.round(v)));
    if (document.activeElement !== bpmEl || fromTrainer) bpmEl.value = String(s.bpm);
    slider.value = String(s.bpm);
    markEl.textContent = marking(s.bpm);
    save();
  }
  bpmEl.addEventListener('change', () => setBpm(Number(bpmEl.value)));
  bpmEl.addEventListener('input', () => {
    const v = Number(bpmEl.value);
    if (v >= 20 && v <= 300) setBpm(v);
  });
  slider.addEventListener('input', () => setBpm(Number(slider.value)));
  const nudge = (d: number) => button(d > 0 ? `+${d}` : `−${-d}`, { size: 'sm', onClick: () => setBpm(s.bpm + d) });

  const dotsHost = h('div', { class: 'mx-beats' });
  let dots: HTMLElement[] = [];
  function renderDots() {
    dots = s.accents.map((lvl, i) =>
      h(
        'button',
        {
          type: 'button',
          class: 'mx-beat',
          dataset: { level: String(lvl) },
          title: 'Click to change: accent → normal → mute',
          'aria-label': `Beat ${i + 1}: ${lvl === 2 ? 'accent' : lvl === 1 ? 'normal' : 'muted'}`,
          onClick: () => {
            s.accents[i] = s.accents[i] === 2 ? 1 : s.accents[i] === 1 ? 0 : 2;
            save();
            renderDots();
          },
        },
        String(i + 1),
      ),
    );
    setChildren(dotsHost, dots);
  }

  // tap tempo
  let taps: number[] = [];
  const tap = () => {
    const now = performance.now();
    if (taps.length && now - taps[taps.length - 1] > 2000) taps = [];
    taps.push(now);
    if (taps.length > 6) taps.shift();
    if (taps.length >= 2) {
      const iv = (taps[taps.length - 1] - taps[0]) / (taps.length - 1);
      setBpm(60000 / iv);
    }
    tapBtn.animate?.([{ transform: 'scale(.94)' }, { transform: 'scale(1)' }], { duration: 120 });
  };
  const tapBtn = button('Tap', { size: 'lg', icon: 'circle-dot', onClick: tap, title: 'Tap repeatedly in time (T)' });
  const runBtn = button('Start', { variant: 'primary', size: 'lg', icon: 'play', onClick: () => (running ? stop() : start()) });
  const syncRun = () => setChildren(runBtn, icon(running ? 'square' : 'play'), h('span', null, running ? 'Stop' : 'Start'));
  const statusEl = h('div', { class: 'mx-sub', style: 'font-family:var(--mono)' }, 'Space: start/stop · ↑↓: tempo · T: tap');

  const main = panel(
    null,
    h(
      'div',
      { class: 'mx-center', style: 'gap:14px' },
      markEl,
      h('div', { class: 'tk-row', style: 'justify-content:center;align-items:baseline;gap:6px' }, bpmEl, h('span', { style: 'font-weight:700;color:var(--text-3)' }, 'BPM')),
      h('div', { class: 'tk-row', style: 'justify-content:center;width:100%;max-width:560px;flex-wrap:nowrap' }, nudge(-5), nudge(-1), slider, nudge(1), nudge(5)),
      dotsHost,
      h('div', { class: 'tk-row', style: 'justify-content:center' }, runBtn, tapBtn),
      statusEl,
    ),
  );
  main.style.transition = 'box-shadow .08s';

  // rhythm
  const beatsSel = select(Array.from({ length: 16 }, (_, i) => String(i + 1)), {
    value: String(s.beats),
    onChange: (v) => setBeats(Number(v)),
  });
  const unitSel = select(['2', '4', '8', '16'], { value: String(s.unit), onChange: (v) => { s.unit = Number(v); save(); } });
  function setBeats(n: number, accents?: number[]) {
    s.beats = n;
    s.accents = accents ?? Array.from({ length: n }, (_, i) => s.accents[i] ?? (i === 0 ? 2 : 1));
    beatsSel.value = String(n);
    if (running) step = Math.min(step, n * s.sub - 1);
    save();
    renderDots();
  }
  const subSeg = segmented(
    [
      { value: '1', label: '♩' },
      { value: '2', label: '♪♪' },
      { value: '3', label: '3 (triplets)' },
      { value: '4', label: '♬ 16ths' },
    ],
    {
      value: String(s.sub),
      onChange: (v) => {
        const beat = Math.floor(step / s.sub);
        s.sub = Number(v);
        step = beat * s.sub;
        save();
      },
    },
  );
  const sigPresets: [string, number, number, number[]][] = [
    ['4/4', 4, 4, [2, 1, 1, 1]],
    ['3/4', 3, 4, [2, 1, 1]],
    ['2/4', 2, 4, [2, 1]],
    ['6/8', 6, 8, [2, 1, 1, 2, 1, 1]],
    ['5/4', 5, 4, [2, 1, 1, 1, 1]],
    ['7/8', 7, 8, [2, 1, 1, 2, 1, 2, 1]],
    ['12/8', 12, 8, [2, 1, 1, 2, 1, 1, 2, 1, 1, 2, 1, 1]],
  ];
  const rhythm = panel(
    'Rhythm',
    h(
      'div',
      { class: 'tk-col' },
      h('div', { class: 'mx-pills' }, sigPresets.map(([label, n, u, acc]) => h('button', { type: 'button', onClick: () => { s.unit = u; unitSel.value = String(u); setBeats(n, acc.slice()); } }, label))),
      h('div', { class: 'tk-grid-2' }, h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Beats per bar'), beatsSel), h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Beat unit'), unitSel)),
      h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Subdivision'), subSeg),
      h('div', { class: 'tk-hint' }, 'Click the numbered beats above to switch between accent, normal and muted.'),
    ),
  );

  // sound
  const soundSel = select(
    [
      { value: 'click', label: 'Click' },
      { value: 'wood', label: 'Wood block' },
      { value: 'beep', label: 'Beep' },
      { value: 'cowbell', label: 'Cowbell' },
      { value: 'hihat', label: 'Hi-hat' },
      { value: 'clap', label: 'Clap' },
    ],
    {
      value: s.sound,
      onChange: (v) => {
        s.sound = v as Sound;
        save();
        if (running) buildSounds();
        else {
          // preview
          const ac = audioCtx();
          const src = ac.createBufferSource();
          src.buffer = makeSound(ac, s.sound, 2);
          src.connect(ac.destination);
          src.start();
        }
      },
    },
  );
  const rangeField = (label: string, key: 'volume' | 'subVolume') => {
    const inp = h('input', { type: 'range', class: 'tk-range', min: 0, max: 100, value: s[key] });
    const val = h('span', { class: 'tk-val' }, `${s[key]}%`);
    inp.addEventListener('input', () => {
      s[key] = Number(inp.value);
      val.textContent = `${inp.value}%`;
      save();
    });
    return h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, label, val), inp);
  };
  const flash = checkbox('Flash on every beat', { checked: s.flash, onChange: (v) => { s.flash = v; save(); } });
  const sound = panel('Sound', h('div', { class: 'tk-col' }, h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Click sound'), soundSel), rangeField('Volume', 'volume'), rangeField('Subdivision volume', 'subVolume'), flash));

  // trainer
  const num = (key: 'trainerStep' | 'trainerBars' | 'trainerMax', min: number, max: number) => {
    const inp = numberInput({ value: s[key], min, max, step: 1 });
    inp.addEventListener('change', () => {
      const v = Number(inp.value);
      if (!Number.isFinite(v) || v < min || v > max) {
        toast(`Enter a number from ${min} to ${max}`, 'error');
        inp.value = String(s[key]);
        return;
      }
      s[key] = v;
      save();
    });
    return inp;
  };
  const trainer = panel(
    'Speed trainer',
    h(
      'div',
      { class: 'tk-col' },
      checkbox('Increase the tempo automatically', { checked: s.trainer, onChange: (v) => { s.trainer = v; barsSinceStep = 0; save(); } }),
      h('div', { class: 'tk-grid-3' }, h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, '+ BPM'), num('trainerStep', 1, 50)), h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'every … bars'), num('trainerBars', 1, 64)), h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'up to BPM'), num('trainerMax', 20, 300))),
      h('div', { class: 'tk-hint' }, 'Great for building speed on a difficult passage.'),
    ),
  );

  const onKey = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName) && t !== slider) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Space') {
      if (t && t.tagName === 'BUTTON') return; // let the focused button handle it
      e.preventDefault();
      running ? stop() : start();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
      e.preventDefault();
      setBpm(s.bpm + (e.shiftKey ? 10 : 1));
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
      e.preventDefault();
      setBpm(s.bpm - (e.shiftKey ? 10 : 1));
    } else if (e.key === 't' || e.key === 'T') tap();
  };
  document.addEventListener('keydown', onKey);
  ctx.signal.addEventListener('abort', () => document.removeEventListener('keydown', onKey));

  root.append(stack(main, h('div', { class: 'tk-grid-3' }, rhythm, sound, trainer)));
  renderDots();
  setBpm(s.bpm);
};
export default mount;
