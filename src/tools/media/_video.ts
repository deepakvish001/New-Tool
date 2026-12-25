/**
 * Media group: video helpers (load, reliable seeking, frame drawing, MediaRecorder re-encoding,
 * WebM duration fix, real-time audio capture).
 */
import { supportedMime, hasMediaRecorder, makeBuffer, startAudio, NO_SOUND } from './_audio';

export const hasCaptureStream = () => typeof HTMLCanvasElement !== 'undefined' && 'captureStream' in HTMLCanvasElement.prototype;
export const canReencode = () => hasMediaRecorder() && hasCaptureStream();

/** Load a video file into a (detached) <video> element and wait until its first frame is decodable. */
export async function loadVideo(src: Blob | string, o: { muted?: boolean } = {}): Promise<HTMLVideoElement> {
  const v = document.createElement('video');
  v.muted = o.muted !== false;
  v.playsInline = true;
  v.preload = 'auto';
  v.crossOrigin = 'anonymous';
  const url = typeof src === 'string' ? src : URL.createObjectURL(src);
  v.dataset.url = typeof src === 'string' ? '' : url;
  await new Promise<void>((res, rej) => {
    const ok = () => {
      cleanup();
      res();
    };
    const bad = () => {
      cleanup();
      rej(
        new Error(
          'Your browser cannot play this video (the codec may not be supported, or the file is damaged). MP4 (H.264) and WebM (VP8/VP9) work in all modern browsers.',
        ),
      );
    };
    const t = setTimeout(bad, 30000);
    let settled = false;
    const cleanup = () => {
      settled = true;
      clearTimeout(t);
      v.removeEventListener('loadeddata', ok);
      v.removeEventListener('error', bad);
    };
    // iPhones load no picture data until something plays: start it without sound and stop at once.
    const nudge = async () => {
      if (settled || v.readyState >= 2) return;
      v.removeEventListener('loadeddata', ok);
      const { muted } = v;
      v.muted = true;
      try {
        await v.play();
        v.pause();
        await seekTo(v, 0);
        ok();
      } catch {
        v.addEventListener('loadeddata', ok);
        if (v.readyState >= 2) ok();
      } finally {
        v.muted = muted;
      }
    };
    v.addEventListener('loadedmetadata', () => setTimeout(() => void nudge(), 700), { once: true });
    v.addEventListener('loadeddata', ok);
    v.addEventListener('error', bad);
    v.src = url;
    v.load();
  });
  if (!Number.isFinite(v.duration) || v.duration <= 0) await fixDuration(v);
  if (!v.videoWidth) {
    disposeVideo(v);
    throw new Error('This file has no video track that your browser can show. If it is an audio file, try an audio tool instead.');
  }
  return v;
}

/** MediaRecorder WebM files have no duration: seek to the end to let the browser compute it. */
async function fixDuration(v: HTMLVideoElement) {
  await new Promise<void>((res) => {
    const done = () => {
      v.removeEventListener('durationchange', check);
      v.removeEventListener('timeupdate', check);
      clearTimeout(t);
      res();
    };
    const check = () => {
      if (Number.isFinite(v.duration) && v.duration > 0) done();
    };
    const t = setTimeout(done, 8000);
    v.addEventListener('durationchange', check);
    v.addEventListener('timeupdate', check);
    v.currentTime = 1e101;
  });
  await seekTo(v, 0);
}

export function disposeVideo(v: HTMLVideoElement | null | undefined) {
  if (!v) return;
  try {
    v.pause();
    const u = v.dataset.url;
    v.removeAttribute('src');
    v.load();
    if (u) URL.revokeObjectURL(u);
  } catch {
    /* ignore */
  }
}

