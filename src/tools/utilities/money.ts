/** Everyday money tools: discounts, tips, bill splitting, unit prices, VAT, salary, ROI, budgets. */
import { calcTool, type CalcResult } from '../../lib/factories';
import type { ToolMount } from '../types';
import { h, panel, button, setChildren, fmt, pct } from '../../lib/ui';
import { currencyField, cur, isNum, dataTable, donutChart, xyChart, col, CURRENCIES } from './_kit';

const bad = (msg: string): CalcResult => ({ error: msg });
const num = (v: number, d = 0) => (isNum(v) ? v : d);

// ---------------------------------------------------------------------------
const discount = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'price', label: 'Original price', type: 'number', default: 80, min: 0 },
    { key: 'type', label: 'Discount type', type: 'segmented', options: [{ value: 'pct', label: '% off' }, { value: 'amt', label: 'Amount off' }], default: 'pct' },
    { key: 'off', label: 'Discount', type: 'number', default: 25, min: 0 },
    { key: 'extra', label: 'Extra discount on top (% , optional)', type: 'number', default: 0, min: 0, max: 100 },
    { key: 'qty', label: 'Quantity', type: 'number', default: 1, min: 1, step: 1 },
    { key: 'tax', label: 'Sales tax (% , optional)', type: 'number', default: 0, min: 0 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.price > 0)) return bad('Enter the original price.');
    const off = num(v.off);
    if (off < 0) return bad('The discount cannot be negative.');
    if (v.type === 'pct' && off > 100) return bad('A percentage discount cannot be more than 100%.');
    const qty = Math.max(1, Math.round(num(v.qty, 1)));
    let p = v.type === 'pct' ? v.price * (1 - off / 100) : v.price - off;
    if (p < 0) return bad('The discount is larger than the price.');
    p = p * (1 - Math.min(100, num(v.extra)) / 100);
    const tax = (p * num(v.tax)) / 100;
    const final = (p + tax) * qty;
    const saved = (v.price - p) * qty;
    return {
      results: [
        { label: 'Final price', value: cur(final, c), big: true, hint: qty > 1 ? `${qty} × ${cur(p + tax, c)}` : num(v.tax) ? 'including tax' : undefined },
        { label: 'You save', value: cur(saved, c) },
        { label: 'Effective discount', value: pct(((v.price - p) / v.price) * 100, 2) },
        { label: 'Price after discount', value: cur(p, c), hint: 'per item, before tax' },
        ...(num(v.tax) ? [{ label: 'Tax', value: cur(tax * qty, c) }] : []),
      ],
      element: dataTable(
        ['Discount', 'Price', 'You save'],
        [5, 10, 15, 20, 25, 30, 40, 50, 60, 70].map((d) => [`${d}% off`, cur(v.price * (1 - d / 100), c), cur((v.price * d) / 100, c)]),
        { title: 'Common discounts on this price' },
      ),
      note: num(v.extra) ? 'Stacked discounts multiply: 25% off then 10% off is 32.5% off in total, not 35%.' : undefined,
    };
  },
});

// ---------------------------------------------------------------------------
const tip = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'bill', label: 'Bill amount', type: 'number', default: 86.4, min: 0 },
    { key: 'tip', label: 'Tip', type: 'range', min: 0, max: 35, step: 1, default: 18, unit: '%' },
    { key: 'people', label: 'Number of people', type: 'number', default: 2, min: 1, step: 1 },
    { key: 'base', label: 'Tip on', type: 'segmented', options: [{ value: 'total', label: 'Bill total' }, { value: 'pretax', label: 'Pre-tax amount' }], default: 'total' },
    { key: 'taxAmt', label: 'Tax included in bill', type: 'number', default: 0, min: 0, showIf: (v) => v.base === 'pretax' },
    { key: 'round', label: 'Round each share up', type: 'select', options: [{ value: '0', label: 'No rounding' }, { value: '1', label: 'To the nearest 1' }, { value: '5', label: 'To the nearest 5' }], default: '0' },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.bill > 0)) return bad('Enter the bill amount.');
    const people = Math.max(1, Math.round(num(v.people, 1)));
    const base = v.base === 'pretax' ? v.bill - num(v.taxAmt) : v.bill;
    let tipAmt = (base * v.tip) / 100;
    let total = v.bill + tipAmt;
    let share = total / people;
    const r = Number(v.round);
    if (r > 0) {
      share = Math.ceil(share / r - 1e-9) * r;
      total = share * people;
      tipAmt = total - v.bill;
    }
    return {
      results: [
        { label: people > 1 ? 'Each person pays' : 'Total to pay', value: cur(people > 1 ? share : total, c), big: true },
        { label: 'Tip', value: cur(tipAmt, c), hint: r > 0 ? `${fmt((tipAmt / base) * 100, 1)}% after rounding` : `${v.tip}%` },
        { label: 'Total with tip', value: cur(total, c) },
        ...(people > 1 ? [{ label: 'Tip per person', value: cur(tipAmt / people, c) }] : []),
      ],
      element: dataTable(
        ['Tip %', 'Tip', 'Total', 'Per person'],
        [10, 12, 15, 18, 20, 22, 25].map((t) => {
          const ta = (base * t) / 100;
          return [`${t}%`, cur(ta, c), cur(v.bill + ta, c), cur((v.bill + ta) / people, c)];
        }),
        { title: 'Tip guide', highlight: (row) => row[0] === `${v.tip}%` },
      ),
    };
  },
});

