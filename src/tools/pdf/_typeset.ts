/**
 * Tiny document typesetter: turns a block model (headings, paragraphs with styled runs, lists,
 * code, quotes, tables, images) into a paginated PDF with selectable text (jsPDF).
 * Unicode text (Latin, Greek, Cyrillic…) uses the bundled Liberation Sans font. Hindi and other
 * letters that font does not have are drawn as pictures (see _textpic.ts).
 */
import type { jsPDF } from 'jspdf';
import sansRegular from 'pdfjs-dist/standard_fonts/LiberationSans-Regular.ttf?url';
import sansBold from 'pdfjs-dist/standard_fonts/LiberationSans-Bold.ttf?url';
import sansItalic from 'pdfjs-dist/standard_fonts/LiberationSans-Italic.ttf?url';
import sansBoldItalic from 'pdfjs-dist/standard_fonts/LiberationSans-BoldItalic.ttf?url';
import { PAPER, mmToPt } from './_ui';
import { needsShaping, pictureText } from './_textpic';
import { graphemes } from '../documents/_docs-draw';

export interface Run {
  text: string;
  bold?: boolean;
  italic?: boolean;
  code?: boolean;
  link?: string;
  strike?: boolean;
  underline?: boolean;
  color?: string;
}
export type Align = 'left' | 'center' | 'right';
export type Block =
  | { t: 'h'; level: number; runs: Run[] }
  | { t: 'p'; runs: Run[]; align?: Align }
  | { t: 'list'; ordered: boolean; start?: number; items: Block[][] }
  | { t: 'code'; text: string }
  | { t: 'quote'; blocks: Block[] }
  | { t: 'hr' }
  | { t: 'table'; head: Run[][]; rows: Run[][][] }
  | { t: 'image'; src: string; w: number; h: number }
  | { t: 'pagebreak' };

export interface TypesetOptions {
  page?: string; // key of PAPER
  landscape?: boolean;
  marginMm?: number;
  fontSize?: number;
  lineHeight?: number;
  family?: 'sans' | 'serif' | 'mono';
  pageNumbers?: boolean;
  title?: string;
  headingColor?: string;
  accent?: string;
}

let fontCache: Promise<Record<string, string>> | null = null;
function b64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
async function loadFonts() {
  fontCache ??= Promise.all(
    [sansRegular, sansBold, sansItalic, sansBoldItalic].map((u) =>
      fetch(u)
        .then((r) => r.arrayBuffer())
        .then(b64),
    ),
  ).then(([r, b, i, bi]) => ({ normal: r, bold: b, italic: i, bolditalic: bi }));
  return fontCache;
}

/** True when the text needs the bundled font: more than Latin-1, apart from letters that become pictures anyway. */
export const needsUnicode = (s: string) => /[^\u0000-ÿ–—‘’“”•…€₹\u0590-\u08ff\u0900-\u0dff\u0e00-\u109f\u1780-\u17ff\u200b-\u200f]/.test(s);

