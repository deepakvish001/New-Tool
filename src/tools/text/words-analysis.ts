/** Text checkers: anagrams, palindromes, letter statistics, readability, style and hidden characters. */
import { tools, textTool } from '../../lib/factories';
import {
  h, stack, panel, grid2, row, input, tabs, textarea, table, statGrid, notice, badge, copyButton, downloadButton, setChildren, debounce, fmt, pct, type Child,
} from '../../lib/ui';
import type { ToolMount } from '../types';
import { words, easeLabel, STOP_WORDS, fmtTime, paragraphs, graphemes } from './_text';
import { bar, checkTool, highlight, linesOf, sentenceSpans, stripMarks, type Mark } from './_words-ui';
import { ANAGRAM_WORDS, CLICHES, IRREGULAR, NOT_PARTICIPLES, POWER_WORDS } from './_words-lists';

const lettersOnly = (s: string, digits = true) => stripMarks(s.toLowerCase()).replace(digits ? /[^\p{L}\p{N}]/gu : /[^\p{L}]/gu, '');
const sub = (t: string) => h('h3', { style: 'margin:8px 0 0;font-size:15px' }, t);
const counts = (s: string) => {
  const m = new Map<string, number>();
  for (const c of s) m.set(c, (m.get(c) ?? 0) + 1);
  return m;
};
const csv = (rows: (string | number)[][]) => rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');

