import type { ToolModuleDefault } from '../types';
import { h, badge, kv, panel, statGrid, notice } from '../../lib/ui';
import type { OptionSpec } from '../../lib/options';
import { genTool, inspectTool, httpUrl, issue, issueList, tablePanel, textPanel } from './_web-common';
import { base64ToBytes, bytesToBase64, utf8, utf8Decode } from './_dev';

// ---------------------------------------------------------------------------
// Header output formats
// ---------------------------------------------------------------------------
type Header = [string, string];
const FORMATS = [
  { value: 'raw', label: 'Plain HTTP headers' },
  { value: 'nginx', label: 'Nginx' },
  { value: 'apache', label: 'Apache / .htaccess' },
  { value: 'express', label: 'Express (Node.js)' },
  { value: 'netlify', label: 'Netlify / Cloudflare Pages (_headers)' },
  { value: 'vercel', label: 'Vercel (vercel.json)' },
  { value: 'iis', label: 'IIS (web.config)' },
];
const formatOpt = (extra: { value: string; label: string }[] = []): OptionSpec => ({
  key: 'format', label: 'Output format', type: 'select', options: [...FORMATS, ...extra], default: 'raw',
});
const FILE: Record<string, string> = {
  raw: 'headers.txt', nginx: 'headers.conf', apache: 'htaccess.txt', express: 'headers.js', netlify: '_headers', vercel: 'vercel.json', iis: 'web.config', meta: 'meta.html',
};
const xmlAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function renderHeaders(list: Header[], format: string): string {
  const q = (s: string) => s.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  switch (format) {
    case 'nginx':
      return list.map(([k, v]) => `add_header ${k} "${q(v)}" always;`).join('\n');
    case 'apache':
      return ['<IfModule mod_headers.c>', ...list.map(([k, v]) => `  Header always set ${k} "${q(v).replace(/%/g, '%%')}"`), '</IfModule>'].join('\n');
    case 'express':
      return ['app.use((req, res, next) => {', '  res.set({', ...list.map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)},`), '  });', '  next();', '});'].join('\n');
    case 'netlify':
      return ['/*', ...list.map(([k, v]) => `  ${k}: ${v}`)].join('\n');
    case 'vercel':
      return JSON.stringify({ headers: [{ source: '/(.*)', headers: list.map(([key, value]) => ({ key, value })) }] }, null, 2);
    case 'iis':
      return ['<configuration>', '  <system.webServer>', '    <httpProtocol>', '      <customHeaders>', ...list.map(([k, v]) => `        <add name="${k}" value="${xmlAttr(v)}" />`), '      </customHeaders>', '    </httpProtocol>', '  </system.webServer>', '</configuration>'].join('\n');
    default:
      return list.map(([k, v]) => `${k}: ${v}`).join('\n');
  }
}

// ---------------------------------------------------------------------------
// CSP
// ---------------------------------------------------------------------------
const CSP_DIRS: [string, string, string][] = [
  ['default-src', "'self'", 'Fallback for every fetch directive left empty'],
  ['script-src', '', 'JavaScript'],
  ['style-src', '', 'Stylesheets'],
  ['img-src', "'self' data:", 'Images and favicons'],
  ['font-src', '', 'Web fonts'],
  ['connect-src', '', 'fetch, XHR, WebSocket, EventSource'],
  ['frame-src', '', 'Pages you embed in iframes'],
  ['media-src', '', 'Audio and video'],
  ['worker-src', '', 'Web and service workers'],
  ['object-src', "'none'", 'Plugins such as <object> and <embed>'],
  ['base-uri', "'self'", 'Allowed values for <base href>'],
  ['form-action', "'self'", 'Where forms may submit'],
  ['frame-ancestors', "'none'", 'Who may embed your pages (clickjacking)'],
];
const CSP_KEYWORDS = /^(self|none|unsafe-inline|unsafe-eval|unsafe-hashes|strict-dynamic|report-sample|wasm-unsafe-eval|inline-speculation-rules|nonce-.+|sha(256|384|512)-.+)$/i;
const SERVICES: Record<string, { label: string; add: Record<string, string> }> = {
  gfonts: { label: 'Google Fonts', add: { 'style-src': 'https://fonts.googleapis.com', 'font-src': 'https://fonts.gstatic.com' } },
  ga: {
    label: 'Google Analytics (without ads features)',
    add: {
      'script-src': 'https://www.googletagmanager.com',
      'img-src': 'https://www.googletagmanager.com https://*.google-analytics.com',
      'connect-src': 'https://www.googletagmanager.com https://*.google-analytics.com https://*.google.com',
    },
  },
  yt: { label: 'YouTube embeds', add: { 'frame-src': 'https://www.youtube.com https://www.youtube-nocookie.com' } },
  stripe: { label: 'Stripe.js', add: { 'script-src': 'https://js.stripe.com https://*.js.stripe.com', 'frame-src': 'https://js.stripe.com https://*.js.stripe.com https://hooks.stripe.com', 'connect-src': 'https://api.stripe.com' } },
};
const splitSources = (s: string, dir: string) => {
  if (/[;,]/.test(s)) throw new Error(`${dir}: separate sources with spaces, not commas or semicolons.`);
  return s.trim().split(/\s+/).filter(Boolean).map((t) => (CSP_KEYWORDS.test(t) ? `'${t}'` : t));
};

const csp = genTool({
  filename: 'csp.txt',
  outputLabel: 'Content-Security-Policy',
  options: [
    formatOpt([{ value: 'meta', label: 'HTML <meta> tag' }]),
    { key: 'reportOnly', label: 'Report-Only mode (test without blocking)', type: 'checkbox', default: false },
    ...Object.entries(SERVICES).map(([k, s]): OptionSpec => ({ key: 'svc_' + k, label: `Allow ${s.label}`, type: 'checkbox', default: k === 'gfonts' })),
    ...CSP_DIRS.map(([k, d, hint]): OptionSpec => ({ key: k, label: k, type: 'text', default: d, mono: true, hint })),
    { key: 'upgrade', label: 'Upgrade insecure requests (http → https)', type: 'checkbox', default: true },
    { key: 'report', label: 'Report endpoint (optional)', type: 'text', placeholder: '/csp-reports', mono: true },
  ],
  generate: (o) => {
    const dirs: Record<string, string[]> = {};
    for (const [k] of CSP_DIRS) {
      const s = splitSources(String(o[k] ?? ''), k);
      if (s.length) dirs[k] = s;
    }
    for (const [k, s] of Object.entries(SERVICES)) {
      if (!o['svc_' + k]) continue;
      for (const [dir, add] of Object.entries(s.add)) {
        // A new directive replaces the default-src fallback, so start from it.
        const base = (dirs[dir] ?? dirs['default-src'] ?? []).filter((x) => x !== "'none'");
        dirs[dir] = [...new Set([...base, ...add.split(' ')])];
      }
    }
    const warnings: string[] = [];
    const script = dirs['script-src'] ?? dirs['default-src'] ?? [];
    const hasNonce = script.some((x) => /^'(nonce|sha\d+)-/.test(x));
    if (!script.length) warnings.push('No script-src or default-src: scripts from anywhere are allowed.');
    if (script.includes("'unsafe-inline'") && !hasNonce) warnings.push("'unsafe-inline' in script-src removes most of the protection against XSS. Use a nonce or hash instead.");
    if (script.includes("'unsafe-eval'")) warnings.push("'unsafe-eval' lets strings run as code. Remove it if your libraries do not need it.");
    if (script.some((x) => ['*', 'http:', 'https:', 'data:'].includes(x)) && !script.includes("'strict-dynamic'")) warnings.push('script-src allows any host or data: URLs, which an attacker can use to load a script.');
    if (script.includes("'strict-dynamic'") && !hasNonce) warnings.push("'strict-dynamic' needs a nonce or hash; without one every script is blocked.");
    if (!dirs['object-src'] && !dirs['default-src']?.includes("'none'")) warnings.push("Set object-src to 'none' unless you still embed plugins.");
    if (!dirs['base-uri']) warnings.push("base-uri does not fall back to default-src. Set it to 'self' or 'none'.");
    for (const [k, v] of Object.entries(dirs)) if (v.includes("'none'") && v.length > 1) warnings.push(`${k}: 'none' is ignored when other sources are listed.`);
    const info: string[] = [];
    if (o.svc_ga && !hasNonce && !script.includes("'unsafe-inline'")) info.push('The Google tag snippet is inline: give it a nonce or hash, or move it into its own .js file.');
    if (Object.keys(SERVICES).some((k) => o['svc_' + k])) info.push('Service presets cover a normal setup. Providers change their hosts, so compare them with the provider’s own CSP page and test in Report-Only mode first.');
    const meta = o.format === 'meta';
    if (meta) {
      if (dirs['frame-ancestors'] || o.report) warnings.push('frame-ancestors and reporting do not work in a <meta> tag and were left out. Send them as an HTTP header.');
      delete dirs['frame-ancestors'];
      if (o.reportOnly) throw new Error('Report-Only mode only works as an HTTP header. Pick another output format.');
    }
    const parts = Object.entries(dirs).map(([k, v]) => `${k} ${v.join(' ')}`);
    if (o.upgrade && !o.reportOnly) parts.push('upgrade-insecure-requests');
    const report = String(o.report ?? '').trim();
    const list: Header[] = [];
    if (report && !meta) {
      if (/[;,\s"]/.test(report)) throw new Error('The report endpoint must be a single URL without spaces, commas or semicolons.');
      parts.push(`report-uri ${report}`, 'report-to csp-endpoint');
      list.push(['Reporting-Endpoints', `csp-endpoint="${report}"`]);
    }
    if (!parts.length) throw new Error('Fill in at least one directive.');
    const policy = parts.join('; ');
    list.push([o.reportOnly ? 'Content-Security-Policy-Report-Only' : 'Content-Security-Policy', policy]);
    return {
      text: meta ? `<meta http-equiv="Content-Security-Policy" content="${xmlAttr(policy)}">` : renderHeaders(list, o.format),
      filename: FILE[o.format], warnings, info,
      stats: [{ label: 'Directives', value: parts.length }, { label: 'Policy length', value: `${policy.length} chars` }],
    };
  },
});

// ---------------------------------------------------------------------------
// CORS
// ---------------------------------------------------------------------------
const TOKEN = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/;
const tokens = (s: string, what: string) => {
  const l = s.split(/[\s,]+/).filter(Boolean);
  for (const t of l) if (!TOKEN.test(t)) throw new Error(`${what}: "${t}" is not a valid name.`);
  return [...new Set(l)];
};
const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD'];
const cors = genTool({
  filename: 'cors.txt',
  outputLabel: 'CORS configuration',
  options: [
    { key: 'format', label: 'Output format', type: 'select', options: [{ value: 'raw', label: 'Response headers' }, { value: 'nginx', label: 'Nginx' }, { value: 'apache', label: 'Apache / .htaccess' }, { value: 'express', label: 'Express (Node.js)' }], default: 'nginx' },
    { key: 'any', label: 'Allow any origin (*)', type: 'checkbox', default: false },
    { key: 'origins', label: 'Allowed origins (one per line)', type: 'textarea', rows: 3, mono: true, default: 'https://app.example.com\nhttps://www.example.com', showIf: (v) => !v.any },
    ...METHODS.map((m): OptionSpec => ({ key: 'm_' + m, label: m, type: 'checkbox', default: ['GET', 'POST', 'PUT', 'DELETE'].includes(m) })),
    { key: 'headers', label: 'Allowed request headers', type: 'text', default: 'Content-Type, Authorization', mono: true },
    { key: 'expose', label: 'Exposed response headers', type: 'text', default: '', placeholder: 'X-Total-Count', mono: true },
    { key: 'cred', label: 'Allow cookies and credentials', type: 'checkbox', default: false },
    { key: 'maxAge', label: 'Cache preflight for (seconds)', type: 'number', default: 7200, min: 0 },
  ],
  generate: (o) => {
    if (o.any && o.cred) throw new Error('Browsers reject "*" together with credentials. List the exact origins instead.');
    const origins: string[] = [];
    if (!o.any) {
      for (const line of String(o.origins).split(/[\s,]+/).filter(Boolean)) origins.push(httpUrl(line, `Origin "${line}"`).origin);
      if (!origins.length) throw new Error('Enter at least one allowed origin.');
    }
    const uniq = [...new Set(origins)];
    const methods = [...METHODS.filter((m) => o['m_' + m]), 'OPTIONS'];
    const allow = tokens(String(o.headers), 'Allowed headers');
    const expose = tokens(String(o.expose), 'Exposed headers');
    const age = Number.isFinite(o.maxAge) && o.maxAge >= 0 ? Math.round(o.maxAge) : null;
    const warnings: string[] = [];
    if (age && age > 7200) warnings.push('Chrome caps preflight caching at 7200 seconds (2 hours) and Firefox at 86400 seconds.');
    if (o.any) warnings.push('Any website can read these responses. Only use this for public data.');
    const pre: Header[] = [['Access-Control-Allow-Methods', methods.join(', ')]];
    if (allow.length) pre.push(['Access-Control-Allow-Headers', allow.join(', ')]);
    if (age !== null) pre.push(['Access-Control-Max-Age', String(age)]);
    const common: Header[] = [];
    if (o.cred) common.push(['Access-Control-Allow-Credentials', 'true']);
    if (!o.any) common.push(['Vary', 'Origin']);
    const real: Header[] = expose.length ? [['Access-Control-Expose-Headers', expose.join(', ')]] : [];
    const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    let text = '';
    if (o.format === 'raw') {
      const lines = (l: Header[]) => l.map(([k, v]) => `${k}: ${v}`).join('\n');
      const org: Header = ['Access-Control-Allow-Origin', o.any ? '*' : uniq[0]];
      text = `# Preflight response (OPTIONS, status 204)\n${lines([org, ...common, ...pre])}\n\n# Actual response\n${lines([org, ...common, ...real])}`;
      if (uniq.length > 1) warnings.push('Only one origin may be sent per response. Compare the request Origin with your list and echo the match; the Nginx, Apache and Express formats do this.');
    } else if (o.format === 'nginx') {
      const v = o.any ? '"*"' : '$cors_origin';
      const add = (l: Header[], ind: string) => l.map(([k, x]) => `${ind}add_header ${k} "${x}" always;`).join('\n');
      const map = o.any ? '' : `# In the http { } block\nmap $http_origin $cors_origin {\n  default "";\n${uniq.map((x) => `  "${x}" $http_origin;`).join('\n')}\n}\n\n`;
      const act = [...common, ...real];
      text = `${map}# In your server { } block\nlocation /api/ {\n  if ($request_method = OPTIONS) {\n    add_header Access-Control-Allow-Origin ${v} always;\n${add([...common, ...pre], '    ')}\n    return 204;\n  }\n\n  add_header Access-Control-Allow-Origin ${v} always;\n${act.length ? add(act, '  ') + '\n' : ''}\n  # proxy_pass http://127.0.0.1:3000;\n}`;
    } else if (o.format === 'apache') {
      const l = [...common.filter(([k]) => k !== 'Vary'), ...pre, ...real];
      text = [
        '<IfModule mod_headers.c>',
        ...(o.any
          ? ['  Header always set Access-Control-Allow-Origin "*"', ...l.map(([k, v]) => `  Header always set ${k} "${v}"`)]
          : [
              `  SetEnvIf Origin "^(${uniq.map(esc).join('|')})$" CORS_ORIGIN=$1`,
              '  Header always set Access-Control-Allow-Origin "%{CORS_ORIGIN}e" env=CORS_ORIGIN',
              ...l.map(([k, v]) => `  Header always set ${k} "${v}" env=CORS_ORIGIN`),
              '  Header always merge Vary "Origin"',
            ]),
        '</IfModule>', '', '# Answer preflight requests with 204', '<IfModule mod_rewrite.c>', '  RewriteEngine On', '  RewriteCond %{REQUEST_METHOD} =OPTIONS', '  RewriteRule ^ - [R=204,L]', '</IfModule>',
      ].join('\n');
    } else {
      const set = (l: Header[], ind: string) => l.map(([k, v]) => `${ind}res.set(${JSON.stringify(k)}, ${JSON.stringify(v)});`).join('\n');
      text = `${o.any ? '' : `const allowedOrigins = new Set(${JSON.stringify(uniq)});\n\n`}app.use((req, res, next) => {\n${
        o.any
          ? "  res.set('Access-Control-Allow-Origin', '*');\n"
          : `  res.vary('Origin');\n  const origin = req.get('Origin');\n  if (!allowedOrigins.has(origin)) return next();\n  res.set('Access-Control-Allow-Origin', origin);\n`
      }${set([...common.filter(([k]) => k !== 'Vary'), ...real], '  ')}${common.length > (o.any ? 0 : 1) || real.length ? '\n' : ''}  if (req.method === 'OPTIONS') {\n${set(pre, '    ')}\n    return res.sendStatus(204);\n  }\n  next();\n});`;
    }
    return { text, filename: { raw: 'cors-headers.txt', nginx: 'cors.conf', apache: 'htaccess.txt', express: 'cors.js' }[o.format as string], warnings };
  },
});

