/**
 * Safe math expression evaluator (recursive descent; no eval / new Function).
 *
 * Supports: + - * / ^ (right-assoc), mod, implicit multiplication (2pi, 3(4+1), 2sin(30)),
 * postfix ! (factorial / gamma), % (percent; "200 + 10%" = 220), ² ³, unicode × ÷ − √ π,
 * functions (sin cos tan … log ln sqrt root nCr nPr gcd lcm min max round …),
 * constants (pi, e, phi, tau), variables (ans, m, user variables via "x = 5").
 */

export type AngleMode = 'deg' | 'rad' | 'grad';

export interface EvalOptions {
  angle?: AngleMode;
  vars?: Record<string, number>;
}

export class ExprError extends Error {}

type Tok =
  | { t: 'num'; v: number; s: string }
  | { t: 'id'; v: string }
  | { t: 'op'; v: string };

const OPS = '+-*/^%!(),|²³√=';

function tokenize(src: string): Tok[] {
  const s = src
    .replace(/[×✕]/g, '*')
    .replace(/[÷∶]/g, '/')
    .replace(/[−–—]/g, '-')
    .replace(/π/g, ' pi ')
    .replace(/∞/g, ' Infinity ')
    .replace(/\*\*/g, '^');
  const out: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(c)) {
      const m = /^(\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/.exec(s.slice(i));
      if (!m || m[0] === '.') throw new ExprError(`Unexpected "${c}"`);
      // "2e" without digits after: number 2 then constant e (handled since regex needs digits)
      out.push({ t: 'num', v: Number(m[0]), s: m[0] });
      i += m[0].length;
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(s.slice(i))!;
      out.push({ t: 'id', v: m[0] });
      i += m[0].length;
      continue;
    }
    if (OPS.includes(c)) {
      out.push({ t: 'op', v: c });
      i++;
      continue;
    }
    throw new ExprError(`Unexpected character "${c}"`);
  }
  return out;
}

// --- math helpers -----------------------------------------------------------
const G = 7;
const LANCZOS = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
  12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
];
export function gamma(z: number): number {
  if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z));
  z -= 1;
  let x = LANCZOS[0];
  for (let i = 1; i < G + 2; i++) x += LANCZOS[i] / (z + i);
  const t = z + G + 0.5;
  return Math.sqrt(2 * Math.PI) * Math.pow(t, z + 0.5) * Math.exp(-t) * x;
}
export function factorial(n: number): number {
  if (!Number.isFinite(n)) throw new ExprError('Factorial of infinity');
  if (Number.isInteger(n)) {
    if (n < 0) throw new ExprError('Factorial of a negative integer is undefined');
    if (n > 170) return Infinity;
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  }
  return gamma(n + 1);
}
function gcd2(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  if (!Number.isInteger(a) || !Number.isInteger(b)) throw new ExprError('gcd/lcm need whole numbers');
  while (b) [a, b] = [b, a % b];
  return a;
}
function nCr(n: number, r: number): number {
  if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0) throw new ExprError('nCr needs whole numbers ≥ 0');
  if (r > n) return 0;
  r = Math.min(r, n - r);
  let res = 1;
  for (let i = 1; i <= r; i++) res = (res * (n - r + i)) / i;
  return Math.round(res);
}
function nPr(n: number, r: number): number {
  if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0) throw new ExprError('nPr needs whole numbers ≥ 0');
  if (r > n) return 0;
  let res = 1;
  for (let i = 0; i < r; i++) res *= n - i;
  return res;
}

/** Clean floating point noise: 0.1+0.2 -> 0.3, sin(pi) -> 0 (within 1e-15 relative). */
export function tidy(x: number): number {
  if (!Number.isFinite(x) || x === 0) return x;
  const r = Number(x.toPrecision(14));
  return Math.abs(r) < 1e-14 && Math.abs(x) < 1e-14 ? 0 : r;
}

