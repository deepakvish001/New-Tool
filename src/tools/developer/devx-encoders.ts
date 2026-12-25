// Checksums (CRC-32, Adler-32) and less common text encodings.
import { sha256 } from '@noble/hashes/sha2.js';
import { textTool, type OptionSpec } from '../../lib/factories';
import { h, stack, panel, textarea, input, dropzone, table, notice, field, badge, button, setChildren, debounce, formatBytes, progressBar, statGrid, copyButton } from '../../lib/ui';
import type { ToolMount } from '../types';
import { hex, fromHex, utf8 } from './_devx-ui';

// --- Checksums ----------------------------------------------------------------------
interface Sum {
  name: string;
  note: string;
  bits: number;
  init: () => any;
  update: (state: any, b: Uint8Array) => any;
  finish: (state: any, length: number) => number;
}

function crc(name: string, note: string, poly: number, init: number, refl: boolean, xorout: number, appendLength = false): Sum {
  const t = new Uint32Array(256);
  const rev = (v: number) => {
    let r = 0;
    for (let i = 0; i < 32; i++) if (v & (1 << i)) r |= 1 << (31 - i);
    return r >>> 0;
  };
  const p = refl ? rev(poly) : poly;
  for (let i = 0; i < 256; i++) {
    let c = refl ? i : i << 24;
    for (let k = 0; k < 8; k++) c = refl ? (c & 1 ? (c >>> 1) ^ p : c >>> 1) : c & 0x80000000 ? (c << 1) ^ p : c << 1;
    t[i] = c >>> 0;
  }
  const step = (c: number, b: number) => (refl ? t[(c ^ b) & 255] ^ (c >>> 8) : t[((c >>> 24) ^ b) & 255] ^ (c << 8));
  return {
    name,
    note,
    bits: 32,
    init: () => init,
    update: (c, buf) => {
      for (let i = 0; i < buf.length; i++) c = step(c, buf[i]);
      return c;
    },
    finish: (c, len) => {
      if (appendLength) for (let n = len; n > 0; n = Math.floor(n / 256)) c = step(c, n & 255);
      return (c ^ xorout) >>> 0;
    },
  };
}

const CRCS = [
  crc('CRC-32', 'ZIP, gzip, PNG, Ethernet', 0x04c11db7, 0xffffffff, true, 0xffffffff),
  crc('CRC-32C', 'Castagnoli: iSCSI, ext4, Google Cloud', 0x1edc6f41, 0xffffffff, true, 0xffffffff),
  crc('CRC-32/BZIP2', 'bzip2 archives', 0x04c11db7, 0xffffffff, false, 0xffffffff),
  crc('CRC-32/MPEG-2', 'MPEG transport streams', 0x04c11db7, 0xffffffff, false, 0),
  crc('CRC-32/CKSUM', 'POSIX cksum command', 0x04c11db7, 0, false, 0xffffffff, true),
  crc('CRC-32/JAMCRC', 'CRC-32 without the final inversion', 0x04c11db7, 0xffffffff, true, 0),
];

const ADLERS: Sum[] = [
  {
    name: 'Adler-32',
    note: 'zlib streams, rsync variants',
    bits: 32,
    init: () => [1, 0],
    update: ([a, b], buf) => {
      for (let i = 0; i < buf.length; ) {
        const end = Math.min(i + 3800, buf.length);
        for (; i < end; i++) {
          a += buf[i];
          b += a;
        }
        a %= 65521;
        b %= 65521;
      }
      return [a, b];
    },
    finish: ([a, b]) => b * 65536 + a,
  },
  {
    name: 'Fletcher-16',
    note: 'The simpler checksum Adler-32 is based on',
    bits: 16,
    init: () => [0, 0],
    update: ([a, b], buf) => {
      for (let i = 0; i < buf.length; i++) {
        a = (a + buf[i]) % 255;
        b = (b + a) % 255;
      }
      return [a, b];
    },
    finish: ([a, b]) => b * 256 + a,
  },
];

