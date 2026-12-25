/** Conversions between JSON values and tables, YAML, XML, TOML and SQL. Libraries load lazily. */
import { flatten, toJson, typeOf } from './_json';
import { inferType, toNumber, isNumType, type ColType } from './_csvcore';

// --- JSON -> table ----------------------------------------------------------------
export interface RowsOpts {
  flatten?: boolean;
  sep?: string;
  arrays?: 'join' | 'json' | 'index';
  joinWith?: string;
  /** Value for missing keys (default ''). */
  missing?: unknown;
}
/** Turn (almost) any JSON value into a table. */
export function jsonToRows(value: unknown, o: RowsOpts = {}): { headers: string[]; rows: unknown[][] } {
  let items: unknown[];
  if (Array.isArray(value)) items = value;
  else if (value && typeof value === 'object') {
    const vals = Object.values(value as object);
    // object of objects (e.g. keyed by id) -> rows with a key column
    if (vals.length && vals.every((v) => v && typeof v === 'object' && !Array.isArray(v))) {
      items = Object.entries(value as object).map(([k, v]) => ({ _key: k, ...(v as object) }));
    } else {
      // look for the first array of objects inside (e.g. { data: [...] })
      const arr = Object.values(value as object).find((v) => Array.isArray(v) && v.length && v.every((x) => x && typeof x === 'object'));
      items = arr ? (arr as unknown[]) : [value];
    }
  } else items = [value];

  if (items.length && items.every((r) => Array.isArray(r))) {
    const width = Math.max(...(items as unknown[][]).map((r) => r.length));
    return { headers: Array.from({ length: width }, (_, i) => `col${i + 1}`), rows: (items as unknown[][]).map((r) => Array.from({ length: width }, (_, i) => cellOf(r[i], o))) };
  }
  const flat = items.map((it) => {
    if (it === null || typeof it !== 'object') return { value: it };
    if (o.flatten === false) return it as Record<string, unknown>;
    return flatten(it, { sep: o.sep ?? '.', arrays: o.arrays === 'index' ? 'index' : 'keep' });
  });
  const headers: string[] = [];
  const seen = new Set<string>();
  for (const r of flat)
    for (const k of Object.keys(r))
      if (!seen.has(k)) {
        seen.add(k);
        headers.push(k);
      }
  const rows = flat.map((r) => headers.map((hh) => cellOf((r as any)[hh], o)));
  return { headers, rows };
}
function cellOf(v: unknown, o: RowsOpts): unknown {
  if (v === undefined) return 'missing' in o ? o.missing : '';
  if (Array.isArray(v)) {
    if (o.arrays === 'json') return toJson(v);
    if (v.every((x) => x === null || typeof x !== 'object')) return v.join(o.joinWith ?? '; ');
    return toJson(v);
  }
  if (v && typeof v === 'object') return toJson(v);
  return v;
}

// --- YAML -------------------------------------------------------------------------
export async function toYaml(v: unknown, indent = 2, o: { sortKeys?: boolean; flowLevel?: number; lineWidth?: number } = {}): Promise<string> {
  const yaml = await import('js-yaml');
  const int = yaml.DUMP_SCHEMA.tags.find((t) => t.tagName === yaml.intCoreTag.tagName) as typeof yaml.intCoreTag;
  const schema = yaml.DUMP_SCHEMA.withTags({ ...int, identify: (x: unknown) => typeof x === 'bigint' || !!int.identify?.(x), represent: String });
  return yaml.dump(v, { schema, indent, sortKeys: o.sortKeys, flowLevel: o.flowLevel ?? -1, lineWidth: o.lineWidth ?? 120, noRefs: true, skipInvalid: true });
}
/** big: whole numbers too long for a JS number come back as BigInt (write the value with toJson). */
export async function fromYaml(text: string, multi = true, big = false): Promise<unknown> {
  const yaml = await import('js-yaml');
  const int = yaml.intCoreTag;
  const bigInt = { ...int, resolve: (s: string, explicit: boolean, tag: string) => (/^[-+]?\d{16,}$/.test(s) && !Number.isSafeInteger(Number(s)) ? BigInt(s) : int.resolve(s, explicit, tag)) };
  try {
    // The library reads << as an ordinary key unless it is told to merge.
    const schema = yaml.CORE_SCHEMA.withTags(yaml.mergeTag, big ? (bigInt as unknown as typeof int) : int);
    const docs = yaml.loadAll(text, { schema }).filter((d) => d !== undefined);
    if (multi && docs.length > 1) return docs;
    return docs[0] ?? null;
  } catch (e: any) {
    const m = e?.mark;
    const err = new Error(`${e?.reason ?? e?.message ?? e}${m ? ` (line ${m.line + 1}, column ${m.column + 1})` : ''}`) as Error & { line?: number; col?: number; pos?: number };
    if (m) {
      err.line = m.line + 1;
      err.col = m.column + 1;
      err.pos = m.position;
    }
    throw err;
  }
}

