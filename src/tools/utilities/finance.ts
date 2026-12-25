/** Finance calculators: interest, loans, EMI, mortgage, SIP, savings, retirement. */
import { calcTool, type CalcResult } from '../../lib/factories';
import type { OptionSpec } from '../../lib/options';
import { fmt, pct } from '../../lib/ui';
import {
  currencyField,
  cur,
  isNum,
  dataTable,
  donutChart,
  xyChart,
  switcher,
  col,
  pmt,
  amortize,
  yearly,
  addMonths,
  monthLabel,
  monthsToText,
  compactNum,
  PALETTE,
} from './_kit';

const bad = (msg: string): CalcResult => ({ error: msg });
const pos = (...v: number[]) => v.every((x) => isNum(x) && x > 0);
const nonneg = (...v: number[]) => v.every((x) => isNum(x) && x >= 0);

function startDate(month: string): Date {
  const m = /^(\d{4})-(\d{2})$/.exec(month || '');
  const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, 1) : new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1);
}
const thisMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

// ---------------------------------------------------------------------------
// EMI calculator
// ---------------------------------------------------------------------------
function loanSchedule(c: string, P: number, annualRate: number, months: number, start: Date, extra = 0, opts: { title?: string; csv?: string } = {}) {
  const r = annualRate / 12 / 100;
  const rows = amortize(P, r, months, extra);
  const years = yearly(rows);
  const startY = start.getFullYear();
  const yearTable = dataTable(
    ['Year', 'Principal paid', 'Interest paid', 'Total paid', 'Balance', 'Paid off'],
    years.map((y) => [
      `Year ${y.year} (${startY + y.year - 1}${start.getMonth() ? '–' + String(startY + y.year).slice(2) : ''})`,
      cur(y.principal, c),
      cur(y.interest, c),
      cur(y.payment, c),
      cur(y.balance, c),
      pct(((P - y.balance) / P) * 100, 1),
    ]),
    { title: opts.title ?? 'Year-by-year breakdown', csvName: (opts.csv ?? 'loan') + '-yearly.csv' },
  );
  const monthTable = dataTable(
    ['#', 'Month', 'Payment', 'Principal', 'Interest', ...(extra > 0 ? ['Extra'] : []), 'Balance'],
    rows.map((x) => [
      x.period,
      monthLabel(addMonths(start, x.period - 1)),
      cur(x.payment, c),
      cur(x.principal, c),
      cur(x.interest, c),
      ...(extra > 0 ? [cur(x.extra, c)] : []),
      cur(x.balance, c),
    ]),
    { title: 'Month-by-month schedule', csvName: (opts.csv ?? 'loan') + '-schedule.csv' },
  );
  const chart = xyChart({
    labels: years.map((y) => startY + y.year - 1),
    series: [
      { name: 'Principal', values: years.map((y) => y.principal) },
      { name: 'Interest', values: years.map((y) => y.interest) },
    ],
    stacked: true,
    title: 'Payments per year',
    format: (n) => compactNum(n),
  });
  const balance = xyChart({
    labels: years.map((y) => startY + y.year - 1),
    series: [{ name: 'Outstanding balance', values: years.map((y) => y.balance), color: PALETTE[1] }],
    type: 'area',
    title: 'Outstanding balance',
  });
  return { rows, years, element: col(chart, balance, switcher([{ label: 'Yearly', el: yearTable }, { label: 'Monthly', el: monthTable }])) };
}

const emi = calcTool({
  fields: [
    currencyField('INR'),
    { key: 'amount', label: 'Loan amount', type: 'number', default: 1000000, min: 0, step: 1000 },
    { key: 'rate', label: 'Interest rate (% per year)', type: 'number', default: 8.5, min: 0, step: 0.05 },
    { key: 'tenure', label: 'Loan tenure', type: 'number', default: 20, min: 1, step: 1 },
    { key: 'unit', label: 'Tenure in', type: 'segmented', options: [{ value: 'y', label: 'Years' }, { value: 'm', label: 'Months' }], default: 'y' },
    { key: 'fee', label: 'Processing fee (% of loan, optional)', type: 'number', default: 0, min: 0, step: 0.1 },
    { key: 'start', label: 'First EMI month', type: 'month', default: thisMonth() },
  ],
  compute: (v) => {
    const c = v.currency;
    const P = v.amount;
    const n = Math.round(v.unit === 'y' ? v.tenure * 12 : v.tenure);
    if (!pos(P)) return bad('Enter a loan amount greater than zero.');
    if (!nonneg(v.rate) || v.rate > 100) return bad('Enter an interest rate between 0 and 100%.');
    if (!(n >= 1 && n <= 600)) return bad('Tenure must be between 1 month and 50 years.');
    const r = v.rate / 12 / 100;
    const e = pmt(P, r, n);
    const total = e * n;
    const interest = total - P;
    const fee = isNum(v.fee) ? (P * v.fee) / 100 : 0;
    const start = startDate(v.start);
    const { element } = loanSchedule(c, P, v.rate, n, start, 0, { csv: 'emi' });
    const end = addMonths(start, n - 1);
    return {
      results: [
        { label: 'Monthly EMI', value: cur(e, c), big: true, hint: `for ${monthsToText(n)} (${n} EMIs)` },
        { label: 'Principal amount', value: cur(P, c) },
        { label: 'Total interest', value: cur(interest, c), hint: `${fmt((interest / P) * 100, 1)}% of the loan` },
        { label: 'Total payment', value: cur(total + fee, c), hint: fee ? `incl. ${cur(fee, c)} fee` : 'principal + interest' },
        { label: 'Last EMI', value: monthLabel(end) },
      ],
      element: col(
        donutChart(
          [
            { label: 'Principal', value: P },
            { label: 'Interest', value: interest },
            ...(fee ? [{ label: 'Processing fee', value: fee }] : []),
          ],
          { center: cur(e, c, 0), centerLabel: 'per month', format: (x) => cur(x, c, 0) },
        ),
        element,
      ),
      note: `EMI = P × r × (1 + r)^n / ((1 + r)^n − 1), where P is the loan amount, r the monthly rate (${fmt(v.rate, 4)}% ÷ 12 = ${fmt(r * 100, 5)}%) and n the number of months (${n}).`,
    };
  },
});

