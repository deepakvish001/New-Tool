// CSV / JSON / TSV / SQL converters.
import { textTool, tools } from '../../lib/factories';
import { fmt } from '../../lib/ui';
import { parseCsv, toCsv, typed, SAMPLE_CSV, DELIMS } from './_csv';
import { parseJson, unflatten, type JsonError } from './_json';
import { jsonToRows, toSql, DIALECTS, type Dialect } from './_convert';

function json(s: string): unknown {
  try {
    return parseJson(s, true);
  } catch (e: any) {
    throw new Error('Invalid JSON: ' + (e as JsonError).message);
  }
}
const outDelims = [
  { value: ',', label: 'Comma ,' },
  { value: ';', label: 'Semicolon ;' },
  { value: '\t', label: 'Tab' },
  { value: '|', label: 'Pipe |' },
];
const SAMPLE_ARR = `[
  { "id": 1, "name": "Asha Rao", "email": "asha@example.com", "address": { "city": "Pune", "pin": "411001" }, "tags": ["admin", "beta"], "active": true },
  { "id": 2, "name": "Liam Smith", "email": "liam@example.com", "address": { "city": "Leeds", "pin": "LS1" }, "tags": [], "active": false },
  { "id": 3, "name": "Meera \\"Mimi\\" Nair", "email": "meera@example.com", "address": { "city": "Kochi" }, "tags": ["editor"], "active": true, "note": "Line 1\\nLine 2" }
]`;
const rowsStat = (o: string, unit = 'rows') => [{ label: unit[0].toUpperCase() + unit.slice(1), value: fmt(Math.max(0, o.split('\n').filter((l) => l.trim()).length - 1)) }];

const delimConvert = (from: string | null, to: string | null) =>
  textTool({
    options: [
      ...(from === null ? [{ key: 'from', label: 'Input delimiter', type: 'select' as const, options: DELIMS, default: 'auto' }] : []),
      ...(to === null ? [{ key: 'to', label: 'Output delimiter', type: 'select' as const, options: [...outDelims, { value: 'custom', label: 'Custom…' }], default: ';' }, { key: 'custom', label: 'Custom delimiter', type: 'text' as const, default: '^', width: 'sm' as const, showIf: (v: any) => v.to === 'custom' }] : []),
      { key: 'quoteAll', label: 'Quote every field', type: 'checkbox', default: false },
      { key: 'crlf', label: 'Windows line endings (CRLF)', type: 'checkbox', default: false },
    ],
    transform: (s, o) => {
      if (!s.trim()) return '';
      const t = parseCsv(s, { delimiter: from ?? o.from, header: false });
      const d = to ?? (o.to === 'custom' ? o.custom || ',' : o.to);
      return toCsv(t, { delimiter: d, header: false, quoteAll: o.quoteAll, eol: o.crlf ? '\r\n' : '\n' });
    },
    mono: true,
    swap: true,
    sample: from === '\t' ? SAMPLE_CSV.replace(/,/g, '\t') : SAMPLE_CSV,
    downloadName: to === '\t' ? 'data.tsv' : 'data.csv',
    stats: (_i, o) => rowsStat(o, 'lines'),
  });

