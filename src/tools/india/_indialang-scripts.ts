/**
 * Indian script tables. The nine main Brahmic scripts share one Unicode block layout, so most letters convert by
 * adding a fixed offset; the per-script fixes below cover letters a script lacks and its spelling conventions.
 */

export type ScriptId = 'deva' | 'beng' | 'guru' | 'gujr' | 'orya' | 'taml' | 'telu' | 'knda' | 'mlym';

export const SCRIPTS: { id: ScriptId; label: string; native: string; base: number; lang: string }[] = [
  { id: 'deva', label: 'Devanagari (Hindi, Marathi, Nepali)', native: 'देवनागरी', base: 0x0900, lang: 'hi' },
  { id: 'beng', label: 'Bengali', native: 'বাংলা', base: 0x0980, lang: 'bn' },
  { id: 'guru', label: 'Gurmukhi (Punjabi)', native: 'ਗੁਰਮੁਖੀ', base: 0x0a00, lang: 'pa' },
  { id: 'gujr', label: 'Gujarati', native: 'ગુજરાતી', base: 0x0a80, lang: 'gu' },
  { id: 'orya', label: 'Odia', native: 'ଓଡ଼ିଆ', base: 0x0b00, lang: 'or' },
  { id: 'taml', label: 'Tamil', native: 'தமிழ்', base: 0x0b80, lang: 'ta' },
  { id: 'telu', label: 'Telugu', native: 'తెలుగు', base: 0x0c00, lang: 'te' },
  { id: 'knda', label: 'Kannada', native: 'ಕನ್ನಡ', base: 0x0c80, lang: 'kn' },
  { id: 'mlym', label: 'Malayalam', native: 'മലയാളം', base: 0x0d00, lang: 'ml' },
];
export const scriptOf = (id: string) => SCRIPTS.find((s) => s.id === id) ?? SCRIPTS[0];

const HAL = '्';
const NUK = '़';

/** Replacements applied on Devanagari before the offset shift. */
const PRE: Record<Exclude<ScriptId, 'deva'>, [RegExp, string][]> = {
  beng: [[/व/g, 'ब'], [/[ळऴ]/g, 'ल'], [/ऱ/g, 'र'], [/[ऍॲ]/g, 'अ्या'], [/ॅ/g, '्या'], [/ऑ/g, 'अ'], [/ॉ/g, ''], [/([^डढय])़/g, '$1'], [/[ऎ]/g, 'ए'], [/ऒ/g, 'ओ'], [/ॆ/g, 'े'], [/ॊ/g, 'ो']],
  guru: [[/ऋ/g, 'रि'], [/ॠ/g, 'री'], [/ृ/g, '्रि'], [/ॄ/g, '्री'], [/ऌ/g, 'लि'], [/ऴ/g, 'ळ'], [/ऱ/g, 'र'], [/[ऍॲऎ]/g, 'ए'], [/ॅ/g, 'ै'], [/ॆ/g, 'े'], [/ऑ/g, 'आ'], [/ॉ/g, 'ा'], [/ऒ/g, 'ओ'], [/ॊ/g, 'ो'], [/ऽ/g, ''], [/([^खगजफडढलस])़/g, '$1']],
  gujr: [[/ऎ/g, 'ए'], [/ऒ/g, 'ओ'], [/ॆ/g, 'े'], [/ॊ/g, 'ो'], [/ऱ/g, 'र'], [/ऴ/g, 'ळ'], [/ॲ/g, 'ऍ']],
  orya: [[/व/g, 'ब'], [/ऴ/g, 'ळ'], [/ऱ/g, 'र'], [/[ऍॲ]/g, 'आ'], [/ॅ/g, 'ा'], [/ऑ/g, 'अ'], [/ॉ/g, ''], [/ऎ/g, 'ए'], [/ऒ/g, 'ओ'], [/ॆ/g, 'े'], [/ॊ/g, 'ो'], [/([^डढय])़/g, '$1']],
  taml: [
    [/फ़/g, 'ः\uE010प'], [/ड़/g, 'ट'], [/ढ़/g, 'ट'], [/़/g, ''], [/क्ष/g, 'क\uE011ष'], [/[खगघ]/g, 'क'], [/छ/g, 'च'], [/झ/g, 'ज'], [/[ठडढ]/g, 'ट'], [/[थदध]/g, 'त'], [/[फबभ]/g, 'प'],
    [/ऋ/g, 'रु'], [/ॠ/g, 'रू'], [/ृ/g, '्रु'], [/ॄ/g, '्रू'], [/ऌ/g, 'लु'], [/[ऍॲ]/g, 'ऎ'], [/ॅ/g, 'ॆ'], [/ऑ/g, 'आ'], [/ॉ/g, 'ा'], [/ऽ/g, ''], [/ँ/g, 'न्'], [/\uE011/g, '्'],
  ],
  telu: [[/़/g, ''], [/ऴ/g, 'ळ'], [/[ऍॲ]/g, 'ऎ'], [/ॅ/g, 'ॆ'], [/ऑ/g, 'आ'], [/ॉ/g, 'ा']],
  knda: [[/([^जफ])़/g, '$1'], [/ऴ/g, 'ळ'], [/[ऍॲ]/g, 'ऎ'], [/ॅ/g, 'ॆ'], [/ऑ/g, 'आ'], [/ॉ/g, 'ा'], [/ँ/g, 'ं']],
  mlym: [[/़/g, ''], [/[ऍॲ]/g, 'ऎ'], [/ॅ/g, 'ॆ'], [/ऑ/g, 'ओ'], [/ॉ/g, 'ो'], [/ँ/g, 'ं']],
};
const OM: Partial<Record<ScriptId, string>> = { beng: 'ওঁ', guru: 'ਓਂ', orya: 'ଓଁ', telu: 'ఓం', knda: 'ಓಂ', mlym: 'ഓം' };

