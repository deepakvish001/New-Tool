// CSV Studio: open very large CSV files in the browser. Parsing, sorting, filtering,
// profiling and cleaning run in a Web Worker; the grid renders only visible cells.
import type { ToolMount } from '../types';
import {
  h,
  stack,
  panel,
  button,
  input,
  select,
  checkbox,
  dropzone,
  notice,
  setChildren,
  progressBar,
  icon,
  textarea,
  downloadBlob,
  toast,
  fmt,
  formatBytes,
  debounce,
  baseName,
  busy,
  tabs,
  copyText,
  badge,
  row,
} from '../../lib/ui';
import { virtualGrid, measureWidths } from './_grid';
import { injectCss, chipPicker, meter } from './_kit';
import { isNumType, type ColType } from './_csvcore';
import { DELIMS } from './_csv';
import { Faker, makeRecord } from './_mockdata';
import { makeChart, chartPng, PALETTE, sparkHist } from './_chart';
import type { Chart as ChartT } from 'chart.js';

injectCss(
  'csv-studio',
  `
.cs-top{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between}
.cs-title{display:flex;gap:10px;align-items:center;min-width:0;flex-wrap:wrap}
.cs-title b{font-size:1rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:360px}
.cs-toolbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.cs-toolbar .tk-input{max-width:280px}
.cs-filters{display:flex;flex-direction:column;gap:8px}
.cs-filter{display:grid;grid-template-columns:minmax(120px,1.2fr) minmax(120px,1fr) minmax(120px,1.4fr) auto;gap:8px;align-items:center}
@media (max-width:700px){.cs-filter{grid-template-columns:1fr 1fr}}
.cs-status{display:flex;gap:10px;align-items:center;font-size:.8rem;color:var(--text-3);min-height:30px;flex-wrap:wrap}
.cs-status .tk-input{height:30px;font-size:.82rem;flex:1;min-width:180px}
.cs-prof{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px}
.cs-pcard{border:1px solid var(--border);border-radius:var(--radius);padding:12px;background:var(--surface);display:flex;flex-direction:column;gap:8px;min-width:0}
.cs-pcard h4{margin:0;font-size:.92rem;display:flex;justify-content:space-between;gap:8px;align-items:center}
.cs-pcard h4 span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cs-kv{display:grid;grid-template-columns:auto 1fr;gap:2px 12px;font-size:.8rem}
.cs-kv dt{color:var(--text-3)}
.cs-kv dd{margin:0;text-align:right;font-variant-numeric:tabular-nums;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cs-top-vals{font-size:.78rem;display:flex;flex-direction:column;gap:3px}
.cs-top-vals div{display:grid;grid-template-columns:1fr auto;gap:8px}
.cs-top-vals span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cs-top-vals span:last-child{color:var(--text-3);font-variant-numeric:tabular-nums}
.cs-chart-wrap{position:relative;height:440px}
.cs-clean{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
.cs-op{border:1px solid var(--border);border-radius:var(--radius);padding:12px;display:flex;flex-direction:column;gap:10px;background:var(--surface)}
.cs-op h4{margin:0;font-size:.9rem}
.cs-op p{margin:0;font-size:.8rem;color:var(--text-3)}
.cs-landing{display:grid;gap:14px}
`,
);

type Meta = { headers: string[]; types: ColType[]; rowCount: number; viewCount: number; canUndo: boolean };

const TYPE_LABEL: Record<ColType, string> = { integer: 'integer', number: 'decimal', boolean: 'yes/no', date: 'date', text: 'text', empty: 'empty' };
const OPS = [
  { value: 'contains', label: 'contains' },
  { value: 'not-contains', label: 'does not contain' },
  { value: 'equals', label: 'equals' },
  { value: 'not-equals', label: 'is not' },
  { value: 'starts', label: 'starts with' },
  { value: 'ends', label: 'ends with' },
  { value: 'gt', label: '>' },
  { value: 'gte', label: '≥' },
  { value: 'lt', label: '<' },
  { value: 'lte', label: '≤' },
  { value: 'empty', label: 'is empty' },
  { value: 'not-empty', label: 'is not empty' },
  { value: 'regex', label: 'matches regex' },
];

function sampleCsv(n = 20000): string {
  const f = new Faker(2024, 'mixed');
  const lines: string[] = [];
  const head = Object.keys(makeRecord(new Faker(1), 'orders', 0));
  lines.push(head.join(','));
  for (let i = 0; i < n; i++) {
    const r = makeRecord(f, 'orders', i);
    lines.push(
      head
        .map((k) => {
          const v = r[k];
          const s = v === null || v === undefined ? '' : String(v);
          return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        })
        .join(','),
    );
  }
  return lines.join('\n');
}

