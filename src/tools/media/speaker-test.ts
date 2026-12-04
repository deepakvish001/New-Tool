/**
 * Speaker Test: left / center / right, stereo pan sweep, phase test, bass and full-range sweeps.
 */
import type { ToolMount } from '../types';
import { h, stack, panel, notice, segmented, icon, setChildren } from '../../lib/ui';
import { audioCtx, BufferPlayer, hasWebAudio, makeBuffer, releaseAudioOn } from './_audio';
import { noiseSamples, sweepSamples, fadeEdges } from './_synth';
import { unsupportedAudioNotice } from './_audio-ui';
import { ensureStyle } from './_style';

type Sig = 'chime' | 'noise' | 'tone';

function signal(kind: Sig, sr: number): Float32Array {
  if (kind === 'noise') {
    // three short pink-noise bursts
    const d = new Float32Array(Math.round(sr * 1.6));
    for (let b = 0; b < 3; b++) {
      const burst = noiseSamples('pink', Math.round(sr * 0.35));
      fadeEdges(burst, sr, 20);
      d.set(burst.map((v) => v * 1.6), Math.round(b * 0.5 * sr));
    }
    return d;
  }
  if (kind === 'tone') {
    const n = Math.round(sr * 1.5);
    const d = new Float32Array(n);
    for (let i = 0; i < n; i++) d[i] = Math.sin((2 * Math.PI * 440 * i) / sr) * 0.5;
    fadeEdges(d, sr, 20);
    return d;
  }
  // chime: C-E-G arpeggio with decaying partials
  const n = Math.round(sr * 1.8);
  const d = new Float32Array(n);
  [523.25, 659.25, 783.99].forEach((f, k) => {
    const s0 = Math.round(k * 0.22 * sr);
    for (let i = 0; s0 + i < n; i++) {
      const t = i / sr;
      const env = Math.exp(-t * 3) * Math.min(1, t * 200);
      d[s0 + i] += (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t)) * env * 0.3;
    }
  });
  fadeEdges(d, sr, 30);
  return d;
}

