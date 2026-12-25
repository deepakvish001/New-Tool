/** Budget planners with saved rows, and the party quantity planner. */
import { calcTool } from '../../lib/factories';
import { fmt, pct } from '../../lib/ui';
import { currencyField, cur, dataTable, donutChart, todayISO, parseISODate, longDate } from './_kit';
import { daysBetween, addMonthsClamp } from './_time';
import { rowTool, num, bad } from './_money-ui';

/** Chart slices: the first 7 and the rest as "Others", so the shares always add up. */
const topSlices = (a: { label: string; value: number }[]) => (a.length <= 8 ? a : [...a.slice(0, 7), { label: 'Others', value: a.slice(7).reduce((s, x) => s + x.value, 0) }]);

// ---------------------------------------------------------------------------
const CYCLES: Record<string, { perYear: number; label: string; next: (d: Date, k: number) => Date }> = {
  weekly: { perYear: 365.25 / 7, label: 'Weekly', next: (d, k) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7 * k) },
  monthly: { perYear: 12, label: 'Monthly', next: (d, k) => addMonthsClamp(d, k) },
  quarterly: { perYear: 4, label: 'Quarterly', next: (d, k) => addMonthsClamp(d, 3 * k) },
  half: { perYear: 2, label: 'Half-yearly', next: (d, k) => addMonthsClamp(d, 6 * k) },
  yearly: { perYear: 1, label: 'Yearly', next: (d, k) => addMonthsClamp(d, 12 * k) },
};
const subs = rowTool({
  rowsTitle: 'Subscriptions',
  addLabel: 'Add subscription',
  store: 'money-subscriptions',
  fields: [currencyField('INR')],
  cols: [
    { key: 'name', label: 'Service', type: 'text' },
    { key: 'price', label: 'Price', type: 'number' },
    { key: 'cycle', label: 'Billed', type: 'select', options: Object.entries(CYCLES).map(([value, x]) => ({ value, label: x.label })) },
    { key: 'date', label: 'A billing date', type: 'date' },
  ],
  initial: () => [
    { name: 'Video streaming', price: 499, cycle: 'monthly', date: todayISO(6) },
    { name: 'Music', price: 119, cycle: 'monthly', date: todayISO(12) },
    { name: 'Cloud storage', price: 1300, cycle: 'yearly', date: todayISO(80) },
    { name: 'Gym', price: 4500, cycle: 'quarterly', date: todayISO(25) },
  ],
  blank: () => ({ name: '', price: NaN, cycle: 'monthly', date: todayISO() }),
  compute: (rows, v) => {
    const c = v.currency;
    const today = parseISODate(todayISO())!;
    const list = rows
      .filter((r) => num(r.price) > 0)
      .map((r, i) => {
        const cy = CYCLES[r.cycle] ?? CYCLES.monthly;
        const start = parseISODate(r.date);
        let next: Date | null = null;
        if (start) {
          let k = daysBetween(start, today) > 0 ? Math.max(0, Math.floor((daysBetween(start, today) / 365.25) * cy.perYear) - 1) : 0;
          next = cy.next(start, k);
          while (daysBetween(today, next) < 0) next = cy.next(start, ++k);
        }
        return { name: String(r.name || `Subscription ${i + 1}`), year: r.price * cy.perYear, price: r.price as number, cycle: cy.label, weekly: cy === CYCLES.weekly, next };
      });
    if (!list.length) return bad('Add a subscription and its price.');
    const year = list.reduce((a, x) => a + x.year, 0);
    const soon = list.filter((x) => x.next).sort((a, b) => a.next!.getTime() - b.next!.getTime());
    const top = [...list].sort((a, b) => b.year - a.year);
    // A weekly plan is charged several times in 30 days.
    const in30 = soon.reduce((a, x) => a + x.price * (daysBetween(today, x.next!) > 30 ? 0 : x.weekly ? Math.floor((30 - daysBetween(today, x.next!)) / 7) + 1 : 1), 0);
    return {
      results: [
        { label: 'Cost per month', value: cur(year / 12, c), big: true, hint: `${list.length} subscriptions` },
        { label: 'Cost per year', value: cur(year, c) },
        { label: 'Per day', value: cur(year / 365.25, c) },
        { label: 'Next payments in 30 days', value: cur(in30, c) },
        { label: 'Over 5 years', value: cur(year * 5, c, 0) },
      ],
      elements: [
        donutChart(
          topSlices(top.map((x) => ({ label: x.name, value: x.year / 12 }))),
          { format: (n) => cur(n, c), center: cur(year / 12, c, 0), centerLabel: 'per month' },
        ),
        dataTable(['Service', 'Next payment', 'In days', 'Amount', 'Billed', 'Per year'], soon.map((x) => [x.name, longDate(x.next!), daysBetween(today, x.next!), cur(x.price, c), x.cycle, cur(x.year, c)]), { title: 'Upcoming payments', csvName: 'subscriptions.csv' }),
      ],
    };
  },
});

