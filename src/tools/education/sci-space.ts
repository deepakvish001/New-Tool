/** Space tools and the constants table. */
import type { ToolMount } from '../types';
import { calcTool } from '../../lib/factories';
import { h, stack, panel, input, segmented, copyText, toast, downloadButton, fmt, setChildren, button } from '../../lib/ui';
import { need, sig, sup, G0 } from './_sci-core';
import { CONSTANTS, type Constant } from './_sci-constants';

// name, surface gravity m/s2 (gas giants: 1 bar level, equatorial, without the effect of rotation, JPL and NASA figures), colour, note
const BODIES: [string, number, string][] = [
  ['Sun', 274, '#f6b21b'], ['Mercury', 3.7, '#9a8f86'], ['Venus', 8.87, '#d9a45b'], ['Earth', G0, '#3f8edb'], ['Moon', 1.62, '#b8bac0'], ['Mars', 3.71, '#cf5b36'],
  ['Jupiter', 24.79, '#c99a6b'], ['Saturn', 10.44, '#dcc287'], ['Uranus', 8.87, '#7fcbd3'], ['Neptune', 11.15, '#4c6fe0'], ['Pluto', 0.62, '#c9b7a3'], ['Ceres', 0.28, '#8c8781'], ['Titan', 1.35, '#dba03c'], ['Europa', 1.31, '#cdbf9f'],
];
const planetWeight = calcTool({
  fields: [
    { key: 'w', label: 'Your weight on Earth', type: 'number', default: 70, min: 0 },
    { key: 'u', label: 'Unit', type: 'segmented', options: [{ value: 'kg', label: 'kg' }, { value: 'lb', label: 'lb' }, { value: 'N', label: 'N' }], default: 'kg' },
    { key: 'j', label: 'Jump height on Earth (cm)', type: 'number', default: 40, min: 0, hint: 'Shows how high the same jump would take you elsewhere.' },
  ],
  compute: (v) => {
    const w = need(v, 'w', 'your weight');
    const max = 24.79 / G0;
    const jump = Number.isFinite(v.j) && v.j > 0 ? v.j : NaN;
    const f = (g: number) => `${fmt((w * g) / G0, (w * g) / G0 < 10 ? 2 : 1)} ${v.u}`;
    const massKg = v.u === 'kg' ? w : v.u === 'lb' ? w * 0.45359237 : w / G0;
    return {
      results: [
        { label: 'On the Moon', value: f(1.62), big: true },
        { label: 'On Mars', value: f(3.71) }, { label: 'On Jupiter', value: f(24.79) },
        { label: 'Your mass everywhere', value: `${fmt(massKg, 2)} kg`, hint: 'Mass does not change, only weight' },
      ],
      element: h('div', { style: 'display:flex;flex-direction:column;gap:9px' }, BODIES.map(([n, g, c]) =>
        h('div', { style: 'display:grid;grid-template-columns:84px minmax(0,1fr) 104px;gap:10px;align-items:center;font-size:.86rem' },
          h('span', { style: 'display:inline-flex;align-items:center;gap:7px;font-weight:600' }, h('span', { style: `width:11px;height:11px;border-radius:50%;background:${c}` }), n),
          h('div', { style: 'height:12px;border-radius:6px;background:var(--surface-3);overflow:hidden' }, h('div', { style: `height:100%;width:${Math.min(100, (100 * g) / G0 / max)}%;background:${c};border-radius:6px` })),
          h('span', { style: 'text-align:right;font-variant-numeric:tabular-nums' }, f(g)),
        ))),
      table: { title: 'All worlds', csvName: 'weight-on-planets.csv', headers: ['World', 'Gravity (m/s²)', 'Compared to Earth', 'Your weight', 'Jump height'], rows: BODIES.map(([n, g]) => [n, fmt(g, 2), `${fmt((100 * g) / G0, 1)}%`, f(g), Number.isFinite(jump) ? (jump * G0 / g >= 1000 ? `${fmt((jump * G0) / g / 100, 1)} m` : `${fmt((jump * G0) / g, 0)} cm`) : '—']) },
      note: 'Weight = weight on Earth × local gravity ÷ 9.80665. The Sun and the giant planets have no solid surface, so gravity is taken at the visible surface of the Sun and at the 1 bar level of the planets, at the equator and without the effect of rotation. The Sun bar is cut off at the scale of Jupiter.',
    };
  },
});

