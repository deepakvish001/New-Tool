/**
 * Byte-level metadata helpers for JPEG, PNG and WebP (no re-encoding):
 * list/strip metadata segments, read/write DPI, read EXIF orientation.
 */
import { pngChunk } from './_a-img';

export type Kind = 'jpeg' | 'png' | 'webp' | 'gif' | 'other';

export function sniff(b: Uint8Array): Kind {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'png';
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'webp';
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return 'gif';
  return 'other';
}

const ascii = (b: Uint8Array, s: number, n: number) => String.fromCharCode(...b.subarray(s, s + n));

// ---------------------------------------------------------------------------
// JPEG
// ---------------------------------------------------------------------------
export interface JpegSeg {
  marker: number;
  start: number;
  end: number;
  /** Data start (after the 2-byte length). */
  data: number;
  label: string;
}

export function jpegSegments(b: Uint8Array): { segs: JpegSeg[]; sos: number } {
  const segs: JpegSeg[] = [];
  let p = 2;
  while (p + 4 <= b.length) {
    if (b[p] !== 0xff) throw new Error('This JPEG file looks damaged.');
    const m = b[p + 1];
    if (m === 0xff) {
      p++;
      continue;
    }
    if (m === 0xda || m === 0xd9) return { segs, sos: p };
    if (m >= 0xd0 && m <= 0xd7) {
      p += 2;
      continue;
    }
    const len = (b[p + 2] << 8) | b[p + 3];
    const end = p + 2 + len;
    segs.push({ marker: m, start: p, end, data: p + 4, label: jpegLabel(b, m, p + 4) });
    p = end;
  }
  return { segs, sos: b.length };
}

function jpegLabel(b: Uint8Array, m: number, d: number): string {
  if (m === 0xe0) return ascii(b, d, 4) === 'JFIF' ? 'JFIF header' : 'APP0';
  if (m === 0xe1) {
    if (ascii(b, d, 4) === 'Exif') return 'EXIF (camera, date, GPS…)';
    if (ascii(b, d, 28).startsWith('http://ns.adobe.com/xap/1.0/')) return 'XMP metadata';
    return 'APP1 metadata';
  }
  if (m === 0xe2) return ascii(b, d, 11) === 'ICC_PROFILE' ? 'ICC color profile' : 'APP2 (FlashPix)';
  if (m === 0xed) return 'Photoshop / IPTC';
  if (m === 0xee) return 'Adobe color info';
  if (m === 0xfe) return 'Comment';
  if (m >= 0xe0 && m <= 0xef) return `APP${m - 0xe0}`;
  return 'marker';
}

/** Read EXIF orientation (1..8) from a JPEG, or 1. */
export function jpegOrientation(b: Uint8Array): number {
  try {
    const { segs } = jpegSegments(b);
    for (const s of segs) {
      if (s.marker !== 0xe1 || ascii(b, s.data, 4) !== 'Exif') continue;
      const t = s.data + 6;
      const le = b[t] === 0x49;
      const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
      const u16 = (o: number) => v.getUint16(o, le);
      const u32 = (o: number) => v.getUint32(o, le);
      const ifd = t + u32(t + 4);
      const n = u16(ifd);
      for (let i = 0; i < n; i++) {
        const e = ifd + 2 + i * 12;
        if (u16(e) === 0x0112) return u16(e + 8) || 1;
      }
    }
  } catch {
    /* ignore */
  }
  return 1;
}

function minimalExifOrientation(o: number): Uint8Array {
  // APP1 "Exif\0\0" + big-endian TIFF with one IFD0 entry (Orientation).
  const seg = new Uint8Array(2 + 2 + 6 + 26);
  const v = new DataView(seg.buffer);
  seg[0] = 0xff;
  seg[1] = 0xe1;
  v.setUint16(2, seg.length - 2);
  seg.set([0x45, 0x78, 0x69, 0x66, 0, 0], 4);
  const t = 10;
  seg.set([0x4d, 0x4d, 0x00, 0x2a], t);
  v.setUint32(t + 4, 8);
  v.setUint16(t + 8, 1);
  v.setUint16(t + 10, 0x0112);
  v.setUint16(t + 12, 3);
  v.setUint32(t + 14, 1);
  v.setUint16(t + 18, o);
  v.setUint32(t + 22, 0);
  return seg;
}

