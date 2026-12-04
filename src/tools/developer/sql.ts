// SQL tools: formatter, minifier, INSERT generator and IN-clause builder.
import { textTool, tools, type OptionValues } from '../../lib/factories';
import './_dev';

// ---------------------------------------------------------------------------
// Formatter
// ---------------------------------------------------------------------------
const DIALECTS = [
  { value: 'sql', label: 'Standard SQL' },
  { value: 'postgresql', label: 'PostgreSQL' },
  { value: 'mysql', label: 'MySQL' },
  { value: 'mariadb', label: 'MariaDB' },
  { value: 'sqlite', label: 'SQLite' },
  { value: 'transactsql', label: 'SQL Server (T-SQL)' },
  { value: 'plsql', label: 'Oracle PL/SQL' },
  { value: 'bigquery', label: 'Google BigQuery' },
  { value: 'snowflake', label: 'Snowflake' },
  { value: 'redshift', label: 'Amazon Redshift' },
  { value: 'spark', label: 'Spark SQL' },
  { value: 'duckdb', label: 'DuckDB' },
  { value: 'clickhouse', label: 'ClickHouse' },
  { value: 'trino', label: 'Trino / Presto' },
  { value: 'hive', label: 'Hive' },
  { value: 'db2', label: 'IBM Db2' },
  { value: 'tidb', label: 'TiDB' },
  { value: 'singlestoredb', label: 'SingleStore' },
  { value: 'n1ql', label: 'Couchbase N1QL' },
];

const formatter = textTool({
  options: [
    { key: 'language', label: 'Dialect', type: 'select', options: DIALECTS, default: 'sql' },
    { key: 'keywordCase', label: 'Keywords', type: 'select', options: [{ value: 'upper', label: 'UPPERCASE' }, { value: 'lower', label: 'lowercase' }, { value: 'preserve', label: 'Keep as typed' }], default: 'upper' },
    { key: 'indent', label: 'Indent', type: 'select', options: [{ value: '2', label: '2 spaces' }, { value: '4', label: '4 spaces' }, { value: 'tab', label: 'Tabs' }], default: '2' },
    { key: 'indentStyle', label: 'Style', type: 'select', options: [{ value: 'standard', label: 'Standard' }, { value: 'tabularLeft', label: 'Tabular, left' }, { value: 'tabularRight', label: 'Tabular, right' }], default: 'standard' },
    { key: 'logicalOperatorNewline', label: 'AND / OR', type: 'select', options: [{ value: 'before', label: 'At line start' }, { value: 'after', label: 'At line end' }], default: 'before' },
    { key: 'linesBetweenQueries', label: 'Blank lines between queries', type: 'number', default: 1, min: 0, max: 5 },
    { key: 'denseOperators', label: 'Dense operators (a=b)', type: 'checkbox' },
  ],
  transform: async (s, o) => {
    if (!s.trim()) return '';
    const { format } = await import('sql-formatter');
    try {
      return format(s, {
        language: o.language,
        keywordCase: o.keywordCase,
        tabWidth: o.indent === '4' ? 4 : 2,
        useTabs: o.indent === 'tab',
        indentStyle: o.indentStyle,
        logicalOperatorNewline: o.logicalOperatorNewline,
        linesBetweenQueries: Number.isFinite(o.linesBetweenQueries) ? o.linesBetweenQueries : 1,
        denseOperators: o.denseOperators,
      } as any);
    } catch (e: any) {
      throw new Error(`Could not format this SQL: ${String(e?.message ?? e).split('\n')[0]}. Check the dialect and syntax.`);
    }
  },
  initial: "select u.id, u.name, count(o.id) as orders, sum(o.total) as revenue from users u left join orders o on o.user_id = u.id and o.status in ('paid','shipped') where u.created_at >= '2026-01-01' and u.country = 'IN' group by u.id, u.name having count(o.id) > 2 order by revenue desc limit 20;",
  sample: "with recent as (select * from events where ts > now() - interval '7 days') select type, count(*) from recent group by type; update users set active=false where last_login < '2025-01-01';",
  mono: true,
  swap: true,
  downloadName: 'query.sql',
});

