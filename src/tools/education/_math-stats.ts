/** Probability distributions used by the statistics tools. */
const LG = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
export function lgamma(z: number): number {
  if (z < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * z))) - lgamma(1 - z);
  const x = z - 1;
  let a = 0.99999999999980993;
  LG.forEach((c, i) => (a += c / (x + i + 1)));
  const t = x + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}
/** Upper tail Q(z) of the standard normal distribution. Accurate far into the tail. */
function upper(z: number): number {
  if (z < 0) return 1 - upper(-z);
  if (z < 3) {
    // Series for the area between 0 and z
    let term = z, sum = z;
    for (let k = 1; k < 200; k++) {
      term *= (z * z) / (2 * k + 1);
      sum += term;
      if (term < 1e-17 * sum) break;
    }
    return 0.5 - normPdf(z) * sum;
  }
  let f = 0;
  for (let k = 80; k > 0; k--) f = k / (z + f);
  return normPdf(z) / (z + f);
}
export const normPdf = (z: number) => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
export const normCdf = (z: number) => (z === Infinity ? 1 : z === -Infinity ? 0 : z < 0 ? upper(-z) : 1 - upper(z));
export const normSf = (z: number) => normCdf(-z);
/** Inverse standard normal (Acklam's approximation polished with Halley steps). */
export function normInv(p: number): number {
  if (p <= 0) return -Infinity;
  if (p >= 1) return Infinity;
  if (p > 0.5) return -normInv(1 - p);
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  let x: number;
  if (p < 0.02425) {
    const q = Math.sqrt(-2 * Math.log(p));
    x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  } else {
    const q = p - 0.5, r = q * q;
    x = ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }
  for (let i = 0; i < 3; i++) {
    const u = (normCdf(x) - p) / normPdf(x);
    if (!Number.isFinite(u)) break;
    x -= u / (1 + (x * u) / 2);
  }
  return x;
}
/** Regularised incomplete beta function I_x(a, b). */
export function betai(a: number, b: number, x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log1p(-x));
  const cf = (p: number, q: number, y: number) => {
    const T = 1e-300;
    let c = 1, d = 1 - ((p + q) * y) / (p + 1);
    d = 1 / (Math.abs(d) < T ? T : d);
    let hh = d;
    for (let m = 1; m <= 500; m++) {
      let aa = (m * (q - m) * y) / ((p + 2 * m - 1) * (p + 2 * m));
      d = 1 + aa * d; d = 1 / (Math.abs(d) < T ? T : d);
      c = 1 + aa / c; if (Math.abs(c) < T) c = T;
      hh *= d * c;
      aa = (-(p + m) * (p + q + m) * y) / ((p + 2 * m) * (p + 2 * m + 1));
      d = 1 + aa * d; d = 1 / (Math.abs(d) < T ? T : d);
      c = 1 + aa / c; if (Math.abs(c) < T) c = T;
      hh *= d * c;
      if (Math.abs(d * c - 1) < 1e-15) break;
    }
    return hh;
  };
  return x < (a + 1) / (a + b + 2) ? (bt * cf(a, b, x)) / a : 1 - (bt * cf(b, a, 1 - x)) / b;
}
/** P(T > |t|) + P(T < -|t|) for Student's t. */
export const tTwoTail = (t: number, df: number) => betai(df / 2, 0.5, df / (df + t * t));
export const tCdf = (t: number, df: number) => (t > 0 ? 1 - tTwoTail(t, df) / 2 : tTwoTail(t, df) / 2);
/** t such that P(|T| < t) = conf. */
export function tCrit(conf: number, df: number): number {
  const alpha = 1 - conf;
  let lo = 0, hi = 1;
  while (tTwoTail(hi, df) > alpha && hi < 1e12) hi *= 2;
  for (let i = 0; i < 200; i++) {
    const m = (lo + hi) / 2;
    if (tTwoTail(m, df) > alpha) lo = m; else hi = m;
  }
  return (lo + hi) / 2;
}
export const tPdf = (t: number, df: number) => Math.exp(lgamma((df + 1) / 2) - lgamma(df / 2) - 0.5 * Math.log(df * Math.PI) - ((df + 1) / 2) * Math.log1p((t * t) / df));
export const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
/** Sample variance (n − 1). */
export const variance = (a: number[]) => { const m = mean(a); return a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1); };
export function binomPmf(n: number, k: number, p: number): number {
  if (k < 0 || k > n) return 0;
  if (p === 0) return k === 0 ? 1 : 0;
  if (p === 1) return k === n ? 1 : 0;
  if (n <= 60) { let c = 1; for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i; return c * p ** k * (1 - p) ** (n - k); }
  return Math.exp(lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1) + k * Math.log(p) + (n - k) * Math.log1p(-p));
}
