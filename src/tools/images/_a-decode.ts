/**
 * Decode any image file the browser can show, plus HEIC/HEIF (via heic2any) and ICO/CUR (own parser).
 */
import { loadImage, canvasToBlob, createCanvas } from '../../lib/ui';
import { isIco, parseIco } from './_a-ico';
import { toCanvas } from './_a-img';

export interface Decoded {
  source: CanvasImageSource;
  width: number;
  height: number;
  /** URL usable in <img> (object URL; revoke with release()). */
  url: string;
  /** Detected kind for messages. */
  kind: string;
  release(): void;
}

export function isHeic(b: Uint8Array, name = ''): boolean {
  if (/\.(heic|heif|hif)$/i.test(name)) return true;
  if (b.length < 12) return false;
  const box = String.fromCharCode(b[4], b[5], b[6], b[7]);
  const brand = String.fromCharCode(b[8], b[9], b[10], b[11]);
  return box === 'ftyp' && /^(heic|heix|hevc|hevx|heim|heis|mif1|msf1|mif2)$/.test(brand);
}

export const IMAGE_ACCEPT = 'image/*,.heic,.heif,.ico,.cur,.avif,.webp,.bmp,.svg,.jfif';

/** Convert HEIC/HEIF to a PNG or JPEG blob (first image; set all=true to get every image). */
export async function heicToBlobs(file: Blob, type: 'image/png' | 'image/jpeg' = 'image/png', quality = 0.92, all = false): Promise<Blob[]> {
  const mod: any = await import('heic2any');
  const heic2any = mod.default ?? mod;
  try {
    const out = await heic2any({ blob: file, toType: type, quality, multiple: all ? true : undefined });
    return Array.isArray(out) ? out : [out];
  } catch (e: any) {
    const msg = e?.message || (typeof e === 'string' ? e : '');
    throw new Error('Could not read this HEIC/HEIF image' + (msg ? `: ${msg}` : '.'));
  }
}

function svgSize(text: string): { w: number; h: number } | null {
  const m = /<svg\b[^>]*>/i.exec(text);
  if (!m) return null;
  const tag = m[0];
  const num = (attr: string) => {
    const r = new RegExp(`\\s${attr}\\s*=\\s*["']\\s*([\\d.]+)\\s*(px)?\\s*["']`, 'i').exec(tag);
    return r ? Number(r[1]) : NaN;
  };
  let w = num('width');
  let hh = num('height');
  const vb = /viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)\s*["']/i.exec(tag);
  if (vb) {
    const vw = Number(vb[1]);
    const vh = Number(vb[2]);
    if (!Number.isFinite(w) && !Number.isFinite(hh)) {
      w = vw;
      hh = vh;
    } else if (!Number.isFinite(w)) w = (hh * vw) / vh;
    else if (!Number.isFinite(hh)) hh = (w * vh) / vw;
  }
  if (Number.isFinite(w) && Number.isFinite(hh) && w > 0 && hh > 0) return { w, h: hh };
  return null;
}

export async function decodeImage(file: File | Blob, name = (file as File).name ?? ''): Promise<Decoded> {
  const head = new Uint8Array(await file.slice(0, 64).arrayBuffer());
  if (isIco(head) || /\.(ico|cur)$/i.test(name)) {
    const entries = parseIco(await file.arrayBuffer());
    const best = entries.reduce((a, b) => (b.width * b.height > a.width * a.height || (b.width * b.height === a.width * a.height && b.bpp > a.bpp) ? b : a));
    const c = await best.decode();
    const url = URL.createObjectURL(await canvasToBlob(c));
    return { source: c, width: c.width, height: c.height, url, kind: 'ICO', release: () => URL.revokeObjectURL(url) };
  }
  const heic = isHeic(head, name);
  if (!heic) {
    const isSvg = file.type === 'image/svg+xml' || /\.svg$/i.test(name) || /<svg|<\?xml/i.test(new TextDecoder().decode(head));
    const img = await loadImage(file);
    let w = img.naturalWidth;
    let hh = img.naturalHeight;
    if (isSvg) {
      const size = svgSize(await file.slice(0, 4096).text());
      if (size) {
        w = Math.round(size.w);
        hh = Math.round(size.h);
      }
      if (!w || !hh) {
        w = 512;
        hh = 512;
      }
    }
    if (!w || !hh) throw new Error('This image has no size and cannot be processed.');
    return { source: img, width: w, height: hh, url: img.src, kind: isSvg ? 'SVG' : (file.type.split('/')[1] || 'image').toUpperCase(), release: () => URL.revokeObjectURL(img.src) };
  }
  // HEIC: try the browser first (Safari decodes it natively), then heic2any.
  try {
    const img = await loadImage(file);
    if (img.naturalWidth) return { source: img, width: img.naturalWidth, height: img.naturalHeight, url: img.src, kind: 'HEIC', release: () => URL.revokeObjectURL(img.src) };
  } catch {
    /* fall through */
  }
  const [png] = await heicToBlobs(file, 'image/png');
  const img = await loadImage(png);
  return { source: img, width: img.naturalWidth, height: img.naturalHeight, url: img.src, kind: 'HEIC', release: () => URL.revokeObjectURL(img.src) };
}

/** Draw a decoded image to a canvas at (w, h) (defaults to its size). SVGs are rasterized directly at that size. */
export function decodedToCanvas(d: Decoded, w = d.width, hh = d.height): HTMLCanvasElement {
  if (d.kind === 'SVG') {
    const c = createCanvas(w, hh);
    const g = c.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    g.drawImage(d.source, 0, 0, c.width, c.height);
    return c;
  }
  return toCanvas(d.source, w, hh);
}
