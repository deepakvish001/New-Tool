/** TDS, stamp duty, capital gains, advance tax, leave encashment, salary hike. */
import { calcTool, tools } from '../../lib/factories';
import { notice, pct, fmt } from '../../lib/ui';
import { inr, disclaimer, need } from './_fin';
import { computeTax, STD_DEDUCTION, type AgeGroup, type Regime } from './_tax';
import { addMonths, fyLabel, fyStart, isoToday, num, orDefault, parseDate, positive } from './_indiafin-ui';

interface Tds {
  id: string;
  /** Row in the Income-tax Act 2025 (section and table entry). */
  now: string;
  label: string;
  rate: number;
  limit: number;
  /** Tax is due from the threshold itself, not only above it. */
  incl?: boolean;
  /** Per-payment threshold (194C). */
  single?: number;
  /** Tax only the part above the threshold. */
  excess?: boolean;
  noPan?: number;
  /** Threshold is tested on each payment only (monthly rent, lottery wins). */
  each?: boolean;
  note?: string;
}
const TDS: Tds[] = [
  { id: '194C-ind', now: '393(1) 6(i)', label: '194C Contractor (individual or HUF)', rate: 1, limit: 1_00_000, single: 30_000 },
  { id: '194C-co', now: '393(1) 6(i)', label: '194C Contractor (company, firm, others)', rate: 2, limit: 1_00_000, single: 30_000 },
  { id: '194J-prof', now: '393(1) 6(iii)', label: '194J Professional fees', rate: 10, limit: 50_000 },
  { id: '194J-tech', now: '393(1) 6(iii)', label: '194J Technical services, call centres', rate: 2, limit: 50_000 },
  { id: '194J-dir', now: '393(1) 6(iii)', label: '194J Fees to a company director (not salary)', rate: 10, limit: 0 },
  { id: '194H', now: '393(1) 1(ii)', label: '194H Commission or brokerage', rate: 2, limit: 20_000 },
  { id: '194I-b', now: '393(1) 2(ii)', label: '194I Rent of land, building, furniture', rate: 10, limit: 50_000, each: true, note: 'The threshold is per month.' },
  { id: '194I-a', now: '393(1) 2(ii)', label: '194I Rent of plant and machinery', rate: 2, limit: 50_000, each: true, note: 'The threshold is per month.' },
  { id: '194IB', now: '393(1) 2(i)', label: '194-IB Rent paid by an individual or HUF', rate: 2, limit: 50_000, each: true, note: 'The threshold is per month. Tax is usually deducted once, in the last month of the year or tenancy.' },
  { id: '194IA', now: '393(1) 3(i)', label: '194-IA Purchase of property', rate: 1, limit: 50_00_000, incl: true, note: 'Applies when the price or stamp duty value is ₹50 lakh or more.' },
  { id: '194A-bank', now: '393(1) 5(ii)', label: '194A Bank interest', rate: 10, limit: 50_000 },
  { id: '194A-senior', now: '393(1) 5(ii)', label: '194A Bank interest (senior citizen)', rate: 10, limit: 1_00_000 },
  { id: '194A-other', now: '393(1) 5(iii)', label: '194A Other interest', rate: 10, limit: 10_000 },
  { id: '193', now: '393(1) 5(i)', label: '193 Interest on securities', rate: 10, limit: 10_000 },
  { id: '194', now: '393(1) 7', label: '194 Dividend', rate: 10, limit: 10_000, note: 'The threshold is only for individual shareholders.' },
  { id: '194K', now: '393(1) 4(i)', label: '194K Mutual fund income', rate: 10, limit: 10_000 },
  { id: '194D', now: '393(1) 1(i)', label: '194D Insurance commission (individual)', rate: 2, limit: 20_000 },
  { id: '194DA', now: '393(1) 8(i)', label: '194DA Life insurance payout of ₹1 lakh or more', rate: 2, limit: 0, note: 'Enter only the income part (payout minus premiums paid). No TDS applies if the total payout is under ₹1 lakh or the policy is tax-free.' },
  { id: '192A', now: '392(7)', label: '192A Early EPF withdrawal', rate: 10, limit: 50_000, incl: true },
  { id: '194B', now: '393(3) 1', label: '194B Lottery or game show', rate: 30, limit: 10_000, noPan: 30, each: true },
  { id: '194BA', now: '393(3) 2', label: '194BA Online games (net winnings)', rate: 30, limit: 0, noPan: 30 },
  { id: '194M', now: '393(1) 6(ii)', label: '194M Contract or fees paid by an individual', rate: 2, limit: 50_00_000 },
  { id: '194O', now: '393(1) 8(v)', label: '194-O E-commerce sales', rate: 0.1, limit: 5_00_000, noPan: 5, note: 'The threshold is only for individual and HUF sellers.' },
  { id: '194Q', now: '393(1) 8(ii)', label: '194Q Purchase of goods', rate: 0.1, limit: 50_00_000, excess: true, noPan: 5 },
  { id: '194R', now: '393(1) 8(iv)', label: '194R Business benefits or perks', rate: 10, limit: 20_000 },
  { id: '194S', now: '393(1) 8(vi)', label: '194S Crypto and virtual assets', rate: 1, limit: 10_000, note: 'The threshold is ₹50,000 for specified persons.' },
  { id: '194T', now: '393(3) 7', label: '194T Partner salary, interest, commission', rate: 10, limit: 20_000 },
];

