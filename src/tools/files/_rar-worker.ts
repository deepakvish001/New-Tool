/** Unpacks archives with libarchive, away from the page, so that the page stays usable. */
import libarchive from 'libarchive.js/src/webworker/wasm-gen/libarchive.js';
import wasmUrl from 'libarchive.js/dist/libarchive.wasm?url';
import { isRar, readRar, RarPasswordError, type RarInfo } from './_rar-core';

declare const self: { postMessage(m: any): void; onmessage: ((e: MessageEvent) => void) | null };

export interface Item {
  /** Place in the archive. */
  i: number;
  path: string;
  dir: boolean;
  size: number;
  mtime: number | null;
  link?: boolean;
  copyOf?: string;
  /** Number of the entry that has the content of this one. */
  from?: number;
  locked?: boolean;
  cannot?: 'old' | 'solid';
}
export interface Listing {
  items: Item[];
  format: string;
  rar: Omit<RarInfo, 'entries'> | null;
  /** The list may not be complete: what the library said. */
  broken: string;
  locked: boolean;
}

const CHUNK = 8 << 20;
const MAX_ITEMS = 200_000;

let lib: any = null;
let f: any = null;
let ptr = 0;
let len = 0;
let password: string | null = null;
/** The archive before a password was used. */
let source: Blob[] = [];
let dateAt = -1;
/** Where the library keeps the address of the name that a hard link points to. */
let linkAt = -1;
/** An unlocked RAR 5 has no checksums any more: they depended on the password. */
let check = true;

async function start() {
  if (lib) return;
  const wasmBinary = await (await fetch(wasmUrl)).arrayBuffer();
  lib = await libarchive({ wasmBinary, print() {}, printErr() {} });
  f = {
    open: lib.cwrap('archive_open', 'number', ['number', 'number', 'string', 'string']),
    error: lib.cwrap('archive_error_string', 'string', ['number']),
    name8: lib.cwrap('archive_entry_pathname_utf8', 'string', ['number']),
  };
  // The library does not hand out the date (only its fraction) nor the target of a hard link. A small archive with a known
  // date and a known link shows where both are kept.
  const when = 1234567890;
  const target = 'a-known-name';
  const tar = new Uint8Array(3072);
  const header = (at: number, name: string, kind: string, link: string) => {
    const put = (s: string, o: number) => [...s].forEach((c, i) => (tar[at + o + i] = c.charCodeAt(0)));
    put(name, 0);
    put('0000644\0', 100);
    put('0000000\0', 108);
    put('0000000\0', 116);
    put('00000000000\0', 124);
    put(`${when.toString(8).padStart(11, '0')}\0`, 136);
    put('        ', 148);
    put(kind, 156);
    put(link, 157);
    put('ustar\x0000', 257);
    const sum = tar.subarray(at, at + 512).reduce((a, b) => a + b, 0);
    put(`${sum.toString(8).padStart(6, '0')}\0 `, 148);
  };
  header(0, target, '0', '');
  header(512, 'b', '1', target);
  const p = lib._malloc(tar.length);
  lib.HEAPU8.set(tar, p);
  const a = f.open(p, tar.length, null, 'en_US.UTF-8');
  let e = lib._get_next_entry(a);
  if (e) {
    const v = new DataView(lib.HEAPU8.buffer);
    for (let o = 0; o < 400; o += 8) {
      if (v.getInt32(e + o, true) === when && v.getInt32(e + o + 4, true) === 0) {
        dateAt = o;
        break;
      }
    }
    e = lib._get_next_entry(a);
    for (let o = 0; e && o < 900; o += 4) {
      const q = lib.HEAPU32[(e + o) >> 2];
      if (q > 1024 && q < lib.HEAPU8.length - 64 && textAt(q) === target) {
        linkAt = o;
        break;
      }
    }
  }
  lib._archive_close(a);
  lib._free(p);
}
/** The text that begins at a place in the memory of the library. */
const bytesAt = (q: number): Uint8Array => {
  const m: Uint8Array = lib.HEAPU8;
  let end = q;
  while (end < m.length && end < q + 8192 && m[end]) end++;
  return m.slice(q, end);
};
const strict = new TextDecoder('utf-8', { fatal: true });
const DOS = '\u00c7\u00fc\u00e9\u00e2\u00e4\u00e0\u00e5\u00e7\u00ea\u00eb\u00e8\u00ef\u00ee\u00ec\u00c4\u00c5\u00c9\u00e6\u00c6\u00f4\u00f6\u00f2\u00fb\u00f9\u00ff\u00d6\u00dc\u00a2\u00a3\u00a5\u20a7\u0192\u00e1\u00ed\u00f3\u00fa\u00f1\u00d1\u00aa\u00ba\u00bf\u2310\u00ac\u00bd\u00bc\u00a1\u00ab\u00bb\u2591\u2592\u2593\u2502\u2524\u2561\u2562\u2556\u2555\u2563\u2551\u2557\u255d\u255c\u255b\u2510\u2514\u2534\u252c\u251c\u2500\u253c\u255e\u255f\u255a\u2554\u2569\u2566\u2560\u2550\u256c\u2567\u2568\u2564\u2565\u2559\u2558\u2552\u2553\u256b\u256a\u2518\u250c\u2588\u2584\u258c\u2590\u2580\u03b1\u00df\u0393\u03c0\u03a3\u03c3\u00b5\u03c4\u03a6\u0398\u03a9\u03b4\u221e\u03c6\u03b5\u2229\u2261\u00b1\u2265\u2264\u2320\u2321\u00f7\u2248\u00b0\u2219\u00b7\u221a\u207f\u00b2\u25a0\u00a0';
/** Old archives keep names in the letters of the computer that made them. Then the letters of DOS are the best guess. */
function textAt(q: number): string {
  if (!q) return '';
  const b = bytesAt(q);
  try {
    return strict.decode(b);
  } catch {
    let s = '';
    for (const c of b) s += c < 128 ? String.fromCharCode(c) : DOS[c - 128];
    return s;
  }
}
const nameOf = (e: number): string => f.name8(e) || textAt(lib._archive_entry_pathname(e));

