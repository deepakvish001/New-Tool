/**
 * RAR headers (versions 4 and 5): names, dates, parts, password marks. libarchive unpacks RAR but knows nothing about
 * its passwords, so a protected archive is decrypted here and written again without the protection.
 */
import { crc32 } from './_zip';

export interface RarEntry {
  path: string;
  dir: boolean;
  size: number;
  /** Seconds since 1970, or null. */
  mtime: number | null;
  link?: boolean;
  /** RAR 5 stores the same file once: this one is a copy of that path. */
  copyOf?: string;
  encrypted: boolean;
  /** Needs the files before it. */
  solid: boolean;
  /** Why this file can not be unpacked here. */
  cannot?: 'old' | 'solid';
}
export interface RarInfo {
  version: 4 | 5;
  entries: RarEntry[];
  /** Part of a set of several files. */
  volume: boolean;
  /** The set does not start with the first part. */
  startMissing: boolean;
  /** More parts must follow. */
  endMissing: boolean;
  encrypted: boolean;
  /** Even the names are protected. */
  hiddenNames: boolean;
  /** The archive ends in the middle of a file, or a header is broken. */
  cut: boolean;
}

export class RarPasswordError extends Error {}

const SIG = [0x52, 0x61, 0x72, 0x21, 0x1a, 0x07];
export const isRar = (b: Uint8Array, at = 0) => SIG.every((x, i) => b[at + i] === x) && (b[at + 6] === 0 || (b[at + 6] === 1 && b[at + 7] === 0));

interface Block {
  /** Header without its checksum: from the size field (5) or the type byte (4). */
  head: Uint8Array;
  type: number;
  flags: number;
  data: Uint8Array;
  /** Version 5: where the special fields and the extra area begin and end inside `head`. */
  body: number;
  extra: number;
  /** Size of the data as written in the header; more than data.length when the file is cut off. */
  want: number;
}

const vint = (b: Uint8Array, at: number): [number, number] => {
  let v = 0;
  let mul = 1;
  for (let i = 0; i < 10; i++) {
    const c = b[at + i];
    if (c === undefined) break;
    v += (c & 127) * mul;
    if (c < 128) return [v, at + i + 1];
    mul *= 128;
  }
  throw new Error('Damaged RAR header');
};
const putVint = (v: number): number[] => {
  const out: number[] = [];
  do {
    const c = v % 128;
    v = Math.floor(v / 128);
    out.push(v ? c | 128 : c);
  } while (v);
  return out;
};
const u16 = (b: Uint8Array, i: number) => b[i] | (b[i + 1] << 8);
const u32 = (b: Uint8Array, i: number) => (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0;
const le32 = (v: number) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
const utf8 = (b: Uint8Array) => new TextDecoder().decode(b);

// ---- Passwords ----
type Buf = Uint8Array<ArrayBuffer>;
const own = (b: Uint8Array | number[]) => new Uint8Array(b) as Buf;

/** AES-CBC without padding: a block of padding is added first, because the browser insists on one. */
async function decrypt(key: CryptoKey, iv: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
  const whole = data.length - (data.length % 16);
  if (!whole) return new Uint8Array(0);
  const last = own(data.subarray(whole - 16, whole));
  const pad = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-CBC', iv: last }, key, new Uint8Array(0)));
  const all = new Uint8Array(whole + 16);
  all.set(data.subarray(0, whole));
  all.set(pad, whole);
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-CBC', iv: own(iv) }, key, all));
}
const aes = (raw: Uint8Array) => crypto.subtle.importKey('raw', own(raw), 'AES-CBC', false, ['encrypt', 'decrypt']);

class Keys {
  private made = new Map<string, Promise<any>>();
  constructor(private password: string) {}
  private once<T>(id: string, make: () => Promise<T>): Promise<T> {
    let p = this.made.get(id);
    if (!p) this.made.set(id, (p = make()));
    return p;
  }
  /** RAR 5: AES-256, the key comes from PBKDF2. `check` says whether the password is right. */
  five(salt: Uint8Array, power: number, check: Uint8Array | null): Promise<CryptoKey> {
    return this.once(`5|${power}|${salt.join()}`, async () => {
      if (power > 24) throw new Error('Damaged RAR header');
      const base = await crypto.subtle.importKey('raw', own(new TextEncoder().encode(this.password.normalize('NFC'))), 'PBKDF2', false, ['deriveBits']);
      const bits = async (iterations: number) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: own(salt), iterations }, base, 256));
      if (check) {
        const v = await bits(2 ** power + 32);
        const fold = new Uint8Array(8);
        v.forEach((x, i) => (fold[i % 8] ^= x));
        if (fold.some((x, i) => x !== check[i])) throw new RarPasswordError();
      }
      return aes(await bits(2 ** power));
    });
  }
  /** RAR 3 and 4: AES-128, the key comes from 262,144 rounds of SHA-1. */
  four(salt: Uint8Array): Promise<{ key: CryptoKey; iv: Uint8Array }> {
    return this.once(`4|${salt.join()}`, async () => {
      const { sha1 } = await import('@noble/hashes/legacy.js');
      const seed: number[] = [];
      for (let i = 0; i < this.password.length; i++) seed.push(this.password.charCodeAt(i) & 255, this.password.charCodeAt(i) >> 8);
      seed.push(...salt);
      const iv = new Uint8Array(16);
      const sha = sha1.create();
      const step = seed.length + 3;
      const chunk = new Uint8Array(step * 1024);
      for (let i = 0; i < 1024; i++) chunk.set(seed, i * step);
      for (let round = 0; round < 0x40000; round += 1024) {
        for (let i = 0; i < 1024; i++) {
          const n = round + i;
          const at = i * step + seed.length;
          chunk[at] = n;
          chunk[at + 1] = n >> 8;
          chunk[at + 2] = n >> 16;
        }
        if (round % 0x4000 === 0) {
          sha.update(chunk.subarray(0, step));
          iv[round / 0x4000] = sha.clone().digest()[19];
          sha.update(chunk.subarray(step));
        } else sha.update(chunk);
      }
      const d = sha.digest();
      const raw = new Uint8Array(16);
      for (let i = 0; i < 16; i++) raw[i] = d[(i & ~3) + 3 - (i & 3)];
      return { key: await aes(raw), iv };
    });
  }
}

