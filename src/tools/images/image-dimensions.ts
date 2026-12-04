import { h, formatBytes, fmt, downloadText, button, panel, table } from '../../lib/ui';
import { fileTool } from '../../lib/factories';
import { decodeImage, IMAGE_ACCEPT } from './_a-decode';
import { readDpi } from './_a-meta';
import { ratioLabel } from './_a-img';

async function exifDpi(f: File): Promise<number | null> {
  try {
    const mod: any = await import('exifr');
    const exifr = mod.default ?? mod;
    const r = await exifr.parse(f, { pick: ['XResolution', 'ResolutionUnit'] });
    if (r?.XResolution) {
      const unit = r.ResolutionUnit;
      const v = Number(r.XResolution);
      if (unit === 'Centimeter' || unit === 3) return Math.round(v * 2.54);
      return Math.round(v);
    }
  } catch {
    /* ignore */
  }
  return null;
}

export default fileTool({
  accept: IMAGE_ACCEPT,
  multiple: true,
  auto: true,
  label: 'Drop one or more images to measure them',
  hint: 'Nothing is uploaded · Works with JPG, PNG, WebP, AVIF, GIF, SVG, HEIC, ICO',
  options: [{ key: 'dpi', label: 'Print resolution (DPI) for print size', type: 'number', min: 1, max: 2400, step: 1, default: 300, hint: '300 DPI is standard for photo prints; 150 is fine for posters.' }],
  run: async (files, o, api) => {
    const dpi = Number(o.dpi) > 0 ? Number(o.dpi) : 300;
    const rows: (string | number)[][] = [];
    const cards: HTMLElement[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      api.progress(i / files.length, `Reading ${f.name}…`);
      try {
        const d = await decodeImage(f);
        const head = new Uint8Array(await f.slice(0, 256 * 1024).arrayBuffer());
        const stored = readDpi(head) ?? (await exifDpi(f));
        const mp = (d.width * d.height) / 1e6;
        const inW = d.width / dpi;
        const inH = d.height / dpi;
        const orient = d.width === d.height ? 'Square' : d.width > d.height ? 'Landscape' : 'Portrait';
        rows.push([f.name, d.kind, d.width, d.height, ratioLabel(d.width, d.height), fmt(mp, 2), formatBytes(f.size), stored ?? '—', `${fmt(inW, 2)} × ${fmt(inH, 2)} in`, `${fmt(inW * 2.54, 1)} × ${fmt(inH * 2.54, 1)} cm`, orient]);
        if (files.length <= 3)
          cards.push(
            panel(
              f.name,
              h(
                'div',
                { class: 'tk-row', style: 'align-items:flex-start;gap:16px;flex-wrap:wrap' },
                h('img', { src: d.url, alt: '', style: 'max-width:180px;max-height:160px;border-radius:8px;background:var(--checker);border:1px solid var(--border)' }),
                h(
                  'div',
                  { class: 'tk-stats', style: 'flex:1;min-width:260px' },
                  [
                    ['Width × height', `${d.width} × ${d.height} px`],
                    ['Aspect ratio', ratioLabel(d.width, d.height)],
                    ['Megapixels', `${fmt(mp, 2)} MP`],
                    ['File size', formatBytes(f.size)],
                    ['Stored DPI', stored ? `${stored} DPI` : 'Not set'],
                    [`Print at ${dpi} DPI`, `${fmt(inW * 2.54, 1)} × ${fmt(inH * 2.54, 1)} cm`],
                  ].map(([k, v]) => h('div', { class: 'tk-stat' }, h('div', { class: 'tk-stat-label' }, k), h('div', { class: 'tk-stat-value', style: 'font-size:1rem' }, v))),
                ),
              ),
            ),
          );
        d.release();
      } catch (e: any) {
        rows.push([f.name, 'Unreadable', '—', '—', '—', '—', formatBytes(f.size), '—', '—', '—', e?.message ?? '']);
      }
    }
    const headers = ['File', 'Type', 'Width', 'Height', 'Aspect', 'Megapixels', 'Size', 'Stored DPI', `Print @ ${dpi} DPI`, 'Print (cm)', 'Orientation'];
    const csv = () => [headers, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    return {
      element: h(
        'div',
        { class: 'tk-col' },
        cards,
        panel({ title: `${rows.length} image${rows.length === 1 ? '' : 's'}`, actions: [button('CSV', { size: 'sm', icon: 'download', onClick: () => downloadText(csv(), 'image-dimensions.csv', 'text/csv') })] }, table(headers, rows)),
      ),
    };
  },
});
