/**
 * TIFF decoder: strips and tiles; uncompressed, PackBits, LZW and Deflate; bilevel, gray, palette, RGB and CMYK;
 * 1/2/4/8/16-bit unsigned samples; horizontal predictor; multi-page files.
 */
type Tags = Map<number, number[]>;

const TYPE_SIZE: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8 };

export interface TiffPage {
  width: number;
  height: number;
  data: Uint8ClampedArray;
  orientation: number;
}

export async function decodeTiff(buf: ArrayBuffer, maxPages = 200): Promise<TiffPage[]> {
  const v = new DataView(buf);
  if (buf.byteLength < 8) throw new Error('This is not a TIFF file.');
  const bom = v.getUint16(0);
  const le = bom === 0x4949;
  if (!le && bom !== 0x4d4d) throw new Error('This is not a TIFF file.');
  const magic = v.getUint16(2, le);
  if (magic === 43) throw new Error('BigTIFF files are not supported.');
  if (magic !== 42) throw new Error('This is not a valid TIFF file.');
  const pages: TiffPage[] = [];
  const seen = new Set<number>();
  let off = v.getUint32(4, le);
  try {
    while (off && !seen.has(off) && pages.length < maxPages) {
      seen.add(off);
      const n = v.getUint16(off, le);
      const tags: Tags = new Map();
      for (let i = 0; i < n; i++) {
        const e = off + 2 + i * 12;
        const type = v.getUint16(e + 2, le);
        const count = v.getUint32(e + 4, le);
        const size = TYPE_SIZE[type];
        if (!size || count > 5e6) continue;
        const at = size * count <= 4 ? e + 8 : v.getUint32(e + 8, le);
        if (at + size * count > buf.byteLength) continue;
        const vals: number[] = [];
        for (let k = 0; k < count; k++) {
          const p = at + k * size;
          vals.push(
            type === 3 ? v.getUint16(p, le) : type === 4 ? v.getUint32(p, le) : type === 8 ? v.getInt16(p, le) : type === 9 ? v.getInt32(p, le) : type === 5 ? v.getUint32(p, le) / (v.getUint32(p + 4, le) || 1) : v.getUint8(p),
          );
        }
        tags.set(v.getUint16(e, le), vals);
      }
      // Skip embedded reduced-size thumbnails when the file has real pages too.
      const reduced = ((tags.get(254)?.[0] ?? 0) & 1) === 1;
      if (tags.has(256) && !(reduced && pages.length)) pages.push(await decodePage(new Uint8Array(buf), tags, le));
      off = v.getUint32(off + 2 + n * 12, le);
    }
  } catch (e) {
    if (e instanceof RangeError) {
      if (!pages.length) throw new Error('This TIFF file is damaged or cut off.');
    } else throw e;
  }
  if (!pages.length) throw new Error('No image was found in this TIFF file.');
  return pages;
}

