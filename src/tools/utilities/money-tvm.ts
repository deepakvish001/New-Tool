/** Time value of money, loans, housing, debt and pay calculators. */
import { calcTool, type OptionSpec } from '../../lib/factories';
import { fmt, pct } from '../../lib/ui';
import { currencyField, cur, isNum, dataTable, xyChart, donutChart, col, pmt, monthsToText, todayISO, parseISODate } from './_kit';
import { daysBetween } from './_time';
import { rowTool, num, bad } from './_money-ui';

const COMP = [
  { value: '1', label: 'Yearly' },
  { value: '2', label: 'Half-yearly' },
  { value: '4', label: 'Quarterly' },
  { value: '12', label: 'Monthly' },
  { value: '365', label: 'Daily' },
];

/** All sign changes of f on a rate grid, refined by bisection. */
function roots(f: (r: number) => number): number[] {
  const grid: number[] = [];
  for (let r = -0.99; r < 1; r += 0.01) grid.push(r);
  for (let r = 1; r <= 1000; r *= 1.15) grid.push(r);
  const out: number[] = [];
  for (let i = 1; i < grid.length; i++) {
    let a = grid[i - 1];
    let b = grid[i];
    let fa = f(a);
    const fb = f(b);
    if (!Number.isFinite(fa) || !Number.isFinite(fb)) continue;
    if (fb === 0) {
      out.push(b);
      continue;
    }
    if (fa === 0 || fa * fb > 0) continue;
    for (let k = 0; k < 100; k++) {
      const m = (a + b) / 2;
      const fm = f(m);
      if (fm === 0) {
        a = b = m;
        break;
      }
      if (fa < 0 === fm < 0) {
        a = m;
        fa = fm;
      } else b = m;
    }
    out.push((a + b) / 2);
  }
  return out;
}

// ---------------------------------------------------------------------------
const irr = rowTool({
  rowsTitle: 'Cash flows (one per period)',
  addLabel: 'Add period',
  min: 2,
  fields: [
    currencyField('INR'),
    { key: 'per', label: 'Each period is a', type: 'select', options: [{ value: '1', label: 'Year' }, { value: '2', label: 'Half-year' }, { value: '4', label: 'Quarter' }, { value: '12', label: 'Month' }], default: '1' },
  ],
  cols: [{ key: 'cf', label: 'Cash flow (minus = money out)', type: 'number' }],
  initial: [-100000, 20000, 30000, 35000, 40000, 25000].map((cf) => ({ cf })),
  blank: () => ({ cf: NaN }),
  compute: (rows, v) => {
    const cf = rows.map((r) => num(r.cf));
    if (!cf.some((x) => x < 0) || !cf.some((x) => x > 0)) return bad('IRR needs at least one negative amount (money you put in) and one positive amount (money you get back).');
    const npv = (r: number) => cf.reduce((a, x, i) => a + x / Math.pow(1 + r, i), 0);
    const all = roots(npv);
    if (!all.length) return bad('No internal rate of return exists for these cash flows.');
    const r = all.reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a));
    const f = Number(v.per);
    const inn = -cf.filter((x) => x < 0).reduce((a, b) => a + b, 0);
    const back = cf.filter((x) => x > 0).reduce((a, b) => a + b, 0);
    let run = 0;
    return {
      results: [
        { label: f === 1 ? 'IRR per year' : 'IRR per period', value: pct(r * 100, 3), big: true },
        ...(f > 1 ? [{ label: 'Effective annual IRR', value: pct((Math.pow(1 + r, f) - 1) * 100, 3) }] : []),
        { label: 'Money put in', value: cur(inn, v.currency) },
        { label: 'Money received', value: cur(back, v.currency) },
        { label: 'Net gain', value: cur(back - inn, v.currency), hint: `${fmt(back / inn, 2)}× multiple` },
      ],
      note:
        all.length > 1
          ? `These cash flows change sign more than once, so there are ${all.length} valid IRRs: ${all.map((x) => pct(x * 100, 2)).join(', ')}. NPV is a safer measure here.`
          : 'IRR is the discount rate at which the net present value of all cash flows is zero. The first row is period 0.',
      elements: [
        dataTable(['Period', 'Cash flow', 'Present value at the IRR', 'Running total'], cf.map((x, i) => [i, cur(x, v.currency), cur(x / Math.pow(1 + r, i), v.currency), cur((run += x), v.currency)]), { title: 'Cash flow table', csvName: 'irr.csv' }),
      ],
    };
  },
});

// ---------------------------------------------------------------------------
const xirr = rowTool({
  rowsTitle: 'Transactions',
  addLabel: 'Add transaction',
  min: 2,
  store: 'money-xirr',
  fields: [currencyField('INR')],
  cols: [
    { key: 'date', label: 'Date', type: 'date' },
    { key: 'amt', label: 'Amount (minus = invested)', type: 'number' },
  ],
  initial: () => [
    { date: todayISO(-730), amt: -50000 },
    { date: todayISO(-540), amt: -25000 },
    { date: todayISO(-365), amt: -25000 },
    { date: todayISO(-120), amt: 10000 },
    { date: todayISO(), amt: 112000 },
  ],
  blank: () => ({ date: todayISO(), amt: NaN }),
  compute: (rows, v) => {
    const c = v.currency;
    const list = rows
      .filter((r) => isNum(r.amt) && r.amt !== 0)
      .map((r) => ({ d: parseISODate(r.date), amt: r.amt as number }));
    if (list.some((x) => !x.d)) return bad('Every transaction needs a valid date.');
    if (!list.some((x) => x.amt < 0) || !list.some((x) => x.amt > 0)) return bad('Enter investments as negative amounts and withdrawals or the current value as a positive amount.');
    const tx = (list as { d: Date; amt: number }[]).sort((a, b) => a.d.getTime() - b.d.getTime());
    const t = tx.map((x) => daysBetween(tx[0].d, x.d) / 365);
    if (t[t.length - 1] === 0) return bad('The transactions need at least two different dates.');
    const all = roots((r) => tx.reduce((a, x, i) => a + x.amt / Math.pow(1 + r, t[i]), 0));
    if (!all.length) return bad('No XIRR could be found for these transactions. Check the signs and dates.');
    const r = all.reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a));
    const inn = -tx.filter((x) => x.amt < 0).reduce((a, x) => a + x.amt, 0);
    const back = tx.filter((x) => x.amt > 0).reduce((a, x) => a + x.amt, 0);
    return {
      results: [
        { label: 'XIRR (per year)', value: pct(r * 100, 2), big: true },
        { label: 'Total invested', value: cur(inn, c) },
        { label: 'Received + current value', value: cur(back, c) },
        { label: 'Gain', value: cur(back - inn, c), hint: `${fmt((back / inn - 1) * 100)}% absolute return` },
        { label: 'Period', value: monthsToText(Math.round(t[t.length - 1] * 12)) },
      ],
      note: `Calculated like the XIRR function in Excel and Google Sheets, with a 365-day year.${t[t.length - 1] < 1 ? ' The period is shorter than a year, so the yearly rate is stretched and can look extreme.' : ''}${all.length > 1 ? ` More than one rate fits: ${all.map((x) => pct(x * 100)).join(', ')}.` : ''}`,
    };
  },
});