// ---------------------------------------------------------------------------
// Loan calculator (any payment frequency, extra payments)
// ---------------------------------------------------------------------------
const FREQ = [
  { value: '12', label: 'Monthly' },
  { value: '26', label: 'Every 2 weeks' },
  { value: '52', label: 'Weekly' },
  { value: '24', label: 'Twice a month' },
  { value: '4', label: 'Quarterly' },
  { value: '1', label: 'Yearly' },
];
const loan = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'amount', label: 'Loan amount', type: 'number', default: 25000, min: 0 },
    { key: 'rate', label: 'Interest rate (APR %)', type: 'number', default: 7.5, min: 0, step: 0.05 },
    { key: 'years', label: 'Loan term (years)', type: 'number', default: 5, min: 0.1, step: 0.5 },
    { key: 'freq', label: 'Payment frequency', type: 'select', options: FREQ, default: '12' },
    { key: 'extra', label: 'Extra payment each period (optional)', type: 'number', default: 0, min: 0 },
  ],
  compute: (v) => {
    const c = v.currency;
    const P = v.amount;
    const k = Number(v.freq);
    const n = Math.round(v.years * k);
    if (!pos(P)) return bad('Enter a loan amount greater than zero.');
    if (!nonneg(v.rate) || v.rate > 100) return bad('Enter an APR between 0 and 100%.');
    if (!(n >= 1 && n <= 5200)) return bad('Enter a term that gives at least one payment.');
    const r = v.rate / 100 / k;
    const pay = pmt(P, r, n);
    const extra = isNum(v.extra) ? v.extra : 0;
    const base = amortize(P, r, n, 0);
    const rows = extra > 0 ? amortize(P, r, n, extra) : base;
    const interest = rows.reduce((a, b) => a + b.interest, 0);
    const baseInterest = base.reduce((a, b) => a + b.interest, 0);
    const per = FREQ.find((f) => f.value === v.freq)!.label.toLowerCase();
    const yrs = yearly(rows, k);
    return {
      results: [
        { label: `Payment (${per})`, value: cur(pay + (extra > 0 ? extra : 0), c), big: true, hint: extra > 0 ? `${cur(pay, c)} scheduled + ${cur(extra, c)} extra` : `${n} payments` },
        { label: 'Total interest', value: cur(interest, c) },
        { label: 'Total of payments', value: cur(P + interest, c) },
        { label: 'Number of payments', value: fmt(rows.length) },
        ...(extra > 0
          ? [
              { label: 'Interest saved', value: cur(baseInterest - interest, c) },
              { label: 'Paid off early by', value: `${fmt(n - rows.length)} payments` },
            ]
          : []),
      ],
      element: col(
        donutChart([{ label: 'Principal', value: P }, { label: 'Interest', value: interest }], { format: (x) => cur(x, c, 0), center: pct((interest / P) * 100, 1), centerLabel: 'interest/principal' }),
        xyChart({
          labels: yrs.map((y) => `Y${y.year}`),
          series: [{ name: 'Balance', values: yrs.map((y) => y.balance), color: PALETTE[1] }],
          type: 'area',
          title: 'Remaining balance by year',
        }),
        switcher([
          {
            label: 'Yearly',
            el: dataTable(
              ['Year', 'Paid', 'Principal', 'Interest', 'Balance'],
              yrs.map((y) => [y.year, cur(y.payment, c), cur(y.principal, c), cur(y.interest, c), cur(y.balance, c)]),
              { title: 'Yearly summary', csvName: 'loan-yearly.csv' },
            ),
          },
          {
            label: 'Every payment',
            el: dataTable(
              ['#', 'Payment', 'Principal', 'Interest', ...(extra > 0 ? ['Extra'] : []), 'Balance'],
              rows.map((x) => [x.period, cur(x.payment, c), cur(x.principal, c), cur(x.interest, c), ...(extra > 0 ? [cur(x.extra, c)] : []), cur(x.balance, c)]),
              { title: 'Amortization schedule', csvName: 'loan-schedule.csv' },
            ),
          },
        ]),
      ),
      note: `Payment = P × r / (1 − (1 + r)^−n) with r = ${fmt(v.rate, 4)}% ÷ ${k} per period and n = ${n} payments.`,
    };
  },
});