// ---- Reading headers ----
function five(b: Uint8Array, at: number, end: number): { block: Block; next: number } | null {
  if (at + 7 > end) return null;
  const [size, start] = vint(b, at + 4);
  if (!size || size > 2 << 20 || start + size > end) return null;
  if (crc32(b.subarray(at + 4, start + size)) !== u32(b, at)) return null;
  return { block: parseFive(b.subarray(at + 4, start + size), start - at - 4, b, start + size, end), next: start + size };
}
function parseFive(head: Uint8Array, start: number, b: Uint8Array, dataAt: number, end: number): Block {
  let i = start;
  let type: number, flags: number, extra = 0, want = 0;
  [type, i] = vint(head, i);
  [flags, i] = vint(head, i);
  if (flags & 1) [extra, i] = vint(head, i);
  if (flags & 2) [want, i] = vint(head, i);
  return { head, type, flags, data: b.subarray(dataAt, Math.min(end, dataAt + want)), body: i, extra: head.length - extra, want };
}

interface File5 {
  entry: RarEntry;
  lock: { power: number; salt: Uint8Array; iv: Uint8Array; check: Uint8Array | null; tweaked: boolean } | null;
  fields: { fileFlags: number; unpacked: number; attr: number; mtime: number[]; crc: number[]; method: number; host: number; name: Uint8Array };
  /** Extra records that stay when the archive is written again. */
  keep: Uint8Array[];
}
function file5(k: Block): File5 {
  const b = k.head;
  let i = k.body;
  let fileFlags: number, unpacked: number, attr: number, method: number, host: number, len: number;
  [fileFlags, i] = vint(b, i);
  [unpacked, i] = vint(b, i);
  [attr, i] = vint(b, i);
  let mtime: number | null = null;
  const m = fileFlags & 2 ? [...b.subarray(i, (i += 4))] : [];
  if (m.length) mtime = u32(own(m), 0);
  const crc = fileFlags & 4 ? [...b.subarray(i, (i += 4))] : [];
  [method, i] = vint(b, i);
  [host, i] = vint(b, i);
  [len, i] = vint(b, i);
  const name = b.subarray(i, i + len);
  const out: File5 = {
    entry: { path: utf8(name), dir: !!(fileFlags & 1), size: fileFlags & 8 ? 0 : unpacked, mtime, encrypted: false, solid: !!(method & 0x40) },
    lock: null,
    fields: { fileFlags, unpacked, attr, mtime: m, crc, method, host, name },
    keep: [],
  };
  for (let at = k.extra; at < b.length; ) {
    let size: number, p: number, type: number, q: number;
    [size, p] = vint(b, at);
    const next = p + size;
    if (!size || next > b.length) break;
    [type, q] = vint(b, p);
    if (type === 1) {
      let ver: number, f: number;
      [ver, q] = vint(b, q);
      [f, q] = vint(b, q);
      const power = b[q++];
      const salt = own(b.subarray(q, q + 16));
      const iv = own(b.subarray(q + 16, q + 32));
      out.lock = { power: ver ? 99 : power, salt, iv, check: f & 1 ? own(b.subarray(q + 32, q + 40)) : null, tweaked: !!(f & 2) };
      out.entry.encrypted = true;
    } else {
      if (type === 3) {
        let f: number;
        [f, q] = vint(b, q);
        if (f & 2) {
          // Either seconds since 1970 or the clock of Windows, in steps of 100 nanoseconds since 1601.
          if (f & 1) out.entry.mtime = u32(b, q);
          else out.entry.mtime = Math.round((u32(b, q + 4) * 2 ** 32 + u32(b, q)) / 1e7 - 11644473600);
        }
      } else if (type === 5) {
        let kind: number, f: number, n: number;
        [kind, q] = vint(b, q);
        [f, q] = vint(b, q);
        [n, q] = vint(b, q);
        if (kind > 3) out.entry.copyOf = utf8(b.subarray(q, q + n));
        else out.entry.link = true;
      }
      if (type !== 2 || !out.lock?.tweaked) out.keep.push(b.subarray(at, next));
    }
    at = next;
  }
  return out;
}

