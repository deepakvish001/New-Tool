/** What is wrong with a PDF, and the ways to get its pages back when qpdf can not. */
import { PDFParser, PDFWriter, PDFDict, PDFName, PDFNumber, PDFRef, PDFArray, PDFRawStream, PDFStream, type PDFContext, type PDFObject } from '@cantoo/pdf-lib';
import { detectBytes } from '../files/_magic';

const latin = (b: Uint8Array) => {
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return s;
};
function find(b: Uint8Array, word: string, from = 0, to = b.length): number {
  const w = [...word].map((c) => c.charCodeAt(0));
  outer: for (let i = b.indexOf(w[0], from); i >= 0 && i <= to - w.length; i = b.indexOf(w[0], i + 1)) {
    for (let k = 1; k < w.length; k++) if (b[i + k] !== w[k]) continue outer;
    return i;
  }
  return -1;
}
function findLast(b: Uint8Array, word: string): number {
  const w = [...word].map((c) => c.charCodeAt(0));
  outer: for (let i = b.lastIndexOf(w[0]); i >= 0; i = i ? b.lastIndexOf(w[0], i - 1) : -1) {
    for (let k = 1; k < w.length; k++) if (b[i + k] !== w[k]) continue outer;
    return i;
  }
  return -1;
}

export interface Finding {
  /** The file holds no PDF that could be saved. */
  hopeless?: string;
  /** What is wrong, in plain words. */
  wrong: string[];
  /** The file without what does not belong to it. */
  clean: Uint8Array;
  /** Number of pages the file itself speaks of, 0 when it does not say. */
  says: number;
  encrypted: boolean;
  /** Bytes inside the pages were put right, so pages may look better than before. */
  mended?: boolean;
}

