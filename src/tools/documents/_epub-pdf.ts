/**
 * EPUB to PDF. The browser lays out every chapter in a hidden frame as wide as the page; the place of every word is read
 * from there and written into the PDF. Words in Latin letters become real text in a standard font. All other letters
 * (Hindi, Tamil, Urdu, Chinese...) are drawn by the browser and go in as outlines, with invisible text on top.
 */
import { PDFDocument, PDFName, PDFString, PDFHexString, StandardFonts, type PDFFont, type PDFPage, type PDFRef, type PDFImage } from '@cantoo/pdf-lib';
import { addBlankFont } from '../pdf/_ocr-font';
import { layerOps, type LayerWord } from '../pdf/_ocr-layer';
import { outlines } from '../pdf/_outline';
import { graphemes } from './_docs-draw';
import type { Book, Chapter, TocEntry } from './_epub-read';
import { FAMILY, fillFrame, hindiLetters } from './_epub-page';

export interface PdfLook {
  /** Page in points. */
  paper: [number, number];
  margin: number;
  /** Letter size in points. */
  size: number;
  font: 'serif' | 'sans';
  styles: boolean;
  justify: boolean;
  numbers: boolean;
  contents: boolean;
  /** Title of the contents page. */
  contentsTitle: string;
}
export interface Made {
  blob: Blob;
  pages: number;
  /** Words that are real text, and words that were drawn. */
  real: number;
  drawn: number;
  /** Chapters that could not be read. */
  lost: string[];
}

interface Style {
  bold: boolean;
  italic: boolean;
  mono: boolean;
  size: number;
  color: string;
  css: string;
  /** Part of the line height that is above the baseline. */
  up: number;
  line: '' | 'u' | 's';
}
interface Word {
  t: string;
  x: number;
  top: number;
  w: number;
  h: number;
  s: Style;
}
interface Pic {
  img: HTMLImageElement;
  x: number;
  top: number;
  w: number;
  h: number;
}
interface Box {
  x: number;
  top: number;
  w: number;
  h: number;
  color: string;
}
interface Spot {
  to?: string;
  web?: string;
  x: number;
  top: number;
  w: number;
  h: number;
}

const PX = 0.75; // points per CSS pixel
const n = (v: number) => String(Math.round(v * 100) / 100);
/** Pixels for letter size 1 when a letter is drawn, and steps in one pixel. */
const EM = 84;
const FINE = 10;
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/;
const WHOLE = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc\u0e00-\u0fff\u1000-\u109f\u1780-\u18af]/;