export interface StripReport {
  bytes: Uint8Array;
  removed: { label: string; size: number }[];
}

/** Remove metadata segments from a JPEG without re-encoding the image data. */
export function stripJpeg(b: Uint8Array, o: { keepICC?: boolean; keepOrientation?: boolean } = {}): StripReport {
  const { segs, sos } = jpegSegments(b);
  const orientation = jpegOrientation(b);
  const keep: Uint8Array[] = [b.subarray(0, 2)];
  const removed: { label: string; size: number }[] = [];
  let insertedOrientation = false;
  for (const s of segs) {
    const isApp = s.marker >= 0xe0 && s.marker <= 0xef;
    const isCom = s.marker === 0xfe;
    let drop = false;
    if (isCom) drop = true;
    else if (isApp) {
      if (s.marker === 0xe0 && s.label === 'JFIF header') drop = false;
      else if (s.marker === 0xee) drop = false; // Adobe APP14 is needed to decode CMYK/YCCK colors
      else if (s.marker === 0xe2 && s.label === 'ICC color profile') drop = !o.keepICC;
      else drop = true;
    }
    if (drop) {
      removed.push({ label: s.label, size: s.end - s.start });
      if (!insertedOrientation && o.keepOrientation !== false && orientation !== 1 && s.label.startsWith('EXIF')) {
        keep.push(minimalExifOrientation(orientation));
        insertedOrientation = true;
      }
    } else keep.push(b.subarray(s.start, s.end));
  }
  keep.push(b.subarray(sos));
  return { bytes: concat(keep), removed };
}

/** Read JFIF density as DPI (null when unknown). */
export function jpegDpi(b: Uint8Array): number | null {
  try {
    const { segs } = jpegSegments(b);
    const s = segs.find((x) => x.label === 'JFIF header');
    if (!s) return null;
    const units = b[s.data + 7];
    const xd = (b[s.data + 8] << 8) | b[s.data + 9];
    if (!xd) return null;
    if (units === 1) return xd;
    if (units === 2) return Math.round(xd * 2.54);
  } catch {
    /* ignore */
  }
  return null;
}

/** Set (or insert) the JFIF density of a JPEG to `dpi` so it prints at the right size. */
export function setJpegDpi(b: Uint8Array, dpi: number): Uint8Array {
  const d = Math.max(1, Math.min(65535, Math.round(dpi)));
  try {
    const { segs } = jpegSegments(b);
    const s = segs.find((x) => x.label === 'JFIF header');
    if (s) {
      const out = b.slice();
      out[s.data + 7] = 1;
      out[s.data + 8] = d >> 8;
      out[s.data + 9] = d & 255;
      out[s.data + 10] = d >> 8;
      out[s.data + 11] = d & 255;
      return out;
    }
  } catch {
    return b;
  }
  const app0 = new Uint8Array([0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 1, d >> 8, d & 255, d >> 8, d & 255, 0, 0]);
  return concat([b.subarray(0, 2), app0, b.subarray(2)]);
}

// ---------------------------------------------------------------------------
// PNG
// ---------------------------------------------------------------------------
export interface PngChunk {
  type: string;
  start: number;
  end: number;
  data: number;
  len: number;
}
export function pngChunks(b: Uint8Array): PngChunk[] {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const out: PngChunk[] = [];
  let p = 8;
  while (p + 12 <= b.length) {
    const len = v.getUint32(p);
    const type = ascii(b, p + 4, 4);
    const end = p + 12 + len;
    if (end > b.length) break;
    out.push({ type, start: p, end, data: p + 8, len });
    p = end;
    if (type === 'IEND') break;
  }
  return out;
}

const PNG_KEEP = new Set(['IHDR', 'PLTE', 'IDAT', 'IEND', 'tRNS', 'gAMA', 'cHRM', 'sRGB', 'sBIT', 'bKGD', 'pHYs', 'acTL', 'fcTL', 'fdAT', 'cICP', 'mDCV', 'cLLI']);
const PNG_LABEL: Record<string, string> = {
  tEXt: 'Text metadata',
  zTXt: 'Compressed text metadata',
  iTXt: 'International text / XMP',
  eXIf: 'EXIF (camera, date, GPS…)',
  tIME: 'Modification time',
  iCCP: 'ICC color profile',
};

