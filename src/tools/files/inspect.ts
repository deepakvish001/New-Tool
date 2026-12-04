import type { ToolMount } from '../types';
import { fileTool } from '../../lib/factories';
import { h, kv, panel, badge, input, codeBlock, formatBytes, notice, extName, table, copyButton, downloadButton } from '../../lib/ui';
import { sha256 } from '@noble/hashes/sha2.js';
import { sha1, md5 } from '@noble/hashes/legacy.js';
import { detectBytes, detectFile, extensionMatches, SNIFF_BYTES, SIGNATURE_COUNT } from './_magic';
import { eachChunk, hex } from './_hash';

function hexDump(b: Uint8Array, rows = 16): string {
  const out: string[] = [];
  for (let r = 0; r < Math.min(rows, Math.ceil(b.length / 16)); r++) {
    const row = b.subarray(r * 16, r * 16 + 16);
    out.push(
      `${(r * 16).toString(16).padStart(8, '0')}  ${Array.from(row, (x) => x.toString(16).padStart(2, '0')).join(' ').padEnd(47)}  ${Array.from(row, (x) => (x >= 32 && x < 127 ? String.fromCharCode(x) : '.')).join('')}`,
    );
  }
  return out.join('\n');
}

const inspector = fileTool({
  accept: '*',
  multiple: false,
  auto: true,
  label: 'Drop any file to inspect it',
  hint: 'Type, hashes, entropy, text details and the first bytes · nothing is uploaded',
  run: async (files, _o, api) => {
    const f = files[0];
    const head = new Uint8Array(await f.slice(0, SNIFF_BYTES).arrayBuffer());
    const det = detectBytes(head);
    const match = extensionMatches(f.name, det);
    // One pass: hashes + byte histogram + line endings
    const a = md5.create();
    const s1 = sha1.create();
    const s2 = sha256.create();
    const hist = new Float64Array(256);
    let crlf = 0;
    let lf = 0;
    let cr = 0;
    let prevCR = false;
    let lines = 0;
    let longest = 0;
    let cur = 0;
    const t0 = performance.now();
    await eachChunk(f, (c, off) => {
      a.update(c);
      s1.update(c);
      s2.update(c);
      for (let i = 0; i < c.length; i++) {
        const x = c[i];
        hist[x]++;
        if (x === 10) {
          if (prevCR) {
            crlf++;
            cr--;
          } else {
            lf++;
            lines++;
            if (cur > longest) longest = cur;
            cur = 0;
          }
        } else if (x === 13) {
          cr++;
          lines++;
          if (cur > longest) longest = cur;
          cur = 0;
        } else cur++;
        prevCR = x === 13;
      }
      api.progress((off + c.length) / Math.max(1, f.size), `Reading… ${formatBytes(off + c.length)} of ${formatBytes(f.size)}`);
    }, api.signal);
    if (cur > longest) longest = cur;
    if (cur > 0) lines++;
    const ms = performance.now() - t0;
    let entropy = 0;
    for (const n of hist) if (n) entropy -= (n / f.size) * Math.log2(n / f.size);
    let printable = 0;
    for (let i = 32; i < 127; i++) printable += hist[i];
    printable += hist[9] + hist[10] + hist[13];
    const isText = det.category === 'Text' || det.by === 'text';
    const entropyNote = !f.size ? '' : entropy > 7.9 ? 'very high — compressed, encrypted or random data' : entropy > 7 ? 'high — likely compressed (images, video, archives)' : entropy > 5 ? 'medium — binary or mixed data' : 'low — text or repetitive data';
    let dims = '';
    if (det.category === 'Image' && f.size < 200 * 1024 * 1024) {
      try {
        const bmp = await createImageBitmap(f);
        dims = `${bmp.width} × ${bmp.height} px`;
        bmp.close();
      } catch {
        dims = '';
      }
    }
    const hashes: [string, string][] = [
      ['MD5', hex(a.digest())],
      ['SHA-1', hex(s1.digest())],
      ['SHA-256', hex(s2.digest())],
    ];
    const ends = [crlf && `CRLF (Windows) × ${crlf}`, lf && `LF (Unix) × ${lf}`, cr && `CR (old Mac) × ${cr}`].filter(Boolean).join(', ') || 'none';
    const bars = Array.from({ length: 16 }, (_, i) => {
      let s = 0;
      for (let k = 0; k < 16; k++) s += hist[i * 16 + k];
      return s;
    });
    const maxBar = Math.max(1, ...bars);
    return {
      stats: [
        { label: 'Detected type', value: det.name, big: true },
        { label: 'Size', value: formatBytes(f.size), hint: `${f.size.toLocaleString('en-US')} bytes` },
        { label: 'Entropy', value: `${entropy.toFixed(3)} bits/byte`, hint: entropyNote },
      ],
      element: h(
        'div',
        { class: 'tk-col' },
        match === false ? notice(`The extension ".${extName(f.name)}" doesn’t match the content, which looks like ${det.name} (.${det.ext}). The file may be renamed or disguised.`, 'warn') : null,
        panel(
          'File details',
          kv([
            ['Name', f.name],
            ['Size', `${formatBytes(f.size)} (${f.size.toLocaleString('en-US')} bytes)`],
            ['Last modified', f.lastModified ? new Date(f.lastModified).toLocaleString() : '—'],
            ['Detected type', h('span', null, det.name, ' ', match === true ? badge('extension matches', 'ok') : match === false ? badge('extension mismatch', 'bad') : null)],
            ['MIME type (from content)', det.mime],
            ['MIME type (from browser)', f.type || '—'],
            ['Identified by', det.by === 'signature' ? `magic bytes ${det.signature}` : det.by === 'text' ? 'text analysis' : 'not recognised'],
            ...(dims ? [['Image size (as displayed)', dims] as [string, string]] : []),
            ['Printable ASCII bytes', f.size ? `${((printable / f.size) * 100).toFixed(1)}%` : '—'],
            ['Zero bytes', f.size ? `${((hist[0] / f.size) * 100).toFixed(1)}%` : '—'],
            ...(isText ? ([['Lines', lines.toLocaleString('en-US')], ['Line endings', ends], ['Longest line', `${longest.toLocaleString('en-US')} bytes`]] as [string, string][]) : []),
            ['Read speed', ms > 50 ? `${formatBytes((f.size / ms) * 1000)}/s` : '—'],
          ]),
        ),
        panel('Checksums', kv(hashes.map(([k, v]) => [k, h('div', { class: 'tk-row', style: 'flex-wrap:nowrap' }, input({ value: v, readonly: true, mono: true }), copyButton(() => v, ''))]))),
        panel(
          'Byte distribution',
          h(
            'div',
            { style: 'display:flex;align-items:flex-end;gap:3px;height:90px' },
            bars.map((n, i) => h('div', { title: `0x${(i * 16).toString(16).padStart(2, '0')}–0x${(i * 16 + 15).toString(16).padStart(2, '0')}: ${n.toLocaleString('en-US')} bytes`, style: `flex:1;background:var(--accent);opacity:.8;border-radius:3px 3px 0 0;height:${Math.max(2, (n / maxBar) * 100)}%` })),
          ),
          h('div', { class: 'tk-row between tk-hint', style: 'margin-top:4px' }, h('span', null, '0x00'), h('span', null, '0x7F'), h('span', null, '0xFF')),
        ),
        panel({ title: 'First bytes', actions: [downloadButton('Hex dump', () => hexDump(head, 64), `${f.name}.hex.txt`)] }, codeBlock(hexDump(head) || '(empty file)')),
      ),
    };
  },
});