// ---------------------------------------------------------------------------
// Security headers
// ---------------------------------------------------------------------------
const security = genTool({
  filename: 'security-headers.txt',
  outputLabel: 'Security headers',
  options: [
    formatOpt(),
    { key: 'hsts', label: 'Strict-Transport-Security', type: 'select', default: '31536000', options: [{ value: '', label: 'Off' }, { value: '300', label: '5 minutes (first test)' }, { value: '2592000', label: '30 days' }, { value: '31536000', label: '1 year' }, { value: '63072000', label: '2 years' }] },
    { key: 'sub', label: 'HSTS: include subdomains', type: 'checkbox', default: true, showIf: (v) => !!v.hsts },
    { key: 'preload', label: 'HSTS: preload', type: 'checkbox', default: false, showIf: (v) => !!v.hsts },
    { key: 'csp', label: 'Content-Security-Policy', type: 'text', mono: true, default: "default-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'self'", hint: 'Use the CSP generator for a full policy' },
    { key: 'nosniff', label: 'X-Content-Type-Options: nosniff', type: 'checkbox', default: true },
    { key: 'xfo', label: 'X-Frame-Options', type: 'select', options: [{ value: '', label: 'Off' }, 'SAMEORIGIN', 'DENY'], default: 'SAMEORIGIN' },
    { key: 'ref', label: 'Referrer-Policy', type: 'select', default: 'strict-origin-when-cross-origin', options: [{ value: '', label: 'Off' }, 'no-referrer', 'same-origin', 'origin', 'strict-origin', 'origin-when-cross-origin', 'strict-origin-when-cross-origin', 'no-referrer-when-downgrade', 'unsafe-url'] },
    { key: 'pp', label: 'Block camera, microphone, geolocation', type: 'checkbox', default: true },
    { key: 'coop', label: 'Cross-Origin-Opener-Policy', type: 'select', options: [{ value: '', label: 'Off' }, 'same-origin', 'same-origin-allow-popups'], default: 'same-origin' },
    { key: 'corp', label: 'Cross-Origin-Resource-Policy', type: 'select', options: [{ value: '', label: 'Off' }, 'same-origin', 'same-site', 'cross-origin'], default: 'same-origin' },
    { key: 'coep', label: 'Cross-Origin-Embedder-Policy', type: 'select', options: [{ value: '', label: 'Off' }, 'require-corp', 'credentialless'], default: '' },
  ],
  generate: (o) => {
    const l: Header[] = [];
    const warnings: string[] = [];
    if (o.hsts) {
      l.push(['Strict-Transport-Security', `max-age=${o.hsts}${o.sub ? '; includeSubDomains' : ''}${o.preload ? '; preload' : ''}`]);
      if (o.preload && (!o.sub || Number(o.hsts) < 31536000)) warnings.push('The HSTS preload list needs includeSubDomains and at least 1 year of max-age.');
      if (o.preload) warnings.push('Preloading is hard to undo. Every subdomain must work over HTTPS first.');
    }
    const c = String(o.csp ?? '').trim();
    if (/[\r\n]/.test(c)) throw new Error('The policy must be on one line.');
    if (c) l.push(['Content-Security-Policy', c]);
    if (o.nosniff) l.push(['X-Content-Type-Options', 'nosniff']);
    if (o.xfo) l.push(['X-Frame-Options', o.xfo]);
    if (o.ref) l.push(['Referrer-Policy', o.ref]);
    if (o.ref === 'unsafe-url') warnings.push('unsafe-url sends full page addresses, including query strings, to every site you link to.');
    if (o.pp) l.push(['Permissions-Policy', 'camera=(), microphone=(), geolocation=()']);
    if (o.coop) l.push(['Cross-Origin-Opener-Policy', o.coop]);
    if (o.corp) l.push(['Cross-Origin-Resource-Policy', o.corp]);
    if (o.coep) {
      l.push(['Cross-Origin-Embedder-Policy', o.coep]);
      if (o.coep === 'require-corp') warnings.push('require-corp blocks images, scripts and iframes from other sites unless they send CORP or CORS headers.');
    }
    if (o.corp && o.corp !== 'cross-origin') warnings.push(`CORP ${o.corp} stops other sites from embedding your images and files. Choose cross-origin for a public CDN.`);
    if (!l.length) throw new Error('Turn on at least one header.');
    return { text: renderHeaders(l, o.format), filename: FILE[o.format], warnings, stats: [{ label: 'Headers', value: l.length }] };
  },
});

