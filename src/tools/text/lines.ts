// Line and whitespace tools built on textTool.
import { textTool, tools } from '../../lib/factories';
import { fmt } from '../../lib/ui';
import { joinerNeeded } from './_text';

const LIST = `banana
Apple
cherry

apple
Banana
date
  cherry
item 10
item 2
item 1`;
const lineStats = (i: string, o: string) => {
  const a = i ? i.split('\n').length : 0;
  const b = o ? o.split('\n').length : 0;
  return [
    { label: 'Lines before', value: fmt(a) },
    { label: 'Lines after', value: fmt(b) },
    { label: 'Removed', value: fmt(Math.max(0, a - b)) },
  ];
};
const lines = (s: string) => s.replace(/\r\n?/g, '\n').split('\n');

function dedupe(ls: string[], o: { ci?: boolean; trim?: boolean; keepEmpty?: boolean; keep?: 'first' | 'last' }) {
  const key = (l: string) => {
    let k = o.trim ? l.trim() : l;
    if (o.ci) k = k.toLowerCase();
    return k;
  };
  const src = o.keep === 'last' ? [...ls].reverse() : ls;
  const seen = new Set<string>();
  const out = src.filter((l) => {
    if (!l.trim() && o.keepEmpty) return true;
    const k = key(l);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  return o.keep === 'last' ? out.reverse() : out;
}

function shuffle<T>(a: T[]): T[] {
  const r = new Uint32Array(a.length);
  crypto.getRandomValues(r);
  for (let i = a.length - 1; i > 0; i--) {
    const j = r[i] % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function stripHtml(html: string, o: { breaks: boolean; entities: boolean; links: boolean }): string {
  if (!html.trim()) return '';
  // DOMParser builds an inert document: scripts never run and nothing is fetched.
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script,style,noscript,template,head').forEach((e) => e.remove());
  if (o.links) doc.querySelectorAll('a[href]').forEach((a) => a.append(` (${a.getAttribute('href')})`));
  if (o.breaks) {
    doc.querySelectorAll('br').forEach((b) => b.replaceWith('\n'));
    doc.querySelectorAll('p,div,section,article,header,footer,li,tr,h1,h2,h3,h4,h5,h6,blockquote,pre,table,ul,ol,dl,dt,dd,figure,figcaption,hr').forEach((e) => {
      e.before('\n');
      e.after('\n');
    });
    doc.querySelectorAll('li').forEach((li) => li.prepend('• '));
    doc.querySelectorAll('td,th').forEach((c) => c.after('\t'));
  }
  let text = doc.body?.textContent ?? '';
  if (!o.entities) text = text.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);
  return o.breaks
    ? text
        .replace(/[ \t\u00a0]+\n/g, '\n')
        .replace(/\n[ \t\u00a0]+/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .replace(/[ \u00a0]{2,}/g, ' ')
        .trim()
    : text.replace(/\s+/g, ' ').trim();
}

export function smartQuotes(s: string, o: { dashes: boolean; ellipsis: boolean; reverse: boolean }) {
  if (o.reverse) {
    let t = s.replace(/[‘’‚′]/g, "'").replace(/[“”„″]/g, '"');
    if (o.dashes) t = t.replace(/—/g, '--').replace(/–/g, '-');
    if (o.ellipsis) t = t.replace(/…/g, '...');
    return t;
  }
  let t = s
    .replace(/(^|[\s([{—–-])"/g, '$1“')
    .replace(/"/g, '”')
    .replace(/(\w)'(\w)/g, '$1’$2')
    .replace(/(^|[\s([{—–-])'/g, '$1‘')
    .replace(/'/g, '’');
  if (o.dashes) t = t.replace(/-{2,3}/g, '—').replace(/(\d)-(\d)/g, '$1–$2');
  if (o.ellipsis) t = t.replace(/\.\.\./g, '…');
  return t;
}

export default tools({
  'text-cleaner': textTool({
    options: [
      { key: 'trim', label: 'Trim each line', type: 'checkbox', default: true },
      { key: 'spaces', label: 'Collapse repeated spaces', type: 'checkbox', default: true },
      { key: 'empty', label: 'Remove empty lines', type: 'checkbox', default: true },
      { key: 'dupes', label: 'Remove duplicate lines', type: 'checkbox', default: false },
      { key: 'join', label: 'Join lines into one paragraph', type: 'checkbox', default: false },
      { key: 'html', label: 'Strip HTML tags', type: 'checkbox', default: false },
      { key: 'invisible', label: 'Remove invisible characters', type: 'checkbox', default: true },
      { key: 'quotes', label: 'Straighten curly quotes', type: 'checkbox', default: false },
      { key: 'emoji', label: 'Remove emoji', type: 'checkbox', default: false },
      { key: 'punct', label: 'Remove punctuation', type: 'checkbox', default: false },
      { key: 'digits', label: 'Remove numbers', type: 'checkbox', default: false },
      { key: 'ascii', label: 'Remove non-ASCII', type: 'checkbox', default: false },
      { key: 'sort', label: 'Sort lines', type: 'select', options: [{ value: 'none', label: 'Keep order' }, { value: 'az', label: 'A → Z' }, { value: 'za', label: 'Z → A' }], default: 'none' },
      { key: 'case', label: 'Case', type: 'select', options: [{ value: 'keep', label: 'Keep case' }, { value: 'lower', label: 'lowercase' }, { value: 'upper', label: 'UPPERCASE' }, { value: 'sentence', label: 'Sentence case' }], default: 'keep' },
    ],
    transform: (s, o) => {
      let t = s.replace(/\r\n?/g, '\n');
      if (o.html) t = stripHtml(t, { breaks: true, entities: true, links: false });
      if (o.invisible) t = t.replace(/[\u200b\u2060\ufeff\u00ad]/g, '').replace(/[\u200c\u200d]/g, (c, i, all) => (joinerNeeded(all, i) ? c : '')).replace(/[\u00a0\u2000-\u200a\u202f\u205f\u3000]/g, ' ');
      if (o.quotes) t = smartQuotes(t, { dashes: false, ellipsis: false, reverse: true });
      if (o.emoji) t = t.replace(/\p{Extended_Pictographic}(\ufe0f|\p{Emoji_Modifier}|\u200d\p{Extended_Pictographic})*/gu, '').replace(/[\u{1F3FB}-\u{1F3FF}\ufe0f]/gu, '');
      if (o.punct) t = t.replace(/[\p{P}\p{S}]/gu, (c) => (c === '\n' ? c : ''));
      if (o.digits) t = t.replace(/\p{N}/gu, '');
      if (o.ascii) t = t.replace(/[^\x00-\x7F]/g, '');
      let ls = t.split('\n');
      if (o.spaces) ls = ls.map((l) => l.replace(/[ \t]{2,}/g, ' '));
      if (o.trim) ls = ls.map((l) => l.trim());
      if (o.empty) ls = ls.filter((l) => l.trim());
      if (o.dupes) ls = dedupe(ls, { trim: true });
      if (o.sort !== 'none') {
        const c = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
        ls.sort((a, b) => c.compare(a, b) * (o.sort === 'za' ? -1 : 1));
      }
      let out = o.join ? ls.map((l) => l.trim()).filter(Boolean).join(' ') : ls.join('\n');
      if (o.case === 'lower') out = out.toLowerCase();
      else if (o.case === 'upper') out = out.toUpperCase();
      else if (o.case === 'sentence') out = out.toLowerCase().replace(/(^\s*|[.!?]\s+|\n\s*)(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
      return out;
    },
    sample: '  Hello   world!  \n\n\n“Smart quotes”  and\u200b hidden\u00a0spaces.  \nHello   world!\n<b>Some HTML</b> text 🎉\n',
    swap: true,
    stats: lineStats,
    downloadName: 'cleaned.txt',
  }),
  'remove-duplicate-lines': textTool({
    options: [
      { key: 'ci', label: 'Ignore case', type: 'checkbox', default: false },
      { key: 'trim', label: 'Ignore leading/trailing spaces', type: 'checkbox', default: true },
      { key: 'keepEmpty', label: 'Keep empty lines', type: 'checkbox', default: false },
      { key: 'keep', label: 'Keep', type: 'segmented', options: [{ value: 'first', label: 'First occurrence' }, { value: 'last', label: 'Last occurrence' }], default: 'first' },
    ],
    transform: (s, o) => dedupe(lines(s), o).join('\n'),
    sample: LIST,
    swap: true,
    stats: lineStats,
    downloadName: 'unique-lines.txt',
  }),
  'sort-lines': textTool({
    options: [
      { key: 'mode', label: 'Sort by', type: 'select', options: [{ value: 'alpha', label: 'Alphabetical' }, { value: 'natural', label: 'Natural (item 2 before item 10)' }, { value: 'numeric', label: 'Numeric value' }, { value: 'length', label: 'Line length' }, { value: 'random', label: 'Random' }], default: 'natural' },
      { key: 'desc', label: 'Descending', type: 'checkbox', default: false },
      { key: 'ci', label: 'Ignore case', type: 'checkbox', default: true },
      { key: 'unique', label: 'Remove duplicates', type: 'checkbox', default: false },
      { key: 'empty', label: 'Remove empty lines', type: 'checkbox', default: true },
    ],
    transform: (s, o) => {
      let ls = lines(s);
      if (o.empty) ls = ls.filter((l) => l.trim());
      if (o.unique) ls = dedupe(ls, { ci: o.ci, trim: true });
      if (o.mode === 'random') return shuffle(ls).join('\n');
      const coll = new Intl.Collator(undefined, { numeric: o.mode === 'natural', sensitivity: o.ci ? 'base' : 'variant', caseFirst: 'upper' });
      const num = (l: string) => {
        const m = l.replace(/,/g, '').match(/-?\d+(\.\d+)?/);
        return m ? Number(m[0]) : Infinity;
      };
      const cmp =
        o.mode === 'numeric' ? (a: string, b: string) => num(a) - num(b) || coll.compare(a, b) : o.mode === 'length' ? (a: string, b: string) => [...a].length - [...b].length || coll.compare(a, b) : (a: string, b: string) => coll.compare(a.trim(), b.trim());
      ls.sort(cmp);
      if (o.desc) ls.reverse();
      return ls.join('\n');
    },
    sample: LIST,
    swap: true,
    downloadName: 'sorted.txt',
  }),
  'reverse-lines': textTool({
    options: [{ key: 'what', label: 'Reverse', type: 'segmented', options: [{ value: 'lines', label: 'Line order' }, { value: 'words', label: 'Words in each line' }, { value: 'chars', label: 'Characters (mirror text)' }], default: 'lines' }],
    transform: (s, o) => {
      if (o.what === 'lines') return lines(s).reverse().join('\n');
      if (o.what === 'words') return lines(s).map((l) => l.split(/(\s+)/).reverse().join('')).join('\n');
      const seg = (Intl as any).Segmenter ? [...new (Intl as any).Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].map((x: any) => x.segment) : [...s];
      return seg.reverse().join('');
    },
    sample: 'First line\nSecond line\nThird line',
    swap: true,
  }),
  'remove-empty-lines': textTool({
    options: [
      { key: 'ws', label: 'Treat lines with only spaces as empty', type: 'checkbox', default: true },
      { key: 'collapse', label: 'Keep single blank lines between paragraphs', type: 'checkbox', default: false },
    ],
    transform: (s, o) => {
      const isEmpty = (l: string) => (o.ws ? !l.trim() : l === '');
      if (o.collapse) return s.replace(/\r\n?/g, '\n').replace(o.ws ? /\n([ \t]*\n){2,}/g : /\n{3,}/g, '\n\n').replace(/^\s*\n/, '');
      return lines(s).filter((l) => !isEmpty(l)).join('\n');
    },
    sample: 'Line one\n\n\nLine two\n   \nLine three\n\n',
    swap: true,
    stats: lineStats,
  }),
  'shuffle-lines': textTool({
    options: [{ key: 'empty', label: 'Remove empty lines', type: 'checkbox', default: true }],
    transform: (s, o) => shuffle(lines(s).filter((l) => !o.empty || l.trim())).join('\n'),
    sample: 'Asha\nLiam\nMeera\nNoah\nPriya\nSofia\nArjun',
    initial: 'Asha\nLiam\nMeera\nNoah\nPriya\nSofia\nArjun',
    live: false,
    runLabel: 'Shuffle',
    swap: true,
  }),
  'trim-whitespace': textTool({
    options: [
      { key: 'where', label: 'Trim', type: 'segmented', options: [{ value: 'both', label: 'Both ends' }, { value: 'start', label: 'Start only' }, { value: 'end', label: 'End only' }], default: 'both' },
      { key: 'scope', label: 'Apply to', type: 'segmented', options: [{ value: 'lines', label: 'Every line' }, { value: 'all', label: 'Whole text' }], default: 'lines' },
    ],
    transform: (s, o) => {
      const tr = (x: string) => (o.where === 'start' ? x.trimStart() : o.where === 'end' ? x.trimEnd() : x.trim());
      return o.scope === 'all' ? tr(s) : lines(s).map(tr).join('\n');
    },
    sample: '   indented line\ntrailing spaces here    \n\t tabbed line\t ',
    swap: true,
  }),
  'remove-extra-spaces': textTool({
    options: [
      { key: 'tabs', label: 'Convert tabs to spaces', type: 'checkbox', default: true },
      { key: 'nbsp', label: 'Normalize non-breaking & odd spaces', type: 'checkbox', default: true },
      { key: 'trim', label: 'Trim lines', type: 'checkbox', default: true },
      { key: 'punct', label: 'Remove space before , . ! ?', type: 'checkbox', default: true },
      { key: 'breaks', label: 'Also collapse line breaks', type: 'checkbox', default: false },
    ],
    transform: (s, o) => {
      let t = s.replace(/\r\n?/g, '\n');
      if (o.nbsp) t = t.replace(/[\u00a0\u2000-\u200a\u202f\u205f\u3000]/g, ' ');
      if (o.tabs) t = t.replace(/\t/g, ' ');
      if (o.breaks) t = t.replace(/\s*\n\s*/g, ' ');
      t = t.replace(/ {2,}/g, ' ');
      if (o.punct) t = t.replace(/ +([,.;:!?])/g, '$1');
      if (o.trim) t = t.split('\n').map((l) => l.trim()).join('\n');
      return t;
    },
    sample: 'This   sentence  has    too many   spaces .\nAnd\tthis\tone\thas tabs , too !',
    swap: true,
    stats: (i, o) => [{ label: 'Characters removed', value: fmt(i.length - o.length) }],
  }),
  'strip-html-tags': textTool({
    options: [
      { key: 'breaks', label: 'Keep line breaks for paragraphs & lists', type: 'checkbox', default: true },
      { key: 'entities', label: 'Decode entities (&amp; → &)', type: 'checkbox', default: true },
      { key: 'links', label: 'Keep link URLs in brackets', type: 'checkbox', default: false },
    ],
    transform: (s, o) => stripHtml(s, o as any),
    sample: '<h1>Welcome &amp; hello</h1>\n<p>This is <b>bold</b> and <a href="https://example.com">a link</a>.</p>\n<ul><li>First</li><li>Second</li></ul>\n<script>alert("never runs")</script>',
    swap: true,
    placeholder: 'Paste HTML…',
    downloadName: 'text.txt',
  }),
  'smart-quotes': textTool({
    options: [
      { key: 'reverse', label: 'Direction', type: 'segmented', options: [{ value: '', label: 'Straight → curly' }, { value: '1', label: 'Curly → straight' }], default: '' },
      { key: 'dashes', label: 'Dashes (-- → —)', type: 'checkbox', default: true },
      { key: 'ellipsis', label: 'Ellipsis (... → …)', type: 'checkbox', default: true },
    ],
    transform: (s, o) => smartQuotes(s, { dashes: o.dashes, ellipsis: o.ellipsis, reverse: !!o.reverse }),
    sample: `"It's a 'quick' test," she said -- and it worked... pages 10-12.`,
    swap: true,
  }),
  'line-numbers': textTool({
    options: [
      { key: 'mode', label: 'Mode', type: 'segmented', options: [{ value: 'add', label: 'Add numbers' }, { value: 'remove', label: 'Remove numbers' }], default: 'add' },
      { key: 'start', label: 'Start at', type: 'number', default: 1, width: 'sm', showIf: (v) => v.mode === 'add' },
      { key: 'step', label: 'Step', type: 'number', default: 1, width: 'sm', showIf: (v) => v.mode === 'add' },
      { key: 'fmt', label: 'Format', type: 'select', options: [{ value: '{n}. ', label: '1. ' }, { value: '{n}) ', label: '1) ' }, { value: '{n}: ', label: '1: ' }, { value: '{n}\t', label: '1 ⇥ (tab)' }, { value: '[{n}] ', label: '[1] ' }, { value: '{n} | ', label: '1 | ' }], default: '{n}. ', showIf: (v) => v.mode === 'add' },
      { key: 'pad', label: 'Pad with zeros', type: 'checkbox', default: false, showIf: (v) => v.mode === 'add' },
      { key: 'skip', label: 'Skip empty lines', type: 'checkbox', default: false, showIf: (v) => v.mode === 'add' },
    ],
    transform: (s, o) => {
      if (o.mode === 'remove') return lines(s).map((l) => l.replace(/^\s*[[(]?\d+[\]).:|]?[ \t]+(\|\s*)?/, '')).join('\n');
      const start = Number.isFinite(o.start) ? o.start : 1;
      const step = Number.isFinite(o.step) && o.step !== 0 ? o.step : 1;
      const ls = lines(s);
      const count = o.skip ? ls.filter((l) => l.trim()).length : ls.length;
      const width = String(start + step * Math.max(0, count - 1)).length;
      let n = start;
      return ls
        .map((l) => {
          if (o.skip && !l.trim()) return l;
          const num = o.pad ? String(n).padStart(width, '0') : String(n);
          n += step;
          return o.fmt.replace('{n}', num) + l;
        })
        .join('\n');
    },
    sample: 'Preheat the oven\nMix the flour and sugar\n\nAdd eggs and milk\nBake for 25 minutes',
    swap: true,
  }),
  'text-repeater': textTool({
    options: [
      { key: 'times', label: 'Repeat', type: 'number', default: 5, min: 1, max: 100000, width: 'sm' },
      { key: 'sep', label: 'Separator', type: 'select', options: [{ value: '\n', label: 'New line' }, { value: ' ', label: 'Space' }, { value: '', label: 'Nothing' }, { value: ', ', label: 'Comma' }, { value: '\n\n', label: 'Blank line' }, { value: 'custom', label: 'Custom…' }], default: '\n' },
      { key: 'custom', label: 'Custom separator', type: 'text', default: ' | ', width: 'sm', showIf: (v) => v.sep === 'custom' },
      { key: 'number', label: 'Number each copy', type: 'checkbox', default: false },
    ],
    transform: (s, o) => {
      if (!s) return '';
      const n = Math.max(1, Math.min(100000, Math.floor(Number.isFinite(o.times) ? o.times : 1)));
      if (s.length * n > 20_000_000) throw new Error('That would create more than 20 million characters. Use a smaller number.');
      const sep = o.sep === 'custom' ? o.custom.replace(/\\n/g, '\n').replace(/\\t/g, '\t') : o.sep;
      return Array.from({ length: n }, (_, i) => (o.number ? `${i + 1}. ` : '') + s).join(sep);
    },
    sample: 'Hello 👋',
    stats: (_i, o) => [{ label: 'Characters', value: fmt([...o].length) }],
    downloadName: 'repeated.txt',
  }),
});
