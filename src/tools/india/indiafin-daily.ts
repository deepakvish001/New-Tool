/** Saka / Vikram Samvat dates and electricity bill. */
import { calcTool, tools } from '../../lib/factories';
import { pct, fmt } from '../../lib/ui';
import { inr, disclaimer, need } from './_fin';
import { isoToday, niceDate, num, parseDate, positive } from './_indiafin-ui';
import { toDevanagariDigits } from './_words';

const MONTHS = ['Chaitra', 'Vaisakha', 'Jyaistha', 'Ashadha', 'Shravana', 'Bhadra', 'Ashvina', 'Kartika', 'Agrahayana', 'Pausha', 'Magha', 'Phalguna'];
const MONTHS_HI = ['चैत्र', 'वैशाख', 'ज्येष्ठ', 'आषाढ़', 'श्रावण', 'भाद्रपद', 'आश्विन', 'कार्तिक', 'अग्रहायण', 'पौष', 'माघ', 'फाल्गुन'];
const DAYS_HI = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
const DAY = 86400000;
const leap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const lengths = (saka: number) => [leap(saka + 78) ? 31 : 30, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 30];
/** 1 Chaitra of a Saka year as a UTC timestamp: 22 March, or 21 March in leap years. */
const newYear = (saka: number) => Date.UTC(saka + 78, 2, leap(saka + 78) ? 21 : 22);

function toSaka(d: Date) {
  let y = d.getUTCFullYear() - 78;
  if (d.getTime() < newYear(y)) y--;
  let n = Math.round((d.getTime() - newYear(y)) / DAY);
  const len = lengths(y);
  let m = 0;
  while (n >= len[m]) n -= len[m++];
  return { y, m, d: n + 1 };
}
function fromSaka(y: number, m: number, d: number): Date {
  const len = lengths(y);
  let n = d - 1;
  for (let k = 0; k < m; k++) n += len[k];
  return new Date(newYear(y) + n * DAY);
}

/** Approximate new moon (UTC ms) for lunation k since January 2000 (main periodic terms). */
function newMoon(k: number): number {
  const T = k / 1236.85;
  const r = Math.PI / 180;
  const M = (2.5534 + 29.1053567 * k) * r;
  const Mp = (201.5643 + 385.81693528 * k + 0.0107582 * T * T) * r;
  const F = (160.7108 + 390.67050284 * k) * r;
  const jde =
    2451550.09766 + 29.530588861 * k + 0.00015437 * T * T
    - 0.4072 * Math.sin(Mp) + 0.17241 * Math.sin(M) + 0.01608 * Math.sin(2 * Mp) + 0.01039 * Math.sin(2 * F)
    + 0.00739 * Math.sin(Mp - M) - 0.00514 * Math.sin(Mp + M) + 0.00208 * Math.sin(2 * M);
  return (jde - 2440587.5) * DAY;
}
/** Day after the last new moon before the given date, as an India calendar date. */
function dayAfterMoon(before: number): Date {
  let k = Math.floor((before - Date.UTC(2000, 0, 6)) / DAY / 29.530588861) + 1;
  while (newMoon(k) > before) k--;
  const ist = new Date(newMoon(k) + 5.5 * 3600000);
  return new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + 1));
}
/** Sun enters sidereal Aries around 14 April and sidereal Scorpio around 16 November. */
const chaitra = (y: number) => dayAfterMoon(Date.UTC(y, 3, 14));
const kartik = (y: number) => dayAfterMoon(Date.UTC(y, 10, 16));

