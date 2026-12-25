/** Gold and silver bill calculators, and tola converter. */
import { calcTool, tools, unitTool, type OptionSpec } from '../../lib/factories';
import { h, notice, pct, fmt } from '../../lib/ui';
import { inr, donut, need, COLORS } from './_fin';
import { num, positive } from './_indiafin-ui';

const TOLA = 11.6638038;

function billFields(making: number, making2: string, hallmark: number): OptionSpec[] {
  return [
    {
      key: 'mType',
      label: 'Making charge type',
      type: 'select',
      options: [
        { value: 'pct', label: '% of metal value' },
        { value: 'gram', label: '₹ per gram' },
        { value: 'flat', label: 'Fixed amount' },
      ],
      default: 'pct',
    },
    { key: 'making', label: 'Making charge', type: 'number', default: making, min: 0, step: 0.5, hint: making2 },
    { key: 'waste', label: 'Wastage (%)', type: 'number', default: 0, min: 0, step: 0.5 },
    { key: 'stone', label: 'Stones and other parts (₹)', type: 'number', default: 0, min: 0 },
    { key: 'disc', label: 'Discount on making (%)', type: 'number', default: 0, min: 0, max: 100 },
    { key: 'gst', label: 'GST (%)', type: 'number', default: 3, min: 0, step: 0.5, hint: '3% on the full jewellery bill.' },
    { key: 'hall', label: 'Hallmarking charge with GST (₹)', type: 'number', default: hallmark, min: 0 },
    { key: 'old', label: 'Old metal exchange value (₹)', type: 'number', default: 0, min: 0 },
  ];
}

function bill(v: any, weight: number, perGram: number) {
  const metal = weight * perGram;
  const waste = (metal * num(v.waste, 'the wastage', 0, 100)) / 100;
  const m = num(v.making, 'the making charge');
  const making = v.mType === 'pct' ? (metal * m) / 100 : v.mType === 'gram' ? weight * m : m;
  const disc = (making * num(v.disc, 'the discount', 0, 100)) / 100;
  const stone = num(v.stone, 'the stone value');
  const taxable = metal + waste + making - disc + stone;
  const gstRate = num(v.gst, 'the GST rate', 0, 100);
  const gst = (taxable * gstRate) / 100;
  const hall = num(v.hall, 'the hallmarking charge');
  const old = num(v.old, 'the exchange value');
  const total = taxable + gst + hall;
  const rows: (string | number)[][] = [
    [`Metal value (${fmt(weight, 3)} g at ${inr(perGram, 2)})`, inr(metal, 2)],
    ...(waste ? [['Wastage', inr(waste, 2)]] : []),
    ['Making charge', inr(making, 2)],
    ...(disc ? [['Discount on making', inr(-disc, 2)]] : []),
    ...(stone ? [['Stones and other parts', inr(stone, 2)]] : []),
    ['Subtotal before GST', inr(taxable, 2)],
    [`GST at ${pct(gstRate)}`, inr(gst, 2)],
    ...(hall ? [['Hallmarking charge', inr(hall, 2)]] : []),
    ['Bill total', inr(total, 2)],
    ...(old ? [['Old metal exchange', inr(-old, 2)]] : []),
    ...(old ? [[total >= old ? 'You pay' : 'You receive', inr(Math.abs(total - old), 2)]] : []),
  ];
  const nonMetal = waste + making - disc + stone;
  return { metal, nonMetal, making: making - disc, gst: gst + hall, total, due: total - old, rows };
}

function output(b: ReturnType<typeof bill>, weight: number, perGram: number, label: string, csv: string) {
  return {
    results: [
      { label: b.due >= 0 ? 'Amount to pay' : 'Amount you receive', value: inr(Math.abs(b.due)), big: true },
      { label: `${label} value`, value: inr(b.metal) },
      { label: 'Making charge', value: inr(b.making) },
      { label: 'GST and hallmarking', value: inr(b.gst) },
      { label: 'Rate for this purity', value: `${inr(perGram, 2)} per g` },
      { label: 'Final cost per gram', value: inr(b.total / weight, 2), hint: `${pct((b.total / b.metal - 1) * 100, 1)} above metal value` },
    ],
    element: h(
      'div',
      { class: 'tk-col' },
      donut([
        { label: label, value: b.metal, color: COLORS.invested },
        { label: 'Making, wastage and stones', value: b.nonMetal, color: COLORS.returns },
        { label: 'GST and hallmarking', value: b.gst, color: COLORS.third },
      ]),
      notice('The starting rate is only an example. Enter today’s rate from your jeweller. Shops may round the purity or the rate, so small differences are normal.', 'info'),
    ),
    table: { headers: ['Item', 'Amount'], rows: b.rows, title: 'Bill breakdown', csvName: csv },
  };
}

