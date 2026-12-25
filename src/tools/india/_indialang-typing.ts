/**
 * Phonetic Roman typing for Indian languages.
 * Each language has a table of key sequences → Devanagari-coded sounds; one assembler joins them into syllables and
 * `fromDeva` writes the result in the target script. A small word list fixes everyday words with irregular spelling.
 */
import { fromDeva, type ScriptId } from './_indialang-scripts';

const HAL = '्';
const MATRA: Record<string, string> = {
  अ: '', आ: 'ा', इ: 'ि', ई: 'ी', उ: 'ु', ऊ: 'ू', ऋ: 'ृ', ॠ: 'ॄ', ऌ: 'ॢ', ए: 'े', ऐ: 'ै', ओ: 'ो', औ: 'ौ', ऑ: 'ॉ', ऍ: 'ॅ', ॲ: 'ॅ', ऎ: 'ॆ', ऒ: 'ॊ',
};
export type RuleMap = Record<string, string>;

const COMMON: RuleMap = {
  k: 'क', kh: 'ख', g: 'ग', gh: 'घ', ch: 'च', c: 'च', chh: 'छ', Ch: 'छ', j: 'ज', jh: 'झ', T: 'ट', Th: 'ठ', D: 'ड', Dh: 'ढ', N: 'ण',
  t: 'त', th: 'थ', d: 'द', dh: 'ध', n: 'न', p: 'प', ph: 'फ', f: 'फ', b: 'ब', bh: 'भ', m: 'म', y: 'य', r: 'र', l: 'ल', L: 'ळ', v: 'व', w: 'व',
  sh: 'श', S: 'श', Sh: 'ष', shh: 'ष', s: 'स', h: 'ह', x: 'क्ष', ksh: 'क्ष', kSh: 'क्ष', q: 'क', z: 'ज', '~N': 'ङ', '~n': 'ञ',
  a: 'अ', aa: 'आ', A: 'आ', i: 'इ', ii: 'ई', ee: 'ई', I: 'ई', u: 'उ', uu: 'ऊ', oo: 'ऊ', U: 'ऊ', RRi: 'ऋ', RRI: 'ॠ',
  e: 'ए', ai: 'ऐ', o: 'ओ', au: 'औ', ou: 'औ',
  M: 'ं', '~': 'ँ', H: 'ः', '^': HAL, '|': '।', '||': '॥', OM: 'ॐ',
};
/** South Indian languages separate short and long e / o. */
const SOUTH: RuleMap = { ...COMMON, e: 'ऎ', E: 'ए', ea: 'ए', ae: 'ए', o: 'ऒ', O: 'ओ', oa: 'ओ', jny: 'ज्ञ', gny: 'ज्ञ' };

export interface LangConfig {
  slug: string;
  name: string;
  native: string;
  script: ScriptId;
  lang: string;
  rules: RuleMap;
  /** Alternative key layouts (Sanskrit). */
  schemes?: { value: string; label: string; rules: RuleMap }[];
  /** Consonants at the end of a word carry a visible halant (Tamil, Telugu, Kannada, Malayalam, Sanskrit). */
  finalHalant?: boolean;
  /** n / m before a stop: write the anusvara sign, or the matching nasal letter. */
  nasal: 'anusvara' | 'letter' | 'none';
  /** Friendly endings: final i → ī, final a after a single consonant → ā, etc. */
  ending?: (deva: string, roman: string) => string;
  danda: boolean;
  words: Record<string, string>;
  sample: string;
  tips: string[];
}

const words = (s: string): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const pair of s.trim().split(/\s*,\s*/)) {
    const i = pair.indexOf(' ');
    if (i > 0) out[pair.slice(0, i)] = pair.slice(i + 1);
  }
  return out;
};

/** Marathi / Gujarati / Punjabi / Nepali casual spelling: "mera" ends in a long ā, "Maharashtra" does not. */
const northEnding = (longU: boolean) => (d: string, roman: string) => {
  if (/[^aeiouAIU]a$/.test(roman) && /[क-हळ]़?$/.test(d) && d.length > 1 && !/्[क-हळ]़?$/.test(d)) return d + 'ा';
  if (/[^aeiou]i$/.test(roman) && d.endsWith('ि')) return d.slice(0, -1) + 'ी';
  if (longU && /[^aeiou]u$/.test(roman) && d.endsWith('ु')) return d.slice(0, -1) + 'ू';
  return d;
};

const ITRANS: RuleMap = {
  ...COMMON, ch: 'च', Ch: 'छ', chh: 'छ', LLi: 'ऌ', 'R^i': 'ऋ', 'R^I': 'ॠ', sh: 'श', Sh: 'ष', JN: 'ञ', GY: 'ज्ञ', "'": 'ऽ',
};
const IAST: RuleMap = {
  a: 'अ', ā: 'आ', i: 'इ', ī: 'ई', u: 'उ', ū: 'ऊ', ṛ: 'ऋ', ṝ: 'ॠ', ḷ: 'ऌ', e: 'ए', ai: 'ऐ', o: 'ओ', au: 'औ', ṃ: 'ं', ṁ: 'ं', ḥ: 'ः', 'm̐': 'ँ', "'": 'ऽ', '’': 'ऽ',
  k: 'क', kh: 'ख', g: 'ग', gh: 'घ', ṅ: 'ङ', c: 'च', ch: 'छ', j: 'ज', jh: 'झ', ñ: 'ञ', ṭ: 'ट', ṭh: 'ठ', ḍ: 'ड', ḍh: 'ढ', ṇ: 'ण',
  t: 'त', th: 'थ', d: 'द', dh: 'ध', n: 'न', p: 'प', ph: 'फ', b: 'ब', bh: 'भ', m: 'म', y: 'य', r: 'र', l: 'ल', v: 'व', ś: 'श', ṣ: 'ष', s: 'स', h: 'ह',
  '|': '।', '||': '॥',
};
const HK: RuleMap = {
  a: 'अ', A: 'आ', i: 'इ', I: 'ई', u: 'उ', U: 'ऊ', R: 'ऋ', RR: 'ॠ', lR: 'ऌ', e: 'ए', ai: 'ऐ', o: 'ओ', au: 'औ', M: 'ं', H: 'ः', "'": 'ऽ',
  k: 'क', kh: 'ख', g: 'ग', gh: 'घ', G: 'ङ', c: 'च', ch: 'छ', j: 'ज', jh: 'झ', J: 'ञ', T: 'ट', Th: 'ठ', D: 'ड', Dh: 'ढ', N: 'ण',
  t: 'त', th: 'थ', d: 'द', dh: 'ध', n: 'न', p: 'प', ph: 'फ', b: 'ब', bh: 'भ', m: 'म', y: 'य', r: 'र', l: 'ल', v: 'व', z: 'श', S: 'ष', s: 'स', h: 'ह',
  '|': '।', '||': '॥',
};

