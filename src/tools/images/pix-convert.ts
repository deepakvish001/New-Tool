/** Converters and file-level tools: SVG, WebP to GIF, TIFF, minimum file size, date stamp. */
import { fileTool, imageTool } from '../../lib/factories';
import type { ToolMount } from '../types';
import { baseName, createCanvas, formatBytes, h, notice, previewBox, replaceExt } from '../../lib/ui';
import { batchImageTool } from './_a-batch';
import { decodedToCanvas } from './_a-decode';
import { exifr } from './_a-exif';
import { pngChunk } from './_a-img';
import { encodeAs, fileToCanvas } from './_pix-editor';
import { ctxOf, fromPixels, limited, pixels, rgba, scaled } from './_pix-core';
import { decodeTiff } from './_pix-tiff';

// --- SVG -------------------------------------------------------------------
function svgTo(fmt: 'jpeg' | 'webp'): ToolMount {
  const ext = fmt === 'jpeg' ? 'JPG' : 'WebP';
  return batchImageTool({
    options: [
      {
        key: 'mode',
        label: 'Output size',
        type: 'segmented',
        options: [
          { value: 'scale', label: 'Scale' },
          { value: 'width', label: 'Width' },
        ],
        default: 'scale',
      },
      { key: 'scale', label: 'Scale', type: 'select', options: ['0.5', '1', '2', '3', '4', '8'].map((v) => ({ value: v, label: `${v}×` })), default: '2', showIf: (v) => v.mode === 'scale' },
      { key: 'width', label: 'Width (px)', type: 'number', min: 1, max: 16000, step: 1, default: 1200, showIf: (v) => v.mode === 'width' },
      ...(fmt === 'webp' ? ([{ key: 'transparent', label: 'Keep transparency', type: 'checkbox', default: true }] as const) : []),
      {
        key: 'bg',
        label: 'Background color',
        type: 'color',
        default: '#ffffff',
        hint: fmt === 'jpeg' ? 'JPG cannot be transparent, so empty areas get this color.' : undefined,
        showIf: (v) => fmt === 'jpeg' || !v.transparent,
      },
    ],
    process: (_src, o, info) => {
      const d = info.item.dec;
      let k = Number(o.scale);
      if (o.mode === 'width') {
        if (!(Number(o.width) > 0)) throw new Error('Enter a width in pixels.');
        k = Number(o.width) / d.width;
      }
      const w = d.width * k;
      const hh = d.height * k;
      if (w * hh > 120e6 || w > 16384 || hh > 16384) throw new Error(`${Math.round(w)} × ${Math.round(hh)} px is too large for the browser. Choose a smaller size.`);
      const c = decodedToCanvas(d, Math.max(1, Math.round(w * info.scale)), Math.max(1, Math.round(hh * info.scale)));
      if (fmt === 'jpeg' || !o.transparent) {
        const g = ctxOf(c);
        g.globalCompositeOperation = 'destination-over';
        g.fillStyle = o.bg;
        g.fillRect(0, 0, c.width, c.height);
      }
      return c;
    },
    accept: '.svg,image/svg+xml',
    formats: [fmt],
    defaultFormat: fmt,
    allowSame: false,
    quality: 0.92,
    previewMode: 'encoded',
    suffix: '',
    zipName: `svg-to-${ext.toLowerCase()}.zip`,
    dropLabel: 'Drop SVG files here or click to choose',
    dropHint: 'One or many SVG files · Rendered on your device',
    previewHint: 'External images and web fonts referenced by the SVG are not loaded.',
    describe: (r) => `Output ${r.width} × ${r.height} px`,
  });
}

// --- WebP -> GIF -----------------------------------------------------------
interface Frame {
  canvas: HTMLCanvasElement;
  delay: number;
}

function isAnimatedWebp(b: Uint8Array): boolean {
  const tag = (i: number) => String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]);
  return b.length > 30 && tag(0) === 'RIFF' && tag(8) === 'WEBP' && tag(12) === 'VP8X' && (b[20] & 2) !== 0;
}

