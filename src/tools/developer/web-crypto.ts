import type { ToolModuleDefault } from '../types';
import { h, readText, badge, kv, notice, panel, statGrid, copyButton, downloadButton, type Child } from '../../lib/ui';
import { genTool, inspectTool, textPanel } from './_web-common';
import { base64ToBytes, bytesToBase64, fromHex, toHex, utf8 } from './_dev';
import { NULL, bitString, concatBytes, dnText, hexColon, octets, oid, oidDer, oidName, parseCert, parseCsr, parseDer, pem, pemBlocks, seq, spkiInfo, tlv, uint, bitLen, type Ext, type KeyInfo } from './_web-asn1';

const s = (v: any) => String(v ?? '').trim();

// ---------------------------------------------------------------------------
// Webhook signatures
// ---------------------------------------------------------------------------
async function hmac(hash: string, key: Uint8Array, data: Uint8Array) {
  if (!key.length) throw new Error('Enter the signing secret.');
  if (!crypto.subtle) throw new Error('Signing needs a secure (https) page.');
  const k = await crypto.subtle.importKey('raw', key as BufferSource, { name: 'HMAC', hash }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, data as BufferSource));
}
const PRESETS: Record<string, { label: string; header: string; note: string }> = {
  github: { label: 'GitHub', header: 'X-Hub-Signature-256', note: 'HMAC-SHA256 of the raw body, hex, with the prefix sha256=.' },
  stripe: { label: 'Stripe', header: 'Stripe-Signature', note: 'HMAC-SHA256 of "timestamp.body", hex, sent as t=…,v1=…. Use the whole whsec_ value as the secret.' },
  shopify: { label: 'Shopify', header: 'X-Shopify-Hmac-Sha256', note: 'HMAC-SHA256 of the raw body, Base64.' },
  slack: { label: 'Slack', header: 'X-Slack-Signature', note: 'HMAC-SHA256 of "v0:timestamp:body", hex, with the prefix v0=. The timestamp comes from X-Slack-Request-Timestamp.' },
  svix: { label: 'Standard Webhooks / Svix', header: 'webhook-signature', note: 'HMAC-SHA256 of "id.timestamp.body", Base64, with the prefix v1,. The secret is Base64 after whsec_.' },
  custom: { label: 'Custom HMAC', header: 'X-Signature', note: 'HMAC of the raw body.' },
};
const isP = (...p: string[]) => (v: any) => p.includes(v.preset);
const same = (a: string, b: string) => {
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
};
const webhook = genTool({
  filename: 'signature.txt', outputLabel: 'Expected signature', outRows: 9,
  options: [
    { key: 'preset', label: 'Service', type: 'select', options: Object.entries(PRESETS).map(([value, p]) => ({ value, label: p.label })), default: 'github' },
    { key: 'secret', label: 'Signing secret', type: 'text', mono: true, default: 'It\'s a Secret to Everybody' },
    { key: 'body', label: 'Raw request body', type: 'textarea', rows: 6, mono: true, default: 'Hello, World!', hint: 'Paste it exactly as received; one changed space gives another signature' },
    { key: 'ts', label: 'Timestamp (Unix seconds)', type: 'text', mono: true, default: '1735689600', showIf: isP('stripe', 'slack', 'svix') },
    { key: 'id', label: 'Message id (webhook-id)', type: 'text', mono: true, default: 'msg_2KWPBgLlAfxdpx2AI54pPJ85f4W', showIf: isP('svix') },
    { key: 'hash', label: 'Hash', type: 'select', options: ['SHA-256', 'SHA-1', 'SHA-384', 'SHA-512'], default: 'SHA-256', showIf: isP('custom') },
    { key: 'senc', label: 'Secret is', type: 'select', options: [{ value: 'text', label: 'Text' }, { value: 'hex', label: 'Hex' }, { value: 'b64', label: 'Base64' }], default: 'text', showIf: isP('custom') },
    { key: 'enc', label: 'Signature format', type: 'select', options: [{ value: 'hex', label: 'Hex' }, { value: 'b64', label: 'Base64' }], default: 'hex', showIf: isP('custom') },
    { key: 'got', label: 'Signature you received (optional)', type: 'textarea', rows: 2, mono: true, default: 'sha256=757107ea0eb2509fc211221cce984b8a37570b6d7586c22c46f4379c8b043e17' },
  ],
  generate: async (o) => {
    const p = PRESETS[o.preset];
    const body = String(o.body);
    const secret = String(o.secret);
    let got = s(o.got).replace(new RegExp(`^${p.header}\\s*:\\s*`, 'i'), '');
    let ts = s(o.ts);
    let key: Uint8Array = utf8(secret);
    let signed = body, hash = 'SHA-256', b64 = false, prefix = '';
    const warnings: string[] = [];
    if (o.preset === 'stripe') ts = /(?:^|,)\s*t=(\d+)/.exec(got)?.[1] ?? ts;
    if (isP('stripe', 'slack', 'svix')(o) && !/^\d{9,11}$/.test(ts)) throw new Error('Enter the timestamp as Unix seconds (10 digits).');
    if (o.preset === 'github') prefix = 'sha256=';
    if (o.preset === 'stripe') { signed = `${ts}.${body}`; if (!secret.startsWith('whsec_')) warnings.push('Stripe signing secrets start with whsec_. Do not use an API key (sk_…).'); }
    if (o.preset === 'shopify') b64 = true;
    if (o.preset === 'slack') { signed = `v0:${ts}:${body}`; prefix = 'v0='; }
    if (o.preset === 'svix') {
      if (!s(o.id)) throw new Error('Enter the message id from the webhook-id header.');
      signed = `${s(o.id)}.${ts}.${body}`; b64 = true; prefix = 'v1,';
      try { key = base64ToBytes(secret.trim().replace(/^whsec_/, '')); } catch { throw new Error('The secret must be Base64, usually with the prefix whsec_.'); }
    }
    if (o.preset === 'custom') {
      hash = o.hash; b64 = o.enc === 'b64';
      try { if (o.senc === 'hex') key = fromHex(secret); if (o.senc === 'b64') key = base64ToBytes(secret); } catch { throw new Error(`The secret is not valid ${o.senc === 'hex' ? 'hex' : 'Base64'}.`); }
    }
    const mac = await hmac(hash, key, utf8(signed));
    const sig = b64 ? bytesToBase64(mac) : toHex(mac);
    const header = o.preset === 'stripe' ? `t=${ts},v1=${sig}` : prefix + sig;
    let verdict: HTMLElement | null = null;
    if (got) {
      let cands = [got];
      if (o.preset === 'stripe') cands = [...got.matchAll(/v1=([0-9a-f]+)/gi)].map((m) => m[1]);
      if (o.preset === 'svix') cands = got.split(/\s+/).map((x) => x.replace(/^v1,/, ''));
      cands = cands.map((c) => (prefix && c.startsWith(prefix) ? c.slice(prefix.length) : c).replace(/^sha\d+=/i, ''));
      if (!cands.length && o.preset === 'stripe') cands = [got];
      const ok = cands.some((c) => same(b64 ? c : c.toLowerCase(), sig));
      const trim = !ok && body !== body.trim();
      verdict = ok ? notice('The signature matches: the body and the secret are correct.', 'success') : notice(`The signature does not match. Check the secret, use the raw body before any JSON parsing${trim ? ', and look at the spaces or line breaks around the body' : ''}.`, 'error');
    }
    if (/\r?\n$/.test(body)) warnings.push('The body ends with a line break, which is part of the signed data.');
    return { text: `${p.header}: ${header}\n\nSignature: ${sig}`, warnings, info: [p.note], element: verdict };
  },
});