const mount: ToolMount = (root, ctx) => {
  const worker = new Worker(new URL('./_csv-worker.ts', import.meta.url), { type: 'module' });
  ctx.signal.addEventListener('abort', () => worker.terminate());
  let seq = 0;
  const waiting = new Map<number, { res: (v: any) => void; rej: (e: Error) => void; progress?: (m: any) => void }>();
  worker.onmessage = (e) => {
    const m = e.data;
    const w = waiting.get(m.id);
    if (!w) return;
    if (m.type === 'progress') return w.progress?.(m);
    waiting.delete(m.id);
    if (m.type === 'error') w.rej(new Error(m.message));
    else w.res(m);
  };
  worker.onerror = (e) => {
    toast('The CSV engine crashed: ' + (e.message || 'out of memory?'), 'error', 5000);
    for (const w of waiting.values()) w.rej(new Error(e.message || 'Worker error'));
    waiting.clear();
  };
  const call = (type: string, payload: any = {}, progress?: (m: any) => void): Promise<any> =>
    new Promise((res, rej) => {
      const id = ++seq;
      waiting.set(id, { res, rej, progress });
      worker.postMessage({ type, id, ...payload });
    });

  // ---------------------------------------------------------------- state
  let meta: Meta | null = null;
  let fileName = 'data.csv';
  let fileInfo = '';
  let sort: { col: number; dir: 'asc' | 'desc' } | null = null;
  let filters: { col: number; op: string; value: string }[] = [];
  let search = '';

  // ---------------------------------------------------------------- landing
  const delimSel = select(DELIMS, { value: 'auto' });
  const encSel = select(
    [
      { value: '', label: 'Auto (UTF-8)' },
      { value: 'utf-8', label: 'UTF-8' },
      { value: 'windows-1252', label: 'Windows-1252 / Latin-1' },
      { value: 'utf-16le', label: 'UTF-16 LE' },
      { value: 'shift_jis', label: 'Shift-JIS' },
    ],
    { value: '' },
  );
  const hdrChk = checkbox('First row is header', { checked: true });
  const pasteTa = textarea({ rows: 6, mono: true, placeholder: 'Or paste CSV / TSV text here and press "Load pasted data"', wrap: false });
  const prog = progressBar();
  const progLabel = h('div', { class: 'tk-hint' });
  const progWrap = h('div', { class: 'tk-col', style: 'gap:6px' }, prog, progLabel);
  progWrap.hidden = true;
  const loadErr = h('div');
  const drop = dropzone({
    accept: '.csv,.tsv,.txt,.tab,.psv,.dat,text/csv,text/plain,text/tab-separated-values',
    ctx,
    label: 'Drop a CSV file here or click to choose',
    hint: 'Handles files of 50 MB+ and hundreds of thousands of rows · nothing is uploaded',
    onFiles: (f) => load({ file: f[0] }),
  });
  const landing = h(
    'div',
    { class: 'cs-landing' },
    drop,
    panel(
      'Options',
      h(
        'div',
        { class: 'tk-options' },
        h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Delimiter'), delimSel),
        h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Encoding'), encSel),
        h('div', { class: 'tk-field is-check' }, hdrChk),
      ),
      pasteTa,
      row(
        button('Load pasted data', { variant: 'primary', icon: 'clipboard-paste', onClick: () => (pasteTa.value.trim() ? load({ text: pasteTa.value, name: 'pasted.csv' }) : toast('Paste some CSV first', 'error')) }),
        button('Try a sample (20,000 orders)', { icon: 'sparkles', onClick: () => load({ text: sampleCsv(), name: 'sample-orders.csv' }) }),
      ),
    ),
    progWrap,
    loadErr,
  );

  async function load(src: { file?: File; text?: string; name?: string }) {
    setChildren(loadErr);
    progWrap.hidden = false;
    prog.set(0);
    progLabel.textContent = 'Reading…';
    landing.querySelectorAll('button').forEach((b) => ((b as HTMLButtonElement).disabled = true));
    const t0 = performance.now();
    try {
      const m = await call(
        'load',
        { file: src.file, text: src.text, delimiter: delimSel.value, header: hdrChk.input.checked, encoding: encSel.value || undefined },
        (p) => {
          prog.set(p.frac);
          progLabel.textContent = `Parsing… ${fmt(p.rows)} rows (${Math.round(p.frac * 100)}%)`;
        },
      );
      fileName = src.file?.name ?? src.name ?? 'data.csv';
      const secs = (performance.now() - t0) / 1000;
      fileInfo = `${src.file ? formatBytes(src.file.size) + ' · ' : ''}${DELIMS.find((d) => d.value === m.delimiter)?.label ?? `"${m.delimiter}"`} · ${m.encoding} · loaded in ${fmt(secs, 1)}s`;
      if (!m.headers.length) throw new Error('No data found in this file.');
      sort = null;
      filters = [];
      search = '';
      searchInp.value = '';
      setMeta(m);
      landing.hidden = true;
      workspace.hidden = false;
      showTab('data');
      if (m.quoteErrors) toast(`Note: ${m.quoteErrors} unclosed quote(s) were found; check the last column of affected rows.`, 'info', 5000);
    } catch (e: any) {
      setChildren(loadErr, notice('Could not open this data: ' + (e?.message ?? e), 'error'));
    } finally {
      progWrap.hidden = true;
      landing.querySelectorAll('button').forEach((b) => ((b as HTMLButtonElement).disabled = false));
    }
  }

  // ---------------------------------------------------------------- workspace
  const titleName = h('b');
  const titleStats = h('span', { class: 'tk-hint' });
  const undoBtn = button('Undo', { size: 'sm', icon: 'undo-2', onClick: () => doUndo() });
  const newBtn = button('Open another file', { size: 'sm', variant: 'ghost', icon: 'folder-open', onClick: () => ((workspace.hidden = true), (landing.hidden = false)) });
  const top = h('div', { class: 'cs-top' }, h('div', { class: 'cs-title' }, icon16('table'), titleName, titleStats), h('div', { class: 'tk-row' }, undoBtn, newBtn));

  const tabBar = tabs(
    [
      { id: 'data', label: 'Data' },
      { id: 'profile', label: 'Column profile' },
      { id: 'chart', label: 'Chart' },
      { id: 'clean', label: 'Clean' },
      { id: 'export', label: 'Export' },
    ],
    { onChange: (id) => showTab(id) },
  );

  // Data tab --------------------------------------------------------------
  const searchInp = input({ placeholder: 'Search all columns…', attrs: { type: 'search', 'aria-label': 'Search all columns' } });
  searchInp.addEventListener(
    'input',
    debounce(() => {
      search = searchInp.value;
      runQuery();
    }, 250),
  );
  const filterBox = h('div', { class: 'cs-filters' });
  const filterPanel = h('div', { class: 'tk-col', style: 'gap:8px' }, filterBox, row(button('Add filter', { size: 'sm', icon: 'plus', onClick: () => addFilter() }), button('Clear all', { size: 'sm', variant: 'ghost', onClick: () => ((filters = []), renderFilters(), runQuery()) })));
  filterPanel.hidden = true;
  const filterBtn = button('Filters', { size: 'sm', icon: 'sliders-horizontal', onClick: () => ((filterPanel.hidden = !filterPanel.hidden), !filterPanel.hidden && !filters.length && addFilter()) });
  const viewInfo = h('span', { class: 'tk-hint' });
  const cellPos = h('span');
  const cellVal = input({ readonly: true, placeholder: 'Click a cell to see its full value', attrs: { 'aria-label': 'Selected cell value' } });
  const grid = virtualGrid({
    height: 'min(64vh, 640px)',
    emptyText: 'No rows match the current search or filters',
    onHeaderClick: (c) => {
      if (!sort || sort.col !== c) sort = { col: c, dir: 'asc' };
      else if (sort.dir === 'asc') sort = { col: c, dir: 'desc' };
      else sort = null;
      grid.setSort(sort ? sort.col : null, sort?.dir);
      runQuery(true);
    },
    onCellClick: (r, c, v) => {
      cellPos.textContent = `Row ${fmt(r + 1)} · ${meta?.headers[c] ?? ''}`;
      cellVal.value = v;
    },
  });
  const dataTab = h(
    'div',
    { class: 'tk-col' },
    h('div', { class: 'cs-toolbar' }, searchInp, filterBtn, viewInfo),
    filterPanel,
    grid,
    h('div', { class: 'cs-status' }, cellPos, cellVal, button('', { size: 'sm', variant: 'ghost', icon: 'copy', title: 'Copy value', onClick: () => cellVal.value && copyText(cellVal.value).then(() => toast('Copied')) })),
    h('div', { class: 'tk-hint' }, 'Tip: click a column header to sort (again for descending, a third time to reset). Drag a header edge to resize. Use arrow keys to move and Ctrl+C to copy a cell.'),
  );

  function addFilter() {
    if (!meta) return;
    filters.push({ col: 0, op: 'contains', value: '' });
    renderFilters();
  }
  function renderFilters() {
    filterBtn.querySelector('span')!.textContent = filters.length ? `Filters (${filters.length})` : 'Filters';
    setChildren(
      filterBox,
      filters.map((f, i) => {
        const colSel = select(meta!.headers.map((x, j) => ({ value: String(j), label: x })), { value: String(f.col), onChange: (v) => ((f.col = Number(v)), runQuery()) });
        const val = input({ value: f.value, placeholder: 'Value' });
        const opSel = select(OPS, {
          value: f.op,
          onChange: (v) => {
            f.op = v;
            val.hidden = v === 'empty' || v === 'not-empty';
            runQuery();
          },
        });
        val.hidden = f.op === 'empty' || f.op === 'not-empty';
        val.addEventListener(
          'input',
          debounce(() => {
            f.value = val.value;
            runQuery();
          }, 300),
        );
        return h('div', { class: 'cs-filter' }, colSel, opSel, val, button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Remove filter', onClick: () => (filters.splice(i, 1), renderFilters(), runQuery()) }));
      }),
    );
  }

  let qSeq = 0;
  async function runQuery(keepScroll = false) {
    if (!meta) return;
    const my = ++qSeq;
    viewInfo.textContent = 'Working…';
    try {
      const r = await call('query', { query: { sort, filters, search } });
      if (my !== qSeq) return;
      meta.viewCount = r.count;
      updateGridSource(keepScroll);
    } catch (e: any) {
      if (my === qSeq) viewInfo.textContent = e.message;
    }
  }

  function updateGridSource(keepScroll = false) {
    if (!meta) return;
    const m = meta;
    grid.setSource(
      {
        rowCount: m.viewCount,
        columns: m.headers.map((name, j) => ({ name, num: isNumType(m.types[j]), sub: TYPE_LABEL[m.types[j]], width: colWidths[j] })),
        fetchRows: (start, end) => call('rows', { start, end }).then((r) => r.rows),
      },
      keepScroll,
    );
    const filtered = filters.length || search.trim();
    viewInfo.textContent = filtered ? `${fmt(m.viewCount)} of ${fmt(m.rowCount)} rows match` : `${fmt(m.rowCount)} rows`;
    titleStats.textContent = `${fmt(m.rowCount)} rows × ${m.headers.length} columns · ${fileInfo}`;
  }

  let colWidths: number[] = [];
  async function setMeta(m: Meta) {
    const prevHeaders = meta?.headers.join('\u0001');
    meta = m;
    titleName.textContent = fileName;
    undoBtn.disabled = !m.canUndo;
    if (prevHeaders !== m.headers.join('\u0001')) {
      const sample = [...(await call('rows', { start: 0, end: 100 })).rows, ...(m.rowCount > 100 ? (await call('rows', { start: Math.max(100, m.viewCount - 60), end: m.viewCount })).rows : [])] as string[][];
      colWidths = measureWidths(
        m.headers.map((name, j) => ({ name, sub: TYPE_LABEL[m.types[j]] })),
        sample,
      );
      grid.setSort(null);
    }
    updateGridSource();
    profileDirty = true;
    chartDirty = true;
    renderCleanOps();
    renderExport();
  }

  async function doUndo() {
    try {
      const r = await call('undo');
      toast(r.message);
      sort = null;
      filters = [];
      search = '';
      searchInp.value = '';
      renderFilters();
      setMeta(r);
    } catch (e: any) {
      toast(e.message, 'error');
    }
  }

  // Profile tab -----------------------------------------------------------
  let profileDirty = true;
  const profUseView = checkbox('Only rows matching the current filter', { checked: false, onChange: () => ((profileDirty = true), renderProfile()) });
  const profBox = h('div', { class: 'cs-prof' });
  const profTab = h('div', { class: 'tk-col' }, h('div', { class: 'tk-row' }, profUseView), profBox);
  async function renderProfile() {
    if (!profileDirty || !meta) return;
    profileDirty = false;
    setChildren(profBox, h('div', { class: 'dt-empty' }, 'Analyzing columns…'));
    try {
      const r = await call('profile', { useView: profUseView.input.checked });
      setChildren(
        profBox,
        r.profile.map((p: any) => {
          const filled = p.count ? (p.count - p.missing) / p.count : 0;
          const kvs: [string, string][] = [
            ['Filled', `${fmt(p.count - p.missing)} (${fmt(filled * 100, 1)}%)`],
            ['Missing', fmt(p.missing)],
            ['Unique', p.unique < 0 ? '200,000+' : fmt(p.unique)],
          ];
          if (p.num) {
            kvs.push(['Min', fmt(p.num.min, 4)], ['Max', fmt(p.num.max, 4)], ['Mean', fmt(p.num.mean, 4)], ['Median', fmt(p.num.median, 4)], ['Std. dev.', fmt(p.num.std, 4)], ['Sum', fmt(p.num.sum, 4)], ['Outliers (IQR)', fmt(p.num.outliers)]);
          } else if (p.dateRange) kvs.push(['Earliest', p.dateRange[0]], ['Latest', p.dateRange[1]]);
          else kvs.push(['Length', `${fmt(p.minLen)}–${fmt(p.maxLen)} (avg ${fmt(p.avgLen, 1)})`]);
          return h(
            'div',
            { class: 'cs-pcard' },
            h('h4', null, h('span', { title: p.name }, p.name), badge(TYPE_LABEL[p.type as ColType], p.type === 'text' ? '' : 'ok')),
            meter(filled, filled < 0.8 ? 'warn' : ''),
            h('dl', { class: 'cs-kv' }, kvs.flatMap(([k, v]) => [h('dt', null, k), h('dd', { title: v }, v)])),
            p.num ? sparkHist(p.num.hist.map((b: any) => b.count)) : null,
            p.top.length && !p.num
              ? h('div', { class: 'cs-top-vals' }, h('div', { class: 'tk-hint' }, 'Most common'), p.top.slice(0, 6).map(([v, n]: [string, number]) => h('div', null, h('span', { title: v }, v || '(blank)'), h('span', null, fmt(n)))))
              : null,
          );
        }),
      );
    } catch (e: any) {
      setChildren(profBox, notice(e.message, 'error'));
    }
  }

  // Chart tab -------------------------------------------------------------
  let chartDirty = true;
  let chart: ChartT | null = null;
  const cType = select(
    [
      { value: 'bar', label: 'Bar' },
      { value: 'line', label: 'Line' },
      { value: 'pie', label: 'Pie' },
      { value: 'doughnut', label: 'Doughnut' },
      { value: 'histogram', label: 'Histogram' },
      { value: 'scatter', label: 'Scatter' },
    ],
    { value: 'bar', onChange: () => drawChart() },
  );
  const cX = select([], { onChange: () => drawChart() });
  const cY = select([], { onChange: () => drawChart() });
  const cAgg = select(['sum', 'avg', 'count', 'min', 'max'].map((v) => ({ value: v, label: v === 'avg' ? 'average' : v })), { value: 'sum', onChange: () => drawChart() });
  const cSort = select(
    [
      { value: 'value', label: 'Largest first' },
      { value: 'label', label: 'By label' },
      { value: 'none', label: 'Original order' },
    ],
    { value: 'value', onChange: () => drawChart() },
  );
  const cLimit = select(['10', '20', '50', '100', '500'].map((v) => ({ value: v, label: `Top ${v}` })), { value: '20', onChange: () => drawChart() });
  const cInfo = h('div', { class: 'tk-hint' });
  const canvasWrap = h('div', { class: 'cs-chart-wrap' });
  const fld = (label: string, c: HTMLElement) => h('div', { class: 'tk-field', style: 'flex:1 1 120px' }, h('span', { class: 'tk-label' }, label), c);
  const fY = fld('Value (Y)', cY);
  const fAgg = fld('Aggregate', cAgg);
  const fSort = fld('Order', cSort);
  const fLimit = fld('Groups', cLimit);
  const chartTab = h(
    'div',
    { class: 'tk-col' },
    h('div', { class: 'tk-options' }, fld('Chart type', cType), fld('Category / X', cX), fY, fAgg, fSort, fLimit),
    canvasWrap,
    h('div', { class: 'tk-row between' }, cInfo, button('Download PNG', { size: 'sm', icon: 'download', onClick: async () => chart && downloadBlob(await chartPng(chart), `${baseName(fileName)}-chart.png`) })),
  );
  async function fillChartSelects() {
    if (!meta) return;
    const card: number[] = (await call('cardinality')).card;
    const all = meta.headers.map((x, j) => ({ value: String(j), label: x }));
    const numeric = meta.headers.map((x, j) => ({ value: String(j), label: x })).filter((_, j) => isNumType(meta!.types[j]));
    const prevX = cX.value;
    const prevY = cY.value;
    setChildrenOptions(cX, all);
    setChildrenOptions(cY, [{ value: '-1', label: '(count rows)' }, ...numeric]);
    // Default X: a categorical column with few distinct values; default Y: a numeric column that is not an id.
    // prefer the leftmost text column with 3–30 groups, then any categorical column with the fewest groups
    let bestX = meta.types.findIndex((t, j) => t === 'text' && card[j] >= 3 && card[j] <= 30);
    if (bestX < 0)
      meta.types.forEach((t, j) => {
        if ((t === 'text' || t === 'boolean' || t === 'date') && card[j] >= 2 && (bestX < 0 || card[j] < card[bestX])) bestX = j;
      });
    if (bestX < 0) bestX = 0;
    const idLike = (n: string) => /(^|[_\s-])(id|no|number|code|zip|pin|phone|year)$/i.test(n) || /^id/i.test(n);
    const yCand = numeric.find((o) => !idLike(meta!.headers[Number(o.value)])) ?? numeric[0];
    cX.value = all.some((o) => o.value === prevX) ? prevX : String(bestX);
    cY.value = [{ value: '-1' }, ...numeric].some((o) => o.value === prevY) ? prevY : (yCand?.value ?? '-1');
  }
  async function drawChart() {
    if (!meta) return;
    const kind = cType.value;
    const x = Number(cX.value);
    const y = Number(cY.value);
    const grouped = kind === 'bar' || kind === 'line' || kind === 'pie' || kind === 'doughnut';
    fY.hidden = kind === 'histogram';
    fAgg.hidden = !grouped || y < 0;
    fSort.hidden = !grouped;
    fLimit.hidden = !grouped;
    if ((kind === 'histogram' || kind === 'scatter') && !isNumType(meta.types[x])) {
      cInfo.textContent = 'Choose a numeric column for X.';
      chart?.destroy();
      chart = null;
      return;
    }
    if (kind === 'scatter' && y < 0) {
      cInfo.textContent = 'Choose a numeric Y column for a scatter plot.';
      return;
    }
    cInfo.textContent = 'Computing…';
    try {
      const r = (await call('chart', { kind, x, y, agg: y < 0 ? 'count' : cAgg.value, limit: Number(cLimit.value), bins: 24, sortBy: cSort.value })).chart;
      chart?.destroy();
      const canvas = h('canvas');
      setChildren(canvasWrap, canvas);
      const xName = meta.headers[x];
      if (kind === 'scatter') {
        chart = await makeChart(canvas, {
          type: 'scatter',
          data: { datasets: r.points.map((s: any, i: number) => ({ label: s.name, data: s.data, backgroundColor: PALETTE[i % PALETTE.length] + 'aa', pointRadius: 2.5 })) },
          options: { maintainAspectRatio: false, animation: false, scales: { x: { title: { display: true, text: xName } }, y: { title: { display: true, text: meta.headers[y] } } } },
        });
        cInfo.textContent = r.sampled ? 'Showing an evenly spaced sample of about 5,000 points.' : `${fmt(r.points[0]?.data.length ?? 0)} points`;
      } else {
        const pie = kind === 'pie' || kind === 'doughnut';
        chart = await makeChart(canvas, {
          type: kind === 'histogram' ? 'bar' : (kind as any),
          data: {
            labels: r.labels,
            datasets: r.series.map((s: any, i: number) => ({
              label: s.name,
              data: s.data,
              backgroundColor: pie ? r.labels.map((_: any, k: number) => PALETTE[k % PALETTE.length]) : PALETTE[i % PALETTE.length] + (kind === 'line' ? '33' : 'cc'),
              borderColor: pie ? 'transparent' : PALETTE[i % PALETTE.length],
              borderWidth: kind === 'line' ? 2 : 0,
              fill: kind === 'line',
              tension: 0.25,
              pointRadius: r.labels.length > 60 ? 0 : 3,
              barPercentage: kind === 'histogram' ? 1 : 0.85,
              categoryPercentage: kind === 'histogram' ? 1 : 0.85,
            })),
          },
          options: {
            maintainAspectRatio: false,
            animation: false,
            plugins: { legend: { display: pie || r.series.length > 1 } },
            scales: pie ? {} : { x: { title: { display: true, text: kind === 'histogram' ? xName : xName } }, y: { beginAtZero: true, title: { display: true, text: kind === 'histogram' ? 'Rows' : r.series[0]?.name } } },
          },
        });
        cInfo.textContent = r.totalGroups && r.totalGroups > r.labels.length ? `Showing ${r.labels.length} of ${fmt(r.totalGroups)} groups.` : `${r.labels.length} ${kind === 'histogram' ? 'bins' : 'groups'}${filters.length || search ? ' · uses the current filter' : ''}`;
      }
    } catch (e: any) {
      cInfo.textContent = e.message;
    }
  }

  // Clean tab -------------------------------------------------------------
  const cleanBox = h('div', { class: 'cs-clean' });
  const cleanTab = h('div', { class: 'tk-col' }, notice('Changes apply to the whole dataset. Use Undo (top right) to revert the last change. Your original file is never modified.', 'info'), cleanBox);
  async function apply(op: any, btn?: HTMLButtonElement) {
    const run = async () => {
      try {
        const r = await call('clean', { op });
        toast(r.message);
        await setMeta(r);
      } catch (e: any) {
        toast(e.message, 'error', 4000);
      }
    };
    if (btn) await busy(btn, run, 'Applying…');
    else await run();
  }
  function colSelect(withAll = true) {
    return select([...(withAll ? [{ value: '-1', label: 'All columns' }] : []), ...meta!.headers.map((x, j) => ({ value: String(j), label: x }))], { value: withAll ? '-1' : '0' });
  }
  function opCard(title: string, desc: string, controls: HTMLElement[], onApply: (b: HTMLButtonElement) => void) {
    const b = button('Apply', { size: 'sm', variant: 'primary', onClick: () => onApply(b) });
    return h('div', { class: 'cs-op' }, h('h4', null, title), h('p', null, desc), ...controls, h('div', { class: 'tk-row end' }, b));
  }
  function renderCleanOps() {
    if (!meta) return;
    const c1 = colSelect();
    const c2 = colSelect();
    const c3 = colSelect();
    const caseMode = select([
      { value: 'upper', label: 'UPPERCASE' },
      { value: 'lower', label: 'lowercase' },
      { value: 'title', label: 'Title Case' },
    ]);
    const c4 = colSelect();
    const find = input({ placeholder: 'Find' });
    const repl = input({ placeholder: 'Replace with' });
    const rx = checkbox('Regex');
    const cs = checkbox('Match case');
    const c5 = colSelect();
    const fillMode = select([
      { value: 'value', label: 'A fixed value' },
      { value: 'previous', label: 'Value from the row above' },
      { value: 'mean', label: 'Column mean (numbers)' },
      { value: 'median', label: 'Column median (numbers)' },
      { value: 'mode', label: 'Most common value' },
    ]);
    const fillVal = input({ placeholder: 'Fill value, e.g. 0 or N/A' });
    fillMode.addEventListener('change', () => (fillVal.hidden = fillMode.value !== 'value'));
    const dupCols = chipPicker(meta.headers);
    const loose = checkbox('Ignore case and surrounding spaces');
    const dropCols = chipPicker(meta.headers);
    const c6 = colSelect(false);
    const newName = input({ placeholder: 'New column name' });
    const lab = (t: string, el: HTMLElement) => h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, t), el);
    setChildren(
      cleanBox,
      opCard('Trim spaces', 'Remove spaces at the start and end of cells.', [lab('Columns', c1)], (b) => apply({ op: 'trim', col: Number(c1.value) }, b)),
      opCard('Normalize whitespace', 'Collapse repeated spaces, tabs and line breaks into one space.', [lab('Columns', c2)], (b) => apply({ op: 'collapse', col: Number(c2.value) }, b)),
      opCard('Change case', 'Convert text to upper, lower or title case.', [lab('Columns', c3), lab('Case', caseMode)], (b) => apply({ op: 'case', col: Number(c3.value), mode: caseMode.value }, b)),
      opCard('Find & replace', 'Replace text in cells. Regex supports $1 groups.', [lab('Columns', c4), find, repl, h('div', { class: 'tk-row' }, rx, cs)], (b) => apply({ op: 'replace', col: Number(c4.value), find: find.value, replace: repl.value, regex: rx.input.checked, caseSensitive: cs.input.checked }, b)),
      opCard('Fill empty cells', 'Empty, NA, null and similar markers count as empty.', [lab('Columns', c5), lab('Fill with', fillMode), fillVal], (b) => apply({ op: 'fill', col: Number(c5.value), mode: fillMode.value, value: fillVal.value }, b)),
      opCard('Remove duplicate rows', 'Keeps the first occurrence. Pick key columns, or none to compare whole rows.', [dupCols, loose], (b) => apply({ op: 'dedupe', cols: dupCols.selected, loose: loose.input.checked }, b)),
      opCard('Remove empty rows', 'Delete rows where every cell is empty.', [], (b) => apply({ op: 'empty-rows' }, b)),
      opCard('Keep only filtered rows', 'Delete every row that does not match the current search and filters (Data tab).', [], (b) => apply({ op: 'keep-view' }, b)),
      opCard('Rename a column', '', [lab('Column', c6), newName], (b) => (newName.value.trim() ? apply({ op: 'rename', col: Number(c6.value), name: newName.value.trim() }, b) : toast('Enter a new name', 'error'))),
      opCard('Delete columns', 'Select the columns to remove.', [dropCols], (b) => (dropCols.selected.length ? apply({ op: 'drop-cols', cols: dropCols.selected }, b) : toast('Select at least one column', 'error'))),
    );
  }

  // Export tab --------------------------------------------------------------
  const exFmt = select(
    [
      { value: 'csv', label: 'CSV (.csv)' },
      { value: 'tsv', label: 'TSV (.tsv)' },
      { value: 'json', label: 'JSON array (.json)' },
      { value: 'ndjson', label: 'JSON lines (.ndjson)' },
      { value: 'xlsx', label: 'Excel (.xlsx)' },
    ],
    { value: 'csv' },
  );
  const exDelim = select(DELIMS.filter((d) => d.value !== 'auto' && d.value !== '\t'), { value: ',' });
  const exScope = select(
    [
      { value: 'view', label: 'Current view (search, filters and sort)' },
      { value: 'all', label: 'All rows' },
    ],
    { value: 'view' },
  );
  const exName = input({ placeholder: 'File name' });
  const exInfo = h('div', { class: 'tk-hint' });
  const fDelim = h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Delimiter'), exDelim);
  exFmt.addEventListener('change', () => (fDelim.hidden = exFmt.value !== 'csv'));
  const exBtn = button('Download', { variant: 'primary', icon: 'download', size: 'lg', onClick: () => busy(exBtn, () => doExport(), 'Preparing…') });
  const exportTab = h(
    'div',
    { class: 'tk-col', style: 'max-width:640px' },
    h('div', { class: 'tk-options stack' }, h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Format'), exFmt), fDelim, h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Rows'), exScope), h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'File name'), exName)),
    exInfo,
    row(exBtn),
  );
  function renderExport() {
    if (!meta) return;
    exName.value ||= baseName(fileName) + '-edited';
    exInfo.textContent = `${fmt(meta.viewCount)} rows in the current view, ${fmt(meta.rowCount)} in total.`;
  }
  async function doExport() {
    if (!meta) return;
    const useView = exScope.value === 'view';
    const f = exFmt.value;
    const name = (exName.value.trim() || baseName(fileName)).replace(/\.(csv|tsv|json|ndjson|xlsx)$/i, '');
    try {
      if (f === 'xlsx') {
        const count = useView ? meta.viewCount : meta.rowCount;
        if (count > 1_048_575) throw new Error('Excel sheets hold at most 1,048,576 rows. Filter the data or export CSV instead.');
        const r = await call('all-rows', { useView });
        const { tableToXlsx } = await import('./_csv');
        downloadBlob(await tableToXlsx({ headers: r.headers, rows: r.rows }, name), `${name}.xlsx`);
      } else {
        const r = await call('export', { format: f, useView, delimiter: f === 'csv' ? exDelim.value : undefined });
        downloadBlob(r.blob, `${name}.${f}`);
        toast(`Saved ${name}.${f} (${formatBytes(r.blob.size)})`);
      }
    } catch (e: any) {
      toast(e.message, 'error', 5000);
    }
  }

  // ---------------------------------------------------------------- tabs
  const panes: Record<string, HTMLElement> = { data: dataTab, profile: profTab, chart: chartTab, clean: cleanTab, export: exportTab };
  function showTab(id: string) {
    tabBar.value = id;
    for (const [k, el] of Object.entries(panes)) el.hidden = k !== id;
    if (id === 'profile') renderProfile();
    if (id === 'chart' && chartDirty) {
      chartDirty = false;
      fillChartSelects().then(() => drawChart());
    }
    if (id === 'export') renderExport();
    if (id === 'data') grid.refresh();
  }

  const workspace = panel(null, h('div', { class: 'tk-col' }, top, tabBar, dataTab, profTab, chartTab, cleanTab, exportTab));
  workspace.hidden = true;
  root.append(stack(landing, workspace));

  return () => worker.terminate();
};

function icon16(name: string) {
  return h('span', { style: 'display:inline-flex;color:var(--accent)' }, icon(name));
}
function setChildrenOptions(sel: HTMLSelectElement, opts: { value: string; label: string }[]) {
  sel.replaceChildren(...opts.map((o) => h('option', { value: o.value }, o.label)));
}

export default mount;