const noRoom = () => new Error('This archive needs more memory than the browser gives. Try it on a computer.');

/** Puts data into the memory of the library, piece by piece. */
async function fill(parts: (Blob | Uint8Array)[], from = 0) {
  if (ptr) lib._free(ptr);
  ptr = 0;
  const sizes = parts.map((p) => (p instanceof Blob ? p.size : p.length));
  len = sizes.reduce((a, b) => a + b, 0) - from;
  if (len > 1.9e9) throw noRoom();
  try {
    ptr = lib._malloc(len);
  } catch {
    ptr = 0;
  }
  if (!ptr) throw noRoom();
  let at = ptr;
  let skip = from;
  for (const p of parts) {
    if (p instanceof Blob) {
      for (let o = skip; o < p.size; o += CHUNK) {
        const b = new Uint8Array(await p.slice(o, o + CHUNK).arrayBuffer());
        lib.HEAPU8.set(b, at);
        at += b.length;
      }
    } else {
      lib.HEAPU8.set(p.subarray(skip), at);
      at += p.length - skip;
    }
    skip = 0;
  }
}

const archive = () => f.open(ptr, len, password, 'en_US.UTF-8');
const date = (e: number): number | null => {
  if (dateAt < 0) return null;
  const v = new DataView(lib.HEAPU8.buffer);
  const s = v.getUint32(e + dateAt, true) + v.getInt32(e + dateAt + 4, true) * 2 ** 32;
  return s > 0 && s < 5e9 ? s : null;
};

