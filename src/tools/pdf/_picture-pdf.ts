/**
 * Writes a PDF with text in any language and with emoji, which the fonts of a PDF can not draw. The browser draws every
 * word once, its outline goes into the file, and the file uses it wherever the word stands. So letters are sharp at
 * every zoom and a long chat stays small. The words also go invisibly on top, so they can be searched and copied. The file is put together from parts
 * and never drawn as a whole: a thousand pages work on a phone.
 */
import { FONT_PARTS, layerOps, toUnicode, type LayerWord } from './_ocr-layer';
import { outlines } from './_outline';

const utf16 = (s: string) => {
  let out = 'FEFF';
  for (let i = 0; i < s.length; i++) out += s.charCodeAt(i).toString(16).padStart(4, '0');
  return `<${out}>`;
};

async function squeeze(data: Uint8Array | string): Promise<{ data: Uint8Array | string; filter: string }> {
  if (typeof CompressionStream === 'undefined') return { data, filter: '' };
  const s = new Blob([data as BlobPart]).stream().pipeThrough(new CompressionStream('deflate'));
  return { data: new Uint8Array(await new Response(s).arrayBuffer()), filter: '/Filter /FlateDecode ' };
}
const n = (v: number) => String(Math.round(v * 100) / 100);
const rgb = (hex: string) => [1, 3, 5].map((i) => n(parseInt(hex.slice(i, i + 2), 16) / 255)).join(' ');
/** Emoji with everything that belongs to them: skin tone, joined families, flags. */
const EMOJI = /((?:\p{Regional_Indicator}{2}|[0-9#*]\ufe0f?\u20e3|\p{Extended_Pictographic}(?:\ufe0f|\p{Emoji_Modifier}|\u200d\p{Extended_Pictographic}|[\u{e0020}-\u{e007f}])*)+)/u;
const PLAIN = /^[!-~\u00a1-\u00ff\u2013-\u201d\u2022\u2026\u20ac\u20b9]+$/;
const RTL = /^[^\p{L}]*[\u0590-\u08ff]/u;
/** Pixels for font size 1 when a word is drawn. */
const EM = 84;
/** Steps in one pixel, so that outlines are written in whole numbers. */
const FINE = 10;

interface Glyph {
  id: number;
  /** An emoji is a picture: its place and size for font size 1, from the pen to the left and lower edge. */
  pic?: { left: number; low: number; w: number; h: number };
}

export class PicturePdf {
  private parts: BlobPart[] = [];
  private size = 0;
  private at: number[] = [];
  private kids: number[] = [];
  private marks: { title: string; page: number }[] = [];
  /** Emoji and other characters outside the first 65536, each with its own code from E000 on. */
  private extra = new Map<string, string>();
  private next = 5; // 1 catalog, 2 pages, 3 font, 4 list of single letters
  /** Letters that words are put together from. */
  private letters = new Map<string, string>();
  private glyphs = new Map<string, Glyph | null>();
  private widths = new Map<string, number>();
  /** Pictures that still have to be squeezed and written. */
  private waiting: (() => Promise<void>)[] = [];
  private pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  private ops: string[] = [];
  private used = new Set<number>();
  private words: LayerWord[] = [];
  private color = '';

  constructor(
    private title: string,
    private family: string,
    private W: number,
    private H: number,
  ) {
    this.raw('%PDF-1.5\n%\u00e2\u00e3\u00cf\u00d3\n');
  }
  get pages() {
    return this.kids.length;
  }

  // ---- Drawing. All places are in points from the top left. ----
  private font(px: number, bold: boolean) {
    this.pen.font = `${bold ? 600 : 400} ${px}px ${this.family}`;
  }
  /** Width of a word. */
  width(s: string, size: number, bold = false): number {
    const key = bold ? `b${s}` : `n${s}`;
    let w = this.widths.get(key);
    if (w === undefined) {
      this.font(100, bold);
      w = this.pen.measureText(s).width / 100;
      if (this.widths.size > 20000) this.widths.clear();
      this.widths.set(key, w);
    }
    return w * size;
  }

  private fill(color: string) {
    if (color !== this.color) this.ops.push(`${rgb((this.color = color))} rg`);
  }
  private path(x: number, y: number, w: number, h: number, r: number) {
    r = Math.min(r, w / 2, h / 2);
    const b = this.H - y - h;
    const k = r * 0.45;
    const [X, Y] = [x + w, b + h];
    return `${n(x + r)} ${n(b)} m ${n(X - r)} ${n(b)} l ${n(X - k)} ${n(b)} ${n(X)} ${n(b + k)} ${n(X)} ${n(b + r)} c ${n(X)} ${n(Y - r)} l ${n(X)} ${n(Y - k)} ${n(X - k)} ${n(Y)} ${n(X - r)} ${n(Y)} c ${n(x + r)} ${n(Y)} l ${n(x + k)} ${n(Y)} ${n(x)} ${n(Y - k)} ${n(x)} ${n(Y - r)} c ${n(x)} ${n(b + r)} l ${n(x)} ${n(b + k)} ${n(x + k)} ${n(b)} ${n(x + r)} ${n(b)} c h`;
  }
  box(x: number, y: number, w: number, h: number, r: number, color: string) {
    this.fill(color);
    this.ops.push(`${this.path(x, y, w, h, r)} f`);
  }

  /** One line of text. x is the left edge, `base` the baseline. */
  text(s: string, x: number, base: number, size: number, color: string, bold = false, w = 0) {
    if (!s.trim()) return;
    const gap = this.width(' ', size, bold);
    const rtl = RTL.test(s);
    // In an Urdu line, English words and numbers that follow each other keep their own order.
    const words: string[] = [];
    let before = true;
    for (const t of s.split(' ')) {
      const own = !rtl || /[\u0590-\u08ff]/.test(t);
      if (own || before) words.push(t);
      else words[words.length - 1] += ` ${t}`;
      before = own;
    }
    const list = words.map((t) => ({ t, w: this.width(t, size, bold) }));
    const whole = w || list.reduce((a, b) => a + b.w, 0) + gap * (list.length - 1);
    let at = x;
    this.fill(color);
    for (const { t, w: ww } of list) {
      const left = rtl ? 2 * x + whole - at - ww : at;
      if (t) {
        let px = left;
        for (const part of t.split(EMOJI)) {
          if (!part) continue;
          const g = this.glyph(part, bold);
          if (g) {
            this.used.add(g.id);
            const y = this.H - base;
            const k = Math.round((size / EM / FINE) * 1e6) / 1e6;
            this.ops.push(g.pic ? `q ${n(g.pic.w * size)} 0 0 ${n(g.pic.h * size)} ${n(px + g.pic.left * size)} ${n(y + g.pic.low * size)} cm /P${g.id} Do Q` : `q ${k} 0 0 ${k} ${n(px)} ${n(y)} cm /P${g.id} Do Q`);
          }
          px += this.width(part, size, bold);
        }
        this.words.push({ text: t, x: left, y: this.H - base, x2: left + ww, y2: this.H - base, size: size * 1.25 });
      }
      at += ww + gap;
    }
  }

  /** The outline of a word, or a small colour picture for emoji. */
  private glyph(s: string, bold: boolean): Glyph | null {
    const key = bold ? `b${s}` : `n${s}`;
    const old = this.glyphs.get(key);
    if (old !== undefined) return old;
    // Letters that stand side by side are drawn once for all words. Joined scripts such as Hindi are drawn word by word.
    if (s.length > 1 && PLAIN.test(s)) return this.spelled(s, bold, key);
    const g = this.pen;
    this.font(EM, bold);
    g.textAlign = 'left';
    g.direction = 'ltr';
    const m = g.measureText(s);
    const l = Math.ceil(Math.max(0, m.actualBoundingBoxLeft)) + 3;
    const t = Math.ceil(Math.max(0, m.actualBoundingBoxAscent)) + 3;
    const w = Math.min(8000, Math.ceil(l + Math.max(m.width, m.actualBoundingBoxRight)) + 3);
    const h = t + Math.ceil(Math.max(0, m.actualBoundingBoxDescent)) + 3;
    if (g.canvas.width < w || g.canvas.height < h) {
      g.canvas.width = Math.max(g.canvas.width, w);
      g.canvas.height = Math.max(g.canvas.height, h);
    } else g.clearRect(0, 0, g.canvas.width, g.canvas.height);
    this.font(EM, bold);
    g.textAlign = 'left';
    g.direction = 'ltr';
    g.fillStyle = '#000';
    g.fillText(s, l, t);
    const d = g.getImageData(0, 0, w, h).data;
    let ink = false;
    let coloured = false;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 100) continue;
      ink = true;
      if (d[i] + d[i + 1] + d[i + 2] > 60) {
        coloured = true;
        break;
      }
    }
    if (!ink) {
      this.glyphs.set(key, null);
      return null;
    }
    const id = this.next++;
    const alpha = new Uint8Array(w * h);
    for (let j = 0; j < alpha.length; j++) alpha[j] = d[j * 4 + 3];
    const out: Glyph = coloured ? { id, pic: { left: -l / EM, low: (t - h) / EM, w: w / EM, h: h / EM } } : { id };
    this.glyphs.set(key, out);
    if (coloured) {
      const mask = this.next++;
      const pix = new Uint8Array(w * h * 3);
      for (let i = 0, j = 0; j < pix.length; i += 4, j += 3) [pix[j], pix[j + 1], pix[j + 2]] = [d[i], d[i + 1], d[i + 2]];
      const dict = `/Type /XObject /Subtype /Image /Width ${w} /Height ${h} /BitsPerComponent 8`;
      this.waiting.push(async () => {
        const [a, b] = await Promise.all([squeeze(pix), squeeze(alpha)]);
        this.stream(id, `${dict} /ColorSpace /DeviceRGB /SMask ${mask} 0 R ${a.filter}`, a.data);
        this.stream(mask, `${dict} /ColorSpace /DeviceGray ${b.filter}`, b.data);
      });
    } else {
      // Points are measured from pixel centres, and up is up in a PDF.
      const X = (v: number) => Math.round((v + 0.5 - l) * FINE);
      const Y = (v: number) => Math.round((t - v - 0.5) * FINE);
      let path = '';
      for (const line of outlines(alpha, w, h)) {
        for (let i = 0; i < line.length; i += 2) path += `${X(line[i])} ${Y(line[i + 1])} ${i ? 'l' : 'm'}\n`;
        path += 'h\n';
      }
      this.waiting.push(async () => {
        const a = await squeeze(`${path}f*`);
        this.stream(id, `/Type /XObject /Subtype /Form /BBox [${-l * FINE} ${(t - h) * FINE} ${(w - l) * FINE} ${t * FINE}] ${a.filter}`, a.data);
      });
    }
    return out;
  }

  private spelled(s: string, bold: boolean, key: string): Glyph {
    let ops = '';
    let at = 0;
    let done = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      const g = this.glyph(c, bold);
      if (!g) continue;
      // The width of the word so far, less this letter: that keeps the space the font puts between two letters.
      let x = 0;
      if (i) {
        const own = this.width(c, 100, bold);
        this.font(100, bold);
        x = this.pen.measureText(s.slice(0, i + 1)).width - own;
      }
      const name = `L${g.id}`;
      this.letters.set(name, `/${name} ${g.id} 0 R`);
      at = Math.round((x / 100) * EM * FINE);
      ops += `${at === done ? '' : `1 0 0 1 ${at - done} 0 cm `}/${name} Do\n`;
      done = at;
    }
    const out: Glyph = { id: this.next++ };
    this.glyphs.set(key, out);
    const wide = Math.ceil(this.width(s, EM * FINE, bold));
    this.waiting.push(async () => {
      const a = ops.length > 60 ? await squeeze(ops) : { data: ops, filter: '' };
      this.stream(out.id, `/Type /XObject /Subtype /Form /BBox [${-EM * FINE} ${-EM * FINE} ${wide + EM * FINE} ${2 * EM * FINE}] /Resources 4 0 R ${a.filter}`, a.data);
    });
    return out;
  }

  /** A photo with round corners. `ground` shows behind a sticker that is partly clear. */
  async photo(src: CanvasImageSource, x: number, y: number, w: number, h: number, ground: string, r = 4) {
    const c = document.createElement('canvas');
    // 200 dots per inch are enough for a photo of this size.
    c.width = Math.max(1, Math.round(w * 2.8));
    c.height = Math.max(1, Math.round(h * 2.8));
    const g = c.getContext('2d')!;
    g.fillStyle = ground;
    g.fillRect(0, 0, c.width, c.height);
    g.imageSmoothingQuality = 'high';
    g.drawImage(src, 0, 0, c.width, c.height);
    const jpg = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/jpeg', 0.82));
    const [cw, ch] = [c.width, c.height];
    c.width = c.height = 0;
    if (!jpg) return;
    const id = this.next++;
    this.stream(id, `/Type /XObject /Subtype /Image /Width ${cw} /Height ${ch} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`, jpg);
    this.used.add(id);
    this.ops.push(`q ${this.path(x, y, w, h, r)} W n ${n(w)} 0 0 ${n(h)} ${n(x)} ${n(this.H - y - h)} cm /P${id} Do Q`);
  }

  /** Puts what was drawn on a page and begins a new one. */
  async endPage() {
    for (const job of this.waiting.splice(0)) await job();
    const [page, content] = [this.next++, this.next++];
    const text = await squeeze(`${this.ops.join('\n')}\n${layerOps(this.words, 'T', this.encode)}`);
    this.object(page, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${this.W} ${this.H}] /Resources << /XObject << ${[...this.used].map((i) => `/P${i} ${i} 0 R`).join(' ')} >> /Font << /T 3 0 R >> >> /Contents ${content} 0 R >>`);
    this.stream(content, text.filter, text.data);
    this.kids.push(page);
    this.ops = [];
    this.words = [];
    this.used.clear();
    this.color = '';
  }
  get empty() {
    return !this.ops.length;
  }

  /** Only for text in which every character is one byte. */
  private raw(s: string) {
    const b = Uint8Array.from(s, (c) => c.charCodeAt(0));
    this.parts.push(b);
    this.size += b.length;
  }
  private object(id: number, s: string) {
    this.at[id] = this.size;
    this.raw(`${id} 0 obj\n${s}\nendobj\n`);
  }
  private stream(id: number, dict: string, data: Uint8Array | Blob | string) {
    this.at[id] = this.size;
    const blob = typeof data === 'string' ? Uint8Array.from(data, (c) => c.charCodeAt(0)) : data;
    const length = blob instanceof Blob ? blob.size : blob.length;
    this.raw(`${id} 0 obj\n<< ${dict} /Length ${length} >>\nstream\n`);
    this.parts.push(blob as BlobPart);
    this.size += length;
    this.raw('\nendstream\nendobj\n');
  }

  private encode = (s: string) =>
    s.replace(/[\ue000-\uf8ff]/g, '').replace(/[\u{10000}-\u{10ffff}]/gu, (c) => {
      let code = this.extra.get(c);
      if (!code) {
        if (this.extra.size >= 6400) return ' ';
        this.extra.set(c, (code = String.fromCharCode(0xe000 + this.extra.size)));
      }
      return code;
    });

  /** Bookmark that leads to the page that is being drawn. */
  mark(title: string) {
    this.marks.push({ title, page: this.kids.length });
  }

  async finish(): Promise<Blob> {
    if (!this.empty || !this.kids.length) await this.endPage();
    const id = () => this.next++;
    const [cid, map, desc, file, uni, info] = [id(), id(), id(), id(), id(), id()];
    const ttf = FONT_PARTS.ttf();
    const d = FONT_PARTS.descriptor;
    this.object(3, `<< /Type /Font /Subtype /Type0 /BaseFont /${d.FontName} /Encoding /Identity-H /DescendantFonts [${cid} 0 R] /ToUnicode ${uni} 0 R >>`);
    this.object(cid, `<< /Type /Font /Subtype /CIDFontType2 /BaseFont /${d.FontName} /DW 500 /CIDToGIDMap ${map} 0 R /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${desc} 0 R >>`);
    const glyphs = await squeeze(FONT_PARTS.glyphMap());
    this.stream(map, glyphs.filter, glyphs.data);
    this.object(desc, `<< /Type /FontDescriptor /FontName /${d.FontName} /Flags ${d.Flags} /FontBBox [${d.FontBBox.join(' ')}] /ItalicAngle 0 /Ascent ${d.Ascent} /Descent ${d.Descent} /CapHeight ${d.CapHeight} /StemV ${d.StemV} /FontFile2 ${file} 0 R >>`);
    this.stream(file, `/Length1 ${ttf.length}`, ttf);
    this.stream(uni, '', toUnicode([...this.extra.keys()]));
    this.object(info, `<< /Title ${utf16(this.title)} /Producer (Tuloza) >>`);
    this.object(4, `<< /XObject << ${[...this.letters.values()].join(' ')} >> >>`);
    let outline = '';
    if (this.marks.length > 1) {
      const root = id();
      const ids = this.marks.map(id);
      this.marks.forEach((m, i) =>
        this.object(ids[i], `<< /Title ${utf16(m.title)} /Parent ${root} 0 R${i ? ` /Prev ${ids[i - 1]} 0 R` : ''}${i < ids.length - 1 ? ` /Next ${ids[i + 1]} 0 R` : ''} /Dest [${this.kids[Math.min(m.page, this.kids.length - 1)]} 0 R /Fit] >>`),
      );
      this.object(root, `<< /Type /Outlines /First ${ids[0]} 0 R /Last ${ids[ids.length - 1]} 0 R /Count ${ids.length} >>`);
      outline = ` /Outlines ${root} 0 R`;
    }
    this.object(2, `<< /Type /Pages /Kids [${this.kids.map((k) => `${k} 0 R`).join(' ')}] /Count ${this.kids.length} >>`);
    this.object(1, `<< /Type /Catalog /Pages 2 0 R${outline} >>`);
    const start = this.size;
    const total = this.next;
    let table = `xref\n0 ${total}\n0000000000 65535 f \n`;
    for (let i = 1; i < total; i++) table += `${String(this.at[i]).padStart(10, '0')} 00000 n \n`;
    this.raw(`${table}trailer\n<< /Size ${total} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${start}\n%%EOF\n`);
    return new Blob(this.parts, { type: 'application/pdf' });
  }
}
