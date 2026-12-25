/** Small computer algebra core: safe parser, evaluator, printer, simplifier and symbolic derivative. No eval. */
import { Frac, minus } from './_math-core';

export type Node =
  | { k: 'num'; p: number; q: number }
  | { k: 'var'; n: string }
  | { k: 'const'; n: 'pi' | 'e' }
  | { k: 'sum'; a: Node[] }
  | { k: 'prod'; a: Node[] }
  | { k: 'pow'; b: Node; e: Node }
  | { k: 'fn'; f: string; x: Node };

export class MathError extends Error {}

const igcd = (a: number, b: number): number => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
export function N(p: number, q = 1): Node {
  if (q === 0) throw new MathError('Division by zero.');
  if (!Number.isInteger(p) || !Number.isInteger(q) || Math.abs(p) > 9e15 || Math.abs(q) > 9e15) return { k: 'num', p: p / q, q: 1 };
  const g = igcd(p, q) || 1;
  const s = q < 0 ? -1 : 1;
  return { k: 'num', p: (s * p) / g || 0, q: (s * q) / g };
}
export const V = (n: string): Node => ({ k: 'var', n });
const S = (...a: Node[]): Node => ({ k: 'sum', a });
const P = (...a: Node[]): Node => ({ k: 'prod', a });
const W = (b: Node, e: Node): Node => ({ k: 'pow', b, e });
const F = (f: string, x: Node): Node => ({ k: 'fn', f, x });
const E: Node = { k: 'const', n: 'e' };
function isNum(n: Node): n is Extract<Node, { k: 'num' }>;
function isNum(n: Node, v: number): boolean;
function isNum(n: Node, v?: number) {
  return n.k === 'num' && (v === undefined || (n.p === v && n.q === 1));
}
const val = (n: Extract<Node, { k: 'num' }>) => n.p / n.q;

const FN: Record<string, (x: number) => number> = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan,
  sec: (x) => 1 / Math.cos(x), csc: (x) => 1 / Math.sin(x), cot: (x) => 1 / Math.tan(x),
  asin: Math.asin, acos: Math.acos, atan: Math.atan,
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, asinh: Math.asinh, acosh: Math.acosh, atanh: Math.atanh,
  ln: Math.log, log: Math.log10, log2: Math.log2, exp: Math.exp, sqrt: Math.sqrt, cbrt: Math.cbrt,
  abs: Math.abs, sign: Math.sign, floor: Math.floor, ceil: Math.ceil, round: Math.round,
};
const ALIAS: Record<string, string> = { arcsin: 'asin', arccos: 'acos', arctan: 'atan', cosec: 'csc', log10: 'log', sgn: 'sign', abs: 'abs' };
const NAMES = [...Object.keys(FN), ...Object.keys(ALIAS), 'pi', 'e'].sort((a, b) => b.length - a.length);

type Tok = { t: 'num'; v: string } | { t: 'fn' | 'var' | 'const' | 'op'; v: string };
function lex(src: string): Tok[] {
  const s = src
    .replace(/[×·⋅∙]/g, '*').replace(/÷/g, '/').replace(/[−–—]/g, '-').replace(/π/g, ' pi ').replace(/\*\*/g, '^')
    .replace(/√/g, ' sqrt ').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => '^' + [...m].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join(''))
    .replace(/[[{]/g, '(').replace(/[\]}]/g, ')');
  if (s.length > 2000) throw new MathError('The expression is too long.');
  const out: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const r = s.slice(i);
    let m: RegExpExecArray | null;
    if ((m = /^\s+/.exec(r))) i += m[0].length;
    // 1e5 and 2.5e-3 are read as powers of ten; write 2*e for a multiple of e.
    else if ((m = /^(\d+\.?\d*|\.\d+)(e[-+]?\d{1,3}(?![\d.]))?/i.exec(r))) { out.push({ t: 'num', v: m[0] }); i += m[0].length; }
    else if (/^[a-z]/i.test(r)) {
      const low = r.toLowerCase();
      const name = NAMES.find((n) => low.startsWith(n));
      if (name && (name === 'pi' || name === 'e')) { out.push({ t: 'const', v: name }); i += name.length; }
      else if (name) { out.push({ t: 'fn', v: ALIAS[name] ?? name }); i += name.length; }
      else {
        if (/^[a-z]\d/i.test(r)) throw new MathError(`"${r.slice(0, 2)}" is unclear. Every name is a single letter such as x, y or a. Write 2*x for a product and x^2 for a power.`);
        out.push({ t: 'var', v: r[0] }); i++;
      }
    } else if ('+-*/^()|'.includes(r[0])) { out.push({ t: 'op', v: r[0] }); i++; }
    else throw new MathError(`Unexpected character "${r[0]}".`);
  }
  return out;
}

