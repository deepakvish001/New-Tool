/** Tables of a PDF for spreadsheets: joins them over pages, reads the numbers and writes .xlsx and .csv. */
import JSZip from 'jszip';
import { columnsOf, longRules, openTable, openTables, ruledTables, textColumns, toLines, type Table } from './_office-tables';
import { inside, type PageData, type Word } from './_office-read';
import { cellText, Lexicon } from './_office-flow';
import { esc } from './_office-docx';

export interface Grid {
  /** Pages it stands on, from 1. */
  pages: number[];
  rows: string[][];
  /** Merged cells: row, column, rows, columns. */
  spans: [number, number, number, number][];
  /** Rows at the top that hold the column titles. */
  head: number;
}
interface Found {
  t: Table;
  page: PageData;
  /** What stands above and below it on the page, with # for every number: lines of text and other tables. */
  above: string[];
  below: string[];
  tablesAbove: string[];
  tablesBelow: string[];
}

/** All tables of a page from top to bottom. */
export function pageTables(p: PageData): Found[] {
  const { tables, rest, hor } = ruledTables(p);
  const out: Table[] = [];
  for (const t of tables) {
    if (t.xs.length > 2 && t.ys.length > 2) out.push(t);
    else if (t.cells.length <= 2 || t.xs.length === 2) {
      // A box around text can hold a table without lines.
      const lines = toLines(t.cells.flatMap((c) => c.lines.flatMap((l) => l.words)));
      const inner = openTables(lines, hor, p.fills).tables;
      out.push(...inner);
      if (!inner.length && t.xs.length > 2) out.push(t);
    } else out.push(t);
  }
  const scan = (words: typeof rest, depth: number) => {
    const s = depth < 4 ? textColumns(words, [...tables, ...longRules(hor, p.w)]) : null;
    if (!s) {
      if (words.length) out.push(...openTables(toLines(words), hor, p.fills).tables);
      return;
    }
    const mid = (y: number) => y >= s.y0 && y <= s.y1;
    scan(words.filter((w) => w.y - w.size * 0.3 < s.y0), depth + 1);
    scan(words.filter((w) => mid(w.y - w.size * 0.3) && (w.x0 + w.x1) / 2 < s.x), depth + 1);
    scan(words.filter((w) => mid(w.y - w.size * 0.3) && (w.x0 + w.x1) / 2 >= s.x), depth + 1);
    scan(words.filter((w) => w.y - w.size * 0.3 > s.y1), depth + 1);
  };
  scan(rest, 0);
  const highest = Math.min(...out.map((t) => t.y0));
  // One filled cell is enough for the end of an entry that began on the page before.
  const good = out.filter((t) => t.cells.filter((c) => c.lines.length).length >= (t.ruled && t.xs.length > 3 && t.y0 === highest ? 1 : 2));
  good.sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);
  const free = p.words.filter((w) => !good.some((o) => inside(o, (w.x0 + w.x1) / 2, w.y - w.size * 0.3)));
  const lines = (words: Word[]) => toLines(words).map((l) => shape(l.words.map((w) => w.t).join(' ')));
  return good.map((t) => {
    const others = good.filter((o) => o !== t);
    return {
      t,
      page: p,
      above: lines(free.filter((w) => w.y < t.y0 + 1)),
      below: lines(free.filter((w) => w.y > t.y1)),
      tablesAbove: others.filter((o) => o.y0 < t.y0 - 2).map((o) => shape(textOf(o))),
      tablesBelow: others.filter((o) => o.y1 > t.y1 + 2).map((o) => shape(textOf(o))),
    };
  });
}
const shape = (s: string) => s.replace(/\d+/g, '#');
const textOf = (t: Table) => t.cells.map((c) => c.lines.map((l) => l.words.map((w) => w.t).join(' ')).join(' ')).join('|');

