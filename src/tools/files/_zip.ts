/**
 * Streaming ZIP reader and writer that work on Blobs/Files of any size.
 * - Reader: reads only the central directory (via File.slice), extracts entries on demand with
 *   DecompressionStream('deflate-raw'); supports ZIP64, UTF-8 and CP437 names, prefixed archives (SFX/CRX).
 * - Writer: builds the archive as a Blob from parts (stored files are referenced, not copied),
 *   streams compression with CompressionStream, computes CRC-32 incrementally, adds ZIP64 records when needed.
 */

// ---------------------------------------------------------------------------
// CRC-32
// ---------------------------------------------------------------------------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256 * 8);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  for (let n = 0; n < 256; n++) for (let k = 1; k < 8; k++) t[k * 256 + n] = (t[(k - 1) * 256 + n] >>> 8) ^ t[t[(k - 1) * 256 + n] & 0xff];
  return t;
})();

/** Update a running CRC-32 (start with 0). Slicing-by-8 for speed. */
export function crc32(chunk: Uint8Array, crc = 0): number {
  let c = ~crc >>> 0;
  let i = 0;
  const n = chunk.length;
  const T = CRC_TABLE;
  while (i + 8 <= n) {
    c ^= chunk[i] | (chunk[i + 1] << 8) | (chunk[i + 2] << 16) | (chunk[i + 3] << 24);
    c =
      T[1792 + (c & 0xff)] ^
      T[1536 + ((c >>> 8) & 0xff)] ^
      T[1280 + ((c >>> 16) & 0xff)] ^
      T[1024 + (c >>> 24)] ^
      T[768 + chunk[i + 4]] ^
      T[512 + chunk[i + 5]] ^
      T[256 + chunk[i + 6]] ^
      T[chunk[i + 7]];
    i += 8;
  }
  while (i < n) c = T[(c ^ chunk[i++]) & 0xff] ^ (c >>> 8);
  return ~c >>> 0;
}

// ---------------------------------------------------------------------------
// Reader
// ---------------------------------------------------------------------------
export interface ZipEntry {
  name: string;
  dir: boolean;
  method: number;
  compSize: number;
  size: number;
  crc: number;
  offset: number;
  encrypted: boolean;
  modified: Date | null;
  comment: string;
  index: number;
}

export interface ZipDirectory {
  entries: ZipEntry[];
  comment: string;
  zip64: boolean;
  prefix: number;
}

const CP437 =
  'ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■ ';
function decodeCp437(b: Uint8Array): string {
  let s = '';
  for (const x of b) s += x < 128 ? String.fromCharCode(x) : CP437[x - 128];
  return s;
}
const utf8 = new TextDecoder('utf-8', { fatal: false });
const utf8Strict = new TextDecoder('utf-8', { fatal: true });

function dosDate(time: number, date: number): Date | null {
  if (!date) return null;
  const d = new Date(1980 + (date >> 9), ((date >> 5) & 15) - 1, date & 31, time >> 11, (time >> 5) & 63, (time & 31) * 2);
  return isNaN(d.getTime()) ? null : d;
}

export const METHODS: Record<number, string> = { 0: 'Stored', 8: 'Deflate', 9: 'Deflate64', 12: 'BZIP2', 14: 'LZMA', 93: 'Zstandard', 95: 'XZ', 98: 'PPMd', 99: 'AES encrypted' };

export class ZipError extends Error {}