export function parse(src: string): Node {
  const toks = lex(src);
  if (!toks.length) throw new MathError('Enter an expression.');
  let i = 0, abs = 0, depth = 0;
  const op = (v: string) => toks[i]?.t === 'op' && toks[i].v === v;
  const eat = (v: string) => (op(v) ? (i++, true) : false);
  function add(): Node {
    if (++depth > 200) throw new MathError('The expression is nested too deeply.');
    const a: Node[] = [mul()];
    for (;;) {
      if (eat('+')) a.push(mul());
      else if (eat('-')) a.push(P(N(-1), mul()));
      else break;
    }
    depth--;
    return a.length > 1 ? S(...a) : a[0];
  }
  const startsFactor = () => { const t = toks[i]; return !!t && (t.t !== 'op' || t.v === '(' || (t.v === '|' && !abs)); };
  function mul(): Node {
    let l = unary();
    for (;;) {
      if (eat('*')) l = P(l, unary());
      else if (eat('/')) l = P(l, W(unary(), N(-1)));
      else if (startsFactor()) l = P(l, power());
      else return l;
    }
  }
  function unary(): Node {
    if (eat('-')) { const u = unary(); return u.k === 'num' ? N(-u.p, u.q) : P(N(-1), u); }
    if (eat('+')) return unary();
    return power();
  }
  function power(): Node {
    const b = atom();
    return eat('^') ? W(b, unary()) : b;
  }
  function group(): Node {
    const n = add();
    if (!eat(')')) throw new MathError('A closing bracket ")" is missing.');
    return n;
  }
  function atom(): Node {
    const t = toks[i++];
    if (!t) throw new MathError('The expression ends too early.');
    if (t.t === 'num') {
      const v = Number(t.v);
      if (/e/i.test(t.v)) {
        if (!Number.isFinite(v)) throw new MathError(`${t.v} is too large.`);
        const f = Frac.parse(t.v);
        return f.n < 9000000000000000n && f.d < 9000000000000000n ? N(Number(f.n), Number(f.d)) : N(v);
      }
      const dec = t.v.split('.')[1] ?? '';
      return dec.length && dec.length <= 8 && v < 1e6 ? N(Math.round(v * 10 ** dec.length), 10 ** dec.length) : N(v);
    }
    if (t.t === 'var') return V(t.v);
    if (t.t === 'const') return { k: 'const', n: t.v as 'pi' | 'e' };
    if (t.t === 'fn') {
      let ex: Node | null = null;
      if (eat('^')) ex = unary();
      let x: Node;
      if (eat('(')) x = group();
      else {
        if (!startsFactor()) throw new MathError(`${t.v} needs a value, for example ${t.v}(x).`);
        x = power();
        while (toks[i] && toks[i].t !== 'op' && toks[i].t !== 'fn') x = P(x, power());
      }
      if (ex && isNum(ex, -1) && ['sin', 'cos', 'tan'].includes(t.v)) return F('a' + t.v, x);
      return ex ? W(F(t.v, x), ex) : F(t.v, x);
    }
    if (t.v === '(') return group();
    if (t.v === '|') {
      abs++;
      const n = add();
      if (!eat('|')) throw new MathError('A closing "|" is missing.');
      abs--;
      return F('abs', n);
    }
    throw new MathError(`Unexpected "${t.v}".`);
  }
  const n = add();
  if (i < toks.length) throw new MathError(toks[i].v === ')' ? 'There is an extra ")".' : `Unexpected "${toks[i].v}".`);
  return n;
}

