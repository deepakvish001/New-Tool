/** Business calculators: margins, markup, break-even, revenue, commission, payback, cash flow, CLV, pricing, discounts. */
import { calcTool, type CalcResult } from '../../lib/factories';
import { fmt, pct } from '../../lib/ui';
import { currencyField, cur, isNum, dataTable, xyChart, col, donutChart, parseNumbers, addMonths, monthLabel, PALETTE } from '../utilities/_kit';

const bad = (msg: string): CalcResult => ({ error: msg });
const n0 = (v: number) => (isNum(v) ? v : 0);

// ---------------------------------------------------------------------------
const profitMargin = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'mode', label: 'I know', type: 'select', options: [{ value: 'cp', label: 'Cost and selling price' }, { value: 'cm', label: 'Cost and target margin' }, { value: 'pm', label: 'Price and margin' }], default: 'cp' },
    { key: 'cost', label: 'Cost', type: 'number', default: 60, min: 0, showIf: (v) => v.mode !== 'pm' },
    { key: 'price', label: 'Selling price (revenue)', type: 'number', default: 100, min: 0, showIf: (v) => v.mode !== 'cm' },
    { key: 'margin', label: 'Gross margin (%)', type: 'number', default: 40, max: 99.99, showIf: (v) => v.mode !== 'cp' },
    { key: 'qty', label: 'Units sold (optional)', type: 'number', default: 1, min: 0 },
  ],
  compute: (v) => {
    const c = v.currency;
    let cost = v.cost;
    let price = v.price;
    if (v.mode === 'cm') {
      if (!isNum(cost) || !isNum(v.margin) || v.margin >= 100) return bad('Enter the cost and a margin below 100%.');
      price = cost / (1 - v.margin / 100);
    } else if (v.mode === 'pm') {
      if (!isNum(price) || !isNum(v.margin)) return bad('Enter the price and margin.');
      cost = price * (1 - v.margin / 100);
    }
    if (!(price > 0) || !isNum(cost)) return bad('Enter a cost and a selling price above zero.');
    const profit = price - cost;
    const margin = profit / price;
    const markup = cost ? profit / cost : NaN;
    const q = isNum(v.qty) && v.qty > 0 ? v.qty : 1;
    return {
      results: [
        { label: 'Gross margin', value: pct(margin * 100, 2), big: true },
        { label: 'Gross profit', value: cur(profit * q, c), hint: q !== 1 ? `${cur(profit, c)} per unit` : undefined },
        { label: 'Markup', value: isNum(markup) ? pct(markup * 100, 2) : '—' },
        { label: 'Selling price', value: cur(price, c) },
        { label: 'Cost', value: cur(cost, c) },
        ...(q !== 1 ? [{ label: 'Revenue', value: cur(price * q, c) }] : []),
      ],
      element: dataTable(
        ['Target margin', 'Price needed', 'Markup'],
        [10, 20, 25, 30, 40, 50, 60, 70].map((m) => [`${m}%`, cur(cost / (1 - m / 100), c), pct((m / (100 - m)) * 100, 1)]),
        { title: `Price for different margins (cost ${cur(cost, c)})` },
      ),
      note: 'Margin = profit ÷ price. Markup = profit ÷ cost. A 50% markup is only a 33.3% margin.',
    };
  },
});

