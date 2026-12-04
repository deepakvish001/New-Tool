/**
 * Crypto helpers for the security tools. Everything uses the Web Crypto API and crypto.getRandomValues.
 *
 * ToolNest encrypted format ("TNENC", version 1) — used by Encrypt/Decrypt File, Encrypt/Decrypt Text and Steganography:
 *
 *   offset  size  field
 *   0       5     magic "TNENC" (ASCII)
 *   5       1     format version = 1
 *   6       1     KDF id: 1 = PBKDF2-HMAC-SHA256
 *   7       4     PBKDF2 iterations (uint32, big-endian), default 600,000 (minimum accepted 310,000 when encrypting)
 *   11      1     salt length S (16)
 *   12      S     random salt
 *   12+S    1     cipher id: 1 = AES-256-GCM, chunked (STREAM construction)
 *   13+S    4     chunk size in bytes (uint32, big-endian), default 1 MiB
 *   17+S    7     random nonce prefix
 *   24+S    …     chunks: each is AES-GCM(ciphertext ‖ 16-byte tag) of up to chunk-size plaintext bytes
 *
 * Chunk i uses the 12-byte IV  nonce prefix (7) ‖ i as uint32 big-endian (4) ‖ last-chunk flag (1: 0x00 or 0x01),
 * and the whole header as additional authenticated data. Every chunk except the last holds exactly chunk-size
 * plaintext bytes; an empty input produces one empty final chunk. This detects tampering, truncation and reordering.
 * The 256-bit key is derived from the password (UTF-8) with PBKDF2-HMAC-SHA256 over the salt.
 */

export const MAGIC = 'TNENC';
export const DEFAULT_ITERATIONS = 600_000;
export const MIN_ITERATIONS = 310_000;
const MAX_ITERATIONS = 10_000_000;
export const DEFAULT_CHUNK = 1 << 20;
const TAG = 16;

// ---------------------------------------------------------------------------
// Random
// ---------------------------------------------------------------------------
export function randomBytes(n: number): Uint8Array {
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i += 65536) crypto.getRandomValues(out.subarray(i, Math.min(n, i + 65536)));
  return out;
}

/** Uniform random integer in [0, max) using rejection sampling (no modulo bias). */
export function randomInt(max: number): number {
  if (!(max > 0) || max > 2 ** 32) throw new Error('randomInt: bad range');
  const limit = Math.floor(2 ** 32 / max) * max;
  const buf = new Uint32Array(1);
  for (;;) {
    crypto.getRandomValues(buf);
    if (buf[0] < limit) return buf[0] % max;
  }
}

export function randomPick<T>(arr: ArrayLike<T>): T {
  return arr[randomInt(arr.length)];
}

/** Fisher–Yates shuffle with crypto randomness. */
export function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ---------------------------------------------------------------------------
// Encodings
// ---------------------------------------------------------------------------
export const enc = new TextEncoder();
export const dec = new TextDecoder();

