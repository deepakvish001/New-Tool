import type { ToolMount } from '../types';
import { type CalcResult } from '../../lib/factories';
import { h, stack, panel, row, button, input, range, checkbox, setChildren, table, debounce, copyButton, numberInput, type Stat } from '../../lib/ui';
import { calcTool, num, need, steps, wrap, createPlot, autoY, Frac, fracText, bgcd, babs, minus, PLOT_COLORS, type Step, type PlotData } from './_math-core';
import { parse, simplify, expand, derive, compile, show, toPoly, polyText, variables, parseValue, type Node, type DStep } from './_math-ast';

type Fn = (x: number) => number;
/** These tools use x as the variable, so a capital X (common on phones) means the same. */
const lowerX = (s: string) => String(s).replace(/X/g, 'x');

// ================================================================ root finding
function bisect(f: Fn, a: number, b: number): number {
  let fa = f(a);
  for (let i = 0; i < 200; i++) {
    const m = (a + b) / 2;
    if (m === a || m === b) return m;
    const fm = f(m);
    if (fm === 0) return m;
    if (fa * fm < 0) b = m;
    else { a = m; fa = fm; }
  }
  return (a + b) / 2;
}
function minimise(f: Fn, a: number, b: number): number {
  const g = (Math.sqrt(5) - 1) / 2;
  let c = b - g * (b - a), d = a + g * (b - a);
  for (let i = 0; i < 90; i++) {
    if (f(c) < f(d)) b = d; else a = c;
    c = b - g * (b - a);
    d = a + g * (b - a);
  }
  return (a + b) / 2;
}
/** All roots found in [lo, hi] by scanning for sign changes and touching minima. */
function scanRoots(f: Fn, lo: number, hi: number, n = 8000, max = 200): number[] {
  const roots: number[] = [];
  const step = (hi - lo) / n;
  const add = (r: number) => {
    const s = Math.abs(r) < 1e-10 ? 0 : r;
    if (!roots.some((q) => Math.abs(q - s) < Math.max(1e-7, step * 1e-3))) roots.push(s);
  };
  const X = (i: number) => (i === n ? hi : Number((lo + i * step).toPrecision(14)));
  let y0 = f(X(0)), y1 = f(X(1));
  if (y0 === 0) add(X(0));
  if (y1 === 0) add(X(1));
  const crossing = (a: number, b: number, fa: number, fb: number) => {
    if (!(Number.isFinite(fa) && Number.isFinite(fb) && fa * fb < 0)) return;
    const r = bisect(f, a, b);
    const e = Math.max(Math.abs(r), 1) * 1e-9;
    const near = Math.max(Math.abs(f(r - e)), Math.abs(f(r + e)));
    if (Number.isFinite(near) && near <= Math.max(Math.abs(fa), Math.abs(fb)) * 1.0001) add(r);
  };
  crossing(X(0), X(1), y0, y1);
  for (let i = 2; i <= n && roots.length < max; i++) {
    const x = X(i), y = f(x);
    if (y === 0) add(x);
    crossing(X(i - 1), x, y1, y);
    if (Number.isFinite(y0) && Number.isFinite(y) && y1 !== 0 && y0 * y > 0 && y0 * y1 > 0 && Math.abs(y1) <= Math.abs(y0) && Math.abs(y1) <= Math.abs(y)) {
      const m = minimise((t) => Math.abs(f(t)), X(i - 2), x);
      if (Math.abs(f(m)) < 1e-11 * Math.max(1, Math.abs(y0), Math.abs(y))) add(Number(m.toPrecision(8)) && Math.abs(f(Number(m.toPrecision(7)))) <= Math.abs(f(m)) ? Number(m.toPrecision(7)) : m);
    }
    y0 = y1;
    y1 = y;
  }
  return roots.sort((a, b) => a - b);
}

