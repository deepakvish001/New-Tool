/** Investing and trading calculators. */
import { calcTool } from '../../lib/factories';
import { fmt, pct } from '../../lib/ui';
import { currencyField, cur, isNum, dataTable, xyChart, donutChart, col } from './_kit';
import { rowTool, num, bad } from './_money-ui';

const signed = (n: number, c: string) => (n > 0 ? '+' : '') + cur(n, c);

// ---------------------------------------------------------------------------
const stockAverage = rowTool({
  rowsTitle: 'Your purchases',
  addLabel: 'Add purchase',
  store: 'money-stock-average',
  fields: [
    currencyField('INR'),
    { key: 'price', label: 'Current price', type: 'number', default: 410, min: 0 },
    { key: 'target', label: 'Target average (optional)', type: 'number', default: 430, min: 0, hint: 'How much more to buy at the current price' },
  ],
  cols: [
    { key: 'qty', label: 'Quantity', type: 'number' },
    { key: 'price', label: 'Price per share', type: 'number' },
    { key: 'amt', label: 'Amount', type: 'computed', compute: (r) => (num(r.qty) && num(r.price) ? fmt(num(r.qty) * num(r.price)) : '') },
  ],
  initial: [
    { qty: 50, price: 500 },
    { qty: 50, price: 440 },
    { qty: 100, price: 420 },
  ],
  blank: () => ({ qty: NaN, price: NaN }),
  compute: (rows, v) => {
    const c = v.currency;
    if (rows.some((r) => num(r.qty) < 0 || num(r.price) < 0)) return bad('Quantities and prices cannot be negative.');
    const used = rows.filter((r) => num(r.qty) > 0 && isNum(r.price));
    if (!used.length) return bad('Add at least one purchase with a quantity and a price.');
    const q = used.reduce((a, r) => a + r.qty, 0);
    const cost = used.reduce((a, r) => a + r.qty * r.price, 0);
    const avg = cost / q;
    const p = v.price;
    const results = [
      { label: 'Average price', value: cur(avg, c), big: true },
      { label: 'Total shares', value: fmt(q, 6) },
      { label: 'Total invested', value: cur(cost, c) },
    ];
    let note = 'Average price = total amount invested ÷ total shares. Brokerage and taxes are not included.';
    if (p > 0) {
      const pl = q * p - cost;
      results.push({ label: 'Current value', value: cur(q * p, c) }, { label: 'Profit / loss', value: `${signed(pl, c)} (${pct(cost ? (pl / cost) * 100 : 0)})` });
      const t = v.target;
      if (t > 0 && Math.abs(t - avg) > 1e-9) {
        const need = (q * (avg - t)) / (t - p);
        if (Number.isFinite(need) && need > 0) results.push({ label: `Buy to reach ${cur(t, c)}`, value: `${fmt(Math.ceil(need - 1e-9))} shares`, hint: `${cur(Math.ceil(need - 1e-9) * p, c)} at the current price` } as any);
        else note += ' The target average cannot be reached by buying at the current price: it must lie between the current price and your average.';
      }
    }
    let tq = 0;
    let tc = 0;
    return {
      results,
      note,
      elements: [
        dataTable(
          ['Purchase', 'Quantity', 'Price', 'Total shares', 'Average after'],
          used.map((r, i) => {
            tq += r.qty;
            tc += r.qty * r.price;
            return [`#${i + 1}`, fmt(r.qty, 6), cur(r.price, c), fmt(tq, 6), cur(tc / tq, c)];
          }),
          { title: 'Running average', csvName: 'stock-average.csv' },
        ),
      ],
    };
  },
});

