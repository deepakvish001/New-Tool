// JWT decoder (with signature verification) and JWT generator / signer.
import { tools } from '../../lib/factories';
import type { ToolMount } from '../types';
import {
  h,
  stack,
  panel,
  textarea,
  input,
  select,
  checkbox,
  button,
  badge,
  notice,
  setChildren,
  copyButton,
  debounce,
  field,
  table,
  toast,
  busy,
  type Child,
} from '../../lib/ui';
import { utf8, utf8Decode, base64ToBytes, b64url, b64urlText, ensureStyles, relTime } from './_dev';
import {
  JWT_ALGS,
  isHmac,
  isSupportedAlg,
  importAsymmetricKey,
  hmacKey,
  signBytes,
  verifyBytes,
  generateKeyPair,
  type JwtAlg,
} from './_crypto';

const CLAIMS: Record<string, string> = {
  iss: 'Issuer: who created and signed the token',
  sub: 'Subject: who the token is about (usually a user ID)',
  aud: 'Audience: who the token is intended for',
  exp: 'Expiration time: the token must be rejected after this',
  nbf: 'Not before: the token must be rejected before this',
  iat: 'Issued at: when the token was created',
  jti: 'JWT ID: unique identifier (prevents replay)',
  name: 'Full name',
  given_name: 'Given name',
  family_name: 'Family name',
  email: 'Email address',
  email_verified: 'Whether the email was verified',
  scope: 'OAuth 2.0 scopes granted',
  scp: 'Scopes (Microsoft style)',
  azp: 'Authorized party (client the token was issued to)',
  client_id: 'OAuth client identifier',
  nonce: 'Value linking an ID token to the client session',
  auth_time: 'Time the user authenticated',
  sid: 'Session ID',
  roles: 'Roles granted to the subject',
  groups: 'Groups the subject belongs to',
  tid: 'Tenant ID',
  oid: 'Object ID (Microsoft Entra)',
  at_hash: 'Access token hash',
  c_hash: 'Code hash',
  acr: 'Authentication context class',
  amr: 'Authentication methods used',
  preferred_username: 'Preferred username',
  locale: 'Locale',
  picture: 'Profile picture URL',
};
const HEADER_FIELDS: Record<string, string> = {
  alg: 'Signing algorithm',
  typ: 'Token type',
  kid: 'Key ID: which key signed the token',
  cty: 'Content type',
  jku: 'URL of the JSON Web Key Set',
  x5u: 'URL of the X.509 certificate',
  x5t: 'X.509 certificate SHA-1 thumbprint',
  'x5t#S256': 'X.509 certificate SHA-256 thumbprint',
  crit: 'Critical extensions',
  enc: 'Content encryption algorithm (JWE)',
};
const TIME_CLAIMS = new Set(['exp', 'nbf', 'iat', 'auth_time', 'updated_at']);

interface Parsed {
  raw: string[];
  header: any;
  payload: any;
  payloadText: string;
  signature: Uint8Array;
  jwe: boolean;
}
function parseToken(t: string): Parsed {
  const tok = t.trim().replace(/^Bearer\s+/i, '').replace(/\s+/g, '');
  const parts = tok.split('.');
  if (parts.length === 5) {
    const header = JSON.parse(utf8Decode(base64ToBytes(parts[0])));
    return { raw: parts, header, payload: null, payloadText: '', signature: new Uint8Array(), jwe: true };
  }
  if (parts.length !== 3) throw new Error(`A JWT has 3 parts separated by dots; this has ${parts.length}.`);
  let header: any;
  try {
    header = JSON.parse(utf8Decode(base64ToBytes(parts[0])));
  } catch {
    throw new Error('The header (first part) is not valid Base64url-encoded JSON.');
  }
  let payloadText: string;
  try {
    payloadText = utf8Decode(base64ToBytes(parts[1]));
  } catch {
    throw new Error('The payload (second part) is not valid Base64url.');
  }
  let payload: any = null;
  try {
    payload = JSON.parse(payloadText);
  } catch {
    payload = null;
  }
  let signature: Uint8Array = new Uint8Array();
  try {
    signature = base64ToBytes(parts[2]);
  } catch {
    throw new Error('The signature (third part) is not valid Base64url.');
  }
  return { raw: parts, header, payload, payloadText, signature, jwe: false };
}