const tds = calcTool({
  fields: [
    { key: 'sec', label: 'Type of payment', type: 'select', options: TDS.map((t) => ({ value: t.id, label: t.label })), default: '194J-prof' },
    { key: 'amt', label: 'This payment, without GST (₹)', type: 'number', default: 75000, min: 0 },
    { key: 'prev', label: 'Paid earlier this year to the same person (₹)', type: 'number', default: 0, min: 0 },
    { key: 'done', label: 'TDS was already deducted on earlier payments', type: 'checkbox', default: false },
    { key: 'pan', label: 'Payee has given a valid PAN', type: 'checkbox', default: true },
    { key: 'rate', label: 'Rate override (%)', type: 'number', min: 0, step: 0.1, hint: 'Leave blank to use the default rate.' },
    { key: 'limit', label: 'Threshold override (₹)', type: 'number', min: 0, hint: 'Leave blank to use the default.' },
  ],
  compute: (v) => {
    const s = TDS.find((t) => t.id === v.sec)!;
    const amt = positive(v.amt, 'the payment amount');
    const prev = s.each ? 0 : num(v.prev, 'the earlier payments');
    const limit = orDefault(v.limit, s.limit);
    const base = orDefault(v.rate, s.rate);
    need(base <= 100, 'The rate cannot be more than 100%.');
    const rate = v.pan ? base : Math.max(base, s.noPan ?? 20);
    const total = amt + prev;
    const overYear = s.incl ? total >= limit : total > limit;
    const single = s.single !== undefined && amt > s.single;
    const applies = overYear || single;
    let on = 0;
    if (applies) {
      if (s.excess) on = Math.max(0, total - Math.max(limit, v.done ? prev : 0));
      else on = overYear && !v.done ? total : amt;
    }
    const tax = Math.round((on * rate) / 100);
    return {
      results: [
        { label: 'TDS to deduct', value: inr(tax), big: true },
        { label: 'Pay to the payee', value: inr(amt - tax), hint: 'Plus GST, if charged' },
        { label: 'Rate applied', value: pct(rate, 2), hint: v.pan ? undefined : 'Higher rate without PAN' },
        { label: 'Amount taxed', value: inr(on) },
        { label: 'Section in the 2025 Act', value: s.now, hint: 'Section and table entry' },
        { label: 'Threshold', value: limit ? inr(limit) : 'None', hint: s.single ? `Or ${inr(s.single)} in one payment` : s.each ? 'Per payment or month' : 'Per financial year' },
      ],
      note: applies
        ? `${on > amt ? 'Earlier payments are included because the yearly threshold is now crossed. ' : ''}${s.note ?? ''}`.trim() || undefined
        : `This payment is within the threshold, so no TDS is due. ${s.note ?? ''}`.trim(),
      element: notice(
        'Default rates are for payments to residents in tax year 2026-27. The old section numbers are shown because they are widely known; since 1 April 2026 the Income-tax Act 2025 covers them in sections 392 and 393. Verify the current entry, rate and threshold on the Income Tax Department website before deducting.',
        'warn',
      ),
      table: {
        headers: ['Payment (old section)', '2025 Act', 'Default rate', 'Threshold'],
        rows: TDS.map((t) => [t.label, t.now, pct(t.rate), t.limit ? inr(t.limit) : 'None']),
        title: 'Common TDS rates',
        csvName: 'tds-rates.csv',
      },
    };
  },
});

