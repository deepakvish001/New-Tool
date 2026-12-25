/** Math calculators: percentages, ratios, averages, primes, GCD/LCM, factorials, powers, logs, modulo, quadratics, fractions, roman numerals. */
import { calcTool, textTool, type CalcResult } from '../../lib/factories';
import { h, fmt, pct } from '../../lib/ui';
import { isNum, dataTable, col, parseNumbers, joinThousands, bigText, injectStyle } from './_kit';
import { formatResult } from './_expr';

const bad = (msg: string): CalcResult => ({ error: msg });
const f = (n: number, d = 10) => (isNum(n) ? formatResult(Number(n.toPrecision(d))) : '—');

// ---------------------------------------------------------------------------
// BigInt helpers
// ---------------------------------------------------------------------------
function parseBig(s: string): bigint | null {
  const t = String(s ?? '').replace(/[\s,_]/g, '');
  if (!/^[-+]?\d+$/.test(t)) return null;
  return BigInt(t);
}
const babs = (a: bigint) => (a < 0n ? -a : a);
function bgcd(a: bigint, b: bigint): bigint {
  a = babs(a);
  b = babs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}
function modpow(b: bigint, e: bigint, m: bigint): bigint {
  if (m === 1n) return 0n;
  let r = 1n;
  b = ((b % m) + m) % m;
  while (e > 0n) {
    if (e & 1n) r = (r * b) % m;
    e >>= 1n;
    b = (b * b) % m;
  }
  return r;
}
const SMALL_PRIMES = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n, 41n];
/** Miller–Rabin. Deterministic for n < 3.3·10^24 using the first 13 prime bases. */
export function isPrimeBig(n: bigint): boolean {
  if (n < 2n) return false;
  for (const p of SMALL_PRIMES) {
    if (n === p) return true;
    if (n % p === 0n) return false;
  }
  let d = n - 1n;
  let s = 0;
  while ((d & 1n) === 0n) {
    d >>= 1n;
    s++;
  }
  const bases = [...SMALL_PRIMES];
  if (n >= 3317044064679887385961981n) for (let i = 0; i < 12; i++) bases.push(2n + (BigInt(Math.floor(Math.random() * 1e9)) % (n - 3n)));
  outer: for (const a of bases) {
    let x = modpow(a, d, n);
    if (x === 1n || x === n - 1n) continue;
    for (let r = 1; r < s; r++) {
      x = (x * x) % n;
      if (x === n - 1n) continue outer;
    }
    return false;
  }
  return true;
}
function pollard(n: bigint, budget: { left: number }): bigint | null {
  // Pollard's rho with Brent's cycle detection and batched gcd
  if (n % 2n === 0n) return 2n;
  for (let c = 1n; c < 30n; c++) {
    const step = (v: bigint) => (v * v + c) % n;
    let y = 2n;
    let x = 2n;
    let ys = 2n;
    let q = 1n;
    let g = 1n;
    let r = 1;
    while (g === 1n) {
      x = y;
      for (let i = 0; i < r; i++) y = step(y);
      let k = 0;
      while (k < r && g === 1n) {
        ys = y;
        const lim = Math.min(128, r - k);
        for (let i = 0; i < lim; i++) {
          y = step(y);
          q = (q * babs(x - y)) % n;
        }
        g = bgcd(q, n);
        k += lim;
        budget.left -= lim;
        if (budget.left < 0) return null;
      }
      r *= 2;
    }
    if (g === n) {
      do {
        ys = step(ys);
        g = bgcd(babs(x - ys), n);
      } while (g === 1n);
    }
    if (g !== n && g !== 1n) return g;
  }
  return null;
}
/** Prime factorization; returns factors map and whether it is complete. */
export function factorize(n: bigint): { factors: Map<bigint, number>; complete: boolean } {
  const factors = new Map<bigint, number>();
  const add = (p: bigint, k = 1) => factors.set(p, (factors.get(p) ?? 0) + k);
  let m = babs(n);
  if (m < 2n) return { factors, complete: true };
  for (let p = 2n; p < 10000n && p * p <= m; p += p === 2n ? 1n : 2n) {
    while (m % p === 0n) {
      add(p);
      m /= p;
    }
  }
  let complete = true;
  const budget = { left: 3_000_000 };
  const stack = m > 1n ? [m] : [];
  while (stack.length) {
    const x = stack.pop()!;
    if (x === 1n) continue;
    if (isPrimeBig(x)) {
      add(x);
      continue;
    }
    const d = pollard(x, budget);
    if (!d) {
      add(x);
      complete = false;
      continue;
    }
    stack.push(d, x / d);
  }
  return { factors: new Map([...factors.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))), complete };
}
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (n: number) => String(n).split('').map((d) => SUP[Number(d)]).join('');
const factorText = (fs: Map<bigint, number>) => [...fs.entries()].map(([p, k]) => (k > 1 ? `${p}${sup(k)}` : `${p}`)).join(' × ');
const groupBig = (b: bigint) => b.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');

// ---------------------------------------------------------------------------
const percentChange = calcTool({
  fields: [
    { key: 'a', label: 'From (old value)', type: 'number', default: 80 },
    { key: 'b', label: 'To (new value)', type: 'number', default: 100 },
  ],
  compute: ({ a, b }) => {
    if (!isNum(a) || !isNum(b)) return bad('Enter both values.');
    const diff = b - a;
    const out: CalcResult = { results: [] };
    if (a !== 0) {
      const ch = (diff / Math.abs(a)) * 100;
      out.results!.push({ label: ch > 0 ? 'Percentage increase' : ch < 0 ? 'Percentage decrease' : 'No change', value: pct(Math.abs(ch), 4), big: true, hint: `from ${fmt(a, 6)} to ${fmt(b, 6)}` });
    } else out.results!.push({ label: 'Percentage change', value: 'Undefined', big: true, hint: 'the old value is zero' });
    out.results!.push({ label: 'Difference', value: fmt(diff, 6) });
    if (a + b !== 0) out.results!.push({ label: 'Percentage difference', value: pct((Math.abs(diff) / (Math.abs(a + b) / 2)) * 100, 4), hint: 'relative to the average' });
    if (a !== 0) out.results!.push({ label: 'Multiplier', value: `${fmt(b / a, 6)}×` });
    out.note = 'Change = (new − old) ÷ |old| × 100. Percentage difference = |a − b| ÷ ((a + b) ÷ 2) × 100 and does not depend on the order.';
    return out;
  },
});

