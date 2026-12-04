/**
 * Minimal OpenType/TrueType reader for the font inspector: reads the table directory of
 * TTF/OTF/TTC/WOFF (zlib tables are inflated with DecompressionStream) and parses the
 * name, head, hhea, OS/2, maxp, post, fvar, cmap and GSUB/GPOS feature lists.
 * WOFF2 needs Brotli, which browsers do not expose, so only its header is read.
 */
export interface FontReport {
  format: 'TrueType' | 'OpenType (CFF)' | 'WOFF' | 'WOFF2' | 'TrueType Collection' | 'Unknown';
  flavor?: string;
  tables: string[];
  names: Record<number, string>;
  unitsPerEm?: number;
  created?: Date;
  modified?: Date;
  weightClass?: number;
  widthClass?: number;
  fsType?: number;
  vendor?: string;
  ascender?: number;
  descender?: number;
  lineGap?: number;
  xHeight?: number;
  capHeight?: number;
  numGlyphs?: number;
  italicAngle?: number;
  monospace?: boolean;
  axes: { tag: string; name: string; min: number; def: number; max: number }[];
  instances: string[];
  codepoints: number[] | null;
  features: string[];
  limited?: string;
}

type Tables = Map<string, DataView>;

const tag = (v: DataView, o: number) => String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3));

async function inflate(bytes: Uint8Array): Promise<Uint8Array> {
  const ds = new DecompressionStream('deflate');
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(ds);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function readTables(buf: ArrayBuffer, rep: FontReport): Promise<Tables | null> {
  const v = new DataView(buf);
  if (v.byteLength < 12) throw new Error('This file is too small to be a font.');
  const sig = tag(v, 0);
  const tables: Tables = new Map();
  if (sig === 'wOF2') {
    rep.format = 'WOFF2';
    rep.flavor = tag(v, 4) === 'OTTO' ? 'CFF outlines' : 'TrueType outlines';
    rep.limited = 'WOFF2 tables are Brotli-compressed, which browsers can’t decompress for scripts. The preview and glyph check work, but names and metrics can’t be read. Convert to TTF/WOFF to see full details.';
    // Table tags (known-tag index or explicit tag) for info only.
    const KNOWN = 'cmap head hhea hmtx maxp name OS/2 post cvt  fpgm glyf loca prep CFF  VORG EBDT EBLC gasp hdmx kern LTSH PCLT VDMX vhea vmtx BASE GDEF GPOS GSUB EBSC JSTF MATH CBDT CBLC COLR CPAL SVG  sbix acnt avar bdat bloc bsln cvar fdsc feat fmtx fvar gvar hsty just lcar mort morx opbd prop trak Zapf Silf Glat Gloc Feat Sill'.match(/.{4}/g)!;
    const n = v.getUint16(12);
    let o = 48;
    const base128 = () => {
      let r = 0;
      for (let i = 0; i < 5; i++) {
        const b = v.getUint8(o++);
        r = r * 128 + (b & 0x7f);
        if (!(b & 0x80)) break;
      }
      return r;
    };
    for (let i = 0; i < n && o < v.byteLength; i++) {
      const flags = v.getUint8(o++);
      const idx = flags & 0x3f;
      let t: string;
      if (idx === 63) {
        t = tag(v, o);
        o += 4;
      } else t = KNOWN[idx] ?? '????';
      base128();
      const transform = (flags >> 6) & 3;
      if ((t === 'glyf' || t === 'loca') ? transform === 0 : transform !== 0) base128();
      rep.tables.push(t.trim());
    }
    return null;
  }
  let offsets: number[] = [0];
  if (sig === 'ttcf') {
    rep.format = 'TrueType Collection';
    const count = v.getUint32(8);
    offsets = Array.from({ length: Math.min(count, 1) }, (_, i) => v.getUint32(12 + i * 4));
  }
  if (sig === 'wOFF') {
    rep.format = 'WOFF';
    rep.flavor = tag(v, 4) === 'OTTO' ? 'CFF outlines' : 'TrueType outlines';
    const n = v.getUint16(12);
    for (let i = 0; i < n; i++) {
      const o = 44 + i * 20;
      const t = tag(v, o);
      const off = v.getUint32(o + 4);
      const comp = v.getUint32(o + 8);
      const orig = v.getUint32(o + 12);
      let data: Uint8Array = new Uint8Array(buf, off, comp);
      if (comp < orig) data = await inflate(data);
      tables.set(t, new DataView(data.buffer, data.byteOffset, data.byteLength));
      rep.tables.push(t.trim());
    }
    return tables;
  }
  const base = offsets[0];
  const ver = tag(v, base);
  if (rep.format === 'Unknown') rep.format = ver === 'OTTO' ? 'OpenType (CFF)' : 'TrueType';
  if (!(ver === 'OTTO' || ver === 'true' || v.getUint32(base) === 0x00010000)) throw new Error('This is not a TTF, OTF, WOFF or WOFF2 font file.');
  const n = v.getUint16(base + 4);
  for (let i = 0; i < n; i++) {
    const o = base + 12 + i * 16;
    const t = tag(v, o);
    const off = v.getUint32(o + 8);
    const len = v.getUint32(o + 12);
    if (off + len <= buf.byteLength) tables.set(t, new DataView(buf, off, len));
    rep.tables.push(t.trim());
  }
  return tables;
}

function readNames(t: DataView): Record<number, string> {
  const out: Record<number, { s: string; pri: number }> = {};
  const count = t.getUint16(2);
  const strOff = t.getUint16(4);
  for (let i = 0; i < count; i++) {
    const o = 6 + i * 12;
    if (o + 12 > t.byteLength) break;
    const platform = t.getUint16(o);
    const enc = t.getUint16(o + 2);
    const lang = t.getUint16(o + 4);
    const id = t.getUint16(o + 6);
    const len = t.getUint16(o + 8);
    const off = t.getUint16(o + 10);
    const start = strOff + off;
    if (start + len > t.byteLength) continue;
    let s = '';
    let pri = 0;
    if (platform === 3 || platform === 0) {
      for (let k = 0; k + 1 < len; k += 2) s += String.fromCharCode(t.getUint16(start + k));
      pri = platform === 3 && (lang === 0x409 || enc === 0) ? 3 : 2;
      if (platform === 3 && lang !== 0x409) pri = 1;
    } else if (platform === 1 && enc === 0) {
      for (let k = 0; k < len; k++) s += String.fromCharCode(t.getUint8(start + k));
      pri = lang === 0 ? 1.5 : 0.5;
    } else continue;
    if (!out[id] || out[id].pri < pri) out[id] = { s, pri };
  }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [Number(k), v.s]));
}

