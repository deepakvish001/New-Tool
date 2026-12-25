/**
 * CSV Studio worker: holds the whole dataset (column-oriented) off the main thread
 * and answers row-window, sort/filter, profile, chart, clean and export requests.
 */
import { CsvStream, guessDelimiter, inferType, isNumType, isMissing, toNumber, numSummary, type ColType } from './_csvcore';

declare const self: { postMessage(m: any, transfer?: Transferable[]): void; onmessage: ((e: MessageEvent) => void) | null };

let headers: string[] = [];
let cols: string[][] = [];
let types: ColType[] = [];
let nRows = 0;
let view: Uint32Array | null = null;
let numCache: (Float64Array | null)[] = [];
let undo: { headers: string[]; cols: string[][] }[] = [];
let lastQuery: Query = { sort: null, filters: [], search: '' };

export interface Filter {
  col: number;
  op: string;
  value: string;
}
export interface Query {
  sort: { col: number; dir: 'asc' | 'desc' } | null;
  filters: Filter[];
  search: string;
}

const post = (m: any, transfer: Transferable[] = []) => self.postMessage(m, transfer);

function computeTypes() {
  types = headers.map((_, j) => {
    const c = cols[j];
    const sample: string[] = [];
    const step = Math.max(1, Math.floor(nRows / 3000));
    for (let i = 0; i < nRows && sample.length < 3000; i += step) sample.push(c[i]);
    return inferType(sample);
  });
  numCache = headers.map(() => null);
}

function nums(j: number): Float64Array {
  let a = numCache[j];
  if (a) return a;
  a = new Float64Array(nRows);
  const c = cols[j];
  for (let i = 0; i < nRows; i++) a[i] = toNumber(c[i] ?? '');
  numCache[j] = a;
  return a;
}

function meta() {
  return { headers, types, rowCount: nRows, viewCount: view ? view.length : nRows, canUndo: undo.length > 0 };
}

function pushUndo() {
  const cells = nRows * headers.length;
  const max = cells > 3_000_000 ? 1 : 4;
  undo.push({ headers: headers.slice(), cols: cols.map((c) => c.slice()) });
  while (undo.length > max) undo.shift();
}

async function load(msg: any) {
  const { id, file, text, delimiter, header, encoding } = msg;
  headers = [];
  cols = [];
  nRows = 0;
  view = null;
  undo = [];
  lastQuery = { sort: null, filters: [], search: '' };
  let width = 0;
  let headerRow: string[] | null = null;
  let parser: CsvStream | null = null;
  let delim = delimiter && delimiter !== 'auto' ? delimiter : '';
  const onRow = (r: string[]) => {
    if (header && !headerRow) {
      headerRow = r.map((x) => x.trim());
      if (headerRow[0]) headerRow[0] = headerRow[0].replace(/^\ufeff/, '');
      width = r.length;
      for (let j = 0; j < width; j++) cols.push([]);
      return;
    }
    if (r.length > width) {
      for (let j = width; j < r.length; j++) cols.push(new Array(nRows).fill(''));
      width = r.length;
    }
    for (let j = 0; j < width; j++) cols[j].push(j < r.length ? r[j] : '');
    nRows++;
  };
  const size = file ? file.size : text.length;
  const CH = 4 * 1024 * 1024;
  let decoder = new TextDecoder(encoding || 'utf-8');
  let first = true;
  const feed = (chunk: string, final: boolean) => {
    if (first) {
      if (chunk.charCodeAt(0) === 0xfeff) chunk = chunk.slice(1);
      if (!delim) delim = guessDelimiter(chunk.slice(0, 65536));
      parser = new CsvStream(delim, onRow);
      first = false;
    }
    parser!.push(chunk, final);
  };
  if (file) {
    let pos = 0;
    while (pos < size) {
      const end = Math.min(size, pos + CH);
      const buf = new Uint8Array(await file.slice(pos, end).arrayBuffer());
      let chunk = decoder.decode(buf, { stream: end < size });
      if (pos === 0 && !encoding) {
        const bad = (chunk.slice(0, 200000).match(/\ufffd/g) || []).length;
        if (bad > 3) {
          decoder = new TextDecoder('windows-1252');
          chunk = decoder.decode(buf, { stream: end < size });
        }
      }
      feed(chunk, end >= size);
      pos = end;
      post({ type: 'progress', id, frac: pos / size, rows: nRows });
    }
    if (size === 0) feed('', true);
  } else {
    const step = 2_000_000;
    for (let p = 0; p < Math.max(1, text.length); p += step) {
      feed(text.slice(p, p + step), p + step >= text.length);
      post({ type: 'progress', id, frac: Math.min(1, (p + step) / Math.max(1, text.length)), rows: nRows });
    }
  }
  const hr: string[] = headerRow ?? [];
  const seen = new Map<string, number>();
  headers = Array.from({ length: width }, (_, j) => {
    let name = (hr[j] ?? '').trim() || `Column ${j + 1}`;
    const k = seen.get(name) ?? 0;
    seen.set(name, k + 1);
    if (k) name = `${name}_${k + 1}`;
    return name;
  });
  while (cols.length < width) cols.push(new Array(nRows).fill(''));
  computeTypes();
  post({ type: 'loaded', id, ...meta(), delimiter: delim, encoding: decoder.encoding, quoteErrors: (parser as CsvStream | null)?.quoteErrors ?? 0 });
}

