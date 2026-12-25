// Opening, showing and changing PDF files, all in this browser.
import * as lib from './vendor/pdf.min.mjs';
import { helper } from './rpc.js';

const at = (p) => chrome.runtime.getURL(`vendor/${p}`);
lib.GlobalWorkerOptions.workerSrc = at('pdf.worker.min.mjs');
const writer = helper('pdf-worker.js');

/** Opens a PDF. Fails with `locked: 'new' | 'wrong'` on the error when it needs a password. */
export async function openPdf(bytes, password) {
  const task = lib.getDocument({
    data: bytes.slice(),
    password,
    cMapUrl: at('cmaps/'),
    cMapPacked: true,
    standardFontDataUrl: at('standard_fonts/'),
    wasmUrl: at('wasm/'),
    useWorkerFetch: false,
    verbosity: 0,
  });
  let locked = '';
  task.onPassword = (_, reason) => {
    locked = reason === 2 ? 'wrong' : 'new';
    task.destroy();
  };
  try {
    const doc = await task.promise;
    // Some files open without a password but still carry a lock on changes.
    const encrypted = password !== undefined || !!(await doc.getPermissions().catch(() => null));
    return { doc, pages: doc.numPages, encrypted };
  } catch (e) {
    throw Object.assign(new Error('pdf'), { locked, cause: e });
  }
}
export const closePdf = (doc) => doc?.loadingTask.destroy();

/** Draws a page (1-based). `fit` is the longest side in pixels, `dpi` the resolution. */
export async function drawPage(doc, n, { dpi, fit }) {
  const page = await doc.getPage(n);
  const one = page.getViewport({ scale: 1 });
  const long = Math.max(one.width, one.height);
  const scale = Math.min(fit ? fit / long : dpi / 72, 10000 / long, Math.sqrt(40e6 / (one.width * one.height)));
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));
  // "print" does not wait for the screen, so it also runs in a hidden panel. It leaves out notes and stamps that are
  // not marked for printing, although people see them: ask for those too, except hidden ones (flags 2 and 32).
  for (const a of await page.getAnnotations({ intent: 'any' })) if (!((a.annotationFlags ?? 0) & 34)) doc.annotationStorage.setValue(a.id, { noPrint: false });
  await page.render({ canvas, viewport, background: '#fff', intent: 'print', annotationMode: lib.AnnotationMode.ENABLE_STORAGE }).promise;
  page.cleanup();
  return { canvas, width: one.width, height: one.height };
}
const bitmapOf = async (canvas) => {
  const b = await createImageBitmap(canvas);
  canvas.width = canvas.height = 0; // gives the memory back at once
  return b;
};

/** Phone scans often say one point per pixel, which makes a "page" metres wide: count them as A3 at most. */
const points = (w, h) => Math.min(Math.max(w, h), 1190);

const picked = (page, id) =>
  new Promise((done) => {
    const late = setTimeout(done, 15000, null);
    (id.startsWith('g_') ? page.commonObjs : page.objs).get(id, (v) => (clearTimeout(late), done(v)));
  });
function toBitmap(img) {
  if (img.bitmap) return createImageBitmap(img.bitmap);
  const { width, height, data, kind } = img;
  const rgba = new Uint8ClampedArray(width * height * 4);
  if (kind === lib.ImageKind.RGBA_32BPP) rgba.set(data.subarray(0, rgba.length));
  else if (kind === lib.ImageKind.RGB_24BPP)
    for (let i = 0, j = 0; j < rgba.length; i += 3, j += 4) {
      rgba[j] = data[i];
      rgba[j + 1] = data[i + 1];
      rgba[j + 2] = data[i + 2];
      rgba[j + 3] = 255;
    }
  else return null; // black and white scans are already packed as tightly as they go
  return createImageBitmap(new ImageData(rgba, width, height));
}
const times = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3]];
/** The pictures drawn on a page, with the longest side of each in points. */
function* drawnOn({ fnArray, argsArray }) {
  const { OPS } = lib;
  let m = [1, 0, 0, 1];
  const before = [];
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
      const [x, y] = f === OPS.paintImageXObjectRepeat ? [a[1], a[2]] : [1, 1];
      yield { id: a[0], long: Math.max(Math.hypot(m[0], m[1]) * Math.abs(x), Math.hypot(m[2], m[3]) * Math.abs(y)) };
    }
  }
}
/**
 * Calls `run` once for every different picture in the file. The same picture can be used on many pages, and a long
 * screenshot is often one picture that runs over ten pages: first find the largest size at which each one is drawn.
 */
