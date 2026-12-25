/**
 * Shared helpers for the utilities & business tools (tables, SVG charts, currencies, finance math).
 * Helper file (leading underscore): never loaded as a tool.
 */
import { h, panel, downloadButton, copyButton, money, fmt, type Child } from '../../lib/ui';
import type { OptionSpec } from '../../lib/options';

// ---------------------------------------------------------------------------
// Scoped CSS injection (tools may need a few extra styles; all prefixed "ub-")
// ---------------------------------------------------------------------------
const injected = new Set<string>();
export function injectStyle(id: string, css: string) {
  if (injected.has(id) || typeof document === 'undefined') return;
  injected.add(id);
  const el = document.createElement('style');
  el.dataset.ub = id;
  el.textContent = css;
  document.head.append(el);
}

// ---------------------------------------------------------------------------
// Currencies
// ---------------------------------------------------------------------------
export const CURRENCIES: { value: string; label: string }[] = [
  { value: 'USD', label: 'USD – US dollar ($)' },
  { value: 'INR', label: 'INR – Indian rupee (₹)' },
  { value: 'EUR', label: 'EUR – Euro (€)' },
  { value: 'GBP', label: 'GBP – British pound (£)' },
  { value: 'CAD', label: 'CAD – Canadian dollar' },
  { value: 'AUD', label: 'AUD – Australian dollar' },
  { value: 'AED', label: 'AED – UAE dirham' },
  { value: 'SGD', label: 'SGD – Singapore dollar' },
  { value: 'JPY', label: 'JPY – Japanese yen (¥)' },
  { value: 'CNY', label: 'CNY – Chinese yuan' },
  { value: 'CHF', label: 'CHF – Swiss franc' },
  { value: 'NZD', label: 'NZD – New Zealand dollar' },
  { value: 'ZAR', label: 'ZAR – South African rand' },
  { value: 'BRL', label: 'BRL – Brazilian real' },
  { value: 'MXN', label: 'MXN – Mexican peso' },
  { value: 'SAR', label: 'SAR – Saudi riyal' },
  { value: 'PKR', label: 'PKR – Pakistani rupee' },
  { value: 'BDT', label: 'BDT – Bangladeshi taka' },
  { value: 'LKR', label: 'LKR – Sri Lankan rupee' },
  { value: 'NPR', label: 'NPR – Nepalese rupee' },
  { value: 'NGN', label: 'NGN – Nigerian naira' },
  { value: 'KES', label: 'KES – Kenyan shilling' },
  { value: 'PHP', label: 'PHP – Philippine peso' },
  { value: 'IDR', label: 'IDR – Indonesian rupiah' },
  { value: 'MYR', label: 'MYR – Malaysian ringgit' },
  { value: 'THB', label: 'THB – Thai baht' },
  { value: 'KRW', label: 'KRW – South Korean won' },
  { value: 'HKD', label: 'HKD – Hong Kong dollar' },
  { value: 'SEK', label: 'SEK – Swedish krona' },
  { value: 'NOK', label: 'NOK – Norwegian krone' },
  { value: 'DKK', label: 'DKK – Danish krone' },
  { value: 'PLN', label: 'PLN – Polish złoty' },
  { value: 'TRY', label: 'TRY – Turkish lira' },
  { value: 'RUB', label: 'RUB – Russian ruble' },
  { value: 'EGP', label: 'EGP – Egyptian pound' },
];

export function currencyField(def = 'USD', key = 'currency', label = 'Currency'): OptionSpec {
  return { key, label, type: 'select', options: CURRENCIES, default: def };
}

/** money() with a safe fallback for unknown codes. */
export const cur = (n: number, code = 'USD', max = 2) => money(n, code || 'USD', max);

/** Currency symbol for a code, e.g. "$", "₹". */
export function currencySymbol(code: string): string {
  try {
    const parts = new Intl.NumberFormat(code === 'INR' ? 'en-IN' : 'en-US', { style: 'currency', currency: code }).formatToParts(0);
    return parts.find((p) => p.type === 'currency')?.value ?? code;
  } catch {
    return code;
  }
}

export const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

