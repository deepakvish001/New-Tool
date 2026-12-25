// Case converters: one module for UPPER/lower, all programmer cases, title & sentence case,
// the all-in-one Case Converter and the Slug Generator.
import type { ToolMount } from '../types';
import { textTool, tools } from '../../lib/factories';
import { h, stack, panel, button, textarea, debounce, readText, statGrid, fmt, checkbox } from '../../lib/ui';
import { copyCard, injectCss } from '../data/_kit';
import { words } from './_text';

/** Split an identifier or phrase into words (handles camelCase, ACRONYMS, snake_case, kebab-case…). */
export function splitWords(s: string): string[] {
  return s
    .replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, '$1 $2')
    .replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, '$1 $2')
    .split(/[^\p{L}\p{N}\p{M}\u200c\u200d]+/u)
    .filter(Boolean);
}
const cap = (w: string) => (w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w);
const perLine = (fn: (line: string) => string) => (s: string) => s.split('\n').map((l) => (l.trim() ? fn(l) : l)).join('\n');

export const camel = perLine((s) => splitWords(s).map((w, i) => (i ? cap(w) : w.toLowerCase())).join(''));
export const pascal = perLine((s) => splitWords(s).map(cap).join(''));
export const joined = (sep: string, upper = false) => perLine((s) => splitWords(s).map((w) => (upper ? w.toUpperCase() : w.toLowerCase())).join(sep));
export const snake = joined('_');
export const kebab = joined('-');
export const constant = joined('_', true);
export const dot = joined('.');
export const path = joined('/');
export const train = perLine((s) => splitWords(s).map(cap).join('-'));
export const cobol = joined('-', true);