// ---------------------------------------------------------------------------
const stockProfit = calcTool({
  fields: [
    currencyField('INR'),
    { key: 'qty', label: 'Number of shares', type: 'number', default: 100, min: 0 },
    { key: 'buy', label: 'Buy price', type: 'number', default: 250, min: 0 },
    { key: 'sell', label: 'Sell price', type: 'number', default: 310, min: 0 },
    { key: 'feeType', label: 'Charges as', type: 'segmented', options: [{ value: 'pct', label: '% of trade' }, { value: 'amt', label: 'Fixed amount' }], default: 'pct' },
    { key: 'buyFee', label: 'Buy charges', type: 'number', default: 0.12, min: 0, step: 0.01 },
    { key: 'sellFee', label: 'Sell charges', type: 'number', default: 0.12, min: 0, step: 0.01 },
    { key: 'div', label: 'Dividends received', type: 'number', default: 0, min: 0 },
    { key: 'tax', label: 'Tax on gain (%)', type: 'number', default: 0, min: 0, max: 100 },
    { key: 'days', label: 'Days held', type: 'number', default: 200, min: 1 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.qty > 0) || !(v.buy > 0)) return bad('Enter the number of shares and the buy price.');
    if (!(v.sell >= 0)) return bad('Enter the sell price.');
    const fees = (amt: number, f: number) => (v.feeType === 'pct' ? (amt * num(f)) / 100 : num(f));
    const buyAmt = v.qty * v.buy;
    const sellAmt = v.qty * v.sell;
    const bf = fees(buyAmt, v.buyFee);
    const sf = fees(sellAmt, v.sellFee);
    const cost = buyAmt + bf;
    const gain = sellAmt - sf - cost;
    const tax = Math.max(0, gain) * (num(v.tax) / 100);
    const net = gain - tax + num(v.div);
    const roi = (net / cost) * 100;
    const be = v.feeType === 'pct' ? cost / (v.qty * (1 - Math.min(99, num(v.sellFee)) / 100)) : (cost + num(v.sellFee)) / v.qty;
    const annual = v.days > 0 && net / cost > -1 ? (Math.pow(1 + net / cost, 365 / v.days) - 1) * 100 : NaN;
    return {
      results: [
        { label: net >= 0 ? 'Net profit' : 'Net loss', value: cur(net, c), big: true, hint: `${fmt(roi)}% return on ${cur(cost, c)}` },
        { label: 'Break-even sell price', value: cur(be, c), hint: 'after charges, before tax' },
        { label: 'Total charges', value: cur(bf + sf, c) },
        { label: 'Tax on gain', value: cur(tax, c) },
        { label: 'Annualised return', value: v.days >= 30 ? pct(annual) : '—', hint: v.days >= 30 ? `over ${fmt(v.days)} days` : 'shown for 30 days or more' },
      ],
      element: dataTable(
        ['Sell price', 'Change', 'Profit / loss'],
        [-20, -10, -5, 0, 5, 10, 20, 30, 50].map((d) => {
          const p = v.buy * (1 + d / 100);
          const a = p * v.qty;
          return [cur(p, c), `${d}%`, signed(a - fees(a, v.sellFee) - cost, c)];
        }),
        { title: 'What if you sell at…' },
      ),
      note: 'The what-if table includes charges but not tax or dividends.',
    };
  },
});