function rowMatches(i: number, filters: Filter[], search: string, numF: (Float64Array | null)[], res: (RegExp | null)[]): boolean {
  if (search) {
    let hit = false;
    for (let j = 0; j < cols.length; j++) {
      const v = cols[j][i];
      if (v && v.toLowerCase().includes(search)) {
        hit = true;
        break;
      }
    }
    if (!hit) return false;
  }
  for (let k = 0; k < filters.length; k++) {
    const f = filters[k];
    const raw = cols[f.col]?.[i] ?? '';
    const v = raw.toLowerCase();
    const q = f.value.toLowerCase();
    let ok: boolean;
    switch (f.op) {
      case 'contains':
        ok = v.includes(q);
        break;
      case 'not-contains':
        ok = !v.includes(q);
        break;
      case 'equals':
        ok = v.trim() === q.trim();
        break;
      case 'not-equals':
        ok = v.trim() !== q.trim();
        break;
      case 'starts':
        ok = v.startsWith(q);
        break;
      case 'ends':
        ok = v.endsWith(q);
        break;
      case 'empty':
        ok = isMissing(raw);
        break;
      case 'not-empty':
        ok = !isMissing(raw);
        break;
      case 'regex':
        ok = !!res[k]?.test(raw);
        break;
      case 'gt':
      case 'gte':
      case 'lt':
      case 'lte': {
        const a = numF[k] ? numF[k]![i] : toNumber(raw);
        const b = toNumber(f.value);
        if (Number.isNaN(a) || Number.isNaN(b)) {
          // fall back to string comparison (e.g. dates)
          const c = raw.localeCompare(f.value, undefined, { numeric: true });
          ok = f.op === 'gt' ? c > 0 : f.op === 'gte' ? c >= 0 : f.op === 'lt' ? c < 0 : c <= 0;
          if (!raw) ok = false;
        } else ok = f.op === 'gt' ? a > b : f.op === 'gte' ? a >= b : f.op === 'lt' ? a < b : a <= b;
        break;
      }
      default:
        ok = true;
    }
    if (!ok) return false;
  }
  return true;
}

function query(q: Query) {
  lastQuery = q;
  const filters = q.filters.filter((f) => f.col >= 0 && f.col < cols.length && (f.op === 'empty' || f.op === 'not-empty' || f.value !== ''));
  const search = q.search.trim().toLowerCase();
  let idx: Uint32Array;
  if (!filters.length && !search) {
    idx = new Uint32Array(nRows);
    for (let i = 0; i < nRows; i++) idx[i] = i;
  } else {
    const numF = filters.map((f) => (['gt', 'gte', 'lt', 'lte'].includes(f.op) && isNumType(types[f.col]) ? nums(f.col) : null));
    const res = filters.map((f) => {
      if (f.op !== 'regex') return null;
      try {
        return new RegExp(f.value, 'i');
      } catch {
        throw new Error(`Invalid regular expression: ${f.value}`);
      }
    });
    const tmp = new Uint32Array(nRows);
    let n = 0;
    for (let i = 0; i < nRows; i++) if (rowMatches(i, filters, search, numF, res)) tmp[n++] = i;
    idx = tmp.slice(0, n);
  }
  if (q.sort && q.sort.col < cols.length) {
    const j = q.sort.col;
    const dir = q.sort.dir === 'desc' ? -1 : 1;
    if (isNumType(types[j])) {
      const a = nums(j);
      idx.sort((x, y) => {
        const ax = a[x];
        const ay = a[y];
        const nx = Number.isNaN(ax);
        const ny = Number.isNaN(ay);
        if (nx || ny) return nx === ny ? x - y : nx ? 1 : -1;
        return (ax - ay) * dir || x - y;
      });
    } else {
      const c = cols[j];
      const keys = new Array<string>(nRows);
      for (const i of idx) keys[i] = (c[i] ?? '').trim().toLowerCase();
      const coll = idx.length <= 150_000 ? new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }).compare : null;
      idx.sort((x, y) => {
        const kx = keys[x];
        const ky = keys[y];
        if (!kx || !ky) return !kx && !ky ? x - y : !kx ? 1 : -1;
        const r = coll ? coll(kx, ky) : kx < ky ? -1 : kx > ky ? 1 : 0;
        return r * dir || x - y;
      });
    }
  }
  const identity = !filters.length && !search && !q.sort;
  view = identity ? null : idx;
  return view ? view.length : nRows;
}

