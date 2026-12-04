/** N-up, booklet, crop, resize, margins and front/back interleave. */
import type { ToolMount } from '../types';
import { fileTool } from '../../lib/factories';
import { h, notice } from '../../lib/ui';
import { PdfSource, PDFDocument, PL, saveLib } from './_doc';
import { visibleBox, normRot, assemble } from './_build';
import { PAPER, mmToPt, resultPanel, outName, plural, PDF_ACCEPT, paperOptions } from './_ui';
import type { PageRef } from './_thumbs';

const { degrees } = PL;

type Embedded = Awaited<ReturnType<PDFDocument['embedPage']>>;

/** Draw an embedded page into the rect (X,Y,W,H) as displayed (applying its /Rotate). */
function drawRotated(page: PL.PDFPage, ep: Embedded, rot: number, X: number, Y: number, W: number, H: number) {
  if (rot === 90) page.drawPage(ep, { x: X, y: Y + H, width: H, height: W, rotate: degrees(-90) });
  else if (rot === 180) page.drawPage(ep, { x: X + W, y: Y + H, width: W, height: H, rotate: degrees(180) });
  else if (rot === 270) page.drawPage(ep, { x: X + W, y: Y, width: H, height: W, rotate: degrees(90) });
  else page.drawPage(ep, { x: X, y: Y, width: W, height: H });
}

/** Embed all pages of a document (visible area), returning embedded pages with displayed sizes. */
async function embedAll(out: PDFDocument, src: PDFDocument) {
  const pages = src.getPages();
  const boxes = pages.map((p) => {
    const b = visibleBox(p);
    return { left: b.x, bottom: b.y, right: b.x + b.width, top: b.y + b.height };
  });
  const eps = await out.embedPages(pages, boxes);
  return pages.map((p, i) => {
    const b = visibleBox(p);
    const rot = normRot(p.getRotation().angle);
    const turned = rot % 180 !== 0;
    return { ep: eps[i], rot, w: turned ? b.height : b.width, h: turned ? b.width : b.height };
  });
}

function fitInto(w: number, h: number, bw: number, bh: number) {
  const s = Math.min(bw / w, bh / h);
  return { w: w * s, h: h * s, s };
}

const sheetOptions = (def: string) => [{ value: 'auto', label: 'Same as the original pages' }, ...paperOptions()].map((o) => (o.value === def ? { ...o } : o));

