/**
 * Time stretching (WSOLA: waveform-similarity overlap-add) and resampling.
 * Used for tempo change (keep pitch) and pitch shifting (keep length).
 */
import { biquadCoeffs, biquadRun } from './_dsp';

export interface StretchApi {
  onProgress?: (f: number) => void;
  signal?: AbortSignal;
}
const yieldUI = () => new Promise<void>((r) => setTimeout(r, 0));

/**
 * Change duration without changing pitch.
 * @param rate playback speed: 2 = twice as fast (half as long), 0.5 = half speed.
 */
export async function wsola(chans: Float32Array[], sr: number, rate: number, api: StretchApi = {}): Promise<Float32Array[]> {
  if (Math.abs(rate - 1) < 1e-4) return chans.map((c) => c.slice());
  const N = 2 * Math.round((sr * 0.042) / 2); // ~42 ms frames
  const Hs = N / 2; // synthesis hop (50% overlap, Hann sums to 1)
  const Ha = Hs * rate; // analysis hop
  const tol = Math.round(sr * 0.012); // search ±12 ms
  const L = N - Hs; // overlap length used for similarity
  const len = chans[0].length;
  const outLen = Math.max(1, Math.round(len / rate));
  const nch = chans.length;
  // mono guide signal for the similarity search
  const guide = new Float32Array(len);
  for (const c of chans) for (let i = 0; i < len; i++) guide[i] += c[i] / nch;
  const win = new Float32Array(N);
  for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N);
  const out = chans.map(() => new Float32Array(outLen + N));
  const at = (x: Float32Array, i: number) => (i >= 0 && i < len ? x[i] : 0);
  let prev = 0; // input position of previous frame
  const frames = Math.ceil(outLen / Hs) + 1;
  let t0 = performance.now();
  for (let k = 0; k < frames; k++) {
    const nominal = Math.round(k * Ha);
    let pos = nominal;
    if (k > 0) {
      const target = prev + Hs; // natural continuation of the previous frame
      // coarse search (decimated by 4), then refine
      let best = -Infinity;
      let bestD = 0;
      for (let d = -tol; d <= tol; d += 4) {
        const p = nominal + d;
        let s = 0;
        for (let i = 0; i < L; i += 4) s += at(guide, target + i) * at(guide, p + i);
        if (s > best) {
          best = s;
          bestD = d;
        }
      }
      best = -Infinity;
      let fine = bestD;
      for (let d = bestD - 3; d <= bestD + 3; d++) {
        if (d < -tol || d > tol) continue;
        const p = nominal + d;
        let s = 0;
        for (let i = 0; i < L; i++) s += at(guide, target + i) * at(guide, p + i);
        if (s > best) {
          best = s;
          fine = d;
        }
      }
      pos = nominal + fine;
    }
    const o0 = k * Hs;
    for (let c = 0; c < nch; c++) {
      const src = chans[c];
      const dst = out[c];
      for (let i = 0; i < N; i++) {
        const j = pos + i;
        if (j >= 0 && j < len && o0 + i < dst.length) dst[o0 + i] += src[j] * win[i];
      }
    }
    prev = pos;
    if (performance.now() - t0 > 40) {
      api.onProgress?.(k / frames);
      await yieldUI();
      if (api.signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
      t0 = performance.now();
    }
  }
  // first half-frame only got one window half: compensate the fade-in
  for (const o of out) for (let i = 0; i < Hs && i < o.length; i++) o[i] /= Math.max(0.05, win[i]);
  return out.map((o) => o.slice(0, outLen));
}

/**
 * Resample by reading the input `ratio` times faster (ratio 2 = one octave up, half the length).
 * Cubic interpolation with an anti-alias low-pass when reading faster.
 */
export function resampleRatio(x: Float32Array, ratio: number, sr: number, outLen = Math.round(x.length / ratio)): Float32Array {
  let src = x;
  if (ratio > 1.01) {
    const c = biquadCoeffs('lowpass', Math.min(0.45 * sr, (0.45 * sr) / ratio), sr, 0.7071);
    src = biquadRun(biquadRun(x, c), c);
  }
  const out = new Float32Array(Math.max(1, outLen));
  const n = src.length;
  const get = (i: number) => (i < 0 ? 0 : i >= n ? 0 : src[i]);
  for (let i = 0; i < out.length; i++) {
    const p = i * ratio;
    const i1 = Math.floor(p);
    const f = p - i1;
    const y0 = get(i1 - 1),
      y1 = get(i1),
      y2 = get(i1 + 1),
      y3 = get(i1 + 2);
    // Catmull-Rom
    out[i] = y1 + 0.5 * f * (y2 - y0 + f * (2 * y0 - 5 * y1 + 4 * y2 - y3 + f * (3 * (y1 - y2) + y3 - y0)));
  }
  return out;
}
