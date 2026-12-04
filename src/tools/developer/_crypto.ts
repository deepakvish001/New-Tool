/**
 * WebCrypto helpers for JWT signing/verification: PEM/DER/JWK key import, key generation.
 */
import { base64ToBytes, bytesToBase64, utf8 } from './_dev';

export type JwtAlg =
  | 'HS256' | 'HS384' | 'HS512'
  | 'RS256' | 'RS384' | 'RS512'
  | 'PS256' | 'PS384' | 'PS512'
  | 'ES256' | 'ES384' | 'ES512'
  | 'EdDSA';

export const JWT_ALGS: { value: JwtAlg; label: string; group: string }[] = [
  { value: 'HS256', label: 'HS256 (HMAC + SHA-256)', group: 'HMAC (shared secret)' },
  { value: 'HS384', label: 'HS384 (HMAC + SHA-384)', group: 'HMAC (shared secret)' },
  { value: 'HS512', label: 'HS512 (HMAC + SHA-512)', group: 'HMAC (shared secret)' },
  { value: 'RS256', label: 'RS256 (RSA PKCS#1 v1.5 + SHA-256)', group: 'RSA' },
  { value: 'RS384', label: 'RS384 (RSA PKCS#1 v1.5 + SHA-384)', group: 'RSA' },
  { value: 'RS512', label: 'RS512 (RSA PKCS#1 v1.5 + SHA-512)', group: 'RSA' },
  { value: 'PS256', label: 'PS256 (RSA-PSS + SHA-256)', group: 'RSA' },
  { value: 'PS384', label: 'PS384 (RSA-PSS + SHA-384)', group: 'RSA' },
  { value: 'PS512', label: 'PS512 (RSA-PSS + SHA-512)', group: 'RSA' },
  { value: 'ES256', label: 'ES256 (ECDSA P-256 + SHA-256)', group: 'Elliptic curve' },
  { value: 'ES384', label: 'ES384 (ECDSA P-384 + SHA-384)', group: 'Elliptic curve' },
  { value: 'ES512', label: 'ES512 (ECDSA P-521 + SHA-512)', group: 'Elliptic curve' },
  { value: 'EdDSA', label: 'EdDSA (Ed25519)', group: 'Elliptic curve' },
];

export const isHmac = (alg: string) => /^HS(256|384|512)$/.test(alg);
export const isSupportedAlg = (alg: string): alg is JwtAlg => JWT_ALGS.some((a) => a.value === alg);

function shaOf(alg: string) {
  const bits = alg.slice(2);
  return `SHA-${bits}`;
}

/** Algorithm parameters for importKey and for sign/verify. */
export function algParams(alg: JwtAlg): { importAlg: any; signAlg: any } {
  const fam = alg.slice(0, 2);
  const hash = shaOf(alg);
  switch (fam) {
    case 'HS':
      return { importAlg: { name: 'HMAC', hash }, signAlg: { name: 'HMAC' } };
    case 'RS':
      return { importAlg: { name: 'RSASSA-PKCS1-v1_5', hash }, signAlg: { name: 'RSASSA-PKCS1-v1_5' } };
    case 'PS':
      return { importAlg: { name: 'RSA-PSS', hash }, signAlg: { name: 'RSA-PSS', saltLength: Number(alg.slice(2)) / 8 } };
    case 'ES': {
      const curve = alg === 'ES256' ? 'P-256' : alg === 'ES384' ? 'P-384' : 'P-521';
      return { importAlg: { name: 'ECDSA', namedCurve: curve }, signAlg: { name: 'ECDSA', hash } };
    }
    default:
      return { importAlg: { name: 'Ed25519' }, signAlg: { name: 'Ed25519' } };
  }
}