/** ं before a stop → the nasal letter of that stop's class (needed for Tamil, usual in Bengali and Odia). */
const homorganic = (s: string) =>
  s
    .replace(/ं(?=[कखगघ])/g, 'ङ्')
    .replace(/ं(?=[चछजझ])/g, 'ञ्')
    .replace(/ं(?=[टठडढ])/g, 'ण्')
    .replace(/ं(?=[तथदध])/g, 'न्')
    .replace(/ं(?=[पफबभ])/g, 'म्');

const ASPIRATED: Record<string, string> = { ख: 'क', घ: 'ग', छ: 'च', झ: 'ज', ठ: 'ट', ढ: 'ड', थ: 'त', ध: 'द', फ: 'प', भ: 'ब' };
const unaspirate = (c: string) => ASPIRATED[c] ?? c;

function gurmukhi(s: string): string {
  s = s
    .replace(/ङ्(?=[कखगघ])|ञ्(?=[चछजझ])|ण्(?=[टठडढ])|न्(?=[तथदधन])|म्(?=[पफबभम])/g, 'ं')
    // Double consonants are written with an addak (ੱ) before a single letter.
    .replace(/([क-ह])्(?=([क-ह]))/g, (m, a: string, b: string) => (a === unaspirate(b) && !'रहव'.includes(b) ? '\u0A71' : m))
    .replace(/ढ़/g, '\u0A5C\u0A4D\u0A39')
    .replace(/ड़/g, '\u0A5C')
    // Only ਰ, ਹ and ਵ are written below another letter; other clusters are spelled out.
    .replace(/्(?![रहव])/g, '')
    .replace(/[शष]/g, 'स़');
  // Nasal sign: tippi (ੰ) after a bare consonant, ਿ ੁ ੂ, ਅ and ਇ; bindi (ਂ) elsewhere.
  return s.replace(/(.?)[ंँ]/gu, (_m, p: string) => p + (/[\u0A5Cक-ह़िुूअइ]/.test(p) ? '\u0A70' : '\u0A02'));
}

const DIGITS = /[०-९]/g;