/** Looks at the bytes only. */
export function examine(bytes: Uint8Array): Finding {
  const out: Finding = { wrong: [], clean: bytes, says: 0, encrypted: false };
  const stop = (why: string) => ({ ...out, hopeless: why });
  if (!bytes.length) return stop('This file is empty: it has 0 bytes. The download or the copy never took place. Load it again from where you got it.');
  let zeros = 0;
  for (let i = 0; i < bytes.length; i++) if (!bytes[i]) zeros++;
  if (zeros === bytes.length) return stop('This file is made of zeros only. It has a size, but no content was ever written into it. That happens when a download, a copy or a recovery program stops early. There is nothing in it that could be saved.');

  let start = find(bytes, '%PDF-', 0);
  const objects = find(bytes, ' obj') >= 0 && find(bytes, 'endobj') >= 0;
  if (start < 0) {
    const kind = detectBytes(bytes.subarray(0, 4096));
    const head = latin(bytes.subarray(0, 3000)).toLowerCase();
    if (/<!doctype html|<html|<head|<body/.test(head)) {
      const title = /<title[^>]*>([^<]{1,120})/i.exec(new TextDecoder().decode(bytes.subarray(0, 20000)))?.[1].trim();
      return stop(`This is a web page and not a PDF${title ? `. Its title is: ${title.replace(/\s+/g, ' ')}` : ''}`);
    }
    if (/^\s*[{[]|^\s*<\?xml/.test(head) && !objects) return stop('This is a message from a website and not a PDF. The page probably asked you to sign in, or the link had run out. Open the website again and download the PDF once more.');
    if (!objects && kind.by === 'signature') return stop(`This is not a PDF. By its content it is: ${kind.name}`);
    if (!objects) return stop(zeros > bytes.length * 0.9 ? 'Almost all of this file is empty and no part of a PDF is left in it. Load it again from where you got it.' : 'This file is not a PDF, or nothing in it can be recognised any more. It may be encrypted by another program. Load it again from where you got it.');
    out.wrong.push('The beginning of the file is missing.');
    // The first object may be cut in half. A new beginning makes the rest readable.
    out.clean = join(new TextEncoder().encode('%PDF-1.7\n%\u00e2\u00e3\n'), bytes);
    start = 0;
  } else if (start > 0) {
    out.wrong.push(`There are ${start} bytes in front of the PDF that do not belong to it.`);
    out.clean = bytes.subarray(start);
  }
  // Bytes above 127 that a text program has replaced by the sign for "unknown letter".
  let lost = 0;
  let high = 0;
  for (let i = 0; i < Math.min(bytes.length, 3e6); i++) {
    if (bytes[i] > 127) high++;
    if (bytes[i] === 0xef && bytes[i + 1] === 0xbf && bytes[i + 2] === 0xbd) lost++;
  }
  const undone = !lost && high > 300 ? undoUtf8(out.clean) : null;
  if (undone) {
    out.wrong.push('A program saved the file as text and wrote every special byte as two. This was turned back.');
    out.clean = undone;
    out.mended = true;
  }
  if (lost > 200 && lost * 3 > high * 0.5) return stop('This PDF was sent or saved as text by some program. That replaced a large part of its bytes by one and the same sign, and what they were before can not be found out. Get the file again, for example as an attachment or in a ZIP file.');

  // Sent in "text mode", every line feed got a carriage return in front, also inside pictures and packed text.
  let feeds = 0;
  let bare = 0;
  for (let i = 0; i < out.clean.length; i++) {
    if (out.clean[i] !== 10) continue;
    feeds++;
    if (out.clean[i - 1] !== 13) bare++;
  }
  if (!bare && feeds > 100 && high > Math.min(bytes.length, 3e6) * 0.2) {
    out.wrong.push('A program changed the line breaks everywhere in the file, also inside pictures. They were changed back.');
    const o = new Uint8Array(out.clean.length - feeds);
    let k = 0;
    for (let i = 0; i < out.clean.length; i++) if (!(out.clean[i] === 13 && out.clean[i + 1] === 10)) o[k++] = out.clean[i];
    out.clean = o.subarray(0, k);
    out.mended = true;
  }

  let b = out.clean;
  let end = b.length;
  while (end > 0 && !b[end - 1]) end--;
  if (b.length - end > 512) {
    out.wrong.push(`The last ${Math.round(((b.length - end) / b.length) * 100) || 1} percent of the file are empty (zeros). The download stopped before the end.`);
    b = out.clean = b.slice(0, end);
  }
  const eof = findLast(b, '%%EOF');
  const xrefAt = findLast(b, 'startxref');
  // A PDF made for the web has an end mark close to its beginning too, so more objects behind the mark mean that the real end is gone.
  const more = eof >= 0 && find(b, ' obj', eof) >= 0 && find(b, 'endobj', eof) >= 0;
  if (eof < 0 || more) {
    out.wrong.push('The end of the file is missing. Most likely the download or the copy stopped too early.');
    // Cut off inside a picture or a text: closing it properly saves what is there of it.
    if (findLast(b, 'stream') > findLast(b, 'endstream') + 3) out.clean = b = join(b, new TextEncoder().encode('\nendstream\nendobj\n'));
  }
  else if (b.length - eof > 1100) {
    out.wrong.push('Behind the end of the PDF there is something that does not belong to it.');
    out.clean = b = b.slice(0, eof + 6);
  }
  if (xrefAt >= 0 && eof >= 0 && !more) {
    const at = Number(/startxref\s+(\d+)/.exec(latin(b.subarray(xrefAt, xrefAt + 40)))?.[1] ?? NaN);
    const there = latin(b.subarray(at, at + 40));
    if (!Number.isFinite(at) || !(/^\s*xref/.test(there) || /^\s*\d+\s+\d+\s+obj/.test(there))) out.wrong.push('The table that says where everything is (xref) is not where it should be.');
  }
  const first = latin(b.subarray(0, 2048));
  const linear = /\/Linearized[\s\S]{0,200}?\/N\s+(\d+)/.exec(first);
  if (linear) out.says = Number(linear[1]);
  out.encrypted = find(b, '/Encrypt') >= 0;
  return out;
}
/** Bytes that were taken for letters and written again as UTF-8. Every one of them can be found again. */
function undoUtf8(b: Uint8Array): Uint8Array | null {
  // What Windows shows for the bytes 128 to 159.
  const WIN = '\u20ac\u0081\u201a\u0192\u201e\u2026\u2020\u2021\u02c6\u2030\u0160\u2039\u0152\u008d\u017d\u008f\u0090\u2018\u2019\u201c\u201d\u2022\u2013\u2014\u02dc\u2122\u0161\u203a\u0153\u009d\u017e\u0178';
  const o = new Uint8Array(b.length);
  let k = 0;
  for (let i = 0; i < b.length; ) {
    const c = b[i];
    if (c < 128) {
      o[k++] = c;
      i++;
      continue;
    }
    const n = c >= 0xc2 && c < 0xe0 ? 2 : c >= 0xe0 && c < 0xf0 ? 3 : 0;
    if (!n) return null;
    let v = c & (n === 2 ? 31 : 15);
    for (let j = 1; j < n; j++) {
      if ((b[i + j] & 0xc0) !== 0x80) return i + n > b.length ? o.slice(0, k) : null;
      v = (v << 6) | (b[i + j] & 63);
    }
    i += n;
    if (v > 255) {
      const w = WIN.indexOf(String.fromCharCode(v));
      if (w < 0) return null;
      v = 128 + w;
    }
    o[k++] = v;
  }
  return o.slice(0, k);
}
const join = (a: Uint8Array, b: Uint8Array) => {
  const o = new Uint8Array(a.length + b.length);
  o.set(a);
  o.set(b, a.length);
  return o;
};

/**
 * Finds every object and writes a new table (xref) behind the file. The version of qpdf for browsers can not do that by
 * itself, but it builds a good file as soon as the table fits. Returns null when there is nothing to start from.
 */
export function newTable(b: Uint8Array): Uint8Array | null {
  const at = new Map<number, [number, number]>();
  let stream = -1;
  let catalog = -1;
  const digit = (c: number) => c >= 48 && c <= 57;
  for (let i = find(b, ' obj'); i >= 0; ) {
    let k = i - 1;
    while (k >= 0 && digit(b[k])) k--;
    const gen = Number(latin(b.subarray(k + 1, i)));
    let m = k;
    while (m >= 0 && (b[m] === 32 || b[m] === 10 || b[m] === 13)) m--;
    let s = m;
    while (s >= 0 && digit(b[s])) s--;
    let next = i + 4;
    if (k < i - 1 && m < k && s < m && m - s < 9) {
      const no = Number(latin(b.subarray(s + 1, m + 1)));
      at.set(no, [s + 1, gen]);
      const end = find(b, 'endobj', next);
      const data = find(b, 'stream', next, end < 0 ? Math.min(b.length, next + 5000) : end);
      const head = latin(b.subarray(next, Math.min(data < 0 ? (end < 0 ? b.length : end) : data, next + 3000)));
      if (/\/Type\s*\/XRef\b/.test(head)) stream = s + 1;
      if (/\/Type\s*\/Catalog\b/.test(head)) catalog = no;
      // What looks like an object inside a stream belongs to that stream.
      if (data >= 0) next = Math.max(next, find(b, 'endstream', data));
    }
    i = find(b, ' obj', next);
  }
  if (!at.size) return null;
  const enc = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));
  if (stream >= 0) return join(b, enc(`\nstartxref\n${stream}\n%%EOF\n`));
  let dict = '';
  for (let t = find(b, 'trailer'); t >= 0; t = find(b, 'trailer', t + 7)) {
    const text = latin(b.subarray(t + 7, t + 4000)).split('startxref')[0];
    const inner = text.slice(text.indexOf('<<') + 2, text.lastIndexOf('>>'));
    if (/\/Root\b/.test(inner)) dict = inner;
  }
  if (!dict && catalog >= 0) dict = `/Root ${catalog} ${at.get(catalog)![1]} R`;
  if (!dict) return null;
  dict = dict.replace(/\/(Prev|XRefStm|Size)\s+\d+/g, ' ');
  const size = Math.max(...at.keys()) + 1;
  if (size > 3_000_000) return null;
  let table = `\nxref\n0 ${size}\n0000000000 65535 f \n`;
  for (let i = 1; i < size; i++) {
    const o = at.get(i);
    table += o ? `${String(o[0]).padStart(10, '0')} ${String(o[1]).padStart(5, '0')} n \n` : '0000000000 00000 f \n';
  }
  return join(b, enc(`${table}trailer\n<< ${dict} /Size ${size} >>\nstartxref\n${b.length + 1}\n%%EOF\n`));
}

