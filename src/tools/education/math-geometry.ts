import type { ToolMount } from '../types';
import { type CalcResult, type OptionSpec } from '../../lib/factories';
import { h, stack, panel, row, statGrid, segmented, range, table, button, type Stat } from '../../lib/ui';
import { calcTool, num, need, clean, steps, wrap, svg, svgRoot, svgButtons, text, createPlot, Frac, fracText, bgcd, babs, minus, type Step } from './_math-core';

const RAD = Math.PI / 180;
const n6 = (x: number) => num(clean(x), 8);
type P = [number, number];

// ================================================================ drawing helpers
interface Label { t: string; x: number; y: number }
/** Fit a drawing given in maths coordinates (y up) into a labelled SVG. */
function figure(o: { pts?: P[]; paths?: (X: (x: number) => number, Y: (y: number) => number, k: number) => SVGElement[]; box: [number, number, number, number]; labels?: Label[]; name: string; mx?: number }): HTMLElement {
  const W = 420, H = 280, m = 46;
  const [x0, y0, x1, y1] = o.box;
  const k = Math.min((W - 2 * (o.mx ?? m)) / Math.max(1e-9, x1 - x0), (H - 2 * m) / Math.max(1e-9, y1 - y0));
  const ox = (W - k * (x1 - x0)) / 2, oy = (H - k * (y1 - y0)) / 2;
  const X = (x: number) => ox + (x - x0) * k, Y = (y: number) => H - oy - (y - y0) * k;
  const el = svgRoot(W, H, o.name,
    ...(o.pts ? [svg('polygon', { points: o.pts.map((p) => `${X(p[0])},${Y(p[1])}`).join(' '), fill: 'var(--accent-soft)', stroke: 'var(--accent)', 'stroke-width': 2.5, 'stroke-linejoin': 'round' })] : []),
    ...(o.paths ? o.paths(X, Y, k) : []),
    ...(o.labels ?? []).map((l) => text(X(l.x), Y(l.y), l.t, { 'font-size': 14, 'font-weight': 600, 'paint-order': 'stroke', stroke: 'var(--surface)', 'stroke-width': 4 })),
  );
  return h('div', { class: 'tk-col', style: 'gap:8px' }, el, row(svgButtons(() => el, o.name.toLowerCase().replace(/\W+/g, '-'))));
}
const FILL = { fill: 'var(--accent-soft)', stroke: 'var(--accent)', 'stroke-width': 2.5 };
const DASH = { stroke: 'var(--text-3)', 'stroke-width': 1.5, 'stroke-dasharray': '5 4', fill: 'none' };

// ================================================================ triangle
type Tri = { a: number; b: number; c: number; A: number; B: number; C: number };
const ang = (opp: number, x: number, y: number) => Math.acos(Math.max(-1, Math.min(1, (x * x + y * y - opp * opp) / (2 * x * y)))) / RAD;
/** Push labels apart vertically where their text would overlap (very thin triangles). */
function spread(ls: Label[], px: number): Label[] {
  for (let it = 0; it < 40; it++) {
    let moved = false;
    ls.forEach((p, i) => ls.slice(i + 1).forEach((q) => {
      const gapY = 17 - Math.abs(p.y - q.y) * px;
      if (gapY < 0.5 || Math.abs(p.x - q.x) * px > (p.t.length + q.t.length) * 3.9 + 4) return;
      const s = (p.y >= q.y ? 1 : -1) * (gapY / 2 / px);
      p.y += s; q.y -= s; moved = true;
    }));
    if (!moved) break;
  }
  return ls;
}
function triView(t: Tri, title: string): HTMLElement {
  const Cx = t.b * Math.cos(t.A * RAD), Cy = t.b * Math.sin(t.A * RAD);
  const pts: P[] = [[0, 0], [t.c, 0], [Cx, Cy]];
  const s = (t.a + t.b + t.c) / 2, area = (t.b * t.c * Math.sin(t.A * RAD)) / 2;
  const cen: P = [(t.c + Cx) / 3, Cy / 3];
  const size = Math.max(t.a, t.b, t.c);
  const x0 = Math.min(0, Cx), x1 = Math.max(t.c, Cx);
  const px = Math.min(272 / (x1 - x0), 188 / Cy); // the scale figure() will use, in pixels per unit
  /** Label moved `(dx, dy)` outwards far enough that its text box clears the point or line. */
  const out = (tx: string, x: number, y: number, dx: number, dy: number): Label => { const l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, d = (6 + Math.abs(ux) * tx.length * 3.9 + Math.abs(uy) * 9) / px; return { t: tx, x: x + ux * d, y: y + uy * d }; };
  const lab = (tx: string, x: number, y: number) => out(tx, x, y, x - cen[0], y - cen[1]);
  /** Label beside the middle of a side, on the outer side. */
  const edge = (tx: string, p: P, q: P): Label => { const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, nx = q[1] - p[1], ny = p[0] - q[0], s = nx * (mx - cen[0]) + ny * (my - cen[1]) < 0 ? -1 : 1; return out(tx, mx, my, nx * s, ny * s); };
  const mx = Math.max(t.A, t.B, t.C);
  const sides = Math.abs(t.a - t.b) < 1e-9 * size && Math.abs(t.b - t.c) < 1e-9 * size ? 'Equilateral' : [t.a - t.b, t.b - t.c, t.a - t.c].some((d) => Math.abs(d) < 1e-9 * size) ? 'Isosceles' : 'Scalene';
  return h('div', { class: 'tk-col' },
    title ? h('strong', null, title) : null,
    figure({ name: 'Triangle', mx: 74, pts, box: [x0, 0, x1, Cy], labels: spread([...(t.c * px < 90 ? [out(`A ${n1(t.A)}°`, 0, 0, -1, 0), out(`B ${n1(t.B)}°`, t.c, 0, 1, 0)] : [lab(`A ${n1(t.A)}°`, 0, 0), lab(`B ${n1(t.B)}°`, t.c, 0)]), lab(`C ${n1(t.C)}°`, Cx, Cy), edge(`c = ${num(t.c, 5)}`, pts[0], pts[1]), edge(`a = ${num(t.a, 5)}`, pts[1], pts[2]), edge(`b = ${num(t.b, 5)}`, pts[0], pts[2])], px) }),
    statGrid([
      { label: 'Side a', value: n6(t.a) }, { label: 'Side b', value: n6(t.b) }, { label: 'Side c', value: n6(t.c) },
      { label: 'Angle A', value: `${n6(t.A)}°` }, { label: 'Angle B', value: `${n6(t.B)}°` }, { label: 'Angle C', value: `${n6(t.C)}°` },
      { label: 'Area', value: n6(area) }, { label: 'Perimeter', value: n6(2 * s) },
      { label: 'Type', value: `${sides}, ${Math.abs(mx - 90) < 1e-7 ? 'right' : mx > 90 ? 'obtuse' : 'acute'}` },
    ]),
    table(['Property', 'a', 'b', 'c'], [
      ['Height onto the side', n6((2 * area) / t.a), n6((2 * area) / t.b), n6((2 * area) / t.c)],
      ['Median to the side', n6(Math.sqrt(2 * t.b ** 2 + 2 * t.c ** 2 - t.a ** 2) / 2), n6(Math.sqrt(2 * t.a ** 2 + 2 * t.c ** 2 - t.b ** 2) / 2), n6(Math.sqrt(2 * t.a ** 2 + 2 * t.b ** 2 - t.c ** 2) / 2)],
    ]),
    h('div', { class: 'tk-hint' }, `Inradius ${n6(area / s)}, circumradius ${n6((t.a * t.b * t.c) / (4 * area))}`),
  );
}
const n1 = (x: number) => num(Number(x.toFixed(1)));
const inM = (...m: string[]) => (v: any) => m.includes(v.mode);
const triangle = calcTool({
  formTitle: 'Known values',
  fields: [
    { key: 'mode', label: 'What do you know?', type: 'select', options: [{ value: 'SSS', label: 'SSS: three sides' }, { value: 'SAS', label: 'SAS: two sides and the angle between' }, { value: 'ASA', label: 'ASA: two angles and the side between' }, { value: 'AAS', label: 'AAS: two angles and another side' }, { value: 'SSA', label: 'SSA: two sides and a non-included angle' }], default: 'SSS' },
    { key: 'a', label: 'Side a (opposite A)', type: 'number', default: 7, min: 0, showIf: inM('SSS', 'AAS', 'SSA') },
    { key: 'b', label: 'Side b (opposite B)', type: 'number', default: 9, min: 0, showIf: inM('SSS', 'SAS', 'SSA') },
    { key: 'c', label: 'Side c (opposite C)', type: 'number', default: 11, min: 0, showIf: inM('SSS', 'SAS', 'ASA') },
    { key: 'A', label: 'Angle A (degrees)', type: 'number', default: 40, min: 0, max: 180, showIf: inM('SAS', 'ASA', 'AAS', 'SSA') },
    { key: 'B', label: 'Angle B (degrees)', type: 'number', default: 60, min: 0, max: 180, showIf: inM('ASA', 'AAS') },
  ],
  compute: (v): CalcResult => {
    const side = (k: string) => need(v[k], `side ${k}`, { positive: true });
    const angle = (k: string) => { const x = need(v[k], `angle ${k}`, { positive: true }); if (x >= 180) throw new Error(`Angle ${k} must be less than 180°.`); return x; };
    const sol: Tri[] = [], log: Step[] = [];
    const lawSin = (x: string, X: string, y: string, Y: string) => `${x}/sin ${X} = ${y}/sin ${Y}`;
    if (v.mode === 'SSS') {
      const a = side('a'), b = side('b'), c = side('c');
      if (a + b <= c || a + c <= b || b + c <= a) throw new Error('These sides cannot form a triangle: the two shorter sides together must be longer than the third.');
      const A = ang(a, b, c), B = ang(b, a, c);
      sol.push({ a, b, c, A, B, C: 180 - A - B });
      log.push(['Law of cosines for angle A', 'cos A = (b² + c² − a²) / (2bc)', `A = ${n6(A)}°`], ['Law of cosines for angle B', 'cos B = (a² + c² − b²) / (2ac)', `B = ${n6(B)}°`], ['The angles add up to 180°', `C = 180° − A − B = ${n6(180 - A - B)}°`]);
    } else if (v.mode === 'SAS') {
      const b = side('b'), c = side('c'), A = angle('A'), a = Math.sqrt(b * b + c * c - 2 * b * c * Math.cos(A * RAD)), B = ang(b, a, c);
      sol.push({ a, b, c, A, B, C: 180 - A - B });
      log.push(['Law of cosines for the third side', 'a² = b² + c² − 2bc·cos A', `a = ${n6(a)}`], ['Law of cosines for angle B', 'cos B = (a² + c² − b²) / (2ac)', `B = ${n6(B)}°`], ['The angles add up to 180°', `C = ${n6(180 - A - B)}°`]);
    } else if (v.mode === 'ASA' || v.mode === 'AAS') {
      const A = angle('A'), B = angle('B'), C = 180 - A - B;
      if (C <= 0) throw new Error('Angles A and B must add up to less than 180°.');
      const s = (d: number) => Math.sin(d * RAD);
      const r = v.mode === 'ASA' ? side('c') / s(C) : side('a') / s(A);
      sol.push({ a: r * s(A), b: r * s(B), c: r * s(C), A, B, C });
      log.push(['The angles add up to 180°', `C = 180° − ${num(A)}° − ${num(B)}° = ${n6(C)}°`], ['Law of sines', 'a/sin A = b/sin B = c/sin C', `common ratio = ${n6(r)}`], ['Multiply the ratio by each sine', `a = ${n6(r * s(A))}, b = ${n6(r * s(B))}, c = ${n6(r * s(C))}`]);
    } else {
      const a = side('a'), b = side('b'), A = angle('A');
      let sB = (b * Math.sin(A * RAD)) / a;
      if (Math.abs(sB - 1) < 1e-12) sB = 1;
      if (sB > 1) throw new Error(`No triangle exists: sin B would be ${num(sB, 5)}, which is more than 1. Side a is too short to reach.`);
      const B1 = Math.asin(sB) / RAD;
      log.push(['Law of sines for angle B', lawSin('a', 'A', 'b', 'B'), `sin B = b·sin A / a = ${n6(sB)}`, `B = ${n6(B1)}°${sB < 1 ? ` or ${n6(180 - B1)}°` : ''}`]);
      for (const B of sB < 1 ? [B1, 180 - B1] : [B1]) {
        const C = 180 - A - B;
        if (C > 1e-9) sol.push({ a, b, c: (a * Math.sin(C * RAD)) / Math.sin(A * RAD), A, B, C });
        else log.push([`B = ${n6(B)}° is rejected`, `A + B = ${n6(A + B)}°, which leaves nothing for C`]);
      }
      if (!sol.length) throw new Error('No triangle exists with these values.');
      log.push(['Finish each valid case', 'C = 180° − A − B, then c = a·sin C / sin A']);
    }
    return { note: sol.length > 1 ? 'Ambiguous case: two different triangles match these values.' : undefined, element: wrap(...sol.map((t, i) => triView(t, sol.length > 1 ? `Triangle ${i + 1}` : '')), steps(log)) };
  },
});

