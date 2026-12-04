// CSV Splitter and CSV Merger.
import type { ToolMount } from '../types';
import { fileTool, tools } from '../../lib/factories';
import { h, stack, panel, button, select, input, checkbox, setChildren, notice, downloadBlob, downloadZip, fmt, formatBytes, icon, busy, baseName } from '../../lib/ui';
import { csvSource, parseCsv, toCsv, SAMPLE_CSV, type Table } from './_csv';
import { staticGrid } from './_grid';

const splitter: ToolMount = (root, ctx) => {
  let data: Table = { headers: [], rows: [] };
  const mode = select(
    [
      { value: 'rows', label: 'Every N rows' },
      { value: 'parts', label: 'Into N equal files' },
      { value: 'column', label: 'By the value of a column' },
    ],
    { value: 'rows', onChange: () => (sync(), run()) },
  );
  const n = input({ type: 'number', value: '5', attrs: { min: 1 }, onInput: () => run() });
  const col = select([], { onChange: () => run() });
  const header = checkbox('Repeat the header row in every file', { checked: true, onChange: () => run() });
  const prefix = input({ value: 'part', onInput: () => run() });
  const out = h('div', { class: 'tk-col' });
  const f = (l: string, c: HTMLElement) => h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, l), c);
  const fN = f('N', n);
  const fCol = f('Column', col);
  function sync() {
    fN.hidden = mode.value === 'column';
    fCol.hidden = mode.value !== 'column';
    fN.querySelector('.tk-label span, .tk-label')!.textContent = mode.value === 'rows' ? 'Rows per file' : 'Number of files';
  }
  let files: { name: string; text: string; rows: number }[] = [];
  function run() {
    files = [];
    if (!data.headers.length) return setChildren(out, h('div', { class: 'dt-empty' }, 'Load a CSV to split it.'));
    const safe = (s: string) => s.replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 60) || 'empty';
    const pre = prefix.value.trim() || baseName(data.name || 'data');
    const emit = (name: string, rows: string[][]) => files.push({ name: `${name}.csv`, text: toCsv({ headers: data.headers, rows }, { header: header.input.checked }), rows: rows.length });
    if (mode.value === 'column') {
      const j = Number(col.value);
      const groups = new Map<string, string[][]>();
      for (const r of data.rows) {
        const k = (r[j] ?? '').trim() || '(empty)';
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k)!.push(r);
      }
      if (groups.size > 1000) return setChildren(out, notice(`That column has ${fmt(groups.size)} distinct values; choose a column with fewer (max 1,000 files).`, 'warn'));
      for (const [k, rows] of groups) emit(`${pre}-${safe(k)}`, rows);
    } else {
      const N = Math.max(1, Math.floor(Number(n.value) || 1));
      const size = mode.value === 'rows' ? N : Math.ceil(data.rows.length / N);
      const total = Math.ceil(data.rows.length / Math.max(1, size));
      if (total > 5000) return setChildren(out, notice(`That would create ${fmt(total)} files. Use a larger number.`, 'warn'));
      const w = String(total).length;
      for (let i = 0, p = 1; i < data.rows.length; i += size, p++) emit(`${pre}-${String(p).padStart(w, '0')}`, data.rows.slice(i, i + size));
    }
    const zipBtn = button(`Download all ${files.length} files (ZIP)`, {
      variant: 'primary',
      icon: 'file-archive',
      onClick: () => busy(zipBtn, () => downloadZip(files.map((x) => ({ name: x.name, data: x.text })), `${pre}-split.zip`)),
    });
    setChildren(
      out,
      notice(`${fmt(data.rows.length)} rows → ${files.length} file${files.length === 1 ? '' : 's'}`, 'success'),
      h('div', { class: 'tk-row' }, zipBtn),
      h(
        'div',
        { class: 'tk-files', style: 'max-height:420px;overflow:auto' },
        files.slice(0, 500).map((x) =>
          h(
            'div',
            { class: 'tk-file' },
            icon('file-text'),
            h('span', { class: 'tk-file-name' }, x.name),
            h('span', { class: 'tk-file-size' }, `${fmt(x.rows)} rows · ${formatBytes(new Blob([x.text]).size)}`),
            button('Download', { size: 'sm', icon: 'download', onClick: () => downloadBlob(new Blob([x.text], { type: 'text/csv' }), x.name) }),
          ),
        ),
        files.length > 500 ? h('div', { class: 'tk-hint' }, `…and ${files.length - 500} more in the ZIP`) : null,
      ),
    );
  }
  const src = csvSource({
    ctx,
    sample: SAMPLE_CSV,
    onData: (t) => {
      data = t;
      col.replaceChildren(...t.headers.map((x, j) => h('option', { value: String(j) }, x)));
      const plan = t.headers.findIndex((x) => /plan|city|category|type|status|country|region/i.test(x));
      if (plan >= 0) col.value = String(plan);
      run();
    },
  });
  sync();
  root.append(stack(src.el, panel('Split settings', h('div', { class: 'tk-options' }, f('Split', mode), fN, fCol, f('File name prefix', prefix), h('div', { class: 'tk-field is-check' }, header))), panel('Files', out)));
  src.setText(SAMPLE_CSV);
};

