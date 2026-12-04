/** Everyday calculators: trip fuel cost, appliance electricity cost, screen resolution & PPI. */
import { calcTool, type CalcResult } from '../../lib/factories';
import { fmt } from '../../lib/ui';
import { currencyField, cur, isNum, dataTable, donutChart, col } from './_kit';

const bad = (msg: string): CalcResult => ({ error: msg });

// ---------------------------------------------------------------------------
const L_PER_GAL_US = 3.785411784;
const L_PER_GAL_UK = 4.54609;
const fuel = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'dist', label: 'Trip distance', type: 'number', default: 350, min: 0 },
    { key: 'dunit', label: 'Distance unit', type: 'segmented', options: [{ value: 'km', label: 'km' }, { value: 'mi', label: 'miles' }], default: 'mi' },
    { key: 'round', label: 'Round trip (double the distance)', type: 'checkbox', default: false },
    { key: 'eff', label: 'Fuel economy', type: 'number', default: 30, min: 0, step: 0.1 },
    {
      key: 'eunit',
      label: 'Economy unit',
      type: 'select',
      options: [
        { value: 'mpgus', label: 'Miles per US gallon (mpg)' },
        { value: 'mpguk', label: 'Miles per UK gallon' },
        { value: 'kml', label: 'Kilometres per litre (km/L)' },
        { value: 'l100', label: 'Litres per 100 km' },
      ],
      default: 'mpgus',
    },
    { key: 'price', label: 'Fuel price', type: 'number', default: 3.45, min: 0, step: 0.01 },
    { key: 'punit', label: 'Price per', type: 'segmented', options: [{ value: 'gal', label: 'US gallon' }, { value: 'galuk', label: 'UK gallon' }, { value: 'l', label: 'Litre' }], default: 'gal' },
    { key: 'people', label: 'Split between people', type: 'number', default: 1, min: 1, step: 1 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.dist > 0)) return bad('Enter the trip distance.');
    if (!(v.eff > 0)) return bad('Enter your vehicle’s fuel economy.');
    if (!(v.price >= 0) || !isNum(v.price)) return bad('Enter the fuel price.');
    const km = v.dist * (v.dunit === 'mi' ? 1.609344 : 1) * (v.round ? 2 : 1);
    const kmPerL = v.eunit === 'kml' ? v.eff : v.eunit === 'l100' ? 100 / v.eff : v.eunit === 'mpgus' ? (v.eff * 1.609344) / L_PER_GAL_US : (v.eff * 1.609344) / L_PER_GAL_UK;
    const litres = km / kmPerL;
    const pricePerL = v.punit === 'l' ? v.price : v.punit === 'gal' ? v.price / L_PER_GAL_US : v.price / L_PER_GAL_UK;
    const cost = litres * pricePerL;
    const people = Math.max(1, Math.round(v.people) || 1);
    return {
      results: [
        { label: 'Fuel cost', value: cur(cost, c), big: true, hint: v.round ? 'round trip' : 'one way' },
        { label: 'Fuel needed', value: `${fmt(litres, 1)} L · ${fmt(litres / L_PER_GAL_US, 2)} US gal` },
        ...(people > 1 ? [{ label: 'Cost per person', value: cur(cost / people, c) }] : []),
        { label: `Cost per ${v.dunit === 'mi' ? 'mile' : 'km'}`, value: cur(cost / (km / (v.dunit === 'mi' ? 1.609344 : 1)), c, 3) },
        { label: 'Total distance', value: `${fmt(km, 1)} km · ${fmt(km / 1.609344, 1)} mi` },
        { label: 'Economy', value: `${fmt(kmPerL, 2)} km/L · ${fmt(100 / kmPerL, 2)} L/100 km` },
      ],
      element: dataTable(
        ['Fuel price change', 'Trip cost'],
        [-0.2, -0.1, 0, 0.1, 0.2].map((d) => [d === 0 ? 'Current price' : `${d > 0 ? '+' : ''}${d * 100}%`, cur(cost * (1 + d), c)]),
        { title: 'If prices change' },
      ),
    };
  },
});

