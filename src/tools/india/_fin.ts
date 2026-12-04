/** Shared helpers for India finance tools: INR formatting, tiny SVG charts, disclaimers. */
import { h, money, escapeHtml, notice } from '../../lib/ui';

/** ₹ with Indian grouping (1,00,000). Whole rupees by default. */
export const inr = (n: number, decimals = 0) => money(n, 'INR', decimals);

/** Compact INR: ₹45K, ₹12.5L, ₹1.25Cr. */
export function shortInr(n: number): string {
  const a = Math.abs(n);
  const s = n < 0 ? '-' : '';
  const t = (v: number) => (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)).replace(/\.?0+$/, '');
  if (a >= 1e7) return `${s}₹${t(a / 1e7)}Cr`;
  if (a >= 1e5) return `${s}₹${t(a / 1e5)}L`;
  if (a >= 1e3) return `${s}₹${t(a / 1e3)}K`;
  return `${s}₹${Math.round(a)}`;
}

export const COLORS = {
  invested: 'var(--accent)',
  returns: '#f59e0b',
  third: '#10b981',
};

const finite = (n: number) => (Number.isFinite(n) ? n : 0);

/** Donut chart with legend. Values must be >= 0. */
export function donut(parts: { label: string; value: number; color: string }[]): HTMLElement {
  const total = parts.reduce((s, p) => s + Math.max(0, finite(p.value)), 0);
  const r = 15.915494; // circumference 100
  let offset = 25;
  const segs = parts
    .map((p) => {
      const v = total > 0 ? (Math.max(0, finite(p.value)) / total) * 100 : 0;
      const seg = `<circle cx="21" cy="21" r="${r}" fill="none" style="stroke:${p.color}" stroke-width="6" stroke-dasharray="${v.toFixed(3)} ${(100 - v).toFixed(3)}" stroke-dashoffset="${offset.toFixed(3)}"></circle>`;
      offset = (offset - v + 100) % 100;
      return seg;
    })
    .join('');
  const svg = `<svg viewBox="0 0 42 42" width="150" height="150" role="img" aria-label="Breakdown chart"><circle cx="21" cy="21" r="${r}" fill="none" style="stroke:var(--surface-3)" stroke-width="6"></circle>${segs}</svg>`;
  const legend = h(
    'div',
    { class: 'tk-col', style: 'gap:6px;font-size:.88rem' },
    parts.map((p) =>
      h(
        'div',
        { style: 'display:flex;align-items:center;gap:8px' },
        h('span', { style: `width:12px;height:12px;border-radius:3px;background:${p.color};flex:none` }),
        h('span', { style: 'color:var(--text-2)' }, p.label),
        h('strong', { style: 'margin-left:auto;font-variant-numeric:tabular-nums' }, inr(p.value)),
        h('span', { style: 'color:var(--text-3);width:46px;text-align:right' }, total > 0 ? `${((Math.max(0, p.value) / total) * 100).toFixed(1)}%` : ''),
      ),
    ),
  );
  return h(
    'div',
    { class: 'tk-panel', style: 'display:flex;flex-wrap:wrap;align-items:center;gap:20px' },
    h('div', { html: svg, style: 'flex:none' }),
    h('div', { style: 'flex:1 1 220px;min-width:0' }, legend),
  );
}