// ---------------------------------------------------------------------------
const npv = rowTool({
  rowsTitle: 'Expected cash flows',
  addLabel: 'Add year',
  fields: [
    currencyField('INR'),
    { key: 'init', label: 'Initial investment', type: 'number', default: 500000, min: 0 },
    { key: 'rate', label: 'Discount rate (% per year)', type: 'number', default: 10, step: 0.5 },
  ],
  cols: [{ key: 'cf', label: 'Cash flow at the end of the year', type: 'number' }],
  initial: [120000, 150000, 160000, 160000, 140000].map((cf) => ({ cf })),
  blank: () => ({ cf: NaN }),
  compute: (rows, v) => {
    const c = v.currency;
    if (!(v.init >= 0)) return bad('Enter the initial investment as a positive number.');
    if (!(v.rate > -100)) return bad('Enter a discount rate.');
    const cf = rows.map((r) => num(r.cf));
    const at = (r: number) => cf.reduce((a, x, i) => a + x / Math.pow(1 + r, i + 1), -v.init);
    const r = v.rate / 100;
    const val = at(r);
    const ir = roots(at)[0];
    let run = -v.init;
    let pay = NaN;
    const table = cf.map((x, i) => {
      const pv = x / Math.pow(1 + r, i + 1);
      const before = run;
      run += pv;
      if (!isNum(pay) && before < 0 && run >= 0) pay = i + -before / pv;
      return [i + 1, cur(x, c), fmt(1 / Math.pow(1 + r, i + 1), 4), cur(pv, c), cur(run, c)];
    });
    return {
      results: [
        { label: 'Net present value', value: cur(val, c), big: true, hint: val >= 0 ? 'worth more than it costs at this rate' : 'does not earn the discount rate' },
        { label: 'Present value of inflows', value: cur(val + v.init, c) },
        { label: 'Profitability index', value: v.init ? fmt((val + v.init) / v.init, 3) : '—' },
        { label: 'IRR', value: ir === undefined ? '—' : pct(ir * 100) },
        { label: 'Discounted payback', value: isNum(pay) ? `${fmt(pay, 1)} years` : 'Not reached' },
      ],
      elements: [
        xyChart({ labels: [0, 2, 4, 6, 8, 10, 12, 15, 20, 25, 30].map((x) => x + '%'), series: [{ name: 'NPV at each discount rate', values: [0, 2, 4, 6, 8, 10, 12, 15, 20, 25, 30].map((x) => at(x / 100)) }], type: 'line', title: 'How NPV changes with the discount rate' }),
        dataTable(['Year', 'Cash flow', 'Discount factor', 'Present value', 'Running NPV'], table, { title: 'Year by year', csvName: 'npv.csv' }),
      ],
      note: 'NPV = −initial investment + Σ cash flow ÷ (1 + rate)^year.',
    };
  },
});

// ---------------------------------------------------------------------------
const timing: OptionSpec = { key: 'due', label: 'Payments at the', type: 'segmented', options: [{ value: 'end', label: 'End' }, { value: 'begin', label: 'Start' }], default: 'end' };
const annF = (i: number, n: number, due: boolean) => (i === 0 ? n : ((1 - Math.pow(1 + i, -n)) / i) * (due ? 1 + i : 1)); // PV factor
const fvF = (i: number, n: number, due: boolean) => (i === 0 ? n : ((Math.pow(1 + i, n) - 1) / i) * (due ? 1 + i : 1));

const presentValue = calcTool({
  fields: [
    currencyField('INR'),
    { key: 'fv', label: 'Future amount', type: 'number', default: 1000000, min: 0 },
    { key: 'pay', label: 'Regular payment per period (optional)', type: 'number', default: 0 },
    { key: 'rate', label: 'Interest rate (% per year)', type: 'number', default: 8, step: 0.1 },
    { key: 'years', label: 'Years', type: 'number', default: 10, min: 0 },
    { key: 'comp', label: 'Compounding / payment period', type: 'select', options: COMP, default: '1' },
    timing,
  ],
  compute: (v) => {
    const c = v.currency;
    const f = Number(v.comp);
    if (!isNum(v.fv) || !isNum(v.rate) || !(v.years >= 0)) return bad('Enter the future amount, the rate and the number of years.');
    const i = v.rate / 100 / f;
    if (i <= -1) return bad('The rate is too low.');
    const n = v.years * f;
    const lump = v.fv / Math.pow(1 + i, n);
    const ann = num(v.pay) * annF(i, n, v.due === 'begin');
    const total = v.fv + num(v.pay) * n;
    return {
      results: [
        { label: 'Present value', value: cur(lump + ann, c), big: true, hint: `today, for ${cur(total, c)} later` },
        { label: 'Discount', value: cur(total - lump - ann, c) },
        ...(num(v.pay) ? [{ label: 'From the lump sum', value: cur(lump, c) }, { label: 'From the payments', value: cur(ann, c) }] : [{ label: 'Discount factor', value: fmt(1 / Math.pow(1 + i, n), 5) }]),
      ],
      element: dataTable(['Rate', 'Present value'], [-2, -1, 0, 1, 2, 4].map((d) => v.rate + d).filter((r) => r / 100 / f > -1).map((r) => [pct(r), cur(v.fv / Math.pow(1 + r / 100 / f, n) + num(v.pay) * annF(r / 100 / f, n, v.due === 'begin'), c)]), { title: 'At other interest rates' }),
      note: 'PV = FV ÷ (1 + i)^n. A higher rate or a longer wait makes a future amount worth less today.',
    };
  },
});

const futureValue = calcTool({
  fields: [
    currencyField('INR'),
    { key: 'pv', label: 'Amount today', type: 'number', default: 100000, min: 0 },
    { key: 'pay', label: 'Added every period (optional)', type: 'number', default: 5000 },
    { key: 'rate', label: 'Interest rate (% per year)', type: 'number', default: 8, step: 0.1 },
    { key: 'years', label: 'Years', type: 'range', min: 1, max: 50, default: 10, unit: ' yr' },
    { key: 'comp', label: 'Compounding / payment period', type: 'select', options: COMP, default: '12' },
    timing,
  ],
  compute: (v) => {
    const c = v.currency;
    const f = Number(v.comp);
    if (!isNum(v.pv) || !isNum(v.rate)) return bad('Enter the amount today and the interest rate.');
    const i = v.rate / 100 / f;
    if (i <= -1) return bad('The rate is too low.');
    const at = (y: number) => v.pv * Math.pow(1 + i, y * f) + num(v.pay) * fvF(i, y * f, v.due === 'begin');
    const fv = at(v.years);
    if (!isNum(fv)) return bad('The result is too large. Use a lower rate or fewer years.');
    const paid = v.pv + num(v.pay) * f * v.years;
    const ys = Array.from({ length: v.years + 1 }, (_, k) => k);
    return {
      results: [
        { label: `Value after ${v.years} years`, value: cur(fv, c), big: true },
        { label: 'You put in', value: cur(paid, c) },
        { label: 'Interest earned', value: cur(fv - paid, c) },
        { label: 'Growth', value: paid ? `${fmt(fv / paid, 2)}×` : '—' },
      ],
      element: col(
        xyChart({ labels: ys, type: 'area', series: [{ name: 'Value', values: ys.map(at) }, { name: 'Put in', values: ys.map((y) => v.pv + num(v.pay) * f * y) }] }),
        dataTable(['Year', 'Put in', 'Value'], ys.slice(1).map((y) => [y, cur(v.pv + num(v.pay) * f * y, c), cur(at(y), c)]), { title: 'Year by year', csvName: 'future-value.csv' }),
      ),
    };
  },
});

