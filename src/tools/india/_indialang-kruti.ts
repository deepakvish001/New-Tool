/**
 * Kruti Dev 010 ⇄ Unicode Devanagari.
 * Kruti Dev stores Hindi as ordinary Windows-1252 characters drawn in *visual* order:
 * "f" (ि) is typed before its consonant and "Z" (reph) after the whole syllable.
 * Decoding: longest-match token table, then half-form joining, then ि and reph reordering.
 * Encoding: parses Unicode into syllables and writes them back in visual order.
 */

const H = '्';
const NUKTA = '़';
const I_SLOT = '\uE001'; // ि waiting for its consonant cluster
const IN_SLOT = '\uE002'; // ि + ं waiting for its cluster
const REPH = '\uE003'; // reph written after the syllable

/** Kruti Dev code → Unicode (or a slot). Half forms end in halant; "half + k" becomes the full letter. */
const K2U: Record<string, string> = {
  // Danda, digits
  AA: '॥', A: '।', å: '०', ƒ: '१', '„': '२', '…': '३', '†': '४', '‡': '५', ˆ: '६', '‰': '७', Š: '८', '‹': '९',
  // Independent vowels
  v: 'अ', vk: 'आ', b: 'इ', bZ: 'ई', Ã: 'ई', 'b±': 'ईं', m: 'उ', Å: 'ऊ', _: 'ऋ', ',': 'ए', ',s': 'ऐ', vks: 'ओ', vkS: 'औ',
  vkW: 'ऑ', 'v‚': 'ऑ', vW: 'ऍ', '¬': 'ॐ',
  // Consonants: full and half
  d: 'क', D: 'क्', '[': 'ख्', x: 'ग', X: 'ग्', '?': 'घ्', Ä: 'घ', '³': 'ङ',
  p: 'च', P: 'च्', N: 'छ', t: 'ज', T: 'ज्', '>': 'झ', '÷': 'झ्', Ö: 'झ्', '¥': 'ञ',
  V: 'ट', B: 'ठ', M: 'ड', '<': 'ढ', '.': 'ण्',
  r: 'त', R: 'त्', F: 'थ्', n: 'द', '/': 'ध्', è: 'ध्', Ë: 'ध्', u: 'न', U: 'न्',
  i: 'प', I: 'प्', Q: 'फ', '¶': 'फ्', c: 'ब', C: 'ब्', H: 'भ्', Ò: 'भ', e: 'म', E: 'म्',
  ';': 'य', '¸': 'य्', j: 'र', y: 'ल', Y: 'ल्', G: 'ळ', o: 'व', O: 'व्',
  "'": 'श्', Ü: 'श्', '"': 'ष्', l: 'स', L: 'स्', g: 'ह', º: 'ह्',
  // Conjuncts
  '{': 'क्ष्', '=': 'त्र', '«': 'त्र्', K: 'ज्ञ', J: 'श्र', '|': 'द्य', '}': 'द्व', ')': 'द्ध', í: 'द्द', Ì: 'द्द', æ: 'द्र',
  ç: 'प्र', Á: 'प्र', Ø: 'क्र', Ý: 'फ्र', Ù: 'त्त्', é: 'न्न', '™': 'न्न्', ô: 'क्क', ä: 'क्त',
  à: 'ह्न', á: 'ह्य', ã: 'ह्म', ºz: 'ह्र', ê: 'ट्ट', Í: 'ट्ट', ë: 'ट्ठ', Î: 'ट्ठ', ì: 'ड्ड', Ï: 'ड्ड', ï: 'ड्ढ', Ô: 'ड्ढ',
  z: '्र', ª: '्र', î: '्य', Ó: '्य',
  â: 'हृ', '–': 'दृ', '—': 'कृ', Ñ: 'कृ', '#': 'रु', ':': 'रू',
  // Matras and signs
  k: 'ा', f: I_SLOT, h: 'ी', È: 'ीं', q: 'ु', w: 'ू', '`': 'ृ', s: 'े', S: 'ै', '‚': 'ॉ', W: 'ॅ',
  a: 'ं', '¡': 'ँ', '•': 'ऽ', '·': 'ऽ', '∙': 'ऽ', '~': H, '+': NUKTA,
  Z: REPH, '±': REPH + 'ं', Æ: REPH + I_SLOT, Ç: IN_SLOT, É: REPH + IN_SLOT, Ê: 'ी' + REPH,
  // Punctuation
  '^': '‘', '*': '’', Þ: '“', ß: '”', '(': ';', '¼': '(', '½': ')', '¿': '{', À: '}', '¾': '=', '-': '.', '&': '-', µ: '–',
  Œ: '॰', ñ: '॰', ']': ',', '@': '/', '\\': '?', $: '+', '%': 'ः',
};
const MAX = Math.max(...Object.keys(K2U).map((k) => k.length));

