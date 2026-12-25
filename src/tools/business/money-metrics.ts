/** Business and marketing metric calculators. */
import { calcTool } from '../../lib/factories';
import { fmt, pct } from '../../lib/ui';
import { currencyField, cur, isNum, dataTable, donutChart, xyChart, col, gauge, addMonths, monthLabel } from '../utilities/_kit';
import { num, bad } from '../utilities/_money-ui';

const inventory = calcTool({
  fields: [
    currencyField('INR'),
    { key: 'cogs', label: 'Cost of goods sold in the period', type: 'number', default: 4800000, min: 0 },
    { key: 'open', label: 'Opening stock value', type: 'number', default: 650000, min: 0 },
    { key: 'close', label: 'Closing stock value', type: 'number', default: 550000, min: 0 },
    { key: 'days', label: 'Days in the period', type: 'number', default: 365, min: 1 },
    { key: 'target', label: 'Target turnover per year (optional)', type: 'number', default: 10, min: 0 },
    { key: 'carry', label: 'Holding cost (% of stock value per year)', type: 'number', default: 20, min: 0 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.cogs > 0)) return bad('Enter the cost of goods sold.');
    const avg = (num(v.open) + num(v.close)) / 2;
    if (!(avg > 0)) return bad('Enter the opening and closing stock value.');
    if (!(v.days >= 1)) return bad('Enter the number of days in the period.');
    const t = v.cogs / avg;
    const year = (t * 365) / v.days;
    const res = [
      { label: 'Inventory turnover', value: `${fmt(t, 2)}×`, big: true, hint: v.days === 365 ? 'per year' : `in ${v.days} days, ${fmt(year, 2)}× per year` },
      { label: 'Days of stock', value: `${fmt(v.days / t, 1)} days`, hint: 'average time an item waits' },
      { label: 'Average stock', value: cur(avg, c, 0) },
      { label: 'Yearly holding cost', value: cur((avg * num(v.carry)) / 100, c, 0) },
    ];
    if (v.target > 0) {
      const need = ((v.cogs * 365) / v.days) / v.target;
      res.push({ label: `Stock needed for ${fmt(v.target)}×`, value: cur(need, c, 0), hint: need < avg ? `frees ${cur(avg - need, c, 0)} of cash` : 'you already meet the target' });
    }
    return {
      results: res,
      element: dataTable(['Turnover per year', 'Days of stock', 'Average stock'], [2, 4, 6, 8, 10, 12, 24].map((x) => [`${x}×`, fmt(365 / x, 0), cur((v.cogs * 365) / v.days / x, c, 0)]), { title: 'What other turnover levels mean' }),
      note: 'Turnover = cost of goods sold ÷ average stock at cost. Compare only within your own industry: groceries turn far faster than furniture.',
    };
  },
});

const Z: Record<string, number> = { '90': 1.2816, '95': 1.6449, '97.5': 1.96, '99': 2.3263, '99.9': 3.0902 };
const reorder = calcTool({
  fields: [
    { key: 'avg', label: 'Average sales per day (units)', type: 'number', default: 40, min: 0 },
    { key: 'lead', label: 'Average delivery time (days)', type: 'number', default: 7, min: 0 },
    { key: 'method', label: 'Safety stock from', type: 'segmented', options: [{ value: 'max', label: 'Worst case' }, { value: 'z', label: 'Service level' }], default: 'max' },
    { key: 'maxs', label: 'Highest sales per day', type: 'number', default: 60, min: 0, showIf: (v) => v.method === 'max' },
    { key: 'maxl', label: 'Longest delivery time (days)', type: 'number', default: 10, min: 0, showIf: (v) => v.method === 'max' },
    { key: 'sl', label: 'Service level', type: 'select', options: Object.keys(Z).map((k) => ({ value: k, label: `${k}%` })), default: '95', showIf: (v) => v.method === 'z' },
    { key: 'sd', label: 'Standard deviation of daily sales', type: 'number', default: 9, min: 0, showIf: (v) => v.method === 'z' },
    { key: 'sl2', label: 'Standard deviation of delivery days', type: 'number', default: 1, min: 0, showIf: (v) => v.method === 'z' },
    { key: 'stock', label: 'Stock today', type: 'number', default: 520, min: 0 },
    { key: 'order', label: 'Usual order quantity', type: 'number', default: 800, min: 0 },
  ],
  compute: (v) => {
    if (!(v.avg > 0) || !(v.lead >= 0)) return bad('Enter the average daily sales and delivery time.');
    const demand = v.avg * v.lead;
    let safety: number;
    if (v.method === 'max') {
      if (!(v.maxs >= v.avg) || !(v.maxl >= v.lead)) return bad('The highest sales and longest delivery time cannot be below the averages.');
      safety = v.maxs * v.maxl - demand;
    } else safety = Z[v.sl] * Math.sqrt(v.lead * num(v.sd) ** 2 + v.avg ** 2 * num(v.sl2) ** 2);
    const rop = Math.ceil(demand + safety);
    const wait = (num(v.stock) - rop) / v.avg;
    const base = safety + num(v.order);
    const xs = Array.from({ length: 41 }, (_, i) => i);
    // Simulated saw-tooth of stock with average demand.
    let s = num(v.stock);
    const coming: number[] = [];
    const line = xs.map((d) => {
      if (d) s -= v.avg;
      while (coming.length && coming[0] <= d) {
        coming.shift();
        s += num(v.order);
      }
      if (s <= rop && !coming.length && v.order > 0) coming.push(d + Math.max(1, Math.round(v.lead)));
      return Math.max(0, s);
    });
    return {
      results: [
        { label: 'Reorder point', value: `${fmt(rop)} units`, big: true, hint: 'order when stock falls to this level' },
        { label: 'Safety stock', value: `${fmt(Math.ceil(safety))} units`, hint: `${fmt(safety / v.avg, 1)} days of sales` },
        { label: 'Used while waiting', value: `${fmt(demand, 0)} units` },
        { label: 'Status today', value: wait <= 0 ? 'Order now' : `Order in ${fmt(Math.floor(wait))} days`, hint: `${fmt(num(v.stock) / v.avg, 1)} days of stock left` },
        ...(v.order > 0 ? [{ label: 'Highest stock', value: `${fmt(base, 0)} units`, hint: 'right after a delivery' }] : []),
      ],
      element: xyChart({ labels: xs, type: 'line', series: [{ name: 'Stock', values: line }, { name: 'Reorder point', values: xs.map(() => rop) }, { name: 'Safety stock', values: xs.map(() => safety) }], title: 'Next 40 days at average sales' }),
      note: 'Reorder point = average daily sales × delivery time + safety stock.',
    };
  },
});