// ---------------------------------------------------------------------------
// JWK to PEM
// ---------------------------------------------------------------------------
const CURVES: Record<string, { oid: string; size: number }> = { 'P-256': { oid: '1.2.840.10045.3.1.7', size: 32 }, 'P-384': { oid: '1.3.132.0.34', size: 48 }, 'P-521': { oid: '1.3.132.0.35', size: 66 }, secp256k1: { oid: '1.3.132.0.10', size: 32 } };
const OKP: Record<string, { oid: string; size: number }> = { Ed25519: { oid: '1.3.101.112', size: 32 }, Ed448: { oid: '1.3.101.113', size: 57 }, X25519: { oid: '1.3.101.110', size: 32 }, X448: { oid: '1.3.101.111', size: 56 } };
const part = (k: any, name: string, size?: number): Uint8Array => {
  if (typeof k[name] !== 'string' || !k[name]) throw new Error(`The key has no "${name}" value.`);
  let b: Uint8Array;
  try { b = base64ToBytes(k[name]); } catch { throw new Error(`"${name}" is not valid Base64URL.`); }
  if (!size) return b;
  while (b.length > size && b[0] === 0) b = b.subarray(1);
  if (b.length > size) throw new Error(`"${name}" is too long for this curve.`);
  return b.length < size ? concatBytes([new Uint8Array(size - b.length), b]) : b;
};
const V0 = Uint8Array.of(2, 1, 0), V1 = Uint8Array.of(2, 1, 1);
export function jwkToPem(k: any, o: { priv: boolean; legacy: boolean }): string {
  if (!k || typeof k !== 'object' || typeof k.kty !== 'string') throw new Error('This is not a JWK: the "kty" member is missing.');
  if (k.kty === 'oct') throw new Error('This is a symmetric key (kty "oct"). Shared secrets have no PEM form; Base64-decode "k" to get the bytes.');
  const priv = o.priv && 'd' in k;
  if (k.kty === 'RSA') {
    const alg = seq(oidDer('1.2.840.113549.1.1.1'), NULL);
    const n = uint(part(k, 'n')), e = uint(part(k, 'e'));
    if (!priv) return o.legacy ? pem(seq(n, e), 'RSA PUBLIC KEY') : pem(seq(alg, bitString(seq(n, e))), 'PUBLIC KEY');
    if (k.oth) throw new Error('RSA keys with more than two primes are not supported.');
    if (!k.p || !k.q || !k.dp || !k.dq || !k.qi) throw new Error('The private key needs p, q, dp, dq and qi as well as d.');
    const inner = seq(V0, n, e, ...['d', 'p', 'q', 'dp', 'dq', 'qi'].map((x) => uint(part(k, x))));
    return o.legacy ? pem(inner, 'RSA PRIVATE KEY') : pem(seq(V0, alg, octets(inner)), 'PRIVATE KEY');
  }
  if (k.kty === 'EC') {
    const c = CURVES[k.crv];
    if (!c) throw new Error(`The curve "${k.crv}" is not supported.`);
    const point = concatBytes([Uint8Array.of(4), part(k, 'x', c.size), part(k, 'y', c.size)]);
    const alg = seq(oidDer('1.2.840.10045.2.1'), oidDer(c.oid));
    if (!priv) return pem(seq(alg, bitString(point)), 'PUBLIC KEY');
    const d = octets(part(k, 'd', c.size)), pub = tlv(0xa1, bitString(point));
    return o.legacy ? pem(seq(V1, d, tlv(0xa0, oidDer(c.oid)), pub), 'EC PRIVATE KEY') : pem(seq(V0, alg, octets(seq(V1, d, pub))), 'PRIVATE KEY');
  }
  if (k.kty === 'OKP') {
    const c = OKP[k.crv];
    if (!c) throw new Error(`The curve "${k.crv}" is not supported.`);
    const alg = seq(oidDer(c.oid));
    return priv ? pem(seq(V0, alg, octets(octets(part(k, 'd', c.size)))), 'PRIVATE KEY') : pem(seq(alg, bitString(part(k, 'x', c.size))), 'PUBLIC KEY');
  }
  throw new Error(`The key type "${k.kty}" is not supported.`);
}
const sha = async (name: string, b: Uint8Array) => (crypto.subtle ? new Uint8Array(await crypto.subtle.digest(name, b as BufferSource)) : null);
async function thumbprint(k: any) {
  const m: Record<string, string[]> = { RSA: ['e', 'kty', 'n'], EC: ['crv', 'kty', 'x', 'y'], OKP: ['crv', 'kty', 'x'] };
  if (!m[k.kty]) return '';
  const d = await sha('SHA-256', utf8(JSON.stringify(Object.fromEntries(m[k.kty].map((x) => [x, k[x]])))));
  return d ? bytesToBase64(d, true, false) : '';
}
const jwk = inspectTool({
  label: 'JWK or JWKS (JSON)', accept: '.json,.jwk,.jwks,application/json', rows: 11,
  sample: '{\n  "kty": "EC",\n  "crv": "P-256",\n  "x": "MKBCTNIcKUSDii11ySs3526iDZ8AiTo7Tu6KPAqv7D4",\n  "y": "4Etl6SRW2YiLUrN5vfvVHuhp7x8PxltmWWlbbM4IFyM",\n  "use": "sig",\n  "kid": "example-1"\n}',
  options: [
    { key: 'priv', label: 'Export the private key when present', type: 'checkbox', default: false },
    { key: 'legacy', label: 'Traditional format (PKCS #1 / SEC 1)', type: 'checkbox', default: false },
  ],
  run: async (t, o) => {
    let j: any;
    try { j = JSON.parse(t); } catch (e: any) { throw new Error(`This is not valid JSON: ${e.message}`); }
    const keys: any[] = Array.isArray(j?.keys) ? j.keys : Array.isArray(j) ? j : [j];
    if (!keys.length) throw new Error('The key set is empty.');
    return Promise.all(keys.slice(0, 50).map(async (k, i) => {
      const name = `Key ${i + 1}${k?.kid ? `: ${k.kid}` : ''}`;
      try {
        const out = jwkToPem(k, { priv: o.priv, legacy: o.legacy });
        const isPriv = out.includes('PRIVATE');
        return panel({ title: name, actions: [copyButton(() => out), downloadButton('Download', () => out + '\n', isPriv ? 'private-key.pem' : 'public-key.pem', 'application/x-pem-file')] },
          h('pre', { class: 'tk-code' }, out),
          h('div', { style: 'margin-top:12px' }, kv([
            ['Type', `${k.kty}${k.crv ? ` (${k.crv})` : k.n ? ` (${bitLen(part(k, 'n'))} bits)` : ''}`], ['Contains', 'd' in k ? 'Private and public key' : 'Public key'],
            ...(k.alg ? [['Algorithm', String(k.alg)] as [string, Child]] : []), ...(k.use ? [['Use', String(k.use)] as [string, Child]] : []), ['Thumbprint (RFC 7638)', h('span', { class: 'dv-break' }, await thumbprint(k))],
          ])),
          'd' in k && !o.priv ? notice('This JWK holds a private key. Only the public part was exported.', 'info') : isPriv ? notice('This is a private key. Keep it secret.', 'warn') : null);
      } catch (e: any) {
        return panel(name, notice(e.message, 'error'));
      }
    }));
  },
});