// ---------------------------------------------------------------------------
// Permissions-Policy
// ---------------------------------------------------------------------------
const FEATURES: [string, string, string][] = [
  ['camera', 'Camera', 'none'], ['microphone', 'Microphone', 'none'], ['geolocation', 'Location', 'none'],
  ['display-capture', 'Screen capture', 'none'], ['payment', 'Payment Request', 'none'], ['usb', 'WebUSB', 'none'],
  ['bluetooth', 'Web Bluetooth', ''], ['serial', 'Web Serial', ''], ['hid', 'WebHID', ''], ['midi', 'Web MIDI', ''],
  ['fullscreen', 'Fullscreen', 'self'], ['autoplay', 'Autoplay', ''], ['picture-in-picture', 'Picture-in-picture', ''], ['encrypted-media', 'Encrypted media (DRM)', ''],
  ['accelerometer', 'Accelerometer', ''], ['gyroscope', 'Gyroscope', ''], ['magnetometer', 'Magnetometer', ''],
  ['screen-wake-lock', 'Screen wake lock', ''], ['web-share', 'Web Share', ''], ['clipboard-read', 'Clipboard read', ''], ['clipboard-write', 'Clipboard write', ''],
  ['publickey-credentials-get', 'Passkeys (WebAuthn get)', ''], ['idle-detection', 'Idle detection', ''], ['xr-spatial-tracking', 'WebXR', ''], ['browsing-topics', 'Topics API (retired by Google)', ''],
];
const permissions = genTool({
  filename: 'permissions-policy.txt',
  outputLabel: 'Permissions-Policy',
  options: [
    formatOpt([{ value: 'iframe', label: 'iframe allow attribute' }]),
    { key: 'origins', label: 'Trusted origins (for "Site + origins")', type: 'textarea', rows: 2, mono: true, default: 'https://widgets.example.com' },
    ...FEATURES.map(([k, label, d]): OptionSpec => ({
      key: k, label: `${label} (${k})`, type: 'select', default: d,
      options: [{ value: '', label: 'Browser default (not listed)' }, { value: 'none', label: 'Block everywhere' }, { value: 'self', label: 'This site only' }, { value: 'list', label: 'Site + origins' }, { value: 'all', label: 'Allow all' }],
    })),
  ],
  generate: (o) => {
    const need = FEATURES.some(([k]) => o[k] === 'list');
    const origins = need ? String(o.origins).split(/[\s,]+/).filter(Boolean).map((x) => httpUrl(x, `Origin "${x}"`).origin) : [];
    if (need && !origins.length) throw new Error('Enter at least one trusted origin.');
    const chosen = FEATURES.filter(([k]) => o[k]);
    if (!chosen.length) throw new Error('Choose a setting for at least one feature.');
    if (o.format === 'iframe') {
      const v = chosen.map(([k]) => `${k} ${{ none: "'none'", self: "'self'", list: `'self' ${origins.join(' ')}`, all: '*' }[o[k] as string]}`).join('; ');
      return { text: `<iframe src="https://example.com" title="Example" allow="${v}"></iframe>`, filename: 'iframe.html', info: ["In an iframe, 'self' means your page, and the allow attribute can never grant more than the page itself has."] };
    }
    const v = chosen.map(([k]) => `${k}=${{ none: '()', self: '(self)', list: `(self ${origins.map((x) => `"${x}"`).join(' ')})`, all: '*' }[o[k] as string]}`).join(', ');
    return { text: renderHeaders([['Permissions-Policy', v]], o.format), filename: FILE[o.format], stats: [{ label: 'Features set', value: chosen.length }, { label: 'Blocked', value: chosen.filter(([k]) => o[k] === 'none').length }], info: ['Browsers ignore feature names they do not know, though some log a console message. Support differs: Chromium browsers read this header, Firefox and Safari mostly follow only the iframe allow attribute.'] };
  },
});

