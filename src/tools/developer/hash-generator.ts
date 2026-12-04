// Hash generator: MD5, SHA-1, SHA-2, SHA-3, Keccak, RIPEMD-160, BLAKE2/3, CRC32 and HMAC for text or files.
import type { ToolMount } from '../types';
import {
  h,
  stack,
  panel,
  textarea,
  segmented,
  checkbox,
  input,
  select,
  button,
  dropzone,
  notice,
  setChildren,
  formatBytes,
  progressBar,
  debounce,
  field,
  copyText,
  toast,
  badge,
  downloadButton,
} from '../../lib/ui';
import { md5, sha1, ripemd160 } from '@noble/hashes/legacy.js';
import { sha224, sha256, sha384, sha512, sha512_256 } from '@noble/hashes/sha2.js';
import { sha3_224, sha3_256, sha3_384, sha3_512, keccak_256 } from '@noble/hashes/sha3.js';
import { blake2b, blake2s } from '@noble/hashes/blake2.js';
import { blake3 } from '@noble/hashes/blake3.js';
import { hmac } from '@noble/hashes/hmac.js';
import { utf8, toHex, fromHex, base64ToBytes, bytesToBase64, ensureStyles, injectStyle } from './_dev';

interface Incremental {
  update(b: Uint8Array): void;
  digest(): Uint8Array;
}
interface Algo {
  id: string;
  name: string;
  group: string;
  hash?: any; // noble CHash
  hmac: boolean;
  common?: boolean;
  make?: () => Incremental;
}

// CRC32 (IEEE 802.3)
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(): Incremental {
  let c = 0xffffffff;
  return {
    update(b) {
      for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]) & 0xff] ^ (c >>> 8);
    },
    digest() {
      const v = (c ^ 0xffffffff) >>> 0;
      return new Uint8Array([v >>> 24, (v >>> 16) & 255, (v >>> 8) & 255, v & 255]);
    },
  };
}

const ALGOS: Algo[] = [
  { id: 'md5', name: 'MD5', group: 'Legacy', hash: md5, hmac: true, common: true },
  { id: 'sha1', name: 'SHA-1', group: 'Legacy', hash: sha1, hmac: true, common: true },
  { id: 'sha224', name: 'SHA-224', group: 'SHA-2', hash: sha224, hmac: true },
  { id: 'sha256', name: 'SHA-256', group: 'SHA-2', hash: sha256, hmac: true, common: true },
  { id: 'sha384', name: 'SHA-384', group: 'SHA-2', hash: sha384, hmac: true, common: true },
  { id: 'sha512', name: 'SHA-512', group: 'SHA-2', hash: sha512, hmac: true, common: true },
  { id: 'sha512_256', name: 'SHA-512/256', group: 'SHA-2', hash: sha512_256, hmac: true },
  { id: 'sha3_224', name: 'SHA3-224', group: 'SHA-3', hash: sha3_224, hmac: true },
  { id: 'sha3_256', name: 'SHA3-256', group: 'SHA-3', hash: sha3_256, hmac: true, common: true },
  { id: 'sha3_384', name: 'SHA3-384', group: 'SHA-3', hash: sha3_384, hmac: true },
  { id: 'sha3_512', name: 'SHA3-512', group: 'SHA-3', hash: sha3_512, hmac: true, common: true },
  { id: 'keccak256', name: 'Keccak-256 (Ethereum)', group: 'SHA-3', hash: keccak_256, hmac: true },
  { id: 'ripemd160', name: 'RIPEMD-160', group: 'Other', hash: ripemd160, hmac: true, common: true },
  { id: 'blake2b', name: 'BLAKE2b-512', group: 'Other', hash: blake2b, hmac: true },
  { id: 'blake2s', name: 'BLAKE2s-256', group: 'Other', hash: blake2s, hmac: true },
  { id: 'blake3', name: 'BLAKE3-256', group: 'Other', hash: blake3, hmac: false },
  { id: 'crc32', name: 'CRC32', group: 'Checksum', hmac: false, make: crc32, common: true },
];

function creator(a: Algo, key: Uint8Array | null): (() => Incremental) | null {
  if (key) {
    if (!a.hmac) return null;
    return () => hmac.create(a.hash, key) as unknown as Incremental;
  }
  if (a.make) return a.make;
  return () => a.hash.create() as Incremental;
}

