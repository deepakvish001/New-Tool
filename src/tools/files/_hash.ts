/** Streaming hashes for Blobs of any size (reads in chunks, never loads the whole file). */
import { sha256 } from '@noble/hashes/sha2.js';
import { sha1, md5 } from '@noble/hashes/legacy.js';

export const CHUNK = 8 * 1024 * 1024;
export const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');

/** Read a Blob chunk by chunk. */
export async function eachChunk(b: Blob, fn: (chunk: Uint8Array, offset: number) => void | Promise<void>, signal?: AbortSignal, chunkSize = CHUNK) {
  for (let off = 0; off < b.size; off += chunkSize) {
    if (signal?.aborted) throw new Error('Cancelled');
    const chunk = new Uint8Array(await b.slice(off, Math.min(b.size, off + chunkSize)).arrayBuffer());
    await fn(chunk, off);
  }
}

/** SHA-256 hex of a Blob. Uses Web Crypto for small files and an incremental hash for large ones. */
export async function sha256Hex(b: Blob, onProgress?: (fraction: number) => void, signal?: AbortSignal): Promise<string> {
  if (b.size <= 64 * 1024 * 1024) {
    const d = await crypto.subtle.digest('SHA-256', await b.arrayBuffer());
    onProgress?.(1);
    return hex(new Uint8Array(d));
  }
  const h = sha256.create();
  await eachChunk(b, (c, off) => {
    h.update(c);
    onProgress?.((off + c.length) / b.size);
  }, signal);
  return hex(h.digest());
}

/** MD5, SHA-1 and SHA-256 together in one pass. */
export async function multiHash(b: Blob, onProgress?: (fraction: number) => void, signal?: AbortSignal) {
  const a = md5.create();
  const s1 = sha1.create();
  const s2 = sha256.create();
  await eachChunk(b, (c, off) => {
    a.update(c);
    s1.update(c);
    s2.update(c);
    onProgress?.((off + c.length) / Math.max(1, b.size));
  }, signal);
  return { md5: hex(a.digest()), sha1: hex(s1.digest()), sha256: hex(s2.digest()) };
}
