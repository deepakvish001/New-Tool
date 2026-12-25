/**
 * pdf.js setup shared by every PDF tool: worker, standard fonts, CMaps and wasm
 * decoders are all served from our own build (no CDN), so rendering works offline.
 */
// The "legacy" build brings its own copies of very new JavaScript features (Map.getOrInsertComputed,
// Math.sumPrecise and others). Without them every PDF tool fails on phones that are not fully up to date.
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import { canvasFits } from '../../lib/ui';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';

// Phones from before spring 2024 (Safari 17.3, Chrome 118) also lack three functions that the legacy build expects.
// They are added here and, before the worker's own code runs, in the worker.
const COMPAT = `
Promise.withResolvers ??= function () { let resolve, reject; const promise = new this((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; };
AbortSignal.any ??= function (list) { const c = new AbortController(); for (const s of list) { if (s.aborted) { c.abort(s.reason); break; } s.addEventListener('abort', () => c.abort(s.reason), { once: true, signal: c.signal }); } return c.signal; };
ArrayBuffer.prototype.transferToFixedLength ??= function (n = this.byteLength) { const out = new Uint8Array(n); out.set(new Uint8Array(this, 0, Math.min(n, this.byteLength))); return out.buffer; };`;
const moduleUrl = (code: string) => URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
if ('withResolvers' in Promise && 'any' in AbortSignal && 'transferToFixedLength' in ArrayBuffer.prototype) pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
else {
  const compat = document.createElement('script');
  compat.textContent = COMPAT;
  document.head.append(compat);
  const full = new URL(workerUrl, location.href).href;
  pdfjs.GlobalWorkerOptions.workerSrc = moduleUrl(`import "${moduleUrl(COMPAT)}";import "${full}";export * from "${full}";`);
}

export { pdfjs };
export type { PDFDocumentProxy, PDFPageProxy };

// Font / CMap / wasm files that pdf.js fetches on demand. Vite turns each into a URL.
const ASSETS = import.meta.glob(
  [
    '../../../node_modules/pdfjs-dist/standard_fonts/*.{pfb,ttf}',
    '../../../node_modules/pdfjs-dist/cmaps/*.bcmap',
    '../../../node_modules/pdfjs-dist/wasm/*.{wasm,js}',
  ],
  { query: '?url', import: 'default', eager: true },
) as Record<string, string>;

const assetIndex = new Map<string, string>();
for (const [path, url] of Object.entries(ASSETS)) {
  const m = /pdfjs-dist\/(standard_fonts|cmaps|wasm)\/([^/]+)$/.exec(path);
  if (m) assetIndex.set(`${m[1]}/${m[2]}`, url);
}