/** Devanagari text → another script. `typed` skips spelling adjustments that only suit converted Hindi. */
export function fromDeva(text: string, script: ScriptId, typed = false): string {
  let s = text.normalize('NFC');
  if (script === 'deva') return s.replace(/ऎ/g, 'ए').replace(/ऒ/g, 'ओ').replace(/ॆ/g, 'े').replace(/ॊ/g, 'ो').replace(/ऱ(?!्)/g, 'र').normalize('NFC');
  const base = scriptOf(script).base;
  s = s.replace(/ऩ/g, 'न');
  if (OM[script]) s = s.replace(/ॐ/g, OM[script]!);
  if (script === 'taml' || script === 'beng' || script === 'orya' || script === 'mlym') s = homorganic(s);
  for (const [re, to] of PRE[script]) s = s.replace(re, to);
  // य inside a word is য় / ୟ, not the "ja"-sounding য / ଯ.
  if (script === 'beng' && !typed) s = s.replace(/([\u0900-\u094C\u0950-\u0963])य(?!़)/g, '$1य़');
  if (script === 'orya') s = s.replace(/([\u0900-\u0963])य़?/g, (_m, p: string) => p + '\u0B5F').replace(/य़/g, 'य');
  if (script === 'guru') s = gurmukhi(s);
  if (script === 'taml') s = s.replace(/ं/g, 'म्').replace(/\uE010/g, '');
  s = s.replace(/[\u0901-\u0963\u0966-\u096F]/g, (c) => {
    const t = String.fromCodePoint(c.charCodeAt(0) - 0x0900 + base);
    return /\p{Cn}/u.test(t) ? c : t;
  });
  if (script === 'taml') s = s.replace(/([\u0B80-\u0BFF])\u0BA8(?!\u0BCD\u0BA4)/g, '$1\u0BA9').replace(/([\u0B80-\u0BFF])\u0BA8(?!\u0BCD\u0BA4)/g, '$1\u0BA9');
  if (script === 'mlym') {
    s = s.replace(/\u0D4C/g, '\u0D57').replace(/മ്(?![\u0D00-\u0D7F\u200C])/g, 'ം');
    s = chillu(s);
  }
  return s.normalize('NFC');
}

const CHILLU: Record<string, string> = { ണ: 'ൺ', ന: 'ൻ', ര: 'ർ', ല: 'ൽ', ള: 'ൾ' };
/** Malayalam word-final (and pre-consonant ര) consonants use chillu letters. */
function chillu(s: string): string {
  return s
    .replace(/([ണനരലള])്(?![\u0D00-\u0D7F\u200C\u200D])/g, (_m, c: string) => CHILLU[c])
    .replace(/ര്(?=[ക-ഹ])(?![യരവ])/g, 'ർ')
    .replace(/([ലള])്(?=[കഖഗഘചഛജടഡതഥദധപഫബഭസ])/g, (_m, c: string) => CHILLU[c]);
}

/** Any supported script → Devanagari (each character by its own block, so mixed text works). */
export function toDeva(text: string, only?: ScriptId): string {
  const s = text
    .normalize('NFC')
    .replace(/ৎ/g, 'त्').replace(/ৰ/g, 'र').replace(/ৱ/g, 'व')
    .replace(/ਸ਼/g, 'श').replace(/ੴ/g, 'ॐ').replace(/[ੰਂ]/g, 'ं').replace(/ੜ/g, 'ड़')
    .replace(/ੱ([ਕ-ਹ])/g, (_m, c: string) => {
      const d = String.fromCharCode(c.charCodeAt(0) - 0x100);
      return unaspirate(d) + HAL + d;
    })
    .replace(/ੱ/g, '')
    .replace(/ୱ/g, 'व').replace(/ୟ/g, 'य').replace(/ଵ/g, 'व')
    .replace(/ஃ(?=ப)ப/g, 'फ़').replace(/ன/g, 'न').replace(/ೞ/g, 'ऴ')
    .replace(/[ൺൻർൽൾൿ]/g, (c) => ({ ൺ: 'ण्', ൻ: 'न्', ർ: 'र्', ൽ: 'ल्', ൾ: 'ळ्', ൿ: 'क्' })[c]!)
    .replace(/ൗ/g, 'ौ');
  let out = '';
  for (const ch of s) {
    const cp = ch.codePointAt(0)!;
    if (cp >= 0x0980 && cp <= 0x0d7f) {
      const base = cp - (cp % 0x80);
      const id = SCRIPTS.find((x) => x.base === base)?.id;
      if (id && (!only || only === id)) {
        const d = String.fromCodePoint(cp - base + 0x0900);
        out += /[\u0900-\u0963\u0966-\u096F]/.test(d) ? d : ch;
        continue;
      }
    }
    out += ch;
  }
  return out.replace(/य़/g, 'य').normalize('NFC');
}

