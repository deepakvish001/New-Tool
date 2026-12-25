/** Printable A4 sheets drawn as SVG: preview, print, PDF and PNG export. */
import { PDFDocument } from 'pdf-lib';
import {
  h, stack, panel, sideLayout, button, busy, notice, statGrid, setChildren, downloadBlob, downloadZip, canvasToBlob,
  createCanvas, loadImage, escapeHtml, toast, debounce, type Stat,
} from '../../lib/ui';
import { renderOptions, type OptionSpec, type OptionValues } from '../../lib/options';
import type { ToolMount } from '../types';

export interface Page { w: number; h: number; body: string }
export const A4 = { w: 794, h: 1123 };
export const INK = '#1b1b22';
export const SANS = "Arial, Helvetica, 'Liberation Sans', sans-serif";
export const HINDI = "'Noto Sans Devanagari', 'Nirmala UI', Mangal, 'Kohinoor Devanagari', 'Lohit Devanagari', sans-serif";

const r2 = (n: number) => Math.round(n * 100) / 100;
/** Strip characters that are illegal in XML, then escape. */
export const xml = (s: string) => escapeHtml(String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, ''));

export interface TxtOpts { size?: number; anchor?: 'start' | 'middle' | 'end'; weight?: number; fill?: string; font?: string; extra?: string }
export const txt = (x: number, y: number, s: string, o: TxtOpts = {}) =>
  `<text x="${r2(x)}" y="${r2(y)}" font-family="${escapeHtml(o.font ?? SANS)}" font-size="${o.size ?? 14}" font-weight="${o.weight ?? 400}" text-anchor="${o.anchor ?? 'start'}" fill="${o.fill ?? INK}" ${o.extra ?? ''}>${xml(s)}</text>`;
export const ln = (x1: number, y1: number, x2: number, y2: number, stroke = INK, w = 1, dash = '') =>
  `<line x1="${r2(x1)}" y1="${r2(y1)}" x2="${r2(x2)}" y2="${r2(y2)}" stroke="${stroke}" stroke-width="${w}" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`;
export const rc = (x: number, y: number, w: number, hh: number, fill = 'none', stroke = INK, sw = 1, rx = 0) =>
  `<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(hh)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" rx="${rx}"/>`;

let mctx: CanvasRenderingContext2D | null = null;
export function textWidth(s: string, size: number, weight = 400, font = SANS): number {
  mctx ??= document.createElement('canvas').getContext('2d');
  if (!mctx) return s.length * size * 0.55;
  mctx.font = `${weight} ${size}px ${font}`;
  return mctx.measureText(s).width;
}
export function wrapText(s: string, maxW: number, size: number, weight = 400, font = SANS): string[] {
  const out: string[] = [];
  for (const para of s.split('\n')) {
    let line = '';
    for (let word of para.split(/\s+/)) {
      if (!word) continue;
      const test = line ? line + ' ' + word : word;
      if (textWidth(test, size, weight, font) <= maxW) { line = test; continue; }
      if (line) out.push(line);
      while (word.length > 1 && textWidth(word, size, weight, font) > maxW) {
        let n = word.length - 1;
        while (n > 1 && textWidth(word.slice(0, n), size, weight, font) > maxW) n--;
        out.push(word.slice(0, n));
        word = word.slice(n);
      }
      line = word;
    }
    out.push(line);
  }
  return out;
}
/** Largest font size (up to max) at which s fits the width. */
export function fitSize(s: string, maxW: number, max: number, weight = 400, font = SANS, min = 6) {
  const w = textWidth(s, max, weight, font);
  return w <= maxW ? max : Math.max(min, Math.floor((max * maxW * 10) / w) / 10);
}
export function header(title: string, w = A4.w, sub = '', nameLine = true): string {
  let s = txt(w / 2, 62, title, { size: fitSize(title, w - 120, 26, 700), weight: 700, anchor: 'middle' });
  if (sub) s += txt(w / 2, 84, sub, { size: 12.5, anchor: 'middle', fill: '#666' });
  if (nameLine) s += txt(60, 114, 'Name: ______________________________', { size: 13 }) + txt(w - 60, 114, 'Date: ______________', { size: 13, anchor: 'end' });
  return s;
}
export const page = (body: string, w = A4.w, hh = A4.h): Page => ({ w, h: hh, body });
export const pageSvg = (p: Page) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${p.w}" height="${p.h}" viewBox="0 0 ${p.w} ${p.h}"><rect width="100%" height="100%" fill="#fff"/>${p.body}</svg>`;
const svgUrl = (p: Page) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(pageSvg(p));

