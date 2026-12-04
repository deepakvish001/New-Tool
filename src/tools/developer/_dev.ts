/**
 * Shared helpers for the developer tools (not a tool: files starting with "_" are not loaded as tools).
 */
import { h, button, toast, copyText, setChildren, notice, type Child } from '../../lib/ui';

// ---------------------------------------------------------------------------
// Styles: one stylesheet for all developer tools (classes prefixed dv-).
// ---------------------------------------------------------------------------
const CSS = `
.dv-mono{font-family:var(--mono);font-size:13px}
#tool-root .tk-code,#tool-root .tk-textarea.tk-mono,#tool-root .tk-input.tk-mono,.dv-pre,.dv-token,.dv-editor{font-variant-ligatures:none}
.dv-muted{color:var(--text-3)}
.dv-small{font-size:12.5px}
.dv-break{word-break:break-all;overflow-wrap:anywhere}
.dv-pre{margin:0;font-family:var(--mono);font-size:13px;line-height:1.6;white-space:pre-wrap;word-break:break-word;overflow-wrap:anywhere}
.dv-box{background:var(--surface-2);border:1px solid var(--border);border-radius:var(--radius-sm);padding:10px 12px}
.dv-scroll{max-height:520px;overflow:auto}
.dv-flex{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.dv-grow{flex:1 1 auto;min-width:0}
.dv-chip{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--border);background:var(--surface);color:var(--text-2);border-radius:999px;padding:4px 11px;font-size:13px;cursor:pointer;line-height:1.4;font-family:inherit}
.dv-chip:hover{border-color:var(--border-strong);color:var(--text)}
.dv-chip[aria-pressed="true"]{background:var(--accent-soft);border-color:var(--accent);color:var(--accent)}
.dv-chip .dv-count{font-size:11px;color:var(--text-3)}
.dv-kbd{font-family:var(--mono);font-size:12px;border:1px solid var(--border-strong);border-bottom-width:2px;border-radius:5px;padding:1px 6px;background:var(--surface)}
.dv-tag{display:inline-block;font-family:var(--mono);font-size:12px;padding:1px 7px;border-radius:6px;background:var(--surface-3);color:var(--text-2)}
.dv-copyable{cursor:pointer}
.dv-copyable:hover{color:var(--accent)}
.dv-rowbtns{display:flex;gap:6px;align-items:center}
.dv-kvrow{display:grid;grid-template-columns:minmax(120px,190px) 1fr auto;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--border)}
.dv-kvrow:last-child{border-bottom:0}
.dv-kvrow > .k{color:var(--text-2);font-size:13px}
.dv-kvrow > .v{font-family:var(--mono);font-size:13px;word-break:break-all;overflow-wrap:anywhere;min-width:0}
@media (max-width:640px){.dv-kvrow{grid-template-columns:1fr auto}.dv-kvrow > .k{grid-column:1/-1}}
.dv-hero{font-family:var(--mono);font-size:clamp(26px,5vw,44px);font-weight:600;letter-spacing:-.01em;line-height:1.15;word-break:break-all}
.dv-sub{color:var(--text-2);font-size:14px}
.dv-list{display:flex;flex-direction:column;gap:8px}
.dv-card{border:1px solid var(--border);border-radius:var(--radius);padding:12px 14px;background:var(--surface)}
.dv-card h4{margin:0 0 4px;font-size:15px}
.dv-card p{margin:4px 0;color:var(--text-2);font-size:13.5px;line-height:1.5}
.dv-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:10px}
.dv-ok{color:var(--success)}
.dv-bad{color:var(--danger)}
.dv-warn{color:var(--warning)}
.dv-editor{font-family:var(--mono);font-size:13px;line-height:1.55;tab-size:2;white-space:pre;overflow:auto}
.dv-table td.mono, .dv-table .mono{font-family:var(--mono);font-size:12.5px}
.dv-kv-editor{display:flex;flex-direction:column;gap:6px}
.dv-kv-editor .dv-kv-line{display:grid;grid-template-columns:auto 1fr 1.6fr auto;gap:6px;align-items:center}
.dv-kv-editor .dv-kv-line input[type=checkbox]{width:16px;height:16px;accent-color:var(--accent)}
@media (max-width:640px){.dv-kv-editor .dv-kv-line{grid-template-columns:auto 1fr auto}.dv-kv-editor .dv-kv-line > :nth-child(3){grid-column:2/3}}
.dv-split{display:grid;grid-template-columns:1fr 1fr;gap:16px}
@media (max-width:900px){.dv-split{grid-template-columns:1fr}}
.dv-token{font-family:var(--mono);font-size:13px;word-break:break-all;line-height:1.6}
.dv-token .t1{color:#e5484d}.dv-token .t2{color:#8e4ec6}.dv-token .t3{color:#0b8fd6}.dv-token .dot{color:var(--text-3)}
:root[data-theme=dark] .dv-token .t1{color:#ff6b6f}:root[data-theme=dark] .dv-token .t2{color:#c79bff}:root[data-theme=dark] .dv-token .t3{color:#4cc2ff}
.dv-section-title{font-size:12px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--text-3);margin:4px 0}
.dv-mark{background:color-mix(in srgb,var(--accent) 26%,transparent);border-radius:3px;color:inherit}
.dv-mark.alt{background:color-mix(in srgb,#0ea5e9 28%,transparent)}
.dv-details summary{cursor:pointer;font-weight:600;font-size:14px;padding:2px 0}
.dv-details[open] summary{margin-bottom:8px}
`;