// ---------------------------------------------------------------------------
const markup = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'mode', label: 'Calculate', type: 'segmented', options: [{ value: 'price', label: 'Selling price' }, { value: 'markup', label: 'Markup %' }], default: 'price' },
    { key: 'cost', label: 'Cost', type: 'number', default: 40, min: 0 },
    { key: 'markup', label: 'Markup (%)', type: 'number', default: 50, showIf: (v) => v.mode === 'price' },
    { key: 'price', label: 'Selling price', type: 'number', default: 65, showIf: (v) => v.mode === 'markup' },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.cost > 0)) return bad('Enter the cost.');
    let price = v.price;
    if (v.mode === 'price') {
      if (!isNum(v.markup)) return bad('Enter the markup.');
      price = v.cost * (1 + v.markup / 100);
    }
    if (!isNum(price) || price <= 0) return bad('Enter the selling price.');
    const profit = price - v.cost;
    return {
      results: [
        v.mode === 'price' ? { label: 'Selling price', value: cur(price, c), big: true } : { label: 'Markup', value: pct((profit / v.cost) * 100, 2), big: true },
        { label: 'Profit per unit', value: cur(profit, c) },
        { label: 'Markup', value: pct((profit / v.cost) * 100, 2) },
        { label: 'Gross margin', value: pct((profit / price) * 100, 2) },
      ],
      element: dataTable(
        ['Markup', 'Price', 'Profit', 'Margin'],
        [10, 20, 25, 30, 40, 50, 75, 100, 150, 200].map((m) => [`${m}%`, cur(v.cost * (1 + m / 100), c), cur((v.cost * m) / 100, c), pct((m / (100 + m)) * 100, 1)]),
        { title: 'Markup table' },
      ),
      note: 'Price = cost × (1 + markup). Margin = markup ÷ (1 + markup).',
    };
  },
});

// ---------------------------------------------------------------------------
const breakEven = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'fixed', label: 'Fixed costs (per period)', type: 'number', default: 12000, min: 0, hint: 'Rent, salaries, insurance, software…' },
    { key: 'price', label: 'Price per unit', type: 'number', default: 45, min: 0 },
    { key: 'variable', label: 'Variable cost per unit', type: 'number', default: 18, min: 0, hint: 'Materials, packaging, shipping, payment fees…' },
    { key: 'target', label: 'Target profit (optional)', type: 'number', default: 5000, min: 0 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!isNum(v.fixed) || v.fixed < 0) return bad('Enter your fixed costs.');
    if (!(v.price > 0) || !isNum(v.variable)) return bad('Enter the price and variable cost per unit.');
    const cm = v.price - v.variable;
    if (cm <= 0) return bad('The price must be higher than the variable cost per unit, or you never break even.');
    const units = v.fixed / cm;
    const target = n0(v.target);
    const tUnits = (v.fixed + target) / cm;
    const maxU = Math.max(10, Math.ceil(Math.max(units, tUnits) * 1.6));
    const steps = 10;
    const labels: string[] = [];
    const rev: number[] = [];
    const cost: number[] = [];
    const rows: (string | number)[][] = [];
    for (let i = 0; i <= steps; i++) {
      const q = Math.round((maxU * i) / steps);
      labels.push(fmt(q));
      rev.push(q * v.price);
      cost.push(v.fixed + q * v.variable);
      rows.push([fmt(q), cur(q * v.price, c), cur(v.fixed + q * v.variable, c), cur(q * cm - v.fixed, c)]);
    }
    return {
      results: [
        { label: 'Break-even point', value: `${fmt(Math.ceil(units))} units`, big: true, hint: `${fmt(units, 2)} exactly` },
        { label: 'Break-even revenue', value: cur(units * v.price, c) },
        { label: 'Contribution margin', value: cur(cm, c), hint: `${pct((cm / v.price) * 100, 1)} of price` },
        ...(target ? [{ label: `Units for ${cur(target, c)} profit`, value: fmt(Math.ceil(tUnits)), hint: cur(tUnits * v.price, c) + ' revenue' }] : []),
      ],
      element: col(
        xyChart({ labels, series: [{ name: 'Revenue', values: rev }, { name: 'Total costs', values: cost, color: PALETTE[3] }], type: 'line', title: 'Revenue vs total costs by units sold' }),
        dataTable(['Units', 'Revenue', 'Total costs', 'Profit / loss'], rows, { title: 'Profit at different volumes', csvName: 'break-even.csv' }),
      ),
      note: 'Break-even units = fixed costs ÷ (price − variable cost per unit).',
    };
  },
});