export function coloredToken(parts: string[]): HTMLElement {
  const cls = ['t1', 't2', 't3', 't3', 't3'];
  const nodes: Child[] = [];
  parts.forEach((p, i) => {
    if (i) nodes.push(h('span', { class: 'dot' }, '.'));
    nodes.push(h('span', { class: cls[i] }, p));
  });
  return h('div', { class: 'dv-token dv-box' }, nodes);
}

function fmtDate(sec: number) {
  const d = new Date(sec * 1000);
  if (!Number.isFinite(d.getTime())) return String(sec);
  return `${d.toISOString().replace('T', ' ').replace('.000Z', ' UTC')} · ${d.toLocaleString()} · ${relTime(d.getTime())}`;
}

function jsonBlock(obj: any): HTMLElement {
  return h('pre', { class: 'dv-pre dv-box', style: 'max-height:360px;overflow:auto' }, JSON.stringify(obj, null, 2));
}

async function hsSign(alg: JwtAlg, secret: Uint8Array, data: string) {
  const key = await hmacKey(alg, secret, 'sign');
  return b64url(await signBytes(alg, key, utf8(data)));
}

// ---------------------------------------------------------------------------
// Decoder
// ---------------------------------------------------------------------------
const decoder: ToolMount = (root) => {
  ensureStyles();
  const tokIn = textarea({ rows: 5, mono: true, placeholder: 'Paste a JWT (eyJhbGciOi…). "Bearer " prefixes are removed automatically.' });
  const colored = h('div');
  const status = h('div', { class: 'dv-flex' });
  const err = h('div');
  const headerBox = h('div');
  const payloadBox = h('div');
  const claimsBox = h('div');
  const verifyBox = h('div', { class: 'tk-col' });
  const verifyResult = h('div');
  const secretIn = input({ placeholder: 'Shared secret', mono: true, onInput: () => verifySoon() });
  const secretB64 = checkbox('Secret is Base64 encoded', { onChange: () => verifySoon() });
  const pubIn = textarea({ rows: 6, mono: true, placeholder: '-----BEGIN PUBLIC KEY-----\n…\n-----END PUBLIC KEY-----\n\nPEM public key, certificate or JWK' });
  pubIn.addEventListener('input', () => verifySoon());
  let current: Parsed | null = null;
  let parts: { header: string; payload: string } = { header: '', payload: '' };

  async function verify() {
    if (!current || current.jwe) return;
    const alg = String(current.header?.alg ?? '');
    if (alg === 'none') {
      setChildren(verifyResult, notice('This token is unsigned (alg "none"). Never accept such tokens in production.', 'warn'));
      return;
    }
    if (!isSupportedAlg(alg)) {
      setChildren(verifyResult, notice(`Verification of "${alg}" is not supported here.`, 'warn'));
      return;
    }
    const data = utf8(`${current.raw[0]}.${current.raw[1]}`);
    try {
      let key: CryptoKey;
      if (isHmac(alg)) {
        if (!secretIn.value) {
          setChildren(verifyResult, h('div', { class: 'tk-hint' }, 'Enter the secret to check the signature.'));
          return;
        }
        key = await hmacKey(alg, secretB64.input.checked ? base64ToBytes(secretIn.value) : utf8(secretIn.value), 'verify');
      } else {
        if (!pubIn.value.trim()) {
          setChildren(verifyResult, h('div', { class: 'tk-hint' }, 'Paste the public key to check the signature.'));
          return;
        }
        key = await importAsymmetricKey(alg, pubIn.value, 'verify');
      }
      const ok = await verifyBytes(alg, key, current.signature, data);
      setChildren(
        verifyResult,
        ok ? notice('Signature verified: the token was signed with this key and has not been modified.', 'success') : notice('Invalid signature: the key is wrong or the token was modified.', 'error'),
      );
    } catch (e: any) {
      setChildren(verifyResult, notice(e?.message ?? String(e), 'error'));
    }
  }
  const verifySoon = debounce(() => void verify(), 150);

  function render() {
    setChildren(err);
    const t = tokIn.value.trim();
    if (!t) {
      current = null;
      setChildren(colored);
      setChildren(status);
      setChildren(headerBox, h('div', { class: 'tk-hint' }, 'Paste a token to decode it.'));
      setChildren(payloadBox);
      setChildren(claimsBox);
      setChildren(verifyBox);
      return;
    }
    try {
      current = parseToken(t);
    } catch (e: any) {
      current = null;
      setChildren(err, notice(e.message, 'error'));
      setChildren(colored, coloredToken(t.split('.')));
      setChildren(status);
      setChildren(headerBox);
      setChildren(payloadBox);
      setChildren(claimsBox);
      setChildren(verifyBox);
      return;
    }
    const p = current;
    setChildren(colored, coloredToken(p.raw));
    parts = { header: JSON.stringify(p.header, null, 2), payload: p.payload ? JSON.stringify(p.payload, null, 2) : p.payloadText };
    setChildren(headerBox, jsonBlock(p.header));
    if (p.jwe) {
      setChildren(payloadBox, notice('This is an encrypted token (JWE). The payload cannot be read without the decryption key.', 'info'));
      setChildren(status, badge('JWE (encrypted)', 'warn'));
      setChildren(claimsBox);
      setChildren(verifyBox);
      return;
    }
    setChildren(payloadBox, p.payload ? jsonBlock(p.payload) : h('pre', { class: 'dv-pre dv-box' }, p.payloadText));

    // Status badges
    const now = Date.now() / 1000;
    const st: HTMLElement[] = [badge(`alg: ${p.header?.alg ?? '?'}`), p.header?.typ ? badge(`typ: ${p.header.typ}`) : null].filter(Boolean) as HTMLElement[];
    const pl = p.payload ?? {};
    if (typeof pl.exp === 'number') st.push(pl.exp < now ? badge(`Expired ${relTime(pl.exp * 1000)}`, 'bad') : badge(`Expires ${relTime(pl.exp * 1000)}`, 'ok'));
    else st.push(badge('No expiry (exp)', 'warn'));
    if (typeof pl.nbf === 'number' && pl.nbf > now) st.push(badge(`Not valid until ${relTime(pl.nbf * 1000)}`, 'warn'));
    setChildren(status, st);

    // Claims table
    const rows: (string | Node)[][] = [];
    for (const [k, v] of Object.entries(p.header ?? {})) rows.push([h('code', null, k), h('span', { class: 'dv-muted' }, 'header'), valueCell(k, v, false), HEADER_FIELDS[k] ?? '']);
    if (p.payload && typeof p.payload === 'object')
      for (const [k, v] of Object.entries(p.payload)) rows.push([h('code', null, k), h('span', { class: 'dv-muted' }, 'payload'), valueCell(k, v, true), CLAIMS[k] ?? '']);
    setChildren(claimsBox, table(['Claim', 'Part', 'Value', 'Meaning'], rows));

    // Verification inputs
    const alg = String(p.header?.alg ?? '');
    if (isHmac(alg)) setChildren(verifyBox, h('div', { class: 'tk-options' }, field(`${alg} secret`, secretIn, undefined, 'w-lg'), h('div', { class: 'tk-field is-check' }, secretB64)), verifyResult);
    else if (alg === 'none' || !isSupportedAlg(alg)) setChildren(verifyBox, verifyResult);
    else setChildren(verifyBox, field(`${alg} public key`, pubIn, 'PEM (SPKI, PKCS#1 or certificate) or JWK. A private key also works: its public half is used.'), verifyResult);
    void verify();
  }

  function valueCell(k: string, v: any, payload: boolean): Node {
    if (payload && TIME_CLAIMS.has(k) && typeof v === 'number')
      return h('div', null, h('code', null, String(v)), h('div', { class: 'tk-hint' }, fmtDate(v)));
    return h('code', { style: 'word-break:break-all' }, typeof v === 'string' ? v : JSON.stringify(v));
  }

  async function loadSample() {
    const now = Math.floor(Date.now() / 1000);
    const header = { alg: 'HS256', typ: 'JWT' };
    const payload = { sub: '1234567890', name: 'Jane Doe', email: 'jane@example.com', role: 'admin', iat: now, exp: now + 3600 };
    const si = `${b64urlText(JSON.stringify(header))}.${b64urlText(JSON.stringify(payload))}`;
    const secret = 'toolnest-demo-secret';
    tokIn.value = `${si}.${await hsSign('HS256', utf8(secret), si)}`;
    secretIn.value = secret;
    secretB64.input.checked = false;
    render();
  }

  tokIn.addEventListener('input', debounce(render, 100));
  root.append(
    stack(
      panel(
        {
          title: 'Encoded token',
          actions: [
            button('Sample', { size: 'sm', variant: 'ghost', onClick: () => void loadSample() }),
            button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Clear', onClick: () => { tokIn.value = ''; render(); } }),
          ],
        },
        tokIn,
        h('div', { style: 'margin-top:10px' }, colored),
        h('div', { style: 'margin-top:10px' }, status),
      ),
      err,
      h(
        'div',
        { class: 'tk-grid-2' },
        panel({ title: 'Header', actions: [copyButton(() => parts.header)] }, headerBox),
        panel({ title: 'Payload', actions: [copyButton(() => parts.payload)] }, payloadBox),
      ),
      panel('Claims', claimsBox),
      panel('Verify signature', verifyBox),
      notice('Decoding happens entirely in your browser. Tokens and keys are never sent anywhere.', 'info'),
    ),
  );
  const fromHash = /^#token=(.+)$/.exec(location.hash);
  if (fromHash) {
    tokIn.value = decodeURIComponent(fromHash[1]);
    history.replaceState(null, '', location.pathname);
    render();
  } else void loadSample();
};