// ================================================================ pythagorean
const pythagorean = calcTool({
  formTitle: 'Right triangle',
  fields: [
    { key: 'find', label: 'Find', type: 'segmented', options: [{ value: 'c', label: 'Hypotenuse c' }, { value: 'a', label: 'Leg a' }, { value: 'b', label: 'Leg b' }], default: 'c' },
    { key: 'a', label: 'Leg a', type: 'number', default: 5, min: 0, showIf: (v) => v.find !== 'a' },
    { key: 'b', label: 'Leg b', type: 'number', default: 12, min: 0, showIf: (v) => v.find !== 'b' },
    { key: 'c', label: 'Hypotenuse c', type: 'number', default: 13, min: 0, showIf: (v) => v.find !== 'c' },
  ],
  compute: (v): CalcResult => {
    const get = (k: string, l: string) => need(v[k], l, { positive: true });
    let a: number, b: number, c: number, sq: number;
    const log: Step[] = [['Pythagorean theorem', 'a² + b² = c²']];
    if (v.find === 'c') {
      a = get('a', 'leg a'); b = get('b', 'leg b'); sq = a * a + b * b; c = Math.sqrt(sq);
      log.push(['Substitute the legs', `c² = ${num(a)}² + ${num(b)}² = ${num(a * a)} + ${num(b * b)} = ${num(sq)}`], ['Take the square root', `c = √${num(sq)} = ${num(c)}`]);
    } else {
      const k = v.find === 'a' ? 'b' : 'a';
      const o = get(k, `leg ${k}`);
      c = get('c', 'the hypotenuse');
      if (c <= o) throw new Error('The hypotenuse must be longer than the leg.');
      sq = (c - o) * (c + o);
      const r = Math.sqrt(sq);
      [a, b] = v.find === 'a' ? [r, o] : [o, r];
      log.push(['Rearrange for the missing leg', `${v.find}² = c² − ${k}² = ${num(c * c)} − ${num(o * o)} = ${num(sq)}`], ['Take the square root', `${v.find} = √${num(sq)} = ${num(r)}`]);
    }
    const res = v.find === 'c' ? c : v.find === 'a' ? a : b;
    let surd: string | undefined;
    if (Number.isInteger(sq) && sq < 1e10 && !Number.isInteger(res)) { let o = 1, r = sq; for (let f = 2; f * f <= r; f++) while (r % (f * f) === 0) { r /= f * f; o *= f; } surd = `Exact: ${o > 1 ? o : ''}√${r}`; }
    const triple = [a, b, c].every(Number.isInteger);
    const A = Math.atan2(a, b) / RAD;
    return {
      results: [{ label: v.find === 'c' ? 'Hypotenuse c' : `Leg ${v.find}`, value: num(res), big: true, hint: surd }, { label: 'Area', value: n6((a * b) / 2) }, { label: 'Perimeter', value: n6(a + b + c) }, { label: 'Angle A', value: `${n6(A)}°` }, { label: 'Angle B', value: `${n6(90 - A)}°` }],
      note: triple ? `${num(Math.min(a, b))}, ${num(Math.max(a, b))}, ${num(c)} is a Pythagorean triple: all three sides are whole numbers.` : undefined,
      element: wrap(figure({
        name: 'Right triangle', pts: [[0, 0], [b, 0], [0, a]], box: [0, 0, b, a],
        paths: (X, Y) => [svg('path', { d: `M${X(0) + 14} ${Y(0)} v-14 h-14`, ...DASH, 'stroke-dasharray': 'none' })],
        labels: [{ t: `b = ${num(b, 6)}`, x: b / 2, y: -Math.max(a, b) * 0.08 }, { t: `a = ${num(a, 6)}`, x: -Math.max(a, b) * 0.08, y: a / 2 }, { t: `c = ${num(c, 6)}`, x: b * 0.62, y: a * 0.58 }],
      }), steps(log)),
    };
  },
});

// ================================================================ exact trig values
const SIN: Record<number, string> = { 0: '0', 15: '(√6 − √2)/4', 30: '1/2', 45: '√2/2', 60: '√3/2', 75: '(√6 + √2)/4', 90: '1' };
const TAN: Record<number, string> = { 0: '0', 15: '2 − √3', 30: '√3/3', 45: '1', 60: '√3', 75: '2 + √3', 90: 'undefined' };
const CSC: Record<number, string> = { 0: 'undefined', 15: '√6 + √2', 30: '2', 45: '√2', 60: '2√3/3', 75: '√6 − √2', 90: '1' };
const negS = (s: string) => (s === '0' || s === 'undefined' ? s : / [+−] /.test(s) && !s.startsWith('(') ? `−(${s})` : `−${s}`);
const mod = (d: number, m: number) => ((d % m) + m) % m;
const near15 = (d: number) => { const r = Math.round(d / 15) * 15; return Math.abs(d - r) < 1e-9 ? r : null; };
function viaSin(tab: Record<number, string>, d: number): string { const x = mod(d, 360); const y = x > 180 ? x - 180 : x; const s = tab[y > 90 ? 180 - y : y]; return x > 180 ? negS(s) : s; }
function exactTrig(deg: number) {
  const d = near15(deg);
  if (d === null) return null;
  const tan = (x: number) => { const y = mod(x, 180); return y > 90 ? negS(TAN[180 - y]) : TAN[y]; };
  return { sin: viaSin(SIN, d), cos: viaSin(SIN, 90 - d), tan: tan(d), csc: viaSin(CSC, d), sec: viaSin(CSC, 90 - d), cot: tan(90 - d) };
}
const zero = (x: number) => (Math.abs(x) < 1e-13 ? 0 : x);
function trigVals(deg: number) {
  const s = zero(Math.sin(deg * RAD)), c = zero(Math.cos(deg * RAD));
  const q = (a: number, b: number) => (b === 0 ? NaN : a / b);
  return { sin: s, cos: c, tan: q(s, c), csc: q(1, s), sec: q(1, c), cot: q(c, s) };
}
function piText(deg: number): string {
  const f = near15(deg) === null && !Number.isInteger(deg) ? null : new Frac(BigInt(Math.round(deg)), 180n);
  if (!f) return `${num(deg * RAD, 8)}`;
  if (f.isZero) return '0';
  const a = babs(f.n);
  return `${f.sign < 0 ? '−' : ''}${a === 1n ? '' : a}π${f.d === 1n ? '' : `/${f.d}`}`;
}
function unitSvg(deg: number, size = 380): SVGSVGElement {
  const R = size * 0.36, c = size / 2, t = deg * RAD;
  const x = c + R * Math.cos(t), y = c - R * Math.sin(t);
  const m = mod(deg, 360), large = m > 180 ? 1 : 0, r = R * 0.22;
  const line = (x1: number, y1: number, x2: number, y2: number, a: Record<string, string | number>) => svg('line', { x1, y1, x2, y2, ...a });
  return svgRoot(size, size, 'Unit circle',
    line(8, c, size - 8, c, { stroke: 'var(--border-strong)', 'stroke-width': 1.5 }), line(c, 8, c, size - 8, { stroke: 'var(--border-strong)', 'stroke-width': 1.5 }),
    svg('circle', { cx: c, cy: c, r: R, fill: 'none', stroke: 'var(--text-3)', 'stroke-width': 2 }),
    ...Array.from({ length: 24 }, (_, i) => { const a = i * 15 * RAD, main = i % 2 === 0 || i % 3 === 0; return svg('circle', { cx: c + R * Math.cos(a), cy: c - R * Math.sin(a), r: main ? 3.5 : 2, fill: 'var(--text-3)' }); }),
    ...[0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330].map((d) => text(c + R * 1.19 * Math.cos(d * RAD), c - R * 1.17 * Math.sin(d * RAD), `${d}°`, { 'font-size': 11, fill: 'var(--text-2)' })),
    m > 0 ? svg('path', { d: `M${c + r} ${c} A${r} ${r} 0 ${large} 0 ${c + r * Math.cos(t)} ${c - r * Math.sin(t)}`, fill: 'none', stroke: 'var(--accent)', 'stroke-width': 3 }) : null,
    line(c, c, x, c, { stroke: '#0091c7', 'stroke-width': 4, 'stroke-linecap': 'round' }), line(x, c, x, y, { stroke: '#e5484d', 'stroke-width': 4, 'stroke-linecap': 'round' }),
    line(c, c, x, y, { stroke: 'var(--accent)', 'stroke-width': 3, 'stroke-linecap': 'round' }),
    text((c + x) / 2, c + (Math.sin(t) >= 0 ? 16 : -14), 'cos', { 'font-size': 12, 'font-weight': 700, fill: '#0091c7' }), text(x + (Math.cos(t) >= 0 ? 16 : -16), (c + y) / 2, 'sin', { 'font-size': 12, 'font-weight': 700, fill: '#e5484d' }),
    svg('circle', { cx: x, cy: y, r: 9, fill: 'var(--accent)', stroke: 'var(--surface)', 'stroke-width': 3 }),
  );
}
const FNS = ['sin', 'cos', 'tan', 'csc', 'sec', 'cot'] as const;
const trigRows = (deg: number) => { const v = trigVals(deg), e = exactTrig(deg); return FNS.map((f) => [f, e ? e[f] : '—', Number.isNaN(v[f]) ? 'undefined' : num(clean(v[f]), 10)]); };

