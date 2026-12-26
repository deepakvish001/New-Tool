/** Many Excel or CSV files into one sheet or one workbook, and bringing columns over by a key (like VLOOKUP). */
import type { ToolMount } from '../types';
import { baseName, button, checkbox, dropzone, field, fmt, formatBytes, h, input, notice, panel, persisted, select, setChildren, stack, statGrid, tabs } from '../../lib/ui';
import { check, Engine, EXCEL, fileName, headerOptions, jobBar, own, pl, resultGrid, savedOptions, saveButton, sheetWarnings, tableSource, type Picked } from './_sheets-ui';
import type { Ref, SheetInfo } from './_sheets-worker';
import { sampleNew, sampleOld } from './_sheets-samples';

interface Book {
  id: string;
  name: string;
  size: number;
  sheets: SheetInfo[];
  on: boolean[];
  head: number[];
}
interface Stack {
  headers: string[];
  count: number;
  double: number;
  info: { file: string; sheet: string; rows: number; missing: string[] }[];
  tooLong: boolean;
}
interface Lookup {
  headers: string[];
  count: number;
  found: number;
  lost: string[];
  lostCount: number;
  twice: string[];
  twiceCount: number;
  added: number;
  unused: number;
}
const START = { mode: 'stack', match: 'name', file: true, sheet: false, dedupe: false, many: 'first', missing: '', spaces: true, caps: true, zeros: false, phones: true, rest: false };

