/**
 * Container parsers: MP4/MOV/M4A (ISO BMFF boxes), Matroska/WebM (EBML), AVI (RIFF).
 * Reads only the parts of the file it needs (Blob.slice), so large videos are fine.
 */

export interface TrackInfo {
  kind: 'video' | 'audio' | 'subtitle' | 'other';
  id?: number;
  codec: string;
  codecName: string;
  profile?: string;
  width?: number;
  height?: number;
  displayWidth?: number;
  displayHeight?: number;
  fps?: number;
  variableFps?: boolean;
  frames?: number;
  keyframes?: number;
  sampleRate?: number;
  channels?: number;
  bitDepth?: number;
  bitrate?: number;
  duration?: number;
  language?: string;
  name?: string;
  rotation?: number;
  enabled?: boolean;
  colour?: string;
}
export interface ContainerInfo {
  format: string;
  brand?: string;
  duration?: number;
  created?: Date;
  modified?: Date;
  tracks: TrackInfo[];
  tags: [string, string][];
  cover?: Blob;
  notes: string[];
  location?: string;
  fragmented?: boolean;
}

const td = new TextDecoder('utf-8');
const latin1 = new TextDecoder('latin1');
const str4 = (b: Uint8Array, i: number) => String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]);
const u16 = (b: Uint8Array, i: number) => (b[i] << 8) | b[i + 1];
const u32 = (b: Uint8Array, i: number) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
const u64 = (b: Uint8Array, i: number) => u32(b, i) * 4294967296 + u32(b, i + 4);
const s32 = (b: Uint8Array, i: number) => (b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3];

async function readAt(f: Blob, start: number, len: number): Promise<Uint8Array> {
  return new Uint8Array(await f.slice(start, Math.min(f.size, start + len)).arrayBuffer());
}

export const CODEC_NAMES: Record<string, string> = {
  avc1: 'H.264 / AVC',
  avc3: 'H.264 / AVC',
  hvc1: 'H.265 / HEVC',
  hev1: 'H.265 / HEVC',
  vp08: 'VP8',
  vp09: 'VP9',
  av01: 'AV1',
  mp4v: 'MPEG-4 Part 2',
  'jpeg': 'Motion JPEG',
  mjpa: 'Motion JPEG',
  apch: 'Apple ProRes 422 HQ',
  apcn: 'Apple ProRes 422',
  apcs: 'Apple ProRes 422 LT',
  apco: 'Apple ProRes 422 Proxy',
  ap4h: 'Apple ProRes 4444',
  s263: 'H.263',
  mp4a: 'AAC',
  Opus: 'Opus',
  fLaC: 'FLAC',
  alac: 'Apple Lossless (ALAC)',
  'ac-3': 'Dolby Digital (AC-3)',
  'ec-3': 'Dolby Digital Plus (E-AC-3)',
  '.mp3': 'MP3',
  samr: 'AMR-NB',
  sawb: 'AMR-WB',
  lpcm: 'PCM',
  sowt: 'PCM (little-endian)',
  twos: 'PCM (big-endian)',
  ipcm: 'PCM',
  tx3g: 'Timed text',
  wvtt: 'WebVTT',
  c608: 'CEA-608 captions',
  V_VP8: 'VP8',
  V_VP9: 'VP9',
  V_AV1: 'AV1',
  'V_MPEG4/ISO/AVC': 'H.264 / AVC',
  'V_MPEGH/ISO/HEVC': 'H.265 / HEVC',
  V_THEORA: 'Theora',
  'V_MPEG4/ISO/ASP': 'MPEG-4 Part 2',
  V_MJPEG: 'Motion JPEG',
  A_OPUS: 'Opus',
  A_VORBIS: 'Vorbis',
  A_AAC: 'AAC',
  'A_MPEG/L3': 'MP3',
  A_FLAC: 'FLAC',
  A_AC3: 'Dolby Digital (AC-3)',
  A_EAC3: 'Dolby Digital Plus',
  'A_PCM/INT/LIT': 'PCM',
  'A_PCM/FLOAT/IEEE': 'PCM float',
  'S_TEXT/UTF8': 'Subtitles (SRT)',
  'S_TEXT/WEBVTT': 'Subtitles (WebVTT)',
  'S_TEXT/ASS': 'Subtitles (ASS)',
  'S_HDMV/PGS': 'Subtitles (PGS)',
};
const AVC_PROFILES: Record<number, string> = { 66: 'Baseline', 77: 'Main', 88: 'Extended', 100: 'High', 110: 'High 10', 122: 'High 4:2:2', 244: 'High 4:4:4' };
const AAC_TYPES: Record<number, string> = { 1: 'AAC Main', 2: 'AAC LC', 3: 'AAC SSR', 4: 'AAC LTP', 5: 'HE-AAC (SBR)', 29: 'HE-AAC v2 (PS)', 23: 'AAC LD', 39: 'AAC ELD', 42: 'xHE-AAC' };