function four(b: Uint8Array, at: number, end: number): { block: Block; next: number } | null {
  if (at + 7 > end) return null;
  const size = u16(b, at + 5);
  if (size < 7 || at + size > end) return null;
  return { block: parseFour(b.subarray(at + 2, at + size), b, at + size, end), next: at + size };
}
function parseFour(head: Uint8Array, b: Uint8Array, dataAt: number, end: number): Block {
  const type = head[0];
  const flags = u16(head, 1);
  let want = 0;
  if (flags & 0x8000 || type === 0x74) {
    want = u32(head, 5);
    if ((type === 0x74 || type === 0x7a) && flags & 0x100) want += u32(head, 30) * 2 ** 32;
  }
  return { head, type, flags, data: b.subarray(dataAt, Math.min(end, dataAt + want)), body: 5, extra: head.length, want };
}
const dosSeconds = (t: number) => {
  const d = new Date(((t >>> 25) & 127) + 1980, ((t >>> 21) & 15) - 1, (t >>> 16) & 31, (t >>> 11) & 31, (t >>> 5) & 63, (t & 31) * 2);
  return Number.isFinite(+d) && t ? Math.floor(+d / 1000) : null;
};
function name4(raw: Uint8Array, unicode: boolean): string {
  const zero = raw.indexOf(0);
  if (!unicode) {
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(raw);
    } catch {
      return new TextDecoder('windows-1252').decode(raw);
    }
  }
  if (zero < 0) return utf8(raw);
  const plain = raw.subarray(0, zero);
  const enc = raw.subarray(zero + 1);
  let out = '';
  let e = 1;
  let flags = 0;
  let bits = 0;
  const high = enc[0] << 8;
  while (e < enc.length && out.length < 4096) {
    if (!bits) {
      flags = enc[e++];
      bits = 8;
    }
    bits -= 2;
    const way = (flags >> bits) & 3;
    if (way === 0) out += String.fromCharCode(enc[e++] ?? 0);
    else if (way === 1) out += String.fromCharCode((enc[e++] ?? 0) + high);
    else if (way === 2) {
      out += String.fromCharCode((enc[e] ?? 0) + ((enc[e + 1] ?? 0) << 8));
      e += 2;
    } else {
      let n = enc[e++] ?? 0;
      const shift = n & 128 ? enc[e++] ?? 0 : -1;
      for (n = (n & 127) + 2; n > 0; n--) {
        const c = plain[out.length] ?? 0;
        out += String.fromCharCode(shift < 0 ? c : ((c + shift) & 255) + high);
      }
    }
  }
  return out.replace(/\0+$/, '');
}
interface File4 {
  entry: RarEntry;
  salt: Uint8Array | null;
  saltAt: number;
  version: number;
  method: number;
}
function file4(k: Block, archiveSolid: boolean, first: boolean): File4 {
  const b = k.head;
  const big = !!(k.flags & 0x100);
  const nameAt = big ? 38 : 30;
  const len = u16(b, 24);
  const path = name4(b.subarray(nameAt, nameAt + len), !!(k.flags & 0x200)).replace(/\\/g, '/');
  const version = b[22];
  const method = b[23];
  const dir = (k.flags & 0xe0) === 0xe0;
  const host = b[13];
  const attr = u32(b, 26);
  const link = host === 3 && (attr & 0xf000) === 0xa000;
  const solid = !!(k.flags & 0x10) || (archiveSolid && !first && method !== 0x30);
  const entry: RarEntry = { path, dir, size: u32(b, 9) + (big ? u32(b, 34) * 2 ** 32 : 0), mtime: dosSeconds(u32(b, 18)), encrypted: !!(k.flags & 4), solid, link: link || undefined };
  if (!dir && method !== 0x30 && version < 29) entry.cannot = 'old';
  else if (!dir && solid) entry.cannot = 'solid';
  const saltAt = nameAt + len;
  return { entry, salt: k.flags & 0x400 ? own(b.subarray(saltAt, saltAt + 8)) : null, saltAt, version, method };
}