// ---------------------------------------------------------------------------
const splitBill = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'mode', label: 'Split', type: 'segmented', options: [{ value: 'equal', label: 'Equally' }, { value: 'items', label: 'By what each person had' }], default: 'equal' },
    { key: 'subtotal', label: 'Bill subtotal (before tax & tip)', type: 'number', default: 150, min: 0, showIf: (v) => v.mode === 'equal' },
    { key: 'people', label: 'Number of people', type: 'number', default: 4, min: 1, step: 1, showIf: (v) => v.mode === 'equal' },
    {
      key: 'items',
      label: 'Who had what (one person per line)',
      type: 'textarea',
      rows: 6,
      default: 'Asha: 18.50, 4\nBen: 22\nChen: 14.75, 6.50\nShared: 24',
      hint: '"Name: amounts". A line named "Shared" is split equally between everyone.',
      showIf: (v) => v.mode === 'items',
    },
    { key: 'tax', label: 'Tax (%)', type: 'number', default: 8, min: 0, step: 0.1 },
    { key: 'tip', label: 'Tip (%)', type: 'number', default: 15, min: 0, step: 1 },
    { key: 'fees', label: 'Service charge / delivery (amount)', type: 'number', default: 0, min: 0 },
  ],
  compute: (v) => {
    const c = v.currency;
    const taxR = num(v.tax) / 100;
    const tipR = num(v.tip) / 100;
    const fees = num(v.fees);
    if (v.mode === 'equal') {
      const n = Math.max(1, Math.round(num(v.people, 1)));
      if (!(v.subtotal > 0)) return bad('Enter the bill subtotal.');
      const tax = v.subtotal * taxR;
      const tipA = v.subtotal * tipR;
      const total = v.subtotal + tax + tipA + fees;
      return {
        results: [
          { label: 'Each person pays', value: cur(total / n, c), big: true },
          { label: 'Total bill', value: cur(total, c) },
          { label: 'Tax', value: cur(tax, c) },
          { label: 'Tip', value: cur(tipA, c) },
        ],
        element: dataTable(
          ['Person', 'Food', 'Tax', 'Tip', 'Fees', 'Pays'],
          Array.from({ length: Math.min(n, 100) }, (_, i) => [`Person ${i + 1}`, cur(v.subtotal / n, c), cur(tax / n, c), cur(tipA / n, c), cur(fees / n, c), cur(total / n, c)]),
          { title: 'Breakdown', csvName: 'split-bill.csv' },
        ),
      };
    }
    const people: { name: string; sub: number }[] = [];
    let shared = 0;
    for (const line of String(v.items).split('\n')) {
      const m = /^\s*([^:]+):(.*)$/.exec(line);
      if (!m) continue;
      // "1,500" is one amount; any other comma separates two items
      const amounts = (m[2].replace(/(^|[^\d,.])(\d),(\d{3})(?!,?\d)/g, '$1$2$3').match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
      const sum = amounts.reduce((a, b) => a + b, 0);
      if (/^shared$/i.test(m[1].trim())) shared += sum;
      else people.push({ name: m[1].trim(), sub: sum });
    }
    if (!people.length) return bad('Add at least one line like "Asha: 18.50, 4".');
    const each = shared / people.length;
    const rows = people.map((p) => {
      const food = p.sub + each;
      const tax = food * taxR;
      const tipA = food * tipR;
      const fee = fees / people.length;
      return { ...p, food, tax, tipA, fee, pays: food + tax + tipA + fee };
    });
    const total = rows.reduce((a, b) => a + b.pays, 0);
    return {
      results: [
        { label: 'Total bill', value: cur(total, c), big: true },
        { label: 'Food & drinks', value: cur(rows.reduce((a, b) => a + b.food, 0), c) },
        { label: 'Shared items per person', value: cur(each, c) },
      ],
      element: dataTable(
        ['Person', 'Own items', 'Shared', 'Tax', 'Tip', 'Fees', 'Pays'],
        rows.map((r) => [r.name, cur(r.sub, c), cur(each, c), cur(r.tax, c), cur(r.tipA, c), cur(r.fee, c), cur(r.pays, c)]),
        { title: 'Who pays what', csvName: 'split-bill.csv', foot: ['Total', '', '', '', '', '', cur(total, c)] },
      ),
      note: 'Tax and tip are shared in proportion to what each person had.',
    };
  },
});

