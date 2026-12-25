/**
 * Page editor used by PDF Editor, Sign PDF, PDF Annotator, Redact PDF and PDF Studio.
 * Objects are stored in "display points" (top-left origin of the page as shown, y down)
 * and exported as vector PDF content with pdf-lib.
 */
import type { ToolContext } from '../types';
import { h, button, icon, setChildren, dropzone, toast, select, colorInput, range, busy, pickFiles, loadImage, formatBytes, debounce, type Child } from '../../lib/ui';
import { PdfSource, PDFDocument, PL, saveLib } from './_doc';
import { assemble, drawUpright, uprightMatrix, winAnsiSafe, needsShaping } from './_build';
import { thumbImage, newKey, type PageRef } from './_thumbs';
import { signatureDialog, type SigImage } from './_sigpad';
import { PDF_ACCEPT, resultPanel, showError, plural, outName, injectCss, PAPER } from './_ui';

export type ToolId =
  | 'select'
  | 'text'
  | 'image'
  | 'signature'
  | 'initials'
  | 'date'
  | 'check'
  | 'cross'
  | 'rect'
  | 'ellipse'
  | 'line'
  | 'arrow'
  | 'ink'
  | 'highlight'
  | 'underline'
  | 'strike'
  | 'whiteout'
  | 'redact'
  | 'note';

type ObjType = 'text' | 'image' | 'rect' | 'ellipse' | 'line' | 'arrow' | 'ink' | 'highlight' | 'underline' | 'strike' | 'whiteout' | 'redact' | 'note' | 'mark';
type Family = 'Helvetica' | 'Times' | 'Courier';

export interface Obj {
  id: string;
  type: ObjType;
  x: number;
  y: number;
  w: number;
  h: number;
  text?: string;
  family?: Family;
  bold?: boolean;
  italic?: boolean;
  size?: number;
  color?: string;
  fill?: string | null;
  sw?: number;
  opacity?: number;
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  pts?: number[];
  img?: string;
  mark?: 'check' | 'cross';
}

export interface EdPage {
  key: string;
  index: number | null;
  rotation: number;
  blank?: { width: number; height: number };
  /** displayed size in points */
  w: number;
  h: number;
  objs: Obj[];
}

export interface EditorConfig {
  tools: ToolId[];
  defaultTool?: ToolId;
  /** Show the page sidebar with add/delete/rotate/move. */
  pageOps?: boolean;
  exportLabel: string;
  suffix: string;
  intro?: Child;
  dropLabel?: string;
  /** Custom export (e.g. redaction). Default: vector export. */
  exportDoc?: (ed: EditorApi) => Promise<PDFDocument>;
  /** Extra panel under the toolbar (e.g. redact search, studio watermark). */
  extraPanel?: (ed: EditorApi) => Child;
  /** Hook to post-process the exported document (studio watermark / numbers). */
  postProcess?: (doc: PDFDocument, ed: EditorApi) => Promise<void>;
  /** Highlight-type tools snap to text lines. */
  snapText?: boolean;
}

export interface EditorApi {
  src: PdfSource;
  pages: EdPage[];
  images: Map<string, SigImage>;
  addObj(pageIdx: number, o: Omit<Obj, 'id'>): Obj;
  commit(): void;
  refresh(): void;
  exportVector(): Promise<PDFDocument>;
}

const CSS = `
.pdfx-ed{display:grid;grid-template-columns:150px minmax(0,1fr);gap:12px;align-items:start}
.pdfx-ed.nosb{grid-template-columns:minmax(0,1fr)}
@media (max-width:860px){.pdfx-ed{grid-template-columns:minmax(0,1fr)}.pdfx-ed-side{display:none}}
.pdfx-ed-side{position:sticky;top:calc(var(--header-h) + 12px);max-height:calc(100vh - var(--header-h) - 40px);overflow:auto;display:flex;flex-direction:column;gap:10px;padding:4px}
.pdfx-ed-st{border:1px solid var(--border);border-radius:10px;background:var(--surface);padding:5px;cursor:pointer;position:relative}
.pdfx-ed-st.cur{border-color:var(--accent);box-shadow:var(--ring)}
.pdfx-ed-st .pdfx-ti{aspect-ratio:1;border-radius:6px;background:var(--surface-2);display:grid;place-items:center;overflow:hidden}
.pdfx-ed-st .pdfx-ti img{width:100%;height:100%;object-fit:contain;transition:transform .2s}
.pdfx-ed-st .pdfx-ti .pdfx-blank{background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.2)}
.pdfx-ed-st .pdfx-stbar{display:flex;justify-content:space-between;align-items:center;font-size:.72rem;color:var(--text-2);padding-top:4px}
.pdfx-ed-st .pdfx-stacts{display:flex;gap:2px}
.pdfx-ed-st .pdfx-stacts button{width:22px;height:22px;border:0;border-radius:6px;background:transparent;color:var(--text-2);display:grid;place-items:center;cursor:pointer;padding:0;font-size:12px}
.pdfx-ed-st .pdfx-stacts button:hover{background:var(--surface-3);color:var(--text)}
.pdfx-ed-bar{position:sticky;top:calc(var(--header-h) + 6px);z-index:20;display:flex;flex-direction:column;gap:8px;background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:8px;box-shadow:var(--shadow)}
.pdfx-ed-tools{display:flex;flex-wrap:wrap;gap:4px;align-items:center}
.pdfx-ed-tools .pdfx-tool{height:36px;min-width:36px;padding:0 9px;border:1px solid transparent;border-radius:9px;background:transparent;color:var(--text-2);display:inline-flex;align-items:center;gap:6px;cursor:pointer;font:inherit;font-size:.82rem;font-weight:600}
.pdfx-ed-tools .pdfx-tool:hover{background:var(--surface-2);color:var(--text)}
.pdfx-ed-tools .pdfx-tool[aria-pressed=true]{background:var(--accent-soft);color:var(--accent);border-color:var(--accent-soft-2)}
.pdfx-ed-tools .pdfx-sep{width:1px;height:24px;background:var(--border);margin:0 4px}
.pdfx-ed-props{display:flex;flex-wrap:wrap;gap:10px;align-items:center;font-size:.8rem;color:var(--text-2)}
.pdfx-ed-props .tk-select{height:32px;width:auto;font-size:.82rem}
.pdfx-ed-props .tk-color .tk-input{height:32px}
.pdfx-ed-props .tk-color .tk-input[type=text]{width:86px}
.pdfx-ed-props .tk-range{width:90px;height:32px}
.pdfx-ed-props label{display:inline-flex;align-items:center;gap:6px}
.pdfx-ed-main{display:flex;flex-direction:column;align-items:center;gap:18px;padding:16px 8px;background:var(--surface-2);border:1px solid var(--border);border-radius:14px;overflow:auto;max-height:calc(100vh - var(--header-h) - 150px);min-height:420px}
.pdfx-ed-page{position:relative;background:#fff;box-shadow:0 2px 14px rgba(0,0,0,.18);flex:0 0 auto}
.pdfx-ed-page canvas{position:absolute;inset:0;width:100%;height:100%}
.pdfx-ed-page .pdfx-ed-num{position:absolute;top:-1px;left:-46px;font-size:.72rem;color:var(--text-3)}
.pdfx-ed-layer{position:absolute;inset:0;touch-action:none}
.pdfx-ed-layer.creating{cursor:crosshair}
.pdfx-ed-layer.texting{cursor:text}
.pdfx-obj{position:absolute;box-sizing:border-box}
.pdfx-obj.sel{outline:1.5px solid var(--accent);outline-offset:2px}
.pdfx-obj.t{white-space:pre;line-height:1.2;cursor:move;min-width:4px}
.pdfx-obj.t[contenteditable=plaintext-only],.pdfx-obj.t[contenteditable=true]{cursor:text;outline:1.5px dashed var(--accent)}
.pdfx-obj img,.pdfx-obj svg{width:100%;height:100%;display:block;pointer-events:none}
.pdfx-obj.note{background:#fde047;border:1px solid #ca8a04;border-radius:4px;display:grid;place-items:center;color:#713f12;font-size:14px}
.pdfx-h{position:absolute;width:12px;height:12px;background:#fff;border:2px solid var(--accent);border-radius:3px;z-index:5;touch-action:none}
.pdfx-h.nw{left:-8px;top:-8px;cursor:nwse-resize}.pdfx-h.ne{right:-8px;top:-8px;cursor:nesw-resize}.pdfx-h.sw{left:-8px;bottom:-8px;cursor:nesw-resize}.pdfx-h.se{right:-8px;bottom:-8px;cursor:nwse-resize}
.pdfx-h.p1,.pdfx-h.p2{border-radius:50%;cursor:move}
.pdfx-ed-pop{position:absolute;z-index:30;background:var(--surface);border:1px solid var(--border);border-radius:10px;box-shadow:var(--shadow-lg);padding:8px;display:flex;flex-direction:column;gap:6px;width:240px}
.pdfx-ed-pop textarea{min-height:90px}
.pdfx-ed-draft{position:absolute;border:1.5px dashed var(--accent);background:color-mix(in srgb,var(--accent) 10%,transparent);pointer-events:none}
`;

const FAMILY_CSS: Record<Family, string> = {
  Helvetica: "Helvetica, Arial, 'Liberation Sans', 'Nimbus Sans', sans-serif",
  Times: "'Times New Roman', Times, 'Liberation Serif', 'Nimbus Roman', serif",
  Courier: "'Courier New', Courier, 'Liberation Mono', 'Nimbus Mono PS', monospace",
};
/** Baseline offset from the top of a CSS line box (line-height 1.2), as a fraction of font size. */
const BASELINE: Record<Family, number> = { Helvetica: 0.9465, Times: 0.9375, Courier: 0.8665 };

