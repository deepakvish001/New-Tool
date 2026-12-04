/**
 * Phonetic Roman → Devanagari (Hindi) transliteration.
 * Our own rule table, loosely ITRANS-compatible but friendlier for casual typing:
 *   namaste → नमस्ते, bharat → भरत, kRShNa → कृष्ण, gyaan (dictionary) → ज्ञान.
 * Capital letters select retroflex/long forms (T ट, D ड, N ण, Sh ष, A आ, I ई, U ऊ) unless caseInsensitive is on.
 */

type Tok =
  | { k: 'c'; dev: string } // consonant (with inherent a)
  | { k: 'v'; ind: string; mat: string } // vowel: independent form, matra
  | { k: 'm'; dev: string } // modifier: anusvara, chandrabindu, visarga (attach after a syllable)
  | { k: 'x'; dev: string } // other output (halant, danda, om)
  | { k: 'raw'; dev: string };

const VOWELS: [string, string, string][] = [
  ['a', 'अ', ''],
  ['aa', 'आ', 'ा'],
  ['A', 'आ', 'ा'],
  ['i', 'इ', 'ि'],
  ['ii', 'ई', 'ी'],
  ['ee', 'ई', 'ी'],
  ['I', 'ई', 'ी'],
  ['u', 'उ', 'ु'],
  ['uu', 'ऊ', 'ू'],
  ['oo', 'ऊ', 'ू'],
  ['U', 'ऊ', 'ू'],
  ['RRi', 'ऋ', 'ृ'],
  ['R^i', 'ऋ', 'ृ'],
  ['RRI', 'ॠ', 'ॄ'],
  ['e', 'ए', 'े'],
  ['ei', 'ए', 'े'],
  ['ai', 'ऐ', 'ै'],
  ['E', 'ऐ', 'ै'],
  ['o', 'ओ', 'ो'],
  ['au', 'औ', 'ौ'],
  ['ou', 'औ', 'ौ'],
  ['O', 'ऑ', 'ॉ'],
];

const CONSONANTS: [string, string][] = [
  ['k', 'क'], ['kh', 'ख'], ['g', 'ग'], ['gh', 'घ'], ['~N', 'ङ'], ['N^', 'ङ'],
  ['c', 'च'], ['ch', 'च'], ['chh', 'छ'], ['Ch', 'छ'], ['j', 'ज'], ['jh', 'झ'], ['~n', 'ञ'], ['JN', 'ञ'],
  ['T', 'ट'], ['Th', 'ठ'], ['D', 'ड'], ['Dh', 'ढ'], ['N', 'ण'],
  ['t', 'त'], ['th', 'थ'], ['d', 'द'], ['dh', 'ध'], ['n', 'न'],
  ['p', 'प'], ['ph', 'फ'], ['b', 'ब'], ['bh', 'भ'], ['m', 'म'],
  ['y', 'य'], ['r', 'र'], ['l', 'ल'], ['v', 'व'], ['w', 'व'],
  ['sh', 'श'], ['Sh', 'ष'], ['shh', 'ष'], ['S', 'श'], ['s', 'स'], ['h', 'ह'],
  ['x', 'क्ष'], ['ksh', 'क्ष'], ['kSh', 'क्ष'], ['GY', 'ज्ञ'], ['jny', 'ज्ञ'], ['dny', 'ज्ञ'],
  // Nukta forms
  ['q', 'क़'], ['K', 'ख़'], ['G', 'ग़'], ['z', 'ज़'], ['Z', 'ज़'], ['f', 'फ़'], ['R', 'ड़'], ['Rh', 'ढ़'], ['L', 'ळ'],
];

const MODS: [string, Tok][] = [
  ['M', { k: 'm', dev: 'ं' }],
  ['.n', { k: 'm', dev: 'ं' }],
  ['.N', { k: 'm', dev: 'ँ' }],
  ['~', { k: 'm', dev: 'ँ' }],
  ['H', { k: 'm', dev: 'ः' }],
  ['.h', { k: 'x', dev: '्' }],
  ['.a', { k: 'x', dev: 'ऽ' }],
  ['||', { k: 'x', dev: '॥' }],
  ['|', { k: 'x', dev: '।' }],
  ['OM', { k: 'x', dev: 'ॐ' }],
  ['AUM', { k: 'x', dev: 'ॐ' }],
];