/** Seek and wait until the frame at `t` is ready to draw. */
export function seekTo(v: HTMLVideoElement, t: number, timeout = 5000): Promise<void> {
  const d = Number.isFinite(v.duration) ? v.duration : t;
  const target = Math.max(0, Math.min(t, Math.max(0, d - 0.001)));
  return new Promise<void>((res) => {
    if (Math.abs(v.currentTime - target) < 1e-4 && v.readyState >= 2 && !v.seeking) return res();
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      v.removeEventListener('seeked', onSeeked);
      res();
    };
    const onSeeked = () => {
      const rvfc = (v as any).requestVideoFrameCallback;
      if (rvfc && !v.paused) rvfc.call(v, () => done());
      else if (v.readyState >= 2) done();
      else v.addEventListener('canplay', done, { once: true });
    };
    const timer = setTimeout(done, timeout);
    v.addEventListener('seeked', onSeeked);
    v.currentTime = target;
  });
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface FrameTransform {
  crop?: Rect | null;
  rotate?: 0 | 90 | 180 | 270;
  flipH?: boolean;
  flipV?: boolean;
  fit?: 'stretch' | 'contain' | 'cover';
  background?: string;
}

/** Output size after crop + rotation (before scaling). */
export function transformedSize(v: { videoWidth: number; videoHeight: number }, t: FrameTransform) {
  const w = t.crop ? t.crop.w : v.videoWidth;
  const h = t.crop ? t.crop.h : v.videoHeight;
  return t.rotate === 90 || t.rotate === 270 ? { w: h, h: w } : { w, h };
}

/** Draw the current video frame onto a canvas with crop, rotation, flip and fit. */
export function drawFrame(g: CanvasRenderingContext2D, v: HTMLVideoElement, W: number, H: number, t: FrameTransform = {}) {
  const c = t.crop ?? { x: 0, y: 0, w: v.videoWidth, h: v.videoHeight };
  const rot = t.rotate ?? 0;
  const rotated = rot === 90 || rot === 270;
  const srcW = rotated ? c.h : c.w;
  const srcH = rotated ? c.w : c.h;
  let dw = W,
    dh = H;
  const fit = t.fit ?? 'stretch';
  if (fit !== 'stretch') {
    const s = fit === 'contain' ? Math.min(W / srcW, H / srcH) : Math.max(W / srcW, H / srcH);
    dw = srcW * s;
    dh = srcH * s;
  }
  g.save();
  g.fillStyle = t.background ?? '#000';
  if (fit === 'contain') g.fillRect(0, 0, W, H);
  g.translate(W / 2, H / 2);
  if (t.flipH) g.scale(-1, 1);
  if (t.flipV) g.scale(1, -1);
  g.rotate((rot * Math.PI) / 180);
  const bw = rotated ? dh : dw;
  const bh = rotated ? dw : dh;
  g.imageSmoothingQuality = 'high';
  g.drawImage(v, c.x, c.y, c.w, c.h, -bw / 2, -bh / 2, bw, bh);
  g.restore();
}

/** Even dimensions are required by most video encoders. */
export const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);

// ---------------------------------------------------------------------------
// Output formats
// ---------------------------------------------------------------------------
export interface VideoFormat {
  id: string;
  label: string;
  mime: string;
  ext: string;
}
const CANDIDATES: { id: string; label: string; ext: string; audio: string[]; video: string[] }[] = [
  {
    id: 'mp4',
    label: 'MP4 (H.264)',
    ext: 'mp4',
    audio: ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4;codecs="avc1.42E01E, mp4a.40.2"', 'video/mp4'],
    video: ['video/mp4;codecs=avc1.42E01F', 'video/mp4;codecs=avc1', 'video/mp4'],
  },
  { id: 'webm-vp9', label: 'WebM (VP9)', ext: 'webm', audio: ['video/webm;codecs=vp9,opus'], video: ['video/webm;codecs=vp9'] },
  { id: 'webm-vp8', label: 'WebM (VP8)', ext: 'webm', audio: ['video/webm;codecs=vp8,opus', 'video/webm'], video: ['video/webm;codecs=vp8', 'video/webm'] },
  { id: 'webm-av1', label: 'WebM (AV1)', ext: 'webm', audio: ['video/webm;codecs=av01,opus', 'video/webm;codecs=av1,opus'], video: ['video/webm;codecs=av01', 'video/webm;codecs=av1'] },
];
/** Formats this browser can record, best first (WebM VP9 preferred unless MP4 requested). */
export function videoFormats(withAudio = true): VideoFormat[] {
  const out: VideoFormat[] = [];
  for (const c of CANDIDATES) {
    const m = supportedMime(withAudio ? c.audio : c.video);
    if (!m) continue;
    // plain "video/mp4" may use VP9/AV1 inside MP4 in some browsers
    const label = c.id === 'mp4' && !/avc1/.test(m) ? 'MP4' : c.label;
    out.push({ id: c.id, label, mime: m, ext: c.ext });
  }
  return out;
}
export function defaultFormat(list: VideoFormat[], prefer?: string): VideoFormat | undefined {
  return list.find((f) => f.id === prefer) ?? list.find((f) => f.id === 'webm-vp9') ?? list.find((f) => f.id === 'webm-vp8') ?? list[0];
}

