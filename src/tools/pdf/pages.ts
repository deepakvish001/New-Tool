/**
 * Page-level tools sharing the thumbnail grid:
 * reorder, rotate, delete, duplicate, reverse, extract, odd/even, remove by range / blank pages.
 */
import { h, button, segmented, input, numberInput, field, row, setChildren, range, type Child } from '../../lib/ui';
import { pageTool, toFile } from './_pagetool';
import { assemble, extractPages } from './_build';
import { formatPages, outName, parsePages, plural, group, type OutFile } from './_ui';
import { newKey, type PageRef } from './_thumbs';

const selectedOrAll = (pages: PageRef[], sel: Set<string>) => (sel.size ? pages.filter((p) => sel.has(p.key)) : pages);

// ---------------------------------------------------------------------------
const reorder = pageTool({
  intro: 'Drag pages to change their order. Click to select several pages and drag them together. Keyboard: arrow keys move focus, Ctrl+arrow moves the page.',
  selectionBar: true,
  grid: { selectable: true, reorder: true },
  setup({ src, grid }) {
    const original = [...grid.pages];
    const move = (toStart: boolean) => {
      const sel = grid.selectedPages();
      if (!sel.length) return;
      const rest = grid.pages.filter((p) => !grid.selected.has(p.key));
      grid.setPages(toStart ? [...sel, ...rest] : [...rest, ...sel]);
    };
    return {
      gridActions: [
        button('Move to start', { size: 'sm', icon: 'arrow-left', onClick: () => move(true) }),
        button('Move to end', { size: 'sm', icon: 'arrow-right', onClick: () => move(false) }),
        button('Reverse', { size: 'sm', icon: 'arrow-left-right', onClick: () => grid.setPages([...grid.pages].reverse()) }),
        button('Reset', { size: 'sm', variant: 'ghost', icon: 'undo-2', onClick: () => grid.setPages(original) }),
      ],
      runLabel: 'Save reordered PDF',
      summary: () => {
        const changed = grid.pages.some((p, i) => p.index !== i);
        return changed ? `New order: ${grid.pages.map((p) => p.index + 1).join(', ').slice(0, 120)}` : 'Order unchanged';
      },
      async run() {
        const doc = await assemble(grid.pages);
        return { files: [await toFile(doc, outName(src.name, '-reordered'))], message: 'Pages reordered.' };
      },
    };
  },
});

// ---------------------------------------------------------------------------
const rotate = pageTool({
  selectionBar: true,
  grid: { selectable: true, actions: ['rotate'] },
  setup({ src, grid }) {
    const target = () => selectedOrAll(grid.pages, grid.selected).map((p) => p.key);
    const orient = (land: boolean) => {
      Promise.all(grid.pages.map((p) => src.pageInfo(p.index))).then((infos) => {
        grid.setSelected(
          grid.pages
            .filter((p, i) => {
              const r = p.rotation % 180 !== 0;
              const l = infos[i].width > infos[i].height;
              return (r ? !l : l) === land;
            })
            .map((p) => p.key),
        );
      });
    };
    return {
      hint: 'Rotate single pages with the buttons on each thumbnail, or select pages and use the buttons below. With nothing selected, the buttons rotate every page.',
      gridActions: [
        button('Left', { size: 'sm', icon: 'rotate-ccw', onClick: () => grid.rotate(target(), -90) }),
        button('Right', { size: 'sm', icon: 'rotate-cw', onClick: () => grid.rotate(target(), 90) }),
        button('180°', { size: 'sm', icon: 'refresh-cw', onClick: () => grid.rotate(target(), 180) }),
        button('Select landscape', { size: 'sm', variant: 'ghost', onClick: () => orient(true) }),
        button('Select portrait', { size: 'sm', variant: 'ghost', onClick: () => orient(false) }),
        button('Reset', { size: 'sm', variant: 'ghost', icon: 'undo-2', onClick: () => (grid.pages.forEach((p) => (p.rotation = 0)), grid.render()) }),
      ],
      runLabel: 'Save rotated PDF',
      summary: () => {
        const n = grid.pages.filter((p) => p.rotation % 360 !== 0).length;
        return n ? `${plural(n, 'page')} will be rotated` : 'No pages rotated yet';
      },
      async run() {
        if (!grid.pages.some((p) => p.rotation)) throw new Error('Rotate at least one page first.');
        const doc = await assemble(grid.pages);
        return { files: [await toFile(doc, outName(src.name, '-rotated'))], message: 'Rotation saved. The page contents were not re-rendered, so quality is unchanged.' };
      },
    };
  },
});

