/** Page assembly and low-level helpers built on pdf-lib. */
import {
  PDFDocument,
  PDFPage,
  PDFName,
  PDFDict,
  PDFArray,
  PDFRef,
  PDFStream,
  PDFPageLeaf,
  PDFPageTree,
  PDFNumber,
  degrees,
  pushGraphicsState,
  popGraphicsState,
  concatTransformationMatrix,
  PDFHexString,
  drawObject,
  setGraphicsState,
} from '@cantoo/pdf-lib';
import type { PageRef } from './_thumbs';
import type { PdfSource } from './_doc';
import { copyWhole, forgetPages } from './_whole';
import { picCss, picture, type Pic, type PicFont } from './_textpic';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Visible box of a page (CropBox clipped to MediaBox). */
export function visibleBox(page: PDFPage): Box {
  const m = page.getMediaBox();
  const c = page.getCropBox();
  const x0 = Math.max(m.x, c.x);
  const y0 = Math.max(m.y, c.y);
  const x1 = Math.min(m.x + m.width, c.x + c.width);
  const y1 = Math.min(m.y + m.height, c.y + c.height);
  if (x1 - x0 < 1 || y1 - y0 < 1) return m;
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}

export const normRot = (r: number) => (((Math.round(r / 90) * 90) % 360) + 360) % 360;

/** Displayed size of a page (after /Rotate). */
export function displaySize(page: PDFPage): { width: number; height: number; rotation: number } {
  const b = visibleBox(page);
  const r = normRot(page.getRotation().angle);
  return r === 90 || r === 270 ? { width: b.height, height: b.width, rotation: r } : { width: b.width, height: b.height, rotation: r };
}

/**
 * Matrix mapping "upright" coordinates (origin bottom-left of the page as the reader sees it,
 * y up, in points) to PDF user space, taking CropBox and /Rotate into account.
 */
export function uprightMatrix(page: PDFPage): [number, number, number, number, number, number] {
  const b = visibleBox(page);
  const r = normRot(page.getRotation().angle);
  const { x: x0, y: y0, width: W, height: H } = b;
  if (r === 90) return [0, 1, -1, 0, x0 + W, y0];
  if (r === 180) return [-1, 0, 0, -1, x0 + W, y0 + H];
  if (r === 270) return [0, -1, 1, 0, x0, y0 + H];
  return [1, 0, 0, 1, x0, y0];
}

/**
 * Run drawing calls in upright coordinates. Inside fn, (0,0) is the bottom-left corner of the page
 * as displayed and `size` is the displayed width/height.
 */
export function drawUpright(page: PDFPage, fn: (size: { width: number; height: number }) => void) {
  const m = uprightMatrix(page);
  page.pushOperators(pushGraphicsState(), concatTransformationMatrix(...m));
  try {
    fn(displaySize(page));
  } finally {
    page.pushOperators(popGraphicsState());
  }
}

/** Copy inherited Resources/MediaBox/CropBox/Rotate onto each page so pages can be moved safely. */
export function pushDownInherited(doc: PDFDocument) {
  for (const p of doc.getPages()) {
    const node = p.node;
    for (const k of PDFPageLeaf.InheritableEntries) {
      const key = PDFName.of(k);
      if (!node.get(key)) {
        const v = node.getInheritableAttribute(key);
        if (v) node.set(key, v);
      }
    }
  }
}

/**
 * Remove objects that are no longer reachable from the trailer.
 * Refs in `dead` are treated as removed (their references become null, which PDF readers accept).
 */
export function collectGarbage(doc: PDFDocument, dead: Set<string> = new Set()) {
  const ctx = doc.context;
  const seen = new Set<string>();
  const stack: unknown[] = [];
  const t = ctx.trailerInfo as any;
  for (const k of ['Root', 'Info', 'Encrypt']) if (t[k]) stack.push(t[k]);
  while (stack.length) {
    const o = stack.pop();
    if (o instanceof PDFRef) {
      const k = o.toString();
      if (seen.has(k) || dead.has(k)) continue;
      seen.add(k);
      stack.push(ctx.lookup(o));
    } else if (o instanceof PDFDict) {
      for (const [, v] of o.entries()) stack.push(v);
    } else if (o instanceof PDFArray) {
      for (const v of o.asArray()) stack.push(v);
    } else if (o instanceof PDFStream) {
      stack.push(o.dict);
    }
  }
  let removed = 0;
  for (const [ref] of ctx.enumerateIndirectObjects()) {
    if (!seen.has(ref.toString())) {
      ctx.delete(ref);
      removed++;
    }
  }
  return removed;
}

export interface PageEntry {
  /** Source page index, or null for a blank page. */
  index: number | null;
  /** Extra rotation to add (degrees). */
  rotation?: number;
  blank?: { width: number; height: number };
}

