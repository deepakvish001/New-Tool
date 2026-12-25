// ULID, Snowflake, Mongo ObjectId and UUID tools.
import { md5, sha1 } from '@noble/hashes/legacy.js';
import { calcTool, generatorTool, textTool, type OptionValues } from '../../lib/factories';
import { h, kv, table } from '../../lib/ui';
import type { ToolMount } from '../types';
import { hex, lines } from './_devx-ui';

const rand = (n: number) => crypto.getRandomValues(new Uint8Array(n));

function countOf(v: unknown, max = 5000) {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1 || n > max) throw new Error(`Choose a count from 1 to ${max}.`);
  return n;
}

function timeOf(o: OptionValues, max: number): number {
  if (!o.when) return Date.now();
  const t = new Date(o.when).getTime();
  if (!Number.isFinite(t) || t < 0 || t > max) throw new Error('That date is outside the range this ID format can store.');
  return t;
}

const pad = (n: number) => String(n).padStart(2, '0');
function relative(ms: number) {
  const d = ms - Date.now();
  const a = Math.abs(d) / 1000;
  const [v, u] = a < 60 ? [a, 'second'] : a < 3600 ? [a / 60, 'minute'] : a < 86400 ? [a / 3600, 'hour'] : a < 86400 * 365.25 ? [a / 86400, 'day'] : [a / 86400 / 365.25, 'year'];
  return new Intl.RelativeTimeFormat('en', { numeric: 'auto' }).format(Math.sign(d) * Math.floor(v), u as Intl.RelativeTimeFormatUnit);
}
const local = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
const iso = (ms: number) => {
  const d = new Date(ms);
  return Number.isFinite(d.getTime()) ? d.toISOString() : 'out of range';
};

// --- ULID -----------------------------------------------------------------------
const CROCK = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const MAX48 = 2 ** 48 - 1;
function encodeCrock(v: bigint, len: number) {
  let s = '';
  for (let i = 0; i < len; i++) {
    s = CROCK[Number(v & 31n)] + s;
    v >>= 5n;
  }
  return s;
}
function decodeUlid(raw: string) {
  const s = raw.trim().toUpperCase().replace(/[IL]/g, '1').replace(/O/g, '0');
  if (s.length !== 26) throw new Error(`"${raw}" has ${raw.length} characters. A ULID has exactly 26.`);
  let v = 0n;
  for (const c of s) {
    const i = CROCK.indexOf(c);
    if (i < 0) throw new Error(`"${raw}" contains "${c}", which is not a Crockford Base32 character.`);
    v = (v << 5n) | BigInt(i);
  }
  if (v >> 128n) throw new Error(`"${raw}" is too large for a ULID (the first character must be 0 to 7).`);
  return v;
}
const uuidFmt = (x: string) => `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`;

const modeOpt = (what: string) => ({
  key: 'mode',
  label: 'Mode',
  type: 'segmented' as const,
  options: [
    { value: 'gen', label: 'Generate' },
    { value: 'dec', label: `Decode ${what}` },
  ],
  default: 'gen',
});
const isGen = (v: OptionValues) => v.mode === 'gen';
const isDec = (v: OptionValues) => v.mode === 'dec';

