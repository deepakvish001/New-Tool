/**
 * PowerPoint (.pptx) to PDF. Parses the slide XML (JSZip + DOMParser) and lays out text boxes,
 * pictures, basic shapes, tables and backgrounds with jsPDF. Animations, charts, SmartArt and
 * exotic shapes are not reproduced.
 */
import type { ToolMount } from '../types';
import { h, stack, panel, dropzone, button, setChildren, busy, formatBytes, icon, notice, baseName } from '../../lib/ui';
import type { jsPDF } from 'jspdf';
import { useUnicodeFont, needsUnicode } from './_typeset';
import { needsShaping, pictureText } from './_textpic';
import { openPdfjs, renderPage } from './_pdfjs';
import { resultPanel, showError, plural, injectCss } from './_ui';

const EMU = 12700; // EMU per point
type Xml = Element;
const kids = (el: Element | null | undefined, tag: string): Element[] => (el ? [...el.children].filter((c) => c.tagName === tag) : []);
const kid = (el: Element | null | undefined, tag: string): Element | null => kids(el, tag)[0] ?? null;
const desc = (el: Element | null | undefined, tag: string): Element | null => (el ? el.getElementsByTagName(tag)[0] ?? null : null);
const num = (v: string | null | undefined, d = 0) => (v == null || v === '' ? d : Number(v));

interface Ctx {
  zip: any;
  theme: Record<string, string>;
  doc: jsPDF;
  font: string;
  images: Map<string, { data: string; w: number; h: number } | null>;
}

function parse(xml: string): Document {
  return new DOMParser().parseFromString(xml, 'application/xml');
}

async function readXml(zip: any, path: string): Promise<Document | null> {
  const f = zip.file(path);
  return f ? parse(await f.async('string')) : null;
}

function relsPath(path: string) {
  const i = path.lastIndexOf('/');
  return `${path.slice(0, i)}/_rels/${path.slice(i + 1)}.rels`;
}
function resolve(base: string, target: string) {
  if (target.startsWith('/')) return target.slice(1);
  const parts = base.split('/').slice(0, -1);
  for (const seg of target.split('/')) {
    if (seg === '..') parts.pop();
    else if (seg !== '.') parts.push(seg);
  }
  return parts.join('/');
}
async function rels(zip: any, path: string): Promise<Map<string, string>> {
  const d = await readXml(zip, relsPath(path));
  const m = new Map<string, string>();
  if (d) for (const r of d.getElementsByTagName('Relationship')) m.set(r.getAttribute('Id')!, resolve(path, r.getAttribute('Target')!));
  return m;
}

/** Resolve a fill/colour element (solidFill etc.) to #rrggbb. */
function color(el: Element | null, theme: Record<string, string>): string | null {
  if (!el) return null;
  const c = el.tagName === 'a:solidFill' ? el.firstElementChild : el;
  if (!c) return null;
  let hex: string | null = null;
  if (c.tagName === 'a:srgbClr') hex = c.getAttribute('val');
  else if (c.tagName === 'a:schemeClr') {
    const v = c.getAttribute('val')!;
    const map: Record<string, string> = { bg1: 'lt1', tx1: 'dk1', bg2: 'lt2', tx2: 'dk2' };
    hex = theme[map[v] ?? v] ?? null;
  } else if (c.tagName === 'a:sysClr') hex = c.getAttribute('lastClr') ?? (c.getAttribute('val') === 'window' ? 'FFFFFF' : '000000');
  else if (c.tagName === 'a:prstClr') hex = ({ black: '000000', white: 'FFFFFF', red: 'FF0000', blue: '0000FF', green: '008000' } as Record<string, string>)[c.getAttribute('val') ?? ''] ?? '000000';
  if (!hex) return null;
  let [r, g, b] = [0, 2, 4].map((i) => parseInt(hex!.slice(i, i + 2), 16));
  // lumMod / lumOff / tint / shade (approximate)
  for (const m of c.children) {
    const v = num(m.getAttribute('val')) / 100000;
    if (m.tagName === 'a:lumMod') [r, g, b] = [r, g, b].map((x) => x * v);
    else if (m.tagName === 'a:lumOff') [r, g, b] = [r, g, b].map((x) => x + 255 * v);
    else if (m.tagName === 'a:tint') [r, g, b] = [r, g, b].map((x) => x + (255 - x) * (1 - v));
    else if (m.tagName === 'a:shade') [r, g, b] = [r, g, b].map((x) => x * v);
  }
  return '#' + [r, g, b].map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
}
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];

