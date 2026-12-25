/** Scanned images to one PDF that stays under a KB limit. */
import { PDFDocument } from '@cantoo/pdf-lib';
import { fileTool } from '../../lib/factories';
import { canvasToBlob, createCanvas, baseName } from '../../lib/ui';
import { decodeImage, decodedToCanvas, IMAGE_ACCEPT } from '../images/_a-decode';
import { ctx2d, resizeHQ } from '../images/_a-img';
import { kb, safeBand } from './_exam-engine';

const A4 = [595.28, 841.89] as const;

export default fileTool({
  accept: IMAGE_ACCEPT,
  multiple: true,
  reorder: true,
  label: 'Drop scanned pages or photos of documents here',
  hint: 'JPG, PNG, WebP or HEIC · one image per page · drag to reorder',
  runLabel: 'Make PDF',
  options: [
    { key: 'max', label: 'Maximum size (KB)', type: 'number', min: 10, default: 300, width: 'sm' },
    { key: 'page', label: 'Page size', type: 'segmented', default: 'a4', options: [{ value: 'a4', label: 'A4' }, { value: 'fit', label: 'Same shape as image' }] },
    { key: 'margin', label: 'Margin', type: 'range', min: 0, max: 25, default: 5, unit: ' mm', showIf: (v) => v.page === 'a4' },
    { key: 'look', label: 'Colour', type: 'segmented', default: 'color', options: [{ value: 'color', label: 'Colour' }, { value: 'gray', label: 'Greyscale' }, { value: 'scan', label: 'Clean scan' }], hint: 'Greyscale and Clean scan leave more room for sharp text.' },
    { key: 'name', label: 'File name', type: 'text', default: '', placeholder: 'certificate' },
  ],
  run: async (files, o, api) => {
    if (!Number.isFinite(o.max) || o.max < 10) throw new Error('Enter a maximum size of at least 10 KB.');
    if (files.length > 40) throw new Error('Please use 40 images or fewer in one PDF.');
    const { hi } = safeBand(0, o.max);
    const startDpi = files.length > 12 ? 150 : 200;
    const mm = o.page === 'a4' ? Math.max(0, Math.min(25, o.margin)) : 0;
    const m = (mm / 25.4) * 72;

    interface Page { c: HTMLCanvasElement; w: number; h: number; iw: number; ih: number }
    const pages: Page[] = [];
    for (let i = 0; i < files.length; i++) {
      api.progress((i / files.length) * 0.4, `Reading ${files[i].name}`);
      const dec = await decodeImage(files[i]).catch(() => {
        throw new Error(`${files[i].name} could not be opened as an image.`);
      });
      try {
        const land = dec.width > dec.height;
        const box = land ? [A4[1], A4[0]] : [A4[0], A4[1]];
        const k = Math.min((box[0] - m * 2) / dec.width, (box[1] - m * 2) / dec.height);
        const iw = dec.width * k; // printed size in points
        const ih = dec.height * k;
        const s = Math.min(1, ((iw / 72) * startDpi) / dec.width);
        const src = decodedToCanvas(dec, Math.max(1, Math.round(dec.width * s)), Math.max(1, Math.round(dec.height * s)));
        const c = createCanvas(src.width, src.height);
        const g = ctx2d(c);
        g.fillStyle = '#ffffff';
        g.fillRect(0, 0, c.width, c.height);
        if (o.look !== 'color') g.filter = o.look === 'scan' ? 'grayscale(1) brightness(1.18) contrast(1.45)' : 'grayscale(1)';
        g.drawImage(src, 0, 0);
        g.filter = 'none';
        pages.push({ c, w: o.page === 'a4' ? box[0] : iw, h: o.page === 'a4' ? box[1] : ih, iw, ih });
      } finally {
        dec.release();
      }
      if (api.signal.aborted) return;
    }

    const overhead = 1100 + 450 * pages.length;
    const scaled = (f: number) => (f >= 0.999 ? pages.map((p) => p.c) : pages.map((p) => resizeHQ(p.c, p.c.width * f, p.c.height * f)));
    const encode = async (cs: HTMLCanvasElement[], q: number) => {
      const out: Blob[] = [];
      for (const c of cs) out.push(await canvasToBlob(c, 'image/jpeg', q));
      return out;
    };
    const total = (bs: Blob[]) => bs.reduce((s, b) => s + b.size, 0) + overhead;

    let best: { blobs: Blob[]; q: number; dpi: number } | null = null;
    const ladder = [startDpi, 170, 150, 125, 100, 85, 72, 60, 50, 40].filter((d, i) => i === 0 || d < startDpi);
    for (let i = 0; i < ladder.length && !best; i++) {
      const dpi = ladder[i];
      api.progress(0.4 + (i / ladder.length) * 0.5, `Trying ${dpi} DPI`);
      const cs = scaled(dpi / startDpi);
      // Prefer fewer pixels over ugly compression: below 45% quality text gets blocky, so step down in DPI first.
      const floor = dpi > 72 ? 0.45 : 0.15;
      const low = await encode(cs, floor);
      if (api.signal.aborted) return;
      if (total(low) > hi) continue;
      best = { blobs: low, q: floor, dpi };
      let a = floor;
      let z = 0.93;
      for (let j = 0; j < 6; j++) {
        const q = j === 0 ? z : (a + z) / 2;
        const b = await encode(cs, q);
        if (total(b) <= hi) {
          best = { blobs: b, q, dpi };
          a = q;
          if (j === 0) break;
        } else z = q;
        if (api.signal.aborted) return;
      }
    }
    if (!best) throw new Error(`${pages.length} page${pages.length === 1 ? '' : 's'} cannot fit in ${o.max} KB and stay readable. Raise the limit or use fewer pages.`);

    api.progress(0.95, 'Writing PDF');
    const pdf = await PDFDocument.create();
    pdf.setProducer('Tuloza');
    for (let i = 0; i < pages.length; i++) {
      const p = pages[i];
      const img = await pdf.embedJpg(await best.blobs[i].arrayBuffer());
      const page = pdf.addPage([p.w, p.h]);
      page.drawImage(img, { x: (p.w - p.iw) / 2, y: (p.h - p.ih) / 2, width: p.iw, height: p.ih });
    }
    const bytes = await pdf.save();
    if (bytes.length > o.max * 1024) throw new Error('The PDF came out slightly over the limit. Lower the maximum by a few KB and try again.');
    const name = String(o.name || '').trim().replace(/\.pdf$/i, '').replace(/[^\p{L}\p{M}\p{N} _.-]+/gu, '-') || baseName(files[0].name);
    return {
      files: [{ name: `${name}.pdf`, blob: new Blob([bytes as BlobPart], { type: 'application/pdf' }) }],
      stats: [
        { label: 'PDF size', value: kb(bytes.length), hint: `Limit ${o.max} KB` },
        { label: 'Pages', value: pages.length },
        { label: 'Resolution', value: `${best.dpi} DPI`, hint: 'At most; smaller photos stay lower' },
        { label: 'JPEG quality', value: `${Math.round(best.q * 100)}%` },
      ],
      message: best.dpi < 85 ? 'Done, but the pages were reduced a lot. Open the PDF and check that small text is readable.' : 'Done. The PDF is within your limit.',
    };
  },
});
