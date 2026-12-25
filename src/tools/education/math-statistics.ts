import type { ToolMount } from '../types';
import { type CalcResult, type OptionValues } from '../../lib/factories';
import type { Stat } from '../../lib/ui';
import { calcTool, num, need, steps, wrap, barChart, createPlot, numberList, group, Frac, sup, type Step } from './_math-core';
import { normCdf, normSf, normInv, normPdf, tTwoTail, tCrit, tCdf, tPdf, mean, variance, binomPmf } from './_math-stats';

const pc = (p: number) => `${num(p * 100, 6)}%`;
const pv = (p: number) => (p < 1e-12 ? '< 0.000000000001' : num(p, 6));

// ================================================================ permutations and combinations
function fall(n: number, r: number): bigint { let p = 1n; for (let i = 0; i < r; i++) p *= BigInt(n - i); return p; }
const bigText = (b: bigint): { value: string; hint?: string } => { const s = b.toString(); return s.length <= 24 ? { value: group(s) } : { value: `${s[0]}.${s.slice(1, 6)} × 10${sup(s.length - 1)}`, hint: `${s.length} digits` }; };
const permComb = calcTool({
  fields: [
    { key: 'n', label: 'Total items (n)', type: 'number', default: 10, min: 0, max: 2000, step: 1 },
    { key: 'r', label: 'Items chosen (r)', type: 'number', default: 3, min: 0, max: 2000, step: 1 },
    { key: 'list', label: 'List the selections of these items (optional)', type: 'text', default: 'A, B, C, D', hint: 'Separate with commas. Uses the r above, up to 8 items.' },
  ],
  compute: (v): CalcResult => {
    const n = need(v.n, 'n', { min: 0, max: 2000, int: true }), r = need(v.r, 'r', { min: 0, max: 2000, int: true });
    const P = fall(n, Math.min(r, n + 1)), rf = fall(r, r), C = r > n ? 0n : P / rf;
    const Pr = BigInt(n) ** BigInt(r), Cr = n === 0 ? (r === 0 ? 1n : 0n) : fall(n + r - 1, r) / rf;
    const items = String(v.list).split(',').map((s) => s.trim()).filter(Boolean).slice(0, 8);
    const combos: string[][] = [];
    const go = (i: number, cur: string[]) => { if (cur.length === r) { combos.push(cur); return; } for (let k = i; k < items.length; k++) go(k + 1, [...cur, items[k]]); };
    if (r >= 1 && r <= items.length) go(0, []);
    const top = Array.from({ length: Math.min(r, 6) }, (_, i) => n - i).join(' × ') + (r > 6 ? ' × …' : '');
    const val = (b: bigint) => bigText(b).value;
    return {
      results: [{ label: 'Combinations nCr (order ignored)', big: true, ...bigText(C) }, { label: 'Permutations nPr (order matters)', big: true, ...bigText(P) }, { label: 'Permutations with repetition', ...bigText(Pr) }, { label: 'Combinations with repetition', ...bigText(Cr) }],
      note: r > n ? 'You cannot choose more items than there are, so nCr and nPr are 0. With repetition it is still possible.' : 'Use combinations for groups such as teams or lottery picks. Use permutations for arrangements such as rankings or codes.',
      element: r > n ? undefined : steps([
        ['Permutations', `nPr = n! / (n − r)! = ${n}! / ${n - r}!`, r ? `    = ${top} = ${val(P)}` : '    = 1'],
        ['Combinations: divide by the r! orders of each group', `nCr = nPr / r! = ${val(P)} / ${val(rf)} = ${val(C)}`],
        ['With repetition allowed', `n^r = ${n}${sup(r)} = ${val(Pr)}`, `(n + r − 1)! / (r!(n − 1)!) = ${val(Cr)}`],
      ]),
      table: combos.length ? { headers: ['#', 'Selection'], rows: combos.map((c, i) => [i + 1, c.join(', ')]), title: `All ${combos.length} combinations of ${r} from your ${items.length} items`, csvName: 'combinations.csv' } : undefined,
    };
  },
});

