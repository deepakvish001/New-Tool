import type { ToolMount } from '../types';
import { h, stack, panel, setChildren, notice, input, button, copyButton, copyText, toast, kv, downloadBlob, field, select, previewBox, numberInput, badge } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import { fromBase32, toBase32, randomBytes, fromHex, enc } from './_crypto';

type Algo = 'SHA-1' | 'SHA-256' | 'SHA-512';

/** RFC 4226 HOTP value for a counter. */
export async function hotp(key: Uint8Array, counter: number, algo: Algo = 'SHA-1', digits = 6): Promise<string> {
  if (!key.length) throw new Error('The secret is empty.');
  const msg = new Uint8Array(8);
  const dv = new DataView(msg.buffer);
  dv.setUint32(0, Math.floor(counter / 2 ** 32));
  dv.setUint32(4, counter >>> 0);
  const k = await crypto.subtle.importKey('raw', key as BufferSource, { name: 'HMAC', hash: algo }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', k, msg));
  const off = mac[mac.length - 1] & 0x0f;
  const bin = ((mac[off] & 0x7f) << 24) | (mac[off + 1] << 16) | (mac[off + 2] << 8) | mac[off + 3];
  return String(bin % 10 ** digits).padStart(digits, '0');
}

/** RFC 6238 TOTP for a Unix time in seconds. */
export function totp(key: Uint8Array, unixSeconds: number, o: { algo?: Algo; digits?: number; period?: number } = {}) {
  const period = o.period ?? 30;
  return hotp(key, Math.floor(unixSeconds / period), o.algo ?? 'SHA-1', o.digits ?? 6);
}

interface Parsed {
  secret: string;
  issuer?: string;
  account?: string;
  algo?: Algo;
  digits?: number;
  period?: number;
  type?: 'totp' | 'hotp';
  counter?: number;
}

export function parseOtpauth(uri: string): Parsed {
  const m = /^otpauth:\/\/(totp|hotp)\/([^?]*)\??(.*)$/i.exec(uri.trim());
  if (!m) throw new Error('Not a valid otpauth:// link.');
  const params = new URLSearchParams(m[3]);
  const label = decodeURIComponent(m[2]);
  const [li, la] = label.includes(':') ? label.split(/:(.*)/s) : [undefined, label];
  const algoRaw = (params.get('algorithm') || 'SHA1').toUpperCase().replace('-', '');
  const algo: Algo = algoRaw === 'SHA256' ? 'SHA-256' : algoRaw === 'SHA512' ? 'SHA-512' : 'SHA-1';
  const secret = params.get('secret');
  if (!secret) throw new Error('The link has no secret= parameter.');
  return {
    type: m[1].toLowerCase() as 'totp' | 'hotp',
    secret,
    issuer: params.get('issuer') ?? li,
    account: la?.trim(),
    algo,
    digits: Number(params.get('digits')) || 6,
    period: Number(params.get('period')) || 30,
    counter: Number(params.get('counter')) || 0,
  };
}

export function buildOtpauth(p: { secret: string; issuer: string; account: string; algo: Algo; digits: number; period: number }) {
  const label = encodeURIComponent(p.issuer ? `${p.issuer}:${p.account}` : p.account);
  const q = new URLSearchParams({ secret: p.secret });
  if (p.issuer) q.set('issuer', p.issuer);
  if (p.algo !== 'SHA-1') q.set('algorithm', p.algo.replace('-', ''));
  if (p.digits !== 6) q.set('digits', String(p.digits));
  if (p.period !== 30) q.set('period', String(p.period));
  return `otpauth://totp/${label}?${q.toString()}`;
}

const mount: ToolMount = async (root, ctx) => {
  const secretIn = input({ placeholder: 'Base32 secret (JBSWY3DPEHPK3PXP) or otpauth://totp/… link', mono: true, value: 'JBSWY3DPEHPK3PXP', attrs: { autocomplete: 'off', spellcheck: false } });
  const opts = renderOptions(
    [
      { key: 'encoding', label: 'Secret format', type: 'select', options: [{ value: 'base32', label: 'Base32 (standard)' }, { value: 'hex', label: 'Hex' }, { value: 'text', label: 'Text (ASCII)' }], default: 'base32' },
      { key: 'algo', label: 'Algorithm', type: 'select', options: ['SHA-1', 'SHA-256', 'SHA-512'], default: 'SHA-1' },
      { key: 'digits', label: 'Digits', type: 'select', options: ['6', '7', '8'], default: '6' },
      { key: 'period', label: 'Period (seconds)', type: 'number', default: 30, min: 1, max: 300 },
    ],
    () => void tickNow(),
  );
  const codeEl = h('div', { class: 'tk-big-result', style: 'font-size:2.6rem;letter-spacing:.12em;font-family:var(--mono)', 'aria-live': 'polite', 'data-testid': 'totp-code' }, '——————');
  const bar = h('div', { style: 'height:100%;background:var(--accent);transition:width .25s linear;width:100%' });
  const barWrap = h('div', { style: 'height:6px;border-radius:99px;background:var(--surface-3);overflow:hidden' }, bar);
  const remainEl = h('span', { class: 'tk-hint' });
  const nextEl = h('span', { class: 'tk-hint' });
  const infoEl = h('div');
  const errEl = h('div');
  let current = '';
  const copyBtn = button('Copy code', { icon: 'copy', variant: 'primary', onClick: async () => { if (current) { await copyText(current); toast('Code copied'); } } });

  function readKey(): { key: Uint8Array; meta?: Parsed } {
    const raw = secretIn.value.trim();
    if (!raw) throw new Error('Enter a secret key or otpauth:// link.');
    if (/^otpauth:/i.test(raw)) {
      const p = parseOtpauth(raw);
      return { key: fromBase32(p.secret), meta: p };
    }
    const e = opts.values.encoding;
    if (e === 'hex') return { key: fromHex(raw) };
    if (e === 'text') return { key: enc.encode(raw) };
    return { key: fromBase32(raw) };
  }

  let lastMetaKey = '';
  async function tickNow() {
    try {
      const { key, meta } = readKey();
      if (meta) {
        const mk = secretIn.value.trim();
        if (mk !== lastMetaKey) {
          lastMetaKey = mk;
          opts.set('encoding', 'base32');
          opts.set('algo', meta.algo);
          opts.set('digits', String(meta.digits));
          opts.set('period', meta.period);
          setChildren(infoEl, kv([
            ['Issuer', meta.issuer || '—'],
            ['Account', meta.account || '—'],
            ['Type', meta.type === 'hotp' ? 'HOTP (counter-based)' : 'TOTP (time-based)'],
          ]));
        }
      } else if (lastMetaKey) {
        lastMetaKey = '';
        setChildren(infoEl);
      }
      const period = Math.max(1, Math.floor(Number(opts.values.period) || 30));
      const digits = Number(opts.values.digits);
      const algo = opts.values.algo as Algo;
      const now = Date.now() / 1000;
      if (meta?.type === 'hotp') {
        current = await hotp(key, meta.counter ?? 0, algo, digits);
        codeEl.textContent = current.replace(/(\d{3})(?=\d)/g, '$1 ');
        remainEl.textContent = `Counter ${meta.counter ?? 0}`;
        nextEl.textContent = '';
        bar.style.width = '100%';
      } else {
        current = await totp(key, now, { algo, digits, period });
        const next = await totp(key, now + period, { algo, digits, period });
        const left = period - (now % period);
        codeEl.textContent = current.replace(/(\d{3})(?=\d)/g, '$1 ');
        remainEl.textContent = `Changes in ${Math.ceil(left)} s`;
        nextEl.textContent = `Next: ${next}`;
        bar.style.width = `${(left / period) * 100}%`;
        bar.style.background = left < 5 ? 'var(--danger)' : 'var(--accent)';
      }
      setChildren(errEl);
    } catch (e: any) {
      current = '';
      codeEl.textContent = '——————';
      remainEl.textContent = '';
      nextEl.textContent = '';
      setChildren(errEl, notice(e?.message ?? String(e), 'warn'));
    }
  }
  secretIn.addEventListener('input', () => void tickNow());
  const timer = setInterval(() => void tickNow(), 500);
  ctx.signal.addEventListener('abort', () => clearInterval(timer));

  // Check a code at any time (debugging / RFC test vectors)
  const atTime = numberInput({ value: 59, min: 0, step: 1 });
  const atOut = h('div', { class: 'tk-row' });
  const checkAt = async () => {
    try {
      const { key } = readKey();
      const t = Number(atTime.value);
      if (!Number.isFinite(t) || t < 0) throw new Error('Enter a Unix time in seconds.');
      const period = Math.max(1, Math.floor(Number(opts.values.period) || 30));
      const code = await totp(key, t, { algo: opts.values.algo, digits: Number(opts.values.digits), period });
      setChildren(atOut, h('strong', { class: 'tk-mono', 'data-testid': 'totp-at' }, code), h('span', { class: 'tk-hint' }, `at ${new Date(t * 1000).toISOString()} (step ${Math.floor(t / period)})`));
    } catch (e: any) {
      setChildren(atOut, notice(e?.message ?? String(e), 'warn'));
    }
  };
  atTime.addEventListener('input', () => void checkAt());
  const debug = h(
    'details',
    { class: 'tk-panel' },
    h('summary', { style: 'cursor:pointer;font-weight:650' }, 'Code at a specific time (testing)'),
    h('div', { class: 'tk-col', style: 'margin-top:10px' }, field('Unix time (seconds)', atTime, 'RFC 6238 test: secret "12345678901234567890" as Text, 8 digits, SHA-1 at 59 → 94287082.'), button('Calculate', { size: 'sm', onClick: () => void checkAt() }), atOut),
  );

  // New secret + QR
  const QR = (await import('qrcode')).default;
  const issuer = input({ value: 'ToolNest', placeholder: 'Service name' });
  const account = input({ value: 'you@example.com', placeholder: 'Account / email' });
  const bits = select([{ value: '20', label: '160-bit (standard)' }, { value: '32', label: '256-bit' }, { value: '10', label: '80-bit (legacy)' }], { value: '20' });
  const newOut = h('div', { class: 'tk-col' });
  const makeSecret = async () => {
    const sec = toBase32(randomBytes(Number(bits.value)));
    const uri = buildOtpauth({ secret: sec, issuer: issuer.value.trim(), account: account.value.trim() || 'user', algo: opts.values.algo, digits: Number(opts.values.digits), period: Math.max(1, Math.floor(Number(opts.values.period) || 30)) });
    const canvas = document.createElement('canvas');
    await QR.toCanvas(canvas, uri, { width: 240, margin: 2, errorCorrectionLevel: 'M' });
    setChildren(
      newOut,
      h('div', { class: 'tk-grid-2' },
        previewBox(canvas, true),
        h('div', { class: 'tk-col' },
          field('Secret (Base32)', h('div', { class: 'tk-row', style: 'flex-wrap:nowrap' }, input({ value: sec, readonly: true, mono: true }), copyButton(() => sec))),
          field('otpauth link', h('div', { class: 'tk-row', style: 'flex-wrap:nowrap' }, input({ value: uri, readonly: true, mono: true }), copyButton(() => uri))),
          h('div', { class: 'tk-row' },
            button('Use this secret above', { size: 'sm', onClick: () => { secretIn.value = uri; void tickNow(); } }),
            button('QR (PNG)', { size: 'sm', icon: 'download', onClick: () => canvas.toBlob((b) => b && downloadBlob(b, 'totp-qr.png')) }),
          ),
          badge('Scan with Google Authenticator, Authy, Microsoft Authenticator…', 'ok'),
        ),
      ),
    );
  };

  root.append(
    stack(
      panel('Secret key', field('Secret or otpauth:// link', secretIn), h('div', { style: 'margin-top:12px' }, opts.el), h('div', { style: 'margin-top:10px' }, infoEl)),
      panel(
        'Current code',
        h('div', { class: 'tk-col', style: 'align-items:flex-start' }, codeEl, h('div', { style: 'width:100%' }, barWrap), h('div', { class: 'tk-row', style: 'gap:16px' }, remainEl, nextEl), copyBtn, errEl),
      ),
      debug,
      panel('Create a new 2FA secret', h('div', { class: 'tk-options' }, field('Issuer', issuer), field('Account', account), field('Length', bits)), h('div', { class: 'tk-row', style: 'margin:12px 0' }, button('Generate secret & QR', { variant: 'primary', icon: 'key-round', onClick: () => void makeSecret() })), newOut),
      notice('Codes are computed in your browser (RFC 6238) and nothing is sent anywhere. A 2FA secret is as sensitive as a password: anyone who has it can generate your codes. Use this to test your own setup or recover your own codes, not as a replacement for a proper authenticator app.', 'info'),
    ),
  );
  await tickNow();
};

export default mount;
