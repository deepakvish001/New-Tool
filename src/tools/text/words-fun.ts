/** Playful and decorative text converters that are plain text in, text out. */
import { textTool, tools } from '../../lib/factories';
import { h, table, notice } from '../../lib/ui';
import { MAPS, mapText } from './_unicode';
import { graphemesOf, linesOf } from './_words-ui';
import { EMOJI_WORDS } from './_words-emoji';

// ---------------------------------------------------------------- NATO
const NATO: Record<string, string> = Object.fromEntries(
  'Alfa Bravo Charlie Delta Echo Foxtrot Golf Hotel India Juliett Kilo Lima Mike November Oscar Papa Quebec Romeo Sierra Tango Uniform Victor Whiskey X-ray Yankee Zulu'
    .split(' ')
    .map((w) => [w[0].toLowerCase(), w]),
);
const PLAIN_DIGITS = 'Zero One Two Three Four Five Six Seven Eight Nine'.split(' ');
const RADIO_DIGITS = 'Zero Wun Too Tree Fower Fife Six Seven Ait Niner'.split(' ');
const NATO_SYM: Record<string, string> = {
  '.': 'Stop', ',': 'Comma', '-': 'Dash', '/': 'Slash', '@': 'At', '_': 'Underscore', '#': 'Hash', '?': 'Question mark', '!': 'Exclamation mark', '&': 'Ampersand', '+': 'Plus', '=': 'Equals', ':': 'Colon', '*': 'Asterisk', '$': 'Dollar', '%': 'Percent',
};
function toNato(s: string, o: any): string {
  const digits = o.digits === 'radio' ? RADIO_DIGITS : PLAIN_DIGITS;
  return linesOf(s)
    .map((line) =>
      line
        .split(/\s+/)
        .filter(Boolean)
        .map((word) =>
          [...word.normalize('NFD').replace(/[\u0300-\u036f]/g, '')]
            .map((c) => {
              const n = NATO[c.toLowerCase()];
              if (n) return o.caps && c !== c.toLowerCase() ? `Capital ${n}` : n;
              if (/\d/.test(c) && c.charCodeAt(0) < 58) return digits[Number(c)];
              return NATO_SYM[c] ?? c;
            })
            .join(o.sep === 'line' ? '\n' : o.sep === 'dash' ? ' - ' : ' '),
        )
        .join(o.sep === 'line' ? '\n(space)\n' : ' (space) '),
    )
    .join('\n');
}
function fromNato(s: string): string {
  const rev: Record<string, string> = { alpha: 'A', juliet: 'J', xray: 'X', whisky: 'W' };
  for (const [k, v] of Object.entries(NATO)) rev[v.toLowerCase()] = k.toUpperCase();
  PLAIN_DIGITS.forEach((w, i) => (rev[w.toLowerCase()] = String(i)));
  RADIO_DIGITS.forEach((w, i) => (rev[w.toLowerCase()] = String(i)));
  for (const [k, v] of Object.entries(NATO_SYM)) rev[v.toLowerCase()] = k;
  let lines = linesOf(s);
  // One code word per line (the "New line" separator): read it as one text.
  const filled = lines.filter((l) => l.trim());
  if (filled.length > 1 && filled.every((l) => /^\s*(?:capital\s+)?(?:\S+|(?:question|exclamation) mark)\s*$/i.test(l))) lines = [filled.join(' ')];
  // With "Capital" markers in the text, every other letter is a small one.
  const marked = /\bcapital\s/i.test(s);
  return lines
    .map((l) =>
      (l.replace(/question mark/gi, '?').replace(/exclamation mark/gi, '!').replace(/capital\s+/gi, '^').match(/\(space\)|[^\s,;]+/g) ?? [])
        .filter((w) => w !== '-')
        .map((w) => {
          if (w === '(space)') return ' ';
          const cap = w.length > 1 && w[0] === '^';
          const r = rev[(cap ? w.slice(1) : w).toLowerCase().replace(/(.)\.$/, '$1')];
          return r === undefined ? w : marked && !cap ? r.toLowerCase() : r;
        })
        .join(''),
    )
    .join('\n');
}

