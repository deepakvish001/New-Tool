import type { ToolMount } from '../types';
import { h, notice } from '../../lib/ui';
import { calcTool } from '../../lib/factories';
import { inr, donut, COLORS, disclaimer, emi, loanFromEmi } from './_fin';
import { computeRegime, hraExemption, type IncomeInput } from './_tax';

const pos = (n: number) => Number.isFinite(n) && n > 0;
const nz = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);
const box = (...els: (HTMLElement | null)[]) => h('div', { class: 'tk-col' }, ...els);

// ---------------------------------------------------------------------------
const hra = calcTool({
  fields: [
    { key: 'basic', label: 'Basic salary (₹ per month)', type: 'number', default: 50000, min: 0 },
    { key: 'da', label: 'Dearness allowance counted for retirement (₹ per month)', type: 'number', default: 0, min: 0 },
    { key: 'hra', label: 'HRA received (₹ per month)', type: 'number', default: 20000, min: 0 },
    { key: 'rent', label: 'Rent paid (₹ per month)', type: 'number', default: 18000, min: 0 },
    { key: 'metro', label: 'Living in Delhi, Mumbai, Kolkata, Chennai, Bengaluru, Hyderabad, Pune or Ahmedabad', type: 'checkbox', default: false, hint: 'Bengaluru, Hyderabad, Pune and Ahmedabad count since 1 April 2026. For FY 2025-26, tick this only for the first four.' },
    { key: 'months', label: 'Months in rented house this year', type: 'range', min: 1, max: 12, default: 12, unit: ' months' },
  ],
  compute: (v) => {
    if (!pos(v.basic)) return { error: 'Enter your basic salary.' };
    const m = v.months;
    const basic = (nz(v.basic) + nz(v.da)) * m;
    const r = hraExemption(basic, nz(v.hra) * m, nz(v.rent) * m, !!v.metro);
    const taxable = nz(v.hra) * m - r.exempt;
    const which = r.exempt === r.actual ? 'actual HRA received' : r.exempt === r.rentMinus10 ? 'rent paid minus 10% of salary' : `${v.metro ? 50 : 40}% of salary`;
    return {
      results: [
        { label: `HRA exemption (${m} months)`, value: inr(r.exempt), big: true },
        { label: 'Taxable HRA', value: inr(taxable) },
        { label: 'Exemption per month', value: inr(r.exempt / m) },
      ],
      table: {
        title: 'The three limits (lowest one is exempt)',
        headers: ['Rule', `Amount for ${m} months`],
        rows: [
          ['Actual HRA received', inr(r.actual)],
          ['Rent paid − 10% of (basic + DA)', inr(r.rentMinus10)],
          [`${v.metro ? '50' : '40'}% of (basic + DA)`, inr(r.pctOfBasic)],
          ['Exempt HRA (least of the above)', inr(r.exempt)],
        ],
      },
      element: box(
        !v.rent ? h('div', { class: 'tk-hint' }, 'No rent paid means no HRA exemption: all HRA is taxable.') : null,
        disclaimer(`The limiting factor here is the ${which}. HRA exemption (section 10(13A) of the 1961 Act, Schedule III of the Income-tax Act 2025) is available only in the old tax regime. If your rent exceeds ₹1 lakh a year, your employer needs your landlord’s PAN.`),
      ),
      note: 'Exempt HRA = least of (1) actual HRA, (2) rent − 10% of basic + DA, (3) 50% of basic + DA in the eight cities named above or 40% elsewhere.',
    };
  },
});

