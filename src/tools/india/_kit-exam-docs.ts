/** Exam form kit: certificates and marksheets. Pages from pictures or PDFs become one PDF, or JPGs, under a KB limit. */
import { canvasToBlob, createCanvas, withFilter } from '../../lib/ui';
import { ctx2d, resizeHQ } from '../images/_a-img';
import { encodeToRange, kb, rotate90, safeBand } from './_exam-engine';
import { openPicture, type Check } from './_kit-exam-img';
import { DOC_TYPES, guessDoc, slug } from './_kit-exam-data';

export type DocLook = 'color' | 'gray' | 'scan';
export interface DocPage {
  file: File;
  /** PDF page number from 1, or 0 for a picture. */
  page: number;
  /** Pages in the source file, to know when a PDF is used complete and in order. */
  of: number;
  turns: number;
  thumb: string;
}
export interface DocFile {
  suffix: string;
  blob: Blob;
  px: string;
}
export interface Doc {
  id: number;
  type: string;
  other: string;
  fmt: 'pdf' | 'jpg';
  maxKB: number;
  look: DocLook;
  pages: DocPage[];
  out: DocFile[];
  state: Check['state'];
  note: string;
  error: string;
  busy: boolean;
  seq: number;
}
export const MAX_PAGES = 30;
let ids = 0;

export const docName = (d: Doc) => (d.type === 'other' ? slug(d.other) || 'document' : d.type);
export const docLabel = (d: Doc) => (d.type === 'other' ? d.other.trim() || 'Other document' : DOC_TYPES.find((t) => t.value === d.type)!.label);

async function thumbOf(c: HTMLCanvasElement): Promise<string> {
  const k = Math.min(1, 220 / Math.max(c.width, c.height));
  return URL.createObjectURL(await canvasToBlob(resizeHQ(c, c.width * k, c.height * k), 'image/jpeg', 0.8));
}
const isPdf = (f: File) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name);

export async function readPages(file: File): Promise<DocPage[]> {
  if (!isPdf(file)) return [{ file, page: 0, of: 1, turns: 0, thumb: await thumbOf(await openPicture(file, 1200)) }];
  const { openPdfjs, renderPage, PasswordError } = await import('../pdf/_pdfjs');
  let pdf;
  try {
    pdf = await openPdfjs(new Uint8Array(await file.arrayBuffer()));
  } catch (e) {
    throw new Error(e instanceof PasswordError ? `${file.name} has a password. Remove it first with the Unlock PDF tool, then add it again.` : `${file.name} is not a valid PDF or is damaged.`);
  }
  try {
    if (pdf.numPages > MAX_PAGES) throw new Error(`${file.name} has ${pdf.numPages} pages. This kit handles up to ${MAX_PAGES} pages in one document.`);
    const pages: DocPage[] = [];
    for (let i = 1; i <= pdf.numPages; i++) pages.push({ file, page: i, of: pdf.numPages, turns: 0, thumb: await thumbOf(await renderPage(await pdf.getPage(i), { fit: { w: 260, h: 260 } })) });
    return pages;
  } finally {
    void pdf.loadingTask.destroy();
  }
}

export function newDoc(file: File, pages: DocPage[], o: { fmt: Doc['fmt']; maxKB: number }): Doc {
  const type = guessDoc(file.name);
  const plain = file.name.replace(/\.[^.]*$/, '').replace(/[_-]+/g, ' ').trim().slice(0, 40);
  return { id: ++ids, type, other: type === 'other' && !/^(img|dsc|pxl|scan|image|whatsapp|screenshot)?[\s\d]*$/i.test(plain) ? plain : '', fmt: o.fmt, maxKB: o.maxKB, look: 'color', pages, out: [], state: 'ok', note: '', error: '', busy: false, seq: 0 };
}
export const freePages = (pages: DocPage[]) => pages.forEach((p) => URL.revokeObjectURL(p.thumb));

