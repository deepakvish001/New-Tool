/** Compress PDF: lossless optimisation, image recompression, or full rasterisation. */
import { fileTool } from '../../lib/factories';
import { h, formatBytes, notice, table, withFilter } from '../../lib/ui';
import { PdfSource, saveLib, PDFDocument, PL } from './_doc';
import { collectGarbage } from './_build';
import { drawnSizes, forEachImage } from './_images';
import { resultPanel, outName, PDF_ACCEPT, plural, type OutFile } from './_ui';

const { PDFName, PDFRawStream, PDFRef, PDFArray } = PL;

type Level = 'lossless' | 'balanced' | 'strong';

/** Flate-compress raw streams that have no filter, drop thumbnails and private app data. */
export function optimizeStructure(doc: PDFDocument, o: { stripMeta?: boolean } = {}) {
  const ctx = doc.context;
  for (const p of doc.getPages()) {
    p.node.delete(PDFName.of('Thumb'));
    p.node.delete(PDFName.of('PieceInfo'));
  }
  doc.catalog.delete(PDFName.of('PieceInfo'));
  if (o.stripMeta) {
    doc.catalog.delete(PDFName.of('Metadata'));
    const info = ctx.trailerInfo.Info;
    if (info) delete (ctx.trailerInfo as any).Info;
  }
  for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream)) continue;
    const dict = obj.dict;
    if (dict.get(PDFName.of('Filter'))) continue;
    const t = dict.get(PDFName.of('Type'));
    if (t === PDFName.of('XRef') || t === PDFName.of('ObjStm')) continue;
    if (obj.contents.length < 256) continue;
    const entries: Record<string, any> = {};
    for (const [k, v] of dict.entries()) if (k !== PDFName.of('Length')) entries[k.decodeText()] = v;
    ctx.assign(ref, ctx.flateStream(obj.contents, entries));
  }
  collectGarbage(doc);
}

async function recompressImages(src: PdfSource, doc: PDFDocument, dpi: number, quality: number, gray: boolean, api: { progress: (f: number | null, l?: string) => void }) {
  let replaced = 0;
  let saved = 0;
  const sizes = await drawnSizes(src, (f, l) => api.progress(f * 0.3, l));
  await forEachImage(
    src,
    async (img) => {
      if (!img.ref || img.bilevel) return;
      const ref = PDFRef.of(img.ref.num, img.ref.gen);
      const stream = doc.context.lookup(ref);
      if (!(stream instanceof PDFRawStream)) return;
      const d = stream.dict;
      if (d.get(PDFName.of('Mask')) || d.get(PDFName.of('ImageMask'))) return;
      // A soft mask (see-through edges) keeps working with the new image, unless the colours were prepared for it.
      const soft = d.lookup(PDFName.of('SMask'));
      if (soft instanceof PDFRawStream && soft.dict.get(PDFName.of('Matte'))) return;
      const bpc = d.lookup(PDFName.of('BitsPerComponent'));
      if (bpc instanceof PL.PDFNumber && bpc.asNumber() < 8) return;
      const filter = d.get(PDFName.of('Filter'));
      const filters = filter instanceof PDFArray ? filter.asArray() : filter ? [filter] : [];
      if (filters.some((f) => f === PDFName.of('JBIG2Decode') || f === PDFName.of('CCITTFaxDecode'))) return;
      const oldSize = stream.contents.length;
      if (oldSize < 12 * 1024) return;
      const maxPt = sizes.get(`${img.ref.num} ${img.ref.gen}`);
      if (!maxPt) return;
      const maxPx = Math.max(64, Math.round((maxPt / 72) * dpi));
      const scale = Math.min(1, maxPx / Math.max(img.width, img.height));
      const full = img.toCanvas(true);
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.width * scale));
      c.height = Math.max(1, Math.round(img.height * scale));
      const g = c.getContext('2d')!;
      g.imageSmoothingQuality = 'high';
      withFilter(g, gray ? 'grayscale(1)' : 'none', (t) => t.drawImage(full, 0, 0, c.width, c.height));
      full.width = full.height = 0;
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', quality));
      c.width = c.height = 0;
      if (!blob || blob.size > oldSize * 0.92) return;
      const bytes = new Uint8Array(await blob.arrayBuffer());
      const dict: Record<string, any> = {
        Type: 'XObject',
        Subtype: 'Image',
        Width: Math.round(img.width * scale),
        Height: Math.round(img.height * scale),
        ColorSpace: 'DeviceRGB',
        BitsPerComponent: 8,
        Filter: 'DCTDecode',
      };
      const interp = d.get(PDFName.of('Interpolate'));
      if (interp) dict.Interpolate = interp;
      const oc = d.get(PDFName.of('OC'));
      if (oc) dict.OC = oc;
      const mask = d.get(PDFName.of('SMask'));
      if (mask) dict.SMask = mask;
      doc.context.assign(ref, doc.context.stream(bytes, dict));
      replaced++;
      saved += oldSize - bytes.length;
    },
    { progress: (f, l) => api.progress(0.3 + f * 0.6, l) },
  );
  return { replaced, saved };
}

