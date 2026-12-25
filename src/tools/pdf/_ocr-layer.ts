/**
 * Invisible text over a picture of a page, so that words can be found and copied in any PDF reader.
 * The font has no shapes at all: one empty glyph stands for every character, and a table tells the
 * reader which letter it is. That way it works for Hindi and every other script without a large font.
 */
/** Our own 252-byte TrueType font with two empty glyphs, 500 units wide. */
const BLANK_TTF =
  'AAEAAAAGAEAAAgAgZ2x5ZgAAAAAAAABsAAAABGhlYWRhC0M9AAAAcAAAADZoaGVhBRYBLgAAAKgAAAAkaG10eAH0AAAAAADMAAAABmxvY2EAAAAAAAAA1AAAAAZtYXhwAAMAAQAAANwAAAAgAAAAAAABAAAAAQAAZv6RhF8PPPUAAwPoAAAAAAAAAAAAAAAAAAAAAAAA/zgB9AMgAAAACAACAAAAAAAAAAEAAAMg/zgAAAH0AAAAAAH0AAEAAAAAAAAAAAAAAAAAAAABAfQAAAAAAAAAAAAAAAAAAAABAAAAAgAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAA';

/**
 * Every code is the UTF-16 value of the character itself. Emoji need two of those, and readers do not put the halves
 * together again: they get a code of their own from the private area (`extra`).
 */
export const toUnicode = (extra: string[] = []) => `/CIDInit /ProcSet findresource begin
12 dict begin
begincmap
/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def
/CMapName /Adobe-Identity-UCS def
/CMapType 2 def
1 begincodespacerange
<0000> <FFFF>
endcodespacerange
${extra.length ? '2 beginbfrange\n<0000> <DFFF> <0000>\n<F900> <FFFF> <F900>' : '1 beginbfrange\n<0000> <FFFF> <0000>'}
endbfrange
${Array.from({ length: Math.ceil(extra.length / 100) }, (_, k) => {
  const part = extra.slice(k * 100, k * 100 + 100);
  return `${part.length} beginbfchar\n${part.map((c, i) => `<${(0xe000 + k * 100 + i).toString(16)}> <${hex(c)}>`).join('\n')}\nendbfchar\n`;
}).join('')}endcmap
CMapName currentdict /CMap defineresource pop
end
end`;

/** The parts of the font, as PDF source, for a file that is written by hand (see _picture-pdf.ts). */
export const FONT_PARTS = {
  ttf: () => Uint8Array.from(atob(BLANK_TTF), (c) => c.charCodeAt(0)),
  descriptor: { Type: 'FontDescriptor', FontName: 'TLBlank', Flags: 4, FontBBox: [0, -200, 500, 800], ItalicAngle: 0, Ascent: 800, Descent: -200, CapHeight: 800, StemV: 80 },
  /** Every character uses glyph 1. */
  glyphMap: () => {
    const m = new Uint8Array(0x20000);
    for (let i = 1; i < m.length; i += 2) m[i] = 1;
    return m;
  },
};

export interface LayerWord {
  text: string;
  /** Where the word starts and ends on its baseline, in PDF units. */
  x: number;
  y: number;
  x2: number;
  y2: number;
  /** Height of the line. */
  size: number;
}

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/;
const hex = (s: string) => {
  let out = '';
  for (let i = 0; i < s.length; i++) out += s.charCodeAt(i).toString(16).padStart(4, '0');
  return out;
};
const n = (v: number) => String(Math.round(v * 1000) / 1000);
/**
 * Content that writes the words invisibly. `font` is the name of the font in the resources of the page; `encode` can swap
 * characters for codes of their own.
 */
export function layerOps(words: LayerWord[], font: string, encode = (s: string) => s): string {
  const out: string[] = ['q BT 3 Tr'];
  let size = 0;
  for (const w of words) {
    const text = encode(w.text.replace(/[\u0000-\u001f]/g, ' '));
    const len = Math.hypot(w.x2 - w.x, w.y2 - w.y);
    if (!text.trim() || !(len > 0) || !(w.size > 0)) continue;
    const s = Math.max(1, Math.round(w.size * 10) / 10);
    if (s !== size) out.push(`/${font} ${n((size = s))} Tf`);
    let cos = (w.x2 - w.x) / len;
    let sin = (w.y2 - w.y) / len;
    let { x, y, x2, y2 } = w;
    // On a slightly crooked scan every word lies straight, at the height of its middle: many readers tear slanted words apart.
    const near = Math.abs(sin) < 0.25 ? [Math.sign(cos), 0] : Math.abs(cos) < 0.25 ? [0, Math.sign(sin)] : null;
    if (near && (near[0] !== cos || near[1] !== sin)) {
      [cos, sin] = near;
      const mx = (x + x2) / 2;
      const my = (y + y2) / 2;
      [x, y, x2, y2] = [mx - (cos * len) / 2, my - (sin * len) / 2, mx + (cos * len) / 2, my + (sin * len) / 2];
    }
    out.push(`${n((len / (text.length * s * 0.5)) * 100)} Tz`);
    // Urdu and Arabic run from right to left: the word starts at its right end and goes the other way.
    if (RTL.test(text)) out.push(`${n(-cos)} ${n(-sin)} ${n(-sin)} ${n(cos)} ${n(x2)} ${n(y2)} Tm`);
    else out.push(`${n(cos)} ${n(sin)} ${n(-sin)} ${n(cos)} ${n(x)} ${n(y)} Tm`);
    // The space after the word is written too: it falls in the gap and keeps words apart when they are copied.
    out.push(`<${hex(text + ' ')}> Tj`);
  }
  out.push('ET Q');
  return out.length > 2 ? out.join('\n') : '';
}

export type M6 = [number, number, number, number, number, number];
export const apply = (m: M6 | number[], x: number, y: number): [number, number] => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
