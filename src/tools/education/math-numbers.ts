import type { ToolMount } from '../types';
import { type CalcResult, type OptionSpec, type OptionValues } from '../../lib/factories';
import { renderOptions } from '../../lib/options';
import { h, stack, panel, row, button, notice, setChildren, downloadText, table, toast, type Stat } from '../../lib/ui';
import { calcTool, num, need, steps, wrap, pre, Frac, sup, group, parseBig, babs, bgcd, factorize, countFactors, factorText, minus, svg, svgRoot, svgButtons, text, type Step } from './_math-core';

const M = (m: string) => (v: OptionValues) => v.mode === m;
/** Rounded value that also works beyond the range of ordinary numbers. */
const wide = (f: Frac, sig = 9): string => {
  const x = f.toNumber();
  if (f.isZero || (Number.isFinite(x) && Math.abs(x) > 1e-300)) return num(x, sig);
  let e = babs(f.n).toString().length - f.d.toString().length;
  const at = (k: number) => { const s = 7 - k; return s >= 0 ? (babs(f.n) * 10n ** BigInt(s)) / f.d : babs(f.n) / (f.d * 10n ** BigInt(-s)); };
  if (at(e) < 10n ** 7n) e--;
  const d = at(e).toString();
  return `${f.sign < 0 ? '−' : ''}${`${d[0]}.${d.slice(1)}`.replace(/\.?0+$/, '')} × 10${sup(e)}`;
};
const fr = (f: Frac) => { const s = f.toString(); return s.length <= 22 ? s : wide(f); };
const par = (f: Frac) => (f.sign < 0 || !f.isInt ? `(${fr(f)})` : fr(f));

// ================================================================ sequences
const seqFields = (geo: boolean): OptionSpec[] => [
  { key: 'mode', label: 'I know', type: 'segmented', options: [{ value: 'first', label: geo ? 'First term and ratio' : 'First term and difference' }, { value: 'two', label: 'Any two terms' }], default: 'first' },
  { key: 'a', label: 'First term (a₁)', type: 'text', default: geo ? '3' : '5', mono: true, showIf: M('first') },
  { key: 'd', label: geo ? 'Common ratio (r)' : 'Common difference (d)', type: 'text', default: geo ? '2' : '3', mono: true, showIf: M('first') },
  { key: 'p', label: 'Position of the first known term', type: 'number', default: 2, min: 1, step: 1, showIf: M('two') }, { key: 'pv', label: 'Its value', type: 'text', default: geo ? '6' : '8', mono: true, showIf: M('two') },
  { key: 'q', label: 'Position of the second known term', type: 'number', default: 5, min: 1, step: 1, showIf: M('two') }, { key: 'qv', label: 'Its value', type: 'text', default: geo ? '48' : '17', mono: true, showIf: M('two') },
  { key: 'n', label: 'Number of terms (n)', type: 'number', default: 10, min: 1, max: 500, step: 1 },
];
/** Exact k-th root of a fraction, or null. */
function fracRoot(f: Frac, k: number): Frac | null {
  if (f.sign < 0 && k % 2 === 0) return null;
  const root = (b: bigint): bigint | null => {
    if (b < 2n) return b;
    let lo = 1n, hi = 1n;
    while (hi ** BigInt(k) < b) hi *= 2n;
    while (lo < hi) { const m = (lo + hi) / 2n; if (m ** BigInt(k) < b) lo = m + 1n; else hi = m; }
    return lo ** BigInt(k) === b ? lo : null;
  };
  const a = root(babs(f.n)), b = root(f.d);
  return a === null || b === null ? null : new Frac(f.sign < 0 ? -a : a, b);
}
const sequence = (geo: boolean) => calcTool({
  fields: seqFields(geo),
  compute: (v): CalcResult => {
    const n = need(v.n, 'the number of terms', { min: 1, max: 500, int: true });
    let a: Frac, d: Frac;
    const st: Step[] = [];
    if (v.mode === 'first') { a = Frac.parse(v.a, 'the first term'); d = Frac.parse(v.d, geo ? 'the ratio' : 'the difference'); }
    else {
      const p = need(v.p, 'the first position', { min: 1, max: 500, int: true }), q = need(v.q, 'the second position', { min: 1, max: 500, int: true });
      if (p === q) throw new Error('The two positions must be different.');
      const x = Frac.parse(v.pv, 'the first value'), y = Frac.parse(v.qv, 'the second value');
      if (!geo) {
        d = y.sub(x).div(new Frac(q - p)); a = x.sub(d.mul(new Frac(p - 1)));
        st.push(['Find the difference from the two terms', `d = (${fr(y)} − ${par(x)}) / (${q} − ${p}) = ${fr(d)}`], ['Go back to the first term', `a₁ = ${fr(x)} − ${p - 1} × ${par(d)} = ${fr(a)}`]);
      } else {
        if (x.isZero || y.isZero) throw new Error('Terms of a geometric sequence with a usable ratio cannot be 0.');
        const [lo, hi, k] = q > p ? [x, y, q - p] : [y, x, p - q];
        const r = fracRoot(hi.div(lo), k);
        if (!r) {
          if (hi.div(lo).sign < 0 && k % 2 === 0) throw new Error('No real ratio gives these two terms: an even number of steps cannot change the sign.');
          throw new Error(`The ratio is not a fraction: r = (${fr(hi.div(lo))})^(1/${k}) ≈ ${num(Math.sign(hi.div(lo).toNumber()) * Math.abs(hi.div(lo).toNumber()) ** (1 / k), 9)}. Enter it as the ratio with a decimal value instead.`);
        }
        d = r; a = x.div(d.pow(p - 1));
        st.push(['Find the ratio from the two terms', `r^${k} = ${fr(hi)} / ${par(lo)} = ${fr(hi.div(lo))}, so r = ${fr(d)}${k % 2 === 0 ? ` (r = ${fr(d.neg())} also works)` : ''}`], ['Go back to the first term', `a₁ = ${fr(x)} / ${par(d)}${sup(p - 1)} = ${fr(a)}`]);
      }
    }
    const terms: Frac[] = [a], sums: Frac[] = [a];
    for (let i = 1; i < n; i++) { terms.push(geo ? terms[i - 1].mul(d) : terms[i - 1].add(d)); sums.push(sums[i - 1].add(terms[i])); }
    const an = terms[n - 1], Sn = sums[n - 1];
    const res: Stat[] = [{ label: `Term ${n}`, value: fr(an), big: true, hint: an.isInt || fr(an) === wide(an) ? undefined : wide(an) }, { label: `Sum of ${n} terms`, value: fr(Sn), big: true, hint: Sn.isInt || fr(Sn) === wide(Sn) ? undefined : wide(Sn) }];
    let rule: string;
    if (geo) {
      rule = `aₙ = ${fr(a)} × ${par(d)}ⁿ⁻¹`;
      const conv = d.abs().cmp(Frac.one) < 0;
      res.push({ label: 'Sum to infinity', value: a.isZero ? '0' : conv ? fr(a.div(Frac.one.sub(d))) : 'Diverges', hint: conv ? undefined : 'Needs a ratio between −1 and 1' });
      st.push(['General term', 'aₙ = a₁ × rⁿ⁻¹', `a${n} = ${fr(a)} × ${par(d)}${sup(n - 1)} = ${fr(an)}`], d.isOne ? ['Sum when r = 1', `Sₙ = n × a₁ = ${fr(Sn)}`] : ['Sum of n terms', 'Sₙ = a₁(1 − rⁿ) / (1 − r)', `S${n} = ${fr(Sn)}`]);
    } else {
      const c = a.sub(d);
      rule = d.isZero ? `aₙ = ${fr(a)}` : `aₙ = ${d.isOne ? '' : d.neg().isOne ? '−' : par(d)}n${c.isZero ? '' : ` ${c.sign < 0 ? '−' : '+'} ${fr(c.abs())}`}`;
      st.push(['General term', 'aₙ = a₁ + (n − 1)d', `a${n} = ${fr(a)} + ${n - 1} × ${par(d)} = ${fr(an)}`], ['Sum of n terms', 'Sₙ = n(a₁ + aₙ) / 2', `S${n} = ${n} × (${fr(a)} + ${par(an)}) / 2 = ${fr(Sn)}`]);
    }
    res.push({ label: 'Rule', value: rule }, { label: geo ? 'Ratio' : 'Difference', value: fr(d) });
    return {
      results: res, note: terms.slice(0, 8).map(fr).join(', ') + (n > 8 ? ', …' : ''), element: steps(st),
      table: { headers: ['n', 'Term', 'Running sum'], rows: terms.map((t, i) => [i + 1, fr(t), fr(sums[i])]), title: 'Terms', csvName: `${geo ? 'geometric' : 'arithmetic'}-sequence.csv` },
    };
  },
});

function fibPair(n: number): [bigint, bigint] { // fast doubling
  if (n === 0) return [0n, 1n];
  const [a, b] = fibPair(n >> 1), c = a * (2n * b - a), d = a * a + b * b;
  return n & 1 ? [d, c + d] : [c, d];
}
const isSq = (n: bigint) => { if (n < 0n) return false; if (n < 2n) return true; let x = 1n << BigInt((n.toString(2).length + 1) >> 1); for (;;) { const y = (x + n / x) / 2n; if (y >= x) return x * x === n; x = y; } };
const fibonacci = calcTool({
  fields: [
    { key: 'n', label: 'How many terms', type: 'number', default: 20, min: 1, max: 1000, step: 1 },
    { key: 'kind', label: 'Start values', type: 'select', options: [{ value: '0,1', label: 'Fibonacci: 0, 1' }, { value: '1,1', label: 'Fibonacci: 1, 1' }, { value: '2,1', label: 'Lucas numbers: 2, 1' }, { value: 'c', label: 'My own' }], default: '0,1' },
    { key: 'a', label: 'First value', type: 'text', default: '3', showIf: (v) => v.kind === 'c' }, { key: 'b', label: 'Second value', type: 'text', default: '7', showIf: (v) => v.kind === 'c' },
    { key: 'k', label: 'Exact Fibonacci number F(k), k =', type: 'number', default: 100, min: 0, max: 20000, step: 1, hint: 'F(0) = 0, F(1) = 1. Up to k = 20,000.' }, { key: 'chk', label: 'Is this a Fibonacci number?', type: 'text', default: '144' },
  ],
  compute: (v): CalcResult => {
    const n = need(v.n, 'the number of terms', { min: 1, max: 1000, int: true });
    const [a, b] = v.kind === 'c' ? [parseBig(v.a, 'the first value'), parseBig(v.b, 'the second value')] : (v.kind.split(',').map((s: string) => BigInt(s)) as [bigint, bigint]);
    const t = [a, b];
    while (t.length < n) t.push(t[t.length - 1] + t[t.length - 2]);
    t.length = n;
    const res: Stat[] = [{ label: `Term ${n}`, value: String(t[n - 1]).length > 24 ? `${String(t[n - 1]).length} digits` : group(String(t[n - 1])), big: true }, { label: 'Sum of all terms', value: (() => { const s = String(t.reduce((x, y) => x + y, 0n)); return s.length > 24 ? `${s.length} digits` : group(s); })() }];
    if (n > 1 && t[n - 2] !== 0n) res.push({ label: 'Last ratio', value: num(new Frac(t[n - 1], t[n - 2]).toNumber(), 12), hint: 'Approaches φ = 1.6180339887…' });
    if (String(v.chk).trim()) { const c = parseBig(v.chk, 'the check'); const yes = c >= 0n && (isSq(5n * c * c + 4n) || isSq(5n * c * c - 4n)); res.push({ label: `Is ${group(String(c)).slice(0, 24)} a Fibonacci number?`, value: yes ? 'Yes' : 'No', hint: 'Checks whether 5n² ± 4 is a perfect square' }); }
    let big: HTMLElement | null = null;
    if (Number.isFinite(v.k)) { const k = need(v.k, 'k', { min: 0, max: 20000, int: true }), f = fibPair(k)[0].toString(); big = wrap(h('strong', { style: 'font-size:14px' }, `F(${k}) has ${f.length} digit${f.length > 1 ? 's' : ''}`), h('div', { style: 'font-family:var(--mono);font-size:14px;overflow-wrap:anywhere;max-height:220px;overflow:auto;padding:12px;background:var(--surface-2);border-radius:var(--radius-sm)' }, f)); }
    return { results: res, note: t.slice(0, 15).join(', ') + (n > 15 ? ', …' : ''), element: big ?? undefined, table: { headers: ['#', 'Value'], rows: t.map((x, i) => [i + 1, String(x)]), title: 'Sequence', csvName: 'fibonacci.csv' } };
  },
});