// ---------------------------------------------------------------------------
const nup = fileTool({
  accept: PDF_ACCEPT,
  label: 'Drop a PDF to put several pages on each sheet',
  runLabel: 'Create N-up PDF',
  options: [
    { key: 'n', label: 'Pages per sheet', type: 'segmented', options: ['2', '4', '6', '9', '16'], default: '4' },
    { key: 'sheet', label: 'Sheet size', type: 'select', options: sheetOptions('A4'), default: 'A4' },
    { key: 'orient', label: 'Sheet orientation', type: 'segmented', options: [{ value: 'auto', label: 'Auto' }, { value: 'portrait', label: 'Portrait' }, { value: 'landscape', label: 'Landscape' }], default: 'auto' },
    { key: 'order', label: 'Page order', type: 'select', options: [{ value: 'rows', label: 'Left to right, then down' }, { value: 'cols', label: 'Top to bottom, then across' }, { value: 'rtl', label: 'Right to left, then down' }], default: 'rows' },
    { key: 'margin', label: 'Sheet margin (mm)', type: 'number', default: 8, min: 0, max: 50 },
    { key: 'gap', label: 'Gap between pages (mm)', type: 'number', default: 4, min: 0, max: 40 },
    { key: 'border', label: 'Draw a thin border around each page', type: 'checkbox', default: true },
  ],
  run: async (files, o, api) => {
    const src = await PdfSource.open(files[0]);
    const doc = await src.lib();
    const out = await PDFDocument.create();
    const pages = await embedAll(out, doc);
    const n = Number(o.n);
    const grid: Record<number, [number, number]> = { 2: [2, 1], 4: [2, 2], 6: [3, 2], 9: [3, 3], 16: [4, 4] };
    let [cols, rows] = grid[n];
    const first = pages[0];
    let [SW, SH] = o.sheet === 'auto' ? [first.w, first.h] : PAPER[o.sheet];
    // Auto orientation: pick the one that makes the cells closest to the page shape.
    const cellRatio = (sw: number, sh: number, c: number, r: number) => sw / c / (sh / r);
    const pageRatio = first.w / first.h;
    const portrait: [number, number] = [Math.min(SW, SH), Math.max(SW, SH)];
    const landscape: [number, number] = [portrait[1], portrait[0]];
    const choose = () => {
      if (o.orient === 'portrait') return portrait;
      if (o.orient === 'landscape') return landscape;
      const a = Math.abs(Math.log(cellRatio(...portrait, Math.min(cols, rows), Math.max(cols, rows)) / pageRatio));
      const b = Math.abs(Math.log(cellRatio(...landscape, Math.max(cols, rows), Math.min(cols, rows)) / pageRatio));
      return a <= b ? portrait : landscape;
    };
    [SW, SH] = choose();
    if (SW < SH) [cols, rows] = [Math.min(cols, rows), Math.max(cols, rows)];
    else [cols, rows] = [Math.max(cols, rows), Math.min(cols, rows)];
    const m = mmToPt(Number.isFinite(o.margin) ? o.margin : 8);
    const g = mmToPt(Number.isFinite(o.gap) ? o.gap : 4);
    const cw = (SW - 2 * m - (cols - 1) * g) / cols;
    const ch = (SH - 2 * m - (rows - 1) * g) / rows;
    if (cw < 10 || ch < 10) throw new Error('The margins are too large for this sheet size.');
    for (let i = 0; i < pages.length; i += n) {
      api.progress(i / pages.length, `Sheet ${i / n + 1}…`);
      const sheet = out.addPage([SW, SH]);
      for (let k = 0; k < n && i + k < pages.length; k++) {
        let c: number;
        let r: number;
        if (o.order === 'cols') {
          r = k % rows;
          c = Math.floor(k / rows);
        } else {
          c = k % cols;
          r = Math.floor(k / cols);
          if (o.order === 'rtl') c = cols - 1 - c;
        }
        const p = pages[i + k];
        const f = fitInto(p.w, p.h, cw, ch);
        const X = m + c * (cw + g) + (cw - f.w) / 2;
        const Y = SH - m - (r + 1) * ch - r * g + (ch - f.h) / 2;
        drawRotated(sheet, p.ep, p.rot, X, Y, f.w, f.h);
        if (o.border) sheet.drawRectangle({ x: X, y: Y, width: f.w, height: f.h, borderColor: PL.rgb(0.6, 0.6, 0.6), borderWidth: 0.5 });
      }
    }
    const blob = await saveLib(out);
    src.destroy();
    return { element: resultPanel({ files: [{ name: outName(files[0].name, `-${n}up`), blob }], message: `${plural(pages.length, 'page')} placed on ${plural(out.getPageCount(), 'sheet')}.` }) };
  },
});

