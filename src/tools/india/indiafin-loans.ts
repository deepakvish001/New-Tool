/** EMI calculators for Indian loan types, prepayment planner and gold loan. */
import { calcTool, tools, type CalcResult, type OptionSpec } from '../../lib/factories';
import { h, pct, fmt } from '../../lib/ui';
import { inr, donut, disclaimer, need, emi, COLORS } from './_fin';
import { amortise, durationText, lineChart, num, positive, solveApr, yearlyRows, type Month } from './_indiafin-ui';

const YEAR_HEAD = ['Year', 'Principal paid', 'Interest paid', 'Total paid', 'Balance'];
const sum = (rows: Month[], f: (m: Month) => number) => rows.reduce((a, m) => a + f(m), 0);

const loanChart = (principal: number, interest: number, fees = 0) =>
  h(
    'div',
    { class: 'tk-col' },
    donut([
      { label: 'Principal', value: principal, color: COLORS.invested },
      { label: 'Interest', value: interest, color: COLORS.returns },
      ...(fees > 0 ? [{ label: 'Fees and GST', value: fees, color: COLORS.third }] : []),
    ]),
    disclaimer(),
  );

function monthsOf(years: number): number {
  positive(years, 'the tenure in years', 40);
  return Math.max(1, Math.round(years * 12));
}

const feeFields = (fee: number): OptionSpec[] => [
  { key: 'fee', label: 'Processing fee (% of loan)', type: 'number', default: fee, min: 0, step: 0.1 },
  { key: 'feeGst', label: 'GST on fee (%)', type: 'number', default: 18, min: 0 },
];
function feeOf(loan: number, v: any): number {
  return loan * (num(v.fee, 'the processing fee', 0, 100) / 100) * (1 + num(v.feeGst, 'the GST rate', 0, 100) / 100);
}

/** Vehicle loans: price, down payment, flat or reducing interest. */
function vehicle(d: { price: number; down: number; rate: number; years: number; fee: number; csv: string }) {
  return calcTool({
    fields: [
      { key: 'price', label: 'On-road price (₹)', type: 'number', default: d.price, min: 0 },
      { key: 'down', label: 'Down payment (₹)', type: 'number', default: d.down, min: 0 },
      { key: 'rate', label: 'Interest rate (% per year)', type: 'number', default: d.rate, min: 0, step: 0.05 },
      {
        key: 'type',
        label: 'Rate type',
        type: 'segmented',
        options: [
          { value: 'reducing', label: 'Reducing' },
          { value: 'flat', label: 'Flat' },
        ],
        default: 'reducing',
        hint: 'Dealers sometimes quote a flat rate, which costs nearly twice as much.',
      },
      { key: 'years', label: 'Tenure (years)', type: 'number', default: d.years, min: 0.5, max: 10, step: 0.5 },
      ...feeFields(d.fee),
    ],
    compute: (v): CalcResult => {
      const price = positive(v.price, 'the on-road price');
      const down = num(v.down, 'the down payment');
      need(down < price, 'The down payment covers the full price, so no loan is needed.');
      const rate = num(v.rate, 'the interest rate', 0, 100);
      const n = monthsOf(v.years);
      const loan = price - down;
      const flat = v.type === 'flat';
      const pay = flat ? (loan * (1 + (rate / 100) * (n / 12))) / n : emi(loan, rate, n);
      const real = flat ? solveApr(loan, pay, n) : rate;
      const rows = amortise(loan, real, n);
      const interest = pay * n - loan;
      const fee = feeOf(loan, v);
      return {
        results: [
          { label: 'Monthly EMI', value: inr(pay), big: true },
          { label: 'Loan amount', value: inr(loan), hint: `${pct((loan / price) * 100, 1)} of on-road price` },
          { label: 'Total interest', value: inr(interest) },
          { label: 'Processing fee + GST', value: inr(fee) },
          { label: 'Total cost of vehicle', value: inr(price + interest + fee) },
          ...(flat
            ? [{ label: 'Equivalent reducing rate', value: pct(real) }]
            : [{ label: 'Effective rate with fee', value: pct(solveApr(loan - fee, pay, n)) }]),
        ],
        note: flat
          ? `Flat interest is charged on the full loan for all ${n} months, so ${pct(rate)} flat works out to about ${pct(real)} on a reducing balance.`
          : 'Interest is charged monthly on the balance still owed (reducing balance).',
        element: loanChart(loan, interest, fee),
        table: { headers: YEAR_HEAD, rows: yearlyRows(rows), title: 'Year-by-year repayment', csvName: d.csv },
      };
    },
  });
}