const eoq = calcTool({
  fields: [
    currencyField('INR'),
    { key: 'd', label: 'Units sold per year', type: 'number', default: 12000, min: 0 },
    { key: 's', label: 'Cost to place one order', type: 'number', default: 800, min: 0 },
    { key: 'p', label: 'Purchase price per unit', type: 'number', default: 150, min: 0 },
    { key: 'h', label: 'Holding cost (% of price per year)', type: 'number', default: 20, min: 0 },
    { key: 'days', label: 'Working days per year', type: 'number', default: 300, min: 1, max: 366 },
    { key: 'now', label: 'You order now (units, optional)', type: 'number', default: 3000, min: 0 },
  ],
  compute: (v) => {
    const c = v.currency;
    const H = (num(v.p) * num(v.h)) / 100;
    if (!(v.d > 0) || !(v.s > 0) || !(H > 0)) return bad('Enter yearly sales, ordering cost, unit price and holding cost, all above zero.');
    const q = Math.sqrt((2 * v.d * v.s) / H);
    const cost = (x: number) => (v.d / x) * v.s + (x / 2) * H;
    const Q = Math.max(1, Math.round(q));
    const res = [
      { label: 'Economic order quantity', value: `${fmt(Q)} units`, big: true },
      { label: 'Orders per year', value: fmt(v.d / q, 1), hint: `every ${fmt(num(v.days, 365) / (v.d / q), 0)} working days` },
      { label: 'Ordering + holding cost', value: cur(cost(q), c, 0), hint: 'per year, the lowest possible' },
      { label: 'Value of one order', value: cur(Q * num(v.p), c, 0) },
    ];
    if (v.now > 0) res.push({ label: 'Saving against today', value: cur(cost(v.now) - cost(q), c, 0), hint: `you spend ${cur(cost(v.now), c, 0)} now` });
    const xs = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3].map((k) => Math.max(1, Math.round(q * k)));
    return {
      results: res,
      element: col(
        xyChart({ labels: xs, type: 'line', format: (n) => cur(n, c, 0), series: [{ name: 'Total', values: xs.map(cost) }, { name: 'Ordering', values: xs.map((x) => (v.d / x) * v.s) }, { name: 'Holding', values: xs.map((x) => (x / 2) * H) }], title: 'Yearly cost by order size' }),
        dataTable(['Order size', 'Orders per year', 'Ordering cost', 'Holding cost', 'Total'], xs.map((x) => [fmt(x), fmt(v.d / x, 1), cur((v.d / x) * v.s, c, 0), cur((x / 2) * H, c, 0), cur(cost(x), c, 0)]), { title: 'Compare order sizes', csvName: 'eoq.csv', highlight: (_r, i) => i === 3 }),
      ),
      note: 'EOQ = √(2 × yearly demand × order cost ÷ holding cost per unit). It assumes steady demand and no bulk discounts.',
    };
  },
});

const grossProfit = calcTool({
  fields: [
    currencyField('INR'),
    { key: 'rev', label: 'Sales (without GST / VAT)', type: 'number', default: 1000000, min: 0 },
    { key: 'ret', label: 'Returns and discounts', type: 'number', default: 20000, min: 0 },
    { key: 'open', label: 'Opening stock', type: 'number', default: 150000, min: 0 },
    { key: 'buy', label: 'Purchases', type: 'number', default: 520000, min: 0 },
    { key: 'direct', label: 'Direct costs (freight in, factory wages)', type: 'number', default: 80000, min: 0 },
    { key: 'close', label: 'Closing stock', type: 'number', default: 130000, min: 0 },
    { key: 'opex', label: 'Overheads (rent, salaries, marketing)', type: 'number', default: 210000, min: 0 },
  ],
  compute: (v) => {
    const c = v.currency;
    const net = num(v.rev) - num(v.ret);
    if (!(net > 0)) return bad('Sales after returns must be above zero.');
    const cogs = num(v.open) + num(v.buy) + num(v.direct) - num(v.close);
    if (cogs < 0) return bad('Closing stock is larger than opening stock plus purchases. Check the numbers.');
    const gp = net - cogs;
    const op = gp - num(v.opex);
    const gm = (gp / net) * 100;
    return {
      results: [
        { label: gp >= 0 ? 'Gross profit' : 'Gross loss', value: cur(gp, c, 0), big: true, hint: `${fmt(gm, 1)}% gross margin` },
        { label: 'Cost of goods sold', value: cur(cogs, c, 0) },
        { label: 'Markup on cost', value: cogs ? pct((gp / cogs) * 100, 1) : '—' },
        { label: 'Operating profit', value: cur(op, c, 0), hint: `${fmt((op / net) * 100, 1)}% of sales` },
        { label: 'Break-even sales', value: gm > 0 ? cur(num(v.opex) / (gm / 100), c, 0) : '—', hint: 'sales needed to cover overheads' },
      ],
      element: col(
        donutChart([{ label: 'Cost of goods', value: cogs }, { label: 'Overheads', value: num(v.opex) }, { label: 'Operating profit', value: Math.max(0, op) }], { format: (n) => cur(n, c, 0) }),
        dataTable(['Trading account', 'Amount'], [['Net sales', cur(net, c, 0)], ['Opening stock', cur(num(v.open), c, 0)], ['+ Purchases', cur(num(v.buy), c, 0)], ['+ Direct costs', cur(num(v.direct), c, 0)], ['− Closing stock', cur(num(v.close), c, 0)], ['= Cost of goods sold', cur(cogs, c, 0)]], { title: 'How it is worked out', csvName: 'gross-profit.csv', foot: ['Gross profit', cur(gp, c, 0)] }),
      ),
    };
  },
});

