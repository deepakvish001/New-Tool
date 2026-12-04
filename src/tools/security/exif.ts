import type { ToolMount } from '../types';
import { fileTool } from '../../lib/factories';
import { h, kv, panel, table, notice, badge, downloadButton, formatBytes, baseName, extName } from '../../lib/ui';

// ---------------------------------------------------------------------------
// Viewer
// ---------------------------------------------------------------------------
const SECTION_NAMES: Record<string, string> = {
  ifd0: 'Image (IFD0)',
  exif: 'Camera settings (EXIF)',
  gps: 'GPS location',
  interop: 'Interoperability',
  ifd1: 'Thumbnail (IFD1)',
  xmp: 'XMP',
  iptc: 'IPTC',
  icc: 'Color profile (ICC)',
  jfif: 'JFIF',
  ihdr: 'PNG header',
};

function fmtVal(v: any): string {
  if (v === null || v === undefined) return '—';
  if (v instanceof Date) return isNaN(v.getTime()) ? String(v) : v.toLocaleString();
  if (v instanceof Uint8Array || v instanceof ArrayBuffer) {
    const b = new Uint8Array(v as ArrayBuffer);
    const hex = Array.from(b.slice(0, 24), (x) => x.toString(16).padStart(2, '0')).join(' ');
    return `${hex}${b.length > 24 ? ' …' : ''} (${b.length} bytes)`;
  }
  if (Array.isArray(v)) return v.length > 16 ? `[${v.slice(0, 16).map(fmtVal).join(', ')}, …] (${v.length})` : v.map(fmtVal).join(', ');
  if (typeof v === 'object') return JSON.stringify(v, (_k, x) => (x instanceof Uint8Array ? `(${x.length} bytes)` : x)).slice(0, 400);
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(Math.round(v * 1e6) / 1e6);
  return String(v).slice(0, 400);
}

function jsonSafe(o: any) {
  return JSON.stringify(o, (_k, x) => (x instanceof Uint8Array ? `base64:${btoa(String.fromCharCode(...x.slice(0, 4096)))}` : x), 2);
}

