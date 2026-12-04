import { h, badge, table, formatBytes, baseName, extName } from '../../lib/ui';
import { fileTool } from '../../lib/factories';
import { decodeImage, decodedToCanvas, IMAGE_ACCEPT, isHeic } from './_a-decode';
import { sniff, stripJpeg, stripPng, stripWebp, type StripReport } from './_a-meta';
import { readAll, readGps } from './_a-exif';
import { encodeCanvas, type OutFmt } from './_a-img';

export default fileTool({
  accept: IMAGE_ACCEPT,
  multiple: true,
  auto: true,
  label: 'Drop photos to remove their metadata',
  hint: 'JPG, PNG and WebP are cleaned without re-compression · Many files at once · Nothing is uploaded',
  options: [
    { key: 'orientation', label: 'Keep the rotation flag so photos stay upright', type: 'checkbox', default: true },
    { key: 'icc', label: 'Keep the color profile (ICC)', type: 'checkbox', default: true, hint: 'Color profiles hold no personal data and keep colors accurate.' },
  ],
  run: async (files, o, api) => {
    const out: { name: string; blob: Blob }[] = [];
    const rows: (string | number | Node)[][] = [];
    let gpsCount = 0;
    let saved = 0;
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      api.progress(i / files.length, `Cleaning ${f.name}…`);
      const bytes = new Uint8Array(await f.arrayBuffer());
      const kind = sniff(bytes);
      const hadGps = !!(await readGps(f));
      if (hadGps) gpsCount++;
      let rep: StripReport | null = null;
      let blob: Blob;
      let name: string;
      let method = 'Removed without re-encoding';
      try {
        if (kind === 'jpeg') rep = stripJpeg(bytes, { keepICC: o.icc, keepOrientation: o.orientation });
        else if (kind === 'png') rep = stripPng(bytes, { keepICC: o.icc });
        else if (kind === 'webp') rep = stripWebp(bytes, { keepICC: o.icc });
      } catch {
        rep = null;
      }
      if (rep) {
        blob = new Blob([rep.bytes as BlobPart], { type: f.type || `image/${kind}` });
        name = `${baseName(f.name)}-clean.${extName(f.name) || (kind === 'jpeg' ? 'jpg' : kind)}`;
      } else {
        // Other formats: decode and re-encode (pixels only).
        const d = await decodeImage(f);
        const c = decodedToCanvas(d);
        d.release();
        const fmt: OutFmt = isHeic(bytes, f.name) ? 'jpeg' : 'png';
        const enc = await encodeCanvas(c, fmt, 0.95);
        blob = enc.blob;
        name = `${baseName(f.name)}-clean.${fmt === 'jpeg' ? 'jpg' : 'png'}`;
        method = kind === 'gif' ? 'Re-encoded as PNG (first frame)' : `Re-encoded as ${fmt.toUpperCase()}`;
        rep = { bytes: new Uint8Array(0), removed: [{ label: 'All metadata (re-encoded)', size: Math.max(0, f.size - blob.size) }] };
      }
      // Verify: read the cleaned file again.
      const left = await readAll(blob);
      const leftTags = left ? Object.entries(left).filter(([g]) => g !== 'jfif' && g !== 'ihdr' && !(o.icc && g === 'icc')) : [];
      const onlyOrientation = leftTags.length === 1 && leftTags[0][0] === 'ifd0' && Object.keys(leftTags[0][1]).every((k) => k === 'Orientation');
      const clean = !leftTags.length || onlyOrientation;
      const removedBytes = rep.removed.reduce((n, r) => n + r.size, 0);
      saved += Math.max(0, f.size - blob.size);
      out.push({ name, blob });
      rows.push([
        f.name,
        rep.removed.length ? [...new Set(rep.removed.map((r) => r.label))].join(', ') : 'Nothing to remove',
        hadGps ? 'Yes, removed' : 'No',
        formatBytes(removedBytes),
        method,
        clean ? badge('Clean', 'ok') : badge('Some data left', 'warn'),
      ]);
    }
    return {
      files: out,
      zipName: 'clean-images.zip',
      message: `${files.length} image${files.length === 1 ? '' : 's'} cleaned${gpsCount ? ` · GPS location removed from ${gpsCount}` : ''} · ${formatBytes(saved)} of metadata removed.`,
      element: h('div', { class: 'tk-col' }, table(['File', 'Removed', 'GPS', 'Size removed', 'Method', 'Check'], rows)),
    };
  },
});
