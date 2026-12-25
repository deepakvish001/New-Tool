/** Formula solvers for physics: each slug is a small set of rearranged equations over base SI units. */
import type { ToolMount } from '../types';
import { calcTool } from '../../lib/factories';
import {
  solverTool, linePlot, sample, sig, need, G0,
  LEN, MASS, BIGMASS, BIGLEN, TIME, SPEED, ACC, FORCE, ENERGY, POWER, PRESSURE, VOLUME, AREA, DENSITY, TEMP, DTEMP, MOMENTUM, CHARGE, FREQ, MOL, ONE,
  type Quantity,
} from './_sci-core';

const G = 6.6743e-11;
const C = 299792458;
const R = 8.31446261815324;
const KE = 8.9875517862e9;
const EPS0 = 8.8541878188e-12;

const GRAVITY: [string, number][] = [
  ['Earth (standard) 9.80665', 9.80665], ['Moon 1.62', 1.62], ['Mars 3.71', 3.71], ['Mercury 3.70', 3.7], ['Venus 8.87', 8.87],
  ['Jupiter 24.79', 24.79], ['Saturn 10.44', 10.44], ['Uranus 8.87', 8.87], ['Neptune 11.15', 11.15], ['Sun 274', 274],
];
const g: Quantity = { label: 'Gravity', sym: 'g', units: ACC, value: 9.80665, presets: GRAVITY };
const mass = (value: number): Quantity => ({ label: 'Mass', sym: 'm', units: MASS, value });

// ---------------------------------------------------------------------------
const density = solverTool({
  q: {
    d: {
      label: 'Density', sym: 'ρ', units: DENSITY, unit: 'g/cm³', value: 7.85,
      presets: [['Water (4 °C) 1000', 1000], ['Ice 917', 917], ['Air (15 °C, 1 atm) 1.225', 1.225], ['Aluminium 2700', 2700], ['Steel 7850', 7850], ['Copper 8960', 8960], ['Lead 11340', 11340], ['Gold 19300', 19300], ['Concrete 2400', 2400], ['Ethanol (20 °C) 789', 789], ['Mercury (20 °C) 13546', 13546]],
    },
    m: { label: 'Mass', sym: 'm', units: MASS, unit: 'g', value: 270 },
    V: { label: 'Volume', sym: 'V', units: VOLUME, unit: 'cm³', value: 100 },
  },
  modes: [
    { id: 'd', label: 'Density', needs: ['m', 'V'], formula: 'ρ = m ÷ V', calc: (v) => ({ d: v.m / v.V }) },
    { id: 'm', label: 'Mass', needs: ['d', 'V'], formula: 'm = ρ × V', calc: (v) => ({ m: v.d * v.V }) },
    { id: 'V', label: 'Volume', needs: ['d', 'm'], formula: 'V = m ÷ ρ', calc: (v) => ({ V: v.m / v.d }) },
  ],
  note: (v) => (v.d < 1000 ? `Relative density ${sig(v.d / 1000, 4)}: a solid object of this material floats in fresh water.` : v.d > 1000 ? `Relative density ${sig(v.d / 1000, 4)}: a solid object of this material sinks in fresh water.` : 'Same density as water at 4 °C.'),
});

const force = solverTool({
  q: {
    F: { label: 'Net force', sym: 'F', units: FORCE, value: 3000, check: 'any' },
    m: mass(1200),
    a: { label: 'Acceleration', sym: 'a', units: ACC, value: 2.5, check: 'any' },
    W: { label: 'Weight on Earth', sym: 'W', units: FORCE, value: 1 },
  },
  modes: [
    { id: 'F', label: 'Force', needs: ['m', 'a'], formula: 'F = m × a', calc: (v) => ({ F: v.m * v.a, W: v.m * G0 }) },
    { id: 'm', label: 'Mass', needs: ['F', 'a'], formula: 'm = F ÷ a', calc: (v) => {
      if (v.a === 0) throw new Error('Acceleration cannot be zero when solving for mass.');
      if (v.F / v.a <= 0) throw new Error('Force and acceleration must point the same way (same sign) and not be zero.');
      return { m: v.F / v.a, W: (v.F / v.a) * G0 };
    } },
    { id: 'a', label: 'Acceleration', needs: ['F', 'm'], formula: 'a = F ÷ m', calc: (v) => ({ a: v.F / v.m, W: v.m * G0 }) },
  ],
  note: (v) => `That acceleration is ${sig(Math.abs(v.a) / G0, 4)} g, or ${sig(Math.abs(v.a) * 3.6, 4)} km/h gained every second.`,
});

const kinetic = solverTool({
  q: {
    E: { label: 'Kinetic energy', sym: 'KE', units: ENERGY, unit: 'kJ', value: 300 },
    m: mass(1500),
    v: { label: 'Speed', sym: 'v', units: SPEED, unit: 'km/h', value: 72 },
    p: { label: 'Momentum', sym: 'p', units: MOMENTUM, value: 1 },
  },
  modes: [
    { id: 'E', label: 'Kinetic energy', needs: ['m', 'v'], formula: 'KE = ½ × m × v²', calc: (v) => ({ E: 0.5 * v.m * v.v ** 2, p: v.m * v.v }) },
    { id: 'v', label: 'Speed', needs: ['E', 'm'], formula: 'v = √(2 × KE ÷ m)', calc: (v) => ({ v: Math.sqrt((2 * v.E) / v.m), p: Math.sqrt(2 * v.E * v.m) }) },
    { id: 'm', label: 'Mass', needs: ['E', 'v'], formula: 'm = 2 × KE ÷ v²', calc: (v) => ({ m: (2 * v.E) / v.v ** 2, p: (2 * v.E) / v.v }) },
  ],
  note: (v) =>
    v.v > 0.1 * C
      ? 'This speed is above 10% of the speed of light, so the classical formula is no longer accurate. Use relativistic kinetic energy instead.'
      : `Equal to falling from ${sig(v.v ** 2 / (2 * G0), 4)} m on Earth. Doubling the speed makes the energy four times larger.`,
});

