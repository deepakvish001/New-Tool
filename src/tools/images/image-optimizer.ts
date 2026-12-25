import { batchImageTool } from './_a-batch';
import { shrinkTo } from './_a-presets';
import { encodeCanvas, ctx2d, type OutFmt } from './_a-img';
import { createCanvas } from '../../lib/ui';

const TARGET: Record<string, number> = { high: 42, balanced: 38.5, small: 35 };

async function pixels(blob: Blob, w: number, h: number): Promise<Uint8ClampedArray> {
  const bmp = await createImageBitmap(blob);
  const c = createCanvas(w, h);
  ctx2d(c, true).drawImage(bmp, 0, 0, w, h);
  bmp.close?.();
  return ctx2d(c, true).getImageData(0, 0, w, h).data;
}

/** PSNR of the luminance channel between two RGBA buffers (alpha-weighted). */
function psnr(a: Uint8ClampedArray, b: Uint8ClampedArray): number {
  let sum = 0;
  let n = 0;
  for (let i = 0; i < a.length; i += 8) {
    const al = a[i + 3] / 255;
    if (al < 0.05) continue;
    const ya = 0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2];
    const yb = 0.299 * b[i] + 0.587 * b[i + 1] + 0.114 * b[i + 2];
    const d = (ya - yb) * al;
    sum += d * d;
    n++;
  }
  if (!n) return 99;
  const mse = sum / n;
  return mse <= 1e-9 ? 99 : 10 * Math.log10((255 * 255) / mse);
}

export default batchImageTool({
  options: [
    {
      key: 'goal',
      label: 'Optimize for',
      type: 'segmented',
      options: [
        { value: 'high', label: 'Best quality' },
        { value: 'balanced', label: 'Balanced' },
        { value: 'small', label: 'Smallest' },
      ],
      default: 'balanced',
      hint: 'The quality is picked per image by measuring how much it changes.',
    },
    {
      key: 'fmt',
      label: 'Format',
      type: 'select',
      options: [
        { value: 'webp', label: 'WebP (recommended for websites)' },
        { value: 'avif', label: 'AVIF (smaller, if your browser supports it)' },
        { value: 'jpeg', label: 'JPG (works everywhere)' },
      ],
      default: 'webp',
    },
    {
      key: 'maxdim',
      label: 'Maximum size',
      type: 'select',
      options: [
        { value: '0', label: 'Keep dimensions' },
        { value: '3840', label: '3840 px (4K)' },
        { value: '2560', label: '2560 px' },
        { value: '1920', label: '1920 px (Full HD)' },
        { value: '1280', label: '1280 px' },
        { value: '1024', label: '1024 px' },
      ],
      default: '2560',
    },
  ],
  process: (src, o, info) => shrinkTo(src, Number(o.maxdim), info.scale),
  encode: async (out, o) => {
    const fmt = o.fmt as OutFmt;
    const target = TARGET[o.goal] ?? 38.5;
    const ref = ctx2d(out, true).getImageData(0, 0, out.width, out.height).data;
    let lo = 0.3;
    let hi = 0.96;
    let best: { blob: Blob; q: number; p: number; fmt: OutFmt; note?: string } | null = null;
    for (let i = 0; i < 6; i++) {
      const q = (lo + hi) / 2;
      const r = await encodeCanvas(out, fmt, q);
      if (r.fmt !== fmt) return { blob: r.blob, fmt: r.fmt, note: r.note };
      const p = psnr(ref, await pixels(r.blob, out.width, out.height));
      if (p >= target) {
        best = { blob: r.blob, q, p, fmt: r.fmt };
        hi = q;
      } else lo = q;
    }
    if (!best) {
      const r = await encodeCanvas(out, fmt, 0.96);
      return { blob: r.blob, fmt: r.fmt, note: 'Needed maximum quality to keep this image clean.' };
    }
    return { blob: best.blob, fmt: best.fmt, note: `Quality ${Math.round(best.q * 100)}% picked automatically (${best.p.toFixed(1)} dB)` };
  },
  fixedFormat: true,
  defaultFormat: 'webp',
  quality: false,
  keepSmaller: 'any-format',
  showBg: false,
  previewMode: 'encoded',
  compare: true,
  auto: true,
  suffix: '-optimized',
  zipName: 'optimized-images.zip',
  previewHint: 'Smart quality: each image gets the lowest quality that still looks the same.',
});
