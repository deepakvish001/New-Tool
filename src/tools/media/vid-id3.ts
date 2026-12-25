/** MP3 tag editor: reads existing tags and writes a fresh ID3v2.3 tag without touching the audio. */
import type { ToolMount } from '../types';
import { h, stack, panel, row, button, notice, dropzone, setChildren, input, textarea, field, grid2, formatBytes, downloadBlob, loadImage, imageToCanvas, createCanvas, canvasToBlob, toast, statGrid } from '../../lib/ui';
import { fmtTime } from './_audio';
import { probeAudio } from './_tags';
import { ensureStyle } from './_style';

type Key = 'TIT2' | 'TPE1' | 'TALB' | 'TPE2' | 'TYER' | 'TRCK' | 'TPOS' | 'TCON' | 'TCOM' | 'TBPM' | 'TCOP' | 'COMM' | 'USLT';
const FIELDS: { id: Key; label: string; ph?: string }[] = [
  { id: 'TIT2', label: 'Title' },
  { id: 'TPE1', label: 'Artist' },
  { id: 'TALB', label: 'Album' },
  { id: 'TPE2', label: 'Album artist' },
  { id: 'TYER', label: 'Year', ph: '2026' },
  { id: 'TCON', label: 'Genre', ph: 'Pop' },
  { id: 'TRCK', label: 'Track number', ph: '3 or 3/12' },
  { id: 'TPOS', label: 'Disc number', ph: '1/2' },
  { id: 'TCOM', label: 'Composer' },
  { id: 'TBPM', label: 'BPM' },
  { id: 'TCOP', label: 'Copyright' },
];
const GENRES = ['Pop', 'Rock', 'Hip-Hop', 'Classical', 'Jazz', 'Electronic', 'Folk', 'Country', 'Blues', 'Reggae', 'Metal', 'Soundtrack', 'Ambient', 'Podcast', 'Audiobook', 'Speech', 'Bollywood', 'Devotional', 'Indie', 'Dance'];

const syncsafe = (b: Uint8Array, i: number) => ((b[i] & 127) << 21) | ((b[i + 1] & 127) << 14) | ((b[i + 2] & 127) << 7) | (b[i + 3] & 127);
const u32 = (b: Uint8Array, i: number) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
const ascii = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0) & 255);
const latin1 = new TextDecoder('latin1');
function concat(parts: Uint8Array[]) {
  const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

interface RawFrame {
  id: string;
  data: Uint8Array;
}
interface RawTag {
  /** Where the audio data starts. */
  audioStart: number;
  frames: RawFrame[];
  version: number;
}

/** Undo ID3 unsynchronisation (FF 00 -> FF). */
function deunsync(b: Uint8Array) {
  const out = new Uint8Array(b.length);
  let n = 0;
  for (let i = 0; i < b.length; i++) {
    out[n++] = b[i];
    if (b[i] === 0xff && b[i + 1] === 0) i++;
  }
  return out.slice(0, n);
}

function parseTag(b: Uint8Array): RawTag {
  if (latin1.decode(b.subarray(0, 3)) !== 'ID3') return { audioStart: 0, frames: [], version: 0 };
  const version = b[3];
  const flags = b[5];
  const size = syncsafe(b, 6);
  const audioStart = 10 + size + (version === 4 && flags & 0x10 ? 10 : 0);
  const frames: RawFrame[] = [];
  if (version === 3 || version === 4) {
    let body = b.slice(10, Math.min(b.length, 10 + size));
    if (flags & 0x80 && version === 3) body = deunsync(body);
    let p = 0;
    if (flags & 0x40) p = version === 3 ? 4 + u32(body, 0) : syncsafe(body, 0);
    while (p + 10 <= body.length) {
      const id = latin1.decode(body.subarray(p, p + 4));
      if (!/^[A-Z0-9]{4}$/.test(id)) break;
      const n = version === 3 ? u32(body, p + 4) : syncsafe(body, p + 4);
      const fmtFlags = body[p + 9];
      if (n <= 0 || p + 10 + n > body.length) break;
      const data = body.slice(p + 10, p + 10 + n);
      p += 10 + n;
      if (fmtFlags) continue; // compressed, encrypted or unsynchronised frames are not copied
      frames.push({ id, data });
    }
  }
  return { audioStart, frames, version };
}

/** Text as encoding byte 0 (Latin-1) or 1 (UTF-16LE with BOM). */
const isLatin = (s: string) => /^[\x00-\xff]*$/.test(s);
function utf16(s: string, term = false) {
  const out = new Uint8Array(2 + s.length * 2 + (term ? 2 : 0));
  out[0] = 0xff;
  out[1] = 0xfe;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    out[2 + i * 2] = c & 255;
    out[3 + i * 2] = c >> 8;
  }
  return out;
}
function frame(id: string, data: Uint8Array) {
  const head = new Uint8Array(10);
  head.set(ascii(id));
  new DataView(head.buffer).setUint32(4, data.length);
  return concat([head, data]);
}
function textFrame(id: string, s: string) {
  return frame(id, isLatin(s) ? concat([new Uint8Array([0]), ascii(s)]) : concat([new Uint8Array([1]), utf16(s)]));
}
/** COMM and USLT: encoding, language, short description, text. */
function langFrame(id: string, s: string) {
  return frame(id, isLatin(s) ? concat([new Uint8Array([0]), ascii('eng'), new Uint8Array([0]), ascii(s)]) : concat([new Uint8Array([1]), ascii('eng'), utf16('', true), utf16(s)]));
}
function pictureFrame(mime: string, data: Uint8Array) {
  return frame('APIC', concat([new Uint8Array([0]), ascii(mime), new Uint8Array([0, 3, 0]), data]));
}

