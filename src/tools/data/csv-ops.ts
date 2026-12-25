// CSV operation tools: analyzer, cleaner, duplicates, missing values, split/merge
// columns, sort & filter, validator and formatter.
import type { ToolMount } from '../types';
import { textTool, tools } from '../../lib/factories';
import { h, stack, panel, button, select, input, checkbox, notice, setChildren, fmt, badge, debounce, table as kitTable, type Stat, type Child } from '../../lib/ui';
import { csvSource, csvResult, parseCsv, toCsv, columnTypes, isNumType, isMissing, toNumber, SAMPLE_CSV, fileBase, DELIMS, type Table } from './_csv';
import { numSummary, type ColType } from './_csvcore';
import { chipPicker, chipActions, meter, injectCss, csvCell } from './_kit';
import { joinerNeeded } from '../text/_text';
import { sparkHist } from './_chart';
import Papa from 'papaparse';

injectCss(
  'csv-ops',
  `
.co-prof{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px}
.co-card{border:1px solid var(--border);border-radius:var(--radius);padding:12px;background:var(--surface);display:flex;flex-direction:column;gap:8px;min-width:0}
.co-card h4{margin:0;font-size:.92rem;display:flex;justify-content:space-between;gap:8px;align-items:center}
.co-card h4 span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.co-kv{display:grid;grid-template-columns:auto 1fr;gap:2px 12px;font-size:.8rem;margin:0}
.co-kv dt{color:var(--text-3)}
.co-kv dd{margin:0;text-align:right;font-variant-numeric:tabular-nums;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.co-rules{display:flex;flex-direction:column;gap:8px}
.co-rule{display:grid;grid-template-columns:minmax(110px,1.2fr) minmax(110px,1fr) minmax(110px,1.3fr) auto;gap:8px;align-items:center}
@media (max-width:700px){.co-rule{grid-template-columns:1fr 1fr}}
.co-issue{display:grid;grid-template-columns:auto 1fr;gap:10px;padding:8px 12px;border-bottom:1px solid var(--border);font-size:.86rem;align-items:baseline}
.co-issue:last-child{border-bottom:0}
.co-issues{border:1px solid var(--border);border-radius:var(--radius);max-height:520px;overflow:auto}
.co-corr td{text-align:center !important;font-variant-numeric:tabular-nums}
`,
);

const fld = (label: string, el: Child, hint?: string) => h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, label), el, hint ? h('span', { class: 'tk-hint' }, hint) : null);
const colOpts = (t: Table, withAll = false) => [...(withAll ? [{ value: '-1', label: 'All columns' }] : []), ...t.headers.map((x, i) => ({ value: String(i), label: x }))];

interface OpCfg {
  sample?: string;
  suffix: string;
  /** Build controls for a table; call rerun() when something changes. Rebuilt when headers change. */
  controls?: (t: Table, rerun: () => void) => { el: HTMLElement; get: () => any };
  run: (t: Table, v: any) => { table?: Table | null; stats?: Stat[]; element?: Child; message?: string; kind?: 'success' | 'info' | 'warn' };
  resultTitle?: string;
  noGrid?: boolean;
}
function csvOp(cfg: OpCfg): ToolMount {
  return (root, ctx) => {
    let data: Table = { headers: [], rows: [] };
    let sig = '';
    let ctl: { el: HTMLElement; get: () => any } | null = null;
    const ctlBox = h('div');
    const extra = h('div', { class: 'tk-col' });
    const res = csvResult({ title: cfg.resultTitle ?? 'Result', name: () => fileBase(data, cfg.suffix) });
    if (cfg.noGrid) res.el.hidden = true;
    const ctlPanel = panel('Settings', ctlBox);
    ctlPanel.hidden = !cfg.controls;
    const rerun = debounce(() => go(), 120);
    function go() {
      if (!data.headers.length) {
        res.set(null);
        setChildren(extra);
        return;
      }
      try {
        const r = cfg.run(data, ctl?.get() ?? {});
        res.set(r.table ?? null, r.stats, r.message ? notice(r.message, r.kind ?? 'success') : null);
        setChildren(extra, r.element ?? null);
      } catch (e: any) {
        res.set(null, [], notice(e?.message ?? String(e), 'error'));
        setChildren(extra);
      }
    }
    const src = csvSource({
      ctx,
      sample: cfg.sample ?? SAMPLE_CSV,
      onData: (t) => {
        data = t;
        const s = t.headers.join('\u0001');
        if (s !== sig && cfg.controls) {
          sig = s;
          ctl = t.headers.length ? cfg.controls(t, rerun) : null;
          setChildren(ctlBox, ctl?.el ?? h('div', { class: 'tk-hint' }, 'Load data to see the settings.'));
        }
        go();
      },
    });
    setChildren(ctlBox, h('div', { class: 'tk-hint' }, 'Load data to see the settings.'));
    root.append(stack(src.el, ctlPanel, extra, res.el));
    src.setText(cfg.sample ?? SAMPLE_CSV);
  };
}

// ---------------------------------------------------------------- analyzer
function profile(t: Table) {
  const types = columnTypes(t);
  return t.headers.map((name, j) => {
    let missing = 0;
    const counts = new Map<string, number>();
    const nums: number[] = [];
    let minLen = Infinity,
      maxLen = 0;
    for (const r of t.rows) {
      const v = r[j] ?? '';
      if (isMissing(v)) {
        missing++;
        continue;
      }
      const s = v.trim();
      counts.set(s, (counts.get(s) ?? 0) + 1);
      minLen = Math.min(minLen, s.length);
      maxLen = Math.max(maxLen, s.length);
      if (isNumType(types[j])) {
        const x = toNumber(s);
        if (!Number.isNaN(x)) nums.push(x);
      }
    }
    const num = nums.length ? numSummary(nums, 20) : null;
    const outlierVals = num ? nums.filter((x) => x < num.lowFence || x > num.highFence) : [];
    return { name, type: types[j], count: t.rows.length, missing, unique: counts.size, top: [...counts].sort((a, b) => b[1] - a[1]).slice(0, 5), num, minLen: minLen === Infinity ? 0 : minLen, maxLen, outlierVals: [...new Set(outlierVals)].slice(0, 8) };
  });
}
function pearson(a: number[], b: number[]) {
  const n = a.length;
  if (n < 3) return NaN;
  let ma = 0,
    mb = 0;
  for (let i = 0; i < n; i++) {
    ma += a[i];
    mb += b[i];
  }
  ma /= n;
  mb /= n;
  let sab = 0,
    saa = 0,
    sbb = 0;
  for (let i = 0; i < n; i++) {
    const x = a[i] - ma;
    const y = b[i] - mb;
    sab += x * y;
    saa += x * x;
    sbb += y * y;
  }
  return sab / Math.sqrt(saa * sbb);
}
const TYPE_LABEL: Record<ColType, string> = { integer: 'integer', number: 'decimal', boolean: 'yes/no', date: 'date', text: 'text', empty: 'empty' };