const annuity = calcTool({
  fields: [
    { key: 'mode', label: 'Find', type: 'select', options: [{ value: 'payout', label: 'Payment I can take from a lump sum' }, { value: 'pv', label: 'Lump sum needed for a payment' }, { value: 'fv', label: 'Value of regular deposits' }, { value: 'save', label: 'Deposit needed to reach a goal' }], default: 'payout' },
    currencyField('INR'),
    { key: 'lump', label: 'Lump sum today', type: 'number', default: 5000000, min: 0, showIf: (v) => v.mode === 'payout' },
    { key: 'pay', label: 'Payment each period', type: 'number', default: 40000, min: 0, showIf: (v) => v.mode === 'pv' || v.mode === 'fv' },
    { key: 'goal', label: 'Goal amount', type: 'number', default: 5000000, min: 0, showIf: (v) => v.mode === 'save' },
    { key: 'rate', label: 'Interest rate (% per year)', type: 'number', default: 7, step: 0.1 },
    { key: 'years', label: 'Years', type: 'number', default: 20, min: 0 },
    { key: 'comp', label: 'Payment period', type: 'select', options: COMP.slice(0, 4), default: '12' },
    timing,
  ],
  compute: (v) => {
    const c = v.currency;
    const f = Number(v.comp);
    const n = Math.round(v.years * f);
    if (!isNum(v.rate) || !(n >= 1)) return bad('Enter a rate and at least one payment period.');
    if (n > 3000) return bad('Use fewer years.');
    const i = v.rate / 100 / f;
    if (i <= -1) return bad('The rate is too low.');
    const due = v.due === 'begin';
    const A = annF(i, n, due);
    const F = fvF(i, n, due);
    const given = v.mode === 'payout' ? v.lump : v.mode === 'save' ? v.goal : v.pay;
    if (!(given > 0)) return bad('Enter an amount above zero.');
    const pay = v.mode === 'payout' ? given / A : v.mode === 'save' ? given / F : given;
    const drawdown = v.mode === 'payout' || v.mode === 'pv';
    const start = drawdown ? pay * A : 0;
    const end = drawdown ? 0 : pay * F;
    const big = v.mode === 'pv' ? { label: 'Lump sum needed', value: cur(start, c) } : v.mode === 'fv' ? { label: 'Final value', value: cur(end, c) } : { label: v.mode === 'payout' ? 'Payment each period' : 'Deposit each period', value: cur(pay, c) };
    const rows: (string | number)[][] = [];
    const bal: number[] = [start];
    let b = start;
    const s = drawdown ? -1 : 1;
    for (let k = 1; k <= n; k++) {
      b = due ? (b + s * pay) * (1 + i) : b * (1 + i) + s * pay;
      if (k % f === 0 || k === n) {
        bal.push(Math.max(0, b));
        rows.push([Math.ceil(k / f), cur(pay * (k % f || f), c), cur(Math.max(0, b), c)]);
      }
    }
    return {
      results: [
        { ...big, big: true },
        { label: drawdown ? 'Total received' : 'Total deposited', value: cur(pay * n, c), hint: `${n} payments of ${cur(pay, c)}` },
        { label: 'Interest', value: cur(drawdown ? pay * n - start : end - pay * n, c) },
      ],
      element: col(xyChart({ labels: bal.map((_, k) => k), type: 'area', series: [{ name: 'Balance', values: bal }], title: 'Balance by year' }), dataTable(['Year', drawdown ? 'Paid out' : 'Deposited', 'Balance'], rows, { title: 'Year by year', csvName: 'annuity.csv' })),
      note: 'Assumes a fixed interest rate that compounds once per payment period. Real annuity products add charges and guarantees.',
    };
  },
});

const ear = calcTool({
  fields: [
    { key: 'dir', label: 'I know the', type: 'segmented', options: [{ value: 'nom', label: 'Nominal rate (APR)' }, { value: 'eff', label: 'Effective rate' }], default: 'nom' },
    { key: 'rate', label: 'Rate (% per year)', type: 'number', default: 12, step: 0.1 },
    { key: 'comp', label: 'Compounding', type: 'select', options: [...COMP, { value: '52', label: 'Weekly' }, { value: 'c', label: 'Continuous' }], default: '12' },
    { key: 'amt', label: 'Example amount', type: 'number', default: 100000, min: 0 },
    currencyField('INR'),
  ],
  compute: (v) => {
    if (!isNum(v.rate) || v.rate <= -100) return bad('Enter an interest rate.');
    const r = v.rate / 100;
    const toEff = (nom: number, k: string) => (k === 'c' ? Math.exp(nom) - 1 : Math.pow(1 + nom / Number(k), Number(k)) - 1);
    const toNom = (eff: number, k: string) => (k === 'c' ? Math.log(1 + eff) : Number(k) * (Math.pow(1 + eff, 1 / Number(k)) - 1));
    const nom = v.dir === 'nom' ? r : toNom(r, v.comp);
    const eff = v.dir === 'nom' ? toEff(r, v.comp) : r;
    if (!isNum(nom) || !isNum(eff)) return bad('This rate cannot be converted.');
    const ks: [string, string][] = [['1', 'Yearly'], ['2', 'Half-yearly'], ['4', 'Quarterly'], ['12', 'Monthly'], ['52', 'Weekly'], ['365', 'Daily'], ['c', 'Continuous']];
    return {
      results: [
        { label: v.dir === 'nom' ? 'Effective annual rate' : 'Nominal annual rate', value: pct((v.dir === 'nom' ? eff : nom) * 100, 4), big: true },
        { label: 'Difference', value: `${fmt((eff - nom) * 100, 4)} points` },
        { label: 'Interest in one year', value: cur(num(v.amt) * eff, v.currency), hint: `on ${cur(num(v.amt), v.currency)}` },
      ],
      element: dataTable(['Compounding', v.dir === 'nom' ? 'Effective rate' : 'Nominal rate'], ks.map(([k, l]) => [l, pct((v.dir === 'nom' ? toEff(r, k) : toNom(r, k)) * 100, 4)]), { title: 'Every compounding frequency', highlight: (_x, i) => ks[i][0] === v.comp }),
      note: 'EAR = (1 + nominal ÷ n)^n − 1, where n is the number of compounding periods in a year.',
    };
  },
});

