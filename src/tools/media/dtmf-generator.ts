/**
 * DTMF Tone Generator: playable keypad and number-sequence to WAV.
 */
import type { ToolMount } from '../types';
import { h, stack, panel, row, button, input, table, setChildren, icon, persisted } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import { audioCtx, BufferPlayer, hasWebAudio, releaseAudioOn } from './_audio';
import { DTMF, dtmfSequence, toBuffer } from './_synth';
import { exportPanel, unsupportedAudioNotice } from './_audio-ui';
import { ensureStyle } from './_style';

const KEYS = ['1', '2', '3', 'A', '4', '5', '6', 'B', '7', '8', '9', 'C', '*', '0', '#', 'D'];
const LETTERS: Record<string, string> = { '2': 'ABC', '3': 'DEF', '4': 'GHI', '5': 'JKL', '6': 'MNO', '7': 'PQRS', '8': 'TUV', '9': 'WXYZ', '0': '+' };

const mount: ToolMount = (root, ctx) => {
  ensureStyle();
  if (!hasWebAudio()) return void root.append(stack(unsupportedAudioNotice()));
  releaseAudioOn(ctx.signal);
  const store = persisted<Record<string, any>>('media-dtmf', {});
  const opts = renderOptions(
    [
      { key: 'tone', label: 'Tone length', type: 'range', min: 40, max: 1000, step: 10, default: 150, unit: ' ms' },
      { key: 'gap', label: 'Gap between tones', type: 'range', min: 20, max: 1000, step: 10, default: 100, unit: ' ms' },
      { key: 'pause', label: 'Pause for ","', type: 'range', min: 100, max: 3000, step: 50, default: 1000, unit: ' ms' },
      { key: 'volume', label: 'Volume', type: 'range', min: 1, max: 100, default: 50, unit: '%' },
    ],
    (v) => store.set({ ...v, seq: seqIn.value }),
    { stack: true, initial: store.get() },
  );
  const seqIn = input({ value: store.get().seq ?? '+1 (555) 012-3456', mono: true, placeholder: 'Digits 0-9, * # A-D, comma = pause', attrs: { 'aria-label': 'Sequence' } });
  seqIn.addEventListener('input', () => store.set({ ...opts.values, seq: seqIn.value }));
  const clean = () => seqIn.value.toUpperCase().replace(/[^0-9*#ABCD,]/g, '');
  const vol = () => (opts.values.volume / 100) ** 2;
  const keyEls: Record<string, HTMLButtonElement> = {};

  // live keypad tones
  let live: { osc: OscillatorNode[]; g: GainNode } | null = null;
  function down(k: string) {
    up();
    const ac = audioCtx();
    const g = ac.createGain();
    g.gain.setValueAtTime(0, ac.currentTime);
    g.gain.linearRampToValueAtTime(vol() * 0.5, ac.currentTime + 0.005);
    g.connect(ac.destination);
    const osc = DTMF[k].map((f) => {
      const o = ac.createOscillator();
      o.frequency.value = f;
      o.connect(g);
      o.start();
      return o;
    });
    live = { osc, g };
    keyEls[k]?.classList.add('on');
    freqEl.textContent = `${k}: ${DTMF[k][0]} Hz + ${DTMF[k][1]} Hz`;
  }
  function up() {
    if (!live) return;
    const ac = audioCtx();
    live.g.gain.setTargetAtTime(0, ac.currentTime, 0.005);
    live.osc.forEach((o) => o.stop(ac.currentTime + 0.05));
    live = null;
    Object.values(keyEls).forEach((b) => b.classList.remove('on'));
  }
  const pad = h(
    'div',
    { class: 'mx-keypad' },
    KEYS.map((k) => {
      const b = h('button', { type: 'button', 'aria-label': `Key ${k}` }, k, h('small', null, LETTERS[k] ?? ' ')) as HTMLButtonElement;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        b.setPointerCapture(e.pointerId);
        down(k);
        seqIn.value += k;
      });
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      keyEls[k] = b;
      return b;
    }),
  );
  const freqEl = h('div', { class: 'mx-sub', style: 'margin-top:10px' }, 'Press and hold a key. You can also type on your keyboard.');
  const pressed = new Set<string>();
  const kd = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
    const k = e.key.toUpperCase();
    if (!DTMF[k] || pressed.has(k) || e.repeat) return;
    pressed.add(k);
    down(k);
  };
  const ku = (e: KeyboardEvent) => {
    const k = e.key.toUpperCase();
    if (pressed.delete(k)) up();
  };
  document.addEventListener('keydown', kd);
  document.addEventListener('keyup', ku);
  ctx.signal.addEventListener('abort', () => {
    document.removeEventListener('keydown', kd);
    document.removeEventListener('keyup', ku);
    up();
  });

  // sequence playback
  const player = new BufferPlayer(ctx.signal);
  let parts: { ch: string; start: number; len: number }[] = [];
  const build = () => {
    const sr = 44100;
    const r = dtmfSequence(clean(), opts.values.tone, opts.values.gap, opts.values.pause, sr, vol());
    parts = r.parts;
    return r.parts.length ? toBuffer(r.samples, sr) : null;
  };
  const playBtn = button('Play sequence', { variant: 'primary', icon: 'play', onClick: () => {
    if (player.playing) return player.stop();
    const b = build();
    if (!b) return;
    player.setBuffer(b);
    player.play(0);
  } });
  player.onState = (p) => {
    setChildren(playBtn, icon(p ? 'square' : 'play'), h('span', null, p ? 'Stop' : 'Play sequence'));
    if (!p) Object.values(keyEls).forEach((b) => b.classList.remove('on'));
  };
  player.onTime = (t) => {
    const cur = parts.find((p) => t >= p.start && t < p.start + p.len);
    Object.entries(keyEls).forEach(([k, b]) => b.classList.toggle('on', cur?.ch === k));
  };
  const exp = exportPanel({ title: 'Save sequence', getBuffer: build, getName: () => `dtmf-${clean().replace(/[*#,]/g, (c) => (c === '*' ? 'star' : c === '#' ? 'hash' : '_')) || 'tones'}`, key: 'dtmf', formats: ['wav', 'mp3'] });
  const freqTable = table(
    ['', '1209 Hz', '1336 Hz', '1477 Hz', '1633 Hz'],
    [697, 770, 852, 941].map((lo, i) => [`${lo} Hz`, ...KEYS.slice(i * 4, i * 4 + 4)]),
  );
  root.append(
    stack(
      h(
        'div',
        { class: 'tk-side' },
        panel('Keypad', pad, freqEl),
        h(
          'div',
          { class: 'tk-col' },
          panel({ title: 'Sequence', actions: [button('Clear', { size: 'sm', variant: 'ghost', icon: 'x', onClick: () => (seqIn.value = '') })] }, seqIn, h('div', { class: 'tk-hint', style: 'margin:6px 0 12px' }, 'Other characters are ignored. Use a comma for a pause.'), opts.el, h('div', { style: 'margin-top:12px' }, row(playBtn))),
          exp.el,
          panel('DTMF frequencies', freqTable),
        ),
      ),
    ),
  );
};
export default mount;
