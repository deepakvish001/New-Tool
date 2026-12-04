import type { ToolMount } from '../types';
import { h, stack, panel, setChildren, notice, button, busy, textarea, copyButton, downloadButton, kv, field, input, select, badge } from '../../lib/ui';
import { pem, toBase64, fromBase64, toHex, enc, randomBytes } from './_crypto';

// ---------------------------------------------------------------------------
// DER helpers (just enough to unwrap PKCS#8 / SPKI)
// ---------------------------------------------------------------------------
function tlv(b: Uint8Array, off: number) {
  const tag = b[off];
  let len = b[off + 1];
  let p = off + 2;
  if (len & 0x80) {
    const n = len & 0x7f;
    len = 0;
    for (let i = 0; i < n; i++) len = len * 256 + b[p++];
  }
  return { tag, start: p, end: p + len };
}
function children(b: Uint8Array, start: number, end: number) {
  const out: ReturnType<typeof tlv>[] = [];
  let p = start;
  while (p < end) {
    const t = tlv(b, p);
    out.push(t);
    p = t.end;
  }
  return out;
}
/** PKCS#8 PrivateKeyInfo → inner private key (PKCS#1 RSAPrivateKey for RSA). */
export function pkcs8Inner(der: Uint8Array): Uint8Array {
  const outer = tlv(der, 0);
  const kids = children(der, outer.start, outer.end);
  const oct = kids.find((k) => k.tag === 0x04)!;
  return der.slice(oct.start, oct.end);
}
/** SPKI → inner public key bytes (PKCS#1 RSAPublicKey for RSA). */
export function spkiInner(der: Uint8Array): Uint8Array {
  const outer = tlv(der, 0);
  const kids = children(der, outer.start, outer.end);
  const bit = kids.find((k) => k.tag === 0x03)!;
  return der.slice(bit.start + 1, bit.end);
}

const b64u = (s: string) => fromBase64(s);
async function fingerprint(spki: ArrayBuffer) {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', spki));
  return toHex(d).match(/../g)!.join(':');
}

// ---------------------------------------------------------------------------
// SSH wire format
// ---------------------------------------------------------------------------
class Wire {
  parts: Uint8Array[] = [];
  u32(n: number) {
    const b = new Uint8Array(4);
    new DataView(b.buffer).setUint32(0, n);
    this.parts.push(b);
    return this;
  }
  raw(b: Uint8Array) {
    this.parts.push(b);
    return this;
  }
  str(s: string | Uint8Array) {
    const b = typeof s === 'string' ? enc.encode(s) : s;
    return this.u32(b.length).raw(b);
  }
  mpint(b: Uint8Array) {
    let i = 0;
    while (i < b.length - 1 && b[i] === 0) i++;
    let v = b.slice(i);
    if (v.length === 1 && v[0] === 0) v = new Uint8Array(0);
    else if (v[0] & 0x80) {
      const t = new Uint8Array(v.length + 1);
      t.set(v, 1);
      v = t;
    }
    return this.str(v);
  }
  bytes() {
    const len = this.parts.reduce((s, p) => s + p.length, 0);
    const out = new Uint8Array(len);
    let o = 0;
    for (const p of this.parts) {
      out.set(p, o);
      o += p.length;
    }
    return out;
  }
}

function opensshPrivate(pubBlob: Uint8Array, keyFields: (w: Wire) => void, comment: string): string {
  const check = crypto.getRandomValues(new Uint32Array(1))[0];
  const priv = new Wire().u32(check).u32(check);
  keyFields(priv);
  priv.str(comment);
  let pad = 1;
  while (priv.bytes().length % 8) priv.raw(new Uint8Array([pad++]));
  const body = new Wire().raw(enc.encode('openssh-key-v1\0')).str('none').str('none').str('').u32(1).str(pubBlob).str(priv.bytes()).bytes();
  const b64 = toBase64(body);
  return `-----BEGIN OPENSSH PRIVATE KEY-----\n${b64.match(/.{1,70}/g)!.join('\n')}\n-----END OPENSSH PRIVATE KEY-----\n`;
}

async function sshFingerprint(blob: Uint8Array) {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', blob as BufferSource));
  return 'SHA256:' + toBase64(d, false, false);
}

// ---------------------------------------------------------------------------
// Generation
// ---------------------------------------------------------------------------
type Alg = 'Ed25519' | 'X25519' | 'P-256' | 'P-384' | 'P-521' | 'RSA-2048' | 'RSA-3072' | 'RSA-4096';