interface Duty {
  s: string;
  m: number;
  f: number;
  reg: number;
  cap?: number;
  /** Rates that depend on property value: [upper limit, men, women, joint]. Overrides m and f. */
  slabs?: [number, number, number, number?][];
  n?: string;
}
const DUTY: Duty[] = [
  { s: 'Andhra Pradesh', m: 6.5, f: 6.5, reg: 1, n: 'Includes 1.5% transfer duty.' },
  { s: 'Bihar', m: 6, f: 5.7, reg: 2, n: 'The rate depends on whether seller and buyer are men or women.' },
  { s: 'Chhattisgarh', m: 5, f: 4, reg: 4 },
  { s: 'Delhi', m: 6, f: 4, reg: 1 },
  { s: 'Goa', m: 3.5, f: 3.5, reg: 3, slabs: [[50_00_000, 3.5, 3.5], [75_00_000, 4, 4], [1_00_00_000, 4.5, 4.5], [5_00_00_000, 5, 5], [Infinity, 6, 6]], n: 'Duty rises from 3.5% to 6% with property value. Published registration fees for Goa differ, so check that figure first.' },
  { s: 'Gujarat', m: 4.9, f: 4.9, reg: 1, n: 'Women buyers are often exempt from the registration fee.' },
  { s: 'Haryana', m: 7, f: 5, reg: 1, cap: 50_000, n: 'Urban rates. Rural areas are 2% lower and the registration fee is slab based.' },
  { s: 'Himachal Pradesh', m: 6, f: 4, reg: 2, cap: 25_000, slabs: [[40_00_000, 6, 4, 6], [1_00_00_000, 8, 4, 8], [Infinity, 8, 8, 8]], n: 'Uses the limits reported for the 2026 amendment: 6% up to ₹40 lakh (4% for women up to ₹1 crore) and 8% above. Check that they are in force.' },
  { s: 'Jharkhand', m: 4, f: 4, reg: 3 },
  { s: 'Karnataka', m: 5, f: 5, reg: 2, slabs: [[20_00_000, 2, 2], [45_00_000, 3, 3], [Infinity, 5, 5]], n: '2% up to ₹20 lakh, 3% up to ₹45 lakh and 5% above. Cess and surcharge on the duty are extra.' },
  { s: 'Kerala', m: 8, f: 8, reg: 2 },
  { s: 'Madhya Pradesh', m: 7.5, f: 7.5, reg: 3, n: 'Includes typical local body duty in urban areas.' },
  { s: 'Maharashtra', m: 6, f: 5, reg: 1, cap: 30_000, n: 'Includes 1% metro or local cess found in large cities.' },
  { s: 'Odisha', m: 5, f: 4, reg: 2 },
  { s: 'Punjab', m: 7, f: 5, reg: 1 },
  { s: 'Rajasthan', m: 6, f: 5, reg: 1, n: 'Surcharge on stamp duty is extra.' },
  { s: 'Tamil Nadu', m: 7, f: 7, reg: 4 },
  { s: 'Telangana', m: 7, f: 7, reg: 0.5, n: 'Includes 1.5% transfer duty.' },
  { s: 'Uttar Pradesh', m: 7, f: 6, reg: 1, slabs: [[1_00_00_000, 7, 6], [Infinity, 7, 7]], n: 'The 1% rebate for women is applied here for property up to ₹1 crore.' },
  { s: 'Uttarakhand', m: 5, f: 3.75, reg: 2, cap: 50_000, slabs: [[25_00_000, 5, 3.75], [Infinity, 5, 5]], n: 'The rebate for women is applied here for property up to ₹25 lakh.' },
  { s: 'West Bengal', m: 6, f: 6, reg: 1, slabs: [[1_00_00_000, 6, 6], [Infinity, 7, 7]], n: '6% up to ₹1 crore and 7% above, for urban areas. Panchayat areas are 1% lower.' },
  { s: 'Other state (enter rates)', m: 5, f: 5, reg: 1, n: 'Placeholder rates. Enter your own below.' },
];
const stamp = calcTool({
  fields: [
    { key: 'state', label: 'State', type: 'select', options: DUTY.map((d) => d.s), default: 'Maharashtra' },
    { key: 'price', label: 'Agreement value (₹)', type: 'number', default: 6000000, min: 0 },
    { key: 'circle', label: 'Government guideline value (₹)', type: 'number', default: 5500000, min: 0, hint: 'Circle rate, ready reckoner or guidance value. Duty is charged on the higher figure.' },
    { key: 'buyer', label: 'Buyer', type: 'segmented', options: [{ value: 'm', label: 'Man' }, { value: 'f', label: 'Woman' }, { value: 'j', label: 'Joint' }], default: 'm' },
    { key: 'rate', label: 'Stamp duty override (%)', type: 'number', min: 0, step: 0.1, hint: 'Leave blank to use the state default.' },
    { key: 'reg', label: 'Registration fee override (%)', type: 'number', min: 0, step: 0.1 },
    { key: 'cap', label: 'Registration fee cap (₹)', type: 'number', min: 0, hint: 'Leave blank for the state default. Enter 0 for no cap.' },
    { key: 'other', label: 'Legal and other charges (₹)', type: 'number', default: 0, min: 0 },
  ],
  compute: (v) => {
    const d = DUTY.find((x) => x.s === v.state)!;
    const price = positive(v.price, 'the agreement value');
    const circle = Number.isFinite(v.circle) ? num(v.circle, 'the guideline value') : 0;
    const base = Math.max(price, circle);
    const rates = (x: Duty): [number, number, number] => {
      const [, m, f, j] = x.slabs?.find((r) => base <= r[0]) ?? [0, x.m, x.f];
      return [m, f, j ?? (m + f) / 2];
    };
    const def = (x: Duty) => rates(x)[v.buyer === 'f' ? 1 : v.buyer === 'j' ? 2 : 0];
    const rate = orDefault(v.rate, def(d));
    const regRate = orDefault(v.reg, d.reg);
    need(rate <= 100 && regRate <= 100, 'Rates cannot be more than 100%.');
    const capV = Number.isFinite(v.cap) ? v.cap : (d.cap ?? 0);
    const regOf = (r: number, c: number) => (c > 0 ? Math.min(c, (base * r) / 100) : (base * r) / 100);
    const duty = (base * rate) / 100;
    const reg = regOf(regRate, capV);
    const other = num(v.other, 'the other charges');
    return {
      results: [
        { label: 'Stamp duty and registration', value: inr(duty + reg), big: true },
        { label: 'Stamp duty', value: inr(duty), hint: pct(rate) },
        { label: 'Registration fee', value: inr(reg), hint: capV > 0 && reg === capV ? 'Capped' : pct(regRate) },
        { label: 'Charged on', value: inr(base), hint: circle > price ? 'Guideline value is higher' : 'Agreement value' },
        { label: 'Total property cost', value: inr(price + duty + reg + other) },
        { label: 'TDS to deduct (1%)', value: base >= 50_00_000 ? inr(base * 0.01) : 'Not needed', hint: 'Part of the price, for property of ₹50 lakh or more' },
      ],
      note: [d.n, v.buyer === 'j' ? 'Many states publish a separate joint rate. Where one is not built in, the average of the two rates is used.' : ''].filter(Boolean).join(' ') || undefined,
      element: notice(
        'Default rates are indicative and may be out of date. States change duty, cess, surcharge and rebates often, and rates vary by city, village and property type. Verify with your state registration department before paying.',
        'warn',
      ),
      table: {
        headers: ['State', 'Men', 'Women', 'Registration', 'Estimate for this property'],
        rows: DUTY.slice(0, -1).map((x) => [x.s, pct(rates(x)[0]), pct(rates(x)[1]), pct(x.reg) + (x.cap ? `, max ${inr(x.cap)}` : ''), inr((base * def(x)) / 100 + regOf(x.reg, x.cap ?? 0))]),
        title: 'Indicative rates at this property value',
        csvName: 'stamp-duty-rates.csv',
      },
    };
  },
});

