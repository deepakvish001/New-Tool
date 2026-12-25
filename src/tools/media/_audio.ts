/**
 * Media group: core audio helpers (decode, buffers, offline rendering, encoders, playback).
 * Everything runs locally with the Web Audio API.
 */

// ---------------------------------------------------------------------------
// Feature detection & shared context
// ---------------------------------------------------------------------------
const AC: typeof AudioContext | undefined =
  typeof window !== 'undefined' ? window.AudioContext || (window as any).webkitAudioContext : undefined;

export const hasWebAudio = () => !!AC && typeof OfflineAudioContext !== 'undefined';

let shared: AudioContext | null = null;
/** Shared realtime AudioContext (created lazily, on first use after a user gesture). */
export function audioCtx(): AudioContext {
  if (!AC) throw new Error('Your browser does not support the Web Audio API.');
  if (!shared || shared.state === 'closed') shared = new AC({ latencyHint: 'interactive' });
  // iPhones also report "interrupted", for example after a phone call.
  if (shared.state !== 'running') void shared.resume().catch(() => {});
  return shared;
}
/**
 * Wait until an audio context runs. Firefox never answers when the computer has no sound output, and iPhones
 * may not while a call is open, so give up after a moment instead of hanging. Returns whether it runs.
 */
export async function startAudio(ac: AudioContext): Promise<boolean> {
  await Promise.race([ac.resume().catch(() => {}), new Promise((r) => setTimeout(r, 4000))]);
  return ac.state === 'running';
}
export const NO_SOUND = 'Your browser could not start its sound output, so the sound of this video cannot be read. Connect speakers or headphones, or turn the sound off in the settings, and try again.';
/** Close the shared context when the tool unmounts. */
export function releaseAudioOn(signal: AbortSignal) {
  signal.addEventListener('abort', () => {
    stopAllPlayers();
    if (shared && shared.state !== 'closed') void shared.close().catch(() => {});
    shared = null;
  });
}

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------
/** 65.25 -> "1:05.25" (ms digits configurable); hours when needed. */
export function fmtTime(sec: number, decimals = 2): string {
  if (!Number.isFinite(sec)) return '—';
  const neg = sec < 0;
  sec = Math.abs(sec);
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  let ss = s.toFixed(decimals);
  if (Number(ss) >= 60) ss = (0).toFixed(decimals); // rounding edge
  const [si, sf] = ss.split('.');
  const sPart = si.padStart(2, '0') + (sf ? '.' + sf : '');
  const out = h ? `${h}:${String(m).padStart(2, '0')}:${sPart}` : `${m}:${sPart}`;
  return (neg ? '-' : '') + out;
}
/** "1:05.25", "65.25", "01:02:03" -> seconds (NaN when invalid). */
export function parseTime(s: string): number {
  const t = s.trim().replace(',', '.');
  if (!t) return NaN;
  if (!/^\d+(:\d+){0,2}(\.\d+)?$/.test(t) && !/^\d*\.\d+$/.test(t)) return NaN;
  return t.split(':').reduce((acc, p) => acc * 60 + Number(p), 0);
}
export const dB = (x: number) => (x > 0 ? 20 * Math.log10(x) : -Infinity);
export const fromDb = (d: number) => Math.pow(10, d / 20);
export const fmtDb = (d: number, digits = 1) => (Number.isFinite(d) ? `${d.toFixed(digits)} dB` : '−∞ dB');
export function describeChannels(n: number) {
  return n === 1 ? 'Mono' : n === 2 ? 'Stereo' : `${n} channels`;
}
export function describeBuffer(b: AudioBuffer) {
  return `${fmtTime(b.duration)} · ${(b.sampleRate / 1000).toLocaleString('en-US', { maximumFractionDigits: 3 })} kHz · ${describeChannels(b.numberOfChannels)}`;
}

// ---------------------------------------------------------------------------
// Decoding
// ---------------------------------------------------------------------------
export const AUDIO_ACCEPT =
  'audio/*,.mp3,.wav,.wave,.ogg,.oga,.opus,.flac,.m4a,.m4b,.m4r,.aac,.aif,.aiff,.aifc,.weba,.webm,.caf,.mka,.amr,.3gp';
