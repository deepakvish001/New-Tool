/**
 * Shared runtime for the AI tools: worker lifecycle, download progress, cancel, WebGPU/CPU choice,
 * a consistent status panel and small image helpers. Nothing is downloaded until a job starts.
 */
import {
  h,
  row,
  panel,
  button,
  busy,
  checkbox,
  notice,
  progressBar,
  setChildren,
  dropzone,
  loadImage,
  imageToCanvas,
  baseName,
  type Child,
} from '../../lib/ui';
import type { ToolContext } from '../types';

export interface ModelSpec {
  task: string;
  id: string;
  /** Short human name, e.g. "MODNet". */
  name: string;
  /** Weights used on the processor (WebAssembly). */
  dtype: any;
  /** Download size in MB for the CPU weights. */
  mb: number;
  /** Optional WebGPU variant. */
  gpu?: { dtype: any; mb: number; f16?: boolean };
}

export interface PixelData {
  data: Uint8ClampedArray;
  width: number;
  height: number;
  channels: number;
}

export class AiCancelled extends Error {
  constructor() {
    super('Cancelled.');
  }
}

// ---------------------------------------------------------------------------
// Device support
// ---------------------------------------------------------------------------
let gpuInfo: Promise<{ ok: boolean; f16: boolean }> | null = null;
function detectGpu() {
  gpuInfo ??= (async () => {
    try {
      const gpu = (navigator as any).gpu;
      const adapter = await gpu?.requestAdapter?.();
      return { ok: !!adapter, f16: !!adapter?.features?.has('shader-f16') };
    } catch {
      return { ok: false, f16: false };
    }
  })();
  return gpuInfo;
}

async function isCached(ids: string[]): Promise<boolean> {
  try {
    if (!(await caches.has('transformers-cache'))) return false;
    const keys = await (await caches.open('transformers-cache')).keys();
    return ids.every((id) => keys.some((k) => k.url.includes('/' + id + '/') && k.url.includes('.onnx')));
  } catch {
    return false;
  }
}

