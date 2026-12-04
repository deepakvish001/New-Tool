import { fileTool } from '../../lib/factories';
import { h, kv, badge, input, formatBytes } from '../../lib/ui';
import { md5 } from '@noble/hashes/legacy.js';

const hex = (buf: ArrayBuffer | Uint8Array) =>
  [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

export default fileTool({
  accept: '*',
  multiple: true,
  auto: true,
  label: 'Drop files to hash',
  options: [{ key: 'expected', label: 'Compare with expected hash (optional)', type: 'text', placeholder: 'Paste a checksum to verify', width: 'full', mono: true }],
  run: async (files, o, api) => {
    const blocks: HTMLElement[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      api.progress(i / files.length, `Hashing ${f.name}…`);
      const buf = await f.arrayBuffer();
      const [s1, s256, s512] = await Promise.all(
        ['SHA-1', 'SHA-256', 'SHA-512'].map((a) => crypto.subtle.digest(a, buf)),
      );
      const hashes: [string, string][] = [
        ['MD5', hex(md5(new Uint8Array(buf)))],
        ['SHA-1', hex(s1)],
        ['SHA-256', hex(s256)],
        ['SHA-512', hex(s512)],
      ];
      const exp = String(o.expected || '').trim().toLowerCase();
      const match = exp ? hashes.find(([, v]) => v === exp) : null;
      blocks.push(
        h('div', { class: 'tk-panel' },
          h('div', { class: 'tk-panel-title' }, `${f.name} · ${formatBytes(f.size)}`, exp ? badge(match ? `Matches ${match[0]}` : 'No match', match ? 'ok' : 'bad') : null),
          kv(hashes.map(([k, v]) => [k, input({ value: v, readonly: true, mono: true })])),
        ),
      );
    }
    return { element: h('div', { class: 'tk-col' }, blocks) };
  },
});
