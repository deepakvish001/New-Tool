/**
 * Text the PDF fonts have no letters for (Hindi and other joined scripts, the rupee sign, emoji, Chinese)
 * is drawn by the browser on a canvas and goes into the PDF as a sharp picture. Everything else stays text.
 */
import type { jsPDF } from 'jspdf';
import { graphemes, loadFonts } from '../documents/_docs-draw';

/** Scripts whose letters join or reorder (Hindi, Bengali, Tamil, Arabic...): no PDF font here can draw them. */
export const needsShaping = (s: string) => /[\u0590-\u08ff\u0900-\u0dff\u0e00-\u109f\u1780-\u17ff]/.test(s);
const RTL = /[\u0590-\u08ff]/;

export interface PicFont {
  family?: 'sans' | 'serif' | 'mono';
  bold?: boolean;
  italic?: boolean;
}
export interface Pic {
  /** Shared by all pictures: read it before drawing the next one. */
  canvas: HTMLCanvasElement;
  /** Size, and where the baseline starts inside the picture (from its top-left corner), in points. */
  w: number;
  h: number;
  left: number;
  up: number;
}

// "TL Deva" is only loaded when the device has no Hindi font of its own.
const FAMILY = {
  sans: 'Helvetica, Arial, "Liberation Sans", sans-serif, "TL Deva"',
  serif: '"Times New Roman", Times, "Liberation Serif", serif, "TL Deva"',
  mono: '"Courier New", Courier, "Liberation Mono", monospace, "TL Deva"',
};
let shared: CanvasRenderingContext2D | null = null;
const pen = () => (shared ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true })!);
export const picCss = (f: PicFont, px: number) => `${f.italic ? 'italic ' : ''}${f.bold ? 700 : 400} ${px}px ${FAMILY[f.family ?? 'sans']}`;

/** Loads the bundled Hindi font on devices without one (missing letters are all drawn as the same box). */
export async function hindiFont() {
  const g = pen();
  g.font = '100px sans-serif';
  if (g.measureText('क').width === g.measureText('र').width) await loadFonts();
}

/** Width of the text at size 1. */
export function picWidth(text: string, f: PicFont): number {
  const g = pen();
  g.font = picCss(f, 100);
  return g.measureText(text).width / 100;
}

/** Draw one line of text; k = pixels per point. */
export function picture(text: string, f: PicFont, size: number, color: string, k = 4): Pic {
  const g = pen();
  const setup = (px: number) => {
    g.font = picCss(f, px);
    g.direction = /^\P{L}*[\u0590-\u08ff]/u.test(text) ? 'rtl' : 'ltr'; // the first letter decides
    g.textAlign = 'left';
  };
  setup(100);
  const m = g.measureText(text);
  const e = size / 100;
  const left = Math.max(0, m.actualBoundingBoxLeft) * e + 1;
  const up = Math.max(0, m.actualBoundingBoxAscent) * e + 1;
  const w = left + Math.max(m.width, m.actualBoundingBoxRight) * e + 1;
  const h = up + Math.max(0, m.actualBoundingBoxDescent) * e + 1;
  k = Math.min(k, 4000 / Math.max(w, h));
  g.canvas.width = Math.ceil(w * k);
  g.canvas.height = Math.ceil(h * k);
  g.setTransform(k, 0, 0, k, left * k, up * k);
  setup(size);
  g.fillStyle = color;
  g.fillText(text, 0, 0);
  return { canvas: g.canvas, w: g.canvas.width / k, h: g.canvas.height / k, left, up };
}

/** Split text into parts the font can draw and parts that need a picture. */
function pieces(s: string, missing: (c: string) => boolean): { text: string; pic: boolean }[] {
  if (RTL.test(s)) return [{ text: s, pic: true }];
  const out: { text: string; pic: boolean }[] = [];
  for (const c of s.match(/.(?:\u200d.|[\p{M}\u200c\ufe0f])*/gsu) ?? []) {
    const pic = missing(c);
    const last = out[out.length - 1];
    const before = out[out.length - 2];
    if (last?.pic === pic) last.text += c;
    else if (pic && before && !last.text.trim()) {
      // a space between two picture words belongs to the picture
      before.text += last.text + c;
      out.pop();
    } else out.push({ text: c, pic });
  }
  return out;
}

