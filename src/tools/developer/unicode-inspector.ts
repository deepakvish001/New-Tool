// Unicode inspector: code point, category, script, UTF-8/UTF-16 bytes for every character; finds invisible characters.
import type { ToolMount } from '../types';
import { h, stack, panel, textarea, setChildren, debounce, table, statGrid, notice, checkbox, copyText, toast } from '../../lib/ui';
import { ensureStyles, injectStyle, utf8, toHex } from './_dev';

const CATS: [string, string][] = [
  ['Lu', 'Uppercase letter'], ['Ll', 'Lowercase letter'], ['Lt', 'Titlecase letter'], ['Lm', 'Modifier letter'], ['Lo', 'Other letter'],
  ['Mn', 'Non-spacing mark'], ['Mc', 'Spacing mark'], ['Me', 'Enclosing mark'], ['Nd', 'Decimal digit'], ['Nl', 'Letter number'], ['No', 'Other number'],
  ['Pc', 'Connector punctuation'], ['Pd', 'Dash'], ['Ps', 'Open punctuation'], ['Pe', 'Close punctuation'], ['Pi', 'Initial quote'], ['Pf', 'Final quote'],
  ['Po', 'Other punctuation'], ['Sm', 'Math symbol'], ['Sc', 'Currency symbol'], ['Sk', 'Modifier symbol'], ['So', 'Other symbol'], ['Zs', 'Space separator'],
  ['Zl', 'Line separator'], ['Zp', 'Paragraph separator'], ['Cc', 'Control'], ['Cf', 'Format (invisible)'], ['Co', 'Private use'], ['Cs', 'Surrogate'],
];
const CAT_RE = CATS.map(([c, n]) => [c, n, new RegExp(`^\\p{gc=${c}}$`, 'u')] as const);
const SCRIPTS = ['Latin', 'Greek', 'Cyrillic', 'Armenian', 'Hebrew', 'Arabic', 'Devanagari', 'Bengali', 'Gurmukhi', 'Gujarati', 'Oriya', 'Tamil', 'Telugu', 'Kannada', 'Malayalam', 'Sinhala', 'Thai', 'Lao', 'Tibetan', 'Myanmar', 'Georgian', 'Hangul', 'Ethiopic', 'Khmer', 'Mongolian', 'Hiragana', 'Katakana', 'Han', 'Common', 'Inherited'];
const SCRIPT_RE = SCRIPTS.map((s) => {
  try {
    return [s, new RegExp(`^\\p{Script=${s}}$`, 'u')] as const;
  } catch {
    return null;
  }
}).filter(Boolean) as (readonly [string, RegExp])[];

const SPECIAL: Record<number, string> = {
  0x00: 'NULL', 0x09: 'CHARACTER TABULATION (tab)', 0x0a: 'LINE FEED (LF)', 0x0d: 'CARRIAGE RETURN (CR)', 0x20: 'SPACE', 0xa0: 'NO-BREAK SPACE',
  0xad: 'SOFT HYPHEN', 0x034f: 'COMBINING GRAPHEME JOINER', 0x061c: 'ARABIC LETTER MARK', 0x115f: 'HANGUL CHOSEONG FILLER', 0x1160: 'HANGUL JUNGSEONG FILLER',
  0x180e: 'MONGOLIAN VOWEL SEPARATOR', 0x2000: 'EN QUAD', 0x2001: 'EM QUAD', 0x2002: 'EN SPACE', 0x2003: 'EM SPACE', 0x2004: 'THREE-PER-EM SPACE',
  0x2005: 'FOUR-PER-EM SPACE', 0x2006: 'SIX-PER-EM SPACE', 0x2007: 'FIGURE SPACE', 0x2008: 'PUNCTUATION SPACE', 0x2009: 'THIN SPACE', 0x200a: 'HAIR SPACE',
  0x200b: 'ZERO WIDTH SPACE', 0x200c: 'ZERO WIDTH NON-JOINER', 0x200d: 'ZERO WIDTH JOINER', 0x200e: 'LEFT-TO-RIGHT MARK', 0x200f: 'RIGHT-TO-LEFT MARK',
  0x2028: 'LINE SEPARATOR', 0x2029: 'PARAGRAPH SEPARATOR', 0x202a: 'LEFT-TO-RIGHT EMBEDDING', 0x202b: 'RIGHT-TO-LEFT EMBEDDING', 0x202c: 'POP DIRECTIONAL FORMATTING',
  0x202d: 'LEFT-TO-RIGHT OVERRIDE', 0x202e: 'RIGHT-TO-LEFT OVERRIDE', 0x202f: 'NARROW NO-BREAK SPACE', 0x205f: 'MEDIUM MATHEMATICAL SPACE', 0x2060: 'WORD JOINER',
  0x2061: 'FUNCTION APPLICATION', 0x2062: 'INVISIBLE TIMES', 0x2063: 'INVISIBLE SEPARATOR', 0x2064: 'INVISIBLE PLUS', 0x2066: 'LEFT-TO-RIGHT ISOLATE',
  0x2067: 'RIGHT-TO-LEFT ISOLATE', 0x2068: 'FIRST STRONG ISOLATE', 0x2069: 'POP DIRECTIONAL ISOLATE', 0x3000: 'IDEOGRAPHIC SPACE', 0x3164: 'HANGUL FILLER',
  0xfe0e: 'VARIATION SELECTOR-15 (text style)', 0xfe0f: 'VARIATION SELECTOR-16 (emoji style)', 0xfeff: 'ZERO WIDTH NO-BREAK SPACE (BOM)', 0xfffc: 'OBJECT REPLACEMENT CHARACTER',
  0xfffd: 'REPLACEMENT CHARACTER', 0x2013: 'EN DASH', 0x2014: 'EM DASH', 0x2018: 'LEFT SINGLE QUOTATION MARK', 0x2019: 'RIGHT SINGLE QUOTATION MARK',
  0x201c: 'LEFT DOUBLE QUOTATION MARK', 0x201d: 'RIGHT DOUBLE QUOTATION MARK', 0x2026: 'HORIZONTAL ELLIPSIS', 0x20b9: 'INDIAN RUPEE SIGN', 0x20ac: 'EURO SIGN',
};
const SUSPICIOUS = (cp: number) => (cp >= 0x200b && cp <= 0x200f) || (cp >= 0x202a && cp <= 0x202e) || (cp >= 0x2060 && cp <= 0x2069) || cp === 0xfeff || cp === 0xad || cp === 0x180e || cp === 0x034f || cp === 0x061c || cp === 0x3164 || cp === 0x115f || cp === 0x1160 || (cp >= 0xe0000 && cp <= 0xe007f);