export default tools({
  'csv-to-json': textTool({
    options: [
      { key: 'format', label: 'Output', type: 'select', options: [{ value: 'objects', label: 'Array of objects' }, { value: 'arrays', label: 'Array of arrays' }, { value: 'columns', label: 'Object of columns' }, { value: 'keyed', label: 'Object keyed by first column' }, { value: 'ndjson', label: 'JSON Lines (NDJSON)' }], default: 'objects' },
      { key: 'delim', label: 'Delimiter', type: 'select', options: DELIMS, default: 'auto' },
      { key: 'typed', label: 'Detect numbers & booleans', type: 'checkbox', default: true },
      { key: 'nulls', label: 'Empty cells → null', type: 'checkbox', default: false },
      { key: 'nested', label: 'Nest "a.b" headers', type: 'checkbox', default: false },
      { key: 'indent', label: 'Indent', type: 'select', options: [{ value: '2', label: '2 spaces' }, { value: '4', label: '4 spaces' }, { value: '0', label: 'Minified' }], default: '2' },
    ],
    transform: (s, o) => {
      if (!s.trim()) return '';
      const t = parseCsv(s, { delimiter: o.delim });
      const cell = (v: string) => (o.typed ? typed(v, { nulls: o.nulls }) : o.nulls && v === '' ? null : v);
      const ind = Number(o.indent);
      const obj = (r: string[]) => {
        const x: Record<string, unknown> = {};
        t.headers.forEach((k, i) => (x[k] = cell(r[i] ?? '')));
        return o.nested ? unflatten(x, { sep: '.' }) : x;
      };
      switch (o.format) {
        case 'arrays':
          return JSON.stringify([t.headers, ...t.rows.map((r) => r.map(cell))], null, ind);
        case 'columns':
          return JSON.stringify(Object.fromEntries(t.headers.map((k, i) => [k, t.rows.map((r) => cell(r[i] ?? ''))])), null, ind);
        case 'keyed':
          return JSON.stringify(Object.fromEntries(t.rows.map((r) => [r[0], Object.fromEntries(t.headers.slice(1).map((k, i) => [k, cell(r[i + 1] ?? '')]))])), null, ind);
        case 'ndjson':
          return t.rows.map((r) => JSON.stringify(obj(r))).join('\n');
        default:
          return JSON.stringify(t.rows.map(obj), null, ind);
      }
    },
    mono: true,
    sample: SAMPLE_CSV,
    downloadName: (o) => (o.format === 'ndjson' ? 'data.ndjson' : 'data.json'),
    downloadMime: 'application/json',
    inputLabel: 'CSV',
    outputLabel: 'JSON',
    stats: (i) => {
      const t = i.trim() ? parseCsv(i) : null;
      return t ? [{ label: 'Rows', value: fmt(t.rows.length) }, { label: 'Columns', value: t.headers.length }] : [];
    },
  }),
  'json-to-csv': textTool({
    options: [
      { key: 'delim', label: 'Delimiter', type: 'select', options: outDelims, default: ',' },
      { key: 'flatten', label: 'Flatten nested objects', type: 'checkbox', default: true },
      { key: 'sep', label: 'Key separator', type: 'text', default: '.', width: 'sm', showIf: (v) => v.flatten },
      { key: 'arrays', label: 'Arrays', type: 'select', options: [{ value: 'join', label: 'Join values with ;' }, { value: 'json', label: 'Keep as JSON text' }, { value: 'index', label: 'One column per item' }], default: 'join' },
      { key: 'bom', label: 'Excel-friendly (UTF-8 BOM)', type: 'checkbox', default: false },
    ],
    transform: (s, o) => {
      if (!s.trim()) return '';
      let v: unknown;
      if (/^\s*\{[^\n]*\}\s*\n\s*\{/.test(s)) v = s.split('\n').filter((l) => l.trim()).map((l) => json(l));
      else v = json(s);
      const t = jsonToRows(v, { flatten: o.flatten, sep: o.sep || '.', arrays: o.arrays });
      return (o.bom ? '\ufeff' : '') + toCsv(t, { delimiter: o.delim });
    },
    mono: true,
    sample: SAMPLE_ARR,
    downloadName: 'data.csv',
    downloadMime: 'text/csv;charset=utf-8',
    inputLabel: 'JSON (array of objects, object, or JSON Lines)',
    outputLabel: 'CSV',
    stats: (_i, o) => rowsStat(o),
  }),
  'tsv-to-csv': delimConvert('\t', ','),
  'csv-to-tsv': delimConvert('auto', '\t'),
  'csv-delimiter-converter': delimConvert(null, null),
  'csv-to-sql': textTool({
    options: [
      { key: 'table', label: 'Table name', type: 'text', default: 'customers', width: 'sm' },
      { key: 'dialect', label: 'SQL dialect', type: 'select', options: DIALECTS, default: 'mysql' },
      { key: 'batch', label: 'Rows per INSERT', type: 'number', default: 100, min: 1, width: 'sm' },
      { key: 'create', label: 'CREATE TABLE', type: 'checkbox', default: true },
      { key: 'drop', label: 'DROP TABLE first', type: 'checkbox', default: false },
      { key: 'nulls', label: 'Empty → NULL', type: 'checkbox', default: true },
      { key: 'tx', label: 'Wrap in transaction', type: 'checkbox', default: false },
      { key: 'delim', label: 'CSV delimiter', type: 'select', options: DELIMS, default: 'auto' },
    ],
    transform: (s, o) => {
      if (!s.trim()) return '';
      const t = parseCsv(s, { delimiter: o.delim });
      return toSql(t, { table: o.table, dialect: o.dialect as Dialect, create: o.create, drop: o.drop, batch: Number.isFinite(o.batch) ? o.batch : 100, emptyAsNull: o.nulls, transaction: o.tx });
    },
    mono: true,
    sample: SAMPLE_CSV,
    downloadName: (o) => `${o.table || 'table'}.sql`,
    inputLabel: 'CSV',
    outputLabel: 'SQL',
  }),
  'json-to-sql': textTool({
    options: [
      { key: 'table', label: 'Table name', type: 'text', default: 'users', width: 'sm' },
      { key: 'dialect', label: 'SQL dialect', type: 'select', options: DIALECTS, default: 'postgres' },
      { key: 'batch', label: 'Rows per INSERT', type: 'number', default: 100, min: 1, width: 'sm' },
      { key: 'flatten', label: 'Flatten nested objects into columns', type: 'checkbox', default: true },
      { key: 'create', label: 'CREATE TABLE', type: 'checkbox', default: true },
      { key: 'drop', label: 'DROP TABLE first', type: 'checkbox', default: false },
      { key: 'tx', label: 'Wrap in transaction', type: 'checkbox', default: false },
    ],
    transform: (s, o) => {
      if (!s.trim()) return '';
      const t = jsonToRows(json(s), { flatten: o.flatten, sep: '_', arrays: 'json', missing: null });
      return toSql(t, { table: o.table, dialect: o.dialect as Dialect, create: o.create, drop: o.drop, batch: Number.isFinite(o.batch) ? o.batch : 100, transaction: o.tx, emptyAsNull: false });
    },
    mono: true,
    sample: SAMPLE_ARR,
    downloadName: (o) => `${o.table || 'table'}.sql`,
    inputLabel: 'JSON',
    outputLabel: 'SQL',
  }),
});