/** Count letters of each supported script and return the most common one. */
export function dominantScript(text: string): ScriptId | null {
  let best: ScriptId | null = null;
  let max = 0;
  for (const s of SCRIPTS) {
    let n = 0;
    for (const ch of text) {
      const c = ch.codePointAt(0)!;
      if (c >= s.base && c < s.base + 0x80 && c !== 0x964 && c !== 0x965) n++;
    }
    if (n > max) {
      max = n;
      best = s.id;
    }
  }
  return best;
}

export function toAsciiDigits(s: string): string {
  return s.replace(DIGITS, (c) => String(c.charCodeAt(0) - 0x966));
}

// --- Devanagari → Roman --------------------------------------------------------------------
type RomanStyle = 'hinglish' | 'iast' | 'itrans';
export interface RomanOpts {
  style: RomanStyle;
  /** Hinglish only: write long vowels as aa / ee / oo. */
  longVowels?: boolean;
  /** Drop the silent "a" the way Hindi is spoken (राम → ram). */
  dropSchwa?: boolean;
  capitalize?: boolean;
}

const CONS: Record<string, [string, string, string]> = {
  क: ['k', 'k', 'k'], ख: ['kh', 'kh', 'kh'], ग: ['g', 'g', 'g'], घ: ['gh', 'gh', 'gh'], ङ: ['n', 'ṅ', '~N'],
  च: ['ch', 'c', 'ch'], छ: ['chh', 'ch', 'Ch'], ज: ['j', 'j', 'j'], झ: ['jh', 'jh', 'jh'], ञ: ['n', 'ñ', '~n'],
  ट: ['t', 'ṭ', 'T'], ठ: ['th', 'ṭh', 'Th'], ड: ['d', 'ḍ', 'D'], ढ: ['dh', 'ḍh', 'Dh'], ण: ['n', 'ṇ', 'N'],
  त: ['t', 't', 't'], थ: ['th', 'th', 'th'], द: ['d', 'd', 'd'], ध: ['dh', 'dh', 'dh'], न: ['n', 'n', 'n'],
  प: ['p', 'p', 'p'], फ: ['ph', 'ph', 'ph'], ब: ['b', 'b', 'b'], भ: ['bh', 'bh', 'bh'], म: ['m', 'm', 'm'],
  य: ['y', 'y', 'y'], र: ['r', 'r', 'r'], ल: ['l', 'l', 'l'], ळ: ['l', 'ḷ', 'L'], व: ['v', 'v', 'v'],
  श: ['sh', 'ś', 'sh'], ष: ['sh', 'ṣ', 'Sh'], स: ['s', 's', 's'], ह: ['h', 'h', 'h'],
  क़: ['q', 'q', 'q'], ख़: ['kh', 'ḵẖ', 'K'], ग़: ['g', 'ġ', 'G'], ज़: ['z', 'z', 'z'], ड़: ['d', 'ṛ', '.D'], ढ़: ['dh', 'ṛh', '.Dh'],
  फ़: ['f', 'f', 'f'], य़: ['y', 'ẏ', 'Y'], ऩ: ['n', 'ṉ', 'n'], ऱ: ['r', 'ṟ', 'R'], ऴ: ['zh', 'ḻ', 'zh'],
};
const CONS_M = new Map(Object.entries(CONS).map(([k, v]) => [k.normalize('NFC'), v]));
/** Independent vowel → matra, and roman forms [casual, casual long, IAST, ITRANS]. */
const VOW: Record<string, [string, string, string, string, string]> = {
  अ: ['', 'a', 'a', 'a', 'a'], आ: ['ा', 'a', 'aa', 'ā', 'A'], इ: ['ि', 'i', 'i', 'i', 'i'], ई: ['ी', 'i', 'ee', 'ī', 'I'],
  उ: ['ु', 'u', 'u', 'u', 'u'], ऊ: ['ू', 'u', 'oo', 'ū', 'U'], ऋ: ['ृ', 'ri', 'ri', 'ṛ', 'RRi'], ॠ: ['ॄ', 'ri', 'ree', 'ṝ', 'RRI'],
  ऌ: ['ॢ', 'lri', 'lri', 'ḷ', 'LLi'], ए: ['े', 'e', 'e', 'e', 'e'], ऐ: ['ै', 'ai', 'ai', 'ai', 'ai'], ओ: ['ो', 'o', 'o', 'o', 'o'],
  औ: ['ौ', 'au', 'au', 'au', 'au'], ऑ: ['ॉ', 'o', 'o', 'ŏ', '.o'], ऍ: ['ॅ', 'e', 'e', 'ĕ', '.e'], ऎ: ['ॆ', 'e', 'e', 'ĕ', 'e'], ऒ: ['ॊ', 'o', 'o', 'ŏ', 'o'],
};
const MATRA_TO_IND = new Map(Object.entries(VOW).filter(([, v]) => v[0]).map(([k, v]) => [v[0], k]));

