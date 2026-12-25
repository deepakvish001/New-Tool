import type { ToolMount } from '../types';
import { fileTool } from '../../lib/factories';
import { h, panel, table, notice, codeBlock, copyButton, formatBytes, baseName, extName, readDataURL, previewBox, textarea, downloadButton } from '../../lib/ui';
import { detectBytes } from './_magic';

// ---------------------------------------------------------------------------
// Encodings
// ---------------------------------------------------------------------------
const SOURCES = [
  ['auto', 'Detect automatically'],
  ['utf-8', 'UTF-8'],
  ['utf-16le', 'UTF-16 LE'],
  ['utf-16be', 'UTF-16 BE'],
  ['windows-1252', 'Windows-1252 (Western)'],
  ['iso-8859-1', 'ISO-8859-1 (Latin-1)'],
  ['iso-8859-15', 'ISO-8859-15 (Latin-9, €)'],
  ['iso-8859-2', 'ISO-8859-2 (Central European)'],
  ['windows-1250', 'Windows-1250 (Central European)'],
  ['iso-8859-5', 'ISO-8859-5 (Cyrillic)'],
  ['windows-1251', 'Windows-1251 (Cyrillic)'],
  ['koi8-r', 'KOI8-R (Russian)'],
  ['iso-8859-7', 'ISO-8859-7 (Greek)'],
  ['iso-8859-9', 'ISO-8859-9 (Turkish)'],
  ['windows-1256', 'Windows-1256 (Arabic)'],
  ['iso-8859-8', 'ISO-8859-8 (Hebrew)'],
  ['windows-874', 'Windows-874 (Thai)'],
  ['macintosh', 'Mac OS Roman'],
  ['shift_jis', 'Shift_JIS (Japanese)'],
  ['euc-jp', 'EUC-JP (Japanese)'],
  ['gbk', 'GBK (Simplified Chinese)'],
  ['gb18030', 'GB18030 (Chinese)'],
  ['big5', 'Big5 (Traditional Chinese)'],
  ['euc-kr', 'EUC-KR (Korean)'],
];
const TARGETS = [
  ['utf-8', 'UTF-8 (recommended)'],
  ['utf-8-bom', 'UTF-8 with BOM (Excel-friendly)'],
  ['utf-16le', 'UTF-16 LE with BOM'],
  ['utf-16be', 'UTF-16 BE with BOM'],
  ['windows-1252', 'Windows-1252 (Western)'],
  ['iso-8859-1', 'ISO-8859-1 (Latin-1)'],
  ['iso-8859-15', 'ISO-8859-15 (Latin-9)'],
  ['windows-1250', 'Windows-1250'],
  ['windows-1251', 'Windows-1251 (Cyrillic)'],
  ['koi8-r', 'KOI8-R'],
  ['iso-8859-7', 'ISO-8859-7 (Greek)'],
  ['macintosh', 'Mac OS Roman'],
  ['shift_jis', 'Shift_JIS (Japanese)'],
];