// ---------------------------------------------------------------------------
const wedding = rowTool({
  rowsTitle: 'Budget categories',
  addLabel: 'Add category',
  store: 'money-wedding',
  fields: [
    currencyField('INR'),
    { key: 'total', label: 'Total budget', type: 'number', default: 1500000, min: 0 },
    { key: 'guests', label: 'Guests', type: 'number', default: 250, min: 0 },
    { key: 'buffer', label: 'Emergency buffer (%)', type: 'number', default: 5, min: 0, max: 50 },
  ],
  cols: [
    { key: 'name', label: 'Category', type: 'text' },
    { key: 'pct', label: 'Share %', type: 'number' },
    { key: 'spent', label: 'Booked / paid', type: 'number' },
  ],
  initial: [
    ['Venue and stay', 25],
    ['Catering', 28],
    ['Decor and lighting', 12],
    ['Clothes and jewellery', 12],
    ['Photos and video', 8],
    ['Music and events', 5],
    ['Makeup and mehndi', 3],
    ['Invitations and gifts', 4],
    ['Travel and rituals', 3],
  ].map(([name, p]) => ({ name, pct: p, spent: 0 })),
  blank: () => ({ name: '', pct: NaN, spent: 0 }),
  compute: (rows, v) => {
    const c = v.currency;
    if (!(v.total > 0)) return bad('Enter your total budget.');
    const buffer = (v.total * Math.min(100, Math.max(0, num(v.buffer)))) / 100;
    const pool = v.total - buffer;
    const sum = rows.reduce((a, r) => a + Math.max(0, num(r.pct)), 0);
    if (!(sum > 0)) return bad('Give at least one category a share.');
    const list = rows.map((r, i) => ({ name: String(r.name || `Category ${i + 1}`), plan: (pool * Math.max(0, num(r.pct))) / sum, spent: num(r.spent) }));
    const spent = list.reduce((a, r) => a + r.spent, 0);
    const over = list.filter((r) => r.spent > r.plan + 0.5);
    return {
      results: [
        { label: 'Left to spend', value: cur(v.total - spent, c, 0), big: true, hint: `${fmt((spent / v.total) * 100, 1)}% of the budget is used` },
        { label: 'Booked or paid', value: cur(spent, c, 0) },
        { label: 'Budget per guest', value: v.guests > 0 ? cur(v.total / v.guests, c, 0) : '—' },
        { label: 'Buffer kept aside', value: cur(buffer, c, 0) },
        { label: 'Over budget', value: over.length ? over.length + (over.length === 1 ? ' category' : ' categories') : 'None', hint: over.map((r) => r.name).join(', ') || undefined },
      ],
      note: Math.abs(sum - 100) > 0.01 ? `Your shares add up to ${fmt(sum, 1)}%, so they were scaled to 100%.` : undefined,
      elements: [
        donutChart(topSlices(list.map((r) => ({ label: r.name, value: r.plan }))), { format: (n) => cur(n, c, 0) }),
        dataTable(['Category', 'Planned', 'Booked / paid', 'Left', 'Planned per guest'], list.map((r) => [r.name, cur(r.plan, c, 0), cur(r.spent, c, 0), cur(r.plan - r.spent, c, 0), v.guests > 0 ? cur(r.plan / v.guests, c, 0) : '—']), { title: 'Plan', csvName: 'wedding-budget.csv', foot: ['Total', cur(pool, c, 0), cur(spent, c, 0), cur(pool - spent, c, 0), ''] }),
      ],
    };
  },
});