function rowAt(vi: number): number {
  return view ? view[vi] : vi;
}

function getRows(start: number, end: number): string[][] {
  const out: string[][] = [];
  const total = view ? view.length : nRows;
  for (let v = start; v < Math.min(end, total); v++) {
    const i = rowAt(v);
    const r = new Array<string>(cols.length);
    for (let j = 0; j < cols.length; j++) r[j] = cols[j][i] ?? '';
    out.push(r);
  }
  return out;
}

function profile(useView: boolean) {
  const idx = useView && view ? view : null;
  const total = idx ? idx.length : nRows;
  return headers.map((name, j) => {
    const c = cols[j];
    let missing = 0;
    const counts = new Map<string, number>();
    let minLen = Infinity,
      maxLen = 0,
      sumLen = 0;
    const numVals: number[] = [];
    let capped = false;
    for (let v = 0; v < total; v++) {
      const i = idx ? idx[v] : v;
      const raw = c[i] ?? '';
      if (isMissing(raw)) {
        missing++;
        continue;
      }
      const s = raw.trim();
      if (!capped) {
        counts.set(s, (counts.get(s) ?? 0) + 1);
        if (counts.size > 200_000) capped = true;
      }
      const L = s.length;
      if (L < minLen) minLen = L;
      if (L > maxLen) maxLen = L;
      sumLen += L;
      if (isNumType(types[j])) {
        const x = toNumber(s);
        if (!Number.isNaN(x)) numVals.push(x);
      }
    }
    const present = total - missing;
    const top = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 10);
    const num = isNumType(types[j]) && numVals.length ? numSummary(numVals, 24) : null;
    let dateRange: [string, string] | null = null;
    if (types[j] === 'date' && counts.size) {
      const ks = [...counts.keys()].sort();
      dateRange = [ks[0], ks[ks.length - 1]];
    }
    return {
      name,
      type: types[j],
      count: total,
      missing,
      unique: capped ? -1 : counts.size,
      top,
      minLen: present ? minLen : 0,
      maxLen,
      avgLen: present ? sumLen / present : 0,
      num,
      dateRange,
    };
  });
}