export function toHex(b: ArrayBuffer | Uint8Array, upper = false): string {
  const s = Array.from(new Uint8Array(b as ArrayBuffer), (x) => x.toString(16).padStart(2, '0')).join('');
  return upper ? s.toUpperCase() : s;
}
export function fromHex(s: string): Uint8Array {
  const t = s.replace(/[\s:]/g, '').replace(/^0x/i, '');
  if (t.length % 2 || /[^0-9a-f]/i.test(t)) throw new Error('Invalid hex string');
  const out = new Uint8Array(t.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(t.substr(i * 2, 2), 16);
  return out;
}

export function toBase64(b: Uint8Array | ArrayBuffer, urlSafe = false, pad = true): string {
  const bytes = new Uint8Array(b as ArrayBuffer);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  let s = btoa(bin);
  if (urlSafe) s = s.replace(/\+/g, '-').replace(/\//g, '_');
  if (!pad) s = s.replace(/=+$/, '');
  return s;
}
export function fromBase64(s: string): Uint8Array {
  let t = s.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  if (/[^A-Za-z0-9+/=]/.test(t)) throw new Error('Not valid Base64 text');
  t = t.replace(/=+$/, '');
  while (t.length % 4) t += '=';
  const bin = atob(t);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function toBase32(b: Uint8Array, pad = false): string {
  let bits = 0;
  let value = 0;
  let out = '';
  for (const byte of b) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += B32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  if (pad) while (out.length % 8) out += '=';
  return out;
}
export function fromBase32(s: string): Uint8Array {
  const t = s.toUpperCase().replace(/[\s=-]/g, '');
  if (!t) throw new Error('The secret is empty.');
  const out: number[] = [];
  let bits = 0;
  let value = 0;
  for (const ch of t) {
    const v = B32.indexOf(ch);
    if (v < 0) throw new Error(`"${ch}" is not a Base32 character (A–Z, 2–7).`);
    value = (value << 5) | v;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

/** Wrap base64 in PEM armor. */
export function pem(label: string, der: ArrayBuffer | Uint8Array): string {
  const b64 = toBase64(der);
  return `-----BEGIN ${label}-----\n${b64.match(/.{1,64}/g)!.join('\n')}\n-----END ${label}-----\n`;
}

// ---------------------------------------------------------------------------
// Encryption format
// ---------------------------------------------------------------------------
export interface Header {
  version: number;
  iterations: number;
  salt: Uint8Array;
  chunkSize: number;
  prefix: Uint8Array;
  bytes: Uint8Array;
  length: number;
}

function buildHeader(iterations: number, salt: Uint8Array, chunkSize: number, prefix: Uint8Array): Uint8Array {
  const h = new Uint8Array(24 + salt.length);
  h.set(enc.encode(MAGIC), 0);
  h[5] = 1;
  h[6] = 1;
  new DataView(h.buffer).setUint32(7, iterations);
  h[11] = salt.length;
  h.set(salt, 12);
  h[12 + salt.length] = 1;
  new DataView(h.buffer).setUint32(13 + salt.length, chunkSize);
  h.set(prefix, 17 + salt.length);
  return h;
}

export class FormatError extends Error {}
export class WrongPasswordError extends Error {}

export function parseHeader(b: Uint8Array): Header {
  if (b.length < 12 || dec.decode(b.subarray(0, 5)) !== MAGIC)
    throw new FormatError('This is not a ToolNest-encrypted file or text (the "TNENC" header is missing). It may have been encrypted with another tool, or copied incompletely.');
  const version = b[5];
  if (version !== 1) throw new FormatError(`Unsupported format version ${version}. Try a newer version of this tool.`);
  if (b[6] !== 1) throw new FormatError('Unsupported key-derivation method in header.');
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const iterations = dv.getUint32(7);
  const sl = b[11];
  if (b.length < 24 + sl) throw new FormatError('The encrypted data is truncated (header incomplete).');
  if (iterations < 1 || iterations > MAX_ITERATIONS) throw new FormatError('Invalid iteration count in header.');
  if (sl < 8 || sl > 64) throw new FormatError('Invalid salt length in header.');
  if (b[12 + sl] !== 1) throw new FormatError('Unsupported cipher in header.');
  const chunkSize = dv.getUint32(13 + sl);
  if (chunkSize < 16 || chunkSize > 64 * 1024 * 1024) throw new FormatError('Invalid chunk size in header.');
  return {
    version,
    iterations,
    salt: b.slice(12, 12 + sl),
    chunkSize,
    prefix: b.slice(17 + sl, 24 + sl),
    bytes: b.slice(0, 24 + sl),
    length: 24 + sl,
  };
}

export async function deriveKey(password: string, salt: Uint8Array, iterations: number): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

function chunkIv(prefix: Uint8Array, index: number, last: boolean): Uint8Array {
  const iv = new Uint8Array(12);
  iv.set(prefix, 0);
  new DataView(iv.buffer).setUint32(7, index);
  iv[11] = last ? 1 : 0;
  return iv;
}

export type Progress = (fraction: number, label?: string) => void;

/** Encrypt a Blob (any size) into the TNENC format. Output is a Blob assembled from encrypted chunks. */
export async function encryptBlob(
  data: Blob,
  password: string,
  o: { iterations?: number; chunkSize?: number; onProgress?: Progress; signal?: AbortSignal } = {},
): Promise<Blob> {
  if (!password) throw new Error('Enter a password.');
  const iterations = Math.max(MIN_ITERATIONS, o.iterations ?? DEFAULT_ITERATIONS);
  const chunkSize = o.chunkSize ?? DEFAULT_CHUNK;
  const salt = randomBytes(16);
  const prefix = randomBytes(7);
  const header = buildHeader(iterations, salt, chunkSize, prefix);
  o.onProgress?.(0, 'Deriving key from password…');
  const key = await deriveKey(password, salt, iterations);
  const parts: BlobPart[] = [header as BlobPart];
  const n = Math.max(1, Math.ceil(data.size / chunkSize));
  for (let i = 0; i < n; i++) {
    if (o.signal?.aborted) throw new Error('Cancelled');
    const plain = new Uint8Array(await data.slice(i * chunkSize, Math.min(data.size, (i + 1) * chunkSize)).arrayBuffer());
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: chunkIv(prefix, i, i === n - 1) as BufferSource, additionalData: header as BufferSource }, key, plain);
    parts.push(ct);
    o.onProgress?.((i + 1) / n, `Encrypting… ${Math.round(((i + 1) / n) * 100)}%`);
  }
  return new Blob(parts, { type: 'application/octet-stream' });
}

/** Decrypt a TNENC Blob. Throws WrongPasswordError for a wrong password and FormatError for non-TNENC input. */
export async function decryptBlob(data: Blob, password: string, o: { onProgress?: Progress; signal?: AbortSignal } = {}): Promise<Blob> {
  if (!password) throw new Error('Enter the password.');
  const head = new Uint8Array(await data.slice(0, 24 + 64).arrayBuffer());
  const hd = parseHeader(head);
  const body = data.size - hd.length;
  const cs = hd.chunkSize + TAG;
  if (body < TAG) throw new FormatError('The encrypted data is truncated (no encrypted content).');
  o.onProgress?.(0, 'Deriving key from password…');
  const key = await deriveKey(password, hd.salt, hd.iterations);
  const n = Math.ceil(body / cs);
  const parts: BlobPart[] = [];
  for (let i = 0; i < n; i++) {
    if (o.signal?.aborted) throw new Error('Cancelled');
    const start = hd.length + i * cs;
    const chunk = new Uint8Array(await data.slice(start, Math.min(data.size, start + cs)).arrayBuffer());
    if (chunk.length < TAG) throw new FormatError('The encrypted data is truncated.');
    try {
      const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: chunkIv(hd.prefix, i, i === n - 1) as BufferSource, additionalData: hd.bytes as BufferSource }, key, chunk);
      parts.push(pt);
    } catch {
      if (i === 0) throw new WrongPasswordError('Wrong password — or the data was modified. Check the password (it is case-sensitive) and try again.');
      throw new FormatError(`The encrypted data is corrupted, truncated or was tampered with (block ${i + 1} of ${n} failed its integrity check).`);
    }
    o.onProgress?.((i + 1) / n, `Decrypting… ${Math.round(((i + 1) / n) * 100)}%`);
  }
  return new Blob(parts);
}

export async function encryptBytes(data: Uint8Array, password: string, iterations?: number): Promise<Uint8Array> {
  const b = await encryptBlob(new Blob([data as BlobPart]), password, { iterations });
  return new Uint8Array(await b.arrayBuffer());
}
export async function decryptBytes(data: Uint8Array, password: string): Promise<Uint8Array> {
  const b = await decryptBlob(new Blob([data as BlobPart]), password);
  return new Uint8Array(await b.arrayBuffer());
}

/** Rough password strength in bits (charset × length), for quick warnings. */
export function roughEntropy(pw: string): number {
  let pool = 0;
  if (/[a-z]/.test(pw)) pool += 26;
  if (/[A-Z]/.test(pw)) pool += 26;
  if (/[0-9]/.test(pw)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(pw)) pool += 33;
  return pool ? Math.round([...pw].length * Math.log2(pool)) : 0;
}