const ebitda = calcTool({
  fields: [
    currencyField('INR'),
    { key: 'way', label: 'Start from', type: 'segmented', options: [{ value: 'net', label: 'Net profit' }, { value: 'rev', label: 'Revenue' }], default: 'net' },
    { key: 'rev', label: 'Revenue', type: 'number', default: 10000000, min: 0 },
    { key: 'net', label: 'Net profit', type: 'number', default: 1100000, showIf: (v) => v.way === 'net' },
    { key: 'cogs', label: 'Cost of goods sold (without depreciation)', type: 'number', default: 5500000, min: 0, showIf: (v) => v.way === 'rev' },
    { key: 'opex', label: 'Operating expenses (without depreciation)', type: 'number', default: 2300000, min: 0, showIf: (v) => v.way === 'rev' },
    { key: 'int', label: 'Interest', type: 'number', default: 250000, min: 0 },
    { key: 'tax', label: 'Taxes', type: 'number', default: 370000, min: 0 },
    { key: 'dep', label: 'Depreciation', type: 'number', default: 400000, min: 0 },
    { key: 'amo', label: 'Amortisation', type: 'number', default: 80000, min: 0 },
    { key: 'mult', label: 'Valuation multiple (optional)', type: 'number', default: 6, min: 0, step: 0.5 },
    { key: 'debt', label: 'Net debt (optional)', type: 'number', default: 2000000 },
  ],
  compute: (v) => {
    const c = v.currency;
    const da = num(v.dep) + num(v.amo);
    if (v.way === 'net' && !isNum(v.net)) return bad('Enter the net profit.');
    if (v.way === 'rev' && !(v.rev > 0)) return bad('Enter the revenue.');
    const e = v.way === 'net' ? v.net + num(v.int) + num(v.tax) + da : v.rev - num(v.cogs) - num(v.opex);
    const ebit = e - da;
    const net = ebit - num(v.int) - num(v.tax);
    const ev = e * num(v.mult);
    return {
      results: [
        { label: 'EBITDA', value: cur(e, c, 0), big: true, hint: v.rev > 0 ? `${fmt((e / v.rev) * 100, 1)}% EBITDA margin` : undefined },
        { label: 'EBIT', value: cur(ebit, c, 0), hint: v.rev > 0 ? `${fmt((ebit / v.rev) * 100, 1)}% margin` : undefined },
        { label: 'Net profit', value: cur(net, c, 0) },
        { label: 'Interest cover', value: v.int > 0 ? `${fmt(ebit / v.int, 1)}×` : '—', hint: 'EBIT ÷ interest' },
        ...(v.mult > 0 && e > 0 ? [{ label: `Business value at ${fmt(v.mult)}×`, value: cur(ev, c, 0), hint: `${cur(ev - num(v.debt), c, 0)} for the owners after net debt` }, { label: 'Net debt ÷ EBITDA', value: `${fmt(num(v.debt) / e, 1)}×`, hint: 'lenders often prefer below 3×' }] : []),
      ],
      element: dataTable(['Step', 'Amount'], [['Net profit', cur(net, c, 0)], ['+ Taxes', cur(num(v.tax), c, 0)], ['+ Interest', cur(num(v.int), c, 0)], ['= EBIT', cur(ebit, c, 0)], ['+ Depreciation', cur(num(v.dep), c, 0)], ['+ Amortisation', cur(num(v.amo), c, 0)]], { title: 'From net profit to EBITDA', csvName: 'ebitda.csv', foot: ['EBITDA', cur(e, c, 0)] }),
      note: 'EBITDA ignores equipment spending and working capital, so it is not the same as cash flow.',
    };
  },
});

