import type { ToolMount } from '../types';
import { h, stack, panel, setChildren, statGrid, notice, debounce, table, badge, downloadButton } from '../../lib/ui';
import { renderOptions, type OptionSpec } from '../../lib/options';
import { inr, disclaimer } from './_fin';
import {
  computeRegime,
  breakEvenDeductions,
  slabLabel,
  hraExemption,
  type IncomeInput,
  type RegimeCalc,
  type AgeGroup,
} from './_tax';

const profile: OptionSpec[] = [
  {
    key: 'age',
    label: 'Your age',
    type: 'segmented',
    options: [
      { value: 'below60', label: 'Below 60' },
      { value: 'senior', label: '60–79' },
      { value: 'super', label: '80+' },
    ],
    default: 'below60',
  },
  { key: 'salaried', label: 'Salaried / pensioner (standard deduction)', type: 'checkbox', default: true },
];

const income: OptionSpec[] = [
  { key: 'salary', label: 'Gross salary / pension (₹ per year)', type: 'number', default: 1500000, min: 0, step: 1000, hint: 'Include basic, HRA, allowances and bonus.' },
  { key: 'other', label: 'Other income (₹ per year)', type: 'number', default: 0, min: 0, step: 1000, hint: 'Interest, rent (net), freelance profit… taxed at slab rates.' },
];

const oldDed: OptionSpec[] = [
  { key: 'c80', label: '80C investments (max ₹1,50,000)', type: 'number', default: 150000, min: 0, hint: 'EPF, PPF, ELSS, life insurance, tuition fees, home-loan principal.' },
  { key: 'd80self', label: '80D health insurance – self & family', type: 'number', default: 25000, min: 0, hint: 'Max ₹25,000 (₹50,000 if you are 60+).' },
  { key: 'd80parents', label: '80D health insurance – parents', type: 'number', default: 0, min: 0 },
  { key: 'parentsSenior', label: 'Parents are 60+ (limit ₹50,000)', type: 'checkbox', default: false },
  { key: 'homeLoan', label: 'Home-loan interest, 24(b) (max ₹2,00,000)', type: 'number', default: 0, min: 0 },
  { key: 'nps1b', label: 'Own NPS, 80CCD(1B) (max ₹50,000)', type: 'number', default: 0, min: 0 },
  { key: 'otherDed', label: 'Other deductions (80E, 80G, 80TTA…)', type: 'number', default: 0, min: 0 },
  { key: 'profTax', label: 'Professional tax paid (max ₹2,500)', type: 'number', default: 2400, min: 0 },
];

const hraFields: OptionSpec[] = [
  { key: 'basic', label: 'Basic salary + DA (₹ per year)', type: 'number', default: 600000, min: 0, hint: 'Also used to cap employer NPS (14% new / 10% old).' },
  { key: 'hraReceived', label: 'HRA received (₹ per year)', type: 'number', default: 240000, min: 0 },
  { key: 'rent', label: 'Rent paid (₹ per year)', type: 'number', default: 240000, min: 0 },
  { key: 'metro', label: 'Living in Delhi, Mumbai, Kolkata, Chennai, Bengaluru, Hyderabad, Pune or Ahmedabad (50% of basic)', type: 'checkbox', default: false, hint: 'Bengaluru, Hyderabad, Pune and Ahmedabad count since 1 April 2026. For FY 2025-26, tick this only for the first four.' },
];

const both: OptionSpec[] = [
  { key: 'employerNps', label: "Employer's NPS contribution, 80CCD(2)", type: 'number', default: 0, min: 0, hint: 'Allowed in both regimes.' },
];

