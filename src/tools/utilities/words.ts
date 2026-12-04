/** Number to words and amount in words (cheque writer). */
import { calcTool } from '../../lib/factories';
import { fmt, money, statGrid } from '../../lib/ui';
import { bigText, CURRENCIES, col } from './_kit';
import { numberToWords, amountInWords, applyCase, parseDecimal, CURRENCY_WORDS, type Case } from './_words';

const CASES = [
  { value: 'sentence', label: 'Sentence case' },
  { value: 'title', label: 'Title Case' },
  { value: 'lower', label: 'lower case' },
  { value: 'upper', label: 'UPPER CASE' },
];

function grouped(input: string, indian: boolean): string {
  const p = parseDecimal(input);
  if (!p) return input;
  const s = p.int.toString();
  let g: string;
  if (indian && s.length > 3) g = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + s.slice(-3);
  else g = s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (p.neg ? '−' : '') + g + (p.frac ? '.' + p.frac : '');
}

const numberToWordsTool = calcTool({
  fields: [
    { key: 'n', label: 'Number', type: 'text', default: '1234567.89', mono: true, placeholder: 'e.g. 2026 or 12,50,000 or 3.75' },
    { key: 'system', label: 'Number system', type: 'segmented', options: [{ value: 'intl', label: 'International' }, { value: 'indian', label: 'Indian (lakh/crore)' }], default: 'intl' },
    { key: 'kind', label: 'Write as', type: 'select', options: [{ value: 'cardinal', label: 'Cardinal (one, two…)' }, { value: 'ordinal', label: 'Ordinal (first, second…)' }], default: 'cardinal' },
    { key: 'decimals', label: 'Decimals', type: 'select', options: [{ value: 'digits', label: '"point five six"' }, { value: 'fraction', label: '"fifty-six hundredths"' }], default: 'digits' },
    { key: 'case', label: 'Letter case', type: 'select', options: CASES, default: 'sentence' },
    { key: 'and', label: 'Use "and" (British style)', type: 'checkbox', default: false },
  ],
  compute: (v) => {
    if (!String(v.n).trim()) return { error: 'Enter a number.' };
    try {
      const opts = { ordinal: v.kind === 'ordinal', decimals: v.decimals, and: v.and, hyphen: true };
      const out = applyCase(numberToWords(v.n, { ...opts, system: v.system }), v.case as Case);
      const intl = applyCase(numberToWords(v.n, { ...opts, system: 'intl' }), v.case as Case);
      const ind = applyCase(numberToWords(v.n, { ...opts, system: 'indian' }), v.case as Case);
      return {
        element: col(
          bigText(out),
          statGrid([
            { label: 'In figures', value: grouped(v.n, v.system === 'indian') },
            { label: 'Word count', value: fmt(out.split(/\s+/).length) },
            { label: 'Characters', value: fmt(out.length) },
          ]),
        ),
        table: { headers: ['System', 'Words'], rows: [['International', intl], ['Indian', ind]], title: 'Both number systems' },
      };
    } catch (e: any) {
      return { error: e.message };
    }
  },
});

const amountTool = calcTool({
  fields: [
    { key: 'amt', label: 'Amount', type: 'text', default: '125450.75', mono: true, placeholder: 'e.g. 1,25,450.75' },
    { key: 'currency', label: 'Currency', type: 'select', options: CURRENCIES.filter((c) => CURRENCY_WORDS[c.value]), default: 'INR' },
    { key: 'system', label: 'Number system', type: 'segmented', options: [{ value: 'auto', label: 'Auto' }, { value: 'intl', label: 'International' }, { value: 'indian', label: 'Indian' }], default: 'auto' },
    {
      key: 'style',
      label: 'Format',
      type: 'select',
      options: [
        { value: 'words', label: 'Words (… Rupees and … Paise)' },
        { value: 'cheque-in', label: 'Indian cheque (Rupees … and Paise …)' },
        { value: 'cheque-us', label: 'US check (… and 75/100 dollars)' },
      ],
      default: 'words',
    },
    { key: 'only', label: 'Add "Only" at the end', type: 'checkbox', default: true },
    { key: 'case', label: 'Letter case', type: 'select', options: CASES, default: 'title' },
  ],
  compute: (v) => {
    if (!String(v.amt).trim()) return { error: 'Enter an amount.' };
    const system = v.system === 'auto' ? (['INR', 'PKR', 'NPR', 'BDT', 'LKR'].includes(v.currency) ? 'indian' : 'intl') : v.system;
    try {
      const out = amountInWords(v.amt, v.currency, { system, style: v.style, only: v.only, case: v.case as Case });
      const p = parseDecimal(v.amt)!;
      const num = Number(`${p.neg ? '-' : ''}${p.int}.${p.frac || '0'}`);
      const rows = [
        ['Words', amountInWords(v.amt, v.currency, { system, style: 'words', only: v.only, case: 'title' })],
        ['Indian cheque', amountInWords(v.amt, v.currency, { system: 'indian', style: 'cheque-in', only: true, case: 'title' })],
        ['US check', amountInWords(v.amt, v.currency, { system: 'intl', style: 'cheque-us', only: false, case: 'sentence' })],
        ['UPPER CASE', amountInWords(v.amt, v.currency, { system, style: v.style, only: v.only, case: 'upper' })],
      ];
      return {
        element: col(bigText(out), statGrid([{ label: 'In figures', value: Number.isFinite(num) && Math.abs(num) < 1e15 ? money(num, v.currency) : grouped(v.amt, system === 'indian') }])),
        table: { headers: ['Style', 'Text'], rows, title: 'Other formats' },
        note: 'Amounts are rounded to the currency’s smallest unit (e.g. 2 decimals for rupees and dollars). Always double-check cheques before signing.',
      };
    } catch (e: any) {
      return { error: e.message };
    }
  },
});

export default {
  'number-to-words': numberToWordsTool,
  'amount-in-words': amountTool,
};
