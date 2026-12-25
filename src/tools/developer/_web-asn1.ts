/** Minimal DER reader/writer, enough for keys, X.509 certificates and PKCS#10 requests. */
import { base64ToBytes, bytesToBase64, toHex } from './_dev';

export interface Der {
  tag: number;
  constructed: boolean;
  content: Uint8Array;
  raw: Uint8Array;
  kids: Der[];
}
export function parseDer(b: Uint8Array, depth = 0): Der {
  const [n, end] = readOne(b, 0, depth);
  if (end !== b.length && depth === 0) throw new Error('There is extra data after the ASN.1 structure. The PEM block may be damaged.');
  return n;
}
function readOne(b: Uint8Array, at: number, depth: number): [Der, number] {
  const bad = () => new Error('This is not valid DER data. The block may be cut off or damaged.');
  if (depth > 40 || at + 2 > b.length) throw bad();
  const tag = b[at];
  let i = at + 1;
  if ((tag & 0x1f) === 0x1f) throw bad();
  let len = b[i++];
  if (len & 0x80) {
    const n = len & 0x7f;
    if (!n || n > 4 || i + n > b.length) throw bad();
    len = 0;
    for (let k = 0; k < n; k++) len = len * 256 + b[i++];
  }
  if (i + len > b.length) throw bad();
  const content = b.subarray(i, i + len);
  const node: Der = { tag, constructed: !!(tag & 0x20), content, raw: b.subarray(at, i + len), kids: [] };
  if (node.constructed) for (let p = 0; p < content.length; ) {
    const [k, e] = readOne(content, p, depth + 1);
    node.kids.push(k);
    p = e;
  }
  return [node, i + len];
}

export function oid(b: Uint8Array): string {
  const parts: bigint[] = [];
  let v = 0n;
  for (const x of b) {
    v = (v << 7n) | BigInt(x & 0x7f);
    if (!(x & 0x80)) {
      parts.push(v);
      v = 0n;
    }
  }
  const first = parts.shift() ?? 0n;
  const a = first < 40n ? 0n : first < 80n ? 1n : 2n;
  return [a, first - a * 40n, ...parts].join('.');
}

// ---- writer ----
const concat = (l: Uint8Array[]) => {
  const out = new Uint8Array(l.reduce((n, x) => n + x.length, 0));
  let p = 0;
  for (const x of l) {
    out.set(x, p);
    p += x.length;
  }
  return out;
};
export function tlv(tag: number, ...parts: Uint8Array[]): Uint8Array {
  const c = concat(parts);
  const len: number[] = [];
  if (c.length < 128) len.push(c.length);
  else {
    for (let n = c.length; n > 0; n = Math.floor(n / 256)) len.unshift(n & 255);
    len.unshift(0x80 | len.length);
  }
  return concat([Uint8Array.of(tag, ...len), c]);
}
export const seq = (...p: Uint8Array[]) => tlv(0x30, ...p);
export const uint = (b: Uint8Array) => {
  let i = 0;
  while (i < b.length - 1 && b[i] === 0) i++;
  const t = b.subarray(i);
  return tlv(2, t[0] & 0x80 ? concat([Uint8Array.of(0), t]) : t);
};
export const bitString = (b: Uint8Array) => tlv(3, Uint8Array.of(0), b);
export const octets = (b: Uint8Array) => tlv(4, b);
export function oidDer(s: string): Uint8Array {
  const n = s.split('.').map(Number);
  const out = [n[0] * 40 + n[1]];
  for (const v of n.slice(2)) {
    const t = [v & 0x7f];
    for (let x = Math.floor(v / 128); x > 0; x = Math.floor(x / 128)) t.unshift((x & 0x7f) | 0x80);
    out.push(...t);
  }
  return tlv(6, Uint8Array.from(out));
}
export const NULL = Uint8Array.of(5, 0);
export const concatBytes = concat;

// ---- PEM ----
export interface PemBlock {
  label: string;
  der: Uint8Array;
  encrypted: boolean;
}
export function pemBlocks(text: string, fallback = 'CERTIFICATE'): PemBlock[] {
  const out: PemBlock[] = [];
  for (const m of text.matchAll(/-----BEGIN ([A-Z0-9 ]+)-----([\s\S]*?)-----END \1-----/g)) {
    const encrypted = /Proc-Type:.*ENCRYPTED/i.test(m[2]);
    const body = m[2].replace(/^[\w-]+:.*(?:\r?\n[ \t].*)*$/gm, '').replace(/\s+/g, '');
    out.push({ label: m[1], der: b64(body), encrypted });
  }
  if (!out.length) {
    if (/-----BEGIN/.test(text)) throw new Error('The PEM block is incomplete: BEGIN and END lines must both be present and match.');
    const body = text.replace(/\s+/g, '');
    if (/^[A-Za-z0-9+/]{40,}={0,2}$/.test(body)) out.push({ label: fallback, der: b64(body), encrypted: false });
    else throw new Error('No PEM block found. It should start with a line such as -----BEGIN CERTIFICATE-----.');
  }
  return out;
}
const b64 = (s: string) => {
  try {
    return base64ToBytes(s);
  } catch {
    throw new Error('The text between the BEGIN and END lines is not valid Base64.');
  }
};
export const pem = (der: Uint8Array, label: string) => `-----BEGIN ${label}-----\n${bytesToBase64(der).match(/.{1,64}/g)!.join('\n')}\n-----END ${label}-----`;