// ---------------------------------------------------------------------------
// Minifier
// ---------------------------------------------------------------------------
export function minifySql(src: string, o: { keepComments?: boolean; hash?: boolean; backslash?: boolean; perLine?: boolean }): string {
  let out = '';
  let i = 0;
  let pendingSpace = false;
  const n = src.length;
  const emit = (t: string) => {
    if (pendingSpace && out && !/[\s(,;=]$/.test(out) && !/^[),;=]/.test(t)) out += ' ';
    pendingSpace = false;
    out += t;
  };
  while (i < n) {
    const c = src[i];
    const c2 = src.slice(i, i + 2);
    // Strings and quoted identifiers
    if (c === "'" || c === '"' || c === '`') {
      let j = i + 1;
      while (j < n) {
        if (o.backslash && src[j] === '\\') {
          j += 2;
          continue;
        }
        if (src[j] === c) {
          if (src[j + 1] === c) {
            j += 2;
            continue;
          }
          break;
        }
        j++;
      }
      emit(src.slice(i, j + 1));
      i = j + 1;
      continue;
    }
    if (c === '[' && /^\[[^\]\n]*\]/.test(src.slice(i))) {
      const m = /^\[[^\]\n]*\]/.exec(src.slice(i))!;
      emit(m[0]);
      i += m[0].length;
      continue;
    }
    if (c === '$') {
      const m = /^\$([A-Za-z_]\w*)?\$/.exec(src.slice(i));
      if (m) {
        const end = src.indexOf(m[0], i + m[0].length);
        const stop = end < 0 ? n : end + m[0].length;
        emit(src.slice(i, stop));
        i = stop;
        continue;
      }
    }
    // Comments
    if (c2 === '--' || (o.hash && c === '#')) {
      const end = src.indexOf('\n', i);
      const stop = end < 0 ? n : end;
      if (o.keepComments) {
        emit(src.slice(i, stop).trimEnd());
        out += '\n';
        pendingSpace = false;
      } else pendingSpace = true;
      i = stop;
      continue;
    }
    if (c2 === '/*') {
      const end = src.indexOf('*/', i + 2);
      const stop = end < 0 ? n : end + 2;
      const body = src.slice(i, stop);
      if (o.keepComments || body.startsWith('/*!') || body.startsWith('/*+')) emit(body);
      else pendingSpace = true;
      i = stop;
      continue;
    }
    if (/\s/.test(c)) {
      pendingSpace = true;
      i++;
      continue;
    }
    if (c === ';') {
      out = out.replace(/ $/, '');
      out += ';';
      if (o.perLine) out += '\n';
      pendingSpace = !o.perLine;
      i++;
      continue;
    }
    if (c === ',' || c === ')' || c === '(' || c === '=') {
      out = out.replace(/ $/, '');
      out += c;
      pendingSpace = false;
      i++;
      while (i < n && /[ \t\r\n]/.test(src[i])) i++;
      continue;
    }
    emit(c);
    i++;
  }
  return out.replace(/[ \t]+\n/g, '\n').trim();
}

const minifier = textTool({
  options: [
    { key: 'keepComments', label: 'Keep comments', type: 'checkbox' },
    { key: 'perLine', label: 'One statement per line', type: 'checkbox', default: true },
    { key: 'hash', label: '# starts a comment (MySQL)', type: 'checkbox' },
    { key: 'backslash', label: 'Backslash escapes in strings (MySQL)', type: 'checkbox' },
  ],
  transform: (s, o) => minifySql(s, o),
  initial: `-- Top customers this year
SELECT
  u.id,
  u.name,          /* display name */
  SUM(o.total) AS revenue
FROM users AS u
JOIN orders AS o ON o.user_id = u.id
WHERE o.created_at >= '2026-01-01'
  AND u.note <> 'it''s  -- not a comment'
GROUP BY u.id, u.name
ORDER BY revenue DESC;

DELETE FROM sessions WHERE expires_at < NOW();`,
  mono: true,
  swap: true,
  downloadName: 'query.min.sql',
  stats: (i, o) => [
    { label: 'Original', value: `${i.length.toLocaleString('en-US')} chars` },
    { label: 'Minified', value: `${o.length.toLocaleString('en-US')} chars` },
    { label: 'Saved', value: i.length ? `${Math.max(0, Math.round((1 - o.length / i.length) * 100))}%` : '—' },
  ],
});