const trig = calcTool({
  fields: [
    { key: 'mode', label: 'Calculate', type: 'segmented', options: [{ value: 'fn', label: 'Functions of an angle' }, { value: 'inv', label: 'Angle from a value' }], default: 'fn' },
    { key: 'angle', label: 'Angle', type: 'number', default: 60, showIf: (v) => v.mode === 'fn' },
    { key: 'unit', label: 'Angle unit', type: 'segmented', options: [{ value: 'deg', label: 'Degrees' }, { value: 'rad', label: 'Radians' }, { value: 'pi', label: '× π rad' }, { value: 'grad', label: 'Gradians' }], default: 'deg', showIf: (v) => v.mode === 'fn' },
    { key: 'fn', label: 'Function', type: 'select', options: [...FNS], default: 'sin', showIf: (v) => v.mode === 'inv' },
    { key: 'val', label: 'Value', type: 'number', default: 0.5, showIf: (v) => v.mode === 'inv' },
  ],
  compute: (v): CalcResult => {
    if (v.mode === 'fn') {
      const x = need(v.angle, 'the angle');
      if (Math.abs(x) > 1e9) throw new Error('Use an angle smaller than one billion.');
      const deg = v.unit === 'deg' ? x : v.unit === 'rad' ? x / RAD : v.unit === 'pi' ? x * 180 : x * 0.9;
      const w = trigVals(deg), m = mod(deg, 360), e = exactTrig(deg);
      const quad = m % 90 === 0 ? 'On an axis' : `Quadrant ${['I', 'II', 'III', 'IV'][Math.floor(m / 90)]}`;
      const ref = m <= 90 ? m : m <= 180 ? 180 - m : m <= 270 ? m - 180 : 360 - m;
      return {
        results: [{ label: 'sin', value: e?.sin ?? num(w.sin, 8), hint: num(w.sin, 10), big: true }, { label: 'cos', value: e?.cos ?? num(w.cos, 8), hint: num(w.cos, 10), big: true }, { label: 'tan', value: e?.tan ?? num(w.tan, 8), hint: Number.isNaN(w.tan) ? undefined : num(w.tan, 10), big: true }, { label: 'Degrees', value: `${num(deg, 9)}°` }, { label: 'Radians', value: num(deg * RAD, 9), hint: near15(deg) !== null ? piText(deg) : undefined }, { label: 'Position', value: quad, hint: `Reference angle ${num(ref, 8)}°` }],
        element: wrap(unitSvg(m)),
        table: { headers: ['Function', 'Exact value', 'Decimal'], rows: trigRows(deg), title: 'All six functions', csvName: 'trig-values.csv' },
      };
    }
    const y = need(v.val, 'the value');
    const f = v.fn as (typeof FNS)[number];
    if ((f === 'sin' || f === 'cos') && Math.abs(y) > 1) throw new Error(`${f} is never outside −1 to 1.`);
    if ((f === 'csc' || f === 'sec') && Math.abs(y) < 1) throw new Error(`${f} is never strictly between −1 and 1.`);
    const p = { sin: Math.asin(y), cos: Math.acos(y), tan: Math.atan(y), csc: Math.asin(1 / y), sec: Math.acos(1 / y), cot: y === 0 ? Math.PI / 2 : Math.atan(1 / y) }[f] / RAD;
    const other = f === 'sin' || f === 'csc' ? 180 - p : f === 'cos' || f === 'sec' ? -p : p + 180;
    const sols = [...new Set([p, other].map((d) => Number(mod(d, 360).toFixed(9)) % 360))].sort((a, b) => a - b);
    const rr = Math.abs(p - Math.round(p)) < 1e-9 ? Math.round(p) : p;
    return {
      results: [{ label: `Principal angle, arc${f}(${num(y)})`, value: `${num(rr, 10)}°`, big: true, hint: `${num(p * RAD, 10)} rad${near15(rr) !== null ? ` = ${piText(rr)}` : ''}` }, { label: 'All angles with 0° ≤ θ < 360°', value: sols.map((s) => `${num(s, 8)}°`).join(', ') }],
      note: `Every other solution differs by a multiple of ${f === 'tan' || f === 'cot' ? '180°' : '360°'}.`,
      element: wrap(unitSvg(mod(rr, 360))),
    };
  },
});

const unitCircle: ToolMount = (root) => {
  let deg = 45;
  const pic = h('div', { style: 'touch-action:none;cursor:pointer' }), stats = statGrid(), tb = h('div');
  const slider = range({ min: 0, max: 360, step: 1, value: deg, onInput: (v) => { deg = v; draw(); } });
  slider.setAttribute('aria-label', 'Angle in degrees');
  let snap = true;
  const seg = segmented([{ value: '15', label: 'Snap to 15°' }, { value: '1', label: 'Any degree' }], { value: '15', onChange: (v) => { snap = v === '15'; } });
  function draw() {
    pic.replaceChildren(unitSvg(deg, 460));
    const v = trigVals(deg), e = exactTrig(deg);
    const co = `(${e?.cos ?? num(v.cos, 5)}, ${e?.sin ?? num(v.sin, 5)})`;
    stats.update([{ label: 'Angle', value: `${deg}° = ${piText(deg)}`, big: true }, { label: 'Point (cos θ, sin θ)', value: co, big: true, hint: `(${num(v.cos, 6)}, ${num(v.sin, 6)})` }]);
    tb.replaceChildren(table(['Function', 'Exact value', 'Decimal'], trigRows(deg)));
  }
  let down = false;
  const move = (e: PointerEvent) => {
    const s = pic.querySelector('svg');
    if (!down || !s) return;
    const r = s.getBoundingClientRect();
    const d = mod(Math.atan2(r.top + r.height / 2 - e.clientY, e.clientX - r.left - r.width / 2) / RAD, 360);
    deg = mod(Math.round(d / (snap ? 15 : 1)) * (snap ? 15 : 1), 360);
    slider.value = String(deg);
    draw();
  };
  pic.addEventListener('pointerdown', (e) => { down = true; try { pic.setPointerCapture(e.pointerId); } catch { /* ignore */ } move(e); });
  pic.addEventListener('pointermove', move);
  pic.addEventListener('pointerup', () => (down = false));
  pic.addEventListener('pointercancel', () => (down = false));
  const all = [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330, 360];
  root.append(stack(
    h('div', { class: 'tk-grid-2' },
      panel({ title: 'Drag the point', actions: [svgButtons(() => pic.querySelector('svg'), 'unit-circle')] }, pic, slider, seg),
      panel('Values', stats, tb)),
    panel('Common angles', table(['Degrees', 'Radians', 'sin', 'cos', 'tan', ''], all.map((d) => { const e = exactTrig(d)!; return [`${d}°`, piText(d), e.sin, e.cos, e.tan, button('Show', { size: 'sm', variant: 'ghost', onClick: () => { deg = d; slider.value = String(d); draw(); } })]; }))),
  ));
  draw();
};

// ================================================================ flat shapes
type D = Record<string, number>;
interface Shape {
  id: string; label: string; dims: [string, string, number][]; f: string;
  calc: (d: D) => number; line?: (d: D) => string; check?: (d: D) => string | null; extra?: (d: D) => Stat[]; draw: (d: D) => HTMLElement;
}
const PI = Math.PI;
const lbl = (t: string, x: number, y: number): Label => ({ t, x, y });
const rectFig = (l: number, w: number, a: string, b: string) => figure({ name: 'Rectangle', pts: [[0, 0], [l, 0], [l, w], [0, w]], box: [0, 0, l, w], labels: [lbl(a, l / 2, -Math.max(l, w) * 0.07), lbl(b, -Math.max(l, w) * 0.07, w / 2)] });
const line = (X: any, Y: any, x1: number, y1: number, x2: number, y2: number, a = DASH) => svg('line', { x1: X(x1), y1: Y(y1), x2: X(x2), y2: Y(y2), ...a });
const circFig = (r: number, name: string, extra?: (X: any, Y: any, k: number) => SVGElement[], t = `r = ${num(r, 6)}`) =>
  figure({ name, box: [-r, -r, r, r], paths: (X, Y, k) => [svg('circle', { cx: X(0), cy: Y(0), r: r * k, ...FILL }), ...(extra?.(X, Y, k) ?? []), line(X, Y, 0, 0, r, 0)], labels: [lbl(t, r / 2, r * 0.12)] });