const calendar = calcTool({
  formTitle: 'Date',
  fields: [
    { key: 'dir', label: 'Convert from', type: 'segmented', options: [{ value: 'g', label: 'Gregorian' }, { value: 's', label: 'Saka' }], default: 'g' },
    { key: 'date', label: 'Gregorian date', type: 'date', default: isoToday(), showIf: (v) => v.dir === 'g' },
    { key: 'sy', label: 'Saka year', type: 'number', default: toSaka(parseDate(isoToday())).y, min: 1, step: 1, showIf: (v) => v.dir === 's' },
    { key: 'sm', label: 'Saka month', type: 'select', options: MONTHS.map((m, i) => ({ value: String(i), label: `${m} (${MONTHS_HI[i]})` })), default: '0', showIf: (v) => v.dir === 's' },
    { key: 'sd', label: 'Day', type: 'number', default: 1, min: 1, max: 31, step: 1, showIf: (v) => v.dir === 's' },
  ],
  compute: (v) => {
    let d: Date;
    if (v.dir === 'g') {
      d = parseDate(v.date, 'date');
      need(d.getUTCFullYear() >= 1900 && d.getUTCFullYear() <= 2200, 'Choose a date between 1900 and 2200.');
    } else {
      const y = Math.round(num(v.sy, 'the Saka year', 1822, 2121));
      const m = Number(v.sm);
      const max = lengths(y)[m];
      const dd = Math.round(num(v.sd, 'the day', 1));
      need(dd <= max, `${MONTHS[m]} ${y} has ${max} days.`);
      d = fromSaka(y, m, dd);
    }
    const s = toSaka(d);
    const gy = d.getUTCFullYear();
    const ch = chaitra(gy);
    const ka = kartik(gy);
    const near = (x: Date) => Math.abs(d.getTime() - x.getTime()) <= 2 * DAY;
    const vsN = d >= ch ? gy + 57 : gy + 56;
    const vsG = d >= ka ? gy + 57 : gy + 56;
    const len = lengths(s.y);
    return {
      results: [
        { label: 'Saka date', value: `${s.d} ${MONTHS[s.m]} ${s.y}`, big: true, hint: `${toDevanagariDigits(String(s.d))} ${MONTHS_HI[s.m]} ${toDevanagariDigits(String(s.y))}` },
        { label: 'Gregorian date', value: niceDate(d) },
        { label: 'Day', value: d.toLocaleDateString('en-IN', { weekday: 'long', timeZone: 'UTC' }), hint: DAYS_HI[d.getUTCDay()] },
        { label: 'Vikram Samvat (north India)', value: `${vsN}`, hint: near(ch) ? 'New year is within a day or two: check a panchang' : `New year around ${niceDate(ch)}` },
        { label: 'Vikram Samvat (Gujarat)', value: `${vsG}`, hint: near(ka) ? 'New year is within a day or two: check a panchang' : `New year around ${niceDate(ka)}` },
      ],
      note: 'The Saka date follows the official Indian national calendar and is exact. Vikram Samvat years are approximate because they begin on a lunar date, and the start can shift by a day or two with sunrise and local tradition. This tool does not give the tithi.',
      table: {
        headers: ['Saka month', 'Hindi', 'Begins on', 'Days'],
        rows: MONTHS.map((m, i) => [m + (i === s.m ? ' (current)' : ''), MONTHS_HI[i], niceDate(fromSaka(s.y, i, 1)), len[i]]),
        title: `Saka year ${s.y}`,
        csvName: `saka-${s.y}.csv`,
      },
    };
  },
});

