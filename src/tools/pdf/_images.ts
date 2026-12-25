/** Enumerate and decode the images of a PDF with pdf.js (handles every filter and colour space). */
import { pdfjs } from './_pdfjs';
import type { PdfSource } from './_doc';

export interface DecodedImage {
  /** "num gen" of the image XObject, or null for inline images. */
  ref: { num: number; gen: number } | null;
  width: number;
  height: number;
  /** First page (0-based) where it appears. */
  page: number;
  /** Draw the decoded pixels into a new canvas. */
  toCanvas(opaque?: boolean): HTMLCanvasElement;
  hasAlpha: boolean;
  /** 1-bit (black & white) image. */
  bilevel: boolean;
}

function getObj(page: any, id: string): Promise<any> {
  const store = id.startsWith('g_') ? page.commonObjs : page.objs;
  return new Promise((resolve) => {
    let done = false;
    const t = setTimeout(() => {
      if (!done) resolve(null);
    }, 15000);
    try {
      store.get(id, (v: any) => {
        done = true;
        clearTimeout(t);
        resolve(v);
      });
    } catch {
      clearTimeout(t);
      resolve(null);
    }
  });
}

function parseRef(r: any): { num: number; gen: number } | null {
  if (!r) return null;
  if (typeof r === 'string') {
    const m = /^(\d+)R(\d*)$/.exec(r) ?? /^(\d+)\s+(\d+)/.exec(r);
    return m ? { num: Number(m[1]), gen: Number(m[2] || 0) } : null;
  }
  if (typeof r.num === 'number') return { num: r.num, gen: r.gen ?? 0 };
  return null;
}

function imgToCanvas(img: any, opaque: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext('2d')!;
  if (opaque) {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
  }
  if (img.bitmap) {
    g.drawImage(img.bitmap, 0, 0);
    return c;
  }
  const { width: w, height: hh, data, kind } = img;
  const out = g.createImageData(w, hh);
  const o = out.data;
  if (kind === pdfjs.ImageKind.RGBA_32BPP) {
    o.set(data.subarray(0, o.length));
    if (opaque) for (let i = 3; i < o.length; i += 4) o[i] = 255;
  } else if (kind === pdfjs.ImageKind.RGB_24BPP) {
    for (let i = 0, j = 0; j < o.length; i += 3, j += 4) {
      o[j] = data[i];
      o[j + 1] = data[i + 1];
      o[j + 2] = data[i + 2];
      o[j + 3] = 255;
    }
  } else {
    // 1 bit per pixel, rows padded to bytes
    const rowBytes = (w + 7) >> 3;
    for (let y = 0; y < hh; y++)
      for (let x = 0; x < w; x++) {
        const bit = (data[y * rowBytes + (x >> 3)] >> (7 - (x & 7))) & 1;
        const v = bit ? 255 : 0;
        const j = (y * w + x) * 4;
        o[j] = o[j + 1] = o[j + 2] = v;
        o[j + 3] = 255;
      }
  }
  if (opaque) {
    const tmp = document.createElement('canvas');
    tmp.width = w;
    tmp.height = hh;
    tmp.getContext('2d')!.putImageData(out, 0, 0);
    g.drawImage(tmp, 0, 0);
  } else g.putImageData(out, 0, 0);
  return c;
}

type Matrix = [number, number, number, number];
const times = (m: Matrix, n: number[]): Matrix => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3]];
/**
 * The longest side, in points, at which each image is drawn anywhere in the document, by "num gen". It can be far more
 * than the page: a long screenshot is often one image that runs over ten pages.
 */