// ---------------------------------------------------------------------------
const fire = calcTool({
  fields: [
    currencyField('INR'),
    { key: 'exp', label: 'Yearly expenses in retirement (today’s money)', type: 'number', default: 900000, min: 0 },
    { key: 'swr', label: 'Safe withdrawal rate (%)', type: 'number', default: 3.5, min: 0.5, max: 20, step: 0.1, hint: '4% is the classic US rule; many use 3–3.5% for long retirements' },
    { key: 'have', label: 'Invested today', type: 'number', default: 2000000, min: 0 },
    { key: 'save', label: 'Invested every month', type: 'number', default: 60000, min: 0 },
    { key: 'ret', label: 'Expected return (% per year)', type: 'number', default: 11, step: 0.5 },
    { key: 'inf', label: 'Inflation (% per year)', type: 'number', default: 6, step: 0.5 },
    { key: 'age', label: 'Your age', type: 'number', default: 30, min: 0, max: 100 },
    { key: 'coast', label: 'Age for coast FIRE', type: 'number', default: 60, min: 0, max: 110 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.exp > 0) || !(v.swr > 0)) return bad('Enter your yearly expenses and a withdrawal rate above zero.');
    if (!isNum(v.ret) || !isNum(v.inf) || v.inf <= -100 || v.ret <= -100) return bad('Enter the expected return and inflation.');
    const goal = v.exp / (v.swr / 100);
    const real = (1 + v.ret / 100) / (1 + v.inf / 100) - 1;
    const m = Math.pow(1 + real, 1 / 12) - 1;
    let b = num(v.have);
    let k = 0;
    const bal = [b];
    while (b < goal && k < 1200) {
      b = b * (1 + m) + num(v.save);
      k++;
      if (k % 12 === 0) bal.push(b);
    }
    const ok = b >= goal;
    const age = num(v.age);
    const coastYears = Math.max(0, num(v.coast, 60) - age);
    const coast = goal / Math.pow(1 + real, coastYears);
    const shown = bal.slice(0, 61);
    return {
      results: [
        { label: 'Your FIRE number', value: cur(goal, c, 0), big: true, hint: `${fmt(100 / v.swr, 1)} × yearly expenses, in today’s money` },
        { label: 'Time to reach it', value: ok ? monthsToText(k) : 'More than 100 years', hint: ok ? `at age ${fmt(age + k / 12, 1)}` : 'save more or lower expenses' },
        { label: 'Progress', value: pct(Math.min(100, (num(v.have) / goal) * 100), 1) },
        { label: 'Real return', value: pct(real * 100), hint: 'after inflation' },
        { label: `Coast FIRE for age ${num(v.coast, 60)}`, value: cur(coast, c, 0), hint: num(v.have) >= coast ? 'reached: you could stop saving' : `${cur(coast - num(v.have), c, 0)} to go` },
      ],
      element: col(
        xyChart({ labels: shown.map((_, i) => Math.round(age + i)), type: 'line', series: [{ name: 'Portfolio (today’s money)', values: shown }, { name: 'FIRE number', values: shown.map(() => goal) }], title: 'Path to financial independence, by age' }),
        dataTable(['Withdrawal rate', 'FIRE number'], [3, 3.5, 4, 5].map((r) => [pct(r), cur(v.exp / (r / 100), c, 0)]), { title: 'FIRE number at other withdrawal rates' }),
      ),
      note: 'Monthly savings are assumed to rise with inflation. Returns are never this smooth in real life; use this as a planning guide, not a promise.',
    };
  },
});

const emergency = calcTool({
  fields: [
    currencyField('INR'),
    { key: 'home', label: 'Rent or home loan (monthly)', type: 'number', default: 20000, min: 0 },
    { key: 'food', label: 'Food and groceries', type: 'number', default: 12000, min: 0 },
    { key: 'bills', label: 'Utilities, phone, internet', type: 'number', default: 5000, min: 0 },
    { key: 'ins', label: 'Insurance and medicine', type: 'number', default: 4000, min: 0 },
    { key: 'debt', label: 'Minimum loan payments', type: 'number', default: 6000, min: 0 },
    { key: 'oth', label: 'Transport, school, other essentials', type: 'number', default: 8000, min: 0 },
    { key: 'months', label: 'Months to cover', type: 'range', min: 1, max: 24, default: 6, unit: ' mo' },
    { key: 'have', label: 'Already saved', type: 'number', default: 60000, min: 0 },
    { key: 'save', label: 'You can save per month', type: 'number', default: 15000, min: 0 },
  ],
  compute: (v) => {
    const c = v.currency;
    const parts = [['Home', v.home], ['Food', v.food], ['Bills', v.bills], ['Insurance', v.ins], ['Loans', v.debt], ['Other', v.oth]].map(([label, x]) => ({ label: String(label), value: Math.max(0, num(x)) }));
    const m = parts.reduce((a, p) => a + p.value, 0);
    if (!(m > 0)) return bad('Enter at least one monthly expense.');
    const goal = m * v.months;
    const gap = Math.max(0, goal - num(v.have));
    return {
      results: [
        { label: 'Emergency fund goal', value: cur(goal, c, 0), big: true, hint: `${v.months} months of essentials` },
        { label: 'Essential costs per month', value: cur(m, c, 0) },
        { label: 'Covered today', value: `${fmt(num(v.have) / m, 1)} months` },
        { label: 'Still to save', value: cur(gap, c, 0) },
        { label: 'Time to finish', value: gap === 0 ? 'Done' : v.save > 0 ? monthsToText(Math.ceil(gap / v.save)) : '—' },
      ],
      element: col(donutChart(parts, { format: (n) => cur(n, c, 0), center: cur(m, c, 0), centerLabel: 'per month' }), dataTable(['Months', 'Fund size', 'Good for'], [[3, 'Stable job, two incomes'], [6, 'One income or dependants'], [9, 'Freelance or irregular income'], [12, 'Business owners, single niche career']].map(([k, t]) => [k, cur(m * Number(k), c, 0), t]), { title: 'How big should it be?' })),
    };
  },
});

