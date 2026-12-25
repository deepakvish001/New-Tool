// CREATE TABLE statements -> JSON Schema or TypeScript types.
import { textTool, type OptionSpec } from '../../lib/factories';
import type { ToolMount } from '../types';
import { pascal, camel, singular } from './_devx-infer';

interface Col {
  name: string;
  type: string;
  args: string[];
  array: boolean;
  unsigned: boolean;
  notNull: boolean;
  pk: boolean;
  unique: boolean;
  generated: boolean;
  def?: string;
  values?: string[];
  comment?: string;
  ref?: string;
}
interface Table {
  name: string;
  cols: Col[];
}
interface Tok {
  t: 'id' | 'qid' | 'str' | 'num' | 'p';
  v: string;
  line: number;
}

function lex(sql: string): Tok[] {
  const out: Tok[] = [];
  const re = /(\s+)|(--[^\n]*|#[^\n]*)|(\/\*[\s\S]*?\*\/)|'((?:[^'\\]|''|\\[\s\S])*)'|"((?:[^"]|"")*)"|`((?:[^`]|``)*)`|\[([^\]\n]+)\]|(\d+(?:\.\d+)?)|([\p{L}_$][\p{L}\p{N}_$]*)|(::|[\s\S])/uy;
  let line = 1;
  let m: RegExpExecArray | null;
  while (re.lastIndex < sql.length && (m = re.exec(sql))) {
    if (m[4] !== undefined) out.push({ t: 'str', v: m[4].replace(/''/g, "'"), line });
    else if (m[5] !== undefined) out.push({ t: 'qid', v: m[5].replace(/""/g, '"'), line });
    else if (m[6] !== undefined) out.push({ t: 'qid', v: m[6].replace(/``/g, '`'), line });
    else if (m[7] !== undefined) {
      // "[name]" is a SQL Server identifier, "[3]" is a PostgreSQL array size.
      if (/^\d+$/.test(m[7])) out.push({ t: 'p', v: '[', line }, { t: 'p', v: ']', line });
      else out.push({ t: 'qid', v: m[7], line });
    } else if (m[8] !== undefined) out.push({ t: 'num', v: m[8], line });
    else if (m[9] !== undefined) out.push({ t: 'id', v: m[9], line });
    else if (m[10] !== undefined) out.push({ t: 'p', v: m[10], line });
    line += m[0].split('\n').length - 1;
  }
  return out;
}

export function parseTables(sql: string): Table[] {
  const k = lex(sql);
  let i = 0;
  const up = (o = 0) => (k[i + o]?.t === 'id' ? k[i + o].v.toUpperCase() : k[i + o]?.t === 'p' ? k[i + o].v : '');
  const isName = (o = 0) => k[i + o]?.t === 'id' || k[i + o]?.t === 'qid';
  const fail = (msg: string): never => {
    throw new Error(`${msg} (line ${k[Math.min(i, k.length - 1)]?.line ?? 1}).`);
  };
  const parens = (): Tok[] => {
    // Assumes the current token is "(". Returns the inner tokens.
    let d = 0;
    const from = i + 1;
    for (; i < k.length; i++) {
      if (k[i].t !== 'p') continue;
      if (k[i].v === '(') d++;
      if (k[i].v === ')' && --d === 0) {
        i++;
        return k.slice(from, i - 1);
      }
    }
    i = k.length - 1;
    return fail('A closing ")" is missing');
  };
  const names = (t: Tok[]) => t.filter((x) => x.t === 'id' || x.t === 'qid').map((x) => x.v);
  /** CHECK (status IN ('a','b')) gives an enum. */
  const enumOf = (t: Tok[]): { col: string; values: string[] } | null => {
    const at = t.findIndex((x) => x.t === 'id' && x.v.toUpperCase() === 'IN');
    if (at < 1 || t.some((x) => x.t === 'id' && ['OR', 'AND', 'NOT'].includes(x.v.toUpperCase()))) return null;
    const values = t.slice(at).filter((x) => x.t === 'str').map((x) => x.v);
    const col = names(t.slice(0, at))[0];
    return values.length && col ? { col, values } : null;
  };

  const enums = new Map<string, string[]>();
  const tables: Table[] = [];
  while (i < k.length) {
    if (up() === 'CREATE' && up(1) === 'TYPE') {
      i += 2;
      let name = '';
      while (isName() && up() !== 'AS') {
        name = k[i++].v;
        if (up() === '.') i++;
      }
      if (up() === 'AS' && up(1) === 'ENUM' && up(2) === '(') {
        i += 2;
        enums.set(name.toLowerCase(), parens().filter((x) => x.t === 'str').map((x) => x.v));
      }
      continue;
    }
    if (up() !== 'CREATE') {
      i++;
      continue;
    }
    let j = 1;
    while (['TEMP', 'TEMPORARY', 'GLOBAL', 'LOCAL', 'UNLOGGED', 'OR', 'REPLACE', 'FOREIGN', 'EXTERNAL'].includes(up(j))) j++;
    if (up(j) !== 'TABLE') {
      i++;
      continue;
    }
    i += j + 1;
    if (up() === 'IF') i += 3;
    if (!isName()) fail('Expected a table name after CREATE TABLE');
    let name = k[i++].v;
    while (up() === '.') {
      i++;
      if (isName()) name = k[i++].v;
    }
    if (up() !== '(') fail(`Table "${name}" has no column list`);
    const body = parens();
    // Split on top-level commas.
    const items: Tok[][] = [[]];
    let d = 0;
    for (const t of body) {
      if (t.t === 'p' && t.v === '(') d++;
      if (t.t === 'p' && t.v === ')') d--;
      if (t.t === 'p' && t.v === ',' && !d) items.push([]);
      else items[items.length - 1].push(t);
    }
    const table: Table = { name, cols: [] };
    const later: (() => void)[] = [];
    const find = (n: string) => table.cols.find((c) => c.name.toLowerCase() === n.toLowerCase());
    for (const it of items) {
      if (!it.length) continue;
      let w = it[0].t === 'id' ? it[0].v.toUpperCase() : '';
      let rest = it;
      if (w === 'CONSTRAINT') {
        rest = it.slice(2);
        w = rest[0]?.t === 'id' ? rest[0].v.toUpperCase() : '';
      }
      const second = rest[1]?.v.toUpperCase();
      const inner = () => {
        const a = rest.findIndex((x) => x.t === 'p' && x.v === '(');
        const b = rest.findIndex((x) => x.t === 'p' && x.v === ')');
        return a < 0 ? [] : names(rest.slice(a + 1, b < 0 ? undefined : b));
      };
      if (w === 'PRIMARY' && second === 'KEY') {
        const cols = inner();
        later.push(() => cols.forEach((n) => { const c = find(n); if (c) c.pk = c.notNull = true; }));
        continue;
      }
      if (w === 'CHECK') {
        const e = enumOf(rest);
        if (e) later.push(() => { const c = find(e.col); if (c) c.values = e.values; });
        continue;
      }
      if (w === 'UNIQUE' && (second === '(' || second === 'KEY' || second === 'INDEX')) {
        const cols = inner();
        if (cols.length === 1) later.push(() => { const c = find(cols[0]); if (c) c.unique = true; });
        continue;
      }
      if ((w === 'FOREIGN' && second === 'KEY') || (['INDEX', 'KEY', 'FULLTEXT', 'SPATIAL'].includes(w) && rest.some((x) => x.v === '(') && (second === '(' || rest[2]?.v === '(' || second === 'KEY' || second === 'INDEX')) || w === 'EXCLUDE' || w === 'LIKE' || w === 'PERIOD') continue;
      if (it[0].t !== 'id' && it[0].t !== 'qid') continue;
      const c: Col = { name: it[0].v, type: '', args: [], array: false, unsigned: false, notNull: false, pk: false, unique: false, generated: false };
      let p = 1;
      const U = (o = 0) => (it[p + o]?.t === 'id' ? it[p + o].v.toUpperCase() : it[p + o]?.t === 'p' ? it[p + o].v : '');
      const STOP = new Set(['NOT', 'NULL', 'PRIMARY', 'UNIQUE', 'DEFAULT', 'CHECK', 'REFERENCES', 'CONSTRAINT', 'COLLATE', 'COMMENT', 'GENERATED', 'AS', 'AUTO_INCREMENT', 'AUTOINCREMENT', 'IDENTITY', 'ON', 'KEY', 'STORED', 'VIRTUAL', 'INVISIBLE']);
      const skipGroup = (): Tok[] => {
        let dd = 0;
        const from = p + 1;
        for (; p < it.length; p++) {
          if (it[p].t !== 'p') continue;
          if (it[p].v === '(') dd++;
          if (it[p].v === ')' && --dd === 0) return it.slice(from, p++);
        }
        return it.slice(from);
      };
      const type: string[] = [];
      while (p < it.length && !(it[p].t === 'id' && STOP.has(U()))) {
        if (U() === '(') {
          const a = skipGroup();
          if (/^(enum|set)$/i.test(type[0] ?? '')) c.values = a.filter((x) => x.t === 'str').map((x) => x.v);
          else if (!c.args.length) c.args = a.filter((x) => x.t === 'num' || x.t === 'id').map((x) => x.v);
          continue;
        }
        if (U() === '[' || U() === ']' || U() === 'ARRAY') c.array = true;
        else if (U() === 'UNSIGNED') c.unsigned = true;
        else if (U() === '.') type.length = 0;
        else if (U() === 'CHARACTER' && U(1) === 'SET') p++, (p += 1);
        else if (U() !== 'ZEROFILL' && U() !== 'SIGNED') type.push(it[p].v.toLowerCase());
        p++;
      }
      c.type = type.join(' ');
      if (enums.has(c.type)) c.values = enums.get(c.type);
      while (p < it.length) {
        const x = U();
        if (x === 'NOT' && U(1) === 'NULL') {
          c.notNull = true;
          p += 2;
        } else if (x === 'PRIMARY') {
          c.pk = c.notNull = true;
          p += 2;
        } else if (x === 'UNIQUE') {
          c.unique = true;
          p++;
        } else if (['AUTO_INCREMENT', 'AUTOINCREMENT', 'IDENTITY', 'GENERATED'].includes(x)) {
          c.generated = true;
          p++;
        } else if (x === 'DEFAULT') {
          p++;
          const from = p;
          if (U() === '(') skipGroup();
          else p++;
          while (p < it.length && !(it[p].t === 'id' && STOP.has(U()))) U() === '(' ? skipGroup() : p++;
          const a = it.slice(from, p);
          c.def = a[0]?.t === 'str' ? `'${a[0].v}'` : a.filter((y, n) => n === 0 || a[n - 1].v !== '::' ).filter((y) => y.v !== '::').map((y) => y.v).join('');
        } else if (x === 'CHECK') {
          p++;
          const e = U() === '(' ? enumOf(skipGroup()) : null;
          if (e) c.values = e.values;
        } else if (x === 'COMMENT') {
          if (it[p + 1]?.t === 'str') c.comment = it[p + 1].v;
          p += 2;
        } else if (x === 'REFERENCES') {
          c.ref = it[p + 1]?.v;
          p += 2;
          while (U() === '.') {
            c.ref = it[p + 1]?.v;
            p += 2;
          }
        } else if (x === 'ON' && ['DELETE', 'UPDATE'].includes(U(1)) && U(2) === 'SET') {
          // ON DELETE SET DEFAULT / SET NULL is not a column default.
          p += 4;
        } else p++;
      }
      if (/serial/.test(c.type)) c.generated = c.notNull = true;
      table.cols.push(c);
    }
    later.forEach((f) => f());
    if (!table.cols.length) throw new Error(`No columns were found in table "${name}".`);
    tables.push(table);
  }
  if (!tables.length) throw new Error('No CREATE TABLE statement was found. Paste the SQL that creates your tables.');
  return tables;
}

type Base = 'int' | 'bigint' | 'decimal' | 'float' | 'bool' | 'date' | 'datetime' | 'time' | 'json' | 'binary' | 'uuid' | 'text';
function kind(c: Col): Base {
  const t = c.type;
  if (t === 'tinyint' && c.args[0] === '1') return 'bool';
  if (t === 'bit' && (!c.args[0] || c.args[0] === '1')) return 'bool';
  if (/^bool/.test(t)) return 'bool';
  if (/^(bigint|int8|bigserial|serial8)/.test(t)) return 'bigint';
  if (/^(int|integer|int2|int4|smallint|mediumint|tinyint|serial|smallserial|year)/.test(t) && !/^interval/.test(t)) return 'int';
  if (/^number$/.test(t)) return c.args[1] && c.args[1] !== '0' ? 'decimal' : 'int';
  if (/^(decimal|numeric|money|smallmoney|dec)/.test(t)) return 'decimal';
  if (/^(float|double|real)/.test(t)) return 'float';
  if (/^(timestamp|datetime|smalldatetime)/.test(t)) return 'datetime';
  if (/^date$/.test(t)) return 'date';
  if (/^time/.test(t)) return 'time';
  if (/^jsonb?$/.test(t)) return 'json';
  if (/(blob|binary|bytea|^image$)/.test(t)) return 'binary';
  if (/^(uuid|uniqueidentifier)$/.test(t)) return 'uuid';
  return 'text';
}

const SAMPLE = `CREATE TYPE order_status AS ENUM ('pending', 'paid', 'shipped');

CREATE TABLE customers (
  id BIGSERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  full_name VARCHAR(120) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  preferences JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE orders (
  id UUID PRIMARY KEY,
  customer_id BIGINT NOT NULL REFERENCES customers(id),
  status order_status NOT NULL DEFAULT 'pending',
  total NUMERIC(10, 2) NOT NULL,
  tags TEXT[],
  shipped_on DATE
);`;

const caseOpt: OptionSpec = { key: 'case', label: 'Property names', type: 'select', options: [{ value: 'keep', label: 'Keep column names' }, { value: 'camel', label: 'camelCase' }] };

const toSchema = textTool({
  mono: true,
  rows: 22,
  inputLabel: 'SQL (CREATE TABLE)',
  outputLabel: 'JSON Schema',
  initial: SAMPLE,
  sample: SAMPLE,
  downloadName: 'schema.json',
  downloadMime: 'application/json',
  options: [
    { key: 'draft', label: 'Draft', type: 'segmented', options: [{ value: '7', label: 'Draft-07' }, { value: '2020', label: '2020-12' }] },
    caseOpt,
    { key: 'strict', label: 'additionalProperties: false', type: 'checkbox', default: true },
    { key: 'def', label: 'Include defaults', type: 'checkbox', default: true },
  ],
  transform: (sql, o) => {
    if (!sql.trim()) return '';
    const tables = parseTables(sql);
    const one = (t: Table) => {
      const props: Record<string, unknown> = {};
      const required: string[] = [];
      for (const c of t.cols) {
        const key = o.case === 'camel' ? camel(c.name) : c.name;
        const b = kind(c);
        let s: Record<string, unknown> = {};
        if (c.values?.length && !c.array) s = { type: 'string', enum: [...c.values] };
        else if (b === 'int' || b === 'bigint') s = { type: 'integer', ...(c.unsigned ? { minimum: 0 } : {}) };
        // No multipleOf for the scale: many validators reject 19.99 for multipleOf 0.01 because of floating point.
        else if (b === 'decimal' || b === 'float') s = { type: 'number' };
        else if (b === 'bool') s = { type: 'boolean' };
        else if (b === 'date') s = { type: 'string', format: 'date' };
        else if (b === 'datetime') s = { type: 'string', format: 'date-time' };
        else if (b === 'time') s = { type: 'string', format: 'time' };
        else if (b === 'uuid') s = { type: 'string', format: 'uuid' };
        else if (b === 'binary') s = { type: 'string', contentEncoding: 'base64' };
        else if (b === 'json') s = {};
        else {
          const n = Number(c.args[0]);
          s = { type: 'string', ...(/char|^string/.test(c.type) && Number.isInteger(n) && n > 0 ? { maxLength: n } : {}) };
        }
        if (c.array) s = { type: 'array', items: c.values?.length ? { type: 'string', enum: c.values } : s };
        if (!c.notNull && s.type) {
          s.type = [s.type, 'null'];
          if (Array.isArray(s.enum)) s.enum = [...s.enum, null];
        }
        if (c.comment) s.description = c.comment;
        if (o.def && c.def !== undefined && !c.array) {
          const d = /^'([\s\S]*)'$/.exec(c.def);
          if (d && b === 'bool') s.default = /^(1|t|true|y|yes|on)$/i.test(d[1]);
          else if (d && b !== 'json') s.default = b === 'int' || b === 'bigint' || b === 'decimal' || b === 'float' ? Number(d[1]) : d[1];
          else if (/^(true|false)$/i.test(c.def)) s.default = /^true$/i.test(c.def);
          else if (/^-?\d+(\.\d+)?$/.test(c.def)) s.default = b === 'bool' ? c.def !== '0' : Number(c.def);
        }
        props[key] = s;
        if (c.notNull && c.def === undefined && !c.generated) required.push(key);
      }
      return { title: pascal(singular(t.name)), type: 'object', properties: props, ...(required.length ? { required } : {}), ...(o.strict ? { additionalProperties: false } : {}) };
    };
    const $schema = o.draft === '7' ? 'http://json-schema.org/draft-07/schema#' : 'https://json-schema.org/draft/2020-12/schema';
    const defs = o.draft === '7' ? 'definitions' : '$defs';
    const res = tables.length === 1 ? { $schema, ...one(tables[0]) } : { $schema, [defs]: Object.fromEntries(tables.map((t) => [pascal(singular(t.name)), one(t)])) };
    return JSON.stringify(res, null, 2);
  },
  stats: (_, out) => (out ? [{ label: 'Lines', value: out.split('\n').length }] : []),
});

const toTs = textTool({
  mono: true,
  rows: 22,
  inputLabel: 'SQL (CREATE TABLE)',
  outputLabel: 'TypeScript',
  initial: SAMPLE,
  sample: SAMPLE,
  downloadName: 'tables.ts',
  options: [
    { key: 'style', label: 'Style', type: 'segmented', options: ['interface', 'type'] },
    caseOpt,
    { key: 'dates', label: 'Dates as', type: 'segmented', options: ['Date', 'string'] },
    { key: 'big', label: 'BIGINT as', type: 'select', options: ['string', 'number', 'bigint'] },
    { key: 'dec', label: 'DECIMAL as', type: 'select', options: ['string', 'number'] },
    { key: 'ins', label: 'Add insert types', type: 'checkbox', default: true },
    { key: 'sing', label: 'Singular names', type: 'checkbox', default: true },
  ],
  transform: (sql, o) => {
    if (!sql.trim()) return '';
    const base = (c: Col): string => {
      if (c.values?.length) {
        const u = c.values.map((v) => `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`).join(' | ');
        return c.array ? `(${u})[]` : u;
      }
      const t = ({ int: 'number', bigint: o.big, decimal: o.dec, float: 'number', bool: 'boolean', date: o.dates, datetime: o.dates, time: 'string', json: 'unknown', binary: 'Uint8Array', uuid: 'string', text: 'string' } as Record<Base, string>)[kind(c)];
      return t + (c.array ? '[]' : '');
    };
    const key = (n: string) => {
      const k = o.case === 'camel' ? camel(n) : n;
      return /^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k);
    };
    const wrap = (name: string, body: string) => (o.style === 'type' ? `export type ${name} = {\n${body}\n};` : `export interface ${name} {\n${body}\n}`);
    return (
      parseTables(sql)
        .map((t) => {
          const name = pascal(o.sing ? singular(t.name) : t.name);
          const rows = t.cols.map((c) => {
            const notes = [c.comment?.replace(/\*\//g, '* /').replace(/\s+/g, ' '), c.ref ? `References ${c.ref}` : ''].filter(Boolean).join('. ');
            const ty = base(c);
            return `${notes ? `  /** ${notes} */\n` : ''}  ${key(c.name)}: ${ty}${c.notNull || ty === 'unknown' ? '' : ' | null'};`;
          });
          let r = wrap(name, rows.join('\n'));
          if (o.ins) {
            const ins = t.cols.map((c) => {
              const optional = !c.notNull || c.def !== undefined || c.generated;
              const ty = base(c);
              return `  ${key(c.name)}${optional ? '?' : ''}: ${ty}${c.notNull || ty === 'unknown' ? '' : ' | null'};`;
            });
            r += '\n\n' + wrap('New' + name, ins.join('\n'));
          }
          return r;
        })
        .join('\n\n') + '\n'
    );
  },
});

export default { 'sql-to-json-schema': toSchema, 'sql-create-to-typescript': toTs } as Record<string, ToolMount>;