/** Cost inflation index by financial year start (base 2001-02 = 100). */
const CII = [100, 105, 109, 113, 117, 122, 129, 137, 148, 167, 184, 200, 220, 240, 254, 264, 272, 280, 289, 301, 317, 331, 348, 363, 376, 384];
const ciiFor = (d: Date): number | undefined => CII[Math.max(0, fyStart(d) - 2001)];
const CUT = Date.UTC(2024, 6, 23);

const capGains = calcTool({
  fields: [
    {
      key: 'asset',
      label: 'What did you sell?',
      type: 'select',
      options: [
        { value: 'equity', label: 'Listed shares or equity mutual funds' },
        { value: 'property', label: 'Land or building' },
        { value: 'gold', label: 'Gold or other assets' },
        { value: 'debt', label: 'Debt fund bought from 1 April 2023' },
      ],
      default: 'equity',
    },
    { key: 'buyDate', label: 'Purchase date', type: 'date', default: '2021-06-15' },
    { key: 'sellDate', label: 'Sale date', type: 'date', default: isoToday() },
    { key: 'buy', label: 'Purchase cost (₹)', type: 'number', default: 500000, min: 0 },
    { key: 'sell', label: 'Sale value (₹)', type: 'number', default: 900000, min: 0 },
    { key: 'exp', label: 'Selling expenses (₹)', type: 'number', default: 0, min: 0, hint: 'Brokerage, commission or legal fees. Securities transaction tax does not count.' },
    { key: 'imp', label: 'Improvement cost (₹)', type: 'number', default: 0, min: 0, showIf: (v) => v.asset === 'property' },
    { key: 'impDate', label: 'Improvement date', type: 'date', default: '', showIf: (v) => v.asset === 'property' && v.imp > 0 },
    { key: 'cii', label: 'Cost inflation index for the sale year', type: 'number', min: 1, hint: 'Leave blank to use the built-in value.', showIf: (v) => v.asset === 'property' || v.asset === 'gold' },
    { key: 'fmv', label: 'Value on 31 January 2018 (₹)', type: 'number', min: 0, hint: 'Only for shares or equity funds bought before 1 February 2018.', showIf: (v) => v.asset === 'equity' && v.buyDate < '2018-02-01' },
    { key: 'used', label: 'LTCG exemption already used this year (₹)', type: 'number', default: 0, min: 0, showIf: (v) => v.asset === 'equity' },
    { key: 'claim', label: 'Exemption claimed (54, 54F, 54EC) (₹)', type: 'number', default: 0, min: 0, showIf: (v) => v.asset !== 'debt' && v.asset !== 'equity' },
    { key: 'slab', label: 'Your income tax slab', type: 'select', options: ['0', '5', '10', '15', '20', '25', '30'].map((x) => ({ value: x, label: `${x}%` })), default: '30' },
    { key: 'rate', label: 'Tax rate override (%)', type: 'number', min: 0, max: 100, step: 0.5, hint: 'Leave blank to use the rule for the dates above.' },
  ],
  compute: (v) => {
    const b = parseDate(v.buyDate, 'purchase date');
    const s = parseDate(v.sellDate, 'sale date');
    need(s >= b, 'The sale date is before the purchase date.');
    need(s.getTime() >= Date.UTC(2018, 3, 1), 'This calculator covers sales from 1 April 2018 onwards.');
    need(v.asset !== 'debt' || b.getTime() >= Date.UTC(2023, 3, 1), 'This option is for debt funds bought from 1 April 2023. Choose “Gold or other assets” for older units.');
    const buy = num(v.buy, 'the purchase cost');
    const sell = positive(v.sell, 'the sale value');
    const exp = num(v.exp, 'the selling expenses');
    const imp = v.asset === 'property' && Number.isFinite(v.imp) ? num(v.imp, 'the improvement cost') : 0;
    const isNew = s.getTime() >= CUT;
    const holdM = v.asset === 'equity' ? 12 : v.asset === 'gold' && !isNew ? 36 : 24;
    const long = v.asset !== 'debt' && s > addMonths(b, holdM);
    const slab = Number(v.slab);
    const net = sell - exp;
    const plain = net - buy - imp;
    let gain = plain;
    let rate = slab;
    let exempt = 0;
    let why = '';
    const extra: { label: string; value: string; hint?: string }[] = [];

    if (v.asset === 'equity') {
      if (long) {
        rate = isNew ? 12.5 : 10;
        if (v.buyDate < '2018-02-01' && Number.isFinite(v.fmv) && v.fmv > 0) {
          const cost = Math.max(buy, Math.min(v.fmv, sell));
          gain = net - cost;
          extra.push({ label: 'Cost used (31 Jan 2018 rule)', value: inr(cost) });
        }
        const cap = fyStart(s) >= 2024 ? 1_25_000 : 1_00_000;
        exempt = Math.min(Math.max(0, gain), Math.max(0, cap - num(v.used, 'the exemption already used')));
        why = `Held for over 12 months: ${rate}% on gains above ${inr(cap)} a year, without indexation.`;
      } else {
        rate = isNew ? 20 : 15;
        why = `Held for 12 months or less: ${rate}% short-term rate where securities transaction tax was paid.`;
      }
    } else if (v.asset === 'debt') {
      why = 'Gains on these funds are always treated as short term and taxed at your slab rate.';
    } else if (!long) {
      why = `Held for ${holdM} months or less: the gain is added to your income and taxed at your slab rate.`;
    } else {
      const claim = num(v.claim, 'the exemption claimed');
      const canIndex = !isNew || (v.asset === 'property' && b.getTime() < CUT);
      let indexed: number | null = null;
      if (canIndex) {
        const sc = Number.isFinite(v.cii) && v.cii > 0 ? v.cii : ciiFor(s);
        const bc = ciiFor(b);
        if (sc && bc) {
          let impIdx = imp;
          if (imp > 0) {
            need(!!v.impDate, 'Choose the improvement date so it can be indexed.');
            const id = parseDate(v.impDate, 'improvement date');
            need(id <= s, 'The improvement date is after the sale date.');
            const ic = ciiFor(id);
            if (ic) impIdx = (imp * sc) / ic;
          }
          indexed = net - (buy * sc) / bc - impIdx;
          extra.push({ label: 'Indexed cost', value: inr(net - indexed), hint: `CII ${bc} to ${sc}` });
        } else {
          extra.push({ label: 'Indexation option', value: 'Needs CII', hint: `Enter the index for FY ${fyLabel(fyStart(s))} above` });
        }
      }
      if (!isNew) {
        need(indexed !== null, 'Enter the cost inflation index for the sale year.');
        gain = indexed!;
        rate = 20;
        why = 'Sold before 23 July 2024: 20% with indexation.';
      } else {
        rate = 12.5;
        why = `Held for over ${holdM} months and sold on or after 23 July 2024: 12.5% without indexation.`;
        if (indexed !== null) {
          const a = Math.max(0, plain - claim) * 0.125;
          const c = Math.max(0, indexed - claim) * 0.2;
          extra.push({ label: 'Tax at 12.5%, no indexation', value: inr(a * 1.04) }, { label: 'Tax at 20%, indexed', value: inr(c * 1.04) });
          if (c < a) {
            // Indexation can remove the gain, but this option never creates a loss.
            gain = Math.max(0, indexed);
            rate = 20;
            why = 'Bought before 23 July 2024, so resident individuals and HUFs can pay the lower tax. Here that is 20% with indexation.';
          } else why += ' The 20% indexed option for older property is not cheaper here.';
        }
      }
      exempt = Math.min(Math.max(0, gain), claim);
    }
    rate = orDefault(v.rate, rate);
    need(rate <= 100, 'The tax rate cannot be more than 100%.');
    const taxable = Math.max(0, gain - exempt);
    const tax = (taxable * rate) / 100;
    const cess = tax * 0.04;
    return {
      results: [
        { label: 'Estimated tax', value: inr(tax + cess), big: true, hint: 'Including 4% cess' },
        { label: 'Type of gain', value: long ? 'Long term' : 'Short term' },
        { label: gain < 0 ? 'Capital loss' : 'Capital gain', value: inr(Math.abs(gain)) },
        { label: 'Exemption applied', value: inr(exempt) },
        { label: 'Taxable gain', value: inr(taxable), hint: `at ${pct(rate)}` },
        { label: 'Money left after tax', value: inr(net - tax - cess) },
        ...extra,
      ],
      note: `${why} ${gain < 0 ? 'A loss can usually be set off or carried forward for 8 years if you file your return on time. ' : ''}Surcharge, set-off of losses and the unused basic exemption limit are not included.`,
      element: disclaimer('For property bought before April 2001, you can use its fair market value on 1 April 2001 as the cost. Section numbers are from the Income-tax Act 1961; the 2025 Act renumbers them.'),
    };
  },
});

