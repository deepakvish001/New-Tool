/**
 * DOM-free CSV utilities (safe to import from a Web Worker):
 * a fast streaming CSV parser, delimiter detection and value type inference.
 */

export type ColType = 'integer' | 'number' | 'boolean' | 'date' | 'text' | 'empty';

const NUM_RE = /^[+-]?(\d{1,3}(,\d{3})+|\d{1,2}(,\d{2})+,\d{3}|\d+)?(\.\d+)?([eE][+-]?\d+)?$/;
const MONEY_RE = /^([+-]?)(₹|rs\.?|inr|[$€£¥])\s*(?=[\d.+-])/i;
/** Parse a number from a cell ("1,234.5", "1,50,000" and "₹2,000" ok). NaN when not numeric. */
export function toNumber(v: string): number {
  let s = v.trim();
  if (!NUM_RE.test(s)) s = s.replace(MONEY_RE, '$1');
  if (!s || s === '.' || s === '+' || s === '-' || !NUM_RE.test(s)) return NaN;
  return Number(s.replace(/,/g, ''));
}
const BOOL = new Set(['true', 'false', 'yes', 'no']);
const DATE_RE = /^(\d{4}-\d{1,2}-\d{1,2}([ T]\d{1,2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?|\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}|\d{4}\/\d{1,2}\/\d{1,2})$/;
export const MISSING_RE = /^(na|n\/a|null|nan|none|-|\?|nil|undefined|#n\/a)$/i;
export function isMissing(v: string | undefined | null): boolean {
  if (v === undefined || v === null) return true;
  const s = v.trim();
  return s === '' || MISSING_RE.test(s);
}
export function inferType(values: string[]): ColType {
  let n = 0,
    ints = 0,
    nums = 0,
    bools = 0,
    dates = 0;
  const money = new Set<string>();
  for (const raw of values) {
    if (raw === undefined || isMissing(raw)) continue;
    n++;
    const v = raw.trim();
    if (/^[+-]?0\d+$|^\+\d{8,}$/.test(v)) return 'text'; // a code such as 001001 or a phone number, not an amount
    const x = toNumber(v);
    const sign = MONEY_RE.exec(v)?.[2].toLowerCase();
    if (sign) money.add(/^[ri]/.test(sign) ? '₹' : sign);
    if (Number.isFinite(x)) {
      nums++;
      if (Number.isInteger(x) && !/[.eE]/.test(v)) ints++;
    } else if (BOOL.has(v.toLowerCase())) bools++;
    else if (DATE_RE.test(v)) dates++;
  }
  if (!n) return 'empty';
  if (money.size > 1) return 'text'; // amounts in different currencies cannot be added up
  if (nums === n) return ints === n ? 'integer' : 'number';
  if (bools === n) return 'boolean';
  if (dates === n) return 'date';
  if (nums / n >= 0.97 && n > 30) return ints === nums ? 'integer' : 'number';
  return 'text';
}
export const isNumType = (t: ColType) => t === 'integer' || t === 'number';

/** Guess the delimiter from a text sample. */
export function guessDelimiter(sample: string, candidates = [',', ';', '\t', '|']): string {
  const lines = sample.split(/\r?\n/).filter((l) => l.trim()).slice(0, 30);
  if (lines.length > 1 && !sample.endsWith('\n')) lines.pop();
  let best = ',';
  let bestScore = -1;
  for (const d of candidates) {
    const counts = lines.map((l) => countOutsideQuotes(l, d));
    if (!counts.length || counts[0] === 0) continue;
    const first = counts[0];
    const consistent = counts.filter((c) => c === first).length / counts.length;
    const score = consistent * 10 + Math.min(first, 50) / 50;
    if (score > bestScore) {
      bestScore = score;
      best = d;
    }
  }
  return best;
}
function countOutsideQuotes(line: string, d: string) {
  let n = 0;
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') q = !q;
    else if (c === d && !q) n++;
  }
  return n;
}

/**
 * Streaming CSV parser (RFC 4180 + common variations). Feed text chunks with push();
 * call push('', true) at the end. Rows are delivered through onRow.
 */
export class CsvStream {
  private rest = '';
  rows = 0;
  quoteErrors = 0;
  constructor(
    public delimiter: string,
    private onRow: (row: string[]) => void,
  ) {}

  push(chunk: string, final = false) {
    const buf = this.rest + chunk;
    this.rest = '';
    const n = buf.length;
    const D = this.delimiter.charCodeAt(0);
    const dLen = this.delimiter.length;
    const multi = dLen > 1;
    const delim = this.delimiter;
    let i = 0;
    outer: while (i < n) {
      const rowStart = i;
      const row: string[] = [];
      for (;;) {
        let val: string;
        if (buf.charCodeAt(i) === 34) {
          // quoted field
          let j = i + 1;
          let seg = j;
          val = '';
          for (;;) {
            const q = buf.indexOf('"', j);
            if (q === -1) {
              if (!final) {
                this.rest = buf.slice(rowStart);
                break outer;
              }
              this.quoteErrors++;
              val += buf.slice(seg);
              i = n;
              break;
            }
            if (q + 1 >= n && !final) {
              this.rest = buf.slice(rowStart);
              break outer;
            }
            if (buf.charCodeAt(q + 1) === 34) {
              val += buf.slice(seg, q + 1);
              j = q + 2;
              seg = j;
              continue;
            }
            val += buf.slice(seg, q);
            i = q + 1;
            break;
          }
          // tolerate junk between closing quote and delimiter
          if (i < n) {
            const c = buf.charCodeAt(i);
            if (!(c === 10 || c === 13 || (multi ? buf.startsWith(delim, i) : c === D))) {
              let k = i;
              while (k < n) {
                const cc = buf.charCodeAt(k);
                if (cc === 10 || cc === 13 || (multi ? buf.startsWith(delim, k) : cc === D)) break;
                k++;
              }
              if (k >= n && !final) {
                this.rest = buf.slice(rowStart);
                break outer;
              }
              val += buf.slice(i, k);
              i = k;
            }
          }
        } else {
          let k = i;
          if (multi) {
            while (k < n) {
              const cc = buf.charCodeAt(k);
              if (cc === 10 || cc === 13 || buf.startsWith(delim, k)) break;
              k++;
            }
          } else {
            while (k < n) {
              const cc = buf.charCodeAt(k);
              if (cc === D || cc === 10 || cc === 13) break;
              k++;
            }
          }
          if (k >= n && !final) {
            this.rest = buf.slice(rowStart);
            break outer;
          }
          val = buf.slice(i, k);
          i = k;
        }
        row.push(val);
        if (i >= n) {
          if (!final) {
            this.rest = buf.slice(rowStart);
            break outer;
          }
          this.emit(row);
          break outer;
        }
        const c = buf.charCodeAt(i);
        if (multi ? buf.startsWith(delim, i) : c === D) {
          i += dLen;
          if (i >= n) {
            if (!final) {
              this.rest = buf.slice(rowStart);
              break outer;
            }
            row.push('');
            this.emit(row);
            break outer;
          }
          continue;
        }
        if (c === 13) {
          if (i + 1 >= n && !final) {
            this.rest = buf.slice(rowStart);
            break outer;
          }
          i += buf.charCodeAt(i + 1) === 10 ? 2 : 1;
        } else i += 1; // \n
        this.emit(row);
        break;
      }
    }
  }

  private emit(row: string[]) {
    if (row.length === 1 && row[0] === '') return; // blank line
    this.rows++;
    this.onRow(row);
  }
}

/** Parse a whole string synchronously with CsvStream. */
export function parseCsvText(text: string, delimiter?: string): { rows: string[][]; delimiter: string } {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const d = delimiter && delimiter !== 'auto' ? delimiter : guessDelimiter(text.slice(0, 65536));
  const rows: string[][] = [];
  const p = new CsvStream(d, (r) => rows.push(r));
  p.push(text, true);
  return { rows, delimiter: d };
}

// --- statistics -----------------------------------------------------------------
export function quantileSorted(s: ArrayLike<number>, p: number): number {
  const n = s.length;
  if (!n) return NaN;
  const pos = (n - 1) * p;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return s[lo] + (s[hi] - s[lo]) * (pos - lo);
}

export interface NumSummary {
  count: number;
  sum: number;
  mean: number;
  min: number;
  max: number;
  std: number;
  median: number;
  q1: number;
  q3: number;
  outliers: number;
  lowFence: number;
  highFence: number;
  hist: { from: number; to: number; count: number }[];
}
export function numSummary(values: Float64Array | number[], bins = 20): NumSummary {
  const arr = Float64Array.from(values).sort();
  const n = arr.length;
  let sum = 0;
  for (let i = 0; i < n; i++) sum += arr[i];
  const mean = n ? sum / n : NaN;
  let ss = 0;
  for (let i = 0; i < n; i++) ss += (arr[i] - mean) ** 2;
  const std = n > 1 ? Math.sqrt(ss / (n - 1)) : 0;
  const q1 = quantileSorted(arr, 0.25);
  const q3 = quantileSorted(arr, 0.75);
  const iqr = q3 - q1;
  const lowFence = q1 - 1.5 * iqr;
  const highFence = q3 + 1.5 * iqr;
  let outliers = 0;
  for (let i = 0; i < n; i++) if (arr[i] < lowFence || arr[i] > highFence) outliers++;
  const min = n ? arr[0] : NaN;
  const max = n ? arr[n - 1] : NaN;
  const hist: NumSummary['hist'] = [];
  if (n) {
    const b = min === max ? 1 : bins;
    const w = (max - min) / b || 1;
    for (let k = 0; k < b; k++) hist.push({ from: min + k * w, to: min + (k + 1) * w, count: 0 });
    for (let i = 0; i < n; i++) {
      let k = Math.floor((arr[i] - min) / w);
      if (k >= b) k = b - 1;
      hist[k].count++;
    }
  }
  return { count: n, sum, mean, min, max, std, median: quantileSorted(arr, 0.5), q1, q3, outliers, lowFence, highFence, hist };
}