interface Sheet {
  c: HTMLCanvasElement;
  /** Page and picture size in points. */
  w: number;
  h: number;
  iw: number;
  ih: number;
}
const A4 = [595.28, 841.89];
const MARGIN = 14;

/** Draw every page at the starting resolution, on white, with the chosen look. */
async function sheets(d: Doc, dpi: number, live: () => boolean): Promise<Sheet[]> {
  const out: Sheet[] = [];
  const open = new Map<File, any>();
  try {
    for (const p of d.pages) {
      let src: HTMLCanvasElement;
      let size: Pick<Sheet, 'w' | 'h' | 'iw' | 'ih'>;
      if (p.page) {
        const { openPdfjs, renderPage } = await import('../pdf/_pdfjs');
        if (!open.has(p.file)) open.set(p.file, await openPdfjs(new Uint8Array(await p.file.arrayBuffer())));
        const page = await open.get(p.file).getPage(p.page);
        const vp = page.getViewport({ scale: 1 });
        const s = Math.min(dpi / 72, 3000 / Math.max(vp.width, vp.height));
        src = rotate90(await renderPage(page, { scale: s, intent: 'print' }), p.turns);
        size = { w: src.width / s, h: src.height / s, iw: src.width / s, ih: src.height / s };
      } else {
        src = rotate90(await openPicture(p.file, 3000), p.turns);
        const box = src.width > src.height ? [A4[1], A4[0]] : A4;
        const k = Math.min((box[0] - MARGIN * 2) / src.width, (box[1] - MARGIN * 2) / src.height);
        size = { w: box[0], h: box[1], iw: src.width * k, ih: src.height * k };
        const s = Math.min(1, ((size.iw / 72) * dpi) / src.width);
        if (s < 1) src = resizeHQ(src, src.width * s, src.height * s);
      }
      if (!live()) return [];
      const c = createCanvas(src.width, src.height);
      const g = ctx2d(c);
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, c.width, c.height);
      withFilter(g, d.look === 'color' ? 'none' : d.look === 'scan' ? 'grayscale(1) brightness(1.18) contrast(1.45)' : 'grayscale(1)', (t) => t.drawImage(src, 0, 0));
      out.push({ c, ...size });
    }
    return out;
  } finally {
    for (const pdf of open.values()) void pdf.loadingTask.destroy();
  }
}

const LADDER = [200, 170, 150, 125, 100, 85, 72, 60, 50, 40];

async function toPdf(list: Sheet[], start: number, hi: number, live: () => boolean) {
  const overhead = 1100 + 450 * list.length;
  const encode = async (cs: HTMLCanvasElement[], q: number) => {
    const blobs: Blob[] = [];
    for (const c of cs) blobs.push(await canvasToBlob(c, 'image/jpeg', q));
    return { blobs, total: blobs.reduce((t, b) => t + b.size, 0) + overhead };
  };
  let next = start;
  for (const dpi of LADDER.filter((x) => x <= start)) {
    if (dpi > next) continue;
    const cs = dpi === start ? list.map((p) => p.c) : list.map((p) => resizeHQ(p.c, (p.c.width * dpi) / start, (p.c.height * dpi) / start));
    // Text gets blocky below 45% quality, so give up pixels first.
    let a = dpi > 72 ? 0.45 : 0.15;
    let best = await encode(cs, a);
    if (!live()) return null;
    if (best.total > hi) {
      // Size falls a little slower than the pixel count, so far-off steps can be skipped.
      next = Math.max(dpi > 72 ? 72 : 40, dpi * Math.min(1, Math.sqrt(hi / best.total) * 1.2));
      continue;
    }
    let z = 0.93;
    for (let j = 0; j < 6; j++) {
      const q = j ? (a + z) / 2 : z;
      const t = await encode(cs, q);
      if (!live()) return null;
      if (t.total <= hi) {
        best = t;
        a = q;
        if (!j) break;
      } else z = q;
    }
    const { PDFDocument } = await import('@cantoo/pdf-lib');
    const pdf = await PDFDocument.create();
    pdf.setProducer('Tuloza');
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const img = await pdf.embedJpg(await best.blobs[i].arrayBuffer());
      pdf.addPage([p.w, p.h]).drawImage(img, { x: (p.w - p.iw) / 2, y: (p.h - p.ih) / 2, width: p.iw, height: p.ih });
    }
    return { blob: new Blob([(await pdf.save()) as BlobPart], { type: 'application/pdf' }), dpi };
  }
  return undefined;
}