const viewer = fileTool({
  accept: 'image/*,.heic,.heif,.tif,.tiff,.dng,.cr2,.nef,.arw',
  multiple: false,
  auto: true,
  label: 'Drop a photo to read its metadata',
  hint: 'JPEG, HEIC, PNG, WebP, TIFF, AVIF and many RAW files · stays on your device',
  run: async (files, _o, api) => {
    const f = files[0];
    api.progress(null, 'Reading metadata…');
    const exifr = (await import('exifr')).default;
    let data: any;
    try {
      data = await exifr.parse(f, { tiff: true, exif: true, gps: true, interop: true, ifd1: true, xmp: true, iptc: true, icc: true, jfif: true, ihdr: true, makerNote: false, userComment: true, mergeOutput: false, translateValues: true, reviveValues: true, sanitize: true } as any);
    } catch (e: any) {
      throw new Error(`Could not read metadata: ${e?.message ?? e}. The file may be corrupt or an unsupported format.`);
    }
    let gps: { latitude: number; longitude: number } | undefined;
    try {
      gps = await exifr.gps(f);
    } catch {
      gps = undefined;
    }
    let thumb: string | undefined;
    try {
      thumb = await exifr.thumbnailUrl(f);
    } catch {
      thumb = undefined;
    }
    if (!data || !Object.keys(data).length) {
      return { element: h('div', { class: 'tk-col' }, notice('No metadata found in this file. It has no EXIF, XMP or IPTC data (or it was already removed).', 'success')) };
    }
    const all = Object.assign({}, ...Object.values(data).filter((x) => x && typeof x === 'object'));
    const pick = (...keys: string[]) => keys.map((k) => all[k]).find((v) => v !== undefined && v !== '');
    const privacy: string[] = [];
    if (gps && Number.isFinite(gps.latitude)) privacy.push('GPS location — reveals where the photo was taken');
    if (pick('SerialNumber', 'BodySerialNumber', 'LensSerialNumber', 'InternalSerialNumber')) privacy.push('Camera/lens serial number — can link photos to one device');
    if (pick('OwnerName', 'CameraOwnerName', 'Artist', 'Copyright', 'creator', 'Creator')) privacy.push('Owner or author name');
    if (thumb) privacy.push('Embedded thumbnail — may show the original, uncropped picture');
    if (pick('DateTimeOriginal', 'CreateDate')) privacy.push('Exact date and time the photo was taken');
    const exposure = all.ExposureTime ? (all.ExposureTime < 1 ? `1/${Math.round(1 / all.ExposureTime)} s` : `${all.ExposureTime} s`) : undefined;
    const summary: [string, any][] = [
      ['Camera', [pick('Make'), pick('Model')].filter(Boolean).join(' ') || undefined],
      ['Lens', pick('LensModel', 'Lens', 'LensMake')],
      ['Taken', pick('DateTimeOriginal', 'CreateDate', 'ModifyDate')],
      ['Exposure', [exposure, all.FNumber ? `f/${all.FNumber}` : '', all.ISO ? `ISO ${all.ISO}` : ''].filter(Boolean).join(' · ') || undefined],
      ['Focal length', all.FocalLength ? `${all.FocalLength} mm${all.FocalLengthIn35mmFormat ? ` (${all.FocalLengthIn35mmFormat} mm equiv.)` : ''}` : undefined],
      ['Dimensions', pick('ExifImageWidth', 'ImageWidth') ? `${pick('ExifImageWidth', 'ImageWidth')} × ${pick('ExifImageHeight', 'ImageHeight')}` : undefined],
      ['Orientation', pick('Orientation')],
      ['Software', pick('Software', 'CreatorTool')],
      ['Flash', pick('Flash')],
    ].filter(([, v]) => v !== undefined && v !== '') as [string, any][];
    const sections = Object.entries(data)
      .filter(([, v]) => v && typeof v === 'object' && Object.keys(v as object).length)
      .map(([k, v]) =>
        h(
          'details',
          { class: 'tk-panel', open: k === 'exif' || k === 'gps' || k === 'ifd0' ? true : undefined },
          h('summary', { style: 'cursor:pointer;font-weight:650' }, `${SECTION_NAMES[k] ?? k} · ${Object.keys(v as object).length} tags`),
          h('div', { style: 'margin-top:10px' }, table(['Tag', 'Value'], Object.entries(v as object).map(([tk, tv]) => [tk, fmtVal(tv)]))),
        ),
      );
    const map = gps && Number.isFinite(gps.latitude)
      ? panel(
          'Location',
          kv([
            ['Latitude, longitude', `${gps.latitude.toFixed(6)}, ${gps.longitude.toFixed(6)}`],
            ['Altitude', all.GPSAltitude !== undefined ? `${fmtVal(all.GPSAltitude)} m` : '—'],
            [
              'Open in map',
              h(
                'span',
                { class: 'tk-row' },
                h('a', { href: `https://www.openstreetmap.org/?mlat=${gps.latitude}&mlon=${gps.longitude}#map=16/${gps.latitude}/${gps.longitude}`, target: '_blank', rel: 'noopener noreferrer' }, 'OpenStreetMap'),
                h('a', { href: `https://www.google.com/maps?q=${gps.latitude},${gps.longitude}`, target: '_blank', rel: 'noopener noreferrer' }, 'Google Maps'),
              ),
            ],
          ]),
        )
      : null;
    return {
      stats: [
        { label: 'Metadata tags', value: Object.values(data).reduce((s: number, v: any) => s + (v && typeof v === 'object' ? Object.keys(v).length : 0), 0) },
        { label: 'GPS', value: gps && Number.isFinite(gps.latitude) ? 'Yes' : 'No' },
        { label: 'File size', value: formatBytes(f.size) },
      ],
      element: h(
        'div',
        { class: 'tk-col' },
        privacy.length
          ? notice(h('div', null, h('strong', null, 'Privacy: this photo contains'), h('ul', { style: 'margin:4px 0 0;padding-left:18px' }, privacy.map((p) => h('li', null, p)))), 'warn')
          : notice('No obvious personal data (location, serial numbers, names) found.', 'success'),
        summary.length ? panel('Summary', kv(summary.map(([k, v]) => [k, fmtVal(v)]))) : null,
        map,
        thumb ? panel('Embedded thumbnail', h('img', { src: thumb, alt: 'Embedded EXIF thumbnail', style: 'max-width:240px;border-radius:8px;border:1px solid var(--border)' })) : null,
        h('div', { class: 'tk-row' }, downloadButton('Download all metadata (JSON)', () => jsonSafe(data), `${baseName(f.name)}-metadata.json`, 'application/json')),
        ...sections,
      ),
    };
  },
});