// ---------------------------------------------------------------------------
const PER: Record<string, string> = { total: 'Whole trip', day: 'Per day', night: 'Per night', person: 'Per person', pday: 'Per person per day' };
const trip = rowTool({
  rowsTitle: 'Expenses',
  addLabel: 'Add expense',
  store: 'money-trip',
  fields: [
    currencyField('INR'),
    { key: 'people', label: 'Travellers', type: 'number', default: 2, min: 1, step: 1 },
    { key: 'days', label: 'Days', type: 'number', default: 5, min: 1, step: 1 },
    { key: 'buffer', label: 'Buffer (%)', type: 'number', default: 10, min: 0 },
    { key: 'budget', label: 'Budget limit (optional)', type: 'number', default: 60000, min: 0 },
  ],
  cols: [
    { key: 'name', label: 'Expense', type: 'text' },
    { key: 'amt', label: 'Amount', type: 'number' },
    { key: 'per', label: 'Charged', type: 'select', width: 'minmax(0,1.3fr)', options: Object.entries(PER).map(([value, label]) => ({ value, label })) },
  ],
  initial: [
    { name: 'Flights or train', amt: 7500, per: 'person' },
    { name: 'Hotel', amt: 3200, per: 'night' },
    { name: 'Food', amt: 900, per: 'pday' },
    { name: 'Local transport', amt: 800, per: 'day' },
    { name: 'Tickets and activities', amt: 2000, per: 'person' },
    { name: 'Shopping', amt: 5000, per: 'total' },
  ],
  blank: () => ({ name: '', amt: NaN, per: 'total' }),
  compute: (rows, v) => {
    const c = v.currency;
    const p = Math.round(v.people);
    const d = Math.round(v.days);
    if (!(p >= 1) || !(d >= 1)) return bad('Enter at least one traveller and one day.');
    const mult: Record<string, number> = { total: 1, day: d, night: Math.max(1, d - 1), person: p, pday: p * d };
    const list = rows.filter((r) => num(r.amt) > 0).map((r, i) => ({ name: String(r.name || `Expense ${i + 1}`), per: PER[r.per] ?? PER.total, unit: r.amt as number, total: r.amt * (mult[r.per] ?? 1) }));
    if (!list.length) return bad('Add at least one expense.');
    const sub = list.reduce((a, r) => a + r.total, 0);
    const buf = (sub * num(v.buffer)) / 100;
    const total = sub + buf;
    return {
      results: [
        { label: 'Trip total', value: cur(total, c, 0), big: true, hint: buf ? `includes ${cur(buf, c, 0)} buffer` : undefined },
        { label: 'Per person', value: cur(total / p, c, 0) },
        { label: 'Per day', value: cur(total / d, c, 0) },
        { label: 'Per person per day', value: cur(total / d / p, c, 0) },
        ...(v.budget > 0 ? [{ label: total <= v.budget ? 'Under budget by' : 'Over budget by', value: cur(Math.abs(v.budget - total), c, 0) }] : []),
      ],
      elements: [
        donutChart(topSlices(list.map((r) => ({ label: r.name, value: r.total }))), { format: (n) => cur(n, c, 0) }),
        dataTable(['Expense', 'Amount', 'Charged', 'Total', 'Per person'], list.map((r) => [r.name, cur(r.unit, c), r.per, cur(r.total, c, 0), cur(r.total / p, c, 0)]), { title: 'Breakdown', csvName: 'trip-budget.csv', foot: ['Total with buffer', '', '', cur(total, c, 0), cur(total / p, c, 0)] }),
      ],
      note: `Hotels are counted for ${Math.max(1, d - 1)} night${d - 1 > 1 ? 's' : ''} on a ${d}-day trip.`,
    };
  },
});