/**
 * Rearrange the pages of a document in place (keeps bookmarks, forms and metadata that still apply).
 * Pages not listed are removed and their objects garbage-collected.
 */
export function rearrange(doc: PDFDocument, entries: PageEntry[]) {
  pushDownInherited(doc);
  const ctx = doc.context;
  const original = doc.getPages();
  const rotations = original.map((p) => p.getRotation().angle);
  const oldTree = doc.catalog.get(PDFName.of('Pages'));
  const listed = new Set(entries.map((e) => e.index));
  const dead = forgetPages(doc, original.filter((_, i) => !listed.has(i)));
  const tree = PDFPageTree.withContext(ctx);
  const treeRef = ctx.register(tree);
  const used = new Set<number>();
  const leafRefs: PDFRef[] = [];
  const addLeaf = (leaf: PDFPageLeaf, ref: PDFRef) => {
    leaf.set(PDFName.of('Parent'), treeRef);
    tree.pushLeafNode(ref);
    leafRefs.push(ref);
  };
  for (const e of entries) {
    if (e.index === null) {
      const b = e.blank ?? { width: 595.28, height: 841.89 };
      const leaf = PDFPageLeaf.withContextAndParent(ctx, treeRef);
      leaf.set(PDFName.of('MediaBox'), ctx.obj([0, 0, b.width, b.height]));
      if (e.rotation) leaf.set(PDFName.of('Rotate'), PDFNumber.of(normRot(e.rotation)));
      addLeaf(leaf, ctx.register(leaf));
      continue;
    }
    const src = original[e.index];
    let leaf: PDFPageLeaf;
    let ref: PDFRef;
    if (!used.has(e.index)) {
      used.add(e.index);
      leaf = src.node;
      ref = src.ref;
    } else {
      // Duplicate: shallow clone of the page dictionary (shares content & resources).
      leaf = src.node.clone(ctx) as PDFPageLeaf;
      leaf.delete(PDFName.of('Annots'));
      ref = ctx.register(leaf);
    }
    const rot = normRot(rotations[e.index] + (e.rotation ?? 0));
    if (rot) leaf.set(PDFName.of('Rotate'), PDFNumber.of(rot));
    else leaf.delete(PDFName.of('Rotate'));
    addLeaf(leaf, ref);
  }
  doc.catalog.set(PDFName.of('Pages'), treeRef);
  // Refresh pdf-lib's page caches.
  const d = doc as any;
  d.pageCache.invalidate();
  d.pageCount = undefined;
  if (oldTree instanceof PDFRef) dead.add(oldTree.toString());
  // Page labels no longer match a new order.
  doc.catalog.delete(PDFName.of('PageLabels'));
  collectGarbage(doc, dead);
}

/** Build a PDF from page references (one or several sources). */
export async function assemble(pages: PageRef[], o: { onProgress?: (f: number) => void } = {}): Promise<PDFDocument> {
  const sources = [...new Set(pages.map((p) => p.src).filter(Boolean))] as PdfSource[];
  if (sources.length <= 1) {
    const src = sources[0];
    const doc = src ? await src.lib() : await PDFDocument.create();
    if (!src) {
      for (const p of pages) {
        const b = p.blank ?? { width: 595.28, height: 841.89 };
        const pg = doc.addPage([b.width, b.height]);
        if (p.rotation) pg.setRotation(degrees(normRot(p.rotation)));
      }
      return doc;
    }
    rearrange(
      doc,
      pages.map((p) => ({ index: p.src ? p.index : null, rotation: p.rotation, blank: p.blank })),
    );
    return doc;
  }
  // Several sources: copy pages into a new document.
  const out = await PDFDocument.create();
  const slots: (PDFPage | null)[] = new Array(pages.length).fill(null);
  let done = 0;
  for (const src of sources) {
    const doc = await src.lib();
    const positions: number[] = [];
    const indices: number[] = [];
    pages.forEach((p, i) => {
      if (p.src === src) {
        positions.push(i);
        indices.push(p.index);
      }
    });
    const copied = await copyWhole(out, doc, indices);
    copied.forEach((pg, j) => (slots[positions[j]] = pg));
    done++;
    o.onProgress?.(done / sources.length);
  }
  pages.forEach((p, i) => {
    let pg = slots[i];
    if (!pg) {
      const b = p.blank ?? { width: 595.28, height: 841.89 };
      pg = out.addPage([b.width, b.height]);
      if (p.rotation) pg.setRotation(degrees(normRot(p.rotation)));
      return;
    }
    out.addPage(pg);
    if (p.rotation) pg.setRotation(degrees(normRot(pg.getRotation().angle + p.rotation)));
  });
  return out;
}

