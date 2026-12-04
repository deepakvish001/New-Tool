// Small regex utilities: escape, split, extract matches.
import { textTool, tools, type OptionValues } from '../../lib/factories';
import './_dev';

export const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const escapeClass = (s: string) => s.replace(/[\]\\^-]/g, '\\$&');

function compile(src: string, flags: string, forceG = false): RegExp {
  if (!src) throw new Error('Enter a regular expression in the options.');
  let f = flags.replace(/[^dgimsuvy]/g, '');
  if (forceG && !f.includes('g')) f += 'g';
  f = [...new Set(f)].join('');
  try {
    return new RegExp(src, f);
  } catch (e: any) {
    throw new Error(`Invalid regular expression: ${e.message}`);
  }
}

/** Turn capturing groups into non-capturing ones (respecting escapes and character classes). */
function nonCapturing(src: string): string {
  let out = '';
  let inClass = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === '\\') {
      out += c + (src[i + 1] ?? '');
      i++;
      continue;
    }
    if (inClass) {
      if (c === ']') inClass = false;
      out += c;
      continue;
    }
    if (c === '[') inClass = true;
    if (c === '(') {
      const named = /^\(\?<([A-Za-z_$][\w$]*)>/.exec(src.slice(i));
      if (named) {
        out += '(?:';
        i += named[0].length - 1;
        continue;
      }
      if (src[i + 1] !== '?') {
        out += '(?:';
        continue;
      }
    }
    out += c;
  }
  return out;
}

function escapeTool(s: string, o: OptionValues) {
  if (o.dir === 'unescape') return s.replace(/\\(.)/g, '$1');
  const lines = o.perLine ? s.split('\n') : [s];
  const esc = lines.map((l) => (o.target === 'class' ? escapeClass(l) : escapeRegex(l)));
  switch (o.output) {
    case 'literal':
      return esc.map((e) => `/${e}/`).join('\n');
    case 'string':
      return esc.map((e) => JSON.stringify(e)).join('\n');
    case 'alternation':
      return `(?:${esc.join('|')})`;
    default:
      return esc.join('\n');
  }
}