const triFig = (a: number, b: number, c: number) => { const A = ang(a, b, c) * RAD, x = b * Math.cos(A), y = b * Math.sin(A), s = Math.max(a, b, c) * 0.09; return figure({ name: 'Triangle', pts: [[0, 0], [c, 0], [x, y]], box: [Math.min(0, x), 0, Math.max(c, x), y], labels: [lbl('c', c / 2, -s), lbl('b', x / 2 - s, y / 2 + s / 3), lbl('a', (c + x) / 2 + s, y / 2 + s / 3)] }); };
const polyPts = (n: number, r: number): P[] => Array.from({ length: n }, (_, i) => [r * Math.cos(PI / 2 + (2 * PI * i) / n), r * Math.sin(PI / 2 + (2 * PI * i) / n)]);
const polyFig = (n: number, s: number) => { const r = s / (2 * Math.sin(PI / n)); return figure({ name: `Regular polygon with ${n} sides`, pts: polyPts(n, r), box: [-r, -r, r, r], labels: [lbl(`${n} sides of ${num(s, 6)}`, 0, 0)] }); };
const sectorFig = (r: number, deg: number, name = 'Sector') => {
  const a = Math.min(deg, 359.99) * RAD;
  return figure({ name, box: [-r, deg > 180 ? -r : 0, r, r], paths: (X, Y, k) => [svg('path', { d: `M${X(0)} ${Y(0)} L${X(r)} ${Y(0)} A${r * k} ${r * k} 0 ${deg > 180 ? 1 : 0} 0 ${X(r * Math.cos(a))} ${Y(r * Math.sin(a))} Z`, ...FILL })], labels: [lbl(`r = ${num(r, 6)}`, r * 0.55, -r * 0.09), lbl(`${num(deg, 6)}°`, r * 0.3 * Math.cos(a / 2), r * 0.3 * Math.sin(a / 2))] });
};
const ellFig = (a: number, b: number) => figure({ name: 'Ellipse', box: [-a, -b, a, b], paths: (X, Y, k) => [svg('ellipse', { cx: X(0), cy: Y(0), rx: a * k, ry: b * k, ...FILL }), line(X, Y, 0, 0, a, 0), line(X, Y, 0, 0, 0, b)], labels: [lbl('a', a / 2, Math.max(a, b) * 0.08), lbl('b', -Math.max(a, b) * 0.07, b / 2)] });
const trapFig = (a: number, b: number, hh: number, off = (a - b) / 2) => figure({ name: 'Trapezoid', pts: [[0, 0], [a, 0], [off + b, hh], [off, hh]], box: [Math.min(0, off), 0, Math.max(a, off + b), hh], paths: (X, Y) => [line(X, Y, off, 0, off, hh)], labels: [lbl('a', a / 2, -Math.max(a, hh) * 0.08), lbl('b', off + b / 2, hh + Math.max(a, hh) * 0.08), lbl('h', off + Math.max(a, hh) * 0.06, hh / 2)] });
const kiteFig = (d1: number, d2: number, top = 0.5) => figure({ name: top === 0.5 ? 'Rhombus' : 'Kite', pts: [[0, -d1 * (1 - top)], [d2 / 2, 0], [0, d1 * top], [-d2 / 2, 0]], box: [-d2 / 2, -d1 * (1 - top), d2 / 2, d1 * top], paths: (X, Y) => [line(X, Y, 0, -d1 * (1 - top), 0, d1 * top), line(X, Y, -d2 / 2, 0, d2 / 2, 0)], labels: [lbl('d₁', Math.max(d1, d2) * 0.07, -d1 * 0.2), lbl('d₂', d2 * 0.28, Math.max(d1, d2) * 0.07)] });
const triOK = (d: D) => (d.a + d.b <= d.c || d.a + d.c <= d.b || d.b + d.c <= d.a ? 'These sides cannot form a triangle.' : null);
const heron = (d: D) => { const s = (d.a + d.b + d.c) / 2; return Math.sqrt(s * (s - d.a) * (s - d.b) * (s - d.c)); };
const polyOK = (d: D) => (!Number.isInteger(d.n) || d.n < 3 || d.n > 1000 ? 'The number of sides must be a whole number from 3 to 1000.' : null);
const degOK = (d: D) => (d.t > 360 ? 'The angle must be 360° or less.' : null);
const x = (v: number) => num(v, 8);

