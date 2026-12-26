/**
 * Drawing surface shared by all document makers: the same drawing code renders to a canvas
 * (preview, PNG) and to a vector PDF. Units are millimetres, font sizes are points.
 * Text the built-in PDF fonts cannot encode (Hindi, rupee sign, script font) is embedded as a
 * high-resolution image, line by line.
 */
import type { jsPDF } from 'jspdf';
import caveat from '@fontsource/caveat/files/caveat-latin-700-normal.woff2?url';
import mukta from '../../assets/fonts/mukta-devanagari-400.woff2?url';
import muktaBold from '../../assets/fonts/mukta-devanagari-600.woff2?url';
import kalam from '@fontsource/kalam/files/kalam-devanagari-400-normal.woff2?url';
import kalamBold from '@fontsource/kalam/files/kalam-devanagari-700-normal.woff2?url';

export type Font = 'sans' | 'serif' | 'mono' | 'script';
export type Cmd = [string, ...number[]];
export interface Paint {
  fill?: string;
  stroke?: string;
  lw?: number;
  alpha?: number;
  dash?: number[];
}
export interface Txt {
  f?: Font;
  /** size in points */
  z?: number;
  c?: string;
  b?: boolean;
  i?: boolean;
  /** letter spacing in mm */
  ls?: number;
  al?: 'l' | 'c' | 'r';
  /** rotation in degrees, counter-clockwise */
  ang?: number;
  /** shrink the text until it fits this width (mm) */
  max?: number;
  /** with max: use two lines instead of shrinking the text a lot; the last line stays on the baseline */
  two?: boolean;
  alpha?: number;
  /** line height multiplier for wrapped text */
  lh?: number;
}

export const PT = 25.4 / 72;
// Upright system faces first; then the bundled Mukta, for devices without a Hindi font. Kalam is the handwritten style.
const DEVA = '"Noto Sans Devanagari", "Nirmala UI", "Kohinoor Devanagari", "Devanagari MT", "Mangal", "TL Upright", "TL Deva"';
const FAMILY: Record<Font, string> = {
  sans: `Helvetica, Arial, "Liberation Sans", ${DEVA}, sans-serif`,
  serif: `"Times New Roman", Times, "Liberation Serif", "Noto Serif Devanagari", ${DEVA}, serif`,
  mono: `"Courier New", Courier, "Liberation Mono", ${DEVA}, monospace`,
  script: `"TL Script", "TL Deva", ${DEVA}, cursive`,
};
const PDF_FONT: Record<Font, string> = { sans: 'helvetica', serif: 'times', mono: 'courier', script: 'times' };

let fontsReady: Promise<void> | null = null;
export function loadFonts(): Promise<void> {
  fontsReady ??= (async () => {
    const range = 'U+0900-097F, U+1CD0-1CF9, U+200C-200D, U+25CC, U+A830-A839, U+A8E0-A8FB';
    const faces = [
      new FontFace('TL Upright', `url(${mukta}) format('woff2')`, { unicodeRange: range, weight: '400' }),
      new FontFace('TL Upright', `url(${muktaBold}) format('woff2')`, { unicodeRange: range, weight: '700' }),
      new FontFace('TL Script', `url(${caveat}) format('woff2')`),
      new FontFace('TL Deva', `url(${kalam}) format('woff2')`, { unicodeRange: range, weight: '400' }),
      new FontFace('TL Deva', `url(${kalamBold}) format('woff2')`, { unicodeRange: range, weight: '700' }),
    ];
    await Promise.all(
      faces.map(async (f) => {
        try {
          await f.load();
          document.fonts.add(f);
        } catch {
          /* fall back to system fonts */
        }
      }),
    );
    widthCache.clear();
  })();
  return fontsReady;
}

// ---------------------------------------------------------------------------
// Measuring
// ---------------------------------------------------------------------------
let mctx: CanvasRenderingContext2D | null = null;
const widthCache = new Map<string, number>();
export const deva = /[\u0900-\u097f]/;
// Devanagari has no true italic: browsers would slant it artificially, so keep it upright.
const css = (o: Txt, px: number, s: string) =>
  `${o.i && !deva.test(s) ? 'italic ' : ''}${o.b && (o.f !== 'script' || deva.test(s)) ? 700 : 400} ${px}px ${FAMILY[o.f ?? 'sans']}`;
/** User-visible characters, so that a Hindi syllable or an emoji is never split. */
export function graphemes(s: string): string[] {
  const Seg = (Intl as any).Segmenter;
  return Seg ? Array.from(new Seg(undefined, { granularity: 'grapheme' }).segment(s), (x: any) => x.segment) : [...s];
}
const joined = /[\u0600-\u06ff\u0900-\u0dff]/;
const spacing = (s: string, o: Txt) => (o.ls && !joined.test(s) ? o.ls : 0);

/** Text width in mm. */
export function tw(s: string, o: Txt = {}): number {
  if (!s) return 0;
  const key = `${o.f ?? 'sans'}|${o.b ? 1 : 0}|${o.i ? 1 : 0}|${s}`;
  let w = widthCache.get(key);
  if (w === undefined) {
    mctx ??= document.createElement('canvas').getContext('2d')!;
    mctx.font = css(o, 100, s);
    w = mctx.measureText(s).width / 100;
    if (widthCache.size > 6000) widthCache.clear();
    widthCache.set(key, w);
  }
  return w * (o.z ?? 10) * PT + spacing(s, o) * Math.max(0, [...s].length - 1);
}

/** Word-wrap to a width in mm. Keeps explicit line breaks. */
export function wrap(text: string, w: number, o: Txt = {}): string[] {
  const out: string[] = [];
  for (const raw of String(text ?? '').replace(/\r/g, '').split('\n')) {
    let line = '';
    for (const word of raw.split(/\s+/).filter(Boolean)) {
      const next = line ? line + ' ' + word : word;
      if (tw(next, o) <= w) {
        line = next;
        continue;
      }
      if (line) out.push(line);
      line = word;
      while (tw(line, o) > w && line.length > 1) {
        const chars = graphemes(line);
        if (chars.length < 2) break;
        let n = chars.length - 1;
        while (n > 1 && tw(chars.slice(0, n).join(''), o) > w) n--;
        out.push(chars.slice(0, n).join(''));
        line = chars.slice(n).join('');
      }
    }
    out.push(line);
  }
  while (out.length && !out[out.length - 1]) out.pop();
  return out;
}

