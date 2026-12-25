// Statistics calculators: descriptive statistics, standard deviation (with steps), percentiles.
import type { ToolMount } from '../types';
import { tools } from '../../lib/factories';
import { h, stack, panel, textarea, checkbox, segmented, statGrid, setChildren, notice, fmt, debounce, table, input, grid2, button, copyText, toast, type Stat } from '../../lib/ui';
import { makeChart, PALETTE } from './_chart';
import { injectCss } from './_kit';
import type { Chart as ChartT } from 'chart.js';

injectCss('dt-stats', `.st-chart{position:relative;height:260px}.st-steps{font-family:var(--mono);font-size:.84rem;line-height:1.7;white-space:pre-wrap;background:var(--surface-2);border:1px solid var(--border);border-radius:var(--radius);padding:12px 14px;margin:0;overflow:auto}`);

export function parseNumbers(text: string, thousands = false): { nums: number[]; bad: string[] } {
  const src = thousands ? text.replace(/(\d),(?=(?:\d{2},)*\d{3}(?!\d))/g, '$1') : text;
  const tokens = src.split(/[\s;,|]+/).filter(Boolean);
  const nums: number[] = [];
  const bad: string[] = [];
  for (const t of tokens) {
    const c = t.replace(/^[(\["'₹$€£]+|[)\]"']+$/g, '').replace(/%$/, '');
    if (!c) continue;
    const n = Number(c);
    if (Number.isFinite(n) && /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(c)) nums.push(n);
    else bad.push(t);
  }
  return { nums, bad };
}

/** Percentile with several definitions. p in [0,100]. */
export function percentile(sorted: number[], p: number, method: 'inc' | 'exc' | 'nearest' = 'inc'): number {
  const n = sorted.length;
  if (!n) return NaN;
  const q = p / 100;
  if (method === 'nearest') {
    const rank = Math.max(1, Math.ceil(q * n));
    return sorted[Math.min(n, rank) - 1];
  }
  let pos: number;
  if (method === 'exc') {
    pos = q * (n + 1) - 1;
    if (pos < 0) return NaN;
    if (pos > n - 1) return NaN;
  } else pos = q * (n - 1);
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

export function describe(nums: number[]) {
  const n = nums.length;
  const s = [...nums].sort((a, b) => a - b);
  const sum = nums.reduce((a, b) => a + b, 0);
  const mean = sum / n;
  const ss = nums.reduce((a, x) => a + (x - mean) ** 2, 0);
  const varP = ss / n;
  const varS = n > 1 ? ss / (n - 1) : NaN;
  const sdP = Math.sqrt(varP);
  const sdS = Math.sqrt(varS);
  const counts = new Map<number, number>();
  for (const x of nums) counts.set(x, (counts.get(x) ?? 0) + 1);
  const maxC = Math.max(...counts.values());
  const modes = maxC > 1 ? [...counts].filter(([, c]) => c === maxC).map(([v]) => v) : [];
  const m3 = nums.reduce((a, x) => a + (x - mean) ** 3, 0) / n;
  const m4 = nums.reduce((a, x) => a + (x - mean) ** 4, 0) / n;
  const skew = n > 2 && sdP > 0 ? (Math.sqrt(n * (n - 1)) / (n - 2)) * (m3 / sdP ** 3) : NaN;
  const kurt = n > 3 && sdP > 0 ? ((n - 1) / ((n - 2) * (n - 3))) * ((n + 1) * (m4 / varP ** 2) - 3 * (n - 1)) : NaN;
  const q1 = percentile(s, 25);
  const q3 = percentile(s, 75);
  const iqr = q3 - q1;
  const outliers = s.filter((x) => x < q1 - 1.5 * iqr || x > q3 + 1.5 * iqr);
  const allPos = s[0] > 0;
  const geo = allPos ? Math.exp(nums.reduce((a, x) => a + Math.log(x), 0) / n) : NaN;
  const harm = allPos ? n / nums.reduce((a, x) => a + 1 / x, 0) : NaN;
  return { n, s, sum, mean, median: percentile(s, 50), modes, maxC, min: s[0], max: s[n - 1], range: s[n - 1] - s[0], varP, varS, sdP, sdS, se: sdS / Math.sqrt(n), cv: mean ? (sdS / Math.abs(mean)) * 100 : NaN, q1, q3, iqr, skew, kurt, outliers, geo, harm };
}

const f = (x: number, d = 6) => (Number.isFinite(x) ? fmt(x, d) : '—');
const SAMPLE = '12, 15, 11, 18, 21, 15, 14, 19, 22, 15, 13, 17, 30, 16, 18, 14, 12, 20, 15, 17';

function numberInput(onChange: () => void, value = SAMPLE) {
  const ta = textarea({ rows: 6, mono: true, value, placeholder: 'Enter numbers separated by commas, spaces or new lines' });
  const thousands = checkbox('Commas are thousands separators (1,234 or 1,50,000)', { onChange });
  ta.addEventListener('input', debounce(onChange, 150));
  const fi = h('input', { type: 'file', accept: '.txt,.csv,text/plain', style: 'display:none' }) as HTMLInputElement;
  fi.addEventListener('change', async () => {
    const file = fi.files?.[0];
    if (file) {
      ta.value = await file.text();
      onChange();
    }
    fi.value = '';
  });
  return {
    el: panel(
      {
        title: 'Data',
        actions: [
          button('Sample', { size: 'sm', variant: 'ghost', onClick: () => ((ta.value = SAMPLE), onChange()) }),
          fi,
          button('Open', { size: 'sm', variant: 'ghost', icon: 'folder-open', onClick: () => fi.click() }),
          button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Clear', onClick: () => ((ta.value = ''), onChange()) }),
        ],
      },
      ta,
      h('div', { style: 'margin-top:8px' }, thousands),
    ),
    read: () => parseNumbers(ta.value, thousands.input.checked),
  };
}
function badNotice(bad: string[]) {
  return bad.length ? notice(`Ignored ${bad.length} non-numeric value(s): ${bad.slice(0, 8).join(', ')}${bad.length > 8 ? '…' : ''}`, 'warn') : null;
}

// --- Statistics calculator -------------------------------------------------------------
const statsCalc: ToolMount = (root) => {
  const results = h('div', { class: 'tk-col' });
  const chartBox = h('div', { class: 'st-chart' });
  let chart: ChartT | null = null;
  const inp = numberInput(() => run());
  async function run() {
    const { nums, bad } = inp.read();
    if (!nums.length) {
      chart?.destroy();
      chart = null;
      return setChildren(results, notice('Enter at least one number.', 'info'));
    }
    const d = describe(nums);
    const main: Stat[] = [
      { label: 'Mean (average)', value: f(d.mean), big: true },
      { label: 'Count', value: fmt(d.n) },
      { label: 'Sum', value: f(d.sum) },
      { label: 'Median', value: f(d.median) },
      { label: 'Mode', value: d.modes.length ? d.modes.slice(0, 5).map((x) => f(x)).join(', ') + (d.modes.length > 5 ? '…' : '') : 'none', hint: d.modes.length ? `appears ${d.maxC}×` : 'all values unique' },
      { label: 'Minimum', value: f(d.min) },
      { label: 'Maximum', value: f(d.max) },
      { label: 'Range', value: f(d.range) },
      { label: 'Std. dev. (sample)', value: f(d.sdS) },
      { label: 'Std. dev. (population)', value: f(d.sdP) },
      { label: 'Variance (sample)', value: f(d.varS) },
      { label: 'Variance (population)', value: f(d.varP) },
    ];
    const more: [string, string][] = [
      ['First quartile (Q1)', f(d.q1)],
      ['Third quartile (Q3)', f(d.q3)],
      ['Interquartile range (IQR)', f(d.iqr)],
      ['Standard error of the mean', f(d.se)],
      ['Coefficient of variation', Number.isFinite(d.cv) ? `${fmt(d.cv, 3)}%` : '—'],
      ['Skewness', f(d.skew, 4)],
      ['Excess kurtosis', f(d.kurt, 4)],
      ['Geometric mean', f(d.geo)],
      ['Harmonic mean', f(d.harm)],
      ['Outliers (1.5 × IQR rule)', d.outliers.length ? d.outliers.map((x) => f(x)).join(', ') : 'none'],
      ['Sorted values', d.s.length > 200 ? d.s.slice(0, 200).map((x) => f(x)).join(', ') + ' …' : d.s.map((x) => f(x)).join(', ')],
    ];
    const summary = more.map(([k, v]) => `${k}: ${v}`).join('\n');
    setChildren(
      results,
      badNotice(bad),
      statGrid(main),
      panel({ title: 'More statistics', actions: [button('Copy all', { size: 'sm', icon: 'copy', onClick: () => copyText(main.map((s) => `${s.label}: ${s.value}`).join('\n') + '\n' + summary).then(() => toast('Copied')) })] }, table(['Measure', 'Value'], more)),
      panel('Distribution', chartBox),
    );
    const bins = Math.max(3, Math.min(30, Math.ceil(Math.sqrt(d.n))));
    const w = d.range / bins || 1;
    const counts = Array(d.range ? bins : 1).fill(0);
    for (const x of nums) counts[Math.min(counts.length - 1, Math.floor((x - d.min) / w))]++;
    chart?.destroy();
    const c = h('canvas');
    setChildren(chartBox, c);
    chart = await makeChart(c, {
      type: 'bar',
      data: { labels: counts.map((_, i) => `${fmt(d.min + i * w, 2)}–${fmt(d.min + (i + 1) * w, 2)}`), datasets: [{ label: 'Frequency', data: counts, backgroundColor: PALETTE[0] + 'cc', barPercentage: 1, categoryPercentage: 1 }] },
      options: { maintainAspectRatio: false, animation: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } },
    });
  }
  root.append(stack(inp.el, results));
  run();
};

// --- Standard deviation ------------------------------------------------------------------
const sdCalc: ToolMount = (root) => {
  const kind = segmented(
    [
      { value: 'sample', label: 'Sample (n − 1)' },
      { value: 'population', label: 'Population (N)' },
    ],
    { value: 'sample', onChange: () => run() },
  );
  const out = h('div', { class: 'tk-col' });
  const inp = numberInput(() => run(), '4, 8, 6, 5, 3, 7, 9, 5');
  function run() {
    const { nums, bad } = inp.read();
    if (nums.length < (kind.value === 'sample' ? 2 : 1)) return setChildren(out, notice(kind.value === 'sample' ? 'Enter at least two numbers for a sample standard deviation.' : 'Enter at least one number.', 'info'));
    const d = describe(nums);
    const sample = kind.value === 'sample';
    const sd = sample ? d.sdS : d.sdP;
    const variance = sample ? d.varS : d.varP;
    const ss = d.varP * d.n;
    const rows = nums.slice(0, 500).map((x, i) => [i + 1, f(x), f(x - d.mean), f((x - d.mean) ** 2)]);
    const steps = [
      `1. Count the values:                n = ${d.n}`,
      `2. Find the mean:                   x\u0304 = ${f(d.sum)} / ${d.n} = ${f(d.mean)}`,
      `3. Subtract the mean and square:    (xᵢ − x\u0304)²  (see the table)`,
      `4. Add the squares:                 Σ(xᵢ − x\u0304)² = ${f(ss)}`,
      `5. Divide by ${sample ? 'n − 1' : 'N'}:${' '.repeat(sample ? 20 : 24)}variance = ${f(ss)} / ${sample ? d.n - 1 : d.n} = ${f(variance)}`,
      `6. Take the square root:            ${sample ? 's' : 'σ'} = √${f(variance)} = ${f(sd)}`,
    ].join('\n');
    setChildren(
      out,
      badNotice(bad),
      statGrid([
        { label: sample ? 'Sample standard deviation (s)' : 'Population standard deviation (σ)', value: f(sd), big: true },
        { label: 'Mean', value: f(d.mean) },
        { label: 'Variance', value: f(variance) },
        { label: 'Count', value: d.n },
        { label: 'Sum of squares', value: f(ss) },
        { label: sample ? 'Population σ' : 'Sample s', value: f(sample ? d.sdP : d.sdS) },
        { label: 'Standard error', value: f(d.se) },
      ]),
      panel('Step by step', h('pre', { class: 'st-steps' }, steps)),
      panel('Working table', table(['#', 'x', 'x − mean', '(x − mean)²'], [...rows, ['Σ', f(d.sum), '0', f(ss)]])),
      h('div', { class: 'tk-hint' }, 'Use the sample formula (n − 1) when your numbers are a sample of a larger group; use the population formula when they are the whole group.'),
    );
  }
  root.append(stack(inp.el, panel('Type', kind), out));
  run();
};

// --- Percentiles -----------------------------------------------------------------------------
const pctCalc: ToolMount = (root) => {
  const method = segmented(
    [
      { value: 'inc', label: 'Linear (Excel PERCENTILE.INC)' },
      { value: 'exc', label: 'Exclusive (PERCENTILE.EXC)' },
      { value: 'nearest', label: 'Nearest rank' },
    ],
    { value: 'inc', onChange: () => run() },
  );
  const p = input({ type: 'number', value: '90', attrs: { min: 0, max: 100, step: 'any' }, onInput: () => run() });
  const x = input({ type: 'number', value: '18', attrs: { step: 'any' }, onInput: () => run() });
  const out = h('div', { class: 'tk-col' });
  const inp = numberInput(() => run());
  function run() {
    const { nums, bad } = inp.read();
    if (!nums.length) return setChildren(out, notice('Enter some numbers.', 'info'));
    const s = [...nums].sort((a, b) => a - b);
    const m = method.value as 'inc' | 'exc' | 'nearest';
    const P = (q: number) => percentile(s, q, m);
    const pv = Number(p.value);
    const xv = Number(x.value);
    const below = s.filter((v) => v < xv).length;
    const equal = s.filter((v) => v === xv).length;
    const rank = ((below + 0.5 * equal) / s.length) * 100;
    const list = [1, 5, 10, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90, 95, 99];
    setChildren(
      out,
      badNotice(bad),
      grid2(
        panel('Custom percentile', h('div', { class: 'tk-col' }, h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Percentile (0–100)'), p), h('div', { class: 'tk-big-result' }, Number.isFinite(pv) && pv >= 0 && pv <= 100 ? f(P(pv)) : '—'), h('div', { class: 'tk-hint' }, `P${Number.isFinite(pv) ? fmt(pv, 2) : '?'} of ${s.length} values`))),
        panel('Percentile rank of a value', h('div', { class: 'tk-col' }, h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Value'), x), h('div', { class: 'tk-big-result' }, Number.isFinite(xv) && x.value !== '' ? `${fmt(rank, 2)}%` : '—'), h('div', { class: 'tk-hint' }, `${below} value(s) below, ${equal} equal`))),
      ),
      statGrid([
        { label: 'Q1 (25th)', value: f(P(25)) },
        { label: 'Median (50th)', value: f(P(50)) },
        { label: 'Q3 (75th)', value: f(P(75)) },
        { label: 'IQR', value: f(P(75) - P(25)) },
        { label: 'Min', value: f(s[0]) },
        { label: 'Max', value: f(s[s.length - 1]) },
      ]),
      panel('Percentile table', table(['Percentile', 'Value'], list.map((q) => [`P${q}`, f(P(q))]))),
      m === 'exc' ? h('div', { class: 'tk-hint' }, 'The exclusive method cannot compute percentiles too close to 0 or 100 for small data sets (shown as —).') : null,
    );
  }
  root.append(stack(inp.el, panel('Method', method), out));
  run();
};

export default tools({ 'statistics-calculator': statsCalc, 'standard-deviation': sdCalc, 'percentile-calculator': pctCalc });
