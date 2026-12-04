import { h, kv, badge, panel, table, button, downloadText, formatBytes, notice, baseName } from '../../lib/ui';
import { fileTool } from '../../lib/factories';
import { decodeImage, IMAGE_ACCEPT } from './_a-decode';
import { readAll, readGps, GROUP_LABEL, fmtValue, exposure, toJSONSafe } from './_a-exif';
import { ratioLabel } from './_a-img';

const pick = (g: Record<string, any> | undefined, ...keys: string[]) => {
  for (const k of keys) if (g && g[k] !== undefined && g[k] !== '') return g[k];
  return undefined;
};

export default fileTool({
  accept: IMAGE_ACCEPT + ',.tif,.tiff,.dng',
  multiple: true,
  auto: true,
  label: 'Drop photos to see their hidden metadata',
  hint: 'JPG, PNG, WebP, HEIC, TIFF, AVIF · Read on your device, nothing is uploaded',
  run: async (files, _o, api) => {
    const blocks: HTMLElement[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      api.progress(i / files.length, `Reading ${f.name}…`);
      const [meta, gps] = await Promise.all([readAll(f), readGps(f)]);
      let dims: { w: number; h: number; url: string } | null = null;
      try {
        const d = await decodeImage(f);
        dims = { w: d.width, h: d.height, url: d.url };
      } catch {
        /* not displayable (e.g. TIFF) */
      }
      const ifd0 = meta?.ifd0;
      const exif = meta?.exif;
      const make = pick(ifd0, 'Make');
      const model = pick(ifd0, 'Model');
      const camera = [make, model && make && String(model).startsWith(String(make)) ? String(model).slice(String(make).length).trim() : model].filter(Boolean).join(' ');
      const summary: [string, any][] = [
        ['File', `${f.name} · ${formatBytes(f.size)} · ${f.type || 'unknown type'}`],
        ['Dimensions', dims ? `${dims.w} × ${dims.h} px (${ratioLabel(dims.w, dims.h)}, ${(dims.w * dims.h / 1e6).toFixed(1)} MP)` : pick(exif, 'ExifImageWidth') ? `${pick(exif, 'ExifImageWidth')} × ${pick(exif, 'ExifImageHeight')} px` : '—'],
      ];
      if (camera) summary.push(['Camera', camera]);
      const lens = pick(exif, 'LensModel', 'LensMake');
      if (lens) summary.push(['Lens', fmtValue(lens)]);
      const expo = [
        exposure(pick(exif, 'ExposureTime')),
        pick(exif, 'FNumber') ? `f/${pick(exif, 'FNumber')}` : undefined,
        pick(exif, 'ISO') ? `ISO ${pick(exif, 'ISO')}` : undefined,
        pick(exif, 'FocalLength') ? `${pick(exif, 'FocalLength')} mm${pick(exif, 'FocalLengthIn35mmFormat') ? ` (${pick(exif, 'FocalLengthIn35mmFormat')} mm equiv.)` : ''}` : undefined,
      ].filter(Boolean);
      if (expo.length) summary.push(['Exposure', expo.join(' · ')]);
      const flash = pick(exif, 'Flash');
      if (flash !== undefined) summary.push(['Flash', fmtValue(flash)]);
      const date = pick(exif, 'DateTimeOriginal', 'CreateDate') ?? pick(ifd0, 'ModifyDate');
      if (date) summary.push(['Date taken', fmtValue(date)]);
      const sw = pick(ifd0, 'Software');
      if (sw) summary.push(['Software', fmtValue(sw)]);
      const orient = pick(ifd0, 'Orientation');
      if (orient) summary.push(['Orientation', fmtValue(orient)]);
      const icc = meta?.icc;
      if (icc) summary.push(['Color profile', fmtValue(pick(icc, 'ProfileDescription', 'ColorSpaceData') ?? 'Embedded')]);
      const artist = pick(ifd0, 'Artist') ?? pick(meta?.iptc, 'Byline');
      if (artist) summary.push(['Author', fmtValue(artist)]);
      const copyright = pick(ifd0, 'Copyright') ?? pick(meta?.iptc, 'CopyrightNotice');
      if (copyright) summary.push(['Copyright', fmtValue(copyright)]);
      if (gps) {
        const lat = gps.latitude.toFixed(6);
        const lon = gps.longitude.toFixed(6);
        const alt = pick(meta?.gps, 'GPSAltitude');
        summary.push([
          'GPS location',
          h(
            'div',
            { class: 'tk-col', style: 'gap:4px' },
            h('span', { style: 'font-family:var(--mono)' }, `${lat}, ${lon}${alt ? ` · ${Math.round(Number(alt))} m altitude` : ''}`),
            h(
              'span',
              { class: 'tk-row' },
              h('a', { href: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}`, target: '_blank', rel: 'noopener noreferrer' }, 'Open in OpenStreetMap'),
              h('a', { href: `https://www.google.com/maps?q=${lat},${lon}`, target: '_blank', rel: 'noopener noreferrer' }, 'Open in Google Maps'),
            ),
          ),
        ]);
      }
      const groups = meta ? Object.entries(meta) : [];
      const tagCount = groups.reduce((n, [, g]) => n + Object.keys(g).length, 0);
      const json = () => JSON.stringify(toJSONSafe({ file: f.name, size: f.size, type: f.type, width: dims?.w, height: dims?.h, gps, ...meta }), null, 2);
      blocks.push(
        panel(
          {
            title: f.name,
            actions: [
              gps ? badge('Contains GPS location', 'warn') : badge(meta ? 'No GPS' : 'No metadata', meta ? '' : 'ok'),
              button('JSON', { size: 'sm', icon: 'download', onClick: () => downloadText(json(), `${baseName(f.name)}-metadata.json`, 'application/json') }),
            ],
          },
          h(
            'div',
            { class: 'tk-row', style: 'align-items:flex-start;gap:16px;flex-wrap:wrap' },
            dims ? h('img', { src: dims.url, alt: '', style: 'max-width:220px;max-height:200px;border-radius:10px;border:1px solid var(--border);background:var(--checker)' }) : null,
            h('div', { style: 'flex:1;min-width:280px' }, kv(summary)),
          ),
          gps ? notice(h('span', null, 'This photo reveals where it was taken. Remove the location before sharing with ', h('a', { href: '/tools/remove-metadata/' }, 'Remove Image Metadata'), '.'), 'warn') : null,
          !meta ? notice('No EXIF, GPS, IPTC or XMP metadata was found in this file. Screenshots, edited and messaging-app images usually have it removed already.', 'info') : null,
          ...groups.map(([name, g]) =>
            h(
              'details',
              { open: groups.length <= 2 || name === 'exif' || name === 'gps' ? true : undefined, style: 'margin-top:12px' },
              h('summary', { style: 'cursor:pointer;font-weight:650;margin-bottom:8px' }, `${GROUP_LABEL[name] ?? name} · ${Object.keys(g).length} tags`),
              table(['Tag', 'Value'], Object.entries(g).map(([k, v]) => [k, fmtValue(v)])),
            ),
          ),
          meta ? h('div', { class: 'tk-hint', style: 'margin-top:8px' }, `${tagCount} tags in ${groups.length} group${groups.length === 1 ? '' : 's'}.`) : null,
        ),
      );
    }
    return { element: h('div', { class: 'tk-col' }, blocks) };
  },
});
