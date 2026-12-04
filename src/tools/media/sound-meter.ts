/**
 * Sound Level Meter: approximate dB(A)/dB(Z) from the microphone with fast/slow response,
 * min/avg/max, history graph and user calibration. Uncalibrated by nature; stated clearly.
 */
import type { ToolMount } from '../types';
import { h, stack, panel, button, notice, segmented, numberInput, setChildren, icon, statGrid, persisted } from '../../lib/ui';
import { audioCtx, releaseAudioOn } from './_audio';
import { deviceSelect, hasGetUserMedia, mediaError, stopStream, unsupportedNotice } from './_rec';
import { ensureStyle, themeColor } from './_style';

/** A-weighting gain (linear power) at frequency f. */
function aWeight(f: number): number {
  if (f <= 0) return 0;
  const f2 = f * f;
  const ra = (12194 ** 2 * f2 * f2) / ((f2 + 20.6 ** 2) * Math.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2));
  const db = 20 * Math.log10(ra) + 2.0;
  return Math.pow(10, db / 10);
}
const LEVELS: [number, string][] = [
  [30, 'Very quiet — like a whisper'],
  [45, 'Quiet — library, bedroom at night'],
  [60, 'Moderate — quiet office, rainfall'],
  [70, 'Conversation, TV at home'],
  [80, 'Loud — busy street, vacuum cleaner'],
  [90, 'Very loud — heavy traffic, blender'],
  [100, 'Harmful with long exposure — power tools'],
  [1000, 'Dangerous — concert, siren up close'],
];

