// Small two-way text encoders: hex, binary, ASCII codes, octal, Unicode escapes, code points, Base32, ROT13, Morse.
import { textTool, tools, type OptionSpec, type OptionValues } from '../../lib/factories';
import { h, button, panel, range, setChildren, type Child } from '../../lib/ui';
import { utf8, utf8Decode, toHex, fromHex, ensureStyles } from './_dev';

type Dir = 'enc' | 'dec';
interface TwoWay {
  dir: Dir;
  encLabel?: string;
  decLabel?: string;
  options?: OptionSpec[];
  encode: (s: string, o: OptionValues) => string;
  decode: (s: string, o: OptionValues) => string;
  sampleEnc: string;
  sampleDec: string;
  stats?: boolean;
  extra?: (out: string, o: OptionValues, inp: string) => Child;
  mono?: boolean;
}

function twoWay(c: TwoWay) {
  const options: OptionSpec[] = [
    {
      key: 'dir',
      label: 'Direction',
      type: 'segmented',
      options: [
        { value: 'enc', label: c.encLabel ?? 'Encode' },
        { value: 'dec', label: c.decLabel ?? 'Decode' },
      ],
      default: c.dir,
    },
    ...(c.options ?? []),
  ];
  return textTool({
    options,
    transform: (s, o) => {
      if (!s) return '';
      return o.dir === 'dec' ? c.decode(s, o) : c.encode(s, o);
    },
    sample: c.dir === 'enc' ? c.sampleEnc : c.sampleDec,
    initial: c.dir === 'enc' ? c.sampleEnc : c.sampleDec,
    mono: c.mono ?? true,
    swap: true,
    stats: c.stats === false ? undefined : (inp, out) => [
      { label: 'Input chars', value: [...inp].length.toLocaleString('en-US') },
      { label: 'Output chars', value: [...out].length.toLocaleString('en-US') },
      { label: 'UTF-8 bytes (input)', value: utf8(inp).length.toLocaleString('en-US') },
    ],
    extra: c.extra,
  });
}

const enc = (s: string) => utf8(s);
function joinBytes(parts: string[], o: OptionValues, perLine = 0) {
  const sep = SEPS[o.sep as string] ?? ' ';
  if (!perLine) return parts.join(sep);
  const lines: string[] = [];
  for (let i = 0; i < parts.length; i += perLine) lines.push(parts.slice(i, i + perLine).join(sep));
  return lines.join('\n');
}
const SEPS: Record<string, string> = { none: '', space: ' ', colon: ':', comma: ', ', newline: '\n', dash: '-' };
const sepOption = (def = 'space', withNone = true): OptionSpec => ({
  key: 'sep',
  label: 'Separator',
  type: 'select',
  options: [
    ...(withNone ? [{ value: 'none', label: 'None' }] : []),
    { value: 'space', label: 'Space' },
    { value: 'comma', label: 'Comma' },
    { value: 'colon', label: 'Colon' },
    { value: 'dash', label: 'Dash' },
    { value: 'newline', label: 'New line' },
  ],
  default: def,
  showIf: (v) => v.dir === 'enc',
});

/** Decode text from bytes; marks invalid UTF-8 sequences with U+FFFD. */
function bytesToText(b: Uint8Array) {
  return utf8Decode(b);
}