const N = (s: string) => PDFName.of(s);
/** Reads everything that still has the form of an object, wherever it is. */
async function readLoose(bytes: Uint8Array): Promise<PDFContext> {
  const parser: any = (PDFParser as any).forBytesWithOptions(bytes, 500);
  try {
    await parser.parseDocument();
  } catch {
    /* what was read up to here is used */
  }
  return parser.context;
}

/** Pages in the order of the page tree, as far as it is still there. */
function treePages(ctx: PDFContext): PDFRef[] {
  const out: PDFRef[] = [];
  const seen = new Set<string>();
  const walk = (o: PDFObject | undefined) => {
    if (!(o instanceof PDFRef) || seen.has(o.toString()) || seen.size > 200_000) return;
    seen.add(o.toString());
    const d = ctx.lookup(o);
    if (!(d instanceof PDFDict)) return;
    const kids = d.lookup(N('Kids'));
    if (kids instanceof PDFArray) for (let i = 0; i < kids.size(); i++) walk(kids.get(i));
    else out.push(o);
  };
  const roots: PDFRef[] = [];
  for (const [ref, o] of ctx.enumerateIndirectObjects()) if (o instanceof PDFDict && o.get(N('Type')) === N('Pages') && !(o.get(N('Parent')) instanceof PDFRef && ctx.lookup(o.get(N('Parent'))!) instanceof PDFDict)) roots.push(ref);
  roots.forEach(walk);
  return out;
}