const potential = solverTool({
  q: {
    E: { label: 'Potential energy', sym: 'PE', units: ENERGY, value: 981 },
    m: mass(10),
    h: { label: 'Height', sym: 'h', units: LEN, value: 10, check: 'any' },
    g,
    v: { label: 'Impact speed if dropped', sym: 'v', units: SPEED, value: 1 },
  },
  modes: [
    { id: 'E', label: 'Potential energy', needs: ['m', 'h', 'g'], formula: 'PE = m × g × h', calc: (v) => ({ E: v.m * v.g * v.h, ...(v.h > 0 ? { v: Math.sqrt(2 * v.g * v.h) } : {}) }) },
    { id: 'h', label: 'Height', needs: ['E', 'm', 'g'], formula: 'h = PE ÷ (m × g)', calc: (v) => ({ h: v.E / (v.m * v.g), v: Math.sqrt((2 * v.E) / v.m) }) },
    { id: 'm', label: 'Mass', needs: ['E', 'h', 'g'], formula: 'm = PE ÷ (g × h)', calc: (v) => {
      if (v.h <= 0) throw new Error('Height must be greater than zero to solve for mass.');
      return { m: v.E / (v.g * v.h), v: Math.sqrt(2 * v.g * v.h) };
    } },
  ],
  note: () => 'Height is measured from whatever level you choose as zero. A negative height gives negative potential energy relative to that level.',
});

const momentumBase = solverTool({
  q: {
    p: { label: 'Momentum', sym: 'p', units: MOMENTUM, value: 450 },
    m: mass(75),
    v: { label: 'Velocity', sym: 'v', units: SPEED, value: 6, check: 'any' },
    F: { label: 'Average force', sym: 'F', units: FORCE, value: 900 },
    t: { label: 'Contact time', sym: 'Δt', units: TIME, unit: 'ms', value: 50 },
    m2: { label: 'Mass of object 2', sym: 'm₂', units: MASS, value: 50 },
    v2: { label: 'Velocity of object 2', sym: 'v₂', units: SPEED, value: -2, check: 'any' },
    vf: { label: 'Velocity after sticking together', sym: 'v′', units: SPEED, value: 1 },
    u1: { label: 'Object 1 after elastic collision', sym: 'v₁′', units: SPEED, value: 1 },
    u2: { label: 'Object 2 after elastic collision', sym: 'v₂′', units: SPEED, value: 1 },
    lost: { label: 'Energy lost when they stick', sym: 'ΔE', units: ENERGY, value: 1 },
  },
  modes: [
    { id: 'p', label: 'Momentum', needs: ['m', 'v'], formula: 'p = m × v', calc: (v) => ({ p: v.m * v.v }) },
    { id: 'v', label: 'Velocity', needs: ['p', 'm'], formula: 'v = p ÷ m', calc: (v) => ({ v: v.p / v.m }) },
    { id: 'm', label: 'Mass', needs: ['p', 'v'], formula: 'm = p ÷ v', calc: (v) => {
      if (v.v <= 0) throw new Error('Velocity must be greater than zero to solve for mass.');
      return { m: v.p / v.v };
    } },
    { id: 'F', label: 'Impact force (impulse)', needs: ['p', 't'], formula: 'F = Δp ÷ Δt', calc: (v) => ({ F: v.p / v.t }) },
    { id: 'imp', label: 'Impulse from force and time', needs: ['F', 't'], formula: 'Δp = F × Δt', calc: (v) => ({ p: v.F * v.t }) },
    { id: 'col', label: 'Head-on collision (1D)', needs: ['m', 'v', 'm2', 'v2'], formula: 'm₁v₁ + m₂v₂ = m₁v₁′ + m₂v₂′', calc: (v) => {
      const M = v.m + v.m2;
      return {
        vf: (v.m * v.v + v.m2 * v.v2) / M,
        u1: ((v.m - v.m2) * v.v + 2 * v.m2 * v.v2) / M,
        u2: ((v.m2 - v.m) * v.v2 + 2 * v.m * v.v) / M,
        lost: (0.5 * v.m * v.m2 * (v.v - v.v2) ** 2) / M,
      };
    } },
  ],
  note: (_v, m) => (m.id === 'col' ? 'Use a negative velocity for an object moving the other way. Momentum is conserved in both cases, kinetic energy only in the elastic one.' : undefined),
});

const workPower = solverTool({
  q: {
    W: { label: 'Work', sym: 'W', units: ENERGY, unit: 'kJ', value: 60 },
    F: { label: 'Force', sym: 'F', units: FORCE, value: 200 },
    d: { label: 'Distance', sym: 'd', units: LEN, value: 15 },
    th: { label: 'Angle between force and motion', sym: 'θ', units: [{ id: '°', f: Math.PI / 180 }], value: 30, check: 'any' },
    P: { label: 'Power', sym: 'P', units: POWER, value: 500 },
    t: { label: 'Time', sym: 't', units: TIME, value: 12 },
    v: { label: 'Speed', sym: 'v', units: SPEED, unit: 'km/h', value: 90 },
  },
  modes: [
    { id: 'W', label: 'Work and power from a force', needs: ['F', 'd', 'th', 't'], formula: 'W = F × d × cos θ,  P = W ÷ t', calc: (v) => {
      const c = Math.cos(v.th);
      const W = v.F * v.d * (Math.abs(c) < 1e-12 ? 0 : c);
      return { W, P: W / v.t };
    } },
    { id: 'P', label: 'Power from work and time', needs: ['W', 't'], formula: 'P = W ÷ t', calc: (v) => ({ P: v.W / v.t }) },
    { id: 'Pv', label: 'Power from force and speed', needs: ['F', 'v'], formula: 'P = F × v', calc: (v) => ({ P: v.F * v.v }) },
    { id: 'W2', label: 'Work from power and time', needs: ['P', 't'], formula: 'W = P × t', calc: (v) => ({ W: v.P * v.t }) },
    { id: 't', label: 'Time from work and power', needs: ['W', 'P'], formula: 't = W ÷ P', calc: (v) => ({ t: v.W / v.P }) },
  ],
  note: (v, m) => (m.id === 'W' && v.W < 0 ? 'Negative work: the force acts against the motion and takes energy out of the object.' : m.id === 'W' && v.W === 0 ? 'A force at 90° to the motion does no work.' : undefined),
});