// ---------------------------------------------------------------------------
// INSERT generator
// ---------------------------------------------------------------------------
type Dialect = 'postgresql' | 'mysql' | 'sqlite' | 'sqlserver' | 'oracle';
const qid = (name: string, d: Dialect, quote: boolean) => {
  if (!quote && /^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) return name;
  if (d === 'mysql') return '`' + name.replace(/`/g, '``') + '`';
  if (d === 'sqlserver') return '[' + name.replace(/]/g, ']]') + ']';
  return '"' + name.replace(/"/g, '""') + '"';
};

type Cell = string | number | boolean | null;
function literal(v: Cell, d: Dialect): string {
  if (v === null) return 'NULL';
  if (typeof v === 'number') return String(v);
  if (typeof v === 'boolean') return d === 'postgresql' || d === 'mysql' ? (v ? 'TRUE' : 'FALSE') : v ? '1' : '0';
  let s = v.replace(/'/g, "''");
  if (d === 'mysql') s = s.replace(/\\/g, '\\\\');
  return (d === 'sqlserver' && /[^\x00-\x7f]/.test(v) ? 'N' : '') + `'${s}'`;
}

function inferType(values: Cell[], d: Dialect): string {
  const vals = values.filter((v) => v !== null);
  if (!vals.length) return d === 'oracle' ? 'VARCHAR2(255)' : d === 'sqlite' ? 'TEXT' : 'VARCHAR(255)';
  if (vals.every((v) => typeof v === 'boolean')) return { postgresql: 'BOOLEAN', mysql: 'BOOLEAN', sqlite: 'INTEGER', sqlserver: 'BIT', oracle: 'NUMBER(1)' }[d];
  if (vals.every((v) => typeof v === 'number' && Number.isInteger(v))) {
    const big = vals.some((v) => Math.abs(v as number) > 2147483647);
    return d === 'oracle' ? 'NUMBER(19)' : d === 'sqlite' ? 'INTEGER' : big ? 'BIGINT' : 'INTEGER';
  }
  if (vals.every((v) => typeof v === 'number')) return d === 'oracle' ? 'NUMBER' : d === 'sqlite' ? 'REAL' : d === 'postgresql' ? 'NUMERIC' : 'DECIMAL(18,6)';
  const strs = vals.map(String);
  if (strs.every((s) => /^\d{4}-\d{2}-\d{2}$/.test(s))) return d === 'sqlite' ? 'TEXT' : 'DATE';
  if (strs.every((s) => /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/.test(s))) return { postgresql: 'TIMESTAMP', mysql: 'DATETIME', sqlite: 'TEXT', sqlserver: 'DATETIME2', oracle: 'TIMESTAMP' }[d];
  const max = Math.max(...strs.map((s) => s.length));
  if (d === 'sqlite') return 'TEXT';
  if (max > 4000) return { postgresql: 'TEXT', mysql: 'TEXT', sqlite: 'TEXT', sqlserver: 'NVARCHAR(MAX)', oracle: 'CLOB' }[d];
  const n = Math.max(16, 2 ** Math.ceil(Math.log2(Math.max(1, max))));
  return d === 'oracle' ? `VARCHAR2(${n})` : d === 'sqlserver' ? `NVARCHAR(${n})` : `VARCHAR(${n})`;
}

async function parseInput(s: string, o: OptionValues): Promise<{ cols: string[]; rows: Cell[][] }> {
  const t = s.trim();
  const convert = (raw: unknown): Cell => {
    if (raw === null || raw === undefined) return null;
    if (typeof raw === 'number' || typeof raw === 'boolean') return raw;
    if (typeof raw === 'object') return JSON.stringify(raw);
    const v = String(raw);
    if (v === '' && o.emptyNull) return null;
    if (o.nullWord && /^null$/i.test(v)) return null;
    if (o.detect) {
      if (/^-?(0|[1-9]\d*)(\.\d+)?$/.test(v) && v.length < 16) return Number(v);
      if (/^(true|false)$/i.test(v)) return v.toLowerCase() === 'true';
    }
    return v;
  };
  if (t.startsWith('[') || t.startsWith('{')) {
    let data: any;
    try {
      data = JSON.parse(t);
    } catch (e: any) {
      throw new Error(`Invalid JSON: ${e.message}`);
    }
    if (!Array.isArray(data)) data = [data];
    if (!data.length) throw new Error('The JSON array is empty.');
    if (data.every((r: any) => Array.isArray(r))) {
      const [head, ...rest] = data;
      return { cols: head.map(String), rows: rest.map((r: any[]) => r.map((x) => (typeof x === 'string' ? convert(x) : convert(x)))) };
    }
    const cols: string[] = [];
    for (const r of data) if (r && typeof r === 'object') for (const k of Object.keys(r)) if (!cols.includes(k)) cols.push(k);
    return { cols, rows: data.map((r: any) => cols.map((c) => (r?.[c] === undefined ? null : typeof r[c] === 'string' ? convert(r[c]) : convert(r[c])))) };
  }
  const Papa = (await import('papaparse')).default;
  const res = Papa.parse<string[]>(t, { skipEmptyLines: true, delimiter: o.delimiter === 'auto' ? '' : o.delimiter === 'tab' ? '\t' : o.delimiter });
  if (!res.data.length) throw new Error('No rows found.');
  let rows = res.data;
  let cols: string[];
  if (o.header) {
    cols = rows[0].map((c, i) => c.trim() || `column_${i + 1}`);
    rows = rows.slice(1);
  } else cols = rows[0].map((_, i) => `column_${i + 1}`);
  return { cols, rows: rows.map((r) => cols.map((_, i) => convert(r[i] ?? ''))) };
}

const insertGen = textTool({
  options: [
    { key: 'table', label: 'Table name', type: 'text', default: 'customers', mono: true },
    { key: 'dialect', label: 'Database', type: 'select', options: [{ value: 'postgresql', label: 'PostgreSQL' }, { value: 'mysql', label: 'MySQL / MariaDB' }, { value: 'sqlite', label: 'SQLite' }, { value: 'sqlserver', label: 'SQL Server' }, { value: 'oracle', label: 'Oracle' }], default: 'postgresql' },
    { key: 'batch', label: 'Rows per INSERT', type: 'number', default: 100, min: 1, max: 1000, hint: '1 = one statement per row' },
    { key: 'create', label: 'Add CREATE TABLE', type: 'checkbox', default: true },
    { key: 'quote', label: 'Always quote names', type: 'checkbox' },
    { key: 'header', label: 'First row is header (CSV)', type: 'checkbox', default: true },
    { key: 'delimiter', label: 'CSV delimiter', type: 'select', options: [{ value: 'auto', label: 'Auto-detect' }, { value: ',', label: 'Comma' }, { value: ';', label: 'Semicolon' }, { value: 'tab', label: 'Tab' }, { value: '|', label: 'Pipe' }], default: 'auto' },
    { key: 'detect', label: 'Numbers & booleans unquoted', type: 'checkbox', default: true },
    { key: 'emptyNull', label: 'Empty cells as NULL', type: 'checkbox', default: true },
    { key: 'nullWord', label: '"null" text as NULL', type: 'checkbox', default: true },
    { key: 'transaction', label: 'Wrap in a transaction', type: 'checkbox' },
  ],
  transform: async (s, o) => {
    if (!s.trim()) return '';
    const d = o.dialect as Dialect;
    const { cols, rows } = await parseInput(s, o);
    if (!cols.length) throw new Error('No columns found.');
    const table = String(o.table).trim() || 'my_table';
    const tname = table.split('.').map((p) => qid(p, d, o.quote)).join('.');
    const colList = cols.map((c) => qid(c, d, o.quote)).join(', ');
    const parts: string[] = [];
    if (o.create) {
      const defs = cols.map((c, i) => `  ${qid(c, d, o.quote)} ${inferType(rows.map((r) => r[i]), d)}`);
      parts.push(`CREATE TABLE ${tname} (\n${defs.join(',\n')}\n);`);
    }
    const batch = d === 'oracle' ? 1 : Math.min(d === 'sqlserver' ? 1000 : 100000, Math.max(1, Number.isFinite(o.batch) ? Math.floor(o.batch) : 100));
    for (let i = 0; i < rows.length; i += batch) {
      const chunk = rows.slice(i, i + batch).map((r) => `(${r.map((v) => literal(v, d)).join(', ')})`);
      parts.push(chunk.length === 1 ? `INSERT INTO ${tname} (${colList}) VALUES ${chunk[0]};` : `INSERT INTO ${tname} (${colList}) VALUES\n  ${chunk.join(',\n  ')};`);
    }
    if (o.transaction) {
      const [b, c] = d === 'sqlserver' ? ['BEGIN TRANSACTION;', 'COMMIT;'] : d === 'oracle' ? ['', 'COMMIT;'] : d === 'mysql' ? ['START TRANSACTION;', 'COMMIT;'] : ['BEGIN;', 'COMMIT;'];
      if (b) parts.unshift(b);
      parts.push(c);
    }
    return parts.join('\n\n');
  },
  initial: `id,name,email,city,signup_date,active,balance
1,Asha Rao,asha@example.com,Bengaluru,2026-01-14,true,1520.50
2,Ben O'Neil,ben@example.com,Dublin,2026-02-02,false,0
3,Chen Wei,,Singapore,2026-03-21,true,87.25`,
  sample: '[{"sku":"A-100","title":"Notebook","price":3.5,"tags":["paper"]},{"sku":"B-200","title":"Pen \\"Gel\\"","price":1.25,"tags":null}]',
  mono: true,
  inputLabel: 'CSV, TSV or JSON',
  outputLabel: 'SQL',
  downloadName: (o) => `${String(o.table || 'insert').replace(/[^\w.-]/g, '_')}.sql`,
  acceptFile: '.csv,.tsv,.txt,.json,text/csv,application/json',
});

// ---------------------------------------------------------------------------
// IN clause
// ---------------------------------------------------------------------------
const inClause = textTool({
  options: [
    { key: 'column', label: 'Column (optional)', type: 'text', default: 'user_id', mono: true, placeholder: 'e.g. id' },
    { key: 'quote', label: 'Quote values', type: 'select', options: [{ value: 'auto', label: 'Auto (numbers unquoted)' }, { value: 'single', label: "Single quotes 'a'" }, { value: 'double', label: 'Double quotes "a"' }, { value: 'none', label: 'No quotes' }], default: 'auto' },
    { key: 'split', label: 'Split input on', type: 'select', options: [{ value: 'auto', label: 'New lines, commas, tabs' }, { value: 'line', label: 'New lines only' }], default: 'auto' },
    { key: 'dedupe', label: 'Remove duplicates', type: 'checkbox', default: true },
    { key: 'sort', label: 'Sort', type: 'checkbox' },
    { key: 'not', label: 'NOT IN', type: 'checkbox' },
    { key: 'perLine', label: 'Values per line (0 = one line)', type: 'number', default: 0, min: 0 },
    { key: 'chunk', label: 'Max values per IN (0 = no limit)', type: 'number', default: 0, min: 0, hint: 'Oracle allows at most 1000' },
  ],
  transform: (s, o) => {
    let items = s.split(o.split === 'line' ? /\r?\n/ : /[\r\n,\t;]+/).map((x) => x.trim().replace(/^(['"])(.*)\1$/, '$2')).filter(Boolean);
    if (!items.length) return '';
    if (o.dedupe) items = [...new Set(items)];
    const allNum = items.every((x) => /^-?\d+(\.\d+)?$/.test(x));
    if (o.sort) items = [...items].sort(allNum ? (a, b) => Number(a) - Number(b) : (a, b) => a.localeCompare(b));
    const q = (x: string) => {
      if (o.quote === 'none' || (o.quote === 'auto' && allNum)) return x;
      if (o.quote === 'double') return `"${x.replace(/"/g, '""')}"`;
      return `'${x.replace(/'/g, "''")}'`;
    };
    const vals = items.map(q);
    const per = Number.isFinite(o.perLine) && o.perLine > 0 ? Math.floor(o.perLine) : 0;
    const fmtList = (list: string[]) => {
      if (!per) return `(${list.join(', ')})`;
      const lines: string[] = [];
      for (let i = 0; i < list.length; i += per) lines.push('  ' + list.slice(i, i + per).join(', '));
      return `(\n${lines.join(',\n')}\n)`;
    };
    const chunk = Number.isFinite(o.chunk) && o.chunk > 0 ? Math.floor(o.chunk) : 0;
    const col = String(o.column).trim();
    const kw = o.not ? 'NOT IN' : 'IN';
    const groups: string[][] = [];
    if (chunk) for (let i = 0; i < vals.length; i += chunk) groups.push(vals.slice(i, i + chunk));
    else groups.push(vals);
    if (!col) return groups.map(fmtList).join('\n');
    const clauses = groups.map((g) => `${col} ${kw} ${fmtList(g)}`);
    return clauses.length === 1 ? `WHERE ${clauses[0]}` : `WHERE (\n  ${clauses.join(o.not ? '\n  AND ' : '\n  OR ')}\n)`;
  },
  initial: '1042\n1043\n1050\n1043\n2001',
  sample: "apple\nbanana\nO'Brien\ncherry",
  mono: true,
  stats: (i) => [{ label: 'Values', value: i.split(/[\r\n,\t;]+/).filter((x) => x.trim()).length }],
});

export default tools({
  'sql-formatter': formatter,
  'sql-minifier': minifier,
  'sql-insert-generator': insertGen,
  'sql-in-clause': inClause,
});