// ---------------------------------------------------------------------------
// Remover (lossless)
// ---------------------------------------------------------------------------
interface Removed {
  name: string;
  size: number;
}

const ascii = (b: Uint8Array, s: number, n: number) => String.fromCharCode(...b.subarray(s, s + n));

function readOrientation(seg: Uint8Array): number {
  // seg: APP1 payload starting with "Exif\0\0"
  const t = 6;
  if (seg.length < t + 8) return 1;
  const le = seg[t] === 0x49;
  const dv = new DataView(seg.buffer, seg.byteOffset, seg.byteLength);
  const u16 = (o: number) => dv.getUint16(o, le);
  const u32 = (o: number) => dv.getUint32(o, le);
  const ifd = t + u32(t + 4);
  if (ifd + 2 > seg.length) return 1;
  const n = u16(ifd);
  for (let i = 0; i < n; i++) {
    const e = ifd + 2 + i * 12;
    if (e + 12 > seg.length) break;
    if (u16(e) === 0x0112) return u16(e + 8);
  }
  return 1;
}

function orientationSegment(o: number): Uint8Array {
  const body = [0x45, 0x78, 0x69, 0x66, 0, 0, 0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, o, 0, 0, 0, 0, 0, 0];
  return new Uint8Array([0xff, 0xe1, 0, body.length + 2, ...body]);
}