const analyzer = csvOp({
  suffix: '-profile',
  noGrid: true,
  run: (t) => {
    const prof = profile(t);
    const cards = prof.map((p) => {
      const filled = p.count ? (p.count - p.missing) / p.count : 0;
      const kvs: [string, string][] = [
        ['Filled', `${fmt(p.count - p.missing)} (${fmt(filled * 100, 1)}%)`],
        ['Unique', fmt(p.unique)],
      ];
      if (p.num)
        kvs.push(
          ['Min', fmt(p.num.min, 4)],
          ['Max', fmt(p.num.max, 4)],
          ['Mean', fmt(p.num.mean, 4)],
          ['Median', fmt(p.num.median, 4)],
          ['Std. dev.', fmt(p.num.std, 4)],
          ['Q1 / Q3', `${fmt(p.num.q1, 3)} / ${fmt(p.num.q3, 3)}`],
          ['Outliers', `${fmt(p.num.outliers)}${p.outlierVals.length ? ` (${p.outlierVals.map((x) => fmt(x, 3)).join(', ')})` : ''}`],
        );
      else kvs.push(['Length', `${p.minLen}–${p.maxLen} chars`]);
      return h(
        'div',
        { class: 'co-card' },
        h('h4', null, h('span', { title: p.name }, p.name), badge(TYPE_LABEL[p.type], p.type === 'text' ? '' : 'ok')),
        meter(filled, filled < 0.8 ? 'warn' : ''),
        h('dl', { class: 'co-kv' }, kvs.flatMap(([k, v]) => [h('dt', null, k), h('dd', { title: v }, v)])),
        p.num ? sparkHist(p.num.hist.map((b) => b.count)) : h('div', { class: 'tk-hint' }, 'Top: ' + p.top.map(([v, n]) => `${v || '(blank)'} ×${n}`).join(', ')),
      );
    });
    const numCols = prof.map((p, j) => (p.num ? j : -1)).filter((j) => j >= 0);
    let corr: HTMLElement | null = null;
    if (numCols.length >= 2 && numCols.length <= 15) {
      const vals = numCols.map((j) => t.rows.map((r) => toNumber(r[j] ?? '')));
      const rows = numCols.map((_, a) => [
        t.headers[numCols[a]],
        ...numCols.map((_, b) => {
          const xs: number[] = [];
          const ys: number[] = [];
          for (let i = 0; i < t.rows.length; i++) if (!Number.isNaN(vals[a][i]) && !Number.isNaN(vals[b][i])) (xs.push(vals[a][i]), ys.push(vals[b][i]));
          const r = pearson(xs, ys);
          const cell = h('span', { style: { color: Math.abs(r) > 0.7 ? 'var(--accent)' : Math.abs(r) > 0.4 ? 'var(--text)' : 'var(--text-3)', fontWeight: Math.abs(r) > 0.7 ? '700' : '500' } }, Number.isFinite(r) ? r.toFixed(2) : '—');
          return cell;
        }),
      ]);
      corr = panel('Correlation (Pearson r) between numeric columns', h('div', { class: 'co-corr' }, kitTable(['', ...numCols.map((j) => t.headers[j])], rows)), h('div', { class: 'tk-hint', style: 'margin-top:8px' }, 'Values near 1 or −1 mean a strong linear relationship; near 0 means none.'));
    }
    const totalMissing = prof.reduce((s, p) => s + p.missing, 0);
    const dupRows = t.rows.length - new Set(t.rows.map((r) => r.join('\u0001'))).size;
    return {
      element: h(
        'div',
        { class: 'tk-col' },
        panel(
          'Overview',
          kitTable(
            ['Rows', 'Columns', 'Numeric columns', 'Empty cells', 'Duplicate rows'],
            [[fmt(t.rows.length), t.headers.length, numCols.length, `${fmt(totalMissing)} (${fmt((totalMissing / Math.max(1, t.rows.length * t.headers.length)) * 100, 1)}%)`, fmt(dupRows)]],
          ),
        ),
        h('div', { class: 'co-prof' }, cards),
        corr,
      ),
    };
  },
});