// ---------------------------------------------------------------------------
function markTool(o: { suffix: string; label: string; intro: string; blankDetect?: boolean }) {
  return pageTool({
    intro: o.intro,
    grid: { clickMarks: 'delete', markLabel: 'Removed', actions: ['mark'] },
    setup({ src, grid, refresh }) {
      const spec = input({ placeholder: 'e.g. 2-4, 9, last', attrs: { 'aria-label': 'Pages to remove' } });
      const err = h('div');
      spec.addEventListener('input', () => {
        setChildren(err);
        if (!spec.value.trim()) {
          grid.pages.forEach((p) => (p.mark = undefined));
          grid.render();
          refresh();
          return;
        }
        try {
          const idx = new Set(parsePages(spec.value, src.pageCount));
          grid.pages.forEach((p) => (p.mark = idx.has(p.index) ? 'delete' : undefined));
          grid.render();
          refresh();
        } catch (e: any) {
          setChildren(err, h('span', { class: 'tk-hint', style: 'color:var(--danger)' }, e.message));
        }
      });
      const syncSpec = () => {
        spec.value = formatPages(grid.pages.filter((p) => p.mark).map((p) => p.index));
      };
      const controls: Child[] = [
        field('Pages to remove', spec, 'Click thumbnails or type ranges. Use "last" for the final page.'),
        err,
      ];
      if (o.blankDetect) {
        let threshold = 99.5;
        const thrLabel = h('span', { class: 'tk-val' }, '99.5%');
        const thr = range({ min: 95, max: 100, step: 0.1, value: threshold, onInput: (v) => ((threshold = v), (thrLabel.textContent = `${v}%`)) });
        const status = h('span', { class: 'tk-hint' });
        const detectBtn = button('Detect blank pages', {
          icon: 'search',
          onClick: async () => {
            detectBtn.disabled = true;
            let found = 0;
            for (let i = 0; i < grid.pages.length; i++) {
              const p = grid.pages[i];
              status.textContent = `Checking page ${i + 1} of ${grid.pages.length}…`;
              const c = await src.render(p.index, { fit: { w: 160, h: 160 }, annotations: true });
              if (whiteness(c) * 100 >= threshold) {
                p.mark = 'delete';
                found++;
              }
            }
            grid.render();
            syncSpec();
            refresh();
            status.textContent = found ? `Found ${plural(found, 'blank page')}. Review the marked pages below.` : 'No blank pages found. Try lowering the sensitivity.';
            detectBtn.disabled = false;
          },
        });
        controls.push(
          h(
            'div',
            { class: 'tk-field' },
            h('label', { class: 'tk-label' }, h('span', null, 'Blank page sensitivity (share of white pixels)'), thrLabel),
            thr,
            h('span', { class: 'tk-hint' }, 'Lower values also catch pages with scanner noise or a page number.'),
          ),
          row(detectBtn, status),
        );
      }
      return {
        controls: h('div', { class: 'tk-col' }, controls),
        hint: 'Click a page to mark or unmark it.',
        gridActions: [
          button('Clear marks', { size: 'sm', variant: 'ghost', icon: 'undo-2', onClick: () => (grid.pages.forEach((p) => (p.mark = undefined)), grid.render(), syncSpec(), refresh()) }),
        ],
        runLabel: o.label,
        runIcon: 'trash',
        summary: () => {
          syncSpecIfIdle();
          const n = grid.pages.filter((p) => p.mark).length;
          return n ? `${plural(n, 'page')} will be removed, ${plural(grid.pages.length - n, 'page')} kept` : 'No pages marked';
        },
        async run() {
          const keep = grid.pages.filter((p) => !p.mark);
          if (keep.length === grid.pages.length) throw new Error('Mark at least one page to remove.');
          if (!keep.length) throw new Error('You cannot remove every page. Keep at least one.');
          const doc = await assemble(keep);
          return {
            files: [await toFile(doc, outName(src.name, o.suffix))],
            message: `Removed ${plural(grid.pages.length - keep.length, 'page')}. ${plural(keep.length, 'page')} left.`,
          };
        },
      };
      function syncSpecIfIdle() {
        if (document.activeElement !== spec) syncSpec();
      }
    },
  });
}

/** Share of near-white pixels on a rendered page (0..1). */
function whiteness(c: HTMLCanvasElement): number {
  const g = c.getContext('2d')!;
  const d = g.getImageData(0, 0, c.width, c.height).data;
  let white = 0;
  const n = d.length / 4;
  for (let i = 0; i < d.length; i += 4) if (d[i] > 235 && d[i + 1] > 235 && d[i + 2] > 235) white++;
  return white / n;
}

