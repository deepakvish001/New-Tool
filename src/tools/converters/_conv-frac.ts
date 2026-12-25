/** Exact fraction maths with BigInt: decimals (including repeating ones) to fractions and back. */
export interface Frac {
  n: bigint;
  d: bigint;
}

export const gcd = (a: bigint, b: bigint): bigint => {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a;
};
export const reduce = (f: Frac): Frac => {
  const g = gcd(f.n, f.d) || 1n;
  const s = f.d < 0n ? -1n : 1n;
  return { n: (s * f.n) / g, d: (s * f.d) / g };
};

/** Parse "0.375", "-2.5", "0.(3)", "0.1(6)" or "0.333..." into an exact fraction. Throws readable errors. */
export function parseDecimal(raw: string): { frac: Frac; whole: string; fixed: string; rep: string } {
  let s = raw.trim().replace(/[\u2212\u2013]/g, '-').replace(/\s+/g, '').replace(/\u2026$/, '...');
  if (!s) throw new Error('Type a decimal number.');
  if (/^[+-]?\d*,\d+$/.test(s) && !/^[+-]?[1-9]\d{0,2},\d{3}$/.test(s)) s = s.replace(',', '.');
  else s = s.replace(/,/g, '');
  if (s.length > 60) throw new Error('Use a decimal with fewer than 60 digits.');
  let m = /^([+-]?)(\d*)(?:\.(\d*)(?:\((\d+)\))?)?$/.exec(s);
  const dots = /^([+-]?)(\d*)\.(\d+)\.{3}$/.exec(s);
  if (dots) {
    // Find the shortest block that repeats at least twice at the end.
    const digits = dots[3];
    let found: [string, string] | null = null;
    for (let len = 1; len <= digits.length / 2 && !found; len++) {
      const block = digits.slice(-len);
      if (digits.slice(-2 * len, -len) !== block) continue;
      let start = digits.length - len;
      while (start - len >= 0 && digits.slice(start - len, start) === block) start -= len;
      found = [digits.slice(0, start), block];
    }
    if (!found) throw new Error('Show the repeating part at least twice before the dots (0.2727...), or put it in brackets: 0.(27).');
    m = [s, dots[1], dots[2], found[0], found[1]] as unknown as RegExpExecArray;
  }
  if (!m || (!m[2] && !m[3] && !m[4])) throw new Error('That is not a decimal number. Try 0.375, 2.5 or 0.(3) for a repeating 3.');
  const whole = m[2] || '0';
  const fixed = m[3] ?? '';
  const rep = m[4] ?? '';
  const scale = 10n ** BigInt(fixed.length);
  let n: bigint;
  let d: bigint;
  if (rep) {
    const nines = 10n ** BigInt(rep.length) - 1n;
    d = scale * nines;
    n = BigInt(whole + fixed) * nines + BigInt(rep);
  } else {
    d = scale;
    n = BigInt(whole + fixed);
  }
  if (m[1] === '-') n = -n;
  return { frac: reduce({ n, d }), whole, fixed, rep };
}

/** Parse "3/8", "1 3/4", "-7/2" or a whole number. */
export function parseFraction(raw: string): Frac {
  const s = raw.trim().replace(/[\u2212\u2013]/g, '-').replace(/\u2044/g, '/');
  if (!s) throw new Error('Type a fraction such as 3/8 or 1 3/4.');
  if (s.length > 60) throw new Error('Use a shorter fraction.');
  const m = /^([+-]?)\s*(?:(\d+)[\s-]+)?(\d+)\s*(?:\/\s*(\d+))?$/.exec(s);
  if (!m || (m[2] && !m[4])) throw new Error('That is not a fraction. Try 3/8, 7/2 or 1 3/4.');
  const d = BigInt(m[4] ?? 1);
  if (d === 0n) throw new Error('The bottom number cannot be zero.');
  const n = BigInt(m[2] ?? 0) * d + BigInt(m[3]);
  return { n: m[1] === '-' ? -n : n, d };
}

export const fracText = (f: Frac) => (f.d === 1n ? String(f.n) : `${f.n}/${f.d}`);
export function mixedText(f: Frac): string {
  const a = f.n < 0n ? -f.n : f.n;
  const w = a / f.d;
  const r = a % f.d;
  const sign = f.n < 0n ? '-' : '';
  if (!r) return `${sign}${w}`;
  return `${sign}${w ? w + ' ' : ''}${r}/${f.d}`;
}

/** Long division with repeating block detection. */
export function toDecimal(f: Frac, limit = 400): { text: string; whole: string; fixed: string; rep: string; cut: boolean } {
  const r = reduce(f);
  const sign = r.n < 0n ? '-' : '';
  const a = r.n < 0n ? -r.n : r.n;
  const whole = String(a / r.d);
  let rem = a % r.d;
  const seen = new Map<bigint, number>();
  let digits = '';
  while (rem && !seen.has(rem) && digits.length < limit) {
    seen.set(rem, digits.length);
    rem *= 10n;
    digits += String(rem / r.d);
    rem %= r.d;
  }
  if (!rem) return { text: `${sign}${whole}${digits ? '.' + digits : ''}`, whole, fixed: digits, rep: '', cut: false };
  if (!seen.has(rem)) return { text: `${sign}${whole}.${digits}...`, whole, fixed: digits, rep: '', cut: true };
  const at = seen.get(rem)!;
  const fixed = digits.slice(0, at);
  const rep = digits.slice(at);
  return { text: `${sign}${whole}.${fixed}(${rep})`, whole, fixed, rep, cut: false };
}

/** Closest fraction with a denominator up to max (continued fractions with semiconvergents). */
export function approximate(f: Frac, max: bigint): Frac {
  const r = reduce(f);
  if (r.d <= max) return r;
  const neg = r.n < 0n;
  const N = neg ? -r.n : r.n;
  let [n, d] = [N, r.d];
  let [p0, q0, p1, q1] = [0n, 1n, 1n, 0n];
  for (;;) {
    const a = n / d;
    const q2 = q0 + a * q1;
    if (q2 > max) break;
    [p0, q0, p1, q1] = [p1, q1, p0 + a * p1, q2];
    [n, d] = [d, n - a * d];
    if (!d) break;
  }
  const k = (max - q0) / q1;
  const b1: Frac = { n: p0 + k * p1, d: q0 + k * q1 };
  const b2: Frac = { n: p1, d: q1 };
  const abs = (x: bigint) => (x < 0n ? -x : x);
  // Compare |b1 - f| with |b2 - f| without leaving integers.
  const e1 = abs(b1.n * r.d - N * b1.d) * b2.d;
  const e2 = abs(b2.n * r.d - N * b2.d) * b1.d;
  const best = e2 <= e1 ? b2 : b1;
  return reduce({ n: neg ? -best.n : best.n, d: best.d });
}

/** Round to a fixed denominator, e.g. the nearest 1/16. */
export function nearest(f: Frac, den: bigint): Frac {
  const neg = f.n < 0n;
  const a = neg ? -f.n : f.n;
  const q = (2n * a * den + f.d) / (2n * f.d);
  return reduce({ n: neg ? -q : q, d: den });
}