// ---------------------------------------------------------------- anagram
function permutations(word: string, limit: number): string[] {
  const pool = [...word].sort();
  const used = pool.map(() => false);
  const out: string[] = [];
  const cur: string[] = [];
  const go = () => {
    if (out.length >= limit) return;
    if (cur.length === pool.length) { out.push(cur.join('')); return; }
    for (let i = 0; i < pool.length; i++) {
      if (used[i] || (i && pool[i] === pool[i - 1] && !used[i - 1])) continue;
      used[i] = true;
      cur.push(pool[i]);
      go();
      cur.pop();
      used[i] = false;
    }
  };
  go();
  return out;
}
const factorial = (n: number): number => (n < 2 ? 1 : n * factorial(n - 1));
const anagram: ToolMount = (root) => {
  const box = h('div', { class: 'tk-col' });
  const compare = () => {
    const res = h('div', { class: 'tk-col' });
    const a = input({ value: 'Dormitory', onInput: () => run() });
    const b = input({ value: 'Dirty room', onInput: () => run() });
    const run = () => {
      const x = lettersOnly(a.value);
      const y = lettersOnly(b.value);
      if (!x || !y) return setChildren(res, notice('Type something in both boxes.', 'info'));
      const cx = counts(x);
      const cy = counts(y);
      const all = [...new Set([...cx.keys(), ...cy.keys()])].sort();
      const diff = all.filter((c) => (cx.get(c) ?? 0) !== (cy.get(c) ?? 0));
      const same = x === y;
      setChildren(
        res,
        notice(
          diff.length
            ? 'Not an anagram. ' + diff.map((c) => { const d = (cx.get(c) ?? 0) - (cy.get(c) ?? 0); return `${d > 0 ? 'First' : 'Second'} text has ${Math.abs(d)} extra "${c}"`; }).join('; ') + '.'
            : same
              ? 'Both texts contain the same letters in the same order, so this is the same text rather than an anagram.'
              : 'Yes, these are anagrams. Every letter is used the same number of times.',
          diff.length ? 'error' : same ? 'warn' : 'success',
        ),
        table(['Letter', 'First text', 'Second text', 'Match'], all.map((c) => [c.toUpperCase(), cx.get(c) ?? 0, cy.get(c) ?? 0, diff.includes(c) ? badge('No', 'bad') : badge('Yes', 'ok')])),
      );
    };
    run();
    return [grid2(h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'First word or phrase'), a), h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Second word or phrase'), b)), res];
  };
  const solve = () => {
    const res = h('div', { class: 'tk-col' });
    const inp = input({ value: 'listen', placeholder: 'Letters, e.g. listen', onInput: () => later() });
    const list = (arr: string[]) => h('div', { style: 'display:flex;flex-wrap:wrap;gap:6px;max-height:320px;overflow:auto' }, arr.map((w) => h('span', { class: 'tk-badge' }, w)));
    const run = () => {
      const w = lettersOnly(inp.value);
      if (!w) return setChildren(res, notice('Type some letters to unscramble.', 'info'));
      const have = counts(w);
      const fit = (x: string) => { for (const [c, n] of counts(x)) if ((have.get(c) ?? 0) < n) return false; return true; };
      const found = ANAGRAM_WORDS.filter(fit).sort((p, q) => q.length - p.length || p.localeCompare(q));
      const full = found.filter((x) => x.length === w.length && x !== w);
      const rest = found.filter((x) => x.length < w.length);
      const n = [...w].length;
      const total = [...have.values()].reduce((t, c) => t / factorial(c), factorial(n));
      const parts: Child[] = [
        sub(`Words that use every letter (${full.length})`),
        full.length ? list(full) : h('div', { class: 'tk-hint' }, 'None in the built-in list of common words. That does not prove no such word exists.'),
        rest.length ? sub(`Shorter words from these letters (${rest.length})`) : null,
        rest.length ? list(rest) : null,
        sub(`All letter arrangements (${Number.isFinite(total) ? fmt(Math.round(total)) : 'too many to count'})`),
      ];
      if (n > 8) parts.push(notice(`${n} letters give too many arrangements to list. Use 8 letters or fewer to see every one.`, 'info'));
      else {
        const p = permutations(w, 50000);
        parts.push(row(copyButton(() => p.join('\n'), 'Copy all'), downloadButton('Download', () => p.join('\n'), `${w}-arrangements.txt`)), textarea({ rows: 8, readonly: true, mono: true, value: p.join('  ') }));
      }
      setChildren(res, parts);
    };
    const later = debounce(run, 150);
    run();
    return [h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Your letters'), inp), res];
  };
  const t = tabs([{ id: 'solve', label: 'Unscramble letters' }, { id: 'compare', label: 'Check two phrases' }], { value: 'solve', onChange: (id) => setChildren(box, id === 'solve' ? solve() : compare()) });
  root.append(stack(t, panel(null, box)));
  setChildren(box, solve());
};

// ---------------------------------------------------------------- palindrome
function longestPalindrome(s: string[]): [number, number] {
  let best: [number, number] = [0, 0];
  for (let i = 0; i < s.length; i++)
    for (const w of [0, 1]) {
      let l = i;
      let r = i + w;
      while (l >= 0 && r < s.length && s[l] === s[r]) { l--; r++; }
      if (r - l - 1 > best[1] - best[0]) best = [l + 1, r];
    }
  return best;
}

// ---------------------------------------------------------------- syllables
/** Exceptions, grouped by syllable count. Plurals are looked up without the final s. */
const SYL = new Map<string, number>(
  ([
    [1, 'eye eyes fire hour our real clothes queue suave ache friend business:2 people:2 rhythm:2'],
    [2, 'science quiet lion giant liar being really something sometimes someone maybe goodbye wednesday every fluid ruin cruel fuel poem poet react chaos naive neon hundred sacred naked wicked rugged ragged crooked embed infrared:3 cafe acne resume persuade headache soldier cashier frontier client heroes marriage carriage evening theirs'],
    [3, 'area idea nuclear linear museum theatre theater koala oasis moreover recipe karate simile finale adobe coyote beloved parliament element implement:3 supplement:3 complement:3 increment decrement diary fiery hierarchy:4 deity cereal violet violence violin poetry create:2 creates:2 created creating creature:2 portfolio:4 stereo business:2 businesses together genuine diabetes:4'],
    [4, 'apostrophe catastrophe hyperbole epitome vigilante european february january society variety anxiety ceremony cooperate realistic reality territory'],
    [5, 'university cooperation cooperative appreciation refrigerator enthusiasm'],
  ] as [number, string][]).flatMap(([n, l]) => l.split(' ').map((w): [string, number] => { const [k, v] = w.split(':'); return [k, v ? Number(v) : n]; })),
);
SYL.set('cooperative', 4);
/** English syllable estimate: count vowel groups, drop silent e, then add the vowel pairs that are said separately. */
function syl(word: string): number {
  const raw = stripMarks(word.toLowerCase());
  const base = raw.replace(/['’]s$/, '');
  let w = base.replace(/[^a-z]/g, '');
  if (!w) return /\d/.test(word) ? 1 : 0;
  const known = SYL.get(w) ?? (/[^s]s$/.test(w) ? SYL.get(w.slice(0, -1)) : undefined);
  if (known) return known;
  let n = /[dst]n['’]t$/.test(raw) ? 1 : 0; // didn't, mustn't
  if (/(?:[iy]sm|thm)s?$/.test(w)) n++;
  w = w.replace(/^every/, 'evry');
  // Silent e inside compounds and before endings: some|thing, safe|ly, move|ment.
  w = w.replace(/^((?:s|h|wels)om|lif|tim|not|bas|fir|whit|hors|hous|stat|saf|fram|stor|cas|mor|ther|wher|sid|liv|wav|gam|nam|fac|spac|lik|wir|lin|mak|gat|pric|trad|shar)e(?=[bcdfghjklmnpqtvwz][a-z]|s[a-z]{2})/, '$1');
  w = w.replace(/([aeiouy](?:[^aeiouyl]|[^aeiouy](?=ely)|(?<=[aeiouy])l)|[^aeiouy][^aeiouyl])e(ly|ful|fully|less|lessly|ment|ments|ness|work|where|time|times|some|thing|lihood)$/, (m, c, x) => (/[aeiouy]/.test(w.slice(0, w.length - m.length + c.length)) ? c + x : m));
  // y as a consonant: yes, player, canyon. After l, r, h, c, b, d it is a vowel of its own: flyer.
  w = w.replace(/(^|[aeiounwtkmpsv])y(?=[aeou])/g, '$1j').replace(/([lrhcbd])y(?=[aeou])/g, '$1y-');
  if (/[aeiouy].*[gq]ue$/.test(w) && w !== 'argue') w = w.slice(0, -2); // league, unique
  else if (/[aeiouy].*[^aeiouy]e$/.test(w) && !/[^aeiouy](?:l|(?<=[tcb])r)e$/.test(w)) w = w.slice(0, -1);
  else if (/[aeiouy].*[^aeiouy]es$/.test(w) && !/(?:[sxzcg]|[cs]h|[^aeiouy]l|[tcb]r)es$/.test(w)) w = w.slice(0, -2) + 's';
  else if (/[aeiouy].*[^aeiouytd]ed$/.test(w) && !/[^aeiouylr]led$/.test(w)) w = w.slice(0, -2) + 'd';
  n += (w.match(/[aeiouy]+/g) ?? []).length;
  const split = [
    /[bdmprv]ia(?!ge)/, /[ct]iat/, /lia(?:bl|nc|bil)/, /nial/, /[aeiou]?[^aeiouclnstgxq]io(?!u?rs?$)/, /[pr]rior|[^aeiou][ea]rior|lio$/,
    /iu[ms]|triu/, /iet/, /[^aeiouctsg]ien[tc]/, /[^aeiouy]i(?:er|est)$/, /[^gqs]ua(?!r[dt]|ge)|sual/, /[^gq]u(?:el|en[tcz])/, /uous|uity|tuit/,
    /[^aeiougyp]eo(?!p[la])|^geo/, /eum$/, /creat|^react|^reapp|^rearr|theat|(?:are|ide|ore)a[ln]?s?$|ereal/, /poe[mt]/, /ao/, /aic/, /[aeiouy]ing(?:s|ly)?$/, /^coop(?!s?$|ed$)|^coord|^zool/, /^re(?:us|uni|open|org|or|en|el|ev|in[^sd])[a-z]{2}/,
  ];
  for (const re of split) if (re.test(w)) n++;
  return Math.max(1, n);
}

// ---------------------------------------------------------------- readability
/** The published formulas, using this file's sentence splitter and syllable counter so every figure on the page agrees. */
function readability(t: string) {
  const ws = words(t);
  const spans = sentenceSpans(t);
  const nw = Math.max(1, ws.length);
  const ns = Math.max(1, spans.length);
  let syll = 0;
  let complex = 0;
  let chars = 0;
  for (const s of spans)
    words(s.text).forEach((w, i) => {
      const n = syl(w);
      syll += n;
      // Names (capitals inside a sentence) are not counted as hard words.
      if (n >= 3 && (i === 0 || !/^\p{Lu}/u.test(w))) complex++;
      chars += w.replace(/[^\p{L}\p{N}]/gu, '').length;
    });
  return {
    words: ws.length,
    chars,
    fleschEase: 206.835 - 1.015 * (nw / ns) - 84.6 * (syll / nw),
    fkGrade: 0.39 * (nw / ns) + 11.8 * (syll / nw) - 15.59,
    gunningFog: 0.4 * (nw / ns + 100 * (complex / nw)),
    smog: 1.043 * Math.sqrt(complex * (30 / ns)) + 3.1291,
    colemanLiau: 0.0588 * ((chars / nw) * 100) - 0.296 * ((ns / nw) * 100) - 15.8,
    ari: 4.71 * (chars / nw) + 0.5 * (nw / ns) - 21.43,
  };
}

// ---------------------------------------------------------------- passive voice
const BE = "(?:am|is|are|was|were|be|been|being|isn['’]t|aren['’]t|wasn['’]t|weren['’]t|get|gets|got|gotten|getting|(?<=\\b(?:it|he|she|that|there|who))['’]s|['’]re)";
const PASSIVE_RE = new RegExp(`(?:\\b|(?=['’]))${BE}\\s+(?:(?:not|also|always|never|often|usually|now|then|still|already|just|being|been|\\w+ly)\\s+){0,2}([a-z]+)\\b(\\s+by\\b)?`, 'gi');
function passives(t: string): { start: number; end: number; text: string; by: boolean }[] {
  const out: { start: number; end: number; text: string; by: boolean }[] = [];
  for (const m of t.matchAll(PASSIVE_RE)) {
    const w = m[1].toLowerCase();
    const reg = /[a-z]{2,}ed$/.test(w) && !NOT_PARTICIPLES.has(w);
    if (!reg && !IRREGULAR.has(w)) continue;
    out.push({ start: m.index!, end: m.index! + m[0].length, text: m[0].replace(/\s+/g, ' '), by: !!m[2] });
  }
  return out;
}

// ---------------------------------------------------------------- brackets
const PAIRS: Record<string, string> = { '(': ')', '[': ']', '{': '}', '<': '>', '“': '”', '«': '»', '「': '」', '【': '】' };

// ---------------------------------------------------------------- invisible characters
const HIDDEN: Record<number, string> = {
  0x00a0: 'No-break space', 0x00ad: 'Soft hyphen', 0x034f: 'Combining grapheme joiner', 0x061c: 'Arabic letter mark', 0x115f: 'Hangul choseong filler', 0x1160: 'Hangul jungseong filler', 0x1680: 'Ogham space mark', 0x17b4: 'Khmer vowel inherent AQ', 0x17b5: 'Khmer vowel inherent AA', 0x180e: 'Mongolian vowel separator',
  0x2000: 'En quad', 0x2001: 'Em quad', 0x2002: 'En space', 0x2003: 'Em space', 0x2004: 'Three-per-em space', 0x2005: 'Four-per-em space', 0x2006: 'Six-per-em space', 0x2007: 'Figure space', 0x2008: 'Punctuation space', 0x2009: 'Thin space', 0x200a: 'Hair space',
  0x200b: 'Zero width space', 0x200c: 'Zero width non-joiner', 0x200d: 'Zero width joiner', 0x200e: 'Left-to-right mark', 0x200f: 'Right-to-left mark', 0x2028: 'Line separator', 0x2029: 'Paragraph separator',
  0x202a: 'Left-to-right embedding', 0x202b: 'Right-to-left embedding', 0x202c: 'Pop directional formatting', 0x202d: 'Left-to-right override', 0x202e: 'Right-to-left override', 0x202f: 'Narrow no-break space', 0x205f: 'Medium mathematical space',
  0x2060: 'Word joiner', 0x2061: 'Function application', 0x2062: 'Invisible times', 0x2063: 'Invisible separator', 0x2064: 'Invisible plus', 0x2066: 'Left-to-right isolate', 0x2067: 'Right-to-left isolate', 0x2068: 'First strong isolate', 0x2069: 'Pop directional isolate', 0x2800: 'Braille pattern blank', 0x3000: 'Ideographic space', 0x3164: 'Hangul filler', 0xfeff: 'Zero width no-break space (BOM)', 0xffa0: 'Halfwidth Hangul filler', 0xfffc: 'Object replacement character',
};
const isSpaceLike = (c: number) => c === 0xa0 || c === 0x1680 || (c >= 0x2000 && c <= 0x200a) || c === 0x202f || c === 0x205f || c === 0x3000;
function hiddenName(c: number): string | null {
  if (HIDDEN[c]) return HIDDEN[c];
  if ((c < 32 && c !== 9 && c !== 10 && c !== 13) || (c >= 0x7f && c <= 0x9f)) return 'Control character';
  if (c >= 0xe0000 && c <= 0xe007f) return 'Tag character';
  if ((c >= 0xfe00 && c <= 0xfe0e) || (c >= 0xe0100 && c <= 0xe01ef)) return 'Variation selector';
  return null;
}
interface Hidden { index: number; cp: number; name: string }
function findHidden(t: string, o: any): Hidden[] {
  const out: Hidden[] = [];
  const keepFlags = [...t.matchAll(/\u{1F3F4}[\u{E0020}-\u{E007F}]+/gu)].map((m) => [m.index!, m.index! + m[0].length]);
  let i = 0;
  for (const ch of t) {
    const cp = ch.codePointAt(0)!;
    const name = hiddenName(cp);
    const at = i;
    i += ch.length;
    if (!name) continue;
    if (o.scripts && (cp === 0x200d || cp === 0x200c)) {
      const before = [...t.slice(Math.max(0, at - 4), at)].pop() ?? '';
      const prev = before === '\ufe0f' ? '\u{1F3F3}' : before;
      const next = String.fromCodePoint(t.codePointAt(i) ?? 32);
      if (/\p{Extended_Pictographic}|\p{Emoji_Modifier}/u.test(prev) && /\p{Extended_Pictographic}/u.test(next)) continue;
      if (/[\u0600-\u0dff\u0e00-\u109f\u1780-\u18af]/.test(prev)) continue; // needed for Indic, Persian and similar scripts
    }
    if (o.scripts && keepFlags.some(([a, b]) => at >= a && at < b)) continue;
    if (!o.nbsp && cp === 0xa0) continue;
    out.push({ index: at, cp, name });
  }
  return out;
}

// ---------------------------------------------------------------- compare statistics
function textStats(t: string): [string, number, number][] {
  const w = words(t);
  const s = sentenceSpans(t).length;
  const r = readability(t);
  const u = new Set(w.map((x) => x.toLowerCase())).size;
  const has = w.length > 0;
  return [
    ['Words', w.length, 0],
    ['Characters', graphemes(t), 0],
    ['Characters without spaces', graphemes(t.replace(/\s/g, '')), 0],
    ['Sentences', s, 0],
    ['Paragraphs', paragraphs(t).length, 0],
    ['Unique words', u, 0],
    ['Vocabulary variety (%)', has ? (u / w.length) * 100 : 0, 1],
    ['Words per sentence', s ? w.length / s : 0, 1],
    ['Letters per word', has ? r.chars / w.length : 0, 2],
    ['Flesch reading ease', has ? r.fleschEase : 0, 1],
    ['Flesch-Kincaid grade', has ? r.fkGrade : 0, 1],
    ['Reading time (minutes at 230 wpm)', w.length / 230, 1],
  ];
}
const compareStats: ToolMount = (root) => {
  const later = debounce(() => run(), 150);
  const a = textarea({ rows: 9, onInput: later, value: 'Our app helps you manage your money. You can track every payment, set a budget and see where your cash goes each month. It is free to start.' });
  const b = textarea({ rows: 9, onInput: later, value: 'Leveraging sophisticated analytical methodologies, our comprehensive application facilitates the optimisation of personal financial management, incorporating granular expenditure tracking.' });
  const box = h('div', { class: 'tk-col' });
  function run() {
    const A = textStats(a.value);
    const B = textStats(b.value);
    if (!A[0][1] && !B[0][1]) return setChildren(box, notice('Paste text into both boxes to compare them.', 'info'));
    const fa = counts2(words(a.value));
    const fb = counts2(words(b.value));
    const keys = new Set([...fa.keys(), ...fb.keys()]);
    let dot = 0, na = 0, nb = 0, shared = 0;
    for (const k of keys) {
      const x = fa.get(k) ?? 0;
      const y = fb.get(k) ?? 0;
      dot += x * y; na += x * x; nb += y * y;
      if (x && y) shared++;
    }
    const cos = na && nb ? (dot / Math.sqrt(na * nb)) * 100 : 0;
    const rows = A.map(([k, x, d], i) => {
      const y = B[i][1];
      const diff = Number((y - x).toFixed(d)) || 0;
      return [k, fmt(x, d), fmt(y, d), `${diff > 0 ? '+' : ''}${fmt(diff, d)}`, x ? `${diff > 0 ? '+' : ''}${fmt((diff / Math.abs(x)) * 100, 0)}%` : '—'];
    });
    const only = (p: Map<string, number>, q: Map<string, number>) => [...p].filter(([k]) => !q.has(k) && !STOP_WORDS.has(k) && k.length > 2).sort((x, y) => y[1] - x[1]).slice(0, 15).map(([k, n]) => (n > 1 ? `${k} (${n})` : k)).join(', ') || '—';
    setChildren(
      box,
      statGrid([
        { label: 'Word-use similarity', value: pct(cos, 0), hint: 'Cosine similarity of word counts', big: true },
        { label: 'Shared vocabulary', value: pct(keys.size ? (shared / keys.size) * 100 : 0, 0), hint: `${shared} word${shared === 1 ? ' appears' : 's appear'} in both` },
        { label: 'Text A', value: A[0][1] ? easeLabel(A[9][1]) : 'Empty' },
        { label: 'Text B', value: B[0][1] ? easeLabel(B[9][1]) : 'Empty' },
      ]),
      row(downloadButton('CSV', () => csv([['Measure', 'Text A', 'Text B', 'Difference', 'Change'], ...rows]), 'text-comparison.csv', 'text/csv')),
      table(['Measure', 'Text A', 'Text B', 'Difference (B − A)', 'Change'], rows),
      table(['Top words only in A', 'Top words only in B'], [[only(fa, fb), only(fb, fa)]]),
    );
  }
  root.append(stack(grid2(panel('Text A', a), panel('Text B', b)), panel('Comparison', box)));
  run();
};
function counts2(ws: string[]) {
  const m = new Map<string, number>();
  for (const w of ws) m.set(w.toLowerCase(), (m.get(w.toLowerCase()) ?? 0) + 1);
  return m;
}

// ---------------------------------------------------------------- headline
let measureCtx: CanvasRenderingContext2D | null = null;
function serpWidth(t: string): number {
  measureCtx ??= document.createElement('canvas').getContext('2d');
  if (!measureCtx) return NaN;
  measureCtx.font = '20px Arial, sans-serif';
  return measureCtx.measureText(t).width;
}
interface Check { name: string; ok: 1 | 0.5 | 0; weight: number; msg: string }
function headlineChecks(t: string): Check[] {
  const w = words(t);
  const chars = [...t].length;
  const lw = w.map((x) => x.toLowerCase());
  const px = serpWidth(t);
  const power = lw.filter((x) => POWER_WORDS.has(x));
  const caps = w.filter((x) => x.length > 3 && x === x.toUpperCase() && /[A-Z]/.test(x));
  const bait = /you won['’]?t believe|what happened next|shock(?:ed|ing)|this one (?:weird )?trick|doctors hate|blow your mind|number \d+ will|gone wrong/i.exec(t);
  const long = lw.filter((x) => syl(x) >= 4);
  const front = lw.slice(0, 3).filter((x) => !STOP_WORDS.has(x)).length;
  const c: Check[] = [];
  c.push({ name: 'Length in characters', weight: 3, ok: chars >= 35 && chars <= 65 ? 1 : chars >= 20 && chars <= 80 ? 0.5 : 0, msg: `${chars} characters. 35 to 65 is a comfortable range for most places.` });
  if (Number.isFinite(px)) c.push({ name: 'Fits a search result', weight: 2, ok: px <= 580 ? 1 : px <= 640 ? 0.5 : 0, msg: `About ${Math.round(px)} px wide. Google usually cuts desktop titles at around 580 to 600 px.` });
  c.push({ name: 'Number of words', weight: 2, ok: w.length >= 5 && w.length <= 12 ? 1 : w.length >= 3 && w.length <= 16 ? 0.5 : 0, msg: `${w.length} words. Aim for 5 to 12.` });
  c.push({ name: 'Specific number', weight: 1, ok: /\d/.test(t) ? 1 : 0.5, msg: /\d/.test(t) ? 'Contains a number, which makes the promise concrete.' : 'No number. Optional, but useful for lists and results.' });
  c.push({ name: 'Clear reader benefit', weight: 2, ok: /^(?:how|why|what|when|where|which|who)\b|\b(?:how to|guide|tips|ways|ideas|steps|reasons|checklist|examples|mistakes|template|explained)\b/i.test(t) || /\byou(?:r)?\b/i.test(t) ? 1 : 0.5, msg: 'Looks for a question word, "your", or a format such as guide, tips, steps or examples.' });
  c.push({ name: 'Strong wording', weight: 1, ok: power.length ? 1 : 0.5, msg: power.length ? `Found: ${[...new Set(power)].join(', ')}.` : 'No vivid word found (such as simple, proven, free, mistake). Add one only if it is true.' });
  c.push({ name: 'Topic near the start', weight: 1, ok: front >= 1 ? 1 : 0, msg: front ? 'A meaningful word appears in the first three words.' : 'The first three words are all filler. Move the topic forward.' });
  c.push({ name: 'Simple words', weight: 1, ok: long.length === 0 ? 1 : long.length === 1 ? 0.5 : 0, msg: long.length ? `Long words: ${long.join(', ')}.` : 'No very long words.' });
  c.push({ name: 'No shouting', weight: 1, ok: (caps.length > 1 && caps.length >= w.length / 3) || /!{2,}|\?{2,}/.test(t) ? 0 : 1, msg: caps.length ? `Words in capitals: ${caps.join(', ')}.` : /!{2,}|\?{2,}/.test(t) ? 'Repeated ! or ? marks.' : 'No all-caps words or repeated punctuation.' });
  c.push({ name: 'No clickbait phrase', weight: 2, ok: bait ? 0 : 1, msg: bait ? `"${bait[0]}" tends to hurt trust.` : 'No common clickbait phrase found.' });
  c.push({ name: 'No full stop at the end', weight: 1, ok: /[^.]\.$/.test(t) ? 0.5 : 1, msg: /[^.]\.$/.test(t) ? 'Headlines normally drop the final full stop.' : 'Good.' });
  return c;
}
const scoreOf = (c: Check[]) => Math.round((c.reduce((s, x) => s + x.ok * x.weight, 0) / c.reduce((s, x) => s + x.weight, 0)) * 100);

// ---------------------------------------------------------------- exports
const EN_FREQ: Record<string, number> = { a: 8.17, b: 1.49, c: 2.78, d: 4.25, e: 12.7, f: 2.23, g: 2.02, h: 6.09, i: 6.97, j: 0.15, k: 0.77, l: 4.03, m: 2.41, n: 6.75, o: 7.51, p: 1.93, q: 0.1, r: 5.99, s: 6.33, t: 9.06, u: 2.76, v: 0.98, w: 2.36, x: 0.15, y: 1.97, z: 0.07 };
const SMALL = new Set('a an and the of for to in on at by with or from as is'.split(' '));

export default tools({
  'anagram-solver': anagram,

  'palindrome-checker': checkTool({
    sample: 'A man, a plan, a canal: Panama\nlevel\nTuloza\nNever odd or even\n12321',
    options: [
      { key: 'ignore', label: 'Ignore spaces, punctuation and capitals', type: 'checkbox', default: true },
      { key: 'whole', label: 'Treat all lines as one text', type: 'checkbox' },
    ],
    render: (t, o) => {
      const norm = (s: string) => (o.ignore ? lettersOnly(s) : s);
      const items = (o.whole ? [t.replace(/\s*\n\s*/g, ' ')] : linesOf(t)).filter((l) => l.trim()).slice(0, 500);
      const rows = items.map((l) => {
        const c = [...norm(l)];
        const ok = c.length > 0 && c.every((x, i) => x === c[c.length - 1 - i]);
        const short = c.slice(0, 3000);
        const [s, e] = longestPalindrome(short);
        const mis = ok ? -1 : c.findIndex((x, i) => x !== c[c.length - 1 - i]);
        return { l, ok, best: short.slice(s, e).join(''), why: ok ? `${c.length} characters` : c.length ? `"${c[mis]}" does not match "${c[c.length - 1 - mis]}" (position ${mis + 1} from each end)` : 'No letters or digits' };
      });
      const wordsFound = [...new Set(words(t).map((w) => lettersOnly(w)).filter((w) => [...w].length > 2 && w === [...w].reverse().join('')))];
      return [
        rows.length === 1 ? notice(rows[0].ok ? 'Yes, this is a palindrome. It reads the same in both directions.' : `Not a palindrome: ${rows[0].why}.`, rows[0].ok ? 'success' : 'error') : statGrid([{ label: 'Palindromes', value: `${rows.filter((r) => r.ok).length} of ${rows.length}`, big: true }]),
        table(['Text', 'Palindrome?', 'Detail', 'Longest palindrome inside'], rows.map((r) => [r.l.length > 120 ? r.l.slice(0, 120) + '…' : r.l, badge(r.ok ? 'Yes' : 'No', r.ok ? 'ok' : 'bad'), r.why, r.best.length > 1 ? (r.best.length > 60 ? r.best.slice(0, 60) + '…' : r.best) : '—'])),
        wordsFound.length ? h('div', { class: 'tk-hint' }, `Palindrome words in the text: ${wordsFound.slice(0, 50).join(', ')}`) : null,
      ];
    },
  }),

  'vowel-counter': checkTool({
    sample: 'The quick brown fox jumps over the lazy dog.\nEducation is the key to every door.',
    options: [{ key: 'y', label: 'Count Y as a vowel', type: 'checkbox' }],
    render: (t, o) => {
      const s = stripMarks(t.toLowerCase());
      const V = o.y ? 'aeiouy' : 'aeiou';
      const lat = [...s].filter((c) => c >= 'a' && c <= 'z');
      const v = lat.filter((c) => V.includes(c)).length;
      const marks: Mark[] = [];
      for (const m of t.slice(0, 20000).matchAll(o.y ? /[aeiouyà-æè-ïò-öù-ýÿ]+/gi : /[aeiouà-æè-ïò-öù-ü]+/gi)) marks.push({ start: m.index!, end: m.index! + m[0].length, kind: 'accent' });
      return [
        statGrid([{ label: 'Vowels', value: fmt(v), big: true }, { label: 'Consonants', value: fmt(lat.length - v) }, { label: 'Vowel share', value: lat.length ? pct((v / lat.length) * 100, 1) : '—' }, { label: 'Letters', value: fmt(lat.length) }]),
        ...[...V].map((c) => { const n = lat.filter((x) => x === c).length; return bar(c.toUpperCase(), v ? n / v : 0, `${fmt(n)} (${v ? fmt((n / v) * 100, 1) : 0}%)`); }),
        sub('Vowels highlighted'),
        highlight(t.slice(0, 20000), marks),
        h('div', { class: 'tk-hint' }, 'Counts the Latin alphabet (accents included, é counts as e). Other scripts such as Devanagari are not counted.'),
      ];
    },
  }),

  'syllable-counter': checkTool({
    sample: 'An old silent pond\nA frog jumps into the pond\nSplash! Silence again',
    render: (t) => {
      const ls = linesOf(t).filter((l) => l.trim());
      const per = ls.map((l) => words(l).map((w) => [w, syl(w)] as [string, number]));
      const all = per.flat();
      const total = all.reduce((s, x) => s + x[1], 0);
      const by = per.map((p) => p.reduce((s, x) => s + x[1], 0));
      const haiku = by.length === 3 ? (by.join('-') === '5-7-5' ? notice('This matches the 5-7-5 haiku pattern.', 'success') : notice(`Three lines with ${by.join('-')} syllables. A classic haiku is 5-7-5.`, 'info')) : null;
      const poly = [...new Set(all.filter((x) => x[1] >= 4).map((x) => x[0].toLowerCase()))].slice(0, 30);
      return [
        statGrid([{ label: 'Syllables', value: fmt(total), big: true }, { label: 'Words', value: fmt(all.length) }, { label: 'Per word', value: all.length ? fmt(total / all.length, 2) : '—' }, { label: 'One-syllable words', value: fmt(all.filter((x) => x[1] === 1).length) }]),
        haiku,
        table(['Line', 'Syllables', 'By word'], per.slice(0, 300).map((p, i) => [i + 1, by[i], p.slice(0, 80).map(([w, n]) => `${w} ${n}`).join(' · ')])),
        poly.length ? h('div', { class: 'tk-hint' }, `Words with 4 or more syllables: ${poly.join(', ')}`) : null,
        h('div', { class: 'tk-hint' }, 'English estimate based on spelling rules plus a list of exceptions. Expect an occasional word to be off by one.'),
      ];
    },
  }),

  'letter-frequency': checkTool({
    sample: 'It was the best of times, it was the worst of times, it was the age of wisdom, it was the age of foolishness.',
    options: [
      { key: 'set', label: 'Count', type: 'select', options: [{ value: 'letters', label: 'Letters only' }, { value: 'alnum', label: 'Letters and digits' }, { value: 'all', label: 'Every character' }] },
      { key: 'cs', label: 'Treat A and a as different', type: 'checkbox' },
      { key: 'sort', label: 'Sort by', type: 'segmented', options: [{ value: 'freq', label: 'Count' }, { value: 'az', label: 'A–Z' }] },
      { key: 'en', label: 'Compare with typical English', type: 'checkbox', default: true },
    ],
    render: (t, o) => {
      const s = [...(o.cs ? t : t.toLowerCase())].filter((c) => (o.set === 'letters' ? /\p{L}/u.test(c) : o.set === 'alnum' ? /[\p{L}\p{N}]/u.test(c) : true));
      if (!s.length) throw new Error('No matching characters in this text.');
      const m = [...counts(s.join(''))];
      m.sort((a, b) => (o.sort === 'az' ? a[0].localeCompare(b[0]) : b[1] - a[1] || a[0].localeCompare(b[0])));
      const max = Math.max(...m.map((x) => x[1]));
      const n = s.length;
      const ic = n > 1 ? m.reduce((x, [, c]) => x + c * (c - 1), 0) / (n * (n - 1)) : NaN;
      const name = (c: string) => (c === ' ' ? 'Space' : c === '\n' ? 'Line break' : c === '\t' ? 'Tab' : c);
      const rows = m.map(([c, k]) => [name(c), k, Number(((k / n) * 100).toFixed(2))] as (string | number)[]);
      const missing = [...'abcdefghijklmnopqrstuvwxyz'].filter((c) => !s.some((x) => x.toLowerCase() === c));
      return [
        statGrid([{ label: 'Characters counted', value: fmt(n) }, { label: 'Different', value: m.length }, { label: 'Most common', value: name([...m].sort((a, b) => b[1] - a[1])[0][0]) }, { label: 'Index of coincidence', value: fmt(ic, 4), hint: 'English text is close to 0.066' }]),
        row(downloadButton('CSV', () => csv([['Character', 'Count', 'Percent'], ...rows]), 'letter-frequency.csv', 'text/csv')),
        h('div', { class: 'tk-col', style: 'gap:7px;max-height:520px;overflow:auto' }, m.slice(0, 300).map(([c, k]) => { const e = EN_FREQ[c.toLowerCase()]; return bar(name(c), k / max, `${fmt(k)} · ${fmt((k / n) * 100, 1)}%${o.en && e !== undefined && !o.cs ? ` (typical ${fmt(e, 1)}%)` : ''}`); })),
        h('div', { class: 'tk-hint' }, missing.length ? `Letters A–Z not used: ${missing.join(' ').toUpperCase()}` : 'This text is a pangram: it uses every letter from A to Z.'),
      ];
    },
  }),

  'acronym-generator': textTool({
    initial: 'Portable Document Format\nas soon as possible\nIndian Institute of Technology\nself-contained underwater breathing apparatus',
    placeholder: 'One phrase per line',
    options: [
      { key: 'skip', label: 'Skip small words (of, the, and)', type: 'checkbox', default: false },
      { key: 'hyph', label: 'Count hyphenated parts as words', type: 'checkbox', default: true },
      { key: 'case', label: 'Letters', type: 'select', options: [{ value: 'upper', label: 'CAPITALS' }, { value: 'title', label: 'Capitalized' }, { value: 'lower', label: 'lowercase' }, { value: 'mixed', label: 'As written' }] },
      { key: 'dots', label: 'Separator', type: 'select', options: [{ value: '', label: 'None (PDF)' }, { value: '.', label: 'Dots (P.D.F.)' }, { value: '-', label: 'Dashes (P-D-F)' }] },
      { key: 'len', label: 'Letters per word', type: 'range', min: 1, max: 3, default: 1 },
      { key: 'full', label: 'Show the full phrase', type: 'checkbox', default: true },
    ],
    transform: (s, o) =>
      linesOf(s)
        .map((l) => {
          if (!l.trim()) return '';
          let w: string[] = (o.hyph ? l.replace(/[-–/]/g, ' ') : l).match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’-]*/gu) ?? [];
          if (o.skip) { const k = w.filter((x) => !SMALL.has(x.toLowerCase())); if (k.length) w = k; }
          const parts = w.map((x) => (/^\d+$/.test(x) ? x : [...x].slice(0, o.len).join('')));
          let a = parts.join(o.dots) + (o.dots === '.' && parts.length ? '.' : '');
          a = o.case === 'upper' ? a.toUpperCase() : o.case === 'lower' ? a.toLowerCase() : o.case === 'title' ? a.charAt(0).toUpperCase() + a.slice(1).toLowerCase() : a;
          return o.full ? `${a} (${l.trim()})` : a;
        })
        .join('\n'),
    downloadName: 'acronyms.txt',
  }),

  'passive-voice-checker': checkTool({
    sample: 'The report was written by the finance team. Mistakes were made, and the budget was not approved. We will send a new version on Monday. Your order has been shipped.',
    render: (t) => {
      const p = passives(t);
      const s = sentenceSpans(t);
      const hit = s.filter((x) => p.some((m) => m.start >= x.start && m.start < x.end));
      const share = s.length ? (hit.length / s.length) * 100 : 0;
      return [
        statGrid([{ label: 'Likely passive phrases', value: p.length, big: true }, { label: 'Sentences affected', value: `${hit.length} of ${s.length}` }, { label: 'Share', value: pct(share, 0), hint: 'Many style guides suggest staying under about 10%' }]),
        highlight(t, p.map((m) => ({ start: m.start, end: m.end, kind: 'warning', title: m.by ? 'Passive with "by": name the doer first' : 'Possible passive voice' }))),
        p.length ? table(['Phrase', 'Hint'], p.slice(0, 200).map((m) => [m.text, m.by ? 'The doer follows "by". Make it the subject: "The team wrote the report."' : 'Ask who did it, then start the sentence with that person or thing.'])) : notice('No passive voice found.', 'success'),
        notice('This is a pattern match (a form of "be" or "get" followed by a past participle), not a full grammar check. It can miss cases and it flags some adjectives, such as "is interested". Passive voice is also perfectly correct when the doer is unknown or unimportant.', 'info'),
      ];
    },
  }),

  'readability-checker': checkTool({
    sample: 'Good writing is clear. Short sentences help readers follow an idea without getting lost. However, organisations frequently communicate through unnecessarily complicated documentation, which considerably diminishes comprehension among people who are unfamiliar with the terminology. Pick the simple word. Cut what you do not need.',
    rows: 9,
    options: [
      { key: 'aud', label: 'Target reader', type: 'select', options: [{ value: '8', label: 'General public (grade 8)' }, { value: '6', label: 'Easy reading (grade 6)' }, { value: '10', label: 'High school (grade 10)' }, { value: '13', label: 'College (grade 13)' }] },
      { key: 'long', label: 'A sentence is long above', type: 'range', min: 12, max: 40, default: 22, unit: ' words' },
    ],
    render: (t, o) => {
      const r = readability(t);
      if (r.words < 1) throw new Error('No words found in this text.');
      const g = [r.fkGrade, r.gunningFog, r.smog, r.colemanLiau, r.ari].map((x) => Math.max(0, x));
      const avg = g.reduce((a, b) => a + b, 0) / g.length;
      const target = Number(o.aud);
      const sp = sentenceSpans(t);
      const marks: Mark[] = sp.filter((s) => words(s.text).length > o.long).map((s) => ({ start: s.start, end: s.end, kind: words(s.text).length > o.long * 1.5 ? 'danger' : 'warning', title: `${words(s.text).length} words` }));
      const hard = [...counts2(words(t).filter((w) => syl(w) >= 4 || (syl(w) === 3 && w.length > 9)))].sort((a, b) => b[1] - a[1]).slice(0, 25);
      return [
        statGrid([{ label: 'Average grade level', value: fmt(avg, 1), big: true, hint: 'US school grade' }, { label: 'Flesch reading ease', value: fmt(r.fleschEase, 1), hint: easeLabel(r.fleschEase) }, { label: 'Words per sentence', value: fmt(r.words / Math.max(1, sp.length), 1) }, { label: 'Reading time', value: fmtTime(r.words / 230) }]),
        notice(avg <= target + 0.5 ? `Suitable for your target of grade ${target}.` : `About ${fmt(avg - target, 1)} grades above your target. Shorten the highlighted sentences and replace some of the long words below.`, avg <= target + 0.5 ? 'success' : 'warn'),
        r.words < 100 ? h('div', { class: 'tk-hint' }, 'These formulas are designed for 100 words or more, so treat scores for short text as a rough guide.') : null,
        table(['Formula', 'Score', 'What it looks at'], [
          ['Flesch reading ease', fmt(r.fleschEase, 1), 'Higher is easier. 60 to 70 is plain English.'],
          ['Flesch-Kincaid grade', fmt(r.fkGrade, 1), 'Sentence length and syllables per word'],
          ['Gunning fog', fmt(r.gunningFog, 1), 'Sentence length and words of 3+ syllables'],
          ['SMOG', fmt(r.smog, 1), 'Words of 3+ syllables; often used for health texts'],
          ['Coleman-Liau', fmt(r.colemanLiau, 1), 'Letters per word, no syllable guessing'],
          ['Automated readability index', fmt(r.ari, 1), 'Letters per word and sentence length'],
        ]),
        sub(`Long sentences (${marks.length})`),
        highlight(t, marks),
        hard.length ? h('div', null, sub('Long words to reconsider'), h('div', { style: 'display:flex;flex-wrap:wrap;gap:6px;margin-top:8px' }, hard.map(([w, n]) => badge(n > 1 ? `${w} × ${n}` : w, 'warn')))) : null,
        h('div', { class: 'tk-hint' }, 'The formulas are made for English text.'),
      ];
    },
  }),

  'cliche-checker': checkTool({
    sample: 'At the end of the day, we need to think outside the box and give 110 percent. Let us touch base next week and pick the low-hanging fruit before we take it to the next level.',
    render: (t) => {
      const found: (Mark & { text: string; tip: string })[] = [];
      for (const [re, tip] of CLICHES) for (const m of t.matchAll(re)) found.push({ start: m.index!, end: m.index! + m[0].length, kind: 'warning', title: tip, text: m[0].replace(/\s+/g, ' '), tip });
      found.sort((a, b) => a.start - b.start || b.end - a.end);
      const list = found.filter((f, i) => !found.slice(0, i).some((p) => p.end > f.start));
      const n = words(t).length;
      return [
        statGrid([{ label: 'Clichés found', value: list.length, big: true }, { label: 'Per 100 words', value: n ? fmt((list.length / n) * 100, 1) : '—' }, { label: 'Phrases checked', value: CLICHES.length }]),
        highlight(t, list),
        list.length ? table(['Phrase', 'Try instead'], list.map((f) => [f.text, f.tip])) : notice('No phrase from the built-in list was found.', 'success'),
        h('div', { class: 'tk-hint' }, 'Compares your text with a fixed list of worn-out English phrases and office jargon. Literal uses, such as an actual box, are flagged too.'),
      ];
    },
  }),

  'sentence-splitter': textTool({
    initial: 'Dr. Mehta arrived at 9.30 a.m. on Monday. She said, "Is everyone ready?" The meeting cost Rs. 1.5 lakh... which was too much! What happened next? See e.g. page 4.',
    options: [
      { key: 'out', label: 'Between sentences', type: 'select', options: [{ value: '\n', label: 'New line' }, { value: '\n\n', label: 'Blank line' }] },
      { key: 'num', label: 'Number them', type: 'checkbox' },
      { key: 'len', label: 'Show the word count', type: 'checkbox' },
      { key: 'para', label: 'Keep paragraph gaps', type: 'checkbox' },
    ],
    transform: (s, o) => {
      let n = 0;
      const one = (t: string) => sentenceSpans(t).map((x) => { n++; const c = x.text.replace(/\s+/g, ' '); return `${o.num ? n + '. ' : ''}${c}${o.len ? ` (${words(c).length})` : ''}`; }).join(o.out);
      return o.para ? s.split(/\n[ \t]*\n+/).map(one).filter(Boolean).join('\n\n\n'.slice(o.out.length === 2 ? 0 : 1)) : one(s);
    },
    stats: (i) => {
      const l = sentenceSpans(i).map((x) => words(x.text).length);
      return [{ label: 'Sentences', value: l.length }, { label: 'Average words', value: l.length ? fmt(l.reduce((a, b) => a + b, 0) / l.length, 1) : '—' }, { label: 'Longest', value: l.length ? `${Math.max(...l)} words` : '—' }];
    },
    downloadName: 'sentences.txt',
  }),

  'headline-analyzer': checkTool({
    sample: '7 Simple Ways to Save Money on Your Next Trip',
    rows: 3,
    inputLabel: 'Headline (one per line to compare several)',
    render: (t) => {
      const list = linesOf(t).map((x) => x.trim()).filter(Boolean).slice(0, 20).map((x) => { const c = headlineChecks(x); return { x, c, score: scoreOf(c) }; });
      const best = [...list].sort((a, b) => b.score - a.score)[0];
      return [
        list.length > 1 ? table(['Headline', 'Score', 'Characters'], [...list].sort((a, b) => b.score - a.score).map((l) => [l.x, l.score, [...l.x].length])) : null,
        sub(best.x),
        statGrid([{ label: 'Checks score', value: `${best.score}/100`, big: true }, { label: 'Characters', value: [...best.x].length }, { label: 'Words', value: words(best.x).length }]),
        table(['Check', 'Result', 'Detail', 'Weight'], best.c.map((c) => [c.name, badge(c.ok === 1 ? 'Pass' : c.ok ? 'Could improve' : 'Fix', c.ok === 1 ? 'ok' : c.ok ? 'warn' : 'bad'), c.msg, c.weight])),
        h('div', { class: 'tk-hint' }, 'Score = points earned ÷ total weight. A pass earns the full weight, "could improve" earns half. These are writing rules of thumb, not a prediction of clicks.'),
      ];
    },
  }),

  'bracket-pairs-checker': checkTool({
    sample: 'function add(a, b) {\n  const list = [a, b;\n  return list.reduce((x, y) => (x + y), 0);\n}}',
    mono: true,
    inputLabel: 'Code or text',
    options: [
      { key: 'strings', label: 'Ignore brackets inside "quotes" and comments', type: 'checkbox', default: true },
      { key: 'angle', label: 'Check < > too', type: 'checkbox' },
      { key: 'quotes', label: 'Check “ ” and « » too', type: 'checkbox' },
    ],
    render: (t, o) => {
      const open: Record<string, string> = {};
      for (const [a, b] of Object.entries(PAIRS)) {
        if (a === '<' && !o.angle) continue;
        if ('“«「【'.includes(a) && !o.quotes) continue;
        open[a] = b;
      }
      const close = Object.fromEntries(Object.entries(open).map(([a, b]) => [b, a]));
      const skip: [number, number][] = [];
      if (o.strings) for (const m of t.matchAll(/"(?:\\.|[^"\\\n])*"|(?<![\w])'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`|\/\*[\s\S]*?\*\/|(?<!:)\/\/[^\n]*/g)) skip.push([m.index!, m.index! + m[0].length]);
      const starts = [0];
      for (let i = 0; i < t.length; i++) if (t[i] === '\n') starts.push(i + 1);
      const pos = (i: number) => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= i) lo = mid; else hi = mid - 1; } return `line ${lo + 1}, column ${i - starts[lo] + 1}`; };
      const st: { c: string; i: number }[] = [];
      const bad: { i: number; msg: string }[] = [];
      let k = 0, pairs = 0, depth = 0;
      for (let i = 0; i < t.length; i++) {
        while (k < skip.length && skip[k][1] <= i) k++;
        if (k < skip.length && i >= skip[k][0]) { i = skip[k][1] - 1; continue; }
        const c = t[i];
        if (open[c]) { st.push({ c, i }); depth = Math.max(depth, st.length); }
        else if (close[c]) {
          const top = st[st.length - 1];
          if (top && open[top.c] === c) { st.pop(); pairs++; continue; }
          let j = st.length - 1;
          while (j >= 0 && open[st[j].c] !== c) j--;
          if (j >= 0) {
            // Everything opened after the matching bracket was left open.
            for (const x of st.splice(j).slice(1)) bad.push({ i: x.i, msg: `"${x.c}" is never closed` });
            pairs++;
          } else bad.push({ i, msg: `"${c}" has no opening bracket` });
        }
      }
      for (const x of st) bad.push({ i: x.i, msg: `"${x.c}" is never closed` });
      bad.sort((a, b) => a.i - b.i);
      return [
        bad.length ? notice(`${bad.length} problem${bad.length > 1 ? 's' : ''} found.`, 'error') : notice('All brackets are balanced.', 'success'),
        statGrid([{ label: 'Matched pairs', value: pairs }, { label: 'Problems', value: bad.length }, { label: 'Deepest nesting', value: depth }]),
        bad.length ? table(['Where', 'Problem'], bad.slice(0, 500).map((b) => [pos(b.i), b.msg])) : null,
        highlight(t, bad.map((b) => ({ start: b.i, end: b.i + 1, kind: 'danger', title: b.msg })), true),
      ];
    },
  }),

  'invisible-character-detector': checkTool({
    sample: 'This\u200b text looks\u00a0normal, but it\u2060 hides \u202esecret\u202c characters.\ufeff',
    options: [
      { key: 'nbsp', label: 'Report no-break spaces', type: 'checkbox', default: true },
      { key: 'scripts', label: 'Keep joiners needed by emoji, Hindi, Persian…', type: 'checkbox', default: true },
    ],
    render: (t, o) => {
      const f = findHidden(t, o);
      let clean = '';
      let last = 0;
      for (const x of f) {
        clean += t.slice(last, x.index) + (isSpaceLike(x.cp) ? ' ' : x.cp === 0x2028 || x.cp === 0x2029 ? '\n' : '');
        last = x.index + String.fromCodePoint(x.cp).length;
      }
      clean += t.slice(last);
      const code = (c: number) => 'U+' + c.toString(16).toUpperCase().padStart(4, '0');
      const by = new Map<number, number>();
      for (const x of f) by.set(x.cp, (by.get(x.cp) ?? 0) + 1);
      const bidi = f.some((x) => (x.cp >= 0x202a && x.cp <= 0x202e) || (x.cp >= 0x2066 && x.cp <= 0x2069));
      const view = h('div', { style: 'white-space:pre-wrap;overflow-wrap:anywhere;line-height:2;padding:14px;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface-2);max-height:360px;overflow:auto;unicode-bidi:plaintext' });
      let p = 0;
      for (const x of f.slice(0, 3000)) {
        view.append(t.slice(p, x.index));
        view.append(h('span', { title: x.name, class: 'tk-badge warn', style: 'font-family:var(--mono);font-size:11px;margin:0 2px' }, code(x.cp)));
        p = x.index + String.fromCodePoint(x.cp).length;
      }
      view.append(f.length > 3000 ? '…' : t.slice(p));
      return [
        f.length ? notice(`${f.length} hidden or unusual character${f.length > 1 ? 's' : ''} found.`, 'warn') : notice('No hidden characters found.', 'success'),
        bidi ? notice('Direction controls are present. They can make text or code display in a different order from what is really stored.', 'error') : null,
        f.length ? table(['Code', 'Name', 'Count'], [...by].sort((a, b) => b[1] - a[1]).map(([c, n]) => [code(c), hiddenName(c)!, n])) : null,
        f.length ? view : null,
        panel({ title: 'Cleaned text', actions: [copyButton(() => clean), downloadButton('Download', () => clean, 'cleaned.txt')] }, textarea({ rows: 6, readonly: true, value: clean })),
        h('div', { class: 'tk-hint' }, 'Unusual spaces become normal spaces; zero-width and control characters are removed.'),
      ];
    },
  }),

  'text-statistics-compare': compareStats,
});