interface Rule {
  key: string;
  tok: Tok;
}
const RULES: Rule[] = [
  ...VOWELS.map(([key, ind, mat]) => ({ key, tok: { k: 'v', ind, mat } as Tok })),
  ...CONSONANTS.map(([key, dev]) => ({ key, tok: { k: 'c', dev } as Tok })),
  ...MODS.map(([key, tok]) => ({ key, tok })),
].sort((a, b) => b.key.length - a.key.length);
const MAXLEN = Math.max(...RULES.map((r) => r.key.length));
const RULE_MAP = new Map(RULES.map((r) => [r.key, r.tok]));

const HALANT = '्';
const DEV_DIGITS = '०१२३४५६७८९';

/** Common words where phonetic rules alone give an unusual spelling. */
export const DICTIONARY: Record<string, string> = {
  main: 'मैं', mai: 'मैं', mein: 'में', me: 'में', hai: 'है', hain: 'हैं', ho: 'हो', hoon: 'हूँ', hun: 'हूँ', hu: 'हूँ',
  tha: 'था', thi: 'थी', the: 'थे', nahi: 'नहीं', nahin: 'नहीं', nahee: 'नहीं', nahin_: 'नहीं', kya: 'क्या', kyu: 'क्यों',
  kyon: 'क्यों', kyun: 'क्यों', kaise: 'कैसे', kaisa: 'कैसा', kaisi: 'कैसी', kahan: 'कहाँ', kab: 'कब', kaun: 'कौन',
  kis: 'किस', kisi: 'किसी', koi: 'कोई', kuch: 'कुछ', sab: 'सब', aur: 'और', ya: 'या', ki: 'की', ka: 'का', ke: 'के',
  ko: 'को', se: 'से', par: 'पर', pe: 'पे', bhi: 'भी', hi: 'ही', to: 'तो', yah: 'यह', yeh: 'यह', ye: 'ये', vah: 'वह',
  woh: 'वह', wo: 'वो', vo: 'वो', yahan: 'यहाँ', wahan: 'वहाँ', vahan: 'वहाँ', ab: 'अब', jab: 'जब', tab: 'तब',
  aap: 'आप', ap: 'आप', tum: 'तुम', tu: 'तू', hum: 'हम', ham: 'हम', mera: 'मेरा', meri: 'मेरी', mere: 'मेरे',
  tera: 'तेरा', teri: 'तेरी', tere: 'तेरे', apna: 'अपना', apni: 'अपनी', apne: 'अपने', uska: 'उसका', uski: 'उसकी',
  unka: 'उनका', unki: 'उनकी', hamara: 'हमारा', hamari: 'हमारी', tumhara: 'तुम्हारा', accha: 'अच्छा', achha: 'अच्छा',
  acha: 'अच्छा', achchha: 'अच्छा', bahut: 'बहुत', bahot: 'बहुत', dhanyavad: 'धन्यवाद', dhanyawad: 'धन्यवाद',
  shukriya: 'शुक्रिया', namaste: 'नमस्ते', namaskar: 'नमस्कार', pyar: 'प्यार', pyaar: 'प्यार', dost: 'दोस्त',
  ghar: 'घर', paani: 'पानी', pani: 'पानी', khana: 'खाना', din: 'दिन', raat: 'रात', rat: 'रात', aaj: 'आज', kal: 'कल',
  samay: 'समय', log: 'लोग', bharat: 'भारत', hindi: 'हिंदी', hindustan: 'हिंदुस्तान', desh: 'देश', duniya: 'दुनिया',
  jeevan: 'जीवन', jivan: 'जीवन', zindagi: 'ज़िंदगी', dil: 'दिल', maa: 'माँ', pita: 'पिता', bhai: 'भाई', behan: 'बहन',
  bahan: 'बहन', beta: 'बेटा', beti: 'बेटी', kripya: 'कृपया', krupaya: 'कृपया', kripaya: 'कृपया', krishna: 'कृष्ण',
  krishn: 'कृष्ण', shri: 'श्री', shree: 'श्री', ram: 'राम', sita: 'सीता', ganesh: 'गणेश', guru: 'गुरु', gyan: 'ज्ञान',
  gyaan: 'ज्ञान', vigyan: 'विज्ञान', vigyaan: 'विज्ञान', prashn: 'प्रश्न', prashna: 'प्रश्न', uttar: 'उत्तर',
  sahi: 'सही', galat: 'ग़लत', ji: 'जी', haan: 'हाँ', han: 'हाँ', naa: 'ना', na: 'न', chahiye: 'चाहिए', chahie: 'चाहिए',
  kijiye: 'कीजिए', kijie: 'कीजिए', liye: 'लिए', lie: 'लिए', gaya: 'गया', gayi: 'गई', gaye: 'गए', karna: 'करना',
  karo: 'करो', kar: 'कर', raha: 'रहा', rahi: 'रही', rahe: 'रहे', sakta: 'सकता', sakte: 'सकते', sakti: 'सकती',
  wala: 'वाला', wali: 'वाली', wale: 'वाले', angrezi: 'अंग्रेज़ी', kitab: 'किताब', sundar: 'सुंदर', swagat: 'स्वागत',
  svagat: 'स्वागत', janm: 'जन्म', shubh: 'शुभ', badhai: 'बधाई', mubarak: 'मुबारक', sapna: 'सपना', mann: 'मन',
  samajh: 'समझ', baat: 'बात', baaten: 'बातें', sath: 'साथ', saath: 'साथ', pehle: 'पहले', pahle: 'पहले', baad: 'बाद',
  abhi: 'अभी', kabhi: 'कभी', sabhi: 'सभी', phir: 'फिर', fir: 'फिर', lekin: 'लेकिन', kyunki: 'क्योंकि', kyonki: 'क्योंकि',
  agar: 'अगर', magar: 'मगर', jaise: 'जैसे', waise: 'वैसे', vaise: 'वैसे', sirf: 'सिर्फ़', bas: 'बस', thoda: 'थोड़ा',
  thodi: 'थोड़ी', jyada: 'ज़्यादा', zyada: 'ज़्यादा', ek: 'एक', do: 'दो', teen: 'तीन', char: 'चार', paanch: 'पाँच',
  panch: 'पाँच', chhah: 'छह', saat: 'सात', aath: 'आठ', nau: 'नौ', das: 'दस', sau: 'सौ', hazar: 'हज़ार', hazaar: 'हज़ार',
  lakh: 'लाख', crore: 'करोड़', karod: 'करोड़', rupaye: 'रुपये', rupee: 'रुपये', paisa: 'पैसा', paise: 'पैसे',
  sarkar: 'सरकार', kaam: 'काम', naam: 'नाम', shaadi: 'शादी', shadi: 'शादी', parivar: 'परिवार', bachche: 'बच्चे',
  bachcha: 'बच्चा', ladka: 'लड़का', ladki: 'लड़की', ladke: 'लड़के', padhai: 'पढ़ाई', padhna: 'पढ़ना', bada: 'बड़ा',
  badi: 'बड़ी', bade: 'बड़े', chhota: 'छोटा', chhoti: 'छोटी', sadak: 'सड़क', pahad: 'पहाड़', ped: 'पेड़',
  // Words that really end in a short i (the smart ending would otherwise lengthen them).
  shanti: 'शांति', shaanti: 'शांति', shakti: 'शक्ति', bhakti: 'भक्ति', sthiti: 'स्थिति', gati: 'गति', niti: 'नीति',
  neeti: 'नीति', jati: 'जाति', jaati: 'जाति', prakriti: 'प्रकृति', sanskriti: 'संस्कृति', kavi: 'कवि', ravi: 'रवि',
  muni: 'मुनि', yadi: 'यदि', aadi: 'आदि', adi: 'आदि', ityadi: 'इत्यादि', tithi: 'तिथि', jyoti: 'ज्योति', kirti: 'कीर्ति',
  buddhi: 'बुद्धि', shuddhi: 'शुद्धि', vidhi: 'विधि', nidhi: 'निधि', hari: 'हरि', pati: 'पति', rashi: 'राशि',
  shashi: 'शशि', rishi: 'ऋषि', kripa: 'कृपा', hriday: 'हृदय', drishti: 'दृष्टि', vriddhi: 'वृद्धि', shruti: 'श्रुति',
  smriti: 'स्मृति', kriti: 'कृति', samiti: 'समिति', sampatti: 'संपत्ति', vyakti: 'व्यक्ति', shreni: 'श्रेणी',
  // Common names and places
  rahul: 'राहुल', priya: 'प्रिया', amit: 'अमित', sunil: 'सुनील', anil: 'अनिल', sanjay: 'संजय', pooja: 'पूजा', neha: 'नेहा',
  mumbai: 'मुंबई', delhi: 'दिल्ली', dilli: 'दिल्ली', kolkata: 'कोलकाता', chennai: 'चेन्नई', bengaluru: 'बेंगलुरु',
  bangalore: 'बैंगलोर', hyderabad: 'हैदराबाद', pune: 'पुणे', jaipur: 'जयपुर', lucknow: 'लखनऊ', india: 'इंडिया',
};

