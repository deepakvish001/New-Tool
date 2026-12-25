/** PDF to Word: an editable .docx, or one picture for each page. */
import type { ToolMount } from '../types';
import { button, checkbox, field, h, input, panel, row, segmented, setChildren, stack } from '../../lib/ui';
import { allRuns, type Block, type PageFlow, type Para, type Run } from './_office-flow';
import { fontName } from './_office-docx';
import { pdfToWord, type WordResult } from './_office-word';
import { note, oldFontNote, pdfInput, scanNotes, worker } from './_office-ui';
import { group, injectCss, outName, parsePages, resultPanel, showError } from './_ui';
import type { PdfSource } from './_doc';

const CSS = `
.pdfw-paper{max-height:70vh;overflow:auto;border-radius:16px;background:var(--field);padding:12px;display:flex;flex-direction:column;gap:12px}
.pdfw-page{background:#fff;color:#111;border-radius:6px;padding:clamp(14px,4vw,40px);box-shadow:0 1px 4px rgb(0 0 0/.14);font:15px/1.5 Arial,Helvetica,sans-serif;overflow-wrap:anywhere;color-scheme:light}
.pdfw-page p{margin:0 0 .55em}
.pdfw-page .h1{font-size:1.5em;line-height:1.25}.pdfw-page .h2{font-size:1.25em;line-height:1.3}.pdfw-page .h3{font-size:1.08em}
.pdfw-page .li{padding-left:1.6em;text-indent:-1.1em}
.pdfw-page .tb{overflow-x:auto;margin:.4em 0 .8em}
.pdfw-page table{border-collapse:collapse;font-size:.88em}
.pdfw-page td{padding:3px 7px;vertical-align:top;border:1px solid #d5dadd;overflow-wrap:normal}
.pdfw-page td p{margin:0}
.pdfw-page table.ruled td{border-color:#777}
.pdfw-page img{max-width:100%;height:auto;display:block;margin:.4em 0}
.pdfw-page hr{border:0;border-top:1px solid #999;margin:.5em 0}
.pdfw-no{color:#667;font-size:12px;text-align:right;margin-bottom:6px}
`;

/** The words, tables and pictures of the Word file, shown on the page. Not a print preview. */
function preview(r: WordResult, urls: string[], hindi: boolean): HTMLElement {
  const run = (q: Run) => {
    const s: string[] = [`font-family:"${fontName(q.font)}",Arial,sans-serif`, `color:${q.color}`];
    if (q.bold) s.push('font-weight:700');
    if (q.italic) s.push('font-style:italic');
    const deco = [q.under && 'underline', q.strike && 'line-through'].filter(Boolean).join(' ');
    if (deco) s.push('text-decoration:' + deco);
    if (q.shade) s.push('background:' + q.shade);
    return h(q.up === 'superscript' ? 'sup' : q.up ? 'sub' : 'span', { style: s.join(';') }, q.t.replace(/\t/g, '    '));
  };
  const para = (p: Para) => {
    if (!p.runs.length) return h('hr');
    return h('p', { class: p.heading ? `h${p.heading}` : p.mark ? 'li' : '', style: { textAlign: p.align === 'both' ? 'left' : p.align, background: p.shade ?? '', whiteSpace: 'pre-wrap' } }, p.mark ? run({ ...p.mark.run, t: (/^[\uF000-\uF0FF]$/.test(p.mark.text) ? '•' : p.mark.text) + ' ' }) : null, p.runs.map(run));
  };
  const block = (b: Block): HTMLElement | null => {
    if (b.kind === 'p') return para(b);
    if (b.kind === 'pic') {
      if (!b.data) return null;
      const url = URL.createObjectURL(new Blob([b.data.bytes as BlobPart], { type: `image/${b.data.ext}` }));
      urls.push(url);
      return h('img', { src: url, alt: '', style: `width:${Math.round((b.x1 - b.x0) * 1.33)}px` });
    }
    const t = b.t;
    const rows = Array.from({ length: t.ys.length - 1 }, (_, r) => h('tr', null, t.cells.filter((c) => c.r === r).sort((x, y) => x.c - y.c).map((c) => h('td', { colspan: c.cs, rowspan: c.rs, style: c.fill ? `background:${c.fill}` : '' }, (b.content.get(c) ?? []).map(block)))));
    return h('div', { class: 'tb' }, h('table', { class: t.ruled ? 'ruled' : '' }, rows));
  };
  const page = (f: PageFlow) => {
    const el = h('div', { class: 'pdfw-page' }, h('div', { class: 'pdfw-no' }, `${hindi ? 'पेज' : 'Page'} ${f.data.index + 1}`));
    if (f.scan) el.append(h('p', { style: 'color:#667' }, hindi ? 'यह पेज स्कैन है और फ़ोटो के रूप में रखा गया है।' : 'This page is a scan and is kept as a picture.'));
    for (const p of f.floats) if (p.how === 'float') el.append(block(p) ?? '');
    for (const p of f.parts) for (const c of p.cols) for (const b of c.blocks) el.append(block(b) ?? '');
    return el;
  };
  const paper = h('div', { class: 'pdfw-paper', tabindex: 0, 'data-no-translate': '' });
  let shown = 0;
  const more = button('Show more pages', { onClick: () => add() });
  const add = () => {
    for (const f of r.flows.slice(shown, shown + 5)) paper.append(page(f));
    shown += 5;
    more.hidden = shown >= r.flows.length;
  };
  add();
  return panel('What is in the Word file', h('div', { class: 'tk-hint' }, 'A quick look at the words, tables and pictures. Word shows the pages with their margins and columns.'), paper, more);
}