const LY = 9460730472580800;
const AU = 149597870700;
const PC = (648000 / Math.PI) * AU;
const C = 299792458;
const DIST: [string, string, number][] = [
  ['ly', 'Light-years', LY], ['km', 'Kilometres', 1000], ['mi', 'Miles', 1609.344], ['au', 'Astronomical units (AU)', AU], ['pc', 'Parsecs', PC], ['kpc', 'Kiloparsecs', PC * 1e3], ['Mpc', 'Megaparsecs', PC * 1e6],
  ['ls', 'Light-seconds', C], ['lm', 'Light-minutes', C * 60], ['lh', 'Light-hours', C * 3600], ['ld', 'Light-days', C * 86400], ['m', 'Metres', 1],
];
const PLACES: [string, number, string][] = [['x', NaN, 'Type your own'], ['moon', 384400e3, 'Earth to the Moon'], ['sun', AU, 'Earth to the Sun'], ['nep', 30.07 * AU, 'Sun to Neptune'], ['prox', 4.2465 * LY, 'Proxima Centauri'], ['sir', 8.6 * LY, 'Sirius'], ['beta', 548 * LY, 'Betelgeuse (about 548 ly)'], ['gc', 26670 * LY, 'Centre of the Milky Way'], ['and', 2.5e6 * LY, 'Andromeda Galaxy (about 2.5 million ly)']];
function duration(s: number): string {
  return span(s).replace(/^1 (\w+)s$/, '1 $1');
}
function span(s: number): string {
  const Y = 31557600;
  if (s >= Y * 1e9) return `${sig(s / Y / 1e9, 4)} billion years`;
  if (s >= Y * 1e6) return `${sig(s / Y / 1e6, 4)} million years`;
  if (s >= Y) return `${sig(s / Y, 5)} years`;
  if (s >= 86400) return `${sig(s / 86400, 4)} days`;
  if (s >= 3600) return `${sig(s / 3600, 4)} hours`;
  if (s >= 60) return `${sig(s / 60, 4)} minutes`;
  return `${sig(s, 4)} seconds`;
}
const name = (s: string) => s.replace(/ \(.*/, '').toLowerCase();
const one = (s: string) => name(s).replace(/s$/, '');
const lightYear = calcTool({
  fields: [
    { key: 'pl', label: 'Distance', type: 'select', default: 'x', options: PLACES.map(([value, , label]) => ({ value, label })) },
    { key: 'x', label: 'Value', type: 'number', default: 1, min: 0, showIf: (v) => v.pl === 'x' },
    { key: 'from', label: 'From', type: 'select', default: 'ly', options: DIST.map(([value, label]) => ({ value, label: `${label.replace(/ \(.*/, '')} (${value === 'au' ? 'AU' : value === 'lm' ? 'light-min' : value === 'ls' ? 'light-s' : value === 'lh' ? 'light-h' : value === 'ld' ? 'light-d' : value})` })), showIf: (v) => v.pl === 'x' },
    { key: 'to', label: 'To', type: 'select', default: 'km', options: DIST.map(([value, label]) => ({ value, label })) },
  ],
  compute: (v) => {
    const place = PLACES.find((p) => p[0] === v.pl)!;
    const x = v.pl === 'x' ? need(v, 'x', 'distance', 'nonneg') : NaN;
    const from = DIST.find((d) => d[0] === v.from)!;
    const to = DIST.find((d) => d[0] === v.to)!;
    const m = v.pl === 'x' ? x * from[2] : place[1];
    if (!Number.isFinite(m)) throw new Error('That distance is too large.');
    return {
      results: [
        { label: v.pl === 'x' ? `${sig(x)} ${x === 1 ? one(from[1]) : name(from[1])} equals` : place[2], value: `${sig(m / to[2], 9)} ${name(to[1])}`, big: true },
        { label: 'Light takes', value: duration(m / C) },
        { label: 'Voyager 1 (17 km/s)', value: duration(m / 17000) },
        { label: 'Airliner (900 km/h)', value: duration(m / 250) },
      ],
      table: { title: 'In every unit', csvName: 'light-year-conversion.csv', headers: ['Unit', 'Value'], rows: DIST.map((d) => [d[1], sig(m / d[2], 9)]) },
      note: '1 light-year = 9,460,730,472,580.8 km: the distance light travels in a Julian year of 365.25 days. 1 parsec = 3.26156 light-years.',
    };
  },
});

// ---------------------------------------------------------------------------
const unitText = (s: string) => s.replace(/\^(-?\d+)/g, (_, e) => sup(e)).replace(/ohm/g, 'Ω').replace(/ /g, ' ');
const group3 = (s: string) => {
  const [i, f] = s.split('.');
  const neg = i.startsWith('-') ? '−' : '';
  const int = i.replace('-', '');
  return neg + (int.length > 4 ? int.replace(/\B(?=(\d{3})+$)/g, ' ') : int) + (f ? '.' + f.replace(/(\d{3})(?=\d)/g, '$1 ') : '');
};
const pow = (e: number) => (e ? ` × 10${sup(e)}` : '');
const plain = (c: Constant) => c.digits + (c.exp ? `e${c.exp}` : '');
const constants: ToolMount = (root) => {
  let q = '';
  let g = 'All';
  const list = h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:10px' });
  const count = h('span', { class: 'tk-hint' });
  const groups = ['All', ...new Set(CONSTANTS.map((c) => c.group))];
  const visible = () => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return CONSTANTS.filter((c) => {
      if (g !== 'All' && c.group !== g) return false;
      const hay = `${c.name} ${c.group} ${c.unit} ${plain(c)} ${c.symbol}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    }).sort((a, b) => Number(b.symbol === q) - Number(a.symbol === q));
  };
  function render() {
    const l = visible();
    count.textContent = `${l.length} constant${l.length === 1 ? '' : 's'}`;
    setChildren(
      list,
      l.length
        ? l.map((c) =>
            h(
              'div',
              { style: 'border:1px solid var(--border);border-radius:var(--radius);padding:13px 14px;background:var(--surface);display:flex;flex-direction:column;gap:6px;min-width:0' },
              h('div', { style: 'display:flex;gap:10px;align-items:flex-start;justify-content:space-between' }, h('span', { style: 'font-weight:650;font-size:.9rem' }, c.name), h('span', { style: 'color:var(--accent);font-weight:700;font-style:italic;white-space:nowrap' }, c.symbol.split(/_(Cs|cd|.)/).map((t, i) => (i % 2 ? h('sub', null, t) : t)))),
              h('div', { style: 'font-size:1.02rem;font-variant-numeric:tabular-nums;overflow-wrap:anywhere' }, `${group3(c.digits)}${c.truncated ? '…' : ''}${pow(c.exp)} `, h('span', { style: 'color:var(--text-2)' }, unitText(c.unit))),
              h('div', { style: 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:auto' }, h('span', { class: 'tk-hint' }, c.unc ? `± ${group3(c.unc)}${pow(c.exp)}` : 'Exact value'), button('Copy', { size: 'sm', variant: 'ghost', icon: 'copy', title: `Copy ${plain(c)}`, onClick: async () => { await copyText(plain(c)); toast(`Copied ${plain(c)}`); } })),
            ),
          )
        : h('p', { class: 'tk-hint' }, 'Nothing matches. Try a shorter word such as "mass" or "Planck".'),
    );
  }
  const csv = () => ['Name,Symbol,Value,Uncertainty,Unit', ...visible().map((c) => [c.name, c.symbol, plain(c), c.unc ? c.unc + (c.exp ? `e${c.exp}` : '') : 'exact', c.unit].map((x) => `"${x}"`).join(','))].join('\n');
  root.append(
    stack(
      panel(
        { title: 'Find a constant', actions: [count, downloadButton('CSV', csv, 'physical-constants.csv', 'text/csv')] },
        h('div', { class: 'tk-col' }, input({ type: 'search', placeholder: 'Search by name, symbol, unit or value', attrs: { 'aria-label': 'Search constants' }, onInput: (v) => { q = v.trim(); render(); } }), h('div', { style: 'overflow-x:auto' }, segmented(groups, { value: 'All', onChange: (v) => { g = v; render(); } }))),
      ),
      list,
      h('p', { class: 'tk-hint' }, 'Source: 2022 CODATA recommended values, NIST. "Exact" constants are fixed by the definition of the SI units. An ellipsis marks exact values whose decimals continue. Copy gives a plain number such as 6.62607015e-34.'),
    ),
  );
  render();
};

export default { 'planet-weight': planetWeight, 'light-year-converter': lightYear, 'scientific-constants': constants } satisfies Record<string, ToolMount>;