export const LANGS: LangConfig[] = [
  {
    slug: 'marathi-typing', name: 'Marathi', native: 'मराठी', script: 'deva', lang: 'mr', nasal: 'anusvara', danda: false,
    rules: { ...COMMON, Ru: 'ऋ', zh: 'झ', dny: 'ज्ञ', jny: 'ज्ञ', E: 'ॲ', O: 'ऑ' },
    ending: northEnding(true),
    words: words(
      'ahe आहे, ahat आहात, ahes आहेस, raahato राहतो, rahato राहतो, aahe आहे, ahet आहेत, namaskar नमस्कार, namaste नमस्ते, mi मी, me मी, tu तू, to तो, ti ती, te ते, he हे, hi ही, ha हा, aani आणि, ani आणि, nahi नाही, naahi नाही, kay काय, kaay काय, kasa कसा, kasha कशा, kase कसे, kashi कशी, majha माझा, mazha माझा, maza माझा, majhe माझे, mazhe माझे, maze माझे, majhi माझी, mazhi माझी, mazi माझी, tujha तुझा, tujhe तुझे, tujhi तुझी, naav नाव, nav नाव, marathi मराठी, maharashtra महाराष्ट्र, mumbai मुंबई, pune पुणे, aamhi आम्ही, amhi आम्ही, tumhi तुम्ही, aapan आपण, apan आपण, aai आई, baba बाबा, ghar घर, pani पाणी, paani पाणी, khup खूप, khoop खूप, chan छान, chhan छान, dhanyavad धन्यवाद, dhanyawad धन्यवाद, abhari आभारी, aaj आज, udya उद्या, kal काल, kuthe कुठे, ithe इथे, tithe तिथे, bara बरा, bare बरे, mhanje म्हणजे, mhanun म्हणून, pan पण, shala शाळा, vel वेळ, jevan जेवण, karto करतो, karte करते, jato जातो, jate जाते, zala झाला, zali झाली, zale झाले, shivaji शिवाजी, maharaj महाराज, ganpati गणपती, bappa बप्पा, morya मोरया, jay जय, jai जय, hind हिंद',
    ),
    sample: 'namaskar! majhe nav Sachin ahe. mi Pune shaharaat raahato.\ntumhi kase ahat? khup dhanyavad.',
    tips: ['ळ is capital L: "shaaLaa" → शाळा, and ण is capital N: "paaNii" → पाणी.', 'ॲ is E and ऑ is O, for English loan words: "DOkTar" → डॉक्टर, "bEnk" → बॅंक.', 'ज्ञ is dny or jny: "dnyaan" → ज्ञान.'],
  },
  {
    slug: 'gujarati-typing', name: 'Gujarati', native: 'ગુજરાતી', script: 'gujr', lang: 'gu', nasal: 'anusvara', danda: false,
    rules: { ...COMMON, Ru: 'ऋ', gny: 'ज्ञ', jny: 'ज्ञ', E: 'ऍ', O: 'ऑ', z: 'झ' },
    ending: northEnding(false),
    words: words(
      'kem કેમ, lakhu લખું, lakhun લખું, raho રહો, cho છો, chho છો, chhe છે, che છે, chhu છું, chhun છું, chu છું, hu હું, hun હું, tame તમે, ame અમે, tu તું, te તે, ae એ, a આ, ane અને, maru મારું, mari મારી, maro મારો, mara મારા, tamaru તમારું, tamari તમારી, tamaro તમારો, naam નામ, nam નામ, namaste નમસ્તે, gujarati ગુજરાતી, gujarat ગુજરાત, majama મજામાં, majaamaa મજામાં, saru સારું, saaru સારું, nathi નથી, nahi નહીં, shu શું, shun શું, su શું, kya ક્યાં, kyare ક્યારે, kevi કેવી, kevu કેવું, ghar ઘર, pani પાણી, paani પાણી, aabhar આભાર, abhar આભાર, dhanyavad ધન્યવાદ, jay જય, jai જય, shri શ્રી, shree શ્રી, krishna કૃષ્ણ, ma મા, maa મા, bapa બાપા, bhai ભાઈ, ben બેન, bahen બહેન, aaje આજે, kale કાલે, amdavad અમદાવાદ, ahmedabad અમદાવાદ, surat સુરત, vadodara વડોદરા, rajkot રાજકોટ, khub ખૂબ, sundar સુંદર, thayu થયું, karo કરો, avo આવો, aavo આવો, avjo આવજો, aavjo આવજો, navratri નવરાત્રી, garba ગરબા',
    ),
    sample: 'kem chho? maru naam Priya chhe. hu gujarati lakhu chhu.\ntame kya raho chho? khub aabhar!',
    tips: ['ળ is capital L: "maLavuM" → મળવું. ણ is capital N.', 'M gives the anusvara dot: "huM" → હું.', 'n or m before another consonant becomes the dot: "sundar" → સુંદર.'],
  },
  {
    slug: 'bengali-typing', name: 'Bengali', native: 'বাংলা', script: 'beng', lang: 'bn', nasal: 'letter', danda: true,
    rules: {
      ...COMMON, a: 'आ', aa: 'आ', A: 'आ', o: 'अ', O: 'ओ', oo: 'उ', rri: 'ऋ', OI: 'ऐ', oi: 'ऐ', OU: 'औ', ou: 'औ', au: 'औ', ai: 'आइ', e: 'ए', E: 'ऍ',
      c: 'च', ch: 'छ', chh: 'छ', z: 'य', y: 'य़', Y: 'य़', R: 'ड़', Rh: 'ढ़', v: 'भ', w: 'व', ng: 'ं', NG: 'ङ', NJ: 'ञ', gg: 'ज्ञ', kkh: 'क्ष', S: 'श', Z: '्य',
    },
    ending: (d, roman) => (/[^aeiouAEIOU]o$/.test(roman) && /[क-ह]़?$/.test(d) && !/्[क-ह]़?$/.test(d) && d.length > 1 ? d + 'ो' : d),
    words: words(
      'ami আমি, likhte লিখতে, likhi লিখি, pari পারি, tomake তোমাকে, amake আমাকে, amra আমরা, tumi তুমি, tomra তোমরা, tomar তোমার, amar আমার, apni আপনি, apnar আপনার, amader আমাদের, tomader তোমাদের, se সে, tara তারা, bhalo ভালো, valo ভালো, bhalobashi ভালোবাসি, valobashi ভালোবাসি, bhalobasa ভালোবাসা, achi আছি, achhi আছি, achen আছেন, acho আছো, ache আছে, achhe আছে, kemon কেমন, bangla বাংলা, bangladesh বাংলাদেশ, bengali বাঙালি, bangali বাঙালি, dhonnobad ধন্যবাদ, dhanyabad ধন্যবাদ, nomoskar নমস্কার, namaskar নমস্কার, ki কী, keno কেন, kothay কোথায়, kobe কবে, ke কে, ebong এবং, ar আর, na না, nei নেই, hya হ্যাঁ, hyan হ্যাঁ, haa হ্যাঁ, nam নাম, naam নাম, ma মা, baba বাবা, bhai ভাই, bon বোন, bari বাড়ি, jol জল, pani পানি, bhat ভাত, mach মাছ, kolkata কলকাতা, dhaka ঢাকা, aj আজ, aaj আজ, kal কাল, din দিন, rat রাত, onek অনেক, khub খুব, sundor সুন্দর, shundor সুন্দর, korbo করব, korchi করছি, jabo যাব, jai যাই, rabindranath রবীন্দ্রনাথ, thakur ঠাকুর, sonar সোনার, shonar সোনার, bondhu বন্ধু, desh দেশ, boi বই, puja পূজা, durga দুর্গা, shubho শুভ, noboborsho নববর্ষ',
    ),
    sample: 'nomoskar! amar nam Riya. ami bangla likhte pari.\nami tomake bhalobashi. apni kemon achen?',
    tips: ['Type o for the built-in vowel (অ) and a for আ: "kolom" → কলম, "kaka" → কাকা.', 'Two consonants together join. Put o or _ between them to keep them apart: "am_ra" → আমরা.', 'ড় is R, ং is ng, ৎ is t^, ্য is Z (or y after a consonant), ক্ষ is kkh.'],
  },
  {
    slug: 'punjabi-typing', name: 'Punjabi', native: 'ਪੰਜਾਬੀ', script: 'guru', lang: 'pa', nasal: 'anusvara', danda: true,
    rules: { ...COMMON, f: 'फ़', z: 'ज़', K: 'ख़', G: 'ग़', R: 'ड़', Rh: 'ढ़', E: 'ऐ' },
    ending: northEnding(true),
    words: words(
      'sat ਸਤਿ, chandigarh ਚੰਡੀਗੜ੍ਹ, jalandhar ਜਲੰਧਰ, sundar ਸੁੰਦਰ, sri ਸ੍ਰੀ, shri ਸ੍ਰੀ, akal ਅਕਾਲ, akaal ਅਕਾਲ, ki ਕੀ, haal ਹਾਲ, hal ਹਾਲ, hai ਹੈ, han ਹਨ, haan ਹਾਂ, ji ਜੀ, main ਮੈਂ, mai ਮੈਂ, tusi ਤੁਸੀਂ, tusin ਤੁਸੀਂ, tuhada ਤੁਹਾਡਾ, tuhadi ਤੁਹਾਡੀ, tuhade ਤੁਹਾਡੇ, mera ਮੇਰਾ, meri ਮੇਰੀ, mere ਮੇਰੇ, naam ਨਾਮ, naa ਨਾਂ, naan ਨਾਂ, assi ਅਸੀਂ, asi ਅਸੀਂ, punjabi ਪੰਜਾਬੀ, panjabi ਪੰਜਾਬੀ, punjab ਪੰਜਾਬ, panjab ਪੰਜਾਬ, nahi ਨਹੀਂ, nahin ਨਹੀਂ, te ਤੇ, ate ਅਤੇ, da ਦਾ, di ਦੀ, de ਦੇ, nu ਨੂੰ, nun ਨੂੰ, vich ਵਿੱਚ, wich ਵਿੱਚ, ton ਤੋਂ, to ਤੋਂ, kiven ਕਿਵੇਂ, kive ਕਿਵੇਂ, kithe ਕਿੱਥੇ, kitthe ਕਿੱਥੇ, kiddan ਕਿੱਦਾਂ, vadhia ਵਧੀਆ, vadiya ਵਧੀਆ, changa ਚੰਗਾ, ghar ਘਰ, pani ਪਾਣੀ, paani ਪਾਣੀ, dhanvad ਧੰਨਵਾਦ, dhannvaad ਧੰਨਵਾਦ, dhanwad ਧੰਨਵਾਦ, shukriya ਸ਼ੁਕਰੀਆ, waheguru ਵਾਹਿਗੁਰੂ, vaheguru ਵਾਹਿਗੁਰੂ, guru ਗੁਰੂ, singh ਸਿੰਘ, kaur ਕੌਰ, khalsa ਖ਼ਾਲਸਾ, amritsar ਅੰਮ੍ਰਿਤਸਰ, ludhiana ਲੁਧਿਆਣਾ, ajj ਅੱਜ, aj ਅੱਜ, kal ਕੱਲ੍ਹ, bahut ਬਹੁਤ, pyar ਪਿਆਰ, pyaar ਪਿਆਰ, dost ਦੋਸਤ, veer ਵੀਰ, bebe ਬੇਬੇ, ikk ਇੱਕ, ik ਇੱਕ, do ਦੋ, rab ਰੱਬ, rabb ਰੱਬ',
    ),
    sample: 'sat sri akal ji! mera naam Harpreet hai.\ntusi kiven ho? main vadhia haan. dhanvad!',
    tips: ['Double a consonant for the addak: "sachchaa" → ਸੱਚਾ, "pakkaa" → ਪੱਕਾ.', 'ੜ is capital R: "gaaRii" → ਗਾੜੀ. ਣ is capital N.', 'Tippi ੰ and bindi ਂ are chosen for you from M or a nasal before a consonant.'],
  },
  {
    slug: 'tamil-typing', name: 'Tamil', native: 'தமிழ்', script: 'taml', lang: 'ta', nasal: 'letter', danda: false, finalHalant: true,
    rules: {
      ...SOUTH, t: 'ट', T: 'ट', th: 'त', tth: 'त्त', d: 'ट', D: 'ट', dh: 'त', zh: 'ऴ', z: 'ऴ', R: 'ऱ', rr: 'ऱ्ऱ', s: 'च', S: 'स', ss: 'स्स', sh: 'ष', Sh: 'ष', j: 'ज', nj: 'ञ्च', ny: 'ञ', nn: 'न्न',
      ndr: 'न्ऱ', tr: 'ऱ्ऱ', nR: 'न्ऱ', h: 'ह', f: 'फ़', chh: 'च', w: 'व', W: 'व', srii: 'स्री', sri: 'स्री',
    },
    words: words(
      'vanakkam வணக்கம், nandri நன்றி, naan நான், nan நான், nee நீ, neenga நீங்கள், neengal நீங்கள், ningal நீங்கள், en என், enna என்ன, eppadi எப்படி, epadi எப்படி, irukkirirgal இருக்கிறீர்கள், irukkingal இருக்கிறீர்கள், irukkeenga இருக்கீங்க, irukku இருக்கு, irukiren இருக்கிறேன், irukkiren இருக்கிறேன், peyar பெயர், per பேர், tamil தமிழ், thamizh தமிழ், tamizh தமிழ், thamil தமிழ், tamilnadu தமிழ்நாடு, nadu நாடு, chennai சென்னை, madurai மதுரை, kovai கோவை, india இந்தியா, amma அம்மா, appa அப்பா, anna அண்ணா, akka அக்கா, thambi தம்பி, thangai தங்கை, veedu வீடு, vidu வீடு, thanni தண்ணீர், thanneer தண்ணீர், nalla நல்ல, nallaa நல்லா, illai இல்லை, ille இல்ல, aam ஆம், aamaa ஆமா, intha இந்த, andha அந்த, indha இந்த, antha அந்த, enge எங்கே, engey எங்கே, eppo எப்போ, indru இன்று, naalai நாளை, nerru நேற்று, netru நேற்று, romba ரொம்ப, anbu அன்பு, kadhal காதல், kaadhal காதல், pongal பொங்கல், murugan முருகன், sivan சிவன், un உன், unga உங்க, ungal உங்கள், engal எங்கள், avan அவன், aval அவள், avar அவர், neram நேரம், kaalai காலை, maalai மாலை, vaanga வாங்க, vaazhga வாழ்க, vaazhthukkal வாழ்த்துக்கள்',
    ),
    sample: 'vanakkam! en peyar Kumaar. naan tamil pEsuvEn.\nneengal eppadi irukkirirgal? romba nandri.',
    tips: ['th or dh gives த; t or d gives ட (த at the start of a word). Type tth for த்த: "muttham" → முத்தம்.', 'ழ is zh, ள is L, ற is R, ண is N: "vaazhkkai" → வாழ்க்கை.', 'e and o are short; use E or ae and O or oa for long ஏ and ஓ. s gives ச, S gives ஸ.'],
  },
  {
    slug: 'telugu-typing', name: 'Telugu', native: 'తెలుగు', script: 'telu', lang: 'te', nasal: 'anusvara', danda: false, finalHalant: true,
    rules: { ...SOUTH, R: 'ऱ' },
    words: words(
      'namaskaram నమస్కారం, namaskaaram నమస్కారం, nenu నేను, neenu నేను, nuvvu నువ్వు, meeru మీరు, miru మీరు, naa నా, na నా, mee మీ, mi మీ, peru పేరు, telugu తెలుగు, thelugu తెలుగు, ela ఎలా, elaa ఎలా, unnaru ఉన్నారు, unnaaru ఉన్నారు, unnavu ఉన్నావు, unnanu ఉన్నాను, unnaanu ఉన్నాను, undi ఉంది, bagunnanu బాగున్నాను, bagunnaru బాగున్నారు, baagunnaaru బాగున్నారు, bagundi బాగుంది, baagundi బాగుంది, dhanyavadalu ధన్యవాదాలు, dhanyavaadaalu ధన్యవాదాలు, emi ఏమి, enti ఏంటి, em ఏం, ekkada ఎక్కడ, eppudu ఎప్పుడు, enduku ఎందుకు, ledu లేదు, kaadu కాదు, kadu కాదు, avunu అవును, idi ఇది, adi అది, amma అమ్మ, nanna నాన్న, naanna నాన్న, anna అన్న, akka అక్క, illu ఇల్లు, neellu నీళ్ళు, neeru నీరు, annam అన్నం, hyderabad హైదరాబాద్, telangana తెలంగాణ, andhra ఆంధ్ర, vijayawada విజయవాడ, tirupati తిరుపతి, chala చాలా, chaalaa చాలా, manchi మంచి, mariyu మరియు, eeroju ఈరోజు, ee ఈ, aa ఆ, repu రేపు, ninna నిన్న, prema ప్రేమ, vastanu వస్తాను, velthanu వెళ్తాను, ugadi ఉగాది, subhakankshalu శుభాకాంక్షలు, rama రామ, krishna కృష్ణ, venkateswara వేంకటేశ్వర',
    ),
    sample: 'namaskaram! naa peru Ravi. nenu telugu maaTlaaDataanu.\nmeeru ela unnaru? dhanyavadalu!',
    tips: ['Capitals give the heavy letters: T ట, D డ, N ణ, L ళ.', 'e and o are short; use E or ae and O or oa for long ఏ and ఓ.', 'A final m becomes the sunna: "pustakam" → పుస్తకం.'],
  },
  {
    slug: 'kannada-typing', name: 'Kannada', native: 'ಕನ್ನಡ', script: 'knda', lang: 'kn', nasal: 'anusvara', danda: false, finalHalant: true,
    rules: { ...SOUTH, f: 'फ़', z: 'ज़', R: 'ऱ' },
    words: words(
      'namaskara ನಮಸ್ಕಾರ, namaskaara ನಮಸ್ಕಾರ, naanu ನಾನು, nanu ನಾನು, neenu ನೀನು, neevu ನೀವು, nivu ನೀವು, nanna ನನ್ನ, nimma ನಿಮ್ಮ, ninna ನಿನ್ನ, hesaru ಹೆಸರು, kannada ಕನ್ನಡ, karnataka ಕರ್ನಾಟಕ, bengaluru ಬೆಂಗಳೂರು, bangalore ಬೆಂಗಳೂರು, mysuru ಮೈಸೂರು, mysore ಮೈಸೂರು, hubballi ಹುಬ್ಬಳ್ಳಿ, hegiddira ಹೇಗಿದ್ದೀರಾ, hegiddeera ಹೇಗಿದ್ದೀರಾ, hege ಹೇಗೆ, chennagiddene ಚೆನ್ನಾಗಿದ್ದೇನೆ, chennagide ಚೆನ್ನಾಗಿದೆ, chennagi ಚೆನ್ನಾಗಿ, dhanyavada ಧನ್ಯವಾದ, dhanyavadagalu ಧನ್ಯವಾದಗಳು, dhanyavaadagalu ಧನ್ಯವಾದಗಳು, enu ಏನು, yenu ಏನು, elli ಎಲ್ಲಿ, yaava ಯಾವ, yavaga ಯಾವಾಗ, yaake ಯಾಕೆ, yake ಯಾಕೆ, yaaru ಯಾರು, yaru ಯಾರು, illa ಇಲ್ಲ, haudu ಹೌದು, howdu ಹೌದು, beku ಬೇಕು, beda ಬೇಡ, idu ಇದು, adu ಅದು, ide ಇದೆ, amma ಅಮ್ಮ, appa ಅಪ್ಪ, anna ಅಣ್ಣ, akka ಅಕ್ಕ, mane ಮನೆ, neeru ನೀರು, oota ಊಟ, uta ಊಟ, aayitu ಆಯಿತು, ayitu ಆಯಿತು, thumba ತುಂಬಾ, tumba ತುಂಬಾ, mattu ಮತ್ತು, ivattu ಇವತ್ತು, naale ನಾಳೆ, nale ನಾಳೆ, baa ಬಾ, banni ಬನ್ನಿ, hogi ಹೋಗಿ, preeti ಪ್ರೀತಿ, preethi ಪ್ರೀತಿ, rajyotsava ರಾಜ್ಯೋತ್ಸವ, shubhashayagalu ಶುಭಾಶಯಗಳು, jai ಜೈ',
    ),
    sample: 'namaskara! nanna hesaru Anu. naanu kannada maataaDuttEne.\nneevu hegiddira? dhanyavadagalu.',
    tips: ['Capitals give the heavy letters: T ಟ, D ಡ, N ಣ, L ಳ: "haLLi" → ಹಳ್ಳಿ.', 'e and o are short; use E or ae and O or oa for long ಏ and ಓ.', 'n or m before a consonant becomes the ಂ sign: "tinDi" → ತಿಂಡಿ.'],
  },
  {
    slug: 'malayalam-typing', name: 'Malayalam', native: 'മലയാളം', script: 'mlym', lang: 'ml', nasal: 'letter', danda: false, finalHalant: true,
    rules: {
      ...SOUTH, t: 'ट', T: 'ट', tt: 'ऱ्ऱ', TT: 'ट्ट', th: 'त', tth: 'त्त', thth: 'त्त', thh: 'थ', d: 'द', dh: 'ध', zh: 'ऴ', R: 'ऱ', rr: 'ऱ्ऱ', nj: 'ञ', njj: 'ञ्ञ', nnj: 'ञ्ञ', nch: 'ञ्च', ng: 'ङ्ङ', nk: 'ङ्क', nt: 'न्ऱ', nte: 'न्ऱॆ', nth: 'न्त', S: 'श',
    },
    words: words(
      'namaskaram നമസ്കാരം, namaskaaram നമസ്കാരം, njan ഞാൻ, njaan ഞാൻ, nee നീ, ni നീ, ningal നിങ്ങൾ, ente എന്റെ, ninte നിന്റെ, ningalude നിങ്ങളുടെ, peru പേര്, per പേര്, peer പേര്, malayalam മലയാളം, malayaalam മലയാളം, keralam കേരളം, kerala കേരള, sukhamano സുഖമാണോ, sukhamaano സുഖമാണോ, sukham സുഖം, aanu ആണ്, aan ആണ്, anu ആണ്, alla അല്ല, illa ഇല്ല, undu ഉണ്ട്, und ഉണ്ട്, enthu എന്ത്, enth എന്ത്, engane എങ്ങനെ, evide എവിടെ, eppol എപ്പോൾ, enthinu എന്തിന്, nanni നന്ദി, nandi നന്ദി, amma അമ്മ, achan അച്ഛൻ, achhan അച്ഛൻ, chettan ചേട്ടൻ, chechi ചേച്ചി, veedu വീട്, veed വീട്, vellam വെള്ളം, choru ചോറ്, nalla നല്ല, valare വളരെ, oru ഒരു, randu രണ്ട്, innu ഇന്ന്, naale നാളെ, nale നാളെ, innale ഇന്നലെ, kochi കൊച്ചി, thiruvananthapuram തിരുവനന്തപുരം, kozhikode കോഴിക്കോട്, thrissur തൃശ്ശൂർ, onam ഓണം, vishu വിഷു, snehikkunnu സ്നേഹിക്കുന്നു, sneham സ്നേഹം, ariyaam അറിയാം, ariyam അറിയാം, varu വരൂ, poyi പോയി, avan അവൻ, aval അവൾ, avar അവർ, njangal ഞങ്ങൾ, nammal നമ്മൾ, ashamsakal ആശംസകൾ, aashamsakal ആശംസകൾ',
    ),
    sample: 'namaskaram! ente peru Arjun aanu. njan malayalam samsaarikkum.\nningal engane undu? nanni!',
    tips: ['th gives ത, thh gives ഥ and t gives ട: "athil" → അതിൽ, "tt" → റ്റ, "TT" → ട്ട.', 'ഴ is zh, ള is L, റ is R, ണ is N: "mazha" → മഴ, "vaLLam" → വള്ളം.', 'Word-final n, N, r, l and L become the chillu letters ൻ ൺ ർ ൽ ൾ. Type ^ after a letter to see the plain chandrakkala.'],
  },
  {
    slug: 'odia-typing', name: 'Odia', native: 'ଓଡ଼ିଆ', script: 'orya', lang: 'or', nasal: 'letter', danda: true,
    rules: { ...COMMON, R: 'ड़', Rh: 'ढ़', E: 'ऐ', z: 'ज', jny: 'ज्ञ', gyn: 'ज्ञ' },

    words: words(
      'namaskar ନମସ୍କାର, namaskara ନମସ୍କାର, mu ମୁଁ, mun ମୁଁ, tume ତୁମେ, apana ଆପଣ, aapana ଆପଣ, ame ଆମେ, aame ଆମେ, se ସେ, mora ମୋର, mo ମୋ, tuma ତୁମ, tumara ତୁମର, apananka ଆପଣଙ୍କ, na ନା, naa ନାଁ, nama ନାମ, naama ନାମ, naan ନାଁ, odia ଓଡ଼ିଆ, oriya ଓଡ଼ିଆ, odisha ଓଡ଼ିଶା, orissa ଓଡ଼ିଶା, bhubaneswar ଭୁବନେଶ୍ୱର, cuttack କଟକ, puri ପୁରୀ, kemiti କେମିତି, kemti କେମିତି, achhanti ଅଛନ୍ତି, achanti ଅଛନ୍ତି, achhi ଅଛି, achi ଅଛି, achha ଅଛ, bhala ଭଲ, bhalo ଭଲ, kana କଣ, kan କଣ, kahinki କାହିଁକି, kouthi କେଉଁଠି, keuthi କେଉଁଠି, kebe କେବେ, kie କିଏ, dhanyabad ଧନ୍ୟବାଦ, dhanyabada ଧନ୍ୟବାଦ, dhanyavad ଧନ୍ୟବାଦ, haan ହଁ, han ହଁ, nahi ନାହିଁ, nahin ନାହିଁ, au ଆଉ, o ଓ, ebam ଏବଂ, jagannath ଜଗନ୍ନାଥ, jagannatha ଜଗନ୍ନାଥ, jay ଜୟ, jai ଜୟ, maa ମା, ma ମା, bapa ବାପା, bhai ଭାଇ, bhauni ଭଉଣୀ, ghara ଘର, ghar ଘର, pani ପାଣି, paani ପାଣି, bhata ଭାତ, bhaata ଭାତ, aji ଆଜି, aaji ଆଜି, kali କାଲି, kaali କାଲି, bahut ବହୁତ, khub ଖୁବ, sundara ସୁନ୍ଦର, sundar ସୁନ୍ଦର, rath ରଥ, ratha ରଥ, jatra ଯାତ୍ରା, yatra ଯାତ୍ରା, bhasha ଭାଷା, raja ରଜ, jala ଜଳ, phala ଫଳ',
    ),
    sample: 'namaskar! mora nama Sasmitaa. mu odia lekhipaare.\napana kemiti achhanti? dhanyabad.',
    tips: ['Type aa for ଆ and a for the built-in vowel: "kaTaka" → କଟକ, "kaakaa" → କାକା.', 'ଡ଼ is capital R and ଳ is capital L: "phaLa" → ଫଳ.', 'ଁ is ~ after a vowel: "naa~" → ନାଁ.'],
  },
  {
    slug: 'nepali-typing', name: 'Nepali', native: 'नेपाली', script: 'deva', lang: 'ne', nasal: 'letter', danda: true,
    rules: { ...COMMON, Ru: 'ऋ', gy: 'ज्ञ', jny: 'ज्ञ', E: 'ऐ', O: 'औ' },
    ending: northEnding(false),
    words: words(
      'namaste नमस्ते, namaskar नमस्कार, sunita सुनीता, gyan ज्ञान, ma म, malai मलाई, malaai मलाई, mero मेरो, timi तिमी, timro तिम्रो, tapai तपाईं, tapaai तपाईं, tapain तपाईं, tapaiko तपाईंको, hami हामी, haami हामी, hamro हाम्रो, haamro हाम्रो, u ऊ, uni उनी, naam नाम, nam नाम, ho हो, hoina होइन, cha छ, chha छ, chhan छन्, chan छन्, chhu छु, chu छु, chhaina छैन, chaina छैन, hunuhunchha हुनुहुन्छ, hunuhuncha हुनुहुन्छ, hunchha हुन्छ, huncha हुन्छ, kasto कस्तो, kasari कसरी, kaha कहाँ, kahan कहाँ, kahile कहिले, kina किन, ke के, ko को, ra र, ani अनि, tara तर, pani पनि, nepal नेपाल, nepali नेपाली, kathmandu काठमाडौँ, kathmandau काठमाडौँ, pokhara पोखरा, dhanyabad धन्यवाद, dhanyabaad धन्यवाद, dhanyavad धन्यवाद, sanchai सन्चै, thik ठीक, ramro राम्रो, raamro राम्रो, dherai धेरै, aama आमा, ama आमा, buba बुबा, baba बाबा, dai दाइ, didi दिदी, bhai भाइ, bahini बहिनी, ghar घर, khana खाना, khaana खाना, paani पानी, aaja आज, aja आज, bholi भोलि, hijo हिजो, maya माया, maaya माया, garchhu गर्छु, garchu गर्छु, garnu गर्नु, sathi साथी, saathi साथी, desh देश, dashain दशैँ, tihar तिहार, jindabad जिन्दाबाद, manchhe मान्छे, maanchhe मान्छे, manche मान्छे, subha शुभ, kamana कामना',
    ),
    sample: 'namaste! mero naam Sunita ho. ma nepali lekhchhu.\ntapai kasto hunuhunchha? dherai dhanyabad.',
    tips: ['ट ठ ड ढ ण are the capitals T Th D Dh N: "ThUlo" → ठूलो.', 'Join letters by typing them together: "raamro" → राम्रो. Use _ to keep them apart: "nagar_paalikaa" → नगरपालिका.', 'Add ^ for a visible halant at the end: "chhan^" → छन्.'],
  },
  {
    slug: 'sanskrit-typing', name: 'Sanskrit', native: 'संस्कृतम्', script: 'deva', lang: 'sa', nasal: 'none', danda: true, finalHalant: true,
    rules: ITRANS,
    schemes: [
      { value: 'itrans', label: 'ITRANS', rules: ITRANS },
      { value: 'iast', label: 'IAST (ā ī ū ṛ ś ṣ)', rules: IAST },
      { value: 'hk', label: 'Harvard-Kyoto', rules: HK },
    ],
    words: {},
    sample: "karmaNyevAdhikAraste mA phaleShu kadAchana |\nmA karmaphalaheturbhUrmA te sa~Ngo.astvakarmaNi ||",
    tips: ['ITRANS: A I U are long vowels, RRi is ऋ, sh is श, Sh is ष, M is anusvara, H is visarga.', 'IAST: paste scholarly text with diacritics such as "dharmakṣetre kurukṣetre" and it converts directly.', 'Avagraha ऽ is an apostrophe (or .a in ITRANS). Use | and || for danda and double danda.'],
  },
];

