/**
 * Media group: microphone / camera / screen capture helpers, level meter, MediaRecorder wrapper,
 * and a list of recorded takes.
 */
import { h, button, busy, notice, select, setChildren, downloadBlob, formatBytes, toast, icon, type SelectOption } from '../../lib/ui';
import { audioCtx, decodeAudioFile, encodeMp3, encodeWav, extForMime, fmtTime } from './_audio';
import { fixWebmDuration } from './_video';

export const hasGetUserMedia = () => !!navigator.mediaDevices?.getUserMedia;
export const hasDisplayMedia = () => !!navigator.mediaDevices?.getDisplayMedia;

/** Turn getUserMedia/getDisplayMedia errors into friendly sentences. */
export function mediaError(e: any, what: 'microphone' | 'camera' | 'screen' | 'camera and microphone'): string {
  const n = e?.name ?? '';
  if (!window.isSecureContext) return `Access to the ${what} needs a secure (https) page.`;
  if (n === 'NotAllowedError' || n === 'PermissionDeniedError')
    return what === 'screen'
      ? 'Screen sharing was cancelled or blocked. Click Start again and choose a screen, window or tab.'
      : `Permission to use the ${what} was denied. Click the camera/microphone icon in the address bar to allow it, then try again.`;
  if (n === 'NotFoundError' || n === 'DevicesNotFoundError') return `No ${what} was found. Connect one and try again.`;
  if (n === 'NotReadableError' || n === 'TrackStartError') return `The ${what} is in use by another app or could not be started. Close other apps that use it and try again.`;
  if (n === 'OverconstrainedError') return `The selected ${what} does not support the requested settings. Try a lower resolution or another device.`;
  if (n === 'AbortError') return `Starting the ${what} was interrupted. Please try again.`;
  return `Could not start the ${what}: ${e?.message ?? e}`;
}

export function stopStream(s: MediaStream | null | undefined) {
  s?.getTracks().forEach((t) => t.stop());
}

export function unsupportedNotice(feature: string): HTMLElement {
  return notice(`Your browser does not support ${feature}. Please use a recent version of Chrome, Edge, Firefox or Safari${feature.includes('screen') ? ' on a desktop computer (mobile browsers cannot record the screen)' : ''}.`, 'error');
}

/** <select> of input devices; labels appear after permission is granted. */
export function deviceSelect(kind: 'audioinput' | 'videoinput', onChange?: (id: string) => void) {
  const el = select([{ value: '', label: kind === 'audioinput' ? 'Default microphone' : 'Default camera' }], { onChange: (v) => onChange?.(v) });
  async function refresh() {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const list = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === kind);
      const opts: SelectOption[] = [{ value: '', label: kind === 'audioinput' ? 'Default microphone' : 'Default camera' }];
      list.forEach((d, i) => d.deviceId && d.deviceId !== 'default' && opts.push({ value: d.deviceId, label: d.label || `${kind === 'audioinput' ? 'Microphone' : 'Camera'} ${i + 1}` }));
      const cur = el.value;
      setChildren(el);
      for (const o of opts) {
        const { value, label } = typeof o === 'string' ? { value: o, label: o } : o;
        el.append(h('option', { value }, label));
      }
      el.value = opts.some((o) => (typeof o === 'string' ? o : o.value) === cur) ? cur : '';
    } catch {
      /* ignore */
    }
  }
  navigator.mediaDevices?.addEventListener?.('devicechange', refresh);
  void refresh();
  return { el, refresh, value: () => el.value };
}

