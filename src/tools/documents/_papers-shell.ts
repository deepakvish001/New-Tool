/**
 * Frame shared by the paper makers (application, rent agreement, salary slip): questions on the left,
 * live pages on the right, and the finished paper as PDF, picture, Word file, text or print.
 * The pages themselves are drawn with the surfaces of the document studio.
 */
import { h, button, busy, field, input, pickFiles, loadImage, setChildren, notice, toast, progressBar, canvasToBlob, downloadBlob, downloadZip, copyText, debounce, sleep, type Child } from '../../lib/ui';
import { drawPage, makePdf, safeName, shrink, type Doc } from './_docs-studio';
import { jsPDF } from 'jspdf';
import { PdfSurf, deva, loadFonts } from './_docs-draw';

let styled = false;
export function paperStyle() {
  if (styled) return;
  styled = true;
  document.head.append(h('style', null, `
.pp{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.08fr);gap:12px;align-items:start}
.pp-form{display:flex;flex-direction:column;gap:12px;min-width:0}
.pp-prev{position:sticky;top:calc(var(--header-h) + 12px);display:flex;flex-direction:column;gap:12px;min-width:0}
.pp-pages{background:var(--surface-2);border-radius:var(--radius-lg);padding:14px;display:flex;flex-direction:column;gap:14px;align-items:center;max-height:calc(100vh - var(--header-h) - 170px);min-height:320px;overflow:auto}
.pp-pages canvas{width:100%;height:auto;display:block;box-shadow:0 1px 3px rgba(0,0,0,.18),0 8px 24px rgba(0,0,0,.12)}
.pp-pages canvas{cursor:zoom-in}
.pp-pages.big{align-items:flex-start}
.pp-pages.big canvas{width:200%;max-width:none;cursor:zoom-out}
.pp-prev{scroll-margin-top:calc(var(--header-h) + 12px)}
.pp-prev>div:empty{display:none}
.pp-prev>.tk-row>.tk-btn:not(.primary){background:var(--surface);color:var(--text)}
.pp-prev>.tk-row>.tk-btn:not(.primary):hover{background:var(--ground);color:var(--ink)}
.pp-group>summary{cursor:pointer;font:600 1.12rem/1.3 var(--display);color:var(--text);list-style:none;display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:30px}
.pp-group>summary::-webkit-details-marker{display:none}
.pp-group>summary::after{content:"+";font-size:1.3rem;color:var(--ink);line-height:1}
.pp-group[open]>summary::after{content:"\\2212"}
.pp-group[open]>summary{margin-bottom:12px}
.pp-body{display:flex;flex-direction:column;gap:14px}
.pp [hidden]{display:none!important}
.pp .tk-textarea{min-height:0}
.pp .tk-options{align-items:flex-start}
.pp .tk-options:not(.stack) .tk-field.is-check{flex:1 1 100%}
.pp-looks{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:10px}
.pp-look{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:8px;padding:10px 6px;border:1.5px solid transparent;border-radius:var(--radius);background:var(--card);color:var(--text);cursor:pointer;font:600 .88rem/1.2 var(--font);text-align:center}
.pp-look canvas{max-width:100%;height:auto;max-height:104px;width:auto;box-shadow:0 1px 4px rgba(0,0,0,.2);background:#fff}
.pp-look:hover{border-color:var(--border-strong)}
.pp-look[aria-pressed=true]{border-color:var(--cat);box-shadow:0 0 0 1px var(--cat)}
.pp-own{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;color:var(--text-2);font-size:.9rem}
.pp-img{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.pp-img img{width:64px;height:44px;object-fit:contain;border-radius:8px;background:#fff;border:1px solid var(--border)}
.pp-item{border-radius:var(--radius);padding:12px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;background:var(--surface-2)}
.pp-item>*{grid-column:1/-1}.pp-item>.half{grid-column:auto}
.pp-jump{display:none}
@media (max-width:980px){.pp{grid-template-columns:minmax(0,1fr)}.pp-prev{position:static}.pp-pages{max-height:none;min-height:0;padding:8px}.pp-jump{display:block}
.pp .tk-btn.sm{height:44px}.pp .tk-btn.sm.icon-only{width:44px;min-height:44px}}
`));
}