const SMALL = new Set('a an and as at but by en for if in nor of on or per the to v v. vs vs. via up off out over into onto with from yet so'.split(' '));
export function titleCase(s: string, style: 'smart' | 'all' = 'smart'): string {
  return s
    .split('\n')
    .map((line) => {
      const parts = line.split(/(\s+)/);
      // In a line typed all in capitals, capitals do not mark an acronym.
      const shout = /\S\s+\S/.test(line) && !/[\p{Ll}\p{Lo}]/u.test(line);
      const wordIdx = parts.map((p, i) => (/\S/.test(p) ? i : -1)).filter((i) => i >= 0);
      const first = wordIdx[0];
      const last = wordIdx[wordIdx.length - 1];
      return parts
        .map((p, i) => {
          if (!/\S/.test(p)) return p;
          const lower = p.toLowerCase();
          const bare = lower.replace(/^[^\p{L}]+|[^\p{L}.]+$/gu, '');
          const prev = parts[i - 2] ?? '';
          const afterColon = /[:.!?—–]$/.test(prev);
          if (style !== 'all' && i !== first && i !== last && !afterColon && SMALL.has(bare)) return lower;
          if (!shout && /^[\p{Lu}\d]{2,}$/u.test(p.replace(/[^\p{L}\d]/gu, '')) && p.length <= 6) return p; // keep acronyms like NASA, USA
          return lower.replace(/(^|[-‐/])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()).replace(/^([^\p{L}]*)(\p{L})/u, (_, a, b) => a + b.toUpperCase());
        })
        .join('');
    })
    .join('\n');
}
export function sentenceCase(s: string): string {
  let out = s.toLowerCase().replace(/(^\s*|[.!?।]\s+|\n\s*)(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
  out = out.replace(/\bi\b(?=['’\s.,!?]|$)/g, 'I');
  return out;
}
export const capitalized = (s: string) => s.toLowerCase().replace(/(^|[\s\-‐(["'“‘/])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
export const alternating = (s: string) => {
  let i = 0;
  return [...s].map((c) => (/\p{L}/u.test(c) ? (i++ % 2 ? c.toUpperCase() : c.toLowerCase()) : c)).join('');
};
export const inverse = (s: string) => [...s].map((c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join('');

export function slugify(s: string, o: { sep?: string; lower?: boolean; max?: number; stop?: boolean; keepUnicode?: boolean } = {}): string {
  const sep = o.sep ?? '-';
  let t = s.replace(/&/g, ' and ').replace(/@/g, ' at ').replace(/[ßẞ]/g, 'ss').replace(/[æÆ]/g, 'ae').replace(/[øØ]/g, 'o').replace(/[đĐ]/g, 'd').replace(/[łŁ]/g, 'l');
  if (!o.keepUnicode) t = t.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  let ws = t.split(o.keepUnicode ? /[^\p{L}\p{N}\p{M}]+/u : /[^A-Za-z0-9]+/).filter(Boolean);
  if (o.stop) {
    const stop = new Set('a an the and or but of in on at to for with by from is are was were be'.split(' '));
    const kept = ws.filter((w) => !stop.has(w.toLowerCase()));
    if (kept.length) ws = kept;
  }
  let out = ws.join(sep);
  if (o.lower !== false) out = out.toLowerCase();
  if (o.max && out.length > o.max) {
    out = out.slice(0, o.max);
    const cut = out.lastIndexOf(sep);
    if (cut > o.max * 0.5) out = out.slice(0, cut);
  }
  return out;
}

const SAMPLE = 'The quick brown fox jumps over the lazy dog';
const IDS = 'userProfileImage\nXMLHttpRequest\nget_user_by_id\nmax-retry-count\nOrder Total Amount';
const simple = (fn: (s: string) => string, sample = IDS, extra: Partial<Parameters<typeof textTool>[0]> = {}) =>
  textTool({ transform: fn, sample, swap: true, placeholder: 'Type or paste text (one item per line)…', ...extra });

// --- all-in-one -----------------------------------------------------------------------------
injectCss('case-conv', `#tool-root .cc-input{min-height:110px}.cc-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:10px}.cc-cards .dt-card-body{max-height:160px;overflow:auto}`);
const ALL: { id: string; label: string; fn: (s: string) => string; mono?: boolean }[] = [
  { id: 'upper', label: 'UPPERCASE', fn: (s) => s.toUpperCase() },
  { id: 'lower', label: 'lowercase', fn: (s) => s.toLowerCase() },
  { id: 'title', label: 'Title Case', fn: (s) => titleCase(s) },
  { id: 'sentence', label: 'Sentence case', fn: sentenceCase },
  { id: 'capitalized', label: 'Capitalized Case', fn: capitalized },
  { id: 'camel', label: 'camelCase', fn: camel, mono: true },
  { id: 'pascal', label: 'PascalCase', fn: pascal, mono: true },
  { id: 'snake', label: 'snake_case', fn: snake, mono: true },
  { id: 'kebab', label: 'kebab-case', fn: kebab, mono: true },
  { id: 'constant', label: 'CONSTANT_CASE', fn: constant, mono: true },
  { id: 'dot', label: 'dot.case', fn: dot, mono: true },
  { id: 'path', label: 'path/case', fn: path, mono: true },
  { id: 'train', label: 'Train-Case', fn: train, mono: true },
  { id: 'cobol', label: 'COBOL-CASE', fn: cobol, mono: true },
  { id: 'alt', label: 'aLtErNaTiNg cAsE', fn: alternating },
  { id: 'inverse', label: 'iNVERSE cASE', fn: inverse },
];
const converter: ToolMount = (root, ctx) => {
  const ta = textarea({ rows: 5, placeholder: 'Type or paste your text here…', value: SAMPLE });
  ta.classList.add('cc-input');
  const perLineChk = checkbox('Programmer cases: convert each line separately', { checked: true, onChange: () => update() });
  const cards = ALL.map((c) => ({ c, card: copyCard(c.label, '', { mono: c.mono, extra: button('Use', { size: 'sm', variant: 'ghost', title: 'Replace the input with this', onClick: (e) => (e.stopPropagation(), (ta.value = c.fn(ta.value)), update()) }) }) }));
  const stats = statGrid();
  function update() {
    const v = ta.value;
    for (const { c, card } of cards) {
      const out = c.mono && !perLineChk.input.checked ? c.fn(v.replace(/\s*\n\s*/g, ' ')) : c.fn(v);
      card.set(out);
    }
    const w = words(v);
    stats.update([
      { label: 'Characters', value: fmt([...v].length) },
      { label: 'Words', value: fmt(w.length) },
      { label: 'Lines', value: fmt(v ? v.split('\n').length : 0) },
      { label: 'Uppercase letters', value: fmt((v.match(/\p{Lu}/gu) ?? []).length) },
    ]);
  }
  ta.addEventListener('input', debounce(update, 60));
  root.append(
    stack(
      panel(
        { title: 'Your text', actions: [button('Sample', { size: 'sm', variant: 'ghost', onClick: () => ((ta.value = SAMPLE), update()) }), button('Identifiers', { size: 'sm', variant: 'ghost', onClick: () => ((ta.value = IDS), update()) }), button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Clear', onClick: () => ((ta.value = ''), update(), ta.focus()) })] },
        ta,
        h('div', { style: 'margin-top:8px' }, perLineChk),
        h('div', { style: 'margin-top:12px' }, stats),
      ),
      panel('All cases · click a card to copy', h('div', { class: 'cc-cards' }, cards.map((x) => x.card))),
    ),
  );
  if (ctx.handoff.length) readText(ctx.handoff.splice(0)[0]).then((t) => ((ta.value = t), update()));
  update();
};

export default tools({
  uppercase: textTool({ transform: (s) => s.toUpperCase(), sample: 'Hello world, this is Tuloza.', swap: true }),
  lowercase: textTool({ transform: (s) => s.toLowerCase(), sample: 'HELLO WORLD, THIS IS TULOZA.', swap: true }),
  'case-converter': converter,
  'camel-case': simple(camel),
  'pascal-case': simple(pascal),
  'snake-case': simple(snake),
  'kebab-case': simple(kebab),
  'constant-case': simple(constant),
  'dot-case': simple(dot),
  'path-case': simple(path),
  'title-case': textTool({
    options: [{ key: 'style', label: 'Style', type: 'segmented', options: [{ value: 'smart', label: 'Smart (keep small words lowercase)' }, { value: 'all', label: 'Capitalize every word' }], default: 'smart' }],
    transform: (s, o) => titleCase(s, o.style),
    sample: 'the lord of the rings: the return of the king\nan introduction to machine learning with python\nwhat i learned from NASA engineers',
    swap: true,
  }),
  'sentence-case': textTool({
    transform: sentenceCase,
    sample: 'THIS IS A SHOUTY HEADLINE. please FIX the capitals! i think it works?',
    swap: true,
  }),
  'slug-generator': textTool({
    options: [
      { key: 'sep', label: 'Separator', type: 'segmented', options: [{ value: '-', label: 'hyphen -' }, { value: '_', label: 'underscore _' }, { value: '.', label: 'dot .' }], default: '-' },
      { key: 'lower', label: 'Lowercase', type: 'checkbox', default: true },
      { key: 'stop', label: 'Remove stop words (a, the, of…)', type: 'checkbox', default: false },
      { key: 'unicode', label: 'Keep non-Latin letters (e.g. हिंदी)', type: 'checkbox', default: false },
      { key: 'max', label: 'Max length', type: 'number', default: NaN, min: 1, placeholder: 'No limit', width: 'sm' },
    ],
    transform: (s, o) => s.split('\n').map((l) => (l.trim() ? slugify(l, { sep: o.sep, lower: o.lower, stop: o.stop, keepUnicode: o.unicode, max: Number.isFinite(o.max) ? o.max : 0 }) : '')).join('\n'),
    sample: '10 Best Places to Visit in Kerala (2025 Guide)!\nCafé & Crème Brûlée: A Beginner’s Recipe\nHow to Use JSON.parse() in JavaScript?',
    placeholder: 'One title per line…',
  }),
});