// ---------------------------------------------------------------------------
// Minimal DER reader / writer
// ---------------------------------------------------------------------------
interface Tlv {
  tag: number;
  start: number; // offset of tag byte
  body: number; // offset of content
  end: number; // offset after content
}
function readTlv(b: Uint8Array, off: number): Tlv {
  const tag = b[off];
  let len = b[off + 1];
  let p = off + 2;
  if (len & 0x80) {
    const n = len & 0x7f;
    if (n === 0 || n > 4) throw new Error('Unsupported DER length');
    len = 0;
    for (let i = 0; i < n; i++) len = len * 256 + b[p++];
  }
  if (p + len > b.length) throw new Error('Truncated DER data');
  return { tag, start: off, body: p, end: p + len };
}
function children(b: Uint8Array, t: Tlv): Tlv[] {
  const out: Tlv[] = [];
  let p = t.body;
  while (p < t.end) {
    const c = readTlv(b, p);
    out.push(c);
    p = c.end;
  }
  return out;
}
function derLen(n: number): number[] {
  if (n < 128) return [n];
  const bytes: number[] = [];
  while (n > 0) {
    bytes.unshift(n & 255);
    n = Math.floor(n / 256);
  }
  return [0x80 | bytes.length, ...bytes];
}
function der(tag: number, ...parts: Uint8Array[]): Uint8Array {
  const len = parts.reduce((s, p) => s + p.length, 0);
  const head = [tag, ...derLen(len)];
  const out = new Uint8Array(head.length + len);
  out.set(head, 0);
  let o = head.length;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}
const bytes = (...n: number[]) => new Uint8Array(n);
const OID_RSA = bytes(0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01);
const OID_EC = bytes(0x06, 0x07, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x02, 0x01);
const NULL = bytes(0x05, 0x00);

function pkcs1PrivToPkcs8(pkcs1: Uint8Array) {
  return der(0x30, bytes(0x02, 0x01, 0x00), der(0x30, OID_RSA, NULL), der(0x04, pkcs1));
}
function pkcs1PubToSpki(pkcs1: Uint8Array) {
  return der(0x30, der(0x30, OID_RSA, NULL), der(0x03, bytes(0x00), pkcs1));
}
function sec1ToPkcs8(sec1: Uint8Array) {
  const top = readTlv(sec1, 0);
  const kids = children(sec1, top);
  const params = kids.find((k) => k.tag === 0xa0);
  if (!params) throw new Error('This EC private key does not name its curve. Convert it to PKCS#8 ("BEGIN PRIVATE KEY") first.');
  const oid = sec1.slice(params.body, params.end);
  return der(0x30, bytes(0x02, 0x01, 0x00), der(0x30, OID_EC, oid), der(0x04, sec1));
}
function certToSpki(cert: Uint8Array) {
  const top = readTlv(cert, 0);
  const tbs = children(cert, top)[0];
  let fields = children(cert, tbs);
  if (fields[0]?.tag === 0xa0) fields = fields.slice(1);
  const spki = fields[5];
  if (!spki || spki.tag !== 0x30) throw new Error('Could not find the public key inside this certificate.');
  return cert.slice(spki.start, spki.end);
}

export function parsePem(text: string): { label: string; der: Uint8Array } | null {
  const m = /-----BEGIN ([A-Z0-9 ]+)-----([\s\S]*?)-----END \1-----/.exec(text);
  if (!m) return null;
  const body = m[2].replace(/^[A-Za-z-]+:.*$/gm, '').replace(/\s+/g, '');
  return { label: m[1], der: base64ToBytes(body) };
}
export function toPem(der: ArrayBuffer | Uint8Array, label: string) {
  const b64 = bytesToBase64(der instanceof Uint8Array ? der : new Uint8Array(der));
  return `-----BEGIN ${label}-----\n${b64.replace(/(.{64})/g, '$1\n').replace(/\n$/, '')}\n-----END ${label}-----`;
}