// ---------------------------------------------------------------------------
const revenue = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'mode', label: 'Model', type: 'segmented', options: [{ value: 'growth', label: 'Revenue growth' }, { value: 'customers', label: 'Customers × price' }], default: 'growth' },
    { key: 'start', label: 'Starting monthly revenue', type: 'number', default: 20000, min: 0, showIf: (v) => v.mode === 'growth' },
    { key: 'growth', label: 'Monthly growth (%)', type: 'number', default: 6, step: 0.1, showIf: (v) => v.mode === 'growth' },
    { key: 'cust', label: 'Starting customers', type: 'number', default: 400, min: 0, showIf: (v) => v.mode === 'customers' },
    { key: 'newc', label: 'New customers per month', type: 'number', default: 60, min: 0, showIf: (v) => v.mode === 'customers' },
    { key: 'churn', label: 'Monthly churn (%)', type: 'number', default: 3, min: 0, max: 100, step: 0.1, showIf: (v) => v.mode === 'customers' },
    { key: 'arpu', label: 'Revenue per customer per month', type: 'number', default: 49, min: 0, showIf: (v) => v.mode === 'customers' },
    { key: 'months', label: 'Months to project', type: 'number', default: 12, min: 1, max: 120, step: 1 },
  ],
  compute: (v) => {
    const c = v.currency;
    const m = Math.round(v.months);
    if (!(m >= 1 && m <= 120)) return bad('Project between 1 and 120 months.');
    const start = new Date();
    const rows: (string | number)[][] = [];
    const labels: string[] = [];
    const vals: number[] = [];
    let total = 0;
    let prev = 0;
    let customers = n0(v.cust);
    for (let i = 0; i < m; i++) {
      let r: number;
      let extra = '';
      if (v.mode === 'growth') {
        if (!(v.start > 0)) return bad('Enter your starting monthly revenue.');
        r = v.start * Math.pow(1 + n0(v.growth) / 100, i);
      } else {
        if (i > 0) customers = customers * (1 - n0(v.churn) / 100) + n0(v.newc);
        r = customers * n0(v.arpu);
        extra = fmt(customers, 0);
      }
      total += r;
      const d = addMonths(start, i);
      labels.push(d.toLocaleDateString('en-US', { month: 'short' }));
      vals.push(r);
      rows.push([`${i + 1}. ${monthLabel(d)}`, ...(v.mode === 'customers' ? [extra] : []), cur(r, c), i ? pct(((r - prev) / prev) * 100, 1) : '—', cur(total, c)]);
      prev = r;
    }
    const last = vals[vals.length - 1];
    return {
      results: [
        { label: `Revenue over ${m} months`, value: cur(total, c), big: true },
        { label: 'Final monthly revenue', value: cur(last, c) },
        { label: 'Annual run rate', value: cur(last * 12, c) },
        { label: 'Growth from start', value: vals[0] ? pct((last / vals[0] - 1) * 100, 1) : '—' },
        ...(v.mode === 'customers' && n0(v.churn) > 0 ? [{ label: 'Steady-state customers', value: fmt(n0(v.newc) / (n0(v.churn) / 100), 0), hint: 'where churn equals new sign-ups' }] : []),
      ],
      element: col(
        xyChart({ labels, series: [{ name: 'Monthly revenue', values: vals }], title: 'Monthly revenue' }),
        dataTable(['Month', ...(v.mode === 'customers' ? ['Customers'] : []), 'Revenue', 'Growth', 'Cumulative'], rows, { title: 'Monthly projection', csvName: 'revenue-projection.csv' }),
      ),
    };
  },
});