// ================================================================ graphing calculator
const graphing: ToolMount = (root) => {
  type Item = { src: string; on: boolean; color: string; err: HTMLElement; row: HTMLElement; fn?: Fn; vline?: number };
  const items: Item[] = [];
  const params: Record<string, number> = { a: 2 };
  const plot = createPlot({ height: 460, label: 'Graph of the entered functions', equal: true, filename: 'function-graph', view: { xmin: -10, xmax: 10, ymin: -7, ymax: 7 } });
  const list = h('div', { class: 'tk-col', style: 'gap:10px' });
  const sliders = h('div', { class: 'tk-col', style: 'gap:10px' });
  const found = h('div', { class: 'tk-col' });
  const marks = checkbox('Mark x-intercepts and intersections', { checked: true, onChange: () => update() });
  let shownParams = '';

  function update() {
    const used = new Set<string>();
    for (const it of items) {
      it.fn = undefined;
      it.vline = undefined;
      setChildren(it.err);
      let s = lowerX(it.src).trim();
      if (!s) continue;
      try {
        const v = /^x\s*=(.+)$/i.exec(s);
        s = s.replace(/^\s*(y|[fgh]\s*\(\s*x\s*\))\s*=/i, '');
        const node = parse(v ? v[1] : s);
        const vars = variables(node);
        if (vars.has('y')) throw new Error('Write the function as y = … using only x.');
        for (const p of vars) if (p !== 'x') { used.add(p); params[p] ??= 1; }
        const f = compile(node, 'x', params);
        if (v) {
          if (vars.has('x')) throw new Error('A vertical line needs a constant, such as x = 3.');
          it.vline = f(0);
        } else it.fn = f;
      } catch (e: any) {
        setChildren(it.err, h('span', { class: 'tk-hint', style: 'color:var(--danger)' }, e.message));
      }
    }
    const names = [...used].sort();
    if (names.join() !== shownParams) {
      shownParams = names.join();
      setChildren(sliders, names.map((p) => {
        const val = h('span', { class: 'tk-val' }, num(params[p], 5));
        const box = numberInput({ value: params[p], step: 'any', attrs: { style: 'max-width:90px', 'aria-label': `Value of ${p}` }, onInput: (t) => { const x = Number(t); if (t !== '' && Number.isFinite(x)) { params[p] = x; r.value = String(x); val.textContent = num(x, 5); redraw(); } } });
        const r = range({ min: -10, max: 10, step: 0.1, value: params[p], onInput: (x) => { params[p] = x; box.value = String(x); val.textContent = num(x, 5); redraw(); } });
        r.setAttribute('aria-label', `Slider for ${p}`);
        return h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, `${p} = `, val), h('div', { class: 'tk-row', style: 'flex-wrap:nowrap' }, r, box));
      }));
    }
    draw();
  }
  const redraw = debounce(() => update(), 20);

  function draw() {
    const active = items.filter((i) => i.on && i.fn);
    const pts: NonNullable<PlotData['points']> = [];
    const rows: (string | number)[][] = [];
    if (marks.input.checked) {
      const { xmin, xmax } = plot.view;
      const tag = (it: Item) => `y${items.indexOf(it) + 1}`;
      active.forEach((it, i) => {
        const roots = scanRoots(it.fn!, xmin, xmax, 1500, 40);
        roots.forEach((x) => { pts.push({ x, y: 0, color: it.color, r: 4.5 }); rows.push([`${tag(it)} crosses the x-axis`, num(x, 7), '0']); });
        const y0 = it.fn!(0);
        if (Number.isFinite(y0)) rows.push([`${tag(it)} crosses the y-axis`, '0', num(y0, 7)]);
        active.slice(i + 1).forEach((o) => {
          for (const x of scanRoots((t) => it.fn!(t) - o.fn!(t), xmin, xmax, 1500, 40)) {
            const y = it.fn!(x);
            pts.push({ x, y, r: 5 });
            rows.push([`${tag(it)} meets ${tag(o)}`, num(x, 7), num(Math.abs(y) < 1e-12 ? 0 : y, 7)]);
          }
        });
      });
    }
    plot.set({
      curves: active.map((i) => ({ fn: i.fn!, color: i.color })),
      vlines: items.filter((i) => i.on && i.vline !== undefined).map((i) => ({ x: i.vline!, color: i.color, dash: [] })),
      points: pts,
    });
    setChildren(found, rows.length ? panel('Key points in the current view', table(['Point', 'x', 'y'], rows, { maxRows: 100 })) : null);
  }

  function add(src: string) {
    const color = PLOT_COLORS.find((c) => !items.some((i) => i.color === c)) ?? PLOT_COLORS[items.length % PLOT_COLORS.length];
    const err = h('div');
    const box = input({ value: src, mono: true, placeholder: 'e.g. x^2 - 4', attrs: { 'aria-label': 'Function of x', autocomplete: 'off', autocapitalize: 'off' }, onInput: (v) => { it.src = v; live(); } });
    const eye = h('button', {
      type: 'button', 'aria-label': 'Show or hide this function', title: 'Show or hide', 'aria-pressed': 'true',
      style: `flex:none;width:22px;height:22px;border-radius:50%;border:3px solid ${color};background:${color};cursor:pointer;padding:0`,
      onClick: () => { it.on = !it.on; eye.style.background = it.on ? color : 'transparent'; eye.setAttribute('aria-pressed', String(it.on)); update(); },
    });
    const el = h('div', { class: 'tk-col', style: 'gap:4px' }, h('div', { class: 'tk-row', style: 'flex-wrap:nowrap' }, eye, box, button('', { icon: 'trash', variant: 'ghost', size: 'sm', title: 'Remove function', onClick: () => { items.splice(items.indexOf(it), 1); el.remove(); update(); } })), err);
    const it: Item = { src, on: true, color, err, row: el };
    items.push(it);
    list.append(el);
    return box;
  }
  const live = debounce(update, 150);
  ['x^2/4 - 3', 'a*sin(x)'].forEach(add);
  root.append(
    stack(
      h('div', { class: 'tk-side' },
        panel('Functions', list,
          row(button('Add function', { icon: 'plus', size: 'sm', onClick: () => { if (items.length < 8) { add('').focus(); } } }), button('Refresh key points', { size: 'sm', variant: 'ghost', onClick: draw })),
          sliders, marks,
          h('div', { class: 'tk-hint' }, 'Supports + − * / ^, sin cos tan, ln log, sqrt, abs or |x|, exp, pi, e and x = 3 for vertical lines. Any other letter becomes a slider. Angles are in radians.')),
        panel('Graph', plot.el)),
      found,
    ),
  );
  update();
};

// ================================================================ equation solver
type C = { re: number; im: number };
const cx = (z: C) => {
  const re = Math.abs(z.re) < 1e-11 ? 0 : z.re;
  if (Math.abs(z.im) < 1e-11) return num(re, 10);
  const i = Math.abs(z.im);
  return `${re === 0 ? '' : num(re, 8)}${z.im < 0 ? (re ? ' − ' : '−') : re ? ' + ' : ''}${Math.abs(i - 1) < 1e-12 ? '' : num(i, 8)}i`;
};
function aberth(p: number[]): C[] {
  const n = p.length - 1, a = p.map((c) => c / p[n]);
  const R = 1 + Math.max(...a.slice(0, n).map(Math.abs));
  let z: C[] = Array.from({ length: n }, (_, k) => ({ re: R * 0.6 * Math.cos((2 * Math.PI * k) / n + 0.4), im: R * 0.6 * Math.sin((2 * Math.PI * k) / n + 0.4) }));
  const mul = (x: C, y: C): C => ({ re: x.re * y.re - x.im * y.im, im: x.re * y.im + x.im * y.re });
  const div = (x: C, y: C): C => { const d = y.re ** 2 + y.im ** 2; return { re: (x.re * y.re + x.im * y.im) / d, im: (x.im * y.re - x.re * y.im) / d }; };
  for (let it = 0; it < 500; it++) {
    let move = 0;
    z = z.map((zi, i) => {
      let f: C = { re: 1, im: 0 }, d: C = { re: 0, im: 0 };
      for (let k = n - 1; k >= 0; k--) { d = mul(d, zi); d = { re: d.re + f.re, im: d.im + f.im }; f = mul(f, zi); f = { re: f.re + a[k], im: f.im }; }
      if (Math.hypot(f.re, f.im) === 0 || Math.hypot(d.re, d.im) === 0) return zi;
      const w = div(f, d);
      let s: C = { re: 0, im: 0 };
      z.forEach((zj, j) => { if (j !== i) { const df = { re: zi.re - zj.re, im: zi.im - zj.im }; if (df.re || df.im) { const q = div({ re: 1, im: 0 }, df); s = { re: s.re + q.re, im: s.im + q.im }; } } });
      const ws = mul(w, s);
      const st = div(w, { re: 1 - ws.re, im: -ws.im });
      if (!Number.isFinite(st.re) || !Number.isFinite(st.im)) return zi;
      move = Math.max(move, Math.hypot(st.re, st.im) / Math.max(1, Math.hypot(zi.re, zi.im)));
      return { re: zi.re - st.re, im: zi.im - st.im };
    });
    if (move < 1e-15) break;
  }
  return z.map((r) => ({ re: r.re, im: Math.abs(r.im) < 1e-10 * Math.max(1, Math.abs(r.re)) ? 0 : r.im })).sort((x, y) => (x.im === 0 ? 0 : 1) - (y.im === 0 ? 0 : 1) || x.re - y.re || x.im - y.im);
}
const trimP = (p: Frac[]) => { while (p.length > 1 && p[p.length - 1].isZero) p.pop(); return p; };
function polyDivMod(a: Frac[], b: Frac[]): [Frac[], Frac[]] {
  const r = [...a], q: Frac[] = Array.from({ length: Math.max(1, a.length - b.length + 1) }, () => Frac.zero);
  for (let i = a.length - b.length; i >= 0; i--) {
    const c = r[i + b.length - 1].div(b[b.length - 1]);
    q[i] = c;
    b.forEach((x, j) => (r[i + j] = r[i + j].sub(c.mul(x))));
  }
  return [trimP(q), trimP(r.slice(0, Math.max(1, b.length - 1)))];
}
const polyD = (p: Frac[]) => trimP(p.length < 2 ? [Frac.zero] : p.slice(1).map((c, i) => c.mul(new Frac(i + 1))));
function polyGcd(a: Frac[], b: Frac[]): Frac[] {
  while (!(b.length === 1 && b[0].isZero)) [a, b] = [b, polyDivMod(a, b)[1]];
  return a.map((c) => c.div(a[a.length - 1]));
}
function divisors(n: bigint): bigint[] {
  const v = Number(babs(n)), out: bigint[] = [];
  for (let i = 1; i * i <= v; i++) if (v % i === 0) { out.push(BigInt(i)); if (i * i !== v) out.push(BigInt(v / i)); }
  return out;
}
const evalP = (p: Frac[], x: Frac) => p.reduceRight((s, c) => s.mul(x).add(c), Frac.zero);