export const VIDEO_ACCEPT = 'video/*,.mp4,.m4v,.mov,.webm,.mkv,.ogv,.avi,.3gp';
export const AUDIO_OR_VIDEO_ACCEPT = AUDIO_ACCEPT + ',' + VIDEO_ACCEPT;

const u32be = (b: Uint8Array, i: number) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
const u32le = (b: Uint8Array, i: number) => (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0;
const tag = (b: Uint8Array, i: number, n = 4) => String.fromCharCode(...b.subarray(i, i + n));

function findBytes(b: Uint8Array, needle: string, from = 0, to = b.length): number {
  const n0 = needle.charCodeAt(0);
  outer: for (let i = from; i <= to - needle.length; i++) {
    if (b[i] !== n0) continue;
    for (let j = 1; j < needle.length; j++) if (b[i + j] !== needle.charCodeAt(j)) continue outer;
    return i;
  }
  return -1;
}

/** IEEE 754 80-bit extended (AIFF sample rate). */
function readExtended(b: Uint8Array, i: number): number {
  const exp = ((b[i] & 0x7f) << 8) | b[i + 1];
  let mant = 0;
  for (let k = 0; k < 8; k++) mant = mant * 256 + b[i + 2 + k];
  return mant * Math.pow(2, exp - 16383 - 63);
}

const MP3_RATES = [
  [11025, 12000, 8000], // MPEG 2.5
  null,
  [22050, 24000, 16000], // MPEG 2
  [44100, 48000, 32000], // MPEG 1
];

/** Best guess of the native sample rate from a file header, so decoding does not resample. */
export function sniffSampleRate(b: Uint8Array): number | null {
  if (b.length < 16) return null;
  const head = tag(b, 0);
  if (head === 'RIFF' && tag(b, 8) === 'WAVE') {
    const p = findBytes(b, 'fmt ', 12, Math.min(b.length, 4096));
    if (p > 0) return u32le(b, p + 12) || null;
  }
  if (head === 'FORM' && (tag(b, 8) === 'AIFF' || tag(b, 8) === 'AIFC')) {
    const p = findBytes(b, 'COMM', 12, Math.min(b.length, 4096));
    if (p > 0) return Math.round(readExtended(b, p + 16)) || null;
  }
  if (head === 'fLaC') return ((b[18] << 12) | (b[19] << 4) | (b[20] >> 4)) || null;
  if (head === 'OggS') {
    if (findBytes(b, 'OpusHead', 0, Math.min(b.length, 512)) >= 0) return 48000;
    const p = findBytes(b, '\x01vorbis', 0, Math.min(b.length, 512));
    if (p >= 0) return u32le(b, p + 12) || null;
  }
  // MP3 (optionally after an ID3v2 tag)
  let i = 0;
  if (tag(b, 0, 3) === 'ID3') i = 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9]);
  for (let k = i; k < Math.min(b.length - 4, i + 64 * 1024); k++) {
    if (b[k] === 0xff && (b[k + 1] & 0xe0) === 0xe0) {
      const ver = (b[k + 1] >> 3) & 3;
      const layer = (b[k + 1] >> 1) & 3;
      const sri = (b[k + 2] >> 2) & 3;
      const bri = b[k + 2] >> 4;
      const rates = MP3_RATES[ver];
      if (rates && layer !== 0 && sri !== 3 && bri !== 15 && bri !== 0) return rates[sri];
    }
    if (k > i + 8 && head !== 'ID3' && k > 4096) break;
  }
  // MP4 / M4A: mp4a sample entry
  const mp4a = findBytes(b, 'mp4a');
  if (mp4a > 0 && mp4a + 30 < b.length) {
    const r = (b[mp4a + 28] << 8) | b[mp4a + 29];
    if (r >= 8000) return r <= 24000 ? r * 2 : r; // HE-AAC signals half the output rate
  }
  if (findBytes(b, 'Opus', 0, Math.min(b.length, 1 << 16)) >= 0 && head === '\x1aE\xdf\xa3') return 48000;
  return null;
}