// ---------------------------------------------------------------------------
const commission = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'sales', label: 'Sales amount', type: 'number', default: 85000, min: 0 },
    { key: 'type', label: 'Commission structure', type: 'segmented', options: [{ value: 'flat', label: 'Flat rate' }, { value: 'tier', label: 'Tiered' }], default: 'flat' },
    { key: 'rate', label: 'Commission rate (%)', type: 'number', default: 6, min: 0, showIf: (v) => v.type === 'flat' },
    {
      key: 'tiers',
      label: 'Tiers: "up to amount: rate %", last line "above: rate %"',
      type: 'textarea',
      rows: 4,
      default: 'up to 25000: 4\nup to 75000: 6\nabove: 9',
      showIf: (v) => v.type === 'tier',
    },
    { key: 'tierMode', label: 'Tier rates apply to', type: 'segmented', options: [{ value: 'marginal', label: 'Each slice' }, { value: 'whole', label: 'The whole amount' }], default: 'marginal', showIf: (v) => v.type === 'tier' },
    { key: 'base', label: 'Base salary for the period (optional)', type: 'number', default: 0, min: 0 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!isNum(v.sales) || v.sales < 0) return bad('Enter the sales amount.');
    let com = 0;
    let rows: (string | number)[][] = [];
    if (v.type === 'flat') {
      if (!isNum(v.rate)) return bad('Enter the commission rate.');
      com = (v.sales * v.rate) / 100;
      rows = [[`All sales at ${fmt(v.rate, 3)}%`, cur(v.sales, c), cur(com, c)]];
    } else {
      const tiers: { upto: number; rate: number }[] = [];
      for (const line of String(v.tiers).split('\n')) {
        const nums = parseNumbers(line.replace(/,/g, ''));
        if (/above|over|rest|beyond/i.test(line) && nums.length) tiers.push({ upto: Infinity, rate: nums[nums.length - 1] });
        else if (nums.length >= 2) tiers.push({ upto: nums[0], rate: nums[nums.length - 1] });
      }
      if (!tiers.length) return bad('Enter tiers like "up to 25000: 4".');
      tiers.sort((a, b) => a.upto - b.upto);
      if (tiers[tiers.length - 1].upto !== Infinity) tiers.push({ upto: Infinity, rate: tiers[tiers.length - 1].rate });
      if (v.tierMode === 'whole') {
        const t = tiers.find((x) => v.sales <= x.upto)!;
        com = (v.sales * t.rate) / 100;
        rows = [[`Whole amount at ${fmt(t.rate)}%`, cur(v.sales, c), cur(com, c)]];
      } else {
        let lo = 0;
        for (const t of tiers) {
          if (v.sales <= lo) break;
          const slice = Math.min(v.sales, t.upto) - lo;
          const amt = (slice * t.rate) / 100;
          com += amt;
          rows.push([`${cur(lo, c, 0)} – ${t.upto === Infinity ? 'and above' : cur(t.upto, c, 0)} at ${fmt(t.rate)}%`, cur(slice, c), cur(amt, c)]);
          lo = t.upto;
        }
      }
    }
    const base = n0(v.base);
    return {
      results: [
        { label: 'Commission', value: cur(com, c), big: true },
        { label: 'Effective rate', value: v.sales ? pct((com / v.sales) * 100, 2) : '—' },
        ...(base ? [{ label: 'Total pay', value: cur(base + com, c), hint: `${cur(base, c)} base + commission` }] : []),
      ],
      element: dataTable(['Tier', 'Sales in tier', 'Commission'], rows, { title: 'Breakdown' }),
    };
  },
});

// ---------------------------------------------------------------------------
function irr(flows: number[]): number {
  const npv = (r: number) => flows.reduce((a, f, t) => a + f / Math.pow(1 + r, t), 0);
  let lo = -0.99;
  let hi = 10;
  if (npv(lo) * npv(hi) > 0) return NaN;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (npv(lo) * npv(mid) <= 0) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}