// ================================================================ probability
/** Accepts 0.25, 25%, 1/4 */
function prob(s: string, label: string): Frac {
  const t = String(s).trim();
  const f = t.endsWith('%') ? Frac.parse(t.slice(0, -1), label).div(new Frac(100)) : Frac.parse(t, label);
  if (f.sign < 0 || f.cmp(Frac.one) > 0) throw new Error(`${label} must be between 0 and 1 (or 0% and 100%).`);
  return f;
}
const pf = (f: Frac): { value: string; hint: string } => ({ value: pc(f.toNumber()), hint: `${f.d < 100000n && !f.isInt ? `${f} = ` : ''}${num(f.toNumber(), 8)}` });
const M = (m: string) => (v: OptionValues) => v.mode === m;
const probability = calcTool({
  fields: [
    { key: 'mode', label: 'Situation', type: 'select', options: [{ value: 'one', label: 'Single event (favourable out of total)' }, { value: 'two', label: 'Two events A and B' }, { value: 'series', label: 'Repeated tries' }, { value: 'bayes', label: "Bayes' theorem" }], default: 'two' },
    { key: 'fav', label: 'Favourable outcomes', type: 'number', default: 3, min: 0, showIf: M('one') }, { key: 'tot', label: 'Total outcomes', type: 'number', default: 8, min: 0, showIf: M('one') },
    { key: 'a', label: 'P(A)', type: 'text', default: '1/2', hint: 'Decimal, percent or fraction', showIf: M('two') }, { key: 'b', label: 'P(B)', type: 'text', default: '30%', showIf: M('two') },
    { key: 'rel', label: 'Relationship', type: 'select', options: [{ value: 'ind', label: 'Independent' }, { value: 'mut', label: 'Mutually exclusive' }, { value: 'given', label: 'I know P(A and B)' }], default: 'ind', showIf: M('two') },
    { key: 'ab', label: 'P(A and B)', type: 'text', default: '0.2', showIf: (v) => v.mode === 'two' && v.rel === 'given' },
    { key: 'p', label: 'Chance of success in one try', type: 'text', default: '1/6', showIf: M('series') }, { key: 'n', label: 'Number of tries', type: 'number', default: 4, min: 1, step: 1, showIf: M('series') },
    { key: 'prior', label: 'P(A), the prior', type: 'text', default: '1%', hint: 'Example: 1% of people have a condition', showIf: M('bayes') }, { key: 'sens', label: 'P(B given A)', type: 'text', default: '95%', hint: 'Test is positive when they have it', showIf: M('bayes') }, { key: 'fp', label: 'P(B given not A)', type: 'text', default: '5%', hint: 'False positive rate', showIf: M('bayes') },
  ],
  compute: (v): CalcResult => {
    if (v.mode === 'one') {
      const a = need(v.fav, 'the favourable outcomes', { min: 0 }), t = need(v.tot, 'the total outcomes', { positive: true });
      if (a > t) throw new Error('Favourable outcomes cannot exceed the total.');
      const p = Frac.of(a).div(Frac.of(t)), q = Frac.one.sub(p);
      return { results: [{ label: 'It happens', big: true, ...pf(p) }, { label: 'It does not happen', ...pf(q) }, { label: 'Odds in favour', value: q.isZero ? 'Certain' : `${p.div(q).n} : ${p.div(q).d}` }, { label: 'About 1 in', value: p.isZero ? 'Never' : num(1 / p.toNumber(), 5) }], element: steps([['Divide favourable by total', `P = ${num(a)} / ${num(t)} = ${p}`], ['Complement', `1 − ${p} = ${q}`]]) };
    }
    if (v.mode === 'two') {
      const a = prob(v.a, 'P(A)'), b = prob(v.b, 'P(B)');
      let ab: Frac, why: string;
      if (v.rel === 'ind') { ab = a.mul(b); why = `Independent: P(A and B) = P(A) × P(B) = ${a} × ${b} = ${ab}`; }
      else if (v.rel === 'mut') { if (a.add(b).cmp(Frac.one) > 0) throw new Error('Mutually exclusive events cannot have probabilities that add up to more than 1.'); ab = Frac.zero; why = 'Mutually exclusive: both can never happen, so P(A and B) = 0'; }
      else { ab = prob(v.ab, 'P(A and B)'); if (ab.cmp(a) > 0 || ab.cmp(b) > 0) throw new Error('P(A and B) cannot be larger than P(A) or P(B).'); if (a.add(b).sub(ab).cmp(Frac.one) > 0) throw new Error('P(A and B) is too small: P(A or B) would exceed 1.'); why = `P(A and B) = ${ab}`; }
      const or = a.add(b).sub(ab);
      return {
        results: [{ label: 'A and B', big: true, ...pf(ab) }, { label: 'A or B (or both)', big: true, ...pf(or) }, { label: 'Exactly one', ...pf(or.sub(ab)) }, { label: 'Neither', ...pf(Frac.one.sub(or)) }, { label: 'Only A', ...pf(a.sub(ab)) }, { label: 'Only B', ...pf(b.sub(ab)) }, ...(b.isZero ? [] : [{ label: 'A given B', ...pf(ab.div(b)) }]), ...(a.isZero ? [] : [{ label: 'B given A', ...pf(ab.div(a)) }])],
        element: steps([['Both', why], ['Either', `P(A or B) = P(A) + P(B) − P(A and B) = ${a} + ${b} − ${ab} = ${or}`], ['Neither', `1 − ${or} = ${Frac.one.sub(or)}`]]),
      };
    }
    if (v.mode === 'series') {
      const p = prob(v.p, 'The chance').toNumber(), n = need(v.n, 'the number of tries', { min: 1, max: 1e9, int: true });
      const none = Math.exp(n * Math.log1p(-p)), at = -Math.expm1(n * Math.log1p(-p));
      const res: Stat[] = [{ label: 'At least one success', value: pc(p === 0 ? 0 : p === 1 ? 1 : at), big: true }, { label: 'No success', value: pc(p === 1 ? 0 : none) }, { label: 'Success every time', value: pc(p ** n) }, { label: 'Exactly one success', value: pc(n * p * (n === 1 ? 1 : p === 1 ? 0 : Math.exp((n - 1) * Math.log1p(-p)))) }, { label: 'Expected successes', value: num(n * p, 7) }];
      if (p > 0 && p < 1) res.push({ label: 'Tries for a 95% chance', value: num(Math.ceil(Math.log(0.05) / Math.log1p(-p))) });
      return { results: res, element: steps([['Chance of failing every time', `(1 − ${num(p, 6)})${n < 1e6 ? sup(n) : `^${n}`} = ${num(none, 8)}`], ['At least one is everything else', `1 − ${num(none, 8)} = ${num(1 - none, 8)}`]]) };
    }
    const A = prob(v.prior, 'P(A)'), s = prob(v.sens, 'P(B given A)'), f = prob(v.fp, 'P(B given not A)');
    const t = A.mul(s), o = Frac.one.sub(A).mul(f), B = t.add(o);
    if (B.isZero) throw new Error('B can never happen with these values.');
    const post = t.div(B), nB = Frac.one.sub(B);
    return {
      results: [{ label: 'P(A given B)', big: true, ...pf(post) }, { label: 'P(B)', ...pf(B) }, ...(nB.isZero ? [] : [{ label: 'P(A given not B)', ...pf(A.mul(Frac.one.sub(s)).div(nB)) }])],
      note: `Out of 10,000 cases, about ${num(t.toNumber() * 1e4, 5)} have both A and B, and ${num(o.toNumber() * 1e4, 5)} have B without A.`,
      element: steps([['Both A and B', `P(A) × P(B|A) = ${num(t.toNumber(), 8)}`], ['B without A', `P(not A) × P(B|not A) = ${num(o.toNumber(), 8)}`], ["Bayes' theorem", `P(A|B) = ${num(t.toNumber(), 8)} / (${num(t.toNumber(), 8)} + ${num(o.toNumber(), 8)}) = ${num(post.toNumber(), 8)}`]]),
    };
  },
});