// ---------------------------------------------------------------------------
function toIntRatio(nums: number[]): number[] {
  const dec = Math.max(...nums.map((n) => (String(n).split('.')[1] ?? '').length));
  const k = Math.pow(10, Math.min(dec, 9));
  const ints = nums.map((n) => Math.round(n * k));
  let g = ints.reduce((a, b) => {
    let x = Math.abs(a);
    let y = Math.abs(b);
    while (y) [x, y] = [y, x % y];
    return x;
  });
  if (!g) g = 1;
  return ints.map((n) => n / g);
}
const ratio = calcTool({
  fields: [
    {
      key: 'mode',
      label: 'What do you want to do?',
      type: 'select',
      options: [
        { value: 'simplify', label: 'Simplify a ratio' },
        { value: 'scale', label: 'Find the missing value (A : B = C : ?)' },
        { value: 'divide', label: 'Divide an amount in a ratio' },
      ],
      default: 'simplify',
    },
    { key: 'r', label: 'Ratio', type: 'text', default: '12:18', placeholder: 'e.g. 16:9 or 3:2:1', showIf: (v) => v.mode !== 'scale' },
    { key: 'a', label: 'A', type: 'number', default: 16, showIf: (v) => v.mode === 'scale', width: 'sm' },
    { key: 'b', label: 'B', type: 'number', default: 9, showIf: (v) => v.mode === 'scale', width: 'sm' },
    { key: 'c', label: 'C', type: 'number', default: 1920, showIf: (v) => v.mode === 'scale', width: 'sm' },
    { key: 'total', label: 'Amount to divide', type: 'number', default: 1200, showIf: (v) => v.mode === 'divide' },
  ],
  compute: (v) => {
    if (v.mode === 'scale') {
      if (![v.a, v.b, v.c].every(isNum) || v.a === 0) return bad('Enter A, B and C (A cannot be zero).');
      const d = (v.b * v.c) / v.a;
      return {
        results: [
          { label: `${fmt(v.a, 6)} : ${fmt(v.b, 6)} = ${fmt(v.c, 6)} : ?`, value: fmt(d, 8), big: true },
          { label: 'Scale factor', value: `${fmt(v.c / v.a, 8)}×` },
        ],
        note: `? = B × C ÷ A = ${fmt(v.b, 6)} × ${fmt(v.c, 6)} ÷ ${fmt(v.a, 6)}.`,
      };
    }
    const parts = String(v.r).split(/\s*[:/,]\s*|\s+to\s+|\s+/i).filter(Boolean).map(Number);
    if (parts.length < 2 || !parts.every((x) => isNum(x) && x >= 0) || parts.every((x) => x === 0)) return bad('Enter a ratio like 12:18 or 3:2:1 (positive numbers).');
    const simp = toIntRatio(parts);
    const sum = parts.reduce((a, b) => a + b, 0);
    if (v.mode === 'divide') {
      if (!isNum(v.total)) return bad('Enter the amount to divide.');
      return {
        results: [{ label: `Split ${fmt(v.total, 6)} in ${simp.join(' : ')}`, value: parts.map((p) => fmt((v.total * p) / sum, 4)).join(' : '), big: true }],
        element: dataTable(
          ['Part', 'Ratio', 'Share', 'Amount'],
          parts.map((p, i) => [`Part ${i + 1}`, fmt(p, 6), pct((p / sum) * 100, 2), fmt((v.total * p) / sum, 4)]),
          { title: 'Shares' },
        ),
        note: `Each part = amount × part ÷ ${fmt(sum, 6)} (the sum of the ratio).`,
      };
    }
    return {
      results: [
        { label: 'Simplified ratio', value: simp.join(' : '), big: true },
        ...(parts.length === 2 && parts[1] !== 0 ? [{ label: 'As 1 : n', value: `1 : ${fmt(parts[1] / parts[0], 6)}` }, { label: 'As n : 1', value: `${fmt(parts[0] / parts[1], 6)} : 1` }, { label: 'As a decimal', value: fmt(parts[0] / parts[1], 8) }] : []),
      ],
      element: dataTable(
        ['Part', 'Value', 'Share of total'],
        parts.map((p, i) => [`Part ${i + 1}`, fmt(p, 6), pct((p / sum) * 100, 2)]),
        { title: 'Parts' },
      ),
    };
  },
});

// ---------------------------------------------------------------------------
const proportion = calcTool({
  fields: [
    { key: 'a', label: 'A', type: 'number', default: 3, width: 'sm' },
    { key: 'b', label: 'B', type: 'number', default: 4, width: 'sm' },
    { key: 'c', label: 'C', type: 'number', default: 6, width: 'sm' },
    { key: 'd', label: 'D (leave the unknown empty)', type: 'number', width: 'sm' },
  ],
  compute: ({ a, b, c, d }) => {
    const vals = { a, b, c, d } as Record<string, number>;
    const empty = Object.keys(vals).filter((k) => !isNum(vals[k]));
    if (empty.length !== 1) return bad('Fill in three of the four values and leave exactly one empty: A / B = C / D.');
    const x = empty[0];
    let r: number;
    let step: string;
    if (x === 'a') {
      if (d === 0) return bad('D cannot be zero.');
      r = (b * c) / d;
      step = `A = B × C ÷ D = ${fmt(b, 6)} × ${fmt(c, 6)} ÷ ${fmt(d, 6)}`;
    } else if (x === 'b') {
      if (c === 0) return bad('C cannot be zero.');
      r = (a * d) / c;
      step = `B = A × D ÷ C = ${fmt(a, 6)} × ${fmt(d, 6)} ÷ ${fmt(c, 6)}`;
    } else if (x === 'c') {
      if (b === 0) return bad('B cannot be zero.');
      r = (a * d) / b;
      step = `C = A × D ÷ B = ${fmt(a, 6)} × ${fmt(d, 6)} ÷ ${fmt(b, 6)}`;
    } else {
      if (a === 0) return bad('A cannot be zero.');
      r = (b * c) / a;
      step = `D = B × C ÷ A = ${fmt(b, 6)} × ${fmt(c, 6)} ÷ ${fmt(a, 6)}`;
    }
    const full = { ...vals, [x]: r };
    return {
      results: [
        { label: `${x.toUpperCase()} =`, value: fmt(r, 10), big: true },
        { label: 'Proportion', value: `${fmt(full.a, 6)} / ${fmt(full.b, 6)} = ${fmt(full.c, 6)} / ${fmt(full.d, 6)}` },
        { label: 'Each ratio equals', value: fmt(full.a / full.b, 8) },
      ],
      note: `Cross-multiplying A × D = B × C gives ${step}.`,
    };
  },
});

