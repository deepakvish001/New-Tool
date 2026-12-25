/**
 * Reads one PDF page for PDF to Word and PDF to Excel: words with place, font and colour, straight lines,
 * coloured boxes, pictures, drawings and links. All coordinates are points, y down, as the page is shown.
 */
import { pdfjs, charSpan, type PDFPageProxy } from './_pdfjs';
import { PL, type PdfSource } from './_doc';
import { N, lookup, dictOf, decodeStream } from './_inspect';

export interface Word {
  t: string;
  x0: number;
  x1: number;
  /** Baseline. */
  y: number;
  size: number;
  font: string;
  bold: boolean;
  italic: boolean;
  color: string;
  /** No space between this word and the one before it on the same line. */
  glue: boolean;
  /** Invisible text, as OCR programs lay over a scan. */
  hidden?: boolean;
  link?: string;
  under?: boolean;
  strike?: boolean;
  up?: 'superscript' | 'subscript';
  rtl?: boolean;
}
export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
/** A straight horizontal or vertical line. */
export interface Rule {
  /** y of a horizontal line, x of a vertical one. */
  at: number;
  from: number;
  to: number;
  w: number;
  color: string;
}
export interface Fill extends Box {
  color: string;
}
export interface PageData {
  index: number;
  w: number;
  h: number;
  /** Rotation to pass to render() so that a picture of the page matches these coordinates. */
  turn: number;
  words: Word[];
  hor: Rule[];
  ver: Rule[];
  fills: Fill[];
  images: (Box & { px: number })[];
  drawings: Box[];
  /** Stamps and notes that are kept as a picture with their words. */
  stamps: Box[];
  /** Words left out because they stand sideways or slanted. */
  slanted: string[];
  /** The words come from an invisible layer over a scanned picture. */
  scanLayer: boolean;
  /** Characters the file gives no letter for. */
  unknown: number;
  /** Nothing is painted on the page. */
  blank: boolean;
}

type M = number[];
const mul = (a: M, b: M): M => pdfjs.Util.transform(a, b);
const pt = (m: M, x: number, y: number): [number, number] => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
const boxOf = (m: M, x0: number, y0: number, x1: number, y1: number): Box => {
  const p = [pt(m, x0, y0), pt(m, x1, y0), pt(m, x0, y1), pt(m, x1, y1)];
  return { x0: Math.min(...p.map((q) => q[0])), y0: Math.min(...p.map((q) => q[1])), x1: Math.max(...p.map((q) => q[0])), y1: Math.max(...p.map((q) => q[1])) };
};
export const meet = (a: Box, b: Box): Box => ({ x0: Math.max(a.x0, b.x0), y0: Math.max(a.y0, b.y0), x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1) });
export const join = (a: Box, b: Box): Box => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) });
export const area = (b: Box) => Math.max(0, b.x1 - b.x0) * Math.max(0, b.y1 - b.y0);
export const touches = (a: Box, b: Box, d = 0) => a.x0 <= b.x1 + d && b.x0 <= a.x1 + d && a.y0 <= b.y1 + d && b.y0 <= a.y1 + d;
export const inside = (b: Box, x: number, y: number, d = 0) => x >= b.x0 - d && x <= b.x1 + d && y >= b.y0 - d && y <= b.y1 + d;
export const wordBox = (w: Word): Box => ({ x0: w.x0, x1: w.x1, y0: w.y - w.size * 0.8, y1: w.y + w.size * 0.22 });

// ---------------------------------------------------------------------------
// Font names. pdf.js does not hand them over, but its converted font files hold them.
// ---------------------------------------------------------------------------
const named = new WeakMap<object, string>();
const watched = new WeakSet<object>();

function nameInFont(d: Uint8Array): string {
  const v = new DataView(d.buffer, d.byteOffset, d.byteLength);
  for (let i = 0, n = v.getUint16(4); i < n; i++) {
    const q = 12 + i * 16;
    if (String.fromCharCode(d[q], d[q + 1], d[q + 2], d[q + 3]) !== 'name') continue;
    const at = v.getUint32(q + 8);
    const store = at + v.getUint16(at + 4);
    let found = '';
    for (let k = 0, c = v.getUint16(at + 2); k < c; k++) {
      const r = at + 6 + k * 12;
      const id = v.getUint16(r + 6);
      if (id !== 6 && id !== 4) continue;
      const raw = d.subarray(store + v.getUint16(r + 10), store + v.getUint16(r + 10) + v.getUint16(r + 8));
      const s = new TextDecoder(v.getUint16(r) === 1 ? 'latin1' : 'utf-16be').decode(raw);
      if (s && (!found || id === 6)) found = s;
      if (id === 6 && s) return s;
    }
    return found;
  }
  return '';
}

/** Must run before the first page of the file is read. */
export async function watchFonts(src: PdfSource) {
  const loader = ((await src.pdfjs()) as any)._transport?.fontLoader;
  if (!loader || watched.has(loader)) return;
  watched.add(loader);
  const bind = loader.bind.bind(loader);
  loader.bind = (font: any) => {
    try {
      const name = font.data ? nameInFont(font.data) : (font.systemFontInfo?.baseFontName ?? '');
      if (name) named.set(font, name.replace(/^[A-Z]{6}\+/, ''));
    } catch {
      /* the look of the font is still known */
    }
    return bind(font);
  };
}

