/** Card tools: open photos and PDFs as canvases, and keep a picture under a KB limit. */
import { canvasToBlob, createCanvas, readBytes } from '../../lib/ui';
import { askPassword } from '../pdf/_ui';
import type { PDFPageProxy } from '../pdf/_pdfjs';
import { openPicture } from './_kit-exam-img';
import { encodeToRange, safeBand } from './_exam-engine';
import { IMAGE_ACCEPT } from '../images/_a-decode';

export const CARD_ACCEPT = `${IMAGE_ACCEPT},.pdf,application/pdf`;
export const isPdf = (f: File) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name);

export interface Opened {
  canvas: HTMLCanvasElement;
  /** Page size in points when it came from a PDF. */
  pt?: [number, number];
  /** The PDF page, for its text. Only usable until the document is closed. */
  page?: PDFPageProxy;
}

/**
 * Open one file. A PDF gives one canvas per page (at most `maxPages`), a photo gives one.
 * `each` runs while the PDF is still open. Returns how many pages the file has.
 */
export async function openCard(
  file: File,
  o: { max: number; maxPages: number; each: (p: Opened, i: number, n: number) => Promise<void> | void; signal?: AbortSignal },
): Promise<number> {
  if (!isPdf(file)) {
    await o.each({ canvas: await openPicture(file, o.max) }, 0, 1);
    return 1;
  }
  const { openPdfjs, PasswordError, renderPage } = await import('../pdf/_pdfjs');
  const bytes = await readBytes(file);
  let pw: string | undefined;
  for (;;) {
    let doc;
    try {
      doc = await openPdfjs(bytes, pw);
    } catch (e) {
      if (!(e instanceof PasswordError)) throw e;
      const typed = await askPassword(file.name, e.wrong);
      if (typed === null) throw new Error('This PDF needs its password. Nothing was opened.');
      pw = typed;
      continue;
    }
    try {
      const n = Math.min(doc.numPages, o.maxPages);
      for (let i = 0; i < n && !o.signal?.aborted; i++) {
        const page = await doc.getPage(i + 1);
        const v = page.getViewport({ scale: 1 });
        // Small pages (a card on its own) are drawn larger so the digits stay sharp.
        const canvas = await renderPage(page, { scale: o.max / Math.max(v.width, v.height), intent: 'print' });
        await o.each({ canvas, pt: [v.width, v.height], page }, i, n);
      }
      return doc.numPages;
    } finally {
      void doc.loadingTask.destroy();
    }
  }
}

/** JPEG of at most `limitBytes` (0 = no limit). Makes the picture smaller when lower quality is not enough. */
export async function jpegUnder(c: HTMLCanvasElement, limitBytes: number, dpi: number, quality = 0.92): Promise<{ blob: Blob; w: number; h: number }> {
  if (!limitBytes) return { blob: await canvasToBlob(c, 'image/jpeg', quality), w: c.width, h: c.height };
  let cur = c;
  for (;;) {
    const f = await encodeToRange(cur, 0, limitBytes, dpi);
    const long = Math.max(cur.width, cur.height);
    // Below this quality letters fall apart: a smaller picture reads better.
    if (f.ok && (f.quality > 0.3 || long <= 700)) return { blob: f.blob, w: cur.width, h: cur.height };
    if (long <= 420) {
      if (f.ok) return { blob: f.blob, w: cur.width, h: cur.height };
      throw new Error('The picture can not be made that small. Enter a higher KB limit.');
    }
    const k = Math.max(420 / long, 0.8);
    const n = createCanvas(cur.width * k, cur.height * k);
    const g = n.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    g.drawImage(cur, 0, 0, n.width, n.height);
    if (cur !== c) cur.width = cur.height = 0;
    cur = n;
  }
}
/** KB typed by the visitor to a safe number of bytes (portals count 1 KB as 1000 or 1024). */
export function kbLimit(v: number): number {
  if (!Number.isFinite(v)) return 0;
  if (v < 10) throw new Error('Enter a limit of 10 KB or more, or leave it empty.');
  return safeBand(0, v).hi;
}
export const inHindi = () => document.documentElement.lang === 'hi';
