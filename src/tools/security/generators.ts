import type { ToolMount } from '../types';
import { generatorTool } from '../../lib/factories';
import { randomInt, randomBytes, shuffle, toHex, toBase64, toBase32 } from './_crypto';
import { WORDS, ADJECTIVES, NOUNS } from './_words';
import { crackTime, strengthName } from './_strength';

const clampInt = (v: number, min: number, max: number, dflt: number) => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : dflt;
};

const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const DIGITS = '0123456789';
const SIMILAR = /[Il1|O0o]/g;
const AMBIGUOUS = /[{}[\]()/\\'"`~,;:.<>]/g;

// ---------------------------------------------------------------------------
const password = generatorTool({
  options: [
    { key: 'length', label: 'Length', type: 'range', min: 4, max: 128, default: 20 },
    { key: 'upper', label: 'Uppercase (A–Z)', type: 'checkbox', default: true },
    { key: 'lower', label: 'Lowercase (a–z)', type: 'checkbox', default: true },
    { key: 'digits', label: 'Numbers (0–9)', type: 'checkbox', default: true },
    { key: 'symbols', label: 'Symbols', type: 'checkbox', default: true },
    { key: 'symbolSet', label: 'Symbols to use', type: 'text', default: '!@#$%^&*-_=+?', mono: true, showIf: (v) => v.symbols },
    { key: 'noSimilar', label: 'Exclude look-alikes (I l 1 O 0 o)', type: 'checkbox', default: false },
    { key: 'noAmbiguous', label: 'Exclude brackets & quotes', type: 'checkbox', default: false },
    { key: 'every', label: 'Use every selected type', type: 'checkbox', default: true },
    { key: 'count', label: 'How many passwords', type: 'number', default: 5, min: 1, max: 1000 },
  ],
  regenerate: true,
  mono: true,
  filename: 'passwords.txt',
  outputLabel: 'Passwords',
  generate: (o) => {
    const clean = (s: string) => {
      let t = s;
      if (o.noSimilar) t = t.replace(SIMILAR, '');
      if (o.noAmbiguous) t = t.replace(AMBIGUOUS, '');
      return [...new Set(t)].join('');
    };
    const sets = [o.upper && clean(UPPER), o.lower && clean(LOWER), o.digits && clean(DIGITS), o.symbols && clean(String(o.symbolSet || '').replace(/\s/g, ''))].filter((s): s is string => !!s);
    if (!sets.length) throw new Error('Choose at least one character type.');
    const pool = [...new Set(sets.join(''))].join('');
    const len = clampInt(o.length, 4, 128, 20);
    const count = clampInt(o.count, 1, 1000, 5);
    if (o.every && sets.length > len) throw new Error('The password is too short to include every selected type.');
    const out: string[] = [];
    for (let k = 0; k < count; k++) {
      const chars: string[] = [];
      if (o.every) for (const s of sets) chars.push(s[randomInt(s.length)]);
      while (chars.length < len) chars.push(pool[randomInt(pool.length)]);
      out.push(shuffle(chars).join(''));
    }
    const bits = Math.floor(len * Math.log2(pool.length));
    return {
      text: out.join('\n'),
      stats: [
        { label: 'Strength', value: strengthName(bits), big: true },
        { label: 'Entropy', value: `${bits} bits`, hint: `${pool.length} possible characters` },
        { label: 'Time to crack', value: crackTime(bits), hint: 'at 10 billion guesses/second, offline' },
      ],
    };
  },
});

// ---------------------------------------------------------------------------
const passphrase = generatorTool({
  options: [
    { key: 'words', label: 'Number of words', type: 'range', min: 3, max: 12, default: 5 },
    {
      key: 'sep',
      label: 'Separator',
      type: 'select',
      options: [
        { value: '-', label: 'Hyphen (-)' },
        { value: ' ', label: 'Space' },
        { value: '.', label: 'Dot (.)' },
        { value: '_', label: 'Underscore (_)' },
        { value: '', label: 'None' },
        { value: 'digit', label: 'Random digit' },
        { value: 'symbol', label: 'Random symbol' },
      ],
      default: '-',
    },
    { key: 'caps', label: 'Capitalization', type: 'select', options: [{ value: 'lower', label: 'lowercase' }, { value: 'title', label: 'Title Case' }, { value: 'upper', label: 'UPPERCASE' }, { value: 'one', label: 'One random word in CAPS' }], default: 'title' },
    { key: 'number', label: 'Add a number', type: 'checkbox', default: true },
    { key: 'symbol', label: 'Add a symbol', type: 'checkbox', default: false },
    { key: 'count', label: 'How many', type: 'number', default: 5, min: 1, max: 500 },
  ],
  regenerate: true,
  mono: true,
  filename: 'passphrases.txt',
  outputLabel: 'Passphrases',
  generate: (o) => {
    const n = clampInt(o.words, 3, 12, 5);
    const count = clampInt(o.count, 1, 500, 5);
    const SYMS = '!@#$%&*?+=';
    const out: string[] = [];
    for (let k = 0; k < count; k++) {
      let w = Array.from({ length: n }, () => WORDS[randomInt(WORDS.length)]);
      if (o.caps === 'title') w = w.map((x) => x[0].toUpperCase() + x.slice(1));
      else if (o.caps === 'upper') w = w.map((x) => x.toUpperCase());
      else if (o.caps === 'one') {
        const i = randomInt(n);
        w[i] = w[i].toUpperCase();
      }
      if (o.number) {
        const i = randomInt(n);
        w[i] = w[i] + String(randomInt(100));
      }
      if (o.symbol) {
        const i = randomInt(n);
        w[i] = w[i] + SYMS[randomInt(SYMS.length)];
      }
      let s = w[0];
      for (let i = 1; i < n; i++) s += (o.sep === 'digit' ? String(randomInt(10)) : o.sep === 'symbol' ? SYMS[randomInt(SYMS.length)] : o.sep) + w[i];
      out.push(s);
    }
    let bits = n * Math.log2(WORDS.length);
    if (o.caps === 'one') bits += Math.log2(n);
    if (o.number) bits += Math.log2(100) + Math.log2(n);
    if (o.symbol) bits += Math.log2(SYMS.length) + Math.log2(n);
    if (o.sep === 'digit') bits += (n - 1) * Math.log2(10);
    if (o.sep === 'symbol') bits += (n - 1) * Math.log2(SYMS.length);
    bits = Math.floor(bits);
    return {
      text: out.join('\n'),
      stats: [
        { label: 'Strength', value: strengthName(bits), big: true },
        { label: 'Entropy', value: `${bits} bits`, hint: `${n} words from a list of ${WORDS.length.toLocaleString('en-US')}` },
        { label: 'Time to crack', value: crackTime(bits), hint: 'even if the attacker knows the word list' },
      ],
    };
  },
});

// ---------------------------------------------------------------------------
const PRESETS: Record<string, string> = {
  alnum: UPPER + LOWER + DIGITS,
  alpha: UPPER + LOWER,
  lowernum: LOWER + DIGITS,
  uppernum: UPPER + DIGITS,
  lower: LOWER,
  upper: UPPER,
  digits: DIGITS,
  hex: '0123456789abcdef',
  base58: '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz',
  urlsafe: UPPER + LOWER + DIGITS + '-_',
  printable: UPPER + LOWER + DIGITS + '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~',
};

const randomString = generatorTool({
  options: [
    { key: 'length', label: 'Length', type: 'number', default: 16, min: 1, max: 4096 },
    {
      key: 'preset',
      label: 'Characters',
      type: 'select',
      options: [
        { value: 'alnum', label: 'Letters + numbers (A–Z a–z 0–9)' },
        { value: 'alpha', label: 'Letters only' },
        { value: 'lowernum', label: 'Lowercase + numbers' },
        { value: 'uppernum', label: 'Uppercase + numbers' },
        { value: 'lower', label: 'Lowercase only' },
        { value: 'upper', label: 'Uppercase only' },
        { value: 'digits', label: 'Numbers only' },
        { value: 'hex', label: 'Hex (0–9 a–f)' },
        { value: 'base58', label: 'Base58 (no 0 O I l)' },
        { value: 'urlsafe', label: 'URL-safe (A–Z a–z 0–9 - _)' },
        { value: 'printable', label: 'All printable ASCII' },
        { value: 'custom', label: 'Custom…' },
      ],
      default: 'alnum',
    },
    { key: 'custom', label: 'Custom characters', type: 'text', default: 'ABCDEF0123456789', mono: true, showIf: (v) => v.preset === 'custom' },
    { key: 'prefix', label: 'Prefix', type: 'text', default: '', mono: true },
    { key: 'suffix', label: 'Suffix', type: 'text', default: '', mono: true },
    { key: 'unique', label: 'No duplicates in the list', type: 'checkbox', default: true },
    { key: 'count', label: 'How many', type: 'number', default: 10, min: 1, max: 10000 },
  ],
  regenerate: true,
  mono: true,
  filename: 'random-strings.txt',
  generate: (o) => {
    const chars = [...new Set(o.preset === 'custom' ? String(o.custom) : PRESETS[o.preset])];
    if (chars.length < 2) throw new Error('Use at least 2 different characters.');
    const len = clampInt(o.length, 1, 4096, 16);
    const count = clampInt(o.count, 1, 10000, 10);
    const space = len * Math.log2(chars.length);
    if (o.unique && space < Math.log2(count) + 1) throw new Error('Too few possible strings for that many unique values. Increase the length.');
    const seen = new Set<string>();
    const out: string[] = [];
    while (out.length < count) {
      let s = '';
      for (let i = 0; i < len; i++) s += chars[randomInt(chars.length)];
      if (o.unique) {
        if (seen.has(s)) continue;
        seen.add(s);
      }
      out.push(`${o.prefix}${s}${o.suffix}`);
    }
    return { text: out.join('\n'), stats: [{ label: 'Entropy per string', value: `${Math.floor(space)} bits` }, { label: 'Alphabet', value: `${chars.length} characters` }] };
  },
});

// ---------------------------------------------------------------------------
const secret = generatorTool({
  options: [
    { key: 'bits', label: 'Strength', type: 'segmented', options: ['128', '192', '256', '384', '512'].map((b) => ({ value: b, label: `${b}-bit` })), default: '256' },
    { key: 'format', label: 'Format', type: 'select', options: [{ value: 'hex', label: 'Hex' }, { value: 'b64', label: 'Base64' }, { value: 'b64url', label: 'Base64url (no padding)' }, { value: 'b32', label: 'Base32' }], default: 'b64url' },
    { key: 'name', label: 'Variable name (for the config line)', type: 'text', default: 'JWT_SECRET', mono: true },
    { key: 'count', label: 'How many', type: 'number', default: 1, min: 1, max: 100 },
  ],
  regenerate: true,
  mono: true,
  rows: 6,
  filename: 'secret.txt',
  outputLabel: 'Secret key',
  generate: (o) => {
    const bytes = Number(o.bits) / 8;
    const count = clampInt(o.count, 1, 100, 1);
    const fmt = (b: Uint8Array) => (o.format === 'hex' ? toHex(b) : o.format === 'b64' ? toBase64(b) : o.format === 'b32' ? toBase32(b) : toBase64(b, true, false));
    const keys = Array.from({ length: count }, () => fmt(randomBytes(bytes)));
    const name = String(o.name || '').trim().replace(/[^A-Za-z0-9_]/g, '_');
    const text = keys.join('\n') + (name ? `\n\n# Config line\n${name}=${keys[0]}` : '');
    return {
      text,
      stats: [
        { label: 'Random bits', value: o.bits, big: true },
        { label: 'Length', value: `${keys[0].length} characters` },
        { label: 'Same as', value: { hex: `openssl rand -hex ${bytes}`, b32: `openssl rand ${bytes} | base32`, b64: `openssl rand -base64 ${bytes}` }[o.format as string] ?? `openssl rand -base64 ${bytes} | tr '+/' '-_' | tr -d '=\\n'` },
      ],
    };
  },
});

// ---------------------------------------------------------------------------
const randomHex = generatorTool({
  options: [
    { key: 'bytes', label: 'Length in bytes', type: 'number', default: 16, min: 1, max: 4096, hint: '1 byte = 2 hex digits' },
    { key: 'upper', label: 'Uppercase', type: 'checkbox', default: false },
    { key: 'prefix', label: 'Prefix with 0x', type: 'checkbox', default: false },
    { key: 'sep', label: 'Separate bytes', type: 'select', options: [{ value: '', label: 'No separator' }, { value: ' ', label: 'Space' }, { value: ':', label: 'Colon (:)' }, { value: '-', label: 'Hyphen (-)' }], default: '' },
    { key: 'count', label: 'How many', type: 'number', default: 5, min: 1, max: 10000 },
  ],
  regenerate: true,
  mono: true,
  filename: 'random-hex.txt',
  generate: (o) => {
    const n = clampInt(o.bytes, 1, 4096, 16);
    const count = clampInt(o.count, 1, 10000, 5);
    const out = Array.from({ length: count }, () => {
      const b = randomBytes(n);
      let s = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join(o.sep);
      if (o.upper) s = s.toUpperCase();
      return (o.prefix ? '0x' : '') + s;
    });
    return { text: out.join('\n'), stats: [{ label: 'Random bits each', value: n * 8 }, { label: 'Hex digits', value: n * 2 }] };
  },
});

const randomB64 = generatorTool({
  options: [
    { key: 'bytes', label: 'Random bytes', type: 'number', default: 32, min: 1, max: 4096 },
    { key: 'variant', label: 'Alphabet', type: 'segmented', options: [{ value: 'std', label: 'Standard (+/)' }, { value: 'url', label: 'URL-safe (-_)' }], default: 'std' },
    { key: 'pad', label: 'Padding (=)', type: 'checkbox', default: true },
    { key: 'count', label: 'How many', type: 'number', default: 5, min: 1, max: 10000 },
  ],
  regenerate: true,
  mono: true,
  filename: 'random-base64.txt',
  generate: (o) => {
    const n = clampInt(o.bytes, 1, 4096, 32);
    const count = clampInt(o.count, 1, 10000, 5);
    const out = Array.from({ length: count }, () => toBase64(randomBytes(n), o.variant === 'url', !!o.pad));
    return { text: out.join('\n'), stats: [{ label: 'Random bits each', value: n * 8 }, { label: 'Characters', value: out[0].length }] };
  },
});

// ---------------------------------------------------------------------------
const COMMON_PINS = new Set(['1234', '1111', '0000', '1212', '7777', '1004', '2000', '4444', '2222', '6969', '9999', '3333', '5555', '6666', '1122', '1313', '8888', '4321', '2001', '1010', '2580', '0852', '1478', '1230', '123456', '654321', '111111', '000000', '121212', '112233', '123123', '696969', '159753', '147258', '12345678', '11111111', '00000000']);
export function weakPin(p: string): string | null {
  if (COMMON_PINS.has(p)) return 'common';
  if (/^(\d)\1+$/.test(p)) return 'repeated';
  const d = [...p].map(Number);
  const asc = d.every((x, i) => i === 0 || x === (d[i - 1] + 1) % 10);
  const desc = d.every((x, i) => i === 0 || x === (d[i - 1] + 9) % 10);
  if (asc || desc) return 'sequence';
  if (p.length === 4 && /^(19|20)\d\d$/.test(p)) return 'looks like a year';
  if (p.length % 2 === 0 && p.slice(0, p.length / 2) === p.slice(p.length / 2)) return 'repeating pattern';
  if (p.length === 4 && /^(\d\d)\1$/.test(p)) return 'repeating pattern';
  if (p.length >= 4 && new Set(p).size <= 2 && p.length <= 6) return 'too few different digits';
  return null;
}

const pin = generatorTool({
  options: [
    { key: 'len', label: 'PIN length', type: 'segmented', options: ['4', '5', '6', '7', '8', '9', '10', '11', '12'].map((v) => ({ value: v, label: `${v} digits` })), default: '6' },
    { key: 'avoid', label: 'Avoid weak PINs (1234, 0000, years, patterns)', type: 'checkbox', default: true },
    { key: 'unique', label: 'No repeated digits', type: 'checkbox', default: false },
    { key: 'count', label: 'How many', type: 'number', default: 10, min: 1, max: 5000 },
  ],
  regenerate: true,
  mono: true,
  filename: 'pins.txt',
  outputLabel: 'PINs',
  generate: (o) => {
    const len = Number(o.len);
    const count = clampInt(o.count, 1, 5000, 10);
    if (o.unique && len > 10) throw new Error('A PIN longer than 10 digits must repeat a digit.');
    const out: string[] = [];
    let guard = 0;
    while (out.length < count && guard++ < count * 200) {
      let p = '';
      if (o.unique) p = shuffle(DIGITS.split('')).slice(0, len).join('');
      else for (let i = 0; i < len; i++) p += DIGITS[randomInt(10)];
      if (o.avoid && weakPin(p)) continue;
      out.push(p);
    }
    const bits = Math.floor(len * Math.log2(10));
    return {
      text: out.join('\n'),
      stats: [
        { label: 'Possible PINs', value: (10 ** len).toLocaleString('en-US') },
        { label: 'Entropy', value: `≈${bits} bits` },
        { label: 'Note', value: 'PINs rely on attempt limits', hint: 'Never reuse your bank or phone PIN elsewhere.' },
      ],
    };
  },
});

// ---------------------------------------------------------------------------
const username = generatorTool({
  options: [
    {
      key: 'style',
      label: 'Style',
      type: 'select',
      options: [
        { value: 'camel', label: 'SwiftFalcon' },
        { value: 'lower', label: 'swiftfalcon' },
        { value: 'under', label: 'swift_falcon' },
        { value: 'dot', label: 'swift.falcon' },
        { value: 'dash', label: 'swift-falcon' },
        { value: 'noun', label: 'Falcon (noun only)' },
      ],
      default: 'camel',
    },
    { key: 'digits', label: 'Add a number', type: 'select', options: [{ value: '0', label: 'No number' }, { value: '2', label: '2 digits' }, { value: '3', label: '3 digits' }, { value: '4', label: '4 digits' }], default: '2' },
    { key: 'max', label: 'Maximum length', type: 'number', default: 20, min: 6, max: 40 },
    { key: 'count', label: 'How many', type: 'number', default: 20, min: 1, max: 1000 },
  ],
  regenerate: true,
  mono: true,
  filename: 'usernames.txt',
  outputLabel: 'Usernames',
  generate: (o) => {
    const count = clampInt(o.count, 1, 1000, 20);
    const max = clampInt(o.max, 6, 40, 20);
    const nd = Number(o.digits);
    const out = new Set<string>();
    let guard = 0;
    const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
    while (out.size < count && guard++ < count * 100) {
      const a = ADJECTIVES[randomInt(ADJECTIVES.length)];
      const n = NOUNS[randomInt(NOUNS.length)];
      let s =
        o.style === 'camel' ? cap(a) + cap(n) : o.style === 'lower' ? a + n : o.style === 'under' ? `${a}_${n}` : o.style === 'dot' ? `${a}.${n}` : o.style === 'dash' ? `${a}-${n}` : cap(n);
      if (nd) s += String(randomInt(10 ** nd)).padStart(nd, '0');
      if (s.length <= max) out.add(s);
    }
    if (!out.size) throw new Error('No usernames fit that maximum length. Increase it.');
    return { text: [...out].join('\n'), stats: [{ label: 'Combinations', value: (ADJECTIVES.length * NOUNS.length * (nd ? 10 ** nd : 1)).toLocaleString('en-US') }] };
  },
});

export default {
  'password-generator': password,
  'passphrase-generator': passphrase,
  'random-string': randomString,
  'secret-generator': secret,
  'random-hex': randomHex,
  'random-base64': randomB64,
  'pin-generator': pin,
  'username-generator': username,
} satisfies Record<string, ToolMount>;
