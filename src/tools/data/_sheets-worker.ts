/** Reads the spreadsheets and does the heavy work, so the page stays quick. One request at a time. */
import { buildXlsx, csvOf, csvSheet, decodeLoose, guessHeader, kindOf, readFile, tableOf, text, type Cell, type Kind, type Look, type OutSheet, type SheetData, type Table } from './_sheets-cells';
import { compareTables, keyText, loose, type CompareSpec, type Diff, type Rules } from './_sheets-compare';
import { distinct, pivot, type Group, type PivotSpec } from './_sheets-pivot';
import { join, onceEach, parseVcf, patchCard, type Contact } from './_sheets-vcf';

export interface SheetInfo {
  name: string;
  hidden: boolean;
  rows: number;
  cols: number;
  /** Guessed row with the column names, 0 = none. */
  header: number;
  noValue: number;
  cut: number;
  /** The first rows as text, to choose the row with the names. */
  top: string[][];
}
export interface Ref {
  book: string;
  sheet: number;
  header: number;
}
export interface TableInfo {
  headers: string[];
  kinds: Kind[];
  count: number;
  /** For each column the first values, as text. */
  sample: string[][];
}
export interface StackSpec {
  parts: Ref[];
  match: 'name' | 'position';
  file: boolean;
  sheet: boolean;
  dedupe: boolean;
}
export interface LookupSpec extends Pick<Rules, 'spaces' | 'caps' | 'zeros' | 'phones'> {
  a: Ref;
  b: Ref;
  keyA: number;
  keyB: number;
  take: number[];
  many: 'first' | 'last' | 'all';
  missing: string;
  rest: boolean;
}
export interface CompareOut {
  both: boolean;
  same: boolean;
  words: { status: string; add: string; del: string; chg: string; same: string; oldRow: string; newRow: string; all: string; changes: string; summary: string; key: string; column: string; old: string; new: string; rows: string; oldFile: string; newFile: string };
  names: [string, string];
}

interface Result {
  headers: string[];
  rows: Cell[][];
}
const post = (m: unknown) => (self as any).postMessage(m);
const books = new Map<string, { name: string; sheets: SheetData[] }>();
const tables = new Map<string, Table>();
let result: Result = { headers: [], rows: [] };
let cmp: { A: Table; B: Table; spec: CompareSpec; list: Diff[]; view: Diff[] } | null = null;
let vcf: string[] = [];

const sheetOf = (r: Ref) => books.get(r.book)!.sheets[r.sheet];
const headerOf = (r: Ref) => (r.header < 0 ? guessHeader(sheetOf(r).rows) : r.header);
function table(r: Ref): Table {
  const k = `${r.book}|${r.sheet}|${headerOf(r)}`;
  let t = tables.get(k);
  if (!t) tables.set(k, (t = tableOf(sheetOf(r), headerOf(r))));
  return t;
}

const fill = (r: Cell[], n: number) => {
  const o = r.slice(0, n);
  while (o.length < n) o.push('');
  return o;
};