// ---------------------------------------------------------------------------
function median(sorted: number[]) {
  const n = sorted.length;
  return n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
}
const average = calcTool({
  fields: [{ key: 'nums', label: 'Numbers (separated by commas, spaces or new lines)', type: 'textarea', rows: 6, default: '12, 15, 15, 18, 21, 24, 30' }],
  compute: ({ nums }) => {
    const text = joinThousands(String(nums));
    const joined = text !== String(nums);
    const xs = parseNumbers(text);
    if (!xs.length) return bad('Enter some numbers.');
    const n = xs.length;
    const sum = xs.reduce((a, b) => a + b, 0);
    const mean = sum / n;
    const s = [...xs].sort((a, b) => a - b);
    const counts = new Map<number, number>();
    for (const x of xs) counts.set(x, (counts.get(x) ?? 0) + 1);
    const maxC = Math.max(...counts.values());
    const modes = maxC > 1 ? [...counts.entries()].filter(([, c]) => c === maxC).map(([x]) => x) : [];
    const allPos = xs.every((x) => x > 0);
    const geo = allPos ? Math.exp(xs.reduce((a, b) => a + Math.log(b), 0) / n) : NaN;
    const harm = xs.every((x) => x !== 0) ? n / xs.reduce((a, b) => a + 1 / b, 0) : NaN;
    const variance = xs.reduce((a, b) => a + (b - mean) ** 2, 0) / n;
    return {
      results: [
        { label: 'Average (mean)', value: f(mean, 12), big: true },
        { label: 'Median', value: f(median(s)) },
        { label: 'Mode', value: modes.length ? modes.slice(0, 6).map((m) => f(m)).join(', ') : 'none (all values unique)' },
        { label: 'Count', value: n },
        { label: 'Sum', value: f(sum, 14) },
        { label: 'Range', value: f(s[n - 1] - s[0]), hint: `${f(s[0])} to ${f(s[n - 1])}` },
        { label: 'Geometric mean', value: allPos ? f(geo) : 'needs positive numbers' },
        { label: 'Harmonic mean', value: isNum(harm) ? f(harm) : '—' },
        { label: 'Std. deviation (population)', value: f(Math.sqrt(variance)) },
      ],
      note: `${joined ? 'Commas inside a number, as in 1,500, were read as thousands separators. ' : ''}Sorted: ${s.slice(0, 60).map((x) => f(x)).join(', ')}${n > 60 ? ' …' : ''}`,
    };
  },
});

// ---------------------------------------------------------------------------
const weighted = calcTool({
  fields: [
    {
      key: 'data',
      label: 'One item per line: value, weight',
      type: 'textarea',
      rows: 7,
      default: 'Homework, 92, 20\nQuizzes, 85, 15\nMidterm, 78, 25\nFinal exam, 88, 40',
      hint: 'An optional label can come first. Weights can be percentages, credits or counts.',
    },
  ],
  compute: ({ data }) => {
    const rows: { label: string; v: number; w: number }[] = [];
    String(data)
      .split('\n')
      .forEach((line, i) => {
        const grouped = parseNumbers(joinThousands(line.replace(/%/g, '')));
        const nums = grouped.length > 1 ? grouped : parseNumbers(line.replace(/%/g, ''));
        if (nums.length < 2) return;
        const label = line.replace(/[-+]?\d[\d.,%\s]*$/, '').replace(/[,;:\t]+\s*$/, '').trim() || `Item ${i + 1}`;
        rows.push({ label, v: nums[nums.length - 2], w: nums[nums.length - 1] });
      });
    if (!rows.length) return bad('Enter lines with a value and a weight, e.g. "85, 30".');
    const W = rows.reduce((a, b) => a + b.w, 0);
    if (W === 0) return bad('The weights add up to zero.');
    const S = rows.reduce((a, b) => a + b.v * b.w, 0);
    const plain = rows.reduce((a, b) => a + b.v, 0) / rows.length;
    return {
      results: [
        { label: 'Weighted average', value: f(S / W, 10), big: true },
        { label: 'Sum of weights', value: f(W) },
        { label: 'Unweighted average', value: f(plain) },
      ],
      element: dataTable(
        ['Item', 'Value', 'Weight', 'Weight share', 'Contribution'],
        rows.map((r) => [r.label, f(r.v), f(r.w), pct((r.w / W) * 100, 2), f((r.v * r.w) / W)]),
        { title: 'Breakdown', foot: ['Total', '', f(W), '100%', f(S / W)] },
      ),
      note: 'Weighted average = Σ(value × weight) ÷ Σ(weight).',
    };
  },
});