function rgba(c: string): { hex: string; a: number; lum: number } {
  const v = (c.match(/[\d.]+/g) ?? []).map(Number);
  if (/^color\(/.test(c)) for (let i = 0; i < 3; i++) v[i] = (v[i] ?? 0) * 255;
  const [r = 0, g = 0, b = 0, a = 1] = v;
  return { hex: [r, g, b].map((x) => n(x / 255)).join(' '), a, lum: (0.3 * r + 0.59 * g + 0.11 * b) / 255 };
}

export async function epubToPdf(book: Book, o: PdfLook, tick: (part: number, chapter: number, pages: number) => void, signal: AbortSignal): Promise<Made> {
  const [W, H] = o.paper;
  const M = o.margin;
  const foot = o.numbers ? Math.max(0, 16 - Math.max(0, M - 26)) : 0;
  const room = { w: (W - 2 * M) / PX, h: (H - 2 * M - foot) / PX };
  const doc = await PDFDocument.create();
  doc.setTitle(book.title);
  if (book.author) doc.setAuthor(book.author);
  doc.setProducer('Tuloza');
  doc.setCreator('Tuloza');
  if (/^[a-z]{2}/i.test(book.language)) doc.setLanguage(book.language);
  const ctx = doc.context;
  const N = (s: string) => PDFName.of(s);
  await hindiLetters(window);

  // ---- Letters ----
  const std = new Map<string, PDFFont>();
  const chars = new Set<number>();
  const face = (s: Style): { font: PDFFont; key: string } => {
    const i = (s.bold ? 1 : 0) + (s.italic ? 2 : 0);
    const names = s.mono
      ? [StandardFonts.Courier, StandardFonts.CourierBold, StandardFonts.CourierOblique, StandardFonts.CourierBoldOblique]
      : o.font === 'serif'
        ? [StandardFonts.TimesRoman, StandardFonts.TimesRomanBold, StandardFonts.TimesRomanItalic, StandardFonts.TimesRomanBoldItalic]
        : [StandardFonts.Helvetica, StandardFonts.HelveticaBold, StandardFonts.HelveticaOblique, StandardFonts.HelveticaBoldOblique];
    const key = `F${s.mono ? 'm' : 't'}${i}`;
    let f = std.get(key);
    if (!f) std.set(key, (f = doc.embedStandardFont(names[i])));
    return { font: f, key };
  };
  face({ bold: false, italic: false, mono: false } as Style).font.getCharacterSet().forEach((c) => chars.add(c));
  const latin = (s: string) => {
    for (const c of s) if (!chars.has(c.codePointAt(0)!)) return false;
    return true;
  };
  let blank: PDFRef | null = null;
  const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  interface Glyph {
    ref: PDFRef;
    key: string;
    w: number;
    pic?: { left: number; low: number; w: number; h: number };
  }
  const glyphs = new Map<string, Glyph>();
  /** Draws a letter, a syllable or a joined word once. */
  async function glyph(t: string, look: string): Promise<Glyph> {
    const id = `${look}|${t}`;
    const old = glyphs.get(id);
    if (old) return old;
    const font = look.replace('@', String(EM));
    pen.font = font;
    pen.textAlign = 'left';
    pen.direction = RTL.test(t) ? 'rtl' : 'ltr';
    const m = pen.measureText(t);
    const l = Math.ceil(Math.max(0, m.actualBoundingBoxLeft)) + 3;
    const up = Math.ceil(Math.max(0, m.actualBoundingBoxAscent)) + 3;
    const w = Math.min(8000, Math.max(8, Math.ceil(l + Math.max(m.width, m.actualBoundingBoxRight)) + 3));
    const h = Math.max(8, up + Math.ceil(Math.max(0, m.actualBoundingBoxDescent)) + 3);
    pen.canvas.width = w;
    pen.canvas.height = h;
    pen.font = font;
    pen.textAlign = 'left';
    pen.direction = RTL.test(t) ? 'rtl' : 'ltr';
    pen.fillText(t, l, up);
    const d = pen.getImageData(0, 0, w, h).data;
    const alpha = new Uint8Array(w * h);
    let color = false;
    for (let i = 0, j = 3; i < alpha.length; i++, j += 4) {
      alpha[i] = d[j];
      if (d[j] > 100 && d[j - 3] + d[j - 2] + d[j - 1] > 60) color = true;
    }
    const key = `G${glyphs.size}`;
    let g: Glyph;
    if (color) {
      const png = await new Promise<Blob>((res) => pen.canvas.toBlob((b) => res(b!), 'image/png'));
      const im = await doc.embedPng(await png.arrayBuffer());
      g = { ref: im.ref, key, w: m.width / EM, pic: { left: -l / EM, low: (up - h) / EM, w: w / EM, h: h / EM } };
    } else {
      const X = (v: number) => Math.round((v + 0.5 - l) * FINE);
      const Y = (v: number) => Math.round((up - v - 0.5) * FINE);
      let path = '';
      for (const line of outlines(alpha, w, h)) {
        for (let i = 0; i < line.length; i += 2) path += `${X(line[i])} ${Y(line[i + 1])} ${i ? 'l' : 'm'}\n`;
        path += 'h\n';
      }
      const ref = ctx.register(ctx.flateStream(`${path}f*`, { Type: 'XObject', Subtype: 'Form', BBox: [-l * FINE, (up - h) * FINE, (w - l) * FINE, up * FINE] }));
      g = { ref, key, w: m.width / EM };
    }
    glyphs.set(id, g);
    return g;
  }

  // ---- Pages ----
  interface Sheet {
    page: PDFPage;
    ops: string[];
    fonts: Map<string, PDFRef>;
    shapes: Map<string, PDFRef>;
    layer: LayerWord[];
    notes: { ref: PDFRef }[];
  }
  let real = 0;
  let drawn = 0;
  function sheet(at?: number): Sheet {
    const page = at === undefined ? doc.addPage([W, H]) : doc.insertPage(at, [W, H]);
    return { page, ops: [], fonts: new Map(), shapes: new Map(), layer: [], notes: [] };
  }
  /** Writes a word with its left edge at x and the baseline at y (points, from the lower left corner). */
  async function word(p: Sheet, t: string, x: number, y: number, w: number, s: Style, count = true) {
    if (s.color) p.ops.push(`${s.color} rg`);
    const size = s.size;
    if (latin(t)) {
      const { font, key } = face(s);
      p.fonts.set(key, font.ref);
      const own = font.widthOfTextAtSize(t, size);
      const k = own > 0 ? Math.min(160, Math.max(50, (w / own) * 100)) : 100;
      p.ops.push(`BT /${key} ${n(size)} Tf ${n(k)} Tz ${n(x)} ${n(y)} Td ${font.encodeText(`${t} `).toString()} Tj ET`);
      if (count) real++;
      return;
    }
    if (count) drawn++;
    const parts = WHOLE.test(t) ? [t] : graphemes(t);
    // Older browsers cut a joined syllable after its virama: those halves belong together.
    const units: string[] = [];
    for (const c of parts) {
      const last = units[units.length - 1];
      if (last && /[\u094d\u09cd\u0a4d\u0acd\u0b4d\u0c4d\u0ccd\u0d4d][\u200c\u200d]?$/.test(last)) units[units.length - 1] += c;
      else units.push(c);
    }
    const list: (Glyph | null)[] = [];
    for (const u of units) list.push(u.trim() ? await glyph(u, s.css) : null);
    const sum = list.reduce((a, g) => a + (g?.w ?? 0.25), 0) * size;
    const k = sum > 0 ? Math.min(1.5, Math.max(0.6, w / sum)) : 1;
    let at = x;
    for (const g of list) {
      if (g) {
        p.shapes.set(g.key, g.ref);
        const e = (size / EM / FINE) * k;
        const f = size / EM / FINE;
        const q = (v: number) => String(Math.round(v * 1e6) / 1e6);
        p.ops.push(g.pic ? `q ${n(g.pic.w * size * k)} 0 0 ${n(g.pic.h * size)} ${n(at + g.pic.left * size)} ${n(y + g.pic.low * size)} cm /${g.key} Do Q` : `q ${q(e)} 0 0 ${q(f)} ${n(at)} ${n(y)} cm /${g.key} Do Q`);
      }
      at += (g?.w ?? 0.25) * size * k;
    }
    p.layer.push({ text: t, x, y, x2: x + w, y2: y, size: size * 1.2 });
  }
  function close(p: Sheet) {
    if (p.layer.length) {
      blank ??= addBlankFont(doc);
      p.fonts.set('TL', blank);
      // Letters outside the first 65,536 (emoji) have no code in this font.
      p.ops.push(layerOps(p.layer, 'TL', (s) => s.replace(/[\u{10000}-\u{10ffff}]/gu, ' ')));
    }
    const res = ctx.obj({});
    const dict = (m: Map<string, PDFRef>) => {
      const d = ctx.obj({});
      m.forEach((ref, k) => d.set(N(k), ref));
      return d;
    };
    res.set(N('Font'), dict(p.fonts));
    res.set(N('XObject'), dict(p.shapes));
    p.page.node.set(N('Resources'), res);
    p.page.node.set(N('Contents'), ctx.register(ctx.flateStream(p.ops.join('\n'))));
    p.ops = [];
    p.layer = [];
  }

  // ---- Pictures ----
  const photos = new Map<string, PDFImage | null>();
  async function photo(img: HTMLImageElement, w: number, h: number): Promise<PDFImage | null> {
    const key = img.dataset.src ?? img.src.slice(0, 200) + img.src.length;
    const old = photos.get(key);
    if (old !== undefined) return old;
    let out: PDFImage | null = null;
    try {
      const raw = await (await fetch(img.src)).blob();
      const small = raw.size < 1_500_000 && Math.max(img.naturalWidth / (w * PX), img.naturalHeight / (h * PX)) < 4.2;
      if (small && raw.type === 'image/jpeg') out = await doc.embedJpg(await raw.arrayBuffer()).catch(() => null);
      else if (small && raw.type === 'image/png' && raw.size < 400_000) out = await doc.embedPng(await raw.arrayBuffer()).catch(() => null);
      if (!out) {
        // 220 dots per inch are enough on paper.
        const k = Math.min(raw.type === 'image/svg+xml' ? 99 : 1, (w * PX * 3.05) / img.naturalWidth, (h * PX * 3.05) / img.naturalHeight);
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.naturalWidth * k));
        c.height = Math.max(1, Math.round(img.naturalHeight * k));
        const g = c.getContext('2d')!;
        g.fillStyle = '#fff';
        g.fillRect(0, 0, c.width, c.height);
        g.imageSmoothingQuality = 'high';
        g.drawImage(img, 0, 0, c.width, c.height);
        const jpg = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/jpeg', 0.86));
        c.width = c.height = 0;
        if (jpg) out = await doc.embedJpg(await jpg.arrayBuffer());
      }
    } catch {
      out = null;
    }
    photos.set(key, out);
    return out;
  }

  // ---- Places that links lead to ----
  const places = new Map<string, { ref: PDFRef; y: number; no: number }>();
  const links: { from: PDFPage; rect: number[]; to?: string; web?: string }[] = [];

  const frame = document.createElement('iframe');
  frame.title = '';
  frame.tabIndex = -1;
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = `position:fixed;left:-20000px;top:0;width:${Math.round(room.w * 100) / 100}px;height:800px;border:0;visibility:hidden;pointer-events:none`;
  document.body.append(frame);
  const lost: string[] = [];
  let covered = false;
  try {
    for (let i = 0; i < book.spine.length; i++) {
      if (signal.aborted) throw new DOMException('Stopped', 'AbortError');
      tick(i / book.spine.length, i + 1, doc.getPageCount());
      const c = await book.chapter(book.spine[i]);
      if (!c) {
        lost.push(book.spine[i]);
        continue;
      }
      if (!i && book.cover && !c.html.includes(`data-src="${book.cover.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"`)) {
        // Older books keep the cover apart from the chapters.
        const front = await book.chapter(book.cover);
        if (front) await chapter(front, 0);
        covered = doc.getPageCount() > 0;
      }
      await chapter(c, i);
    }
    if (!doc.getPageCount()) throw new Error('No page could be made from this book.');

    const toc = book.toc.map((t) => ({ ...t, at: places.get(`${t.path}#${t.id}`) ?? places.get(`${t.path}#`) })).filter((t) => t.at);
    if (o.contents && toc.length > 1) await contents(toc as any);
    if (o.numbers) await numbers();
    for (const l of links) {
      const at = l.to && (places.get(l.to) ?? places.get(`${l.to.split('#')[0]}#`));
      if (!at && !l.web) continue;
      const note = ctx.obj({ Type: 'Annot', Subtype: 'Link', Rect: l.rect, Border: [0, 0, 0] } as any) as any;
      if (at) note.set(N('Dest'), ctx.obj([at.ref, N('XYZ'), 0, at.y, null as any]));
      else note.set(N('A'), ctx.obj({ Type: 'Action', S: 'URI', URI: PDFString.of(encodeURI(decodeSafe(l.web!)).replace(/[()\\]/g, '\\$&')) } as any));
      l.from.node.addAnnot(ctx.register(note));
    }
    marks(toc as any);
    tick(1, book.spine.length, doc.getPageCount());
    const pages = doc.getPageCount();
    const bytes = await doc.save({ useObjectStreams: true, objectsPerTick: 300 });
    return { blob: new Blob([bytes as BlobPart], { type: 'application/pdf' }), pages, real, drawn, lost };
  } finally {
    frame.remove();
  }

  async function chapter(c: Chapter, no: number) {
    const d = await fillFrame(frame, book, c, { size: o.size / PX, font: o.font, styles: o.styles, justify: o.justify, tall: room.h - 2 });
    const win = frame.contentWindow!;
    const list: Word[] = [];
    const pics: Pic[] = [];
    const boxes: Box[] = [];
    const spots: Spot[] = [];
    const ids: [string, number][] = [];
    /** Bands that may not be cut through. */
    const bands: [number, number][] = [];
    const cuts: number[] = [];
    const looks = new Map<Element, Style | null>();
    const heights = new Map<string, number>();

    const styleOf = (el: Element): Style | null => {
      let s = looks.get(el);
      if (s !== undefined) return s;
      const cs = win.getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none') s = null;
      else {
        const bold = Number(cs.fontWeight) >= 600;
        const italic = cs.fontStyle !== 'normal';
        const mono = /courier/i.test(cs.fontFamily);
        const family = mono ? FAMILY.mono : FAMILY[o.font];
        const css = `${italic ? 'italic ' : ''}${bold ? 700 : 400} @px ${family}`;
        let up = heights.get(css);
        if (up === undefined) {
          pen.font = css.replace('@', '100');
          const m = pen.measureText('x');
          up = m.fontBoundingBoxAscent / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent) || 0.8;
          heights.set(css, up);
        }
        const col = rgba(cs.color);
        const line = el.closest('u, ins') ? 'u' : el.closest('s, del, strike') ? 's' : '';
        s = { bold, italic, mono, size: parseFloat(cs.fontSize) * PX, color: col.hex, css, up, line };
      }
      looks.set(el, s);
      return s;
    };

    const range = d.createRange();
    const put = (t: string, r: DOMRect, s: Style) => {
      if (!t || r.width < 0.1) return;
      list.push({ t, x: r.left, top: r.top, w: r.width, h: r.height, s });
    };
    const texts = d.createTreeWalker(d.body, NodeFilter.SHOW_TEXT);
    let seen = 0;
    for (let node = texts.nextNode() as Text | null; node; node = texts.nextNode() as Text | null) {
      const raw = node.data;
      if (!raw.trim()) continue;
      const el = node.parentElement!;
      const s = styleOf(el);
      if (!s) continue;
      const change = win.getComputedStyle(el).textTransform;
      const cased = (t: string) => (change === 'uppercase' ? t.toLocaleUpperCase() : change === 'lowercase' ? t.toLocaleLowerCase() : change === 'capitalize' ? t.replace(/^\p{L}/u, (x) => x.toLocaleUpperCase()) : t).replace(/[\u00ad\u200b\ufeff]/g, '');
      for (const m of raw.matchAll(/[^\s\u00a0]+/g)) {
        range.setStart(node, m.index!);
        range.setEnd(node, m.index! + m[0].length);
        const rects = [...range.getClientRects()].filter((r) => r.width > 0);
        if (rects.length === 1 && !/[\u3000-\u9fff\uf900-\ufaff\uff00-\uffef]/.test(m[0])) put(cased(m[0]), rects[0], s);
        else if (rects.length) {
          // The word runs over the end of a line: find out letter by letter where it breaks.
          let part = '';
          let from = m.index!;
          let at = from;
          let top: number | null = null;
          const end = (to: number, broken: boolean) => {
            if (!part) return;
            range.setStart(node!, from);
            range.setEnd(node!, to);
            const r = range.getBoundingClientRect();
            put(cased(part) + (broken && part.endsWith('\u00ad') ? '-' : ''), r, s);
          };
          for (const g of graphemes(m[0])) {
            range.setStart(node, at);
            range.setEnd(node, at + g.length);
            const r = range.getClientRects()[0];
            if (r && top !== null && Math.abs(r.top - top) > r.height * 0.5) {
              end(at, true);
              part = '';
              from = at;
            }
            if (r) top = r.top;
            part += g;
            at += g.length;
          }
          end(at, false);
        }
        if (++seen % 4000 === 0) {
          if (signal.aborted) throw new DOMException('Stopped', 'AbortError');
          tick((no + 0.4) / book.spine.length, no + 1, doc.getPageCount());
          await new Promise((res) => setTimeout(res, 0));
        }
      }
    }

    for (const el of d.body.querySelectorAll('*')) {
      if (el.id) ids.push([el.id, el.getBoundingClientRect().top]);
      const name = el.localName;
      if (name === 'a' && el.getAttribute('name')) ids.push([el.getAttribute('name')!, el.getBoundingClientRect().top]);
      if (name === 'a' && (el.hasAttribute('data-to') || el.hasAttribute('data-web')))
        for (const r of el.getClientRects()) if (r.width > 1 && r.height > 1) spots.push({ to: el.getAttribute('data-to') ?? undefined, web: el.getAttribute('data-web') ?? undefined, x: r.left, top: r.top, w: r.width, h: r.height });
      const cs = win.getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      if (name === 'img') {
        const r = el.getBoundingClientRect();
        const im = el as HTMLImageElement;
        if (r.width > 1 && r.height > 1 && im.naturalWidth) {
          // object-fit: contain
          const k = Math.min(r.width / im.naturalWidth, r.height / im.naturalHeight);
          const [w, h] = [im.naturalWidth * k, im.naturalHeight * k];
          pics.push({ img: im, x: r.left + (r.width - w) / 2, top: r.top + (r.height - h) / 2, w, h });
          bands.push([r.top, r.bottom]);
        }
        continue;
      }
      if (cs.display === 'inline') continue;
      const r = el.getBoundingClientRect();
      if (/^(always|page|left|right|recto|verso)$/.test(cs.breakBefore) && r.top > 1) cuts.push(r.top);
      if (/^(always|page|left|right|recto|verso)$/.test(cs.breakAfter)) cuts.push(r.bottom);
      if (r.width < 0.5) continue;
      const ground = rgba(cs.backgroundColor);
      if (ground.a > 0.1 && r.height > 0.5) boxes.push({ x: r.left, top: r.top, w: r.width, h: r.height, color: ground.hex });
      const edge = (side: 'Top' | 'Right' | 'Bottom' | 'Left', b: Omit<Box, 'color'>) => {
        const w = parseFloat((cs as any)[`border${side}Width`]);
        const style = (cs as any)[`border${side}Style`];
        if (w > 0 && style !== 'none' && style !== 'hidden') boxes.push({ ...b, color: rgba((cs as any)[`border${side}Color`]).hex });
      };
      const t = parseFloat(cs.borderTopWidth);
      const b = parseFloat(cs.borderBottomWidth);
      const l = parseFloat(cs.borderLeftWidth);
      const q = parseFloat(cs.borderRightWidth);
      if (t) edge('Top', { x: r.left, top: r.top, w: r.width, h: Math.max(0.6, t) });
      if (b && r.height > 2.5) edge('Bottom', { x: r.left, top: r.bottom - b, w: r.width, h: Math.max(0.6, b) });
      if (l) edge('Left', { x: r.left, top: r.top, w: Math.max(0.6, l), h: r.height });
      if (q) edge('Right', { x: r.right - q, top: r.top, w: Math.max(0.6, q), h: r.height });
      if (name === 'tr' && r.height < room.h * 0.6) bands.push([r.top, r.bottom]);
      // A heading stays with the first lines after it.
      if (/^h[1-6]$/.test(name) && r.height < room.h * 0.4) bands.push([r.top, Math.min(r.bottom + 3.2 * (o.size / PX) * 1.45, r.top + room.h * 0.9)]);
      if (name === 'li' && cs.display === 'list-item' && cs.listStyleType !== 'none') {
        const s = styleOf(el);
        const first = list.find((w) => w.top >= r.top - 2 && w.x >= r.left - 2 && w.top < r.bottom);
        if (s && first) {
          const kids = [...el.parentElement!.children].filter((k) => k.localName === 'li') as HTMLLIElement[];
          const start = (el.parentElement as HTMLOListElement).start || 1;
          const t = marker(cs.listStyleType, (el as HTMLLIElement).value || start + kids.indexOf(el as HTMLLIElement));
          pen.font = s.css.replace('@', String(s.size / PX));
          const w = pen.measureText(t).width;
          const rtl = cs.direction === 'rtl';
          list.push({ t, x: rtl ? r.right + 6 : r.left - w - 6, top: first.top + first.h * first.s.up - first.h * s.up, w, h: first.h, s: { ...s, bold: s.bold, line: '' } });
        }
      }
    }
    for (const w of list) bands.push([w.top, w.top + w.h]);
    bands.sort((a, b) => a[0] - b[0]);
    cuts.sort((a, b) => a - b);

    // Content may begin below the top because of the margin of its first paragraph.
    const bottom = Math.max(0, ...bands.map((b) => b[1]), ...boxes.map((b) => b.top + b.h));
    const top0 = Math.min(bands[0]?.[0] ?? 0, 0);
    const tops: number[] = [top0];
    let from = top0;
    let low = 0;
    while (from < bottom) {
      let cut = from + room.h;
      const wish = cuts.find((x) => x > from + 2 && x < cut);
      if (wish !== undefined && bands.some((b) => b[0] >= from - 1 && b[0] < wish - 1)) cut = wish;
      else if (cut < bottom) {
        while (low < bands.length && bands[low][0] < from) low++;
        for (let again = true; again; ) {
          again = false;
          for (let i = low; i < bands.length && bands[i][0] < cut; i++) {
            const [a, b] = bands[i];
            if (b > cut + 0.5 && a > from + 1 && b - a <= room.h) {
              cut = a;
              again = true;
              break;
            }
          }
        }
      }
      from = cut;
      // Nothing but empty space may be left over.
      if (from < bottom && (bands.some((b) => b[1] > from + 0.5) || boxes.some((b) => b.top + b.h > from + 2))) tops.push(from);
      else break;
    }
    if (tops.length > 1 && !bands.length && !boxes.length) tops.length = 1;

    // An empty chapter (only a place for a link) gets no page of its own.
    const something = list.length || pics.length || boxes.length;
    const first = doc.getPageCount();
    if (something) {
      const pageOf = (y: number) => {
        let a = 0;
        let b = tops.length - 1;
        while (a < b) {
          const m = (a + b + 1) >> 1;
          if (tops[m] <= y + 0.6) a = m;
          else b = m - 1;
        }
        return a;
      };
      const byPage = tops.map(() => ({ words: [] as Word[], pics: [] as Pic[], boxes: [] as Box[] }));
      for (const w of list) byPage[pageOf(w.top)].words.push(w);
      for (const p of pics) byPage[pageOf(p.top)].pics.push(p);
      for (const b of boxes)
        for (let i = pageOf(b.top); i < tops.length && tops[i] < b.top + b.h; i++) {
          const a = Math.max(b.top, tops[i]);
          const z = Math.min(b.top + b.h, tops[i + 1] ?? Infinity);
          if (z > a) byPage[i].boxes.push({ ...b, top: a, h: z - a });
        }
      for (let i = 0; i < tops.length; i++) {
        if (signal.aborted) throw new DOMException('Stopped', 'AbortError');
        const p = sheet();
        const X = (x: number) => M + x * PX;
        const Y = (y: number) => H - M - (y - tops[i]) * PX;
        const part = byPage[i];
        for (const b of part.boxes) p.ops.push(`${b.color} rg ${n(X(b.x))} ${n(Y(b.top + b.h))} ${n(b.w * PX)} ${n(b.h * PX)} re f`);
        for (const v of part.pics) {
          const im = await photo(v.img, v.w, v.h);
          if (!im) continue;
          const key = `I${im.ref.objectNumber}`;
          p.shapes.set(key, im.ref);
          p.ops.push(`q ${n(v.w * PX)} 0 0 ${n(v.h * PX)} ${n(X(v.x))} ${n(Y(v.top + v.h))} cm /${key} Do Q`);
        }
        for (const w of part.words) {
          const base = Y(w.top + w.h * w.s.up);
          await word(p, w.t, X(w.x), base, w.w * PX, w.s);
          if (w.s.line) p.ops.push(`${w.s.color} rg ${n(X(w.x))} ${n(base + (w.s.line === 'u' ? -0.14 : 0.24) * w.s.size)} ${n(w.w * PX)} ${n(w.s.size * 0.06)} re f`);
        }
        for (const l of spots)
          if (pageOf(l.top) === i) links.push({ from: p.page, rect: [X(l.x), Y(l.top + l.h), X(l.x + l.w), Y(l.top)], to: l.to, web: l.web });
        close(p);
        if (i % 10 === 9) {
          tick((no + 0.5 + (0.5 * i) / tops.length) / book.spine.length, no + 1, doc.getPageCount());
          await new Promise((res) => setTimeout(res, 0));
        }
      }
      const mark = (id: string, y: number) => {
        const i = pageOf(Math.max(tops[0], y));
        const key = `${c.path}#${id}`;
        if (!places.has(key)) places.set(key, { ref: doc.getPage(first + i).ref, y: Math.min(H, H - M - (y - tops[i]) * PX + 6), no: first + i });
      };
      mark('', tops[0]);
      for (const [id, y] of ids) mark(id, y);
    } else if (first) places.set(`${c.path}#`, { ref: doc.getPage(first - 1).ref, y: H, no: first - 1 });
  }

  /** Pages with the chapters, their numbers and links, after the cover. Returns how many. */
  async function contents(toc: (TocEntry & { at: { ref: PDFRef; y: number; no: number } })[]): Promise<number> {
    const base: Style = { bold: false, italic: false, mono: false, size: o.size, color: '0.07 0.07 0.07', css: `400 @px ${FAMILY[o.font]}`, up: 0.8, line: '' };
    const head: Style = { ...base, bold: true, size: o.size * 1.5, css: `700 @px ${FAMILY[o.font]}` };
    const wide = (t: string, s: Style) => {
      pen.font = s.css.replace('@', '100');
      return (pen.measureText(t).width / 100) * s.size;
    };
    const line = o.size * 1.55;
    const all: { t: string; x: number; at: (typeof toc)[number]['at']; last: boolean }[][] = [];
    for (const e of toc) {
      const x = Math.min(e.level, 4) * o.size * 1.3;
      const max = W - 2 * M - x - o.size * 3.2;
      const rows: string[] = [];
      let row = '';
      for (const t of e.title.split(' ')) {
        const next = row ? `${row} ${t}` : t;
        if (row && wide(next, base) > max) {
          rows.push(row);
          row = t;
        } else row = next;
      }
      rows.push(row);
      all.push(rows.slice(0, 4).map((t, i, l) => ({ t, x: x + (i ? o.size : 0), at: e.at, last: i === l.length - 1 })));
    }
    const top = H - M;
    const start = top - head.size * 2.4;
    const low = M + foot + line * 0.3;
    // First count the pages, because they move all page numbers.
    let count = 1;
    let y = start;
    for (const e of all) {
      if (y - (e.length - 1) * line < low) {
        count++;
        y = top - o.size;
      }
      y -= e.length * line;
    }
    const at = doc.getPageCount() > 1 && (covered || /cover|titlepage/i.test(book.spine[0])) ? 1 : 0;
    let no = 0;
    let p = sheet(at);
    await line_(p, o.contentsTitle, M, top - head.size, head);
    y = start;
    for (const e of all) {
      if (y - (e.length - 1) * line < low) {
        close(p);
        p = sheet(at + ++no);
        y = top - o.size;
      }
      const from = y;
      for (const r of e) {
        await line_(p, r.t, M + r.x, y, base);
        if (r.last) {
          const t = String(r.at.no + 1 + (r.at.no >= at ? count : 0));
          const w = wide(t, base);
          await word(p, t, W - M - w, y, w, base, false);
          const a = M + r.x + wide(r.t, base) + 5;
          if (W - M - w - 5 > a) p.ops.push(`q 0.6 0.6 0.6 RG 0.5 w [0.5 3] 0 d ${n(a)} ${n(y + 1)} m ${n(W - M - w - 5)} ${n(y + 1)} l S Q`);
        }
        y -= line;
      }
      const note = ctx.obj({ Type: 'Annot', Subtype: 'Link', Rect: [M, y + line - o.size * 0.35, W - M, from + o.size], Border: [0, 0, 0] } as any) as any;
      note.set(N('Dest'), ctx.obj([e[0].at.ref, N('XYZ'), 0, e[0].at.y, null as any]));
      p.page.node.addAnnot(ctx.register(note));
    }
    close(p);
    return count;

    async function line_(q: Sheet, t: string, x: number, yy: number, s: Style) {
      const gap = wide(' ', s);
      // Urdu and Arabic lines keep their order when they stay whole.
      for (const w of RTL.test(t) ? [t] : t.split(' ')) {
        const ww = wide(w, s);
        if (w) await word(q, w, x, yy, ww, s, false);
        x += ww + gap;
      }
    }
  }

  async function numbers() {
    const font = doc.embedStandardFont(o.font === 'serif' ? StandardFonts.TimesRoman : StandardFonts.Helvetica);
    const size = Math.max(7.5, Math.min(10, o.size * 0.85));
    doc.getPages().forEach((p, i) => {
      if (!i && (covered || book.cover)) return; // not on the cover
      const t = String(i + 1);
      const res = p.node.Resources()!;
      const fonts = res.lookup(N('Font')) as any;
      fonts.set(N('FN'), font.ref);
      const ops = `0.35 0.35 0.35 rg BT /FN ${n(size)} Tf 100 Tz ${n((W - font.widthOfTextAtSize(t, size)) / 2)} ${n(Math.max(12, M * 0.5))} Td ${font.encodeText(t).toString()} Tj ET`;
      const old = p.node.get(N('Contents'))!;
      p.node.set(N('Contents'), ctx.obj([old, ctx.register(ctx.stream(ops))] as any));
    });
  }

  /** Bookmarks, as deep as the book has them. */
  function marks(toc: (TocEntry & { at: { ref: PDFRef; y: number } })[]) {
    if (!toc.length) return;
    interface Mark {
      ref: PDFRef;
      e: (typeof toc)[number];
      kids: Mark[];
    }
    const root: Mark = { ref: ctx.nextRef(), e: null as any, kids: [] };
    const path: Mark[] = [root];
    for (const e of toc) {
      const m: Mark = { ref: ctx.nextRef(), e, kids: [] };
      path.length = Math.min(path.length, e.level + 1);
      path[path.length - 1].kids.push(m);
      path.push(m);
    }
    const count = (m: Mark): number => m.kids.reduce((a, k) => a + 1 + count(k), 0);
    const write = (m: Mark, parent: Mark | null, i: number) => {
      const d = ctx.obj({}) as any;
      if (parent) {
        d.set(N('Title'), PDFHexString.fromText(m.e.title));
        d.set(N('Parent'), parent.ref);
        if (i) d.set(N('Prev'), parent.kids[i - 1].ref);
        if (i < parent.kids.length - 1) d.set(N('Next'), parent.kids[i + 1].ref);
        d.set(N('Dest'), ctx.obj([m.e.at.ref, N('XYZ'), 0, m.e.at.y, null as any]));
      } else d.set(N('Type'), N('Outlines'));
      if (m.kids.length) {
        d.set(N('First'), m.kids[0].ref);
        d.set(N('Last'), m.kids[m.kids.length - 1].ref);
        d.set(N('Count'), ctx.obj(parent ? -count(m) : m.kids.length));
      }
      ctx.assign(m.ref, d);
      m.kids.forEach((k, j) => write(k, m, j));
    };
    write(root, null, 0);
    doc.catalog.set(N('Outlines'), root.ref);
    doc.catalog.set(N('PageMode'), N('UseOutlines'));
  }
}

const decodeSafe = (s: string) => {
  try {
    return decodeURI(s);
  } catch {
    return s;
  }
};
function marker(kind: string, i: number): string {
  const roman = (v: number) => {
    let out = '';
    for (const [k, s] of [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']] as const) while (v >= k) [out, v] = [out + s, v - k];
    return out;
  };
  const alpha = (v: number) => (v > 26 ? String.fromCharCode(96 + Math.floor((v - 1) / 26)) : '') + String.fromCharCode(97 + ((v - 1) % 26));
  if (kind === 'circle') return 'o';
  if (kind === 'disc' || kind === 'square') return '•';
  if (kind === 'lower-alpha' || kind === 'lower-latin') return `${alpha(i)}.`;
  if (kind === 'upper-alpha' || kind === 'upper-latin') return `${alpha(i).toUpperCase()}.`;
  if (kind === 'lower-roman') return `${roman(i)}.`;
  if (kind === 'upper-roman') return `${roman(i).toUpperCase()}.`;
  if (kind === 'devanagari' || kind === 'hindi') return `${String(i).replace(/\d/g, (x) => String.fromCharCode(0x966 + +x))}.`;
  return `${i}.`;
}