export async function drawnSizes(src: PdfSource, progress?: (f: number, label: string) => void): Promise<Map<string, number>> {
  const doc = await src.pdfjs();
  const OPS = pdfjs.OPS as Record<string, number>;
  const out = new Map<string, number>();
  for (let n = 1; n <= doc.numPages; n++) {
    progress?.((n - 1) / doc.numPages, `Scanning page ${n} of ${doc.numPages}…`);
    const page: any = await doc.getPage(n);
    const { fnArray, argsArray } = await page.getOperatorList();
    let m: Matrix = [1, 0, 0, 1];
    const before: Matrix[] = [];
    for (let k = 0; k < fnArray.length; k++) {
      const f = fnArray[k];
      const a = argsArray[k];
      if (f === OPS.save) before.push(m);
      else if (f === OPS.restore || f === OPS.paintFormXObjectEnd || f === OPS.endAnnotation) m = before.pop() ?? m;
      else if (f === OPS.transform) m = times(m, a);
      else if (f === OPS.paintFormXObjectBegin) {
        before.push(m);
        if (a[0]) m = times(m, a[0]);
      } else if (f === OPS.beginAnnotation) {
        before.push(m);
        m = times(a[2], a[3]);
      } else if ((f === OPS.paintImageXObject || f === OPS.paintImageXObjectRepeat) && typeof a[0] === 'string') {
        const ref = parseRef((await getObj(page, a[0]))?.ref);
        if (!ref) continue;
        const [x, y] = f === OPS.paintImageXObjectRepeat ? [a[1], a[2]] : [1, 1];
        const long = Math.max(Math.hypot(m[0], m[1]) * Math.abs(x), Math.hypot(m[2], m[3]) * Math.abs(y));
        const key = `${ref.num} ${ref.gen}`;
        out.set(key, Math.max(out.get(key) ?? 0, long));
      }
    }
    page.cleanup?.();
  }
  return out;
}

/**
 * Visit every distinct image of the document (deduplicated by object reference).
 * `onImage` may return false to stop.
 */
export async function forEachImage(
  src: PdfSource,
  onImage: (img: DecodedImage) => Promise<boolean | void> | boolean | void,
  o: { pages?: number[]; progress?: (f: number, label: string) => void; signal?: AbortSignal } = {},
): Promise<number> {
  const doc = await src.pdfjs();
  const pages = o.pages ?? Array.from({ length: doc.numPages }, (_, i) => i);
  const seen = new Set<string>();
  let count = 0;
  const OPS = pdfjs.OPS as Record<string, number>;
  for (let pi = 0; pi < pages.length; pi++) {
    if (o.signal?.aborted) break;
    o.progress?.(pi / pages.length, `Scanning page ${pages[pi] + 1} of ${doc.numPages}…`);
    const page: any = await doc.getPage(pages[pi] + 1);
    const ops = await page.getOperatorList();
    for (let k = 0; k < ops.fnArray.length; k++) {
      const fn = ops.fnArray[k];
      let img: any = null;
      let id = '';
      if (fn === OPS.paintImageXObject || fn === OPS.paintImageXObjectRepeat) {
        id = ops.argsArray[k][0];
        if (typeof id !== 'string') continue;
        if (seen.has('id:' + id)) continue;
        seen.add('id:' + id);
        img = await getObj(page, id);
      } else if (fn === OPS.paintInlineImageXObject) {
        img = ops.argsArray[k][0];
      } else continue;
      if (!img || !img.width || !img.height) continue;
      const ref = parseRef(img.ref);
      if (ref) {
        const key = `${ref.num} ${ref.gen}`;
        if (seen.has(key)) continue;
        seen.add(key);
      }
      count++;
      const hasAlpha = !img.bitmap ? img.kind === pdfjs.ImageKind.RGBA_32BPP : true;
      const res = await onImage({
        ref,
        width: img.width,
        height: img.height,
        page: pages[pi],
        hasAlpha,
        bilevel: !img.bitmap && img.kind === pdfjs.ImageKind.GRAYSCALE_1BPP,
        toCanvas: (opaque = false) => imgToCanvas(img, opaque),
      });
      if (res === false) return count;
    }
    page.cleanup?.();
  }
  o.progress?.(1, 'Done');
  return count;
}