interface Frame {
  x: number;
  y: number;
  w: number;
  h: number;
}
function xfrm(spPr: Element | null): Frame | null {
  const x = desc(spPr, 'a:xfrm');
  const off = kid(x, 'a:off');
  const ext = kid(x, 'a:ext');
  if (!off || !ext) return null;
  return { x: num(off.getAttribute('x')) / EMU, y: num(off.getAttribute('y')) / EMU, w: num(ext.getAttribute('cx')) / EMU, h: num(ext.getAttribute('cy')) / EMU };
}

/** Placeholder lookup in layout / master by type and idx. */
function findPh(docs: (Document | null)[], ph: Element | null): Element | null {
  if (!ph) return null;
  const type = ph.getAttribute('type') ?? 'obj';
  const idx = ph.getAttribute('idx');
  for (const d of docs) {
    if (!d) continue;
    for (const sp of d.getElementsByTagName('p:sp')) {
      const p2 = desc(sp, 'p:ph');
      if (!p2) continue;
      const t2 = p2.getAttribute('type') ?? 'body';
      const match = (idx && p2.getAttribute('idx') === idx) || t2 === type || (type === 'ctrTitle' && t2 === 'title') || (type === 'subTitle' && t2 === 'body') || (type === 'obj' && t2 === 'body');
      // only useful if it defines a position; otherwise keep looking (layout -> master)
      if (match && xfrm(kid(sp, 'p:spPr'))) return sp;
    }
  }
  return null;
}

/** Default font size of a placeholder from layout/master list styles or the master text styles. */
function phSize(docs: (Document | null)[], ph: Element | null, lvl: number): number | null {
  if (!ph) return null;
  const type = ph.getAttribute('type') ?? 'obj';
  const idx = ph.getAttribute('idx');
  for (const d of docs) {
    if (!d) continue;
    for (const sp of d.getElementsByTagName('p:sp')) {
      const p2 = desc(sp, 'p:ph');
      if (!p2) continue;
      const t2 = p2.getAttribute('type') ?? 'obj';
      const match = (idx && p2.getAttribute('idx') === idx) || t2 === type || (type === 'ctrTitle' && t2 === 'title') || (type === 'subTitle' && t2 === 'body') || (type === 'obj' && t2 === 'body');
      if (!match) continue;
      const sz = desc(desc(desc(sp, 'a:lstStyle'), `a:lvl${lvl + 1}pPr`), 'a:defRPr')?.getAttribute('sz');
      if (sz) return Number(sz) / 100;
    }
  }
  const master = docs[docs.length - 1];
  const ts = master?.getElementsByTagName('p:txStyles')[0];
  if (ts) {
    const st = type === 'title' || type === 'ctrTitle' ? 'p:titleStyle' : type === 'body' || type === 'obj' || type === 'subTitle' ? 'p:bodyStyle' : 'p:otherStyle';
    const sz = desc(desc(kid(ts, st), `a:lvl${lvl + 1}pPr`), 'a:defRPr')?.getAttribute('sz');
    if (sz) return Number(sz) / 100;
  }
  return null;
}