// ---------------------------------------------------------------------------
const gratuity = calcTool({
  fields: [
    { key: 'salary', label: 'Last drawn basic + DA (₹ per month)', type: 'number', default: 60000, min: 0 },
    { key: 'years', label: 'Years of service', type: 'number', default: 8, min: 0, max: 60 },
    { key: 'months', label: 'Extra months', type: 'number', default: 7, min: 0, max: 11 },
    { key: 'covered', label: 'Employer is covered by the Payment of Gratuity Act', type: 'checkbox', default: true },
    { key: 'govt', label: 'Government employee (exempt limit ₹25 lakh)', type: 'checkbox', default: false },
  ],
  compute: (v) => {
    if (!pos(v.salary)) return { error: 'Enter your last drawn basic salary + DA.' };
    const y = Math.floor(nz(v.years));
    const mo = Math.floor(nz(v.months));
    const counted = v.covered ? y + (mo >= 6 ? 1 : 0) : y;
    const amount = v.covered ? (15 / 26) * v.salary * counted : (15 / 30) * v.salary * counted;
    const cap = v.govt ? 25_00_000 : 20_00_000;
    const exempt = Math.min(amount, cap);
    const eligible = y + mo / 12 >= 5 || (y === 4 && mo >= 8);
    return {
      results: [
        { label: 'Gratuity amount', value: inr(amount), big: true },
        { label: 'Years counted', value: String(counted), hint: v.covered ? (mo >= 6 ? 'part year of 6+ months rounded up' : 'part year under 6 months ignored') : 'completed years only' },
        { label: 'Tax-free part', value: inr(exempt) },
        { label: 'Taxable part', value: inr(amount - exempt) },
      ],
      element: box(
        !eligible
          ? notice('Gratuity is normally payable after 5 years of continuous service (about 4 years 240 days in many court rulings). It is paid earlier on death or disability. Under the new labour codes, fixed-term employees may qualify after 1 year.', 'warn')
          : null,
        disclaimer(`Tax exemption is limited to ₹${v.govt ? '25' : '20'} lakh over your lifetime (fully exempt for many government employees). Employers may pay more than the formula; check your policy.`),
      ),
      note: v.covered
        ? 'Covered employers: gratuity = 15 × last salary × years ÷ 26 (26 working days a month). A part year of 6 months or more counts as a full year.'
        : 'Employers not covered by the Act: gratuity = 15 × average salary × completed years ÷ 30.',
    };
  },
});