const API: Record<string, (a: any, prog: (f: number | null, label?: string) => void) => unknown> = {
  async open({ id, name, file, src }: { id: string; name: string; file?: File; src?: string }) {
    const sheets = src !== undefined ? [csvSheet(name, src)] : await readFile(file!);
    books.set(id, { name, sheets });
    return {
      sheets: sheets.map((s): SheetInfo => {
        const top = s.rows.slice(0, 15).map((r) => r.slice(0, 8).map((c) => text(c).slice(0, 40)));
        return { name: s.name, hidden: s.hidden, rows: s.rows.length, cols: s.width, header: guessHeader(s.rows), noValue: s.noValue, cut: s.cut, top };
      }),
    };
  },
  close({ id }) {
    books.delete(id);
    for (const k of [...tables.keys()]) if (k.startsWith(id + '|')) tables.delete(k);
  },
  table({ ref }: { ref: Ref }): TableInfo {
    const t = table(ref);
    return { headers: t.headers, kinds: t.headers.map((_, j) => kindOf(t.rows, j)), count: t.rows.length, sample: t.headers.map((_, j) => { const o: string[] = []; for (let i = 0; i < t.rows.length && o.length < 60 && i < 3000; i++) { const v = text(t.rows[i][j]).trim(); if (v) o.push(v); } return o; }) };
  },
  /** The whole table as text, with the row in the sheet. */
  texts({ ref, max }: { ref: Ref; max?: number }) {
    const t = table(ref);
    const rows = max ? t.rows.slice(0, max) : t.rows;
    return { headers: t.headers, rows: rows.map((r) => t.headers.map((_, j) => text(r[j]))), at: t.at };
  },
  page({ from, to }: { from: number; to: number }) {
    return result.rows.slice(from, to).map((r) => result.headers.map((_, j) => text(r[j])));
  },

  // --- one long sheet ------------------------------------------------------
  stack(s: StackSpec, prog) {
    const list = s.parts.map((p) => ({ t: table(p), file: books.get(p.book)!.name, sheet: sheetOf(p).name }));
    const headers: string[] = [];
    const where = new Map<string, number>();
    const maps = list.map(({ t }) => {
      const used = new Map<string, number>();
      return t.headers.map((x, j) => {
        if (s.match === 'position') {
          if (headers.length <= j) headers.push(x);
          return j;
        }
        // A name that comes twice in one sheet goes to a column of its own.
        const n = (used.get(loose(x)) ?? 0) + 1;
        used.set(loose(x), n);
        const k = `${loose(x)}|${n}`;
        let i = where.get(k);
        if (i === undefined) {
          where.set(k, (i = headers.length));
          headers.push(x);
        }
        return i;
      });
    });
    const width = headers.length;
    const unique = (n: string) => {
      let x = n;
      for (let k = 2; headers.some((q) => loose(q) === loose(x)); k++) x = `${n} ${k}`;
      return x;
    };
    if (s.file) headers.push(unique('File'));
    if (s.sheet) headers.push(unique('Sheet'));
    const rows: Cell[][] = [];
    const seen = new Set<string>();
    let double = 0;
    const info = list.map(({ t, file, sheet }, p) => {
      prog(p / list.length);
      const map = maps[p];
      let n = 0;
      for (const r of t.rows) {
        const o: Cell[] = new Array(width).fill('');
        for (let j = 0; j < r.length; j++) if (r[j] !== '') o[map[j]] = r[j];
        if (s.dedupe) {
          const k = o.map(text).join('\u0001');
          if (seen.has(k)) {
            double++;
            continue;
          }
          seen.add(k);
        }
        if (s.file) o.push(file);
        if (s.sheet) o.push(sheet);
        rows.push(o);
        n++;
      }
      const has = new Set(map);
      return { file, sheet, rows: n, missing: headers.slice(0, width).filter((_, i) => !has.has(i)) };
    });
    result = { headers, rows };
    return { headers, count: rows.length, double, info, tooLong: rows.length > 1048575 };
  },
  // --- bring columns over ----------------------------------------------------
  lookup(s: LookupSpec, prog) {
    const A = table(s.a);
    const B = table(s.b);
    const key = (c: Cell | undefined) => keyText(typeof c === 'string' ? c.trim() : c, s);
    const at = new Map<string, number[]>();
    B.rows.forEach((r, i) => {
      const k = key(r[s.keyB]);
      if (!k) return;
      const l = at.get(k);
      if (l) l.push(i);
      else at.set(k, [i]);
    });
    prog(0.3);
    const twice = [...at.values()].filter((l) => l.length > 1).map((l) => text(B.rows[l[0]][s.keyB]));
    const nA = A.headers.length;
    const headers = [...A.headers];
    for (const j of s.take) {
      let n = B.headers[j];
      for (let k = 2; headers.some((x) => loose(x) === loose(n)); k++) n = `${B.headers[j]} (${k})`;
      headers.push(n);
    }
    const used = new Set<string>();
    const lost: string[] = [];
    let found = 0;
    const rows = A.rows.map((r) => {
      const o = fill(r, nA);
      const k = key(r[s.keyA]);
      const hit = k ? at.get(k) : undefined;
      if (hit) {
        found++;
        used.add(k);
        for (const j of s.take) {
          if (s.many === 'all' && hit.length > 1) o.push([...new Set(hit.map((i) => text(B.rows[i][j])).filter(Boolean))].join(', '));
          else o.push(B.rows[s.many === 'last' ? hit[hit.length - 1] : hit[0]][j] ?? '');
        }
      } else {
        lost.push(text(r[s.keyA]));
        for (let i = 0; i < s.take.length; i++) o.push(s.missing);
      }
      return o;
    });
    let added = 0;
    if (s.rest)
      B.rows.forEach((r) => {
        const k = key(r[s.keyB]);
        if (k && used.has(k)) return;
        const o: Cell[] = new Array(nA).fill('');
        o[s.keyA] = r[s.keyB] ?? '';
        rows.push([...o, ...s.take.map((j) => r[j] ?? '')]);
        added++;
      });
    result = { headers, rows };
    return { headers, count: rows.length, found, lost: lost.slice(0, 2000), lostCount: lost.length, twice: twice.slice(0, 200), twiceCount: twice.length, added, unused: at.size - used.size };
  },
  // --- compare ----------------------------------------------------------------
  compare({ a, b, spec }: { a: Ref; b: Ref; spec: CompareSpec }, prog) {
    const A = table(a);
    const B = table(b);
    const { list, twice } = compareTables(A, B, spec, prog);
    cmp = { A, B, spec, list, view: list };
    const count = { same: 0, chg: 0, add: 0, del: 0 };
    const cols = spec.pairs.map(() => 0);
    for (const d of list) {
      count[d.s]++;
      for (const k of d.ch) cols[k]++;
    }
    return { count, cols, cells: cols.reduce((x, y) => x + y, 0), twice: twice.slice(0, 50), twiceCount: twice.length };
  },
  view({ states, from, to }: { states: string[]; from: number; to: number }) {
    const c = cmp!;
    if (from === 0) c.view = states.length === 4 ? c.list : c.list.filter((d) => states.includes(d.s));
    const { cols } = columns(c);
    return {
      total: c.view.length,
      rows: c.view.slice(from, to).map((d) => ({
        s: d.s,
        a: d.a < 0 ? 0 : c.A.at[d.a],
        b: d.b < 0 ? 0 : c.B.at[d.b],
        cells: cols.map((q) => {
          const x = d.a < 0 || q.a < 0 ? '' : text(c.A.rows[d.a][q.a]);
          const y = d.b < 0 || q.b < 0 ? '' : text(c.B.rows[d.b][q.b]);
          return q.pair >= 0 && d.ch.includes(q.pair) ? [y, x] : [d.s === 'del' ? x : q.b < 0 ? x : y];
        }),
      })),
    };
  },
  // --- pivot -------------------------------------------------------------------
  pivot({ ref, spec }: { ref: Ref; spec: PivotSpec }, prog) {
    return pivot(table(ref).rows, spec, prog);
  },
  distinct({ ref, col, group }: { ref: Ref; col: number; group: Group }) {
    const l = distinct(table(ref).rows, col, group);
    return { total: l.length, list: l.slice(0, 3000) };
  },
  // --- contacts ----------------------------------------------------------------
  async vcf({ files }: { files: File[] }, prog) {
    vcf = [];
    const contacts: Contact[] = [];
    const versions = new Set<string>();
    let bad = 0;
    const none: string[] = [];
    for (const [i, f] of files.entries()) {
      prog(i / files.length, `Reading ${f.name}…`);
      const src = decodeLoose(new Uint8Array(await f.arrayBuffer()));
      vcf.push(src);
      const r = parseVcf(src, i, (x) => prog((i + x) / files.length));
      if (!r.contacts.length) none.push(f.name);
      bad += r.bad;
      r.versions.forEach((v) => versions.add(v));
      for (const c of r.contacts) contacts.push(c);
    }
    return { contacts, bad, versions: [...versions], none };
  },
  /** The cards as they stood in the file; a group of cards becomes one. */
  vcfOut({ groups }: { groups: Contact[][] }) {
    return new Blob(
      groups.map((g) => {
        const c = g.length > 1 ? join(g) : g[0];
        const best = g.find((x) => x.file === c.file && x.from === c.from)!;
        return patchCard(vcf[c.file].slice(c.from, c.to), onceEach(c), best);
      }),
      { type: 'text/vcard' },
    );
  },
  // --- files --------------------------------------------------------------------
  saveResult({ kind, name }: { kind: 'xlsx' | 'csv'; name: string }, prog) {
    const rows = [result.headers as Cell[], ...result.rows];
    if (kind === 'csv') return new Blob([csvOf(rows)], { type: 'text/csv;charset=utf-8' });
    return buildXlsx([{ name, rows, look: (r) => (r ? '' : 'head'), freeze: 1, filter: 1 }], prog);
  },
  /** A workbook with one sheet for each part, rows as they are. */
  saveSheets({ parts }: { parts: Ref[] }, prog) {
    const many = new Map<string, number>();
    for (const p of parts) many.set(p.book, (many.get(p.book) ?? 0) + 1);
    const alone = new Set(parts.map((p) => p.book)).size === 1;
    return buildXlsx(
      parts.map((p): OutSheet => {
        const s = sheetOf(p);
        const base = books.get(p.book)!.name.replace(/\.[^.]*$/, '');
        const hd = headerOf(p);
        return { name: alone ? s.name : many.get(p.book)! > 1 ? `${base.slice(0, 14)} ${s.name}` : base, rows: s.rows, look: (r): Look => (r === hd - 1 ? 'head' : ''), freeze: hd && hd <= 10 ? hd : 0, filter: hd || undefined };
      }),
      prog,
    );
  },
  build({ sheets }: { sheets: Omit<OutSheet, 'look'>[] & { heads?: number }[] }, prog) {
    return buildXlsx(sheets.map((s: any) => ({ ...s, look: (r: number, c: number): Look => (r < (s.heads ?? 1) ? 'head' : (s.looks?.[r]?.[c] ?? s.rowLook?.[r] ?? '')) })), prog);
  },
  saveCompare({ out }: { out: CompareOut }, prog) {
    const c = cmp!;
    const w = out.words;
    const { cols, names } = columns(c);
    const rows: Cell[][] = [[w.status, w.oldRow, w.newRow, ...names]];
    const looks: Look[][] = [[]];
    const changes: Cell[][] = [[...(c.spec.how === 'key' ? c.spec.keys.map((k) => c.B.headers[k[1]]) : [w.key]), w.oldRow, w.newRow, w.column, w.old, w.new]];
    for (const d of c.list) {
      if (d.s === 'same' && !out.same) continue;
      const ra = d.a < 0 ? null : c.A.rows[d.a];
      const rb = d.b < 0 ? null : c.B.rows[d.b];
      const na = d.a < 0 ? '' : c.A.at[d.a];
      const nb = d.b < 0 ? '' : c.B.at[d.b];
      const row: Cell[] = [w[d.s], na, nb];
      const look: Look[] = d.s === 'same' ? [] : [d.s];
      cols.forEach((q, i) => {
        const x = ra && q.a >= 0 ? (ra[q.a] ?? '') : '';
        const y = rb && q.b >= 0 ? (rb[q.b] ?? '') : '';
        const hit = q.pair >= 0 && d.ch.includes(q.pair);
        row.push(hit && out.both ? `${text(x)} → ${text(y)}` : d.s === 'del' || q.b < 0 ? x : y);
        if (d.s === 'add' || d.s === 'del') look[i + 3] = d.s;
        else if (hit) look[i + 3] = 'chg';
        if (hit) changes.push([...(c.spec.how === 'key' ? c.spec.keys.map((k) => rb![k[1]] ?? '') : [text(rb!.find((v) => v !== '') ?? '')]), na, nb, names[i], x, y]);
      });
      if (d.s === 'add' || d.s === 'del') look[1] = look[2] = d.s;
      rows.push(row);
      looks.push(look);
    }
    const n = { add: 0, del: 0, chg: 0, same: 0 };
    for (const d of c.list) n[d.s]++;
    const sum: Cell[][] = [[w.summary, ''], [w.oldFile, out.names[0]], [w.newFile, out.names[1]], ['', ''], [w.status, w.rows], [w.add, n.add], [w.del, n.del], [w.chg, n.chg], [w.same, n.same]];
    return buildXlsx(
      [
        { name: w.all, rows, look: (r, k) => (r ? (looks[r][k] ?? '') : 'head'), freeze: 1, freezeCols: 1, filter: 1 },
        { name: w.changes, rows: changes, look: (r) => (r ? '' : 'head'), freeze: 1, filter: 1 },
        { name: w.summary, rows: sum, look: (r, k) => (r === 0 ? 'bold' : r === 4 ? 'head' : k ? '' : (({ 5: 'add', 6: 'del', 7: 'chg' })[r] as Look) ?? '') },
      ],
      prog,
    );
  },
};
/** Columns of a comparison: those of the new table in its order, then the ones only the old one has. */
function columns(c: NonNullable<typeof cmp>) {
  const pair = new Map(c.spec.pairs.map(([, j], k) => [j, k]));
  const key = new Map(c.spec.how === 'key' ? c.spec.keys.map(([i, j]) => [j, i]) : []);
  const all = new Set(c.spec.pairs.map((p) => p[0]));
  const left = new Set([...all, ...key.values()]);
  const cols = [
    ...c.B.headers.map((_, j) => ({ a: pair.has(j) ? c.spec.pairs[pair.get(j)!][0] : (key.get(j) ?? -1), b: j, pair: pair.get(j) ?? -1 })),
    ...c.A.headers.map((_, i) => ({ a: i, b: -1, pair: -1 })).filter((q) => !left.has(q.a) && !c.B.headers.some((h) => loose(h) === loose(c.A.headers[q.a]))),
  ];
  return { cols, names: cols.map((q) => (q.b >= 0 ? c.B.headers[q.b] : c.A.headers[q.a])) };
}
API.columns = () => (cmp ? columns(cmp).names : []);

self.onmessage = async (e: MessageEvent) => {
  const { id, method, args } = e.data;
  let last = 0;
  try {
    const out = await API[method](args, (f, label) => {
      const now = Date.now();
      if (now - last < 60 && !label) return;
      last = now;
      post({ id, f, label });
    });
    post({ id, out });
  } catch (err: any) {
    post({ id, error: String(err?.message ?? err) });
  }
};