const payback = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'inv', label: 'Initial investment', type: 'number', default: 50000, min: 0 },
    { key: 'mode', label: 'Cash inflows', type: 'segmented', options: [{ value: 'even', label: 'Same each year' }, { value: 'list', label: 'Year by year' }], default: 'even' },
    { key: 'annual', label: 'Annual cash inflow', type: 'number', default: 14000, showIf: (v) => v.mode === 'even' },
    { key: 'growth', label: 'Inflow growth per year (%)', type: 'number', default: 3, showIf: (v) => v.mode === 'even' },
    { key: 'years', label: 'Years', type: 'number', default: 8, min: 1, max: 50, showIf: (v) => v.mode === 'even' },
    { key: 'list', label: 'Cash inflow for each year (one per line)', type: 'textarea', rows: 6, default: '8000\n12000\n15000\n18000\n18000\n18000', showIf: (v) => v.mode === 'list' },
    { key: 'rate', label: 'Discount rate (%)', type: 'number', default: 8, min: 0 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.inv > 0)) return bad('Enter the initial investment.');
    let flows: number[];
    if (v.mode === 'even') {
      const y = Math.round(v.years);
      if (!isNum(v.annual) || !(y >= 1)) return bad('Enter the annual inflow and number of years.');
      flows = Array.from({ length: Math.min(50, y) }, (_, i) => v.annual * Math.pow(1 + n0(v.growth) / 100, i));
    } else flows = parseNumbers(v.list).slice(0, 50);
    if (!flows.length) return bad('Enter at least one year of cash inflow.');
    const r = n0(v.rate) / 100;
    let cum = -v.inv;
    let dcum = -v.inv;
    let pb: number | null = null;
    let dpb: number | null = null;
    const rows: (string | number)[][] = [['0', cur(-v.inv, c), cur(-v.inv, c), cur(-v.inv, c), cur(-v.inv, c)]];
    flows.forEach((f, i) => {
      const df = f / Math.pow(1 + r, i + 1);
      if (pb === null && cum + f >= 0) pb = i + (f ? -cum / f : 0);
      if (dpb === null && dcum + df >= 0) dpb = i + (df ? -dcum / df : 0);
      cum += f;
      dcum += df;
      rows.push([String(i + 1), cur(f, c), cur(cum, c), cur(df, c), cur(dcum, c)]);
    });
    const npv = dcum;
    const rate = irr([-v.inv, ...flows]);
    const yrs = (x: number | null) => (x === null ? 'Not within the period' : `${fmt(x, 2)} years`);
    return {
      results: [
        { label: 'Payback period', value: yrs(pb), big: true },
        { label: 'Discounted payback', value: yrs(dpb), hint: `at ${fmt(n0(v.rate))}%` },
        { label: 'Net present value (NPV)', value: cur(npv, c) },
        { label: 'Internal rate of return (IRR)', value: isNum(rate) ? pct(rate * 100, 2) : '—' },
        { label: 'Total return (ROI)', value: pct(((flows.reduce((a, b) => a + b, 0) - v.inv) / v.inv) * 100, 1) },
      ],
      element: dataTable(['Year', 'Cash flow', 'Cumulative', 'Discounted', 'Cumulative discounted'], rows, { title: 'Cash flows', csvName: 'payback.csv' }),
      note: 'Payback assumes cash arrives evenly through each year. Discounted payback and NPV discount each year’s inflow at the rate you set.',
    };
  },
});