async function generate(alg: Alg): Promise<CryptoKeyPair> {
  try {
    if (alg === 'Ed25519') return (await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify'])) as CryptoKeyPair;
    if (alg === 'X25519') return (await crypto.subtle.generateKey({ name: 'X25519' }, true, ['deriveBits'])) as CryptoKeyPair;
    if (alg.startsWith('P-')) return crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: alg }, true, ['sign', 'verify']);
    const bits = Number(alg.split('-')[1]);
    return crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: bits, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  } catch (e: any) {
    if (alg === 'Ed25519' || alg === 'X25519') throw new Error(`${alg} is not supported by this browser's Web Crypto. Update your browser (Chrome 137+, Firefox 129+, Safari 17+) or choose ECDSA/RSA.`);
    throw e;
  }
}

async function selfTest(alg: Alg, kp: CryptoKeyPair): Promise<boolean> {
  if (alg === 'X25519') {
    const other = (await crypto.subtle.generateKey({ name: 'X25519' }, true, ['deriveBits'])) as CryptoKeyPair;
    const a = await crypto.subtle.deriveBits({ name: 'X25519', public: other.publicKey }, kp.privateKey, 256);
    const b = await crypto.subtle.deriveBits({ name: 'X25519', public: kp.publicKey }, other.privateKey, 256);
    return toHex(a) === toHex(b);
  }
  const algo: any = alg === 'Ed25519' ? { name: 'Ed25519' } : alg.startsWith('P-') ? { name: 'ECDSA', hash: 'SHA-256' } : { name: 'RSASSA-PKCS1-v1_5' };
  const msg = randomBytes(32);
  const sig = await crypto.subtle.sign(algo, kp.privateKey, msg as BufferSource);
  return crypto.subtle.verify(algo, kp.publicKey, sig, msg as BufferSource);
}

function outBox(title: string, text: string, filename: string): HTMLElement {
  const ta = textarea({ rows: Math.min(14, text.split('\n').length + 1), readonly: true, mono: true, value: text });
  return panel({ title, actions: [copyButton(() => ta.value), downloadButton('Download', () => ta.value, filename, 'application/x-pem-file')] }, ta);
}

const LOCAL = 'Keys are generated in your browser with the Web Crypto API and never leave this page. Save the private key somewhere safe; reloading the page discards it.';

// ---------------------------------------------------------------------------
const keyPair: ToolMount = (root) => {
  const alg = select(
    [
      { value: 'Ed25519', label: 'Ed25519 (signatures, modern)' },
      { value: 'P-256', label: 'ECDSA P-256 (ES256)' },
      { value: 'P-384', label: 'ECDSA P-384 (ES384)' },
      { value: 'P-521', label: 'ECDSA P-521 (ES512)' },
      { value: 'X25519', label: 'X25519 (key agreement / ECDH)' },
      { value: 'RSA-2048', label: 'RSA 2048' },
      { value: 'RSA-3072', label: 'RSA 3072' },
      { value: 'RSA-4096', label: 'RSA 4096' },
    ],
    { value: 'Ed25519' },
  );
  const out = h('div', { class: 'tk-col' });
  const btn = button('Generate key pair', { variant: 'primary', icon: 'key-round', onClick: () => busy(btn, run, 'Generating…') });
  async function run() {
    try {
      const a = alg.value as Alg;
      const kp = await generate(a);
      const [pk8, spki, jwkPriv, jwkPub] = await Promise.all([
        crypto.subtle.exportKey('pkcs8', kp.privateKey),
        crypto.subtle.exportKey('spki', kp.publicKey),
        crypto.subtle.exportKey('jwk', kp.privateKey),
        crypto.subtle.exportKey('jwk', kp.publicKey),
      ]);
      const ok = await selfTest(a, kp);
      const base = a.toLowerCase().replace(/[^a-z0-9]+/g, '');
      setChildren(
        out,
        h('div', { class: 'tk-row' }, badge(ok ? 'Self-test passed (sign/verify or ECDH)' : 'Self-test failed', ok ? 'ok' : 'bad')),
        kv([
          ['Algorithm', a],
          ['Public key SHA-256 fingerprint', h('code', { class: 'tk-mono', style: 'font-size:.8rem' }, await fingerprint(spki))],
        ]),
        h('div', { class: 'tk-grid-2' }, outBox('Private key (PKCS#8 PEM)', pem('PRIVATE KEY', pk8), `${base}-private.pem`), outBox('Public key (SPKI PEM)', pem('PUBLIC KEY', spki), `${base}-public.pem`)),
        h('div', { class: 'tk-grid-2' }, outBox('Private key (JWK)', JSON.stringify(jwkPriv, null, 2), `${base}-private.jwk.json`), outBox('Public key (JWK)', JSON.stringify(jwkPub, null, 2), `${base}-public.jwk.json`)),
      );
    } catch (e: any) {
      setChildren(out, notice(e?.message ?? String(e), 'error'));
    }
  }
  root.append(stack(panel(null, h('div', { class: 'tk-options' }, field('Key type', alg), h('div', { class: 'tk-field', style: 'flex:0 0 auto' }, btn))), out, notice(LOCAL, 'info')));
  void run();
};

