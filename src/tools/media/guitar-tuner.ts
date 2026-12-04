/**
 * Guitar & Chromatic Tuner: microphone pitch detection (McLeod NSDF), note + cents gauge,
 * instrument string presets, A4 calibration and reference tones.
 */
import type { ToolMount } from '../types';
import { h, stack, panel, button, notice, select, numberInput, setChildren, icon, persisted } from '../../lib/ui';
import { audioCtx, releaseAudioOn } from './_audio';
import { detectPitch, noteOf, midiToFreq, noteName } from './_dsp';
import { deviceSelect, hasGetUserMedia, mediaError, stopStream, unsupportedNotice } from './_rec';
import { ensureStyle, themeColor, onThemeChange } from './_style';

const TUNINGS: Record<string, { label: string; notes: number[] }> = {
  chromatic: { label: 'Chromatic (any note)', notes: [] },
  guitar: { label: 'Guitar — standard (E A D G B E)', notes: [40, 45, 50, 55, 59, 64] },
  dropd: { label: 'Guitar — drop D', notes: [38, 45, 50, 55, 59, 64] },
  openg: { label: 'Guitar — open G', notes: [38, 43, 50, 55, 59, 62] },
  dadgad: { label: 'Guitar — DADGAD', notes: [38, 45, 50, 55, 57, 62] },
  halfdown: { label: 'Guitar — half step down', notes: [39, 44, 49, 54, 58, 63] },
  bass: { label: 'Bass — 4 string (E A D G)', notes: [28, 33, 38, 43] },
  bass5: { label: 'Bass — 5 string (B E A D G)', notes: [23, 28, 33, 38, 43] },
  ukulele: { label: 'Ukulele (G C E A)', notes: [67, 60, 64, 69] },
  violin: { label: 'Violin (G D A E)', notes: [55, 62, 69, 76] },
  viola: { label: 'Viola (C G D A)', notes: [48, 55, 62, 69] },
  cello: { label: 'Cello (C G D A)', notes: [36, 43, 50, 57] },
  mandolin: { label: 'Mandolin (G D A E)', notes: [55, 62, 69, 76] },
  banjo: { label: 'Banjo — open G (g D G B D)', notes: [67, 50, 55, 59, 62] },
};

