/** Two Excel or CSV files side by side: added, removed and changed rows, with the changed cells marked. */
import type { ToolMount } from '../types';
import { baseName, button, checkbox, field, fmt, h, input, notice, panel, persisted, segmented, select, setChildren, stack, statGrid } from '../../lib/ui';
import { check, Engine, fileName, hindi, jobBar, own, savedOptions, saveButton, tableSource, type Picked } from './_sheets-ui';
import { pairUp, type State } from './_sheets-compare';
import type { CompareOut } from './_sheets-worker';
import { sampleNew, sampleOld } from './_sheets-samples';

interface Done {
  count: Record<State, number>;
  cols: number[];
  cells: number;
  twice: string[];
  twiceCount: number;
}
interface View {
  total: number;
  rows: { s: State; a: number; b: number; cells: string[][] }[];
}
const START = { how: 'key', spaces: true, caps: false, zeros: false, phones: true, near: 0, both: false, same: true };
const PER = 100;
const WORDS: Record<'en' | 'hi', CompareOut['words']> = {
  en: { status: 'Status', add: 'Added', del: 'Removed', chg: 'Changed', same: 'Same', oldRow: 'Row in old file', newRow: 'Row in new file', all: 'All rows', changes: 'Changed cells', summary: 'Summary', key: 'Row', column: 'Column', old: 'Old value', new: 'New value', rows: 'Rows', oldFile: 'Old file', newFile: 'New file' },
  hi: { status: 'स्थिति', add: 'जुड़ी', del: 'हटी', chg: 'बदली', same: 'वही', oldRow: 'पुरानी फ़ाइल में लाइन', newRow: 'नई फ़ाइल में लाइन', all: 'सारी लाइनें', changes: 'बदले हुए सेल', summary: 'सारांश', key: 'लाइन', column: 'कॉलम', old: 'पुरानी वैल्यू', new: 'नई वैल्यू', rows: 'लाइनें', oldFile: 'पुरानी फ़ाइल', newFile: 'नई फ़ाइल' },
};

