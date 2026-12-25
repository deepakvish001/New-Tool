/** Merge PDF: combine several PDFs (with optional page ranges per file) into one. */
import type { ToolMount } from '../types';
import { h, stack, panel, dropzone, button, setChildren, formatBytes, icon, busy, toast, checkbox, input, progressBar } from '../../lib/ui';
import { PdfSource, PDFDocument, saveLib } from './_doc';
import { addOutline } from './_build';
import { copyWhole } from './_whole';
import type { PDFRef } from '@cantoo/pdf-lib';
import { thumbImage } from './_thumbs';
import { PDF_ACCEPT, resultPanel, showError, plural, parsePages, injectCss } from './_ui';

const CSS = `
.pdfx-mlist{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:14px}
.pdfx-mcard{position:relative;border:1.5px solid transparent;border-radius:14px;background:var(--card);padding:10px;display:flex;flex-direction:column;gap:8px;min-width:0;transition:border-color .15s,box-shadow .15s,opacity .15s}
.pdfx-mcard:hover{border-color:var(--border-strong)}
.pdfx-mcard.dragging{opacity:.35}
.pdfx-mcard.drop-before{box-shadow:-5px 0 0 -1px var(--accent)}
.pdfx-mcard.drop-after{box-shadow:5px 0 0 -1px var(--accent)}
.pdfx-mcard .pdfx-ti{aspect-ratio:1;border-radius:9px;background:var(--surface-2);display:grid;place-items:center;overflow:hidden;cursor:grab}
.pdfx-mcard .pdfx-ti img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 1px 3px rgba(0,0,0,.18));pointer-events:none}
.pdfx-mcard .pdfx-num{position:absolute;top:16px;left:16px;min-width:24px;height:24px;padding:0 6px;border-radius:99px;background:var(--pick);color:var(--pick-ink);font-size:.86rem;font-weight:700;display:grid;place-items:center}
.pdfx-mcard .pdfx-mname{font-weight:600;font-size:.92rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pdfx-mcard .pdfx-mmeta{font-size:.86rem;color:var(--text-3)}
.pdfx-mcard .pdfx-mbar{display:flex;gap:2px;justify-content:flex-end}
.pdfx-mcard .tk-input{height:32px;font-size:.9rem}
.pdfx-mcard .pdfx-merr{font-size:.86rem;color:var(--danger)}
`;

interface Item {
  src: PdfSource;
  range: string;
}