/** Where the archive begins inside a program that unpacks itself. */
async function offsetOf(b: Blob): Promise<number> {
  const head = new Uint8Array(await b.slice(0, 4 << 20).arrayBuffer());
  const program = (head[0] === 0x4d && head[1] === 0x5a) || (head[0] === 0x7f && head[1] === 0x45);
  if (!program) return 0;
  for (let i = 2; i < head.length - 8; i++) {
    if (head[i] === 0x52 && isRar(head, i)) return i;
    if (head[i] === 0x37 && head[i + 1] === 0x7a && head[i + 2] === 0xbc && head[i + 3] === 0xaf && head[i + 4] === 0x27 && head[i + 5] === 0x1c && head[i + 6] === 0) return i;
  }
  return 0;
}

// ---- One packed file without a list: .bz2, .xz, .lzma. The library only takes them inside an archive, so they get a ZIP around them. ----
function zipAround(data: Uint8Array, method: number, size: number, crc: number): Uint8Array[] {
  const head = (n: number, sig: number, at: number) => {
    const b = new Uint8Array(n);
    const v = new DataView(b.buffer);
    v.setUint32(0, sig, true);
    v.setUint16(at, 63, true);
    v.setUint16(at + (n === 46 ? 6 : 4), method, true);
    const o = n === 46 ? 16 : 14;
    v.setUint32(o, crc, true);
    v.setUint32(o + 4, data.length, true);
    v.setUint32(o + 8, size, true);
    v.setUint16(o + 12, 1, true);
    return b;
  };
  const name = new Uint8Array([0x78]);
  const end = new Uint8Array(22);
  const v = new DataView(end.buffer);
  v.setUint32(0, 0x06054b50, true);
  v.setUint16(8, 1, true);
  v.setUint16(10, 1, true);
  v.setUint32(12, 47, true);
  v.setUint32(16, 31 + data.length, true);
  return [head(30, 0x04034b50, 4), name, data, head(46, 0x02014b50, 4), name, end];
}

async function lonely(b: Uint8Array, kind: 'bz2' | 'xz' | 'lzma', tick: (n: number) => void): Promise<number | null> {
  const method = { bz2: 12, xz: 95, lzma: 14 }[kind];
  let data = b;
  if (kind === 'lzma') {
    data = new Uint8Array(b.length - 13 + 9);
    data.set([9, 4, 5, 0]);
    data.set(b.subarray(0, 5), 4);
    data.set(b.subarray(13), 9);
  }
  // The first round only finds out how long the content is.
  let size = 0xfffffff0;
  let crc = 0;
  for (let round = 0; round < 3; round++) {
    await fill(zipAround(data, method, size, crc));
    const a = archive();
    const e = lib._get_next_entry(a);
    if (!e) return null;
    let error = '';
    for (let left = size; left > 0; left -= CHUNK) {
      const p = lib._get_filedata(a, Math.min(CHUNK, left));
      if (!p) throw noRoom();
      if (p < 0) {
        error = f.error(a) ?? '';
        break;
      }
      lib._free(p);
      tick(size - left);
      if (size - left > 3e9) throw new Error('bomb');
    }
    lib._archive_close(a);
    const read = /read (\d+), expected/.exec(error);
    const sum = /CRC: 0x([0-9a-f]+) should/i.exec(error);
    if (read) size = +read[1];
    else if (sum) crc = parseInt(sum[1], 16);
    else return error ? null : size;
  }
  return size;
}

