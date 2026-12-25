/** Investment comparisons and government savings schemes. */
import { calcTool, tools } from '../../lib/factories';
import { h, pct } from '../../lib/ui';
import { inr, donut, disclaimer, need, sipFutureValue, COLORS } from './_fin';
import { addMonths, durationText, isoToday, lineChart, niceDate, num, parseDate, positive } from './_indiafin-ui';

const growth = (invested: number, returns: number, extra = '') =>
  h(
    'div',
    { class: 'tk-col' },
    donut([
      { label: 'Invested', value: invested, color: COLORS.invested },
      { label: 'Interest', value: returns, color: COLORS.returns },
    ]),
    disclaimer(extra),
  );
const RATE_HINT = 'The government reviews this rate every quarter. Check the current one.';

const sipLump = calcTool({
  fields: [
    { key: 'sip', label: 'Monthly SIP (₹)', type: 'number', default: 10000, min: 0 },
    { key: 'years', label: 'Period', type: 'range', min: 1, max: 40, default: 10, unit: ' yr' },
    { key: 'rate', label: 'Expected return on SIP (% per year)', type: 'number', default: 12, step: 0.1 },
    { key: 'lrate', label: 'Expected return on lumpsum (% per year)', type: 'number', default: 12, step: 0.1 },
    { key: 'same', label: 'Invest the same total as a lumpsum', type: 'checkbox', default: true },
    { key: 'lump', label: 'Lumpsum amount (₹)', type: 'number', default: 500000, min: 0, showIf: (v) => !v.same },
  ],
  compute: (v) => {
    const sip = positive(v.sip, 'the monthly SIP');
    const r = num(v.rate, 'the SIP return', 0, 100);
    const lr = num(v.lrate, 'the lumpsum return', 0, 100);
    const years: number = v.years;
    const invested = sip * 12 * years;
    const lump = v.same ? invested : positive(v.lump, 'the lumpsum amount');
    const s: number[] = [0];
    const l: number[] = [lump];
    for (let y = 1; y <= years; y++) {
      s.push(sipFutureValue(sip, r, y * 12));
      l.push(lump * Math.pow(1 + lr / 100, y));
    }
    const S = s[years];
    const L = l[years];
    const eq = S / Math.pow(1 + lr / 100, years);
    return {
      results: [
        { label: S > L ? 'SIP ends ahead by' : 'Lumpsum ends ahead by', value: inr(Math.abs(S - L)), big: true },
        { label: 'SIP value', value: inr(S), hint: `Invested ${inr(invested)}` },
        { label: 'Lumpsum value', value: inr(L), hint: `Invested ${inr(lump)}` },
        { label: 'SIP gain', value: inr(S - invested) },
        { label: 'Lumpsum gain', value: inr(L - lump) },
        { label: 'Lumpsum that matches the SIP', value: inr(eq), hint: 'Invested today' },
      ],
      note: 'At the same steady return, the same total earns more as a lumpsum because all of it is invested from day one. Real markets move up and down, and a SIP spreads your buying price across those moves. SIP growth uses the yearly return divided by 12.',
      element: h(
        'div',
        { class: 'tk-col' },
        lineChart('Value over time', [
          { label: 'SIP', color: COLORS.invested, values: s },
          { label: 'Lumpsum', color: COLORS.returns, values: l },
        ]),
        disclaimer('Market returns are not guaranteed.'),
      ),
      table: {
        headers: ['Year', 'SIP invested', 'SIP value', 'Lumpsum value'],
        rows: s.slice(1).map((x, k) => [k + 1, inr(sip * 12 * (k + 1)), inr(x), inr(l[k + 1])]),
        title: 'Year by year',
        csvName: 'sip-vs-lumpsum.csv',
      },
    };
  },
});