const working = calcTool({
  fields: [
    currencyField('INR'),
    { key: 'cash', label: 'Cash and bank', type: 'number', default: 400000, min: 0 },
    { key: 'rec', label: 'Receivables (customers owe you)', type: 'number', default: 900000, min: 0 },
    { key: 'inv', label: 'Stock', type: 'number', default: 700000, min: 0 },
    { key: 'oca', label: 'Other current assets', type: 'number', default: 50000, min: 0 },
    { key: 'pay', label: 'Payables (you owe suppliers)', type: 'number', default: 600000, min: 0 },
    { key: 'std', label: 'Short-term loans', type: 'number', default: 300000, min: 0 },
    { key: 'ocl', label: 'Other current liabilities', type: 'number', default: 150000, min: 0 },
    { key: 'sales', label: 'Yearly credit sales (optional)', type: 'number', default: 7500000, min: 0 },
    { key: 'cogs', label: 'Yearly cost of goods sold (optional)', type: 'number', default: 5000000, min: 0 },
  ],
  compute: (v) => {
    const c = v.currency;
    const ca = num(v.cash) + num(v.rec) + num(v.inv) + num(v.oca);
    const cl = num(v.pay) + num(v.std) + num(v.ocl);
    if (!(ca > 0) && !(cl > 0)) return bad('Enter your current assets and liabilities.');
    const wc = ca - cl;
    const cr = ca / cl;
    const dso = v.sales > 0 ? (num(v.rec) / v.sales) * 365 : NaN;
    const dio = v.cogs > 0 ? (num(v.inv) / v.cogs) * 365 : NaN;
    const dpo = v.cogs > 0 ? (num(v.pay) / v.cogs) * 365 : NaN;
    const cyc = dso + dio - dpo;
    return {
      results: [
        { label: 'Working capital', value: cur(wc, c, 0), big: true, hint: wc >= 0 ? 'short-term bills are covered' : 'short-term bills exceed short-term assets' },
        { label: 'Current ratio', value: cl ? fmt(cr, 2) : '—', hint: '1.2 to 2 is usually healthy' },
        { label: 'Quick ratio', value: cl ? fmt((num(v.cash) + num(v.rec)) / cl, 2) : '—', hint: 'without stock' },
        { label: 'Cash ratio', value: cl ? fmt(num(v.cash) / cl, 2) : '—' },
        { label: 'Cash conversion cycle', value: isNum(cyc) ? `${fmt(cyc, 0)} days` : '—', hint: 'days your cash is tied up' },
      ],
      element: col(
        cl ? gauge(cr, [{ to: 1, label: 'Tight', color: '#ef4444' }, { to: 1.2, label: 'Careful', color: '#f59e0b' }, { to: 2, label: 'Healthy', color: '#10b981' }, { to: 3, label: 'Idle money', color: '#0ea5e9' }], 0, 3) : null,
        dataTable(['Part of the cycle', 'Days'], [['Stock waits', isNum(dio) ? fmt(dio, 0) : '—'], ['+ Customers take to pay', isNum(dso) ? fmt(dso, 0) : '—'], ['− You take to pay suppliers', isNum(dpo) ? fmt(dpo, 0) : '—']], { title: 'Cash conversion cycle', foot: ['Total', isNum(cyc) ? fmt(cyc, 0) : '—'] }),
      ),
    };
  },
});

const runway = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'cash', label: 'Cash in the bank', type: 'number', default: 600000, min: 0 },
    { key: 'rev', label: 'Revenue per month', type: 'number', default: 25000, min: 0 },
    { key: 'exp', label: 'Expenses per month', type: 'number', default: 70000, min: 0 },
    { key: 'g', label: 'Revenue growth (% per month)', type: 'number', default: 6, step: 0.5 },
    { key: 'eg', label: 'Expense growth (% per month)', type: 'number', default: 1, step: 0.5 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.cash > 0) || !(v.exp >= 0)) return bad('Enter your cash balance and monthly expenses.');
    const burn = num(v.exp) - num(v.rev);
    const today = new Date();
    let cash = v.cash;
    let out = 0;
    let lasts = 0;
    let even = 0;
    let low = cash;
    const line = [cash];
    const rows: (string | number)[][] = [];
    for (let m = 1; m <= 120; m++) {
      const r = num(v.rev) * Math.pow(1 + num(v.g) / 100, m - 1);
      const e = num(v.exp) * Math.pow(1 + num(v.eg) / 100, m - 1);
      if (!even && r >= e) even = m;
      const before = cash;
      cash += r - e;
      low = Math.min(low, cash);
      if (m <= 36) {
        line.push(Math.max(0, cash));
        rows.push([monthLabel(addMonths(today, m - 1)), cur(r, c, 0), cur(e, c, 0), cur(e - r, c, 0), cur(Math.max(0, cash), c, 0)]);
      }
      if (cash <= 0) {
        out = m;
        lasts = m - 1 + before / (e - r);
        break;
      }
    }
    const simple = burn > 0 ? v.cash / burn : Infinity;
    return {
      results: [
        { label: 'Runway', value: out ? `${fmt(lasts, 1)} months` : 'Cash does not run out', big: true, hint: out ? `until about ${monthLabel(addMonths(today, out - 1))}, with growth` : 'within the next 10 years' },
        { label: 'Net burn per month', value: burn > 0 ? cur(burn, c, 0) : 'None', hint: burn > 0 ? 'expenses minus revenue today' : 'you are profitable' },
        { label: 'Gross burn per month', value: cur(num(v.exp), c, 0) },
        { label: 'Runway without growth', value: Number.isFinite(simple) ? `${fmt(simple, 1)} months` : '—' },
        { label: 'Break-even', value: even ? (even === 1 ? 'Now' : `In month ${even}`) : 'Not in sight' },
        ...(!out ? [{ label: 'Lowest cash level', value: cur(low, c, 0) }] : []),
      ],
      element: col(xyChart({ labels: line.map((_, i) => i), type: 'area', series: [{ name: 'Cash', values: line }], title: 'Cash by month' }), dataTable(['Month', 'Revenue', 'Expenses', 'Net burn', 'Cash left'], rows, { title: 'Forecast', csvName: 'runway.csv' })),
      note: 'Many founders start raising money with 6 to 9 months of runway left, because a round takes time.',
    };
  },
});

