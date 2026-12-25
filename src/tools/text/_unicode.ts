/** Unicode "fancy text" styles and the reverse mapping back to plain text. */

type Map = Record<string, string>;
const cp = (n: number) => String.fromCodePoint(n);

function alpha(upper: number | null, lower: number | null, digits: number | null = null, exceptions: Map = {}): Map {
  const m: Map = {};
  for (let i = 0; i < 26; i++) {
    const U = String.fromCharCode(65 + i);
    const L = String.fromCharCode(97 + i);
    if (upper !== null) m[U] = exceptions[U] ?? cp(upper + i);
    if (lower !== null) m[L] = exceptions[L] ?? cp(lower + i);
  }
  if (digits !== null) for (let i = 0; i < 10; i++) m[String(i)] = cp(digits + i);
  return m;
}
const fromStrings = (plain: string, fancy: string): Map => {
  const out: Map = {};
  const f = [...fancy];
  [...plain].forEach((c, i) => {
    if (f[i] && f[i] !== '_') out[c] = f[i];
  });
  return out;
};
const ABC = 'abcdefghijklmnopqrstuvwxyz';

export const MAPS = {
  bold: alpha(0x1d400, 0x1d41a, 0x1d7ce),
  italic: alpha(0x1d434, 0x1d44e, null, { h: 'ℎ' }),
  boldItalic: alpha(0x1d468, 0x1d482),
  script: alpha(0x1d49c, 0x1d4b6, null, { B: 'ℬ', E: 'ℰ', F: 'ℱ', H: 'ℋ', I: 'ℐ', L: 'ℒ', M: 'ℳ', R: 'ℛ', e: 'ℯ', g: 'ℊ', o: 'ℴ' }),
  boldScript: alpha(0x1d4d0, 0x1d4ea),
  fraktur: alpha(0x1d504, 0x1d51e, null, { C: 'ℭ', H: 'ℌ', I: 'ℑ', R: 'ℜ', Z: 'ℨ' }),
  boldFraktur: alpha(0x1d56c, 0x1d586),
  double: alpha(0x1d538, 0x1d552, 0x1d7d8, { C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' }),
  sans: alpha(0x1d5a0, 0x1d5ba, 0x1d7e2),
  sansBold: alpha(0x1d5d4, 0x1d5ee, 0x1d7ec),
  sansItalic: alpha(0x1d608, 0x1d622),
  sansBoldItalic: alpha(0x1d63c, 0x1d656),
  mono: alpha(0x1d670, 0x1d68a, 0x1d7f6),
  circled: { ...alpha(0x24b6, 0x24d0), ...fromStrings('0123456789', '⓪①②③④⑤⑥⑦⑧⑨') },
  negCircled: { ...alpha(0x1f150, 0x1f150), ...fromStrings('0123456789', '⓿❶❷❸❹❺❻❼❽❾') },
  squared: alpha(0x1f130, 0x1f130),
  negSquared: alpha(0x1f170, 0x1f170),
  paren: { ...alpha(0x249c, 0x249c), ...fromStrings('123456789', '⑴⑵⑶⑷⑸⑹⑺⑻⑼') },
  regional: alpha(0x1f1e6, 0x1f1e6),
  smallCaps: { ...fromStrings(ABC, 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ') },
  superscript: {
    ...fromStrings(ABC, 'ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐⁿᵒᵖᑫʳˢᵗᵘᵛʷˣʸᶻ'),
    ...fromStrings('ABDEGHIJKLMNOPRTUVW', 'ᴬᴮᴰᴱᴳᴴᴵᴶᴷᴸᴹᴺᴼᴾᴿᵀᵁⱽᵂ'),
    ...fromStrings('0123456789+-=()', '⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾'),
  },
  subscript: {
    ...fromStrings('aehijklmnoprstuvx', 'ₐₑₕᵢⱼₖₗₘₙₒₚᵣₛₜᵤᵥₓ'),
    ...fromStrings('0123456789+-=()', '₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎'),
  },
  fullwidth: (() => {
    const m: Map = { ' ': '\u3000' };
    for (let c = 0x21; c <= 0x7e; c++) m[String.fromCharCode(c)] = String.fromCharCode(c + 0xfee0);
    return m;
  })(),
  upside: {
    ...fromStrings(ABC, 'ɐqɔpǝɟƃɥᴉɾʞlɯuodbɹsʇnʌʍxʎz'),
    ...fromStrings('ABCDEFGHIJKLMNOPQRSTUVWXYZ', '∀ꓭƆꓷƎℲ⅁HIꓩꓘ˥WNOԀꝹꓤS⊥∩ΛMX⅄Z'),
    ...fromStrings('0123456789', '0ƖᄅƐㄣϛ9ㄥ86'),
    ...fromStrings('.,!?\'"()[]{}<>&_;', '˙\'¡¿,„)(][}{><⅋‾؛'),
  },
  mirror: fromStrings('abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ()[]{}<>?', 'ɒdɔbɘʇϱʜiįʞlmnoqpɿƨɈυvwxγzAꓭƆᗡƎꟻᎮHIႱꓘ⅃MИOꟼỌЯƧTUVWXYƸ)(][}{><⸮'),
};

export const mapText = (s: string, m: Map) => [...s].map((c) => m[c] ?? c).join('');
const combine = (s: string, mark: string) => [...s].map((c) => (/\s/.test(c) ? c : c + mark)).join('');

/** Deterministic pseudo-random for zalgo so output doesn't flicker while typing. */
function zalgo(s: string, level = 2): string {
  const up = [0x030d, 0x030e, 0x0304, 0x0305, 0x033f, 0x0311, 0x0306, 0x0310, 0x0352, 0x0357, 0x0351, 0x0307, 0x0308, 0x030a, 0x0342, 0x0343, 0x0344, 0x034a, 0x034b, 0x034c, 0x0303, 0x0302, 0x030c, 0x0350, 0x0300, 0x0301, 0x030b, 0x030f, 0x0312, 0x0313, 0x0314, 0x033d, 0x0309, 0x0363, 0x0364, 0x0365, 0x0366, 0x0367, 0x0368, 0x0369, 0x036a, 0x036b, 0x036c, 0x036d, 0x036e, 0x036f, 0x033e, 0x035b];
  const down = [0x0316, 0x0317, 0x0318, 0x0319, 0x031c, 0x031d, 0x031e, 0x031f, 0x0320, 0x0324, 0x0325, 0x0326, 0x0329, 0x032a, 0x032b, 0x032c, 0x032d, 0x032e, 0x032f, 0x0330, 0x0331, 0x0332, 0x0333, 0x0339, 0x033a, 0x033b, 0x033c, 0x0345, 0x0347, 0x0348, 0x0349, 0x034d, 0x034e, 0x0353, 0x0354, 0x0355, 0x0356, 0x0359, 0x035a, 0x0323];
  let seed = 7;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  return [...s]
    .map((c) => {
      if (/\s/.test(c)) return c;
      let out = c;
      const n = 1 + Math.floor(rnd() * level * 2);
      for (let i = 0; i < n; i++) out += cp(up[Math.floor(rnd() * up.length)]);
      for (let i = 0; i < n; i++) out += cp(down[Math.floor(rnd() * down.length)]);
      return out;
    })
    .join('');
}

export interface Style {
  id: string;
  name: string;
  group: 'bold' | 'italic' | 'script' | 'bubble' | 'lines' | 'small' | 'flip' | 'deco' | 'other';
  fn: (s: string) => string;
}

export const STYLES: Style[] = [
  { id: 'bold', name: 'Bold (serif)', group: 'bold', fn: (s) => mapText(s, MAPS.bold) },
  { id: 'sansBold', name: 'Bold (sans)', group: 'bold', fn: (s) => mapText(s, MAPS.sansBold) },
  { id: 'boldItalic', name: 'Bold italic (serif)', group: 'bold', fn: (s) => mapText(s, MAPS.boldItalic) },
  { id: 'sansBoldItalic', name: 'Bold italic (sans)', group: 'bold', fn: (s) => mapText(s, MAPS.sansBoldItalic) },
  { id: 'italic', name: 'Italic (serif)', group: 'italic', fn: (s) => mapText(s, MAPS.italic) },
  { id: 'sansItalic', name: 'Italic (sans)', group: 'italic', fn: (s) => mapText(s, MAPS.sansItalic) },
  { id: 'script', name: 'Cursive script', group: 'script', fn: (s) => mapText(s, MAPS.script) },
  { id: 'boldScript', name: 'Bold cursive script', group: 'script', fn: (s) => mapText(s, MAPS.boldScript) },
  { id: 'fraktur', name: 'Gothic (Fraktur)', group: 'script', fn: (s) => mapText(s, MAPS.fraktur) },
  { id: 'boldFraktur', name: 'Bold gothic', group: 'script', fn: (s) => mapText(s, MAPS.boldFraktur) },
  { id: 'double', name: 'Double-struck', group: 'other', fn: (s) => mapText(s, MAPS.double) },
  { id: 'sans', name: 'Sans-serif', group: 'other', fn: (s) => mapText(s, MAPS.sans) },
  { id: 'mono', name: 'Monospace', group: 'other', fn: (s) => mapText(s, MAPS.mono) },
  { id: 'fullwidth', name: 'Fullwidth (vaporwave)', group: 'other', fn: (s) => mapText(s, MAPS.fullwidth) },
  { id: 'circled', name: 'Bubble (circled)', group: 'bubble', fn: (s) => mapText(s, MAPS.circled) },
  { id: 'negCircled', name: 'Black bubbles', group: 'bubble', fn: (s) => mapText(s.toUpperCase(), MAPS.negCircled) },
  { id: 'squared', name: 'Squares', group: 'bubble', fn: (s) => mapText(s.toUpperCase(), MAPS.squared) },
  { id: 'negSquared', name: 'Black squares', group: 'bubble', fn: (s) => mapText(s.toUpperCase(), MAPS.negSquared) },
  { id: 'paren', name: 'Parenthesized', group: 'bubble', fn: (s) => mapText(s.toLowerCase(), MAPS.paren) },
  { id: 'regional', name: 'Regional indicator letters', group: 'bubble', fn: (s) => [...s.toUpperCase()].map((c) => MAPS.regional[c] ?? c).join('\u200b') },
  { id: 'smallCaps', name: 'Small caps', group: 'small', fn: (s) => mapText(s.toLowerCase(), MAPS.smallCaps) },
  { id: 'superscript', name: 'Superscript (tiny)', group: 'small', fn: (s) => mapText(s, MAPS.superscript) },
  { id: 'subscript', name: 'Subscript', group: 'small', fn: (s) => mapText(s.toLowerCase(), MAPS.subscript) },
  { id: 'upside', name: 'Upside down', group: 'flip', fn: (s) => [...mapText(s, MAPS.upside)].reverse().join('') },
  { id: 'mirror', name: 'Mirror (reversed)', group: 'flip', fn: (s) => [...mapText(s, MAPS.mirror)].reverse().join('') },
  { id: 'strike', name: 'Strikethrough', group: 'lines', fn: (s) => combine(s, '\u0336') },
  { id: 'slash', name: 'Slashed', group: 'lines', fn: (s) => combine(s, '\u0338') },
  { id: 'underline', name: 'Underline', group: 'lines', fn: (s) => combine(s, '\u0332') },
  { id: 'dunderline', name: 'Double underline', group: 'lines', fn: (s) => combine(s, '\u0333') },
  { id: 'overline', name: 'Overline', group: 'lines', fn: (s) => combine(s, '\u0305') },
  { id: 'wavy', name: 'Wavy underline', group: 'lines', fn: (s) => combine(s, '\u0330') },
  { id: 'zalgo', name: 'Glitch (Zalgo)', group: 'lines', fn: (s) => zalgo(s) },
  { id: 'spaced', name: 'W i d e', group: 'deco', fn: (s) => [...s].join(' ') },
  { id: 'sparkles', name: 'Sparkles', group: 'deco', fn: (s) => (s ? `✨ ${s} ✨` : '') },
  { id: 'stars', name: 'Stars', group: 'deco', fn: (s) => (s ? `★彡 ${mapText(s, MAPS.boldScript)} 彡★` : '') },
  { id: 'wings', name: 'Royal wings', group: 'deco', fn: (s) => (s ? `꧁༺ ${mapText(s, MAPS.script)} ༻꧂` : '') },
  { id: 'flowers', name: 'Flowers', group: 'deco', fn: (s) => (s ? `°•.✿ ${s} ✿.•°` : '') },
  { id: 'hearts', name: 'Hearts', group: 'deco', fn: (s) => (s ? `♡ ${[...s].join('♡')} ♡` : '') },
  { id: 'brackets', name: 'Lenticular brackets', group: 'deco', fn: (s) => (s ? `【${s}】` : '') },
  { id: 'butterfly', name: 'Butterfly', group: 'deco', fn: (s) => (s ? `ʚ ${mapText(s, MAPS.smallCaps)} ɞ` : '') },
  { id: 'arrows', name: 'Arrows', group: 'deco', fn: (s) => (s ? `➳ ${mapText(s, MAPS.sansBold)} ➳` : '') },
  { id: 'bolt', name: 'Lightning', group: 'deco', fn: (s) => (s ? `⚡ ${mapText(s, MAPS.boldItalic)} ⚡` : '') },
];
export const styleById = (id: string) => STYLES.find((s) => s.id === id)!;

// --- reverse: fancy -> plain ---------------------------------------------------------------------
const revCache = new Map<string, Map>();
function reverseMap(keys: (keyof typeof MAPS)[], all = false): Map {
  const id = keys.join(',') + all;
  if (revCache.has(id)) return revCache.get(id)!;
  const r: Map = {};
  for (const k of keys)
    for (const [plain, fancy] of Object.entries(MAPS[k])) {
      // never remap ordinary ASCII, Greek or Cyrillic letters
      if (fancy === plain || (!all && /^[\u0000-\u007f\u0370-\u04ff]$/.test(fancy)) || fancy in r) continue;
      r[fancy] = k === 'negCircled' || k === 'negSquared' || k === 'regional' ? plain.toLowerCase() : plain;
    }
  revCache.set(id, r);
  return r;
}
export function toPlain(s: string, o: { upsideDown?: boolean; marks?: boolean } = {}): string {
  let t = s.normalize('NFKC');
  const r = reverseMap(['negCircled', 'negSquared', 'regional', 'smallCaps', 'superscript', 'subscript']);
  t = [...t].map((c) => r[c] ?? c).join('');
  t = t.replace(/\u200b/g, '');
  if (o.marks !== false)
    t = t
      .normalize('NFD')
      .replace(/(\P{M})([\u0300-\u036f\u0489\u20d0-\u20ff]+)/gu, (_, c, marks) => {
        // Lines through, under and over the letter go first. Then a real accent joins its letter (é), and a loose mark means glitch text.
        const [letter, ...loose] = (c + marks.replace(/[\u0305\u0330\u0332-\u0337]/g, '')).normalize('NFC');
        return loose.every((m) => m === '\u0338') ? letter : c;
      })
      .normalize('NFC')
      .replace(/[\u0300-\u036f\u0489\u20d0-\u20ff]/g, '');
  if (o.upsideDown) {
    const u = reverseMap(['upside'], true);
    t = [...t].reverse().map((c) => u[c] ?? c).join('');
  }
  return t;
}

// --- invisible characters -----------------------------------------------------------------------------
export const INVISIBLES: { cp: number; name: string; note: string }[] = [
  { cp: 0x3164, name: 'Hangul Filler', note: 'Looks blank and is treated as a letter. Works for empty names in many games, WhatsApp and Instagram.' },
  { cp: 0x2800, name: 'Braille Pattern Blank', note: 'A visible-width blank. Good for empty lines in bios and captions.' },
  { cp: 0x200b, name: 'Zero Width Space', note: 'No width at all. Allows line breaks inside long words.' },
  { cp: 0x200c, name: 'Zero Width Non-Joiner', note: 'Stops letters joining (used in Hindi, Persian, emoji sequences).' },
  { cp: 0x200d, name: 'Zero Width Joiner', note: 'Joins characters, e.g. in emoji like 👩\u200d💻.' },
  { cp: 0x2060, name: 'Word Joiner', note: 'Zero width; prevents a line break at its position.' },
  { cp: 0xfeff, name: 'Zero Width No-Break Space (BOM)', note: 'Zero width; also used as a byte order mark.' },
  { cp: 0x00a0, name: 'No-Break Space', note: 'Looks like a normal space but never breaks a line.' },
  { cp: 0x2003, name: 'Em Space', note: 'A wide space (1 em). Useful for indentation in plain-text posts.' },
  { cp: 0x2002, name: 'En Space', note: 'Half an em wide.' },
  { cp: 0x2009, name: 'Thin Space', note: 'A narrow space, e.g. between numbers and units.' },
  { cp: 0x200a, name: 'Hair Space', note: 'The narrowest space.' },
  { cp: 0x3000, name: 'Ideographic Space', note: 'Full-width space used in CJK text.' },
  { cp: 0x115f, name: 'Hangul Choseong Filler', note: 'Blank character accepted by some apps that reject spaces.' },
  { cp: 0x180e, name: 'Mongolian Vowel Separator', note: 'Zero width in modern fonts.' },
];