const sipFd = calcTool({
  fields: [
    { key: 'amt', label: 'Monthly investment (₹)', type: 'number', default: 10000, min: 0 },
    { key: 'years', label: 'Period', type: 'range', min: 1, max: 30, default: 10, unit: ' yr' },
    { key: 'sip', label: 'Expected SIP return (% per year)', type: 'number', default: 12, step: 0.1 },
    { key: 'fd', label: 'Bank deposit rate (% per year)', type: 'number', default: 6.75, step: 0.05 },
    { key: 'slab', label: 'Your income tax slab', type: 'select', options: ['0', '5', '10', '15', '20', '25', '30'].map((x) => ({ value: x, label: `${x}%` })), default: '20' },
    { key: 'ltcg', label: 'Equity LTCG tax (%)', type: 'number', default: 12.5, min: 0, step: 0.5 },
    { key: 'exempt', label: 'LTCG exemption (₹)', type: 'number', default: 125000, min: 0 },
    { key: 'infl', label: 'Inflation (% per year)', type: 'number', default: 5, min: 0, step: 0.1 },
  ],
  compute: (v) => {
    const a = positive(v.amt, 'the monthly investment');
    const years: number = v.years;
    const sr = num(v.sip, 'the SIP return', 0, 100);
    const fr = num(v.fd, 'the deposit rate', 0, 100);
    const slab = (Number(v.slab) / 100) * 1.04;
    const lt = (num(v.ltcg, 'the LTCG tax', 0, 100) / 100) * 1.04;
    const ex = num(v.exempt, 'the LTCG exemption');
    const infl = num(v.infl, 'inflation', 0, 100) / 100;
    // Deposits compound quarterly; convert to the matching monthly rate.
    const fv = (rate: number, n: number) => {
      const m = Math.pow(1 + rate / 400, 1 / 3) - 1;
      return m === 0 ? a * n : a * ((Math.pow(1 + m, n) - 1) / m) * (1 + m);
    };
    const rows: (string | number)[][] = [];
    const S = [0];
    const F = [0];
    for (let y = 1; y <= years; y++) {
      const put = a * 12 * y;
      const g = sipFutureValue(a, sr, y * 12);
      const net = g - Math.max(0, g - put - ex) * lt;
      const f = fv(fr, y * 12);
      const fn = fv(fr * (1 - slab), y * 12);
      S.push(net);
      F.push(fn);
      rows.push([y, inr(put), inr(g), inr(net), inr(f), inr(fn)]);
    }
    const put = a * 12 * years;
    const s = S[years];
    const f = F[years];
    return {
      results: [
        { label: s >= f ? 'SIP ahead after tax by' : 'Deposit ahead after tax by', value: inr(Math.abs(s - f)), big: true },
        { label: 'SIP after tax', value: inr(s) },
        { label: 'Deposit after tax', value: inr(f) },
        { label: 'Total invested', value: inr(put) },
        { label: 'SIP in today’s money', value: inr(s / Math.pow(1 + infl, years)) },
        { label: 'Deposit in today’s money', value: inr(f / Math.pow(1 + infl, years)) },
        { label: 'Deposit rate after tax', value: pct(fr * (1 - slab)), hint: fr * (1 - slab) < infl * 100 ? 'Below inflation' : 'Above inflation' },
      ],
      note: 'Deposit interest compounds quarterly and is taxed every year at your slab. SIP gains are taxed once at the end after the yearly exemption; units held for under 12 months would be taxed at the higher short-term rate. Both taxes include 4% cess.',
      element: h(
        'div',
        { class: 'tk-col' },
        lineChart('Value after tax', [
          { label: 'SIP', color: COLORS.invested, values: S },
          { label: 'Deposit', color: COLORS.returns, values: F },
        ]),
        disclaimer('Deposit returns are fixed while mutual fund returns can be negative.'),
      ),
      table: { headers: ['Year', 'Invested', 'SIP value', 'SIP after tax', 'Deposit value', 'Deposit after tax'], rows, title: 'Year by year', csvName: 'sip-vs-fd.csv' },
    };
  },
});