/**
 * Packed data of version 5 without the bytes that only fill up the last piece of the encryption. In a "solid" archive the
 * library would take those bytes for more data. The data is a row of blocks, and each says how long it is.
 */
function trim5(d: Uint8Array): Uint8Array {
  for (let at = 0; at + 3 <= d.length; ) {
    const flags = d[at];
    const n = ((flags >> 3) & 3) + 1;
    let sum = 0x5a ^ flags;
    let size = 0;
    for (let i = 0; i < n; i++) {
      sum ^= d[at + 2 + i];
      size += d[at + 2 + i] * 256 ** i;
    }
    if (n > 3 || sum !== d[at + 1]) return d;
    at += 2 + n + size;
    if (flags & 0x40) return at <= d.length ? d.subarray(0, at) : d;
  }
  return d;
}

/** Joins what a writer gives into a list of parts. */
const block5 = (body: number[] | Uint8Array): Uint8Array => {
  const size = putVint(body.length);
  const all = new Uint8Array(4 + size.length + body.length);
  all.set(size, 4);
  all.set(body, 4 + size.length);
  all.set(le32(crc32(all.subarray(4))), 0);
  return all;
};
const block4 = (head: Uint8Array): Uint8Array => {
  const all = new Uint8Array(head.length + 2);
  all.set(head, 2);
  all[5] = all.length & 255;
  all[6] = all.length >> 8;
  const c = crc32(all.subarray(2));
  all[0] = c & 255;
  all[1] = (c >> 8) & 255;
  return all;
};

/**
 * Reads the headers of one or more parts, in order. With `password`, `plain` is the same archive without protection.
 * Throws RarPasswordError when the names are protected and there is no password, or when it is wrong.
 */