// ---------------------------------------------------------------- cleaner
function titleCase(s: string) {
  return s.toLowerCase().replace(/(^|[\s\-_/(])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
}
function headerCase(s: string, mode: string) {
  const words = s.trim().replace(/([a-z])([A-Z])/g, '$1 $2').split(/[^\p{L}\p{N}\p{M}\u200c\u200d]+/u).filter(Boolean);
  if (mode === 'snake') return words.join('_').toLowerCase();
  if (mode === 'camel') return words.map((w, i) => (i ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w.toLowerCase())).join('');
  if (mode === 'title') return words.map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(' ');
  if (mode === 'lower') return s.trim().toLowerCase();
  return s.trim();
}
const cleaner = csvOp({
  suffix: '-clean',
  controls: (t, rerun) => {
    const chk = (label: string, on = false) => checkbox(label, { checked: on, onChange: rerun });
    const trim = chk('Trim spaces in cells', true);
    const collapse = chk('Collapse repeated spaces', true);
    const emptyRows = chk('Remove empty rows', true);
    const emptyCols = chk('Remove empty columns', true);
    const dedupe = chk('Remove duplicate rows', true);
    const na = chk('Blank out NA / null / N/A markers');
    const nonPrint = chk('Remove invisible & control characters', true);
    const quotes = chk('Straighten curly quotes');
    const caseSel = select(
      [
        { value: 'none', label: 'Keep text case' },
        { value: 'lower', label: 'lowercase' },
        { value: 'upper', label: 'UPPERCASE' },
        { value: 'title', label: 'Title Case' },
      ],
      { value: 'none', onChange: rerun },
    );
    const hdrSel = select(
      [
        { value: 'keep', label: 'Keep header names' },
        { value: 'trim', label: 'Trim only' },
        { value: 'snake', label: 'snake_case' },
        { value: 'camel', label: 'camelCase' },
        { value: 'title', label: 'Title Case' },
        { value: 'lower', label: 'lowercase' },
      ],
      { value: 'trim', onChange: rerun },
    );
    const drop = chipPicker(t.headers, { onChange: rerun });
    const el = h(
      'div',
      { class: 'tk-col' },
      h('div', { class: 'tk-options' }, ...[trim, collapse, emptyRows, emptyCols, dedupe, nonPrint, na, quotes].map((c) => h('div', { class: 'tk-field is-check' }, c))),
      h('div', { class: 'tk-options' }, fld('Text case', caseSel), fld('Header names', hdrSel)),
      fld('Drop columns', h('div', { class: 'tk-col', style: 'gap:6px' }, drop, h('div', { class: 'tk-row' }, ...chipActions(drop, t.headers.length, rerun)))),
    );
    return {
      el,
      get: () => ({ trim: trim.input.checked, collapse: collapse.input.checked, emptyRows: emptyRows.input.checked, emptyCols: emptyCols.input.checked, dedupe: dedupe.input.checked, na: na.input.checked, nonPrint: nonPrint.input.checked, quotes: quotes.input.checked, textCase: caseSel.value, hdr: hdrSel.value, drop: drop.selected }),
    };
  },
  run: (t, v) => {
    let changed = 0;
    let headers = t.headers.slice();
    let keep = headers.map((_, j) => !v.drop.includes(j));
    let rows = t.rows.map((r) =>
      r.map((c) => {
        let s = c;
        if (v.nonPrint) s = s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200b\u2060\ufeff]/g, '').replace(/[\u200c\u200d]/g, (c, i, all) => (joinerNeeded(all, i) ? c : ''));
        if (v.quotes) s = s.replace(/[‘’‚′]/g, "'").replace(/[“”„″]/g, '"');
        if (v.collapse) s = s.replace(/[ \t\u00a0]{2,}/g, ' ');
        if (v.trim) s = s.trim();
        if (v.na && isMissing(s)) s = '';
        if (v.textCase !== 'none' && !/^[\d.,\s+-]+$/.test(s)) s = v.textCase === 'lower' ? s.toLowerCase() : v.textCase === 'upper' ? s.toUpperCase() : titleCase(s);
        if (s !== c) changed++;
        return s;
      }),
    );
    let removedRows = 0;
    if (v.emptyRows) {
      const n = rows.length;
      rows = rows.filter((r) => r.some((c) => c.trim() !== ''));
      removedRows += n - rows.length;
    }
    let removedCols = v.drop.length;
    if (v.emptyCols) {
      keep = keep.map((k, j) => {
        if (k && rows.every((r) => (r[j] ?? '').trim() === '')) {
          removedCols++;
          return false;
        }
        return k;
      });
    }
    headers = headers.filter((_, j) => keep[j]);
    rows = rows.map((r) => r.filter((_, j) => keep[j]));
    let dups = 0;
    if (v.dedupe) {
      const seen = new Set<string>();
      rows = rows.filter((r) => {
        const k = r.join('\u0001');
        if (seen.has(k)) {
          dups++;
          return false;
        }
        seen.add(k);
        return true;
      });
    }
    if (v.hdr !== 'keep') headers = headers.map((x) => headerCase(x, v.hdr) || x);
    return {
      table: { headers, rows, name: t.name },
      stats: [
        { label: 'Rows', value: fmt(rows.length) },
        { label: 'Cells changed', value: fmt(changed) },
        { label: 'Empty rows removed', value: fmt(removedRows) },
        { label: 'Duplicates removed', value: fmt(dups) },
        { label: 'Columns removed', value: fmt(removedCols) },
      ],
    };
  },
});

// ---------------------------------------------------------------- duplicates
const duplicates = csvOp({
  suffix: '-dedup',
  controls: (t, rerun) => {
    const keys = chipPicker(t.headers, { onChange: rerun });
    const loose = checkbox('Ignore case and extra spaces', { checked: true, onChange: rerun });
    const mode = select(
      [
        { value: 'remove-first', label: 'Remove duplicates, keep first' },
        { value: 'remove-last', label: 'Remove duplicates, keep last' },
        { value: 'show', label: 'Show only duplicated rows (grouped)' },
        { value: 'unique', label: 'Keep only rows that are never repeated' },
      ],
      { value: 'remove-first', onChange: rerun },
    );
    return {
      el: h('div', { class: 'tk-col' }, fld('Compare these columns (none selected = whole row)', h('div', { class: 'tk-col', style: 'gap:6px' }, keys, h('div', { class: 'tk-row' }, ...chipActions(keys, t.headers.length, rerun)))), h('div', { class: 'tk-options' }, fld('Result', mode), h('div', { class: 'tk-field is-check' }, loose))),
      get: () => ({ keys: keys.selected, loose: loose.input.checked, mode: mode.value }),
    };
  },
  run: (t, v) => {
    const cols: number[] = v.keys.length ? v.keys : t.headers.map((_: string, j: number) => j);
    const key = (r: string[]) => cols.map((j) => (v.loose ? (r[j] ?? '').trim().replace(/\s+/g, ' ').toLowerCase() : (r[j] ?? ''))).join('\u0001');
    const groups = new Map<string, number[]>();
    t.rows.forEach((r, i) => {
      const k = key(r);
      const g = groups.get(k);
      if (g) g.push(i);
      else groups.set(k, [i]);
    });
    const dupGroups = [...groups.values()].filter((g) => g.length > 1);
    const extra = dupGroups.reduce((s, g) => s + g.length - 1, 0);
    let rows: string[][];
    let headers = t.headers;
    if (v.mode === 'show') {
      headers = ['Group', 'Times', 'Row #', ...t.headers];
      rows = dupGroups.flatMap((g, gi) => g.map((i) => [String(gi + 1), String(g.length), String(i + 1), ...t.rows[i]]));
    } else if (v.mode === 'unique') rows = t.rows.filter((_, i) => groups.get(key(t.rows[i]))!.length === 1);
    else {
      const keepIdx = new Set([...groups.values()].map((g) => (v.mode === 'remove-last' ? g[g.length - 1] : g[0])));
      rows = t.rows.filter((_, i) => keepIdx.has(i));
    }
    return {
      table: { headers, rows },
      stats: [
        { label: 'Duplicate groups', value: fmt(dupGroups.length) },
        { label: 'Extra copies', value: fmt(extra) },
        { label: 'Rows in result', value: fmt(rows.length) },
      ],
      message: dupGroups.length ? undefined : 'No duplicates found.',
    };
  },
});