type Root = { text: string; re: number; im: number; mult: number };
function quadraticRoots(p: Frac[], v: string, log: Step[]): Root[] {
  // p has integer coefficients
  const [c, b, a] = p.map((x) => x.n);
  const D = b * b - 4n * a * c;
  const body = [`a = ${minus(String(a))}, b = ${minus(String(b))}, c = ${minus(String(c))}`, `D = b² − 4ac = ${minus(String(D))}`];
  const A = Number(a), B = Number(b), dn = Number(D);
  let s = 1n, r = babs(D);
  if (r < 10n ** 14n) for (let f = 2n; f * f <= r; f++) while (r % (f * f) === 0n) { r /= f * f; s *= f; }
  let two = 2n * a, nb = -b;
  if (two < 0n) { two = -two; nb = -nb; }
  const g = bgcd(bgcd(two, nb), s) || 1n;
  two /= g; nb /= g; s /= g;
  const surd = `${s === 1n && r !== 1n ? '' : s}${r === 1n ? '' : `√${r}`}`;
  const i = D < 0n ? 'i' : '';
  const im = i ? `${surd === '1' ? '' : surd}i` : surd;
  const top = `${nb === 0n ? '±' : `${minus(String(nb))} ± `}${im}`;
  const exact = two === 1n ? top : nb === 0n ? `${top}/${two}` : `(${top})/${two}`;
  if (D === 0n) {
    const f = new Frac(-b, 2n * a);
    log.push(['Use the quadratic formula. D = 0, so there is one repeated root', ...body, `${v} = −b/(2a) = ${fracText(f)}`]);
    return [{ text: f.toString(), re: f.toNumber(), im: 0, mult: 2 }];
  }
  log.push([`Use the quadratic formula. D ${D > 0n ? '> 0 gives two real roots' : '< 0 gives two complex roots'}`, ...body, `${v} = (−b ± √D)/(2a) = ${exact}`]);
  if (r === 1n && D > 0n) {
    const t = 2n * a, q = s * g; // √D before the common factor was cancelled
    const xs = [new Frac(-b - q, t), new Frac(-b + q, t)].sort((x, y) => x.cmp(y));
    log.push(['D is a perfect square, so both roots are fractions or whole numbers', `${v} = ${xs[0]}  or  ${v} = ${xs[1]}`]);
    return xs.map((f) => ({ text: f.toString(), re: f.toNumber(), im: 0, mult: 1 }));
  }
  const sq = Math.sqrt(Math.abs(dn));
  const pick = (sg: string) => exact.replace('±', nb === 0n ? (sg === '+' ? '' : '−') : sg === '+' ? '+' : '−');
  if (D < 0n) return [{ text: pick('-'), re: -B / (2 * A), im: -sq / Math.abs(2 * A), mult: 1 }, { text: pick('+'), re: -B / (2 * A), im: sq / Math.abs(2 * A), mult: 1 }];
  // Numerically stable pair
  const q = -(B + (B >= 0 ? 1 : -1) * sq) / 2;
  const xs = [q / A, q === 0 ? 0 : Number(c) / q].sort((x, y) => x - y);
  return [{ text: pick('-'), re: xs[0], im: 0, mult: 1 }, { text: pick('+'), re: xs[1], im: 0, mult: 1 }];
}
function solvePoly(p0: Frac[], v: string, log: Step[]): Root[] {
  const lcm = p0.reduce((l, c) => (l / bgcd(l, c.d)) * c.d, 1n);
  let p = p0.map((c) => c.mul(new Frac(lcm)));
  const g = p.reduce((s, c) => bgcd(s, c.n), 0n) || 1n;
  p = p.map((c) => c.div(new Frac(p[p.length - 1].sign < 0 ? -g : g)));
  if (p.some((c, i) => !c.eq(p0[i]))) log.push(['Multiply or divide both sides to get the simplest whole-number coefficients', `${polyText(p, v)} = 0`]);
  const roots: Root[] = [];
  const addExact = (f: Frac) => {
    const o = roots.find((r) => r.text === f.toString());
    if (o) o.mult++; else roots.push({ text: f.toString(), re: f.toNumber(), im: 0, mult: 1 });
  };
  let zeros = 0;
  while (p.length > 1 && p[0].isZero) { p = p.slice(1); zeros++; addExact(Frac.zero); }
  if (zeros) log.push([`Take out the common factor ${v}${zeros > 1 ? `^${zeros}` : ''}, which gives the root ${v} = 0`, `${v}${zeros > 1 ? `^${zeros}` : ''}·(${polyText(p, v)}) = 0`]);
  // rational root theorem
  while (p.length > 3) {
    if (babs(p[0].n) > 10n ** 12n || babs(p[p.length - 1].n) > 10n ** 9n) break;
    const ps = divisors(p[0].n), qs = divisors(p[p.length - 1].n);
    if (ps.length * qs.length > 6000) break;
    let hit: Frac | null = null;
    const tried = new Set<string>();
    const cand: Frac[] = [];
    for (const q of qs) for (const n of ps) { const f = new Frac(n, q); if (!tried.has(f.toString())) { tried.add(f.toString()); cand.push(f, f.neg()); } }
    cand.sort((x, y) => x.abs().cmp(y.abs()));
    for (const f of cand) if (evalP(p, f).isZero) { hit = f; break; }
    if (!hit) break;
    const [q] = polyDivMod(p, [hit.neg(), Frac.one]);
    log.push([`Rational root theorem: ${v} = ${hit} works, so (${polyText([hit.neg(), Frac.one], v)}) is a factor`, `${polyText(p, v)} = (${polyText([hit.neg(), Frac.one], v)})(${polyText(q, v)})`]);
    addExact(hit);
    const l = q.reduce((s, c) => (s / bgcd(s, c.d)) * c.d, 1n);
    p = q.map((c) => c.mul(new Frac(l)));
  }
  if (p.length === 2) {
    const r = p[0].neg().div(p[1]);
    log.push(['Solve the linear equation', `${polyText(p, v)} = 0`, `${v} = ${p[0].neg()} ÷ ${p[1].sign < 0 ? `(${p[1]})` : p[1]} = ${fracText(r)}`]);
    addExact(r);
  } else if (p.length === 3) {
    for (const r of quadraticRoots(p, v, log)) {
      const o = roots.find((x) => x.text === r.text && r.im === 0);
      if (o) o.mult += r.mult; else roots.push(r);
    }
  } else if (p.length > 3) {
    const chain: number[][] = [];
    let gg = polyGcd(p, polyD(p));
    const sf = gg.length > 1 ? polyDivMod(p, gg)[0] : p;
    while (gg.length > 1) { chain.push(gg.map((c) => c.toNumber())); gg = polyGcd(gg, polyD(gg)); }
    log.push([`The remaining degree ${p.length - 1} polynomial has no simple rational roots, so find its roots numerically (Aberth method)`, `${polyText(p, v)} = 0`]);
    for (const z of aberth(sf.map((c) => c.toNumber()))) {
      const small = (c: number[]) => {
        let re = 0, im = 0, size = 0;
        for (let k = c.length - 1; k >= 0; k--) { [re, im] = [re * z.re - im * z.im + c[k], re * z.im + im * z.re]; size = size * Math.hypot(z.re, z.im) + Math.abs(c[k]); }
        return Math.hypot(re, im) < 1e-7 * Math.max(1, size);
      };
      roots.push({ text: cx(z), re: z.re, im: z.im, mult: 1 + chain.filter(small).length });
    }
  }
  return roots;
}

