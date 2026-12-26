/** Pivot table: tap or drag columns to rows, columns, values and filters. */
import type { ToolMount } from '../types';
import type { Chart as ChartT } from 'chart.js';
import { button, checkbox, downloadBlob, field, fmt, h, input, notice, panel, persisted, segmented, select, setChildren, stack, toast } from '../../lib/ui';
import { injectCss } from './_kit';
import { chartPng, makeChart, PALETTE } from './_chart';
import { csvOf, type Cell } from './_sheets-cells';
import { check, Engine, fileName, hindi, jobBar, own, savedOptions, saveButton, tableSource, type Picked } from './_sheets-ui';
import { EMPTY, type Agg, type Group, type Label, type PivotResult, type PivotSpec, type Show } from './_sheets-pivot';
import { sampleSales } from './_sheets-samples';

injectCss(
  'pivot',
  `
.pv-fields{display:flex;flex-wrap:wrap;gap:8px}
.pv-field{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 14px;border:0;border-radius:13px;background:var(--card);color:var(--text);font:600 .97rem/1.2 var(--font);cursor:pointer;max-width:100%}
.pv-field>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pv-field small{color:var(--text-3);font-weight:600}
.pv-field[aria-expanded=true]{background:var(--pick);color:var(--pick-ink)}
.pv-field[aria-expanded=true] small{color:inherit}
.pv-menu{flex:1 1 100%;display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px;border-radius:14px;background:var(--tint)}
.pv-menu .tk-btn{background:var(--surface)}
.pv-zones{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.pv-zone{min-height:104px;padding:12px;border-radius:16px;background:var(--card);border:2px dashed transparent}
.pv-zone.over{border-color:var(--cat);background:var(--tint-soft)}
.pv-zone h3{margin:0 0 8px;font:600 1rem/1.3 var(--font);color:var(--text-2)}
.pv-zone>div{display:flex;flex-direction:column;gap:8px}
.pv-item{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:8px 8px 8px 12px;border-radius:12px;background:var(--surface-3)}
.pv-item b{flex:1 1 90px;min-width:0;font-weight:600;overflow-wrap:anywhere}
.pv-sel{flex:1 1 100%;display:flex;flex-wrap:wrap;gap:6px}
.pv-item .tk-select{height:40px;flex:1 1 130px;width:auto}
.pv-table td.pv-l{position:sticky;left:0;background:var(--surface);z-index:1;max-width:240px;overflow:hidden;text-overflow:ellipsis}
.pv-table tr.pv-sub td{font-weight:600;background:var(--surface-2)}
.pv-table tr.pv-total td{font-weight:700;background:var(--tint-soft);border-top:2px solid var(--border-strong)}
.pv-table th{white-space:nowrap}
.pv-table th.num{text-align:right}
.pv-table th.pv-over{text-align:left;border-left:1px solid var(--border)}
.pv-table thead tr:not(:first-child) th{top:var(--pv-top,40px)}
.pv-chart{position:relative;height:360px}
@media (max-width:760px){.pv-zones{grid-template-columns:minmax(0,1fr)}.pv-zone{min-height:0}.pv-item .tk-select,.pv-item .tk-btn.sm{height:44px}.pv-item .tk-btn.sm.icon-only{width:44px}.pv-chart{height:300px}}
`,
);