// ---------------------------------------------------------------------------
// PEM decoder
// ---------------------------------------------------------------------------
const CERT = `-----BEGIN CERTIFICATE-----
MIICODCCAd2gAwIBAgIUOfPR517Sa5/MEObakM/7N7wgNCQwCgYIKoZIzj0EAwIw
QTELMAkGA1UEBhMCSU4xGDAWBgNVBAoMD0V4YW1wbGUgUHZ0IEx0ZDEYMBYGA1UE
AwwPd3d3LmV4YW1wbGUuY29tMB4XDTI2MTIyNTA3NDgzMFoXDTI5MDMyOTA3NDgz
MFowQTELMAkGA1UEBhMCSU4xGDAWBgNVBAoMD0V4YW1wbGUgUHZ0IEx0ZDEYMBYG
A1UEAwwPd3d3LmV4YW1wbGUuY29tMFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE
fkpkYeOsszOH2tIK7Yh7m4Mb55fvqMcTxsdhTGbkijoAu+ToJQ87MSjdr0KtZ7Z8
n5CTb5+DctzVVYUxC37rSqOBsjCBrzAdBgNVHQ4EFgQUbFiEhvPBM2YxF5iNSO5B
Tv9VUfkwHwYDVR0jBBgwFoAUbFiEhvPBM2YxF5iNSO5BTv9VUfkwDwYDVR0TAQH/
BAUwAwEB/zAtBgNVHREEJjAkgg93d3cuZXhhbXBsZS5jb22CC2V4YW1wbGUuY29t
hwTAAAIKMA4GA1UdDwEB/wQEAwIHgDAdBgNVHSUEFjAUBggrBgEFBQcDAQYIKwYB
BQUHAwIwCgYIKoZIzj0EAwIDSQAwRgIhAMgsIH9Ckt5oQ6K93dCfRndnCfOgwWh0
kWesgJxPucpEAiEAs/lhkiq14yIctN8gb4N06UEc/zKQsWbEA1wx7jFIuTY=
-----END CERTIFICATE-----`;
const CSR = `-----BEGIN CERTIFICATE REQUEST-----
MIIBYDCCAQUCAQAwaTELMAkGA1UEBhMCSU4xEjAQBgNVBAgMCUthcm5hdGFrYTES
MBAGA1UEBwwJQmVuZ2FsdXJ1MRgwFgYDVQQKDA9FeGFtcGxlIFB2dCBMdGQxGDAW
BgNVBAMMD3d3dy5leGFtcGxlLmNvbTBZMBMGByqGSM49AgEGCCqGSM49AwEHA0IA
BH5KZGHjrLMzh9rSCu2Ie5uDG+eX76jHE8bHYUxm5Io6ALvk6CUPOzEo3a9CrWe2
fJ+Qk2+fg3Lc1VWFMQt+60qgOjA4BgkqhkiG9w0BCQ4xKzApMCcGA1UdEQQgMB6C
D3d3dy5leGFtcGxlLmNvbYILZXhhbXBsZS5jb20wCgYIKoZIzj0EAwIDSQAwRgIh
AOYRw2nXPjwUlFOkqKLaxujBfuDLn7DuUDVUwF1ZbTnvAiEA9tvrpi/KVqXwXmBy
+N/aFA95CmhjjziUV9liRiyw5qc=
-----END CERTIFICATE REQUEST-----`;
const mono = (t: string) => h('span', { class: 'dv-mono dv-break' }, t);
const FULL: Record<string, string> = { CN: 'Common name', O: 'Organization', OU: 'Unit', C: 'Country', ST: 'State', L: 'City', emailAddress: 'Email', DC: 'Domain component' };
const names = (l: [string, string][]) => (l.length ? kv(l.map(([k, v]) => [FULL[k] ? `${FULL[k]} (${k})` : k, v])) : h('p', { class: 'tk-hint' }, 'Empty'));
const extPanel = (ext: Ext[]) => (ext.length ? panel('Extensions', kv(ext.map((e) => [e.name, h('div', null, e.critical ? badge('critical') : null, e.value.map((v) => h('div', { class: 'dv-break' }, v)))] as [string, Node]))) : null);
const keyWarn = (k: KeyInfo, alg: string) => [
  k.algorithm === 'RSA' && k.bits < 2048 ? notice(`A ${k.bits}-bit RSA key is too weak. Use at least 2048 bits.`, 'error') : null,
  /SHA-1|MD5/.test(alg) ? notice(`${alg} is no longer secure and is rejected by browsers.`, 'error') : null,
];
async function certView(der: Uint8Array, title: string): Promise<Child> {
  const c = parseCert(der);
  const now = Date.now();
  const days = Math.floor((c.to.getTime() - now) / 864e5);
  const [s1, s256] = await Promise.all([sha('SHA-1', der), sha('SHA-256', der)]);
  const san = c.ext.find((e) => e.id === '2.5.29.17');
  const cn = c.subject.find(([k]) => k === 'CN')?.[1];
  const state = now < c.from.getTime() ? 'Not valid yet' : now > c.to.getTime() ? 'Expired' : days <= 30 ? `Expires in ${days} days` : 'In date';
  return h('div', { class: 'tk-col' },
    h('h3', { style: 'margin:0' }, `${title}: ${cn ?? san?.value[0] ?? 'certificate'}`),
    statGrid([{ label: 'Status', value: state, hint: 'Dates only; trust is not checked' }, { label: 'Days left', value: Math.max(0, days) }, { label: 'Key', value: `${c.key.algorithm}, ${c.key.size}` }, { label: 'Lifetime', value: `${Math.round((c.to.getTime() - c.from.getTime()) / 864e5)} days` }]),
    ...keyWarn(c.key, c.sigAlg),
    panel('Issued to', names(c.subject), san ? h('p', { style: 'margin:10px 0 0' }, `Valid for: ${san.value.join(', ')}`) : notice('No subject alternative names: browsers do not accept this certificate for any site.', 'warn')),
    panel(c.selfSigned ? 'Issued by (same name: self-signed or root)' : 'Issued by', names(c.issuer)),
    panel('Details', kv([['Valid from', c.from.toUTCString()], ['Valid until', c.to.toUTCString()], ['Version', `v${c.version}`], ['Serial number', mono(c.serial)], ['Signature algorithm', c.sigAlg], ...c.key.detail.map(([k, v]) => [k, mono(v)] as [string, Node]), ...(s256 ? [['SHA-256 fingerprint', mono(hexColon(s256))] as [string, Node]] : []), ...(s1 ? [['SHA-1 fingerprint', mono(hexColon(s1))] as [string, Node]] : [])])),
    extPanel(c.ext));
}
function csrView(der: Uint8Array): Child {
  const c = parseCsr(der);
  const san = c.ext.find((e) => e.id === '2.5.29.17');
  const get = (k: string) => c.subject.find(([n]) => n === k)?.[1];
  const cn = get('CN');
  const warn: HTMLElement[] = [];
  if (!san) warn.push(notice('No subject alternative names in the request. Many certificate authorities add the common name for you, others need the names listed.', 'warn'));
  else if (cn && !san.value.some((v) => v.toLowerCase() === `dns: ${cn.toLowerCase()}`)) warn.push(notice(`The common name ${cn} is not in the list of alternative names. Browsers only look at that list.`, 'warn'));
  if (get('C') && !/^[A-Z]{2}$/.test(get('C')!)) warn.push(notice('The country must be a two-letter code in capitals.', 'warn'));
  if (c.challenge) warn.push(notice('The request contains a challenge password in plain text.', 'warn'));
  return h('div', { class: 'tk-col' },
    statGrid([{ label: 'Common name', value: cn ?? '—' }, { label: 'Key', value: `${c.key.algorithm}, ${c.key.size}` }, { label: 'Signature', value: c.sigAlg }]), ...keyWarn(c.key, c.sigAlg), ...warn,
    panel('Subject', names(c.subject)), san ? panel('Requested names', h('div', null, san.value.map((v) => h('div', null, v)))) : null,
    panel('Public key', kv(c.key.detail.map(([k, v]) => [k, mono(v)] as [string, Node]))), extPanel(c.ext), textPanel('Subject as one line', dnText(c.subject), 'subject.txt', 'text/plain', 2));
}
function keyView(label: string, der: Uint8Array, encrypted: boolean): Child {
  const secret = label.includes('PRIVATE');
  const rows: [string, Child][] = [['Block', label], ['Size', `${der.length} bytes`]];
  if (encrypted || label === 'ENCRYPTED PRIVATE KEY') rows.push(['Protection', 'Encrypted with a password']);
  else if (label === 'OPENSSH PRIVATE KEY') rows.push(['Format', 'OpenSSH (not ASN.1)']);
  else {
    const n = parseDer(der);
    if (label === 'PUBLIC KEY') {
      const i = spkiInfo(n);
      rows.push(['Type', `${i.algorithm}, ${i.size}`], ...i.detail.map(([k, v]) => [k, mono(v)] as [string, Child]));
    } else if (label === 'RSA PRIVATE KEY') rows.push(['Type', `RSA, ${bitLen(n.kids[1].content)} bits (PKCS #1)`]);
    else if (label === 'RSA PUBLIC KEY') rows.push(['Type', `RSA, ${bitLen(n.kids[0].content)} bits (PKCS #1)`]);
    else if (label === 'EC PRIVATE KEY') {
      const c = n.kids.find((k) => k.tag === 0xa0)?.kids[0];
      rows.push(['Type', `Elliptic curve${c ? `, ${oidName(oid(c.content))}` : ''} (SEC 1)`]);
    } else if (label === 'PRIVATE KEY') {
      const alg = n.kids[1], id = oidName(oid(alg.kids[0].content));
      const size = id === 'RSA' ? `, ${bitLen(parseDer(n.kids[2].content).kids[1].content)} bits` : alg.kids[1]?.tag === 6 ? `, ${oidName(oid(alg.kids[1].content))}` : '';
      rows.push(['Type', `${id === 'EC' ? 'Elliptic curve' : id}${size} (PKCS #8)`]);
    } else rows.push(['Note', 'This block type is recognized but not decoded further.']);
  }
  return h('div', { class: 'tk-col' }, panel(secret ? 'Private key' : 'Key or other data', kv(rows)), secret ? notice('This is a private key. It stays in your browser, but never paste it into chats, tickets or unknown websites.', 'warn') : null);
}
/** .cer and .der files are often binary: show them as PEM. */
const readDer = (label: string) => async (f: File) => {
  const b = new Uint8Array(await f.arrayBuffer());
  return b[0] === 0x30 && b.some((x) => x < 9) ? pem(b, label) : readText(f);
};
const pemDecoder = inspectTool({
  read: readDer('CERTIFICATE'),
  label: 'PEM text', sample: CERT, rows: 11, accept: '.pem,.crt,.cer,.der,.key,.csr,.pub,text/*',
  run: async (t) => {
    const blocks = pemBlocks(t).slice(0, 30);
    const out: Child[] = blocks.length > 1 ? [notice(`${blocks.length} blocks found: ${blocks.map((b) => b.label.toLowerCase()).join(', ')}.`, 'info')] : [];
    let prev: string | null = null;
    for (const [i, b] of blocks.entries()) {
      try {
        if (/^(X509 |TRUSTED )?CERTIFICATE$/.test(b.label)) {
          const c = parseCert(b.der);
          if (prev !== null && prev !== dnText(c.subject)) out.push(notice(`Chain order: certificate ${i + 1} is not the issuer of the one before it.`, 'warn'));
          prev = dnText(c.issuer);
          out.push(await certView(b.der, blocks.length > 1 ? `${i + 1}` : 'Certificate'));
        } else if (/CERTIFICATE REQUEST$/.test(b.label)) out.push(csrView(b.der));
        else out.push(keyView(b.label, b.der, b.encrypted));
      } catch (e: any) {
        out.push(notice(`Block ${i + 1} (${b.label}): ${e?.message ?? 'cannot be read.'}`, 'error'));
      }
    }
    return out;
  },
});
const csrDecoder = inspectTool({
  read: readDer('CERTIFICATE REQUEST'),
  label: 'Certificate signing request', sample: CSR, rows: 11, accept: '.csr,.req,.pem,text/*',
  run: (t) => {
    const b = pemBlocks(t, 'CERTIFICATE REQUEST').find((x) => /CERTIFICATE REQUEST$/.test(x.label));
    if (!b) throw new Error('No certificate request found. It should start with -----BEGIN CERTIFICATE REQUEST-----. For certificates use the PEM decoder.');
    return csrView(b.der);
  },
});

export default { 'webhook-signature-tester': webhook, 'jwk-to-pem': jwk, 'pem-decoder': pemDecoder, 'csr-decoder': csrDecoder } satisfies ToolModuleDefault;