// ---------------------------------------------------------------- missing values
const missing = csvOp({
  suffix: '-filled',
  controls: (t, rerun) => {
    const markers = checkbox('Treat NA, N/A, null, None, -, ? as missing', { checked: true, onChange: rerun });
    const action = select(
      [
        { value: 'none', label: 'Just analyze' },
        { value: 'drop-any', label: 'Drop rows with any missing value' },
        { value: 'drop-sel', label: 'Drop rows missing a selected column' },
        { value: 'fill', label: 'Fill missing values' },
        { value: 'drop-cols', label: 'Drop columns above a missing % threshold' },
      ],
      { value: 'none', onChange: () => (sync(), rerun()) },
    );
    const sel = chipPicker(t.headers, { onChange: rerun });
    const fill = select(
      [
        { value: 'value', label: 'A fixed value' },
        { value: 'mean', label: 'Column mean (numbers)' },
        { value: 'median', label: 'Column median (numbers)' },
        { value: 'mode', label: 'Most common value' },
        { value: 'previous', label: 'Value from the row above' },
        { value: 'next', label: 'Value from the row below' },
      ],
      { value: 'value', onChange: () => (sync(), rerun()) },
    );
    const fillVal = input({ value: '0', onInput: rerun });
    const thr = input({ type: 'number', value: '50', attrs: { min: 0, max: 100 }, onInput: rerun });
    const fSel = fld('Columns (for fill: none selected = all)', sel);
    const fFill = fld('Fill with', fill);
    const fVal = fld('Value', fillVal);
    const fThr = fld('Threshold %', thr);
    const sync = () => {
      fSel.hidden = !(action.value === 'drop-sel' || action.value === 'fill');
      fFill.hidden = action.value !== 'fill';
      fVal.hidden = action.value !== 'fill' || fill.value !== 'value';
      fThr.hidden = action.value !== 'drop-cols';
    };
    sync();
    return {
      el: h('div', { class: 'tk-col' }, h('div', { class: 'tk-options' }, fld('Action', action), fFill, fVal, fThr, h('div', { class: 'tk-field is-check' }, markers)), fSel),
      get: () => ({ markers: markers.input.checked, action: action.value, sel: sel.selected, fill: fill.value, fillVal: fillVal.value, thr: Number(thr.value) }),
    };
  },
  run: (t, v) => {
    const miss = (s: string | undefined) => (v.markers ? isMissing(s) : (s ?? '').trim() === '');
    const counts = t.headers.map((_, j) => t.rows.reduce((n, r) => n + (miss(r[j]) ? 1 : 0), 0));
    const rowsWithMissing = t.rows.filter((r) => r.some((c) => miss(c))).length;
    const n = Math.max(1, t.rows.length);
    const summary = panel(
      'Missing values by column',
      kitTable(
        ['Column', 'Missing', '%', ''],
        t.headers.map((x, j) => [x, fmt(counts[j]), `${fmt((counts[j] / n) * 100, 1)}%`, h('div', { style: 'width:160px' }, meter(counts[j] / n, counts[j] / n > 0.3 ? 'bad' : counts[j] / n > 0.05 ? 'warn' : ''))]),
      ),
    );
    let headers = t.headers.slice();
    let rows = t.rows.map((r) => r.slice());
    if (v.action === 'drop-any') rows = rows.filter((r) => !r.some((c) => miss(c)));
    else if (v.action === 'drop-sel') rows = rows.filter((r) => !v.sel.some((j: number) => miss(r[j])));
    else if (v.action === 'drop-cols') {
      const keep = counts.map((c) => (c / n) * 100 <= v.thr);
      headers = headers.filter((_, j) => keep[j]);
      rows = rows.map((r) => r.filter((_, j) => keep[j]));
    } else if (v.action === 'fill') {
      const cols: number[] = v.sel.length ? v.sel : headers.map((_, j) => j);
      for (const j of cols) {
        let fillV = v.fillVal;
        if (v.fill === 'mean' || v.fill === 'median') {
          const nums = rows.map((r) => toNumber(r[j] ?? '')).filter((x) => !Number.isNaN(x));
          const s = numSummary(nums, 1);
          const x = v.fill === 'mean' ? s.mean : s.median;
          fillV = Number.isFinite(x) ? String(Math.round(x * 1e6) / 1e6) : '';
        } else if (v.fill === 'mode') {
          const m = new Map<string, number>();
          for (const r of rows) if (!miss(r[j])) m.set(r[j], (m.get(r[j]) ?? 0) + 1);
          fillV = [...m].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
        }
        if (v.fill === 'previous') for (let i = 1; i < rows.length; i++) (miss(rows[i][j]) ? (rows[i][j] = rows[i - 1][j]) : 0);
        else if (v.fill === 'next') for (let i = rows.length - 2; i >= 0; i--) (miss(rows[i][j]) ? (rows[i][j] = rows[i + 1][j]) : 0);
        else for (const r of rows) if (miss(r[j])) r[j] = fillV;
      }
    }
    return {
      table: v.action === 'none' ? null : { headers, rows },
      element: summary,
      stats: [
        { label: 'Missing cells', value: fmt(counts.reduce((a, b) => a + b, 0)) },
        { label: 'Rows with gaps', value: fmt(rowsWithMissing) },
        { label: 'Complete rows', value: fmt(t.rows.length - rowsWithMissing) },
        ...(v.action === 'none' ? [] : [{ label: 'Rows in result', value: fmt(rows.length) }]),
      ],
      message: v.action === 'none' ? 'Choose an action above to drop or fill missing values.' : undefined,
      kind: 'info',
    };
  },
});