// ---------------------------------------------------------------------------
function nextPrime(n: bigint, dir: 1n | -1n): bigint | null {
  let x = n + dir;
  if (dir === 1n && x <= 2n) return 2n;
  if (x < 2n) return null;
  if (x !== 2n && x % 2n === 0n) x += dir;
  for (let i = 0; i < 100000; i++) {
    if (x < 2n) return null;
    if (isPrimeBig(x)) return x;
    x += dir * (x === 2n ? 1n : 2n);
  }
  return null;
}
const prime = calcTool({
  fields: [
    { key: 'mode', label: 'Mode', type: 'segmented', options: [{ value: 'check', label: 'Check a number' }, { value: 'range', label: 'List primes in a range' }], default: 'check' },
    { key: 'n', label: 'Number', type: 'text', default: '1234567891', mono: true, showIf: (v) => v.mode === 'check', placeholder: 'Any whole number, even very large' },
    { key: 'from', label: 'From', type: 'number', default: 1, min: 0, showIf: (v) => v.mode === 'range', width: 'sm' },
    { key: 'to', label: 'To', type: 'number', default: 200, min: 0, showIf: (v) => v.mode === 'range', width: 'sm' },
  ],
  compute: (v) => {
    if (v.mode === 'range') {
      const a = Math.max(0, Math.floor(v.from));
      const b = Math.floor(v.to);
      if (!isNum(a) || !isNum(b) || b < a) return bad('Enter a valid range.');
      if (b - a > 2_000_000) return bad('Choose a range of at most 2,000,000 numbers.');
      if (b > 1e12) return bad('Range listing works up to 1,000,000,000,000.');
      // segmented sieve
      const lim = Math.floor(Math.sqrt(b)) + 1;
      const base = new Uint8Array(lim + 1);
      const small: number[] = [];
      for (let i = 2; i <= lim; i++) {
        if (!base[i]) {
          small.push(i);
          for (let j = i * i; j <= lim; j += i) base[j] = 1;
        }
      }
      const seg = new Uint8Array(b - a + 1);
      for (const p of small) {
        const start = Math.max(p * p, Math.ceil(a / p) * p);
        for (let j = start; j <= b; j += p) seg[j - a] = 1;
      }
      const primes: number[] = [];
      for (let i = 0; i < seg.length; i++) if (!seg[i] && a + i >= 2) primes.push(a + i);
      return {
        results: [
          { label: `Primes between ${fmt(a)} and ${fmt(b)}`, value: fmt(primes.length), big: true },
          ...(primes.length ? [{ label: 'Smallest', value: fmt(primes[0]) }, { label: 'Largest', value: fmt(primes[primes.length - 1]) }] : []),
        ],
        element: primes.length ? bigText(primes.slice(0, 5000).join(', ') + (primes.length > 5000 ? ` … (${primes.length - 5000} more)` : ''), { mono: true }) : undefined,
      };
    }
    const n = parseBig(v.n);
    if (n === null) return bad('Enter a whole number (digits only).');
    if (n.toString().length > 80) return bad('Numbers up to 80 digits are supported.');
    const p = isPrimeBig(n);
    const big = n >= 3317044064679887385961981n;
    const { factors, complete } = n >= 2n ? factorize(n) : { factors: new Map<bigint, number>(), complete: true };
    let divisors = 1n;
    let sigma = 1n;
    for (const [q, k] of factors) {
      divisors *= BigInt(k + 1);
      sigma *= (q ** BigInt(k + 1) - 1n) / (q - 1n);
    }
    const nx = nextPrime(n, 1n);
    const pv = n > 2n ? nextPrime(n, -1n) : null;
    return {
      results: [
        {
          label: groupBig(n),
          value: n < 2n ? 'Not prime' : p ? (big ? 'Prime (probable)' : 'Prime ✓') : 'Not prime',
          big: true,
          hint: n < 2n ? 'Primes are whole numbers greater than 1.' : p ? 'It has no divisors other than 1 and itself.' : `Smallest factor: ${[...factors.keys()][0]}`,
        },
        ...(n >= 2n ? [{ label: 'Prime factorization', value: factorText(factors) + (complete ? '' : ' (partial)') }] : []),
        ...(n >= 2n && complete ? [{ label: 'Number of divisors', value: groupBig(divisors) }, { label: 'Sum of divisors', value: groupBig(sigma) }] : []),
        { label: 'Next prime', value: nx ? groupBig(nx) : '—' },
        { label: 'Previous prime', value: pv ? groupBig(pv) : '—' },
        { label: 'Parity', value: n % 2n === 0n ? 'Even' : 'Odd' },
      ],
      note: big ? 'For numbers this large the Miller–Rabin test is probabilistic, but the chance of a wrong "prime" answer is astronomically small.' : 'Tested with a deterministic Miller–Rabin test; factors found by trial division and Pollard’s rho.',
    };
  },
});

// ---------------------------------------------------------------------------
const gcdLcm = calcTool({
  fields: [{ key: 'nums', label: 'Whole numbers (two or more)', type: 'text', default: '48, 180, 64', mono: true }],
  compute: ({ nums }) => {
    const xs = String(nums)
      .split(/[\s,;]+/)
      .filter(Boolean)
      .map(parseBig);
    if (xs.some((x) => x === null) || xs.length < 2) return bad('Enter at least two whole numbers separated by commas or spaces.');
    const list = xs as bigint[];
    if (list.every((x) => x === 0n)) return bad('At least one number must be non-zero.');
    const g = list.reduce((a, b) => bgcd(a, b));
    const l = list.reduce((a, b) => (a === 0n || b === 0n ? 0n : babs(a * b) / bgcd(a, b)));
    const steps: (string | number)[][] = [];
    let [a, b] = [babs(list[0]), babs(list[1])];
    if (a < b) [a, b] = [b, a];
    while (b && steps.length < 60) {
      steps.push([`${a} = ${a / b} × ${b} + ${a % b}`]);
      [a, b] = [b, a % b];
    }
    const small = list.every((x) => babs(x) < 10n ** 18n);
    return {
      results: [
        { label: 'GCD (HCF)', value: groupBig(g), big: true },
        { label: 'LCM', value: groupBig(l) },
        { label: 'Coprime?', value: g === 1n ? 'Yes' : 'No' },
      ],
      element: col(
        small
          ? dataTable(
              ['Number', 'Prime factors'],
              list.map((x) => [groupBig(x), babs(x) < 2n ? '—' : factorText(factorize(x).factors)]),
              { title: 'Prime factorizations' },
            )
          : h('span'),
        dataTable(['Euclid’s algorithm for the first two numbers'], steps, { title: 'Steps' }),
      ),
      note: 'GCD is the product of the shared prime factors (lowest powers). LCM uses every prime factor at its highest power; LCM(a, b) = |a × b| ÷ GCD(a, b).',
    };
  },
});