function chart(m: any) {
  const { kind, x, y, agg, limit, bins, sortBy } = m;
  const idx = view;
  const total = idx ? idx.length : nRows;
  const at = (v: number) => (idx ? idx[v] : v);
  if (kind === 'histogram') {
    const a = nums(x);
    const vals: number[] = [];
    for (let v = 0; v < total; v++) {
      const n = a[at(v)];
      if (!Number.isNaN(n)) vals.push(n);
    }
    const s = numSummary(vals, bins || 20);
    return { labels: s.hist.map((b) => `${fmtN(b.from)}–${fmtN(b.to)}`), series: [{ name: headers[x], data: s.hist.map((b) => b.count) }] };
  }
  if (kind === 'scatter') {
    const ax = nums(x);
    const ys: number[] = Array.isArray(y) ? y : [y];
    const step = Math.max(1, Math.floor(total / 5000));
    return {
      points: ys.map((yy) => {
        const ay = nums(yy);
        const pts: { x: number; y: number }[] = [];
        for (let v = 0; v < total; v += step) {
          const i = at(v);
          if (!Number.isNaN(ax[i]) && !Number.isNaN(ay[i])) pts.push({ x: ax[i], y: ay[i] });
        }
        return { name: headers[yy], data: pts };
      }),
      sampled: step > 1,
    };
  }
  // grouped: bar/line/pie
  const ys: number[] = (Array.isArray(y) ? y : [y]).filter((v: number) => v >= 0);
  const groups = new Map<string, { n: number; s: number[]; mn: number[]; mx: number[]; c: number[] }>();
  const cx = cols[x];
  const ay = ys.map((j) => nums(j));
  for (let v = 0; v < total; v++) {
    const i = at(v);
    const key = (cx[i] ?? '').trim() || '(empty)';
    let g = groups.get(key);
    if (!g) {
      g = { n: 0, s: ys.map(() => 0), mn: ys.map(() => Infinity), mx: ys.map(() => -Infinity), c: ys.map(() => 0) };
      groups.set(key, g);
      if (groups.size > 100_000) break;
    }
    g.n++;
    for (let k = 0; k < ys.length; k++) {
      const val = ay[k][i];
      if (Number.isNaN(val)) continue;
      g.s[k] += val;
      g.c[k]++;
      if (val < g.mn[k]) g.mn[k] = val;
      if (val > g.mx[k]) g.mx[k] = val;
    }
  }
  const value = (g: any, k: number) =>
    agg === 'count' || !ys.length ? g.n : agg === 'sum' ? g.s[k] : agg === 'avg' ? (g.c[k] ? g.s[k] / g.c[k] : 0) : agg === 'min' ? (g.c[k] ? g.mn[k] : 0) : g.c[k] ? g.mx[k] : 0;
  let entries = [...groups.entries()];
  const numericX = isNumType(types[x]) || types[x] === 'date';
  if (sortBy === 'value') entries.sort((a, b) => value(b[1], 0) - value(a[1], 0));
  else if (sortBy === 'label' || numericX) entries.sort((a, b) => a[0].localeCompare(b[0], undefined, { numeric: true }));
  const totalGroups = entries.length;
  if (limit && entries.length > limit) entries = entries.slice(0, limit);
  const series = (ys.length && agg !== 'count' ? ys : [-1]).map((j, k) => ({
    name: j < 0 ? 'Count' : `${headers[j]} (${agg})`,
    data: entries.map(([, g]) => value(g, k)),
  }));
  return { labels: entries.map((e) => e[0]), series, totalGroups };
}
const fmtN = (n: number) => (Math.abs(n) >= 1000 ? n.toLocaleString('en-US', { maximumFractionDigits: 0 }) : n.toLocaleString('en-US', { maximumFractionDigits: 2 }));