function readCmap(t: DataView): number[] {
  const n = t.getUint16(2);
  let best = -1;
  let bestScore = -1;
  for (let i = 0; i < n; i++) {
    const p = t.getUint16(4 + i * 8);
    const e = t.getUint16(6 + i * 8);
    const off = t.getUint32(8 + i * 8);
    if (off >= t.byteLength) continue;
    const fmt = t.getUint16(off);
    const score = (fmt === 12 ? 10 : fmt === 4 ? 5 : 0) + (p === 3 && e === 10 ? 3 : p === 3 && e === 1 ? 2 : p === 0 ? 1 : 0);
    if ((fmt === 4 || fmt === 12) && score > bestScore) {
      bestScore = score;
      best = off;
    }
  }
  if (best < 0) return [];
  const set = new Set<number>();
  const fmt = t.getUint16(best);
  if (fmt === 4) {
    const segX2 = t.getUint16(best + 6);
    const ends = best + 14;
    const starts = ends + segX2 + 2;
    const deltas = starts + segX2;
    const ros = deltas + segX2;
    for (let s = 0; s < segX2; s += 2) {
      const end = t.getUint16(ends + s);
      const start = t.getUint16(starts + s);
      const delta = t.getInt16(deltas + s);
      const ro = t.getUint16(ros + s);
      for (let c = start; c <= end && c !== 0xffff; c++) {
        let g: number;
        if (ro === 0) g = (c + delta) & 0xffff;
        else {
          const addr = ros + s + ro + (c - start) * 2;
          g = addr + 1 < t.byteLength ? t.getUint16(addr) : 0;
          if (g) g = (g + delta) & 0xffff;
        }
        if (g) set.add(c);
        if (set.size > 200000) break;
      }
    }
  } else {
    const groups = t.getUint32(best + 12);
    for (let i = 0; i < groups; i++) {
      const o = best + 16 + i * 12;
      const start = t.getUint32(o);
      const end = Math.min(t.getUint32(o + 4), start + 70000);
      for (let c = start; c <= end; c++) set.add(c);
      if (set.size > 200000) break;
    }
  }
  return [...set].sort((a, b) => a - b);
}

