/** PDF to Images (PNG / JPG / WebP), also used by pdf-to-jpg, pdf-to-png and pdf-to-webp. */
import type { ToolMount } from '../types';
import { h, segmented, select, range, checkbox, numberInput, canEncode, formatBytes, downloadBlob } from '../../lib/ui';
import { pageTool } from './_pagetool';
import { group, outName, plural, injectCss, type OutFile } from './_ui';

type Fmt = 'png' | 'jpeg' | 'webp';
const EXT: Record<Fmt, string> = { png: 'png', jpeg: 'jpg', webp: 'webp' };

const CSS = `
.pdfx-gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}
.pdfx-gallery figure{margin:0;border:1px solid var(--border);border-radius:12px;background:var(--surface);padding:6px;display:flex;flex-direction:column;gap:6px;min-width:0}
.pdfx-gallery .pdfx-gimg{aspect-ratio:1;background:var(--checker);border-radius:8px;display:grid;place-items:center;overflow:hidden;cursor:pointer}
.pdfx-gallery img{max-width:100%;max-height:100%;object-fit:contain}
.pdfx-gallery figcaption{display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:.74rem;color:var(--text-2)}
`;

function make(fixed?: Fmt): ToolMount {
  return pageTool({
    dropLabel: 'Drop a PDF to convert or click to choose',
    selectionBar: true,
    grid: { selectable: true },
    setup({ src, grid }) {
      injectCss('pdfx-gallery-css', CSS);
      let fmt: Fmt = fixed ?? 'png';
      let dpi = 150;
      let quality = 0.9;
      // all pages selected by default
      queueMicrotask(() => grid.setSelected(grid.pages.map((p) => p.key)));
      const fmtSeg = segmented(
        [
          { value: 'png', label: 'PNG' },
          { value: 'jpeg', label: 'JPG' },
          { value: 'webp', label: 'WebP' },
        ],
        { value: fmt, onChange: (v) => ((fmt = v as Fmt), sync()) },
      );
      const dpiSel = select(
        [
          { value: '72', label: '72 DPI (small)' },
          { value: '96', label: '96 DPI (screen)' },
          { value: '150', label: '150 DPI (recommended)' },
          { value: '200', label: '200 DPI' },
          { value: '300', label: '300 DPI (print)' },
          { value: '600', label: '600 DPI (very large)' },
          { value: 'custom', label: 'Custom…' },
        ],
        { value: '150', onChange: (v) => ((customDpi.hidden = v !== 'custom'), (dpi = v === 'custom' ? Number(customDpi.value) || 150 : Number(v)), sync()) },
      );
      const customDpi = numberInput({ value: 150, min: 30, max: 1200, onInput: (v) => ((dpi = Math.max(30, Math.min(1200, Number(v) || 150))), sync()) });
      customDpi.hidden = true;
      customDpi.setAttribute('aria-label', 'Custom DPI');
      const qLabel = h('span', { class: 'tk-val' }, '90%');
      const q = range({ min: 30, max: 100, step: 1, value: 90, onInput: (v) => ((quality = v / 100), (qLabel.textContent = `${v}%`)) });
      const qField = h('div', { class: 'tk-field' }, h('label', { class: 'tk-label' }, h('span', null, 'Quality'), qLabel), q);
      const transparent = checkbox('Transparent background (no white page)');
      const estimate = h('div', { class: 'tk-hint' });
      async function sync() {
        qField.hidden = fmt === 'png';
        transparent.hidden = fmt === 'jpeg';
        const inf = await src.pageInfo(0);
        estimate.textContent = `Page 1 will be about ${Math.round((inf.width / 72) * dpi)} × ${Math.round((inf.height / 72) * dpi)} px.`;
      }
      sync();
      return {
        controls: h(
          'div',
          { class: 'tk-options' },
          fixed ? null : group('Format', fmtSeg),
          group('Resolution', h('div', { class: 'tk-row', style: 'flex-wrap:nowrap' }, dpiSel, customDpi), undefined),
          qField,
          h('div', { class: 'tk-field is-check' }, transparent),
          h('div', { class: 'tk-field w-full' }, estimate),
        ),
        runLabel: `Convert to ${fixed ? EXT[fixed].toUpperCase() : 'images'}`,
        runIcon: 'image',
        summary: () => (grid.selected.size ? `${plural(grid.selected.size, 'page')} selected` : 'Select pages to convert'),
        async run() {
          const sel = grid.selectedPages();
          if (!sel.length) throw new Error('Select at least one page.');
          const mime = `image/${fmt}`;
          if (fmt !== 'png' && !(await canEncode(mime))) throw new Error(`Your browser cannot create ${EXT[fmt].toUpperCase()} images. Choose PNG instead.`);
          const files: OutFile[] = [];
          const pad = String(src.pageCount).length;
          const gallery = h('div', { class: 'pdfx-gallery' });
          const status = h('div', { class: 'tk-hint' });
          const bg = fmt !== 'jpeg' && transparent.input.checked ? 'rgba(0,0,0,0)' : 'rgb(255,255,255)';
          for (let i = 0; i < sel.length; i++) {
            const p = sel[i];
            status.textContent = `Rendering page ${p.index + 1} (${i + 1} of ${sel.length})…`;
            const c = await src.render(p.index, { scale: dpi / 72, background: bg, intent: 'print' });
            const blob = await new Promise<Blob | null>((r) => c.toBlob(r, mime, fmt === 'png' ? undefined : quality));
            if (!blob) throw new Error('The image is too large for your browser. Choose a lower resolution.');
            const name = outName(src.name, `-page-${String(p.index + 1).padStart(pad, '0')}`, EXT[fmt]);
            const dims = `${c.width}×${c.height}`;
            c.width = c.height = 0;
            files.push({ name, blob });
            const url = URL.createObjectURL(blob);
            gallery.append(
              h(
                'figure',
                null,
                h('div', { class: 'pdfx-gimg', title: 'Download', onClick: () => downloadBlob(blob, name) }, h('img', { src: url, alt: `Page ${p.index + 1}`, loading: 'lazy' })),
                h('figcaption', null, h('span', null, `Page ${p.index + 1}`), h('span', null, `${dims} · ${formatBytes(blob.size)}`)),
              ),
            );
            await new Promise((r) => setTimeout(r));
          }
          return {
            files,
            zipName: outName(src.name, `-${EXT[fmt]}`, 'zip'),
            message: `Converted ${plural(files.length, 'page')} to ${EXT[fmt].toUpperCase()} at ${dpi} DPI.`,
            stats: [
              { label: 'Images', value: files.length },
              { label: 'Total size', value: formatBytes(files.reduce((a, f) => a + f.blob.size, 0)) },
            ],
            extra: gallery,
          };
        },
      };
    },
  });
}

export default {
  'pdf-to-images': make(),
  'pdf-to-jpg': make('jpeg'),
  'pdf-to-png': make('png'),
  'pdf-to-webp': make('webp'),
};