// ---------------------------------------------------------------------------
// Letters: the bundled Hindi font looks like handwriting. It is used when that is wanted, or when the
// device has no Hindi letters of its own; otherwise an official paper gets the device's upright letters.
// ---------------------------------------------------------------------------
let ownHindi: boolean | undefined;
let bundled: FontFace[] | null = null;
export async function letters(handwriting: boolean): Promise<void> {
  if (ownHindi === undefined) {
    const g = document.createElement('canvas').getContext('2d')!;
    g.font = '100px sans-serif';
    // Missing letters are all drawn as the same box.
    ownHindi = g.measureText('क').width !== g.measureText('र').width;
  }
  const need = handwriting || !ownHindi;
  if (need && !bundled) {
    await loadFonts();
    bundled = [...document.fonts].filter((f) => /TL (Deva|Script)/.test(f.family));
  }
  for (const f of bundled ?? []) if (need) document.fonts.add(f);
  else document.fonts.delete(f);
}

/** A part of the form that opens and closes. */
const opened = new Map<string, boolean>();
export function group(title: string, closed: boolean, ...children: Child[]): HTMLElement {
  // What the user opened or closed stays so when the form is built again.
  const el = h('details', { class: 'tk-panel pp-group', open: (opened.get(title) ?? !closed) || undefined }, h('summary', { onClick: () => opened.set(title, !(el as HTMLDetailsElement).open) }, title), h('div', { class: 'pp-body' }, ...children));
  return el;
}
/** Build the form again and put the keyboard focus back on the same control. */
export function rebuild(form: HTMLElement, build: () => void) {
  const id = (e: Element) => [e.tagName, e.closest('.tk-field')?.querySelector('.tk-label,label')?.textContent ?? '', e.tagName === 'BUTTON' ? e.textContent : ''].join('|');
  const was = document.activeElement;
  const key = was && form.contains(was) ? id(was) : '';
  build();
  // On the Hindi page the new labels are translated a moment later.
  if (key) setTimeout(() => (document.activeElement === document.body || !document.activeElement) && ([...form.querySelectorAll('select,button,input,textarea')].find((e) => id(e) === key) as HTMLElement | undefined)?.focus({ preventScroll: true }));
}

/** Rows the user can add, remove and move. */
export function rowsEditor(rows: Record<string, string>[], o: { fields: { key: string; label: string; placeholder?: string; wide?: boolean; number?: boolean }[]; add: string; onChange: () => void; max?: number }): HTMLElement {
  const box = h('div', { class: 'pp-body' });
  const paint = (focus = -1) => {
    setChildren(box,
      rows.map((r, i) => h('div', { class: 'pp-item' },
        o.fields.map((f) => field(f.label, input({ value: r[f.key] ?? '', placeholder: f.placeholder, attrs: f.number ? { inputmode: 'decimal' } : undefined, onInput: (x) => ((r[f.key] = x), o.onChange()) }), undefined, f.wide ? '' : 'half')),
        h('div', { class: 'tk-row end' },
          i > 0 && button('', { icon: 'arrow-up', size: 'sm', variant: 'ghost', title: 'Move up', onClick: () => (rows.splice(i - 1, 0, rows.splice(i, 1)[0]), paint(), o.onChange()) }),
          button('', { icon: 'trash', size: 'sm', variant: 'ghost', title: 'Remove', onClick: () => (rows.splice(i, 1), paint(), o.onChange()) })))),
      h('div', null, button(o.add, { icon: 'plus', size: 'sm', onClick: () => {
        if (rows.length >= (o.max ?? 60)) return toast('This list is full.');
        rows.push({});
        paint(rows.length - 1);
        o.onChange();
      } })));
    if (focus >= 0) box.children[focus]?.querySelector('input')?.focus();
  };
  paint();
  return box;
}

