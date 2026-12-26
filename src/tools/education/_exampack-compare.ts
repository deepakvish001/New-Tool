/**
 * Compares typed text with the passage, word by word, by the rules most Indian typing and stenography tests share.
 * Full mistake: a word left out, added, repeated, replaced or spelled wrong. Half mistake: space, comma or full stop,
 * capital letter, two words in changed order.
 */
import { norm } from './_exampack-type-keys';

export type Why = 'ok' | 'missing' | 'extra' | 'repeated' | 'spelling' | 'other' | 'space' | 'punct' | 'capital' | 'both' | 'order';
export interface Step {
  why: Why;
  /** Words of the passage and what was typed for them. */
  ref: string;
  typed: string;
  /** 0, 1 (half) or 2 (full), in halves. */
  cost: number;
}
export interface Compared {
  steps: Step[];
  full: number;
  half: number;
  /** full + half / 2 */
  sum: number;
  /** Words of the passage that were reached. */
  reached: number;
  typed: number;
  /** Words typed without any mistake. */
  right: number;
  /** The last word was cut off by the clock and is not counted. */
  cut: string;
}
const EDGE = /^[.,;:!?"'()\-।॥]+|[.,;:!?"'()\-।॥]+$/g;
const core = (w: string) => w.replace(EDGE, '');
export const wordsOf = (t: string) => norm(t).split(/\s+/).filter(Boolean);

function distance(a: string, b: string): number {
  const p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let d = p[0];
    p[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const t = p[j];
      p[j] = Math.min(p[j] + 1, p[j - 1] + 1, d + (a[i - 1] === b[j - 1] ? 0 : 1));
      d = t;
    }
  }
  return p[b.length];
}
interface Word {
  w: string;
  low: string;
  core: string;
  coreLow: string;
}
const known = new Map<string, Word>();
function word(w: string): Word {
  let x = known.get(w);
  if (!x) {
    const c = core(w);
    x = { w, low: w.toLowerCase(), core: c, coreLow: c.toLowerCase() };
    if (known.size > 20000) known.clear();
    known.set(w, x);
  }
  return x;
}
/** Cost of one word against one word, in halves. */
function pair(r: Word, t: Word): number {
  if (r === t || r.w === t.w) return 0;
  if (!r.core) return t.core ? 2 : 1;
  if (r.core === t.core) return 1;
  if (r.coreLow === t.coreLow) return r.low !== t.low ? 2 : 1;
  return 2;
}
const whyOf = (r: string, t: string): Why => {
  if (r === t) return 'ok';
  const a = core(r);
  const b = core(t);
  if (a === b) return 'punct';
  if (a.toLowerCase() === b.toLowerCase()) return r.toLowerCase() === t.toLowerCase() ? 'capital' : 'both';
  return distance(a, b) <= Math.max(1, Math.max(a.length, b.length) * 0.5) ? 'spelling' : 'other';
};
const lone = (w: string) => (core(w) ? 2 : 1);

