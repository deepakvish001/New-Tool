/** Reading spreadsheets with SheetJS: open a workbook and turn a sheet into rows of values. */

export const xlsx = () => import('xlsx');
export const isTextFile = (f: File) => /\.(csv|tsv|txt)$/i.test(f.name);

export async function readBook(f: File) {
  const XLSX = await xlsx();
  // Text files are read as they are: no guessed encoding, dates or numbers.
  if (isTextFile(f)) return XLSX.read(await f.text(), { type: 'string', raw: true });
  const buf = await f.arrayBuffer();
  try {
    // Excel shows the default date format in the order of the computer's region, so the year goes first here.
    return XLSX.read(buf, { type: 'array', cellNF: true, dateNF: 'yyyy-mm-dd', cellDates: /\.f?ods$/i.test(f.name) });
  } catch (e: any) {
    if (/password|encrypt/i.test(String(e?.message))) throw new Error('This workbook is password protected. Remove the password in Excel first.');
    throw new Error('Could not read this file as a spreadsheet: ' + (e?.message ?? e));
  }
}

const two = (n: number) => String(n).padStart(2, '0');
/** Rows of a sheet without blank ones. shown: text as the sheet displays it; otherwise full numbers, booleans and ISO dates. */
export async function sheetRows(wb: any, name: string, shown = false): Promise<(string | number | boolean)[][]> {
  const { utils, SSF } = await xlsx();
  const ws = wb.Sheets[name];
  if (!ws?.['!ref']) return [];
  const date1904 = !!wb.Workbook?.WBProps?.date1904;
  /** SheetJS leaves cells with the Indian grouping #,##,##0 unformatted: format in thousands, then move the commas. */
  const indian = (c: any): string | undefined => {
    const z = String(c.z ?? '');
    if (!z.includes('#,##,##0')) return undefined;
    const s: string = SSF.format(z.replaceAll('#,##,##0', '#,##0'), c.v);
    return s.replace(/\d{1,3}(?:,\d{3})+/, (n) => n.replaceAll(',', '').replace(/\B(?=(?:\d{2})*\d{3}$)/g, ','));
  };
  const value = (c: any): string | number | boolean => {
    if (!c || c.v === undefined || c.v === null) return '';
    if (c.t === 'e') return shown ? (c.w ?? '') : '';
    if (c.t === 'b' && !shown) return c.v;
    if (c.t === 'd' && c.z !== 'HH:MM:SS' && !(shown && c.w)) {
      // OpenDocument: a plain date is midnight UTC, a date with a time is in local time.
      const d: Date = c.v;
      return /:/.test(c.w ?? '') ? `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}` : d.toISOString().slice(0, 10);
    }
    if (c.t !== 'n') return String(c.t === 's' ? c.v : (c.w ?? c.v));
    const w: string = c.w ?? indian(c) ?? String(c.v);
    const z = String(c.z ?? '');
    if (z && SSF.is_date(z)) {
      const hasDate = /[yd]/i.test(z.replace(/"[^"]*"|\\.|\[[^\]]*\]/g, ''));
      if (!hasDate || (shown && !/^m\/d\/yy( |$)/.test(z))) return w;
      const d: any = SSF.parse_date_code(c.v, { date1904 });
      if (!d) return w;
      return `${d.y}-${two(d.m)}-${two(d.d)}${d.H || d.M || d.S ? ` ${two(d.H)}:${two(d.M)}:${two(Math.floor(d.S))}` : ''}`;
    }
    if (/^0\d+$/.test(w)) return w; // a code such as 001001
    if (shown && z !== 'General') return w;
    const n = Number.isSafeInteger(c.v) ? c.v : Number(Number(c.v).toPrecision(15)); // 15 digits, like Excel: 0.1 + 0.2 is 0.3
    return shown ? String(n) : n;
  };
  const { s, e } = utils.decode_range(ws['!ref']);
  const cols = Array.from({ length: e.c - s.c + 1 }, (_, j) => utils.encode_col(s.c + j));
  const rows: (string | number | boolean)[][] = [];
  for (let r = s.r; r <= e.r; r++) {
    const row = cols.map((c) => value(ws[c + (r + 1)]));
    if (row.some((v) => v !== '')) rows.push(row);
  }
  return rows;
}
