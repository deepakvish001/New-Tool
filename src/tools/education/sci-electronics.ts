/** Electronics tools: Ohm's law, resistor codes, networks, capacitors, LEDs, dividers. */
import type { ToolMount } from '../types';
import { calcTool } from '../../lib/factories';
import { h, panel, field, select, segmented, input, notice, statGrid, setChildren, copyButton, fmt, type Child } from '../../lib/ui';
import { solverTool, sig, svg, need, VOLT, AMP, OHM, POWER, FARAD, CHARGE, ENERGY, TIME, FREQ, LEN, AREA, ONE, type Mode } from './_sci-core';

const EPS0 = 8.8541878188e-12;
const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];
const E24 = [10, 11, 12, 13, 15, 16, 18, 20, 22, 24, 27, 30, 33, 36, 39, 43, 47, 51, 56, 62, 68, 75, 82, 91];
const E96 = Array.from({ length: 96 }, (_, i) => Math.round(100 * 10 ** (i / 96)));

/** 4700 -> "4.7 kΩ" */
export function eng(v: number, unit: string, digits = 4): string {
  if (!Number.isFinite(v)) return '—';
  if (v === 0) return `0 ${unit}`;
  const P: [number, string][] = [[1e12, 'T'], [1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];
  const a = Number(Math.abs(v).toPrecision(digits));
  const [f, p] = P.find(([x]) => a >= x * 0.9999999) ?? P[P.length - 1];
  return `${v < 0 ? '−' : ''}${Number((a / f).toPrecision(digits))} ${p}${unit}`;
}
function nearest(v: number, series: number[]): { below: number; above: number; best: number } {
  const base = series[0] === 100 ? 100 : 10;
  const dec = Math.floor(Math.log10(v));
  const all: number[] = [];
  for (let d = dec - 1; d <= dec + 1; d++) for (const s of series) all.push(Number(((s / base) * 10 ** d).toPrecision(4)));
  const below = Math.max(...all.filter((x) => x <= v * (1 + 1e-9)));
  const above = Math.min(...all.filter((x) => x >= v * (1 - 1e-9)));
  return { below, above, best: v - below <= above - v ? below : above };
}
/** "4k7", "220R", "1.5M", "100n" -> number */
function parseEng(raw: string): number {
  const s = raw.replace(/\s|ohms?|Ω|Ω|F$/gi, '').replace(/μ/g, 'µ');
  const mult: Record<string, number> = { R: 1, r: 1, k: 1e3, K: 1e3, M: 1e6, G: 1e9, m: 1e-3, u: 1e-6, µ: 1e-6, n: 1e-9, p: 1e-12 };
  let m = s.match(/^(\d*)([RrkKMGmuµnp])(\d+)$/);
  if (m) return Number(`${m[1] || 0}.${m[3]}`) * mult[m[2]];
  m = s.match(/^(\d*\.?\d+(?:e[+-]?\d+)?)([RrkKMGmuµnp]?)$/);
  if (m) return Number(m[1]) * (mult[m[2]] ?? 1);
  return NaN;
}

// ---------------------------------------------------------------------------
const know = (id: string, a: string, b: string, f: string, calc: Mode['calc']): Mode => ({ id, label: `${NAMES[a]} and ${NAMES[b]}`, needs: [a, b], formula: f, calc });
const NAMES: Record<string, string> = { V: 'Voltage', I: 'Current', R: 'Resistance', P: 'Power' };
const ohm = solverTool({
  modeLabel: 'I know',
  q: {
    V: { label: 'Voltage', sym: 'V', units: VOLT, value: 12 },
    I: { label: 'Current', sym: 'I', units: AMP, value: 0.5 },
    R: { label: 'Resistance', sym: 'R', units: OHM, value: 24 },
    P: { label: 'Power', sym: 'P', units: POWER, value: 6 },
  },
  modes: [
    know('VR', 'V', 'R', 'I = V ÷ R,  P = V² ÷ R', (v) => ({ I: v.V / v.R, P: v.V ** 2 / v.R })),
    know('VI', 'V', 'I', 'R = V ÷ I,  P = V × I', (v) => ({ R: v.V / v.I, P: v.V * v.I })),
    know('IR', 'I', 'R', 'V = I × R,  P = I² × R', (v) => ({ V: v.I * v.R, P: v.I ** 2 * v.R })),
    know('VP', 'V', 'P', 'I = P ÷ V,  R = V² ÷ P', (v) => ({ I: v.P / v.V, R: v.V ** 2 / v.P })),
    know('IP', 'I', 'P', 'V = P ÷ I,  R = P ÷ I²', (v) => ({ V: v.P / v.I, R: v.P / v.I ** 2 })),
    know('RP', 'R', 'P', 'V = √(P × R),  I = √(P ÷ R)', (v) => ({ V: Math.sqrt(v.P * v.R), I: Math.sqrt(v.P / v.R) })),
  ],
  note: (v) => `Running for one hour uses ${sig(v.P / 1000, 4)} kWh. Pick a resistor rated for at least twice the power (${eng(v.P * 2, 'W')}) so it stays cool.`,
});

// ---------------------------------------------------------------------------
const COLORS = [
  ['Black', '#1b1b1b'], ['Brown', '#7b4a21'], ['Red', '#d12c2c'], ['Orange', '#ee7f1a'], ['Yellow', '#f4d321'], ['Green', '#2c9c46'],
  ['Blue', '#2a5fd0'], ['Violet', '#8a45c2'], ['Grey', '#8c8c8c'], ['White', '#f5f5f5'], ['Gold', '#c9a227'], ['Silver', '#bfc3c7'],
] as const;
const TOL: Record<number, number> = { 1: 1, 2: 2, 3: 0.05, 4: 0.02, 5: 0.5, 6: 0.25, 7: 0.1, 8: 0.01, 10: 5, 11: 10 };
const TCR: Record<number, number> = { 0: 250, 1: 100, 2: 50, 3: 15, 4: 25, 5: 20, 6: 10, 7: 5, 8: 1 };
const multOf = (c: number) => (c === 10 ? 0.1 : c === 11 ? 0.01 : 10 ** c);

function drawResistor(bands: number[]): SVGElement {
  const s = svg('svg', { viewBox: '0 0 520 150', role: 'img', 'aria-label': 'Resistor with bands ' + bands.map((b) => COLORS[b][0]).join(', '), style: 'width:100%;max-width:560px;height:auto;display:block;margin:auto' });
  s.append(
    svg('rect', { x: 0, y: 70, width: 520, height: 10, rx: 5, fill: '#a9adb3' }),
    svg('path', { d: 'M110 40 q0 -14 14 -14 h48 q12 0 20 8 h136 q8 -8 20 -8 h48 q14 0 14 14 v70 q0 14 -14 14 h-48 q-12 0 -20 -8 H192 q-8 8 -20 8 h-48 q-14 0 -14 -14z', fill: bands.length > 4 ? '#a8cfe4' : '#e6cfa3', stroke: 'rgba(0,0,0,.25)' }),
  );
  const n = bands.length;
  const xs = n === 4 ? [136, 206, 240, 364] : n === 5 ? [136, 204, 236, 268, 364] : [136, 200, 230, 260, 292, 364];
  bands.forEach((b, i) => {
    const wide = i === 0 || i === n - 1;
    s.append(svg('rect', { x: xs[i], y: wide ? 26 : 34, width: 18, height: wide ? 98 : 82, fill: COLORS[b][1], stroke: 'rgba(0,0,0,.25)', 'stroke-width': 0.6 }));
  });
  return s;
}
const resistorCode: ToolMount = (root) => {
  let count = 4;
  let mode = 'decode';
  let bands = [4, 7, 2, 10];
  const left = h('div', { class: 'tk-options stack' });
  const out = h('div', { class: 'tk-col' });
  const ohms = input({ value: '4.7k', mono: true, onInput: () => showEncode() });
  const tol = select(Object.entries(TOL).sort((a, b) => a[1] - b[1]).map(([c, t]) => ({ value: c, label: `±${t}% (${COLORS[Number(c)][0]})` })), { value: '10', onChange: () => showEncode() });
  const tcr = select(Object.entries(TCR).map(([c, t]) => ({ value: c, label: `${t} ppm/K (${COLORS[Number(c)][0]})` })), { value: '1', onChange: () => showEncode() });
  const tcrField = field('Temperature coefficient', tcr);

  const seg = segmented([{ value: '4', label: '4 bands' }, { value: '5', label: '5 bands' }, { value: '6', label: '6 bands' }], {
    value: '4',
    onChange: (v) => {
      const digits = (n: number) => (n === 4 ? 2 : 3);
      const old = bands;
      const dOld = digits(count);
      count = Number(v);
      const d = digits(count);
      const dig = old.slice(0, dOld);
      let mult = old[dOld];
      if (d > dOld) {
        dig.push(0);
        mult = mult === 0 ? 10 : mult === 10 || mult === 11 ? 11 : mult - 1;
      } else if (d < dOld) {
        dig.pop();
        mult = mult === 11 ? 10 : mult === 10 ? 0 : Math.min(9, mult + 1);
      }
      bands = [...dig, mult, old[dOld + 1], ...(count === 6 ? [old[dOld + 2] ?? 1] : [])];
      render();
    },
  });
  const modes = segmented([{ value: 'decode', label: 'Colours to value' }, { value: 'encode', label: 'Value to colours' }], { value: 'decode', onChange: (v) => { mode = v; render(); } });

  const showResult = (b: number[], extra: Child[] = []) => {
    const d = b.length === 4 ? 2 : 3;
    const value = Number(b.slice(0, d).join('')) * multOf(b[d]);
    const t = TOL[b[d + 1]];
    // Precision parts are sold in E96 values and very often in the older E24 values too.
    const e = (t <= 2 ? [E24, E96] : t <= 5 ? [E24] : [E12]).find((x) => value > 0 && Math.abs(nearest(value, x).best / value - 1) < 1e-3);
    setChildren(
      out,
      h('div', { style: 'background:var(--surface-2);border:1.5px solid transparent;border-radius:var(--radius);padding:18px' }, drawResistor(b)),
      statGrid([
        { label: 'Resistance', value: `${eng(value, 'Ω')} ±${t}%`, big: true },
        { label: 'Lowest value', value: eng(value * (1 - t / 100), 'Ω', 5) },
        { label: 'Highest value', value: eng(value * (1 + t / 100), 'Ω', 5) },
        ...(b.length === 6 ? [{ label: 'Temperature coefficient', value: `${TCR[b[5]]} ppm/K` }] : []),
      ]),
      h('div', { class: 'tk-row' }, copyButton(() => `${eng(value, 'Ω')} ±${t}% (${b.map((x) => COLORS[x][0]).join(', ')})`, 'Copy result')),
      extra,
      h('p', { class: 'tk-hint', style: 'margin:0' }, `Bands: ${b.map((x) => COLORS[x][0].toLowerCase()).join(', ')}. ${e ? `This is a standard ${e === E96 ? 'E96' : e === E24 ? 'E24' : 'E12'} value.` : value === 0 ? 'A value of zero is a wire link (jumper).' : 'This is not a standard value for that tolerance, so check that you are reading the bands from the correct end.'}`),
    );
  };
  function showEncode() {
    const v = parseEng(ohms.value);
    if (!(v > 0)) return setChildren(out, notice('Enter a resistance such as 220, 4.7k, 4k7 or 1M.', 'warn'));
    const d = count === 4 ? 2 : 3;
    let e = Math.floor(Math.log10(v) + 1e-12) - (d - 1);
    let digits = Math.round(v / 10 ** e);
    if (digits >= 10 ** d) {
      digits = Math.round(digits / 10);
      e++;
    }
    if (e < -2 || e > 9) return setChildren(out, notice(`${count}-band codes cover ${d === 2 ? '0.1 Ω to 99 GΩ' : '1 Ω to 999 GΩ'}.`, 'warn'));
    const mc = e === -1 ? 10 : e === -2 ? 11 : e;
    const b = [...String(digits).padStart(d, '0').split('').map(Number), mc, Number(tol.value), ...(count === 6 ? [Number(tcr.value)] : [])];
    const shown = digits * 10 ** e;
    const near = nearest(v, E24);
    showResult(b, [
      Math.abs(shown / v - 1) > 1e-9 ? notice(`${count} bands can only show ${d} digits, so ${eng(v, 'Ω', 6)} was rounded to ${eng(shown, 'Ω')}.`, 'warn') : null,
      Math.abs(near.best / v - 1) > 1e-3 ? h('p', { class: 'tk-hint', style: 'margin:0' }, `Nearest common (E24) values: ${eng(near.below, 'Ω')} and ${eng(near.above, 'Ω')}.`) : null,
    ]);
  }
  function render() {
    setChildren(left, field('Direction', modes), field('Number of bands', seg));
    if (mode === 'encode') {
      left.append(field('Resistance', ohms, 'Accepts 220, 4.7k, 4k7, 1M.'), field('Tolerance', tol));
      if (count === 6) left.append(tcrField);
      return showEncode();
    }
    const d = count === 4 ? 2 : 3;
    const range10 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    bands.forEach((b, i) => {
      const kind = i < d ? 'digit' : i === d ? 'mult' : i === d + 1 ? 'tol' : 'tcr';
      const list = kind === 'digit' ? range10 : kind === 'mult' ? [...range10, 10, 11] : Object.keys(kind === 'tol' ? TOL : TCR).map(Number);
      const text = (c: number) => (kind === 'digit' ? String(c) : kind === 'mult' ? `× ${eng(multOf(c), 'Ω')}` : kind === 'tol' ? `±${TOL[c]}%` : `${TCR[c]} ppm/K`);
      const label = kind === 'digit' ? `Band ${i + 1}: digit` : kind === 'mult' ? `Band ${i + 1}: multiplier` : kind === 'tol' ? `Band ${i + 1}: tolerance` : `Band ${i + 1}: temperature`;
      const name = h('span', { class: 'tk-val' }, `${COLORS[b][0]}, ${text(b)}`);
      const sw = h(
        'div',
        { style: 'display:flex;flex-wrap:wrap;gap:5px', role: 'group', 'aria-label': label },
        list.map((c) =>
          h('button', {
            type: 'button', title: `${COLORS[c][0]} (${text(c)})`, 'aria-label': `${COLORS[c][0]} ${text(c)}`, 'aria-pressed': String(c === b),
            class: 'sci-band',
            style: `width:26px;height:26px;border-radius:7px;cursor:pointer;background:${COLORS[c][1]};border:1px solid var(--border-strong);${c === b ? 'outline:2.5px solid var(--ink);outline-offset:2px;' : ''}`,
            dataset: { swatch: `${i}-${c}` },
            onClick: () => { bands[i] = c; render(); left.querySelector<HTMLElement>(`[data-swatch="${i}-${c}"]`)?.focus({ preventScroll: true }); },
          }),
        ),
      );
      left.append(h('div', { class: 'tk-field' }, h('div', { class: 'tk-label' }, h('span', null, label), name), sw));
    });
    showResult(bands);
  }
  root.append(h('div', { class: 'tk-side' }, panel('Bands', left), panel('Resistor', out)));
  render();
};

// ---------------------------------------------------------------------------
type Net = { value: number; parts: number[] };
/** Evaluate "100 + (220 || 330)" where combine rules depend on the component. */
function evalNet(src: string, isCap: boolean): Net {
  const toks = src.replace(/\|\||∥|\/\//g, '|').match(/[()+|]|[^()+|\s]+/g) ?? [];
  const parts: number[] = [];
  let i = 0;
  const recip = (a: number, b: number) => 1 / (1 / a + 1 / b);
  const atom = (): number => {
    const t = toks[i++];
    if (t === undefined) throw new Error('The expression ends too early.');
    if (t === '(') {
      const v = series();
      if (toks[i++] !== ')') throw new Error('A closing bracket is missing.');
      return v;
    }
    const v = parseEng(t);
    if (!(v > 0)) throw new Error(`"${t}" is not a valid ${isCap ? 'capacitance' : 'resistance'}.`);
    parts.push(v);
    return v;
  };
  const par = (): number => {
    let v = atom();
    while (toks[i] === '|') {
      i++;
      const b = atom();
      v = isCap ? v + b : recip(v, b);
    }
    return v;
  };
  const series = (): number => {
    let v = par();
    while (toks[i] === '+') {
      i++;
      const b = par();
      v = isCap ? recip(v, b) : v + b;
    }
    return v;
  };
  const value = series();
  if (i < toks.length) throw new Error(`Unexpected "${toks[i]}". Use + for series, || for parallel and brackets.`);
  return { value, parts };
}
const network = calcTool({
  fields: [
    { key: 'kind', label: 'Component', type: 'segmented', options: [{ value: 'R', label: 'Resistors' }, { value: 'C', label: 'Capacitors' }], default: 'R' },
    { key: 'mode', label: 'Connection', type: 'segmented', options: [{ value: 's', label: 'Series' }, { value: 'p', label: 'Parallel' }, { value: 'x', label: 'Mixed' }], default: 'p' },
    { key: 'list', label: 'Values', type: 'textarea', rows: 3, mono: true, default: '100, 220, 330', showIf: (v) => v.mode !== 'x', hint: 'Separate with commas or new lines. 4k7, 4.7k, 100n and 10u work.' },
    { key: 'expr', label: 'Circuit', type: 'text', mono: true, default: '100 + (220 || 330)', showIf: (v) => v.mode === 'x', hint: '+ means series, || means parallel. Brackets group parts.' },
    { key: 'V', label: 'Voltage across the circuit (V, optional)', type: 'number', default: 9, min: 0 },
  ],
  compute: (v) => {
    const cap = v.kind === 'C';
    const unit = cap ? 'F' : 'Ω';
    let net: Net;
    if (v.mode === 'x') net = evalNet(String(v.expr), cap);
    else {
      const items = String(v.list).split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean);
      if (!items.length) throw new Error('Enter at least one value.');
      if (items.length > 200) throw new Error('Please enter at most 200 values.');
      const parts = items.map((s) => {
        const n = parseEng(s);
        if (!(n > 0)) throw new Error(`"${s}" is not a valid value. Use numbers like 220, 4.7k or 100n.`);
        return n;
      });
      const add = (v.mode === 's') !== cap;
      net = { parts, value: add ? parts.reduce((a, b) => a + b, 0) : 1 / parts.reduce((a, b) => a + 1 / b, 0) };
    }
    const T = net.value;
    const V = Number.isFinite(v.V) && v.V > 0 ? v.V : NaN;
    const results = [{ label: cap ? 'Total capacitance' : 'Total resistance', value: eng(T, unit), big: true }];
    if (V > 0) {
      if (cap) results.push({ label: 'Stored charge', value: eng(T * V, 'C') } as any, { label: 'Stored energy', value: eng(0.5 * T * V * V, 'J') } as any);
      else results.push({ label: 'Total current', value: eng(V / T, 'A') } as any, { label: 'Total power', value: eng((V * V) / T, 'W') } as any);
    }
    const rows =
      v.mode === 'x' || !(V > 0)
        ? null
        : net.parts.map((p, i) => {
            const vi = v.mode === 'p' ? V : cap ? (T * V) / p : (V / T) * p;
            return cap ? [`C${i + 1}`, eng(p, 'F'), eng(vi, 'V'), eng(p * vi, 'C')] : [`R${i + 1}`, eng(p, 'Ω'), eng(vi, 'V'), eng(vi / p, 'A'), eng((vi * vi) / p, 'W')];
          });
    const formula = cap
      ? { s: '1/C = 1/C₁ + 1/C₂ + …', p: 'C = C₁ + C₂ + …', x: 'Capacitors: parallel values add up, series values combine as reciprocals.' }
      : { s: 'R = R₁ + R₂ + …', p: '1/R = 1/R₁ + 1/R₂ + …', x: 'Resistors: series values add up, parallel values combine as reciprocals.' };
    return {
      results,
      note: formula[v.mode as 's' | 'p' | 'x'],
      table: rows ? { title: 'Each component', csvName: 'circuit.csv', headers: cap ? ['Part', 'Value', 'Voltage', 'Charge'] : ['Part', 'Value', 'Voltage', 'Current', 'Power'], rows } : undefined,
    };
  },
});

// ---------------------------------------------------------------------------
const capacitor = solverTool({
  modeLabel: 'Calculate',
  q: {
    C: { label: 'Capacitance', sym: 'C', units: FARAD, value: 100 },
    V: { label: 'Voltage', sym: 'V', units: VOLT, value: 12 },
    R: { label: 'Resistance', sym: 'R', units: OHM, unit: 'kΩ', value: 10 },
    f: { label: 'Frequency', sym: 'f', units: FREQ, value: 50 },
    A: { label: 'Plate area', sym: 'A', units: AREA, unit: 'cm²', value: 100 },
    d: { label: 'Plate spacing', sym: 'd', units: LEN, unit: 'mm', value: 0.1 },
    er: { label: 'Dielectric constant', sym: 'εᵣ', units: ONE, value: 2.2, presets: [['Vacuum 1', 1], ['Air 1.0006', 1.0006], ['Polypropylene 2.2', 2.2], ['Paper 3.5', 3.5], ['Mica 6', 6], ['Aluminium oxide 9.1', 9.1]] },
    code: { label: 'Three-digit marking', sym: 'code', units: ONE, value: 104, hint: 'Two digits plus the number of zeros, in picofarads.' },
    Q: { label: 'Charge', sym: 'Q', units: CHARGE, unit: 'mC', value: 1 },
    E: { label: 'Stored energy', sym: 'E', units: ENERGY, value: 1 },
    tau: { label: 'Time constant', sym: 'τ', units: TIME, value: 1 },
    t5: { label: 'Time to 99.3% charge', sym: '5τ', units: TIME, value: 1 },
    fc: { label: 'Cut-off frequency', sym: 'f꜀', units: FREQ, value: 1 },
    X: { label: 'Reactance', sym: 'X', units: OHM, value: 1 },
  },
  modes: [
    { id: 'E', label: 'Stored energy and charge', needs: ['C', 'V'], formula: 'E = ½ × C × V²,  Q = C × V', calc: (v) => ({ E: 0.5 * v.C * v.V ** 2, Q: v.C * v.V }) },
    { id: 't', label: 'RC charging time', needs: ['R', 'C'], formula: 'τ = R × C', calc: (v) => ({ tau: v.R * v.C, t5: 5 * v.R * v.C, fc: 1 / (2 * Math.PI * v.R * v.C) }) },
    { id: 'X', label: 'AC reactance', needs: ['C', 'f'], formula: 'X = 1 ÷ (2π × f × C)', calc: (v) => ({ X: 1 / (2 * Math.PI * v.f * v.C) }) },
    { id: 'pl', label: 'Parallel plate capacitance', needs: ['A', 'd', 'er'], formula: 'C = ε₀ × εᵣ × A ÷ d', calc: (v) => ({ C: (EPS0 * v.er * v.A) / v.d }) },
    { id: 'code', label: 'Read a marking such as 104', needs: ['code'], formula: 'C = AB × 10ᶜ pF', calc: (v) => {
      const s = String(v.code);
      if (!/^\d{3}$/.test(s)) throw new Error('Enter a three-digit code such as 104 or 473.');
      const z = Number(s[2]);
      if (z === 7) throw new Error('A last digit of 7 is not used in capacitor codes.');
      return { C: Number(s.slice(0, 2)) * 10 ** (z === 8 ? -2 : z === 9 ? -1 : z) * 1e-12 };
    } },
  ],
  note: (v, m) => (m.id === 't' ? 'After one time constant the capacitor reaches 63.2% of the supply voltage, after five it is treated as full.' : v.C && m.id !== 'E' ? `Capacitance: ${eng(v.C, 'F')}.` : 'Large capacitors stay charged after power is removed. Discharge them before touching a circuit.'),
});

// ---------------------------------------------------------------------------
const LEDS: [string, number, string][] = [['Red', 2.0, '#ef4444'], ['Orange', 2.1, '#f97316'], ['Yellow', 2.1, '#eab308'], ['Green (standard)', 2.2, '#22c55e'], ['Green (bright)', 3.2, '#10b981'], ['Blue', 3.2, '#3b82f6'], ['White', 3.2, '#e5e7eb'], ['Infrared', 1.3, '#7f1d1d'], ['Ultraviolet', 3.4, '#8b5cf6']];
const led = calcTool({
  fields: [
    { key: 'Vs', label: 'Supply voltage (V)', type: 'number', default: 12, min: 0 },
    { key: 'c', label: 'LED colour', type: 'select', default: '0', options: [...LEDS.map(([n, vf], i) => ({ value: String(i), label: `${n} (about ${vf} V)` })), { value: 'x', label: 'Custom forward voltage' }] },
    { key: 'Vf', label: 'Forward voltage of one LED (V)', type: 'number', default: 2, min: 0, step: 0.1, showIf: (v) => v.c === 'x' },
    { key: 'I', label: 'LED current (mA)', type: 'number', default: 20, min: 0, hint: 'Usually 10 to 20 mA for small 3 mm and 5 mm LEDs.' },
    { key: 'n', label: 'LEDs in series per string', type: 'number', default: 1, min: 1, step: 1 },
    { key: 'p', label: 'Parallel strings', type: 'number', default: 1, min: 1, step: 1, hint: 'Each string needs its own resistor.' },
  ],
  compute: (v) => {
    const Vs = need(v, 'Vs', 'supply voltage');
    const Vf = v.c === 'x' ? need(v, 'Vf', 'forward voltage') : LEDS[Number(v.c)][1];
    const I = need(v, 'I', 'LED current') / 1000;
    const n = need(v, 'n', 'LEDs in series');
    const p = need(v, 'p', 'parallel strings');
    if (!Number.isInteger(n) || !Number.isInteger(p)) throw new Error('LED counts must be whole numbers.');
    const drop = Vs - n * Vf;
    if (drop <= 0) throw new Error(`${n} LED${n > 1 ? 's in series' : ''} need${n > 1 ? '' : 's'} ${fmt(n * Vf, 2)} V, so a ${fmt(Vs, 2)} V supply leaves nothing for the resistor. Use fewer LEDs per string${n > 1 ? ' and more parallel strings' : ' or a higher voltage'}.`);
    const R = drop / I;
    const std = nearest(R, E24).above;
    const real = drop / std;
    const P = drop * real;
    const rate = [0.125, 0.25, 0.5, 1, 2, 3, 5, 10, 25, 50].find((w) => w >= P * 1.6);
    const color = v.c === 'x' ? '#f59e0b' : LEDS[Number(v.c)][2];
    // Circuit sketch of one string
    const shown = Math.min(n, 4);
    const s = svg('svg', { viewBox: '0 0 560 130', role: 'img', 'aria-label': 'LED circuit diagram', style: 'width:100%;height:auto;display:block' });
    const line = (d: string) => svg('path', { d, style: 'fill:none;stroke:var(--text-2);stroke-width:2;stroke-linejoin:round' });
    const label = (x: number, y: number, t: string) => svg('text', { x, y, 'text-anchor': 'middle', style: 'fill:var(--text-2);font-size:14px;font-family:var(--font);font-weight:600' }, t);
    s.append(line('M30 60 H90 l6 -12 12 24 12 -24 12 24 12 -24 12 24 6 -12 H190'), label(130, 34, eng(std, 'Ω')), svg('circle', { cx: 28, cy: 60, r: 5, style: 'fill:var(--danger)' }), label(30, 40, `+${fmt(Vs, 2)} V`));
    for (let i = 0; i < shown; i++) {
      const x = 190 + i * 74;
      s.append(line(`M${x} 60 h22 M${x + 48} 60 h26 M${x + 48} 44 v32`), svg('path', { d: `M${x + 22} 44 v32 l26 -16z`, style: `fill:${color};stroke:var(--text-2);stroke-width:2;stroke-linejoin:round` }), line(`M${x + 34} 36 l9 -12 m-5 1 l5 -1 l0 5 M${x + 46} 38 l9 -12 m-5 1 l5 -1 l0 5`));
    }
    const end = 190 + shown * 74;
    s.append(line(`M${end} 60 h24 v24 m-14 0 h28 m-23 6 h18 m-13 6 h8`));
    if (n > shown) s.append(label(end - 40, 112, `${n} LEDs in this string`));
    return {
      results: [
        { label: 'Resistor to buy', value: eng(std, 'Ω'), big: true, hint: p > 1 ? `One per string, ${p} in total` : 'Next standard E24 value up' },
        { label: 'Exact resistance', value: eng(R, 'Ω') },
        { label: 'Real LED current', value: eng(real, 'A') },
        { label: 'Heat in the resistor', value: eng(P, 'W') },
        { label: 'Resistor power rating', value: rate ? `${rate === 0.125 ? '1/8' : rate === 0.25 ? '1/4' : rate === 0.5 ? '1/2' : rate} W or more` : 'Use an LED driver' },
        { label: 'Total supply current', value: eng(real * p, 'A') },
      ],
      element: h('div', { style: 'background:var(--surface-2);border:1.5px solid transparent;border-radius:var(--radius);padding:12px' }, s),
      note: `R = (supply − LEDs × forward voltage) ÷ current = (${fmt(Vs, 2)} − ${n} × ${fmt(Vf, 2)}) ÷ ${sig(I)}. Forward voltages are typical; use the datasheet value when you have it.${drop < 1 ? ' Less than 1 V is left for the resistor, so the current will vary a lot with small voltage changes.' : ''}`,
    };
  },
});

// ---------------------------------------------------------------------------
const dividerOut = (v: Record<string, number>) => {
  const Vout = (v.Vin * v.R2) / (v.R1 + v.R2);
  const I = v.Vin / (v.R1 + v.R2);
  return { Vout, I, P: v.Vin * I, Rth: (v.R1 * v.R2) / (v.R1 + v.R2) };
};
const lower = (v: Record<string, number>) => {
  if (v.Vout >= v.Vin) throw new Error('The output voltage must be lower than the input voltage.');
};
const divider = solverTool({
  q: {
    Vin: { label: 'Input voltage', sym: 'Vᵢₙ', units: VOLT, value: 12 },
    Vout: { label: 'Output voltage', sym: 'Vₒᵤₜ', units: VOLT, value: 5 },
    R1: { label: 'Top resistor', sym: 'R₁', units: OHM, unit: 'kΩ', value: 10 },
    R2: { label: 'Bottom resistor', sym: 'R₂', units: OHM, unit: 'kΩ', value: 6.8 },
    RL: { label: 'Load resistance', sym: 'R_L', units: OHM, unit: 'kΩ', value: 47 },
    I: { label: 'Current through R₁', sym: 'I', units: AMP, unit: 'mA', value: 1 },
    P: { label: 'Total power', sym: 'P', units: POWER, unit: 'mW', value: 1 },
    Rth: { label: 'Output resistance', sym: 'R₁∥R₂', units: OHM, unit: 'kΩ', value: 1 },
  },
  modes: [
    { id: 'Vout', label: 'Output voltage', needs: ['Vin', 'R1', 'R2'], formula: 'Vₒᵤₜ = Vᵢₙ × R₂ ÷ (R₁ + R₂)', calc: dividerOut },
    { id: 'load', label: 'Output voltage with a load', needs: ['Vin', 'R1', 'R2', 'RL'], formula: 'Vₒᵤₜ = Vᵢₙ × (R₂∥R_L) ÷ (R₁ + R₂∥R_L)', calc: (v) => {
      const { Vout, I, P } = dividerOut({ ...v, R2: (v.R2 * v.RL) / (v.R2 + v.RL) });
      return { Vout, I, P };
    } },
    { id: 'R2', label: 'Bottom resistor R₂', needs: ['Vin', 'Vout', 'R1'], formula: 'R₂ = R₁ × Vₒᵤₜ ÷ (Vᵢₙ − Vₒᵤₜ)', calc: (v) => { lower(v); return { R2: (v.R1 * v.Vout) / (v.Vin - v.Vout), I: (v.Vin - v.Vout) / v.R1 }; } },
    { id: 'R1', label: 'Top resistor R₁', needs: ['Vin', 'Vout', 'R2'], formula: 'R₁ = R₂ × (Vᵢₙ − Vₒᵤₜ) ÷ Vₒᵤₜ', calc: (v) => { lower(v); return { R1: (v.R2 * (v.Vin - v.Vout)) / v.Vout, I: v.Vout / v.R2 }; } },
    { id: 'Vin', label: 'Input voltage', needs: ['Vout', 'R1', 'R2'], formula: 'Vᵢₙ = Vₒᵤₜ × (R₁ + R₂) ÷ R₂', calc: (v) => ({ Vin: (v.Vout * (v.R1 + v.R2)) / v.R2, I: v.Vout / v.R2 }) },
  ],
  note: (v, m) => {
    if (m.id === 'R1' || m.id === 'R2') {
      const near = nearest(v[m.id], E24).best;
      const got = m.id === 'R2' ? (v.Vin * near) / (v.R1 + near) : (v.Vin * v.R2) / (near + v.R2);
      return `Nearest standard E24 resistor: ${eng(near, 'Ω')}, which gives ${sig(got, 4)} V.`;
    }
    if (m.id === 'load') return `Without the load the output would be ${sig((v.Vin * v.R2) / (v.R1 + v.R2), 5)} V. The load pulls it down.`;
    return 'Works for signals and reference voltages. A load connected to the output lowers the voltage, so do not power motors or boards this way.';
  },
});


export default {
  'ohms-law': ohm,
  'resistor-color-code': resistorCode,
  'series-parallel-resistor': network,
  'capacitor-calculator': capacitor,
  'led-resistor-calculator': led,
  'voltage-divider': divider,
} satisfies Record<string, ToolMount>;