// ---------------------------------------------------------------------------
// Base32 (RFC 4648)
// ---------------------------------------------------------------------------
const B32 = {
  rfc4648: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567',
  hex: '0123456789ABCDEFGHIJKLMNOPQRSTUV',
  crockford: '0123456789ABCDEFGHJKMNPQRSTVWXYZ',
};
export function base32Encode(bytes: Uint8Array, variant: keyof typeof B32 = 'rfc4648', pad = true) {
  const alpha = B32[variant];
  let out = '';
  let buf = 0;
  let bits = 0;
  for (const b of bytes) {
    buf = (buf << 8) | b;
    bits += 8;
    while (bits >= 5) {
      out += alpha[(buf >>> (bits - 5)) & 31];
      bits -= 5;
    }
    buf &= (1 << bits) - 1;
  }
  if (bits > 0) out += alpha[(buf << (5 - bits)) & 31];
  if (pad && variant !== 'crockford') while (out.length % 8) out += '=';
  return out;
}
export function base32Decode(s: string, variant: keyof typeof B32 = 'rfc4648') {
  let clean = s.replace(/[\s=-]/g, '').toUpperCase();
  if (variant === 'crockford') clean = clean.replace(/O/g, '0').replace(/[IL]/g, '1');
  const alpha = B32[variant];
  const out: number[] = [];
  let buf = 0;
  let bits = 0;
  for (let i = 0; i < clean.length; i++) {
    const v = alpha.indexOf(clean[i]);
    if (v < 0) throw new Error(`"${clean[i]}" is not a valid ${variant === 'rfc4648' ? 'Base32' : variant === 'hex' ? 'Base32hex' : 'Crockford Base32'} character.`);
    buf = (buf << 5) | v;
    bits += 5;
    if (bits >= 8) {
      out.push((buf >>> (bits - 8)) & 255);
      bits -= 8;
    }
    buf &= (1 << bits) - 1;
  }
  return new Uint8Array(out);
}

// ---------------------------------------------------------------------------
// Unicode escapes
// ---------------------------------------------------------------------------
function escapeUnicode(s: string, fmt: string, onlyNonAscii: boolean, upper: boolean) {
  const hx = (n: number, w: number) => {
    const t = n.toString(16).padStart(w, '0');
    return upper ? t.toUpperCase() : t;
  };
  let out = '';
  for (const ch of s) {
    const cp = ch.codePointAt(0)!;
    if (onlyNonAscii && cp < 128) {
      out += ch;
      continue;
    }
    switch (fmt) {
      case 'js': {
        // \uXXXX with surrogate pairs (JSON compatible)
        for (let i = 0; i < ch.length; i++) out += '\\u' + hx(ch.charCodeAt(i), 4);
        break;
      }
      case 'es6':
        out += cp > 0xffff ? `\\u{${hx(cp, 1)}}` : '\\u' + hx(cp, 4);
        break;
      case 'python':
        out += cp > 0xffff ? '\\U' + hx(cp, 8) : '\\u' + hx(cp, 4);
        break;
      case 'css':
        out += '\\' + hx(cp, 1) + ' ';
        break;
      case 'html-hex':
        out += `&#x${hx(cp, 1)};`;
        break;
      case 'html-dec':
        out += `&#${cp};`;
        break;
      case 'uplus':
        out += 'U+' + hx(cp, 4).toUpperCase() + ' ';
        break;
      case 'percent':
        out += ch
          .split('')
          .map((c) => '%u' + hx(c.charCodeAt(0), 4).toUpperCase())
          .join('');
        break;
    }
  }
  return fmt === 'uplus' || fmt === 'css' ? out.trimEnd() : out;
}