const mount: ToolMount = (root, ctx) => {
  ensureStyles();
  injectStyle(
    'dv-hash',
    `.dv-hash-row{display:grid;grid-template-columns:170px 1fr auto;gap:10px;align-items:center;padding:7px 0;border-bottom:1px solid var(--border)}
.dv-hash-row:last-child{border-bottom:0}
.dv-hash-row .n{font-weight:600;font-size:13.5px}
.dv-hash-row .n small{display:block;font-weight:400;color:var(--text-3);font-size:11.5px}
.dv-hash-row .v{font-family:var(--mono);font-size:12.5px;word-break:break-all;color:var(--text);min-width:0}
.dv-hash-row.match{background:var(--success-soft);border-radius:8px;padding-left:8px;padding-right:8px}
.dv-hash-row.match .n{color:var(--success)}
@media (max-width:640px){.dv-hash-row{grid-template-columns:1fr auto}.dv-hash-row .v{grid-column:1/-1;grid-row:2}}`,
  );

  const source = segmented(
    [
      { value: 'text', label: 'Text' },
      { value: 'file', label: 'File' },
    ],
    { value: 'text', onChange: () => sync() },
  );
  const textIn = textarea({ rows: 7, placeholder: 'Type or paste text to hash', value: 'abc' });
  const inEnc = select(
    [
      { value: 'utf8', label: 'UTF-8 text' },
      { value: 'hex', label: 'Hex bytes' },
      { value: 'base64', label: 'Base64 bytes' },
    ],
    { value: 'utf8', onChange: () => run() },
  );
  const outFmt = select(
    [
      { value: 'hex', label: 'Hex (lowercase)' },
      { value: 'HEX', label: 'HEX (uppercase)' },
      { value: 'base64', label: 'Base64' },
    ],
    { value: 'hex', onChange: () => run() },
  );
  const showAll = checkbox('Show all algorithms', { checked: true, onChange: () => run() });
  const useHmac = checkbox('HMAC (keyed hash)', { onChange: () => sync() });
  const keyIn = input({ placeholder: 'Secret key', mono: true, onInput: () => run() });
  const keyEnc = select(
    [
      { value: 'utf8', label: 'UTF-8' },
      { value: 'hex', label: 'Hex' },
      { value: 'base64', label: 'Base64' },
    ],
    { value: 'utf8', onChange: () => run() },
  );
  const keyRow = h('div', { class: 'tk-options' }, field('HMAC key', keyIn, undefined, 'w-lg'), field('Key encoding', keyEnc));
  inEnc.style.width = 'auto';
  outFmt.style.width = 'auto';
  keyEnc.style.width = 'auto';
  const verifyIn = input({ placeholder: 'Paste an expected hash to compare (hex or Base64)', mono: true, onInput: () => markMatches() });
  const verifyMsg = h('div');
  const rowsBox = h('div');
  const err = h('div');
  const prog = progressBar();
  const progWrap = h('div', { class: 'tk-col', style: 'gap:6px' }, prog, h('div', { class: 'tk-hint' }, 'Hashing…'));
  progWrap.hidden = true;
  let file: File | null = null;
  const fileInfo = h('div', { class: 'tk-hint' });
  const drop = dropzone({
    accept: '*',
    ctx,
    label: 'Drop a file to hash, or click to choose',
    hint: 'Any size · Read in chunks locally · Never uploaded',
    onFiles: ([f]) => {
      file = f;
      source.value = 'file';
      sync();
    },
  });
  let results: { a: Algo; value: string | null }[] = [];

  function bytesFrom(s: string, encName: string): Uint8Array {
    if (encName === 'hex') return fromHex(s);
    if (encName === 'base64') return base64ToBytes(s);
    return utf8(s);
  }
  function fmtOut(b: Uint8Array) {
    const f = outFmt.value;
    return f === 'base64' ? bytesToBase64(b) : f === 'HEX' ? toHex(b).toUpperCase() : toHex(b);
  }

  let seq = 0;
  async function run() {
    const my = ++seq;
    setChildren(err);
    let key: Uint8Array | null = null;
    if (useHmac.input.checked) {
      try {
        key = bytesFrom(keyIn.value, keyEnc.value);
      } catch (e: any) {
        setChildren(err, notice('Key: ' + e.message, 'error'));
        return;
      }
    }
    const algos = ALGOS.filter((a) => showAll.input.checked || a.common);
    const makers = algos.map((a) => ({ a, make: creator(a, key) }));
    if (source.value === 'text') {
      let data: Uint8Array;
      try {
        data = bytesFrom(textIn.value, inEnc.value);
      } catch (e: any) {
        setChildren(err, notice(e.message, 'error'));
        setChildren(rowsBox);
        return;
      }
      results = makers.map(({ a, make }) => {
        if (!make) return { a, value: null };
        const inst = make();
        inst.update(data);
        return { a, value: fmtOut(inst.digest()) };
      });
      fileInfo.textContent = `${data.length.toLocaleString('en-US')} bytes hashed`;
      renderRows();
      return;
    }
    if (!file) {
      setChildren(rowsBox, h('div', { class: 'tk-hint' }, 'Choose a file to see its hashes.'));
      return;
    }
    const f = file;
    const insts = makers.map(({ a, make }) => ({ a, inst: make ? make() : null }));
    progWrap.hidden = false;
    const CHUNK = 4 * 1024 * 1024;
    try {
      for (let off = 0; off < f.size || off === 0; off += CHUNK) {
        if (my !== seq || ctx.signal.aborted) return;
        const buf = new Uint8Array(await f.slice(off, off + CHUNK).arrayBuffer());
        for (const x of insts) x.inst?.update(buf);
        prog.set(f.size ? Math.min(1, (off + CHUNK) / f.size) : 1);
        if (f.size === 0) break;
        await new Promise((r) => setTimeout(r, 0));
      }
    } catch (e: any) {
      setChildren(err, notice('Could not read the file: ' + (e?.message ?? e), 'error'));
      progWrap.hidden = true;
      return;
    }
    if (my !== seq) return;
    progWrap.hidden = true;
    results = insts.map(({ a, inst }) => ({ a, value: inst ? fmtOut(inst.digest()) : null }));
    fileInfo.textContent = `${f.name} · ${formatBytes(f.size)}`;
    renderRows();
  }

  function renderRows() {
    let group = '';
    const nodes: HTMLElement[] = [];
    for (const r of results) {
      if (r.a.group !== group) {
        group = r.a.group;
        nodes.push(h('div', { class: 'dv-section-title', style: 'margin-top:10px' }, group));
      }
      const name = useHmac.input.checked && r.value ? `HMAC-${r.a.name}` : r.a.name;
      nodes.push(
        h(
          'div',
          { class: 'dv-hash-row', dataset: { v: r.value ?? '' } },
          h('div', { class: 'n' }, name, r.value ? h('small', null, `${r.value.length} chars`) : null),
          h('div', { class: 'v' }, r.value ?? h('span', { class: 'dv-muted' }, 'Not available with HMAC')),
          r.value
            ? button('', {
                size: 'sm',
                variant: 'ghost',
                icon: 'copy',
                title: `Copy ${name}`,
                onClick: async () => {
                  await copyText(r.value!);
                  toast(`${name} copied`);
                },
              })
            : h('span'),
        ),
      );
    }
    setChildren(rowsBox, nodes);
    markMatches();
  }

  function markMatches() {
    const want = verifyIn.value.trim().replace(/\s+/g, '');
    let hit = '';
    rowsBox.querySelectorAll<HTMLElement>('.dv-hash-row').forEach((row) => {
      const v = row.dataset.v ?? '';
      const m = !!want && !!v && (v.toLowerCase() === want.toLowerCase() || v === want);
      row.classList.toggle('match', m);
      if (m) hit = row.querySelector('.n')!.childNodes[0].textContent ?? '';
    });
    setChildren(verifyMsg, want ? (hit ? badge(`Match: ${hit}`, 'ok') : badge('No algorithm matches this hash', 'bad')) : null);
  }

  function sync() {
    const isText = source.value === 'text';
    textBox.hidden = !isText;
    fileBox.hidden = isText;
    keyRow.hidden = !useHmac.input.checked;
    run();
  }

  textIn.addEventListener('input', debounce(() => run(), 120));
  const textBox = h('div', { class: 'tk-col' }, textIn, h('div', { class: 'dv-flex' }, h('span', { class: 'tk-hint' }, 'Input is'), inEnc));
  const fileBox = h('div', { class: 'tk-col' }, drop);
  const copyAll = () =>
    results
      .filter((r) => r.value)
      .map((r) => `${(useHmac.input.checked ? 'HMAC-' : '') + r.a.name}: ${r.value}`)
      .join('\n');

  root.append(
    stack(
      panel(
        { title: 'Input', actions: [source] },
        textBox,
        fileBox,
        h('div', { class: 'dv-flex', style: 'margin-top:12px;gap:18px' }, useHmac, showAll, h('span', { class: 'dv-flex' }, h('span', { class: 'tk-hint' }, 'Output'), outFmt)),
        h('div', { style: 'margin-top:10px' }, keyRow),
      ),
      err,
      panel(
        {
          title: 'Hashes',
          actions: [
            button('Copy all', { size: 'sm', icon: 'copy', onClick: async () => { await copyText(copyAll()); toast('All hashes copied'); } }),
            downloadButton('Download', copyAll, 'hashes.txt'),
          ],
        },
        h('div', { class: 'dv-flex', style: 'margin-bottom:6px' }, fileInfo),
        progWrap,
        rowsBox,
      ),
      panel('Verify a checksum', verifyIn, h('div', { style: 'margin-top:8px' }, verifyMsg)),
    ),
  );
  sync();
};

export default mount;