// ================================================================ binomial
const binomial = calcTool({
  fields: [
    { key: 'n', label: 'Number of trials (n)', type: 'number', default: 20, min: 1, max: 5000, step: 1 },
    { key: 'p', label: 'Success probability (p)', type: 'text', default: '0.4', hint: 'Decimal, percent or fraction' },
    { key: 'rel', label: 'Find the probability of', type: 'select', options: [{ value: 'eq', label: 'exactly k successes' }, { value: 'le', label: 'at most k (≤ k)' }, { value: 'lt', label: 'fewer than k (< k)' }, { value: 'ge', label: 'at least k (≥ k)' }, { value: 'gt', label: 'more than k (> k)' }, { value: 'bt', label: 'between k and m (inclusive)' }], default: 'eq' },
    { key: 'k', label: 'k', type: 'number', default: 8, min: 0, step: 1 }, { key: 'm', label: 'm', type: 'number', default: 12, min: 0, step: 1, showIf: (v) => v.rel === 'bt' },
  ],
  compute: (v): CalcResult => {
    const n = need(v.n, 'the number of trials', { min: 1, max: 5000, int: true }), p = prob(v.p, 'p').toNumber(), k = need(v.k, 'k', { min: 0, int: true });
    if (k > n) throw new Error('k cannot be larger than the number of trials.');
    const m = v.rel === 'bt' ? need(v.m, 'm', { min: 0, int: true }) : k;
    if (m < k) throw new Error('m must be at least k.');
    const inR = (i: number) => ({ eq: i === k, le: i <= k, lt: i < k, ge: i >= k, gt: i > k, bt: i >= k && i <= m })[v.rel as 'eq'];
    const pmf = Array.from({ length: n + 1 }, (_, i) => binomPmf(n, i, p));
    const inside = pmf.reduce((s, q, i) => s + (inR(i) ? q : 0), 0), P = Math.min(1, inside);
    const mu = n * p, sd = Math.sqrt(n * p * (1 - p));
    const lo = Math.max(0, Math.min(Math.floor(mu - 4.5 * sd), k - 1)), hi = Math.min(n, Math.max(Math.ceil(mu + 4.5 * sd), Math.min(m, k + 200) + 1));
    const sym = { eq: `X = ${k}`, le: `X ≤ ${k}`, lt: `X < ${k}`, ge: `X ≥ ${k}`, gt: `X > ${k}`, bt: `${k} ≤ X ≤ ${m}` }[v.rel as 'eq'];
    let cum = 0;
    const rows = pmf.map((q, i) => { cum += q; return [i, num(q, 7), num(Math.min(1, cum), 7), num(Math.max(0, Math.min(1, 1 - cum + q)), 7)] as (string | number)[]; });
    const idx = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).slice(0, 400);
    return {
      results: [{ label: `P(${sym})`, value: num(P, 9), big: true, hint: pc(P) }, { label: 'Mean', value: num(mu, 8) }, { label: 'Standard deviation', value: num(sd, 8) }, { label: 'Most likely count', value: String(Math.min(n, Math.floor((n + 1) * p))) }],
      element: wrap(barChart(idx.map((i) => ({ label: String(i), value: pmf[i], on: inR(i) })), 'Binomial distribution'), steps([['Formula for one count', 'P(X = k) = nCk × pᵏ × (1 − p)ⁿ⁻ᵏ', `P(X = ${k}) = ${num(pmf[k], 9)}`], ...(v.rel === 'eq' ? [] : [[`Add up every count that satisfies ${sym}`, `P(${sym}) = ${num(P, 9)}`] as Step])])),
      table: { headers: ['k', 'P(X = k)', 'P(X ≤ k)', 'P(X ≥ k)'], rows: rows.slice(lo, hi + 1), title: 'Distribution table', csvName: 'binomial.csv' },
    };
  },
});