function unescapeUnicode(s: string, css: boolean) {
  let out = s
    .replace(/\\u\{([0-9a-fA-F]{1,6})\}/g, (_, x) => cp(parseInt(x, 16)))
    .replace(/\\U([0-9a-fA-F]{8})/g, (_, x) => cp(parseInt(x, 16)))
    .replace(/(?:\\u[0-9a-fA-F]{4})+/g, (m) => String.fromCharCode(...m.split('\\u').filter(Boolean).map((x) => parseInt(x, 16))))
    .replace(/(?:%u[0-9a-fA-F]{4})+/g, (m) => String.fromCharCode(...m.split('%u').filter(Boolean).map((x) => parseInt(x, 16))))
    .replace(/&#x([0-9a-fA-F]{1,6});/g, (_, x) => cp(parseInt(x, 16)))
    .replace(/&#(\d{1,7});/g, (_, x) => cp(parseInt(x, 10)))
    .replace(/U\+([0-9a-fA-F]{4,6}) ?/g, (_, x) => cp(parseInt(x, 16)))
    .replace(/\\x([0-9a-fA-F]{2})/g, (_, x) => String.fromCharCode(parseInt(x, 16)));
  // Only on request: C:\data would be read as the CSS escape \da.
  if (css) out = out.replace(/\\([0-9a-fA-F]{1,6}) ?/g, (_, x) => cp(parseInt(x, 16)));
  return out;
}
function cp(n: number) {
  if (!Number.isFinite(n) || n > 0x10ffff) return '�';
  return String.fromCodePoint(n);
}

// ---------------------------------------------------------------------------
// Morse
// ---------------------------------------------------------------------------
const MORSE: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--',
  N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
  '.': '.-.-.-', ',': '--..--', '?': '..--..', "'": '.----.', '!': '-.-.--', '/': '-..-.', '(': '-.--.', ')': '-.--.-', '&': '.-...',
  ':': '---...', ';': '-.-.-.', '=': '-...-', '+': '.-.-.', '-': '-....-', _: '..--.-', '"': '.-..-.', $: '...-..-', '@': '.--.-.',
  'À': '.--.-', 'Ä': '.-.-', 'É': '..-..', 'Ñ': '--.--', 'Ö': '---.', 'Ü': '..--',
};
const MORSE_REV: Record<string, string> = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));

function toMorse(s: string, o: OptionValues) {
  const dot = o.dot || '.';
  const dash = o.dash || '-';
  const unknown: string[] = [];
  const words = s.toUpperCase().trim().split(/\s+/).filter(Boolean);
  const out = words.map((w) =>
    [...w]
      .map((c) => {
        const m = MORSE[c];
        if (!m) {
          unknown.push(c);
          return '';
        }
        return m.replace(/\./g, dot).replace(/-/g, dash);
      })
      .filter(Boolean)
      .join(' '),
  );
  return out.filter(Boolean).join(o.wordSep === 'slash' ? ' / ' : o.wordSep === 'pipe' ? ' | ' : '   ');
}
function fromMorse(s: string) {
  const norm = s
    .replace(/[•·∙]/g, '.')
    .replace(/[−–—_]/g, '-')
    .trim();
  const words = norm.split(/\s*[/|]\s*|\s{3,}|\n+/).filter((w) => w.trim());
  return words
    .map((w) =>
      w
        .trim()
        .split(/\s+/)
        .map((code) => {
          if (!/^[.-]+$/.test(code)) throw new Error(`"${code}" is not valid Morse. Use dots (.), dashes (-), spaces between letters and " / " between words.`);
          return MORSE_REV[code] ?? '�';
        })
        .join(''),
    )
    .join(' ');
}

let audioCtx: AudioContext | null = null;
let stopAt = 0;
let activeGain: GainNode | null = null;
function playMorse(morse: string, wpm: number, freq: number, onEnd: () => void) {
  stopMorse();
  audioCtx ??= new AudioContext();
  const ctx = audioCtx;
  if (ctx.state !== 'running') void ctx.resume();
  const unit = 1.2 / wpm;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq;
  gain.gain.value = 0;
  osc.connect(gain).connect(ctx.destination);
  let t = ctx.currentTime + 0.08;
  const tone = (len: number) => {
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.5, t + 0.005);
    gain.gain.setValueAtTime(0.5, t + len - 0.005);
    gain.gain.linearRampToValueAtTime(0, t + len);
    t += len;
  };
  const norm = morse.replace(/[•·]/g, '.').replace(/[−–—_]/g, '-');
  const words = norm.trim().split(/\s*[/|]\s*|\s{3,}|\n+/);
  words.forEach((w, wi) => {
    const letters = w.trim().split(/\s+/);
    letters.forEach((l, li) => {
      [...l].forEach((sym, si) => {
        if (sym === '.') tone(unit);
        else if (sym === '-') tone(unit * 3);
        if (si < l.length - 1) t += unit;
      });
      if (li < letters.length - 1) t += unit * 3;
    });
    if (wi < words.length - 1) t += unit * 7;
  });
  osc.start();
  osc.stop(t + 0.05);
  stopAt = t;
  activeGain = gain;
  osc.onended = () => {
    if (activeGain === gain) activeGain = null;
    onEnd();
  };
  return t - ctx.currentTime;
}
function stopMorse() {
  if (activeGain && audioCtx) {
    activeGain.gain.cancelScheduledValues(audioCtx.currentTime);
    activeGain.gain.setValueAtTime(0, audioCtx.currentTime);
    activeGain = null;
  }
  void stopAt;
}