async function image(ctx: Ctx, path: string) {
  if (ctx.images.has(path)) return ctx.images.get(path)!;
  let res: { data: string; w: number; h: number } | null = null;
  try {
    const f = ctx.zip.file(path);
    if (f && !/\.(emf|wmf|tiff?)$/i.test(path)) {
      const blob = new Blob([await f.async('uint8array')], { type: /\.svg$/i.test(path) ? 'image/svg+xml' : '' });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.src = url;
      await img.decode();
      const c = document.createElement('canvas');
      const scale = Math.min(1, 2000 / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      c.width = Math.max(1, Math.round((img.naturalWidth || 400) * scale));
      c.height = Math.max(1, Math.round((img.naturalHeight || 300) * scale));
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      const jpg = /\.jpe?g$/i.test(path);
      res = { data: c.toDataURL(jpg ? 'image/jpeg' : 'image/png', 0.9), w: c.width, h: c.height };
    }
  } catch {
    res = null;
  }
  ctx.images.set(path, res);
  return res;
}

function defaultSize(phType: string | null): number {
  if (phType === 'title' || phType === 'ctrTitle') return 36;
  if (phType === 'subTitle') return 22;
  if (phType === 'body' || phType === 'obj') return 20;
  if (phType === 'sldNum' || phType === 'dt' || phType === 'ftr') return 11;
  return 18;
}

function drawText(ctx: Ctx, txBody: Element, f: Frame, phType: string | null, fallbackColor: string, defSize?: (lvl: number) => number | null) {
  const { doc } = ctx;
  const bodyPr = kid(txBody, 'a:bodyPr');
  const lIns = num(bodyPr?.getAttribute('lIns'), 91440) / EMU;
  const rIns = num(bodyPr?.getAttribute('rIns'), 91440) / EMU;
  const tIns = num(bodyPr?.getAttribute('tIns'), 45720) / EMU;
  const bIns = num(bodyPr?.getAttribute('bIns'), 45720) / EMU;
  const anchor = bodyPr?.getAttribute('anchor') ?? (phType === 'title' || phType === 'ctrTitle' ? 'ctr' : 't');
  const scale = num(desc(bodyPr, 'a:normAutofit')?.getAttribute('fontScale'), 100000) / 100000;
  const width = Math.max(10, f.w - lIns - rIns);
  type Line = { segs: { text: string; size: number; bold: boolean; italic: boolean; color: string; w: number }[]; align: string; size: number; indent: number; bullet: string };
  const lines: Line[] = [];
  for (const p of kids(txBody, 'a:p')) {
    const pPr = kid(p, 'a:pPr');
    const algn = pPr?.getAttribute('algn') ?? (phType === 'ctrTitle' || phType === 'subTitle' ? 'ctr' : 'l');
    const lvl = num(pPr?.getAttribute('lvl'));
    const buChar = kid(pPr, 'a:buChar')?.getAttribute('char');
    const isBody = phType === 'body' || phType === 'obj';
    const bullet = kid(pPr, 'a:buNone') ? '' : buChar ? '•' : isBody ? '•' : '';
    const runs: { text: string; size: number; bold: boolean; italic: boolean; color: string }[] = [];
    const endSize = num(kid(p, 'a:endParaRPr')?.getAttribute('sz'), 0) / 100;
    for (const r of p.children) {
      if (r.tagName !== 'a:r' && r.tagName !== 'a:br' && r.tagName !== 'a:fld') continue;
      const rPr = kid(r, 'a:rPr');
      const size = (num(rPr?.getAttribute('sz'), 0) / 100 || endSize || defSize?.(lvl) || defaultSize(phType) - lvl * 2) * scale;
      const bold = rPr?.getAttribute('b') === '1';
      const italic = rPr?.getAttribute('i') === '1';
      const col = color(kid(rPr, 'a:solidFill'), ctx.theme) ?? fallbackColor;
      if (r.tagName === 'a:br') runs.push({ text: '\n', size, bold, italic, color: col });
      else runs.push({ text: kid(r, 'a:t')?.textContent ?? '', size, bold, italic, color: col });
    }
    const pSize = runs[0]?.size ?? (endSize || defSize?.(lvl) || defaultSize(phType)) * scale;
    const indent = lvl * 18 + (bullet ? pSize * 0.9 : 0);
    // word wrap
    let cur: Line = { segs: [], align: algn, size: pSize, indent, bullet };
    let curW = 0;
    const push = () => {
      lines.push(cur);
      cur = { segs: [], align: algn, size: pSize, indent, bullet: '' };
      curW = 0;
    };
    if (!runs.length || runs.every((r) => !r.text)) {
      lines.push({ segs: [], align: algn, size: pSize, indent, bullet: '' });
      continue;
    }
    for (const r of runs) {
      if (r.text === '\n') {
        push();
        continue;
      }
      for (const word of r.text.split(/(\s+)/)) {
        if (!word) continue;
        doc.setFont(ctx.font, r.bold && r.italic ? 'bolditalic' : r.bold ? 'bold' : r.italic ? 'italic' : 'normal');
        doc.setFontSize(r.size);
        const w = doc.getTextWidth(word);
        if (curW + w > width - indent && cur.segs.length && !/^\s+$/.test(word)) push();
        if (!cur.segs.length && /^\s+$/.test(word)) continue;
        cur.segs.push({ ...r, text: word, w });
        cur.size = Math.max(cur.size, r.size);
        curW += w;
      }
    }
    push();
  }
  const lh = (l: Line) => l.size * 1.2;
  const total = lines.reduce((a, l) => a + lh(l), 0);
  let y = f.y + tIns;
  const inner = f.h - tIns - bIns;
  if (anchor === 'ctr') y = f.y + tIns + (inner - total) / 2;
  else if (anchor === 'b') y = f.y + f.h - bIns - total;
  for (const l of lines) {
    if (l.segs.some((s) => needsShaping(s.text))) {
      // Join the words of a Hindi or Arabic line: fewer pictures, and right-to-left words stay in order.
      l.segs = l.segs.reduce<Line['segs']>((a, s) => {
        const p = a[a.length - 1];
        if (p && p.size === s.size && p.bold === s.bold && p.italic === s.italic && p.color === s.color) a[a.length - 1] = { ...p, text: p.text + s.text, w: p.w + s.w };
        else a.push(s);
        return a;
      }, []);
    }
    const lineW = l.segs.reduce((a, s) => a + s.w, 0);
    let x = f.x + lIns + l.indent;
    if (l.align === 'ctr') x = f.x + lIns + (width - lineW) / 2;
    else if (l.align === 'r') x = f.x + f.w - rIns - lineW;
    const base = y + l.size * 0.95;
    if (l.bullet && l.segs.length) {
      doc.setFont(ctx.font, 'normal');
      doc.setFontSize(l.size);
      const c = rgb(l.segs[0].color);
      doc.setTextColor(c[0], c[1], c[2]);
      doc.text(ctx.font === 'helvetica' ? String.fromCharCode(149) : '•', x - l.size * 0.9, base);
    }
    for (const s of l.segs) {
      doc.setFont(ctx.font, s.bold && s.italic ? 'bolditalic' : s.bold ? 'bold' : s.italic ? 'italic' : 'normal');
      doc.setFontSize(s.size);
      const c = rgb(s.color);
      doc.setTextColor(c[0], c[1], c[2]);
      if (s.text.trim()) doc.text(s.text, x, base);
      x += s.w;
    }
    y += lh(l);
  }
}

async function drawShapes(ctx: Ctx, tree: Element, slidePath: string, relMap: Map<string, string>, phDocs: (Document | null)[], off: { dx: number; dy: number; sx: number; sy: number }) {
  const { doc } = ctx;
  const tf = (f: Frame): Frame => ({ x: f.x * off.sx + off.dx, y: f.y * off.sy + off.dy, w: f.w * off.sx, h: f.h * off.sy });
  for (const el of tree.children) {
    const tag = el.tagName;
    if (tag === 'p:grpSp') {
      const gx = desc(kid(el, 'p:grpSpPr'), 'a:xfrm');
      const o2 = kid(gx, 'a:off');
      const e2 = kid(gx, 'a:ext');
      const co = kid(gx, 'a:chOff');
      const ce = kid(gx, 'a:chExt');
      if (o2 && e2 && co && ce) {
        const sx = num(e2.getAttribute('cx')) / Math.max(1, num(ce.getAttribute('cx')));
        const sy = num(e2.getAttribute('cy')) / Math.max(1, num(ce.getAttribute('cy')));
        const dx = num(o2.getAttribute('x')) / EMU - (num(co.getAttribute('x')) / EMU) * sx;
        const dy = num(o2.getAttribute('y')) / EMU - (num(co.getAttribute('y')) / EMU) * sy;
        await drawShapes(ctx, el, slidePath, relMap, phDocs, { dx: dx * off.sx + off.dx, dy: dy * off.sy + off.dy, sx: sx * off.sx, sy: sy * off.sy });
      } else await drawShapes(ctx, el, slidePath, relMap, phDocs, off);
      continue;
    }
    if (tag === 'p:sp' || tag === 'p:cxnSp') {
      const spPr = kid(el, 'p:spPr');
      const ph = desc(kid(el, tag === 'p:sp' ? 'p:nvSpPr' : 'p:nvCxnSpPr'), 'p:ph');
      let fr = xfrm(spPr);
      const phSp = ph ? findPh(phDocs, ph) : null;
      if (!fr && phSp) fr = xfrm(kid(phSp, 'p:spPr'));
      if (!fr) continue;
      const f = tf(fr);
      const geom = desc(spPr, 'a:prstGeom')?.getAttribute('prst') ?? 'rect';
      const fill = kid(spPr, 'a:noFill') ? null : color(kid(spPr, 'a:solidFill'), ctx.theme);
      const ln = kid(spPr, 'a:ln');
      const lnColor = ln && !kid(ln, 'a:noFill') ? color(kid(ln, 'a:solidFill'), ctx.theme) : null;
      const lnW = num(ln?.getAttribute('w'), 12700) / EMU;
      if (tag === 'p:cxnSp' || geom === 'line' || geom.startsWith('straightConnector')) {
        const c = rgb(lnColor ?? '#000000');
        doc.setDrawColor(c[0], c[1], c[2]);
        doc.setLineWidth(lnW);
        const flipH = desc(spPr, 'a:xfrm')?.getAttribute('flipH') === '1';
        const flipV = desc(spPr, 'a:xfrm')?.getAttribute('flipV') === '1';
        doc.line(flipH ? f.x + f.w : f.x, flipV ? f.y + f.h : f.y, flipH ? f.x : f.x + f.w, flipV ? f.y : f.y + f.h);
        continue;
      }
      if (fill || lnColor) {
        const style = fill && lnColor ? 'FD' : fill ? 'F' : 'S';
        if (fill) {
          const c = rgb(fill);
          doc.setFillColor(c[0], c[1], c[2]);
        }
        if (lnColor) {
          const c = rgb(lnColor);
          doc.setDrawColor(c[0], c[1], c[2]);
          doc.setLineWidth(lnW);
        }
        if (geom === 'ellipse') doc.ellipse(f.x + f.w / 2, f.y + f.h / 2, f.w / 2, f.h / 2, style);
        else if (geom === 'roundRect') doc.roundedRect(f.x, f.y, f.w, f.h, Math.min(f.w, f.h) * 0.16, Math.min(f.w, f.h) * 0.16, style);
        else doc.rect(f.x, f.y, f.w, f.h, style);
      }
      const tx = kid(el, 'p:txBody');
      if (tx && tx.textContent?.trim()) {
        const phType = ph ? ph.getAttribute('type') ?? 'body' : null;
        const fb = fill && luminance(fill) < 0.45 ? '#ffffff' : ctx.theme.dk1 ? `#${ctx.theme.dk1}` : '#000000';
        drawText(ctx, tx, f, phType, fb, (lvl) => phSize(phDocs, ph, lvl));
      }
      continue;
    }
    if (tag === 'p:pic') {
      const fr = xfrm(kid(el, 'p:spPr'));
      const blip = desc(el, 'a:blip');
      const rid = blip?.getAttribute('r:embed');
      if (!fr || !rid) continue;
      const path = relMap.get(rid);
      const f = tf(fr);
      const img = path ? await image(ctx, path) : null;
      if (img) doc.addImage(img.data, /^data:image\/jpeg/.test(img.data) ? 'JPEG' : 'PNG', f.x, f.y, f.w, f.h);
      else {
        doc.setDrawColor(180, 180, 190);
        doc.setLineWidth(0.5);
        doc.rect(f.x, f.y, f.w, f.h, 'S');
      }
      continue;
    }
    if (tag === 'p:graphicFrame') {
      const tbl = desc(el, 'a:tbl');
      const x2 = kid(el, 'p:xfrm');
      const o2 = kid(x2, 'a:off');
      const e2 = kid(x2, 'a:ext');
      if (!tbl || !o2 || !e2) continue;
      const f = tf({ x: num(o2.getAttribute('x')) / EMU, y: num(o2.getAttribute('y')) / EMU, w: num(e2.getAttribute('cx')) / EMU, h: num(e2.getAttribute('cy')) / EMU });
      const cols = kids(kid(tbl, 'a:tblGrid'), 'a:gridCol').map((c) => (num(c.getAttribute('w')) / EMU) * off.sx);
      let y = f.y;
      for (const tr of kids(tbl, 'a:tr')) {
        const rh = Math.max((num(tr.getAttribute('h')) / EMU) * off.sy, 14);
        let x = f.x;
        kids(tr, 'a:tc').forEach((tc, ci) => {
          const w = cols[ci] ?? f.w / Math.max(1, cols.length);
          const tcPr = kid(tc, 'a:tcPr');
          const cf = color(kid(tcPr, 'a:solidFill'), ctx.theme);
          if (cf) {
            const c = rgb(cf);
            doc.setFillColor(c[0], c[1], c[2]);
            doc.rect(x, y, w, rh, 'F');
          }
          doc.setDrawColor(200, 200, 210);
          doc.setLineWidth(0.5);
          doc.rect(x, y, w, rh, 'S');
          const tx = kid(tc, 'a:txBody');
          if (tx) drawText(ctx, tx, { x, y, w, h: rh }, 'tbl', cf && luminance(cf) < 0.45 ? '#ffffff' : '#111111');
          x += w;
        });
        y += rh;
      }
    }
  }
}

function luminance(hex: string) {
  const [r, g, b] = rgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

async function convert(file: File, progress: (s: string) => void) {
  const { default: JSZip } = await import('jszip');
  const { jsPDF } = await import('jspdf');
  let zip: any;
  try {
    zip = await JSZip.loadAsync(await file.arrayBuffer());
  } catch {
    throw new Error('This is not a valid .pptx file. Old .ppt files must be saved as .pptx first.');
  }
  const pres = await readXml(zip, 'ppt/presentation.xml');
  if (!pres) throw new Error('This is not a PowerPoint presentation (.pptx).');
  const sz = pres.getElementsByTagName('p:sldSz')[0];
  const W = num(sz?.getAttribute('cx'), 9144000) / EMU;
  const H = num(sz?.getAttribute('cy'), 6858000) / EMU;
  const presRels = await rels(zip, 'ppt/presentation.xml');
  const slidePaths = [...pres.getElementsByTagName('p:sldId')].map((s) => presRels.get(s.getAttribute('r:id')!)).filter(Boolean) as string[];
  if (!slidePaths.length) throw new Error('The presentation has no slides.');
  // theme colours
  const theme: Record<string, string> = {};
  const themePath = [...presRels.values()].find((p) => /theme\/theme\d+\.xml$/.test(p));
  const themeDoc = themePath ? await readXml(zip, themePath) : null;
  const scheme = themeDoc?.getElementsByTagName('a:clrScheme')[0];
  if (scheme)
    for (const c of scheme.children) {
      const v = c.firstElementChild;
      const name = c.tagName.replace('a:', '');
      theme[name] = v?.getAttribute('val') ?? v?.getAttribute('lastClr') ?? '';
      if (v?.tagName === 'a:sysClr') theme[name] = v.getAttribute('lastClr') ?? (v.getAttribute('val') === 'window' ? 'FFFFFF' : '000000');
    }
  const doc = new jsPDF({ unit: 'pt', format: [W, H], orientation: W > H ? 'landscape' : 'portrait', compress: true });
  // Unicode font if needed
  let allText = '';
  for (const p of slidePaths) allText += (await zip.file(p)?.async('string'))?.replace(/<[^>]+>/g, ' ') ?? '';
  const font = needsUnicode(allText) ? await useUnicodeFont(doc) : 'helvetica';
  await pictureText(doc, allText);
  const ctx: Ctx = { zip, theme, doc, font, images: new Map() };
  let skipped = 0;
  for (let i = 0; i < slidePaths.length; i++) {
    progress(`Slide ${i + 1} of ${slidePaths.length}…`);
    if (i) doc.addPage([W, H], W > H ? 'landscape' : 'portrait');
    const path = slidePaths[i];
    const slide = await readXml(zip, path);
    if (!slide) continue;
    const rm = await rels(zip, path);
    const layoutPath = [...rm.values()].find((p) => /slideLayouts\//.test(p));
    const layout = layoutPath ? await readXml(zip, layoutPath) : null;
    const lrels = layoutPath ? await rels(zip, layoutPath) : new Map();
    const masterPath = [...lrels.values()].find((p) => /slideMasters\//.test(p));
    const master = masterPath ? await readXml(zip, masterPath) : null;
    // background: slide > layout > master
    let bgColor: string | null = null;
    for (const d of [slide, layout, master]) {
      const bg = d?.getElementsByTagName('p:bg')[0];
      if (bg) {
        bgColor = color(desc(bg, 'a:solidFill'), theme) ?? (desc(bg, 'p:bgRef') ? color(desc(bg, 'p:bgRef')!.firstElementChild, theme) : null);
        if (bgColor) break;
      }
    }
    const c = rgb(bgColor ?? '#ffffff');
    doc.setFillColor(c[0], c[1], c[2]);
    doc.rect(0, 0, W, H, 'F');
    // master / layout decorations (non-placeholder shapes)
    for (const [d, p] of [
      [master, masterPath],
      [layout, layoutPath],
    ] as [Document | null, string | undefined][]) {
      if (!d || !p || slide.getElementsByTagName('p:cSld')[0]?.parentElement?.getAttribute('showMasterSp') === '0') continue;
      const tree = d.getElementsByTagName('p:spTree')[0];
      if (!tree) continue;
      const clone = tree.cloneNode(true) as Element;
      for (const sp of [...clone.children]) if (desc(sp, 'p:ph')) sp.remove();
      await drawShapes(ctx, clone, p, await rels(zip, p), [], { dx: 0, dy: 0, sx: 1, sy: 1 });
    }
    const tree = slide.getElementsByTagName('p:spTree')[0];
    if (tree) await drawShapes(ctx, tree, path, rm, [layout, master], { dx: 0, dy: 0, sx: 1, sy: 1 });
    skipped += slide.getElementsByTagName('c:chart').length + slide.getElementsByTagName('dgm:relIds').length;
  }
  return { blob: doc.output('blob'), slides: slidePaths.length, skipped, size: { W, H } };
}

const mount: ToolMount = (root, ctx) => {
  injectCss('pdfx-pptx-css', `.pdfx-slides{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}.pdfx-slides canvas{width:100%;height:auto;border-radius:6px;box-shadow:0 2px 10px rgba(0,0,0,.15)}`);
  const out = h('div', { class: 'tk-col' });
  const work = h('div', { class: 'tk-col' });
  const drop = dropzone({
    accept: '.pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation',
    ctx,
    label: 'Drop a PowerPoint file (.pptx)',
    hint: 'Old .ppt files are not supported: save them as .pptx first',
    onFiles: (f) => start(f[0]),
  });
  function start(f: File) {
    drop.classList.add('compact');
    setChildren(out);
    const status = h('span', { class: 'tk-hint' });
    const btn = button('Convert to PDF', {
      variant: 'primary',
      size: 'lg',
      icon: 'file-text',
      onClick: () =>
        busy(btn, async () => {
          setChildren(out);
          try {
            const r = await convert(f, (s) => (status.textContent = s));
            status.textContent = '';
            const gallery = h('div', { class: 'pdfx-slides' });
            setChildren(
              out,
              r.skipped ? notice(`${plural(r.skipped, 'chart or diagram')} could not be drawn and were left out.`, 'warn') : null,
              resultPanel({ files: [{ name: `${baseName(f.name)}.pdf`, blob: r.blob }], message: `Converted ${plural(r.slides, 'slide')}.`, extra: panel('Preview', gallery) }),
            );
            const js = await openPdfjs(new Uint8Array(await r.blob.arrayBuffer()));
            for (let i = 1; i <= Math.min(js.numPages, 12); i++) gallery.append(await renderPage(await js.getPage(i), { width: 440 }));
            js.loadingTask.destroy();
          } catch (e) {
            showError(out, e);
          }
        }, 'Converting…'),
    });
    setChildren(work, h('div', { class: 'tk-file' }, icon('monitor'), h('span', { class: 'tk-file-name' }, f.name), h('span', { class: 'tk-file-size' }, formatBytes(f.size))), h('div', { class: 'tk-row' }, btn, status));
    btn.click();
  }
  root.append(
    stack(
      notice('Text boxes, pictures, tables, basic shapes, backgrounds and theme colours are converted. Animations, charts, SmartArt, special effects and embedded fonts are simplified or left out.', 'info'),
      drop,
      work,
      out,
    ),
  );
};

export default mount;
