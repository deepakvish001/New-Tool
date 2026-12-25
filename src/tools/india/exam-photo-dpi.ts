/** Change the DPI tag of JPG and PNG files without re-encoding the pixels. */
import { fileTool } from '../../lib/factories';
import { readBytes, baseName } from '../../lib/ui';
import { jpegSegments, readDpi, setJpegDpi, setPngDpi, sniff } from '../images/_a-meta';

/** Keep EXIF X/YResolution in step with JFIF: some programs read EXIF first. */
function patchExifDpi(src: Uint8Array, dpi: number): Uint8Array {
  const b = src.slice();
  try {
    const seg = jpegSegments(b).segs.find((s) => s.marker === 0xe1 && String.fromCharCode(...b.subarray(s.data, s.data + 4)) === 'Exif');
    if (!seg) return b;
    const t = seg.data + 6;
    const le = b[t] === 0x49;
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const ifd = t + v.getUint32(t + 4, le);
    const n = v.getUint16(ifd, le);
    for (let i = 0; i < n; i++) {
      const e = ifd + 2 + i * 12;
      if (e + 12 > seg.end) break;
      const tag = v.getUint16(e, le);
      const type = v.getUint16(e + 2, le);
      if ((tag === 0x011a || tag === 0x011b) && type === 5) {
        const o = t + v.getUint32(e + 8, le);
        if (o + 8 <= seg.end) {
          v.setUint32(o, dpi, le);
          v.setUint32(o + 4, 1, le);
        }
      } else if (tag === 0x0128 && type === 3) v.setUint16(e + 8, 2, le);
    }
  } catch {
    return src;
  }
  return b;
}

/** DPI from EXIF, for camera JPGs that have no JFIF density. */
function readExifDpi(b: Uint8Array): number | null {
  try {
    const seg = jpegSegments(b).segs.find((s) => s.marker === 0xe1 && String.fromCharCode(...b.subarray(s.data, s.data + 4)) === 'Exif');
    if (!seg) return null;
    const t = seg.data + 6;
    const le = b[t] === 0x49;
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const ifd = t + v.getUint32(t + 4, le);
    let res = 0;
    let unit = 2;
    for (let i = 0; i < v.getUint16(ifd, le); i++) {
      const e = ifd + 2 + i * 12;
      if (e + 12 > seg.end) break;
      const tag = v.getUint16(e, le);
      if (tag === 0x011a) {
        const o = t + v.getUint32(e + 8, le);
        if (o + 8 <= seg.end) res = v.getUint32(o, le) / v.getUint32(o + 4, le);
      } else if (tag === 0x0128) unit = v.getUint16(e + 8, le);
    }
    const dpi = Math.round(unit === 3 ? res * 2.54 : res);
    return unit > 1 && Number.isFinite(dpi) && dpi > 0 ? dpi : null;
  } catch {
    return null;
  }
}

function pixelSize(b: Uint8Array, kind: string): [number, number] | null {
  if (kind === 'png') {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    return b.length > 24 ? [v.getUint32(16), v.getUint32(20)] : null;
  }
  const sof = jpegSegments(b).segs.find((s) => s.marker >= 0xc0 && s.marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(s.marker));
  return sof ? [(b[sof.data + 3] << 8) | b[sof.data + 4], (b[sof.data + 1] << 8) | b[sof.data + 2]] : null;
}

export default fileTool({
  accept: 'image/jpeg,image/png,.jpg,.jpeg,.jfif,.png',
  multiple: true,
  auto: true,
  label: 'Drop JPG or PNG photos here or click to choose',
  hint: 'Only the DPI tag changes. Pixels and quality stay exactly the same',
  runLabel: 'Set DPI',
  options: [
    { key: 'preset', label: 'New DPI', type: 'segmented', options: ['72', '96', '100', '150', '200', '300', '600', { value: 'custom', label: 'Custom' }], default: '300' },
    { key: 'custom', label: 'Custom DPI', type: 'number', min: 1, max: 10000, step: 1, default: 250, width: 'sm', showIf: (v) => v.preset === 'custom' },
  ],
  run: async (files, o) => {
    const dpi = Math.round(o.preset === 'custom' ? o.custom : Number(o.preset));
    if (!Number.isFinite(dpi) || dpi < 1 || dpi > 10000) throw new Error('Enter a DPI between 1 and 10000.');
    const out: { name: string; blob: Blob }[] = [];
    const rows: (string | number)[][] = [];
    for (const f of files) {
      const b = await readBytes(f);
      const kind = sniff(b);
      if (kind !== 'jpeg' && kind !== 'png') throw new Error(`${f.name} is not a real JPG or PNG file. Convert it first, then set the DPI.`);
      const before = readDpi(b) ?? (kind === 'jpeg' ? readExifDpi(b) : null);
      const done = kind === 'png' ? setPngDpi(b, dpi) : setJpegDpi(patchExifDpi(b, dpi), dpi);
      if (kind === 'jpeg' && readDpi(done) !== dpi) throw new Error(`${f.name} looks damaged, so its DPI could not be changed.`);
      const size = pixelSize(b, kind);
      out.push({ name: `${baseName(f.name)}-${dpi}dpi.${kind === 'png' ? 'png' : 'jpg'}`, blob: new Blob([done as BlobPart], { type: `image/${kind}` }) });
      rows.push([
        f.name,
        before ? `${before}` : 'Not set',
        `${dpi}`,
        size ? `${size[0]} × ${size[1]} px` : 'Unknown',
        size ? `${((size[0] / dpi) * 2.54).toFixed(2)} × ${((size[1] / dpi) * 2.54).toFixed(2)} cm` : 'Unknown',
      ]);
    }
    return {
      files: out,
      table: { headers: ['File', 'DPI before', 'DPI now', 'Pixels', 'Print size'], rows },
      message: `DPI set to ${dpi}. The image data was copied without re-compression.`,
      zipName: `photos-${dpi}dpi.zip`,
    };
  },
});
