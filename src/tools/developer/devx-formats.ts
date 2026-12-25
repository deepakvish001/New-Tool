// GraphQL formatter, INI, .properties and YAML/TOML converters.
import { textTool } from '../../lib/factories';
import type { ToolMount } from '../types';
import { fromYaml, toYaml, fromToml, toToml } from '../data/_convert';
import { parseJson } from './_devx-ui';

// --- GraphQL --------------------------------------------------------------------------
interface G {
  k: 'p' | 'name' | 'num' | 'str' | 'block' | 'eof';
  v: string;
  line: number;
  col: number;
  c: string[];
}
function lexGql(src: string): G[] {
  const out: G[] = [];
  const re = /([\s,\uFEFF]+)|#([^\n\r]*)|("""(?:[^"\\]|\\"""|\\|"(?!""))*""")|("(?:[^"\\\n]|\\.)*")|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|([$@]?[_A-Za-z]\w*)|(\.\.\.|[{}()[\]:=!|&])/y;
  let c: string[] = [];
  let line = 1;
  let ls = 0;
  let at = 0;
  while (at < src.length) {
    re.lastIndex = at;
    const m = re.exec(src);
    const col = at - ls + 1;
    if (!m) throw new Error(src[at] === '"' ? `A string is not closed (line ${line}, column ${col}).` : `Unexpected character "${src[at]}" (line ${line}, column ${col}).`);
    const push = (k: G['k'], v: string) => {
      out.push({ k, v, line, col, c });
      c = [];
    };
    if (m[2] !== undefined) c.push('#' + m[2].trimEnd());
    else if (m[3]) push('block', m[3]);
    else if (m[4]) push('str', m[4]);
    else if (m[5]) push('num', m[5]);
    else if (m[6]) push('name', m[6]);
    else if (m[7]) push('p', m[7]);
    const nl = m[0].split('\n');
    if (nl.length > 1) {
      line += nl.length - 1;
      ls = at + m[0].lastIndexOf('\n') + 1;
    }
    at += m[0].length;
  }
  out.push({ k: 'eof', v: '', line, col: at - ls + 1, c });
  return out;
}