// ---------------------------------------------------------------- split column
const splitColumn = csvOp({
  suffix: '-split',
  sample: `full_name,location,phone\nAsha Rao,"Pune, Maharashtra, India",+91 98200 12345\nLiam James Smith,"Leeds, England, United Kingdom",+44 113 496 0000\nMeera Nair,"Kochi, Kerala, India",+91 94470 55555`,
  controls: (t, rerun) => {
    const col = select(colOpts(t), { value: '0', onChange: () => ((names.value = ''), rerun()) });
    const sep = select(
      [
        { value: ' ', label: 'Space' },
        { value: ',', label: 'Comma ,' },
        { value: ';', label: 'Semicolon ;' },
        { value: '-', label: 'Hyphen -' },
        { value: '/', label: 'Slash /' },
        { value: '|', label: 'Pipe |' },
        { value: 'custom', label: 'Custom text' },
        { value: 'regex', label: 'Regular expression' },
        { value: 'fixed', label: 'Fixed width (positions)' },
      ],
      { value: ' ', onChange: () => (sync(), rerun()) },
    );
    const custom = input({ placeholder: 'e.g. " - " or \\s+ or 3,6', onInput: rerun });
    const max = input({ type: 'number', value: '', placeholder: 'No limit', attrs: { min: 1 }, onInput: rerun });
    const names = input({ placeholder: 'e.g. first, last (optional)', onInput: rerun });
    const keep = checkbox('Keep the original column', { checked: false, onChange: rerun });
    const trim = checkbox('Trim parts', { checked: true, onChange: rerun });
    const fCustom = fld('Delimiter', custom, 'Fixed width: cut positions like 3,6');
    const sync = () => (fCustom.hidden = !['custom', 'regex', 'fixed'].includes(sep.value));
    sync();
    return {
      el: h('div', { class: 'tk-options' }, fld('Column to split', col), fld('Split on', sep), fCustom, fld('Max parts', max), fld('New column names', names), h('div', { class: 'tk-field is-check' }, keep), h('div', { class: 'tk-field is-check' }, trim)),
      get: () => ({ col: Number(col.value), sep: sep.value, custom: custom.value, max: Number(max.value) || 0, names: names.value, keep: keep.input.checked, trim: trim.input.checked }),
    };
  },
  run: (t, v) => {
    const j = v.col;
    let splitter: (s: string) => string[];
    if (v.sep === 'regex') {
      let re: RegExp;
      try {
        re = new RegExp(v.custom || '\\s+');
      } catch (e: any) {
        throw new Error('Invalid regular expression: ' + e.message);
      }
      splitter = (s) => s.split(re);
    } else if (v.sep === 'fixed') {
      const pos = (v.custom || '').split(/[,\s]+/).map(Number).filter((x: number) => x > 0).sort((a: number, b: number) => a - b);
      if (!pos.length) throw new Error('Enter cut positions, e.g. 3,6');
      splitter = (s) => [0, ...pos].map((p, i, a) => s.slice(p, a[i + 1]));
    } else {
      const d = v.sep === 'custom' ? v.custom : v.sep;
      if (!d) throw new Error('Enter a delimiter.');
      splitter = d === ' ' ? (s) => s.trim().split(/\s+/) : (s) => s.split(d);
    }
    const parts = t.rows.map((r) => {
      let p = splitter(r[j] ?? '');
      if (v.trim) p = p.map((x) => x.trim());
      if (v.max && p.length > v.max) p = [...p.slice(0, v.max - 1), p.slice(v.max - 1).join(v.sep === 'custom' || v.sep === 'regex' || v.sep === 'fixed' ? ' ' : v.sep === ' ' ? ' ' : v.sep)];
      return p;
    });
    const width = Math.max(1, ...parts.map((p) => p.length));
    const given = v.names.split(',').map((s: string) => s.trim()).filter(Boolean);
    const newNames = Array.from({ length: width }, (_, k) => given[k] || `${t.headers[j]}_${k + 1}`);
    const headers = [...t.headers.slice(0, j), ...(v.keep ? [t.headers[j]] : []), ...newNames, ...t.headers.slice(j + 1)];
    const rows = t.rows.map((r, i) => [...r.slice(0, j), ...(v.keep ? [r[j]] : []), ...Array.from({ length: width }, (_, k) => parts[i][k] ?? ''), ...r.slice(j + 1)]);
    return { table: { headers, rows }, stats: [{ label: 'New columns', value: width }, { label: 'Rows', value: fmt(rows.length) }] };
  },
});

