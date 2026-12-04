// Excel tools (SheetJS, loaded on demand): viewer and conversions between XLSX/XLS/ODS, CSV and JSON.
import type { ToolMount } from '../types';
import { fileTool, tools } from '../../lib/factories';
import { h, stack, panel, dropzone, setChildren, notice, tabs, fmt, formatBytes, baseName, button, downloadBlob, progressBar, select, checkbox } from '../../lib/ui';
import { staticGrid } from './_grid';
import { parseCsv, toCsv, typed, columnTypes, isNumType } from './_csv';
import { parseJson } from './_json';
import { jsonToRows } from './_convert';

const XL_ACCEPT = '.xlsx,.xlsm,.xlsb,.xls,.ods,.fods,.numbers,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,application/vnd.oasis.opendocument.spreadsheet';
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const xlsx = () => import('xlsx');

async function readBook(f: File) {
  const XLSX = await xlsx();
  const buf = await f.arrayBuffer();
  try {
    return XLSX.read(buf, { type: 'array', cellDates: true });
  } catch (e: any) {
    if (/password|encrypt/i.test(String(e?.message))) throw new Error('This workbook is password protected. Remove the password in Excel first.');
    throw new Error('Could not read this file as a spreadsheet: ' + (e?.message ?? e));
  }
}
async function sheetRows(wb: any, name: string, raw = false): Promise<string[][]> {
  const XLSX = await xlsx();
  const ws = wb.Sheets[name];
  const aoa = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, raw, defval: '', blankrows: false, dateNF: 'yyyy-mm-dd' });
  return aoa.map((r) => r.map((v) => (v instanceof Date ? v.toISOString().replace(/T00:00:00\.000Z$/, '').replace(/\.000Z$/, 'Z') : v === null || v === undefined ? '' : String(v))));
}
const safeSheet = (s: string) => s.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31).trim() || 'Sheet';