function formatGql(src: string, tab: string, width: number): string {
  const t = lexGql(src);
  let i = 0;
  let pending: string[] = [];
  const pk = () => t[i];
  const is = (v: string) => t[i].v === v && t[i].k !== 'str' && t[i].k !== 'block';
  const fail = (want: string): never => {
    const x = t[i];
    throw new Error(`Expected ${want} but found ${x.k === 'eof' ? 'the end of the document' : `"${x.v.slice(0, 30)}"`} (line ${x.line}, column ${x.col}).`);
  };
  const take = () => {
    pending.push(...t[i].c);
    return t[i++].v;
  };
  const eat = (v: string) => (is(v) ? take() : fail(`"${v}"`));
  const name = () => (pk().k === 'name' && !/^[$@]/.test(pk().v) ? take() : fail('a name'));
  const pad = (d: number) => tab.repeat(d);
  /** Run fn and put any comments met on the way above its output. */
  const item = (d: number, fn: () => string): string => {
    const outer = pending;
    pending = [...pk().c];
    pk().c = [];
    const s = fn();
    const res = pending.map((x) => pad(d) + x + '\n').join('') + s;
    pending = outer;
    return res;
  };
  const value = (): string => {
    if (is('[')) {
      take();
      const v: string[] = [];
      while (!is(']')) v.push(value());
      take();
      return `[${v.join(', ')}]`;
    }
    if (is('{')) {
      take();
      const v: string[] = [];
      while (!is('}')) {
        const k = name();
        eat(':');
        v.push(`${k}: ${value()}`);
      }
      take();
      return v.length ? `{ ${v.join(', ')} }` : '{}';
    }
    if (['num', 'str', 'block', 'name'].includes(pk().k) && pk().v[0] !== '@') return take();
    return fail('a value');
  };
  const type = (): string => {
    let s: string;
    if (is('[')) {
      take();
      s = `[${type()}]`;
      eat(']');
    } else s = name();
    if (is('!')) s += take();
    return s;
  };
  const args = (): string[] => {
    const a: string[] = [];
    if (!is('(')) return a;
    take();
    while (!is(')')) {
      const k = name();
      eat(':');
      a.push(`${k}: ${value()}`);
    }
    take();
    if (!a.length) throw new Error(`Empty parentheses are not allowed (line ${pk().line}).`);
    return a;
  };
  /** Put a list in parentheses on one line, or one entry per line when too long. */
  const group = (head: string, a: string[], d: number, room: number): string => {
    if (!a.length) return head;
    const one = `${head}(${a.join(', ')})`;
    if (one.length + d * tab.length + room <= width && !one.includes('\n')) return one;
    return `${head}(\n${a.map((x) => pad(d + 1) + x.trimStart()).join('\n')}\n${pad(d)})`;
  };
  const dirs = (): string => {
    let s = '';
    while (pk().k === 'name' && pk().v[0] === '@') {
      const n = take();
      const a = args();
      s += ` ${n}${a.length ? `(${a.join(', ')})` : ''}`;
    }
    return s;
  };
  const block = (d: number, one: () => string): string => {
    eat('{');
    const rows: string[] = [];
    while (!is('}')) {
      if (pk().k === 'eof') fail('"}"');
      rows.push(item(d + 1, one));
    }
    const tail = pk().c.map((x) => pad(d + 1) + x);
    pk().c = [];
    take();
    if (!rows.length && !tail.length) throw new Error(`A { } block is empty (line ${t[i - 1].line}).`);
    return `{\n${[...rows, ...tail].join('\n')}\n${pad(d)}}`;
  };
  const selection = (d: number): string =>
    block(d, () => {
      const p = pad(d + 1);
      if (is('...')) {
        take();
        let s = '...';
        if (is('on')) {
          take();
          s += ' on ' + name();
        } else if (pk().k === 'name' && pk().v[0] !== '@') return p + s + take() + dirs();
        s += dirs();
        return `${p}${s} ${selection(d + 1)}`;
      }
      let s = name();
      if (is(':')) {
        take();
        s += ': ' + name();
      }
      s = group(s, args(), d + 1, 2) + dirs();
      return p + s + (is('{') ? ' ' + selection(d + 1) : '');
    });
  const desc = (d: number): string => {
    const x = pk();
    if (x.k === 'str') return pad(d) + take() + '\n';
    if (x.k !== 'block') return '';
    const raw = take().slice(3, -3);
    const ls = raw.split(/\r?\n/);
    const ind = Math.min(...ls.slice(1).filter((l) => l.trim()).map((l) => /^\s*/.exec(l)![0].length), 99);
    const body = ls.map((l, n) => (n ? l.slice(ind === 99 ? 0 : ind) : l.trimStart()).trimEnd());
    while (body.length && !body[0]) body.shift();
    while (body.length && !body[body.length - 1]) body.pop();
    return `${pad(d)}"""\n${body.map((l) => (l ? pad(d) + l : '')).join('\n')}\n${pad(d)}"""\n`;
  };
  /** Argument or input field definition: name: Type = default @dir */
  const inputDef = (d: number): string => {
    const ds = desc(d);
    let s = name();
    eat(':');
    s += ': ' + type();
    if (is('=')) {
      take();
      s += ' = ' + value();
    }
    return ds + pad(d) + s + dirs();
  };
  const argDefs = (head: string, d: number, room: number): string => {
    if (!is('(')) return head;
    take();
    const a: string[] = [];
    while (!is(')')) a.push(item(d + 1, () => inputDef(d + 1)));
    take();
    if (a.some((x) => x.includes('\n'))) return `${head}(\n${a.join('\n')}\n${pad(d)})`;
    return group(head, a.map((x) => x.trim()), d, room);
  };
  const members = (sep: string): string[] => {
    const v: string[] = [];
    if (is(sep)) take();
    v.push(name());
    while (is(sep)) {
      take();
      v.push(name());
    }
    return v;
  };
  const definition = (): string => {
    const ds = desc(0);
    if (is('{')) return ds + selection(0);
    let kw = pk().k === 'name' ? take() : fail('a definition such as query, type or fragment');
    let ext = '';
    if (kw === 'extend') {
      ext = 'extend ';
      kw = name();
    }
    if (['query', 'mutation', 'subscription'].includes(kw)) {
      let s = kw;
      if (pk().k === 'name' && pk().v[0] !== '@') s += ' ' + take();
      if (is('(')) {
        take();
        const v: string[] = [];
        while (!is(')')) {
          if (pk().k !== 'name' || pk().v[0] !== '$') fail('a variable starting with $');
          const n = take();
          eat(':');
          let x = `${n}: ${type()}`;
          if (is('=')) {
            take();
            x += ' = ' + value();
          }
          v.push(x + dirs());
        }
        take();
        s = group(s === kw ? s + ' ' : s, v, 0, 2);
      }
      return `${ds}${s}${dirs()} ${selection(0)}`;
    }
    if (kw === 'fragment') {
      const n = name();
      eat('on');
      return `${ds}fragment ${n} on ${name()}${dirs()} ${selection(0)}`;
    }
    if (kw === 'schema') {
      const s = `${ds}${ext}schema${dirs()}`;
      // Federation writes "extend schema @link(...)" without a block.
      if (ext && !is('{')) return s;
      return `${s} ${block(0, () => {
        const n = name();
        eat(':');
        return `${tab}${n}: ${type()}`;
      })}`;
    }
    if (kw === 'scalar') return `${ds}${ext}scalar ${name()}${dirs()}`;
    if (kw === 'type' || kw === 'interface') {
      let s = `${ext}${kw} ${name()}`;
      if (is('implements')) {
        take();
        s += ' implements ' + members('&').join(' & ');
        // Old syntax separated interfaces with spaces or commas.
        while (pk().k === 'name' && pk().v[0] !== '@' && !['type', 'interface', 'input', 'enum', 'union', 'scalar', 'extend', 'directive', 'schema'].includes(pk().v)) s += ' & ' + take();
      }
      s += dirs();
      if (!is('{')) return ds + s;
      return `${ds}${s} ${block(0, () => {
        const fd = desc(1);
        const head = argDefs(name(), 1, 20);
        eat(':');
        return `${fd}${tab}${head}: ${type()}${dirs()}`;
      })}`;
    }
    if (kw === 'input') {
      const s = `${ext}input ${name()}${dirs()}`;
      return ds + s + (is('{') ? ' ' + block(0, () => inputDef(1)) : '');
    }
    if (kw === 'enum') {
      const s = `${ext}enum ${name()}${dirs()}`;
      return ds + s + (is('{') ? ' ' + block(0, () => desc(1) + tab + name() + dirs()) : '');
    }
    if (kw === 'union') {
      const s = `${ext}union ${name()}${dirs()}`;
      if (!is('=')) return ds + s;
      take();
      const m = members('|');
      const one = `${s} = ${m.join(' | ')}`;
      return ds + (one.length <= width ? one : `${s} =\n${m.map((x) => `${tab}| ${x}`).join('\n')}`);
    }
    if (kw === 'directive') {
      if (pk().k !== 'name' || pk().v[0] !== '@') fail('a directive name starting with @');
      let s = argDefs(`directive ${take()}`, 0, 20);
      if (is('repeatable')) s += ' ' + take();
      eat('on');
      return `${ds}${s} on ${members('|').join(' | ')}`;
    }
    i--;
    return fail('a definition such as query, type or fragment');
  };
  const defs: string[] = [];
  while (pk().k !== 'eof') defs.push(item(0, definition));
  if (pk().c.length) defs.push(pk().c.join('\n'));
  return defs.join('\n\n') + (defs.length ? '\n' : '');
}
function minifyGql(src: string): string {
  let s = '';
  let prev: G | null = null;
  const wordy = (g: G) => g.k === 'name' || g.k === 'num';
  for (const t of lexGql(src)) {
    if (t.k === 'eof') break;
    if (prev && wordy(prev) && ((wordy(t) && !/^[$@]/.test(t.v)) || t.v === '...')) s += ' ';
    // Two strings in a row must not run into a """ block string.
    else if (prev && /^(str|block)$/.test(prev.k) && /^(str|block)$/.test(t.k)) s += ' ';
    s += t.v;
    prev = t;
  }
  return s;
}
const GQL = `query GetBooks($author: String!, $first: Int = 10) { books(author: $author, first: $first, orderBy: {field: TITLE, direction: ASC}) { edges { node { id title ...BookParts author { name } } } pageInfo { hasNextPage endCursor } } }
# Shared fields
fragment BookParts on Book { price publishedAt(format: "yyyy") @include(if: true) }
type Book implements Node & Searchable @key(fields: "id") { "Primary key" id: ID! title: String! price(currency: Currency = INR): Float tags: [String!]! }
enum Currency { INR USD EUR }`;
const gql = textTool({
  mono: true,
  rows: 22,
  inputLabel: 'GraphQL query or schema',
  initial: GQL,
  sample: GQL,
  acceptFile: '.graphql,.gql,.graphqls,.txt',
  downloadName: 'formatted.graphql',
  options: [
    { key: 'mode', label: 'Mode', type: 'segmented', options: [{ value: 'fmt', label: 'Format' }, { value: 'min', label: 'Minify' }] },
    { key: 'indent', label: 'Indent', type: 'select', options: [{ value: '2', label: '2 spaces' }, { value: '4', label: '4 spaces' }, { value: 't', label: 'Tab' }], showIf: (v) => v.mode === 'fmt' },
    { key: 'width', label: 'Wrap arguments after', type: 'number', default: 80, min: 40, max: 200, showIf: (v) => v.mode === 'fmt' },
  ],
  transform: (s, o) => {
    if (!s.trim()) return '';
    // Formatting also checks the syntax, so run it for both modes.
    const f = formatGql(s, o.indent === 't' ? '\t' : ' '.repeat(Number(o.indent)), Number.isFinite(o.width) ? o.width : 80);
    return o.mode === 'min' ? minifyGql(s) : f;
  },
  stats: (a, b) => (b ? [{ label: 'Input', value: `${a.length} chars` }, { label: 'Output', value: `${b.length} chars` }] : []),
});