// ---------------------------------------------------------------------------
type Suvat = { u: number; v: number; a: number; s: number; t: number };
/** Treat rounding noise around zero (at the very top of a throw, for example) as exactly zero. */
const snap = (x: number, scale: number) => (Math.abs(x) <= 1e-12 * scale ? 0 : x);
function solveSuvat(k: Partial<Suvat>): Suvat[] {
  const { u, v, a, s, t } = k;
  const has = (...x: (keyof Suvat)[]) => x.every((n) => k[n] !== undefined);
  const out: Suvat[] = [];
  const add = (r: Suvat) => {
    if (Object.values(r).every(Number.isFinite) && r.t >= -1e-9 && !out.some((o) => Math.abs(o.t - r.t) < 1e-9 && Math.abs(o.v - r.v) < 1e-9 && Math.abs(o.u - r.u) < 1e-9)) out.push(r);
  };
  if (has('u', 'v', 'a')) {
    if (a === 0) throw new Error(u === v ? 'With zero acceleration, distance and time can be anything. Give s or t instead.' : 'Velocity cannot change when acceleration is zero.');
    const T = (v! - u!) / a!;
    add({ u: u!, v: v!, a: a!, t: T, s: ((u! + v!) / 2) * T });
  } else if (has('u', 'v', 's')) {
    if (u! + v! === 0) throw new Error(s === 0 ? 'Not enough information: the object returns to its start, so time can be anything. Give t or a instead.' : 'u and v cancel out, so the displacement would have to be zero.');
    const T = (2 * s!) / (u! + v!);
    if (T === 0) throw new Error('Displacement is zero, so no time passes. Give a or t instead.');
    add({ u: u!, v: v!, s: s!, t: T, a: (v! - u!) / T });
  } else if (has('u', 'v', 't')) {
    if (t === 0) throw new Error('Time must be greater than zero.');
    add({ u: u!, v: v!, t: t!, a: (v! - u!) / t!, s: ((u! + v!) / 2) * t! });
  } else if (has('u', 'a', 's')) {
    if (a === 0) {
      if (u === 0) throw new Error('The object never moves: both u and a are zero.');
      add({ u: u!, v: u!, a: 0, s: s!, t: s! / u! });
    } else {
      const v2 = snap(u! ** 2 + 2 * a! * s!, u! ** 2);
      if (v2 < 0) throw new Error('The object never reaches that displacement with this acceleration.');
      for (const V of [Math.sqrt(v2), -Math.sqrt(v2)]) add({ u: u!, v: V, a: a!, s: s!, t: (V - u!) / a! });
    }
  } else if (has('u', 'a', 't')) add({ u: u!, a: a!, t: t!, v: u! + a! * t!, s: u! * t! + 0.5 * a! * t! ** 2 });
  else if (has('u', 's', 't')) {
    if (t === 0) throw new Error('Time must be greater than zero.');
    const A = (2 * (s! - u! * t!)) / t! ** 2;
    add({ u: u!, s: s!, t: t!, a: A, v: u! + A * t! });
  } else if (has('v', 'a', 's')) {
    if (a === 0) {
      if (v === 0) throw new Error('The object never moves: both v and a are zero.');
      add({ u: v!, v: v!, a: 0, s: s!, t: s! / v! });
    } else {
      const u2 = snap(v! ** 2 - 2 * a! * s!, v! ** 2);
      if (u2 < 0) throw new Error('No starting velocity gives this combination.');
      for (const V of [Math.sqrt(u2), -Math.sqrt(u2)]) add({ u: V, v: v!, a: a!, s: s!, t: (v! - V) / a! });
    }
  } else if (has('v', 'a', 't')) add({ v: v!, a: a!, t: t!, u: v! - a! * t!, s: v! * t! - 0.5 * a! * t! ** 2 });
  else if (has('v', 's', 't')) {
    if (t === 0) throw new Error('Time must be greater than zero.');
    const V = (2 * s!) / t! - v!;
    add({ v: v!, s: s!, t: t!, u: V, a: (v! - V) / t! });
  } else {
    if (t === 0) throw new Error('Time must be greater than zero.');
    const V = (s! - 0.5 * a! * t! ** 2) / t!;
    add({ a: a!, s: s!, t: t!, u: V, v: V + a! * t! });
  }
  if (!out.length) throw new Error('These values would need a negative time. Check the signs of your inputs.');
  return out.sort((x, y) => x.t - y.t);
}
const SUVAT_LABEL: Record<keyof Suvat, [string, string]> = {
  s: ['Displacement s', 'm'], u: ['Initial velocity u', 'm/s'], v: ['Final velocity v', 'm/s'], a: ['Acceleration a', 'm/s²'], t: ['Time t', 's'],
};
/** Equations that contain each pair of (missing) quantities when the other three are known. */
const SUVAT_EQ: Record<string, string> = {
  uv: 's = ut + ½at² gives u, then v = u + at',
  ua: 's = ½(u + v)t gives u, then a = (v − u) ÷ t', us: 'u = v − at and s = vt − ½at²', ut: 'v² = u² + 2as gives u, then t = (v − u) ÷ a',
  va: 's = ut + ½at² gives a, then v = u + at', vs: 'v = u + at and s = ut + ½at²', vt: 'v² = u² + 2as gives v, then t = (v − u) ÷ a',
  as: 'a = (v − u) ÷ t and s = ½(u + v)t', at: 't = 2s ÷ (u + v), then a = (v − u) ÷ t', st: 't = (v − u) ÷ a and s = ½(u + v)t',
};
const kinematics = calcTool({
  formTitle: 'Fill in any three',
  fields: [
    { key: 's', label: 'Displacement s (m)', type: 'number', placeholder: 'unknown' },
    { key: 'u', label: 'Initial velocity u (m/s)', type: 'number', default: 5, placeholder: 'unknown' },
    { key: 'v', label: 'Final velocity v (m/s)', type: 'number', placeholder: 'unknown' },
    { key: 'a', label: 'Acceleration a (m/s²)', type: 'number', default: 2, placeholder: 'unknown' },
    { key: 't', label: 'Time t (s)', type: 'number', default: 6, min: 0, placeholder: 'unknown', hint: 'Leave exactly two boxes empty. They are the ones being solved.' },
  ],
  compute: (vals) => {
    const keys = ['u', 'v', 'a', 's', 't'] as (keyof Suvat)[];
    const known = keys.filter((k) => Number.isFinite(vals[k]));
    if (known.length < 3) return { error: `Enter ${3 - known.length} more value${known.length === 2 ? '' : 's'}. Three known values are needed.` };
    if (known.length > 3) return { error: `Clear ${known.length - 3} box${known.length === 4 ? '' : 'es'}: exactly three values should be filled in.` };
    if (Number.isFinite(vals.t) && vals.t < 0) return { error: 'Time cannot be negative.' };
    const sols = solveSuvat(Object.fromEntries(known.map((k) => [k, vals[k]])));
    const missing = keys.filter((k) => !known.includes(k));
    const r = sols[sols.length - 1]; // the longer motion passes through both solutions
    return {
      results: sols.flatMap((x, i) =>
        missing.map((k) => ({ label: SUVAT_LABEL[k][0] + (sols.length > 1 ? ` (solution ${i + 1})` : ''), value: `${sig(Object.is(x[k], -0) ? 0 : x[k])} ${SUVAT_LABEL[k][1]}`, big: i === 0 })),
      ),
      note: `Method: ${SUVAT_EQ[missing.join('')]}.${sols.length > 1 ? missing.includes('u') ? ' Two starting velocities fit the numbers; the graph and table show solution 2.' : ' Two times satisfy the numbers: the object passes the same point twice.' : ''} Valid only for constant acceleration in a straight line.`,
      element: r.t > 0 ? linePlot(sample((t) => r.u * t + 0.5 * r.a * t * t, 0, r.t), { title: 'Displacement over time', x: 'time (s)', y: 's (m)', marker: [r.t, r.s] }) : undefined,
      table: r.t > 0 ? {
        title: 'Motion over time', csvName: 'kinematics.csv', headers: ['Time (s)', 'Velocity (m/s)', 'Displacement (m)'],
        rows: Array.from({ length: 11 }, (_, i) => { const t = (r.t * i) / 10; return [sig(t, 5), sig(r.u + r.a * t, 5), sig(r.u * t + 0.5 * r.a * t * t, 5)]; }),
      } : undefined,
    };
  },
});