const NAMES: [string, (b: Uint8Array, tail: Uint8Array) => boolean][] = [
  ['RAR 5', (b) => isRar(b) && b[6] === 1],
  ['RAR 4', (b) => isRar(b)],
  ['7Z', (b) => b[0] === 0x37 && b[1] === 0x7a && b[2] === 0xbc && b[3] === 0xaf],
  ['ZIP', (b) => b[0] === 0x50 && b[1] === 0x4b && b[2] < 9],
  ['GZ', (b) => b[0] === 0x1f && b[1] === 0x8b],
  ['BZ2', (b) => b[0] === 0x42 && b[1] === 0x5a && b[2] === 0x68],
  ['XZ', (b) => b[0] === 0xfd && b[1] === 0x37 && b[2] === 0x7a],
  ['ZST', (b) => u32(b, 0) === 0xfd2fb528],
  ['CAB', (b) => b[0] === 0x4d && b[1] === 0x53 && b[2] === 0x43 && b[3] === 0x46],
  ['ISO', (_, t) => t[0] === 0x43 && t[1] === 0x44 && t[2] === 0x30 && t[3] === 0x30 && t[4] === 0x31],
  ['TAR', (b) => b[257] === 0x75 && b[258] === 0x73 && b[259] === 0x74 && b[260] === 0x61],
  ['LZMA', (b) => b[0] === 0x5d && b[1] === 0 && b[2] === 0],
];
const u32 = (b: Uint8Array, i: number) => (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0;

/** A single packed file, already unpacked. */
let gz: Blob | null = null;

async function open(m: { files?: Blob[]; password?: string; name?: string }, tick: (x: any) => void): Promise<Listing> {
  await start();
  if (m.files) source = m.files;
  password = m.password || null;
  gz = null;
  check = true;
  if (!source.some((x) => x.size)) throw new Error('empty');
  const from = source[0].size > 64 ? await offsetOf(source[0]) : 0;
  const first = new Uint8Array(await source[0].slice(from, from + 512).arrayBuffer());
  const tail = new Uint8Array(await source[0].slice(from + 32769, from + 32774).arrayBuffer());
  const format = NAMES.find(([, test]) => test(first, tail))?.[0] ?? '';
  if (format === 'ZST') throw new Error('zst');
  await fill(source, from);

  let rar: RarInfo | null = null;
  if (format.startsWith('RAR')) {
    // Headers are read in the memory of the library, so the archive is there only once.
    let parts: Uint8Array[] = [];
    let at = ptr;
    source.forEach((s, i) => {
      const n = s.size - (i ? 0 : from);
      parts.push(lib.HEAPU8.subarray(at, at + n));
      at += n;
    });
    // A plain cut into pieces (.001, .002) by a splitting program: only the first piece looks like a RAR.
    if (parts.length > 1 && parts.slice(1).every((p) => !isRar(p))) parts = [lib.HEAPU8.subarray(ptr, at)];
    if (parts.some((p) => !isRar(p))) throw new Error('parts');
    const r = await readRar(parts, password ?? undefined);
    rar = r.info;
    if (rar.encrypted && password && rar.volume) throw new Error('lockedparts');
    // What is copied may still lie in the memory of the library, so it is taken out first.
    check = !(r.plain && rar.version === 5);
    if (r.plain) await fill([new Blob(r.plain as BlobPart[])]);
    password = null;
  }

  const items: Item[] = [];
  let broken = '';
  let locked = false;
  if (rar) {
    let stopped = false;
    rar.entries.forEach((e, i) => {
      if (e.cannot === 'solid') stopped = true;
      const cannot = e.cannot ?? (stopped && !e.dir ? ('solid' as const) : undefined);
      items.push({ i, path: e.path, dir: e.dir, size: e.size, mtime: e.mtime, link: e.link, copyOf: e.copyOf, locked: e.encrypted, cannot });
    });
    locked = rar.encrypted;
    if (rar.cut) broken = 'cut';
  } else {
    let a = archive();
    let e = lib._get_next_entry(a);
    let error = e ? '' : (f.error(a) ?? '');
    if (!e && /unrecognized|^$/i.test(error) && /^(GZ|BZ2|XZ|LZMA)$/.test(format)) {
      lib._archive_close(a);
      a = 0;
      const name = (m.name ?? 'file').replace(/\.(gz|gzip|bz2|bzip2|xz|lzma|z)$/i, '') || 'file';
      let size: number | null = null;
      if (format === 'GZ') {
        gz = await gunzip(source, tick);
        size = gz.size;
      } else {
        const b = new Uint8Array(await new Blob(source).arrayBuffer());
        size = await lonely(b, format.toLowerCase() as 'bz2', (n) => tick({ read: n }));
      }
      if (size === null) throw new Error('damaged');
      items.push({ i: 0, path: name, dir: false, size, mtime: null });
      return { items, format, rar: null, broken: '', locked: false };
    }
    while (e && items.length < MAX_ITEMS) {
      const kind = lib._archive_entry_filetype(e) & 0o170000;
      const path = nameOf(e);
      const enc = lib._archive_entry_is_encrypted(e) !== 0;
      if (enc) locked = true;
      const size = kind === 0o40000 ? 0 : Math.max(0, lib._archive_entry_size(e));
      const to = linkAt >= 0 && kind !== 0o40000 && kind !== 0o120000 ? textAt(lib.HEAPU32[(e + linkAt) >> 2]) : '';
      items.push({ i: items.length, path, dir: kind === 0o40000, size, mtime: date(e), link: kind === 0o120000 || undefined, copyOf: to || undefined, locked: enc });
      if (items.length % 500 === 0) tick({ found: items.length });
      e = lib._get_next_entry(a);
      if (!e) error = f.error(a) ?? '';
    }
    lib._archive_close(a);
    if (!items.length) {
      if (/encrypted/i.test(error)) throw new Error(format === '7Z' ? 'locked7z' : 'locked');
      if (format === '7Z' && !error) throw new Error('damaged');
      throw new Error(format ? 'damaged' : 'unknown');
    }
    if (error) broken = error;
    // A hard link is a second name for the same file: it gets the size and later the content of the first one. In CPIO it is
    // the last name that has the content.
    const clean = (x: string) => x.replace(/^(\.?\/)+/, '');
    const byPath = new Map(items.filter((x) => !x.dir && !x.copyOf && !x.link).map((x) => [clean(x.path), x]));
    const holder = new Map<string, Item>();
    for (const it of items) if (it.copyOf && it.size) holder.set(clean(it.copyOf), it);
    for (const it of items) {
      if (!it.copyOf) continue;
      const key = clean(it.copyOf);
      const first = byPath.get(key);
      const full = first?.size && first.from === undefined ? first : (holder.get(key) ?? first);
      it.copyOf = undefined;
      if (!full) it.link = true;
      else if (full !== it) Object.assign(it, { from: full.i, size: full.size });
      if (first && full && full !== first) Object.assign(first, { from: full.i, size: full.size });
    }
    // 7Z marks only the first file and those after it that it has seen: with protection, all of it is protected.
    if (format === '7Z' && locked) for (const it of items) it.locked = !it.dir && it.size > 0;
  }
  // A 5th generation RAR has already said whether the password is right.
  if (locked && m.password && rar?.version !== 5 && !tryPassword(items)) throw new RarPasswordError();
  const { entries: _, ...info } = rar ?? ({ entries: [] } as any);

  return { items, format: /^(GZ|BZ2|XZ|LZMA)$/.test(format) ? `TAR.${format}` : format, rar: rar ? info : null, broken, locked };
}

/** The checksum is only compared when somebody reads on behind the last byte. */
function checksum(a: number): string {
  const p = lib._get_filedata(a, 16);
  if (p < 0) return f.error(a) || 'damaged';
  if (p) lib._free(p);
  return '';
}

/** Reads the start of the smallest protected file: that shows whether the password is right. */
function tryPassword(items: Item[]): boolean {
  const it = items.filter((x) => x.locked && x.size).sort((x, y) => x.size - y.size)[0];
  if (!it) return true;
  const a = archive();
  let e = 0;
  for (let i = 0; i <= it.i; i++) e = lib._get_next_entry(a);
  const p = e ? lib._get_filedata(a, Math.min(CHUNK, it.size)) : 0;
  if (p > 0) lib._free(p);
  const why: string = p < 0 ? (f.error(a) ?? '') : '';
  const wrong = p < 0 || (it.size <= CHUNK && !!checksum(a));
  lib._archive_close(a);
  // Some programs use a protection of their own, which no password opens here.
  if (/unknown encryption|unsupported/i.test(why)) throw new Error('locked');
  return !wrong;
}

async function gunzip(parts: Blob[], tick: (x: any) => void): Promise<Blob> {
  if (typeof DecompressionStream === 'undefined') throw new Error('oldbrowser');
  const out: BlobPart[] = [];
  let n = 0;
  const packed = parts.reduce((a, b) => a + b.size, 0);
  const reader = new Blob(parts).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  let batch: Uint8Array[] = [];
  let held = 0;
  const flush = () => {
    if (held) out.push(new Blob(batch as BlobPart[]));
    batch = [];
    held = 0;
  };
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      n += value.length;
      batch.push(value);
      held += value.length;
      if (held > CHUNK) flush();
      tick({ read: n });
      if (n > 5e8 && n / packed > 400) throw new Error('bomb');
      if (n > 2e9) throw noRoom();
    }
  } catch (e: any) {
    if (e?.message === 'bomb' || /memory/.test(e?.message)) throw e;
    throw new Error('damaged');
  }
  flush();
  return new Blob(out);
}