// ---------------------------------------------------------------------------
const rentVsBuy = calcTool({
  fields: [
    currencyField('INR'),
    { key: 'price', label: 'Home price', type: 'number', default: 8000000, min: 0 },
    { key: 'down', label: 'Down payment (%)', type: 'number', default: 20, min: 0, max: 100 },
    { key: 'rate', label: 'Home loan rate (% per year)', type: 'number', default: 8.5, min: 0, step: 0.05 },
    { key: 'term', label: 'Loan term (years)', type: 'number', default: 20, min: 1, max: 40 },
    { key: 'cost', label: 'Buying costs (% of price)', type: 'number', default: 7, min: 0, hint: 'Stamp duty, registration, brokerage' },
    { key: 'sell', label: 'Selling costs (% of price)', type: 'number', default: 2, min: 0 },
    { key: 'own', label: 'Maintenance + property tax (% of value per year)', type: 'number', default: 1, min: 0, step: 0.1 },
    { key: 'app', label: 'Home price growth (% per year)', type: 'number', default: 5, step: 0.5 },
    { key: 'rent', label: 'Monthly rent for a similar home', type: 'number', default: 22000, min: 0 },
    { key: 'rg', label: 'Rent increase (% per year)', type: 'number', default: 6, step: 0.5 },
    { key: 'inv', label: 'Return on invested savings (% per year)', type: 'number', default: 9, step: 0.5 },
    { key: 'years', label: 'You plan to stay', type: 'range', min: 1, max: 40, default: 10, unit: ' yr' },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.price > 0) || !(v.rent > 0)) return bad('Enter the home price and the monthly rent.');
    if (!(v.term > 0) || !(v.rate >= 0) || !(v.down >= 0 && v.down <= 100)) return bad('Check the down payment, rate and loan term.');
    const loan = v.price * (1 - v.down / 100);
    const n = Math.round(v.term * 12);
    const i = v.rate / 1200;
    const emi = loan > 0 ? pmt(loan, i, n) : 0;
    const mr = Math.pow(1 + num(v.inv) / 100, 1 / 12) - 1;
    const upfront = (v.price * (v.down + num(v.cost))) / 100;
    let renter = upfront; // renter invests what the buyer pays up front
    let buyer = 0; // buyer invests any monthly surplus
    let bal = loan;
    let be = 0;
    const rows: { y: number; buy: number; rent: number; own: number; rentM: number }[] = [];
    for (let y = 1; y <= 40; y++) {
      const value0 = v.price * Math.pow(1 + num(v.app) / 100, y - 1);
      const rent = v.rent * Math.pow(1 + num(v.rg) / 100, y - 1);
      const upkeep = (value0 * num(v.own)) / 1200;
      for (let k = 1; k <= 12; k++) {
        const pay = (y - 1) * 12 + k <= n ? emi : 0;
        bal = Math.max(0, bal * (1 + i) - pay);
        const own = pay + upkeep;
        renter = renter * (1 + mr) + Math.max(0, own - rent);
        buyer = buyer * (1 + mr) + Math.max(0, rent - own);
      }
      const value = v.price * Math.pow(1 + num(v.app) / 100, y);
      const buy = value * (1 - num(v.sell) / 100) - bal + buyer;
      if (!be && buy >= renter) be = y;
      rows.push({ y, buy, rent: renter, own: ((y - 1) * 12 < n ? emi : 0) + upkeep, rentM: rent });
    }
    const r = rows[v.years - 1];
    if (!isNum(r.buy) || !isNum(r.rent)) return bad('These growth rates are too large to calculate.');
    const diff = r.buy - r.rent;
    const view = rows.slice(0, Math.max(v.years, Math.min(40, be + 3)));
    return {
      results: [
        { label: `Better after ${v.years} years`, value: diff >= 0 ? 'Buying' : 'Renting', big: true, hint: `by ${cur(Math.abs(diff), c, 0)}` },
        { label: 'Buying overtakes renting', value: be ? `Year ${be}` : 'Not within 40 years' },
        { label: 'Loan payment', value: cur(emi, c, 0), hint: 'per month' },
        { label: 'Net worth if you buy', value: cur(r.buy, c, 0) },
        { label: 'Net worth if you rent', value: cur(r.rent, c, 0), hint: 'invested down payment and savings' },
      ],
      element: col(
        xyChart({ labels: view.map((x) => x.y), type: 'line', series: [{ name: 'Buy', values: view.map((x) => x.buy) }, { name: 'Rent and invest', values: view.map((x) => x.rent) }], title: 'Net worth by year' }),
        dataTable(['Year', 'Owner pays / month', 'Rent / month', 'Net worth buying', 'Net worth renting'], view.map((x) => [x.y, cur(x.own, c, 0), cur(x.rentM, c, 0), cur(x.buy, c, 0), cur(x.rent, c, 0)]), { title: 'Year by year', csvName: 'rent-vs-buy.csv' }),
      ),
      note: 'Whoever pays less in a month invests the difference. Income tax benefits on rent or home loans are not included.',
    };
  },
});

const leaseVsBuy = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'price', label: 'Car price (on road)', type: 'number', default: 35000, min: 0 },
    { key: 'down', label: 'Down payment when buying', type: 'number', default: 5000, min: 0 },
    { key: 'rate', label: 'Loan rate (% per year)', type: 'number', default: 6.5, min: 0, step: 0.1 },
    { key: 'term', label: 'Loan term (months)', type: 'number', default: 60, min: 1, max: 120 },
    { key: 'resale', label: 'Value lost per year (%)', type: 'number', default: 15, min: 0, max: 90 },
    { key: 'maint', label: 'Extra upkeep when owning (per year)', type: 'number', default: 500, min: 0 },
    { key: 'lease', label: 'Lease payment per month', type: 'number', default: 430, min: 0 },
    { key: 'lup', label: 'Paid at lease start', type: 'number', default: 2500, min: 0 },
    { key: 'lend', label: 'Fees at lease end', type: 'number', default: 400, min: 0 },
    { key: 'lt', label: 'Lease length (months)', type: 'number', default: 36, min: 1, max: 84 },
    { key: 'years', label: 'You need a car for', type: 'range', min: 1, max: 12, default: 6, unit: ' yr' },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.price > 0) || !(v.lease > 0)) return bad('Enter the car price and the lease payment.');
    if (!(v.term >= 1) || !(v.lt >= 1) || !(v.rate >= 0)) return bad('Check the loan rate, loan term and lease length.');
    const loan = Math.max(0, v.price - num(v.down));
    const n = Math.round(v.term);
    const i = v.rate / 1200;
    const emi = loan > 0 ? pmt(loan, i, n) : 0;
    const down = Math.min(num(v.down), v.price);
    const buyAt = (y: number) => {
      const m = Math.min(n, y * 12);
      const bal = loan <= 0 ? 0 : Math.max(0, i === 0 ? loan - emi * m : loan * Math.pow(1 + i, m) - emi * ((Math.pow(1 + i, m) - 1) / i));
      const value = v.price * Math.pow(1 - num(v.resale) / 100, y);
      return { paid: down + emi * m + num(v.maint) * y, value, bal, net: down + emi * m + num(v.maint) * y - value + bal };
    };
    const leaseAt = (y: number) => {
      const k = Math.ceil((y * 12) / v.lt - 1e-9);
      return v.lease * y * 12 + (num(v.lup) + num(v.lend)) * k;
    };
    const b = buyAt(v.years);
    const l = leaseAt(v.years);
    const ys = Array.from({ length: 12 }, (_, k) => k + 1);
    // The first year from which buying stays cheaper: it can be ahead for a year and then fall behind again.
    const cross = ys.find((y) => ys.every((k) => k < y || buyAt(k).net < leaseAt(k)));
    return {
      results: [
        { label: `Cheaper over ${v.years} years`, value: b.net <= l ? 'Buying' : 'Leasing', big: true, hint: `saves ${cur(Math.abs(b.net - l), c, 0)}` },
        { label: 'Net cost of buying', value: cur(b.net, c, 0), hint: `${cur(b.net / v.years / 12, c, 0)} per month after resale` },
        { label: 'Cost of leasing', value: cur(l, c, 0), hint: `${cur(l / v.years / 12, c, 0)} per month` },
        { label: 'Loan payment', value: cur(emi, c), hint: `for ${n} months` },
        { label: 'Car worth at the end', value: cur(b.value, c, 0) },
        { label: 'Buying wins from', value: cross ? `Year ${cross}` : 'Not within 12 years' },
      ],
      element: col(
        xyChart({ labels: ys, type: 'line', series: [{ name: 'Buy (net of resale)', values: ys.map((y) => buyAt(y).net) }, { name: 'Lease', values: ys.map(leaseAt) }], title: 'Total cost by year' }),
        dataTable(['Year', 'Buying, net', 'Leasing'], ys.map((y) => [y, cur(buyAt(y).net, c, 0), cur(leaseAt(y), c, 0)]), { title: 'Year by year', csvName: 'lease-vs-buy.csv' }),
      ),
      note: 'Start and end fees are counted again each time a new lease begins. Mileage penalties, fuel and insurance are left out because they are similar or depend on you.',
    };
  },
});