// ---------------------------------------------------------------------------
// Mortgage calculator
// ---------------------------------------------------------------------------
const mortgage = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'price', label: 'Home price', type: 'number', default: 400000, min: 0 },
    { key: 'down', label: 'Down payment', type: 'number', default: 20, min: 0 },
    { key: 'downUnit', label: 'Down payment in', type: 'segmented', options: [{ value: 'pct', label: '%' }, { value: 'amt', label: 'Amount' }], default: 'pct' },
    { key: 'rate', label: 'Interest rate (% per year)', type: 'number', default: 6.75, min: 0, step: 0.05 },
    { key: 'years', label: 'Loan term', type: 'select', options: ['10', '15', '20', '25', '30', '40'].map((y) => ({ value: y, label: `${y} years` })), default: '30' },
    { key: 'tax', label: 'Property tax (per year)', type: 'number', default: 4800, min: 0 },
    { key: 'ins', label: 'Home insurance (per year)', type: 'number', default: 1500, min: 0 },
    { key: 'pmi', label: 'PMI (% of loan per year, if down < 20%)', type: 'number', default: 0.5, min: 0, step: 0.05 },
    { key: 'hoa', label: 'HOA / maintenance (per month)', type: 'number', default: 0, min: 0 },
    { key: 'extra', label: 'Extra principal per month', type: 'number', default: 0, min: 0 },
    { key: 'start', label: 'First payment', type: 'month', default: thisMonth() },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!pos(v.price)) return bad('Enter the home price.');
    const down = v.downUnit === 'pct' ? (v.price * (isNum(v.down) ? v.down : 0)) / 100 : isNum(v.down) ? v.down : 0;
    if (down < 0 || down >= v.price) return bad('The down payment must be less than the home price.');
    if (!nonneg(v.rate) || v.rate > 100) return bad('Enter an interest rate between 0 and 100%.');
    const L = v.price - down;
    const n = Number(v.years) * 12;
    const r = v.rate / 1200;
    const pi = pmt(L, r, n);
    const tax = (isNum(v.tax) ? v.tax : 0) / 12;
    const ins = (isNum(v.ins) ? v.ins : 0) / 12;
    const hoa = isNum(v.hoa) ? v.hoa : 0;
    const ltv = L / v.price;
    const pmiMonthly = ltv > 0.8 && isNum(v.pmi) ? (L * v.pmi) / 100 / 12 : 0;
    const extra = isNum(v.extra) ? v.extra : 0;
    const rows = amortize(L, r, n, extra);
    // PMI stops when balance falls to 80% of the original price
    let pmiMonths = 0;
    if (pmiMonthly) for (const row of rows) {
      pmiMonths++;
      if (row.balance <= 0.8 * v.price) break;
    }
    const interest = rows.reduce((a, b) => a + b.interest, 0);
    const monthly = pi + tax + ins + pmiMonthly + hoa;
    const start = startDate(v.start);
    const payoff = addMonths(start, rows.length - 1);
    const yrs = yearly(rows);
    const totalCost = down + L + interest + (tax + ins + hoa) * rows.length + pmiMonthly * pmiMonths;
    return {
      results: [
        { label: 'Monthly payment', value: cur(monthly, c), big: true, hint: 'principal & interest + tax + insurance + PMI + HOA' },
        { label: 'Principal & interest', value: cur(pi, c) },
        { label: 'Loan amount', value: cur(L, c), hint: `${fmt(ltv * 100, 1)}% loan-to-value` },
        { label: 'Down payment', value: cur(down, c), hint: pct((down / v.price) * 100, 1) },
        { label: 'Total interest', value: cur(interest, c) },
        { label: 'Payoff date', value: monthLabel(payoff), hint: monthsToText(rows.length) },
        ...(pmiMonthly ? [{ label: 'PMI', value: `${cur(pmiMonthly, c)}/mo`, hint: `for about ${monthsToText(pmiMonths)}` }] : []),
        { label: 'Total cost of home', value: cur(totalCost, c), hint: 'down payment + all payments' },
      ],
      element: col(
        donutChart(
          [
            { label: 'Principal & interest', value: pi },
            { label: 'Property tax', value: tax },
            { label: 'Insurance', value: ins },
            { label: 'PMI', value: pmiMonthly },
            { label: 'HOA', value: hoa },
          ].filter((s) => s.value > 0),
          { center: cur(monthly, c, 0), centerLabel: 'per month', format: (x) => cur(x, c) },
        ),
        xyChart({
          labels: yrs.map((y) => start.getFullYear() + y.year - 1),
          series: [
            { name: 'Principal', values: yrs.map((y) => y.principal) },
            { name: 'Interest', values: yrs.map((y) => y.interest) },
          ],
          stacked: true,
          title: 'Principal vs interest per year',
        }),
        switcher([
          {
            label: 'Yearly',
            el: dataTable(
              ['Year', 'Principal', 'Interest', 'Balance', 'Equity'],
              yrs.map((y) => [start.getFullYear() + y.year - 1, cur(y.principal, c), cur(y.interest, c), cur(y.balance, c), pct(((v.price - y.balance) / v.price) * 100, 1)]),
              { title: 'Amortization by year', csvName: 'mortgage-yearly.csv' },
            ),
          },
          {
            label: 'Monthly',
            el: dataTable(
              ['#', 'Month', 'Principal', 'Interest', ...(extra ? ['Extra'] : []), 'Balance'],
              rows.map((x) => [x.period, monthLabel(addMonths(start, x.period - 1)), cur(x.principal, c), cur(x.interest, c), ...(extra ? [cur(x.extra, c)] : []), cur(x.balance, c)]),
              { title: 'Amortization by month', csvName: 'mortgage-schedule.csv' },
            ),
          },
        ]),
      ),
      note: 'PMI is applied only while the loan is above 80% of the home price. Taxes, insurance and HOA are spread evenly per month.',
    };
  },
});