/** Reads the wanted files in the order of the archive and sends each one to the page. */
function extract(want: number[], sizes: number[], limit: number, send: (x: any) => void) {
  if (gz) {
    send({ file: 0, blob: gz });
    return;
  }
  const set = new Set(want);
  const a = archive();
  let done = 0;
  let last = 0;
  try {
    for (let i = 0; set.size; i++) {
      const e = lib._get_next_entry(a);
      if (!e) {
        const why = f.error(a) ?? '';
        for (const x of set) send({ file: x, error: why || 'damaged' });
        return;
      }
      if (!set.has(i)) continue;
      set.delete(i);
      const size = Math.max(0, lib._archive_entry_size(e));
      if (size !== sizes[want.indexOf(i)]) {
        send({ file: i, error: 'damaged' });
        continue;
      }
      const parts: BlobPart[] = [];
      let error = '';
      for (let left = size; left > 0; ) {
        const n = Math.min(CHUNK, left);
        let p = 0;
        try {
          p = lib._get_filedata(a, n);
        } catch {
          throw noRoom();
        }
        if (!p) throw noRoom();
        if (p < 0) {
          error = f.error(a) || 'damaged';
          break;
        }
        parts.push(new Blob([lib.HEAPU8.slice(p, p + n)]));
        lib._free(p);
        left -= n;
        done += n;
        if (done > limit) throw new Error('bomb');
        if (done - last > 4e6) send({ done: (last = done) });
      }
      if (!error && size && check) error = checksum(a);
      send(error ? { file: i, error } : { file: i, blob: new Blob(parts) });
    }
  } finally {
    lib._archive_close(a);
  }
}

self.onmessage = async (ev) => {
  const m = ev.data;
  const post = (x: any) => self.postMessage({ id: m.id, ...x });
  let shown = 0;
  const tick = (x: any) => {
    if (performance.now() - shown < 120) return;
    shown = performance.now();
    post({ tick: x });
  };
  try {
    if (m.type === 'open') post({ ok: await open(m, tick) });
    else if (m.type === 'extract') {
      extract(m.want, m.sizes, m.limit, post);
      post({ ok: true });
    }
  } catch (e: any) {
    const memory = e instanceof RangeError || /memory|abort/i.test(String(e?.message));
    post({ fail: e instanceof RarPasswordError ? (m.password ? 'wrong' : 'password') : memory ? 'memory' : String(e?.message ?? e) });
  }
};