const detector = fileTool({
  accept: '*',
  multiple: true,
  auto: true,
  label: 'Drop files to identify their real type',
  hint: `Checks the content against ${SIGNATURE_COUNT}+ file signatures, not the name · nothing is uploaded`,
  run: async (files, _o, api) => {
    const rows: (string | number)[][] = [];
    const nodes: (string | HTMLElement)[][] = [];
    let mismatches = 0;
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      api.progress(i / files.length, `Checking ${f.name}…`);
      const d = await detectFile(f);
      const m = extensionMatches(f.name, d);
      if (m === false) mismatches++;
      rows.push([f.name, d.name, d.mime, d.ext ? `.${d.ext}` : '—', m === null ? 'unknown' : m ? 'yes' : 'NO']);
      nodes.push([
        f.name,
        h('span', null, d.name, d.by === 'signature' ? h('div', { class: 'tk-hint', style: 'font-family:var(--mono);font-size:.72rem' }, d.signature ?? '') : null),
        d.mime,
        d.ext ? `.${d.ext}` : '—',
        m === null ? badge('?', '') : m ? badge('matches', 'ok') : badge(`should be .${d.ext}`, 'bad'),
      ]);
    }
    const csv = [['file', 'detected', 'mime', 'expected_ext', 'extension_ok'], ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    return {
      stats: [
        { label: 'Files checked', value: files.length },
        { label: 'Extension mismatches', value: mismatches, big: mismatches > 0 },
      ],
      element: h(
        'div',
        { class: 'tk-col' },
        mismatches ? notice(`${mismatches} file${mismatches > 1 ? 's have' : ' has'} an extension that doesn’t match the content. Be careful opening files whose real type differs from their name.`, 'warn') : notice('Every recognised file’s extension matches its content.', 'success'),
        panel({ title: 'Results', actions: [downloadButton('CSV', () => csv, 'file-types.csv', 'text/csv')] }, table(['File', 'Detected type', 'MIME', 'Expected extension', 'Name OK?'], nodes as any)),
      ),
    };
  },
});

export default {
  'file-inspector': inspector,
  'file-type-detector': detector,
} satisfies Record<string, ToolMount>;