// --- XML --------------------------------------------------------------------------
export interface XmlOpts {
  attrPrefix?: string;
  textKey?: string;
  ignoreAttrs?: boolean;
  parseNumbers?: boolean;
  alwaysArray?: boolean;
  trim?: boolean;
}
export async function fromXml(text: string, o: XmlOpts = {}): Promise<unknown> {
  const { XMLParser, XMLValidator } = await import('fast-xml-parser');
  const v = XMLValidator.validate(text, { allowBooleanAttributes: true });
  if (v !== true) {
    const err = v.err;
    const e = new Error(`${err.msg} (line ${err.line}, column ${err.col})`) as Error & { line?: number; col?: number };
    e.line = err.line;
    e.col = err.col;
    throw e;
  }
  const parser = new XMLParser({
    ignoreAttributes: !!o.ignoreAttrs,
    attributeNamePrefix: o.attrPrefix ?? '@_',
    textNodeName: o.textKey ?? '#text',
    parseTagValue: o.parseNumbers !== false,
    parseAttributeValue: o.parseNumbers !== false,
    numberParseOptions: { hex: true, leadingZeros: false, skipLike: /^\+/ }, // 001001 and +91... stay text
    trimValues: o.trim !== false,
    allowBooleanAttributes: true,
    ignoreDeclaration: true,
    ignorePiTags: true,
    ...(o.alwaysArray ? { isArray: (_name: string, _jpath: unknown, _isLeaf: boolean, isAttr: boolean) => !isAttr } : {}),
  } as any);
  return parser.parse(text);
}
export async function toXml(v: unknown, o: { root?: string; indent?: number; attrPrefix?: string; textKey?: string; declaration?: boolean } = {}): Promise<string> {
  const { XMLBuilder } = await import('fast-xml-parser');
  const b = new XMLBuilder({
    ignoreAttributes: false,
    attributeNamePrefix: o.attrPrefix ?? '@_',
    textNodeName: o.textKey ?? '#text',
    format: (o.indent ?? 2) > 0,
    indentBy: ' '.repeat(o.indent ?? 2),
    suppressEmptyNode: true,
  });
  const safe = sanitizeXmlNames(v);
  let body: unknown;
  if (safe && typeof safe === 'object' && !Array.isArray(safe) && Object.keys(safe as object).filter((k) => !k.startsWith(o.attrPrefix ?? '@_')).length === 1 && !o.root) body = safe;
  else body = { [o.root || 'root']: Array.isArray(safe) ? { item: safe } : safe };
  const xml = b.build(body) as string;
  return (o.declaration !== false ? '<?xml version="1.0" encoding="UTF-8"?>\n' : '') + xml.trim() + '\n';
}
function sanitizeXmlNames(v: unknown): unknown {
  if (Array.isArray(v)) return v.map((x) => (Array.isArray(x) ? { item: sanitizeXmlNames(x) } : sanitizeXmlNames(x)));
  if (v && typeof v === 'object') {
    const o: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(v)) {
      let name = k.startsWith('@_') || k === '#text' ? k : k.replace(/[^A-Za-z0-9_.:-]/g, '_');
      if (!name.startsWith('@_') && name !== '#text' && !/^[A-Za-z_]/.test(name)) name = '_' + name;
      o[name] = sanitizeXmlNames(val);
    }
    return o;
  }
  return v;
}

// --- TOML -------------------------------------------------------------------------
export async function fromToml(text: string): Promise<unknown> {
  const toml = await import('smol-toml');
  try {
    return tomlPlain(toml.parse(text, { integersAsBigInt: 'asNeeded' }));
  } catch (e: any) {
    const err = new Error(String(e?.message ?? e).split('\n')[0]) as Error & { line?: number; col?: number };
    if (e?.line) {
      err.line = e.line;
      err.col = e.column;
    }
    throw err;
  }
}
function tomlPlain(v: any): unknown {
  if (v instanceof Date) return v.toISOString();
  if (Array.isArray(v)) return v.map(tomlPlain);
  if (v && typeof v === 'object') {
    if (typeof v.toISOString === 'function') return v.toISOString();
    const o: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v)) o[k] = tomlPlain(x);
    return o;
  }
  return v;
}
export async function toToml(v: unknown): Promise<string> {
  const toml = await import('smol-toml');
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('TOML needs an object at the top level (e.g. { "items": [...] }).');
  const clean = (x: unknown): unknown => {
    if (x === null) throw new Error('TOML has no null value. Remove null fields or replace them with "" first.');
    if (typeof x === 'bigint' && x !== BigInt.asIntN(64, x)) throw new Error(`TOML has no whole number as large as ${x}. Put it in quotes first.`);
    if (Array.isArray(x)) return x.map(clean);
    if (x && typeof x === 'object') {
      const o: Record<string, unknown> = {};
      for (const [k, val] of Object.entries(x)) o[k] = clean(val);
      return o;
    }
    return x;
  };
  return toml.stringify(clean(v) as Record<string, unknown>).trimEnd() + '\n';
}