// ---------------------------------------------------------------------------
const UNIT_DIMS: Record<string, { dim: string; f: number; label: string }> = {
  g: { dim: 'mass', f: 1, label: 'g' },
  kg: { dim: 'mass', f: 1000, label: 'kg' },
  oz: { dim: 'mass', f: 28.349523125, label: 'oz' },
  lb: { dim: 'mass', f: 453.59237, label: 'lb' },
  ml: { dim: 'vol', f: 1, label: 'mL' },
  l: { dim: 'vol', f: 1000, label: 'L' },
  floz: { dim: 'vol', f: 29.5735295625, label: 'fl oz' },
  gal: { dim: 'vol', f: 3785.411784, label: 'gal' },
  pc: { dim: 'count', f: 1, label: 'pieces' },
  m: { dim: 'len', f: 1, label: 'm' },
  ft: { dim: 'len', f: 0.3048, label: 'ft' },
};
const unitOpts = Object.entries(UNIT_DIMS).map(([k, u]) => ({ value: k, label: u.label }));
const itemFields = (i: number, price: number, qty: number, unit: string) => [
  { key: `p${i}`, label: `Item ${i} price`, type: 'number' as const, default: price, min: 0, width: 'sm' as const },
  { key: `q${i}`, label: `Item ${i} size`, type: 'number' as const, default: qty, min: 0, width: 'sm' as const },
  { key: `u${i}`, label: `Item ${i} unit`, type: 'select' as const, options: unitOpts, default: unit, width: 'sm' as const },
];
const unitPrice = calcTool({
  fields: [currencyField('USD'), ...itemFields(1, 3.49, 500, 'g'), ...itemFields(2, 5.99, 1, 'kg'), ...itemFields(3, 0, 0, 'g'), ...itemFields(4, 0, 0, 'g')],
  compute: (v) => {
    const c = v.currency;
    const items = [1, 2, 3, 4]
      .map((i) => ({ i, price: v[`p${i}`], qty: v[`q${i}`], u: UNIT_DIMS[v[`u${i}`]] }))
      .filter((x) => x.price > 0 && x.qty > 0);
    if (items.length < 1) return bad('Enter the price and size of at least one item.');
    const dims = new Set(items.map((x) => x.u.dim));
    const perBase = items.map((x) => ({ ...x, base: x.price / (x.qty * x.u.f) }));
    const refUnit: Record<string, [number, string]> = { mass: [1000, 'per kg'], vol: [1000, 'per litre'], count: [1, 'each'], len: [1, 'per metre'] };
    const rows = perBase
      .sort((a, b) => (a.u.dim === b.u.dim ? a.base - b.base : a.u.dim.localeCompare(b.u.dim)))
      .map((x) => {
        const [mult, lab] = refUnit[x.u.dim];
        const best = Math.min(...perBase.filter((y) => y.u.dim === x.u.dim).map((y) => y.base));
        return [
          `Item ${x.i}`,
          `${cur(x.price, c)} for ${fmt(x.qty)} ${x.u.label}`,
          `${cur(x.base * mult, c)} ${lab}`,
          `${cur(x.base * x.u.f, c)} per ${x.u.label}`,
          x.base === best ? '✓ Best value' : `+${fmt((x.base / best - 1) * 100, 1)}%`,
        ];
      });
    const sameDim = perBase.filter((x) => x.u.dim === perBase[0].u.dim);
    const best = sameDim.reduce((a, b) => (b.base < a.base ? b : a));
    const worst = sameDim.reduce((a, b) => (b.base > a.base ? b : a));
    const [mult, lab] = refUnit[best.u.dim];
    return {
      results: [
        { label: 'Best value', value: `Item ${best.i}`, big: true, hint: `${cur(best.base * mult, c)} ${lab}` },
        ...(sameDim.length > 1 ? [{ label: 'Saving vs most expensive', value: pct((1 - best.base / worst.base) * 100, 1), hint: 'per unit' }] : []),
      ],
      element: dataTable(['Item', 'Price', 'Unit price', 'Per listed unit', 'Compared with best'], rows, { title: 'Comparison' }),
      note: dims.size > 1 ? 'Some items use different kinds of units (e.g. weight vs volume), so they are only compared within the same kind.' : undefined,
    };
  },
});