// ---------------------------------------------------------------------------
function prodRange(a: number, b: number, step: number): bigint {
  // product of a, a+step, …, ≤ b using a balanced tree
  if (a > b) return 1n;
  if (b - a < step * 16) {
    let r = 1n;
    for (let i = a; i <= b; i += step) r *= BigInt(i);
    return r;
  }
  const count = Math.floor((b - a) / step);
  const mid = a + Math.floor(count / 2) * step;
  return prodRange(a, mid, step) * prodRange(mid + step, b, step);
}
const factorialTool = calcTool({
  fields: [
    { key: 'n', label: 'n', type: 'number', default: 25, min: 0, max: 20000, step: 1 },
    { key: 'kind', label: 'Calculate', type: 'segmented', options: [{ value: 'f', label: 'n!' }, { value: 'df', label: 'n!! (double)' }], default: 'f' },
  ],
  compute: ({ n, kind }) => {
    if (!isNum(n) || n < 0 || !Number.isInteger(n)) return bad('Enter a whole number 0 or greater.');
    if (n > 20000) return bad('Exact values are available up to 20,000.');
    const r = kind === 'df' ? prodRange(n % 2 === 0 ? 2 : 1, n, 2) : n < 2 ? 1n : prodRange(2, n, 1);
    const s = r.toString();
    let tz = 0;
    for (let i = s.length - 1; i >= 0 && s[i] === '0'; i--) tz++;
    const sci = s.length > 15 ? `${s[0]}.${s.slice(1, 12)} × 10^${s.length - 1}` : groupBig(r);
    return {
      results: [
        { label: `${n}${kind === 'df' ? '!!' : '!'}`, value: s.length <= 30 ? groupBig(r) : sci, big: true },
        { label: 'Number of digits', value: fmt(s.length) },
        { label: 'Trailing zeros', value: fmt(tz) },
        ...(kind === 'f' && n > 0 ? [{ label: 'Stirling approximation', value: `${f(Math.sqrt(2 * Math.PI * n) * Math.pow(n / Math.E, n), 8)}`, hint: 'accurate to about 1/(12n)' }] : []),
      ],
      element: s.length > 30 ? bigText(s, { mono: true }) : undefined,
      note: kind === 'df' ? 'n!! multiplies every other number: n × (n − 2) × (n − 4) × …' : 'n! = 1 × 2 × 3 × … × n. 0! = 1 by definition.',
    };
  },
});

// ---------------------------------------------------------------------------
const exponent = calcTool({
  fields: [
    { key: 'mode', label: 'Calculate', type: 'segmented', options: [{ value: 'pow', label: 'xʸ' }, { value: 'root', label: 'ʸ√x' }, { value: 'solve', label: 'Solve for y' }], default: 'pow' },
    { key: 'x', label: 'Base x', type: 'text', default: '2', mono: true },
    { key: 'y', label: 'Exponent y', type: 'text', default: '64', mono: true, showIf: (v) => v.mode !== 'solve' },
    { key: 'z', label: 'Result (xʸ = ?)', type: 'number', default: 1024, showIf: (v) => v.mode === 'solve' },
  ],
  compute: (v) => {
    const parseFrac = (s: string) => {
      const t = String(s).trim();
      const m = /^(-?[\d.]+)\s*\/\s*(-?[\d.]+)$/.exec(t);
      return m ? Number(m[1]) / Number(m[2]) : t === '' ? NaN : Number(t);
    };
    const x = parseFrac(v.x);
    if (!isNum(x)) return bad('Enter the base.');
    if (v.mode === 'solve') {
      if (!(x > 0) || x === 1) return bad('The base must be positive and not 1.');
      if (!(v.z > 0)) return bad('The result must be positive.');
      const y = Math.log(v.z) / Math.log(x);
      return { results: [{ label: 'y', value: f(y, 12), big: true, hint: `${f(x)}^${f(y)} = ${f(v.z)}` }], note: 'y = log(result) ÷ log(base).' };
    }
    const y = parseFrac(v.y);
    if (!isNum(y)) return bad('Enter the exponent.');
    if (v.mode === 'root') {
      if (y === 0) return bad('The root index cannot be zero.');
      let r: number;
      if (x < 0) {
        if (Number.isInteger(y) && Math.abs(y) % 2 === 1) r = -Math.pow(-x, 1 / y);
        else return bad('An even root of a negative number is not a real number.');
      } else r = Math.pow(x, 1 / y);
      return { results: [{ label: `${f(y)}-th root of ${f(x)}`, value: f(r, 14), big: true }, { label: 'Check', value: `${f(r, 10)}^${f(y)} = ${f(Math.pow(r, y), 10)}` }], note: 'ʸ√x = x^(1/y).' };
    }
    const bx = parseBig(v.x);
    const by = parseBig(v.y);
    if (bx !== null && by !== null && by >= 0n && by <= 100000n) {
      const digits = by === 0n ? 1 : Math.ceil(Number(by) * Math.log10(Math.max(2, Math.abs(Number(bx)) || 1)));
      if (digits <= 30000) {
        const r = bx ** by;
        const s = r.toString();
        return {
          results: [
            { label: `${bx}^${by}`, value: s.replace('-', '').length <= 30 ? groupBig(r) : `${s.startsWith('-') ? '−' : ''}${s.replace('-', '')[0]}.${s.replace('-', '').slice(1, 12)} × 10^${s.replace('-', '').length - 1}`, big: true },
            { label: 'Digits', value: fmt(s.replace('-', '').length) },
          ],
          element: s.length > 30 ? bigText(s, { mono: true }) : undefined,
          note: 'Exact integer result.',
        };
      }
    }
    if (x < 0 && !Number.isInteger(y)) return bad('A negative base with a fractional exponent has no real result.');
    if (x === 0 && y < 0) return bad('Zero to a negative power is undefined (division by zero).');
    const r = Math.pow(x, y);
    return {
      results: [
        { label: `${f(x)}^${f(y)}`, value: f(r, 15), big: true },
        ...(y < 0 ? [{ label: 'Equivalent', value: `1 ÷ ${f(x)}^${f(-y)}` }] : []),
        ...(isNum(r) && r > 0 ? [{ label: 'log₁₀ of result', value: f(Math.log10(r)) }] : []),
      ],
    };
  },
});

