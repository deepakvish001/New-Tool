/**
 * Audio file metadata: MP3 (ID3v2/ID3v1, Xing/VBRI/LAME), FLAC, Ogg Vorbis/Opus, WAV, AIFF; MP4/WebM via _container.
 */
import { probeContainer } from './_container';

export interface AudioMeta {
  container: string;
  codec?: string;
  sampleRate?: number;
  channels?: number;
  bitDepth?: number;
  bitrate?: number;
  bitrateMode?: string;
  duration?: number;
  encoder?: string;
  tags: [string, string][];
  cover?: Blob;
  notes: string[];
}

const latin1 = new TextDecoder('latin1');
const utf8 = new TextDecoder('utf-8');
const str = (b: Uint8Array, i: number, n: number) => latin1.decode(b.subarray(i, i + n));
const u32be = (b: Uint8Array, i: number) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
const u32le = (b: Uint8Array, i: number) => (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0;
const u16le = (b: Uint8Array, i: number) => b[i] | (b[i + 1] << 8);
const syncsafe = (b: Uint8Array, i: number) => ((b[i] & 127) << 21) | ((b[i + 1] & 127) << 14) | ((b[i + 2] & 127) << 7) | (b[i + 3] & 127);

const GENRES = 'Blues,Classic Rock,Country,Dance,Disco,Funk,Grunge,Hip-Hop,Jazz,Metal,New Age,Oldies,Other,Pop,R&B,Rap,Reggae,Rock,Techno,Industrial,Alternative,Ska,Death Metal,Pranks,Soundtrack,Euro-Techno,Ambient,Trip-Hop,Vocal,Jazz+Funk,Fusion,Trance,Classical,Instrumental,Acid,House,Game,Sound Clip,Gospel,Noise,AlternRock,Bass,Soul,Punk,Space,Meditative,Instrumental Pop,Instrumental Rock,Ethnic,Gothic,Darkwave,Techno-Industrial,Electronic,Pop-Folk,Eurodance,Dream,Southern Rock,Comedy,Cult,Gangsta,Top 40,Christian Rap,Pop/Funk,Jungle,Native American,Cabaret,New Wave,Psychadelic,Rave,Showtunes,Trailer,Lo-Fi,Tribal,Acid Punk,Acid Jazz,Polka,Retro,Musical,Rock & Roll,Hard Rock'.split(',');

function decodeText(b: Uint8Array, enc: number): string {
  let s: string;
  if (enc === 1 || enc === 2) {
    let le = enc === 1;
    let start = 0;
    if (enc === 1 && b.length >= 2) {
      if (b[0] === 0xff && b[1] === 0xfe) (le = true), (start = 2);
      else if (b[0] === 0xfe && b[1] === 0xff) (le = false), (start = 2);
    }
    s = new TextDecoder(le ? 'utf-16le' : 'utf-16be').decode(b.subarray(start, start + ((b.length - start) & ~1)));
  } else s = (enc === 3 ? utf8 : latin1).decode(b);
  return s.replace(/\0+$/g, '').replace(/\0/g, ' / ').trim();
}
/** Split at the encoding-specific terminator. */
function splitTerm(b: Uint8Array, enc: number, from: number): [Uint8Array, number] {
  if (enc === 1 || enc === 2) {
    for (let i = from; i + 1 < b.length; i += 2) if (b[i] === 0 && b[i + 1] === 0) return [b.subarray(from, i), i + 2];
  } else for (let i = from; i < b.length; i++) if (b[i] === 0) return [b.subarray(from, i), i + 1];
  return [b.subarray(from), b.length];
}

const ID3_NAMES: Record<string, string> = {
  TIT2: 'Title', TT2: 'Title', TPE1: 'Artist', TP1: 'Artist', TPE2: 'Album artist', TP2: 'Album artist', TALB: 'Album', TAL: 'Album',
  TYER: 'Year', TYE: 'Year', TDRC: 'Recorded', TRCK: 'Track', TRK: 'Track', TPOS: 'Disc', TPA: 'Disc', TCON: 'Genre', TCO: 'Genre',
  TCOM: 'Composer', TCM: 'Composer', TBPM: 'BPM', TBP: 'BPM', TKEY: 'Key', TSSE: 'Encoder settings', TSS: 'Encoder settings', TENC: 'Encoded by',
  TEN: 'Encoded by', TCOP: 'Copyright', TCR: 'Copyright', TPUB: 'Publisher', TPB: 'Publisher', TLEN: 'Length (ms)', TIT3: 'Subtitle', TLAN: 'Language',
  TSRC: 'ISRC', TOPE: 'Original artist', TEXT: 'Lyricist', TIT1: 'Grouping', TMOO: 'Mood',
};

function parseId3v2(b: Uint8Array, m: AudioMeta): number {
  if (str(b, 0, 3) !== 'ID3') return 0;
  const ver = b[3];
  const flags = b[5];
  const size = syncsafe(b, 6);
  const end = Math.min(b.length, 10 + size);
  m.notes.push(`ID3v2.${ver} tag (${(size / 1024).toFixed(1)} KB)`);
  let p = 10;
  if (flags & 0x40 && ver >= 3) p += ver === 4 ? syncsafe(b, p) : u32be(b, p) + 4;
  const idLen = ver === 2 ? 3 : 4;
  const hdr = ver === 2 ? 6 : 10;
  while (p + hdr <= end) {
    const id = str(b, p, idLen);
    if (!/^[A-Z0-9]{3,4}$/.test(id)) break;
    const fsize = ver === 2 ? (b[p + 3] << 16) | (b[p + 4] << 8) | b[p + 5] : ver === 4 ? syncsafe(b, p + 4) : u32be(b, p + 4);
    const d = b.subarray(p + hdr, Math.min(end, p + hdr + fsize));
    p += hdr + fsize;
    if (!d.length) continue;
    try {
      if (id[0] === 'T' && id !== 'TXXX' && id !== 'TXX') {
        let v = decodeText(d.subarray(1), d[0]);
        if ((id === 'TCON' || id === 'TCO') && /^\(?(\d+)\)?$/.test(v)) v = GENRES[Number(RegExp.$1)] ?? v;
        if (v) m.tags.push([ID3_NAMES[id] ?? id, v]);
        if (id === 'TSSE' || id === 'TSS') m.encoder = v;
      } else if (id === 'TXXX' || id === 'TXX') {
        const [k, n] = splitTerm(d, d[0], 1);
        const v = decodeText(d.subarray(n), d[0]);
        if (v) m.tags.push([decodeText(k, d[0]) || 'User text', v]);
      } else if (id === 'COMM' || id === 'COM' || id === 'USLT' || id === 'ULT') {
        const [, n] = splitTerm(d, d[0], 4);
        const v = decodeText(d.subarray(n), d[0]);
        if (v) m.tags.push([id.startsWith('U') ? 'Lyrics' : 'Comment', v.length > 300 ? v.slice(0, 300) + '…' : v]);
      } else if (id === 'APIC' && !m.cover) {
        const enc = d[0];
        let i = 1;
        while (i < d.length && d[i] !== 0) i++;
        const mime = latin1.decode(d.subarray(1, i)) || 'image/jpeg';
        const [, n] = splitTerm(d, enc, i + 2);
        m.cover = new Blob([d.slice(n)], { type: mime.includes('/') ? mime : 'image/' + mime.toLowerCase() });
      } else if (id === 'PIC' && !m.cover) {
        const enc = d[0];
        const fmt = latin1.decode(d.subarray(1, 4)).toLowerCase();
        const [, n] = splitTerm(d, enc, 5);
        m.cover = new Blob([d.slice(n)], { type: fmt === 'png' ? 'image/png' : 'image/jpeg' });
      } else if (id === 'WXXX' || id.startsWith('W')) {
        const v = latin1.decode(id === 'WXXX' ? splitTerm(d, d[0], 1)[0] : d).trim();
        if (v && id !== 'WXXX') m.tags.push(['URL', v]);
      }
    } catch {
      /* skip broken frame */
    }
  }
  return end;
}

const MPEG_BR: Record<string, number[]> = {
  '1-1': [0, 32, 64, 96, 128, 160, 192, 224, 256, 288, 320, 352, 384, 416, 448],
  '1-2': [0, 32, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 384],
  '1-3': [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320],
  '2-1': [0, 32, 48, 56, 64, 80, 96, 112, 128, 144, 160, 176, 192, 224, 256],
  '2-2': [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160],
};
const MPEG_SR: Record<number, number[]> = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };

function parseMp3(b: Uint8Array, start: number, fileSize: number, m: AudioMeta) {
  for (let i = start; i < Math.min(b.length - 4, start + 128 * 1024); i++) {
    if (b[i] !== 0xff || (b[i + 1] & 0xe0) !== 0xe0) continue;
    const ver = (b[i + 1] >> 3) & 3;
    const layer = 4 - ((b[i + 1] >> 1) & 3);
    const bri = b[i + 2] >> 4;
    const sri = (b[i + 2] >> 2) & 3;
    if (ver === 1 || layer === 4 || bri === 15 || bri === 0 || sri === 3) continue;
    const v = ver === 3 ? 1 : 2;
    const table = MPEG_BR[`${v}-${v === 1 ? layer : layer === 1 ? 1 : 2}`];
    const kbps = table[bri];
    const sr = MPEG_SR[ver][sri];
    const mode = b[i + 3] >> 6;
    m.codec = `MPEG-${ver === 3 ? '1' : ver === 2 ? '2' : '2.5'} Layer ${['', 'I', 'II', 'III'][layer]}${layer === 3 ? ' (MP3)' : ''}`;
    m.sampleRate = sr;
    m.channels = mode === 3 ? 1 : 2;
    m.notes.push(`Channel mode: ${['Stereo', 'Joint stereo', 'Dual channel', 'Mono'][mode]}`);
    const spf = layer === 1 ? 384 : layer === 3 && v === 2 ? 576 : 1152;
    // Xing / Info / VBRI header
    const sideInfo = v === 1 ? (mode === 3 ? 17 : 32) : mode === 3 ? 9 : 17;
    const x = i + 4 + sideInfo;
    const tag = str(b, x, 4);
    const audioBytes = fileSize - i;
    if (tag === 'Xing' || tag === 'Info') {
      const flags = u32be(b, x + 4);
      let q = x + 8;
      let frames = 0;
      let bytes = 0;
      if (flags & 1) (frames = u32be(b, q)), (q += 4);
      if (flags & 2) (bytes = u32be(b, q)), (q += 4);
      if (flags & 4) q += 100;
      if (flags & 8) q += 4;
      m.bitrateMode = tag === 'Xing' ? 'VBR' : 'CBR';
      if (frames) {
        m.duration = (frames * spf) / sr;
        m.bitrate = ((bytes || audioBytes) * 8) / m.duration;
      }
      const lame = str(b, q, 9);
      if (/^(LAME|Lavf|Lavc|GOGO)/.test(lame)) m.encoder = m.encoder ?? lame.replace(/[^\x20-\x7e]/g, '').trim();
    } else if (str(b, i + 36, 4) === 'VBRI') {
      const frames = u32be(b, i + 36 + 14);
      m.bitrateMode = 'VBR';
      if (frames) {
        m.duration = (frames * spf) / sr;
        m.bitrate = (audioBytes * 8) / m.duration;
      }
    } else {
      m.bitrateMode = 'CBR (probably)';
      m.bitrate = kbps * 1000;
      m.duration = (audioBytes * 8) / m.bitrate;
    }
    return;
  }
}