let wpm = 18;
let freq = 600;
function morsePlayer(out: string, o: OptionValues, inp: string): HTMLElement {
  ensureStyles();
  const morse = o.dir === 'dec' ? inp : out;
  const status = h('span', { class: 'tk-hint' });
  const playBtn = button('Play sound', {
    variant: 'primary',
    icon: 'play',
    size: 'sm',
    onClick: () => {
      if (!morse.trim()) return;
      const secs = playMorse(morse.replace(new RegExp(`[${escapeRe(o.dot || '.')}]`, 'g'), '.').replace(new RegExp(`[${escapeRe(o.dash || '-')}]`, 'g'), '-'), wpm, freq, () => {
        status.textContent = '';
      });
      status.textContent = `Playing… ${secs.toFixed(1)} s`;
    },
  });
  const stopBtn = button('Stop', { size: 'sm', icon: 'square', onClick: () => { stopMorse(); status.textContent = ''; } });
  const wpmVal = h('span', { class: 'tk-val' }, `${wpm} WPM`);
  const fVal = h('span', { class: 'tk-val' }, `${freq} Hz`);
  const wpmR = range({ min: 5, max: 40, value: wpm, onInput: (v) => { wpm = v; wpmVal.textContent = `${v} WPM`; } });
  const fR = range({ min: 300, max: 1200, step: 10, value: freq, onInput: (v) => { freq = v; fVal.textContent = `${v} Hz`; } });
  const el = panel(
    'Listen',
    h('div', { class: 'tk-options' },
      h('div', { class: 'tk-field' }, h('label', { class: 'tk-label' }, h('span', null, 'Speed'), wpmVal), wpmR),
      h('div', { class: 'tk-field' }, h('label', { class: 'tk-label' }, h('span', null, 'Tone'), fVal), fR),
    ),
    h('div', { class: 'dv-flex', style: 'margin-top:10px' }, playBtn, stopBtn, status),
  );
  el.style.marginTop = '12px';
  return el;
}
const escapeRe = (s: string) => s.replace(/[\\\]^-]/g, '\\$&');

// ---------------------------------------------------------------------------
// Tools
// ---------------------------------------------------------------------------
function hexTool(dir: Dir) {
  return twoWay({
    dir,
    encLabel: 'Text → Hex',
    decLabel: 'Hex → Text',
    options: [
      sepOption('space'),
      { key: 'prefix', label: 'Prefix', type: 'select', options: [{ value: '', label: 'None' }, { value: '0x', label: '0x' }, { value: '\\x', label: '\\x' }], default: '', showIf: (v) => v.dir === 'enc' },
      { key: 'upper', label: 'Uppercase', type: 'checkbox', showIf: (v) => v.dir === 'enc' },
      { key: 'perLine', label: 'Bytes per line (0 = no wrap)', type: 'number', default: 0, min: 0, max: 256, showIf: (v) => v.dir === 'enc' },
    ],
    encode: (s, o) => {
      const parts = [...enc(s)].map((b) => o.prefix + (o.upper ? b.toString(16).toUpperCase() : b.toString(16)).padStart(2, '0'));
      return joinBytes(parts, o, Number.isFinite(o.perLine) ? o.perLine : 0);
    },
    decode: (s) => bytesToText(fromHex(s)),
    sampleEnc: 'Hello, Tuloza! 👋',
    sampleDec: '48 65 6c 6c 6f 2c 20 54 6f 6f 6c 4e 65 73 74 21 20 f0 9f 91 8b',
  });
}