const mount: ToolMount = (root, ctx) => {
  ensureStyle();
  if (!hasGetUserMedia()) return void root.append(stack(unsupportedNotice('microphone access (getUserMedia)')));
  releaseAudioOn(ctx.signal);
  const store = persisted('media-tuner', { tuning: 'guitar', a4: 440 });
  const st = store.get();
  let stream: MediaStream | null = null;
  let src: MediaStreamAudioSourceNode | null = null;
  let an: AnalyserNode | null = null;
  let timer: ReturnType<typeof setInterval> | undefined;
  let cents = 0;
  let shownCents = 0;
  let haveNote = false;
  let lastSeen = 0;
  const recent: number[] = [];
  let raf = 0;

  const tuning = select(Object.entries(TUNINGS).map(([value, t]) => ({ value, label: t.label })), { value: st.tuning, onChange: () => { save(); renderStrings(); } });
  const a4 = numberInput({ value: st.a4, min: 400, max: 480, step: 0.5, attrs: { 'aria-label': 'A4 reference in Hz' } });
  a4.addEventListener('change', () => {
    const v = Number(a4.value);
    if (!(v >= 400 && v <= 480)) a4.value = '440';
    save();
    renderStrings();
  });
  const save = () => store.set({ tuning: tuning.value, a4: Number(a4.value) || 440 });
  const ref = () => Number(a4.value) || 440;
  const dev = deviceSelect('audioinput', () => stream && void start());

  const noteEl = h('div', { class: 'mx-big', style: 'font-size:5rem' }, '–');
  const octEl = h('span', { style: 'font-size:1.6rem;font-weight:700;color:var(--text-3)' });
  const freqEl = h('div', { class: 'mx-sub', style: 'font-family:var(--mono)' }, 'Play a single string');
  const stateEl = h('div', { style: 'font-weight:700;min-height:1.4em' });
  const gauge = h('canvas', { class: 'mx-gauge', style: 'height:150px;width:100%' });
  const strings = h('div', { class: 'mx-pills', style: 'justify-content:center' });
  const err = h('div');

  function renderStrings() {
    const t = TUNINGS[tuning.value];
    setChildren(
      strings,
      t.notes.length
        ? t.notes.map((m, i) =>
            h('button', { type: 'button', dataset: { midi: String(m) }, title: 'Play reference tone', onClick: () => refTone(m) }, `${t.notes.length - i}: ${noteName(m)}`),
          )
        : [h('span', { class: 'tk-hint' }, 'Chromatic mode shows the nearest note for anything you play.')],
    );
  }
  function refTone(m: number) {
    const ac = audioCtx();
    const f = midiToFreq(m, ref());
    const g = ac.createGain();
    g.gain.setValueAtTime(0, ac.currentTime);
    g.gain.linearRampToValueAtTime(0.3, ac.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 2.5);
    g.connect(ac.destination);
    [1, 2, 3].forEach((k, i) => {
      const o = ac.createOscillator();
      o.frequency.value = f * k;
      const og = ac.createGain();
      og.gain.value = [1, 0.4, 0.2][i];
      o.connect(og).connect(g);
      o.start();
      o.stop(ac.currentTime + 2.6);
    });
  }

  function drawGauge() {
    const r = gauge.getBoundingClientRect();
    if (r.width < 10) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    gauge.width = Math.round(r.width * dpr);
    gauge.height = Math.round(r.height * dpr);
    const g = gauge.getContext('2d')!;
    const W = gauge.width,
      H = gauge.height;
    const cx = W / 2;
    const cy = H * 0.95;
    const R = Math.min(W / 2 - 10 * dpr, H * 0.85);
    const ang = (c: number) => -Math.PI / 2 + (c / 50) * (Math.PI / 2.6);
    g.lineCap = 'round';
    // arc
    g.lineWidth = 10 * dpr;
    g.strokeStyle = themeColor('--surface-3', '#eee');
    g.beginPath();
    g.arc(cx, cy, R, ang(-50), ang(50));
    g.stroke();
    g.strokeStyle = themeColor('--success', '#15803d');
    g.beginPath();
    g.arc(cx, cy, R, ang(-5), ang(5));
    g.stroke();
    // ticks
    g.strokeStyle = themeColor('--text-3', '#888');
    g.fillStyle = themeColor('--text-3', '#888');
    g.lineWidth = 2 * dpr;
    g.font = `${11 * dpr}px ui-monospace, monospace`;
    g.textAlign = 'center';
    for (let c = -50; c <= 50; c += 10) {
      const a = ang(c);
      const l = c % 50 === 0 ? 18 : 10;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * (R - 14 * dpr), cy + Math.sin(a) * (R - 14 * dpr));
      g.lineTo(cx + Math.cos(a) * (R - (14 + l) * dpr), cy + Math.sin(a) * (R - (14 + l) * dpr));
      g.stroke();
      if (c % 25 === 0) g.fillText(`${c > 0 ? '+' : ''}${c}`, cx + Math.cos(a) * (R - 44 * dpr), cy + Math.sin(a) * (R - 44 * dpr));
    }
    // needle
    if (haveNote) {
      const a = ang(Math.max(-50, Math.min(50, shownCents)));
      const ok = Math.abs(shownCents) <= 5;
      g.strokeStyle = ok ? themeColor('--success', '#15803d') : themeColor('--accent', '#6d5efc');
      g.lineWidth = 4 * dpr;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a) * (R - 8 * dpr), cy + Math.sin(a) * (R - 8 * dpr));
      g.stroke();
    }
    g.fillStyle = themeColor('--text', '#111');
    g.beginPath();
    g.arc(cx, cy, 6 * dpr, 0, Math.PI * 2);
    g.fill();
  }
  new ResizeObserver(() => drawGauge()).observe(gauge);
  onThemeChange(drawGauge, ctx.signal);
  function animate() {
    shownCents += (cents - shownCents) * 0.25;
    drawGauge();
    raf = requestAnimationFrame(animate);
  }

  function analyze() {
    if (!an) return;
    const sr = an.context.sampleRate;
    const full = new Float32Array(an.fftSize);
    an.getFloatTimeDomainData(full);
    // decimate by 2 for speed (pitch range is low)
    const dec = sr > 30000 ? 2 : 1;
    const buf = new Float32Array(Math.floor(full.length / dec));
    for (let i = 0; i < buf.length; i++) buf[i] = dec === 2 ? (full[2 * i] + full[2 * i + 1]) / 2 : full[i];
    const p = detectPitch(buf, sr / dec, 27, 1500);
    const now = performance.now();
    if (p && p.clarity > 0.85) {
      recent.push(p.freq);
      if (recent.length > 5) recent.shift();
      const sorted = [...recent].sort((a, b) => a - b);
      const f = sorted[Math.floor(sorted.length / 2)];
      const t = TUNINGS[tuning.value];
      let target: number;
      let name: string;
      let octave: number;
      if (t.notes.length) {
        const midi = 69 + 12 * Math.log2(f / ref());
        const m = t.notes.reduce((best, n) => (Math.abs(n - midi) < Math.abs(best - midi) ? n : best), t.notes[0]);
        target = midiToFreq(m, ref());
        name = noteName(m).replace(/-?\d+$/, '');
        octave = Math.floor(m / 12) - 1;
        strings.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.midi) === m)));
      } else {
        const n = noteOf(f, ref());
        target = n.target;
        name = n.name;
        octave = n.octave;
      }
      cents = 1200 * Math.log2(f / target);
      haveNote = true;
      lastSeen = now;
      noteEl.textContent = name;
      octEl.textContent = String(octave);
      freqEl.textContent = `${f.toFixed(1)} Hz · target ${target.toFixed(1)} Hz · ${cents >= 0 ? '+' : ''}${cents.toFixed(0)} cents`;
      const ok = Math.abs(cents) <= 5;
      stateEl.textContent = ok ? 'In tune ✓' : cents < 0 ? 'Too low — tighten (tune up)' : 'Too high — loosen (tune down)';
      stateEl.style.color = ok ? 'var(--success)' : 'var(--warning)';
      noteEl.style.color = ok ? 'var(--success)' : '';
    } else if (now - lastSeen > 1500) {
      haveNote = false;
      cents = 0;
      noteEl.textContent = '–';
      octEl.textContent = '';
      noteEl.style.color = '';
      stateEl.textContent = '';
      freqEl.textContent = stream ? 'Listening… play one string at a time' : 'Play a single string';
      recent.length = 0;
    }
  }
  async function start() {
    setChildren(err);
    stop();
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: dev.value() ? { exact: dev.value() } : undefined, echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch (e) {
      setChildren(err, notice(mediaError(e, 'microphone'), 'error'));
      return;
    }
    void dev.refresh();
    const ac = audioCtx();
    src = ac.createMediaStreamSource(stream);
    an = ac.createAnalyser();
    an.fftSize = 4096;
    src.connect(an);
    timer = setInterval(analyze, 60);
    cancelAnimationFrame(raf);
    animate();
    sync();
  }
  function stop() {
    clearInterval(timer);
    cancelAnimationFrame(raf);
    src?.disconnect();
    src = null;
    an = null;
    stopStream(stream);
    stream = null;
    haveNote = false;
    drawGauge();
    sync();
  }
  ctx.signal.addEventListener('abort', stop);
  const startBtn = button('Start tuner', { variant: 'primary', size: 'lg', icon: 'mic', onClick: () => (stream ? stop() : void start()) });
  const sync = () => setChildren(startBtn, icon(stream ? 'square' : 'mic'), h('span', null, stream ? 'Stop tuner' : 'Start tuner'));
  root.append(
    stack(
      h(
        'div',
        { class: 'tk-side', style: 'grid-template-columns:minmax(0,1fr) minmax(260px,340px)' },
        panel(null, h('div', { class: 'mx-center' }, h('div', { style: 'display:flex;align-items:baseline;gap:4px' }, noteEl, octEl), gauge, stateEl, freqEl, strings, startBtn), err),
        panel(
          'Instrument',
          h(
            'div',
            { class: 'tk-col' },
            h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Tuning'), tuning),
            h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Reference A4 (Hz)'), a4),
            h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Microphone'), dev.el),
            h('div', { class: 'tk-hint' }, 'Click a string name to hear its reference tone. For best results, play near the microphone in a quiet room.'),
          ),
        ),
      ),
    ),
  );
  renderStrings();
  sync();
  drawGauge();
};
export default mount;
