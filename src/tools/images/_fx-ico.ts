/**
 * Minimal ICO (Windows icon) writer. Small sizes are stored as 32-bit BMP (best
 * compatibility), sizes above 64 px as embedded PNG (smaller files, supported since Vista).
 */
import { getData, canvasPngBytes } from './_fx-core';

function bmpEntry(c: HTMLCanvasElement): Uint8Array {
  const w = c.width, h = c.height;
  const px = getData(c).data;
  const maskRow = Math.ceil(w / 32) * 4;
  const size = 40 + w * h * 4 + maskRow * h;
  const out = new Uint8Array(size);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, 40, true); // biSize
  dv.setInt32(4, w, true);
  dv.setInt32(8, h * 2, true); // XOR + AND
  dv.setUint16(12, 1, true); // planes
  dv.setUint16(14, 32, true); // bit count
  dv.setUint32(16, 0, true); // BI_RGB
  dv.setUint32(20, w * h * 4 + maskRow * h, true);
  let o = 40;
  for (let y = h - 1; y >= 0; y--) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      out[o++] = px[i + 2];
      out[o++] = px[i + 1];
      out[o++] = px[i];
      out[o++] = px[i + 3];
    }
  }
  for (let y = h - 1; y >= 0; y--) {
    for (let x = 0; x < w; x++) {
      if (px[(y * w + x) * 4 + 3] === 0) out[o + (x >> 3)] |= 0x80 >> (x & 7);
    }
    o += maskRow;
  }
  return out;
}

/** Build an .ico file from square canvases (any sizes up to 256). */
export async function buildIco(canvases: HTMLCanvasElement[]): Promise<Uint8Array> {
  const list = [...canvases].sort((a, b) => a.width - b.width);
  const images: Uint8Array[] = [];
  for (const c of list) images.push(c.width > 64 ? await canvasPngBytes(c) : bmpEntry(c));
  const headerSize = 6 + 16 * list.length;
  const total = headerSize + images.reduce((s, b) => s + b.length, 0);
  const out = new Uint8Array(total);
  const dv = new DataView(out.buffer);
  dv.setUint16(0, 0, true);
  dv.setUint16(2, 1, true); // type: icon
  dv.setUint16(4, list.length, true);
  let offset = headerSize;
  list.forEach((c, i) => {
    const e = 6 + i * 16;
    out[e] = c.width >= 256 ? 0 : c.width;
    out[e + 1] = c.height >= 256 ? 0 : c.height;
    out[e + 2] = 0; // palette
    out[e + 3] = 0;
    dv.setUint16(e + 4, 1, true); // planes
    dv.setUint16(e + 6, 32, true); // bpp
    dv.setUint32(e + 8, images[i].length, true);
    dv.setUint32(e + 12, offset, true);
    out.set(images[i], offset);
    offset += images[i].length;
  });
  return out;
}