// ---------------------------------------------------------------------------
const electricity = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'rate', label: 'Electricity price per kWh (unit)', type: 'number', default: 0.17, min: 0, step: 0.01 },
    {
      key: 'list',
      label: 'Appliances: name, watts, hours per day, quantity',
      type: 'textarea',
      rows: 8,
      default: 'Refrigerator, 150, 10\nAir conditioner, 1500, 6\nLED TV, 100, 5\nLaptop, 60, 8\nWashing machine, 500, 1\nLED bulbs, 9, 6, 8\nWi-Fi router, 10, 24',
      hint: 'Quantity is optional. A fridge cycles on and off, so use the hours it actually runs (about 8–12 h).',
    },
    { key: 'days', label: 'Days per month', type: 'number', default: 30, min: 1, max: 31 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.rate >= 0) || !isNum(v.rate)) return bad('Enter your electricity price per kWh.');
    const items: { name: string; w: number; hrs: number; qty: number; kwh: number }[] = [];
    for (const line of String(v.list).split('\n')) {
      const parts = line.split(/[,;\t]/).map((s) => s.trim());
      if (parts.length < 3) continue;
      const nums = parts.slice(1).map(Number);
      const [w, hrs, qty = 1] = nums;
      if (!(w >= 0) || !(hrs >= 0) || hrs > 24) continue;
      items.push({ name: parts[0] || 'Appliance', w, hrs, qty: qty > 0 ? qty : 1, kwh: (w * hrs * (qty > 0 ? qty : 1)) / 1000 });
    }
    if (!items.length) return bad('Add appliances as "name, watts, hours per day", one per line.');
    const days = isNum(v.days) ? v.days : 30;
    const daily = items.reduce((a, b) => a + b.kwh, 0);
    return {
      results: [
        { label: 'Monthly cost', value: cur(daily * days * v.rate, c), big: true, hint: `${fmt(daily * days, 1)} kWh` },
        { label: 'Daily', value: cur(daily * v.rate, c), hint: `${fmt(daily, 2)} kWh` },
        { label: 'Yearly', value: cur(daily * 365 * v.rate, c), hint: `${fmt(daily * 365, 0)} kWh` },
      ],
      element: col(
        donutChart(
          items.map((i) => ({ label: i.name, value: i.kwh * days * v.rate })),
          { format: (x) => cur(x, c), center: cur(daily * days * v.rate, c, 0), centerLabel: 'per month' },
        ),
        dataTable(
          ['Appliance', 'Power', 'Hours/day', 'Qty', 'kWh/day', 'Per day', 'Per month', 'Per year'],
          items.map((i) => [i.name, `${fmt(i.w)} W`, fmt(i.hrs, 1), i.qty, fmt(i.kwh, 3), cur(i.kwh * v.rate, c), cur(i.kwh * days * v.rate, c), cur(i.kwh * 365 * v.rate, c)]),
          { title: 'Breakdown', csvName: 'electricity-cost.csv', foot: ['Total', '', '', '', fmt(daily, 3), cur(daily * v.rate, c), cur(daily * days * v.rate, c), cur(daily * 365 * v.rate, c)] },
        ),
      ),
      note: 'kWh = watts × hours ÷ 1000. Cost = kWh × price per kWh. Real use varies with thermostats, standby power and tiered tariffs.',
    };
  },
});

