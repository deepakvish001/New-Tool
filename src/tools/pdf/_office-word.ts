/** PDF to Word: reads the pages, takes the pictures and writes the file. */
import { pdfjs } from './_pdfjs';
import type { PdfSource } from './_doc';
import { readPage, watchFonts, type PageData, type Word } from './_office-read';
import { chunks, toLines, type Line } from './_office-tables';
import { OLD_HINDI, PAGE_MARK, findHeadings, flowPage, Lexicon, paragraphs, type Block, type PageFlow, type Para, type Pic } from './_office-flow';
import { fontName, makeDocx, type HeadFoot, type OutPage, type PagePicture } from './_office-docx';

export interface WordOptions {
  pages: number[];
  look: boolean;
  pageBreaks: boolean;
  signal: AbortSignal;
  progress: (done: number, page: number) => void;
}
export interface WordResult {
  blob: Blob;
  flows: PageFlow[];
  headFoot?: HeadFoot;
  /** Page numbers (from 1). */
  scans: number[];
  ocrPages: number;
  oldFonts: string[];
  slanted: number;
  unknown: number;
  counts: { words: number; tables: number; pictures: number };
}

export class Stopped extends Error {
  constructor() {
    super('Stopped.');
  }
}
const breathe = () => new Promise((r) => setTimeout(r));

const toBytes = (c: HTMLCanvasElement, type: string, q?: number) =>
  new Promise<Uint8Array>((ok, no) => c.toBlob((b) => (b ? b.arrayBuffer().then((a) => ok(new Uint8Array(a)), no) : no(new Error('A picture is too large for this browser. Convert fewer pages at a time.'))), type, q));

async function pagePicture(src: PdfSource, index: number, turn: number, signal: AbortSignal): Promise<PagePicture> {
  const page = await src.page(index);
  const vp = page.getViewport({ scale: 1, rotation: (page.rotate + turn) % 360 });
  const scale = Math.min(200 / 72, 2400 / Math.max(vp.width, vp.height));
  const c = await src.render(index, { scale, rotation: turn, intent: 'print', signal });
  const bytes = await toBytes(c, 'image/jpeg', 0.86);
  c.width = c.height = 0;
  return { w: vp.width, h: vp.height, bytes, ext: 'jpeg' };
}

/** Draws one part of a page, without its words unless they belong to the drawing. */
async function takePicture(src: PdfSource, p: PageData, pic: Pic) {
  const page = await src.page(p.index);
  const w = pic.x1 - pic.x0;
  const h = pic.y1 - pic.y0;
  const scale = Math.min(Math.max(pic.px ? pic.px / w : 3, 2), 4.17, 2600 / Math.max(w, h));
  const vp = page.getViewport({ scale, rotation: (page.rotate + p.turn) % 360, offsetX: -pic.x0 * scale, offsetY: -pic.y0 * scale });
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * scale));
  c.height = Math.max(1, Math.round(h * scale));
  const O = pdfjs.OPS as Record<string, number>;
  const words = new Set([O.showText, O.showSpacedText, O.nextLineShowText, O.nextLineSetSpacingShowText]);
  await page.render({
    canvas: c,
    viewport: vp,
    background: 'rgb(255,255,255)',
    operationsFilter: pic.withText ? undefined : (i: number, list: any) => !words.has(list?.fnArray?.[i]),
  } as any).promise;
  // Photos are far smaller as JPEG, drawings and logos stay sharp as PNG.
  const jpeg = await toBytes(c, 'image/jpeg', 0.9);
  const png = w * h * scale * scale > 6e6 ? null : await toBytes(c, 'image/png');
  c.width = c.height = 0;
  pic.data = png && png.length < jpeg.length * 1.6 ? { bytes: png, ext: 'png' } : { bytes: jpeg, ext: 'jpeg' };
}

const picsOf = (blocks: Block[]): Pic[] => blocks.flatMap((b) => (b.kind === 'pic' ? [b] : b.kind === 'table' ? [...b.content.values()].flatMap(picsOf) : []));

