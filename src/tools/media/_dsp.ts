/**
 * Media group: DSP helpers (FFT, windows, loudness, limiter, biquads, pitch detection).
 */

// ---------------------------------------------------------------------------
// FFT (in-place radix-2, complex, Float64 for accuracy)
// ---------------------------------------------------------------------------
export class FFT {
  readonly n: number;
  private rev: Uint32Array;
  private cos: Float64Array;
  private sin: Float64Array;
  constructor(n: number) {
    if (n & (n - 1)) throw new Error('FFT size must be a power of two');
    this.n = n;
    this.rev = new Uint32Array(n);
    const bits = Math.log2(n);
    for (let i = 0; i < n; i++) {
      let r = 0;
      for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b);
      this.rev[i] = r;
    }
    this.cos = new Float64Array(n / 2);
    this.sin = new Float64Array(n / 2);
    for (let i = 0; i < n / 2; i++) {
      this.cos[i] = Math.cos((2 * Math.PI * i) / n);
      this.sin[i] = -Math.sin((2 * Math.PI * i) / n);
    }
  }
  /** In-place transform. inverse=true computes the unscaled inverse (divide by n yourself). */
  transform(re: Float64Array, im: Float64Array, inverse = false) {
    const n = this.n;
    const rev = this.rev;
    for (let i = 0; i < n; i++) {
      const j = rev[i];
      if (j > i) {
        let t = re[i];
        re[i] = re[j];
        re[j] = t;
        t = im[i];
        im[i] = im[j];
        im[j] = t;
      }
    }
    const sgn = inverse ? -1 : 1;
    for (let size = 2; size <= n; size <<= 1) {
      const half = size >> 1;
      const step = n / size;
      for (let i = 0; i < n; i += size) {
        for (let j = 0, k = 0; j < half; j++, k += step) {
          const wr = this.cos[k];
          const wi = this.sin[k] * sgn;
          const a = i + j;
          const b = a + half;
          const xr = re[b] * wr - im[b] * wi;
          const xi = re[b] * wi + im[b] * wr;
          re[b] = re[a] - xr;
          im[b] = im[a] - xi;
          re[a] += xr;
          im[a] += xi;
        }
      }
    }
  }
}

export function hann(n: number, periodic = true): Float64Array {
  const w = new Float64Array(n);
  const d = periodic ? n : n - 1;
  for (let i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / d);
  return w;
}

// ---------------------------------------------------------------------------
// Biquad (RBJ cookbook)
// ---------------------------------------------------------------------------
export type Biquad = { b0: number; b1: number; b2: number; a1: number; a2: number };
export function biquadCoeffs(type: 'lowpass' | 'highpass' | 'highshelf' | 'lowshelf' | 'peaking', fc: number, fs: number, q = Math.SQRT1_2, gainDb = 0): Biquad {
  const A = Math.pow(10, gainDb / 40);
  const w0 = (2 * Math.PI * fc) / fs;
  const cw = Math.cos(w0);
  const sw = Math.sin(w0);
  const alpha = sw / (2 * q);
  let b0 = 0,
    b1 = 0,
    b2 = 0,
    a0 = 1,
    a1 = 0,
    a2 = 0;
  switch (type) {
    case 'lowpass':
      b0 = (1 - cw) / 2;
      b1 = 1 - cw;
      b2 = (1 - cw) / 2;
      a0 = 1 + alpha;
      a1 = -2 * cw;
      a2 = 1 - alpha;
      break;
    case 'highpass':
      b0 = (1 + cw) / 2;
      b1 = -(1 + cw);
      b2 = (1 + cw) / 2;
      a0 = 1 + alpha;
      a1 = -2 * cw;
      a2 = 1 - alpha;
      break;
    case 'peaking':
      b0 = 1 + alpha * A;
      b1 = -2 * cw;
      b2 = 1 - alpha * A;
      a0 = 1 + alpha / A;
      a1 = -2 * cw;
      a2 = 1 - alpha / A;
      break;
    case 'highshelf': {
      const s = 2 * Math.sqrt(A) * alpha;
      b0 = A * (A + 1 + (A - 1) * cw + s);
      b1 = -2 * A * (A - 1 + (A + 1) * cw);
      b2 = A * (A + 1 + (A - 1) * cw - s);
      a0 = A + 1 - (A - 1) * cw + s;
      a1 = 2 * (A - 1 - (A + 1) * cw);
      a2 = A + 1 - (A - 1) * cw - s;
      break;
    }
    case 'lowshelf': {
      const s = 2 * Math.sqrt(A) * alpha;
      b0 = A * (A + 1 - (A - 1) * cw + s);
      b1 = 2 * A * (A - 1 - (A + 1) * cw);
      b2 = A * (A + 1 - (A - 1) * cw - s);
      a0 = A + 1 + (A - 1) * cw + s;
      a1 = -2 * (A - 1 + (A + 1) * cw);
      a2 = A + 1 + (A - 1) * cw - s;
      break;
    }
  }
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0 };
}
/** Run a biquad over a signal (returns a new array). */
export function biquadRun(x: Float32Array, c: Biquad): Float32Array {
  const y = new Float32Array(x.length);
  let x1 = 0,
    x2 = 0,
    y1 = 0,
    y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i];
    const o = c.b0 * v + c.b1 * x1 + c.b2 * x2 - c.a1 * y1 - c.a2 * y2;
    x2 = x1;
    x1 = v;
    y2 = y1;
    y1 = o;
    y[i] = o;
  }
  return y;
}