const gold = calcTool({
  fields: [
    { key: 'rate', label: 'Gold rate (₹)', type: 'number', default: 130000, min: 0 },
    { key: 'per', label: 'Rate is per', type: 'select', options: [{ value: '10', label: '10 grams' }, { value: '1', label: '1 gram' }, { value: '8', label: '8 grams (sovereign)' }, { value: String(TOLA), label: '1 tola (11.66 g)' }], default: '10' },
    { key: 'base', label: 'Rate is for', type: 'select', options: [{ value: '24', label: '24 karat' }, { value: '22', label: '22 karat' }, { value: '18', label: '18 karat' }], default: '24' },
    { key: 'karat', label: 'Jewellery purity', type: 'select', options: [
      { value: '24', label: '24K (999)' }, { value: '23', label: '23K (958)' }, { value: '22', label: '22K (916)' }, { value: '20', label: '20K (833)' },
      { value: '18', label: '18K (750)' }, { value: '14', label: '14K (585)' }, { value: '9', label: '9K (375)' },
    ], default: '22' },
    { key: 'weight', label: 'Net gold weight (g)', type: 'number', default: 10, min: 0, step: 0.001 },
    ...billFields(10, 'Commonly 5–25% for jewellery, lower for coins.', 53),
  ],
  compute: (v) => {
    const w = positive(v.weight, 'the gold weight');
    const g = (positive(v.rate, 'the gold rate') / Number(v.per)) * (Number(v.karat) / Number(v.base));
    return output(bill(v, w, g), w, g, 'Gold', 'gold-bill.csv');
  },
});

const silver = calcTool({
  fields: [
    { key: 'rate', label: 'Silver rate (₹)', type: 'number', default: 150000, min: 0 },
    { key: 'per', label: 'Rate is per', type: 'select', options: [{ value: '1000', label: '1 kilogram' }, { value: '100', label: '100 grams' }, { value: '10', label: '10 grams' }, { value: '1', label: '1 gram' }], default: '1000' },
    { key: 'purity', label: 'Purity', type: 'select', options: [
      { value: '999', label: '999 (fine silver)' }, { value: '970', label: '970' }, { value: '925', label: '925 (sterling)' }, { value: '900', label: '900' }, { value: '835', label: '835' }, { value: '800', label: '800' },
    ], default: '925' },
    { key: 'weight', label: 'Weight', type: 'number', default: 100, min: 0, step: 0.01 },
    { key: 'unit', label: 'Weight unit', type: 'segmented', options: [{ value: '1', label: 'Grams' }, { value: '1000', label: 'Kg' }, { value: String(TOLA), label: 'Tola' }], default: '1' },
    ...billFields(12, 'Per-gram pricing is also common for silver.', 0),
  ],
  compute: (v) => {
    const w = positive(v.weight, 'the silver weight') * Number(v.unit);
    const g = (positive(v.rate, 'the silver rate') / Number(v.per)) * (Number(v.purity) / 999);
    need(Number.isFinite(g), 'Enter a valid silver rate.');
    return output(bill(v, w, g), w, g, 'Silver', 'silver-bill.csv');
  },
});

const tola = unitTool({
  units: [
    { id: 'tola', label: 'Tola (11.6638 g)', factor: TOLA },
    { id: 'g', label: 'Grams (g)', factor: 1 },
    { id: 'tola10', label: 'Rounded tola (10 g, informal)', factor: 10 },
    { id: 'masha', label: 'Masha (1/12 tola)', factor: TOLA / 12 },
    { id: 'ratti', label: 'Ratti (1/96 tola)', factor: TOLA / 96 },
    { id: 'mg', label: 'Milligrams (mg)', factor: 0.001 },
    { id: 'kg', label: 'Kilograms (kg)', factor: 1000 },
    { id: 'sov', label: 'Sovereign or pavan (8 g)', factor: 8 },
    { id: 'seer', label: 'Seer (80 tola)', factor: TOLA * 80 },
    { id: 'ozt', label: 'Troy ounces (oz t)', factor: 31.1034768 },
    { id: 'oz', label: 'Ounces (oz)', factor: 28.349523125 },
    { id: 'ct', label: 'Carats, gemstone (ct)', factor: 0.2 },
  ],
  from: 'tola',
  to: 'g',
  precision: 5,
});

export default tools({
  'gold-price-calculator': gold,
  'silver-price-calculator': silver,
  'tola-gram-converter': tola,
});
