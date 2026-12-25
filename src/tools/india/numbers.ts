import type { ToolMount } from '../types';
import { h, stack, panel, setChildren, notice, copyButton, table, kv, debounce } from '../../lib/ui';
import { renderOptions, type OptionSpec } from '../../lib/options';
import { textTool } from '../../lib/factories';
import { intToWords, intToWordsIntl, parseAmount, groupIndian, groupIntl, rupeesInWords, toPaise, toCase, HINDI_0_99 } from './_words';

function copyRow(label: string, text: string, big = false) {
  return h(
    'div',
    { class: 'tk-field' },
    h('span', { class: 'tk-label' }, label),
    h(
      'div',
      { class: 'tk-row', style: 'flex-wrap:nowrap;align-items:flex-start' },
      h('div', { style: `flex:1;min-width:0;font-size:${big ? '1.15rem' : '1rem'};font-weight:${big ? 650 : 500};overflow-wrap:anywhere;line-height:1.45` }, text),
      copyButton(() => text),
    ),
  );
}

const EN_DIGITS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];

// ---------------------------------------------------------------------------
const numberWords: ToolMount = (root) => {
  const out = h('div', { class: 'tk-col' });
  const opts = renderOptions(
    [
      { key: 'n', label: 'Number', type: 'text', default: '12,34,56,789', placeholder: 'e.g. 1500000 or 12,50,000.75', width: 'full', mono: true },
      { key: 'case', label: 'Letter case', type: 'select', options: [{ value: 'title', label: 'Title Case' }, { value: 'upper', label: 'UPPERCASE' }, { value: 'lower', label: 'lowercase' }, { value: 'sentence', label: 'Sentence case' }], default: 'title' },
      { key: 'arab', label: 'Use Arab / Kharab for very large numbers', type: 'checkbox', default: false },
    ],
    debounce(() => update(), 60),
  );
  function update() {
    const p = parseAmount(String(opts.values.n));
    if (!p) return setChildren(out, notice('Enter a number using digits (commas and a decimal point are fine).', 'info'));
    if (p.int.toString().length > 40) return setChildren(out, notice('That number is too long (max 40 digits).', 'warn'));
    const sign = p.neg ? -1n : 1n;
    const o = { arab: !!opts.values.arab };
    let en = intToWords(p.int * sign, 'en', o);
    let hi = intToWords(p.int * sign, 'hi', o);
    let intl = intToWordsIntl(p.int * sign);
    const frac = p.frac.replace(/0+$/, '');
    if (frac) {
      en += ' Point ' + frac.split('').map((d) => EN_DIGITS[+d]).join(' ');
      intl += ' Point ' + frac.split('').map((d) => EN_DIGITS[+d]).join(' ');
      hi += ' दशमलव ' + frac.split('').map((d) => HINDI_0_99[+d]).join(' ');
    }
    const c = String(opts.values.case);
    const digits = (p.neg ? '-' : '') + p.int.toString();
    const fracPart = frac ? '.' + frac : '';
    setChildren(
      out,
      copyRow('Indian system (English)', toCase(en, c), true),
      copyRow('हिंदी में (Hindi)', hi, true),
      copyRow('International system (million/billion)', toCase(intl, c)),
      kv([
        ['Indian format', groupIndian(digits) + fracPart],
        ['International format', (p.neg ? '-' : '') + groupIntl(p.int.toString()) + fracPart],
        ['Digits', String(p.int.toString().length)],
      ]),
    );
  }
  root.append(stack(panel('Enter a number', opts.el), panel('In words', out), placeValues()));
  update();
};

function placeValues() {
  const rows: [string, string, string, string][] = [
    ['Ones (इकाई)', '1', '1', 'One'],
    ['Ten (दहाई)', '10', '10', 'Ten'],
    ['Hundred (सैकड़ा)', '100', '100', 'Hundred'],
    ['Thousand (हज़ार)', '1,000', '1,000', 'Thousand'],
    ['Ten thousand (दस हज़ार)', '10,000', '10,000', 'Ten thousand'],
    ['Lakh (लाख)', '1,00,000', '100,000', 'Hundred thousand'],
    ['Ten lakh (दस लाख)', '10,00,000', '1,000,000', 'One million'],
    ['Crore (करोड़)', '1,00,00,000', '10,000,000', 'Ten million'],
    ['Ten crore (दस करोड़)', '10,00,00,000', '100,000,000', 'Hundred million'],
    ['Arab (अरब) = 100 crore', '1,00,00,00,000', '1,000,000,000', 'One billion'],
    ['Kharab (खरब) = 100 arab', '1,00,00,00,00,000', '100,000,000,000', 'Hundred billion'],
  ];
  return panel('Indian place values', table(['Indian name', 'Indian grouping', 'International grouping', 'International name'], rows));
}