export interface TranslitOpts {
  /** Treat capitals like lowercase (casual typing). */
  caseInsensitive?: boolean;
  /** Word-final "i" after a consonant becomes ी, and final "n" after a long vowel becomes ं. */
  smartEndings?: boolean;
  /** Use the built-in dictionary of common words. */
  dictionary?: boolean;
  /** Output Devanagari digits. */
  devDigits?: boolean;
  /** Convert "." at the end of a sentence into "।". */
  danda?: boolean;
}

function tokenize(word: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < word.length) {
    let matched = false;
    for (let len = Math.min(MAXLEN, word.length - i); len > 0; len--) {
      const t = RULE_MAP.get(word.substr(i, len));
      if (t) {
        out.push(t);
        i += len;
        matched = true;
        break;
      }
    }
    if (!matched) {
      out.push({ k: 'raw', dev: word[i] });
      i++;
    }
  }
  return out;
}

/** Transliterate one run of Latin letters/symbols (no spaces). */
function word(w: string, o: TranslitOpts): string {
  if (o.dictionary !== false) {
    const d = DICTIONARY[w.toLowerCase()];
    if (d && (o.caseInsensitive || /^[a-z][a-z]*$/.test(w) || /^[A-Z][a-z]+$/.test(w))) return d;
  }
  // A capital only at the start (Rahul, Mumbai) is normal capitalisation, not a retroflex letter.
  const src = o.caseInsensitive || /^[A-Z][a-z]+$/.test(w) ? w.toLowerCase() : w;
  const toks = tokenize(src);
  if (o.smartEndings !== false && toks.length >= 2) {
    const last = toks[toks.length - 1];
    const prev = toks[toks.length - 2];
    // Word-final short i after a consonant → long ī (ladki → लड़की, bhi → भी).
    if (last.k === 'v' && last.mat === 'ि' && (prev.k === 'c' || prev.k === 'v')) toks[toks.length - 1] = { k: 'v', ind: 'ई', mat: 'ी' };
    // Final n after a long vowel → anusvara (hain → हैं, mein → में).
    if (last.k === 'c' && last.dev === 'न' && prev.k === 'v' && ['ा', 'ी', 'ू', 'े', 'ै', 'ो', 'ौ'].includes(prev.mat))
      toks[toks.length - 1] = { k: 'm', dev: 'ं' };
  }
  let out = '';
  let pendingConsonant = false;
  let lastDev = '';
  for (const t of toks) {
    if (t.k === 'c') {
      // Flapped ड़/ढ़ never form conjuncts in Hindi: laRkaa → लड़का.
      if (pendingConsonant && lastDev !== 'ड़' && lastDev !== 'ढ़') out += HALANT;
      out += t.dev;
      lastDev = t.dev;
      pendingConsonant = true;
    } else if (t.k === 'v') {
      out += pendingConsonant ? t.mat : t.ind;
      pendingConsonant = false;
    } else if (t.k === 'm') {
      out += t.dev;
      pendingConsonant = false;
    } else if (t.k === 'x') {
      out += t.dev;
      pendingConsonant = false;
    } else {
      const ch = t.dev;
      out += o.devDigits && /[0-9]/.test(ch) ? DEV_DIGITS[Number(ch)] : ch;
      pendingConsonant = false;
    }
  }
  return out;
}