interface FontInfo {
  name: string;
  bold: boolean;
  italic: boolean;
}
function fontInfo(page: any, id: string, family: string): FontInfo {
  let f: any = null;
  try {
    f = page.commonObjs.has(id) ? page.commonObjs.get(id) : null;
  } catch {
    /* not there */
  }
  const name = (f && named.get(f)) || f?.systemFontInfo?.baseFontName?.replace(/^[A-Z]{6}\+/, '') || (/mono/.test(family) ? 'Courier' : /sans/.test(family) ? 'Helvetica' : 'Times-Roman');
  return {
    name,
    bold: !!(f?.bold || f?.black) || /bold|black|heavy|semibold|demi(?!n)|[-,]?Bd\b/i.test(name),
    italic: !!f?.italic || /italic|oblique|[-,]It\b/i.test(name),
  };
}

// ---------------------------------------------------------------------------
// The words a file spells out itself ("ActualText"): the only right source for Hindi from Chrome and Word.
// ---------------------------------------------------------------------------
interface Mark {
  tag: string;
  text: string | null;
}
/** "/Text#20body" is the name "Text body", as pdf.js gives it. */
const nameOf = (s: string) => s.slice(1).replace(/#([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
function marksOf(doc: PL.PDFDocument, pageIndex: number): Mark[] {
  const out: Mark[] = [];
  const page = doc.getPages()[pageIndex];
  const latin = new TextDecoder('latin1');
  const visit = (code: string, res: PL.PDFDict | undefined, depth: number) => {
    const props = dictOf(doc, res?.get(N('Properties')));
    const forms = dictOf(doc, res?.get(N('XObject')));
    let i = 0;
    const n = code.length;
    // The last two operands are enough for every operator that matters here.
    let a = '';
    let b = '';
    const push = (s: string) => ((a = b), (b = s));
    const str = () => {
      const s = i;
      let d = 0;
      for (; i < n; i++) {
        const c = code[i];
        if (c === '\\') i++;
        else if (c === '(') d++;
        else if (c === ')' && --d === 0) {
          i++;
          break;
        }
      }
      return code.slice(s, i);
    };
    while (i < n) {
      const c = code[i];
      if (c === '(') push(str());
      else if (c === '<' && code[i + 1] === '<') {
        const s = i;
        let d = 0;
        for (; i < n; ) {
          if (code[i] === '(') str();
          else if (code.startsWith('<<', i)) (d++, (i += 2));
          else if (code.startsWith('>>', i)) {
            i += 2;
            if (--d === 0) break;
          } else i++;
        }
        push(code.slice(s, i));
      } else if (c === '<') {
        const e = code.indexOf('>', i);
        push(code.slice(i, e + 1));
        i = e < 0 ? n : e + 1;
      } else if (c === '%') {
        while (i < n && code[i] !== '\n' && code[i] !== '\r') i++;
      } else if (/[\s[\]{}>)]/.test(c)) i++;
      else {
        const m = /^\/?[^\s()<>[\]{}/%]*/.exec(code.slice(i, i + 200))![0] || c;
        i += m.length;
        if (m[0] === '/') push(m);
        else if (m === 'BMC') out.push({ tag: nameOf(b), text: null });
        else if (m === 'BDC') out.push({ tag: nameOf(a), text: b.startsWith('<<') ? inline(b) : spelled(dictOf(doc, props?.get(N(b.slice(1))))) });
        else if (m === 'Do' && depth < 8) {
          const s = lookup(doc, forms?.get(N(b.slice(1))));
          if (s instanceof PL.PDFStream && s.dict.get(N('Subtype')) === N('Form')) {
            const bytes = decodeStream(s);
            if (bytes) visit(latin.decode(bytes), dictOf(doc, s.dict.get(N('Resources'))) ?? res, depth + 1);
          }
        } else if (m === 'ID') {
          const e = /\sEI(?=[\s])/g;
          e.lastIndex = i;
          const f = e.exec(code);
          i = f ? f.index + 3 : n;
        } else if (/^[-+.\d]/.test(m)) push(m);
      }
    }
  };
  const spelled = (d: PL.PDFDict | undefined): string | null => {
    const v = lookup(doc, d?.get(N('ActualText')));
    return v instanceof PL.PDFString || v instanceof PL.PDFHexString ? v.decodeText() : null;
  };
  const inline = (s: string): string | null => {
    const m = /\/ActualText\s*(<[^>]*>|\()/.exec(s);
    if (!m) return null;
    try {
      if (m[1] !== '(') return PL.PDFHexString.of(m[1].slice(1, -1).replace(/\s+/g, '')).decodeText();
      let d = 0;
      let k = m.index + m[0].length - 1;
      const from = k + 1;
      for (; k < s.length; k++) {
        if (s[k] === '\\') k++;
        else if (s[k] === '(') d++;
        else if (s[k] === ')' && --d === 0) break;
      }
      return PL.PDFString.of(s.slice(from, k)).decodeText();
    } catch {
      return null;
    }
  };
  const c = lookup(doc, page.node.get(N('Contents')));
  const parts = c instanceof PL.PDFArray ? c.asArray().map((x) => lookup(doc, x)) : [c];
  const code = parts.map((s) => decodeStream(s)).map((d) => (d ? latin.decode(d) : '')).join('\n');
  visit(code, page.node.Resources(), 0);
  return out;
}

/** pdf-lib copy of the file, loaded only when a page has marked text. One per file. */
const libs = new WeakMap<PdfSource, Promise<PL.PDFDocument | null>>();
const libOf = (src: PdfSource) => {
  let p = libs.get(src);
  if (!p) libs.set(src, (p = src.lib().catch(() => null)));
  return p;
};

// ---------------------------------------------------------------------------
// Hindi written in the order it is drawn: "ि" before its letter, reph after the syllable.
// ---------------------------------------------------------------------------
const C = '[\\u0915-\\u0939\\u0958-\\u095F]\\u093C?';
const CLUSTER = `(?:${C}\\u094D)*${C}`;
const RE_I = new RegExp(`\\u093F(${CLUSTER})`, 'g');
const RE_REPH = new RegExp(`(${CLUSTER}[\\u093E-\\u094C\\u0901\\u0902]*)\\u0930\\u094D`, 'g');
function drawnOrder(words: Word[]): boolean {
  let bad = 0;
  let all = 0;
  for (const w of words)
    for (let i = w.t.indexOf('\u093F'); i >= 0; i = w.t.indexOf('\u093F', i + 1)) {
      all++;
      if (i === 0 || !/[\u0915-\u0939\u0958-\u095F\u093C]/.test(w.t[i - 1])) bad++;
    }
  return bad >= 2 && bad > all * 0.4;
}
const readingOrder = (t: string) => t.replace(RE_I, '$1\u093F').replace(RE_REPH, '\u0930\u094D$1');

// ---------------------------------------------------------------------------
export async function readPage(src: PdfSource, index: number): Promise<PageData> {
  const page = await src.page(index);
  let turn = 0;
  const tc = await page.getTextContent({ includeMarkedContent: true });
  // A page whose text runs sideways is turned first.
  const dirs = [0, 0, 0, 0];
  const base = page.getViewport({ scale: 1 }).transform;
  for (const it of tc.items as any[]) {
    if (!it.str?.trim()) continue;
    const m = mul(base, it.transform);
    dirs[((Math.round((Math.atan2(m[1], m[0]) * 180) / Math.PI / 90) % 4) + 4) % 4] += it.str.length;
  }
  const most = dirs.indexOf(Math.max(...dirs));
  if (most && dirs[most] > 0.7 * dirs.reduce((a, b) => a + b, 0)) turn = (4 - most) * 90;
  const vp = page.getViewport({ scale: 1, rotation: (page.rotate + turn) % 360 });
  const ops = await page.getOperatorList();
  const g = graphics(page, ops, vp.transform, { x0: 0, y0: 0, x1: vp.width, y1: vp.height });

  let marks: Mark[] = [];
  const begins = (tc.items as any[]).filter((i) => i.type === 'beginMarkedContentProps' || i.type === 'beginMarkedContent');
  if (begins.some((i) => i.tag === 'Span' || i.tag === 'ActualText')) {
    const lib = await libOf(src);
    try {
      if (lib) marks = marksOf(lib, index);
    } catch {
      marks = [];
    }
    if (marks.length !== begins.length || marks.some((m, i) => begins[i].tag && m.tag !== begins[i].tag)) marks = [];
  }

  const fonts = new Map<string, FontInfo>();
  const words: Word[] = [];
  const slanted: string[] = [];
  let unknown = 0;
  let glue = false;
  let last: Word | null = null;
  const add = (str: string, m: M, width: number, fontName: string, rtl: boolean) => {
    if (/[\u0590-\u08FF\uFB50-\uFDFF\uFE70-\uFEFC]/.test(str)) rtl = true;
    const size = Math.hypot(m[2], m[3]) || 10;
    unknown += (str.match(/[\u0000\uFFFD]/g) ?? []).length;
    str = str.replace(/[\u0000-\u0008\u000B-\u001F\uFFFD\uFFFE\uFFFF\u00AD]/g, '');
    if (!str.trim()) {
      glue = false;
      return;
    }
    if (Math.abs(m[1]) > 0.06 * Math.abs(m[0]) || m[0] <= 0) {
      slanted.push(str.trim());
      glue = false;
      return;
    }
    let f = fonts.get(fontName);
    if (!f) fonts.set(fontName, (f = fontInfo(page, fontName, (tc.styles as any)[fontName]?.fontFamily ?? '')));
    const [x, y] = [m[4], m[5]];
    // Where each word starts and ends, taken from the painted letters when they agree with the text.
    const parts = str.trim().split(/\s+/);
    let runs: [number, number][] = [];
    if (parts.length > 1 && !rtl) {
      for (const [gx, gw, blank] of g.glyphsAt(y, x - 0.3, x + width + 0.3).sort((a, b) => a[0] - b[0])) {
        const e = runs[runs.length - 1];
        if (blank) runs.push([NaN, NaN]);
        else if (e && !(gx - e[1] > size * 0.1)) {
          if (Number.isNaN(e[0])) runs[runs.length - 1] = [gx, gx + gw];
          else e[1] = Math.max(e[1], gx + gw);
        } else runs.push([gx, gx + gw]);
      }
      runs = runs.filter((r) => !Number.isNaN(r[0]));
      if (runs.length !== parts.length) runs = [];
    }
    let word = 0;
    const re = /\S+/g;
    for (let k = re.exec(str); k; k = re.exec(str)) {
      const [a, b] = str.length === k[0].length ? [0, 1] : charSpan(str, k.index, k.index + k[0].length, /courier|mono|consol/i.test(f.name) ? 'monospace' : /times|serif|georgia|cambria|garamond|roman/i.test(f.name) ? 'serif' : 'sans-serif');
      const exact = runs[word++];
      const x0 = exact ? exact[0] : rtl ? x + width * (1 - b) : x + width * a;
      const x1 = exact ? exact[1] : rtl ? x + width * (1 - a) : x + width * b;
      const near = last && Math.abs(last.y - y) < Math.max(size, last.size) * 0.6 && x0 - last.x1 < size * 0.17 && x0 - last.x1 > -size * 0.5;
      const w: Word = { t: k[0], x0, x1, y, size, font: f.name, bold: f.bold, italic: f.italic, color: '', glue: !!near && glue && k.index === 0, rtl: rtl || undefined };
      const paint = g.paintAt((x0 + x1) / 2, y);
      if (paint) {
        w.color = paint.color;
        if (paint.mode === 3 || paint.mode === 7) w.hidden = true;
        if (paint.mode === 2) w.bold = true;
      }
      if (x1 < 0 || x0 > vp.width || y < 0 || y - size > vp.height) continue;
      // One word in several pieces (letters placed one by one, or Hindi syllables).
      if (w.glue && last && last.font === w.font && last.color === w.color && Math.abs(last.size - w.size) < 0.1 && last.y === w.y && !!last.rtl === rtl) {
        // Urdu runs to the left, so a piece on the right comes first.
        last.t = rtl ? w.t + last.t : last.t + w.t;
        last.x1 = Math.max(last.x1, w.x1);
      } else {
        words.push(w);
        last = w;
      }
      glue = true;
    }
    if (/\s$/.test(str)) glue = false;
  };

  let mark = -1;
  const open: (string | null)[] = [];
  let held: { m: M; x1: number; font: string; seen: string } | null = null;
  // LibreOffice gives some Hindi letters the code of a space, so pdf.js drops them. The spelled out text has them;
  // where they stand is found among the painted letters.
  let blank: { m: M; w: number } | null = null;
  let found = false;
  let orphan: { t: string; font: string } | null = null;
  const letter = /[\u0904-\u0939\u0958-\u0961A-Za-z\u0980-\u0D7F]/;
  const place = (m: M, w: number): { x: number; space: boolean } => {
    const size = Math.hypot(m[2], m[3]) || 10;
    const l = g.glyphsAt(m[5], m[4] - 0.3, m[4] + w + 0.3).sort((a, b) => b[1] - a[1])[0];
    const x = l ? l[0] : m[4];
    return { x, space: x - m[4] > size * 0.12 };
  };
  for (const it of tc.items as any[]) {
    if (it.type?.startsWith('begin')) {
      mark++;
      open.push(marks[mark]?.text ?? null);
      if (open.filter((t) => t !== null).length === 1 && open[open.length - 1] !== null) held = null;
      continue;
    }
    if (it.type === 'endMarkedContent') {
      const t = open.pop();
      if (t !== null && t !== undefined && !open.some((x) => x !== null)) {
        if (held) {
          const first = letter.exec(t)?.[0];
          if (blank && first && !held.seen.includes(first) && blank.w > 0.45 * Math.hypot(held.m[2], held.m[3])) {
            const at = place(blank.m, blank.w);
            glue = !at.space;
            found = true;
            add(t, [...held.m.slice(0, 4), at.x, held.m[5]], held.x1 - at.x, held.font, false);
          } else {
            add(t, held.m, held.x1 - held.m[4], held.font, false);
            found = false;
          }
          held = null;
        } else if (letter.test(t)) orphan = { t, font: words[words.length - 1]?.font ?? '' };
      }
      blank = null;
      continue;
    }
    const m = mul(vp.transform, it.transform);
    if (open.some((t) => t !== null)) {
      if (!it.str.trim()) {
        if (!held && it.str) {
          // After a letter that was found again, only the distance to it tells whether there is a space.
          glue = found;
          blank = { m, w: it.width };
        }
      } else if (!held) held = { m, x1: m[4] + it.width, font: it.fontName, seen: it.str };
      else {
        held.x1 = Math.max(held.x1, m[4] + it.width);
        held.seen += it.str;
      }
      continue;
    }
    if (orphan && it.str && !it.str.trim()) {
      const at = place(m, it.width);
      glue = !at.space;
      const size = Math.hypot(m[2], m[3]) || 10;
      const wide = g.glyphsAt(m[5], at.x - 0.3, at.x + 0.3)[0]?.[1] ?? size * 0.6;
      add(orphan.t, [...m.slice(0, 4), at.x, m[5]], wide, it.fontName, false);
      glue = m[4] + it.width - at.x - wide < size * 0.12;
      orphan = null;
      continue;
    }
    if (it.str?.trim()) orphan = null;
    if (it.str) add(it.str, m, it.width, it.fontName, it.dir === 'rtl');
    if (it.str?.trim()) found = false;
    if (it.hasEOL) glue = false;
  }

  if (words.some((w) => /[\u0915-\u0939]/.test(w.t)) && !marks.some((m) => m.text) && drawnOrder(words)) for (const w of words) if (/[\u0900-\u097F]/.test(w.t)) w.t = readingOrder(w.t);

  // A tick box is written as a sign, so its drawing is not needed.
  const { ticks, stamps } = await annotations(page, vp, words);
  for (const b of ticks) {
    const out = (x: Box) => !(x.x0 > b.x0 - 1.5 && x.x1 < b.x1 + 1.5 && x.y0 > b.y0 - 1.5 && x.y1 < b.y1 + 1.5);
    g.drawings = g.drawings.filter(out);
    g.fills = g.fills.filter(out);
    g.dots = g.dots.filter(([x, y]) => !inside(b, x, y));
    g.hor = g.hor.filter((r) => out({ x0: r.from, x1: r.to, y0: r.at, y1: r.at }));
    g.ver = g.ver.filter((r) => out({ x0: r.at, x1: r.at, y0: r.from, y1: r.to }));
  }
  let list = dedupe(words);
  for (const [cx, cy, d] of g.dots) {
    // A list dot drawn as a small filled circle.
    const line = list.filter((w) => w.x0 > cx && w.x0 - cx < 34 && cy < w.y && cy > w.y - w.size * 0.75 && d < w.size * 0.65).sort((a, b) => a.x0 - b.x0)[0];
    if (line && !list.some((w) => w.x1 > cx - 14 && w.x1 < cx + d && Math.abs(w.y - line.y) < 3)) list.push({ ...line, t: '•', x0: cx - d / 2, x1: cx + d / 2, bold: false, italic: false, glue: false, link: undefined, font: 'Arial' });
    else if (!line) g.drawings.push({ x0: cx - d / 2, x1: cx + d / 2, y0: cy - d / 2, y1: cy + d / 2 });
  }

  // Text over or under a full page picture.
  const full = { x0: 0, y0: 0, x1: vp.width, y1: vp.height };
  const covers = g.images.filter((i) => area(meet(i, full)) > 0.8 * area(full));
  let scanLayer = false;
  if (covers.length && list.length) {
    const under = list.filter((w) => w.hidden || (g.paintAt((w.x0 + w.x1) / 2, w.y)?.op ?? 1e9) < covers[0].op).length;
    if (under > 0.8 * list.length) {
      scanLayer = true;
      g.images = g.images.filter((i) => !covers.includes(i));
    }
  }
  if (!scanLayer) list = list.filter((w) => !w.hidden);
  else for (const w of list) if (w.hidden) w.color = '#000000';
  ({ hor: g.hor, ver: g.ver } = { hor: mergeRules(g.hor), ver: mergeRules(g.ver) });
  g.hor = underlines(list, g.hor);
  page.cleanup();
  const paper = (f: Fill) => f.color === '#ffffff';
  const empty = !list.length && !slanted.length && !unknown && ![g.images, g.drawings, g.dots, stamps, g.hor, g.ver].some((l) => l.length) && g.fills.every(paper);
  return { index, blank: empty, w: vp.width, h: vp.height, turn, words: list, hor: g.hor, ver: g.ver, fills: g.fills, images: g.images, drawings: g.drawings, stamps, slanted, scanLayer, unknown };
}

/** The same words painted twice (shadow, or bold made by printing twice) count once. */
function dedupe(words: Word[]): Word[] {
  const seen = new Map<string, Word[]>();
  return words.filter((w) => {
    const l = seen.get(w.t) ?? [];
    const twin = l.find((o) => Math.abs(o.x0 - w.x0) < w.size * 0.13 && Math.abs(o.y - w.y) < w.size * 0.13);
    if (twin) {
      if (Math.abs(twin.x0 - w.x0) > 0.05 && twin.color === w.color) twin.bold = true;
      if (w.color !== twin.color) twin.color = w.color; // the last one painted is on top
      return false;
    }
    l.push(w);
    seen.set(w.t, l);
    return true;
  });
}

/** Adds link targets and form answers to the words. Gives back where tick boxes and stamps are. */
async function annotations(page: PDFPageProxy, vp: any, words: Word[]): Promise<{ ticks: Box[]; stamps: Box[] }> {
  const ticks: Box[] = [];
  const stamps: Box[] = [];
  let list: any[] = [];
  try {
    list = await page.getAnnotations({ intent: 'display' });
  } catch {
    return { ticks, stamps };
  }
  for (const a of list) {
    if (!a.rect || (a.annotationFlags ?? 0) & 2) continue;
    const r = boxOf(vp.transform, a.rect[0], a.rect[1], a.rect[2], a.rect[3]);
    const url = a.url ?? a.unsafeUrl;
    if (a.subtype === 'Link' && /^(https?|mailto|tel|ftp):/i.test(url ?? '')) {
      for (const w of words) if (inside(r, (w.x0 + w.x1) / 2, w.y - w.size * 0.3, 1)) w.link = url;
    } else if (a.hasAppearance && (a.subtype === 'Stamp' || (a.subtype === 'FreeText' && !a.contentsObj?.str))) stamps.push(r);
    else if (a.subtype === 'Widget' || a.subtype === 'FreeText') {
      let t = a.subtype === 'FreeText' ? (a.contentsObj?.str ?? '') : Array.isArray(a.fieldValue) ? a.fieldValue.join(', ') : a.fieldValue;
      if (a.checkBox || a.radioButton) ticks.push(r), (t = a.fieldValue && a.fieldValue !== 'Off' && (a.fieldValue === a.exportValue || a.fieldValue === a.buttonValue) ? '☑' : '☐');
      else if (a.pushButton || a.fieldType === 'Sig' || typeof t !== 'string') continue;
      const rows = t.split(/\r\n?|\n/);
      const size = Math.min(a.defaultAppearanceData?.fontSize || 11, Math.max(6, (r.y1 - r.y0) * 0.8));
      rows.forEach((row, i) => {
        let x = r.x0 + 2;
        const y = rows.length > 1 || a.multiLine ? r.y0 + size * (1 + i * 1.2) : (r.y0 + r.y1) / 2 + size * 0.33;
        for (const s of row.split(/\s+/).filter(Boolean)) {
          const wd = s.length * size * 0.5;
          words.push({ t: s, x0: x, x1: x + wd, y, size, font: 'Helvetica', bold: false, italic: false, color: '#000000', glue: false });
          x += wd + size * 0.28;
        }
      });
    }
  }
  return { ticks, stamps };
}

// ---------------------------------------------------------------------------
// Lines, boxes, pictures and text colours
// ---------------------------------------------------------------------------
interface Paint {
  x0: number;
  x1: number;
  y: number;
  color: string;
  mode: number;
  op: number;
  /** Letters: start, width, and whether it is a space. */
  at: [number, number, boolean][];
}
interface State {
  m: M;
  clip: Box;
  fill: string;
  stroke: string;
  lw: number;
  size: number;
  cs: number;
  ws: number;
  hs: number;
  rise: number;
  lead: number;
  mode: number;
  fscale: number;
}
const hex = (c: unknown): string => (typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c) ? c.toLowerCase() : '#000000');