async function decodePage(b: Uint8Array, t: Tags, le: boolean): Promise<TiffPage> {
  const one = (tag: number, d: number) => t.get(tag)?.[0] ?? d;
  const W = one(256, 0);
  const H = one(257, 0);
  if (!W || !H) throw new Error('This TIFF has no image size.');
  if (W * H > 120e6) throw new Error(`This TIFF is ${W} × ${H} px, which is too large for the browser.`);
  const comp = one(259, 1);
  const spp = one(277, 1);
  const bps = one(258, 1);
  const photo = one(262, spp >= 3 ? 2 : 1);
  const planar = one(284, 1) === 2 && spp > 1;
  const pred = one(317, 1);
  const fillOrder = one(266, 1);
  if (![1, 5, 8, 32946, 32773].includes(comp)) {
    const names: Record<number, string> = { 2: 'CCITT fax', 3: 'CCITT Group 3 fax', 4: 'CCITT Group 4 fax', 6: 'old-style JPEG', 7: 'JPEG', 34712: 'JPEG 2000', 50000: 'Zstandard', 50001: 'WebP' };
    throw new Error(`This TIFF uses ${names[comp] ?? `type ${comp}`} compression, which this converter does not support. Save it with LZW, ZIP or no compression and try again.`);
  }
  if (![1, 2, 4, 8, 16].includes(bps) || (t.get(258) ?? []).some((x) => x !== bps)) throw new Error(`TIFFs with ${(t.get(258) ?? [bps]).join('/')} bits per sample are not supported.`);
  if (one(339, 1) === 3) throw new Error('Floating point TIFFs are not supported.');
  if (![0, 1, 2, 3, 5].includes(photo)) throw new Error('This TIFF uses a color model that is not supported. RGB, gray, palette and CMYK files work.');

  const tiled = t.has(322);
  const tw = tiled ? one(322, W) : W;
  const th = tiled ? one(323, H) : Math.min(H, one(278, H));
  if (!tw || !th) throw new Error('This TIFF file is damaged.');
  const offsets = t.get(tiled ? 324 : 273) ?? [];
  const counts = t.get(tiled ? 325 : 279) ?? [];
  const across = Math.ceil(W / tw);
  const down = Math.ceil(H / th);
  const perPlane = across * down;
  const planes = planar ? spp : 1;
  const inChunk = planar ? 1 : spp;
  const rowBytes = Math.ceil((tw * inChunk * bps) / 8);
  // One byte per sample is enough for an 8-bit canvas; palette indexes keep their raw value.
  const samples = new Uint8Array(W * H * spp);
  const maxV = (1 << bps) - 1;
  for (let pl = 0; pl < planes; pl++)
    for (let c = 0; c < perPlane; c++) {
      const i = pl * perPlane + c;
      if (offsets[i] === undefined) continue;
      const cx = (c % across) * tw;
      const cy = Math.floor(c / across) * th;
      const rows = tiled ? th : Math.min(th, H - cy);
      const len = counts[i] ?? (comp === 1 ? rowBytes * rows : b.length - offsets[i]);
      let raw = b.subarray(offsets[i], offsets[i] + len);
      if (fillOrder === 2) raw = raw.map(reverseBits);
      const d = await unpack(raw, comp, rowBytes * rows);
      if (pred === 2 && bps === 8) {
        for (let y = 0; y < rows; y++) for (let x = inChunk; x < rowBytes; x++) d[y * rowBytes + x] += d[y * rowBytes + x - inChunk];
      } else if (pred === 2 && bps === 16) {
        const lo = le ? 0 : 1;
        for (let y = 0; y < rows; y++)
          for (let s = inChunk; s < tw * inChunk; s++) {
            const a = y * rowBytes + s * 2;
            const q = a - inChunk * 2;
            const sum = d[a + lo] + (d[a + 1 - lo] << 8) + d[q + lo] + (d[q + 1 - lo] << 8);
            d[a + lo] = sum & 255;
            d[a + 1 - lo] = (sum >> 8) & 255;
          }
      } else if (pred === 3) throw new Error('Floating point TIFFs are not supported.');
      for (let y = 0; y < rows && cy + y < H; y++)
        for (let x = 0; x < tw && cx + x < W; x++)
          for (let s = 0; s < inChunk; s++) {
            const k = x * inChunk + s;
            const r = y * rowBytes;
            let val: number;
            if (bps === 8) val = d[r + k];
            else if (bps === 16) val = photo === 3 ? d[r + k * 2 + (le ? 0 : 1)] : d[r + k * 2 + (le ? 1 : 0)];
            else {
              const bit = k * bps;
              val = (d[r + (bit >> 3)] >> (8 - bps - (bit & 7))) & maxV;
              if (photo !== 3) val = Math.round((val / maxV) * 255);
            }
            samples[((cy + y) * W + cx + x) * spp + (planar ? pl : s)] = val;
          }
    }

  const out = new Uint8ClampedArray(W * H * 4);
  const base = photo === 2 ? 3 : photo === 5 ? 4 : 1;
  const extra = one(338, 0);
  const alphaAt = spp > base && (extra === 1 || extra === 2) ? base : -1;
  const map = t.get(320) ?? [];
  if (photo === 3 && !map.length) throw new Error('This palette TIFF has no color table.');
  const mapN = map.length / 3;
  // Some writers store 8-bit values in the 16-bit color table.
  const mapDiv = map.some((x) => x > 255) ? 257 : 1;
  for (let i = 0, p = 0, s = 0; i < W * H; i++, p += 4, s += spp) {
    if (photo === 2) {
      out[p] = samples[s];
      out[p + 1] = samples[s + 1];
      out[p + 2] = samples[s + 2];
    } else if (photo === 5) {
      const k = 1 - samples[s + 3] / 255;
      out[p] = (255 - samples[s]) * k;
      out[p + 1] = (255 - samples[s + 1]) * k;
      out[p + 2] = (255 - samples[s + 2]) * k;
    } else if (photo === 3) {
      const ix = samples[s];
      out[p] = map[ix] / mapDiv;
      out[p + 1] = map[mapN + ix] / mapDiv;
      out[p + 2] = map[2 * mapN + ix] / mapDiv;
    } else out[p] = out[p + 1] = out[p + 2] = photo === 0 ? 255 - samples[s] : samples[s];
    let a = 255;
    if (alphaAt >= 0) {
      a = samples[s + alphaAt];
      if (extra === 1 && a > 0 && a < 255) for (let c = 0; c < 3; c++) out[p + c] = (out[p + c] * 255) / a;
    }
    out[p + 3] = a;
  }
  return { width: W, height: H, data: out, orientation: one(274, 1) };
}