export async function readZip(file: Blob): Promise<ZipDirectory> {
  const tailLen = Math.min(file.size, 65535 + 22 + 20);
  const tailStart = file.size - tailLen;
  const tail = new Uint8Array(await file.slice(tailStart).arrayBuffer());
  const dv = new DataView(tail.buffer);
  let eocd = -1;
  for (let i = tail.length - 22; i >= 0; i--)
    if (dv.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  if (eocd < 0) throw new ZipError('This is not a ZIP archive (or it is damaged): the end-of-archive record was not found.');
  let count = dv.getUint16(eocd + 10, true);
  let cdSize = dv.getUint32(eocd + 12, true);
  let cdOffset = dv.getUint32(eocd + 16, true);
  const commentLen = dv.getUint16(eocd + 20, true);
  const comment = utf8.decode(tail.subarray(eocd + 22, eocd + 22 + commentLen));
  let zip64 = false;
  const eocdAbs = tailStart + eocd;
  let cdEndExpected = eocdAbs;
  // ZIP64 locator sits 20 bytes before the EOCD.
  if (eocd >= 20 && dv.getUint32(eocd - 20, true) === 0x07064b50) {
    const z64Off = Number(dv.getBigUint64(eocd - 12, true));
    const locAbs = eocdAbs - 20;
    const rec = new DataView(await file.slice(z64Off, z64Off + 56).arrayBuffer());
    let base = z64Off;
    let r = rec;
    if (rec.byteLength < 56 || rec.getUint32(0, true) !== 0x06064b50) {
      // Prefixed archive: search backwards from the locator.
      const probe = new Uint8Array(await file.slice(Math.max(0, locAbs - 56 - 4096), locAbs).arrayBuffer());
      const pdv = new DataView(probe.buffer);
      let found = -1;
      for (let i = probe.length - 56; i >= 0; i--) if (pdv.getUint32(i, true) === 0x06064b50) { found = i; break; }
      if (found < 0) throw new ZipError('Damaged ZIP64 archive.');
      base = Math.max(0, locAbs - 56 - 4096) + found;
      r = new DataView(probe.buffer, found, 56);
    }
    zip64 = true;
    count = Number(r.getBigUint64(32, true));
    cdSize = Number(r.getBigUint64(40, true));
    cdOffset = Number(r.getBigUint64(48, true));
    cdEndExpected = base;
  }
  // Handle data prepended to the archive (self-extractors, CRX headers).
  const prefix = cdEndExpected - (cdOffset + cdSize);
  if (prefix < 0) throw new ZipError('The archive is truncated or damaged (central directory out of range).');
  const cd = new Uint8Array(await file.slice(cdOffset + prefix, cdOffset + prefix + cdSize).arrayBuffer());
  const cv = new DataView(cd.buffer);
  const entries: ZipEntry[] = [];
  let p = 0;
  for (let i = 0; i < count && p + 46 <= cd.length; i++) {
    if (cv.getUint32(p, true) !== 0x02014b50) throw new ZipError('The archive’s file list is damaged.');
    const flags = cv.getUint16(p + 8, true);
    const method = cv.getUint16(p + 10, true);
    const time = cv.getUint16(p + 12, true);
    const date = cv.getUint16(p + 14, true);
    const crc = cv.getUint32(p + 16, true);
    let compSize = cv.getUint32(p + 20, true);
    let size = cv.getUint32(p + 24, true);
    const nLen = cv.getUint16(p + 28, true);
    const xLen = cv.getUint16(p + 30, true);
    const cLen = cv.getUint16(p + 32, true);
    let offset = cv.getUint32(p + 42, true);
    const nameBytes = cd.subarray(p + 46, p + 46 + nLen);
    let name: string;
    if (flags & 0x800) name = utf8.decode(nameBytes);
    else {
      try {
        name = utf8Strict.decode(nameBytes);
        if (/[\u0080-\u009f]/.test(name)) name = decodeCp437(nameBytes);
      } catch {
        name = decodeCp437(nameBytes);
      }
    }
    let modified = dosDate(time, date);
    // Extra fields
    let x = p + 46 + nLen;
    const xEnd = x + xLen;
    while (x + 4 <= xEnd) {
      const id = cv.getUint16(x, true);
      const sz = cv.getUint16(x + 2, true);
      let q = x + 4;
      if (id === 0x0001) {
        if (size === 0xffffffff && q + 8 <= x + 4 + sz) {
          size = Number(cv.getBigUint64(q, true));
          q += 8;
        }
        if (compSize === 0xffffffff && q + 8 <= x + 4 + sz) {
          compSize = Number(cv.getBigUint64(q, true));
          q += 8;
        }
        if (offset === 0xffffffff && q + 8 <= x + 4 + sz) offset = Number(cv.getBigUint64(q, true));
      } else if (id === 0x7075 && sz > 5) {
        name = utf8.decode(cd.subarray(x + 9, x + 4 + sz));
      } else if (id === 0x5455 && sz >= 5 && cd[x + 4] & 1) {
        modified = new Date(cv.getUint32(x + 5, true) * 1000);
      }
      x += 4 + sz;
    }
    const entryComment = utf8.decode(cd.subarray(xEnd, xEnd + cLen));
    entries.push({
      name: name.replace(/\\/g, '/'),
      dir: name.endsWith('/') || name.endsWith('\\'),
      method,
      compSize,
      size,
      crc,
      offset: offset + prefix,
      encrypted: !!(flags & 1),
      modified,
      comment: entryComment,
      index: i,
    });
    p = xEnd + cLen;
  }
  return { entries, comment, zip64, prefix };
}

function crcTransform(expected: number, onBytes?: (n: number) => void) {
  let crc = 0;
  return new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, ctl) {
      crc = crc32(chunk, crc);
      onBytes?.(chunk.length);
      ctl.enqueue(chunk);
    },
    flush() {
      if (crc !== expected >>> 0) throw new ZipError('CRC mismatch: this file in the archive is corrupted.');
    },
  });
}