async function readHead(file: Blob): Promise<Uint8Array> {
  const n = file.size;
  if (n <= 2 * 1024 * 1024) return new Uint8Array(await file.arrayBuffer());
  const a = new Uint8Array(await file.slice(0, 512 * 1024).arrayBuffer());
  const z = new Uint8Array(await file.slice(n - 1024 * 1024).arrayBuffer());
  const out = new Uint8Array(a.length + z.length);
  out.set(a);
  out.set(z, a.length);
  return out;
}

/** Decode any browser-supported audio (or the audio track of a video) into an AudioBuffer at its native rate. */
export async function decodeAudioFile(file: Blob, name = 'this file'): Promise<AudioBuffer> {
  if (!hasWebAudio()) throw new Error('Your browser does not support the Web Audio API, which this tool needs.');
  if (!file.size) throw new Error(`"${name}" is empty.`);
  if (file.size > 1.5 * 1024 ** 3)
    throw new Error('This file is larger than 1.5 GB. Browsers cannot decode files that big in memory; please trim or split it first.');
  const head = await readHead(file);
  let sr = sniffSampleRate(head) ?? 48000;
  sr = Math.min(384000, Math.max(8000, sr));
  const data = await file.arrayBuffer();
  const ctx = new OfflineAudioContext(1, 1, sr);
  try {
    const buf = await ctx.decodeAudioData(data);
    if (!buf.length) throw new Error('empty');
    return buf;
  } catch {
    throw new Error(
      `Could not decode the audio in "${name}". The file may be damaged, have no audio track, or use a codec your browser cannot decode (try Chrome or convert it to MP3/WAV first).`,
    );
  }
}

// ---------------------------------------------------------------------------
// Buffers
// ---------------------------------------------------------------------------
export function makeBuffer(channels: Float32Array[], sampleRate: number): AudioBuffer {
  const length = Math.max(1, channels[0]?.length ?? 1);
  const b = new AudioBuffer({ length, numberOfChannels: Math.max(1, channels.length), sampleRate });
  channels.forEach((c, i) => b.copyToChannel(c as Float32Array<ArrayBuffer>, i));
  return b;
}
/** Copies of each channel's samples. */
export function channelsOf(b: AudioBuffer): Float32Array[] {
  return Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i).slice());
}
export function cloneBuffer(b: AudioBuffer) {
  return makeBuffer(channelsOf(b), b.sampleRate);
}
export function sliceBuffer(b: AudioBuffer, start: number, end: number): AudioBuffer {
  const s = Math.max(0, Math.floor(start * b.sampleRate));
  const e = Math.min(b.length, Math.max(s + 1, Math.floor(end * b.sampleRate)));
  return makeBuffer(
    Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i).slice(s, e)),
    b.sampleRate,
  );
}
export function silence(seconds: number, sampleRate: number, channels = 2): AudioBuffer {
  return makeBuffer(
    Array.from({ length: channels }, () => new Float32Array(Math.max(1, Math.round(seconds * sampleRate)))),
    sampleRate,
  );
}
/** Peak absolute sample value across all channels. */
export function peakOf(b: AudioBuffer | Float32Array[]): number {
  const chans = Array.isArray(b) ? b : Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i));
  let p = 0;
  for (const c of chans)
    for (let i = 0; i < c.length; i++) {
      const v = c[i] < 0 ? -c[i] : c[i];
      if (v > p) p = v;
    }
  return p;
}
/** RMS level across all channels. */
export function rmsOf(b: AudioBuffer | Float32Array[]): number {
  const chans = Array.isArray(b) ? b : Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i));
  let sum = 0;
  let n = 0;
  for (const c of chans) {
    for (let i = 0; i < c.length; i++) sum += c[i] * c[i];
    n += c.length;
  }
  return n ? Math.sqrt(sum / n) : 0;
}
export function countClipped(chans: Float32Array[]): number {
  let n = 0;
  for (const c of chans) for (let i = 0; i < c.length; i++) if (c[i] > 1 || c[i] < -1) n++;
  return n;
}
export function scaleChannels(chans: Float32Array[], g: number) {
  for (const c of chans) for (let i = 0; i < c.length; i++) c[i] *= g;
}
/** Mix all channels to one. */
export function mixDown(b: AudioBuffer): Float32Array {
  const out = new Float32Array(b.length);
  const n = b.numberOfChannels;
  for (let ch = 0; ch < n; ch++) {
    const d = b.getChannelData(ch);
    for (let i = 0; i < d.length; i++) out[i] += d[i] / n;
  }
  return out;
}