function friendly(message: string): string {
  if (/(Error \(|HTTP )429|English-only model/i.test(message))
    return 'The model server is busy and asked us to slow down. Wait a minute and try again; files that already arrived are kept.';
  if (/fetch|network|load failed|HTTP 5|HTTP 4|Could not locate|Unauthorized|trying to load file/i.test(message))
    return 'The AI model could not be downloaded. Check your internet connection (or an ad blocker or firewall that blocks huggingface.co or cdn.jsdelivr.net) and try again.';
  if (/memory|alloc|out of bounds|OrtRun|bad_alloc|Aborted/i.test(message))
    return 'The model ran out of memory on this device. Close other tabs, try a smaller file, or choose a smaller model.';
  return message.length > 300 ? message.slice(0, 300) + '…' : message;
}

// ---------------------------------------------------------------------------
// Runner
// ---------------------------------------------------------------------------
type Pending = {
  resolve: (v: any) => void;
  reject: (e: Error) => void;
  onPartial?: (t: string) => void;
  mb: number;
  name: string;
};

export interface RunOptions {
  options?: Record<string, any>;
  onPartial?: (text: string) => void;
}

export interface AiRunner {
  el: HTMLElement;
  /** Update the size text after a different model was picked. */
  refresh(): void;
  /** Run a pipeline. Call inside job(). */
  run(spec: ModelSpec, args: any[], o?: RunOptions): Promise<any>;
  faces(images: PixelData[], threshold: number): Promise<{ score: number; x: number; y: number; w: number; h: number }[][]>;
  progress(fraction: number | null, label?: string): void;
  /** Wraps a user action: busy button, progress, cancel, readable errors. */
  job<T>(btn: HTMLButtonElement, fn: () => Promise<T>): Promise<T | undefined>;
  readonly running: boolean;
}

export function createAi(
  ctx: ToolContext,
  cfg: { models: () => ModelSpec[]; keeps: string; extra?: Child },
): AiRunner {
  let worker: Worker | null = null;
  let seq = 0;
  let running = false;
  let gpu = { ok: false, f16: false };
  let gpuBroken = false;
  const pending = new Map<number, Pending>();

  const info = h('div', { class: 'tk-hint' });
  const bar = progressBar();
  const label = h('div', { class: 'tk-hint', 'aria-live': 'polite' });
  const cancelBtn = button('Cancel', { size: 'sm', variant: 'ghost', icon: 'x', onClick: () => stop() });
  const progressRow = h('div', { class: 'tk-col', style: 'gap:6px' }, bar, row(label, cancelBtn));
  progressRow.hidden = true;
  const errors = h('div');
  const gpuCheck = checkbox('Try the graphics card (WebGPU, faster on some devices)', { checked: false, onChange: () => refresh() });
  gpuCheck.hidden = true;
  const el = panel(null, info, gpuCheck, cfg.extra, progressRow, errors);

  const choice = (s: ModelSpec) => {
    const useGpu = !!s.gpu && gpu.ok && !gpuBroken && gpuCheck.input.checked && (!s.gpu.f16 || gpu.f16);
    return useGpu
      ? { device: 'webgpu' as const, dtype: s.gpu!.dtype, mb: s.gpu!.mb }
      : { device: 'wasm' as const, dtype: s.dtype, mb: s.mb };
  };

  let refreshSeq = 0;
  async function refresh() {
    const my = ++refreshSeq;
    const models = cfg.models();
    gpuCheck.hidden = !(gpu.ok && !gpuBroken && models.some((m) => m.gpu && (!m.gpu.f16 || gpu.f16)));
    const mb = models.reduce((s, m) => s + choice(m).mb, 0);
    const cached = await isCached(models.map((m) => m.id));
    if (my !== refreshSeq) return;
    const links = models.flatMap((m, i) => [
      i ? ', ' : '',
      h('a', { href: 'https://huggingface.co/' + m.id, target: '_blank', rel: 'noopener noreferrer' }, m.name),
    ]);
    const size = mb < 1 ? 'under 1 MB' : `about ${Math.round(mb)} MB`;
    setChildren(
      info,
      `Runs on your device: this tool never uploads ${cfg.keeps}. `,
      models.length
        ? cached
          ? 'The model is already saved in this browser. '
          : `The first run downloads the model (${size}, plus a 5 MB engine) from huggingface.co and cdn.jsdelivr.net; it is then kept in this browser. `
        : '',
      models.length ? ['Model: ', links, '.'] : null,
    );
  }

  function progress(f: number | null, text?: string) {
    if (!running) return;
    bar.set(f);
    if (text !== undefined) label.textContent = text;
  }

  function ensureWorker(): Worker {
    if (worker) return worker;
    if (typeof Worker === 'undefined' || typeof WebAssembly === 'undefined')
      throw new Error('This browser is too old to run AI models. Please use a recent version of Chrome, Edge, Firefox or Safari.');
    worker = new Worker(new URL('./_ai-worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e) => {
      const m = e.data;
      const p = pending.get(m.id);
      if (!p) return;
      if (m.type === 'download') {
        const total = Math.max(m.total, p.mb * 1e6);
        const f = total ? Math.min(1, m.loaded / total) : null;
        progress(
          f,
          f !== null && f >= 0.995
            ? `Starting ${p.name}…`
            : `Loading ${p.name}: ${(m.loaded / 1e6).toFixed(0)} of ${(total / 1e6).toFixed(0)} MB`,
        );
      } else if (m.type === 'ready') progress(null, 'Working…');
      else if (m.type === 'partial') p.onPartial?.(m.text);
      else if (m.type === 'done') {
        pending.delete(m.id);
        p.resolve(m.out);
      } else if (m.type === 'error') {
        pending.delete(m.id);
        p.reject(new Error(m.message));
      }
    };
    worker.onerror = (e) => {
      e.preventDefault?.();
      kill(new Error(e.message || 'The AI engine could not start in this browser.'));
    };
    return worker;
  }

  function kill(reason: Error) {
    worker?.terminate();
    worker = null;
    const all = [...pending.values()];
    pending.clear();
    all.forEach((p) => p.reject(reason));
  }
  let cancelled = false;
  function stop() {
    cancelled = true;
    kill(new AiCancelled());
  }

  function post(msg: any, p: Omit<Pending, 'resolve' | 'reject'>): Promise<any> {
    if (cancelled) return Promise.reject(new AiCancelled());
    return new Promise((resolve, reject) => {
      const id = ++seq;
      pending.set(id, { ...p, resolve, reject });
      try {
        ensureWorker().postMessage({ ...msg, id });
      } catch (e: any) {
        pending.delete(id);
        reject(e);
      }
    });
  }

  async function run(spec: ModelSpec, args: any[], o: RunOptions = {}): Promise<any> {
    const c = choice(spec);
    const msg = {
      op: 'pipeline',
      task: spec.task,
      model: spec.id,
      args,
      options: o.options ?? {},
      stream: !!o.onPartial,
    };
    const p = { mb: c.mb, name: spec.name, onPartial: o.onPartial };
    try {
      return await post({ ...msg, dtype: c.dtype, device: c.device }, p);
    } catch (e) {
      if (e instanceof AiCancelled || c.device !== 'webgpu') throw e;
      // Graphics driver problems are common: retry once on the processor.
      console.warn('WebGPU failed, using the CPU instead:', e);
      gpuBroken = true;
      kill(new Error('Restarting on the processor.'));
      void refresh();
      progress(null, 'The graphics card could not run this model. Trying the processor…');
      return post({ ...msg, dtype: spec.dtype, device: 'wasm' }, { ...p, mb: spec.mb });
    }
  }

  async function job<T>(btn: HTMLButtonElement, fn: () => Promise<T>): Promise<T | undefined> {
    if (running) return undefined;
    running = true;
    cancelled = false;
    setChildren(errors);
    progressRow.hidden = false;
    progress(null, 'Preparing…');
    try {
      return await busy(btn, fn);
    } catch (e: any) {
      if (ctx.signal.aborted) return undefined;
      if (e instanceof AiCancelled) setChildren(errors, notice('Cancelled. Nothing was changed.', 'info'));
      else {
        console.warn('AI tool:', e);
        setChildren(errors, notice(friendly(String(e?.message ?? e)), 'error'));
      }
      return undefined;
    } finally {
      running = false;
      progressRow.hidden = true;
      void refresh();
    }
  }

  ctx.signal.addEventListener('abort', () => {
    cancelled = true;
    kill(new AiCancelled());
  });
  void refresh();
  void detectGpu().then((g) => {
    gpu = g;
    if (g.ok) void refresh();
  });

  return {
    el,
    refresh: () => void refresh(),
    run,
    faces: (images, threshold) => post({ op: 'faces', images, threshold }, { mb: 0.23, name: 'YuNet' }),
    progress,
    job,
    get running() {
      return running;
    },
  };
}

// ---------------------------------------------------------------------------
// Image helpers
// ---------------------------------------------------------------------------
export const IMAGE_ACCEPT = 'image/*';

/** Canvas -> model input (RGBA pixels). Scales down so the longest edge is at most maxEdge. */
export function toInput(src: HTMLCanvasElement, maxEdge = Infinity) {
  const s = Math.min(1, maxEdge / Math.max(src.width, src.height));
  const c = s < 1 ? scaled(src, src.width * s, src.height * s) : src;
  const d = c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, c.width, c.height);
  return { kind: 'image', data: d.data, width: d.width, height: d.height, channels: 4 };
}

export function scaled(src: CanvasImageSource, w: number, hgt: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(hgt));
  const g = c.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

/**
 * Draw an image blurred into a rectangle. Safari has no canvas filter, so there the picture is
 * averaged down to a small copy and enlarged again, which looks much the same.
 */
export function drawBlurred(g: CanvasRenderingContext2D, src: HTMLCanvasElement, r: number, x: number, y: number, w: number, hgt: number) {
  if (typeof g.filter === 'string') {
    g.filter = `blur(${r}px)`;
    g.drawImage(src, x, y, w, hgt);
    g.filter = 'none';
    return;
  }
  const k = Math.min(1, 1 / Math.max(1, r * 1.2));
  const tw = Math.max(2, w * k);
  const th = Math.max(2, hgt * k);
  let c = src;
  while (c.width > tw * 2 || c.height > th * 2) c = scaled(c, Math.max(tw, c.width / 2), Math.max(th, c.height / 2));
  c = scaled(c, tw, th);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(c, x, y, w, hgt);
}

/** Load a photo and cap very large ones so canvas limits are not hit. */
export async function fileToCanvas(file: File, maxEdge = 6000): Promise<HTMLCanvasElement> {
  const img = await loadImage(file);
  const w = img.naturalWidth || 1024;
  const hgt = img.naturalHeight || 1024;
  const s = Math.min(1, maxEdge / Math.max(w, hgt));
  const c = imageToCanvas(img, Math.round(w * s), Math.round(hgt * s));
  URL.revokeObjectURL(img.src);
  // Remember the size of the file itself for tools that report it.
  c.dataset.fileWidth = String(w);
  c.dataset.fileHeight = String(hgt);
  return c;
}

/** Flatten transparency on white: models only see colour. */
export function onWhite(src: HTMLCanvasElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(src, 0, 0);
  return c;
}

/** Single-image loader with drop zone. onImage gets the decoded photo. */
export function imageInput(ctx: ToolContext, onImage: (c: HTMLCanvasElement, name: string) => void, hint?: string) {
  const err = h('div');
  const dz = dropzone({
    accept: IMAGE_ACCEPT,
    ctx,
    label: 'Drop a photo here, or click to choose',
    hint: hint ?? 'JPG, PNG or WebP. The photo stays on your device.',
    onFiles: async ([f]) => {
      if (!f) return;
      setChildren(err);
      try {
        const c = await fileToCanvas(f);
        dz.classList.add('compact');
        onImage(c, baseName(f.name));
      } catch (e: any) {
        setChildren(err, notice(e?.message ?? 'Could not open this image.', 'error'));
      }
    },
  });
  return h('div', { class: 'tk-col' }, dz, err);
}

// ---------------------------------------------------------------------------
// Small display helpers
// ---------------------------------------------------------------------------
/** Labelled horizontal score bar (0..1). */
export function scoreBar(label: Child, score: number, color = 'var(--accent)'): HTMLElement {
  const p = Math.max(0, Math.min(1, score));
  return h(
    'div',
    { style: 'display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 12px;align-items:center' },
    h('div', { style: 'overflow-wrap:anywhere' }, label),
    h('strong', { style: 'font-variant-numeric:tabular-nums' }, (p * 100).toFixed(p >= 0.0995 ? 0 : 1) + '%'),
    h(
      'div',
      { style: 'grid-column:1/-1;height:6px;border-radius:99px;background:var(--border);overflow:hidden' },
      h('div', { style: `height:100%;border-radius:99px;width:${(p * 100).toFixed(1)}%;background:${color}` }),
    ),
  );
}

export const csvCell = (v: unknown) => {
  let s = String(v ?? '');
  // Text from strangers could be read as a spreadsheet formula.
  if (typeof v === 'string' && /^[=+\-@\t]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};
export const toCsv = (rows: unknown[][]) => '\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n');

/** Split text into sentences, keeping it readable for Hindi and CJK too. */
export function sentences(text: string): string[] {
  const Seg = (Intl as any).Segmenter;
  const parts: string[] = Seg
    ? [...new Seg(undefined, { granularity: 'sentence' }).segment(text)].map((s: any) => s.segment)
    : (text.match(/[^.!?।。！？]+[.!?।。！？]*\s*/g) ?? [text]);
  // Some engines do not break after the Devanagari danda.
  return parts
    .flatMap((p) => p.split(/(?<=[।॥])\s+/))
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Group sentences into passages of at most max characters. */
export function passages(text: string, max: number, overlap = 0): string[] {
  const list = sentences(text).flatMap((s) => {
    if (s.length <= max) return [s];
    const out: string[] = [];
    let rest = s;
    while (rest.length > max) {
      let cut = rest.lastIndexOf(' ', max);
      if (cut < max / 2) cut = max;
      out.push(rest.slice(0, cut).trim());
      rest = rest.slice(cut).trim();
    }
    if (rest) out.push(rest);
    return out;
  });
  const out: string[] = [];
  let cur: string[] = [];
  let len = 0;
  for (const s of list) {
    if (cur.length && len + s.length + 1 > max) {
      out.push(cur.join(' '));
      const keep: string[] = [];
      let k = 0;
      while (cur.length && k + cur[cur.length - 1].length <= overlap) {
        const x = cur.pop()!;
        keep.unshift(x);
        k += x.length + 1;
      }
      cur = keep;
      len = k;
    }
    cur.push(s);
    len += s.length + 1;
  }
  if (cur.length) out.push(cur.join(' '));
  return out;
}