const mount: ToolMount = (root, ctx) => {
  ensureStyle();
  if (!hasWebAudio()) return void root.append(stack(unsupportedAudioNotice()));
  releaseAudioOn(ctx.signal);
  const player = new BufferPlayer(ctx.signal);
  let sig: Sig = 'chime';
  let active = '';
  let vol = 0.6;
  const status = h('div', { class: 'mx-sub', style: 'text-align:center;min-height:1.4em' }, 'Click a speaker to play a test sound.');
  player.onState = (p) => {
    if (!p) {
      active = '';
      ball.style.opacity = '0';
      sync();
    }
  };
  function play(id: string, b: AudioBuffer, label: string, onTime?: (t: number) => void) {
    if (active === id && player.playing) return player.stop();
    audioCtx();
    player.setVolume(vol);
    player.setBuffer(b);
    active = id;
    player.onTime = onTime;
    player.play(0);
    status.textContent = label;
    sync();
  }
  const sr = () => audioCtx().sampleRate;
  const channelBuf = (side: 'left' | 'right' | 'center') => {
    const d = signal(sig, sr());
    const z = new Float32Array(d.length);
    return makeBuffer(side === 'left' ? [d, z] : side === 'right' ? [z, d] : [d, d.slice()], sr());
  };
  const speakers = (['left', 'center', 'right'] as const).map((side) =>
    h(
      'button',
      {
        type: 'button',
        class: 'mx-spk',
        dataset: { id: side },
        style: 'font:inherit',
        onClick: () => play(side, channelBuf(side), side === 'center' ? 'Playing in both speakers — it should sound centered.' : `Playing in the ${side} speaker only.`),
      },
      icon('volume-2'),
      side === 'center' ? 'Both (center)' : side === 'left' ? 'Left' : 'Right',
    ),
  );
  // pan sweep with moving ball
  const ball = h('div', { style: 'position:absolute;top:50%;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:var(--accent);opacity:0;transition:opacity .2s;left:50%' });
  const track = h('div', { style: 'position:relative;height:28px;border-radius:99px;background:var(--surface-2);border:1px solid var(--border)' }, h('span', { class: 'mx-sub', style: 'position:absolute;left:10px;top:4px' }, 'L'), h('span', { class: 'mx-sub', style: 'position:absolute;right:10px;top:4px' }, 'R'), ball);
  const panBuf = () => {
    const rate = sr();
    const n = Math.round(rate * 6);
    const base = noiseSamples('pink', n);
    const L = new Float32Array(n);
    const R = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const p = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n); // 0 -> 1 -> 0 : L -> R -> L
      const a = (p * Math.PI) / 2;
      L[i] = base[i] * Math.cos(a) * 1.4;
      R[i] = base[i] * Math.sin(a) * 1.4;
    }
    fadeEdges(L, rate, 50);
    fadeEdges(R, rate, 50);
    return makeBuffer([L, R], rate);
  };
  const tests = [
    {
      id: 'pan',
      label: 'Stereo sweep (left → right → left)',
      run: () =>
        play('pan', panBuf(), 'The sound should move smoothly from left to right and back.', (t) => {
          const p = 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / 6);
          ball.style.opacity = '1';
          ball.style.left = `${8 + p * 84}%`;
        }),
    },
    {
      id: 'inphase',
      label: 'Phase: in phase',
      run: () => {
        const d = noiseSamples('pink', Math.round(sr() * 3));
        fadeEdges(d, sr(), 50);
        play('inphase', makeBuffer([d.map((v) => v * 1.5), d.map((v) => v * 1.5)], sr()), 'In phase: should sound solid and centered, with full bass.');
      },
    },
    {
      id: 'outphase',
      label: 'Phase: out of phase',
      run: () => {
        const d = noiseSamples('pink', Math.round(sr() * 3));
        fadeEdges(d, sr(), 50);
        play('outphase', makeBuffer([d.map((v) => v * 1.5), d.map((v) => -v * 1.5)], sr()), 'Out of phase: should sound vague, wide and thin. If this one sounds fuller, one speaker is wired backwards.');
      },
    },
    {
      id: 'bass',
      label: 'Bass sweep 20 → 200 Hz',
      run: () => {
        const d = sweepSamples('sine', 20, 200, 10, 'log', sr(), 0.6);
        play('bass', makeBuffer([d, d.slice()], sr()), 'Listen for rattles or buzzing. Many small speakers cannot play below about 80 Hz.');
      },
    },
    {
      id: 'full',
      label: 'Full range 20 Hz → 20 kHz',
      run: () => {
        const d = sweepSamples('sine', 20, Math.min(20000, sr() / 2 - 100), 15, 'log', sr(), 0.4);
        play('full', makeBuffer([d, d.slice()], sr()), 'Sweeping the whole audible range. Note where the sound fades for you.');
      },
    },
  ];
  const testBtns = tests.map((t) => h('button', { type: 'button', dataset: { id: t.id }, onClick: () => t.run() }, t.label));
  function sync() {
    speakers.forEach((s) => s.classList.toggle('on', s.dataset.id === active));
    testBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === active)));
    if (!active) status.textContent = 'Click a speaker or a test to play it. Click again to stop.';
  }
  const sigSeg = segmented(
    [
      { value: 'chime', label: 'Chime' },
      { value: 'noise', label: 'Noise bursts' },
      { value: 'tone', label: '440 Hz tone' },
    ],
    { value: sig, onChange: (v) => (sig = v as Sig) },
  );
  const volIn = h('input', { type: 'range', class: 'tk-range', min: 0, max: 100, value: 60 });
  const volVal = h('span', { class: 'tk-val' }, '60%');
  volIn.addEventListener('input', () => {
    vol = (Number(volIn.value) / 100) ** 1.5;
    volVal.textContent = `${volIn.value}%`;
    player.setVolume(vol);
  });
  vol = 0.6 ** 1.5;
  root.append(
    stack(
      notice('Set your system volume to a comfortable level first. Use headphones to check that left and right are not swapped.', 'info'),
      panel('Left / right', h('div', { class: 'mx-speakers' }, speakers), h('div', { style: 'margin-top:12px' }, status)),
      h(
        'div',
        { class: 'tk-grid-2' },
        panel('More tests', h('div', { class: 'mx-pills' }, testBtns), h('div', { style: 'margin-top:14px' }, track)),
        panel('Settings', h('div', { class: 'tk-col' }, h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Test sound'), sigSeg), h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Volume', volVal), volIn))),
      ),
    ),
  );
  sync();
  void setChildren;
};
export default mount;
