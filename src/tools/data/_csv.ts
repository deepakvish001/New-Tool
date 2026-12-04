/**
 * CSV helpers shared by the CSV tools: parsing (papaparse), serializing, type inference,
 * an input panel (file / paste / sample) and a result panel (grid + downloads).
 */
import Papa from 'papaparse';
import {
  h,
  panel,
  button,
  textarea,
  select,
  checkbox,
  dropzone,
  notice,
  setChildren,
  progressBar,
  statGrid,
  downloadBlob,
  copyText,
  toast,
  formatBytes,
  fmt,
  debounce,
  baseName,
  tabs,
  type Stat,
} from '../../lib/ui';
import type { ToolContext } from '../types';
import { staticGrid } from './_grid';
import { csvCell } from './_kit';
import { inferType, isNumType, isMissing, toNumber, type ColType } from './_csvcore';

export interface Table {
  headers: string[];
  rows: string[][];
  delimiter?: string;
  name?: string;
}

export const DELIMS = [
  { value: 'auto', label: 'Auto-detect' },
  { value: ',', label: 'Comma ,' },
  { value: ';', label: 'Semicolon ;' },
  { value: '\t', label: 'Tab' },
  { value: '|', label: 'Pipe |' },
  { value: ' ', label: 'Space' },
];

export const delimName = (d?: string) =>
  d === '\t' ? 'Tab' : d === ',' ? 'Comma' : d === ';' ? 'Semicolon' : d === '|' ? 'Pipe' : d === ' ' ? 'Space' : d ? `"${d}"` : '—';

/** Parse CSV text into headers + rows (rows padded to header width). */
export function parseCsv(text: string, o: { delimiter?: string; header?: boolean; skipEmpty?: boolean } = {}): Table & { errors: Papa.ParseError[] } {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const res = Papa.parse<string[]>(text, {
    delimiter: !o.delimiter || o.delimiter === 'auto' ? '' : o.delimiter,
    skipEmptyLines: o.skipEmpty === false ? false : 'greedy',
    delimitersToGuess: [',', ';', '\t', '|'],
  });
  return normalize(res.data, o.header !== false, res.meta.delimiter, res.errors);
}

export function normalize(data: string[][], header: boolean, delimiter?: string, errors: Papa.ParseError[] = []) {
  let width = 0;
  for (const r of data) if (r.length > width) width = r.length;
  let headers: string[];
  let rows: string[][];
  if (header && data.length) {
    headers = data[0].map((x) => String(x ?? '').trim());
    rows = data.slice(1);
  } else {
    headers = [];
    rows = data;
  }
  for (let i = 0; i < width; i++) if (!headers[i]) headers[i] = `Column ${i + 1}`;
  headers = dedupeHeaders(headers);
  for (const r of rows) {
    while (r.length < width) r.push('');
  }
  return { headers, rows, delimiter, errors };
}

export function dedupeHeaders(hs: string[]): string[] {
  const seen = new Map<string, number>();
  return hs.map((x) => {
    const n = seen.get(x) ?? 0;
    seen.set(x, n + 1);
    return n ? `${x}_${n + 1}` : x;
  });
}

/** Serialize a table to CSV. */
export function toCsv(t: { headers: string[]; rows: unknown[][] }, o: { delimiter?: string; header?: boolean; quoteAll?: boolean; eol?: string } = {}): string {
  const d = o.delimiter ?? ',';
  const eol = o.eol ?? '\n';
  const lines: string[] = [];
  if (o.header !== false) lines.push(t.headers.map((x) => csvCell(x, d, o.quoteAll)).join(d));
  for (const r of t.rows) lines.push(r.map((x) => csvCell(x, d, o.quoteAll)).join(d));
  return lines.join(eol);
}

// --- Type inference ---------------------------------------------------------
export { inferType, isNumType, isMissing, toNumber, type ColType };
export function columnTypes(t: Table, sample = 2000): ColType[] {
  return t.headers.map((_, j) => {
    const vals: string[] = [];
    const step = Math.max(1, Math.floor(t.rows.length / sample));
    for (let i = 0; i < t.rows.length && vals.length < sample; i += step) vals.push(t.rows[i][j]);
    return inferType(vals);
  });
}

/** Convert a cell to a typed JS value. */
export function typed(v: string, o: { numbers?: boolean; booleans?: boolean; nulls?: boolean } = {}): unknown {
  const s = v ?? '';
  if (o.nulls && (s === '' || /^null$/i.test(s))) return null;
  if (o.booleans !== false) {
    if (/^true$/i.test(s)) return true;
    if (/^false$/i.test(s)) return false;
  }
  if (o.numbers !== false && s.trim() !== '' && /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/.test(s.trim())) {
    const n = Number(s);
    if (Number.isFinite(n) && (Math.abs(n) <= Number.MAX_SAFE_INTEGER || /[.eE]/.test(s))) return n;
  }
  return s;
}

