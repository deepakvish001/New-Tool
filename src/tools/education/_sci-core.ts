/** Shared helpers for the science pack: units, number formatting, a formula solver UI and a small SVG line plot. */
import type { ToolMount } from '../types';
import { h, setChildren, panel, field, numberInput, select, statGrid, notice, table, copyButton, debounce, type Child } from '../../lib/ui';

// ---------------------------------------------------------------------------
// Number formatting
// ---------------------------------------------------------------------------
const SUP: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
const SUB = '₀₁₂₃₄₅₆₇₈₉';
export const sup = (n: number | string) => String(n).replace(/[-0-9]/g, (c) => SUP[c]);
export const sub = (n: number | string) => String(n).replace(/[0-9]/g, (c) => SUB[Number(c)]);

/** Significant-figure formatting; switches to a × 10ⁿ for very large or small numbers. */
export function sig(n: number, digits = 6): string {
  if (!Number.isFinite(n)) return '—';
  if (n === 0) return '0';
  const a = Math.abs(n);
  if (a >= 1e9 || a < 1e-4) {
    const [m, e] = n.toExponential(digits - 1).split('e');
    return `${Number(m)} × 10${sup(Number(e))}`.replace('-', '−');
  }
  return Number(n.toPrecision(digits)).toLocaleString('en-US', { maximumFractionDigits: 12 }).replace('-', '−');
}

// ---------------------------------------------------------------------------
// Units: si = value * f + (off ?? 0)
// ---------------------------------------------------------------------------
export interface U {
  id: string;
  f: number;
  off?: number;
}
const u = (id: string, f: number, off?: number): U => ({ id, f, off });
export const toSI = (x: U, v: number) => v * x.f + (x.off ?? 0);
export const fromSI = (x: U, v: number) => {
  const r = (v - (x.off ?? 0)) / x.f;
  // Temperature scales subtract an offset; do not show rounding noise such as -5.7e-14 °C.
  return x.off && Math.abs(r) < 1e-9 ? 0 : r;
};

export const G0 = 9.80665;
export const LEN = [u('m', 1), u('cm', 0.01), u('mm', 0.001), u('km', 1000), u('µm', 1e-6), u('nm', 1e-9), u('in', 0.0254), u('ft', 0.3048), u('yd', 0.9144), u('mi', 1609.344)];
export const MASS = [u('kg', 1), u('g', 1e-3), u('mg', 1e-6), u('t', 1000), u('lb', 0.45359237), u('oz', 0.028349523125)];
export const BIGMASS = [u('kg', 1), u('g', 1e-3), u('t', 1000), u('lb', 0.45359237), u('Earth masses', 5.9722e24), u('Solar masses', 1.98841e30)];
export const BIGLEN = [u('m', 1), u('km', 1000), u('mi', 1609.344), u('Earth radii', 6.371e6), u('AU', 149597870700), u('cm', 0.01)];
export const TIME = [u('s', 1), u('ms', 1e-3), u('min', 60), u('h', 3600), u('d', 86400), u('yr', 31557600)];
export const SPEED = [u('m/s', 1), u('km/h', 1 / 3.6), u('mph', 0.44704), u('ft/s', 0.3048), u('km/s', 1000), u('knots', 1852 / 3600)];
export const ACC = [u('m/s²', 1), u('ft/s²', 0.3048), u('g₀', G0)];
export const FORCE = [u('N', 1), u('kN', 1000), u('mN', 1e-3), u('lbf', 4.4482216152605), u('kgf', G0), u('dyn', 1e-5)];
export const ENERGY = [u('J', 1), u('kJ', 1000), u('MJ', 1e6), u('cal', 4.184), u('kcal', 4184), u('Wh', 3600), u('kWh', 3.6e6), u('BTU', 1055.05585262), u('ft·lbf', 1.3558179483314)];
export const POWER = [u('W', 1), u('kW', 1000), u('MW', 1e6), u('mW', 1e-3), u('hp', 745.69987158227), u('PS', 735.49875)];
export const PRESSURE = [u('Pa', 1), u('kPa', 1000), u('MPa', 1e6), u('bar', 1e5), u('atm', 101325), u('mmHg', 133.322387415), u('psi', 6894.757293168)];
export const VOLUME = [u('m³', 1), u('L', 1e-3), u('mL', 1e-6), u('cm³', 1e-6), u('in³', 1.6387064e-5), u('ft³', 0.028316846592), u('US gal', 0.003785411784)];
export const AREA = [u('m²', 1), u('cm²', 1e-4), u('mm²', 1e-6), u('in²', 6.4516e-4), u('ft²', 0.09290304)];
export const DENSITY = [u('kg/m³', 1), u('g/cm³', 1000), u('g/L', 1), u('lb/ft³', 16.018463374), u('lb/in³', 27679.904710203)];
export const TEMP = [u('K', 1), u('°C', 1, 273.15), u('°F', 5 / 9, (459.67 * 5) / 9)];
export const DTEMP = [u('°C', 1), u('K', 1), u('°F', 5 / 9)];
export const MOMENTUM = [u('kg·m/s', 1), u('g·cm/s', 1e-5), u('lb·ft/s', 0.138254954376)];
export const VOLT = [u('V', 1), u('mV', 1e-3), u('kV', 1000), u('µV', 1e-6)];
export const AMP = [u('A', 1), u('mA', 1e-3), u('µA', 1e-6), u('kA', 1000)];
export const OHM = [u('Ω', 1), u('kΩ', 1000), u('MΩ', 1e6), u('mΩ', 1e-3)];
export const FARAD = [u('µF', 1e-6), u('nF', 1e-9), u('pF', 1e-12), u('mF', 1e-3), u('F', 1)];
export const CHARGE = [u('C', 1), u('mC', 1e-3), u('µC', 1e-6), u('nC', 1e-9), u('pC', 1e-12), u('e', 1.602176634e-19)];
export const FREQ = [u('Hz', 1), u('kHz', 1e3), u('MHz', 1e6), u('GHz', 1e9), u('THz', 1e12)];
// Chemistry: base units are mol, litre and mol/L.
export const MOL = [u('mol', 1), u('mmol', 1e-3), u('µmol', 1e-6)];
export const LITRE = [u('L', 1), u('mL', 1e-3), u('µL', 1e-6)];
export const MOLAR = [u('mol/L (M)', 1), u('mM', 1e-3), u('µM', 1e-6), u('nM', 1e-9)];
export const GRAM = [u('g', 1), u('mg', 1e-3), u('µg', 1e-6), u('kg', 1000)];
export const ONE = [u('', 1)];