// ---------------------------------------------------------------------------
const duplicate = pageTool({
  selectionBar: true,
  grid: { selectable: true, actions: ['duplicate', 'delete'], reorder: true },
  setup({ src, grid }) {
    let copies = 1;
    let where = 'after';
    const n = numberInput({ value: 1, min: 1, max: 50, onInput: (v) => (copies = Math.max(1, Math.min(50, Math.floor(Number(v)) || 1))) });
    const w = segmented(
      [
        { value: 'after', label: 'After each page' },
        { value: 'end', label: 'At the end' },
      ],
      { value: where, onChange: (v) => (where = v) },
    );
    const apply = () => {
      const sel = grid.selectedPages();
      if (!sel.length) return;
      const keys = new Set(sel.map((p) => p.key));
      const out: PageRef[] = [];
      const tail: PageRef[] = [];
      for (const p of grid.pages) {
        out.push(p);
        if (keys.has(p.key)) {
          const cps = Array.from({ length: copies }, () => ({ ...p, key: newKey(), mark: undefined }));
          if (where === 'after') out.push(...cps);
          else tail.push(...cps);
        }
      }
      grid.setPages([...out, ...tail]);
      grid.setSelected([]);
    };
    return {
      controls: h('div', { class: 'tk-options' }, field('Copies of each selected page', n), group('Insert copies', w), h('div', { class: 'tk-field', style: 'flex:0 0 auto' }, button('Duplicate selected', { variant: 'secondary', icon: 'copy', onClick: apply }))),
      hint: 'Select pages and press "Duplicate selected", or use the copy button on a page. Drag to fine-tune the order.',
      gridActions: [button('Reset', { size: 'sm', variant: 'ghost', icon: 'undo-2', onClick: () => grid.setPages(grid.pages.filter((p, i, a) => a.findIndex((q) => q.index === p.index) === i).sort((a, b) => a.index - b.index)) })],
      runLabel: 'Save PDF',
      summary: () => `${plural(grid.pages.length, 'page')} in the new PDF (was ${src.pageCount})`,
      async run() {
        if (grid.pages.length === src.pageCount && grid.pages.every((p, i) => p.index === i)) throw new Error('Duplicate at least one page first.');
        const doc = await assemble(grid.pages);
        return { files: [await toFile(doc, outName(src.name, '-duplicated'))], message: `Saved ${plural(grid.pages.length, 'page')}.` };
      },
    };
  },
});

// ---------------------------------------------------------------------------
const reverse = pageTool({
  grid: {},
  setup({ src, grid }) {
    let scope = 'all';
    const spec = input({ placeholder: 'e.g. 3-8', attrs: { 'aria-label': 'Range to reverse' } });
    spec.hidden = true;
    const preview = () => {
      try {
        const base = Array.from({ length: src.pageCount }, (_, i) => i);
        let order = [...base].reverse();
        if (scope === 'range' && spec.value.trim()) {
          const idx = parsePages(spec.value, src.pageCount, { unique: true }).sort((a, b) => a - b);
          const lo = idx[0];
          const hi = idx[idx.length - 1];
          order = [...base.slice(0, lo), ...base.slice(lo, hi + 1).reverse(), ...base.slice(hi + 1)];
        } else if (scope === 'range') order = base;
        const byIndex = new Map(grid.pages.map((p) => [p.index, p]));
        grid.setPages(order.map((i) => byIndex.get(i)!));
      } catch {
        /* keep last valid preview */
      }
    };
    const seg = segmented(
      [
        { value: 'all', label: 'Whole document' },
        { value: 'range', label: 'Only a range' },
      ],
      { value: scope, onChange: (v) => ((scope = v), (spec.hidden = v !== 'range'), preview()) },
    );
    spec.addEventListener('input', preview);
    queueMicrotask(preview);
    return {
      controls: h('div', { class: 'tk-options' }, group('Reverse', seg), field('Pages (first to last of the block)', spec)),
      hint: 'Preview of the new order:',
      runLabel: 'Save reversed PDF',
      async run() {
        const doc = await assemble(grid.pages);
        return { files: [await toFile(doc, outName(src.name, '-reversed'))], message: 'Page order reversed.' };
      },
    };
  },
});

