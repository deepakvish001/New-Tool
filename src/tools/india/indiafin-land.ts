/** Indian land measurement converters with state-specific bigha, katha and biswa. */
import type { ToolMount } from '../types';
import { calcTool, tools } from '../../lib/factories';
import { stack, panel, h, numberInput, select, setSelectOptions, setChildren, button, table, notice, fmt, downloadButton } from '../../lib/ui';
import { inr } from './_fin';
import { num } from './_indiafin-ui';
import { presets } from '../../lib/preset';

const ACRE = 43560;
const SQM = 10.763910416709722; // sq ft in one sq m

interface Unit {
  id: string;
  label: string;
  /** Size in square feet. */
  f: number;
}
const COMMON: Unit[] = [
  { id: 'sqft', label: 'Square feet', f: 1 },
  { id: 'sqyd', label: 'Square yards (gaj)', f: 9 },
  { id: 'sqm', label: 'Square metres', f: SQM },
  { id: 'acre', label: 'Acre', f: ACRE },
  { id: 'ha', label: 'Hectare', f: SQM * 10000 },
  { id: 'are', label: 'Are (100 sq m)', f: SQM * 100 },
  { id: 'gunta', label: 'Gunta or guntha', f: 1089 },
  { id: 'cent', label: 'Cent or decimal', f: 435.6 },
  { id: 'ground', label: 'Ground (2,400 sq ft)', f: 2400 },
  { id: 'kanal', label: 'Kanal', f: 5445 },
  { id: 'marla', label: 'Marla (272.25 sq ft)', f: 272.25 },
];

interface State {
  id: string;
  label: string;
  bigha: number;
  /** Local parts of a bigha. */
  sub: Unit[];
}
const kd = (bigha: number): Unit[] => [
  { id: 'katha', label: 'Katha (1/20 bigha)', f: bigha / 20 },
  { id: 'dhur', label: 'Dhur (1/20 katha)', f: bigha / 400 },
];
const bb = (bigha: number): Unit[] => [
  { id: 'biswa', label: 'Biswa (1/20 bigha)', f: bigha / 20 },
  { id: 'biswansi', label: 'Biswansi (1/20 biswa)', f: bigha / 400 },
];
const STATES: State[] = [
  { id: 'up', label: 'Uttar Pradesh (pucca)', bigha: 27225, sub: bb(27225) },
  { id: 'bihar', label: 'Bihar (Patna measure)', bigha: 27225, sub: kd(27225) },
  { id: 'jh', label: 'Jharkhand', bigha: 27225, sub: kd(27225) },
  {
    id: 'wb', label: 'West Bengal', bigha: 14400,
    sub: [{ id: 'katha', label: 'Katha (720 sq ft)', f: 720 }, { id: 'chhatak', label: 'Chhatak (45 sq ft)', f: 45 }],
  },
  {
    id: 'as', label: 'Assam', bigha: 14400,
    sub: [{ id: 'katha', label: 'Katha (2,880 sq ft)', f: 2880 }, { id: 'lecha', label: 'Lecha (144 sq ft)', f: 144 }],
  },
  { id: 'rjp', label: 'Rajasthan (pucca)', bigha: 27225, sub: bb(27225) },
  { id: 'rjk', label: 'Rajasthan (kachcha)', bigha: 17424, sub: bb(17424) },
  { id: 'gj', label: 'Gujarat', bigha: 17424, sub: [{ id: 'vasa', label: 'Vasa (1/20 vigha)', f: 17424 / 20 }] },
  { id: 'mp', label: 'Madhya Pradesh', bigha: 12000, sub: bb(12000) },
  { id: 'pb', label: 'Punjab and Haryana', bigha: 9072, sub: bb(9072) },
  { id: 'hp', label: 'Himachal Pradesh', bigha: 8712, sub: bb(8712) },
  { id: 'uk', label: 'Uttarakhand', bigha: 6804, sub: bb(6804) },
];
const STATE_OPTS = STATES.map((s) => ({ value: s.id, label: s.label }));
const VARY = 'Bigha, katha and biswa differ between states and even between districts. These are commonly used sizes. For a sale, registry or court matter, use the figure in your land record or ask the local revenue office.';

const show = (n: number) => (!Number.isFinite(n) ? '—' : n !== 0 && Math.abs(n) < 0.0001 ? n.toExponential(3) : fmt(n, Math.abs(n) < 1 ? 6 : 4, 'en-IN'));