function blocksText(blocks: Block[]): string {
  let s = '';
  const runs = (r: Run[]) => r.map((x) => x.text).join('');
  for (const b of blocks) {
    if (b.t === 'h' || b.t === 'p') s += runs(b.runs);
    else if (b.t === 'list') for (const it of b.items) s += blocksText(it);
    else if (b.t === 'code') s += b.text;
    else if (b.t === 'quote') s += blocksText(b.blocks);
    else if (b.t === 'table') s += [...b.head, ...b.rows.flat()].map(runs).join('');
  }
  return s;
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt((hex || '#000').replace('#', '').padEnd(6, '0').slice(0, 6), 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export async function typeset(blocks: Block[], o: TypesetOptions = {}): Promise<Blob> {
  const { jsPDF } = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');
  let [W, H] = PAPER[o.page ?? 'A4'] ?? PAPER.A4;
  if (o.landscape) [W, H] = [H, W];
  const doc: jsPDF = new jsPDF({ unit: 'pt', format: [W, H], orientation: o.landscape ? 'landscape' : 'portrait', compress: true });
  const all = blocksText(blocks);
  const unicode = needsUnicode(all);
  let body = o.family === 'serif' ? 'times' : o.family === 'mono' ? 'courier' : 'helvetica';
  let mono = 'courier';
  if (unicode) {
    const f = await loadFonts();
    for (const [style, data] of Object.entries(f)) {
      doc.addFileToVFS(`LiberationSans-${style}.ttf`, data);
      doc.addFont(`LiberationSans-${style}.ttf`, 'LiberationSans', style);
    }
    body = 'LiberationSans';
    mono = 'LiberationSans';
  }
  await pictureText(doc, all);
  if (o.title) doc.setProperties({ title: o.title });
  const M = mmToPt(o.marginMm ?? 20);
  const base = o.fontSize ?? 11;
  const LH = o.lineHeight ?? 1.45;
  const left = M;
  const right = W - M;
  const top = M;
  const bottom = H - M - (o.pageNumbers ? 14 : 0);
  let y = top;
  const accent = hexToRgb(o.accent ?? '#4f46e5');
  const headColor = hexToRgb(o.headingColor ?? '#111827');

  const style = (r: Run) => (r.bold && r.italic ? 'bolditalic' : r.bold ? 'bold' : r.italic ? 'italic' : 'normal');
  const setRunFont = (r: Run, size: number) => {
    doc.setFont(r.code ? mono : body, r.code && !unicode ? (r.bold ? 'bold' : 'normal') : style(r));
    doc.setFontSize(r.code ? size * 0.92 : size);
  };
  const newPage = () => {
    doc.addPage([W, H], o.landscape ? 'landscape' : 'portrait');
    y = top;
  };
  const ensure = (h: number) => {
    if (y + h > bottom && y > top + 1) newPage();
  };

  /** Lay out styled runs within [x0, x1], starting at the current y. */
  function writeRuns(runs: Run[], size: number, x0: number, x1: number, opts: { color?: [number, number, number]; align?: Align; lh?: number } = {}) {
    const lh = size * (opts.lh ?? LH);
    type Tok = { text: string; run: Run; w: number; space: boolean; br?: boolean };
    const toks: Tok[] = [];
    for (const r of runs) {
      const parts = r.text.split(/(\n|[ \t]+)/);
      for (const p of parts) {
        if (!p) continue;
        if (p === '\n') {
          toks.push({ text: '', run: r, w: 0, space: false, br: true });
          continue;
        }
        setRunFont(r, size);
        const isSpace = /^[ \t]+$/.test(p);
        const t = isSpace && !r.code ? ' ' : p.replace(/\t/g, '    ');
        toks.push({ text: t, run: r, w: doc.getTextWidth(t), space: isSpace });
      }
    }
    const width = x1 - x0;
    const lines: Tok[][] = [];
    let line: Tok[] = [];
    let lw = 0;
    const flush = () => {
      while (line.length && line[line.length - 1].space) lw -= line.pop()!.w;
      lines.push(line);
      line = [];
      lw = 0;
    };
    for (const t of toks) {
      if (t.br) {
        flush();
        continue;
      }
      if (t.space && !line.length) continue;
      if (lw + t.w > width && line.length && !t.space) flush();
      if (t.w > width) {
        // break very long words by characters
        setRunFont(t.run, size);
        let chunk = '';
        for (const ch of graphemes(t.text)) {
          const cw = doc.getTextWidth(chunk + ch);
          if (cw > width - lw && chunk) {
            line.push({ ...t, text: chunk, w: doc.getTextWidth(chunk) });
            flush();
            chunk = ch;
          } else chunk += ch;
        }
        if (chunk) {
          const cw = doc.getTextWidth(chunk);
          line.push({ ...t, text: chunk, w: cw });
          lw += cw;
        }
        continue;
      }
      line.push(t);
      lw += t.w;
    }
    if (line.length || !lines.length) flush();
    for (let ln of lines) {
      if (ln.some((t) => needsShaping(t.text))) {
        // Join the words of a Hindi or Arabic line: one picture per line, and right-to-left words stay in order.
        ln = ln.reduce<Tok[]>((a, t) => {
          const prev = a[a.length - 1];
          if (prev?.run === t.run) prev.text += t.text;
          else a.push({ ...t });
          return a;
        }, []);
        for (const t of ln) {
          setRunFont(t.run, size);
          t.w = doc.getTextWidth(t.text);
          t.space = !t.text.trim();
        }
      }
      ensure(lh);
      const total = ln.reduce((a, t) => a + t.w, 0);
      let x = opts.align === 'center' ? x0 + (width - total) / 2 : opts.align === 'right' ? x1 - total : x0;
      const baseline = y + size * 0.78 + (lh - size) / 2;
      for (const t of ln) {
        setRunFont(t.run, size);
        const col = t.run.link ? accent : t.run.color ? hexToRgb(t.run.color) : opts.color ?? [17, 24, 39];
        if (t.run.code && !t.space) {
          doc.setFillColor(238, 238, 243);
          doc.rect(x - 1, baseline - size * 0.82, t.w + 2, size * 1.06, 'F');
        }
        doc.setTextColor(col[0], col[1], col[2]);
        if (t.text.trim()) doc.text(t.text, x, baseline);
        if (t.run.link && t.text.trim()) doc.link(x, baseline - size * 0.8, t.w, size, { url: t.run.link });
        if (t.run.underline || t.run.link || t.run.strike) {
          doc.setDrawColor(col[0], col[1], col[2]);
          doc.setLineWidth(size / 16);
          const ly = t.run.strike ? baseline - size * 0.3 : baseline + size * 0.12;
          if (t.text.trim() || (t.space && (t.run.underline || t.run.link))) doc.line(x, ly, x + t.w, ly);
        }
        x += t.w;
      }
      y += lh;
    }
  }

  const H_SIZES = [2.1, 1.65, 1.35, 1.15, 1.0, 0.95];
  function drawBlocks(list: Block[], x0: number, x1: number, depth: number) {
    for (const b of list) {
      switch (b.t) {
        case 'h': {
          const size = base * (H_SIZES[b.level - 1] ?? 1);
          ensure(size * 3);
          y += size * (b.level <= 2 ? 0.9 : 0.6);
          writeRuns(b.runs.map((r) => ({ ...r, bold: true })), size, x0, x1, { color: headColor, lh: 1.25 });
          if (b.level === 1) {
            doc.setDrawColor(220, 220, 228);
            doc.setLineWidth(0.8);
            doc.line(x0, y + 2, x1, y + 2);
            y += 6;
          }
          y += size * 0.35;
          break;
        }
        case 'p':
          writeRuns(b.runs, base, x0, x1, { align: b.align });
          y += base * 0.6;
          break;
        case 'list': {
          let n = b.start ?? 1;
          for (const item of b.items) {
            const marker = b.ordered ? `${n++}.` : depth % 2 ? '◦' : '•';
            const indent = base * 1.6;
            ensure(base * LH);
            doc.setFont(body, 'normal');
            doc.setFontSize(base);
            doc.setTextColor(60, 60, 70);
            const markerText = unicode || b.ordered ? marker : depth % 2 ? '-' : '•';
            const mw = doc.getTextWidth(markerText);
            doc.text(markerText, x0 + indent - mw - 5, y + base * 0.78 + (base * LH - base) / 2);
            const before = y;
            drawBlocks(item, x0 + indent, x1, depth + 1);
            if (y === before) y += base * LH;
            y -= base * 0.45;
          }
          y += base * 0.5;
          break;
        }
        case 'code': {
          const size = base * 0.88;
          const lines = b.text.replace(/\n$/, '').split('\n');
          const k = LH - 0.1; // code sits a little closer than text
          const lh = size * k;
          y += 2;
          for (let i = 0; i < lines.length; i++) {
            ensure(lh);
            doc.setFillColor(245, 245, 248);
            doc.rect(x0, y, x1 - x0, lh + (i === lines.length - 1 ? 6 : 0) + (i === 0 ? 4 : 0), 'F');
            if (i === 0) y += 4;
            writeRuns([{ text: lines[i] || ' ', code: true }], size, x0 + 8, x1 - 8, { lh: k, color: [40, 40, 50] });
          }
          y += base * 0.9;
          break;
        }
        case 'quote': {
          const startY = y;
          const startPage = doc.getNumberOfPages();
          drawBlocks(
            b.blocks.map((x) => (x.t === 'p' ? { ...x, runs: x.runs.map((r) => ({ ...r, italic: !r.code, color: r.color ?? '#4b5563' })) } : x)),
            x0 + 14,
            x1,
            depth,
          );
          doc.setDrawColor(accent[0], accent[1], accent[2]);
          doc.setLineWidth(2.5);
          if (doc.getNumberOfPages() === startPage) doc.line(x0 + 3, startY, x0 + 3, y - base * 0.5);
          break;
        }
        case 'hr':
          ensure(base);
          y += base * 0.5;
          doc.setDrawColor(210, 210, 218);
          doc.setLineWidth(0.8);
          doc.line(x0, y, x1, y);
          y += base * 0.9;
          break;
        case 'table': {
          const txt = (cell: Run[]) => cell.map((r) => r.text).join('');
          autoTable(doc as any, {
            head: b.head.length ? [b.head.map(txt)] : undefined,
            body: b.rows.map((r) => r.map(txt)),
            startY: y + 4,
            margin: { left: x0, right: W - x1, top, bottom: H - bottom },
            theme: 'grid',
            styles: { font: body, fontSize: base * 0.86, cellPadding: 4, lineColor: [215, 215, 225], lineWidth: 0.5, textColor: [30, 30, 40], overflow: 'linebreak' },
            headStyles: { fillColor: [243, 243, 248], textColor: [20, 20, 30], fontStyle: unicode ? 'bold' : 'bold' },
          } as any);
          y = ((doc as any).lastAutoTable?.finalY ?? y) + base * 0.9;
          break;
        }
        case 'image': {
          const maxW = x1 - x0;
          let w = Math.min(maxW, b.w * 0.75);
          let hh = (w * b.h) / b.w;
          const maxH = bottom - top;
          if (hh > maxH) {
            hh = maxH;
            w = (hh * b.w) / b.h;
          }
          ensure(hh);
          try {
            const fmt = /^data:image\/jpe?g/i.test(b.src) ? 'JPEG' : 'PNG';
            doc.addImage(b.src, fmt, x0, y, w, hh);
          } catch {
            /* unsupported image */
          }
          y += hh + base * 0.7;
          break;
        }
        case 'pagebreak':
          newPage();
          break;
      }
    }
  }
  drawBlocks(blocks, left, right, 0);
  if (o.pageNumbers) {
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      doc.setPage(i);
      doc.setFont(body, 'normal');
      doc.setFontSize(9);
      doc.setTextColor(120, 120, 130);
      const t = `${i} / ${n}`;
      doc.text(t, W / 2 - doc.getTextWidth(t) / 2, H - M / 2);
    }
  }
  return doc.output('blob');
}

// ---------------------------------------------------------------------------
// HTML DOM -> blocks
// ---------------------------------------------------------------------------
/** Convert sanitized HTML (as a DOM tree) into blocks. Images must be data: or blob: URLs. */
export async function htmlToBlocks(root: Element): Promise<Block[]> {
  const blocks: Block[] = [];
  const inline = (node: Node, st: Omit<Run, 'text'>, out: Run[]) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const t = (node.textContent ?? '').replace(/\s+/g, ' ');
      if (t) out.push({ ...st, text: t });
      return;
    }
    if (!(node instanceof Element)) return;
    const tag = node.tagName.toLowerCase();
    const s = { ...st };
    if (tag === 'br') return void out.push({ ...st, text: '\n' });
    if (tag === 'b' || tag === 'strong') s.bold = true;
    if (tag === 'i' || tag === 'em' || tag === 'cite') s.italic = true;
    if (tag === 'u' || tag === 'ins') s.underline = true;
    if (tag === 's' || tag === 'del' || tag === 'strike') s.strike = true;
    if (tag === 'code' || tag === 'kbd' || tag === 'samp') s.code = true;
    if (tag === 'a' && node.getAttribute('href') && /^(https?:|mailto:)/i.test(node.getAttribute('href')!)) s.link = node.getAttribute('href')!;
    const fw = (node as HTMLElement).style?.fontWeight;
    if (fw === 'bold' || Number(fw) >= 600) s.bold = true;
    if ((node as HTMLElement).style?.fontStyle === 'italic') s.italic = true;
    for (const c of node.childNodes) inline(c, s, out);
  };
  const trimRuns = (runs: Run[]) => {
    while (runs.length && !runs[0].text.trim() && runs[0].text !== '\n') runs.shift();
    while (runs.length && !runs[runs.length - 1].text.trim()) runs.pop();
    if (runs[0]) runs[0] = { ...runs[0], text: runs[0].text.replace(/^\s+/, '') };
    if (runs.length) runs[runs.length - 1] = { ...runs[runs.length - 1], text: runs[runs.length - 1].text.replace(/\s+$/, '') };
    return runs;
  };
  const BLOCK = new Set(['p', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'pre', 'blockquote', 'hr', 'table', 'img', 'section', 'article', 'header', 'footer', 'main', 'figure', 'li', 'dl', 'dt', 'dd', 'figcaption', 'nav', 'aside']);

  async function walk(el: Element, out: Block[]) {
    let pending: Run[] = [];
    const flushP = (align?: Align) => {
      const runs = trimRuns(pending);
      if (runs.length) out.push({ t: 'p', runs, align });
      pending = [];
    };
    for (const node of el.childNodes) {
      if (!(node instanceof Element)) {
        inline(node, {}, pending);
        continue;
      }
      const tag = node.tagName.toLowerCase();
      if (!BLOCK.has(tag)) {
        if (tag === 'style' || tag === 'script' || tag === 'head' || tag === 'title') continue;
        inline(node, {}, pending);
        continue;
      }
      flushP();
      const align = (((node as HTMLElement).style?.textAlign || node.getAttribute('align') || '') as string).toLowerCase();
      const al: Align | undefined = align === 'center' ? 'center' : align === 'right' ? 'right' : undefined;
      if (/^h[1-6]$/.test(tag)) {
        const runs: Run[] = [];
        inline(node, {}, runs);
        if (trimRuns(runs).length) out.push({ t: 'h', level: Number(tag[1]), runs });
      } else if (tag === 'p' || tag === 'dt' || tag === 'dd' || tag === 'figcaption') {
        const hasBlock = [...node.children].some((c) => BLOCK.has(c.tagName.toLowerCase()) && c.tagName.toLowerCase() !== 'img');
        if (hasBlock) await walk(node, out);
        else {
          const runs: Run[] = [];
          for (const c of node.childNodes) {
            if (c instanceof Element && c.tagName.toLowerCase() === 'img') {
              const r = trimRuns([...runs]);
              if (r.length) out.push({ t: 'p', runs: r, align: al });
              runs.length = 0;
              const im = await imgBlock(c as HTMLImageElement);
              if (im) out.push(im);
            } else inline(c, tag === 'dt' ? { bold: true } : {}, runs);
          }
          const r = trimRuns(runs);
          if (r.length) out.push({ t: 'p', runs: r, align: al });
        }
      } else if (tag === 'ul' || tag === 'ol') {
        const items: Block[][] = [];
        for (const li of node.children) {
          if (li.tagName.toLowerCase() !== 'li') continue;
          const ib: Block[] = [];
          await walk(li, ib);
          items.push(ib.length ? ib : [{ t: 'p', runs: [{ text: '' }] }]);
        }
        out.push({ t: 'list', ordered: tag === 'ol', start: Number(node.getAttribute('start')) || 1, items });
      } else if (tag === 'pre') {
        out.push({ t: 'code', text: node.textContent ?? '' });
      } else if (tag === 'blockquote') {
        const ib: Block[] = [];
        await walk(node, ib);
        out.push({ t: 'quote', blocks: ib });
      } else if (tag === 'hr') out.push({ t: 'hr' });
      else if (tag === 'img') {
        const im = await imgBlock(node as HTMLImageElement);
        if (im) out.push(im);
      } else if (tag === 'table') {
        const rows = [...node.querySelectorAll('tr')];
        const cell = (c: Element) => {
          const r: Run[] = [];
          inline(c, {}, r);
          return trimRuns(r);
        };
        let head: Run[][] = [];
        let bodyRows = rows;
        const first = rows[0];
        if (first && (first.parentElement?.tagName.toLowerCase() === 'thead' || [...first.children].every((c) => c.tagName.toLowerCase() === 'th'))) {
          head = [...first.children].map(cell);
          bodyRows = rows.slice(1);
        }
        out.push({ t: 'table', head, rows: bodyRows.map((r) => [...r.children].map(cell)) });
      } else {
        await walk(node, out);
      }
    }
    flushP();
  }
  await walk(root, blocks);
  return blocks;
}