// ---------------------------------------------------------------------------
// Lines that stand on every page: header, footer and page number
// ---------------------------------------------------------------------------
function takeHeadFoot(pages: PageData[], lex: Lexicon): HeadFoot | undefined {
  const full = pages.filter((p) => p.words.length);
  if (full.length < 2 || full.length !== pages.length) return;
  const same = full.every((p) => Math.abs(p.w - full[0].w) < 2 && Math.abs(p.h - full[0].h) < 2);
  if (!same) return;
  const all = full.map((p) => toLines(p.words));
  const shape = (l: Line) => l.words.map((w) => w.t).join(' ').replace(/\d+/g, '#');
  const digits = (l: Line) => (l.words.map((w) => w.t).join(' ').match(/\d+/g) ?? []).map(Number);
  const edge = full[0].h;
  let start: number | undefined;
  let notOnFirst = false;
  const drop: Set<Word>[] = full.map(() => new Set());
  const find = (from: 'top' | 'bottom'): Para[] => {
    const out: Para[] = [];
    const ref = full.length > 2 ? 1 : 0;
    for (let k = 0; k < 3; k++) {
      const at = (i: number) => (from === 'top' ? all[i][k] : all[i][all[i].length - 1 - k]);
      const l = at(ref);
      if (!l || (from === 'top' ? l.y > edge * 0.16 : l.y < edge * 0.86)) break;
      // The title line of a table that goes on over the pages is no header.
      if (from === 'top' && (chunks(l).length > 3 || (chunks(l).length > 2 && all[ref].slice(k + 1, k + 4).some((q) => chunks(q).length > 2)))) break;
      const twin = (i: number) => {
        const c = [at(i), from === 'top' ? all[i][k + 1] : all[i][all[i].length - 2 - k], from === 'top' ? all[i][k - 1] : all[i][all[i].length - k]];
        return c.find((q) => q && Math.abs(q.y - l.y) < 2.5 && shape(q) === shape(l));
      };
      const twins = full.map((_, i) => twin(i));
      const missing = twins.map((t, i) => (t ? -1 : i)).filter((i) => i >= 0);
      if (missing.length && !(missing.length === 1 && missing[0] === 0 && full.length > 2)) break;
      // Which number counts the pages?
      const ns = twins.map((t) => (t ? digits(t) : null));
      const width = digits(l).length;
      let pageAt = -1;
      let ok = true;
      for (let d = 0; d < width; d++) {
        const v = ns.map((n) => n?.[d]);
        const from1 = v.findIndex((x) => x !== undefined);
        const steady = v.every((x) => x === undefined || x === v[from1]);
        const counts = v.every((x, i) => x === undefined || x === v[from1]! + (i - from1));
        if (steady) continue;
        if (counts && pageAt < 0 && (start === undefined || start === v[from1]! - from1)) {
          pageAt = d;
          start = v[from1]! - from1;
        } else ok = false;
      }
      if (!ok) break;
      if (missing.length) notOnFirst = true;
      else if (notOnFirst) break;
      const words = l.words.map((w) => ({ ...w }));
      if (pageAt >= 0) {
        // Put a page number field where the counting number stands.
        let d = 0;
        for (let i = 0; i < words.length; i++) {
          const parts = words[i].t.split(/(\d+)/);
          const hit = parts.findIndex((s, j) => j % 2 === 1 && d + (j - 1) / 2 === pageAt);
          d += (parts.length - 1) / 2;
          if (hit < 0) continue;
          const [a, n, b] = [parts.slice(0, hit).join(''), parts[hit], parts.slice(hit + 1).join('')];
          const w = words[i];
          const each = (w.x1 - w.x0) / w.t.length;
          const bits = [
            { ...w, t: a, x1: w.x0 + each * a.length },
            { ...w, t: PAGE_MARK, x0: w.x0 + each * a.length, x1: w.x0 + each * (a.length + n.length), glue: a ? true : w.glue },
            { ...w, t: b, x0: w.x0 + each * (a.length + n.length), glue: true },
          ].filter((q) => q.t);
          words.splice(i, 1, ...bits);
          break;
        }
      }
      // One word after the other: a book has more words than a call can take arguments.
      const box = { l: Infinity, r: -Infinity };
      for (const p of full) for (const w of p.words) (box.l = Math.min(box.l, w.x0)), (box.r = Math.max(box.r, w.x1));
      if (box.l < full[0].w * 0.3) box.r = Math.max(box.r, full[0].w - box.l);
      const ps = paragraphs(toLines(words), { ...box, edge: box.r, lex });
      twins.forEach((t, i) => t?.words.forEach((w) => drop[i].add(w)));
      if (from === 'top') out.push(...ps);
      else out.unshift(...ps);
    }
    return out;
  };
  const header = find('top');
  const footer = find('bottom');
  if (!header.length && !footer.length) return;
  // Pages that hold nothing else keep their words.
  if (full.some((p, i) => p.words.length <= drop[i].size)) return;
  full.forEach((p, i) => (p.words = p.words.filter((w) => !drop[i].has(w))));
  const space = (list: Para[]) => list.forEach((p, i) => (p.before = i ? Math.max(0, p.b0 - list[i - 1].b1 - p.size * 1.17) : 0));
  space(header);
  space(footer);
  return {
    header,
    footer,
    top: header.length ? Math.max(8, header[0].y0 - 2) : 20,
    bottom: footer.length ? Math.max(8, edge - footer[footer.length - 1].y1 - 2) : 20,
    notOnFirst,
    start: start !== undefined && start !== 1 && start >= 0 ? start : undefined,
  };
}