// ---------------------------------------------------------------------------
// Cache-Control
// ---------------------------------------------------------------------------
const PRESET: Record<string, string> = {
  immutable: 'public, max-age=31536000, immutable',
  html: 'no-cache',
  images: 'public, max-age=86400, stale-while-revalidate=604800',
  api: 'private, no-store',
  cdn: 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
};
const dur = (s: number): string => {
  for (const [n, w] of [[31536000, 'year'], [604800, 'week'], [86400, 'day'], [3600, 'hour'], [60, 'minute']] as [number, string][]) if (s >= n && s % n === 0) return `${s / n} ${w}${s / n === 1 ? '' : 's'}`;
  if (s > 86400) return `about ${Math.round(s / 86400)} days`;
  return `${s} second${s === 1 ? '' : 's'}`;
};
const custom = (v: any) => v.preset === 'custom';
const cache = genTool({
  filename: 'cache-control.txt',
  outputLabel: 'Cache-Control',
  options: [
    formatOpt(),
    { key: 'preset', label: 'Content type', type: 'select', default: 'immutable', options: [{ value: 'immutable', label: 'Hashed assets (app.3f2a.js)' }, { value: 'html', label: 'HTML pages' }, { value: 'images', label: 'Images that rarely change' }, { value: 'cdn', label: 'Pages cached on a CDN' }, { value: 'api', label: 'Private or sensitive data' }, { value: 'custom', label: 'Custom…' }] },
    { key: 'store', label: 'Who may store it', type: 'select', showIf: custom, default: 'public', options: [{ value: 'public', label: 'Anyone (public)' }, { value: 'private', label: 'Browser only (private)' }, { value: 'no-store', label: 'Nobody (no-store)' }] },
    { key: 'maxAge', label: 'max-age (seconds)', type: 'number', min: 0, default: 3600, showIf: custom },
    { key: 's', label: 's-maxage: CDN lifetime (seconds)', type: 'number', min: 0, showIf: custom },
    { key: 'swr', label: 'stale-while-revalidate (seconds)', type: 'number', min: 0, showIf: custom },
    { key: 'sie', label: 'stale-if-error (seconds)', type: 'number', min: 0, showIf: custom },
    { key: 'no-cache', label: 'no-cache (always revalidate)', type: 'checkbox', showIf: custom },
    { key: 'must-revalidate', label: 'must-revalidate', type: 'checkbox', showIf: custom },
    { key: 'no-transform', label: 'no-transform', type: 'checkbox', showIf: custom },
    { key: 'immutable', label: 'immutable', type: 'checkbox', showIf: custom },
  ],
  generate: (o) => {
    let value = PRESET[o.preset];
    const warnings: string[] = [];
    if (custom(o)) {
      const parts: string[] = [];
      const num = (k: string, name: string) => {
        if (!Number.isFinite(o[k])) return;
        if (o[k] < 0) throw new Error(`${name} cannot be negative.`);
        parts.push(`${name}=${Math.round(o[k])}`);
      };
      if (o.store === 'no-store') {
        parts.push('no-store');
        warnings.push('no-store overrides every other caching directive, so the rest was left out.');
      } else {
        parts.push(o.store);
        if (o['no-cache']) parts.push('no-cache');
        num('maxAge', 'max-age'); num('s', 's-maxage'); num('swr', 'stale-while-revalidate'); num('sie', 'stale-if-error');
        for (const k of ['must-revalidate', 'no-transform', 'immutable']) if (o[k]) parts.push(k);
        if (o['no-cache'] && o.maxAge > 0) warnings.push('no-cache makes the browser revalidate every time, so max-age has no real effect.');
        if (o.store === 'private' && Number.isFinite(o.s)) warnings.push('s-maxage only applies to shared caches, which may not store private responses.');
        if (o['must-revalidate'] && (Number.isFinite(o.swr) || Number.isFinite(o.sie))) warnings.push('must-revalidate forbids serving stale content, so the stale-* directives are ignored.');
        if (o.immutable && !(o.maxAge >= 86400)) warnings.push('immutable is meant for long lifetimes and file names that change with the content.');
      }
      value = parts.join(', ');
    }
    const explain: string[] = [];
    for (const d of value.split(', ')) {
      const [k, n] = d.split('=');
      const t: Record<string, string> = {
        public: 'Browsers and shared caches (CDN, proxy) may store the response.', private: 'Only the visitor’s own browser may store it.', 'no-store': 'Nothing may be stored; every view downloads it again.',
        'no-cache': 'It may be stored, but must be checked with the server (ETag / Last-Modified) before each use.', 'max-age': `Fresh in browsers for ${dur(Number(n))}.`, 's-maxage': `Fresh on CDNs and proxies for ${dur(Number(n))}.`,
        'stale-while-revalidate': `After it expires, the old copy may be shown for ${dur(Number(n))} while a new one loads in the background.`, 'stale-if-error': `The old copy may be used for ${dur(Number(n))} if the server fails.`,
        'must-revalidate': 'Once expired it must be checked before use.', 'no-transform': 'Proxies may not recompress or change it.', immutable: 'While it is fresh, browsers that support it (Firefox, Safari) do not re-check it even on reload.',
      };
      explain.push(`${d}\u0000${t[k] ?? ''}`);
    }
    return { text: renderHeaders([['Cache-Control', value]], o.format), filename: FILE[o.format], warnings, element: panel('What it means', kv(explain.map((x) => x.split('\u0000') as [string, string]))) };
  },
});

