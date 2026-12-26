/**
 * Cells for the Excel tools (merge, compare, pivot, contacts, labels). No DOM, so it also runs in a worker.
 * A cell keeps its number format, so dates, codes such as 00123 and long numbers come out as they went in.
 */
import JSZip from 'jszip';
import { readBook, xlsx } from './_xlsx';
import { parseCsvText, toNumber } from './_csvcore';

/** A number with a format of its own; w = its text, d = it is a date (v counts days from 1900). */
export interface Num {
  v: number;
  z: string;
  w: string;
  d?: boolean;
}
export type Cell = string | number | boolean | Num;
export interface SheetData {
  name: string;
  hidden: boolean;
  rows: Cell[][];
  width: number;
  /** Formulas without a saved result. */
  noValue: number;
  /** Numbers that were already cut short in the file, such as 9.87E+09. */
  cut: number;
}

const NONE: Cell[] = [];
const two = (n: number) => String(n).padStart(2, '0');

// ---------------------------------------------------------------------------
// Values as text
// ---------------------------------------------------------------------------
/** A number in full, never as 9.87E+09. */
export function numText(n: number): string {
  const v = Number.isSafeInteger(n) ? n : Number(n.toPrecision(15));
  const s = String(v);
  return s.includes('e') ? v.toLocaleString('en-US', { useGrouping: false, maximumFractionDigits: 20 }) : s;
}
export function text(c: Cell | undefined): string {
  if (c === undefined) return '';
  if (typeof c === 'string') return c;
  if (typeof c === 'number') return numText(c);
  if (typeof c === 'boolean') return c ? 'TRUE' : 'FALSE';
  return c.w;
}
export const isBlank = (r: Cell[]) => {
  for (const c of r) if (c !== '' && (typeof c !== 'string' || c.trim())) return false;
  return true;
};

export const ymd = (serial: number) => {
  const d = new Date(Date.UTC(1899, 11, 30) + Math.round(serial * 86400) * 1000);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), H: d.getUTCHours(), M: d.getUTCMinutes(), S: d.getUTCSeconds() };
};
export const serialOf = (y: number, m: number, d: number) => Math.round((Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 864e5);
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const HINDI = ['जन', 'फ', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुल', 'अग', 'सित', 'अक', 'नव', 'दिस'];
const monthNo = (s: string) => {
  const i = MONTHS.indexOf(s.slice(0, 3).toLowerCase());
  return i >= 0 ? i + 1 : HINDI.findIndex((x) => s.startsWith(x)) + 1;
};
/** Days since 1900 for a written date. The day comes first, as in India, unless that can not be. */
export function dateText(s: string): number {
  s = s.trim();
  if (s.length < 6 || s.length > 40 || !/\d/.test(s)) return NaN;
  s = s.replace(/^\p{L}{3,9},\s*/u, '').replace(/[ T,]+\d{1,2}:\d{2}(:\d{2}(\.\d+)?)?\s*([ap]\.?m\.?)?\s*(Z|[+-]\d{2}:?\d{2})?$/i, '');
  let y: number, m: number, d: number;
  let x = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s);
  if (x) [y, m, d] = [+x[1], +x[2], +x[3]];
  else if ((x = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})$/.exec(s))) {
    [d, m, y] = [+x[1], +x[2], +x[3]];
    if (m > 12 && d <= 12) [d, m] = [m, d];
  } else if ((x = /^(\d{1,2})(?:st|nd|rd|th)?[-/. ]*([\p{L}\p{M}]{3,9})\.?[-/., ]*(\d{4}|\d{2})$/u.exec(s))) [d, m, y] = [+x[1], monthNo(x[2]), +x[3]];
  else if ((x = /^([\p{L}\p{M}]{3,9})\.? (\d{1,2})(?:st|nd|rd|th)?,? (\d{4})$/u.exec(s))) [m, d, y] = [monthNo(x[1]), +x[2], +x[3]];
  else return NaN;
  if (y < 100) y += y < 50 ? 2000 : 1900;
  if (m < 1 || m > 12 || d < 1 || d > new Date(Date.UTC(y, m, 0)).getUTCDate() || y < 1900 || y > 2200) return NaN;
  return serialOf(y, m, d);
}
export function dateOf(c: Cell | undefined): number {
  if (typeof c === 'string') return dateText(c);
  return typeof c === 'object' && c.d ? Math.floor(c.v) : NaN;
}
/** The amount in a cell, NaN when it is text, a date, a code such as 00123 or an account number too long to count with. */
export function numOf(c: Cell | undefined): number {
  if (typeof c === 'number') return c;
  if (typeof c === 'object') return c.d ? NaN : c.v;
  if (typeof c !== 'string' || !c) return NaN;
  const s = c.trim();
  return /^[+-]?(0\d|\d{16,}$)/.test(s) ? NaN : toNumber(s);
}