const equation = calcTool({
  layout: 'stack',
  formTitle: 'Equation',
  fields: [
    { key: 'eq', label: 'Equation to solve', type: 'text', default: 'x^3 - 6x^2 + 11x = 6', mono: true, width: 'full', placeholder: '2x + 5 = 17', hint: 'Polynomials get exact steps. Others, such as cos(x) = x or e^x = 5, are solved numerically in the range below.' },
    { key: 'lo', label: 'Search from (numeric)', type: 'number', default: -50, width: 'md' },
    { key: 'hi', label: 'Search to (numeric)', type: 'number', default: 50, width: 'md' },
  ],
  compute: (o): CalcResult => {
    const parts = String(o.eq).split('=');
    if (parts.length > 2) throw new Error('Use a single "=" sign.');
    if (!parts[0].trim() || (parts.length === 2 && !parts[1].trim())) throw new Error('Enter an equation such as 2x + 5 = 17.');
    const L = parse(parts[0]), R = parse(parts[1] ?? '0');
    const diff: Node = { k: 'sum', a: [L, { k: 'prod', a: [{ k: 'num', p: -1, q: 1 }, R] }] };
    const vs = [...variables(diff)];
    if (vs.length > 1) throw new Error(`Found several unknowns (${vs.join(', ')}). Use the System of Equations Solver for those.`);
    if (!vs.length) {
      const d = compile(diff)(0);
      return { results: [{ label: 'Result', value: Math.abs(d) < 1e-12 ? 'Always true' : 'Never true', big: true }], note: 'There is no unknown in this equation.' };
    }
    const v = vs[0];
    const log: Step[] = [];
    let poly: Frac[] | null = null;
    try { poly = toPoly(simplify(diff), v); } catch { poly = null; }
    const f = compile(diff, v);
    // Cancelling, as in x²/x, can add a root where the original equation is undefined.
    const banned = (x: number) => Number.isNaN(f(x));
    const graph = (roots: number[]) => {
      const fin = roots.filter(Number.isFinite);
      const lo = fin.length ? Math.min(...fin) : -5, hi = fin.length ? Math.max(...fin) : 5;
      const pad = Math.max(1.5, (hi - lo) * 0.35);
      const [ymin, ymax] = autoY([f], lo - pad, hi + pad);
      const p = createPlot({ height: 300, label: 'Graph of left side minus right side', filename: 'equation-graph' });
      p.set({ curves: [{ fn: f }], points: fin.map((x) => ({ x, y: 0, label: num(x, 5) })) }, { xmin: lo - pad, xmax: hi + pad, ymin, ymax });
      return wrap(h('strong', { style: 'font-size:14px' }, `Graph of left side − right side (crosses zero at each real solution)`), p.el);
    };
    if (poly) {
      log.push(['Move everything to one side and collect like terms', `${polyText(poly, v)} = 0`]);
      if (poly.length === 1) {
        const all = poly[0].isZero;
        return { results: [{ label: 'Solutions', value: all ? `Every value of ${v}` : 'No solution', big: true }], note: all ? 'Both sides are identical.' : `The unknown cancels out and leaves the false statement ${poly[0]} = 0.`, element: steps(log) };
      }
      const deg = poly.length - 1;
      if (deg === 1) {
        const [c, a] = poly, r = c.neg().div(a);
        if (!c.isZero) log.push([`${c.sign > 0 ? 'Subtract' : 'Add'} ${c.abs()} on both sides`, `${polyText([Frac.zero, a], v)} = ${c.neg()}`]);
        if (!a.isOne) log.push([`Divide both sides by ${a}`, `${v} = ${fracText(r)}`]);
        if (banned(r.toNumber())) {
          log.push([`${v} = ${r} makes the original equation undefined, so it is rejected`, 'There is no solution']);
          return { results: [{ label: 'Solution', value: 'No solution', big: true }, { label: 'Type', value: 'Linear after cancelling' }], element: wrap(steps(log), graph([])) };
        }
        log.push(['Check in the original equation', `left = ${num(compile(L, v)(r.toNumber()))}, right = ${num(compile(R, v)(r.toNumber()))}`]);
        return { results: [{ label: 'Solution', value: `${v} = ${r}`, big: true }, { label: 'Decimal', value: num(r.toNumber()) }, { label: 'Type', value: 'Linear' }], element: wrap(steps(log), graph([r.toNumber()])) };
      }
      const found = solvePoly(poly, v, log);
      const cut = found.filter((r) => r.im === 0 && banned(r.re));
      if (cut.length) log.push(['Reject values that make the original equation undefined', cut.map((r) => `${v} = ${r.text}`).join(', ')]);
      const roots = found.filter((r) => !cut.includes(r)).sort((x, y) => (x.im ? 1 : 0) - (y.im ? 1 : 0) || x.re - y.re || x.im - y.im);
      const real = roots.filter((r) => r.im === 0);
      const names = ['', 'Linear', 'Quadratic', 'Cubic', 'Quartic', 'Quintic'];
      return {
        results: [
          { label: 'Real solutions', value: real.length ? real.map((r) => r.text).join(', ') : 'None', big: true },
          { label: 'Type', value: names[deg] ?? `Degree ${deg}` },
          { label: 'Complex solutions', value: roots.filter((r) => r.im !== 0).reduce((s, r) => s + r.mult, 0) },
        ],
        table: { headers: ['Solution', 'Exact or rounded', 'Decimal', 'Multiplicity'], rows: roots.map((r, i) => [`${v} (${i + 1})`, r.text, cx(r), r.mult]), title: 'All solutions', csvName: 'equation-solutions.csv' },
        element: wrap(steps(log), graph(real.map((r) => r.re))),
      };
    }
    const lo = need(o.lo, 'the start of the range'), hi = need(o.hi, 'the end of the range');
    if (hi <= lo) throw new Error('The end of the search range must be greater than the start.');
    const roots = scanRoots(f, lo, hi, 20000, 200);
    log.push(['Move everything to one side', `f(${v}) = ${show(simplify(diff))}`], [`Scan f(${v}) from ${num(lo)} to ${num(hi)} for sign changes and points where it touches zero`, `${roots.length} location${roots.length === 1 ? '' : 's'} found`]);
    if (roots.length) log.push(['Narrow each one down by bisection until it stops changing', ...roots.slice(0, 5).map((r) => `${v} ≈ ${num(r, 12)}`)]);
    return {
      results: [{ label: roots.length === 1 ? 'Solution' : 'Solutions', value: roots.length ? roots.slice(0, 8).map((r) => num(r, 8)).join(', ') + (roots.length > 8 ? ', …' : '') : 'None in this range', big: true }, { label: 'Method', value: 'Numeric search' }],
      note: 'Solutions outside the search range are not listed. Widen the range if you expect more. Trigonometric functions use radians.',
      table: roots.length ? { headers: ['#', v, 'left − right'], rows: roots.map((r, i) => [i + 1, num(r, 12), num(f(r), 3)]), title: 'Solutions in range', csvName: 'equation-solutions.csv' } : undefined,
      element: wrap(steps(log), graph(roots.length > 8 ? roots.filter((r) => Math.abs(r) <= 12) : roots)),
    };
  },
});