function checksumTool(sums: Sum[], sample: string): ToolMount {
  return (root, ctx) => {
    let file: File | null = null;
    let seq = 0;
    const text = textarea({ rows: 5, mono: true, value: sample, placeholder: 'Type or paste text', onInput: debounce(() => { file = null; run(); }, 120) });
    const expected = input({ mono: true, placeholder: 'Optional: paste a checksum to compare', onInput: () => render() });
    const out = h('div', { class: 'tk-col' });
    const bar = progressBar();
    bar.style.display = 'none';
    let results: number[] = [];
    let label = '';
    let size = 0;

    function render() {
      if (!results.length) return;
      const want = expected.value.trim().toLowerCase().replace(/^0x/, '').replace(/[\s:]/g, '');
      const hexes = results.map((v, i) => v.toString(16).padStart(sums[i].bits / 4, '0'));
      const hit = hexes.findIndex((x, i) => want && (x === want || x.toUpperCase() === want.toUpperCase() || (/^\d+$/.test(want) && String(results[i]) === want)));
      setChildren(
        out,
        statGrid([{ label: sums[0].name, value: hexes[0].toUpperCase(), big: true }, { label: 'Source', value: label }, { label: 'Size', value: formatBytes(size), hint: `${size} bytes` }]),
        want ? notice(hit >= 0 ? `Match: this is the ${sums[hit].name} checksum.` : 'No match. The data is different or another algorithm was used.', hit >= 0 ? 'success' : 'error') : null,
        table(
          ['Algorithm', 'Hex', 'Decimal', 'Used by', ''],
          sums.map((s, i) => [h('span', null, s.name + ' ', i === hit ? badge('match', 'ok') : null), h('code', null, hexes[i]), h('code', null, String(results[i])), s.note, copyButton(() => hexes[i])]),
        ),
      );
    }

    async function run() {
      const my = ++seq;
      const src: Blob = file ?? new Blob([text.value]);
      const states = sums.map((s) => s.init());
      const chunk = 4 * 1024 * 1024;
      try {
        for (let at = 0; at < src.size; at += chunk) {
          const buf = new Uint8Array(await src.slice(at, at + chunk).arrayBuffer());
          if (my !== seq || ctx.signal.aborted) return;
          sums.forEach((s, i) => (states[i] = s.update(states[i], buf)));
          if (src.size > chunk) {
            bar.style.display = '';
            bar.set(Math.min(1, (at + chunk) / src.size));
          }
        }
      } catch {
        if (my !== seq) return;
        bar.style.display = 'none';
        setChildren(out, notice('This file could not be read.', 'error'));
        return;
      }
      if (my !== seq) return;
      bar.style.display = 'none';
      results = sums.map((s, i) => s.finish(states[i], src.size));
      label = file ? file.name : 'Text (UTF-8)';
      size = src.size;
      render();
    }

    root.append(
      stack(
        panel(
          {
            title: 'Input',
            actions: [button('Use text', { size: 'sm', variant: 'ghost', onClick: () => { file = null; run(); } })],
          },
          text,
          dropzone({ ctx, compact: true, label: 'Or choose a file', hint: 'Any type, any size. It stays on your device.', onFiles: (f) => { file = f[0]; run(); } }),
          field('Expected checksum', expected),
          bar,
        ),
        panel('Checksums', out),
      ),
    );
    run();
  };
}