// ---------------------------------------------------------------------------
const logarithm = calcTool({
  fields: [
    { key: 'mode', label: 'Calculate', type: 'segmented', options: [{ value: 'log', label: 'log_b(x)' }, { value: 'anti', label: 'Antilog bʸ' }], default: 'log' },
    { key: 'x', label: 'Number x', type: 'number', default: 1000, showIf: (v) => v.mode === 'log' },
    { key: 'y', label: 'Exponent y', type: 'number', default: 3, showIf: (v) => v.mode === 'anti' },
    { key: 'base', label: 'Base b', type: 'select', options: [{ value: '10', label: '10 (common log)' }, { value: 'e', label: 'e (natural log, ln)' }, { value: '2', label: '2 (binary log)' }, { value: 'custom', label: 'Custom base' }], default: '10' },
    { key: 'b', label: 'Custom base', type: 'number', default: 5, showIf: (v) => v.base === 'custom' },
  ],
  compute: (v) => {
    const b = v.base === 'e' ? Math.E : v.base === 'custom' ? v.b : Number(v.base);
    if (!(b > 0) || b === 1) return bad('The base must be positive and not equal to 1.');
    const bName = v.base === 'e' ? 'e' : f(b);
    if (v.mode === 'anti') {
      if (!isNum(v.y)) return bad('Enter the exponent.');
      return { results: [{ label: `${bName}^${f(v.y)}`, value: f(Math.pow(b, v.y), 14), big: true }], note: `The antilog undoes the log: if log_${bName}(x) = ${f(v.y)} then x = ${bName}^${f(v.y)}.` };
    }
    if (!(v.x > 0)) return bad('Logarithms are defined only for positive numbers.');
    const r = Math.log(v.x) / Math.log(b);
    return {
      results: [
        { label: `${v.base === 'e' ? 'ln' : 'log_' + bName}(${f(v.x)})`, value: f(r, 14), big: true },
        { label: 'ln(x)', value: f(Math.log(v.x), 12) },
        { label: 'log₁₀(x)', value: f(Math.log10(v.x), 12) },
        { label: 'log₂(x)', value: f(Math.log2(v.x), 12) },
      ],
      note: `Change of base: log_b(x) = ln(x) ÷ ln(b) = ${f(Math.log(v.x))} ÷ ${f(Math.log(b))}.`,
    };
  },
});

// ---------------------------------------------------------------------------
function modInverse(a: bigint, m: bigint): bigint | null {
  let [oldR, r] = [((a % m) + m) % m, m];
  let [oldS, s] = [1n, 0n];
  while (r) {
    const q = oldR / r;
    [oldR, r] = [r, oldR - q * r];
    [oldS, s] = [s, oldS - q * s];
  }
  if (oldR !== 1n) return null;
  return ((oldS % m) + m) % m;
}
const modulo = calcTool({
  fields: [
    { key: 'mode', label: 'Calculate', type: 'select', options: [{ value: 'mod', label: 'a mod n' }, { value: 'pow', label: 'aᵇ mod n (modular power)' }, { value: 'inv', label: 'a⁻¹ mod n (modular inverse)' }], default: 'mod' },
    { key: 'a', label: 'a', type: 'text', default: '-17', mono: true },
    { key: 'b', label: 'Exponent b', type: 'text', default: '65537', mono: true, showIf: (v) => v.mode === 'pow' },
    { key: 'n', label: 'Modulus n', type: 'text', default: '5', mono: true },
  ],
  compute: (v) => {
    const a = parseBig(v.a);
    const n = parseBig(v.n);
    if (a === null || n === null) return bad('a and n must be whole numbers.');
    if (n === 0n) return bad('The modulus cannot be zero.');
    if (v.mode === 'pow') {
      const b = parseBig(v.b);
      if (b === null || b < 0n) return bad('The exponent must be a whole number ≥ 0.');
      if (n < 0n) return bad('Use a positive modulus.');
      return { results: [{ label: `${a}^${b} mod ${n}`, value: groupBig(modpow(a, b, n)), big: true }], note: 'Computed with fast square-and-multiply, so huge exponents are fine.' };
    }
    if (v.mode === 'inv') {
      if (n < 2n) return bad('Use a modulus of 2 or more.');
      const inv = modInverse(a, n);
      return inv === null
        ? bad(`${a} has no inverse modulo ${n} because they share a factor (gcd = ${bgcd(a, n)}).`)
        : { results: [{ label: `${a}⁻¹ mod ${n}`, value: groupBig(inv), big: true, hint: `${a} × ${inv} ≡ 1 (mod ${n})` }], note: 'Found with the extended Euclidean algorithm.' };
    }
    const trunc = a % n; // JS: sign of dividend
    let fq = a / n;
    if (a % n !== 0n && a < 0n !== n < 0n) fq -= 1n;
    const floored = a - n * fq;
    const euclid = ((a % babs(n)) + babs(n)) % babs(n);
    const q = (a - euclid) / n;
    return {
      results: [
        { label: `${a} mod ${n}`, value: groupBig(euclid), big: true, hint: 'Euclidean (always ≥ 0)' },
        { label: 'Quotient', value: groupBig(q), hint: `${a} = ${q} × ${n} + ${euclid}` },
        { label: 'Truncated remainder (C, Java, JS %)', value: groupBig(trunc) },
        { label: 'Floored modulo (Python %)', value: groupBig(floored) },
      ],
      note: 'For negative numbers, programming languages disagree. Mathematicians usually use the Euclidean result between 0 and |n| − 1.',
    };
  },
});