async function imgBlock(img: HTMLImageElement): Promise<Block | null> {
  const src = img.getAttribute('src') ?? '';
  if (!/^(data:image\/|blob:)/i.test(src)) return null;
  try {
    const el = new Image();
    el.src = src;
    await el.decode();
    // normalise to PNG/JPEG data URL
    let data = src;
    if (!/^data:image\/(png|jpe?g)/i.test(src)) {
      const c = document.createElement('canvas');
      c.width = el.naturalWidth;
      c.height = el.naturalHeight;
      c.getContext('2d')!.drawImage(el, 0, 0);
      data = c.toDataURL('image/png');
    }
    return { t: 'image', src: data, w: el.naturalWidth, h: el.naturalHeight };
  } catch {
    return null;
  }
}

/** Print HTML using the browser (vector text, any script) through a hidden iframe. */
export function printHtml(html: string, title = 'document') {
  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-same-origin allow-modals');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0';
  document.body.append(frame);
  const doc = frame.contentDocument!;
  doc.open();
  doc.write(html.replace(/<title>.*?<\/title>/i, `<title>${title.replace(/[<>&]/g, '')}</title>`));
  doc.close();
  const go = () => {
    try {
      frame.contentWindow!.focus();
      frame.contentWindow!.print();
    } finally {
      setTimeout(() => frame.remove(), 60_000);
    }
  };
  if (doc.readyState === 'complete') setTimeout(go, 300);
  else frame.addEventListener('load', () => setTimeout(go, 300));
}