async function toJpg(p: Sheet, start: number, hi: number, live: () => boolean) {
  for (const dpi of LADDER.filter((x) => x <= start)) {
    const c = dpi === start ? p.c : resizeHQ(p.c, (p.c.width * dpi) / start, (p.c.height * dpi) / start);
    const fit = await encodeToRange(c, 0, hi, dpi);
    if (!live()) return null;
    if (fit.ok && (fit.quality >= 0.4 || (dpi <= 72 && fit.quality >= 0.15))) return { blob: fit.blob, dpi, px: `${c.width} × ${c.height}` };
  }
  return undefined;
}

const pagesText = (n: number) => `${n} page${n === 1 ? '' : 's'}`;

/** Build the output for one document. Returns false when a newer run replaced this one. */
export async function processDoc(d: Doc): Promise<boolean> {
  const my = ++d.seq;
  const live = () => my === d.seq;
  d.busy = true;
  let out: DocFile[] = [];
  let state: Check['state'] = 'ok';
  let note = '';
  let error = '';
  try {
    if (!Number.isFinite(d.maxKB) || d.maxKB < 10) throw new Error('Enter a limit of at least 10 KB.');
    if (d.pages.length > MAX_PAGES) throw new Error(`Use ${MAX_PAGES} pages or fewer in one document.`);
    const { hi } = safeBand(0, d.maxKB);
    const f = d.pages[0];
    const whole = d.pages.every((p, i) => p.file === f.file && p.page === i + 1 && !p.turns) && d.pages.length === f.of;
    if (d.fmt === 'pdf' && whole && d.look === 'color' && f.file.size <= hi) {
      out = [{ suffix: '', blob: new Blob([f.file], { type: 'application/pdf' }), px: pagesText(f.of) }];
      note = 'Already under your limit, so the PDF is kept exactly as it is.';
    } else {
      const start = d.pages.length > 8 ? 150 : 200;
      const list = await sheets(d, start, live);
      if (!live()) return false;
      let dpi = start;
      if (d.fmt === 'pdf') {
        const r = await toPdf(list, start, hi, live);
        if (r === null) return false;
        if (!r) throw new Error(`${pagesText(list.length)} cannot fit in ${d.maxKB} KB and stay readable. Raise the limit or use fewer pages.`);
        out = [{ suffix: '', blob: r.blob, px: pagesText(list.length) }];
        dpi = r.dpi;
      } else {
        for (let i = 0; i < list.length; i++) {
          const r = await toJpg(list[i], start, hi, live);
          if (r === null) return false;
          if (!r) throw new Error(`Page ${i + 1} cannot fit in ${d.maxKB} KB and stay readable. Raise the limit.`);
          out.push({ suffix: list.length > 1 ? `-${i + 1}` : '', blob: r.blob, px: `${r.px} px` });
          dpi = Math.min(dpi, r.dpi);
        }
      }
      if (dpi < 100) {
        state = 'warn';
        note = 'The pages were reduced a lot. Open the file and check that small text is readable.';
      }
    }
    if (out.some((o) => o.blob.size > d.maxKB * 1024)) state = 'bad';
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
    out = [];
    state = 'bad';
  }
  if (!live()) return false;
  Object.assign(d, { out, state, note, error, busy: false });
  return true;
}
export const docSize = (d: Doc) => (d.out.length > 1 ? 'largest ' : '') + kb(Math.max(0, ...d.out.map((o) => o.blob.size)));