function parseId3v1(t: Uint8Array, m: AudioMeta) {
  if (t.length < 128 || str(t, 0, 3) !== 'TAG') return;
  const f = (a: number, n: number) => latin1.decode(t.subarray(a, a + n)).replace(/\0.*$/s, '').trim();
  const have = new Set(m.tags.map(([k]) => k));
  const add = (k: string, v: string) => v && !have.has(k) && m.tags.push([k, v]);
  add('Title', f(3, 30));
  add('Artist', f(33, 30));
  add('Album', f(63, 30));
  add('Year', f(93, 4));
  if (t[125] === 0 && t[126]) add('Track', String(t[126]));
  if (t[127] < GENRES.length) add('Genre', GENRES[t[127]]);
  m.notes.push('ID3v1 tag present');
}

function vorbisComments(d: Uint8Array, p: number, m: AudioMeta) {
  const vlen = u32le(d, p);
  const vendor = utf8.decode(d.subarray(p + 4, p + 4 + vlen));
  if (vendor) m.encoder = vendor;
  p += 4 + vlen;
  const n = u32le(d, p);
  p += 4;
  for (let i = 0; i < n && p + 4 <= d.length; i++) {
    const len = u32le(d, p);
    const s = utf8.decode(d.subarray(p + 4, p + 4 + len));
    p += 4 + len;
    const eq = s.indexOf('=');
    if (eq <= 0) continue;
    const k = s.slice(0, eq).toUpperCase();
    const v = s.slice(eq + 1);
    if (k === 'METADATA_BLOCK_PICTURE') continue;
    const nice: Record<string, string> = { TITLE: 'Title', ARTIST: 'Artist', ALBUM: 'Album', ALBUMARTIST: 'Album artist', DATE: 'Date', GENRE: 'Genre', TRACKNUMBER: 'Track', DISCNUMBER: 'Disc', COMMENT: 'Comment', DESCRIPTION: 'Description', COMPOSER: 'Composer', ENCODER: 'Encoder', BPM: 'BPM' };
    m.tags.push([nice[k] ?? k.charAt(0) + k.slice(1).toLowerCase(), v.length > 300 ? v.slice(0, 300) + '…' : v]);
  }
}
function flacPicture(d: Uint8Array, m: AudioMeta) {
  let p = 4;
  const mlen = u32be(d, p);
  const mime = latin1.decode(d.subarray(p + 4, p + 4 + mlen));
  p += 4 + mlen;
  const dlen = u32be(d, p);
  p += 4 + dlen + 16;
  const len = u32be(d, p);
  m.cover = new Blob([d.slice(p + 4, p + 4 + len)], { type: mime || 'image/jpeg' });
}