// ---------------------------------------------------------------------------
// Cookies
// ---------------------------------------------------------------------------
const decode = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};
const unquote = (s: string) => (/^".*"$/.test(s) ? s.slice(1, -1) : s);
const describeValue = (v: string) => {
  const d = decode(unquote(v));
  if (/^eyJ[\w-]+\.[\w-]+\.[\w-]*$/.test(d)) return 'JWT';
  if (/^[[{]/.test(d)) {
    try {
      JSON.parse(d);
      return 'JSON';
    } catch { /* not JSON */ }
  }
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(d)) return 'UUID';
  if (/^1\d{9}$/.test(d)) return 'Unix time: ' + new Date(Number(d) * 1000).toISOString();
  if (/^-?\d+(\.\d+)?$/.test(d)) return 'Number';
  return d !== v ? 'URL-encoded text' : 'Text';
};
const cookieParser = inspectTool({
  label: 'Cookie header',
  sample: 'Cookie: session_id=3f9a1c77-0b1e-4d5a-9c1f-2b7a4e6d8f10; theme=dark; prefs=%7B%22lang%22%3A%22en%22%2C%22tz%22%3A%22Asia%2FKolkata%22%7D; last_seen=1767225600',
  placeholder: 'name=value; name2=value2',
  accept: false, rows: 5,
  run: (s) => {
    const pairs = s.replace(/^\s*cookie\s*:/i, '').replace(/[\r\n]+/g, ';').split(';').map((x) => x.trim()).filter(Boolean).map((x) => {
      const i = x.indexOf('=');
      return { name: i < 0 ? '' : x.slice(0, i).trim(), raw: i < 0 ? x : x.slice(i + 1).trim() };
    });
    if (!pairs.length) throw new Error('No cookies found.');
    const names = pairs.map((p) => p.name);
    const dup = [...new Set(names.filter((n, i) => names.indexOf(n) !== i))];
    const obj: [string, string][] = pairs.map((p) => [p.name || '(no name)', decode(unquote(p.raw))]);
    const size = new TextEncoder().encode(pairs.map((p) => `${p.name}=${p.raw}`).join('; ')).length;
    return [
      statGrid([{ label: 'Cookies', value: pairs.length }, { label: 'Header size', value: `${size} bytes` }]),
      dup.length ? notice(`Sent more than once: ${dup.join(', ')}. This usually means the same cookie exists for two paths or domains.`, 'warn') : null,
      size > 8000 ? notice('Many servers reject request headers above 8 KB.', 'warn') : null,
      tablePanel('Cookies', ['Name', 'Decoded value', 'Looks like', 'Bytes'], pairs.map((p) => [h('b', null, p.name || '(no name)'), h('span', { class: 'dv-break' }, decode(unquote(p.raw))), describeValue(p.raw), utf8(p.raw).length]), 'cookies.csv'),
      textPanel('As JSON', JSON.stringify(Object.fromEntries(obj), null, 2), 'cookies.json', 'application/json'),
    ];
  },
});

const setCookie = inspectTool({
  label: 'Set-Cookie headers (one per line)',
  sample: 'Set-Cookie: __Host-session=a81c90f2; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=3600\nSet-Cookie: tracking=xyz; Domain=.example.com; Expires=Fri, 31 Dec 2027 23:59:59 GMT; SameSite=None',
  accept: false, rows: 5,
  run: (s) => s.split(/\r?\n/).map((x) => x.trim()).filter(Boolean).map((line) => {
    const parts = line.replace(/^set-cookie\s*:/i, '').split(';').map((x) => x.trim()).filter(Boolean);
    const eq = (parts[0] ?? '').indexOf('=');
    if (eq < 0) return issue('bad', 'A cookie must start with name=value.', line);
    const name = parts[0].slice(0, eq).trim(), value = parts[0].slice(eq + 1).trim();
    const at: Record<string, string> = {};
    const unknown: string[] = [];
    for (const p of parts.slice(1)) {
      const i = p.indexOf('=');
      const k = (i < 0 ? p : p.slice(0, i)).trim().toLowerCase();
      at[k] = i < 0 ? '' : p.slice(i + 1).trim();
      if (!['path', 'domain', 'expires', 'max-age', 'secure', 'httponly', 'samesite', 'partitioned', 'priority'].includes(k)) unknown.push(p);
    }
    const has = (k: string) => k in at;
    const out: HTMLElement[] = [];
    const bad = (t: string) => out.push(issue('bad', t)), warn = (t: string) => out.push(issue('warn', t));
    const ss = (at.samesite ?? '').toLowerCase();
    if (ss === 'none' && !has('secure')) bad('SameSite=None needs Secure. Browsers reject this cookie.');
    if (has('samesite') && !['lax', 'strict', 'none'].includes(ss)) warn(`SameSite=${at.samesite} is not a known value and falls back to the browser default.`);
    if (/^__secure-/i.test(name) && !has('secure')) bad('The __Secure- prefix needs the Secure attribute.');
    if (/^__host-/i.test(name) && (!has('secure') || at.path !== '/' || has('domain'))) bad('The __Host- prefix needs Secure, Path=/ and no Domain.');
    if (at.path && !at.path.startsWith('/')) warn(`Path=${at.path} does not start with / and is ignored.`);
    if (has('partitioned') && !has('secure')) bad('Partitioned needs Secure.');
    if (!has('samesite')) warn('No SameSite: Chromium browsers treat it as Lax. Set it explicitly.');
    if (!has('httponly')) warn('No HttpOnly: JavaScript can read this cookie. Add it for session cookies.');
    if (!has('secure') && ss !== 'none') warn('No Secure: the cookie may be sent over plain HTTP.');
    if (new TextEncoder().encode(name + value).length > 4096) bad('Name and value together are over 4096 bytes. Browsers drop such cookies.');
    let life = 'Session (deleted when the browser closes)';
    const cap = 400 * 86400;
    if (has('max-age') && /^-?\d+$/.test(at['max-age'])) {
      const n = Number(at['max-age']);
      life = n <= 0 ? 'Deleted immediately' : dur(n) + ' (Max-Age)';
      if (n > cap) warn('Longer than 400 days: Chrome and other browsers that follow the current cookie standard shorten it to 400 days.');
      if (has('expires')) warn('Max-Age wins over Expires when both are present.');
    } else if (has('expires')) {
      const t = Date.parse(at.expires);
      if (!Number.isFinite(t)) bad('Expires is not a valid date, so the cookie becomes a session cookie.');
      else {
        life = t < Date.now() ? 'Already expired (this deletes the cookie)' : new Date(t).toUTCString();
        if (t - Date.now() > cap * 1000) warn('Longer than 400 days: Chrome and other browsers that follow the current cookie standard shorten it to 400 days.');
      }
    } else if (has('max-age')) bad('Max-Age must be a whole number of seconds.');
    if (unknown.length) warn(`Unknown attributes are ignored: ${unknown.join(', ')}`);
    if (!out.length) out.push(issue('ok', 'No problems found.'));
    return panel(name || '(no name)', kv([
      ['Value', h('span', { class: 'dv-break' }, decode(value) || '(empty)')], ['Lifetime', life],
      ['Sent to', has('domain') && at.domain ? `${at.domain.replace(/^\./, '')} and all subdomains` : 'Only the exact host that set it'], ['Path', at.path?.startsWith('/') ? at.path : 'Folder of the page that set it'],
      ['Flags', h('span', { class: 'dv-flex' }, badge(has('secure') ? 'Secure' : 'Not Secure', has('secure') ? 'ok' : 'warn'), badge(has('httponly') ? 'HttpOnly' : 'Not HttpOnly', has('httponly') ? 'ok' : 'warn'), badge(`SameSite: ${at.samesite || 'not set'}`, has('samesite') ? 'ok' : 'warn'), has('partitioned') ? badge('Partitioned', 'ok') : null)],
    ]), h('div', { style: 'margin-top:12px' }, issueList(out)));
  }),
});

// ---------------------------------------------------------------------------
// Header parser
// ---------------------------------------------------------------------------
const ABOUT: Record<string, string> = {
  'content-type': 'Media type of the body', 'content-length': 'Body size in bytes', 'content-encoding': 'Compression used', 'cache-control': 'Caching rules', etag: 'Version id for revalidation', 'last-modified': 'When the resource last changed',
  date: 'When the message was sent', server: 'Server software', 'set-cookie': 'Stores a cookie', cookie: 'Cookies sent by the browser', location: 'Redirect target', vary: 'Request headers that change the response', 'strict-transport-security': 'Forces HTTPS',
  'content-security-policy': 'Limits what the page may load', 'x-frame-options': 'Clickjacking protection', 'x-content-type-options': 'Stops MIME sniffing', 'referrer-policy': 'How much referrer is shared', 'permissions-policy': 'Browser features allowed',
  'access-control-allow-origin': 'Which origins may read it (CORS)', 'x-powered-by': 'Framework name', age: 'Seconds spent in a shared cache', expires: 'Old-style cache expiry', host: 'Requested host', 'user-agent': 'Client software', accept: 'Media types the client wants',
  'accept-language': 'Preferred languages', 'accept-encoding': 'Compression the client supports', authorization: 'Credentials (keep private)', referer: 'Page the request came from', origin: 'Origin making the request', connection: 'Connection handling', 'transfer-encoding': 'How the body is framed',
  'cf-ray': 'Cloudflare request id', 'x-cache': 'CDN cache result', 'alt-svc': 'Other protocols offered (HTTP/3)', link: 'Related resources', 'content-disposition': 'Inline or download, with file name', 'accept-ranges': 'Supports partial downloads', 'content-language': 'Language of the content',
};
const headerParser = inspectTool({
  label: 'Raw HTTP headers',
  sample: 'HTTP/2 200\ncontent-type: text/html; charset=utf-8\ncontent-length: 18342\ncache-control: public, max-age=600\netag: "5f3a-18c2"\nserver: nginx/1.27.0\nx-powered-by: PHP/8.3\nset-cookie: a=1; Path=/; Secure; HttpOnly; SameSite=Lax\nset-cookie: b=2; Path=/',
  placeholder: 'Paste the output of curl -I or the raw headers from DevTools', accept: '.txt,text/*',
  run: (s) => {
    let raw = s.replace(/\r\n?/g, '\n').split('\n');
    // curl -v: "*" lines are notes, ">" the request, "<" the response. Prefer the response.
    if (raw.some((l) => /^< HTTP\//.test(l))) raw = raw.filter((l) => /^<( |$)/.test(l));
    const lines = raw.filter((l) => !/^[*{}] /.test(l)).map((l) => l.replace(/^[<>]( |$)/, ''));
    const blocks = lines.filter((l) => /^HTTP\/\d/i.test(l)).length;
    let start = '';
    const list: Header[] = [];
    const bad: string[] = [];
    for (const l of lines) {
      if (!l.trim()) {
        if (list.length) break;
        continue;
      }
      if (/^HTTP\/\d/i.test(l) || /^[A-Z]+ \S+ HTTP\/\d/.test(l)) { start = l.trim(); continue; }
      if (/^[ \t]/.test(l) && list.length) { list[list.length - 1][1] += ' ' + l.trim(); continue; }
      const i = l.indexOf(':', l.startsWith(':') ? 1 : 0);
      if (i > 0 && (TOKEN.test(l.slice(0, i).trim()) || l.startsWith(':'))) list.push([l.slice(0, i).trim(), l.slice(i + 1).trim()]);
      else bad.push(l);
    }
    if (!list.length) throw new Error('No headers found. Each line should look like "Name: value".');
    const obj: Record<string, string | string[]> = {};
    for (const [k, v] of list) {
      const n = k.toLowerCase();
      obj[n] = n in obj ? ([] as string[]).concat(obj[n], v) : v;
    }
    const response = /^HTTP/i.test(start) || ['server', 'set-cookie', 'etag', ':status'].some((k) => k in obj);
    const tips: HTMLElement[] = [];
    if (response) {
      for (const [k, t] of [['strict-transport-security', 'forces HTTPS'], ['content-security-policy', 'limits injected scripts'], ['x-content-type-options', 'stops MIME sniffing'], ['referrer-policy', 'controls referrer data']]) if (!(k in obj)) tips.push(issue('warn', `Missing ${k}: ${t}.`));
      if ('x-powered-by' in obj) tips.push(issue('warn', 'x-powered-by reveals your framework and version. Remove it.'));
      if (/\/\d/.test(String(obj.server ?? ''))) tips.push(issue('warn', 'The server header reveals an exact version.'));
    }
    return [
      statGrid([{ label: 'Headers', value: list.length }, { label: 'Size', value: `${list.reduce((n, [k, v]) => n + k.length + v.length + 4, 0)} bytes` }, ...(start ? [{ label: 'Start line', value: start }] : [])]),
      blocks > 1 ? notice(`${blocks} responses found, probably because of redirects. Only the first one is shown.`, 'info') : null,
      bad.length ? notice(`Skipped ${bad.length} line(s) that are not headers.`, 'warn') : null,
      tablePanel('Headers', ['Name', 'Value', 'Meaning'], list.map(([k, v]) => [h('b', null, k), h('span', { class: 'dv-break' }, v), ABOUT[k.toLowerCase()] ?? '']), 'headers.csv'),
      tips.length ? panel('Suggestions', issueList(tips)) : null,
      textPanel('As JSON', JSON.stringify(obj, null, 2), 'headers.json', 'application/json'),
    ];
  },
});

// ---------------------------------------------------------------------------
// Content-Type
// ---------------------------------------------------------------------------
export function parseContentType(s: string) {
  const m = /^\s*([^/;\s]+)\/([^;\s]+)\s*(.*)$/.exec(s);
  if (!m || !TOKEN.test(m[1]) || !TOKEN.test(m[2])) throw new Error(`"${s}" is not a valid media type. Expected type/subtype, for example text/html.`);
  const params: [string, string][] = [];
  const re = /;\s*(?:([!#$%&'*+\-.^_`|~0-9A-Za-z]+)=(?:"((?:[^"\\]|\\.)*)"|([^;\s"]*)))?\s*/y;
  const rest = m[3];
  let i = 0;
  while (i < rest.length) {
    re.lastIndex = i;
    const p = re.exec(rest);
    if (!p || !p[0]) throw new Error(`Cannot read the parameters near "${rest.slice(i, i + 20)}".`);
    if (p[1]) params.push([p[1].toLowerCase(), p[2] !== undefined ? p[2].replace(/\\(.)/g, '$1') : (p[3] ?? '')]);
    i = re.lastIndex;
  }
  return { type: m[1].toLowerCase(), subtype: m[2].toLowerCase(), params };
}
const TYPES: Record<string, string> = { text: 'Human-readable text', image: 'Image', audio: 'Audio', video: 'Video', application: 'Application data', font: 'Font', multipart: 'Several parts in one body', message: 'Encapsulated message', model: '3D model' };
const contentType = inspectTool({
  label: 'Content-Type values (one per line)', accept: false, rows: 5,
  sample: 'text/html; charset=utf-8\nmultipart/form-data; boundary="----WebKitFormBoundary7MA4"\napplication/vnd.api+json; ext="https://jsonapi.org/ext/atomic"',
  run: (s) => s.split(/\r?\n/).filter((x) => x.trim()).slice(0, 100).map((line) => {
    const v = line.replace(/^\s*(content-type|accept)\s*:/i, '');
    let c: ReturnType<typeof parseContentType>;
    try {
      c = parseContentType(v);
    } catch (e: any) {
      return issue('bad', e.message);
    }
    const notes: HTMLElement[] = [];
    const suffix = /\+([a-z0-9]+)$/.exec(c.subtype)?.[1];
    const charset = c.params.find(([k]) => k === 'charset')?.[1];
    if (charset) {
      try {
        const e = new TextDecoder(charset).encoding;
        if (e !== 'utf-8') notes.push(issue('warn', `The browser reads this as ${e}. UTF-8 is recommended.`));
      } catch {
        notes.push(issue('bad', `"${charset}" is not a character set browsers know.`));
      }
    }
    if (c.type === 'text' && !charset && ['html', 'plain', 'css', 'csv'].includes(c.subtype)) notes.push(issue('warn', 'No charset. Add "; charset=utf-8" so accents and emoji display correctly.'));
    if (c.type === 'application' && /(^|\+)json$/.test(c.subtype) && charset) notes.push(issue('warn', 'JSON is always UTF-8; the charset parameter has no effect.'));
    if (c.type === 'multipart' && !c.params.some(([k]) => k === 'boundary')) notes.push(issue('bad', 'Multipart types need a boundary parameter.'));
    const tree = c.subtype.startsWith('vnd.') ? 'Vendor' : c.subtype.startsWith('prs.') ? 'Personal' : /^x[-.]/.test(c.subtype) ? 'Unregistered (x-)' : 'Standard';
    return panel(`${c.type}/${c.subtype}`, kv([
      ['Type', `${c.type}${TYPES[c.type] ? ` (${TYPES[c.type]})` : ''}`], ['Subtype', c.subtype], ['Registration tree', tree], ...(suffix ? ([['Format suffix', `+${suffix}: parse the body as ${suffix.toUpperCase()}`]] as [string, string][]) : []),
      ...c.params.map(([k, x]) => [`Parameter: ${k}`, h('span', { class: 'dv-break' }, x || '(empty)')] as [string, Node]),
    ]), notes.length ? h('div', { style: 'margin-top:12px' }, issueList(notes)) : null);
  }),
});

// ---------------------------------------------------------------------------
// Basic auth
// ---------------------------------------------------------------------------
const basicAuth = genTool({
  filename: 'authorization.txt',
  outputLabel: 'Authorization header',
  outRows: 9,
  options: [
    { key: 'mode', label: 'Mode', type: 'segmented', options: [{ value: 'enc', label: 'Create header' }, { value: 'dec', label: 'Decode header' }], default: 'enc' },
    { key: 'user', label: 'User name', type: 'text', default: 'aladdin', showIf: (v) => v.mode === 'enc' },
    { key: 'pass', label: 'Password', type: 'text', default: 'opensesame', showIf: (v) => v.mode === 'enc' },
    { key: 'url', label: 'URL for the examples', type: 'text', default: 'https://api.example.com/', showIf: (v) => v.mode === 'enc' },
    { key: 'token', label: 'Header or Base64 value', type: 'textarea', rows: 3, mono: true, default: 'Authorization: Basic ' + btoa('demo:demo'), showIf: (v) => v.mode === 'dec' },
  ],
  generate: (o) => {
    if (o.mode === 'dec') {
      const t = String(o.token).replace(/^\s*(proxy-)?authorization\s*:/i, '').trim().replace(/^basic\s+/i, '');
      if (!t) throw new Error('Paste a Basic authorization header.');
      let s: string;
      try {
        s = utf8Decode(base64ToBytes(t));
      } catch {
        throw new Error('This is not valid Base64.');
      }
      const i = s.indexOf(':');
      if (i < 0) throw new Error('The decoded value has no colon, so it is not a user:password pair.');
      return `User name: ${s.slice(0, i)}\nPassword:  ${s.slice(i + 1)}`;
    }
    const user = String(o.user), pass = String(o.pass);
    if (user.includes(':')) throw new Error('A user name for Basic authentication cannot contain a colon.');
    // eslint-disable-next-line no-control-regex
    if (/[\x00-\x1f\x7f]/.test(user + pass)) throw new Error('Control characters are not allowed.');
    const url = httpUrl(o.url).href;
    const token = bytesToBase64(utf8(`${user}:${pass}`));
    const sh = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;
    return {
      text: `Authorization: Basic ${token}\n\n# curl\ncurl -u ${sh(`${user}:${pass}`)} ${sh(url)}\n\n// JavaScript\nfetch(${JSON.stringify(url)}, { headers: { Authorization: 'Basic ${token}' } });`,
      info: ['Base64 is not encryption: anyone who sees the header can read the password. Only send it over HTTPS.'],
    };
  },
});

// ---------------------------------------------------------------------------
// .htaccess
// ---------------------------------------------------------------------------
const htaccess = genTool({
  filename: 'htaccess.txt',
  outputLabel: '.htaccess',
  outRows: 24,
  options: [
    { key: 'https', label: 'Redirect HTTP to HTTPS', type: 'checkbox', default: true },
    { key: 'www', label: 'Preferred host', type: 'select', default: 'non', options: [{ value: '', label: 'Leave as is' }, { value: 'non', label: 'Remove www' }, { value: 'www', label: 'Add www' }] },
    { key: 'slash', label: 'Remove trailing slashes', type: 'checkbox' },
    { key: 'front', label: 'Fallback for missing files', type: 'select', default: '', options: [{ value: '', label: 'None' }, { value: 'index.html', label: 'Single-page app (index.html)' }, { value: 'index.php', label: 'PHP framework (index.php)' }] },
    { key: 'gzip', label: 'Compress text files', type: 'checkbox', default: true },
    { key: 'cache', label: 'Browser caching for assets', type: 'checkbox', default: true },
    { key: 'index', label: 'Turn off directory listings', type: 'checkbox', default: true },
    { key: 'dot', label: 'Block hidden and config files', type: 'checkbox', default: true },
    { key: 'hdr', label: 'Basic security headers', type: 'checkbox', default: true },
    { key: 'hot', label: 'Block image hotlinking', type: 'checkbox' },
    { key: 'domain', label: 'Your domain', type: 'text', default: 'example.com', showIf: (v) => v.hot },
    { key: 'e404', label: 'Custom 404 page', type: 'text', default: '', placeholder: '/404.html' },
    { key: 'ips', label: 'Block IP addresses (one per line)', type: 'textarea', rows: 3, mono: true, placeholder: '203.0.113.7\n198.51.100.0/24' },
  ],
  generate: (o) => {
    const out: string[] = [];
    const add = (title: string, ...l: string[]) => out.push(`# ${title}\n${l.join('\n')}`);
    const rw: string[] = [];
    if (o.www === 'non') rw.push('  RewriteCond %{HTTP_HOST} ^www\\.(.+)$ [NC]', '  RewriteRule ^ https://%1%{REQUEST_URI} [L,R=301]', '');
    if (o.www === 'www') rw.push('  RewriteCond %{HTTP_HOST} !^www\\. [NC]', '  RewriteRule ^ https://www.%{HTTP_HOST}%{REQUEST_URI} [L,R=301]', '');
    if (o.https) rw.push('  RewriteCond %{HTTPS} off', '  RewriteCond %{HTTP:X-Forwarded-Proto} !=https', '  RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]', '');
    if (o.slash) rw.push('  RewriteCond %{REQUEST_FILENAME} !-d', '  RewriteRule ^(.+)/$ /$1 [L,R=301]', '');
    if (o.hot) {
      const d = String(o.domain).trim().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '');
      if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(d)) throw new Error('Enter your domain, for example example.com.');
      rw.push('  RewriteCond %{HTTP_REFERER} !^$', `  RewriteCond %{HTTP_REFERER} !^https?://([^/]+\\.)?${d.replace(/\./g, '\\.')}(/|$) [NC]`, '  RewriteRule \\.(jpe?g|png|gif|webp|avif|svg)$ - [F,NC,L]', '');
    }
    if (o.front) rw.push('  RewriteCond %{REQUEST_FILENAME} !-f', '  RewriteCond %{REQUEST_FILENAME} !-d', `  RewriteRule ^ ${o.front} [L]`, '');
    if (rw.length) add('Redirects and rewrites', '<IfModule mod_rewrite.c>', '  RewriteEngine On', ...rw.slice(0, -1), '</IfModule>');
    if (o.index) add('No directory listings', 'Options -Indexes');
    const e = String(o.e404 ?? '').trim();
    if (e) {
      if (!/^\/\S*$/.test(e)) throw new Error('The 404 page must be a path that starts with /, such as /404.html.');
      add('Error page', `ErrorDocument 404 ${e}`);
    }
    if (o.dot) add('Block hidden and sensitive files (keeps /.well-known/)', '<IfModule mod_rewrite.c>', '  RewriteEngine On', '  RewriteRule "(^|/)\\.(?!well-known(/|$))" - [F]', '</IfModule>', '<FilesMatch "(?i)\\.(bak|sql|log|ini|sh|dist|swp|env)$|^(composer|package(-lock)?)\\.(json|lock)$">', '  Require all denied', '</FilesMatch>');
    if (o.gzip) add('Compression', '<IfModule mod_deflate.c>', '  AddOutputFilterByType DEFLATE text/html text/css text/plain text/xml text/javascript application/javascript application/json application/xml image/svg+xml', '</IfModule>');
    if (o.cache) add('Browser caching', '<IfModule mod_expires.c>', '  ExpiresActive On', '  ExpiresByType text/html "access plus 0 seconds"', ...['text/css', 'text/javascript', 'application/javascript'].map((t) => `  ExpiresByType ${t} "access plus 1 month"`), ...['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/svg+xml', 'font/woff2'].map((t) => `  ExpiresByType ${t} "access plus 1 year"`), '</IfModule>');
    if (o.hdr) add('Security headers', '<IfModule mod_headers.c>', '  Header always set X-Content-Type-Options "nosniff"', '  Header always set X-Frame-Options "SAMEORIGIN"', '  Header always set Referrer-Policy "strict-origin-when-cross-origin"', '</IfModule>');
    const ips = String(o.ips ?? '').split(/[\s,]+/).filter(Boolean);
    for (const ip of ips) if (!/^(\d{1,3}(\.\d{1,3}){0,3}(\/\d{1,2})?|[0-9a-f:]*:[0-9a-f:]+(\/\d{1,3})?)$/i.test(ip)) throw new Error(`"${ip}" is not an IP address or range.`);
    for (const ip of ips) if (!ip.includes(':') && (ip.split('/')[0].split('.').some((x) => Number(x) > 255) || Number(ip.split('/')[1] ?? 0) > 32)) throw new Error(`"${ip}" is not an IP address or range.`);
    if (ips.length) add('Blocked addresses', '<RequireAll>', '  Require all granted', ...ips.map((x) => `  Require not ip ${x}`), '</RequireAll>');
    if (!out.length) throw new Error('Choose at least one rule.');
    return { text: out.join('\n\n') + '\n', warnings: o.www && !o.https ? ['The host redirect sends visitors to https://, so the site needs a certificate.'] : [], info: ['Rename the file to .htaccess, keep a backup of the old one, and test on a staging copy. Needs Apache 2.4.'] };
  },
});

export default {
  'csp-header-generator': csp,
  'cors-header-generator': cors,
  'security-headers-generator': security,
  'permissions-policy-generator': permissions,
  'cache-control-generator': cache,
  'set-cookie-parser': setCookie,
  'cookie-parser': cookieParser,
  'http-header-parser': headerParser,
  'content-type-parser': contentType,
  'basic-auth-generator': basicAuth,
  'htaccess-generator': htaccess,
} satisfies ToolModuleDefault;