// ---------------------------------------------------------------------------
const sshKey: ToolMount = (root) => {
  const type = select(
    [
      { value: 'ed25519', label: 'Ed25519 (recommended)' },
      { value: 'ecdsa', label: 'ECDSA P-256 (ecdsa-sha2-nistp256)' },
      { value: 'rsa3072', label: 'RSA 3072' },
      { value: 'rsa4096', label: 'RSA 4096' },
    ],
    { value: 'ed25519' },
  );
  const comment = input({ value: 'me@laptop', placeholder: 'Comment (usually user@host)' });
  const out = h('div', { class: 'tk-col' });
  const btn = button('Generate SSH key', { variant: 'primary', icon: 'key-round', onClick: () => busy(btn, run, 'Generating…') });
  async function run() {
    try {
      const t = type.value;
      const cm = comment.value.trim();
      let pubBlob: Uint8Array;
      let privText: string;
      let kp: CryptoKeyPair;
      let keyName: string;
      if (t === 'ed25519') {
        kp = await generate('Ed25519');
        const jwk = await crypto.subtle.exportKey('jwk', kp.privateKey);
        const pub = b64u(jwk.x!);
        const seed = b64u(jwk.d!);
        pubBlob = new Wire().str('ssh-ed25519').str(pub).bytes();
        const full = new Uint8Array(64);
        full.set(seed, 0);
        full.set(pub, 32);
        privText = opensshPrivate(pubBlob, (w) => w.str('ssh-ed25519').str(pub).str(full), cm);
        keyName = 'id_ed25519';
      } else if (t === 'ecdsa') {
        kp = await generate('P-256');
        const jwk = await crypto.subtle.exportKey('jwk', kp.privateKey);
        const q = new Uint8Array(65);
        q[0] = 4;
        q.set(b64u(jwk.x!), 1);
        q.set(b64u(jwk.y!), 33);
        pubBlob = new Wire().str('ecdsa-sha2-nistp256').str('nistp256').str(q).bytes();
        privText = opensshPrivate(pubBlob, (w) => w.str('ecdsa-sha2-nistp256').str('nistp256').str(q).mpint(b64u(jwk.d!)), cm);
        keyName = 'id_ecdsa';
      } else {
        kp = await generate(t === 'rsa4096' ? 'RSA-4096' : 'RSA-3072');
        const jwk = await crypto.subtle.exportKey('jwk', kp.privateKey);
        const [n, e, d, p, q, qi] = [jwk.n!, jwk.e!, jwk.d!, jwk.p!, jwk.q!, jwk.qi!].map(b64u);
        pubBlob = new Wire().str('ssh-rsa').mpint(e).mpint(n).bytes();
        privText = opensshPrivate(pubBlob, (w) => w.str('ssh-rsa').mpint(n).mpint(e).mpint(d).mpint(qi).mpint(p).mpint(q), cm);
        keyName = 'id_rsa';
      }
      const typeName = t === 'ed25519' ? 'ssh-ed25519' : t === 'ecdsa' ? 'ecdsa-sha2-nistp256' : 'ssh-rsa';
      const pubLine = `${typeName} ${toBase64(pubBlob)}${cm ? ' ' + cm : ''}`;
      const pk8 = await crypto.subtle.exportKey('pkcs8', kp.privateKey);
      setChildren(
        out,
        kv([
          ['Type', typeName],
          ['Fingerprint', h('code', { class: 'tk-mono' }, await sshFingerprint(pubBlob))],
        ]),
        outBox(`Public key (${keyName}.pub) — paste into authorized_keys, GitHub, GitLab…`, pubLine + '\n', `${keyName}.pub`),
        outBox(`Private key (${keyName}) — OpenSSH format`, privText, keyName),
        h(
          'details',
          { class: 'tk-panel' },
          h('summary', { style: 'cursor:pointer;font-weight:650' }, 'Same private key as PKCS#8 PEM (for other tools)'),
          h('div', { style: 'margin-top:10px' }, outBox('PKCS#8 private key', pem('PRIVATE KEY', pk8), `${keyName}.pkcs8.pem`)),
        ),
        panel(
          'Next steps',
          h(
            'ol',
            { style: 'margin:0;padding-left:20px;line-height:1.7;color:var(--text-2);font-size:.9rem' },
            h('li', null, `Save both files into ~/.ssh/ as ${keyName} and ${keyName}.pub.`),
            h('li', null, h('code', null, `chmod 600 ~/.ssh/${keyName}`), ' (OpenSSH refuses private keys others can read).'),
            h('li', null, 'Add a passphrase (recommended): ', h('code', null, `ssh-keygen -p -f ~/.ssh/${keyName}`), '. The key is created without one.'),
            h('li', null, 'Copy the public key to a server: ', h('code', null, `ssh-copy-id -i ~/.ssh/${keyName}.pub user@host`), ' or paste it into your Git host’s SSH keys page.'),
          ),
        ),
      );
    } catch (e: any) {
      setChildren(out, notice(e?.message ?? String(e), 'error'));
    }
  }
  root.append(stack(panel(null, h('div', { class: 'tk-options' }, field('Key type', type), field('Comment', comment), h('div', { class: 'tk-field', style: 'flex:0 0 auto' }, btn))), out, notice(LOCAL + ' The OpenSSH private key is not passphrase-protected until you add one with ssh-keygen -p.', 'info')));
  void run();
};

