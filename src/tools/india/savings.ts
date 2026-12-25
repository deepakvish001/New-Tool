import type { ToolMount } from '../types';
import { h } from '../../lib/ui';
import { calcTool } from '../../lib/factories';
import { inr, donut, stackedBars, COLORS, disclaimer } from './_fin';

const pos = (n: number) => Number.isFinite(n) && n > 0;
const box = (...els: (HTMLElement | null)[]) => h('div', { class: 'tk-col' }, ...els);

// ---------------------------------------------------------------------------
const FREQ: Record<string, number> = { monthly: 12, quarterly: 4, half: 2, yearly: 1 };

const fd = calcTool({
  fields: [
    { key: 'p', label: 'Deposit amount (₹)', type: 'number', default: 100000, min: 0 },
    { key: 'r', label: 'Interest rate (% per year)', type: 'number', default: 7, min: 0, max: 30, step: 0.05 },
    { key: 'y', label: 'Years', type: 'number', default: 5, min: 0, max: 20 },
    { key: 'm', label: 'Extra months', type: 'number', default: 0, min: 0, max: 11 },
    { key: 'd', label: 'Extra days', type: 'number', default: 0, min: 0, max: 365 },
    {
      key: 'freq',
      label: 'Compounding',
      type: 'select',
      options: [
        { value: 'quarterly', label: 'Quarterly (most banks)' },
        { value: 'monthly', label: 'Monthly' },
        { value: 'half', label: 'Half-yearly' },
        { value: 'yearly', label: 'Yearly' },
        { value: 'simple', label: 'Simple interest (short FDs)' },
      ],
      default: 'quarterly',
    },
    { key: 'senior', label: 'Senior citizen (extra rate)', type: 'checkbox', default: false },
    { key: 'extra', label: 'Senior citizen extra rate (%)', type: 'number', default: 0.5, min: 0, max: 2, step: 0.05, showIf: (v) => v.senior },
  ],
  compute: (v) => {
    if (!pos(v.p)) return { error: 'Enter the deposit amount.' };
    if (!(v.r >= 0)) return { error: 'Enter the interest rate.' };
    const years = (Number(v.y) || 0) + (Number(v.m) || 0) / 12 + (Number(v.d) || 0) / 365;
    if (!(years > 0)) return { error: 'Enter a tenure of at least 1 day.' };
    if (years > 100) return { error: 'Enter a tenure of 100 years or less.' };
    const rate = v.r + (v.senior ? Number(v.extra) || 0 : 0);
    const n = FREQ[v.freq] ?? 4;
    const value = (t: number) => (v.freq === 'simple' ? v.p * (1 + (rate / 100) * t) : v.p * Math.pow(1 + rate / (100 * n), n * t));
    const maturity = value(years);
    const interest = maturity - v.p;
    const rows: (string | number)[][] = [];
    for (let y = 1; y <= Math.ceil(years - 1e-9); y++) {
      const t0 = y - 1;
      const t1 = Math.min(y, years);
      rows.push([t1 === y ? `Year ${y}` : `Year ${y} (part)`, inr(value(t0)), inr(value(t1) - value(t0)), inr(value(t1))]);
    }
    const eff = v.freq === 'simple' ? rate : (Math.pow(1 + rate / (100 * n), n) - 1) * 100;
    const chart = Array.from({ length: Math.ceil(years) }, (_, i) => {
      const t = Math.min(i + 1, years);
      return { label: `Y${i + 1}`, a: v.p, b: value(t) - v.p };
    });
    return {
      results: [
        { label: 'Maturity amount', value: inr(maturity), big: true },
        { label: 'Interest earned', value: inr(interest) },
        { label: 'Rate applied', value: `${rate.toFixed(2)}%`, hint: v.freq === 'simple' ? 'simple interest' : `effective yield ${eff.toFixed(2)}% a year` },
      ],
      element: box(
        donut([
          { label: 'Deposit', value: v.p, color: COLORS.invested },
          { label: 'Interest', value: interest, color: COLORS.returns },
        ]),
        chart.length > 1 ? stackedBars(chart, { a: 'Deposit', b: 'Interest' }) : null,
        disclaimer('FD interest is taxable at your slab rate. Banks deduct TDS when interest exceeds ₹50,000 a year (₹1,00,000 for senior citizens) unless you submit Form 121 (Form 15G/15H before April 2026).'),
      ),
      table: { title: 'Year-wise growth', headers: ['Period', 'Opening balance', 'Interest', 'Closing balance'], rows, csvName: 'fd-schedule.csv' },
      note:
        v.freq === 'simple'
          ? 'Maturity = P × (1 + r × t). Banks usually pay simple interest on deposits shorter than 6 months.'
          : `Maturity = P × (1 + r/${n})^(${n} × t), where r is the yearly rate and t the tenure in years (${years.toFixed(3)}).`,
    };
  },
});

