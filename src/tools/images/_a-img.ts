/**
 * images-a canvas helpers: drawing, resampling, geometry, encoding (incl. BMP, GIF and palette PNG).
 */
import { createCanvas, canvasToBlob, canEncode } from '../../lib/ui';

export type OutFmt = 'jpeg' | 'png' | 'webp' | 'avif' | 'bmp' | 'gif';

export const FMT: Record<OutFmt, { mime: string; ext: string; label: string; lossy: boolean; alpha: boolean }> = {
  jpeg: { mime: 'image/jpeg', ext: 'jpg', label: 'JPG', lossy: true, alpha: false },
  png: { mime: 'image/png', ext: 'png', label: 'PNG', lossy: false, alpha: true },
  webp: { mime: 'image/webp', ext: 'webp', label: 'WebP', lossy: true, alpha: true },
  avif: { mime: 'image/avif', ext: 'avif', label: 'AVIF', lossy: true, alpha: true },
  bmp: { mime: 'image/bmp', ext: 'bmp', label: 'BMP', lossy: false, alpha: false },
  gif: { mime: 'image/gif', ext: 'gif', label: 'GIF', lossy: false, alpha: true },
};

/** Output format matching an input file, or null when the browser cannot write that format. */
export function fmtOfFile(f: File | Blob, name = (f as File).name ?? ''): OutFmt | null {
  const t = (f.type || '').toLowerCase();
  const n = name.toLowerCase();
  if (t === 'image/jpeg' || /\.(jpe?g|jfif)$/.test(n)) return 'jpeg';
  if (t === 'image/png' || /\.png$/.test(n)) return 'png';
  if (t === 'image/webp' || /\.webp$/.test(n)) return 'webp';
  if (t === 'image/avif' || /\.avif$/.test(n)) return 'avif';
  if (t === 'image/bmp' || /\.bmp$/.test(n)) return 'bmp';
  if (t === 'image/gif' || /\.gif$/.test(n)) return 'gif';
  return null;
}

export function srcSize(src: CanvasImageSource): { width: number; height: number } {
  const s = src as any;
  return {
    width: s.naturalWidth || s.videoWidth || s.width || 0,
    height: s.naturalHeight || s.videoHeight || s.height || 0,
  };
}

export function ctx2d(c: HTMLCanvasElement, willRead = false): CanvasRenderingContext2D {
  return c.getContext('2d', willRead ? { willReadFrequently: true } : undefined)!;
}

/** Draw a source onto a new canvas (optionally scaled), with high quality smoothing. */
export function toCanvas(src: CanvasImageSource, w?: number, hh?: number): HTMLCanvasElement {
  const s = srcSize(src);
  const W = Math.max(1, Math.round(w ?? s.width));
  const H = Math.max(1, Math.round(hh ?? s.height));
  if (W < s.width / 2 || H < s.height / 2) return resizeHQ(src, W, H);
  const c = createCanvas(W, H);
  const g = ctx2d(c);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(src, 0, 0, W, H);
  return c;
}

/** High quality downscale by repeated halving (avoids aliasing), then a final high-quality step. */
export function resizeHQ(src: CanvasImageSource, w: number, hh: number): HTMLCanvasElement {
  const W = Math.max(1, Math.round(w));
  const H = Math.max(1, Math.round(hh));
  let cur: CanvasImageSource = src;
  let { width: cw, height: ch } = srcSize(src);
  while (cw / 2 >= W * 1.05 && ch / 2 >= H * 1.05) {
    const nw = Math.max(W, Math.floor(cw / 2));
    const nh = Math.max(H, Math.floor(ch / 2));
    const c = createCanvas(nw, nh);
    const g = ctx2d(c);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(cur, 0, 0, nw, nh);
    cur = c;
    cw = nw;
    ch = nh;
  }
  const out = createCanvas(W, H);
  const g = ctx2d(out);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(cur, 0, 0, W, H);
  return out;
}