// ---------------------------------------------------------------------------
const dividend = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'invest', label: 'Amount invested', type: 'number', default: 10000, min: 0 },
    { key: 'price', label: 'Share price', type: 'number', default: 50, min: 0 },
    { key: 'dps', label: 'Annual dividend per share', type: 'number', default: 2, min: 0, step: 0.01 },
    { key: 'freq', label: 'Paid', type: 'select', options: [{ value: '1', label: 'Yearly' }, { value: '2', label: 'Half-yearly' }, { value: '4', label: 'Quarterly' }, { value: '12', label: 'Monthly' }], default: '4' },
    { key: 'dg', label: 'Dividend growth (% per year)', type: 'number', default: 4 },
    { key: 'pg', label: 'Share price growth (% per year)', type: 'number', default: 4 },
    { key: 'tax', label: 'Tax on dividends (%)', type: 'number', default: 0, min: 0, max: 100 },
    { key: 'years', label: 'Years', type: 'range', min: 1, max: 40, default: 10, unit: ' yr' },
    { key: 'drip', label: 'Reinvest dividends', type: 'checkbox', default: true },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.invest > 0) || !(v.price > 0)) return bad('Enter the amount invested and the share price.');
    if (!(v.dps >= 0)) return bad('Enter the yearly dividend per share.');
    const f = Number(v.freq);
    const taxF = 1 - Math.min(100, Math.max(0, num(v.tax))) / 100;
    const start = v.invest / v.price;
    let shares = start;
    let cash = 0;
    let total = 0;
    const rows: { y: number; inc: number; shares: number; value: number }[] = [];
    for (let y = 1; y <= v.years; y++) {
      const dps = v.dps * Math.pow(1 + num(v.dg) / 100, y - 1);
      let inc = 0;
      for (let k = 1; k <= f; k++) {
        const pay = ((shares * dps) / f) * taxF;
        inc += pay;
        const p = v.price * Math.pow(1 + num(v.pg) / 100, y - 1 + k / f);
        if (v.drip && p > 0) shares += pay / p;
        else cash += pay;
      }
      total += inc;
      rows.push({ y, inc, shares, value: shares * v.price * Math.pow(1 + num(v.pg) / 100, y) + cash });
    }
    const last = rows[rows.length - 1];
    if (!last || !Number.isFinite(last.value)) return bad('These growth rates are too large to calculate.');
    const annual = start * v.dps * taxF;
    return {
      results: [
        { label: 'Dividend yield', value: pct((v.dps / v.price) * 100), big: true },
        { label: 'Income in the first year', value: cur(annual, c), hint: v.drip ? 'before reinvesting' : `${cur(annual / f, c)} per payment` },
        { label: `Dividends over ${v.years} yr`, value: cur(total, c) },
        { label: `Value after ${v.years} yr`, value: cur(last.value, c), hint: v.drip ? `${fmt(last.shares, 2)} shares` : 'shares plus cash dividends' },
        { label: 'Yield on cost in the last year', value: pct((last.inc / v.invest) * 100) },
      ],
      element: col(
        xyChart({ labels: rows.map((r) => r.y), series: [{ name: 'Dividend income per year', values: rows.map((r) => r.inc) }], title: 'Income by year' }),
        dataTable(['Year', 'Dividends', 'Shares', 'Total value'], rows.map((r) => [r.y, cur(r.inc, c), fmt(r.shares, 3), cur(r.value, c)]), { title: 'Year by year', csvName: 'dividends.csv' }),
      ),
      note: 'Growth rates are assumptions, not a forecast. Dividends can be cut at any time.',
    };
  },
});

// ---------------------------------------------------------------------------
const crypto_ = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'invest', label: 'Amount invested', type: 'number', default: 1000, min: 0 },
    { key: 'buy', label: 'Buy price per coin', type: 'number', default: 40000, min: 0 },
    { key: 'sell', label: 'Sell price per coin', type: 'number', default: 60000, min: 0 },
    { key: 'bf', label: 'Buy fee (%)', type: 'number', default: 0.5, min: 0, max: 100, step: 0.01 },
    { key: 'sf', label: 'Sell fee (%)', type: 'number', default: 0.5, min: 0, max: 100, step: 0.01 },
    { key: 'tax', label: 'Tax on profit (%)', type: 'number', default: 0, min: 0, max: 100, hint: 'India: 30% plus cess on crypto gains' },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.invest > 0) || !(v.buy > 0)) return bad('Enter the amount invested and the buy price.');
    if (!(v.sell >= 0)) return bad('Enter the sell price.');
    const bf = num(v.bf) / 100;
    const sf = num(v.sf) / 100;
    if (bf >= 1 || sf >= 1) return bad('Fees must be below 100%.');
    const coins = (v.invest * (1 - bf)) / v.buy;
    const out = (p: number) => coins * p * (1 - sf);
    const profit = out(v.sell) - v.invest;
    const tax = (Math.max(0, profit) * num(v.tax)) / 100;
    const net = profit - tax;
    const small = (p: number) => cur(p, c, p < 1 ? 8 : 2);
    return {
      results: [
        { label: net >= 0 ? 'Net profit' : 'Net loss', value: cur(net, c), big: true, hint: `${fmt((net / v.invest) * 100)}% return` },
        { label: 'Coins bought', value: fmt(coins, 8) },
        { label: 'You receive', value: cur(out(v.sell) - tax, c), hint: 'after fees and tax' },
        { label: 'Break-even price', value: small(v.invest / (coins * (1 - sf))) },
        { label: 'Total fees', value: cur(v.invest * bf + coins * v.sell * sf, c) },
      ],
      element: dataTable(
        ['Coin price', 'Multiple', 'Profit / loss', 'Return'],
        [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 5, 10].map((m) => [small(v.buy * m), `${m}×`, signed(out(v.buy * m) - v.invest, c), pct((out(v.buy * m) / v.invest - 1) * 100)]),
        { title: 'Profit at other prices (before tax)', csvName: 'crypto-profit.csv' },
      ),
    };
  },
});