// ---------------------------------------------------------------------------
// Tables
// ---------------------------------------------------------------------------
const NUMERIC_CELL = /^[\s(+−-]*[^\d\s]{0,4}\s?[\d.,]+\s?(%|[a-zA-Z/]{0,8})?\)?$/;

export type Cell = string | number | Node | null | undefined;

/** Table with right-aligned numeric columns and an optional CSV download, inside a panel. */
export function dataTable(
  headers: string[],
  rows: Cell[][],
  o: { title?: string; csvName?: string; maxRows?: number; highlight?: (row: Cell[], i: number) => boolean; foot?: Cell[] } = {},
): HTMLElement {
  const max = o.maxRows ?? 1500;
  const numericCol = headers.map((_, ci) =>
    rows.slice(0, 50).every((r) => {
      const c = r[ci];
      return c === null || c === undefined || c === '' || typeof c === 'number' || (typeof c === 'string' && NUMERIC_CELL.test(c));
    }),
  );
  const cellText = (c: Cell) => (c instanceof Node ? c.textContent ?? '' : c === null || c === undefined ? '' : typeof c === 'number' ? fmt(c, 4) : c);
  const td = (c: Cell, ci: number, tag: 'td' | 'th' = 'td') =>
    h(tag, { class: numericCol[ci] && ci > 0 ? 'num' : undefined }, c instanceof Node ? c : cellText(c));
  const t = h(
    'table',
    { class: 'tk-table' },
    h('thead', null, h('tr', null, headers.map((x, ci) => h('th', { class: numericCol[ci] && ci > 0 ? 'num' : undefined }, x)))),
    h(
      'tbody',
      null,
      rows.slice(0, max).map((r, i) =>
        h('tr', { style: o.highlight?.(r, i) ? 'background:var(--accent-soft)' : undefined }, r.map((c, ci) => td(c, ci))),
      ),
    ),
    o.foot ? h('tfoot', null, h('tr', { style: 'font-weight:700' }, o.foot.map((c, ci) => td(c, ci)))) : null,
  );
  const wrap = h('div', { class: 'tk-table-wrap' }, t);
  const csv = () =>
    [headers, ...rows, ...(o.foot ? [o.foot] : [])]
      .map((r) => r.map((c) => `"${String(cellText(c as Cell)).replace(/"/g, '""')}"`).join(','))
      .join('\n');
  const more = rows.length > max ? h('div', { class: 'tk-hint' }, `Showing ${max} of ${rows.length} rows (CSV has all rows).`) : null;
  return panel(
    { title: o.title ?? 'Details', actions: o.csvName ? [downloadButton('CSV', csv, o.csvName, 'text/csv')] : [] },
    wrap,
    more,
  );
}

/** Tabs that switch between several prepared elements (e.g. yearly vs monthly schedule). */
export function switcher(items: { label: string; el: HTMLElement }[]): HTMLElement {
  const box = h('div');
  const bar = h('div', { class: 'tk-seg', role: 'group', style: 'align-self:flex-start' });
  const btns = items.map((it, i) =>
    h(
      'button',
      {
        type: 'button',
        'aria-pressed': String(i === 0),
        onClick: () => {
          btns.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
          box.replaceChildren(it.el);
        },
      },
      it.label,
    ),
  );
  bar.append(...btns);
  box.append(items[0].el);
  return h('div', { class: 'tk-col' }, items.length > 1 ? bar : null, box);
}

export const col = (...c: Child[]) => h('div', { class: 'tk-col' }, ...c);

// ---------------------------------------------------------------------------
// SVG charts (theme aware via CSS variables)
// ---------------------------------------------------------------------------
export const PALETTE = ['var(--accent)', 'var(--cat)', '#4d8dff', '#f2685c', '#ea7aae', '#b68cf2', '#e0b400', '#0db5e5'];
const SVGNS = 'http://www.w3.org/2000/svg';
function s<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number | undefined> = {}, ...kids: (Node | string | null)[]) {
  const el = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined) el.setAttribute(k, String(v));
  for (const k of kids) if (k !== null) el.append(k);
  return el;
}

