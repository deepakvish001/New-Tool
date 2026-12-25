/**
 * Shared shell for tools that draw something on every page (watermark, page numbers, header/footer,
 * date stamp, Bates numbers) with an exact live preview rendered by pdf.js.
 */
import type { ToolContext } from '../types';
import { h, stack, panel, dropzone, button, setChildren, formatBytes, icon, busy, toast, notice, select, debounce, type Child } from '../../lib/ui';
import { renderOptions, type OptionSpec, type OptionValues } from '../../lib/options';
import { PdfSource, PDFDocument, PL, saveLib, pdfBlob } from './_doc';
import { openPdfjs, renderPage } from './_pdfjs';
import { extractPages, drawUpright, plainText, needsPicture, drawPicture } from './_build';
import { hindiFont, picWidth, type PicFont } from './_textpic';
import { PDF_ACCEPT, resultPanel, showError, plural, outName, parsePages, injectCss, type OutFile } from './_ui';

export interface StampCtx {
  /** 0-based page index in the file. */
  index: number;
  /** Total pages in this file. */
  total: number;
  /** Running page number across files (Bates). */
  running: number;
  fileName: string;
  title: string;
  o: OptionValues;
  doc: PDFDocument;
  /** Whatever prepare() returned. */
  res: any;
  /** Size of the page as displayed. */
  width: number;
  height: number;
}

export interface StampConfig {
  options: OptionSpec[];
  multiple?: boolean;
  suffix: string;
  runLabel: string;
  intro?: Child;
  /** Extra controls (e.g. image picker). Call change() when they change; sync() receives option values. */
  extra?: (change: () => void) => { el: HTMLElement; state: () => any; sync?: (o: OptionValues) => void };
  /** Which pages to stamp (0-based). Default: all, honouring o.pages / o.range when present. */
  pages?: (o: OptionValues, total: number) => number[];
  /** Embed fonts / images once per document. */
  prepare?: (doc: PDFDocument, o: OptionValues, extra: any) => Promise<any>;
  /** Draw in upright coordinates (origin bottom-left of the displayed page). */
  draw: (page: PL.PDFPage, c: StampCtx) => void;
  /** Draw behind existing content instead of on top. */
  behind?: (o: OptionValues) => boolean;
  /** Text shown under the result (e.g. Bates log). */
  report?: (files: { name: string; first: number; last: number }[]) => Child;
}

const CSS = `
.pdfx-stamp-prev{display:flex;flex-direction:column;gap:8px;align-items:center}
.pdfx-stamp-prev canvas{max-width:100%;height:auto;max-height:640px;border-radius:4px;box-shadow:0 2px 14px rgba(0,0,0,.18);background:#fff}
`;

export const FONT_OPTIONS = [
  { value: 'Helvetica', label: 'Helvetica (sans)' },
  { value: 'Helvetica-Bold', label: 'Helvetica Bold' },
  { value: 'Times-Roman', label: 'Times (serif)' },
  { value: 'Times-Bold', label: 'Times Bold' },
  { value: 'Courier', label: 'Courier (mono)' },
  { value: 'Courier-Bold', label: 'Courier Bold' },
];

export const POSITIONS = [
  { value: 'top-left', label: 'Top left' },
  { value: 'top-center', label: 'Top center' },
  { value: 'top-right', label: 'Top right' },
  { value: 'middle-left', label: 'Middle left' },
  { value: 'middle-center', label: 'Center' },
  { value: 'middle-right', label: 'Middle right' },
  { value: 'bottom-left', label: 'Bottom left' },
  { value: 'bottom-center', label: 'Bottom center' },
  { value: 'bottom-right', label: 'Bottom right' },
];