// ---------------------------------------------------------------------------
injectStyle('quad', '.ub-plot{width:100%;max-width:560px;height:auto;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface)}');
function parabolaPlot(a: number, b: number, c: number, roots: number[]): HTMLElement {
  const vx = -b / (2 * a);
  const span = Math.max(4, ...roots.map((r) => Math.abs(r - vx) * 1.6));
  const x0 = vx - span;
  const x1 = vx + span;
  const fx = (x: number) => a * x * x + b * x + c;
  const ys = Array.from({ length: 101 }, (_, i) => fx(x0 + ((x1 - x0) * i) / 100));
  if (!ys.every(Number.isFinite) || !Number.isFinite(x0) || !Number.isFinite(x1)) return h('div', { class: 'tk-hint' }, 'Graph not available for values this large.');
  let y0 = Math.min(0, ...ys);
  let y1 = Math.max(0, ...ys);
  if (y1 - y0 < 1e-9) {
    y0 -= 1;
    y1 += 1;
  }
  const W = 520;
  const H = 300;
  const X = (x: number) => ((x - x0) / (x1 - x0)) * W;
  const Y = (y: number) => H - ((y - y0) / (y1 - y0)) * (H - 20) - 10;
  const pts = ys.map((y, i) => `${X(x0 + ((x1 - x0) * i) / 100).toFixed(1)},${Y(y).toFixed(1)}`).join(' ');
  const svg = `<svg class="ub-plot" viewBox="0 0 ${W} ${H}" role="img" aria-label="Graph of the parabola">
  <line x1="0" x2="${W}" y1="${Y(0)}" y2="${Y(0)}" style="stroke:var(--border-strong)"/>
  ${x0 < 0 && x1 > 0 ? `<line y1="0" y2="${H}" x1="${X(0)}" x2="${X(0)}" style="stroke:var(--border-strong)"/>` : ''}
  <line y1="0" y2="${H}" x1="${X(vx)}" x2="${X(vx)}" stroke-dasharray="4 4" style="stroke:var(--text-3)"/>
  <polyline points="${pts}" fill="none" stroke-width="2.5" style="stroke:var(--accent)"/>
  ${roots.map((r) => `<circle cx="${X(r)}" cy="${Y(0)}" r="5" style="fill:#f59e0b"/>`).join('')}
  <circle cx="${X(vx)}" cy="${Y(fx(vx))}" r="5" style="fill:#10b981"/>
  <text x="6" y="16" style="fill:var(--text-3);font-size:12px">x from ${f(x0, 4)} to ${f(x1, 4)}</text>
</svg>`;
  return h('div', { html: svg });
}
const quadratic = calcTool({
  fields: [
    { key: 'a', label: 'a', type: 'number', default: 1, width: 'sm' },
    { key: 'b', label: 'b', type: 'number', default: -3, width: 'sm' },
    { key: 'c', label: 'c', type: 'number', default: -10, width: 'sm' },
  ],
  compute: ({ a, b, c }) => {
    if (![a, b, c].every(isNum)) return bad('Enter a, b and c.');
    if (a === 0) {
      if (b === 0) return bad(c === 0 ? 'Every x is a solution (0 = 0).' : 'No solution: the equation reduces to a false statement.');
      return { results: [{ label: 'Linear equation, x =', value: f(-c / b), big: true }], note: 'With a = 0 the equation is linear: bx + c = 0, so x = −c ÷ b.' };
    }
    const D = b * b - 4 * a * c;
    const vx = -b / (2 * a);
    const vy = c - (b * b) / (4 * a);
    const results: CalcResult['results'] = [];
    let roots: number[] = [];
    let factored = '';
    if (D > 0) {
      const s = Math.sqrt(D);
      // numerically stable roots
      const q = -0.5 * (b + Math.sign(b || 1) * s);
      roots = [q / a, c / q].sort((m, n) => m - n);
      results.push({ label: 'Two real roots', value: `x₁ = ${f(roots[0])},  x₂ = ${f(roots[1])}`, big: true });
      factored = `${f(a)}(x ${roots[0] < 0 ? '+' : '−'} ${f(Math.abs(roots[0]))})(x ${roots[1] < 0 ? '+' : '−'} ${f(Math.abs(roots[1]))})`;
    } else if (D === 0) {
      roots = [vx];
      results.push({ label: 'One repeated real root', value: `x = ${f(vx)}`, big: true });
      factored = `${f(a)}(x ${vx < 0 ? '+' : '−'} ${f(Math.abs(vx))})²`;
    } else {
      const im = Math.sqrt(-D) / (2 * Math.abs(a));
      results.push({ label: 'Two complex roots', value: `x = ${f(vx)} ± ${f(im)}i`, big: true });
    }
    results.push(
      { label: 'Discriminant (b² − 4ac)', value: f(D) },
      { label: 'Vertex', value: `(${f(vx)}, ${f(vy)})`, hint: a > 0 ? 'minimum point' : 'maximum point' },
      { label: 'Axis of symmetry', value: `x = ${f(vx)}` },
      { label: 'y-intercept', value: `(0, ${f(c)})` },
      { label: 'Sum / product of roots', value: `${f(-b / a)} / ${f(c / a)}` },
    );
    if (factored) results.push({ label: 'Factored form', value: factored });
    return {
      results,
      element: parabolaPlot(a, b, c, roots),
      note: `x = (−b ± √(b² − 4ac)) ÷ 2a = (${f(-b)} ± √${f(D)}) ÷ ${f(2 * a)}.`,
    };
  },
});