const mis = calcTool({
  fields: [
    { key: 'type', label: 'Account type', type: 'segmented', options: [{ value: 'single', label: 'Single' }, { value: 'joint', label: 'Joint' }], default: 'single' },
    { key: 'amt', label: 'Deposit (₹)', type: 'number', default: 500000, min: 1000, step: 1000 },
    { key: 'rate', label: 'Interest rate (% per year)', type: 'number', default: 7.4, step: 0.1, hint: RATE_HINT },
    { key: 'start', label: 'Opening date', type: 'date', default: isoToday() },
  ],
  compute: (v) => {
    const a = num(v.amt, 'the deposit', 1000);
    const max = v.type === 'joint' ? 15_00_000 : 9_00_000;
    need(a <= max, `The limit for a ${v.type} account is ${inr(max)}.`);
    need(a % 1000 === 0, 'Deposits must be in multiples of ₹1,000.');
    const r = num(v.rate, 'the interest rate', 0, 30);
    const d = parseDate(v.start, 'opening date');
    const m = Math.round((a * r) / 1200);
    return {
      results: [
        { label: 'Monthly income', value: inr(m), big: true },
        { label: 'Income per year', value: inr(m * 12) },
        { label: 'Total interest in 5 years', value: inr(m * 60) },
        { label: 'Deposit returned on', value: niceDate(addMonths(d, 60)), hint: inr(a) },
      ],
      note: 'Interest is paid monthly and does not compound. It is taxable and has no 80C benefit. Limits used: ₹9 lakh single, ₹15 lakh joint.',
      element: growth(a, m * 60),
      table: {
        headers: ['Closed after', 'Deduction', 'Deposit you get back'],
        rows: [
          ['Under 1 year', 'Not allowed', '—'],
          ['1 to 3 years', `2% (${inr(a * 0.02)})`, inr(a * 0.98)],
          ['3 to 5 years', `1% (${inr(a * 0.01)})`, inr(a * 0.99)],
          ['5 years', 'None', inr(a)],
        ],
        title: 'Early closure',
        csvName: 'mis-early-closure.csv',
      },
    };
  },
});

const nsc = calcTool({
  fields: [
    { key: 'amt', label: 'Investment (₹)', type: 'number', default: 100000, min: 1000, step: 100 },
    { key: 'rate', label: 'Interest rate (% per year)', type: 'number', default: 7.7, step: 0.1, hint: RATE_HINT },
    { key: 'start', label: 'Purchase date', type: 'date', default: isoToday() },
    { key: 'slab', label: 'Tax slab for 80C estimate', type: 'select', options: ['0', '5', '20', '30'].map((x) => ({ value: x, label: `${x}%` })), default: '20' },
  ],
  compute: (v) => {
    const a = num(v.amt, 'the investment', 1000);
    need(a % 100 === 0, 'NSC is bought in multiples of ₹100, starting at ₹1,000.');
    const r = num(v.rate, 'the interest rate', 0, 30) / 100;
    const d = parseDate(v.start, 'purchase date');
    const rows: (string | number)[][] = [];
    let bal = a;
    for (let y = 1; y <= 5; y++) {
      const i = bal * r;
      bal += i;
      rows.push([y, inr(i), inr(bal), y < 5 ? 'Counts as reinvested (80C)' : 'Taxable, not reinvested']);
    }
    const save = Math.min(a, 1_50_000) * (Number(v.slab) / 100) * 1.04;
    return {
      results: [
        { label: 'Maturity value', value: inr(bal), big: true },
        { label: 'Interest earned', value: inr(bal - a) },
        { label: 'Matures on', value: niceDate(addMonths(d, 60)) },
        { label: 'First-year tax saving', value: inr(save), hint: 'Old regime, within the ₹1.5 lakh 80C limit' },
      ],
      note: 'NSC runs for 5 years. Interest compounds once a year and is paid at maturity. No TDS is deducted, but the interest is taxable. Section 80C of the 1961 Act is section 123 in the Income-tax Act 2025.',
      element: growth(a, bal - a),
      table: { headers: ['Year', 'Interest accrued', 'Value at year end', 'Tax treatment'], rows, title: 'Yearly accrual', csvName: 'nsc-interest.csv' },
    };
  },
});