const mrr = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'start', label: 'MRR at the start of the month', type: 'number', default: 50000, min: 0 },
    { key: 'cust', label: 'Customers at the start', type: 'number', default: 500, min: 0 },
    { key: 'nc', label: 'New customers', type: 'number', default: 40, min: 0 },
    { key: 'nw', label: 'New MRR', type: 'number', default: 4200, min: 0 },
    { key: 'ex', label: 'Expansion MRR (upgrades)', type: 'number', default: 1800, min: 0 },
    { key: 'ct', label: 'Contraction MRR (downgrades)', type: 'number', default: 600, min: 0 },
    { key: 'lc', label: 'Customers lost', type: 'number', default: 15, min: 0 },
    { key: 'ch', label: 'Churned MRR', type: 'number', default: 1400, min: 0 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.start >= 0)) return bad('Enter the MRR at the start of the month.');
    const net = num(v.nw) + num(v.ex) - num(v.ct) - num(v.ch);
    const end = v.start + net;
    const customers = num(v.cust) + num(v.nc) - num(v.lc);
    if (end < 0 || customers < 0) return bad('You lost more than you had. Check the churn numbers.');
    const lost = num(v.ct) + num(v.ch);
    const quick = lost > 0 ? (num(v.nw) + num(v.ex)) / lost : Infinity;
    const g = v.start > 0 ? net / v.start : NaN;
    const steps: [string, number][] = [['Start', v.start], ['New', num(v.nw)], ['Expansion', num(v.ex)], ['Contraction', -num(v.ct)], ['Churn', -num(v.ch)], ['End', end]];
    const ys = Array.from({ length: 13 }, (_, i) => i);
    return {
      results: [
        { label: 'MRR now', value: cur(end, c, 0), big: true, hint: isNum(g) ? `${g >= 0 ? '+' : ''}${fmt(g * 100, 1)}% this month` : undefined },
        { label: 'ARR', value: cur(end * 12, c, 0), hint: 'MRR × 12' },
        { label: 'Net new MRR', value: cur(net, c, 0) },
        { label: 'Average per customer', value: customers > 0 ? cur(end / customers, c) : '—', hint: `${fmt(customers)} customers` },
        { label: 'Net revenue retention', value: v.start ? pct(((v.start + num(v.ex) - lost) / v.start) * 100, 1) : '—', hint: 'monthly, over 100% is excellent' },
        { label: 'Quick ratio', value: Number.isFinite(quick) ? fmt(quick, 1) : 'No losses', hint: '4 or more is strong growth' },
      ],
      element: col(
        dataTable(['Movement', 'MRR'], steps.map(([l, n]) => [l, cur(n, c, 0)]), { title: 'MRR movement', csvName: 'mrr.csv' }),
        isNum(g) ? xyChart({ labels: ys, type: 'area', series: [{ name: 'MRR if growth stays the same', values: ys.map((i) => end * Math.pow(1 + g, i)) }], title: 'Next 12 months' }) : null,
      ),
      note: 'Count yearly plans as price ÷ 12 and leave out one-time fees.',
    };
  },
});

const churn = calcTool({
  fields: [
    { key: 's', label: 'Customers at the start', type: 'number', default: 1200, min: 0 },
    { key: 'n', label: 'New customers in the period', type: 'number', default: 150, min: 0 },
    { key: 'l', label: 'Customers lost in the period', type: 'number', default: 48, min: 0 },
    { key: 'p', label: 'Period', type: 'select', options: [{ value: '1', label: 'Month' }, { value: '3', label: 'Quarter' }, { value: '12', label: 'Year' }], default: '1' },
    { key: 'arpu', label: 'Average revenue per customer per month', type: 'number', default: 500, min: 0 },
    { key: 'gm', label: 'Gross margin (%)', type: 'number', default: 80, min: 0, max: 100 },
    currencyField('INR'),
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.s > 0)) return bad('Enter the number of customers at the start.');
    if (!(v.l >= 0)) return bad('Enter how many customers you lost.');
    if (v.l > v.s + num(v.n)) return bad('You cannot lose more customers than you had.');
    const rate = Math.min(1, v.l / v.s);
    const m = 1 - Math.pow(1 - rate, 1 / Number(v.p));
    const y = 1 - Math.pow(1 - m, 12);
    const life = m > 0 ? 1 / m : Infinity;
    const val = num(v.arpu) * (num(v.gm, 100) / 100);
    const ys = Array.from({ length: 25 }, (_, i) => i);
    return {
      results: [
        { label: 'Churn rate', value: pct(rate * 100), big: true, hint: `per ${v.p === '1' ? 'month' : v.p === '3' ? 'quarter' : 'year'}` },
        { label: 'Retention', value: pct((1 - rate) * 100) },
        { label: 'Monthly churn', value: pct(m * 100) },
        { label: 'Yearly churn', value: pct(y * 100, 1) },
        { label: 'Average customer lifetime', value: Number.isFinite(life) ? `${fmt(life, 1)} months` : 'No churn' },
        { label: 'Lifetime value', value: Number.isFinite(life) ? cur(val * life, c, 0) : '—', hint: 'margin × lifetime' },
        { label: 'Customers at the end', value: fmt(v.s + num(v.n) - v.l) },
      ],
      element: xyChart({ labels: ys, type: 'line', series: [{ name: 'Left from today’s customers', values: ys.map((i) => v.s * Math.pow(1 - m, i)) }, { name: 'With half the churn', values: ys.map((i) => v.s * Math.pow(1 - m / 2, i)) }], title: 'Customers remaining over 24 months' }),
      note: 'Churn = customers lost ÷ customers at the start. Yearly churn compounds: 5% a month is about 46% a year, not 60%.',
    };
  },
});