const merger = fileTool({
  accept: '.csv,.tsv,.txt,text/csv,text/plain',
  multiple: true,
  minFiles: 2,
  reorder: true,
  label: 'Drop two or more CSV files',
  hint: 'Columns are matched by header name · files stay on your device',
  runLabel: 'Merge files',
  options: [
    { key: 'mode', label: 'How to combine', type: 'select', options: [{ value: 'names', label: 'Stack rows, match columns by name' }, { value: 'position', label: 'Stack rows, match columns by position' }, { value: 'join', label: 'Join side by side on a key column' }], default: 'names' },
    { key: 'key', label: 'Key column (for join)', type: 'text', default: '', placeholder: 'auto: first shared column', showIf: (v) => v.mode === 'join' },
    { key: 'joinType', label: 'Join type', type: 'select', options: [{ value: 'left', label: 'Left (keep all rows of the first file)' }, { value: 'inner', label: 'Inner (only matching keys)' }, { value: 'outer', label: 'Full outer (all keys)' }], default: 'left', showIf: (v) => v.mode === 'join' },
    { key: 'source', label: 'Add a "source file" column', type: 'checkbox', default: false, showIf: (v) => v.mode !== 'join' },
    { key: 'dedupe', label: 'Remove duplicate rows', type: 'checkbox', default: false },
    { key: 'delim', label: 'Output delimiter', type: 'select', options: [{ value: ',', label: 'Comma' }, { value: ';', label: 'Semicolon' }, { value: '\t', label: 'Tab' }], default: ',' },
  ],
  run: async (files, o, api) => {
    const tables: Table[] = [];
    for (let i = 0; i < files.length; i++) {
      api.progress(i / files.length, `Reading ${files[i].name}…`);
      const t = parseCsv(await files[i].text());
      t.name = files[i].name;
      tables.push(t);
    }
    let headers: string[] = [];
    let rows: string[][] = [];
    if (o.mode === 'join') {
      const shared = tables[0].headers.filter((x) => tables.every((t) => t.headers.includes(x)));
      const key = o.key.trim() || shared[0];
      if (!key || !tables.every((t) => t.headers.includes(key))) throw new Error(`Every file needs the key column${key ? ` "${key}"` : ''}. Shared columns: ${shared.join(', ') || 'none'}.`);
      headers = [key];
      const maps = tables.map((t) => {
        const k = t.headers.indexOf(key);
        const others = t.headers.map((x, j) => ({ x, j })).filter((c) => c.j !== k);
        for (const c of others) headers.push(headers.includes(c.x) ? `${c.x} (${baseName(t.name || '')})` : c.x);
        const m = new Map<string, string[]>();
        for (const r of t.rows) if (!m.has(r[k])) m.set(r[k], others.map((c) => r[c.j] ?? ''));
        return { m, width: others.length };
      });
      let keys: string[];
      if (o.joinType === 'outer') keys = [...new Set(maps.flatMap((x) => [...x.m.keys()]))];
      else keys = [...maps[0].m.keys()];
      if (o.joinType === 'inner') keys = keys.filter((k) => maps.every((x) => x.m.has(k)));
      rows = keys.map((k) => [k, ...maps.flatMap((x) => x.m.get(k) ?? Array(x.width).fill(''))]);
    } else if (o.mode === 'position') {
      headers = tables[0].headers.slice();
      const width = Math.max(...tables.map((t) => t.headers.length));
      for (let j = headers.length; j < width; j++) headers.push(`Column ${j + 1}`);
      for (const t of tables) for (const r of t.rows) rows.push([...Array.from({ length: width }, (_, j) => r[j] ?? ''), ...(o.source ? [t.name!] : [])]);
      if (o.source) headers.push('source_file');
    } else {
      for (const t of tables) for (const x of t.headers) if (!headers.includes(x)) headers.push(x);
      for (const t of tables) {
        const idx = headers.map((x) => t.headers.indexOf(x));
        for (const r of t.rows) rows.push([...idx.map((j) => (j >= 0 ? (r[j] ?? '') : '')), ...(o.source ? [t.name!] : [])]);
      }
      if (o.source) headers.push('source_file');
    }
    let dups = 0;
    if (o.dedupe) {
      const seen = new Set<string>();
      const n = rows.length;
      rows = rows.filter((r) => {
        const k = (o.source ? r.slice(0, -1) : r).join('\u0001');
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
      dups = n - rows.length;
    }
    const csv = toCsv({ headers, rows }, { delimiter: o.delim });
    const mismatch = o.mode === 'names' ? tables.filter((t) => t.headers.length !== headers.length - (o.source ? 1 : 0) || t.headers.some((x) => !headers.includes(x))).map((t) => t.name) : [];
    return {
      files: [{ name: 'merged.csv', blob: new Blob([csv], { type: 'text/csv;charset=utf-8' }) }],
      stats: [
        { label: 'Files', value: tables.length },
        { label: 'Rows', value: fmt(rows.length) },
        { label: 'Columns', value: headers.length },
        ...(o.dedupe ? [{ label: 'Duplicates removed', value: fmt(dups) }] : []),
      ],
      message: mismatch.length ? `Merged. Note: ${mismatch.join(', ')} had different columns; missing cells were left empty.` : `Merged ${tables.length} files.`,
      element: panel('Preview', staticGrid(headers, rows, { height: 380 })),
    };
  },
});

export default tools({ 'csv-splitter': splitter, 'csv-merger': merger });