// ---------------------------------------------------------------------------
const positionSize = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'acc', label: 'Account size', type: 'number', default: 10000, min: 0 },
    { key: 'risk', label: 'Risk per trade (%)', type: 'number', default: 1, min: 0, max: 100, step: 0.1 },
    { key: 'entry', label: 'Entry price', type: 'number', default: 100, min: 0 },
    { key: 'stop', label: 'Stop-loss price', type: 'number', default: 95, min: 0 },
    { key: 'target', label: 'Target price (optional)', type: 'number', default: 112, min: 0 },
    { key: 'lot', label: 'Lot size', type: 'number', default: 1, min: 0, hint: 'Shares are rounded down to this multiple. Use 0.001 for fractions.' },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.acc > 0)) return bad('Enter your account size.');
    if (!(v.risk > 0 && v.risk <= 100)) return bad('Risk per trade must be between 0 and 100%.');
    if (!(v.entry > 0) || !(v.stop >= 0)) return bad('Enter an entry price and a stop-loss price.');
    const per = Math.abs(v.entry - v.stop);
    if (!per) return bad('Entry and stop-loss prices must be different.');
    const long = v.stop < v.entry;
    const riskAmt = (v.acc * v.risk) / 100;
    const lot = v.lot > 0 ? v.lot : 1;
    const size = Math.floor(riskAmt / per / lot + 1e-9) * lot;
    const value = size * v.entry;
    const res = [
      { label: 'Position size', value: `${fmt(size, 6)} units`, big: true, hint: long ? 'Long trade (stop below entry)' : 'Short trade (stop above entry)' },
      { label: 'Position value', value: cur(value, c), hint: `${fmt((value / v.acc) * 100, 1)}% of account` },
      { label: 'Loss if stopped out', value: cur(size * per, c), hint: `limit ${cur(riskAmt, c)}` },
      { label: 'Stop distance', value: pct((per / v.entry) * 100) },
    ];
    if (v.target > 0) {
      const rew = long ? v.target - v.entry : v.entry - v.target;
      if (rew > 0) res.push({ label: 'Profit at target', value: cur(rew * size, c), hint: `risk : reward 1 : ${fmt(rew / per)}` });
    }
    if (value > v.acc) res.push({ label: 'Leverage needed', value: `${fmt(value / v.acc)}×` });
    return {
      results: res,
      element: dataTable(
        ['Risk', 'Amount at risk', 'Position size', 'Position value'],
        [0.25, 0.5, 1, 1.5, 2, 3, 5].map((r) => {
          const s = Math.floor((v.acc * r) / 100 / per / lot + 1e-9) * lot;
          return [`${r}%`, cur((v.acc * r) / 100, c), fmt(s, 6), cur(s * v.entry, c)];
        }),
        { title: 'Other risk levels' },
      ),
      note: size === 0 ? 'The amount at risk is smaller than the loss on one lot. Use a tighter stop, a smaller lot or skip the trade.' : 'Position size = (account × risk %) ÷ distance between entry and stop. Slippage and gaps can make the real loss larger.',
    };
  },
});