// ---------------------------------------------------------------------------
// Compound interest
// ---------------------------------------------------------------------------
const COMPOUND = [
  { value: '1', label: 'Yearly' },
  { value: '2', label: 'Half-yearly' },
  { value: '4', label: 'Quarterly' },
  { value: '12', label: 'Monthly' },
  { value: '52', label: 'Weekly' },
  { value: '365', label: 'Daily' },
  { value: 'cont', label: 'Continuously' },
];
const compound = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'principal', label: 'Initial amount', type: 'number', default: 10000, min: 0 },
    { key: 'rate', label: 'Annual interest rate (%)', type: 'number', default: 7, step: 0.1 },
    { key: 'years', label: 'Years', type: 'number', default: 10, min: 0, step: 1 },
    { key: 'freq', label: 'Compounding', type: 'select', options: COMPOUND, default: '12' },
    { key: 'contrib', label: 'Monthly contribution', type: 'number', default: 200, min: 0 },
    { key: 'timing', label: 'Contributions at', type: 'segmented', options: [{ value: 'end', label: 'End of month' }, { value: 'start', label: 'Start of month' }], default: 'end' },
  ],
  compute: (v) => {
    const c = v.currency;
    const P = isNum(v.principal) ? v.principal : 0;
    const add = isNum(v.contrib) ? v.contrib : 0;
    if (P < 0 || add < 0) return bad('Amounts cannot be negative.');
    if (!(P > 0 || add > 0)) return bad('Enter an initial amount or a monthly contribution.');
    if (!isNum(v.rate) || v.rate <= -100) return bad('Enter a valid interest rate.');
    if (!(v.years > 0 && v.years <= 200)) return bad('Enter a number of years between 0 and 200.');
    const R = v.rate / 100;
    const m = v.freq === 'cont' ? Math.exp(R / 12) - 1 : Math.pow(1 + R / Number(v.freq), Number(v.freq) / 12) - 1;
    const apy = v.freq === 'cont' ? Math.exp(R) - 1 : Math.pow(1 + R / Number(v.freq), Number(v.freq)) - 1;
    const months = Math.round(v.years * 12);
    let bal = P;
    let deposits = P;
    let interestTotal = 0;
    const rows: (string | number)[][] = [];
    const labels: number[] = [];
    const sDep: number[] = [];
    const sInt: number[] = [];
    let yStart = bal;
    let yDep = 0;
    let yInt = 0;
    for (let i = 1; i <= months; i++) {
      if (v.timing === 'start') {
        bal += add;
        deposits += add;
        yDep += add;
      }
      const it = bal * m;
      bal += it;
      interestTotal += it;
      yInt += it;
      if (v.timing !== 'start') {
        bal += add;
        deposits += add;
        yDep += add;
      }
      if (i % 12 === 0 || i === months) {
        const y = Math.ceil(i / 12);
        rows.push([y, cur(yStart, c), cur(yDep, c), cur(yInt, c), cur(bal, c)]);
        labels.push(y);
        sDep.push(deposits);
        sInt.push(bal - deposits);
        yStart = bal;
        yDep = 0;
        yInt = 0;
      }
    }
    return {
      results: [
        { label: `Future value after ${fmt(v.years)} years`, value: cur(bal, c), big: true },
        { label: 'Total deposits', value: cur(deposits, c) },
        { label: 'Interest earned', value: cur(interestTotal, c) },
        { label: 'Effective annual rate (APY)', value: pct(apy * 100, 3) },
        { label: 'Growth multiple', value: deposits ? `${fmt(bal / deposits, 2)}×` : '—' },
      ],
      element: col(
        xyChart({ labels, series: [{ name: 'Deposits', values: sDep }, { name: 'Interest', values: sInt }], stacked: true, title: 'Balance growth' }),
        dataTable(['Year', 'Start balance', 'Deposits', 'Interest', 'End balance'], rows, { title: 'Year-by-year growth', csvName: 'compound-interest.csv' }),
      ),
      note:
        v.freq === 'cont'
          ? 'Continuous compounding: A = P·e^(rt). Monthly contributions grow at the equivalent monthly rate.'
          : `A = P(1 + r/n)^(nt) with n = ${v.freq} compounding periods per year; monthly contributions grow at the equivalent monthly rate of ${fmt(m * 100, 5)}%.`,
    };
  },
});

// ---------------------------------------------------------------------------
// Simple interest
// ---------------------------------------------------------------------------
const simple = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'principal', label: 'Principal', type: 'number', default: 10000, min: 0 },
    { key: 'rate', label: 'Interest rate (% per year)', type: 'number', default: 6, step: 0.1 },
    { key: 'time', label: 'Time', type: 'number', default: 3, min: 0 },
    { key: 'unit', label: 'Time unit', type: 'segmented', options: [{ value: 'y', label: 'Years' }, { value: 'm', label: 'Months' }, { value: 'd', label: 'Days' }], default: 'y' },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!pos(v.principal)) return bad('Enter the principal.');
    if (!isNum(v.rate)) return bad('Enter the interest rate.');
    if (!pos(v.time)) return bad('Enter a time period greater than zero.');
    const t = v.unit === 'y' ? v.time : v.unit === 'm' ? v.time / 12 : v.time / 365;
    const I = (v.principal * v.rate * t) / 100;
    const compoundA = v.principal * Math.pow(1 + v.rate / 100, t);
    const rows: (string | number)[][] = [];
    const whole = Math.min(100, Math.ceil(t));
    for (let y = 1; y <= whole; y++) {
      const yy = Math.min(y, t);
      const iy = (v.principal * v.rate * yy) / 100;
      rows.push([fmt(yy, 2), cur(iy, c), cur(v.principal + iy, c), cur(v.principal * Math.pow(1 + v.rate / 100, yy), c)]);
    }
    return {
      results: [
        { label: 'Total amount', value: cur(v.principal + I, c), big: true },
        { label: 'Simple interest', value: cur(I, c) },
        { label: 'Interest per year', value: cur((v.principal * v.rate) / 100, c) },
        { label: 'Time in years', value: fmt(t, 4) },
        { label: 'Compound (yearly) would give', value: cur(compoundA, c), hint: Math.abs(compoundA - v.principal - I) < 0.005 ? 'the same' : `${cur(Math.abs(compoundA - v.principal - I), c)} ${compoundA - v.principal > I ? 'more' : 'less'}` },
      ],
      element: dataTable(['Years', 'Interest', 'Amount (simple)', 'Amount (compound yearly)'], rows, { title: 'Growth over time', csvName: 'simple-interest.csv' }),
      note: `Simple interest I = P × R × T / 100 = ${fmt(v.principal)} × ${fmt(v.rate)} × ${fmt(t, 4)} / 100.${v.unit === 'd' ? ' Days use a 365-day year.' : ''}`,
    };
  },
});