async function rasterize(src: PdfSource, dpi: number, quality: number, gray: boolean, api: { progress: (f: number | null, l?: string) => void }) {
  const out = await PDFDocument.create();
  const orig = await src.lib();
  const t = orig.getTitle();
  if (t) out.setTitle(t);
  const a = orig.getAuthor();
  if (a) out.setAuthor(a);
  for (let i = 0; i < src.pageCount; i++) {
    api.progress(i / src.pageCount, `Rendering page ${i + 1} of ${src.pageCount}…`);
    const page = await src.page(i);
    const vp = page.getViewport({ scale: 1 });
    const c = await src.render(i, { scale: dpi / 72, intent: 'print' });
    if (gray) withFilter(c.getContext('2d')!, 'grayscale(1)', (t) => t.drawImage(c, 0, 0));
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', quality));
    c.width = c.height = 0;
    if (!blob) throw new Error('Your browser could not encode the page image.');
    const img = await out.embedJpg(new Uint8Array(await blob.arrayBuffer()));
    const p = out.addPage([vp.width, vp.height]);
    p.drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
    (page as any).cleanup?.();
  }
  return out;
}

const intro = h(
  'div',
  { class: 'tk-grid-3' },
  [
    ['Lossless', 'Re-saves the file with compressed object streams and removes unused data. Looks identical.'],
    ['Balanced', 'Also shrinks large photos to the chosen resolution and JPEG quality. Text stays sharp and selectable.'],
    ['Strong', 'Turns every page into a JPEG image. Smallest files for scans, but text is no longer selectable.'],
  ].map(([t, d]) => h('div', { class: 'tk-stat' }, h('div', { class: 'tk-stat-value', style: 'font-size:1rem' }, t), h('div', { class: 'tk-stat-hint', style: 'font-size:.9rem' }, d))),
);

