import type { ToolMount } from '../types';
import { type CalcResult, type OptionValues } from '../../lib/factories';
import { renderOptions } from '../../lib/options';
import { h, stack, panel, notice, setChildren, statGrid, table, copyButton, debounce, type Stat } from '../../lib/ui';
import { calcTool, num, need, clean, steps, wrap, createPlot, svg, svgRoot, svgButtons, text, sup, type Step } from './_math-core';

const M = (...m: string[]) => (v: OptionValues) => m.includes(v.op ?? v.mode);

// ================================================================ complex numbers
type C = [number, number];
function parseC(src: string, label: string): C {
  const s = String(src).replace(/[−–]/g, '-').replace(/\s+/g, '').replace(/[jJI]/g, 'i').replace(/\*/g, '');
  if (!s) throw new Error(`Enter a complex number for ${label}.`);
  const parts = s.match(/[-+]?[^-+]+/g) ?? [];
  if (parts.join('') !== s) throw new Error(`"${src}" is not a complex number. Use a form like 3+4i.`);
  const out: C = [0, 0];
  for (const p of parts) {
    const im = p.includes('i'), t = p.replace('i', ''), v = im && /^[-+]?$/.test(t) ? Number(`${t}1`) : /^[-+]?(\d+\.?\d*|\.\d+)(\/\d+)?$/.test(t) ? (t.includes('/') ? Number(t.split('/')[0]) / Number(t.split('/')[1]) : Number(t)) : NaN;
    if (!Number.isFinite(v)) throw new Error(`"${src}" is not a complex number. Use a form like 3+4i.`);
    out[im ? 1 : 0] += v;
  }
  return out;
}
const showC = ([a, b]: C, sig = 9) => {
  const s = Math.max(Math.abs(a), Math.abs(b)), re = Math.abs(a) < s * 1e-13 ? 0 : a, im = Math.abs(b) < s * 1e-13 ? 0 : b;
  if (!im) return num(re, sig);
  const t = Math.abs(im) === 1 ? 'i' : `${num(Math.abs(im), sig)}i`;
  return re ? `${num(re, sig)} ${im < 0 ? '−' : '+'} ${t}` : `${im < 0 ? '−' : ''}${t}`;
};
const cm = (a: C, b: C): C => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const mod = (a: C) => Math.hypot(a[0], a[1]), arg = (a: C) => (a[1] === 0 ? (a[0] < 0 ? Math.PI : 0) : Math.atan2(a[1], a[0]));
const complex = calcTool({
  fields: [
    { key: 'op', label: 'Operation', type: 'select', options: [{ value: 'add', label: 'z + w' }, { value: 'sub', label: 'z − w' }, { value: 'mul', label: 'z × w' }, { value: 'div', label: 'z ÷ w' }, { value: 'pow', label: 'zⁿ (power)' }, { value: 'root', label: 'n-th roots of z' }, { value: 'info', label: 'Properties of z only' }], default: 'mul' },
    { key: 'z', label: 'z', type: 'text', default: '3+4i', mono: true, hint: 'Examples: 2-5i, -i, 1/2+3i' }, { key: 'w', label: 'w', type: 'text', default: '1-2i', mono: true, showIf: M('add', 'sub', 'mul', 'div') },
    { key: 'n', label: 'n', type: 'number', default: 3, step: 1, showIf: M('pow', 'root') }, { key: 'u', label: 'Angles in', type: 'segmented', options: [{ value: 'deg', label: 'Degrees' }, { value: 'rad', label: 'Radians' }], default: 'deg' },
  ],
  compute: (v): CalcResult => {
    const z = parseC(v.z, 'z'), deg = v.u === 'deg', A = (t: number) => (deg ? `${num(clean((t * 180) / Math.PI), 8)}°` : `${num(clean(t), 8)} rad`), polar = (c: C) => `${num(mod(c), 8)} ∠ ${A(arg(c))}`;
    const st: Step[] = [];
    let r: C[] = [z];
    const two = M('add', 'sub', 'mul', 'div')(v), w: C = two ? parseC(v.w, 'w') : [0, 0], p = (x: number) => (x < 0 ? `(${num(x)})` : num(x));
    const [a, b] = z, [c, d] = w;
    if (v.op === 'add' || v.op === 'sub') { const g = v.op === 'add' ? 1 : -1; r = [[a + g * c, b + g * d]]; st.push([`${g > 0 ? 'Add' : 'Subtract'} the real parts and the imaginary parts separately`, `(${num(a)} ${g > 0 ? '+' : '−'} ${p(c)}) + (${num(b)} ${g > 0 ? '+' : '−'} ${p(d)})i = ${showC(r[0])}`]); }
    else if (v.op === 'mul') { r = [cm(z, w)]; st.push(['Expand the brackets and use i² = −1', '(a + bi)(c + di) = (ac − bd) + (ad + bc)i'], ['Put in the numbers', `(${p(a)}·${p(c)} − ${p(b)}·${p(d)}) + (${p(a)}·${p(d)} + ${p(b)}·${p(c)})i = ${showC(r[0])}`]); }
    else if (v.op === 'div') { const q = c * c + d * d; if (q === 0) throw new Error('Division by zero is not defined.'); const t = cm(z, [c, -d]); r = [[t[0] / q, t[1] / q]]; st.push(['Multiply the top and bottom by the conjugate of w', `conjugate of w = ${showC([c, -d])}`], ['Top and bottom', `(${showC(t)}) / (${p(c)}² + ${p(d)}²) = (${showC(t)}) / ${num(q)}`], ['Divide each part', showC(r[0])]); }
    else if (v.op === 'pow') { const n = need(v.n, 'n', { min: -200, max: 200, int: true }); if (n < 0 && mod(z) === 0) throw new Error('0 cannot be raised to a negative power.'); let t: C = [1, 0]; for (let i = 0; i < Math.abs(n); i++) t = cm(t, z); if (n < 0) { const q = t[0] ** 2 + t[1] ** 2; t = [t[0] / q, -t[1] / q]; } r = [t]; st.push(['Write z in polar form', polar(z)], ["De Moivre's theorem: raise the modulus to n and multiply the angle by n", `|z|${sup(n)} = ${num(mod(z) ** n, 8)},   angle = ${num(n)} × ${A(arg(z))}`], ['Convert back to a + bi', showC(t)]); }
    else if (v.op === 'root') { const n = need(v.n, 'n', { min: 2, max: 24, int: true }), m = mod(z) ** (1 / n); r = Array.from({ length: n }, (_, k): C => { const t = (arg(z) + 2 * Math.PI * k) / n; return [m * Math.cos(t), m * Math.sin(t)]; }); st.push(['Write z in polar form', polar(z)], [`Take the ${n === 2 ? 'square' : n === 3 ? 'cube' : `${n}th`} root of the modulus and divide the angle by ${n}`, `modulus ${num(m, 9)}, first angle ${A(arg(z) / n)}`], [`Add 360°/${n} = ${num(360 / n, 6)}° each time to get all ${n} roots`, r.slice(0, 8).map((q, k) => `k = ${k}: ${showC(q, 7)}`).join('\n')]); }
    if (r.some((q) => !q.every(Number.isFinite))) throw new Error('The result is too large to display.');
    const all = [z, ...(two ? [w] : []), ...(v.op === 'info' ? [] : r)], lim = Math.max(1, ...all.flat().map(Math.abs)) * 1.25, pl = createPlot({ height: 340, equal: true, label: 'Complex plane', filename: 'complex-plane' });
    pl.set({ segments: [...(v.op === 'info' ? [] : r.map((q) => ({ x1: 0, y1: 0, x2: q[0], y2: q[1], color: '#0d9f6e', arrow: true }))), { x1: 0, y1: 0, x2: a, y2: b, color: '#3d7ae5', arrow: true }, ...(two ? [{ x1: 0, y1: 0, x2: c, y2: d, color: '#e5484d', arrow: true }] : [])], points: [{ x: a, y: b, label: 'z', color: '#3d7ae5' }, ...(two ? [{ x: c, y: d, label: 'w', color: '#e5484d' }] : []), ...(v.op === 'info' ? [] : r.map((q, i) => ({ x: q[0], y: q[1], label: r.length > 1 ? `${i}` : 'result', color: '#0d9f6e' })))] }, { xmin: -lim, xmax: lim, ymin: -lim, ymax: lim });
    const R = r[0], res: Stat[] = v.op === 'info' ? [] : [{ label: v.op === 'root' ? 'Principal root' : 'Result', value: showC(R), big: true, hint: polar(R) }];
    res.push({ label: 'Modulus |z|', value: num(mod(z), 9), big: v.op === 'info' }, { label: 'Argument of z', value: mod(z) ? A(arg(z)) : 'undefined' }, { label: 'Conjugate of z', value: showC([a, -b]) });
    if (v.op === 'info') res.push({ label: 'Polar form', value: polar(z) }, { label: 'Exponential form', value: `${num(mod(z), 7)}·e^(${num(clean(arg(z)), 7)}i)` }, { label: '1/z', value: mod(z) ? showC([a / (a * a + b * b), -b / (a * a + b * b)]) : 'undefined' });
    return { results: res, element: wrap(pl.el, st.length ? steps(st) : null), table: v.op === 'root' ? { headers: ['k', 'Root', 'Angle'], rows: r.map((q, i) => [i, showC(q), A(arg(q))]), title: 'All roots', csvName: 'complex-roots.csv' } : undefined };
  },
});