function detectEncoding(b: Uint8Array): { label: string; bom: number; why: string } {
  if (b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) return { label: 'utf-8', bom: 3, why: 'UTF-8 byte order mark' };
  if (b[0] === 0xff && b[1] === 0xfe) return { label: 'utf-16le', bom: 2, why: 'UTF-16 LE byte order mark' };
  if (b[0] === 0xfe && b[1] === 0xff) return { label: 'utf-16be', bom: 2, why: 'UTF-16 BE byte order mark' };
  // UTF-16 without BOM: many zero bytes at alternating positions
  const n = Math.min(b.length, 4096);
  let evenZ = 0;
  let oddZ = 0;
  for (let i = 0; i < n; i++) if (b[i] === 0) i % 2 ? oddZ++ : evenZ++;
  if (n > 8 && oddZ > n * 0.3 && evenZ < n * 0.05) return { label: 'utf-16le', bom: 0, why: 'zero bytes pattern (UTF-16 LE)' };
  if (n > 8 && evenZ > n * 0.3 && oddZ < n * 0.05) return { label: 'utf-16be', bom: 0, why: 'zero bytes pattern (UTF-16 BE)' };
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(b);
    return { label: 'utf-8', bom: 0, why: /[\x80-\xff]/.test(String.fromCharCode(...b.subarray(0, 65536))) ? 'valid UTF-8' : 'plain ASCII (valid UTF-8)' };
  } catch {
    /* not UTF-8 */
  }
  // Shift_JIS heuristic: lots of valid lead/trail pairs
  let sjis = 0;
  let high = 0;
  for (let i = 0; i < Math.min(b.length, 65536) - 1; i++) {
    const x = b[i];
    if (x >= 0x80) high++;
    if (((x >= 0x81 && x <= 0x9f) || (x >= 0xe0 && x <= 0xef)) && b[i + 1] >= 0x40 && b[i + 1] <= 0xfc && b[i + 1] !== 0x7f) {
      sjis++;
      i++;
    }
  }
  if (high > 20 && sjis * 2 > high * 0.9) return { label: 'shift_jis', bom: 0, why: 'byte pattern looks like Shift_JIS' };
  // Cyrillic heuristic: many bytes in 0xC0–0xFF range
  let cyr = 0;
  for (let i = 0; i < Math.min(b.length, 65536); i++) if (b[i] >= 0xc0) cyr++;
  if (high > 20 && cyr > high * 0.85) return { label: 'windows-1251', bom: 0, why: 'byte pattern looks like Cyrillic (Windows-1251)' };
  return { label: 'windows-1252', bom: 0, why: 'not valid UTF-8, assuming Windows-1252 (Western)' };
}

const reverseCache = new Map<string, Map<number, number[]>>();
function reverseMap(label: string): Map<number, number[]> {
  let m = reverseCache.get(label);
  if (m) return m;
  m = new Map();
  const dec = new TextDecoder(label);
  for (let i = 0; i < 256; i++) {
    const ch = dec.decode(new Uint8Array([i]));
    if (ch.length === 1 && ch !== '�' && !m.has(ch.charCodeAt(0))) m.set(ch.charCodeAt(0), [i]);
  }
  if (label === 'shift_jis') {
    for (let lead = 0x81; lead <= 0xfc; lead++) {
      if (lead > 0x9f && lead < 0xe0) continue;
      for (let trail = 0x40; trail <= 0xfc; trail++) {
        if (trail === 0x7f) continue;
        const ch = dec.decode(new Uint8Array([lead, trail]));
        if (ch.length === 1 && ch !== '�' && !m.has(ch.charCodeAt(0))) m.set(ch.charCodeAt(0), [lead, trail]);
      }
    }
  }
  reverseCache.set(label, m);
  return m;
}

function encodeText(text: string, target: string): { bytes: Uint8Array; unmappable: number } {
  if (target === 'utf-8' || target === 'utf-8-bom') {
    const body = new TextEncoder().encode(text);
    if (target === 'utf-8') return { bytes: body, unmappable: 0 };
    const out = new Uint8Array(body.length + 3);
    out.set([0xef, 0xbb, 0xbf]);
    out.set(body, 3);
    return { bytes: out, unmappable: 0 };
  }
  if (target === 'utf-16le' || target === 'utf-16be') {
    const le = target === 'utf-16le';
    const out = new Uint8Array(2 + text.length * 2);
    out[0] = le ? 0xff : 0xfe;
    out[1] = le ? 0xfe : 0xff;
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      out[2 + i * 2] = le ? c & 0xff : c >> 8;
      out[3 + i * 2] = le ? c >> 8 : c & 0xff;
    }
    return { bytes: out, unmappable: 0 };
  }
  const map = reverseMap(target);
  const out: number[] = [];
  let unmappable = 0;
  for (const ch of text) {
    const code = ch.length === 1 ? ch.charCodeAt(0) : -1;
    const b = code >= 0 ? map.get(code) : undefined;
    if (b) out.push(...b);
    else {
      out.push(0x3f);
      unmappable++;
    }
  }
  return { bytes: new Uint8Array(out), unmappable };
}

