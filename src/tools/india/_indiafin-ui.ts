/** Shared helpers for the "indiafin" pack: dates, validation, loan maths and a small line chart. */
import { h, escapeHtml } from '../../lib/ui';
import { inr, shortInr, need, emi } from './_fin';

const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar date as YYYY-MM-DD. */
export function isoToday(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Parse YYYY-MM-DD into a UTC date, throwing a readable error. */
export function parseDate(s: string, label = 'date'): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  need(!!m, `Choose a valid ${label}.`);
  const d = new Date(Date.UTC(+m![1], +m![2] - 1, +m![3]));
  need(d.getUTCDate() === +m![3], `Choose a valid ${label}.`);
  return d;
}

export function addMonths(d: Date, n: number): Date {
  const first = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(d.getUTCDate(), last));
  return first;
}

export const niceDate = (d: Date) =>
  d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** Start year of the Indian financial year containing the date. */
export const fyStart = (d: Date) => (d.getUTCMonth() >= 3 ? d.getUTCFullYear() : d.getUTCFullYear() - 1);
export const fyLabel = (y: number) => `${y}-${pad((y + 1) % 100)}`;

/** Number check with a readable message. */
export function num(v: number, label: string, min = 0, max = Infinity): number {
  need(Number.isFinite(v), `Enter ${label}.`);
  need(v >= min, min === 0 ? `${cap(label)} cannot be negative.` : `${cap(label)} must be at least ${min}.`);
  need(v <= max, `${cap(label)} must be ${max} or less.`);
  return v;
}
export const positive = (v: number, label: string, max = Infinity) => {
  num(v, label, 0, max);
  need(v > 0, `${cap(label)} must be more than zero.`);
  return v;
};
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** An optional number: blank or invalid falls back to the default. */
export const orDefault = (v: number, d: number) => (Number.isFinite(v) && v >= 0 ? v : d);

export function durationText(months: number): string {
  const y = Math.floor(months / 12);
  const m = months % 12;
  const parts = [y ? `${y} yr` : '', m ? `${m} mo` : ''].filter(Boolean);
  return parts.join(' ') || '0 mo';
}

export interface Month {
  n: number;
  payment: number;
  interest: number;
  principal: number;
  extra: number;
  balance: number;
}

/** Amortise a loan. extra(n) is the prepayment made with instalment n. */
export function amortise(
  principal: number,
  rate: number,
  months: number,
  o: { extra?: (n: number) => number; mode?: 'tenure' | 'emi' } = {},
): Month[] {
  const i = rate / 1200;
  let bal = principal;
  let pay = emi(principal, rate, months);
  const out: Month[] = [];
  for (let n = 1; n <= months && bal > 0.005; n++) {
    const interest = bal * i;
    const p = n === months ? bal : Math.min(bal, pay - interest);
    bal -= p;
    const extra = Math.min(Math.max(0, bal), Math.max(0, o.extra?.(n) ?? 0));
    bal -= extra;
    if (bal < 0.005) bal = 0;
    out.push({ n, payment: p + interest, interest, principal: p, extra, balance: bal });
    if (extra > 0 && o.mode === 'emi' && bal > 0 && n < months) pay = emi(bal, rate, months - n);
  }
  return out;
}

export function yearlyRows(rows: Month[], perYear = 12): (string | number)[][] {
  const out: (string | number)[][] = [];
  for (let k = 0; k < rows.length; k += perYear) {
    const s = rows.slice(k, k + perYear);
    const sum = (f: (m: Month) => number) => s.reduce((a, m) => a + f(m), 0);
    out.push([
      out.length + 1,
      inr(sum((m) => m.principal + m.extra)),
      inr(sum((m) => m.interest)),
      inr(sum((m) => m.payment + m.extra)),
      inr(s[s.length - 1].balance),
    ]);
  }
  return out;
}

/** Yearly nominal rate (monthly rests) at which the instalments repay the net amount received. */
export function solveApr(net: number, payment: number, months: number): number {
  if (!(net > 0) || payment * months <= net) return 0;
  let lo = 0;
  let hi = 1000;
  for (let k = 0; k < 200; k++) {
    const mid = (lo + hi) / 2;
    if (emi(net, mid, months) > payment) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}

export interface Series {
  label: string;
  color: string;
  values: number[];
}

/** Line chart for comparing rupee values over years (index 0 = start). */
export function lineChart(title: string, series: Series[], xLabel = 'Yr'): HTMLElement {
  // A narrower drawing keeps the axis labels readable on phones.
  const narrow = typeof window !== 'undefined' && window.innerWidth < 640;
  const W = narrow ? 340 : 640;
  const H = 230;
  const L = 60;
  const T = 10;
  const iw = W - L - 12;
  const ih = H - T - 26;
  const n = Math.max(2, ...series.map((s) => s.values.length));
  const max = Math.max(1, ...series.flatMap((s) => s.values.filter(Number.isFinite)));
  const x = (i: number) => L + (iw * i) / (n - 1);
  const y = (v: number) => T + ih - (ih * Math.max(0, v)) / max;
  let g = '';
  for (let k = 0; k <= 4; k++) {
    const yy = T + ih - (ih * k) / 4;
    g += `<line x1="${L}" x2="${W - 8}" y1="${yy}" y2="${yy}" style="stroke:var(--border)"></line>`;
    g += `<text x="${L - 6}" y="${yy + 3}" text-anchor="end" font-size="10" style="fill:var(--text-3)">${escapeHtml(shortInr((max * k) / 4))}</text>`;
  }
  const every = Math.ceil((n - 1) / (narrow ? 5 : 10));
  for (let i = 0; i < n; i += every)
    g += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle" font-size="10" style="fill:var(--text-3)">${escapeHtml(xLabel)} ${i}</text>`;
  const lines = series
    .map(
      (s) =>
        `<polyline fill="none" stroke-width="2.5" stroke-linejoin="round" style="stroke:${s.color}" points="${s.values
          .map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`)
          .join(' ')}"></polyline>`,
    )
    .join('');
  const legend = h(
    'div',
    { class: 'tk-row', style: 'gap:14px;font-size:.82rem;color:var(--text-2)' },
    series.map((s) =>
      h(
        'span',
        { style: 'display:inline-flex;align-items:center;gap:6px' },
        h('span', { style: `width:14px;height:3px;border-radius:2px;background:${s.color}` }),
        s.label,
      ),
    ),
  );
  return h(
    'div',
    { class: 'tk-panel' },
    h('div', { class: 'tk-panel-title' }, h('span', null, title), legend),
    h('div', {
      html: `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${escapeHtml(title)}" style="display:block;max-height:270px">${g}${lines}</svg>`,
    }),
  );
}