export function hexToRgb(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  const n = m ? parseInt(m[1], 16) : 0;
  return PL.rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

/** Place a text block of width tw and font size `size` at a 9-grid position. Returns the baseline origin. */
export function placeText(pos: string, W: number, H: number, tw: number, size: number, margin: number, mirror = false, index = 0) {
  let [v, hz] = pos.split('-');
  if (mirror && index % 2 === 1 && hz !== 'center') hz = hz === 'left' ? 'right' : 'left';
  const x = hz === 'left' ? margin : hz === 'right' ? W - margin - tw : (W - tw) / 2;
  const asc = size * 0.72;
  const y = v === 'top' ? H - margin - asc : v === 'bottom' ? margin : (H - asc) / 2;
  return { x, y };
}

/** A standard font that draws Hindi, the rupee sign and other missing letters as a picture. */
export interface StampFont {
  widthOfTextAtSize(text: string, size: number): number;
  draw(page: PL.PDFPage, text: string, o: { x: number; y: number; size: number; color: string; opacity?: number; rotate?: number }): void;
}

export async function embedFont(doc: PDFDocument, name: string): Promise<StampFont> {
  const map: Record<string, PL.StandardFonts> = {
    Helvetica: PL.StandardFonts.Helvetica,
    'Helvetica-Bold': PL.StandardFonts.HelveticaBold,
    'Times-Roman': PL.StandardFonts.TimesRoman,
    'Times-Bold': PL.StandardFonts.TimesRomanBold,
    Courier: PL.StandardFonts.Courier,
    'Courier-Bold': PL.StandardFonts.CourierBold,
  };
  const font = await doc.embedFont(map[name] ?? PL.StandardFonts.Helvetica);
  await hindiFont();
  const f: PicFont = { family: /Times/.test(name) ? 'serif' : /Courier/.test(name) ? 'mono' : 'sans', bold: /Bold/.test(name) };
  return {
    widthOfTextAtSize: (t, size) => (needsPicture(t) ? picWidth(t, f) * size : font.widthOfTextAtSize(t, size)),
    draw: (page, t, o) => {
      if (needsPicture(t)) drawPicture(page, t, f, o);
      else page.drawText(t, { ...o, font, color: hexToRgb(o.color), rotate: PL.degrees(o.rotate ?? 0) });
    },
  };
}

/** Stamp one document. */
async function stampDoc(doc: PDFDocument, cfg: StampConfig, o: OptionValues, extra: any, meta: { fileName: string; startNumber: number; only?: number; total?: number; indexOffset?: number }) {
  const res = cfg.prepare ? await cfg.prepare(doc, o, extra) : null;
  const pages = doc.getPages();
  const total = meta.total ?? pages.length;
  const targets = meta.only !== undefined ? [0] : (cfg.pages ?? defaultPages)(o, total);
  const title = doc.getTitle() ?? meta.fileName.replace(/\.pdf$/i, '');
  let k = 0;
  for (const i of targets) {
    const page = pages[i];
    if (!page) continue;
    const index = meta.only ?? i;
    const running = meta.startNumber + k++;
    const before = contentsLength(page);
    drawUpright(page, ({ width, height }) => cfg.draw(page, { index, total, running, fileName: meta.fileName, title, o, doc, res, width, height }));
    if (cfg.behind?.(o)) moveNewContentBehind(page, before);
  }
  return { first: meta.startNumber, last: meta.startNumber + targets.length - 1 };
}

function contentsLength(page: PL.PDFPage): number {
  page.node.normalize();
  const c = page.node.Contents();
  return c instanceof PL.PDFArray ? c.size() : 1;
}

/** Move content streams appended after `before` to the start of the page (drawn underneath). */
function moveNewContentBehind(page: PL.PDFPage, before: number) {
  const c = page.node.Contents();
  if (!(c instanceof PL.PDFArray)) return;
  const all = c.asArray();
  const added = all.slice(before);
  const rest = all.slice(0, before);
  const arr = page.doc.context.obj([...added, ...rest]) as PL.PDFArray;
  page.node.set(PL.PDFName.of('Contents'), arr);
}

function defaultPages(o: OptionValues, total: number): number[] {
  const all = Array.from({ length: total }, (_, i) => i);
  if (o.pages === 'range' && String(o.range ?? '').trim()) return parsePages(String(o.range), total, { unique: true }).sort((a, b) => a - b);
  if (o.pages === 'odd') return all.filter((i) => i % 2 === 0);
  if (o.pages === 'even') return all.filter((i) => i % 2 === 1);
  if (o.pages === 'first') return [0];
  if (o.pages === 'skip-first') return all.slice(1);
  return all;
}

export const PAGE_SCOPE: OptionSpec[] = [
  {
    key: 'pages',
    label: 'Pages',
    type: 'select',
    options: [
      { value: 'all', label: 'All pages' },
      { value: 'skip-first', label: 'All except the first' },
      { value: 'first', label: 'First page only' },
      { value: 'odd', label: 'Odd pages' },
      { value: 'even', label: 'Even pages' },
      { value: 'range', label: 'Custom range…' },
    ],
    default: 'all',
  },
  { key: 'range', label: 'Page range', type: 'text', placeholder: 'e.g. 2-5, 8', showIf: (v) => v.pages === 'range' },
];

export function stampTool(cfg: StampConfig) {
  return (root: HTMLElement, ctx: ToolContext) => {
    injectCss('pdfx-stamp-css', CSS);
    let sources: PdfSource[] = [];
    const out = h('div', { class: 'tk-col' });
    const fileList = h('div', { class: 'tk-files' });
    const canvasBox = h('div', { class: 'pdfx-stamp-prev' }, h('span', { class: 'tk-hint' }, 'Preview appears here'));
    const prevErr = h('div');
    const pageSel = select([], { attrs: { 'aria-label': 'Preview page', style: 'height:30px;width:auto;font-size:.9rem' }, onChange: () => refreshPreview() });
    let previewBytes: { key: string; bytes: Uint8Array } | null = null;
    let extraState: () => any = () => null;

    const extra = cfg.extra?.(() => refreshPreview());
    if (extra) extraState = extra.state;
    const opts = renderOptions(cfg.options, (v) => {
      extra?.sync?.(v);
      refreshPreview();
    });
    extra?.sync?.(opts.values);

    const drop = dropzone({
      accept: PDF_ACCEPT,
      multiple: cfg.multiple,
      ctx,
      label: cfg.multiple ? 'Drop PDFs here or click to choose' : 'Drop a PDF here or click to choose',
      onFiles: (f) => add(f),
    });

    async function add(files: File[]) {
      for (const f of files) {
        try {
          const s = await PdfSource.open(f);
          if (cfg.multiple) sources.push(s);
          else {
            sources.forEach((x) => x.destroy());
            sources = [s];
          }
        } catch (e: any) {
          toast(e?.message ?? String(e), 'error');
        }
      }
      renderFiles();
    }

    function renderFiles() {
      work.hidden = !sources.length;
      drop.classList.toggle('compact', sources.length > 0);
      setChildren(
        fileList,
        sources.map((s, i) =>
          h(
            'div',
            { class: 'tk-file' },
            icon('file-text'),
            h('span', { class: 'tk-file-name' }, s.name),
            h('span', { class: 'tk-file-size' }, `${plural(s.pageCount, 'page')} · ${formatBytes(s.size)}`),
            cfg.multiple && i > 0 ? button('', { size: 'sm', variant: 'ghost', icon: 'arrow-up', title: 'Move up', onClick: () => (sources.splice(i - 1, 0, sources.splice(i, 1)[0]), renderFiles()) }) : null,
            button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Remove', onClick: () => (sources.splice(i, 1)[0].destroy(), renderFiles()) }),
          ),
        ),
      );
      const s = sources[0];
      const prev = pageSel.value;
      setChildren(pageSel, ...(s ? Array.from({ length: s.pageCount }, (_, i) => h('option', { value: String(i) }, `Page ${i + 1}`)) : []));
      if (s) pageSel.value = prev !== '' && Number(prev) < s.pageCount ? prev : '0';
      previewBytes = null;
      refreshPreview();
    }

    let seq = 0;
    const refreshPreview = debounce(async () => {
      const s = sources[0];
      if (!s) return;
      const my = ++seq;
      const idx = Number(pageSel.value) || 0;
      try {
        const key = `${s.id}:${idx}`;
        if (!previewBytes || previewBytes.key !== key) {
          const one = await extractPages(await s.lib(), [idx]);
          previewBytes = { key, bytes: await one.save() };
        }
        const doc = await PDFDocument.load(previewBytes.bytes);
        const o = opts.values;
        const targets = (cfg.pages ?? defaultPages)(o, s.pageCount);
        if (targets.includes(idx)) {
          const pos = targets.indexOf(idx);
          await stampDoc(doc, cfg, o, extraState(), { fileName: s.name, startNumber: startNumber(o) + pos, only: idx, total: s.pageCount });
        }
        const bytes = await doc.save();
        if (my !== seq) return;
        const js = await openPdfjs(bytes);
        const page = await js.getPage(1);
        const c = await renderPage(page, { fit: { w: 900, h: 900 } });
        js.loadingTask.destroy();
        if (my !== seq) return;
        setChildren(canvasBox, c, targets.includes(idx) ? null : h('span', { class: 'tk-hint' }, 'This page is not included in the selected pages.'));
        setChildren(prevErr);
      } catch (e: any) {
        if (my === seq) setChildren(prevErr, notice(e?.message ?? String(e), 'error'));
      }
    }, 220);

    const startNumber = (o: OptionValues) => (Number.isFinite(o.start) ? Number(o.start) : 1);

    const runBtn = button(cfg.runLabel, {
      variant: 'primary',
      size: 'lg',
      icon: 'download',
      onClick: () =>
        busy(runBtn, async () => {
          setChildren(out);
          try {
            if (!sources.length) throw new Error('Add a PDF first.');
            const o = opts.values;
            const files: OutFile[] = [];
            const log: { name: string; first: number; last: number }[] = [];
            let next = startNumber(o);
            for (const s of sources) {
              const doc = await s.lib();
              const r = await stampDoc(doc, cfg, o, extraState(), { fileName: s.name, startNumber: next });
              next = r.last + 1;
              const blob = await saveLib(doc);
              const name = outName(s.name, cfg.suffix);
              files.push({ name, blob });
              log.push({ name, first: r.first, last: r.last });
            }
            setChildren(
              out,
              resultPanel({
                files,
                zipName: 'stamped-pdfs.zip',
                message: files.length > 1 ? `Processed ${plural(files.length, 'file')}.` : 'Done.',
                extra: cfg.report?.(log),
              }),
            );
            out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          } catch (e) {
            showError(out, e);
          }
        }, 'Working…'),
    });

    const work = h(
      'div',
      { class: 'tk-col' },
      panel(cfg.multiple ? 'Files (numbering continues in this order)' : 'File', fileList),
      h(
        'div',
        { class: 'tk-side' },
        h('div', { class: 'tk-col' }, panel('Settings', h('div', { class: 'tk-col' }, opts.el, extra?.el ?? null)), h('div', { class: 'tk-row' }, runBtn)),
        panel({ title: 'Live preview', actions: [pageSel] }, prevErr, canvasBox),
      ),
      out,
    );
    work.hidden = true;
    opts.el.classList.add('stack');
    root.append(stack(cfg.intro ?? null, drop, work));
    return () => sources.forEach((s) => s.destroy());
  };
}

export { pdfBlob };