// ---------------------------------------------------------------------------
const PRESETS = [
  { value: 'custom', label: 'Custom' },
  { value: '1920x1080x24', label: '24″ Full HD monitor (1920×1080)' },
  { value: '2560x1440x27', label: '27″ QHD monitor (2560×1440)' },
  { value: '3840x2160x27', label: '27″ 4K monitor (3840×2160)' },
  { value: '3840x2160x32', label: '32″ 4K monitor (3840×2160)' },
  { value: '5120x2880x27', label: '27″ 5K display (5120×2880)' },
  { value: '3440x1440x34', label: '34″ ultrawide (3440×1440)' },
  { value: '2560x1664x13.6', label: '13.6″ laptop (2560×1664)' },
  { value: '1920x1080x15.6', label: '15.6″ laptop (1920×1080)' },
  { value: '2556x1179x6.1', label: '6.1″ phone (2556×1179)' },
  { value: '2400x1080x6.5', label: '6.5″ phone (2400×1080)' },
  { value: '3840x2160x55', label: '55″ 4K TV (3840×2160)' },
  { value: '3840x2160x65', label: '65″ 4K TV (3840×2160)' },
];
function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : a;
}
const resolution = calcTool({
  fields: [
    { key: 'preset', label: 'Preset', type: 'select', options: PRESETS, default: '2560x1440x27' },
    { key: 'w', label: 'Width (px)', type: 'number', default: 2560, min: 1, width: 'sm', showIf: (v) => v.preset === 'custom' },
    { key: 'h', label: 'Height (px)', type: 'number', default: 1440, min: 1, width: 'sm', showIf: (v) => v.preset === 'custom' },
    { key: 'diag', label: 'Diagonal size (inches)', type: 'number', default: 27, min: 0.5, step: 0.1, showIf: (v) => v.preset === 'custom' },
    { key: 'scale', label: 'OS scaling', type: 'select', options: ['100', '125', '150', '175', '200', '250', '300'].map((s) => ({ value: s, label: `${s}%` })), default: '100' },
  ],
  compute: (v) => {
    let w = v.w;
    let hh = v.h;
    let diag = v.diag;
    if (v.preset !== 'custom') [w, hh, diag] = v.preset.split('x').map(Number);
    if (!(w > 0) || !(hh > 0) || !(diag > 0)) return bad('Enter the width, height and diagonal.');
    const diagPx = Math.hypot(w, hh);
    const ppi = diagPx / diag;
    const g = gcd(Math.round(w), Math.round(hh));
    let ar = `${Math.round(w) / g}:${Math.round(hh) / g}`;
    const ratio = w / hh;
    const named: [number, string][] = [
      [16 / 9, '16:9'],
      [16 / 10, '16:10'],
      [21 / 9, '≈21:9'],
      [4 / 3, '4:3'],
      [3 / 2, '3:2'],
      [19.5 / 9, '19.5:9'],
      [20 / 9, '20:9'],
    ];
    const near = named.find(([r]) => Math.abs(r - ratio) < 0.012);
    if (near && near[1] !== ar) ar += ` (${near[1]})`;
    const widthIn = (diag * w) / diagPx;
    const heightIn = (diag * hh) / diagPx;
    const s = Number(v.scale) / 100;
    const retina = 3438 / ppi;
    return {
      results: [
        { label: 'Pixel density', value: `${fmt(ppi, 2)} PPI`, big: true, hint: `${fmt(ppi / 2.54, 2)} pixels per cm` },
        { label: 'Aspect ratio', value: ar, hint: `${fmt(ratio, 4)} : 1` },
        { label: 'Total pixels', value: `${fmt(w * hh)} (${fmt((w * hh) / 1e6, 2)} MP)` },
        { label: 'Dot pitch', value: `${fmt(25.4 / ppi, 4)} mm` },
        { label: 'Physical size', value: `${fmt(widthIn, 2)}″ × ${fmt(heightIn, 2)}″`, hint: `${fmt(widthIn * 2.54, 1)} × ${fmt(heightIn * 2.54, 1)} cm` },
        { label: `Looks like at ${v.scale}%`, value: `${fmt(Math.round(w / s))} × ${fmt(Math.round(hh / s))}`, hint: `effective ${fmt(ppi / s, 0)} PPI` },
        { label: '"Retina" distance', value: `${fmt(retina, 1)}″ (${fmt(retina * 2.54, 0)} cm)`, hint: 'beyond this, pixels are not visible with 20/20 vision' },
      ],
      note: 'PPI = √(width² + height²) ÷ diagonal in inches. Retina distance uses 1 arc-minute of visual acuity: 3438 ÷ PPI.',
    };
  },
});

export default {
  'fuel-cost-calculator': fuel,
  'electricity-cost-calculator': electricity,
  'resolution-calculator': resolution,
};