export type FadeCurve = 'linear' | 'exponential' | 'logarithmic' | 'scurve';
function curveGain(x: number, curve: FadeCurve): number {
  switch (curve) {
    case 'exponential':
      return x * x * x;
    case 'logarithmic':
      return 1 - (1 - x) * (1 - x) * (1 - x);
    case 'scurve':
      return 0.5 - 0.5 * Math.cos(Math.PI * x);
    default:
      return x;
  }
}
/** Apply fade in / out (seconds) in place. */
export function applyFades(chans: Float32Array[], sampleRate: number, fadeIn: number, fadeOut: number, curve: FadeCurve = 'linear') {
  const len = chans[0]?.length ?? 0;
  const fi = Math.min(len, Math.round(Math.max(0, fadeIn) * sampleRate));
  const fo = Math.min(len, Math.round(Math.max(0, fadeOut) * sampleRate));
  for (const c of chans) {
    for (let i = 0; i < fi; i++) c[i] *= curveGain(i / fi, curve);
    for (let i = 0; i < fo; i++) c[len - 1 - i] *= curveGain(i / fo, curve);
  }
}

/** Render a Web Audio graph offline. */
export async function renderOffline(
  channels: number,
  seconds: number,
  sampleRate: number,
  build: (ctx: OfflineAudioContext) => void,
): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(Math.max(1, channels), Math.max(1, Math.ceil(seconds * sampleRate)), sampleRate);
  build(ctx);
  return ctx.startRendering();
}

/** Resample (and optionally change channel count) with the browser's high quality resampler. */
export async function resampleBuffer(b: AudioBuffer, rate: number, channels = b.numberOfChannels): Promise<AudioBuffer> {
  if (rate === b.sampleRate && channels === b.numberOfChannels) return b;
  return renderOffline(channels, b.duration, rate, (ctx) => {
    const src = ctx.createBufferSource();
    src.buffer = b;
    if (channels === 1 && b.numberOfChannels > 1) {
      // Explicit average to mono (speakers down-mix would also work, but be explicit).
      const g = ctx.createGain();
      g.channelCount = 1;
      g.channelCountMode = 'explicit';
      g.channelInterpretation = 'speakers';
      src.connect(g).connect(ctx.destination);
    } else src.connect(ctx.destination);
    src.start();
  });
}

/** Change channel layout: 1 = mono mix, 2 = stereo (mono is duplicated). */
export function toChannels(b: AudioBuffer, n: 1 | 2): AudioBuffer {
  if (b.numberOfChannels === n) return b;
  if (n === 1) return makeBuffer([mixDown(b)], b.sampleRate);
  const l = b.getChannelData(0).slice();
  const r = b.numberOfChannels > 1 ? b.getChannelData(1).slice() : l.slice();
  return makeBuffer([l, r], b.sampleRate);
}

export function concatBuffers(list: AudioBuffer[], crossfade = 0, gap = 0): AudioBuffer {
  const sr = list[0].sampleRate;
  const ch = Math.max(...list.map((b) => b.numberOfChannels));
  const xf = Math.round(crossfade * sr);
  const gp = Math.round(gap * sr);
  let total = 0;
  list.forEach((b, i) => {
    if (i > 0) total += gp - (gp === 0 ? Math.min(xf, b.length, list[i - 1].length) : 0);
    total += b.length;
  });
  const out = Array.from({ length: ch }, () => new Float32Array(Math.max(1, total)));
  let pos = 0;
  list.forEach((b, idx) => {
    const fadeLen = idx > 0 && gp === 0 ? Math.min(xf, b.length, list[idx - 1].length) : 0;
    if (idx > 0) pos += gp - fadeLen;
    for (let c = 0; c < ch; c++) {
      const src = b.getChannelData(Math.min(c, b.numberOfChannels - 1));
      const dst = out[c];
      for (let i = 0; i < src.length; i++) {
        const j = pos + i;
        if (j < 0 || j >= dst.length) continue;
        if (i < fadeLen) {
          const t = i / fadeLen;
          // equal-power crossfade: previous clip's tail already written, fade it out
          dst[j] = dst[j] * Math.cos((t * Math.PI) / 2) + src[i] * Math.sin((t * Math.PI) / 2);
        } else dst[j] += src[i];
      }
    }
    pos += b.length;
  });
  return makeBuffer(out, sr);
}