function binaryTool() {
  return twoWay({
    dir: 'enc',
    encLabel: 'Text → Binary',
    decLabel: 'Binary → Text',
    options: [sepOption('space'), { key: 'perLine', label: 'Bytes per line (0 = no wrap)', type: 'number', default: 0, min: 0, showIf: (v) => v.dir === 'enc' }],
    encode: (s, o) => joinBytes([...enc(s)].map((b) => b.toString(2).padStart(8, '0')), o, Number.isFinite(o.perLine) ? o.perLine : 0),
    decode: (s) => {
      const t = s.trim();
      if (/[^01\s,;:|-]/.test(t)) throw new Error('Binary input may only contain 0, 1 and separators (spaces, commas).');
      let groups = t.split(/[\s,;:|-]+/).filter(Boolean);
      if (groups.length === 1 && groups[0].length > 8) {
        const g = groups[0];
        if (g.length % 8) throw new Error(`Got ${g.length} bits without separators; that is not a whole number of bytes (multiples of 8).`);
        groups = g.match(/.{8}/g)!;
      }
      const bytes = groups.map((g) => {
        if (g.length > 8) throw new Error(`"${g}" has more than 8 bits. Separate bytes with spaces.`);
        return parseInt(g, 2);
      });
      return bytesToText(new Uint8Array(bytes));
    },
    sampleEnc: 'Hi there',
    sampleDec: '01001000 01101001 00100000 01110100 01101000 01100101 01110010 01100101',
  });
}

function asciiTool() {
  return twoWay({
    dir: 'enc',
    encLabel: 'Text → Codes',
    decLabel: 'Codes → Text',
    options: [
      sepOption('space', false),
      { key: 'unit', label: 'Code type', type: 'select', options: [{ value: 'cp', label: 'Unicode code points (ASCII for plain text)' }, { value: 'utf8', label: 'UTF-8 bytes' }], default: 'cp' },
      { key: 'base', label: 'Number base', type: 'select', options: [{ value: '10', label: 'Decimal' }, { value: '16', label: 'Hexadecimal' }], default: '10' },
    ],
    encode: (s, o) => {
      const nums = o.unit === 'utf8' ? [...enc(s)] : [...s].map((c) => c.codePointAt(0)!);
      return joinBytes(nums.map((n) => n.toString(Number(o.base))), o);
    },
    decode: (s, o) => {
      const base = Number(o.base);
      const toks = s.split(base === 16 ? /[^0-9a-fA-Fx]+/ : /[^0-9]+/).filter(Boolean);
      const nums = toks.map((t) => {
        const n = parseInt(t.replace(/^0x/i, ''), base);
        if (!Number.isFinite(n)) throw new Error(`"${t}" is not a number`);
        return n;
      });
      if (o.unit === 'utf8') {
        if (nums.some((n) => n > 255)) throw new Error('UTF-8 byte values must be between 0 and 255.');
        return bytesToText(new Uint8Array(nums));
      }
      return nums.map((n) => cp(n)).join('');
    },
    sampleEnc: 'ASCII rocks!',
    sampleDec: '65 83 67 73 73 32 114 111 99 107 115 33',
  });
}

function octalTool() {
  return twoWay({
    dir: 'enc',
    encLabel: 'Text → Octal',
    decLabel: 'Octal → Text',
    options: [sepOption('space'), { key: 'esc', label: 'Escape style (\\NNN)', type: 'checkbox', showIf: (v) => v.dir === 'enc' }],
    encode: (s, o) => {
      const parts = [...enc(s)].map((b) => (o.esc ? '\\' : '') + b.toString(8).padStart(3, '0'));
      return o.esc ? parts.join('') : joinBytes(parts, o);
    },
    decode: (s) => {
      const t = s.trim();
      let groups: string[];
      if (t.includes('\\')) groups = t.split('\\').filter(Boolean);
      else groups = t.split(/[\s,;:|-]+/).filter(Boolean);
      if (groups.length === 1 && groups[0].length > 3 && groups[0].length % 3 === 0) groups = groups[0].match(/.{3}/g)!;
      const bytes = groups.map((g) => {
        if (/[^0-7]/.test(g)) throw new Error(`"${g}" is not an octal number (digits 0-7).`);
        const n = parseInt(g, 8);
        if (n > 255) throw new Error(`"${g}" is larger than one byte (max 377).`);
        return n;
      });
      return bytesToText(new Uint8Array(bytes));
    },
    sampleEnc: 'Octal',
    sampleDec: '117 143 164 141 154',
  });
}

