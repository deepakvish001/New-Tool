/** Holds one SQLite database away from the page: reading, searching, changing and saving it. */
import code from 'sql.js/dist/sql-wasm-browser.js?raw';
import wasmUrl from 'sql.js/dist/sql-wasm-browser.wasm?url';

declare const self: { postMessage(m: any, t?: Transferable[]): void; onmessage: ((e: MessageEvent) => void) | null };

/** A cell on its way to the page. Plain text, numbers and null as they are; everything else says what it is. */
export type Cell = null | string | number | { t: 'i' | 'r'; v: string } | { t: 's'; v: string; n: number } | { t: 'b'; n: number; mime: string; data?: Uint8Array };
export interface Col {
  name: string;
  type: string;
  notnull: boolean;
  dflt: string | null;
  pk: number;
  /** Filled in by the database itself. */
  made: boolean;
}
export interface Obj {
  name: string;
  type: 'table' | 'view' | 'index' | 'trigger';
  table: string;
  sql: string;
  /** Tables only: number of rows, or null when it can not be read. */
  rows: number | null;
  cols: Col[];
  error?: string;
  /** Part of a search table; not meant for people. */
  inner?: boolean;
}
export interface Filter {
  col: string;
  op: string;
  value: string;
}
export interface Ask {
  name: string;
  sort: { col: string; desc: boolean } | null;
  filters: Filter[];
  search: string;
}

let SQL: any = null;
let db: any = null;
const q = (s: string) => `"${s.replace(/"/g, '""')}"`;
const LONG = 400;