// --- Downloads ----------------------------------------------------------------
export async function tableToXlsx(t: { headers: string[]; rows: unknown[][] }, sheet = 'Sheet1', typedCells = true): Promise<Blob> {
  const XLSX = await import('xlsx');
  const aoa = [t.headers, ...t.rows.map((r) => r.map((v) => (typedCells && typeof v === 'string' ? typed(v, { booleans: false }) : v)))];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheet.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31) || 'Sheet1');
  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx', compression: true });
  return new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
export function tableToObjects(t: Table, typedCells = true): Record<string, unknown>[] {
  return t.rows.map((r) => {
    const o: Record<string, unknown> = {};
    t.headers.forEach((k, i) => (o[k] = typedCells ? typed(r[i] ?? '') : (r[i] ?? '')));
    return o;
  });
}

// --- Input panel -------------------------------------------------------------
export interface CsvSourceOpts {
  ctx: ToolContext;
  onData: (t: Table) => void;
  sample?: string;
  title?: string;
  /** Show the "first row is header" checkbox (default true). */
  headerOption?: boolean;
  /** Text to show in the paste box initially. */
  initial?: string;
  accept?: string;
}

/** Input panel: upload a file or paste text. Calls onData whenever new data is parsed. */
export function csvSource(o: CsvSourceOpts) {
  let fileText: string | null = null;
  let fileName = '';
  const delim = select(DELIMS, { value: 'auto', onChange: () => reparse() });
  const hdr = checkbox('First row is header', { checked: true, onChange: () => reparse() });
  const ta = textarea({ rows: 8, mono: true, placeholder: 'Paste CSV or TSV data here…', value: o.initial ?? '', wrap: false });
  const info = h('div', { class: 'tk-hint' });
  const err = h('div');
  const prog = progressBar();
  prog.hidden = true;
  let mode: 'file' | 'paste' = 'paste';
  const drop = dropzone({
    accept: o.accept ?? '.csv,.tsv,.txt,.tab,.psv,text/csv,text/plain,text/tab-separated-values',
    ctx: o.ctx,
    compact: true,
    label: 'Drop a CSV file or click to choose',
    hint: 'CSV, TSV or any delimited text · stays on your device',
    onFiles: async (files) => {
      const f = files[0];
      prog.hidden = false;
      prog.set(null);
      try {
        fileText = await f.text();
        fileName = f.name;
        ta.value = fileText.length > 300_000 ? '' : fileText;
        ta.placeholder = fileText.length > 300_000 ? `${f.name} loaded (${formatBytes(f.size)}). Large files are not shown here; paste text to replace it.` : ta.placeholder;
        mode = 'file';
        reparse();
      } catch (e: any) {
        setChildren(err, notice('Could not read the file: ' + (e?.message ?? e), 'error'));
      } finally {
        prog.hidden = true;
      }
    },
  });
  ta.addEventListener(
    'input',
    debounce(() => {
      mode = 'paste';
      fileText = null;
      fileName = '';
      reparse();
    }, 200),
  );
  function reparse() {
    const text = mode === 'file' && fileText !== null ? fileText : ta.value;
    setChildren(err);
    if (!text.trim()) {
      info.textContent = 'No data yet.';
      o.onData({ headers: [], rows: [], name: '' });
      return;
    }
    const t0 = performance.now();
    const t = parseCsv(text, { delimiter: delim.value, header: o.headerOption === false ? true : hdr.input.checked });
    const ms = performance.now() - t0;
    t.name = fileName || 'data.csv';
    info.textContent = `${fmt(t.rows.length)} rows × ${t.headers.length} columns · delimiter: ${delimName(t.delimiter)}${fileName ? ` · ${fileName}` : ''}${ms > 300 ? ` · parsed in ${fmt(ms / 1000, 1)}s` : ''}`;
    const bad = t.errors.filter((e) => e.type === 'Quotes');
    if (bad.length) setChildren(err, notice(`Warning: ${bad.length} quoting problem(s), e.g. row ${(bad[0].row ?? 0) + 1}: ${bad[0].message}`, 'warn'));
    o.onData(t);
  }
  const actions = [
    o.sample ? button('Sample', { size: 'sm', variant: 'ghost', onClick: () => ((ta.value = o.sample!), (mode = 'paste'), (fileText = null), (fileName = ''), reparse()) }) : null,
    button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Clear', onClick: () => ((ta.value = ''), (fileText = null), (fileName = ''), (mode = 'paste'), reparse()) }),
  ].filter(Boolean) as HTMLElement[];
  const el = panel(
    { title: o.title ?? 'Your CSV', actions },
    h('div', { class: 'tk-col' }, drop, ta, h('div', { class: 'tk-options' }, h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Delimiter'), delim), o.headerOption === false ? null : h('div', { class: 'tk-field is-check' }, hdr)), prog, info, err),
  );
  return {
    el,
    reparse,
    setText(t: string) {
      ta.value = t;
      mode = 'paste';
      fileText = null;
      reparse();
    },
  };
}

// --- Result panel --------------------------------------------------------------
export interface CsvResultOpts {
  title?: string;
  /** Base file name for downloads (without extension). */
  name?: () => string;
  formats?: ('csv' | 'tsv' | 'json' | 'xlsx')[];
  height?: number;
}

export function csvResult(o: CsvResultOpts = {}) {
  let table: Table | null = null;
  const body = h('div', { class: 'tk-col' });
  const stats = statGrid();
  stats.hidden = true;
  const formats = o.formats ?? ['csv', 'tsv', 'json', 'xlsx'];
  const name = () => (o.name?.() ?? 'data').replace(/\.(csv|tsv|txt)$/i, '');
  const dl = (fmtId: string) => async () => {
    if (!table) return toast('Nothing to download');
    if (fmtId === 'csv') downloadBlob(new Blob([toCsv(table)], { type: 'text/csv;charset=utf-8' }), `${name()}.csv`);
    else if (fmtId === 'tsv') downloadBlob(new Blob([toCsv(table, { delimiter: '\t' })], { type: 'text/tab-separated-values' }), `${name()}.tsv`);
    else if (fmtId === 'json') downloadBlob(new Blob([JSON.stringify(tableToObjects(table), null, 2)], { type: 'application/json' }), `${name()}.json`);
    else if (fmtId === 'xlsx') downloadBlob(await tableToXlsx(table, name()), `${name()}.xlsx`);
  };
  const acts = [
    button('Copy', { size: 'sm', icon: 'copy', onClick: async () => (table ? (await copyText(toCsv(table)), toast('Copied CSV')) : toast('Nothing to copy')) }),
    ...formats.map((f, i) => button(f.toUpperCase(), { size: 'sm', icon: 'download', variant: i === 0 ? 'primary' : 'secondary', onClick: dl(f) })),
  ];
  const el = panel({ title: o.title ?? 'Result', actions: acts }, stats, body);
  return {
    el,
    get table() {
      return table;
    },
    set(t: Table | null, st?: Stat[], message?: HTMLElement | null) {
      table = t;
      if (st?.length) {
        stats.hidden = false;
        stats.update(st);
      } else stats.hidden = true;
      if (!t) return setChildren(body, message ?? h('div', { class: 'dt-empty' }, 'Load some data to see the result.'));
      const types = columnTypes({ headers: t.headers, rows: t.rows.slice(0, 500) });
      setChildren(
        body,
        message ?? null,
        staticGrid(t.headers, t.rows, { height: o.height ?? 420, numeric: types.map(isNumType), emptyText: 'No rows in the result' }),
      );
    },
  };
}

export const SAMPLE_CSV = `id,name,email,city,age,signup_date,plan,monthly_spend
1,Aarav Sharma,aarav.sharma@example.com,Mumbai,29,2024-01-15,Pro,1499
2,Emma Johnson,emma.j@example.com,London,34,2024-02-03,Free,0
3,Priya Patel,priya.patel@example.com,Ahmedabad,41,2024-02-18,Business,4999
4,Liam Smith,liam.smith@example.com,New York,,2024-03-02,Pro,1499
5,Sofia Garcia,sofia.g@example.com,Madrid,25,2024-03-11,Free,0
6,Rohan Verma,rohan.verma@example.com,Delhi,37,2024-03-29,Pro,1499
7,Noah Brown,noah.b@example.com,Toronto,52,2024-04-07,Business,4999
8,Ananya Iyer,ananya.iyer@example.com,Chennai,31,2024-04-21,Pro,1799
9,Mia Müller,mia.mueller@example.com,Berlin,28,,Free,0
10,Kabir Singh,kabir.singh@example.com,Pune,45,2024-05-14,Business,5499
3,Priya Patel,priya.patel@example.com,Ahmedabad,41,2024-02-18,Business,4999
11,Olivia Davis,olivia.d@example.com,Sydney,39,2024-06-01,Pro,1499
12,Arjun Nair,arjun.nair@example.com,Kochi,23,2024-06-19,Free,0`;

export const fileBase = (t: Table | null, suffix: string) => `${baseName(t?.name || 'data')}${suffix}`;

/** Two-tab helper used by several tools. */
export function tabbed(items: { id: string; label: string; el: HTMLElement }[], value?: string) {
  const box = h('div', { class: 'tk-col' });
  const t = tabs(items, {
    value: value ?? items[0].id,
    onChange: (id) => show(id),
  });
  const show = (id: string) => items.forEach((it) => (it.el.hidden = it.id !== id));
  box.append(t, ...items.map((i) => i.el));
  show(value ?? items[0].id);
  return { el: box, tabs: t, show };
}