// ================================================================ derivative
const derivative = calcTool({
  layout: 'stack',
  formTitle: 'Function',
  fields: [
    { key: 'f', label: 'f(x) =', type: 'text', default: 'x^2 * sin(x)', mono: true, width: 'full', placeholder: 'x^3 + 2x', hint: 'Use * for multiply, ^ for powers, and sin cos tan, asin, ln, log, sqrt, exp, abs.' },
    { key: 'n', label: 'Order', type: 'segmented', options: [{ value: '1', label: '1st' }, { value: '2', label: '2nd' }, { value: '3', label: '3rd' }, { value: '4', label: '4th' }], default: '1' },
    { key: 'v', label: 'Variable', type: 'text', default: 'x', width: 'sm', mono: true },
    { key: 'at', label: 'Evaluate at (optional)', type: 'text', default: '1', width: 'md', mono: true, placeholder: 'pi/2' },
  ],
  compute: (o): CalcResult => {
    const v = String(o.v).trim();
    if (!/^[A-Za-z]$/.test(v) || v === 'e') throw new Error('The variable must be a single letter other than e.');
    const raw = parse(v === 'x' ? lowerX(o.f) : o.f);
    const src = simplify(raw);
    const order = Number(o.n);
    const log: DStep[] = [];
    const chain: Node[] = [src];
    for (let i = 1; i <= order; i++) {
      let d = derive(chain[i - 1], v, i === 1 ? log : undefined);
      const ex = expand(d);
      if (show(ex).length < show(d).length) d = ex;
      chain.push(d);
    }
    const res = chain[order];
    const text = show(res);
    const mark = ['', '′', '″', '‴', '⁗'];
    const stats: Stat[] = [{ label: `f${mark[order]}(${v})`, value: text, big: true }];
    const others = [...variables(raw)].filter((x) => x !== v);
    let graph: HTMLElement | null = null;
    if (!others.length) {
      const f = compile(src, v), d = compile(res, v);
      if (String(o.at).trim()) {
        const x = parseValue(o.at, `${v}`);
        if (!Number.isFinite(x)) throw new Error('Evaluate at a finite number.');
        const hh = 1e-4 * Math.max(1, Math.abs(x));
        const at = (n: number) => (Number.isFinite(n) ? num(n, 10) : 'No finite value here');
        stats.push({ label: `f(${num(x, 6)})`, value: at(f(x)) }, { label: `f${mark[order]}(${num(x, 6)})`, value: at(d(x)), hint: order === 1 && Number.isFinite(d(x)) && Number.isFinite(f(x + hh) - f(x - hh)) ? `Numeric check: ${num((f(x + hh) - f(x - hh)) / (2 * hh), 7)}` : undefined });
      }
      const [ymin, ymax] = autoY([f, d], -6, 6);
      const p = createPlot({ height: 320, label: 'Function and derivative', filename: 'derivative-graph' });
      p.set({ curves: [{ fn: f }, { fn: d, dash: [7, 5] }] }, { xmin: -6, xmax: 6, ymin, ymax });
      graph = wrap(h('div', { class: 'tk-row' }, h('span', { style: `color:${PLOT_COLORS[0]};font-weight:600;font-size:14px` }, `f(${v})`), h('span', { style: `color:${PLOT_COLORS[1]};font-weight:600;font-size:14px` }, `f${mark[order]}(${v}) dashed`)), p.el);
    }
    const st: Step[] = [['Read the function as', `f(${v}) = ${show(src)}`], ...log.map((l): Step => [l.rule, `d/d${v} [${l.from}] = ${l.to}`])];
    for (let i = 2; i <= order; i++) st.push([`Differentiate again to get the ${['', '', 'second', 'third', 'fourth'][i]} derivative`, `f${mark[i]}(${v}) = ${show(chain[i])}`]);
    if (st.length === 1) st.push([`There is no ${v} in the function, so it is constant`, 'Its derivative is 0']);
    return {
      results: stats,
      note: others.length ? `${others.join(', ')} ${others.length > 1 ? 'are' : 'is'} treated as constant.` : undefined,
      element: wrap(row(copyButton(() => text, 'Copy derivative')), steps(st), graph),
    };
  },
});