// --- Viewer ----------------------------------------------------------------------------
const viewer: ToolMount = (root, ctx) => {
  const out = h('div', { class: 'tk-col' });
  const prog = progressBar();
  prog.hidden = true;
  const drop = dropzone({
    accept: XL_ACCEPT,
    ctx,
    label: 'Drop an Excel, ODS or CSV file',
    hint: '.xlsx, .xls, .xlsm, .xlsb, .ods, .csv · opened locally, never uploaded',
    onFiles: (f) => open(f[0]),
  });
  async function open(f: File) {
    prog.hidden = false;
    prog.set(null);
    setChildren(out);
    try {
      const wb = await readBook(f);
      drop.classList.add('compact');
      const names: string[] = wb.SheetNames;
      const body = h('div', { class: 'tk-col' });
      const info = h('div', { class: 'tk-hint' });
      const show = async (name: string) => {
        const rows = await sheetRows(wb, name);
        const width = Math.max(0, ...rows.map((r) => r.length));
        const letters = Array.from({ length: width }, (_, j) => colLetter(j));
        const t = { headers: letters, rows: rows.map((r) => Array.from({ length: width }, (_, j) => r[j] ?? '')) };
        const types = columnTypes(t);
        const g = staticGrid(letters, t.rows, { height: 560, numeric: types.map(isNumType), emptyText: 'This sheet is empty' });
        const merges = wb.Sheets[name]['!merges']?.length ?? 0;
        info.textContent = `${fmt(rows.length)} rows × ${width} columns${merges ? ` · ${merges} merged ranges` : ''} · ${f.name} (${formatBytes(f.size)})`;
        setChildren(
          body,
          h(
            'div',
            { class: 'tk-row' },
            button('Download sheet as CSV', { size: 'sm', icon: 'download', onClick: () => downloadBlob(new Blob([toCsv({ headers: [], rows }, { header: false })], { type: 'text/csv' }), `${baseName(f.name)}-${safeSheet(name)}.csv`) }),
            button('As JSON', { size: 'sm', icon: 'download', onClick: () => downloadBlob(new Blob([JSON.stringify(rowsToObjects(rows), null, 2)], { type: 'application/json' }), `${baseName(f.name)}-${safeSheet(name)}.json`) }),
            info,
          ),
          g,
        );
      };
      const bar = tabs(names.map((n) => ({ id: n, label: n })), { onChange: (id) => show(id) });
      setChildren(out, panel(null, h('div', { class: 'tk-col' }, names.length > 1 ? bar : null, body)));
      await show(names[0]);
    } catch (e: any) {
      setChildren(out, notice(e.message, 'error'));
    } finally {
      prog.hidden = true;
    }
  }
  root.append(stack(drop, prog, out));
};
function colLetter(j: number) {
  let s = '';
  j++;
  while (j > 0) {
    const m = (j - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    j = Math.floor((j - 1) / 26);
  }
  return s;
}
function rowsToObjects(rows: string[][], typedCells = true) {
  if (!rows.length) return [];
  const hs = rows[0].map((x, i) => String(x).trim() || `Column ${i + 1}`);
  return rows.slice(1).map((r) => Object.fromEntries(hs.map((k, i) => [k, typedCells ? typed(r[i] ?? '', { booleans: true }) : (r[i] ?? '')])));
}

// --- Excel -> CSV ------------------------------------------------------------------------
const excelToCsv = fileTool({
  accept: XL_ACCEPT,
  label: 'Drop an Excel or ODS workbook',
  hint: 'Every sheet becomes a CSV file · nothing is uploaded',
  runLabel: 'Convert to CSV',
  options: [
    { key: 'sheets', label: 'Sheets', type: 'select', options: [{ value: 'all', label: 'All sheets (one CSV each)' }, { value: 'first', label: 'First sheet only' }], default: 'all' },
    { key: 'delim', label: 'Delimiter', type: 'select', options: [{ value: ',', label: 'Comma' }, { value: ';', label: 'Semicolon' }, { value: '\t', label: 'Tab' }], default: ',' },
    { key: 'bom', label: 'Add UTF-8 BOM (for Excel)', type: 'checkbox', default: false },
  ],
  run: async (files, o, api) => {
    const f = files[0];
    api.progress(null, 'Reading workbook…');
    const wb = await readBook(f);
    const names: string[] = o.sheets === 'first' ? wb.SheetNames.slice(0, 1) : wb.SheetNames;
    const out: { name: string; blob: Blob }[] = [];
    let total = 0;
    let preview: HTMLElement | null = null;
    for (const n of names) {
      const rows = await sheetRows(wb, n);
      total += rows.length;
      const text = (o.bom ? '\ufeff' : '') + toCsv({ headers: [], rows }, { header: false, delimiter: o.delim });
      out.push({ name: names.length > 1 ? `${baseName(f.name)}-${safeSheet(n)}.csv` : `${baseName(f.name)}.csv`, blob: new Blob([text], { type: 'text/csv;charset=utf-8' }) });
      if (!preview && rows.length) preview = panel(`Preview: ${n}`, staticGrid(rows[0].map((x, i) => String(x || colLetter(i))), rows.slice(1, 2000), { height: 320 }));
    }
    return { files: out, zipName: `${baseName(f.name)}-csv.zip`, stats: [{ label: 'Sheets', value: names.length }, { label: 'Rows', value: fmt(total) }], element: preview ?? undefined };
  },
});

// --- Excel -> JSON -------------------------------------------------------------------------
const excelToJson = fileTool({
  accept: XL_ACCEPT,
  label: 'Drop an Excel or ODS workbook',
  runLabel: 'Convert to JSON',
  options: [
    { key: 'shape', label: 'Rows as', type: 'select', options: [{ value: 'objects', label: 'Objects (first row = keys)' }, { value: 'arrays', label: 'Arrays' }], default: 'objects' },
    { key: 'sheets', label: 'Sheets', type: 'select', options: [{ value: 'all', label: 'All sheets ({ sheet: rows })' }, { value: 'first', label: 'First sheet only' }], default: 'first' },
    { key: 'typed', label: 'Keep numbers & booleans typed', type: 'checkbox', default: true },
    { key: 'indent', label: 'Pretty print', type: 'checkbox', default: true },
  ],
  run: async (files, o, api) => {
    const f = files[0];
    api.progress(null, 'Reading workbook…');
    const wb = await readBook(f);
    const conv = async (n: string) => {
      const rows = await sheetRows(wb, n);
      return o.shape === 'arrays' ? rows.map((r) => (o.typed ? r.map((c) => typed(c)) : r)) : rowsToObjects(rows, o.typed);
    };
    let v: unknown;
    if (o.sheets === 'first') v = await conv(wb.SheetNames[0]);
    else {
      const obj: Record<string, unknown> = {};
      for (const n of wb.SheetNames) obj[n] = await conv(n);
      v = obj;
    }
    const text = JSON.stringify(v, null, o.indent ? 2 : 0);
    return { text: text.length > 2_000_000 ? text.slice(0, 2_000_000) + '\n… (truncated in preview, download for full file)' : text, textName: `${baseName(f.name)}.json`, files: [{ name: `${baseName(f.name)}.json`, blob: new Blob([text], { type: 'application/json' }) }], stats: [{ label: 'Sheets', value: wb.SheetNames.length }] };
  },
});

// --- CSV -> Excel ---------------------------------------------------------------------------
const csvToExcel = fileTool({
  accept: '.csv,.tsv,.txt,text/csv,text/plain',
  multiple: true,
  reorder: true,
  label: 'Drop one or more CSV files',
  hint: 'Several files become several sheets in one workbook',
  runLabel: 'Create Excel file',
  options: [
    { key: 'typed', label: 'Store numbers as numbers', type: 'checkbox', default: true },
    { key: 'bold', label: 'Freeze & widen header row', type: 'checkbox', default: true },
    { key: 'name', label: 'Workbook name', type: 'text', default: '', placeholder: 'auto' },
  ],
  run: async (files, o, api) => {
    const XLSX = await xlsx();
    const wb = XLSX.utils.book_new();
    const used = new Set<string>();
    let rowsTotal = 0;
    for (let i = 0; i < files.length; i++) {
      api.progress(i / files.length, `Converting ${files[i].name}…`);
      const t = parseCsv(await files[i].text());
      rowsTotal += t.rows.length;
      if (t.rows.length > 1_048_575) throw new Error(`${files[i].name} has more rows than Excel allows (1,048,576).`);
      const aoa = [t.headers, ...t.rows.map((r) => (o.typed ? r.map((c) => typed(c, { booleans: false })) : r))];
      const ws = XLSX.utils.aoa_to_sheet(aoa);
      if (o.bold) {
        ws['!cols'] = t.headers.map((x, j) => ({ wch: Math.min(50, Math.max(8, x.length + 2, ...t.rows.slice(0, 200).map((r) => (r[j] ?? '').length + 1))) }));
        ws['!views'] = [{ state: 'frozen', ySplit: 1 } as any];
        ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: t.rows.length, c: Math.max(0, t.headers.length - 1) } }) };
      }
      let name = safeSheet(baseName(files[i].name));
      for (let k = 2; used.has(name.toLowerCase()); k++) name = safeSheet(baseName(files[i].name)).slice(0, 28) + ` ${k}`;
      used.add(name.toLowerCase());
      XLSX.utils.book_append_sheet(wb, ws, name);
    }
    const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx', compression: true });
    const name = (o.name.trim() || (files.length === 1 ? baseName(files[0].name) : 'workbook')).replace(/\.xlsx$/i, '') + '.xlsx';
    return { files: [{ name, blob: new Blob([out], { type: XLSX_MIME }) }], stats: [{ label: 'Sheets', value: files.length }, { label: 'Rows', value: fmt(rowsTotal) }] };
  },
});