const advance = calcTool({
  fields: [
    { key: 'mode', label: 'Start from', type: 'segmented', options: [{ value: 'income', label: 'Taxable income' }, { value: 'tax', label: 'Tax amount' }], default: 'income' },
    { key: 'income', label: 'Expected income for the year (₹)', type: 'number', default: 1800000, min: 0, showIf: (v) => v.mode === 'income', hint: 'After deductions, excluding income taxed at special rates.' },
    { key: 'regime', label: 'Tax regime', type: 'segmented', options: [{ value: 'new', label: 'New' }, { value: 'old', label: 'Old' }], default: 'new', showIf: (v) => v.mode === 'income' },
    { key: 'age', label: 'Age', type: 'select', options: [{ value: 'below60', label: 'Below 60' }, { value: 'senior', label: '60 to 79' }, { value: 'super', label: '80 or more' }], default: 'below60' },
    { key: 'salaried', label: 'Subtract the standard deduction', type: 'checkbox', default: false, showIf: (v) => v.mode === 'income' },
    { key: 'tax', label: 'Estimated tax with cess (₹)', type: 'number', default: 150000, min: 0, showIf: (v) => v.mode === 'tax' },
    { key: 'tds', label: 'TDS and TCS expected (₹)', type: 'number', default: 20000, min: 0 },
    { key: 'biz', label: 'I have business or professional income', type: 'checkbox', default: true },
    { key: 'pres', label: 'Presumptive taxation (old sections 44AD, 44ADA)', type: 'checkbox', default: false, showIf: (v) => v.biz },
    { key: 'p1', label: 'Paid by 15 June (₹)', type: 'number', min: 0, placeholder: 'As planned' },
    { key: 'p2', label: 'Paid 16 June to 15 September (₹)', type: 'number', min: 0, placeholder: 'As planned' },
    { key: 'p3', label: 'Paid 16 September to 15 December (₹)', type: 'number', min: 0, placeholder: 'As planned' },
    { key: 'p4', label: 'Paid 16 December to 15 March (₹)', type: 'number', min: 0, placeholder: 'As planned', hint: 'Fill in any instalment, with 0 for a missed one, to estimate interest.' },
  ],
  compute: (v) => {
    const gross =
      v.mode === 'tax'
        ? num(v.tax, 'the estimated tax')
        : computeTax(num(v.income, 'your expected income') - (v.salaried ? STD_DEDUCTION[v.regime as Regime] : 0), v.regime as Regime, v.age as AgeGroup).totalRounded;
    const t = num(v.tds, 'the TDS amount');
    const net = Math.max(0, gross - t);
    const seniorFree = v.age !== 'below60' && !v.biz;
    const due = net >= 10_000 && !seniorFree;
    const pres = v.biz && v.pres;
    const steps = [
      { by: '15 June', p: pres ? 0 : 0.15, ok: 0.12, m: 3 },
      { by: '15 September', p: pres ? 0 : 0.45, ok: 0.36, m: 3 },
      { by: '15 December', p: pres ? 0 : 0.75, ok: 0.75, m: 3 },
      { by: '15 March', p: 1, ok: 1, m: 1 },
    ];
    const paid = [v.p1, v.p2, v.p3, v.p4];
    const any = paid.some((x) => Number.isFinite(x));
    let cumDue = 0;
    let cumPaid = 0;
    let i234c = 0;
    const floor100 = (x: number) => Math.floor(Math.max(0, x) / 100) * 100;
    const rows = steps.map((st, k) => {
      const target = due ? Math.round(net * st.p) : 0;
      const inst = target - cumDue;
      cumDue = target;
      // Blank instalments count as paid on schedule.
      cumPaid += Number.isFinite(paid[k]) ? num(paid[k], 'the instalment paid') : inst;
      let interest = 0;
      if (any && due && st.p > 0 && cumPaid < net * st.ok) interest = floor100(target - cumPaid) * 0.01 * st.m;
      i234c += interest;
      return [st.by, pct(st.p * 100, 0), inr(inst), inr(target), any ? inr(cumPaid) : '—', any ? inr(interest) : '—'];
    });
    const short = any && due && cumPaid < net * 0.9 ? floor100(net - cumPaid) * 0.01 : 0;
    return {
      results: [
        { label: 'Advance tax for the year', value: due ? inr(net) : 'Not required', big: true },
        { label: 'Total tax', value: inr(gross), hint: v.mode === 'income' ? 'With cess and surcharge' : undefined },
        { label: 'Less TDS and TCS', value: inr(t) },
        ...(any
          ? [
              { label: 'Interest for late instalments', value: inr(i234c), hint: 'Section 425 (old 234C)' },
              { label: 'Interest from 1 April', value: `${inr(short)} a month`, hint: 'Section 424 (old 234B), if under 90% was paid' },
              { label: 'Still to pay', value: inr(Math.max(0, net - cumPaid)) },
            ]
          : []),
      ],
      note: seniorFree
        ? 'Resident senior citizens without business or professional income do not have to pay advance tax.'
        : !due
          ? 'Advance tax applies only when tax after TDS is ₹10,000 or more in the year.'
          : pres
            ? 'Under presumptive taxation the full amount is due in one instalment by 15 March.'
            : 'Interest is 1% a month on the shortfall. No interest applies to the first two instalments if at least 12% and 36% was paid in time.',
      element: disclaimer('Uses the income tax slabs for FY 2026-27, which are the same as for FY 2025-26.'),
      table: { headers: ['Due by', 'Cumulative share', 'Instalment', 'Cumulative due', 'Cumulative paid', 'Interest'], rows, title: 'Instalment schedule', csvName: 'advance-tax-schedule.csv' },
    };
  },
});