// ---------------------------------------------------------------------------
const rd = calcTool({
  fields: [
    { key: 'r0', label: 'Monthly deposit (₹)', type: 'number', default: 5000, min: 0 },
    { key: 'rate', label: 'Interest rate (% per year)', type: 'number', default: 7, min: 0, max: 20, step: 0.05 },
    { key: 'months', label: 'Tenure (months)', type: 'range', min: 3, max: 120, step: 3, default: 36, unit: ' months' },
    { key: 'senior', label: 'Senior citizen (extra rate)', type: 'checkbox', default: false },
    { key: 'extra', label: 'Senior citizen extra rate (%)', type: 'number', default: 0.5, min: 0, max: 2, step: 0.05, showIf: (v) => v.senior },
  ],
  compute: (v) => {
    if (!pos(v.r0)) return { error: 'Enter the monthly deposit.' };
    const rate = v.rate + (v.senior ? Number(v.extra) || 0 : 0);
    if (!(rate >= 0)) return { error: 'Enter the interest rate.' };
    const N = Math.round(v.months);
    const i = rate / 400;
    // Each instalment k (1..N) earns interest for (N - k + 1) months, compounded quarterly.
    const valueAt = (m: number) => {
      let s = 0;
      for (let j = 1; j <= m; j++) s += v.r0 * Math.pow(1 + i, (m - j + 1) / 3);
      return s;
    };
    const maturity = valueAt(N);
    const deposited = v.r0 * N;
    const rows: (string | number)[][] = [];
    const chart: { label: string; a: number; b: number }[] = [];
    for (let m = 12; m < N + 12; m += 12) {
      const mm = Math.min(m, N);
      const val = valueAt(mm);
      rows.push([`Month ${mm}`, inr(v.r0 * mm), inr(val - v.r0 * mm), inr(val)]);
      chart.push({ label: `M${mm}`, a: v.r0 * mm, b: val - v.r0 * mm });
    }
    return {
      results: [
        { label: 'Maturity amount', value: inr(maturity), big: true },
        { label: 'Total deposited', value: inr(deposited) },
        { label: 'Interest earned', value: inr(maturity - deposited) },
      ],
      element: box(
        donut([
          { label: 'Deposits', value: deposited, color: COLORS.invested },
          { label: 'Interest', value: maturity - deposited, color: COLORS.returns },
        ]),
        chart.length > 1 ? stackedBars(chart, { a: 'Deposited', b: 'Interest' }) : null,
        disclaimer('RD interest is taxable at your slab rate and TDS rules are the same as for fixed deposits.'),
      ),
      table: { title: 'Growth by year', headers: ['After', 'Deposited', 'Interest', 'Balance'], rows, csvName: 'rd-schedule.csv' },
      note: `Standard Indian bank formula: each monthly instalment R grows as R × (1 + r/400)^(months remaining ÷ 3), i.e. interest compounded every quarter. Total = R × [(1+i)^(N/3) − 1] ÷ [1 − (1+i)^(−1/3)], i = r/400, N = ${N} months.`,
    };
  },
});