function legend(items: { label: string; color: string; value?: string }[]): HTMLElement {
  return h(
    'div',
    { class: 'tk-row', style: 'gap:6px 16px;font-size:.9rem;color:var(--text-2)' },
    items.map((it) =>
      h(
        'span',
        { style: 'display:inline-flex;align-items:center;gap:6px' },
        h('span', { style: `width:10px;height:10px;border-radius:3px;background:${it.color};display:inline-block` }),
        it.label,
        it.value ? h('strong', { style: 'color:var(--text)' }, it.value) : null,
      ),
    ),
  );
}

/** Donut chart with legend. */
export function donutChart(
  segments: { label: string; value: number; color?: string }[],
  o: { center?: string; centerLabel?: string; format?: (n: number) => string; size?: number } = {},
): HTMLElement {
  const size = o.size ?? 180;
  segments = segments.map((sg) => ({ ...sg, value: Number.isFinite(sg.value) ? sg.value : 0 }));
  const total = segments.reduce((a, b) => a + Math.max(0, b.value), 0);
  if (!Number.isFinite(total)) return h('div', { class: 'tk-hint' }, 'Chart not available for values this large.');
  const r = 70;
  const C = 2 * Math.PI * r;
  const svg = s('svg', { viewBox: '0 0 180 180', width: size, height: size, role: 'img', 'aria-label': 'Chart' });
  svg.append(s('circle', { cx: 90, cy: 90, r, fill: 'none', 'stroke-width': 22, style: 'stroke:var(--surface-3)' }));
  let off = 0;
  segments.forEach((seg, i) => {
    const v = Math.max(0, seg.value);
    if (!total || !v) return;
    const len = (v / total) * C;
    const c = s('circle', {
      cx: 90,
      cy: 90,
      r,
      fill: 'none',
      'stroke-width': 22,
      'stroke-dasharray': `${len} ${C - len}`,
      'stroke-dashoffset': String(-off),
      transform: 'rotate(-90 90 90)',
      style: `stroke:${seg.color ?? PALETTE[i % PALETTE.length]}`,
    });
    c.append(s('title', {}, `${seg.label}: ${o.format ? o.format(seg.value) : fmt(seg.value)} (${fmt((v / total) * 100, 1)}%)`));
    svg.append(c);
    off += len;
  });
  if (o.center)
    svg.append(
      s('text', { x: 90, y: o.centerLabel ? 86 : 95, 'text-anchor': 'middle', style: 'fill:var(--text);font-weight:700;font-size:15px' }, o.center),
    );
  if (o.centerLabel)
    svg.append(s('text', { x: 90, y: 106, 'text-anchor': 'middle', style: 'fill:var(--text-3);font-size:12.5px' }, o.centerLabel));
  return h(
    'div',
    { class: 'tk-row', style: 'gap:18px;align-items:center' },
    svg,
    h(
      'div',
      { class: 'tk-col', style: 'gap:8px;flex:1 1 200px;min-width:0' },
      segments.map((seg, i) =>
        h(
          'div',
          { style: 'display:flex;align-items:center;gap:8px;font-size:.92rem' },
          h('span', { style: `width:12px;height:12px;border-radius:3px;flex:none;background:${seg.color ?? PALETTE[i % PALETTE.length]}` }),
          h('span', { style: 'color:var(--text-2);flex:1' }, seg.label),
          h('strong', { style: 'font-variant-numeric:tabular-nums' }, o.format ? o.format(seg.value) : fmt(seg.value)),
          h('span', { style: 'color:var(--text-3);width:52px;text-align:right' }, total ? `${fmt((Math.max(0, seg.value) / total) * 100, 1)}%` : ''),
        ),
      ),
    ),
  );
}

function niceTicks(min: number, max: number, count = 5): number[] {
  if (min === max) {
    max = min + 1;
  }
  const span = max - min;
  const step0 = span / count;
  const mag = Math.pow(10, Math.floor(Math.log10(step0)));
  const norm = step0 / mag;
  const step = (norm >= 5 ? 10 : norm >= 2 ? 5 : norm >= 1 ? 2 : 1) * mag;
  const start = Math.floor(min / step) * step;
  const out: number[] = [];
  for (let v = start; v <= max + step * 0.001; v += step) out.push(Number(v.toPrecision(12)));
  if (out[out.length - 1] < max) out.push(out[out.length - 1] + step);
  return out;
}

