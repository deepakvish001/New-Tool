/** exifr wrapper (lazy loaded) with friendly formatting. */

export async function exifr(): Promise<any> {
  const mod: any = await import('exifr');
  return mod.default ?? mod;
}

export interface MetaGroups {
  [group: string]: Record<string, any>;
}

/** All metadata grouped by segment (ifd0, exif, gps, iptc, xmp, icc, jfif, ihdr…). Never throws. */
export async function readAll(file: Blob): Promise<MetaGroups | null> {
  try {
    const ex = await exifr();
    const r = await ex.parse(file, {
      tiff: true,
      ifd1: false,
      exif: true,
      gps: true,
      interop: true,
      iptc: true,
      xmp: true,
      icc: true,
      jfif: true,
      ihdr: true,
      makerNote: false,
      userComment: true,
      mergeOutput: false,
      translateValues: true,
      reviveValues: true,
      sanitize: true,
    });
    if (!r || typeof r !== 'object') return null;
    const out: MetaGroups = {};
    for (const [k, v] of Object.entries(r)) if (v && typeof v === 'object' && Object.keys(v as object).length) out[k] = v as Record<string, any>;
    return Object.keys(out).length ? out : null;
  } catch {
    return null;
  }
}

export async function readGps(file: Blob): Promise<{ latitude: number; longitude: number } | null> {
  try {
    const ex = await exifr();
    const g = await ex.gps(file);
    if (g && Number.isFinite(g.latitude) && Number.isFinite(g.longitude)) return g;
  } catch {
    /* ignore */
  }
  return null;
}

export const GROUP_LABEL: Record<string, string> = {
  ifd0: 'Image (IFD0)',
  exif: 'EXIF (camera settings)',
  gps: 'GPS location',
  interop: 'Interoperability',
  iptc: 'IPTC (captions, credits)',
  xmp: 'XMP',
  icc: 'ICC color profile',
  jfif: 'JFIF header',
  ihdr: 'PNG header',
};

export function fmtValue(v: any): string {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return isNaN(v.getTime()) ? String(v) : v.toLocaleString();
  if (v instanceof Uint8Array || ArrayBuffer.isView(v)) return `(${(v as any).byteLength ?? (v as any).length} bytes of binary data)`;
  if (Array.isArray(v)) return v.length > 16 ? `[${v.slice(0, 16).map(fmtValue).join(', ')}, …]` : v.map(fmtValue).join(', ');
  if (typeof v === 'object') {
    try {
      return JSON.stringify(v);
    } catch {
      return String(v);
    }
  }
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(Math.round(v * 1e6) / 1e6);
  return String(v);
}

/** "1/250 s" style exposure time. */
export function exposure(t: number | undefined): string | undefined {
  if (!t || !Number.isFinite(t)) return undefined;
  if (t >= 1) return `${Math.round(t * 10) / 10} s`;
  return `1/${Math.round(1 / t)} s`;
}

export function toJSONSafe(v: any): any {
  if (v instanceof Date) return v.toISOString();
  if (v instanceof Uint8Array || ArrayBuffer.isView(v)) return `<${(v as any).byteLength} bytes>`;
  if (Array.isArray(v)) return v.map(toJSONSafe);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, toJSONSafe(x)]));
  return v;
}