// ---------------------------------------------------------------------------
// WebM duration fix (MediaRecorder writes no Duration element)
// ---------------------------------------------------------------------------
function readVint(b: Uint8Array, p: number, marker: boolean) {
  const first = b[p];
  let len = 1;
  let mask = 0x80;
  while (len <= 8 && !(first & mask)) {
    len++;
    mask >>= 1;
  }
  let v = marker ? first : first & (mask - 1);
  let ones = (first & (mask - 1)) === mask - 1;
  for (let i = 1; i < len; i++) {
    v = v * 256 + b[p + i];
    if (b[p + i] !== 0xff) ones = false;
  }
  return { v, len, unknown: ones };
}
export async function fixWebmDuration(blob: Blob, seconds: number): Promise<Blob> {
  try {
    const headLen = Math.min(blob.size, 256 * 1024);
    const b = new Uint8Array(await blob.slice(0, headLen).arrayBuffer());
    if (!(b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3)) return blob;
    let p = 0;
    const ebml = readVint(b, p, true);
    const ebSize = readVint(b, p + ebml.len, false);
    p += ebml.len + ebSize.len + ebSize.v;
    const seg = readVint(b, p, true);
    if (seg.v !== 0x18538067) return blob;
    const segSize = readVint(b, p + seg.len, false);
    if (!segSize.unknown) return blob;
    p += seg.len + segSize.len;
    while (p < b.length - 8) {
      const id = readVint(b, p, true);
      const sz = readVint(b, p + id.len, false);
      const data = p + id.len + sz.len;
      if (id.v === 0x1549a966) {
        if (sz.unknown || data + sz.v > b.length) return blob;
        let scale = 1e6;
        let q = data;
        let hasDur = false;
        while (q < data + sz.v) {
          const cid = readVint(b, q, true);
          const cs = readVint(b, q + cid.len, false);
          const cd = q + cid.len + cs.len;
          if (cid.v === 0x2ad7b1) {
            scale = 0;
            for (let i = 0; i < cs.v; i++) scale = scale * 256 + b[cd + i];
          }
          if (cid.v === 0x4489) hasDur = true;
          q = cd + cs.v;
        }
        if (hasDur) return blob;
        const durEl = new Uint8Array(11);
        durEl[0] = 0x44;
        durEl[1] = 0x89;
        durEl[2] = 0x88;
        new DataView(durEl.buffer).setFloat64(3, (seconds * 1e9) / scale);
        const newSize = sz.v + durEl.length;
        const hdr = new Uint8Array(4 + 8);
        hdr.set([0x15, 0x49, 0xa9, 0x66], 0);
        hdr[4] = 0x01;
        let s = newSize;
        for (let i = 11; i >= 5; i--) {
          hdr[i] = s % 256;
          s = Math.floor(s / 256);
        }
        return new Blob([blob.slice(0, p), hdr, b.slice(data, data + sz.v), durEl, blob.slice(data + sz.v)], { type: blob.type });
      }
      if (id.v === 0x1f43b675) return blob;
      if (sz.unknown) return blob;
      p = data + sz.v;
    }
  } catch {
    /* fall through */
  }
  return blob;
}