export function cropCanvas(src: CanvasImageSource, x: number, y: number, w: number, hh: number): HTMLCanvasElement {
  const c = createCanvas(w, hh);
  ctx2d(c).drawImage(src, Math.round(x), Math.round(y), Math.round(w), Math.round(hh), 0, 0, c.width, c.height);
  return c;
}

export function flipCanvas(src: CanvasImageSource, fh: boolean, fv: boolean): HTMLCanvasElement {
  const { width, height } = srcSize(src);
  const c = createCanvas(width, height);
  const g = ctx2d(c);
  g.translate(fh ? width : 0, fv ? height : 0);
  g.scale(fh ? -1 : 1, fv ? -1 : 1);
  g.drawImage(src, 0, 0);
  return c;
}

/**
 * Rotate by any angle (degrees, clockwise).
 * mode 'expand': canvas grows to fit, corners filled with bg (null = transparent).
 * mode 'crop': keep the largest axis-aligned rectangle with no empty corners (straighten).
 * mode 'same': keep the original canvas size.
 */
export function rotateCanvas(
  src: CanvasImageSource,
  deg: number,
  mode: 'expand' | 'crop' | 'same' = 'expand',
  bg: string | null = null,
): HTMLCanvasElement {
  const { width: w, height: hh } = srcSize(src);
  const d = ((deg % 360) + 360) % 360;
  if (d === 0) return toCanvas(src);
  const rad = (d * Math.PI) / 180;
  const quarter = d % 90 === 0;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  let W: number;
  let H: number;
  if (quarter) {
    const odd = (d / 90) % 2 === 1;
    W = odd ? hh : w;
    H = odd ? w : hh;
  } else if (mode === 'expand') {
    W = Math.ceil(w * cos + hh * sin);
    H = Math.ceil(w * sin + hh * cos);
  } else if (mode === 'crop') {
    const r = largestRotatedRect(w, hh, rad);
    W = Math.max(1, Math.floor(r.w));
    H = Math.max(1, Math.floor(r.h));
  } else {
    W = w;
    H = hh;
  }
  const c = createCanvas(W, H);
  const g = ctx2d(c);
  if (bg && !quarter) {
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
  }
  g.imageSmoothingQuality = 'high';
  g.translate(W / 2, H / 2);
  g.rotate(rad);
  g.drawImage(src, -w / 2, -hh / 2);
  return c;
}

/** Largest axis-aligned rectangle inside a w×h rectangle rotated by angle (radians). */
export function largestRotatedRect(w: number, hh: number, angle: number) {
  if (w <= 0 || hh <= 0) return { w: 0, h: 0 };
  const wideW = w >= hh;
  const side_long = wideW ? w : hh;
  const side_short = wideW ? hh : w;
  const sa = Math.abs(Math.sin(angle));
  const ca = Math.abs(Math.cos(angle));
  let wr: number;
  let hr: number;
  if (side_short <= 2 * sa * ca * side_long || Math.abs(sa - ca) < 1e-10) {
    const x = 0.5 * side_short;
    if (wideW) {
      wr = x / sa;
      hr = x / ca;
    } else {
      wr = x / ca;
      hr = x / sa;
    }
  } else {
    const cos2a = ca * ca - sa * sa;
    wr = (w * ca - hh * sa) / cos2a;
    hr = (hh * ca - w * sa) / cos2a;
  }
  return { w: wr, h: hr };
}

/** Paint a canvas onto a solid background (for formats without transparency). */
export function flatten(src: HTMLCanvasElement, bg = '#ffffff'): HTMLCanvasElement {
  const c = createCanvas(src.width, src.height);
  const g = ctx2d(c);
  g.fillStyle = bg;
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(src, 0, 0);
  return c;
}

export function hasTransparency(c: HTMLCanvasElement): boolean {
  const d = ctx2d(c, true).getImageData(0, 0, c.width, c.height).data;
  for (let i = 3; i < d.length; i += 4) if (d[i] < 255) return true;
  return false;
}