async function webpFrames(file: File, maxEdge: number, note: (s: string) => void): Promise<Frame[]> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const Decoder = (globalThis as any).ImageDecoder;
  if (isAnimatedWebp(bytes)) {
    if (!Decoder) note(`${file.name}: this browser cannot read animated WebP frames, so only the first frame was converted. Chrome and Edge can convert the whole animation.`);
    else {
      const dec = new Decoder({ data: bytes, type: 'image/webp' });
      try {
        await dec.tracks.ready;
        await dec.completed;
        const n = Math.min(dec.tracks.selectedTrack.frameCount, 600);
        const frames: Frame[] = [];
        for (let i = 0; i < n; i++) {
          const { image } = await dec.decode({ frameIndex: i });
          const s = Math.min(1, maxEdge / Math.max(image.displayWidth, image.displayHeight));
          const c = createCanvas(image.displayWidth * s, image.displayHeight * s);
          const g = ctxOf(c);
          g.imageSmoothingQuality = 'high';
          g.drawImage(image, 0, 0, c.width, c.height);
          frames.push({ canvas: c, delay: (image.duration ?? 100000) / 1000 });
          image.close();
        }
        if (frames.length) return frames;
      } finally {
        dec.close();
      }
    }
  }
  return [{ canvas: limited(await fileToCanvas(file), maxEdge), delay: 100 }];
}

function hasClear(c: HTMLCanvasElement): boolean {
  const d = pixels(c).data;
  for (let i = 3; i < d.length; i += 4) if (d[i] < 128) return true;
  return false;
}

const webpToGif = fileTool({
  accept: '.webp,image/webp',
  multiple: true,
  label: 'Drop WebP files here or click to choose',
  hint: 'Animated and still WebP · Files stay on your device',
  runLabel: 'Convert to GIF',
  options: [
    {
      key: 'size',
      label: 'Longest side',
      type: 'select',
      options: [
        { value: '99999', label: 'Original size' },
        { value: '800', label: 'Up to 800 px' },
        { value: '480', label: 'Up to 480 px' },
        { value: '320', label: 'Up to 320 px' },
      ],
      default: '800',
    },
    { key: 'colors', label: 'Colors', type: 'range', min: 16, max: 256, step: 8, default: 256, hint: 'Fewer colors make a smaller file.' },
    { key: 'speed', label: 'Speed', type: 'range', min: 25, max: 400, step: 25, default: 100, unit: '%' },
    { key: 'clear', label: 'Keep transparency', type: 'checkbox', default: true, hint: 'GIF pixels are either solid or clear, so soft edges become hard.' },
    { key: 'bg', label: 'Background color', type: 'color', default: '#ffffff', showIf: (v) => !v.clear },
  ],
  run: async (files, o, api) => {
    const { GIFEncoder, quantize, applyPalette } = await import('gifenc');
    const out: { name: string; blob: Blob }[] = [];
    const notes: string[] = [];
    let total = 0;
    for (let f = 0; f < files.length; f++) {
      const frames = await webpFrames(files[f], Number(o.size), (s) => notes.push(s));
      const enc = GIFEncoder();
      // Once any frame has clear pixels, every frame must be erased before the next one is drawn;
      // otherwise an older frame would show through the clear parts.
      const erase = frames.length > 1 && o.clear && frames.some((x) => hasClear(x.canvas));
      for (let i = 0; i < frames.length; i++) {
        if (api.signal.aborted) return;
        api.progress((f + i / frames.length) / files.length, `${files[f].name}: frame ${i + 1} of ${frames.length}`);
        if (i % 4 === 0) await new Promise((r) => setTimeout(r, 0));
        const c = frames[i].canvas;
        const g = ctxOf(c);
        if (!o.clear) {
          g.globalCompositeOperation = 'destination-over';
          g.fillStyle = o.bg;
          g.fillRect(0, 0, c.width, c.height);
          g.globalCompositeOperation = 'source-over';
        }
        const d = g.getImageData(0, 0, c.width, c.height).data;
        let clear = false;
        for (let k = 3; k < d.length; k += 4) {
          if (d[k] < 128) {
            clear = true;
            d[k - 3] = d[k - 2] = d[k - 1] = 0;
          }
          d[k] = d[k] < 128 ? 0 : 255;
        }
        const n = Math.max(2, Math.min(o.colors, 255));
        const pal = quantize(d, clear ? n : o.colors, { format: 'rgb565' }) as number[][];
        const index = applyPalette(d, pal as any, 'rgb565');
        let ti = 0;
        if (clear) {
          ti = pal.length;
          pal.push([0, 0, 0]);
          for (let k = 0; k < index.length; k++) if (d[k * 4 + 3] === 0) index[k] = ti;
        }
        enc.writeFrame(index, c.width, c.height, {
          palette: pal as any,
          // GIF viewers slow down delays under 20 ms, so never go below that.
          delay: Math.max(20, Math.round(frames[i].delay / (o.speed / 100))),
          transparent: clear,
          transparentIndex: ti,
          dispose: erase ? 2 : -1,
          repeat: 0,
        });
        total++;
      }
      enc.finish();
      out.push({ name: replaceExt(files[f].name, 'gif'), blob: new Blob([enc.bytes() as BlobPart], { type: 'image/gif' }) });
    }
    const url = URL.createObjectURL(out[0].blob);
    api.ctx.signal.addEventListener('abort', () => URL.revokeObjectURL(url));
    return {
      files: out,
      zipName: 'webp-to-gif.zip',
      stats: [
        { label: 'Files', value: out.length },
        { label: 'Frames', value: total },
        { label: 'Total size', value: formatBytes(out.reduce((a, b) => a + b.blob.size, 0)) },
      ],
      element: h('div', { class: 'tk-col' }, ...notes.map((n) => notice(n, 'warn')), previewBox(h('img', { src: url, alt: 'First GIF result' }))),
    };
  },
});