// ---------------------------------------------------------------------------
// Re-encoding with canvas.captureStream + MediaRecorder (real time)
// ---------------------------------------------------------------------------
export interface ReencodeOptions extends FrameTransform {
  file: Blob;
  start: number;
  end: number;
  width: number;
  height: number;
  fps?: number;
  speed?: number;
  audio: boolean;
  preservePitch?: boolean;
  mime: string;
  videoBitsPerSecond?: number;
  audioBitsPerSecond?: number;
  onProgress?: (fraction: number) => void;
  signal?: AbortSignal;
  /** The canvas being recorded is appended here so the user sees a live preview. */
  previewHost?: HTMLElement;
}

export async function reencodeVideo(o: ReencodeOptions): Promise<Blob> {
  if (!canReencode()) throw new Error('Your browser cannot re-encode video (it needs MediaRecorder and canvas capture). Try a recent Chrome, Edge, Firefox or Safari.');
  const v = await loadVideo(o.file, { muted: !o.audio });
  const W = even(o.width);
  const H = even(o.height);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  canvas.style.cssText = 'max-width:100%;max-height:50vh;display:block;margin:0 auto;border-radius:10px;background:#000';
  const g = canvas.getContext('2d', { alpha: false })!;
  const fps = Math.max(1, Math.min(60, o.fps ?? 30));
  const stream = (canvas as any).captureStream(fps) as MediaStream;
  let ac: AudioContext | null = null;
  if (o.audio) {
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    ac = new AC();
    if (!(await startAudio(ac))) {
      void ac.close().catch(() => {});
      stream.getTracks().forEach((t) => t.stop());
      disposeVideo(v);
      throw new Error(NO_SOUND);
    }
    const src = ac.createMediaElementSource(v);
    const dest = ac.createMediaStreamDestination();
    src.connect(dest);
    for (const t of dest.stream.getAudioTracks()) stream.addTrack(t);
    v.muted = false;
    v.volume = 1;
  }
  const speed = o.speed ?? 1;
  v.playbackRate = speed;
  (v as any).preservesPitch = o.preservePitch !== false;
  (v as any).mozPreservesPitch = o.preservePitch !== false;
  // keep the element attached (some browsers stop decoding detached/hidden videos)
  v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0.01;pointer-events:none;z-index:-1';
  document.body.append(v);
  if (o.previewHost) o.previewHost.replaceChildren(canvas);
  const cleanup = () => {
    stream.getTracks().forEach((t) => t.stop());
    if (ac) void ac.close().catch(() => {});
    v.remove();
    disposeVideo(v);
  };
  try {
    await seekTo(v, o.start);
    drawFrame(g, v, W, H, o);
    const rec = new MediaRecorder(stream, {
      mimeType: o.mime,
      videoBitsPerSecond: o.videoBitsPerSecond,
      audioBitsPerSecond: o.audio ? (o.audioBitsPerSecond ?? 128000) : undefined,
    });
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    const stopped = new Promise<void>((r) => (rec.onstop = () => r()));
    let error: any = null;
    rec.onerror = (e: any) => (error = e?.error ?? new Error('Recording failed'));
    const span = Math.max(0.05, o.end - o.start);
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      v.pause();
      if (rec.state !== 'inactive') rec.stop();
    };
    const onAbort = () => finish();
    o.signal?.addEventListener('abort', onAbort);
    v.addEventListener('ended', finish);
    rec.start(500);
    await v.play().catch((e) => {
      throw new Error('The video could not be played for encoding: ' + (e?.message ?? e));
    });
    const rvfc = (v as any).requestVideoFrameCallback?.bind(v);
    await new Promise<void>((resolve) => {
      const step = () => {
        if (finished) return resolve();
        drawFrame(g, v, W, H, o);
        const t = v.currentTime;
        o.onProgress?.(Math.min(1, (t - o.start) / span));
        if (t >= o.end - 0.005) {
          finish();
          return resolve();
        }
        if (rvfc) rvfc(step);
        else requestAnimationFrame(step);
      };
      // also poll, in case frame callbacks stall (e.g. still images, end of stream)
      const poll = setInterval(() => {
        if (finished) {
          clearInterval(poll);
          return resolve();
        }
        if (v.currentTime >= o.end - 0.005 || v.ended) {
          drawFrame(g, v, W, H, o);
          finish();
          clearInterval(poll);
          resolve();
        }
      }, 100);
      step();
    });
    await stopped;
    o.signal?.removeEventListener('abort', onAbort);
    if (o.signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
    if (error) throw error;
    let blob = new Blob(chunks, { type: o.mime.split(';')[0] });
    if (!blob.size) throw new Error('The browser produced an empty video. Try another output format.');
    if (blob.type.includes('webm')) blob = await fixWebmDuration(blob, span / speed);
    return blob;
  } finally {
    cleanup();
  }
}