// ---------------------------------------------------------------------------
const riskReward = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'entry', label: 'Entry price', type: 'number', default: 100, min: 0 },
    { key: 'stop', label: 'Stop-loss price', type: 'number', default: 95, min: 0 },
    { key: 'target', label: 'Target price', type: 'number', default: 115, min: 0 },
    { key: 'qty', label: 'Quantity', type: 'number', default: 50, min: 0 },
    { key: 'win', label: 'Your win rate', type: 'range', min: 0, max: 100, default: 45, unit: '%' },
  ],
  compute: (v) => {
    const c = v.currency;
    if (![v.entry, v.stop, v.target].every(isNum)) return bad('Enter entry, stop-loss and target prices.');
    const long = v.target > v.entry;
    const risk = long ? v.entry - v.stop : v.stop - v.entry;
    const reward = Math.abs(v.target - v.entry);
    if (!(reward > 0)) return bad('The target must be different from the entry price.');
    if (!(risk > 0)) return bad(long ? 'For a long trade the stop-loss must be below the entry price.' : 'For a short trade the stop-loss must be above the entry price.');
    const ratio = reward / risk;
    const w = v.win / 100;
    const q = num(v.qty);
    const ev = (w * reward - (1 - w) * risk) * q;
    return {
      results: [
        { label: 'Risk : reward', value: `1 : ${fmt(ratio)}`, big: true, hint: long ? 'Long trade' : 'Short trade' },
        { label: 'Break-even win rate', value: pct(100 / (1 + ratio), 1), hint: 'win more often than this to make money' },
        { label: 'Possible loss', value: cur(risk * q, c), hint: `${cur(risk, c)} per unit` },
        { label: 'Possible profit', value: cur(reward * q, c), hint: `${cur(reward, c)} per unit` },
        { label: `Average result at ${v.win}% wins`, value: cur(ev, c), hint: ev >= 0 ? 'positive expectancy' : 'negative expectancy' },
      ],
      element: col(
        donutChart([{ label: 'Risk', value: risk, color: '#ef4444' }, { label: 'Reward', value: reward, color: '#10b981' }], { format: (n) => cur(n, c) }),
        dataTable(['Risk : reward', 'Break-even win rate'], [0.5, 1, 1.5, 2, 3, 4, 5].map((r) => [`1 : ${r}`, pct(100 / (1 + r), 1)]), { title: 'Win rate needed' }),
      ),
    };
  },
});

// ---------------------------------------------------------------------------
const PAIRS: Record<string, { pip: number; price: number }> = {
  'EUR/USD': { pip: 0.0001, price: 1.1 },
  'GBP/USD': { pip: 0.0001, price: 1.3 },
  'AUD/USD': { pip: 0.0001, price: 0.65 },
  'NZD/USD': { pip: 0.0001, price: 0.6 },
  'USD/JPY': { pip: 0.01, price: 150 },
  'USD/CHF': { pip: 0.0001, price: 0.85 },
  'USD/CAD': { pip: 0.0001, price: 1.38 },
  'USD/INR': { pip: 0.0001, price: 88 },
  'EUR/JPY': { pip: 0.01, price: 165 },
  'GBP/JPY': { pip: 0.01, price: 195 },
  'EUR/GBP': { pip: 0.0001, price: 0.85 },
  'EUR/INR': { pip: 0.0001, price: 97 },
};
const pip = calcTool({
  fields: [
    { key: 'pair', label: 'Currency pair', type: 'select', options: Object.keys(PAIRS), default: 'EUR/USD' },
    { key: 'lots', label: 'Lots', type: 'number', default: 0.1, min: 0, step: 0.01, hint: '1 standard lot = 100,000 units' },
    { key: 'price', label: 'Exchange rate of the pair (optional)', type: 'number', min: 0, step: 0.0001, hint: 'Leave empty to use an example rate' },
    { key: 'acc', label: 'Account currency', type: 'select', options: ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'AUD', 'CAD', 'CHF', 'NZD'], default: 'USD' },
    { key: 'conv', label: 'Value of 1 unit of the quote currency in your account currency', type: 'number', min: 0, step: 0.0001, placeholder: 'Needed for this pair', hint: 'Quote currency = second in the pair', showIf: (v) => !String(v.pair).split('/').includes(v.acc) },
    { key: 'pips', label: 'Number of pips', type: 'number', default: 25 },
  ],
  compute: (v) => {
    const p = PAIRS[v.pair] ?? PAIRS['EUR/USD'];
    const [base, quote] = String(v.pair).split('/');
    const price = isNum(v.price) ? v.price : p.price;
    if (!(price > 0)) return bad('Enter an exchange rate above zero.');
    if (!(v.lots > 0)) return bad('Enter the number of lots.');
    const conv = v.acc === quote ? 1 : v.acc === base ? 1 / price : v.conv;
    if (!(conv > 0)) return bad(`Enter how much 1 ${quote} is worth in ${v.acc}.`);
    const per = (lots: number) => p.pip * lots * 100000 * conv;
    const units = v.lots * 100000;
    return {
      results: [
        { label: 'Value of 1 pip', value: cur(per(v.lots), v.acc, 4), big: true, hint: `${fmt(units)} units of ${base}` },
        { label: `${fmt(num(v.pips), 1)} pips`, value: cur(per(v.lots) * num(v.pips), v.acc) },
        { label: 'Pip size', value: String(p.pip) },
        { label: 'Pip value in quote currency', value: cur(p.pip * units, quote, 4) },
      ],
      element: dataTable(['Lot type', 'Units', `1 pip in ${v.acc}`], [['Standard', 1], ['Mini', 0.1], ['Micro', 0.01], ['Nano', 0.001]].map(([n, l]) => [n, fmt(Number(l) * 100000), cur(per(Number(l)), v.acc, 4)]), { title: 'Pip value by lot type' }),
      note: `Pip value = pip size × units × conversion rate.${isNum(v.price) || v.acc !== base ? '' : ` Calculated with an example rate of ${price}; enter the live rate for an exact figure.`}`,
    };
  },
});