// ---------------------------------------------------------------------------
const extract = pageTool({
  selectionBar: true,
  grid: { selectable: true },
  setup({ src, grid, refresh }) {
    let mode = 'one';
    const spec = input({ placeholder: 'e.g. 1-3, 7, 10-last', attrs: { 'aria-label': 'Pages to extract' } });
    const err = h('div');
    spec.addEventListener('input', () => {
      setChildren(err);
      if (!spec.value.trim()) return grid.setSelected([]);
      try {
        const idx = new Set(parsePages(spec.value, src.pageCount));
        grid.setSelected(grid.pages.filter((p) => idx.has(p.index)).map((p) => p.key));
      } catch (e: any) {
        setChildren(err, h('span', { class: 'tk-hint', style: 'color:var(--danger)' }, e.message));
      }
    });
    const seg = segmented(
      [
        { value: 'one', label: 'One PDF' },
        { value: 'each', label: 'One PDF per page' },
      ],
      { value: mode, onChange: (v) => (mode = v) },
    );
    return {
      controls: h('div', { class: 'tk-col' }, h('div', { class: 'tk-options' }, field('Pages to extract', spec, 'Or click thumbnails below.'), group('Output', seg)), err),
      runLabel: 'Extract pages',
      summary: () => {
        if (document.activeElement !== spec) spec.value = formatPages(grid.selectedPages().map((p) => p.index));
        return grid.selected.size ? `${plural(grid.selected.size, 'page')} selected` : 'Select the pages to extract';
      },
      async run() {
        refresh();
        const sel = grid.selectedPages();
        if (!sel.length) throw new Error('Select at least one page to extract.');
        const doc = await src.lib();
        if (mode === 'one') {
          const out = await extractPages(doc, sel.map((p) => p.index));
          return { files: [await toFile(out, outName(src.name, `-pages-${formatPages(sel.map((p) => p.index)).replace(/[ ,]+/g, '_')}`.slice(0, 60)))], message: `Extracted ${plural(sel.length, 'page')}.` };
        }
        const files: OutFile[] = [];
        for (const p of sel) files.push(await toFile(await extractPages(doc, [p.index]), outName(src.name, `-page-${p.index + 1}`)));
        return { files, zipName: outName(src.name, '-pages', 'zip'), message: `Created ${plural(files.length, 'file')}.` };
      },
    };
  },
});

// ---------------------------------------------------------------------------
const oddEven = pageTool({
  grid: {},
  setup({ src, grid }) {
    let which = 'odd';
    const apply = () => grid.setSelected(grid.pages.filter((p) => which === 'both' || (which === 'odd' ? p.index % 2 === 0 : p.index % 2 === 1)).map((p) => p.key));
    const seg = segmented(
      [
        { value: 'odd', label: 'Odd pages (1, 3, 5…)' },
        { value: 'even', label: 'Even pages (2, 4, 6…)' },
        { value: 'both', label: 'Both (two files)' },
      ],
      { value: which, onChange: (v) => ((which = v), apply()) },
    );
    queueMicrotask(apply);
    return {
      controls: group('Extract', seg),
      hint: 'Highlighted pages will be extracted.',
      runLabel: 'Extract pages',
      async run() {
        const doc = await src.lib();
        const odd = Array.from({ length: src.pageCount }, (_, i) => i).filter((i) => i % 2 === 0);
        const even = Array.from({ length: src.pageCount }, (_, i) => i).filter((i) => i % 2 === 1);
        if ((which === 'even' || which === 'both') && !even.length) throw new Error('This PDF has only one page, so there are no even pages.');
        const files: OutFile[] = [];
        if (which !== 'even') files.push(await toFile(await extractPages(doc, odd), outName(src.name, '-odd')));
        if (which !== 'odd') files.push(await toFile(await extractPages(doc, even), outName(src.name, '-even')));
        return { files, zipName: outName(src.name, '-odd-even', 'zip'), message: which === 'both' ? `Odd: ${odd.length} pages, even: ${even.length} pages.` : `Extracted ${plural(which === 'odd' ? odd.length : even.length, 'page')}.` };
      },
    };
  },
});

export default {
  'pdf-reorder': reorder,
  'pdf-rotate': rotate,
  'pdf-delete-pages': markTool({
    suffix: '-pages-removed',
    label: 'Delete marked pages',
    intro: 'Click the pages you want to delete (or type their numbers). Marked pages are striped in red.',
  }),
  'pdf-delete-blank': markTool({
    suffix: '-cleaned',
    label: 'Remove marked pages',
    intro: 'Type ranges like 2-4, 9 to remove those pages, or let the tool find blank pages for you.',
    blankDetect: true,
  }),
  'pdf-duplicate': duplicate,
  'pdf-reverse': reverse,
  'pdf-extract': extract,
  'pdf-extract-odd-even': oddEven,
};