// ---------------------------------------------------------------------------
// ISO BMFF (MP4, MOV, M4A, 3GP)
// ---------------------------------------------------------------------------
interface Box {
  type: string;
  start: number; // absolute offset (in buffer) of payload
  end: number;
  hdr: number;
}
function boxesIn(b: Uint8Array, start: number, end: number): Box[] {
  const out: Box[] = [];
  let p = start;
  while (p + 8 <= end) {
    let size = u32(b, p);
    const type = str4(b, p + 4);
    let hdr = 8;
    if (size === 1) {
      if (p + 16 > end) break;
      size = u64(b, p + 8);
      hdr = 16;
    } else if (size === 0) size = end - p;
    if (size < hdr || p + size > end + 8) {
      if (size < hdr) break;
    }
    out.push({ type, start: p + hdr, end: Math.min(end, p + size), hdr });
    p += size;
  }
  return out;
}
const child = (b: Uint8Array, box: Box, type: string, skip = 0) => boxesIn(b, box.start + skip, box.end).find((x) => x.type === type);
const children = (b: Uint8Array, box: Box, skip = 0) => boxesIn(b, box.start + skip, box.end);
const mp4Date = (secs: number) => (secs > 0 ? new Date((secs - 2082844800) * 1000) : undefined);

function parseEsds(b: Uint8Array, box: Box): { oti?: number; aot?: number; avgBitrate?: number } {
  // descriptors: tag, size (variable length)
  let p = box.start + 4;
  const res: { oti?: number; aot?: number; avgBitrate?: number } = {};
  const readLen = () => {
    let n = 0;
    for (let k = 0; k < 4; k++) {
      const c = b[p++];
      n = (n << 7) | (c & 0x7f);
      if (!(c & 0x80)) break;
    }
    return n;
  };
  while (p < box.end) {
    const tagId = b[p++];
    const len = readLen();
    if (tagId === 0x03) {
      const flags = b[p + 2];
      p += 3;
      if (flags & 0x80) p += 2;
      if (flags & 0x40) p += 1 + b[p];
      if (flags & 0x20) p += 2;
      continue;
    }
    if (tagId === 0x04) {
      res.oti = b[p];
      res.avgBitrate = u32(b, p + 9);
      p += 13;
      continue;
    }
    if (tagId === 0x05) {
      let aot = b[p] >> 3;
      if (aot === 31) aot = 32 + (((b[p] & 7) << 3) | (b[p + 1] >> 5));
      res.aot = aot;
      // SBR/PS explicit signalling (common in HE-AAC files)
      p += len;
      continue;
    }
    p += len;
  }
  return res;
}

function parseIlst(b: Uint8Array, ilst: Box, info: ContainerInfo) {
  const names: Record<string, string> = {
    '©nam': 'Title',
    '©ART': 'Artist',
    aART: 'Album artist',
    '©alb': 'Album',
    '©day': 'Year',
    '©gen': 'Genre',
    '©wrt': 'Composer',
    '©cmt': 'Comment',
    '©too': 'Encoder',
    '©lyr': 'Lyrics',
    desc: 'Description',
    cprt: 'Copyright',
    '©grp': 'Grouping',
  };
  for (const item of children(b, ilst)) {
    const data = child(b, item, 'data');
    if (!data) continue;
    const type = u32(b, data.start) & 0xffffff;
    const payload = b.subarray(data.start + 8, data.end);
    if (item.type === 'covr') {
      info.cover = new Blob([payload.slice()], { type: type === 14 ? 'image/png' : 'image/jpeg' });
    } else if (item.type === 'trkn' || item.type === 'disk') {
      if (payload.length >= 6) info.tags.push([item.type === 'trkn' ? 'Track' : 'Disc', `${u16(payload, 2)}${u16(payload, 4) ? ' / ' + u16(payload, 4) : ''}`]);
    } else if (names[item.type] && type === 1) info.tags.push([names[item.type], td.decode(payload)]);
    else if (item.type === 'tmpo' && payload.length >= 2) info.tags.push(['BPM', String(u16(payload, 0))]);
  }
}