// ---------------------------------------------------------------------------
// Encoders
// ---------------------------------------------------------------------------
export interface EncodeApi {
  onProgress?: (fraction: number) => void;
  signal?: AbortSignal;
}
const yieldUI = () => new Promise<void>((r) => setTimeout(r, 0));
function checkAbort(signal?: AbortSignal) {
  if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
}

/** WAV (PCM 16/24-bit integer or 32-bit float). */
export function encodeWav(b: AudioBuffer | { channels: Float32Array[]; sampleRate: number }, bitDepth: 16 | 24 | 32 = 16): Blob {
  const chans = b instanceof AudioBuffer ? Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i)) : b.channels;
  const sampleRate = b.sampleRate;
  const nch = chans.length;
  const len = chans[0].length;
  const bps = bitDepth / 8;
  const dataSize = len * nch * bps;
  const buf = new ArrayBuffer(44 + dataSize);
  const v = new DataView(buf);
  const w = (o: number, s: string) => {
    for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i));
  };
  w(0, 'RIFF');
  v.setUint32(4, 36 + dataSize, true);
  w(8, 'WAVE');
  w(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, bitDepth === 32 ? 3 : 1, true);
  v.setUint16(22, nch, true);
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * nch * bps, true);
  v.setUint16(32, nch * bps, true);
  v.setUint16(34, bitDepth, true);
  w(36, 'data');
  v.setUint32(40, dataSize, true);
  let o = 44;
  if (bitDepth === 16) {
    const out = new Int16Array(buf, 44, len * nch);
    let k = 0;
    for (let i = 0; i < len; i++)
      for (let c = 0; c < nch; c++) {
        const s = chans[c][i];
        out[k++] = s >= 1 ? 32767 : s <= -1 ? -32768 : Math.round(s * (s < 0 ? 32768 : 32767));
      }
  } else if (bitDepth === 24) {
    const u8 = new Uint8Array(buf);
    for (let i = 0; i < len; i++)
      for (let c = 0; c < nch; c++) {
        const s = Math.max(-1, Math.min(1, chans[c][i]));
        const x = Math.round(s < 0 ? s * 8388608 : s * 8388607);
        u8[o++] = x & 255;
        u8[o++] = (x >> 8) & 255;
        u8[o++] = (x >> 16) & 255;
      }
  } else {
    for (let i = 0; i < len; i++)
      for (let c = 0; c < nch; c++) {
        v.setFloat32(o, chans[c][i], true);
        o += 4;
      }
  }
  return new Blob([buf], { type: 'audio/wav' });
}

const MP3_OK_RATES = [8000, 11025, 12000, 16000, 22050, 24000, 32000, 44100, 48000];
function floatTo16(src: Float32Array, from: number, to: number): Int16Array {
  const out = new Int16Array(to - from);
  for (let i = from; i < to; i++) {
    const s = src[i];
    out[i - from] = s >= 1 ? 32767 : s <= -1 ? -32768 : (s * 32767) | 0;
  }
  return out;
}