// ---- names ----
export const OIDS: Record<string, string> = {
  '2.5.4.3': 'CN', '2.5.4.4': 'SN', '2.5.4.5': 'serialNumber', '2.5.4.6': 'C', '2.5.4.7': 'L', '2.5.4.8': 'ST', '2.5.4.9': 'street', '2.5.4.10': 'O', '2.5.4.11': 'OU', '2.5.4.12': 'title', '2.5.4.15': 'businessCategory', '2.5.4.17': 'postalCode', '2.5.4.42': 'GN', '2.5.4.97': 'organizationIdentifier',
  '1.2.840.113549.1.9.1': 'emailAddress', '0.9.2342.19200300.100.1.25': 'DC', '0.9.2342.19200300.100.1.1': 'UID', '1.3.6.1.4.1.311.60.2.1.1': 'jurisdictionL', '1.3.6.1.4.1.311.60.2.1.2': 'jurisdictionST', '1.3.6.1.4.1.311.60.2.1.3': 'jurisdictionC',
  '1.2.840.113549.1.1.1': 'RSA', '1.2.840.113549.1.1.4': 'MD5 with RSA', '1.2.840.113549.1.1.5': 'SHA-1 with RSA', '1.2.840.113549.1.1.14': 'SHA-224 with RSA', '1.2.840.113549.1.1.11': 'SHA-256 with RSA', '1.2.840.113549.1.1.12': 'SHA-384 with RSA', '1.2.840.113549.1.1.13': 'SHA-512 with RSA', '1.2.840.113549.1.1.10': 'RSA-PSS',
  '1.2.840.10045.2.1': 'EC', '1.2.840.10045.4.1': 'ECDSA with SHA-1', '1.2.840.10045.4.3.2': 'ECDSA with SHA-256', '1.2.840.10045.4.3.3': 'ECDSA with SHA-384', '1.2.840.10045.4.3.4': 'ECDSA with SHA-512',
  '1.2.840.10045.3.1.7': 'P-256', '1.3.132.0.34': 'P-384', '1.3.132.0.35': 'P-521', '1.3.132.0.10': 'secp256k1', '1.3.101.110': 'X25519', '1.3.101.111': 'X448', '1.3.101.112': 'Ed25519', '1.3.101.113': 'Ed448',
  '2.16.840.1.101.3.4.3.17': 'ML-DSA-44', '2.16.840.1.101.3.4.3.18': 'ML-DSA-65', '2.16.840.1.101.3.4.3.19': 'ML-DSA-87', '1.2.840.10040.4.1': 'DSA',
  '2.5.29.14': 'Subject key identifier', '2.5.29.15': 'Key usage', '2.5.29.17': 'Subject alternative names', '2.5.29.18': 'Issuer alternative names', '2.5.29.19': 'Basic constraints', '2.5.29.30': 'Name constraints', '2.5.29.31': 'CRL distribution points', '2.5.29.32': 'Certificate policies', '2.5.29.35': 'Authority key identifier', '2.5.29.36': 'Policy constraints', '2.5.29.37': 'Extended key usage',
  '1.3.6.1.5.5.7.1.1': 'Authority information access', '1.3.6.1.4.1.11129.2.4.2': 'Certificate transparency SCTs', '1.3.6.1.4.1.11129.2.4.3': 'CT poison (precertificate)', '1.3.6.1.5.5.7.1.24': 'TLS feature (must-staple)',
  '1.3.6.1.5.5.7.3.1': 'Server authentication (TLS)', '1.3.6.1.5.5.7.3.2': 'Client authentication', '1.3.6.1.5.5.7.3.3': 'Code signing', '1.3.6.1.5.5.7.3.4': 'Email protection', '1.3.6.1.5.5.7.3.8': 'Time stamping', '1.3.6.1.5.5.7.3.9': 'OCSP signing', '2.5.29.37.0': 'Any purpose',
  '1.3.6.1.5.5.7.48.1': 'OCSP', '1.3.6.1.5.5.7.48.2': 'CA issuer', '2.23.140.1.2.1': 'Domain validated', '2.23.140.1.2.2': 'Organization validated', '2.23.140.1.2.3': 'Individual validated', '2.23.140.1.1': 'Extended validation',
};
export const oidName = (s: string) => OIDS[s] ?? s;
const need = (n: Der | undefined, what: string): Der => {
  if (!n) throw new Error(`The ${what} is missing. This block does not have the expected structure.`);
  return n;
};
export function str(n: Der): string {
  if (n.tag === 0x1e) return new TextDecoder('utf-16be').decode(n.content);
  if (n.tag === 0x14) return new TextDecoder('latin1').decode(n.content);
  return new TextDecoder().decode(n.content);
}
export const dn = (n: Der): [string, string][] => n.kids.flatMap((set) => set.kids.map((a): [string, string] => [oidName(oid(need(a.kids[0], 'name').content)), str(need(a.kids[1], 'name'))]));
export const dnText = (l: [string, string][]) => l.map(([k, v]) => `${k}=${v.replace(/([,+"\\<>;])/g, '\\$1')}`).join(', ');
export function time(n: Der): Date {
  const s = str(n);
  const m = n.tag === 0x17 ? /^(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)?Z$/.exec(s) : /^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)?(?:\.\d+)?Z$/.exec(s);
  if (!m) throw new Error(`Cannot read the date "${s}".`);
  let y = Number(m[1]);
  if (n.tag === 0x17) y += y >= 50 ? 1900 : 2000;
  return new Date(Date.UTC(y, Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6] ?? 0)));
}
export const hexColon = (b: Uint8Array) => toHex(b, ':', true);