// ================================================================ normal
function bell(mu: number, sd: number, areas: [number, number][]): HTMLElement {
  const f = (x: number) => normPdf((x - mu) / sd) / sd, p = createPlot({ height: 280, label: 'Normal curve with shaded probability', filename: 'normal-curve' });
  p.set({ curves: [...areas.map((a) => ({ fn: f, shade: a, color: '#6d5efc' }))], vlines: [{ x: mu }] }, { xmin: mu - 4.2 * sd, xmax: mu + 4.2 * sd, ymin: -f(mu) * 0.12, ymax: f(mu) * 1.12 });
  return p.el;
}
const normal = calcTool({
  fields: [
    { key: 'mu', label: 'Mean (μ)', type: 'number', default: 100 }, { key: 'sd', label: 'Standard deviation (σ)', type: 'number', default: 15, min: 0 },
    { key: 'mode', label: 'Find', type: 'select', options: [{ value: 'lt', label: 'P(X < a)' }, { value: 'gt', label: 'P(X > a)' }, { value: 'bt', label: 'P(a < X < b)' }, { value: 'out', label: 'P(X < a or X > b)' }, { value: 'inv', label: 'The value for a given percentile' }], default: 'bt' },
    { key: 'a', label: 'a', type: 'number', default: 85, showIf: (v) => v.mode !== 'inv' }, { key: 'b', label: 'b', type: 'number', default: 115, showIf: (v) => v.mode === 'bt' || v.mode === 'out' },
    { key: 'q', label: 'Percentile (% below)', type: 'number', default: 95, min: 0, max: 100, showIf: (v) => v.mode === 'inv' },
  ],
  compute: (v): CalcResult => {
    const mu = need(v.mu, 'the mean'), sd = need(v.sd, 'the standard deviation', { positive: true });
    const band = { headers: ['Range', 'From', 'To', 'Share'], rows: [1, 2, 3].map((k) => [`μ ± ${k}σ`, num(mu - k * sd, 8), num(mu + k * sd, 8), pc(1 - 2 * normSf(k))]), title: '68–95–99.7 rule for this distribution', csvName: 'normal.csv' };
    if (v.mode === 'inv') {
      const q = need(v.q, 'the percentile') / 100;
      if (q <= 0 || q >= 1) throw new Error('The percentile must be between 0 and 100, not including the ends.');
      const z = normInv(q), x = mu + z * sd;
      return { results: [{ label: `Value with ${num(q * 100)}% below it`, value: num(x, 9), big: true }, { label: 'z-score', value: num(z, 7) }], element: wrap(bell(mu, sd, [[-Infinity, x]]), steps([['Find the z-score with this area to its left', `z = ${num(z, 7)}`], ['Convert back', `x = μ + zσ = ${num(mu)} + ${num(z, 7)} × ${num(sd)} = ${num(x, 9)}`]])), table: band };
    }
    const a = need(v.a, 'a'), za = (a - mu) / sd;
    let P: number, ar: [number, number][], lab: string, line: string, zb = NaN;
    if (v.mode === 'lt') { P = normCdf(za); ar = [[-Infinity, a]]; lab = `P(X < ${num(a)})`; line = `Φ(${num(za, 5)})`; }
    else if (v.mode === 'gt') { P = normSf(za); ar = [[a, Infinity]]; lab = `P(X > ${num(a)})`; line = `1 − Φ(${num(za, 5)})`; }
    else {
      const b = need(v.b, 'b');
      if (b < a) throw new Error('b must be greater than a.');
      zb = (b - mu) / sd;
      const mid = za > 0 ? normSf(za) - normSf(zb) : normCdf(zb) - normCdf(za);
      if (v.mode === 'bt') { P = mid; ar = [[a, b]]; lab = `P(${num(a)} < X < ${num(b)})`; line = `Φ(${num(zb, 5)}) − Φ(${num(za, 5)})`; }
      else { P = normCdf(za) + normSf(zb); ar = [[-Infinity, a], [b, Infinity]]; lab = `P(X < ${num(a)} or X > ${num(b)})`; line = `Φ(${num(za, 5)}) + 1 − Φ(${num(zb, 5)})`; }
    }
    return { results: [{ label: lab, value: num(P, 9), big: true, hint: pc(P) }, { label: 'z for a', value: num(za, 7) }, ...(Number.isNaN(zb) ? [] : [{ label: 'z for b', value: num(zb, 7) }]), { label: 'Opposite probability', value: num(1 - P, 9) }], element: wrap(bell(mu, sd, ar), steps([['Standardise', 'z = (x − μ) / σ', `z = (${num(a)} − ${num(mu)}) / ${num(sd)} = ${num(za, 7)}`], ['Look up the area under the standard normal curve', `${line} = ${num(P, 9)}`]])), table: band };
  },
});
const zscore = calcTool({
  fields: [
    { key: 'mode', label: 'Calculate from', type: 'segmented', options: [{ value: 'x', label: 'A raw score' }, { value: 'z', label: 'A z-score' }, { value: 'data', label: 'A data list' }], default: 'x' },
    { key: 'x', label: 'Raw score (x)', type: 'number', default: 82, showIf: M('x') }, { key: 'z', label: 'z-score', type: 'number', default: 1.5, showIf: M('z') },
    { key: 'mu', label: 'Mean (μ)', type: 'number', default: 70, showIf: (v) => v.mode !== 'data' }, { key: 'sd', label: 'Standard deviation (σ)', type: 'number', default: 8, min: 0, showIf: (v) => v.mode !== 'data' },
    { key: 'data', label: 'Data', type: 'textarea', rows: 4, default: '12, 15, 11, 19, 22, 14, 17, 30', showIf: M('data') },
    { key: 'type', label: 'Treat the data as a', type: 'segmented', options: [{ value: 's', label: 'Sample' }, { value: 'p', label: 'Population' }], default: 's', showIf: M('data') },
  ],
  compute: (v): CalcResult => {
    if (v.mode === 'data') {
      const d = numberList(v.data, 'the data');
      if (d.length < 2) throw new Error('Enter at least two numbers.');
      const m = mean(d), sd = Math.sqrt(v.type === 's' ? variance(d) : (variance(d) * (d.length - 1)) / d.length);
      if (sd === 0) throw new Error('All values are equal, so z-scores are undefined (the standard deviation is 0).');
      return { results: [{ label: 'Mean', value: num(m, 8), big: true }, { label: 'Standard deviation', value: num(sd, 8), big: true }, { label: 'Values beyond ±2', value: d.filter((q) => Math.abs((q - m) / sd) > 2).length }], table: { headers: ['Value', 'z-score', 'Percentile if normal'], rows: d.map((q) => [num(q), num((q - m) / sd, 6), pc(normCdf((q - m) / sd))]), title: 'z-score of every value', csvName: 'z-scores.csv' } };
    }
    const mu = need(v.mu, 'the mean'), sd = need(v.sd, 'the standard deviation', { positive: true });
    const z = v.mode === 'x' ? (need(v.x, 'the raw score') - mu) / sd : need(v.z, 'the z-score'), x = mu + z * sd;
    const step: Step = v.mode === 'x' ? ['Subtract the mean and divide by the standard deviation', `z = (${num(x)} − ${num(mu)}) / ${num(sd)} = ${num(z, 8)}`] : ['Multiply by the standard deviation and add the mean', `x = ${num(mu)} + ${num(z)} × ${num(sd)} = ${num(x, 9)}`];
    return {
      results: [{ label: v.mode === 'x' ? 'z-score' : 'Raw score', value: num(v.mode === 'x' ? z : x, 8), big: true }, { label: 'Percentile', value: pc(normCdf(z)), hint: 'Share of values below' }, { label: 'Share above', value: pc(normSf(z)) }, { label: 'Two-tailed p-value', value: pv(2 * normSf(Math.abs(z))) }, { label: 'Between −z and z', value: pc(1 - 2 * normSf(Math.abs(z))) }],
      note: `The score is ${num(Math.abs(z), 4)} standard deviations ${z >= 0 ? 'above' : 'below'} the mean. Percentiles assume a normal distribution.`,
      element: wrap(bell(mu, sd, [[-Infinity, x]]), steps([step])),
    };
  },
});