/** MP3 via lamejs (pure JS). Resamples to a supported rate and down-mixes to stereo when needed. */
export async function encodeMp3(input: AudioBuffer, kbps = 192, api: EncodeApi = {}): Promise<Blob> {
  const { Mp3Encoder } = await import('@breezystack/lamejs');
  let b = input;
  if (!MP3_OK_RATES.includes(b.sampleRate) || b.numberOfChannels > 2) {
    const rate = MP3_OK_RATES.includes(b.sampleRate) ? b.sampleRate : b.sampleRate > 44100 ? 48000 : 44100;
    b = await resampleBuffer(b, rate, Math.min(2, b.numberOfChannels));
  }
  const nch = b.numberOfChannels;
  // MPEG-2/2.5 rates only allow up to 160 kbps
  if (b.sampleRate < 32000) kbps = Math.min(kbps, 160);
  const enc = new Mp3Encoder(nch, b.sampleRate, kbps);
  const l = b.getChannelData(0);
  const r = nch > 1 ? b.getChannelData(1) : null;
  const parts: Uint8Array[] = [];
  const block = 1152 * 20;
  let t0 = performance.now();
  for (let i = 0; i < b.length; i += block) {
    const end = Math.min(b.length, i + block);
    const out = r ? enc.encodeBuffer(floatTo16(l, i, end), floatTo16(r, i, end)) : enc.encodeBuffer(floatTo16(l, i, end));
    if (out.length) parts.push(new Uint8Array(out));
    if (performance.now() - t0 > 40) {
      api.onProgress?.(i / b.length);
      await yieldUI();
      checkAbort(api.signal);
      t0 = performance.now();
    }
  }
  const tail = enc.flush();
  if (tail.length) parts.push(new Uint8Array(tail));
  api.onProgress?.(1);
  return new Blob(parts as BlobPart[], { type: 'audio/mpeg' });
}

// --- Opus in Ogg via WebCodecs ---------------------------------------------
let opusSupport: Promise<boolean> | null = null;
export function canEncodeOpus(): Promise<boolean> {
  if (!opusSupport)
    opusSupport = (async () => {
      try {
        const AE = (window as any).AudioEncoder;
        if (!AE || typeof (window as any).AudioData === 'undefined') return false;
        const r = await AE.isConfigSupported({ codec: 'opus', sampleRate: 48000, numberOfChannels: 2, bitrate: 128000 });
        return !!r?.supported;
      } catch {
        return false;
      }
    })();
  return opusSupport;
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let r = i << 24;
    for (let j = 0; j < 8; j++) r = r & 0x80000000 ? (r << 1) ^ 0x04c11db7 : r << 1;
    t[i] = r >>> 0;
  }
  return t;
})();
function oggCrc(d: Uint8Array) {
  let c = 0;
  for (let i = 0; i < d.length; i++) c = ((c << 8) ^ CRC_TABLE[((c >>> 24) ^ d[i]) & 255]) >>> 0;
  return c >>> 0;
}
function oggPage(packets: Uint8Array[], granule: number, serial: number, seq: number, flags: number): Uint8Array {
  const lacing: number[] = [];
  for (const p of packets) {
    let n = p.length;
    while (n >= 255) {
      lacing.push(255);
      n -= 255;
    }
    lacing.push(n);
  }
  const bodyLen = packets.reduce((a, p) => a + p.length, 0);
  const page = new Uint8Array(27 + lacing.length + bodyLen);
  const v = new DataView(page.buffer);
  page.set([0x4f, 0x67, 0x67, 0x53], 0); // OggS
  page[4] = 0;
  page[5] = flags;
  v.setUint32(6, granule % 0x100000000, true);
  v.setUint32(10, Math.floor(granule / 0x100000000), true);
  v.setUint32(14, serial, true);
  v.setUint32(18, seq, true);
  v.setUint32(22, 0, true);
  page[26] = lacing.length;
  page.set(lacing, 27);
  let o = 27 + lacing.length;
  for (const p of packets) {
    page.set(p, o);
    o += p.length;
  }
  v.setUint32(22, oggCrc(page), true);
  return page;
}

