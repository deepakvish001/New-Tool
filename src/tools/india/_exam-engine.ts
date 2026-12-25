/** Shared encoding helpers for exam and visa form uploads: exact pixels, KB range, DPI, name/date strip. */
import { canvasToBlob, createCanvas } from '../../lib/ui';
import { setJpegDpi } from '../images/_a-meta';

export type LenUnit = 'px' | 'cm' | 'mm';

export function toPx(v: number, unit: LenUnit, dpi: number): number {
  if (unit === 'px') return Math.round(v);
  return Math.round(((unit === 'cm' ? v * 10 : v) / 25.4) * dpi);
}
export function fromPx(px: number, unit: LenUnit, dpi: number): number {
  if (unit === 'px') return Math.round(px);
  const mm = (px / dpi) * 25.4;
  return Math.round((unit === 'cm' ? mm / 10 : mm) * 100) / 100;
}

/**
 * Some portals count 1 KB as 1000 bytes and others as 1024. The byte range returned here
 * satisfies both definitions whenever the limits leave enough room.
 */
export function safeBand(minKB: number, maxKB: number): { lo: number; hi: number } {
  // Aim 2% above the minimum: some portals reject a file that is exactly at the limit.
  let lo = Math.round(Math.max(0, minKB) * 1024 * 1.02);
  let hi = Math.round(maxKB * 1000);
  if (hi < lo + 200) hi = Math.round(maxKB * 1024);
  if (lo > hi) lo = Math.min(hi, Math.round(minKB * 1024));
  return { lo, hi };
}
export const kb = (bytes: number) => `${(bytes / 1024).toFixed(bytes < 102400 ? 1 : 0)} KB`;

export interface Fitted {
  blob: Blob;
  quality: number;
  padded: number;
  /** False when even the lowest quality is above the maximum. */
  ok: boolean;
}

/** Add harmless JPEG comment segments so a very small file reaches a portal's minimum size. */
function padJpeg(b: Uint8Array, target: number): Uint8Array {
  let need = target - b.length;
  if (need <= 0) return b;
  // Keep the JFIF header first: insert after APP0.
  const at = b[2] === 0xff && b[3] === 0xe0 ? 4 + ((b[4] << 8) | b[5]) : 2;
  const parts: Uint8Array[] = [b.subarray(0, at)];
  while (need > 0) {
    const n = Math.max(1, Math.min(60000, need - 4));
    const seg = new Uint8Array(n + 4).fill(0x20);
    seg[0] = 0xff;
    seg[1] = 0xfe;
    seg[2] = (n + 2) >> 8;
    seg[3] = (n + 2) & 255;
    parts.push(seg);
    need -= seg.length;
  }
  parts.push(b.subarray(at));
  const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

/** Encode a canvas as JPEG at the highest quality that stays inside the byte range. */
export async function encodeToRange(c: HTMLCanvasElement, lo: number, hi: number, dpi: number): Promise<Fitted> {
  const budget = hi - 32; // room for a JFIF header if the encoder did not write one
  let best: Blob | null = null;
  let quality = 0.98;
  const top = await canvasToBlob(c, 'image/jpeg', 0.98);
  if (top.size <= budget) best = top;
  else {
    let a = 0.03;
    let z = 0.98;
    const low = await canvasToBlob(c, 'image/jpeg', a);
    if (low.size > budget) {
      const bytes = setJpegDpi(new Uint8Array(await low.arrayBuffer()), dpi);
      return { blob: new Blob([bytes as BlobPart], { type: 'image/jpeg' }), quality: a, padded: 0, ok: false };
    }
    best = low;
    quality = a;
    for (let i = 0; i < 8; i++) {
      const m = (a + z) / 2;
      const b = await canvasToBlob(c, 'image/jpeg', m);
      if (b.size <= budget) {
        best = b;
        quality = m;
        a = m;
      } else z = m;
    }
  }
  const raw = setJpegDpi(new Uint8Array(await best.arrayBuffer()), dpi);
  const bytes = padJpeg(raw, lo);
  return { blob: new Blob([bytes as BlobPart], { type: 'image/jpeg' }), quality, padded: bytes.length - raw.length, ok: bytes.length <= hi };
}

/** White strip with centred black text lines (name, date) filling the given rectangle. */
export function drawStrip(g: CanvasRenderingContext2D, x: number, y: number, w: number, hh: number, lines: string[]) {
  g.save();
  g.fillStyle = '#ffffff';
  g.fillRect(x, y, w, hh);
  g.fillStyle = '#000000';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const slot = hh / Math.max(1, lines.length);
  lines.forEach((t, i) => {
    let size = Math.max(6, slot * 0.72);
    const font = (s: number) => `600 ${s}px Arial, "Noto Sans", "Noto Sans Devanagari", sans-serif`;
    g.font = font(size);
    const m = g.measureText(t).width;
    if (m > w * 0.94) size *= (w * 0.94) / m;
    g.font = font(size);
    g.fillText(t, x + w / 2, y + slot * (i + 0.5));
  });
  g.restore();
}

export function rotate90(src: HTMLCanvasElement, turns: number): HTMLCanvasElement {
  const t = ((turns % 4) + 4) % 4;
  if (!t) return src;
  const c = createCanvas(t % 2 ? src.height : src.width, t % 2 ? src.width : src.height);
  const g = c.getContext('2d')!;
  g.translate(c.width / 2, c.height / 2);
  g.rotate((t * Math.PI) / 2);
  g.drawImage(src, -src.width / 2, -src.height / 2);
  return c;
}

/** "2026-12-25" -> "25-12-2026" (the order Indian forms use). */
export const dmy = (iso: string) => (/^\d{4}-\d\d-\d\d$/.test(iso) ? iso.split('-').reverse().join('-') : iso);
export function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