// ================================================================ integral
const XK = [0.991455371120812639206854697526329, 0.949107912342758524526189684047851, 0.864864423359769072789712788640926, 0.741531185599394439863864773280788, 0.586087235467691130294144003843, 0.405845151377397166906606412076961, 0.207784955007898467600689403773245, 0];
const WK = [0.02293532201052922496373200805897, 0.063092092629978553290700663189204, 0.104790010322250183839876322541518, 0.140653259715525918745189590510238, 0.16900472663926790282658342659855, 0.190350578064785409913256402421014, 0.204432940075298892414161999234649, 0.209482141084727828012999174891714];
const WG = [0.129484966168869693270611432679082, 0.27970539148927666790146777142378, 0.381830050505118944950369775488975, 0.417959183673469387755102040816327];
function gk(f: Fn, a: number, b: number): [number, number, boolean, number] {
  const c = (a + b) / 2, hw = (b - a) / 2;
  let k = 0, g = 0, bad = false, top = 0;
  for (let i = 0; i < 8; i++) {
    const ys = i === 7 ? [f(c)] : [f(c - hw * XK[i]), f(c + hw * XK[i])];
    for (const y of ys) {
      if (!Number.isFinite(y)) { bad = true; if (Number.isNaN(y)) top = Infinity; continue; }
      top = Math.max(top, Math.abs(y));
      k += WK[i] * y;
      if (i % 2 === 1) g += WG[(i - 1) / 2] * y;
    }
  }
  return [k * hw, Math.abs(k - g) * hw, bad, top];
}
/** Adaptive Gauss-Kronrod quadrature. ok=false means the estimate did not settle. */
export function integrate(f0: Fn, a: number, b: number): { value: number; error: number; ok: boolean } {
  if (a === b) return { value: 0, error: 0, ok: true };
  if (a > b) { const r = integrate(f0, b, a); return { ...r, value: -r.value }; }
  let f = f0, lo = a, hi = b;
  if (a === -Infinity || b === Infinity) {
    if (a === -Infinity && b === Infinity) { f = (t) => { const s = 1 - t * t; return (f0(t / s) * (1 + t * t)) / (s * s); }; lo = -1; hi = 1; }
    else if (b === Infinity) { f = (t) => f0(a + t / (1 - t)) / (1 - t) ** 2; lo = 0; hi = 1; }
    else { f = (t) => f0(b - (1 - t) / t) / (t * t); lo = 0; hi = 1; }
  }
  type Seg = { a: number; b: number; v: number; e: number };
  const make = (x: number, y: number): Seg => { 
    const [v, e, bad, top] = gk(f, x, y);
    if (!bad) return { a: x, b: y, v, e };
    // On a tiny piece that touches an integrable singularity (height only ±∞, never undefined) the error is height × width.
    const tiny = y - x < 1e-12 * Math.max(1, Math.abs(x));
    return { a: x, b: y, v, e: tiny && top < Infinity ? 4 * top * (y - x) : Math.max(e, Math.abs(v), 1e-3) };
  };
  // Start from many uneven pieces so that a narrow peak is not stepped over.
  const cuts = [lo, hi];
  for (let k = 0; k < 60; k++) cuts.push(lo + ((hi - lo) * (k + 0.4837214)) / 60);
  if (f !== f0) {
    // Even spacing in the original variable, translated to the substituted one.
    for (const m of [...Array.from({ length: 80 }, (_, k) => (k + 0.4837214) * 2.5), 300, 500, 1000, 1e4])
      for (const u of a === -Infinity && b === Infinity ? [m, -m] : [m]) cuts.push(a === -Infinity && b === Infinity ? (2 * u) / (1 + Math.sqrt(1 + 4 * u * u)) : b === Infinity ? u / (1 + u) : 1 / (1 + u));
  }
  cuts.sort((x, y) => x - y);
  const segs = cuts.slice(1).map((c, i) => [cuts[i], c]).filter(([x, y]) => y > x).map(([x, y]) => make(x, y));
  const frozen = new Set<Seg>(); // pieces that cannot be split any further
  const tot = (k: 'v' | 'e') => segs.reduce((s, x) => s + x[k], 0);
  for (let i = 0; i < 1500; i++) {
    if (tot('e') <= Math.max(1e-13, Math.abs(tot('v')) * 1e-12)) break;
    let w = -1;
    segs.forEach((s, j) => { if (!frozen.has(s) && (w < 0 || s.e > segs[w].e)) w = j; });
    if (w < 0) break;
    const s = segs[w], m = (s.a + s.b) / 2;
    if (s.b - s.a < 1e-15 * Math.max(1, Math.abs(m)) || m === s.a || m === s.b) { frozen.add(s); continue; }
    segs.splice(w, 1, make(s.a, m), make(m, s.b));
  }
  const value = tot('v'), error = tot('e');
  return { value, error, ok: Number.isFinite(value) && error < 1e-5 * Math.max(1, Math.abs(value)) };
}
const integral = calcTool({
  layout: 'stack',
  formTitle: 'Definite integral',
  fields: [
    { key: 'f', label: 'f(x) =', type: 'text', default: 'x^2 - 2x', mono: true, width: 'full', placeholder: 'e^(-x^2)' },
    { key: 'a', label: 'Lower limit a', type: 'text', default: '0', mono: true, width: 'md', hint: 'Numbers, pi/2, or -inf' },
    { key: 'b', label: 'Upper limit b', type: 'text', default: '4', mono: true, width: 'md', hint: 'Numbers, pi, or inf' },
    { key: 'n', label: 'Intervals for the rule comparison', type: 'number', default: 10, min: 2, max: 10000, step: 2, width: 'md' },
  ],
  compute: (o): CalcResult => {
    const src = parse(lowerX(o.f));
    const node = simplify(src);
    const f = compile(src, 'x');
    const a = parseValue(o.a, 'the lower limit'), b = parseValue(o.b, 'the upper limit');
    const r = integrate(f, a, b), area = integrate((x) => Math.abs(f(x)), Math.min(a, b), Math.max(a, b));
    const finite = Number.isFinite(a) && Number.isFinite(b);
    const lo = Math.max(Math.min(a, b), finite ? -Infinity : Number.isFinite(a) ? a - 1 : -8), hi = Math.min(Math.max(a, b), finite ? Infinity : Number.isFinite(b) ? b + 1 : 8);
    const A = Number.isFinite(lo) ? lo : -8, B = Number.isFinite(hi) ? hi : 8;
    const shadeA = finite ? A : Math.min(a, b), shadeB = finite ? B : Math.max(a, b);
    const pad = Math.max((B - A) * 0.15, 0.5);
    const [ymin, ymax] = autoY([f], A - pad, B + pad);
    const p = createPlot({ height: 340, label: 'Graph with the integrated area shaded', filename: 'integral-graph' });
    p.set({ curves: [{ fn: f, shade: [shadeA, shadeB] }], vlines: [a, b].filter(Number.isFinite).map((x) => ({ x })) }, { xmin: A - pad, xmax: B + pad, ymin, ymax });
    if (!r.ok)
      return { results: [{ label: '∫ f(x) dx', value: 'Does not settle', big: true }], note: 'The estimate keeps changing as the interval is refined. The integral may have no finite value, it may converge too slowly for this method, or f(x) is undefined on part of the interval.', element: p.el };
    const sig = Math.min(12, Math.max(4, Math.floor(-Math.log10(Math.max(1e-15, r.error / Math.max(1e-300, Math.abs(r.value)))))));
    const v = Math.abs(r.value) < Math.max(1e-13, r.error) ? 0 : r.value;
    const rows: (string | number)[][] = [];
    if (finite && a !== b) {
      const n = need(o.n, 'the number of intervals', { min: 2, max: 10000, int: true });
      const w = (b - a) / n, x = (i: number) => a + i * w;
      let mid = 0, tr = 0, si = 0;
      for (let i = 0; i < n; i++) { mid += f(x(i + 0.5)) * w; tr += ((f(x(i)) + f(x(i + 1))) / 2) * w; }
      if (n % 2 === 0) for (let i = 0; i < n; i += 2) si += (w / 3) * (f(x(i)) + 4 * f(x(i + 1)) + f(x(i + 2)));
      rows.push(['Midpoint rule', num(mid, 10), num(mid - v, 3)], ['Trapezoidal rule', num(tr, 10), num(tr - v, 3)]);
      if (n % 2 === 0) rows.push(["Simpson's rule", num(si, 10), num(si - v, 3)]);
      rows.push(['Adaptive Gauss–Kronrod', num(v, sig), '0']);
    }
    return {
      results: [
        { label: '∫ f(x) dx', value: num(v, sig), big: true, hint: `Estimated error below ${num(Math.max(r.error, 1e-15), 2)}` },
        { label: 'Total area (all counted positive)', value: area.ok ? num(area.value, 9) : '—' },
        { label: 'Average value of f', value: finite && a !== b ? num(v / (b - a), 8) : '—' },
      ],
      note: `f(x) = ${show(node)}. Parts of the curve below the x-axis count as negative in the integral.`,
      element: p.el,
      table: rows.length ? { headers: ['Method', 'Result', 'Difference'], rows, title: 'Comparison of numeric rules', csvName: 'integral-methods.csv' } : undefined,
    };
  },
});