// ---------------------------------------------------------------------------
// Real-time audio capture from a video (fallback when decodeAudioData fails)
// ---------------------------------------------------------------------------
export async function captureAudioRealtime(file: Blob, onProgress?: (f: number) => void, signal?: AbortSignal): Promise<AudioBuffer> {
  const v = document.createElement('video');
  v.preload = 'auto';
  v.playsInline = true;
  const url = URL.createObjectURL(file);
  v.src = url;
  await new Promise<void>((res, rej) => {
    v.onloadedmetadata = () => res();
    v.onerror = () => rej(new Error('Your browser cannot play this file, so its audio cannot be captured either.'));
  });
  const AC = window.AudioContext || (window as any).webkitAudioContext;
  const ac = new AC();
  if (!(await startAudio(ac))) {
    void ac.close().catch(() => {});
    URL.revokeObjectURL(url);
    throw new Error(NO_SOUND);
  }
  const src = ac.createMediaElementSource(v);
  const proc = ac.createScriptProcessor(4096, 2, 2);
  const mute = ac.createGain();
  mute.gain.value = 0;
  const L: Float32Array[] = [];
  const R: Float32Array[] = [];
  let started = false;
  proc.onaudioprocess = (e) => {
    if (!started) return;
    L.push(e.inputBuffer.getChannelData(0).slice());
    R.push(e.inputBuffer.getChannelData(Math.min(1, e.inputBuffer.numberOfChannels - 1)).slice());
  };
  src.connect(proc);
  proc.connect(mute).connect(ac.destination);
  try {
    started = true;
    await v.play();
    await new Promise<void>((res) => {
      const t = setInterval(() => {
        if (Number.isFinite(v.duration)) onProgress?.(v.currentTime / v.duration);
        if (v.ended || signal?.aborted) {
          clearInterval(t);
          res();
        }
      }, 200);
    });
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
    const n = L.reduce((a, c) => a + c.length, 0);
    const l = new Float32Array(n);
    const r = new Float32Array(n);
    let o = 0;
    L.forEach((c, i) => {
      l.set(c, o);
      r.set(R[i], o);
      o += c.length;
    });
    return makeBuffer([l, r], ac.sampleRate);
  } finally {
    v.pause();
    src.disconnect();
    proc.disconnect();
    void ac.close().catch(() => {});
    URL.revokeObjectURL(url);
  }
}

/** Measure frame rate by playing briefly (uses requestVideoFrameCallback metadata). */
export async function measureFps(v: HTMLVideoElement, seconds = 1.2): Promise<number | null> {
  const rvfc = (v as any).requestVideoFrameCallback?.bind(v);
  if (!rvfc) return null;
  const wasMuted = v.muted;
  v.muted = true;
  const times: number[] = [];
  const frames: number[] = [];
  let active = true;
  const cb = (_now: number, meta: any) => {
    if (!active) return;
    times.push(meta.mediaTime);
    frames.push(meta.presentedFrames);
    rvfc(cb);
  };
  rvfc(cb);
  try {
    await v.play();
  } catch {
    return null;
  }
  await new Promise((r) => setTimeout(r, seconds * 1000));
  active = false;
  v.pause();
  v.muted = wasMuted;
  if (times.length < 5) return null;
  const deltas: number[] = [];
  for (let i = 1; i < times.length; i++) {
    const df = frames[i] - frames[i - 1];
    const dt = times[i] - times[i - 1];
    if (df === 1 && dt > 0) deltas.push(dt);
  }
  if (deltas.length < 3) return null;
  deltas.sort((a, b) => a - b);
  const med = deltas[Math.floor(deltas.length / 2)];
  return med > 0 ? 1 / med : null;
}