function unicodeTool() {
  return twoWay({
    dir: 'enc',
    encLabel: 'Text → Escapes',
    decLabel: 'Escapes → Text',
    options: [
      {
        key: 'fmt',
        label: 'Escape format',
        type: 'select',
        options: [
          { value: 'js', label: '\\uXXXX (JavaScript, JSON, Java, C#)' },
          { value: 'es6', label: '\\u{XXXXX} (modern JavaScript)' },
          { value: 'python', label: '\\uXXXX / \\UXXXXXXXX (Python, C)' },
          { value: 'html-hex', label: '&#xXXXX; (HTML hex)' },
          { value: 'html-dec', label: '&#NNNN; (HTML decimal)' },
          { value: 'css', label: '\\XXXX (CSS)' },
          { value: 'uplus', label: 'U+XXXX' },
          { value: 'percent', label: '%uXXXX (legacy escape())' },
        ],
        default: 'js',
        showIf: (v) => v.dir === 'enc',
      },
      { key: 'onlyNonAscii', label: 'Keep ASCII characters as is', type: 'checkbox', default: true, showIf: (v) => v.dir === 'enc' },
      { key: 'upper', label: 'Uppercase hex', type: 'checkbox', showIf: (v) => v.dir === 'enc' },
      { key: 'css', label: 'Read CSS escapes such as \\2615', type: 'checkbox', hint: 'Leave off for text with Windows paths like C:\\data.', showIf: (v) => v.dir === 'dec' },
    ],
    encode: (s, o) => escapeUnicode(s, o.fmt, o.onlyNonAscii, o.upper),
    decode: (s, o) => unescapeUnicode(s, o.css),
    sampleEnc: 'Café ☕ – naïve 😀 日本',
    sampleDec: 'Caf\\u00e9 \\u2615 \\u2013 na\\u00efve \\ud83d\\ude00 \\u65e5\\u672c',
  });
}

function codePointTool() {
  return twoWay({
    dir: 'enc',
    encLabel: 'Text → U+',
    decLabel: 'U+ → Text',
    options: [
      sepOption('space', false),
      { key: 'prefix', label: 'Prefix', type: 'select', options: [{ value: 'U+', label: 'U+' }, { value: '0x', label: '0x' }, { value: '', label: 'None' }], default: 'U+', showIf: (v) => v.dir === 'enc' },
    ],
    encode: (s, o) => joinBytes([...s].map((c) => o.prefix + c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')), o),
    decode: (s) => {
      const toks = s.split(/[\s,;]+/).filter(Boolean);
      return toks
        .map((t) => {
          const m = /^(?:U\+|u\+|0x|\\u|\\U|&#x)?([0-9a-fA-F]{1,6});?$/.exec(t);
          if (!m) throw new Error(`"${t}" is not a code point. Use forms like U+1F600, 1F600 or 0x41.`);
          return cp(parseInt(m[1], 16));
        })
        .join('');
    },
    sampleEnc: 'A€😀',
    sampleDec: 'U+0041 U+20AC U+1F600',
  });
}

function base32Tool() {
  return twoWay({
    dir: 'enc',
    options: [
      {
        key: 'variant',
        label: 'Alphabet',
        type: 'select',
        options: [
          { value: 'rfc4648', label: 'RFC 4648 (A-Z, 2-7)' },
          { value: 'hex', label: 'Base32hex (0-9, A-V)' },
          { value: 'crockford', label: 'Crockford (no I, L, O, U)' },
        ],
        default: 'rfc4648',
      },
      { key: 'pad', label: 'Padding (=)', type: 'checkbox', default: true, showIf: (v) => v.dir === 'enc' && v.variant !== 'crockford' },
      { key: 'lower', label: 'Lowercase output', type: 'checkbox', showIf: (v) => v.dir === 'enc' },
      { key: 'inHex', label: 'Input/output bytes as hex', type: 'checkbox', hint: 'Useful for keys and secrets' },
    ],
    encode: (s, o) => {
      const bytes = o.inHex ? fromHex(s) : enc(s);
      const r = base32Encode(bytes, o.variant, o.pad);
      return o.lower ? r.toLowerCase() : r;
    },
    decode: (s, o) => {
      const bytes = base32Decode(s, o.variant);
      return o.inHex ? toHex(bytes) : bytesToText(bytes);
    },
    sampleEnc: 'Hello, Base32!',
    sampleDec: 'JBSWY3DPFQQEEYLTMUZTEII=',
  });
}

function rot(s: string, n: number) {
  return s.replace(/[a-z]/gi, (c) => {
    const base = c <= 'Z' ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - base + n) % 26 + 26) % 26 + base);
  });
}
function rot47(s: string) {
  return s.replace(/[!-~]/g, (c) => String.fromCharCode(33 + ((c.charCodeAt(0) - 33 + 47) % 94)));
}