// ---------------------------------------------------------------------------
// SVG line plot
// ---------------------------------------------------------------------------
const NS = 'http://www.w3.org/2000/svg';
export function svg(tag: string, attrs: Record<string, string | number>, ...kids: (Node | string)[]): SVGElement {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  for (const c of kids) el.append(c);
  return el;
}
function niceTicks(min: number, max: number, n = 5): number[] {
  const span = max - min || 1;
  const raw = span / n;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 2.5, 5, 10].find((m) => m * mag >= raw) ?? 10) * mag;
  const out: number[] = [];
  for (let t = Math.ceil(min / step - 1e-9) * step; t <= max + step * 1e-6; t += step) out.push(Math.abs(t) < step * 1e-9 ? 0 : t);
  return out;
}
export function linePlot(
  pts: [number, number][],
  o: { title: string; x: string; y: string; marker?: [number, number]; zero?: boolean },
): HTMLElement {
  const P = pts.filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]));
  const W = 640;
  const H = 260;
  const L = 64;
  const B = 40;
  const T = 14;
  const R = 16;
  let x0 = Math.min(...P.map((p) => p[0]));
  let x1 = Math.max(...P.map((p) => p[0]));
  let y0 = Math.min(...P.map((p) => p[1]), o.zero === false ? Infinity : 0);
  let y1 = Math.max(...P.map((p) => p[1]), o.zero === false ? -Infinity : 0);
  if (x1 === x0) x1 = x0 + 1;
  if (y1 === y0) y1 = y0 + 1;
  const sx = (x: number) => L + ((x - x0) / (x1 - x0)) * (W - L - R);
  const sy = (y: number) => H - B - ((y - y0) / (y1 - y0)) * (H - B - T);
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': o.title, style: 'width:100%;height:auto;display:block' });
  const txt = (x: number, y: number, t: string, anchor: string, extra: Record<string, string> = {}) =>
    svg('text', { x, y, 'text-anchor': anchor, style: 'fill:var(--text-3);font-size:12.5px;font-family:var(--font)', ...extra }, t);
  for (const t of niceTicks(y0, y1)) {
    s.append(svg('line', { x1: L, x2: W - R, y1: sy(t), y2: sy(t), style: 'stroke:var(--border)' }), txt(L - 8, sy(t) + 4, sig(t, 3), 'end'));
  }
  for (const t of niceTicks(x0, x1, 6)) s.append(txt(sx(t), H - B + 16, sig(t, 3), 'middle'));
  s.append(txt((L + W - R) / 2, H - 6, o.x, 'middle'), txt(12, (H - B + T) / 2, o.y, 'middle', { transform: `rotate(-90 12 ${(H - B + T) / 2})` }));
  s.append(svg('path', { d: P.map((p, i) => `${i ? 'L' : 'M'}${sx(p[0]).toFixed(2)} ${sy(p[1]).toFixed(2)}`).join(''), style: 'fill:none;stroke:var(--accent);stroke-width:2.5;stroke-linejoin:round' }));
  if (o.marker && Number.isFinite(o.marker[0]) && Number.isFinite(o.marker[1]))
    s.append(svg('circle', { cx: sx(o.marker[0]), cy: sy(o.marker[1]), r: 5, style: 'fill:var(--accent);stroke:var(--surface);stroke-width:2' }));
  return h('figure', { style: 'margin:0' }, h('figcaption', { class: 'tk-label', style: 'margin-bottom:6px' }, o.title), s);
}
/** Sample a function into plot points. */
export const sample = (fn: (x: number) => number, a: number, b: number, n = 120): [number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const x = a + ((b - a) * i) / n;
    return [x, fn(x)];
  });