// ================================================================ long division
/** Paper-style layout as monospace text plus a plain-language list of each step. */
function divLayout(N: string, D: bigint, intLen: number, qd: number[]) {
  const colOf = (i: number) => (i < intLen ? i : i + 1), hasDot = N.length > intLen, W = N.length + (hasDot ? 1 : 0), left = `${D} `, pad = ' '.repeat(left.length + 2);
  const line = (map: [number, string][], ch = ' ') => { const a = Array(W).fill(ch); for (const [c, s] of map) if (c >= 0) a[c] = s; return a.join(''); };
  const first = qd.findIndex((q, i) => q > 0 || i >= intLen - 1);
  const qs: [number, string][] = qd.map((q, i): [number, string] => [colOf(i), String(q)]).filter((_, i) => i >= first);
  if (hasDot) qs.push([intLen, '.']);
  const out = [pad + line(qs), `${' '.repeat(left.length)}┌─${'─'.repeat(W)}`, `${left}│ ${line([...N].map((c, i): [number, string] => [colOf(i), c]).concat(hasDot ? [[intLen, '.']] : []))}`];
  const put = (s: string, end: number): [number, string][] => [...s].map((c, i): [number, string] => [colOf(end - (s.length - 1 - i)), c]);
  let cur = 0n;
  const said: Step[] = [];
  for (let i = 0; i < N.length; i++) {
    cur = cur * 10n + BigInt(N[i]);
    if (qd[i] === 0) continue;
    const prod = BigInt(qd[i]) * D, ps = prod.toString();
    const cells = put(ps, i), firstC = Math.min(...cells.map((c) => c[0]));
    out.push(`${pad.slice(0, -1)}${firstC === 0 ? '−' : ' '}${line([...cells, ...(firstC > 0 ? [[firstC - 1, '−'] as [number, string]] : [])])}`.replace(/\s+$/, ''));
    const from = colOf(Math.max(0, i - cur.toString().length + 1));
    out.push(pad + line(Array.from({ length: colOf(i) - from + 1 }, (_, k): [number, string] => [from + k, '─'])).replace(/\s+$/, ''));
    const rem = cur - prod;
    said.push([`${D} goes into ${cur} ${qd[i]} time${qd[i] > 1 ? 's' : ''}`, `${qd[i]} × ${D} = ${prod},   ${cur} − ${prod} = ${rem}`]);
    let j = i + 1, nx = rem;
    while (j < N.length) { nx = nx * 10n + BigInt(N[j]); if (qd[j] !== 0) break; j++; }
    const end = Math.min(j, N.length - 1);
    const s = (rem === 0n ? (end > i ? '' : '0') : rem.toString()) + N.slice(i + 1, end + 1);
    out.push((pad + line(put(s || '0', end))).replace(/\s+$/, ''));
    cur = rem;
  }
  return { text: out.join('\n'), said };
}
const longDivision = calcTool({
  fields: [
    { key: 'a', label: 'Dividend (number to divide)', type: 'text', default: '4985', mono: true }, { key: 'b', label: 'Divisor (divide by)', type: 'text', default: '12', mono: true },
    { key: 'mode', label: 'Answer as', type: 'segmented', options: [{ value: 'r', label: 'Remainder' }, { value: 'd', label: 'Decimal' }], default: 'r' },
    { key: 'p', label: 'Decimal places at most', type: 'range', min: 1, max: 15, default: 4, showIf: M('d') },
  ],
  compute: (v): CalcResult => {
    const A = Frac.parse(v.a, 'the dividend'), B = Frac.parse(v.b, 'the divisor');
    if (String(v.a).includes('/') || String(v.b).includes('/')) throw new Error('Enter whole or decimal numbers, not fractions.');
    if (B.isZero) throw new Error('Division by zero is not defined.');
    const st: Step[] = [];
    const dp = (f: Frac) => { let k = 0, q = f.d; while (q > 1n) { q = q % 10n === 0n ? q / 10n : new Frac(f.n * 10n ** BigInt(k + 1), f.d).d; k++; if (new Frac(f.n * 10n ** BigInt(k), f.d).isInt) break; } return k; };
    const kb = B.isInt ? 0 : dp(B), sc = new Frac(10n ** BigInt(kb));
    const a = A.abs().mul(sc), b = B.abs().mul(sc).n;
    if (kb) st.push([`Multiply both numbers by ${sc} so the divisor is a whole number`, `${A.toDecimal(20)} ÷ ${B.toDecimal(20)} = ${A.mul(sc).toDecimal(20)} ÷ ${B.mul(sc).toDecimal(20)}`]);
    const dec = a.toDecimal(30), [ip, fp = ''] = dec.split('.');
    if (dec.length > 40 || String(b).length > 18) throw new Error('Use at most 40 digits in the dividend and 18 in the divisor.');
    const wantDec = v.mode === 'd' || fp !== '';
    let N = ip + (wantDec ? fp : ''), rem = 0n;
    const qd: number[] = [];
    const feed = (c: string) => { rem = rem * 10n + BigInt(c); qd.push(Number(rem / b)); rem %= b; };
    [...N].forEach(feed);
    if (wantDec) { const max = Math.max(fp.length, v.p); let k = fp.length; while (rem > 0n && k < max) { N += '0'; feed('0'); k++; } }
    const lay = divLayout(N, b, ip.length, qd);
    const neg = A.sign * B.sign < 0;
    const qs = qd.slice(0, ip.length).join('').replace(/^0+(?=\d)/, '') + (N.length > ip.length ? `.${qd.slice(ip.length).join('')}` : '');
    const exact = A.div(B);
    // In terms of the original numbers: undo the scaling and give the remainder the sign of the dividend.
    const left = new Frac(A.sign < 0 ? -rem : rem).div(sc).toDecimal(30);
    // repeating decimal
    let rep = '';
    { let r = babs(exact.n) % exact.d; const seen = new Map<string, number>(); let s = ''; while (r > 0n && s.length < 400 && !seen.has(String(r))) { seen.set(String(r), s.length); r *= 10n; s += r / exact.d; r %= exact.d; } const w = `${neg ? '−' : ''}${babs(exact.n) / exact.d}`; rep = r === 0n ? w + (s ? `.${s}` : '') : seen.has(String(r)) ? `${w}.${s.slice(0, seen.get(String(r)))}(${s.slice(seen.get(String(r)))})` : `${w}.${s.slice(0, 40)}…`; }
    const res: Stat[] = [{ label: 'Answer', value: `${neg ? '−' : ''}${group(qs)}${!wantDec && rem > 0n ? ` remainder ${left}` : ''}`, big: true, hint: wantDec && rem > 0n ? 'Cut off here, not rounded' : undefined }, { label: 'Exact decimal', value: rep.length > 60 ? rep.slice(0, 60) + '…' : rep, hint: rep.includes('(') ? 'Digits in brackets repeat forever' : undefined }];
    if (!wantDec) res.push({ label: 'As a mixed number', value: rem === 0n ? `${neg ? '−' : ''}${qs}` : `${neg ? '−' : ''}${qs === '0' ? '' : qs + ' '}${new Frac(rem, b)}` });
    if (!wantDec) st.push(...lay.said, ['Check: divisor × quotient + remainder', `${b} × ${qs} + ${rem} = ${b * BigInt(qs) + rem}`], ...(kb && rem > 0n ? [[`The remainder ${rem} belongs to the multiplied numbers, so divide it by ${sc}`, `remainder = ${rem} ÷ ${sc} = ${new Frac(rem).div(sc).toDecimal(30)}`] as Step] : []));
    else st.push(...lay.said, ...(rem > 0n ? [['There is still something left over, so the decimal is cut off here', `exact value: ${rep.slice(0, 80)}`] as Step] : []));
    return { results: res, note: neg ? 'The signs differ, so the answer is negative. The working uses the positive values.' : A.sign < 0 ? 'Both numbers are negative, so the answer is positive. The working uses the positive values.' : v.mode === 'r' && wantDec ? 'The dividend has decimals, so the division is carried on into decimal places instead of leaving a remainder.' : undefined, element: wrap(pre(lay.text, 18), steps(st)) };
  },
});

