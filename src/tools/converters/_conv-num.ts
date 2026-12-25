/** Number parsing and formatting shared by the "conv" converter pages. */

/** Parse what people really type: "1,234.5", "1,5", "5 1/2", "3/4", "1e3", "-40". Returns NaN when it is not a number. */
export function parseNum(raw: string): number {
  let s = raw.trim().replace(/[\u2212\u2013]/g, '-').replace(/\u00a0/g, ' ');
  if (!s) return NaN;
  const frac = /^([+-]?)(?:(\d+)[\s-]+)?(\d+)\s*[/\u2044]\s*(\d+)$/.exec(s);
  if (frac) {
    const den = Number(frac[4]);
    if (!den) return NaN;
    const v = Number(frac[2] ?? 0) + Number(frac[3]) / den;
    return frac[1] === '-' ? -v : v;
  }
  s = s.replace(/[\s_']/g, '');
  if (s.includes(',')) {
    // A single comma that is not a thousands separator is read as a decimal comma.
    const decimalComma = !s.includes('.') && /^[+-]?\d*,\d+$/.test(s) && !/^[+-]?[1-9]\d{0,2},\d{3}$/.test(s);
    s = decimalComma ? s.replace(',', '.') : s.replace(/,/g, '');
  }
  if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s)) return NaN;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

/** Like parseNum but also reads multiples of pi: "pi", "π/3", "2pi/3", "-1.5π". */
export function parsePi(raw: string): number {
  const m = /^([+-]?)(\d+(?:\.\d+)?|\.\d+)?\*?(?:pi|\u03c0)(?:\/(\d+(?:\.\d+)?))?$/i.exec(raw.replace(/[\u2212\u2013]/g, '-').replace(/\s+/g, ''));
  if (!m) return parseNum(raw);
  const v = (Number(m[2] ?? 1) * Math.PI) / Number(m[3] ?? 1);
  return Number.isFinite(v) ? (m[1] === '-' ? -v : v) : NaN;
}

/** Like parseNum but also reads heights such as 5'10", 5ft 10 1/2in and returns decimal feet. */
export function parseFeet(raw: string): number {
  const s = raw.trim().toLowerCase().replace(/[\u2019\u2032]/g, "'").replace(/[\u201d\u2033]/g, '"');
  const m = /^(\d+(?:\.\d+)?)\s*(?:'(?!')|ft|feet|foot)\s*(?:(\d+(?:\.\d+)?(?:[\s-]+\d+\/\d+)?|\d+\/\d+)\s*(?:"|''|inches|inch|in)?)?$/.exec(s);
  if (m) return Number(m[1]) + (m[2] ? parseNum(m[2]) : 0) / 12;
  return parseNum(raw);
}

/** Remove floating point noise such as 0.30000000000000004. */
export const clean = (n: number) => (Number.isFinite(n) ? Number(n.toPrecision(13)) : n);

/** precision: 'auto' or a number of decimals. */
export function show(n: number, precision: string = 'auto', grouping = true): string {
  if (!Number.isFinite(n)) return '—';
  const v = clean(n);
  const abs = Math.abs(v);
  if (abs >= 1e15 || (abs !== 0 && abs < 1e-9)) return v.toExponential(6).replace(/\.?0+e/, 'e');
  const opts: Intl.NumberFormatOptions = { useGrouping: grouping };
  if (precision !== 'auto') {
    opts.minimumFractionDigits = 0;
    opts.maximumFractionDigits = Number(precision);
  } else if (abs >= 1000) opts.maximumFractionDigits = 2;
  else if (abs >= 1 || abs === 0) opts.maximumFractionDigits = abs < 10 ? 5 : 4;
  else opts.maximumSignificantDigits = 5;
  const out = v.toLocaleString('en-US', opts);
  return out === '-0' ? '0' : out;
}

/** Conversion factor with up to 10 significant digits. */
export function factorText(k: number): string {
  const v = Number(k.toPrecision(10));
  if (v !== 0 && (Math.abs(v) < 1e-6 || Math.abs(v) >= 1e15)) return v.toExponential().replace('e+', 'e');
  return v.toLocaleString('en-US', { maximumFractionDigits: 15 });
}

/** Decimal inches as a mixed fraction to the nearest 1/den, e.g. 9 13/16. */
export function inchFraction(value: number, den = 16): string {
  if (!Number.isFinite(value)) return '—';
  const sign = value < 0 ? '-' : '';
  let n = Math.round(Math.abs(value) * den);
  let d = den;
  const whole = Math.floor(n / d);
  n -= whole * d;
  while (n && n % 2 === 0 && d % 2 === 0) {
    n /= 2;
    d /= 2;
  }
  if (!n) return `${sign}${whole}`;
  return `${sign}${whole ? whole + ' ' : ''}${n}/${d}`;
}

/** Total inches as feet and inches, rolling 12 in over to the next foot. */
export function feetInches(totalInches: number, step = 0.1): string {
  if (!Number.isFinite(totalInches)) return '—';
  const t = Math.round(Math.abs(totalInches) / step) * step;
  let ft = Math.floor(t / 12 + 1e-9);
  let inch = Number((t - ft * 12).toFixed(2));
  if (inch >= 12) {
    ft++;
    inch = 0;
  }
  return `${totalInches < 0 ? '-' : ''}${ft.toLocaleString('en-US')} ft ${Math.max(0, inch)} in`;
}

/** Major + minor unit split, e.g. 154.3 lb -> 11 st 0.3 lb. */
export function split(total: number, per: number, major: string, minor: string, dec = 1): string {
  if (!Number.isFinite(total)) return '—';
  const f = 10 ** dec;
  const t = Math.round(Math.abs(total) * f) / f;
  const a = Math.floor(t / per + 1e-9);
  const b = Number((t - a * per).toFixed(dec));
  return `${total < 0 ? '-' : ''}${a.toLocaleString('en-US')} ${major} ${Math.max(0, b)} ${minor}`;
}

/** Rows as CSV text. The byte order mark makes Excel read ½, × and π correctly. */
export const csv = (rows: (string | number)[][]) =>
  '\ufeff' + rows.map((r) => r.map((c) => (/[",\n]/.test(String(c)) ? `"${String(c).replace(/"/g, '""')}"` : String(c))).join(',')).join('\n');