// ---------------------------------------------------------------------------
// Loudness (ITU-R BS.1770-4 integrated loudness, LUFS)
// ---------------------------------------------------------------------------
export function integratedLoudness(chans: Float32Array[], sr: number): number {
  const shelf = biquadCoeffs('highshelf', 1500, sr, Math.SQRT1_2, 4);
  const hp = biquadCoeffs('highpass', 38, sr, 0.5);
  const weighted = chans.slice(0, 5).map((c) => biquadRun(biquadRun(c, shelf), hp));
  const weights = weighted.map((_, i) => (i >= 3 ? 1.41 : 1));
  const len = chans[0].length;
  const block = Math.round(0.4 * sr);
  const step = Math.round(0.1 * sr);
  const z: number[] = [];
  if (len < block) {
    let s = 0;
    weighted.forEach((w, i) => {
      let a = 0;
      for (let k = 0; k < len; k++) a += w[k] * w[k];
      s += weights[i] * (a / Math.max(1, len));
    });
    return s > 0 ? -0.691 + 10 * Math.log10(s) : -Infinity;
  }
  // prefix sums of squares per channel for fast block energies
  const pre = weighted.map((w) => {
    const p = new Float64Array(len + 1);
    for (let k = 0; k < len; k++) p[k + 1] = p[k] + w[k] * w[k];
    return p;
  });
  for (let s0 = 0; s0 + block <= len; s0 += step) {
    let s = 0;
    pre.forEach((p, i) => (s += (weights[i] * (p[s0 + block] - p[s0])) / block));
    z.push(s);
  }
  const L = (s: number) => -0.691 + 10 * Math.log10(s);
  const abs = z.filter((s) => s > 0 && L(s) > -70);
  if (!abs.length) return -Infinity;
  const rel = L(abs.reduce((a, b) => a + b, 0) / abs.length) - 10;
  const gated = abs.filter((s) => L(s) > rel);
  if (!gated.length) return -Infinity;
  return L(gated.reduce((a, b) => a + b, 0) / gated.length);
}