async function probeMp4(file: Blob, head: Uint8Array): Promise<ContainerInfo> {
  const info: ContainerInfo = { format: 'MP4', tracks: [], tags: [], notes: [] };
  // walk top-level boxes using slices
  let p = 0;
  let moov: Uint8Array | null = null;
  let mdatSize = 0;
  const top: string[] = [];
  while (p + 8 <= file.size && top.length < 2000) {
    const hb = p + 16 <= head.length ? head.subarray(p, p + 16) : await readAt(file, p, 16);
    let size = u32(hb, 0);
    const type = str4(hb, 4);
    if (!/^[\x20-\x7e©]{4}$/.test(type)) break;
    if (size === 1) size = u64(hb, 8);
    else if (size === 0) size = file.size - p;
    if (size < 8) break;
    top.push(type);
    if (type === 'ftyp') {
      const fb = await readAt(file, p, Math.min(size, 256));
      info.brand = str4(fb, 8).trim();
      const compat: string[] = [];
      for (let i = 16; i + 4 <= fb.length; i += 4) compat.push(str4(fb, i).trim());
      info.notes.push(`Brands: ${info.brand}${compat.length ? ' (' + compat.filter(Boolean).join(', ') + ')' : ''}`);
    } else if (type === 'moov') {
      if (size > 200 * 1024 * 1024) throw new Error('The movie header is unusually large.');
      moov = await readAt(file, p, size);
    } else if (type === 'mdat') mdatSize += size;
    else if (type === 'moof') info.fragmented = true;
    p += size;
  }
  const brand = info.brand ?? '';
  info.format = brand === 'qt' ? 'QuickTime (MOV)' : /^M4A|^M4B|^M4P/.test(brand) ? 'MPEG-4 Audio (M4A)' : /^3g/.test(brand) ? '3GPP' : /^f4v/.test(brand) ? 'F4V' : 'MPEG-4 (MP4)';
  if (!moov) {
    info.notes.push('No movie header (moov) found. The file may be incomplete.');
    return info;
  }
  const b = moov;
  const root: Box = { type: 'moov', start: 8, end: b.length, hdr: 8 };
  const mvhd = child(b, root, 'mvhd');
  if (mvhd) {
    const v = b[mvhd.start];
    const o = mvhd.start + 4;
    const created = v === 1 ? u64(b, o) : u32(b, o);
    const modified = v === 1 ? u64(b, o + 8) : u32(b, o + 4);
    const ts = v === 1 ? u32(b, o + 16) : u32(b, o + 8);
    const dur = v === 1 ? u64(b, o + 20) : u32(b, o + 12);
    info.created = mp4Date(created);
    info.modified = mp4Date(modified);
    if (ts) info.duration = dur / ts;
  }
  if (child(b, root, 'mvex')) info.fragmented = true;
  for (const trak of children(b, root).filter((x) => x.type === 'trak')) {
    const t: TrackInfo = { kind: 'other', codec: '?', codecName: 'Unknown' };
    const tkhd = child(b, trak, 'tkhd');
    if (tkhd) {
      const v = b[tkhd.start];
      t.enabled = (b[tkhd.start + 3] & 1) === 1;
      const o = tkhd.start + 4 + (v === 1 ? 16 : 8);
      t.id = u32(b, o);
      const mo = tkhd.start + 4 + (v === 1 ? 32 : 20) + 8 + 2 + 2 + 2 + 2; // after duration, reserved, layer, alt group, volume, reserved
      const a = s32(b, mo) / 65536;
      const bb = s32(b, mo + 4) / 65536;
      const rot = Math.round((Math.atan2(bb, a) * 180) / Math.PI);
      t.rotation = ((rot % 360) + 360) % 360;
      const wo = mo + 36;
      t.displayWidth = u32(b, wo) / 65536;
      t.displayHeight = u32(b, wo + 4) / 65536;
    }
    const mdia = child(b, trak, 'mdia');
    if (!mdia) continue;
    let ts = 0;
    const mdhd = child(b, mdia, 'mdhd');
    if (mdhd) {
      const v = b[mdhd.start];
      const o = mdhd.start + 4 + (v === 1 ? 16 : 8);
      ts = u32(b, o);
      const dur = v === 1 ? u64(b, o + 4) : u32(b, o + 4);
      if (ts) t.duration = dur / ts;
      const lo = o + (v === 1 ? 12 : 8);
      const lang = u16(b, lo);
      const l = String.fromCharCode(((lang >> 10) & 31) + 0x60, ((lang >> 5) & 31) + 0x60, (lang & 31) + 0x60);
      if (/^[a-z]{3}$/.test(l) && l !== 'und') t.language = l;
    }
    const hdlr = child(b, mdia, 'hdlr');
    if (hdlr) {
      const ht = str4(b, hdlr.start + 8);
      t.kind = ht === 'vide' ? 'video' : ht === 'soun' ? 'audio' : ht === 'text' || ht === 'sbtl' || ht === 'subt' || ht === 'clcp' ? 'subtitle' : 'other';
      const nm = latin1.decode(b.subarray(hdlr.start + 24, hdlr.end)).replace(/\0.*$/s, '').trim();
      if (nm && !/handler$/i.test(nm)) t.name = nm;
    }
    const stbl = (() => {
      const minf = child(b, mdia, 'minf');
      return minf ? child(b, minf, 'stbl') : undefined;
    })();
    if (stbl) {
      const stsd = child(b, stbl, 'stsd');
      if (stsd) {
        const entries = boxesIn(b, stsd.start + 8, stsd.end);
        const e = entries[0];
        if (e) {
          t.codec = e.type;
          t.codecName = CODEC_NAMES[e.type] ?? e.type;
          if (t.kind === 'video' || /^(avc|hvc|hev|vp0|av01|mp4v|jpeg|ap)/.test(e.type)) {
            t.width = u16(b, e.start + 24);
            t.height = u16(b, e.start + 26);
            const subs = boxesIn(b, e.start + 78, e.end);
            for (const s of subs) {
              if (s.type === 'avcC') {
                const prof = b[s.start + 1];
                const lvl = b[s.start + 3];
                t.profile = `${AVC_PROFILES[prof] ?? 'Profile ' + prof}, level ${(lvl / 10).toFixed(1)}`;
                t.codec = `${e.type}.${[b[s.start + 1], b[s.start + 2], b[s.start + 3]].map((x) => x.toString(16).padStart(2, '0')).join('')}`;
              } else if (s.type === 'hvcC') {
                const prof = b[s.start + 1] & 31;
                t.profile = `${prof === 1 ? 'Main' : prof === 2 ? 'Main 10' : prof === 3 ? 'Main Still' : 'Profile ' + prof}, level ${(b[s.start + 12] / 30).toFixed(1)}`;
              } else if (s.type === 'vpcC') {
                t.profile = `Profile ${b[s.start + 4]}, level ${(b[s.start + 5] / 10).toFixed(1)}, ${b[s.start + 6] >> 4}-bit`;
              } else if (s.type === 'av1C') {
                t.profile = `Profile ${b[s.start + 1] >> 5}, level ${b[s.start + 1] & 31}`;
              } else if (s.type === 'colr' && str4(b, s.start) === 'nclx') {
                const prim = u16(b, s.start + 4);
                const trc = u16(b, s.start + 6);
                t.colour = trc === 16 ? 'HDR (PQ)' : trc === 18 ? 'HDR (HLG)' : prim === 9 ? 'BT.2020' : prim === 1 ? 'BT.709 (SDR)' : `primaries ${prim}`;
              }
            }
          } else if (t.kind === 'audio' || ['mp4a', 'Opus', 'fLaC', 'alac', 'ac-3', 'ec-3', '.mp3', 'samr', 'sawb'].includes(e.type)) {
            const ver = u16(b, e.start + 8);
            t.channels = u16(b, e.start + 16);
            t.bitDepth = u16(b, e.start + 18);
            t.sampleRate = u32(b, e.start + 24) / 65536;
            const skip = ver === 1 ? 16 : ver === 2 ? 36 : 0;
            for (const s of boxesIn(b, e.start + 28 + skip, e.end)) {
              if (s.type === 'esds') {
                const es = parseEsds(b, s);
                if (es.oti === 0x6b || es.oti === 0x69) {
                  t.codecName = 'MP3';
                  t.codec = 'mp4a.6b';
                } else if (es.aot) {
                  t.codecName = AAC_TYPES[es.aot] ?? `AAC (type ${es.aot})`;
                  t.codec = `mp4a.40.${es.aot}`;
                }
                if (es.avgBitrate) t.bitrate = es.avgBitrate;
              } else if (s.type === 'dOps') {
                t.channels = b[s.start + 1];
              }
            }
            if (ver === 2) {
              // QuickTime v2 sound description: sample rate as float64
              const dv = new DataView(b.buffer, b.byteOffset + e.start + 32, 8);
              t.sampleRate = Math.round(dv.getFloat64(0));
              t.channels = u32(b, e.start + 40);
            }
            if (t.bitDepth === 16 && /^(mp4a|Opus|ac-3|ec-3|\.mp3)/.test(t.codec)) t.bitDepth = undefined;
          }
        }
      }
      const stts = child(b, stbl, 'stts');
      if (stts) {
        const n = u32(b, stts.start + 4);
        let frames = 0;
        let total = 0;
        const deltas = new Set<number>();
        for (let i = 0; i < n && stts.start + 8 + i * 8 + 8 <= stts.end; i++) {
          const c = u32(b, stts.start + 8 + i * 8);
          const d = u32(b, stts.start + 12 + i * 8);
          frames += c;
          total += c * d;
          if (c > 1) deltas.add(d);
        }
        t.frames = frames;
        if (t.kind === 'video' && total > 0 && ts) {
          t.fps = frames / (total / ts);
          t.variableFps = deltas.size > 1;
        }
      }
      const stsz = child(b, stbl, 'stsz');
      if (stsz && t.duration) {
        const fixed = u32(b, stsz.start + 4);
        const count = u32(b, stsz.start + 8);
        let bytes = 0;
        if (fixed) bytes = fixed * count;
        else for (let i = 0; i < count && stsz.start + 12 + i * 4 + 4 <= stsz.end; i++) bytes += u32(b, stsz.start + 12 + i * 4);
        if (bytes && !t.bitrate) t.bitrate = (bytes * 8) / t.duration;
        else if (bytes) t.bitrate = (bytes * 8) / t.duration;
      }
      const stss = child(b, stbl, 'stss');
      if (stss) t.keyframes = u32(b, stss.start + 4);
    }
    info.tracks.push(t);
  }
  const udta = child(b, root, 'udta');
  if (udta) {
    for (const u of children(b, udta)) {
      if (u.type === '©xyz') {
        const len = u16(b, u.start);
        info.location = latin1.decode(b.subarray(u.start + 4, u.start + 4 + len)).replace(/\/$/, '');
      } else if (u.type === 'meta') {
        // meta is a full box in MP4 (version/flags) but not in QuickTime
        const skip = str4(b, u.start + 4) === 'hdlr' ? 0 : 4;
        const ilst = child(b, u, 'ilst', skip);
        if (ilst) parseIlst(b, ilst, info);
      } else if (u.type.startsWith('©') && u.end - u.start > 4) {
        const len = u16(b, u.start);
        const v = td.decode(b.subarray(u.start + 4, u.start + 4 + len)).trim();
        const nm: Record<string, string> = { '©nam': 'Title', '©day': 'Date', '©mak': 'Make', '©mod': 'Model', '©swr': 'Software', '©too': 'Encoder', '©cmt': 'Comment' };
        if (v && nm[u.type]) info.tags.push([nm[u.type], v]);
      }
    }
  }
  // QuickTime metadata (Apple devices): moov/meta with keys + ilst
  const meta = child(b, root, 'meta');
  if (meta) {
    const keysBox = child(b, meta, 'keys');
    const ilst = child(b, meta, 'ilst');
    if (keysBox && ilst) {
      const keys: string[] = [];
      let q = keysBox.start + 8;
      const n = u32(b, keysBox.start + 4);
      for (let i = 0; i < n && q + 8 <= keysBox.end; i++) {
        const sz = u32(b, q);
        keys.push(latin1.decode(b.subarray(q + 8, q + sz)));
        q += sz;
      }
      for (const item of children(b, ilst)) {
        const idx = u32(b, item.start - item.hdr + 4) - 1;
        const data = child(b, item, 'data');
        const k = keys[idx];
        if (!k || !data) continue;
        const v = td.decode(b.subarray(data.start + 8, data.end)).trim();
        const short = k.replace('com.apple.quicktime.', '');
        if (short === 'location.ISO6709') info.location = v.replace(/\/$/, '');
        else if (/^(make|model|software|creationdate|title|author|description)$/.test(short)) info.tags.push([short.charAt(0).toUpperCase() + short.slice(1).replace('creationdate', 'Creation date'), v]);
      }
    }
  }
  if (mdatSize && info.duration) info.notes.push(`Media data: ${(mdatSize / 1048576).toFixed(1)} MB`);
  if (info.fragmented) info.notes.push('Fragmented MP4 (streaming layout).');
  return info;
}