const homeLoan = calcTool({
  fields: [
    { key: 'price', label: 'Property value (₹)', type: 'number', default: 6000000, min: 0 },
    { key: 'down', label: 'Down payment (₹)', type: 'number', default: 1500000, min: 0 },
    { key: 'rate', label: 'Interest rate (% per year)', type: 'number', default: 8.5, min: 0, step: 0.05 },
    { key: 'years', label: 'Tenure', type: 'range', min: 1, max: 30, default: 20, unit: ' yr' },
    ...feeFields(0.35),
    { key: 'income', label: 'Monthly take-home income (₹, optional)', type: 'number', min: 0 },
  ],
  compute: (v) => {
    const price = positive(v.price, 'the property value');
    const down = num(v.down, 'the down payment');
    need(down < price, 'The down payment covers the full price, so no loan is needed.');
    const rate = num(v.rate, 'the interest rate', 0, 100);
    const n = monthsOf(v.years);
    const loan = price - down;
    const pay = emi(loan, rate, n);
    const rows = amortise(loan, rate, n);
    const interest = pay * n - loan;
    const fee = feeOf(loan, v);
    const ltv = (loan / price) * 100;
    const cap = loan <= 30_00_000 ? 90 : loan <= 75_00_000 ? 80 : 75;
    const first = rows.slice(0, 12);
    const up = emi(loan, rate + 1, n);
    return {
      results: [
        { label: 'Monthly EMI', value: inr(pay), big: true },
        { label: 'Loan amount', value: inr(loan) },
        { label: 'Total interest', value: inr(interest) },
        { label: 'Total repayment', value: inr(loan + interest) },
        { label: 'Loan to value', value: pct(ltv, 1), hint: ltv > cap ? `Above the usual ${cap}% cap` : `Within the usual ${cap}% cap` },
        { label: 'First-year interest', value: inr(sum(first, (m) => m.interest)) },
        { label: 'EMI if the rate rises 1%', value: inr(up), hint: `${inr(up - pay)} more a month` },
        ...(Number.isFinite(v.income) && v.income > 0
          ? [{ label: 'EMI as share of income', value: pct((pay / v.income) * 100, 1), hint: pay / v.income > 0.5 ? 'Lenders may find this high' : 'Lenders often allow 40–50%' }]
          : []),
      ],
      note: `Processing fee with GST: ${inr(fee)}. RBI norms generally cap home loans at 90% of property value up to ₹30 lakh, 80% up to ₹75 lakh and 75% above that. Stamp duty and registration are extra.`,
      element: loanChart(loan, interest, fee),
      table: { headers: YEAR_HEAD, rows: yearlyRows(rows), title: 'Year-by-year repayment', csvName: 'home-loan-schedule.csv' },
    };
  },
});