/** Copy chosen pages (0-based) of a source into a brand-new, compact document. */
export async function extractPages(src: PdfSource | PDFDocument, indices: number[], title?: string): Promise<PDFDocument> {
  const doc = src instanceof PDFDocument ? src : await src.lib();
  const out = await PDFDocument.create();
  const pages = await copyWhole(out, doc, indices);
  pages.forEach((p) => out.addPage(p));
  const t = doc.getTitle();
  if (title ?? t) out.setTitle(title ?? t!);
  const a = doc.getAuthor();
  if (a) out.setAuthor(a);
  return out;
}

/** Number value helper for raw dictionaries. */
export function num(v: unknown): number | undefined {
  return v instanceof PDFNumber ? v.asNumber() : undefined;
}

export { needsShaping } from './_textpic';

/** Plain forms of characters the standard 14 fonts (WinAnsi) do not have. */
export function plainText(s: string): string {
  return s
    .replace(/[‘’‚′]/g, "'")
    .replace(/[“”„″]/g, '"')
    .replace(/[–—−]/g, (c) => (c === '—' ? '—' : '-'))
    .replace(/ /g, ' ')
    .replace(/[\t]/g, '    ');
}

/** True when the text has letters the standard 14 fonts cannot draw: use drawPicture() for it. */
export const needsPicture = (s: string) => /[^ -~ -ÿ€—…•™ŒœŠšŸŽžƒˆ˜†‡‰‹›]/.test(s);

const picRefs = new WeakMap<PDFDocument, Map<string, { pic: Pic; ref: PDFRef }>>();

/** One line of text as a picture in the document; the same text is stored only once. */
export function textPicture(doc: PDFDocument, text: string, f: PicFont, size: number, color: string) {
  let cache = picRefs.get(doc);
  if (!cache) picRefs.set(doc, (cache = new Map()));
  const key = `${picCss(f, size)}|${color}|${text}`;
  let hit = cache.get(key);
  if (!hit) {
    const pic = picture(text, f, size, color);
    const { width, height } = pic.canvas;
    const { data } = pic.canvas.getContext('2d')!.getImageData(0, 0, width, height);
    const rgb = new Uint8Array(width * height * 3);
    const alpha = new Uint8Array(width * height);
    for (let i = 0; i < alpha.length; i++) {
      rgb.set(data.subarray(i * 4, i * 4 + 3), i * 3);
      alpha[i] = data[i * 4 + 3];
    }
    const ctx = doc.context;
    const image = (bytes: Uint8Array, dict: object) => ctx.register(ctx.flateStream(bytes, { Type: 'XObject', Subtype: 'Image', Width: width, Height: height, BitsPerComponent: 8, ...dict }));
    const SMask = image(alpha, { ColorSpace: 'DeviceGray' });
    cache.set(key, (hit = { pic, ref: image(rgb, { ColorSpace: 'DeviceRGB', SMask }) }));
  }
  return hit;
}

/** Draw a line of text as a picture, with the baseline starting at (x, y). */
export function drawPicture(page: PDFPage, text: string, f: PicFont, o: { x: number; y: number; size: number; color: string; opacity?: number; rotate?: number }) {
  const { pic, ref } = textPicture(page.doc, text, f, o.size, o.color);
  const name = page.node.newXObject('TextPic', ref);
  const a = ((o.rotate ?? 0) * Math.PI) / 180;
  const ops = [pushGraphicsState(), concatTransformationMatrix(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), o.x, o.y), concatTransformationMatrix(pic.w, 0, 0, pic.h, -pic.left, pic.up - pic.h), drawObject(name), popGraphicsState()];
  if ((o.opacity ?? 1) < 1) ops.splice(1, 0, setGraphicsState(page.node.newExtGState('GS', page.doc.context.obj({ Type: 'ExtGState', ca: o.opacity }))));
  page.pushOperators(...ops);
}

/** Write a flat outline (bookmarks) pointing at the given pages. */
export function addOutline(doc: PDFDocument, marks: { title: string; ref: PDFRef }[]) {
  const ctx = doc.context;
  const rootRef = ctx.nextRef();
  const refs = marks.map(() => ctx.nextRef());
  marks.forEach((m, i) => {
    const dict = ctx.obj({
      Title: PDFHexString.fromText(m.title),
      Parent: rootRef,
      Dest: [m.ref, 'Fit'],
    }) as PDFDict;
    if (i > 0) dict.set(PDFName.of('Prev'), refs[i - 1]);
    if (i < marks.length - 1) dict.set(PDFName.of('Next'), refs[i + 1]);
    ctx.assign(refs[i], dict);
  });
  ctx.assign(rootRef, ctx.obj({ Type: 'Outlines', First: refs[0], Last: refs[refs.length - 1], Count: marks.length }));
  doc.catalog.set(PDFName.of('Outlines'), rootRef);
  doc.catalog.set(PDFName.of('PageMode'), PDFName.of('UseOutlines'));
}