/** Excel has no format for lakh and crore, so each range gets its own. */
export function grouped(decimals: number, indian: boolean): string {
  const d = decimals ? '.' + '0'.repeat(decimals) : '';
  return indian ? `[>=10000000]##\\,##\\,##\\,##0${d};[>=100000]##\\,##\\,##0${d};#,##0${d}` : `#,##0${d}`;
}
const CUT = /^\d(\.\d+)?E\+(0?9|1\d|2\d)$/i;
/** Text from a CSV file or a pasted table: plain amounts become numbers, codes and phone numbers stay text. */
export function typedText(s: string): Cell {
  const c = s.charCodeAt(0);
  if (c >= 45 && c <= 57 && s.includes(',') && /^-?\d{1,3}((,\d{2})*|(,\d{3})*),\d{3}(\.\d{1,4})?$/.test(s)) {
    const dec = s.split('.')[1]?.length ?? 0;
    return { v: Number(s.replace(/,/g, '')), z: grouped(dec, /,\d{2},/.test(s) || /^-?\d{1,2},\d{3}(\.|$)/.test(s)), w: s };
  }
  if (!(c === 45 || (c >= 48 && c <= 57)) || s.length > 16 || !/^-?(0|[1-9]\d{0,8})(\.\d{1,6})?$/.test(s)) return s;
  const v = Number(s);
  const dec = s.split('.')[1]?.length ?? 0;
  return dec && numText(v) !== s ? { v, z: '0.' + '0'.repeat(dec), w: s } : v;
}

// ---------------------------------------------------------------------------
// Reading
// ---------------------------------------------------------------------------
/** UTF-16 without its mark at the start, as some old programs write it. */
const wide = (b: Uint8Array) => b.length > 7 && b[0] > 0 && b[2] > 0 && !b[1] && !b[3] && !b[5] && !b[7];
export function decode(buf: Uint8Array): string {
  if (buf[0] === 0xff && buf[1] === 0xfe) return new TextDecoder('utf-16le').decode(buf);
  if (buf[0] === 0xfe && buf[1] === 0xff) return new TextDecoder('utf-16be').decode(buf);
  if (wide(buf)) return new TextDecoder('utf-16le').decode(buf);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buf);
  } catch {
    return new TextDecoder('windows-1252').decode(buf);
  }
}
/** Contact files are often glued together from several sources: one foreign letter must not spoil the Hindi names of the rest. */
export function decodeLoose(buf: Uint8Array): string {
  const strict = decode(buf);
  if (buf[0] === 0xff || buf[0] === 0xfe) return strict;
  const soft = new TextDecoder('utf-8').decode(buf);
  if (!soft.includes('\ufffd')) return soft;
  let good = 0;
  let bad = 0;
  for (const c of soft) if (c === '\ufffd') bad++;
  else if (c > '\x7f') good++;
  if (good <= bad) return strict;
  // Line by line: only the lines that are not UTF-8 are read the old way.
  const old = new TextDecoder('windows-1252');
  const out: string[] = [];
  for (let i = 0; i < buf.length; ) {
    let e = buf.indexOf(10, i);
    if (e < 0) e = buf.length - 1;
    const part = buf.subarray(i, e + 1);
    const t = new TextDecoder('utf-8').decode(part);
    out.push(t.includes('\ufffd') ? old.decode(part) : t);
    i = e + 1;
  }
  return out.join('');
}
export function csvSheet(name: string, src: string): SheetData {
  let cut = 0;
  let width = 0;
  const rows = parseCsvText(src).rows.map((r) => {
    if (r.length > width) width = r.length;
    return r.map((s) => (CUT.test(s) && cut++, typedText(s)));
  });
  return trim({ name, hidden: false, rows, width, noValue: 0, cut });
}