// ---------------------------------------------------------------------------
const margin = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'side', label: 'Direction', type: 'segmented', options: [{ value: 'long', label: 'Long' }, { value: 'short', label: 'Short' }], default: 'long' },
    { key: 'price', label: 'Entry price', type: 'number', default: 100, min: 0 },
    { key: 'qty', label: 'Quantity', type: 'number', default: 500, min: 0 },
    { key: 'lev', label: 'Leverage', type: 'number', default: 5, min: 1, hint: '5 means 5×, a 20% margin' },
    { key: 'mm', label: 'Maintenance margin (%)', type: 'number', default: 5, min: 0, max: 100, step: 0.1 },
    { key: 'acc', label: 'Account balance', type: 'number', default: 15000, min: 0 },
    { key: 'exit', label: 'Exit price', type: 'number', default: 106, min: 0 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.price > 0) || !(v.qty > 0)) return bad('Enter an entry price and a quantity.');
    if (!(v.lev >= 1)) return bad('Leverage must be 1 or more.');
    const mm = num(v.mm) / 100;
    if (mm >= 1 / v.lev && v.lev > 1) return bad(`At ${v.lev}× leverage the initial margin is ${fmt(100 / v.lev)}%. The maintenance margin must be lower than that.`);
    const value = v.price * v.qty;
    const m = value / v.lev;
    const long = v.side === 'long';
    const liq = long ? (v.price * (1 - 1 / v.lev)) / (1 - mm) : (v.price * (1 + 1 / v.lev)) / (1 + mm);
    const pl = (long ? 1 : -1) * (num(v.exit, v.price) - v.price) * v.qty;
    const acc = num(v.acc);
    return {
      results: [
        { label: 'Margin required', value: cur(m, c), big: true, hint: `${fmt(100 / v.lev)}% of the position` },
        { label: 'Position value', value: cur(value, c) },
        { label: 'Free balance', value: cur(acc - m, c), hint: acc < m ? 'not enough for this trade' : undefined },
        { label: 'Estimated margin-call price', value: long && v.lev === 1 ? 'None' : cur(liq, c), hint: long && v.lev === 1 ? 'nothing is borrowed' : `${fmt((Math.abs(liq - v.price) / v.price) * 100)}% move against you` },
        { label: 'Profit / loss at exit', value: cur(pl, c), hint: `${fmt((pl / m) * 100)}% on margin` },
      ],
      element: dataTable(['Leverage', 'Margin needed', 'Move that wipes out the margin'], [1, 2, 5, 10, 20, 50, 100].map((l) => [`${l}×`, cur(value / l, c), pct(100 / l)]), { title: 'Margin at other leverage levels' }),
      note: 'The margin-call price assumes only this margin backs the trade and ignores fees and funding. Brokers and exchanges use their own rules, so treat it as an estimate.',
    };
  },
});