const ulid = generatorTool({
  mono: true,
  rows: 14,
  regenerate: true,
  filename: 'ulids.txt',
  options: [
    modeOpt('ULIDs'),
    { key: 'count', label: 'How many', type: 'number', default: 10, min: 1, max: 5000, showIf: isGen },
    { key: 'when', label: 'Timestamp (empty = now)', type: 'datetime-local', showIf: isGen },
    { key: 'mono', label: 'Monotonic (keep sort order within the batch)', type: 'checkbox', default: true, showIf: isGen },
    { key: 'lower', label: 'Lowercase', type: 'checkbox', showIf: isGen },
    { key: 'uuid', label: 'Output as UUID', type: 'checkbox', showIf: isGen },
    { key: 'ids', label: 'ULIDs, one per line', type: 'textarea', rows: 6, mono: true, default: '01ARZ3NDEKTSV4RRFFQ69G5FAV', showIf: isDec },
  ],
  generate: (o) => {
    if (o.mode === 'dec') {
      const ids = lines(o.ids);
      if (!ids.length) throw new Error('Paste at least one ULID to decode.');
      const rows = ids.slice(0, 2000).map((id) => {
        const v = decodeUlid(id);
        const t = Number(v >> 80n);
        const hx = v.toString(16).padStart(32, '0');
        return [id, iso(t), t, hx.slice(12), uuidFmt(hx)];
      });
      return { element: table(['ULID', 'Time (UTC)', 'Unix ms', 'Randomness (hex)', 'As UUID'], rows) };
    }
    const n = countOf(o.count);
    const t = BigInt(timeOf(o, MAX48));
    const rnd = () => BigInt('0x' + hex(rand(10)));
    const mask = (1n << 80n) - 1n;
    let r = rnd();
    // Leave room for the increments so a monotonic batch can never overflow.
    if (o.mono) r &= mask >> 1n;
    const out: string[] = [];
    for (let i = 0; i < n; i++) {
      if (i) r = o.mono ? r + 1n : rnd();
      const v = (t << 80n) | r;
      const s = o.uuid ? uuidFmt(v.toString(16).padStart(32, '0')) : encodeCrock(v, 26);
      out.push(o.uuid || o.lower ? s.toLowerCase() : s);
    }
    return { text: out.join('\n'), stats: [{ label: 'Generated', value: n }, { label: 'Timestamp', value: iso(Number(t)) }] };
  },
});

// --- ObjectId ---------------------------------------------------------------------
const objectId = generatorTool({
  mono: true,
  rows: 14,
  regenerate: true,
  filename: 'objectids.txt',
  options: [
    modeOpt('ObjectIds'),
    { key: 'count', label: 'How many', type: 'number', default: 10, min: 1, max: 5000, showIf: isGen },
    { key: 'when', label: 'Timestamp (empty = now)', type: 'datetime-local', showIf: isGen },
    { key: 'zero', label: 'Zero the random part (for range queries)', type: 'checkbox', showIf: isGen },
    {
      key: 'fmt',
      label: 'Format',
      type: 'select',
      options: [
        { value: 'plain', label: 'Plain hex' },
        { value: 'shell', label: 'ObjectId("…")' },
        { value: 'ejson', label: 'Extended JSON { "$oid": "…" }' },
      ],
      showIf: isGen,
    },
    { key: 'ids', label: 'ObjectIds, one per line', type: 'textarea', rows: 6, mono: true, default: '507f1f77bcf86cd799439011', showIf: isDec },
  ],
  generate: (o) => {
    if (o.mode === 'dec') {
      const ids = lines(o.ids);
      if (!ids.length) throw new Error('Paste at least one ObjectId to decode.');
      const rows = ids.slice(0, 2000).map((raw) => {
        const m = /(?:^|[^0-9a-f])([0-9a-f]{24})(?:$|[^0-9a-f])/i.exec(raw);
        if (!m) throw new Error(`"${raw}" is not an ObjectId. It needs exactly 24 hex characters.`);
        const x = m[1].toLowerCase();
        const s = parseInt(x.slice(0, 8), 16);
        return [x, iso(s * 1000), s, x.slice(8, 18), parseInt(x.slice(18), 16)];
      });
      return { element: table(['ObjectId', 'Created (UTC)', 'Unix seconds', 'Random value', 'Counter'], rows) };
    }
    const n = countOf(o.count);
    const secs = Math.floor(timeOf(o, 0xffffffff * 1000) / 1000);
    const five = o.zero ? '0000000000' : hex(rand(5));
    let c = o.zero ? 0 : parseInt(hex(rand(3)), 16);
    const out: string[] = [];
    for (let i = 0; i < n; i++) {
      const id = secs.toString(16).padStart(8, '0') + five + c.toString(16).padStart(6, '0');
      c = (c + 1) & 0xffffff;
      out.push(o.fmt === 'shell' ? `ObjectId("${id}")` : o.fmt === 'ejson' ? `{ "$oid": "${id}" }` : id);
    }
    return { text: out.join('\n'), stats: [{ label: 'Generated', value: n }, { label: 'Embedded time', value: iso(secs * 1000) }] };
  },
});