export interface KeyInfo {
  algorithm: string;
  size: string;
  bits: number;
  detail: [string, string][];
}
export const bitLen = (b: Uint8Array) => {
  let i = 0;
  while (i < b.length && !b[i]) i++;
  return i === b.length ? 0 : (b.length - i) * 8 - Math.clz32(b[i]) + 24;
};
export function spkiInfo(n: Der): KeyInfo {
  const alg = need(n.kids[0], 'key algorithm');
  const id = oid(need(alg.kids[0], 'key algorithm').content);
  const bytes = need(n.kids[1], 'public key').content.subarray(1);
  if (id === '1.2.840.113549.1.1.1' || id === '1.2.840.113549.1.1.10') {
    const k = parseDer(bytes);
    const bits = bitLen(need(k.kids[0], 'modulus').content);
    const e = need(k.kids[1], 'exponent').content.reduce((a, x) => a * 256n + BigInt(x), 0n);
    return { algorithm: 'RSA', size: `${bits} bits`, bits, detail: [['Exponent', e.toString()]] };
  }
  if (id === '1.2.840.10045.2.1') {
    const curve = alg.kids[1]?.tag === 6 ? oidName(oid(alg.kids[1].content)) : 'explicit parameters';
    const bits = ({ 'P-256': 256, 'P-384': 384, 'P-521': 521, secp256k1: 256 } as Record<string, number>)[curve] ?? 0;
    return { algorithm: 'Elliptic curve', size: curve, bits, detail: [['Public point', hexColon(bytes)]] };
  }
  return { algorithm: oidName(id), size: `${bytes.length * 8} bits`, bits: 0, detail: [['Public key', hexColon(bytes.subarray(0, 64)) + (bytes.length > 64 ? '…' : '')]] };
}