/** Join short items with a separator, breaking only between items. */
export function pack(items: string[], sep: string, w: number, o: Txt = {}): string[] {
  const out: string[] = [];
  let line = '';
  for (const it of items) {
    const next = line ? line + sep + it : it;
    if (line && tw(next, o) > w) {
      out.push(line);
      line = it;
    } else line = next;
  }
  if (line) out.push(line);
  return out.flatMap((l) => (tw(l, o) > w ? wrap(l, w, o) : [l]));
}
/** pack() at the largest size that needs at most n lines. */
export function packFit(items: string[], sep: string, w: number, o: Txt, n: number): { lines: string[]; z: number } {
  let z = o.z ?? 10;
  let lines = pack(items, sep, w, o);
  while (lines.length > n && z > 5) lines = pack(items, sep, w, { ...o, z: (z -= 0.25) });
  return { lines, z };
}
/** Largest size (up to o.z) at which no single word is wider than w. */
export function wordFit(t: string, w: number, o: Txt): number {
  const widest = Math.max(0.01, ...String(t ?? '').split(/\s+/).map((x) => tw(x, o)));
  return (o.z ?? 10) * Math.min(1, w / widest);
}

export const lineH = (o: Txt) => (o.z ?? 10) * PT * (o.lh ?? 1.35);