// ---------------------------------------------------------------------------
// Matroska / WebM (EBML)
// ---------------------------------------------------------------------------
function vint(b: Uint8Array, p: number, keepMarker: boolean): { v: number; len: number; unknown: boolean } | null {
  const first = b[p];
  if (first === undefined) return null;
  let len = 1;
  let mask = 0x80;
  while (len <= 8 && !(first & mask)) {
    len++;
    mask >>= 1;
  }
  if (len > 8 || p + len > b.length) return null;
  let v = keepMarker ? first : first & (mask - 1);
  let allOnes = (first & (mask - 1)) === mask - 1;
  for (let i = 1; i < len; i++) {
    v = v * 256 + b[p + i];
    if (b[p + i] !== 0xff) allOnes = false;
  }
  return { v, len, unknown: allOnes };
}
function uintBE(b: Uint8Array, p: number, n: number) {
  let v = 0;
  for (let i = 0; i < n; i++) v = v * 256 + b[p + i];
  return v;
}
function floatBE(b: Uint8Array, p: number, n: number) {
  const dv = new DataView(b.buffer, b.byteOffset + p, n);
  return n === 4 ? dv.getFloat32(0) : dv.getFloat64(0);
}

export function ebmlElements(b: Uint8Array, start: number, end: number, cb: (id: number, data: number, size: number, unknown: boolean) => boolean | void) {
  let p = start;
  while (p < end) {
    const id = vint(b, p, true);
    if (!id) break;
    const sz = vint(b, p + id.len, false);
    if (!sz) break;
    const data = p + id.len + sz.len;
    const size = sz.unknown ? end - data : sz.v;
    if (cb(id.v, data, size, sz.unknown) === false) return;
    if (sz.unknown) {
      p = data; // descend into unknown-size masters
      continue;
    }
    p = data + size;
  }
}