// ---------------------------------------------------------------------------
const ppf = calcTool({
  fields: [
    { key: 'dep', label: 'Yearly deposit (₹)', type: 'number', default: 150000, min: 500, max: 150000, hint: 'Between ₹500 and ₹1,50,000 per financial year.' },
    { key: 'rate', label: 'Interest rate (% per year)', type: 'number', default: 7.1, min: 0, max: 15, step: 0.05, hint: 'Set by the government every quarter.' },
    { key: 'years', label: 'Duration', type: 'select', options: [{ value: '15', label: '15 years (maturity)' }, { value: '20', label: '20 years (1 extension)' }, { value: '25', label: '25 years (2 extensions)' }, { value: '30', label: '30 years (3 extensions)' }], default: '15' },
    { key: 'timing', label: 'Deposit timing', type: 'segmented', options: [{ value: 'start', label: 'By 5 April' }, { value: 'end', label: 'End of year' }], default: 'start' },
  ],
  compute: (v) => {
    if (!pos(v.dep)) return { error: 'Enter your yearly deposit.' };
    const dep = Math.min(150000, Math.max(0, v.dep));
    const years = Number(v.years);
    const r = v.rate / 100;
    let bal = 0;
    const rows: (string | number)[][] = [];
    const chart: { label: string; a: number; b: number }[] = [];
    for (let y = 1; y <= years; y++) {
      const opening = bal;
      let interest: number;
      if (v.timing === 'start') {
        interest = (opening + dep) * r;
        bal = opening + dep + interest;
      } else {
        interest = opening * r;
        bal = opening + interest + dep;
      }
      rows.push([y, inr(opening), inr(dep), inr(interest), inr(bal)]);
      chart.push({ label: `Y${y}`, a: dep * y, b: bal - dep * y });
    }
    const invested = dep * years;
    return {
      results: [
        { label: 'Maturity value', value: inr(bal), big: true },
        { label: 'Total invested', value: inr(invested) },
        { label: 'Total interest (tax-free)', value: inr(bal - invested) },
      ],
      element: box(
        v.dep > 150000 ? h('div', { class: 'tk-hint' }, 'PPF deposits are capped at ₹1,50,000 per year; the calculation uses ₹1,50,000.') : null,
        donut([
          { label: 'Invested', value: invested, color: COLORS.invested },
          { label: 'Interest', value: bal - invested, color: COLORS.returns },
        ]),
        stackedBars(chart, { a: 'Invested', b: 'Interest' }),
        disclaimer('PPF is EEE: deposits qualify for 80C (old regime), and interest and maturity are tax-free. The rate can change every quarter.'),
      ),
      table: { title: 'Year-wise PPF statement', headers: ['Year', 'Opening balance', 'Deposit', 'Interest', 'Closing balance'], rows, csvName: 'ppf-schedule.csv' },
      note: 'Interest is calculated monthly on the lowest balance between the 5th and the end of each month and credited once a year, so depositing by 5 April earns interest for the whole year. This calculator compounds yearly on that basis.',
    };
  },
});

// ---------------------------------------------------------------------------
const ssy = calcTool({
  fields: [
    { key: 'dep', label: 'Yearly deposit (₹)', type: 'number', default: 150000, min: 250, max: 150000, hint: '₹250 to ₹1,50,000 per year, for 15 years.' },
    { key: 'rate', label: 'Interest rate (% per year)', type: 'number', default: 8.2, min: 0, max: 15, step: 0.05 },
    { key: 'age', label: "Girl's age when account opens", type: 'range', min: 0, max: 10, default: 2, unit: ' yr' },
    { key: 'start', label: 'Start year', type: 'number', default: new Date().getFullYear(), min: 2015, max: 2100 },
  ],
  compute: (v) => {
    if (!pos(v.dep)) return { error: 'Enter your yearly deposit.' };
    const dep = Math.min(150000, v.dep);
    const r = v.rate / 100;
    let bal = 0;
    const rows: (string | number)[][] = [];
    const chart: { label: string; a: number; b: number }[] = [];
    let invested = 0;
    for (let y = 1; y <= 21; y++) {
      const d = y <= 15 ? dep : 0;
      invested += d;
      const opening = bal;
      const interest = (opening + d) * r;
      bal = opening + d + interest;
      rows.push([y, (Number(v.start) || 0) + y - 1, v.age + y - 1, inr(d), inr(interest), inr(bal)]);
      chart.push({ label: `Y${y}`, a: invested, b: bal - invested });
    }
    const maturityYear = (Number(v.start) || 0) + 21;
    return {
      results: [
        { label: 'Maturity value (after 21 years)', value: inr(bal), big: true },
        { label: 'Total deposited (15 years)', value: inr(invested) },
        { label: 'Interest earned (tax-free)', value: inr(bal - invested) },
        { label: 'Maturity year', value: String(maturityYear), hint: `Daughter will be ${v.age + 21}` },
      ],
      element: box(
        donut([
          { label: 'Deposits', value: invested, color: COLORS.invested },
          { label: 'Interest', value: bal - invested, color: COLORS.returns },
        ]),
        stackedBars(chart, { a: 'Deposited', b: 'Interest' }),
        disclaimer('Sukanya Samriddhi Yojana: deposits for 15 years, matures 21 years after opening. Up to 50% can be withdrawn for education after she turns 18. The rate is revised quarterly by the government.'),
      ),
      table: { title: 'Year-wise SSY balance', headers: ['Year', 'Calendar year', "Girl's age", 'Deposit', 'Interest', 'Balance'], rows, csvName: 'ssy-schedule.csv' },
      note: 'Assumes deposits at the start of each year and the same interest rate throughout, compounded yearly. No deposits are made in years 16–21 but interest continues.',
    };
  },
});