const land: ToolMount = (root) => {
  const unitsFor = (id: string): Unit[] => {
    const s = STATES.find((x) => x.id === id)!;
    return [{ id: 'bigha', label: `Bigha (${fmt(s.bigha, 0, 'en-IN')} sq ft)`, f: s.bigha }, ...s.sub, ...COMMON];
  };
  const opts = (u: Unit[]) => u.map((x) => ({ value: x.id, label: x.label }));
  // ?set=state:bihar,v:2,from:katha,to:acre fills the form from a "do it" search result.
  const given = presets();
  const local = (id?: string) => STATES.find((s) => s.sub.some((u) => u.id === id))?.id;
  const st0 = STATES.some((s) => s.id === given.state) ? given.state : (local(given.from) ?? local(given.to) ?? 'up');
  const unit0 = (id: string | undefined, fallback: string) => (id && unitsFor(st0).some((u) => u.id === id) ? id : fallback);
  const val = numberInput({ value: given.v && Number(given.v) >= 0 ? Number(given.v) : 1, min: 0, onInput: () => update() });
  const state = select(STATE_OPTS, {
    value: st0,
    onChange: () => {
      const u = unitsFor(state.value);
      for (const el of [from, to]) {
        const prev = el.value;
        setSelectOptions(el, opts(u));
        el.value = u.some((x) => x.id === prev) ? prev : 'bigha';
      }
      update();
    },
  });
  const from = select(opts(unitsFor(st0)), { value: unit0(given.from, 'bigha'), onChange: () => update() });
  const to = select(opts(unitsFor(st0)), { value: unit0(given.to, 'acre'), onChange: () => update() });
  const swap = button('', {
    icon: 'arrow-left-right',
    title: 'Swap units',
    onClick: () => {
      [from.value, to.value] = [to.value, from.value];
      update();
    },
  });
  const big = h('div', { class: 'tk-big-result' });
  const sub = h('div', { class: 'tk-hint' });
  const list = h('div');
  const states = h('div');
  let csvRows: string[][] = [];
  function update() {
    const u = unitsFor(state.value);
    const v = Number(val.value);
    if (val.value === '' || !Number.isFinite(v) || v < 0) {
      big.textContent = '—';
      sub.textContent = 'Enter an area of zero or more.';
      csvRows = [];
      setChildren(list);
      setChildren(states);
      return;
    }
    const a = u.find((x) => x.id === from.value)!;
    const b = u.find((x) => x.id === to.value)!;
    const sq = v * a.f;
    const name = (x: Unit) => x.label.replace(/\s*\(.*\)$/, '');
    big.textContent = `${show(sq / b.f)} ${name(b)}`;
    sub.textContent = `${show(v)} ${name(a)} = ${show(sq)} sq ft`;
    csvRows = u.map((x) => [x.label, show(sq / x.f)]);
    setChildren(list, table(['Unit', 'Area'], csvRows));
    setChildren(states, table(['State', 'Same area in bigha', '1 bigha in sq ft', '1 bigha in acres'], STATES.map((s) => [s.label, show(sq / s.bigha), fmt(s.bigha, 0, 'en-IN'), show(s.bigha / ACRE)])));
  }
  const f = (label: string, el: HTMLElement) => h('div', { class: 'tk-field' }, h('label', { class: 'tk-label' }, h('span', null, label)), el);
  root.append(
    stack(
      panel(
        null,
        h('div', { class: 'tk-options' }, f('State for local units', state), f('Area', val), f('From', from), h('div', { class: 'tk-field', style: 'flex:0 0 auto' }, swap), f('To', to)),
        h('div', { style: 'margin-top:16px' }, big, sub),
      ),
      panel(
        {
          title: 'All units',
          actions: [downloadButton('CSV', () => [['Unit', 'Area'], ...csvRows].map((r) => r.map((c) => `"${c}"`).join(',')).join('\n'), 'land-area.csv', 'text/csv')],
        },
        list,
      ),
      panel('Compare bigha across states', states),
      notice(VARY, 'warn'),
    ),
  );
  update();
};