const encodingConverter = fileTool({
  accept: '.txt,.csv,.tsv,.srt,.vtt,.sub,.md,.html,.htm,.xml,.json,.ini,.cfg,.log,.sql,.js,.css,.php,.py,.java,.c,.h,.cpp,.cs,.bat,.properties,.yaml,.yml,text/*',
  multiple: true,
  label: 'Drop text files (TXT, CSV, SRT subtitles…)',
  hint: 'Fixes garbled characters like Ã© or ????? · files stay on your device',
  runLabel: 'Convert encoding',
  options: [
    { key: 'from', label: 'Current encoding', type: 'select', options: SOURCES.map(([value, label]) => ({ value, label })), default: 'auto' },
    { key: 'to', label: 'Convert to', type: 'select', options: TARGETS.map(([value, label]) => ({ value, label })), default: 'utf-8' },
  ],
  run: async (files, o, api) => {
    const out: { name: string; blob: Blob }[] = [];
    const rows: (string | number)[][] = [];
    let preview = '';
    let warn = 0;
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      api.progress(i / files.length, `Converting ${f.name}…`);
      const b = new Uint8Array(await f.arrayBuffer());
      const det = o.from === 'auto' ? detectEncoding(b) : { label: o.from, bom: 0, why: 'chosen by you' };
      let bom = det.bom;
      if (o.from !== 'auto') {
        if (det.label === 'utf-8' && b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) bom = 3;
        if (det.label.startsWith('utf-16') && ((b[0] === 0xff && b[1] === 0xfe) || (b[0] === 0xfe && b[1] === 0xff))) bom = 2;
      }
      let text: string;
      try {
        text = new TextDecoder(det.label).decode(b.subarray(bom));
      } catch {
        throw new Error(`Your browser does not support the ${det.label} encoding.`);
      }
      const bad = (text.match(/�/g) ?? []).length;
      const enc = encodeText(text, o.to);
      if (enc.unmappable || bad) warn++;
      out.push({ name: f.name, blob: new Blob([enc.bytes as BlobPart], { type: 'text/plain' }) });
      rows.push([f.name, `${det.label} (${det.why})`, o.to, [...text].length, bad ? `${bad} undecodable` : '—', enc.unmappable ? `${enc.unmappable} replaced with ?` : '—']);
      if (!preview) preview = text.slice(0, 3000);
    }
    return {
      files: out,
      zipName: 'converted-text.zip',
      message: `Converted ${out.length} file${out.length > 1 ? 's' : ''} to ${TARGETS.find((t) => t[0] === o.to)?.[1]}.`,
      element: h(
        'div',
        { class: 'tk-col' },
        warn ? notice('Some characters could not be decoded or are not available in the target encoding. If the preview looks wrong, choose the current encoding manually, or convert to UTF-8 which supports every character.', 'warn') : null,
        panel('Details', table(['File', 'Read as', 'Written as', 'Characters', 'Decoding problems', 'Unmappable'], rows)),
        panel('Preview (first file)', h('pre', { class: 'tk-code', style: 'max-height:300px' }, preview || '(empty)')),
      ),
    };
  },
});

// ---------------------------------------------------------------------------
// Line endings
// ---------------------------------------------------------------------------
function countEndings(b: Uint8Array, wide: 0 | 1 | 2) {
  let crlf = 0;
  let lf = 0;
  let cr = 0;
  const step = wide ? 2 : 1;
  const at = (i: number) => (wide === 1 ? b[i] | (b[i + 1] << 8) : wide === 2 ? (b[i] << 8) | b[i + 1] : b[i]);
  for (let i = 0; i < b.length; i += step) {
    const c = at(i);
    if (c === 13) {
      if (at(i + step) === 10) {
        crlf++;
        i += step;
      } else cr++;
    } else if (c === 10) lf++;
  }
  return { crlf, lf, cr };
}

function convertEndings(b: Uint8Array, wide: 0 | 1 | 2, start: number, target: string, trim: boolean, finalNl: boolean): Uint8Array {
  const step = wide ? 2 : 1;
  const at = (i: number) => (wide === 1 ? b[i] | (b[i + 1] << 8) : wide === 2 ? (b[i] << 8) | b[i + 1] : b[i]);
  const unit = (c: number) => (wide === 1 ? [c & 0xff, c >> 8] : wide === 2 ? [c >> 8, c & 0xff] : [c]);
  const nlBytes = (target === 'crlf' ? [13, 10] : target === 'cr' ? [13] : [10]).flatMap(unit);
  // Worst case: every LF becomes CRLF (doubles), plus a final newline.
  const out = new Uint8Array(start + (b.length - start) * 2 + 8);
  out.set(b.subarray(0, start));
  let w = start;
  let lineStart = w;
  let lastNonWs = w;
  const end = b.length - ((b.length - start) % step);
  for (let i = start; i < end; i += step) {
    const c = at(i);
    if (c === 13 || c === 10) {
      if (c === 13 && i + step < end && at(i + step) === 10) i += step;
      if (trim) w = lastNonWs;
      for (const x of nlBytes) out[w++] = x;
      lineStart = lastNonWs = w;
    } else {
      out[w++] = b[i];
      if (step === 2) out[w++] = b[i + 1];
      if (c !== 32 && c !== 9) lastNonWs = w;
    }
  }
  for (let i = end; i < b.length; i++) out[w++] = b[i];
  if (trim && w > lineStart) w = Math.max(lineStart, lastNonWs);
  if (finalNl && w > lineStart) for (const x of nlBytes) out[w++] = x;
  return out.subarray(0, w);
}