const mount: ToolMount = (root, ctx) => {
  injectCss('pdfw-css', CSS);
  const hindi = location.pathname.startsWith('/hi/');
  let src: PdfSource | null = null;
  let urls: string[] = [];
  const out = h('div', { class: 'tk-col' });
  const work = worker();
  const clear = () => {
    urls.forEach((u) => URL.revokeObjectURL(u));
    urls = [];
    setChildren(out);
  };

  const hint = h('span', { class: 'tk-hint' });
  const mode = segmented(
    [
      { value: 'text', label: 'Editable text' },
      { value: 'look', label: 'Looks the same' },
    ],
    { value: 'text', onChange: () => sync() },
  );
  const pages = input({ placeholder: 'All pages', attrs: { inputmode: 'text', autocomplete: 'off' } });
  const breaks = checkbox('Start every PDF page on a new page', { checked: true });
  const sync = () => {
    const look = mode.value === 'look';
    hint.textContent = look ? 'Each page becomes one picture. It looks like the PDF, but you can not change its words.' : 'You can change the words, tables and pictures in Word. Difficult layouts can move a little.';
    breaks.hidden = look;
  };
  sync();
  const go = button('Convert to Word', { variant: 'primary', icon: 'file-text', size: 'lg', onClick: () => void convert() });
  const settings = panel(
    'Settings',
    h('div', { class: 'tk-options' }, h('div', { class: 'tk-field w-full' }, group('Result', mode), hint), field('Pages (for example 1-3, 5)', pages), h('div', { class: 'tk-field is-check' }, breaks)),
    row(go),
  );
  settings.hidden = true;

  async function convert() {
    if (!src) return;
    const file = src;
    clear();
    let list: number[];
    try {
      list = pages.value.trim() ? parsePages(pages.value, file.pageCount, { unique: true }) : Array.from({ length: file.pageCount }, (_, i) => i);
    } catch (e) {
      showError(out, e);
      return;
    }
    go.disabled = true;
    try {
      const look = mode.value === 'look';
      const r = await work.run((signal) => pdfToWord(file, { pages: list, look, pageBreaks: breaks.input.checked, signal, progress: (f, p) => work.set(f, `Page ${p} of ${file.pageCount}…`) }));
      if (!r) {
        setChildren(out, note('info', 'Stopped. No file was made.'));
        return;
      }
      if (file !== src) return;
      show(r, look, list.length);
    } catch (e) {
      if (file === src) showError(out, e);
    } finally {
      go.disabled = false;
    }
  }

  function show(r: WordResult, look: boolean, n: number) {
    const notes: HTMLElement[] = [];
    if (look) notes.push(note('info', 'Each page is a picture. For words you can change, choose Editable text.'));
    notes.push(...scanNotes(r.scans, n, r.scans.length === n ? 'Each page is in the Word file as a picture.' : r.scans.length === 1 ? 'It is a picture in the Word file.' : 'In the Word file they are pictures.'));
    if (r.oldFonts.length) notes.push(oldFontNote(r.oldFonts));
    if (r.ocrPages) notes.push(note('info', 'This is a scan with a hidden text layer. The Word file holds that text without the photo, so read it through once: the text can have mistakes.'));
    if (r.unknown > 20 && r.unknown > r.counts.words * 0.15) notes.push(note('warn', 'Some letters in this PDF have no text code, so words can be missing. Compare the Word file with the PDF.'));
    if (r.slanted) notes.push(note('info', r.slanted === 1 ? '1 slanted or sideways text, such as a watermark, was left out.' : `${r.slanted} slanted or sideways texts, such as watermarks, were left out.`));
    let hasHindi = false;
    for (const f of r.flows) for (const p of f.parts) for (const c of p.cols) allRuns(c.blocks, (q) => (hasHindi ||= /[\u0900-\u097F]/.test(q.t)));
    if (hasHindi) notes.push(note('info', 'Hindi is stored as Unicode text in the font Nirmala UI, so you can edit, search and copy it.'));
    setChildren(
      out,
      notes,
      resultPanel({
        files: [{ name: outName(src!.base, '', 'docx'), blob: r.blob }],
        stats: look
          ? [{ label: 'Pages', value: n }]
          : [
              { label: 'Pages', value: n },
              { label: 'Words', value: r.counts.words.toLocaleString('en-IN') },
              { label: 'Tables', value: r.counts.tables },
              { label: 'Pictures', value: r.counts.pictures },
            ],
      }),
      look ? null : preview(r, urls, hindi),
    );
    out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  const { drop, status } = pdfInput({
    ctx,
    label: 'Drop a PDF to turn into Word',
    hint: 'The file stays on your device',
    onOpen: (s) => {
      work.stop();
      src = s;
      settings.hidden = false;
      go.disabled = false;
      clear();
    },
  });
  root.append(stack(drop, status, settings, work.el, out));
  return () => {
    work.stop();
    clear();
  };
};
export default mount;