// ---------------------------------------------------------------------------
const booklet = fileTool({
  accept: PDF_ACCEPT,
  label: 'Drop a PDF to turn into a booklet',
  runLabel: 'Create booklet',
  intro: notice('Print the result double-sided and choose "flip on short edge". Then fold the stack in half and staple along the fold.', 'info'),
  options: [
    { key: 'sheet', label: 'Sheet size', type: 'select', options: sheetOptions('A4'), default: 'A4', hint: 'A4 sheets give A5 booklet pages.' },
    { key: 'bind', label: 'Binding', type: 'segmented', options: [{ value: 'left', label: 'Left (normal)' }, { value: 'right', label: 'Right (right-to-left languages)' }], default: 'left' },
    { key: 'creep', label: 'Inner margin at the fold (mm)', type: 'number', default: 0, min: 0, max: 30 },
  ],
  run: async (files, o, api) => {
    const src = await PdfSource.open(files[0]);
    const doc = await src.lib();
    const out = await PDFDocument.create();
    const pages = await embedAll(out, doc);
    const total = Math.ceil(pages.length / 4) * 4;
    const first = pages[0];
    let [SW, SH] = o.sheet === 'auto' ? [first.w * 2, first.h] : PAPER[o.sheet];
    if (SW < SH) [SW, SH] = [SH, SW]; // landscape sheet
    const half = SW / 2;
    const gut = mmToPt(Number.isFinite(o.creep) ? o.creep : 0);
    const place = (sheet: PL.PDFPage, idx: number, side: 'L' | 'R') => {
      const p = pages[idx];
      if (!p) return; // blank padding page
      const f = fitInto(p.w, p.h, half - gut, SH);
      const X = side === 'L' ? half - gut - f.w : half + gut;
      const Y = (SH - f.h) / 2;
      drawRotated(sheet, p.ep, p.rot, X, Y, f.w, f.h);
    };
    const sheets = total / 4;
    for (let s = 0; s < sheets; s++) {
      api.progress(s / sheets, `Sheet ${s + 1} of ${sheets}…`);
      const front = out.addPage([SW, SH]);
      const back = out.addPage([SW, SH]);
      const a = total - 1 - 2 * s; // outer last
      const b = 2 * s; // outer first
      const c = 2 * s + 1;
      const d = total - 2 - 2 * s;
      if (o.bind === 'right') {
        place(front, b, 'L');
        place(front, a, 'R');
        place(back, d, 'L');
        place(back, c, 'R');
      } else {
        place(front, a, 'L');
        place(front, b, 'R');
        place(back, c, 'L');
        place(back, d, 'R');
      }
    }
    const blob = await saveLib(out);
    src.destroy();
    const blanks = total - pages.length;
    return {
      element: resultPanel({
        files: [{ name: outName(files[0].name, '-booklet'), blob }],
        message: `Booklet ready: ${plural(sheets, 'sheet')} (${plural(sheets * 2, 'printed side')}).${blanks ? ` ${plural(blanks, 'blank page')} added at the end to make a multiple of 4.` : ''}`,
      }),
    };
  },
});

// ---------------------------------------------------------------------------
/** Map margins given in display orientation (t,r,b,l) to unrotated page sides. */
function unrotateMargins(rot: number, m: { t: number; r: number; b: number; l: number }) {
  if (rot === 90) return { top: m.r, right: m.b, bottom: m.l, left: m.t };
  if (rot === 180) return { top: m.b, right: m.l, bottom: m.t, left: m.r };
  if (rot === 270) return { top: m.l, right: m.t, bottom: m.r, left: m.b };
  return { top: m.t, right: m.r, bottom: m.b, left: m.l };
}

/** Find the content bounding box of a rendered page; returns margins in display points. */
async function detectMargins(src: PdfSource, index: number, threshold = 245) {
  const inf = await src.pageInfo(index);
  const scale = Math.min(2, 1000 / Math.max(inf.width, inf.height));
  const c = await src.render(index, { scale, annotations: true });
  const g = c.getContext('2d')!;
  const { data, width: w, height: hh } = g.getImageData(0, 0, c.width, c.height);
  let x0 = w;
  let y0 = hh;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < hh; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (data[i] < threshold || data[i + 1] < threshold || data[i + 2] < threshold) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  c.width = c.height = 0;
  if (x1 < 0) return null; // blank page
  return { t: y0 / scale, l: x0 / scale, r: (w - 1 - x1) / scale, b: (hh - 1 - y1) / scale };
}