// --- TIFF ------------------------------------------------------------------
function orient(c: HTMLCanvasElement, o: number): HTMLCanvasElement {
  if (o < 2 || o > 8) return c;
  const w = c.width;
  const hh = c.height;
  const out = o > 4 ? createCanvas(hh, w) : createCanvas(w, hh);
  const g = ctxOf(out);
  const m: Record<number, [number, number, number, number, number, number]> = {
    2: [-1, 0, 0, 1, w, 0],
    3: [-1, 0, 0, -1, w, hh],
    4: [1, 0, 0, -1, 0, hh],
    5: [0, 1, 1, 0, 0, 0],
    6: [0, 1, -1, 0, hh, 0],
    7: [0, -1, -1, 0, hh, w],
    8: [0, -1, 1, 0, 0, w],
  };
  g.setTransform(...m[o]);
  g.drawImage(c, 0, 0);
  return out;
}

const tiffToJpg = fileTool({
  accept: '.tif,.tiff,image/tiff',
  multiple: true,
  label: 'Drop TIFF files here or click to choose',
  hint: 'TIF and TIFF, one or many pages · Files stay on your device',
  runLabel: 'Convert',
  options: [
    {
      key: 'fmt',
      label: 'Format',
      type: 'segmented',
      options: [
        { value: 'jpeg', label: 'JPG' },
        { value: 'png', label: 'PNG' },
      ],
      default: 'jpeg',
    },
    { key: 'q', label: 'Quality', type: 'range', min: 40, max: 100, default: 92, unit: '%', showIf: (v) => v.fmt === 'jpeg' },
    {
      key: 'max',
      label: 'Longest side',
      type: 'select',
      options: [
        { value: '0', label: 'Original size' },
        { value: '4000', label: 'Up to 4000 px' },
        { value: '2000', label: 'Up to 2000 px' },
        { value: '1200', label: 'Up to 1200 px' },
      ],
      default: '0',
    },
  ],
  run: async (files, o, api) => {
    const out: { name: string; blob: Blob }[] = [];
    let first: HTMLCanvasElement | null = null;
    const bad: string[] = [];
    for (let f = 0; f < files.length; f++) {
      api.progress(f / files.length, `Reading ${files[f].name}`);
      await new Promise((r) => setTimeout(r, 0));
      try {
        const pages = await decodeTiff(await files[f].arrayBuffer());
        for (let i = 0; i < pages.length; i++) {
          const p = pages[i];
          let c = orient(fromPixels(new ImageData(p.data as any, p.width, p.height)), p.orientation);
          if (Number(o.max)) c = limited(c, Number(o.max));
          first ??= c;
          const { blob, ext } = await encodeAs(c, o.fmt, o.q / 100);
          out.push({ name: `${baseName(files[f].name)}${pages.length > 1 ? `-page-${i + 1}` : ''}.${ext}`, blob });
        }
      } catch (e: any) {
        bad.push(`${files[f].name}: ${e?.message ?? e}`);
      }
    }
    if (!out.length) throw new Error(bad.join(' '));
    return {
      files: out,
      zipName: 'tiff-converted.zip',
      element: h('div', { class: 'tk-col' }, ...bad.map((b) => notice(`Skipped ${b}`, 'warn')), first ? previewBox(limited(first, 1000)) : null),
    };
  },
});

