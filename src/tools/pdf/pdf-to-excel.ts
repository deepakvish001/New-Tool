/** PDF to Excel: finds the tables, lets you correct them and saves .xlsx or .csv. */
import type { ToolMount } from '../types';
import { busy, button, checkbox, downloadBlob, downloadZip, field, h, input, panel, row, segmented, setChildren, stack, toast } from '../../lib/ui';
import { readPage, watchFonts, type PageData } from './_office-read';
import { Lexicon, OLD_HINDI } from './_office-flow';
import { fontName } from './_office-docx';
import { buildGrids, codeColumns, makeXlsx, pageTables, toCsv, valueOf, type Grid, type Sheet } from './_office-xlsx';
import { note, oldFontNote, pdfInput, scanNotes, toolLink, worker } from './_office-ui';
import { formatPages, group, injectCss, outName, parsePages, plural, showError } from './_ui';
import type { PdfSource } from './_doc';

const CSS = `
.pdfx-grid{max-height:min(60vh,560px);overflow:auto;border-radius:14px;box-shadow:inset 0 0 0 1.5px var(--border);background:var(--surface)}
.pdfx-grid table{border-collapse:collapse;font-size:.93rem;font-variant-numeric:tabular-nums;width:max-content;min-width:100%}
.pdfx-grid td{border:1px solid var(--border);padding:7px 9px;min-width:56px;max-width:260px;vertical-align:top;white-space:pre-wrap;overflow-wrap:break-word;color:var(--text)}
.pdfx-grid td.num{text-align:right;white-space:nowrap}
.pdfx-grid tr.head td{background:var(--tint-soft);font-weight:600}
.pdfx-grid td:focus{outline:2.5px solid var(--cat);outline-offset:-2px;background:var(--field)}
.pdfx-out{opacity:.72}
.pdfx-edit{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.pdfx-edit .tk-hint{flex:1 1 200px}
`;
const FIRST = 40;

interface Item {
  g: Grid;
  use: boolean;
}