export function compactNum(n: number): string {
  const a = Math.abs(n);
  if (a >= 1e12) return fmt(n / 1e12, 1) + 'T';
  if (a >= 1e9) return fmt(n / 1e9, 1) + 'B';
  if (a >= 1e6) return fmt(n / 1e6, 1) + 'M';
  if (a >= 1e3) return fmt(n / 1e3, 1) + 'K';
  return fmt(n, 2);
}

/** Bar chart (grouped or stacked) or line chart over labelled x values. */
export function xyChart(o: {
  labels: (string | number)[];
  series: { name: string; values: number[]; color?: string }[];
  type?: 'bar' | 'line' | 'area';
  stacked?: boolean;
  format?: (n: number) => string;
  height?: number;
  title?: string;
}): HTMLElement {
  const W = 640;
  const H = o.height ?? 240;
  const pad = { l: 56, r: 12, t: 12, b: 28 };
  const n = o.labels.length;
  const type = o.type ?? 'bar';
  const colors = o.series.map((se, i) => se.color ?? PALETTE[i % PALETTE.length]);
  let lo = 0;
  let hi = 0;
  for (let i = 0; i < n; i++) {
    if (o.stacked) {
      let pos = 0;
      let neg = 0;
      for (const se of o.series) {
        const v = Number.isFinite(se.values[i]) ? se.values[i] : 0;
        if (v >= 0) pos += v;
        else neg += v;
      }
      hi = Math.max(hi, pos);
      lo = Math.min(lo, neg);
    } else
      for (const se of o.series) {
        const v = se.values[i] ?? 0;
        if (Number.isFinite(v)) {
          hi = Math.max(hi, v);
          lo = Math.min(lo, v);
        }
      }
  }
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || Math.abs(hi - lo) > 1e300) return h('div', { class: 'tk-hint' }, 'Chart not available for values this large.');
  const ticks = niceTicks(lo, hi);
  if (!ticks.every(Number.isFinite) || ticks.length > 50) return h('div', { class: 'tk-hint' }, 'Chart not available for these values.');
  const y0 = ticks[0];
  const y1 = ticks[ticks.length - 1];
  const ih = H - pad.t - pad.b;
  const iw = W - pad.l - pad.r;
  const Y = (v: number) => pad.t + ih - ((v - y0) / (y1 - y0 || 1)) * ih;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, width: '100%', style: 'max-width:100%;height:auto;display:block', role: 'img', 'aria-label': o.title ?? 'Chart' });
  const f = o.format ?? compactNum;
  for (const t of ticks) {
    svg.append(s('line', { x1: pad.l, x2: W - pad.r, y1: Y(t), y2: Y(t), style: 'stroke:var(--border)', 'stroke-width': 1 }));
    svg.append(s('text', { x: pad.l - 6, y: Y(t) + 4, 'text-anchor': 'end', style: 'fill:var(--text-3);font-size:12.5px' }, f(t)));
  }
  const every = Math.max(1, Math.ceil(n / 12));
  const slot = iw / Math.max(1, n);
  const X = (i: number) => (type === 'bar' ? pad.l + slot * i + slot / 2 : pad.l + (n <= 1 ? iw / 2 : (iw * i) / (n - 1)));
  o.labels.forEach((lab, i) => {
    if (i % every === 0 || (i === n - 1 && (n - 1) % every >= Math.ceil(every / 2)))
      svg.append(s('text', { x: X(i), y: H - 8, 'text-anchor': 'middle', style: 'fill:var(--text-3);font-size:12.5px' }, String(lab)));
  });
  if (type === 'bar') {
    const groups = o.stacked ? 1 : o.series.length;
    const bw = Math.max(2, Math.min(42, (slot * 0.72) / groups));
    for (let i = 0; i < n; i++) {
      let pos = 0;
      let neg = 0;
      o.series.forEach((se, si) => {
        const v = se.values[i] ?? 0;
        if (!Number.isFinite(v)) return;
        let top: number;
        let bottom: number;
        let x: number;
        if (o.stacked) {
          x = X(i) - bw / 2;
          if (v >= 0) {
            bottom = Y(pos);
            pos += v;
            top = Y(pos);
          } else {
            top = Y(neg);
            neg += v;
            bottom = Y(neg);
          }
        } else {
          x = X(i) - (bw * groups) / 2 + bw * si;
          top = Y(Math.max(v, 0));
          bottom = Y(Math.min(v, 0));
        }
        const r = s('rect', { x, y: Math.min(top, bottom), width: bw - (o.stacked ? 0 : 1), height: Math.max(0.5, Math.abs(bottom - top)), rx: 2, style: `fill:${colors[si]}` });
        r.append(s('title', {}, `${o.labels[i]} · ${se.name}: ${o.format ? o.format(v) : fmt(v, 2)}`));
        svg.append(r);
      });
    }
  } else {
    o.series.forEach((se, si) => {
      const pts = se.values.map((v, i) => [X(i), Y(Number.isFinite(v) ? v : 0)] as const);
      if (!pts.length) return;
      const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
      if (type === 'area')
        svg.append(
          s('path', {
            d: `${d} L${pts[pts.length - 1][0].toFixed(1)},${Y(Math.max(y0, 0))} L${pts[0][0].toFixed(1)},${Y(Math.max(y0, 0))} Z`,
            style: `fill:${colors[si]};opacity:.14`,
          }),
        );
      svg.append(s('path', { d, fill: 'none', 'stroke-width': 2.5, 'stroke-linejoin': 'round', style: `stroke:${colors[si]}` }));
      if (pts.length <= 60)
        pts.forEach((p, i) => {
          const c = s('circle', { cx: p[0], cy: p[1], r: 3, style: `fill:${colors[si]}` });
          c.append(s('title', {}, `${o.labels[i]} · ${se.name}: ${o.format ? o.format(se.values[i]) : fmt(se.values[i], 2)}`));
          svg.append(c);
        });
    });
  }
  return h(
    'div',
    { class: 'tk-col', style: 'gap:8px' },
    o.title ? h('div', { style: 'font-weight:650;font-size:.92rem' }, o.title) : null,
    o.series.length > 1 || o.title ? legend(o.series.map((se, i) => ({ label: se.name, color: colors[i] }))) : null,
    svg,
  );
}