// --- Base-N helpers ---------------------------------------------------------------------
function baseEncode(bytes: Uint8Array, alphabet: string): string {
  if (bytes.length > 50000) throw new Error('That is a lot of data for this encoding. Use up to 50,000 bytes, or Base64 for larger input.');
  const base = alphabet.length;
  let zeros = 0;
  while (zeros < bytes.length && bytes[zeros] === 0) zeros++;
  const digits: number[] = [];
  for (let i = zeros; i < bytes.length; i++) {
    let carry = bytes[i];
    for (let j = 0; j < digits.length; j++) {
      carry += digits[j] << 8;
      digits[j] = carry % base;
      carry = (carry / base) | 0;
    }
    while (carry) {
      digits.push(carry % base);
      carry = (carry / base) | 0;
    }
  }
  let s = alphabet[0].repeat(zeros);
  for (let i = digits.length - 1; i >= 0; i--) s += alphabet[digits[i]];
  return s;
}
function baseDecode(text: string, alphabet: string, name: string): Uint8Array {
  if (text.length > 70000) throw new Error('That input is too long. Decode up to 70,000 characters at a time.');
  const base = alphabet.length;
  let zeros = 0;
  while (zeros < text.length && text[zeros] === alphabet[0]) zeros++;
  const bytes: number[] = [];
  for (let i = zeros; i < text.length; i++) {
    let carry = alphabet.indexOf(text[i]);
    if (carry < 0) throw new Error(`"${text[i]}" at position ${i + 1} is not a valid ${name} character.`);
    for (let j = 0; j < bytes.length; j++) {
      carry += bytes[j] * base;
      bytes[j] = carry & 255;
      carry >>= 8;
    }
    while (carry) {
      bytes.push(carry & 255);
      carry >>= 8;
    }
  }
  const out = new Uint8Array(zeros + bytes.length);
  for (let i = 0; i < bytes.length; i++) out[zeros + i] = bytes[bytes.length - 1 - i];
  return out;
}

const modeOpt: OptionSpec = { key: 'mode', label: 'Mode', type: 'segmented', options: [{ value: 'enc', label: 'Encode' }, { value: 'dec', label: 'Decode' }] };
const bytesOpt: OptionSpec = { key: 'as', label: 'Bytes format', type: 'segmented', options: [{ value: 'text', label: 'Text (UTF-8)' }, { value: 'hex', label: 'Hex' }], hint: 'How the unencoded side is written.' };
const toBytes = (s: string, as: string) => (as === 'hex' ? fromHex(s) : new TextEncoder().encode(s));
const fromBytes = (b: Uint8Array, as: string) => (as === 'hex' ? hex(b) : utf8(b));
const sizeStats = (i: string, o: string) => [
  { label: 'Input length', value: i.length },
  { label: 'Output length', value: o.length },
];

const B58: Record<string, string> = {
  btc: '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz',
  flickr: '123456789abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ',
  xrp: 'rpshnaf39wBUDNEGHJKLM4PQRST7VWXYZ2bcdeCg65jkm8oFqi1tuvAxyz',
};
const base58 = textTool({
  mono: true,
  initial: 'Hello World!',
  sample: 'Hello World!',
  downloadName: 'base58.txt',
  options: [
    modeOpt,
    { key: 'alpha', label: 'Alphabet', type: 'select', options: [{ value: 'btc', label: 'Bitcoin / IPFS' }, { value: 'flickr', label: 'Flickr' }, { value: 'xrp', label: 'Ripple (XRP)' }] },
    bytesOpt,
    { key: 'check', label: 'Base58Check (4-byte checksum)', type: 'checkbox' },
  ],
  stats: sizeStats,
  transform: (s, o) => {
    if (!s) return '';
    const a = B58[o.alpha];
    const sum = (b: Uint8Array) => sha256(sha256(b)).slice(0, 4);
    if (o.mode === 'enc') {
      let b = toBytes(s, o.as);
      if (o.check) b = new Uint8Array([...b, ...sum(b)]);
      return baseEncode(b, a);
    }
    let b = baseDecode(s.replace(/\s/g, ''), a, 'Base58');
    if (o.check) {
      if (b.length < 5) throw new Error('Too short to contain a Base58Check checksum.');
      const data = b.slice(0, -4);
      if (hex(sum(data)) !== hex(b.slice(-4))) throw new Error('Checksum does not match. The text was mistyped or is not Base58Check.');
      b = data;
    }
    return fromBytes(b, o.as);
  },
});