const nps = calcTool({
  fields: [
    { key: 'mode', label: 'I have', type: 'segmented', options: [{ value: 'list', label: 'Every score' }, { value: 'count', label: 'Counts' }], default: 'list' },
    { key: 'list', label: 'Scores from 0 to 10', type: 'textarea', rows: 6, default: '10 9 9 8 10 7 6 9 10 3 8 9 10 5 9 7 10 9 8 10 2 9 10 8 9', hint: 'Separated by spaces, commas or lines. Paste a spreadsheet column.', showIf: (v) => v.mode === 'list' },
    { key: 'p', label: 'Promoters (9–10)', type: 'number', default: 60, min: 0, showIf: (v) => v.mode === 'count' },
    { key: 'a', label: 'Passives (7–8)', type: 'number', default: 25, min: 0, showIf: (v) => v.mode === 'count' },
    { key: 'd', label: 'Detractors (0–6)', type: 'number', default: 15, min: 0, showIf: (v) => v.mode === 'count' },
  ],
  compute: (v) => {
    let p = Math.max(0, num(v.p));
    let a = Math.max(0, num(v.a));
    let d = Math.max(0, num(v.d));
    const dist = new Array<number>(11).fill(0);
    let skipped = 0;
    if (v.mode === 'list') {
      for (const t of String(v.list).split(/[\s,;]+/).filter(Boolean)) {
        const n = Number(t);
        if (Number.isInteger(n) && n >= 0 && n <= 10) dist[n]++;
        else skipped++;
      }
      d = dist.slice(0, 7).reduce((x, y) => x + y, 0);
      a = dist[7] + dist[8];
      p = dist[9] + dist[10];
    }
    const n = p + a + d;
    if (!n) return bad(v.mode === 'list' ? 'Paste scores between 0 and 10.' : 'Enter how many people gave each score.');
    const s = ((p - d) / n) * 100;
    const me = 1.96 * Math.sqrt(((p + d) / n - ((p - d) / n) ** 2) / n) * 100;
    return {
      results: [
        { label: 'Net Promoter Score', value: `${Math.round(s) > 0 ? '+' : ''}${fmt(Math.round(s) || 0, 0)}`, big: true, hint: s >= 70 ? 'world class' : s >= 50 ? 'excellent' : s >= 30 ? 'great' : s >= 0 ? 'good, room to grow' : 'needs work' },
        { label: 'Promoters', value: pct((p / n) * 100, 1), hint: `${fmt(p)} people` },
        { label: 'Passives', value: pct((a / n) * 100, 1), hint: `${fmt(a)} people` },
        { label: 'Detractors', value: pct((d / n) * 100, 1), hint: `${fmt(d)} people` },
        { label: 'Margin of error', value: `±${fmt(me, 1)}`, hint: `95% confidence, ${fmt(n)} responses` },
      ],
      element: col(
        gauge(s, [{ to: 0, label: 'Below 0', color: '#ef4444' }, { to: 30, label: '0–30', color: '#f59e0b' }, { to: 70, label: '30–70', color: '#84cc16' }, { to: 100, label: '70+', color: '#10b981' }], -100, 100),
        v.mode === 'list' ? xyChart({ labels: dist.map((_, i) => i), series: [{ name: 'Responses', values: dist }], title: 'Responses by score' }) : donutChart([{ label: 'Promoters', value: p, color: '#10b981' }, { label: 'Passives', value: a, color: '#f59e0b' }, { label: 'Detractors', value: d, color: '#ef4444' }]),
      ),
      note: `NPS = % promoters − % detractors, from −100 to +100.${skipped ? ` ${skipped} value${skipped === 1 ? ' was' : 's were'} skipped because they are not whole numbers from 0 to 10.` : ''}`,
    };
  },
});

/** Standard normal CDF (Abramowitz and Stegun 7.1.26 based, error below 1.5e-7). */
function phi(z: number) {
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const erf = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return z >= 0 ? 0.5 + erf / 2 : 0.5 - erf / 2;
}
const ZT: Record<string, number> = { '90': 1.6449, '95': 1.96, '99': 2.5758 };
const abtest = calcTool({
  fields: [
    { key: 'na', label: 'A: visitors', type: 'number', default: 5000, min: 0 },
    { key: 'ca', label: 'A: conversions', type: 'number', default: 200, min: 0 },
    { key: 'nb', label: 'B: visitors', type: 'number', default: 5000, min: 0 },
    { key: 'cb', label: 'B: conversions', type: 'number', default: 250, min: 0 },
    { key: 'conf', label: 'Confidence needed', type: 'segmented', options: ['90', '95', '99'].map((x) => ({ value: x, label: `${x}%` })), default: '95' },
  ],
  compute: (v) => {
    const { na, ca, nb, cb } = v;
    if (![na, ca, nb, cb].every(isNum) || !(na > 0) || !(nb > 0) || ca < 0 || cb < 0) return bad('Enter visitors and conversions for both versions.');
    if (ca > na || cb > nb) return bad('Conversions cannot be higher than visitors.');
    const pa = ca / na;
    const pb = cb / nb;
    const pool = (ca + cb) / (na + nb);
    const se0 = Math.sqrt(pool * (1 - pool) * (1 / na + 1 / nb));
    if (!(se0 > 0)) return bad('Both versions converted nobody or everybody, so there is nothing to compare yet.');
    const z = (pb - pa) / se0;
    const p = Math.min(1, 2 * (1 - phi(Math.abs(z))));
    const alpha = 1 - Number(v.conf) / 100;
    const se = Math.sqrt((pa * (1 - pa)) / na + (pb * (1 - pb)) / nb);
    const zc = ZT[v.conf];
    const sig = p < alpha;
    const small = Math.min(ca, na - ca, cb, nb - cb) < 5;
    const need = pa !== pb ? Math.ceil((((zc + 0.8416) ** 2) * (pa * (1 - pa) + pb * (1 - pb))) / (pb - pa) ** 2) : Infinity;
    return {
      results: [
        { label: 'Result', value: sig ? `${pb > pa ? 'B' : 'A'} wins` : 'No clear winner yet', big: true, hint: sig ? `significant at ${v.conf}%` : `not significant at ${v.conf}%` },
        { label: 'Lift of B over A', value: pa > 0 ? `${pb >= pa ? '+' : ''}${fmt((pb / pa - 1) * 100, 1)}%` : '—' },
        { label: 'p-value', value: p < 0.0001 ? '< 0.0001' : fmt(p, 4), hint: 'two-sided z-test' },
        { label: 'Confidence', value: pct(Math.min(99.99, (1 - p) * 100), 2) },
        { label: 'Conversion rates', value: `${fmt(pa * 100, 2)}% vs ${fmt(pb * 100, 2)}%`, hint: 'A vs B' },
        { label: 'True difference', value: `${fmt((pb - pa - zc * se) * 100, 2)} to ${fmt((pb - pa + zc * se) * 100, 2)} points`, hint: `${v.conf}% confidence interval` },
      ],
      element: dataTable(['Version', 'Visitors', 'Conversions', 'Rate', `${v.conf}% range`], ([['A', na, ca, pa], ['B', nb, cb, pb]] as [string, number, number, number][]).map(([l, n, c, r]) => { const e = zc * Math.sqrt((r * (1 - r)) / n); return [l, fmt(n), fmt(c), pct(r * 100), `${fmt(Math.max(0, r - e) * 100, 2)}% – ${fmt(Math.min(1, r + e) * 100, 2)}%`]; }), { title: 'Details', csvName: 'ab-test.csv' }),
      note: `${small ? 'There are fewer than 5 conversions or non-conversions in one version, so the test is unreliable. ' : ''}${Number.isFinite(need) ? `To detect a difference of this size with 80% power you need about ${fmt(need)} visitors per version. ` : ''}Decide the sample size before you start; stopping as soon as the result looks good creates false winners.`,
    };
  },
});

