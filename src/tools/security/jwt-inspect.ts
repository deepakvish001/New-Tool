import type { ToolMount } from '../types';
import { h, stack, panel, textarea, setChildren, notice, table, codeBlock, copyButton, badge, debounce } from '../../lib/ui';
import { fromBase64, dec } from './_crypto';

const SAMPLE = (() => {
  const b64u = (o: object) => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const now = Math.floor(Date.now() / 1000);
  return `${b64u({ alg: 'HS256', typ: 'JWT' })}.${b64u({ sub: '1234567890', name: 'Asha Rao', email: 'asha@example.com', role: 'admin', iss: 'https://auth.example.com', aud: 'my-app', iat: now - 600, nbf: now - 600, exp: now + 3000 })}.c2lnbmF0dXJlLW5vdC12ZXJpZmllZA`;
})();

const CLAIMS: Record<string, string> = {
  iss: 'Issuer',
  sub: 'Subject (user id)',
  aud: 'Audience',
  exp: 'Expires at',
  nbf: 'Not valid before',
  iat: 'Issued at',
  jti: 'Token ID',
  azp: 'Authorized party',
  scope: 'Scopes',
  scp: 'Scopes',
  sid: 'Session ID',
  nonce: 'Nonce',
  auth_time: 'Authenticated at',
  email: 'Email',
  name: 'Name',
  roles: 'Roles',
  role: 'Role',
};
const TIME_CLAIMS = new Set(['exp', 'nbf', 'iat', 'auth_time']);

function decodePart(s: string, what: string) {
  try {
    return JSON.parse(dec.decode(fromBase64(s)));
  } catch {
    throw new Error(`The ${what} is not valid Base64url-encoded JSON.`);
  }
}

function rel(sec: number): string {
  const d = Math.round(sec - Date.now() / 1000);
  const a = Math.abs(d);
  const t = a < 60 ? `${a}s` : a < 3600 ? `${Math.floor(a / 60)}m ${a % 60}s` : a < 86400 ? `${Math.floor(a / 3600)}h ${Math.floor((a % 3600) / 60)}m` : `${Math.floor(a / 86400)}d ${Math.floor((a % 86400) / 3600)}h`;
  return d >= 0 ? `in ${t}` : `${t} ago`;
}