async function probeMkv(file: Blob): Promise<ContainerInfo> {
  const b = await readAt(file, 0, 4 * 1024 * 1024);
  const info: ContainerInfo = { format: 'Matroska', tracks: [], tags: [], notes: [] };
  let scale = 1e6;
  let dur: number | undefined;
  const MASTERS = new Set([0x18538067, 0x1549a966, 0x1654ae6b, 0xae, 0xe0, 0xe1, 0x1a45dfa3, 0x55b0]);
  let cur: TrackInfo | null = null;
  const done = { v: false };
  const walk = (s: number, e: number, depth: number) => {
    ebmlElements(b, s, e, (id, d, size, unknown) => {
      if (done.v) return false;
      const end = Math.min(b.length, d + size);
      switch (id) {
        case 0x4282:
          info.format = td.decode(b.subarray(d, end)) === 'webm' ? 'WebM' : 'Matroska (MKV)';
          break;
        case 0x2ad7b1:
          scale = uintBE(b, d, size);
          break;
        case 0x4489:
          dur = floatBE(b, d, size);
          break;
        case 0x4461: {
          if (size === 8) {
            const ns = Number(new DataView(b.buffer, b.byteOffset + d, 8).getBigInt64(0));
            info.created = new Date(Date.UTC(2001, 0, 1) + ns / 1e6);
          }
          break;
        }
        case 0x7ba9:
          info.tags.push(['Title', td.decode(b.subarray(d, end))]);
          break;
        case 0x4d80:
          info.tags.push(['Muxing app', td.decode(b.subarray(d, end))]);
          break;
        case 0x5741:
          info.tags.push(['Writing app', td.decode(b.subarray(d, end))]);
          break;
        case 0xae:
          cur = { kind: 'other', codec: '?', codecName: 'Unknown' };
          info.tracks.push(cur);
          walk(d, end, depth + 1);
          cur = null;
          return;
        case 0xd7:
          if (cur) cur.id = uintBE(b, d, size);
          break;
        case 0x83:
          if (cur) {
            const t = uintBE(b, d, size);
            cur.kind = t === 1 ? 'video' : t === 2 ? 'audio' : t === 17 ? 'subtitle' : 'other';
          }
          break;
        case 0x86:
          if (cur) {
            cur.codec = latin1.decode(b.subarray(d, end));
            cur.codecName = CODEC_NAMES[cur.codec] ?? cur.codec;
          }
          break;
        case 0x536e:
          if (cur) cur.name = td.decode(b.subarray(d, end));
          break;
        case 0x22b59c:
          if (cur) {
            const l = latin1.decode(b.subarray(d, end));
            if (l !== 'und') cur.language = l;
          }
          break;
        case 0x23e383:
          if (cur) cur.fps = 1e9 / uintBE(b, d, size);
          break;
        case 0xb0:
          if (cur) cur.width = uintBE(b, d, size);
          break;
        case 0xba:
          if (cur) cur.height = uintBE(b, d, size);
          break;
        case 0x54b0:
          if (cur) cur.displayWidth = uintBE(b, d, size);
          break;
        case 0x54ba:
          if (cur) cur.displayHeight = uintBE(b, d, size);
          break;
        case 0xb5:
          if (cur) cur.sampleRate = floatBE(b, d, size);
          break;
        case 0x9f:
          if (cur) cur.channels = uintBE(b, d, size);
          break;
        case 0x6264:
          if (cur) cur.bitDepth = uintBE(b, d, size);
          break;
        case 0x1f43b675: // Cluster: media data starts, stop
          if (info.tracks.length) done.v = true;
          return false;
        default:
          if (MASTERS.has(id)) {
            if (unknown) return; // continue descending linearly
            walk(d, end, depth + 1);
          }
      }
    });
  };
  walk(0, b.length, 0);
  if (dur !== undefined) info.duration = (dur * scale) / 1e9;
  else info.notes.push('The file does not store its duration (typical for browser recordings).');
  return info;
}