/** Basic print stylesheet for HTML documents. */
export function docCss(o: { family?: string; size?: number; margin?: number; page?: string; landscape?: boolean } = {}) {
  const fam = o.family === 'serif' ? "Georgia, 'Times New Roman', serif" : o.family === 'mono' ? "'Courier New', monospace" : "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
  return `
@page { size: ${o.page ?? 'A4'} ${o.landscape ? 'landscape' : 'portrait'}; margin: ${o.margin ?? 20}mm; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { font-family: ${fam}; font-size: ${o.size ?? 11}pt; line-height: 1.5; color: #111827; margin: 0; padding: 12px; overflow-wrap: break-word; }
@media print { body { padding: 0; } }
h1,h2,h3,h4 { line-height: 1.25; color: #0f172a; break-after: avoid; }
h1 { font-size: 2em; border-bottom: 1px solid #e5e7eb; padding-bottom: .2em; }
img { max-width: 100%; height: auto; }
pre { background: #f5f5f8; padding: 10px 12px; border-radius: 6px; white-space: pre-wrap; font-size: .88em; }
code { background: #eeeef3; padding: .1em .3em; border-radius: 4px; font-size: .92em; }
pre code { background: none; padding: 0; }
blockquote { border-left: 3px solid #6366f1; margin: 0 0 1em; padding: .2em 1em; color: #4b5563; }
table { border-collapse: collapse; width: 100%; margin: 1em 0; font-size: .92em; }
th, td { border: 1px solid #d7d7e1; padding: 5px 8px; text-align: left; vertical-align: top; }
th { background: #f3f3f8; }
tr { break-inside: avoid; }
a { color: #4f46e5; }
hr { border: 0; border-top: 1px solid #d2d2da; margin: 1.5em 0; }
`;
}

/** Register the bundled Unicode font on a jsPDF document; returns its family name. */
export async function useUnicodeFont(doc: jsPDF): Promise<string> {
  const f = await loadFonts();
  for (const [style, data] of Object.entries(f)) {
    doc.addFileToVFS(`LiberationSans-${style}.ttf`, data);
    doc.addFont(`LiberationSans-${style}.ttf`, 'LiberationSans', style);
  }
  return 'LiberationSans';
}