function stripJpeg(b: Uint8Array, o: { keepIcc: boolean; keepOrientation: boolean; trailer: boolean }) {
  const removed: Removed[] = [];
  const out: Uint8Array[] = [b.subarray(0, 2)];
  let p = 2;
  let orientation = 1;
  let insertAt = 1;
  let end = b.length;
  while (p < b.length) {
    if (b[p] !== 0xff) throw new Error('Corrupt JPEG: expected a marker.');
    const m = b[p + 1];
    if (m === 0xff) {
      p++;
      continue;
    }
    if (m === 0xd9) {
      out.push(b.subarray(p, p + 2));
      end = p + 2;
      break;
    }
    if ((m >= 0xd0 && m <= 0xd7) || m === 0x01) {
      out.push(b.subarray(p, p + 2));
      p += 2;
      continue;
    }
    const len = (b[p + 2] << 8) | b[p + 3];
    const seg = b.subarray(p, p + 2 + len);
    const payload = b.subarray(p + 4, p + 2 + len);
    if (m === 0xda) {
      // Scan data: copy until EOI, skipping over any further marker segments of progressive files.
      let q = p + 2 + len;
      for (;;) {
        if (q >= b.length - 1) {
          q = b.length;
          break;
        }
        if (b[q] === 0xff) {
          const n2 = b[q + 1];
          if (n2 === 0x00 || n2 === 0xff || (n2 >= 0xd0 && n2 <= 0xd7)) {
            q += n2 === 0xff ? 1 : 2;
            continue;
          }
          if (n2 === 0xd9) {
            q += 2;
            break;
          }
          q += 2 + ((b[q + 2] << 8) | b[q + 3]);
          continue;
        }
        q++;
      }
      out.push(b.subarray(p, q));
      end = q;
      break;
    }
    let drop: string | null = null;
    if (m === 0xe1) {
      if (ascii(payload, 0, 6) === 'Exif\0\0') {
        orientation = readOrientation(payload);
        drop = 'EXIF (camera, GPS, dates)';
      } else if (ascii(payload, 0, 28) === 'http://ns.adobe.com/xap/1.0/') drop = 'XMP metadata';
      else if (ascii(payload, 0, 34) === 'http://ns.adobe.com/xmp/extension/') drop = 'Extended XMP';
      else drop = 'APP1 data';
    } else if (m === 0xed) drop = 'IPTC / Photoshop data';
    else if (m === 0xe2) {
      if (ascii(payload, 0, 12) === 'ICC_PROFILE\0') drop = o.keepIcc ? null : 'ICC color profile';
      else if (ascii(payload, 0, 4) === 'MPF\0') drop = 'Multi-picture index';
      else drop = 'APP2 data';
    } else if (m === 0xe0) {
      if (ascii(payload, 0, 5) === 'JFXX\0') drop = 'JFIF thumbnail';
      else insertAt = out.length + 1;
    } else if (m === 0xee) drop = null; // Adobe colour transform: needed to decode correctly
    else if (m >= 0xe3 && m <= 0xef) drop = `APP${m - 0xe0} vendor data`;
    else if (m === 0xfe) drop = 'Comment';
    if (drop) removed.push({ name: drop, size: seg.length });
    else out.push(seg);
    p += 2 + len;
  }
  if (end < b.length) {
    if (o.trailer) removed.push({ name: 'Data after end of image (thumbnails/trailers)', size: b.length - end });
    else out.push(b.subarray(end));
  }
  if (o.keepOrientation && orientation > 1 && orientation <= 8) out.splice(insertAt, 0, orientationSegment(orientation));
  return { parts: out, removed, note: o.keepOrientation && orientation > 1 ? `Kept orientation (${orientation}) so the photo is not shown sideways.` : '' };
}

function stripPng(b: Uint8Array, o: { keepIcc: boolean; trailer: boolean }) {
  const removed: Removed[] = [];
  const out: Uint8Array[] = [b.subarray(0, 8)];
  let p = 8;
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  while (p + 12 <= b.length) {
    const len = dv.getUint32(p);
    const type = ascii(b, p + 4, 4);
    const chunk = b.subarray(p, p + 12 + len);
    const META: Record<string, string> = { tEXt: 'Text metadata (tEXt)', zTXt: 'Compressed text (zTXt)', iTXt: 'International text / XMP (iTXt)', eXIf: 'EXIF', tIME: 'Modification time' };
    if (META[type]) removed.push({ name: META[type], size: chunk.length });
    else if (type === 'iCCP' && !o.keepIcc) removed.push({ name: 'ICC color profile', size: chunk.length });
    else out.push(chunk);
    p += 12 + len;
    if (type === 'IEND') break;
  }
  if (p < b.length) {
    if (o.trailer) removed.push({ name: 'Data after end of image', size: b.length - p });
    else out.push(b.subarray(p));
  }
  return { parts: out, removed, note: '' };
}

function stripWebp(b: Uint8Array, o: { keepIcc: boolean }) {
  const removed: Removed[] = [];
  const chunks: Uint8Array[] = [];
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let p = 12;
  let vp8x: Uint8Array | null = null;
  const riffEnd = Math.min(b.length, 8 + dv.getUint32(4, true));
  while (p + 8 <= riffEnd) {
    const type = ascii(b, p, 4);
    const size = dv.getUint32(p + 4, true);
    const total = 8 + size + (size & 1);
    const chunk = b.slice(p, Math.min(riffEnd, p + total));
    if (type === 'EXIF') removed.push({ name: 'EXIF', size: chunk.length });
    else if (type === 'XMP ') removed.push({ name: 'XMP metadata', size: chunk.length });
    else if (type === 'ICCP' && !o.keepIcc) removed.push({ name: 'ICC color profile', size: chunk.length });
    else {
      if (type === 'VP8X') vp8x = chunk;
      chunks.push(chunk);
    }
    p += total;
  }
  if (vp8x) {
    vp8x[8] &= ~0x08; // EXIF flag
    vp8x[8] &= ~0x04; // XMP flag
    if (!o.keepIcc) vp8x[8] &= ~0x20;
  }
  const bodyLen = chunks.reduce((s, c) => s + c.length, 0);
  const head = new Uint8Array(12);
  head.set(b.subarray(0, 4), 0);
  new DataView(head.buffer).setUint32(4, bodyLen + 4, true);
  head.set(b.subarray(8, 12), 8);
  return { parts: [head, ...chunks], removed, note: '' };
}