export interface TypingOpts {
  dictionary?: boolean;
  smart?: boolean;
  danda?: boolean;
  digits?: boolean;
  scheme?: string;
}

const cache = new WeakMap<RuleMap, { map: Map<string, string>; max: number }>();
function compile(r: RuleMap) {
  let c = cache.get(r);
  if (!c) {
    const map = new Map(Object.entries(r).map(([k, v]) => [k.normalize('NFC'), v]));
    c = { map, max: Math.max(...[...map.keys()].map((k) => k.length)) };
    cache.set(r, c);
  }
  return c;
}

const isCons = (s: string) => /^[क-हऩऱऴ]़?(्[क-हऩऱऴ]़?)*$/.test(s);

/** One Roman word → Devanagari-coded text. */
function assemble(word: string, rules: RuleMap, finalHalant: boolean): string {
  const { map, max } = compile(rules);
  let out = '';
  let pending = false;
  const vowel = (v: string) => {
    out += pending ? (MATRA[v] ?? v) : v;
    pending = false;
  };
  for (let i = 0; i < word.length; ) {
    if (word[i] === '_') {
      pending = false;
      i++;
      continue;
    }
    let len = Math.min(max, word.length - i);
    let hit: string | undefined;
    for (; len > 0; len--) if ((hit = map.get(word.slice(i, i + len))) !== undefined) break;
    if (hit === undefined) {
      out += word[i++];
      pending = false;
      continue;
    }
    if (isCons(hit)) {
      if (pending) out += HAL;
      out += hit;
      pending = true;
    } else if (MATRA[hit] !== undefined) vowel(hit);
    else if (hit === '्य') {
      out += hit;
      pending = true;
    } else {
      // Sequences such as "त्", "न्ऱॆ", "स्री", "आइ" and signs (ं ः ँ ् ऽ ।).
      const first = hit[0];
      if (MATRA[first] !== undefined) {
        vowel(first);
        out += hit.slice(1);
      } else {
        if (pending && /[क-ह]/.test(first)) out += HAL;
        out += hit;
      }
      pending = false;
    }
    i += len;
  }
  if (pending && finalHalant) out += HAL;
  return out.replace(/्य़/g, '्य');
}