/** Two-way converter with an optional price and a reference table. */
function pair(o: { a: string; aPlural: string; b: string; bPlural: string; f?: number; def: number; table: number[]; note: string; alt?: { label: string; value: string }[]; altLabel?: string }) {
  const bSq = o.bPlural === 'acres' ? ACRE : 1;
  return calcTool({
    fields: [
      ...(o.f === undefined ? [{ key: 'size', label: 'State', type: 'select' as const, options: STATE_OPTS, default: 'up' }] : []),
      ...(o.alt ? [{ key: 'size', label: o.altLabel ?? 'Size', type: 'select' as const, options: o.alt, default: o.alt[0].value }] : []),
      { key: 'dir', label: 'Convert', type: 'segmented', options: [{ value: 'ab', label: `${o.a} to ${o.b}` }, { value: 'ba', label: `${o.b} to ${o.a}` }], default: 'ab' },
      { key: 'v', label: 'Area', type: 'number', default: o.def, min: 0 },
      { key: 'price', label: 'Total price (₹, optional)', type: 'number', min: 0, hint: 'Shows the price per unit.' },
    ],
    compute: (v) => {
      const st = STATES.find((s) => s.id === v.size);
      const aSq = o.f === undefined ? st!.bigha : o.alt ? Number(v.size) : o.f;
      const x = num(v.v, 'the area');
      const ab = v.dir === 'ab';
      const sq = x * (ab ? aSq : bSq);
      const A = sq / aSq;
      const B = sq / bSq;
      const named = (n: number, one: string, many: string) => `${show(n)} ${n === 1 && many.endsWith('s') ? one.toLowerCase() : many}`;
      const textA = named(A, o.a, o.aPlural);
      const textB = named(B, o.b, o.bPlural);
      const main = ab ? textB : textA;
      const priced = Number.isFinite(v.price) && v.price > 0 && sq > 0;
      return {
        results: [
          { label: ab ? textA : textB, value: main, big: true },
          ...(bSq === 1 ? [{ label: 'Acres', value: show(sq / ACRE) }] : [{ label: 'Square feet', value: show(sq) }]),
          { label: 'Square metres', value: show(sq / SQM) },
          { label: 'Square yards', value: show(sq / 9) },
          { label: 'Hectares', value: show(sq / SQM / 10000) },
          ...(priced
            ? [
                { label: `Price per ${o.a.toLowerCase()}`, value: inr(v.price / A) },
                { label: 'Price per sq ft', value: inr(v.price / sq, 2) },
                ...(bSq === ACRE ? [{ label: 'Price per acre', value: inr(v.price / B) }] : []),
              ]
            : []),
        ],
        note: `1 ${o.a.toLowerCase()} = ${show(aSq)} sq ft = ${show(aSq / ACRE)} acre. ${o.note}`,
        table: {
          headers: ab ? [o.a, o.b] : [o.b, o.a],
          rows: o.table.map((n) => [n, show(ab ? (n * aSq) / bSq : (n * bSq) / aSq)]),
          title: 'Quick reference',
          csvName: `${o.a}-${o.b}.csv`.toLowerCase().replace(/\s+/g, '-'),
        },
      };
    },
  });
}

const TABLE = [1, 2, 3, 4, 5, 10, 15, 20, 25, 50, 100];

export default tools({
  'land-area-converter-india': land,
  'bigha-to-acre': pair({ a: 'Bigha', aPlural: 'bigha', b: 'Acre', bPlural: 'acres', def: 1, table: TABLE, note: VARY }),
  'gunta-to-acre': pair({ a: 'Gunta', aPlural: 'gunta', b: 'Acre', bPlural: 'acres', f: 1089, def: 20, table: [1, 2, 5, 10, 15, 20, 25, 30, 40, 80, 100], note: '40 gunta make 1 acre. Records often write 2 acres 15 gunta as 2-15.' }),
  'cent-to-square-feet': pair({ a: 'Cent', aPlural: 'cents', b: 'Square feet', bPlural: 'sq ft', f: 435.6, def: 5, table: TABLE, note: '100 cents make 1 acre. In eastern India the same unit is called a decimal or dismil.' }),
  'marla-to-square-feet': pair({
    a: 'Marla', aPlural: 'marla', b: 'Square feet', bPlural: 'sq ft', f: 272.25, def: 5, table: [1, 2, 3, 5, 7, 8, 10, 12, 15, 20, 40],
    note: '20 marla make 1 kanal. Some housing societies sell a rounded marla, so check the plot plan.',
    altLabel: 'Marla size',
    alt: [{ value: '272.25', label: 'Standard (272.25 sq ft)' }, { value: '225', label: 'Rounded (225 sq ft)' }, { value: '250', label: 'Rounded (250 sq ft)' }],
  }),
});