const freeFall = solverTool({
  q: {
    h: { label: 'Drop height', sym: 'h', units: LEN, value: 100 },
    t: { label: 'Fall time', sym: 't', units: TIME, value: 3 },
    v: { label: 'Impact speed', sym: 'v', units: SPEED, unit: 'm/s', value: 30 },
    v0: { label: 'Initial downward speed', sym: 'v₀', units: SPEED, value: 0, check: 'nonneg' },
    g,
  },
  modes: [
    { id: 'h', label: 'I know the height', needs: ['h', 'v0', 'g'], formula: 't = (√(v₀² + 2gh) − v₀) ÷ g', calc: (v) => {
      const V = Math.sqrt(v.v0 ** 2 + 2 * v.g * v.h);
      return { t: (V - v.v0) / v.g, v: V };
    } },
    { id: 't', label: 'I know the fall time', needs: ['t', 'v0', 'g'], formula: 'h = v₀t + ½gt²', calc: (v) => ({ h: v.v0 * v.t + 0.5 * v.g * v.t ** 2, v: v.v0 + v.g * v.t }) },
    { id: 'v', label: 'I know the impact speed', needs: ['v', 'v0', 'g'], formula: 'h = (v² − v₀²) ÷ 2g', calc: (v) => {
      if (v.v <= v.v0) throw new Error('Impact speed must be greater than the initial speed.');
      return { h: (v.v ** 2 - v.v0 ** 2) / (2 * v.g), t: (v.v - v.v0) / v.g };
    } },
  ],
  modeLabel: 'What do you know?',
  note: (v) => `Impact at ${sig(v.v * 3.6, 4)} km/h, ignoring air resistance. A skydiver in air stops accelerating at roughly 200 km/h, so real falls from great heights are slower.`,
  element: (v) => linePlot(sample((t) => v.h - v.v0 * t - 0.5 * v.g * t * t, 0, v.t), { title: 'Height above ground', x: 'time (s)', y: 'height (m)' }),
});