const AREA: Shape[] = [
  { id: 'rect', label: 'Rectangle', dims: [['l', 'Length', 8], ['w', 'Width', 5]], f: 'A = l × w', calc: (d) => d.l * d.w, line: (d) => `${x(d.l)} × ${x(d.w)}`, extra: (d) => [{ label: 'Perimeter', value: x(2 * (d.l + d.w)) }, { label: 'Diagonal', value: x(Math.hypot(d.l, d.w)) }], draw: (d) => rectFig(d.l, d.w, `l = ${num(d.l, 6)}`, `w = ${num(d.w, 6)}`) },
  { id: 'square', label: 'Square', dims: [['a', 'Side', 6]], f: 'A = a²', calc: (d) => d.a ** 2, line: (d) => `${x(d.a)}²`, extra: (d) => [{ label: 'Perimeter', value: x(4 * d.a) }, { label: 'Diagonal', value: x(d.a * Math.SQRT2) }], draw: (d) => rectFig(d.a, d.a, `a = ${num(d.a, 6)}`, 'a') },
  { id: 'tri', label: 'Triangle (base and height)', dims: [['b', 'Base', 10], ['h', 'Height', 6]], f: 'A = ½ × b × h', calc: (d) => (d.b * d.h) / 2, line: (d) => `½ × ${x(d.b)} × ${x(d.h)}`, draw: (d) => figure({ name: 'Triangle', pts: [[0, 0], [d.b, 0], [d.b * 0.35, d.h]], box: [0, 0, d.b, d.h], paths: (X, Y) => [line(X, Y, d.b * 0.35, 0, d.b * 0.35, d.h)], labels: [lbl(`b = ${num(d.b, 6)}`, d.b / 2, -Math.max(d.b, d.h) * 0.08), lbl('h', d.b * 0.35 + Math.max(d.b, d.h) * 0.05, d.h * 0.4)] }) },
  { id: 'tri3', label: 'Triangle (three sides)', dims: [['a', 'Side a', 7], ['b', 'Side b', 8], ['c', 'Side c', 9]], f: "Heron's formula: s = (a + b + c)/2, A = √(s(s − a)(s − b)(s − c))", check: triOK, calc: heron, line: (d) => { const s = (d.a + d.b + d.c) / 2; return `s = ${x(s)}, √(${x(s)} × ${x(s - d.a)} × ${x(s - d.b)} × ${x(s - d.c)})`; }, extra: (d) => [{ label: 'Perimeter', value: x(d.a + d.b + d.c) }], draw: (d) => triFig(d.a, d.b, d.c) },
  { id: 'circle', label: 'Circle', dims: [['r', 'Radius', 5]], f: 'A = πr²', calc: (d) => PI * d.r ** 2, line: (d) => `π × ${x(d.r)}²`, extra: (d) => [{ label: 'Circumference', value: x(2 * PI * d.r) }], draw: (d) => circFig(d.r, 'Circle') },
  { id: 'semi', label: 'Semicircle', dims: [['r', 'Radius', 5]], f: 'A = πr² / 2', calc: (d) => (PI * d.r ** 2) / 2, line: (d) => `π × ${x(d.r)}² / 2`, draw: (d) => sectorFig(d.r, 180, 'Semicircle') },
  { id: 'sector', label: 'Sector of a circle', dims: [['r', 'Radius', 6], ['t', 'Angle (degrees)', 75]], f: 'A = (θ/360) × πr²', check: degOK, calc: (d) => (d.t / 360) * PI * d.r ** 2, line: (d) => `(${x(d.t)}/360) × π × ${x(d.r)}²`, extra: (d) => [{ label: 'Arc length', value: x((d.t / 360) * 2 * PI * d.r) }], draw: (d) => sectorFig(d.r, d.t) },
  { id: 'ring', label: 'Ring (annulus)', dims: [['R', 'Outer radius', 8], ['r', 'Inner radius', 5]], f: 'A = π(R² − r²)', check: (d) => (d.r >= d.R ? 'The inner radius must be smaller than the outer radius.' : null), calc: (d) => PI * (d.R ** 2 - d.r ** 2), line: (d) => `π × (${x(d.R)}² − ${x(d.r)}²)`, draw: (d) => circFig(d.R, 'Ring', (X, Y, k) => [svg('circle', { cx: X(0), cy: Y(0), r: d.r * k, fill: 'var(--surface)', stroke: 'var(--accent)', 'stroke-width': 2.5 })], `R = ${num(d.R, 6)}, r = ${num(d.r, 6)}`) },
  { id: 'ellipse', label: 'Ellipse', dims: [['a', 'Semi-axis a', 8], ['b', 'Semi-axis b', 5]], f: 'A = π × a × b', calc: (d) => PI * d.a * d.b, line: (d) => `π × ${x(d.a)} × ${x(d.b)}`, draw: (d) => ellFig(d.a, d.b) },
  { id: 'para', label: 'Parallelogram', dims: [['b', 'Base', 9], ['h', 'Height', 5]], f: 'A = b × h', calc: (d) => d.b * d.h, line: (d) => `${x(d.b)} × ${x(d.h)}`, draw: (d) => figure({ name: 'Parallelogram', pts: [[0, 0], [d.b, 0], [d.b + d.h * 0.4, d.h], [d.h * 0.4, d.h]], box: [0, 0, d.b + d.h * 0.4, d.h], paths: (X, Y) => [line(X, Y, d.h * 0.4, 0, d.h * 0.4, d.h)], labels: [lbl(`b = ${num(d.b, 6)}`, d.b / 2, -Math.max(d.b, d.h) * 0.08), lbl('h', d.h * 0.4 + Math.max(d.b, d.h) * 0.05, d.h / 2)] }) },
  { id: 'trap', label: 'Trapezoid (trapezium)', dims: [['a', 'Parallel side a', 10], ['b', 'Parallel side b', 6], ['h', 'Height', 4]], f: 'A = (a + b)/2 × h', calc: (d) => ((d.a + d.b) / 2) * d.h, line: (d) => `(${x(d.a)} + ${x(d.b)})/2 × ${x(d.h)}`, draw: (d) => trapFig(d.a, d.b, d.h) },
  { id: 'rhomb', label: 'Rhombus', dims: [['p', 'Diagonal d₁', 8], ['q', 'Diagonal d₂', 6]], f: 'A = d₁ × d₂ / 2', calc: (d) => (d.p * d.q) / 2, line: (d) => `${x(d.p)} × ${x(d.q)} / 2`, extra: (d) => [{ label: 'Side', value: x(Math.hypot(d.p, d.q) / 2) }], draw: (d) => kiteFig(d.p, d.q) },
  { id: 'kite', label: 'Kite', dims: [['p', 'Diagonal d₁', 10], ['q', 'Diagonal d₂', 6]], f: 'A = d₁ × d₂ / 2', calc: (d) => (d.p * d.q) / 2, line: (d) => `${x(d.p)} × ${x(d.q)} / 2`, draw: (d) => kiteFig(d.p, d.q, 0.32) },
  { id: 'poly', label: 'Regular polygon', dims: [['n', 'Number of sides', 6], ['s', 'Side length', 4]], f: 'A = n × s² / (4 × tan(180°/n))', check: polyOK, calc: (d) => (d.n * d.s ** 2) / (4 * Math.tan(PI / d.n)), line: (d) => `${d.n} × ${x(d.s)}² / (4 × tan(${x(180 / d.n)}°))`, extra: (d) => [{ label: 'Perimeter', value: x(d.n * d.s) }, { label: 'Interior angle', value: `${x(180 - 360 / d.n)}°` }], draw: (d) => polyFig(d.n, d.s) },
];
const ram = (a: number, b: number) => { const q = ((a - b) / (a + b)) ** 2; return PI * (a + b) * (1 + (3 * q) / (10 + Math.sqrt(4 - 3 * q))); };
const PERI: Shape[] = [
  { ...AREA[0], f: 'P = 2(l + w)', calc: (d) => 2 * (d.l + d.w), line: (d) => `2 × (${x(d.l)} + ${x(d.w)})`, extra: undefined },
  { ...AREA[1], f: 'P = 4a', calc: (d) => 4 * d.a, line: (d) => `4 × ${x(d.a)}`, extra: undefined },
  { ...AREA[3], label: 'Triangle', f: 'P = a + b + c', calc: (d) => d.a + d.b + d.c, line: (d) => `${x(d.a)} + ${x(d.b)} + ${x(d.c)}`, extra: undefined },
  { ...AREA[4], label: 'Circle (circumference)', f: 'C = 2πr', calc: (d) => 2 * PI * d.r, line: (d) => `2 × π × ${x(d.r)}`, extra: undefined },
  { ...AREA[5], f: 'P = πr + 2r', calc: (d) => (PI + 2) * d.r, line: (d) => `π × ${x(d.r)} + 2 × ${x(d.r)}` },
  { ...AREA[6], f: 'P = 2r + (θ/360) × 2πr', calc: (d) => 2 * d.r + (d.t / 360) * 2 * PI * d.r, line: (d) => `2 × ${x(d.r)} + (${x(d.t)}/360) × 2π × ${x(d.r)}` },
  { ...AREA[8], f: 'P ≈ π(a + b)(1 + 3q/(10 + √(4 − 3q))) with q = ((a − b)/(a + b))² (Ramanujan)', calc: (d) => ram(d.a, d.b), line: (d) => `q = ${x(((d.a - d.b) / (d.a + d.b)) ** 2)}` },
  { id: 'para', label: 'Parallelogram', dims: [['a', 'Side a', 9], ['b', 'Side b', 5]], f: 'P = 2(a + b)', calc: (d) => 2 * (d.a + d.b), line: (d) => `2 × (${x(d.a)} + ${x(d.b)})`, draw: (d) => figure({ name: 'Parallelogram', pts: [[0, 0], [d.a, 0], [d.a + d.b * 0.5, d.b * 0.866], [d.b * 0.5, d.b * 0.866]], box: [0, 0, d.a + d.b * 0.5, d.b * 0.866], labels: [lbl('a', d.a / 2, -(d.a + d.b) * 0.05), lbl('b', d.a + d.b * 0.25 + (d.a + d.b) * 0.05, d.b * 0.4)] }) },
  { id: 'trap', label: 'Trapezoid (trapezium)', dims: [['a', 'Bottom side a', 10], ['b', 'Top side b', 6], ['c', 'Left side c', 5], ['e', 'Right side d', 5]], f: 'P = a + b + c + d', calc: (d) => d.a + d.b + d.c + d.e, line: (d) => `${x(d.a)} + ${x(d.b)} + ${x(d.c)} + ${x(d.e)}`,
    check: (d) => { const g = Math.abs(d.a - d.b); return g === 0 ? (Math.abs(d.c - d.e) > 1e-9 * d.c ? 'When a = b, the slanted sides must be equal too.' : null) : g >= d.c + d.e || Math.abs(d.c - d.e) >= g ? 'These sides cannot close into a trapezoid.' : null; },
    draw: (d) => { const g = d.a - d.b, off = g ? (d.c ** 2 - d.e ** 2 + g * g) / (2 * g) : 0; return trapFig(d.a, d.b, Math.sqrt(Math.max(1e-9, d.c ** 2 - off ** 2)), off); } },
  { id: 'rhomb', label: 'Rhombus', dims: [['a', 'Side', 5]], f: 'P = 4a', calc: (d) => 4 * d.a, line: (d) => `4 × ${x(d.a)}`, draw: (d) => kiteFig(d.a * 1.6, d.a * 1.2) },
  { id: 'kite', label: 'Kite', dims: [['a', 'Short side a', 4], ['b', 'Long side b', 7]], f: 'P = 2(a + b)', calc: (d) => 2 * (d.a + d.b), line: (d) => `2 × (${x(d.a)} + ${x(d.b)})`, draw: () => kiteFig(10, 6, 0.32) },
  { ...AREA[13], f: 'P = n × s', calc: (d) => d.n * d.s, line: (d) => `${d.n} × ${x(d.s)}`, extra: undefined },
];
const UNITS = ['mm', 'cm', 'm', 'km', 'in', 'ft', 'yd', 'none'];
const TO_M: Record<string, number> = { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144 };
function shapeTool(shapes: Shape[], what: 'Area' | 'Perimeter'): ToolMount {
  const pw = what === 'Area' ? 2 : 1;
  const fields: OptionSpec[] = [
    { key: 'shape', label: 'Shape', type: 'select', options: shapes.map((s) => ({ value: s.id, label: s.label })), default: shapes[0].id },
    ...shapes.flatMap((s) => s.dims.map(([k, l, d]): OptionSpec => ({ key: `${s.id}_${k}`, label: l, type: 'number', default: d, min: 0, showIf: (v) => v.shape === s.id }))),
    { key: 'unit', label: 'Unit', type: 'select', options: UNITS, default: 'cm' },
  ];
  return calcTool({
    formTitle: 'Shape and size', fields,
    compute: (v): CalcResult => {
      const s = shapes.find((q) => q.id === v.shape)!;
      const d: D = {};
      for (const [k, l] of s.dims) d[k] = need(v[`${s.id}_${k}`], l.toLowerCase(), { positive: true });
      const bad = s.check?.(d);
      if (bad) throw new Error(bad);
      const r = s.calc(d), u = v.unit === 'none' ? '' : ` ${v.unit}${pw === 2 ? '²' : ''}`;
      const conv = v.unit === 'none' ? [] : ['mm', 'cm', 'm', 'in', 'ft', 'yd'].filter((q) => q !== v.unit).map((q) => [`${q}${pw === 2 ? '²' : ''}`, num(r * (TO_M[v.unit] / TO_M[q]) ** pw, 8)]);
      if (pw === 2 && v.unit !== 'none') { const m2 = r * TO_M[v.unit] ** 2; conv.push(['acre', num(m2 / 4046.8564224, 6)], ['hectare', num(m2 / 10000, 6)]); }
      return {
        results: [{ label: what === 'Perimeter' && s.id === 'circle' ? 'Circumference' : what, value: num(r, 9) + u, big: true }, ...(s.extra?.(d) ?? []).map((e) => (v.unit === 'none' || String(e.value).endsWith('°') ? e : { ...e, value: `${e.value} ${v.unit}` }))],
        element: wrap(s.draw(d), steps([['Formula', s.f], ['Put in the numbers', `${s.line ? s.line(d) + ' ' : ''}= ${num(r, 9)}${u}`]], 'How it is worked out')),
        table: conv.length ? { headers: ['Unit', what], rows: conv, title: 'In other units', csvName: `${what.toLowerCase()}.csv` } : undefined,
      };
    },
  });
}