// ---------------------------------------------------------------------------
const rupeeWords: ToolMount = (root) => {
  const out = h('div', { class: 'tk-col' });
  const spec: OptionSpec[] = [
    { key: 'amt', label: 'Amount (₹)', type: 'text', default: '125000.50', placeholder: '125000.50', mono: true, width: 'full' },
    { key: 'style', label: 'Format', type: 'select', options: [{ value: 'prefix', label: 'Rupees … Only (cheque)' }, { value: 'suffix', label: '… Rupees Only' }, { value: 'inr', label: 'INR … Only' }], default: 'prefix' },
    { key: 'case', label: 'Letter case', type: 'select', options: [{ value: 'title', label: 'Title Case' }, { value: 'upper', label: 'UPPERCASE' }, { value: 'sentence', label: 'Sentence case' }], default: 'title' },
    { key: 'only', label: 'End with "Only"', type: 'checkbox', default: true },
    { key: 'hyphen', label: 'Hyphens (Twenty-Five)', type: 'checkbox', default: true },
    { key: 'arab', label: 'Arab / Kharab', type: 'checkbox', default: false },
  ];
  const opts = renderOptions(spec, debounce(() => update(), 60));
  function update() {
    const v = opts.values;
    try {
      const p = parseAmount(String(v.amt));
      if (p && p.int.toString().length > 30) throw new Error('That amount is too large.');
      const en = toCase(rupeesInWords(String(v.amt), { style: v.style, only: v.only, arab: v.arab, hyphen: v.hyphen }), v.case);
      const hi = rupeesInWords(String(v.amt), { lang: 'hi', only: v.only, arab: v.arab });
      const { rupees, paise } = toPaise(p!);
      const figure = `₹ ${groupIndian(rupees.toString())}${paise ? '.' + String(paise).padStart(2, '0') : ''}/-`;
      setChildren(
        out,
        copyRow('In words (English)', en, true),
        copyRow('शब्दों में (Hindi)', hi, true),
        copyRow('In figures', figure),
        h(
          'div',
          { class: 'tk-col', style: 'gap:6px' },
          h('span', { class: 'tk-label' }, 'Cheque preview'),
          h(
            'div',
            { style: 'border:1px solid var(--border-strong);border-radius:var(--radius);padding:18px;background:var(--surface-2);display:grid;grid-template-columns:1fr auto;gap:14px;align-items:end' },
            h('div', null, h('div', { class: 'tk-hint' }, 'Rupees'), h('div', { style: 'border-bottom:1px dashed var(--border-strong);padding:4px 0;font-family:var(--mono);font-size:.9rem;overflow-wrap:anywhere' }, en.replace(/^Rupees\s+/i, ''))),
            h('div', { style: 'border:1.5px solid var(--text-2);border-radius:6px;padding:6px 10px;font-family:var(--mono);font-weight:700;white-space:nowrap' }, figure),
          ),
          h('p', { class: 'tk-hint', style: 'margin:0' }, 'Tip: write the words right after "Rupees" without gaps, end with "Only", and draw a line through any empty space so nothing can be added.'),
        ),
      );
    } catch (e: any) {
      setChildren(out, notice(e.message, 'info'));
    }
  }
  root.append(stack(panel('Amount', opts.el), panel('Result', out)));
  update();
};

// ---------------------------------------------------------------------------
const UNITS = [
  { id: 'unit', label: 'Rupees / units', f: 1 },
  { id: 'thousand', label: 'Thousand', f: 1e3 },
  { id: 'lakh', label: 'Lakh', f: 1e5 },
  { id: 'crore', label: 'Crore', f: 1e7 },
  { id: 'arab', label: 'Arab (100 crore)', f: 1e9 },
  { id: 'kharab', label: 'Kharab (100 arab)', f: 1e11 },
  { id: 'million', label: 'Million', f: 1e6 },
  { id: 'billion', label: 'Billion', f: 1e9 },
  { id: 'trillion', label: 'Trillion', f: 1e12 },
];

