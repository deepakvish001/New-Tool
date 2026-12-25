/** Chemical formula parsing, pretty printing and equation balancing. */
import { BY_SYMBOL } from './_sci-elements';
import { sub, sup } from './_sci-core';

export interface Parsed {
  /** Element symbol -> atoms per formula unit, in the order written. */
  counts: Map<string, number>;
  charge: number;
  /** Formula with subscripts and charge superscript. */
  pretty: string;
}

const SUBS = '₀₁₂₃₄₅₆₇₈₉';
const SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
export function clean(raw: string): string {
  return raw
    .replace(/[₀-₉]/g, (c) => String(SUBS.indexOf(c)))
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+/g, (m) => '^' + [...m].map((c) => (c === '⁺' ? '+' : c === '⁻' ? '-' : SUPS.indexOf(c))).join(''))
    .replace(/[−–]/g, '-')
    .replace(/\((?:aq|s|l|g)\)/gi, (m) => (/^\((aq|s|l|g)\)$/.test(m) ? '' : m))
    .replace(/[·•∙⋅*]/g, '.')
    .replace(/\s+/g, '');
}

/** Split a trailing charge such as ^2+, 2-, +, or the 2- in SO42-. */
function splitCharge(s: string): [string, number] {
  let m = s.match(/^(.*?)\^\{?(\d*)([+-])\}?$/) ?? null;
  if (m) return [m[1], (m[3] === '+' ? 1 : -1) * Number(m[2] || 1)];
  m = s.match(/^(.*?)\^\{?([+-])(\d*)\}?$/);
  if (m) return [m[1], (m[2] === '+' ? 1 : -1) * Number(m[3] || 1)];
  m = s.match(/^(.*?)(\d*)([+-])$/);
  if (!m) return [s, 0];
  const sign = m[3] === '+' ? 1 : -1;
  const [, body, digits] = m;
  if (!digits) return [body, sign];
  // Fe3+ means Fe with charge 3+; SO42- means SO4 with charge 2-; NH4+ means NH4 with charge 1+.
  if (/^[A-Z][a-z]?$/.test(body)) return digits.length > 1 ? [body + digits.slice(0, -1), sign * Number(digits.slice(-1))] : [body, sign * Number(digits)];
  if (body.endsWith(']') && digits.length === 1) return [body, sign * Number(digits)];
  if (digits.length > 1) return [body + digits.slice(0, -1), sign * Number(digits.slice(-1))];
  return [body + digits, sign];
}

export function parseFormula(raw: string): Parsed {
  const text = clean(raw);
  if (!text) throw new Error('Type a chemical formula, for example H2SO4.');
  if (text.length > 200) throw new Error('That formula is too long.');
  if (/^e(\^?-)?$/.test(text)) return { counts: new Map(), charge: -1, pretty: 'e⁻' };
  const [body, charge] = splitCharge(text);
  const total = new Map<string, number>();
  for (const part of body.split('.')) {
    if (!part) throw new Error('There is an empty part next to a dot. Write hydrates like CuSO4.5H2O.');
    const m = part.match(/^(\d*)(.*)$/)!;
    const k = m[1] ? Number(m[1]) : 1;
    if (!k || !m[2]) throw new Error(`"${part}" is not a formula.`);
    for (const [sym, n] of parseGroup(m[2])) total.set(sym, (total.get(sym) ?? 0) + n * k);
  }
  const pretty =
    body
      .split('.')
      .map((p) => p.replace(/^(\d*)(.*)$/, (_, a: string, b: string) => a + sub(b)))
      .join('·') + (charge ? sup(Math.abs(charge) === 1 ? '' : Math.abs(charge)) + (charge > 0 ? '⁺' : '⁻') : '');
  return { counts: total, charge, pretty };
}

function parseGroup(s: string): Map<string, number> {
  const close: Record<string, string> = { '(': ')', '[': ']', '{': '}' };
  let i = 0;
  const number = () => {
    const st = i;
    while (i < s.length && s[i] >= '0' && s[i] <= '9') i++;
    if (i === st) return 1;
    const n = Number(s.slice(st, i));
    if (n < 1 || n > 1e6) throw new Error(`Invalid count "${s.slice(st, i)}" in the formula.`);
    return n;
  };
  const group = (end: string | null): Map<string, number> => {
    const out = new Map<string, number>();
    const add = (sym: string, n: number) => out.set(sym, (out.get(sym) ?? 0) + n);
    while (i < s.length) {
      const c = s[i];
      if (end && c === end) {
        i++;
        if (!out.size) throw new Error('There is an empty bracket in the formula.');
        return out;
      }
      if (close[c]) {
        i++;
        const inner = group(close[c]);
        const n = number();
        for (const [sym, k] of inner) add(sym, k * n);
      } else if (/[A-Z]/.test(c)) {
        const two = s.slice(i, i + 2);
        let sym = c;
        if (/^[A-Z][a-z]$/.test(two)) {
          if (!BY_SYMBOL.has(two)) throw new Error(`"${two}" is not an element symbol.`);
          sym = two;
        }
        if (!BY_SYMBOL.has(sym)) throw new Error(`"${sym}" is not an element symbol.`);
        i += sym.length;
        add(sym, number());
      } else if (')]}'.includes(c)) throw new Error(`Unexpected "${c}". Check that the brackets match.`);
      else if (/[a-z]/.test(c)) throw new Error(`Unexpected "${c}". Element symbols start with a capital letter: write CO2, not co2.`);
      else throw new Error(`Unexpected "${c}" in the formula.`);
    }
    if (end) throw new Error(`A closing "${end}" is missing.`);
    return out;
  };
  return group(null);
}