// ---------------------------------------------------------------------------
// CAGR
// ---------------------------------------------------------------------------
const cagr = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'start', label: 'Beginning value', type: 'number', default: 10000, min: 0 },
    { key: 'end', label: 'Ending value', type: 'number', default: 19500 },
    { key: 'years', label: 'Number of years', type: 'number', default: 5, min: 0, step: 0.25 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!pos(v.start)) return bad('The beginning value must be greater than zero.');
    if (!isNum(v.end) || v.end < 0) return bad('Enter the ending value (zero or more).');
    if (!pos(v.years)) return bad('Enter the number of years.');
    const g = Math.pow(v.end / v.start, 1 / v.years) - 1;
    const rows: (string | number)[][] = [];
    for (let y = 0; y <= Math.min(100, Math.ceil(v.years)); y++) {
      const yy = Math.min(y, v.years);
      rows.push([fmt(yy, 2), cur(v.start * Math.pow(1 + g, yy), c)]);
    }
    return {
      results: [
        { label: 'CAGR', value: pct(g * 100, 2), big: true, hint: 'compound annual growth rate' },
        { label: 'Total growth', value: pct((v.end / v.start - 1) * 100, 2) },
        { label: 'Growth multiple', value: `${fmt(v.end / v.start, 3)}×` },
        { label: 'Absolute change', value: cur(v.end - v.start, c) },
        { label: 'Simple average return', value: pct(((v.end / v.start - 1) / v.years) * 100, 2), hint: 'not compounded' },
      ],
      element: col(
        xyChart({ labels: rows.map((r) => r[0]), series: [{ name: 'Value at CAGR', values: rows.map((_, i) => v.start * Math.pow(1 + g, Math.min(i, v.years))) }], type: 'area', title: 'Smoothed growth path' }),
        dataTable(['Year', 'Value'], rows, { title: 'Value each year at this CAGR', csvName: 'cagr.csv' }),
      ),
      note: 'CAGR = (Ending value ÷ Beginning value)^(1 ÷ years) − 1.',
    };
  },
});

// ---------------------------------------------------------------------------
// SIP calculator
// ---------------------------------------------------------------------------
const sip = calcTool({
  fields: [
    currencyField('INR'),
    { key: 'monthly', label: 'Monthly investment', type: 'number', default: 10000, min: 0, step: 500 },
    { key: 'rate', label: 'Expected return (% per year)', type: 'number', default: 12, step: 0.5 },
    { key: 'years', label: 'Time period (years)', type: 'number', default: 10, min: 1, step: 1 },
    { key: 'lump', label: 'One-time initial investment (optional)', type: 'number', default: 0, min: 0 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!pos(v.monthly) && !pos(v.lump)) return bad('Enter a monthly investment.');
    if (!isNum(v.rate) || v.rate <= -100) return bad('Enter the expected return.');
    if (!(v.years > 0 && v.years <= 100)) return bad('Enter a period between 1 and 100 years.');
    const P = isNum(v.monthly) ? v.monthly : 0;
    const L = isNum(v.lump) ? v.lump : 0;
    const i = v.rate / 12 / 100;
    const n = Math.round(v.years * 12);
    const fvAt = (k: number) => (i === 0 ? P * k : P * ((Math.pow(1 + i, k) - 1) / i) * (1 + i)) + L * Math.pow(1 + i, k);
    const fv = fvAt(n);
    const invested = P * n + L;
    const rows: (string | number)[][] = [];
    const labels: number[] = [];
    const inv: number[] = [];
    const gain: number[] = [];
    for (let y = 1; y <= Math.ceil(n / 12); y++) {
      const k = Math.min(n, y * 12);
      const val = fvAt(k);
      const put = P * k + L;
      rows.push([y, cur(put, c), cur(val - put, c), cur(val, c)]);
      labels.push(y);
      inv.push(put);
      gain.push(val - put);
    }
    return {
      results: [
        { label: 'Estimated value', value: cur(fv, c), big: true, hint: `after ${fmt(v.years)} years` },
        { label: 'Amount invested', value: cur(invested, c) },
        { label: 'Estimated returns', value: cur(fv - invested, c) },
        { label: 'Wealth gain', value: `${fmt(fv / invested, 2)}×` },
      ],
      element: col(
        donutChart([{ label: 'Invested', value: invested }, { label: 'Returns', value: fv - invested }], { center: cur(fv, c, 0), centerLabel: 'total value', format: (x) => cur(x, c, 0) }),
        xyChart({ labels, series: [{ name: 'Invested', values: inv }, { name: 'Returns', values: gain }], stacked: true, title: 'Growth by year' }),
        dataTable(['Year', 'Invested', 'Returns', 'Value'], rows, { title: 'Year-by-year projection', csvName: 'sip.csv' }),
      ),
      note: 'FV = P × [((1 + i)^n − 1) / i] × (1 + i), with i the monthly rate and n the number of monthly instalments (payments at the start of each month). Returns are not guaranteed.',
    };
  },
});

// ---------------------------------------------------------------------------
// Inflation
// ---------------------------------------------------------------------------
const inflation = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'amount', label: 'Amount today', type: 'number', default: 1000, min: 0 },
    { key: 'rate', label: 'Inflation rate (% per year)', type: 'number', default: 4, step: 0.1 },
    { key: 'years', label: 'Years', type: 'number', default: 10, min: 0, step: 1 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!pos(v.amount)) return bad('Enter an amount.');
    if (!isNum(v.rate) || v.rate <= -100) return bad('Enter the inflation rate.');
    if (!(v.years > 0 && v.years <= 200)) return bad('Enter the number of years.');
    const f = Math.pow(1 + v.rate / 100, v.years);
    const rows: (string | number)[][] = [];
    for (let y = 0; y <= Math.min(200, Math.ceil(v.years)); y++) {
      const ff = Math.pow(1 + v.rate / 100, Math.min(y, v.years));
      rows.push([y, cur(v.amount * ff, c), cur(v.amount / ff, c), pct((1 / ff) * 100, 1)]);
    }
    return {
      results: [
        { label: `Cost of the same things in ${fmt(v.years)} years`, value: cur(v.amount * f, c), big: true },
        { label: 'Future value of today’s money', value: cur(v.amount / f, c), hint: 'what it will buy, in today’s terms' },
        { label: 'Purchasing power lost', value: pct((1 - 1 / f) * 100, 1) },
        { label: 'Cumulative price rise', value: pct((f - 1) * 100, 1) },
        { label: 'Prices double in', value: v.rate > 0 ? `${fmt(Math.log(2) / Math.log(1 + v.rate / 100), 1)} years` : '—' },
      ],
      element: dataTable(['Year', 'Cost of today’s basket', 'Value of today’s money', 'Purchasing power'], rows, { title: 'Inflation over time', csvName: 'inflation.csv' }),
      note: 'Future cost = amount × (1 + inflation)^years. Real value = amount ÷ (1 + inflation)^years.',
    };
  },
});