/** Stream the uncompressed content of an entry. */
export async function entryStream(file: Blob, e: ZipEntry, onBytes?: (n: number) => void): Promise<ReadableStream<Uint8Array>> {
  if (e.dir) throw new ZipError('That is a folder.');
  if (e.encrypted) throw new ZipError(`"${e.name}" is password-protected; encrypted ZIP entries are not supported.`);
  if (e.method !== 0 && e.method !== 8) throw new ZipError(`"${e.name}" uses ${METHODS[e.method] ?? `method ${e.method}`} compression, which browsers cannot decompress.`);
  const lh = new DataView(await file.slice(e.offset, e.offset + 30).arrayBuffer());
  if (lh.byteLength < 30 || lh.getUint32(0, true) !== 0x04034b50) throw new ZipError(`Damaged entry "${e.name}" (bad local header).`);
  const start = e.offset + 30 + lh.getUint16(26, true) + lh.getUint16(28, true);
  let s = file.slice(start, start + e.compSize).stream() as ReadableStream<Uint8Array>;
  if (e.method === 8) s = s.pipeThrough(new DecompressionStream('deflate-raw') as unknown as ReadableWritablePair<Uint8Array, Uint8Array>);
  return s.pipeThrough(crcTransform(e.crc, onBytes));
}

export async function entryBlob(file: Blob, e: ZipEntry, onBytes?: (n: number) => void, type = ''): Promise<Blob> {
  const s = await entryStream(file, e, onBytes);
  const b = await new Response(s).blob();
  return type ? new Blob([b], { type }) : b;
}