async function eachPicture(doc, run, step) {
  const uses = new Map();
  const total = doc.numPages;
  for (let n = 1; n <= total; n++) {
    step((n - 1) / total / 4, n);
    const page = await doc.getPage(n);
    const v = page.getViewport({ scale: 1 });
    const cap = points(v.width, v.height) / Math.max(v.width, v.height);
    for (const { id, long } of drawnOn(await page.getOperatorList())) {
      const ref = (await picked(page, id))?.ref;
      if (!ref) continue;
      const u = uses.get(ref);
      if (u) u.long = Math.max(u.long, long * cap);
      else uses.set(ref, { n, long: long * cap });
    }
    page.cleanup();
  }
  const done = new Set();
  for (const n of new Set([...uses.values()].map((u) => u.n))) {
    step(0.25 + (n - 1) / total / 4, n);
    const page = await doc.getPage(n);
    for (const { id } of drawnOn(await page.getOperatorList())) {
      const img = await picked(page, id);
      const m = /^(\d+)R(\d*)$/.exec(img?.ref ?? '');
      if (!m || done.has(img.ref)) continue;
      done.add(img.ref);
      const bitmap = await toBitmap(img);
      if (bitmap) await run({ ref: { num: +m[1], gen: +(m[2] || 0) }, bitmap, points: uses.get(img.ref).long });
    }
    page.cleanup();
  }
}

/** Stops the work that is running; it fails with the message "stopped". */
export const stop = () => writer.stop('stopped');

/**
 * Brings a file under `limit` bytes and changes as little as it can: first only the packing, then the
 * pictures inside, and only then whole pages. `how` tells which: 'same' | 'packed' | 'pictures' | 'pages'.
 * `tell(share, page)` hears about the progress.
 */
export async function shrink(file, limit, tell) {
  const { bytes, doc } = file;
  if (bytes.length <= limit) return { blob: new Blob([bytes], { type: 'application/pdf' }), how: 'same', fits: true };
  const total = doc.numPages;
  // A run that was stopped may still be drawing a page. It must not hand that page to the next run, so every
  // message first asks `tell`, which fails for a stopped run.
  let now = [0, 1];
  const step = (...a) => tell(...(now = a));
  const ask = (...a) => (tell(...now), writer.ask(...a));
  const first = await ask({ op: 'shrinkStart', file: plain(file) });
  const end = (r) => (writer.ask({ op: 'shrinkEnd' }), { signed: first.signed, fits: r.blob.size <= limit, ...r });
  if (first.blob.size <= limit) return end({ blob: first.blob, how: 'packed' });
  let best = { blob: await ask({ op: 'shrinkBare' }), how: 'packed' };
  if (best.blob.size <= limit) return end(best);
  if (first.pictures && best.blob.size - first.pictures < limit) {
    await eachPicture(doc, (p) => ask({ op: 'shrinkPicture', ...p }, [p.bitmap]), step);
    const r = await ask({ op: 'shrinkFit', limit });
    if (r.blob.size < best.blob.size) best = { ...r, how: 'pictures' };
    if (r.blob.size <= limit) return end(best);
  }
  for (let n = 1; n <= total; n++) {
    step(0.5 + (n - 1) / total / 2, n);
    const page = await doc.getPage(n);
    const v = page.getViewport({ scale: 1 });
    const { canvas, width, height } = await drawPage(doc, n, { fit: (points(v.width, v.height) / 72) * 150 });
    const bitmap = await bitmapOf(canvas);
    await ask({ op: 'shrinkPage', bitmap, width, height }, [bitmap]);
  }
  const r = await ask({ op: 'shrinkPagesFit', limit });
  // Losing real text is only worth it when the file then fits, or gets a lot smaller.
  if (r.blob.size <= limit || r.blob.size < best.blob.size * 0.6) best = { ...r, how: 'pages' };
  return end(best);
}
const plain = ({ bytes, password, encrypted }) => ({ bytes, password, encrypted });

/** One PDF from many parts: { bytes, password, encrypted } or { bitmap, paper }, each given by a function. */
export async function join(parts, tell) {
  await writer.ask({ op: 'joinStart' });
  for (let i = 0; i < parts.length; i++) {
    tell(i / parts.length, i + 1);
    const part = await parts[i]();
    tell(i / parts.length, i + 1); // stopped while this file was opening?
    await writer.ask({ op: 'joinAdd', part: part.bitmap ? part : plain(part) }, part.bitmap ? [part.bitmap] : []);
  }
  return writer.ask({ op: 'joinEnd' });
}
/** A PDF with only these pages (0-based). */
export const pick = (file, pages) => writer.ask({ op: 'pick', file: plain(file), pages });

/** A page as a picture, ready for the picture worker. */
export async function pagePicture(doc, n) {
  const v = (await doc.getPage(n)).getViewport({ scale: 1 });
  return bitmapOf((await drawPage(doc, n, { fit: Math.max(1000, (points(v.width, v.height) / 72) * 170) })).canvas);
}