const mount: ToolMount = (root, ctx) => {
  const engine = new Engine(ctx);
  const jobs = jobBar(engine);
  const store = persisted<unknown>('excel-merge', null);
  const o = savedOptions(store.get(), START, { mode: ['stack', 'sheets', 'lookup'], match: ['name', 'position'], many: ['first', 'last', 'all'] });
  const books: Book[] = [];
  const msg = h('div', { class: 'sh-warn' });
  const list = h('div', { class: 'sh-list' });
  const out = h('div', { class: 'tk-col' });
  const fail = (e: Error) => setChildren(out, notice(e.message, 'error'));
  const save = () => {
    store.set(o);
    setChildren(out);
  };

  // --- files for one sheet or one workbook -------------------------------------
  async function add(files: File[]) {
    setChildren(msg);
    setChildren(out);
    const bad: HTMLElement[] = [];
    await jobs.job('Reading…', async (p) => {
      for (const [i, f] of files.entries()) {
        p(i / files.length, `Reading ${f.name}…`);
        try {
          const b = await engine.add(f, f.name);
          const some = b.sheets.some((s) => s.rows);
          if (!some) {
            engine.drop(b.id);
            bad.push(notice(h('span', null, own(f.name + ': '), h('span', null, 'There are no filled cells in this file.')), 'warn'));
            continue;
          }
          books.push({ ...b, name: f.name, size: f.size, on: b.sheets.map((s) => !!s.rows && !s.hidden), head: b.sheets.map(() => -1) });
        } catch (e: any) {
          if (e?.message === 'Stopped.') throw e;
          bad.push(notice(h('span', null, own(f.name + ': '), h('span', null, e?.message ?? String(e))), 'error'));
        }
      }
    }, (e) => bad.push(notice(e.message, 'error')));
    setChildren(msg, bad);
    draw();
  }
  function move(i: number, by: number) {
    const [b] = books.splice(i, 1);
    books.splice(i + by, 0, b);
    setChildren(out);
    draw();
  }
  function draw() {
    setChildren(
      list,
      books.map((b, i) =>
        h(
          'div',
          { class: 'sh-item', style: 'align-items:flex-start' },
          h('div', { class: 'sh-grow tk-col', style: 'gap:4px' },
            own(b.name, 'b'),
            h('span', { class: 'tk-hint' }, formatBytes(b.size)),
            b.sheets.map((s, k) => {
              if (!s.rows) return null;
              const c = checkbox('', { checked: b.on[k], onChange: (v) => ((b.on[k] = v), setChildren(out)) });
              setChildren(c.lastElementChild!, own(s.name), ' ', h('span', { class: 'tk-hint' }, `${pl(s.rows, 'row', 'rows')}${s.hidden ? ', hidden' : ''}`));
              const head = select([{ value: '-1', label: s.header ? `Names in row ${s.header} (found)` : 'No names (found)' }, ...headerOptions(s)], { value: String(b.head[k]), onChange: (v) => ((b.head[k] = Number(v)), setChildren(out)), attrs: { 'aria-label': 'Row with the column names', style: 'max-width:260px' } });
              return h('div', { class: 'tk-row' }, c, head);
            }),
            sheetWarnings(b.sheets),
          ),
          h('div', { class: 'tk-row', style: 'flex-wrap:nowrap;gap:4px' },
            button('', { size: 'sm', icon: 'arrow-up', title: 'Move up', disabled: i === 0, attrs: { class: 'tk-btn sm icon-only sh-tap' }, onClick: () => move(i, -1) }),
            button('', { size: 'sm', icon: 'arrow-down', title: 'Move down', disabled: i === books.length - 1, attrs: { class: 'tk-btn sm icon-only sh-tap' }, onClick: () => move(i, 1) }),
            button('', { size: 'sm', icon: 'x', title: 'Remove', attrs: { class: 'tk-btn sm icon-only sh-tap' }, onClick: () => (engine.drop(b.id), books.splice(i, 1), setChildren(out), draw()) }),
          ),
        ),
      ),
    );
    go.hidden = !books.length;
  }
  const parts = (): Ref[] => books.flatMap((b) => b.sheets.flatMap((_, k) => (b.on[k] ? [{ book: b.id, sheet: k, header: b.head[k] }] : [])));

  async function run() {
    const p = parts();
    if (!p.length) return fail(new Error('Tick at least one sheet.'));
    if (o.mode === 'sheets') {
      if (p.length > 200) return fail(new Error('That makes more than 200 sheets. Tick fewer.'));
      const b = saveButton('Excel (.xlsx)', jobs, (g) => engine.run<Blob>('saveSheets', { parts: p }, g), () => 'merged-workbook.xlsx', fail, true);
      return setChildren(out, panel('Result', h('div', { class: 'tk-col' }, notice(`One workbook, sheets in it: ${p.length}. Values, dates and number formats are kept, colours and pictures are not.`, 'success'), h('div', { class: 'sh-dl' }, b))));
    }
    const r = await jobs.job('Working…', (g) => engine.run<Stack>('stack', { parts: p, match: o.match, file: o.file, sheet: o.sheet, dedupe: o.dedupe }, g), fail);
    if (!r) return;
    const missing = r.info.filter((x) => x.missing.length);
    setChildren(
      out,
      panel(
        'Result',
        h('div', { class: 'tk-col' },
          statGrid([{ label: 'Rows', value: fmt(r.count) }, { label: 'Columns', value: r.headers.length }, { label: 'Sheets joined', value: r.info.length }, ...(o.dedupe ? [{ label: 'Repeated rows left out', value: fmt(r.double) }] : [])]),
          missing.length ? h('details', { class: 'sh-more' }, h('summary', null, `Sheets without all columns: ${missing.length}`), h('ul', { class: 'sh-steps sh-scroll' }, missing.map((x) => h('li', null, own(`${x.file}, ${x.sheet}: ${x.missing.join(', ')}`)))), h('div', { class: 'tk-hint' }, 'Those cells are empty. If two columns are the same thing under two names, give them one name in Excel and merge again.')) : null,
          resultGrid(engine, r.headers, r.count),
          r.tooLong ? notice('An Excel sheet holds 1,048,576 rows at most. Save this as CSV instead.', 'warn') : null,
          files('merged'),
        ),
      ),
    );
  }
  const files = (name: string) =>
    h('div', { class: 'sh-dl' },
      saveButton('Excel (.xlsx)', jobs, (g) => engine.run<Blob>('saveResult', { kind: 'xlsx', name: 'Merged' }, g), () => `${name}.xlsx`, (e) => setChildren(msg, notice(e.message, 'error')), true),
      saveButton('CSV', jobs, (g) => engine.run<Blob>('saveResult', { kind: 'csv', name: 'Merged' }, g), () => `${name}.csv`, (e) => setChildren(msg, notice(e.message, 'error'))),
    );
  const go = button('Merge', { variant: 'primary', size: 'lg', icon: 'layers', onClick: () => run() });
  const stackOpts = h('div', { class: 'tk-options sh-opts' },
    field('Put columns together', select([{ value: 'name', label: 'By their name' }, { value: 'position', label: 'By their place (first to first)' }], { value: o.match, onChange: (v) => ((o.match = v), save()) }), 'Capitals, spaces and signs in the names do not matter.'),
    check('Add a column with the file name', o.file, (v) => ((o.file = v), save())),
    check('Add a column with the sheet name', o.sheet, (v) => ((o.sheet = v), save())),
    check('Leave out rows that are exactly the same', o.dedupe, (v) => ((o.dedupe = v), save())),
  );
  const many = panel(
    'Your files',
    h('div', { class: 'tk-col' },
      dropzone({ ctx: o.mode === 'lookup' ? undefined : ctx, accept: EXCEL, multiple: true, compact: true, label: 'Choose Excel or CSV files', hint: 'One workbook with many sheets works too. Files stay on your device.', onFiles: add }),
      msg,
      list,
      stackOpts,
      h('div', { class: 'tk-row' }, go),
    ),
  );

  // --- bring columns over ----------------------------------------------------------
  let A: Picked | null = null;
  let B: Picked | null = null;
  let keyA = 0;
  let keyB = 0;
  let take: boolean[] = [];
  const joinBox = h('div', { class: 'tk-col', hidden: true });
  const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '');
  function both() {
    setChildren(out);
    joinBox.hidden = !A || !B;
    if (!A || !B) return;
    // The best key: a name both have, with values that do not repeat.
    let best = -1;
    A.headers.forEach((x, i) => {
      const j = B!.headers.findIndex((y) => norm(y) === norm(x));
      if (j < 0) return;
      const s = B!.sample[j];
      const score = (s.length ? new Set(s).size / s.length : 0) + (/code|id$|no$|number|roll|sku|mobile|phone|नंबर|कोड/i.test(x) ? 0.5 : 0) - i / 1000;
      if (score > best) [best, keyA, keyB] = [score, i, j];
    });
    if (best < 0) keyA = keyB = 0;
    take = B.headers.map((x, j) => j !== keyB && !A!.headers.some((y) => norm(y) === norm(x)));
    if (!take.some(Boolean)) take = B.headers.map((_, j) => j !== keyB);
    drawJoin();
  }
  function drawJoin() {
    const opts = (t: Picked) => t.headers.map((x, i) => ({ value: String(i), label: x }));
    const nt = { 'data-no-translate': '' };
    setChildren(
      joinBox,
      panel(
        'How to look up',
        h('div', { class: 'tk-col' },
          h('div', { class: 'tk-options' },
            field('Look for this column of the first list', select(opts(A!), { value: String(keyA), onChange: (v) => ((keyA = Number(v)), setChildren(out)), attrs: nt })),
            field('In this column of the second list', select(opts(B!), { value: String(keyB), onChange: (v) => ((keyB = Number(v)), (take[keyB] = false), setChildren(out), drawJoin()), attrs: nt })),
          ),
          field('Columns to bring over', h('div', { class: 'tk-row', style: 'gap:2px 18px' }, B!.headers.map((x, j) => (j === keyB ? null : (() => { const c = checkbox('', { checked: take[j], onChange: (v) => ((take[j] = v), setChildren(out)) }); setChildren(c.lastElementChild!, own(x)); return c; })())))),
          h('div', { class: 'tk-options' },
            field('If it stands there more than once', select([{ value: 'first', label: 'Take the first row' }, { value: 'last', label: 'Take the last row' }, { value: 'all', label: 'Take all, with commas' }], { value: o.many, onChange: (v) => ((o.many = v), save()) })),
            field('If it is not found, write', input({ value: o.missing, placeholder: 'nothing', onInput: (v) => ((o.missing = v), save()) })),
          ),
          h('div', { class: 'tk-row', style: 'gap:2px 18px' },
            check('Ignore spaces', o.spaces, (v) => ((o.spaces = v), save())),
            check('Ignore capitals', o.caps, (v) => ((o.caps = v), save())),
            check('00123 and 123 are the same', o.zeros, (v) => ((o.zeros = v), save())),
            check('+91 or 0 before a mobile number does not matter', o.phones, (v) => ((o.phones = v), save())),
            check('Also add rows that only the second list has', o.rest, (v) => ((o.rest = v), save())),
          ),
          h('div', { class: 'tk-row' }, button('Bring columns over', { variant: 'primary', size: 'lg', icon: 'arrow-right', onClick: () => look() })),
        ),
      ),
    );
  }
  async function look() {
    const cols = take.flatMap((t, j) => (t && j !== keyB ? [j] : []));
    if (!cols.length) return fail(new Error('Tick at least one column to bring over.'));
    const r = await jobs.job('Working…', (g) => engine.run<Lookup>('lookup', { a: A!.ref, b: B!.ref, keyA, keyB, take: cols, many: o.many, missing: o.missing, spaces: o.spaces, caps: o.caps, zeros: o.zeros, phones: o.phones, rest: o.rest }, g), fail);
    if (!r) return;
    setChildren(
      out,
      panel(
        'Result',
        h('div', { class: 'tk-col' },
          statGrid([{ label: 'Found', value: fmt(r.found) }, { label: 'Not found', value: fmt(r.lostCount) }, { label: 'Only in the second list', value: fmt(r.unused) }, ...(o.rest ? [{ label: 'Rows added', value: fmt(r.added) }] : [])]),
          r.twiceCount ? h('details', { class: 'sh-more' }, h('summary', null, `More than once in the second list: ${fmt(r.twiceCount)}`), h('div', { class: 'tk-hint sh-scroll' }, own(r.twice.join(', ')))) : null,
          r.lostCount ? h('details', { class: 'sh-more' }, h('summary', null, `Not found: ${fmt(r.lostCount)}`), h('div', { class: 'tk-hint sh-scroll' }, own(r.lost.slice(0, 1000).map((x) => x || '—').join(', ')))) : null,
          !r.found ? notice('Nothing was found. Check that both columns hold the same kind of value.', 'warn') : null,
          resultGrid(engine, r.headers, r.count),
          files(fileName(baseName(A!.name) + ' joined')),
        ),
      ),
    );
  }
  const srcA = tableSource({ ctx, engine, label: 'First list: gets the new columns', onTable: (t) => ((A = t), both()) });
  const srcB = tableSource({ ctx, engine, label: 'Second list: columns come from here', onTable: (t) => ((B = t), both()) });
  const example = button('Try with a sample', { size: 'sm', variant: 'ghost', attrs: { class: 'tk-btn sm ghost sh-tap' }, onClick: async () => {
    await srcA.take('Bill,Code,Pieces\n1,00101,2\n2,00105,10\n3,00103,5\n4,00199,1', 'Bills');
    await srcB.take(sampleOld(), 'Price list');
  } });
  const sampleStack = button('Try with a sample', { size: 'sm', variant: 'ghost', attrs: { class: 'tk-btn sm ghost sh-tap' }, onClick: async () => {
    await add([new File([sampleOld()], 'shop-1.csv'), new File([sampleNew().replace('Code,Item,Price,Stock,Supplier', 'code,item,PRICE,Stock,Vendor')], 'shop-2.csv')]);
    await run();
  } });
  const two = h('div', { class: 'tk-col' }, h('div', { class: 'tk-grid-2' }, panel('First list', srcA.el), panel('Second list', srcB.el)), h('div', null, example), joinBox);

  const HINT: Record<string, string> = {
    stack: 'All rows one below the other. Columns with the same name come together, also when they stand in another order.',
    sheets: 'Each ticked sheet stays a sheet of its own in one new workbook.',
    lookup: 'Finds each row of the first list in the second one and copies columns from there, like VLOOKUP or XLOOKUP.',
  };
  const hint = h('div', { class: 'tk-hint' });
  function mode() {
    many.hidden = o.mode === 'lookup';
    sampleRow.hidden = o.mode !== 'stack';
    two.hidden = o.mode !== 'lookup';
    stackOpts.hidden = o.mode !== 'stack';
    hint.textContent = HINT[o.mode];
    setChildren(out);
  }
  const sampleRow = h('div', null, sampleStack);
  const pick = tabs([{ id: 'stack', label: 'One long sheet' }, { id: 'sheets', label: 'One workbook, many sheets' }, { id: 'lookup', label: 'Bring columns over (VLOOKUP)' }], { value: o.mode, onChange: (v) => ((o.mode = v), store.set(o), mode()) });
  mode();
  draw();
  root.append(stack(pick, hint, many, sampleRow, two, jobs.el, out, h('div', { class: 'tk-hint' }, 'Formulas become their values. Dates, leading zeros and long numbers stay as they are.')));
};
export default mount;