// ---------------------------------------------------------------------------
export async function pdfToWord(src: PdfSource, o: WordOptions): Promise<WordResult> {
  const stop = () => {
    if (o.signal.aborted) throw new Stopped();
  };
  await watchFonts(src);
  const datas: PageData[] = [];
  const lex = new Lexicon();
  const n = o.pages.length;
  if (o.look) {
    const pages: OutPage[] = [];
    for (let i = 0; i < n; i++) {
      stop();
      o.progress(i / n, o.pages[i] + 1);
      pages.push({ picture: await pagePicture(src, o.pages[i], 0, o.signal) });
      await breathe();
    }
    stop();
    const blob = await makeDocx({ pages, title: src.base, body: 11, pageBreaks: true });
    return { blob, flows: [], scans: [], ocrPages: 0, oldFonts: [], slanted: 0, unknown: 0, counts: { words: 0, tables: 0, pictures: n } };
  }
  for (let i = 0; i < n; i++) {
    stop();
    o.progress((i / n) * 0.7, o.pages[i] + 1);
    const p = await readPage(src, o.pages[i]);
    lex.add(p.words);
    datas.push(p);
    if (i % 4 === 3) await breathe();
  }
  const words = datas.reduce((a, p) => a + p.words.length, 0);
  const fonts = new Map<string, number>();
  for (const p of datas) for (const w of p.words) if (OLD_HINDI.test(w.font)) fonts.set(fontName(w.font), (fonts.get(fontName(w.font)) ?? 0) + 1);
  const headFoot = o.pageBreaks ? takeHeadFoot(datas, lex) : undefined;
  const flows: PageFlow[] = [];
  for (const p of datas) {
    flows.push(flowPage(p, lex));
    if (flows.length % 4 === 0) await breathe();
    stop();
  }
  const body = findHeadings(flows);
  const pages: OutPage[] = [];
  let tables = 0;
  let pictures = 0;
  const count = (b: Block[]) => {
    for (const q of b)
      if (q.kind === 'table') {
        if (q.t.cells.length > 1) tables++;
        for (const c of q.content.values()) count(c);
      }
  };
  for (let i = 0; i < n; i++) {
    stop();
    o.progress(0.7 + (i / n) * 0.28, o.pages[i] + 1);
    const f = flows[i];
    if (f.scan) {
      pages.push({ flow: f, picture: await pagePicture(src, o.pages[i], f.data.turn, o.signal) });
      pictures++;
    } else {
      const pics = [...f.floats, ...f.parts.flatMap((p) => p.cols.flatMap((c) => picsOf(c.blocks)))];
      for (const p of pics) {
        stop();
        await takePicture(src, f.data, p);
        pictures++;
      }
      f.parts.forEach((p) => p.cols.forEach((c) => count(c.blocks)));
      pages.push({ flow: f });
    }
    (await src.page(o.pages[i])).cleanup();
    if (i % 4 === 3) await breathe();
  }
  stop();
  const blob = await makeDocx({ pages, title: src.base, body, pageBreaks: o.pageBreaks, headFoot });
  return {
    blob,
    flows,
    headFoot,
    scans: flows.filter((f) => f.scan).map((f) => f.data.index + 1),
    ocrPages: datas.filter((p) => p.scanLayer).length,
    oldFonts: [...fonts].filter(([, c]) => c > 3 || c > words * 0.2).map(([f]) => f),
    slanted: datas.reduce((a, p) => a + p.slanted.length, 0),
    unknown: datas.reduce((a, p) => a + p.unknown, 0),
    counts: { words, tables, pictures },
  };
}