export function variables(n: Node, out = new Set<string>()): Set<string> {
  if (n.k === 'var') out.add(n.n);
  else if (n.k === 'sum' || n.k === 'prod') n.a.forEach((c) => variables(c, out));
  else if (n.k === 'pow') { variables(n.b, out); variables(n.e, out); }
  else if (n.k === 'fn') variables(n.x, out);
  return out;
}
export const has = (n: Node, v: string) => variables(n).has(v);

/** Compile to a fast closure of one variable (others from `env`). */
export function compile(n: Node, v = 'x', env: Record<string, number> = {}): (x: number) => number {
  switch (n.k) {
    case 'num': { const c = val(n); return () => c; }
    case 'const': { const c = n.n === 'pi' ? Math.PI : Math.E; return () => c; }
    case 'var':
      if (n.n === v) return (x) => x;
      if (n.n in env) { const c = env[n.n]; return () => c; }
      throw new MathError(`Unknown variable "${n.n}". Use ${v} as the variable.`);
    case 'sum': { const f = n.a.map((c) => compile(c, v, env)); return (x) => { let s = 0; for (const g of f) s += g(x); return s; }; }
    case 'prod': {
      const top: ((x: number) => number)[] = [], bot: ((x: number) => number)[] = [];
      for (const c of n.a) if (c.k === 'pow' && isNum(c.e, -1)) bot.push(compile(c.b, v, env)); else top.push(compile(c, v, env));
      return (x) => { let s = 1; for (const g of top) s *= g(x); for (const g of bot) s /= g(x); return s; };
    }
    case 'pow': {
      const b = compile(n.b, v, env), e = compile(n.e, v, env);
      const ex = variables(n.e).size ? null : simplify(n.e);
      if (ex && isNum(ex)) {
        const { p, q } = ex, r = p / q;
        if (r === -1) return (x) => 1 / b(x);
        if (r === 0.5) return (x) => Math.sqrt(b(x));
        if (q > 1 && q % 2 === 1) return (x) => { const u = b(x); return u < 0 ? (p % 2 ? -1 : 1) * Math.pow(-u, r) : Math.pow(u, r); };
        return (x) => Math.pow(b(x), r);
      }
      if (n.b.k === 'const' && n.b.n === 'e') return (x) => Math.exp(e(x));
      return (x) => Math.pow(b(x), e(x));
    }
    case 'fn': { const g = FN[n.f], f = compile(n.x, v, env); return (x) => g(f(x)); }
  }
}
export const evalConst = (n: Node) => compile(n, '\u0000')(0);

/** Parse text that must be a plain number expression such as "pi/2", "-3" or "inf". */
export function parseValue(s: string, label: string): number {
  const t = s.trim().toLowerCase().replace(/−/g, '-');
  if (/^\+?(inf|infinity|∞)$/.test(t)) return Infinity;
  if (/^-(inf|infinity|∞)$/.test(t)) return -Infinity;
  if (!t) throw new MathError(`Enter a value for ${label}.`);
  let v: number;
  try { v = evalConst(parse(s)); } catch { throw new MathError(`"${s}" is not a valid value for ${label}. Try something like 2, pi/2 or 0.5.`); }
  if (!Number.isFinite(v)) throw new MathError(`${label} is not a finite number.`);
  return v;
}