export interface Salvage {
  blob: Uint8Array;
  pages: number;
}
/** How many pages the file speaks of. Not `sure` when only the pages themselves were counted: there may have been more. */
export async function expected(bytes: Uint8Array): Promise<{ pages: number; sure: boolean }> {
  let most = 0;
  let sure = true;
  const text = latin(bytes.length > 60e6 ? bytes.subarray(0, 60e6) : bytes);
  for (const m of text.matchAll(/\/Type\s*\/Pages\b[^>]{0,400}?\/Count\s+(\d+)|\/Count\s+(\d+)[^>]{0,400}?\/Type\s*\/Pages\b/g)) most = Math.max(most, Number(m[1] ?? m[2]));
  try {
    const ctx = await readLoose(bytes);
    let found = 0;
    for (const [, o] of ctx.enumerateIndirectObjects()) {
      if (!(o instanceof PDFDict)) continue;
      const t = o.get(N('Type'));
      if (t === N('Page')) found++;
      if (t === N('Pages')) {
        const c = o.lookup(N('Count'));
        if (c instanceof PDFNumber && c.asNumber() < 100_000) most = Math.max(most, c.asNumber());
      }
    }
    // Old versions of a page can stay in a file that was changed, so this number only counts when there is no other.
    if (!most) [most, sure] = [found, false];
  } catch {
    /* the text above is all there is */
  }
  return { pages: most < 100_000 ? most : 0, sure: sure && most > 0 };
}

