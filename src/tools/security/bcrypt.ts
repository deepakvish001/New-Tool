import type { ToolMount } from '../types';
import { h, stack, panel, setChildren, notice, button, busy, input, textarea, copyButton, downloadButton, field, tabs, kv, badge, progressBar, select, codeBlock } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import { md5 } from '@noble/hashes/legacy.js';
import { passwordField } from './_ui';
import { enc, toBase64, randomInt } from './_crypto';

const loadBcrypt = () => import('bcryptjs').then((m) => m.default);

function withPrefix(hash: string, prefix: string) {
  return hash.replace(/^\$2[abxy]\$/, `$${prefix}$`);
}

// ---------------------------------------------------------------------------
const bcryptTool: ToolMount = (root) => {
  // Hash
  const pw = passwordField({ label: 'Password / text to hash', autocomplete: 'off' });
  pw.input.type = 'text';
  const opts = renderOptions([
    { key: 'cost', label: 'Cost factor (rounds = 2^cost)', type: 'range', min: 4, max: 15, default: 10, hint: '10–12 is typical. Each +1 doubles the time.' },
    { key: 'prefix', label: 'Version prefix', type: 'segmented', options: [{ value: '2b', label: '$2b$' }, { value: '2a', label: '$2a$' }, { value: '2y', label: '$2y$ (PHP)' }], default: '2b' },
  ]);
  const out = h('div', { class: 'tk-col' });
  const prog = progressBar();
  prog.hidden = true;
  const hashBtn = button('Generate hash', {
    variant: 'primary',
    icon: 'hash',
    onClick: () =>
      busy(hashBtn, async () => {
        const text = pw.value;
        if (!text) return setChildren(out, notice('Enter a password to hash.', 'warn'));
        const bcrypt = await loadBcrypt();
        const t0 = performance.now();
        prog.hidden = false;
        prog.set(0);
        try {
          const salt = await bcrypt.genSalt(opts.values.cost);
          const hash: string = await new Promise((res, rej) => bcrypt.hash(text, salt, (err, r) => (err ? rej(err) : res(r!)), (p) => prog.set(p)));
          const final = withPrefix(hash, opts.values.prefix);
          const ms = Math.round(performance.now() - t0);
          const bytes = enc.encode(text).length;
          setChildren(
            out,
            h('div', { class: 'tk-row', style: 'flex-wrap:nowrap' }, input({ value: final, readonly: true, mono: true, attrs: { 'data-testid': 'bcrypt-hash' } }), copyButton(() => final)),
            kv([
              ['Cost', `${opts.values.cost} (2^${opts.values.cost} = ${(2 ** opts.values.cost).toLocaleString('en-US')} rounds)`],
              ['Salt', final.slice(7, 29)],
              ['Time taken', `${ms} ms in this browser`],
            ]),
            bytes > 72 ? notice(`bcrypt only uses the first 72 bytes of the input; your text is ${bytes} bytes, so the rest is ignored.`, 'warn') : null,
          );
        } catch (e: any) {
          setChildren(out, notice(e?.message ?? String(e), 'error'));
        } finally {
          prog.hidden = true;
        }
      }, 'Hashing…'),
  });
  const hashPanel = h('div', { class: 'tk-col' }, pw.el, opts.el, h('div', { class: 'tk-row' }, hashBtn), prog, out);

  // Verify
  const vpw = passwordField({ label: 'Password', autocomplete: 'off' });
  const vhash = input({ placeholder: '$2b$10$…', mono: true, attrs: { spellcheck: false } });
  const vout = h('div');
  const verifyBtn = button('Check password', {
    variant: 'primary',
    icon: 'circle-check',
    onClick: () =>
      busy(verifyBtn, async () => {
        const hs = vhash.value.trim();
        const m = /^\$(2[abxy])\$(\d{2})\$([./A-Za-z0-9]{53})$/.exec(hs);
        if (!m) return setChildren(vout, notice('That is not a valid bcrypt hash. It should look like $2b$10$ followed by 53 characters.', 'warn'));
        const bcrypt = await loadBcrypt();
        const ok = await bcrypt.compare(vpw.value, hs.replace(/^\$2[xy]\$/, '$2a$'));
        setChildren(
          vout,
          h('div', { class: 'tk-col' }, badge(ok ? 'Match — the password is correct' : 'No match', ok ? 'ok' : 'bad'), kv([['Version', `$${m[1]}$`], ['Cost', m[2]], ['Salt', m[3].slice(0, 22)], ['Hash', m[3].slice(22)]])),
        );
      }, 'Checking…'),
  });
  const verifyPanel = h('div', { class: 'tk-col' }, vpw.el, field('bcrypt hash', vhash), h('div', { class: 'tk-row' }, verifyBtn), vout);
  verifyPanel.hidden = true;
  const t = tabs(
    [
      { id: 'hash', label: 'Generate hash' },
      { id: 'verify', label: 'Verify hash' },
    ],
    { onChange: (id) => { hashPanel.hidden = id !== 'hash'; verifyPanel.hidden = id !== 'verify'; } },
  );
  root.append(stack(panel(null, t, h('div', { style: 'margin-top:14px' }, hashPanel, verifyPanel)), notice('Hashing runs in your browser with bcryptjs and a random salt from crypto.getRandomValues. Nothing is sent to a server.', 'info')));
};