// ---------------------------------------------------------------------------
const VAT_PRESETS = [
  { value: 'custom', label: 'Custom rate' },
  { value: '20', label: 'UK VAT 20%' },
  { value: '5', label: 'UK reduced VAT 5%' },
  { value: '19', label: 'Germany VAT 19%' },
  { value: '20f', label: 'France VAT 20%' },
  { value: '21', label: 'Spain / Netherlands VAT 21%' },
  { value: '22', label: 'Italy VAT 22%' },
  { value: '25', label: 'Sweden / Denmark VAT 25%' },
  { value: '18', label: 'India GST 18%' },
  { value: '5g', label: 'India GST 5%' },
  { value: '40', label: 'India GST 40%' },
  { value: '10', label: 'Australia GST 10%' },
  { value: '15', label: 'New Zealand GST 15%' },
  { value: '5c', label: 'Canada GST 5%' },
  { value: '13', label: 'Canada HST 13% (Ontario)' },
  { value: '5u', label: 'UAE VAT 5%' },
  { value: '15s', label: 'Saudi Arabia VAT 15%' },
  { value: '9', label: 'Singapore GST 9%' },
];
const vat = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'amount', label: 'Amount', type: 'number', default: 100, min: 0 },
    { key: 'mode', label: 'This amount', type: 'segmented', options: [{ value: 'add', label: 'Excludes tax (add tax)' }, { value: 'remove', label: 'Includes tax (remove tax)' }], default: 'add' },
    { key: 'preset', label: 'Tax', type: 'select', options: VAT_PRESETS, default: '20' },
    { key: 'rate', label: 'Tax rate (%)', type: 'number', default: 7.5, min: 0, step: 0.01, showIf: (v) => v.preset === 'custom' },
  ],
  compute: (v) => {
    const c = v.currency;
    const rate = v.preset === 'custom' ? v.rate : parseFloat(v.preset);
    if (!(v.amount >= 0) || !isNum(v.amount)) return bad('Enter an amount.');
    if (!isNum(rate) || rate < 0) return bad('Enter a tax rate.');
    const net = v.mode === 'add' ? v.amount : v.amount / (1 + rate / 100);
    const tax = net * (rate / 100);
    const gross = net + tax;
    return {
      results: [
        { label: v.mode === 'add' ? 'Price including tax' : 'Price excluding tax', value: cur(v.mode === 'add' ? gross : net, c), big: true },
        { label: 'Net (before tax)', value: cur(net, c) },
        { label: `Tax at ${fmt(rate, 3)}%`, value: cur(tax, c) },
        { label: 'Gross (with tax)', value: cur(gross, c) },
        ...(String(v.preset).match(/^(5g|18|40)$/) ? [{ label: 'CGST + SGST (each)', value: cur(tax / 2, c), hint: 'intra-state split in India' }] : []),
      ],
      note:
        v.mode === 'add'
          ? `Gross = Net × (1 + ${fmt(rate, 3)}/100). Tax = Net × ${fmt(rate, 3)}/100.`
          : `Net = Gross ÷ (1 + ${fmt(rate, 3)}/100). Removing ${fmt(rate, 3)}% is not the same as subtracting ${fmt(rate, 3)}% of the gross.`,
    };
  },
});