// --- Snowflake ----------------------------------------------------------------------
type Part = [string, number]; // name, bits (after the timestamp, high to low)
interface Flake {
  label: string;
  epoch: number;
  unit: number;
  parts: Part[];
}
const FLAKES: Record<string, Flake> = {
  discord: { label: 'Discord', epoch: 1420070400000, unit: 1, parts: [['Worker ID', 5], ['Process ID', 5], ['Increment', 12]] },
  twitter: { label: 'X (Twitter)', epoch: 1288834974657, unit: 1, parts: [['Datacenter ID', 5], ['Worker ID', 5], ['Sequence', 12]] },
  instagram: { label: 'Instagram', epoch: 1314220021721, unit: 1, parts: [['Shard ID', 13], ['Sequence', 10]] },
  mastodon: { label: 'Mastodon', epoch: 0, unit: 1, parts: [['Sequence data', 16]] },
  sonyflake: { label: 'Sonyflake', epoch: 1409529600000, unit: 10, parts: [['Sequence', 8], ['Machine ID', 16]] },
  custom: { label: 'Custom epoch (41/10/12 layout)', epoch: 0, unit: 1, parts: [['Machine ID', 10], ['Sequence', 12]] },
};
const snowflake = calcTool({
  fields: [
    { key: 'type', label: 'Platform', type: 'select', options: Object.entries(FLAKES).map(([value, f]) => ({ value, label: f.label })) },
    { key: 'epoch', label: 'Custom epoch (Unix ms)', type: 'number', default: 1577836800000, showIf: (v) => v.type === 'custom' },
    { key: 'mode', label: 'Direction', type: 'segmented', options: [{ value: 'dec', label: 'ID to date' }, { value: 'enc', label: 'Date to ID' }] },
    { key: 'id', label: 'Snowflake ID', type: 'text', mono: true, default: '175928847299117063', showIf: (v) => v.mode === 'dec' },
    { key: 'when', label: 'Date and time (your time zone)', type: 'datetime-local', default: '2026-01-01T00:00', showIf: (v) => v.mode === 'enc' },
  ],
  compute: (v) => {
    const f = FLAKES[v.type];
    const epoch = v.type === 'custom' ? Number(v.epoch) : f.epoch;
    if (!Number.isFinite(epoch)) return { error: 'Enter the custom epoch as Unix milliseconds.' };
    const low = f.parts.reduce((a, p) => a + p[1], 0);
    if (v.mode === 'enc') {
      const t = new Date(v.when).getTime();
      if (!Number.isFinite(t)) return { error: 'Pick a date and time.' };
      const ticks = Math.floor((t - epoch) / f.unit);
      if (ticks < 0) return { error: `That date is before the ${f.label} epoch (${iso(epoch)}).` };
      const id = BigInt(ticks) << BigInt(low);
      if (id >> 64n) return { error: 'That date does not fit in a 64-bit ID.' };
      return {
        results: [{ label: 'Smallest ID at this time', value: id.toString(), big: true }, { label: 'Largest ID at this time', value: (id | ((1n << BigInt(low)) - 1n)).toString() }],
        note: 'Use the smallest ID as a before/after cursor to fetch messages or posts from that moment.',
      };
    }
    const s = String(v.id).replace(/[\s_,]/g, '');
    if (!/^\d{1,20}$/.test(s)) return { error: 'Enter the ID as digits only, for example 175928847299117063.' };
    let id = BigInt(s);
    if (id >> 64n) return { error: 'Snowflake IDs are at most 64 bits long.' };
    const ms = Number(id >> BigInt(low)) * f.unit + epoch;
    const pairs: [string, string][] = [];
    let rest = low;
    for (const [name, bits] of f.parts) {
      rest -= bits;
      pairs.push([name, ((id >> BigInt(rest)) & ((1n << BigInt(bits)) - 1n)).toString()]);
    }
    const d = new Date(ms);
    if (!Number.isFinite(d.getTime())) return { error: 'The timestamp in this ID is out of range.' };
    return {
      results: [{ label: 'Created (UTC)', value: d.toISOString(), big: true }, { label: 'Your time', value: local(d) }, { label: 'Age', value: relative(ms) }, { label: 'Unix ms', value: ms }],
      element: h('div', null, kv([...pairs, ['Epoch', iso(epoch)], ['Hex', '0x' + id.toString(16)], ['Binary', id.toString(2).padStart(64, '0')]].map(([a, b]) => [a, h('code', { style: 'overflow-wrap:anywhere' }, b)]))),
      note: ms > Date.now() + 86400000 ? 'This date is in the future. Check that you picked the right platform.' : undefined,
    };
  },
});