const emailRoi = calcTool({
  fields: [
    currencyField('INR'),
    { key: 'sent', label: 'Emails sent', type: 'number', default: 20000, min: 0 },
    { key: 'bounce', label: 'Bounce rate (%)', type: 'number', default: 2, min: 0, max: 100, step: 0.1 },
    { key: 'open', label: 'Open rate (%)', type: 'number', default: 25, min: 0, max: 100, step: 0.5 },
    { key: 'ctr', label: 'Click rate (% of delivered)', type: 'number', default: 3, min: 0, max: 100, step: 0.1 },
    { key: 'cvr', label: 'Buyers (% of clicks)', type: 'number', default: 4, min: 0, max: 100, step: 0.1 },
    { key: 'aov', label: 'Average order value', type: 'number', default: 1200, min: 0 },
    { key: 'gm', label: 'Gross margin (%)', type: 'number', default: 50, min: 0, max: 100 },
    { key: 'tool', label: 'Email software cost', type: 'number', default: 3000, min: 0 },
    { key: 'work', label: 'Writing and design cost', type: 'number', default: 4000, min: 0 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.sent > 0)) return bad('Enter how many emails you sent.');
    const del = v.sent * (1 - num(v.bounce) / 100);
    const opens = (del * num(v.open)) / 100;
    const cl = (del * num(v.ctr)) / 100;
    const ord = (cl * num(v.cvr)) / 100;
    const rev = ord * num(v.aov);
    const cost = num(v.tool) + num(v.work);
    const profit = (rev * num(v.gm, 100)) / 100 - cost;
    const be = v.aov > 0 && v.gm > 0 ? cost / ((v.aov * v.gm) / 100) : NaN;
    return {
      results: [
        { label: 'Return on investment', value: cost > 0 ? pct((profit / cost) * 100, 0) : '—', big: true, hint: 'profit after costs ÷ costs' },
        { label: 'Revenue', value: cur(rev, c, 0), hint: cost > 0 ? `${cur(rev / cost, c)} for every ${cur(1, c, 0)} spent` : undefined },
        { label: profit >= 0 ? 'Profit' : 'Loss', value: cur(profit, c, 0) },
        { label: 'Revenue per email', value: cur(rev / v.sent, c, 3) },
        { label: 'Cost per order', value: ord > 0 ? cur(cost / ord, c) : '—' },
        { label: 'Orders to break even', value: isNum(be) ? fmt(Math.ceil(be)) : '—' },
      ],
      element: dataTable(['Step', 'People', 'Share of sent'], ([['Sent', v.sent], ['Delivered', del], ['Opened', opens], ['Clicked', cl], ['Bought', ord]] as [string, number][]).map(([l, n]) => [l, fmt(n, n < 50 ? 1 : 0), pct((n / v.sent) * 100, 2)]), { title: 'Funnel', csvName: 'email-funnel.csv' }),
      note: 'Open rates are inflated by privacy features that open mail automatically, so clicks and orders are the safer numbers to watch.',
    };
  },
});