/** Horizontal bar showing a value's position on a scale with coloured bands (BMI etc). */
export function gauge(
  value: number,
  bands: { to: number; label: string; color: string }[],
  min: number,
  max: number,
): HTMLElement {
  const pctOf = (v: number) => ((Math.min(max, Math.max(min, v)) - min) / (max - min)) * 100;
  let prev = min;
  const segs = bands.map((b) => {
    const w = pctOf(b.to) - pctOf(prev);
    prev = b.to;
    return h('div', { style: `width:${w}%;background:${b.color};height:100%`, title: b.label });
  });
  return h(
    'div',
    { class: 'tk-col', style: 'gap:6px' },
    h(
      'div',
      { style: 'position:relative;height:14px;border-radius:999px;overflow:hidden;display:flex' },
      segs,
    ),
    h(
      'div',
      { style: 'position:relative;height:14px' },
      h('div', {
        style: `position:absolute;left:calc(${pctOf(value)}% - 7px);top:-6px;width:0;height:0;border-left:7px solid transparent;border-right:7px solid transparent;border-bottom:10px solid var(--text)`,
      }),
    ),
    h(
      'div',
      { class: 'tk-row', style: 'justify-content:space-between;font-size:.86rem;color:var(--text-3)' },
      bands.map((b) => h('span', null, b.label)),
    ),
  );
}

// ---------------------------------------------------------------------------
// Finance math
// ---------------------------------------------------------------------------
/** Level payment for a loan. rate = periodic rate (e.g. annual/12/100). */
export function pmt(principal: number, rate: number, periods: number): number {
  if (periods <= 0) return NaN;
  if (rate === 0) return principal / periods;
  const f = Math.pow(1 + rate, periods);
  return (principal * rate * f) / (f - 1);
}