let styled = false;
export function ensureStyles() {
  if (styled && document.getElementById('dv-styles')) return;
  styled = true;
  if (document.getElementById('dv-styles')) return;
  const s = document.createElement('style');
  s.id = 'dv-styles';
  s.textContent = CSS;
  document.head.append(s);
}

/** Inject an extra stylesheet once (for tool-specific classes). */
export function injectStyle(id: string, css: string) {
  ensureStyles();
  if (document.getElementById(id)) return;
  const s = document.createElement('style');
  s.id = id;
  s.textContent = css;
  document.head.append(s);
}

// ---------------------------------------------------------------------------
// Bytes & encodings
// ---------------------------------------------------------------------------
export const te = new TextEncoder();
export const utf8 = (s: string) => te.encode(s);
export function utf8Decode(b: Uint8Array, fatal = false): string {
  return new TextDecoder('utf-8', { fatal }).decode(b);
}

export function toHex(b: Uint8Array | ArrayBuffer, sep = '', upper = false): string {
  const bytes = b instanceof Uint8Array ? b : new Uint8Array(b);
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    if (i && sep) out += sep;
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return upper ? out.toUpperCase() : out;
}

/** Parse hex, tolerating 0x / \x prefixes, spaces, colons, commas and dashes. */
export function fromHex(s: string): Uint8Array {
  const clean = s
    .replace(/0x/gi, '')
    .replace(/\\x/gi, '')
    .replace(/[\s:,;\-_]/g, '');
  if (!clean) return new Uint8Array(0);
  if (/[^0-9a-f]/i.test(clean)) {
    const bad = clean.match(/[^0-9a-f]/i)![0];
    throw new Error(`"${bad}" is not a hexadecimal digit (allowed: 0-9, a-f).`);
  }
  if (clean.length % 2) throw new Error('Hex input has an odd number of digits. Each byte needs two hex digits.');
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.substr(i * 2, 2), 16);
  return out;
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export function bytesToBase64(bytes: Uint8Array, urlSafe = false, pad = true): string {
  let out = '';
  let i = 0;
  for (; i + 2 < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + B64[(n >> 6) & 63] + B64[n & 63];
  }
  const rest = bytes.length - i;
  if (rest === 1) {
    const n = bytes[i] << 16;
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + (pad ? '==' : '');
  } else if (rest === 2) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8);
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + B64[(n >> 6) & 63] + (pad ? '=' : '');
  }
  if (urlSafe) out = out.replace(/\+/g, '-').replace(/\//g, '_');
  return out;
}

