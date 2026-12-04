/** Split a PDF into parts that each stay below a size limit. */
import { fileTool } from '../../lib/factories';
import { formatBytes, h } from '../../lib/ui';
import { PdfSource, saveLib, type PDFDocument } from './_doc';
import { extractPages } from './_build';
import { PDF_ACCEPT, resultPanel, formatPages, outName, plural, type OutFile } from './_ui';

export default fileTool({
  accept: PDF_ACCEPT,
  label: 'Drop a large PDF here or click to choose',
  runLabel: 'Split by size',
  options: [
    { key: 'limit', label: 'Maximum size per file', type: 'number', default: 10, min: 0.05, step: 0.5, hint: 'For example 10 for a 10 MB email limit.' },
    { key: 'unit', label: 'Unit', type: 'segmented', options: ['MB', 'KB'], default: 'MB' },
  ],
  run: async (files, o, api) => {
    const limitNum = Number(o.limit);
    if (!Number.isFinite(limitNum) || limitNum <= 0) throw new Error('Enter a size limit greater than zero.');
    const limit = limitNum * (o.unit === 'KB' ? 1024 : 1024 * 1024);
    const src = await PdfSource.open(files[0]);
    const doc = await src.lib();
    const n = src.pageCount;
    if (src.size <= limit) throw new Error(`This PDF is already ${formatBytes(src.size)}, which is under the ${formatBytes(limit)} limit.`);
    const sizeOf = new Map<string, Blob>();
    const build = async (a: number, b: number): Promise<Blob> => {
      const k = `${a}-${b}`;
      let blob = sizeOf.get(k);
      if (!blob) {
        const part: PDFDocument = await extractPages(doc, range(a, b));
        blob = await saveLib(part);
        sizeOf.set(k, blob);
      }
      return blob;
    };
    const parts: { a: number; b: number; blob: Blob }[] = [];
    let start = 0;
    let oversize = 0;
    while (start < n) {
      api.progress(start / n, `Finding the largest part from page ${start + 1}…`);
      // Exponential search for an upper bound, then binary search.
      let good = start;
      let goodBlob = await build(start, start);
      if (goodBlob.size > limit) {
        oversize++;
        parts.push({ a: start, b: start, blob: goodBlob });
        start++;
        continue;
      }
      let step = 1;
      let bad = -1;
      while (good + step < n) {
        const b = await build(start, good + step);
        if (b.size <= limit) {
          good = good + step;
          goodBlob = b;
          step *= 2;
        } else {
          bad = good + step;
          break;
        }
      }
      if (bad < 0 && good < n - 1) {
        const b = await build(start, n - 1);
        if (b.size <= limit) {
          good = n - 1;
          goodBlob = b;
        } else bad = n - 1;
      }
      if (bad > 0) {
        let lo = good;
        let hi = bad;
        while (hi - lo > 1) {
          const mid = (lo + hi) >> 1;
          const b = await build(start, mid);
          if (b.size <= limit) {
            lo = mid;
            goodBlob = b;
          } else hi = mid;
        }
        good = lo;
        goodBlob = await build(start, good);
      }
      parts.push({ a: start, b: good, blob: goodBlob });
      start = good + 1;
    }
    const width = String(parts.length).length;
    const out: OutFile[] = parts.map((p, i) => ({ name: outName(src.name, `-part-${String(i + 1).padStart(width, '0')}`), blob: p.blob }));
    src.destroy();
    return {
      element: resultPanel({
        files: out,
        zipName: outName(src.name, '-parts', 'zip'),
        message: `Split into ${plural(out.length, 'file')}${oversize ? `. ${plural(oversize, 'page')} on its own is larger than the limit and was saved as a separate file.` : ', each under the limit.'}`,
        stats: [
          { label: 'Original', value: formatBytes(src.size) },
          { label: 'Parts', value: out.length },
          { label: 'Largest part', value: formatBytes(Math.max(...out.map((f) => f.blob.size))) },
        ],
        extra: h('div', { class: 'tk-hint' }, parts.map((p, i) => `Part ${i + 1}: pages ${formatPages(range(p.a, p.b))} (${formatBytes(p.blob.size)})`).join(' · ')),
      }),
    };
  },
});

function range(a: number, b: number) {
  return Array.from({ length: b - a + 1 }, (_, i) => a + i);
}