// ================================================================ long multiplication
const longMultiplication = calcTool({
  fields: [{ key: 'a', label: 'First number', type: 'text', default: '347', mono: true }, { key: 'b', label: 'Second number', type: 'text', default: '26', mono: true }],
  compute: (v): CalcResult => {
    const read = (s: string, l: string) => { const t = String(s).trim().replace(/[,\s]/g, '').replace(/−/g, '-'), m = /^([-+]?)(\d*)\.?(\d*)$/.exec(t); if (!m || !(m[2] + m[3])) throw new Error(`Enter a whole or decimal number for the ${l} number.`); if (t.length > 30) throw new Error('Use at most 30 digits per number.'); return { neg: m[1] === '-', d: (m[2] + m[3]).replace(/^0+(?=\d)/, ''), dp: m[3].length, s: `${m[2] || '0'}${m[3] ? '.' + m[3] : ''}` }; };
    const A = read(v.a, 'first'), B = read(v.b, 'second');
    const x = BigInt(A.d), y = BigInt(B.d), dp = A.dp + B.dp, total = x * y;
    const parts = [...B.d].reverse().map((c, i) => ({ c, i, p: BigInt(c) * x * 10n ** BigInt(i) }));
    const place = (s: string, k: number) => { if (!k) return s; const t = s.padStart(k + 1, '0'); return `${t.slice(0, -k)}.${t.slice(-k)}`; };
    const trim = (s: string) => (s.includes('.') ? s.replace(/\.?0+$/, '') : s);
    const ans = trim(place(total.toString(), dp)), neg = A.neg !== B.neg && total !== 0n;
    const W = Math.max(total.toString().length, B.d.length + 2, A.d.length) + 2, r = (s: string) => s.padStart(W), bar = '─'.repeat(W);
    const lines = [r(A.d), `×${B.d.padStart(W - 1)}`, bar, ...(parts.length > 1 ? parts.map((p, i) => (i === parts.length - 1 ? `+${p.p.toString().padStart(W - 1)}` : r(p.p.toString()))) : []), ...(parts.length > 1 ? [bar] : []), r(total.toString())];
    const carry = (c: string) => { let k = 0; const o: string[] = []; [...A.d].reverse().forEach((q) => { const t = Number(q) * Number(c) + k; o.push(`${q} × ${c}${k ? ` + ${k}` : ''} = ${t}${t > 9 ? ` → write ${t % 10}, carry ${Math.floor(t / 10)}` : ''}`); k = Math.floor(t / 10); }); return o.join('\n'); };
    const st: Step[] = [];
    if (dp) st.push(['Ignore the decimal points for now', `${A.s} × ${B.s}  →  ${A.d} × ${B.d}`]);
    parts.slice(0, 12).forEach((p) => st.push([`Multiply ${A.d} by the ${['ones', 'tens', 'hundreds', 'thousands'][p.i] ?? `10${sup(p.i)}`} digit ${p.c}${p.i ? ` and add ${p.i} zero${p.i > 1 ? 's' : ''}` : ''}`, ...(p.c === '0' ? [] : [carry(p.c)]), `${A.d} × ${p.c}${'0'.repeat(p.c === '0' ? 0 : p.i)} = ${p.p}`]));
    if (parts.length > 1) st.push(['Add the partial products', `${parts.map((p) => p.p).join(' + ')} = ${total}`]);
    if (dp) st.push([`Put the decimal point back: ${A.dp} + ${B.dp} = ${dp} decimal place${dp > 1 ? 's' : ''}`, `${total} → ${place(total.toString(), dp)}${place(total.toString(), dp) !== ans ? ` = ${ans}` : ''}`]);
    return { results: [{ label: 'Product', value: (neg ? '−' : '') + group(ans), big: true }], note: neg ? 'One number is negative, so the product is negative.' : undefined, element: wrap(pre(lines.join('\n'), 20), steps(st)) };
  },
});

// ================================================================ times tables
const timesTable: ToolMount = (root) => {
  const out = h('div');
  type Tab = { n: number; rows: [string, string][] };
  let last: { tabs: Tab[]; grid: string[][] | null } = { tabs: [], grid: null };
  const opt = renderOptions([
    { key: 'layout', label: 'Layout', type: 'segmented', options: [{ value: 'list', label: 'Separate tables' }, { value: 'grid', label: 'One grid' }], default: 'list' },
    { key: 'from', label: 'From table', type: 'number', default: 2, min: 1, max: 1000, step: 1, width: 'sm' }, { key: 'to', label: 'To table', type: 'number', default: 10, min: 1, max: 1000, step: 1, width: 'sm' },
    { key: 'pick', label: 'Or only these tables', type: 'text', placeholder: '7, 13, 25', width: 'md' }, { key: 'up', label: 'Multiply up to', type: 'select', options: ['10', '12', '15', '20', '25'], default: '10', width: 'sm' },
    { key: 'cols', label: 'Tables per row', type: 'select', options: ['2', '3', '4', '5'], default: '3', width: 'sm', showIf: (v) => v.layout === 'list' },
    { key: 'blank', label: 'Leave answers blank for practice', type: 'checkbox', default: false }, { key: 'mix', label: 'Shuffle the order', type: 'checkbox', default: false, showIf: (v) => v.layout === 'list' },
  ], () => draw());
  function draw() {
    const v = opt.values;
    try {
      let ns: number[];
      if (String(v.pick).trim()) ns = String(v.pick).split(/[\s,;]+/).filter(Boolean).map((s) => { const k = Number(s); if (!Number.isInteger(k) || k < 1 || k > 1e6) throw new Error(`"${s}" is not a whole number from 1 to 1,000,000.`); return k; });
      else { const a = need(v.from, 'the first table', { min: 1, max: 1000, int: true }), b = need(v.to, 'the last table', { min: 1, max: 1000, int: true }); ns = Array.from({ length: Math.abs(b - a) + 1 }, (_, i) => Math.min(a, b) + i); }
      if (ns.length > 50) throw new Error('Choose at most 50 tables at a time.');
      const up = Number(v.up), ks = Array.from({ length: up }, (_, i) => i + 1);
      if (v.layout === 'grid') {
        const g = [['×', ...ks.map(String)], ...ns.map((n) => [String(n), ...ks.map((k) => (v.blank ? '' : String(n * k)))])];
        last = { tabs: [], grid: g };
        const cell = 'border:1px solid var(--border);padding:8px 10px;text-align:center;font-variant-numeric:tabular-nums;min-width:38px;height:36px;';
        setChildren(out, h('div', { style: 'overflow-x:auto' }, h('table', { style: 'border-collapse:collapse;margin:0 auto;font-size:15px' }, g.map((r, i) => h('tr', null, r.map((c, j) => h(i && j ? 'td' : 'th', { style: cell + (i && j ? '' : 'background:var(--accent-soft);color:var(--accent);font-weight:700;') }, c)))))));
        return;
      }
      const tabs = ns.map((n): Tab => { const o = [...ks]; if (v.mix) for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return { n, rows: o.map((k) => [`${n} × ${k}`, v.blank ? '' : String(n * k)]) }; });
      last = { tabs, grid: null };
      setChildren(out, h('div', { style: `display:grid;grid-template-columns:repeat(auto-fill,minmax(max(150px,calc(100%/${v.cols} - 14px)),1fr));gap:14px` }, tabs.map((t) => h('div', { style: 'border:1.5px solid transparent;border-radius:var(--radius);overflow:hidden;background:var(--card)' }, h('div', { style: 'background:var(--accent-soft);color:var(--ink);font-weight:700;padding:8px 14px' }, `Table of ${t.n}`), h('div', { style: 'padding:8px 14px' }, t.rows.map(([l, r]) => h('div', { style: 'display:flex;justify-content:space-between;gap:8px;padding:3px 0;font-variant-numeric:tabular-nums;font-size:15px' }, h('span', { style: 'color:var(--text-2)' }, `${l} =`), r ? h('strong', null, r) : h('span', { style: 'border-bottom:1px solid var(--border-strong);min-width:46px' })))))))) ;
    } catch (e: any) { last = { tabs: [], grid: null }; setChildren(out, notice(e.message, 'warn')); }
  }
  function print() {
    if (!last.tabs.length && !last.grid) return toast('Fix the settings first');
    const f = h('iframe', { style: 'position:fixed;right:0;bottom:0;width:0;height:0;border:0', title: 'Print times tables' });
    document.body.append(f);
    const d = f.contentDocument!;
    const el = (t: string, txt = '', cls = '') => { const x = d.createElement(t); if (txt) x.textContent = txt; if (cls) x.className = cls; return x; };
    d.title = 'Times tables';
    d.head.append(el('style', `body{font:14px system-ui,sans-serif;color:#111;margin:0}h1{font-size:20px;margin:0 0 12px}.g{display:grid;grid-template-columns:repeat(${opt.values.cols},1fr);gap:12px}.t{border:1px solid #999;border-radius:8px;padding:8px 12px;break-inside:avoid}.t b.h{display:block;border-bottom:1px solid #ccc;padding-bottom:4px;margin-bottom:4px}.r{display:flex;justify-content:space-between;padding:2px 0}.u{border-bottom:1px solid #555;min-width:44px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #888;padding:7px 4px;text-align:center;height:18px}th{background:#eee}@page{margin:14mm}`));
    d.body.append(el('h1', 'Times tables'));
    if (last.grid) { const t = el('table'); last.grid.forEach((r, i) => { const tr = el('tr'); r.forEach((c, j) => tr.append(el(i && j ? 'td' : 'th', c))); t.append(tr); }); d.body.append(t); }
    else { const g = el('div', '', 'g'); last.tabs.forEach((t) => { const b = el('div', '', 't'); b.append(el('b', `Table of ${t.n}`, 'h')); t.rows.forEach(([l, r]) => { const w = el('div', '', 'r'); w.append(el('span', `${l} =`), el(r ? 'b' : 'span', r, r ? '' : 'u')); b.append(w); }); g.append(b); }); d.body.append(g); }
    f.contentWindow!.addEventListener('afterprint', () => setTimeout(() => f.remove(), 100));
    f.contentWindow!.focus();
    f.contentWindow!.print();
  }
  const csv = () => {
    if (last.grid) return downloadText(last.grid.map((r) => r.join(',')).join('\n'), 'times-tables.csv', 'text/csv');
    if (!last.tabs.length) return toast('Nothing to download');
    downloadText(['Question,Answer', ...last.tabs.flatMap((t) => t.rows.map(([a, b]) => `${a.replace('×', 'x')},${b}`))].join('\n'), 'times-tables.csv', 'text/csv');
  };
  root.append(stack(panel('Settings', opt.el), panel({ title: 'Times tables', actions: [button('Print or save PDF', { icon: 'printer', size: 'sm', variant: 'primary', onClick: print }), button('CSV', { icon: 'download', size: 'sm', onClick: csv })] }, out)));
  draw();
};