/** Read up to `max` bytes of an entry (for previews). */
export async function entryHead(file: Blob, e: ZipEntry, max: number): Promise<Uint8Array> {
  const s = await entryStream(file, { ...e, crc: e.crc }, undefined);
  const reader = s.getReader();
  const parts: Uint8Array[] = [];
  let got = 0;
  try {
    while (got < max) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
      got += value.length;
    }
  } catch (err) {
    if (got === 0) throw err;
  } finally {
    reader.cancel().catch(() => {});
  }
  const out = new Uint8Array(Math.min(got, max));
  let o = 0;
  for (const p of parts) {
    if (o >= out.length) break;
    out.set(p.subarray(0, out.length - o), o);
    o += p.length;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Writer
// ---------------------------------------------------------------------------
export interface ZipInput {
  name: string;
  data: Blob | null; // null for an empty directory
  modified?: number | Date;
}

const STORE_EXT = /\.(zip|gz|tgz|bz2|xz|7z|rar|zst|jpg|jpeg|png|gif|webp|avif|heic|mp3|mp4|m4a|m4v|mov|mkv|webm|ogg|opus|flac|aac|woff2?|docx|xlsx|pptx|odt|ods|epub|jar|apk|pdf)$/i;

export interface ZipOptions {
  /** 'store' never compresses, 'deflate' always tries, 'smart' skips already-compressed formats. */
  compression?: 'store' | 'deflate' | 'smart';
  comment?: string;
  onProgress?: (done: number, total: number, name: string) => void;
  signal?: AbortSignal;
}

function dosTime(d: Date) {
  const y = Math.max(1980, d.getFullYear());
  return {
    time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
    date: ((y - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
  };
}

async function streamCrc(blob: Blob, onBytes: (n: number) => void, signal?: AbortSignal): Promise<number> {
  let crc = 0;
  const reader = (blob.stream() as ReadableStream<Uint8Array>).getReader();
  for (;;) {
    if (signal?.aborted) throw new Error('Cancelled');
    const { done, value } = await reader.read();
    if (done) break;
    crc = crc32(value, crc);
    onBytes(value.length);
  }
  return crc;
}

async function deflate(blob: Blob, onBytes: (n: number) => void, signal?: AbortSignal): Promise<{ crc: number; data: Blob }> {
  let crc = 0;
  const tap = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, ctl) {
      if (signal?.aborted) throw new Error('Cancelled');
      crc = crc32(chunk, crc);
      onBytes(chunk.length);
      ctl.enqueue(chunk);
    },
  });
  const comp = (blob.stream() as ReadableStream<Uint8Array>).pipeThrough(tap).pipeThrough(new CompressionStream('deflate-raw') as unknown as ReadableWritablePair<Uint8Array, Uint8Array>);
  const data = await new Response(comp).blob();
  return { crc, data };
}