export function formatResult(x: number, sig = 12): string {
  if (Number.isNaN(x)) return 'Not a number';
  if (x === Infinity) return '∞';
  if (x === -Infinity) return '−∞';
  if (x === 0) return '0';
  const a = Math.abs(x);
  if (a >= 1e15 || a < 1e-9) {
    const [m, e] = x.toExponential(sig - 1).split('e');
    return `${m.replace(/\.?0+$/, '')}e${e.replace('+', '')}`;
  }
  let s = x.toPrecision(sig);
  if (s.includes('e')) s = Number(s).toString();
  if (s.includes('.')) s = s.replace(/\.?0+$/, '');
  return s;
}

// --- parser -----------------------------------------------------------------
type Val = { v: number; pct?: boolean };

export function evaluate(src: string, o: EvalOptions = {}): { value: number; assigned?: string } {
  const angle = o.angle ?? 'rad';
  const vars: Record<string, number> = { ...(o.vars ?? {}) };
  let toks = tokenize(src);
  let assigned: string | undefined;
  if (toks.length >= 2 && toks[0].t === 'id' && toks[1].t === 'op' && toks[1].v === '=') {
    assigned = toks[0].v;
    if (CONSTS[assigned.toLowerCase()] !== undefined || FUNCS[assigned.toLowerCase()]) throw new ExprError(`"${assigned}" is a reserved name`);
    toks = toks.slice(2);
  }
  if (!toks.length) throw new ExprError('Enter an expression');
  let i = 0;
  const peek = () => toks[i];
  const isOp = (v: string) => peek()?.t === 'op' && (peek() as any).v === v;
  const toRad = (x: number) => (angle === 'deg' ? (x * Math.PI) / 180 : angle === 'grad' ? (x * Math.PI) / 200 : x);
  const fromRad = (x: number) => (angle === 'deg' ? (x * 180) / Math.PI : angle === 'grad' ? (x * 200) / Math.PI : x);
  const unitTurn = angle === 'deg' ? 180 : angle === 'grad' ? 200 : Math.PI;

  const trig = (fn: 'sin' | 'cos' | 'tan', x: number) => {
    // Exact zeros at multiples of the half turn / quarter turn in deg & grad modes.
    if (angle !== 'rad') {
      const q = x / (unitTurn / 2); // quarter turns
      if (Number.isInteger(q)) {
        const k = ((q % 4) + 4) % 4;
        if (fn === 'sin') return [0, 1, 0, -1][k];
        if (fn === 'cos') return [1, 0, -1, 0][k];
        if (k === 1 || k === 3) throw new ExprError('tan is undefined at this angle');
        return 0;
      }
    }
    const r = toRad(x);
    const v = fn === 'sin' ? Math.sin(r) : fn === 'cos' ? Math.cos(r) : Math.tan(r);
    return v;
  };

  const FN: Record<string, (a: number[]) => number> = {
    sin: ([x]) => trig('sin', x),
    cos: ([x]) => trig('cos', x),
    tan: ([x]) => trig('tan', x),
    sec: ([x]) => 1 / trig('cos', x),
    csc: ([x]) => 1 / trig('sin', x),
    cot: ([x]) => 1 / trig('tan', x),
    asin: ([x]) => fromRad(Math.asin(x)),
    acos: ([x]) => fromRad(Math.acos(x)),
    atan: ([x]) => fromRad(Math.atan(x)),
    atan2: ([y, x]) => fromRad(Math.atan2(y, x)),
    sinh: ([x]) => Math.sinh(x),
    cosh: ([x]) => Math.cosh(x),
    tanh: ([x]) => Math.tanh(x),
    asinh: ([x]) => Math.asinh(x),
    acosh: ([x]) => Math.acosh(x),
    atanh: ([x]) => Math.atanh(x),
    ln: ([x]) => Math.log(x),
    log: (a) => (a.length > 1 ? Math.log(a[0]) / Math.log(a[1]) : Math.log10(a[0])),
    log10: ([x]) => Math.log10(x),
    log2: ([x]) => Math.log2(x),
    exp: ([x]) => Math.exp(x),
    sqrt: ([x]) => Math.sqrt(x),
    cbrt: ([x]) => Math.cbrt(x),
    root: ([x, n]) => {
      if (n === undefined) return Math.sqrt(x);
      if (x < 0 && Number.isInteger(n) && n % 2 === 1) return -Math.pow(-x, 1 / n);
      return Math.pow(x, 1 / n);
    },
    abs: ([x]) => Math.abs(x),
    floor: ([x]) => Math.floor(x),
    ceil: ([x]) => Math.ceil(x),
    round: ([x, d]) => {
      const p = Math.pow(10, d ?? 0);
      return Math.round(x * p) / p;
    },
    trunc: ([x]) => Math.trunc(x),
    sign: ([x]) => Math.sign(x),
    min: (a) => Math.min(...a),
    max: (a) => Math.max(...a),
    sum: (a) => a.reduce((p, c) => p + c, 0),
    avg: (a) => a.reduce((p, c) => p + c, 0) / a.length,
    mean: (a) => a.reduce((p, c) => p + c, 0) / a.length,
    hypot: (a) => Math.hypot(...a),
    mod: ([a, b]) => {
      if (b === 0) throw new ExprError('Modulo by zero');
      return ((a % b) + b) % b;
    },
    gcd: (a) => a.reduce((p, c) => gcd2(p, c)),
    lcm: (a) => a.reduce((p, c) => (p && c ? Math.abs(p * c) / gcd2(p, c) : 0)),
    ncr: ([n, r]) => nCr(n, r),
    comb: ([n, r]) => nCr(n, r),
    npr: ([n, r]) => nPr(n, r),
    perm: ([n, r]) => nPr(n, r),
    fact: ([x]) => factorial(x),
    gamma: ([x]) => gamma(x),
    deg: ([x]) => (x * 180) / Math.PI,
    rad: ([x]) => (x * Math.PI) / 180,
    rand: () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32,
    randint: ([a, b]) => {
      const lo = Math.ceil(Math.min(a, b));
      const hi = Math.floor(Math.max(a, b));
      return lo + Math.floor((crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32) * (hi - lo + 1));
    },
  };
  const ARITY: Record<string, [number, number]> = {
    atan2: [2, 2],
    log: [1, 2],
    root: [1, 2],
    round: [1, 2],
    min: [1, 99],
    max: [1, 99],
    sum: [1, 999],
    avg: [1, 999],
    mean: [1, 999],
    hypot: [1, 99],
    mod: [2, 2],
    gcd: [1, 99],
    lcm: [1, 99],
    ncr: [2, 2],
    comb: [2, 2],
    npr: [2, 2],
    perm: [2, 2],
    rand: [0, 0],
    randint: [2, 2],
  };

  function expect(v: string) {
    if (!isOp(v)) {
      const t = peek();
      throw new ExprError(t ? `Expected "${v}" but found "${t.t === 'num' ? t.s : t.v}"` : v === ')' ? 'Missing closing parenthesis' : `Expected "${v}"`);
    }
    i++;
  }

  function additive(): Val {
    let left = multiplicative();
    while (isOp('+') || isOp('-')) {
      const op = (toks[i++] as any).v as string;
      const right = multiplicative();
      // "a + b%" means a plus b percent of a
      const rv = right.pct ? (left.v * right.v) : right.v;
      left = { v: op === '+' ? left.v + rv : left.v - rv };
    }
    return left;
  }

  function startsOperand(): boolean {
    const t = peek();
    if (!t) return false;
    if (t.t === 'id') return t.v.toLowerCase() !== 'mod';
    if (t.t === 'op') return t.v === '(' || t.v === '√';
    return false;
  }

  function multiplicative(): Val {
    let left = unary();
    for (;;) {
      if (isOp('*') || isOp('/')) {
        const op = (toks[i++] as any).v;
        const right = unary();
        if (op === '*') left = { v: left.v * right.v };
        else {
          if (right.v === 0) throw new ExprError('Cannot divide by zero');
          left = { v: left.v / right.v };
        }
      } else if (peek()?.t === 'id' && (peek() as any).v.toLowerCase() === 'mod') {
        i++;
        const right = unary();
        if (right.v === 0) throw new ExprError('Modulo by zero');
        left = { v: ((left.v % right.v) + right.v) % right.v };
      } else if (startsOperand()) {
        const right = unary();
        left = { v: left.v * right.v };
      } else break;
    }
    return left;
  }

  function unary(): Val {
    if (isOp('-')) {
      i++;
      const v = unary();
      return { v: -v.v, pct: v.pct };
    }
    if (isOp('+')) {
      i++;
      return unary();
    }
    return power();
  }

  function power(): Val {
    const base = postfix();
    if (isOp('^')) {
      i++;
      const exp = unary();
      const r = Math.pow(base.v, exp.v);
      if (base.v < 0 && !Number.isInteger(exp.v)) {
        // real odd roots of negatives, e.g. (-8)^(1/3)
        const inv = 1 / exp.v;
        if (Number.isInteger(Math.round(inv * 1e9) / 1e9) && Math.round(inv) % 2 !== 0) return { v: -Math.pow(-base.v, exp.v) };
        throw new ExprError('Fractional power of a negative number is not a real number');
      }
      return { v: r };
    }
    return base;
  }

  function postfix(): Val {
    let v = primary();
    for (;;) {
      if (isOp('!')) {
        i++;
        v = { v: factorial(v.v) };
      } else if (isOp('%')) {
        i++;
        v = { v: v.v / 100, pct: true };
      } else if (isOp('²')) {
        i++;
        v = { v: v.v * v.v };
      } else if (isOp('³')) {
        i++;
        v = { v: v.v * v.v * v.v };
      } else break;
    }
    return v;
  }

  function args(): number[] {
    expect('(');
    const a: number[] = [];
    if (isOp(')')) {
      i++;
      return a;
    }
    a.push(additive().v);
    while (isOp(',')) {
      i++;
      a.push(additive().v);
    }
    expect(')');
    return a;
  }

  function primary(): Val {
    const t = peek();
    if (!t) throw new ExprError('Expression ends unexpectedly');
    if (t.t === 'num') {
      i++;
      return { v: t.v };
    }
    if (t.t === 'op') {
      if (t.v === '(') {
        i++;
        const v = additive();
        expect(')');
        return { v: v.v };
      }
      if (t.v === '|') {
        i++;
        const v = additive();
        expect('|');
        return { v: Math.abs(v.v) };
      }
      if (t.v === '√') {
        i++;
        const v = power();
        return { v: Math.sqrt(v.v) };
      }
      throw new ExprError(t.v === ')' ? 'Unexpected ")"' : `Unexpected "${t.v}"`);
    }
    // identifier
    i++;
    const name = t.v;
    const lower = name.toLowerCase();
    if (FN[lower]) {
      let a: number[];
      if (isOp('(')) a = args();
      else {
        // allow "sin 30", "ln 2", "√" style: function applied to the next power term
        if (ARITY[lower] && ARITY[lower][0] !== 1) throw new ExprError(`${name} needs parentheses, e.g. ${name}(…)`);
        a = [power().v];
      }
      const [lo, hi] = ARITY[lower] ?? [1, 1];
      if (a.length < lo || a.length > hi)
        throw new ExprError(`${name} takes ${lo === hi ? lo : `${lo}–${hi}`} argument${hi === 1 ? '' : 's'}`);
      return { v: FN[lower](a) };
    }
    if (CONSTS[lower] !== undefined) return { v: CONSTS[lower] };
    if (name in vars) return { v: vars[name] };
    if (lower in vars) return { v: vars[lower] };
    throw new ExprError(`Unknown name "${name}"`);
  }

  const result = additive();
  if (i < toks.length) {
    const t = toks[i];
    throw new ExprError(t.t === 'op' && t.v === ')' ? 'Unexpected ")"' : `Unexpected "${t.t === 'num' ? t.s : t.v}"`);
  }
  return { value: tidy(result.v), assigned };
}

const CONSTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
  phi: (1 + Math.sqrt(5)) / 2,
  tau: 2 * Math.PI,
  infinity: Infinity,
};
const FUNCS: Record<string, true> = Object.fromEntries(
  'sin cos tan sec csc cot asin acos atan atan2 sinh cosh tanh asinh acosh atanh ln log log10 log2 exp sqrt cbrt root abs floor ceil round trunc sign min max sum avg mean hypot mod gcd lcm ncr comb npr perm fact gamma deg rad rand randint'
    .split(' ')
    .map((k) => [k, true]),
);

/** Try to evaluate; returns null on error (for live previews). */
export function tryEvaluate(src: string, o: EvalOptions = {}): number | null {
  try {
    return evaluate(src, o).value;
  } catch {
    return null;
  }
}