// ================================================================ factor tree and LCM
type T = { v: number; l?: T; r?: T };
function buildTree(n: number, balanced: boolean): T {
  const f = factorize(n);
  if (f.length < 2) return { v: n };
  let a = f[0];
  if (balanced) { let best = Infinity; const rec = (i: number, p: number) => { if (i === f.length) { if (p > 1 && p < n && Math.abs(Math.log(p) - Math.log(n) / 2) < best) { best = Math.abs(Math.log(p) - Math.log(n) / 2); a = p; } return; } rec(i + 1, p); rec(i + 1, p * f[i]); }; if (f.length <= 14) rec(0, 1); else a = f.filter((_, i) => i % 2).reduce((x, y) => x * y, 1); if (a > n / a) a = n / a; }
  return { v: n, l: buildTree(a, balanced), r: buildTree(n / a, balanced) };
}
function treeSvg(t: T): SVGSVGElement {
  const X = 62, Y = 70, nodes: SVGElement[] = [], lines: SVGElement[] = [];
  let leaf = 0, depth = 0;
  const w = (v: number) => Math.max(38, String(v).length * 9 + 18);
  const gap = Math.max(X, ...[t.v].map((v) => Math.min(130, w(v) * 0.7)));
  const go = (n: T, d: number): number => {
    depth = Math.max(depth, d);
    const y = 34 + d * Y;
    let x: number;
    if (n.l && n.r) { const a = go(n.l, d + 1), b = go(n.r, d + 1); x = (a + b) / 2; for (const c of [a, b]) lines.push(svg('line', { x1: x, y1: y + 16, x2: c, y2: y + Y - 18, stroke: 'var(--border-strong)', 'stroke-width': 2 })); }
    else x = 80 + leaf++ * gap;
    const prime = !n.l, ww = w(n.v);
    nodes.push(svg('rect', { x: x - ww / 2, y: y - 18, width: ww, height: 36, rx: 18, fill: prime ? 'var(--accent)' : 'var(--surface-2)', stroke: prime ? 'var(--accent)' : 'var(--border-strong)', 'stroke-width': 1.5 }), text(x, y + 1, String(n.v), { 'font-size': 15, 'font-weight': 600, fill: prime ? 'var(--accent-ink)' : 'var(--text)' }));
    return x;
  };
  go(t, 0);
  return svgRoot(160 + (leaf - 1) * gap, depth * Y + 68, 'Prime factor tree', ...lines, ...nodes);
}
const factorTree = calcTool({
  fields: [{ key: 'n', label: 'Number', type: 'number', default: 360, min: 2, max: 1e12, step: 1, hint: 'Whole number from 2 to 1,000,000,000,000' }, { key: 's', label: 'Split into', type: 'segmented', options: [{ value: 'p', label: 'Smallest prime first' }, { value: 'b', label: 'Similar sized factors' }], default: 'p' }],
  compute: (v): CalcResult => {
    const n = need(v.n, 'the number', { min: 2, max: 1e12, int: true }), f = factorize(n), c = countFactors(f);
    const count = c.reduce((s, [, k]) => s * (k + 1), 1);
    let divs = [1];
    for (const [p, k] of c) divs = divs.flatMap((d) => Array.from({ length: k + 1 }, (_, i) => d * p ** i));
    divs.sort((a, b) => a - b);
    const el = treeSvg(buildTree(n, v.s === 'b'));
    const st: Step[] = [];
    let m = n;
    for (const p of f.slice(0, 40)) { st.push([m === p ? `${p} is prime, so stop here` : `Divide by the prime ${p}`, `${group(String(m))} ÷ ${p} = ${group(String(m / p))}`]); m /= p; }
    return {
      results: [{ label: 'Prime factorisation', value: factorText(f), big: true, hint: f.length > 1 ? f.join(' × ') : 'This number is prime' }, { label: 'Number of divisors', value: num(count) }, { label: 'Sum of divisors', value: num(divs.reduce((a, b) => a + b, 0), 15) }, { label: 'Distinct primes', value: c.length }],
      element: wrap(row(svgButtons(() => el, `factor-tree-${n}`)), h('div', { style: 'overflow-x:auto' }, el), steps(st, 'Repeated division')),
      note: divs.length <= 60 ? `Divisors: ${divs.map((d) => group(String(d))).join(', ')}` : `The first divisors are ${divs.slice(0, 30).join(', ')}, …`,
    };
  },
});
const lcmSteps = calcTool({
  fields: [{ key: 'l', label: 'Numbers', type: 'text', default: '12, 18, 30', mono: true, hint: '2 to 10 whole numbers, separated by commas' }, { key: 'm', label: 'Method', type: 'select', options: [{ value: 'p', label: 'Prime factorisation' }, { value: 'd', label: 'Division ladder' }, { value: 'g', label: 'Using the GCD' }, { value: 'l', label: 'Listing multiples' }], default: 'p' }],
  compute: (v): CalcResult => {
    const a = String(v.l).split(/[\s,;]+/).filter(Boolean).map((s) => { const k = Number(s); if (!Number.isInteger(k) || k < 1 || k > 1e9) throw new Error(`"${s}" is not a whole number from 1 to 1,000,000,000.`); return k; });
    if (a.length < 2 || a.length > 10) throw new Error('Enter between 2 and 10 numbers.');
    const big = a.map(BigInt), L = big.reduce((x, y) => (x / bgcd(x, y)) * y), G = big.reduce((x, y) => bgcd(x, y));
    let el: HTMLElement;
    if (v.m === 'p') {
      const fs = a.map((n) => new Map(countFactors(factorize(n)))), ps = [...new Set(fs.flatMap((m) => [...m.keys()]))].sort((x, y) => x - y), mx = ps.map((p) => Math.max(...fs.map((m) => m.get(p) ?? 0)));
      el = wrap(ps.length ? table(['Number', ...ps.map((p) => `Power of ${p}`)], [...a.map((n, i) => [String(n), ...ps.map((p) => fs[i].get(p) ?? 0)]), ['Highest', ...mx]]) : null, steps([['Write each number as a product of primes', a.map((n) => `${n} = ${factorText(factorize(n))}`).join('\n')], ['Take the highest power of every prime', ps.map((p, i) => `${p}${mx[i] > 1 ? sup(mx[i]) : ''}`).join(', ') || 'All numbers are 1'], ['Multiply them', `LCM = ${ps.map((p, i) => `${p}${mx[i] > 1 ? sup(mx[i]) : ''}`).join(' × ') || 1} = ${group(String(L))}`]]));
    } else if (v.m === 'd') {
      const rows: (string | number)[][] = [], ds: number[] = [];
      let c = [...a];
      while (c.some((x) => x > 1)) { const p = Math.min(...c.filter((x) => x > 1).map((x) => factorize(x)[0])); rows.push([p, ...c]); ds.push(p); c = c.map((x) => (x % p === 0 ? x / p : x)); }
      rows.push(['', ...c]);
      el = wrap(table(['Divide by', ...a.map((_, i) => `Number ${i + 1}`)], rows), steps([['Divide by the smallest prime that goes into at least one number. Bring down the others unchanged', 'Stop when every number is 1'], ['Multiply all the divisors on the left', `LCM = ${ds.join(' × ') || 1} = ${group(String(L))}`]]));
    } else if (v.m === 'g') {
      const st: Step[] = [];
      let x = big[0];
      for (const y of big.slice(1)) { const gs: string[] = []; let [p, q] = x > y ? [x, y] : [y, x]; while (q) { gs.push(`${p} = ${p / q} × ${q} + ${p % q}`); [p, q] = [q, p % q]; } st.push([`GCD of ${x} and ${y} by the Euclidean algorithm`, gs.join('\n'), `GCD = ${p}`], ['LCM = first × second ÷ GCD', `${x} × ${y} ÷ ${p} = ${(x / p) * y}`]); x = (x / p) * y; }
      el = steps(st);
    } else {
      const cap = 60;
      el = wrap(...a.map((n) => { const k = L / BigInt(n), m = Number(k < BigInt(cap) ? k : BigInt(cap)); return h('div', null, h('strong', null, `Multiples of ${n}: `), h('span', { style: 'font-family:var(--mono);font-size:14px;color:var(--text-2)' }, Array.from({ length: m }, (_, i) => n * (i + 1)).slice(0, k <= cap ? -1 : undefined).join(', ') + (k > cap ? ', … ' : k > 1n ? ', ' : '')), h('span', { style: 'font-family:var(--mono);background:var(--accent-soft);color:var(--ink);font-weight:700;padding:2px 6px;border-radius:6px' }, String(L))); }), h('div', { class: 'tk-hint' }, 'The highlighted number is the first one that appears in every list.'));
    }
    return { results: [{ label: 'Least common multiple', value: group(String(L)), big: true }, { label: 'Greatest common divisor', value: group(String(G)) }, { label: 'How many times each fits', value: big.map((b) => String(L / b)).join(', ') }], element: el };
  },
});