// ---------------------------------------------------------------------------
const loanFrom = (pay: number, i: number, n: number) => (i === 0 ? pay * n : (pay * (1 - Math.pow(1 + i, -n))) / i);

const carAfford = calcTool({
  fields: [
    currencyField('INR'),
    { key: 'inc', label: 'Take-home income per month', type: 'number', default: 100000, min: 0 },
    { key: 'share', label: 'Share of income for the car', type: 'range', min: 5, max: 30, default: 15, unit: '%', hint: '10–15% for all car costs is a careful limit' },
    { key: 'run', label: 'Fuel, insurance and service per month', type: 'number', default: 6000, min: 0 },
    { key: 'down', label: 'Down payment + trade-in', type: 'number', default: 200000, min: 0 },
    { key: 'rate', label: 'Car loan rate (% per year)', type: 'number', default: 9.5, min: 0, step: 0.1 },
    { key: 'years', label: 'Loan term', type: 'range', min: 1, max: 8, default: 4, unit: ' yr' },
    { key: 'tax', label: 'Road tax and registration (% of price)', type: 'number', default: 12, min: 0 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.inc > 0)) return bad('Enter your monthly income.');
    if (!(v.rate >= 0)) return bad('Enter the loan rate.');
    const budget = (v.inc * v.share) / 100;
    const pay = budget - num(v.run);
    if (pay <= 0) return bad(`Running costs already use the whole ${v.share}% budget of ${cur(budget, c, 0)}. Raise the share or lower the running costs.`);
    const at = (y: number) => loanFrom(pay, v.rate / 1200, y * 12);
    const loan = at(v.years);
    const total = loan + num(v.down);
    const price = total / (1 + num(v.tax) / 100);
    const dp = (num(v.down) / total) * 100;
    return {
      results: [
        { label: 'Car price you can afford', value: cur(price, c, 0), big: true, hint: 'before road tax and registration' },
        { label: 'On-road budget', value: cur(total, c, 0) },
        { label: 'Loan amount', value: cur(loan, c, 0) },
        { label: 'Loan payment per month', value: cur(pay, c, 0) },
        { label: 'Interest paid', value: cur(pay * v.years * 12 - loan, c, 0) },
        { label: 'Down payment share', value: pct(dp, 1), hint: dp < 20 ? '20% or more is recommended' : 'meets the 20% guideline' },
      ],
      element: dataTable(['Loan term', 'Loan', 'Car price', 'Interest'], [2, 3, 4, 5, 6, 7].map((y) => [`${y} years`, cur(at(y), c, 0), cur((at(y) + num(v.down)) / (1 + num(v.tax) / 100), c, 0), cur(pay * y * 12 - at(y), c, 0)]), { title: 'Same payment, other terms', highlight: (_r, k) => k + 2 === v.years }),
      note: 'Based on the 20/4/10 guideline: 20% down, a loan of 4 years or less and about 10% of income on car costs. Adjust the share to suit you.',
    };
  },
});

const houseAfford = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'inc', label: 'Gross income per year (household)', type: 'number', default: 120000, min: 0 },
    { key: 'debt', label: 'Other debt payments per month', type: 'number', default: 500, min: 0 },
    { key: 'down', label: 'Down payment', type: 'number', default: 60000, min: 0 },
    { key: 'rate', label: 'Mortgage rate (% per year)', type: 'number', default: 6.5, min: 0, step: 0.05 },
    { key: 'years', label: 'Loan term (years)', type: 'number', default: 30, min: 1, max: 40 },
    { key: 'tax', label: 'Property tax (% of price per year)', type: 'number', default: 1.1, min: 0, step: 0.05 },
    { key: 'ins', label: 'Home insurance per year', type: 'number', default: 1800, min: 0 },
    { key: 'hoa', label: 'Society / HOA fee per month', type: 'number', default: 0, min: 0 },
    { key: 'front', label: 'Housing limit (% of income)', type: 'number', default: 28, min: 1, max: 100 },
    { key: 'back', label: 'Total debt limit (% of income)', type: 'number', default: 36, min: 1, max: 100 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.inc > 0)) return bad('Enter your yearly income.');
    if (!(v.rate >= 0) || !(v.years >= 1)) return bad('Enter the mortgage rate and term.');
    if (!(v.front > 0) || !(v.back > 0)) return bad('Enter both percentage limits.');
    const m = v.inc / 12;
    const price = (front: number, back: number) => {
      const max = Math.min((m * front) / 100, (m * back) / 100 - num(v.debt));
      const room = max - num(v.ins) / 12 - num(v.hoa);
      const k = 1 / loanFrom(1, v.rate / 1200, Math.round(v.years * 12));
      const t = num(v.tax) / 1200;
      if (room <= 0) return { max, p: 0, k, t };
      let p = (room + num(v.down) * k) / (k + t);
      if (p < num(v.down)) p = t > 0 ? Math.min(num(v.down), room / t) : num(v.down);
      return { max, p, k, t };
    };
    const r = price(v.front, v.back);
    if (r.p <= 0) return bad('Your debts, insurance and fees already use the whole housing budget at these limits.');
    const loan = Math.max(0, r.p - num(v.down));
    const pi = loan * r.k;
    const tax = r.p * r.t;
    return {
      results: [
        { label: 'Home price you can afford', value: cur(r.p, c, 0), big: true },
        { label: 'Loan amount', value: cur(loan, c, 0) },
        { label: 'Monthly housing cost', value: cur(pi + tax + num(v.ins) / 12 + num(v.hoa), c, 0) },
        { label: 'Limited by', value: (m * v.front) / 100 <= (m * v.back) / 100 - num(v.debt) ? `${v.front}% housing rule` : `${v.back}% debt rule` },
        { label: 'Down payment', value: pct((Math.min(num(v.down), r.p) / r.p) * 100, 1), hint: num(v.down) / r.p < 0.2 ? 'below 20%: mortgage insurance may be added' : undefined },
      ],
      element: col(
        donutChart([{ label: 'Loan payment', value: pi }, { label: 'Property tax', value: tax }, { label: 'Insurance', value: num(v.ins) / 12 }, { label: 'Society / HOA', value: num(v.hoa) }], { format: (n) => cur(n, c, 0) }),
        dataTable(['Comfort level', 'Limits', 'Home price'], [['Careful', 25, 33], ['Standard', 28, 36], ['Stretched', 33, 43]].map(([l, a, b]) => [l, `${a}% / ${b}%`, cur(price(Number(a), Number(b)).p, c, 0)]), { title: 'How far do you want to stretch?' }),
      ),
      note: 'Lenders look at your credit score, savings and job history too. Mortgage insurance and closing costs are not included.',
    };
  },
});