function readFeatures(t: DataView | undefined, out: Set<string>) {
  if (!t || t.byteLength < 10) return;
  const fl = t.getUint16(6);
  if (!fl || fl + 2 > t.byteLength) return;
  const n = t.getUint16(fl);
  for (let i = 0; i < n; i++) {
    const o = fl + 2 + i * 6;
    if (o + 4 > t.byteLength) break;
    out.add(tag(t, o));
  }
}

const fixed = (v: DataView, o: number) => v.getInt32(o) / 65536;
const longDate = (v: DataView, o: number) => {
  const secs = v.getUint32(o) * 4294967296 + v.getUint32(o + 4);
  const d = new Date(Date.UTC(1904, 0, 1) + secs * 1000);
  return Number.isFinite(d.getTime()) && d.getUTCFullYear() > 1970 && d.getUTCFullYear() < 2200 ? d : undefined;
};

export async function inspectFont(buf: ArrayBuffer): Promise<FontReport> {
  const rep: FontReport = { format: 'Unknown', tables: [], names: {}, axes: [], instances: [], codepoints: null, features: [] };
  const tables = await readTables(buf, rep);
  if (!tables) return rep;
  const get = (k: string) => tables.get(k);
  const safe = <T>(fn: () => T): T | undefined => {
    try {
      return fn();
    } catch {
      return undefined;
    }
  };
  const name = get('name');
  if (name) rep.names = safe(() => readNames(name)) ?? {};
  const head = get('head');
  if (head)
    safe(() => {
      rep.unitsPerEm = head.getUint16(18);
      rep.created = longDate(head, 20);
      rep.modified = longDate(head, 28);
    });
  const hhea = get('hhea');
  if (hhea)
    safe(() => {
      rep.ascender = hhea.getInt16(4);
      rep.descender = hhea.getInt16(6);
      rep.lineGap = hhea.getInt16(8);
    });
  const os2 = get('OS/2');
  if (os2)
    safe(() => {
      rep.weightClass = os2.getUint16(4);
      rep.widthClass = os2.getUint16(6);
      rep.fsType = os2.getUint16(8);
      rep.vendor = tag(os2, 58).replace(/\0/g, '').trim();
      if (os2.getUint16(0) >= 2 && os2.byteLength >= 90) {
        rep.xHeight = os2.getInt16(86);
        rep.capHeight = os2.getInt16(88);
      }
    });
  const maxp = get('maxp');
  if (maxp) safe(() => (rep.numGlyphs = maxp.getUint16(4)));
  const post = get('post');
  if (post)
    safe(() => {
      rep.italicAngle = fixed(post, 4);
      rep.monospace = post.getUint32(12) !== 0;
    });
  const fvar = get('fvar');
  if (fvar)
    safe(() => {
      const axesOff = fvar.getUint16(4);
      const axisCount = fvar.getUint16(8);
      const axisSize = fvar.getUint16(10);
      const instCount = fvar.getUint16(12);
      const instSize = fvar.getUint16(14);
      for (let i = 0; i < axisCount; i++) {
        const o = axesOff + i * axisSize;
        const t = tag(fvar, o);
        rep.axes.push({ tag: t, min: fixed(fvar, o + 4), def: fixed(fvar, o + 8), max: fixed(fvar, o + 12), name: rep.names[fvar.getUint16(o + 18)] ?? t });
      }
      const instOff = axesOff + axisCount * axisSize;
      for (let i = 0; i < instCount; i++) {
        const nid = fvar.getUint16(instOff + i * instSize);
        if (rep.names[nid]) rep.instances.push(rep.names[nid]);
      }
    });
  const cmap = get('cmap');
  if (cmap) rep.codepoints = safe(() => readCmap(cmap)) ?? null;
  const feats = new Set<string>();
  safe(() => readFeatures(get('GSUB'), feats));
  safe(() => readFeatures(get('GPOS'), feats));
  if (get('kern')) feats.add('kern');
  rep.features = [...feats].sort();
  return rep;
}

export const NAME_LABELS: Record<number, string> = {
  1: 'Family',
  2: 'Subfamily',
  4: 'Full name',
  5: 'Version',
  6: 'PostScript name',
  16: 'Typographic family',
  17: 'Typographic subfamily',
  8: 'Manufacturer',
  9: 'Designer',
  11: 'Vendor URL',
  12: 'Designer URL',
  10: 'Description',
  0: 'Copyright',
  7: 'Trademark',
  13: 'License',
  14: 'License URL',
  19: 'Sample text',
};