// ---------------------------------------------------------------------------
const rsaKey: ToolMount = (root) => {
  const size = select(['2048', '3072', '4096'].map((s) => ({ value: s, label: `${s} bits` })), { value: '2048' });
  const fmt = select(
    [
      { value: 'pkcs8', label: 'PKCS#8 (BEGIN PRIVATE KEY)' },
      { value: 'pkcs1', label: 'PKCS#1 (BEGIN RSA PRIVATE KEY)' },
    ],
    { value: 'pkcs8' },
  );
  const out = h('div', { class: 'tk-col' });
  const btn = button('Generate RSA keys', { variant: 'primary', icon: 'key-round', onClick: () => busy(btn, run, 'Generating…') });
  async function run() {
    try {
      const bits = Number(size.value);
      const kp = await generate(`RSA-${bits}` as Alg);
      const [pk8, spki, jwk] = await Promise.all([crypto.subtle.exportKey('pkcs8', kp.privateKey), crypto.subtle.exportKey('spki', kp.publicKey), crypto.subtle.exportKey('jwk', kp.privateKey)]);
      const pkcs1 = fmt.value === 'pkcs1';
      const priv = pkcs1 ? pem('RSA PRIVATE KEY', pkcs8Inner(new Uint8Array(pk8))) : pem('PRIVATE KEY', pk8);
      const pub = pkcs1 ? pem('RSA PUBLIC KEY', spkiInner(new Uint8Array(spki))) : pem('PUBLIC KEY', spki);
      const ok = await selfTest(`RSA-${bits}` as Alg, kp);
      setChildren(
        out,
        h('div', { class: 'tk-row' }, badge(ok ? 'Sign/verify self-test passed' : 'Self-test failed', ok ? 'ok' : 'bad')),
        kv([
          ['Modulus', `${bits} bits`],
          ['Public exponent', '65537 (0x010001)'],
          ['Public key SHA-256 fingerprint', h('code', { class: 'tk-mono', style: 'font-size:.8rem' }, await fingerprint(spki))],
        ]),
        h('div', { class: 'tk-grid-2' }, outBox('Private key', priv, `rsa-${bits}-private.pem`), outBox('Public key', pub, `rsa-${bits}-public.pem`)),
        h('details', { class: 'tk-panel' }, h('summary', { style: 'cursor:pointer;font-weight:650' }, 'JWK format'), h('div', { style: 'margin-top:10px' }, outBox('Private key (JWK)', JSON.stringify({ ...jwk, alg: undefined, key_ops: undefined }, null, 2), `rsa-${bits}-private.jwk.json`))),
      );
    } catch (e: any) {
      setChildren(out, notice(e?.message ?? String(e), 'error'));
    }
  }
  root.append(stack(panel(null, h('div', { class: 'tk-options' }, field('Key size', size), field('Format', fmt), h('div', { class: 'tk-field', style: 'flex:0 0 auto' }, btn))), out, notice(LOCAL + ' 2048-bit keys are fine until about 2030; use 3072+ for long-term keys. 4096-bit generation can take a few seconds.', 'info')));
  void run();
};

export default {
  'key-pair-generator': keyPair,
  'ssh-key-generator': sshKey,
  'rsa-key-generator': rsaKey,
} satisfies Record<string, ToolMount>;
