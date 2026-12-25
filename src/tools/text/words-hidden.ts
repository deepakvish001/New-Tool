/** Hide a message inside ordinary text with zero-width characters, with optional AES-GCM encryption. */
import { h, stack, panel, row, field, input, textarea, tabs, notice, statGrid, button, copyButton, downloadButton, setChildren, debounce, fmt, readText, pickFiles } from '../../lib/ui';
import type { ToolMount } from '../types';

const Z = ['\u200b', '\u200c', '\u200d', '\u2060'];
const RUN = /[\u200b\u200c\u200d\u2060]{24,}/g;
const MAGIC = [0x54, 0x7a]; // "Tz"
const ITER = 200_000;

function crc16(b: Uint8Array): number {
  let c = 0xffff;
  for (const x of b) {
    c ^= x << 8;
    for (let i = 0; i < 8; i++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff;
  }
  return c;
}
const toZw = (b: Uint8Array) => {
  let s = '';
  for (const x of b) s += Z[x >> 6] + Z[(x >> 4) & 3] + Z[(x >> 2) & 3] + Z[x & 3];
  return s;
};
async function keyFrom(pass: string, salt: Uint8Array): Promise<CryptoKey> {
  if (!crypto.subtle) throw new Error('Encryption needs a secure (https) page.');
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations: ITER }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
/** Layout: magic(2) flags(1) length(4) crc16(2) payload. Encrypted payload: salt(16) iv(12) ciphertext. */
async function pack(msg: string, pass: string): Promise<string> {
  let data = new Uint8Array(new TextEncoder().encode(msg));
  if (pass) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFrom(pass, salt), data));
    data = new Uint8Array(28 + ct.length);
    data.set(salt);
    data.set(iv, 16);
    data.set(ct, 28);
  }
  const out = new Uint8Array(9 + data.length);
  const c = crc16(data);
  out.set([...MAGIC, pass ? 1 : 0, data.length >>> 24, (data.length >>> 16) & 255, (data.length >>> 8) & 255, data.length & 255, c >> 8, c & 255]);
  out.set(data, 9);
  return toZw(out);
}
interface Found { encrypted: boolean; data: Uint8Array; ok: boolean }
function find(text: string): Found | null {
  for (const m of text.matchAll(RUN)) {
    const s = [...m[0]].map((c) => Z.indexOf(c));
    const bytes = new Uint8Array(Math.floor(s.length / 4));
    for (let off = 0; off + 36 <= s.length; off++) {
      const at = (i: number) => (s[off + i * 4] << 6) | (s[off + i * 4 + 1] << 4) | (s[off + i * 4 + 2] << 2) | s[off + i * 4 + 3];
      if (at(0) !== MAGIC[0] || at(1) !== MAGIC[1]) continue;
      const n = Math.floor((s.length - off) / 4);
      for (let i = 0; i < n; i++) bytes[i] = at(i);
      const len = ((bytes[3] << 24) | (bytes[4] << 16) | (bytes[5] << 8) | bytes[6]) >>> 0;
      const data = bytes.slice(9, 9 + Math.min(len, n - 9));
      return { encrypted: bytes[2] === 1, data, ok: data.length === len && crc16(data) === ((bytes[7] << 8) | bytes[8]) };
    }
  }
  return null;
}
async function reveal(f: Found, pass: string): Promise<string> {
  if (!f.ok) throw new Error('A hidden message was found, but part of it is missing or changed. The app it was sent through probably removed some characters.');
  let d = f.data;
  if (f.encrypted) {
    if (!pass) throw new Error('This hidden message is protected. Enter the password.');
    try {
      d = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(16, 28) }, await keyFrom(pass, d.slice(0, 16)), d.slice(28)));
    } catch {
      throw new Error('Wrong password.');
    }
  }
  return new TextDecoder().decode(d);
}