const TOOL_INFO: Record<ToolId, { label: string; icon: string; title: string }> = {
  select: { label: '', icon: 'move', title: 'Select and move (V)' },
  text: { label: 'Text', icon: 'type', title: 'Add text (T)' },
  image: { label: 'Image', icon: 'image', title: 'Add an image' },
  signature: { label: 'Sign', icon: 'signature', title: 'Add your signature' },
  initials: { label: 'Initials', icon: 'pen-line', title: 'Add your initials' },
  date: { label: 'Date', icon: 'calendar', title: "Add today's date" },
  check: { label: '', icon: 'check', title: 'Tick mark' },
  cross: { label: '', icon: 'x', title: 'Cross mark' },
  rect: { label: '', icon: 'square', title: 'Rectangle (R)' },
  ellipse: { label: '', icon: 'circle', title: 'Ellipse (E)' },
  line: { label: '', icon: 'minus', title: 'Line (L)' },
  arrow: { label: '', icon: 'arrow-right', title: 'Arrow (A)' },
  ink: { label: 'Draw', icon: 'pen', title: 'Freehand drawing (D)' },
  highlight: { label: 'Highlight', icon: 'highlighter', title: 'Highlight (H)' },
  underline: { label: '', icon: 'underline', title: 'Underline' },
  strike: { label: '', icon: 'text-cursor-input', title: 'Strike out' },
  whiteout: { label: 'Whiteout', icon: 'eraser', title: 'Cover content with white (W)' },
  redact: { label: 'Redact', icon: 'square', title: 'Black redaction box' },
  note: { label: 'Note', icon: 'clipboard', title: 'Sticky note comment (N)' },
};
const STICKY: ToolId[] = ['ink', 'highlight', 'underline', 'strike', 'redact', 'whiteout'];
const KEYS: Record<string, ToolId> = { v: 'select', t: 'text', r: 'rect', e: 'ellipse', l: 'line', a: 'arrow', d: 'ink', h: 'highlight', w: 'whiteout', n: 'note' };

let objSeq = 0;
const oid = () => `o${++objSeq}`;

export function hexRgb(hex: string) {
  const n = parseInt((hex || '#000000').replace('#', ''), 16) || 0;
  return PL.rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

function fontKey(o: Obj): string {
  const f = o.family ?? 'Helvetica';
  const b = !!o.bold;
  const i = !!o.italic;
  if (f === 'Times') return b && i ? PL.StandardFonts.TimesRomanBoldItalic : b ? PL.StandardFonts.TimesRomanBold : i ? PL.StandardFonts.TimesRomanItalic : PL.StandardFonts.TimesRoman;
  if (f === 'Courier') return b && i ? PL.StandardFonts.CourierBoldOblique : b ? PL.StandardFonts.CourierBold : i ? PL.StandardFonts.CourierOblique : PL.StandardFonts.Courier;
  return b && i ? PL.StandardFonts.HelveticaBoldOblique : b ? PL.StandardFonts.HelveticaBold : i ? PL.StandardFonts.HelveticaOblique : PL.StandardFonts.Helvetica;
}

function markPath(kind: 'check' | 'cross', x: number, y: number, w: number, hh: number): string {
  if (kind === 'check') return `M ${x + w * 0.12} ${y + hh * 0.55} L ${x + w * 0.4} ${y + hh * 0.82} L ${x + w * 0.9} ${y + hh * 0.18}`;
  return `M ${x + w * 0.15} ${y + hh * 0.15} L ${x + w * 0.85} ${y + hh * 0.85} M ${x + w * 0.85} ${y + hh * 0.15} L ${x + w * 0.15} ${y + hh * 0.85}`;
}

function arrowHead(x1: number, y1: number, x2: number, y2: number, sw: number) {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const len = Math.max(8, sw * 4);
  const a1 = ang + Math.PI - 0.45;
  const a2 = ang + Math.PI + 0.45;
  return [x2, y2, x2 + len * Math.cos(a1), y2 + len * Math.sin(a1), x2 + len * Math.cos(a2), y2 + len * Math.sin(a2)];
}

// ---------------------------------------------------------------------------
// Vector export
// ---------------------------------------------------------------------------
/** Text in Hindi and other joined scripts goes into the PDF as a sharp picture drawn by the browser. */
async function textPicture(doc: PDFDocument, o: Obj) {
  const size = o.size ?? 14;
  const k = 4;
  const lines = (o.text ?? '').split('\n');
  const key = o.family ?? 'Helvetica';
  const css = `${o.italic ? 'italic ' : ''}${o.bold ? '700 ' : ''}${size}px ${/Times/.test(key) ? 'serif' : /Courier/.test(key) ? 'monospace' : 'sans-serif'}`;
  const c = document.createElement('canvas');
  const g = c.getContext('2d')!;
  g.font = css;
  const w = Math.max(1, ...lines.map((l) => g.measureText(l).width)) + 4;
  const h = lines.length * size * 1.2 + size * 0.5;
  c.width = Math.ceil(w * k);
  c.height = Math.ceil(h * k);
  g.scale(k, k);
  g.font = css;
  g.fillStyle = o.color ?? '#000000';
  lines.forEach((l, i) => g.fillText(l, 0, size * (1 + 1.2 * i)));
  const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), 'image/png'));
  return { im: await doc.embedPng(await blob.arrayBuffer()), w, h };
}

export async function drawObjects(doc: PDFDocument, pdfPage: PL.PDFPage, ep: EdPage, images: Map<string, SigImage>, cache: { fonts: Map<string, PL.PDFFont>; imgs: Map<string, PL.PDFImage> }) {
  const font = async (o: Obj) => {
    const k = fontKey(o);
    let f = cache.fonts.get(k);
    if (!f) cache.fonts.set(k, (f = await doc.embedFont(k)));
    return f;
  };
  const img = async (id: string) => {
    let im = cache.imgs.get(id);
    if (!im) {
      const s = images.get(id);
      if (!s) return null;
      im = s.bytes[0] === 0x89 ? await doc.embedPng(s.bytes) : await doc.embedJpg(s.bytes);
      cache.imgs.set(id, im);
    }
    return im;
  };
  // Pre-embed resources (async) before entering the synchronous drawing block.
  const fonts = new Map<Obj, PL.PDFFont>();
  const imgs = new Map<Obj, PL.PDFImage>();
  const shaped = new Map<Obj, { im: PL.PDFImage; w: number; h: number }>();
  for (const o of ep.objs) {
    if (o.type === 'text' && needsShaping(o.text ?? '')) shaped.set(o, await textPicture(doc, o));
    else if (o.type === 'text') fonts.set(o, await font(o));
    if (o.type === 'image' && o.img) {
      const im = await img(o.img);
      if (im) imgs.set(o, im);
    }
  }
  const notes: Obj[] = [];
  drawUpright(pdfPage, ({ width: W, height: H }) => {
    const sx = W / ep.w;
    const sy = H / ep.h;
    const X = (x: number) => x * sx;
    const Y = (y: number) => H - y * sy;
    for (const o of ep.objs) {
      const op = o.opacity ?? 1;
      switch (o.type) {
        case 'text': {
          const pic = shaped.get(o);
          if (pic) {
            pdfPage.drawImage(pic.im, { x: X(o.x), y: Y(o.y + pic.h), width: pic.w * sx, height: pic.h * sy, opacity: op });
            break;
          }
          const f = fonts.get(o)!;
          const size = (o.size ?? 14) * sy;
          const lines = (o.text ?? '').split('\n');
          lines.forEach((line, k) => {
            const t = winAnsiSafe(line);
            if (!t.trim()) return;
            pdfPage.drawText(t, { x: X(o.x), y: Y(o.y) - size * (BASELINE[o.family ?? 'Helvetica'] + 1.2 * k), size, font: f, color: hexRgb(o.color ?? '#000000'), opacity: op });
          });
          break;
        }
        case 'image': {
          const im = imgs.get(o);
          if (im) pdfPage.drawImage(im, { x: X(o.x), y: Y(o.y + o.h), width: o.w * sx, height: o.h * sy, opacity: op });
          break;
        }
        case 'rect':
        case 'whiteout':
        case 'redact':
        case 'highlight': {
          const fill = o.type === 'whiteout' ? '#ffffff' : o.type === 'redact' ? '#000000' : o.type === 'highlight' ? (o.color ?? '#facc15') : o.fill;
          const border = o.type === 'rect' ? o.color : undefined;
          pdfPage.drawRectangle({
            x: X(o.x),
            y: Y(o.y + o.h),
            width: o.w * sx,
            height: o.h * sy,
            color: fill ? hexRgb(fill) : undefined,
            opacity: o.type === 'highlight' ? 0.4 : fill ? op : undefined,
            borderColor: border ? hexRgb(border) : undefined,
            borderWidth: border ? (o.sw ?? 2) : 0,
            borderOpacity: op,
            blendMode: o.type === 'highlight' ? PL.BlendMode.Multiply : undefined,
          });
          break;
        }
        case 'ellipse':
          pdfPage.drawEllipse({
            x: X(o.x + o.w / 2),
            y: Y(o.y + o.h / 2),
            xScale: (o.w / 2) * sx,
            yScale: (o.h / 2) * sy,
            color: o.fill ? hexRgb(o.fill) : undefined,
            opacity: o.fill ? op : undefined,
            borderColor: o.color ? hexRgb(o.color) : undefined,
            borderWidth: o.sw ?? 2,
            borderOpacity: op,
          });
          break;
        case 'underline':
        case 'strike': {
          const yy = o.type === 'underline' ? o.y + o.h - (o.sw ?? 1.5) / 2 : o.y + o.h * 0.55;
          pdfPage.drawLine({ start: { x: X(o.x), y: Y(yy) }, end: { x: X(o.x + o.w), y: Y(yy) }, thickness: o.sw ?? 1.5, color: hexRgb(o.color ?? '#dc2626'), opacity: op });
          break;
        }
        case 'line':
        case 'arrow': {
          const c = hexRgb(o.color ?? '#dc2626');
          const sw = o.sw ?? 2;
          pdfPage.drawLine({ start: { x: X(o.x1!), y: Y(o.y1!) }, end: { x: X(o.x2!), y: Y(o.y2!) }, thickness: sw, color: c, opacity: op, lineCap: PL.LineCapStyle.Round });
          if (o.type === 'arrow') {
            const a = arrowHead(o.x1!, o.y1!, o.x2!, o.y2!, sw);
            pdfPage.drawSvgPath(`M ${X(a[0])} ${H - Y(a[1])} L ${X(a[2])} ${H - Y(a[3])} L ${X(a[4])} ${H - Y(a[5])} Z`, { x: 0, y: H, color: c, opacity: op, borderWidth: 0 });
          }
          break;
        }
        case 'ink': {
          const p = o.pts ?? [];
          if (p.length < 4) break;
          let d = `M ${p[0] * sx} ${p[1] * sy}`;
          for (let i = 2; i < p.length; i += 2) d += ` L ${p[i] * sx} ${p[i + 1] * sy}`;
          pdfPage.drawSvgPath(d, { x: 0, y: H, borderColor: hexRgb(o.color ?? '#1d4ed8'), borderWidth: o.sw ?? 2, borderOpacity: op, borderLineCap: PL.LineCapStyle.Round });
          break;
        }
        case 'mark':
          pdfPage.drawSvgPath(markPath(o.mark ?? 'check', o.x * sx, o.y * sy, o.w * sx, o.h * sy), {
            x: 0,
            y: H,
            borderColor: hexRgb(o.color ?? '#111827'),
            borderWidth: Math.max(1.5, Math.min(o.w, o.h) * sx * 0.12),
            borderLineCap: PL.LineCapStyle.Round,
          });
          break;
        case 'note':
          notes.push(o);
          break;
      }
    }
  });
  // Sticky notes become real PDF comments (positioned in PDF user space).
  if (notes.length) {
    const m = uprightMatrix(pdfPage);
    const tp = (x: number, y: number) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
    const crop = pdfPage.getCropBox();
    const turned = pdfPage.getRotation().angle % 180 !== 0;
    const ds = turned ? { w: crop.height, h: crop.width } : { w: crop.width, h: crop.height };
    const sx = ds.w / ep.w;
    const sy = ds.h / ep.h;
    for (const o of notes) {
      const a = tp(o.x * sx, ds.h - (o.y + o.h) * sy);
      const b = tp((o.x + o.w) * sx, ds.h - o.y * sy);
      const annot = doc.context.obj({
        Type: 'Annot',
        Subtype: 'Text',
        Rect: [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])],
        Contents: PL.PDFHexString.fromText(o.text ?? ''),
        Name: 'Comment',
        C: [0.99, 0.88, 0.28],
        F: 4,
        Open: false,
        M: PL.PDFString.fromDate(new Date()),
        T: PL.PDFHexString.fromText('Tuloza'),
      });
      pdfPage.node.addAnnot(doc.context.register(annot));
    }
  }
}