// ---------------------------------------------------------------------------
// Colour helpers
// ---------------------------------------------------------------------------
const rgb = (hex: string): [number, number, number] => {
  let s = String(hex || '').replace('#', '');
  if (s.length === 3) s = [...s].map((c) => c + c).join('');
  const n = parseInt(s.slice(0, 6), 16);
  return Number.isFinite(n) && s.length >= 6 ? [(n >> 16) & 255, (n >> 8) & 255, n & 255] : [40, 40, 40];
};
/** Mix two colours; t = 0 gives a, t = 1 gives b. */
export function mix(a: string, b: string, t: number): string {
  const x = rgb(a);
  const y = rgb(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
export const tint = (c: string, t: number) => mix(c, '#ffffff', t);
export const shade = (c: string, t: number) => mix(c, '#000000', t);
export function lum(c: string): number {
  const [r, g, b] = rgb(c).map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** Readable text colour on a background. */
export const on = (bg: string) => (lum(bg) > 0.36 ? '#1c1c22' : '#ffffff');

// ---------------------------------------------------------------------------
// Surface
// ---------------------------------------------------------------------------
export abstract class Surf {
  ox = 0;
  oy = 0;
  constructor(
    public w: number,
    public h: number,
  ) {}
  abstract path(cmds: Cmd[], o: Paint): void;
  protected abstract glyphs(s: string, x: number, y: number, o: Txt, width: number): void;
  protected abstract put(c: HTMLCanvasElement, x: number, y: number, w: number, h: number, png: boolean): void;
  protected abstract clip(x: number, y: number, w: number, h: number, fn: () => void): void;

  /** Draw inside a clipped box with its own origin and size. */
  sub(x: number, y: number, w: number, h: number, fn: (s: Surf) => void) {
    this.clip(x, y, w, h, () => {
      const prev = [this.ox, this.oy, this.w, this.h];
      this.ox += x;
      this.oy += y;
      this.w = w;
      this.h = h;
      try {
        fn(this);
      } finally {
        [this.ox, this.oy, this.w, this.h] = prev;
      }
    });
  }
  rect(x: number, y: number, w: number, h: number, o: Paint & { r?: number }) {
    const r = Math.min(o.r ?? 0, w / 2, h / 2);
    if (r <= 0) return this.path([['M', x, y], ['L', x + w, y], ['L', x + w, y + h], ['L', x, y + h], ['Z']], o);
    const k = r * 0.4477;
    this.path(
      [
        ['M', x + r, y],
        ['L', x + w - r, y],
        ['C', x + w - k, y, x + w, y + k, x + w, y + r],
        ['L', x + w, y + h - r],
        ['C', x + w, y + h - k, x + w - k, y + h, x + w - r, y + h],
        ['L', x + r, y + h],
        ['C', x + k, y + h, x, y + h - k, x, y + h - r],
        ['L', x, y + r],
        ['C', x, y + k, x + k, y, x + r, y],
        ['Z'],
      ],
      o,
    );
  }
  bg(c: string) {
    // A little beyond the edge, so viewers show no hairline there.
    this.rect(-0.3, -0.3, this.w + 0.6, this.h + 0.6, { fill: c });
  }
  line(x1: number, y1: number, x2: number, y2: number, c: string, lw = 0.25, dash?: number[], alpha?: number) {
    this.path([['M', x1, y1], ['L', x2, y2]], { stroke: c, lw, dash, alpha });
  }
  ell(cx: number, cy: number, rx: number, ry: number, o: Paint) {
    const a = rx * 0.5523;
    const b = ry * 0.5523;
    this.path(
      [
        ['M', cx + rx, cy],
        ['C', cx + rx, cy + b, cx + a, cy + ry, cx, cy + ry],
        ['C', cx - a, cy + ry, cx - rx, cy + b, cx - rx, cy],
        ['C', cx - rx, cy - b, cx - a, cy - ry, cx, cy - ry],
        ['C', cx + a, cy - ry, cx + rx, cy - b, cx + rx, cy],
        ['Z'],
      ],
      o,
    );
  }
  circle(cx: number, cy: number, r: number, o: Paint) {
    this.ell(cx, cy, r, r, o);
  }
  poly(pts: number[][], o: Paint) {
    if (pts.length) this.path([...pts.map((p, i) => [i ? 'L' : 'M', p[0], p[1]] as Cmd), ['Z']], o);
  }
  text(s: string, x: number, y: number, o: Txt = {}) {
    s = String(s ?? '');
    if (!s.trim()) return 0;
    let w = tw(s, o);
    if (o.two && o.max && w > o.max / 0.72) {
      const { max, two: _two, ...p } = o;
      let z = Math.min((o.z ?? 10) * 0.86, wordFit(s, max, p));
      const at = () => ({ ...p, z, ls: ((o.ls ?? 0) * z) / (o.z ?? 10) });
      while (wrap(s, max, at()).length > 2 && z > 3) z -= 0.2;
      const L = wrap(s, max, at());
      L.forEach((l, i) => this.text(l, x, y - (L.length - 1 - i) * z * PT * 1.14, at()));
      return max;
    }
    if (o.max && w > o.max) {
      const k = Math.max(0.35, o.max / w);
      o = { ...o, z: (o.z ?? 10) * k, ls: (o.ls ?? 0) * k };
      w = tw(s, o);
    }
    const off = o.al === 'c' ? w / 2 : o.al === 'r' ? w : 0;
    const a = ((o.ang ?? 0) * Math.PI) / 180;
    this.glyphs(s, x - off * Math.cos(a), y + off * Math.sin(a), o, w);
    return w;
  }
  /** Wrapped text; y is the top of the block. Returns the y below it. */
  para(t: string, x: number, y: number, w: number, o: Txt = {}, maxLines = 999): number {
    const L = lineH(o);
    const lines = wrap(t, w, o);
    lines.slice(0, maxLines).forEach((l, i) => {
      const cut = i === maxLines - 1 && lines.length > maxLines ? l.replace(/.{0,2}$/, '…') : l;
      const px = o.al === 'c' ? x + w / 2 : o.al === 'r' ? x + w : x;
      this.text(cut, px, y + L * i + L * 0.76, o);
    });
    return y + L * Math.min(lines.length, maxLines);
  }
  /** Image cropped to cover the box (optionally round), or contained. */
  img(im: HTMLImageElement | HTMLCanvasElement | null | undefined, x: number, y: number, w: number, h: number, o: { round?: number | 'circle'; fit?: 'cover' | 'contain'; al?: 'l' | 'c' | 'r'; alpha?: number } = {}) {
    if (!im) return;
    const iw = (im as HTMLImageElement).naturalWidth || im.width;
    const ih = (im as HTMLImageElement).naturalHeight || im.height;
    if (!iw || !ih) return;
    const contain = o.fit === 'contain';
    if (contain) {
      const k = Math.min(w / iw, h / ih);
      const nw = iw * k;
      const nh = ih * k;
      x += o.al === 'l' ? 0 : o.al === 'r' ? w - nw : (w - nw) / 2;
      y += (h - nh) / 2;
      w = nw;
      h = nh;
    }
    const k = Math.min(12, 2000 / Math.max(w, h));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * k));
    c.height = Math.max(1, Math.round(h * k));
    const g = c.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    g.globalAlpha = o.alpha ?? 1;
    if (o.round) {
      g.beginPath();
      if (o.round === 'circle') g.ellipse(c.width / 2, c.height / 2, c.width / 2, c.height / 2, 0, 0, 7);
      else roundPath(g, c.width, c.height, o.round * k);
      g.clip();
    }
    const s = contain ? c.width / iw : Math.max(c.width / iw, c.height / ih);
    g.drawImage(im, (c.width - iw * s) / 2, contain ? 0 : (c.height - ih * s) * 0.35, iw * s, ih * s);
    this.put(c, x, y, w, h, !!o.round || contain || o.alpha !== undefined);
  }
}

function roundPath(g: CanvasRenderingContext2D, w: number, h: number, r: number) {
  r = Math.min(r, w / 2, h / 2);
  g.moveTo(r, 0);
  g.arcTo(w, 0, w, h, r);
  g.arcTo(w, h, 0, h, r);
  g.arcTo(0, h, 0, 0, r);
  g.arcTo(0, 0, w, 0, r);
  g.closePath();
}

/** Draw a text run on a raw 2D context (x, y in pixels). */
function drawRun(g: CanvasRenderingContext2D, s: string, x: number, y: number, o: Txt, k: number) {
  g.font = css(o, (o.z ?? 10) * PT * k, s);
  g.fillStyle = o.c ?? '#222';
  g.textBaseline = 'alphabetic';
  g.textAlign = 'left';
  const ls = spacing(s, o);
  if (!ls) return g.fillText(s, x, y);
  for (const ch of s) {
    g.fillText(ch, x, y);
    x += (tw(ch, { ...o, ls: 0 }) + ls) * k;
  }
}

export class CanvasSurf extends Surf {
  constructor(
    public g: CanvasRenderingContext2D,
    w: number,
    h: number,
    public k: number,
  ) {
    super(w, h);
  }
  private trace(cmds: Cmd[]) {
    const { g, k, ox, oy } = this;
    g.beginPath();
    for (const [op, ...n] of cmds) {
      const p = n.map((v, i) => (v + (i % 2 ? oy : ox)) * k);
      if (op === 'M') g.moveTo(p[0], p[1]);
      else if (op === 'L') g.lineTo(p[0], p[1]);
      else if (op === 'C') g.bezierCurveTo(p[0], p[1], p[2], p[3], p[4], p[5]);
      else g.closePath();
    }
  }
  path(cmds: Cmd[], o: Paint) {
    const { g, k } = this;
    this.trace(cmds);
    g.globalAlpha = o.alpha ?? 1;
    if (o.fill) {
      g.fillStyle = o.fill;
      g.fill();
    }
    if (o.stroke) {
      g.strokeStyle = o.stroke;
      g.lineWidth = (o.lw ?? 0.25) * k;
      g.setLineDash((o.dash ?? []).map((d) => d * k));
      g.stroke();
      g.setLineDash([]);
    }
    g.globalAlpha = 1;
  }
  protected glyphs(s: string, x: number, y: number, o: Txt) {
    const { g, k } = this;
    g.save();
    g.globalAlpha = o.alpha ?? 1;
    g.translate((x + this.ox) * k, (y + this.oy) * k);
    if (o.ang) g.rotate((-o.ang * Math.PI) / 180);
    drawRun(g, s, 0, 0, o, k);
    g.restore();
  }
  protected put(c: HTMLCanvasElement, x: number, y: number, w: number, h: number) {
    this.g.drawImage(c, (x + this.ox) * this.k, (y + this.oy) * this.k, w * this.k, h * this.k);
  }
  protected clip(x: number, y: number, w: number, h: number, fn: () => void) {
    this.g.save();
    this.trace([['M', x, y], ['L', x + w, y], ['L', x + w, y + h], ['L', x, y + h], ['Z']]);
    this.g.clip();
    fn();
    this.g.restore();
  }
}

// Characters of Windows-1252, the encoding of the built-in PDF fonts.
const notWinAnsi = /[^\u0020-\u007e\u00a0-\u00ff\u20ac\u201a\u0192\u201e\u2026\u2020\u2021\u02c6\u2030\u0160\u2039\u0152\u017d\u2018\u2019\u201c\u201d\u2022\u2013\u2014\u02dc\u2122\u0161\u203a\u0153\u017e\u0178]/;

export class PdfSurf extends Surf {
  constructor(
    public d: jsPDF,
    w: number,
    h: number,
  ) {
    super(w, h);
  }
  private get a(): any {
    return this.d;
  }
  private alpha<T>(v: number | undefined, fn: () => T) {
    if (v === undefined || v >= 1) return fn();
    this.a.setGState(this.a.GState({ opacity: v, 'stroke-opacity': v }));
    fn();
    this.a.setGState(this.a.GState({ opacity: 1, 'stroke-opacity': 1 }));
  }
  private trace(cmds: Cmd[]) {
    const { a, ox, oy } = this;
    for (const [op, ...n] of cmds) {
      const p = n.map((v, i) => v + (i % 2 ? oy : ox));
      if (op === 'M') a.moveTo(p[0], p[1]);
      else if (op === 'L') a.lineTo(p[0], p[1]);
      else if (op === 'C') a.curveTo(p[0], p[1], p[2], p[3], p[4], p[5]);
      else a.close();
    }
  }
  path(cmds: Cmd[], o: Paint) {
    if (!o.fill && !o.stroke) return;
    const a = this.a;
    this.alpha(o.alpha, () => {
      if (o.fill) a.setFillColor(o.fill);
      if (o.stroke) {
        a.setDrawColor(o.stroke);
        a.setLineWidth(o.lw ?? 0.25);
        if (o.dash) a.setLineDashPattern(o.dash, 0);
      }
      this.trace(cmds);
      if (o.fill && o.stroke) a.fillStroke();
      else if (o.fill) a.fill();
      else a.stroke();
      if (o.stroke && o.dash) a.setLineDashPattern([], 0);
    });
  }
  protected glyphs(s: string, x: number, y: number, o: Txt, width: number) {
    const z = o.z ?? 10;
    x += this.ox;
    y += this.oy;
    if (o.f === 'script' || notWinAnsi.test(s)) return this.rasterRun(s, x, y, o, width);
    const d = this.d;
    d.setFont(PDF_FONT[o.f ?? 'sans'], o.b ? (o.i ? 'bolditalic' : 'bold') : o.i ? 'italic' : 'normal');
    d.setFontSize(z);
    d.setTextColor(o.c ?? '#222222');
    const n = [...s].length;
    // Match the on-screen width exactly, even when the preview font differs slightly.
    const natural = this.a.getStringUnitWidth(s, { doKerning: false }) * z * PT || width;
    const cs = n > 1 ? (width - natural) / (n - 1) : 0;
    this.alpha(o.alpha, () => {
      d.text(s, x, y, { angle: o.ang ?? 0, charSpace: Math.abs(cs) < 0.0005 ? 0 : cs });
    });
  }
  private rasterRun(s: string, x: number, y: number, o: Txt, width: number) {
    const em = (o.z ?? 10) * PT;
    const pad = em * 0.5;
    const up = em * 1.35;
    const down = em * 0.75;
    const a = ((o.ang ?? 0) * Math.PI) / 180;
    // Corners of the run relative to the baseline start, rotated.
    const pts = [
      [-pad, -up],
      [width + pad, -up],
      [width + pad, down],
      [-pad, down],
    ].map(([px, py]) => [px * Math.cos(a) + py * Math.sin(a), -px * Math.sin(a) + py * Math.cos(a)]);
    const x0 = Math.min(...pts.map((p) => p[0]));
    const x1 = Math.max(...pts.map((p) => p[0]));
    const y0 = Math.min(...pts.map((p) => p[1]));
    const y1 = Math.max(...pts.map((p) => p[1]));
    const k = Math.min(16, 3200 / Math.max(x1 - x0, y1 - y0));
    const c = document.createElement('canvas');
    c.width = Math.ceil((x1 - x0) * k);
    c.height = Math.ceil((y1 - y0) * k);
    const g = c.getContext('2d')!;
    g.globalAlpha = o.alpha ?? 1;
    g.translate(-x0 * k, -y0 * k);
    g.rotate(-a);
    drawRun(g, s, 0, 0, o, k);
    this.d.addImage(c.toDataURL('image/png'), 'PNG', x + x0, y + y0, c.width / k, c.height / k, undefined, 'FAST');
  }
  protected put(c: HTMLCanvasElement, x: number, y: number, w: number, h: number, png: boolean) {
    this.d.addImage(c.toDataURL(png ? 'image/png' : 'image/jpeg', 0.92), png ? 'PNG' : 'JPEG', x + this.ox, y + this.oy, w, h, undefined, 'FAST');
  }
  protected clip(x: number, y: number, w: number, h: number, fn: () => void) {
    const a = this.a;
    a.saveGraphicsState();
    this.trace([['M', x, y], ['L', x + w, y], ['L', x + w, y + h], ['L', x, y + h], ['Z']]);
    a.clip();
    a.discardPath();
    fn();
    a.restoreGraphicsState();
  }
}

// ---------------------------------------------------------------------------
// Centred / stacked layout that shrinks to fit its box
// ---------------------------------------------------------------------------
export interface Blk extends Txt {
  t?: string;
  /** space above, mm */
  gap?: number;
  /** custom drawing: height in mm */
  h?: number;
  draw?: (s: Surf, x: number, y: number, w: number, k: number) => void;
  /** never wrap; shrink to the box width instead */
  one?: boolean;
  /** part of the box width to use, 0 to 1 */
  part?: number;
}
export function vstack(
  s: Surf,
  blks: (Blk | false | null | undefined | '')[],
  box: { x: number; y: number; w: number; h: number },
  o: { al?: 'l' | 'c' | 'r'; v?: 't' | 'm' | 'b'; grow?: number; /** may grow up to this many times when there is room */ fill?: number } = {},
): number {
  const al = o.al ?? 'c';
  const list = blks.filter((b): b is Blk => !!b && (!!b.draw || !!b.t?.trim()));
  const at = (b: Blk, k: number): Txt => {
    const o1: Txt = { ...b, z: (b.z ?? 10) * k, ls: (b.ls ?? 0) * k, al, lh: b.lh ?? 1.25 };
    // Marks above and below Devanagari letters need more room between lines.
    if (deva.test(b.t ?? '')) o1.lh = Math.max(1.38, o1.lh!);
    // Shrink a long word a little rather than split it.
    if (!b.one) o1.z = Math.max(o1.z! * 0.55, wordFit(b.t ?? '', box.w * (b.part ?? 1) * 0.998, o1));
    return o1;
  };
  const measure = (k: number) =>
    list.reduce((sum, b, i) => {
      const gap = i ? (b.gap ?? 2) * k : 0;
      if (b.draw) return sum + gap + (b.h ?? 0) * k;
      const t = at(b, k);
      return sum + gap + lineH(t) * (b.one ? 1 : wrap(b.t!, box.w * (b.part ?? 1), t).length);
    }, 0);
  let k = (o.grow ?? 1) * (o.fill ?? 1);
  let total = measure(k);
  while (total > box.h && k > 0.25) {
    k *= 0.96;
    total = measure(k);
  }
  let y = box.y + (o.v === 't' ? 0 : o.v === 'b' ? box.h - total : (box.h - total) / 2);
  list.forEach((b, i) => {
    if (i) y += (b.gap ?? 2) * k;
    if (b.draw) {
      b.draw(s, box.x, y, box.w, k);
      y += (b.h ?? 0) * k;
    } else {
      const t = at(b, k);
      if (b.one) {
        const px = al === 'c' ? box.x + box.w / 2 : al === 'r' ? box.x + box.w : box.x;
        s.text(b.t!, px, y + lineH(t) * 0.76, { ...t, max: box.w });
        y += lineH(t);
      } else {
        const W = box.w * (b.part ?? 1);
        y = s.para(b.t!, al === 'c' ? box.x + (box.w - W) / 2 : box.x, y, W, t);
      }
    }
  });
  return y;
}

// ---------------------------------------------------------------------------
// Original decorations
// ---------------------------------------------------------------------------
/** Small deterministic random generator so the preview and the export match. */
export function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const polar = (cx: number, cy: number, r: number, a: number) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];