/** Import a private (sign) or public (verify) key from PEM (PKCS#8, PKCS#1, SEC1, SPKI, certificate) or JWK. */
export async function importAsymmetricKey(alg: JwtAlg, text: string, usage: 'sign' | 'verify'): Promise<CryptoKey> {
  const { importAlg } = algParams(alg);
  const t = text.trim();
  if (!t) throw new Error(usage === 'sign' ? 'Paste a private key (PEM or JWK).' : 'Paste a public key, certificate or JWK.');
  if (t.startsWith('{')) {
    let jwk: JsonWebKey;
    try {
      jwk = JSON.parse(t);
    } catch {
      throw new Error('The key looks like JSON but could not be parsed as a JWK.');
    }
    if ((jwk as any).keys) jwk = (jwk as any).keys[0];
    const clean: any = { ...jwk };
    delete clean.alg;
    delete clean.use;
    delete clean.key_ops;
    if (usage === 'verify') {
      for (const k of ['d', 'p', 'q', 'dp', 'dq', 'qi']) delete clean[k];
    } else if (!clean.d) throw new Error('This JWK is a public key; signing needs the private key (with "d").');
    return crypto.subtle.importKey('jwk', clean, importAlg, false, [usage]);
  }
  const pem = parsePem(t);
  if (!pem) throw new Error('Unrecognised key format. Paste a PEM block (-----BEGIN ...-----) or a JWK JSON object.');
  let format: 'pkcs8' | 'spki';
  let data: Uint8Array;
  switch (pem.label) {
    case 'PRIVATE KEY':
      format = 'pkcs8';
      data = pem.der;
      break;
    case 'RSA PRIVATE KEY':
      format = 'pkcs8';
      data = pkcs1PrivToPkcs8(pem.der);
      break;
    case 'EC PRIVATE KEY':
      format = 'pkcs8';
      data = sec1ToPkcs8(pem.der);
      break;
    case 'PUBLIC KEY':
      format = 'spki';
      data = pem.der;
      break;
    case 'RSA PUBLIC KEY':
      format = 'spki';
      data = pkcs1PubToSpki(pem.der);
      break;
    case 'CERTIFICATE':
      format = 'spki';
      data = certToSpki(pem.der);
      break;
    case 'ENCRYPTED PRIVATE KEY':
      throw new Error('Encrypted private keys are not supported. Decrypt it first (openssl pkcs8 -in key.pem -nocrypt).');
    default:
      throw new Error(`Unsupported PEM type "${pem.label}".`);
  }
  if (usage === 'sign' && format === 'spki') throw new Error('This is a public key. Signing needs the private key.');
  if (usage === 'verify' && format === 'pkcs8') {
    // Derive the public key from the private key via JWK export.
    const priv = await crypto.subtle.importKey('pkcs8', data as BufferSource, importAlg, true, ['sign']);
    const jwk: any = await crypto.subtle.exportKey('jwk', priv);
    for (const k of ['d', 'p', 'q', 'dp', 'dq', 'qi']) delete jwk[k];
    delete jwk.key_ops;
    return crypto.subtle.importKey('jwk', jwk, importAlg, false, ['verify']);
  }
  try {
    return await crypto.subtle.importKey(format, data as BufferSource, importAlg, false, [usage]);
  } catch (e: any) {
    throw new Error(`The key does not match ${alg} (${e?.message || 'import failed'}). Check the algorithm and key type.`);
  }
}

export async function hmacKey(alg: JwtAlg, secret: Uint8Array, usage: 'sign' | 'verify') {
  if (!secret.length) throw new Error('Enter the secret.');
  return crypto.subtle.importKey('raw', secret as BufferSource, algParams(alg).importAlg, false, [usage]);
}

export async function signBytes(alg: JwtAlg, key: CryptoKey, data: Uint8Array) {
  return new Uint8Array(await crypto.subtle.sign(algParams(alg).signAlg, key, data as BufferSource));
}
export async function verifyBytes(alg: JwtAlg, key: CryptoKey, sig: Uint8Array, data: Uint8Array) {
  return crypto.subtle.verify(algParams(alg).signAlg, key, sig as BufferSource, data as BufferSource);
}

export async function generateKeyPair(alg: JwtAlg): Promise<{ privatePem: string; publicPem: string; publicJwk: JsonWebKey }> {
  const { importAlg } = algParams(alg);
  let genAlg: any = importAlg;
  if (alg.startsWith('RS') || alg.startsWith('PS')) genAlg = { ...importAlg, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) };
  const pair = (await crypto.subtle.generateKey(genAlg, true, ['sign', 'verify'])) as CryptoKeyPair;
  const [pk8, spki, jwk] = await Promise.all([
    crypto.subtle.exportKey('pkcs8', pair.privateKey),
    crypto.subtle.exportKey('spki', pair.publicKey),
    crypto.subtle.exportKey('jwk', pair.publicKey),
  ]);
  return { privatePem: toPem(pk8, 'PRIVATE KEY'), publicPem: toPem(spki, 'PUBLIC KEY'), publicJwk: jwk };
}

export async function ed25519Supported(): Promise<boolean> {
  try {
    await crypto.subtle.generateKey({ name: 'Ed25519' } as any, false, ['sign', 'verify']);
    return true;
  } catch {
    return false;
  }
}

export { utf8 };