/** Stacked bar chart (e.g. invested vs returns per year). */
export function stackedBars(
  rows: { label: string; a: number; b: number }[],
  labels: { a: string; b: string } = { a: 'Invested', b: 'Returns' },
  colors: { a: string; b: string } = { a: COLORS.invested, b: COLORS.returns },
): HTMLElement {
  if (!rows.length) return h('div');
  // Sample down to at most 40 bars.
  const step = Math.ceil(rows.length / 40);
  const data = rows.filter((_, i) => (rows.length - 1 - i) % step === 0);
  const max = Math.max(1, ...data.map((r) => finite(r.a) + Math.max(0, finite(r.b))));
  const W = 640;
  const H = 220;
  const padL = 58;
  const padB = 22;
  const innerW = W - padL - 8;
  const innerH = H - padB - 10;
  const bw = innerW / data.length;
  let bars = '';
  data.forEach((r, i) => {
    const x = padL + i * bw + bw * 0.15;
    const w = Math.max(1, bw * 0.7);
    const ha = (Math.max(0, finite(r.a)) / max) * innerH;
    const hb = (Math.max(0, finite(r.b)) / max) * innerH;
    const y0 = 10 + innerH;
    bars += `<rect x="${x.toFixed(1)}" y="${(y0 - ha).toFixed(1)}" width="${w.toFixed(1)}" height="${ha.toFixed(1)}" rx="1.5" style="fill:${colors.a}"><title>${escapeHtml(r.label)}: ${escapeHtml(labels.a)} ${escapeHtml(inr(r.a))}</title></rect>`;
    bars += `<rect x="${x.toFixed(1)}" y="${(y0 - ha - hb).toFixed(1)}" width="${w.toFixed(1)}" height="${hb.toFixed(1)}" rx="1.5" style="fill:${colors.b}"><title>${escapeHtml(r.label)}: ${escapeHtml(labels.b)} ${escapeHtml(inr(r.b))}</title></rect>`;
    const every = Math.ceil(data.length / 10);
    if (i % every === 0 || i === data.length - 1)
      bars += `<text x="${(x + w / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle" font-size="10" style="fill:var(--text-3)">${escapeHtml(r.label)}</text>`;
  });
  let grid = '';
  for (let g = 0; g <= 4; g++) {
    const y = 10 + innerH - (innerH * g) / 4;
    grid += `<line x1="${padL}" x2="${W - 4}" y1="${y}" y2="${y}" style="stroke:var(--border)" stroke-width="1"></line>`;
    grid += `<text x="${padL - 6}" y="${y + 3}" text-anchor="end" font-size="10" style="fill:var(--text-3)">${escapeHtml(shortInr((max * g) / 4))}</text>`;
  }
  const svg = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Growth chart" style="display:block;max-height:260px">${grid}${bars}</svg>`;
  const legend = h(
    'div',
    { class: 'tk-row', style: 'gap:16px;font-size:.82rem;color:var(--text-2)' },
    [
      [labels.a, colors.a],
      [labels.b, colors.b],
    ].map(([l, c]) => h('span', { style: 'display:inline-flex;align-items:center;gap:6px' }, h('span', { style: `width:10px;height:10px;border-radius:2px;background:${c}` }), l)),
  );
  return h('div', { class: 'tk-panel' }, h('div', { class: 'tk-panel-title' }, h('span', null, 'Growth over time'), legend), h('div', { html: svg }));
}

/** Standard "not advice" disclaimer. */
export function disclaimer(extra = ''): HTMLElement {
  return notice(
    `Estimates for planning only, not financial or tax advice. Actual results depend on your bank, scheme rules and the rates in force. ${extra}`.trim(),
    'info',
  );
}

/** Future value of monthly contributions made at the start of each month. */
export function sipFutureValue(monthly: number, annualRatePct: number, months: number): number {
  const i = annualRatePct / 1200;
  if (i === 0) return monthly * months;
  return monthly * ((Math.pow(1 + i, months) - 1) / i) * (1 + i);
}

/** Monthly EMI for a loan. */
export function emi(principal: number, annualRatePct: number, months: number): number {
  const i = annualRatePct / 1200;
  if (months <= 0) return NaN;
  if (i === 0) return principal / months;
  const f = Math.pow(1 + i, months);
  return (principal * i * f) / (f - 1);
}

/** Loan amount that a given EMI can service. */
export function loanFromEmi(monthlyEmi: number, annualRatePct: number, months: number): number {
  const i = annualRatePct / 1200;
  if (months <= 0) return NaN;
  if (i === 0) return monthlyEmi * months;
  return (monthlyEmi * (1 - Math.pow(1 + i, -months))) / i;
}

export const need = (cond: boolean, msg: string) => {
  if (!cond) throw new Error(msg);
};