function nasals(d: string, mode: LangConfig['nasal']): string {
  if (mode === 'none') return d;
  if (mode === 'anusvara')
    return d.replace(/न्(?=[क-झट-ढत-ध])/g, 'ं').replace(/म्(?=[पफबभ])/g, 'ं');
  return d.replace(/न्(?=[कखगघ])/g, 'ङ्').replace(/न्(?=[चछजझ])/g, 'ञ्').replace(/न्(?=[टठडढ])/g, 'ण्');
}

function typeWord(w: string, L: LangConfig, o: TypingOpts): string {
  if (o.dictionary !== false && /^[A-Za-z][a-z]*$/.test(w)) {
    const lw = w.toLowerCase();
    if (Object.prototype.hasOwnProperty.call(L.words, lw)) return L.words[lw].normalize('NFC');
  }
  // Rahul, Mumbai: a capital only at the start is ordinary capitalisation (except in the strict Sanskrit schemes).
  const strict = !!L.schemes;
  let src = !strict && /^[A-Z][a-z]+$/.test(w) ? w.toLowerCase() : w;
  const rules = L.schemes?.find((s) => s.value === o.scheme)?.rules ?? L.rules;
  // IAST has no capital letters of its own, so Rāma and rāma are the same word.
  if (rules === IAST) src = src.toLowerCase();
  let d = assemble(src, rules, !!L.finalHalant);
  d = nasals(d, L.nasal);
  if (L.script === 'taml' && /^[td]/.test(src)) d = d.replace(/^ट/, 'त'); // ட never starts a native word
  if (L.script === 'mlym') d = d.replace(/म्(?=[शषस])/g, 'ं');
  if (o.smart !== false && L.ending) d = L.ending(d, src);
  // Word-final m is the anusvara in Telugu, Kannada and Malayalam.
  if (o.smart !== false && (L.script === 'telu' || L.script === 'knda')) d = d.replace(/म्$/, 'ं');
  const res = L.script === 'deva' ? d.normalize('NFC') : fromDeva(d, L.script, true);
  return L.script === 'beng' ? res.replace(/ত্(?![\u0980-\u09FF])/g, 'ৎ') : res;
}