/** Live level meter + scrolling level history for an audio stream. */
export class LevelMeter {
  el: HTMLElement;
  private bar: HTMLDivElement;
  private peakTick: HTMLElement;
  private label: HTMLElement;
  private hist: HTMLCanvasElement;
  private analyser: AnalyserNode | null = null;
  private src: MediaStreamAudioSourceNode | null = null;
  private raf = 0;
  private peakHold = 0;
  private peakAt = 0;
  private history: number[] = [];
  /** Latest values (dBFS). */
  rmsDb = -Infinity;
  peakDb = -Infinity;
  maxPeakDb = -Infinity;
  constructor(o: { history?: boolean } = {}) {
    this.bar = h('div');
    this.peakTick = h('i');
    this.label = h('span', { class: 'mx-sub', style: 'font-family:var(--mono);min-width:92px;text-align:right' }, '−∞ dB');
    this.hist = h('canvas', { style: 'width:100%;height:64px;display:block;border-radius:10px;background:var(--surface-2);border:1.5px solid transparent' });
    this.el = h(
      'div',
      { class: 'tk-col', style: 'gap:8px' },
      o.history !== false ? this.hist : null,
      h('div', { class: 'tk-row', style: 'flex-wrap:nowrap' }, h('div', { class: 'mx-meter', style: 'flex:1' }, this.bar, this.peakTick), this.label),
    );
  }
  attach(stream: MediaStream) {
    this.detach();
    const ac = audioCtx();
    this.src = ac.createMediaStreamSource(stream);
    this.analyser = ac.createAnalyser();
    this.analyser.fftSize = 2048;
    this.src.connect(this.analyser);
    this.maxPeakDb = -Infinity;
    const buf = new Float32Array(this.analyser.fftSize);
    const loop = () => {
      if (!this.analyser) return;
      this.analyser.getFloatTimeDomainData(buf);
      let pk = 0;
      let sq = 0;
      for (let i = 0; i < buf.length; i++) {
        const v = Math.abs(buf[i]);
        if (v > pk) pk = v;
        sq += buf[i] * buf[i];
      }
      const rms = Math.sqrt(sq / buf.length);
      this.rmsDb = rms > 0 ? 20 * Math.log10(rms) : -Infinity;
      this.peakDb = pk > 0 ? 20 * Math.log10(pk) : -Infinity;
      if (this.peakDb > this.maxPeakDb) this.maxPeakDb = this.peakDb;
      const pos = (db: number) => Math.max(0, Math.min(100, ((db + 60) / 60) * 100));
      const now = performance.now();
      if (pos(this.peakDb) >= this.peakHold || now - this.peakAt > 1200) {
        this.peakHold = pos(this.peakDb);
        this.peakAt = now;
      }
      const w = pos(this.peakDb);
      this.bar.style.width = w + '%';
      this.bar.style.setProperty('--mx-w', w > 0 ? `${(100 / w) * 100}%` : '100%');
      this.peakTick.style.left = this.peakHold + '%';
      this.label.textContent = Number.isFinite(this.peakDb) ? `${this.peakDb.toFixed(1)} dBFS` : '−∞ dB';
      this.history.push(rms);
      if (this.history.length > 300) this.history.shift();
      this.drawHistory();
      this.raf = requestAnimationFrame(loop);
    };
    loop();
  }
  private drawHistory() {
    const c = this.hist;
    if (!c.isConnected) return;
    const r = c.getBoundingClientRect();
    if (r.width < 10) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (c.width !== Math.round(r.width * dpr)) c.width = Math.round(r.width * dpr);
    if (c.height !== Math.round(r.height * dpr)) c.height = Math.round(r.height * dpr);
    const g = c.getContext('2d')!;
    g.clearRect(0, 0, c.width, c.height);
    g.fillStyle = getComputedStyle(document.getElementById('tool-root') ?? document.documentElement).getPropertyValue('--cat').trim() || '#6d5efc';
    const n = 300;
    const bw = c.width / n;
    const off = n - this.history.length;
    this.history.forEach((v, i) => {
      const db = v > 0 ? 20 * Math.log10(v) : -90;
      const hh = Math.max(dpr, ((db + 60) / 60) * c.height);
      g.fillRect((off + i) * bw, (c.height - hh) / 2, Math.max(1, bw - dpr * 0.5), hh);
    });
  }
  detach() {
    cancelAnimationFrame(this.raf);
    this.src?.disconnect();
    this.src = null;
    this.analyser = null;
    this.bar.style.width = '0';
    this.peakTick.style.left = '0';
    this.label.textContent = '−∞ dB';
  }
  reset() {
    this.history = [];
    this.drawHistory();
  }
}

/** MediaRecorder with pause-aware timer. */
export class Recorder {
  rec: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private t0 = 0;
  private acc = 0;
  state: 'idle' | 'recording' | 'paused' = 'idle';
  mime = '';
  start(stream: MediaStream, mime: string | null, o: MediaRecorderOptions = {}) {
    this.chunks = [];
    this.rec = new MediaRecorder(stream, { ...o, ...(mime ? { mimeType: mime } : {}) });
    this.mime = this.rec.mimeType || mime || '';
    this.rec.ondataavailable = (e) => e.data.size && this.chunks.push(e.data);
    this.rec.start(1000);
    this.t0 = performance.now();
    this.acc = 0;
    this.state = 'recording';
  }
  get elapsed() {
    return (this.acc + (this.state === 'recording' ? performance.now() - this.t0 : 0)) / 1000;
  }
  pause() {
    if (this.state !== 'recording' || !this.rec) return;
    this.rec.pause();
    this.acc += performance.now() - this.t0;
    this.state = 'paused';
  }
  resume() {
    if (this.state !== 'paused' || !this.rec) return;
    this.rec.resume();
    this.t0 = performance.now();
    this.state = 'recording';
  }
  async stop(): Promise<{ blob: Blob; seconds: number } | null> {
    const r = this.rec;
    if (!r || this.state === 'idle') return null;
    const seconds = this.elapsed;
    this.state = 'idle';
    await new Promise<void>((res) => {
      r.onstop = () => res();
      if (r.state !== 'inactive') r.stop();
      else res();
    });
    this.rec = null;
    const type = (this.mime || this.chunks[0]?.type || 'video/webm').split(';')[0];
    let blob = new Blob(this.chunks, { type });
    if (type.includes('webm')) blob = await fixWebmDuration(blob, seconds);
    return { blob, seconds };
  }
}