function reverseBits(x: number) {
  let r = 0;
  for (let i = 0; i < 8; i++) r = (r << 1) | ((x >> i) & 1);
  return r;
}

async function unpack(src: Uint8Array, comp: number, size: number): Promise<Uint8Array> {
  const out = new Uint8Array(size);
  if (comp === 1) {
    out.set(src.subarray(0, size));
    return out;
  }
  if (comp === 32773) {
    let o = 0;
    for (let i = 0; i < src.length && o < size; ) {
      const n = (src[i++] << 24) >> 24;
      if (n >= 0) for (let k = 0; k <= n && o < size; k++) out[o++] = src[i++];
      else if (n !== -128) {
        const val = src[i++];
        for (let k = 0; k < 1 - n && o < size; k++) out[o++] = val;
      }
    }
    return out;
  }
  if (comp === 5) {
    lzw(src, out);
    return out;
  }
  const reader = new Blob([src as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
  let o = 0;
  try {
    while (o < size) {
      const { done, value } = await reader.read();
      if (done) break;
      out.set(value.subarray(0, size - o), o);
      o += value.length;
    }
    void reader.cancel().catch(() => {});
  } catch {
    // Trailing bytes after the stream raise an error although all pixels have arrived.
    if (o < size) throw new Error('The compressed data in this TIFF is damaged.');
  }
  return out;
}

/** TIFF LZW: MSB-first codes with the "early change" of code width. */
function lzw(src: Uint8Array, out: Uint8Array) {
  const prefix = new Uint16Array(4097);
  const suffix = new Uint8Array(4097);
  const length = new Uint16Array(4097);
  for (let i = 0; i < 256; i++) {
    suffix[i] = i;
    length[i] = 1;
  }
  let next = 258;
  let bits = 9;
  let acc = 0;
  let have = 0;
  let prev = -1;
  let o = 0;
  let i = 0;
  const first = (code: number) => {
    while (length[code] > 1) code = prefix[code];
    return suffix[code];
  };
  const write = (code: number) => {
    const n = length[code];
    let p = o + n - 1;
    for (let c = code, k = n; k > 0; k--, c = prefix[c], p--) if (p < out.length) out[p] = suffix[c];
    o += n;
  };
  while (o < out.length) {
    while (have < bits) {
      if (i >= src.length) return;
      acc = ((acc << 8) | src[i++]) & 0xffffff;
      have += 8;
    }
    const code = (acc >> (have - bits)) & ((1 << bits) - 1);
    have -= bits;
    if (code === 257) return;
    if (code === 256) {
      next = 258;
      bits = 9;
      prev = -1;
      continue;
    }
    if (prev < 0) {
      if (code > 255) throw new Error('The compressed data in this TIFF is damaged.');
      write(code);
    } else {
      if (code > next) throw new Error('The compressed data in this TIFF is damaged.');
      const head = code < next ? first(code) : first(prev);
      if (next < 4096) {
        prefix[next] = prev;
        suffix[next] = head;
        length[next] = length[prev] + 1;
        next++;
      }
      write(code);
      if (next + 1 >= 1 << bits && bits < 12) bits++;
    }
    prev = code;
  }
}