/** Bounding box of pixels with alpha > threshold (null if fully transparent). */
export function alphaBounds(c: HTMLCanvasElement, threshold = 8) {
  const { width: w, height: hh } = c;
  const d = ctx2d(c, true).getImageData(0, 0, w, hh).data;
  let x0 = w,
    y0 = hh,
    x1 = -1,
    y1 = -1;
  for (let y = 0; y < hh; y++) {
    let row = y * w * 4 + 3;
    for (let x = 0; x < w; x++, row += 4) {
      if (d[row] > threshold) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        y1 = y;
      }
    }
  }
  if (x1 < 0) return null;
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

// ---------------------------------------------------------------------------
// Colors
// ---------------------------------------------------------------------------
export function hexToRgb(hex: string): [number, number, number] {
  let s = (hex || '').trim().replace(/^#/, '');
  if (s.length === 3) s = s.split('').map((c) => c + c).join('');
  const n = parseInt(s.slice(0, 6), 16);
  if (!Number.isFinite(n)) return [0, 0, 0];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const rgbToHex = (r: number, g: number, b: number) =>
  '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

export function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let hh = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) hh = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) hh = (b - r) / d + 2;
    else hh = (r - g) / d + 4;
    hh /= 6;
  }
  return [Math.round(hh * 360), Math.round(s * 100), Math.round(l * 100)];
}

// ---------------------------------------------------------------------------
// Blur (separable box blur, 3 passes ~ gaussian) on RGBA buffers
// ---------------------------------------------------------------------------
function boxBlurH(src: Uint8ClampedArray, dst: Uint8ClampedArray, w: number, hh: number, r: number) {
  const iarr = 1 / (r + r + 1);
  for (let y = 0; y < hh; y++) {
    const row = y * w * 4;
    for (let ch = 0; ch < 4; ch++) {
      let ti = row + ch;
      let li = ti;
      let ri = ti + r * 4;
      const fv = src[ti];
      const lv = src[row + (w - 1) * 4 + ch];
      let val = (r + 1) * fv;
      for (let j = 0; j < r; j++) val += src[row + Math.min(j, w - 1) * 4 + ch];
      for (let x = 0; x < w; x++) {
        val += (x + r < w ? src[ri] : lv) - (x - r - 1 >= 0 ? src[li] : fv);
        if (x + r < w) ri += 4;
        if (x - r - 1 >= 0) li += 4;
        dst[ti] = val * iarr;
        ti += 4;
      }
    }
  }
}
function boxBlurV(src: Uint8ClampedArray, dst: Uint8ClampedArray, w: number, hh: number, r: number) {
  const iarr = 1 / (r + r + 1);
  const stride = w * 4;
  for (let x = 0; x < w; x++) {
    for (let ch = 0; ch < 4; ch++) {
      const col = x * 4 + ch;
      let ti = col;
      let li = col;
      let ri = col + r * stride;
      const fv = src[col];
      const lv = src[col + (hh - 1) * stride];
      let val = (r + 1) * fv;
      for (let j = 0; j < r; j++) val += src[col + Math.min(j, hh - 1) * stride];
      for (let y = 0; y < hh; y++) {
        val += (y + r < hh ? src[ri] : lv) - (y - r - 1 >= 0 ? src[li] : fv);
        if (y + r < hh) ri += stride;
        if (y - r - 1 >= 0) li += stride;
        dst[ti] = val * iarr;
        ti += stride;
      }
    }
  }
}
/** Approximate gaussian blur of an RGBA buffer, returns a new buffer. */
export function blurRGBA(data: Uint8ClampedArray, w: number, hh: number, radius: number): Uint8ClampedArray {
  const r = Math.max(0, Math.round(radius));
  if (r < 1) return new Uint8ClampedArray(data);
  const a = new Uint8ClampedArray(data);
  const b = new Uint8ClampedArray(data.length);
  const passes = [Math.max(1, Math.round(r * 0.6)), Math.max(1, Math.round(r * 0.6)), Math.max(1, Math.round(r * 0.6))];
  for (const p of passes) {
    boxBlurH(a, b, w, hh, p);
    boxBlurV(b, a, w, hh, p);
  }
  return a;
}