/** Only a header stands above b, only a footer below a: what comes again on both pages does not count. */
function goesOn(a: Found, b: Found, prev: Found[], next: Found[]): boolean {
  const seen = (l: Found[]) => new Set(l.flatMap((f) => [...f.above, ...f.below, ...f.tablesAbove, ...f.tablesBelow, shape(textOf(f.t))]));
  const old = seen(prev);
  const coming = seen(next);
  return !b.tablesAbove.some((t) => !old.has(t)) && !a.tablesBelow.some((t) => !coming.has(t)) && b.above.filter((l) => !old.has(l)).length <= 6 && a.below.filter((l) => !coming.has(l)).length <= 5;
}
/** The address block of a statement, which stands on every page as a table of its own. */
const again = (a: Table, b: Table) => Math.abs(a.y0 - b.y0) < 6 && Math.abs(a.x0 - b.x0) < 6 && a.cells.length === b.cells.length && plain(a) === plain(b);
const plain = (t: Table) => textOf(t).replace(/((?:page|पेज|पृष्ठ)[^|\d]{0,12})\d+(\s*(?:\/|of)\s*\d+)?/gi, '$1#');

const flat = (row: string[]) => row.join('|').toLowerCase().replace(/[\s|]+/g, '');

function toRows(t: Table, lex: Lexicon): { rows: string[][]; spans: Grid['spans'] } {
  const nr = t.ys.length - 1;
  const nc = t.xs.length - 1;
  const rows = Array.from({ length: nr }, () => Array<string>(nc).fill(''));
  const spans: Grid['spans'] = [];
  const edges = t.xs.slice(1).map((x, c) => {
    const e = t.cells.filter((q) => q.c === c && q.cs === 1).flatMap((q) => q.lines.map((l) => l.x1));
    return e.length > 1 ? Math.max(...e) : x;
  });
  // Some banks fill each line to its last letter and break words anywhere: then every line but the last ends at the same place.
  const broken = edges.map((_, c) => {
    const cells = t.cells.filter((q) => q.c === c && q.cs === 1 && q.lines.length > 1);
    const cut = new Map(cells.flatMap((q) => q.lines.slice(0, -1)).map((l) => [l.words.map((w) => w.t).join(' '), l]));
    const all = [...cut.values()];
    const end = Math.max(...all.map((l) => l.x1));
    return all.length > 3 && all.filter((l) => end - l.x1 < l.size * 0.85).length >= all.length * 0.9 && all.some((l) => /[A-Za-z\d]$/.test(l.words[l.words.length - 1].t));
  });
  for (const c of t.cells) {
    rows[c.r][c.c] = cellText(t, c, lex, edges, broken[c.c]);
    if (c.rs > 1 || c.cs > 1) spans.push([c.r, c.c, c.rs, c.cs]);
  }
  return { rows, spans };
}

/** Same columns: the edges fall on the same places. */
function sameColumns(a: Table, b: Table): boolean {
  if (a.xs.length !== b.xs.length) return false;
  return a.xs.every((x, i) => Math.abs(x - b.xs[i]) < (a.ruled ? 5 : 14));
}

/** Drops empty columns and rows, which double lines and wide borders leave behind. */
function tidy(g: { rows: string[][]; spans: Grid['spans'] }) {
  const nc = g.rows[0]?.length ?? 0;
  const keepC = Array.from({ length: nc }, (_, c) => g.rows.some((r) => r[c]));
  const keepR = g.rows.map((r) => r.some(Boolean));
  const at = (keep: boolean[], i: number) => keep.slice(0, i).filter(Boolean).length;
  g.spans = g.spans
    .map(([r, c, rs, cs]) => [at(keepR, r), at(keepC, c), keepR.slice(r, r + rs).filter(Boolean).length, keepC.slice(c, c + cs).filter(Boolean).length] as [number, number, number, number])
    .filter(([, , rs, cs]) => rs > 0 && cs > 0 && (rs > 1 || cs > 1));
  g.rows = g.rows.filter((_, r) => keepR[r]).map((r) => r.filter((_, c) => keepC[c]));
}