function category(ch: string): [string, string] {
  for (const [c, n, re] of CAT_RE) if (re.test(ch)) return [c, n];
  return ['Cn', 'Unassigned'];
}
function script(ch: string): string {
  for (const [s, re] of SCRIPT_RE) if (re.test(ch)) return s;
  return 'Other';
}

const mount: ToolMount = (root) => {
  ensureStyles();
  injectStyle('dv-uni', `.dv-uni-ch{font-size:20px;min-width:36px;display:inline-block;text-align:center;cursor:pointer}.dv-uni-ch.ctl{font-size:12.5px;font-family:var(--mono);color:var(--warning)}tr.dv-sus td{background:var(--warning-soft)}`);
  const inp = textarea({ rows: 4, value: 'Café 👩🏽‍💻 ₹500 “quotes”​ and a hidden zero-width space · नमस्ते', attrs: { 'aria-label': 'Text to inspect' } });
  const onlySus = checkbox('Show only invisible / unusual characters', { onChange: () => run() });
  const stats = statGrid();
  const warn = h('div');
  const out = h('div');
  function run() {
    const s = inp.value;
    const cps = [...s];
    let graphemes = cps.length;
    try {
      graphemes = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].length;
    } catch {
      /* ignore */
    }
    const sus = cps.filter((c) => SUSPICIOUS(c.codePointAt(0)!));
    stats.update([
      { label: 'Visible characters', value: graphemes, hint: 'Grapheme clusters' },
      { label: 'Code points', value: cps.length },
      { label: 'UTF-16 units', value: s.length, hint: 'JavaScript string length' },
      { label: 'UTF-8 bytes', value: utf8(s).length },
      { label: 'Invisible / control', value: sus.length },
    ]);
    setChildren(warn, sus.length ? notice(`Found ${sus.length} invisible or direction-changing character${sus.length === 1 ? '' : 's'} (highlighted). These can hide in copied text, break code or spoof links.`, 'warn') : null);
    const rows: (string | Node)[][] = [];
    const trs: boolean[] = [];
    cps.slice(0, 3000).forEach((ch, i) => {
      const cp = ch.codePointAt(0)!;
      const isSus = SUSPICIOUS(cp);
      if (onlySus.input.checked && !isSus && !(cp < 32 || cp === 0x7f || cp === 0xa0)) return;
      const [cat, catName] = category(ch);
      const visible = !(cat.startsWith('C') || cat.startsWith('Z'));
      const u16 = [...Array(ch.length).keys()].map((k) => ch.charCodeAt(k).toString(16).toUpperCase().padStart(4, '0')).join(' ');
      rows.push([
        String(i + 1),
        h('span', { class: 'dv-uni-ch' + (visible ? '' : ' ctl'), title: 'Copy', onClick: async () => { await copyText(ch); toast('Copied'); } }, visible ? ch : cp === 0x20 ? '␠' : `U+${cp.toString(16).toUpperCase()}`),
        h('code', null, `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`),
        h('span', null, SPECIAL[cp] ?? (cp < 32 ? 'Control character' : ''), SPECIAL[cp] ? null : h('span', { class: 'tk-hint' }, catName)),
        h('code', null, cat),
        script(ch),
        h('code', null, toHex(utf8(ch), ' ', true)),
        h('code', null, u16),
        h('code', null, `&#${cp};`),
        h('code', null, cp > 0xffff ? `\\u{${cp.toString(16)}}` : `\\u${cp.toString(16).padStart(4, '0')}`),
      ]);
      trs.push(isSus);
    });
    const t = table(['#', 'Char', 'Code point', 'Name / category', 'Cat', 'Script', 'UTF-8', 'UTF-16', 'HTML', 'JS escape'], rows);
    t.querySelectorAll('tbody tr').forEach((tr, i) => trs[i] && tr.classList.add('dv-sus'));
    setChildren(out, rows.length ? t : h('div', { class: 'tk-hint' }, onlySus.input.checked ? 'No invisible characters found.' : 'Type or paste text.'), cps.length > 3000 ? h('div', { class: 'tk-hint' }, 'Showing the first 3,000 characters.') : null);
  }
  inp.addEventListener('input', debounce(run, 150));
  const cleaned = () => [...inp.value].filter((c) => !SUSPICIOUS(c.codePointAt(0)!)).join('');
  root.append(
    stack(
      panel({ title: 'Text', actions: [h('button', { class: 'tk-btn sm', type: 'button', onClick: async () => { await copyText(cleaned()); toast('Copied text without invisible characters'); } }, 'Copy cleaned text')] }, inp, h('div', { style: 'margin-top:10px' }, onlySus)),
      stats,
      warn,
      panel('Characters', out),
    ),
  );
  run();
};

export default mount;