const personalLoan = calcTool({
  fields: [
    { key: 'loan', label: 'Loan amount (₹)', type: 'number', default: 300000, min: 0 },
    { key: 'rate', label: 'Interest rate (% per year)', type: 'number', default: 13, min: 0, step: 0.1 },
    { key: 'months', label: 'Tenure', type: 'range', min: 6, max: 84, step: 1, default: 36, unit: ' months' },
    ...feeFields(2),
    { key: 'other', label: 'Insurance or other charges deducted (₹)', type: 'number', default: 0, min: 0 },
  ],
  compute: (v) => {
    const loan = positive(v.loan, 'the loan amount');
    const rate = num(v.rate, 'the interest rate', 0, 100);
    const n = v.months;
    const pay = emi(loan, rate, n);
    const fee = feeOf(loan, v) + num(v.other, 'the other charges');
    need(fee < loan, 'The fees are larger than the loan.');
    const interest = pay * n - loan;
    const tenures = [...new Set([12, 24, 36, 48, 60, n])].sort((a, b) => a - b);
    return {
      results: [
        { label: 'Monthly EMI', value: inr(pay), big: true },
        { label: 'Amount you receive', value: inr(loan - fee), hint: 'After fees' },
        { label: 'Total interest', value: inr(interest) },
        { label: 'Fees and charges', value: inr(fee) },
        { label: 'Effective yearly rate', value: pct(solveApr(loan - fee, pay, n)), hint: 'Including fees' },
        { label: 'Total cost of borrowing', value: inr(interest + fee) },
      ],
      note: 'The effective rate treats fees as money you never received, which makes it the fair number for comparing two loan offers.',
      element: loanChart(loan, interest, fee),
      table: {
        headers: ['Tenure', 'EMI', 'Total interest', 'Total repayment'],
        rows: tenures.map((t) => {
          const e = emi(loan, rate, t);
          return [durationText(t) + (t === n ? ' (selected)' : ''), inr(e), inr(e * t - loan), inr(e * t)];
        }),
        title: 'Compare tenures',
        csvName: 'personal-loan-tenures.csv',
      },
    };
  },
});

const educationLoan = calcTool({
  fields: [
    { key: 'loan', label: 'Total loan amount (₹)', type: 'number', default: 1000000, min: 0 },
    { key: 'rate', label: 'Interest rate (% per year)', type: 'number', default: 10, min: 0, step: 0.05 },
    { key: 'course', label: 'Course length (years)', type: 'number', default: 4, min: 0, step: 0.5 },
    { key: 'grace', label: 'Extra moratorium after course (months)', type: 'number', default: 12, min: 0, step: 1, hint: 'Usually 6 or 12 months.' },
    { key: 'years', label: 'Repayment tenure after moratorium (years)', type: 'number', default: 10, min: 1, max: 15 },
    {
      key: 'disb',
      label: 'Disbursement',
      type: 'select',
      options: [
        { value: 'yearly', label: 'Equal amount each course year' },
        { value: 'upfront', label: 'Full amount at the start' },
      ],
      default: 'yearly',
    },
    {
      key: 'mode',
      label: 'Interest during the moratorium',
      type: 'select',
      options: [
        { value: 'capital', label: 'Add to the loan (simple interest)' },
        { value: 'pay', label: 'I pay it every month' },
        { value: 'subsidy', label: 'Covered by an interest subsidy' },
      ],
      default: 'capital',
    },
  ],
  compute: (v) => {
    const loan = positive(v.loan, 'the loan amount');
    const rate = num(v.rate, 'the interest rate', 0, 100);
    const course = Math.round(num(v.course, 'the course length', 0, 10) * 12);
    const mor = course + Math.round(num(v.grace, 'the moratorium', 0, 36));
    const n = monthsOf(v.years);
    const parts = v.disb === 'yearly' ? Math.max(1, Math.ceil(course / 12)) : 1;
    let accrued = 0;
    for (let k = 0; k < parts; k++) accrued += (loan / parts) * (rate / 1200) * Math.max(0, mor - k * 12);
    const start = v.mode === 'capital' ? loan + accrued : loan;
    const pay = emi(start, rate, n);
    const rows = amortise(start, rate, n);
    const repayInterest = pay * n - start;
    const borne = v.mode === 'subsidy' ? 0 : accrued;
    const ifPaid = emi(loan, rate, n) * n + accrued;
    return {
      results: [
        { label: 'EMI after moratorium', value: inr(pay), big: true },
        { label: 'Repayment starts after', value: durationText(mor) },
        { label: 'Balance when EMIs start', value: inr(start) },
        { label: 'Moratorium interest', value: inr(accrued), hint: v.mode === 'subsidy' ? 'Paid by the subsidy' : v.mode === 'pay' ? 'Paid by you as it accrues' : 'Added to the loan' },
        { label: 'Total interest you pay', value: inr(borne + repayInterest) },
        { label: 'Total outgo', value: inr(loan + borne + repayInterest) },
        ...(v.mode === 'capital' ? [{ label: 'Saved by paying interest early', value: inr(pay * n - ifPaid) }] : []),
      ],
      note: 'Simple interest is used during the moratorium, which is common practice for education loans in India; some lenders compound it. Interest repaid can qualify for a deduction under section 80E for up to 8 years in the old tax regime.',
      element: loanChart(loan, borne + repayInterest),
      table: { headers: YEAR_HEAD, rows: yearlyRows(rows), title: 'Repayment after the moratorium', csvName: 'education-loan-schedule.csv' },
    };
  },
});