function general(n: Der): string {
  switch (n.tag & 0x1f) {
    case 1: return `Email: ${str(n)}`;
    case 2: return `DNS: ${str(n)}`;
    case 4: return `Name: ${dnText(dn(n.kids[0] ?? n))}`;
    case 6: return `URI: ${str(n)}`;
    case 7: {
      const b = n.content;
      if (b.length === 4) return `IP: ${[...b].join('.')}`;
      if (b.length === 16) {
        const g = Array.from({ length: 8 }, (_, i) => ((b[i * 2] << 8) | b[i * 2 + 1]).toString(16)).join(':');
        const z = [...g.matchAll(/(?:^|:)0(?::0)+(?=:|$)/g)].sort((x, y) => y[0].length - x[0].length)[0];
        return `IP: ${z ? g.slice(0, z.index).concat('::', g.slice(z.index + z[0].length).replace(/^:/, '')) : g}`;
      }
      return `IP: ${toHex(b)}`;
    }
    case 8: return `OID: ${oid(n.content)}`;
    default: return 'Other name';
  }
}
const USAGE = ['Digital signature', 'Non-repudiation', 'Key encipherment', 'Data encipherment', 'Key agreement', 'Certificate signing', 'CRL signing', 'Encipher only', 'Decipher only'];
export interface Ext {
  id: string;
  name: string;
  critical: boolean;
  value: string[];
}
export function extensions(list: Der): Ext[] {
  return list.kids.map((e) => {
    const id = oid(need(e.kids[0], 'extension').content);
    const critical = e.kids[1]?.tag === 1 && e.kids[1].content[0] !== 0;
    const data = need(e.kids[e.kids.length - 1], 'extension value').content;
    let value: string[];
    try {
      const v = parseDer(data);
      switch (id) {
        case '2.5.29.17': case '2.5.29.18': value = v.kids.map(general); break;
        case '2.5.29.15': value = USAGE.filter((_, i) => (v.content[1 + (i >> 3)] ?? 0) & (0x80 >> (i & 7))); break;
        case '2.5.29.37': value = v.kids.map((k) => oidName(oid(k.content))); break;
        case '2.5.29.19': {
          const ca = v.kids.some((k) => k.tag === 1 && k.content[0] !== 0), len = v.kids.find((k) => k.tag === 2);
          value = [ca ? 'Certificate authority (CA)' : 'Not a certificate authority', ...(len ? [`Path length: ${len.content[len.content.length - 1]}`] : [])];
          break;
        }
        case '2.5.29.14': value = [hexColon(v.content)]; break;
        case '2.5.29.35': value = v.kids.filter((k) => k.tag === 0x80).map((k) => hexColon(k.content)); break;
        case '2.5.29.31': value = v.kids.flatMap((p) => p.kids.filter((k) => k.tag === 0xa0).flatMap((k) => k.kids.flatMap((x) => (x.constructed ? x.kids : [x])).map(general))); break;
        case '2.5.29.32': value = v.kids.map((p) => { const o = oid(p.kids[0].content); return OIDS[o] ? `${OIDS[o]} (${o})` : o; }); break;
        case '1.3.6.1.5.5.7.1.1': value = v.kids.map((a) => `${oidName(oid(a.kids[0].content))}: ${general(a.kids[1]).replace(/^URI: /, '')}`); break;
        case '1.3.6.1.4.1.11129.2.4.2': value = [`${data.length} bytes`]; break;
        default: value = [hexColon(data.subarray(0, 48)) + (data.length > 48 ? '…' : '')];
      }
    } catch {
      value = [hexColon(data.subarray(0, 48))];
    }
    return { id, name: oidName(id), critical, value };
  });
}

export interface Cert {
  version: number;
  serial: string;
  sigAlg: string;
  issuer: [string, string][];
  subject: [string, string][];
  from: Date;
  to: Date;
  key: KeyInfo;
  ext: Ext[];
  selfSigned: boolean;
}
export function parseCert(der: Uint8Array): Cert {
  const c = parseDer(der);
  const tbs = need(c.kids[0], 'certificate body');
  const k = [...tbs.kids];
  const version = k[0]?.tag === 0xa0 ? k.shift()!.kids[0].content[0] + 1 : 1;
  const [serial, , issuer, validity, subject, spki] = k;
  if (!spki || !validity || validity.kids.length < 2) throw new Error('This block is not an X.509 certificate.');
  const ext = k.find((x) => x.tag === 0xa3);
  return {
    version, serial: hexColon(serial.content[0] === 0 && serial.content.length > 1 ? serial.content.subarray(1) : serial.content), sigAlg: oidName(oid(need(c.kids[1]?.kids[0], 'signature algorithm').content)),
    issuer: dn(issuer), subject: dn(subject), from: time(validity.kids[0]), to: time(validity.kids[1]), key: spkiInfo(spki), ext: ext ? extensions(ext.kids[0]) : [], selfSigned: toHex(issuer.raw) === toHex(subject.raw),
  };
}
export function parseCsr(der: Uint8Array) {
  const c = parseDer(der);
  const info = need(c.kids[0], 'request body');
  const [, subject, spki, attrs] = info.kids;
  if (!spki || c.kids.length < 3 || subject?.tag !== 0x30) throw new Error('This block is not a certificate signing request (PKCS #10).');
  const req = attrs?.kids.find((a) => a.kids[0] && oid(a.kids[0].content) === '1.2.840.113549.1.9.14');
  return { subject: dn(subject), key: spkiInfo(spki), sigAlg: oidName(oid(need(c.kids[1].kids[0], 'signature algorithm').content)), ext: req?.kids[1]?.kids[0] ? extensions(req.kids[1].kids[0]) : [], challenge: !!attrs?.kids.some((a) => a.kids[0] && oid(a.kids[0].content) === '1.2.840.113549.1.9.7') };
}