// ---------------------------------------------------------------------------
// APR1-MD5 (Apache "$apr1$")
const ITOA64 = './0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
function concat(...a: Uint8Array[]) {
  const out = new Uint8Array(a.reduce((s, x) => s + x.length, 0));
  let o = 0;
  for (const x of a) {
    out.set(x, o);
    o += x.length;
  }
  return out;
}
export function apr1(password: string, salt?: string): string {
  const s = (salt ?? Array.from({ length: 8 }, () => ITOA64[randomInt(64)]).join('')).slice(0, 8);
  const pw = enc.encode(password);
  const sl = enc.encode(s);
  const magic = enc.encode('$apr1$');
  let fin = md5(concat(pw, sl, pw));
  const parts: Uint8Array[] = [pw, magic, sl];
  for (let pl = pw.length; pl > 0; pl -= 16) parts.push(fin.slice(0, Math.min(16, pl)));
  for (let i = pw.length; i; i >>= 1) parts.push(i & 1 ? new Uint8Array([0]) : pw.slice(0, 1));
  fin = md5(concat(...parts));
  for (let i = 0; i < 1000; i++) {
    const p: Uint8Array[] = [];
    p.push(i & 1 ? pw : fin);
    if (i % 3) p.push(sl);
    if (i % 7) p.push(pw);
    p.push(i & 1 ? fin : pw);
    fin = md5(concat(...p));
  }
  const to64 = (v: number, n: number) => {
    let r = '';
    while (n-- > 0) {
      r += ITOA64[v & 0x3f];
      v >>= 6;
    }
    return r;
  };
  let out = '';
  for (const [a, b, c] of [[0, 6, 12], [1, 7, 13], [2, 8, 14], [3, 9, 15], [4, 10, 5]]) out += to64((fin[a] << 16) | (fin[b] << 8) | fin[c], 4);
  out += to64(fin[11], 2);
  return `$apr1$${s}$${out}`;
}

async function sha1Htpasswd(password: string) {
  const d = await crypto.subtle.digest('SHA-1', enc.encode(password));
  return '{SHA}' + toBase64(new Uint8Array(d));
}

const htpasswd: ToolMount = (root) => {
  const user = input({ value: 'admin', placeholder: 'username', attrs: { autocomplete: 'off', spellcheck: false } });
  const pw = passwordField({ label: 'Password', generate: true, autocomplete: 'new-password' });
  const algo = select(
    [
      { value: 'bcrypt', label: 'bcrypt (recommended)' },
      { value: 'apr1', label: 'APR1-MD5 (Apache default, older)' },
      { value: 'sha1', label: 'SHA-1 {SHA} (legacy, weak)' },
    ],
    { value: 'bcrypt' },
  );
  const cost = select(['5', '8', '10', '11', '12'].map((c) => ({ value: c, label: `Cost ${c}` })), { value: '10' });
  const bulk = textarea({ rows: 5, mono: true, placeholder: 'Optional: several users, one per line as user:password' });
  const outTa = textarea({ rows: 6, readonly: true, mono: true, attrs: { 'data-testid': 'htpasswd-out' } });
  const msg = h('div');

  async function line(u: string, p: string) {
    if (!u || /[:\s]/.test(u)) throw new Error(`Invalid username "${u}" (no spaces or colons).`);
    if (!p) throw new Error(`Empty password for "${u}".`);
    if (algo.value === 'apr1') return `${u}:${apr1(p)}`;
    if (algo.value === 'sha1') return `${u}:${await sha1Htpasswd(p)}`;
    const bcrypt = await loadBcrypt();
    return `${u}:${withPrefix(await bcrypt.hash(p, Number(cost.value)), '2y')}`;
  }

  const btn = button('Create htpasswd line', {
    variant: 'primary',
    icon: 'key-round',
    onClick: () =>
      busy(btn, async () => {
        setChildren(msg);
        try {
          const lines: string[] = [];
          const extra = bulk.value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
          if (user.value.trim() || pw.value) lines.push(await line(user.value.trim(), pw.value));
          for (const l of extra) {
            const i = l.indexOf(':');
            if (i < 1) throw new Error(`Line "${l}" must be user:password.`);
            lines.push(await line(l.slice(0, i).trim(), l.slice(i + 1)));
          }
          if (!lines.length) throw new Error('Enter a username and password.');
          outTa.value = lines.join('\n') + '\n';
          if (algo.value === 'sha1') setChildren(msg, notice('SHA-1 {SHA} is unsalted and fast to crack. Use bcrypt unless your server cannot.', 'warn'));
        } catch (e: any) {
          setChildren(msg, notice(e?.message ?? String(e), 'error'));
        }
      }, 'Hashing…'),
  });
  algo.addEventListener('change', () => (cost.disabled = algo.value !== 'bcrypt'));

  root.append(
    stack(
      h(
        'div',
        { class: 'tk-side' },
        panel('User', h('div', { class: 'tk-col' }, field('Username', user), pw.el, field('Hash algorithm', algo), field('bcrypt cost', cost), field('More users (optional)', bulk), h('div', { class: 'tk-row' }, btn))),
        h(
          'div',
          { class: 'tk-col' },
          panel({ title: '.htpasswd content', actions: [copyButton(() => outTa.value), downloadButton('Download', () => outTa.value, '.htpasswd')] }, outTa, msg),
          panel(
            'How to use it',
            h('div', { class: 'tk-col', style: 'font-size:.88rem;color:var(--text-2)' },
              h('div', null, 'Apache (.htaccess):'),
              codeBlock('AuthType Basic\nAuthName "Restricted"\nAuthUserFile /etc/apache2/.htpasswd\nRequire valid-user'),
              h('div', null, 'Nginx:'),
              codeBlock('location / {\n  auth_basic "Restricted";\n  auth_basic_user_file /etc/nginx/.htpasswd;\n}'),
            ),
          ),
        ),
      ),
      notice('Passwords are hashed in your browser and never sent anywhere. Basic authentication sends the password with every request, so always use it over HTTPS.', 'info'),
    ),
  );
};

export default {
  'bcrypt-generator': bcryptTool,
  'htpasswd-generator': htpasswd,
} satisfies Record<string, ToolMount>;