export async function readFile(f: File): Promise<SheetData[]> {
  const base = f.name.replace(/\.[^.]*$/, '') || 'Sheet1';
  if (!f.size) throw new Error('This file is empty.');
  const start = new Uint8Array(await f.slice(0, 600).arrayBuffer());
  const zip = start[0] === 0x50 && start[1] === 0x4b;
  const ole = start[0] === 0xd0 && start[1] === 0xcf;
  const XLSX = await xlsx();
  let wb: any;
  if (!zip && !ole) {
    const head = new TextDecoder('latin1').decode(start).trimStart();
    // A picture or a video that was only named .xlsx or .csv. Very old .xls files start with a tab (9).
    if (start.includes(0) && start[0] !== 9 && start[0] < 0xfe && !wide(start)) throw new Error('This file could not be read. It may be damaged, or it is not a spreadsheet.');
    if (/^(\ufeff|ï»¿)?\s*<(!doctype|html|head|meta|table|style|div|!--)/i.test(head)) {
      // Many portals save a web page under the name .xls. Read it as text, so 00123 stays 00123.
      wb = XLSX.read(decode(new Uint8Array(await f.arrayBuffer())), { type: 'string', raw: true });
      for (const n of wb.SheetNames) for (const k of Object.keys(wb.Sheets[n])) if (k[0] !== '!') wb.Sheets[n][k] = asTyped(wb.Sheets[n][k]);
    } else if (/%PDF/.test(head.slice(0, 20))) throw new Error('This is a PDF, not a table. Turn it into Excel first with the PDF to Excel tool.');
    else if (!/^(\ufeff|ï»¿)?<\?xml/i.test(head) && !/\.(xls|ods|numbers)$/i.test(f.name)) return [csvSheet(base, decode(new Uint8Array(await f.arrayBuffer())))];
    else if (/\.xls$/i.test(f.name) && !/^(\ufeff|ï»¿)?<\?xml/i.test(head) && !start.subarray(0, 200).includes(0)) return [csvSheet(base, decode(new Uint8Array(await f.arrayBuffer())))];
  }
  try {
    // Stubs show formulas without a result, which other programs than Excel often write.
    if (zip && !/\.(f?ods|numbers)$/i.test(f.name)) wb = XLSX.read(await f.arrayBuffer(), { type: 'array', cellNF: true, dateNF: 'yyyy-mm-dd', sheetStubs: true });
    wb ??= await readBook(f);
  } catch (e: any) {
    if (/password/i.test(String(e?.message))) throw e;
    throw new Error('This file could not be read. It may be damaged, or it is not a spreadsheet.');
  }
  const { SSF } = XLSX;
  const add = wb.Workbook?.WBProps?.date1904 ? 1462 : 0;
  const out: SheetData[] = wb.SheetNames.map((name: string, i: number) => {
    const ws = wb.Sheets[name];
    const s: SheetData = { name, hidden: !!wb.Workbook?.Sheets?.[i]?.Hidden, rows: [], width: 0, noValue: 0, cut: 0 };
    const cols = new Map<string, number>();
    for (const k in ws) {
      if (k.charCodeAt(0) === 33) continue;
      const c = ws[k];
      if (c.v === undefined || c.v === null || c.t === 'z') {
        if (c.f) s.noValue++;
        continue;
      }
      let p = 0;
      while (k.charCodeAt(p) > 57) p++;
      const letters = k.slice(0, p);
      let col = cols.get(letters);
      if (col === undefined) cols.set(letters, (col = XLSX.utils.decode_col(letters)));
      const row = Number(k.slice(p)) - 1;
      const v = cellOf(c, SSF, add);
      if (v === '') continue;
      if (typeof v === 'string' && CUT.test(v)) s.cut++;
      while (s.rows.length <= row) s.rows.push(NONE);
      let r = s.rows[row];
      if (r === NONE) r = s.rows[row] = [];
      while (r.length < col) r.push('');
      r[col] = v;
      if (r.length > s.width) s.width = r.length;
      delete ws[k]; // frees memory while the sheet is copied
    }
    return trim(s);
  });
  return out;
}
const asTyped = (c: any) => {
  if (c?.t !== 's') return c;
  const v = typedText(String(c.v).trim());
  return typeof v === 'number' ? { t: 'n', v, z: 'General', w: String(v) } : typeof v === 'object' ? { t: 'n', v: v.v, z: v.z, w: v.w } : { t: 's', v };
};