const crop = fileTool({
  accept: PDF_ACCEPT,
  label: 'Drop a PDF to crop',
  runLabel: 'Crop PDF',
  options: [
    { key: 'mode', label: 'Mode', type: 'segmented', options: [{ value: 'auto', label: 'Remove white space automatically' }, { value: 'manual', label: 'Trim fixed margins' }], default: 'auto', width: 'full' },
    { key: 'pad', label: 'Keep a border of (mm)', type: 'number', default: 5, min: 0, max: 50, showIf: (v) => v.mode === 'auto' },
    { key: 'same', label: 'Use the same crop for every page', type: 'checkbox', default: true, showIf: (v) => v.mode === 'auto', hint: 'Keeps all pages the same size (union of all content).' },
    { key: 't', label: 'Top (mm)', type: 'number', default: 10, min: 0, showIf: (v) => v.mode === 'manual', width: 'sm' },
    { key: 'r', label: 'Right (mm)', type: 'number', default: 10, min: 0, showIf: (v) => v.mode === 'manual', width: 'sm' },
    { key: 'b', label: 'Bottom (mm)', type: 'number', default: 10, min: 0, showIf: (v) => v.mode === 'manual', width: 'sm' },
    { key: 'l', label: 'Left (mm)', type: 'number', default: 10, min: 0, showIf: (v) => v.mode === 'manual', width: 'sm' },
    { key: 'range', label: 'Pages (optional)', type: 'text', placeholder: 'All pages' },
  ],
  run: async (files, o, api) => {
    const src = await PdfSource.open(files[0]);
    const doc = await src.lib();
    const pages = doc.getPages();
    const { parsePages } = await import('./_ui');
    const idx = String(o.range ?? '').trim() ? parsePages(o.range, pages.length, { unique: true }) : pages.map((_, i) => i);
    const num = (v: any) => (Number.isFinite(v) ? Math.max(0, v) : 0);
    let margins: ({ t: number; r: number; b: number; l: number } | null)[] = [];
    if (o.mode === 'auto') {
      for (let k = 0; k < idx.length; k++) {
        api.progress(k / idx.length, `Finding content on page ${idx[k] + 1}…`);
        margins.push(await detectMargins(src, idx[k]));
      }
      const pad = mmToPt(num(o.pad));
      margins = margins.map((m) => (m ? { t: Math.max(0, m.t - pad), r: Math.max(0, m.r - pad), b: Math.max(0, m.b - pad), l: Math.max(0, m.l - pad) } : null));
      if (o.same) {
        const valid = margins.filter(Boolean) as { t: number; r: number; b: number; l: number }[];
        if (valid.length) {
          const u = { t: Math.min(...valid.map((m) => m.t)), r: Math.min(...valid.map((m) => m.r)), b: Math.min(...valid.map((m) => m.b)), l: Math.min(...valid.map((m) => m.l)) };
          margins = margins.map(() => u);
        }
      }
    } else {
      const m = { t: mmToPt(num(o.t)), r: mmToPt(num(o.r)), b: mmToPt(num(o.b)), l: mmToPt(num(o.l)) };
      margins = idx.map(() => m);
    }
    let changed = 0;
    idx.forEach((pi, k) => {
      const m = margins[k];
      if (!m) return;
      const p = pages[pi];
      const box = visibleBox(p);
      const u = unrotateMargins(normRot(p.getRotation().angle), m);
      const w = box.width - u.left - u.right;
      const hh = box.height - u.top - u.bottom;
      if (w < 10 || hh < 10) throw new Error(`The crop on page ${pi + 1} is larger than the page.`);
      p.setCropBox(box.x + u.left, box.y + u.bottom, w, hh);
      p.setMediaBox(box.x + u.left, box.y + u.bottom, w, hh);
      for (const k2 of ['TrimBox', 'BleedBox', 'ArtBox']) p.node.delete(PL.PDFName.of(k2));
      changed++;
    });
    const blob = await saveLib(doc);
    src.destroy();
    return { element: resultPanel({ files: [{ name: outName(files[0].name, '-cropped'), blob }], message: `Cropped ${plural(changed, 'page')}. Content outside the crop is hidden, not deleted.` }) };
  },
});

// ---------------------------------------------------------------------------
/** Prepend/append raw operators to a page's content (in place). */
function wrapContent(doc: PDFDocument, page: PL.PDFPage, matrix: [number, number, number, number, number, number]) {
  page.node.normalize();
  const start = doc.context.register(doc.context.contentStream([PL.pushGraphicsState(), PL.concatTransformationMatrix(...matrix)]));
  const end = doc.context.register(doc.context.contentStream([PL.popGraphicsState()]));
  page.node.wrapContentStreams(start, end);
}

function transformAnnots(doc: PDFDocument, page: PL.PDFPage, s: number, tx: number, ty: number) {
  const annots = page.node.Annots();
  if (!annots) return;
  for (const a of annots.asArray()) {
    const d = doc.context.lookup(a);
    if (!(d instanceof PL.PDFDict)) continue;
    for (const key of ['Rect', 'QuadPoints', 'Vertices', 'L']) {
      const arr = d.lookup(PL.PDFName.of(key));
      if (!(arr instanceof PL.PDFArray)) continue;
      const nums = arr.asArray().map((v, i) => {
        const n = (doc.context.lookup(v) as PL.PDFNumber).asNumber?.() ?? 0;
        return i % 2 === 0 ? n * s + tx : n * s + ty;
      });
      d.set(PL.PDFName.of(key), doc.context.obj(nums));
    }
  }
}