// ---------------------------------------------------------------------------
interface Debt { name: string; bal: number; apr: number; min: number }
function payoff(debts: Debt[], extra: number, order: (a: Debt, b: Debt) => number) {
  const d = debts.map((x) => ({ ...x }));
  const budget = d.reduce((a, x) => a + x.min, 0) + extra;
  let month = 0;
  let interest = 0;
  const total = [d.reduce((a, x) => a + x.bal, 0)];
  const done: { name: string; month: number }[] = [];
  while (d.some((x) => x.bal > 0.005) && month < 1200) {
    month++;
    let left = budget;
    for (const x of d) {
      if (x.bal <= 0.005) continue;
      const it = (x.bal * x.apr) / 1200;
      x.bal += it;
      interest += it;
    }
    for (const x of d) {
      const p = Math.min(x.bal, x.min, left);
      x.bal -= p;
      left -= p;
    }
    for (const x of d.filter((y) => y.bal > 0.005).sort(order)) {
      const p = Math.min(x.bal, left);
      x.bal -= p;
      left -= p;
      if (left <= 0) break;
    }
    for (const x of d) if (x.bal <= 0.005 && !done.some((y) => y.name === x.name)) done.push({ name: x.name, month });
    total.push(d.reduce((a, x) => a + Math.max(0, x.bal), 0));
  }
  return { month, interest, total, done, ok: month < 1200 };
}
const debtSnowball = rowTool({
  rowsTitle: 'Your debts',
  addLabel: 'Add debt',
  store: 'money-debts',
  fields: [currencyField('INR'), { key: 'extra', label: 'Extra payment per month', type: 'number', default: 5000, min: 0 }],
  cols: [
    { key: 'name', label: 'Debt', type: 'text' },
    { key: 'bal', label: 'Balance', type: 'number' },
    { key: 'apr', label: 'Interest %', type: 'number' },
    { key: 'min', label: 'Min. payment', type: 'number' },
  ],
  initial: [
    { name: 'Credit card', bal: 80000, apr: 36, min: 4000 },
    { name: 'Personal loan', bal: 150000, apr: 14, min: 5500 },
    { name: 'Phone EMI', bal: 24000, apr: 15, min: 2200 },
    { name: 'Car loan', bal: 320000, apr: 9.5, min: 9000 },
  ],
  blank: () => ({ name: '', bal: NaN, apr: NaN, min: NaN }),
  compute: (rows, v) => {
    const c = v.currency;
    const debts: Debt[] = rows.map((r, i) => ({ name: String(r.name || `Debt ${i + 1}`) + (rows.findIndex((x) => x.name === r.name) !== i ? ` (${i + 1})` : ''), bal: num(r.bal), apr: num(r.apr), min: num(r.min) })).filter((d) => d.bal > 0);
    if (!debts.length) return bad('Add at least one debt with a balance.');
    if (debts.some((d) => d.apr < 0 || d.min < 0) || num(v.extra) < 0) return bad('Interest and payments cannot be negative.');
    const snow = payoff(debts, num(v.extra), (a, b) => a.bal - b.bal);
    const aval = payoff(debts, num(v.extra), (a, b) => b.apr - a.apr || a.bal - b.bal);
    if (!snow.ok || !aval.ok) return bad('These payments do not cover the interest, so the debt never ends. Raise the minimum or extra payment.');
    const save = snow.interest - aval.interest;
    const len = Math.max(snow.total.length, aval.total.length);
    const step = Math.max(1, Math.ceil(len / 60));
    const idx = Array.from({ length: Math.ceil(len / step) }, (_, i) => i * step);
    const minPay = debts.reduce((a, d) => a + d.min, 0);
    return {
      results: [
        { label: 'Avalanche: debt-free in', value: monthsToText(aval.month), big: true, hint: `${cur(aval.interest, c, 0)} interest` },
        { label: 'Snowball: debt-free in', value: monthsToText(snow.month), hint: `${cur(snow.interest, c, 0)} interest` },
        { label: 'Avalanche saves', value: cur(Math.max(0, save), c, 0), hint: 'in interest' },
        { label: 'First debt gone', value: `${snow.done[0].name}`, hint: `month ${snow.done[0].month} with snowball. Avalanche clears ${aval.done[0].name} first, in month ${aval.done[0].month}` },
        { label: 'Paid per month', value: cur(minPay + num(v.extra), c, 0) },
      ],
      elements: [
        xyChart({ labels: idx, type: 'line', series: [{ name: 'Snowball', values: idx.map((i) => snow.total[i] ?? 0) }, { name: 'Avalanche', values: idx.map((i) => aval.total[i] ?? 0) }], title: 'Total debt by month' }),
        dataTable(['Order', 'Snowball', 'Paid off in month', 'Avalanche', 'Paid off in month '], snow.done.map((x, i) => [i + 1, x.name, x.month, aval.done[i]?.name ?? '', aval.done[i]?.month ?? '']), { title: 'Payoff order', csvName: 'debt-payoff.csv' }),
      ],
      note: 'Snowball pays the smallest balance first for quick wins. Avalanche pays the highest interest first and costs the least. When a debt is cleared, its payment moves to the next one.',
    };
  },
});

const balanceTransfer = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'bal', label: 'Card balance', type: 'number', default: 6000, min: 0 },
    { key: 'apr', label: 'Current card rate (% per year)', type: 'number', default: 24, min: 0, step: 0.1 },
    { key: 'pay', label: 'You pay per month', type: 'number', default: 350, min: 0 },
    { key: 'fee', label: 'Transfer fee (%)', type: 'number', default: 3, min: 0, step: 0.1 },
    { key: 'papr', label: 'Offer rate (% per year)', type: 'number', default: 0, min: 0, step: 0.1 },
    { key: 'pm', label: 'Offer length (months)', type: 'number', default: 15, min: 0 },
    { key: 'after', label: 'Rate after the offer (% per year)', type: 'number', default: 22, min: 0, step: 0.1 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.bal > 0) || !(v.pay > 0)) return bad('Enter the card balance and your monthly payment.');
    const sim = (start: number, rate: (m: number) => number) => {
      let b = start;
      let m = 0;
      let it = 0;
      const line = [b];
      while (b > 0.005 && m < 600) {
        const x = (b * rate(m)) / 1200;
        it += x;
        b = Math.max(0, b + x - v.pay);
        m++;
        line.push(b);
        if (b > start * 1.0001 && m > num(v.pm) + 1) return { m: Infinity, it: Infinity, line };
      }
      return m >= 600 ? { m: Infinity, it: Infinity, line } : { m, it, line };
    };
    const old = sim(v.bal, () => num(v.apr));
    const fee = (v.bal * num(v.fee)) / 100;
    const neu = sim(v.bal + fee, (m) => (m < num(v.pm) ? num(v.papr) : num(v.after)));
    if (!Number.isFinite(neu.m)) return bad('This payment is too small to clear the balance. Raise it.');
    const cost = neu.it + fee;
    const save = old.it - cost;
    const need = num(v.pm) > 0 && num(v.papr) === 0 ? (v.bal + fee) / v.pm : NaN;
    const len = Math.min(120, Math.max(old.line.length, neu.line.length));
    const idx = Array.from({ length: len }, (_, i) => i);
    return {
      results: [
        { label: save >= 0 ? 'Transfer saves' : 'Transfer costs extra', value: Number.isFinite(save) ? cur(Math.abs(save), c) : 'The old card is never paid off', big: true, hint: 'after the transfer fee' },
        { label: 'Stay: cost and time', value: Number.isFinite(old.it) ? cur(old.it, c) : 'Never', hint: Number.isFinite(old.m) ? monthsToText(old.m) : 'payment is below the interest' },
        { label: 'Transfer: cost and time', value: cur(cost, c), hint: `${monthsToText(neu.m)}, includes ${cur(fee, c)} fee` },
        ...(isNum(need) ? [{ label: 'Pay this to finish in the offer', value: `${cur(need, c)} / month` }] : []),
      ],
      element: xyChart({ labels: idx, type: 'line', series: [{ name: 'Stay', values: idx.map((i) => old.line[i] ?? 0) }, { name: 'Transfer', values: idx.map((i) => neu.line[i] ?? 0) }], title: 'Balance by month' }),
      note: 'Assumes no new purchases on either card. Late payments can end the offer early.',
    };
  },
});