async function raster(p: Page, scale: number) {
  const img = await loadImage(new Blob([pageSvg(p)], { type: 'image/svg+xml' }));
  const c = createCanvas(Math.round(p.w * scale), Math.round(p.h * scale));
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
export async function sheetsPdf(pages: Page[]): Promise<Blob> {
  const doc = await PDFDocument.create();
  for (const p of pages) {
    const c = await raster(p, 2.2);
    const png = await doc.embedPng(await (await canvasToBlob(c, 'image/png')).arrayBuffer());
    const land = p.w > p.h;
    const W = land ? 841.89 : 595.28;
    const H = land ? 595.28 : 841.89;
    doc.addPage([W, H]).drawImage(png, { x: 0, y: 0, width: W, height: H });
  }
  return new Blob([(await doc.save()) as BlobPart], { type: 'application/pdf' });
}
export function printPages(pages: Page[]) {
  if (!pages.length) return toast('Nothing to print');
  const land = pages[0].w > pages[0].h;
  const f = h('iframe', { style: 'position:fixed;width:1px;height:1px;right:0;bottom:0;border:0;opacity:0', title: 'Print', 'aria-hidden': 'true' });
  document.body.append(f);
  const d = f.contentDocument!;
  const st = d.createElement('style');
  st.textContent = `@page{size:A4 ${land ? 'landscape' : 'portrait'};margin:0}html,body{margin:0}img{display:block;width:${land ? 297 : 210}mm;height:${land ? 209.5 : 296.5}mm;break-after:page}img:last-child{break-after:auto}`;
  d.head.append(st);
  const imgs = pages.map((p) => { const i = d.createElement('img'); i.src = svgUrl(p); d.body.append(i); return i; });
  Promise.all(imgs.map((i) => i.decode().catch(() => undefined))).then(() => {
    f.contentWindow?.focus();
    f.contentWindow?.print();
    setTimeout(() => f.remove(), 60000);
  });
}

/** Preview area with print / PDF / PNG buttons. */
export function sheetView(filename: () => string, title = 'Preview') {
  let pages: Page[] = [];
  const box = h('div', { class: 'tk-col', style: 'gap:16px;max-height:900px;overflow:auto' });
  const need = () => { if (!pages.length) { toast('Nothing to export yet', 'error'); return false; } return true; };
  const pr = button('Print', { icon: 'printer', size: 'sm', variant: 'primary', onClick: () => printPages(pages) });
  const pdf = button('PDF', { icon: 'download', size: 'sm', title: 'Download PDF', onClick: () => need() && busy(pdf, async () => {
    try { downloadBlob(await sheetsPdf(pages), filename() + '.pdf'); } catch { toast('Could not create the PDF', 'error'); }
  }) });
  const png = button('PNG', { icon: 'image', size: 'sm', title: 'Download PNG', onClick: () => need() && busy(png, async () => {
    try {
      const out: { name: string; data: Blob }[] = [];
      for (let i = 0; i < pages.length; i++) out.push({ name: `${filename()}${pages.length > 1 ? '-' + (i + 1) : ''}.png`, data: await canvasToBlob(await raster(pages[i], 2), 'image/png') });
      if (out.length === 1) downloadBlob(out[0].data, out[0].name);
      else await downloadZip(out, filename() + '.zip');
    } catch { toast('Could not create the image', 'error'); }
  }) });
  const el = panel({ title, actions: [pr, pdf, png] }, box);
  return {
    el,
    set(p: Page[]) {
      pages = p;
      setChildren(box, p.map((pg, i) => h('img', { src: svgUrl(pg), alt: `Page ${i + 1} of ${p.length}`, style: 'width:100%;max-width:640px;margin:0 auto;display:block;border:1px solid var(--border);border-radius:6px;background:#fff' })));
    },
  };
}

export interface SheetToolConfig {
  options: OptionSpec[];
  /** seed changes when the user presses the regenerate button. */
  build: (o: OptionValues, seed: number) => { pages: Page[]; stats?: Stat[]; warn?: string };
  filename: string;
  regenerate?: string;
}
export const newSeed = () => 100000 + Math.floor(Math.random() * 900000);
export function sheetTool(cfg: SheetToolConfig): ToolMount {
  return (root) => {
    let seed = newSeed();
    const view = sheetView(() => cfg.filename);
    const msg = h('div');
    const stats = statGrid();
    const run = () => {
      try {
        const r = cfg.build(opts.values, seed);
        view.set(r.pages);
        stats.update(r.stats ?? []);
        stats.style.display = r.stats?.length ? '' : 'none';
        setChildren(msg, r.warn ? notice(r.warn, 'warn') : null);
      } catch (e: any) {
        view.set([]);
        stats.style.display = 'none';
        setChildren(msg, notice(e?.message ?? String(e), 'error'));
      }
    };
    const opts = renderOptions(cfg.options, debounce(run, 150));
    const side = panel('Options', opts.el, cfg.regenerate
      ? button(cfg.regenerate, { icon: 'refresh-cw', onClick: () => { seed = newSeed(); run(); } }) : null);
    root.append(stack(sideLayout(side, h('div', { class: 'tk-col' }, msg, stats, view.el))));
    run();
  };
}

/** Small seeded random generator so a puzzle number always gives the same puzzle. */
export function rng(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (n: number) => Math.floor(next() * n),
    shuffle<T>(arr: T[]): T[] {
      const x = [...arr];
      for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; }
      return x;
    },
  };
}
export const shuffle = <T,>(a: T[]) => rng(newSeed() * 31 + (Date.now() % 100000)).shuffle(a);