// --- reach a minimum KB ----------------------------------------------------
/** Insert JPEG comment segments (after the APP headers) until the file is exactly `target` bytes long. */
export function padJpeg(b: Uint8Array, target: number): Uint8Array {
  let need = target - b.length;
  if (need <= 0) return b;
  let at = 2;
  while (at + 4 < b.length && b[at] === 0xff && b[at + 1] >= 0xe0 && b[at + 1] <= 0xef) at += 2 + ((b[at + 2] << 8) | b[at + 3]);
  need = Math.max(4, need);
  const pad = new Uint8Array(need).fill(0x20);
  let p = 0;
  while (p < need) {
    let seg = Math.min(65537, need - p);
    // Never leave a tail too short to hold its own 4-byte header.
    if (need - p - seg > 0 && need - p - seg < 4) seg -= 4;
    pad.set([0xff, 0xfe, ((seg - 2) >> 8) & 255, (seg - 2) & 255], p);
    p += seg;
  }
  const out = new Uint8Array(b.length + need);
  out.set(b.subarray(0, at));
  out.set(pad, at);
  out.set(b.subarray(at), at + need);
  return out;
}

export function padPng(b: Uint8Array, target: number): Uint8Array {
  const need = target - b.length;
  if (need <= 0) return b;
  const text = new Uint8Array(Math.max(8, need - 12)).fill(0x20);
  text.set([0x43, 0x6f, 0x6d, 0x6d, 0x65, 0x6e, 0x74, 0]); // "Comment\0"
  const chunk = pngChunk('tEXt', text);
  const end = b.length - 12; // before IEND
  const out = new Uint8Array(b.length + chunk.length);
  out.set(b.subarray(0, end));
  out.set(chunk, end);
  out.set(b.subarray(end), end + chunk.length);
  return out;
}

const isJpeg = (b: Uint8Array) => b[0] === 0xff && b[1] === 0xd8;
const isPng = (b: Uint8Array) =>
  b[0] === 0x89 && b[1] === 0x50 && b.length > 20 && String.fromCharCode(...b.subarray(b.length - 8, b.length - 4)) === 'IEND';

const sizeIncrease = fileTool({
  accept: 'image/*,.heic,.heif',
  multiple: true,
  label: 'Drop the images that are too small, or click to choose',
  hint: 'JPG and PNG keep their format; other images become JPG · Files stay on your device',
  runLabel: 'Increase file size',
  options: [
    { key: 'kb', label: 'Minimum size (KB)', type: 'number', min: 1, max: 20480, step: 1, default: 100, hint: 'The result is this size or slightly larger. 1 KB = 1024 bytes.' },
    {
      key: 'method',
      label: 'Method',
      type: 'select',
      options: [
        { value: 'pad', label: 'Keep pixels unchanged, add filler data' },
        { value: 'enlarge', label: 'Enlarge the picture first, then fill the rest' },
      ],
      default: 'pad',
      hint: 'Use "Enlarge" when a website compresses the file again and the filler disappears.',
    },
    { key: 'max', label: 'Largest side allowed (px)', type: 'number', min: 100, max: 8000, step: 1, default: 3000, showIf: (v) => v.method === 'enlarge' },
  ],
  run: async (files, o, api) => {
    const kb = Number(o.kb);
    if (!Number.isFinite(kb) || kb < 1 || kb > 20480) throw new Error('Enter a minimum size between 1 and 20480 KB.');
    const max = Number(o.max);
    if (o.method === 'enlarge' && !(max >= 100 && max <= 8000)) throw new Error('Enter a largest side between 100 and 8000 px.');
    const target = Math.ceil(kb * 1024);
    const out: { name: string; blob: Blob }[] = [];
    const rows: (string | number)[][] = [];
    for (let f = 0; f < files.length; f++) {
      const file = files[f];
      api.progress(f / files.length, file.name);
      let b = new Uint8Array(await file.arrayBuffer());
      let png = isPng(b);
      let how = 'Filler data, same pixels';
      if (b.length >= target) how = 'Already large enough';
      else {
        if (!isJpeg(b) && !png) {
          b = new Uint8Array(await (await encodeAs(await fileToCanvas(file), 'jpeg', 1)).blob.arrayBuffer());
          how = 'Converted to JPG, then filled';
        }
        if (o.method === 'enlarge' && b.length < target) {
          const src = await fileToCanvas(file);
          let c = src;
          let k = 1;
          let under = 1;
          for (let step = 0; step < 12; step++) {
            const next = new Uint8Array(await (await encodeAs(c, png ? 'png' : 'jpeg', 1)).blob.arrayBuffer());
            if (next.length > b.length) b = next;
            if (next.length >= target) {
              // Overshooting could break the form's maximum, so come back down close to the target.
              let lo = png ? under : 0.3;
              let hi = png ? k : 1;
              for (let t = 0; t < 7 && b.length > target * 1.04 && hi > lo; t++) {
                const mid = (lo + hi) / 2;
                const cv = png ? scaled(src, src.width * mid, src.height * mid) : c;
                const tryB = new Uint8Array(await (await encodeAs(cv, png ? 'png' : 'jpeg', png ? 1 : mid)).blob.arrayBuffer());
                if (tryB.length >= target) {
                  b = tryB;
                  c = cv;
                  hi = mid;
                } else lo = mid;
              }
              break;
            }
            under = k;
            const grow = Math.min(k * Math.min(1.8, Math.max(1.12, Math.sqrt(target / next.length))), max / Math.max(src.width, src.height));
            if (grow <= k * 1.001) break;
            k = grow;
            c = scaled(src, src.width * k, src.height * k);
          }
          how = c.width > src.width ? `Enlarged to ${c.width} × ${c.height} px` : 'Saved at higher quality';
        }
        png = isPng(b);
        if (b.length < target) b = (png ? padPng(b, target) : padJpeg(b, target)) as typeof b;
      }
      const ext = png ? 'png' : isJpeg(b) ? 'jpg' : (file.name.split('.').pop() ?? 'jpg');
      const type = png ? 'image/png' : isJpeg(b) ? 'image/jpeg' : file.type;
      const blob = new Blob([b as BlobPart], { type });
      out.push({ name: `${baseName(file.name)}-${Math.round(kb)}kb.${ext}`, blob });
      rows.push([file.name, formatBytes(file.size), formatBytes(blob.size), how]);
    }
    return { files: out, zipName: 'larger-images.zip', table: { headers: ['File', 'Before', 'After', 'How'], rows } };
  },
});