/** Frames we did not edit and that are also valid in ID3v2.3. */
function keepable(tag: RawTag, f: RawFrame) {
  const managed = [...FIELDS.map((x) => x.id as string), 'USLT', 'APIC', 'TDRC', 'TDRL', 'TDTG', 'TDEN', 'TDOR', 'TDAT', 'TIME', 'TRDA'];
  if (managed.includes(f.id)) return false;
  if (f.id === 'COMM') return latin1.decode(f.data).replace(/\0/g, '').includes('iTun'); // gapless / volume data
  if (tag.version === 4) {
    if (['TIPL', 'TMCL', 'TMOO', 'TPRO', 'TSOA', 'TSOP', 'TSOT', 'TSST', 'ASPI', 'EQU2', 'RVA2', 'SEEK', 'SIGN'].includes(f.id)) return false;
    // UTF-8 and UTF-16BE text does not exist in version 2.3.
    if ((/^T/.test(f.id) || ['WXXX', 'GEOB', 'SYLT', 'COMR', 'USER', 'OWNE'].includes(f.id)) && f.data[0] > 1) return false;
    if (f.id === 'CHAP' || f.id === 'CTOC') return false; // contain nested 2.4 sub-frames
  }
  return true;
}

function buildTag(frames: Uint8Array[]): Uint8Array {
  const body = concat(frames);
  const pad = 1024;
  const size = body.length + pad;
  if (size > 0x0fffffff) throw new Error('The tag is too large. Use a smaller cover image.');
  const head = new Uint8Array([0x49, 0x44, 0x33, 3, 0, 0, (size >> 21) & 127, (size >> 14) & 127, (size >> 7) & 127, size & 127]);
  return concat([head, body, new Uint8Array(pad)]);
}

/** MP3 frames can also follow the tag after junk; accept when a sync word appears early. */
async function looksLikeMp3(file: File, start: number) {
  const b = new Uint8Array(await file.slice(start, start + 65536).arrayBuffer());
  for (let i = 0; i < b.length - 1; i++) if (b[i] === 0xff && (b[i + 1] & 0xe0) === 0xe0 && (b[i + 1] & 0x06) !== 0) return true;
  return false;
}