// ================================================================ exact decimals
interface Dec { neg: boolean; digits: string; exp: number; raw: string; dot: boolean }
/** Exact parse of 0.00045, 4.5e-4, 4.5 × 10^-4 or 4.5 x 10⁻⁴. value = digits × 10^exp */
function parseDec(src: string, label = 'the number'): Dec {
  let s = String(src).trim().replace(/[−–]/g, '-').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, (m) => '^' + [...m].map((c) => (c === '⁻' ? '-' : '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c))).join('')).replace(/[\s_]/g, '').replace(/,(?=\d{3})/g, '');
  s = s.replace(/[x×*·]10(\^|\*\*)?\(?([-+]?\d+)\)?$/i, 'e$2').replace(/^([-+]?)10\^\(?([-+]?\d+)\)?$/, '$11e$2');
  const m = /^([-+]?)(\d*)(\.?)(\d*)(?:e([-+]?\d{1,4}))?$/i.exec(s);
  if (!m || !(m[2] + m[4])) throw new Error(`${label === 'the number' ? 'Enter a valid number' : `Enter a valid number for ${label}`}, such as 0.00045, 4.5e-4 or 4.5 × 10^-4.`);
  const all = m[2] + m[4];
  if (all.length > 300) throw new Error('Use at most 300 digits.');
  return { neg: m[1] === '-', digits: all.replace(/^0+(?=\d)/, ''), exp: Number(m[5] ?? 0) - m[4].length, raw: m[2] + m[3] + m[4], dot: m[3] === '.' };
}
const isZ = (d: Dec) => /^0+$/.test(d.digits);
function plain(d: { neg: boolean; digits: string; exp: number }): string {
  const { digits, exp } = d;
  let s: string;
  if (exp >= 0) s = digits + '0'.repeat(exp);
  else if (-exp < digits.length) s = `${digits.slice(0, exp)}.${digits.slice(exp)}`;
  else s = `0.${'0'.repeat(-exp - digits.length)}${digits}`;
  return (d.neg ? '−' : '') + (s.replace(/^0+(?=\d)/, '') || '0');
}
/** Round half up to k significant digits. */
function roundSig(d: Dec, k: number): Dec {
  if (isZ(d) || d.digits.length <= k) return isZ(d) ? d : { ...d, digits: d.digits.padEnd(k, '0'), exp: d.exp - (k - d.digits.length) };
  const cut = d.digits.length - k, p = 10n ** BigInt(cut);
  let q = (BigInt(d.digits) * 2n + p) / (2n * p), e = d.exp + cut;
  if (q.toString().length > k) { q /= 10n; e++; }
  return { ...d, digits: q.toString(), exp: e };
}
const sci = (d: Dec, trim = false) => { const g = trim ? d.digits.replace(/0+$/, '') || '0' : d.digits; return { m: `${d.neg ? '−' : ''}${g[0]}${g.length > 1 ? '.' + g.slice(1) : ''}`, e: isZ(d) ? 0 : d.exp + d.digits.length - 1 }; };
const E = (o: { m: string; e: number }) => `${o.m} × 10${sup(o.e)}`;
function countSig(d: Dec): { n: number; amb: boolean; marks: boolean[] } {
  const marks = [...d.raw].map(() => false);
  const nz = [...d.raw].findIndex((c) => c !== '0' && c !== '.');
  if (nz < 0) { const dp = d.raw.split('.')[1]?.length ?? 0; return { n: dp ? dp : 1, amb: true, marks: [...d.raw].map((c, i, a) => c !== '.' && (dp ? i > a.indexOf('.') : i === a.length - 1)) }; }
  let last = d.raw.length - 1;
  if (!d.dot) while (d.raw[last] === '0') last--;
  let n = 0;
  [...d.raw].forEach((c, i) => { if (c !== '.' && i >= nz && i <= last) { marks[i] = true; n++; } });
  return { n, amb: !d.dot && last < d.raw.length - 1, marks };
}
const ENG: Record<number, string> = { 30: 'quetta (Q)', 27: 'ronna (R)', 24: 'yotta (Y)', 21: 'zetta (Z)', 18: 'exa (E)', 15: 'peta (P)', 12: 'tera (T)', 9: 'giga (G)', 6: 'mega (M)', 3: 'kilo (k)', 0: 'none', '-3': 'milli (m)', '-6': 'micro (µ)', '-9': 'nano (n)', '-12': 'pico (p)', '-15': 'femto (f)', '-18': 'atto (a)', '-21': 'zepto (z)', '-24': 'yocto (y)', '-27': 'ronto (r)', '-30': 'quecto (q)' };
const scientific = calcTool({
  fields: [{ key: 'n', label: 'Number', type: 'text', default: '0.000452', mono: true, hint: 'Examples: 93000000, 4.5e-4, 6.022 × 10^23' }, { key: 'r', label: 'Round to significant figures', type: 'checkbox', default: false }, { key: 'k', label: 'Significant figures', type: 'range', min: 1, max: 15, default: 3, showIf: (v) => v.r }],
  compute: (v): CalcResult => {
    // Commas between groups of digits, Indian or international: 1,40,00,00,000 or 1,400,000,000.
    let d = parseDec(/^\s*[-+−]?\d{1,3}(,\d{2,3})*,\d{3}(?!\d)/.test(v.n) ? v.n.replace(/(\d),(?=\d)/g, '$1') : v.n);
    if (v.r) d = roundSig(d, v.k);
    const s = sci(d, !v.r), e3 = Math.floor(s.e / 3) * 3, shift = s.e - e3, g = (v.r ? d.digits : d.digits.replace(/0+$/, '') || '0').padEnd(shift + 1, '0');
    const eng = `${d.neg ? '−' : ''}${g.slice(0, shift + 1)}${g.length > shift + 1 ? '.' + g.slice(shift + 1) : ''}`;
    let p = plain(d);
    if (!v.r && p.includes('.')) p = p.replace(/\.?0+$/, '');
    const small = Math.abs(d.exp) < 400, [ip, fp] = p.split('.');
    const st: Step[] = isZ(d) ? [['Zero is written as 0', '0 × 10⁰']] : [['Move the decimal point until one non-zero digit is in front of it', `${small ? (p.length > 60 ? p.slice(0, 60) + '…' : p) : v.n} → ${s.m}`], [s.e === 0 ? 'The point did not move, so the exponent is 0' : `The point moved ${Math.abs(s.e)} place${Math.abs(s.e) > 1 ? 's' : ''} to the ${s.e > 0 ? 'left, so the exponent is positive' : 'right, so the exponent is negative'}`, E(s)]];
    return {
      results: [{ label: 'Scientific notation', value: E(s), big: true }, { label: 'E notation', value: minus(`${s.m}e${s.e}`).replace(/−/g, '-') }, { label: 'Engineering notation', value: E({ m: eng, e: e3 }) }, { label: 'SI prefix', value: ENG[e3] ? (e3 === 0 ? eng : `${eng} ${ENG[e3]}`) : 'No prefix for this size' }, { label: 'Order of magnitude', value: isZ(d) ? '—' : `10${sup(s.e)}` }],
      element: wrap(h('div', null, h('div', { class: 'tk-label' }, 'Standard form (decimal)'), h('div', { style: 'font-family:var(--mono);overflow-wrap:anywhere;font-size:15px' }, small ? group(ip) + (fp ? '.' + fp : '') : 'Too many zeros to write out')), steps(st)),
    };
  },
});
const sigfig = calcTool({
  fields: [
    { key: 'mode', label: 'Task', type: 'segmented', options: [{ value: 'one', label: 'Count and round' }, { value: 'calc', label: 'Calculate with sig figs' }], default: 'one' },
    { key: 'n', label: 'Number', type: 'text', default: '0.004050', mono: true, showIf: M('one') }, { key: 'k', label: 'Round to significant figures', type: 'range', min: 1, max: 12, default: 2, showIf: M('one') },
    { key: 'a', label: 'First value', type: 'text', default: '12.5', mono: true, showIf: M('calc') }, { key: 'op', label: 'Operation', type: 'segmented', options: ['+', '−', '×', '÷'], default: '×', showIf: M('calc') }, { key: 'b', label: 'Second value', type: 'text', default: '3.14159', mono: true, showIf: M('calc') },
  ],
  compute: (v): CalcResult => {
    if (v.mode === 'one') {
      const d = parseDec(v.n), c = countSig(d), r = roundSig(d, v.k);
      const vis = h('div', { style: 'font-family:var(--mono);font-size:28px;letter-spacing:1px;overflow-wrap:anywhere' }, [...d.raw].map((ch, i) => h('span', { style: c.marks[i] ? 'color:var(--ink);background:var(--accent-soft);font-weight:700;border-radius:4px;padding:2px 3px' : 'color:var(--text-3)' }, ch)));
      const why: Step[] = [['Digits from 1 to 9 always count, and so do zeros between them', '']];
      if (/^0*\.?0*[1-9]/.test(d.raw) && /^0/.test(d.raw)) why.push(['Leading zeros never count. They only place the decimal point', '']);
      if (/0$/.test(d.raw)) why.push([d.dot ? 'Trailing zeros count here because the number has a decimal point' : 'Trailing zeros in a whole number without a decimal point are treated as not significant', d.dot ? '' : `Write ${d.raw}. with a point, or use scientific notation, if they are measured`]);
      const p = plain(r);
      return {
        results: [{ label: 'Significant figures', value: c.n, big: true, hint: isZ(d) ? 'Zero has no non-zero digit, so textbooks differ on this' : c.amb ? 'Ambiguous: trailing zeros might be measured' : undefined }, { label: `Rounded to ${v.k}`, value: p.length > 40 ? E(sci(r)) : p, big: true, hint: E(sci(r)) }, { label: 'Decimal places', value: Math.max(0, d.raw.split('.')[1]?.length ?? 0) }],
        element: wrap(vis, steps(why.map(([t, b]) => (b ? [t, b] : [t]) as Step), 'Rules used')),
        table: { headers: ['Significant figures', 'Rounded value', 'Scientific notation'], rows: [1, 2, 3, 4, 5, 6].map((k) => { const q = roundSig(d, k); const s = plain(q); return [k, s.length > 40 ? '—' : s, E(sci(q))]; }), title: 'Rounded to other lengths', csvName: 'significant-figures.csv' },
      };
    }
    const a = parseDec(v.a, 'the first value'), b = parseDec(v.b, 'the second value'), F = (d: Dec) => Frac.parse(`${d.neg ? '-' : ''}${d.digits}`).mul(d.exp >= 0 ? new Frac(10n ** BigInt(d.exp)) : new Frac(1n, 10n ** BigInt(-d.exp)));
    if (Math.abs(a.exp) > 300 || Math.abs(b.exp) > 300) throw new Error('These numbers are too large or too small for this mode.');
    const x = F(a), y = F(b), add = v.op === '+' || v.op === '−';
    const r = v.op === '+' ? x.add(y) : v.op === '−' ? x.sub(y) : v.op === '×' ? x.mul(y) : x.div(y);
    const long = r.toDecimal(18), sa = countSig(a).n, sb = countSig(b).n;
    let out: string, why: string;
    if (add) {
      const lp = (d: Dec) => { const c = countSig(d); return d.dot || isZ(d) ? d.exp : d.exp + (d.raw.length - [...c.marks].lastIndexOf(true) - 1); };
      const pl = Math.max(lp(a), lp(b)), unit = pl >= 0 ? new Frac(10n ** BigInt(pl)) : new Frac(1n, 10n ** BigInt(-pl));
      const q = r.abs().div(unit), n = (2n * q.n + q.d) / (2n * q.d);
      out = plain({ neg: r.sign < 0 && n > 0n, digits: n.toString(), exp: pl });
      why = pl >= 0 ? `Keep digits down to the 10${sup(pl)} place, the least precise of the two values` : `Keep ${-pl} decimal place${pl < -1 ? 's' : ''}, the fewer of the two values`;
    } else {
      const k = Math.min(sa, sb);
      if (r.isZero) out = '0';
      else { let e = 0, t = r.abs(); const ten = new Frac(10n); while (t.cmp(ten) >= 0) { t = t.div(ten); e++; } while (t.cmp(Frac.one) < 0) { t = t.mul(ten); e--; } const q = t.mul(new Frac(10n ** BigInt(k + 25))), dg = (q.n / q.d).toString(); out = plain(roundSig({ neg: r.sign < 0, digits: dg, exp: e - (dg.length - 1), raw: dg, dot: true }, k)); }
      why = `Keep ${k} significant figure${k > 1 ? 's' : ''}, the smaller of ${sa} and ${sb}`;
    }
    return { results: [{ label: 'Answer', value: out, big: true }, { label: 'Unrounded', value: long }, { label: 'Sig figs in each', value: `${sa} and ${sb}` }], element: steps([['Calculate with full precision', `${v.a} ${v.op} ${v.b} = ${long}`], [add ? 'Adding and subtracting: the decimal place decides' : 'Multiplying and dividing: the number of significant figures decides', why, `= ${out}`]]) };
  },
});

// ================================================================ rounding
const RM: [string, string, string][] = [['hu', 'Half up (school rule)', 'Ties go away from zero'], ['he', "Half to even (banker's)", 'Ties go to the even neighbour'], ['hd', 'Half down', 'Ties go toward zero'], ['ceil', 'Up (ceiling)', 'Toward +∞'], ['floor', 'Down (floor)', 'Toward −∞'], ['away', 'Away from zero', 'Any remainder increases the size'], ['trunc', 'Toward zero (truncate)', 'Extra digits are dropped']];
function roundTo(x: Frac, unit: Frac, mode: string): Frac {
  const q = x.div(unit), a = babs(q.n), i = a / q.d, r = a % q.d, neg = q.n < 0n, tie = r * 2n === q.d, over = r * 2n > q.d;
  const up = r === 0n ? false : mode === 'hu' ? over || tie : mode === 'hd' ? over : mode === 'he' ? over || (tie && i % 2n === 1n) : mode === 'ceil' ? !neg : mode === 'floor' ? neg : mode === 'away';
  const n = i + (up ? 1n : 0n);
  return new Frac(neg ? -n : n).mul(unit);
}
const fixed = (f: Frac, places: number) => { const s = f.toDecimal(Math.max(places, 12)); if (places <= 0) return s; const [a, b = ''] = s.split('.'); return `${a}.${b.padEnd(places, '0')}`; };
const rounding = calcTool({
  fields: [
    { key: 'x', label: 'Number', type: 'text', default: '2745.6785', mono: true },
    { key: 'to', label: 'Round to', type: 'select', options: [{ value: 'dp', label: 'Decimal places' }, ...[['1000000', 'Nearest million'], ['1000', 'Nearest thousand'], ['100', 'Nearest hundred'], ['10', 'Nearest ten'], ['1', 'Nearest whole number']].map(([value, label]) => ({ value, label })), { value: 'm', label: 'Nearest multiple of…' }], default: 'dp' },
    { key: 'dp', label: 'Decimal places', type: 'range', min: 0, max: 12, default: 2, showIf: (v) => v.to === 'dp' }, { key: 'm', label: 'Multiple', type: 'text', default: '0.25', mono: true, hint: 'For example 5, 0.05 or 1/8', showIf: (v) => v.to === 'm' },
    { key: 'mode', label: 'Method', type: 'select', options: RM.map(([value, label]) => ({ value, label })), default: 'hu' },
  ],
  compute: (v): CalcResult => {
    const x = Frac.parse(v.x, 'the number'), unit = v.to === 'dp' ? new Frac(1n, 10n ** BigInt(v.dp)) : Frac.parse(v.to === 'm' ? v.m : v.to, 'the multiple');
    if (unit.sign <= 0) throw new Error('The multiple must be greater than 0.');
    const pl = v.to === 'dp' ? v.dp : 0, f = (q: Frac) => { const s = fixed(q, pl), [a, b] = s.split('.'); return group(a) + (b ? '.' + b : ''); };
    const r = roundTo(x, unit, v.mode), lo = roundTo(x, unit, 'floor'), hi = roundTo(x, unit, 'ceil'), mid = lo.add(hi).div(new Frac(2));
    const c = lo.eq(hi) ? null : x.cmp(mid);
    return {
      results: [{ label: 'Rounded', value: f(r), big: true }, { label: 'Change', value: `${r.cmp(x) > 0 ? '+' : ''}${r.sub(x).toDecimal(15)}` }, { label: 'Between', value: lo.eq(hi) ? 'Already exact' : `${f(lo)} and ${f(hi)}` }],
      element: steps(c === null ? [['The number is already a multiple of the rounding unit', `${x.toDecimal(15)}`]] : [['Find the two nearest candidates', `${f(lo)}  and  ${f(hi)}`], ['Compare with the halfway point', `${mid.toDecimal(15)} is halfway, and ${x.toDecimal(15)} is ${c < 0 ? 'below it' : c > 0 ? 'above it' : 'exactly on it (a tie)'}`], [`Apply "${RM.find((m) => m[0] === v.mode)![1]}"`, `${f(r)}`]]),
      table: { headers: ['Method', 'Result', 'Rule'], rows: RM.map(([k, l, d]) => [l, f(roundTo(x, unit, k)), d]), title: 'All methods compared', csvName: 'rounding.csv' },
    };
  },
});
const percentError = calcTool({
  fields: [{ key: 'm', label: 'Measured (experimental) value', type: 'number', default: 9.72 }, { key: 't', label: 'True (accepted) value', type: 'number', default: 9.81 }, { key: 's', label: 'Keep the sign (show above or below)', type: 'checkbox', default: false }],
  compute: (v): CalcResult => {
    const m = need(v.m, 'the measured value'), t = need(v.t, 'the true value');
    if (t === 0) throw new Error('Percent error is not defined when the true value is 0. Use the absolute error instead.');
    const d = m - t, p = (d / Math.abs(t)) * 100, avg = (Math.abs(m) + Math.abs(t)) / 2, cl = Number(d.toPrecision(12));
    return {
      results: [{ label: 'Percent error', value: `${num(v.s ? p : Math.abs(p), 7)}%`, big: true }, { label: 'Absolute error', value: num(Math.abs(cl), 9) }, { label: 'Relative error', value: num(Math.abs(d / t), 7) }, { label: 'Accuracy', value: `${num(Math.max(0, 100 - Math.abs(p)), 7)}%` }, { label: 'Percent difference', value: `${num((Math.abs(d) / avg) * 100, 7)}%`, hint: 'Relative to the average of both values' }],
      note: d === 0 ? 'The measurement matches the true value exactly.' : `The measured value is ${d > 0 ? 'above' : 'below'} the true value.`,
      element: steps([['Find the difference', `${num(m)} − ${num(t)} = ${num(cl, 9)}`], ['Divide by the size of the true value', `${num(v.s ? cl : Math.abs(cl), 9)} / ${num(Math.abs(t))} = ${num((v.s ? d : Math.abs(d)) / Math.abs(t), 9)}`], ['Multiply by 100', `${num(v.s ? p : Math.abs(p), 7)}%`]]),
    };
  },
});

// ================================================================ BODMAS
type X = { k: 'n'; v: Frac } | { k: 'b'; o: string; l: X; r: X } | { k: 'neg'; x: X } | { k: 'p'; x: X };
function parseArith(src: string): X {
  const s = src.replace(/[×xX·]/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-').replace(/\*\*/g, '^').replace(/[[{]/g, '(').replace(/[\]}]/g, ')').replace(/²/g, '^2').replace(/³/g, '^3').replace(/\bof\b/gi, '*').replace(/\s+/g, ' ');
  const tk = s.match(/\d+\.?\d*|\.\d+|[-+*/^()]|[^\s]/g) ?? [];
  if (!tk.length) throw new Error('Enter an expression, for example 12 + 3 × (8 − 5)².');
  if (tk.length > 120) throw new Error('The expression is too long.');
  let i = 0;
  const add = (): X => { let l = mul(); while (tk[i] === '+' || tk[i] === '-') { const o = tk[i++]; l = { k: 'b', o, l, r: mul() }; } return l; };
  const mul = (): X => { let l = un(); for (;;) { if (tk[i] === '*' || tk[i] === '/') { const o = tk[i++]; l = { k: 'b', o, l, r: un() }; } else if (tk[i] === '(' ) l = { k: 'b', o: '*', l, r: pw() }; else return l; } };
  const un = (): X => { if (tk[i] === '-') { i++; const x = un(); return x.k === 'n' && tk[i - 1] !== ')' ? { k: 'n', v: x.v.neg() } : { k: 'neg', x }; } if (tk[i] === '+') { i++; return un(); } return pw(); };
  const pw = (): X => { const b = at(); if (tk[i] === '^') { i++; return { k: 'b', o: '^', l: b, r: un() }; } return b; };
  const at = (): X => {
    const t = tk[i++];
    if (t === undefined) throw new Error('The expression ends too early.');
    if (/^[\d.]/.test(t)) { if (/^[\d.]/.test(tk[i] ?? '')) throw new Error(`An operator is missing between ${t} and ${tk[i]}.`); return { k: 'n', v: Frac.parse(t) }; }
    if (t === '(') { const x = add(); if (tk[i++] !== ')') throw new Error('A closing bracket is missing.'); return { k: 'p', x }; }
    throw new Error(/[-+*/^)]/.test(t) ? `Unexpected "${t}".` : `"${t}" is not supported here. Use numbers, + − × ÷ ^ and brackets.`);
  };
  const r = add();
  if (i < tk.length) throw new Error(tk[i] === ')' ? 'There is an extra closing bracket.' : `Unexpected "${tk[i]}".`);
  return r;
}
const PREC: Record<string, number> = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 }, SYM: Record<string, string> = { '+': ' + ', '-': ' − ', '*': ' × ', '/': ' ÷ ' };
function showN(v: Frac, dec: boolean): string { return !v.isInt && (dec || v.toString().length > 22) ? num(v.toNumber(), 10) : v.toString(); }
function showX(x: X, dec: boolean, first = true, inPow = false): string {
  if (x.k === 'n') { const s = showN(x.v, dec), wr = (x.v.sign < 0 && !first) || (inPow && (x.v.sign < 0 || !x.v.isInt)) || (!x.v.isInt && !dec && !first); return wr ? `(${s})` : s; }
  if (x.k === 'p') return `(${showX(x.x, dec)})`;
  if (x.k === 'neg') return first ? `−${showX(x.x, dec, false)}` : `(−${showX(x.x, dec, false)})`;
  if (x.o === '^') { const e = x.r.k === 'n' && x.r.v.isInt ? sup(String(x.r.v.n)) : `^${x.r.k === 'n' ? `(${showN(x.r.v, dec)})` : showX(x.r, dec, false)}`; return `${showX(x.l, dec, false, true)}${e}`; }
  return `${showX(x.l, dec, first)}${SYM[x.o]}${showX(x.r, dec, false)}`;
}
function applyOp(o: string, a: Frac, b: Frac): Frac {
  if (o === '+') return a.add(b);
  if (o === '-') return a.sub(b);
  if (o === '*') return a.mul(b);
  if (o === '/') { if (b.isZero) throw new Error('The expression divides by zero.'); return a.div(b); }
  if (!b.isInt) {
    const p = Number(b.d) < 20 ? fracRoot(a.pow(Number(b.n)), Number(b.d)) : null;
    if (p) return p;
    const q = a.toNumber() ** b.toNumber();
    if (!Number.isFinite(q)) throw new Error('A power in this expression has no real value.');
    return Frac.of(Number(q.toPrecision(12)));
  }
  const e = Number(b.n);
  if (Math.abs(e) > 200) throw new Error('Powers above 200 are not supported.');
  if (a.isZero && e < 0) throw new Error('The expression divides by zero.');
  return a.pow(e);
}
/** Perform the next operation according to the order of operations. */
function reduceOnce(x: X, dec: boolean): { x: X; title: string; line: string } | null {
  type Cand = { d: number; p: number; i: number; n: X };
  const cs: Cand[] = [];
  let idx = 0;
  const walk = (n: X, d: number) => {
    if (n.k === 'n') return;
    if (n.k === 'p') return walk(n.x, d + 1);
    if (n.k === 'neg') { walk(n.x, d); if (n.x.k === 'n') cs.push({ d, p: 2.5, i: idx++, n }); return; }
    walk(n.l, d);
    const i = idx++;
    if (n.l.k === 'n' && n.r.k === 'n') cs.push({ d, p: PREC[n.o], i, n });
    walk(n.r, d);
  };
  const strip = (n: X): X => (n.k === 'n' ? n : n.k === 'p' ? (n.x.k === 'n' ? n.x : { k: 'p', x: strip(n.x) }) : n.k === 'neg' ? { k: 'neg', x: strip(n.x) } : { ...n, l: strip(n.l), r: strip(n.r) });
  walk(x, 0);
  cs.sort((a, b) => b.d - a.d || b.p - a.p || a.i - b.i);
  const c = cs[0];
  if (!c) return null;
  let v: Frac, title: string, line: string;
  if (c.n.k === 'neg') { v = (c.n.x as any).v.neg(); title = 'Apply the minus sign'; line = `= ${showN(v, dec)}`; }
  else {
    const b = c.n as Extract<X, { k: 'b' }>;
    v = applyOp(b.o, (b.l as any).v, (b.r as any).v);
    title = `${c.d ? 'Brackets first: ' : ''}${b.o === '^' ? (c.d ? 'power' : 'Orders (powers)') : b.o === '*' || b.o === '/' ? (c.d ? 'multiply or divide' : 'Multiply and divide, left to right') : c.d ? 'add or subtract' : 'Add and subtract, left to right'}`;
    line = `${showX(b, dec)} = ${showN(v, dec)}`;
  }
  const rep = (n: X): X => (n === c.n ? { k: 'n', v } : n.k === 'n' ? n : n.k === 'b' ? { ...n, l: rep(n.l), r: rep(n.r) } : { ...n, x: rep(n.x) });
  return { x: strip(rep(x)), title, line };
}
const bodmas = calcTool({
  layout: 'stack', formTitle: 'Expression',
  fields: [{ key: 'e', label: 'Expression', type: 'text', default: '18 ÷ 3 × (7 − 4)² + 10 − 2 × 4', mono: true, width: 'full', hint: 'Use + − × ÷ (or * /), ^ for powers, and brackets.' }, { key: 'd', label: 'Show results as', type: 'segmented', options: [{ value: 'f', label: 'Exact fractions' }, { value: 'd', label: 'Decimals' }], default: 'f' }],
  compute: (v): CalcResult => {
    const strip0 = (n: X): X => (n.k === 'n' ? n : n.k === 'p' ? (n.x.k === 'n' ? n.x : { k: 'p', x: strip0(n.x) }) : n.k === 'neg' ? { k: 'neg', x: strip0(n.x) } : { ...n, l: strip0(n.l), r: strip0(n.r) });
    let x = strip0(parseArith(String(v.e)));
    const dec = v.d === 'd', st: Step[] = [], start = showX(x, dec);
    for (let i = 0; i < 200 && x.k !== 'n'; i++) { const r = reduceOnce(x, dec); if (!r) break; const same = r.title === 'Apply the minus sign' && showX(x, dec) === showX(r.x, dec); x = r.x; if (!same) st.push([r.title, r.line, h('div', { style: 'font-family:var(--mono);font-size:15px;font-weight:600;overflow-wrap:anywhere;color:var(--ink)' }, showX(x, dec))]); }
    if (x.k !== 'n') throw new Error('This expression could not be simplified.');
    return { results: [{ label: 'Answer', value: dec ? num(x.v.toNumber(), 12) : fr(x.v), big: true, hint: x.v.isInt ? undefined : dec ? (x.v.toString().length > 22 ? undefined : `Exact: ${fr(x.v)}`) : `≈ ${num(x.v.toNumber(), 12)}` }, { label: 'Operations', value: st.length }], note: 'BODMAS, PEMDAS and BIDMAS describe the same order. Multiplication and division have equal rank, as do addition and subtraction, and each pair is worked from left to right.', element: st.length ? steps(st, `Start: ${start}`) : undefined };
  },
});

// ================================================================ square root
const sqrtSteps = calcTool({
  fields: [{ key: 'n', label: 'Number', type: 'text', default: '1521', mono: true, hint: 'Whole or decimal, 0 or greater' }, { key: 'm', label: 'Method', type: 'select', options: [{ value: 'l', label: 'Long division method' }, { value: 'p', label: 'Prime factorisation' }, { value: 'g', label: 'Guess and average (Newton)' }], default: 'l' }, { key: 'd', label: 'Decimal places', type: 'range', min: 0, max: 20, default: 4, showIf: (v) => v.m === 'l' }],
  compute: (v): CalcResult => {
    const f = Frac.parse(v.n, 'the number');
    if (String(v.n).includes('/')) throw new Error('Enter a whole or decimal number.');
    if (f.sign < 0) throw new Error(`A negative number has no real square root. √${f.toDecimal(8)} = ${num(Math.sqrt(-f.toNumber()), 9)}i in complex numbers.`);
    const x = f.toNumber(), root = Math.sqrt(x), exact = fracRoot(f, 2);
    const dec = f.toDecimal(30), [ip, fp = ''] = dec.split('.');
    const res: Stat[] = [{ label: `√${dec}`, value: exact ? (exact.isInt ? group(exact.toString()) : exact.toDecimal(20)) : num(root, 12), big: true }, { label: 'Perfect square', value: exact ? 'Yes' : 'No' }];
    if (f.isInt && !exact && x <= 1e12) { const c = countFactors(factorize(x)), o = c.reduce((s, [p, k]) => s * p ** Math.floor(k / 2), 1), r = c.reduce((s, [p, k]) => s * (k % 2 ? p : 1), 1); res.push({ label: 'Simplest radical form', value: `${o > 1 ? o : ''}√${r}` }); }
    if (!exact || !f.isInt) { const w = f.n / f.d; let lo = BigInt(Math.floor(root)); while (lo * lo > w) lo--; while ((lo + 1n) * (lo + 1n) <= w) lo++; res.push({ label: 'Between', value: `${group(String(lo))} and ${group(String(lo + 1n))}` }); }
    if (v.m === 'p') {
      if (!f.isInt || x > 1e12 || x < 2) throw new Error('Prime factorisation needs a whole number from 2 to 1,000,000,000,000. Try the long division method.');
      const c = countFactors(factorize(x)), o = c.filter(([, k]) => k > 1), l = c.filter(([, k]) => k % 2), out = o.reduce((s, [p, k]) => s * p ** Math.floor(k / 2), 1), rem = l.reduce((s, [p]) => s * p, 1);
      return { results: res, element: steps([['Break the number into prime factors', `${x} = ${factorText(factorize(x))}`], ['Every pair of equal primes comes out of the root as one', o.length ? o.map(([p, k]) => `${p}${sup(k)} → ${p}${Math.floor(k / 2) > 1 ? sup(Math.floor(k / 2)) : ''} outside${k % 2 ? `, one ${p} stays inside` : ''}`).join('\n') : 'There are no pairs'], ['Multiply what is outside and what is inside', `√${x} = ${out > 1 || rem === 1 ? out : ''}${rem > 1 ? `√${rem}` : ''}${rem > 1 ? ` ≈ ${num(root, 12)}` : ''}`]]) };
    }
    if (v.m === 'g') {
      if (x === 0) return { results: res, note: 'The square root of 0 is 0.' };
      let g = x >= 1 ? 10 ** Math.floor((String(Math.floor(x)).length + 1) / 2 - 1) * 3 : 1;
      const rows: string[][] = [];
      for (let i = 1; i < 60; i++) { const n = (g + x / g) / 2; rows.push([String(i), num(g, 13), num(x / g, 13), num(n, 13)]); if (Math.abs(n - g) < 1e-14 * n) break; g = n; }
      return { results: res, element: steps([['Start with any reasonable guess g', `g = ${rows[0][1]}`], ['Divide the number by the guess, then average the two', 'new g = (g + n/g) / 2'], ['Repeat until the guess stops changing', `√n ≈ ${num(root, 13)}`]]), table: { headers: ['Round', 'Guess g', 'n ÷ g', 'Average'], rows, title: 'Each round', csvName: 'square-root.csv' } };
    }
    if (dec.length > 60) throw new Error('Use at most 60 digits.');
    const A = ip.length % 2 ? '0' + ip : ip, B = fp.length % 2 ? fp + '0' : fp;
    const pairs = [...(A.match(/../g) ?? []), ...(B.match(/../g) ?? [])], ni = A.length / 2;
    while (pairs.length - ni < v.d) pairs.push('00');
    let r = 0n, P = 0n;
    const st: Step[] = [['Split the digits into pairs, starting at the decimal point', `${(A.match(/../g) ?? []).join(' ').replace(/^0(?=\d)/, '')}${pairs.length > ni ? ' . ' + pairs.slice(ni).join(' ') : ''}`]], rows: string[][] = [];
    pairs.forEach((p, i) => {
      if (i >= ni + v.d) return;
      const c = r * 100n + BigInt(p), t = 20n * P;
      let d = 9n;
      while ((t + d) * d > c) d--;
      const s = (t + d) * d;
      rows.push([String(c), P === 0n ? '—' : `20 × ${P} = ${t}`, String(d), P === 0n ? `${d} × ${d} = ${s}` : `(${t} + ${d}) × ${d} = ${s}`, String(c - s)]);
      if (i < 4) st.push(P === 0n ? [`Largest digit whose square fits into ${c}`, `${d} × ${d} = ${s},   remainder ${c - s}`] : [`Bring down ${p} to get ${c}. Double the root so far and find a digit d with (${t} + d) × d ≤ ${c}`, `d = ${d}:  (${t} + ${d}) × ${d} = ${s},   remainder ${c - s}`]);
      r = c - s; P = P * 10n + d;
    });
    if (rows.length > 4) st.push(['Continue the same way for the remaining pairs', 'See the table below']);
    const nd = rows.length - ni, ps = P.toString().padStart(nd + 1, '0'), ans = nd > 0 ? `${ps.slice(0, -nd)}.${ps.slice(-nd)}` : ps;
    st.push([r === 0n && pairs.slice(rows.length).every((p) => p === '00') ? 'The remainder is 0, so the root is exact' : 'Stop at the chosen number of decimal places (the last digit is not rounded)', `√${dec} ${r === 0n ? '=' : '≈'} ${ans}`]);
    return { results: [res[0], { label: 'By long division', value: ans }, ...res.slice(1)], element: steps(st), table: { headers: ['Current number', 'Double the root', 'Digit', 'Subtract', 'Remainder'], rows, title: 'Every step', csvName: 'square-root.csv' } };
  },
});
const cbrtTable = calcTool({
  fields: [{ key: 'x', label: 'Cube root of', type: 'number', default: 50 }, { key: 'a', label: 'Table from', type: 'number', default: 1, min: 0, step: 1 }, { key: 'b', label: 'Table to', type: 'number', default: 30, min: 0, step: 1 }, { key: 'd', label: 'Decimal places', type: 'range', min: 1, max: 10, default: 4 }],
  compute: (v): CalcResult => {
    const a = need(v.a, 'the start of the table', { min: 0, max: 1e6, int: true }), b = need(v.b, 'the end of the table', { min: 0, max: 1e6, int: true });
    if (b < a) throw new Error('The end of the table must not be smaller than the start.');
    if (b - a > 1999) throw new Error('Show at most 2,000 rows at a time.');
    const res: Stat[] = [];
    if (Number.isFinite(v.x)) { const r = Math.cbrt(v.x), k = Math.round(r); const nx = v.x < 0 ? `(${num(v.x)})` : num(v.x); res.push({ label: `∛${nx}`, value: k ** 3 === v.x ? num(k) : num(r, 12), big: true, hint: k ** 3 === v.x ? 'Perfect cube' : `Between ${Math.floor(r)} and ${Math.floor(r) + 1}` }, { label: `${nx}³`, value: Number.isSafeInteger(v.x) ? `${v.x < 0 ? '−' : ''}${group(String(BigInt(Math.abs(v.x)) ** 3n))}` : num(v.x ** 3, 14) }); }
    return { results: res, table: { headers: ['n', 'Cube root ∛n', 'Square root √n', 'Cube n³'], rows: Array.from({ length: b - a + 1 }, (_, i) => { const n = a + i, c = Math.round(Math.cbrt(n)); return [n, c ** 3 === n ? `${c} (exact)` : Math.cbrt(n).toFixed(v.d), Math.sqrt(n).toFixed(v.d), group(String(BigInt(n) ** 3n))]; }), title: `Cube roots from ${a} to ${b}`, csvName: 'cube-root-table.csv' } };
  },
});
const surd = calcTool({
  fields: [
    { key: 'mode', label: 'Task', type: 'select', options: [{ value: 's', label: 'Simplify c·ⁿ√a' }, { value: 'r', label: 'Rationalise a / (b√c)' }, { value: 'b', label: 'Rationalise a / (b + c√d)' }, { value: 'm', label: 'Multiply or add two surds' }], default: 's' },
    { key: 'c', label: 'Number in front (c)', type: 'number', default: 1, step: 1, showIf: M('s') }, { key: 'a', label: 'Inside the root (a)', type: 'number', default: 72, step: 1, showIf: M('s') }, { key: 'n', label: 'Root (2 = square, 3 = cube)', type: 'number', default: 2, min: 2, max: 20, step: 1, showIf: M('s') },
    { key: 'ra', label: 'Numerator a', type: 'number', default: 6, step: 1, showIf: (v) => v.mode === 'r' || v.mode === 'b' }, { key: 'rb', label: 'b', type: 'number', default: 1, step: 1, showIf: (v) => v.mode === 'r' || v.mode === 'b' }, { key: 'rc', label: 'c', type: 'number', default: 2, step: 1, showIf: (v) => v.mode === 'r' || v.mode === 'b' }, { key: 'rd', label: 'd (inside the root)', type: 'number', default: 3, min: 0, step: 1, showIf: M('b') },
    { key: 'p', label: 'First: number in front', type: 'number', default: 2, step: 1, showIf: M('m') }, { key: 'q', label: 'First: inside the root', type: 'number', default: 12, min: 0, step: 1, showIf: M('m') }, { key: 's', label: 'Second: number in front', type: 'number', default: 3, step: 1, showIf: M('m') }, { key: 't', label: 'Second: inside the root', type: 'number', default: 27, min: 0, step: 1, showIf: M('m') },
  ],
  compute: (v): CalcResult => {
    const I = (k: string, l: string, min = -1e9) => need(v[k], l, { min, max: 1e12, int: true });
    const safe = (...q: number[]) => { if (!q.every(Number.isSafeInteger)) throw new Error('These numbers are too large to calculate exactly. Use smaller ones.'); };
    const pull = (a: number, n: number): [number, number] => { if (a === 0) return [0, 1]; const c = countFactors(factorize(Math.abs(a))); return [c.reduce((s, [p, k]) => s * p ** Math.floor(k / n), 1), c.reduce((s, [p, k]) => s * p ** (k % n), 1)]; };
    const rt = (n: number) => (n === 2 ? '√' : n === 3 ? '∛' : `${sup(n)}√`);
    const S = (c: number, r: number, n = 2) => (c === 0 ? '0' : r === 1 ? minus(String(c)) : `${c === 1 ? '' : c === -1 ? '−' : minus(String(c))}${rt(n)}${r}`);
    const over = (c: number, r: number, d: number) => { const f = new Frac(c, d); return f.d === 1n ? S(Number(f.n), r) : r === 1 ? f.toString() : `${S(Number(f.n), r)}/${f.d}`; };
    if (v.mode === 's') {
      const c = I('c', 'the number in front'), a = I('a', 'the number inside', -1e12), n = need(v.n, 'the root', { min: 2, max: 20, int: true });
      if (a < 0 && n % 2 === 0) throw new Error('An even root of a negative number is not a real number.');
      const [o, r] = pull(a, n), k = c * o * (a < 0 ? -1 : 1); safe(k); const out = S(k, r, n);
      return { results: [{ label: 'Simplified', value: out, big: true }, { label: 'Decimal', value: num(c * Math.sign(a) * Math.abs(a) ** (1 / n), 12) }], element: steps([['Factorise the number inside', `${minus(String(a))} = ${a < 0 ? '−1 × ' : ''}${a === 0 ? 0 : factorText(factorize(Math.abs(a)))}`], [`Take out every group of ${n} equal factors`, `${rt(n)}${a < 0 ? `(${minus(String(a))})` : a} = ${S(o * (a < 0 ? -1 : 1), r, n)}`], ['Multiply by the number in front', `${minus(String(c))} × ${S(o * (a < 0 ? -1 : 1), r, n)} = ${out}`]]) };
    }
    if (v.mode === 'r') {
      const a = I('ra', 'a'), b = I('rb', 'b'), c = I('rc', 'c', 1);
      if (b === 0) throw new Error('b cannot be 0.');
      const [o, r] = pull(c, 2); safe(a * o, b * c); const out = over(a * o, r, b * c);
      return { results: [{ label: 'Rationalised', value: out, big: true }, { label: 'Decimal', value: num(a / (b * Math.sqrt(c)), 12) }], element: steps([[`Multiply the top and bottom by √${c}`, `${minus(String(a))} / ${S(b, c)} = ${S(a, c)} / (${minus(String(b))} × ${c})`], ['Simplify the root and cancel common factors', out]]) };
    }
    if (v.mode === 'b') {
      const a = I('ra', 'a'), b = I('rb', 'b'), c = I('rc', 'c'), d = I('rd', 'd', 0), D = b * b - c * c * d;
      safe(b * b, c * c * d);
      if (D === 0) throw new Error(b === 0 && (c === 0 || d === 0) ? 'The denominator is 0.' : 'This denominator cannot be rationalised with the conjugate because it equals 0 or d is a perfect square.');
      const [o, r] = pull(d, 2), k = -c * o; safe(a * b, a * k); const f1 = new Frac(a * b, D), f2 = new Frac(a * k, D);
      const den = `${minus(String(b))} ${c < 0 ? '−' : '+'} ${S(Math.abs(c), d)}`, con = `${minus(String(b))} ${c < 0 ? '+' : '−'} ${S(Math.abs(c), d)}`;
      let out: string;
      if (r === 1 || f2.isZero) out = (r === 1 ? f1.add(f2) : f1).toString();
      else { const L = (f1.d / bgcd(f1.d, f2.d)) * f2.d, p = Number((f1.n * L) / f1.d), q = Number((f2.n * L) / f2.d), top = `${p ? minus(String(p)) : ''}${p ? (q < 0 ? ' − ' : ' + ') : q < 0 ? '−' : ''}${S(Math.abs(q), r)}`; out = L === 1n ? top : p ? `(${top})/${L}` : `${top}/${L}`; }
      return { results: [{ label: 'Rationalised', value: out, big: true }, { label: 'Decimal', value: num(a / (b + c * Math.sqrt(d)), 12) }], element: steps([['Multiply the top and bottom by the conjugate of the denominator', `conjugate of ${den} is ${con}`], ['The denominator becomes a difference of squares', `(${den})(${con}) = ${b * b} − ${c * c * d} = ${minus(String(D))}`], ['Expand the top and simplify', `${minus(String(a))} × (${con}) / ${minus(String(D))} = ${out}`]]) };
    }
    const p = I('p', 'the first coefficient'), q = I('q', 'the first radicand', 0), s = I('s', 'the second coefficient'), t = I('t', 'the second radicand', 0);
    const [o1, r1] = pull(q, 2), [o2, r2] = pull(t, 2), a = p * o1, b = s * o2, same = r1 === r2 || a === 0 || b === 0, rr = a === 0 ? r2 : r1;
    if (q * t > 9e15) throw new Error('The numbers inside the roots are too large to multiply.');
    const [om, rm] = pull(q * t, 2); safe(a, b, p * s * om, b * r2); const pr = S(p * s * om, rm), comb = (sg: number) => (same ? S(a + sg * b, rr) : `${S(a, r1)} ${b * sg < 0 ? '−' : '+'} ${S(Math.abs(b), r2)}`);
    return { results: [{ label: 'Sum', value: comb(1), big: true }, { label: 'Difference', value: comb(-1) }, { label: 'Product', value: pr, big: true }, ...(b ? [{ label: 'First ÷ second', value: over(a * pull(r1 * r2, 2)[0], pull(r1 * r2, 2)[1], b * r2) }] : [])], note: same ? 'Both surds have the same number inside after simplifying, so they are like surds and can be added.' : 'After simplifying, the numbers inside differ, so the sum cannot be combined into one term.', element: steps([['Simplify each surd', `${S(p, q)} = ${S(a, r1)}`, `${S(s, t)} = ${S(b, r2)}`], ['Add or subtract like surds', `sum = ${comb(1)}`, `difference = ${comb(-1)}`], ['Multiply: outside × outside, inside × inside', `${p * s}√${q * t} = ${pr}`]]) };
  },
});

export default {
  'arithmetic-sequence': sequence(false),
  'geometric-sequence': sequence(true),
  'fibonacci-generator': fibonacci,
  'long-division': longDivision,
  'long-multiplication': longMultiplication,
  'times-table-generator': timesTable,
  'prime-factor-tree': factorTree,
  'lcm-steps': lcmSteps,
  'scientific-notation-converter': scientific,
  'significant-figures': sigfig,
  'rounding-calculator': rounding,
  'percent-error': percentError,
  'bodmas-solver': bodmas,
  'square-root-steps': sqrtSteps,
  'cube-root-table': cbrtTable,
  'surd-simplifier': surd,
} satisfies Record<string, ToolMount>;

