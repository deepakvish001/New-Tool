/** Text analysis helpers: words, sentences, syllables, readability, stop words. */

export const WORD_RE = /[\p{L}\p{N}][\p{L}\p{N}\p{M}\u200c\u200d'’_-]*/gu;
export function words(t: string): string[] {
  return t.match(WORD_RE) ?? [];
}
export function sentences(t: string): string[] {
  const s = t.replace(/\s+/g, ' ').trim();
  if (!s) return [];
  if (typeof Intl !== 'undefined' && (Intl as any).Segmenter) {
    const seg = new (Intl as any).Segmenter(undefined, { granularity: 'sentence' });
    return [...seg.segment(s)].map((x: any) => x.segment.trim()).filter((x: string) => /[\p{L}\p{N}]/u.test(x));
  }
  return s.split(/(?<=[.!?।])\s+/).filter((x) => /[\p{L}\p{N}]/u.test(x));
}
export function paragraphs(t: string): string[] {
  return t.split(/\n\s*\n/).filter((p) => p.trim());
}
export function graphemes(t: string): number {
  if ((Intl as any).Segmenter) {
    let n = 0;
    for (const _ of new (Intl as any).Segmenter(undefined, { granularity: 'grapheme' }).segment(t)) n++;
    return n;
  }
  return [...t].length;
}

/** Is the zero-width joiner or non-joiner at this position part of an emoji or of Hindi, Persian or similar text? */
export function joinerNeeded(t: string, at: number): boolean {
  const before = [...t.slice(Math.max(0, at - 4), at)].pop() ?? '';
  const prev = before === '\ufe0f' ? '\u{1F3F3}' : before;
  const next = String.fromCodePoint(t.codePointAt(at + 1) ?? 32);
  if (/\p{Extended_Pictographic}|\p{Emoji_Modifier}/u.test(prev) && /\p{Extended_Pictographic}/u.test(next)) return true;
  return /[\u0600-\u0dff\u0e00-\u109f\u1780-\u18af]/.test(prev);
}

/** English syllable estimate (heuristic, good enough for readability formulas). */
export function syllables(word: string): number {
  let w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 0;
  if (w.length <= 3) return 1;
  w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const m = w.match(/[aeiouy]{1,2}/g);
  return Math.max(1, m ? m.length : 1);
}

export interface Readability {
  words: number;
  sentences: number;
  syllables: number;
  complex: number;
  chars: number;
  fleschEase: number;
  fkGrade: number;
  gunningFog: number;
  smog: number;
  colemanLiau: number;
  ari: number;
}
export function readability(t: string): Readability {
  const ws = words(t);
  const ss = Math.max(1, sentences(t).length);
  const nw = Math.max(1, ws.length);
  let syl = 0;
  let complex = 0;
  let chars = 0;
  for (const w of ws) {
    const s = syllables(w);
    syl += s;
    if (s >= 3 && !/^[A-Z]/.test(w)) complex++;
    chars += w.replace(/[^\p{L}\p{N}]/gu, '').length;
  }
  return {
    words: ws.length,
    sentences: sentences(t).length,
    syllables: syl,
    complex,
    chars,
    fleschEase: 206.835 - 1.015 * (nw / ss) - 84.6 * (syl / nw),
    fkGrade: 0.39 * (nw / ss) + 11.8 * (syl / nw) - 15.59,
    gunningFog: 0.4 * (nw / ss + 100 * (complex / nw)),
    smog: 1.043 * Math.sqrt(complex * (30 / ss)) + 3.1291,
    colemanLiau: 0.0588 * ((chars / nw) * 100) - 0.296 * ((ss / nw) * 100) - 15.8,
    ari: 4.71 * (chars / nw) + 0.5 * (nw / ss) - 21.43,
  };
}
export function easeLabel(score: number): string {
  if (score >= 90) return 'Very easy (age 11)';
  if (score >= 80) return 'Easy';
  if (score >= 70) return 'Fairly easy';
  if (score >= 60) return 'Plain English';
  if (score >= 50) return 'Fairly difficult';
  if (score >= 30) return 'Difficult (college)';
  return 'Very difficult (graduate)';
}

export const STOP_WORDS = new Set(
  (
    'a about above after again against all am an and any are aren\'t as at be because been before being below between both but by can can\'t cannot could couldn\'t did didn\'t do does doesn\'t doing don\'t down during each few for from further had hadn\'t has hasn\'t have haven\'t having he he\'d he\'ll he\'s her here here\'s hers herself him himself his how how\'s i i\'d i\'ll i\'m i\'ve if in into is isn\'t it it\'s its itself let\'s me more most mustn\'t my myself no nor not of off on once only or other ought our ours ourselves out over own same shan\'t she she\'d she\'ll she\'s should shouldn\'t so some such than that that\'s the their theirs them themselves then there there\'s these they they\'d they\'ll they\'re they\'ve this those through to too under until up very was wasn\'t we we\'d we\'ll we\'re we\'ve were weren\'t what what\'s when when\'s where where\'s which while who who\'s whom why why\'s with won\'t would wouldn\'t you you\'d you\'ll you\'re you\'ve your yours yourself yourselves also just will may might shall us one two get got like' +
    ' का के की है में से को और पर यह था थी थे हैं एक भी तो ही नहीं कि जो कर किया लिए ने'
  ).split(' '),
);

export const fmtTime = (minutes: number) => {
  if (!Number.isFinite(minutes) || minutes <= 0) return '0 sec';
  const secs = Math.round(minutes * 60);
  if (secs < 60) return `${secs} sec`;
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  if (m < 60) return s ? `${m} min ${s} sec` : `${m} min`;
  const hh = Math.floor(m / 60);
  return `${hh} h ${m % 60} min`;
};

export function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