const lineEndings = fileTool({
  accept: '*',
  multiple: true,
  label: 'Drop text files to fix their line endings',
  hint: 'Windows (CRLF) ⇄ Unix/macOS (LF) ⇄ classic Mac (CR) · keeps the encoding',
  runLabel: 'Convert line endings',
  options: [
    { key: 'to', label: 'Convert to', type: 'segmented', options: [{ value: 'lf', label: 'LF (Unix, macOS, Git)' }, { value: 'crlf', label: 'CRLF (Windows)' }, { value: 'cr', label: 'CR (old Mac)' }], default: 'lf' },
    { key: 'trim', label: 'Remove trailing spaces and tabs on each line', type: 'checkbox', default: false },
    { key: 'finalNl', label: 'End the file with a newline', type: 'checkbox', default: true },
  ],
  run: async (files, o, api) => {
    const out: { name: string; blob: Blob }[] = [];
    const rows: (string | number)[][] = [];
    const skipped: string[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      api.progress(i / files.length, `Converting ${f.name}…`);
      if (f.size > 512 * 1024 * 1024) {
        skipped.push(`${f.name} (larger than 512 MB)`);
        continue;
      }
      const b = new Uint8Array(await f.arrayBuffer());
      let wide: 0 | 1 | 2 = 0;
      let start = 0;
      if (b[0] === 0xff && b[1] === 0xfe) {
        wide = 1;
        start = 2;
      } else if (b[0] === 0xfe && b[1] === 0xff) {
        wide = 2;
        start = 2;
      } else if (b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) start = 3;
      if (!wide && b.subarray(0, 8192).includes(0)) {
        skipped.push(`${f.name} (looks like a binary file)`);
        continue;
      }
      const before = countEndings(b.subarray(start), wide);
      const conv = convertEndings(b, wide, start, o.to, o.trim, o.finalNl);
      const after = countEndings(conv.subarray(start), wide);
      out.push({ name: f.name, blob: new Blob([conv as BlobPart], { type: f.type || 'text/plain' }) });
      const fmtC = (c: { crlf: number; lf: number; cr: number }) => [c.crlf && `${c.crlf} CRLF`, c.lf && `${c.lf} LF`, c.cr && `${c.cr} CR`].filter(Boolean).join(', ') || 'none';
      rows.push([f.name, fmtC(before), fmtC(after), formatBytes(f.size), formatBytes(conv.length)]);
    }
    if (!out.length) throw new Error(`Nothing converted. Skipped: ${skipped.join('; ')}`);
    return {
      files: out,
      zipName: 'line-endings.zip',
      message: `Converted ${out.length} file${out.length > 1 ? 's' : ''} to ${String(o.to).toUpperCase()} line endings.`,
      element: h('div', { class: 'tk-col' }, skipped.length ? notice(`Skipped: ${skipped.join('; ')}`, 'warn') : null, panel('Line endings before and after', table(['File', 'Before', 'After', 'Size before', 'Size after'], rows))),
    };
  },
});