// --- date stamp ------------------------------------------------------------
const dateCache = new WeakMap<File, Promise<Date | null>>();
function photoDate(file: File): Promise<Date | null> {
  let p = dateCache.get(file);
  if (!p) {
    p = (async () => {
      try {
        const m = await (await exifr()).parse(file, ['DateTimeOriginal', 'CreateDate', 'ModifyDate']);
        for (const k of ['DateTimeOriginal', 'CreateDate', 'ModifyDate']) {
          const d = m?.[k];
          if (d instanceof Date && Number.isFinite(d.getTime())) return d;
        }
      } catch {
        /* no readable metadata */
      }
      return null;
    })();
    dateCache.set(file, p);
  }
  return p;
}
const p2 = (n: number) => String(n).padStart(2, '0');
function fmtDate(d: Date, f: string): string {
  const Y = d.getFullYear();
  const M = p2(d.getMonth() + 1);
  const D = p2(d.getDate());
  const T = `${p2(d.getHours())}:${p2(d.getMinutes())}`;
  switch (f) {
    case 'film':
      return `'${String(Y).slice(-2)}  ${d.getMonth() + 1}  ${d.getDate()}`;
    case 'dmy':
      return `${D}/${M}/${Y}`;
    case 'mdy':
      return `${M}/${D}/${Y}`;
    case 'dmyt':
      return `${D}/${M}/${Y} ${T}`;
    case 'long':
      return d.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
    case 'isot':
      return `${Y}-${M}-${D} ${T}`;
    default:
      return `${Y}-${M}-${D}`;
  }
}
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`;
};

const FONTS: Record<string, string> = {
  digital: '700 {s}px "JetBrains Mono Variable", "Courier New", monospace',
  sans: '600 {s}px "Inter Variable", system-ui, Arial, sans-serif',
  serif: '600 {s}px Georgia, "Times New Roman", serif',
};

const stamper = imageTool({
  options: [
    {
      key: 'source',
      label: 'Date to print',
      type: 'select',
      options: [
        { value: 'auto', label: 'Photo date, or file date if missing' },
        { value: 'exif', label: 'Photo date only (EXIF)' },
        { value: 'file', label: 'File date' },
        { value: 'custom', label: 'My own date' },
      ],
      default: 'auto',
    },
    { key: 'custom', label: 'Own date and time', type: 'datetime-local', default: today(), showIf: (v) => v.source === 'custom' },
    {
      key: 'format',
      label: 'Date format',
      type: 'select',
      options: [
        { value: 'film', label: "'24  7  15 (film camera)" },
        { value: 'dmy', label: '15/07/2024' },
        { value: 'mdy', label: '07/15/2024' },
        { value: 'iso', label: '2024-07-15' },
        { value: 'long', label: '15 July 2024 (your language)' },
        { value: 'dmyt', label: '15/07/2024 18:30' },
        { value: 'isot', label: '2024-07-15 18:30' },
      ],
      default: 'film',
    },
    { key: 'extra', label: 'Extra text (optional)', type: 'text', default: '', placeholder: 'e.g. Goa trip' },
    {
      key: 'style',
      label: 'Font',
      type: 'select',
      options: [
        { value: 'digital', label: 'Digital (monospace)' },
        { value: 'sans', label: 'Modern' },
        { value: 'serif', label: 'Classic' },
      ],
      default: 'digital',
    },
    { key: 'color', label: 'Text color', type: 'color', default: '#ff8a1f' },
    { key: 'size', label: 'Text size', type: 'range', min: 1.5, max: 12, step: 0.1, default: 4, unit: '%' },
    {
      key: 'pos',
      label: 'Position',
      type: 'select',
      options: [
        { value: 'br', label: 'Bottom right' },
        { value: 'bl', label: 'Bottom left' },
        { value: 'bc', label: 'Bottom center' },
        { value: 'tr', label: 'Top right' },
        { value: 'tl', label: 'Top left' },
      ],
      default: 'br',
    },
    {
      key: 'back',
      label: 'Readability',
      type: 'select',
      options: [
        { value: 'glow', label: 'Soft glow' },
        { value: 'outline', label: 'Dark outline' },
        { value: 'box', label: 'Dark box' },
        { value: 'none', label: 'Plain' },
      ],
      default: 'glow',
    },
  ],
  previewMax: 1400,
  suffix: '-dated',
  process: async (src, o, info) => {
    let d: Date | null = null;
    if (o.source === 'custom') {
      d = new Date(o.custom);
      if (!Number.isFinite(d.getTime())) throw new Error('Choose a valid date and time.');
    } else if (o.source === 'file') d = new Date(info.file.lastModified);
    else {
      d = await photoDate(info.file);
      if (!d && o.source === 'exif') throw new Error('This image has no photo date saved in it. Choose "File date" or "My own date" instead.');
      d ??= new Date(info.file.lastModified);
    }
    const text = [String(o.extra ?? '').trim(), fmtDate(d, o.format)].filter(Boolean).join('  ');
    const out = createCanvas(src.width, src.height);
    const g = ctxOf(out);
    g.drawImage(src, 0, 0);
    const short = Math.min(src.width, src.height);
    let fs = (o.size / 100) * short;
    const m = short * 0.04;
    const font = (s: number) => FONTS[o.style].replace('{s}', s.toFixed(1));
    g.font = font(fs);
    const wide = g.measureText(text).width;
    if (wide > src.width - 2 * m) {
      fs *= (src.width - 2 * m) / wide;
      g.font = font(fs);
    }
    const tw = g.measureText(text).width;
    const x = o.pos.endsWith('r') ? src.width - m - tw : o.pos.endsWith('l') ? m : (src.width - tw) / 2;
    const y = o.pos.startsWith('t') ? m + fs / 2 : src.height - m - fs / 2;
    g.textBaseline = 'middle';
    if (o.back === 'box') {
      g.fillStyle = 'rgba(0,0,0,.55)';
      g.fillRect(x - fs * 0.4, y - fs * 0.75, tw + fs * 0.8, fs * 1.5);
    } else if (o.back === 'outline') {
      g.lineJoin = 'round';
      g.lineWidth = fs * 0.16;
      g.strokeStyle = 'rgba(0,0,0,.75)';
      g.strokeText(text, x, y);
    } else if (o.back === 'glow') {
      g.shadowColor = rgba(o.color, 0.9);
      g.shadowBlur = fs * 0.35;
      g.fillStyle = o.color;
      g.fillText(text, x, y);
      g.shadowColor = 'rgba(0,0,0,.45)';
      g.shadowBlur = fs * 0.12;
    }
    g.fillStyle = o.color;
    g.fillText(text, x, y);
    return out;
  },
});


export default {
  'svg-to-jpg': svgTo('jpeg'),
  'svg-to-webp': svgTo('webp'),
  'webp-to-gif': webpToGif,
  'tiff-to-jpg': tiffToJpg,
  'image-size-increaser-kb': sizeIncrease,
  'exif-date-stamper': stamper,
};