const mount: ToolMount = (root) => {
  const results = h('div', { class: 'tk-col' });
  const run = debounce(() => update(), 80);
  const forms = [profile, income, hraFields, oldDed, both].map((specs) => renderOptions(specs, run, { stack: true }));
  const values = () => Object.assign({}, ...forms.map((f) => f.values));

  function moneyCell(n: number, neg = false) {
    if (!n) return '—';
    return (neg ? '− ' : '') + inr(n);
  }

  function compareTable(nw: RegimeCalc, od: RegimeCalc) {
    const sumLines = (r: RegimeCalc, which: 'exemptions' | 'deductions') => r[which].reduce((s, l) => s + l.amount, 0);
    const rows: (string | number)[][] = [
      ['Gross total income', inr(nw.gross), inr(od.gross)],
      ['Standard deduction', moneyCell(nw.std, true), moneyCell(od.std, true)],
      ['Exemptions (HRA, professional tax, 24(b))', moneyCell(sumLines(nw, 'exemptions'), true), moneyCell(sumLines(od, 'exemptions'), true)],
      ['Chapter VI-A deductions', moneyCell(sumLines(nw, 'deductions'), true), moneyCell(sumLines(od, 'deductions'), true)],
      ['Taxable income', inr(nw.tax.taxable), inr(od.tax.taxable)],
      ['Tax on slabs', inr(nw.tax.slabTax), inr(od.tax.slabTax)],
      ['Rebate u/s 87A', moneyCell(nw.tax.rebate, true), moneyCell(od.tax.rebate, true)],
      ['Marginal relief on rebate', moneyCell(nw.tax.rebateRelief, true), moneyCell(od.tax.rebateRelief, true)],
      [`Surcharge`, nw.tax.surcharge ? `${inr(nw.tax.surcharge)} (${nw.tax.surchargeRate}%)` : '—', od.tax.surcharge ? `${inr(od.tax.surcharge)} (${od.tax.surchargeRate}%)` : '—'],
      ['Marginal relief on surcharge', moneyCell(nw.tax.surchargeRelief, true), moneyCell(od.tax.surchargeRelief, true)],
      ['Health & education cess (4%)', inr(nw.tax.cess), inr(od.tax.cess)],
      ['Total tax payable (rounded)', inr(nw.tax.totalRounded), inr(od.tax.totalRounded)],
      ['Effective tax rate (on gross)', rate(nw), rate(od)],
      ['Monthly tax (TDS estimate)', inr(nw.tax.totalRounded / 12), inr(od.tax.totalRounded / 12)],
      ['Monthly take-home after tax', inr((nw.gross - nw.tax.totalRounded) / 12), inr((od.gross - od.tax.totalRounded) / 12)],
    ];
    return rows;
  }
  const rate = (r: RegimeCalc) => (r.gross > 0 ? `${((r.tax.totalRounded / r.gross) * 100).toFixed(2)}%` : '—');

  function slabPanel(r: RegimeCalc, title: string) {
    const rows = r.tax.slabRows.map((s) => [slabLabel(s.slab), s.slab.rate ? `${s.slab.rate}%` : 'Nil', s.amount ? inr(s.amount) : '—', s.tax ? inr(s.tax) : '—']);
    rows.push(['Total', '', inr(r.tax.taxable), inr(r.tax.slabTax)]);
    return panel(title, table(['Income slab', 'Rate', 'Your income in slab', 'Tax'], rows));
  }

  function deductionTable(nw: RegimeCalc, od: RegimeCalc) {
    const lines = (r: RegimeCalc) => [...(r.std ? [{ label: 'Standard deduction', amount: r.std }] : []), ...r.exemptions, ...r.deductions];
    const a = lines(nw);
    const b = lines(od);
    const labels = [...new Set([...a.map((l) => l.label), ...b.map((l) => l.label)])];
    if (!labels.length) return h('p', { class: 'tk-hint', style: 'margin:0' }, 'No deductions claimed.');
    const amt = (list: { label: string; amount: number }[], l: string) => {
      const x = list.find((y) => y.label === l);
      return x ? inr(x.amount) : '—';
    };
    const rows = labels.map((l) => [l, amt(a, l), amt(b, l)]);
    rows.push(['Total', inr(nw.totalReductions), inr(od.totalReductions)]);
    return table(['Deduction / exemption', 'New regime', 'Old regime'], rows);
  }

  function update() {
    const v = values();
    const input: IncomeInput = {
      age: v.age as AgeGroup,
      salaried: !!v.salaried,
      salary: v.salary,
      other: v.other,
      basic: v.basic,
      hraReceived: v.hraReceived,
      rent: v.rent,
      metro: !!v.metro,
      profTax: v.profTax,
      c80: v.c80,
      d80self: v.d80self,
      d80parents: v.d80parents,
      parentsSenior: !!v.parentsSenior,
      homeLoan: v.homeLoan,
      nps1b: v.nps1b,
      otherDed: v.otherDed,
      employerNps: v.employerNps,
    };
    const gross = (Number(v.salary) || 0) + (Number(v.other) || 0);
    if (!(gross > 0)) {
      setChildren(results, notice('Enter your annual salary or other income to see the tax under both regimes.', 'info'));
      return;
    }
    const nw = computeRegime(input, 'new');
    const od = computeRegime(input, 'old');
    const a = nw.tax.totalRounded;
    const b = od.tax.totalRounded;
    const better = a < b ? 'new' : b < a ? 'old' : 'same';
    const saving = Math.abs(a - b);
    const be = breakEvenDeductions(input, nw.tax.total);
    const oldClaimed = od.totalReductions - od.std;
    const hra = input.salaried && input.basic > 0 ? hraExemption(input.basic, input.hraReceived, input.rent, input.metro) : null;

    const rec =
      better === 'same'
        ? notice('Both regimes give the same tax for these numbers.', 'info')
        : notice(
            h(
              'span',
              null,
              h('strong', null, `The ${better} regime saves you ${inr(saving)} a year`),
              ` (${inr(saving / 12)} a month). `,
              better === 'new'
                ? 'The new regime is the default: you don\'t need to do anything except not opt for the old one.'
                : 'To use the old regime, tell your employer at the start of the year and choose it when filing your return (salaried taxpayers can switch every year).',
            ),
            'success',
          );

    const csvRows = compareTable(nw, od);
    setChildren(
      results,
      statGrid([
        { label: 'New regime tax', value: inr(a), big: better === 'new', hint: `Taxable ${inr(nw.tax.taxable)}` },
        { label: 'Old regime tax', value: inr(b), big: better === 'old', hint: `Taxable ${inr(od.tax.taxable)}` },
        { label: 'You save', value: inr(saving), hint: better === 'same' ? 'No difference' : `with the ${better} regime` },
      ]),
      rec,
      be === null
        ? null
        : h(
            'p',
            { class: 'tk-hint', style: 'margin:0' },
            be === 0
              ? 'At this income the old regime is never more expensive than the new one.'
              : `Break-even: the old regime wins only if your exemptions and deductions (other than the standard deduction) exceed ${inr(be)}. You entered ${inr(oldClaimed)}.`,
          ),
      panel(
        { title: 'Side-by-side comparison', actions: [downloadButton('CSV', () => [['Item', 'New regime', 'Old regime'], ...csvRows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n'), 'income-tax-comparison.csv', 'text/csv')] },
        table(['', 'New regime', 'Old regime'], csvRows),
      ),
      slabPanel(nw, 'New regime slabs (FY 2026-27 and 2025-26)'),
      slabPanel(od, `Old regime slabs (${v.age === 'super' ? '80+' : v.age === 'senior' ? '60–79' : 'below 60'})`),
      panel('What reduced your taxable income', deductionTable(nw, od)),
      hra && input.hraReceived > 0
        ? panel(
            { title: 'HRA exemption (old regime)', actions: [badge(`Exempt ${inr(hra.exempt)}`, 'ok')] },
            table(['Rule', 'Amount'], [
              ['Actual HRA received', inr(hra.actual)],
              ['Rent paid − 10% of basic', inr(hra.rentMinus10)],
              [`${input.metro ? '50' : '40'}% of basic`, inr(hra.pctOfBasic)],
              ['Exemption (least of the three)', inr(hra.exempt)],
            ]),
          )
        : null,
      panel(
        'Rules used',
        h(
          'ul',
          { style: 'margin:0;padding-left:18px;color:var(--text-2);font-size:.88rem;line-height:1.6' },
          h('li', null, 'Rates are the same for FY 2025-26 and FY 2026-27. From 1 April 2026 the Income-tax Act 2025 applies: the new regime is section 202 and the rebate is section 156. The old numbers are shown because they are widely known.'),
          h('li', null, 'New regime (115BAC): 0–4L nil, 4–8L 5%, 8–12L 10%, 12–16L 15%, 16–20L 20%, 20–24L 25%, above 24L 30%. Standard deduction ₹75,000.'),
          h('li', null, 'Rebate u/s 87A: new regime up to ₹60,000 when taxable income ≤ ₹12,00,000, with marginal relief just above ₹12 lakh (tax never exceeds the income above ₹12 lakh). Old regime up to ₹12,500 when taxable income ≤ ₹5,00,000.'),
          h('li', null, 'Old regime: 0–2.5L nil (3L for 60–79, 5L for 80+), up to 5L 5%, 5–10L 20%, above 10L 30%. Standard deduction ₹50,000.'),
          h('li', null, 'Surcharge: 10% above ₹50L, 15% above ₹1Cr, 25% above ₹2Cr, 37% above ₹5Cr (new regime capped at 25%), with marginal relief. 4% health & education cess on tax + surcharge.'),
          h('li', null, 'Income rounded to the nearest ₹10 (sec. 288A) and tax rounded to the nearest ₹10 (sec. 288B).'),
          h('li', null, 'Not covered: capital gains and other special-rate income (STCG 111A, LTCG 112A, lottery), agricultural income, AMT, losses brought forward, and non-resident rules.'),
        ),
      ),
      disclaimer('Tax laws change; verify your final liability with the Income Tax Department (incometax.gov.in) or a chartered accountant (CA) before filing.'),
    );
  }

  const sections = h(
    'div',
    { class: 'tk-col' },
    panel('You', forms[0].el),
    panel('Income (FY 2026-27 or 2025-26)', forms[1].el),
    panel({ title: 'HRA (old regime)' }, forms[2].el),
    panel({ title: 'Deductions (old regime only)' }, forms[3].el),
    panel('Both regimes', forms[4].el),
  );
  root.append(stack(h('div', { class: 'tk-side' }, sections, h('div', { class: 'tk-col' }, panel('Your tax: new vs old regime', results)))));
  update();
};

export default mount;
