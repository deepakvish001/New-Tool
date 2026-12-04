// URL encoder/decoder and HTML entity encoder/decoder.
import { textTool, tools, type OptionValues } from '../../lib/factories';
import { h, table, panel } from '../../lib/ui';
import { utf8 } from './_dev';

// ---------------------------------------------------------------------------
// URL
// ---------------------------------------------------------------------------
function urlEncode(s: string, o: OptionValues): string {
  const one = (t: string) => {
    switch (o.mode) {
      case 'uri':
        return encodeURI(t);
      case 'form':
        return encodeURIComponent(t).replace(/%20/g, '+').replace(/[!'()*~]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
      case 'rfc3986':
        return encodeURIComponent(t).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
      case 'all':
        return [...utf8(t)].map((b) => '%' + b.toString(16).toUpperCase().padStart(2, '0')).join('');
      default:
        return encodeURIComponent(t);
    }
  };
  return o.perLine ? s.split('\n').map(one).join('\n') : one(s);
}

/** Decode percent-encoding; malformed sequences are kept as-is instead of failing. */
export function safeDecode(s: string, plus = false): { text: string; bad: number } {
  let bad = 0;
  const src = plus ? s.replace(/\+/g, ' ') : s;
  try {
    return { text: decodeURIComponent(src), bad };
  } catch {
    // Decode run by run of valid sequences.
    const text = src.replace(/(%[0-9a-fA-F]{2})+/g, (run) => {
      try {
        return decodeURIComponent(run);
      } catch {
        // Try byte by byte; invalid UTF-8 is replaced by U+FFFD.
        const bytes = run.split('%').filter(Boolean).map((x) => parseInt(x, 16));
        bad++;
        return new TextDecoder().decode(new Uint8Array(bytes));
      }
    });
    if (/%(?![0-9a-fA-F]{2})/.test(src)) bad++;
    return { text, bad };
  }
}

function urlDecode(s: string, o: OptionValues): string {
  let cur = s;
  const rounds = o.repeat ? 5 : 1;
  for (let i = 0; i < rounds; i++) {
    const { text } = safeDecode(cur, o.plus);
    if (text === cur) break;
    cur = text;
  }
  return cur;
}

function queryTable(raw: string): HTMLElement | null {
  const t = raw.trim();
  if (!t || /\s/.test(t.replace(/\n$/, ''))) return null;
  let qs = t;
  const qi = t.indexOf('?');
  if (qi >= 0) qs = t.slice(qi + 1);
  qs = qs.split('#')[0];
  if (!qs.includes('=')) return null;
  const params = new URLSearchParams(qs);
  const rows = [...params.entries()].map(([k, v]) => [h('code', null, k), h('span', { style: 'word-break:break-all' }, v)]);
  if (!rows.length) return null;
  const el = panel(`Query parameters (${rows.length})`, table(['Name', 'Value (decoded)'], rows));
  el.style.marginTop = '12px';
  return el;
}

// ---------------------------------------------------------------------------
// HTML entities
// ---------------------------------------------------------------------------
const NAMED: Record<string, string> = {
  '&': 'amp', '<': 'lt', '>': 'gt', '"': 'quot', "'": 'apos', ' ': 'nbsp', '¡': 'iexcl', '¢': 'cent', '£': 'pound', '¤': 'curren',
  '¥': 'yen', '¦': 'brvbar', '§': 'sect', '¨': 'uml', '©': 'copy', 'ª': 'ordf', '«': 'laquo', '¬': 'not', '­': 'shy', '®': 'reg',
  '¯': 'macr', '°': 'deg', '±': 'plusmn', '²': 'sup2', '³': 'sup3', '´': 'acute', 'µ': 'micro', '¶': 'para', '·': 'middot', '¸': 'cedil',
  '¹': 'sup1', 'º': 'ordm', '»': 'raquo', '¼': 'frac14', '½': 'frac12', '¾': 'frac34', '¿': 'iquest', 'À': 'Agrave', 'Á': 'Aacute',
  'Â': 'Acirc', 'Ã': 'Atilde', 'Ä': 'Auml', 'Å': 'Aring', 'Æ': 'AElig', 'Ç': 'Ccedil', 'È': 'Egrave', 'É': 'Eacute', 'Ê': 'Ecirc',
  'Ë': 'Euml', 'Ì': 'Igrave', 'Í': 'Iacute', 'Î': 'Icirc', 'Ï': 'Iuml', 'Ð': 'ETH', 'Ñ': 'Ntilde', 'Ò': 'Ograve', 'Ó': 'Oacute',
  'Ô': 'Ocirc', 'Õ': 'Otilde', 'Ö': 'Ouml', '×': 'times', 'Ø': 'Oslash', 'Ù': 'Ugrave', 'Ú': 'Uacute', 'Û': 'Ucirc', 'Ü': 'Uuml',
  'Ý': 'Yacute', 'Þ': 'THORN', 'ß': 'szlig', 'à': 'agrave', 'á': 'aacute', 'â': 'acirc', 'ã': 'atilde', 'ä': 'auml', 'å': 'aring',
  'æ': 'aelig', 'ç': 'ccedil', 'è': 'egrave', 'é': 'eacute', 'ê': 'ecirc', 'ë': 'euml', 'ì': 'igrave', 'í': 'iacute', 'î': 'icirc',
  'ï': 'iuml', 'ð': 'eth', 'ñ': 'ntilde', 'ò': 'ograve', 'ó': 'oacute', 'ô': 'ocirc', 'õ': 'otilde', 'ö': 'ouml', '÷': 'divide',
  'ø': 'oslash', 'ù': 'ugrave', 'ú': 'uacute', 'û': 'ucirc', 'ü': 'uuml', 'ý': 'yacute', 'þ': 'thorn', 'ÿ': 'yuml', 'Œ': 'OElig',
  'œ': 'oelig', 'Š': 'Scaron', 'š': 'scaron', 'Ÿ': 'Yuml', 'ƒ': 'fnof', 'ˆ': 'circ', '˜': 'tilde', 'Α': 'Alpha', 'Β': 'Beta',
  'Γ': 'Gamma', 'Δ': 'Delta', 'Ε': 'Epsilon', 'Ζ': 'Zeta', 'Η': 'Eta', 'Θ': 'Theta', 'Ι': 'Iota', 'Κ': 'Kappa', 'Λ': 'Lambda',
  'Μ': 'Mu', 'Ν': 'Nu', 'Ξ': 'Xi', 'Ο': 'Omicron', 'Π': 'Pi', 'Ρ': 'Rho', 'Σ': 'Sigma', 'Τ': 'Tau', 'Υ': 'Upsilon', 'Φ': 'Phi',
  'Χ': 'Chi', 'Ψ': 'Psi', 'Ω': 'Omega', 'α': 'alpha', 'β': 'beta', 'γ': 'gamma', 'δ': 'delta', 'ε': 'epsilon', 'ζ': 'zeta',
  'η': 'eta', 'θ': 'theta', 'ι': 'iota', 'κ': 'kappa', 'λ': 'lambda', 'μ': 'mu', 'ν': 'nu', 'ξ': 'xi', 'ο': 'omicron', 'π': 'pi',
  'ρ': 'rho', 'ς': 'sigmaf', 'σ': 'sigma', 'τ': 'tau', 'υ': 'upsilon', 'φ': 'phi', 'χ': 'chi', 'ψ': 'psi', 'ω': 'omega',
  ' ': 'ensp', ' ': 'emsp', ' ': 'thinsp', '‌': 'zwnj', '‍': 'zwj', '‎': 'lrm', '‏': 'rlm',
  '–': 'ndash', '—': 'mdash', '‘': 'lsquo', '’': 'rsquo', '‚': 'sbquo', '“': 'ldquo', '”': 'rdquo', '„': 'bdquo', '†': 'dagger',
  '‡': 'Dagger', '•': 'bull', '…': 'hellip', '‰': 'permil', '′': 'prime', '″': 'Prime', '‹': 'lsaquo', '›': 'rsaquo', '‾': 'oline',
  '⁄': 'frasl', '€': 'euro', '™': 'trade', '←': 'larr', '↑': 'uarr', '→': 'rarr', '↓': 'darr', '↔': 'harr', '↵': 'crarr',
  '⇐': 'lArr', '⇑': 'uArr', '⇒': 'rArr', '⇓': 'dArr', '⇔': 'hArr', '∀': 'forall', '∂': 'part', '∃': 'exist', '∅': 'empty',
  '∇': 'nabla', '∈': 'isin', '∉': 'notin', '∋': 'ni', '∏': 'prod', '∑': 'sum', '−': 'minus', '∗': 'lowast', '√': 'radic',
  '∝': 'prop', '∞': 'infin', '∠': 'ang', '∧': 'and', '∨': 'or', '∩': 'cap', '∪': 'cup', '∫': 'int', '∴': 'there4', '∼': 'sim',
  '≅': 'cong', '≈': 'asymp', '≠': 'ne', '≡': 'equiv', '≤': 'le', '≥': 'ge', '⊂': 'sub', '⊃': 'sup', '⊄': 'nsub', '⊆': 'sube',
  '⊇': 'supe', '⊕': 'oplus', '⊗': 'otimes', '⊥': 'perp', '⋅': 'sdot', '◊': 'loz', '♠': 'spades', '♣': 'clubs', '♥': 'hearts',
  '♦': 'diams', '₹': 'inr',
};
// &inr; is not a standard entity; remove it to keep output valid.
delete NAMED['₹'];

function encodeEntities(s: string, o: OptionValues): string {
  const num = (cp: number) => (o.numeric === 'hex' ? `&#x${cp.toString(16).toUpperCase()};` : `&#${cp};`);
  let out = '';
  for (const ch of s) {
    const cp = ch.codePointAt(0)!;
    const basic = ch === '&' || ch === '<' || ch === '>' || ch === '"' || ch === "'";
    if (basic) {
      if (ch === "'" && o.quotes === 'none') out += ch;
      else if (ch === '"' && o.quotes === 'none') out += ch;
      else if (ch === "'") out += o.mode === 'named' ? '&apos;' : '&#39;';
      else out += `&${NAMED[ch]};`;
      continue;
    }
    if (o.mode === 'minimal') {
      out += ch;
      continue;
    }
    if (cp < 128 && cp !== 0xa0) {
      out += ch;
      continue;
    }
    if (o.mode === 'named' && NAMED[ch]) out += `&${NAMED[ch]};`;
    else out += num(cp);
  }
  return out;
}

const entityCache = new Map<string, string>();
/** Decode one named entity using the browser's own table (the input is a validated entity name, never raw HTML). */
function decodeNamed(name: string): string | null {
  if (entityCache.has(name)) return entityCache.get(name)!;
  if (!/^[A-Za-z][A-Za-z0-9]{1,31}$/.test(name)) return null;
  const ta = document.createElement('textarea');
  ta.innerHTML = `&${name};`;
  const v = ta.value;
  const res = v === `&${name};` ? null : v;
  entityCache.set(name, res as string);
  return res;
}

export function decodeEntities(s: string): string {
  return s.replace(/&(#[xX][0-9a-fA-F]{1,6}|#\d{1,7}|[A-Za-z][A-Za-z0-9]{1,31});/g, (m, body: string) => {
    if (body[0] === '#') {
      const n = body[1] === 'x' || body[1] === 'X' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      if (!Number.isFinite(n) || n > 0x10ffff || (n >= 0xd800 && n <= 0xdfff)) return '�';
      if (n === 0) return '�';
      return String.fromCodePoint(n);
    }
    return decodeNamed(body) ?? m;
  });
}

const counts = (inp: string, out: string) => [
  { label: 'Input length', value: inp.length.toLocaleString('en-US') },
  { label: 'Output length', value: out.length.toLocaleString('en-US') },
];

export default tools({
  'url-encoder': textTool({
    options: [
      {
        key: 'mode',
        label: 'Encoding',
        type: 'select',
        options: [
          { value: 'component', label: 'Component (encodeURIComponent): for query values & path parts' },
          { value: 'rfc3986', label: 'Strict RFC 3986 (also encodes ! \' ( ) *)' },
          { value: 'form', label: 'Form (x-www-form-urlencoded: spaces become +)' },
          { value: 'uri', label: 'Full URL (encodeURI): keeps : / ? # & =' },
          { value: 'all', label: 'Encode every character' },
        ],
        default: 'component',
        width: 'lg',
      },
      { key: 'perLine', label: 'Encode each line separately', type: 'checkbox' },
    ],
    transform: (s, o) => urlEncode(s, o),
    sample: 'https://example.com/search?q=café & crème brûlée&page=1#top',
    initial: 'name=Jane Doe & co / 100% "free" ✓',
    mono: true,
    swap: true,
    stats: counts,
  }),
  'url-decoder': textTool({
    options: [
      { key: 'plus', label: 'Treat + as space (form data)', type: 'checkbox', default: true },
      { key: 'repeat', label: 'Decode repeatedly (double-encoded input)', type: 'checkbox' },
    ],
    transform: (s, o) => urlDecode(s, o),
    sample: 'https%3A%2F%2Fexample.com%2Fsearch%3Fq%3Dcaf%C3%A9%2B%26%2Bcr%C3%A8me%26page%3D1',
    initial: 'https://example.com/search?q=caf%C3%A9+cr%C3%A8me&lang=fr&tags=a%2Cb%2Cc',
    mono: true,
    swap: true,
    stats: counts,
    extra: (out) => queryTable(out),
  }),
  'html-entities': textTool({
    options: [
      {
        key: 'mode',
        label: 'What to encode',
        type: 'select',
        options: [
          { value: 'minimal', label: 'Only HTML special characters (& < > " \')' },
          { value: 'named', label: 'Special + non-ASCII (named entities where possible)' },
          { value: 'numeric', label: 'Special + non-ASCII (numeric entities)' },
        ],
        default: 'minimal',
        width: 'lg',
      },
      { key: 'numeric', label: 'Numeric format', type: 'segmented', options: [{ value: 'dec', label: 'Decimal &#233;' }, { value: 'hex', label: 'Hex &#xE9;' }], default: 'dec', showIf: (v) => v.mode !== 'minimal' },
      { key: 'quotes', label: 'Quotes', type: 'select', options: [{ value: 'encode', label: 'Encode " and \'' }, { value: 'none', label: 'Leave quotes (text content only)' }], default: 'encode' },
    ],
    transform: (s, o) => encodeEntities(s, o),
    sample: '<p class="note">Tom & Jerry’s “café” costs €5 — 50% off!</p>',
    initial: '<a href="/search?q=a&b">Fish & Chips © 2026 — “quoted”</a>',
    mono: true,
    swap: true,
    stats: counts,
  }),
  'html-decode': textTool({
    transform: (s) => decodeEntities(s),
    sample: '&lt;p&gt;Tom &amp; Jerry&rsquo;s &ldquo;caf&eacute;&rdquo; costs &euro;5 &mdash; 50% off!&lt;/p&gt; &#x1F600; &#169;',
    initial: '&lt;a href=&quot;/search?q=a&amp;b&quot;&gt;Fish &amp; Chips &copy; 2026 &mdash; &#8220;quoted&#8221;&lt;/a&gt;',
    mono: true,
    swap: true,
    stats: counts,
  }),
});