const employee = calcTool({
  fields: [
    { key: 'where', label: 'Country rules', type: 'select', options: [{ value: 'in', label: 'India (PF, ESI, gratuity)' }, { value: 'us', label: 'United States (FICA, FUTA, SUTA)' }, { value: 'x', label: 'Other (enter a rate)' }], default: 'in' },
    { key: 'sal', label: 'Gross salary per month (India: basic + allowances)', type: 'number', default: 40000, min: 0, showIf: (v) => v.where === 'in' },
    { key: 'basic', label: 'Basic + DA (% of gross)', type: 'number', default: 50, min: 1, max: 100, showIf: (v) => v.where === 'in' },
    { key: 'cap', label: 'Limit PF wage to the legal ceiling', type: 'checkbox', default: true, showIf: (v) => v.where === 'in' },
    { key: 'pfcap', label: 'PF wage ceiling per month', type: 'number', default: 25000, min: 0, showIf: (v) => v.where === 'in', hint: '25,000 since 17 September 2026, 15,000 before' },
    { key: 'year', label: 'Gross salary per year', type: 'number', default: 65000, min: 0, showIf: (v) => v.where !== 'in' },
    { key: 'base', label: 'Social Security wage limit', type: 'number', default: new Date().getFullYear() > 2026 ? 192300 : 184500, min: 0, showIf: (v) => v.where === 'us', hint: '184,500 for 2026, 192,300 for 2027; check ssa.gov for later years' },
    { key: 'suta', label: 'State unemployment rate (%)', type: 'number', default: 2.7, min: 0, step: 0.1, showIf: (v) => v.where === 'us', hint: 'On the first 7,000 here; states differ' },
    { key: 'rate', label: 'Employer taxes and contributions (%)', type: 'number', default: 20, min: 0, showIf: (v) => v.where === 'x' },
    { key: 'cur', label: 'Currency', type: 'select', options: ['EUR', 'GBP', 'USD', 'AED', 'AUD', 'CAD', 'SGD'], default: 'EUR', showIf: (v) => v.where === 'x' },
    { key: 'ben', label: 'Insurance and benefits per year', type: 'number', default: 12000, min: 0 },
    { key: 'bonus', label: 'Bonus per year', type: 'number', default: 0, min: 0 },
    { key: 'equip', label: 'Laptop, software, desk per year', type: 'number', default: 30000, min: 0, showIf: (v) => v.where === 'in' },
    { key: 'equip2', label: 'Laptop, software, desk per year', type: 'number', default: 1500, min: 0, showIf: (v) => v.where !== 'in' },
    { key: 'hire', label: 'Hiring and training (one time)', type: 'number', default: 25000, min: 0, showIf: (v) => v.where === 'in' },
    { key: 'hire2', label: 'Hiring and training (one time)', type: 'number', default: 4000, min: 0, showIf: (v) => v.where !== 'in' },
    { key: 'off', label: 'Paid days off per year (leave + holidays)', type: 'number', default: 30, min: 0, max: 200 },
    { key: 'hpd', label: 'Hours per day', type: 'number', default: 8, min: 1, max: 24 },
  ],
  compute: (v) => {
    const c = v.where === 'in' ? 'INR' : v.where === 'us' ? 'USD' : v.cur;
    const year = v.where === 'in' ? num(v.sal) * 12 : num(v.year);
    if (!(year > 0)) return bad('Enter the salary.');
    const parts: [string, number][] = [['Salary', year]];
    if (v.where === 'in') {
      const basic = (num(v.sal) * num(v.basic, 50)) / 100;
      const ceil = v.pfcap > 0 ? v.pfcap : 25000;
      const pfw = v.cap ? Math.min(basic, ceil) : basic;
      parts.push(['Employer PF (12%)', pfw * 0.12 * 12], ['EDLI and PF admin (1%)', pfw * 0.005 * 12 + Math.min(pfw, ceil) * 0.005 * 12], ['Gratuity (4.81% of basic)', basic * 0.0481 * 12]);
      if (v.sal <= 21000) parts.push(['Employer ESI (3.25%)', num(v.sal) * 0.0325 * 12]);
    } else if (v.where === 'us') {
      const pay = year + num(v.bonus);
      parts.push(['Social Security (6.2%)', Math.min(pay, num(v.base, Infinity)) * 0.062], ['Medicare (1.45%)', pay * 0.0145], ['FUTA (0.6% of 7,000)', Math.min(pay, 7000) * 0.006], ['State unemployment', (Math.min(pay, 7000) * num(v.suta)) / 100]);
    } else parts.push(['Employer contributions', ((year + num(v.bonus)) * num(v.rate)) / 100]);
    parts.push(['Benefits', num(v.ben)], ['Bonus', num(v.bonus)], ['Equipment', num(v.where === 'in' ? v.equip : v.equip2)]);
    const total = parts.reduce((a, x) => a + x[1], 0);
    const days = 260 - Math.min(200, num(v.off));
    const hours = days * num(v.hpd, 8);
    return {
      results: [
        { label: 'Real cost per year', value: cur(total, c, 0), big: true, hint: `${fmt(total / year, 2)}× the salary` },
        { label: 'Real cost per month', value: cur(total / 12, c, 0) },
        { label: 'First year with hiring', value: cur(total + num(v.where === 'in' ? v.hire : v.hire2), c, 0) },
        { label: 'Cost per working hour', value: cur(total / hours, c), hint: `${fmt(hours)} productive hours a year` },
        { label: 'On top of salary', value: cur(total - year, c, 0) },
      ],
      element: col(
        donutChart(parts.filter((p) => p[1] > 0).map(([label, value]) => ({ label, value })), { format: (n) => cur(n, c, 0) }),
        dataTable(['Cost', 'Per month', 'Per year'], parts.filter((p) => p[1] > 0).map(([l, x]) => [l, cur(x / 12, c, 0), cur(x, c, 0)]), { title: 'Breakdown', csvName: 'employee-cost.csv', foot: ['Total', cur(total / 12, c, 0), cur(total, c, 0)] }),
      ),
      note: v.where === 'in' ? 'ESI applies when gross pay is 21,000 a month or less. PF is normally required for firms with 20 or more staff. Rates and ceilings change, so check the EPFO and ESIC websites or ask your accountant.' : 'An estimate for planning. Confirm rates with a payroll provider before you make an offer.',
    };
  },
});

export default {
  'inventory-turnover': inventory,
  'reorder-point': reorder,
  'eoq-calculator': eoq,
  'gross-profit': grossProfit,
  'ebitda-calculator': ebitda,
  'working-capital': working,
  'burn-rate-runway': runway,
  'saas-mrr-calculator': mrr,
  'churn-rate': churn,
  'nps-score-calculator': nps,
  'ab-test-significance': abtest,
  'email-marketing-roi': emailRoi,
  'employee-cost-calculator': employee,
};