const resize = fileTool({
  accept: PDF_ACCEPT,
  label: 'Drop a PDF to change its page size',
  runLabel: 'Resize pages',
  options: [
    { key: 'size', label: 'New page size', type: 'select', options: [...paperOptions(), { value: 'custom', label: 'Custom size…' }], default: 'A4' },
    { key: 'cw', label: 'Width (mm)', type: 'number', default: 210, min: 20, showIf: (v) => v.size === 'custom', width: 'sm' },
    { key: 'ch', label: 'Height (mm)', type: 'number', default: 297, min: 20, showIf: (v) => v.size === 'custom', width: 'sm' },
    { key: 'orient', label: 'Orientation', type: 'segmented', options: [{ value: 'keep', label: 'Keep each page’s' }, { value: 'portrait', label: 'Portrait' }, { value: 'landscape', label: 'Landscape' }], default: 'keep' },
    { key: 'fit', label: 'Content', type: 'segmented', options: [{ value: 'fit', label: 'Scale to fit' }, { value: 'noenlarge', label: 'Only shrink' }, { value: 'none', label: 'Do not scale' }], default: 'fit' },
  ],
  run: async (files, o, api) => {
    const src = await PdfSource.open(files[0]);
    const doc = await src.lib();
    let [TW, TH] = o.size === 'custom' ? [mmToPt(Number(o.cw) || 210), mmToPt(Number(o.ch) || 297)] : PAPER[o.size];
    const pages = doc.getPages();
    pages.forEach((p, i) => {
      api.progress(i / pages.length);
      const box = visibleBox(p);
      const rot = normRot(p.getRotation().angle);
      const turned = rot % 180 !== 0;
      const dw = turned ? box.height : box.width;
      const dh = turned ? box.width : box.height;
      let tw = Math.min(TW, TH);
      let th = Math.max(TW, TH);
      if (o.orient === 'landscape' || (o.orient === 'keep' && dw > dh)) [tw, th] = [th, tw];
      // target in unrotated orientation
      const [uw, uh] = turned ? [th, tw] : [tw, th];
      let s = Math.min(uw / box.width, uh / box.height);
      if (o.fit === 'none') s = 1;
      if (o.fit === 'noenlarge') s = Math.min(1, s);
      const tx = (uw - box.width * s) / 2 - box.x * s;
      const ty = (uh - box.height * s) / 2 - box.y * s;
      wrapContent(doc, p, [s, 0, 0, s, tx, ty]);
      transformAnnots(doc, p, s, tx, ty);
      p.setMediaBox(0, 0, uw, uh);
      p.setCropBox(0, 0, uw, uh);
      for (const k of ['TrimBox', 'BleedBox', 'ArtBox']) p.node.delete(PL.PDFName.of(k));
    });
    const blob = await saveLib(doc);
    src.destroy();
    return { element: resultPanel({ files: [{ name: outName(files[0].name, `-${o.size === 'custom' ? 'resized' : o.size}`), blob }], message: `Resized ${plural(pages.length, 'page')}. Text and graphics stay vector, links and form fields move with the content.` }) };
  },
});