const KVP_MONTHS: Record<string, number> = { '7.5': 115, '7.2': 120, '7': 123, '6.9': 124 };
const kvp = calcTool({
  fields: [
    { key: 'amt', label: 'Investment (₹)', type: 'number', default: 100000, min: 1000, step: 100 },
    { key: 'rate', label: 'Interest rate (% per year)', type: 'number', default: 7.5, min: 0.1, step: 0.1, hint: RATE_HINT },
    { key: 'start', label: 'Purchase date', type: 'date', default: isoToday() },
  ],
  compute: (v) => {
    const a = num(v.amt, 'the investment', 1000);
    need(a % 100 === 0, 'KVP is bought in multiples of ₹100, starting at ₹1,000.');
    const r = num(v.rate, 'the interest rate', 1, 30);
    const d = parseDate(v.start, 'purchase date');
    const months = KVP_MONTHS[String(r)] ?? Math.round((Math.log(2) / Math.log(1 + r / 100)) * 12);
    const rows: (string | number)[][] = [];
    for (let m = 30; m < months; m += 6) rows.push([durationText(m), niceDate(addMonths(d, m)), inr(a * Math.pow(1 + r / 100, m / 12))]);
    rows.push([`${durationText(months)} (maturity)`, niceDate(addMonths(d, months)), inr(a * 2)]);
    return {
      results: [
        { label: 'Maturity value', value: inr(a * 2), big: true },
        { label: 'Doubles in', value: `${months} months`, hint: durationText(months) },
        { label: 'Matures on', value: niceDate(addMonths(d, months)) },
        { label: 'Earliest encashment', value: niceDate(addMonths(d, 30)), hint: 'After 2 years 6 months' },
      ],
      note: 'KVP doubles your money over a period fixed on the purchase date. Interest compounds yearly and is taxable, with no 80C benefit. Early encashment values are estimates; the post office uses its own published table.',
      element: growth(a, a),
      table: { headers: ['Held for', 'Date', 'Approximate value'], rows, title: 'Value if encashed early', csvName: 'kvp-values.csv' },
    };
  },
});

const scss = calcTool({
  fields: [
    { key: 'amt', label: 'Deposit (₹)', type: 'number', default: 1500000, min: 1000, step: 1000 },
    { key: 'rate', label: 'Interest rate (% per year)', type: 'number', default: 8.2, step: 0.1, hint: RATE_HINT },
    { key: 'start', label: 'Opening date', type: 'date', default: isoToday() },
    { key: 'limit', label: 'TDS threshold for seniors (₹ per year)', type: 'number', default: 100000, min: 0 },
  ],
  compute: (v) => {
    const a = num(v.amt, 'the deposit', 1000, 30_00_000);
    need(a % 1000 === 0, 'Deposits must be in multiples of ₹1,000.');
    const r = num(v.rate, 'the interest rate', 0, 30);
    const d = parseDate(v.start, 'opening date');
    const lim = num(v.limit, 'the TDS threshold');
    const q = Math.round((a * r) / 400);
    return {
      results: [
        { label: 'Income every quarter', value: inr(q), big: true },
        { label: 'Monthly average', value: inr(q / 3) },
        { label: 'Income per year', value: inr(q * 4) },
        { label: 'Total interest in 5 years', value: inr(q * 20) },
        { label: 'Matures on', value: niceDate(addMonths(d, 60)), hint: 'Can be extended by 3 years at a time' },
        { label: 'TDS at 10%', value: q * 4 > lim ? inr(q * 0.4) + ' a year' : 'Not expected', hint: 'On this deposit alone' },
      ],
      note: 'For people aged 60 or more (55 or 50 for some retirees). The limit is ₹30 lakh across all SCSS accounts. Interest is paid on the first working day of April, July, October and January, so the first payout covers only the days since opening.',
      element: growth(a, q * 20),
      table: {
        headers: ['Closed after', 'Deduction', 'Deposit you get back'],
        rows: [
          ['Under 1 year', 'Interest already paid is recovered', `${inr(a)} less interest paid`],
          ['1 to 2 years', `1.5% (${inr(a * 0.015)})`, inr(a * 0.985)],
          ['2 to 5 years', `1% (${inr(a * 0.01)})`, inr(a * 0.99)],
          ['5 years', 'None', inr(a)],
        ],
        title: 'Early closure',
        csvName: 'scss-early-closure.csv',
      },
    };
  },
});