export default fileTool({
  accept: PDF_ACCEPT,
  multiple: true,
  label: 'Drop PDFs to compress or click to choose',
  intro,
  runLabel: 'Compress PDF',
  options: [
    {
      key: 'level',
      label: 'Compression level',
      type: 'segmented',
      options: [
        { value: 'lossless', label: 'Lossless' },
        { value: 'balanced', label: 'Balanced (recommended)' },
        { value: 'strong', label: 'Strong' },
      ],
      default: 'balanced',
      width: 'full',
    },
    {
      key: 'dpi',
      label: 'Image resolution',
      type: 'select',
      options: [
        { value: '72', label: '72 DPI (screen, smallest)' },
        { value: '96', label: '96 DPI (screen)' },
        { value: '120', label: '120 DPI (ebook)' },
        { value: '150', label: '150 DPI (good quality)' },
        { value: '200', label: '200 DPI (high quality)' },
        { value: '300', label: '300 DPI (print)' },
      ],
      default: '150',
      showIf: (v) => v.level !== 'lossless',
    },
    { key: 'quality', label: 'JPEG quality', type: 'range', min: 30, max: 95, step: 5, default: 70, unit: '%', showIf: (v) => v.level !== 'lossless' },
    { key: 'gray', label: 'Convert to grayscale', type: 'checkbox', default: false, showIf: (v) => v.level !== 'lossless' },
    { key: 'strip', label: 'Remove metadata (title, author, XMP)', type: 'checkbox', default: false },
  ],
  run: async (files, o, api) => {
    const level = o.level as Level;
    const dpi = Number(o.dpi) || 150;
    const q = (Number(o.quality) || 70) / 100;
    const results: { name: string; before: number; after: number; blob: Blob; note: string }[] = [];
    for (let fi = 0; fi < files.length; fi++) {
      const f = files[fi];
      const label = files.length > 1 ? `${f.name}: ` : '';
      api.progress(null, `${label}Opening…`);
      const src = await PdfSource.open(f);
      let doc: PDFDocument;
      let note = '';
      if (level === 'strong') {
        doc = await rasterize(src, dpi, q, !!o.gray, { progress: (p, l) => api.progress(p, label + (l ?? '')) });
        note = `${plural(src.pageCount, 'page')} rendered at ${dpi} DPI`;
        if (o.strip) optimizeStructure(doc, { stripMeta: true });
      } else {
        doc = await src.lib();
        if (level === 'balanced') {
          const r = await recompressImages(src, doc, dpi, q, !!o.gray, { progress: (p, l) => api.progress(p, label + (l ?? '')) });
          note = r.replaced ? `${plural(r.replaced, 'image')} recompressed` : 'No large images to recompress';
        } else note = 'Structure optimised';
        api.progress(0.95, `${label}Optimising…`);
        optimizeStructure(doc, { stripMeta: !!o.strip });
      }
      if (o.strip) {
        doc.setProducer('');
        doc.setCreator('');
      }
      const blob = await saveLib(doc);
      results.push({ name: outName(f.name, '-compressed'), before: f.size, after: blob.size, blob, note });
      src.destroy();
    }
    const total0 = results.reduce((a, r) => a + r.before, 0);
    const total1 = results.reduce((a, r) => a + Math.min(r.after, r.before), 0);
    const outFiles: OutFile[] = results.map((r) => ({ name: r.name, blob: r.blob }));
    const grew = results.filter((r) => r.after >= r.before);
    const pct = total0 ? ((total0 - results.reduce((a, r) => a + r.after, 0)) / total0) * 100 : 0;
    const extra = h(
      'div',
      { class: 'tk-col' },
      grew.length
        ? notice(
            `${grew.length === results.length ? 'The compressed file is not smaller' : `${plural(grew.length, 'file')} did not get smaller`} with this level: ${grew.map((r) => r.name).join(', ')}. ${level === 'strong' ? 'Try a lower resolution or quality.' : 'Try the Strong level or a lower resolution.'} The original is already well optimised.`,
            'warn',
          )
        : null,
      level === 'strong' ? notice('Pages are now images: text can no longer be selected or searched. Use Balanced if you need selectable text.', 'info') : null,
      results.length > 1
        ? table(
            ['File', 'Before', 'After', 'Change', 'Details'],
            results.map((r) => [r.name, formatBytes(r.before), formatBytes(r.after), `${(((r.after - r.before) / r.before) * 100).toFixed(1)}%`, r.note]),
          )
        : h('div', { class: 'tk-hint' }, results[0].note),
    );
    return {
      element: resultPanel({
        files: outFiles,
        zipName: 'compressed-pdfs.zip',
        stats: [
          { label: 'Before', value: formatBytes(total0) },
          { label: 'After', value: formatBytes(results.reduce((a, r) => a + r.after, 0)) },
          { label: pct >= 0 ? 'Reduced by' : 'Grew by', value: `${Math.abs(pct).toFixed(1)}%`, hint: `${formatBytes(Math.abs(total0 - total1))}` },
        ],
        extra,
      }),
    };
  },
});