/** Everyday words whose usual Hinglish spelling differs from the letter-by-letter one. */
const CASUAL: Record<string, string> = {
  यह: 'yeh', वह: 'woh', ये: 'ye', वे: 've', में: 'mein', मैं: 'main', हूँ: 'hoon', हूं: 'hoon', नहीं: 'nahin', और: 'aur', हैं: 'hain', है: 'hai', न: 'na', व: 'va',
  प्रगति: 'pragati', कृपया: 'kripya', हिंदी: 'hindi', हिन्दी: 'hindi', दिल्ली: 'dilli', सिंह: 'singh', उर्दू: 'urdu', बहन: 'behen', पहले: 'pehle', शहर: 'shehar',
};
const CASUAL_M = new Map(Object.entries(CASUAL).map(([k, v]) => [k.normalize('NFC'), v]));

interface Syl {
  cons: string[];
  /** Independent form of the vowel, or '' when silent (halant or deleted schwa). */
  v: string;
  mod: string;
}

function syllables(word: string): Syl[] {
  const out: Syl[] = [];
  const chars = [...word];
  for (let i = 0; i < chars.length; ) {
    const syl: Syl = { cons: [], v: '', mod: '' };
    if (VOW[chars[i]]) syl.v = chars[i++];
    else if (/[क-हऩऱऴ]/.test(chars[i])) {
      for (;;) {
        let c = chars[i++];
        if (chars[i] === NUK) c += chars[i++];
        syl.cons.push(c);
        if (chars[i] !== HAL) break;
        i++;
        while (chars[i] === '\u200D' || chars[i] === '\u200C') i++;
        if (!chars[i] || !/[क-हऩऱऴ]/.test(chars[i])) {
          syl.v = '\uE000'; // explicit halant: no vowel
          break;
        }
      }
      if (syl.v === '\uE000') syl.v = '';
      else if (MATRA_TO_IND.has(chars[i])) syl.v = MATRA_TO_IND.get(chars[i++])!;
      else syl.v = 'अ';
    } else {
      i++; // stray sign
      continue;
    }
    while (chars[i] && /[ंँः]/.test(chars[i])) syl.mod += chars[i++];
    out.push(syl);
  }
  return out;
}

function deleteSchwas(syls: Syl[]) {
  const n = syls.length;
  if (n < 2) return;
  const bare = (s: Syl) => s.v === 'अ' && s.cons.length > 0 && !s.mod;
  const last = syls[n - 1];
  if (bare(last)) {
    const c = last.cons;
    const l = c[c.length - 1];
    const p = c[c.length - 2];
    const keep = c.length > 1 && l !== p && (l === 'य' || ('रलवन'.includes(l) && p !== 'र'));
    if (!keep) last.v = '';
  }
  for (let i = n - 2; i > 0; i--) {
    const s = syls[i];
    const next = syls[i + 1];
    if (!bare(s) || s.cons.length > 1 || !syls[i - 1].v || syls[i - 1].v === '') continue;
    if (!next.v || next.cons.length !== 1) continue;
    if (next.cons[0] === 'ह') continue; // जगहें → jagahen
    if (i + 1 === n - 1 && (next.v === 'इ' || next.v === 'उ')) continue; // प्रगति, सहमति
    s.v = '';
  }
}

