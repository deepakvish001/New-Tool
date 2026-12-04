/**
 * ICO / CUR parser. Supports PNG-compressed entries and classic BMP (DIB) entries
 * with 1/4/8/24/32 bits per pixel and the AND transparency mask.
 */
import { createCanvas } from '../../lib/ui';

export interface IcoEntry {
  index: number;
  width: number;
  height: number;
  bpp: number;
  kind: 'png' | 'bmp';
  size: number;
  /** Decoded image (call decode()). */
  decode(): Promise<HTMLCanvasElement>;
}

export function isIco(b: Uint8Array): boolean {
  return b.length >= 6 && b[0] === 0 && b[1] === 0 && (b[2] === 1 || b[2] === 2) && b[3] === 0 && b[4] + b[5] * 256 > 0;
}

export function parseIco(buf: ArrayBuffer): IcoEntry[] {
  const b = new Uint8Array(buf);
  const v = new DataView(buf);
  if (!isIco(b)) throw new Error('This is not a valid ICO or CUR file.');
  const count = v.getUint16(4, true);
  const out: IcoEntry[] = [];
  for (let i = 0; i < count; i++) {
    const o = 6 + i * 16;
    if (o + 16 > b.length) break;
    const size = v.getUint32(o + 8, true);
    const off = v.getUint32(o + 12, true);
    if (off + size > b.length || size < 8) continue;
    const data = b.subarray(off, off + size);
    const isPng = data[0] === 0x89 && data[1] === 0x50 && data[2] === 0x4e && data[3] === 0x47;
    let width = b[o] || 256;
    let height = b[o + 1] || 256;
    let bpp = v.getUint16(o + 6, true);
    if (isPng) {
      const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);
      width = dv.getUint32(16);
      height = dv.getUint32(20);
      const depth = data[24];
      const ct = data[25];
      bpp = depth * ({ 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 } as Record<number, number>)[ct] || bpp || 32;
    } else {
      const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);
      width = Math.abs(dv.getInt32(4, true)) || width;
      height = Math.abs(dv.getInt32(8, true)) / 2 || height;
      bpp = dv.getUint16(14, true) || bpp;
    }
    const copy = data.slice();
    out.push({
      index: i,
      width,
      height,
      bpp,
      kind: isPng ? 'png' : 'bmp',
      size,
      decode: () => (isPng ? decodePng(copy) : Promise.resolve(decodeDib(copy))),
    });
  }
  if (!out.length) throw new Error('No images were found inside this icon file.');
  return out;
}

async function decodePng(data: Uint8Array): Promise<HTMLCanvasElement> {
  const blob = new Blob([data as BlobPart], { type: 'image/png' });
  const bmp = await createImageBitmap(blob);
  const c = createCanvas(bmp.width, bmp.height);
  c.getContext('2d')!.drawImage(bmp, 0, 0);
  bmp.close?.();
  return c;
}

function decodeDib(d: Uint8Array): HTMLCanvasElement {
  const v = new DataView(d.buffer, d.byteOffset, d.byteLength);
  const hdr = v.getUint32(0, true);
  const w = Math.abs(v.getInt32(4, true));
  const fullH = v.getInt32(8, true);
  const hh = Math.abs(fullH) / 2;
  const bpp = v.getUint16(14, true);
  const compression = v.getUint32(16, true);
  let clrUsed = v.getUint32(32, true);
  if (!w || !hh || w > 1024 || hh > 1024) throw new Error('Unsupported icon image size.');
  if (compression !== 0 && compression !== 3) throw new Error('Compressed BMP icons are not supported.');
  let p = hdr;
  if (compression === 3 && hdr === 40) p += 12; // bitfield masks follow the header
  const palette: number[][] = [];
  if (bpp <= 8) {
    if (!clrUsed) clrUsed = 1 << bpp;
    for (let i = 0; i < clrUsed; i++, p += 4) palette.push([d[p + 2], d[p + 1], d[p]]);
  }
  const xorStride = Math.ceil((w * bpp) / 32) * 4;
  const andStride = Math.ceil(w / 32) * 4;
  const xorStart = p;
  const andStart = xorStart + xorStride * hh;
  const c = createCanvas(w, hh);
  const g = c.getContext('2d')!;
  const img = g.createImageData(w, hh);
  const px = img.data;
  let anyAlpha = false;
  for (let y = 0; y < hh; y++) {
    const srcRow = xorStart + (hh - 1 - y) * xorStride;
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      let r = 0,
        gg = 0,
        b = 0,
        a = 255;
      if (bpp === 32) {
        const s = srcRow + x * 4;
        b = d[s];
        gg = d[s + 1];
        r = d[s + 2];
        a = d[s + 3];
        if (a) anyAlpha = true;
      } else if (bpp === 24) {
        const s = srcRow + x * 3;
        b = d[s];
        gg = d[s + 1];
        r = d[s + 2];
      } else if (bpp === 16) {
        const val = d[srcRow + x * 2] | (d[srcRow + x * 2 + 1] << 8);
        r = ((val >> 10) & 31) * 8.25;
        gg = ((val >> 5) & 31) * 8.25;
        b = (val & 31) * 8.25;
      } else {
        const bitPos = x * bpp;
        const byte = d[srcRow + (bitPos >> 3)];
        const shift = 8 - bpp - (bitPos & 7);
        const idx = (byte >> shift) & ((1 << bpp) - 1);
        const col = palette[idx] ?? [0, 0, 0];
        r = col[0];
        gg = col[1];
        b = col[2];
      }
      px[o] = r;
      px[o + 1] = gg;
      px[o + 2] = b;
      px[o + 3] = a;
    }
  }
  // Apply AND mask unless a 32-bit image already carries alpha.
  if (!(bpp === 32 && anyAlpha) && andStart + andStride * hh <= d.length) {
    for (let y = 0; y < hh; y++) {
      const row = andStart + (hh - 1 - y) * andStride;
      for (let x = 0; x < w; x++) {
        const bit = (d[row + (x >> 3)] >> (7 - (x & 7))) & 1;
        px[(y * w + x) * 4 + 3] = bit ? 0 : 255;
      }
    }
  } else if (bpp === 32 && !anyAlpha) {
    for (let i = 3; i < px.length; i += 4) px[i] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}