// ---------------------------------------------------------------------------
const PERIODS = [
  { value: 'hour', label: 'Hourly' },
  { value: 'day', label: 'Daily' },
  { value: 'week', label: 'Weekly' },
  { value: 'biweek', label: 'Every 2 weeks' },
  { value: 'semimonth', label: 'Twice a month' },
  { value: 'month', label: 'Monthly' },
  { value: 'quarter', label: 'Quarterly' },
  { value: 'year', label: 'Yearly' },
];
const salary = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'amount', label: 'Pay amount', type: 'number', default: 35, min: 0 },
    { key: 'period', label: 'Per', type: 'select', options: PERIODS, default: 'hour' },
    { key: 'hours', label: 'Hours per week', type: 'number', default: 40, min: 1, max: 168 },
    { key: 'days', label: 'Days per week', type: 'number', default: 5, min: 1, max: 7 },
    { key: 'weeks', label: 'Paid weeks per year', type: 'number', default: 52, min: 1, max: 52, hint: 'Use 52 for salaried jobs with paid leave.' },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.amount > 0)) return bad('Enter a pay amount.');
    const hours = num(v.hours, 40);
    const days = num(v.days, 5);
    const weeks = num(v.weeks, 52);
    if (!(hours > 0 && days > 0 && weeks > 0)) return bad('Hours, days and weeks must be greater than zero.');
    const perYear: Record<string, number> = {
      hour: hours * weeks,
      day: days * weeks,
      week: weeks,
      biweek: weeks / 2,
      semimonth: 24,
      month: 12,
      quarter: 4,
      year: 1,
    };
    const annual = v.amount * perYear[v.period];
    const rows = PERIODS.map((p) => [p.label, cur(annual / perYear[p.value], c)]);
    return {
      results: [
        { label: 'Annual salary', value: cur(annual, c), big: true },
        { label: 'Monthly', value: cur(annual / 12, c) },
        { label: 'Weekly', value: cur(annual / weeks, c) },
        { label: 'Hourly', value: cur(annual / (hours * weeks), c) },
      ],
      element: dataTable(['Period', 'Pay'], rows, { title: 'Pay at every interval', highlight: (r) => r[0] === PERIODS.find((p) => p.value === v.period)?.label }),
      note: `Based on ${fmt(hours)} hours/week, ${fmt(days)} days/week and ${fmt(weeks)} paid weeks/year. Amounts are before tax.`,
    };
  },
});

// ---------------------------------------------------------------------------
const roi = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'cost', label: 'Amount invested', type: 'number', default: 10000, min: 0 },
    { key: 'ret', label: 'Amount returned (final value)', type: 'number', default: 14500, min: 0 },
    { key: 'extra', label: 'Other costs (fees, maintenance)', type: 'number', default: 0, min: 0 },
    { key: 'years', label: 'Investment length (years, optional)', type: 'number', default: 3, min: 0, step: 0.25 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.cost > 0)) return bad('Enter the amount invested.');
    if (!isNum(v.ret)) return bad('Enter the amount returned.');
    const totalCost = v.cost + num(v.extra);
    const gain = v.ret - totalCost;
    const r = gain / totalCost;
    const annual = v.years > 0 && v.ret > 0 ? Math.pow(v.ret / totalCost, 1 / v.years) - 1 : NaN;
    return {
      results: [
        { label: 'Return on investment', value: pct(r * 100, 2), big: true },
        { label: gain >= 0 ? 'Net profit' : 'Net loss', value: cur(gain, c) },
        { label: 'Total cost', value: cur(totalCost, c) },
        ...(isNum(annual) ? [{ label: 'Annualized ROI', value: pct(annual * 100, 2), hint: `over ${fmt(v.years)} years` }] : []),
        { label: 'Return multiple', value: `${fmt(v.ret / totalCost, 3)}×` },
      ],
      note: 'ROI = (Amount returned − Total cost) ÷ Total cost. Annualized ROI = (Returned ÷ Cost)^(1/years) − 1.',
    };
  },
});

// ---------------------------------------------------------------------------
const freelance = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'income', label: 'Desired take-home income per year', type: 'number', default: 80000, min: 0 },
    { key: 'expenses', label: 'Business expenses per year', type: 'number', default: 9000, min: 0, hint: 'Software, equipment, insurance, co-working, accounting…' },
    { key: 'tax', label: 'Tax rate on profit (%)', type: 'number', default: 25, min: 0, max: 90 },
    { key: 'hours', label: 'Working hours per week', type: 'number', default: 40, min: 1 },
    { key: 'billable', label: 'Billable share of hours (%)', type: 'number', default: 70, min: 1, max: 100, hint: 'Time spent on sales, admin and learning is not billable.' },
    { key: 'off', label: 'Weeks off per year (holidays, sick days)', type: 'number', default: 6, min: 0, max: 51 },
    { key: 'buffer', label: 'Profit / safety buffer (%)', type: 'number', default: 10, min: 0 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.income > 0)) return bad('Enter your desired income.');
    const tax = num(v.tax) / 100;
    if (tax >= 1) return bad('The tax rate must be below 100%.');
    const weeks = 52 - num(v.off);
    const billH = num(v.hours, 40) * (num(v.billable, 70) / 100) * weeks;
    if (!(billH > 0)) return bad('You need some billable hours.');
    const revenue = (v.income / (1 - tax) + num(v.expenses)) * (1 + num(v.buffer) / 100);
    const rate = revenue / billH;
    return {
      results: [
        { label: 'Minimum hourly rate', value: cur(rate, c), big: true },
        { label: 'Day rate (8 h)', value: cur(rate * 8, c) },
        { label: 'Revenue needed per year', value: cur(revenue, c) },
        { label: 'Revenue per month', value: cur(revenue / 12, c) },
        { label: 'Billable hours per year', value: fmt(billH, 0) },
      ],
      element: dataTable(
        ['Item', 'Per year'],
        [
          ['Take-home income', cur(v.income, c)],
          ['Taxes', cur(v.income / (1 - tax) - v.income, c)],
          ['Business expenses', cur(num(v.expenses), c)],
          ['Buffer', cur(revenue - v.income / (1 - tax) - num(v.expenses), c)],
          ['Total revenue', cur(revenue, c)],
        ],
        { title: 'Where the money goes' },
      ),
      note: 'Rate = (Income ÷ (1 − tax) + expenses) × (1 + buffer) ÷ billable hours. Billable hours = hours/week × billable % × working weeks.',
    };
  },
});