const pendulum = solverTool({
  q: {
    L: { label: 'Length', sym: 'L', units: LEN, value: 1 },
    T: { label: 'Period', sym: 'T', units: TIME, value: 2 },
    g,
    th: { label: 'Swing angle from vertical', sym: 'θ', units: [{ id: '°', f: Math.PI / 180 }], value: 10 },
    Tx: { label: 'Period with angle correction', sym: 'Tθ', units: TIME, value: 1 },
    f: { label: 'Frequency', sym: 'f', units: FREQ, value: 1 },
    v: { label: 'Speed at the lowest point', sym: 'v', units: SPEED, value: 1 },
  },
  modes: [
    { id: 'T', label: 'Period', needs: ['L', 'g', 'th'], formula: 'T = 2π√(L ÷ g)', calc: (v) => {
      if (v.th >= Math.PI - 1e-6) throw new Error('The swing angle must be below 180°.');
      const T = 2 * Math.PI * Math.sqrt(v.L / v.g);
      // Exact period: T = T0 / AGM(1, cos(θ/2)).
      let a = 1;
      let b = Math.cos(v.th / 2);
      for (let i = 0; i < 40 && Math.abs(a - b) > 1e-15; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
      return { T, Tx: T / a, f: a / T, v: Math.sqrt(2 * v.g * v.L * (1 - Math.cos(v.th))) };
    } },
    { id: 'L', label: 'Length', needs: ['T', 'g'], formula: 'L = g × (T ÷ 2π)²', calc: (v) => ({ L: v.g * (v.T / (2 * Math.PI)) ** 2, f: 1 / v.T }) },
    { id: 'g', label: 'Gravity', needs: ['L', 'T'], formula: 'g = 4π²L ÷ T²', calc: (v) => ({ g: (4 * Math.PI ** 2 * v.L) / v.T ** 2, f: 1 / v.T }) },
  ],
  note: (_v, m) => (m.id === 'T' ? 'The headline value uses the small-angle formula. The corrected period is exact for any angle below 180°. Mass does not matter.' : 'Small-angle formula, accurate to about 0.2% for swings up to 10°.'),
});

const pressure = solverTool({
  q: {
    P: { label: 'Pressure', sym: 'P', units: PRESSURE, unit: 'kPa', value: 200 },
    F: { label: 'Force', sym: 'F', units: FORCE, value: 700 },
    A: { label: 'Area', sym: 'A', units: AREA, unit: 'cm²', value: 250 },
    d: { label: 'Liquid density', sym: 'ρ', units: DENSITY, value: 1025, presets: [['Fresh water 1000', 1000], ['Sea water 1025', 1025], ['Petrol 745', 745], ['Olive oil 915', 915], ['Mercury 13595', 13595]] },
    h: { label: 'Depth', sym: 'h', units: LEN, value: 20 },
    g,
    abs: { label: 'Absolute pressure (with 1 atm above)', sym: 'Pₐ', units: PRESSURE, unit: 'kPa', value: 1 },
  },
  modes: [
    { id: 'P', label: 'Pressure from force and area', needs: ['F', 'A'], formula: 'P = F ÷ A', calc: (v) => ({ P: v.F / v.A }) },
    { id: 'F', label: 'Force', needs: ['P', 'A'], formula: 'F = P × A', calc: (v) => ({ F: v.P * v.A }) },
    { id: 'A', label: 'Area', needs: ['P', 'F'], formula: 'A = F ÷ P', calc: (v) => ({ A: v.F / v.P }) },
    { id: 'H', label: 'Pressure at a depth', needs: ['d', 'h', 'g'], formula: 'P = ρ × g × h', calc: (v) => ({ P: v.d * v.g * v.h, abs: v.d * v.g * v.h + 101325 }) },
    { id: 'D', label: 'Depth from liquid pressure', needs: ['P', 'd', 'g'], formula: 'h = P ÷ (ρ × g)', calc: (v) => ({ h: v.P / (v.d * v.g) }) },
  ],
  note: (v) => (v.P ? `${sig(v.P / 101325, 4)} times normal atmospheric pressure.` : undefined),
});

const specificHeat = solverTool({
  q: {
    Q: { label: 'Heat energy', sym: 'Q', units: ENERGY, unit: 'kJ', value: 100, check: 'any' },
    m: { label: 'Mass', sym: 'm', units: MASS, value: 1 },
    c: {
      label: 'Specific heat capacity', sym: 'c', units: [{ id: 'J/(kg·K)', f: 1 }, { id: 'kJ/(kg·K)', f: 1000 }, { id: 'cal/(g·°C)', f: 4184 }, { id: 'BTU/(lb·°F)', f: 4186.8 }], value: 4184,
      presets: [['Water 4184', 4184], ['Ice (−10 °C) 2050', 2050], ['Steam (100 °C) 2080', 2080], ['Aluminium 897', 897], ['Iron 449', 449], ['Copper 385', 385], ['Lead 129', 129], ['Gold 129', 129], ['Air 1005', 1005], ['Ethanol 2440', 2440], ['Glass 840', 840]],
    },
    dT: { label: 'Temperature change', sym: 'ΔT', units: DTEMP, value: 80, check: 'any' },
    m2: { label: 'Mass of water', sym: 'm₂', units: MASS, value: 0.5 },
    T1: { label: 'Object temperature', sym: 'T₁', units: TEMP, unit: '°C', value: 90 },
    T2: { label: 'Water temperature', sym: 'T₂', units: TEMP, unit: '°C', value: 20 },
    Tf: { label: 'Final temperature', sym: 'T', units: TEMP, unit: '°C', value: 20 },
  },
  modes: [
    { id: 'Q', label: 'Heat energy', needs: ['m', 'c', 'dT'], formula: 'Q = m × c × ΔT', calc: (v) => ({ Q: v.m * v.c * v.dT }) },
    { id: 'dT', label: 'Temperature change', needs: ['Q', 'm', 'c'], formula: 'ΔT = Q ÷ (m × c)', calc: (v) => ({ dT: v.Q / (v.m * v.c) }) },
    { id: 'c', label: 'Specific heat capacity', needs: ['Q', 'm', 'dT'], formula: 'c = Q ÷ (m × ΔT)', calc: (v) => {
      if (v.Q / v.dT <= 0 || v.dT === 0) throw new Error('Heat and temperature change must have the same sign and not be zero.');
      return { c: v.Q / (v.m * v.dT) };
    } },
    { id: 'm', label: 'Mass', needs: ['Q', 'c', 'dT'], formula: 'm = Q ÷ (c × ΔT)', calc: (v) => {
      if (v.Q / v.dT <= 0 || v.dT === 0) throw new Error('Heat and temperature change must have the same sign and not be zero.');
      return { m: v.Q / (v.c * v.dT) };
    } },
    { id: 'mix', label: 'Final temperature in water', needs: ['m', 'c', 'T1', 'm2', 'T2'], formula: 'T = (m c T₁ + m₂ c₂ T₂) ÷ (m c + m₂ c₂)', calc: (v) => {
      const a = v.m * v.c;
      const b = v.m2 * 4184;
      return { Tf: (a * v.T1 + b * v.T2) / (a + b) };
    } },
  ],
  note: (v, m) => (m.id === 'mix' ? 'Assumes no heat escapes and nothing melts, boils or freezes. Water is taken as 4184 J/(kg·K).' : v.Q ? 'Valid while the substance does not change state. Melting and boiling need extra latent heat.' : undefined),
});

const coulomb = solverTool({
  q: {
    F: { label: 'Force', sym: 'F', units: FORCE, value: 0.5, check: 'any' },
    q1: { label: 'Charge 1', sym: 'q₁', units: CHARGE, unit: 'µC', value: 2, check: 'any' },
    q2: { label: 'Charge 2', sym: 'q₂', units: CHARGE, unit: 'µC', value: -3, check: 'any' },
    r: { label: 'Distance', sym: 'r', units: LEN, unit: 'cm', value: 30 },
    er: { label: 'Relative permittivity', sym: 'εᵣ', units: ONE, value: 1, presets: [['Vacuum 1', 1], ['Air 1.0006', 1.0006], ['Glass 5', 5], ['Water (20 °C) 80.1', 80.1]] },
    U: { label: 'Potential energy', sym: 'U', units: ENERGY, value: 1 },
    E: { label: 'Field of q₁ at that distance', sym: 'E', units: [{ id: 'V/m', f: 1 }, { id: 'kV/m', f: 1000 }], value: 1 },
  },
  modes: [
    { id: 'F', label: 'Force', needs: ['q1', 'q2', 'r', 'er'], formula: 'F = k × q₁ × q₂ ÷ (εᵣ r²)', calc: (v) => {
      const k = KE / v.er;
      return { F: (k * v.q1 * v.q2) / v.r ** 2, U: (k * v.q1 * v.q2) / v.r, E: (k * v.q1) / v.r ** 2 };
    } },
    { id: 'r', label: 'Distance', needs: ['F', 'q1', 'q2', 'er'], formula: 'r = √(k |q₁ q₂| ÷ (εᵣ |F|))', calc: (v) => {
      if (v.F === 0 || v.q1 * v.q2 === 0) throw new Error('Force and both charges must not be zero.');
      return { r: Math.sqrt((KE * Math.abs(v.q1 * v.q2)) / (v.er * Math.abs(v.F))) };
    } },
    { id: 'q2', label: 'Charge 2', needs: ['F', 'q1', 'r', 'er'], formula: 'q₂ = F εᵣ r² ÷ (k q₁)', calc: (v) => {
      if (v.q1 === 0) throw new Error('Charge 1 must not be zero.');
      return { q2: (v.F * v.er * v.r ** 2) / (KE * v.q1) };
    } },
  ],
  note: (v, m) => {
    const s = m.id === 'q2' ? v.F : v.q1 * v.q2;
    return `${s < 0 ? 'Negative force: the charges attract each other.' : s > 0 ? 'Positive force: the charges repel each other.' : 'No force: at least one charge is zero.'} k = 1 ÷ (4πε₀) = ${sig(1 / (4 * Math.PI * EPS0), 7)} N·m²/C².`;
  },
});

const gravity = solverTool({
  q: {
    F: { label: 'Gravitational force', sym: 'F', units: FORCE, value: 700 },
    m1: { label: 'Mass 1', sym: 'm₁', units: BIGMASS, unit: 'Earth masses', value: 1, presets: [['Earth', 5.9722e24], ['Moon', 7.346e22], ['Mars', 6.417e23], ['Jupiter', 1.898e27], ['Sun', 1.98841e30]] },
    m2: { label: 'Mass 2', sym: 'm₂', units: BIGMASS, value: 70 },
    r: { label: 'Distance between centres', sym: 'r', units: BIGLEN, unit: 'km', value: 6371 },
    a: { label: 'Field strength of mass 1 there', sym: 'g', units: ACC, value: 9.8 },
    v: { label: 'Circular orbit speed around mass 1', sym: 'v', units: SPEED, unit: 'km/s', value: 1 },
    T: { label: 'Orbit period', sym: 'T', units: TIME, unit: 'h', value: 1 },
  },
  modes: [
    { id: 'F', label: 'Force between two masses', needs: ['m1', 'm2', 'r'], formula: 'F = G × m₁ × m₂ ÷ r²', calc: (v) => ({ F: (G * v.m1 * v.m2) / v.r ** 2, a: (G * v.m1) / v.r ** 2 }) },
    { id: 'a', label: 'Surface gravity / field strength', needs: ['m1', 'r'], formula: 'g = G × m₁ ÷ r²', calc: (v) => ({ a: (G * v.m1) / v.r ** 2 }) },
    { id: 'r', label: 'Distance', needs: ['F', 'm1', 'm2'], formula: 'r = √(G × m₁ × m₂ ÷ F)', calc: (v) => ({ r: Math.sqrt((G * v.m1 * v.m2) / v.F) }) },
    { id: 'm1', label: 'Mass 1', needs: ['F', 'm2', 'r'], formula: 'm₁ = F × r² ÷ (G × m₂)', calc: (v) => ({ m1: (v.F * v.r ** 2) / (G * v.m2) }) },
    { id: 'v', label: 'Circular orbit', needs: ['m1', 'r'], formula: 'v = √(G × m₁ ÷ r),  T = 2πr ÷ v', calc: (v) => {
      const s = Math.sqrt((G * v.m1) / v.r);
      return { v: s, T: (2 * Math.PI * v.r) / s };
    } },
  ],
  note: () => 'G = 6.67430 × 10⁻¹¹ m³ kg⁻¹ s⁻² (CODATA 2022). Distance is measured between the centres, not the surfaces.',
});

const escape = solverTool({
  q: {
    v: { label: 'Escape velocity', sym: 'vₑ', units: SPEED, unit: 'km/s', value: 11.2 },
    M: { label: 'Mass of the body', sym: 'M', units: BIGMASS, unit: 'Earth masses', value: 1, presets: [['Mercury', 3.301e23], ['Venus', 4.8673e24], ['Earth', 5.9722e24], ['Moon', 7.346e22], ['Mars', 6.417e23], ['Jupiter', 1.89813e27], ['Saturn', 5.6832e26], ['Uranus', 8.6811e25], ['Neptune', 1.02409e26], ['Sun', 1.98841e30]] },
    r: { label: 'Distance from its centre', sym: 'r', units: BIGLEN, unit: 'km', value: 6371, presets: [['Mercury 2439.7 km', 2439700], ['Venus 6051.8 km', 6051800], ['Earth 6371 km', 6371000], ['Moon 1737.4 km', 1737400], ['Mars 3389.5 km', 3389500], ['Jupiter 69911 km', 69911000], ['Saturn 58232 km', 58232000], ['Uranus 25362 km', 25362000], ['Neptune 24622 km', 24622000], ['Sun 695700 km', 695700000]] },
    o: { label: 'Circular orbit speed there', sym: 'v', units: SPEED, unit: 'km/s', value: 1 },
    a: { label: 'Gravity there', sym: 'g', units: ACC, value: 1 },
    rs: { label: 'Schwarzschild radius', sym: 'rₛ', units: LEN, value: 1 },
  },
  modes: [
    { id: 'v', label: 'Escape velocity', needs: ['M', 'r'], formula: 'vₑ = √(2 × G × M ÷ r)', calc: (v) => ({ v: Math.sqrt((2 * G * v.M) / v.r), o: Math.sqrt((G * v.M) / v.r), a: (G * v.M) / v.r ** 2, rs: (2 * G * v.M) / C ** 2 }) },
    { id: 'M', label: 'Mass of the body', needs: ['v', 'r'], formula: 'M = vₑ² × r ÷ (2 × G)', calc: (v) => ({ M: (v.v ** 2 * v.r) / (2 * G) }) },
    { id: 'r', label: 'Distance from centre', needs: ['v', 'M'], formula: 'r = 2 × G × M ÷ vₑ²', calc: (v) => ({ r: (2 * G * v.M) / v.v ** 2 }) },
  ],
  note: (v) => (v.v >= C ? 'The speed is at or above the speed of light: nothing could escape from here. This is at or inside a black hole’s event horizon.' : 'Pick the same body for mass and distance to get its surface escape velocity. Air resistance is ignored.'),
});

const wave = solverTool({
  q: {
    v: { label: 'Wave speed', sym: 'v', units: SPEED, value: 343, presets: [['Sound in air (20 °C) 343 m/s', 343], ['Sound in water 1482 m/s', 1482], ['Sound in steel 5960 m/s', 5960], ['Light in vacuum', C], ['Light in water', C / 1.333], ['Light in glass (n = 1.5)', C / 1.5]] },
    f: { label: 'Frequency', sym: 'f', units: FREQ, value: 440 },
    l: { label: 'Wavelength', sym: 'λ', units: LEN, value: 0.78 },
    T: { label: 'Period', sym: 'T', units: [{ id: 'ms', f: 1e-3 }, { id: 's', f: 1 }, { id: 'µs', f: 1e-6 }, { id: 'ns', f: 1e-9 }], value: 1 },
    w: { label: 'Angular frequency', sym: 'ω', units: [{ id: 'rad/s', f: 1 }], value: 1 },
    k: { label: 'Wave number', sym: 'k', units: [{ id: 'rad/m', f: 1 }], value: 1 },
  },
  modes: [
    { id: 'l', label: 'Wavelength', needs: ['v', 'f'], formula: 'λ = v ÷ f', calc: (v) => ({ l: v.v / v.f, T: 1 / v.f, w: 2 * Math.PI * v.f, k: (2 * Math.PI * v.f) / v.v }) },
    { id: 'f', label: 'Frequency', needs: ['v', 'l'], formula: 'f = v ÷ λ', calc: (v) => ({ f: v.v / v.l, T: v.l / v.v, w: (2 * Math.PI * v.v) / v.l, k: (2 * Math.PI) / v.l }) },
    { id: 'v', label: 'Wave speed', needs: ['f', 'l'], formula: 'v = f × λ', calc: (v) => ({ v: v.f * v.l, T: 1 / v.f, w: 2 * Math.PI * v.f, k: (2 * Math.PI) / v.l }) },
  ],
  note: (v) => {
    if (v.v > C * 1.000001) return 'This speed is faster than light in vacuum. Check the units of your inputs.';
    if (v.v < 1e8) return undefined;
    const nm = (C / v.f) * 1e9;
    const band = nm < 0.01 ? 'gamma rays' : nm < 10 ? 'X-rays' : nm < 380 ? 'ultraviolet' : nm < 750 ? 'visible light' : nm < 1e6 ? 'infrared' : nm < 1e9 ? 'microwaves' : 'radio waves';
    return `As an electromagnetic wave this is in the ${band} range, with a photon energy of ${sig((6.62607015e-34 * v.f) / 1.602176634e-19, 4)} eV.`;
  },
});

const signedLen: Partial<Quantity> = { units: LEN, unit: 'cm', check: 'any' };
const lens = solverTool({
  q: {
    f: { label: 'Focal length', sym: 'f', value: 10, hint: 'Positive for converging (convex), negative for diverging (concave) lenses.', ...signedLen } as Quantity,
    o: { label: 'Object distance', sym: 'dₒ', units: LEN, unit: 'cm', value: 30 },
    i: { label: 'Image distance', sym: 'dᵢ', value: 15, hint: 'Negative for a virtual image on the object side.', ...signedLen } as Quantity,
    ho: { label: 'Object height', sym: 'hₒ', units: LEN, unit: 'cm', value: 4 },
    hi: { label: 'Image height', sym: 'hᵢ', units: LEN, unit: 'cm', value: 1 },
    M: { label: 'Magnification', sym: 'M', units: [{ id: '×', f: 1 }], value: 1 },
    P: { label: 'Lens power', sym: 'P', units: [{ id: 'dioptres', f: 1 }], value: 1 },
  },
  modes: [
    { id: 'i', label: 'Image distance', needs: ['f', 'o', 'ho'], formula: '1 ÷ dᵢ = 1 ÷ f − 1 ÷ dₒ', calc: (v) => {
      if (v.f === 0) throw new Error('Focal length must not be zero.');
      if (Math.abs(v.o - v.f) < 1e-12 * v.o) throw new Error('The object is exactly at the focal point, so the image forms at infinity.');
      const i = (v.f * v.o) / (v.o - v.f);
      return { i, M: -i / v.o, hi: (-i / v.o) * v.ho, P: 1 / v.f };
    } },
    { id: 'f', label: 'Focal length', needs: ['o', 'i', 'ho'], formula: '1 ÷ f = 1 ÷ dₒ + 1 ÷ dᵢ', calc: (v) => {
      if (v.i === 0) throw new Error('Image distance must not be zero.');
      if (v.o + v.i === 0) throw new Error('Object and image at the same place means a flat plate with no focal length.');
      const f = (v.o * v.i) / (v.o + v.i);
      return { f, M: -v.i / v.o, hi: (-v.i / v.o) * v.ho, P: 1 / f };
    } },
    { id: 'o', label: 'Object distance', needs: ['f', 'i', 'ho'], formula: '1 ÷ dₒ = 1 ÷ f − 1 ÷ dᵢ', calc: (v) => {
      if (v.f === 0 || v.i === 0) throw new Error('Distances must not be zero.');
      if (v.i === v.f) throw new Error('An image at the focal point means the object is infinitely far away.');
      const o = (v.f * v.i) / (v.i - v.f);
      if (o <= 0) throw new Error('No real object position gives this image. Check the signs.');
      return { o, M: -v.i / o, hi: (-v.i / o) * v.ho, P: 1 / v.f };
    } },
  ],
  note: (v) => {
    const m = -v.i / v.o;
    return `The image is ${v.i > 0 ? 'real and inverted, on the far side of the lens' : 'virtual and upright, on the same side as the object'}, and ${Math.abs(Math.abs(m) - 1) < 1e-6 ? 'the same size as the object' : Math.abs(m) > 1 ? 'larger than the object' : 'smaller than the object'}. Uses the convention where real distances are positive. The same formula works for curved mirrors.`;
  },
});

const gas = solverTool({
  q: {
    P: { label: 'Pressure', sym: 'P', units: PRESSURE, unit: 'atm', value: 1 },
    V: { label: 'Volume', sym: 'V', units: VOLUME, unit: 'L', value: 22.4 },
    n: { label: 'Amount of gas', sym: 'n', units: MOL, value: 1 },
    T: { label: 'Temperature', sym: 'T', units: TEMP, unit: '°C', value: 0 },
    P2: { label: 'Final pressure', sym: 'P₂', units: PRESSURE, unit: 'atm', value: 2 },
    V2: { label: 'Final volume', sym: 'V₂', units: VOLUME, unit: 'L', value: 10 },
    T2: { label: 'Final temperature', sym: 'T₂', units: TEMP, unit: '°C', value: 100 },
  },
  modes: [
    { id: 'P', label: 'Pressure', needs: ['n', 'V', 'T'], formula: 'P = nRT ÷ V', calc: (v) => ({ P: (v.n * R * v.T) / v.V }) },
    { id: 'V', label: 'Volume', needs: ['n', 'P', 'T'], formula: 'V = nRT ÷ P', calc: (v) => ({ V: (v.n * R * v.T) / v.P }) },
    { id: 'n', label: 'Amount (moles)', needs: ['P', 'V', 'T'], formula: 'n = PV ÷ RT', calc: (v) => ({ n: (v.P * v.V) / (R * v.T) }) },
    { id: 'T', label: 'Temperature', needs: ['P', 'V', 'n'], formula: 'T = PV ÷ nR', calc: (v) => ({ T: (v.P * v.V) / (v.n * R) }) },
    { id: 'P2', label: 'Combined law: final pressure', needs: ['P', 'V', 'T', 'V2', 'T2'], formula: 'P₂ = P₁V₁T₂ ÷ (T₁V₂)', calc: (v) => ({ P2: (v.P * v.V * v.T2) / (v.T * v.V2) }) },
    { id: 'V2', label: 'Combined law: final volume', needs: ['P', 'V', 'T', 'P2', 'T2'], formula: 'V₂ = P₁V₁T₂ ÷ (T₁P₂)', calc: (v) => ({ V2: (v.P * v.V * v.T2) / (v.T * v.P2) }) },
    { id: 'T2', label: 'Combined law: final temperature', needs: ['P', 'V', 'T', 'P2', 'V2'], formula: 'T₂ = P₂V₂T₁ ÷ (P₁V₁)', calc: (v) => ({ T2: (v.P2 * v.V2 * v.T) / (v.P * v.V) }) },
  ],
  note: (v, m) => {
    const n = v.n ?? (v.P * v.V) / (R * v.T);
    return `${m.id.endsWith('2') ? 'Amount of gas stays constant. ' : ''}${sig(n, 4)} mol is about ${sig(n * 6.02214076e23, 4)} molecules. R = 8.314462618 J/(mol·K). Temperatures are converted to kelvin first.`;
  },
});

// ---------------------------------------------------------------------------
const HALF: [string, number, string][] = [
  ['Carbon-14', 5700, 'yr'], ['Iodine-131', 8.0252, 'd'], ['Technetium-99m', 6.0072, 'h'], ['Caesium-137', 30.08, 'yr'], ['Cobalt-60', 5.2711, 'yr'],
  ['Radon-222', 3.8235, 'd'], ['Uranium-238', 4.468e9, 'yr'], ['Uranium-235', 7.04e8, 'yr'], ['Potassium-40', 1.248e9, 'yr'], ['Tritium (hydrogen-3)', 12.32, 'yr'], ['Plutonium-239', 24110, 'yr'], ['Fluorine-18', 109.77, 'min'],
];
const HU: Record<string, number> = { s: 1, min: 60, h: 3600, d: 86400, yr: 31557600 };
const TU = [{ value: 's', label: 'seconds' }, { value: 'min', label: 'minutes' }, { value: 'h', label: 'hours' }, { value: 'd', label: 'days' }, { value: 'yr', label: 'years' }];
const custom = (v: any) => v.iso === '-1';
const halfLife = calcTool({
  fields: [
    { key: 'mode', label: 'Solve for', type: 'select', default: 'N', options: [{ value: 'N', label: 'Amount remaining' }, { value: 't', label: 'Elapsed time (age)' }, { value: 'h', label: 'Half-life' }, { value: 'N0', label: 'Starting amount' }] },
    { key: 'iso', label: 'Substance', type: 'select', default: '0', options: [{ value: '-1', label: 'Custom half-life' }, ...HALF.map(([n, t, un], i) => ({ value: String(i), label: `${n} (${t >= 1e6 ? sig(t, 4) : t} ${un})` }))], showIf: (v) => v.mode !== 'h' },
    { key: 'half', label: 'Half-life', type: 'number', default: 8, min: 0, showIf: (v) => v.mode !== 'h' && custom(v) },
    { key: 'hu', label: 'Half-life unit', type: 'select', options: TU, default: 'yr', showIf: (v) => v.mode === 'h' || custom(v) },
    { key: 'N0', label: 'Starting amount', type: 'number', default: 100, min: 0, showIf: (v) => v.mode !== 'N0', hint: 'Any unit: grams, percent, becquerel, atoms.' },
    { key: 'N', label: 'Amount remaining', type: 'number', default: 25, min: 0, showIf: (v) => v.mode !== 'N' },
    { key: 't', label: 'Elapsed time', type: 'number', default: 11400, min: 0, showIf: (v) => v.mode !== 't' },
    { key: 'tu', label: 'Time unit', type: 'select', options: TU, default: 'yr' },
  ],
  compute: (v) => {
    const iso = custom(v) ? null : HALF[Number(v.iso)];
    const tu = HU[v.tu];
    const useN0 = () => need(v, 'N0', 'starting amount');
    const useN = () => need(v, 'N', 'amount remaining');
    const useT = () => need(v, 't', 'elapsed time', 'nonneg') * tu;
    let T = v.mode === 'h' ? NaN : iso ? iso[1] * HU[iso[2]] : need(v, 'half', 'half-life') * HU[v.hu];
    let N0: number;
    let N: number;
    let t: number;
    let head: { label: string; value: string };
    if (v.mode === 'N') {
      [N0, t] = [useN0(), useT()];
      N = N0 * 2 ** (-t / T);
      head = { label: 'Amount remaining', value: sig(N) };
    } else if (v.mode === 'N0') {
      [N, t] = [useN(), useT()];
      N0 = N * 2 ** (t / T);
      if (!Number.isFinite(N0)) throw new Error('Too many half-lives have passed to work back to a starting amount.');
      head = { label: 'Starting amount', value: sig(N0) };
    } else {
      [N0, N] = [useN0(), useN()];
      if (N >= N0) throw new Error('The remaining amount must be smaller than the starting amount.');
      const n = Math.log2(N0 / N);
      if (v.mode === 't') {
        t = n * T;
        head = { label: 'Elapsed time', value: `${sig(t / tu)} ${v.tu}` };
      } else {
        t = useT();
        if (t <= 0) throw new Error('Elapsed time must be greater than zero.');
        T = t / n;
        head = { label: 'Half-life', value: `${sig(T / HU[v.hu])} ${v.hu}` };
      }
    }
    const n = t / T;
    const lambda = Math.LN2 / T;
    const end = Math.max(t * 1.15, T * 3) / tu;
    return {
      results: [
        { ...head, big: true },
        { label: 'Half-lives passed', value: sig(n, 5) },
        { label: 'Fraction left', value: `${sig(100 * 2 ** -n, 5)}%` },
        { label: 'Decay constant λ', value: `${sig(lambda * tu, 5)} per ${v.tu}` },
        { label: 'Mean lifetime τ', value: `${sig(1 / lambda / tu, 5)} ${v.tu}` },
      ],
      note: 'N = N₀ × (½)^(t ÷ T½). The decay constant is λ = ln 2 ÷ T½.',
      element: linePlot(sample((x) => N0 * 2 ** ((-x * tu) / T), 0, end), { title: 'Decay curve', x: `time (${v.tu})`, y: 'amount', marker: [t / tu, N] }),
      table: {
        title: 'After each half-life', csvName: 'half-life.csv', headers: ['Half-lives', `Time (${v.tu})`, 'Amount left', 'Percent left'],
        rows: Array.from({ length: 11 }, (_, i) => [i, sig((i * T) / tu, 5), sig(N0 / 2 ** i, 5), `${sig(100 / 2 ** i, 4)}%`]),
      },
    };
  },
});

export default {
  'density-calculator': density,
  'force-calculator': force,
  'kinetic-energy': kinetic,
  'potential-energy': potential,
  'momentum-calculator': momentumBase,
  'work-power-calculator': workPower,
  'kinematics-calculator': kinematics,
  'free-fall-calculator': freeFall,
  'pendulum-calculator': pendulum,
  'pressure-calculator': pressure,
  'specific-heat': specificHeat,
  'coulombs-law': coulomb,
  'gravity-calculator': gravity,
  'escape-velocity': escape,
  'wave-calculator': wave,
  'lens-formula': lens,
  'ideal-gas-law': gas,
  'half-life-calculator': halfLife,
} satisfies Record<string, ToolMount>;