// ================================================================ vectors
const parseV = (s: string, l: string): number[] => {
  const v = String(s).replace(/[−–]/g, '-').replace(/[()<>[\]]/g, ' ').trim().split(/[\s,;]+/).filter(Boolean).map(Number);
  if (v.length < 2 || v.length > 10 || !v.every(Number.isFinite)) throw new Error(`Enter vector ${l} as 2 to 10 numbers separated by commas, such as 3, -1, 2.`);
  return v;
};
const showV = (v: number[]) => `(${v.map((x) => num(clean(x), 7)).join(', ')})`;
const vector = calcTool({
  fields: [{ key: 'a', label: 'Vector a', type: 'text', default: '2, -1, 3', mono: true, hint: '2D, 3D or longer, separated by commas' }, { key: 'b', label: 'Vector b', type: 'text', default: '4, 2, -1', mono: true }, { key: 'k', label: 'Scalar k', type: 'number', default: 2 }, { key: 'm', label: 'Scalar m', type: 'number', default: -1 }],
  compute: (v): CalcResult => {
    const a = parseV(v.a, 'a'), b = parseV(v.b, 'b');
    if (a.length !== b.length) throw new Error(`Both vectors need the same number of components (now ${a.length} and ${b.length}).`);
    const k = need(v.k, 'k'), m = need(v.m, 'm'), n = a.length, z = (f: (x: number, y: number) => number) => a.map((x, i) => f(x, b[i]));
    const dot = z((x, y) => x * y).reduce((s, x) => s + x, 0), la = Math.hypot(...a), lb = Math.hypot(...b), p = (x: number) => (x < 0 ? `(${num(x)})` : num(x));
    const cr = n === 3 ? [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] : null, cos = la && lb ? Math.max(-1, Math.min(1, dot / (la * lb))) : NaN, area = Math.sqrt(Math.max(0, la * la * lb * lb - dot * dot)), ang = area < 1e-7 * la * lb ? (dot > 0 ? 0 : 180) : (Math.acos(cos) * 180) / Math.PI;
    const tiny = 1e-12 * Math.max(1, la * lb);
    const rel = !la || !lb ? 'One vector is zero' : Math.abs(dot) < tiny ? 'Perpendicular' : area < 1e-7 * la * lb ? (dot > 0 ? 'Parallel, same direction' : 'Parallel, opposite direction') : dot > 0 ? 'Acute angle' : 'Obtuse angle';
    const rows: string[][] = [['a + b', showV(z((x, y) => x + y))], ['a − b', showV(z((x, y) => x - y))], [`${num(k)}a + ${p(m)}b`, showV(z((x, y) => k * x + m * y))], ['Unit vector of a', la ? showV(a.map((x) => x / la)) : 'undefined'], ['Unit vector of b', lb ? showV(b.map((x) => x / lb)) : 'undefined'], ['Projection of a onto b', lb ? showV(b.map((x) => (x * dot) / (lb * lb))) : 'undefined'], ['Projection of b onto a', la ? showV(a.map((x) => (x * dot) / (la * la))) : 'undefined'], ['Scalar component of a along b', lb ? num(dot / lb, 9) : 'undefined'], ['Distance between the tips', num(Math.hypot(...z((x, y) => x - y)), 9)], ['Parallelogram area', num(clean(area), 9)], ['Triangle area', num(clean(area / 2), 9)]];
    if (cr) rows.push(['b × a', showV(cr.map((x) => -x))]);
    if (n === 2) rows.push(['2D cross product a₁b₂ − a₂b₁', num(clean(a[0] * b[1] - a[1] * b[0]), 9)]);
    const st: Step[] = [['Dot product', `a · b = ${a.map((x, i) => `${p(x)}·${p(b[i])}`).join(' + ')} = ${num(clean(dot), 9)}`], ['Lengths', `|a| = √(${a.map((x) => `${p(x)}²`).join(' + ')}) = ${num(la, 9)}`, `|b| = √(${b.map((x) => `${p(x)}²`).join(' + ')}) = ${num(lb, 9)}`]];
    if (Number.isFinite(cos)) st.push(['Angle', `cos θ = (a · b) / (|a||b|) = ${num(cos, 8)}`, `θ = ${num(clean(ang), 8)}°`]);
    if (cr) st.push(['Cross product', `x: ${p(a[1])}·${p(b[2])} − ${p(a[2])}·${p(b[1])} = ${num(clean(cr[0]))}\ny: ${p(a[2])}·${p(b[0])} − ${p(a[0])}·${p(b[2])} = ${num(clean(cr[1]))}\nz: ${p(a[0])}·${p(b[1])} − ${p(a[1])}·${p(b[0])} = ${num(clean(cr[2]))}`]);
    let g: HTMLElement | null = null;
    if (n === 2) { const s = z((x, y) => x + y), L = Math.max(1, ...[...a, ...b, ...s].map(Math.abs)) * 1.3, pl = createPlot({ height: 320, equal: true, label: 'Vectors a, b and a + b', filename: 'vectors' }), sg = (x1: number, y1: number, q: number[], color: string, dash?: number[]) => ({ x1, y1, x2: x1 + q[0], y2: y1 + q[1], color, arrow: !dash, dash, width: dash ? 1.5 : 2.5 }); pl.set({ segments: [sg(a[0], a[1], b, '#e5484d', [5, 5]), sg(b[0], b[1], a, '#3d7ae5', [5, 5]), sg(0, 0, s, '#0d9f6e'), sg(0, 0, a, '#3d7ae5'), sg(0, 0, b, '#e5484d')], points: [{ x: a[0], y: a[1], label: 'a', r: 2, color: '#3d7ae5' }, { x: b[0], y: b[1], label: 'b', r: 2, color: '#e5484d' }, { x: s[0], y: s[1], label: 'a + b', r: 2, color: '#0d9f6e' }] }, { xmin: -L, xmax: L, ymin: -L, ymax: L }); g = pl.el; }
    return { results: [{ label: 'Dot product a · b', value: num(clean(dot), 9), big: true }, ...(cr ? [{ label: 'Cross product a × b', value: showV(cr), big: true }] : []), { label: '|a|', value: num(la, 9) }, { label: '|b|', value: num(lb, 9) }, { label: 'Angle between', value: Number.isFinite(cos) ? `${num(clean(ang), 7)}°` : 'undefined', hint: rel }], element: wrap(g, steps(st)), table: { headers: ['Operation', 'Result'], rows, title: 'More results', csvName: 'vectors.csv' } };
  },
});