// ---------------------------------------------------------------------------
const budget = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'income', label: 'Monthly income after tax', type: 'number', default: 5000, min: 0 },
    { key: 'needs', label: 'Needs (%)', type: 'number', default: 50, min: 0, max: 100, width: 'sm' },
    { key: 'wants', label: 'Wants (%)', type: 'number', default: 30, min: 0, max: 100, width: 'sm' },
    { key: 'save', label: 'Savings & debt (%)', type: 'number', default: 20, min: 0, max: 100, width: 'sm' },
    { key: 'aNeeds', label: 'Your actual needs spending (optional)', type: 'number', min: 0 },
    { key: 'aWants', label: 'Your actual wants spending (optional)', type: 'number', min: 0 },
    { key: 'aSave', label: 'Your actual savings (optional)', type: 'number', min: 0 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.income > 0)) return bad('Enter your monthly income.');
    const parts = [num(v.needs), num(v.wants), num(v.save)];
    const sum = parts.reduce((a, b) => a + b, 0);
    if (Math.abs(sum - 100) > 0.01) return bad(`The three percentages add up to ${fmt(sum, 2)}%. They should total 100%.`);
    const amt = parts.map((p) => (v.income * p) / 100);
    const actual = [v.aNeeds, v.aWants, v.aSave];
    const hasActual = actual.some(isNum);
    const names = ['Needs', 'Wants', 'Savings & debt'];
    const includes = [
      'Rent or mortgage, utilities, groceries, insurance, transport, minimum loan payments, childcare',
      'Dining out, entertainment, shopping, hobbies, travel, subscriptions',
      'Emergency fund, retirement, investments, extra debt payments',
    ];
    const rows = names.map((n, i) => [
      n,
      `${fmt(parts[i], 1)}%`,
      cur(amt[i], c),
      cur(amt[i] * 12, c),
      ...(hasActual ? [isNum(actual[i]) ? cur(actual[i], c) : '—', isNum(actual[i]) ? cur(amt[i] - actual[i], c) : '—'] : []),
      includes[i],
    ]);
    return {
      results: [
        { label: 'Needs', value: cur(amt[0], c), hint: `${fmt(parts[0])}% per month` },
        { label: 'Wants', value: cur(amt[1], c), hint: `${fmt(parts[1])}% per month` },
        { label: 'Savings & debt', value: cur(amt[2], c), hint: `${fmt(parts[2])}% per month` },
        { label: 'Saved per year', value: cur(amt[2] * 12, c) },
      ],
      element: col(
        donutChart(names.map((n, i) => ({ label: n, value: amt[i] })), { center: cur(v.income, c, 0), centerLabel: 'monthly income', format: (x) => cur(x, c) }),
        hasActual
          ? xyChart({
              labels: names,
              series: [
                { name: 'Budget', values: amt },
                { name: 'Actual', values: actual.map((x) => num(x)) },
              ],
              title: 'Budget vs actual',
            })
          : h('span'),
        dataTable(['Bucket', 'Share', 'Monthly', 'Yearly', ...(hasActual ? ['Actual', 'Left over'] : []), 'Includes'], rows, { title: 'Your budget', csvName: 'budget.csv' }),
      ),
      note: 'The 50/30/20 rule splits take-home pay into needs, wants and savings. Adjust the percentages to fit your situation.',
    };
  },
});