// --- UUID decoder -----------------------------------------------------------------------
const VERSIONS: Record<number, string> = {
  1: 'v1: time and node (MAC address)',
  2: 'v2: DCE security',
  3: 'v3: MD5 of a namespace and name',
  4: 'v4: random',
  5: 'v5: SHA-1 of a namespace and name',
  6: 'v6: reordered time and node',
  7: 'v7: Unix time and random',
  8: 'v8: custom layout',
};
const uuidDecoder = calcTool({
  layout: 'stack',
  formTitle: 'UUID',
  fields: [{ key: 'id', label: 'UUID or GUID', type: 'text', mono: true, width: 'full', default: '0190b6b4-7b1c-7c3e-9d2a-5f1e8c7a4b30', hint: 'Braces, urn:uuid: prefixes and missing hyphens are fine.' }],
  compute: (v) => {
    const x = String(v.id).trim().replace(/^urn:uuid:/i, '').replace(/[{}()\s-]/g, '').toLowerCase();
    if (!/^[0-9a-f]{32}$/.test(x)) return { error: 'A UUID has 32 hex digits, for example 6ba7b810-9dad-11d1-80b4-00c04fd430c8.' };
    const canon = uuidFmt(x);
    const n = BigInt('0x' + x);
    const bytes = Uint8Array.from(x.match(/../g)!, (b) => parseInt(b, 16));
    const common: [string, string][] = [
      ['Canonical', canon],
      ['URN', 'urn:uuid:' + canon],
      ['Integer', n.toString()],
      ['Hex', x],
      ['Base64', btoa(String.fromCharCode(...bytes))],
      ['ULID form', encodeCrock(n, 26)],
    ];
    const el = (p: [string, string][]) => kv(p.map(([a, b]) => [a, h('code', { style: 'overflow-wrap:anywhere' }, b)]));
    if (n === 0n || n === (1n << 128n) - 1n)
      return { results: [{ label: 'Type', value: n === 0n ? 'Nil UUID' : 'Max UUID', big: true }], element: el(common), note: 'A special value with every bit set to the same digit. It has no version.' };
    const vb = bytes[8];
    const variant = vb < 0x80 ? 'NCS (reserved, legacy)' : vb < 0xc0 ? 'RFC 9562 / RFC 4122' : vb < 0xe0 ? 'Microsoft (reserved, legacy)' : 'Reserved for the future';
    const std = vb >= 0x80 && vb < 0xc0;
    const ver = bytes[6] >> 4;
    const parts: [string, string][] = [];
    let ms = NaN;
    if (std) {
      let ticks: bigint | null = null;
      if (ver === 1) ticks = BigInt('0x' + x.slice(13, 16) + x.slice(8, 12) + x.slice(0, 8));
      if (ver === 6) ticks = BigInt('0x' + x.slice(0, 12) + x.slice(13, 16));
      if (ticks !== null) {
        ms = Number((ticks - 122192928000000000n) / 10000n);
        const mac = x.slice(20).match(/../g)!.join(':');
        parts.push(['Clock sequence', String(((vb & 0x3f) << 8) | bytes[9])], ['Node', mac + (bytes[10] & 1 ? ' (random, not a real MAC)' : ' (network card address)')]);
      }
      if (ver === 7) {
        ms = parseInt(x.slice(0, 12), 16);
        parts.push(['Random bits (hex)', x.slice(13, 16) + ' + ' + x.slice(16)]);
      }
    }
    return {
      results: [
        { label: 'Version', value: std ? (VERSIONS[ver] ?? `Unknown (${ver})`) : 'Not a standard UUID', big: true },
        { label: 'Variant', value: variant },
        ...(Number.isFinite(ms) ? [{ label: 'Created (UTC)', value: iso(ms) }, { label: 'Age', value: Math.abs(ms) < 8.64e15 ? relative(ms) : '—' }] : []),
      ],
      element: el([...parts, ...common]),
    };
  },
});