const mount: ToolMount = (root, ctx) => {
  const inp = textarea({ rows: 6, mono: true, value: SAMPLE, placeholder: 'Paste a JWT (eyJhbGciOi…) — "Bearer " prefix is fine' });
  const out = h('div', { class: 'tk-col' });
  const countdown = h('span');
  let exp: number | null = null;

  function tick() {
    if (exp === null) return setChildren(countdown);
    const left = exp - Date.now() / 1000;
    setChildren(countdown, badge(left > 0 ? `Expires ${rel(exp)}` : `Expired ${rel(exp)}`, left > 0 ? (left < 300 ? 'warn' : 'ok') : 'bad'));
  }
  const timer = setInterval(tick, 1000);
  ctx.signal.addEventListener('abort', () => clearInterval(timer));

  function run() {
    exp = null;
    const raw = inp.value.trim().replace(/^bearer\s+/i, '').replace(/^["']|["']$/g, '');
    if (!raw) {
      setChildren(out, h('p', { class: 'tk-hint', style: 'margin:0' }, 'Paste a token to inspect it.'));
      tick();
      return;
    }
    try {
      const parts = raw.split('.');
      if (parts.length === 5) throw new Error('This is an encrypted token (JWE, 5 parts). Its payload can only be read with the decryption key.');
      if (parts.length !== 3) throw new Error(`A JWT has 3 parts separated by dots; this has ${parts.length}.`);
      const header = decodePart(parts[0], 'header');
      const payload = decodePart(parts[1], 'payload');
      if (typeof payload !== 'object' || payload === null) throw new Error('The payload is not a JSON object.');
      const warn: [string, 'warn' | 'error'][] = [];
      const now = Date.now() / 1000;
      const alg = String(header.alg ?? '');
      if (!alg || alg.toLowerCase() === 'none') warn.push(['alg is "none": the token is unsigned and must never be accepted.', 'error']);
      if (alg && alg.toLowerCase() !== 'none' && !parts[2]) warn.push(['The signature part is empty.', 'error']);
      if (typeof payload.exp !== 'number') warn.push(['No expiry (exp): this token never expires.', 'warn']);
      else {
        exp = payload.exp;
        if (payload.exp < now) warn.push([`Expired ${rel(payload.exp)}.`, 'error']);
        const life = payload.exp - (typeof payload.iat === 'number' ? payload.iat : now);
        if (life > 7 * 86400) warn.push([`Very long lifetime (${Math.round(life / 86400)} days). Access tokens are usually valid for minutes to hours.`, 'warn']);
      }
      if (typeof payload.nbf === 'number' && payload.nbf > now + 60) warn.push([`Not valid yet (nbf ${rel(payload.nbf)}).`, 'warn']);
      if (typeof payload.iat === 'number' && payload.iat > now + 300) warn.push(['Issued in the future (iat) — check the issuer’s clock.', 'warn']);
      if (/^HS/.test(alg)) warn.push(['HMAC (shared secret) signature: anyone who can verify it can also create tokens. Make sure the secret is long and random.', 'warn']);
      if (header.jku || header.x5u) warn.push(['Header points to a remote key URL (jku/x5u). Servers must not trust keys from URLs inside the token.', 'warn']);
      if (header.kid && /[./\\'"]/.test(String(header.kid))) warn.push(['The key ID (kid) contains path or quote characters — a classic injection risk if the server uses it to look up keys.', 'warn']);
      const sensitive = Object.keys(payload).filter((k) => /pass|secret|ssn|aadhaar|card|cvv|pin/i.test(k));
      if (sensitive.length) warn.push([`Payload contains sensitive-looking fields (${sensitive.join(', ')}). JWT payloads are only encoded, not encrypted — anyone can read them.`, 'warn']);

      const claimRows = Object.entries(payload).map(([k, v]) => {
        const label = CLAIMS[k] ? `${k} — ${CLAIMS[k]}` : k;
        let val: string | HTMLElement = typeof v === 'object' ? JSON.stringify(v) : String(v);
        if (TIME_CLAIMS.has(k) && typeof v === 'number') val = h('span', null, new Date(v * 1000).toLocaleString(), ' ', h('span', { class: 'tk-hint' }, `(${rel(v)}, ${v})`));
        return [label, val];
      });
      setChildren(
        out,
        h('div', { class: 'tk-row' }, badge(`alg: ${alg || '—'}`, alg.toLowerCase() === 'none' ? 'bad' : ''), header.typ ? badge(`typ: ${header.typ}`) : null, header.kid ? badge(`kid: ${header.kid}`) : null, countdown),
        warn.length ? h('div', { class: 'tk-col', style: 'gap:8px' }, warn.map(([w, k]) => notice(w, k))) : notice('No obvious problems found in the header and claims.', 'success'),
        panel('Claims', table(['Claim', 'Value'], claimRows as any)),
        h('div', { class: 'tk-grid-2' },
          panel({ title: 'Header', actions: [copyButton(() => JSON.stringify(header, null, 2))] }, codeBlock(JSON.stringify(header, null, 2))),
          panel({ title: 'Payload', actions: [copyButton(() => JSON.stringify(payload, null, 2))] }, codeBlock(JSON.stringify(payload, null, 2))),
        ),
        panel('Signature', h('code', { class: 'tk-mono', style: 'overflow-wrap:anywhere;font-size:.82rem' }, parts[2] || '(empty)'), h('p', { class: 'tk-hint', style: 'margin:8px 0 0' }, 'The signature is not verified here. To verify an HMAC signature with a secret, use the JWT Decoder in Developer tools.')),
      );
      tick();
    } catch (e: any) {
      setChildren(out, notice(e?.message ?? String(e), 'error'));
      tick();
    }
  }
  inp.addEventListener('input', debounce(run, 100));
  root.append(stack(panel('Token', inp), out, notice('Tokens are decoded in your browser only. Still, treat real tokens like passwords: they grant access until they expire.', 'info')));
  run();
};

export default mount;