/**
 * Teach a jsPDF document to draw letters its fonts do not have. After this, text(), getTextWidth() and
 * splitTextToSize() work for every language, also inside autoTable. `all` is the text of the document.
 */
export async function pictureText(doc: jsPDF, all: string) {
  const d = doc as any;
  if (/[\u0900-\u097f]/.test(all)) await hindiFont();
  const { text: drawText, getStringUnitWidth, splitTextToSize } = d;
  const sf = d.internal.scaleFactor;
  const missing = (c: string) => {
    if (needsShaping(c)) return true;
    const md = d.internal.getFont().metadata;
    if (typeof md.characterToGlyph !== 'function') return /[^\u0000-ÿ–—‘’“”•…€]/.test(c);
    return /[\ud800-\udfff]/.test(c) || [...c].some((x) => /[^\u0000-\u001f\u200b-\u200f\ufe0f]/.test(x) && !md.characterToGlyph(x.charCodeAt(0)));
  };
  const split = (s: string) => pieces(s, missing);
  const needsPic = (s: string) => split(s).some((p) => p.pic);
  const font = (): PicFont => {
    const { fontName, fontStyle } = d.internal.getFont();
    return { family: /times/i.test(fontName) ? 'serif' : /courier/i.test(fontName) ? 'mono' : 'sans', bold: /bold/.test(fontStyle), italic: /italic|oblique/.test(fontStyle) };
  };
  const width = (s: string): number => split(s).reduce((a, p) => a + (p.pic ? picWidth(p.text, font()) : getStringUnitWidth.call(d, p.text)), 0);
  const made = new Map<string, Omit<Pic, 'canvas'>>();

  d.getStringUnitWidth = (s: string, o?: any) => (needsPic(String(s)) ? width(String(s)) : getStringUnitWidth.call(d, s, o));

  d.splitTextToSize = (s: string | string[], max: number, o?: any) => {
    const paras = (Array.isArray(s) ? s : [s]).flatMap((x) => String(x).split(/\r?\n/));
    const limit = (max * sf) / (o?.fontSize || d.getFontSize());
    return paras.flatMap((para) => {
      if (!needsPic(para)) return splitTextToSize.call(d, para, max, o);
      const lines: string[] = [];
      let line = '';
      for (const word of para.split(' ')) {
        const next = line ? `${line} ${word}` : word;
        if (width(next) <= limit) {
          line = next;
          continue;
        }
        if (line) lines.push(line);
        line = '';
        for (const c of width(word) <= limit ? [word] : graphemes(word)) {
          if (line && width(line + c) > limit) {
            lines.push(line);
            line = '';
          }
          line += c;
        }
      }
      return [...lines, line];
    });
  };

  d.text = (s: string | string[], x: number, y: number, ...rest: any[]) => {
    const lines = Array.isArray(s) ? s : String(s).split('\n');
    if (!lines.some(needsPic)) return drawText.call(d, s, x, y, ...rest);
    const size = d.getFontSize();
    const color = d.getTextColor();
    const f = font();
    lines.forEach((line, i) => {
      let at = x;
      const base = y + (i * size * d.getLineHeightFactor()) / sf;
      for (const p of split(line)) {
        if (!p.pic) drawText.call(d, p.text, at, base);
        else if (p.text.trim()) {
          const key = `${picCss(f, size)}|${color}|${p.text}`;
          let m = made.get(key);
          let png: string | Uint8Array = new Uint8Array(8); // not read again: jsPDF finds a repeated picture by its key
          if (!m) {
            // Very many pictures (a long Hindi price list) are drawn a little coarser to save memory.
            const drawn = picture(p.text, f, size, color, made.size < 1500 ? 4 : 2.5);
            png = drawn.canvas.toDataURL('image/png');
            made.set(key, (m = { w: drawn.w, h: drawn.h, left: drawn.left, up: drawn.up }));
          }
          d.addImage(png, 'PNG', at - m.left / sf, base - m.up / sf, m.w / sf, m.h / sf, key, 'FAST');
        }
        at += ((p.pic ? picWidth(p.text, f) : getStringUnitWidth.call(d, p.text)) * size) / sf;
      }
    });
    return d;
  };
}