/** Decode standard or URL-safe Base64; whitespace and missing padding are tolerated. */
export function base64ToBytes(input: string): Uint8Array {
  let s = input.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  s = s.replace(/=+$/, '');
  const bad = s.match(/[^A-Za-z0-9+/]/);
  if (bad) throw new Error(`Invalid Base64 character "${bad[0]}" at position ${(bad.index ?? 0) + 1}.`);
  if (s.length % 4 === 1) throw new Error('Invalid Base64 length: the input looks truncated (one character too many or too few).');
  const out = new Uint8Array(Math.floor((s.length * 3) / 4));
  let o = 0;
  let buf = 0;
  let bits = 0;
  for (let i = 0; i < s.length; i++) {
    buf = (buf << 6) | B64.indexOf(s[i]);
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[o++] = (buf >> bits) & 0xff;
    }
  }
  return out.subarray(0, o);
}

export const b64url = (bytes: Uint8Array) => bytesToBase64(bytes, true, false);
export const b64urlText = (s: string) => b64url(utf8(s));

/** True when bytes look like readable UTF-8 text (no NULs / few control chars, valid UTF-8). */
export function looksLikeText(bytes: Uint8Array): boolean {
  if (!bytes.length) return true;
  const n = Math.min(bytes.length, 8192);
  let ctrl = 0;
  for (let i = 0; i < n; i++) {
    const b = bytes[i];
    if (b === 0) return false;
    if (b < 9 || (b > 13 && b < 32) || b === 127) ctrl++;
  }
  if (ctrl / n > 0.02) return false;
  try {
    utf8Decode(bytes.subarray(0, bytes.length), true);
    return true;
  } catch {
    return false;
  }
}

export interface Sniffed {
  mime: string;
  ext: string;
  label: string;
}
const startsWith = (b: Uint8Array, sig: number[], off = 0) => sig.every((v, i) => b[off + i] === v);
const ascii = (b: Uint8Array, off: number, len: number) => String.fromCharCode(...b.subarray(off, off + len));