// ================================================================ confidence interval and sample size
const CONF = [{ value: '80', label: '80%' }, { value: '90', label: '90%' }, { value: '95', label: '95%' }, { value: '98', label: '98%' }, { value: '99', label: '99%' }, { value: '99.9', label: '99.9%' }];
const ci = calcTool({
  fields: [
    { key: 'mode', label: 'Interval for', type: 'segmented', options: [{ value: 'mean', label: 'Mean' }, { value: 'data', label: 'Mean from data' }, { value: 'prop', label: 'Proportion' }], default: 'mean' },
    { key: 'm', label: 'Sample mean', type: 'number', default: 52.4, showIf: M('mean') }, { key: 's', label: 'Standard deviation', type: 'number', default: 8.1, min: 0, showIf: M('mean') }, { key: 'n', label: 'Sample size', type: 'number', default: 36, min: 1, step: 1, showIf: (v) => v.mode !== 'data' },
    { key: 'dist', label: 'The standard deviation is from', type: 'segmented', options: [{ value: 't', label: 'The sample (t)' }, { value: 'z', label: 'The population (z)' }], default: 't', showIf: M('mean') },
    { key: 'data', label: 'Data', type: 'textarea', rows: 4, default: '23, 25, 21, 30, 28, 26, 24, 27, 22, 29', showIf: M('data') },
    { key: 'x', label: 'Successes in the sample', type: 'number', default: 21, min: 0, step: 1, showIf: M('prop') },
    { key: 'c', label: 'Confidence level', type: 'select', options: CONF, default: '95' },
  ],
  compute: (v): CalcResult => {
    const c = Number(v.c) / 100, z = normInv(1 - (1 - c) / 2);
    if (v.mode === 'prop') {
      const n = need(v.n, 'the sample size', { min: 1, int: true }), x = need(v.x, 'the successes', { min: 0, int: true });
      if (x > n) throw new Error('Successes cannot exceed the sample size.');
      const p = x / n, se = Math.sqrt((p * (1 - p)) / n), den = 1 + (z * z) / n, mid = (p + (z * z) / (2 * n)) / den, hw = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / den;
      const lo = x === 0 ? 0 : Math.max(0, mid - hw), hi = x === n ? 1 : Math.min(1, mid + hw);
      return {
        results: [{ label: `${v.c}% confidence interval (Wilson)`, value: `${pc(lo)} to ${pc(hi)}`, big: true }, { label: 'Sample proportion', value: pc(p) }, { label: 'Simple (Wald) interval', value: `${pc(Math.max(0, p - z * se))} to ${pc(Math.min(1, p + z * se))}`, hint: `± ${pc(z * se)}` }, { label: 'Critical z', value: num(z, 6) }],
        note: x < 10 || n - x < 10 ? 'There are fewer than 10 successes or failures, so prefer the Wilson interval over the simple one.' : undefined,
        element: steps([['Standard error', `SE = √(p(1 − p)/n) = √(${num(p, 5)} × ${num(1 - p, 5)} / ${n}) = ${num(se, 6)}`], ['Simple interval', `p ± z × SE = ${num(p, 5)} ± ${num(z, 5)} × ${num(se, 5)}`], ['Wilson interval', `(p + z²/2n ± z√(p(1 − p)/n + z²/4n²)) / (1 + z²/n)`, `${num(lo, 7)} to ${num(hi, 7)}`]]),
      };
    }
    let m: number, s: number, n: number;
    if (v.mode === 'data') { const d = numberList(v.data, 'the data'); if (d.length < 2) throw new Error('Enter at least two numbers.'); m = mean(d); s = Math.sqrt(variance(d)); n = d.length; }
    else { m = need(v.m, 'the sample mean'); s = need(v.s, 'the standard deviation', { min: 0 }); n = need(v.n, 'the sample size', { min: 1, int: true }); }
    const useT = v.mode === 'data' || v.dist === 't';
    if (useT && n < 2) throw new Error('The t interval needs a sample size of at least 2.');
    const k = useT ? tCrit(c, n - 1) : z, se = s / Math.sqrt(n), e = k * se;
    return {
      results: [{ label: `${v.c}% confidence interval`, value: `${num(m - e, 7)} to ${num(m + e, 7)}`, big: true }, { label: 'Margin of error', value: `± ${num(e, 7)}` }, { label: 'Standard error', value: num(se, 7) }, { label: useT ? `Critical t (df = ${n - 1})` : 'Critical z', value: num(k, 6) }, ...(v.mode === 'data' ? [{ label: 'Sample mean', value: num(m, 8) }, { label: 'Sample standard deviation', value: num(s, 7) }] : [])],
      note: `If you repeated the sampling many times, about ${v.c}% of intervals built this way would contain the true mean.`,
      element: steps([['Standard error', `SE = s / √n = ${num(s, 6)} / √${n} = ${num(se, 7)}`], ['Margin of error', `${useT ? 't' : 'z'} × SE = ${num(k, 6)} × ${num(se, 6)} = ${num(e, 7)}`], ['Interval', `${num(m, 8)} ± ${num(e, 7)}`]]),
    };
  },
});
const sampleSize = calcTool({
  fields: [
    { key: 'mode', label: 'You want to estimate', type: 'segmented', options: [{ value: 'prop', label: 'A percentage (survey)' }, { value: 'mean', label: 'An average' }], default: 'prop' },
    { key: 'c', label: 'Confidence level', type: 'select', options: CONF, default: '95' },
    { key: 'e', label: 'Margin of error (percentage points)', type: 'number', default: 5, min: 0, showIf: M('prop') }, { key: 'p', label: 'Expected percentage', type: 'number', default: 50, min: 0, max: 100, hint: 'Keep 50 if unsure. It gives the largest, safest size.', showIf: M('prop') },
    { key: 'em', label: 'Margin of error (same unit as the data)', type: 'number', default: 2, min: 0, showIf: M('mean') }, { key: 'sd', label: 'Expected standard deviation', type: 'number', default: 12, min: 0, showIf: M('mean') },
    { key: 'N', label: 'Population size (optional)', type: 'number', min: 1, placeholder: 'Leave empty if very large' }, { key: 'rr', label: 'Expected response rate', type: 'range', min: 5, max: 100, default: 100, unit: '%' },
  ],
  compute: (v): CalcResult => {
    const c = Number(v.c) / 100, z = normInv(1 - (1 - c) / 2);
    const prop = v.mode === 'prop';
    const e = prop ? need(v.e, 'the margin of error', { positive: true }) / 100 : need(v.em, 'the margin of error', { positive: true });
    const vr = prop ? (need(v.p, 'the expected percentage', { min: 0, max: 100 }) / 100) * (1 - v.p / 100) : need(v.sd, 'the standard deviation', { positive: true }) ** 2;
    if (prop && e >= 1) throw new Error('The margin of error must be below 100 percentage points.');
    if (vr === 0) throw new Error('An expected percentage of exactly 0 or 100 leaves nothing to estimate.');
    const N = v.N, fin = Number.isFinite(N);
    if (fin) need(N, 'the population size', { min: 1 });
    const adj = (n0: number) => (fin ? n0 / (1 + (n0 - 1) / N) : n0);
    const up = (q: number) => Math.max(1, Math.ceil(q - 1e-9));
    const n0 = (z * z * vr) / (e * e), n = up(adj(n0));
    const rows = (prop ? [1, 2, 3, 4, 5, 7.5, 10] : [0.5, 0.75, 1, 1.5, 2].map((k) => k * e)).map((q) => { const ee = prop ? q / 100 : q; return [prop ? `±${q}%` : `±${num(q, 5)}`, ...[0.9, 0.95, 0.99].map((cc) => num(up(adj((normInv(1 - (1 - cc) / 2) ** 2 * vr) / (ee * ee)))))]; });
    return {
      results: [{ label: 'Completed responses needed', value: num(n), big: true }, ...(v.rr < 100 ? [{ label: 'People to invite', value: num(Math.ceil(n / (v.rr / 100))), big: true }] : []), { label: 'Without population correction', value: num(up(n0)) }, { label: 'Critical z', value: num(z, 6) }],
      element: steps([['Base formula', prop ? 'n₀ = z² × p(1 − p) / e²' : 'n₀ = (z × σ / e)²', `n₀ = ${num(n0, 7)}`], ...(fin ? [['Finite population correction', `n = n₀ / (1 + (n₀ − 1)/N) = ${num(adj(n0), 7)}`] as Step] : []), ['Always round up', `n = ${num(n)}`]]),
      table: { headers: ['Margin of error', '90% confidence', '95% confidence', '99% confidence'], rows, title: 'Compare other choices', csvName: 'sample-size.csv' },
    };
  },
});