/** Opus (Ogg container, .opus) using the WebCodecs AudioEncoder. Much faster than real time. */
export async function encodeOpus(input: AudioBuffer, kbps = 128, api: EncodeApi = {}): Promise<Blob> {
  if (!(await canEncodeOpus())) throw new Error('Opus encoding (WebCodecs) is not supported in this browser.');
  let b = input;
  if (b.sampleRate !== 48000 || b.numberOfChannels > 2) b = await resampleBuffer(b, 48000, Math.min(2, b.numberOfChannels));
  const nch = b.numberOfChannels;
  const packets: { data: Uint8Array; dur: number }[] = [];
  let preSkip = 312;
  let error: any = null;
  const W = window as any;
  const enc = new W.AudioEncoder({
    output: (chunk: any, meta: any) => {
      const d = new Uint8Array(chunk.byteLength);
      chunk.copyTo(d);
      packets.push({ data: d, dur: Math.round(((chunk.duration ?? 20000) * 48000) / 1e6) });
      const desc = meta?.decoderConfig?.description;
      if (desc) {
        const u = new Uint8Array(desc instanceof ArrayBuffer ? desc : desc.buffer, desc.byteOffset ?? 0, desc.byteLength);
        if (u.length >= 12 && tag(u, 0, 8) === 'OpusHead') preSkip = u[10] | (u[11] << 8);
      }
    },
    error: (e: any) => (error = e),
  });
  enc.configure({ codec: 'opus', sampleRate: 48000, numberOfChannels: nch, bitrate: kbps * 1000 });
  const frame = 48000; // 1 second per AudioData
  for (let i = 0; i < b.length; i += frame) {
    const n = Math.min(frame, b.length - i);
    const planar = new Float32Array(n * nch);
    for (let c = 0; c < nch; c++) planar.set(b.getChannelData(c).subarray(i, i + n), c * n);
    const ad = new W.AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: n, numberOfChannels: nch, timestamp: Math.round((i / 48000) * 1e6), data: planar });
    enc.encode(ad);
    ad.close();
    if (enc.encodeQueueSize > 8) {
      await new Promise((r) => setTimeout(r, 5));
      api.onProgress?.(i / b.length);
      checkAbort(api.signal);
    }
    if (error) throw error;
  }
  await enc.flush();
  enc.close();
  if (error) throw error;
  // Ogg mux
  const serial = (Math.random() * 0xffffffff) >>> 0;
  const head = new Uint8Array(19);
  head.set([0x4f, 0x70, 0x75, 0x73, 0x48, 0x65, 0x61, 0x64], 0);
  head[8] = 1;
  head[9] = nch;
  new DataView(head.buffer).setUint16(10, preSkip, true);
  new DataView(head.buffer).setUint32(12, input.sampleRate, true);
  const vendor = new TextEncoder().encode('WebCodecs');
  const tags = new Uint8Array(8 + 4 + vendor.length + 4);
  tags.set(new TextEncoder().encode('OpusTags'), 0);
  new DataView(tags.buffer).setUint32(8, vendor.length, true);
  tags.set(vendor, 12);
  const pages: Uint8Array[] = [oggPage([head], 0, serial, 0, 2), oggPage([tags], 0, serial, 1, 0)];
  let seq = 2;
  let granule = preSkip;
  const total = b.length + preSkip;
  let cur: Uint8Array[] = [];
  let segs = 0;
  for (let i = 0; i < packets.length; i++) {
    const p = packets[i];
    const need = Math.floor(p.data.length / 255) + 1;
    if (segs + need > 255 || cur.length >= 50) {
      pages.push(oggPage(cur, Math.min(granule, total), serial, seq++, 0));
      cur = [];
      segs = 0;
    }
    cur.push(p.data);
    segs += need;
    granule += p.dur;
  }
  pages.push(oggPage(cur, total, serial, seq++, 4));
  api.onProgress?.(1);
  return new Blob(pages as BlobPart[], { type: 'audio/ogg; codecs=opus' });
}

// ---------------------------------------------------------------------------
// MediaRecorder helpers (shared with video tools)
// ---------------------------------------------------------------------------
export const hasMediaRecorder = () => typeof MediaRecorder !== 'undefined';
export function supportedMime(candidates: string[]): string | null {
  if (!hasMediaRecorder()) return null;
  for (const c of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(c)) return c;
    } catch {
      /* ignore */
    }
  }
  return null;
}
export const AUDIO_RECORDER_MIMES = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm', 'audio/ogg'];
export function extForMime(m: string): string {
  if (/mp4/.test(m)) return m.startsWith('audio') ? 'm4a' : 'mp4';
  if (/ogg/.test(m)) return 'ogg';
  if (/x-matroska/.test(m)) return 'mkv';
  if (/webm/.test(m)) return 'webm';
  if (/mpeg/.test(m)) return 'mp3';
  if (/wav/.test(m)) return 'wav';
  return 'bin';
}