/** Detect a file type from its first bytes (magic numbers). */
export function sniffBytes(b: Uint8Array): Sniffed | null {
  if (b.length < 2) return null;
  const sigs: [number[], number, Sniffed][] = [
    [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0, { mime: 'image/png', ext: 'png', label: 'PNG image' }],
    [[0xff, 0xd8, 0xff], 0, { mime: 'image/jpeg', ext: 'jpg', label: 'JPEG image' }],
    [[0x47, 0x49, 0x46, 0x38], 0, { mime: 'image/gif', ext: 'gif', label: 'GIF image' }],
    [[0x42, 0x4d], 0, { mime: 'image/bmp', ext: 'bmp', label: 'BMP image' }],
    [[0x00, 0x00, 0x01, 0x00], 0, { mime: 'image/x-icon', ext: 'ico', label: 'ICO icon' }],
    [[0x49, 0x49, 0x2a, 0x00], 0, { mime: 'image/tiff', ext: 'tif', label: 'TIFF image' }],
    [[0x4d, 0x4d, 0x00, 0x2a], 0, { mime: 'image/tiff', ext: 'tif', label: 'TIFF image' }],
    [[0x25, 0x50, 0x44, 0x46], 0, { mime: 'application/pdf', ext: 'pdf', label: 'PDF document' }],
    [[0x1f, 0x8b], 0, { mime: 'application/gzip', ext: 'gz', label: 'Gzip archive' }],
    [[0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c], 0, { mime: 'application/x-7z-compressed', ext: '7z', label: '7-Zip archive' }],
    [[0x52, 0x61, 0x72, 0x21, 0x1a, 0x07], 0, { mime: 'application/vnd.rar', ext: 'rar', label: 'RAR archive' }],
    [[0x42, 0x5a, 0x68], 0, { mime: 'application/x-bzip2', ext: 'bz2', label: 'Bzip2 archive' }],
    [[0xfd, 0x37, 0x7a, 0x58, 0x5a, 0x00], 0, { mime: 'application/x-xz', ext: 'xz', label: 'XZ archive' }],
    [[0x00, 0x61, 0x73, 0x6d], 0, { mime: 'application/wasm', ext: 'wasm', label: 'WebAssembly module' }],
    [[0x4d, 0x5a], 0, { mime: 'application/vnd.microsoft.portable-executable', ext: 'exe', label: 'Windows executable' }],
    [[0x7f, 0x45, 0x4c, 0x46], 0, { mime: 'application/x-elf', ext: 'elf', label: 'ELF executable' }],
    [[0x77, 0x4f, 0x46, 0x46], 0, { mime: 'font/woff', ext: 'woff', label: 'WOFF font' }],
    [[0x77, 0x4f, 0x46, 0x32], 0, { mime: 'font/woff2', ext: 'woff2', label: 'WOFF2 font' }],
    [[0x00, 0x01, 0x00, 0x00, 0x00], 0, { mime: 'font/ttf', ext: 'ttf', label: 'TrueType font' }],
    [[0x4f, 0x54, 0x54, 0x4f], 0, { mime: 'font/otf', ext: 'otf', label: 'OpenType font' }],
    [[0x49, 0x44, 0x33], 0, { mime: 'audio/mpeg', ext: 'mp3', label: 'MP3 audio' }],
    [[0xff, 0xfb], 0, { mime: 'audio/mpeg', ext: 'mp3', label: 'MP3 audio' }],
    [[0x4f, 0x67, 0x67, 0x53], 0, { mime: 'audio/ogg', ext: 'ogg', label: 'Ogg media' }],
    [[0x66, 0x4c, 0x61, 0x43], 0, { mime: 'audio/flac', ext: 'flac', label: 'FLAC audio' }],
    [[0x1a, 0x45, 0xdf, 0xa3], 0, { mime: 'video/webm', ext: 'webm', label: 'WebM / Matroska video' }],
    [[0x53, 0x51, 0x4c, 0x69, 0x74, 0x65], 0, { mime: 'application/vnd.sqlite3', ext: 'sqlite', label: 'SQLite database' }],
    [[0xef, 0xbb, 0xbf], 0, { mime: 'text/plain', ext: 'txt', label: 'UTF-8 text (with BOM)' }],
  ];
  for (const [sig, off, res] of sigs) if (startsWith(b, sig, off)) {
    if (res.ext === 'zip') return res;
    return res;
  }
  if (startsWith(b, [0x50, 0x4b, 0x03, 0x04]) || startsWith(b, [0x50, 0x4b, 0x05, 0x06])) {
    const head = ascii(b, 0, Math.min(b.length, 2000));
    if (head.includes('word/')) return { mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', ext: 'docx', label: 'Word document (DOCX)' };
    if (head.includes('xl/')) return { mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', ext: 'xlsx', label: 'Excel workbook (XLSX)' };
    if (head.includes('ppt/')) return { mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', ext: 'pptx', label: 'PowerPoint (PPTX)' };
    if (head.includes('mimetypeapplication/epub+zip')) return { mime: 'application/epub+zip', ext: 'epub', label: 'EPUB e-book' };
    return { mime: 'application/zip', ext: 'zip', label: 'ZIP archive' };
  }
  if (b.length >= 12 && ascii(b, 0, 4) === 'RIFF') {
    const kind = ascii(b, 8, 4);
    if (kind === 'WEBP') return { mime: 'image/webp', ext: 'webp', label: 'WebP image' };
    if (kind === 'WAVE') return { mime: 'audio/wav', ext: 'wav', label: 'WAV audio' };
    if (kind === 'AVI ') return { mime: 'video/x-msvideo', ext: 'avi', label: 'AVI video' };
  }
  if (b.length >= 12 && ascii(b, 4, 4) === 'ftyp') {
    const brand = ascii(b, 8, 4);
    if (brand === 'avif' || brand === 'avis') return { mime: 'image/avif', ext: 'avif', label: 'AVIF image' };
    if (/^hei|^mif1|^heix/.test(brand)) return { mime: 'image/heic', ext: 'heic', label: 'HEIC image' };
    if (brand === 'qt  ') return { mime: 'video/quicktime', ext: 'mov', label: 'QuickTime video' };
    if (brand.startsWith('M4A')) return { mime: 'audio/mp4', ext: 'm4a', label: 'M4A audio' };
    return { mime: 'video/mp4', ext: 'mp4', label: 'MP4 video' };
  }
  if (looksLikeText(b)) {
    const t = utf8Decode(b.subarray(0, 2048)).trimStart();
    if (/^<svg[\s>]/i.test(t) || (/^<\?xml/i.test(t) && /<svg[\s>]/i.test(t))) return { mime: 'image/svg+xml', ext: 'svg', label: 'SVG image' };
    if (/^<\?xml/i.test(t)) return { mime: 'application/xml', ext: 'xml', label: 'XML document' };
    if (/^<!doctype html|^<html[\s>]/i.test(t)) return { mime: 'text/html', ext: 'html', label: 'HTML document' };
    if (/^[{[]/.test(t)) {
      try {
        JSON.parse(utf8Decode(b));
        return { mime: 'application/json', ext: 'json', label: 'JSON data' };
      } catch {
        /* not json */
      }
    }
    return { mime: 'text/plain', ext: 'txt', label: 'Plain text' };
  }
  return null;
}

// ---------------------------------------------------------------------------
// Small UI helpers
// ---------------------------------------------------------------------------
/** A key/value row with a copy button. */
export function copyRow(label: string, value: string, opts: { hint?: string; mono?: boolean } = {}): HTMLElement {
  const v = h('div', { class: 'v', style: opts.mono === false ? 'font-family:var(--font)' : undefined }, value || '—');
  return h(
    'div',
    { class: 'dv-kvrow' },
    h('div', { class: 'k' }, label, opts.hint ? h('div', { class: 'tk-hint', style: 'margin-top:2px' }, opts.hint) : null),
    v,
    value
      ? button('', {
          size: 'sm',
          variant: 'ghost',
          icon: 'copy',
          title: `Copy ${label}`,
          onClick: async () => {
            await copyText(value);
            toast('Copied');
          },
        })
      : h('span'),
  );
}

export function copyRows(rows: [string, string, string?][]): HTMLElement {
  ensureStyles();
  return h('div', null, rows.map(([k, v, hint]) => copyRow(k, v, { hint })));
}

/** Chip-style toggle button. */
export function chip(label: Child, pressed: boolean, onClick: () => void, count?: number): HTMLButtonElement {
  return h(
    'button',
    { type: 'button', class: 'dv-chip', 'aria-pressed': String(pressed), onClick },
    label,
    count !== undefined ? h('span', { class: 'dv-count' }, String(count)) : null,
  );
}

/** Make a textarea insert spaces on Tab and run a callback on Ctrl/Cmd+Enter. */
export function editorKeys(ta: HTMLTextAreaElement, onRun?: () => void, indent = '  ') {
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      const { selectionStart: s, selectionEnd: en, value } = ta;
      if (e.shiftKey) {
        const lineStart = value.lastIndexOf('\n', s - 1) + 1;
        if (value.startsWith(indent, lineStart)) {
          ta.setRangeText('', lineStart, lineStart + indent.length, 'preserve');
          ta.selectionStart = ta.selectionEnd = Math.max(lineStart, s - indent.length);
        }
      } else ta.setRangeText(indent, s, en, 'end');
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && onRun) {
      e.preventDefault();
      onRun();
    }
  });
}

/** Grow a textarea to fit its content. */
export function autoGrow(ta: HTMLTextAreaElement, minPx = 0) {
  const fit = () => {
    ta.style.height = 'auto';
    ta.style.height = Math.max(minPx, ta.scrollHeight + 2) + 'px';
  };
  ta.addEventListener('input', fit);
  requestAnimationFrame(fit);
  return fit;
}

export function relTime(ms: number): string {
  const diff = ms - Date.now();
  const abs = Math.abs(diff);
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 365.25 * 864e5],
    ['month', 30.44 * 864e5],
    ['week', 7 * 864e5],
    ['day', 864e5],
    ['hour', 36e5],
    ['minute', 6e4],
    ['second', 1e3],
  ];
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  for (const [u, size] of units) {
    if (abs >= size || u === 'second') return rtf.format(Math.round(diff / size), u);
  }
  return '';
}

export function setError(box: HTMLElement, msg: string | null, kind: 'error' | 'warn' = 'error') {
  if (!msg) return setChildren(box);
  setChildren(box, notice(msg, kind));
}

export function plural(n: number, word: string, pl = word + 's') {
  return `${n.toLocaleString('en-US')} ${n === 1 ? word : pl}`;
}

export function escapeXmlText(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]!);
}

// Apply the shared developer-tool styles as soon as any developer tool loads.
if (typeof document !== 'undefined') ensureStyles();