// ---------------------------------------------------------------------------
const party = calcTool({
  fields: [
    { key: 'adults', label: 'Adults', type: 'number', default: 25, min: 0, step: 1 },
    { key: 'kids', label: 'Children', type: 'number', default: 8, min: 0, step: 1 },
    { key: 'hours', label: 'Party length', type: 'range', min: 1, max: 10, default: 4, unit: ' h' },
    { key: 'menu', label: 'Menu', type: 'select', options: [{ value: 'indian', label: 'Indian meal' }, { value: 'bbq', label: 'Barbecue / buffet' }, { value: 'pizza', label: 'Pizza party' }, { value: 'snacks', label: 'Snacks only' }], default: 'indian' },
    { key: 'veg', label: 'Vegetarian guests', type: 'range', min: 0, max: 100, step: 5, default: 50, unit: '%', showIf: (v) => v.menu === 'indian' || v.menu === 'bbq' },
    { key: 'extra', label: 'Extra for safety', type: 'range', min: 0, max: 30, default: 10, unit: '%' },
    { key: 'hot', label: 'Hot weather or dancing', type: 'checkbox', default: false },
  ],
  compute: (v) => {
    const a = Math.max(0, Math.round(num(v.adults)));
    const k = Math.max(0, Math.round(num(v.kids)));
    if (a + k < 1) return bad('Enter how many guests are coming.');
    if (a + k > 100000) return bad('Enter fewer guests.');
    const e = a + k * 0.6; // adult portions
    const x = 1 + v.extra / 100;
    const veg = v.veg / 100;
    const kg = (g: number) => `${fmt(Math.ceil((g * e * x) / 100) / 10, 1)} kg`;
    const pc = (n: number) => `${fmt(Math.ceil(n * e * x))}`;
    const drinks = (v.hours + 1) * (v.hot ? 1.3 : 1);
    const all = (a + k) * x;
    const rows: [string, string, string][] = [];
    const add = (item: string, q: string, how: string) => rows.push([item, q, how]);
    if (v.menu === 'indian') {
      add('Rice (uncooked)', kg(80), '80 g per adult');
      add('Rotis / puris', pc(3), '3 per adult');
      add('Dal (dry)', kg(35), '35 g per adult');
      add('Vegetable curry', kg(150), '150 g per adult');
      if (veg > 0) add('Paneer', kg(80 * veg), '80 g per vegetarian');
      if (veg < 1) add('Chicken or mutton (raw, with bone)', kg(220 * (1 - veg)), '220 g per non-vegetarian');
      add('Raita / curd', kg(80), '80 g per adult');
      add('Salad', kg(60), '60 g per adult');
      add('Starters', pc(4), '4 pieces per adult');
      add('Sweets', pc(2), '2 pieces per adult');
    } else if (v.menu === 'bbq') {
      if (veg < 1) add('Meat (raw)', kg(230 * (1 - veg)), '230 g per meat eater');
      if (veg > 0) add('Paneer / veg skewers', kg(200 * veg), '200 g per vegetarian');
      add('Bread rolls', pc(1.5), '1.5 per adult');
      add('Potato or pasta salad', kg(130), '130 g per adult');
      add('Green salad', kg(70), '70 g per adult');
      add('Sauces and dips', kg(50), '50 g per adult');
      add('Dessert', pc(1.5), '1.5 portions per adult');
    } else if (v.menu === 'pizza') {
      add('Pizzas (large, 8 slices)', `${fmt(Math.ceil((3 * a + 2 * k) * x / 8))}`, '3 slices per adult, 2 per child');
      add('Garlic bread pieces', pc(2), '2 per adult');
      add('Salad', kg(60), '60 g per adult');
      add('Dessert', pc(1), '1 portion per adult');
    } else {
      add('Finger food pieces', pc(4 + v.hours * 2), '4 to start, then 2 per hour');
      add('Chips and nuts', kg(60), '60 g per adult');
      add('Dips', kg(50), '50 g per adult');
      add('Sweet bites', pc(2), '2 per adult');
    }
    const glasses = (a + k) * drinks * x;
    add('Cake', kg(100), '100 g per adult');
    add('Water', `${fmt(Math.ceil(glasses * 0.5 * 0.25))} L`, 'half of all drinks, 250 ml each');
    add('Soft drinks and juice', `${fmt(Math.ceil(glasses * 0.5 * 0.25))} L`, `about ${Math.ceil((glasses * 0.5 * 0.25) / 2)} bottles of 2 L`);
    add('Ice', `${fmt(Math.ceil((a + k) * (v.hot ? 0.7 : 0.45)))} kg`, 'drinks and cooling');
    add('Plates', fmt(Math.ceil(all * 1.5)), '1.5 per guest');
    add('Glasses or cups', fmt(Math.ceil(all * 2)), '2 per guest');
    add('Napkins', fmt(Math.ceil(all * 3)), '3 per guest');
    return {
      results: [
        { label: 'Guests', value: fmt(a + k), big: true, hint: `${fmt(e, 1)} adult portions` },
        { label: 'Drinks to serve', value: fmt(Math.ceil(glasses)), hint: `${fmt(drinks, 1)} per guest` },
        { label: 'Tables of 8', value: Math.ceil((a + k) / 8) },
        { label: 'Safety margin', value: pct(v.extra) },
      ],
      table: { headers: ['Item', 'Quantity', 'How it is counted'], rows, title: 'Shopping list', csvName: 'party-shopping-list.csv' },
      note: 'Children count as 0.6 of an adult portion. These are caterers’ rules of thumb: adjust for big eaters, meal time and leftovers.',
    };
  },
});

export default {
  'subscription-cost-tracker': subs,
  'wedding-budget': wedding,
  'trip-budget': trip,
  'party-planner-quantity': party,
};