const leave = calcTool({
  fields: [
    { key: 'emp', label: 'Employer', type: 'segmented', options: [{ value: 'private', label: 'Private / PSU' }, { value: 'govt', label: 'Central / state govt' }], default: 'private' },
    { key: 'when', label: 'When is it paid?', type: 'segmented', options: [{ value: 'exit', label: 'Retirement or exit' }, { value: 'during', label: 'While employed' }], default: 'exit' },
    { key: 'salary', label: 'Average monthly basic + DA (₹)', type: 'number', default: 80000, min: 0, hint: 'Average of the last 10 months. Include commission if it is a fixed share of turnover.' },
    { key: 'years', label: 'Completed years of service', type: 'number', default: 20, min: 0, step: 1 },
    { key: 'ent', label: 'Leave credited per year (days)', type: 'number', default: 30, min: 0 },
    { key: 'used', label: 'Leave taken or already encashed (days)', type: 'number', default: 350, min: 0 },
    { key: 'got', label: 'Amount received (₹, blank = estimate)', type: 'number', min: 0 },
    { key: 'limit', label: 'Lifetime exemption limit (₹)', type: 'number', default: 2500000, min: 0 },
    { key: 'prev', label: 'Exemption used at earlier jobs (₹)', type: 'number', default: 0, min: 0 },
  ],
  compute: (v) => {
    const sal = positive(v.salary, 'the monthly salary');
    const y = Math.floor(num(v.years, 'the years of service', 0, 60));
    const ent = num(v.ent, 'the leave per year', 0, 366);
    const used = num(v.used, 'the leave taken');
    const bal = ent * y - used;
    need(bal >= 0, `Only ${fmt(ent * y, 1)} days were credited, so leave taken cannot be ${fmt(used, 1)} days.`);
    const got = Number.isFinite(v.got) ? num(v.got, 'the amount received') : (sal * bal) / 30;
    const limit = Math.max(0, num(v.limit, 'the exemption limit') - num(v.prev, 'the exemption already used'));
    const eligible = Math.max(0, Math.min(30, ent) * y - used);
    const tests: [string, number][] = [
      ['Amount received', got],
      ['Lifetime limit still available', limit],
      ['10 months of average salary', sal * 10],
      [`Unused leave at up to 30 days a year (${fmt(eligible, 1)} days)`, (sal * eligible) / 30],
    ];
    const exempt = v.when === 'during' ? 0 : v.emp === 'govt' ? got : Math.min(...tests.map((x) => x[1]));
    const min = Math.min(...tests.map((x) => x[1]));
    const showTests = v.when === 'exit' && v.emp === 'private';
    return {
      results: [
        { label: 'Leave encashment', value: inr(got), big: true },
        { label: 'Tax-free part', value: inr(exempt) },
        { label: 'Taxable part', value: inr(got - exempt), hint: 'Added to salary income' },
        { label: 'Unused leave', value: `${fmt(bal, 1)} days` },
        { label: 'One day is worth', value: inr(sal / 30) },
      ],
      note: showTests
        ? 'For non-government employees the tax-free part is the lowest of the four amounts below, under section 10(10AA) of the 1961 Act.'
        : v.when === 'during'
          ? 'Leave encashed while you are still employed is fully taxable as salary.'
          : 'Central and state government employees get full exemption at retirement. PSU and bank staff follow the private-sector rule.',
      element: disclaimer(),
      table: showTests
        ? { headers: ['Test', 'Amount', ''], rows: tests.map(([l, a]) => [l, inr(a), a === min ? 'Lowest' : '']), title: 'Exemption working', csvName: 'leave-encashment.csv' }
        : undefined,
    };
  },
});