export function headRows(rows: string[][], spans: Grid['spans']): number {
  if (rows.length < 2) return 0;
  const digits = (r: string[]) => r.filter((v) => /\d/.test(v)).length;
  if (digits(rows[0]) > rows[0].length * 0.2 || rows[0].filter(Boolean).length < 2) return 0;
  // A title of two rows is known by cells that reach over both.
  const deep = Math.max(1, ...spans.filter((s) => s[0] === 0).map((s) => s[2]));
  return Math.min(deep, 4, rows.length - 1);
}

export function buildGrids(found: Found[], lex: Lexicon, merge: boolean): Grid[] {
  const groups: Found[][] = [];
  /** Pages on which a table stands again word for word. */
  const copies = new Map<Found[], Found[]>();
  const byPage = new Map<number, Found[]>();
  for (const f of found) byPage.set(f.page.index, [...(byPage.get(f.page.index) ?? []), f]);
  const lastOf = (g: Found[]) => (copies.get(g) ?? g).slice(-1)[0];
  for (const f of found) {
    const prev = byPage.get(f.page.index - 1) ?? [];
    const twin = merge && prev.length ? groups.filter((q) => lastOf(q).page.index + 1 === f.page.index && again(lastOf(q).t, f.t)).pop() : undefined;
    if (twin) {
      copies.set(twin, [...(copies.get(twin) ?? []), f]);
      continue;
    }
    const next = byPage.get(f.page.index)!;
    const fits = (g: Found[]): boolean => {
      const p = g[g.length - 1];
      if (copies.has(g) || p.page.index + 1 !== f.page.index || Math.abs(p.page.w - f.page.w) >= 3 || p.t.ruled !== f.t.ruled || !goesOn(p, f, prev, next)) return false;
      if (sameColumns(p.t, f.t)) return true;
      if (!p.t.src || !f.t.src) return false;
      // A column that is empty on one page is found when both pages are looked at together.
      const n = columnsOf([...g.flatMap((q) => q.t.src!), ...f.t.src]).length;
      return n >= Math.max(p.t.gaps!.length, f.t.gaps!.length) && Math.abs(p.t.x0 - f.t.x0) < 25;
    };
    const host = merge && prev.length ? groups.slice(-40).filter(fits).pop() : undefined;
    if (host) host.push(f);
    else groups.push([f]);
  }
  const out: Grid[] = [];
  for (const g of groups) {
    let parts = g.map((f) => f.t);
    if (g.length > 1 && !parts[0].ruled) {
      const gaps = columnsOf(parts.flatMap((t) => t.src!));
      parts = g.map((f) => openTable(f.t.src!, f.page.hor, [], gaps) ?? f.t);
    }
    const all: { rows: string[][]; spans: Grid['spans'] } = { rows: [], spans: [] };
    let title: string[] = [];
    parts.forEach((t, k) => {
      const q = toRows(t, lex);
      let skip = 0;
      if (!k) title = q.rows.slice(0, 4).map(flat);
      else {
        // The title rows come again on every page.
        while (skip < q.rows.length && skip < title.length && title[skip] && flat(q.rows[skip]) === title[skip]) skip++;
        // Text at the top of a page that belongs to the last entry of the page before.
        const row = q.rows[skip];
        const old = all.rows[all.rows.length - 1];
        if (row && old && !row[0] && old[0] && row.filter(Boolean).length <= Math.max(1, row.length * 0.34) && !row.some((v) => /^[\d,.\s]+$/.test(v))) {
          row.forEach((v, c) => v && (old[c] = old[c] ? `${old[c]} ${v}` : v));
          skip++;
        }
      }
      const at = all.rows.length;
      all.rows.push(...q.rows.slice(skip).map((r) => (all.rows[0] && r.length !== all.rows[0].length ? Array.from({ length: all.rows[0].length }, (_, c) => r[c] ?? '') : r)));
      for (const [r, c, rs, cs] of q.spans) if (r >= skip) all.spans.push([r - skip + at, c, rs, cs]);
    });
    tidy(all);
    if (!all.rows.length || all.rows[0].length < 2) continue;
    out.push({ pages: [...g, ...(copies.get(g) ?? [])].map((f) => f.page.index + 1), rows: all.rows, spans: all.spans, head: headRows(all.rows, all.spans) });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Numbers
// ---------------------------------------------------------------------------
export interface Num {
  v: number;
  /** Digits after the point. */
  d: number;
  grouped: 'in' | 'west' | '';
  unit: string;
  side: '' | 'Dr' | 'Cr';
  pct: boolean;
}
const INDIAN = /^\d{1,2}(,\d{2})*,\d{3}$/;
const WEST = /^\d{1,3}(,\d{3})+$/;

/** Reads an amount. Codes, dates, account numbers and numbers with leading zeros are not amounts. */
export function readNumber(raw: string): Num | null {
  let s = raw.trim().replace(/[\u00A0\u202F]/g, ' ').replace(/[−–]/g, '-');
  if (!/\d/.test(s) || s.length > 32) return null;
  let side: Num['side'] = '';
  let neg = false;
  const m = /^(.*\d[).]?)\s*\(?(dr|cr)\.?\)?$/i.exec(s);
  if (m) {
    side = m[2].toLowerCase() === 'dr' ? 'Dr' : 'Cr';
    s = m[1].trim();
  }
  let unit = '';
  const u = /^([(+-]?)\s*(₹|rs\.?|inr|\$|€|£|usd|us\$)\s*(.*)$/i.exec(s);
  if (u) {
    unit = /^(₹|rs|inr)/i.test(u[2]) ? '₹' : /\$|usd/i.test(u[2]) ? '$' : u[2];
    s = u[1] + u[3];
  }
  s = s.replace(/\s*\/-$/, '').trim(); // "500/-"
  let pct = false;
  if (/%$/.test(s)) {
    pct = true;
    s = s.slice(0, -1).trim();
  }
  const par = /^\((.+)\)$/.exec(s);
  if (par) {
    neg = true;
    s = par[1].trim();
  } else if (/^[-+]/.test(s)) {
    neg = s[0] === '-';
    s = s.slice(1).trim();
  } else if (/\d\s*-$/.test(s)) {
    neg = true;
    s = s.replace(/\s*-$/, '');
  }
  const p = /^(\d[\d,]*)?(?:\.(\d+))?$/.exec(s);
  if (!p || (!p[1] && !p[2])) return null;
  const int = p[1] ?? '0';
  let grouped: Num['grouped'] = '';
  if (int.includes(',')) {
    const west = WEST.test(int);
    if (!west && !INDIAN.test(int)) return null;
    // Up to 99,999 both ways look the same.
    grouped = west && int.length > 6 ? 'west' : 'in';
  }
  const digits = int.replace(/,/g, '');
  if (!grouped && !p[2] && digits.length >= 10) return null; // a phone, account or reference number
  if (digits.length > 1 && digits[0] === '0') return null;
  if (digits.length + (p[2]?.length ?? 0) > 15) return null;
  if (p[2] && p[2].length > 6) return null;
  let v = Number(`${digits}.${p[2] ?? '0'}`);
  if (neg) v = -v;
  if (side === 'Dr') v = -Math.abs(v);
  if (pct) v /= 100;
  if (!v) v = 0; // no minus zero
  return { v, d: p[2]?.length ?? 0, grouped, unit, side, pct };
}

/** Number format that shows an amount as it was written. */
export function formatOf(n: Num): string {
  const dec = n.d ? '.' + '0'.repeat(n.d) : '';
  if (n.pct) return '0' + dec + '%';
  const lead = n.unit ? `"${n.unit}"` : '';
  const plus = n.side ? (n.v || n.side === 'Cr' ? '" Cr"' : '" Dr"') : '';
  // Dr is stored as a minus amount, so that a balance column adds up, and shown as it was written.
  const minus = (body: string) => (n.side ? `${body}" Dr"` : `-${body}`);
  if (n.grouped === 'in') {
    // Excel has no format for lakh and crore, so each range gets its own.
    const small = `${lead}#,##0${dec}`;
    const lakh = `${lead}##\\,##\\,##0${dec}`;
    const crore = `${lead}##\\,##\\,##\\,##0${dec}`;
    if (n.v < 0) return `${small}${plus};${minus(n.v <= -1e7 ? crore : n.v <= -1e5 ? lakh : small)}`;
    return n.v < 1e5 && !plus ? small : `[>=10000000]${crore}${plus};[>=100000]${lakh}${plus};${small}${plus}`;
  }
  const body = `${lead}${n.grouped ? '#,##0' : '0'}${dec}`;
  return n.v < 0 || n.side ? `${body}${plus};${minus(body)}` : body;
}

/** Which columns hold codes (cheque numbers, roll numbers): then all of their numbers stay text. */
export function codeColumns(rows: string[][]): boolean[] {
  return (rows[0] ?? []).map((_, c) => rows.some((r) => /^(0\d+|\d{10,})$/.test((r[c] ?? '').trim())));
}
export function valueOf(text: string, codes: boolean): Num | null {
  const t = text.trim();
  if (codes && /^\d+$/.test(t)) return null;
  return readNumber(t);
}

export function toCsv(rows: string[][], numbers: boolean): string {
  const codes = codeColumns(rows);
  const cell = (s: string, c: number) => {
    const n = numbers ? valueOf(s, codes[c]) : null;
    if (n) return n.pct ? s.trim() : n.v.toFixed(n.d);
    // A leading = would run as a formula.
    const t = /^[=@]/.test(s) || (/^[+-]./.test(s) && !/^[+-][\d\s.,%]*$/.test(s)) ? `'${s}` : s;
    return /[",\n\r]/.test(t) || t !== t.trim() ? `"${t.replace(/"/g, '""')}"` : t;
  };
  return '\uFEFF' + rows.map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}

export interface Sheet {
  name: string;
  tables: Pick<Grid, 'rows' | 'spans' | 'head'>[];
}
const colName = (c: number): string => (c >= 26 ? colName(Math.floor(c / 26) - 1) : '') + String.fromCharCode(65 + (c % 26));

export async function makeXlsx(sheets: Sheet[], numbers: boolean, title: string): Promise<Blob> {
  const files = new JSZip();
  const put = (name: string, data: string) => files.file(name, data, { createFolders: false });
  const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const strings = new Map<string, number>();
  let uses = 0;
  const str = (s: string) => {
    uses++;
    let i = strings.get(s);
    if (i === undefined) strings.set(s, (i = strings.size));
    return i;
  };
  const fmts = new Map<string, number>();
  const xfs: string[] = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>', '<xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>', '<xf numFmtId="49" fontId="1" fillId="2" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>'];
  const styleOf = (f: string) => {
    let i = fmts.get(f);
    if (i === undefined) {
      fmts.set(f, (i = xfs.length));
      xfs.push(`<xf numFmtId="${200 + fmts.size}" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"/></xf>`);
    }
    return i;
  };
  const used = new Set<string>();
  const names = sheets.map((s) => {
    const base = s.name.replace(/[[\]:*?/\\]/g, ' ').slice(0, 28).trim() || 'Sheet';
    let n = base;
    for (let k = 2; used.has(n.toLowerCase()); k++) n = `${base} ${k}`;
    used.add(n.toLowerCase());
    return n;
  });
  sheets.forEach((s, si) => {
    let xml = '';
    const merges: string[] = [];
    const widths: number[] = [];
    let row = 0;
    s.tables.forEach((t, ti) => {
      if (ti) row++;
      const codes = codeColumns(t.rows);
      const top = row;
      t.rows.forEach((r, ri) => {
        row++;
        const lines = Math.max(1, ...r.map((v, c) => (t.spans.some((q) => q[0] === ri && q[1] === c) ? 1 : v.split('\n').reduce((a, l) => a + Math.max(1, Math.ceil(l.length / 46)), 0))));
        xml += `<row r="${row}"${lines > 1 ? ` ht="${Math.min(400, lines * 15)}" customHeight="1"` : ''}>`;
        r.forEach((v, c) => {
          const ref = colName(c) + row;
          const n = numbers && ri >= t.head ? valueOf(v, codes[c]) : null;
          if (!v) xml += `<c r="${ref}" s="${ri < t.head ? 2 : 1}"/>`;
          else if (n) xml += `<c r="${ref}" s="${styleOf(formatOf(n))}"><v>${n.v}</v></c>`;
          else xml += `<c r="${ref}" s="${ri < t.head ? 2 : 1}" t="s"><v>${str(v)}</v></c>`;
          if (!t.spans.some((q) => q[0] === ri && q[1] === c && q[3] > 1)) widths[c] = Math.max(widths[c] ?? 8, ...v.split('\n').map((l) => Math.min(48, l.length * 1.12 + 2)));
        });
        xml += '</row>';
      });
      for (const [r, c, rs, cs] of t.spans) if (r + rs <= t.rows.length && c + cs <= (t.rows[0]?.length ?? 0)) merges.push(`<mergeCell ref="${colName(c)}${top + r + 1}:${colName(c + cs - 1)}${top + r + rs}"/>`);
    });
    const head = s.tables.length === 1 ? s.tables[0].head : 0;
    const nc = Math.max(1, ...s.tables.map((t) => t.rows[0]?.length ?? 1));
    put(
      `xl/worksheets/sheet${si + 1}.xml`,
      `${HEAD}<worksheet xmlns="${NS}"><dimension ref="A1:${colName(nc - 1)}${Math.max(1, row)}"/><sheetViews><sheetView workbookViewId="0"${si ? '' : ' tabSelected="1"'}>${head ? `<pane ySplit="${head}" topLeftCell="A${head + 1}" activePane="bottomLeft" state="frozen"/>` : ''}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${Array.from({ length: nc }, (_, c) => `<col min="${c + 1}" max="${c + 1}" width="${(widths[c] ?? 9).toFixed(1)}" customWidth="1"/>`).join('')}</cols><sheetData>${xml}</sheetData>${merges.length ? `<mergeCells count="${merges.length}">${merges.join('')}</mergeCells>` : ''}<pageMargins left="0.5" right="0.5" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><ignoredErrors><ignoredError sqref="A1:${colName(nc - 1)}${Math.max(1, row)}" numberStoredAsText="1"/></ignoredErrors></worksheet>`,
    );
  });
  put('xl/sharedStrings.xml', `${HEAD}<sst xmlns="${NS}" count="${uses}" uniqueCount="${strings.size}">${[...strings.keys()].map((s) => `<si><t xml:space="preserve">${esc(s)}</t></si>`).join('')}</sst>`);
  const side = (n: string) => `<${n} style="thin"><color rgb="FFBFC7CB"/></${n}>`;
  put('xl/styles.xml', `${HEAD}<styleSheet xmlns="${NS}">${fmts.size ? `<numFmts count="${fmts.size}">${[...fmts].map(([f], i) => `<numFmt numFmtId="${201 + i}" formatCode="${esc(f)}"/>`).join('')}</numFmts>` : ''}<fonts count="2"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8EEF1"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>${side('left')}${side('right')}${side('top')}${side('bottom')}<diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${xfs.length}">${xfs.join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`);
  put('xl/workbook.xml', `${HEAD}<workbook xmlns="${NS}" xmlns:r="${R}"><sheets>${names.map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`);
  const RP = 'http://schemas.openxmlformats.org/package/2006/relationships';
  put('xl/_rels/workbook.xml.rels', `${HEAD}<Relationships xmlns="${RP}">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${R}/styles" Target="styles.xml"/><Relationship Id="rId${sheets.length + 2}" Type="${R}/sharedStrings" Target="sharedStrings.xml"/></Relationships>`);
  put('_rels/.rels', `${HEAD}<Relationships xmlns="${RP}"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`);
  put('docProps/core.xml', `${HEAD}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${esc(title)}</dc:title></cp:coreProperties>`);
  put('[Content_Types].xml', `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`);
  return files.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