const B62: Record<string, string> = {
  upper: '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',
  lower: '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ',
};
const base62 = textTool({
  mono: true,
  initial: '125\n1234567890',
  sample: '125\n1234567890\n9007199254740993',
  downloadName: 'base62.txt',
  options: [
    modeOpt,
    { key: 'kind', label: 'Convert', type: 'segmented', options: [{ value: 'num', label: 'Numbers (one per line)' }, { value: 'bytes', label: 'Text or bytes' }] },
    { ...bytesOpt, showIf: (v) => v.kind === 'bytes' } as OptionSpec,
    { key: 'alpha', label: 'Alphabet', type: 'select', options: [{ value: 'upper', label: '0-9 A-Z a-z' }, { value: 'lower', label: '0-9 a-z A-Z' }] },
  ],
  stats: sizeStats,
  transform: (s, o) => {
    if (!s.trim()) return '';
    const a = B62[o.alpha];
    if (o.kind === 'bytes') return o.mode === 'enc' ? baseEncode(toBytes(s, o.as), a) : fromBytes(baseDecode(s.replace(/\s/g, ''), a, 'Base62'), o.as);
    if (s.length > 200000) throw new Error('Please convert up to 200,000 characters at a time.');
    return s
      .split(/\r?\n/)
      .map((l) => l.trim())
      .map((l, i) => {
        if (!l) return '';
        if (l.length > 2000) throw new Error(`Line ${i + 1} is too long for a single number.`);
        if (o.mode === 'enc') {
          const c = l.replace(/[,_ ]/g, '');
          if (!/^\d+$/.test(c)) throw new Error(`Line ${i + 1}: "${l}" is not a whole number of 0 or more.`);
          let n = BigInt(c);
          let r = '';
          do {
            r = a[Number(n % 62n)] + r;
            n /= 62n;
          } while (n > 0n);
          return r;
        }
        let n = 0n;
        for (const ch of l) {
          const d = a.indexOf(ch);
          if (d < 0) throw new Error(`Line ${i + 1}: "${ch}" is not a Base62 character.`);
          n = n * 62n + BigInt(d);
        }
        return n.toString();
      })
      .join('\n');
  },
});

// --- Base85 -------------------------------------------------------------------------------
const B85: Record<string, string> = {
  ascii85: Array.from({ length: 85 }, (_, i) => String.fromCharCode(33 + i)).join(''),
  z85: '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ.-:+=^!/*?&<>()[]{}@%$#',
  rfc: '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&()*+-;<=>?@^_`{|}~',
};
const base85 = textTool({
  mono: true,
  initial: 'Hello World!',
  sample: 'Man is distinguished, not only by his reason, but by this singular passion',
  downloadName: 'base85.txt',
  options: [
    modeOpt,
    { key: 'v', label: 'Variant', type: 'select', options: [{ value: 'ascii85', label: 'Ascii85 (Adobe, PDF)' }, { value: 'z85', label: 'Z85 (ZeroMQ)' }, { value: 'rfc', label: 'Base85 (Git, Python b85)' }] },
    bytesOpt,
    { key: 'wrap', label: 'Add <~ ~> markers', type: 'checkbox', showIf: (o) => o.v === 'ascii85' && o.mode === 'enc' },
  ],
  stats: sizeStats,
  transform: (s, o) => {
    if (!s) return '';
    const a = B85[o.v];
    if (o.mode === 'enc') {
      const b = toBytes(s, o.as);
      if (o.v === 'z85' && b.length % 4) throw new Error(`Z85 needs a length divisible by 4 bytes. Your input is ${b.length} bytes, so add ${4 - (b.length % 4)} more.`);
      const parts: string[] = [];
      for (let i = 0; i < b.length; i += 4) {
        const n = Math.min(4, b.length - i);
        let v = 0;
        for (let k = 0; k < 4; k++) v = v * 256 + (k < n ? b[i + k] : 0);
        if (v === 0 && n === 4 && o.v === 'ascii85') {
          parts.push('z');
          continue;
        }
        let g = '';
        for (let k = 0; k < 5; k++) {
          g = a[v % 85] + g;
          v = Math.floor(v / 85);
        }
        parts.push(g.slice(0, n + 1));
      }
      const r = parts.join('');
      return o.v === 'ascii85' && o.wrap ? `<~${r}~>` : r;
    }
    let t = s.replace(/\s/g, '');
    if (o.v === 'ascii85') t = t.replace(/^<~/, '').replace(/~>$/, '');
    if (o.v === 'z85' && t.length % 5) throw new Error('Z85 text must have a length divisible by 5.');
    const out: number[] = [];
    let g: number[] = [];
    const flush = (n: number) => {
      let v = 0;
      for (let k = 0; k < 5; k++) v = v * 85 + (k < n ? g[k] : 84);
      if (v > 0xffffffff) throw new Error('This is not valid Base85: one group is too large.');
      for (let k = 0; k < n - 1; k++) out.push(Math.floor(v / 256 ** (3 - k)) & 255);
      g = [];
    };
    for (let i = 0; i < t.length; i++) {
      if (o.v === 'ascii85' && t[i] === 'z' && !g.length) {
        out.push(0, 0, 0, 0);
        continue;
      }
      const d = a.indexOf(t[i]);
      if (d < 0) throw new Error(`"${t[i]}" at position ${i + 1} is not used in this Base85 variant.`);
      g.push(d);
      if (g.length === 5) flush(5);
    }
    if (g.length === 1) throw new Error('The input ends with an incomplete group. Some characters are missing.');
    if (g.length) flush(g.length);
    return fromBytes(Uint8Array.from(out), o.as);
  },
});