// ---------------------------------------------------------------------------
type Frac = { n: bigint; d: bigint };
function parseFraction(s: string): Frac | null {
  const t = String(s).trim().replace(/\s+/g, ' ');
  let m = /^([-+]?)(\d+) (\d+)\/(\d+)$/.exec(t);
  if (m) {
    const w = BigInt(m[2]);
    const d = BigInt(m[4]);
    if (d === 0n) return null;
    const n = w * d + BigInt(m[3]);
    return norm({ n: m[1] === '-' ? -n : n, d });
  }
  m = /^([-+]?\d+)\s*\/\s*([-+]?\d+)$/.exec(t);
  if (m) {
    const d = BigInt(m[2]);
    if (d === 0n) return null;
    return norm({ n: BigInt(m[1]), d });
  }
  m = /^([-+]?)(\d*)\.(\d+)$/.exec(t);
  if (m) {
    const d = 10n ** BigInt(m[3].length);
    const n = BigInt((m[2] || '0') + m[3]);
    return norm({ n: m[1] === '-' ? -n : n, d });
  }
  m = /^[-+]?\d+$/.exec(t);
  if (m) return { n: BigInt(t), d: 1n };
  return null;
}
function norm(x: Frac): Frac {
  if (x.d < 0n) x = { n: -x.n, d: -x.d };
  const g = bgcd(x.n, x.d) || 1n;
  return { n: x.n / g, d: x.d / g };
}
const fracStr = (x: Frac) => (x.d === 1n ? `${x.n}` : `${x.n}/${x.d}`);
function mixed(x: Frac) {
  if (x.d === 1n || babs(x.n) < x.d) return fracStr(x);
  const w = x.n / x.d;
  const r = babs(x.n % x.d);
  return r ? `${w} ${r}/${x.d}` : `${w}`;
}
function fracDecimal(x: Frac, digits = 12): string {
  const neg = x.n < 0n;
  let n = babs(x.n);
  const int = n / x.d;
  n = n % x.d;
  let s = '';
  const seen = new Map<string, number>();
  while (n && s.length < 40) {
    const key = n.toString();
    if (seen.has(key)) {
      const i = seen.get(key)!;
      s = s.slice(0, i) + '(' + s.slice(i) + ')';
      return `${neg ? '−' : ''}${int}.${s}`;
    }
    seen.set(key, s.length);
    n *= 10n;
    s += (n / x.d).toString();
    n %= x.d;
  }
  if (s.length > digits && n) s = s.slice(0, digits) + '…';
  return `${neg ? '−' : ''}${int}${s ? '.' + s : ''}`;
}
const fraction = calcTool({
  fields: [
    { key: 'a', label: 'First fraction', type: 'text', default: '1 1/2', mono: true, placeholder: 'e.g. 3/4, 2 1/3, 0.25' },
    { key: 'op', label: 'Operation', type: 'segmented', options: [{ value: '+', label: '+' }, { value: '-', label: '−' }, { value: '*', label: '×' }, { value: '/', label: '÷' }], default: '+' },
    { key: 'b', label: 'Second fraction', type: 'text', default: '3/4', mono: true },
  ],
  compute: ({ a, b, op }) => {
    const x = parseFraction(a);
    const y = parseFraction(b);
    if (!x || !y) return bad('Enter fractions like 3/4, mixed numbers like 2 1/3, whole numbers or decimals. Denominators cannot be zero.');
    let r: Frac;
    let step = '';
    if (op === '+' || op === '-') {
      const l = (x.d * y.d) / bgcd(x.d, y.d);
      const xn = x.n * (l / x.d);
      const yn = y.n * (l / y.d);
      r = norm({ n: op === '+' ? xn + yn : xn - yn, d: l });
      step = `Common denominator ${l}: ${xn}/${l} ${op === '+' ? '+' : '−'} ${yn}/${l} = ${op === '+' ? xn + yn : xn - yn}/${l}`;
    } else if (op === '*') {
      r = norm({ n: x.n * y.n, d: x.d * y.d });
      step = `Multiply across: (${x.n} × ${y.n}) / (${x.d} × ${y.d}) = ${x.n * y.n}/${x.d * y.d}`;
    } else {
      if (y.n === 0n) return bad('Cannot divide by zero.');
      r = norm({ n: x.n * y.d, d: x.d * y.n });
      step = `Multiply by the reciprocal: ${fracStr(x)} × ${y.d}/${y.n}`;
    }
    const sym = { '+': '+', '-': '−', '*': '×', '/': '÷' }[op as '+'];
    return {
      results: [
        { label: `${mixed(x)} ${sym} ${mixed(y)} =`, value: fracStr(r), big: true },
        { label: 'Mixed number', value: mixed(r) },
        { label: 'Decimal', value: fracDecimal(r) },
        { label: 'Percent', value: pct((Number(r.n) / Number(r.d)) * 100, 6) },
      ],
      note: `${step}, then simplify by the GCD.`,
    };
  },
});

// ---------------------------------------------------------------------------
const ROMAN: [number, string][] = [
  [1000, 'M'],
  [900, 'CM'],
  [500, 'D'],
  [400, 'CD'],
  [100, 'C'],
  [90, 'XC'],
  [50, 'L'],
  [40, 'XL'],
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
];
export function toRoman(n: number, vinculum = false): string {
  if (!Number.isInteger(n) || n < 1) throw new Error('Roman numerals start at 1');
  if (n >= 4000) {
    if (!vinculum) throw new Error('Standard Roman numerals stop at 3,999 (turn on large numbers)');
    if (n > 3999999) throw new Error('Up to 3,999,999 with the overline notation');
    const th = Math.floor(n / 1000);
    const rest = n % 1000;
    const over = toRoman(th).split('').map((c) => c + '̅').join('');
    return over + (rest ? toRoman(rest) : '');
  }
  let out = '';
  for (const [v, s] of ROMAN) while (n >= v) {
    out += s;
    n -= v;
  }
  return out;
}
export function fromRoman(s: string): { value: number; standard: boolean } {
  const t = s.toUpperCase().replace(/\s+/g, '');
  if (!/^[MDCLXVI̅]+$/.test(t)) throw new Error('Only the letters I, V, X, L, C, D and M are allowed');
  // overlined part multiplies by 1000
  let total = 0;
  const m = /^((?:[MDCLXVI]̅)+)(.*)$/.exec(t);
  let rest = t;
  if (m) {
    total = fromRoman(m[1].replace(/̅/g, '')).value * 1000;
    rest = m[2];
  }
  const val: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  let sub = 0;
  for (let i = 0; i < rest.length; i++) {
    const v = val[rest[i]];
    const nx = val[rest[i + 1]] ?? 0;
    sub += v < nx ? -v : v;
  }
  total += sub;
  const standard = rest === '' || (sub > 0 && sub < 4000 && toRoman(sub) === rest);
  return { value: total, standard };
}
const roman = textTool({
  inputLabel: 'Numbers or Roman numerals (one per line)',
  outputLabel: 'Converted',
  sample: '2026\n1994\nMCMXC\nXLII\n3999',
  initial: '2026\n1994\nMCMXC\nXLII',
  options: [{ key: 'vinculum', label: 'Allow large numbers (overline notation up to 3,999,999)', type: 'checkbox', default: false }],
  downloadName: 'roman-numerals.txt',
  transform: (input, o) =>
    input
      .split('\n')
      .map((line) => {
        const t = line.trim();
        if (!t) return '';
        try {
          if (/^[\d,_ ]+$/.test(t)) {
            const n = Number(t.replace(/[,_ ]/g, ''));
            return `${fmt(n, 0)} = ${toRoman(n, !!o.vinculum)}`;
          }
          const r = fromRoman(t);
          return `${t.toUpperCase()} = ${fmt(r.value, 0)}${r.standard ? '' : '  (non-standard form; usually written ' + (r.value > 0 && r.value < 4000 ? toRoman(r.value) : '?') + ')'}`;
        } catch (e: any) {
          return `${t}: ${e.message}`;
        }
      })
      .join('\n'),
});

export default {
  'percentage-change': percentChange,
  'ratio-calculator': ratio,
  'proportion-calculator': proportion,
  'average-calculator': average,
  'weighted-average': weighted,
  'prime-checker': prime,
  'gcd-lcm': gcdLcm,
  'factorial-calculator': factorialTool,
  'exponent-calculator': exponent,
  'logarithm-calculator': logarithm,
  'modulo-calculator': modulo,
  'quadratic-solver': quadratic,
  'fraction-calculator': fraction,
  'roman-numerals': roman,
};