const mount: ToolMount = (root, ctx) => {
  const engine = new Engine(ctx);
  const jobs = jobBar(engine);
  const store = persisted<unknown>('excel-compare', null);
  const o = savedOptions(store.get(), START, { how: ['key', 'match', 'row'] });
  let A: Picked | null = null;
  let B: Picked | null = null;
  let pairs: [number, number][] = [];
  let on: boolean[] = [];
  let keys: number[] = [0, -1];
  const setup = h('div', { class: 'tk-col', hidden: true });
  const out = h('div', { class: 'tk-col' });
  const fail = (e: Error) => setChildren(out, notice(e.message, 'error'));
  const save = () => {
    store.set(o);
    setChildren(out);
  };

  function ready() {
    setChildren(out);
    setup.hidden = !A || !B;
    if (!A || !B) return;
    const p = pairUp(A.headers, B.headers);
    pairs = p.pairs;
    // Sheets without names are compared column by column.
    if (!A.ref.header && !B.ref.header) pairs = A.headers.slice(0, B.headers.length).map((_, i) => [i, i]);
    on = pairs.map(() => true);
    let best = -1;
    pairs.forEach(([i, j], k) => {
      const u = (s: string[]) => (s.length ? new Set(s).size / s.length : 0);
      const score = u(A!.sample[i]) * u(B!.sample[j]) * 2 + (/code|\bid\b|\bno\b|number|roll|sku|mobile|phone|नंबर|कोड|क्र/i.test(A!.headers[i]) ? 0.8 : 0) - k / 200 - (A!.kinds[i] === 'number' && !/code|id|no|number|roll/i.test(A!.headers[i]) ? 0.6 : 0);
      if (score > best) [best, keys] = [score, [k, -1]];
    });
    draw(p.onlyA.map((i) => A!.headers[i]), p.onlyB.map((i) => B!.headers[i]));
  }
  let extra: [string[], string[]] = [[], []];
  function draw(onlyA = extra[0], onlyB = extra[1]) {
    extra = [onlyA, onlyB];
    if (!pairs.length) return setChildren(setup, notice('The two lists have no column name in common. Check which row has the column names.', 'warn'));
    const opts = pairs.map(([i], k) => ({ value: String(k), label: A!.headers[i] }));
    const nt = { 'data-no-translate': '' };
    const near = input({ type: 'number', value: o.near, attrs: { min: 0, step: 'any', inputmode: 'decimal' }, onInput: (v) => ((o.near = Math.max(0, Number(v) || 0)), save()) });
    const second = select([{ value: '-1', label: '…' }, ...opts], { value: String(keys[1]), onChange: (v) => ((keys[1] = Number(v)), setChildren(out)), attrs: nt });
    setChildren(
      setup,
      panel(
        'How to compare',
        h('div', { class: 'tk-col' },
          field('Which rows belong together', segmented([{ value: 'key', label: 'Same value in a column' }, { value: 'match', label: 'Find by itself' }, { value: 'row', label: 'Row 1 with row 1' }], { value: o.how, onChange: (v) => ((o.how = v), save(), draw()) }), o.how === 'key' ? 'Best when each row has a code, roll number or phone number. The order of the rows does not matter.' : o.how === 'match' ? 'For lists without a code. It finds rows that were put in or taken out and pairs rows that are mostly alike, in their order.' : 'Only for lists with the same rows in the same order. One extra row shifts all rows after it.'),
          o.how === 'key' ? h('div', { class: 'tk-options' }, field('This column', select(opts, { value: String(keys[0]), onChange: (v) => ((keys[0] = Number(v)), setChildren(out)), attrs: nt })), field('And also this one (optional)', second, 'For example name and date, if one alone repeats.')) : null,
          h('div', { class: 'tk-options sh-opts' },
            check('Ignore extra spaces', o.spaces, (v) => ((o.spaces = v), save())),
            check('Ignore capitals', o.caps, (v) => ((o.caps = v), save())),
            check('00123 and 123 are the same', o.zeros, (v) => ((o.zeros = v), save())),
            check('+91 or 0 before a mobile number does not matter', o.phones, (v) => ((o.phones = v), save())),
            field('Ignore number differences up to', near, '0.01 ignores one paisa.'),
          ),
          h('details', { class: 'sh-more' }, h('summary', null, `Columns to compare (${on.filter(Boolean).length} of ${pairs.length})`), h('div', { class: 'tk-row', style: 'gap:2px 18px' }, pairs.map(([i], k) => { const c = checkbox('', { checked: on[k], onChange: (v) => ((on[k] = v), setChildren(out)) }); setChildren(c.lastElementChild!, own(A!.headers[i])); return c; }))),
          onlyA.length ? h('div', { class: 'tk-hint' }, h('span', null, 'Only in the old file:'), ' ', own(onlyA.join(', '))) : null,
          onlyB.length ? h('div', { class: 'tk-hint' }, h('span', null, 'Only in the new file:'), ' ', own(onlyB.join(', '))) : null,
          h('div', { class: 'tk-row' }, button('Compare', { variant: 'primary', size: 'lg', icon: 'search', onClick: () => run() })),
        ),
      ),
    );
  }

  async function run() {
    const use = pairs.filter((_, k) => on[k]);
    if (!use.length) return fail(new Error('Tick at least one column to compare.'));
    const key = keys.filter((k, i) => k >= 0 && (i === 0 || k !== keys[0])).map((k) => pairs[k]);
    const isKey = (p: [number, number]) => o.how === 'key' && key.includes(p);
    const spec = { how: o.how, keys: o.how === 'key' ? key : [], pairs: use.filter((p) => !isKey(p)), spaces: o.spaces, caps: o.caps, zeros: o.zeros, phones: o.phones, near: o.near };
    const r = await jobs.job('Comparing…', (g) => engine.run<Done>('compare', { a: A!.ref, b: B!.ref, spec }, g), fail);
    if (!r) return;
    const columns = await engine.run<string[]>('columns', {});
    const count = r.count;
    const nothing = !count.add && !count.del && !count.chg;
    const states = new Set<State>(nothing ? ['same'] : ['add', 'del', 'chg']);
    const box = h('div', { class: 'tk-col' });
    let from = 0;
    const NAMES: Record<State, string> = { add: 'Added', del: 'Removed', chg: 'Changed', same: 'Same' };
    const show = async () => {
      const v = await engine.run<View>('view', { states: [...states], from, to: from + PER }).catch(() => null);
      if (!v) return;
      const head = h('tr', null, h('th', null, 'Status'), h('th', null, 'Row'), columns.map((x) => h('th', { 'data-no-translate': '' }, x)));
      const body = v.rows.map((d) =>
        h('tr', null,
          h('td', { class: d.s === 'same' ? '' : `sh-${d.s}` }, NAMES[d.s]),
          h('td', { 'data-no-translate': '' }, d.a && d.b && d.a !== d.b ? `${d.a} → ${d.b}` : String(d.b || d.a)),
          d.cells.map((c) => h('td', { 'data-no-translate': '', class: c.length > 1 ? 'sh-chg' : d.s === 'add' || d.s === 'del' ? `sh-${d.s}` : '', title: c.length > 1 ? `${c[1]} → ${c[0]}` : c[0] }, c.length > 1 && c[1] ? h('s', null, c[1]) : null, c[0] || (c.length > 1 ? '–' : ''))),
        ),
      );
      const step = (n: number) => {
        from = Math.max(0, from + n);
        void show();
        box.scrollIntoView({ block: 'nearest' });
      };
      setChildren(
        box,
        v.total ? h('div', { class: 'tk-table-wrap' }, h('table', { class: 'tk-table sh-table' }, h('thead', null, head), h('tbody', null, body))) : h('div', { class: 'sh-empty' }, 'No rows of this kind.'),
        v.total > PER
          ? h('div', { class: 'sh-pages' }, button('Back', { size: 'sm', icon: 'chevron-left', disabled: !from, attrs: { class: 'tk-btn sm sh-tap' }, onClick: () => step(-PER) }), h('span', { class: 'tk-hint' }, `Rows ${fmt(from + 1)} to ${fmt(Math.min(from + PER, v.total))} of ${fmt(v.total)}`), button('Next', { size: 'sm', icon: 'chevron-right', disabled: from + PER >= v.total, attrs: { class: 'tk-btn sm sh-tap' }, onClick: () => step(PER) }))
          : null,
      );
    };
    const pick = (s: State) => {
      const c = checkbox('', { checked: states.has(s), onChange: (v) => { if (v) states.add(s); else states.delete(s); from = 0; void show(); } });
      setChildren(c.lastElementChild!, h('span', { class: `tk-badge sh-key ${s === 'same' ? '' : 'sh-' + s}` }, `${NAMES[s]}: ${fmt(count[s])}`));
      return c;
    };
    const worst = r.cols.map((n, k) => ({ n, name: A!.headers[spec.pairs[k][0]] })).filter((x) => x.n).sort((a, b) => b.n - a.n);
    setChildren(
      out,
      panel(
        'Result',
        h('div', { class: 'tk-col' },
          nothing ? notice('No difference found. Both lists are the same with these settings.', 'success') : statGrid([{ label: 'Added rows', value: fmt(count.add) }, { label: 'Removed rows', value: fmt(count.del) }, { label: 'Changed rows', value: fmt(count.chg) }, { label: 'Changed cells', value: fmt(r.cells) }]),
          r.twiceCount ? notice(h('span', null, h('span', null, `Values that repeat in the chosen column: ${fmt(r.twiceCount)}. The first is paired with the first, the second with the second:`), ' ', own(r.twice.slice(0, 12).join(', '))), 'warn') : null,
          worst.length ? h('div', { class: 'tk-hint' }, h('span', null, 'Changes by column:'), ' ', own(worst.slice(0, 12).map((x) => `${x.name} ${x.n}`).join(', '))) : null,
          h('div', { class: 'tk-row', style: 'gap:2px 18px' }, (['chg', 'add', 'del', 'same'] as State[]).map(pick)),
          box,
        ),
      ),
      panel(
        'Download',
        h('div', { class: 'tk-col' },
          h('div', { class: 'tk-row', style: 'gap:2px 18px' }, check('Also write the rows that are the same', o.same, (v) => ((o.same = v), store.set(o))), check('Show old and new value in one cell', o.both, (v) => ((o.both = v), store.set(o)))),
          h('div', { class: 'sh-dl' }, saveButton('Excel with colours (.xlsx)', jobs, (g) => engine.run<Blob>('saveCompare', { out: { both: o.both, same: o.same, words: WORDS[hindi() ? 'hi' : 'en'], names: [A!.name, B!.name] } satisfies CompareOut }, g), () => `${fileName(baseName(B!.name) + ' compared')}.xlsx`, fail, true)),
          h('div', { class: 'tk-hint' }, 'The workbook has three sheets: all rows with colours, a list of every changed cell with its old and new value, and a summary. Formulas are compared by their results.'),
        ),
      ),
    );
    await show();
  }

  // After a swap the box on the left must fill the old side.
  const side = (t: Picked | null, first: boolean) => {
    if ((files.firstElementChild === pA) === first) A = t;
    else B = t;
    ready();
  };
  const srcA = tableSource({ ctx, engine, label: 'Old file', onTable: (t) => side(t, true) });
  const srcB = tableSource({ ctx, engine, label: 'New file', onTable: (t) => side(t, false) });
  const swap = button('Swap old and new', { size: 'sm', icon: 'arrow-left-right', variant: 'ghost', attrs: { class: 'tk-btn sm ghost sh-tap' }, onClick: () => { [A, B] = [B, A]; const l = [...files.children]; files.append(l[0]); titles(); ready(); } });
  const sample = button('Try with a sample', { size: 'sm', variant: 'ghost', attrs: { class: 'tk-btn sm ghost sh-tap' }, onClick: async () => {
    if (files.firstElementChild !== pA) files.prepend(pA), titles();
    await srcA.take(sampleOld(), 'stock-april');
    await srcB.take(sampleNew(), 'stock-may');
    await run();
  } });
  const pA = panel('Old file', srcA.el);
  const pB = panel('New file', srcB.el);
  const files = h('div', { class: 'tk-grid-2' }, pA, pB);
  const titles = () => [...files.children].forEach((p, i) => {
    p.querySelector('.tk-panel-title > span')!.textContent = i ? 'New file' : 'Old file';
    p.querySelector('.tk-drop-title')!.textContent = i ? 'New file' : 'Old file';
  });
  root.append(stack(files, h('div', { class: 'tk-row' }, sample, swap), jobs.el, setup, out));
};
export default mount;