// ---------------------------------------------------------------------------
const cashFlow = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'open', label: 'Opening cash balance', type: 'number', default: 25000 },
    { key: 'rev', label: 'Monthly sales (first month)', type: 'number', default: 30000, min: 0 },
    { key: 'growth', label: 'Sales growth per month (%)', type: 'number', default: 4, step: 0.1 },
    { key: 'delay', label: 'Customers pay', type: 'select', options: [{ value: '0', label: 'Immediately' }, { value: '1', label: 'After 30 days' }, { value: '2', label: 'After 60 days' }], default: '1' },
    { key: 'cogs', label: 'Variable costs (% of sales)', type: 'number', default: 35, min: 0, max: 100 },
    { key: 'fixed', label: 'Fixed costs per month', type: 'number', default: 14000, min: 0 },
    { key: 'fgrowth', label: 'Fixed cost growth per month (%)', type: 'number', default: 1, step: 0.1 },
    { key: 'oneoff', label: 'One-off items: month, amount (negative = expense), label', type: 'textarea', rows: 3, default: '3, -12000, New equipment\n7, 20000, Loan received' },
    { key: 'start', label: 'Start month', type: 'month', default: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}` },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!isNum(v.open)) return bad('Enter the opening cash balance.');
    const m = /^(\d{4})-(\d{2})$/.exec(v.start || '');
    const start = m ? new Date(+m[1], +m[2] - 1, 1) : new Date();
    const delay = Number(v.delay);
    const one = new Map<number, { amt: number; label: string }[]>();
    for (const line of String(v.oneoff).split('\n')) {
      const parts = line.split(',').map((s) => s.trim());
      const mo = Number(parts[0]);
      const amt = Number(parts[1]);
      if (Number.isInteger(mo) && mo >= 1 && mo <= 12 && isNum(amt)) {
        const list = one.get(mo) ?? [];
        list.push({ amt, label: parts.slice(2).join(', ') || 'One-off' });
        one.set(mo, list);
      }
    }
    const sales: number[] = [];
    let bal = v.open;
    const rows: (string | number)[][] = [];
    const labels: string[] = [];
    const bals: number[] = [];
    let lowest = Infinity;
    let lowestMonth = '';
    let negative = 0;
    for (let i = 0; i < 12; i++) {
      sales.push(n0(v.rev) * Math.pow(1 + n0(v.growth) / 100, i));
      const cashIn = i - delay >= 0 ? sales[i - delay] : 0;
      const variable = (sales[i] * n0(v.cogs)) / 100;
      const fixed = n0(v.fixed) * Math.pow(1 + n0(v.fgrowth) / 100, i);
      const extras = one.get(i + 1) ?? [];
      const extra = extras.reduce((a, b) => a + b.amt, 0);
      const net = cashIn - variable - fixed + extra;
      const opening = bal;
      bal += net;
      const lab = monthLabel(addMonths(start, i));
      labels.push(addMonths(start, i).toLocaleDateString('en-US', { month: 'short' }));
      bals.push(bal);
      if (bal < lowest) {
        lowest = bal;
        lowestMonth = lab;
      }
      if (bal < 0) negative++;
      rows.push([lab, cur(opening, c), cur(cashIn, c), cur(variable + fixed, c), extra ? `${cur(extra, c)} (${extras.map((e) => e.label).join(', ')})` : '—', cur(net, c), cur(bal, c)]);
    }
    return {
      results: [
        { label: 'Closing cash after 12 months', value: cur(bal, c), big: true },
        { label: 'Lowest balance', value: cur(lowest, c), hint: lowestMonth },
        { label: 'Months below zero', value: String(negative), hint: negative ? 'you would need extra funding' : 'cash stays positive' },
        { label: 'Total sales', value: cur(sales.reduce((a, b) => a + b, 0), c) },
      ],
      element: col(
        xyChart({ labels, series: [{ name: 'Closing balance', values: bals }], title: 'Cash balance by month' }),
        dataTable(['Month', 'Opening', 'Cash in', 'Costs', 'One-off', 'Net', 'Closing'], rows, { title: '12-month cash-flow forecast', csvName: 'cash-flow-forecast.csv', highlight: (r) => String(r[6]).startsWith('-') }),
      ),
      note: 'Cash in follows sales after the payment delay you choose. Costs are paid in the month they occur. This is a simple planning model, not accounting advice.',
    };
  },
});

// ---------------------------------------------------------------------------
const clv = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'aov', label: 'Average order value', type: 'number', default: 65, min: 0 },
    { key: 'freq', label: 'Purchases per customer per year', type: 'number', default: 4, min: 0, step: 0.1 },
    { key: 'margin', label: 'Gross margin (%)', type: 'number', default: 55, min: 0, max: 100 },
    { key: 'life', label: 'Life by', type: 'segmented', options: [{ value: 'years', label: 'Lifespan (years)' }, { value: 'churn', label: 'Annual churn (%)' }], default: 'churn' },
    { key: 'years', label: 'Average customer lifespan (years)', type: 'number', default: 3, min: 0, step: 0.1, showIf: (v) => v.life === 'years' },
    { key: 'churn', label: 'Customers lost per year (%)', type: 'number', default: 30, min: 0.1, max: 100, showIf: (v) => v.life === 'churn' },
    { key: 'cac', label: 'Customer acquisition cost (CAC)', type: 'number', default: 80, min: 0 },
    { key: 'disc', label: 'Discount rate (% per year, optional)', type: 'number', default: 0, min: 0 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.aov > 0) || !(v.freq > 0)) return bad('Enter the order value and purchase frequency.');
    const yearlyRev = v.aov * v.freq;
    const yearlyProfit = (yearlyRev * n0(v.margin)) / 100;
    const life = v.life === 'years' ? n0(v.years) : 100 / Math.max(0.1, n0(v.churn));
    const r = n0(v.disc) / 100;
    let value: number;
    if (v.life === 'churn') {
      const ret = 1 - n0(v.churn) / 100;
      // geometric retention with optional discounting: Σ m × ret^t / (1+r)^t, t = 0..∞
      value = yearlyProfit / (1 - ret / (1 + r));
    } else {
      value = 0;
      const whole = Math.floor(life);
      for (let t = 0; t < whole; t++) value += yearlyProfit / Math.pow(1 + r, t);
      value += ((life - whole) * yearlyProfit) / Math.pow(1 + r, whole);
    }
    const revenue = yearlyRev * life;
    const cac = n0(v.cac);
    const ratio = cac ? value / cac : NaN;
    const paybackMonths = yearlyProfit ? cac / (yearlyProfit / 12) : NaN;
    return {
      results: [
        { label: 'Customer lifetime value (profit)', value: cur(value, c), big: true },
        { label: 'Lifetime revenue', value: cur(revenue, c), hint: `over ${fmt(life, 1)} years` },
        { label: 'CLV : CAC', value: isNum(ratio) ? `${fmt(ratio, 2)} : 1` : '—', hint: isNum(ratio) ? (ratio >= 3 ? 'healthy (3:1 or better)' : ratio >= 1 ? 'profitable but thin' : 'losing money on each customer') : undefined },
        { label: 'CAC payback', value: isNum(paybackMonths) ? `${fmt(paybackMonths, 1)} months` : '—' },
        { label: 'Profit per customer per year', value: cur(yearlyProfit, c) },
      ],
      element: donutChart(
        [
          { label: 'Acquisition cost', value: Math.min(cac, value) },
          { label: 'Net profit after CAC', value: Math.max(0, value - cac) },
        ],
        { format: (x) => cur(x, c), center: isNum(ratio) ? `${fmt(ratio, 1)}x` : '—', centerLabel: 'CLV / CAC' },
      ),
      note: 'CLV = order value × purchases per year × gross margin × lifespan. With churn, lifespan = 1 ÷ churn (customers retained geometrically).',
    };
  },
});

// ---------------------------------------------------------------------------
const pricing = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'materials', label: 'Materials / product cost per unit', type: 'number', default: 12, min: 0 },
    { key: 'labor', label: 'Labour per unit', type: 'number', default: 6, min: 0 },
    { key: 'overhead', label: 'Overhead per unit', type: 'number', default: 3, min: 0 },
    { key: 'method', label: 'Pricing method', type: 'segmented', options: [{ value: 'margin', label: 'Target margin' }, { value: 'markup', label: 'Markup' }], default: 'margin' },
    { key: 'target', label: 'Target margin / markup (%)', type: 'number', default: 45, min: 0 },
    { key: 'feePct', label: 'Payment / marketplace fee (%)', type: 'number', default: 2.9, min: 0 },
    { key: 'feeFixed', label: 'Fixed fee per sale', type: 'number', default: 0.3, min: 0 },
    { key: 'tax', label: 'Sales tax / VAT to add (%)', type: 'number', default: 0, min: 0 },
    { key: 'competitor', label: 'Competitor price (optional)', type: 'number', min: 0 },
  ],
  compute: (v) => {
    const c = v.currency;
    const cost = n0(v.materials) + n0(v.labor) + n0(v.overhead);
    if (!(cost > 0)) return bad('Enter your costs per unit.');
    const fp = n0(v.feePct) / 100;
    const ff = n0(v.feeFixed);
    const t = n0(v.target) / 100;
    let price: number;
    if (v.method === 'margin') {
      if (t + fp >= 1) return bad('Margin plus fees must stay below 100%.');
      price = (cost + ff) / (1 - t - fp);
    } else {
      if (fp >= 1) return bad('Fees must be below 100%.');
      price = (cost * (1 + t) + ff) / (1 - fp);
    }
    const fees = price * fp + ff;
    const profit = price - cost - fees;
    const withTax = price * (1 + n0(v.tax) / 100);
    const rounded = Math.ceil(price) - 0.01;
    return {
      results: [
        { label: 'Recommended price', value: cur(price, c), big: true, hint: n0(v.tax) ? `${cur(withTax, c)} including tax` : undefined },
        { label: 'Profit per unit', value: cur(profit, c), hint: `after ${cur(fees, c)} fees` },
        { label: 'Net margin', value: pct((profit / price) * 100, 2) },
        { label: 'Markup on cost', value: pct(((price - cost) / cost) * 100, 1) },
        { label: 'Charm price', value: cur(rounded > cost ? rounded : price, c), hint: 'rounded to .99' },
        ...(isNum(v.competitor) && v.competitor > 0 ? [{ label: 'vs competitor', value: pct(((price - v.competitor) / v.competitor) * 100, 1), hint: price > v.competitor ? 'you are more expensive' : 'you are cheaper' }] : []),
      ],
      element: donutChart(
        [
          { label: 'Materials', value: n0(v.materials) },
          { label: 'Labour', value: n0(v.labor) },
          { label: 'Overhead', value: n0(v.overhead) },
          { label: 'Fees', value: fees },
          { label: 'Profit', value: Math.max(0, profit) },
        ],
        { center: cur(price, c), centerLabel: 'price', format: (x) => cur(x, c) },
      ),
      note: v.method === 'margin' ? 'Price = (cost + fixed fee) ÷ (1 − target margin − fee %), so the margin is kept after fees.' : 'Price = (cost × (1 + markup) + fixed fee) ÷ (1 − fee %).',
    };
  },
});

// ---------------------------------------------------------------------------
const discountImpact = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'price', label: 'Current price', type: 'number', default: 50, min: 0 },
    { key: 'cost', label: 'Cost per unit', type: 'number', default: 30, min: 0 },
    { key: 'units', label: 'Units sold now (per period)', type: 'number', default: 1000, min: 0 },
    { key: 'disc', label: 'Planned discount (%)', type: 'number', default: 10, min: 0, max: 100 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.price > 0) || !isNum(v.cost)) return bad('Enter the price and cost.');
    const m0 = v.price - v.cost;
    if (m0 <= 0) return bad('Your price is not above cost, so there is no margin to protect.');
    const units = n0(v.units);
    const newPrice = v.price * (1 - n0(v.disc) / 100);
    const m1 = newPrice - v.cost;
    const profit = m0 * units;
    const rows = [5, 10, 15, 20, 25, 30, 40, 50].map((d) => {
      const mm = v.price * (1 - d / 100) - v.cost;
      return [`${d}%`, cur(v.price * (1 - d / 100), c), mm > 0 ? `+${fmt((m0 / mm - 1) * 100, 1)}%` : 'impossible (below cost)', mm > 0 && units ? fmt(Math.ceil(profit / mm)) : '—'];
    });
    if (m1 <= 0)
      return { results: [{ label: 'Warning', value: 'This discount sells below cost', big: true, hint: `discounted price ${cur(newPrice, c)} ≤ cost ${cur(v.cost, c)}` }], element: dataTable(['Discount', 'Price', 'Extra sales needed', 'Units needed'], rows, { title: 'Sales increase needed to keep the same gross profit' }) };
    const need = m0 / m1 - 1;
    return {
      results: [
        { label: 'Sales increase needed', value: `+${pct(need * 100, 1)}`, big: true, hint: 'to keep the same gross profit' },
        { label: 'Units needed', value: units ? fmt(Math.ceil(profit / m1)) : '—', hint: units ? `instead of ${fmt(units)}` : undefined },
        { label: 'Margin per unit', value: `${cur(m0, c)} → ${cur(m1, c)}` },
        { label: 'Gross margin %', value: `${pct((m0 / v.price) * 100, 1)} → ${pct((m1 / newPrice) * 100, 1)}` },
      ],
      element: dataTable(['Discount', 'Price', 'Extra sales needed', 'Units needed'], rows, { title: 'Sales increase needed to keep the same gross profit' }),
      note: 'Required increase = old margin per unit ÷ new margin per unit − 1. A 10% discount on a 40% margin product needs 33% more sales just to stand still.',
    };
  },
});

export default {
  'profit-margin': profitMargin,
  'markup-calculator': markup,
  'break-even-calculator': breakEven,
  'revenue-calculator': revenue,
  'commission-calculator': commission,
  'payback-period-calculator': payback,
  'cash-flow-forecast': cashFlow,
  'customer-lifetime-value': clv,
  'pricing-calculator': pricing,
  'discount-margin-impact': discountImpact,
};