const mount: ToolMount = (root, ctx) => {
  ensureStyle();
  let file: File | null = null;
  let tag: RawTag = { audioStart: 0, frames: [], version: 0 };
  let hasV1 = false;
  let cover: { blob: Blob; mime: string } | null = null;
  let coverUrl = '';
  let audioUrl = '';
  ctx.signal.addEventListener('abort', () => {
    URL.revokeObjectURL(coverUrl);
    URL.revokeObjectURL(audioUrl);
  });

  const listId = 'vid-genres';
  const inputs = Object.fromEntries(FIELDS.map((f) => [f.id, input({ placeholder: f.ph, attrs: f.id === 'TCON' ? { list: listId } : {} })])) as Record<Key, HTMLInputElement>;
  const comment = textarea({ rows: 2 });
  const lyrics = textarea({ rows: 6, placeholder: 'Paste the lyrics here (optional)' });
  const audio = h('audio', { controls: true, style: 'width:100%' }) as HTMLAudioElement;
  const stats = statGrid();
  const errHost = h('div');
  const coverBox = h('div', { style: 'width:180px;height:180px;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface-2);display:grid;place-items:center;overflow:hidden;color:var(--text-3);font-size:.85rem' });

  function showCover() {
    URL.revokeObjectURL(coverUrl);
    if (!cover) return setChildren(coverBox, 'No cover');
    coverUrl = URL.createObjectURL(cover.blob);
    setChildren(coverBox, h('img', { src: coverUrl, alt: 'Cover art', style: 'width:100%;height:100%;object-fit:cover' }));
  }
  async function setCover(f: File) {
    try {
      const img = imageToCanvas(await loadImage(f));
      // Square crop, at most 1000 px, stored as JPEG: works in every player and car stereo.
      const s = Math.min(img.width, img.height);
      const out = Math.min(1000, s);
      const c = createCanvas(out, out);
      const g = c.getContext('2d')!;
      g.fillStyle = '#fff';
      g.fillRect(0, 0, out, out);
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, out, out);
      cover = { blob: await canvasToBlob(c, 'image/jpeg', 0.9), mime: 'image/jpeg' };
      showCover();
    } catch {
      toast('This image could not be opened. Use a JPG or PNG file.', 'error', 4000);
    }
  }

  async function load(f: File) {
    setChildren(errHost);
    try {
      const head = new Uint8Array(await f.slice(0, 10).arrayBuffer());
      const isId3 = head[0] === 0x49 && head[1] === 0x44 && head[2] === 0x33;
      const need = isId3 ? 10 + syncsafe(head, 6) : 0;
      const t = parseTag(new Uint8Array(await f.slice(0, need).arrayBuffer()));
      if (!(await looksLikeMp3(f, t.audioStart)) || /\.(m4a|mp4|flac|ogg|opus|wav|aac)$/i.test(f.name))
        throw new Error('This is not an MP3 file. This tool writes ID3 tags, which only MP3 files use. Convert the file to MP3 first.');
      const meta = await probeAudio(f);
      const tail = f.size > 128 ? new Uint8Array(await f.slice(f.size - 128).arrayBuffer()) : new Uint8Array(0);
      hasV1 = tail[0] === 0x54 && tail[1] === 0x41 && tail[2] === 0x47;
      tag = t;
      file = f;
      // Prefer labels from the shared reader; match them loosely.
      const get = (...names: string[]) => meta.tags.find(([k]) => names.includes(k.toLowerCase()))?.[1] ?? '';
      const own = (id: string) => {
        const fr = t.frames.find((x) => x.id === id);
        return fr ? decode(fr.data.subarray(1), fr.data[0]) : '';
      };
      inputs.TIT2.value = own('TIT2') || get('title');
      inputs.TPE1.value = own('TPE1') || get('artist');
      inputs.TALB.value = own('TALB') || get('album');
      inputs.TPE2.value = own('TPE2') || get('album artist');
      inputs.TYER.value = own('TYER') || (own('TDRC') || get('year', 'date', 'recording date', 'recorded')).slice(0, 4);
      inputs.TCON.value = get('genre') || own('TCON');
      inputs.TRCK.value = own('TRCK') || get('track');
      inputs.TPOS.value = own('TPOS') || get('disc');
      inputs.TCOM.value = own('TCOM') || get('composer');
      inputs.TBPM.value = own('TBPM') || get('bpm');
      inputs.TCOP.value = own('TCOP') || get('copyright');
      comment.value = langText('COMM') || get('comment');
      lyrics.value = langText('USLT') || get('lyrics');
      cover = meta.cover ? { blob: meta.cover, mime: meta.cover.type || 'image/jpeg' } : null;
      showCover();
      URL.revokeObjectURL(audioUrl);
      audioUrl = URL.createObjectURL(f);
      audio.src = audioUrl;
      stats.update([
        { label: 'File', value: f.name },
        { label: 'Size', value: formatBytes(f.size) },
        { label: 'Length', value: meta.duration ? fmtTime(meta.duration, 0) : '—' },
        { label: 'Existing tag', value: t.version ? `ID3v2.${t.version}` : hasV1 ? 'ID3v1' : 'None' },
      ]);
      workspace.hidden = false;
      drop.classList.add('compact');
    } catch (e: any) {
      setChildren(errHost, notice(e?.message ?? String(e), 'error'));
    }
  }
  function decode(b: Uint8Array, enc: number) {
    let s: string;
    if (enc === 1) s = new TextDecoder(b[0] === 0xfe && b[1] === 0xff ? 'utf-16be' : 'utf-16le').decode(b);
    else if (enc === 2) s = new TextDecoder('utf-16be').decode(b);
    else s = (enc === 3 ? new TextDecoder() : latin1).decode(b);
    return s.replace(/^\uFEFF/, '').replace(/\0+$/, '').replace(/\0/g, ' / ').trim();
  }
  /** First COMM / USLT frame without an iTunes description. */
  function langText(id: string) {
    for (const f of tag.frames) {
      if (f.id !== id || f.data.length < 5) continue;
      const enc = f.data[0];
      const wide = enc === 1 || enc === 2;
      let i = 4;
      while (i < f.data.length && !(f.data[i] === 0 && (!wide || f.data[i + 1] === 0))) i += wide ? 2 : 1;
      const desc = decode(f.data.subarray(4, i), enc);
      if (desc.startsWith('iTun')) continue;
      return decode(f.data.subarray(i + (wide ? 2 : 1)), enc);
    }
    return '';
  }

  async function save(clear = false) {
    if (!file) return;
    setChildren(errHost);
    try {
      const frames: Uint8Array[] = [];
      if (!clear) {
        const year = inputs.TYER.value.trim();
        if (year && !/^\d{4}$/.test(year)) throw new Error('Write the year with four digits, for example 2026.');
        for (const id of ['TRCK', 'TPOS'] as Key[]) {
          const v = inputs[id].value.trim();
          if (v && !/^\d+(\/\d+)?$/.test(v)) throw new Error('Write track and disc numbers as 3 or 3/12.');
        }
        for (const f of FIELDS) {
          const v = inputs[f.id].value.trim();
          if (v) frames.push(textFrame(f.id, v));
        }
        if (comment.value.trim()) frames.push(langFrame('COMM', comment.value.trim()));
        if (lyrics.value.trim()) frames.push(langFrame('USLT', lyrics.value.trim().replace(/\r\n/g, '\n')));
        if (cover) frames.push(pictureFrame(cover.mime, new Uint8Array(await cover.blob.arrayBuffer())));
        for (const f of tag.frames) if (keepable(tag, f)) frames.push(frame(f.id, f.data));
      }
      const parts: BlobPart[] = [];
      if (frames.length) parts.push(buildTag(frames) as Uint8Array<ArrayBuffer>);
      parts.push(file.slice(tag.audioStart, file.size - (hasV1 ? 128 : 0)));
      const blob = new Blob(parts, { type: 'audio/mpeg' });
      const clean = (s: string) => s.replace(/[\\/:*?"<>|]+/g, '-').trim();
      const nice = rename.checked && inputs.TIT2.value.trim() && !clear ? `${inputs.TPE1.value.trim() ? clean(inputs.TPE1.value) + ' - ' : ''}${clean(inputs.TIT2.value)}.mp3` : file.name;
      downloadBlob(blob, nice);
      toast(clear ? 'Saved a copy without tags' : 'Saved with the new tags');
    } catch (e: any) {
      setChildren(errHost, notice(e?.message ?? String(e), 'error'));
    }
  }

  const rename = h('input', { type: 'checkbox' }) as HTMLInputElement;
  const pickCover = dropzone({ accept: 'image/*', label: 'Choose cover image', compact: true, onFiles: (f) => void setCover(f[0]) });
  const workspace = h(
    'div',
    { class: 'tk-col', hidden: true },
    panel(null, stats, h('div', { style: 'margin-top:10px' }, audio)),
    panel('Tags', grid2(...FIELDS.map((f) => field(f.label, inputs[f.id]))), h('datalist', { id: listId }, GENRES.map((g) => h('option', { value: g }))), field('Comment', comment), field('Lyrics', lyrics)),
    panel('Cover art', h('div', { class: 'tk-row', style: 'align-items:flex-start;gap:16px;flex-wrap:wrap' }, coverBox, h('div', { class: 'tk-col', style: 'flex:1;min-width:200px' }, pickCover, row(button('Remove cover', { size: 'sm', icon: 'trash', onClick: () => { cover = null; showCover(); } })), h('div', { class: 'tk-hint' }, 'Images are cropped to a square and saved as JPG, up to 1000 px.')))),
    row(button('Save MP3', { variant: 'primary', size: 'lg', icon: 'download', onClick: () => void save() }), button('Save without any tags', { variant: 'ghost', icon: 'eraser', onClick: () => void save(true) }), h('label', { class: 'tk-check' }, rename, h('span', null, 'Name the file "Artist - Title.mp3"'))),
  );
  const drop = dropzone({ accept: '.mp3,audio/mpeg', ctx, paste: false, label: 'Drop an MP3 file here or click to choose', hint: 'The sound is copied bit for bit, never re-encoded or uploaded', onFiles: (f) => void load(f[0]) });
  root.append(stack(drop, errHost, workspace));
  showCover();
};
export default mount;