// --- JSON -> Excel ----------------------------------------------------------------------------
const jsonToExcel: ToolMount = (root, ctx) => {
  const ta = h('textarea', { class: 'tk-textarea tk-mono', rows: 14, spellcheck: false, placeholder: 'Paste a JSON array of objects, or { "Sheet name": [ ... ], ... } for several sheets' }) as HTMLTextAreaElement;
  ta.value = `{\n  "Customers": [\n    { "id": 1, "name": "Asha Rao", "city": "Pune", "spend": 1499.5 },\n    { "id": 2, "name": "Liam Smith", "city": "Leeds", "spend": 320 }\n  ],\n  "Orders": [\n    { "order": "A-100", "customer": 1, "total": 899, "paid": true },\n    { "order": "A-101", "customer": 2, "total": 120, "paid": false }\n  ]\n}`;
  const flatten = checkbox('Flatten nested objects', { checked: true });
  const multi = select([{ value: 'auto', label: 'Auto (object of arrays → sheets)' }, { value: 'single', label: 'Always one sheet' }], { value: 'auto' });
  const out = h('div', { class: 'tk-col' });
  const fi = h('input', { type: 'file', accept: '.json,application/json', style: 'display:none' }) as HTMLInputElement;
  fi.addEventListener('change', async () => {
    const f = fi.files?.[0];
    if (f) ta.value = await f.text();
    fi.value = '';
  });
  if (ctx.handoff.length) ctx.handoff.splice(0)[0].text().then((t) => (ta.value = t));
  const go = async () => {
    try {
      const v = parseJson(ta.value, true);
      const XLSX = await xlsx();
      const wb = XLSX.utils.book_new();
      const sheets: [string, unknown][] =
        multi.value === 'auto' && v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).length > 0 && Object.values(v).every((x) => Array.isArray(x)) ? Object.entries(v as object) : [['Sheet1', v]];
      const parts: HTMLElement[] = [];
      for (const [n, data] of sheets) {
        const t = jsonToRows(data, { flatten: flatten.input.checked });
        const ws = XLSX.utils.aoa_to_sheet([t.headers, ...t.rows]);
        ws['!cols'] = t.headers.map((x) => ({ wch: Math.max(8, Math.min(40, x.length + 4)) }));
        XLSX.utils.book_append_sheet(wb, ws, safeSheet(n));
        parts.push(panel(`Sheet: ${n} (${t.rows.length} rows)`, staticGrid(t.headers, t.rows.map((r) => r.map((c) => (c === null || c === undefined ? '' : String(c)))), { height: 240 })));
      }
      const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx', compression: true });
      const blob = new Blob([buf], { type: XLSX_MIME });
      setChildren(out, notice(`Workbook ready with ${sheets.length} sheet(s) · ${formatBytes(blob.size)}`, 'success'), h('div', { class: 'tk-row' }, button('Download data.xlsx', { variant: 'primary', icon: 'download', onClick: () => downloadBlob(blob, 'data.xlsx') })), ...parts);
    } catch (e: any) {
      setChildren(out, notice(e.message, 'error'));
    }
  };
  root.append(
    stack(
      panel({ title: 'JSON', actions: [fi, button('Open', { size: 'sm', variant: 'ghost', icon: 'folder-open', onClick: () => fi.click() })] }, ta, h('div', { class: 'tk-options', style: 'margin-top:10px' }, h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Sheets'), multi), h('div', { class: 'tk-field is-check' }, flatten))),
      h('div', { class: 'tk-row' }, button('Create Excel file', { variant: 'primary', icon: 'play', size: 'lg', onClick: () => go() })),
      out,
    ),
  );
};

export default tools({
  'excel-viewer': viewer,
  'excel-to-csv': excelToCsv,
  'excel-to-json': excelToJson,
  'csv-to-excel': csvToExcel,
  'json-to-excel': jsonToExcel,
});