// ---------------------------------------------------------------- simplify
const key = (n: Node): string => show(n);
const coefOf = (n: Node): [Extract<Node, { k: 'num' }>, Node | null] => {
  if (n.k === 'num') return [n, null];
  if (n.k === 'prod' && n.a[0].k === 'num') { const r = n.a.slice(1); return [n.a[0], r.length === 1 ? r[0] : P(...r)]; }
  return [N(1) as any, n];
};
const nadd = (a: any, b: any) => N(a.p * b.q + b.p * a.q, a.q * b.q) as any;
const nmul = (a: any, b: any) => N(a.p * b.p, a.q * b.q) as any;
function npow(a: { p: number; q: number }, e: { p: number; q: number }): Node | null {
  if (a.p === 0) return e.p > 0 ? N(0) : null;
  if (e.q === 1 && Math.abs(e.p) <= 64) {
    const k = Math.abs(e.p), p = a.p ** k, q = a.q ** k;
    if (Math.abs(p) > 9e15 || Math.abs(q) > 9e15) return null;
    return e.p >= 0 ? N(p, q) : N(q, p);
  }
  if (e.q > 1 && Number.isInteger(a.p)) {
    const root = (m: number) => { const s = m < 0 && e.q % 2 ? -1 : 1; if (m < 0 && s > 0) return NaN; const r = Math.round(Math.abs(m) ** (1 / e.q)); return r ** e.q === Math.abs(m) ? s * r : NaN; };
    const rp = root(a.p), rq = root(a.q);
    if (Number.isFinite(rp) && Number.isFinite(rq)) return npow({ p: rp, q: rq }, { p: e.p, q: 1 });
  }
  return null;
}

