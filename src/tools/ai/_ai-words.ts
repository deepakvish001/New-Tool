/** Word statistics that need no model: stop words, key sentences and key phrases. */
import { sentences } from './_ai-runtime';

const STOP = new Set(
  (
    'a about above after again against all almost also although always am among an and another any are around as at away back be became because been before being below between both but by came can cannot could did do does doing done down during each either else enough etc even ever every few first for from further get gets give go goes going gone got had has have having he her here hers herself him himself his how however i if in into is it its itself just keep know last least less let like made make makes many may me might more most much must my myself near need never new next no nor not nothing now of off often on once one only or other our ours out over own per perhaps put quite rather really said same say says see seem seen several shall she should since so some something still such take than that the their theirs them themselves then there these they thing things this those though three through thus to together too two under until up upon us use used using very want was way we well went were what when where whether which while who whom whose why will with within without would yes yet you your yours yourself ' +
    'है हैं था थी थे का की के को से में पर और या एक यह वह ये वे इस उस इन उन ने भी ही तो कि जो जब तक कर करने करता करती करते किया गया गई गए हो होता होती होते हुआ हुई हुए नहीं अपने अपनी अपना लिए साथ बाद कुछ सब बहुत मैं हम तुम आप मेरा मेरी हमारे क्या कैसे द्वारा रहा रही रहे'
  ).split(/\s+/),
);

export const isStop = (w: string) => STOP.has(w.toLowerCase());
export const wordsOf = (s: string): string[] => s.match(/[\p{L}\p{M}\p{N}]+(?:['’.-][\p{L}\p{M}\p{N}]+)*/gu) ?? [];

/** Very light plural folding so "train" and "trains" count together. */
const stem = (w: string) => {
  const x = w.toLowerCase().replace(/['’]s$/, '');
  return /^[a-z]{5,}s$/.test(x) && !/(ss|us|is)$/.test(x) ? x.slice(0, -1) : x;
};

/** Pick the n most representative sentences, in their original order. */
export function keySentences(text: string, n: number): string[] {
  const list = text.split(/\n+/).flatMap((l) => sentences(l)).filter((s) => wordsOf(s).length >= 4);
  if (list.length <= n) return list;
  const freq = new Map<string, number>();
  for (const w of wordsOf(text)) if (!isStop(w) && w.length > 1) freq.set(stem(w), (freq.get(stem(w)) ?? 0) + 1);
  const scored = list.map((s, i) => {
    const ws = [...new Set(wordsOf(s).filter((w) => !isStop(w)).map(stem))];
    const sum = ws.reduce((a, w) => a + Math.log(1 + (freq.get(w) ?? 0)), 0);
    // Normalise by length, and favour the opening, where writers usually put the main point.
    return { i, s, ws: new Set(ws), score: (sum / Math.pow(ws.length + 3, 0.6)) * (i === 0 ? 1.35 : i < 3 ? 1.1 : 1) };
  });
  const picked: typeof scored = [];
  while (picked.length < n && scored.length) {
    // Penalise sentences that repeat what was already chosen.
    let best = 0;
    let bestScore = -Infinity;
    scored.forEach((c, k) => {
      const same = picked.reduce((m, p) => Math.max(m, [...c.ws].filter((w) => p.ws.has(w)).length / Math.max(1, Math.min(c.ws.size, p.ws.size))), 0);
      const v = c.score * (1 - 0.6 * same);
      if (v > bestScore) {
        bestScore = v;
        best = k;
      }
    });
    picked.push(scored.splice(best, 1)[0]);
  }
  return picked.sort((a, b) => a.i - b.i).map((p) => p.s);
}

export interface Phrase {
  text: string;
  count: number;
  score: number;
}

/** Candidate key phrases (1 to maxWords words) scored by frequency, length and early position. */
export function keyPhrases(text: string, maxWords: number): Phrase[] {
  const map = new Map<string, { forms: Map<string, number>; count: number; words: number; first: number; stops: boolean }>();
  let pos = 0;
  const total = Math.max(1, wordsOf(text).length);
  for (const clause of text.split(/[.!?।;:,()[\]{}"“”\n|/\\]+(?=\s|$)|[\n"“”()[\]{}|]/)) {
    const ws = wordsOf(clause);
    for (let i = 0; i < ws.length; i++) {
      for (let n = 1; n <= maxWords && i + n <= ws.length; n++) {
        const g = ws.slice(i, i + n);
        if (isStop(g[0]) || isStop(g[n - 1])) continue;
        // One stop word may sit inside a longer phrase ("ministry of railways").
        if (n > 2 ? g.slice(1, -1).filter(isStop).length > 1 : false) continue;
        if (g.some((w) => /^\d+$/.test(w)) || g[0].length < 2 || (n === 1 && g[0].length < 3)) continue;
        const key = g.map(stem).join(' ');
        const e = map.get(key) ?? { forms: new Map(), count: 0, words: n, first: pos + i, stops: g.some(isStop) };
        const form = g.join(' ');
        e.forms.set(form, (e.forms.get(form) ?? 0) + 1);
        e.count++;
        map.set(key, e);
      }
    }
    pos += ws.length;
  }
  const out: (Phrase & { key: string })[] = [];
  for (const [key, e] of map) {
    let form = [...e.forms].sort((a, b) => b[1] - a[1])[0][0];
    if (![...e.forms.keys()].every((f) => /^\p{Lu}/u.test(f)) || e.words === 1) {
      if (!/\p{Lu}{2}/u.test(form) && [...e.forms.keys()].some((f) => !/^\p{Lu}/u.test(f))) form = form.toLowerCase();
    }
    // Repeated phrases are strong signals; a phrase seen once is only a guess, so it ranks below.
    if (e.count === 1 && e.words > 2 && e.stops) continue;
    const boost = e.count > 1 ? ([1, 1.7, 2.0, 2.0][e.words - 1] ?? 2) : ([0.7, 0.9, 0.75, 0.6][e.words - 1] ?? 0.6);
    out.push({ key, text: form, count: e.count, score: Math.pow(e.count, 1.1) * boost * (1 + 0.3 * (1 - e.first / total)) });
  }
  out.sort((a, b) => b.score - a.score);
  // Drop shorter phrases that only ever occur inside a longer kept one, and the reverse for rare long ones.
  const kept: typeof out = [];
  for (const p of out) {
    const pad = ` ${p.key} `;
    if (kept.some((k) => (` ${k.key} `.includes(pad) && k.count * 1.5 >= p.count) || (pad.includes(` ${k.key} `) && p.count < 2 && k.count > 1 && p.key.split(' ').length > 2))) continue;
    kept.push(p);
    if (kept.length >= 150) break;
  }
  const top = kept[0]?.score || 1;
  return kept.map((p) => ({ text: p.text, count: p.count, score: p.score / top }));
}