// ---------------------------------------------------------------------------
// Savings goal
// ---------------------------------------------------------------------------
const savingsGoal = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'goal', label: 'Savings goal', type: 'number', default: 50000, min: 0 },
    { key: 'current', label: 'Already saved', type: 'number', default: 5000, min: 0 },
    { key: 'years', label: 'Time to reach the goal (years)', type: 'number', default: 5, min: 0.1, step: 0.5 },
    { key: 'rate', label: 'Expected return (% per year)', type: 'number', default: 5, step: 0.1 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!pos(v.goal)) return bad('Enter your savings goal.');
    const cur0 = isNum(v.current) ? v.current : 0;
    if (!pos(v.years) || v.years > 100) return bad('Enter a time between 0 and 100 years.');
    if (!isNum(v.rate) || v.rate <= -100) return bad('Enter the expected return.');
    const n = Math.round(v.years * 12);
    const i = Math.pow(1 + v.rate / 100, 1 / 12) - 1;
    const grown = cur0 * Math.pow(1 + i, n);
    if (grown >= v.goal)
      return {
        results: [
          { label: 'Monthly saving needed', value: cur(0, c), big: true, hint: 'your current savings already reach the goal' },
          { label: 'Projected balance', value: cur(grown, c) },
        ],
      };
    const need = v.goal - grown;
    const monthly = i === 0 ? need / n : (need * i) / (Math.pow(1 + i, n) - 1);
    let bal = cur0;
    const rows: (string | number)[][] = [];
    for (let k = 1; k <= n; k++) {
      bal = bal * (1 + i) + monthly;
      if (k % 12 === 0 || k === n) rows.push([fmt(k / 12, 2), cur(cur0 + monthly * k, c), cur(bal, c), pct((bal / v.goal) * 100, 1)]);
    }
    const contrib = monthly * n;
    return {
      results: [
        { label: 'Save each month', value: cur(monthly, c), big: true },
        { label: 'Save each week', value: cur((monthly * 12) / 52, c) },
        { label: 'Total you put in', value: cur(cur0 + contrib, c) },
        { label: 'Growth from returns', value: cur(v.goal - cur0 - contrib, c) },
      ],
      element: dataTable(['Year', 'Total saved', 'Balance', 'Progress'], rows, { title: 'Path to your goal', csvName: 'savings-goal.csv' }),
      note: 'Monthly saving = (Goal − Current × (1 + i)^n) × i / ((1 + i)^n − 1), with i the monthly equivalent of the annual return.',
    };
  },
});

// ---------------------------------------------------------------------------
// Rule of 72
// ---------------------------------------------------------------------------
const rule72 = calcTool({
  fields: [
    { key: 'mode', label: 'I know the', type: 'segmented', options: [{ value: 'rate', label: 'Interest rate' }, { value: 'years', label: 'Years' }], default: 'rate' },
    { key: 'rate', label: 'Annual return (%)', type: 'number', default: 8, step: 0.1, showIf: (v) => v.mode === 'rate' },
    { key: 'years', label: 'Years to double', type: 'number', default: 9, step: 0.5, showIf: (v) => v.mode === 'years' },
  ],
  compute: (v) => {
    const rows = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 18, 20, 25].map((r) => [
      `${r}%`,
      fmt(72 / r, 2),
      fmt(69.3 / r, 2),
      fmt(Math.log(2) / Math.log(1 + r / 100), 2),
    ]);
    const table = dataTable(['Rate', 'Rule of 72', 'Rule of 69.3', 'Exact years'], rows, { title: 'Doubling time by rate', csvName: 'rule-of-72.csv' });
    if (v.mode === 'rate') {
      if (!pos(v.rate)) return bad('Enter a rate greater than zero.');
      const exact = Math.log(2) / Math.log(1 + v.rate / 100);
      return {
        results: [
          { label: 'Years to double (Rule of 72)', value: fmt(72 / v.rate, 2), big: true },
          { label: 'Exact (annual compounding)', value: fmt(exact, 2) + ' years' },
          { label: 'Rule of 70', value: fmt(70 / v.rate, 2) },
          { label: 'Continuous compounding', value: fmt(69.315 / v.rate, 2) },
          { label: 'Years to triple', value: fmt(Math.log(3) / Math.log(1 + v.rate / 100), 2) },
        ],
        element: table,
        note: 'Rule of 72: years to double ≈ 72 ÷ rate. It is most accurate for rates between about 6% and 10%.',
      };
    }
    if (!pos(v.years)) return bad('Enter the number of years.');
    return {
      results: [
        { label: 'Return needed (Rule of 72)', value: pct(72 / v.years, 2), big: true },
        { label: 'Exact rate', value: pct((Math.pow(2, 1 / v.years) - 1) * 100, 3) },
      ],
      element: table,
      note: 'Required rate ≈ 72 ÷ years. Exact rate = 2^(1/years) − 1.',
    };
  },
});