export function simplify(n: Node): Node {
  switch (n.k) {
    case 'num': case 'var': case 'const': return n;
    case 'sum': {
      let c: any = N(0);
      const m = new Map<string, [any, Node]>();
      const push = (t: Node) => {
        if (t.k === 'sum') return t.a.forEach(push);
        const [k, r] = coefOf(t);
        if (!r) { c = nadd(c, k); return; }
        const id = key(r), old = m.get(id);
        m.set(id, [old ? nadd(old[0], k) : k, r]);
      };
      n.a.map(simplify).forEach(push);
      const out = [...m.values()].filter(([k]) => k.p !== 0).map(([k, r]) => mk(k, r));
      if (c.p !== 0) out.push(c);
      out.sort((a, b) => degree(b) - degree(a));
      return out.length === 0 ? N(0) : out.length === 1 ? out[0] : S(...out);
    }
    case 'prod': {
      let c: any = N(1);
      const m = new Map<string, [Node, Node]>();
      const push = (t: Node) => {
        if (t.k === 'prod') return t.a.forEach(push);
        if (t.k === 'num') { c = nmul(c, t); return; }
        const [b, e]: [Node, Node] = t.k === 'pow' ? [t.b, t.e] : [t, N(1)];
        const id = key(b), old = m.get(id);
        m.set(id, [b, old ? simplify(S(old[1], e)) : e]);
      };
      n.a.map(simplify).forEach(push);
      if (c.p === 0) return N(0);
      const rest: Node[] = [];
      for (const [b, e] of m.values()) {
        const t = powS(b, e);
        if (t.k === 'num') c = nmul(c, t);
        else if (t.k === 'prod') t.a.forEach((u) => (u.k === 'num' ? (c = nmul(c, u)) : rest.push(u)));
        else rest.push(t);
      }
      rest.sort((a, b) => rank(a) - rank(b));
      if (!rest.length) return c;
      if (rest.length === 1 && rest[0].k === 'sum' && isNum(c, -1)) return simplify(S(...rest[0].a.map((t) => P(N(-1), t))));
      return mk(c, rest.length === 1 ? rest[0] : P(...rest));
    }
    case 'pow': return powS(simplify(n.b), simplify(n.e));
    case 'fn': return fnS(n.f, simplify(n.x));
  }
}
function mk(c: any, r: Node): Node {
  if (c.p === 1 && c.q === 1) return r;
  return r.k === 'prod' ? P(c, ...r.a) : P(c, r);
}
const rank = (n: Node): number => {
  const b = n.k === 'pow' ? n.b : n;
  return b.k === 'num' ? 0 : b.k === 'const' ? (n.k === 'pow' && variables(n).size ? 4 : 1) : b.k === 'var' ? 2 : b.k === 'sum' ? 3 : 5;
};
function degree(n: Node): number {
  if (n.k === 'var') return 1;
  if (n.k === 'prod') return n.a.reduce((s, t) => s + degree(t), 0);
  if (n.k === 'pow') return isNum(n.e) ? degree(n.b) * val(n.e) : 0;
  return n.k === 'sum' ? Math.max(...n.a.map(degree)) : 0;
}
function powS(b: Node, e: Node): Node {
  if (isNum(e, 0)) return N(1);
  if (isNum(e, 1)) return b;
  if (isNum(b, 1)) return N(1);
  if (b.k === 'num' && e.k === 'num') {
    if (b.p === 0 && e.p < 0) throw new MathError('Division by zero.');
    const v = npow(b, e);
    if (v) return v;
    if (e.q === 2 && e.p > 0 && b.q === 1 && b.p > 1 && b.p < 1e9) { // sqrt(12) = 2*sqrt(3)
      let out = 1, r = b.p ** e.p > 9e15 ? 0 : b.p ** e.p;
      for (let f = 2; r && f * f <= r; f++) while (r % (f * f) === 0) { r /= f * f; out *= f; }
      if (out > 1 && r) return P(N(out), W(N(r), N(1, 2)));
    }
    return W(b, e);
  }
  if (b.k === 'pow' && e.k === 'num' && e.q === 1) return powS(b.b, simplify(P(b.e, e)));
  if (b.k === 'prod' && e.k === 'num' && e.q === 1) return simplify(P(...b.a.map((f) => W(f, e))));
  if (b.k === 'const' && b.n === 'e') {
    if (e.k === 'fn' && e.f === 'ln') return e.x;
    if (e.k === 'prod' && e.a.length === 2 && e.a[0].k === 'num' && e.a[1].k === 'fn' && e.a[1].f === 'ln') return powS(e.a[1].x, e.a[0]);
  }
  return W(b, e);
}
function fnS(f: string, x: Node): Node {
  if (f === 'sqrt') return powS(x, N(1, 2));
  if (f === 'cbrt') return powS(x, N(1, 3));
  if (f === 'exp') return powS(E, x);
  if (isNum(x, 0)) {
    if (['sin', 'tan', 'asin', 'atan', 'sinh', 'tanh', 'asinh', 'atanh', 'abs', 'sign'].includes(f)) return N(0);
    if (['cos', 'sec', 'cosh'].includes(f)) return N(1);
  }
  if (isNum(x, 1) && ['ln', 'log', 'log2'].includes(f)) return N(0);
  if (f === 'ln') {
    if (x.k === 'const' && x.n === 'e') return N(1);
    if (x.k === 'pow' && x.b.k === 'const' && x.b.n === 'e') return x.e;
  }
  if (f === 'abs' && x.k === 'num') return N(Math.abs(x.p), x.q);
  if (!variables(x).size && ['sin', 'cos', 'tan'].includes(f) && show(x).includes('π')) {
    const v = FN[f](evalConst(x));
    for (const [w, node] of [[0, N(0)], [1, N(1)], [-1, N(-1)], [0.5, N(1, 2)], [-0.5, N(-1, 2)]] as [number, Node][]) if (Math.abs(v - w) < 1e-12) return node;
  }
  return F(f, x);
}

// ---------------------------------------------------------------- expand (for numerators and polynomials)
export function expand(n: Node, budget = { n: 400 }): Node {
  if (n.k === 'sum') return simplify(S(...n.a.map((c) => expand(c, budget))));
  if (n.k === 'pow' && n.e.k === 'num' && n.e.q === 1 && n.e.p >= 2 && n.e.p <= 8 && n.b.k === 'sum') {
    let r: Node = N(1);
    for (let i = 0; i < n.e.p; i++) r = expand(P(r, n.b), budget);
    return r;
  }
  if (n.k === 'prod') {
    let terms: Node[] = [N(1)];
    for (const c of n.a.map((x) => (x.k === 'fn' ? x : expand(x, budget)))) {
      const cs = c.k === 'sum' ? c.a : [c];
      budget.n -= terms.length * cs.length;
      if (budget.n < 0) return simplify(n);
      terms = terms.flatMap((t) => cs.map((u) => simplify(P(t, u))));
    }
    return simplify(S(...terms));
  }
  return n;
}