/**
 * Transliterate text. Text inside {curly braces} is kept as-is (for English words, URLs, etc.).
 */
export function transliterate(text: string, o: TranslitOpts = {}): string {
  let out = '';
  const re = /\{([^}]*)\}|([A-Za-z~^.|0-9]+)|([\s\S])/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m[1] !== undefined) out += m[1];
    else if (m[2] !== undefined) {
      let w = m[2];
      // A trailing "." that ends a sentence is punctuation, not part of the word.
      let tail = '';
      while (w.endsWith('.')) {
        tail += '.';
        w = w.slice(0, -1);
      }
      if (/^\.+$/.test(m[2])) {
        out += o.danda ? m[2].replace(/\./g, '।') : m[2];
        continue;
      }
      out += word(w, o);
      if (tail) out += o.danda ? tail.replace('.', '।') : tail;
    } else out += o.devDigits && /[0-9]/.test(m[3]!) ? DEV_DIGITS[Number(m[3])] : m[3];
  }
  return out;
}

/** Reference chart rows for the UI. */
export const CHART = {
  vowels: VOWELS.filter(([k]) => !['ei', 'ou', 'RRI', 'R^i'].includes(k)).map(([k, ind, mat]) => [k, ind, mat ? 'क' + mat : 'क']),
  consonants: CONSONANTS.map(([k, d]) => [k, d]),
  other: MODS.map(([k, t]) => [k, 'dev' in t ? t.dev : '']),
};