// ---------------------------------------------------------------------------
// File → data URI
// ---------------------------------------------------------------------------
const dataUri = fileTool({
  accept: '*',
  multiple: false,
  auto: true,
  label: 'Drop a file to turn it into a data URI',
  hint: 'Images, fonts, SVG, audio… · nothing is uploaded',
  options: [
    { key: 'mime', label: 'MIME type', type: 'text', default: '', placeholder: 'auto-detect', mono: true },
    { key: 'svgUrl', label: 'Use URL-encoding for SVG (smaller than Base64)', type: 'checkbox', default: true },
  ],
  run: async (files, o) => {
    const f = files[0];
    if (f.size > 25 * 1024 * 1024) throw new Error('That file is larger than 25 MB. Data URIs that big are impractical — link to the file instead.');
    const head = new Uint8Array(await f.slice(0, 64 * 1024).arrayBuffer());
    const det = detectBytes(head);
    let mime = String(o.mime || '').trim() || (det.by !== 'unknown' && !det.mime.startsWith('text/plain') ? det.mime.split(';')[0] : '') || f.type || 'application/octet-stream';
    if (/\.svg$/i.test(f.name) || det.ext === 'svg') mime = 'image/svg+xml';
    let uri: string;
    // Only SVG may be shortened like this. Other text files are encoded byte for byte, so nothing in them changes.
    const urlEncoded = o.svgUrl && mime === 'image/svg+xml';
    if (urlEncoded) {
      const text = await f.text();
      let enc = encodeURIComponent(text.replace(/\s+/g, ' ').trim()).replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%3A/g, ':').replace(/%2F/g, '/');
      if (!text.includes("'")) enc = enc.replace(/%22/g, "'");
      uri = `data:${mime};charset=utf-8,${enc}`;
    } else {
      const raw = await readDataURL(f);
      uri = `data:${mime};base64,${raw.slice(raw.indexOf(',') + 1)}`;
    }
    const ta = textarea({ rows: 8, readonly: true, mono: true, value: uri, attrs: { 'data-testid': 'data-uri' } });
    const name = baseName(f.name);
    const snippets: [string, string][] = [];
    if (mime.startsWith('image/')) {
      snippets.push(['HTML', `<img src="${uri.length > 200 ? '…data URI…' : uri}" alt="${name}">`]);
      snippets.push(['CSS', `background-image: url("${uri.length > 200 ? '…data URI…' : uri}");`]);
      snippets.push(['Markdown', `![${name}](${uri.length > 200 ? '…data URI…' : uri})`]);
    } else if (mime.startsWith('font/') || /woff|ttf|otf/.test(extName(f.name))) {
      snippets.push(['CSS', `@font-face {\n  font-family: "${name}";\n  src: url("…data URI…") format("${extName(f.name) === 'woff2' ? 'woff2' : extName(f.name) === 'woff' ? 'woff' : 'truetype'}");\n}`]);
    }
    const preview = mime.startsWith('image/')
      ? previewBox(h('img', { src: uri, alt: name }))
      : mime.startsWith('audio/')
        ? h('audio', { src: uri, controls: true })
        : mime.startsWith('video/')
          ? h('video', { src: uri, controls: true, style: 'max-width:100%' })
          : null;
    const overhead = Math.round(((uri.length - f.size) / Math.max(1, f.size)) * 100);
    return {
      stats: [
        { label: 'Data URI length', value: `${uri.length.toLocaleString('en-US')} chars`, big: true },
        { label: 'Original size', value: formatBytes(f.size) },
        { label: 'Overhead', value: `${overhead >= 0 ? '+' : ''}${overhead}%`, hint: urlEncoded ? 'URL-encoded' : 'Base64 adds about 33%' },
        { label: 'MIME type', value: mime },
      ],
      element: h(
        'div',
        { class: 'tk-col' },
        uri.length > 2_000_000 ? notice('This data URI is over 2 MB. Some browsers and tools refuse very long URLs, and inlining large files slows pages down. Prefer a normal file link.', 'warn') : uri.length > 100_000 ? notice('Data URIs over ~100 KB make HTML/CSS heavy and can’t be cached separately. Best for small icons and images.', 'warn') : null,
        panel({ title: 'Data URI', actions: [copyButton(() => uri), downloadButton('Download .txt', () => uri, `${name}-data-uri.txt`)] }, ta),
        preview ? panel('Preview', preview) : null,
        ...snippets.map(([k, v]) => panel({ title: k, actions: [copyButton(() => v.replace('…data URI…', uri))] }, codeBlock(v))),
      ),
    };
  },
});

export default {
  'text-encoding-converter': encodingConverter,
  'line-ending-converter': lineEndings,
  'file-to-data-uri': dataUri,
} satisfies Record<string, ToolMount>;