const electricity = calcTool({
  fields: [
    { key: 'src', label: 'Usage from', type: 'segmented', options: [{ value: 'units', label: 'Units' }, { value: 'meter', label: 'Meter readings' }], default: 'units' },
    { key: 'units', label: 'Units used (kWh)', type: 'number', default: 320, min: 0, showIf: (v) => v.src === 'units' },
    { key: 'prev', label: 'Previous reading', type: 'number', default: 12450, min: 0, showIf: (v) => v.src === 'meter' },
    { key: 'cur', label: 'Current reading', type: 'number', default: 12770, min: 0, showIf: (v) => v.src === 'meter' },
    { key: 'months', label: 'Months billed', type: 'number', default: 1, min: 1, max: 12, step: 1 },
    { key: 'slabs', label: 'Monthly slabs', type: 'textarea', mono: true, rows: 5, default: '100 = 4.00\n200 = 5.50\n400 = 7.00\nabove = 8.00', hint: 'One per line: upper limit in units = ₹ per unit. End with “above = rate”.' },
    {
      key: 'mode',
      label: 'How slabs apply',
      type: 'select',
      options: [
        { value: 'tele', label: 'Each slab at its own rate (telescopic)' },
        { value: 'flat', label: 'All units at the highest slab reached' },
      ],
      default: 'tele',
    },
    { key: 'load', label: 'Sanctioned load (kW)', type: 'number', default: 3, min: 0, step: 0.5 },
    { key: 'fixed', label: 'Fixed charge (₹ per kW per month)', type: 'number', default: 50, min: 0 },
    { key: 'fuel', label: 'Fuel or power adjustment (₹ per unit)', type: 'number', default: 0.2, step: 0.01 },
    { key: 'duty', label: 'Electricity duty (%)', type: 'number', default: 6, min: 0, step: 0.5 },
    { key: 'rent', label: 'Meter rent and other charges (₹)', type: 'number', default: 0, min: 0 },
    { key: 'sub', label: 'Subsidy or rebate (₹)', type: 'number', default: 0, min: 0 },
  ],
  compute: (v) => {
    let u: number;
    if (v.src === 'meter') {
      const a = num(v.prev, 'the previous reading');
      const b = num(v.cur, 'the current reading');
      need(b >= a, 'The current reading is lower than the previous one. If the meter was replaced or rolled over, enter the units directly.');
      u = b - a;
    } else u = num(v.units, 'the units used');
    const mo = Math.round(positive(v.months, 'the months billed', 12));
    const lines = String(v.slabs).split('\n').map((x) => x.trim()).filter(Boolean);
    need(lines.length > 0, 'Enter at least one slab, for example “above = 7”.');
    let from = 0;
    const slabs = lines.map((l, i) => {
      const m = /^(above|rest|\d+(?:\.\d+)?)\s*[=:,\s]\s*₹?\s*(\d+(?:\.\d+)?)$/i.exec(l);
      need(!!m, `Slab line ${i + 1} is not clear. Write it like “100 = 4.00” or “above = 8.00”.`);
      const to = /^\d/.test(m![1]) ? Number(m![1]) * mo : Infinity;
      need(to > from, `Slab line ${i + 1} must have a higher limit than the line before it.`);
      const s = { from, to, rate: Number(m![2]) };
      from = to;
      return s;
    });
    // Usage beyond the last limit is billed at the last rate.
    slabs[slabs.length - 1].to = Infinity;
    const top = slabs.find((s) => u <= s.to)!;
    const rows: (string | number)[][] = [];
    let energy = 0;
    for (const s of slabs) {
      const n = v.mode === 'flat' ? (s === top ? u : 0) : Math.max(0, Math.min(u, s.to) - s.from);
      const c = n * s.rate;
      energy += c;
      const label = v.mode === 'flat' && s === top ? `All units at the ${fmt(s.from, 0)}+ slab` : s.to === Infinity ? `Above ${fmt(s.from, 0)}` : `${fmt(s.from, 0)} to ${fmt(s.to, 0)}`;
      if (n > 0) rows.push([label, fmt(n, 2), inr(s.rate, 2), inr(c, 2)]);
    }
    const load = num(v.load, 'the sanctioned load');
    const fixed = load * num(v.fixed, 'the fixed charge') * mo;
    need(Number.isFinite(v.fuel), 'Enter the fuel adjustment, or 0.');
    const fuel = u * v.fuel;
    const dutyPct = num(v.duty, 'the electricity duty', 0, 100);
    const duty = ((energy + fixed + fuel) * dutyPct) / 100;
    const rent = num(v.rent, 'the other charges');
    const sub = num(v.sub, 'the subsidy');
    const total = Math.max(0, energy + fixed + fuel + duty + rent - sub);
    rows.push(
      ['Fixed charge', `${fmt(load, 2)} kW × ${mo} mo`, inr(v.fixed, 2), inr(fixed, 2)],
      ['Fuel or power adjustment', fmt(u, 2), inr(v.fuel, 2), inr(fuel, 2)],
      ['Electricity duty', '', pct(dutyPct), inr(duty, 2)],
      ...(rent ? [['Meter rent and other', '', '', inr(rent, 2)]] : []),
      ...(sub ? [['Subsidy or rebate', '', '', inr(-sub, 2)]] : []),
      ['Total', '', '', inr(total, 2)],
    );
    return {
      results: [
        { label: 'Estimated bill', value: inr(total), big: true },
        { label: 'Units used', value: `${fmt(u, 2)} kWh` },
        { label: 'Energy charge', value: inr(energy) },
        { label: 'Average cost per unit', value: u > 0 ? inr(total / u, 2) : '—' },
        { label: 'Cost of the next unit', value: inr((slabs.find((s) => u < s.to)!.rate + v.fuel) * (1 + dutyPct / 100), 2), hint: v.mode === 'flat' ? 'Crossing a slab raises the rate for every unit' : 'Before any slab change' },
        { label: 'Average per day', value: `${fmt(u / (mo * 30), 1)} units` },
      ],
      note: 'The slabs shown are an example, not the tariff of any company. Copy the slabs, fixed charge and duty from your own bill for an accurate result. Here duty is applied to energy, fixed and fuel charges; some states charge it on energy only.',
      element: disclaimer(),
      table: { headers: ['Charge', 'Quantity', 'Rate', 'Amount'], rows, title: 'Bill breakdown', csvName: 'electricity-bill.csv' },
    };
  },
});

export default tools({
  'hindu-calendar-date': calendar,
  'electricity-bill-india': electricity,
});