export const FEATURE_NAMES: Record<string, string> = {
  liga: 'Standard ligatures',
  dlig: 'Discretionary ligatures',
  clig: 'Contextual ligatures',
  calt: 'Contextual alternates',
  kern: 'Kerning',
  smcp: 'Small caps',
  c2sc: 'Caps to small caps',
  onum: 'Oldstyle figures',
  lnum: 'Lining figures',
  tnum: 'Tabular figures',
  pnum: 'Proportional figures',
  frac: 'Fractions',
  sups: 'Superscript',
  subs: 'Subscript',
  ordn: 'Ordinals',
  zero: 'Slashed zero',
  case: 'Case-sensitive forms',
  salt: 'Stylistic alternates',
  swsh: 'Swashes',
  ss01: 'Stylistic set 1',
  ss02: 'Stylistic set 2',
  ss03: 'Stylistic set 3',
  ss04: 'Stylistic set 4',
  ss05: 'Stylistic set 5',
  ss06: 'Stylistic set 6',
  ss07: 'Stylistic set 7',
  ss08: 'Stylistic set 8',
  cv01: 'Character variant 1',
  cv02: 'Character variant 2',
  cv03: 'Character variant 3',
  cv11: 'Character variant 11',
  locl: 'Localized forms',
  ccmp: 'Glyph composition',
  mark: 'Mark positioning',
  mkmk: 'Mark-to-mark positioning',
  aalt: 'Access all alternates',
  hist: 'Historical forms',
  titl: 'Titling',
  sinf: 'Scientific inferiors',
  dnom: 'Denominators',
  numr: 'Numerators',
  rlig: 'Required ligatures',
};

export const WEIGHT_NAMES: Record<number, string> = { 100: 'Thin', 200: 'Extra Light', 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'Semi Bold', 700: 'Bold', 800: 'Extra Bold', 900: 'Black' };

/** Unicode blocks for grouping the glyph grid. */
export const BLOCKS: [number, number, string][] = [
  [0x20, 0x7f, 'Basic Latin'],
  [0x80, 0xff, 'Latin-1 Supplement'],
  [0x100, 0x17f, 'Latin Extended-A'],
  [0x180, 0x24f, 'Latin Extended-B'],
  [0x250, 0x2af, 'IPA Extensions'],
  [0x2b0, 0x2ff, 'Spacing Modifiers'],
  [0x300, 0x36f, 'Combining Marks'],
  [0x370, 0x3ff, 'Greek'],
  [0x400, 0x52f, 'Cyrillic'],
  [0x530, 0x58f, 'Armenian'],
  [0x590, 0x5ff, 'Hebrew'],
  [0x600, 0x6ff, 'Arabic'],
  [0x900, 0x97f, 'Devanagari'],
  [0x980, 0x9ff, 'Bengali'],
  [0xe00, 0xe7f, 'Thai'],
  [0x1e00, 0x1eff, 'Latin Extended Additional'],
  [0x1f00, 0x1fff, 'Greek Extended'],
  [0x2000, 0x206f, 'Punctuation'],
  [0x2070, 0x209f, 'Super- and subscripts'],
  [0x20a0, 0x20cf, 'Currency'],
  [0x2100, 0x214f, 'Letterlike symbols'],
  [0x2150, 0x218f, 'Number forms'],
  [0x2190, 0x21ff, 'Arrows'],
  [0x2200, 0x22ff, 'Math operators'],
  [0x2300, 0x23ff, 'Technical'],
  [0x2460, 0x24ff, 'Enclosed alphanumerics'],
  [0x2500, 0x257f, 'Box drawing'],
  [0x2580, 0x259f, 'Block elements'],
  [0x25a0, 0x25ff, 'Geometric shapes'],
  [0x2600, 0x26ff, 'Misc symbols'],
  [0x2700, 0x27bf, 'Dingbats'],
  [0x3000, 0x303f, 'CJK punctuation'],
  [0x3040, 0x30ff, 'Kana'],
  [0x4e00, 0x9fff, 'CJK ideographs'],
  [0xac00, 0xd7af, 'Hangul'],
  [0xe000, 0xf8ff, 'Private use (icons)'],
  [0xfb00, 0xfb4f, 'Alphabetic presentation forms'],
  [0x1f300, 0x1faff, 'Emoji & pictographs'],
];
export function blockOf(cp: number): string {
  for (const [a, b, n] of BLOCKS) if (cp >= a && cp <= b) return n;
  return 'Other';
}