/** A picture kept in the draft (signature, logo). */
export function pictureField(value: string, onChange: (url: string, img: HTMLImageElement | undefined) => void): HTMLElement {
  const box = h('div', { class: 'pp-img' });
  const paint = () => setChildren(box,
    value ? h('img', { src: value, alt: '' }) : null,
    button(value ? 'Change' : 'Choose image', { icon: 'image', size: 'sm', onClick: async () => {
      const [f] = await pickFiles('image/*');
      if (!f) return;
      try {
        const url = await shrink(f);
        const img = await loadImage(url);
        value = url;
        paint();
        onChange(url, img);
      } catch {
        toast('This picture could not be opened. Use a JPG or PNG file.', 'error', 4000);
      }
    } }),
    value ? button('Remove', { size: 'sm', variant: 'ghost', onClick: () => ((value = ''), paint(), onChange('', undefined)) }) : null);
  paint();
  return box;
}

// ---------------------------------------------------------------------------
// Word file, written by hand: paragraphs, bold, alignment, two columns, page numbers
// ---------------------------------------------------------------------------
export interface WPara {
  /** Line breaks are kept. */
  t?: string;
  /** Two texts next to each other. */
  cols?: [string, string];
  /** A table with lines; the first row is the head. */
  rows?: string[][];
  b?: boolean;
  /** Points. */
  z?: number;
  al?: 'l' | 'c' | 'r' | 'j';
  /** Space before and after, points. */
  before?: number;
  after?: number;
  /** Left indent and hanging first line, mm. */
  left?: number;
  hang?: number;
  keep?: boolean;
}
const xml = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const tw20 = (mm: number) => Math.round((mm / 25.4) * 1440);
export interface WordOpts {
  /** Page size and margins in mm. */
  page?: [number, number];
  margin?: number;
  /** Extra room at the top of the first page only. */
  first?: number;
  z?: number;
  serif?: boolean;
  title?: string;
  /** "{p}" and "{n}" stand for the page number and the number of pages. */
  foot?: string;
  /** Two texts at the foot of every page, left and right. */
  sides?: [string, string];
}
export async function wordFile(paras: WPara[], o: WordOpts = {}): Promise<Blob> {
  const { default: JSZip } = await import('jszip');
  const [W, H] = o.page ?? [210, 297];
  const m = o.margin ?? 22;
  const base = o.z ?? 12;
  const rpr = (p: WPara) => {
    const z = Math.round((p.z ?? base) * 2);
    return `<w:rPr>${p.b ? '<w:b/><w:bCs/>' : ''}<w:sz w:val="${z}"/><w:szCs w:val="${z}"/></w:rPr>`;
  };
  const run = (t: string, p: WPara) =>
    t.split('\n').map((l, i) => `<w:r>${rpr(p)}${i ? '<w:br/>' : ''}<w:t xml:space="preserve">${xml(l)}</w:t></w:r>`).join('');
  const para = (p: WPara) => {
    const al = { l: 'left', c: 'center', r: 'right', j: 'both' }[p.al ?? 'l'];
    const ind = p.left ? `<w:ind w:left="${tw20(p.left)}"${p.hang ? ` w:hanging="${tw20(p.hang)}"` : ''}/>` : '';
    const ppr = `<w:pPr>${p.keep ? '<w:keepNext/>' : ''}<w:spacing w:before="${Math.round((p.before ?? 0) * 20)}" w:after="${Math.round((p.after ?? 6) * 20)}" w:line="300" w:lineRule="auto"/>${ind}<w:jc w:val="${al}"/></w:pPr>`;
    if (p.rows) {
      const all = tw20(W - 2 * m);
      const cw = p.rows[0].map((_, i) => (p.rows![0].length === 3 ? Math.floor(all * [0.5, 0.15, 0.35][i]) : Math.floor(all / p.rows![0].length)));
      const line = (e: string) => `<w:${e} w:val="single" w:sz="4" w:space="0" w:color="8A8A94"/>`;
      const cell = (t: string, i: number, head: boolean) => `<w:tc><w:tcPr><w:tcW w:w="${cw[i]}" w:type="dxa"/>${head ? '<w:shd w:val="clear" w:color="auto" w:fill="F0F0F3"/>' : ''}</w:tcPr><w:p><w:pPr>${head ? '<w:keepNext/>' : ''}<w:spacing w:before="30" w:after="30"/></w:pPr>${run(t, { ...p, b: head })}</w:p></w:tc>`;
      return `<w:tbl><w:tblPr><w:tblW w:w="${cw.reduce((a, b) => a + b, 0)}" w:type="dxa"/><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(line).join('')}</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${cw.map((x) => `<w:gridCol w:w="${x}"/>`).join('')}</w:tblGrid>${p.rows.map((r, i) => `<w:tr><w:trPr><w:cantSplit/>${i ? '' : '<w:tblHeader/>'}</w:trPr>${r.map((t, j) => cell(t, j, !i)).join('')}</w:tr>`).join('')}</w:tbl>`;
    }
    if (p.cols) {
      // Two cells without lines, so a long address stays in its own half.
      const half = Math.floor(tw20(W - 2 * m) / 2);
      const cell = (t: string) => {
        const lines = t.split('\n');
        return `<w:tc><w:tcPr><w:tcW w:w="${half}" w:type="dxa"/></w:tcPr>${lines.map((l, i) => `<w:p><w:pPr>${i < lines.length - 1 ? '<w:keepNext/>' : ''}<w:spacing w:before="0" w:after="0" w:line="300" w:lineRule="auto"/></w:pPr>${run(l, p)}</w:p>`).join('')}</w:tc>`;
      };
      const gap = (z?: number) => (z ? `<w:p><w:pPr><w:keepNext/><w:spacing w:before="0" w:after="0" w:line="${Math.round(z * 20)}" w:lineRule="exact"/></w:pPr></w:p>` : '');
      return `${gap(p.before)}<w:tbl><w:tblPr><w:tblW w:w="${half * 2}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="140" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="${half}"/><w:gridCol w:w="${half}"/></w:tblGrid><w:tr><w:trPr><w:cantSplit/></w:trPr>${cell(p.cols[0])}${cell(p.cols[1])}</w:tr></w:tbl>${gap(p.after ?? 6)}`;
    }
    // A left-hanging number is followed by a tab.
    const [num, rest] = p.hang ? [/^\S+\s/.exec(p.t ?? '')?.[0].trim() ?? '', (p.t ?? '').replace(/^\S+\s/, '')] : ['', p.t ?? ''];
    return `<w:p>${ppr}${num ? run(num, p) + '<w:r><w:tab/></w:r>' : ''}${run(rest, p)}</w:p>`;
  };
  const latin = o.serif ? 'Times New Roman' : 'Arial';
  const ns = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const fieldOf = (f: string) => `<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> ${f} </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>`;
  const foot = o.foot?.split(/(\{p\}|\{n\})/).filter(Boolean).map((x) => (x === '{p}' ? fieldOf('PAGE') : x === '{n}' ? fieldOf('NUMPAGES') : `<w:r><w:t xml:space="preserve">${xml(x)}</w:t></w:r>`)).join('');
  const type = 'application/vnd.openxmlformats-officedocument.wordprocessingml';
  const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const box = new JSZip();
  // No entries for folders: strict readers expect only the parts of the document.
  const zip = { file: (name: string, text: string) => void box.file(name, text, { createFolders: false }) };
  zip.file('[Content_Types].xml', `${head}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${type}.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${type}.styles+xml"/>${foot ? `<Override PartName="/word/footer1.xml" ContentType="${type}.footer+xml"/>` : ''}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`);
  zip.file('_rels/.rels', `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`);
  zip.file('docProps/core.xml', `${head}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${xml(o.title ?? '')}</dc:title></cp:coreProperties>`);
  zip.file('word/_rels/document.xml.rels', `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/styles" Target="styles.xml"/>${foot ? `<Relationship Id="rId2" Type="${rel}/footer" Target="footer1.xml"/>` : ''}</Relationships>`);
  zip.file('word/styles.xml', `${head}<w:styles ${ns}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${latin}" w:hAnsi="${latin}" w:eastAsia="${latin}" w:cs="Nirmala UI"/><w:sz w:val="${base * 2}"/><w:szCs w:val="${base * 2}"/><w:lang w:val="en-IN" w:bidi="hi-IN"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`);
  const small = '<w:rPr><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr>';
  const sides = o.sides ? `<w:p><w:pPr><w:tabs><w:tab w:val="right" w:pos="${tw20(W - 2 * m)}"/></w:tabs><w:spacing w:before="0" w:after="60"/></w:pPr><w:r>${small}<w:t xml:space="preserve">${xml(o.sides[0])}</w:t></w:r><w:r><w:tab/></w:r><w:r>${small}<w:t xml:space="preserve">${xml(o.sides[1])}</w:t></w:r></w:p>` : '';
  if (foot) zip.file('word/footer1.xml', `${head}<w:ftr ${ns}>${sides}<w:p><w:pPr><w:jc w:val="center"/></w:pPr>${foot}</w:p></w:ftr>`);
  const first = o.first ? `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="${tw20(o.first)}" w:lineRule="exact"/></w:pPr></w:p>` : '';
  zip.file('word/document.xml', `${head}<w:document ${ns}><w:body>${first}${paras.map(para).join('')}<w:sectPr>${foot ? '<w:footerReference w:type="default" r:id="rId2"/>' : ''}<w:pgSz w:w="${tw20(W)}" w:h="${tw20(H)}"/><w:pgMar w:top="${tw20(m)}" w:right="${tw20(m)}" w:bottom="${tw20(m + (o.sides ? 6 : 0))}" w:left="${tw20(m)}" w:header="560" w:footer="560" w:gutter="0"/></w:sectPr></w:body></w:document>`);
  return box.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

// ---------------------------------------------------------------------------
// Printing: the pages as pictures in a hidden frame, so the printer gets exactly the preview
// ---------------------------------------------------------------------------
export async function printPages(doc: Doc) {
  // Every page is a picture of several megabytes while it waits for the printer.
  if (doc.pages.length > 40) throw new Error('This is a lot of paper. Download the PDF and print that.');
  const urls: string[] = [];
  for (let i = 0; i < doc.pages.length; i++) {
    const c = drawPage(doc, i, 200 / 25.4);
    urls.push(URL.createObjectURL(await canvasToBlob(c)));
    c.width = c.height = 0;
    await sleep(0);
  }
  const frame = h('iframe', { style: 'position:fixed;right:0;bottom:0;width:0;height:0;border:0', 'aria-hidden': 'true', title: 'Print' });
  document.body.append(frame);
  const d = frame.contentDocument!;
  d.title = doc.file;
  const st = d.createElement('style');
  st.textContent = `@page{size:${doc.w}mm ${doc.h}mm;margin:0}html,body{margin:0}img{display:block;width:${doc.w}mm;height:${doc.h - 0.2}mm;break-after:page}img:last-child{break-after:auto}`;
  d.head.append(st);
  await Promise.all(urls.map((u) => new Promise<void>((ok) => {
    const im = d.createElement('img');
    im.onload = im.onerror = () => ok();
    im.src = u;
    d.body.append(im);
  })));
  frame.contentWindow!.focus();
  frame.contentWindow!.print();
  // Phones go on reading the frame after print() has returned.
  setTimeout(() => {
    frame.remove();
    urls.forEach((u) => URL.revokeObjectURL(u));
  }, 120_000);
}

// ---------------------------------------------------------------------------
// The result side
// ---------------------------------------------------------------------------
export interface Paper {
  doc: Doc;
  /** Plain text for the Copy button. */
  text?: string;
  /** The same paper for Word. */
  word?: () => Promise<Blob>;
  /** Messages under the buttons: things to check, not errors. */
  warn?: string[];
}
export interface Result {
  el: HTMLElement;
  /** Draw now. */
  draw(): Promise<void>;
  /** Draw after a short pause in typing. */
  soon(): void;
}
export function result(signal: AbortSignal, make: () => Paper, o: { word?: boolean; copy?: boolean; handwriting?: () => boolean } = {}): Result {
  const pagesEl = h('div', { class: 'pp-pages', tabindex: 0, role: 'group', 'aria-label': 'Preview', onClick: () => pagesEl.classList.toggle('big'), onKeydown: (e: KeyboardEvent) => e.key === 'Enter' && pagesEl.classList.toggle('big') });
  const msg = h('div');
  const info = h('div', { class: 'tk-hint' });
  const hindi = h('div', { class: 'tk-hint', hidden: true }, 'Hindi letters are placed in the PDF as a sharp picture. They print well, but cannot be searched or copied there.');
  const bar = progressBar();
  bar.hidden = true;
  let paper: Paper | null = null;
  let running = 0;

  let turn = 0;
  async function draw() {
    const my = ++turn;
    try {
      await letters(!!o.handwriting?.());
      if (my !== turn && paper) return;
      paper = make();
      const { doc } = paper;
      const shown = Math.min(doc.pages.length, 8);
      const px = Math.min((shown > 2 ? 900 : 1200) / doc.w, 1700 / doc.h);
      setChildren(pagesEl, Array.from({ length: shown }, (_, i) => drawPage(doc, i, px)));
      pagesEl.hidden = false;
      setChildren(msg, (paper.warn ?? []).map((w) => h('div', { style: 'margin-bottom:8px' }, notice(w, 'warn'))));
      const n = doc.pages.length;
      info.textContent = `${n} page${n === 1 ? '' : 's'}, ${+doc.w.toFixed(1)} × ${+doc.h.toFixed(1)} mm${n > shown ? `, showing the first ${shown}` : ''}`;
      hindi.hidden = !deva.test(paper.text ?? '');
      zips.forEach((b) => (b.hidden = !(doc.names && n > 1)));
    } catch (e: any) {
      paper = null;
      pagesEl.hidden = true;
      info.textContent = '';
      hindi.hidden = true;
      setChildren(msg, notice(e?.message ?? String(e), 'error'));
    }
  }
  const act = (btn: HTMLButtonElement, fn: (p: Paper) => Promise<unknown> | unknown) => {
    btn.addEventListener('click', () => busy(btn, async () => {
      await sleep(0);
      await draw();
      if (!paper) {
        toast('Fix the form first', 'error');
        msg.scrollIntoView({ block: 'center' });
        return;
      }
      try {
        await fn(paper);
      } catch (e: any) {
        toast(e?.message ?? 'The file could not be made.', 'error', 4000);
      } finally {
        bar.hidden = true;
      }
    }));
    return btn;
  };
  const png = async (d: Doc, i: number) => {
    const c = drawPage(d, i, 200 / 25.4);
    const b = await canvasToBlob(c);
    c.width = c.height = 0;
    return b;
  };
  const stop = button('Stop', { size: 'sm', onClick: () => void running++ });
  const work = h('div', { class: 'tk-row', hidden: true }, h('div', { style: 'flex:1' }, bar), stop);
  /** Work through the pages with a progress bar. False when it was stopped or the page was left. */
  const each = async (d: Doc, fn: (i: number) => Promise<void> | void): Promise<boolean> => {
    const my = ++running;
    work.hidden = bar.hidden = d.pages.length < 4;
    try {
      for (let i = 0; i < d.pages.length; i++) {
        bar.set(i / d.pages.length);
        await sleep(0);
        if (signal.aborted || my !== running) return false;
        await fn(i);
      }
      return true;
    } finally {
      work.hidden = true;
    }
  };
  const zip = async (d: Doc, ext: 'pdf' | 'png') => {
    const files: { name: string; data: Blob }[] = [];
    const done = await each(d, async (i) => {
      const name = d.names?.[i] ? safeName(d.names[i]) : `${d.file}-${i + 1}`;
      files.push({ name: `${name}.${ext}`, data: ext === 'pdf' ? makePdf(d, i) : await png(d, i) });
    });
    if (done) await downloadZip(files, d.file + '.zip');
  };
  const pdf = async (d: Doc) => {
    const o = d.w > d.h ? 'landscape' : 'portrait';
    const out = new jsPDF({ unit: 'mm', format: [d.w, d.h], orientation: o, compress: true });
    const done = await each(d, (i) => {
      if (i) out.addPage([d.w, d.h], o);
      d.pages[i](new PdfSurf(out, d.w, d.h));
    });
    out.setProperties({ title: d.file, creator: 'Tuloza' });
    if (done) downloadBlob(out.output('blob'), d.file + '.pdf');
  };
  const pdfBtn = act(button('Download PDF', { icon: 'download', variant: 'primary' }), ({ doc }) => pdf(doc));
  const pngBtn = act(button('Picture', { icon: 'image' }), async ({ doc }) => (doc.pages.length === 1 ? downloadBlob(await png(doc, 0), doc.file + '.png') : zip(doc, 'png')));
  const zips = [act(button('One PDF each (ZIP)', { icon: 'file-archive' }), ({ doc }) => zip(doc, 'pdf'))];
  zips.forEach((b) => (b.hidden = true));
  const wordBtn = o.word && act(button('Word file', { icon: 'file-text' }), async (p) => downloadBlob(await p.word!(), p.doc.file + '.docx'));
  const copyBtn = o.copy && act(button('Copy text', { icon: 'copy' }), async (p) => (await copyText(p.text ?? ''), toast('Copied to clipboard')));
  const printBtn = act(button('Print', { icon: 'printer' }), ({ doc }) => printPages(doc));
  const el = h('div', { class: 'pp-prev', id: 'pp-result' },
    h('div', { class: 'tk-row' }, pdfBtn, zips, pngBtn, wordBtn, copyBtn, printBtn),
    work, msg, pagesEl, h('div', { class: 'tk-col', style: 'gap:4px' }, info, h('div', { class: 'tk-hint' }, 'Tap the page to make it larger or smaller.'), hindi, h('div', { class: 'tk-hint' }, 'Your draft is saved only in this browser. On a shared computer, press "Clear" when you are done.')));
  return { el, draw, soon: debounce(() => !signal.aborted && void draw(), 180) };
}

/** Small pages to choose a look from. */
export function looks(list: { id: string; label: string }[], value: string, page: (id: string) => Doc, onPick: (id: string) => void): { el: HTMLElement; soon(): void } {
  const holders = list.map(() => h('span'));
  const btns = list.map((t, i) =>
    h('button', { type: 'button', class: 'pp-look', 'aria-pressed': String(t.id === value), onClick: () => {
      btns.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
      onPick(t.id);
    } }, holders[i], h('span', null, t.label)));
  return {
    el: h('div', { class: 'pp-looks' }, btns),
    soon: debounce(() => list.forEach((t, i) => {
      try {
        const d = page(t.id);
        setChildren(holders[i], drawPage(d, 0, 200 / Math.max(d.w, d.h)));
      } catch {
        /* the message is shown next to the preview */
      }
    }), 500),
  };
}

/** On phones the pages are below the questions: a button to get there. */
export const jump = () =>
  h('div', { class: 'pp-jump' }, button('See the result', { icon: 'arrow-down', onClick: () => document.getElementById('pp-result')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }));