// ---------------------------------------------------------------------------
const bondYield = calcTool({
  fields: [
    currencyField('INR'),
    { key: 'face', label: 'Face value', type: 'number', default: 1000, min: 0 },
    { key: 'price', label: 'Market price (clean)', type: 'number', default: 960, min: 0 },
    { key: 'coupon', label: 'Coupon rate (% per year)', type: 'number', default: 7.5, min: 0, step: 0.05 },
    { key: 'years', label: 'Years to maturity', type: 'number', default: 5, min: 0, step: 0.5 },
    { key: 'freq', label: 'Coupon payments', type: 'select', options: [{ value: '1', label: 'Yearly' }, { value: '2', label: 'Half-yearly' }, { value: '4', label: 'Quarterly' }, { value: '12', label: 'Monthly' }], default: '2' },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.face > 0) || !(v.price > 0)) return bad('Enter the face value and the market price.');
    if (!(v.coupon >= 0)) return bad('Enter the coupon rate.');
    const f = Number(v.freq);
    const n = Math.round(v.years * f);
    if (!(n >= 1)) return bad('Enter at least one coupon period to maturity.');
    if (n > 1200) return bad('That maturity is too long. Use 100 years or less.');
    const cp = (v.face * v.coupon) / 100 / f;
    const pv = (y: number) => {
      let t = 0;
      for (let k = 1; k <= n; k++) {
        const x = cp + (k === n ? v.face : 0);
        if (x) t += x / Math.pow(1 + y, k); // skips 0 / 0 for zero-coupon bonds at very low trial rates
      }
      return t;
    };
    let lo = -0.99;
    let hi = 1;
    while (pv(hi) > v.price && hi < 1e6) hi *= 2;
    if (pv(lo) < v.price) return bad('No yield matches this price. Check the numbers.');
    for (let i = 0; i < 200; i++) {
      const mid = (lo + hi) / 2;
      if (pv(mid) > v.price) lo = mid;
      else hi = mid;
    }
    const y = (lo + hi) / 2;
    const ytm = y * f;
    let dur = 0;
    for (let k = 1; k <= n; k++) dur += ((k / f) * (cp + (k === n ? v.face : 0))) / Math.pow(1 + y, k);
    dur /= v.price;
    const mod = dur / (1 + y);
    return {
      results: [
        { label: 'Yield to maturity', value: pct(ytm * 100, 3), big: true, hint: v.price < v.face ? 'trades at a discount' : v.price > v.face ? 'trades at a premium' : 'trades at par' },
        { label: 'Current yield', value: pct(((cp * f) / v.price) * 100, 3) },
        { label: 'Effective annual yield', value: pct((Math.pow(1 + y, f) - 1) * 100, 3) },
        { label: 'Coupon per payment', value: cur(cp, c) },
        { label: 'Macaulay duration', value: `${fmt(dur, 2)} years` },
        { label: 'Modified duration', value: fmt(mod, 2), hint: `price moves about ${fmt(mod, 1)}% per 1% change in yield` },
      ],
      element: dataTable(
        ['Yield', 'Bond price'],
        [-2, -1, -0.5, 0, 0.5, 1, 2].map((d) => [pct((ytm + d / 100) * 100), cur(pv(y + d / 100 / f), c)]),
        { title: 'Price if the yield changes', highlight: (_r, i) => i === 3 },
      ),
      note: 'YTM is solved so that all coupons and the face value, discounted, equal the price. It assumes the next coupon is one full period away.',
    };
  },
});

export default {
  'stock-average-calculator': stockAverage,
  'stock-profit-calculator': stockProfit,
  'dividend-calculator': dividend,
  'crypto-profit-calculator': crypto_,
  'position-size-calculator': positionSize,
  'risk-reward-calculator': riskReward,
  'pip-calculator': pip,
  'margin-calculator': margin,
  'bond-yield-calculator': bondYield,
};