// ---------------------------------------------------------------------------
const salary = calcTool({
  fields: [
    { key: 'ctc', label: 'Annual CTC (₹)', type: 'number', default: 1200000, min: 0 },
    { key: 'basicPct', label: 'Basic salary (% of CTC)', type: 'range', min: 20, max: 70, default: 40, unit: '%' },
    { key: 'hraPct', label: 'HRA (% of basic)', type: 'range', min: 0, max: 50, default: 50, unit: '%' },
    {
      key: 'pf',
      label: 'Provident fund',
      type: 'select',
      options: [
        { value: 'full', label: '12% of basic (employee + employer)' },
        { value: 'capped', label: 'Capped at ₹3,000 a month each' },
        { value: 'none', label: 'No PF' },
      ],
      default: 'full',
      hint: '12% of the ₹25,000 wage ceiling is ₹3,000. Before 17 September 2026 the cap was ₹1,800.',
    },
    { key: 'grat', label: 'CTC includes gratuity (4.81% of basic)', type: 'checkbox', default: true },
    { key: 'pt', label: 'Professional tax (₹ per year)', type: 'number', default: 2400, min: 0, max: 2500 },
    { key: 'other', label: 'Other deductions (₹ per month)', type: 'number', default: 0, min: 0, hint: 'e.g. health insurance premium, meal card' },
    { key: 'regime', label: 'Tax regime', type: 'segmented', options: [{ value: 'new', label: 'New' }, { value: 'old', label: 'Old' }], default: 'new' },
    { key: 'rent', label: 'Rent paid (₹ per month)', type: 'number', default: 15000, min: 0, showIf: (v) => v.regime === 'old' },
    { key: 'metro', label: 'Living in Delhi, Mumbai, Kolkata, Chennai, Bengaluru, Hyderabad, Pune or Ahmedabad (50% HRA rule)', type: 'checkbox', default: false, showIf: (v) => v.regime === 'old' },
    { key: 'c80', label: 'Other 80C investments (₹ per year)', type: 'number', default: 50000, min: 0, showIf: (v) => v.regime === 'old', hint: 'Your PF is added automatically.' },
    { key: 'd80', label: '80D health insurance (₹ per year)', type: 'number', default: 0, min: 0, showIf: (v) => v.regime === 'old' },
  ],
  compute: (v) => {
    if (!pos(v.ctc)) return { error: 'Enter your annual CTC.' };
    const basic = (v.ctc * v.basicPct) / 100;
    const pfEach = v.pf === 'full' ? basic * 0.12 : v.pf === 'capped' ? Math.min(basic * 0.12, 3000 * 12) : 0;
    const grat = v.grat ? basic * 0.0481 : 0;
    const gross = v.ctc - pfEach - grat;
    if (gross < basic) return { error: 'Basic salary is too high for this CTC. Lower the basic %.' };
    const hraAmt = Math.min((basic * v.hraPct) / 100, gross - basic);
    const special = gross - basic - hraAmt;
    const pt = Math.min(nz(v.pt), 2500);
    const input: IncomeInput = {
      age: 'below60',
      salaried: true,
      salary: gross,
      other: 0,
      basic,
      hraReceived: hraAmt,
      rent: nz(v.rent) * 12,
      metro: !!v.metro,
      profTax: pt,
      c80: pfEach + nz(v.c80),
      d80self: nz(v.d80),
      d80parents: 0,
      parentsSenior: false,
      homeLoan: 0,
      nps1b: 0,
      otherDed: 0,
      employerNps: 0,
    };
    const tax = computeRegime(input, v.regime === 'old' ? 'old' : 'new').tax.totalRounded;
    const other = nz(v.other) * 12;
    const inHand = gross - pfEach - pt - tax - other;
    const row = (label: string, annual: number): (string | number)[] => [label, inr(annual), inr(annual / 12)];
    return {
      results: [
        { label: 'In-hand salary per month', value: inr(inHand / 12), big: true },
        { label: 'In-hand per year', value: inr(inHand) },
        { label: `Income tax (${v.regime} regime)`, value: inr(tax), hint: `${inr(tax / 12)} a month` },
        { label: 'Gross salary', value: inr(gross) },
      ],
      table: {
        title: 'Salary breakup',
        headers: ['Component', 'Per year', 'Per month'],
        rows: [
          row('Basic salary', basic),
          row('House rent allowance (HRA)', hraAmt),
          row('Special allowance', special),
          row('Gross salary', gross),
          row("Employer's PF (part of CTC)", pfEach),
          row('Gratuity (part of CTC)', grat),
          row('Cost to company (CTC)', v.ctc),
          row('− Employee PF', pfEach),
          row('− Professional tax', pt),
          row('− Income tax (incl. cess)', tax),
          row('− Other deductions', other),
          row('Take-home salary', inHand),
        ],
        csvName: 'salary-breakup.csv',
      },
      element: box(
        donut([
          { label: 'Take-home', value: inHand, color: COLORS.third },
          { label: 'Income tax', value: tax, color: '#ef4444' },
          { label: 'PF (yours + employer)', value: pfEach * 2, color: COLORS.invested },
          { label: 'Gratuity, PT & other', value: grat + pt + other, color: COLORS.returns },
        ]),
        disclaimer('Salary structures differ between employers. Tax uses the slabs and standard deduction of FY 2026-27, which are the same as for FY 2025-26; bonuses, perquisites and reimbursements are not modelled.'),
      ),
      note: 'Gross salary = CTC − employer PF − gratuity. In-hand = gross − your PF − professional tax − income tax − other deductions.',
    };
  },
});