// ---------------------------------------------------------------- merge columns
const mergeColumns = csvOp({
  suffix: '-merged',
  sample: `first_name,last_name,street,city,pin\nAsha,Rao,12 MG Road,Pune,411001\nLiam,Smith,4 Park Lane,Leeds,\nMeera,Nair,,Kochi,682001`,
  controls: (t, rerun) => {
    const order: number[] = [];
    const picks = chipPicker(t.headers, {
      selected: [0, 1].filter((x) => x < t.headers.length),
      onChange: (sel) => {
        for (const x of sel) if (!order.includes(x)) order.push(x);
        for (let i = order.length - 1; i >= 0; i--) if (!sel.includes(order[i])) order.splice(i, 1);
        orderHint.textContent = order.length ? 'Order: ' + order.map((x) => t.headers[x]).join(' + ') : 'Pick columns in the order to join them';
        rerun();
      },
    });
    order.push(...picks.selected);
    const orderHint = h('div', { class: 'tk-hint' }, 'Order: ' + order.map((x) => t.headers[x]).join(' + '));
    const sep = input({ value: ' ', onInput: rerun });
    const name = input({ value: 'merged', onInput: rerun });
    const keep = checkbox('Keep original columns', { checked: false, onChange: rerun });
    const skip = checkbox('Skip empty values', { checked: true, onChange: rerun });
    return {
      el: h('div', { class: 'tk-col' }, fld('Columns to merge (click in order)', h('div', { class: 'tk-col', style: 'gap:6px' }, picks, orderHint)), h('div', { class: 'tk-options' }, fld('Separator', sep, 'Use \\n for a line break'), fld('New column name', name), h('div', { class: 'tk-field is-check' }, keep), h('div', { class: 'tk-field is-check' }, skip))),
      get: () => ({ cols: order.slice(), sep: sep.value.replace(/\\n/g, '\n').replace(/\\t/g, '\t'), name: name.value || 'merged', keep: keep.input.checked, skip: skip.input.checked }),
    };
  },
  run: (t, v) => {
    if (v.cols.length < 1) throw new Error('Select at least one column to merge.');
    const first = Math.min(...v.cols);
    const drop = new Set<number>(v.keep ? [] : v.cols);
    const merged = t.rows.map((r) => v.cols.map((j: number) => r[j] ?? '').filter((x: string) => !v.skip || x.trim() !== '').join(v.sep));
    const headers: string[] = [];
    const idxs: (number | 'm')[] = [];
    t.headers.forEach((x, j) => {
      if (j === first) {
        if (v.keep) (headers.push(x), idxs.push(j));
        headers.push(v.name);
        idxs.push('m');
      } else if (!drop.has(j)) {
        headers.push(x);
        idxs.push(j);
      }
    });
    const rows = t.rows.map((r, i) => idxs.map((k) => (k === 'm' ? merged[i] : (r[k] ?? ''))));
    return { table: { headers, rows }, stats: [{ label: 'Rows', value: fmt(rows.length) }, { label: 'Columns', value: headers.length }] };
  },
});

