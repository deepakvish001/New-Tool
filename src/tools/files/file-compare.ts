import type { ToolMount } from '../types';
import { h, stack, panel, dropzone, setChildren, notice, statGrid, table, formatBytes, progressBar, button, busy, kv, input } from '../../lib/ui';
import { sha256 } from '@noble/hashes/sha2.js';
import { hex } from './_hash';

const CH = 4 * 1024 * 1024;

function dumpRow(b: Uint8Array, start: number, diffs: Set<number>): HTMLElement {
  return h(
    'div',
    { style: 'font-family:var(--mono);font-size:12.5px;white-space:pre;display:flex;gap:2px;flex-wrap:wrap' },
    Array.from(b, (x, i) =>
      h('span', { style: `padding:1px 3px;border-radius:3px;${diffs.has(start + i) ? 'background:var(--danger-soft);color:var(--danger);font-weight:700' : 'color:var(--text-2)'}` }, x.toString(16).padStart(2, '0').toUpperCase()),
    ),
  );
}

const mount: ToolMount = (root, ctx) => {
  const files: (File | null)[] = [null, null];
  const labels = [h('div', { class: 'tk-hint' }, 'No file yet'), h('div', { class: 'tk-hint' }, 'No file yet')];
  const out = h('div', { class: 'tk-col' });
  const prog = progressBar();
  prog.hidden = true;
  const mk = (i: number) =>
    dropzone({
      accept: '*',
      ctx: i === 0 ? ctx : undefined,
      multiple: i === 0,
      compact: true,
      label: i === 0 ? 'File A (original)' : 'File B (to compare)',
      onFiles: (f) => {
        files[i] = f[0];
        if (i === 0 && f[1]) files[1] = f[1];
        files.forEach((x, k) => (labels[k].textContent = x ? `${x.name} · ${formatBytes(x.size)}` : 'No file yet'));
        if (files[0] && files[1]) void busy(cmpBtn, compare, 'Comparing…');
      },
    });
  const cmpBtn = button('Compare', { variant: 'primary', icon: 'arrow-left-right', onClick: () => busy(cmpBtn, compare, 'Comparing…') });

  async function compare() {
    const [a, b] = files;
    if (!a || !b) return setChildren(out, notice('Choose two files.', 'info'));
    prog.hidden = false;
    prog.set(0);
    const ha = sha256.create();
    const hb = sha256.create();
    const common = Math.min(a.size, b.size);
    const maxLen = Math.max(a.size, b.size);
    let diffCount = 0;
    let first = -1;
    const ranges: [number, number][] = [];
    try {
      for (let off = 0; off < maxLen; off += CH) {
        if (ctx.signal.aborted) return;
        const [ba, bb] = await Promise.all([a.slice(off, off + CH).arrayBuffer(), b.slice(off, off + CH).arrayBuffer()]);
        const ua = new Uint8Array(ba);
        const ub = new Uint8Array(bb);
        ha.update(ua);
        hb.update(ub);
        const n = Math.min(ua.length, ub.length);
        for (let i = 0; i < n; i++) {
          if (ua[i] !== ub[i]) {
            const p = off + i;
            diffCount++;
            if (first < 0) first = p;
            const last = ranges[ranges.length - 1];
            if (last && last[1] === p) last[1] = p + 1;
            else if (ranges.length < 1000) ranges.push([p, p + 1]);
          }
        }
        prog.set(Math.min(1, (off + CH) / maxLen));
      }
    } finally {
      prog.hidden = true;
    }
    const hashA = hex(ha.digest());
    const hashB = hex(hb.digest());
    const identical = a.size === b.size && diffCount === 0;
    if (first < 0 && a.size !== b.size) first = common;
    const parts: HTMLElement[] = [
      identical
        ? notice('The files are identical: every byte matches.', 'success')
        : notice(`The files are different. First difference at byte ${first.toLocaleString('en-US')} (0x${first.toString(16).toUpperCase()}).`, 'warn'),
      statGrid([
        { label: 'Result', value: identical ? 'Identical' : 'Different', big: true },
        { label: 'Differing bytes', value: diffCount.toLocaleString('en-US'), hint: a.size !== b.size ? `in the first ${formatBytes(common)}` : undefined },
        { label: 'Size difference', value: a.size === b.size ? 'same size' : `${b.size > a.size ? '+' : '−'}${formatBytes(Math.abs(b.size - a.size))}` },
        { label: 'Similarity', value: maxLen ? `${(((common - diffCount) / maxLen) * 100).toFixed(2)}%` : '100%', hint: 'same bytes at the same positions' },
      ]),
      panel(
        'Files',
        kv([
          ['A', `${a.name} — ${a.size.toLocaleString('en-US')} bytes`],
          ['B', `${b.name} — ${b.size.toLocaleString('en-US')} bytes`],
          ['SHA-256 of A', input({ value: hashA, readonly: true, mono: true })],
          ['SHA-256 of B', input({ value: hashB, readonly: true, mono: true })],
        ]),
      ),
    ];
    if (!identical && first >= 0) {
      const s = Math.max(0, first - 16);
      const [ca, cb] = await Promise.all([a.slice(s, s + 48).arrayBuffer(), b.slice(s, s + 48).arrayBuffer()]);
      const ua = new Uint8Array(ca);
      const ub = new Uint8Array(cb);
      const d = new Set<number>();
      for (let i = 0; i < Math.max(ua.length, ub.length); i++) if (ua[i] !== ub[i]) d.add(s + i);
      parts.push(
        panel(
          `Bytes around the first difference (from offset 0x${s.toString(16).toUpperCase()})`,
          h('div', { class: 'tk-col', style: 'gap:6px' }, h('strong', null, 'A'), dumpRow(ua, s, d), h('strong', null, 'B'), dumpRow(ub, s, d)),
        ),
      );
      if (ranges.length)
        parts.push(
          panel(
            `Differences (${ranges.length >= 1000 ? 'first 1,000 ranges' : `${ranges.length} range${ranges.length > 1 ? 's' : ''}`})`,
            table(['From offset', 'To offset', 'Length'], ranges.slice(0, 500).map(([x, y]) => [`0x${x.toString(16).toUpperCase()} (${x})`, `0x${(y - 1).toString(16).toUpperCase()} (${y - 1})`, y - x])),
          ),
        );
    }
    setChildren(out, ...parts);
  }

  root.append(
    stack(
      h('div', { class: 'tk-grid-2' }, panel('File A', mk(0), labels[0]), panel('File B', mk(1), labels[1])),
      h('div', { class: 'tk-row' }, cmpBtn),
      prog,
      out,
      notice('Files are compared byte by byte in your browser, in chunks, so very large files work too. Nothing is uploaded.', 'info'),
    ),
  );
};

export default mount;