const mount: ToolMount = (root, ctx) => {
  ensureStyle();
  if (!hasGetUserMedia()) return void root.append(stack(unsupportedNotice('microphone access (getUserMedia)')));
  releaseAudioOn(ctx.signal);
  const store = persisted('media-soundmeter', { offset: 95, weighting: 'A', speed: 'fast' });
  const st = store.get();
  let stream: MediaStream | null = null;
  let src: MediaStreamAudioSourceNode | null = null;
  let an: AnalyserNode | null = null;
  let timer: ReturnType<typeof setInterval> | undefined;
  let ms = 0;
  let last = 0;
  let min = Infinity;
  let max = -Infinity;
  let energy = 0;
  let count = 0;
  const hist: number[] = [];
  const dev = deviceSelect('audioinput', () => stream && void start());
  const weighting = segmented(
    [
      { value: 'A', label: 'dB(A)' },
      { value: 'Z', label: 'dB(Z) flat' },
    ],
    { value: st.weighting, onChange: () => { save(); reset(); } },
  );
  const speed = segmented(
    [
      { value: 'fast', label: 'Fast (125 ms)' },
      { value: 'slow', label: 'Slow (1 s)' },
    ],
    { value: st.speed, onChange: () => save() },
  );
  const offset = numberInput({ value: st.offset, min: 40, max: 160, step: 0.5 });
  offset.addEventListener('change', () => {
    if (!Number.isFinite(Number(offset.value))) offset.value = String(st.offset);
    save();
    reset();
  });
  const save = () => store.set({ offset: Number(offset.value) || 95, weighting: weighting.value, speed: speed.value });
  const big = h('div', { class: 'mx-big', style: 'font-size:4.5rem' }, '—');
  const unit = h('div', { style: 'font-weight:700;color:var(--text-3)' }, 'dB');
  const desc = h('div', { class: 'mx-sub' }, 'Click Start and allow microphone access.');
  const stats = statGrid([]);
  const graph = h('canvas', { style: 'width:100%;height:160px;display:block;border-radius:10px;background:var(--surface-2);border:1px solid var(--border)' });
  const err = h('div');

  function reset() {
    min = Infinity;
    max = -Infinity;
    energy = 0;
    count = 0;
    hist.length = 0;
  }
  function measure() {
    if (!an) return;
    const N = an.fftSize;
    const td = new Float32Array(N);
    an.getFloatTimeDomainData(td);
    let sq = 0;
    for (let i = 0; i < N; i++) sq += td[i] * td[i];
    let meanSq = sq / N;
    if (weighting.value === 'A') {
      const fd = new Float32Array(an.frequencyBinCount);
      an.getFloatFrequencyData(fd);
      const sr = an.context.sampleRate;
      let w = 0,
        z = 0;
      for (let k = 1; k < fd.length; k++) {
        const p = Math.pow(10, fd[k] / 10);
        z += p;
        w += p * aWeight((k * sr) / N);
      }
      if (z > 0) meanSq *= w / z;
    }
    const now = performance.now();
    const dt = last ? (now - last) / 1000 : 0.05;
    last = now;
    const tau = speed.value === 'slow' ? 1 : 0.125;
    ms += (meanSq - ms) * (1 - Math.exp(-dt / tau));
    const level = (ms > 0 ? 10 * Math.log10(ms) : -120) + (Number(offset.value) || 95);
    const shown = Math.max(0, level);
    big.textContent = shown.toFixed(1);
    unit.textContent = weighting.value === 'A' ? 'dB(A)' : 'dB';
    desc.textContent = LEVELS.find(([l]) => shown < l)?.[1] ?? '';
    big.style.color = shown >= 85 ? 'var(--danger)' : shown >= 70 ? 'var(--warning)' : '';
    if (count > 3) {
      min = Math.min(min, shown);
      max = Math.max(max, shown);
    }
    energy += Math.pow(10, shown / 10);
    count++;
    hist.push(shown);
    if (hist.length > 600) hist.shift();
    stats.update([
      { label: 'Minimum', value: Number.isFinite(min) ? min.toFixed(1) : '—' },
      { label: 'Average (Leq)', value: count ? (10 * Math.log10(energy / count)).toFixed(1) : '—' },
      { label: 'Maximum', value: Number.isFinite(max) ? max.toFixed(1) : '—' },
      { label: 'Measuring for', value: `${Math.floor((count * 0.1) / 60)}:${String(Math.floor((count * 0.1) % 60)).padStart(2, '0')}` },
    ]);
    draw();
  }
  function draw() {
    const r = graph.getBoundingClientRect();
    if (r.width < 10) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    graph.width = Math.round(r.width * dpr);
    graph.height = Math.round(r.height * dpr);
    const g = graph.getContext('2d')!;
    const W = graph.width,
      H = graph.height;
    const y = (db: number) => H - (Math.max(20, Math.min(120, db)) - 20) / 100 * H;
    g.strokeStyle = themeColor('--border', '#ddd');
    g.fillStyle = themeColor('--text-3', '#888');
    g.font = `${10 * dpr}px ui-monospace, monospace`;
    g.lineWidth = dpr;
    for (const db of [30, 50, 70, 90, 110]) {
      g.beginPath();
      g.moveTo(0, y(db));
      g.lineTo(W, y(db));
      g.stroke();
      g.fillText(String(db), 4 * dpr, y(db) - 3 * dpr);
    }
    g.strokeStyle = themeColor('--accent', '#6d5efc');
    g.lineWidth = 2 * dpr;
    g.beginPath();
    const off = 600 - hist.length;
    hist.forEach((v, i) => {
      const x = ((off + i) / 600) * W;
      if (i === 0) g.moveTo(x, y(v));
      else g.lineTo(x, y(v));
    });
    g.stroke();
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
    an.smoothingTimeConstant = 0;
    src.connect(an);
    reset();
    ms = 0;
    last = 0;
    timer = setInterval(measure, 100);
    sync();
  }
  function stop() {
    clearInterval(timer);
    src?.disconnect();
    src = null;
    an = null;
    stopStream(stream);
    stream = null;
    sync();
  }
  ctx.signal.addEventListener('abort', stop);
  const startBtn = button('Start', { variant: 'primary', size: 'lg', icon: 'mic', onClick: () => (stream ? stop() : void start()) });
  const sync = () => setChildren(startBtn, icon(stream ? 'square' : 'mic'), h('span', null, stream ? 'Stop' : 'Start measuring'));
  root.append(
    stack(
      notice('Phone and computer microphones are not calibrated, and their automatic processing varies, so readings are estimates (often ±5–10 dB). Use the calibration offset if you can compare with a real sound level meter.', 'warn'),
      h(
        'div',
        { class: 'tk-side', style: 'grid-template-columns:minmax(0,1fr) minmax(260px,340px)' },
        panel(null, h('div', { class: 'mx-center' }, big, unit, desc, startBtn), h('div', { style: 'margin-top:16px' }, stats), h('div', { class: 'tk-label', style: 'margin:14px 0 6px' }, 'Last 60 seconds'), graph, err, h('div', { class: 'tk-row', style: 'margin-top:10px' }, button('Reset min / avg / max', { size: 'sm', variant: 'ghost', icon: 'rotate-ccw', onClick: reset }))),
        panel(
          'Settings',
          h(
            'div',
            { class: 'tk-col' },
            h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Microphone'), dev.el),
            h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Frequency weighting'), weighting),
            h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Response'), speed),
            h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Calibration offset (dB)'), offset, h('span', { class: 'tk-hint' }, 'Added to the digital level (dBFS). Raise it if readings are lower than a real meter.')),
          ),
        ),
      ),
    ),
  );
  sync();
};
export default mount;
