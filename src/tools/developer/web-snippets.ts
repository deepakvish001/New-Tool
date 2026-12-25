import type { ToolModuleDefault } from '../types';
import { h, button, panel, setChildren, table } from '../../lib/ui';
import type { OptionSpec } from '../../lib/options';
import { attr, genTool, httpUrl } from './_web-common';
import { bytesToBase64, utf8 } from './_dev';

const s = (v: any) => String(v ?? '').trim();
const EMAIL = /^[^\s@<>"',;:()[\]\\]+@[^\s@<>"',;:()[\]\\]+\.[^\s@<>"',;:()[\]\\]{2,}$/;
const email = (v: any, what = 'Email address') => {
  const e = s(v);
  if (!EMAIL.test(e)) throw new Error(`${what} "${e}" is not valid. Expected something like name@example.com.`);
  return e;
};
const js = (x: any) => JSON.stringify(x).replace(/</g, '\\u003c');

// ---------------------------------------------------------------------------
// Email obfuscator
// ---------------------------------------------------------------------------
/** Mix of decimal and hex character references; varies by position. */
const entities = (t: string) => [...t].map((c, i) => (i % 2 ? `&#x${c.codePointAt(0)!.toString(16)};` : `&#${c.codePointAt(0)};`)).join('');
const obfuscator = genTool({
  filename: 'email.html', outputLabel: 'HTML to paste', outRows: 12,
  options: [
    { key: 'mail', label: 'Email address', type: 'text', default: 'hello@example.com' },
    { key: 'label', label: 'Link text (empty = the address)', type: 'text', default: '' },
    { key: 'subject', label: 'Subject (optional)', type: 'text', default: '' },
    { key: 'method', label: 'Method', type: 'select', default: 'js', options: [{ value: 'js', label: 'JavaScript (strongest)' }, { value: 'entity', label: 'HTML entities (no script)' }, { value: 'css', label: 'Reversed with CSS (not clickable)' }, { value: 'words', label: 'Plain words: name [at] example [dot] com' }] },
    { key: 'fallback', label: 'Text when JavaScript is off', type: 'text', default: 'Turn on JavaScript to see the email address', showIf: (v) => v.method === 'js' },
  ],
  generate: (o) => {
    const mail = email(o.mail), label = s(o.label), subject = s(o.subject);
    const href = `mailto:${encodeURIComponent(mail).replace(/%40/g, '@')}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`;
    if (o.method === 'words') return { text: attr(mail.replace(/@/g, ' [at] ').replace(/\./g, ' [dot] ')), info: ['Harvesters know this pattern, and people have to retype the address. Prefer the JavaScript method.'] };
    if (o.method === 'entity') return { text: `<a href="${entities(href)}">${label ? attr(label) : entities(mail)}</a>`, info: ['Browsers decode this everywhere, with no script. Simple harvesters miss it, smarter ones do not.'] };
    if (o.method === 'css') return { text: `<span style="unicode-bidi:bidi-override;direction:rtl">${attr([...mail].reverse().join(''))}</span>`, warnings: ['Copying gives the reversed text, and screen readers read it backwards. Offer a contact form as well.'] };
    const enc = (t: string) => bytesToBase64(utf8([...t].reverse().join('')));
    return {
      text: `<a href="#" data-m="${enc(href)}" data-t="${enc(label || mail)}">${attr(s(o.fallback) || 'Email')}</a>
<script>
  document.querySelectorAll('a[data-m]').forEach(function (a) {
    var d = function (v) {
      var b = Uint8Array.from(atob(v), function (c) { return c.charCodeAt(0); });
      return Array.from(new TextDecoder().decode(b)).reverse().join('');
    };
    a.textContent = d(a.dataset.t);
    a.href = d(a.dataset.m);
  });
</script>`,
      info: ['The address does not appear in readable form in the page source. Include the script only once, after the last link.'],
    };
  },
});

