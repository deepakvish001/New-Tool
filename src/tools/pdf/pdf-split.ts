/** Split PDF: by ranges, every page, every N pages, N equal parts, or by clicking split points. */
import type { ToolMount } from '../types';
import { h, stack, panel, dropzone, button, setChildren, formatBytes, icon, busy, segmented, input, numberInput, progressBar, notice } from '../../lib/ui';
import { PdfSource } from './_doc';
import { pageGrid, pagesOf, zoomControl, type PageGrid } from './_thumbs';
import { extractPages } from './_build';
import { PDF_ACCEPT, resultPanel, showError, plural, parseGroups, formatPages, outName, group, injectCss, type OutFile } from './_ui';
import { saveLib } from './_doc';

const CSS = `
.pdfx-split .pdfx-thumb{border-width:2px;border-color:hsl(var(--gh) 70% 55% / .65)}
.pdfx-split .pdfx-thumb .pdfx-cap span:last-child{color:hsl(var(--gh) 60% 45%);font-weight:650}
[data-theme='dark'] .pdfx-split .pdfx-thumb .pdfx-cap span:last-child{color:hsl(var(--gh) 70% 70%)}
.pdfx-split .pdfx-thumb.cut::after{content:'';position:absolute;right:-10px;top:8px;bottom:8px;border-right:3px dashed var(--danger)}
.pdfx-split .pdfx-thumb.excluded{opacity:.35}
`;

type Mode = 'ranges' | 'each' | 'every' | 'parts' | 'click';