// ---------------------------------------------------------------- sort & filter
const FOPS = [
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
function test(op: string, raw: string, val: string, re: RegExp | null): boolean {
  const v = raw.toLowerCase();
  const q = val.toLowerCase();
  switch (op) {
    case 'contains':
      return v.includes(q);
    case 'not-contains':
      return !v.includes(q);
    case 'equals':
      return v.trim() === q.trim();
    case 'not-equals':
      return v.trim() !== q.trim();
    case 'starts':
      return v.startsWith(q);
    case 'ends':
      return v.endsWith(q);
    case 'empty':
      return isMissing(raw);
    case 'not-empty':
      return !isMissing(raw);
    case 'regex':
      return !!re?.test(raw);
    default: {
      const a = toNumber(raw);
      const b = toNumber(val);
      let c: number;
      if (Number.isNaN(a) || Number.isNaN(b)) {
        if (!raw.trim()) return false;
        c = raw.localeCompare(val, undefined, { numeric: true });
      } else c = a - b;
      return op === 'gt' ? c > 0 : op === 'gte' ? c >= 0 : op === 'lt' ? c < 0 : c <= 0;
    }
  }
}
const sortFilter = csvOp({
  suffix: '-sorted',
  controls: (t, rerun) => {
    const sorts: { col: number; dir: string }[] = [{ col: -1, dir: 'asc' }];
    const rules: { col: number; op: string; value: string }[] = [];
    const sortBox = h('div', { class: 'co-rules' });
    const ruleBox = h('div', { class: 'co-rules' });
    const logic = select([{ value: 'and', label: 'Match ALL rules' }, { value: 'or', label: 'Match ANY rule' }], { value: 'and', onChange: rerun });
    const search = input({ placeholder: 'Quick search in all columns', onInput: rerun });
    const renderSorts = () =>
      setChildren(
        sortBox,
        sorts.map((s, i) =>
          h(
            'div',
            { class: 'co-rule' },
            select([{ value: '-1', label: i ? '(none)' : '(original order)' }, ...colOpts(t)], { value: String(s.col), onChange: (x) => ((s.col = Number(x)), rerun()) }),
            select([{ value: 'asc', label: 'Ascending (A→Z, 0→9)' }, { value: 'desc', label: 'Descending (Z→A, 9→0)' }], { value: s.dir, onChange: (x) => ((s.dir = x), rerun()) }),
            h('div'),
            i ? button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Remove', onClick: () => (sorts.splice(i, 1), renderSorts(), rerun()) }) : h('div'),
          ),
        ),
      );
    const renderRules = () =>
      setChildren(
        ruleBox,
        rules.map((r, i) => {
          const val = input({ value: r.value, placeholder: 'Value' });
          val.addEventListener('input', () => ((r.value = val.value), rerun()));
          val.hidden = r.op === 'empty' || r.op === 'not-empty';
          return h(
            'div',
            { class: 'co-rule' },
            select(colOpts(t), { value: String(r.col), onChange: (x) => ((r.col = Number(x)), rerun()) }),
            select(FOPS, { value: r.op, onChange: (x) => ((r.op = x), (val.hidden = x === 'empty' || x === 'not-empty'), rerun()) }),
            val,
            button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Remove', onClick: () => (rules.splice(i, 1), renderRules(), rerun()) }),
          );
        }),
      );
    renderSorts();
    renderRules();
    return {
      el: h(
        'div',
        { class: 'tk-col' },
        fld('Search', search),
        h('div', { class: 'tk-label' }, 'Filter rules'),
        ruleBox,
        h('div', { class: 'tk-row' }, button('Add filter', { size: 'sm', icon: 'plus', onClick: () => (rules.push({ col: 0, op: 'contains', value: '' }), renderRules()) }), logic),
        h('div', { class: 'tk-label' }, 'Sort by'),
        sortBox,
        h('div', { class: 'tk-row' }, button('Add sort level', { size: 'sm', icon: 'plus', onClick: () => (sorts.push({ col: -1, dir: 'asc' }), renderSorts()) })),
      ),
      get: () => ({ sorts: sorts.filter((s) => s.col >= 0), rules: rules.filter((r) => r.op === 'empty' || r.op === 'not-empty' || r.value !== ''), logic: logic.value, search: search.value.trim().toLowerCase() }),
    };
  },
  run: (t, v) => {
    const res = v.rules.map((r: any) => {
      if (r.op !== 'regex') return null;
      try {
        return new RegExp(r.value, 'i');
      } catch (e: any) {
        throw new Error('Invalid regular expression: ' + e.message);
      }
    });
    let rows = t.rows.filter((row) => {
      if (v.search && !row.some((c) => c.toLowerCase().includes(v.search))) return false;
      if (!v.rules.length) return true;
      const hits = v.rules.map((r: any, k: number) => test(r.op, row[r.col] ?? '', r.value, res[k]));
      return v.logic === 'or' ? hits.some(Boolean) : hits.every(Boolean);
    });
    if (v.sorts.length) {
      const types = columnTypes(t);
      const coll = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
      rows = rows
        .map((r, i) => ({ r, i }))
        .sort((a, b) => {
          for (const s of v.sorts) {
            const x = a.r[s.col] ?? '';
            const y = b.r[s.col] ?? '';
            const ex = isMissing(x);
            const ey = isMissing(y);
            if (ex || ey) {
              if (ex && ey) continue;
              return ex ? 1 : -1;
            }
            const c = isNumType(types[s.col]) ? toNumber(x) - toNumber(y) : coll.compare(x, y);
            if (c) return s.dir === 'desc' ? -c : c;
          }
          return a.i - b.i;
        })
        .map((o) => o.r);
    }
    return { table: { headers: t.headers, rows }, stats: [{ label: 'Rows shown', value: `${fmt(rows.length)} of ${fmt(t.rows.length)}` }] };
  },
});

// ---------------------------------------------------------------- validator
const SAMPLE_BAD = `id,name,email,age,age\n1,Asha,asha@example.com,34,x\n2,Liam,liam@example.com,29\n3,Meera,meera@example.com,thirty,1\n4,Noah,noah@example.com,41,2\n\n5, Sara ,sara@example.com,22,1\n6,"Ravi ""RK""",ravi@example.com,35,1`;
const validator: ToolMount = (root, ctx) => {
  const out = h('div', { class: 'tk-col' });
  const delim = select(DELIMS, { value: 'auto', onChange: () => run(lastText) });
  const header = checkbox('First row is header', { checked: true, onChange: () => run(lastText) });
  let lastText = SAMPLE_BAD;
  function run(text: string) {
    lastText = text;
    if (!text.trim()) return setChildren(out, notice('Load or paste CSV to validate it.', 'info'));
    const issues: { level: 'error' | 'warn' | 'info'; msg: string }[] = [];
    if (text.charCodeAt(0) === 0xfeff) issues.push({ level: 'info', msg: 'File starts with a UTF-8 byte order mark (BOM). Most tools handle this, but some do not.' });
    const crlf = (text.match(/\r\n/g) || []).length;
    const lf = (text.match(/(^|[^\r])\n/g) || []).length;
    if (crlf && lf) issues.push({ level: 'warn', msg: `Mixed line endings: ${crlf} Windows (CRLF) and ${lf} Unix (LF).` });
    if (/\ufffd/.test(text)) issues.push({ level: 'error', msg: 'Contains replacement characters (\ufffd): the file was probably saved in a different encoding than UTF-8.' });
    const res = Papa.parse<string[]>(text.replace(/^\ufeff/, ''), { delimiter: delim.value === 'auto' ? '' : delim.value, skipEmptyLines: false });
    for (const e of res.errors.slice(0, 50)) issues.push({ level: e.type === 'Delimiter' ? 'warn' : 'error', msg: `Row ${(e.row ?? 0) + 1}: ${e.message}` });
    const data = res.data;
    let emptyLines = 0;
    const lens = new Map<number, number>();
    data.forEach((r) => {
      if (r.length === 1 && r[0] === '') emptyLines++;
      else lens.set(r.length, (lens.get(r.length) ?? 0) + 1);
    });
    if (emptyLines > (text.endsWith('\n') ? 1 : 0)) issues.push({ level: 'warn', msg: `${emptyLines} empty line(s).` });
    const expected = header.input.checked && data.length ? data[0].length : [...lens].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0;
    const ragged: number[] = [];
    data.forEach((r, i) => {
      if (!(r.length === 1 && r[0] === '') && r.length !== expected) ragged.push(i);
    });
    if (ragged.length) issues.push({ level: 'error', msg: `${ragged.length} row(s) do not have ${expected} fields, e.g. rows ${ragged.slice(0, 8).map((i) => `${i + 1} (${data[i].length})`).join(', ')}${ragged.length > 8 ? '…' : ''}.` });
    if (header.input.checked && data.length) {
      const hs = data[0].map((x) => x.trim());
      const blank = hs.map((x, i) => (x ? -1 : i + 1)).filter((x) => x > 0);
      if (blank.length) issues.push({ level: 'warn', msg: `Empty header name in column(s) ${blank.join(', ')}.` });
      const dup = hs.filter((x, i) => x && hs.indexOf(x) !== i);
      if (dup.length) issues.push({ level: 'warn', msg: `Duplicate header names: ${[...new Set(dup)].join(', ')}.` });
      const t = parseCsv(text, { delimiter: delim.value });
      const types = columnTypes(t);
      t.headers.forEach((name, j) => {
        if (types[j] !== 'text') return;
        const vals = t.rows.map((r) => r[j]).filter((x) => !isMissing(x));
        const nums = vals.filter((x) => !Number.isNaN(toNumber(x))).length;
        if (nums / Math.max(1, vals.length) > 0.6 && nums < vals.length) {
          const bad = t.rows.map((r, i) => [r[j], i] as const).filter(([x]) => !isMissing(x) && Number.isNaN(toNumber(x))).slice(0, 5);
          issues.push({ level: 'warn', msg: `Column "${name}" is mostly numeric but has ${vals.length - nums} non-numeric value(s), e.g. ${bad.map(([x, i]) => `"${x}" (row ${i + 2})`).join(', ')}.` });
        }
      });
      const spaces = t.rows.reduce((n, r) => n + r.filter((c) => c !== c.trim()).length, 0);
      if (spaces) issues.push({ level: 'info', msg: `${fmt(spaces)} cell(s) have leading or trailing spaces.` });
    }
    const rows = data.length - emptyLines - (header.input.checked ? 1 : 0);
    const errors = issues.filter((i) => i.level === 'error').length;
    setChildren(
      out,
      notice(errors ? `${errors} problem(s) found that may break imports.` : issues.length ? 'No structural errors. A few things to check below.' : 'This CSV looks valid and consistent.', errors ? 'error' : issues.length ? 'warn' : 'success'),
      kitTable(['Rows', 'Columns', 'Delimiter', 'Line endings'], [[fmt(Math.max(0, rows)), expected, res.meta.delimiter === '\t' ? 'Tab' : res.meta.delimiter, crlf && !lf ? 'CRLF' : lf && !crlf ? 'LF' : crlf ? 'Mixed' : '—']]),
      issues.length
        ? h(
            'div',
            { class: 'co-issues' },
            issues.map((i) => h('div', { class: 'co-issue' }, badge(i.level === 'error' ? 'Error' : i.level === 'warn' ? 'Warning' : 'Info', i.level === 'error' ? 'bad' : i.level === 'warn' ? 'warn' : ''), h('div', null, i.msg))),
          )
        : null,
    );
  }
  const ta = h('textarea', { class: 'tk-textarea tk-mono', rows: 10, wrap: 'off', spellcheck: false }) as HTMLTextAreaElement;
  ta.value = SAMPLE_BAD;
  ta.addEventListener('input', debounce(() => run(ta.value), 250));
  const fi = h('input', { type: 'file', accept: '.csv,.tsv,.txt,text/csv', style: 'display:none' }) as HTMLInputElement;
  fi.addEventListener('change', async () => {
    const f = fi.files?.[0];
    if (f) {
      const t = await f.text();
      ta.value = t.length > 500_000 ? t.slice(0, 500_000) : t;
      run(t);
    }
    fi.value = '';
  });
  root.append(
    stack(
      panel({ title: 'CSV to check', actions: [fi, button('Open', { size: 'sm', variant: 'ghost', icon: 'folder-open', onClick: () => fi.click() }), button('Sample', { size: 'sm', variant: 'ghost', onClick: () => ((ta.value = SAMPLE_BAD), run(SAMPLE_BAD)) })] }, ta, h('div', { class: 'tk-options', style: 'margin-top:10px' }, fld('Delimiter', delim), h('div', { class: 'tk-field is-check' }, header))),
      panel('Report', out),
    ),
  );
  if (ctx.handoff.length) ctx.handoff.splice(0)[0].text().then((t) => ((ta.value = t), run(t)));
  else run(SAMPLE_BAD);
};

// ---------------------------------------------------------------- formatter
const formatter = textTool({
  options: [
    { key: 'style', label: 'Output style', type: 'select', options: [{ value: 'csv', label: 'Clean CSV' }, { value: 'aligned', label: 'Aligned text table' }, { value: 'markdown', label: 'Markdown table' }, { value: 'padded', label: 'Padded CSV (aligned commas)' }], default: 'csv' },
    { key: 'delim', label: 'Output delimiter', type: 'select', options: [{ value: ',', label: 'Comma' }, { value: ';', label: 'Semicolon' }, { value: '\t', label: 'Tab' }, { value: '|', label: 'Pipe' }], default: ',', showIf: (v) => v.style === 'csv' || v.style === 'padded' },
    { key: 'quote', label: 'Quoting', type: 'select', options: [{ value: 'min', label: 'Only when needed' }, { value: 'all', label: 'Quote every field' }, { value: 'text', label: 'Quote non-numeric fields' }], default: 'min', showIf: (v) => v.style === 'csv' },
    { key: 'trim', label: 'Trim cells', type: 'checkbox', default: true },
    { key: 'crlf', label: 'CRLF line endings', type: 'checkbox', default: false, showIf: (v) => v.style === 'csv' },
  ],
  transform: (s, o) => {
    if (!s.trim()) return '';
    const t = parseCsv(s, { header: false });
    let rows = t.rows.map((r) => (o.trim ? r.map((c) => c.trim()) : r));
    if (o.style === 'csv') {
      const q = (c: string) => (o.quote === 'all' || (o.quote === 'text' && Number.isNaN(toNumber(c))) ? '"' + c.replace(/"/g, '""') + '"' : csvCell(c, o.delim));
      return rows.map((r) => r.map(q).join(o.delim)).join(o.crlf ? '\r\n' : '\n');
    }
    rows = rows.map((r) => r.map((c) => c.replace(/\r?\n/g, ' ')));
    const width = Math.max(...rows.map((r) => r.length));
    const w = Array.from({ length: width }, (_, j) => Math.max(3, ...rows.map((r) => [...(r[j] ?? '')].length)));
    const pad = (c: string, j: number) => c + ' '.repeat(w[j] - [...c].length);
    if (o.style === 'markdown') {
      const line = (r: string[]) => '| ' + w.map((_, j) => pad((r[j] ?? '').replace(/\|/g, '\\|'), j)).join(' | ') + ' |';
      return [line(rows[0]), '| ' + w.map((x) => '-'.repeat(x)).join(' | ') + ' |', ...rows.slice(1).map(line)].join('\n');
    }
    if (o.style === 'padded') return rows.map((r) => w.map((_, j) => (j < w.length - 1 ? pad(csvCell(r[j] ?? '', o.delim) + o.delim, j).padEnd(w[j] + 1) : csvCell(r[j] ?? '', o.delim))).join(' ')).join('\n');
    const sepLine = '+-' + w.map((x) => '-'.repeat(x)).join('-+-') + '-+';
    const line = (r: string[]) => '| ' + w.map((_, j) => pad(r[j] ?? '', j)).join(' | ') + ' |';
    return [sepLine, line(rows[0]), sepLine, ...rows.slice(1).map(line), sepLine].join('\n');
  },
  mono: true,
  sample: SAMPLE_CSV,
  layout: 'stack',
  downloadName: (o) => (o.style === 'markdown' ? 'table.md' : o.style === 'csv' ? 'formatted.csv' : 'table.txt'),
});

export default tools({
  'csv-analyzer': analyzer,
  'csv-cleaner': cleaner,
  'csv-duplicates': duplicates,
  'csv-missing': missing,
  'csv-split-column': splitColumn,
  'csv-merge-columns': mergeColumns,
  'csv-sort-filter': sortFilter,
  'csv-validator': validator,
  'csv-formatter': formatter,
});