/** Blur a canvas region (used for redaction). */
export function blurCanvas(c: HTMLCanvasElement, radius: number): HTMLCanvasElement {
  const g = ctx2d(c, true);
  const d = g.getImageData(0, 0, c.width, c.height);
  const out = blurRGBA(d.data, c.width, c.height, radius);
  d.data.set(out);
  const res = createCanvas(c.width, c.height);
  ctx2d(res).putImageData(d, 0, 0);
  return res;
}

// ---------------------------------------------------------------------------
// Encoding
// ---------------------------------------------------------------------------
export interface Encoded {
  blob: Blob;
  fmt: OutFmt;
  note?: string;
}

/** Encode a canvas. Formats without alpha are painted on bg. Unsupported formats fall back to PNG. */
export async function encodeCanvas(c: HTMLCanvasElement, fmt: OutFmt, quality = 0.9, bg = '#ffffff'): Promise<Encoded> {
  if (fmt === 'bmp') return { blob: encodeBMP(flatten(c, bg)), fmt };
  if (fmt === 'gif') return { blob: await encodeGIF(c), fmt };
  let note: string | undefined;
  if ((fmt === 'avif' || fmt === 'webp') && !(await canEncode(FMT[fmt].mime))) {
    note = `${FMT[fmt].label} encoding is not supported by this browser, saved as PNG`;
    fmt = 'png';
  }
  const src = fmt === 'jpeg' ? flatten(c, bg) : c;
  const blob = await canvasToBlob(src, FMT[fmt].mime, FMT[fmt].lossy ? Math.max(0.01, Math.min(1, quality)) : undefined);
  return { blob, fmt, note };
}

/** 24-bit uncompressed BMP. */
export function encodeBMP(c: HTMLCanvasElement): Blob {
  const { width: w, height: hh } = c;
  const d = ctx2d(c, true).getImageData(0, 0, w, hh).data;
  const rowSize = Math.ceil((w * 3) / 4) * 4;
  const size = 54 + rowSize * hh;
  const buf = new ArrayBuffer(size);
  const v = new DataView(buf);
  const u = new Uint8Array(buf);
  u[0] = 0x42;
  u[1] = 0x4d;
  v.setUint32(2, size, true);
  v.setUint32(10, 54, true);
  v.setUint32(14, 40, true);
  v.setInt32(18, w, true);
  v.setInt32(22, hh, true);
  v.setUint16(26, 1, true);
  v.setUint16(28, 24, true);
  v.setUint32(34, rowSize * hh, true);
  v.setInt32(38, 2835, true);
  v.setInt32(42, 2835, true);
  for (let y = 0; y < hh; y++) {
    let o = 54 + (hh - 1 - y) * rowSize;
    let i = y * w * 4;
    for (let x = 0; x < w; x++, i += 4) {
      u[o++] = d[i + 2];
      u[o++] = d[i + 1];
      u[o++] = d[i];
    }
  }
  return new Blob([buf], { type: 'image/bmp' });
}

/** Single-frame GIF (256 colors, 1-bit transparency). */
export async function encodeGIF(c: HTMLCanvasElement): Promise<Blob> {
  const { GIFEncoder, quantize, applyPalette } = await import('gifenc');
  const d = ctx2d(c, true).getImageData(0, 0, c.width, c.height).data;
  const alpha = (() => {
    for (let i = 3; i < d.length; i += 4) if (d[i] < 128) return true;
    return false;
  })();
  const format = alpha ? 'rgba4444' : 'rgb565';
  const palette = quantize(d, 256, { format, oneBitAlpha: alpha, clearAlpha: true });
  const index = applyPalette(d, palette, format);
  const enc = GIFEncoder();
  const ti = alpha ? palette.findIndex((p: number[]) => p[3] === 0) : -1;
  enc.writeFrame(index, c.width, c.height, { palette, transparent: ti >= 0, transparentIndex: Math.max(0, ti) });
  enc.finish();
  return new Blob([enc.bytes()], { type: 'image/gif' });
}

