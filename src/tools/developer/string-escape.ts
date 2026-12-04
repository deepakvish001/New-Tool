// String escaper / unescaper for many languages and formats.
import { textTool, type OptionValues } from '../../lib/factories';
import './_dev';

const hex4 = (n: number) => n.toString(16).padStart(4, '0');

function escC(s: string, o: { quote: string; unicode: 'u4' | 'u8' | 'x' | 'none'; nonAscii: boolean; extra?: Record<string, string> }) {
  let out = '';
  for (const ch of s) {
    const cp = ch.codePointAt(0)!;
    const map: Record<string, string> = { '\\': '\\\\', '\n': '\\n', '\r': '\\r', '\t': '\\t', '\b': '\\b', '\f': '\\f', '\v': '\\v', '\0': '\\0', ...(o.extra ?? {}) };
    if (ch === o.quote) out += '\\' + ch;
    else if (map[ch] !== undefined) out += map[ch];
    else if (cp < 0x20 || cp === 0x7f) out += o.unicode === 'x' ? '\\x' + cp.toString(16).padStart(2, '0') : '\\u' + hex4(cp);
    else if (o.nonAscii && cp > 0x7e) {
      if (o.unicode === 'u8' && cp > 0xffff) out += '\\U' + cp.toString(16).padStart(8, '0');
      else if (o.unicode === 'none') out += ch;
      else out += ch.split('').map((c) => '\\u' + hex4(c.charCodeAt(0))).join('');
    } else out += ch;
  }
  return out;
}

function unescC(s: string): string {
  return s.replace(/\\(u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|U[0-9a-fA-F]{8}|x[0-9a-fA-F]{2}|[0-7]{1,3}|[\s\S])/g, (m, e: string) => {
    if (e[0] === 'u' && e[1] === '{') return String.fromCodePoint(parseInt(e.slice(2, -1), 16));
    if (e[0] === 'u') return String.fromCharCode(parseInt(e.slice(1), 16));
    if (e[0] === 'U') return String.fromCodePoint(parseInt(e.slice(1), 16));
    if (e[0] === 'x') return String.fromCharCode(parseInt(e.slice(1), 16));
    if (/^[0-7]+$/.test(e)) return e === '0' ? '\0' : String.fromCharCode(parseInt(e, 8));
    const map: Record<string, string> = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v', a: '\x07', e: '\x1b' };
    return map[e] ?? e;
  });
}