// ---------------------------------------------------------------------------
// Look-ahead peak limiter (keeps |x| <= ceiling without hard clipping)
// ---------------------------------------------------------------------------
export function limit(chans: Float32Array[], sr: number, ceiling = 0.98, releaseSec = 0.08, lookSec = 0.005) {
  const n = chans[0].length;
  const L = Math.max(1, Math.round(lookSec * sr));
  const r = new Float32Array(n);
  let any = false;
  for (let i = 0; i < n; i++) {
    let m = 0;
    for (const c of chans) {
      const v = c[i] < 0 ? -c[i] : c[i];
      if (v > m) m = v;
    }
    r[i] = m > ceiling ? ceiling / m : 1;
    if (r[i] < 1) any = true;
  }
  if (!any) return 0;
  // sliding minimum over [i, i+L)
  const m = new Float32Array(n);
  const dq = new Int32Array(n + L);
  let head = 0,
    tail = 0;
  for (let i = n - 1; i >= 0; i--) {
    while (tail > head && r[dq[tail - 1]] >= r[i]) tail--;
    dq[tail++] = i;
    while (dq[head] >= i + L) head++;
    m[i] = r[dq[head]];
  }
  // box average of length L (keeps gain <= required at every peak), then release smoothing
  const rel = 1 / Math.max(1, releaseSec * sr);
  let acc = 0;
  let g = 1;
  let minG = 1;
  for (let i = 0; i < n; i++) {
    acc += m[i];
    if (i >= L) acc -= m[i - L];
    const avg = acc / Math.min(i + 1, L);
    g = Math.min(avg, g + rel);
    if (g < minG) minG = g;
    for (const c of chans) c[i] *= g;
  }
  return minG;
}

// ---------------------------------------------------------------------------
// Pitch detection (McLeod-style normalized square difference)
// ---------------------------------------------------------------------------
export function detectPitch(buf: Float32Array, sr: number, minHz = 40, maxHz = 2000): { freq: number; clarity: number } | null {
  const n = buf.length;
  let rms = 0;
  for (let i = 0; i < n; i++) rms += buf[i] * buf[i];
  rms = Math.sqrt(rms / n);
  if (rms < 0.004) return null;
  const maxLag = Math.min(n - 1, Math.floor(sr / minHz));
  const minLag = Math.max(2, Math.floor(sr / maxHz));
  const nsdf = new Float32Array(maxLag + 1);
  for (let tau = 0; tau <= maxLag; tau++) {
    let acf = 0;
    let m = 0;
    for (let i = 0; i < n - tau; i++) {
      acf += buf[i] * buf[i + tau];
      m += buf[i] * buf[i] + buf[i + tau] * buf[i + tau];
    }
    nsdf[tau] = m > 0 ? (2 * acf) / m : 0;
  }
  // collect key maxima between positive zero crossings
  const peaks: number[] = [];
  let pos = false;
  let best = -1;
  for (let t = 1; t < maxLag; t++) {
    if (nsdf[t - 1] <= 0 && nsdf[t] > 0) {
      pos = true;
      best = -1;
    } else if (nsdf[t - 1] > 0 && nsdf[t] <= 0) {
      if (pos && best >= 0) peaks.push(best);
      pos = false;
    }
    if (pos && t >= minLag && (best < 0 || nsdf[t] > nsdf[best])) best = t;
  }
  if (pos && best >= 0) peaks.push(best);
  if (!peaks.length) return null;
  const top = Math.max(...peaks.map((p) => nsdf[p]));
  const pick = peaks.find((p) => nsdf[p] >= 0.9 * top)!;
  // parabolic interpolation
  const a = nsdf[pick - 1];
  const b = nsdf[pick];
  const c = nsdf[pick + 1] ?? b;
  const den = a - 2 * b + c;
  const shift = den !== 0 ? (0.5 * (a - c)) / den : 0;
  const lag = pick + Math.max(-1, Math.min(1, shift));
  const freq = sr / lag;
  if (freq < minHz || freq > maxHz) return null;
  return { freq, clarity: b };
}

const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
export function noteOf(freq: number, a4 = 440) {
  const midi = 69 + 12 * Math.log2(freq / a4);
  const nearest = Math.round(midi);
  const cents = (midi - nearest) * 100;
  return {
    midi: nearest,
    name: NOTE_NAMES[((nearest % 12) + 12) % 12],
    octave: Math.floor(nearest / 12) - 1,
    cents,
    target: a4 * Math.pow(2, (nearest - 69) / 12),
  };
}
export function midiToFreq(m: number, a4 = 440) {
  return a4 * Math.pow(2, (m - 69) / 12);
}
export const noteName = (m: number) => `${NOTE_NAMES[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`;