// ================================================================ regression
const regression = calcTool({
  formTitle: 'Data',
  fields: [
    { key: 'd', label: 'x, y pairs (one per line)', type: 'textarea', rows: 10, mono: true, default: '1, 2.1\n2, 3.9\n3, 6.2\n4, 7.8\n5, 10.1\n6, 11.7\n7, 14.6', hint: 'You can paste two columns from a spreadsheet.' },
    { key: 'x', label: 'Predict y for x =', type: 'number', default: 8 }, { key: 'o', label: 'Force the line through the origin', type: 'checkbox', default: false },
  ],
  compute: (v): CalcResult => {
    const pts = String(v.d).split(/\r?\n/).map((l) => l.trim()).filter(Boolean).flatMap((l, i): [number, number][] => {
      const q = l.split(/[\s,;]+/).filter(Boolean).map(Number);
      if (q.length === 2 && q.every(Number.isFinite)) return [[q[0], q[1]]];
      if (i === 0 && !q.some(Number.isFinite)) return []; // header row
      throw new Error(`Line ${i + 1} ("${l.slice(0, 30)}") should contain two numbers.`);
    });
    if (pts.length < 2) throw new Error('Enter at least two points.');
    const n = pts.length, X = pts.map((p) => p[0]), Y = pts.map((p) => p[1]), o = v.o;
    const mx = o ? 0 : mean(X), my = o ? 0 : mean(Y);
    const sxx = X.reduce((s, q) => s + (q - mx) ** 2, 0), sxy = pts.reduce((s, [a, b]) => s + (a - mx) * (b - my), 0), syy = Y.reduce((s, q) => s + (q - my) ** 2, 0);
    if (sxx === 0) throw new Error('All x values are the same, so no regression line can be fitted.');
    const m = sxy / sxx, b = o ? 0 : my - m * mx, f = (q: number) => m * q + b;
    const sse = pts.reduce((s, [a, c]) => s + (c - f(a)) ** 2, 0), r2 = syy === 0 ? NaN : 1 - sse / syy, r = syy === 0 ? NaN : sxy / Math.sqrt(sxx * syy), df = n - (o ? 1 : 2);
    const se = df > 0 ? Math.sqrt(sse / df) : NaN, sem = se / Math.sqrt(sxx);
    const eq = `y = ${num(m, 7)}x${b === 0 ? '' : ` ${b < 0 ? '−' : '+'} ${num(Math.abs(b), 7)}`}`;
    const res: Stat[] = [{ label: 'Regression line', value: eq, big: true }];
    if (Number.isFinite(v.x)) res.push({ label: `Prediction at x = ${num(v.x)}`, value: num(f(v.x), 8), big: true });
    res.push(...(o ? [] : [{ label: 'Correlation r', value: Number.isNaN(r) ? '—' : num(r, 7) }]), { label: 'R²', value: Number.isNaN(r2) ? '—' : num(r2, 7), hint: o ? 'Uncentred, because the line is forced through 0' : undefined }, { label: 'Standard error of the estimate', value: Number.isNaN(se) ? '—' : num(se, 6) });
    if (df > 0 && se > 0) res.push({ label: 'p-value of the slope', value: pv(tTwoTail(m / sem, df)), hint: `Slope ± ${num(tCrit(0.95, df) * sem, 5)} (95%)` });
    const pr = Number.isFinite(v.x) ? [v.x] : [], ax = [...X, ...pr], ay = [...Y, ...pr.map(f)];
    const x0 = Math.min(...ax), x1 = Math.max(...ax), y0 = Math.min(...ay), y1 = Math.max(...ay), px = (x1 - x0 || 1) * 0.1, py = (y1 - y0 || 1) * 0.12;
    const p = createPlot({ height: 340, label: 'Scatter plot with regression line', filename: 'regression' });
    p.set({ curves: [{ fn: f }], points: [...pts.slice(0, 5000).map(([a, c]) => ({ x: a, y: c, color: '#0091c7', r: 4.5 })), ...pr.map((q) => ({ x: q, y: f(q), label: 'prediction' }))] }, { xmin: x0 - px, xmax: x1 + px, ymin: y0 - py, ymax: y1 + py });
    return {
      results: res,
      element: wrap(p.el, steps(o ? [['Slope through the origin', `m = Σxy / Σx² = ${num(sxy, 7)} / ${num(sxx, 7)} = ${num(m, 7)}`]] : [['Averages', `average x = ${num(mx, 7)}, average y = ${num(my, 7)}`], ['Slope', `m = Σ(x − average x)(y − average y) / Σ(x − average x)² = ${num(sxy, 7)} / ${num(sxx, 7)} = ${num(m, 7)}`], ['Intercept', `b = average y − m × average x = ${num(b, 7)}`]])),
      table: { headers: ['x', 'y', 'Fitted y', 'Residual'], rows: pts.map(([a, c]) => [num(a), num(c), num(f(a), 7), num(c - f(a), 5)]), title: 'Fitted values and residuals', csvName: 'regression.csv' },
    };
  },
});