/** Leaf / petal pointing along angle a (radians). */
export function leaf(s: Surf, x: number, y: number, len: number, a: number, o: Paint, fat = 0.32) {
  const [tx, ty] = polar(x, y, len, a);
  const p = (d: number, side: number) => {
    const [bx, by] = polar(x, y, len * d, a);
    return polar(bx, by, len * fat * side, a + Math.PI / 2);
  };
  const [a1, a2, b1, b2] = [p(0.3, 1), p(0.75, 0.8), p(0.75, -0.8), p(0.3, -1)];
  s.path([['M', x, y], ['C', a1[0], a1[1], a2[0], a2[1], tx, ty], ['C', b1[0], b1[1], b2[0], b2[1], x, y], ['Z']], o);
}
export function flower(s: Surf, x: number, y: number, r: number, c: string, centre: string, petals = 5, rot = 0) {
  for (let ring = 0; ring < 2; ring++)
    for (let i = 0; i < petals; i++)
      leaf(s, x, y, r * (ring ? 0.66 : 1), rot + ((i + ring * 0.5) * 2 * Math.PI) / petals, { fill: ring ? tint(c, 0.32) : c }, ring ? 0.36 : 0.46);
  s.circle(x, y, r * 0.2, { fill: centre });
}
/** Branch of leaves with flowers, growing from a corner. dx, dy = ±1 choose the direction. */
export function floralCorner(s: Surf, x: number, y: number, size: number, dx: number, dy: number, c: { flower: string; leaf: string; centre: string }) {
  const pt = (u: number, v: number) => [x + u * size * dx, y + v * size * dy];
  const ang = (a: number) => Math.atan2(Math.sin(a) * dy, Math.cos(a) * dx);
  const g2 = tint(c.leaf, 0.35);
  for (const flip of [0, 1]) {
    const q = (u: number, v: number) => (flip ? pt(v, u) : pt(u, v));
    const fa = (a: number) => ang(flip ? Math.PI / 2 - a : a);
    const [p0, p1, p2, p3] = [q(0.12, 0.12), q(0.4, 0.02), q(0.7, 0.2), q(1, 0.07)];
    s.path([['M', p0[0], p0[1]], ['C', p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]]], { stroke: c.leaf, lw: size * 0.008 });
    const bez = (t: number) => [0, 1].map((i) => (1 - t) ** 3 * p0[i] + 3 * (1 - t) ** 2 * t * p1[i] + 3 * (1 - t) * t * t * p2[i] + t ** 3 * p3[i]);
    for (let i = 1; i <= 7; i++) {
      const [lx, ly] = bez(i / 7);
      const len = size * (0.19 - i * 0.012);
      leaf(s, lx, ly, len, fa(0.75), { fill: i % 2 ? c.leaf : g2 }, 0.25);
      leaf(s, lx, ly, len * 0.85, fa(-0.65), { fill: i % 2 ? g2 : c.leaf }, 0.25);
    }
    const f1 = q(0.4, 0.13);
    flower(s, f1[0], f1[1], size * 0.1, tint(c.flower, 0.25), c.centre, 6, 0.3);
    const f2 = q(0.67, 0.14);
    flower(s, f2[0], f2[1], size * 0.06, tint(c.flower, 0.45), c.centre, 5, 0.1);
    const d = q(0.86, 0.22);
    s.circle(d[0], d[1], size * 0.014, { fill: c.centre });
  }
  const m = pt(0.17, 0.17);
  leaf(s, m[0], m[1], size * 0.33, ang(Math.PI / 4), { fill: c.leaf }, 0.26);
  flower(s, m[0], m[1], size * 0.18, c.flower, c.centre, 7);
}
export function corners(s: Surf, inset: number, size: number, c: { flower: string; leaf: string; centre: string }, which = 'tl tr bl br') {
  const { w, h } = s;
  if (which.includes('tl')) floralCorner(s, inset, inset, size, 1, 1, c);
  if (which.includes('tr')) floralCorner(s, w - inset, inset, size, -1, 1, c);
  if (which.includes('bl')) floralCorner(s, inset, h - inset, size, 1, -1, c);
  if (which.includes('br')) floralCorner(s, w - inset, h - inset, size, -1, -1, c);
}
export function wreath(s: Surf, cx: number, cy: number, r: number, c: { flower: string; leaf: string; centre: string }) {
  const n = Math.max(24, Math.round(r * 0.9));
  s.circle(cx, cy, r, { stroke: c.leaf, lw: r * 0.008 });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const [x, y] = polar(cx, cy, r, a);
    leaf(s, x, y, r * 0.17, a + Math.PI / 2 - 0.65, { fill: i % 2 ? c.leaf : tint(c.leaf, 0.35) }, 0.26);
    leaf(s, x, y, r * 0.14, a + Math.PI / 2 + 0.7, { fill: i % 2 ? tint(c.leaf, 0.35) : c.leaf }, 0.26);
  }
  for (const [deg, k] of [[45, 1], [62, 0.65], [28, 0.65], [225, 1], [242, 0.65], [208, 0.65]]) {
    const [x, y] = polar(cx, cy, r, (deg * Math.PI) / 180);
    flower(s, x, y, r * 0.13 * k, k === 1 ? c.flower : tint(c.flower, 0.3), c.centre, 7, deg);
  }
}
/** Line-art mandala. */
export function mandala(s: Surf, cx: number, cy: number, r: number, c: string, alpha = 1, lw = 0.2) {
  const o: Paint = { stroke: c, lw, alpha };
  for (const [k, n, len] of [[0.18, 8, 0.2], [0.36, 16, 0.22], [0.58, 24, 0.2], [0.78, 32, 0.18]]) {
    s.circle(cx, cy, r * k, o);
    for (let i = 0; i < n; i++) {
      const [x, y] = polar(cx, cy, r * k, (i / n) * Math.PI * 2);
      leaf(s, x, y, r * len, (i / n) * Math.PI * 2, o, 0.36);
    }
  }
  for (let i = 0; i < 32; i++) {
    const [x, y] = polar(cx, cy, r, ((i + 0.5) / 32) * Math.PI * 2);
    s.circle(x, y, r * 0.016, { fill: c, alpha });
  }
}
/** Hanging marigold garlands along the top edge. */
export function toran(s: Surf, y: number, c1: string, c2: string, green: string, n = 6) {
  const step = s.w / n;
  const r = step * 0.085;
  for (let i = 0; i < n; i++) {
    const N = 11;
    for (let j = 0; j <= N; j++) {
      const t = j / N;
      const x = (i + t) * step;
      const yy = y + Math.sin(t * Math.PI) * step * 0.42;
      s.circle(x, yy, r, { fill: j % 2 ? c1 : c2 });
      s.circle(x, yy, r * 0.5, { fill: j % 2 ? tint(c1, 0.3) : tint(c2, 0.3) });
    }
  }
  for (let i = 0; i <= n; i++) {
    const x = i * step;
    for (let j = 0; j < 5; j++) s.circle(x, y + r + j * r * 1.8, r * 1.05, { fill: j % 2 ? c2 : c1 });
    const by = y + r + 5 * r * 1.8;
    for (const a of [0.9, 1.57, 2.24]) leaf(s, x, by - r, r * 4, a, { fill: green }, 0.24);
  }
}
/** Clay lamp. */
export function diya(s: Surf, x: number, y: number, r: number, c: string, flame: string) {
  s.circle(x, y - r * 0.95, r * 0.95, { fill: flame, alpha: 0.16 });
  leaf(s, x, y - r * 0.1, r * 1.35, -Math.PI / 2, { fill: flame }, 0.3);
  leaf(s, x, y - r * 0.15, r * 0.75, -Math.PI / 2, { fill: tint(flame, 0.6) }, 0.28);
  s.path([['M', x - r, y - r * 0.12], ['C', x - r * 0.4, y + r * 0.1, x + r * 0.4, y + r * 0.1, x + r, y - r * 0.12], ['C', x + r * 0.7, y + r * 0.75, x - r * 0.7, y + r * 0.75, x - r, y - r * 0.12], ['Z']], { fill: c });
  s.rect(x - r * 0.35, y + r * 0.5, r * 0.7, r * 0.16, { fill: c });
}
/** Multifoil arch outline as path commands (open at the bottom unless closed). */
export function archPath(x: number, y: number, w: number, h: number): Cmd[] {
  const pts = [[0, 0.52], [0.045, 0.36], [0.14, 0.23], [0.28, 0.13], [0.42, 0.075], [0.5, 0]];
  const L = pts.map(([u, v]) => [x + u * w, y + v * w]);
  const R = pts.map(([u, v]) => [x + w - u * w, y + v * w]);
  const out: Cmd[] = [['M', x, y + h], ['L', L[0][0], L[0][1]]];
  // Each scallop is a quarter arc bulging outwards; the right half mirrors the left.
  for (let i = 0; i < L.length - 1; i++) {
    const [p, q] = [L[i], L[i + 1]];
    out.push(['C', p[0], p[1] - (p[1] - q[1]) * 0.7, q[0] - (q[0] - p[0]) * 0.7, q[1], q[0], q[1]]);
  }
  for (let i = R.length - 1; i > 0; i--) {
    const [p, q] = [R[i], R[i - 1]];
    out.push(['C', p[0] + (q[0] - p[0]) * 0.7, p[1], q[0], q[1] - (q[1] - p[1]) * 0.7, q[0], q[1]]);
  }
  out.push(['L', x + w, y + h], ['Z']);
  return out;
}
/** Double frame with notched corners. */
export function notchFrame(s: Surf, m: number, c: string, o: { n?: number; lw?: number; inner?: boolean } = {}) {
  const n = o.n ?? 6;
  const draw = (i: number, lw: number, k: number) => {
    const [x, y, X, Y] = [i, i, s.w - i, s.h - i];
    s.path(
      [
        ['M', x + k, y], ['L', X - k, y], ['C', X - k, y + k * 0.55, X - k * 0.55, y + k, X, y + k],
        ['L', X, Y - k], ['C', X - k * 0.55, Y - k, X - k, Y - k * 0.55, X - k, Y],
        ['L', x + k, Y], ['C', x + k, Y - k * 0.55, x + k * 0.55, Y - k, x, Y - k],
        ['L', x, y + k], ['C', x + k * 0.55, y + k, x + k, y + k * 0.55, x + k, y], ['Z'],
      ],
      { stroke: c, lw },
    );
  };
  draw(m, o.lw ?? 0.6, n);
  if (o.inner !== false) draw(m + 1.8, (o.lw ?? 0.6) * 0.4, n);
}
/** Interlaced wave border, like a security print. */
export function guilloche(s: Surf, m: number, band: number, c: string) {
  const run = (x0: number, y0: number, len: number, vert: boolean) => {
    const waves = Math.max(4, Math.round(len / (band * 1.5)));
    for (let p = 0; p < 6; p++) {
      const cmds: Cmd[] = [];
      const N = waves * 12;
      for (let i = 0; i <= N; i++) {
        const t = i / N;
        const v = Math.sin(t * waves * Math.PI * 2 + (p * Math.PI) / 3) * band * 0.42;
        cmds.push([i ? 'L' : 'M', vert ? x0 + v : x0 + t * len, vert ? y0 + t * len : y0 + v]);
      }
      s.path(cmds, { stroke: p % 2 ? c : tint(c, 0.35), lw: 0.16 });
    }
  };
  const a = m + band / 2;
  run(m + band, a, s.w - 2 * (m + band), false);
  run(m + band, s.h - a, s.w - 2 * (m + band), false);
  run(a, m + band, s.h - 2 * (m + band), true);
  run(s.w - a, m + band, s.h - 2 * (m + band), true);
  for (const [x, y] of [[a, a], [s.w - a, a], [a, s.h - a], [s.w - a, s.h - a]]) {
    for (let i = 0; i < 12; i++) leaf(s, x, y, band * 0.5, (i / 12) * Math.PI * 2, { stroke: c, lw: 0.16 }, 0.4);
    s.circle(x, y, band * 0.12, { fill: c });
  }
  for (const i of [m, m + band]) s.rect(i, i, s.w - 2 * i, s.h - 2 * i, { stroke: c, lw: 0.35 });
}
/** Award seal with ribbons. */
export function seal(s: Surf, x: number, y: number, r: number, c: string, text = '') {
  for (const d of [-1, 1]) s.poly([[x + d * r * 0.1, y + r * 0.5], [x + d * r * 0.85, y + r * 0.45], [x + d * r * 0.95, y + r * 2.1], [x + d * r * 0.55, y + r * 1.8], [x + d * r * 0.2, y + r * 2.15]], { fill: shade(c, 0.2) });
  const pts: number[][] = [];
  for (let i = 0; i < 48; i++) pts.push(polar(x, y, i % 2 ? r : r * 0.91, (i / 48) * Math.PI * 2));
  s.poly(pts, { fill: c });
  s.circle(x, y, r * 0.76, { stroke: tint(c, 0.7), lw: r * 0.035 });
  if (text) s.text(text, x, y + r * 0.11, { z: (r * 0.34) / PT, b: true, al: 'c', c: on(c), max: r * 1.35 });
  else star(s, x, y, r * 0.5, tint(c, 0.8));
}
export function star(s: Surf, x: number, y: number, r: number, c: string, n = 5, inner = 0.42, rot = -Math.PI / 2, alpha?: number) {
  const pts: number[][] = [];
  for (let i = 0; i < n * 2; i++) pts.push(polar(x, y, i % 2 ? r * inner : r, rot + (i * Math.PI) / n));
  s.poly(pts, { fill: c, alpha });
}
export function balloon(s: Surf, x: number, y: number, r: number, c: string, string = 2.6) {
  const e = y + r * 1.25;
  s.path([['M', x, e], ['C', x - r * 0.5, e + r * string * 0.35, x + r * 0.5, e + r * string * 0.65, x, e + r * string]], { stroke: shade(c, 0.15), lw: Math.max(0.15, r * 0.025) });
  s.path([['M', x, y - r * 1.15], ['C', x + r * 1.3, y - r * 1.15, x + r * 1.05, y + r * 0.6, x, e], ['C', x - r * 1.05, y + r * 0.6, x - r * 1.3, y - r * 1.15, x, y - r * 1.15], ['Z']], { fill: c });
  s.poly([[x - r * 0.12, e + r * 0.14], [x, e - r * 0.03], [x + r * 0.12, e + r * 0.14]], { fill: shade(c, 0.12) });
  s.ell(x - r * 0.4, y - r * 0.5, r * 0.13, r * 0.26, { fill: '#ffffff', alpha: 0.5 });
}
export function confetti(s: Surf, n: number, colors: string[], seed: number, keep?: (x: number, y: number) => boolean) {
  const r = rng(seed);
  const u = Math.min(s.w, s.h) / 100;
  for (let i = 0; i < n; i++) {
    const [x, y, k, a, z] = [r() * s.w, r() * s.h, Math.floor(r() * 4), r() * 6.28, (0.8 + r() * 1.1) * u];
    if (keep && !keep(x, y)) continue;
    const c = colors[i % colors.length];
    if (k === 0) s.circle(x, y, z * 0.6, { fill: c });
    else if (k === 1) s.poly([0, 1, 2, 3].map((j) => polar(x, y, z, a + [0.4, 2.7, 3.55, 5.85][j])), { fill: c });
    else if (k === 2) s.poly([0, 1, 2].map((j) => polar(x, y, z, a + (j * Math.PI * 2) / 3)), { fill: c });
    else s.path([['M', x, y], ['C', x + z, y - z * 1.5, x + z, y + z * 1.5, x + z * 2.4, y]], { stroke: c, lw: z * 0.28 });
  }
}
export function bunting(s: Surf, y: number, colors: string[], n = 9, sag = 0.12) {
  const w = s.w / n;
  const at = (x: number) => y + Math.sin((x / s.w) * Math.PI) * s.w * sag;
  const cmds: Cmd[] = [];
  for (let i = 0; i <= 40; i++) cmds.push([i ? 'L' : 'M', (i / 40) * s.w, at((i / 40) * s.w)]);
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i + 0.08) * w, (i + 0.92) * w];
    s.poly([[a, at(a)], [b, at(b)], [(a + b) / 2, at((a + b) / 2) + w * 1.05]], { fill: colors[i % colors.length] });
  }
  s.path(cmds, { stroke: '#8a8a94', lw: s.w * 0.003 });
}
/** Sun rays from a point. */
export function rays(s: Surf, cx: number, cy: number, r: number, n: number, c: string, alpha?: number, from = 0, to = Math.PI * 2) {
  const step = (to - from) / n;
  for (let i = 0; i < n; i += 2) s.poly([[cx, cy], polar(cx, cy, r, from + i * step), polar(cx, cy, r, from + (i + 1) * step)], { fill: c, alpha });
}
export function ornament(c: string, o: { gap?: number; w?: number } = {}): Blk {
  return {
    gap: o.gap ?? 4,
    h: 4,
    draw: (s, x, y, w, k) => {
      const cx = x + w / 2;
      const cy = y + 2 * k;
      const L = Math.min(w * 0.42, (o.w ?? 24) * k);
      s.line(cx - L, cy, cx - 4.4 * k, cy, c, 0.3 * k);
      s.line(cx + 4.4 * k, cy, cx + L, cy, c, 0.3 * k);
      for (let i = 0; i < 4; i++) leaf(s, cx, cy, 2.4 * k, (i * Math.PI) / 2, { fill: c }, 0.34);
      for (const d of [-1, 1]) s.circle(cx + d * 3.4 * k, cy, 0.45 * k, { fill: c });
    },
  };
}
export const rule = (c: string, w = 20, lw = 0.5, gap = 3): Blk => ({
  gap,
  h: lw,
  draw: (s, x, y, bw, k) => s.rect(x + (bw - Math.min(bw, w * k)) / 2, y, Math.min(bw, w * k), lw * k, { fill: c }),
});
export const lrule = (c: string, w = 20, lw = 0.5, gap = 3): Blk => ({ gap, h: lw, draw: (s, x, y, bw, k) => s.rect(x, y, Math.min(bw, w * k), lw * k, { fill: c }) });