const remover = fileTool({
  accept: '.jpg,.jpeg,.jpe,.jfif,.png,.webp,image/jpeg,image/png,image/webp',
  multiple: true,
  label: 'Drop JPEG, PNG or WebP photos',
  hint: 'Lossless: image data is not re-compressed · files stay on your device',
  runLabel: 'Remove metadata',
  options: [
    { key: 'keepIcc', label: 'Keep colour profile (ICC) — recommended', type: 'checkbox', default: true },
    { key: 'keepOrientation', label: 'Keep rotation (orientation) for JPEG', type: 'checkbox', default: true },
    { key: 'trailer', label: 'Remove hidden data after the image (thumbnails, trailers)', type: 'checkbox', default: true },
  ],
  run: async (files, o, api) => {
    const out: { name: string; blob: Blob }[] = [];
    const rows: (string | number)[][] = [];
    const errors: string[] = [];
    let saved = 0;
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      api.progress(i / files.length, `Cleaning ${f.name}…`);
      try {
        const b = new Uint8Array(await f.arrayBuffer());
        let r: { parts: Uint8Array[]; removed: Removed[]; note: string };
        let fmt: string;
        if (b[0] === 0xff && b[1] === 0xd8) {
          fmt = 'JPEG';
          r = stripJpeg(b, { keepIcc: o.keepIcc, keepOrientation: o.keepOrientation, trailer: o.trailer });
        } else if (ascii(b, 1, 3) === 'PNG') {
          fmt = 'PNG';
          r = stripPng(b, { keepIcc: o.keepIcc, trailer: o.trailer });
        } else if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP') {
          fmt = 'WebP';
          r = stripWebp(b, { keepIcc: o.keepIcc });
        } else throw new Error('not a JPEG, PNG or WebP file');
        const blob = new Blob(r.parts as BlobPart[], { type: fmt === 'JPEG' ? 'image/jpeg' : fmt === 'PNG' ? 'image/png' : 'image/webp' });
        const ext = extName(f.name) || fmt.toLowerCase();
        out.push({ name: `${baseName(f.name)}-clean.${ext}`, blob });
        saved += f.size - blob.size;
        rows.push([f.name, fmt, r.removed.length ? r.removed.map((x) => `${x.name} (${formatBytes(x.size)})`).join('; ') : 'Nothing to remove', formatBytes(f.size), formatBytes(blob.size)]);
        if (r.note) rows[rows.length - 1][2] += ` · ${r.note}`;
      } catch (e: any) {
        errors.push(`${f.name}: ${e?.message ?? e}`);
      }
    }
    if (!out.length) throw new Error(errors.join('\n') || 'No files could be processed.');
    return {
      files: out,
      zipName: 'clean-photos.zip',
      message: `Removed metadata from ${out.length} file${out.length > 1 ? 's' : ''} without re-compressing (${formatBytes(saved)} saved).`,
      element: h(
        'div',
        { class: 'tk-col' },
        errors.length ? notice(h('div', null, errors.map((e) => h('div', null, e))), 'error') : null,
        panel({ title: 'What was removed', actions: [badge('Lossless', 'ok')] }, table(['File', 'Format', 'Removed', 'Before', 'After'], rows)),
      ),
    };
  },
});

export default {
  'exif-viewer': viewer,
  'exif-remover': remover,
} satisfies Record<string, ToolMount>;