type Zone = 'rows' | 'cols' | 'vals' | 'filters';
interface Item {
  col: number;
  group: Group;
  agg: Agg;
  show: Show;
  /** Labels that stay, null = all. */
  keep: string[] | null;
}
const AGGS: { value: Agg; label: string }[] = [
  { value: 'sum', label: 'Sum' },
  { value: 'count', label: 'Count' },
  { value: 'avg', label: 'Average' },
  { value: 'min', label: 'Smallest' },
  { value: 'max', label: 'Largest' },
  { value: 'distinct', label: 'Different values' },
];
const GROUPS: { value: Group; label: string }[] = [
  { value: 'month', label: 'Month' },
  { value: 'quarter', label: 'Quarter (Jan to Mar is 1)' },
  { value: 'year', label: 'Calendar year' },
  { value: 'fy', label: 'Financial year (Apr to Mar)' },
  { value: 'fyq', label: 'Quarter of the financial year' },
  { value: 'mon', label: 'Month, all years together' },
  { value: 'day', label: 'Day' },
  { value: 'weekday', label: 'Day of the week' },
];
const SHOWS: { value: Show; label: string }[] = [
  { value: '', label: 'as a number' },
  { value: 'all', label: '% of everything' },
  { value: 'row', label: '% of the row' },
  { value: 'col', label: '% of the column' },
];
const START = { subtotals: false, totals: true, repeat: false, by: 'label', desc: false, style: 'in', dec: 'auto', chart: 'bar' };

const HI: Record<string, string> = { Jan: 'जनवरी', Feb: 'फ़रवरी', Mar: 'मार्च', Apr: 'अप्रैल', May: 'मई', Jun: 'जून', Jul: 'जुलाई', Aug: 'अगस्त', Sep: 'सितंबर', Oct: 'अक्टूबर', Nov: 'नवंबर', Dec: 'दिसंबर', Sunday: 'रविवार', Monday: 'सोमवार', Tuesday: 'मंगलवार', Wednesday: 'बुधवार', Thursday: 'गुरुवार', Friday: 'शुक्रवार', Saturday: 'शनिवार', FY: 'वित्त वर्ष', to: 'से' };
/** Labels made by the tool itself, in the language of the page. */
const local = (t: string, group: Group) => {
  if (!hindi()) return t;
  if (t === EMPTY) return '(खाली)';
  if (t === '(not a date)') return '(तारीख नहीं)';
  return group && group !== 'day' ? t.replace(/[A-Za-z]+/g, (w) => HI[w] ?? w) : t;
};
const TOTAL = () => (hindi() ? 'कुल' : 'Total');

