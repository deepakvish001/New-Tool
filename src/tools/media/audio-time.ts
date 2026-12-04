/**
 * Speed (pitch follows), tempo (pitch kept, WSOLA) and pitch (length kept) tools.
 */
import type { ToolMount } from '../types';
import { audioEffectTool } from './_audio-ui';
import { channelsOf, fmtTime, makeBuffer } from './_audio';
import { wsola, resampleRatio } from './_stretch';

const speed = audioEffectTool({
  persistKey: 'speed',
  suffix: (o) => `-${o.speed}x`,
  options: [
    { key: 'speed', label: 'Speed', type: 'range', min: 0.25, max: 4, step: 0.05, default: 1.25, format: (v) => `${v.toFixed(2)}×` },
  ],
  presets: [
    { label: '0.5× (slowed)', values: { speed: 0.5 } },
    { label: '0.8×', values: { speed: 0.8 } },
    { label: '1.25× (nightcore-ish)', values: { speed: 1.25 } },
    { label: '1.5×', values: { speed: 1.5 } },
    { label: '2×', values: { speed: 2 } },
  ],
  process: (input, o) => {
    const ch = channelsOf(input).map((c) => resampleRatio(c, o.speed, input.sampleRate));
    return makeBuffer(ch, input.sampleRate);
  },
  stats: (i, out, o) => [
    { label: 'Length', value: `${fmtTime(i.duration)} → ${fmtTime(out.duration)}` },
    { label: 'Pitch change', value: `${(12 * Math.log2(o.speed)).toFixed(1)} semitones` },
  ],
});

const tempo = audioEffectTool({
  persistKey: 'tempo',
  live: false,
  applyLabel: 'Apply tempo',
  suffix: (o) => `-tempo-${Math.round(rateOf(o) * 100)}`,
  options: [
    { key: 'by', label: 'Set tempo by', type: 'segmented', default: 'pct', options: [{ value: 'pct', label: 'Percent' }, { value: 'bpm', label: 'BPM' }] },
    { key: 'pct', label: 'Tempo', type: 'range', min: 25, max: 300, step: 1, default: 80, unit: '%', showIf: (v) => v.by === 'pct', hint: '100% = original. Lower is slower.' },
    { key: 'from', label: 'Original BPM', type: 'number', default: 120, min: 20, max: 400, showIf: (v) => v.by === 'bpm', width: 'sm' },
    { key: 'to', label: 'Target BPM', type: 'number', default: 100, min: 20, max: 400, showIf: (v) => v.by === 'bpm', width: 'sm' },
  ],
  presets: [
    { label: '50% (practice)', values: { by: 'pct', pct: 50 } },
    { label: '75%', values: { by: 'pct', pct: 75 } },
    { label: '90%', values: { by: 'pct', pct: 90 } },
    { label: '110%', values: { by: 'pct', pct: 110 } },
    { label: '150%', values: { by: 'pct', pct: 150 } },
  ],
  process: async (input, o, api) => {
    const rate = rateOf(o);
    if (!Number.isFinite(rate) || rate <= 0.1 || rate > 4) throw new Error('Enter a tempo between 25% and 300% (or valid BPM values).');
    const ch = await wsola(channelsOf(input), input.sampleRate, rate, { onProgress: (f) => api.progress(f, 'Stretching…'), signal: api.signal });
    return makeBuffer(ch, input.sampleRate);
  },
  stats: (i, out, o) => [
    { label: 'Tempo', value: `${Math.round(rateOf(o) * 100)}%` },
    { label: 'Length', value: `${fmtTime(i.duration)} → ${fmtTime(out.duration)}` },
  ],
});
function rateOf(o: Record<string, any>): number {
  return o.by === 'bpm' ? Number(o.to) / Number(o.from) : o.pct / 100;
}

const pitch = audioEffectTool({
  persistKey: 'pitch',
  live: false,
  applyLabel: 'Shift pitch',
  suffix: (o) => `-pitch${o.semis >= 0 ? '+' : ''}${o.semis}`,
  options: [
    { key: 'semis', label: 'Semitones', type: 'range', min: -12, max: 12, step: 1, default: 2, format: (v) => `${v > 0 ? '+' : ''}${v} st` },
    { key: 'cents', label: 'Fine tune', type: 'range', min: -50, max: 50, step: 1, default: 0, format: (v) => `${v > 0 ? '+' : ''}${v} cents` },
  ],
  presets: [
    { label: '−12 (octave down)', values: { semis: -12, cents: 0 } },
    { label: '−5', values: { semis: -5, cents: 0 } },
    { label: '−1', values: { semis: -1, cents: 0 } },
    { label: '+1', values: { semis: 1, cents: 0 } },
    { label: '+5', values: { semis: 5, cents: 0 } },
    { label: '+12 (octave up)', values: { semis: 12, cents: 0 } },
  ],
  process: async (input, o, api) => {
    const ratio = Math.pow(2, (o.semis + o.cents / 100) / 12);
    if (Math.abs(ratio - 1) < 1e-4) return makeBuffer(channelsOf(input), input.sampleRate);
    // 1) stretch to ratio× the length (pitch unchanged), 2) read it ratio× faster -> original length, pitch × ratio
    const stretched = await wsola(channelsOf(input), input.sampleRate, 1 / ratio, { onProgress: (f) => api.progress(f * 0.9, 'Shifting pitch…'), signal: api.signal });
    const ch = stretched.map((c) => resampleRatio(c, ratio, input.sampleRate, input.length));
    return makeBuffer(ch, input.sampleRate);
  },
});

const map: Record<string, ToolMount> = { 'audio-speed': speed, 'audio-tempo': tempo, 'audio-pitch': pitch };
export default map;