const mount: ToolMount = (root, ctx) => {
  injectCss('pdfx-xl-css', CSS);
  let src: PdfSource | null = null;
  let datas: PageData[] = [];
  let found: ReturnType<typeof pageTables>[] = [];
  let lex = new Lexicon();
  let items: Item[] = [];
  let edited = false;
  const work = worker();
  const notes = h('div', { class: 'tk-col' });
  const save = h('div', { class: 'tk-col' });
  const list = h('div', { class: 'tk-col' });

  const pages = input({ placeholder: 'All pages', attrs: { autocomplete: 'off' } });
  const merge = checkbox('Join a table that runs over several pages', { checked: true, onChange: () => again(merge) });
  const numbers = checkbox('Save amounts as numbers', { checked: true, onChange: () => drawAll() });
  const sheetHint = h('span', { class: 'tk-hint' }, 'A table that was joined over several pages goes on the sheet of its first page.');
  sheetHint.hidden = true;
  const sheets = segmented(
    [
      { value: 'table', label: 'One sheet for each table' },
      { value: 'page', label: 'One sheet for each page' },
    ],
    { value: 'table', onChange: (v) => (sheetHint.hidden = v !== 'page') },
  );
  const find = button('Find tables', { icon: 'search', onClick: () => void read() });
  pages.addEventListener('keydown', (e) => e.key === 'Enter' && void read());
  const settings = panel('Settings', h('div', { class: 'tk-options' }, field('Pages (for example 1-3, 5)', pages), h('div', { class: 'tk-field is-check' }, find), h('div', { class: 'tk-field is-check' }, merge), h('div', { class: 'tk-field is-check' }, numbers), h('div', { class: 'tk-field w-full' }, group('Excel sheets', sheets), sheetHint)));
  settings.hidden = true;

  const wipe = () => {
    items = [];
    edited = false;
    [notes, save, list].forEach((e) => setChildren(e));
  };
  const mayLose = () => !edited || confirm('Your changes in the tables will be lost. Go on?');
  function again(box: typeof merge) {
    if (!datas.length) return;
    if (!mayLose()) {
      box.input.checked = !box.input.checked;
      return;
    }
    build();
  }

  async function read() {
    if (!src || !mayLose()) return;
    const file = src;
    wipe();
    datas = [];
    let idx: number[];
    try {
      idx = pages.value.trim() ? parsePages(pages.value, file.pageCount, { unique: true }).sort((a, b) => a - b) : Array.from({ length: file.pageCount }, (_, i) => i);
    } catch (e) {
      showError(notes, e);
      return;
    }
    find.disabled = true;
    try {
      const got = await work.run(async (signal) => {
        await watchFonts(file);
        const all: { page: PageData; tables: ReturnType<typeof pageTables> }[] = [];
        for (let k = 0; k < idx.length; k++) {
          if (signal.aborted) return null;
          work.set(k / idx.length, `Page ${idx[k] + 1} of ${file.pageCount}…`);
          const page = await readPage(file, idx[k]);
          all.push({ page, tables: pageTables(page) });
          if (k % 3 === 2) await new Promise((r) => setTimeout(r));
        }
        return all;
      });
      if (file !== src) return;
      if (!got) {
        setChildren(notes, note('info', 'Stopped. Choose fewer pages or press Find tables again.'));
        return;
      }
      datas = got.map((g) => g.page);
      found = got.map((g) => g.tables);
      lex = new Lexicon();
      datas.forEach((p) => lex.add(p.words));
      build();
    } catch (e) {
      if (file === src) showError(notes, e);
    } finally {
      find.disabled = false;
    }
  }

  function build() {
    wipe();
    const grids = buildGrids(found.flat(), lex, merge.input.checked);
    items = grids.map((g) => ({ g, use: true }));
    const scans = datas.filter((p) => !p.words.length && !p.blank).map((p) => p.index + 1);
    const old = new Set(datas.flatMap((p) => p.words.filter((w) => OLD_HINDI.test(w.font)).map((w) => fontName(w.font))));
    setChildren(
      notes,
      scanNotes(scans, datas.length, 'Tables can only be read from text.'),
      old.size ? oldFontNote([...old]) : null,
      !items.length && scans.length < datas.length
        ? note('info', h('span', null, 'No table was found on these pages. A table needs at least two columns and two rows.'), ' ', toolLink('pdf-to-word', 'Get the text with PDF to Word'))
        : null,
      datas.some((p) => p.scanLayer) ? note('info', 'This is a scan with a hidden text layer. Check the numbers: the text can have mistakes.') : null,
    );
    if (!items.length) return;
    drawSave();
    drawAll();
  }

  // ---- Saving ----
  const used = () => items.filter((i) => i.use && i.g.rows.length);
  function book(): Sheet[] {
    const all = used();
    if (sheets.value === 'table') return all.map((i) => ({ name: `Table ${items.indexOf(i) + 1}`, tables: [i.g] }));
    const by = new Map<number, Grid[]>();
    for (const i of all) by.set(i.g.pages[0], [...(by.get(i.g.pages[0]) ?? []), i.g]);
    return [...by].map(([p, tables]) => ({ name: `Page ${p}`, tables }));
  }
  const none = () => {
    if (used().length) return false;
    toast('Put back at least one table first.', 'error');
    return true;
  };
  const count = h('div', { class: 'tk-hint' });
  function drawSave() {
    const xl = button('Download Excel', {
      variant: 'primary',
      icon: 'download',
      size: 'lg',
      onClick: () =>
        none() ||
        void busy(xl, async () => {
          try {
            downloadBlob(await makeXlsx(book(), numbers.input.checked, src!.base), outName(src!.base, '', 'xlsx'));
            edited = false;
          } catch (e: any) {
            toast(e?.message ?? 'The file could not be made.', 'error');
          }
        }),
    });
    const csv = button('Download CSV', {
      icon: 'file-text',
      size: 'lg',
      onClick: () => {
        if (none()) return;
        const all = used();
        const files = all.map((i) => ({ name: outName(src!.base, all.length > 1 ? `-table-${items.indexOf(i) + 1}` : '', 'csv'), data: new Blob([toCsv(i.g.rows, numbers.input.checked)], { type: 'text/csv;charset=utf-8' }) }));
        if (files.length === 1) downloadBlob(files[0].data, files[0].name);
        else void downloadZip(files, outName(src!.base, '-tables', 'zip'));
        edited = false;
      },
    });
    setChildren(save, panel('Save', count, row(xl, csv), h('div', { class: 'tk-hint' }, 'Check the tables below first. Tap a cell to correct it. An amount marked Dr is saved as a minus number and still shows Dr.'), h('div', { class: 'tk-hint' }, 'Long numbers such as account numbers stay whole in the Excel file. Excel can shorten them when it opens a CSV file.')));
    tally();
  }
  function tally() {
    const n = used().length;
    count.textContent = `${n} of ${plural(items.length, 'table')} will be saved.`;
  }

  // ---- Editing ----
  function drawAll() {
    setChildren(list, items.map((it, i) => card(it, i)));
  }
  function card(it: Item, i: number): HTMLElement {
    const g = it.g;
    const box = h('div', { class: 'pdfx-grid', 'data-no-translate': '', tabindex: -1 });
    const info = h('div', { class: 'tk-hint' });
    const about = () => (info.textContent = `${g.pages.length > 1 ? 'Pages' : 'Page'} ${formatPages(g.pages.map((p) => p - 1))}, ${plural(g.rows.length, 'row')}, ${plural(g.rows[0]?.length ?? 0, 'column')}`);
    let all = g.rows.length <= FIRST + 10;
    let at: [number, number] | null = null;
    const more = button('Show all rows', { size: 'sm', icon: 'chevron-down', onClick: () => ((all = true), draw()) });
    const change = (fn: (r: number, c: number) => void) => {
      if (!at) return toast('Tap a cell first.');
      edited = true;
      fn(at[0], at[1]);
      at = null;
      draw();
    };
    const spans = (fn: (s: Grid['spans'][0]) => Grid['spans'][0] | null) => (g.spans = g.spans.map(fn).filter((s): s is Grid['spans'][0] => !!s && (s[2] > 1 || s[3] > 1)));
    const tools = h(
      'div',
      { class: 'pdfx-edit' },
      button('Delete row', { size: 'sm', onClick: () => change((r) => {
        g.rows.splice(r, 1);
        if (r < g.head) g.head--;
        spans((s) => (r < s[0] ? [s[0] - 1, s[1], s[2], s[3]] : r < s[0] + s[2] ? [s[0], s[1], s[2] - 1, s[3]] : s));
      }) }),
      button('Delete column', { size: 'sm', onClick: () => change((_, c) => {
        if (g.rows[0].length < 2) return toast('A table needs at least one column.');
        g.rows.forEach((q) => q.splice(c, 1));
        spans((s) => (c < s[1] ? [s[0], s[1] - 1, s[2], s[3]] : c < s[1] + s[3] ? [s[0], s[1], s[2], s[3] - 1] : s));
      }) }),
      button('Join with next column', { size: 'sm', onClick: () => change((_, c) => {
        if (c + 1 >= g.rows[0].length) return toast('This is the last column.');
        g.rows.forEach((q) => q.splice(c, 2, [q[c], q[c + 1]].filter(Boolean).join(' ')));
        spans((s) => (c + 1 < s[1] ? [s[0], s[1] - 1, s[2], s[3]] : c + 1 < s[1] + s[3] && s[3] > 1 ? [s[0], s[1], s[2], s[3] - 1] : s));
      }) }),
    );
    const draw = () => {
      about();
      const codes = codeColumns(g.rows);
      const cover = new Set<string>();
      for (const [r, c, rs, cs] of g.spans) for (let y = r; y < r + rs; y++) for (let x = c; x < c + cs; x++) if (y !== r || x !== c) cover.add(`${y},${x}`);
      const rows = (all ? g.rows : g.rows.slice(0, FIRST)).map((cells, r) =>
        h(
          'tr',
          { class: r < g.head ? 'head' : '' },
          cells.map((v, c) => {
            if (cover.has(`${r},${c}`)) return null;
            const s = g.spans.find((q) => q[0] === r && q[1] === c);
            const isNum = () => r >= g.head && !!valueOf(g.rows[r][c], codes[c]);
            const td = h('td', { contenteditable: 'true', spellcheck: 'false', colspan: s?.[3], rowspan: s?.[2], class: isNum() ? 'num' : '' }, v);
            td.addEventListener('focus', () => (at = [r, c]));
            td.addEventListener('input', () => {
              edited = true;
              g.rows[r][c] = td.innerText.replace(/\u00A0/g, ' ').replace(/\n$/, '');
            });
            td.addEventListener('blur', () => td.classList.toggle('num', isNum()));
            td.addEventListener('paste', (e) => {
              e.preventDefault();
              document.execCommand('insertText', false, e.clipboardData?.getData('text/plain') ?? '');
            });
            return td;
          }),
        ),
      );
      setChildren(box, h('table', null, h('tbody', null, rows)));
      more.hidden = all;
      if (!g.rows.length) (it.use = false), paint();
    };
    const wrap = h('div', { class: 'tk-col' });
    const toggle = h('div');
    const paint = () => {
      setChildren(toggle, button(it.use ? 'Leave out' : 'Put back', { size: 'sm', icon: it.use ? 'x' : 'plus', onClick: () => ((it.use = !it.use), paint()) }));
      setChildren(wrap, info, it.use ? [box, more, tools] : null);
      el.classList.toggle('pdfx-out', !it.use);
      tally();
    };
    const el = panel({ title: `Table ${i + 1}`, actions: [toggle] }, wrap);
    draw();
    paint();
    return el;
  }

  const { drop, status } = pdfInput({
    ctx,
    label: 'Drop a PDF with tables',
    mayOpen: () => mayLose(),
    hint: 'Bank statements, price lists, marksheets. The file stays on your device',
    onOpen: (s) => {
      work.stop();
      src = s;
      datas = [];
      pages.value = '';
      settings.hidden = false;
      find.disabled = false;
      wipe();
      void read();
    },
  });
  root.append(stack(drop, status, settings, work.el, notes, save, list));
  // Corrections by hand are not kept anywhere, so leaving the page asks first.
  const leaving = (e: BeforeUnloadEvent) => edited && e.preventDefault();
  window.addEventListener('beforeunload', leaving);
  return () => {
    window.removeEventListener('beforeunload', leaving);
    work.stop();
  };
};
export default mount;