// ---------------------------------------------------------------------------
// mailto and tel
// ---------------------------------------------------------------------------
const list = (v: any, what: string) => s(v).split(/[\s,;]+/).filter(Boolean).map((x) => email(x, what));
const mailto = genTool({
  filename: 'mailto.html', outputLabel: 'Links', outRows: 10,
  options: [
    { key: 'to', label: 'To (separate several with commas)', type: 'text', default: 'hello@example.com' },
    { key: 'cc', label: 'Cc', type: 'text' }, { key: 'bcc', label: 'Bcc', type: 'text' },
    { key: 'subject', label: 'Subject', type: 'text', default: 'Question about my order' },
    { key: 'body', label: 'Message', type: 'textarea', rows: 4, default: 'Hi,\n\nMy order number is ' },
    { key: 'text', label: 'Link text', type: 'text', default: 'Email us' },
  ],
  generate: (o) => {
    const to = list(o.to, 'To'), cc = list(o.cc, 'Cc'), bcc = list(o.bcc, 'Bcc');
    if (!to.length && !cc.length && !bcc.length) throw new Error('Enter at least one address.');
    const enc = (m: string) => encodeURIComponent(m).replace(/%40/g, '@');
    const q: string[] = [];
    if (cc.length) q.push('cc=' + cc.map(enc).join(','));
    if (bcc.length) q.push('bcc=' + bcc.map(enc).join(','));
    if (s(o.subject)) q.push('subject=' + encodeURIComponent(s(o.subject)));
    if (s(o.body)) q.push('body=' + encodeURIComponent(String(o.body).replace(/\r?\n/g, '\r\n')));
    const link = `mailto:${to.map(enc).join(',')}${q.length ? '?' + q.join('&') : ''}`;
    const gm = new URLSearchParams({ view: 'cm', fs: '1', to: to.join(',') });
    if (cc.length) gm.set('cc', cc.join(','));
    if (bcc.length) gm.set('bcc', bcc.join(','));
    if (s(o.subject)) gm.set('su', s(o.subject));
    if (s(o.body)) gm.set('body', String(o.body));
    return {
      text: `<!-- HTML -->\n<a href="${attr(link)}">${attr(s(o.text) || 'Email us')}</a>\n\n<!-- Link only -->\n${link}\n\n<!-- Open in Gmail on the web -->\nhttps://mail.google.com/mail/?${gm}`,
      warnings: link.length > 2000 ? [`The link has ${link.length} characters. Some email apps cut links above about 2000.`] : [],
      element: h('div', null, h('a', { class: 'tk-btn', href: link }, 'Try the link')),
    };
  },
});
const tel = genTool({
  filename: 'tel.html', outputLabel: 'Links', outRows: 12,
  options: [
    { key: 'cc', label: 'Country code', type: 'text', default: '+91', width: 'sm' },
    { key: 'num', label: 'Phone number', type: 'text', default: '098765 43210' },
    { key: 'trunk', label: 'Drop the leading 0 of the local number', type: 'checkbox', default: true },
    { key: 'ext', label: 'Extension (optional)', type: 'text', default: '' },
    { key: 'text', label: 'Link text (empty = the number)', type: 'text', default: 'Call us' },
    { key: 'sms', label: 'SMS message (optional)', type: 'text', default: 'Hi, I have a question.' },
  ],
  generate: (o) => {
    const raw = s(o.num).replace(/^((?:\+|00).*?)\(0\)/, '$1');
    if (/[a-z]/i.test(raw)) throw new Error('Use digits only. Letters such as in 1-800-FLOWERS must be converted to digits.');
    let d = raw.replace(/[^\d]/g, '');
    const full = raw.startsWith('+') || raw.startsWith('00');
    if (raw.startsWith('00')) d = d.slice(2);
    let keep0 = false;
    if (!full) {
      const cc = s(o.cc).replace(/\D/g, '');
      if (!/^[1-9]\d{0,2}$/.test(cc)) throw new Error('Enter a country code such as +1, +44 or +91.');
      // North America has no leading 0, but numbers are often written as 1-555-…
      if (cc === '1' && d.length === 11 && d.startsWith('1')) d = d.slice(1);
      // Italy and San Marino keep the 0 of landline numbers in international calls.
      keep0 = o.trunk && ['39', '378'].includes(cc) && d.startsWith('0');
      if (o.trunk && !keep0) d = d.replace(/^0+/, '');
      d = cc + d;
    }
    if (d.length < 7 || d.length > 15) throw new Error('A full phone number has 7 to 15 digits, including the country code.');
    const ext = s(o.ext).replace(/\D/g, '');
    const link = `tel:+${d}${ext ? `;ext=${ext}` : ''}`;
    const label = s(o.text) || `+${d}${ext ? ` ext. ${ext}` : ''}`;
    const sms = `sms:+${d}${s(o.sms) ? `?body=${encodeURIComponent(s(o.sms))}` : ''}`;
    return {
      text: `<!-- Call link -->\n<a href="${link}">${attr(label)}</a>\n\n<!-- SMS link -->\n<a href="${attr(sms)}">Send a text</a>\n\n<!-- Links only -->\n${link}\n${sms}`,
      stats: [{ label: 'International format', value: '+' + d }],
      info: keep0 ? ['The leading 0 was kept: Italian landline numbers need it in international calls too.'] : [],
      element: h('div', null, h('a', { class: 'tk-btn', href: link }, 'Try the link')),
    };
  },
});