/** `open`: the passage may go on after the last typed word (typing test); otherwise the rest counts as left out. */
function align(R: string[], T: string[], open: boolean): { steps: Step[]; reached: number; cost: number } {
  const n = T.length;
  // Far more passage than typed words can not matter in an open test.
  const m = open ? Math.min(R.length, n * 2 + 60) : R.length;
  const w = m + 1;
  const D = new Float32Array((n + 1) * w);
  const RW = R.map(word);
  const TW = T.map(word);
  const RL = R.map(lone);
  const TL = T.map(lone);
  const B = new Uint8Array((n + 1) * w); // 1 pair, 2 missing, 3 extra, 4 two typed = one, 5 one typed = two, 6 changed order
  for (let j = 1; j <= m; j++) (D[j] = D[j - 1] + RL[j - 1]), (B[j] = 2);
  for (let i = 1; i <= n; i++) {
    const t = T[i - 1];
    D[i * w] = D[(i - 1) * w] + TL[i - 1];
    // Words that may be one half of a wrongly spaced pair are rare: look at the joined text only then.
    const glued = i > 1 ? T[i - 2] + t : '';
    B[i * w] = 3;
    for (let j = 1; j <= m; j++) {
      const r = R[j - 1];
      const same = pair(RW[j - 1], TW[i - 1]);
      // A word that looks like the right one is a spelling mistake there, not a mistake elsewhere.
      let c = D[(i - 1) * w + j - 1] + same + (same === 2 && r[0] !== t[0] ? 0.02 : 0);
      let b = 1;
      const miss = D[i * w + j - 1] + RL[j - 1] + 0.001;
      if (miss < c) (c = miss), (b = 2);
      const add = D[(i - 1) * w + j] + TL[i - 1] + 0.001;
      if (add < c) (c = add), (b = 3);
      if (glued === r && D[(i - 2) * w + j - 1] + 1 < c) (c = D[(i - 2) * w + j - 1] + 1), (b = 4);
      if (j > 1 && R[j - 2].length + r.length === t.length && R[j - 2] + r === t && D[(i - 1) * w + j - 2] + 1 < c) (c = D[(i - 1) * w + j - 2] + 1), (b = 5);
      if (i > 1 && j > 1 && r === T[i - 2] && R[j - 2] === t && r !== t && D[(i - 2) * w + j - 2] + 1 < c) (c = D[(i - 2) * w + j - 2] + 1), (b = 6);
      D[i * w + j] = c;
      B[i * w + j] = b;
    }
  }
  let j = m;
  if (open) for (let k = m - 1; k >= 0; k--) if (D[n * w + k] < D[n * w + j] - 1e-4) j = k;
  const reached = j;
  const cost = D[n * w + j];
  const steps: Step[] = [];
  let i = n;
  while (i > 0 || j > 0) {
    const b = B[i * w + j];
    if (b === 1) {
      const why = whyOf(R[j - 1], T[i - 1]);
      steps.push({ why, ref: R[j - 1], typed: T[i - 1], cost: pair(RW[j - 1], TW[i - 1]) });
      i--;
      j--;
    } else if (b === 2) steps.push({ why: 'missing', ref: R[--j], typed: '', cost: lone(R[j]) });
    else if (b === 3) {
      i--;
      steps.push({ why: (i > 0 && core(T[i]) === core(T[i - 1])) || (i + 1 < n && core(T[i]) === core(T[i + 1])) ? 'repeated' : 'extra', ref: '', typed: T[i], cost: lone(T[i]) });
    } else if (b === 4) {
      i -= 2;
      j--;
      steps.push({ why: 'space', ref: R[j], typed: `${T[i]} ${T[i + 1]}`, cost: 1 });
    } else if (b === 5) {
      i--;
      j -= 2;
      steps.push({ why: 'space', ref: `${R[j]} ${R[j + 1]}`, typed: T[i], cost: 1 });
    } else {
      i -= 2;
      j -= 2;
      steps.push({ why: 'order', ref: `${R[j]} ${R[j + 1]}`, typed: `${T[i]} ${T[i + 1]}`, cost: 1 });
    }
  }
  return { steps: steps.reverse(), reached, cost };
}
export function compare(passage: string, typed: string, open: boolean): Compared {
  const R = wordsOf(passage);
  let T = wordsOf(typed);
  let cut = '';
  if (open && T.length && !/\s$/.test(typed)) {
    const before = align(R, T.slice(0, -1), true);
    const next = R[before.reached];
    const last = T[T.length - 1];
    if (next && next !== last && next.startsWith(last)) (cut = last), (T = T.slice(0, -1));
  }
  const a = align(R, T, open);
  const full = a.steps.filter((s) => s.cost === 2).length;
  const half = a.steps.filter((s) => s.cost === 1).length;
  // "both" is a comma and a capital letter: two halves, shown as one full mistake.
  return { steps: a.steps, full, half, sum: full + half / 2, reached: a.reached, typed: T.length, right: a.steps.reduce((n, s) => n + (s.why === 'ok' ? 1 : 0), 0), cut };
}
export const WHY: Record<Why, string> = {
  ok: '', missing: 'Left out', extra: 'Added', repeated: 'Typed twice', spelling: 'Spelling', other: 'Other word', space: 'Space', punct: 'Comma or full stop', capital: 'Capital letter', both: 'Capital letter and comma or full stop', order: 'Changed order',
};