export function qr(s: Surf, m: { size: number; data: ArrayLike<number | boolean> }, x: number, y: number, size: number, dark = '#111111', light = '#ffffff') {
  const quiet = 4;
  const u = size / (m.size + quiet * 2);
  s.rect(x, y, size, size, { fill: light });
  for (let r = 0; r < m.size; r++)
    for (let c = 0; c < m.size; c++) {
      if (!m.data[r * m.size + c]) continue;
      let n = 1;
      while (c + n < m.size && m.data[r * m.size + c + n]) n++;
      s.rect(x + (c + quiet) * u, y + (r + quiet) * u, n * u + 0.01, u * 1.02, { fill: dark });
      c += n;
    }
}

// ---------------------------------------------------------------------------
// Flowing text across pages
// ---------------------------------------------------------------------------
export interface Flow {
  h: number;
  d?: (s: Surf, x: number, y: number) => void;
  /** keep on the same page as the next block */
  keep?: boolean;
  /** pure space: dropped at the top of a page */
  gap?: boolean;
}
export function flowText(t: string, w: number, o: Txt & { x?: number; bullet?: string; keep?: boolean } = {}): Flow[] {
  const x0 = o.x ?? 0;
  const L = lineH(o);
  return wrap(t, w - x0, o).map((l, i, all) => ({
    h: L,
    keep: o.keep || (i === 0 && all.length > 1) || undefined,
    d: (s: Surf, x: number, y: number) => {
      if (o.bullet && i === 0) s.circle(x + x0 - 2.4, y + L * 0.5, 0.45, { fill: o.bullet });
      s.text(l, o.al === 'c' ? x + (w + x0) / 2 : o.al === 'r' ? x + w : x + x0, y + L * 0.76, o);
    },
  }));
}
export const space = (h: number): Flow => ({ h, gap: true });
export function paginate(blocks: Flow[], first: number, next: number, bottom: number): { b: Flow; y: number }[][] {
  const pages: { b: Flow; y: number }[][] = [[]];
  let y = first;
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.gap && y === (pages.length > 1 ? next : first)) continue;
    let need = b.h;
    for (let j = i; blocks[j]?.keep && blocks[j + 1]; j++) need += blocks[j + 1].h;
    if (need > bottom - next) need = b.h;
    if (y + need > bottom && pages[pages.length - 1].length) {
      pages.push([]);
      y = next;
      if (b.gap) continue;
    }
    pages[pages.length - 1].push({ b, y });
    y += b.h;
  }
  return pages;
}
export const drawFlow = (s: Surf, page: { b: Flow; y: number }[] | undefined, x: number) => page?.forEach(({ b, y }) => b.d?.(s, x, y));