export const molarMass = (counts: Map<string, number>) => [...counts].reduce((a, [s, n]) => a + BY_SYMBOL.get(s)!.mass * n, 0);

// ---------------------------------------------------------------------------
// Balancing: exact null space with BigInt fractions
// ---------------------------------------------------------------------------
const gcd = (a: bigint, b: bigint): bigint => {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a;
};
interface Fr { n: bigint; d: bigint }
const fr = (n: bigint, d = 1n): Fr => {
  if (d < 0n) [n, d] = [-n, -d];
  const g = gcd(n, d) || 1n;
  return { n: n / g, d: d / g };
};
const mul = (a: Fr, b: Fr) => fr(a.n * b.n, a.d * b.d);
const subt = (a: Fr, b: Fr) => fr(a.n * b.d - b.n * a.d, a.d * b.d);

export interface Balanced {
  left: Parsed[];
  right: Parsed[];
  coef: number[];
  /** True when other independent balancings exist. */
  ambiguous: boolean;
  hasCharge: boolean;
}

export function balance(eq: string): Balanced {
  const sides = eq.trim().split(/\s*(?:<=>|<->|-->|->|=>|→|⇌|⟶|⟷|=)\s*/);
  if (sides.length !== 2) throw new Error('Write reactants and products with an arrow between them, like H2 + O2 -> H2O.');
  const parse = (side: string, name: string) => {
    const parts = side.split(/\+(?=\s*(?:\d*\s*[A-Z([{]|e\s*(?:\^|-|⁻|$|\+)|\d+\s*e))/).map((p) => p.trim().replace(/^\d+(?:\.\d+)?\s*(?=[A-Z([{e])/, ''));
    if (parts.some((p) => !p)) throw new Error(`There is an empty term on the ${name} side.`);
    return parts.map(parseFormula);
  };
  const left = parse(sides[0], 'reactant');
  const right = parse(sides[1], 'product');
  const all = [...left, ...right];
  if (all.length > 20) throw new Error('Please use at most 20 substances.');
  const els = [...new Set(all.flatMap((p) => [...p.counts.keys()]))];
  for (const e of els) {
    const l = left.some((p) => p.counts.has(e));
    const r = right.some((p) => p.counts.has(e));
    if (!l || !r) throw new Error(`${BY_SYMBOL.get(e)!.name} (${e}) appears only on the ${l ? 'reactant' : 'product'} side, so this cannot be balanced.`);
  }
  const sign = (j: number) => (j < left.length ? 1 : -1);
  const M: Fr[][] = els.map((e) => all.map((p, j) => fr(BigInt((p.counts.get(e) ?? 0) * sign(j)))));
  const hasCharge = all.some((p) => p.charge);
  if (hasCharge) M.push(all.map((p, j) => fr(BigInt(p.charge * sign(j)))));
  const cols = all.length;
  const pivots: number[] = [];
  let r = 0;
  for (let c = 0; c < cols && r < M.length; c++) {
    const p = M.findIndex((row, i) => i >= r && row[c].n !== 0n);
    if (p < 0) continue;
    [M[r], M[p]] = [M[p], M[r]];
    const inv = fr(M[r][c].d, M[r][c].n);
    M[r] = M[r].map((x) => mul(x, inv));
    for (let i = 0; i < M.length; i++) if (i !== r && M[i][c].n !== 0n) {
      const k = M[i][c];
      M[i] = M[i].map((x, j) => subt(x, mul(k, M[r][j])));
    }
    pivots.push(c);
    r++;
  }
  const free = Array.from({ length: cols }, (_, i) => i).filter((c) => !pivots.includes(c));
  if (!free.length) throw new Error(`This equation has no solution${hasCharge ? ' that balances both atoms and charge' : ''}. Check the formulas${hasCharge ? ', the charges' : ''} and whether a product is missing.`);
  const vector = (vals: bigint[]): bigint[] | null => {
    const x: Fr[] = Array(cols).fill(fr(0n));
    free.forEach((c, i) => (x[c] = fr(vals[i])));
    pivots.forEach((c, i) => {
      let s = fr(0n);
      for (const f of free) s = subt(s, mul(M[i][f], x[f]));
      x[c] = s;
    });
    if (x.some((v) => v.n <= 0n)) return null;
    const l = x.reduce((a, v) => (a * v.d) / gcd(a, v.d), 1n);
    const ints = x.map((v) => (v.n * l) / v.d);
    const g = ints.reduce((a, b) => gcd(a, b), 0n);
    return ints.map((v) => v / g);
  };
  let best: bigint[] | null = null;
  if (free.length === 1) best = vector([1n]);
  else {
    if (free.length > 4) throw new Error('This equation mixes several independent reactions. Split it into separate equations.');
    const lim = free.length === 2 ? 24 : free.length === 3 ? 10 : 5;
    const total = (v: bigint[]) => v.reduce((a, b) => a + b, 0n);
    const walk = (vals: bigint[]) => {
      if (vals.length === free.length) {
        const v = vector(vals);
        if (v && (!best || total(v) < total(best))) best = v;
        return;
      }
      for (let i = 1; i <= lim; i++) walk([...vals, BigInt(i)]);
    };
    walk([]);
  }
  if (!best) throw new Error('No balancing with positive amounts exists. A substance is probably on the wrong side, or something is missing.');
  return { left, right, coef: best.map(Number), ambiguous: free.length > 1, hasCharge };
}