const LETTERS = "A-Za-z\\u00C0-\\u024F\\u0300-\\u036F\\u1E00-\\u1EFF";
export function typeText(text: string, L: LangConfig, o: TypingOpts = {}): string {
  let src = text.normalize('NFC');
  if (L.schemes && (o.scheme ?? 'itrans') === 'itrans') src = src.replace(/\.a(?=[A-Za-z])/g, "'").replace(/\.n/g, 'M').replace(/\.N/g, '~').replace(/\.h/g, '^');
  const joiners = L.schemes ? "~^|_'’" : '~^|_';
  const re = new RegExp(`\\{([^}]*)\\}|([${LETTERS}${joiners}]+)|([\\s\\S])`, 'g');
  const base = L.script === 'deva' ? 0x966 : fromDeva('०', L.script).charCodeAt(0);
  let out = '';
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    if (m[1] !== undefined) out += m[1];
    else if (m[2] !== undefined) out += typeWord(m[2], L, o);
    else if (o.digits && /[0-9]/.test(m[3])) out += String.fromCharCode(base + Number(m[3]));
    else if (m[3] === '.' && (o.danda ?? L.danda) && !/[0-9]/.test(src[m.index + 1] ?? '')) out += '।';
    else out += m[3];
  }
  return out;
}

/** Rows for the on-page key chart. */
export function chartFor(L: LangConfig, scheme?: string): { vowels: string[][]; consonants: string[][]; signs: string[][] } {
  const rules = L.schemes?.find((s) => s.value === scheme)?.rules ?? L.rules;
  const conv = (d: string) => {
    if (L.script === 'deva') return d;
    if (L.script === 'taml' && d === 'न') return 'ந / ன';
    const t = fromDeva(d, L.script, true);
    // Inside a word Tamil uses ன, not ந, before letters other than த.
    return L.script === 'taml' && d.startsWith('न्') ? t.replace(/^ந(?!்த)/, 'ன') : t;
  };
  const vowels = new Map<string, string[]>();
  const consonants = new Map<string, string[]>();
  const signs = new Map<string, string[]>();
  for (const [k, d] of Object.entries(rules)) {
    const g = isCons(d) ? consonants : MATRA[d] !== undefined ? vowels : signs;
    g.set(d, [...(g.get(d) ?? []), k]);
  }

  return {
    vowels: [...vowels].map(([d, k]) => [k.join(', '), conv(d), conv('क' + MATRA[d])]),
    consonants: [...consonants].map(([d, k]) => [k.join(', '), conv(d)]),
    signs: [...signs].map(([d, k]) => [k.join(', '), /^[ंँः्]/.test(d) ? conv('क' + d) : conv(d)]),
  };
}