const C = '[क-हऩऱऴ]' + NUKTA + '?';
const CLUSTER = `${C}(?:${H}${C})*`;
const RE_I = new RegExp(`${REPH}?[${I_SLOT}${IN_SLOT}](${CLUSTER})`, 'g');
const RE_REPH = new RegExp(`(${CLUSTER})([ािीुूृेैोौॅॉंँ]*)${REPH}`, 'g');

/** Words that end in a real visarga. Any other word-final "%" is read as a colon. */
const VISARGA =
  /^(?:अ|अत|यत|स्वत|मूलत|फलत|सर्वत|वस्तुत|अंतत|अन्तत|अंशत|पूर्णत|मुख्यत|सामान्यत|साधारणत|विशेषत|संभवत|सम्भवत|स्वभावत|प्रथमत|परिणामत|नियमत|विधित|कार्यत|तत्वत|तत्त्वत|प्रधानत|प्रमुखत|निश्चयत|क्रमश|अक्षरश|शब्दश|शतश|कोटिश|पुन|प्राय|छ|नम|दु|नि|अन्त|अंत|प्रात|शांति|शान्ति|भुव|तप|अध)$/;

export interface KrutiOpts {
  /** "%" draws both the colon and the visarga. When true, "नाम%" becomes "नाम:", "अत%" becomes "अतः" and "50%" stays. */
  smartColon?: boolean;
}