// ================================================================ truth tables
type B = { k: 'v'; n: string } | { k: 'c'; v: boolean } | { k: 'not'; x: B } | { k: 'op'; o: string; l: B; r: B };
const LOGIC: Record<string, (a: boolean, b: boolean) => boolean> = { '∧': (a, b) => a && b, '∨': (a, b) => a || b, '⊕': (a, b) => a !== b, '→': (a, b) => !a || b, '↔': (a, b) => a === b, '↑': (a, b) => !(a && b), '↓': (a, b) => !(a || b) };
function parseLogic(src: string): B {
  const WORDS: Record<string, string> = { and: '∧', or: '∨', not: '¬', xor: '⊕', nand: '↑', nor: '↓', xnor: '↔', implies: '→', iff: '↔', true: '1', false: '0' };
  const tk: string[] = [];
  const re = /\s*(<->|<=>|->|=>|&&|\|\||==|!=|[A-Za-z]\w*|[∧∨¬⊕→↔↑↓⇒⇔⊻~!&|^*+·()01'])/y;
  const MAP: Record<string, string> = { '<->': '↔', '<=>': '↔', '⇔': '↔', '==': '↔', '!=': '⊕', '->': '→', '=>': '→', '⇒': '→', '&&': '∧', '&': '∧', '*': '∧', '·': '∧', '||': '∨', '|': '∨', '+': '∨', '^': '⊕', '⊻': '⊕', '~': '¬', '!': '¬' };
  const s = src.replace(/[[{]/g, '(').replace(/[\]}]/g, ')').trim();
  if (!s) throw new Error('Enter a logic expression such as (p and q) -> r.');
  while (re.lastIndex < s.length) { const at = re.lastIndex, m = re.exec(s); if (!m) throw new Error(`Unexpected "${s.slice(at).trim()[0]}".`); const t = m[1]; tk.push(MAP[t] ?? WORDS[t.toLowerCase()] ?? t); }
  let i = 0;
  const LV = [['↔'], ['→'], ['∨', '↓'], ['⊕'], ['∧', '↑']];
  const lvl = (n: number): B => {
    if (n === LV.length) return un();
    let l = lvl(n + 1);
    if (n === 1) { if (tk[i] === '→') { i++; return { k: 'op', o: '→', l, r: lvl(1) }; } return l; }
    while (LV[n].includes(tk[i])) { const o = tk[i++]; l = { k: 'op', o, l, r: lvl(n + 1) }; }
    return l;
  };
  const un = (): B => { if (tk[i] === '¬') { i++; return { k: 'not', x: un() }; } let a = at(); while (tk[i] === "'") { i++; a = { k: 'not', x: a }; } return a; };
  const at = (): B => { const t = tk[i++]; if (t === undefined) throw new Error('The expression ends too early.'); if (t === '(') { const x = lvl(0); if (tk[i++] !== ')') throw new Error('A closing bracket is missing.'); return x; } if (t === '1' || t === '0') return { k: 'c', v: t === '1' }; if (/^[A-Za-z]/.test(t)) return { k: 'v', n: t }; throw new Error(`Unexpected "${t}".`); };
  const r = lvl(0);
  if (i < tk.length) throw new Error(/^[A-Za-z(]/.test(tk[i]) ? `An operator is missing before "${tk[i]}".` : `Unexpected "${tk[i]}".`);
  return r;
}
const showB = (b: B, top = true): string => (b.k === 'v' ? b.n : b.k === 'c' ? (b.v ? 'T' : 'F') : b.k === 'not' ? `¬${showB(b.x, false)}` : top ? `${showB(b.l, false)} ${b.o} ${showB(b.r, false)}` : `(${showB(b.l, false)} ${b.o} ${showB(b.r, false)})`);
const evB = (b: B, e: Record<string, boolean>): boolean => (b.k === 'v' ? e[b.n] : b.k === 'c' ? b.v : b.k === 'not' ? !evB(b.x, e) : LOGIC[b.o](evB(b.l, e), evB(b.r, e)));
const truth = calcTool({
  layout: 'stack', formTitle: 'Logic expression',
  fields: [{ key: 'e', label: 'Expression', type: 'text', default: '(p -> q) and (q -> r) -> (p -> r)', mono: true, width: 'full', hint: 'and or not xor nand nor, or symbols: & | ! ^ -> <-> ∧ ∨ ¬ ⊕ → ↔. Constants: true, false. Up to 8 variables.' }, { key: 'e2', label: 'Compare with a second expression (optional)', type: 'text', mono: true, width: 'full', placeholder: 'not p or q' }, { key: 's', label: 'Show values as', type: 'segmented', options: ['T / F', '1 / 0'], default: 'T / F' }, { key: 'o', label: 'Start with', type: 'segmented', options: [{ value: 't', label: 'True' }, { value: 'f', label: 'False' }], default: 't' }, { key: 'mid', label: 'Show intermediate steps', type: 'checkbox', default: true }],
  compute: (v): CalcResult => {
    const f = parseLogic(String(v.e)), g = String(v.e2 ?? '').trim() ? parseLogic(String(v.e2)) : null;
    const vars = new Set<string>(), subs: B[] = [];
    const walk = (b: B) => { if (b.k === 'v') vars.add(b.n); else if (b.k === 'not') { walk(b.x); subs.push(b); } else if (b.k === 'op') { walk(b.l); walk(b.r); subs.push(b); } };
    walk(f); if (g) walk(g);
    const vs = [...vars].sort();
    if (vs.length > 8) throw new Error(`Use at most 8 variables (found ${vs.length}).`);
    const cols: B[] = [], seen = new Set<string>();
    const main = showB(f), other = g ? showB(g) : '';
    if (v.mid) for (const s of subs) { const k = showB(s); if (k !== main && k !== other && !seen.has(k)) { seen.add(k); cols.push(s); } }
    const N = 2 ** vs.length, rows: string[][] = [], T: boolean[] = [], T2: boolean[] = [], mt: string[] = [], Mt: string[] = [], [yes, no] = v.s === '1 / 0' ? ['1', '0'] : ['T', 'F'];
    for (let i = 0; i < N; i++) {
      const e: Record<string, boolean> = {};
      vs.forEach((n, j) => { const bit = ((i >> (vs.length - 1 - j)) & 1) === 1; e[n] = v.o === 't' ? !bit : bit; });
      const r = evB(f, e); T.push(r);
      const r2 = g ? evB(g, e) : false; if (g) T2.push(r2);
      rows.push([...vs.map((n) => (e[n] ? yes : no)), ...cols.map((c) => (evB(c, e) ? yes : no)), r ? yes : no, ...(g ? [r2 ? yes : no] : [])]);
      if (r) mt.push(vs.length > 1 ? `(${vs.map((n) => (e[n] ? n : `¬${n}`)).join(' ∧ ')})` : vs.map((n) => (e[n] ? n : `¬${n}`)).join('')); else Mt.push(vs.length > 1 ? `(${vs.map((n) => (e[n] ? `¬${n}` : n)).join(' ∨ ')})` : vs.map((n) => (e[n] ? `¬${n}` : n)).join(''));
    }
    const tc = T.filter(Boolean).length, kind = tc === N ? 'Tautology' : tc === 0 ? 'Contradiction' : 'Contingency';
    const res: Stat[] = [{ label: 'Type', value: kind, big: true, hint: tc === N ? 'Always true' : tc === 0 ? 'Never true' : 'True for some rows' }, { label: 'True rows', value: `${tc} of ${N}` }, { label: 'Read as', value: main }];
    if (g) { const eq = T.every((x, i) => x === T2[i]), im = T.every((x, i) => !x || T2[i]), mi = T2.every((x, i) => !x || T[i]); res.push({ label: 'Compared with the second', value: eq ? 'Equivalent' : im ? 'First implies second' : mi ? 'Second implies first' : 'Not equivalent', big: true }); }
    const nf = (l: string, s: string) => h('div', { class: 'tk-col', style: 'gap:4px' }, h('div', { class: 'tk-row between' }, h('strong', { style: 'font-size:14px' }, l), copyButton(() => s)), h('div', { style: 'font-family:var(--mono);font-size:14px;max-height:140px;overflow:auto;overflow-wrap:anywhere;color:var(--text-2)' }, s));
    return { results: res, table: { headers: [...vs, ...cols.map((c) => showB(c)), main, ...(g ? [other] : [])], rows, title: 'Truth table', csvName: 'truth-table.csv' }, element: vs.length ? wrap(nf('Disjunctive normal form (from the true rows)', mt.join(' ∨ ') || 'F'), nf('Conjunctive normal form (from the false rows)', Mt.join(' ∧ ') || 'T')) : undefined };
  },
});

// ================================================================ sets
/** Comma or newline separated items; ranges such as 1..5 are expanded. */
function parseSet(s: string): string[] {
  const out = new Set<string>();
  for (const raw of String(s ?? '').replace(/^\s*\{|\}\s*$/g, '').split(/[,;\n]+/)) {
    const t = raw.trim();
    if (!t) continue;
    const r = /^(-?\d+)\s*(?:\.\.\.?|…)\s*(-?\d+)$/.exec(t);
    if (r) { const a = Number(r[1]), b = Number(r[2]); if (Math.abs(b - a) > 2000) throw new Error('A range can contain at most 2,000 numbers.'); for (let i = Math.min(a, b); i <= Math.max(a, b); i++) out.add(String(i)); } else out.add(t);
  }
  return [...out].sort((a, b) => { const x = Number(a), y = Number(b); return Number.isFinite(x) && Number.isFinite(y) ? x - y : a.localeCompare(b, undefined, { numeric: true }); });
}
const showS = (s: string[], max = 300) => (s.length ? `{${s.slice(0, max).join(', ')}${s.length > max ? ', …' : ''}}` : '∅');
const sets = calcTool({
  fields: [{ key: 'a', label: 'Set A', type: 'textarea', rows: 2, default: '1, 2, 3, 4, 5', hint: 'Numbers or words. 1..10 makes a range.' }, { key: 'b', label: 'Set B', type: 'textarea', rows: 2, default: '4, 5, 6, 7' }, { key: 'c', label: 'Set C (optional)', type: 'textarea', rows: 2 }, { key: 'u', label: 'Universal set (optional)', type: 'textarea', rows: 2, default: '1..10', hint: 'Needed for complements' }],
  compute: (v): CalcResult => {
    const A = parseSet(v.a), B = parseSet(v.b), C = parseSet(v.c), U = parseSet(v.u), hasC = String(v.c ?? '').trim() !== '', inU = new Set(U), missing = U.length ? [...new Set([...A, ...B, ...C])].filter((t) => !inU.has(t)) : [], hasU = U.length > 0 && !missing.length;
    const sort = (s: string[]) => parseSetKeep(s), and = (x: string[], y: string[]) => { const s = new Set(y); return x.filter((t) => s.has(t)); }, or = (x: string[], y: string[]) => sort([...new Set([...x, ...y])]), minus = (x: string[], y: string[]) => { const s = new Set(y); return x.filter((t) => !s.has(t)); };
    const rows: [string, string[]][] = [['A ∪ B (union)', or(A, B)], ['A ∩ B (intersection)', and(A, B)], ['A − B (difference)', minus(A, B)], ['B − A (difference)', minus(B, A)], ['A △ B (symmetric difference)', or(minus(A, B), minus(B, A))]];
    if (hasU) rows.push(["A′ (complement)", minus(U, A)], ["B′ (complement)", minus(U, B)], ['(A ∪ B)′', minus(U, or(A, B))], ['(A ∩ B)′', minus(U, and(A, B))]);
    if (hasC) rows.push(['A ∪ B ∪ C', or(or(A, B), C)], ['A ∩ B ∩ C', and(and(A, B), C)], ['A ∩ C', and(A, C)], ['B ∩ C', and(B, C)], ['(A ∪ B) ∩ C', and(or(A, B), C)], ['A ∪ (B ∩ C)', or(A, and(B, C))], ['A − (B ∪ C)', minus(A, or(B, C))]);
    const sub = !minus(A, B).length, sup2 = !minus(B, A).length;
    const pow = A.length <= 8 ? Array.from({ length: 2 ** A.length }, (_, i) => A.filter((_, j) => (i >> j) & 1)).sort((x, y) => x.length - y.length) : null, cart = A.length * B.length <= 200 ? A.flatMap((x) => B.map((y) => `(${x}, ${y})`)) : null;
    const box = (t: string, s: string) => h('details', { style: 'border:1px solid var(--border);border-radius:var(--radius-sm);padding:10px 14px' }, h('summary', { style: 'cursor:pointer;font-weight:600;font-size:14px' }, t), h('div', { style: 'font-family:var(--mono);font-size:14px;margin-top:8px;max-height:260px;overflow:auto;overflow-wrap:anywhere;color:var(--text-2)' }, s));
    return {
      results: [{ label: 'A ∪ B', value: showS(rows[0][1], 30), big: true }, { label: 'A ∩ B', value: showS(rows[1][1], 30), big: true }, { label: 'Sizes', value: `|A| = ${A.length}, |B| = ${B.length}${hasC ? `, |C| = ${C.length}` : ''}` }, { label: 'Relation', value: sub && sup2 ? 'A = B' : sub ? 'A ⊂ B' : sup2 ? 'B ⊂ A' : rows[1][1].length ? 'Overlapping' : 'Disjoint' }],
      note: missing.length ? `Complements are hidden because the universal set does not contain ${missing.slice(0, 8).join(', ')}${missing.length > 8 ? ', …' : ''}.` : undefined,
      table: { headers: ['Operation', 'Result', 'Size'], rows: rows.map(([l, s]) => [l, showS(s), s.length]), title: 'All operations', csvName: 'set-operations.csv' },
      element: wrap(box(`Power set of A (${A.length > 50 ? `2${sup(A.length)}` : num(2 ** A.length)} ${A.length ? 'subsets' : 'subset'})`, pow ? pow.map((s) => showS(s)).join('  ') : 'Listed for sets with up to 8 elements.'), box(`Cartesian product A × B (${num(A.length * B.length)} pairs)`, cart ? cart.join('  ') || '∅' : 'Listed when there are 200 pairs or fewer.')),
    };
  },
});
function parseSetKeep(s: string[]): string[] { return [...s].sort((a, b) => { const x = Number(a), y = Number(b); return Number.isFinite(x) && Number.isFinite(y) ? x - y : a.localeCompare(b, undefined, { numeric: true }); }); }

// ================================================================ venn diagram
const venn: ToolMount = (root) => {
  const pic = h('div'), info = h('div', { class: 'tk-col' });
  let cur: SVGSVGElement | null = null;
  const three = (v: OptionValues) => v.n === '3', items = (v: OptionValues) => v.src === 'items';
  const opt = renderOptions([
    { key: 'n', label: 'Circles', type: 'segmented', options: [{ value: '2', label: '2 sets' }, { value: '3', label: '3 sets' }], default: '3' },
    { key: 'title', label: 'Title', type: 'text', default: 'Favourite sports' },
    { key: 'src', label: 'Fill from', type: 'segmented', options: [{ value: 'items', label: 'Lists of items' }, { value: 'text', label: 'Text per region' }], default: 'items' },
    { key: 'la', label: 'Name of set A', type: 'text', default: 'Cricket' }, { key: 'a', label: 'Items in A', type: 'textarea', rows: 2, default: 'Asha, Ben, Chen, Dev, Eva', showIf: items },
    { key: 'lb', label: 'Name of set B', type: 'text', default: 'Football' }, { key: 'b', label: 'Items in B', type: 'textarea', rows: 2, default: 'Chen, Dev, Farah, Gita', showIf: items },
    { key: 'lc', label: 'Name of set C', type: 'text', default: 'Tennis', showIf: three }, { key: 'c', label: 'Items in C', type: 'textarea', rows: 2, default: 'Dev, Eva, Gita, Hugo', showIf: (v) => three(v) && items(v) },
    { key: 'show', label: 'Show in each region', type: 'segmented', options: [{ value: 'items', label: 'Items' }, { value: 'count', label: 'Counts' }], default: 'items', showIf: items },
    ...([['tA', 'Only A', '12'], ['tB', 'Only B', '9'], ['tAB', 'A and B', '5']] as const).map(([key, label, d]) => ({ key, label, type: 'textarea' as const, rows: 1, default: d, showIf: (v: OptionValues) => !items(v) })),
    ...([['tC', 'Only C', '7'], ['tAC', 'A and C', '4'], ['tBC', 'B and C', '3'], ['tABC', 'A, B and C', '2']] as const).map(([key, label, d]) => ({ key, label, type: 'textarea' as const, rows: 1, default: d, showIf: (v: OptionValues) => !items(v) && three(v) })),
    { key: 'out', label: 'Text outside the circles', type: 'text', default: '' },
    { key: 'ca', label: 'Colour A', type: 'color', default: '#3d7ae5' }, { key: 'cb', label: 'Colour B', type: 'color', default: '#e5484d' }, { key: 'cc', label: 'Colour C', type: 'color', default: '#0d9f6e', showIf: three },
  ], debounce(() => draw(), 80), { stack: true });
  function draw() {
    try {
      const v = opt.values, t3 = three(v), reg: Record<string, string[]> = { A: [], B: [], C: [], AB: [], AC: [], BC: [], ABC: [] };
      if (items(v)) {
        const S = [parseSet(v.a), parseSet(v.b), t3 ? parseSet(v.c) : []];
        for (const x of new Set(S.flat())) reg[['A', 'B', 'C'].filter((_, i) => S[i].includes(x)).join('')].push(x);
        const nm = [v.la || 'A', v.lb || 'B', v.lc || 'C'];
        setChildren(info, statGrid([{ label: 'Items in total', value: new Set(S.flat()).size }, { label: t3 ? 'In all three' : 'In both', value: reg[t3 ? 'ABC' : 'AB'].length }]), table(['Region', 'Count', 'Items'], (t3 ? ['A', 'B', 'C', 'AB', 'AC', 'BC', 'ABC'] : ['A', 'B', 'AB']).map((k) => [k.length === 1 ? `Only ${nm['ABC'.indexOf(k)]}` : [...k].map((c) => nm['ABC'.indexOf(c)]).join(' and '), reg[k].length, reg[k].join(', ')])));
        if (v.show === 'count') for (const k of Object.keys(reg)) reg[k] = [String(reg[k].length)];
      } else {
        for (const k of Object.keys(reg)) reg[k] = String(v[`t${k}`] ?? '').split(/\n/).map((s) => s.trim()).filter(Boolean);
        setChildren(info);
      }
      const W = 720, top = v.title ? 56 : 20, R = t3 ? 165 : 185, H = top + (t3 ? 580 : 440);
      const c: [number, number][] = t3 ? [[265, top + 205], [455, top + 205], [360, top + 370]] : [[255, top + 220], [465, top + 220]];
      const pos: Record<string, [number, number, number]> = t3 ? { A: [198, top + 175, 118], B: [522, top + 175, 118], C: [360, top + 445, 150], AB: [360, top + 138, 90], AC: [262, top + 315, 80], BC: [458, top + 315, 80], ABC: [360, top + 255, 90] } : { A: [170, top + 220, 170], B: [550, top + 220, 170], AB: [360, top + 220, 130] };
      const col = [v.ca, v.cb, v.cc], nm = [v.la, v.lb, v.lc], lp: [number, number][] = t3 ? [[140, top + 32], [580, top + 32], [360, top + 556]] : [[200, top + 20], [520, top + 20]];
      const block = (k: string) => {
        const [x, y, w] = pos[k], l = reg[k];
        if (!l.length) return [];
        const longest = Math.max(...l.map((s) => s.length)), single = l.length === 1 && longest <= 4, cap = k.length === 1 ? (t3 ? 8 : 9) : k === 'ABC' ? 5 : 4;
        const fs = single ? 28 : Math.max(9, Math.min(16, (w * 1.75) / Math.max(longest, 5), (cap * 18) / Math.min(l.length, cap + 3))), lh = fs * 1.25, max = Math.floor((cap * 20) / lh), sh = l.length > max ? [...l.slice(0, max - 1), `+${l.length - max + 1} more`] : l;
        return sh.map((s, i) => text(x, y + (i - (sh.length - 1) / 2) * lh, s.length > 28 ? s.slice(0, 27) + '…' : s, { 'font-size': Number(fs.toFixed(1)), 'font-weight': single ? 700 : 500 }));
      };
      cur = svgRoot(W, H, v.title || 'Venn diagram',
        v.title ? text(W / 2, 30, v.title, { 'font-size': 24, 'font-weight': 700 }) : null,
        ...c.map(([x, y], i) => svg('circle', { cx: x, cy: y, r: R, fill: col[i], 'fill-opacity': 0.24, stroke: col[i], 'stroke-width': 3 })),
        ...c.map((_, i) => text(lp[i][0], lp[i][1], nm[i] ?? '', { 'font-size': 18, 'font-weight': 700, fill: col[i] })),
        ...(t3 ? ['A', 'B', 'C', 'AB', 'AC', 'BC', 'ABC'] : ['A', 'B', 'AB']).flatMap(block),
        v.out ? text(W - 16, H - 16, v.out, { 'text-anchor': 'end', 'font-size': 15, fill: 'var(--text-2)' }) : null,
      );
      setChildren(pic, cur);
    } catch (e: any) { cur = null; setChildren(pic, notice(e?.message ?? String(e), 'warn')); }
  }
  root.append(stack(h('div', { class: 'tk-side' }, panel('Diagram settings', opt.el), h('div', { class: 'tk-col' }, panel({ title: 'Venn diagram', actions: [svgButtons(() => cur, 'venn-diagram')] }, pic), info))));
  draw();
};

export default {
  'complex-number-calculator': complex,
  'vector-calculator': vector,
  'truth-table-generator': truth,
  'set-calculator': sets,
  'venn-diagram-maker': venn,
} satisfies Record<string, ToolMount>;