function romanWord(word: string, o: RomanOpts): string {
  const casual = o.style === 'hinglish';
  if (casual && !o.longVowels && CASUAL_M.has(word)) return CASUAL_M.get(word)!;
  const syls = syllables(word);
  if (o.dropSchwa) deleteSchwas(syls);
  const ci = casual ? 0 : o.style === 'iast' ? 1 : 2;
  const vi = casual ? (o.longVowels ? 2 : 1) : o.style === 'iast' ? 3 : 4;
  let out = '';
  syls.forEach((s, i) => {
    for (let k = 0; k < s.cons.length; k++) {
      const c = s.cons[k];
      if (casual && c === 'ज' && s.cons[k + 1] === 'ञ') {
        out += 'gy';
        k++;
        continue;
      }
      // च्छ → "chchh" reads badly; casual spelling is "chh".
      if (casual && c === 'च' && s.cons[k + 1] === 'छ') {
        out += 'c';
        continue;
      }
      out += CONS_M.get(c)?.[ci] ?? c;
    }
    if (s.v) out += VOW[s.v][vi];
    const nextC = syls[i + 1]?.cons[0] ?? '';
    for (const m of s.mod) {
      if (m === 'ः') out += casual ? 'h' : o.style === 'iast' ? 'ḥ' : 'H';
      else if (o.style === 'iast') out += m === 'ँ' ? 'm̐' : 'ṃ';
      else if (o.style === 'itrans') out += m === 'ँ' ? '.N' : 'M';
      else out += m === 'ं' && /[पफबभमव]/.test(nextC) ? 'm' : 'n';
    }
  });
  return out;
}

export function devaToRoman(text: string, o: RomanOpts): string {
  let s = text.normalize('NFC').replace(/[\u0904-\u0939\u0958-\u0961\u0972\u0929\u0931\u0934][\u0900-\u0903\u0905-\u094F\u0958-\u0963\u0972\u200C\u200D]*/g, (w) =>
    romanWord(w.replace(/ॲ/g, 'ऍ'), o),
  );
  s = toAsciiDigits(s)
    .replace(/ॐ/g, o.style === 'iast' ? 'oṃ' : o.style === 'itrans' ? 'OM' : 'Om')
    .replace(/ऽ/g, o.style === 'itrans' ? '.a' : "'")
    .replace(/॥/g, o.style === 'hinglish' ? '.' : '||')
    .replace(/।/g, o.style === 'hinglish' ? '.' : '|')
    .replace(/॰/g, '.');
  if (o.style === 'hinglish') s = s.replace(/\s+\./g, '.');
  if (o.capitalize && o.style !== 'itrans') s = s.replace(/(^|[.!?\n|]\s*)(\p{Ll})/gu, (_m, a: string, b: string) => a + b.toUpperCase());
  return s;
}

/** Hindi leaves the final "a" silent (भारत = bhaarat). South Indian scripts need a halant there. */
export function markSilentEndings(text: string): string {
  return text.normalize('NFC').replace(/(?<=[\u0900-\u0963])([क-ह]़?)(?![\u0900-\u0963\u200C\u200D])/g, (m, c: string, at: number, all: string) =>
    all[at - 1] === HAL && /^[यरलवन]/.test(c) ? m : c + HAL,
  );
}

/** Split into written syllables (aksharas): consonant cluster + matra + signs, or an independent vowel. */
export function aksharas(text: string): string[] {
  const s = text.normalize('NFC');
  return (
    s.match(
      /[\u0900-\u0DFF]*?(?:[\u0915-\u0939\u0929\u0931\u0934]\u093C?(?:\u094D[\u200C\u200D]?[\u0915-\u0939\u0929\u0931\u0934]\u093C?)*\u094D?[\u093E-\u094C\u0962\u0963]*[\u0900-\u0903]*|[\u0904-\u0914\u0950\u0960\u0961\u0972][\u0900-\u0903]*)|\P{M}\p{M}*/gu,
    ) ?? []
  );
}