const mount: ToolMount = (root, ctx) => {
  injectCss('pdfx-split-css', CSS);
  const work = h('div', { class: 'tk-col' });
  const out = h('div', { class: 'tk-col' });
  let src: PdfSource | null = null;

  const drop = dropzone({ accept: PDF_ACCEPT, ctx, label: 'Drop a PDF to split or click to choose', onFiles: (f) => load(f[0]) });

  async function load(file: File) {
    setChildren(out);
    setChildren(work, h('div', { class: 'tk-row' }, h('div', { class: 'pdfx-spin' }), h('span', { class: 'tk-hint' }, `Opening ${file.name}…`)));
    try {
      src?.destroy();
      src = await PdfSource.open(file);
      drop.hidden = true;
      build(src);
    } catch (e) {
      showError(work, e);
    }
  }

  function build(s: PdfSource) {
    const n = s.pageCount;
    let mode: Mode = n > 1 ? 'ranges' : 'each';
    let groups: number[][] = [];
    let error = '';
    const cuts = new Set<number>(); // split after page index (click mode)
    const rangesIn = input({ value: n > 2 ? `1-${Math.ceil(n / 2)}, ${Math.ceil(n / 2) + 1}-${n}` : '1', placeholder: 'e.g. 1-3, 4-8, 9-last', attrs: { 'aria-label': 'Page ranges' } });
    const everyIn = numberInput({ value: Math.min(2, n), min: 1, max: n, attrs: { 'aria-label': 'Pages per file' } });
    const partsIn = numberInput({ value: Math.min(2, n), min: 1, max: n, attrs: { 'aria-label': 'Number of files' } });
    const nameIn = input({ value: '{name}-part-{n}', attrs: { 'aria-label': 'File names' }, mono: true });
    const errBox = h('div');
    const summary = h('div', { class: 'tk-hint' });
    const prog = progressBar();
    prog.hidden = true;

    const modeSeg = segmented(
      [
        { value: 'ranges', label: 'Custom ranges' },
        { value: 'each', label: 'Every page' },
        { value: 'every', label: 'Every N pages' },
        { value: 'parts', label: 'Equal parts' },
        { value: 'click', label: 'Click to split' },
      ],
      { value: mode, onChange: (v) => ((mode = v as Mode), compute()) },
    );
    const modeFields = {
      ranges: group('Ranges (one file per range)', rangesIn, 'Separate files with commas. Pages can repeat or be left out.'),
      every: group('Pages per file', everyIn),
      parts: group('Number of files', partsIn),
      click: h('div', { class: 'tk-hint' }, 'Click a page to split after it. Click again to remove the split.'),
      each: h('div', { class: 'tk-hint' }, `Creates ${plural(n, 'file')}, one for each page.`),
    } as Record<Mode, HTMLElement>;
    for (const inp of [rangesIn, everyIn, partsIn]) inp.addEventListener('input', () => compute());

    const grid: PageGrid = pageGrid({
      pages: pagesOf(s),
      size: 120,
      onClickPage: (_p, i) => {
        if (mode !== 'click') return;
        if (i >= n - 1) return;
        if (cuts.has(i)) cuts.delete(i);
        else cuts.add(i);
        compute();
      },
      caption: (p) => {
        const gi = groups.findIndex((g) => g.includes(p.index));
        return gi < 0 ? 'not included' : `file ${gi + 1}`;
      },
      decorate: (p, el, pos) => {
        const gi = groups.findIndex((g) => g.includes(p.index));
        el.style.setProperty('--gh', String(gi < 0 ? 0 : (gi * 67) % 360));
        el.classList.toggle('excluded', gi < 0);
        const isCut = mode === 'click' ? cuts.has(pos) : gi >= 0 && pos < n - 1 && groups.findIndex((g) => g.includes(pos + 1)) !== gi;
        el.classList.toggle('cut', isCut);
      },
    });
    grid.el.classList.add('pdfx-split');

    function compute() {
      for (const m of Object.keys(modeFields) as Mode[]) modeFields[m].hidden = m !== mode;
      error = '';
      try {
        const all = Array.from({ length: n }, (_, i) => i);
        if (mode === 'ranges') groups = parseGroups(rangesIn.value, n);
        else if (mode === 'each') groups = all.map((i) => [i]);
        else if (mode === 'every') {
          const k = Math.floor(Number(everyIn.value));
          if (!(k >= 1)) throw new Error('Enter how many pages each file should have.');
          groups = [];
          for (let i = 0; i < n; i += k) groups.push(all.slice(i, i + k));
        } else if (mode === 'parts') {
          const k = Math.floor(Number(partsIn.value));
          if (!(k >= 1)) throw new Error('Enter the number of files.');
          if (k > n) throw new Error(`The PDF has only ${plural(n, 'page')}, so it can be split into at most ${n} files.`);
          groups = [];
          const base = Math.floor(n / k);
          let extra = n % k;
          let at = 0;
          for (let i = 0; i < k; i++) {
            const len = base + (extra-- > 0 ? 1 : 0);
            groups.push(all.slice(at, at + len));
            at += len;
          }
        } else {
          groups = [];
          let start = 0;
          for (const c of [...cuts].sort((a, b) => a - b)) {
            groups.push(all.slice(start, c + 1));
            start = c + 1;
          }
          groups.push(all.slice(start));
        }
      } catch (e: any) {
        error = e.message;
        groups = [];
      }
      setChildren(errBox, error ? notice(error, 'error') : null);
      summary.textContent = groups.length ? `${plural(groups.length, 'file')} will be created: ${groups.map((g) => formatPages(g)).slice(0, 12).join(' | ')}${groups.length > 12 ? ' …' : ''}` : '';
      splitBtn.disabled = !groups.length;
      grid.render();
    }

    const splitBtn = button('Split PDF', {
      variant: 'primary',
      size: 'lg',
      icon: 'scissors',
      onClick: () =>
        busy(splitBtn, async () => {
          setChildren(out);
          prog.hidden = false;
          try {
            const doc = await s.lib();
            const files: OutFile[] = [];
            const pattern = nameIn.value.trim() || '{name}-part-{n}';
            const width = String(groups.length).length;
            for (let i = 0; i < groups.length; i++) {
              prog.set(i / groups.length);
              const g = groups[i];
              const part = await extractPages(doc, g);
              const name =
                pattern
                  .replace(/\{name\}/g, s.base)
                  .replace(/\{n\}/g, String(i + 1).padStart(width, '0'))
                  .replace(/\{pages\}/g, formatPages(g).replace(/[ ,]+/g, '_'))
                  .replace(/[\\/:*?"<>|]+/g, '-') + '.pdf';
              files.push({ name, blob: await saveLib(part) });
              await new Promise((r) => setTimeout(r));
            }
            prog.set(1);
            setChildren(
              out,
              resultPanel({
                files,
                zipName: outName(s.name, '-split', 'zip'),
                message: `Split into ${plural(files.length, 'file')}.`,
                stats: [
                  { label: 'Files', value: files.length },
                  { label: 'Total size', value: formatBytes(files.reduce((a, f) => a + f.blob.size, 0)) },
                ],
              }),
            );
            out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          } catch (e) {
            showError(out, e);
          } finally {
            prog.hidden = true;
          }
        }, 'Splitting…'),
    });

    setChildren(
      work,
      h(
        'div',
        { class: 'tk-file' },
        icon('file-text'),
        h('span', { class: 'tk-file-name' }, s.name),
        h('span', { class: 'tk-file-size' }, `${plural(n, 'page')} · ${formatBytes(s.size)}`),
        button('Change file', { size: 'sm', variant: 'ghost', icon: 'refresh-cw', onClick: () => ((drop.hidden = false), setChildren(work), setChildren(out), drop.click()) }),
      ),
      panel(
        'How to split',
        h('div', { class: 'tk-col' }, modeSeg, ...Object.values(modeFields), errBox, group('File names', nameIn, 'Use {name} for the original name, {n} for the part number and {pages} for the page range.')),
      ),
      panel({ title: 'Preview', actions: [zoomControl(grid, 120)] }, grid.el),
      h('div', { class: 'tk-row' }, splitBtn, summary),
      prog,
    );
    compute();
  }

  root.append(stack(drop, work, out));
  return () => src?.destroy();
};

export default mount;