export async function readRar(parts: Uint8Array[], password?: string): Promise<{ info: RarInfo; plain: Uint8Array[] | null }> {
  const keys = password ? new Keys(password) : null;
  const v5 = parts[0][6] === 1;
  const info: RarInfo = { version: v5 ? 5 : 4, entries: [], volume: false, startMissing: false, endMissing: false, encrypted: false, hiddenNames: false, cut: false };
  const plain: Uint8Array[] = [new Uint8Array([...SIG, ...(v5 ? [1, 0] : [0])])];
  let written = 0;
  let open = false;
  let solid4 = false;

  for (const [no, b] of parts.entries()) {
    let at = v5 ? 8 : 7;
    let headKey: { key: CryptoKey } | null = null;
    let hidden4 = false;
    let ended = false;
    open = false;
    while (at < b.length && !ended) {
      let got: { block: Block; next: number } | null = null;
      try {
        if (v5 && headKey) {
          if (at + 32 > b.length) break;
          const iv = b.subarray(at, at + 16);
          const first = await decrypt(headKey.key, iv, b.subarray(at + 16, at + 32));
          const [size, start] = vint(first, 4);
          const round = Math.ceil((start + size) / 16) * 16;
          if (size > 2 << 20 || at + 16 + round > b.length) break;
          const all = await decrypt(headKey.key, iv, b.subarray(at + 16, at + 16 + round));
          if (crc32(all.subarray(4, start + size)) !== u32(all, 0)) throw new RarPasswordError();
          const next = at + 16 + round;
          got = { block: parseFive(all.subarray(4, start + size), start - 4, b, next, b.length), next };
        } else if (!v5 && hidden4) {
          if (at + 24 > b.length) break;
          const { key, iv } = await keys!.four(b.subarray(at, at + 8));
          const first = await decrypt(key, iv, b.subarray(at + 8, at + 24));
          const size = u16(first, 5);
          const round = Math.ceil(size / 16) * 16;
          if (size < 7 || at + 8 + round > b.length) throw new RarPasswordError();
          const all = await decrypt(key, iv, b.subarray(at + 8, at + 8 + round));
          if ((crc32(all.subarray(2, size)) & 0xffff) !== u16(all, 0)) throw new RarPasswordError();
          const next = at + 8 + round;
          got = { block: parseFour(all.subarray(2, size), b, next, b.length), next };
        } else got = v5 ? five(b, at, b.length) : four(b, at, b.length);
      } catch (e) {
        if (e instanceof RarPasswordError) throw e;
      }
      if (!got) {
        info.cut = true;
        break;
      }
      const k = got.block;
      at = got.next + k.want;
      if (at > b.length && k.type !== (v5 ? 5 : 0x7b)) info.cut = true;

      if (v5) {
        if (k.type === 1) {
          const [f, p] = vint(k.head, k.body);
          if (f & 1) info.volume = true;
          if (!no && f & 2 && vint(k.head, p)[0] > 0) info.startMissing = true;
          if (keys && !no) plain.push(block5([...putVint(1), ...putVint(0), ...putVint(f & 4)]));
        } else if (k.type === 4) {
          info.encrypted = info.hiddenNames = true;
          if (!keys) throw new RarPasswordError();
          let ver: number, f: number, p: number;
          [ver, p] = vint(k.head, k.body);
          [f, p] = vint(k.head, p);
          headKey = { key: await keys.five(k.head.subarray(p + 1, p + 17), ver ? 99 : k.head[p], f & 1 ? k.head.subarray(p + 17, p + 25) : null) };
        } else if (k.type === 2) {
          const f = file5(k);
          if (f.entry.encrypted) info.encrypted = true;
          open = !!(k.flags & 0x10);
          if (!(k.flags & 8)) info.entries.push(f.entry);
          else if (!no && !info.entries.length) info.startMissing = true;
          if (keys) {
            let data = k.data;
            const x = f.fields;
            let { fileFlags } = x;
            if (f.lock) {
              const key = await keys.five(f.lock.salt, f.lock.power, f.lock.check);
              data = await decrypt(key, f.lock.iv, data);
              data = (x.method >> 7) & 7 ? trim5(data) : data.subarray(0, x.unpacked);
              if (f.lock.tweaked) fileFlags &= ~4;
            }
            const extra = f.keep.flatMap((e) => [...e]);
            const flags = 2 | (extra.length ? 1 : 0);
            const body = [
              ...putVint(2), ...putVint(flags), ...(extra.length ? putVint(extra.length) : []), ...putVint(data.length),
              ...putVint(fileFlags), ...putVint(x.unpacked), ...putVint(x.attr), ...x.mtime, ...(fileFlags & 4 ? x.crc : []),
              ...putVint(x.method), ...putVint(x.host), ...putVint(x.name.length), ...x.name, ...extra,
            ];
            plain.push(block5(body), data);
            written++;
          }
        } else if (k.type === 5) {
          ended = true;
          if (vint(k.head, k.body)[0] & 1) open = true;
        }
      } else if (k.type === 0x73) {
        if (k.flags & 1) info.volume = true;
        solid4 = !!(k.flags & 8);
        if (k.flags & 0x80) {
          info.encrypted = info.hiddenNames = hidden4 = true;
          if (!keys) throw new RarPasswordError();
        }
        if (keys && !no) {
          const head = own(k.head);
          head[1] &= ~0x81;
          plain.push(block4(head));
        }
      } else if (k.type === 0x74) {
        const f = file4(k, solid4, !info.entries.some((e) => !e.dir));
        if (f.entry.encrypted) info.encrypted = true;
        open = !!(k.flags & 2);
        if (!(k.flags & 1)) info.entries.push(f.entry);
        else if (!no && !info.entries.length) info.startMissing = true;
        if (keys) {
          let data = k.data;
          let head = own(k.head);
          if (f.entry.encrypted) {
            if (f.version < 29 && data.length) throw new Error('This very old RAR protection can not be opened here.');
            const { key, iv } = await keys.four(f.salt ?? new Uint8Array(0));
            data = await decrypt(key, iv, data);
            if (f.method === 0x30) data = data.subarray(0, f.entry.size);
            if (f.salt) head = own([...head.subarray(0, f.saltAt), ...head.subarray(f.saltAt + 8)]);
            const flags = k.flags & ~0x404;
            head[1] = flags & 255;
            head[2] = flags >> 8;
            head.set(le32(data.length), 5);
          }
          plain.push(block4(head), data);
          written++;
        }
      } else if (k.type === 0x7b) {
        ended = true;
        if (k.flags & 1) open = true;
      }
    }
  }
  info.endMissing = open;
  if (keys && written) plain.push(v5 ? block5([...putVint(5), ...putVint(0), ...putVint(0)]) : block4(new Uint8Array([0x7b, 0, 0x40, 0, 0])));
  return { info, plain: keys && info.encrypted ? plain : null };
}