// ---------------------------------------------------------------------------
const overtime = calcTool({
  fields: [
    currencyField('INR'),
    { key: 'basis', label: 'Pay type', type: 'segmented', options: [{ value: 'hour', label: 'Hourly' }, { value: 'month', label: 'Monthly salary' }], default: 'hour' },
    { key: 'rate', label: 'Hourly rate', type: 'number', default: 250, min: 0, showIf: (v) => v.basis === 'hour' },
    { key: 'sal', label: 'Monthly wage used for overtime', type: 'number', default: 26000, min: 0, showIf: (v) => v.basis === 'month', hint: 'In India usually basic + DA' },
    { key: 'days', label: 'Working days per month', type: 'number', default: 26, min: 1, max: 31, showIf: (v) => v.basis === 'month' },
    { key: 'hpd', label: 'Hours per day', type: 'number', default: 8, min: 1, max: 24, showIf: (v) => v.basis === 'month' },
    { key: 'reg', label: 'Regular hours in the period', type: 'number', default: 48, min: 0, showIf: (v) => v.basis === 'hour' },
    { key: 'ot', label: 'Overtime hours', type: 'number', default: 10, min: 0 },
    { key: 'mult', label: 'Overtime rate', type: 'select', options: [{ value: '1.5', label: '1.5× (time and a half)' }, { value: '2', label: '2× (double time, usual in India)' }, { value: '1.25', label: '1.25×' }, { value: '3', label: '3×' }], default: '2' },
    { key: 'hol', label: 'Holiday hours', type: 'number', default: 0, min: 0 },
    { key: 'hmult', label: 'Holiday multiplier', type: 'number', default: 2, min: 1, step: 0.25, showIf: (v) => v.hol > 0 },
  ],
  compute: (v) => {
    const c = v.currency;
    const month = v.basis === 'month';
    if (month ? !(v.sal > 0) || !(v.days > 0) || !(v.hpd > 0) : !(v.rate > 0)) return bad('Enter your pay and working hours.');
    const rate = month ? v.sal / v.days / v.hpd : v.rate;
    const base = month ? v.sal : rate * num(v.reg);
    const ot = num(v.ot) * rate * Number(v.mult);
    const hol = num(v.hol) * rate * num(v.hmult, 2);
    return {
      results: [
        { label: 'Total pay', value: cur(base + ot + hol, c), big: true },
        { label: 'Overtime pay', value: cur(ot, c), hint: `${fmt(num(v.ot))} h × ${cur(rate * Number(v.mult), c)}` },
        { label: 'Regular pay', value: cur(base, c) },
        ...(hol ? [{ label: 'Holiday pay', value: cur(hol, c) }] : []),
        { label: 'Hourly rate', value: cur(rate, c) },
      ],
      element: dataTable(['Overtime hours', 'Overtime pay', 'Total pay'], [1, 2, 5, 10, 15, 20, 30].map((x) => [x, cur(x * rate * Number(v.mult), c), cur(base + hol + x * rate * Number(v.mult), c)]), { title: 'Quick table' }),
      note: 'Overtime pay = hourly rate × multiplier × overtime hours, before tax. The legal rate depends on your country, state and contract.',
    };
  },
});

const hourly = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'from', label: 'I know my pay per', type: 'select', options: ['Hour', 'Day', 'Week', 'Month', 'Year'], default: 'Hour' },
    { key: 'amt', label: 'Amount', type: 'number', default: 25, min: 0 },
    { key: 'hpd', label: 'Hours per day', type: 'number', default: 8, min: 0.5, max: 24, step: 0.5 },
    { key: 'dpw', label: 'Days per week', type: 'number', default: 5, min: 0.5, max: 7, step: 0.5 },
    { key: 'off', label: 'Unpaid weeks per year', type: 'number', default: 0, min: 0, max: 51 },
    { key: 'tax', label: 'Tax and deductions (%)', type: 'number', default: 0, min: 0, max: 100 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.amt > 0)) return bad('Enter your pay.');
    if (!(v.hpd > 0) || !(v.dpw > 0) || v.dpw > 7 || v.hpd > 24) return bad('Check the hours per day and days per week.');
    const weeks = 52 - Math.min(51, Math.max(0, num(v.off)));
    const perYear: Record<string, number> = { Hour: v.hpd * v.dpw * weeks, Day: v.dpw * weeks, Week: weeks, Month: 12, Year: 1 };
    const year = v.amt * perYear[v.from];
    const k = 1 - Math.min(100, Math.max(0, num(v.tax))) / 100;
    const rows = (['Hour', 'Day', 'Week', 'Month', 'Year'] as const).map((p) => [p, cur(year / perYear[p], c), cur((year / perYear[p]) * k, c)]);
    return {
      results: [
        { label: v.from === 'Month' ? 'Hourly pay' : 'Monthly pay', value: v.from === 'Month' ? cur(year / perYear.Hour, c) : cur(year / 12, c), big: true },
        { label: 'Yearly pay', value: cur(year, c) },
        { label: 'Weekly pay', value: cur(year / weeks, c) },
        { label: 'Hours per month', value: fmt(perYear.Hour / 12, 1), hint: `${fmt(perYear.Hour)} hours a year` },
      ],
      element: dataTable(['Per', 'Before tax', 'After tax'], rows, { title: 'All pay periods', csvName: 'pay-periods.csv' }),
      note: 'Monthly pay is the yearly total divided by 12, because most months are longer than four weeks.',
    };
  },
});

export default {
  'irr-calculator': irr,
  'xirr-calculator': xirr,
  'npv-calculator': npv,
  'present-value': presentValue,
  'future-value': futureValue,
  'annuity-calculator': annuity,
  'effective-annual-rate': ear,
  'fire-calculator': fire,
  'emergency-fund-calculator': emergency,
  'rent-vs-buy': rentVsBuy,
  'lease-vs-buy': leaseVsBuy,
  'car-affordability': carAfford,
  'house-affordability': houseAfford,
  'debt-snowball': debtSnowball,
  'balance-transfer': balanceTransfer,
  'overtime-calculator': overtime,
  'hourly-to-monthly': hourly,
};