// ---------------------------------------------------------------------------
const margins = fileTool({
  accept: PDF_ACCEPT,
  label: 'Drop a PDF to add margins',
  runLabel: 'Add margins',
  options: [
    { key: 'all', label: 'Same margin on all sides', type: 'checkbox', default: true },
    { key: 'm', label: 'Margin (mm)', type: 'number', default: 15, min: 0, max: 200, showIf: (v) => v.all },
    { key: 't', label: 'Top (mm)', type: 'number', default: 15, min: 0, showIf: (v) => !v.all, width: 'sm' },
    { key: 'r', label: 'Right (mm)', type: 'number', default: 15, min: 0, showIf: (v) => !v.all, width: 'sm' },
    { key: 'b', label: 'Bottom (mm)', type: 'number', default: 15, min: 0, showIf: (v) => !v.all, width: 'sm' },
    { key: 'l', label: 'Left (mm)', type: 'number', default: 15, min: 0, showIf: (v) => !v.all, width: 'sm' },
    { key: 'mirror', label: 'Mirror left/right on even pages (binding gutter)', type: 'checkbox', default: false },
    { key: 'keepSize', label: 'Keep the original page size (shrink content instead)', type: 'checkbox', default: false },
  ],
  run: async (files, o) => {
    const src = await PdfSource.open(files[0]);
    const doc = await src.lib();
    const v = (x: any) => mmToPt(Number.isFinite(x) ? Math.max(0, x) : 0);
    const base = o.all ? { t: v(o.m), r: v(o.m), b: v(o.m), l: v(o.m) } : { t: v(o.t), r: v(o.r), b: v(o.b), l: v(o.l) };
    doc.getPages().forEach((p, i) => {
      const m = o.mirror && i % 2 === 1 ? { ...base, l: base.r, r: base.l } : base;
      const rot = normRot(p.getRotation().angle);
      const u = unrotateMargins(rot, m);
      const box = visibleBox(p);
      if (o.keepSize) {
        const s = Math.min((box.width - u.left - u.right) / box.width, (box.height - u.top - u.bottom) / box.height);
        if (s <= 0.05) throw new Error('The margins are larger than the page.');
        const tx = box.x + u.left + (box.width - u.left - u.right - box.width * s) / 2 - box.x * s;
        const ty = box.y + u.bottom + (box.height - u.top - u.bottom - box.height * s) / 2 - box.y * s;
        wrapContent(doc, p, [s, 0, 0, s, tx, ty]);
        transformAnnots(doc, p, s, tx, ty);
      } else {
        p.setMediaBox(box.x - u.left, box.y - u.bottom, box.width + u.left + u.right, box.height + u.top + u.bottom);
        p.setCropBox(box.x - u.left, box.y - u.bottom, box.width + u.left + u.right, box.height + u.top + u.bottom);
        for (const k of ['TrimBox', 'BleedBox', 'ArtBox']) p.node.delete(PL.PDFName.of(k));
      }
    });
    const blob = await saveLib(doc);
    src.destroy();
    return { element: resultPanel({ files: [{ name: outName(files[0].name, '-margins'), blob }], message: o.keepSize ? 'Content shrunk to make room for the margins.' : 'Margins added around every page.' }) };
  },
});

// ---------------------------------------------------------------------------
const interleave = fileTool({
  accept: PDF_ACCEPT,
  multiple: true,
  minFiles: 2,
  reorder: true,
  label: 'Drop the front-sides PDF and the back-sides PDF',
  hint: 'First file = front sides (1, 3, 5…), second file = back sides',
  runLabel: 'Merge front & back',
  options: [{ key: 'reverse', label: 'Back sides were scanned in reverse order (last page first)', type: 'checkbox', default: true, hint: 'Usual when you flip the whole stack over and scan it again.' }],
  run: async (files, o) => {
    if (files.length !== 2) throw new Error('Add exactly two PDFs: the front sides first, then the back sides.');
    const front = await PdfSource.open(files[0]);
    const back = await PdfSource.open(files[1]);
    const backIdx = Array.from({ length: back.pageCount }, (_, i) => i);
    if (o.reverse) backIdx.reverse();
    const refs: PageRef[] = [];
    const n = Math.max(front.pageCount, back.pageCount);
    for (let i = 0; i < n; i++) {
      if (i < front.pageCount) refs.push({ key: `f${i}`, src: front, index: i, rotation: 0 });
      if (i < backIdx.length) refs.push({ key: `b${i}`, src: back, index: backIdx[i], rotation: 0 });
    }
    const doc = await assemble(refs);
    const blob = await saveLib(doc);
    const diff = front.pageCount !== back.pageCount;
    front.destroy();
    back.destroy();
    return {
      element: h(
        'div',
        { class: 'tk-col' },
        diff ? notice(`The files have different page counts (${front.pageCount} and ${back.pageCount}). Extra pages were added at the end.`, 'warn') : null,
        resultPanel({ files: [{ name: outName(files[0].name, '-duplex'), blob }], message: `Interleaved into ${plural(refs.length, 'page')}.` }),
      ),
    };
  },
});

export default {
  'pdf-n-up': nup,
  'pdf-booklet': booklet,
  'pdf-crop': crop,
  'pdf-resize': resize,
  'pdf-margins': margins,
  'pdf-interleave': interleave,
} as Record<string, ToolMount>;