const lakhCrore: ToolMount = (root) => {
  const out = h('div', { class: 'tk-col' });
  const opts = renderOptions(
    [
      { key: 'v', label: 'Value', type: 'number', default: 2.5 },
      { key: 'u', label: 'Unit', type: 'select', options: UNITS.map((u) => ({ value: u.id, label: u.label })), default: 'crore' },
    ],
    debounce(() => update(), 40),
  );
  const show = (n: number) => {
    if (!Number.isFinite(n)) return '—';
    if (n !== 0 && Math.abs(n) < 1e-6) return n.toExponential(4);
    return n.toLocaleString('en-IN', { maximumFractionDigits: 6 });
  };
  function update() {
    const v = Number(opts.values.v);
    const u = UNITS.find((x) => x.id === opts.values.u)!;
    if (!Number.isFinite(v)) return setChildren(out, notice('Enter a number.', 'info'));
    const base = v * u.f;
    const indian = UNITS.filter((x) => ['unit', 'thousand', 'lakh', 'crore', 'arab', 'kharab'].includes(x.id));
    const intl = UNITS.filter((x) => ['unit', 'thousand', 'million', 'billion', 'trillion'].includes(x.id));
    const whole = Math.round(base);
    const wordsOk = Math.abs(base) < 1e20 && Number.isFinite(base);
    setChildren(
      out,
      h('div', { class: 'tk-big-result' }, `${show(v)} ${u.label.replace(/ \(.*\)/, '')} = ${whole.toLocaleString('en-IN')}`),
      h('div', { class: 'tk-hint' }, `International: ${Math.round(base).toLocaleString('en-US')}`),
      wordsOk ? h('div', null, intToWords(BigInt(whole), 'en'), h('br'), h('span', { class: 'tk-hint' }, intToWordsIntl(BigInt(whole)))) : null,
      h('div', { class: 'tk-grid-2' },
        panel('Indian system', table(['Unit', 'Value'], indian.map((x) => [x.label, show(base / x.f)]))),
        panel('International system', table(['Unit', 'Value'], intl.map((x) => [x.label, show(base / x.f)]))),
      ),
    );
  }
  root.append(stack(panel('Convert', opts.el), panel('Result', out), placeValues()));
  update();
};

// ---------------------------------------------------------------------------
const SCRIPTS: Record<string, { label: string; zero: number }> = {
  devanagari: { label: 'Devanagari (०१२३)', zero: 0x0966 },
  western: { label: 'Western (0123)', zero: 0x30 },
  bengali: { label: 'Bengali / Assamese (০১২৩)', zero: 0x09e6 },
  gurmukhi: { label: 'Gurmukhi (੦੧੨੩)', zero: 0x0a66 },
  gujarati: { label: 'Gujarati (૦૧૨૩)', zero: 0x0ae6 },
  odia: { label: 'Odia (୦୧୨୩)', zero: 0x0b66 },
  tamil: { label: 'Tamil (௦௧௨௩)', zero: 0x0be6 },
  telugu: { label: 'Telugu (౦౧౨౩)', zero: 0x0c66 },
  kannada: { label: 'Kannada (೦೧೨೩)', zero: 0x0ce6 },
  malayalam: { label: 'Malayalam (൦൧൨൩)', zero: 0x0d66 },
};
const ALL_ZEROS = Object.values(SCRIPTS).map((s) => s.zero);

function digitValue(cp: number): number {
  for (const z of ALL_ZEROS) if (cp >= z && cp <= z + 9) return cp - z;
  return -1;
}

const devanagari = textTool({
  options: [
    { key: 'to', label: 'Convert digits to', type: 'select', options: Object.entries(SCRIPTS).map(([value, s]) => ({ value, label: s.label })), default: 'devanagari' },
    { key: 'from', label: 'Convert digits from', type: 'select', options: [{ value: 'any', label: 'Any script (auto)' }, ...Object.entries(SCRIPTS).map(([value, s]) => ({ value, label: s.label }))], default: 'any' },
  ],
  sample: 'मूल्य: ₹1,25,000 | दिनांक 15/08/2025 | फ़ोन 98765 43210\nदाम: ₹१,२५,००० | ৳ ১২৩ | ੧੨੩',
  swap: true,
  downloadName: 'digits.txt',
  transform: (input, o) => {
    const target = SCRIPTS[o.to].zero;
    const src = o.from === 'any' ? null : SCRIPTS[o.from].zero;
    let out = '';
    for (const ch of input) {
      const cp = ch.codePointAt(0)!;
      const d = src === null ? digitValue(cp) : cp >= src && cp <= src + 9 ? cp - src : -1;
      out += d >= 0 ? String.fromCodePoint(target + d) : ch;
    }
    return out;
  },
  stats: (inp) => {
    let n = 0;
    for (const ch of inp) if (digitValue(ch.codePointAt(0)!) >= 0) n++;
    return [{ label: 'Digits converted', value: n }];
  },
});

export default {
  'indian-number-words': numberWords,
  'rupees-in-words': rupeeWords,
  'lakh-crore-converter': lakhCrore,
  'devanagari-numerals': devanagari,
} satisfies Record<string, ToolMount>;