function titleCase(s: string) {
  return s.toLowerCase().replace(/(^|[\s\-_/(])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
}

function clean(op: any): string {
  const all = (j: number | null | undefined) => (j === null || j === undefined || j < 0 ? headers.map((_, k) => k) : [j]);
  let changed = 0;
  const mapCells = (cs: number[], fn: (v: string) => string) => {
    for (const j of cs) {
      const c = cols[j];
      for (let i = 0; i < nRows; i++) {
        const v = c[i];
        const nv = fn(v);
        if (nv !== v) {
          c[i] = nv;
          changed++;
        }
      }
      numCache[j] = null;
    }
  };
  const keepRows = (keep: (i: number) => boolean) => {
    const idx: number[] = [];
    for (let i = 0; i < nRows; i++) if (keep(i)) idx.push(i);
    const removed = nRows - idx.length;
    cols = cols.map((c) => idx.map((i) => c[i]));
    nRows = idx.length;
    return removed;
  };
  pushUndo();
  switch (op.op) {
    case 'trim':
      mapCells(all(op.col), (v) => v.trim());
      return `Trimmed spaces in ${changed.toLocaleString()} cells`;
    case 'collapse':
      mapCells(all(op.col), (v) => v.replace(/\s+/g, ' ').trim());
      return `Normalized spaces in ${changed.toLocaleString()} cells`;
    case 'case': {
      const f = op.mode === 'upper' ? (v: string) => v.toUpperCase() : op.mode === 'lower' ? (v: string) => v.toLowerCase() : titleCase;
      mapCells(all(op.col), f);
      return `Changed case in ${changed.toLocaleString()} cells`;
    }
    case 'replace': {
      let re: RegExp;
      try {
        re = op.regex ? new RegExp(op.find, op.caseSensitive ? 'g' : 'gi') : new RegExp(op.find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), op.caseSensitive ? 'g' : 'gi');
      } catch (e: any) {
        undo.pop();
        throw new Error('Invalid regular expression: ' + e.message);
      }
      if (!op.find) {
        undo.pop();
        throw new Error('Enter the text to find');
      }
      mapCells(all(op.col), (v) => v.replace(re, op.replace ?? ''));
      return `Replaced text in ${changed.toLocaleString()} cells`;
    }
    case 'fill': {
      const cs = all(op.col);
      for (const j of cs) {
        const c = cols[j];
        let fillV = op.value ?? '';
        if (op.mode === 'mean' || op.mode === 'median') {
          const a = Array.from(nums(j)).filter((x) => !Number.isNaN(x));
          const s = numSummary(a, 1);
          const v = op.mode === 'mean' ? s.mean : s.median;
          fillV = Number.isFinite(v) ? String(Math.round(v * 1e6) / 1e6) : '';
        } else if (op.mode === 'mode') {
          const m = new Map<string, number>();
          for (const v of c) if (!isMissing(v)) m.set(v, (m.get(v) ?? 0) + 1);
          fillV = [...m].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
        }
        let prev = '';
        for (let i = 0; i < nRows; i++) {
          if (isMissing(c[i])) {
            const nv = op.mode === 'previous' ? prev : fillV;
            if (nv !== c[i]) {
              c[i] = nv;
              changed++;
            }
          }
          prev = c[i];
        }
        numCache[j] = null;
      }
      return `Filled ${changed.toLocaleString()} empty cells`;
    }
    case 'dedupe': {
      const keys: number[] = op.cols?.length ? op.cols : headers.map((_, k) => k);
      const seen = new Set<string>();
      const removed = keepRows((i) => {
        const k = keys.map((j) => (op.loose ? (cols[j][i] ?? '').trim().toLowerCase() : cols[j][i])).join('\u0001');
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
      numCache = headers.map(() => null);
      return `Removed ${removed.toLocaleString()} duplicate rows`;
    }
    case 'empty-rows': {
      const removed = keepRows((i) => cols.some((c) => !isMissing(c[i])));
      numCache = headers.map(() => null);
      return `Removed ${removed.toLocaleString()} empty rows`;
    }
    case 'keep-view': {
      if (!view) {
        undo.pop();
        return 'No filter is active; nothing removed';
      }
      const set = new Uint8Array(nRows);
      for (const i of view) set[i] = 1;
      const order = Array.from(view);
      const removed = nRows - order.length;
      cols = cols.map((c) => order.map((i) => c[i]));
      nRows = order.length;
      numCache = headers.map(() => null);
      return `Kept ${nRows.toLocaleString()} rows, removed ${removed.toLocaleString()}`;
    }
    case 'drop-cols': {
      const drop = new Set<number>(op.cols);
      headers = headers.filter((_, j) => !drop.has(j));
      cols = cols.filter((_, j) => !drop.has(j));
      computeTypes();
      return `Removed ${drop.size} column(s)`;
    }
    case 'rename': {
      headers = headers.slice();
      headers[op.col] = String(op.name || headers[op.col]);
      return `Renamed column to "${headers[op.col]}"`;
    }
    case 'retype':
      computeTypes();
      return 'Column types re-detected';
    default:
      undo.pop();
      throw new Error('Unknown operation');
  }
}

function exportData(m: any): Blob {
  const { format, useView, delimiter } = m;
  const total = useView && view ? view.length : nRows;
  const at = (v: number) => (useView && view ? view[v] : v);
  const parts: string[] = [];
  let buf: string[] = [];
  const flush = () => {
    parts.push(buf.join(''));
    buf = [];
  };
  if (format === 'json' || format === 'ndjson') {
    const nt = types.map((t) => isNumType(t));
    const conv = (j: number, v: string) => {
      if (nt[j]) {
        const n = toNumber(v);
        return Number.isNaN(n) ? (v === '' ? null : v) : Math.abs(n) > Number.MAX_SAFE_INTEGER ? v : n; // long IDs keep every digit
      }
      if (types[j] === 'boolean') return /^(true|yes)$/i.test(v.trim()) ? true : /^(false|no)$/i.test(v.trim()) ? false : v;
      return v;
    };
    if (format === 'json') buf.push('[\n');
    for (let v = 0; v < total; v++) {
      const i = at(v);
      const o: Record<string, unknown> = {};
      for (let j = 0; j < headers.length; j++) o[headers[j]] = conv(j, cols[j][i] ?? '');
      buf.push((format === 'json' ? '  ' : '') + JSON.stringify(o) + (format === 'json' ? (v < total - 1 ? ',\n' : '\n') : '\n'));
      if (buf.length > 5000) flush();
    }
    if (format === 'json') buf.push(']\n');
    flush();
    return new Blob(parts, { type: format === 'json' ? 'application/json' : 'application/x-ndjson' });
  }
  const d = delimiter || (format === 'tsv' ? '\t' : ',');
  const esc = (s: string) => (s.includes(d) || s.includes('"') || s.includes('\n') || s.includes('\r') ? '"' + s.replace(/"/g, '""') + '"' : s);
  buf.push(headers.map(esc).join(d) + '\n');
  for (let v = 0; v < total; v++) {
    const i = at(v);
    let line = '';
    for (let j = 0; j < headers.length; j++) line += (j ? d : '') + esc(cols[j][i] ?? '');
    buf.push(line + '\n');
    if (buf.length > 5000) flush();
  }
  flush();
  return new Blob(parts, { type: format === 'tsv' ? 'text/tab-separated-values' : 'text/csv;charset=utf-8' });
}

self.onmessage = async (e: MessageEvent) => {
  const m = e.data;
  const id = m.id;
  try {
    switch (m.type) {
      case 'load':
        await load(m);
        break;
      case 'rows':
        post({ type: 'result', id, rows: getRows(m.start, m.end) });
        break;
      case 'query':
        post({ type: 'result', id, count: query(m.query) });
        break;
      case 'profile':
        post({ type: 'result', id, profile: profile(!!m.useView) });
        break;
      case 'chart':
        post({ type: 'result', id, chart: chart(m) });
        break;
      case 'clean': {
        const message = clean(m.op);
        let count = nRows;
        try {
          count = query({ ...lastQuery, sort: lastQuery.sort && lastQuery.sort.col < headers.length ? lastQuery.sort : null, filters: lastQuery.filters.filter((f) => f.col < headers.length) });
        } catch {
          view = null;
        }
        post({ type: 'result', id, message, ...meta(), viewCount: count });
        break;
      }
      case 'undo': {
        const u = undo.pop();
        if (u) {
          headers = u.headers;
          cols = u.cols;
          nRows = cols[0]?.length ?? 0;
          computeTypes();
          view = null;
          lastQuery = { sort: null, filters: [], search: '' };
        }
        post({ type: 'result', id, message: u ? 'Undone' : 'Nothing to undo', ...meta() });
        break;
      }
      case 'export':
        post({ type: 'result', id, blob: exportData(m) });
        break;
      case 'all-rows': {
        const total = m.useView && view ? view.length : nRows;
        post({ type: 'result', id, headers, rows: getRowsFrom(m.useView, total) });
        break;
      }
      case 'cardinality': {
        const lim = Math.min(nRows, 20000);
        const card = cols.map((c) => {
          const set = new Set<string>();
          for (let i = 0; i < lim && set.size <= 1000; i++) set.add(c[i]);
          return set.size;
        });
        post({ type: 'result', id, card });
        break;
      }
      case 'values': {
        // distinct values of a column (for filter suggestions)
        const c = cols[m.col] ?? [];
        const counts = new Map<string, number>();
        for (let i = 0; i < nRows && counts.size < 5000; i++) counts.set(c[i], (counts.get(c[i]) ?? 0) + 1);
        post({ type: 'result', id, values: [...counts].sort((a, b) => b[1] - a[1]).slice(0, 200) });
        break;
      }
      default:
        throw new Error('Unknown request ' + m.type);
    }
  } catch (err: any) {
    post({ type: 'error', id, message: err?.message ?? String(err) });
  }
};

function getRowsFrom(useView: boolean, total: number) {
  const out: string[][] = [];
  for (let v = 0; v < total; v++) {
    const i = useView && view ? view[v] : v;
    out.push(cols.map((c) => c[i] ?? ''));
  }
  return out;
}