// --- PNG (palette) encoder --------------------------------------------------
let CRC_TABLE: Uint32Array | null = null;
export function crc32(bytes: Uint8Array, start = 0, end = bytes.length): number {
  if (!CRC_TABLE) {
    CRC_TABLE = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      CRC_TABLE[n] = c >>> 0;
    }
  }
  let c = 0xffffffff;
  for (let i = start; i < end; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const v = new DataView(out.buffer);
  v.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  v.setUint32(8 + data.length, crc32(out, 4, 8 + data.length));
  return out;
}

async function zlib(data: Uint8Array): Promise<Uint8Array> {
  const cs = new CompressionStream('deflate');
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(cs);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/**
 * Lossy PNG: reduce to at most `colors` (2–256) colors and write an indexed (palette) PNG.
 * Usually 50–80% smaller than a regular PNG for screenshots, logos and graphics.
 */
export async function encodePNGQuantized(c: HTMLCanvasElement, colors = 256, dither = true): Promise<Blob> {
  const { quantize } = await import('gifenc');
  const w = c.width;
  const hh = c.height;
  const data = ctx2d(c, true).getImageData(0, 0, w, hh).data;
  let alpha = false;
  for (let i = 3; i < data.length; i += 4)
    if (data[i] < 255) {
      alpha = true;
      break;
    }
  const n = Math.max(2, Math.min(256, Math.round(colors)));
  const palette: number[][] = quantize(data, n, { format: alpha ? 'rgba4444' : 'rgb565', clearAlpha: true, clearAlphaThreshold: 4 });
  const P = palette.length;
  const pr = new Float32Array(P);
  const pg = new Float32Array(P);
  const pb = new Float32Array(P);
  const pa = new Float32Array(P);
  palette.forEach((p, i) => {
    pr[i] = p[0];
    pg[i] = p[1];
    pb[i] = p[2];
    pa[i] = alpha ? (p[3] ?? 255) : 255;
  });
  const cache = new Int16Array(1 << 19).fill(-1);
  const nearest = (r: number, g: number, b: number, a: number) => {
    const key = ((r >> 3) << 14) | ((g >> 3) << 9) | ((b >> 3) << 4) | (a >> 4);
    let idx = cache[key];
    if (idx >= 0) return idx;
    let best = 1e18;
    idx = 0;
    for (let i = 0; i < P; i++) {
      const dr = pr[i] - r;
      const dg = pg[i] - g;
      const db = pb[i] - b;
      const da = pa[i] - a;
      const dist = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11 + da * da;
      if (dist < best) {
        best = dist;
        idx = i;
      }
    }
    cache[key] = idx;
    return idx;
  };
  const stride = w + 1;
  const raw = new Uint8Array(stride * hh);
  if (dither) {
    let errCur = new Float32Array((w + 2) * 4);
    let errNext = new Float32Array((w + 2) * 4);
    for (let y = 0; y < hh; y++) {
      raw[y * stride] = 0;
      errNext.fill(0);
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const e = (x + 1) * 4;
        const a = data[i + 3];
        const r = clamp255(data[i] + errCur[e]);
        const g = clamp255(data[i + 1] + errCur[e + 1]);
        const b = clamp255(data[i + 2] + errCur[e + 2]);
        const idx = a < 4 ? nearest(0, 0, 0, 0) : nearest(r, g, b, a);
        raw[y * stride + 1 + x] = idx;
        if (a >= 4) {
          const er = r - pr[idx];
          const eg = g - pg[idx];
          const eb = b - pb[idx];
          // Floyd–Steinberg (slightly damped to avoid noisy flat areas)
          const k = 0.85 / 16;
          errCur[e + 4] += er * 7 * k;
          errCur[e + 5] += eg * 7 * k;
          errCur[e + 6] += eb * 7 * k;
          errNext[e - 4] += er * 3 * k;
          errNext[e - 3] += eg * 3 * k;
          errNext[e - 2] += eb * 3 * k;
          errNext[e] += er * 5 * k;
          errNext[e + 1] += eg * 5 * k;
          errNext[e + 2] += eb * 5 * k;
          errNext[e + 4] += er * k;
          errNext[e + 5] += eg * k;
          errNext[e + 6] += eb * k;
        }
      }
      const t = errCur;
      errCur = errNext;
      errNext = t;
    }
  } else {
    for (let y = 0; y < hh; y++) {
      raw[y * stride] = 0;
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        raw[y * stride + 1 + x] = data[i + 3] < 4 ? nearest(0, 0, 0, 0) : nearest(data[i], data[i + 1], data[i + 2], data[i + 3]);
      }
    }
  }
  const ihdr = new Uint8Array(13);
  const iv = new DataView(ihdr.buffer);
  iv.setUint32(0, w);
  iv.setUint32(4, hh);
  ihdr[8] = 8;
  ihdr[9] = 3;
  const plte = new Uint8Array(P * 3);
  palette.forEach((p, i) => {
    plte[i * 3] = p[0];
    plte[i * 3 + 1] = p[1];
    plte[i * 3 + 2] = p[2];
  });
  const parts: Uint8Array[] = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), pngChunk('IHDR', ihdr), pngChunk('PLTE', plte)];
  if (alpha) {
    let last = -1;
    for (let i = 0; i < P; i++) if (pa[i] < 255) last = i;
    if (last >= 0) parts.push(pngChunk('tRNS', Uint8Array.from({ length: last + 1 }, (_, i) => pa[i])));
  }
  parts.push(pngChunk('IDAT', await zlib(raw)), pngChunk('IEND', new Uint8Array(0)));
  return new Blob(parts as BlobPart[], { type: 'image/png' });
}