// ---------------------------------------------------------------- print
export function split(n: Node): [Node[], Node[]] {
  const top: Node[] = [], bot: Node[] = [];
  for (const f of n.k === 'prod' ? n.a : [n]) {
    if (f.k === 'num') { if (f.p !== 1 || f.q === 1) top.push(N(f.p)); if (f.q !== 1) bot.push(N(f.q)); }
    else if (f.k === 'pow' && f.e.k === 'num' && f.e.p < 0) bot.push(isNum(f.e, -1) ? f.b : W(f.b, N(-f.e.p, f.e.q)));
    else top.push(f);
  }
  return [top.filter((t, i, a) => !(isNum(t, 1) && a.length > 1)), bot];
}
export function show(n: Node): string {
  switch (n.k) {
    case 'num': return minus(n.q === 1 ? String(n.p) : `${n.p}/${n.q}`);
    case 'var': return n.n;
    case 'const': return n.n === 'pi' ? 'π' : 'e';
    case 'fn': return n.f === 'abs' ? `|${show(n.x)}|` : `${n.f}(${show(n.x)})`;
    case 'sum':
      return n.a.map((t, i) => {
        const s = show(t);
        return i === 0 ? s : s.startsWith('−') ? ` − ${s.slice(1)}` : ` + ${s}`;
      }).join('');
    case 'pow': {
      if (n.e.k === 'num') {
        if (n.e.p < 0) return `1/${paren(isNum(n.e, -1) ? n.b : W(n.b, N(-n.e.p, n.e.q)), 'den')}`;
        if (n.e.q === 2 && n.e.p === 1) return `sqrt(${show(n.b)})`;
        if (n.e.q === 3 && n.e.p === 1) return `cbrt(${show(n.b)})`;
      }
      const e = show(n.e);
      const b = n.b.k === 'var' || n.b.k === 'const' || (n.b.k === 'num' && n.b.q === 1 && n.b.p >= 0) || n.b.k === 'fn' ? show(n.b) : `(${show(n.b)})`;
      return `${b}^${/^[\dA-Za-zπ]$|^\d+$/.test(e) ? e : `(${e})`}`;
    }
    case 'prod': {
      const [top, bot] = split(n);
      const t = joinP(top.length ? top : [N(1)]);
      if (!bot.length) return t;
      return `${top.length === 1 && top[0].k === 'sum' ? `(${t})` : t}/${bot.length === 1 ? paren(bot[0], 'den') : `(${joinP(bot)})`}`;
    }
  }
}
function paren(n: Node, ctx: 'mul' | 'den'): string {
  const s = show(n);
  if (n.k === 'sum' || (n.k === 'num' && (n.q !== 1 || n.p < 0)) || (ctx === 'den' && n.k === 'prod')) return `(${s})`;
  return s;
}
function joinP(fs: Node[]): string {
  if (fs.length === 1) return show(fs[0]);
  let out = '';
  fs.forEach((f, i) => {
    if (i === 0 && f.k === 'num') { out = f.p === -1 && f.q === 1 ? '−' : show(f); return; }
    const s = paren(f, 'mul');
    const tight = !out || out === '−' || (i === 1 && fs[0].k === 'num' && !/^\d/.test(s));
    out += (tight ? '' : '·') + s;
  });
  return out;
}