// ================================================================ t-test
const ttest = calcTool({
  fields: [
    { key: 'mode', label: 'Test', type: 'select', options: [{ value: 'welch', label: 'Two samples (Welch, unequal variances)' }, { value: 'pooled', label: 'Two samples (Student, equal variances)' }, { value: 'paired', label: 'Paired samples (before and after)' }, { value: 'one', label: 'One sample against a value' }], default: 'welch' },
    { key: 'a', label: 'Sample 1', type: 'textarea', rows: 4, mono: true, default: '27, 31, 29, 35, 30, 28, 33, 32' }, { key: 'b', label: 'Sample 2', type: 'textarea', rows: 4, mono: true, default: '24, 26, 29, 25, 27, 23, 28, 26', showIf: (v) => v.mode !== 'one' },
    { key: 'mu', label: 'Compare the mean (or mean difference) with', type: 'number', default: 0 },
    { key: 'tail', label: 'Alternative', type: 'select', options: [{ value: '2', label: 'Different (two-tailed)' }, { value: 'g', label: 'Greater (right-tailed)' }, { value: 'l', label: 'Less (left-tailed)' }], default: '2' },
    { key: 'al', label: 'Significance level', type: 'select', options: ['0.10', '0.05', '0.01', '0.001'], default: '0.05' },
  ],
  compute: (v): CalcResult => {
    let a = numberList(v.a, 'sample 1');
    const v0 = a;
    const mu = need(v.mu, 'the comparison value'), al = Number(v.al);
    if (a.length < 2) throw new Error('Sample 1 needs at least two numbers.');
    let d: number, se: number, df: number, how: string, size: number;
    let b: number[] = [];
    if (v.mode !== 'one') { b = numberList(v.b, 'sample 2'); if (b.length < 2) throw new Error('Sample 2 needs at least two numbers.'); }
    const table = { headers: ['Sample', 'n', 'Mean', 'Standard deviation'], rows: [['1', a], ...(b.length ? [['2', b]] : [])].map(([l, s]) => [l as string, (s as number[]).length, num(mean(s as number[]), 7), num(Math.sqrt(variance(s as number[])), 7)] as (string | number)[]), title: 'Summary', csvName: 't-test.csv' };
    if (v.mode === 'paired' || v.mode === 'one') {
      if (v.mode === 'paired') { if (a.length !== b.length) throw new Error(`Paired samples need the same number of values (now ${a.length} and ${b.length}).`); a = a.map((q, i) => q - b[i]); }
      d = mean(a); const sd = Math.sqrt(variance(a)); se = sd / Math.sqrt(a.length); df = a.length - 1; size = (d - mu) / sd; how = 'SE = s / √n';
    } else {
      const va = variance(a), vb = variance(b), na = a.length, nb = b.length, sp = Math.sqrt(((na - 1) * va + (nb - 1) * vb) / (na + nb - 2));
      d = mean(a) - mean(b); size = (d - mu) / sp;
      if (v.mode === 'pooled') { se = sp * Math.sqrt(1 / na + 1 / nb); df = na + nb - 2; how = 'SE = sₚ × √(1/n₁ + 1/n₂)'; }
      else { const qa = va / na, qb = vb / nb; se = Math.sqrt(qa + qb); df = (qa + qb) ** 2 / (qa ** 2 / (na - 1) + qb ** 2 / (nb - 1)); how = 'SE = √(s₁²/n₁ + s₂²/n₂)'; }
    }
    if (!(se > 1e-13 * Math.max(...[...v0, ...b].map(Math.abs)))) throw new Error('The values do not vary at all, so a t-test cannot be calculated.');
    const t = (d - mu) / se, p = v.tail === '2' ? tTwoTail(t, df) : v.tail === 'g' ? tCdf(-t, df) : tCdf(t, df);
    const cr = v.tail === '2' ? tCrit(1 - al, df) : tCrit(1 - 2 * al, df), cu = tCrit(0.95, df), sig = p < al;
    const sh: [number, number][] = v.tail === '2' ? [[-Infinity, -Math.abs(t)], [Math.abs(t), Infinity]] : v.tail === 'g' ? [[t, Infinity]] : [[-Infinity, t]];
    const w = Math.max(5, Math.min(12, Math.abs(t) * 1.2)), pl = createPlot({ height: 240, label: 't distribution with the p-value shaded', filename: 't-test' });
    pl.set({ curves: sh.map((s) => ({ fn: (q: number) => tPdf(q, df), shade: s, color: '#6d5efc' })), vlines: [{ x: t, color: '#e5484d', dash: [] }] }, { xmin: -w, xmax: w, ymin: -0.04, ymax: 0.43 });
    return {
      results: [{ label: 'p-value', value: pv(p), big: true }, { label: `At the ${v.al} level`, value: sig ? 'Significant' : 'Not significant', big: true }, { label: 't statistic', value: num(t, 7) }, { label: 'Degrees of freedom', value: num(df, 6) }, { label: v.mode === 'one' ? 'Sample mean' : 'Mean difference', value: num(d, 7), hint: `95% interval ${num(d - cu * se, 5)} to ${num(d + cu * se, 5)}` }, { label: "Effect size (Cohen's d)", value: num(size, 4) }],
      note: sig ? `A result this extreme would be unusual if the true ${v.mode === 'one' ? 'mean' : 'difference'} were ${num(mu)}, so the null hypothesis is rejected.` : `The data are compatible with a true ${v.mode === 'one' ? 'mean' : 'difference'} of ${num(mu)}. That is not proof of equality.`,
      element: wrap(pl.el, steps([['Standard error', how, `SE = ${num(se, 7)}`], ['t statistic', `t = (${num(d, 7)} − ${num(mu)}) / ${num(se, 6)} = ${num(t, 7)}`], ['Compare with the critical value', `${v.tail === '2' ? '|t|' : v.tail === 'g' ? 't' : '−t'} ${sig ? '>' : '≤'} ${num(cr, 5)} (df = ${num(df, 5)}, α = ${v.al})`]])),
      table,
    };
  },
});

export default {
  'permutation-combination': permComb,
  'probability-calculator': probability,
  'binomial-distribution': binomial,
  'normal-distribution': normal,
  'z-score-calculator': zscore,
  'confidence-interval': ci,
  'sample-size-calculator': sampleSize,
  'linear-regression': regression,
  't-test-calculator': ttest,
} satisfies Record<string, ToolMount>;