// ---------------------------------------------------------------------------
const nps = calcTool({
  fields: [
    { key: 'monthly', label: 'Monthly contribution (₹)', type: 'number', default: 5000, min: 0 },
    { key: 'age', label: 'Current age', type: 'number', default: 30, min: 18, max: 70 },
    { key: 'retire', label: 'Retirement age', type: 'number', default: 60, min: 40, max: 75 },
    { key: 'ret', label: 'Expected return (% per year)', type: 'number', default: 10, min: 0, max: 20, step: 0.1 },
    { key: 'step', label: 'Yearly increase in contribution (%)', type: 'number', default: 0, min: 0, max: 50 },
    { key: 'ann', label: 'Annuity purchase (% of corpus)', type: 'number', default: 20, min: 0, max: 100, hint: 'Part of the corpus that must buy a pension. At least 20% for private and self-opened accounts, 40% for government staff.' },
    { key: 'annRate', label: 'Expected annuity rate (% per year)', type: 'number', default: 6, min: 0, max: 15, step: 0.1 },
  ],
  compute: (v) => {
    if (!pos(v.monthly)) return { error: 'Enter your monthly contribution.' };
    const years = Math.round(v.retire - v.age);
    if (!(years > 0)) return { error: 'Retirement age must be greater than your current age.' };
    if (years > 80) return { error: 'Enter a realistic age.' };
    const i = v.ret / 1200;
    let bal = 0;
    let invested = 0;
    let m = v.monthly;
    const rows: (string | number)[][] = [];
    const chart: { label: string; a: number; b: number }[] = [];
    for (let y = 1; y <= years; y++) {
      for (let k = 0; k < 12; k++) {
        bal = (bal + m) * (1 + i);
        invested += m;
      }
      rows.push([v.age + y, inr(m), inr(invested), inr(bal)]);
      chart.push({ label: String(v.age + y), a: invested, b: bal - invested });
      m *= 1 + (v.step || 0) / 100;
    }
    const annPct = Math.min(100, Math.max(0, Number.isFinite(v.ann) ? v.ann : 40));
    const annuity = (bal * annPct) / 100;
    const lump = bal - annuity;
    const pension = (annuity * (v.annRate || 0)) / 1200;
    return {
      results: [
        { label: 'Total corpus at retirement', value: inr(bal), big: true },
        { label: 'Lump sum you can withdraw', value: inr(lump), hint: `${100 - annPct}% of corpus` },
        { label: 'Expected monthly pension', value: inr(pension), hint: `from ${inr(annuity)} annuity` },
        { label: 'Total contributed', value: inr(invested) },
      ],
      element: box(
        donut([
          { label: 'Your contributions', value: invested, color: COLORS.invested },
          { label: 'Returns', value: bal - invested, color: COLORS.returns },
        ]),
        stackedBars(chart, { a: 'Contributed', b: 'Returns' }),
        disclaimer('NPS returns are market-linked and not guaranteed. Withdrawal and annuity rules are set by PFRDA and can change. Contributions get tax benefits under 80CCD.'),
      ),
      table: { title: 'Year-wise NPS growth', headers: ['Age', 'Monthly contribution', 'Total contributed', 'Corpus'], rows, csvName: 'nps-projection.csv' },
      note: 'Contributions are invested monthly and grow at the expected return, compounded monthly. Monthly pension = annuity amount × annuity rate ÷ 12.',
    };
  },
});