/** List of recordings with preview, size and downloads. */
export function takesList(o: { kind: 'audio' | 'video'; baseName: string; signal: AbortSignal; empty?: string }) {
  const el = h('div', { class: 'mx-takes' });
  const empty = h('div', { class: 'tk-hint' }, o.empty ?? 'Your recordings will appear here.');
  el.append(empty);
  const urls: string[] = [];
  o.signal.addEventListener('abort', () => urls.forEach((u) => URL.revokeObjectURL(u)));
  let n = 0;
  function add(blob: Blob, seconds: number, extra?: string) {
    n++;
    empty.remove();
    const url = URL.createObjectURL(blob);
    urls.push(url);
    const stamp = new Date();
    const name = `${o.baseName}-${stamp.getFullYear()}${String(stamp.getMonth() + 1).padStart(2, '0')}${String(stamp.getDate()).padStart(2, '0')}-${String(stamp.getHours()).padStart(2, '0')}${String(stamp.getMinutes()).padStart(2, '0')}${String(stamp.getSeconds()).padStart(2, '0')}`;
    const ext = extForMime(blob.type || (o.kind === 'audio' ? 'audio/webm' : 'video/webm'));
    const media =
      o.kind === 'audio'
        ? h('audio', { controls: true, src: url, preload: 'metadata', style: 'width:100%' })
        : h('video', { controls: true, src: url, preload: 'metadata', playsInline: true, style: 'width:100%;max-height:360px;background:#000;border-radius:10px' });
    const actions: HTMLElement[] = [button(ext.toUpperCase(), { size: 'sm', variant: 'primary', icon: 'download', onClick: () => downloadBlob(blob, `${name}.${ext}`) })];
    if (o.kind === 'audio') {
      const conv = (fmt: 'wav' | 'mp3') => {
        const b = button(fmt.toUpperCase(), {
          size: 'sm',
          icon: 'download',
          onClick: () =>
            busy(b, async () => {
              try {
                const buf = await decodeAudioFile(blob, 'the recording');
                const out = fmt === 'wav' ? encodeWav(buf) : await encodeMp3(buf, 192, { signal: o.signal });
                downloadBlob(out, `${name}.${fmt}`);
              } catch (e: any) {
                toast(e?.message ?? String(e), 'error', 5000);
              }
            }, 'Converting…'),
        });
        return b;
      };
      actions.push(conv('wav'), conv('mp3'));
    }
    const item = h(
      'div',
      { class: 'mx-take' },
      h('div', { class: 'tk-col', style: 'gap:6px' }, h('div', { class: 'mx-take-title' }, `Take ${n} · ${fmtTime(seconds, 1)} · ${formatBytes(blob.size)}${extra ? ' · ' + extra : ''}`), media),
      h('div', { class: 'tk-col', style: 'gap:6px;align-items:stretch' }, actions, button('', { size: 'sm', variant: 'ghost', icon: 'trash', title: 'Delete', onClick: () => { item.remove(); URL.revokeObjectURL(url); if (!el.children.length) el.append(empty); } })),
    );
    el.prepend(item);
  }
  return { el, add };
}

/** Big timer + record state label. */
export function recTimer() {
  const time = h('span', { class: 'mx-time big' }, '0:00.0');
  const dot = h('span', { class: 'mx-rec-dot', hidden: true });
  const label = h('span', { class: 'mx-sub' }, 'Ready');
  const el = h('div', { class: 'tk-row', style: 'gap:12px;align-items:center' }, dot, time, label);
  return {
    el,
    set(seconds: number, state: 'idle' | 'recording' | 'paused' | string) {
      time.textContent = fmtTime(seconds, 1);
      dot.hidden = state !== 'recording';
      label.textContent = state === 'recording' ? 'Recording' : state === 'paused' ? 'Paused' : state === 'idle' ? 'Ready' : state;
    },
  };
}

export { icon };