// ---------------------------------------------------------------------------
const ASSETS = [
  ['cash', 'Cash & bank accounts', 15000],
  ['invest', 'Investments (stocks, funds)', 42000],
  ['retire', 'Retirement accounts', 68000],
  ['home', 'Home / real estate value', 350000],
  ['vehicle', 'Vehicles', 18000],
  ['otherA', 'Other assets', 5000],
] as const;
const LIABS = [
  ['mortgage', 'Mortgage balance', 240000],
  ['car', 'Car loans', 9000],
  ['student', 'Student loans', 12000],
  ['cards', 'Credit card debt', 2500],
  ['personal', 'Personal loans', 0],
  ['otherL', 'Other debts', 0],
] as const;
const netWorth = calcTool({
  fields: [
    currencyField('USD'),
    ...ASSETS.map(([k, label, d]) => ({ key: k, label: `+ ${label}`, type: 'number' as const, default: d, min: 0 })),
    ...LIABS.map(([k, label, d]) => ({ key: k, label: `− ${label}`, type: 'number' as const, default: d, min: 0 })),
  ],
  compute: (v) => {
    const c = v.currency;
    const a = ASSETS.map(([k, label]) => ({ label, value: num(v[k]) }));
    const l = LIABS.map(([k, label]) => ({ label, value: num(v[k]) }));
    const ta = a.reduce((s, x) => s + x.value, 0);
    const tl = l.reduce((s, x) => s + x.value, 0);
    const nw = ta - tl;
    return {
      results: [
        { label: 'Net worth', value: cur(nw, c), big: true },
        { label: 'Total assets', value: cur(ta, c) },
        { label: 'Total liabilities', value: cur(tl, c) },
        { label: 'Debt-to-asset ratio', value: ta ? pct((tl / ta) * 100, 1) : '—', hint: ta && tl / ta < 0.5 ? 'healthy (under 50%)' : undefined },
        { label: 'Liquid assets', value: cur(num(v.cash) + num(v.invest), c), hint: 'cash + investments' },
      ],
      element: col(
        h(
          'div',
          { class: 'tk-grid-2' },
          h('div', null, h('div', { class: 'tk-label', style: 'margin-bottom:8px' }, 'Assets'), donutChart(a.filter((x) => x.value > 0), { format: (x) => cur(x, c, 0), size: 140 })),
          h('div', null, h('div', { class: 'tk-label', style: 'margin-bottom:8px' }, 'Liabilities'), donutChart(l.filter((x) => x.value > 0), { format: (x) => cur(x, c, 0), size: 140 })),
        ),
        dataTable(
          ['Item', 'Type', 'Amount'],
          [...a.map((x) => [x.label, 'Asset', cur(x.value, c)]), ...l.map((x) => [x.label, 'Liability', cur(-x.value, c)])],
          { title: 'Balance sheet', csvName: 'net-worth.csv', foot: ['Net worth', '', cur(nw, c)] },
        ),
      ),
    };
  },
});

// ---------------------------------------------------------------------------
const currency = calcTool({
  fields: [
    { key: 'amount', label: 'Amount', type: 'number', default: 100, min: 0 },
    { key: 'from', label: 'From', type: 'select', options: CURRENCIES, default: 'USD' },
    { key: 'to', label: 'To', type: 'select', options: CURRENCIES, default: 'INR' },
    { key: 'rate', label: 'Exchange rate (1 unit of "From" in "To")', type: 'number', default: 83.5, min: 0, hint: 'The number shown first is only an example. Enter today’s rate from your bank or a rate site.' },
    { key: 'fee', label: 'Bank / card fee (% , optional)', type: 'number', default: 0, min: 0, step: 0.1 },
  ],
  compute: (v) => {
    if (!(v.rate > 0)) return bad('Enter the exchange rate.');
    if (!isNum(v.amount) || v.amount < 0) return bad('Enter an amount.');
    const fee = num(v.fee) / 100;
    const out = v.amount * v.rate * (1 - fee);
    const amounts = [1, 5, 10, 25, 50, 100, 250, 500, 1000, 5000];
    return {
      results: [
        { label: `${cur(v.amount, v.from)} is`, value: cur(out, v.to), big: true },
        { label: 'Rate', value: `1 ${v.from} = ${fmt(v.rate, 6)} ${v.to}` },
        { label: 'Inverse rate', value: `1 ${v.to} = ${fmt(1 / v.rate, 6)} ${v.from}` },
        ...(fee ? [{ label: 'Fee deducted', value: cur(v.amount * v.rate * fee, v.to) }] : []),
      ],
      element: h(
        'div',
        { class: 'tk-grid-2' },
        dataTable([v.from, v.to], amounts.map((a) => [cur(a, v.from), cur(a * v.rate * (1 - fee), v.to)]), { title: `${v.from} → ${v.to}` }),
        dataTable([v.to, v.from], amounts.map((a) => [cur(a, v.to), cur((a / v.rate) * (1 - fee), v.from)]), { title: `${v.to} → ${v.from}` }),
      ),
      note: 'This converter uses the rate you enter. It does not fetch live rates, so it works offline and never sends data anywhere; banks and card networks also apply their own rates and fees.',
    };
  },
});