// ---------------------------------------------------------------------------
// Playback
// ---------------------------------------------------------------------------
const players = new Set<BufferPlayer>();
export function stopAllPlayers(except?: BufferPlayer) {
  for (const p of players) if (p !== except) p.stop();
}

/** Plays an AudioBuffer (or a range of it) through the shared AudioContext. One player plays at a time. */
export class BufferPlayer {
  buffer: AudioBuffer | null = null;
  loop = false;
  playing = false;
  onState?: (playing: boolean) => void;
  onTime?: (t: number) => void;
  private src: AudioBufferSourceNode | null = null;
  private gain: GainNode | null = null;
  private startedAt = 0;
  private from = 0;
  private to = 0;
  private pos = 0;
  private raf = 0;
  volume = 1;
  /** Optional processing chain input (defaults to the speakers). */
  destination: AudioNode | null = null;

  constructor(signal?: AbortSignal) {
    players.add(this);
    signal?.addEventListener('abort', () => {
      this.stop();
      players.delete(this);
    });
  }
  setBuffer(b: AudioBuffer | null) {
    this.stop();
    this.buffer = b;
    this.pos = 0;
  }
  get currentTime(): number {
    if (!this.playing || !shared) return this.pos;
    const el = shared.currentTime - this.startedAt;
    const span = this.to - this.from;
    if (this.loop && span > 0) return this.from + (el % span);
    return Math.min(this.to, this.from + el);
  }
  /** Play from `from` to `to` (seconds). */
  play(from = this.pos, to?: number) {
    if (!this.buffer) return;
    stopAllPlayers(this);
    this.halt();
    const ctx = audioCtx();
    const d = this.buffer.duration;
    this.from = Math.max(0, Math.min(from, d));
    this.to = Math.max(this.from, Math.min(to ?? d, d));
    if (this.to - this.from < 0.01) {
      this.from = 0;
      this.to = to ?? d;
    }
    const src = ctx.createBufferSource();
    src.buffer = this.buffer;
    this.gain = ctx.createGain();
    this.gain.gain.value = this.volume;
    src.connect(this.gain).connect(this.destination ?? ctx.destination);
    if (this.loop) {
      src.loop = true;
      src.loopStart = this.from;
      src.loopEnd = this.to;
      src.start(0, this.from);
    } else src.start(0, this.from, this.to - this.from);
    src.onended = () => {
      if (this.src !== src) return;
      this.src = null;
      this.playing = false;
      this.pos = this.to >= d - 0.001 ? 0 : this.to;
      cancelAnimationFrame(this.raf);
      this.onTime?.(this.pos);
      this.onState?.(false);
    };
    this.src = src;
    this.startedAt = ctx.currentTime;
    this.playing = true;
    this.onState?.(true);
    const tick = () => {
      if (!this.playing) return;
      this.onTime?.(this.currentTime);
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }
  setVolume(v: number) {
    this.volume = v;
    if (this.gain) this.gain.gain.value = v;
  }
  private halt() {
    if (this.src) {
      const s = this.src;
      this.src = null;
      try {
        s.onended = null;
        s.stop();
      } catch {
        /* ignore */
      }
    }
    cancelAnimationFrame(this.raf);
  }
  pause() {
    if (!this.playing) return;
    this.pos = this.currentTime;
    this.halt();
    this.playing = false;
    this.onState?.(false);
  }
  stop() {
    const was = this.playing;
    this.halt();
    this.playing = false;
    this.pos = 0;
    if (was) this.onState?.(false);
  }
  seek(t: number) {
    if (this.playing) this.play(t, this.to > t ? this.to : undefined);
    else {
      this.pos = Math.max(0, Math.min(t, this.buffer?.duration ?? 0));
      this.onTime?.(this.pos);
    }
  }
  toggle(from?: number, to?: number) {
    if (this.playing) this.pause();
    else this.play(from ?? this.pos, to);
  }
}