// ================================================================ limit
type Lim = { kind: 'value'; v: number; err: number } | { kind: 'inf'; s: 1 | -1 } | { kind: 'none'; why: string } | { kind: 'slow'; why: string };
function oneSided(g: Fn): Lim {
  const far = [1e-2, 1e-3, 1e-4, 1e-5].map(g);
  if (far.filter((y) => !Number.isNaN(y)).length < 2) {
    if (Number.isNaN(far[3])) return { kind: 'none', why: 'the function is not defined on this side' };
  }
  const ok = far.filter((y) => !Number.isNaN(y));
  const last = ok[ok.length - 1];
  if (Math.abs(last) === Infinity) return { kind: 'inf', s: last > 0 ? 1 : -1 };
  if (ok.length === 4 && ok.every((y) => Math.sign(y) === Math.sign(last)) && ok.every((y, i) => !i || Math.abs(y) > Math.abs(ok[i - 1]))) {
    const d = [1, 2, 3].map((i) => Math.abs(ok[i] - ok[i - 1]));
    if (d[2] > 1e-3 && d[1] >= d[0] * 0.95 && d[2] >= d[1] * 0.95) return { kind: 'inf', s: last > 0 ? 1 : -1 };
  }
  // Neville extrapolation to h = 0
  const hs: number[] = [], T: number[][] = [];
  let best = { v: NaN, e: Infinity };
  for (let i = 0; i < 13; i++) {
    const hh = 0.1 * 2 ** -i, y = g(hh);
    if (!Number.isFinite(y)) continue;
    const row = [y], n = hs.length;
    hs.push(hh);
    for (let k = 1; k <= n; k++) {
      row.push(row[k - 1] + (row[k - 1] - T[n - 1][k - 1]) / (hs[n - k] / hh - 1));
      const e = Math.max(Math.abs(row[k] - row[k - 1]), Math.abs(row[k] - T[n - 1][k - 1]));
      if (n >= 3 && e < best.e) best = { v: row[k], e };
    }
    T.push(row);
  }
  const seq = [1, 0.83, 0.71, 0.59, 0.47, 0.37, 0.29].map((s) => g(1e-6 * s)).filter(Number.isFinite);
  const spread = seq.length ? Math.max(...seq) - Math.min(...seq) : Infinity;
  const mean = seq.reduce((a, b) => a + b, 0) / seq.length;
  if (best.e < 1e-6 * Math.max(1, Math.abs(best.v)) && (spread > 0.1 || Math.abs(best.v - mean) < 0.05 * Math.max(1, Math.abs(mean)) + 2 * spread)) return { kind: 'value', v: best.v, err: Math.max(best.e, 1e-13) };
  if (spread < 2e-3 * Math.max(1, Math.abs(mean))) return { kind: 'value', v: Math.abs(mean) < 5 * spread ? 0 : mean, err: Math.max(spread, 1e-9) };
  // Steady movement in one direction is not oscillation, just too slow to extrapolate (for example 1/ln x).
  const slow = [1e-2, 1e-3, 1e-4, 1e-5, 1e-6, 1e-7, 1e-8].map(g);
  const dir = slow.slice(1).map((y, i) => Math.sign(y - slow[i]));
  if (slow.every(Number.isFinite) && dir[0] !== 0 && dir.every((s) => s === dir[0])) return { kind: 'slow', why: 'the values change too slowly to settle on a number' };
  return { kind: 'none', why: 'the values keep oscillating or jumping' };
}
function nice(v: number, err: number): [number, string | null] {
  const tol = Math.max(1e-8, Math.min(1e-4, err * 5)) * Math.max(1, Math.abs(v));
  for (let q = 1; q <= 48; q++) { const p = Math.round(v * q); if (Math.abs(v - p / q) < tol) return [p / q, q > 1 ? minus(`${p}/${q}`) : null]; }
  for (const [c, n] of [[Math.E, 'e'], [Math.PI, 'π'], [Math.LN2, 'ln 2'], [Math.SQRT2, '√2'], [Math.sqrt(3), '√3']] as [number, string][])
    for (const q of [1, 2, 3, 4, 6]) for (const p of [1, -1, 2, -2, 3]) if (Math.abs(v - (p * c) / q) < tol) return [(p * c) / q, `${p < 0 ? '−' : ''}${Math.abs(p) > 1 ? Math.abs(p) : ''}${n}${q > 1 ? `/${q}` : ''}`];
  if (Math.abs(v - 1 / Math.E) < tol) return [1 / Math.E, '1/e'];
  if (Math.abs(v - Math.E ** 2) < tol) return [Math.E ** 2, 'e²'];
  return [v, null];
}
const limit = calcTool({
  layout: 'stack',
  formTitle: 'Limit',
  fields: [
    { key: 'f', label: 'f(x) =', type: 'text', default: '(1 - cos(x)) / x^2', mono: true, width: 'full', placeholder: 'sin(x)/x' },
    { key: 'a', label: 'x approaches', type: 'text', default: '0', mono: true, width: 'md', hint: 'A number, pi/2, inf or -inf' },
    { key: 'side', label: 'Side', type: 'segmented', options: [{ value: 'both', label: 'Both sides' }, { value: 'left', label: 'From the left' }, { value: 'right', label: 'From the right' }], default: 'both' },
  ],
  compute: (o): CalcResult => {
    const f = compile(parse(lowerX(o.f)), 'x');
    const a = parseValue(o.a, 'the point');
    const inf = !Number.isFinite(a);
    const scale = inf ? 1 : Math.max(1, Math.abs(a));
    const right: Fn = inf ? (t) => f(1 / t) : (t) => f(a + t * scale), left: Fn = inf ? (t) => f(-1 / t) : (t) => f(a - t * scale);
    const text = (l: Lim): [string, string | null] => {
      if (l.kind === 'inf') return [l.s > 0 ? '∞' : '−∞', null];
      if (l.kind === 'none') return ['Does not exist', null];
      if (l.kind === 'slow') return ['Not determined', null];
      const [v, ex] = nice(l.v, l.err);
      return [ex ?? num(v, Math.min(10, Math.max(4, Math.floor(-Math.log10(l.err / Math.max(1, Math.abs(l.v))))))), ex ? num(v, 9) : null];
    };
    const why = (l: Lim) => (l.kind === 'none' || l.kind === 'slow' ? l.why : undefined);
    const R = inf && a < 0 ? null : oneSided(right), L = inf && a > 0 ? null : oneSided(left);
    const stats: Stat[] = [];
    let note = 'The limit is estimated numerically by moving closer and closer to the point and extrapolating, so treat it as strong evidence rather than a proof.';
    const main = (l: Lim) => { const [t, d] = text(l); stats.push({ label: 'Limit', value: t, big: true, hint: d ? `≈ ${d}` : why(l) }); };
    if (inf) main((a > 0 ? R : L)!);
    else if (o.side === 'left') main(L!);
    else if (o.side === 'right') main(R!);
    else {
      const l = L!, r = R!;
      const same = (l.kind === 'value' && r.kind === 'value' && Math.abs(l.v - r.v) <= Math.max(1e-6, 10 * (l.err + r.err)) * Math.max(1, Math.abs(l.v))) || (l.kind === 'inf' && r.kind === 'inf' && l.s === r.s);
      const undef = (q: Lim) => q.kind === 'none' && q.why.startsWith('the function is not');
      if (same) main(l.kind === 'value' && r.kind === 'value' && r.err < l.err ? r : l);
      else if (l.kind === 'slow' || r.kind === 'slow') stats.push({ label: 'Two-sided limit', value: 'Not determined', big: true });
      else if (undef(l) !== undef(r)) { stats.push({ label: 'Two-sided limit', value: 'Does not exist', big: true }); note = `The function is defined on only one side of this point, so there is only a one-sided limit. ${note}`; }
      else { stats.push({ label: 'Two-sided limit', value: 'Does not exist', big: true }); note = `${l.kind === 'none' || r.kind === 'none' ? 'At least one side has no limit' : 'The two one-sided limits are not equal'}, so the two-sided limit does not exist. ${note}`; }
      stats.push({ label: 'From the left', value: text(l)[0], hint: why(l) }, { label: 'From the right', value: text(r)[0], hint: why(r) });
    }
    const rows = (inf ? [10, 100, 1000, 10000, 100000, 1e6] : [0.1, 0.01, 0.001, 0.0001, 0.00001, 0.000001]).map((t) => {
      if (inf) { const x = a > 0 ? t : -t; return [num(x), num(f(x), 9)]; }
      const x1 = a - t * scale, x2 = a + t * scale;
      return [num(x1, 9), num(f(x1), 9), num(x2, 9), num(f(x2), 9)];
    });
    const c = inf ? (a > 0 ? 25 : -25) : a, w = inf ? 25 : 3 * scale;
    const [ymin, ymax] = autoY([f], c - w, c + w);
    const p = createPlot({ height: 300, label: 'Graph near the limit point', filename: 'limit-graph' });
    const fin = [L, R].find((l) => l?.kind === 'value') as Extract<Lim, { kind: 'value' }> | undefined;
    p.set({ curves: [{ fn: f }], vlines: inf ? [] : [{ x: a }], points: !inf && fin && L && R && L.kind === 'value' && R.kind === 'value' ? [{ x: a, y: R.v, label: num(R.v, 5) }] : [] }, { xmin: c - w, xmax: c + w, ymin, ymax });
    return { infinite: true, results: stats, note, element: p.el, table: { headers: inf ? ['x', 'f(x)'] : ['x (left)', 'f(x)', 'x (right)', 'f(x)'], rows, title: 'Values close to the point', csvName: 'limit-table.csv' } };
  },
});

export default {
  'graphing-calculator': graphing,
  'equation-solver': equation,
  'derivative-calculator': derivative,
  'integral-calculator': integral,
  'limit-calculator': limit,
} satisfies Record<string, ToolMount>;