// ---------------------------------------------------------------------------
// Web app manifest + service worker
// ---------------------------------------------------------------------------
const manifest = genTool({
  filename: 'manifest.webmanifest', mime: 'application/manifest+json', outputLabel: 'manifest.webmanifest', outRows: 26,
  options: [
    { key: 'name', label: 'App name', type: 'text', default: 'My Notes App' },
    { key: 'short', label: 'Short name (home screen)', type: 'text', default: 'Notes' },
    { key: 'desc', label: 'Description', type: 'textarea', rows: 2, default: 'Take notes that work offline.' },
    { key: 'start', label: 'Start URL', type: 'text', default: '/', mono: true },
    { key: 'scope', label: 'Scope', type: 'text', default: '/', mono: true },
    { key: 'display', label: 'Display', type: 'select', options: ['standalone', 'minimal-ui', 'fullscreen', 'browser'], default: 'standalone' },
    { key: 'orient', label: 'Orientation', type: 'select', options: ['any', 'portrait', 'landscape', 'natural', 'portrait-primary', 'landscape-primary'], default: 'any' },
    { key: 'theme', label: 'Theme color', type: 'color', default: '#2563eb' },
    { key: 'bg', label: 'Background color', type: 'color', default: '#ffffff' },
    { key: 'lang', label: 'Language', type: 'text', default: 'en', width: 'sm' },
    { key: 'i192', label: '192 × 192 PNG icon', type: 'text', default: '/icons/icon-192.png', mono: true },
    { key: 'i512', label: '512 × 512 PNG icon', type: 'text', default: '/icons/icon-512.png', mono: true },
    { key: 'mask', label: 'Maskable 512 × 512 icon', type: 'text', default: '/icons/maskable-512.png', mono: true },
    { key: 'shot', label: 'Wide screenshot, 1280 × 720 (optional)', type: 'text', default: '', mono: true },
    { key: 'cuts', label: 'Shortcuts: name | URL (one per line)', type: 'textarea', rows: 2, default: 'New note | /new' },
  ],
  generate: (o) => {
    const w: string[] = [];
    if (!s(o.name) && !s(o.short)) throw new Error('Enter an app name.');
    if (s(o.short).length > 12) w.push('Short names above 12 characters are often cut off under the icon.');
    if (!s(o.i192) || !s(o.i512)) w.push('Chrome needs a 192 px and a 512 px icon before it offers to install the app.');
    if (!s(o.mask)) w.push('Without a maskable icon, Android may show your logo on a white circle.');
    if (o.display === 'browser') w.push('With "browser" the app opens in a normal tab and is not installable.');
    if (s(o.scope) && s(o.start).startsWith('/') && !s(o.start).startsWith(s(o.scope))) w.push('The start URL must be inside the scope.');
    const cuts = s(o.cuts).split('\n').map((x) => x.trim()).filter(Boolean).map((l) => {
      const [name, url] = l.split('|').map((x) => x.trim());
      if (!name || !url) throw new Error('Write shortcuts as "name | URL".');
      return { name, url };
    });
    const icons = [
      s(o.i192) && { src: s(o.i192), sizes: '192x192', type: 'image/png' }, s(o.i512) && { src: s(o.i512), sizes: '512x512', type: 'image/png' },
      s(o.mask) && { src: s(o.mask), sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ].filter(Boolean);
    const m = {
      name: s(o.name) || undefined, short_name: s(o.short) || undefined, description: s(o.desc) || undefined, id: s(o.start) || '/', start_url: s(o.start) || '/', scope: s(o.scope) || undefined, display: o.display,
      orientation: o.orient === 'any' ? undefined : o.orient, theme_color: o.theme, background_color: o.bg, lang: s(o.lang) || undefined, icons,
      screenshots: s(o.shot) ? [{ src: s(o.shot), sizes: '1280x720', type: 'image/png', form_factor: 'wide' }] : undefined, shortcuts: cuts.length ? cuts : undefined,
    };
    const head = `<link rel="manifest" href="/manifest.webmanifest">\n<meta name="theme-color" content="${o.theme}">${s(o.i192) ? `\n<link rel="apple-touch-icon" href="${attr(s(o.i192))}">` : ''}`;
    return { text: JSON.stringify(m, null, 2), warnings: w, element: panel('Add to <head>', h('pre', { class: 'tk-code' }, head)) };
  },
});

const LINES = (v: any) => s(v).split('\n').map((x) => x.trim()).filter(Boolean);
const sw = genTool({
  filename: 'sw.js', mime: 'text/javascript', outputLabel: 'sw.js', outRows: 30,
  options: [
    { key: 'ver', label: 'Cache version (change on every release)', type: 'text', default: 'v1' },
    { key: 'pre', label: 'Files to store on install (one per line)', type: 'textarea', rows: 5, mono: true, default: '/\n/styles.css\n/app.js\n/offline.html' },
    { key: 'offline', label: 'Offline page', type: 'text', mono: true, default: '/offline.html' },
    ...([['pages', 'Pages', 'network'], ['assets', 'CSS, JavaScript and fonts', 'swr'], ['images', 'Images', 'cache']] as const).map(([k, l, d]): OptionSpec => ({ key: k, label: l, type: 'select', default: d, options: [{ value: 'network', label: 'Network first' }, { value: 'cache', label: 'Cache first' }, { value: 'swr', label: 'Stale while revalidate' }, { value: 'none', label: 'Do not cache' }] })),
    { key: 'max', label: 'Images to keep', type: 'number', min: 1, default: 60, showIf: (v) => v.images !== 'none' },
    { key: 'skip', label: 'Activate a new version immediately', type: 'checkbox', default: true },
  ],
  generate: (o) => {
    const ver = s(o.ver);
    if (!/^[\w.-]+$/.test(ver)) throw new Error('The version may only contain letters, digits, dots, dashes and underscores.');
    const pre = LINES(o.pre), off = s(o.offline);
    if (off && !pre.includes(off)) pre.push(off);
    const max = Number.isFinite(o.max) && o.max >= 1 ? Math.round(o.max) : 60;
    const fn = { network: 'networkFirst', cache: 'cacheFirst', swr: 'staleWhileRevalidate' } as Record<string, string>;
    const used = new Set([o.pages, o.assets, o.images]);
    const parts = [`// Service worker. Change VERSION whenever you publish new files.\nconst VERSION = ${js(ver)};\nconst STATIC = \`static-\${VERSION}\`;\nconst RUNTIME = \`runtime-\${VERSION}\`;\nconst IMAGES = \`images-\${VERSION}\`;\nconst PRECACHE = ${JSON.stringify(pre, null, 2)};${off ? `\nconst OFFLINE = ${js(off)};` : ''}`,
      `self.addEventListener('install', (event) => {\n  event.waitUntil(caches.open(STATIC).then((cache) => cache.addAll(PRECACHE)));${o.skip ? '\n  self.skipWaiting();' : ''}\n});`,
      `self.addEventListener('activate', (event) => {\n  const keep = [STATIC, RUNTIME, IMAGES];\n  event.waitUntil(\n    caches.keys()\n      .then((keys) => Promise.all(keys.filter((k) => !keep.includes(k)).map((k) => caches.delete(k))))${o.skip ? '\n      .then(() => self.clients.claim())' : ''},\n  );\n});`];
    const put = 'if (response.ok) await cache.put(request, response.clone());';
    if (used.has('network')) parts.push(`async function networkFirst(request, name) {\n  const cache = await caches.open(name);\n  try {\n    const response = await fetch(request);\n    ${put}\n    return response;\n  } catch (error) {\n    const cached = await caches.match(request);\n    if (cached) return cached;\n    throw error;\n  }\n}`);
    if (used.has('cache')) parts.push(`async function cacheFirst(request, name) {\n  const cached = await caches.match(request);\n  if (cached) return cached;\n  const cache = await caches.open(name);\n  const response = await fetch(request);\n  ${put}\n  return response;\n}`);
    if (used.has('swr')) parts.push(`async function staleWhileRevalidate(request, name, event) {\n  const cache = await caches.open(name);\n  const cached = await caches.match(request);\n  const fresh = fetch(request).then(async (response) => {\n    ${put}\n    return response;\n  });\n  if (!cached) return fresh;\n  event.waitUntil(fresh.catch(() => {}));\n  return cached;\n}`);
    if (o.images !== 'none') parts.push(`async function trim(name, max) {\n  const cache = await caches.open(name);\n  const keys = await cache.keys();\n  await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map((k) => cache.delete(k)));\n}`);
    const call = (k: string, name: string) => `${fn[o[k]]}(request, ${name}${o[k] === 'swr' ? ', event' : ''})`;
    const f: string[] = [`self.addEventListener('fetch', (event) => {\n  const { request } = event;\n  if (request.method !== 'GET' || request.headers.has('range')) return;\n  if (new URL(request.url).origin !== self.location.origin) return;`];
    const page = o.pages === 'none' ? (off ? 'fetch(request)' : '') : call('pages', 'RUNTIME');
    f.push(page ? `  if (request.mode === 'navigate') {\n    event.respondWith(${page}${off ? '.catch(() => caches.match(OFFLINE))' : ''});\n    return;\n  }` : `  if (request.mode === 'navigate') return;`);
    if (o.assets !== 'none') f.push(`  if (['style', 'script', 'font'].includes(request.destination)) {\n    event.respondWith(${call('assets', 'RUNTIME')});\n    return;\n  }`);
    if (o.images !== 'none') f.push(`  if (request.destination === 'image') {\n    event.respondWith(${call('images', 'IMAGES')});\n    event.waitUntil(trim(IMAGES, ${max}));\n  }`);
    parts.push(f.join('\n') + '\n});');
    return {
      text: parts.join('\n\n') + '\n',
      warnings: o.pages === 'cache' ? ['Cache-first pages stay old until you change the version. Network first is safer for HTML.'] : [],
      info: ['Installation fails if any file in the list returns an error. Serve sw.js from the site root, over HTTPS.'],
      element: panel('Register it on your pages', h('pre', { class: 'tk-code' }, `<script>\n  if ('serviceWorker' in navigator) {\n    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js'));\n  }\n</script>`)),
    };
  },
});

// ---------------------------------------------------------------------------
// Text files
// ---------------------------------------------------------------------------
const DOMAIN = /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]([a-z0-9-]*[a-z0-9])$/i;
const ads = genTool({
  filename: 'ads.txt', outputLabel: 'ads.txt', outRows: 14,
  options: [
    { key: 'app', label: 'File', type: 'segmented', options: [{ value: 'ads.txt', label: 'ads.txt (websites)' }, { value: 'app-ads.txt', label: 'app-ads.txt (apps)' }], default: 'ads.txt' },
    { key: 'owner', label: 'Owner domain', type: 'text', default: 'example.com' },
    { key: 'manager', label: 'Manager domain (only if someone else sells all your ads)', type: 'text', default: '' },
    { key: 'contact', label: 'Contact (optional)', type: 'text', default: '' },
  ],
  rows: {
    title: 'Authorized sellers', addLabel: 'Add seller',
    cols: [{ key: 'd', label: 'Ad system', placeholder: 'google.com' }, { key: 'id', label: 'Your account ID', placeholder: 'pub-…' }, { key: 'rel', label: 'Relationship', type: 'select', options: ['DIRECT', 'RESELLER'] }, { key: 'cert', label: 'Certification ID', placeholder: 'Certification ID (optional)' }],
    initial: [{ d: 'google.com', id: 'pub-0000000000000000', rel: 'DIRECT', cert: 'f08c47fec0942fa0' }],
  },
  generate: (o, rows) => {
    const out: string[] = [], w: string[] = [], seen = new Set<string>();
    rows.forEach((r, i) => {
      if (!s(r.d) && !s(r.id)) return;
      const d = s(r.d).toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
      if (!DOMAIN.test(d)) throw new Error(`Seller ${i + 1}: "${r.d}" is not a domain.`);
      if (!s(r.id) || /[,;#\s]/.test(s(r.id))) throw new Error(`Seller ${i + 1}: enter your account ID without spaces or commas.`);
      if (d === 'google.com' && !/^pub-\d{16}$/.test(s(r.id))) w.push(`Seller ${i + 1}: Google publisher IDs look like pub- followed by 16 digits.`);
      if (/^pub-0+$/.test(s(r.id))) w.push('Replace pub-0000000000000000 with your own publisher ID.');
      const line = [d, s(r.id), r.rel || 'DIRECT', s(r.cert)].filter(Boolean).join(', ');
      if (seen.has(line)) w.push(`Seller ${i + 1} is a duplicate and was left out.`);
      else out.push(line);
      seen.add(line);
    });
    if (!out.length) throw new Error('Add at least one seller.');
    const vars: string[] = [];
    for (const [k, n] of [['owner', 'OWNERDOMAIN'], ['manager', 'MANAGERDOMAIN']]) {
      const d = s(o[k]).toLowerCase();
      if (!d) continue;
      if (!DOMAIN.test(d)) throw new Error(`"${d}" is not a domain. Write it without https:// or a path.`);
      vars.push(`${n}=${d}`);
    }
    if (s(o.contact)) vars.push(`CONTACT=${s(o.contact).replace(/[\r\n#]/g, ' ')}`);
    return { text: `# ${o.app}\n${out.join('\n')}${vars.length ? '\n\n' + vars.join('\n') : ''}\n`, filename: o.app, warnings: w, info: [`Upload it to https://${s(o.owner) || 'your-domain.com'}/${o.app} as plain text.`] };
  },
});
const humans = genTool({
  filename: 'humans.txt', outputLabel: 'humans.txt', outRows: 22,
  options: [
    { key: 'thanks', label: 'Thanks to (one per line)', type: 'textarea', rows: 3, default: 'Everyone who tested the beta' },
    { key: 'update', label: 'Last update', type: 'date', default: new Date().toISOString().slice(0, 10) },
    { key: 'lang', label: 'Languages', type: 'text', default: 'English' },
    { key: 'std', label: 'Standards', type: 'text', default: 'HTML5, CSS3' },
    { key: 'comp', label: 'Components', type: 'text', default: 'Astro, TypeScript' },
    { key: 'soft', label: 'Software', type: 'text', default: 'Figma, VS Code' },
  ],
  rows: { title: 'Team', addLabel: 'Add person', cols: [{ key: 'role', label: 'Role' }, { key: 'name', label: 'Name' }, { key: 'site', label: 'Contact or website' }, { key: 'loc', label: 'Location' }], initial: [{ role: 'Developer', name: 'Asha Rao', site: 'https://example.com', loc: 'Pune, India' }, { role: 'Designer', name: 'Sam Lee', site: '', loc: '' }] },
  generate: (o, rows) => {
    const team = rows.filter((r) => s(r.name)).map((r) => [`  ${s(r.role) || 'Member'}: ${s(r.name)}`, s(r.site) && `  Site: ${s(r.site)}`, s(r.loc) && `  Location: ${s(r.loc)}`].filter(Boolean).join('\n'));
    const site = [o.update && `  Last update: ${o.update.replace(/-/g, '/')}`, s(o.lang) && `  Language: ${s(o.lang)}`, s(o.std) && `  Standards: ${s(o.std)}`, s(o.comp) && `  Components: ${s(o.comp)}`, s(o.soft) && `  Software: ${s(o.soft)}`].filter(Boolean);
    const out = [team.length && `/* TEAM */\n${team.join('\n\n')}`, LINES(o.thanks).length && `/* THANKS */\n${LINES(o.thanks).map((x) => '  ' + x).join('\n')}`, site.length && `/* SITE */\n${site.join('\n')}`].filter(Boolean);
    if (!out.length) throw new Error('Fill in at least one part.');
    return { text: out.join('\n\n') + '\n', info: ['Save it at the site root and, if you like, link it with <link rel="author" href="/humans.txt">.'] };
  },
});
const plus = (days: number) => new Date(Date.now() + days * 864e5).toISOString().slice(0, 10);
const securityTxt = genTool({
  filename: 'security.txt', outputLabel: 'security.txt', outRows: 14,
  options: [
    { key: 'contact', label: 'Contact: emails or links, best first (one per line)', type: 'textarea', rows: 3, default: 'security@example.com\nhttps://www.example.com/report' },
    { key: 'expires', label: 'Expires', type: 'date', default: plus(330) },
    { key: 'enc', label: 'Encryption key link', type: 'text', placeholder: 'https://example.com/pgp-key.txt' },
    { key: 'ack', label: 'Acknowledgments page', type: 'text' },
    { key: 'lang', label: 'Preferred languages', type: 'text', default: 'en, hi' },
    { key: 'canon', label: 'Canonical address of this file', type: 'text', default: 'https://www.example.com/.well-known/security.txt' },
    { key: 'policy', label: 'Disclosure policy', type: 'text', default: 'https://www.example.com/security-policy' },
    { key: 'hiring', label: 'Security jobs page', type: 'text' },
  ],
  generate: (o) => {
    const w: string[] = [];
    const contacts = LINES(o.contact).map((c) => {
      if (/^https:\/\//i.test(c)) return httpUrl(c, 'Contact link').href;
      if (/^http:\/\//i.test(c)) throw new Error('Contact links must use https://.');
      if (/^tel:\+?[\d-]+$/i.test(c)) return c;
      if (/^\+[\d\s()-]{7,}$/.test(c)) return 'tel:' + c.replace(/[\s()]/g, '-').replace(/-+/g, '-');
      return 'mailto:' + email(c.replace(/^mailto:/i, ''), 'Contact');
    });
    if (!contacts.length) throw new Error('At least one contact is required.');
    if (!o.expires) throw new Error('An expiry date is required by RFC 9116.');
    const t = Date.parse(o.expires + 'T23:59:59Z');
    if (!Number.isFinite(t)) throw new Error('The expiry date is not valid.');
    if (t < Date.now()) w.push('The expiry date is in the past, so researchers will treat the file as outdated.');
    if (t > Date.now() + 366 * 864e5) w.push('RFC 9116 recommends an expiry date less than a year away.');
    const link = (k: string, n: string) => {
      const v = s(o[k]);
      if (!v) return [];
      if (/^(openpgp4fpr|dns):/i.test(v) && k === 'enc') return [`${n}: ${v}`];
      const u = httpUrl(v, n);
      if (u.protocol !== 'https:') throw new Error(`${n} must use https://.`);
      return [`${n}: ${u.href}`];
    };
    const langs = s(o.lang).split(/[\s,]+/).filter(Boolean);
    for (const l of langs) if (!/^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i.test(l)) throw new Error(`"${l}" is not a language tag such as en or pt-BR.`);
    const out = [...contacts.map((c) => `Contact: ${c}`), `Expires: ${o.expires}T23:59:59Z`, ...link('enc', 'Encryption'), ...link('ack', 'Acknowledgments'), ...(langs.length ? [`Preferred-Languages: ${langs.join(', ')}`] : []), ...link('canon', 'Canonical'), ...link('policy', 'Policy'), ...link('hiring', 'Hiring')];
    return { text: out.join('\n') + '\n', warnings: w, info: ['Publish it at /.well-known/security.txt over HTTPS with the type text/plain, and renew it before it expires.'] };
  },
});

// ---------------------------------------------------------------------------
// iframe, responsive embed, picture
// ---------------------------------------------------------------------------
/** Loads a remote page only after a click. */
function preview(make: () => HTMLIFrameElement, host: string) {
  const box = h('div', { style: 'margin-top:8px' });
  return panel('Preview', button('Load preview', { icon: 'eye', onClick: () => setChildren(box, make()) }), h('p', { class: 'tk-hint', style: 'margin:8px 0 0' }, `Opens a connection to ${host}. Sites that forbid embedding stay blank.`), box);
}
const SANDBOX = ['allow-scripts', 'allow-same-origin', 'allow-forms', 'allow-popups', 'allow-modals', 'allow-downloads', 'allow-top-navigation-by-user-activation'];
const iframe = genTool({
  filename: 'iframe.html', outputLabel: 'HTML', outRows: 12,
  options: [
    { key: 'src', label: 'Page to embed', type: 'text', default: 'https://example.com/' },
    { key: 'title', label: 'Title (read by screen readers)', type: 'text', default: 'Example page' },
    { key: 'w', label: 'Width (px or %)', type: 'text', default: '100%', width: 'sm' },
    { key: 'h', label: 'Height (px)', type: 'number', default: 450, min: 1, width: 'sm' },
    { key: 'lazy', label: 'Load only when near the screen', type: 'checkbox', default: true },
    { key: 'full', label: 'Allow fullscreen', type: 'checkbox', default: false },
    { key: 'border', label: 'Remove border', type: 'checkbox', default: true },
    { key: 'ref', label: 'Referrer policy', type: 'select', options: [{ value: '', label: 'Default' }, 'no-referrer', 'strict-origin-when-cross-origin', 'origin'], default: '' },
    { key: 'sandbox', label: 'Sandbox (restrict what it can do)', type: 'checkbox', default: true },
    ...SANDBOX.map((x): OptionSpec => ({ key: x, label: x, type: 'checkbox', default: ['allow-scripts', 'allow-forms'].includes(x), showIf: (v) => v.sandbox })),
    { key: 'allow', label: 'Extra permissions (allow)', type: 'text', placeholder: 'camera; microphone', mono: true },
  ],
  generate: (o) => {
    const u = httpUrl(o.src, 'The page to embed');
    const w = s(o.w) || '100%';
    if (!/^\d+(\.\d+)?(px|%)?$/.test(w)) throw new Error('Width must be a number of pixels or a percentage, such as 600 or 100%.');
    if (!Number.isFinite(o.h) || o.h <= 0) throw new Error('Enter a height in pixels.');
    const a: [string, string | null][] = [['src', u.href], ['title', s(o.title)], ['width', w.replace(/px$/, '')], ['height', String(Math.round(o.h))]];
    if (o.lazy) a.push(['loading', 'lazy']);
    if (o.ref) a.push(['referrerpolicy', o.ref]);
    const flags = SANDBOX.filter((x) => o[x]).join(' ');
    if (o.sandbox) a.push(['sandbox', flags]);
    if (s(o.allow)) a.push(['allow', s(o.allow)]);
    if (o.border) a.push(['style', 'border:0']);
    if (o.full) a.push(['allowfullscreen', null]);
    const warn: string[] = [];
    if (!s(o.title)) warn.push('Add a title so screen reader users know what the frame contains.');
    if (u.protocol === 'http:') warn.push('Browsers block http:// frames on https:// pages.');
    if (o.sandbox && o['allow-scripts'] && o['allow-same-origin']) warn.push('allow-scripts with allow-same-origin gives no protection if the page is on your own domain: it can remove the sandbox.');
    return {
      text: `<iframe\n${a.map(([k, v]) => `  ${k}${v === null ? '' : `="${attr(v)}"`}`).join('\n')}\n></iframe>`, warnings: warn,
      element: preview(() => h('iframe', { src: u.href, title: s(o.title) || 'Preview', sandbox: o.sandbox ? flags : 'allow-scripts allow-forms allow-same-origin', referrerpolicy: 'no-referrer', style: `width:100%;height:${Math.min(700, o.h)}px;border:1px solid var(--border);border-radius:var(--radius)` }) as HTMLIFrameElement, u.hostname),
    };
  },
});

function embedUrl(raw: string, o: Record<string, any>): { src: string; allow: string; what: string } {
  const u = httpUrl(raw, 'The video or page address');
  const host = u.hostname.replace(/^(www|m|music)\./, '');
  const tm = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(u.searchParams.get('t') ?? u.searchParams.get('start') ?? '');
  const start = Number.isFinite(o.start) && o.start > 0 ? Math.round(o.start) : tm ? Number(tm[1] ?? 0) * 3600 + Number(tm[2] ?? 0) * 60 + Number(tm[3] ?? 0) : 0;
  let id = '';
  if (host === 'youtu.be') id = u.pathname.slice(1).split('/')[0];
  else if (/^youtube(-nocookie)?\.com$/.test(host)) id = u.searchParams.get('v') ?? /^\/(?:embed|shorts|live|v)\/([^/]+)/.exec(u.pathname)?.[1] ?? '';
  if (id) {
    if (!/^[\w-]{11}$/.test(id)) throw new Error('This YouTube link has no valid 11-character video ID.');
    return { src: `https://www.youtube${o.private ? '-nocookie' : ''}.com/embed/${id}${start ? `?start=${start}` : ''}`, allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share', what: 'YouTube video' };
  }
  if (/^youtube(-nocookie)?\.com$/.test(host)) {
    const pl = u.searchParams.get('list');
    if (!pl || !/^[\w-]+$/.test(pl)) throw new Error('This YouTube address is not a video or a playlist. Channels and search pages cannot be embedded.');
    return { src: `https://www.youtube${o.private ? '-nocookie' : ''}.com/embed/videoseries?list=${pl}`, allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share', what: 'YouTube playlist' };
  }
  const v = /^(?:player\.)?vimeo\.com$/.test(host) ? /\/(?:video\/)?(\d{5,})(?:\/([0-9a-f]+))?/.exec(u.pathname) : null;
  if (v) {
    const q = new URLSearchParams();
    const hash = v[2] ?? u.searchParams.get('h');
    if (hash) q.set('h', hash);
    if (o.private) q.set('dnt', '1');
    return { src: `https://player.vimeo.com/video/${v[1]}${q.size ? `?${q}` : ''}${start ? `#t=${start}s` : ''}`, allow: 'autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media', what: 'Vimeo video' };
  }
  return { src: u.href, allow: 'fullscreen', what: 'Web page' };
}
const embed = genTool({
  filename: 'embed.html', outputLabel: 'HTML', outRows: 14,
  options: [
    { key: 'url', label: 'YouTube, Vimeo or any page address', type: 'text', default: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ' },
    { key: 'title', label: 'Title', type: 'text', default: 'Big Buck Bunny' },
    { key: 'ratio', label: 'Shape', type: 'select', options: [{ value: '16:9', label: '16:9 (video)' }, { value: '9:16', label: '9:16 (vertical)' }, { value: '4:3', label: '4:3' }, { value: '1:1', label: '1:1 (square)' }, { value: '21:9', label: '21:9 (cinema)' }, { value: 'custom', label: 'Custom…' }], default: '16:9' },
    { key: 'rw', label: 'Ratio width', type: 'number', min: 1, default: 3, showIf: (v) => v.ratio === 'custom' }, { key: 'rh', label: 'Ratio height', type: 'number', min: 1, default: 2, showIf: (v) => v.ratio === 'custom' },
    { key: 'max', label: 'Maximum width (px, empty = full)', type: 'number', min: 1, default: 800 },
    { key: 'method', label: 'CSS method', type: 'segmented', options: [{ value: 'modern', label: 'aspect-ratio' }, { value: 'pad', label: 'Padding (old browsers)' }], default: 'modern' },
    { key: 'private', label: 'Privacy mode (fewer cookies)', type: 'checkbox', default: true },
    { key: 'start', label: 'Start at (seconds)', type: 'number', min: 0, placeholder: 'From the link' },
  ],
  generate: (o) => {
    const e = embedUrl(o.url, o);
    const [rw, rh] = o.ratio === 'custom' ? [o.rw, o.rh] : String(o.ratio).split(':').map(Number);
    if (!(rw > 0 && rh > 0)) throw new Error('Both parts of the ratio must be greater than 0.');
    const max = Number.isFinite(o.max) && o.max > 0 ? `max-width:${Math.round(o.max)}px;` : '';
    const base = `src="${attr(e.src)}" title="${attr(s(o.title) || e.what)}" loading="lazy" allow="${e.allow}" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen`;
    const text = o.method === 'modern'
      ? `<iframe ${base}\n  style="display:block;width:100%;${max}aspect-ratio:${rw}/${rh};border:0"></iframe>`
      : `<div style="${max}">\n  <div style="position:relative;height:0;padding-bottom:${+((rh / rw) * 100).toFixed(4)}%">\n    <iframe ${base}\n      style="position:absolute;inset:0;width:100%;height:100%;border:0"></iframe>\n  </div>\n</div>`;
    return {
      text, stats: [{ label: 'Detected', value: e.what }, { label: 'Height at full width', value: max ? `${Math.round((o.max * rh) / rw)} px` : `${+((rh / rw) * 100).toFixed(2)}%` }], warnings: s(o.title) ? [] : ['Add a title for screen reader users.'],
      element: preview(() => h('iframe', { src: e.src, title: s(o.title) || 'Preview', allow: e.allow, referrerpolicy: 'strict-origin-when-cross-origin', sandbox: 'allow-scripts allow-same-origin allow-presentation allow-popups', style: `display:block;width:100%;${max}aspect-ratio:${rw}/${rh};border:0` }) as HTMLIFrameElement, new URL(e.src).hostname),
    };
  },
});

const MIME: Record<string, string> = { avif: 'image/avif', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png' };
const picture = genTool({
  filename: 'picture.html', outputLabel: 'HTML', outRows: 20,
  options: [
    { key: 'pat', label: 'File name pattern', type: 'text', mono: true, default: '/img/hero-{w}.{ext}', hint: '{w} = width, {ext} = format' },
    { key: 'widths', label: 'Widths in pixels', type: 'text', default: '480, 800, 1200, 1600' },
    { key: 'avif', label: 'AVIF', type: 'checkbox', default: true }, { key: 'webp', label: 'WebP', type: 'checkbox', default: true },
    { key: 'fb', label: 'Fallback format', type: 'segmented', options: ['jpg', 'png', 'webp'], default: 'jpg' },
    { key: 'ow', label: 'Original width', type: 'number', min: 1, default: 1600 }, { key: 'oh', label: 'Original height', type: 'number', min: 1, default: 900 },
    { key: 'sizes', label: 'Displayed size', type: 'select', default: 'half', options: [{ value: 'full', label: 'Full width of the screen' }, { value: 'content', label: 'Text column (max 800px)' }, { value: 'half', label: 'Half on desktop, full on phones' }, { value: 'third', label: 'Third on desktop, half on tablets' }, { value: 'custom', label: 'Custom…' }] },
    { key: 'custom', label: 'sizes value', type: 'text', mono: true, default: '(min-width: 1024px) 640px, 100vw', showIf: (v) => v.sizes === 'custom' },
    { key: 'alt', label: 'Alt text', type: 'text', default: 'Hikers on a mountain ridge at sunrise' },
    { key: 'hero', label: 'Main image at the top of the page (load first)', type: 'checkbox', default: false },
  ],
  generate: (o) => {
    const ws = [...new Set(s(o.widths).split(/[\s,]+/).filter(Boolean).map(Number))].sort((a, b) => a - b);
    if (!ws.length || ws.some((x) => !Number.isInteger(x) || x < 1)) throw new Error('Widths must be whole numbers separated by commas.');
    const pat = s(o.pat);
    if (!pat.includes('{w}') || !pat.includes('{ext}')) throw new Error('The pattern needs both {w} and {ext}.');
    if (/\s|,/.test(pat)) throw new Error('File names in srcset cannot contain spaces or commas. Use dashes, or %20.');
    if (!(o.ow > 0 && o.oh > 0)) throw new Error('Enter the original width and height.');
    const sizes = ({ full: '100vw', content: '(min-width: 832px) 800px, 100vw', half: '(min-width: 768px) 50vw, 100vw', third: '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw' } as Record<string, string>)[o.sizes] ?? s(o.custom);
    if (!sizes) throw new Error('Enter a sizes value.');
    const file = (w: number, ext: string) => pat.replaceAll('{w}', String(w)).replaceAll('{ext}', ext);
    const set = (ext: string, ind: string) => ws.map((w) => `${ind}${attr(file(w, ext))} ${w}w`).join(',\n');
    const fm = ['avif', 'webp'].filter((x) => o[x] && x !== o.fb);
    const mid = ws.find((w) => w >= 800) ?? ws[ws.length - 1];
    const top = ws[ws.length - 1];
    const hh = Math.round((top * o.oh) / o.ow);
    const src = fm.map((x) => `  <source\n    type="${MIME[x]}"\n    srcset="\n${set(x, '      ')}\n    "\n    sizes="${attr(sizes)}"\n  >`).join('\n');
    const i = fm.length ? '  ' : '';
    const img = `${i}<img\n${i}  src="${attr(file(mid, o.fb))}"\n${i}  srcset="\n${set(o.fb, i + '    ')}\n${i}  "\n${i}  sizes="${attr(sizes)}"\n${i}  width="${top}" height="${hh}"\n${i}  alt="${attr(s(o.alt))}"\n${i}  ${o.hero ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"\n${i}>`;
    const files = [...fm, o.fb].flatMap((x) => ws.map((w) => [file(w, x), `${w} × ${Math.round((w * o.oh) / o.ow)}`]));
    return {
      text: fm.length ? `<picture>\n${src}\n${img}\n</picture>` : img,
      warnings: [...(s(o.alt) ? [] : ['Empty alt text means the image is decorative and screen readers skip it.']), ...(top > o.ow ? [`${top}px is wider than the original (${o.ow}px): do not enlarge images.`] : [])],
      element: panel(`Files to create (${files.length})`, table(['File', 'Size in px'], files)),
    };
  },
});

export default {
  'email-obfuscator': obfuscator,
  'mailto-link-generator': mailto,
  'tel-link-generator': tel,
  'app-manifest-generator': manifest,
  'service-worker-generator': sw,
  'ads-txt-generator': ads,
  'humans-txt-generator': humans,
  'security-txt-generator': securityTxt,
  'iframe-generator': iframe,
  'responsive-embed-generator': embed,
  'picture-tag-generator': picture,
} satisfies ToolModuleDefault;