export function krutiToUnicode(src: string, o: KrutiOpts = {}): string {
  // Word processors often "correct" ' and " into curly quotes, which breaks श and ष.
  const text = src
    .replace(/(^|[^\s“”‘’])[‘’](?=[A-Za-z;[/?.¸])|[‘’](?=k)/g, "$1'")
    .replace(/(^|[^\s“”‘’])[“”](?=[A-Za-z;[/?.¸])|[“”](?=k)/g, '$1"')
    .replace(/sas/g, 'sa')
    .replace(/a{2,}/g, 'a')
    .replace(/Z{2,}/g, 'Z');
  let out = '';
  for (let i = 0; i < text.length; ) {
    let len = Math.min(MAX, text.length - i);
    for (; len > 0; len--) {
      const u = K2U[text.slice(i, i + len)];
      if (u !== undefined && Object.prototype.hasOwnProperty.call(K2U, text.slice(i, i + len))) {
        out += u;
        break;
      }
    }
    if (len === 0) {
      out += text[i];
      len = 1;
    }
    i += len;
  }
  out = out
    .replace(/़्/g, '़्') // nukta belongs before the halant
    .replace(/््+/g, '्')
    .replace(/्ा/g, '') // half letter + vertical bar = full letter
    .replace(/ा{2,}/g, 'ा') // "=kk" is a common slip for त्रा
    .replace(/ाे/g, 'ो')
    .replace(/ाै/g, 'ौ')
    .replace(/ा[ॅॉ]/g, 'ॉ');
  // ि: move after its consonant cluster (reph written in front moves with it).
  out = out.replace(RE_I, (m, cl: string) => {
    const reph = m[0] === REPH ? 'र्' : '';
    return reph + cl + 'ि' + (m.includes(IN_SLOT) ? 'ं' : '');
  });
  // Reph: move in front of the cluster it was written after.
  out = out.replace(RE_REPH, 'र्$1$2');
  out = out
    .split(IN_SLOT).join('िं')
    .split(I_SLOT).join('ि')
    .split(REPH).join('र्')
    .replace(/([ंँ])([ािीुूृेैोौॅॉ]+)/g, '$2$1')
    .replace(/िा/g, 'ि') // "f=k" typed for त्रि
    .replace(/ाे/g, 'ो')
    .replace(/ाै/g, 'ौ');
  if (o.smartColon !== false) {
    out = out.replace(/ः(?![\u0900-\u097F])/g, (m, at: number, all: string) => {
      if (/[0-9०-९]/.test(all[at - 1] ?? '')) return '%'; // "50%" set in an English font
      const w = /[\u0900-\u097F]*$/.exec(all.slice(0, at))![0];
      return VISARGA.test(w) ? 'ः' : ':';
    });
  }
  return out.normalize('NFC');
}

// --- Unicode → Kruti Dev ------------------------------------------------------------------
/** Full (vowel-carrying) glyphs for a cluster. */
const FULL: Record<string, string> = {
  क: 'd', ख: '[k', ग: 'x', घ: '?k', ङ: '³', च: 'p', छ: 'N', ज: 't', झ: '>', ञ: '¥', ट: 'V', ठ: 'B', ड: 'M', ढ: '<', ण: '.k',
  त: 'r', थ: 'Fk', द: 'n', ध: '/k', न: 'u', प: 'i', फ: 'Q', ब: 'c', भ: 'Hk', म: 'e', य: ';', र: 'j', ल: 'y', ळ: 'G', व: 'o',
  श: "'k", ष: '"k', स: 'l', ह: 'g', क़: 'd+', ख़: '[+k', ग़: 'x+', ज़: 't+', ड़: 'M+', ढ़: '<+', फ़: 'Q+', य़: ';+',
  ऩ: 'u+', ऱ: 'j+', ऴ: 'G+',
  'क्ष': '{k', 'त्र': '=', 'ज्ञ': 'K', 'श्र': 'J', 'द्य': '|', 'द्व': '}', 'द्ध': ')', 'द्द': 'í', 'द्र': 'æ', 'प्र': 'ç', 'क्र': 'Ø', 'फ्र': 'Ý',
  'त्त': 'Ùk', 'न्न': 'é', 'ह्न': 'à', 'ह्य': 'á', 'ह्म': 'ã', 'ह्र': 'ºz', 'ट्ट': 'ê', 'ट्ठ': 'ë', 'ड्ड': 'ì', 'ड्ढ': 'ï',
  'ट्र': 'Vª', 'ठ्र': 'Bª', 'ड्र': 'Mª', 'ढ्र': '<ª', 'छ्र': 'Nª', 'ट्य': 'Vî', 'ठ्य': 'Bî', 'ड्य': 'Mî', 'ढ्य': '<î', 'छ्य': 'Nî',
};
/** Half glyphs (consonant that joins the next one). Letters missing here use the visible halant "~". */
const HALF: Record<string, string> = {
  क: 'D', ख: '[', ग: 'X', घ: '?', च: 'P', ज: 'T', झ: '÷', ण: '.', त: 'R', थ: 'F', ध: '/', न: 'U', प: 'I', फ: '¶', ब: 'C',
  भ: 'H', म: 'E', य: '¸', ल: 'Y', व: 'O', श: "'", ष: '"', स: 'L', ह: 'º', क़: 'D+', ख़: '[+', ग़: 'X+', ज़: 'T+', फ़: '¶+',
  'क्ष': '{', 'त्र': '«','त्त': 'Ù', 'न्न': '™',
};
const nfcKeys = (m: Record<string, string>) => new Map(Object.entries(m).map(([k, v]) => [k.normalize('NFC'), v]));
const FULL_M = nfcKeys(FULL);
const HALF_M = nfcKeys(HALF);

const MATRA: Record<string, string> = {
  'ा': 'k', 'ी': 'h', 'ु': 'q', 'ू': 'w', 'ृ': '`', 'े': 's', 'ै': 'S', 'ो': 'ks', 'ौ': 'kS', 'ॉ': 'kW', 'ॅ': 'W',
};
const OTHER: Record<string, string> = {
  अ: 'v', आ: 'vk', इ: 'b', ई: 'bZ', उ: 'm', ऊ: 'Å', ऋ: '_', ए: ',', ऐ: ',s', ओ: 'vks', औ: 'vkS', ऑ: 'vkW', ऍ: 'vW', ॲ: 'vW', ॐ: '¬',
  'ं': 'a', 'ँ': '¡', 'ः': '%', 'ऽ': '·', '्': '~', '़': '+', 'ि': 'f',
  '।': 'A', '॥': 'AA', '॰': 'Œ', '०': 'å', '१': 'ƒ', '२': '„', '३': '…', '४': '†', '५': '‡', '६': 'ˆ', '७': '‰', '८': 'Š', '९': '‹',
  ',': ']', '.': '-', '-': '&', '–': 'µ', '—': 'µ', '?': '\\', '/': '@', ';': '(', ':': '%', '(': '¼', ')': '½', '[': '¼', ']': '½',
  '{': '¿', '}': 'À', '=': '¾', '+': '$', '‘': '^', '’': '*', '“': 'Þ', '”': 'ß', '…': '---', '₹': '#-',
  ...MATRA,
};

function clusterToKruti(cons: string[], trailingHalant: boolean): string {
  let out = '';
  for (let i = 0; i < cons.length; ) {
    let used = 0;
    for (let len = Math.min(3, cons.length - i); len > 0 && !used; len--) {
      const key = cons.slice(i, i + len).join(H);
      const last = i + len === cons.length && !trailingHalant;
      const full = FULL_M.get(key);
      const half = HALF_M.get(key);
      if (last && full !== undefined) {
        out += full;
        used = len;
      } else if (!last && half !== undefined && cons[i + len] !== 'र') {
        out += half;
        used = len;
      } else if (len === 2 && cons[i + 1] === 'र' && FULL_M.has(cons[i])) {
        out += (full ?? FULL_M.get(cons[i])! + 'z') + (last ? '' : '~');
        used = 2;
      } else if (!last && full !== undefined && (len > 1 || cons[i + len] !== 'र' || i + len === cons.length)) {
        out += half ?? full + '~';
        used = len;
      }
    }
    if (!used) {
      out += (FULL_M.get(cons[i]) ?? cons[i]) + (i + 1 < cons.length || trailingHalant ? '~' : '');
      used = 1;
    }
    i += used;
  }
  return out;
}

export function unicodeToKruti(src: string): string {
  const text = src
    .normalize('NFC')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/"([^"\n]*)"/g, '“$1”')
    .replace(/(^|[\s(“])'([^'\n]*)'/g, '$1‘$2’')
    .replace(/'/g, '’')
    .replace(/"/g, '”');
  const re = new RegExp(`(${CLUSTER})(${H}?)([ािीुूृेैोौॅॉ]?)([ंँः]*)|([\\s\\S])`, 'g');
  let out = '';
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m[5] !== undefined) {
      out += Object.prototype.hasOwnProperty.call(OTHER, m[5]) ? OTHER[m[5]] : m[5];
      continue;
    }
    let cons = m[1].split(H);
    const halant = !!m[2];
    let matra = m[3];
    const signs = [...m[4]].map((c) => OTHER[c]).join('');
    let reph = false;
    if (cons.length > 1 && cons[0] === 'र') {
      reph = true;
      cons = cons.slice(1);
    }
    const key = cons.length === 1 ? cons[0] + matra : '';
    let body: string;
    if (!halant && (key === 'रु' || key === 'रू' || key === 'हृ' || key === 'दृ' || key === 'कृ')) {
      body = { रु: '#', रू: ':', हृ: 'â', दृ: '–', कृ: 'Ñ' }[key]!;
      matra = '';
    } else body = clusterToKruti(cons, halant);
    const pre = matra === 'ि' ? 'f' : '';
    out += pre + body + (matra && matra !== 'ि' ? MATRA[matra] : '') + (reph ? 'Z' : '') + signs;
  }
  return out;
}

/** Characters that have no Hindi glyph in Kruti Dev and will look wrong in that font. */
export function unsupportedInKruti(src: string): string[] {
  return [...new Set(src.match(/[A-Za-z%&*<>_#@$^~`|\\]/g) ?? [])];
}