// ---------------------------------------------------------------- derivative
const FD: Record<string, (u: Node) => Node> = {
  sin: (u) => F('cos', u), cos: (u) => P(N(-1), F('sin', u)), tan: (u) => W(F('sec', u), N(2)),
  sec: (u) => P(F('sec', u), F('tan', u)), csc: (u) => P(N(-1), F('csc', u), F('cot', u)), cot: (u) => P(N(-1), W(F('csc', u), N(2))),
  asin: (u) => W(S(N(1), P(N(-1), W(u, N(2)))), N(-1, 2)), acos: (u) => P(N(-1), W(S(N(1), P(N(-1), W(u, N(2)))), N(-1, 2))), atan: (u) => W(S(W(u, N(2)), N(1)), N(-1)),
  sinh: (u) => F('cosh', u), cosh: (u) => F('sinh', u), tanh: (u) => W(F('cosh', u), N(-2)),
  asinh: (u) => W(S(W(u, N(2)), N(1)), N(-1, 2)), acosh: (u) => W(S(W(u, N(2)), N(-1)), N(-1, 2)), atanh: (u) => W(S(N(1), P(N(-1), W(u, N(2)))), N(-1)),
  ln: (u) => W(u, N(-1)), log: (u) => W(P(u, F('ln', N(10))), N(-1)), log2: (u) => W(P(u, F('ln', N(2))), N(-1)),
  abs: (u) => F('sign', u), sign: () => N(0),
};
export type DStep = { rule: string; from: string; to: string };
/** Derivative of an already simplified expression. */
export function derive(n: Node, v: string, log?: DStep[]): Node {
  const done = (rule: string, r: Node): Node => {
    const s = simplify(r);
    if (log && !log.some((l) => l.from === show(n))) log.push({ rule, from: show(n), to: show(s) });
    return s;
  };
  if (!has(n, v)) return N(0);
  switch (n.k) {
    case 'num': case 'const': return N(0);
    case 'var': return N(1);
    case 'sum': return done('Sum rule: differentiate each term', S(...n.a.map((t) => derive(t, v, log))));
    case 'prod': {
      const c = n.a.filter((f) => !has(f, v)), x = n.a.filter((f) => has(f, v));
      if (c.length) return done('Constant multiple rule: keep the constant', P(...c, derive(x.length === 1 ? x[0] : P(...x), v, log)));
      const bot = x.filter((f) => f.k === 'pow' && f.e.k === 'num' && f.e.p < 0) as Extract<Node, { k: 'pow' }>[];
      const top = x.filter((f) => !bot.includes(f as any));
      if (bot.length && top.length) {
        const u = top.length === 1 ? top[0] : P(...top);
        const w = simplify(P(...bot.map((f) => W(f.b, simplify(P(N(-1), f.e))))));
        const du = derive(u, v, log), dw = derive(w, v, log);
        const raw = simplify(S(P(du, w), P(N(-1), u, dw)));
        const ex = expand(raw);
        const numr = show(ex).length <= show(raw).length ? ex : raw;
        return done("Quotient rule: (u/w)′ = (u′w − uw′)/w²", P(numr, W(w, N(-2))));
      }
      const ds = x.map((f) => derive(f, v, log));
      return done(x.length > 2 ? 'Product rule for several factors' : 'Product rule: (uw)′ = u′w + uw′', S(...x.map((_, i) => P(...x.map((f, j) => (i === j ? ds[j] : f))))));
    }
    case 'pow': {
      const bv = has(n.b, v), ev = has(n.e, v);
      if (bv && !ev) {
        const r = P(n.e, W(n.b, simplify(S(n.e, N(-1)))));
        if (n.b.k === 'var') return done('Power rule: (xⁿ)′ = n·xⁿ⁻¹', r);
        return done('Power rule with the chain rule', P(r, derive(n.b, v, log)));
      }
      if (!bv) {
        const isE = n.b.k === 'const' && n.b.n === 'e';
        return done(isE ? 'Exponential rule: (eᵘ)′ = eᵘ·u′' : 'Exponential rule: (aᵘ)′ = aᵘ·ln(a)·u′', P(n, isE ? N(1) : F('ln', n.b), derive(n.e, v, log)));
      }
      return done('Logarithmic differentiation: (uʷ)′ = uʷ·(w′·ln u + w·u′/u)', P(n, S(P(derive(n.e, v, log), F('ln', n.b)), P(n.e, derive(n.b, v, log), W(n.b, N(-1))))));
    }
    case 'fn': {
      const d = FD[n.f];
      if (!d) throw new MathError(`${n.f}() has no usable derivative.`);
      return n.x.k === 'var' ? done(`Standard derivative of ${n.f}`, d(n.x)) : done(`Chain rule with ${n.f}(u)`, P(d(n.x), derive(n.x, v, log)));
    }
  }
}