const mount: ToolMount = (root, ctx) => {
  const engine = new Engine(ctx);
  const jobs = jobBar(engine);
  const store = persisted<unknown>('pivot-table', null);
  const o = savedOptions(store.get(), START, { by: ['label', 'value'], style: ['in', 'west', 'plain'], dec: ['auto', '0', '1', '2', '3'], chart: ['bar', 'line', 'pie'] });
  let t: Picked | null = null;
  let z: Record<Zone, Item[]> = { rows: [], cols: [], vals: [], filters: [] };
  let open = -1;
  let res: PivotResult | null = null;
  let chart: ChartT | null = null;
  let sortVal = 0;

  const box = h('div', { class: 'tk-col', hidden: true });
  const fields = h('div', { class: 'pv-fields' });
  const out = h('div', { class: 'tk-col' });
  const msg = h('div', { class: 'sh-warn' });
  const zoneBox = {} as Record<Zone, HTMLElement>;
  const TITLE: Record<Zone, string> = { rows: 'Rows', cols: 'Columns', vals: 'Values', filters: 'Filters' };
  const TIP: Record<Zone, string> = { rows: 'One line for each', cols: 'One column for each', vals: 'What to add up or count', filters: 'Take only some of the rows' };

  const item = (col: number): Item => ({ col, group: t!.kinds[col] === 'date' ? 'month' : '', agg: t!.kinds[col] === 'number' ? 'sum' : 'count', show: '', keep: null });
  function put(col: number, to: Zone, from?: { zone: Zone; i: number }) {
    let it = item(col);
    if (from) [it] = z[from.zone].splice(from.i, 1);
    // A column stands once in the rows or columns; a date may stand twice, by month here and by year there.
    if ((to === 'rows' || to === 'cols') && t!.kinds[it.col] !== 'date') for (const x of ['rows', 'cols'] as const) z[x] = z[x].filter((q) => q.col !== it.col);
    if (to === 'filters') z.filters = z.filters.filter((q) => q.col !== it.col);
    z[to].push(it);
    open = -1;
    draw();
    void run();
  }
  const zoneEl = (zone: Zone) => {
    zoneBox[zone] = h('div');
    const el = h('div', { class: 'pv-zone' }, h('h3', null, TITLE[zone]), zoneBox[zone]);
    el.addEventListener('dragover', (e) => (e.preventDefault(), el.classList.add('over')));
    el.addEventListener('dragleave', () => el.classList.remove('over'));
    el.addEventListener('drop', (e) => {
      e.preventDefault();
      el.classList.remove('over');
      const m = /^pv:(\d+)(?::(\w+):(\d+))?$/.exec(e.dataTransfer?.getData('text/plain') ?? '');
      if (m && t) put(Number(m[1]), zone, m[2] ? { zone: m[2] as Zone, i: Number(m[3]) } : undefined);
    });
    return el;
  };
  const drag = (el: HTMLElement, data: string) => {
    el.draggable = true;
    el.addEventListener('dragstart', (e) => e.dataTransfer?.setData('text/plain', data));
    return el;
  };

  function draw() {
    if (!t) return;
    setChildren(
      fields,
      t.headers.map((x, j) => {
        const b = h('button', { type: 'button', class: 'pv-field', 'aria-expanded': String(open === j), onClick: () => ((open = open === j ? -1 : j), draw()) }, own(x), h('small', null, t!.kinds[j] === 'number' ? '123' : t!.kinds[j] === 'date' ? 'date' : 'abc'));
        drag(b, `pv:${j}`);
        if (open !== j) return b;
        const add = (zone: Zone, label: string, ic: string) => button(label, { size: 'sm', icon: ic, attrs: { class: 'tk-btn sm sh-tap' }, onClick: () => put(j, zone) });
        return [b, h('div', { class: 'pv-menu' }, h('span', null, 'Put it in:'), add('rows', 'Rows', 'list'), add('cols', 'Columns', 'table'), add('vals', 'Values', 'calculator'), add('filters', 'Filters', 'sliders-horizontal'))];
      }),
    );
    for (const zone of Object.keys(TITLE) as Zone[])
      setChildren(
        zoneBox[zone],
        z[zone].length
          ? z[zone].map((it, i) => {
              const redo = () => (draw(), void run());
              const small = (ic: string, title: string, fn: () => void, off = false) => button('', { size: 'sm', icon: ic, title, disabled: off, attrs: { class: 'tk-btn sm icon-only sh-tap' }, onClick: fn });
              const swap = (d: number) => () => { const l = z[zone]; [l[i], l[i + d]] = [l[i + d], l[i]]; redo(); };
              const isDate = t!.kinds[it.col] === 'date';
              return drag(
                h('div', { class: 'pv-item' },
                  own(t!.headers[it.col], 'b'),
                  h('div', { class: 'tk-row', style: 'gap:6px;flex-wrap:nowrap' },
                    z[zone].length > 1 && zone !== 'filters' ? [small('arrow-up', 'Move up', swap(-1), i === 0), small('arrow-down', 'Move down', swap(1), i === z[zone].length - 1)] : null,
                    small('x', 'Remove', () => (z[zone].splice(i, 1), redo())),
                  ),
                  zone === 'vals' || isDate ? h('div', { class: 'pv-sel' },
                    zone === 'vals' ? select(AGGS, { value: it.agg, onChange: (v) => ((it.agg = v as Agg), run()), attrs: { 'aria-label': 'What to work out' } }) : null,
                    zone === 'vals' ? select(SHOWS, { value: it.show, onChange: (v) => ((it.show = v as Show), run()), attrs: { 'aria-label': 'Show as' } }) : null,
                    zone !== 'vals' && isDate ? select(GROUPS, { value: it.group, onChange: (v) => ((it.group = v as Group), (it.keep = null), redo()), attrs: { 'aria-label': 'Dates by' } }) : null,
                  ) : null,
                  zone === 'filters' ? filterBox(it) : null,
                ),
                `pv:${it.col}:${zone}:${i}`,
              );
            })
          : h('span', { class: 'tk-hint' }, TIP[zone]),
      );
  }

  function filterBox(it: Item) {
    const btn = button(it.keep ? `${it.keep.length} chosen` : 'Choose', { size: 'sm', icon: 'check' });
    const list = h('div', { class: 'tk-col', style: 'flex:1 1 100%', hidden: true });
    btn.addEventListener('click', async () => {
      if (!list.hidden) return void (list.hidden = true);
      const d = await engine.run<{ total: number; list: (Label & { n: number })[] }>('distinct', { ref: t!.ref, col: it.col, group: it.group }).catch(() => null);
      if (!d) return;
      const keep = new Set(it.keep ?? d.list.map((l) => l.k));
      const rows = h('div', { class: 'sh-scroll' });
      const apply = () => {
        it.keep = keep.size === d.list.length ? null : [...keep];
        btn.lastElementChild!.textContent = it.keep ? `${it.keep.length} chosen` : 'Choose';
        void run();
      };
      const find = input({ type: 'search', placeholder: 'Search', onInput: () => paint() });
      const paint = () => {
        const q = find.value.trim().toLowerCase();
        setChildren(rows, d.list.filter((l) => l.t.toLowerCase().includes(q)).slice(0, 400).map((l) => {
          const c = checkbox('', { checked: keep.has(l.k), onChange: (v) => { if (v) keep.add(l.k); else keep.delete(l.k); apply(); } });
          setChildren(c.lastElementChild!, own(`${local(l.t, it.group)} (${fmt(l.n)})`));
          return h('div', null, c);
        }));
      };
      paint();
      const all = (v: boolean) => () => { d.list.forEach((l) => (v ? keep.add(l.k) : keep.delete(l.k))); paint(); apply(); };
      setChildren(list, d.list.length > 8 ? find : null, h('div', { class: 'tk-row' }, button('All', { size: 'sm', onClick: all(true) }), button('None', { size: 'sm', onClick: all(false) })), rows, d.total > 3000 ? h('div', { class: 'tk-hint' }, 'Only the first 3,000 values can be chosen.') : null);
      list.hidden = false;
    });
    return [btn, list];
  }

  const valName = (v: Item) => {
    const n = t!.headers[v.col];
    const p = v.show ? ' %' : '';
    if (hindi()) return `${n}: ${{ sum: 'जोड़', count: 'गिनती', avg: 'औसत', min: 'सबसे कम', max: 'सबसे ज़्यादा', distinct: 'अलग-अलग' }[v.agg]}${p}`;
    return `${{ sum: 'Sum of', count: 'Count of', avg: 'Average of', min: 'Smallest', max: 'Largest', distinct: 'Different values:' }[v.agg]} ${n}${p}`;
  };
  const decimals = () =>
    z.vals.map((v, k) => {
      if (v.show) return 1;
      if (v.agg === 'count' || v.agg === 'distinct') return 0;
      if (o.dec !== 'auto') return Number(o.dec);
      const n = z.vals.length;
      return res!.rows.every((r) => r.cells.every((x, i) => i % n !== k || x === null || Number.isInteger(x))) ? 0 : 2;
    });
  const zed = (v: Item, d: number, x: number) => {
    const dec = d ? '.' + '0'.repeat(d) : '';
    if (v.show) return `0${dec}%`;
    if (o.style === 'plain') return d ? '0' + dec : '0';
    if (o.style === 'west' || Math.abs(x) < 1e5) return '#,##0' + dec;
    const lakh = `##\\,##\\,##0${dec}`;
    const crore = `##\\,##\\,##\\,##0${dec}`;
    return x < 0 ? `#,##0${dec};-${x <= -1e7 ? crore : lakh}` : `[>=10000000]${crore};[>=100000]${lakh};#,##0${dec}`;
  };

  /** Everything that is shown and saved: title rows, then the rows with their numbers. */
  function matrix(repeat: boolean) {
    const r = res!;
    const nv = z.vals.length;
    const nc = z.cols.length;
    const nr = Math.max(1, z.rows.length);
    const dec = decimals();
    const names = z.vals.map(valName);
    const groups = nc ? r.cols.map((c) => c.map((x, i) => local(x, z.cols[i].group))) : [];
    const totalCols = !nc || o.totals;
    const cellsOf = (c: (number | null)[]) => {
      const all = nc ? c.slice(0, r.cols.length * nv) : [];
      return totalCols ? [...all, ...c.slice(-nv)] : all;
    };
    const num = (x: number | null, i: number): Cell => {
      if (x === null) return '';
      const k = i % nv;
      const f = zed(z.vals[k], dec[k], x);
      const w = z.vals[k].show ? `${(x * 100).toFixed(dec[k])}%` : o.style === 'plain' ? x.toFixed(dec[k]) : x.toLocaleString(o.style === 'west' ? 'en-US' : 'en-IN', { minimumFractionDigits: dec[k], maximumFractionDigits: dec[k] });
      return { v: x, z: f, w };
    };
    const head: string[][] = [];
    const lead = z.rows.length ? z.rows.map((x) => t!.headers[x.col]) : [''];
    const blank = lead.map(() => '');
    if (!nc) head.push([...lead, ...names]);
    else {
      for (let d = 0; d < nc; d++) {
        const last = d === nc - 1 && nv === 1;
        head.push([...(last ? lead : blank), ...groups.flatMap((g) => names.map(() => g[d])), ...(totalCols ? names.map(() => (d === 0 ? TOTAL() : '')) : [])]);
      }
      if (nv > 1) head.push([...lead, ...groups.flatMap(() => names), ...(totalCols ? names : [])]);
    }
    const rows: { kind: 'row' | 'sub' | 'total'; cells: Cell[] }[] = [];
    let prev: string[] = [];
    if (z.rows.length)
      for (const x of r.rows) {
        const l = x.labels.map((q, i) => local(q, z.rows[i].group));
        const sub = x.kind === 'sub';
        const show = sub ? [...l.map((q, i) => (i === l.length - 1 ? `${q} ${TOTAL()}` : repeat ? q : '')), ...Array<string>(nr - l.length).fill('')] : l.map((q, i) => (repeat || l.slice(0, i + 1).some((p, k) => p !== prev[k]) ? q : ''));
        rows.push({ kind: x.kind, cells: [...show, ...cellsOf(x.cells).map(num)] });
        prev = sub ? [] : l;
      }
    if (o.totals || !z.rows.length) rows.push({ kind: 'total', cells: [TOTAL(), ...Array<string>(nr - 1).fill(''), ...cellsOf(r.total).map(num)] });
    // Titles over several columns are merged in the Excel file.
    const merges: [number, number, number, number][] = [];
    if (nc) for (let d = 0; d < nc; d++) for (let i = 0; i < r.cols.length; ) {
      let j = i + 1;
      while (j < r.cols.length && r.cols[j].slice(0, d + 1).join('\u0001') === r.cols[i].slice(0, d + 1).join('\u0001')) j++;
      if ((j - i) * nv > 1) merges.push([d, nr + i * nv, 1, (j - i) * nv]);
      i = j;
    }
    return { head, rows, nr, merges, dec };
  }

  let turn = 0;
  async function run() {
    const mine = ++turn;
    chart?.destroy();
    chart = null;
    setChildren(msg);
    if (!t) return;
    if (!z.vals.length || !(z.rows.length || z.cols.length)) {
      res = null;
      return setChildren(out, h('div', { class: 'sh-empty' }, z.vals.length ? 'Put a column in Rows or Columns.' : 'Put a column in Values, for example the amount.'));
    }
    if (sortVal >= z.vals.length) sortVal = 0;
    const pick = (l: Item[]) => l.map((x) => ({ col: x.col, group: t!.kinds[x.col] === 'date' ? x.group : ('' as Group) }));
    const spec: PivotSpec = { rows: pick(z.rows), cols: pick(z.cols), vals: z.vals.map(({ col, agg, show }) => ({ col, agg, show })), filters: z.filters.filter((f) => f.keep).map((f) => ({ ...pick([f])[0], keep: f.keep! })), sort: { by: o.by as 'label', desc: o.desc, val: sortVal }, subtotals: o.subtotals };
    const r = await jobs.job('Working…', (p) => engine.run<PivotResult>('pivot', { ref: t!.ref, spec }, p), (e) => mine === turn && setChildren(out, notice(e.message, 'error')));
    if (!r || mine !== turn) return;
    res = r;
    show();
  }

  function show() {
    const m = matrix(o.repeat);
    const MAX = 500;
    const wide = 120;
    const body = m.rows.length > MAX ? [...m.rows.slice(0, MAX), m.rows[m.rows.length - 1]] : m.rows;
    const cut = (r: Cell[]) => r.slice(0, wide);
    const canvas = h('canvas');
    const chartBox = h('div', { class: 'pv-chart' }, canvas);
    const tbl = h('table', { class: 'tk-table pv-table', 'data-no-translate': '' },
      h('thead', null, m.head.map((r, d) => h('tr', null, cut(r).map((x, i) => {
        const q = m.merges.find((g) => g[0] === d && i >= g[1] && i < g[1] + g[3]);
        if (q && q[1] !== i) return null;
        return h('th', { class: q ? 'pv-over' : i >= m.nr ? 'num' : '', colspan: q ? Math.min(q[3], wide - i) : undefined }, x as string);
      })))),
      h('tbody', null, body.map((r) => h('tr', { class: r.kind === 'row' ? '' : `pv-${r.kind}` }, cut(r.cells).map((x, i) => h('td', { class: i >= m.nr ? 'num' : i === 0 ? 'pv-l' : '' }, typeof x === 'object' ? x.w : String(x)))))),
    );
    const base = () => fileName(src.base() + ' pivot');
    setChildren(
      out,
      panel(
        'Pivot table',
        h('div', { class: 'tk-col' },
          h('div', { class: 'tk-hint' }, res!.used === t!.count ? `Rows read: ${fmt(res!.used)}. Lines in the table: ${fmt(res!.rows.length)}.` : `Rows after the filters: ${fmt(res!.used)} of ${fmt(t!.count)}. Lines in the table: ${fmt(res!.rows.length)}.`),
          res!.notNumbers ? notice(`Rows with text where a number should be: ${fmt(res!.notNumbers)}. They do not count in sums and averages.`, 'warn') : null,
          !res!.used ? notice('No row is left after the filters.', 'warn') : h('div', { class: 'tk-table-wrap' }, tbl),
          m.rows.length > MAX || m.head[0].length > wide ? h('div', { class: 'tk-hint' }, `The page shows the first ${MAX} lines and ${wide} columns. The files have all of them.`) : null,
          h('div', { class: 'sh-dl' },
            saveButton('Excel (.xlsx)', jobs, (g) => {
              const x = matrix(o.repeat);
              const width = x.head[0].length;
              return engine.run<Blob>('build', { sheets: [{ name: 'Pivot', heads: x.head.length, rows: [...x.head, ...x.rows.map((r) => r.cells)], rowLook: Object.fromEntries(x.rows.flatMap((r, i) => (r.kind === 'row' ? [] : [[i + x.head.length, r.kind === 'total' ? 'total' : 'bold']]))), freeze: x.head.length, freezeCols: Math.min(x.nr, 3), merges: x.merges.filter((q) => q[1] + q[3] <= width) }] }, g);
            }, () => `${base()}.xlsx`, (e) => setChildren(msg, notice(e.message, 'error')), true),
            button('CSV', { icon: 'download', onClick: () => { const x = matrix(true); downloadBlob(new Blob([csvOf([...x.head, ...x.rows.map((r) => r.cells.map((c, i) => (typeof c === 'object' && !z.vals[(i - x.nr) % z.vals.length]?.show ? c.v.toFixed(x.dec[(i - x.nr) % z.vals.length]) : c)))])], { type: 'text/csv;charset=utf-8' }), `${base()}.csv`); } }),
          ),
        ),
      ),
      panel(
        { title: 'Chart', actions: [button('Save chart (PNG)', { size: 'sm', icon: 'download', attrs: { class: 'tk-btn sm sh-tap' }, onClick: async () => (chart ? downloadBlob(await chartPng(chart), `${base()}.png`) : toast('Nothing to download')) })] },
        h('div', { class: 'tk-col' },
          h('div', null, segmented([{ value: 'bar', label: 'Bars' }, { value: 'line', label: 'Line' }, { value: 'pie', label: 'Pie' }], { value: o.chart, onChange: (v) => ((o.chart = v), store.set(o), void paint(canvas)) })),
          chartBox,
          res!.rows.filter((r) => r.kind === 'row').length > 30 || res!.cols.length > 12 ? h('div', { class: 'tk-hint' }, 'The chart shows the first 30 lines and 12 columns.') : null,
        ),
      ),
    );
    const first = tbl.querySelector('thead tr') as HTMLElement | null;
    if (first && m.head.length > 1) [...tbl.querySelectorAll<HTMLElement>('thead tr')].reduce((top, tr) => { tr.querySelectorAll<HTMLElement>('th').forEach((x) => (x.style.top = top + 'px')); return top + tr.offsetHeight; }, 0);
    void paint(canvas);
  }

  async function paint(canvas: HTMLCanvasElement) {
    chart?.destroy();
    chart = null;
    if (!res) return;
    const nv = z.vals.length;
    const rows = z.rows.length ? res.rows.filter((r) => r.kind === 'row').slice(0, 30) : [];
    const pct = (x: number | null, k: number) => (x === null ? null : z.vals[k].show ? Math.round(x * 1000) / 10 : x);
    const names = z.vals.map(valName);
    let labels: string[];
    let sets: { label: string; data: (number | null)[] }[];
    if (rows.length) {
      labels = rows.map((r) => r.labels.map((x, i) => local(x, z.rows[i].group)).join(', '));
      sets = z.cols.length ? res.cols.slice(0, 12).map((c, i) => ({ label: c.map((x, d) => local(x, z.cols[d].group)).join(', '), data: rows.map((r) => pct(r.cells[i * nv], 0)) })) : names.map((label, k) => ({ label, data: rows.map((r) => pct(r.cells[r.cells.length - nv + k], k)) }));
    } else {
      labels = res.cols.slice(0, 30).map((c) => c.map((x, d) => local(x, z.cols[d].group)).join(', '));
      sets = names.map((label, k) => ({ label, data: labels.map((_, i) => pct(res!.total[i * nv + k], k)) }));
    }
    const pie = o.chart === 'pie';
    // A pie has one ring: the row totals of the first value.
    if (pie && rows.length) sets = [{ label: names[0], data: rows.map((r) => pct(r.cells[r.cells.length - nv], 0)) }];
    const show = (v: number) => v.toLocaleString(o.style === 'west' ? 'en-US' : 'en-IN', { maximumFractionDigits: 2 });
    const c = await makeChart(canvas, {
      type: pie ? 'doughnut' : o.chart === 'line' ? 'line' : 'bar',
      data: { labels, datasets: (pie ? sets.slice(0, 1) : sets).map((s, i) => ({ ...s, backgroundColor: pie ? labels.map((_, k) => PALETTE[k % PALETTE.length]) : PALETTE[i % PALETTE.length], borderColor: pie ? 'transparent' : PALETTE[i % PALETTE.length], borderRadius: 5, borderWidth: o.chart === 'line' ? 2.5 : 0, tension: 0.25, maxBarThickness: 46 })) },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: { legend: { display: pie || sets.length > 1, position: 'bottom' }, tooltip: { callbacks: { label: (q: any) => `${pie ? q.label : q.dataset.label}: ${show(Number(q.raw))}` } } },
        scales: pie ? {} : { x: { grid: { display: false } }, y: { beginAtZero: true, ticks: { callback: (v: any) => show(Number(v)) } } },
      } as any,
    });
    if (canvas.isConnected) chart = c;
    else c.destroy();
  }

  function use(x: Picked | null) {
    const same = x && t && x.headers.join('|') === t.headers.join('|') && x.kinds.join() === t.kinds.join();
    t = x;
    box.hidden = !x;
    if (!x) return setChildren(out);
    if (!same) {
      // A first table: the text column with few different values against the last number.
      z = { rows: [], cols: [], vals: [], filters: [] };
      open = -1;
      const few = x.headers.map((_, j) => ({ j, n: new Set(x.sample[j]).size })).filter((c) => x.kinds[c.j] === 'text' && x.sample[c.j].length && c.n <= Math.max(3, x.sample[c.j].length * 0.6)).sort((a, b) => a.j - b.j);
      const nums = x.kinds.flatMap((k, j) => (k === 'number' ? [j] : []));
      const date = x.kinds.indexOf('date');
      if (few[0]) z.rows.push(item(few[0].j));
      else if (date >= 0) z.rows.push(item(date));
      if (few[0] && date >= 0) z.cols.push({ ...item(date), group: 'fy' });
      const v = nums.reverse().find((j) => /amount|total|value|price|sales|रकम|राशि|कुल/i.test(x.headers[j])) ?? nums[0] ?? few[0]?.j;
      if (v !== undefined) z.vals.push(item(v));
    } else z.filters.forEach((f) => (f.keep = null));
    draw();
    void run();
  }

  const save = (again = true) => {
    store.set(o);
    if (again) void run();
    else if (res) show();
  };
  const src = tableSource({ ctx, engine, label: 'Choose an Excel or CSV file', sample: { name: 'Sample sales', text: sampleSales }, onTable: use });
  setChildren(
    box,
    panel(
      'Build your table',
      h('div', { class: 'tk-col' },
        h('div', { class: 'tk-hint' }, 'Tap a column and choose where it goes. With a mouse you can also drag it.'),
        fields,
        h('div', { class: 'pv-zones' }, zoneEl('rows'), zoneEl('cols'), zoneEl('vals'), zoneEl('filters')),
        h('div', { class: 'tk-options' },
          field('Sort lines by', select([{ value: 'label|', label: 'Name, A to Z' }, { value: 'label|d', label: 'Name, Z to A' }, { value: 'value|d', label: 'Value, largest first' }, { value: 'value|', label: 'Value, smallest first' }], { value: `${o.by}|${o.desc ? 'd' : ''}`, onChange: (v) => { [o.by, o.desc] = [v.split('|')[0], v.endsWith('d')]; save(); } })),
          field('Numbers like', select([{ value: 'in', label: '12,34,567 (Indian)' }, { value: 'west', label: '1,234,567' }, { value: 'plain', label: '1234567' }], { value: o.style, onChange: (v) => ((o.style = v), save(false)) })),
          field('Digits after the point', select([{ value: 'auto', label: 'By itself' }, '0', '1', '2', '3'], { value: o.dec, onChange: (v) => ((o.dec = v), save(false)) })),
        ),
        h('div', { class: 'tk-row', style: 'gap:2px 18px' },
          check('Totals', o.totals, (v) => ((o.totals = v), save(false))),
          check('Subtotals for groups', o.subtotals, (v) => ((o.subtotals = v), save())),
          check('Repeat names in every line', o.repeat, (v) => ((o.repeat = v), save(false))),
        ),
      ),
    ),
  );
  root.append(stack(panel('Your data', src.el), box, jobs.el, msg, out));
  return () => chart?.destroy();
};
export default mount;