/** Serves pdf.js binary data (fonts, cmaps, wasm) from bundled asset URLs. */
class BundledDataFactory {
  constructor(_o: unknown) {}
  async fetch({ kind, filename }: { kind: string; filename: string }): Promise<Uint8Array> {
    const dir = kind === 'cMapUrl' ? 'cmaps' : kind === 'standardFontDataUrl' ? 'standard_fonts' : 'wasm';
    const url = assetIndex.get(`${dir}/${filename}`);
    if (!url) throw new Error(`Missing PDF asset ${dir}/${filename}`);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Could not load ${filename}`);
    return new Uint8Array(await res.arrayBuffer());
  }
}

export class PasswordError extends Error {
  constructor(public wrong: boolean) {
    super(wrong ? 'The password is incorrect.' : 'This PDF is password protected.');
  }
}

/**
 * Safari's engine (every browser on an iPhone uses it) loses a picture that is used on several pages, such as a
 * logo or a scan, when pdf.js hands pictures over as bitmaps: they come out blank. Plain pixels work.
 */
const SAFARI = navigator.vendor === 'Apple Computer, Inc.';

/**
 * Open a PDF with pdf.js. `bytes` is copied (pdf.js transfers its buffer to the worker).
 * Throws PasswordError when a password is needed or wrong.
 */
export async function openPdfjs(bytes: Uint8Array, password?: string): Promise<PDFDocumentProxy> {
  const task = pdfjs.getDocument({
    data: bytes.slice(),
    password,
    BinaryDataFactory: BundledDataFactory,
    cMapUrl: 'bundled/',
    standardFontDataUrl: 'bundled/',
    wasmUrl: 'bundled/',
    cMapPacked: true,
    useWorkerFetch: false,
    verbosity: 0,
    isEvalSupported: false,
    ...(SAFARI ? { isOffscreenCanvasSupported: false } : {}),
  } as any);
  let pwReason = 0;
  task.onPassword = (_update: (pw: string) => void, reason: number) => {
    pwReason = reason;
    task.destroy();
  };
  try {
    return await task.promise;
  } catch (e: any) {
    if (pwReason || e?.name === 'PasswordException') throw new PasswordError(pwReason === 2 || e?.code === 2);
    throw friendlyPdfError(e);
  }
}

export function friendlyPdfError(e: any): Error {
  const msg = String(e?.message ?? e ?? '');
  if (e?.name === 'InvalidPDFException' || /Invalid PDF|No password given|xref|startxref|not a PDF/i.test(msg))
    return new Error('This file is not a valid PDF or it is damaged.');
  return e instanceof Error ? e : new Error(msg || 'Could not read this PDF.');
}

export interface RenderOpts {
  /** Scale relative to 72 dpi (1 = 72 dpi). */
  scale?: number;
  /** Fit inside this width in CSS px (overrides scale). */
  width?: number;
  /** Fit inside a box (overrides width/scale). */
  fit?: { w: number; h: number };
  /** Extra rotation in degrees (multiple of 90) applied on top of the page rotation. */
  rotation?: number;
  background?: string;
  /** Render annotations / form fields (default true). */
  annotations?: boolean;
  intent?: 'display' | 'print';
  signal?: AbortSignal;
}

/** Render a page into a new canvas. */
export async function renderPage(page: PDFPageProxy, o: RenderOpts = {}): Promise<HTMLCanvasElement> {
  const rotation = (((page.rotate + (o.rotation ?? 0)) % 360) + 360) % 360;
  const base = page.getViewport({ scale: 1, rotation });
  let scale = o.scale ?? 1;
  if (o.fit) scale = Math.min(o.fit.w / base.width, o.fit.h / base.height);
  else if (o.width) scale = o.width / base.width;
  // Keep canvases below browser limits (~16k px side, ~100 MP area).
  const maxSide = 12000;
  // iPhones draw nothing at all on a canvas that is too large for them, so ask first.
  const cap = (maxArea: number) => Math.min(scale, maxSide / base.width, maxSide / base.height, Math.sqrt(maxArea / (base.width * base.height)));
  scale = cap(60e6);
  if (!canvasFits(base.width * scale, base.height * scale)) scale = cap(16e6);
  const vp = page.getViewport({ scale, rotation });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(vp.width));
  canvas.height = Math.max(1, Math.round(vp.height));
  // pdf.js uses an opaque context when given `canvas`; pass a context for transparent output.
  const transparent = !!o.background && /rgba?\(.*,\s*0(\.0+)?\)\s*$|transparent/i.test(o.background);
  // ENABLE_FORMS would leave the answers of a form out of the picture, because pdf.js expects a page to lay its own
  // text boxes on top. And notes and stamps that are not marked for printing are still part of what people see: ask
  // for those too when drawing for print, except hidden ones (flags 2 and 32).
  let mode = o.annotations === false ? pdfjs.AnnotationMode.DISABLE : pdfjs.AnnotationMode.ENABLE;
  const storage = (page as any)._transport?.annotationStorage;
  if (o.annotations !== false && o.intent === 'print' && storage) {
    mode = pdfjs.AnnotationMode.ENABLE_STORAGE;
    for (const a of await page.getAnnotations({ intent: 'any' })) if (!((a.annotationFlags ?? 0) & 34)) storage.setValue(a.id, { noPrint: false });
  }
  const task = page.render({
    ...(transparent ? { canvas: null, canvasContext: canvas.getContext('2d')! } : { canvas }),
    viewport: vp,
    background: o.background ?? 'rgb(255,255,255)',
    annotationMode: mode,
    intent: o.intent ?? 'display',
  } as any);
  const onAbort = () => task.cancel();
  o.signal?.addEventListener('abort', onAbort);
  try {
    await task.promise;
  } finally {
    o.signal?.removeEventListener('abort', onAbort);
  }
  return canvas;
}

export interface TextLine {
  text: string;
  /** Top of the line in viewport units (points, y down). */
  y: number;
  x: number;
  /** Approximate font size in points. */
  size: number;
  bold: boolean;
}

/** Extract text from a page grouped into visual lines (top to bottom). */
export async function pageLines(page: PDFPageProxy): Promise<TextLine[]> {
  const vp = page.getViewport({ scale: 1 });
  const tc = await page.getTextContent();
  type It = { str: string; x: number; y: number; w: number; size: number; font: string; eol: boolean };
  const items: It[] = [];
  for (const it of tc.items as any[]) {
    if (typeof it.str !== 'string') continue;
    const tr = pdfjs.Util.transform(vp.transform, it.transform);
    const size = Math.hypot(tr[2], tr[3]) || Math.abs(it.height) || 10;
    items.push({ str: it.str, x: tr[4], y: tr[5], w: it.width * (vp.scale || 1), size, font: it.fontName, eol: !!it.hasEOL });
  }
  const styles = tc.styles as Record<string, any>;
  const lines: { items: It[]; y: number; size: number }[] = [];
  for (const it of items) {
    if (!it.str && !it.eol) continue;
    let line = lines.length ? lines[lines.length - 1] : null;
    // Same baseline (within 40% of font size) continues the line.
    if (!line || Math.abs(line.y - it.y) > Math.max(2, Math.min(line.size, it.size) * 0.4)) {
      line = lines.find((l) => Math.abs(l.y - it.y) <= Math.max(2, Math.min(l.size, it.size) * 0.4)) ?? null;
      if (!line) {
        line = { items: [], y: it.y, size: it.size };
        lines.push(line);
      }
    }
    if (it.str) line.items.push(it);
    line.size = Math.max(line.size, it.size);
  }
  const out: TextLine[] = [];
  for (const l of lines) {
    if (!l.items.length) continue;
    l.items.sort((a, b) => a.x - b.x);
    let text = '';
    let lastEnd = -Infinity;
    for (const it of l.items) {
      if (text && !/\s$/.test(text) && !/^\s/.test(it.str)) {
        const gap = it.x - lastEnd;
        if (gap > it.size * 0.15) text += gap > it.size * 2.5 ? '    ' : ' ';
      }
      text += it.str;
      lastEnd = it.x + it.w;
    }
    const fontName = String(styles[l.items[0].font]?.fontFamily ?? '') + ' ' + l.items[0].font;
    out.push({
      text: text.replace(/\s+$/, ''),
      y: l.y - l.size,
      x: l.items[0].x,
      size: Math.round(l.size * 10) / 10,
      bold: /bold|black|heavy|semibold/i.test(fontName),
    });
  }
  out.sort((a, b) => a.y - b.y || a.x - b.x);
  return out;
}

/** Plain text of a page with line breaks and blank lines between paragraphs. */
export async function pageText(page: PDFPageProxy): Promise<string> {
  const lines = await pageLines(page);
  let txt = '';
  let prev: TextLine | null = null;
  for (const l of lines) {
    if (prev) {
      const gap = l.y - (prev.y + prev.size);
      txt += gap > Math.max(prev.size, l.size) * 0.9 ? '\n\n' : '\n';
    }
    txt += l.text;
    prev = l;
  }
  return txt;
}

let measureCtx: CanvasRenderingContext2D | null = null;
/**
 * Horizontal span [from, to] (0..1) of the characters start..end inside a text item,
 * measured with a similar font (much more accurate than character counting).
 */
export function charSpan(str: string, start: number, end: number, fontFamily = 'sans-serif'): [number, number] {
  measureCtx ??= document.createElement('canvas').getContext('2d');
  const g = measureCtx;
  if (!g || !str.length) return [start / Math.max(1, str.length), end / Math.max(1, str.length)];
  g.font = `100px ${/serif|times/i.test(fontFamily) && !/sans/i.test(fontFamily) ? "'Times New Roman', serif" : /mono|courier/i.test(fontFamily) ? "'Courier New', monospace" : 'Arial, Helvetica, sans-serif'}`;
  const total = g.measureText(str).width || 1;
  return [g.measureText(str.slice(0, start)).width / total, g.measureText(str.slice(0, end)).width / total];
}