// --- UUID v5 / v3 ---------------------------------------------------------------------------
const NS: Record<string, string> = {
  dns: '6ba7b810-9dad-11d1-80b4-00c04fd430c8',
  url: '6ba7b811-9dad-11d1-80b4-00c04fd430c8',
  oid: '6ba7b812-9dad-11d1-80b4-00c04fd430c8',
  x500: '6ba7b814-9dad-11d1-80b4-00c04fd430c8',
};
const uuid5 = textTool({
  mono: true,
  inputLabel: 'Names, one per line',
  outputLabel: 'UUIDs',
  initial: 'example.com\npython.org',
  sample: 'example.com\npython.org\nwww.wikipedia.org',
  downloadName: 'uuids.txt',
  options: [
    { key: 'ver', label: 'Version', type: 'segmented', options: [{ value: '5', label: 'v5 (SHA-1)' }, { value: '3', label: 'v3 (MD5)' }] },
    { key: 'ns', label: 'Namespace', type: 'select', options: [{ value: 'dns', label: 'DNS' }, { value: 'url', label: 'URL' }, { value: 'oid', label: 'OID' }, { value: 'x500', label: 'X.500 DN' }, { value: 'custom', label: 'Custom UUID' }] },
    { key: 'custom', label: 'Namespace UUID', type: 'text', mono: true, width: 'lg', default: NS.dns, showIf: (v) => v.ns === 'custom' },
    { key: 'upper', label: 'Uppercase', type: 'checkbox' },
    { key: 'names', label: 'Show the name next to each UUID', type: 'checkbox' },
  ],
  transform: (text, o) => {
    const x = (o.ns === 'custom' ? String(o.custom) : NS[o.ns]).replace(/[{}\s-]/g, '');
    if (!/^[0-9a-f]{32}$/i.test(x)) throw new Error('The custom namespace must be a valid UUID.');
    const ns = Uint8Array.from(x.match(/../g)!, (b) => parseInt(b, 16));
    const enc = new TextEncoder();
    return text
      .split(/\r?\n/)
      .filter((l) => l !== '')
      .map((name) => {
        const nb = enc.encode(name);
        const buf = new Uint8Array(16 + nb.length);
        buf.set(ns);
        buf.set(nb, 16);
        const d = (o.ver === '3' ? md5(buf) : sha1(buf)).slice(0, 16);
        d[6] = (d[6] & 0x0f) | (o.ver === '3' ? 0x30 : 0x50);
        d[8] = (d[8] & 0x3f) | 0x80;
        let id = uuidFmt(hex(d));
        if (o.upper) id = id.toUpperCase();
        return o.names ? `${id}  ${name}` : id;
      })
      .join('\n');
  },
});

export default {
  'ulid-generator': ulid,
  'objectid-generator': objectId,
  'snowflake-id-decoder': snowflake,
  'uuid-decoder': uuidDecoder,
  'uuid-v5-generator': uuid5,
} as Record<string, ToolMount>;