// ================================================================ solids
interface Solid { id: string; label: string; dims: [string, string, number][]; fv: string; fs: string; v: (d: D) => number; s: (d: D) => number; check?: (d: D) => string | null; pic: string; lat?: (d: D) => number; note?: string }
const SOLIDS: Solid[] = [
  { id: 'cuboid', label: 'Box (cuboid)', dims: [['l', 'Length', 8], ['w', 'Width', 5], ['h', 'Height', 4]], fv: 'V = l × w × h', fs: 'S = 2(lw + lh + wh)', v: (d) => d.l * d.w * d.h, s: (d) => 2 * (d.l * d.w + d.l * d.h + d.w * d.h), pic: 'box' },
  { id: 'cube', label: 'Cube', dims: [['a', 'Edge', 5]], fv: 'V = a³', fs: 'S = 6a²', v: (d) => d.a ** 3, s: (d) => 6 * d.a ** 2, pic: 'box' },
  { id: 'cyl', label: 'Cylinder', dims: [['r', 'Radius', 4], ['h', 'Height', 10]], fv: 'V = πr²h', fs: 'S = 2πr(r + h)', v: (d) => PI * d.r ** 2 * d.h, s: (d) => 2 * PI * d.r * (d.r + d.h), lat: (d) => 2 * PI * d.r * d.h, pic: 'cyl' },
  { id: 'tube', label: 'Pipe (hollow cylinder)', dims: [['R', 'Outer radius', 5], ['r', 'Inner radius', 4], ['h', 'Length', 20]], fv: 'V = π(R² − r²)h', fs: 'S = 2π(R + r)(h + R − r)', check: (d) => (d.r >= d.R ? 'The inner radius must be smaller than the outer radius.' : null), v: (d) => PI * (d.R ** 2 - d.r ** 2) * d.h, s: (d) => 2 * PI * (d.R + d.r) * (d.h + d.R - d.r), pic: 'cyl', note: 'This is the volume of the material. The space inside the pipe is πr²h.' },
  { id: 'cone', label: 'Cone', dims: [['r', 'Radius', 4], ['h', 'Height', 9]], fv: 'V = πr²h / 3', fs: 'S = πr(r + √(r² + h²))', v: (d) => (PI * d.r ** 2 * d.h) / 3, s: (d) => PI * d.r * (d.r + Math.hypot(d.r, d.h)), lat: (d) => PI * d.r * Math.hypot(d.r, d.h), pic: 'cone' },
  { id: 'frus', label: 'Truncated cone (frustum, bucket)', dims: [['R', 'Bottom radius', 6], ['r', 'Top radius', 4], ['h', 'Height', 8]], fv: 'V = πh(R² + Rr + r²) / 3', fs: 'S = π(R² + r² + (R + r)√((R − r)² + h²))', v: (d) => (PI * d.h * (d.R ** 2 + d.R * d.r + d.r ** 2)) / 3, s: (d) => PI * (d.R ** 2 + d.r ** 2 + (d.R + d.r) * Math.hypot(d.R - d.r, d.h)), lat: (d) => PI * (d.R + d.r) * Math.hypot(d.R - d.r, d.h), pic: 'frus' },
  { id: 'sph', label: 'Sphere', dims: [['r', 'Radius', 6]], fv: 'V = 4πr³ / 3', fs: 'S = 4πr²', v: (d) => (4 / 3) * PI * d.r ** 3, s: (d) => 4 * PI * d.r ** 2, pic: 'sph' },
  { id: 'hemi', label: 'Hemisphere', dims: [['r', 'Radius', 6]], fv: 'V = 2πr³ / 3', fs: 'S = 3πr² (including the flat face)', v: (d) => (2 / 3) * PI * d.r ** 3, s: (d) => 3 * PI * d.r ** 2, lat: (d) => 2 * PI * d.r ** 2, pic: 'hemi' },
  { id: 'cap', label: 'Spherical cap', dims: [['r', 'Sphere radius', 6], ['h', 'Cap height', 3]], fv: 'V = πh²(3r − h) / 3', fs: 'S = 2πrh + πh(2r − h) (including the flat face)', check: (d) => (d.h > 2 * d.r ? 'The cap height cannot be more than the diameter.' : null), v: (d) => (PI * d.h ** 2 * (3 * d.r - d.h)) / 3, s: (d) => 2 * PI * d.r * d.h + PI * d.h * (2 * d.r - d.h), lat: (d) => 2 * PI * d.r * d.h, pic: 'hemi' },
  { id: 'caps', label: 'Capsule', dims: [['r', 'Radius', 3], ['h', 'Length of straight part', 8]], fv: 'V = πr²(4r/3 + h)', fs: 'S = 2πr(2r + h)', v: (d) => PI * d.r ** 2 * ((4 * d.r) / 3 + d.h), s: (d) => 2 * PI * d.r * (2 * d.r + d.h), pic: 'caps' },
  { id: 'pyr', label: 'Rectangular pyramid', dims: [['l', 'Base length', 6], ['w', 'Base width', 6], ['h', 'Height', 8]], fv: 'V = l × w × h / 3', fs: 'S = lw + l√(w²/4 + h²) + w√(l²/4 + h²)', v: (d) => (d.l * d.w * d.h) / 3, s: (d) => d.l * d.w + d.l * Math.hypot(d.w / 2, d.h) + d.w * Math.hypot(d.l / 2, d.h), lat: (d) => d.l * Math.hypot(d.w / 2, d.h) + d.w * Math.hypot(d.l / 2, d.h), pic: 'pyr' },
  { id: 'prism', label: 'Triangular prism', dims: [['a', 'Triangle side a', 3], ['b', 'Triangle side b', 4], ['c', 'Triangle side c', 5], ['l', 'Length', 10]], fv: "V = triangle area × l (Heron's formula)", fs: 'S = 2 × triangle area + (a + b + c) × l', check: triOK, v: (d) => heron(d) * d.l, s: (d) => 2 * heron(d) + (d.a + d.b + d.c) * d.l, lat: (d) => (d.a + d.b + d.c) * d.l, pic: 'prism' },
  { id: 'tet', label: 'Regular tetrahedron', dims: [['a', 'Edge', 6]], fv: 'V = a³ / (6√2)', fs: 'S = √3 × a²', v: (d) => d.a ** 3 / (6 * Math.SQRT2), s: (d) => Math.sqrt(3) * d.a ** 2, pic: 'pyr' },
  { id: 'torus', label: 'Torus (ring)', dims: [['R', 'Centre to tube centre R', 8], ['r', 'Tube radius r', 3]], fv: 'V = 2π²Rr²', fs: 'S = 4π²Rr', check: (d) => (d.r > d.R ? 'The tube radius cannot be larger than R.' : null), v: (d) => 2 * PI ** 2 * d.R * d.r ** 2, s: (d) => 4 * PI ** 2 * d.R * d.r, pic: 'torus' },
  { id: 'ell', label: 'Ellipsoid', dims: [['a', 'Semi-axis a', 6], ['b', 'Semi-axis b', 4], ['c', 'Semi-axis c', 3]], fv: 'V = 4πabc / 3', fs: 'S ≈ 4π((aᵖbᵖ + aᵖcᵖ + bᵖcᵖ)/3)^(1/p), p = 1.6075 (Thomsen, about 1% error)', v: (d) => (4 / 3) * PI * d.a * d.b * d.c, s: (d) => { const p = 1.6075; return 4 * PI * ((d.a ** p * d.b ** p + d.a ** p * d.c ** p + d.b ** p * d.c ** p) / 3) ** (1 / p); }, pic: 'sph' },
];
function solidPic(kind: string, name: string): SVGSVGElement {
  const p = (d: string, a: Record<string, string | number> = FILL) => svg('path', { d, 'stroke-linejoin': 'round', ...a });
  const hid = { ...DASH };
  const el = (cx: number, cy: number, rx: number, ry: number, a: Record<string, string | number> = FILL) => svg('ellipse', { cx, cy, rx, ry, ...a });
  const back = (cx: number, cy: number, rx: number, ry: number) => p(`M${cx - rx} ${cy} A${rx} ${ry} 0 0 1 ${cx + rx} ${cy}`, hid);
  const k: Record<string, SVGElement[]> = {
    box: [p('M60 70 L190 70 L190 170 L60 170 Z'), p('M60 70 L105 35 L235 35 L190 70 Z'), p('M190 70 L235 35 L235 135 L190 170 Z')],
    cyl: [p('M80 50 V155 A70 20 0 0 0 220 155 V50'), el(150, 50, 70, 20), back(150, 155, 70, 20)],
    cone: [p('M80 155 L150 25 L220 155 A70 20 0 0 1 80 155 Z'), back(150, 155, 70, 20), p('M150 25 V155', hid)],
    frus: [p('M70 155 L105 50 H195 L230 155 A80 22 0 0 1 70 155 Z'), el(150, 50, 45, 13), back(150, 155, 80, 22)],
    sph: [el(150, 100, 80, 80), p('M70 100 A80 24 0 0 0 230 100', { ...FILL, fill: 'none', 'stroke-width': 1.5 }), back(150, 100, 80, 24)],
    hemi: [p('M70 130 A80 80 0 0 1 230 130 A80 24 0 0 1 70 130 Z'), back(150, 130, 80, 24)],
    caps: [p('M100 70 A50 50 0 0 1 200 70 V130 A50 50 0 0 1 100 130 Z'), p('M100 70 A50 14 0 0 0 200 70', { ...FILL, fill: 'none', 'stroke-width': 1.5 }), p('M100 130 A50 14 0 0 0 200 130', { ...FILL, fill: 'none', 'stroke-width': 1.5 })],
    pyr: [p('M60 150 L170 175 L150 25 Z'), p('M170 175 L240 135 L150 25 Z'), p('M60 150 L135 118 L240 135 M135 118 L150 25', hid)],
    prism: [p('M50 160 L130 160 L85 80 Z'), p('M85 80 L130 160 L250 110 L205 35 Z')],
    torus: [el(150, 100, 110, 60), p('M100 95 A55 28 0 0 0 200 95', { ...FILL, fill: 'none' }), p('M112 105 A45 20 0 0 1 188 105', { ...FILL, fill: 'var(--surface)' })],
  };
  return svgRoot(300, 200, name, ...k[kind]);
}
const volume = calcTool({
  formTitle: 'Solid and size',
  fields: [
    { key: 'shape', label: 'Solid', type: 'select', options: SOLIDS.map((s) => ({ value: s.id, label: s.label })), default: 'cyl' },
    ...SOLIDS.flatMap((s) => s.dims.map(([k, l, d]): OptionSpec => ({ key: `${s.id}_${k}`, label: l, type: 'number', default: d, min: 0, showIf: (v) => v.shape === s.id }))),
    { key: 'unit', label: 'Unit', type: 'select', options: ['mm', 'cm', 'm', 'in', 'ft', 'yd', 'none'], default: 'cm' },
  ],
  compute: (v): CalcResult => {
    const s = SOLIDS.find((q) => q.id === v.shape)!;
    const d: D = {};
    for (const [k, l] of s.dims) d[k] = need(v[`${s.id}_${k}`], l.toLowerCase(), { positive: true });
    const bad = s.check?.(d);
    if (bad) throw new Error(bad);
    const V = s.v(d), S = s.s(d), u = v.unit === 'none' ? '' : ` ${v.unit}`, u3 = u && u + '³', u2 = u && u + '²';
    const m3 = u ? V * TO_M[v.unit] ** 3 : 0;
    const rows = u ? [['cm³ (millilitres)', num(m3 * 1e6, 8)], ['Litres', num(m3 * 1e3, 8)], ['m³', num(m3, 8)], ['US gallons', num(m3 / 0.003785411784, 8)], ['Imperial gallons', num(m3 / 0.00454609, 8)], ['in³', num(m3 / 0.0254 ** 3, 8)], ['ft³', num(m3 / 0.3048 ** 3, 8)]] : [];
    return {
      results: [{ label: 'Volume', value: num(V, 9) + u3, big: true, hint: u ? `${num(m3 * 1000, 6)} litres` : undefined }, { label: 'Surface area', value: num(S, 9) + u2 }, ...(s.lat ? [{ label: 'Curved or side area only', value: num(s.lat(d), 9) + u2 }] : [])],
      note: s.note,
      element: wrap(solidPic(s.pic, s.label), steps([['Volume formula', s.fv, `${s.dims.map(([k]) => `${k} = ${num(d[k])}`).join(', ')}`, `V = ${num(V, 9)}${u3}`], ['Surface area formula', s.fs, `S = ${num(S, 9)}${u2}`]], 'How it is worked out')),
      table: rows.length ? { headers: ['Unit', 'Volume'], rows, title: 'Capacity in other units', csvName: 'volume.csv' } : undefined,
    };
  },
});