// ---------------------------------------------------------------- Pig Latin
function pigWord(w: string, suffix: string): string {
  const m = /^((?:[^aeiouy]*qu)|[^aeiou][^aeiouy]*|)(.*)$/i.exec(w)!;
  let head = m[1];
  let tail = m[2];
  if (/^[aeiou]/i.test(w)) {
    head = '';
    tail = w;
  } else if (!tail) return w + 'ay';
  const upper = w.length > 1 && w === w.toUpperCase();
  const cap = /^\p{Lu}/u.test(w);
  let r = head ? tail + head.toLowerCase() + 'ay' : tail + suffix;
  if (upper) return r.toUpperCase();
  if (cap) r = r[0].toUpperCase() + r.slice(1);
  return r;
}

// ---------------------------------------------------------------- Braille (UEB, uncontracted / grade 1)
const BR: Record<string, string> = Object.fromEntries([...'⠁⠃⠉⠙⠑⠋⠛⠓⠊⠚⠅⠇⠍⠝⠕⠏⠟⠗⠎⠞⠥⠧⠺⠭⠽⠵'].map((c, i) => ['abcdefghijklmnopqrstuvwxyz'[i], c]));
const BR_DIG: Record<string, string> = Object.fromEntries([...'1234567890'].map((d, i) => [d, BR['abcdefghij'[i]]]));
const BR_PUNCT: Record<string, string> = {
  ',': '⠂', ';': '⠆', ':': '⠒', '.': '⠲', '!': '⠖', '?': '⠦', "'": '⠄', '’': '⠄', '-': '⠤', '–': '⠠⠤', '—': '⠠⠤', '―': '⠐⠠⠤', '‘': '⠠⠦', '{': '⠸⠣', '}': '⠸⠜', '<': '⠈⠣', '>': '⠈⠜', '€': '⠈⠑', '£': '⠈⠇', '×': '⠐⠦', '÷': '⠐⠌', '°': '⠘⠚', '•': '⠸⠲', '\\': '⠸⠡',
  '(': '⠐⠣', ')': '⠐⠜', '[': '⠨⠣', ']': '⠨⠜', '/': '⠸⠌', '@': '⠈⠁', '&': '⠈⠯', '%': '⠨⠴', '$': '⠈⠎', '+': '⠐⠖', '=': '⠐⠶', '*': '⠐⠔', '#': '⠸⠹', _: '⠨⠤', '“': '⠦', '”': '⠴',
};
function toBraille(s: string): string {
  let out = '';
  const src = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const chars = [...src];
  let num = false;
  let quoteOpen = false;
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    if (/[0-9]/.test(c)) {
      out += (num ? '' : '⠼') + BR_DIG[c];
      num = true;
      continue;
    }
    if (/[a-z]/i.test(c)) {
      if (/[A-Z]/.test(c)) {
        let j = i;
        while (j < chars.length && /[A-Z]/.test(chars[j])) j++;
        num = false;
        if (j - i > 1) {
          out += '⠠⠠' + chars.slice(i, j).map((x) => BR[x.toLowerCase()]).join('');
          if (j < chars.length && /[a-z]/.test(chars[j])) out += '⠠⠄';
          i = j - 1;
        } else out += '⠠' + BR[c.toLowerCase()];
        continue;
      }
      if (num && /[a-j]/.test(c)) out += '⠰';
      num = false;
      out += BR[c];
      continue;
    }
    if (num && /[.,]/.test(c) && /[0-9]/.test(chars[i + 1] ?? '')) {
      out += BR_PUNCT[c];
      continue;
    }
    num = false;
    if (c === '"') {
      out += quoteOpen ? '⠴' : '⠦';
      quoteOpen = !quoteOpen;
    } else {
      // A question mark after a space, hyphen or dash needs the grade 1 sign, or it reads as an opening quote.
      if (c === '?' && /(?:^|[\s\-–—―])["“‘([{]*$/.test(chars.slice(Math.max(0, i - 8), i).join(''))) out += '⠰';
      out += BR_PUNCT[c] ?? c;
    }
    if (c === '\n') quoteOpen = false;
  }
  return out;
}
function fromBraille(s: string): string {
  const letters: Record<string, string> = Object.fromEntries(Object.entries(BR).map(([k, v]) => [v, k]));
  const digits: Record<string, string> = Object.fromEntries(Object.entries(BR_DIG).map(([k, v]) => [v, k]));
  const two: Record<string, string> = {};
  const one: Record<string, string> = {};
  for (const [k, v] of Object.entries(BR_PUNCT)) {
    if ('’“”'.includes(k)) continue;
    if (v.length === 1) one[v] = k;
    else two[v] = k;
  }
  let out = '';
  let num = false;
  let caps = 0; // 0 none, 1 next letter, 2 whole word, 3 passage
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    const pair = s.slice(i, i + 2);
    if (s.startsWith('⠐⠠⠤', i)) { out += '―'; i += 3; continue; }
    if (s.startsWith('⠠⠠⠠', i)) { caps = 3; i += 3; continue; }
    if (pair === '⠠⠠') { caps = 2; i += 2; continue; }
    if (pair === '⠠⠄') { caps = 0; i += 2; continue; }
    if (two[pair]) { out += two[pair]; num = false; if (caps < 3) caps = 0; i += 2; continue; }
    i++;
    if (c === '⠠') { if (caps < 3) caps = 1; num = false; continue; }
    if (c === '⠼') { num = true; continue; }
    if (c === '⠰') { num = false; if (s[i] === '⠦') { out += '?'; i++; } continue; }
    if (num && digits[c]) { out += digits[c]; continue; }
    if (num && (c === '⠲' || c === '⠂') && digits[s[i] ?? '']) { out += c === '⠲' ? '.' : ','; continue; }
    num = false;
    if (letters[c]) {
      out += caps ? letters[c].toUpperCase() : letters[c];
      if (caps === 1) caps = 0;
      continue;
    }
    if (caps < 3) caps = 0;
    if (c === '⠀') out += ' ';
    else if (c === '⠴') out += '"';
    else if (c === '⠦') out += (!out || /[\s([]$/.test(out)) && letters[s[i] === '⠠' ? (s[i + 1] ?? '') : (s[i] ?? '')] ? '"' : '?';
    else out += one[c] ?? c;
  }
  return out;
}

// ---------------------------------------------------------------- Emoji
const ALIAS = new Map(Object.entries(EMOJI_WORDS));
function findEmoji(word: string): string | undefined {
  const w = word.toLowerCase().replace(/[’']s$/, '');
  if (ALIAS.has(w)) return ALIAS.get(w);
  for (const alt of [w.replace(/ies$/, 'y'), w.replace(/(sh|ch|x|ss|o)es$/, '$1'), w.replace(/s$/, ''), w.replace(/^(\w{3,})ing$/, '$1'), w.replace(/^(\w{3,})ing$/, '$1e'), w.replace(/(.)\1ing$/, '$1'), w.replace(/([^e])ed$/, '$1e'), w.replace(/([^aeiou][^aeiou]|[kwyl])ed$/, '$1')])
    if (alt !== w && alt.length > 2 && ALIAS.has(alt)) return ALIAS.get(alt);
  return undefined;
}
function emojify(s: string, o: any): string {
  if (o.mode === 'letters')
    return [...s.toUpperCase()]
      .map((c) => (MAPS.regional[c] ? MAPS.regional[c] + '\u200b' : /[0-9#*]/.test(c) ? c + '\ufe0f\u20e3' : c === '!' ? '❗' : c === '?' ? '❓' : c === ' ' ? '   ' : c))
      .join('');
  return s.replace(/[\p{L}][\p{L}’']*/gu, (w) => {
    const e = findEmoji(w);
    return e ? (o.mode === 'replace' ? e : `${w} ${e}`) : w;
  });
}

// ---------------------------------------------------------------- Zalgo
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const Z_UP = [...range(0x300, 0x314), 0x33d, 0x33e, 0x33f, 0x342, 0x346, 0x34a, 0x34b, 0x34c, 0x350, 0x351, 0x352, 0x357, 0x35b, ...range(0x363, 0x36f)];
const Z_MID = [0x334, 0x335, 0x336, 0x337, 0x338];
const Z_DOWN = [...range(0x316, 0x319), ...range(0x31c, 0x320), ...range(0x323, 0x326), ...range(0x329, 0x333), 0x339, 0x33a, 0x33b, 0x33c, 0x347, 0x348, 0x349, 0x34d, 0x34e, 0x353, 0x354, 0x355, 0x356, 0x359, 0x35a];
function zalgoText(s: string, o: any): string {
  let seed = 1 + (Math.round(o.seed) || 1) * 7919;
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const add = (set: number[], max: number) => {
    let r = '';
    const n = Math.round(max * (0.5 + rnd() * 0.5));
    for (let i = 0; i < n; i++) r += String.fromCodePoint(set[Math.floor(rnd() * set.length)]);
    return r;
  };
  return graphemesOf(s)
    .map((g) => (/^\s+$/.test(g) ? g : g + add(Z_UP, o.up) + (o.mid ? add(Z_MID, 1) : '') + add(Z_DOWN, o.down)))
    .join('');
}

// ---------------------------------------------------------------- Leet
const LEET: Record<string, Record<string, string>> = {
  basic: { a: '4', e: '3', i: '1', o: '0', s: '5', t: '7' },
  medium: { a: '4', b: '8', e: '3', g: '9', i: '1', l: '1', o: '0', s: '5', t: '7', z: '2' },
  advanced: { a: '4', b: '8', c: '(', d: '|)', e: '3', f: 'ph', g: '6', h: '#', i: '!', k: '|<', l: '1', m: '|\\/|', n: '|\\|', o: '0', p: '|*', r: '|2', s: '$', t: '7', u: '|_|', v: '\\/', w: '\\/\\/', x: '><', y: '`/', z: '2' },
};
function unleet(s: string): string {
  let t = s;
  for (const [k, v] of Object.entries(LEET.advanced).filter(([k, x]) => x.length > 1 && k !== 'f').sort((a, b) => b[1].length - a[1].length)) t = t.split(v).join(k);
  const one: Record<string, string> = { '4': 'a', '@': 'a', '8': 'b', '(': 'c', '3': 'e', '6': 'g', '9': 'g', '#': 'h', '1': 'i', '!': 'i', '0': 'o', '5': 's', $: 's', '7': 't', '2': 'z' };
  // Only change characters inside words that contain a letter, so real numbers survive.
  return t.replace(/\S+/g, (w) => (/[a-z]/i.test(w) ? w.replace(/[@8(3690#1!5$742](?=.)|[@8(3690#15$742]$/g, (c) => one[c] ?? c) : w));
}

// ---------------------------------------------------------------- Sub / superscript
const SUP: Record<string, string> = { ...MAPS.superscript, β: 'ᵝ', γ: 'ᵞ', δ: 'ᵟ', θ: 'ᶿ', φ: 'ᵠ', χ: 'ᵡ', '−': '⁻' };
const SUB: Record<string, string> = { ...MAPS.subscript, β: 'ᵦ', γ: 'ᵧ', ρ: 'ᵨ', φ: 'ᵩ', χ: 'ᵪ', '−': '₋' };
function scripts(s: string, o: any): string {
  if (o.mode === 'super') return mapText(s, SUP);
  if (o.mode === 'sub') return mapText(s, SUB);
  let t = s
    .replace(/\^\{([^{}]*)\}|\^\(([^()]*)\)|\^([+\-−]?[\p{L}\p{N}]+(?:[+\-−](?![\p{L}\p{N}]))?|[+\-−])/gu, (_m, a, b, c) => mapText(a ?? b ?? c, SUP))
    .replace(/_\{([^{}]*)\}|_\(([^()]*)\)|_([\p{L}\p{N}]+)/gu, (_m, a, b, c) => mapText(a ?? b ?? c, SUB));
  if (o.mode === 'chem') t = t.replace(/([A-Za-z)\]])(\d+)/g, (_m, a, d) => a + mapText(d, SUB));
  return t;
}
const unsupported = (map: Record<string, string>, s: string) => [...new Set([...s].filter((c) => /[\p{L}\p{N}]/u.test(c) && !map[c]))];

const dropNote = (letters: string[]) =>
  letters.length ? notice(`Unicode has no such version of: ${letters.slice(0, 30).join(' ')}. Those characters stay normal.`, 'info') : null;

export default tools({
  'nato-phonetic': textTool({
    initial: 'Flight AI302\nTuloza',
    sample: 'My code is XK-7291',
    swap: true,
    options: [
      { key: 'mode', label: 'Direction', type: 'segmented', options: [{ value: 'to', label: 'Text → NATO' }, { value: 'from', label: 'NATO → text' }] },
      { key: 'digits', label: 'Numbers', type: 'select', options: [{ value: 'plain', label: 'Normal (Three, Nine)' }, { value: 'radio', label: 'Radio (Tree, Niner)' }], showIf: (v) => v.mode === 'to' },
      { key: 'sep', label: 'Separator', type: 'select', options: [{ value: 'space', label: 'Space' }, { value: 'dash', label: 'Dash' }, { value: 'line', label: 'New line' }], showIf: (v) => v.mode === 'to' },
      { key: 'caps', label: 'Say "Capital" before capital letters', type: 'checkbox', showIf: (v) => v.mode === 'to' },
    ],
    transform: (s, o) => (o.mode === 'from' ? fromNato(s) : toNato(s, o)),
    downloadName: 'nato-spelling.txt',
    extra: () => {
      const rows = Object.entries(NATO).map(([k, v]) => [k.toUpperCase(), v]);
      return h('details', null, h('summary', { style: 'cursor:pointer;color:var(--text-2)' }, 'Full alphabet'), table(['Letter', 'Code word'], rows));
    },
  }),
  'pig-latin': textTool({
    initial: 'Hello there! The quick brown fox eats apples under my yellow umbrella.',
    options: [{ key: 'suffix', label: 'Words starting with a vowel end in', type: 'select', options: [{ value: 'way', label: '-way (apple → appleway)' }, { value: 'yay', label: '-yay (apple → appleyay)' }, { value: 'ay', label: '-ay (apple → appleay)' }] }],
    transform: (s, o) => s.replace(/\p{L}+(?:['’]\p{L}+)?/gu, (w) => (/^[\x00-\x7f’]+$/.test(w) ? pigWord(w, o.suffix) : w)),
    downloadName: 'pig-latin.txt',
  }),
  'braille-translator': textTool({
    initial: 'Hello World! Room 42 is open.',
    swap: true,
    options: [{ key: 'mode', label: 'Direction', type: 'segmented', options: [{ value: 'to', label: 'Text → Braille' }, { value: 'from', label: 'Braille → text' }] }],
    transform: (s, o) => {
      if (o.mode === 'from') {
        if (s.trim() && !/[\u2800-\u28ff]/.test(s)) throw new Error('No Braille characters found. Paste Unicode Braille such as ⠓⠑⠇⠇⠕, or switch the direction.');
        return fromBraille(s);
      }
      return toBraille(s);
    },
    downloadName: (o) => (o.mode === 'from' ? 'text.txt' : 'braille.txt'),
    extra: (out, o) =>
      o.mode === 'to' && out
        ? h('div', { 'aria-hidden': 'true', style: 'font-size:34px;line-height:1.4;overflow-wrap:anywhere;padding:12px;border:1px solid var(--border);border-radius:var(--radius);max-height:260px;overflow:auto' }, out)
        : null,
  }),
  'text-to-emoji': textTool({
    initial: 'Good morning! I love coffee and pizza. The sun is hot and my dog wants to play football.',
    options: [
      { key: 'mode', label: 'Style', type: 'segmented', options: [{ value: 'add', label: 'Add after words' }, { value: 'replace', label: 'Replace words' }, { value: 'letters', label: 'Emoji letters' }] },
    ],
    transform: emojify,
    stats: (i, out) => {
      const count = (t: string) => graphemesOf(t).filter((g) => /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(g)).length;
      return [{ label: 'Emoji added', value: Math.max(0, count(out) - count(i)) }];
    },
    downloadName: 'emoji-text.txt',
  }),
  'zalgo-text': textTool({
    initial: 'The end is near',
    swap: false,
    options: [
      { key: 'mode', label: 'Mode', type: 'segmented', options: [{ value: 'make', label: 'Create glitch text' }, { value: 'clean', label: 'Clean glitch text' }] },
      { key: 'up', label: 'Marks above', type: 'range', min: 0, max: 20, default: 6, showIf: (v) => v.mode === 'make' },
      { key: 'down', label: 'Marks below', type: 'range', min: 0, max: 20, default: 6, showIf: (v) => v.mode === 'make' },
      { key: 'mid', label: 'Marks through the letters', type: 'checkbox', default: true, showIf: (v) => v.mode === 'make' },
      { key: 'seed', label: 'Variation', type: 'range', min: 1, max: 50, default: 1, showIf: (v) => v.mode === 'make' },
    ],
    transform: (s, o) => (o.mode === 'clean' ? s.normalize('NFD').replace(/(\P{M})([\u0300-\u036f\u0489]+)/gu, (_m, c, marks) => (marks.length > 2 ? c : (c + marks).normalize('NFC').replace(/[\u0300-\u036f\u0489]/g, ''))).normalize('NFC') : zalgoText(s, o)),
    stats: (i, o) => [{ label: 'Input characters', value: [...i].length }, { label: 'Output characters', value: [...o].length }],
    downloadName: 'zalgo.txt',
  }),
  'mirror-text': textTool({
    initial: 'Mirror mirror on the wall',
    options: [
      { key: 'letters', label: 'Use mirrored letter shapes', type: 'checkbox', default: true },
      { key: 'order', label: 'Reverse the letter order', type: 'checkbox', default: true },
    ],
    transform: (s, o) =>
      linesOf(s)
        .map((l) => {
          const g = graphemesOf(l).map((c) => (o.letters ? (MAPS.mirror[c] ?? c) : c));
          return (o.order ? g.reverse() : g).join('');
        })
        .join('\n'),
    downloadName: 'mirror-text.txt',
    extra: (_o, _v, inp) =>
      inp.trim()
        ? h(
            'div',
            { class: 'tk-col' },
            h('div', { class: 'tk-hint' }, 'True mirror image (for checking or printing, not copyable):'),
            h('div', { style: 'transform:scaleX(-1);font-size:22px;padding:12px;border:1px solid var(--border);border-radius:var(--radius);white-space:pre-wrap;overflow-wrap:anywhere' }, inp),
          )
        : null,
  }),
  'reverse-text': textTool({
    initial: 'Hello World 👋🏽\nCafé 123',
    swap: true,
    options: [
      { key: 'mode', label: 'Reverse', type: 'select', options: [{ value: 'line', label: 'Letters in each line' }, { value: 'all', label: 'Whole text' }, { value: 'word', label: 'Letters in each word (keep word order)' }] },
    ],
    transform: (s, o) => {
      const rev = (t: string) => graphemesOf(t).reverse().join('');
      if (o.mode === 'all') return rev(s.replace(/\r\n?/g, '\n'));
      if (o.mode === 'word') return s.replace(/\S+/g, rev);
      return linesOf(s).map(rev).join('\n');
    },
    downloadName: 'reversed.txt',
  }),
  'reverse-words': textTool({
    initial: 'one two three four five\nthe order of words changes',
    swap: true,
    options: [
      { key: 'mode', label: 'Reverse the words of', type: 'select', options: [{ value: 'line', label: 'Each line' }, { value: 'sentence', label: 'Each sentence' }, { value: 'all', label: 'The whole text' }] },
      { key: 'cap', label: 'Fix the capital letter at the start', type: 'checkbox', default: false },
    ],
    transform: (s, o) => {
      const flip = (t: string) => {
        const w = t.split(/\s+/).filter(Boolean).reverse();
        if (o.cap && w.length > 1) {
          const last = w.length - 1;
          if (/^\p{Lu}\p{Ll}*$/u.test(w[last].replace(/[^\p{L}]/gu, '')) && w[last] !== 'I') w[last] = w[last].toLowerCase();
          w[0] = w[0].charAt(0).toUpperCase() + w[0].slice(1);
        }
        return w.join(' ');
      };
      if (o.mode === 'all') return flip(s);
      if (o.mode === 'sentence') return s.replace(/((?:[^.!?\n]|[.!?](?=[^\s.!?]))+)([.!?]*)/g, (_m, a: string, p: string) => (/^\s/.test(a) ? ' ' : '') + flip(a) + p);
      return linesOf(s).map(flip).join('\n');
    },
    downloadName: 'reversed-words.txt',
  }),
  'leet-speak': textTool({
    initial: 'Elite hackers speak leet',
    options: [
      { key: 'level', label: 'Level', type: 'segmented', options: [{ value: 'basic', label: 'Basic' }, { value: 'medium', label: 'Medium' }, { value: 'advanced', label: 'Advanced' }, { value: 'decode', label: 'Decode' }] },
    ],
    transform: (s, o) => (o.level === 'decode' ? unleet(s) : [...s].map((c) => LEET[o.level][c.toLowerCase()] ?? c).join('')),
    downloadName: 'leet.txt',
  }),
  'subscript-superscript': textTool({
    initial: 'H2O, CO2 and Fe2(SO4)3\nSO4^2- and Na^+\nx^2 + y^2 = z^2',
    options: [
      { key: 'mode', label: 'Convert', type: 'select', options: [{ value: 'chem', label: 'Chemical formulas (H2O → H₂O)' }, { value: 'math', label: 'Powers and indices (x^2, a_1)' }, { value: 'super', label: 'Everything to superscript' }, { value: 'sub', label: 'Everything to subscript' }] },
    ],
    transform: scripts,
    extra: (_out, o, inp) => (o.mode === 'super' ? dropNote(unsupported(SUP, inp)) : o.mode === 'sub' ? dropNote(unsupported(SUB, inp)) : h('div', { class: 'tk-hint' }, 'Use ^ for superscript and _ for subscript. Group several characters with braces: x^{10}, a_{n+1}.')),
    downloadName: 'scripts.txt',
  }),
  'double-struck-text': textTool({
    initial: 'Double Struck 2026: N, Z, Q, R, C',
    options: [{ key: 'digits', label: 'Convert numbers too', type: 'checkbox', default: true }],
    transform: (s, o) => [...s].map((c) => (/\d/.test(c) && !o.digits ? c : (MAPS.double[c] ?? c))).join(''),
    downloadName: 'double-struck.txt',
  }),
  'gothic-text': textTool({
    initial: 'Gothic Letters',
    options: [
      { key: 'bold', label: 'Weight', type: 'segmented', options: [{ value: 'regular', label: 'Regular' }, { value: 'bold', label: 'Bold' }] },
      { key: 'deco', label: 'Decoration', type: 'select', options: [{ value: '', label: 'None' }, { value: '† * †', label: '† text †' }, { value: '꧁ * ꧂', label: '꧁ text ꧂' }, { value: '☠ * ☠', label: '☠ text ☠' }] },
    ],
    transform: (s, o) => {
      const t = mapText(s, o.bold === 'bold' ? MAPS.boldFraktur : MAPS.fraktur);
      return o.deco && t.trim() ? o.deco.replace('*', () => t) : t;
    },
    downloadName: 'gothic-text.txt',
  }),
  'wide-text': textTool({
    initial: 'Vaporwave Aesthetic',
    options: [
      { key: 'mode', label: 'Style', type: 'segmented', options: [{ value: 'full', label: 'Ｆｕｌｌｗｉｄｔｈ' }, { value: 'space', label: 'S p a c e d' }, { value: 'both', label: 'Both' }] },
      { key: 'gap', label: 'Spaces between letters', type: 'range', min: 1, max: 5, default: 1, showIf: (v) => v.mode !== 'full' },
      { key: 'upper', label: 'UPPERCASE', type: 'checkbox' },
    ],
    transform: (s, o) => {
      const t = o.upper ? s.toUpperCase() : s;
      const w = o.mode === 'space' ? t : mapText(t, MAPS.fullwidth);
      return o.mode === 'full' ? w : linesOf(w).map((l) => graphemesOf(l).join(' '.repeat(o.gap))).join('\n');
    },
    downloadName: 'wide-text.txt',
  }),
  'square-text': textTool({
    initial: 'SQUARE TEXT',
    options: [
      { key: 'mode', label: 'Style', type: 'segmented', options: [{ value: 'squared', label: '🅂 Outline' }, { value: 'negSquared', label: '🆂 Filled' }, { value: 'regional', label: 'Emoji letters' }] },
      { key: 'space', label: 'Space between letters', type: 'checkbox' },
    ],
    transform: (s, o) => {
      const m = MAPS[o.mode as 'squared' | 'negSquared' | 'regional'];
      const u = s.toUpperCase();
      if (o.mode === 'regional') return [...u].map((c) => (m[c] ? m[c] + (o.space ? ' ' : '\u200b') : c === ' ' ? '  ' : c)).join('');
      return [...u].map((c) => (m[c] ?? c) + (o.space && m[c] ? ' ' : '')).join('');
    },
    downloadName: 'square-text.txt',
    extra: (_o, _v, inp) => (/\d/.test(inp) ? h('div', { class: 'tk-hint' }, 'Unicode has no squared digits, so numbers stay normal.') : null),
  }),
});