const prepayment = calcTool({
  fields: [
    { key: 'loan', label: 'Outstanding loan (₹)', type: 'number', default: 4000000, min: 0 },
    { key: 'rate', label: 'Interest rate (% per year)', type: 'number', default: 8.5, min: 0, step: 0.05 },
    { key: 'years', label: 'Remaining tenure (years)', type: 'number', default: 18, min: 0.5, step: 0.5 },
    { key: 'lump', label: 'One-time prepayment (₹)', type: 'number', default: 300000, min: 0 },
    { key: 'lumpAt', label: 'Paid with EMI number', type: 'number', default: 12, min: 1, step: 1 },
    { key: 'monthly', label: 'Extra every month (₹)', type: 'number', default: 0, min: 0 },
    { key: 'yearly', label: 'Extra once a year (₹)', type: 'number', default: 0, min: 0 },
    {
      key: 'mode',
      label: 'After prepaying',
      type: 'segmented',
      options: [
        { value: 'tenure', label: 'Shorten tenure' },
        { value: 'emi', label: 'Lower EMI' },
      ],
      default: 'tenure',
    },
    { key: 'charge', label: 'Prepayment charge (%)', type: 'number', default: 0, min: 0, step: 0.1, hint: 'Usually nil on floating-rate loans to individuals.' },
  ],
  compute: (v) => {
    const loan = positive(v.loan, 'the outstanding loan');
    const rate = num(v.rate, 'the interest rate', 0, 100);
    const n = monthsOf(v.years);
    const lump = num(v.lump, 'the one-time prepayment');
    const at = Math.round(num(v.lumpAt, 'the EMI number', 1, n));
    const mon = num(v.monthly, 'the monthly extra');
    const yr = num(v.yearly, 'the yearly extra');
    const chargePct = num(v.charge, 'the prepayment charge', 0, 100);
    need(lump + mon + yr > 0, 'Enter at least one prepayment amount to see the savings.');
    const extra = (k: number) => (k === at ? lump : 0) + mon + (k % 12 === 0 ? yr : 0);
    const base = amortise(loan, rate, n);
    const run = (mode: 'tenure' | 'emi') => amortise(loan, rate, n, { extra, mode });
    const cur = run(v.mode);
    const iBase = sum(base, (m) => m.interest);
    const iCur = sum(cur, (m) => m.interest);
    const paid = sum(cur, (m) => m.extra);
    const charge = (paid * chargePct) / 100;
    // The final instalment can be a small balancing amount, so read the one before it.
    const lastPay = cur[Math.max(0, cur.length - 2)].payment;
    const byYear = (rows: Month[]) => {
      const out = [loan];
      for (let k = 12; k < n + 12; k += 12) out.push(rows[Math.min(k, n) - 1]?.balance ?? 0);
      return out;
    };
    const other = run(v.mode === 'tenure' ? 'emi' : 'tenure');
    return {
      results: [
        { label: 'Interest saved', value: inr(iBase - iCur - charge), big: true, hint: charge ? 'After prepayment charge' : undefined },
        { label: 'Loan closes', value: cur.length < n ? `${durationText(n - cur.length)} early` : 'On the original date', hint: cur.length < n ? `In ${durationText(cur.length)} instead of ${durationText(n)}` : `After ${durationText(n)}` },
        { label: 'Current EMI', value: inr(emi(loan, rate, n)) },
        ...(v.mode === 'emi' ? [{ label: 'EMI near the end', value: inr(lastPay) }] : []),
        { label: 'Total prepaid', value: inr(paid) },
        { label: 'Interest without prepaying', value: inr(iBase) },
        { label: 'Interest with prepaying', value: inr(iCur) },
      ],
      note: `Choosing “${v.mode === 'tenure' ? 'Lower EMI' : 'Shorten tenure'}” instead would save ${inr(iBase - sum(other, (m) => m.interest) - (sum(other, (m) => m.extra) * chargePct) / 100)}. Prepayments are applied on the same day as that month’s EMI.`,
      element: h(
        'div',
        { class: 'tk-col' },
        lineChart('Loan balance', [
          { label: 'Without prepayment', color: COLORS.returns, values: byYear(base) },
          { label: 'With prepayment', color: COLORS.invested, values: byYear(cur) },
        ]),
        disclaimer(),
      ),
      table: { headers: YEAR_HEAD, rows: yearlyRows(cur), title: 'Schedule with prepayments', csvName: 'prepayment-schedule.csv' },
    };
  },
});