function cellOf(c: any, SSF: any, add: number): Cell {
  if (c.t === 's') return String(c.v);
  if (c.t === 'b') return !!c.v;
  if (c.t === 'e') return String(c.w ?? '#ERROR');
  if (c.t === 'd') {
    // OpenDocument: a plain date is midnight UTC, a date with a time is in local time.
    const d: Date = c.v;
    if (c.z === 'HH:MM:SS' || Number.isNaN(+d)) return String(c.w ?? '');
    const time = /:/.test(c.w ?? '');
    const v = time ? serialOf(d.getFullYear(), d.getMonth() + 1, d.getDate()) + (d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()) / 86400 : (+d - Date.UTC(1899, 11, 30)) / 864e5;
    return dateCell(v, time);
  }
  if (c.t !== 'n') return String(c.w ?? c.v);
  const z = String(c.z ?? 'General');
  if (z === 'General' || !z) {
    // OpenDocument files bring no format, only the text that is shown.
    const w = String(c.w ?? '').trim();
    if (/^0\d+$/.test(w)) return { v: c.v, z: '0'.repeat(w.length), w };
    if (/^-?\d+(\.\d+)?%$/.test(w)) return { v: c.v, z: '0' + (w.includes('.') ? '.' + '0'.repeat(w.split('.')[1].length - 1) : '') + '%', w };
    return c.v;
  }
  if (SSF.is_date(z)) {
    const v = c.v + add;
    const hasDate = /[yd]/i.test(z.replace(/"[^"]*"|\\.|\[[^\]]*\]/g, ''));
    const w = String(c.w ?? SSF.format(z, c.v));
    if (!hasDate) return { v: c.v, z, w };
    // Excel shows the default format in the order of the computer's region: the year goes first here.
    if (/^m\/d\/yy( |$)/.test(z)) return { ...dateCell(v, /h/.test(z)), z };
    return { v, z, w: w.trim(), d: true };
  }
  const w = String(c.w ?? '').trim();
  const code = /^0\d+$/.test(w) || /%/.test(z) || (/[0#?]["\\]?[-/ ]["\\]?[0#?]/.test(z) && !/;/.test(z) && !/#,/.test(z)) || /^["\\]?\+/.test(z);
  return { v: c.v, z, w: code && w ? w : numText(c.v) };
}
export function dateCell(v: number, time = false): Num {
  const t = ymd(v);
  return { v, z: time ? 'yyyy-mm-dd hh:mm' : 'yyyy-mm-dd', w: `${t.y}-${two(t.m)}-${two(t.d)}${time ? ` ${two(t.H)}:${two(t.M)}${t.S ? ':' + two(t.S) : ''}` : ''}`, d: true };
}
function trim(s: SheetData): SheetData {
  while (s.rows.length && isBlank(s.rows[s.rows.length - 1])) s.rows.pop();
  // Empty columns at the end come from formatted but unused cells.
  let w = 0;
  for (const r of s.rows) {
    let n = r.length;
    while (n > w && r[n - 1] === '') n--;
    if (n > w) w = n;
  }
  s.width = w;
  return s;
}

// ---------------------------------------------------------------------------
// Tables: which row holds the column names
// ---------------------------------------------------------------------------
const looksLikeData = (c: Cell) => {
  if (typeof c !== 'string') return typeof c !== 'boolean';
  const s = c.trim();
  return /^[+\d][\d\s()+.,/-]*$/.test(s) || /^\S+@\S+$/.test(s) || /^([a-z]+:\/\/|upi:|www\.)/i.test(s) || Number.isFinite(dateText(s));
};
/** SKU-12 and SKU-345 have the same shape. */
const shape = (s: string) => (/\d/.test(s) ? s.replace(/[\p{L}\p{M}]+/gu, 'a').replace(/\d+/g, '9') : '');
const TITLE = /(^|[^\p{L}\p{M}])(name|naam|code|no|num|number|mobile|phone|contact|e-?mail|id|link|url|item|product|sku|barcode|ean|title|roll|city|value|text|date|address|upi|amount|price|class|नाम|कोड|नंबर|नं|मोबाइल|फ़ोन|फ़ोन|फोन|ईमेल|पता|लिंक|सामान|शहर|तारीख|रकम|कीमत|कक्षा)(?![\p{L}\p{M}])/iu;
/** Row number (from 1) with the column names, 0 when there are none. */
export function guessHeader(rows: Cell[][]): number {
  const top: { i: number; n: number; data: number }[] = [];
  for (let i = 0; i < rows.length && i < 60 && top.length < 25; i++) {
    const full = rows[i].filter((c) => c !== '' && text(c).trim());
    if (full.length) top.push({ i, n: full.length, data: full.filter(looksLikeData).length });
  }
  if (!top.length) return 0;
  const most = Math.max(...top.map((r) => r.n));
  const at = top.findIndex((r) => r.n >= Math.max(1, most * 0.6));
  const row = { ...top[at] };
  const under = rows.slice(row.i + 1, row.i + 31);
  rows[row.i].forEach((c, j) => {
    const t = text(c).trim();
    if (!t) return;
    const below = under.map((r) => r[j]).filter((x) => x !== undefined && x !== '');
    const nearly = (f: (x: Cell) => boolean) => below.length > 0 && below.filter(f).length >= below.length * 0.7;
    if (!looksLikeData(c)) {
      // Codes such as A001 above A002 are a first row, not names.
      const s = shape(t);
      if (s && nearly((x) => shape(text(x).trim()) === s)) row.data++;
    } else {
      // Years and days as names of columns: what stands under them is something else.
      const year = (x: Cell) => /^(19|20)\d\d$/.test(text(x).trim());
      const day = (x: Cell) => Number.isFinite(dateOf(x));
      if (below.length && ((year(c) && !below.some(year)) || (day(c) && !below.some(day)))) row.data--;
    }
  });
  if (most === 1 && !row.data) {
    // One column: the first line is a name only when it reads like one.
    const first = text(rows[row.i].find((c) => c !== '')).trim();
    const rest = rows.slice(row.i + 1, row.i + 60).flat().map((c) => text(c).trim()).filter(Boolean);
    if (!rest.length) return 0;
    if (first.length < 40 && TITLE.test(first) && rest.filter((x) => TITLE.test(x)).length < rest.length / 2) return row.i + 1;
    return !/\d/.test(first) && rest.filter((x) => /\d|@|:\/\//.test(x)).length > rest.length * 0.7 ? row.i + 1 : 0;
  }
  if (!row.data) return row.i + 1;
  // Years or months as column names are fine when most of the names are words.
  if (row.data / row.n <= 0.5 && top.slice(at + 1, at + 6).some((r) => r.data > row.data)) return row.i + 1;
  return 0;
}
export const colLetter = (c: number): string => (c >= 26 ? colLetter(Math.floor(c / 26) - 1) : '') + String.fromCharCode(65 + (c % 26));

export interface Table {
  headers: string[];
  rows: Cell[][];
  /** Row of the sheet for each row of the table, from 1. */
  at: number[];
}
export function tableOf(s: SheetData, header: number): Table {
  const names = header ? (s.rows[header - 1] ?? []) : [];
  const seen = new Map<string, number>();
  const headers = Array.from({ length: s.width }, (_, j) => {
    const n = text(names[j]).replace(/\s+/g, ' ').trim() || `Column ${colLetter(j)}`;
    const k = (seen.get(n.toLowerCase()) ?? 0) + 1;
    seen.set(n.toLowerCase(), k);
    return k > 1 ? `${n} (${k})` : n;
  });
  const rows: Cell[][] = [];
  const at: number[] = [];
  for (let i = header; i < s.rows.length; i++) {
    const r = s.rows[i];
    if (isBlank(r)) continue;
    rows.push(r);
    at.push(i + 1);
  }
  return { headers, rows, at };
}
export type Kind = 'number' | 'date' | 'text' | 'empty';
export function kindOf(rows: Cell[][], j: number): Kind {
  let n = 0;
  let nums = 0;
  let dates = 0;
  let long = 0;
  const step = Math.max(1, Math.floor(rows.length / 1500));
  for (let i = 0; i < rows.length; i += step) {
    const c = rows[i][j];
    const t = text(c).trim();
    if (!t || t === '-') continue;
    n++;
    if (Number.isFinite(numOf(c))) {
      nums++;
      if (/^\+?\d{10,}$/.test(t)) long++;
    } else if (Number.isFinite(dateOf(c))) dates++;
  }
  if (!n) return 'empty';
  if (dates / n >= 0.9) return 'date';
  if (nums / n >= 0.9 && long < nums * 0.5) return 'number';
  return 'text';
}

// ---------------------------------------------------------------------------
// Writing
// ---------------------------------------------------------------------------
export function csvOf(rows: Iterable<Cell[]>, bom = true): string {
  const out: string[] = [];
  for (const r of rows) out.push(r.map((c) => { const t = text(c); return /[",\n\r]/.test(t) || t !== t.trim() ? `"${t.replace(/"/g, '""')}"` : t; }).join(','));
  return (bom ? '\ufeff' : '') + out.join('\r\n') + '\r\n';
}

export type Look = '' | 'head' | 'bold' | 'total' | 'add' | 'del' | 'chg' | 'mute' | 'note';
export interface OutSheet {
  name: string;
  rows: Cell[][];
  /** Look of a cell; row and column from 0. */
  look?: (r: number, c: number) => Look;
  /** Rows and columns that stay in view. */
  freeze?: number;
  freezeCols?: number;
  /** Filter arrows on this row (from 1). */
  filter?: number;
  /** Merged cells: row, column, rows, columns. */
  merges?: [number, number, number, number][];
  /** Column widths in characters, measured when left out. */
  widths?: number[];
}
export const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const BUILT_IN: Record<string, number> = { General: 0, '0': 1, '0.00': 2, '#,##0': 3, '#,##0.00': 4, '0%': 9, '0.00%': 10, 'm/d/yy': 14, 'd-mmm-yy': 15, 'd-mmm': 16, 'mmm-yy': 17, 'h:mm': 20, 'h:mm:ss': 21, 'm/d/yy h:mm': 22, '@': 49 };
const LOOKS: Look[] = ['', 'head', 'bold', 'total', 'add', 'del', 'chg', 'mute', 'note'];
/** font, fill, border */
const LOOK_XF: Record<Look, [number, number, number]> = { '': [0, 0, 0], head: [1, 2, 1], bold: [1, 0, 0], total: [1, 2, 2], add: [0, 3, 1], del: [2, 4, 1], chg: [1, 5, 1], mute: [3, 0, 0], note: [3, 0, 0] };
/** Colours of added, removed and changed cells, also used on screen. */
export const FILLS = { head: 'E8EEF1', add: 'C6EFCE', del: 'FFC7CE', chg: 'FFEB9C' };
// eslint-disable-next-line no-control-regex
const esc = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export function sheetNames(names: string[]): string[] {
  const used = new Set<string>();
  return names.map((x) => {
    const base = x.replace(/[[\]:*?/\\]/g, ' ').replace(/^'+|'+$/g, '').trim().slice(0, 31).trim() || 'Sheet';
    let n = base;
    for (let k = 2; used.has(n.toLowerCase()) || n.toLowerCase() === 'history'; k++) n = `${base.slice(0, 27).trim()} ${k}`;
    used.add(n.toLowerCase());
    return n;
  });
}

/** A workbook written by hand: the spreadsheet library here can not write colours or frozen rows. */
export async function buildXlsx(sheets: OutSheet[], onProgress?: (f: number) => void): Promise<Blob> {
  const zip = new JSZip();
  const put = (name: string, data: string) => zip.file(name, data, { createFolders: false });
  const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const strings = new Map<string, number>();
  let uses = 0;
  const formats = new Map<string, number>();
  const xfs = new Map<string, number>([['0|', 0]]);
  const styleOf = (z: string, look: Look) => {
    let id = BUILT_IN[z];
    if (id === undefined) {
      if (!formats.has(z)) formats.set(z, 200 + formats.size);
      id = formats.get(z)!;
    }
    const key = `${id}|${look}`;
    let i = xfs.get(key);
    if (i === undefined) xfs.set(key, (i = xfs.size));
    return i;
  };
  const names = sheetNames(sheets.map((s) => s.name));
  const total = sheets.reduce((a, s) => a + s.rows.length, 0) || 1;
  let done = 0;
  for (const [si, s] of sheets.entries()) {
    if (s.rows.length > 1048576) throw new Error('An Excel sheet holds 1,048,576 rows at most. Save this as CSV instead.');
    const parts: string[] = [];
    let part = '';
    let nc = 1;
    const widths: number[] = [];
    for (let r = 0; r < s.rows.length; r++) {
      const row = s.rows[r];
      if (row.length > nc) nc = row.length;
      part += `<row r="${r + 1}">`;
      for (let c = 0; c < row.length; c++) {
        const v = row[c];
        const look = s.look?.(r, c) ?? '';
        if (v === '' || v === undefined) {
          if (look) part += `<c r="${colLetter(c)}${r + 1}" s="${styleOf('General', look)}"/>`;
          continue;
        }
        const ref = `<c r="${colLetter(c)}${r + 1}"`;
        let len: number;
        if (typeof v === 'string') {
          const t = v.length > 32767 ? v.slice(0, 32767) : v;
          let i = strings.get(t);
          if (i === undefined) strings.set(t, (i = strings.size));
          uses++;
          const st = styleOf(/^[+0-9][\d\s-]{4,}$/.test(t) ? '@' : 'General', look);
          part += `${ref}${st ? ` s="${st}"` : ''} t="s"><v>${i}</v></c>`;
          len = r < 300 ? Math.max(...t.split('\n').map((l) => l.length)) : t.length;
        } else if (typeof v === 'boolean') {
          part += `${ref} s="${styleOf('General', look)}" t="b"><v>${v ? 1 : 0}</v></c>`;
          len = 5;
        } else {
          const n = typeof v === 'number' ? v : v.v;
          if (!Number.isFinite(n)) continue;
          // Excel shortens plain numbers of 12 digits and more on screen, so those get the format 0.
          const z = typeof v === 'number' ? (Number.isInteger(n) && Math.abs(n) >= 1e11 ? '0' : 'General') : v.z || 'General';
          part += `${ref} s="${styleOf(z, look)}"><v>${n}</v></c>`;
          len = (typeof v === 'number' ? numText(n) : v.w).length + (z.includes(',') ? 3 : 1);
        }
        if (len > (widths[c] ?? 0)) widths[c] = len;
      }
      part += '</row>';
      if (part.length > 500_000) {
        parts.push(part);
        part = '';
      }
      if (++done % 4000 === 0) onProgress?.((done / total) * 0.7);
    }
    parts.push(part);
    const cols = Array.from({ length: nc }, (_, c) => `<col min="${c + 1}" max="${c + 1}" width="${Math.min(60, Math.max(7, s.widths?.[c] ?? (widths[c] ?? 0) * 1.1 + 2)).toFixed(1)}" customWidth="1"/>`).join('');
    const fr = s.freeze ?? 0;
    const fc = s.freezeCols ?? 0;
    const pane = fr || fc ? `<pane${fc ? ` xSplit="${fc}"` : ''}${fr ? ` ySplit="${fr}"` : ''} topLeftCell="${colLetter(fc)}${fr + 1}" activePane="${fr && fc ? 'bottomRight' : fr ? 'bottomLeft' : 'topRight'}" state="frozen"/>` : '';
    const last = `${colLetter(nc - 1)}${Math.max(1, s.rows.length)}`;
    put(
      `xl/worksheets/sheet${si + 1}.xml`,
      `${HEAD}<worksheet xmlns="${NS}"><dimension ref="A1:${last}"/><sheetViews><sheetView workbookViewId="0"${si ? '' : ' tabSelected="1"'}>${pane}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${cols}</cols><sheetData>${parts.join('')}</sheetData>${s.filter && s.rows.length > s.filter ? `<autoFilter ref="A${s.filter}:${last}"/>` : ''}${s.merges?.length ? `<mergeCells count="${s.merges.length}">${s.merges.map(([r, c, rs, cs]) => `<mergeCell ref="${colLetter(c)}${r + 1}:${colLetter(c + cs - 1)}${r + rs}"/>`).join('')}</mergeCells>` : ''}<pageMargins left="0.5" right="0.5" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><ignoredErrors><ignoredError sqref="A1:${last}" numberStoredAsText="1"/></ignoredErrors></worksheet>`,
    );
  }
  put('xl/sharedStrings.xml', `${HEAD}<sst xmlns="${NS}" count="${uses}" uniqueCount="${strings.size}">${[...strings.keys()].map((s) => `<si><t xml:space="preserve">${esc(s)}</t></si>`).join('')}</sst>`);
  const fill = (rgb: string) => `<fill><patternFill patternType="solid"><fgColor rgb="FF${rgb}"/><bgColor indexed="64"/></patternFill></fill>`;
  const side = (n: string) => `<${n} style="thin"><color rgb="FFBFC7CB"/></${n}>`;
  const font = (x: string) => `<font>${x}<name val="Calibri"/><family val="2"/></font>`;
  const xf = [...xfs.keys()].map((k) => {
    const [id, look] = k.split('|') as [string, Look];
    const [f, b, e] = LOOK_XF[look];
    return `<xf numFmtId="${id}" fontId="${f}" fillId="${b}" borderId="${e}" xfId="0" applyNumberFormat="1"${f ? ' applyFont="1"' : ''}${b ? ' applyFill="1"' : ''}${e ? ' applyBorder="1"' : ''}${look === 'head' ? ' applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>' : '/>'}`;
  });
  put(
    'xl/styles.xml',
    `${HEAD}<styleSheet xmlns="${NS}">${formats.size ? `<numFmts count="${formats.size}">${[...formats].map(([f, i]) => `<numFmt numFmtId="${i}" formatCode="${esc(f)}"/>`).join('')}</numFmts>` : ''}<fonts count="4">${font('<sz val="11"/>')}${font('<b/><sz val="11"/>')}${font('<strike/><sz val="11"/><color rgb="FF9C0006"/>')}${font('<sz val="11"/><color rgb="FF6B7780"/>')}</fonts><fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fill(FILLS.head)}${fill(FILLS.add)}${fill(FILLS.del)}${fill(FILLS.chg)}</fills><borders count="3"><border><left/><right/><top/><bottom/><diagonal/></border><border>${side('left')}${side('right')}${side('top')}${side('bottom')}<diagonal/></border><border><left/><right/><top style="thin"><color rgb="FF5F7480"/></top><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${xf.length}">${xf.join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
  );
  // A filter needs a hidden name as well, or Excel for phones does not show it.
  const defined = sheets.map((s, i) => (s.filter && s.rows.length > s.filter ? `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${esc(names[i].replace(/'/g, "''"))}'!$A$${s.filter}:$${colLetter(Math.max(0, ...s.rows.slice(0, 50).map((r) => r.length - 1)))}$${s.rows.length}</definedName>` : '')).join('');
  put('xl/workbook.xml', `${HEAD}<workbook xmlns="${NS}" xmlns:r="${R}"><sheets>${names.map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets>${defined ? `<definedNames>${defined}</definedNames>` : ''}</workbook>`);
  const RP = 'http://schemas.openxmlformats.org/package/2006/relationships';
  put('xl/_rels/workbook.xml.rels', `${HEAD}<Relationships xmlns="${RP}">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${R}/styles" Target="styles.xml"/><Relationship Id="rId${sheets.length + 2}" Type="${R}/sharedStrings" Target="sharedStrings.xml"/></Relationships>`);
  put('_rels/.rels', `${HEAD}<Relationships xmlns="${RP}"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  put('[Content_Types].xml', `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/></Types>`);
  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 4 }, mimeType: XLSX_MIME }, (m) => onProgress?.(0.7 + m.percent / 340));
}
