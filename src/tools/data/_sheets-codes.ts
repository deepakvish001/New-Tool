/** QR codes and barcodes as bars and squares, drawn on a PDF, a canvas or into an SVG. */
import type { jsPDF } from 'jspdf';
import { createCanvas } from '../../lib/ui';
import { gs1Check } from '../utilities/barcode';

export type Kind = 'QR' | 'CODE128' | 'EAN13' | 'EAN8' | 'UPC' | 'CODE39' | 'ITF14';
export const KINDS: { value: Kind; label: string }[] = [
  { value: 'QR', label: 'QR code' },
  { value: 'CODE128', label: 'Code 128 (letters and digits)' },
  { value: 'EAN13', label: 'EAN-13 (shop products)' },
  { value: 'EAN8', label: 'EAN-8 (small products)' },
  { value: 'UPC', label: 'UPC-A (USA)' },
  { value: 'CODE39', label: 'Code 39' },
  { value: 'ITF14', label: 'ITF-14 (cartons)' },
];
export interface Code {
  value: string;
  /** Black parts of each row: start and length in modules. Barcodes have one row. */
  runs: [number, number][][];
  size: number;
  qr: boolean;
}
const LEN: Partial<Record<Kind, number>> = { EAN13: 13, EAN8: 8, UPC: 12, ITF14: 14 };
export interface Checked {
  value: string;
  /** What is wrong; `right` is the value with the correct check digit. */
  why: string;
  right?: string;
  /** A check digit was added; "whole" when the number would also have been complete as a shorter kind. */
  added?: 'yes' | 'whole';
}
export function checkValue(kind: Kind, raw: string): Checked {
  const v = raw.trim();
  if (!v) return { value: '', why: 'Empty' };
  const len = LEN[kind];
  if (len) {
    const d = v.replace(/[\s-]/g, '');
    if (/^\d(\.\d+)?E\+\d+$/i.test(d)) return { value: v, why: 'Cut short by Excel, digits are missing' };
    if (!/^\d+$/.test(d)) return { value: v, why: 'Only digits are allowed' };
    if (d.length === len - 1) return { value: d + gs1Check(d), why: '', added: gs1Check(d.slice(0, -1)) === Number(d[d.length - 1]) ? 'whole' : 'yes' };
    if (d.length !== len) return { value: v, why: `Has ${d.length} digits, needs ${len - 1} or ${len}` };
    const c = gs1Check(d.slice(0, -1));
    return c === Number(d[len - 1]) ? { value: d, why: '' } : { value: d, why: `Wrong check digit ${d[len - 1]}, it should be ${c}`, right: d.slice(0, -1) + c };
  }
  if (kind === 'CODE39') {
    const u = v.toUpperCase();
    return /^[0-9A-Z\-. $/+%]+$/.test(u) ? { value: u, why: '' } : { value: v, why: 'Code 39 takes only A to Z, digits and - . $ / + %' };
  }
  if (kind === 'CODE128') return /^[\x20-\x7e]+$/.test(v) ? { value: v, why: v.length > 80 ? 'Too long for a barcode, use a QR code' : '' } : { value: v, why: 'A barcode takes only English letters, digits and signs' };
  return { value: v, why: new TextEncoder().encode(v).length > 1200 ? 'Too long, a label holds about 1,200 letters' : '' };
}

let qrLib: any;
let barLib: any;
export async function loadCodes(kind: Kind) {
  if (kind === 'QR') qrLib ??= (await import('qrcode')).default;
  else barLib ??= await import('jsbarcode').then((m: any) => m.default ?? m);
}
/** Call loadCodes(kind) first. */
export function encode(kind: Kind, value: string, level: string): Code {
  if (kind === 'QR') {
    const m = qrLib.create(value, { errorCorrectionLevel: level }).modules;
    const runs: [number, number][][] = [];
    for (let r = 0; r < m.size; r++) {
      const row: [number, number][] = [];
      for (let c = 0; c < m.size; ) {
        if (!m.data[r * m.size + c]) {
          c++;
          continue;
        }
        const from = c;
        while (c < m.size && m.data[r * m.size + c]) c++;
        row.push([from, c - from]);
      }
      runs.push(row);
    }
    return { value, runs, size: m.size, qr: true };
  }
  const o: any = {};
  let ok = true;
  barLib(o, value, { format: kind, flat: true, valid: (v: boolean) => (ok = v) });
  const bits: string = ok ? (o.encodings ?? []).map((e: any) => e.data).join('') : '';
  if (!bits) throw new Error('This value is not valid for the chosen code.');
  return { value, runs: [[...bits.matchAll(/1+/g)].map((m) => [m.index, m[0].length])], size: bits.length, qr: false };
}