export function stripPng(b: Uint8Array, o: { keepICC?: boolean } = {}): StripReport {
  const chunks = pngChunks(b);
  if (!chunks.length) throw new Error('This PNG file looks damaged.');
  const keep: Uint8Array[] = [b.subarray(0, 8)];
  const removed: { label: string; size: number }[] = [];
  for (const c of chunks) {
    const critical = c.type[0] === c.type[0].toUpperCase();
    if (critical || PNG_KEEP.has(c.type) || (c.type === 'iCCP' && o.keepICC)) keep.push(b.subarray(c.start, c.end));
    else removed.push({ label: PNG_LABEL[c.type] ?? `${c.type} chunk`, size: c.end - c.start });
  }
  return { bytes: concat(keep), removed };
}

export function pngDpi(b: Uint8Array): number | null {
  for (const c of pngChunks(b)) {
    if (c.type === 'pHYs' && c.len >= 9) {
      const v = new DataView(b.buffer, b.byteOffset + c.data, 9);
      if (v.getUint8(8) === 1) return Math.round(v.getUint32(0) * 0.0254);
      return null;
    }
    if (c.type === 'IDAT') break;
  }
  return null;
}

/** Insert/replace a pHYs chunk so the PNG carries the given DPI. */
export function setPngDpi(b: Uint8Array, dpi: number): Uint8Array {
  const ppm = Math.round(dpi / 0.0254);
  const data = new Uint8Array(9);
  const v = new DataView(data.buffer);
  v.setUint32(0, ppm);
  v.setUint32(4, ppm);
  data[8] = 1;
  const chunk = pngChunk('pHYs', data);
  const chunks = pngChunks(b);
  const parts: Uint8Array[] = [b.subarray(0, 8)];
  let inserted = false;
  for (const c of chunks) {
    if (c.type === 'pHYs') continue;
    if (!inserted && (c.type === 'IDAT' || c.type === 'IEND')) {
      parts.push(chunk);
      inserted = true;
    }
    parts.push(b.subarray(c.start, c.end));
  }
  return concat(parts);
}

// ---------------------------------------------------------------------------
// WebP (RIFF)
// ---------------------------------------------------------------------------
export function stripWebp(b: Uint8Array, o: { keepICC?: boolean } = {}): StripReport {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const parts: Uint8Array[] = [];
  const removed: { label: string; size: number }[] = [];
  let p = 12;
  let vp8x: Uint8Array | null = null;
  while (p + 8 <= b.length) {
    const type = ascii(b, p, 4);
    const len = v.getUint32(p + 4, true);
    const end = Math.min(b.length, p + 8 + len + (len & 1));
    const chunk = b.slice(p, end);
    if (type === 'EXIF' || type === 'XMP ' || (type === 'ICCP' && !o.keepICC)) {
      removed.push({ label: type === 'EXIF' ? 'EXIF (camera, date, GPS…)' : type === 'XMP ' ? 'XMP metadata' : 'ICC color profile', size: end - p });
    } else {
      if (type === 'VP8X') vp8x = chunk;
      parts.push(chunk);
    }
    p = end;
  }
  if (vp8x) {
    // Clear the flags of the removed chunks.
    if (removed.some((r) => r.label.startsWith('EXIF'))) vp8x[8] &= ~0x08;
    if (removed.some((r) => r.label === 'XMP metadata')) vp8x[8] &= ~0x04;
    if (removed.some((r) => r.label === 'ICC color profile')) vp8x[8] &= ~0x20;
  }
  const body = concat(parts);
  const out = new Uint8Array(12 + body.length);
  out.set(b.subarray(0, 12));
  new DataView(out.buffer).setUint32(4, 4 + body.length, true);
  out.set(body, 12);
  return { bytes: out, removed };
}

export function concat(parts: Uint8Array[]): Uint8Array {
  let n = 0;
  for (const p of parts) n += p.length;
  const out = new Uint8Array(n);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

/** DPI stored in the file header (JPEG JFIF or PNG pHYs), if any. */
export function readDpi(b: Uint8Array): number | null {
  const k = sniff(b);
  if (k === 'jpeg') return jpegDpi(b);
  if (k === 'png') return pngDpi(b);
  return null;
}