// ---------------------------------------------------------------- polynomials (exact)
/** Coefficients [c0, c1, ...] of a polynomial in v, or null when the expression is not a polynomial. */
export function toPoly(n: Node, v: string): Frac[] | null {
  const trim = (p: Frac[]) => { while (p.length > 1 && p[p.length - 1].isZero) p.pop(); return p; };
  const mul = (a: Frac[], b: Frac[]) => {
    if (a.length + b.length > 62) throw new MathError('The degree is too high (60 at most).');
    const r = Array.from({ length: a.length + b.length - 1 }, () => Frac.zero);
    a.forEach((x, i) => b.forEach((y, j) => (r[i + j] = r[i + j].add(x.mul(y)))));
    return trim(r);
  };
  switch (n.k) {
    case 'num': return Number.isInteger(n.p) ? [new Frac(n.p, n.q)] : [Frac.of(n.p)];
    case 'var': return n.n === v ? [Frac.zero, Frac.one] : null;
    case 'const': case 'fn': return null;
    case 'sum': {
      const r: Frac[] = [Frac.zero];
      for (const t of n.a) {
        const p = toPoly(t, v);
        if (!p) return null;
        p.forEach((c, i) => (r[i] = (r[i] ?? Frac.zero).add(c)));
      }
      return trim(r);
    }
    case 'prod': {
      let r = [Frac.one];
      for (const t of n.a) { const p = toPoly(t, v); if (!p) return null; r = mul(r, p); }
      return r;
    }
    case 'pow': {
      if (n.e.k !== 'num' || n.e.q !== 1) return null;
      const b = toPoly(n.b, v);
      if (!b) return null;
      if (n.e.p < 0) return b.length === 1 && !b[0].isZero ? [b[0].pow(n.e.p)] : null;
      if (n.e.p > 60) return null;
      let r = [Frac.one];
      for (let i = 0; i < n.e.p; i++) r = mul(r, b);
      return r;
    }
  }
}
export function polyText(p: Frac[], v = 'x'): string {
  const out: string[] = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const c = p[i];
    if (c.isZero) continue;
    const a = c.abs();
    const cs = i > 0 && a.isOne ? '' : a.isInt || i === 0 ? a.toString() : `(${a})`;
    const vs = i === 0 ? '' : i === 1 ? v : `${v}^${i}`;
    out.push((out.length ? (c.sign < 0 ? ' − ' : ' + ') : c.sign < 0 ? '−' : '') + cs + vs);
  }
  return out.join('') || '0';
}
/** Linear form: variable -> coefficient plus constant under ''. */
export function toLinear(n: Node): Map<string, Frac> {
  const bad = () => new MathError('Every equation must be linear: no x², xy, 1/x or functions of the unknowns.');
  const konst = (f: Frac) => new Map([['', f]]);
  switch (n.k) {
    case 'num': return konst(Number.isInteger(n.p) ? new Frac(n.p, n.q) : Frac.of(n.p));
    case 'var': return new Map([[n.n, Frac.one], ['', Frac.zero]]);
    case 'sum': {
      const r = konst(Frac.zero);
      for (const t of n.a) for (const [k, c] of toLinear(t)) r.set(k, (r.get(k) ?? Frac.zero).add(c));
      return r;
    }
    case 'prod': {
      let r = konst(Frac.one);
      for (const t of n.a) {
        const m = toLinear(t);
        const cst = m.size === 1 ? m.get('')! : null, rc = r.size === 1 ? r.get('')! : null;
        if (cst) r = new Map([...r].map(([k, c]) => [k, c.mul(cst)]));
        else if (rc) r = new Map([...m].map(([k, c]) => [k, c.mul(rc)]));
        else throw bad();
      }
      return r;
    }
    case 'pow': {
      const b = toLinear(n.b);
      if (b.size === 1 && n.e.k === 'num' && n.e.q === 1 && Math.abs(n.e.p) < 50) return konst(b.get('')!.pow(n.e.p));
      throw bad();
    }
    default: throw bad();
  }
}