const hike = calcTool({
  fields: [
    { key: 'per', label: 'Salary is', type: 'segmented', options: [{ value: 'year', label: 'Per year' }, { value: 'month', label: 'Per month' }], default: 'year' },
    { key: 'cur', label: 'Current salary (₹)', type: 'number', default: 800000, min: 0 },
    { key: 'mode', label: 'I know the', type: 'segmented', options: [{ value: 'pct', label: 'Hike %' }, { value: 'new', label: 'New salary' }, { value: 'amt', label: 'Hike amount' }], default: 'pct' },
    { key: 'pct', label: 'Hike (%)', type: 'number', default: 12, step: 0.5, showIf: (v) => v.mode === 'pct' },
    { key: 'next', label: 'New salary (₹)', type: 'number', default: 1000000, min: 0, showIf: (v) => v.mode === 'new' },
    { key: 'amt', label: 'Hike amount (₹)', type: 'number', default: 100000, showIf: (v) => v.mode === 'amt' },
    { key: 'infl', label: 'Inflation (% per year)', type: 'number', default: 5, min: 0, step: 0.1 },
    { key: 'late', label: 'Months of arrears', type: 'number', default: 0, min: 0, step: 1 },
  ],
  compute: (v) => {
    const cur = positive(v.cur, 'the current salary');
    const next =
      v.mode === 'pct' ? cur * (1 + num(v.pct, 'the hike percentage', -100) / 100) : v.mode === 'new' ? num(v.next, 'the new salary') : cur + num(v.amt, 'the hike amount', -cur);
    const infl = num(v.infl, 'inflation', 0, 100);
    const late = num(v.late, 'the arrears months', 0, 120);
    const p = (next / cur - 1) * 100;
    const k = v.per === 'year' ? 12 : 1;
    const real = ((1 + p / 100) / (1 + infl / 100) - 1) * 100;
    return {
      results: [
        { label: `New salary per ${v.per}`, value: inr(next), big: true },
        { label: 'Hike', value: pct(p), hint: `${inr(next - cur)} a ${v.per}` },
        { label: 'Per month', value: inr(next / k), hint: `${inr((next - cur) / k)} more` },
        { label: 'Per year', value: inr((next / k) * 12) },
        { label: 'Hike after inflation', value: pct(real), hint: real < 0 ? 'Buying power falls' : 'Rise in buying power' },
        ...(late > 0 ? [{ label: 'Arrears', value: inr(((next - cur) / k) * late), hint: 'Before tax' }] : []),
      ],
      note: 'Hike % = (new salary − current salary) ÷ current salary × 100. These are gross figures before tax, PF and other deductions.',
      table: {
        headers: ['Hike', 'New salary', 'Increase', 'New monthly'],
        rows: [5, 8, 10, 12, 15, 20, 25, 30, 40, 50, 100].map((x) => [`${x}%`, inr(cur * (1 + x / 100)), inr((cur * x) / 100), inr((cur * (1 + x / 100)) / k)]),
        title: 'Hike table',
        csvName: 'salary-hike-table.csv',
      },
    };
  },
});


export default tools({
  'tds-calculator': tds,
  'stamp-duty-calculator': stamp,
  'capital-gains-tax-india': capGains,
  'advance-tax-calculator': advance,
  'leave-encashment-calculator': leave,
  'salary-hike-calculator': hike,
});