function rot13Tool() {
  return textTool({
    options: [
      { key: 'mode', label: 'Cipher', type: 'segmented', options: [{ value: 'rot13', label: 'ROT13' }, { value: 'rotn', label: 'ROT-N' }, { value: 'rot47', label: 'ROT47' }, { value: 'rot5', label: 'ROT13 + digits (ROT18)' }], default: 'rot13' },
      { key: 'n', label: 'Shift (N)', type: 'range', min: 1, max: 25, default: 3, showIf: (v) => v.mode === 'rotn' },
      { key: 'decode', label: 'Decode (shift backwards)', type: 'checkbox', showIf: (v) => v.mode === 'rotn' },
    ],
    transform: (s, o) => {
      if (o.mode === 'rot47') return rot47(s);
      if (o.mode === 'rotn') return rot(s, o.decode ? -o.n : o.n);
      const r = rot(s, 13);
      return o.mode === 'rot5' ? r.replace(/\d/g, (d) => String((Number(d) + 5) % 10)) : r;
    },
    sample: 'Why did the chicken cross the road? Gb trg gb gur bgure fvqr!',
    initial: 'Why did the chicken cross the road? Gb trg gb gur bgure fvqr!',
    swap: true,
  });
}

function morseTool() {
  return twoWay({
    dir: 'enc',
    encLabel: 'Text → Morse',
    decLabel: 'Morse → Text',
    options: [
      { key: 'wordSep', label: 'Word separator', type: 'select', options: [{ value: 'slash', label: ' / ' }, { value: 'pipe', label: ' | ' }, { value: 'space', label: '3 spaces' }], default: 'slash', showIf: (v) => v.dir === 'enc' },
      { key: 'dot', label: 'Dot symbol', type: 'select', options: ['.', '•', '·'], default: '.', showIf: (v) => v.dir === 'enc' },
      { key: 'dash', label: 'Dash symbol', type: 'select', options: ['-', '−', '_'], default: '-', showIf: (v) => v.dir === 'enc' },
    ],
    encode: toMorse,
    decode: (s) => fromMorse(s),
    sampleEnc: 'SOS Help is on the way',
    sampleDec: '... --- ... / .... . .-.. .--. / .. ... / --- -. / - .... . / .-- .- -.--',
    stats: false,
    extra: morsePlayer,
  });
}

export default tools({
  'hex-encoder': hexTool('enc'),
  'hex-decoder': hexTool('dec'),
  'binary-converter': binaryTool(),
  'ascii-converter': asciiTool(),
  'octal-converter': octalTool(),
  'unicode-converter': unicodeTool(),
  'code-point-converter': codePointTool(),
  'base32-encoder': base32Tool(),
  rot13: rot13Tool(),
  'morse-code': (root, ctx) => {
    const m = morseTool()(root, ctx);
    ctx.signal.addEventListener('abort', () => stopMorse());
    return m;
  },
});
void setChildren;
