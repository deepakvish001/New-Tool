import type { ToolMount } from '../types';
import { textTool, generatorTool, tools } from '../../lib/factories';
import { h, stack, panel, textarea, button, copyButton, statGrid, table, setChildren, debounce, input, notice, downloadButton, badge, fmt } from '../../lib/ui';
import {
  SCRIPTS, fromDeva, toDeva, dominantScript, devaToRoman, aksharas, markSilentEndings, scriptOf, type ScriptId,
} from './_indialang-scripts';
import { HINDI_0_99, intToWords, parseAmount, groupIndian, groupIntl, toDevanagariDigits, toWesternDigits } from './_words';

const HI_SAMPLE = 'नमस्ते! मेरा नाम राहुल है और मैं दिल्ली में रहता हूँ।\nसमय सबसे बड़ा शिक्षक है। ज्ञान बाँटने से बढ़ता है।';

// --- Script converter ----------------------------------------------------------------------
const scriptOpts = SCRIPTS.map((s) => ({ value: s.id, label: `${s.label} ${s.native}` }));
const scriptConverter = textTool({
  initial: 'नमस्ते भारत! यह हिंदी में लिखा हुआ एक वाक्य है।',
  sample: 'নমস্কার! আমার সোনার বাংলা।',
  placeholder: 'Paste text in any Indian script',
  options: [
    { key: 'from', label: 'From', type: 'select', options: [{ value: 'auto', label: 'Detect automatically' }, ...scriptOpts], default: 'auto' },
    { key: 'to', label: 'To', type: 'select', options: scriptOpts, default: 'gujr' },
    { key: 'silent', label: 'Mark silent word endings (भारत → பாரத்)', type: 'checkbox', default: true, showIf: (v) => ['taml', 'telu', 'knda', 'mlym'].includes(v.to), hint: 'For Hindi or Marathi input. Switch off for Sanskrit.' },
    { key: 'digits', label: 'Western digits (123)', type: 'checkbox', default: false },
  ],
  transform: (s, o) => {
    if (!s.trim()) return '';
    const from: ScriptId | null = o.from === 'auto' ? dominantScript(s) : o.from;
    if (!from) throw new Error('No Indian script found in the input. Paste text in Devanagari, Bengali, Tamil or another Indian script.');
    let d = toDeva(s, o.from === 'auto' ? undefined : from);
    const to = o.to as ScriptId;
    if (o.silent && from === 'deva' && ['taml', 'telu', 'knda', 'mlym'].includes(to)) d = markSilentEndings(d);
    let out = from === to && o.from !== 'auto' ? s : fromDeva(d, to);
    if (o.digits) {
      const b = scriptOf(to).base + 0x66;
      out = [...out].map((c) => (c.charCodeAt(0) >= b && c.charCodeAt(0) < b + 10 ? String(c.charCodeAt(0) - b) : c)).join('');
    }
    return out;
  },
  swap: true,
  downloadName: (o) => `converted-${o.to}.txt`,
  stats: (i) => {
    const s = dominantScript(i);
    return [
      { label: 'Input script', value: s ? scriptOf(s).label.replace(/ \(.*/, '') : '—' },
      { label: 'Characters', value: [...i].length },
    ];
  },
  extra: (_o, _v, i) => {
    if (!i.trim() || !dominantScript(i)) return null;
    const d = toDeva(i.trim().split('\n')[0].slice(0, 80));
    return panel('First line in every script', table(['Script', 'Text'], SCRIPTS.map((s) => [s.label, fromDeva(d, s.id)])));
  },
});

// --- Hindi to Roman ------------------------------------------------------------------------
const hindiToRoman = textTool({
  inputLabel: 'Hindi (Devanagari)',
  outputLabel: 'Roman letters',
  initial: HI_SAMPLE,
  sample: HI_SAMPLE,
  options: [
    { key: 'style', label: 'Style', type: 'segmented', options: [{ value: 'hinglish', label: 'Hinglish' }, { value: 'iast', label: 'IAST' }, { value: 'itrans', label: 'ITRANS' }], default: 'hinglish' },
    { key: 'longVowels', label: 'Show long vowels (aa, ee, oo)', type: 'checkbox', default: false, showIf: (v) => v.style === 'hinglish' },
    { key: 'dropSchwa', label: 'Drop the silent "a" (राम → ram)', type: 'checkbox', default: true, showIf: (v) => v.style !== 'hinglish', hint: 'On for spoken Hindi. Off for Sanskrit and strict transliteration.' },
    { key: 'capitalize', label: 'Capital letter at sentence start', type: 'checkbox', default: true, showIf: (v) => v.style !== 'itrans' },
  ],
  transform: (s, o) => {
    if (s.trim() && !/[\u0900-\u097F]/.test(s)) throw new Error('No Hindi letters found. Paste text written in Devanagari.');
    return devaToRoman(s, { style: o.style, longVowels: !!o.longVowels, dropSchwa: o.style === 'hinglish' || !!o.dropSchwa, capitalize: !!o.capitalize });
  },
  downloadName: 'roman-hindi.txt',
  stats: (_i, out) => [
    { label: 'Words', value: out.trim() ? out.trim().split(/\s+/).length : 0 },
    { label: 'Characters', value: [...out].length },
  ],
});

// --- Word counter --------------------------------------------------------------------------
const STOP = new Set('का की के को से में पर है हैं था थी थे और या यह वह ये वे एक भी ही तो ने कि जो इस उस इन उन हो कर नहीं मैं हम आप तुम अपने अपना अपनी लिए साथ तक गया गई गए रहा रही रहे'.split(' '));
const wordCounter: ToolMount = (root) => {
  const ta = textarea({ rows: 11, value: HI_SAMPLE, placeholder: 'अपना हिंदी लेख यहाँ लिखें या पेस्ट करें', attrs: { lang: 'hi' } });
  ta.style.fontSize = '1.1rem';
  const stats = statGrid();
  const detail = h('div');
  const freq = h('div');
  let skip = true;
  const update = () => {
    const t = ta.value.normalize('NFC');
    const words = t.match(/[\p{L}\p{M}\p{N}\u200C\u200D]+(?:[-'’.][\p{L}\p{M}\p{N}\u200C\u200D]+)*/gu) ?? [];
    const units = aksharas(t).filter((x) => !/^[\r\n]$/.test(x));
    const letters = units.filter((x) => /[\p{L}\p{N}]/u.test(x));
    const sentences = t.split(/[।॥.!?\n]+/).filter((x) => /[\p{L}\p{N}]/u.test(x)).length;
    const paras = t.split(/\n\s*\n|\n/).filter((x) => x.trim()).length;
    const mins = words.length / 200;
    const code = [...t].length;
    const sms = t.length;
    stats.update([
      { label: 'Words (शब्द)', value: fmt(words.length, 0), big: true },
      { label: 'Letters (अक्षर)', value: fmt(letters.length, 0), hint: 'Written syllables: क्षि counts as 1' },
      { label: 'Sentences (वाक्य)', value: sentences },
      { label: 'Paragraphs', value: paras },
      { label: 'Reading time', value: words.length === 0 ? '0 min' : mins < 1 ? `${Math.max(1, Math.round(mins * 60))} sec` : `${fmt(mins, 1)} min`, hint: 'At 200 words a minute' },
    ]);
    const matras = (t.match(/[\u093A\u093B\u093E-\u094C\u094E\u094F\u0955-\u0957]/g) ?? []).length;
    setChildren(
      detail,
      table(
        ['Measure', 'Count'],
        [
          ['Letters with spaces and punctuation', fmt(units.length, 0)],
          ['Unicode characters (form and database limits)', fmt(code, 0)],
          ['Unicode characters without spaces', fmt([...t.replace(/\s/g, '')].length, 0)],
          ['Matras (मात्राएँ)', fmt(matras, 0)],
          ['Conjunct letters (संयुक्ताक्षर)', fmt(units.filter((u) => /\u094D[\u200D]?[\u0915-\u0939]/.test(u)).length, 0)],
          ['UTF-8 size in bytes', fmt(new TextEncoder().encode(t).length, 0)],
          ['SMS parts (Hindi SMS holds 70)', sms === 0 ? 0 : sms <= 70 ? 1 : Math.ceil(sms / 67)],
        ],
      ),
    );
    const m = new Map<string, number>();
    for (const w of words) if (!(skip && STOP.has(w)) && /\p{L}/u.test(w)) m.set(w, (m.get(w) ?? 0) + 1);
    const top = [...m].sort((a, b) => b[1] - a[1]).slice(0, 15);
    setChildren(freq, top.length ? table(['Word', 'Times', 'Share'], top.map(([w, n]) => [w, n, `${fmt((n / words.length) * 100, 1)}%`])) : notice('Type some text to see the most used words.', 'info'));
  };
  ta.addEventListener('input', debounce(update, 80));
  const skipBtn = button('Common words: hidden', {
    size: 'sm',
    variant: 'ghost',
    onClick: () => {
      skip = !skip;
      skipBtn.textContent = skip ? 'Common words: hidden' : 'Common words: shown';
      update();
    },
  });
  root.append(
    stack(
      panel({ title: 'Your text', actions: [button('Sample', { size: 'sm', variant: 'ghost', onClick: () => { ta.value = HI_SAMPLE; update(); } }), button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Clear', onClick: () => { ta.value = ''; update(); ta.focus(); } })] }, ta),
      panel(null, stats),
      h('div', { class: 'tk-grid-2' }, panel('Detailed count', detail), panel({ title: 'Most used words', actions: [skipBtn] }, freq)),
    ),
  );
  update();
};

// --- Number names --------------------------------------------------------------------------
const ROMAN_NUM = 'shunya ek do teen char paanch chhah saat aath nau das gyarah barah terah chaudah pandrah solah satrah atharah unnis bees ikkis bais teis chaubis pachchis chhabbis sattais atthais untis tees iktis battis taintis chauntis paintis chhattis saintis adtis untalis chalis iktalis bayalis taintalis chavalis paintalis chhiyalis saintalis adtalis unchas pachas ikyavan bavan tirpan chauvan pachpan chhappan sattavan atthavan unsath saath iksath basath tirsath chaunsath painsath chhiyasath sadsath adsath unhattar sattar ikhattar bahattar tihattar chauhattar pachhattar chhihattar sathattar athhattar unyasi assi ikyasi bayasi tirasi chaurasi pachasi chhiyasi sattasi atthasi navasi nabbe ikyanbe banbe tiranbe chauranbe pachanbe chhiyanbe sattanbe atthanbe ninyanbe'.split(' ');
/** Other accepted spellings, so a search for them still finds the number. */
const NUM_ALIASES: Record<number, string> = {
  5: 'पांच panch', 6: 'छः chhe che', 8: 'ath', 38: 'artis artees adtees', 44: 'चौवालीस chauvalis chawalis', 48: 'artalis', 54: 'चौअन', 67: 'sarsath', 68: 'arsath', 79: 'उनासी unasi', 89: 'नवासी nawasi',
};
const numberNames: ToolMount = (root, ctx) => {
  const rows = Array.from({ length: 101 }, (_, n) => ({ n, dev: toDevanagariDigits(String(n)), hi: n === 100 ? 'सौ' : HINDI_0_99[n], ro: n === 100 ? 'sau' : ROMAN_NUM[n], en: intToWords(BigInt(n), 'en') }));
  const speak = (t: string) => {
    if (!('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t);
    u.lang = 'hi-IN';
    u.rate = 0.85;
    const v = speechSynthesis.getVoices().find((x) => x.lang.replace('_', '-').startsWith('hi'));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  };
  ctx.signal.addEventListener('abort', () => 'speechSynthesis' in window && speechSynthesis.cancel());
  const q = input({ value: '47', placeholder: 'A number (47, 1,25,000) or a word (सैंतालीस, saintalis)' });
  const res = h('div');
  const find = h('div');
  const norm = (s: string) => s.normalize('NFC').replace(/ँ/g, 'ं').replace(/\s+/g, ' ').trim().toLowerCase();
  const run = () => {
    const t = q.value.trim();
    if (!t) return setChildren(res, notice('Type a number or a Hindi number word.', 'info'));
    const n = parseAmount(toWesternDigits(t));
    if (n) {
      if (n.neg || n.frac.replace(/0+$/, '') || n.int > 99999999999999n) return setChildren(res, notice('Enter a whole number from 0 up to 14 digits.', 'warn'));
      const hi = intToWords(n.int, 'hi');
      return setChildren(
        res,
        h('div', { class: 'tk-big-result', lang: 'hi' }, hi),
        h('p', { class: 'tk-hint' }, `${groupIndian(n.int.toString())} = ${toDevanagariDigits(groupIndian(n.int.toString()))} · ${intToWords(n.int, 'en')}`),
        h('div', { class: 'tk-row' }, copyButton(() => hi), button('Listen', { size: 'sm', icon: 'volume-2', onClick: () => speak(hi) })),
      );
    }
    const k = norm(t);
    const hits = rows.filter((r) => norm(r.hi) === k || r.ro === k || (NUM_ALIASES[r.n] ?? '').split(' ').some((x) => norm(x) === k) || r.en.toLowerCase().replace('-', ' ') === k.replace('-', ' '));
    const near = hits.length ? hits : rows.filter((r) => norm(r.hi).includes(k) || r.ro.includes(k)).slice(0, 8);
    setChildren(res, near.length ? table(['Number', 'Hindi digits', 'Hindi', 'Roman'], near.map((r) => [r.n, r.dev, r.hi, r.ro])) : notice(`No number between 0 and 100 matches "${t}".`, 'warn'));
  };
  q.addEventListener('input', debounce(run, 60));
  setChildren(
    find,
    h(
      'div',
      { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px' },
      rows.map((r) =>
        h(
          'button',
          {
            type: 'button',
            title: `Hear ${r.ro}`,
            style: 'text-align:left;padding:10px 12px;border:1.5px solid transparent;border-radius:var(--radius);background:var(--card);color:inherit;cursor:pointer;font:inherit',
            onClick: () => speak(r.hi),
          },
          h('div', { style: 'color:var(--text-2);font-size:.9rem' }, `${r.n} · ${r.dev}`),
          h('div', { lang: 'hi', style: 'font-weight:650;font-size:1.1rem' }, r.hi),
          h('div', { style: 'color:var(--text-2);font-size:.9rem' }, r.ro),
        ),
      ),
    ),
  );
  const csv = () => '\uFEFFNumber,Hindi digits,Hindi,Roman,English\n' + rows.map((r) => `${r.n},${r.dev},${r.hi},${r.ro},${r.en}`).join('\n');
  root.append(stack(panel('Find a number', q, h('div', { style: 'margin-top:12px' }, res)), panel({ title: '0 to 100 in Hindi (tap to hear)', actions: [downloadButton('CSV', csv, 'hindi-numbers-1-100.csv', 'text/csv')] }, find)));
  run();
};

// --- Lorem ipsum ---------------------------------------------------------------------------
const SENT = [
  'सुबह की धूप आँगन में धीरे-धीरे उतर रही थी।', 'नदी के किनारे बच्चे पतंग उड़ा रहे थे।', 'पुराने बाज़ार की गलियों में मसालों की ख़ुशबू फैली हुई थी।',
  'उसने खिड़की खोली और ठंडी हवा का स्वागत किया।', 'पुस्तकालय में बैठे लोग चुपचाप पढ़ रहे थे।', 'बारिश रुकी तो पेड़ों के पत्ते चमकने लगे।',
  'दादी ने शाम को एक लंबी कहानी सुनाई।', 'गाँव का रास्ता खेतों के बीच से होकर जाता है।', 'रेलगाड़ी समय पर स्टेशन पहुँच गई।',
  'नई योजना पर सबने मिलकर विचार किया।', 'चाय की दुकान पर रोज़ वही पुराने मित्र मिलते हैं।', 'पहाड़ों के पीछे सूरज छिप चुका था।',
  'शहर की रोशनी दूर से तारों जैसी दिखती है।', 'माली ने बग़ीचे में गुलाब के नए पौधे लगाए।', 'छोटी कोशिशें भी समय के साथ बड़ा बदलाव लाती हैं।',
  'कमरे की दीवार पर एक सुंदर चित्र टँगा था।', 'उसकी आवाज़ में अपनापन और भरोसा था।', 'बाज़ार से लौटते समय उसने ताज़े फल ख़रीदे।',
  'रसोई से गरम रोटियों की महक आ रही थी।', 'मेले में रंग-बिरंगे झूले सबका ध्यान खींच रहे थे।', 'यात्रा लंबी थी, पर साथी अच्छे थे।',
  'अध्यापिका ने सरल शब्दों में कठिन विषय समझाया।', 'खेल के मैदान में ज़ोर की तालियाँ गूँज उठीं।', 'पत्र पढ़कर उसके चेहरे पर मुस्कान आ गई।',
  'समुद्र की लहरें बार-बार किनारे को छू रही थीं।', 'कारीगर ने मिट्टी से एक सुंदर दीपक बनाया।', 'रात के सन्नाटे में केवल झींगुर बोल रहे थे।',
  'किसान ने आसमान की ओर देखकर मौसम का अनुमान लगाया।', 'दोस्तों की टोली ने छुट्टी की योजना बनाई।', 'हर घर की छत पर दीये जगमगा रहे थे।',
  'पुल के उस पार एक शांत बस्ती बसती है।', 'संगीत की धुन सुनकर सब रुक गए।', 'लेखक ने पहला अध्याय बड़े ध्यान से लिखा।', 'घड़ी ने बारह बजाए और बैठक समाप्त हुई।',
  'बगुले तालाब के ऊपर से उड़ते चले गए।', 'नई किताब के पन्नों की गंध उसे बहुत पसंद थी।',
];
const shuffled = () => {
  const a = SENT.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
function* sentences() {
  let last = '';
  for (;;) {
    const a = shuffled();
    if (a[0] === last) a.push(a.shift()!);
    for (const s of a) yield (last = s);
  }
}
const lorem = generatorTool({
  regenerate: true,
  rows: 16,
  filename: 'hindi-dummy-text.txt',
  options: [
    { key: 'unit', label: 'Generate', type: 'segmented', options: [{ value: 'paragraphs', label: 'Paragraphs' }, { value: 'sentences', label: 'Sentences' }, { value: 'words', label: 'Words' }], default: 'paragraphs' },
    { key: 'count', label: 'How many', type: 'number', default: 3, min: 1, max: 5000 },
    { key: 'per', label: 'Sentences per paragraph', type: 'range', min: 2, max: 12, default: 5, showIf: (v) => v.unit === 'paragraphs' },
    { key: 'html', label: 'Wrap paragraphs in <p> tags', type: 'checkbox', default: false },
  ],
  generate: (o) => {
    const max = { paragraphs: 100, sentences: 500, words: 5000 }[o.unit as 'words'];
    const n = Math.floor(o.count);
    if (!Number.isFinite(n) || n < 1) throw new Error('Enter how many you need, 1 or more.');
    if (n > max) throw new Error(`The most you can generate at once is ${max} ${o.unit}.`);
    const g = sentences();
    const next = () => g.next().value as string;
    let paras: string[] = [];
    if (o.unit === 'paragraphs') paras = Array.from({ length: n }, () => Array.from({ length: Math.max(1, o.per + Math.floor(Math.random() * 3) - 1) }, next).join(' '));
    else if (o.unit === 'sentences') paras = [Array.from({ length: n }, next).join(' ')];
    else {
      const w: string[] = [];
      while (w.length < n) w.push(...next().split(' '));
      paras = [w.slice(0, n).join(' ').replace(/[।,]?$/, '।')];
    }
    const text = paras.map((p) => (o.html ? `<p lang="hi">${p}</p>` : p)).join('\n\n');
    return { text, filename: o.html ? 'hindi-dummy-text.html' : 'hindi-dummy-text.txt', stats: [{ label: 'Paragraphs', value: paras.length }, { label: 'Words', value: paras.join(' ').split(/\s+/).length }, { label: 'Characters', value: [...paras.join('\n\n')].length }] };
  },
});

// --- Urdu numerals -------------------------------------------------------------------------
const DIGIT_SETS: Record<string, { label: string; d: string }> = {
  urdu: { label: 'Urdu / Persian ۱۲۳', d: '۰۱۲۳۴۵۶۷۸۹' },
  arabic: { label: 'Arabic ١٢٣', d: '٠١٢٣٤٥٦٧٨٩' },
  western: { label: 'Western 123', d: '0123456789' },
  hindi: { label: 'Hindi १२३', d: '०१२३४५६७८९' },
};
const URDU_WORDS = ['صفر', 'ایک', 'دو', 'تین', 'چار', 'پانچ', 'چھ', 'سات', 'آٹھ', 'نو'];
const urduNumerals = textTool({
  initial: 'میرا فون نمبر 98765 ہے۔\n15/08/1947\n1,25,000.50',
  sample: 'قیمت ۲۵۰ روپے\n2026',
  options: [
    { key: 'to', label: 'Convert all digits to', type: 'select', options: Object.entries(DIGIT_SETS).map(([value, s]) => ({ value, label: s.label })), default: 'urdu' },
    { key: 'sep', label: 'Use Arabic-script separators (٬ and ٫)', type: 'checkbox', default: false, showIf: (v) => v.to === 'urdu' || v.to === 'arabic' },
  ],
  transform: (s, o) => {
    const all = Object.values(DIGIT_SETS).map((x) => x.d);
    const to = DIGIT_SETS[o.to]?.d ?? DIGIT_SETS.urdu.d;
    const isDigit = (c: string | undefined) => !!c && all.some((d) => d.includes(c));
    const arabicScript = o.to === 'urdu' || o.to === 'arabic';
    const chars = [...s];
    return chars
      .map((c, i) => {
        for (const d of all) {
          const k = d.indexOf(c);
          if (k >= 0) return to[k];
        }
        if (isDigit(chars[i - 1]) && isDigit(chars[i + 1])) {
          if (arabicScript && o.sep) return c === ',' ? '٬' : c === '.' ? '٫' : c;
          if (!arabicScript) return c === '٬' ? ',' : c === '٫' ? '.' : c;
        }
        return c;
      })
      .join('');
  },
  downloadName: 'converted-numerals.txt',
  stats: (i) => [{ label: 'Digits converted', value: (i.match(/[0-9۰-۹٠-٩०-९]/g) ?? []).length }],
  extra: () => panel('Digit chart', table(['Western', 'Urdu', 'Arabic', 'Hindi', 'Urdu word'], URDU_WORDS.map((w, i) => [i, DIGIT_SETS.urdu.d[i], DIGIT_SETS.arabic.d[i], DIGIT_SETS.hindi.d[i], w]))),
});

// --- Indian number formatter ---------------------------------------------------------------
/** Round a non-negative decimal string half-up without floating point. */
function roundStr(int: string, frac: string, places: number): [string, string] {
  if (frac.length <= places) return [int, frac.padEnd(places, '0')];
  const keep = BigInt((int || '0') + frac.slice(0, places)) + (frac[places] >= '5' ? 1n : 0n);
  const s = keep.toString().padStart(places + 1, '0');
  return places ? [s.slice(0, -places), s.slice(-places)] : [s, ''];
}
const numberFormatter = textTool({
  mono: true,
  initial: '100000\n2500000.5\n1234567890\n-45000\n999\nRent 35000 and deposit 250000',
  sample: '1,234,567\n98765432.129\n₹7500000',
  options: [
    { key: 'style', label: 'Grouping', type: 'select', options: [{ value: 'in', label: 'Indian 1,00,000' }, { value: 'intl', label: 'International 100,000' }, { value: 'none', label: 'No commas 100000' }], default: 'in' },
    { key: 'dec', label: 'Decimals', type: 'select', options: [{ value: 'keep', label: 'Keep as typed' }, { value: '0', label: 'Round to whole' }, { value: '2', label: 'Always 2' }], default: 'keep' },
    { key: 'min', label: 'Skip numbers shorter than (digits)', type: 'number', default: 4, min: 1, max: 20, hint: 'Raise this to leave years such as 2026 alone.' },
    { key: 'rupee', label: 'Add ₹', type: 'checkbox', default: false },
    { key: 'dev', label: 'Hindi digits (१२३)', type: 'checkbox', default: false },
  ],
  transform: (s, o) => {
    const min = Number.isFinite(o.min) ? Math.max(1, o.min) : 1;
    const out = toWesternDigits(s).replace(/(₹\s?)?(?<![\p{L}\p{N}_.\/:-]|\+\d{1,3}[ -]?|\+\d{1,3}[ -]?\d{2,5}[ -]|\+(?=\d{11}))(-?)(\d{1,3}(?:,\d{2,3})*,\d{3}(?!\d)|\d+)(\.\d+)?(?![\p{L}\p{N}_\/:]|[-.]\d)/gu, (m, cur: string | undefined, neg: string, a: string, f: string | undefined) => {
      let int = a.replace(/,/g, '');
      if (int.length < min) return m;
      int = int.replace(/^0+(?=\d)/, '');
      let frac = f?.slice(1) ?? '';
      if (o.dec !== 'keep') [int, frac] = roundStr(int, frac, Number(o.dec));
      const g = o.style === 'in' ? groupIndian(int) : o.style === 'intl' ? groupIntl(int) : int;
      return `${neg}${o.rupee ? '₹' : (cur ?? '')}${g}${frac ? '.' + frac : ''}`;
    });
    return o.dev ? toDevanagariDigits(out) : out;
  },
  downloadName: 'formatted-numbers.txt',
  stats: (i) => {
    const nums = i.split('\n').map((l) => l.trim()).filter((l) => /^₹?\s?-?[\d,]+(\.\d+)?$/.test(l)).map((l) => Number(l.replace(/[₹,\s]/g, '')));
    const sum = nums.reduce((a, b) => a + b, 0);
    return [
      { label: 'Lines with one number', value: nums.length },
      { label: 'Their total', value: nums.length ? sum.toLocaleString('en-IN', { maximumFractionDigits: 2 }) : '—' },
    ];
  },
});

// --- Language detector ---------------------------------------------------------------------
const RANGES: [string, RegExp][] = [
  ['Devanagari', /[\u0900-\u0963\u0966-\u097F\uA8E0-\uA8FF]/gu], ['Bengali', /[\u0980-\u09FF]/gu], ['Gurmukhi', /[\u0A00-\u0A7F]/gu], ['Gujarati', /[\u0A80-\u0AFF]/gu],
  ['Odia', /[\u0B00-\u0B7F]/gu], ['Tamil', /[\u0B80-\u0BFF]/gu], ['Telugu', /[\u0C00-\u0C7F]/gu], ['Kannada', /[\u0C80-\u0CFF]/gu], ['Malayalam', /[\u0D00-\u0D7F]/gu],
  ['Sinhala', /[\u0D80-\u0DFF]/gu], ['Arabic (Perso-Arabic)', /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/gu], ['Ol Chiki', /[\u1C50-\u1C7F]/gu], ['Meetei Mayek', /[\uABC0-\uABFF\uAAE0-\uAAFF]/gu],
  ['Latin', /[A-Za-z\u00C0-\u024F\u1E00-\u1EFF]/gu],
];
const set = (s: string) => new Set(s.split(' '));
const HINTS: Record<string, Set<string>> = {
  Hindi: set('है हैं का की के में और नहीं यह वह को से पर था थी थे हूँ हूं मैं हम आप क्या लिए भी तो ही रहा रही रहे एक कि मेरा मेरी'),
  Marathi: set('आहे आहेत आणि मी तू ते ती हा ही हे नाही काय माझे माझी माझा तुम्ही आम्ही होता होती होते मध्ये साठी करून आपण खूप म्हणून असे पण'),
  Nepali: set('छ छन् छैन हो म मेरो तिमी तपाईं हामी पनि र भएको गर्न गरेको गर्नु नेपाली लागि यो त्यो हुन्छ हुनुहुन्छ थियो को ले मा'),
  Sanskrit: set('अस्ति सन्ति च एव न तु अपि इति यत् तत् सः सा अहम् त्वम् भवति नमः यदा तदा यथा तथा हि मम तव किम् अत्र ते मे'),
};
function detectLanguages(text: string): { name: string; pct: number; why: string }[] {
  const total: { script: string; n: number }[] = RANGES.map(([script, re]) => ({ script, n: (text.match(re) ?? []).length })).filter((x) => x.n);
  const sum = total.reduce((a, b) => a + b.n, 0);
  return total
    .sort((a, b) => b.n - a.n)
    .map(({ script, n }) => {
      let name = script;
      let why = `${script} script`;
      if (script === 'Devanagari') {
        const words = text.normalize('NFC').match(/[\u0900-\u0963]+/g) ?? [];
        const score = Object.entries(HINTS).map(([lang, s]) => ({ lang, v: words.filter((w) => s.has(w)).length }));
        const add = (lang: string, v: number) => (score.find((x) => x.lang === lang)!.v += v);
        add('Marathi', words.filter((w) => /ळ|ॲ|च्या$|ाला$|ांना$/.test(w)).length);
        add('Hindi', words.filter((w) => /ड़|ढ़|ज़|फ़|ें$|ों$/.test(w.normalize('NFC'))).length * 0.7);
        add('Nepali', words.filter((w) => /(हरू|हरु|लाई|छु|छौं|्छ)$/.test(w)).length);
        add('Sanskrit', words.filter((w) => /[ःऽ]|[मतन]्$|स्य$/.test(w)).length);
        score.sort((a, b) => b.v - a.v);
        if (score[0].v === 0) [name, why] = ['Hindi, Marathi, Nepali or Sanskrit', 'Devanagari script; too few clue words to tell which'];
        else if (score[0].v - score[1].v < 0.5) [name, why] = [`${score[0].lang} or ${score[1].lang}`, 'Devanagari script; clue words match both'];
        else [name, why] = [score[0].lang, `Devanagari script plus ${score[0].lang} words and endings`];
      } else if (script === 'Bengali') {
        const as = /[ৰৱ]/.test(text);
        name = as ? 'Assamese' : 'Bengali';
        why = as ? 'Bengali-Assamese script with the Assamese letters ৰ or ৱ' : 'Bengali-Assamese script without ৰ or ৱ';
      } else if (script === 'Gurmukhi') name = 'Punjabi';
      else if (script.startsWith('Arabic')) {
        if (/[ٻڀٺٽڄڃڇڌڏڊڍڙڦڳڱڻ]/.test(text)) [name, why] = ['Sindhi', 'Perso-Arabic script with Sindhi-only letters'];
        else if (/[ۆێ۪ٕ]/.test(text)) [name, why] = ['Kashmiri (likely)', 'Perso-Arabic script with Kashmiri vowel marks'];
        else if (/[ٹڈڑںےھہ]/.test(text)) [name, why] = ['Urdu', 'Perso-Arabic script with Urdu letters such as ٹ ڈ ڑ ں ے'];
        else [name, why] = ['Urdu, Persian or Arabic', 'Perso-Arabic script; no Urdu-only letters found'];
      } else if (script === 'Ol Chiki') name = 'Santali';
      else if (script === 'Meetei Mayek') name = 'Manipuri (Meitei)';
      else if (script === 'Latin') [name, why] = ['English or Roman-script text', 'Latin letters; could also be Hinglish or another language'];
      return { name, pct: (n / sum) * 100, why };
    });
}
const SAMPLES: [string, string][] = [
  ['Marathi', 'माझे नाव सचिन आहे आणि मी पुण्यात राहतो.'], ['Tamil', 'வணக்கம், நீங்கள் எப்படி இருக்கிறீர்கள்?'], ['Urdu', 'آپ کیسے ہیں؟ میں ٹھیک ہوں۔'], ['Mixed', 'मुझे यह app बहुत पसंद है। ಧನ್ಯವಾದಗಳು!'],
];
const detector: ToolMount = (root) => {
  const ta = textarea({ rows: 7, value: SAMPLES[0][1], placeholder: 'Paste text in any Indian language' });
  const out = h('div', { class: 'tk-col' });
  const run = () => {
    if (!ta.value.trim()) return setChildren(out, notice('Paste some text to detect its language.', 'info'));
    const r = detectLanguages(ta.value);
    if (!r.length) return setChildren(out, notice('No letters found. Digits and symbols alone do not show a language.', 'warn'));
    setChildren(
      out,
      h('div', { class: 'tk-row' }, h('div', { class: 'tk-big-result' }, r[0].name), badge(`${fmt(r[0].pct, 0)}% of letters`, 'ok')),
      h('p', { class: 'tk-hint', style: 'margin:0' }, r[0].why),
      table(['Language', 'Share of letters', 'How it was recognised'], r.map((x) => [x.name, `${fmt(x.pct, 1)}%`, x.why])),
    );
  };
  ta.addEventListener('input', debounce(run, 80));
  root.append(stack(panel({ title: 'Text', actions: SAMPLES.map(([l, s]) => button(l, { size: 'sm', variant: 'ghost', onClick: () => { ta.value = s; run(); } })) }, ta), panel('Detected language', out)));
  run();
};

// --- Slug generator ------------------------------------------------------------------------
const slugGenerator = textTool({
  inputLabel: 'Hindi titles (one per line)',
  outputLabel: 'URL slugs',
  initial: 'दिल्ली में घूमने की 10 सबसे अच्छी जगहें\nघर पर आसान पनीर बटर मसाला रेसिपी',
  sample: 'भारत का संविधान: एक परिचय\nSEO क्या है? पूरी जानकारी हिंदी में',
  mono: true,
  rows: 8,
  options: [
    { key: 'mode', label: 'Slug letters', type: 'segmented', options: [{ value: 'roman', label: 'Roman (a-z)' }, { value: 'deva', label: 'Keep Hindi' }], default: 'roman' },
    { key: 'sep', label: 'Separator', type: 'segmented', options: [{ value: '-', label: 'Hyphen -' }, { value: '_', label: 'Underscore _' }], default: '-' },
    { key: 'stop', label: 'Remove small words (का, की, में, है)', type: 'checkbox', default: false },
    { key: 'max', label: 'Maximum length (0 = no limit)', type: 'number', default: 75, min: 0, max: 300 },
    { key: 'prefix', label: 'Web address before the slug', type: 'text', default: '', placeholder: 'https://example.com/blog/' },
    { key: 'encode', label: 'Percent-encode Hindi letters', type: 'checkbox', default: false, showIf: (v) => v.mode === 'deva' },
  ],
  transform: (s, o) =>
    s
      .split('\n')
      .map((line) => {
        if (!line.trim()) return '';
        let words = line.normalize('NFC').split(/[^\p{L}\p{M}\p{N}\u200C\u200D]+/u).filter(Boolean);
        if (o.stop) {
          const kept = words.filter((w) => !STOP.has(w));
          if (kept.length) words = kept;
        }
        if (o.mode === 'roman')
          words = words
            .map((w) => devaToRoman(toDeva(w), { style: 'hinglish', dropSchwa: true }).normalize('NFKD').replace(/[^A-Za-z0-9]/g, '').toLowerCase())
            .filter(Boolean);
        else words = words.map((w) => w.toLowerCase());
        if (!words.length) return '';
        const max = Number.isFinite(o.max) && o.max > 0 ? Math.floor(o.max) : Infinity;
        let slug = '';
        for (const w of words) {
          const next = slug ? slug + o.sep + w : w;
          if ([...next].length > max) {
            if (!slug) slug = o.mode === 'roman' ? w.slice(0, max) : w;
            break;
          }
          slug = next;
        }
        return `${o.prefix ?? ''}${o.mode === 'deva' && o.encode ? encodeURIComponent(slug) : slug}`;
      })
      .join('\n'),
  downloadName: 'slugs.txt',
  stats: (_i, out) => {
    const l = out.split('\n').filter(Boolean);
    return [
      { label: 'Slugs', value: l.length },
      { label: 'Longest', value: l.length ? Math.max(...l.map((x) => [...x].length)) : 0 },
      { label: 'Duplicates', value: l.length - new Set(l).size },
    ];
  },
});

export default tools({
  'indic-script-converter': scriptConverter,
  'hindi-to-roman': hindiToRoman,
  'hindi-word-counter': wordCounter,
  'hindi-number-names': numberNames,
  'hindi-lorem-ipsum': lorem,
  'urdu-numerals-converter': urduNumerals,
  'indian-number-formatter': numberFormatter,
  'indian-language-detector': detector,
  'hindi-slug-generator': slugGenerator,
});
