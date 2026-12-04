/** Page Organizer: visual grid to reorder, rotate, delete, duplicate pages, insert blanks and combine PDFs. */
import type { ToolMount } from '../types';
import { h, stack, panel, dropzone, button, setChildren, formatBytes, row, icon, busy, pickFiles, toast, select, type Child } from '../../lib/ui';
import { PdfSource, saveLib } from './_doc';
import { pageGrid, pagesOf, selectionBar, zoomControl, newKey, type PageRef, type PageGrid } from './_thumbs';
import { assemble } from './_build';
import { PDF_ACCEPT, resultPanel, showError, plural, outName, PAPER } from './_ui';

const mount: ToolMount = (root, ctx) => {
  const sources: PdfSource[] = [];
  const work = h('div', { class: 'tk-col' });
  const out = h('div', { class: 'tk-col' });
  let grid: PageGrid | null = null;
  const history: PageRef[][] = [];
  const future: PageRef[][] = [];
  const snap = (pages: readonly PageRef[]) => pages.map((p) => ({ ...p }));

  const drop = dropzone({
    accept: PDF_ACCEPT,
    multiple: true,
    ctx,
    label: 'Drop one or more PDFs here or click to choose',
    hint: 'Pages from several PDFs can be combined · Files stay on your device',
    onFiles: (f) => addFiles(f),
  });

  async function addFiles(files: File[], at?: number) {
    const status = h('div', { class: 'tk-row' }, h('div', { class: 'pdfx-spin' }), h('span', { class: 'tk-hint' }, 'Opening…'));
    if (!grid) setChildren(work, status);
    else work.prepend(status);
    const added: PageRef[] = [];
    for (const f of files) {
      try {
        const s = await PdfSource.open(f);
        sources.push(s);
        added.push(...pagesOf(s));
      } catch (e: any) {
        toast(e?.message ?? String(e), 'error');
      }
    }
    status.remove();
    if (!added.length) return;
    if (!grid) build(added);
    else {
      const pages = [...grid.pages];
      pages.splice(at ?? pages.length, 0, ...added);
      grid.setPages(pages);
      commit();
    }
    drop.hidden = true;
  }

  const info = h('span', { class: 'tk-hint' });
  const undoBtn = button('', { size: 'sm', icon: 'undo-2', title: 'Undo (Ctrl+Z)', onClick: () => undo() });
  const redoBtn = button('', { size: 'sm', icon: 'redo-2', title: 'Redo (Ctrl+Y)', onClick: () => redo() });

  const sig = (pages: readonly PageRef[]) => pages.map((p) => `${p.key}:${p.rotation}`).join('|');
  /** Push the previous state if the pages changed since the last commit. */
  function commit() {
    if (!grid) return;
    if (sig(grid.pages) === sig(lastPages)) return;
    history.push(lastPages);
    if (history.length > 100) history.shift();
    future.length = 0;
    lastPages = snap(grid.pages);
    update();
  }
  function undo() {
    if (!grid || !history.length) return;
    future.push(snap(grid.pages));
    const prev = history.pop()!;
    grid.setPages(prev);
    lastPages = snap(prev);
    update();
  }
  function redo() {
    if (!grid || !future.length) return;
    history.push(snap(grid.pages));
    const next = future.pop()!;
    grid.setPages(next);
    lastPages = snap(next);
    update();
  }
  function syncUndo() {
    undoBtn.disabled = !history.length;
    redoBtn.disabled = !future.length;
  }
  function update() {
    if (!grid) return;
    const n = grid.pages.length;
    const sel = grid.selected.size;
    info.textContent = `${plural(n, 'page')}${sources.length > 1 ? ` from ${plural(sources.length, 'file')}` : ''}${sel ? ` · ${sel} selected` : ''}`;
    syncUndo();
    for (const b of selButtons) b.disabled = !sel;
  }

  const selButtons: HTMLButtonElement[] = [];
  let lastPages: PageRef[] = [];

  function build(initial: PageRef[]) {
    grid = pageGrid({
      pages: initial,
      selectable: true,
      reorder: true,
      actions: ['rotate', 'duplicate', 'delete'],
      onChange: () => commit(),
      onSelect: update,
    });
    lastPages = snap(grid.pages);
    const g = grid;
    const target = () => (g.selected.size ? g.selectedPages() : g.pages);
    const mutate = (fn: () => void) => {
      fn();
      commit();
    };
    const sb = (label: string, ic: string, fn: () => void, title?: string) => {
      const b = button(label, { size: 'sm', icon: ic, onClick: fn, title });
      selButtons.push(b);
      return b;
    };
    const blankSize = select(
      [
        { value: 'match', label: 'Same size as neighbour' },
        ...Object.keys(PAPER).map((k) => ({ value: k, label: k })),
      ],
      { value: 'match', attrs: { 'aria-label': 'Blank page size', style: 'height:30px;width:auto;font-size:.8rem' } },
    );
    const insertBlank = async () => {
      const sel = g.selectedPages();
      const after = sel.length ? g.pages.indexOf(sel[sel.length - 1]) : g.pages.length - 1;
      let size = { width: 595.28, height: 841.89 };
      if (blankSize.value !== 'match') size = { width: PAPER[blankSize.value][0], height: PAPER[blankSize.value][1] };
      else {
        const ref = g.pages[Math.max(0, after)];
        if (ref?.src) {
          const inf = await ref.src.pageInfo(ref.index);
          size = { width: inf.width, height: inf.height };
          if (ref.rotation % 180) size = { width: size.height, height: size.width };
        } else if (ref?.blank) size = ref.blank;
      }
      mutate(() => {
        const pages = [...g.pages];
        pages.splice(after + 1, 0, { key: newKey(), src: null, index: -1, rotation: 0, blank: size });
        g.setPages(pages);
      });
    };
    const toolbar = h(
      'div',
      { class: 'tk-col', style: 'gap:10px' },
      h(
        'div',
        { class: 'tk-row between' },
        row(undoBtn, redoBtn, info),
        row(
          button('Add PDF', {
            size: 'sm',
            icon: 'plus',
            onClick: async () => {
              const f = await pickFiles(PDF_ACCEPT, true);
              if (f.length) {
                const sel = g.selectedPages();
                await addFiles(f, sel.length ? g.pages.indexOf(sel[sel.length - 1]) + 1 : undefined);
              }
            },
          }),
          button('Insert blank', { size: 'sm', icon: 'file', onClick: insertBlank, title: 'Insert a blank page after the selection (or at the end)' }),
          blankSize,
          zoomControl(g),
        ),
      ),
      h(
        'div',
        { class: 'tk-row between' },
        selectionBar(g),
        row(
          sb('', 'rotate-ccw', () => mutate(() => g.rotate(g.selected, -90)), 'Rotate selected left'),
          sb('', 'rotate-cw', () => mutate(() => g.rotate(g.selected, 90)), 'Rotate selected right'),
          sb('Duplicate', 'copy', () =>
            mutate(() => {
              const ks = g.selected;
              const pages: PageRef[] = [];
              for (const p of g.pages) {
                pages.push(p);
                if (ks.has(p.key)) pages.push({ ...p, key: newKey() });
              }
              g.setPages(pages);
            }),
          ),
          sb('Delete', 'trash', () => mutate(() => g.remove([...g.selected]))),
          button('Reverse', { size: 'sm', icon: 'arrow-left-right', onClick: () => mutate(() => {
            const sel = target();
            if (sel.length === g.pages.length) return g.setPages([...g.pages].reverse());
            const pos = sel.map((p) => g.pages.indexOf(p));
            const rev = [...sel].reverse();
            const pages = [...g.pages];
            pos.forEach((at, i) => (pages[at] = rev[i]));
            g.setPages(pages);
          }), title: 'Reverse the selected pages (or all)' }),
        ),
      ),
    );

    const name = h('input', { class: 'tk-input', value: outName(sources[0]?.name ?? 'document.pdf', '-organized'), 'aria-label': 'File name', style: 'max-width:320px' });
    const saveBtn = button('Save PDF', {
      variant: 'primary',
      size: 'lg',
      icon: 'download',
      onClick: () =>
        busy(saveBtn, async () => {
          setChildren(out);
          try {
            if (!g.pages.length) throw new Error('There are no pages left. Add a PDF or undo.');
            const doc = await assemble(g.pages);
            const blob = await saveLib(doc);
            let fname = name.value.trim() || 'organized.pdf';
            if (!/\.pdf$/i.test(fname)) fname += '.pdf';
            setChildren(out, resultPanel({ files: [{ name: fname, blob }], message: `Saved ${plural(g.pages.length, 'page')}.`, stats: [{ label: 'Pages', value: g.pages.length }, { label: 'Size', value: formatBytes(blob.size) }] }));
            out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          } catch (e) {
            showError(out, e);
          }
        }, 'Saving…'),
    });

    setChildren(
      work,
      panel(
        { title: 'Pages' },
        toolbar,
        h('div', { class: 'tk-hint', style: 'margin:10px 0' }, 'Drag to reorder · click to select (Shift+click for a range) · hover a page for quick actions · keys: R rotate, Delete remove, Ctrl+arrows move.'),
        g.el,
      ),
      h('div', { class: 'tk-row' }, saveBtn, h('label', { class: 'tk-row', style: 'gap:6px' }, icon('pen-line'), name)),
    );
    update();
  }

  const onKey = (e: KeyboardEvent) => {
    if (!grid || !root.isConnected) return;
    const t = e.target as HTMLElement;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
      e.preventDefault();
      undo();
    } else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) {
      e.preventDefault();
      redo();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a' && root.contains(document.activeElement)) {
      e.preventDefault();
      grid.setSelected(grid.pages.map((p) => p.key));
    }
  };
  document.addEventListener('keydown', onKey);
  ctx.signal.addEventListener('abort', () => document.removeEventListener('keydown', onKey));

  root.append(stack(drop, work, out) as Child as HTMLElement);
  return () => sources.forEach((s) => s.destroy());
};

export default mount;