export interface AmortRow {
  period: number;
  payment: number;
  principal: number;
  interest: number;
  extra: number;
  balance: number;
}

/** Amortization schedule with optional extra payment per period. */
export function amortize(principal: number, rate: number, periods: number, extra = 0): AmortRow[] {
  const pay = pmt(principal, rate, periods);
  const rows: AmortRow[] = [];
  let bal = principal;
  for (let p = 1; p <= periods && bal > 0.005; p++) {
    const interest = bal * rate;
    let princ = Math.min(pay - interest, bal);
    const ex = Math.min(Math.max(0, extra), bal - princ);
    if (princ < 0) princ = 0;
    bal = bal - princ - ex;
    if (bal < 0.005) bal = 0;
    rows.push({ period: p, payment: princ + interest + ex, principal: princ, interest, extra: ex, balance: bal });
    if (bal <= 0) break;
  }
  return rows;
}

/** Group period rows into years (12 periods each). */
export function yearly(rows: AmortRow[], perYear = 12) {
  const out: { year: number; payment: number; principal: number; interest: number; balance: number }[] = [];
  rows.forEach((r, i) => {
    const y = Math.floor(i / perYear);
    if (!out[y]) out[y] = { year: y + 1, payment: 0, principal: 0, interest: 0, balance: 0 };
    out[y].payment += r.payment;
    out[y].principal += r.principal + r.extra;
    out[y].interest += r.interest;
    out[y].balance = r.balance;
  });
  return out;
}

/**
 * "1,500" and "1,50,000" as one number. A comma can also separate two numbers, so it is only taken out when
 * the text separates its numbers in another way (spaces, new lines, ";") and every inner comma groups digits.
 */
export function joinThousands(text: string): string {
  const parts = text.split(/([\s;]+)/);
  const inner = parts.filter((p) => /\d,\d/.test(p));
  if (!inner.length || parts.length < 3 || !inner.every((p) => /^[^\d,]*\d{1,3}(,\d{2})*,\d{3}(\.\d+)?[^\d]*$|^[^\d,]*\d{1,3}(,\d{3})+(\.\d+)?[^\d]*$/.test(p))) return text;
  return parts.map((p) => p.replace(/(\d),(?=\d)/g, '$1')).join('');
}

/** Parse numbers from free text (commas, spaces, new lines). */
export function parseNumbers(text: string): number[] {
  return (text.match(/-?\d[\d_]*(?:\.\d+)?(?:e[-+]?\d+)?|-?\.\d+/gi) ?? []).map((x) => Number(x.replace(/_/g, ''))).filter(Number.isFinite);
}

/** "1 year 2 months" style text for a count of months. */
export function monthsToText(m: number): string {
  const y = Math.floor(m / 12);
  const mm = Math.round(m % 12);
  const parts: string[] = [];
  if (y) parts.push(`${y} year${y === 1 ? '' : 's'}`);
  if (mm || !y) parts.push(`${mm} month${mm === 1 ? '' : 's'}`);
  return parts.join(' ');
}

export function addMonths(d: Date, n: number): Date {
  const r = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate();
  r.setDate(Math.min(d.getDate(), last));
  return r;
}

export const monthLabel = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

/** Today's date as yyyy-mm-dd in local time. */
export function todayISO(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return isoDate(d);
}
export function isoDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
/** Parse yyyy-mm-dd as a local date (not UTC). */
export function parseISODate(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s ?? '');
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}
export const longDate = (d: Date) => d.toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'long', day: 'numeric' });

/** Big highlighted text block with a copy button (for word outputs etc). */
export function bigText(text: string, o: { copy?: boolean; mono?: boolean } = {}): HTMLElement {
  const box = h('div', {
    style: `font-size:1.15rem;font-weight:600;line-height:1.5;padding:14px 16px;border-radius:var(--radius);background:var(--accent-soft);border:1px solid var(--accent-soft-2);overflow-wrap:anywhere;${o.mono ? 'font-family:var(--mono)' : ''}`,
  }, text);
  if (o.copy === false) return box;
  const btn = copyButton(() => text);
  return h('div', { class: 'tk-col', style: 'gap:8px' }, box, h('div', { class: 'tk-row' }, btn));
}