// --- SQL --------------------------------------------------------------------------
export type Dialect = 'mysql' | 'postgres' | 'sqlite' | 'sqlserver' | 'oracle';
export const DIALECTS = [
  { value: 'mysql', label: 'MySQL / MariaDB' },
  { value: 'postgres', label: 'PostgreSQL' },
  { value: 'sqlite', label: 'SQLite' },
  { value: 'sqlserver', label: 'SQL Server' },
  { value: 'oracle', label: 'Oracle' },
];
export interface SqlOpts {
  table: string;
  dialect: Dialect;
  create?: boolean;
  drop?: boolean;
  batch?: number;
  emptyAsNull?: boolean;
  typed?: boolean;
  transaction?: boolean;
}
export function quoteIdent(name: string, d: Dialect) {
  if (d === 'mysql') return '`' + name.replace(/`/g, '``') + '`';
  if (d === 'sqlserver') return '[' + name.replace(/]/g, ']]') + ']';
  return '"' + name.replace(/"/g, '""') + '"';
}
type SqlColType = ColType | 'datetime' | 'datetimetz';
const isTime = (t: SqlColType) => t === 'datetime' || t === 'datetimetz';
/** Column type for SQL: dates need the ISO order, times need a type that keeps them, huge numbers do not fit BIGINT. */
function sqlColType(vals: string[], d: Dialect): SqlColType {
  const t = inferType(vals);
  const filled = vals.filter((v) => v.trim());
  if (isNumType(t)) return filled.some((v) => Number.isNaN(toNumber(v)) || (t === 'integer' && v.replace(/\D/g, '').length > 18)) ? 'text' : t;
  if (t !== 'date') return t;
  if (!filled.every((v) => /^\d{4}-\d\d-\d\d([ T]|$)/.test(v))) return 'text';
  if (!filled.some((v) => v.includes(':'))) return t;
  const zones = filled.filter((v) => /(Z|[+-]\d\d:?\d\d)$/.test(v.slice(10)));
  if (!zones.length) return 'datetime';
  return d === 'mysql' && !zones.every((v) => v.endsWith('Z')) ? 'text' : 'datetimetz';
}
function sqlType(t: SqlColType, d: Dialect, maxLen: number): string {
  switch (t) {
    case 'integer':
      return d === 'oracle' ? 'NUMBER(19)' : maxLen > 9 ? 'BIGINT' : 'INTEGER';
    case 'number':
      return d === 'oracle' ? 'NUMBER' : d === 'postgres' ? 'NUMERIC' : d === 'sqlite' ? 'REAL' : 'DECIMAL(18,6)';
    case 'boolean':
      return d === 'mysql' ? 'TINYINT(1)' : d === 'sqlserver' ? 'BIT' : d === 'oracle' ? 'NUMBER(1)' : 'BOOLEAN';
    case 'date':
      return d === 'sqlite' ? 'TEXT' : 'DATE';
    case 'datetime':
      return d === 'sqlite' ? 'TEXT' : d === 'sqlserver' ? 'DATETIME2' : d === 'mysql' ? 'DATETIME' : 'TIMESTAMP';
    case 'datetimetz':
      return d === 'sqlite' ? 'TEXT' : d === 'sqlserver' ? 'DATETIMEOFFSET' : d === 'mysql' ? 'DATETIME' : d === 'postgres' ? 'TIMESTAMPTZ' : 'TIMESTAMP WITH TIME ZONE';
    default: {
      const n = Math.max(1, Math.min(4000, Math.ceil((maxLen || 1) * 1.5 / 10) * 10));
      if (d === 'sqlite') return 'TEXT';
      if (d === 'oracle') return `VARCHAR2(${n})`;
      if (d === 'sqlserver') return maxLen > 4000 ? 'NVARCHAR(MAX)' : `NVARCHAR(${Math.max(n, 50)})`;
      if (d === 'postgres') return maxLen > 255 ? 'TEXT' : `VARCHAR(${Math.max(n, 50)})`;
      return maxLen > 255 ? 'TEXT' : `VARCHAR(${Math.max(n, 50)})`;
    }
  }
}
function sqlValue(v: unknown, t: SqlColType, d: Dialect, o: SqlOpts): string {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : 'NULL';
  if (typeof v === 'boolean') return d === 'postgres' || d === 'sqlite' ? (v ? 'TRUE' : 'FALSE') : v ? '1' : '0';
  if (typeof v === 'object') v = toJson(v);
  const s = String(v);
  // An empty text fits only a text column: databases refuse '' as a number or a date.
  if (s === '' && (o.emptyAsNull || (o.typed !== false && t !== 'text' && t !== 'empty'))) return 'NULL';
  if (o.typed !== false) {
    if ((t === 'integer' || t === 'number') && s.trim() !== '') {
      const n = toNumber(s);
      if (Number.isFinite(n)) return /^[+-]?\d{16,}$/.test(s.trim()) ? s.trim() : String(n);
    }
    // MySQL has no time zone in DATETIME and refuses the Z at the end. Oracle wants typed literals.
    if (isTime(t) && d === 'mysql') v = s.replace(/^(\S+)T/, '$1 ').replace(/Z$/, '');
    if (d === 'oracle' && t === 'date' && s) return `DATE '${s}'`;
    if (d === 'oracle' && isTime(t) && s) return `TIMESTAMP '${s.replace('T', ' ').replace(/( \d{1,2}:\d{2})(?!:|\d)/, '$1:00').replace(/Z$/, ' +00:00')}'`;
    if (t === 'boolean') {
      const b = /^(true|yes|1)$/i.test(s.trim());
      return d === 'postgres' || d === 'sqlite' ? (b ? 'TRUE' : 'FALSE') : b ? '1' : '0';
    }
  }
  const esc = String(v).replace(/'/g, "''");
  const lit = d === 'mysql' ? esc.replace(/\\/g, '\\\\') : esc;
  return (d === 'sqlserver' ? "N'" : "'") + lit + "'";
}
export function toSql(t: { headers: string[]; rows: unknown[][] }, o: SqlOpts): string {
  const d = o.dialect;
  const table = quoteIdent(o.table || 'my_table', d);
  const types: SqlColType[] = t.headers.map((_, j) => {
    const vals = t.rows.map((r) => {
      const v = r[j];
      return v === null || v === undefined ? '' : typeof v === 'object' ? toJson(v) : String(v);
    });
    return o.typed === false ? 'text' : sqlColType(vals, d);
  });
  const maxLen = t.headers.map((_, j) => t.rows.reduce<number>((m, r) => Math.max(m, String(r[j] ?? '').length), 0));
  const out: string[] = [];
  if (o.transaction) out.push(d === 'sqlserver' ? 'BEGIN TRANSACTION;' : d === 'oracle' ? '' : 'BEGIN;');
  if (o.drop) out.push(d === 'oracle' ? `DROP TABLE ${table};` : `DROP TABLE IF EXISTS ${table};`);
  if (o.create) {
    const colsDef = t.headers.map((hh, j) => `  ${quoteIdent(hh, d)} ${sqlType(types[j], d, maxLen[j])}`);
    out.push(`CREATE TABLE ${table} (\n${colsDef.join(',\n')}\n);`);
  }
  if (out.length) out.push('');
  const colList = t.headers.map((hh) => quoteIdent(hh, d)).join(', ');
  const batch = Math.max(1, o.batch ?? 100);
  if (d === 'oracle' && batch > 1) {
    for (let i = 0; i < t.rows.length; i += batch) {
      const chunk = t.rows.slice(i, i + batch);
      out.push('INSERT ALL');
      for (const r of chunk) out.push(`  INTO ${table} (${colList}) VALUES (${r.map((v, j) => sqlValue(v, types[j], d, o)).join(', ')})`);
      out.push('SELECT 1 FROM DUAL;');
    }
  } else {
    for (let i = 0; i < t.rows.length; i += batch) {
      const chunk = t.rows.slice(i, i + batch);
      const values = chunk.map((r) => `(${t.headers.map((_, j) => sqlValue(r[j], types[j], d, o)).join(', ')})`);
      out.push(`INSERT INTO ${table} (${colList}) VALUES\n  ${values.join(',\n  ')};`);
    }
  }
  if (o.transaction && d !== 'oracle') out.push('COMMIT;');
  return out.join('\n') + '\n';
}

export { typeOf };