const magic = (b: Uint8Array): string => {
  const s = String.fromCharCode(...b.subarray(0, 12));
  if (s.startsWith('\x89PNG')) return 'image/png';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (/^GIF8/.test(s)) return 'image/gif';
  if (/^RIFF....WEBP/s.test(s)) return 'image/webp';
  if (s.startsWith('BM') && b.length > 54) return 'image/bmp';
  if (s.slice(4, 12) === 'ftypavif') return 'image/avif';
  if (s.startsWith('%PDF')) return 'application/pdf';
  if (b[0] === 0x50 && b[1] === 0x4b) return 'application/zip';
  return '';
};
function cell(v: any, type: string, full: boolean): Cell {
  if (v === null || v === undefined) return null;
  if (typeof v === 'bigint') return v >= -9007199254740991n && v <= 9007199254740991n ? Number(v) : { t: 'i', v: String(v) };
  if (typeof v === 'number') return Number.isInteger(v) && type !== 'i' && Math.abs(v) < 1e15 ? { t: 'r', v: v.toFixed(1) } : Number.isFinite(v) ? v : { t: 'r', v: String(v) };
  if (v instanceof Uint8Array) {
    const mime = magic(v);
    return { t: 'b', n: v.length, mime, data: full || (/^image\//.test(mime) && v.length < 400_000) ? v.slice() : full ? v.slice() : v.slice(0, 16) };
  }
  if (!full && v.length > LONG) return { t: 's', v: v.slice(0, LONG), n: v.length };
  return v;
}

function* rowsOf(sql: string, params: any[] = []): Generator<any[]> {
  const st = db.prepare(sql);
  try {
    st.bind(params);
    while (st.step()) yield st.get(null, { useBigInt: true });
  } finally {
    st.free();
  }
}
const all = (sql: string, params: any[] = []) => [...rowsOf(sql, params)];
const small = (v: any) => (typeof v === 'bigint' ? Number(v) : v);

function colsOf(name: string): Col[] {
  return all(`PRAGMA table_xinfo(${q(name)})`).filter((r) => small(r[6]) !== 1).map((r) => ({ name: r[1], type: r[2] ?? '', notnull: !!small(r[3]), dflt: r[4], pk: small(r[5]), made: small(r[6]) > 1 }));
}

function schema(): Obj[] {
  const list: Obj[] = [];
  const started = performance.now();
  const rows = all("SELECT name, type, tbl_name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type = 'index', type = 'trigger', name COLLATE NOCASE");
  const virtual = rows.filter((r) => /^\s*create\s+virtual/i.test(r[3] ?? '')).map((r) => r[0]);
  for (const [name, type, table, sql] of rows) {
    const o: Obj = { name, type, table, sql: sql ?? '', rows: null, cols: [] };
    if (type === 'table' || type === 'view') {
      try {
        o.cols = colsOf(name);
        // Counting a very large database can take long; the rest is counted when a table is opened.
        if (type === 'table' && performance.now() - started < 3000) o.rows = small(all(`SELECT count(*) FROM ${q(name)}`)[0][0]);
      } catch (e: any) {
        o.error = String(e?.message ?? e);
      }
      o.inner = virtual.some((v) => name !== v && new RegExp(`^${v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}_(data|idx|content|docsize|config|segments|segdir|stat|node|parent|rowid)$`).test(name));
    }
    list.push(o);
  }
  return list;
}

/** How a row is found again: by its number, or by the primary key in tables without one. */
function keyOf(name: string, cols: Col[]): string[] | null {
  const taken = new Set(cols.map((c) => c.name.toLowerCase()));
  for (const id of ['rowid', '_rowid_', 'oid']) {
    if (taken.has(id)) continue;
    try {
      db.prepare(`SELECT ${id} FROM ${q(name)} LIMIT 1`).free();
      return [id];
    } catch {
      break;
    }
  }
  const pk = cols.filter((c) => c.pk).sort((a, b) => a.pk - b.pk).map((c) => q(c.name));
  return pk.length ? pk : null;
}

const num = (s: string): bigint | number | null => {
  const t = s.trim();
  if (/^[+-]?\d{1,18}$/.test(t)) return BigInt(t);
  return t !== '' && Number.isFinite(Number(t)) ? Number(t) : null;
};
function where(a: Ask, cols: Col[]): { sql: string; params: any[] } {
  const parts: string[] = [];
  const params: any[] = [];
  const like = (s: string) => s.replace(/[\\%_]/g, '\\$&');
  if (a.search) {
    const each = cols.map((c) => `(typeof(${q(c.name)}) <> 'blob' AND CAST(${q(c.name)} AS TEXT) LIKE ? ESCAPE '\\')`);
    // In groups, because SQLite refuses a row of more than 1,000 conditions.
    const groups = Array.from({ length: Math.ceil(each.length / 60) }, (_, i) => `(${each.slice(i * 60, i * 60 + 60).join(' OR ')})`);
    parts.push(`(${groups.join(' OR ')})`);
    for (const _ of cols) params.push(`%${like(a.search)}%`);
  }
  for (const f of a.filters) {
    if (!cols.some((c) => c.name === f.col)) continue;
    const c = q(f.col);
    if (f.op === 'empty') parts.push(`(${c} IS NULL OR ${c} = '')`);
    else if (f.op === 'filled') parts.push(`(${c} IS NOT NULL AND ${c} <> '')`);
    else if (f.value === '') continue;
    else if (f.op === 'has') parts.push(`CAST(${c} AS TEXT) LIKE ? ESCAPE '\\'`), params.push(`%${like(f.value)}%`);
    else if (f.op === 'starts') parts.push(`CAST(${c} AS TEXT) LIKE ? ESCAPE '\\'`), params.push(`${like(f.value)}%`);
    else {
      const op = ({ is: '=', not: '<>', more: '>', less: '<' } as Record<string, string>)[f.op] ?? '=';
      const n = num(f.value);
      if (f.op === 'is' || f.op === 'not') {
        // "5" finds the number 5 as well as the text "5".
        parts.push(n === null ? (f.op === 'is' ? `${c} = ?` : `(${c} IS NULL OR ${c} <> ?)`) : f.op === 'is' ? `(${c} = ? OR ${c} = ?)` : `(${c} IS NULL OR (${c} <> ? AND ${c} <> ?))`);
        if (n !== null) params.push(n);
        params.push(f.value);
      } else {
        parts.push(n === null ? `${c} ${op} ?` : `(${c} <> '' AND CAST(${c} AS NUMERIC) ${op} ?)`);
        params.push(n ?? f.value);
      }
    }
  }
  return { sql: parts.length ? ` WHERE ${parts.join(' AND ')}` : '', params };
}
const order = (a: Ask) => (a.sort ? ` ORDER BY ${q(a.sort.col)}${a.sort.desc ? ' DESC' : ''}` : '');

function rows(a: Ask, offset: number, limit: number) {
  const cols = colsOf(a.name);
  const view = !!all("SELECT 1 FROM sqlite_master WHERE type = 'view' AND name = ?", [a.name]).length;
  const key = view ? null : keyOf(a.name, cols);
  const w = where(a, cols);
  const total = small(all(`SELECT count(*) FROM ${q(a.name)}${w.sql}`, w.params)[0][0]);
  const k = key?.length ?? 0;
  const out: { key: Cell[] | null; cells: Cell[] }[] = [];
  for (const r of rowsOf(`SELECT ${[...(key ?? []), ...cols.map((c) => q(c.name))].join(', ')} FROM ${q(a.name)}${w.sql}${order(a)} LIMIT ? OFFSET ?`, [...w.params, limit, offset])) out.push({ key: key ? r.slice(0, k).map((v) => cell(v, '', true)) : null, cells: r.slice(k).map((v) => cell(v, '', false)) });
  return { cols, rows: out, total, key };
}

/** What the page sends back: big whole numbers and decimals come as text with a mark. */
function back(v: Cell): any {
  if (v && typeof v === 'object') {
    if (v.t === 'i') return BigInt(v.v);
    if (v.t === 'r') return Number(v.v);
    if (v.t === 'b') return (v as any).data;
    return v.v;
  }
  // A whole number is bound as an integer, not as a decimal.
  return typeof v === 'number' && Number.isSafeInteger(v) ? BigInt(v) : v;
}
/** sql.js binds a number as INTEGER only when it fits into 32 bits, so decimals like 5.0 need a hand. */
const mark = (v: Cell) => (v && typeof v === 'object' && v.t === 'r' ? 'CAST(? AS REAL)' : '?');
const find = (key: string[]) => key.map((k) => `${k} IS ?`).join(' AND ');

function dataUrlFree(v: any): string {
  let s = '';
  for (const b of v as Uint8Array) s += b.toString(16).padStart(2, '0');
  return s.toUpperCase();
}
const real = (v: number) => (Number.isInteger(v) && Math.abs(v) < 1e15 ? v.toFixed(1) : v === Infinity ? '9e999' : v === -Infinity ? '-9e999' : String(v));
const literal = (v: any): string => (v === null ? 'NULL' : typeof v === 'bigint' ? String(v) : typeof v === 'number' ? real(v) : v instanceof Uint8Array ? `X'${dataUrlFree(v)}'` : v.includes('\0') ? `CAST(X'${dataUrlFree(new TextEncoder().encode(v))}' AS TEXT)` : `'${v.replace(/'/g, "''")}'`);
const plain = (v: any): string => (v === null ? '' : typeof v === 'number' ? real(v) : v instanceof Uint8Array ? dataUrlFree(v) : String(v));

/** Puts text together in pieces, so that a large table does not become one gigantic string. */
class Out {
  private parts: BlobPart[] = [];
  private now: string[] = [];
  private n = 0;
  add(s: string) {
    this.now.push(s);
    this.n += s.length;
    if (this.n > 4e6) this.flush();
  }
  private flush() {
    if (this.now.length) this.parts.push(new Blob([this.now.join('')]));
    this.now = [];
    this.n = 0;
  }
  blob(type: string) {
    this.flush();
    return new Blob(this.parts, { type });
  }
}

function csv(it: Iterable<any[]>, heads: string[], tick: (n: number) => void): Blob {
  const out = new Out();
  const f = (s: string) => (/[",\r\n]|^\s|\s$/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  // The mark at the front makes Excel read Hindi letters properly.
  out.add(`\ufeff${heads.map(f).join(',')}\r\n`);
  let n = 0;
  for (const r of it) {
    out.add(`${r.map((v) => f(plain(v))).join(',')}\r\n`);
    if (++n % 5000 === 0) tick(n);
  }
  return out.blob('text/csv');
}
function json(it: Iterable<any[]>, heads: string[], out: Out, tick: (n: number) => void) {
  const names = heads.map((x) => JSON.stringify(x));
  const v = (x: any) => (x === null ? 'null' : typeof x === 'bigint' ? (x >= -9007199254740991n && x <= 9007199254740991n ? String(x) : `"${x}"`) : typeof x === 'number' ? (Number.isFinite(x) ? String(x) : 'null') : x instanceof Uint8Array ? `"${dataUrlFree(x)}"` : JSON.stringify(x));
  let n = 0;
  out.add('[');
  for (const r of it) {
    out.add(`${n ? ',' : ''}\n  {${r.map((x, i) => `${names[i]}: ${v(x)}`).join(', ')}}`);
    if (++n % 5000 === 0) tick(n);
  }
  out.add(n ? '\n]' : ']');
}

function dump(only: string | null, tick: (n: number) => void): Blob {
  const out = new Out();
  let n = 0;
  out.add('PRAGMA foreign_keys=OFF;\nBEGIN TRANSACTION;\n');
  const list = all("SELECT name, type, tbl_name, sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' ORDER BY rowid").filter((r) => !only || r[2] === only);
  const inner = new Set(schema().filter((o) => o.inner).map((o) => o.name));
  for (const [name, type, , sql] of list) {
    if (type !== 'table' || inner.has(name)) continue;
    out.add(`${sql};\n`);
    let cols: Col[];
    try {
      cols = colsOf(name).filter((c) => !c.made);
      const heads = cols.map((c) => q(c.name)).join(', ');
      for (const r of rowsOf(`SELECT ${heads} FROM ${q(name)}`)) {
        out.add(`INSERT INTO ${q(name)} (${heads}) VALUES(${r.map(literal).join(',')});\n`);
        if (++n % 5000 === 0) tick(n);
      }
    } catch (e: any) {
      out.add(`-- The rows of ${name} could not be read: ${String(e?.message ?? e)}\n`);
    }
  }
  if (all("SELECT 1 FROM sqlite_master WHERE name = 'sqlite_sequence'").length) {
    out.add('DELETE FROM sqlite_sequence;\n');
    for (const r of all('SELECT name, seq FROM sqlite_sequence')) if (!only || r[0] === only) out.add(`INSERT INTO sqlite_sequence VALUES(${r.map(literal).join(',')});\n`);
  }
  for (const t of ['index', 'trigger', 'view']) for (const [, type, , sql] of list) if (type === t) out.add(`${sql};\n`);
  out.add('COMMIT;\n');
  return out.blob('application/sql');
}

/** Puts the pages of a WAL file into the database, up to the last complete change. */
function mergeWal(base: Uint8Array, wal: Uint8Array): { bytes: Uint8Array; frames: number } {
  const v = new DataView(wal.buffer, wal.byteOffset, wal.byteLength);
  if (wal.length < 32) return { bytes: base, frames: 0 };
  const sign = v.getUint32(0);
  if (sign !== 0x377f0682 && sign !== 0x377f0683) throw new Error('nowal');
  const big = sign === 0x377f0683;
  const size = v.getUint32(8);
  let [a, b] = [0, 0];
  const sum = (from: number, to: number) => {
    for (let i = from; i < to; i += 8) {
      a = (a + v.getUint32(i, !big) + b) >>> 0;
      b = (b + v.getUint32(i + 4, !big) + a) >>> 0;
    }
  };
  sum(0, 24);
  if (a !== v.getUint32(24) || b !== v.getUint32(28)) throw new Error('nowal');
  let pages = 0;
  let good: [number, number][] = [];
  let wait: [number, number][] = [];
  let frames = 0;
  for (let at = 32; at + 24 + size <= wal.length; at += 24 + size) {
    if (v.getUint32(at + 8) !== v.getUint32(16) || v.getUint32(at + 12) !== v.getUint32(20)) break;
    sum(at, at + 8);
    sum(at + 24, at + 24 + size);
    if (a !== v.getUint32(at + 16) || b !== v.getUint32(at + 20)) break;
    wait.push([v.getUint32(at), at + 24]);
    const end = v.getUint32(at + 4);
    if (end) {
      pages = end;
      frames += wait.length;
      good = good.concat(wait);
      wait = [];
    }
  }
  if (!good.length) return { bytes: base, frames: 0 };
  const out = new Uint8Array(pages * size);
  out.set(base.subarray(0, out.length));
  for (const [page, at] of good) if (page <= pages) out.set(wal.subarray(at, at + size), (page - 1) * size);
  return { bytes: out, frames };
}

async function start() {
  if (SQL) return;
  const wasmBinary = await (await fetch(wasmUrl)).arrayBuffer();
  // The library is not a module, so it is run as plain text of this site's own build.
  const init = new Function(`${code}\n;return initSqlJs;`)();
  SQL = await init({ wasmBinary, useOldExtensionFunctions: false });
}

async function open(m: { file: Blob | null; wal: Blob | null }) {
  await start();
  db?.close();
  db = null;
  if (!m.file) {
    db = new SQL.Database();
    return { wal: false, frames: 0 };
  }
  let bytes: Uint8Array<ArrayBuffer>;
  try {
    bytes = new Uint8Array(await m.file.arrayBuffer());
  } catch {
    throw new Error('memory');
  }
  if (!bytes.length) throw new Error('empty');
  if (new TextDecoder('latin1').decode(bytes.subarray(0, 15)) !== 'SQLite format 3') {
    // The first page of a database that is locked with SQLCipher is noise.
    const seen = new Set(bytes.subarray(0, 1024));
    const text = bytes.subarray(0, 512).every((x) => x >= 9 && x < 127);
    throw new Error(!text && bytes.length >= 1024 && bytes.length % 512 === 0 && seen.size > 235 ? 'locked' : 'notdb');
  }
  const wal = bytes[18] === 2 || bytes[19] === 2;
  let frames = 0;
  if (m.wal) {
    const r = mergeWal(bytes, new Uint8Array(await m.wal.arrayBuffer()));
    bytes = r.bytes as any;
    frames = r.frames;
  }
  // Without the shared memory file only the older way of writing works. The content is the same.
  if (bytes[18] === 2 || bytes[19] === 2) bytes[18] = bytes[19] = 1;
  db = new SQL.Database(bytes);
  try {
    all('SELECT count(*) FROM sqlite_master');
  } catch (e: any) {
    db.close();
    db = null;
    throw new Error(/malformed|not a database|corrupt|unsupported/i.test(e?.message) ? 'damaged' : e?.message);
  }
  return { wal, frames };
}

const Kind = { int: /^-?(0|[1-9]\d{0,18})$/, real: /^-?(0|[1-9]\d*)\.\d+$/ };
/** A new table from the rows of a CSV file. Mobile and PIN numbers with a zero in front stay text. */
function bringIn(name: string, heads: string[], data: string[][], tick: (n: number) => void) {
  const kinds = heads.map((_, i) => {
    let kind = '';
    for (const r of data) {
      const v = r[i] ?? '';
      if (v === '') continue;
      const k = Kind.int.test(v) && BigInt(v) <= 9223372036854775807n && BigInt(v) >= -9223372036854775808n ? 'INTEGER' : Kind.real.test(v) && String(Number(v)).length >= v.replace(/0+$/, '').length - 1 ? 'REAL' : 'TEXT';
      if (k === 'TEXT') return 'TEXT';
      if (k === 'REAL') kind = 'REAL';
      else kind ||= 'INTEGER';
    }
    return kind || 'TEXT';
  });
  db.run('SAVEPOINT bring');
  try {
    db.run(`CREATE TABLE ${q(name)} (${heads.map((c, i) => `${q(c)} ${kinds[i]}`).join(', ')})`);
    const st = db.prepare(`INSERT INTO ${q(name)} VALUES (${heads.map(() => '?').join(', ')})`);
    data.forEach((r, n) => {
      st.run(heads.map((_, i) => {
        const v = r[i] ?? '';
        return v === '' ? null : kinds[i] === 'INTEGER' ? BigInt(v) : kinds[i] === 'REAL' ? Number(v) : v;
      }));
      if (n % 5000 === 4999) tick(n + 1);
    });
    st.free();
    db.run('RELEASE bring');
  } catch (e) {
    db.run('ROLLBACK TO bring');
    db.run('RELEASE bring');
    throw e;
  }
  return kinds;
}

/** Changes when something in the database does. */
const state = () => ['total_changes()', '(SELECT schema_version FROM pragma_schema_version)', '(SELECT user_version FROM pragma_user_version)', '(SELECT application_id FROM pragma_application_id)'].map((x) => {
  try {
    return String(all(`SELECT ${x}`)[0][0]);
  } catch {
    return '';
  }
}).join();

const MAX = 1000;
function run(sql: string) {
  const out: { cols: string[]; rows: Cell[][]; more: boolean; sql: string }[] = [];
  let changed = 0;
  let count = 0;
  for (const st of db.iterateStatements(sql)) {
    count++;
    const cols: string[] = st.getColumnNames();
    const list: Cell[][] = [];
    let more = false;
    while (st.step()) {
      if (!cols.length) continue;
      if (list.length >= MAX) {
        more = true;
        break;
      }
      list.push(st.get(null, { useBigInt: true }).map((v: any) => cell(v, '', false)));
    }
    const text = st.getSQL().trim();
    if (cols.length) out.push({ cols, rows: list, more, sql: text });
    else if (/^\s*(--.*\n|\/\*[\s\S]*?\*\/|\s)*(insert|update|delete|replace|with)\b/i.test(text)) changed += db.getRowsModified();
  }
  return { results: out.slice(-20), changed, count };
}

self.onmessage = async (ev) => {
  const m = ev.data;
  const post = (x: any) => self.postMessage({ id: m.id, ...x });
  const tick = (n: number) => post({ tick: n });
  try {
    let r: any = true;
    if (m.type === 'open') r = { ...(await open(m)), schema: schema() };
    else if (m.type === 'schema') r = schema();
    else if (m.type === 'rows') r = rows(m.ask, m.offset, m.limit);
    else if (m.type === 'cell') {
      const [v] = all(`SELECT ${q(m.col)}, typeof(${q(m.col)}) FROM ${q(m.name)} WHERE ${find(m.by)}`, m.key.map(back));
      if (!v) throw new Error('gone');
      r = { value: cell(v[0], '', true), type: v[1] };
    } else if (m.type === 'set') {
      db.run(`UPDATE ${q(m.name)} SET ${q(m.col)} = ${mark(m.value)} WHERE ${find(m.by)}`, [back(m.value), ...m.key.map(back)]);
      if (db.getRowsModified() < 1) throw new Error('gone');
    } else if (m.type === 'remove') {
      db.run(`DELETE FROM ${q(m.name)} WHERE ${find(m.by)}`, m.key.map(back));
    } else if (m.type === 'add') {
      const names = Object.keys(m.values);
      db.run(names.length ? `INSERT INTO ${q(m.name)} (${names.map(q).join(', ')}) VALUES (${names.map((n) => mark(m.values[n])).join(', ')})` : `INSERT INTO ${q(m.name)} DEFAULT VALUES`, names.map((n) => back(m.values[n])));
    } else if (m.type === 'sql') {
      const before = state();
      let out: any;
      try {
        out = run(m.sql);
      } catch (e: any) {
        // What stood before the mistake has been done.
        out = { error: String(e?.message ?? e), results: [], changed: 0, count: 0 };
        if (e instanceof RangeError || /memory|allocation/i.test(out.error)) throw e;
      }
      r = { ...out, touched: state() !== before, schema: schema() };
    }
    else if (m.type === 'bring') r = { kinds: bringIn(m.name, m.heads, m.data, tick), schema: schema() };
    else if (m.type === 'save') {
      try {
        db.run('COMMIT'); // a transaction that somebody forgot to end
      } catch {
        /* there was none */
      }
      r = new Blob([db.export()], { type: 'application/vnd.sqlite3' });
    } else if (m.type === 'export') {
      const one = (name: string, a?: Ask) => {
        const cols = colsOf(name);
        const w = a ? where(a, cols) : { sql: '', params: [] };
        return { heads: cols.map((c) => c.name), it: rowsOf(`SELECT ${cols.map((c) => q(c.name)).join(', ')} FROM ${q(name)}${w.sql}${a ? order(a) : ''}`, w.params) };
      };
      const names: string[] = m.ask ? [m.ask.name] : schema().filter((o) => o.type === 'table' && !o.inner && !o.error).map((o) => o.name);
      if (m.format === 'sql') r = [{ name: m.ask?.name ?? '', blob: dump(m.ask?.name ?? null, tick) }];
      else if (m.format === 'csv') r = names.map((n) => {
        const t = one(n, m.ask);
        return { name: n, blob: csv(t.it, t.heads, tick) };
      });
      else if (m.format === 'json') {
        const out = new Out();
        if (m.ask) {
          const t = one(names[0], m.ask);
          json(t.it, t.heads, out, tick);
        } else {
          out.add('{');
          names.forEach((n, i) => {
            out.add(`${i ? ',' : ''}\n${JSON.stringify(n)}: `);
            const t = one(n);
            json(t.it, t.heads, out, tick);
          });
          out.add('\n}');
        }
        r = [{ name: m.ask?.name ?? '', blob: out.blob('application/json') }];
      } else {
        const X = await import('xlsx');
        const wb = X.utils.book_new();
        const used = new Set<string>();
        const cut: string[] = [];
        for (const n of names) {
          const t = one(n, m.ask);
          const list: unknown[][] = [t.heads];
          for (const x of t.it) {
            if (list.length > 1_048_575) {
              cut.push(n);
              break;
            }
            list.push(x.map((v: any) => (typeof v === 'bigint' ? (v > 999_999_999_999_999n || v < -999_999_999_999_999n ? String(v) : Number(v)) : v instanceof Uint8Array ? dataUrlFree(v.subarray(0, 16_000)) : typeof v === 'string' ? v.slice(0, 32_767) : Number.isFinite(v) || v === null ? v : String(v))));
            if (list.length % 5000 === 0) tick(list.length);
          }
          let title = n.replace(/[\\/?*[\]:]/g, ' ').replace(/^'|'$/g, ' ').slice(0, 31).trim() || 'Sheet';
          for (let i = 2; used.has(title.toLowerCase()); i++) title = `${title.slice(0, 26)} (${i})`;
          used.add(title.toLowerCase());
          X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(list), title);
        }
        if (names.length) r = [{ name: names[0], cut, blob: new Blob([X.write(wb, { type: 'array', bookType: 'xlsx', compression: true }) as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }) }];
        else r = [];
      }
    }
    post({ ok: r });
  } catch (e: any) {
    post({ fail: e instanceof RangeError || /memory|allocation/i.test(e?.message) ? 'memory' : String(e?.message ?? e) });
  }
};