// ---------------------------------------------------------------------------
// Loan comparison
// ---------------------------------------------------------------------------
function aprWithFees(net: number, payment: number, n: number): number {
  // find monthly rate r so that pmt(net, r, n) = payment
  if (net <= 0 || payment * n <= net) return 0;
  let lo = 0;
  let hi = 1;
  for (let k = 0; k < 200; k++) {
    const mid = (lo + hi) / 2;
    if (pmt(net, mid, n) > payment) hi = mid;
    else lo = mid;
  }
  return ((lo + hi) / 2) * 12 * 100;
}
const loanFields = (k: string, label: string, amount: number, rate: number, years: number, fees: number): OptionSpec[] => [
  { key: `n${k}`, label: `${label} name`, type: 'text', default: label },
  { key: `a${k}`, label: `${label} amount`, type: 'number', default: amount, min: 0 },
  { key: `r${k}`, label: `${label} rate (% APR)`, type: 'number', default: rate, step: 0.05 },
  { key: `y${k}`, label: `${label} term (years)`, type: 'number', default: years, step: 1 },
  { key: `f${k}`, label: `${label} upfront fees`, type: 'number', default: fees, min: 0 },
];
const loanComparison = calcTool({
  fields: [
    currencyField('USD'),
    ...loanFields('1', 'Loan A', 20000, 7.5, 5, 0),
    ...loanFields('2', 'Loan B', 20000, 6.9, 5, 600),
    ...loanFields('3', 'Loan C', 20000, 8.2, 7, 0),
  ],
  compute: (v) => {
    const c = v.currency;
    const loans = ['1', '2', '3']
      .map((k) => ({ name: (v[`n${k}`] || `Loan ${k}`).trim(), P: v[`a${k}`], rate: v[`r${k}`], years: v[`y${k}`], fees: isNum(v[`f${k}`]) ? v[`f${k}`] : 0 }))
      .filter((l) => pos(l.P) && isNum(l.rate) && l.rate >= 0 && l.rate <= 100 && pos(l.years) && l.years <= 50);
    if (loans.length < 2) return bad('Fill in at least two loans (amount, a rate up to 100% and a term up to 50 years).');
    const res = loans.map((l) => {
      const n = Math.round(l.years * 12);
      const pay = pmt(l.P, l.rate / 1200, n);
      const interest = pay * n - l.P;
      return { ...l, n, pay, interest, total: pay * n + l.fees, apr: aprWithFees(l.P - l.fees, pay, n) };
    });
    const best = res.reduce((a, b) => (b.total < a.total ? b : a));
    const lowPay = res.reduce((a, b) => (b.pay < a.pay ? b : a));
    const header = ['', ...res.map((r) => r.name)];
    const rows = [
      ['Monthly payment', ...res.map((r) => cur(r.pay, c))],
      ['Number of payments', ...res.map((r) => fmt(r.n))],
      ['Total interest', ...res.map((r) => cur(r.interest, c))],
      ['Upfront fees', ...res.map((r) => cur(r.fees, c))],
      ['Total cost (interest + fees)', ...res.map((r) => cur(r.interest + r.fees, c))],
      ['Total paid', ...res.map((r) => cur(r.total, c))],
      ['Effective APR incl. fees', ...res.map((r) => pct(r.apr, 2))],
    ];
    return {
      results: [
        { label: 'Cheapest overall', value: best.name, big: true, hint: `total cost ${cur(best.interest + best.fees, c)}` },
        { label: 'Lowest monthly payment', value: lowPay.name, hint: cur(lowPay.pay, c) },
        ...res.filter((r) => r !== best).map((r) => ({ label: `${r.name} costs more by`, value: cur(r.interest + r.fees - best.interest - best.fees, c) })),
      ],
      element: col(
        dataTable(header, rows, { title: 'Side-by-side comparison', csvName: 'loan-comparison.csv' }),
        xyChart({
          labels: res.map((r) => r.name),
          series: [
            { name: 'Interest', values: res.map((r) => r.interest) },
            { name: 'Fees', values: res.map((r) => r.fees) },
          ],
          stacked: true,
          title: 'Cost of borrowing',
        }),
      ),
      note: 'Effective APR spreads the upfront fees over the term: it is the rate at which (amount − fees) would be repaid by the same monthly payment.',
    };
  },
});

// ---------------------------------------------------------------------------
// Credit card payoff
// ---------------------------------------------------------------------------
const creditCard = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'balance', label: 'Card balance', type: 'number', default: 5000, min: 0 },
    { key: 'apr', label: 'Interest rate (APR %)', type: 'number', default: 22.9, min: 0, step: 0.1 },
    { key: 'mode', label: 'I want to', type: 'segmented', options: [{ value: 'pay', label: 'Pay a fixed amount' }, { value: 'months', label: 'Pay off by a date' }], default: 'pay' },
    { key: 'payment', label: 'Monthly payment', type: 'number', default: 200, min: 0, showIf: (v) => v.mode === 'pay' },
    { key: 'months', label: 'Pay off in (months)', type: 'number', default: 24, min: 1, showIf: (v) => v.mode === 'months' },
    { key: 'charges', label: 'New charges per month', type: 'number', default: 0, min: 0 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!pos(v.balance)) return bad('Enter the card balance.');
    if (!nonneg(v.apr)) return bad('Enter the APR.');
    const r = v.apr / 1200;
    const charges = isNum(v.charges) ? v.charges : 0;
    let payment = v.payment;
    if (v.mode === 'months') {
      if (!pos(v.months)) return bad('Enter the number of months.');
      const n = Math.round(v.months);
      payment = pmt(v.balance, r, n) + charges;
    }
    if (!pos(payment)) return bad('Enter a monthly payment.');
    if (payment <= v.balance * r + charges + 0.005)
      return bad(`A payment of ${cur(payment, c)} does not cover the monthly interest (${cur(v.balance * r, c)})${charges ? ' plus new charges' : ''}, so the balance would never be paid off.`);
    let bal = v.balance;
    let interest = 0;
    let m = 0;
    const rows: (string | number)[][] = [];
    const balances: number[] = [];
    const start = new Date();
    while (bal > 0.005 && m < 1200) {
      m++;
      const it = bal * r;
      interest += it;
      bal += it + charges;
      const pay = Math.min(payment, bal);
      bal -= pay;
      rows.push([m, monthLabel(addMonths(start, m)), cur(pay, c), cur(it, c), cur(bal, c)]);
      balances.push(bal);
    }
    const minPay = Math.max(25, v.balance * (0.01 + r));
    return {
      results: [
        { label: v.mode === 'months' ? 'Monthly payment needed' : 'Time to pay off', value: v.mode === 'months' ? cur(payment, c) : monthsToText(m), big: true },
        { label: 'Total interest', value: cur(interest, c) },
        { label: 'Total paid', value: cur(v.balance + interest + charges * m, c) },
        { label: 'Debt-free in', value: monthLabel(addMonths(start, m)) },
        { label: 'Typical minimum payment', value: cur(minPay, c), hint: '1% of balance + interest, at least 25' },
      ],
      element: col(
        xyChart({ labels: rows.map((x) => x[0]), series: [{ name: 'Balance', values: balances, color: PALETTE[3] }], type: 'area', title: 'Balance over time' }),
        dataTable(['#', 'Month', 'Payment', 'Interest', 'Balance'], rows, { title: 'Payoff schedule', csvName: 'credit-card-payoff.csv' }),
      ),
      note: 'Interest is charged monthly at APR ÷ 12 on the outstanding balance. Real cards may use daily balances, so results are estimates.',
    };
  },
});