function csvField(s: string, delim: string) {
  return /["\r\n]/.test(s) || s.includes(delim) || /^\s|\s$/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const LANGS = [
  { value: 'js', label: 'JavaScript / TypeScript string' },
  { value: 'template', label: 'JavaScript template literal (`…`)' },
  { value: 'json', label: 'JSON string' },
  { value: 'java', label: 'Java / Kotlin string' },
  { value: 'csharp', label: 'C# string' },
  { value: 'csharpVerbatim', label: 'C# verbatim string (@"…")' },
  { value: 'c', label: 'C / C++ string' },
  { value: 'python', label: 'Python string' },
  { value: 'go', label: 'Go string' },
  { value: 'php', label: 'PHP single-quoted string' },
  { value: 'sql', label: 'SQL string literal' },
  { value: 'csv', label: 'CSV field' },
  { value: 'regex', label: 'Regular expression' },
  { value: 'shell', label: 'Shell argument (bash)' },
  { value: 'html', label: 'HTML / XML text & attributes' },
  { value: 'yaml', label: 'YAML double-quoted string' },
];

function escapeFor(s: string, o: OptionValues): string {
  const lang = o.lang as string;
  const nonAscii = !!o.nonAscii;
  let r: string;
  switch (lang) {
    case 'js':
      r = escC(s, { quote: o.quote === 'single' ? "'" : '"', unicode: 'u4', nonAscii });
      return o.wrap ? (o.quote === 'single' ? `'${r}'` : `"${r}"`) : r;
    case 'template':
      r = s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
      return o.wrap ? '`' + r + '`' : r;
    case 'json':
      r = JSON.stringify(s);
      if (nonAscii) r = r.replace(/[\u007f-\uffff]/g, (c) => '\\u' + hex4(c.charCodeAt(0)));
      return o.wrap ? r : r.slice(1, -1);
    case 'java':
    case 'csharp':
      r = escC(s, { quote: '"', unicode: 'u4', nonAscii, extra: { '\v': lang === 'java' ? '\\u000b' : '\\v', '\0': lang === 'java' ? '\\u0000' : '\\0' } });
      return o.wrap ? `"${r}"` : r;
    case 'csharpVerbatim':
      r = s.replace(/"/g, '""');
      return o.wrap ? `@"${r}"` : r;
    case 'c':
      r = escC(s, { quote: '"', unicode: 'x', nonAscii: false, extra: { '?': '?' } });
      if (nonAscii) r = [...r].map((ch) => (ch.charCodeAt(0) > 0x7e ? [...new TextEncoder().encode(ch)].map((b) => '\\x' + b.toString(16).padStart(2, '0')).join('') : ch)).join('');
      return o.wrap ? `"${r}"` : r;
    case 'python':
      r = escC(s, { quote: o.quote === 'single' ? "'" : '"', unicode: 'u8', nonAscii });
      return o.wrap ? (o.quote === 'single' ? `'${r}'` : `"${r}"`) : r;
    case 'go':
      r = escC(s, { quote: '"', unicode: 'u8', nonAscii, extra: { '\0': '\\x00' } });
      return o.wrap ? `"${r}"` : r;
    case 'php':
      r = s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
      return o.wrap ? `'${r}'` : r;
    case 'sql':
      r = s.replace(/'/g, "''");
      return o.wrap ? `'${r}'` : r;
    case 'csv':
      return csvField(s, o.delim === 'tab' ? '\t' : o.delim === 'semicolon' ? ';' : ',');
    case 'regex':
      return s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
    case 'shell':
      return "'" + s.replace(/'/g, `'\\''`) + "'";
    case 'html':
      return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
    case 'yaml':
      r = escC(s, { quote: '"', unicode: 'u8', nonAscii });
      return `"${r}"`;
  }
  return s;
}

function unescapeFor(s: string, o: OptionValues): string {
  const lang = o.lang as string;
  let t = s;
  const strip = (q: string) => {
    if (t.length >= 2 && t.startsWith(q) && t.endsWith(q)) t = t.slice(q.length, -q.length);
  };
  switch (lang) {
    case 'json': {
      const body = t.startsWith('"') ? t : `"${t}"`;
      try {
        return JSON.parse(body);
      } catch (e: any) {
        throw new Error(`Invalid JSON string: ${e.message}`);
      }
    }
    case 'csharpVerbatim':
      if (t.startsWith('@"') && t.endsWith('"')) t = t.slice(2, -1);
      return t.replace(/""/g, '"');
    case 'template':
      strip('`');
      return t.replace(/\\([`\\$])/g, '$1');
    case 'php':
      strip("'");
      return t.replace(/\\(['\\])/g, '$1');
    case 'sql':
      strip("'");
      return t.replace(/''/g, "'");
    case 'csv':
      if (t.startsWith('"') && t.endsWith('"')) return t.slice(1, -1).replace(/""/g, '"');
      return t;
    case 'regex':
      return t.replace(/\\(.)/g, '$1');
    case 'shell': {
      // Undo single-quote wrapping and the '\'' idiom.
      if (t.startsWith("'") && t.endsWith("'")) t = t.slice(1, -1);
      return t.replace(/'\\''/g, "'");
    }
    case 'html': {
      const ta = document.createElement('textarea');
      return t.replace(/&(#\d{1,7}|#x[0-9a-f]{1,6}|[a-z][a-z0-9]{1,31});/gi, (m) => {
        ta.innerHTML = m;
        return ta.value;
      });
    }
    default:
      if (/^["'].*["']$/s.test(t) && t[0] === t[t.length - 1]) t = t.slice(1, -1);
      return unescC(t);
  }
}

export default textTool({
  options: [
    { key: 'dir', label: 'Direction', type: 'segmented', options: [{ value: 'escape', label: 'Escape' }, { value: 'unescape', label: 'Unescape' }], default: 'escape' },
    { key: 'lang', label: 'Language / format', type: 'select', options: LANGS, default: 'js', width: 'lg' },
    { key: 'quote', label: 'Quotes', type: 'segmented', options: [{ value: 'double', label: '"double"' }, { value: 'single', label: "'single'" }], default: 'double', showIf: (v) => v.dir === 'escape' && (v.lang === 'js' || v.lang === 'python') },
    { key: 'wrap', label: 'Wrap in quotes', type: 'checkbox', default: true, showIf: (v) => v.dir === 'escape' && !['csv', 'regex', 'shell', 'html', 'yaml'].includes(v.lang) },
    { key: 'nonAscii', label: 'Escape non-ASCII characters', type: 'checkbox', showIf: (v) => v.dir === 'escape' && ['js', 'json', 'java', 'csharp', 'c', 'python', 'go', 'yaml'].includes(v.lang) },
    { key: 'delim', label: 'CSV delimiter', type: 'select', options: [{ value: 'comma', label: 'Comma' }, { value: 'semicolon', label: 'Semicolon' }, { value: 'tab', label: 'Tab' }], default: 'comma', showIf: (v) => v.lang === 'csv' },
  ],
  transform: (s, o) => (s === '' ? '' : o.dir === 'unescape' ? unescapeFor(s, o) : escapeFor(s, o)),
  initial: 'She said "Hello"\nand left at 10\\11 — café ☕\tdone',
  sample: "It's a \"test\" with $HOME, `backticks`, a tab\there and a new\nline",
  mono: true,
  swap: true,
  stats: (i, out) => [
    { label: 'Input', value: `${i.length} chars` },
    { label: 'Output', value: `${out.length} chars` },
  ],
});