// ---------------------------------------------------------------------------
const homeLoan = calcTool({
  fields: [
    { key: 'income', label: 'Your net monthly income (₹)', type: 'number', default: 100000, min: 0 },
    { key: 'co', label: "Co-applicant's net monthly income (₹)", type: 'number', default: 0, min: 0 },
    { key: 'emis', label: 'Existing EMIs (₹ per month)', type: 'number', default: 10000, min: 0 },
    { key: 'foir', label: 'Max share of income for EMIs (FOIR)', type: 'range', min: 30, max: 70, default: 50, unit: '%' },
    { key: 'rate', label: 'Interest rate (% per year)', type: 'number', default: 8.5, min: 0, max: 20, step: 0.05 },
    { key: 'years', label: 'Loan tenure', type: 'range', min: 5, max: 30, default: 20, unit: ' yr' },
    { key: 'value', label: 'Property value (₹, optional)', type: 'number', min: 0, placeholder: 'For the loan-to-value limit' },
  ],
  compute: (v) => {
    const income = nz(v.income) + nz(v.co);
    if (!(income > 0)) return { error: 'Enter your monthly income.' };
    const maxEmi = (income * v.foir) / 100 - nz(v.emis);
    if (maxEmi <= 0) return { error: 'Your existing EMIs already use up the allowed share of income. Reduce EMIs or add a co-applicant.' };
    const n = v.years * 12;
    const byIncome = loanFromEmi(maxEmi, v.rate, n);
    let ltvCap = Infinity;
    let ltvPct = 0;
    if (pos(v.value)) {
      ltvPct = v.value <= 30_00_000 ? 90 : v.value <= 75_00_000 ? 80 : 75;
      ltvCap = (v.value * ltvPct) / 100;
    }
    const loan = Math.min(byIncome, ltvCap);
    const actualEmi = emi(loan, v.rate, n);
    const totalPay = actualEmi * n;
    const rows = [10, 15, 20, 25, 30].map((y) => {
      const l = Math.min(loanFromEmi(maxEmi, v.rate, y * 12), ltvCap);
      return [`${y} years`, inr(l), inr(emi(l, v.rate, y * 12)), inr(emi(l, v.rate, y * 12) * y * 12 - l)];
    });
    return {
      results: [
        { label: 'Eligible loan amount', value: inr(loan), big: true },
        { label: 'EMI', value: inr(actualEmi), hint: `max allowed ${inr(maxEmi)}` },
        { label: 'Total interest', value: inr(totalPay - loan) },
        pos(v.value) ? { label: 'Your down payment', value: inr(Math.max(0, v.value - loan)), hint: `LTV limit ${ltvPct}%` } : { label: 'EMI per ₹1 lakh', value: inr(emi(100000, v.rate, n)) },
      ],
      table: { title: 'Eligibility by tenure', headers: ['Tenure', 'Eligible loan', 'EMI', 'Total interest'], rows, csvName: 'home-loan-eligibility.csv' },
      element: box(
        donut([
          { label: 'Principal', value: loan, color: COLORS.invested },
          { label: 'Interest', value: totalPay - loan, color: COLORS.returns },
        ]),
        loan < byIncome ? h('div', { class: 'tk-hint' }, `Limited by the RBI loan-to-value rule: banks lend at most ${ltvPct}% of a ${inr(v.value)} property.`) : null,
        disclaimer('Banks also look at your credit score, age, job stability and property papers. FOIR norms differ by lender (typically 40–60%).'),
      ),
      note: 'Max EMI = income × FOIR − existing EMIs. Loan = EMI × [1 − (1 + i)^−n] ÷ i, where i is the monthly rate and n the number of months. RBI LTV caps: 90% up to ₹30 lakh, 80% up to ₹75 lakh, 75% above.',
    };
  },
});

export default {
  'hra-calculator': hra,
  'gratuity-calculator': gratuity,
  'salary-in-hand-calculator': salary,
  'home-loan-eligibility': homeLoan,
} satisfies Record<string, ToolMount>;