const clamp255 = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);

// ---------------------------------------------------------------------------
// Misc
// ---------------------------------------------------------------------------
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
/** "16:9" style ratio for a size, approximating to common ratios when close. */
export function ratioLabel(w: number, hh: number): string {
  if (!w || !hh) return '—';
  const g = gcd(w, hh);
  const a = w / g;
  const b = hh / g;
  if (a <= 50 && b <= 50) return `${a}:${b}`;
  const r = w / hh;
  const common: [number, number][] = [
    [1, 1], [4, 3], [3, 4], [3, 2], [2, 3], [16, 9], [9, 16], [16, 10], [10, 16], [5, 4], [4, 5], [21, 9], [2, 1], [1, 2], [5, 3], [3, 5], [7, 5], [5, 7],
  ];
  for (const [x, y] of common) if (Math.abs(r - x / y) / (x / y) < 0.01) return `≈ ${x}:${y}`;
  return `${r.toFixed(3)}:1`;
}

/** Parse "16:9", "4x5", "1.5" into a ratio number (w/h); null if invalid. */
export function parseRatio(s: string): number | null {
  const m = /^\s*(\d+(?:\.\d+)?)\s*[:x×/]\s*(\d+(?:\.\d+)?)\s*$/i.exec(s);
  if (m) {
    const r = Number(m[1]) / Number(m[2]);
    return Number.isFinite(r) && r > 0 ? r : null;
  }
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Fit (w,h) inside (mw,mh) keeping aspect. */
export function fitInside(w: number, hh: number, mw: number, mh: number) {
  const s = Math.min(mw / w, mh / hh);
  return { w: Math.max(1, Math.round(w * s)), h: Math.max(1, Math.round(hh * s)), s };
}

/** Rounded rectangle path; r is one radius or [tl, tr, br, bl]. */
export function roundRectPath(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number | number[]) {
  const rr = (Array.isArray(r) ? r : [r, r, r, r]).map((v) => Math.max(0, Math.min(v, w / 2, h / 2)));
  g.beginPath();
  g.moveTo(x + rr[0], y);
  g.lineTo(x + w - rr[1], y);
  g.arcTo(x + w, y, x + w, y + rr[1], rr[1]);
  g.lineTo(x + w, y + h - rr[2]);
  g.arcTo(x + w, y + h, x + w - rr[2], y + h, rr[2]);
  g.lineTo(x + rr[3], y + h);
  g.arcTo(x, y + h, x, y + h - rr[3], rr[3]);
  g.lineTo(x, y + rr[0]);
  g.arcTo(x, y, x + rr[0], y, rr[0]);
  g.closePath();
}