// ---------------------------------------------------------------------------
// Editor
// ---------------------------------------------------------------------------
export function pdfEditor(cfg: EditorConfig) {
  return (root: HTMLElement, ctx: ToolContext) => {
    injectCss('pdfx-editor-css', CSS);
    const work = h('div', { class: 'tk-col' });
    const out = h('div', { class: 'tk-col' });
    let src: PdfSource | null = null;
    let cleanup: (() => void) | null = null;
    const drop = dropzone({ accept: PDF_ACCEPT, ctx, label: cfg.dropLabel ?? 'Drop a PDF to edit or click to choose', onFiles: (f) => open(f[0]) });

    async function open(file: File) {
      setChildren(out);
      setChildren(work, h('div', { class: 'tk-row' }, h('div', { class: 'pdfx-spin' }), h('span', { class: 'tk-hint' }, `Opening ${file.name}…`)));
      try {
        cleanup?.();
        src?.destroy();
        src = await PdfSource.open(file);
        drop.hidden = true;
        cleanup = await build(src);
      } catch (e) {
        drop.hidden = false;
        showError(work, e);
      }
    }

    async function build(s: PdfSource): Promise<() => void> {
      const images = new Map<string, SigImage>();
      const pages: EdPage[] = [];
      for (let i = 0; i < s.pageCount; i++) {
        const inf = await s.pageInfo(i);
        pages.push({ key: newKey(), index: i, rotation: 0, w: inf.width, h: inf.height, objs: [] });
      }
      let tool: ToolId = cfg.defaultTool ?? 'select';
      let selected: { page: EdPage; obj: Obj } | null = null;
      let editing: HTMLElement | null = null;
      let zoom = 1;
      let sig: SigImage | null = null;
      let initials: SigImage | null = null;
      const defaults = { color: '#111827', shapeColor: '#dc2626', fill: null as string | null, sw: 2, size: 14, family: 'Helvetica' as Family, bold: false, italic: false, opacity: 1, inkColor: '#1d4ed8', hiColor: '#facc15' };

      // ---- history --------------------------------------------------------
      const snap = () => JSON.stringify(pages);
      const undo: string[] = [];
      const redo: string[] = [];
      let last = snap();
      function commit() {
        const now = snap();
        if (now === last) return;
        undo.push(last);
        if (undo.length > 80) undo.shift();
        redo.length = 0;
        last = now;
        syncUndo();
      }
      function restore(state: string) {
        const arr = JSON.parse(state) as EdPage[];
        pages.splice(0, pages.length, ...arr);
        last = state;
        selected = null;
        renderAll();
        syncUndo();
      }
      const undoBtn = button('', { size: 'sm', variant: 'ghost', icon: 'undo-2', title: 'Undo (Ctrl+Z)', onClick: () => undo.length && (redo.push(snap()), restore(undo.pop()!)) });
      const redoBtn = button('', { size: 'sm', variant: 'ghost', icon: 'redo-2', title: 'Redo (Ctrl+Y)', onClick: () => redo.length && (undo.push(snap()), restore(redo.pop()!)) });
      const syncUndo = () => {
        undoBtn.disabled = !undo.length;
        redoBtn.disabled = !redo.length;
      };

      // ---- toolbar --------------------------------------------------------
      const toolBtns = new Map<ToolId, HTMLButtonElement>();
      const toolsRow = h('div', { class: 'pdfx-ed-tools' });
      for (const t of ['select', ...cfg.tools.filter((x) => x !== 'select')] as ToolId[]) {
        const info = TOOL_INFO[t];
        const b = h('button', { type: 'button', class: 'pdfx-tool', title: info.title, 'aria-label': info.title, onClick: () => setTool(t) }, icon(info.icon), info.label ? h('span', null, info.label) : null) as HTMLButtonElement;
        if (t === 'redact') b.style.setProperty('--x', '1');
        toolBtns.set(t, b);
        toolsRow.append(b);
        if (t === 'select') toolsRow.append(h('span', { class: 'pdfx-sep' }));
      }
      const zoomLabel = h('span', { class: 'tk-hint', style: 'min-width:42px;text-align:center' }, '100%');
      const delBtn = button('', { size: 'sm', variant: 'ghost', icon: 'trash', title: 'Delete selected (Del)', onClick: () => deleteSelected() });
      toolsRow.append(
        h('span', { class: 'pdfx-sep' }),
        undoBtn,
        redoBtn,
        delBtn,
        h('span', { class: 'pdfx-sep' }),
        button('', { size: 'sm', variant: 'ghost', icon: 'zoom-out', title: 'Zoom out', onClick: () => setZoom(zoom / 1.2) }),
        zoomLabel,
        button('', { size: 'sm', variant: 'ghost', icon: 'zoom-in', title: 'Zoom in', onClick: () => setZoom(zoom * 1.2) }),
        button('', { size: 'sm', variant: 'ghost', icon: 'maximize', title: 'Fit width', onClick: () => fitWidth() }),
      );

      // properties
      const colorIn = colorInput({ value: defaults.color, onInput: (v) => applyProp('color', v) });
      const fillIn = colorInput({ value: '#fde68a', onInput: (v) => applyProp('fill', v) });
      const fillOn = h('input', { type: 'checkbox', onChange: () => applyProp('fill', fillOn.checked ? fillIn.value : null) }) as HTMLInputElement;
      const swIn = range({ min: 0.5, max: 12, step: 0.5, value: defaults.sw, onInput: (v) => applyProp('sw', v) });
      const sizeSel = select(['8', '9', '10', '11', '12', '14', '16', '18', '20', '24', '28', '32', '40', '48', '64', '72'].map((v) => ({ value: v, label: `${v} pt` })), { value: '14', onChange: (v) => applyProp('size', Number(v)) });
      const famSel = select(['Helvetica', 'Times', 'Courier'], { value: 'Helvetica', onChange: (v) => applyProp('family', v) });
      const boldBtn = h('button', { type: 'button', class: 'tk-btn sm ghost icon-only', title: 'Bold', 'aria-label': 'Bold', style: 'font-weight:800;font-family:Georgia,serif', onClick: () => applyProp('bold', !(selected?.obj.bold ?? defaults.bold)) }, 'B') as HTMLButtonElement;
      const italBtn = h('button', { type: 'button', class: 'tk-btn sm ghost icon-only', title: 'Italic', 'aria-label': 'Italic', style: 'font-style:italic;font-family:Georgia,serif', onClick: () => applyProp('italic', !(selected?.obj.italic ?? defaults.italic)) }, 'I') as HTMLButtonElement;
      const opIn = range({ min: 10, max: 100, step: 5, value: 100, onInput: (v) => applyProp('opacity', v / 100) });
      const pColor = h('label', null, 'Colour', colorIn);
      const pFill = h('label', null, fillOn, 'Fill', fillIn);
      const pSw = h('label', null, 'Width', swIn);
      const pText = h('span', { class: 'tk-row', style: 'gap:6px' }, famSel, sizeSel, boldBtn, italBtn);
      const pOp = h('label', null, 'Opacity', opIn);
      const props = h('div', { class: 'pdfx-ed-props' }, pText, pColor, pFill, pSw, pOp);
      const hintEl = h('div', { class: 'tk-hint' });

      function currentKind(): ObjType | ToolId {
        return selected ? selected.obj.type : tool;
      }
      function syncProps() {
        const k = currentKind();
        const o = selected?.obj;
        const isText = k === 'text' || k === 'date';
        const isShape = k === 'rect' || k === 'ellipse';
        const isStroke = isShape || k === 'line' || k === 'arrow' || k === 'ink' || k === 'underline' || k === 'strike';
        pText.hidden = !isText;
        pColor.hidden = !(isText || isStroke || k === 'highlight' || k === 'mark' || k === 'check' || k === 'cross');
        pFill.hidden = !isShape;
        pSw.hidden = !isStroke;
        pOp.hidden = !(isShape || k === 'ink' || k === 'image' || k === 'signature' || k === 'initials' || isText || k === 'line' || k === 'arrow');
        props.hidden = [pText, pColor, pFill, pSw, pOp].every((x) => x.hidden);
        const col = o?.color ?? (k === 'ink' ? defaults.inkColor : k === 'highlight' ? defaults.hiColor : isText ? defaults.color : k === 'mark' || k === 'check' || k === 'cross' ? defaults.color : defaults.shapeColor);
        colorIn.value = col;
        const fill = o ? o.fill : defaults.fill;
        fillOn.checked = !!fill;
        if (fill) fillIn.value = fill;
        swIn.value = String(o?.sw ?? defaults.sw);
        sizeSel.value = String(o?.size ?? defaults.size);
        famSel.value = o?.family ?? defaults.family;
        boldBtn.setAttribute('aria-pressed', String(o?.bold ?? defaults.bold));
        italBtn.setAttribute('aria-pressed', String(o?.italic ?? defaults.italic));
        boldBtn.classList.toggle('primary', !!(o?.bold ?? defaults.bold));
        italBtn.classList.toggle('primary', !!(o?.italic ?? defaults.italic));
        opIn.value = String(Math.round((o?.opacity ?? defaults.opacity) * 100));
        delBtn.disabled = !selected;
        const hints: Partial<Record<string, string>> = {
          select: 'Click an item to select it. Drag to move, use the corner handles to resize. Double-click text to edit.',
          text: 'Click on the page where the text should go, then type.',
          image: 'Click on the page to place an image.',
          signature: 'Click on the page to place your signature.',
          initials: 'Click on the page to place your initials.',
          date: "Click on the page to add today's date.",
          rect: 'Drag on the page to draw a rectangle.',
          ellipse: 'Drag on the page to draw an ellipse.',
          line: 'Drag to draw a line.',
          arrow: 'Drag to draw an arrow.',
          ink: 'Draw freely with the mouse, a pen or your finger.',
          highlight: cfg.snapText ? 'Drag across text to highlight it.' : 'Drag over the area to highlight.',
          underline: 'Drag across text to underline it.',
          strike: 'Drag across text to strike it out.',
          whiteout: 'Drag to cover content with a white box. Add new text on top to replace wording.',
          redact: 'Drag boxes over everything that must be hidden.',
          note: 'Click to add a sticky-note comment.',
          check: 'Click to place a tick mark.',
          cross: 'Click to place a cross.',
        };
        hintEl.textContent = hints[tool] ?? '';
      }

      function applyProp(key: string, v: any) {
        const map: Record<string, keyof typeof defaults> = { color: 'color', fill: 'fill', sw: 'sw', size: 'size', family: 'family', bold: 'bold', italic: 'italic', opacity: 'opacity' };
        const k = currentKind();
        if (key === 'color') {
          if (k === 'ink') defaults.inkColor = v;
          else if (k === 'highlight') defaults.hiColor = v;
          else if (k === 'text' || k === 'date' || k === 'mark' || k === 'check' || k === 'cross') defaults.color = v;
          else defaults.shapeColor = v;
        } else (defaults as any)[map[key]] = v;
        if (selected) {
          (selected.obj as any)[key] = v;
          if (selected.obj.type === 'text') measureText(selected.page, selected.obj);
          renderPageObjs(selected.page);
          commitSoon();
        }
        syncProps();
      }
      const commitSoon = debounce(() => commit(), 400);

      function setTool(t: ToolId) {
        tool = t;
        for (const [k, b] of toolBtns) b.setAttribute('aria-pressed', String(k === t));
        if (t !== 'select') select_(null);
        for (const pv of views.values()) {
          pv.layer.classList.toggle('creating', t !== 'select' && t !== 'text');
          pv.layer.classList.toggle('texting', t === 'text');
        }
        syncProps();
      }

      // ---- page views -----------------------------------------------------
      interface View {
        el: HTMLElement;
        canvas: HTMLCanvasElement;
        layer: HTMLElement;
        rendered: string;
        num: HTMLElement;
      }
      const views = new Map<string, View>();
      const main = h('div', { class: 'pdfx-ed-main' });
      const io = new IntersectionObserver((ents) => ents.forEach((e) => e.isIntersecting && renderCanvas((e.target as any).__page)), { root: main, rootMargin: '400px' });

      function viewFor(p: EdPage): View {
        let v = views.get(p.key);
        if (v) return v;
        const canvas = h('canvas');
        const layer = h('div', { class: 'pdfx-ed-layer' });
        const num = h('span', { class: 'pdfx-ed-num' });
        const el = h('div', { class: 'pdfx-ed-page' }, canvas, layer);
        (el as any).__page = p;
        v = { el, canvas, layer, rendered: '', num };
        layer.addEventListener('pointerdown', (e) => onPointerDown(e, p));
        layer.addEventListener('dblclick', (e) => {
          const t = (e.target as HTMLElement).closest('.pdfx-obj') as HTMLElement | null;
          const o = t && p.objs.find((x) => x.id === t.dataset.id);
          if (o?.type === 'text') startEditText(p, o);
          if (o?.type === 'note') editNote(p, o);
        });
        views.set(p.key, v);
        io.observe(el);
        return v;
      }

      let renderSeq = 0;
      async function renderCanvas(p: EdPage) {
        const v = views.get(p.key);
        if (!v || !v.el.isConnected) return;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const want = `${zoom.toFixed(3)}:${p.rotation}`;
        if (v.rendered === want) return;
        v.rendered = want;
        const my = ++renderSeq;
        if (p.index === null) {
          v.canvas.width = Math.round(p.w * zoom * dpr);
          v.canvas.height = Math.round(p.h * zoom * dpr);
          const g = v.canvas.getContext('2d')!;
          g.fillStyle = '#fff';
          g.fillRect(0, 0, v.canvas.width, v.canvas.height);
          return;
        }
        try {
          const c = await s.render(p.index, { scale: zoom * dpr, rotation: p.rotation });
          if (v.rendered !== want) return;
          v.canvas.width = c.width;
          v.canvas.height = c.height;
          v.canvas.getContext('2d')!.drawImage(c, 0, 0);
          c.width = c.height = 0;
        } catch {
          if (my === renderSeq) v.rendered = '';
        }
      }

      function layoutPage(p: EdPage, i: number) {
        const v = viewFor(p);
        v.el.style.width = `${p.w * zoom}px`;
        v.el.style.height = `${p.h * zoom}px`;
        v.el.setAttribute('aria-label', `Page ${i + 1}`);
        renderPageObjs(p);
      }

      function renderAll() {
        const keep = new Set(pages.map((p) => p.key));
        for (const [k, v] of views) if (!keep.has(k)) (v.el.remove(), io.unobserve(v.el), views.delete(k));
        pages.forEach((p, i) => {
          const v = viewFor(p);
          if (main.children[i] !== v.el) main.insertBefore(v.el, main.children[i] ?? null);
          layoutPage(p, i);
          if (v.rendered && !v.rendered.endsWith(`:${p.rotation}`)) v.rendered = '';
          const r = v.el.getBoundingClientRect();
          const mr = main.getBoundingClientRect();
          if (r.bottom > mr.top - 400 && r.top < mr.bottom + 400) renderCanvas(p);
        });
        renderSide();
        syncProps();
      }

      function setZoom(z: number) {
        const center = main.scrollTop / Math.max(1, main.scrollHeight);
        zoom = Math.max(0.25, Math.min(4, z));
        zoomLabel.textContent = `${Math.round(zoom * 100)}%`;
        for (const v of views.values()) v.rendered = v.rendered ? 'stale' : '';
        renderAll();
        main.scrollTop = center * main.scrollHeight;
      }
      function fitWidth() {
        const maxW = Math.max(...pages.map((p) => p.w), 100);
        setZoom((main.clientWidth - 40) / maxW);
      }

      // ---- objects ---------------------------------------------------------
      function measureText(p: EdPage, o: Obj) {
        const m = h('div', { class: 'pdfx-obj t', style: { position: 'absolute', visibility: 'hidden', fontFamily: FAMILY_CSS[o.family ?? 'Helvetica'], fontSize: `${o.size ?? 14}px`, fontWeight: o.bold ? '700' : '400', fontStyle: o.italic ? 'italic' : 'normal' } }, (o.text ?? '') + '​');
        document.body.append(m);
        o.w = Math.max(4, m.offsetWidth);
        o.h = Math.max((o.size ?? 14) * 1.2, m.offsetHeight);
        m.remove();
        void p;
      }

      function objEl(p: EdPage, o: Obj): HTMLElement {
        const z = zoom;
        const el = h('div', { class: 'pdfx-obj', dataset: { id: o.id } });
        const pos = (x: number, y: number, w: number, hh: number) => Object.assign(el.style, { left: `${x * z}px`, top: `${y * z}px`, width: `${w * z}px`, height: `${hh * z}px` });
        el.style.opacity = String(o.opacity ?? 1);
        const svg = (inner: string, vb: string) => {
          el.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" preserveAspectRatio="none" overflow="visible">${inner}</svg>`;
        };
        switch (o.type) {
          case 'text':
            el.classList.add('t');
            el.textContent = o.text ?? '';
            Object.assign(el.style, { left: `${o.x * z}px`, top: `${o.y * z}px`, fontFamily: FAMILY_CSS[o.family ?? 'Helvetica'], fontSize: `${(o.size ?? 14) * z}px`, color: o.color ?? '#000', fontWeight: o.bold ? '700' : '400', fontStyle: o.italic ? 'italic' : 'normal' });
            break;
          case 'image': {
            pos(o.x, o.y, o.w, o.h);
            const im = images.get(o.img ?? '');
            if (im) el.append(h('img', { src: im.url, alt: '', draggable: 'false' }));
            break;
          }
          case 'rect':
          case 'ellipse':
            pos(o.x, o.y, o.w, o.h);
            Object.assign(el.style, { border: `${(o.sw ?? 2) * z}px solid ${o.color ?? 'transparent'}`, background: o.fill ?? 'transparent', borderRadius: o.type === 'ellipse' ? '50%' : '0' });
            break;
          case 'whiteout':
            pos(o.x, o.y, o.w, o.h);
            Object.assign(el.style, { background: '#fff', boxShadow: '0 0 0 1px rgba(0,0,0,.08)' });
            break;
          case 'redact':
            pos(o.x, o.y, o.w, o.h);
            el.style.background = '#000';
            break;
          case 'highlight':
            pos(o.x, o.y, o.w, o.h);
            Object.assign(el.style, { background: o.color ?? '#facc15', opacity: '0.4', mixBlendMode: 'multiply' });
            break;
          case 'underline':
          case 'strike':
            pos(o.x, o.y, o.w, o.h);
            el.append(h('div', { style: { position: 'absolute', left: '0', right: '0', height: `${(o.sw ?? 1.5) * z}px`, background: o.color ?? '#dc2626', [o.type === 'underline' ? 'bottom' : 'top']: o.type === 'underline' ? '0' : '55%' } }));
            break;
          case 'line':
          case 'arrow': {
            const x0 = Math.min(o.x1!, o.x2!);
            const y0 = Math.min(o.y1!, o.y2!);
            const w = Math.max(1, Math.abs(o.x2! - o.x1!));
            const hh = Math.max(1, Math.abs(o.y2! - o.y1!));
            pos(x0, y0, w, hh);
            const c = o.color ?? '#dc2626';
            const sw = o.sw ?? 2;
            let inner = `<line x1="${o.x1! - x0}" y1="${o.y1! - y0}" x2="${o.x2! - x0}" y2="${o.y2! - y0}" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" vector-effect="non-scaling-stroke" style="stroke-width:${sw * z}px"/>`;
            if (o.type === 'arrow') {
              const a = arrowHead(o.x1!, o.y1!, o.x2!, o.y2!, sw);
              inner += `<polygon points="${a[0] - x0},${a[1] - y0} ${a[2] - x0},${a[3] - y0} ${a[4] - x0},${a[5] - y0}" fill="${c}"/>`;
            }
            svg(inner, `0 0 ${w} ${hh}`);
            el.style.overflow = 'visible';
            break;
          }
          case 'ink': {
            pos(o.x, o.y, o.w, o.h);
            const p2 = o.pts ?? [];
            let d = '';
            for (let i = 0; i < p2.length; i += 2) d += `${i ? 'L' : 'M'}${p2[i] - o.x} ${p2[i + 1] - o.y}`;
            svg(`<path d="${d}" fill="none" stroke="${o.color ?? '#1d4ed8'}" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" style="stroke-width:${(o.sw ?? 2) * z}px"/>`, `0 0 ${Math.max(1, o.w)} ${Math.max(1, o.h)}`);
            el.style.overflow = 'visible';
            break;
          }
          case 'mark':
            pos(o.x, o.y, o.w, o.h);
            svg(`<path d="${markPath(o.mark ?? 'check', 0, 0, o.w, o.h)}" fill="none" stroke="${o.color ?? '#111827'}" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" style="stroke-width:${Math.max(1.5, Math.min(o.w, o.h) * 0.12) * z}px"/>`, `0 0 ${o.w} ${o.h}`);
            break;
          case 'note':
            pos(o.x, o.y, o.w, o.h);
            el.classList.add('note');
            el.title = o.text ?? '';
            el.append(icon('clipboard'));
            break;
        }
        if (selected?.obj === o) {
          el.classList.add('sel');
          if (o.type === 'line' || o.type === 'arrow') {
            const x0 = Math.min(o.x1!, o.x2!);
            const y0 = Math.min(o.y1!, o.y2!);
            el.append(
              h('div', { class: 'pdfx-h p1', dataset: { h: 'p1' }, style: { left: `${(o.x1! - x0) * z - 7}px`, top: `${(o.y1! - y0) * z - 7}px` } }),
              h('div', { class: 'pdfx-h p2', dataset: { h: 'p2' }, style: { left: `${(o.x2! - x0) * z - 7}px`, top: `${(o.y2! - y0) * z - 7}px` } }),
            );
          } else if (o.type !== 'note') for (const c of ['nw', 'ne', 'sw', 'se']) el.append(h('div', { class: `pdfx-h ${c}`, dataset: { h: c } }));
        }
        return el;
      }

      function renderPageObjs(p: EdPage) {
        const v = views.get(p.key);
        if (!v) return;
        if (editing && v.layer.contains(editing)) return;
        setChildren(v.layer, p.objs.map((o) => objEl(p, o)));
      }

      function select_(sel: { page: EdPage; obj: Obj } | null) {
        const prev = selected?.page;
        selected = sel;
        if (prev) renderPageObjs(prev);
        if (sel && sel.page !== prev) renderPageObjs(sel.page);
        syncProps();
      }

      function deleteSelected() {
        if (!selected) return;
        const { page, obj } = selected;
        page.objs = page.objs.filter((o) => o !== obj);
        selected = null;
        renderPageObjs(page);
        commit();
        syncProps();
      }

      function addObj(pageIdx: number, o: Omit<Obj, 'id'>): Obj {
        const obj = { ...o, id: oid() } as Obj;
        pages[pageIdx].objs.push(obj);
        return obj;
      }

      // ---- pointer interaction --------------------------------------------
      function pt(e: PointerEvent | MouseEvent, p: EdPage) {
        const r = views.get(p.key)!.layer.getBoundingClientRect();
        return { x: Math.max(0, Math.min(p.w, (e.clientX - r.left) / zoom)), y: Math.max(0, Math.min(p.h, (e.clientY - r.top) / zoom)) };
      }

      function onPointerDown(e: PointerEvent, p: EdPage) {
        if (e.button !== 0) return;
        const target = e.target as HTMLElement;
        if (editing && (target === editing || editing.contains(target))) return;
        if (editing) finishEditText();
        const v = views.get(p.key)!;
        const start = pt(e, p);
        const objNode = target.closest('.pdfx-obj') as HTMLElement | null;
        const handle = target.dataset.h;

        if (tool === 'select' || (objNode && !['ink', 'highlight', 'underline', 'strike', 'redact', 'whiteout', 'rect', 'ellipse', 'line', 'arrow'].includes(tool) && tool !== 'text')) {
          const o = objNode ? p.objs.find((x) => x.id === objNode.dataset.id) : null;
          if (!o) {
            select_(null);
            return;
          }
          if (selected?.obj !== o) select_({ page: p, obj: o });
          e.preventDefault();
          const orig = JSON.parse(JSON.stringify(o)) as Obj;
          let moved = false;
          const onMove = (ev: PointerEvent) => {
            const c = pt(ev, p);
            const dx = c.x - start.x;
            const dy = c.y - start.y;
            if (!moved && Math.hypot(dx, dy) * zoom < 3) return;
            moved = true;
            if (handle === 'p1' || handle === 'p2') {
              if (handle === 'p1') ((o.x1 = c.x), (o.y1 = c.y));
              else ((o.x2 = c.x), (o.y2 = c.y));
              fixLineBox(o);
            } else if (handle) {
              resizeObj(o, orig, handle, dx, dy, ev.shiftKey);
            } else {
              const ddx = Math.max(-orig.x, Math.min(p.w - orig.x - orig.w, dx));
              const ddy = Math.max(-orig.y, Math.min(p.h - orig.y - orig.h, dy));
              o.x = orig.x + ddx;
              o.y = orig.y + ddy;
              if (orig.x1 !== undefined) {
                o.x1 = orig.x1 + ddx;
                o.y1 = orig.y1! + ddy;
                o.x2 = orig.x2! + ddx;
                o.y2 = orig.y2! + ddy;
              }
              if (orig.pts) o.pts = orig.pts.map((val, i) => val + (i % 2 ? ddy : ddx));
            }
            renderPageObjs(p);
          };
          const onUp = () => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            if (moved) commit();
            else if (o.type === 'note' && e.detail >= 1 && tool === 'select') {
              /* single click selects; double click edits */
            }
          };
          window.addEventListener('pointermove', onMove);
          window.addEventListener('pointerup', onUp);
          return;
        }

        e.preventDefault();
        // ---- creation tools ----
        if (tool === 'text' || tool === 'date') {
          const text = tool === 'date' ? new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' }) : '';
          const o = addObj(pages.indexOf(p), { type: 'text', x: start.x, y: Math.max(0, start.y - defaults.size * 0.6), w: 10, h: defaults.size * 1.2, text, family: defaults.family, size: defaults.size, bold: defaults.bold, italic: defaults.italic, color: defaults.color, opacity: defaults.opacity });
          measureText(p, o);
          select_({ page: p, obj: o });
          if (tool === 'text') startEditText(p, o);
          else {
            commit();
            setTool('select');
            select_({ page: p, obj: o });
          }
          return;
        }
        if (tool === 'image') {
          placeImage(p, start);
          return;
        }
        if (tool === 'signature' || tool === 'initials') {
          placeSignature(p, start, tool);
          return;
        }
        if (tool === 'check' || tool === 'cross') {
          const s2 = 18;
          const o = addObj(pages.indexOf(p), { type: 'mark', mark: tool, x: start.x - s2 / 2, y: start.y - s2 / 2, w: s2, h: s2, color: defaults.color });
          commit();
          select_({ page: p, obj: o });
          return;
        }
        if (tool === 'note') {
          const o = addObj(pages.indexOf(p), { type: 'note', x: start.x - 11, y: start.y - 11, w: 22, h: 22, text: '' });
          renderPageObjs(p);
          editNote(p, o, true);
          return;
        }
        // drag-based tools
        const draft = h('div', { class: 'pdfx-ed-draft' });
        const pts: number[] = [start.x, start.y];
        let svgEl: SVGSVGElement | null = null;
        if (tool === 'ink') {
          svgEl = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          svgEl.setAttribute('style', 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible');
          v.layer.append(svgEl);
        } else v.layer.append(draft);
        v.layer.setPointerCapture(e.pointerId);
        let cur = start;
        const draw = () => {
          if (tool === 'ink' && svgEl) {
            let d = '';
            for (let i = 0; i < pts.length; i += 2) d += `${i ? 'L' : 'M'}${pts[i] * zoom} ${pts[i + 1] * zoom}`;
            svgEl.innerHTML = `<path d="${d}" fill="none" stroke="${defaults.inkColor}" stroke-width="${defaults.sw * zoom}" stroke-linecap="round" stroke-linejoin="round" opacity="${defaults.opacity}"/>`;
            return;
          }
          if (tool === 'line' || tool === 'arrow') {
            const len = Math.hypot(cur.x - start.x, cur.y - start.y) * zoom;
            const ang = (Math.atan2(cur.y - start.y, cur.x - start.x) * 180) / Math.PI;
            Object.assign(draft.style, { left: `${start.x * zoom}px`, top: `${start.y * zoom}px`, width: `${len}px`, height: '0', transformOrigin: '0 0', transform: `rotate(${ang}deg)`, border: `1px dashed var(--accent)` });
            return;
          }
          const x = Math.min(start.x, cur.x);
          const y = Math.min(start.y, cur.y);
          Object.assign(draft.style, { left: `${x * zoom}px`, top: `${y * zoom}px`, width: `${Math.abs(cur.x - start.x) * zoom}px`, height: `${Math.abs(cur.y - start.y) * zoom}px` });
        };
        const onMove = (ev: PointerEvent) => {
          const evs = (ev as any).getCoalescedEvents?.() ?? [ev];
          for (const pe of evs) {
            cur = pt(pe, p);
            if (tool === 'ink') pts.push(cur.x, cur.y);
          }
          draw();
        };
        const onUp = async () => {
          v.layer.removeEventListener('pointermove', onMove);
          v.layer.removeEventListener('pointerup', onUp);
          v.layer.removeEventListener('pointercancel', onUp);
          draft.remove();
          svgEl?.remove();
          const pi = pages.indexOf(p);
          let x = Math.min(start.x, cur.x);
          let y = Math.min(start.y, cur.y);
          let w = Math.abs(cur.x - start.x);
          let hh = Math.abs(cur.y - start.y);
          const tiny = w * zoom < 4 && hh * zoom < 4;
          let created: Obj | null = null;
          if (tool === 'ink') {
            if (pts.length >= 4) {
              const xs = pts.filter((_, i) => i % 2 === 0);
              const ys = pts.filter((_, i) => i % 2 === 1);
              const minX = Math.min(...xs);
              const minY = Math.min(...ys);
              created = addObj(pi, { type: 'ink', pts: simplify(pts, 0.4 / zoom), x: minX, y: minY, w: Math.max(...xs) - minX, h: Math.max(...ys) - minY, color: defaults.inkColor, sw: defaults.sw, opacity: defaults.opacity });
            }
          } else if (tool === 'line' || tool === 'arrow') {
            if (tiny) {
              cur = { x: Math.min(p.w, start.x + 100), y: start.y };
            }
            created = addObj(pi, { type: tool, x1: start.x, y1: start.y, x2: cur.x, y2: cur.y, x: 0, y: 0, w: 0, h: 0, color: defaults.shapeColor, sw: defaults.sw, opacity: defaults.opacity });
            fixLineBox(created);
          } else {
            const kind = tool as ObjType;
            if ((kind === 'highlight' || kind === 'underline' || kind === 'strike') && cfg.snapText && p.index !== null) {
              const boxes = await textBoxes(p, x, y, w, hh, tiny);
              if (boxes.length) {
                for (const b of boxes) created = addObj(pi, { type: kind, x: b.x, y: b.y, w: b.w, h: b.h, color: kind === 'highlight' ? defaults.hiColor : defaults.shapeColor, sw: kind === 'highlight' ? undefined : Math.max(1, b.h * 0.08) });
                renderPageObjs(p);
                commit();
                return;
              }
            }
            if (tiny) {
              const dw = kind === 'highlight' || kind === 'underline' || kind === 'strike' ? 120 : 120;
              const dh = kind === 'underline' || kind === 'strike' ? 14 : kind === 'highlight' ? 16 : 70;
              x = Math.max(0, Math.min(p.w - dw, start.x - dw / 2));
              y = Math.max(0, Math.min(p.h - dh, start.y - dh / 2));
              w = dw;
              hh = dh;
            }
            const base: Omit<Obj, 'id'> = { type: kind, x, y, w, h: hh };
            if (kind === 'rect' || kind === 'ellipse') Object.assign(base, { color: defaults.shapeColor, fill: defaults.fill, sw: defaults.sw, opacity: defaults.opacity });
            if (kind === 'highlight') base.color = defaults.hiColor;
            if (kind === 'underline' || kind === 'strike') Object.assign(base, { color: defaults.shapeColor, sw: Math.max(1, defaults.sw * 0.75) });
            created = addObj(pi, base);
          }
          if (created) {
            commit();
            if (STICKY.includes(tool)) renderPageObjs(p);
            else {
              setTool('select');
              select_({ page: p, obj: created });
            }
          }
        };
        v.layer.addEventListener('pointermove', onMove);
        v.layer.addEventListener('pointerup', onUp);
        v.layer.addEventListener('pointercancel', onUp);
        draw();
      }

      function fixLineBox(o: Obj) {
        o.x = Math.min(o.x1!, o.x2!);
        o.y = Math.min(o.y1!, o.y2!);
        o.w = Math.abs(o.x2! - o.x1!);
        o.h = Math.abs(o.y2! - o.y1!);
      }

      function resizeObj(o: Obj, orig: Obj, handle: string, dx: number, dy: number, free: boolean) {
        let { x, y, w, h: hh } = orig;
        if (handle.includes('e')) w = orig.w + dx;
        if (handle.includes('s')) hh = orig.h + dy;
        if (handle.includes('w')) ((x = orig.x + dx), (w = orig.w - dx));
        if (handle.includes('n')) ((y = orig.y + dy), (hh = orig.h - dy));
        const keepRatio = (o.type === 'image' || o.type === 'text' || o.type === 'mark') && !free;
        if (keepRatio && orig.w > 0 && orig.h > 0) {
          const s = Math.max(w / orig.w, hh / orig.h);
          w = orig.w * s;
          hh = orig.h * s;
          if (handle.includes('w')) x = orig.x + orig.w - w;
          if (handle.includes('n')) y = orig.y + orig.h - hh;
        }
        if (w < 4 || hh < 4) return;
        o.x = x;
        o.y = y;
        o.w = w;
        o.h = hh;
        if (o.type === 'text') o.size = Math.max(4, Math.round((orig.size ?? 14) * (hh / orig.h) * 10) / 10);
        if (o.type === 'ink' && orig.pts) {
          const sx = w / Math.max(1e-6, orig.w);
          const sy = hh / Math.max(1e-6, orig.h);
          o.pts = orig.pts.map((val, i) => (i % 2 ? y + (val - orig.y) * sy : x + (val - orig.x) * sx));
        }
      }

      /** Boxes of text lines intersecting a drag rectangle (for highlight/underline/strike). */
      async function textBoxes(p: EdPage, x: number, y: number, w: number, hh: number, tiny: boolean) {
        if (p.index === null || p.rotation) return [];
        const page = await s.page(p.index);
        const tc = await page.getTextContent();
        const vp = page.getViewport({ scale: 1 });
        const out: { x: number; y: number; w: number; h: number }[] = [];
        const { pdfjs, charSpan } = await import('./_pdfjs');
        for (const it of tc.items as any[]) {
          if (!it.str?.trim()) continue;
          const tr = pdfjs.Util.transform(vp.transform, it.transform);
          const size = Math.hypot(tr[2], tr[3]);
          const ix = tr[4];
          const iy = tr[5] - size * 0.85;
          const iw = it.width;
          const ih = size * 1.1;
          const hit = tiny ? x >= ix && x <= ix + iw && y >= iy && y <= iy + ih : ix < x + w && ix + iw > x && iy < y + hh && iy + ih > y;
          if (!hit) continue;
          // clip horizontally to the drag range on single-line drags
          let a = ix;
          let b = ix + iw;
          if (!tiny && hh < ih * 1.6) {
            // snap to character boundaries measured with a similar font
            const fam = (tc.styles as any)?.[it.fontName]?.fontFamily;
            const n = it.str.length;
            const edges = Array.from({ length: n + 1 }, (_, k) => ix + charSpan(it.str, 0, k, fam)[1] * iw);
            const first = edges.findIndex((e2, k) => k < n && edges[k + 1] > x);
            let last = n;
            for (let k = n; k > 0; k--) if (edges[k - 1] < x + w) {
              last = k;
              break;
            }
            a = Math.max(ix, edges[Math.max(0, first)]);
            b = Math.min(ix + iw, edges[last]);
          }
          if (b - a < 1) continue;
          out.push({ x: a, y: iy, w: b - a, h: ih });
        }
        // merge boxes on the same line
        out.sort((m, n) => m.y - n.y || m.x - n.x);
        const merged: typeof out = [];
        for (const b of out) {
          const l = merged[merged.length - 1];
          if (l && Math.abs(l.y - b.y) < b.h * 0.3 && b.x - (l.x + l.w) < b.h) {
            const r = Math.max(l.x + l.w, b.x + b.w);
            l.x = Math.min(l.x, b.x);
            l.w = r - l.x;
            l.h = Math.max(l.h, b.h);
          } else merged.push({ ...b });
        }
        return merged;
      }

      async function placeImage(p: EdPage, at: { x: number; y: number }) {
        const files = await pickFiles('image/*');
        const f = files[0];
        if (!f) return;
        try {
          const im = await loadImage(f);
          let bytes = new Uint8Array(await f.arrayBuffer());
          const isPng = bytes[0] === 0x89;
          const isJpg = bytes[0] === 0xff && bytes[1] === 0xd8;
          if (!isPng && !isJpg) {
            const c = document.createElement('canvas');
            c.width = im.naturalWidth;
            c.height = im.naturalHeight;
            c.getContext('2d')!.drawImage(im, 0, 0);
            const b = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/png'));
            bytes = new Uint8Array(await b!.arrayBuffer());
          }
          const id = oid();
          images.set(id, { url: URL.createObjectURL(new Blob([bytes as BlobPart])), bytes, w: im.naturalWidth, h: im.naturalHeight });
          const w = Math.min(p.w * 0.5, im.naturalWidth * 0.75);
          const hh = (w * im.naturalHeight) / im.naturalWidth;
          const o = addObj(pages.indexOf(p), { type: 'image', img: id, x: Math.max(0, Math.min(p.w - w, at.x - w / 2)), y: Math.max(0, Math.min(p.h - hh, at.y - hh / 2)), w, h: hh, opacity: 1 });
          commit();
          setTool('select');
          select_({ page: p, obj: o });
        } catch (e: any) {
          toast(e.message, 'error');
        }
      }

      async function placeSignature(p: EdPage, at: { x: number; y: number }, kind: 'signature' | 'initials', fresh = false) {
        let s2 = kind === 'signature' ? sig : initials;
        if (!s2 || fresh) {
          s2 = await signatureDialog(kind);
          if (!s2) return;
          if (kind === 'signature') sig = s2;
          else initials = s2;
          renderSigChips();
        }
        const id = oid();
        images.set(id, s2);
        const w = kind === 'signature' ? Math.min(170, p.w * 0.35) : Math.min(70, p.w * 0.15);
        const hh = (w * s2.h) / s2.w;
        const o = addObj(pages.indexOf(p), { type: 'image', img: id, x: Math.max(0, Math.min(p.w - w, at.x - w / 2)), y: Math.max(0, Math.min(p.h - hh, at.y - hh / 2)), w, h: hh });
        commit();
        setTool('select');
        select_({ page: p, obj: o });
      }

      const sigChips = h('div', { class: 'tk-row', style: 'gap:6px' });
      function renderSigChips() {
        if (!cfg.tools.includes('signature')) return;
        setChildren(
          sigChips,
          sig ? h('img', { src: sig.url, alt: 'Signature', style: 'height:30px;max-width:110px;background:#fff;border:1px solid var(--border);border-radius:6px;padding:2px' }) : null,
          button(sig ? 'New signature' : 'Create signature', {
            size: 'sm',
            icon: 'signature',
            onClick: async () => {
              const s3 = await signatureDialog('signature');
              if (s3) {
                sig = s3;
                renderSigChips();
                setTool('signature');
              }
            },
          }),
          cfg.tools.includes('initials')
            ? button(initials ? 'New initials' : 'Create initials', {
                size: 'sm',
                variant: 'ghost',
                onClick: async () => {
                  const s3 = await signatureDialog('initials');
                  if (s3) {
                    initials = s3;
                    renderSigChips();
                    setTool('initials');
                  }
                },
              })
            : null,
        );
      }

      // ---- text editing -----------------------------------------------------
      function startEditText(p: EdPage, o: Obj) {
        setTool('select');
        selected = { page: p, obj: o };
        renderPageObjs(p);
        const v = views.get(p.key)!;
        const el = v.layer.querySelector(`[data-id="${o.id}"]`) as HTMLElement;
        if (!el) return;
        el.querySelectorAll('.pdfx-h').forEach((x) => x.remove());
        try {
          el.contentEditable = 'plaintext-only';
        } catch {
          el.contentEditable = 'true';
        }
        if (el.contentEditable !== 'plaintext-only') el.contentEditable = 'true';
        editing = el;
        el.focus();
        const range2 = document.createRange();
        range2.selectNodeContents(el);
        range2.collapse(false);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range2);
        el.addEventListener('input', () => {
          o.text = el.innerText.replace(/​/g, '').replace(/\n$/, '');
          measureText(p, o);
        });
        el.addEventListener('keydown', (e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            finishEditText();
          }
          e.stopPropagation();
        });
        el.addEventListener('blur', () => finishEditText(), { once: true });
      }
      function finishEditText() {
        if (!editing) return;
        const el = editing;
        editing = null;
        el.contentEditable = 'false';
        const sel = selected;
        if (sel && sel.obj.type === 'text') {
          sel.obj.text = (el.innerText ?? '').replace(/​/g, '').replace(/\n$/, '');
          if (!sel.obj.text.trim()) {
            sel.page.objs = sel.page.objs.filter((x) => x !== sel.obj);
            selected = null;
          } else measureText(sel.page, sel.obj);
          renderPageObjs(sel.page);
        }
        commit();
        syncProps();
      }

      function editNote(p: EdPage, o: Obj, isNew = false) {
        const v = views.get(p.key)!;
        const ta = h('textarea', { class: 'tk-textarea', rows: 4, placeholder: 'Write a comment…' }) as HTMLTextAreaElement;
        ta.value = o.text ?? '';
        const pop = h(
          'div',
          { class: 'pdfx-ed-pop', style: { left: `${Math.min(p.w * zoom - 250, (o.x + o.w) * zoom + 6)}px`, top: `${o.y * zoom}px` } },
          ta,
          h(
            'div',
            { class: 'tk-row', style: 'justify-content:flex-end' },
            button('Delete', { size: 'sm', variant: 'ghost', onClick: () => ((p.objs = p.objs.filter((x) => x !== o)), pop.remove(), renderPageObjs(p), commit()) }),
            button('Save', {
              size: 'sm',
              variant: 'primary',
              onClick: () => {
                o.text = ta.value;
                pop.remove();
                if (!o.text.trim() && isNew) p.objs = p.objs.filter((x) => x !== o);
                renderPageObjs(p);
                commit();
                setTool('select');
              },
            }),
          ),
        );
        pop.addEventListener('pointerdown', (e) => e.stopPropagation());
        v.el.append(pop);
        ta.focus();
      }

      // ---- page sidebar -------------------------------------------------------
      const side = h('div', { class: 'pdfx-ed-side', role: 'list', 'aria-label': 'Pages' });
      function renderSide() {
        if (!cfg.pageOps) return;
        setChildren(
          side,
          pages.map((p, i) => {
            const ref: PageRef = { key: p.key, src: p.index === null ? null : s, index: p.index ?? 0, rotation: p.rotation, blank: p.blank };
            const act = (ic: string, title: string, fn: () => void) =>
              h(
                'button',
                {
                  type: 'button',
                  title,
                  'aria-label': title,
                  onClick: (e: Event) => {
                    e.stopPropagation();
                    fn();
                  },
                },
                icon(ic),
              );
            return h(
              'div',
              { class: 'pdfx-ed-st', role: 'listitem', onClick: () => views.get(p.key)?.el.scrollIntoView({ behavior: 'smooth', block: 'start' }) },
              thumbImage(ref, 200),
              h(
                'div',
                { class: 'pdfx-stbar' },
                h('span', null, String(i + 1)),
                h(
                  'span',
                  { class: 'pdfx-stacts' },
                  act('rotate-cw', 'Rotate page', () => rotatePage(p)),
                  act('arrow-up', 'Move up', () => movePage(i, -1)),
                  act('arrow-down', 'Move down', () => movePage(i, 1)),
                  act('plus', 'Insert blank page after', () => insertBlank(i)),
                  act('trash', 'Delete page', () => deletePage(i)),
                ),
              ),
            );
          }),
        );
      }
      function rotatePage(p: EdPage) {
        // rotate objects with the page (clockwise 90)
        const W = p.w;
        for (const o of p.objs) {
          const cx = o.x + o.w / 2;
          const cy = o.y + o.h / 2;
          const ncx = p.h - cy;
          const ncy = cx;
          if (o.type === 'text' || o.type === 'image' || o.type === 'note' || o.type === 'mark') {
            o.x = ncx - o.w / 2;
            o.y = ncy - o.h / 2;
          } else {
            if (o.x1 !== undefined) {
              [o.x1, o.y1] = [p.h - o.y1!, o.x1];
              [o.x2, o.y2] = [p.h - o.y2!, o.x2!];
              fixLineBox(o);
            } else {
              if (o.pts) o.pts = o.pts.map((_, i, a) => (i % 2 === 0 ? p.h - a[i + 1] : a[i - 1]));
              [o.w, o.h] = [o.h, o.w];
              o.x = ncx - o.w / 2;
              o.y = ncy - o.h / 2;
            }
          }
        }
        p.rotation = (p.rotation + 90) % 360;
        [p.w, p.h] = [p.h, W];
        if (p.blank) p.blank = { width: p.blank.height, height: p.blank.width };
        commit();
        renderAll();
      }
      function movePage(i: number, d: number) {
        const j = i + d;
        if (j < 0 || j >= pages.length) return;
        [pages[i], pages[j]] = [pages[j], pages[i]];
        commit();
        renderAll();
      }
      function insertBlank(i: number) {
        const ref = pages[i];
        const size = ref ? { width: ref.w, height: ref.h } : { width: PAPER.A4[0], height: PAPER.A4[1] };
        pages.splice(i + 1, 0, { key: newKey(), index: null, rotation: 0, blank: size, w: size.width, h: size.height, objs: [] });
        commit();
        renderAll();
      }
      function deletePage(i: number) {
        if (pages.length <= 1) return toast('A PDF needs at least one page', 'error');
        if (pages[i].objs.length && !confirm('Delete this page and everything you added to it?')) return;
        pages.splice(i, 1);
        selected = null;
        commit();
        renderAll();
      }

      // ---- keyboard -----------------------------------------------------------
      const onKey = (e: KeyboardEvent) => {
        if (!root.isConnected || editing) return;
        const t = e.target as HTMLElement;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
        if (document.querySelector('dialog[open]')) return;
        const mod = e.ctrlKey || e.metaKey;
        if (mod && e.key.toLowerCase() === 'z') {
          e.preventDefault();
          (e.shiftKey ? redoBtn : undoBtn).click();
        } else if (mod && e.key.toLowerCase() === 'y') {
          e.preventDefault();
          redoBtn.click();
        } else if ((e.key === 'Delete' || e.key === 'Backspace') && selected) {
          e.preventDefault();
          deleteSelected();
        } else if (e.key === 'Escape') {
          select_(null);
          setTool('select');
        } else if (selected && e.key.startsWith('Arrow')) {
          e.preventDefault();
          const d = e.shiftKey ? 10 : 1;
          const dx = e.key === 'ArrowLeft' ? -d : e.key === 'ArrowRight' ? d : 0;
          const dy = e.key === 'ArrowUp' ? -d : e.key === 'ArrowDown' ? d : 0;
          const o = selected.obj;
          o.x += dx;
          o.y += dy;
          if (o.x1 !== undefined) ((o.x1 += dx), (o.y1! += dy), (o.x2! += dx), (o.y2! += dy));
          if (o.pts) o.pts = o.pts.map((v, i) => v + (i % 2 ? dy : dx));
          renderPageObjs(selected.page);
          commitSoon();
        } else if (mod && e.key.toLowerCase() === 'd' && selected) {
          e.preventDefault();
          const o = JSON.parse(JSON.stringify(selected.obj)) as Obj;
          o.id = oid();
          o.x += 12;
          o.y += 12;
          if (o.x1 !== undefined) ((o.x1 += 12), (o.y1! += 12), (o.x2! += 12), (o.y2! += 12));
          if (o.pts) o.pts = o.pts.map((v) => v + 12);
          selected.page.objs.push(o);
          select_({ page: selected.page, obj: o });
          commit();
        } else if (!mod && !e.altKey && KEYS[e.key.toLowerCase()] && cfg.tools.includes(KEYS[e.key.toLowerCase()]) ) {
          setTool(KEYS[e.key.toLowerCase()]);
        } else if (!mod && e.key.toLowerCase() === 'v') setTool('select');
      };
      document.addEventListener('keydown', onKey);

      // ---- export -------------------------------------------------------------
      const api: EditorApi = {
        src: s,
        pages,
        images,
        addObj,
        commit,
        refresh: () => renderAll(),
        async exportVector() {
          if (editing) finishEditText();
          const refs: PageRef[] = pages.map((p) => ({ key: p.key, src: p.index === null ? null : s, index: p.index ?? 0, rotation: p.rotation, blank: p.blank }));
          const doc = await assemble(refs);
          const pdfPages = doc.getPages();
          const cache = { fonts: new Map<string, PL.PDFFont>(), imgs: new Map<string, PL.PDFImage>() };
          for (let i = 0; i < pages.length; i++) if (pages[i].objs.length) await drawObjects(doc, pdfPages[i], pages[i], images, cache);
          return doc;
        },
      };
      const nameIn = h('input', { class: 'tk-input', value: outName(s.name, cfg.suffix), 'aria-label': 'File name', style: 'max-width:300px' }) as HTMLInputElement;
      const exportBtn = button(cfg.exportLabel, {
        variant: 'primary',
        size: 'lg',
        icon: 'download',
        onClick: () =>
          busy(exportBtn, async () => {
            setChildren(out);
            try {
              const doc = cfg.exportDoc ? await cfg.exportDoc(api) : await api.exportVector();
              await cfg.postProcess?.(doc, api);
              const blob = await saveLib(doc);
              let name = nameIn.value.trim() || outName(s.name, cfg.suffix);
              if (!/\.pdf$/i.test(name)) name += '.pdf';
              const nObjs = pages.reduce((a, p) => a + p.objs.length, 0);
              setChildren(out, resultPanel({ files: [{ name, blob }], message: `Saved ${plural(pages.length, 'page')}${nObjs ? ` with ${plural(nObjs, 'change')}` : ''}.`, stats: [{ label: 'Pages', value: pages.length }, { label: 'Size', value: formatBytes(blob.size) }] }));
              out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            } catch (e) {
              showError(out, e);
            }
          }, 'Saving…'),
      });

      const header = h(
        'div',
        { class: 'tk-file' },
        icon('file-text'),
        h('span', { class: 'tk-file-name' }, s.name),
        h('span', { class: 'tk-file-size' }, `${plural(s.pageCount, 'page')} · ${formatBytes(s.size)}`),
        button('Open another', { size: 'sm', variant: 'ghost', icon: 'folder-open', onClick: () => drop.click() }),
      );
      const bar = h('div', { class: 'pdfx-ed-bar' }, toolsRow, h('div', { class: 'tk-row between' }, props, sigChips), hintEl);
      setChildren(
        work,
        header,
        cfg.intro ?? null,
        cfg.extraPanel?.(api) ?? null,
        h('div', { class: `pdfx-ed${cfg.pageOps ? '' : ' nosb'}` }, cfg.pageOps ? side : null, h('div', { class: 'tk-col' }, bar, main)),
        h('div', { class: 'tk-row' }, exportBtn, h('label', { class: 'tk-row', style: 'gap:6px' }, icon('pen-line'), nameIn)),
      );
      renderSigChips();
      setTool(tool);
      syncUndo();
      requestAnimationFrame(() => fitWidth());
      const onResize = debounce(() => renderAll(), 200);
      window.addEventListener('resize', onResize);
      return () => {
        document.removeEventListener('keydown', onKey);
        window.removeEventListener('resize', onResize);
        io.disconnect();
      };
    }

    root.append(h('div', { class: 'tk' }, drop, work, out));
    return () => {
      cleanup?.();
      src?.destroy();
    };
  };
}

/** Ramer–Douglas–Peucker simplification of a flat point list. */
function simplify(pts: number[], eps: number): number[] {
  if (pts.length <= 6) return pts;
  const n = pts.length / 2;
  const keep = new Uint8Array(n);
  keep[0] = keep[n - 1] = 1;
  const stack: [number, number][] = [[0, n - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    let maxD = 0;
    let idx = -1;
    const ax = pts[a * 2],
      ay = pts[a * 2 + 1],
      bx = pts[b * 2],
      by = pts[b * 2 + 1];
    const len = Math.hypot(bx - ax, by - ay) || 1e-9;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((by - ay) * pts[i * 2] - (bx - ax) * pts[i * 2 + 1] + bx * ay - by * ax) / len;
      if (d > maxD) ((maxD = d), (idx = i));
    }
    if (maxD > eps && idx > 0) {
      keep[idx] = 1;
      stack.push([a, idx], [idx, b]);
    }
  }
  const out: number[] = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(pts[i * 2], pts[i * 2 + 1]);
  return out;
}