export async function createZip(inputs: ZipInput[], o: ZipOptions = {}): Promise<Blob> {
  const enc = new TextEncoder();
  const parts: BlobPart[] = [];
  const central: Uint8Array<ArrayBuffer>[] = [];
  let offset = 0;
  const total = inputs.reduce((s, f) => s + (f.data?.size ?? 0), 0);
  let done = 0;
  const mode = o.compression ?? 'smart';
  const used = new Set<string>();
  for (const f of inputs) {
    if (o.signal?.aborted) throw new Error('Cancelled');
    let name = f.name.replace(/\\/g, '/').replace(/^\/+/, '');
    if (!f.data && !name.endsWith('/')) name += '/';
    let base = name;
    let k = 2;
    while (used.has(name)) name = base.replace(/(\.[^./]*)?$/, (ext) => ` (${k++})${ext}`);
    base = name;
    used.add(name);
    const nameBytes = enc.encode(name);
    const mtime = f.modified instanceof Date ? f.modified : new Date(f.modified ?? Date.now());
    const dt = dosTime(mtime);
    let method = 0;
    let crc = 0;
    let body: Blob = f.data ?? new Blob([]);
    const size = f.data?.size ?? 0;
    const onBytes = (n: number) => {
      done += n;
      o.onProgress?.(done, total, name);
    };
    if (f.data && size > 0) {
      const tryDeflate = mode === 'deflate' || (mode === 'smart' && !STORE_EXT.test(name));
      if (tryDeflate) {
        const before = done;
        const r = await deflate(f.data, onBytes, o.signal);
        crc = r.crc;
        if (r.data.size < size) {
          method = 8;
          body = r.data;
        }
        done = before + size;
      } else crc = await streamCrc(f.data, onBytes, o.signal);
    }
    const compSize = body.size;
    const needZip64 = size >= 0xffffffff || compSize >= 0xffffffff || offset >= 0xffffffff;
    // Local header
    const localExtra = needZip64 ? 20 : 0;
    const lh = new Uint8Array(30 + nameBytes.length + localExtra);
    const lv = new DataView(lh.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, needZip64 ? 45 : 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, method, true);
    lv.setUint16(10, dt.time, true);
    lv.setUint16(12, dt.date, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, needZip64 ? 0xffffffff : compSize, true);
    lv.setUint32(22, needZip64 ? 0xffffffff : size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, localExtra, true);
    lh.set(nameBytes, 30);
    if (needZip64) {
      const e = 30 + nameBytes.length;
      lv.setUint16(e, 0x0001, true);
      lv.setUint16(e + 2, 16, true);
      lv.setBigUint64(e + 4, BigInt(size), true);
      lv.setBigUint64(e + 12, BigInt(compSize), true);
    }
    parts.push(lh, body);
    // Central directory entry
    const cExtra = needZip64 ? 28 : 0;
    const ch = new Uint8Array(46 + nameBytes.length + cExtra);
    const cv = new DataView(ch.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, (3 << 8) | 45, true); // made by: Unix, spec 4.5
    cv.setUint16(6, needZip64 ? 45 : 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, method, true);
    cv.setUint16(12, dt.time, true);
    cv.setUint16(14, dt.date, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, needZip64 ? 0xffffffff : compSize, true);
    cv.setUint32(24, needZip64 ? 0xffffffff : size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, cExtra, true);
    cv.setUint32(38, f.data ? (0o100644 << 16) >>> 0 : ((0o40755 << 16) | 0x10) >>> 0, true);
    cv.setUint32(42, needZip64 ? 0xffffffff : offset, true);
    ch.set(nameBytes, 46);
    if (needZip64) {
      const e = 46 + nameBytes.length;
      cv.setUint16(e, 0x0001, true);
      cv.setUint16(e + 2, 24, true);
      cv.setBigUint64(e + 4, BigInt(size), true);
      cv.setBigUint64(e + 12, BigInt(compSize), true);
      cv.setBigUint64(e + 20, BigInt(offset), true);
    }
    central.push(ch);
    offset += lh.length + compSize;
  }
  const cdStart = offset;
  const cdSize = central.reduce((s, c) => s + c.length, 0);
  parts.push(...central);
  const commentBytes = enc.encode(o.comment ?? '').slice(0, 65535);
  const n = inputs.length;
  const needZip64 = n >= 0xffff || cdStart >= 0xffffffff || cdSize >= 0xffffffff;
  if (needZip64) {
    const z = new Uint8Array(56 + 20);
    const zv = new DataView(z.buffer);
    zv.setUint32(0, 0x06064b50, true);
    zv.setBigUint64(4, 44n, true);
    zv.setUint16(12, 45, true);
    zv.setUint16(14, 45, true);
    zv.setBigUint64(24, BigInt(n), true);
    zv.setBigUint64(32, BigInt(n), true);
    zv.setBigUint64(40, BigInt(cdSize), true);
    zv.setBigUint64(48, BigInt(cdStart), true);
    zv.setUint32(56, 0x07064b50, true);
    zv.setBigUint64(64, BigInt(cdStart + cdSize), true);
    zv.setUint32(72, 1, true);
    parts.push(z);
  }
  const eo = new Uint8Array(22 + commentBytes.length);
  const ev = new DataView(eo.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, needZip64 ? 0xffff : n, true);
  ev.setUint16(10, needZip64 ? 0xffff : n, true);
  ev.setUint32(12, needZip64 ? 0xffffffff : cdSize, true);
  ev.setUint32(16, needZip64 ? 0xffffffff : cdStart, true);
  ev.setUint16(20, commentBytes.length, true);
  eo.set(commentBytes, 22);
  parts.push(eo);
  return new Blob(parts, { type: 'application/zip' });
}