// ---------------------------------------------------------------------------
// solverTool: "solve for X" form where every quantity has its own unit
// ---------------------------------------------------------------------------
export interface Quantity {
  label: string;
  sym: string;
  units: U[];
  /** Default unit id (defaults to the first). */
  unit?: string;
  /** Default value in the default unit. */
  value: number;
  /** pos (default): > 0, nonneg: >= 0, any: any number. Checked in base units. */
  check?: 'pos' | 'nonneg' | 'any';
  hint?: string;
  /** Quick picks: [label, value in base units]. */
  presets?: [string, number][];
}
export interface Mode {
  id: string;
  label: string;
  needs: string[];
  formula: string;
  /** Receives base-unit values, returns base-unit values. The first key is the headline result. */
  calc: (v: Record<string, number>) => Record<string, number>;
}
export interface SolverConfig {
  q: Record<string, Quantity>;
  modes: Mode[];
  modeLabel?: string;
  /** Extra lines under the result (base-unit values of inputs and outputs merged). */
  note?: (v: Record<string, number>, mode: Mode) => string | undefined;
  element?: (v: Record<string, number>, mode: Mode) => HTMLElement | undefined;
}

export function solverTool(cfg: SolverConfig): ToolMount {
  return (root) => {
    let mode = cfg.modes[0];
    const unitOf: Record<string, string> = {};
    const rows: Record<string, { el: HTMLElement; num: HTMLInputElement }> = {};
    const outBox = h('div', { class: 'tk-col' });
    const findUnit = (k: string) => cfg.q[k].units.find((x) => x.id === unitOf[k]) ?? cfg.q[k].units[0];
    const unitSelect = (k: string, onChange: (prev: U, next: U) => void) => {
      const q = cfg.q[k];
      return select(q.units.map((x) => x.id), {
        value: unitOf[k],
        attrs: { 'aria-label': `Unit of ${q.label}`, style: 'width:auto;flex:0 0 auto;max-width:46%' },
        onChange: (id) => {
          const prev = findUnit(k);
          unitOf[k] = id;
          onChange(prev, findUnit(k));
        },
      });
    };
    const later = debounce(() => update(), 60);

    for (const [k, q] of Object.entries(cfg.q)) {
      unitOf[k] = q.unit ?? q.units[0].id;
      const num = numberInput({ value: q.value, step: 'any', attrs: { 'aria-label': q.label }, onInput: () => later() });
      num.style.flex = '1 1 0';
      const line = h('div', { style: 'display:flex;gap:8px' }, num);
      if (q.units.length > 1) line.append(unitSelect(k, () => update()));
      else if (q.units[0].id) line.append(h('span', { class: 'tk-hint', style: 'align-self:center;white-space:nowrap' }, q.units[0].id));
      const el = field(`${q.label} (${q.sym})`, line, q.hint);
      if (q.presets) {
        const p = select([{ value: '', label: 'Pick a common value…' }, ...q.presets.map(([l], i) => ({ value: String(i), label: l }))], {
          attrs: { 'aria-label': `Common values for ${q.label}` },
          onChange: (i) => {
            if (i === '') return;
            num.value = String(Number(fromSI(findUnit(k), q.presets![Number(i)][1]).toPrecision(9)));
            update();
          },
        });
        num.addEventListener('input', () => (p.value = ''));
        el.append(p);
      }
      rows[k] = { el, num };
    }

    function read(k: string): number {
      const q = cfg.q[k];
      const raw = rows[k].num.value.trim();
      const n = raw === '' ? NaN : Number(raw);
      if (!Number.isFinite(n)) throw new Error(`Enter a number for ${q.label.toLowerCase()}.`);
      const v = toSI(findUnit(k), n);
      if ((q.check ?? 'pos') === 'pos' && !(v > 0)) throw new Error(`${q.label} must be greater than zero${q.units === TEMP ? ' kelvin' : ''}.`);
      if (q.check === 'nonneg' && v < 0) throw new Error(`${q.label} cannot be negative.`);
      return v;
    }

    function update() {
      for (const k of Object.keys(cfg.q)) rows[k].el.hidden = !mode.needs.includes(k);
      for (const k of Object.keys(cfg.q)) rows[k].el.style.display = mode.needs.includes(k) ? '' : 'none';
      try {
        const v: Record<string, number> = {};
        for (const k of mode.needs) v[k] = read(k);
        const out = mode.calc(v);
        const keys = Object.keys(out);
        for (const k of keys) if (!Number.isFinite(out[k])) throw new Error('These values do not give a finite answer. Check the inputs.');
        const main = keys[0];
        const all = { ...v, ...out };
        const show = (k: string) => `${sig(fromSI(findUnit(k), out[k]))} ${findUnit(k).id}`.trim();
        const parts: Child[] = [];
        const mq = cfg.q[main];
        parts.push(
          h(
            'div',
            { class: 'tk-stat big' },
            h('div', { class: 'tk-stat-label' }, `${mq.label} (${mq.sym})`),
            h('div', { class: 'tk-stat-value' }, show(main)),
          ),
        );
        parts.push(
          h(
            'div',
            { class: 'tk-row' },
            mq.units.length > 1 ? h('span', { class: 'tk-hint' }, 'Show in') : null,
            mq.units.length > 1 ? unitSelect(main, (prev, next) => {
              // Keep the hidden input consistent with its unit when switching the output unit.
              const cur = Number(rows[main].num.value);
              if (rows[main].num.value !== '' && Number.isFinite(cur)) rows[main].num.value = String(Number(fromSI(next, toSI(prev, cur)).toPrecision(9)));
              update();
            }) : null,
            copyButton(() => show(main), 'Copy result'),
          ),
        );
        if (keys.length > 1) parts.push(statGrid(keys.slice(1).map((k) => ({ label: `${cfg.q[k].label} (${cfg.q[k].sym})`, value: show(k) }))));
        parts.push(
          h(
            'div',
            { style: 'background:var(--surface-2);border:1.5px solid transparent;border-radius:var(--radius);padding:12px 14px' },
            h('div', { class: 'tk-label' }, 'Formula'),
            h('div', { class: 'tk-mono', style: 'margin-top:4px;font-size:1rem' }, mode.formula),
            h('div', { class: 'tk-hint', style: 'margin-top:6px' }, 'With ' + mode.needs.map((k) => `${cfg.q[k].sym} = ${sig(Number(rows[k].num.value), 10)} ${findUnit(k).id}`.trim()).join(', ')),
          ),
        );
        const n = cfg.note?.(all, mode);
        if (n) parts.push(h('p', { class: 'tk-hint', style: 'margin:0;font-size:.9rem' }, n));
        const el = cfg.element?.(all, mode);
        if (el) parts.push(el);
        if (mq.units.length > 2) {
          parts.push(
            h(
              'details',
              null,
              h('summary', { class: 'tk-label', style: 'cursor:pointer;display:list-item' }, `${mq.label} in other units`),
              h('div', { style: 'margin-top:8px' }, table(['Unit', mq.label], mq.units.map((x) => [x.id, sig(fromSI(x, out[main]), 8)]))),
            ),
          );
        }
        setChildren(outBox, parts);
      } catch (e) {
        setChildren(outBox, notice(e instanceof Error ? e.message : String(e), 'warn'));
      }
    }

    const form = h('div', { class: 'tk-options stack' });
    if (cfg.modes.length > 1)
      form.append(
        field(
          cfg.modeLabel ?? 'Solve for',
          select(cfg.modes.map((m) => ({ value: m.id, label: m.label })), {
            value: mode.id,
            onChange: (id) => {
              mode = cfg.modes.find((m) => m.id === id)!;
              update();
            },
          }),
        ),
      );
    for (const k of Object.keys(cfg.q)) form.append(rows[k].el);
    root.append(h('div', { class: 'tk-side' }, panel('Inputs', form), panel('Result', outBox)));
    update();
  };
}

/** Read a required finite number from calcTool values. */
export function need(v: Record<string, any>, key: string, label: string, check: 'pos' | 'nonneg' | 'any' = 'pos'): number {
  const n = v[key];
  if (typeof n !== 'number' || !Number.isFinite(n)) throw new Error(`Enter a number for ${label}.`);
  if (check === 'pos' && n <= 0) throw new Error(`${label[0].toUpperCase()}${label.slice(1)} must be greater than zero.`);
  if (check === 'nonneg' && n < 0) throw new Error(`${label[0].toUpperCase()}${label.slice(1)} cannot be negative.`);
  return n;
}