export default tools({
  'regex-escape': textTool({
    options: [
      { key: 'dir', label: 'Direction', type: 'segmented', options: [{ value: 'escape', label: 'Escape' }, { value: 'unescape', label: 'Unescape' }], default: 'escape' },
      { key: 'target', label: 'Use inside', type: 'select', options: [{ value: 'pattern', label: 'A pattern' }, { value: 'class', label: 'A character class [ ]' }], default: 'pattern', showIf: (v) => v.dir === 'escape' },
      {
        key: 'output',
        label: 'Output as',
        type: 'select',
        options: [
          { value: 'plain', label: 'Escaped text' },
          { value: 'literal', label: 'Regex literal /…/' },
          { value: 'string', label: 'String for new RegExp("…")' },
          { value: 'alternation', label: 'One pattern matching any line (a|b|c)' },
        ],
        default: 'plain',
        showIf: (v) => v.dir === 'escape',
      },
      { key: 'perLine', label: 'Treat each line separately', type: 'checkbox', default: true, showIf: (v) => v.dir === 'escape' },
    ],
    transform: escapeTool,
    initial: 'price (USD): $19.99 + tax?\nfile[1].txt',
    sample: 'https://example.com/path?a=1&b=[2]\n*.min.js\n(c) 2026 ToolNest',
    mono: true,
    swap: true,
  }),
  'regex-splitter': textTool({
    options: [
      { key: 'pattern', label: 'Split on (regex)', type: 'text', default: '\\s*[,;|]\\s*', mono: true, width: 'lg' },
      { key: 'flags', label: 'Flags', type: 'text', default: '', mono: true, width: 'sm', placeholder: 'i, m, s, u' },
      { key: 'removeEmpty', label: 'Remove empty parts', type: 'checkbox', default: true },
      { key: 'trim', label: 'Trim parts', type: 'checkbox', default: true },
      { key: 'dropGroups', label: 'Drop captured separators', type: 'checkbox', default: true, hint: 'JavaScript includes capture groups in split results.' },
      { key: 'join', label: 'Join parts with', type: 'select', options: [{ value: 'nl', label: 'New line' }, { value: 'comma', label: 'Comma' }, { value: 'json', label: 'JSON array' }], default: 'nl' },
    ],
    transform: (s, o) => {
      if (!s) return '';
      let src = o.pattern as string;
      if (o.dropGroups) src = nonCapturing(src);
      const re = compile(src, o.flags);
      let parts = s.split(re).map((p) => (p === undefined ? '' : p));
      if (o.trim) parts = parts.map((p) => p.trim());
      if (o.removeEmpty) parts = parts.filter((p) => p !== '');
      if (o.join === 'json') return JSON.stringify(parts, null, 2);
      return parts.join(o.join === 'comma' ? ', ' : '\n');
    },
    initial: 'apples, oranges;bananas | kiwis ,  mangoes',
    sample: 'id=1; name=Jane | role=admin, active=true',
    mono: true,
    stats: (_i, out) => [{ label: 'Parts', value: out ? (out.startsWith('[') ? (JSON.parse(out) as unknown[]).length : out.split(/\n|, /).length) : 0 }],
  }),
  'regex-match-extractor': textTool({
    options: [
      { key: 'pattern', label: 'Pattern', type: 'text', default: '[\\w.+-]+@[\\w-]+\\.[\\w.]+', mono: true, width: 'lg' },
      { key: 'flags', label: 'Flags', type: 'text', default: 'i', mono: true, width: 'sm', placeholder: 'i, m, s, u' },
      { key: 'group', label: 'Extract', type: 'text', default: '0', width: 'sm', hint: '0 = whole match, 1..n = group, or a group name' },
      { key: 'unique', label: 'Unique only', type: 'checkbox', default: true },
      { key: 'sort', label: 'Sort', type: 'select', options: [{ value: 'none', label: 'Keep order' }, { value: 'az', label: 'A → Z' }, { value: 'za', label: 'Z → A' }, { value: 'count', label: 'Most frequent first' }], default: 'none' },
      { key: 'withCount', label: 'Show counts', type: 'checkbox' },
      { key: 'join', label: 'Separator', type: 'select', options: [{ value: 'nl', label: 'New line' }, { value: 'comma', label: 'Comma' }, { value: 'tab', label: 'Tab' }, { value: 'json', label: 'JSON array' }], default: 'nl' },
    ],
    transform: (s, o) => {
      if (!s) return '';
      const re = compile(o.pattern, o.flags, true);
      const g = String(o.group ?? '0').trim() || '0';
      const vals: string[] = [];
      let n = 0;
      for (const m of s.matchAll(re)) {
        if (++n > 100000) break;
        const v = /^\d+$/.test(g) ? m[Number(g)] : m.groups?.[g];
        if (v !== undefined && v !== '') vals.push(v);
      }
      if (!/^\d+$/.test(g) && n && !(re.source.includes(`?<${g}>`))) throw new Error(`The pattern has no group named "${g}".`);
      const counts = new Map<string, number>();
      for (const v of vals) counts.set(v, (counts.get(v) ?? 0) + 1);
      let list = o.unique ? [...counts.keys()] : vals;
      if (o.sort === 'az') list = [...list].sort((a, b) => a.localeCompare(b));
      if (o.sort === 'za') list = [...list].sort((a, b) => b.localeCompare(a));
      if (o.sort === 'count') list = [...list].sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0));
      const items = o.withCount ? list.map((v) => `${v}\t${counts.get(v)}`) : list;
      if (o.join === 'json') return JSON.stringify(o.withCount ? list.map((v) => ({ value: v, count: counts.get(v) })) : list, null, 2);
      return items.join(o.join === 'comma' ? ', ' : o.join === 'tab' ? '\t' : '\n');
    },
    initial: 'Contact hello@toolnest.dev or SALES@example.com.\nCC: hello@toolnest.dev, team+news@mail.example.org',
    sample: 'Order #1042 shipped to jane@example.com on 2026-03-04; order #1043 to raj@example.in on 2026-03-05.',
    mono: true,
    stats: (_i, out) => [{ label: 'Results', value: out ? (out.trim().startsWith('[') ? (JSON.parse(out) as unknown[]).length : out.split('\n').length) : 0 }],
  }),
});