function graphics(page: any, ops: any, view: M, pageBox: Box) {
  const O = pdfjs.OPS as Record<string, number>;
  const hor: Rule[] = [];
  const ver: Rule[] = [];
  const fills: Fill[] = [];
  const images: (Box & { px: number; op: number })[] = [];
  const drawings: Box[] = [];
  const dots: [number, number, number][] = [];
  const paints = new Map<number, Paint[]>();
  let s: State = { m: view, clip: pageBox, fill: '#000000', stroke: '#000000', lw: 1, size: 10, cs: 0, ws: 0, hs: 1, rise: 0, lead: 0, mode: 0, fscale: 0.001 };
  const before: State[] = [];
  let tm: M = [1, 0, 0, 1, 0, 0];
  let lm: M = tm;
  let clipNext = false;
  const save = () => before.push({ ...s });
  const back = () => (s = before.pop() ?? s);
  const move = (x: number, y: number) => (tm = lm = mul(lm, [1, 0, 0, 1, x, y]));
  const show = (glyphs: any[], op: number) => {
    const at = mul(s.m, mul(tm, [1, 0, 0, 1, 0, s.rise]));
    let adv = 0;
    const places: [number, number, boolean][] = [];
    for (const gl of glyphs ?? []) {
      if (typeof gl === 'number') adv -= (gl / 1000) * s.size * s.hs;
      else if (gl) {
        const w = (gl.width ?? 0) * s.fscale * s.size * s.hs;
        if (w) places.push([adv, w, !gl.unicode?.trim()]);
        adv += w + (s.cs + (gl.isSpace ? s.ws : 0)) * s.hs;
      }
    }
    const w = mul(s.m, mul(tm, [1, 0, 0, 1, adv, s.rise]));
    tm = mul(tm, [1, 0, 0, 1, adv, 0]);
    const y = at[5];
    const k0 = adv ? (w[4] - at[4]) / adv : 1;
    const p: Paint = { x0: Math.min(at[4], w[4]), x1: Math.max(at[4], w[4]), y, color: s.mode === 1 || s.mode === 5 ? s.stroke : s.fill, mode: s.mode, op, at: places.map(([a, b, c]) => [at[4] + a * k0, b * k0, c]) };
    const k = Math.round(y / 4);
    (paints.get(k) ?? paints.set(k, []).get(k)!).push(p);
  };
  const rule = (list: Rule[], at: number, from: number, to: number, w: number, color: string) => {
    if (color !== '#ffffff' && Math.abs(to - from) > 0.4) list.push({ at, from: Math.min(from, to), to: Math.max(from, to), w, color });
  };
  const seen = (b: Box) => b.x1 > b.x0 && b.y1 > b.y0;
  const image = (b0: Box, px: number, op: number) => {
    const b = meet(b0, s.clip);
    if (seen(b) && b.x1 - b.x0 > 2 && b.y1 - b.y0 > 2) images.push({ ...b, px, op });
  };

  const path = (paint: number, data: any, minMax: any) => {
    const doFill = [O.fill, O.eoFill, O.fillStroke, O.eoFillStroke, O.closeFillStroke, O.closeEOFillStroke].includes(paint);
    const doStroke = [O.stroke, O.closeStroke, O.fillStroke, O.eoFillStroke, O.closeFillStroke, O.closeEOFillStroke].includes(paint);
    const all = minMax ? boxOf(s.m, minMax[0], minMax[1], minMax[2], minMax[3]) : null;
    if (clipNext) {
      if (all) s.clip = meet(s.clip, all);
      clipNext = false;
    }
    const d: ArrayLike<number> | null = data?.[0] && typeof data[0].length === 'number' ? data[0] : null;
    if (!d || (!doFill && !doStroke)) return;
    const lw = Math.max(0.1, s.lw * Math.sqrt(Math.abs(s.m[0] * s.m[3] - s.m[1] * s.m[2])));
    type Sub = { p: [number, number][]; curve: boolean; closed: boolean };
    const subs: Sub[] = [];
    let cur: Sub | null = null;
    for (let i = 0; i < d.length; ) {
      const c = d[i++];
      if (c === 0) subs.push((cur = { p: [pt(s.m, d[i++], d[i++])], curve: false, closed: false }));
      else if (c === 1) cur?.p.push(pt(s.m, d[i++], d[i++]));
      else if (c === 2 || c === 3) {
        const n = c === 2 ? 3 : 2;
        for (let k = 0; k < n; k++) cur?.p.push(pt(s.m, d[i++], d[i++]));
        if (cur) cur.curve = true;
      } else if (c === 4) {
        if (cur) cur.closed = true;
      } else break;
    }
    let odd: Box | null = null;
    for (const q of subs) {
      // A map can have a path of more points than a call can take arguments.
      const b: Box = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
      for (const [x, y] of q.p) (b.x0 = Math.min(b.x0, x)), (b.x1 = Math.max(b.x1, x)), (b.y0 = Math.min(b.y0, y)), (b.y1 = Math.max(b.y1, y));
      const w = b.x1 - b.x0;
      const h = b.y1 - b.y0;
      if (q.p.length < 2) continue;
      const vis = meet(b, { x0: s.clip.x0 - 0.5, y0: s.clip.y0 - 0.5, x1: s.clip.x1 + 0.5, y1: s.clip.y1 + 0.5 });
      if (vis.x1 < vis.x0 || vis.y1 < vis.y0) continue;
      const straight = !q.curve && q.p.every((p, i) => !i || Math.abs(p[0] - q.p[i - 1][0]) < 0.6 || Math.abs(p[1] - q.p[i - 1][1]) < 0.6);
      const r = Math.min(14, w * 0.3, h * 0.45);
      const edgy = q.p.every((p) => Math.min(p[0] - b.x0, b.x1 - p[0], p[1] - b.y0, b.y1 - p[1]) < 0.8 || ((p[0] < b.x0 + r || p[0] > b.x1 - r) && (p[1] < b.y0 + r || p[1] > b.y1 - r)));
      if (straight && !(q.p.length > 6 && doFill)) {
        if (doStroke) {
          const p = q.closed || paint === O.closeStroke ? [...q.p, q.p[0]] : q.p;
          for (let i = 1; i < p.length; i++) {
            const [ax, ay] = p[i - 1];
            const [bx, by] = p[i];
            if (Math.abs(ay - by) < 0.6 && Math.abs(ax - bx) >= 0.6) {
              if (ay >= vis.y0 - 1 && ay <= vis.y1 + 1) rule(hor, (ay + by) / 2, Math.max(Math.min(ax, bx), vis.x0), Math.min(Math.max(ax, bx), vis.x1), lw, s.stroke);
            } else if (Math.abs(ax - bx) < 0.6 && ax >= vis.x0 - 1 && ax <= vis.x1 + 1) rule(ver, (ax + bx) / 2, Math.max(Math.min(ay, by), vis.y0), Math.min(Math.max(ay, by), vis.y1), lw, s.stroke);
          }
        }
        if (doFill) {
          if (h <= 2.6 && w > h) rule(hor, (b.y0 + b.y1) / 2, vis.x0, vis.x1, Math.max(0.2, h), s.fill);
          else if (w <= 2.6) rule(ver, (b.x0 + b.x1) / 2, vis.y0, vis.y1, Math.max(0.2, w), s.fill);
          else if (seen(vis)) fills.push({ ...vis, color: s.fill });
        }
      } else if (q.curve && w < 9 && h < 9 && w > 1 && Math.abs(w - h) < 1.2) {
        if (s.fill !== '#ffffff' || doStroke) dots.push([(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, w]);
      } else if (edgy && w > 20 && h > 9 && q.p.length <= 24) {
        if (doStroke && s.stroke !== '#ffffff') {
          rule(hor, b.y0, b.x0, b.x1, lw, s.stroke);
          rule(hor, b.y1, b.x0, b.x1, lw, s.stroke);
          rule(ver, b.x0, b.y0, b.y1, lw, s.stroke);
          rule(ver, b.x1, b.y0, b.y1, lw, s.stroke);
        }
        if (doFill && seen(vis)) fills.push({ ...vis, color: s.fill });
      } else if ((doFill && s.fill !== '#ffffff') || (doStroke && s.stroke !== '#ffffff')) odd = odd ? join(odd, vis) : vis;
    }
    if (odd) drawings.push(odd);
  };

  const { fnArray, argsArray } = ops;
  for (let i = 0; i < fnArray.length; i++) {
    const a = argsArray[i];
    switch (fnArray[i]) {
      case O.save: save(); break;
      case O.restore: back(); break;
      case O.transform: s.m = mul(s.m, a); break;
      case O.paintFormXObjectBegin:
        save();
        if (a[0]) s.m = mul(s.m, [...a[0]]);
        if (a[1]) s.clip = meet(s.clip, boxOf(s.m, a[1][0], a[1][1], a[1][2], a[1][3]));
        break;
      case O.paintFormXObjectEnd: case O.endAnnotation: back(); break;
      case O.beginAnnotation:
        save();
        s = { ...s, m: mul(mul(view, a[2]), a[3]), clip: pageBox, fill: '#000000', stroke: '#000000', lw: 1, mode: 0 };
        break;
      case O.setLineWidth: s.lw = a[0]; break;
      case O.setGState: for (const [k, v] of a[0] ?? []) if (k === 'LW') s.lw = v; else if (k === 'Font' && v) s.size = v[1]; break;
      case O.setFillRGBColor: s.fill = hex(a[0]); break;
      case O.setStrokeRGBColor: s.stroke = hex(a[0]); break;
      case O.setFillColorN: s.fill = '#808080'; break;
      case O.setStrokeColorN: s.stroke = '#808080'; break;
      case O.clip: case O.eoClip: clipNext = true; break;
      case O.constructPath: path(a[0], a[1], a[2]); break;
      case O.beginText: tm = lm = [1, 0, 0, 1, 0, 0]; break;
      case O.setFont: {
        s.size = a[1];
        s.fscale = 0.001;
        try {
          const f = page.commonObjs.has(a[0]) ? page.commonObjs.get(a[0]) : null;
          if (f?.fontMatrix) s.fscale = f.fontMatrix[0];
        } catch {
          /* default */
        }
        break;
      }
      case O.setCharSpacing: s.cs = a[0]; break;
      case O.setWordSpacing: s.ws = a[0]; break;
      case O.setHScale: s.hs = a[0] / 100; break;
      case O.setTextRise: s.rise = a[0]; break;
      case O.setLeading: s.lead = -a[0]; break;
      case O.setTextRenderingMode: s.mode = a[0]; break;
      case O.moveText: move(a[0], a[1]); break;
      case O.setLeadingMoveText: s.lead = a[1]; move(a[0], a[1]); break;
      case O.setTextMatrix: tm = lm = Array.from(a.length === 6 ? a : a[0]) as M; break;
      case O.nextLine: move(0, s.lead); break;
      case O.showText: case O.showSpacedText: show(a[0], i); break;
      case O.paintImageXObject: image(boxOf(s.m, 0, 0, 1, 1), a[1] ?? 0, i); break;
      case O.paintInlineImageXObject: image(boxOf(s.m, 0, 0, 1, 1), a[0]?.width ?? 0, i); break;
      case O.paintImageMaskXObject: case O.paintSolidColorImageMask: image(boxOf(s.m, 0, 0, 1, 1), a[0]?.width ?? 0, i); break;
      case O.paintInlineImageXObjectGroup: for (const e of a[1] ?? []) image(boxOf(mul(s.m, [...e.transform]), 0, -1, 1, 0), e.w, i); break;
      case O.paintImageMaskXObjectGroup: for (const e of a[0] ?? []) image(boxOf(mul(s.m, [...e.transform]), 0, -1, 1, 0), e.width, i); break;
      case O.paintImageXObjectRepeat: case O.paintImageMaskXObjectRepeat: {
        const mask = fnArray[i] === O.paintImageMaskXObjectRepeat;
        const [sx, k1, k2, sy, pos] = mask ? [a[1], a[2], a[3], a[4], a[5]] : [a[1], 0, 0, a[2], a[3]];
        for (let k = 0; k + 1 < (pos?.length ?? 0); k += 2) image(boxOf(mul(s.m, [sx, k1, k2, sy, pos[k], pos[k + 1]]), 0, 0, 1, 1), a[0]?.width ?? 0, i);
        break;
      }
    }
  }
  const paintAt = (x: number, y: number): Paint | null => {
    const k = Math.round(y / 4);
    let best: Paint | null = null;
    for (const q of [k - 1, k, k + 1])
      for (const p of paints.get(q) ?? []) if (Math.abs(p.y - y) < 0.7 && x >= p.x0 - 0.7 && x <= p.x1 + 0.7 && (!best || p.op > best.op)) best = p;
    return best;
  };
  const glyphsAt = (y: number, x0: number, x1: number): [number, number, boolean][] => {
    const k = Math.round(y / 4);
    return [k - 1, k, k + 1].flatMap((q) => (paints.get(q) ?? []).filter((p) => Math.abs(p.y - y) < 0.7).flatMap((p) => p.at.filter((a) => a[0] >= x0 && a[0] + a[1] <= x1 + 0.5)));
  };
  return { hor, ver, fills, images, drawings, dots, paintAt, glyphsAt };
}

/** Pieces of one line, also dashes and double lines, become one. */
function mergeRules(list: Rule[]): Rule[] {
  list.sort((a, b) => a.at - b.at || a.from - b.from);
  const out: Rule[] = [];
  for (const r of list) {
    let hit: Rule | undefined;
    for (let i = out.length - 1; i >= 0 && r.at - out[i].at < 1.6; i--)
      if (r.from <= out[i].to + 3.2 && r.to >= out[i].from - 3.2) {
        hit = out[i];
        break;
      }
    if (!hit) out.push({ ...r });
    else {
      hit.from = Math.min(hit.from, r.from);
      hit.to = Math.max(hit.to, r.to);
      hit.w = Math.max(hit.w, r.w);
    }
  }
  return out;
}

/** Marks words that a thin line underlines or strikes out, and takes that line away. */
function underlines(words: Word[], hor: Rule[]): Rule[] {
  return hor.filter((r) => {
    if (r.w > 2.2) return true;
    const hit = words.filter((w) => {
      const d = (r.at - w.y) / w.size;
      return d > -0.5 && d < 0.3 && w.x0 >= r.from - 2.5 && w.x1 <= r.to + 2.5;
    });
    if (!hit.length) return true;
    const x0 = Math.min(...hit.map((w) => w.x0));
    const x1 = Math.max(...hit.map((w) => w.x1));
    if (x0 - r.from > 4 || r.to - x1 > 4) return true;
    for (const w of hit) if ((r.at - w.y) / w.size < -0.12) w.strike = true;
      else w.under = true;
    return false;
  });
}
