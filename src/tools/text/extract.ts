// Extractors: pull URLs, emails, hashtags, mentions, numbers, phone numbers and Markdown links out of text.
import { textTool, tools, type OptionSpec } from '../../lib/factories';
import { fmt } from '../../lib/ui';

const outputOpts: OptionSpec[] = [
  { key: 'unique', label: 'Remove duplicates', type: 'checkbox', default: true },
  { key: 'sort', label: 'Sort', type: 'checkbox', default: false },
  { key: 'format', label: 'Output as', type: 'select', options: [{ value: 'lines', label: 'One per line' }, { value: 'comma', label: 'Comma separated' }, { value: 'json', label: 'JSON array' }, { value: 'csv', label: 'CSV with counts' }], default: 'lines' },
];
function finish(items: string[], o: Record<string, any>, keyFn: (s: string) => string = (s) => s): string {
  const counts = new Map<string, { v: string; n: number }>();
  for (const it of items) {
    const k = keyFn(it);
    const e = counts.get(k);
    if (e) e.n++;
    else counts.set(k, { v: it, n: 1 });
  }
  let list = o.unique || o.format === 'csv' ? [...counts.values()].map((e) => e.v) : items.slice();
  if (o.sort) list.sort(new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }).compare);
  switch (o.format) {
    case 'comma':
      return list.join(', ');
    case 'json':
      return JSON.stringify(list, null, 2);
    case 'csv':
      return ['value,count', ...list.map((v) => `"${v.replace(/"/g, '""')}",${counts.get(keyFn(v))!.n}`)].join('\n');
    default:
      return list.join('\n');
  }
}
const countStats = (re: () => RegExp, label: string) => (i: string, o: string) => {
  const all = i.match(re()) ?? [];
  return [
    { label: `${label} found`, value: fmt(all.length) },
    { label: 'Unique', value: fmt(new Set(all.map((x) => x.toLowerCase())).size) },
    { label: 'Output lines', value: fmt(o ? o.split('\n').length : 0) },
  ];
};