// ================================================================ circle
const circle = calcTool({
  fields: [
    { key: 'know', label: 'I know the', type: 'segmented', options: [{ value: 'r', label: 'Radius' }, { value: 'd', label: 'Diameter' }, { value: 'c', label: 'Circumference' }, { value: 'a', label: 'Area' }], default: 'r' },
    { key: 'v', label: 'Value', type: 'number', default: 7, min: 0 },
    { key: 't', label: 'Sector angle (degrees)', type: 'range', min: 1, max: 360, default: 60, unit: '°' },
  ],
  compute: (v): CalcResult => {
    const val = need(v.v, 'the value', { positive: true });
    const r = { r: val, d: val / 2, c: val / (2 * PI), a: Math.sqrt(val / PI) }[v.know as 'r'];
    const t = v.t * RAD, area = PI * r * r;
    const fr = { r: '', d: 'r = d / 2', c: 'r = C / (2π)', a: 'r = √(A / π)' }[v.know as 'r'];
    const st: Step[] = fr ? [['Find the radius first', fr, `r = ${num(r, 9)}`]] : [];
    st.push(['Diameter', `d = 2r = ${num(2 * r, 9)}`], ['Circumference', `C = 2πr = 2 × π × ${num(r, 7)} = ${num(2 * PI * r, 9)}`], ['Area', `A = πr² = π × ${num(r, 7)}² = ${num(area, 9)}`]);
    return {
      results: [{ label: 'Radius', value: num(r, 9), big: v.know !== 'r' }, { label: 'Diameter', value: num(2 * r, 9) }, { label: 'Circumference', value: num(2 * PI * r, 9), big: true, hint: `${num(2 * r, 6)}π` }, { label: 'Area', value: num(area, 9), big: true, hint: `${num(r * r, 6)}π` }],
      element: wrap(circFig(r, 'Circle', (X, Y, k) => v.t < 360 ? [svg('path', { d: `M${X(0)} ${Y(0)} L${X(r)} ${Y(0)} A${r * k} ${r * k} 0 ${v.t > 180 ? 1 : 0} 0 ${X(r * Math.cos(t))} ${Y(r * Math.sin(t))} Z`, fill: 'var(--accent-soft-2)', stroke: 'var(--accent)', 'stroke-width': 1.5 })] : []), steps(st)),
      table: { headers: [`Part cut by ${v.t}°`, 'Value'], rows: [['Arc length', num(r * t, 8)], ['Sector area', num((r * r * t) / 2, 8)], ['Chord length', num(clean(2 * r * Math.sin(t / 2)), 8)], ['Segment area', num(clean((r * r * (t - Math.sin(t))) / 2), 8)], ['Sector perimeter', num(r * t + 2 * r, 8)]], title: 'Arc, sector and segment', csvName: 'circle.csv' },
    };
  },
});