const mount: ToolMount = (root, ctx) => {
  const box = h('div', { class: 'tk-col' });
  let combined = '';
  const hideView = () => {
    const later = debounce(() => void run(), 200);
    const secret = textarea({ rows: 3, value: 'Meet me at 6 pm near the gate.', onInput: later });
    const cover = textarea({ rows: 4, value: 'Hope you have a lovely day! Do not forget to water the plants.', onInput: later });
    const pass = input({ type: 'password', placeholder: 'Leave empty for no password', onInput: later, attrs: { autocomplete: 'new-password' } });
    const out = textarea({ rows: 4, readonly: true });
    const msg = h('div');
    const stats = statGrid();
    let seq = 0;
    async function run() {
      const my = ++seq;
      try {
        if (!secret.value) throw new Error('Type a secret message.');
        if (!cover.value.trim()) throw new Error('Type a cover text. The secret is hidden inside it.');
        const z = await pack(secret.value, pass.value);
        if (my !== seq) return;
        // Insert after the first word so that trimming the text does not cut the message off.
        const c = cover.value;
        const m = /^\s*\S+/.exec(c)!;
        const g = [...m[0]];
        const cut = /[\p{Extended_Pictographic}\p{M}\u200d]/u.test(m[0]) || g.length < 2 ? m[0].length : g.slice(0, -1).join('').length;
        combined = c.slice(0, cut) + z + c.slice(cut);
        out.value = combined;
        setChildren(msg);
        stats.update([{ label: 'You see', value: `${fmt([...c].length)} characters` }, { label: 'Really contains', value: `${fmt([...combined].length)} characters` }, { label: 'Protection', value: pass.value ? 'AES-256 encrypted' : 'Hidden only' }]);
      } catch (e: any) {
        if (my !== seq) return;
        combined = '';
        out.value = '';
        stats.update([]);
        setChildren(msg, notice(e?.message ?? String(e), 'warn'));
      }
    }
    void run();
    return [
      h('div', { class: 'tk-grid-2' }, panel('Secret message', secret, field('Password (optional)', pass)), panel('Cover text everyone can see', cover)),
      panel({ title: 'Text to share', actions: [copyButton(() => combined), downloadButton('Download', () => combined, 'message.txt')] }, out, msg, stats),
      notice('Without a password, anyone who knows this method can read the message. Some apps and websites strip zero-width characters, so test with your app first.', 'info'),
    ];
  };
  const readView = () => {
    const later = debounce(() => void run(), 200);
    const inp = textarea({ rows: 6, value: combined, placeholder: 'Paste the text you received', onInput: later });
    const pass = input({ type: 'password', placeholder: 'Only if one was used', onInput: later, attrs: { autocomplete: 'off' } });
    const res = h('div', { class: 'tk-col' });
    let seq = 0;
    async function run() {
      const my = ++seq;
      if (!inp.value) return setChildren(res, notice('Paste text to look for a hidden message.', 'info'));
      const f = find(inp.value);
      if (!f) return setChildren(res, notice('No message hidden with this tool was found in the text.', 'warn'));
      try {
        const t = await reveal(f, pass.value);
        if (my === seq) setChildren(res, notice('Hidden message found.', 'success'), textarea({ rows: 4, readonly: true, value: t }), row(copyButton(() => t)));
      } catch (e: any) {
        if (my === seq) setChildren(res, notice(e?.message ?? String(e), 'error'));
      }
    }
    void run();
    const open = button('Open', { size: 'sm', variant: 'ghost', icon: 'folder-open', onClick: async () => { const [f] = await pickFiles('.txt,text/*'); if (f) { inp.value = await readText(f); void run(); } } });
    return [panel({ title: 'Received text', actions: [open] }, inp, field('Password', pass)), panel('Secret message', res)];
  };
  const show = (id: string) => setChildren(box, id === 'hide' ? hideView() : readView());
  const t = tabs([{ id: 'hide', label: 'Hide a message' }, { id: 'read', label: 'Reveal a message' }], { value: ctx.handoff.length ? 'read' : 'hide', onChange: show });
  root.append(stack(t, box));
  if (ctx.handoff.length) readText(ctx.handoff.splice(0)[0]).then((s) => { combined = s; show('read'); });
  else show('hide');
};
export default mount;