/** Reads the objects one by one and hangs all pages that are left into a new page tree. */
export async function salvage(bytes: Uint8Array): Promise<Salvage | null> {
  const ctx = await readLoose(bytes);
  if (ctx.trailerInfo.Encrypt) throw new Error('encrypted');
  let list = treePages(ctx);
  const known = new Set(list.map(String));
  const all: PDFRef[] = [];
  for (const [ref, o] of ctx.enumerateIndirectObjects()) if (o instanceof PDFDict && o.get(N('Type')) === N('Page')) all.push(ref);
  // With an intact tree only its pages count: others are old versions of a page.
  const rootless = !list.length;
  if (rootless) list = all;
  else for (const r of all) {
    // A page whose place in the tree is gone comes at the end.
    const up = (ctx.lookup(r) as unknown as PDFDict).get(N('Parent'));
    if (!known.has(r.toString()) && !(up && (ctx.lookup(up) as unknown) instanceof PDFDict)) list.push(r);
  }
  if (!list.length) return null;
  const inherit = ['Resources', 'MediaBox', 'CropBox', 'Rotate'];
  const box = [...ctx.enumerateIndirectObjects()].map(([, o]) => (o instanceof PDFDict ? o.lookup(N('MediaBox')) : null)).find((x) => x instanceof PDFArray) as PDFArray | undefined;
  // Lost objects may still be pointed to. New ones must not get their numbers.
  let top = ctx.largestObjectNumber;
  const look = (o: PDFObject, deep: number) => {
    if (o instanceof PDFRef) top = Math.max(top, o.objectNumber);
    else if (deep > 40) return;
    else if (o instanceof PDFArray) o.asArray().forEach((x) => look(x, deep + 1));
    else if (o instanceof PDFDict) o.entries().forEach(([, x]) => look(x, deep + 1));
    else if (o instanceof PDFStream) look(o.dict, deep + 1);
  };
  for (const [, o] of ctx.enumerateIndirectObjects()) look(o, 0);
  if (top < 8_000_000) ctx.largestObjectNumber = top;
  const root = ctx.nextRef();
  for (const r of list) {
    const d = ctx.lookup(r) as unknown as PDFDict;
    for (const k of inherit) {
      let up: PDFDict | undefined = d;
      for (let i = 0; i < 30 && up && !up.get(N(k)); i++) {
        const p: PDFObject | undefined = up.get(N('Parent'));
        const q: PDFObject | undefined = p && ctx.lookup(p);
        up = q instanceof PDFDict ? q : undefined;
      }
      if (up && up !== d) d.set(N(k), up.get(N(k))!);
    }
    if (!(d.lookup(N('MediaBox')) instanceof PDFArray)) d.set(N('MediaBox'), box ?? ctx.obj([0, 0, 595, 842]));
    d.set(N('Parent'), root);
  }
  ctx.assign(root, ctx.obj({ Type: 'Pages', Kids: list, Count: list.length } as any));
  const old = ctx.trailerInfo.Root && ctx.lookup(ctx.trailerInfo.Root as PDFRef);
  const cat = ctx.obj({ Type: 'Catalog', Pages: root } as any) as unknown as PDFDict;
  if (old instanceof PDFDict) for (const k of ['AcroForm', 'Names', 'Dests', 'Outlines', 'PageLabels', 'Lang', 'ViewerPreferences']) if (old.get(N(k)) && ctx.lookup(old.get(N(k))!)) cat.set(N(k), old.get(N(k))!);
  ctx.trailerInfo.Root = ctx.register(cat);
  for (const [ref, o] of ctx.enumerateIndirectObjects()) {
    const t = o instanceof PDFStream ? o.dict.get(N('Type')) : null;
    if (t === N('XRef') || t === N('ObjStm')) ctx.delete(ref);
  }
  const blob = await PDFWriter.forContext(ctx, 200).serializeToBuffer();
  return { blob, pages: list.length };
}