// ---------------------------------------------------------------------------
// Drawing: everything in mm
// ---------------------------------------------------------------------------
export interface Pen {
  /** Black boxes, filled in one go so that no thin lines show between them. */
  boxes(list: [number, number, number, number][]): void;
  /** Text with its middle at x and its baseline at y; pt = size. Returns nothing. */
  text(s: string, x: number, y: number, pt: number, bold: boolean, left: boolean): void;
  width(s: string, pt: number, bold: boolean): number;
  frame(x: number, y: number, w: number, h: number): void;
}
export interface LabelLook {
  /** Lines of text and their size in points. */
  pt: number;
  bold: boolean;
  /** Text to the right of a QR code instead of below. */
  side: boolean;
  /** The value itself in letters under a barcode. */
  digits: boolean;
}
const MM = 0.3528;
/** Draws one label and gives the width of its smallest bar or square in mm. */
export function drawLabel(pen: Pen, code: Code, lines: string[], look: LabelLook, x: number, y: number, w: number, h: number): number {
  const pad = Math.min(1.5, w * 0.05, h * 0.08);
  const all = [...(look.digits && !code.qr ? [code.value] : []), ...lines.filter((l) => l.trim())];
  const lh = look.pt * MM * 1.22;
  const line = (s: string, cx: number, base: number, max: number, bold: boolean, left: boolean) => {
    // A long line gets smaller letters first, then it is cut.
    let pt = look.pt;
    const fit = pen.width(s, pt, bold);
    if (fit > max) pt = Math.max(look.pt * 0.6, (pt * max) / fit);
    let t = s;
    if (pen.width(t, pt, bold) > max + 0.05) {
      const g = [...new Intl.Segmenter('hi', { granularity: 'grapheme' }).segment(s)].map((q) => q.segment);
      while (g.length && pen.width(g.join('') + '...', pt, bold) > max) g.pop();
      t = g.join('').trimEnd() + '...';
    }
    pen.text(t, cx, base, pt, bold, left);
  };
  if (code.qr && look.side && all.length) {
    const s = Math.min(h - 2 * pad, (w - 2 * pad) * 0.6);
    const m = s / (code.size + 4);
    draw(x + pad + 2 * m, y + (h - s) / 2 + 2 * m, m, m * 1);
    const left = x + pad + s + 0.8;
    const room = x + w - pad - left;
    let top = y + (h - all.length * lh) / 2;
    all.forEach((t, i) => line(t, left, (top += lh) - lh * 0.24, room, look.bold && i === 0, true));
    return m;
  }
  const th = Math.min(all.length * lh, h * 0.6);
  const room = h - 2 * pad - th;
  let m: number;
  let bottom: number;
  if (code.qr) {
    const s = Math.max(1, Math.min(w - 2 * pad, room));
    m = s / (code.size + 4);
    const top = y + pad + (room - s) / 2;
    draw(x + (w - s) / 2 + 2 * m, top + 2 * m, m, m);
    bottom = top + s - m * 0.5;
  } else {
    m = Math.min(0.5, (w - 2 * pad) / (code.size + 14));
    const bh = Math.max(2, Math.min(room - 0.6, code.size * m * 0.75, 26));
    const top = y + pad + (room - bh - 0.6) / 2;
    draw(x + (w - code.size * m) / 2, top, m, bh);
    bottom = top + bh + 0.6;
  }
  all.forEach((t, i) => line(t, x + w / 2, bottom + lh * (i + 0.78), w - 2 * pad, look.bold && i === (look.digits && !code.qr ? 1 : 0), false));
  return m;

  function draw(ox: number, oy: number, mod: number, rowH: number) {
    pen.boxes(code.runs.flatMap((row, r) => row.map(([c, n]) => [ox + c * mod, oy + r * rowH, n * mod, rowH] as [number, number, number, number])));
  }
}