// --- INI and .properties -----------------------------------------------------------------
const bag = (): Record<string, any> => Object.create(null);
const cast = (s: string): unknown => {
  if (/^(true|yes|on)$/i.test(s)) return true;
  if (/^(false|no|off)$/i.test(s)) return false;
  if (/^null$/i.test(s)) return null;
  // Only when nothing is lost, so 1.10 (a version) and very long numbers stay text.
  if (/^-?(0|[1-9]\d*)(\.\d+)?$/.test(s) && String(Number(s)) === s) return Number(s);
  return s;
};
function setPath(root: Record<string, any>, path: string[], v: unknown, where: string) {
  let cur = root;
  path.slice(0, -1).forEach((k) => {
    if (cur[k] === undefined) cur[k] = bag();
    if (cur[k] === null || typeof cur[k] !== 'object') throw new Error(`${where}: "${path.join('.')}" clashes with the value already set for "${k}". Turn off nesting to keep flat keys.`);
    cur = cur[k];
  });
  const last = path[path.length - 1];
  if (cur[last] !== null && typeof cur[last] === 'object' && !Array.isArray(cur[last])) throw new Error(`${where}: "${path.join('.')}" already has nested keys. Turn off nesting to keep flat keys.`);
  cur[last] = v;
}
const INI = `; Application settings
name = Tuloza
debug = true

[database]
host = "127.0.0.1"
port = 5432
replicas[] = db1
replicas[] = db2

[database.pool]
max = 20

[mail]
from = "Hello <hello@example.com>"
retry = 3 ; inline comment`;
const isObj = (v: any): v is Record<string, any> => v && typeof v === 'object' && !Array.isArray(v);
const JSON_OPTS = [
  { key: 'types', label: 'Detect numbers and booleans', type: 'checkbox' as const, default: true, showIf: (v: any) => v.mode === 'to' },
  { key: 'nest', label: 'Nest dotted names', type: 'checkbox' as const, default: true, showIf: (v: any) => v.mode === 'to' },
];
const ini = textTool({
  mono: true,
  rows: 18,
  initial: INI,
  sample: INI,
  swap: true,
  acceptFile: '.ini,.cfg,.conf,.json,.txt',
  downloadName: (o) => (o.mode === 'to' ? 'config.json' : 'config.ini'),
  options: [{ key: 'mode', label: 'Direction', type: 'segmented', options: [{ value: 'to', label: 'INI to JSON' }, { value: 'from', label: 'JSON to INI' }] }, ...JSON_OPTS],
  transform: (s, o) => {
    if (!s.trim()) return '';
    if (o.mode === 'from') {
      const v = parseJson(s);
      if (!isObj(v)) throw new Error('INI needs a JSON object at the top level.');
      const val = (x: unknown) => {
        const t = x === null ? '' : typeof x === 'object' ? JSON.stringify(x) : String(x);
        return typeof x === 'string' && (/^\s|\s$|[;#=\n"]/.test(t) || (t !== '' && cast(t) !== t)) ? JSON.stringify(t) : t;
      };
      const out: string[] = [];
      const walk = (obj: Record<string, any>, path: string) => {
        const plain: string[] = [];
        const subs: [string, Record<string, any>][] = [];
        for (const [k, x] of Object.entries(obj)) {
          if (Array.isArray(x)) x.forEach((e) => plain.push(`${k}[] = ${val(e)}`));
          else if (isObj(x)) subs.push([path ? `${path}.${k}` : k, x]);
          else plain.push(`${k} = ${val(x)}`);
        }
        if (plain.length || (path && !subs.length)) out.push((path ? `[${path}]\n` : '') + plain.join('\n'));
        subs.forEach(([p, x]) => walk(x, p));
      };
      walk(v, '');
      return out.map((x) => x.trimEnd()).join('\n\n') + '\n';
    }
    const root = bag();
    let section: string[] = [];
    s.split(/\r?\n/).forEach((raw, n) => {
      const line = raw.trim();
      if (!line || /^[;#]/.test(line)) return;
      const where = `Line ${n + 1}`;
      const sec = /^\[([^\]]+)\]\s*([;#].*)?$/.exec(line);
      if (sec) {
        const nm = sec[1].trim();
        section = o.nest ? nm.split('.').map((x) => x.trim()).filter(Boolean) : [nm];
        let cur = root;
        for (const k of section) {
          if (cur[k] === undefined) cur[k] = bag();
          if (!isObj(cur[k])) throw new Error(`${where}: section [${nm}] clashes with a key of the same name.`);
          cur = cur[k];
        }
        return;
      }
      if (line[0] === '[') throw new Error(`${where}: the section header is missing its closing "]".`);
      const eq = /^("[^"]*"|[^=:]+?)\s*[=:]\s*(.*)$/.exec(line);
      let key = (eq ? eq[1] : line).trim().replace(/^"(.*)"$/, '$1');
      let val: unknown = true;
      if (eq) {
        let v = eq[2];
        const qd = /^"((?:[^"\\]|\\.)*)"/.exec(v);
        const qs = /^'([^']*)'/.exec(v);
        if (qd) val = qd[1].replace(/\\(["\\nrt])/g, (_, c) => ({ n: '\n', r: '\r', t: '\t' } as Record<string, string>)[c] ?? c);
        else if (qs) val = qs[1];
        else {
          v = v.replace(/\s+[;#].*$/, '').trim();
          val = o.types ? cast(v) : v;
        }
      }
      const arr = /\[\]$/.test(key);
      if (arr) key = key.slice(0, -2).trim();
      let cur = root;
      for (const k of section) cur = cur[k];
      if (arr) {
        if (cur[key] !== undefined && !Array.isArray(cur[key])) throw new Error(`${where}: "${key}[]" clashes with "${key}".`);
        (cur[key] ??= []).push(val);
      } else {
        if (isObj(cur[key])) throw new Error(`${where}: "${key}" is already used as a section name.`);
        cur[key] = val;
      }
    });
    return JSON.stringify(root, null, 2);
  },
});

const PROPS = `# Database
spring.datasource.url=jdbc:postgresql://localhost:5432/shop
spring.datasource.username=shop
server.port = 8080
feature.checkout.enabled: true
welcome.message=Hello, \\
    welcome to the shop
currency.symbol=\\u20B9`;
const properties = textTool({
  mono: true,
  rows: 18,
  initial: PROPS,
  sample: PROPS,
  swap: true,
  acceptFile: '.properties,.json,.txt',
  downloadName: (o) => (o.mode === 'to' ? 'properties.json' : 'application.properties'),
  options: [
    { key: 'mode', label: 'Direction', type: 'segmented', options: [{ value: 'to', label: 'Properties to JSON' }, { value: 'from', label: 'JSON to properties' }] },
    ...JSON_OPTS,
    { key: 'ascii', label: 'Escape non-ASCII as \\uXXXX', type: 'checkbox', showIf: (v) => v.mode === 'from' },
  ],
  transform: (s, o) => {
    if (!s.trim()) return '';
    if (o.mode === 'from') {
      const v = parseJson(s);
      if (!isObj(v)) throw new Error('A .properties file needs a JSON object at the top level.');
      const esc = (x: string, key: boolean) => {
        let r = x.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t').replace(/\f/g, '\\f');
        r = key ? r.replace(/[ =:]/g, '\\$&').replace(/^[#!]/, '\\$&') : r.replace(/^ /, '\\ ');
        return o.ascii ? r.replace(/[^\x20-\x7e]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')) : r;
      };
      const out: string[] = [];
      const walk = (x: any, path: string) => {
        if (isObj(x)) for (const [k, y] of Object.entries(x)) walk(y, path ? `${path}.${k}` : k);
        else if (Array.isArray(x)) x.forEach((y, n) => walk(y, `${path}[${n}]`));
        else out.push(`${esc(path, true)}=${x === null ? '' : esc(String(x), false)}`);
      };
      walk(v, '');
      return out.join('\n') + '\n';
    }
    const phys = s.split(/\r?\n/);
    const root = bag();
    for (let n = 0; n < phys.length; n++) {
      const start = n + 1;
      let l = phys[n].trimStart();
      if (!l || /^[#!]/.test(l)) continue;
      while (/(^|[^\\])(\\\\)*\\$/.test(l) && n + 1 < phys.length) l = l.slice(0, -1) + phys[++n].trimStart();
      const m = /^((?:\\.|[^\\=:\s])*)(?:\s*[=:]\s*|\s+|$)([\s\S]*)$/.exec(l);
      if (!m) throw new Error(`Line ${start}: this is not a valid property.`);
      const un = (x: string) =>
        x.replace(/\\(?:u([0-9a-fA-F]{4})|([\s\S]))/g, (_, u, c) => (u ? String.fromCharCode(parseInt(u, 16)) : (({ n: '\n', r: '\r', t: '\t', f: '\f' } as Record<string, string>)[c] ?? c)));
      const key = un(m[1]);
      const val = un(m[2]);
      setPath(root, o.nest && /^[^.]+(\.[^.]+)+$/.test(key) ? key.split('.') : [key], o.types && !/^(yes|no|on|off)$/i.test(val) ? cast(val) : val, `Line ${start}`);
    }
    return JSON.stringify(root, null, 2);
  },
});

// --- YAML and TOML ----------------------------------------------------------------------------
const YAML = `title: Tuloza
version: 1.4.0
owner:
  name: Asha
  active: true
database:
  host: localhost
  ports: [5432, 5433]
servers:
  - name: alpha
    ip: 10.0.0.1
  - name: beta
    ip: 10.0.0.2
`;
const yamlToml = textTool({
  mono: true,
  rows: 18,
  initial: YAML,
  sample: YAML,
  swap: true,
  acceptFile: '.yaml,.yml,.toml,.txt',
  downloadName: (o) => (o.mode === 'to' ? 'config.toml' : 'config.yaml'),
  options: [
    { key: 'mode', label: 'Direction', type: 'segmented', options: [{ value: 'to', label: 'YAML to TOML' }, { value: 'from', label: 'TOML to YAML' }] },
    { key: 'nulls', label: 'Empty (null) values', type: 'select', options: [{ value: 'drop', label: 'Leave out' }, { value: 'empty', label: 'Write as ""' }], hint: 'TOML has no null.', showIf: (v) => v.mode === 'to' },
    { key: 'indent', label: 'YAML indent', type: 'segmented', options: ['2', '4'], showIf: (v) => v.mode === 'from' },
  ],
  transform: async (s, o) => {
    if (!s.trim()) return '';
    if (o.mode === 'from') return toYaml(await fromToml(s), Number(o.indent) || 2);
    const v = await fromYaml(s, false, true);
    const fix = (x: any): any => {
      if (Array.isArray(x)) return x.filter((y) => o.nulls === 'empty' || y !== null).map((y) => (y === null ? '' : fix(y)));
      if (isObj(x) && !(x instanceof Date)) {
        const r: Record<string, any> = {};
        for (const [k, y] of Object.entries(x)) {
          if (y === null || y === undefined) {
            if (o.nulls === 'empty') r[k] = '';
          } else r[k] = fix(y);
        }
        return r;
      }
      return x;
    };
    if (!isObj(v)) throw new Error('TOML needs key and value pairs at the top level. Wrap a list in a key first, for example "items:".');
    return toToml(fix(v));
  },
});

export default {
  'graphql-formatter': gql,
  'ini-to-json': ini,
  'properties-to-json': properties,
  'yaml-to-toml': yamlToml,
} as Record<string, ToolMount>;