// ---------------------------------------------------------------------------
const epf = calcTool({
  fields: [
    { key: 'basic', label: 'Monthly basic salary + DA (₹)', type: 'number', default: 30000, min: 0 },
    { key: 'age', label: 'Current age', type: 'number', default: 28, min: 18, max: 57 },
    { key: 'retire', label: 'Retirement age', type: 'number', default: 58, min: 40, max: 60 },
    { key: 'bal', label: 'Current EPF balance (₹)', type: 'number', default: 0, min: 0 },
    { key: 'growth', label: 'Yearly salary increase (%)', type: 'number', default: 5, min: 0, max: 30 },
    { key: 'rate', label: 'EPF interest rate (% per year)', type: 'number', default: 8.25, min: 0, max: 15, step: 0.05 },
    { key: 'emp', label: 'Your contribution (% of basic)', type: 'number', default: 12, min: 0, max: 100 },
    {
      key: 'er',
      label: "Employer's EPF share",
      type: 'select',
      options: [
        { value: 'cap', label: '12% minus EPS (EPS up to ₹2,083/month)' },
        { value: 'std', label: '3.67% of basic (8.33% of the full basic goes to EPS)' },
      ],
      default: 'cap',
      hint: 'EPS is worked out on up to ₹25,000 of basic + DA since 17 September 2026 (₹15,000 before).',
    },
  ],
  compute: (v) => {
    if (!pos(v.basic)) return { error: 'Enter your monthly basic salary.' };
    const years = Math.round(v.retire - v.age);
    if (!(years > 0)) return { error: 'Retirement age must be greater than your current age.' };
    if (years > 80) return { error: 'Enter a realistic age.' };
    let basic = v.basic;
    let bal = Number(v.bal) || 0;
    let totalEmp = 0;
    let totalEr = 0;
    let totalInt = 0;
    const rows: (string | number)[][] = [];
    const chart: { label: string; a: number; b: number }[] = [];
    const start = bal;
    for (let y = 1; y <= years; y++) {
      const emp = (basic * (v.emp || 0)) / 100;
      const er = v.er === 'cap' ? basic * 0.12 - Math.min(basic, 25_000) * 0.0833 : basic * 0.0367;
      let interest = 0;
      for (let k = 0; k < 12; k++) {
        bal += emp + er;
        interest += (bal * v.rate) / 1200; // monthly running balance, credited at year end
      }
      bal += interest;
      totalEmp += emp * 12;
      totalEr += er * 12;
      totalInt += interest;
      rows.push([v.age + y, inr(basic), inr(emp * 12), inr(er * 12), inr(interest), inr(bal)]);
      chart.push({ label: String(v.age + y), a: start + totalEmp + totalEr, b: totalInt });
      basic *= 1 + (v.growth || 0) / 100;
    }
    return {
      results: [
        { label: 'EPF corpus at retirement', value: inr(bal), big: true },
        { label: 'Your contributions', value: inr(totalEmp) },
        { label: "Employer's contributions", value: inr(totalEr) },
        { label: 'Interest earned', value: inr(totalInt) },
      ],
      element: box(
        donut([
          { label: 'Opening balance', value: start, color: COLORS.third },
          { label: 'Your share', value: totalEmp, color: COLORS.invested },
          { label: "Employer's share", value: totalEr, color: '#3b82f6' },
          { label: 'Interest', value: totalInt, color: COLORS.returns },
        ]),
        stackedBars(chart, { a: 'Contributions', b: 'Interest' }),
        disclaimer('The EPF rate is declared every year by EPFO. Interest on your own contributions above ₹2.5 lakh a year is taxable. EPS (pension) contributions are not part of this balance.'),
      ),
      table: { title: 'Year-wise EPF balance', headers: ['Age', 'Monthly basic', 'Your contribution', 'Employer EPF share', 'Interest', 'Closing balance'], rows, csvName: 'epf-projection.csv' },
      note: `Each month ${v.emp || 0}% of basic (yours) and the employer’s EPF share are added; interest is calculated on the running monthly balance at rate ÷ 12 and credited at the end of each year. Salary rises once a year.`,
    };
  },
});

export default {
  'fd-calculator': fd,
  'rd-calculator': rd,
  'ppf-calculator': ppf,
  'sukanya-samriddhi-calculator': ssy,
  'nps-calculator': nps,
  'epf-calculator': epf,
} satisfies Record<string, ToolMount>;
