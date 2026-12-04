/**
 * Optional ffmpeg.wasm engine. Loaded lazily on a user click only; the ~31 MB core is fetched once
 * from a public CDN (browser cache keeps it). Files are still processed locally.
 */
import { h, setChildren, downloadBlob, toast, formatBytes, notice } from '../../lib/ui';

const CORE = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm';
let loading: Promise<any> | null = null;
let instance: any = null;

async function fetchBlobURL(url: string, type: string, onProgress?: (f: number) => void): Promise<string> {
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`Download failed (${res.status})`);
  const total = Number(res.headers.get('content-length')) || 0;
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    got += value.length;
    if (total) onProgress?.(got / total);
  }
  return URL.createObjectURL(new Blob(chunks as BlobPart[], { type }));
}

export function ffmpegAvailable(): boolean {
  return typeof WebAssembly === 'object' && typeof Worker !== 'undefined';
}

/** Load (once) and return an FFmpeg instance. */
export function loadFfmpeg(onProgress?: (f: number) => void): Promise<any> {
  if (instance) return Promise.resolve(instance);
  if (!loading)
    loading = (async () => {
      if (!ffmpegAvailable()) throw new Error('Your browser does not support WebAssembly workers, which the ffmpeg engine needs.');
      const { FFmpeg } = await import('@ffmpeg/ffmpeg');
      const ff = new FFmpeg();
      let jsP = 0;
      let wasmP = 0;
      const report = () => onProgress?.(jsP * 0.02 + wasmP * 0.98);
      const [coreURL, wasmURL] = await Promise.all([
        fetchBlobURL(`${CORE}/ffmpeg-core.js`, 'text/javascript', (f) => ((jsP = f), report())),
        fetchBlobURL(`${CORE}/ffmpeg-core.wasm`, 'application/wasm', (f) => ((wasmP = f), report())),
      ]);
      await ff.load({ coreURL, wasmURL });
      instance = ff;
      return ff;
    })().catch((e) => {
      loading = null;
      throw e;
    });
  return loading;
}

export function ffmpegNotice(): HTMLElement {
  return h(
    'div',
    { class: 'tk-hint' },
    'The optional ffmpeg engine (about 31 MB) is downloaded once from the jsDelivr CDN the first time you use it. Your files are still processed on your device.',
  );
}

export interface FfmpegJob {
  button?: HTMLButtonElement;
  /** Shows status text while running. */
  status?: HTMLElement;
  signal?: AbortSignal;
  input: { name: string; data: Blob };
  args: string[];
  output: string;
  /** If set, the result is downloaded with this name. */
  downloadName?: string;
  mime: string;
  /** Rethrow errors instead of showing them (for callers with their own error UI). */
  throwOnError?: boolean;
  /** Receives status text ("Downloading ffmpeg… 40%", "Processing… 10%"). */
  onLabel?: (text: string) => void;
}

/** Run one ffmpeg command on one input file. Returns the output blob (or null on failure; errors are shown to the user). */
export async function runFfmpeg(job: FfmpegJob): Promise<Blob | null> {
  const btn = job.button;
  const prev = btn ? [...btn.childNodes] : [];
  const label = (t: string) => {
    if (btn) setChildren(btn, h('span', { class: 'spinner', style: 'width:14px;height:14px' }), h('span', null, t));
    if (job.status) setChildren(job.status, h('div', { class: 'tk-hint' }, t));
    job.onLabel?.(t);
  };
  if (btn) btn.disabled = true;
  let ff: any = null;
  const onProg = ({ progress }: { progress: number }) => {
    if (progress >= 0 && progress <= 1) label(`Processing… ${Math.round(progress * 100)}%`);
  };
  const logs: string[] = [];
  const onLog = ({ message }: { message: string }) => {
    logs.push(message);
    if (logs.length > 40) logs.shift();
  };
  try {
    label('Loading ffmpeg…');
    ff = await loadFfmpeg((f) => label(`Downloading ffmpeg… ${Math.round(f * 100)}%`));
    if (job.signal?.aborted) return null;
    ff.on('progress', onProg);
    ff.on('log', onLog);
    label('Processing…');
    await ff.writeFile(job.input.name, new Uint8Array(await job.input.data.arrayBuffer()));
    const code = await ff.exec(job.args);
    if (code !== 0) throw new Error('ffmpeg could not process this file.\n' + logs.slice(-6).join('\n'));
    const data = await ff.readFile(job.output);
    const blob = new Blob([data as Uint8Array<ArrayBuffer>], { type: job.mime });
    try {
      await ff.deleteFile(job.input.name);
      await ff.deleteFile(job.output);
    } catch {
      /* ignore */
    }
    if (job.downloadName) {
      downloadBlob(blob, job.downloadName);
      toast(`Saved ${job.downloadName} (${formatBytes(blob.size)})`);
    }
    if (job.status) setChildren(job.status);
    return blob;
  } catch (e: any) {
    console.warn(e);
    const msg = /fetch|network|download/i.test(String(e?.message))
      ? 'Could not download the ffmpeg engine. Check your internet connection and try again.'
      : (e?.message ?? String(e));
    if (job.throwOnError) throw new Error(msg);
    if (job.status) setChildren(job.status, notice(msg, 'error'));
    else toast(msg.split('\n')[0], 'error', 6000);
    return null;
  } finally {
    ff?.off?.('progress', onProg);
    ff?.off?.('log', onLog);
    if (btn) {
      btn.disabled = false;
      btn.replaceChildren(...prev);
    }
  }
}