// ================================================================ coordinate geometry
const ptFields = (z = false): OptionSpec[] => [
  { key: 'x1', label: 'x₁', type: 'text', default: '1', mono: true, width: 'sm' }, { key: 'y1', label: 'y₁', type: 'text', default: '2', mono: true, width: 'sm' },
  ...(z ? [{ key: 'z1', label: 'z₁', type: 'text', default: '0', mono: true, width: 'sm', showIf: (v) => v.dim === '3' } as OptionSpec] : []),
  { key: 'x2', label: 'x₂', type: 'text', default: '7', mono: true, width: 'sm' }, { key: 'y2', label: 'y₂', type: 'text', default: '10', mono: true, width: 'sm' },
  ...(z ? [{ key: 'z2', label: 'z₂', type: 'text', default: '5', mono: true, width: 'sm', showIf: (v) => v.dim === '3' } as OptionSpec] : []),
];
const par = (f: Frac) => (f.sign < 0 || !f.isInt ? `(${f})` : f.toString());
/** Slope-intercept text such as "y = 3/2x − 1". */
function lineText(m: Frac, b: Frac): string {
  const mx = m.isZero ? '' : `${m.sign < 0 ? '−' : ''}${m.abs().isOne ? '' : m.isInt ? m.abs() : `(${m.abs()})`}x`;
  return `y = ${mx}${b.isZero ? (mx ? '' : '0') : mx ? ` ${b.sign < 0 ? '−' : '+'} ${b.abs()}` : b}`;
}
/** ax + by = c with whole numbers and a positive leading coefficient. */
function standard(a: Frac, b: Frac, c: Frac): string {
  const l = [a, b, c].reduce((s, f) => (s / bgcd(s, f.d)) * f.d, 1n);
  let v = [a, b, c].map((f) => f.mul(new Frac(l)).n);
  const g = v.reduce((s, q) => bgcd(s, q), 0n) || 1n;
  const sg = v[0] < 0n || (v[0] === 0n && v[1] < 0n) ? -g : g;
  v = v.map((q) => q / sg);
  const t = (q: bigint, n: string, first: boolean) => (q === 0n ? '' : `${first ? (q < 0n ? '−' : '') : q < 0n ? ' − ' : ' + '}${babs(q) === 1n ? '' : babs(q)}${n}`);
  const s = t(v[0], 'x', true);
  return `${s}${t(v[1], 'y', !s)} = ${minus(String(v[2]))}`;
}
function linePlot(o: { m?: Frac; b?: Frac; vx?: Frac; pts: { x: number; y: number; label?: string }[]; extra?: { m: Frac | null; b: Frac; x: Frac; color: string }[]; seg?: boolean }): HTMLElement {
  const xs = o.pts.map((p) => p.x), ys = o.pts.map((p) => p.y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const s = Math.max(4, Math.max(...xs) - cx, Math.max(...ys) - cy) * 1.6;
  const p = createPlot({ height: 320, equal: true, label: 'Line on a coordinate plane', filename: 'line-graph' });
  const m = o.m?.toNumber(), b = o.b?.toNumber();
  p.set({
    curves: [...(m !== undefined ? [{ fn: (q: number) => m * q + b!, dash: o.seg ? [6, 6] : undefined, width: o.seg ? 1.5 : 2.5 }] : []), ...(o.extra ?? []).filter((e) => e.m).map((e) => { const mm = e.m!.toNumber(), bb = e.b.toNumber(); return { fn: (q: number) => mm * q + bb, color: e.color, dash: [6, 5] }; })],
    vlines: [...(o.vx ? [{ x: o.vx.toNumber(), dash: [] as number[], color: '#6d5efc' }] : []), ...(o.extra ?? []).filter((e) => !e.m).map((e) => ({ x: e.x.toNumber(), color: e.color, dash: [6, 5] }))],
    segments: o.seg ? [{ x1: xs[0], y1: ys[0], x2: xs[1], y2: ys[1], width: 3.5 }] : [],
    points: o.pts,
  }, { xmin: cx - s, xmax: cx + s, ymin: cy - s, ymax: cy + s });
  return p.el;
}
const lab = (a: Frac, b: Frac) => `(${num(a.toNumber(), 5)}, ${num(b.toNumber(), 5)})`;
const slope = calcTool({
  formTitle: 'Two points', fields: ptFields(),
  compute: (v): CalcResult => {
    const [x1, y1, x2, y2] = ['x1', 'y1', 'x2', 'y2'].map((k) => Frac.parse(v[k], k));
    const dx = x2.sub(x1), dy = y2.sub(y1);
    if (dx.isZero && dy.isZero) throw new Error('The two points are the same, so no single line passes through them.');
    const pts = [{ x: x1.toNumber(), y: y1.toNumber(), label: lab(x1, y1) }, { x: x2.toNumber(), y: y2.toNumber(), label: lab(x2, y2) }];
    const st: Step[] = [['Rise: subtract the y values', `y₂ − y₁ = ${y2} − ${par(y1)} = ${dy}`], ['Run: subtract the x values', `x₂ − x₁ = ${x2} − ${par(x1)} = ${dx}`]];
    if (dx.isZero) return { results: [{ label: 'Slope', value: 'Undefined', big: true }, { label: 'Line', value: `x = ${x1}` }, { label: 'Angle', value: '90°' }], note: 'The run is 0, so the line is vertical.', element: wrap(linePlot({ vx: x1, pts }), steps(st)) };
    const m = dy.div(dx), b = y1.sub(m.mul(x1)), mn = m.toNumber();
    st.push(['Divide rise by run', `m = ${dy} ÷ ${par(dx)} = ${fracText(m)}`], ['Find where the line crosses the y-axis', `b = y₁ − m·x₁ = ${y1} − ${par(m)}·${par(x1)} = ${b}`]);
    return {
      results: [{ label: 'Slope m', value: m.toString(), big: true, hint: m.isInt ? undefined : num(mn, 9) }, { label: 'Equation', value: lineText(m, b) }, { label: 'Angle with the x-axis', value: `${num(clean(Math.atan(mn) / RAD), 7)}°` }, { label: 'Grade', value: `${num(mn * 100, 6)}%` }, { label: 'Perpendicular slope', value: m.isZero ? 'Undefined' : Frac.one.div(m).neg().toString() }, { label: 'Distance between points', value: num(Math.hypot(dx.toNumber(), dy.toNumber()), 8) }],
      note: m.isZero ? 'A slope of 0 means the line is horizontal.' : m.sign > 0 ? 'A positive slope rises from left to right.' : 'A negative slope falls from left to right.',
      element: wrap(linePlot({ m, b, pts }), steps(st)),
    };
  },
});
const distance = calcTool({
  formTitle: 'Two points',
  fields: [{ key: 'dim', label: 'Dimensions', type: 'segmented', options: [{ value: '2', label: '2D' }, { value: '3', label: '3D' }], default: '2' }, ...ptFields(true), { key: 'ratio', label: 'Divide the segment in the ratio (m:n)', type: 'text', default: '1:2', mono: true, hint: 'Point that splits it m:n, starting from the first point' }],
  compute: (v): CalcResult => {
    const ks = v.dim === '3' ? ['x', 'y', 'z'] : ['x', 'y'];
    const p = ks.map((k) => Frac.parse(v[`${k}1`], `${k}1`)), q = ks.map((k) => Frac.parse(v[`${k}2`], `${k}2`));
    const d = q.map((c, i) => c.sub(p[i])), sq = d.reduce((s, c) => s.add(c.mul(c)), Frac.zero), dist = Math.sqrt(sq.toNumber());
    const mid = p.map((c, i) => c.add(q[i]).div(new Frac(2)));
    const R = /^\s*([\d.]+)\s*[:/]\s*([\d.]+)\s*$/.exec(String(v.ratio));
    const res: Stat[] = [{ label: 'Distance', value: num(dist, 10), big: true, hint: Number.isInteger(dist) ? undefined : `√${sq.isInt ? sq : `(${sq})`}` }, { label: 'Midpoint', value: `(${mid.join(', ')})`, big: true }];
    let div: Frac[] | null = null;
    if (R) {
      const m = Frac.parse(R[1]), n = Frac.parse(R[2]);
      if (!m.add(n).isZero) { div = p.map((c, i) => n.mul(c).add(m.mul(q[i])).div(m.add(n))); res.push({ label: `Point dividing it ${R[1]}:${R[2]}`, value: `(${div.join(', ')})` }); }
    }
    res.push({ label: 'Grid (Manhattan) distance', value: num(d.reduce((s, c) => s + Math.abs(c.toNumber()), 0), 9) });
    const st: Step[] = [
      ['Differences', ks.map((k, i) => `Δ${k} = ${q[i]} − ${par(p[i])} = ${d[i]}`).join('\n')],
      ['Distance formula', `d = √(${ks.map((k) => `Δ${k}²`).join(' + ')}) = √(${d.map((c) => c.mul(c)).join(' + ')}) = √${sq.isInt ? sq : `(${sq})`} = ${num(dist, 10)}`],
      ['Midpoint: average each coordinate', ks.map((k, i) => `${k} = (${p[i]} + ${par(q[i])})/2 = ${mid[i]}`).join('\n')],
    ];
    const N = (f: Frac) => f.toNumber();
    return {
      results: res, note: R || !String(v.ratio).trim() ? undefined : 'Write the ratio as two numbers with a colon, such as 2:3.',
      element: wrap(ks.length === 2 && dist > 0 ? linePlot({ seg: true, pts: [{ x: N(p[0]), y: N(p[1]), label: lab(p[0], p[1]) }, { x: N(q[0]), y: N(q[1]), label: lab(q[0], q[1]) }, { x: N(mid[0]), y: N(mid[1]), label: 'M' }, ...(div ? [{ x: N(div[0]), y: N(div[1]), label: 'P' }] : [])] }) : null, steps(st)),
    };
  },
});
const lineEq = calcTool({
  formTitle: 'Line',
  fields: [
    { key: 'mode', label: 'I know', type: 'select', options: [{ value: 'pts', label: 'Two points' }, { value: 'ps', label: 'A point and the slope' }, { value: 'si', label: 'Slope and y-intercept' }, { value: 'int', label: 'x- and y-intercepts' }], default: 'pts' },
    { key: 'm', label: 'Slope m', type: 'text', default: '3/2', mono: true, showIf: (v) => v.mode === 'ps' || v.mode === 'si' },
    { key: 'b', label: 'y-intercept b', type: 'text', default: '-1', mono: true, showIf: (v) => v.mode === 'si' || v.mode === 'int' },
    { key: 'a', label: 'x-intercept a', type: 'text', default: '4', mono: true, showIf: (v) => v.mode === 'int' },
    { key: 'x1', label: 'x₁', type: 'text', default: '1', mono: true, showIf: (v) => v.mode === 'pts' || v.mode === 'ps' }, { key: 'y1', label: 'y₁', type: 'text', default: '2', mono: true, showIf: (v) => v.mode === 'pts' || v.mode === 'ps' },
    { key: 'x2', label: 'x₂', type: 'text', default: '4', mono: true, showIf: (v) => v.mode === 'pts' }, { key: 'y2', label: 'y₂', type: 'text', default: '-4', mono: true, showIf: (v) => v.mode === 'pts' },
    { key: 'px', label: 'Parallel and perpendicular lines through x', type: 'text', default: '0', mono: true }, { key: 'py', label: 'and y', type: 'text', default: '3', mono: true },
  ],
  compute: (v): CalcResult => {
    const F = (k: string) => Frac.parse(v[k], k);
    const st: Step[] = [];
    let m: Frac | null, b = Frac.zero, vx = Frac.zero;
    const pts: { x: number; y: number; label?: string }[] = [];
    const addP = (a: Frac, c: Frac) => pts.push({ x: a.toNumber(), y: c.toNumber(), label: lab(a, c) });
    if (v.mode === 'si') { m = F('m'); b = F('b'); addP(Frac.zero, b); st.push(['Put m and b into y = mx + b', lineText(m, b)]); }
    else if (v.mode === 'ps') { m = F('m'); const a = F('x1'), c = F('y1'); b = c.sub(m.mul(a)); addP(a, c); st.push(['Point-slope form', `y − ${par(c)} = ${par(m)}(x − ${par(a)})`], ['Solve for b', `b = y₁ − m·x₁ = ${c} − ${par(m)}·${par(a)} = ${b}`]); }
    else {
      const [a, c, d, e] = v.mode === 'int' ? [F('a'), Frac.zero, Frac.zero, F('b')] : [F('x1'), F('y1'), F('x2'), F('y2')];
      if (a.eq(d) && c.eq(e)) throw new Error(v.mode === 'int' ? 'If both intercepts are 0, the line passes through the origin and its slope is unknown.' : 'The two points must be different.');
      addP(a, c); addP(d, e);
      if (a.eq(d)) { m = null; vx = a; st.push(['Both x values are equal, so the line is vertical', `x = ${a}`]); }
      else { m = e.sub(c).div(d.sub(a)); b = c.sub(m.mul(a)); st.push(['Slope', `m = (${e} − ${par(c)}) / (${d} − ${par(a)}) = ${m}`], ['Intercept', `b = ${c} − ${par(m)}·${par(a)} = ${b}`]); }
    }
    const px = F('px'), py = F('py');
    const thru = (k: Frac | null) => (k ? { m: k, b: py.sub(k.mul(px)), x: px } : { m: null, b: Frac.zero, x: px });
    const pll = thru(m), prp = thru(m === null ? Frac.zero : m.isZero ? null : Frac.one.div(m).neg());
    const show = (l: ReturnType<typeof thru>) => (l.m ? lineText(l.m, l.b) : `x = ${l.x}`);
    const std = m ? standard(m.neg(), Frac.one, b) : standard(Frac.one, Frac.zero, vx);
    if (m) st.push(['Slope-intercept form', lineText(m, b)]);
    st.push(['Standard form with whole numbers', std], ['A parallel line keeps the slope. A perpendicular line uses −1/m', `parallel: ${show(pll)}`, `perpendicular: ${show(prp)}`]);
    const dnum = m ? Math.abs(m.mul(px).sub(py).add(b).toNumber()) / Math.hypot(m.toNumber(), 1) : Math.abs(px.sub(vx).toNumber());
    return {
      results: [
        { label: 'Equation', value: m ? lineText(m, b) : `x = ${vx}`, big: true }, { label: 'Standard form', value: std, big: true },
        { label: 'Slope', value: m ? m.toString() : 'Undefined' }, { label: 'y-intercept', value: m ? b.toString() : vx.isZero ? 'Every y' : 'None' }, { label: 'x-intercept', value: m ? (m.isZero ? (b.isZero ? 'Every x' : 'None') : b.neg().div(m).toString()) : vx.toString() },
        { label: `Parallel through (${px}, ${py})`, value: show(pll) }, { label: `Perpendicular through (${px}, ${py})`, value: show(prp) }, { label: `Distance from (${px}, ${py})`, value: num(dnum, 8) },
      ],
      element: wrap(linePlot({ m: m ?? undefined, b, vx: m ? undefined : vx, pts: [...pts, { x: px.toNumber(), y: py.toNumber(), label: 'P' }], extra: [{ ...pll, color: '#0d9f6e' }, { ...prp, color: '#e08700' }] }), h('div', { class: 'tk-hint' }, 'Solid: your line. Green dashes: parallel. Orange dashes: perpendicular.'), steps(st)),
    };
  },
});

export default {
  'triangle-calculator': triangle,
  'pythagorean-calculator': pythagorean,
  'trigonometry-calculator': trig,
  'unit-circle': unitCircle,
  'area-calculator-shapes': shapeTool(AREA, 'Area'),
  'perimeter-calculator': shapeTool(PERI, 'Perimeter'),
  'volume-calculator-shapes': volume,
  'circle-calculator': circle,
  'slope-calculator': slope,
  'distance-midpoint-calculator': distance,
  'line-equation-calculator': lineEq,
} satisfies Record<string, ToolMount>;