/** Highest loan under tiered loan-to-value caps. */
const tieredLoan = (value: number, growth = 1) =>
  Math.max(Math.min((value * 0.85) / growth, 2_50_000), Math.min((value * 0.8) / growth, 5_00_000), (value * 0.75) / growth);

const goldLoan = calcTool({
  fields: [
    { key: 'weight', label: 'Net gold weight (g)', type: 'number', default: 40, min: 0, step: 0.1, hint: 'Leave out stones and other metals.' },
    { key: 'karat', label: 'Purity', type: 'select', options: ['24', '22', '20', '18'].map((k) => ({ value: k, label: `${k} karat` })), default: '22' },
    { key: 'price', label: '22K gold price (₹ per gram)', type: 'number', default: 12000, min: 0, hint: 'Example price. Enter the rate your lender uses.' },
    {
      key: 'ltvMode',
      label: 'Loan-to-value limit',
      type: 'select',
      options: [
        { value: 'tier', label: 'Tiered: 85% / 80% / 75%' },
        { value: 'custom', label: 'Custom percentage' },
      ],
      default: 'tier',
    },
    { key: 'ltv', label: 'Custom LTV (%)', type: 'number', default: 75, min: 1, max: 100, showIf: (v) => v.ltvMode === 'custom' },
    { key: 'want', label: 'Loan needed (₹, blank = maximum)', type: 'number', min: 0 },
    { key: 'rate', label: 'Interest rate (% per year)', type: 'number', default: 11, min: 0, step: 0.1 },
    { key: 'months', label: 'Tenure', type: 'range', min: 1, max: 36, default: 12, unit: ' months' },
    {
      key: 'repay',
      label: 'Repayment',
      type: 'select',
      options: [
        { value: 'emi', label: 'Monthly EMI' },
        { value: 'interest', label: 'Interest monthly, principal at end' },
        { value: 'bullet', label: 'Everything at the end (bullet)' },
      ],
      default: 'emi',
    },
    { key: 'fee', label: 'Processing fee (%)', type: 'number', default: 0.5, min: 0, step: 0.1 },
  ],
  compute: (v) => {
    const w = positive(v.weight, 'the gold weight');
    const price = positive(v.price, 'the gold price');
    const value = w * price * (Number(v.karat) / 22);
    const rate = num(v.rate, 'the interest rate', 0, 100);
    const n: number = v.months;
    const i = rate / 1200;
    // For bullet loans the limit applies to the amount due at maturity, interest included.
    const bullet = v.repay === 'bullet';
    const growth = bullet ? Math.pow(1 + i, n) : 1;
    const max = v.ltvMode === 'custom' ? (value * positive(v.ltv, 'the LTV', 100)) / 100 / growth : tieredLoan(value, growth);
    const loan = Number.isFinite(v.want) && v.want > 0 ? v.want : max;
    need(loan <= max + 0.5, `This gold supports a loan of up to about ${inr(max)}. Lower the amount or add more gold.`);
    const fee = (loan * num(v.fee, 'the processing fee', 0, 100)) / 100;
    const mk = (kind: string) => {
      if (kind === 'interest') return { first: loan * i, last: loan * (1 + i), interest: loan * i * n };
      if (kind === 'bullet') return { first: 0, last: loan * Math.pow(1 + i, n), interest: loan * (Math.pow(1 + i, n) - 1) };
      const e = emi(loan, rate, n);
      return { first: e, last: e, interest: e * n - loan };
    };
    const r = mk(v.repay);
    const names: [string, string][] = [
      ['emi', 'Monthly EMI'],
      ['interest', 'Interest monthly'],
      ['bullet', 'Bullet'],
    ];
    return {
      results: [
        { label: 'Maximum loan', value: inr(max), big: true, hint: `${pct((max / value) * 100, 1)} of gold value${bullet ? ', leaving room for interest' : ''}` },
        { label: 'Value of your gold', value: inr(value), hint: `${fmt(w, 2)} g of ${v.karat}K` },
        { label: 'Loan used below', value: inr(loan) },
        v.repay === 'emi'
          ? { label: 'Monthly EMI', value: inr(r.first) }
          : { label: v.repay === 'interest' ? 'Monthly interest' : 'Payable at the end', value: inr(v.repay === 'interest' ? r.first : r.last) },
        { label: 'Total interest', value: inr(r.interest) },
        { label: 'Processing fee', value: inr(fee), hint: 'Before GST' },
        { label: 'Loan per gram', value: inr(loan / w) },
      ],
      note: `${bullet && n > 12 ? 'RBI rules cap bullet repayment at 12 months for personal (consumption) gold loans, so a longer term may not be offered. ' : ''}Tiered limits follow the RBI framework for consumption gold loans: 85% up to ₹2.5 lakh, 80% above that up to ₹5 lakh and 75% above ₹5 lakh. For bullet loans the limit is measured on the amount due at maturity, so the maximum loan is lower. Bullet interest is compounded monthly here. Confirm with your lender.`,
      element: disclaimer(),
      table: {
        headers: ['Repayment style', 'Regular payment', 'Final payment', 'Total interest'],
        rows: names.map(([k, label]) => {
          const x = mk(k);
          return [label, x.first ? inr(x.first) : 'None', inr(x.last), inr(x.interest)];
        }),
        title: 'Compare repayment styles',
        csvName: 'gold-loan-options.csv',
      },
    };
  },
});

export default tools({
  'emi-prepayment-calculator': prepayment,
  'gold-loan-calculator': goldLoan,
  'two-wheeler-loan-emi': vehicle({ price: 120000, down: 25000, rate: 11, years: 3, fee: 2, csv: 'two-wheeler-loan-schedule.csv' }),
  'car-loan-emi': vehicle({ price: 1200000, down: 250000, rate: 9, years: 5, fee: 0.5, csv: 'car-loan-schedule.csv' }),
  'home-loan-emi': homeLoan,
  'personal-loan-emi': personalLoan,
  'education-loan-emi': educationLoan,
});