// --- Punycode (RFC 3492) --------------------------------------------------------------------
const adapt = (delta: number, n: number, first: boolean) => {
  let k = 0;
  delta = first ? Math.floor(delta / 700) : delta >> 1;
  delta += Math.floor(delta / n);
  for (; delta > 455; k += 36) delta = Math.floor(delta / 35);
  return k + Math.floor((36 * delta) / (delta + 38));
};
function punyEncode(str: string): string {
  const cps = Array.from(str, (c) => c.codePointAt(0)!);
  const basic = cps.filter((c) => c < 128);
  let out = String.fromCharCode(...basic);
  let done = basic.length;
  if (done) out += '-';
  let n = 128;
  let delta = 0;
  let bias = 72;
  const digit = (d: number) => String.fromCharCode(d < 26 ? d + 97 : d + 22);
  while (done < cps.length) {
    const m = Math.min(...cps.filter((c) => c >= n));
    delta += (m - n) * (done + 1);
    n = m;
    for (const c of cps) {
      if (c < n) delta++;
      if (c === n) {
        let q = delta;
        for (let k = 36; ; k += 36) {
          const t = k <= bias ? 1 : k >= bias + 26 ? 26 : k - bias;
          if (q < t) break;
          out += digit(t + ((q - t) % (36 - t)));
          q = Math.floor((q - t) / (36 - t));
        }
        out += digit(q);
        bias = adapt(delta, done + 1, done === basic.length);
        delta = 0;
        done++;
      }
    }
    delta++;
    n++;
  }
  return out;
}
function punyDecode(s: string): string {
  const cut = s.lastIndexOf('-');
  const out = Array.from(cut > 0 ? s.slice(0, cut) : '', (c) => c.codePointAt(0)!);
  let n = 128;
  let i = 0;
  let bias = 72;
  for (let at = cut > 0 ? cut + 1 : 0; at < s.length; ) {
    const old = i;
    for (let w = 1, k = 36; ; k += 36) {
      if (at >= s.length) throw new Error(`"xn--${s}" is not valid Punycode.`);
      const c = s.charCodeAt(at++);
      const d = c >= 48 && c < 58 ? c - 22 : c >= 65 && c < 91 ? c - 65 : c >= 97 && c < 123 ? c - 97 : 36;
      if (d >= 36) throw new Error(`"xn--${s}" is not valid Punycode.`);
      i += d * w;
      const t = k <= bias ? 1 : k >= bias + 26 ? 26 : k - bias;
      if (d < t) break;
      w *= 36 - t;
    }
    bias = adapt(i - old, out.length + 1, old === 0);
    n += Math.floor(i / (out.length + 1));
    i %= out.length + 1;
    if (n > 0x10ffff) throw new Error(`"xn--${s}" is not valid Punycode.`);
    out.splice(i++, 0, n);
  }
  return String.fromCodePoint(...out);
}
const punycode = textTool({
  mono: true,
  inputLabel: 'Domains, emails or URLs, one per line',
  initial: 'münchen.de\nभारत.भारत\n例え.jp',
  sample: 'münchen.de\ncafé.example\nभारत.भारत\nxn--mnchen-3ya.de',
  downloadName: 'domains.txt',
  options: [{ key: 'mode', label: 'Direction', type: 'segmented', options: [{ value: 'enc', label: 'Unicode to Punycode' }, { value: 'dec', label: 'Punycode to Unicode' }] }],
  swap: true,
  transform: (s, o) =>
    s
      .split(/\r?\n/)
      .map((line) => {
        const m = /^(\s*(?:[a-z][a-z0-9+.-]*:\/\/)?(?:[^@/\s]*@)?)([^/:?#\s]+)(.*)$/i.exec(line);
        if (!m) return line;
        const host = m[2]
          .split(/[.\u3002\uff0e\uff61]/)
          .map((l) => {
            if (o.mode === 'dec') return /^xn--/i.test(l) ? punyDecode(l.slice(4)) : l;
            if (!/[^\x00-\x7f]/.test(l)) return l;
            // Same folding browsers apply first: full-width letters, ligatures and capitals.
            const u = l.normalize('NFKC').toLowerCase().normalize('NFC');
            if (!/[^\x00-\x7f]/.test(u)) return u;
            const r = 'xn--' + punyEncode(u);
            if (r.length > 63) throw new Error(`"${l}" becomes ${r.length} characters. A domain label can have at most 63.`);
            return r;
          })
          .join('.');
        return m[1] + host + m[3];
      })
      .join('\n'),
});

// --- Quoted-printable -------------------------------------------------------------------------
const qp = textTool({
  mono: true,
  initial: 'Café costs = €3.50 today, and this long line shows how soft line breaks keep every line under 76 characters.',
  sample: 'Subject text: Grüße aus Köln = 100% ✓',
  downloadName: 'quoted-printable.txt',
  options: [
    modeOpt,
    { key: 'cs', label: 'Charset', type: 'select', options: [{ value: 'utf-8', label: 'UTF-8' }, { value: 'windows-1252', label: 'Windows-1252 / Latin-1' }], showIf: (v) => v.mode === 'dec' },
    { key: 'soft', label: 'Wrap lines at 76 characters', type: 'checkbox', default: true, showIf: (v) => v.mode === 'enc' },
  ],
  stats: sizeStats,
  transform: (s, o) => {
    if (o.mode === 'dec') {
      const t = s.replace(/[ \t]+$/gm, '').replace(/=\r?\n/g, '');
      const bytes: number[] = [];
      const enc = new TextEncoder();
      for (let i = 0; i < t.length; ) {
        const m = t[i] === '=' ? /^[0-9a-f]{2}/i.exec(t.slice(i + 1, i + 3)) : null;
        if (m) {
          bytes.push(parseInt(m[0], 16));
          i += 3;
        } else {
          const c = String.fromCodePoint(t.codePointAt(i)!);
          bytes.push(...enc.encode(c));
          i += c.length;
        }
      }
      return new TextDecoder(o.cs).decode(Uint8Array.from(bytes));
    }
    const enc = new TextEncoder();
    const esc = (b: number) => '=' + b.toString(16).toUpperCase().padStart(2, '0');
    return s
      .split(/\r?\n/)
      .map((line) => {
        const b = enc.encode(line);
        const tok: string[] = [];
        b.forEach((c, i) => {
          const ws = c === 32 || c === 9;
          tok.push(ws ? (i === b.length - 1 ? esc(c) : String.fromCharCode(c)) : c >= 33 && c <= 126 && c !== 61 ? String.fromCharCode(c) : esc(c));
        });
        if (!o.soft) return tok.join('');
        const rows: string[] = [];
        let cur = '';
        tok.forEach((t, i) => {
          const limit = i === tok.length - 1 ? 76 : 75;
          if (cur.length + t.length > limit) {
            rows.push(cur + '=');
            cur = '';
          }
          cur += t;
        });
        return [...rows, cur].join('\r\n');
      })
      .join('\r\n');
  },
});

export default {
  'crc32-calculator': checksumTool(CRCS, '123456789'),
  'adler32-calculator': checksumTool(ADLERS, 'Wikipedia'),
  'base58-encoder': base58,
  'base62-encoder': base62,
  'base85-encoder': base85,
  'punycode-converter': punycode,
  'quoted-printable': qp,
} as Record<string, ToolMount>;