/** For every page: is something of it gone? 'gone' = no content at all, 'part' = a picture, a font or a piece of the text. */
export async function losses(bytes: Uint8Array): Promise<('gone' | 'part' | '')[]> {
  const ctx = await readLoose(bytes);
  const good = new Map<string, Promise<boolean>>();
  const whole = (o: PDFObject | undefined): Promise<boolean> => {
    if (!o) return Promise.resolve(false);
    const key = o instanceof PDFRef ? o.toString() : '';
    const known = key && good.get(key);
    if (known) return known;
    const p = sound(ctx.lookup(o));
    if (key) good.set(key, p);
    return p;
  };
  /** Everything that hangs on a font list or a picture list is looked at once. What points to nothing is lost. */
  const met = new Map<string, Promise<boolean>>();
  const all = (o: PDFObject, deep: number): Promise<boolean> => {
    if (!(o instanceof PDFRef)) return inside(o, deep);
    const key = o.toString();
    let p = met.get(key);
    if (!p) {
      const real = ctx.lookup(o);
      // Marked as good while it is being looked at, because parts can point to each other in a circle.
      met.set(key, Promise.resolve(true));
      met.set(key, (p = real ? inside(real, deep + 1) : Promise.resolve(false)));
    }
    return p;
  };
  const SKIP = new Set(['Parent', 'P', 'Metadata', 'PieceInfo', 'StructParent', 'StructParents', 'OC', 'LastModified'].map(N));
  async function inside(o: PDFObject, deep: number): Promise<boolean> {
    if (deep > 24) return true;
    if (o instanceof PDFArray) {
      for (const x of o.asArray()) if (!(await all(x, deep + 1))) return false;
      return true;
    }
    const dict = o instanceof PDFStream ? o.dict : o instanceof PDFDict ? o : null;
    if (!dict) return true;
    if (o instanceof PDFStream && !(await sound(o))) return false;
    for (const [k, v] of dict.entries()) if (!SKIP.has(k) && k !== N('Length') && !(await all(v, deep + 1))) return false;
    return true;
  }
  const out: ('gone' | 'part' | '')[] = [];
  for (const r of treePages(ctx)) {
    const d = ctx.lookup(r) as unknown as PDFDict;
    const c = d.get(N('Contents'));
    let state: 'gone' | 'part' | '' = '';
    if (c) {
      const real = ctx.lookup(c);
      const parts = real instanceof PDFArray ? real.asArray() : [c];
      const ok = await Promise.all(parts.map(whole));
      if (parts.length && ok.every((x) => !x)) state = ok.length && parts.some((x) => ctx.lookup(x) instanceof PDFStream) ? 'part' : 'gone';
      else if (ok.some((x) => !x)) state = 'part';
    }
    let res: PDFObject | undefined;
    for (let up: PDFObject | undefined = d, i = 0; up instanceof PDFDict && i < 30 && !res; i++) {
      res = up.get(N('Resources'));
      const p: PDFObject | undefined = up.get(N('Parent'));
      up = p && ctx.lookup(p);
    }
    if (!state && res && !(await all(res, 0))) state = 'part';
    const notes = d.lookup(N('Annots'));
    if (!state && notes instanceof PDFArray)
      for (const x of notes.asArray()) {
        const note = ctx.lookup(x);
        const look = note instanceof PDFDict ? note.get(N('AP')) : undefined;
        if (look && !(await all(look, 0))) state = 'part';
      }
    out.push(state);
  }
  return out;

  async function sound(o: PDFObject | undefined): Promise<boolean> {
    if (!(o instanceof PDFStream)) return false;
    if (!(o instanceof PDFRawStream)) return true;
    const f = o.dict.lookup(N('Filter'));
    const name = f instanceof PDFArray ? (f.size() === 1 ? f.lookup(0) : null) : f;
    const data = o.contents;
    if (name === N('DCTDecode')) return jpegSound(data);
    if (name === N('FlateDecode') && typeof DecompressionStream !== 'undefined') {
      if (data.length < 3) return false;
      if (await inflates(data)) return true;
      // The reader takes a line break at the end for a part of the frame. Sometimes it was the last byte of the data.
      for (const end of ['\n', '\r', '\r\n']) if (await inflates(join(data, new TextEncoder().encode(end)))) return true;
      return false;
    }
    return true;
  }
}
/** Walks through a JPEG: random bytes in it nearly always make a sign that can not stand there. */
function jpegSound(d: Uint8Array): boolean {
  if (d.length < 4 || d[0] !== 0xff || d[1] !== 0xd8) return false;
  let i = 2;
  while (i < d.length - 1) {
    if (d[i] !== 0xff) return false;
    const m = d[i + 1];
    if (m === 0xff) {
      i++;
      continue;
    }
    if (m === 0xd9) return true;
    const len = (d[i + 2] << 8) | d[i + 3];
    if (len < 2) return false;
    i += 2 + len;
    if (m !== 0xda) continue;
    for (; i < d.length - 1; i++) if (d[i] === 0xff && d[i + 1] !== 0 && !(d[i + 1] >= 0xd0 && d[i + 1] <= 0xd7) && d[i + 1] !== 0xff) break;
    if (i < d.length - 1 && ![0xd9, 0xda, 0xc4, 0xdb, 0xdd, 0xfe, 0xdc].includes(d[i + 1]) && !(d[i + 1] >= 0xe0 && d[i + 1] <= 0xef)) return false;
  }
  return false;
}
async function inflates(data: Uint8Array): Promise<boolean> {
  try {
    const reader = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
    while (!(await reader.read()).done);
    return true;
  } catch (e: any) {
    // A line break behind the data is harmless.
    return /trailing|junk|after/i.test(String(e?.message));
  }
}