// ---------------------------------------------------------------------------
// Meeting cost: calculator + live running cost meter
let meetingLatest = { perSecond: 0, currency: 'USD' };
const meetingCalc = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'people', label: 'Attendees', type: 'number', default: 6, min: 1, step: 1 },
    { key: 'payType', label: 'Average pay entered as', type: 'segmented', options: [{ value: 'hour', label: 'Hourly rate' }, { value: 'year', label: 'Annual salary' }], default: 'year' },
    { key: 'pay', label: 'Average pay per person', type: 'number', default: 85000, min: 0 },
    { key: 'overhead', label: 'Overhead multiplier', type: 'number', default: 1.3, min: 1, step: 0.05, hint: 'Benefits, taxes and office costs. 1.25–1.4 is typical.' },
    { key: 'minutes', label: 'Meeting length (minutes)', type: 'number', default: 60, min: 1 },
    { key: 'perWeek', label: 'Times per week', type: 'number', default: 1, min: 0 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.people >= 1) || !(v.pay > 0) || !(v.minutes > 0)) return bad('Enter attendees, pay and length.');
    const hourly = v.payType === 'hour' ? v.pay : v.pay / 2080;
    const perHour = hourly * v.people * num(v.overhead, 1);
    const cost = (perHour * v.minutes) / 60;
    meetingLatest = { perSecond: perHour / 3600, currency: c };
    const perYear = cost * num(v.perWeek) * 48;
    return {
      results: [
        { label: 'Cost of this meeting', value: cur(cost, c), big: true },
        { label: 'Cost per minute', value: cur(perHour / 60, c) },
        { label: 'Cost per hour', value: cur(perHour, c) },
        { label: 'Per year', value: cur(perYear, c), hint: `${fmt(num(v.perWeek))}× a week, 48 weeks` },
        { label: 'Person-hours per year', value: fmt((v.minutes / 60) * v.people * num(v.perWeek) * 48, 0) },
      ],
      note: v.payType === 'year' ? 'Annual salaries are converted with 2,080 working hours per year.' : undefined,
    };
  },
});
const meeting: ToolMount = (root, ctx) => {
  meetingCalc(root, ctx);
  let start = 0;
  let elapsed = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  const big = h('div', { class: 'tk-big-result', style: 'color:var(--accent)' }, cur(0, meetingLatest.currency));
  const clock = h('div', { class: 'tk-hint', style: 'font-size:1rem;font-variant-numeric:tabular-nums' }, '00:00:00');
  const tick = () => {
    const secs = elapsed + (start ? (Date.now() - start) / 1000 : 0);
    big.textContent = cur(secs * meetingLatest.perSecond, meetingLatest.currency);
    const s = Math.floor(secs);
    clock.textContent = [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((x) => String(x).padStart(2, '0')).join(':');
  };
  const startBtn = button('Start meeting', {
    variant: 'primary',
    icon: 'play',
    onClick: () => {
      if (start) {
        elapsed += (Date.now() - start) / 1000;
        start = 0;
        clearInterval(timer);
        setChildren(startBtn, 'Resume');
      } else {
        start = Date.now();
        timer = setInterval(tick, 250);
        setChildren(startBtn, 'Pause');
      }
      tick();
    },
  });
  const reset = button('Reset', {
    variant: 'ghost',
    icon: 'rotate-ccw',
    onClick: () => {
      clearInterval(timer);
      start = 0;
      elapsed = 0;
      setChildren(startBtn, 'Start meeting');
      tick();
    },
  });
  ctx.signal.addEventListener('abort', () => clearInterval(timer));
  root.append(h('div', { style: 'margin-top:14px' }, panel('Live meeting cost meter', h('div', { class: 'tk-row', style: 'justify-content:space-between;gap:16px' }, h('div', null, big, clock), h('div', { class: 'tk-row' }, startBtn, reset)))));
};

export default {
  'discount-calculator': discount,
  'tip-calculator': tip,
  'split-bill': splitBill,
  'unit-price': unitPrice,
  'vat-calculator': vat,
  'salary-calculator': salary,
  'roi-calculator': roi,
  'freelance-rate-calculator': freelance,
  'budget-planner': budget,
  'net-worth-calculator': netWorth,
  'currency-converter': currency,
  'meeting-cost-calculator': meeting,
};