// ---------------------------------------------------------------------------
// AVI
// ---------------------------------------------------------------------------
async function probeAvi(file: Blob): Promise<ContainerInfo> {
  const b = await readAt(file, 0, 256 * 1024);
  const info: ContainerInfo = { format: 'AVI', tracks: [], tags: [], notes: [] };
  const le32 = (i: number) => (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0;
  const le16 = (i: number) => b[i] | (b[i + 1] << 8);
  let fps = 0;
  let frames = 0;
  let cur: TrackInfo | null = null;
  const walk = (s: number, e: number) => {
    let p = s;
    while (p + 8 <= e) {
      const id = str4(b, p);
      const size = le32(p + 4);
      const d = p + 8;
      if (id === 'LIST') walk(d + 4, Math.min(e, d + size));
      else if (id === 'avih') {
        const us = le32(d);
        if (us) fps = 1e6 / us;
        frames = le32(d + 16);
      } else if (id === 'strh') {
        const type = str4(b, d);
        const handler = str4(b, d + 4);
        const scale = le32(d + 20);
        const rate = le32(d + 24);
        cur = { kind: type === 'vids' ? 'video' : type === 'auds' ? 'audio' : 'other', codec: handler, codecName: handler };
        if (cur.kind === 'video' && scale) cur.fps = rate / scale;
        info.tracks.push(cur);
      } else if (id === 'strf' && cur) {
        if (cur.kind === 'video') {
          cur.width = le32(d + 4);
          cur.height = Math.abs(le32(d + 8) | 0);
          const comp = str4(b, d + 16);
          cur.codec = comp;
          cur.codecName = /^(H264|h264|X264|x264|avc1)$/.test(comp) ? 'H.264' : /^(XVID|xvid|DIVX|divx|DX50|FMP4)$/.test(comp) ? 'MPEG-4 Part 2 (Xvid/DivX)' : /^(MJPG|mjpg)$/.test(comp) ? 'Motion JPEG' : comp;
        } else if (cur.kind === 'audio') {
          const tagId = le16(d);
          cur.channels = le16(d + 2);
          cur.sampleRate = le32(d + 4);
          cur.bitrate = le32(d + 8) * 8;
          cur.codecName = tagId === 1 ? 'PCM' : tagId === 0x55 ? 'MP3' : tagId === 0x2000 ? 'AC-3' : tagId === 0xff || tagId === 0x1610 ? 'AAC' : `format 0x${tagId.toString(16)}`;
          cur.codec = cur.codecName;
        }
      } else if (id === 'movi') return;
      p = d + size + (size & 1);
    }
  };
  walk(12, b.length);
  if (fps && frames) info.duration = frames / fps;
  for (const t of info.tracks) if (t.kind === 'video') t.frames = frames;
  return info;
}

/** Identify and parse a media container. Returns null for unknown formats. */
export async function probeContainer(file: Blob): Promise<ContainerInfo | null> {
  const head = await readAt(file, 0, 64 * 1024);
  if (head.length < 12) return null;
  if (head[0] === 0x1a && head[1] === 0x45 && head[2] === 0xdf && head[3] === 0xa3) return probeMkv(file);
  if (str4(head, 0) === 'RIFF' && str4(head, 8) === 'AVI ') return probeAvi(file);
  const t = str4(head, 4);
  if (['ftyp', 'moov', 'mdat', 'free', 'wide', 'skip', 'pnot'].includes(t)) return probeMp4(file, head);
  return null;
}

// ---------------------------------------------------------------------------
// MP4: remove tracks without re-encoding (used to mute videos instantly)
// ---------------------------------------------------------------------------
/** Returns a new MP4 without audio tracks, or null when the layout is not supported. */
export async function mp4WithoutAudio(file: Blob): Promise<Blob | null> {
  const head = await readAt(file, 0, 64);
  if (!['ftyp', 'moov', 'mdat', 'free', 'wide'].includes(str4(head, 4))) return null;
  // locate top-level boxes
  const tops: { type: string; start: number; size: number }[] = [];
  let p = 0;
  while (p + 8 <= file.size) {
    const hb = await readAt(file, p, 16);
    let size = u32(hb, 0);
    const type = str4(hb, 4);
    if (size === 1) size = u64(hb, 8);
    else if (size === 0) size = file.size - p;
    if (size < 8 || !/^[\x20-\x7e]{4}$/.test(type)) return null;
    tops.push({ type, start: p, size });
    p += size;
  }
  if (tops.some((t) => t.type === 'moof')) return null; // fragmented: not supported
  const mv = tops.find((t) => t.type === 'moov');
  if (!mv || mv.size > 200 * 1024 * 1024) return null;
  const moov = await readAt(file, mv.start, mv.size);
  if (u32(moov, 0) === 1) return null;
  const root: Box = { type: 'moov', start: 8, end: moov.length, hdr: 8 };
  const kept: Uint8Array[] = [];
  let removed = 0;
  let videoTracks = 0;
  for (const bx of boxesIn(moov, 8, moov.length)) {
    const raw = moov.subarray(bx.start - bx.hdr, bx.end);
    if (bx.type === 'trak') {
      const mdia = child(moov, bx, 'mdia');
      const hdlr = mdia ? child(moov, mdia, 'hdlr') : undefined;
      const ht = hdlr ? str4(moov, hdlr.start + 8) : '';
      if (ht === 'soun') {
        removed += raw.length;
        continue;
      }
      if (ht === 'vide') videoTracks++;
    }
    kept.push(raw);
  }
  void root;
  if (!removed) return file; // nothing to remove
  if (!videoTracks) return null;
  const newSize = mv.size - removed;
  const newMoov = new Uint8Array(newSize);
  newMoov.set(moov.subarray(0, 8));
  new DataView(newMoov.buffer).setUint32(0, newSize);
  let o = 8;
  for (const k of kept) {
    newMoov.set(k, o);
    o += k.length;
  }
  // If moov comes before media data, chunk offsets shift by -removed.
  const mdatAfter = tops.some((t) => t.type === 'mdat' && t.start > mv.start);
  if (mdatAfter) {
    const shift = -removed;
    const fix = (s: number, e: number) => {
      for (const bx of boxesIn(newMoov, s, e)) {
        if (['trak', 'mdia', 'minf', 'stbl', 'edts'].includes(bx.type)) fix(bx.start, bx.end);
        else if (bx.type === 'stco') {
          const n = u32(newMoov, bx.start + 4);
          const dv = new DataView(newMoov.buffer);
          for (let i = 0; i < n; i++) dv.setUint32(bx.start + 8 + i * 4, u32(newMoov, bx.start + 8 + i * 4) + shift);
        } else if (bx.type === 'co64') {
          const n = u32(newMoov, bx.start + 4);
          const dv = new DataView(newMoov.buffer);
          for (let i = 0; i < n; i++) {
            const at = bx.start + 8 + i * 8;
            const v = u64(newMoov, at) + shift;
            dv.setUint32(at, Math.floor(v / 4294967296));
            dv.setUint32(at + 4, v >>> 0);
          }
        }
      }
    };
    fix(8, newMoov.length);
  }
  const parts: BlobPart[] = [];
  for (const t of tops) parts.push(t.type === 'moov' ? newMoov : file.slice(t.start, t.start + t.size));
  return new Blob(parts, { type: 'video/mp4' });
}