const mount: ToolMount = (root, ctx) => {
  injectCss('pdfx-merge-css', CSS);
  let items: Item[] = [];
  const list = h('div', { class: 'pdfx-mlist' });
  const out = h('div', { class: 'tk-col' });
  const summary = h('span', { class: 'tk-hint' });
  const prog = progressBar();
  prog.hidden = true;
  const loading = h('div', { class: 'tk-row', hidden: true }, h('div', { class: 'pdfx-spin' }), h('span', { class: 'tk-hint' }, 'Opening files…'));

  const drop = dropzone({
    accept: PDF_ACCEPT,
    multiple: true,
    ctx,
    label: 'Drop PDF files here or click to choose',
    hint: 'Add as many as you like · You can add more later · Files stay on your device',
    onFiles: (f) => add(f),
  });

  async function add(files: File[]) {
    loading.hidden = false;
    for (const f of files) {
      try {
        const src = await PdfSource.open(f);
        items.push({ src, range: '' });
        render();
      } catch (e: any) {
        toast(e?.message ?? String(e), 'error');
      }
    }
    loading.hidden = true;
    render();
  }

  function pagesFor(it: Item): number[] {
    return it.range.trim() ? parsePages(it.range, it.src.pageCount) : Array.from({ length: it.src.pageCount }, (_, i) => i);
  }

  let dragFrom = -1;
  function render() {
    workspace.hidden = items.length === 0;
    drop.classList.toggle('compact', items.length > 0);
    setChildren(
      list,
      items.map((it, i) => {
        const err = h('div', { class: 'pdfx-merr' });
        const rangeIn = input({
          value: it.range,
          placeholder: `All pages (1-${it.src.pageCount})`,
          attrs: { 'aria-label': `Pages of ${it.src.name}` },
          onInput: (v) => {
            it.range = v;
            try {
              pagesFor(it);
              err.textContent = '';
            } catch (e: any) {
              err.textContent = e.message;
            }
            updateSummary();
          },
        });
        const card = h(
          'div',
          { class: 'pdfx-mcard', draggable: 'true' },
          thumbImage({ key: '', src: it.src, index: 0, rotation: 0 }),
          h('span', { class: 'pdfx-num' }, String(i + 1)),
          h('div', null, h('div', { class: 'pdfx-mname', title: it.src.name }, it.src.name), h('div', { class: 'pdfx-mmeta' }, `${plural(it.src.pageCount, 'page')} · ${formatBytes(it.src.size)}${it.src.encrypted ? ' · unlocked' : ''}`)),
          rangeIn,
          err,
          h(
            'div',
            { class: 'pdfx-mbar' },
            button('', { size: 'sm', variant: 'ghost', icon: 'arrow-left', title: 'Move earlier', disabled: i === 0, onClick: () => move(i, i - 1) }),
            button('', { size: 'sm', variant: 'ghost', icon: 'arrow-right', title: 'Move later', disabled: i === items.length - 1, onClick: () => move(i, i + 1) }),
            button('', { size: 'sm', variant: 'ghost', icon: 'copy', title: 'Add this file again', onClick: () => (items.splice(i + 1, 0, { src: it.src, range: it.range }), render()) }),
            button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Remove', onClick: () => (items.splice(i, 1), render()) }),
          ),
        );
        card.addEventListener('dragstart', (e) => {
          if ((e.target as HTMLElement).tagName === 'INPUT') return e.preventDefault();
          dragFrom = i;
          card.classList.add('dragging');
          e.dataTransfer?.setData('text/plain', String(i));
          if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
        });
        card.addEventListener('dragend', () => {
          card.classList.remove('dragging');
          list.querySelectorAll('.drop-before,.drop-after').forEach((n) => n.classList.remove('drop-before', 'drop-after'));
        });
        card.addEventListener('dragover', (e) => {
          if (dragFrom < 0) return;
          e.preventDefault();
          const r = card.getBoundingClientRect();
          const after = e.clientX > r.left + r.width / 2;
          card.classList.toggle('drop-after', after);
          card.classList.toggle('drop-before', !after);
        });
        card.addEventListener('dragleave', () => card.classList.remove('drop-before', 'drop-after'));
        card.addEventListener('drop', (e) => {
          if (dragFrom < 0) return;
          e.preventDefault();
          e.stopPropagation();
          const r = card.getBoundingClientRect();
          let to = i + (e.clientX > r.left + r.width / 2 ? 1 : 0);
          const from = dragFrom;
          dragFrom = -1;
          if (from < to) to--;
          move(from, to);
        });
        return card;
      }),
    );
    updateSummary();
  }

  function move(a: number, b: number) {
    if (b < 0 || b >= items.length || a === b) return;
    const [x] = items.splice(a, 1);
    items.splice(b, 0, x);
    render();
  }

  function updateSummary() {
    let pages = 0;
    let bad = false;
    for (const it of items) {
      try {
        pages += pagesFor(it).length;
      } catch {
        bad = true;
      }
    }
    summary.textContent = bad ? 'Fix the page ranges marked in red.' : `${plural(items.length, 'file')} · ${plural(pages, 'page')} in total`;
    mergeBtn.disabled = items.length < 1 || bad;
  }

  const optBlank = checkbox('Add a blank page after files with an odd page count (double-sided printing)');
  const optOutline = checkbox('Add a bookmark for each file', { checked: true });
  const optMeta = checkbox('Keep the title and author of the first file', { checked: true });
  const nameIn = input({ value: 'merged.pdf', attrs: { 'aria-label': 'Output file name', style: 'max-width:280px' } });

  const mergeBtn = button('Merge PDF', {
    variant: 'primary',
    size: 'lg',
    icon: 'layers',
    onClick: () =>
      busy(mergeBtn, async () => {
        setChildren(out);
        prog.hidden = false;
        prog.set(0);
        try {
          const blob = await merge();
          let name = nameIn.value.trim() || 'merged.pdf';
          if (!/\.pdf$/i.test(name)) name += '.pdf';
          const pages = items.reduce((n, it) => n + pagesFor(it).length, 0);
          setChildren(
            out,
            resultPanel({
              files: [{ name, blob }],
              message: `Merged ${plural(items.length, 'file')} into one PDF.`,
              stats: [
                { label: 'Pages', value: pages },
                { label: 'Files merged', value: items.length },
                { label: 'Size', value: formatBytes(blob.size) },
              ],
            }),
          );
          out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        } catch (e) {
          showError(out, e);
        } finally {
          prog.hidden = true;
        }
      }, 'Merging…'),
  });

  async function merge(): Promise<Blob> {
    if (!items.length) throw new Error('Add at least one PDF.');
    const outDoc = await PDFDocument.create();
    const bookmarks: { title: string; ref: PDFRef }[] = [];
    const cache = new Map<PdfSource, PDFDocument>();
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      prog.set(i / items.length);
      let doc = cache.get(it.src);
      if (!doc) {
        doc = await it.src.lib();
        cache.set(it.src, doc);
      }
      const idx = pagesFor(it);
      const pages = await copyWhole(outDoc, doc, idx);
      pages.forEach((p, j) => {
        outDoc.addPage(p);
        if (j === 0) bookmarks.push({ title: it.src.name.replace(/\.pdf$/i, ''), ref: p.ref });
      });
      if (optBlank.input.checked && idx.length % 2 === 1 && i < items.length - 1) {
        const last = pages[pages.length - 1];
        const { width, height } = last.getSize();
        outDoc.addPage([width, height]);
      }
      if (i === 0 && optMeta.input.checked) {
        const t = doc.getTitle();
        const a = doc.getAuthor();
        if (t) outDoc.setTitle(t);
        if (a) outDoc.setAuthor(a);
      }
    }
    if (optOutline.input.checked && bookmarks.length > 1) addOutline(outDoc, bookmarks);
    prog.set(1);
    return saveLib(outDoc);
  }

  const workspace = h(
    'div',
    { class: 'tk-col' },
    panel(
      {
        title: 'Files to merge',
        actions: [
          button('A→Z', { size: 'sm', variant: 'ghost', title: 'Sort by name', onClick: () => (items.sort((a, b) => a.src.name.localeCompare(b.src.name, undefined, { numeric: true })), render()) }),
          button('Reverse', { size: 'sm', variant: 'ghost', icon: 'arrow-left-right', onClick: () => (items.reverse(), render()) }),
          button('Clear', { size: 'sm', variant: 'ghost', icon: 'trash', onClick: () => ((items = []), render()) }),
        ],
      },
      h('div', { class: 'tk-hint', style: 'margin-bottom:10px' }, 'Drag the cards to change the order. Leave the page box empty to include all pages, or type ranges like 1-3, 6, 9-last.'),
      list,
      loading,
    ),
    panel('Options', h('div', { class: 'tk-col', style: 'gap:2px' }, optOutline, optBlank, optMeta)),
    h('div', { class: 'tk-row' }, mergeBtn, h('label', { class: 'tk-row', style: 'gap:6px' }, icon('pen-line'), nameIn), summary),
    prog,
  );
  workspace.hidden = true;
  root.append(stack(drop, workspace, out));
  return () => items.forEach((i) => i.src.destroy());
};

export default mount;