// ---------------------------------------------------------------------------
// Generator
// ---------------------------------------------------------------------------
const generator: ToolMount = (root) => {
  ensureStyles();
  const now = () => Math.floor(Date.now() / 1000);
  const algSel = select(JWT_ALGS.map((a) => ({ value: a.value, label: a.label, group: a.group })), { value: 'HS256', onChange: () => onAlg() });
  const secretIn = input({ value: 'change-me-to-a-long-random-secret', mono: true, onInput: () => signSoon() });
  const secretB64 = checkbox('Secret is Base64 encoded', { onChange: () => signSoon() });
  const privIn = textarea({ rows: 8, mono: true, placeholder: '-----BEGIN PRIVATE KEY-----\n…\n-----END PRIVATE KEY-----\n\nPKCS#8, PKCS#1 (RSA), SEC1 (EC) PEM or a private JWK' });
  privIn.addEventListener('input', () => signSoon());
  const pubOut = textarea({ rows: 6, mono: true, readonly: true, placeholder: 'The matching public key appears here after you generate a key pair.' });
  const headerIn = textarea({ rows: 5, mono: true });
  const payloadIn = textarea({ rows: 10, mono: true });
  headerIn.addEventListener('input', () => signSoon());
  payloadIn.addEventListener('input', () => signSoon());
  headerIn.value = JSON.stringify({ alg: 'HS256', typ: 'JWT' }, null, 2);
  payloadIn.value = JSON.stringify({ sub: '1234567890', name: 'Jane Doe', admin: true, iat: now(), exp: now() + 3600 }, null, 2);
  const out = h('div');
  const err = h('div');
  let token = '';

  const hsBox = h(
    'div',
    { class: 'tk-col' },
    field('Secret', secretIn, 'Use at least as many bytes as the hash size (32 for HS256).'),
    h('div', { class: 'dv-flex' }, secretB64, button('Random secret', { size: 'sm', icon: 'shuffle', onClick: () => {
      const b = crypto.getRandomValues(new Uint8Array(Number(algSel.value.slice(2)) / 8));
      secretIn.value = b64url(b);
      secretB64.input.checked = false;
      signSoon();
    } })),
  );
  const genBtn = button('Generate key pair', {
    size: 'sm',
    icon: 'key-round',
    onClick: () =>
      void busy(genBtn, async () => {
        try {
          const kp = await generateKeyPair(algSel.value as JwtAlg);
          privIn.value = kp.privatePem;
          pubOut.value = kp.publicPem;
          signSoon();
        } catch (e: any) {
          toast(`Could not generate a ${algSel.value} key: ${e?.message ?? e}`, 'error', 4000);
        }
      }, 'Generating…'),
  });
  const asymBox = h(
    'div',
    { class: 'tk-col' },
    field('Private key', privIn),
    h('div', { class: 'dv-flex' }, genBtn, h('span', { class: 'tk-hint' }, 'Creates a fresh key pair in your browser.')),
    panel({ title: 'Public key (for verification)', actions: [copyButton(() => pubOut.value)] }, pubOut),
  );

  function setClaim(k: string, v: any) {
    let obj: any;
    try {
      obj = JSON.parse(payloadIn.value || '{}');
    } catch {
      toast('Fix the payload JSON first', 'error');
      return;
    }
    obj[k] = v;
    payloadIn.value = JSON.stringify(obj, null, 2);
    signSoon();
  }
  const claimBtns = h(
    'div',
    { class: 'dv-flex', style: 'margin-top:8px' },
    h('span', { class: 'tk-hint' }, 'Quick claims:'),
    button('iat = now', { size: 'sm', variant: 'ghost', onClick: () => setClaim('iat', now()) }),
    button('exp +1 hour', { size: 'sm', variant: 'ghost', onClick: () => setClaim('exp', now() + 3600) }),
    button('exp +1 day', { size: 'sm', variant: 'ghost', onClick: () => setClaim('exp', now() + 86400) }),
    button('exp +30 days', { size: 'sm', variant: 'ghost', onClick: () => setClaim('exp', now() + 30 * 86400) }),
    button('nbf = now', { size: 'sm', variant: 'ghost', onClick: () => setClaim('nbf', now()) }),
    button('jti = random', { size: 'sm', variant: 'ghost', onClick: () => setClaim('jti', crypto.randomUUID()) }),
  );

  function onAlg() {
    const alg = algSel.value;
    try {
      const hd = JSON.parse(headerIn.value || '{}');
      hd.alg = alg;
      headerIn.value = JSON.stringify(hd, null, 2);
    } catch {
      /* leave user's broken JSON alone */
    }
    const hs = isHmac(alg);
    hsBox.hidden = !hs;
    asymBox.hidden = hs;
    if (!hs) {
      privIn.value = '';
      pubOut.value = '';
      genBtn.click();
    }
    signSoon();
  }

  async function sign() {
    setChildren(err);
    const alg = algSel.value as JwtAlg;
    let header: any;
    let payload: any;
    try {
      header = JSON.parse(headerIn.value);
    } catch (e: any) {
      return showErr(`Header is not valid JSON: ${e.message}`);
    }
    try {
      payload = JSON.parse(payloadIn.value);
    } catch (e: any) {
      return showErr(`Payload is not valid JSON: ${e.message}`);
    }
    if (header.alg !== alg) header.alg = alg;
    const si = `${b64urlText(JSON.stringify(header))}.${b64urlText(JSON.stringify(payload))}`;
    try {
      let sig: string;
      if (isHmac(alg)) sig = await hsSign(alg, secretB64.input.checked ? base64ToBytes(secretIn.value) : utf8(secretIn.value), si);
      else {
        if (!privIn.value.trim()) return showErr('Paste a private key or click "Generate key pair".', 'info');
        const key = await importAsymmetricKey(alg, privIn.value, 'sign');
        sig = b64url(await signBytes(alg, key, utf8(si)));
      }
      token = `${si}.${sig}`;
      setChildren(
        out,
        coloredToken(token.split('.')),
        h(
          'div',
          { class: 'dv-flex', style: 'margin-top:10px' },
          copyButton(() => token, 'Copy token'),
          h('a', { class: 'tk-btn sm', href: `/tools/jwt-decoder/#token=${encodeURIComponent(token)}`, target: '_blank', rel: 'noopener' }, 'Open in JWT Decoder'),
          h('span', { class: 'tk-hint' }, `${token.length} characters`),
        ),
      );
    } catch (e: any) {
      showErr(e?.message ?? String(e));
    }
  }
  function showErr(m: string, kind: 'error' | 'info' = 'error') {
    token = '';
    setChildren(out);
    setChildren(err, notice(m, kind));
  }
  const signSoon = debounce(() => void sign(), 150);

  root.append(
    stack(
      h(
        'div',
        { class: 'tk-side' },
        h('div', { class: 'tk-col' }, panel('Algorithm', field('Signing algorithm', algSel)), panel('Key', hsBox, asymBox)),
        h(
          'div',
          { class: 'tk-col' },
          panel('Header', headerIn),
          panel('Payload (claims)', payloadIn, claimBtns),
          panel('Signed token', err, out),
        ),
      ),
      notice('Keys are generated and used only in your browser. Do not paste production private keys into any website you do not trust.', 'info'),
    ),
  );
  onAlg();
};

export default tools({
  'jwt-decoder': decoder,
  'jwt-generator': generator,
});