// ---------------------------------------------------------------------------
// Retirement
// ---------------------------------------------------------------------------
const retirement = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'age', label: 'Current age', type: 'number', default: 32, min: 0 },
    { key: 'retire', label: 'Retirement age', type: 'number', default: 62, min: 1 },
    { key: 'life', label: 'Plan until age', type: 'number', default: 90, min: 1 },
    { key: 'saved', label: 'Current retirement savings', type: 'number', default: 40000, min: 0 },
    { key: 'monthly', label: 'Monthly contribution', type: 'number', default: 800, min: 0 },
    { key: 'income', label: 'Desired monthly income in retirement (today’s money)', type: 'number', default: 4000, min: 0 },
    { key: 'pre', label: 'Return before retirement (%/yr)', type: 'number', default: 7, step: 0.1 },
    { key: 'post', label: 'Return during retirement (%/yr)', type: 'number', default: 5, step: 0.1 },
    { key: 'infl', label: 'Inflation (%/yr)', type: 'number', default: 3, step: 0.1 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (![v.age, v.retire, v.life].every(isNum)) return bad('Enter your ages.');
    if (!(v.retire > v.age)) return bad('Retirement age must be greater than your current age.');
    if (!(v.life > v.retire)) return bad('"Plan until age" must be greater than the retirement age.');
    if (v.age < 0 || v.life > 130) return bad('Enter ages between 0 and 130.');
    const yrsTo = v.retire - v.age;
    const yrsIn = v.life - v.retire;
    const saved = isNum(v.saved) ? v.saved : 0;
    const monthly = isNum(v.monthly) ? v.monthly : 0;
    const pre = v.pre / 100;
    const post = v.post / 100;
    const infl = v.infl / 100;
    if (![pre, post, infl].every(Number.isFinite)) return bad('Enter the return and inflation rates.');
    const im = Math.pow(1 + pre, 1 / 12) - 1;
    const n = Math.round(yrsTo * 12);
    const fvSaved = saved * Math.pow(1 + im, n);
    const annuityF = im === 0 ? n : (Math.pow(1 + im, n) - 1) / im;
    const corpus = fvSaved + monthly * annuityF;
    // income needed at retirement in future money, growing with inflation during retirement
    const income0 = (isNum(v.income) ? v.income : 0) * 12 * Math.pow(1 + infl, yrsTo);
    let needed = 0;
    for (let k = 0; k < yrsIn; k++) needed += (income0 * Math.pow(1 + infl, k)) / Math.pow(1 + post, k);
    const gap = needed - corpus;
    const extraMonthly = gap > 0 ? gap / annuityF : 0;
    // projection table
    const rows: (string | number)[][] = [];
    const labels: number[] = [];
    const vals: number[] = [];
    let bal = saved;
    let depleted: number | null = null;
    for (let age = v.age; age <= v.life; age++) {
      rows.push([age, age < v.retire ? 'Saving' : 'Retired', cur(bal, c), cur(bal / Math.pow(1 + infl, age - v.age), c)]);
      labels.push(age);
      vals.push(Math.max(0, bal));
      if (age < v.retire) {
        for (let m = 0; m < 12; m++) bal = bal * (1 + im) + monthly;
      } else {
        const w = income0 * Math.pow(1 + infl, age - v.retire);
        bal = (bal - w) * (1 + post);
        if (bal < 0 && depleted === null) depleted = age + 1;
        if (bal < 0) bal = 0;
      }
    }
    return {
      results: [
        { label: 'Projected savings at retirement', value: cur(corpus, c), big: true, hint: `at age ${v.retire}, in future money` },
        { label: 'Savings needed', value: cur(needed, c), hint: `to fund ${fmt(yrsIn)} years of income` },
        gap > 0
          ? { label: 'Shortfall', value: cur(gap, c), hint: `save about ${cur(extraMonthly, c)} more per month` }
          : { label: 'Surplus', value: cur(-gap, c), hint: 'you are on track' },
        { label: 'First-year retirement income', value: `${cur(income0 / 12, c)}/mo`, hint: 'today’s target adjusted for inflation' },
        { label: 'Money lasts until', value: depleted ? `age ${depleted}` : `beyond ${v.life}` },
      ],
      element: col(
        xyChart({ labels, series: [{ name: 'Savings balance', values: vals }], type: 'area', title: 'Savings balance by age' }),
        dataTable(['Age', 'Phase', 'Balance (future money)', 'Balance (today’s money)'], rows, { title: 'Year-by-year projection', csvName: 'retirement.csv' }),
      ),
      note: 'Assumes contributions at the end of each month, withdrawals at the start of each retirement year growing with inflation, and constant returns. This is an estimate, not financial advice.',
    };
  },
});

export default {
  'emi-calculator': emi,
  'loan-calculator': loan,
  'mortgage-calculator': mortgage,
  'compound-interest': compound,
  'simple-interest': simple,
  'cagr-calculator': cagr,
  'sip-calculator': sip,
  'inflation-calculator': inflation,
  'savings-goal': savingsGoal,
  'rule-of-72': rule72,
  'loan-comparison': loanComparison,
  'credit-card-payoff': creditCard,
  'retirement-calculator': retirement,
};