const URL_RE = () => /\b(?:(?:https?|ftp):\/\/|www\.)[^\s<>"'`{}|\\^[\]]+/gi;
const cleanUrl = (u: string) => {
  let x = u.replace(/[.,;:!?)\]'"]+$/, '');
  // keep a closing paren when it balances an opening one (e.g. Wikipedia links)
  if (u.slice(x.length).startsWith(')') && (x.match(/\(/g)?.length ?? 0) > (x.match(/\)/g)?.length ?? 0)) x += ')';
  return x;
};
const EMAIL_RE = () => /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,24}\b/gi;
const HASHTAG_RE = () => /(^|[^\p{L}\p{N}_&/#])#([\p{L}\p{N}\p{M}\u200c\u200d_]*[\p{L}_][\p{L}\p{N}\p{M}\u200c\u200d_]*)/gu;
const MENTION_RE = () => /(^|[^\p{L}\p{N}_.@/])@([A-Za-z0-9_](?:[A-Za-z0-9_.]{0,38}[A-Za-z0-9_])?)/gu;
const PHONE_RE = () => /(?:(?:\+|00)\d{1,3}[\s.-]?)?(?:\(\d{1,4}\)[\s.-]?)?\d[\d\s.-]{5,14}\d/g;

const SAMPLE_TEXT = `Contact Asha at asha.rao@example.com or +91 98200 12345, and Liam at LIAM.SMITH@example.co.uk / (020) 7946 0958.
Read https://example.com/docs?page=2 and www.tuloza.example/blog (posted by @asha_rao and @liam).
Follow #DataTools #csv #DataTools for updates! Prices: ₹1,499.50, $20, -3.5%, 2.5e3 units; order #1234.
See the [guide](https://example.com/guide "Guide") and https://en.wikipedia.org/wiki/JSON_(disambiguation).`;

function mdLinks(s: string, o: Record<string, any>) {
  const out: { text: string; url: string; kind: string; line: number }[] = [];
  const lines = s.split('\n');
  const refs = new Map<string, string>();
  for (const l of lines) {
    const m = l.match(/^\s{0,3}\[([^\]]+)\]:\s*<?(\S+?)>?(\s+["'(].*["')])?\s*$/);
    if (m) refs.set(m[1].toLowerCase(), m[2]);
  }
  let inCode = false;
  lines.forEach((l, i) => {
    if (/^\s*(```|~~~)/.test(l)) inCode = !inCode;
    if (inCode) return;
    const line = l.replace(/`[^`]*`/g, (c) => ' '.repeat(c.length));
    for (const m of line.matchAll(/(!?)\[((?:[^[\]]|\[[^\]]*\])*)\]\(\s*<?([^)\s>]+)>?(?:\s+["'(][^)]*["')])?\s*\)/g)) out.push({ text: m[2], url: m[3], kind: m[1] ? 'image' : 'link', line: i + 1 });
    for (const m of line.matchAll(/(!?)\[([^\]]+)\]\[([^\]]*)\]/g)) {
      const id = (m[3] || m[2]).toLowerCase();
      if (refs.has(id)) out.push({ text: m[2], url: refs.get(id)!, kind: m[1] ? 'image (ref)' : 'link (ref)', line: i + 1 });
    }
    for (const m of line.matchAll(/<(https?:\/\/[^>\s]+)>/g)) out.push({ text: m[1], url: m[1], kind: 'autolink', line: i + 1 });
    if (o.bare) {
      const stripped = line.replace(/!?\[[^\]]*\]\([^)]*\)/g, '').replace(/<https?:\/\/[^>]+>/g, '');
      for (const m of stripped.matchAll(/(?<![("<])\bhttps?:\/\/[^\s<>()]+/g)) out.push({ text: m[0], url: cleanUrl(m[0]), kind: 'bare URL', line: i + 1 });
    }
  });
  const filtered = out.filter((x) => (o.images ? true : !x.kind.startsWith('image')));
  const seen = new Set<string>();
  const list = o.unique ? filtered.filter((x) => (seen.has(x.url) ? false : (seen.add(x.url), true))) : filtered;
  if (o.format === 'urls') return list.map((x) => x.url).join('\n');
  if (o.format === 'json') return JSON.stringify(list, null, 2);
  if (o.format === 'md') return list.map((x) => `- [${x.text}](${x.url})`).join('\n');
  return ['text,url,type,line', ...list.map((x) => [x.text, x.url, x.kind, x.line].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n');
}

export default tools({
  'extract-urls': textTool({
    options: [...outputOpts, { key: 'domains', label: 'Only domains', type: 'checkbox', default: false }, { key: 'www', label: 'Add https:// to www. links', type: 'checkbox', default: true }],
    transform: (s, o) => {
      let urls = (s.match(URL_RE()) ?? []).map(cleanUrl);
      if (o.www) urls = urls.map((u) => (/^www\./i.test(u) ? 'https://' + u : u));
      if (o.domains) urls = urls.map((u) => u.replace(/^[a-z]+:\/\//i, '').split(/[/?#]/)[0].toLowerCase());
      return finish(urls, o);
    },
    sample: SAMPLE_TEXT,
    stats: countStats(URL_RE, 'Links'),
    downloadName: 'urls.txt',
  }),
  'extract-emails': textTool({
    options: [...outputOpts, { key: 'lower', label: 'Lowercase', type: 'checkbox', default: true }, { key: 'domain', label: 'Group by domain', type: 'checkbox', default: false }],
    transform: (s, o) => {
      let list = (s.match(EMAIL_RE()) ?? []).map((e) => e.replace(/\.+$/, ''));
      if (o.lower) list = list.map((e) => e.toLowerCase());
      if (o.domain) {
        const by = new Map<string, Set<string>>();
        for (const e of list) {
          const d = e.split('@')[1].toLowerCase();
          if (!by.has(d)) by.set(d, new Set());
          by.get(d)!.add(e);
        }
        return [...by].sort((a, b) => b[1].size - a[1].size).map(([d, es]) => `# ${d} (${es.size})\n${[...es].join('\n')}`).join('\n\n');
      }
      return finish(list, o, (e) => e.toLowerCase());
    },
    sample: SAMPLE_TEXT,
    stats: countStats(EMAIL_RE, 'Emails'),
    downloadName: 'emails.txt',
  }),
  'extract-hashtags': textTool({
    options: [...outputOpts, { key: 'hash', label: 'Keep the # sign', type: 'checkbox', default: true }],
    transform: (s, o) => finish([...s.matchAll(HASHTAG_RE())].map((m) => (o.hash ? '#' : '') + m[2]), o, (x) => x.toLowerCase()),
    sample: SAMPLE_TEXT,
    stats: (i, o) => [{ label: 'Hashtags found', value: fmt([...i.matchAll(HASHTAG_RE())].length) }, { label: 'Output lines', value: fmt(o ? o.split('\n').length : 0) }],
    downloadName: 'hashtags.txt',
  }),
  'extract-mentions': textTool({
    options: [...outputOpts, { key: 'at', label: 'Keep the @ sign', type: 'checkbox', default: true }],
    transform: (s, o) => finish([...s.matchAll(MENTION_RE())].map((m) => (o.at ? '@' : '') + m[2]), o, (x) => x.toLowerCase()),
    sample: SAMPLE_TEXT,
    stats: (i, o) => [{ label: 'Mentions found', value: fmt([...i.matchAll(MENTION_RE())].length) }, { label: 'Output lines', value: fmt(o ? o.split('\n').length : 0) }],
    downloadName: 'mentions.txt',
  }),
  'extract-numbers': textTool({
    options: [
      { key: 'unique', label: 'Remove duplicates', type: 'checkbox', default: false },
      ...outputOpts.slice(1),
      { key: 'kind', label: 'Numbers', type: 'select', options: [{ value: 'all', label: 'All numbers' }, { value: 'int', label: 'Whole numbers only' }, { value: 'dec', label: 'Decimals only' }], default: 'all' },
      { key: 'grouping', label: 'Understand 1,234 and 1,50,000 as one number', type: 'checkbox', default: true },
      { key: 'plain', label: 'Output plain numbers (no commas)', type: 'checkbox', default: true },
      { key: 'sum', label: 'Append sum & average', type: 'checkbox', default: false },
    ],
    transform: (s, o) => {
      const re = o.grouping ? /[-+]?(?:\d{1,3}(?:,\d{3})+(?!\d)|\d{1,2}(?:,\d{2})+,\d{3}(?!\d)|\d+)(?:\.\d+)?(?:[eE][-+]?\d+)?|[-+]?\.\d+/g : /[-+]?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?|[-+]?\.\d+/g;
      let list = (s.match(re) ?? []).map((n) => n.replace(/^\+/, ''));
      if (o.kind === 'int') list = list.filter((n) => !/[.eE]/.test(n));
      if (o.kind === 'dec') list = list.filter((n) => /\./.test(n));
      if (o.plain) list = list.map((n) => n.replace(/,/g, ''));
      let out = finish(list, o, (n) => String(Number(n.replace(/,/g, ''))));
      if (o.sum && list.length) {
        const vals = list.map((n) => Number(n.replace(/,/g, ''))).filter(Number.isFinite);
        const sum = vals.reduce((a, b) => a + b, 0);
        out += `\n\nCount: ${vals.length}\nSum: ${+sum.toFixed(10)}\nAverage: ${+(sum / vals.length).toFixed(10)}\nMin: ${Math.min(...vals)}\nMax: ${Math.max(...vals)}`;
      }
      return out;
    },
    sample: SAMPLE_TEXT,
    downloadName: 'numbers.txt',
  }),
  'extract-phone-numbers': textTool({
    options: [...outputOpts, { key: 'normalize', label: 'Normalize (digits and + only)', type: 'checkbox', default: false }, { key: 'min', label: 'Minimum digits', type: 'number', default: 7, min: 4, max: 15, width: 'sm' }],
    transform: (s, o) => {
      const min = Number.isFinite(o.min) ? o.min : 7;
      let list = (s.match(PHONE_RE()) ?? []).map((p) => p.trim()).filter((p) => {
        const d = p.replace(/\D/g, '').length;
        return d >= min && d <= 15 && !/^\d{4}-\d{2}-\d{2}$/.test(p);
      });
      if (o.normalize) list = list.map((p) => (p.trim().startsWith('+') ? '+' : '') + p.replace(/\D/g, '').replace(/^00/, '+'));
      return finish(list, o, (p) => p.replace(/\D/g, ''));
    },
    sample: SAMPLE_TEXT + '\nOffice: 1-800-555-0199, fax 0091 22 2345 6789. Date 2024-05-01 is not a phone.',
    downloadName: 'phone-numbers.txt',
  }),
  'markdown-link-extractor': textTool({
    options: [
      { key: 'format', label: 'Output', type: 'select', options: [{ value: 'csv', label: 'CSV (text, url, type, line)' }, { value: 'urls', label: 'URLs only' }, { value: 'md', label: 'Markdown list' }, { value: 'json', label: 'JSON' }], default: 'csv' },
      { key: 'images', label: 'Include images', type: 'checkbox', default: true },
      { key: 'bare', label: 'Include bare URLs', type: 'checkbox', default: true },
      { key: 'unique', label: 'Remove duplicate URLs', type: 'checkbox', default: false },
    ],
    transform: (s, o) => (s.trim() ? mdLinks(s, o) : ''),
    sample: `# Resources\n\nRead the [Getting started guide](https://example.com/start "Start here") and the [API docs][api].\n\n![Logo](./images/logo.png)\n\nAuto link: <https://tuloza.example>\nBare: https://example.org/page\n\n\`\`\`\n[not a link](http://ignored.example)\n\`\`\`\n\n[api]: https://example.com/api`,
    downloadName: (o) => (o.format === 'json' ? 'links.json' : o.format === 'csv' ? 'links.csv' : o.format === 'md' ? 'links.md' : 'links.txt'),
    mono: true,
  }),
});