/** pictureText() must have been called on the document when a text has other letters than English. */
export function pdfPen(doc: jsPDF): Pen {
  const d = doc as any;
  const set = (pt: number, bold: boolean) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(pt);
  };
  return {
    boxes(list) {
      doc.setFillColor(0, 0, 0);
      for (const [x, y, w, h] of list) d.rect(x, y, w, h, null);
      d.fill();
    },
    width(s, pt, bold) {
      set(pt, bold);
      return doc.getTextWidth(s);
    },
    text(s, x, y, pt, bold, left) {
      set(pt, bold);
      doc.setTextColor(0, 0, 0);
      doc.text(s, left ? x : x - doc.getTextWidth(s) / 2, y);
    },
    frame(x, y, w, h) {
      doc.setDrawColor(190);
      doc.setLineWidth(0.1);
      doc.rect(x, y, w, h);
    },
  };
}
const FONT = 'Arial, "Liberation Sans", "Noto Sans Devanagari", sans-serif, "TL Deva"';
/** k = pixels for one mm. */
export function canvasPen(g: CanvasRenderingContext2D, k: number): Pen {
  const set = (pt: number, bold: boolean) => (g.font = `${bold ? 700 : 400} ${pt * MM * k}px ${FONT}`);
  return {
    boxes(list) {
      g.fillStyle = '#000';
      g.beginPath();
      for (const [x, y, w, h] of list) g.rect(x * k, y * k, w * k, h * k);
      g.fill();
    },
    width(s, pt, bold) {
      set(pt, bold);
      return g.measureText(s).width / k;
    },
    text(s, x, y, pt, bold, left) {
      set(pt, bold);
      g.fillStyle = '#000';
      g.textAlign = left ? 'left' : 'center';
      g.fillText(s, x * k, y * k);
    },
    frame(x, y, w, h) {
      g.strokeStyle = '#c4ccd0';
      g.lineWidth = 1;
      g.strokeRect(Math.round(x * k) + 0.5, Math.round(y * k) + 0.5, w * k, h * k);
    },
  };
}

// ---------------------------------------------------------------------------
// One picture for each code: in whole pixels, so that every scanner can read it
// ---------------------------------------------------------------------------
interface Pic {
  w: number;
  h: number;
  boxes: [number, number, number, number][];
  lines: { t: string; y: number; bold: boolean; size: number }[];
}
let probe: CanvasRenderingContext2D | null = null;
function layout(code: Code, lines: string[], digits: boolean, width: number): Pic {
  const quiet = code.qr ? 4 : 10;
  const m = Math.max(code.qr ? 2 : 1, Math.round(width / (code.size + 2 * quiet)));
  const w = m * (code.size + 2 * quiet);
  const top = quiet * m * (code.qr ? 1 : 0.5);
  const bh = code.qr ? m : Math.round(Math.min(code.size * m * 0.45, w * 0.5));
  const boxes = code.runs.flatMap((row, r) => row.map(([c, n]) => [(quiet + c) * m, Math.round(top + r * m), n * m, bh] as [number, number, number, number]));
  let y = top + (code.qr ? code.size * m : bh);
  const size = Math.round(w * (code.qr ? 0.065 : 0.055)) + 4;
  const texts = [...(digits && !code.qr ? [code.value] : []), ...lines.filter((l) => l.trim())];
  const g = (probe ??= createCanvas(8, 8).getContext('2d')!);
  const out = texts.map((t, i) => {
    const bold = i === (digits && !code.qr ? 1 : 0);
    g.font = `${bold ? 700 : 400} ${size}px ${FONT}`;
    const over = g.measureText(t).width / (w - 2 * m);
    y += size * (i ? 1.3 : code.qr ? 1.1 : 1.25);
    return { t, y: Math.round(y), bold, size: over > 1 ? Math.floor(size / over) : size };
  });
  return { w, h: Math.round(texts.length ? y + size * 0.7 : y + top), boxes, lines: out };
}
export function codeCanvas(code: Code, lines: string[], digits: boolean, width: number): HTMLCanvasElement {
  const p = layout(code, lines, digits, width);
  const c = createCanvas(p.w, p.h);
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, p.w, p.h);
  g.fillStyle = '#000';
  for (const b of p.boxes) g.fillRect(...b);
  g.textAlign = 'center';
  for (const l of p.lines) {
    g.font = `${l.bold ? 700 : 400} ${l.size}px ${FONT}`;
    g.fillText(l.t, p.w / 2, l.y);
  }
  return c;
}
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export function codeSvg(code: Code, lines: string[], digits: boolean, width: number): string {
  const p = layout(code, lines, digits, width);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${p.w}" height="${p.h}" viewBox="0 0 ${p.w} ${p.h}"><rect width="100%" height="100%" fill="#fff"/><path shape-rendering="crispEdges" d="${p.boxes.map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h-${w}z`).join('')}"/><g text-anchor="middle" font-family="Arial, 'Noto Sans Devanagari', sans-serif">${p.lines.map((l) => `<text x="${p.w / 2}" y="${l.y}" font-size="${l.size}"${l.bold ? ' font-weight="700"' : ''}>${esc(l.t)}</text>`).join('')}</g></svg>`;
}