/** Monthly contribution by joining age (18-40) for guaranteed pensions of 1,000 to 5,000 a month. */
const APY: number[][] = [
  [42, 84, 126, 168, 210], [46, 92, 138, 183, 228], [50, 100, 150, 198, 248], [54, 108, 162, 215, 269], [59, 117, 177, 234, 292],
  [64, 127, 192, 254, 318], [70, 139, 208, 277, 346], [76, 151, 226, 301, 376], [82, 164, 246, 327, 409], [90, 178, 268, 356, 446],
  [97, 194, 292, 388, 485], [106, 212, 318, 423, 529], [116, 231, 347, 462, 577], [126, 252, 379, 504, 630], [138, 276, 414, 551, 689],
  [151, 302, 453, 602, 752], [165, 330, 495, 659, 824], [181, 362, 543, 722, 902], [198, 396, 594, 792, 990], [218, 436, 654, 870, 1087],
  [240, 480, 720, 957, 1196], [264, 528, 792, 1054, 1318], [291, 582, 873, 1164, 1454],
];
const apy = calcTool({
  fields: [
    { key: 'age', label: 'Age when joining', type: 'range', min: 18, max: 40, default: 28, unit: ' yr' },
    { key: 'pension', label: 'Monthly pension from age 60', type: 'select', options: [1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: inr(n * 1000) })), default: '5' },
    { key: 'own', label: 'Monthly contribution override (₹)', type: 'number', min: 0, hint: 'Leave blank to use the scheme table.' },
  ],
  compute: (v) => {
    const age: number = v.age;
    const p = Number(v.pension);
    const row = APY[age - 18];
    const m = Number.isFinite(v.own) && v.own > 0 ? v.own : row[p - 1];
    const months = (60 - age) * 12;
    const corpus = p * 1_70_000;
    return {
      results: [
        { label: 'Monthly contribution', value: inr(m), big: true },
        { label: 'Contribution period', value: `${60 - age} years`, hint: `${months} payments` },
        { label: 'Total you pay', value: inr(m * months) },
        { label: 'Pension from age 60', value: `${inr(p * 1000)} a month` },
        { label: 'Corpus for the nominee', value: inr(corpus), hint: 'Indicative' },
        { label: 'Quarterly instalment', value: `about ${inr(m * 2.98)}` },
        { label: 'Half-yearly instalment', value: `about ${inr(m * 5.9)}` },
      ],
      note: 'The pension is guaranteed by the Government of India and continues to the spouse for life after the subscriber dies. New accounts are not open to people who are or have been income-tax payers. Check the contribution with your bank before joining.',
      element: disclaimer(),
      table: {
        headers: ['Joining age', '₹1,000', '₹2,000', '₹3,000', '₹4,000', '₹5,000'],
        rows: APY.map((r, i) => [i + 18 + (i + 18 === age ? ' (you)' : ''), ...r.map((x) => inr(x))]),
        title: 'Monthly contribution table',
        csvName: 'atal-pension-contributions.csv',
      },
    };
  },
});

export default tools({
  'sip-vs-lumpsum-calculator': sipLump,
  'sip-vs-fd-calculator': sipFd,
  'post-office-mis-calculator': mis,
  'nsc-calculator': nsc,
  'kisan-vikas-patra-calculator': kvp,
  'scss-calculator': scss,
  'atal-pension-calculator': apy,
});