/** Parse the first few Ogg pages into packets. */
function oggPackets(b: Uint8Array, max = 3): Uint8Array[] {
  const out: Uint8Array[] = [];
  let cur: Uint8Array[] = [];
  let p = 0;
  while (p + 27 <= b.length && out.length < max) {
    if (str(b, p, 4) !== 'OggS') break;
    const nseg = b[p + 26];
    const lace = b.subarray(p + 27, p + 27 + nseg);
    let q = p + 27 + nseg;
    for (const l of lace) {
      cur.push(b.subarray(q, q + l));
      q += l;
      if (l < 255) {
        const len = cur.reduce((a, c) => a + c.length, 0);
        const pk = new Uint8Array(len);
        let o = 0;
        for (const c of cur) pk.set(c, o), (o += c.length);
        out.push(pk);
        cur = [];
        if (out.length >= max) break;
      }
    }
    p = q;
  }
  return out;
}
function oggDuration(tail: Uint8Array): number {
  for (let i = tail.length - 27; i >= 0; i--) {
    if (tail[i] === 0x4f && str(tail, i, 4) === 'OggS') {
      const lo = u32le(tail, i + 6);
      const hi = u32le(tail, i + 10);
      return hi * 4294967296 + lo;
    }
  }
  return 0;
}

export async function probeAudio(file: File): Promise<AudioMeta> {
  const m: AudioMeta = { container: 'Unknown', tags: [], notes: [] };
  const size = file.size;
  const headLen = Math.min(size, 4 * 1024 * 1024);
  const b = new Uint8Array(await file.slice(0, headLen).arrayBuffer());
  const s4 = str(b, 0, 4);
  if (str(b, 0, 3) === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0 && (b[1] & 0x06) !== 0)) {
    m.container = 'MP3';
    let start = 0;
    if (str(b, 0, 3) === 'ID3') {
      const need = 10 + syncsafe(b, 6) + 256 * 1024;
      const big = need > b.length ? new Uint8Array(await file.slice(0, Math.min(size, need)).arrayBuffer()) : b;
      start = parseId3v2(big, m);
      parseMp3(big, start, size, m);
    } else parseMp3(b, 0, size, m);
    if (size > 128) parseId3v1(new Uint8Array(await file.slice(size - 128).arrayBuffer()), m);
    return m;
  }
  if (s4 === 'fLaC') {
    m.container = 'FLAC';
    m.codec = 'FLAC (lossless)';
    let p = 4;
    for (;;) {
      if (p + 4 > b.length) break;
      const last = b[p] & 0x80;
      const type = b[p] & 0x7f;
      const len = (b[p + 1] << 16) | (b[p + 2] << 8) | b[p + 3];
      const d = b.subarray(p + 4, p + 4 + len);
      if (type === 0) {
        m.sampleRate = (d[10] << 12) | (d[11] << 4) | (d[12] >> 4);
        m.channels = ((d[12] >> 1) & 7) + 1;
        m.bitDepth = (((d[12] & 1) << 4) | (d[13] >> 4)) + 1;
        const total = (d[13] & 15) * 4294967296 + u32be(d, 14);
        if (total && m.sampleRate) m.duration = total / m.sampleRate;
      } else if (type === 4) vorbisComments(d, 0, m);
      else if (type === 6 && !m.cover) flacPicture(d, m);
      p += 4 + len;
      if (last) break;
    }
    if (m.duration) m.bitrate = (size * 8) / m.duration;
    m.bitrateMode = 'Variable (lossless)';
    return m;
  }
  if (s4 === 'OggS') {
    const pk = oggPackets(b, 3);
    const tail = new Uint8Array(await file.slice(Math.max(0, size - 65536)).arrayBuffer());
    const gran = oggDuration(tail);
    if (pk[0] && str(pk[0], 0, 8) === 'OpusHead') {
      m.container = 'Ogg';
      m.codec = 'Opus';
      m.channels = pk[0][9];
      const pre = u16le(pk[0], 10);
      m.sampleRate = 48000;
      m.notes.push(`Original input rate: ${u32le(pk[0], 12) || 'unknown'} Hz (Opus always decodes at 48 kHz)`);
      if (gran) m.duration = (gran - pre) / 48000;
      if (pk[1] && str(pk[1], 0, 8) === 'OpusTags') vorbisComments(pk[1], 8, m);
    } else if (pk[0] && str(pk[0], 1, 6) === 'vorbis') {
      m.container = 'Ogg';
      m.codec = 'Vorbis';
      m.channels = pk[0][11];
      m.sampleRate = u32le(pk[0], 12);
      const nominal = u32le(pk[0], 20);
      if (nominal && nominal < 2 ** 31) m.notes.push(`Nominal bitrate: ${Math.round(nominal / 1000)} kbps`);
      if (gran && m.sampleRate) m.duration = gran / m.sampleRate;
      if (pk[1] && str(pk[1], 1, 6) === 'vorbis') vorbisComments(pk[1], 7, m);
    } else if (pk[0] && str(pk[0], 1, 4) === 'FLAC') {
      m.container = 'Ogg';
      m.codec = 'FLAC';
    } else m.container = 'Ogg';
    if (m.duration) m.bitrate = (size * 8) / m.duration;
    m.bitrateMode = 'VBR';
    return m;
  }
  if (s4 === 'RIFF' && str(b, 8, 4) === 'WAVE') {
    m.container = 'WAV';
    let p = 12;
    let byteRate = 0;
    while (p + 8 <= b.length) {
      const id = str(b, p, 4);
      const len = u32le(b, p + 4);
      const d = p + 8;
      if (id === 'fmt ') {
        const tagId = u16le(b, d);
        m.channels = u16le(b, d + 2);
        m.sampleRate = u32le(b, d + 4);
        byteRate = u32le(b, d + 8);
        m.bitDepth = u16le(b, d + 14);
        let fmt = tagId;
        if (tagId === 0xfffe && len >= 40) fmt = u16le(b, d + 24);
        m.codec = fmt === 1 ? 'PCM (uncompressed)' : fmt === 3 ? 'PCM 32-bit float' : fmt === 6 ? 'A-law' : fmt === 7 ? 'µ-law' : fmt === 0x11 ? 'IMA ADPCM' : fmt === 0x55 ? 'MP3' : fmt === 2 ? 'MS ADPCM' : `format 0x${fmt.toString(16)}`;
        m.bitrate = byteRate * 8;
      } else if (id === 'data') {
        const dataLen = Math.min(len, size - d);
        if (byteRate) m.duration = dataLen / byteRate;
      } else if (id === 'LIST' && str(b, d, 4) === 'INFO') {
        let q = d + 4;
        const names: Record<string, string> = { INAM: 'Title', IART: 'Artist', IPRD: 'Album', ICRD: 'Date', IGNR: 'Genre', ICMT: 'Comment', ISFT: 'Software', ICOP: 'Copyright', IENG: 'Engineer', ITRK: 'Track' };
        while (q + 8 <= d + len && q + 8 <= b.length) {
          const k = str(b, q, 4);
          const l = u32le(b, q + 4);
          const v = utf8.decode(b.subarray(q + 8, q + 8 + l)).replace(/\0+$/, '').trim();
          if (v) m.tags.push([names[k] ?? k, v]);
          q += 8 + l + (l & 1);
        }
      } else if (id === 'bext') m.notes.push('Broadcast WAV (bext chunk)');
      if (id === 'data' && len > b.length) break;
      p = d + len + (len & 1);
    }
    m.bitrateMode = 'Constant';
    return m;
  }
  if (s4 === 'FORM' && (str(b, 8, 4) === 'AIFF' || str(b, 8, 4) === 'AIFC')) {
    m.container = str(b, 8, 4) === 'AIFC' ? 'AIFF-C' : 'AIFF';
    const p = (() => {
      for (let i = 12; i < Math.min(b.length - 4, 4096); i++) if (str(b, i, 4) === 'COMM') return i;
      return -1;
    })();
    if (p > 0) {
      m.channels = (b[p + 8] << 8) | b[p + 9];
      const frames = u32be(b, p + 10);
      m.bitDepth = (b[p + 14] << 8) | b[p + 15];
      const exp = ((b[p + 16] & 0x7f) << 8) | b[p + 17];
      let mant = 0;
      for (let k = 0; k < 8; k++) mant = mant * 256 + b[p + 18 + k];
      m.sampleRate = Math.round(mant * Math.pow(2, exp - 16383 - 63));
      if (m.sampleRate) m.duration = frames / m.sampleRate;
      m.codec = m.container === 'AIFF' ? 'PCM (big-endian)' : str(b, p + 26, 4);
      if (m.sampleRate && m.bitDepth && m.channels) m.bitrate = m.sampleRate * m.bitDepth * m.channels;
    }
    return m;
  }
  const c = await probeContainer(file);
  if (c) {
    m.container = c.format;
    const a = c.tracks.find((t) => t.kind === 'audio');
    if (a) {
      m.codec = a.codecName + (a.codec && a.codec !== a.codecName ? ` (${a.codec})` : '');
      m.sampleRate = a.sampleRate;
      m.channels = a.channels;
      if (!/opus|vorbis|aac|mp3|ac-3|dolby/i.test(a.codecName)) m.bitDepth = a.bitDepth;
      m.bitrate = a.bitrate;
    }
    m.duration = c.duration;
    const hasVideo = c.tracks.some((t) => t.kind === 'video');
    if (!m.bitrate && m.duration && !hasVideo) m.bitrate = (size * 8) / m.duration;
    m.tags.push(...c.tags);
    if (c.cover) m.cover = c.cover;
    m.notes.push(...c.notes);
    if (c.tracks.some((t) => t.kind === 'video')) m.notes.push('This file also contains a video track.');
    return m;
  }
  if (str(b, 0, 6) === '#!AMR\n') m.container = 'AMR';
  else if (b[0] === 0xff && (b[1] & 0xf6) === 0xf0) {
    m.container = 'ADTS';
    m.codec = 'AAC';
  }
  return m;
}
