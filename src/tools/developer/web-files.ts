// robots.txt generator (with tester), XML sitemap generator, Apache/Nginx redirect generator.
import { textTool, tools, type OptionValues } from '../../lib/factories';
import type { ToolMount } from '../types';
import { h, stack, panel, textarea, input, segmented, setChildren, debounce, field, copyButton, downloadButton, badge, button, downloadZip, notice, numberInput } from '../../lib/ui';
import { ensureStyles, chip, escapeXmlText } from './_dev';

// ---------------------------------------------------------------------------
// robots.txt
// ---------------------------------------------------------------------------
const AI_BOTS = ['GPTBot', 'ChatGPT-User', 'OAI-SearchBot', 'Google-Extended', 'CCBot', 'anthropic-ai', 'ClaudeBot', 'Claude-Web', 'PerplexityBot', 'Bytespider', 'Applebot-Extended', 'Meta-ExternalAgent', 'FacebookBot', 'cohere-ai', 'Diffbot', 'Amazonbot', 'ImagesiftBot', 'Omgilibot', 'YouBot'];
const SEO_BOTS = ['AhrefsBot', 'SemrushBot', 'MJ12bot', 'DotBot', 'BLEXBot', 'PetalBot', 'DataForSeoBot'];
const SEARCH_BOTS = ['Googlebot', 'Bingbot', 'Yandex', 'Baiduspider', 'DuckDuckBot', 'Applebot'];

interface Group {
  agents: string[];
  rules: { allow: boolean; path: string }[];
  delay?: number;
}
export function parseRobots(txt: string): Group[] {
  const groups: Group[] = [];
  let cur: Group | null = null;
  let lastWasAgent = false;
  for (const raw of txt.split('\n')) {
    const line = raw.replace(/#.*$/, '').trim();
    if (!line) continue;
    const m = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line);
    if (!m) continue;
    const k = m[1].toLowerCase();
    const v = m[2].trim();
    if (k === 'user-agent') {
      if (!cur || !lastWasAgent) {
        cur = { agents: [], rules: [] };
        groups.push(cur);
      }
      cur.agents.push(v.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (!cur) continue;
    if (k === 'allow' || k === 'disallow') cur.rules.push({ allow: k === 'allow', path: v });
    else if (k === 'crawl-delay') cur.delay = Number(v);
  }
  return groups;
}
function ruleMatch(pattern: string, path: string): boolean {
  if (!pattern) return false;
  let p = pattern;
  const anchored = p.endsWith('$');
  if (anchored) p = p.slice(0, -1);
  const re = new RegExp('^' + p.split('*').map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*') + (anchored ? '$' : ''));
  return re.test(path);
}
export function robotsAllowed(groups: Group[], ua: string, path: string): { allowed: boolean; rule: string; group: string } {
  const token = ua.toLowerCase();
  let group = groups.find((g) => g.agents.some((a) => a !== '*' && token.includes(a)));
  if (!group) group = groups.find((g) => g.agents.includes('*'));
  if (!group) return { allowed: true, rule: 'No matching group: everything is allowed', group: '—' };
  let best: { allow: boolean; path: string } | null = null;
  for (const r of group.rules) {
    if (r.path === '' ) continue;
    if (!ruleMatch(r.path, path)) continue;
    const len = r.path.replace(/\*/g, '').length;
    const bestLen = best ? best.path.replace(/\*/g, '').length : -1;
    if (!best || len > bestLen || (len === bestLen && r.allow && !best.allow)) best = r;
  }
  return { allowed: !best || best.allow, rule: best ? `${best.allow ? 'Allow' : 'Disallow'}: ${best.path}` : 'No rule matches: allowed', group: group.agents.join(', ') };
}

const robotsTool: ToolMount = (root) => {
  ensureStyles();
  const policy = segmented([{ value: 'allow', label: 'Allow all' }, { value: 'custom', label: 'Custom rules' }, { value: 'block', label: 'Block all' }], { value: 'custom', onChange: () => build() });
  const disallow = textarea({ rows: 5, mono: true, value: '/admin/\n/cart\n/checkout\n/search?\n/*.pdf$', placeholder: '/private/' });
  const allow = textarea({ rows: 3, mono: true, value: '/admin/public/', placeholder: '/private/public-page' });
  const sitemaps = textarea({ rows: 2, mono: true, value: 'https://www.example.com/sitemap.xml' });
  const delay = numberInput({ min: 0, max: 60, placeholder: 'None' });
  const blocked = new Set<string>(['GPTBot', 'CCBot', 'Google-Extended', 'Bytespider']);
  const aiBox = h('div', { class: 'dv-flex' });
  const seoBox = h('div', { class: 'dv-flex' });
  const searchBox = h('div', { class: 'dv-flex' });
  const out = textarea({ rows: 18, mono: true, readonly: true });
  const testPath = input({ mono: true, value: '/admin/users', attrs: { 'aria-label': 'Path to test' } });
  const testUa = input({ mono: true, value: 'Googlebot', attrs: { 'aria-label': 'User agent to test' } });
  const testOut = h('div');
  function chips(box: HTMLElement, list: string[]) {
    setChildren(box, list.map((b) => chip(b, blocked.has(b), () => { if (blocked.has(b)) blocked.delete(b); else blocked.add(b); build(); })));
  }
  function build() {
    chips(aiBox, AI_BOTS);
    chips(seoBox, SEO_BOTS);
    chips(searchBox, SEARCH_BOTS);
    const p = policy.value;
    disallow.disabled = allow.disabled = p !== 'custom';
    const lines: string[] = ['# robots.txt generated by Tuloza', ''];
    const bl = [...blocked];
    if (bl.length) {
      for (const b of bl) lines.push(`User-agent: ${b}`);
      lines.push('Disallow: /', '');
    }
    lines.push('User-agent: *');
    if (p === 'allow') lines.push('Disallow:');
    else if (p === 'block') lines.push('Disallow: /');
    else {
      const al = allow.value.split('\n').map((x) => x.trim()).filter(Boolean);
      const dl = disallow.value.split('\n').map((x) => x.trim()).filter(Boolean);
      for (const a of al) lines.push(`Allow: ${a.startsWith('/') || a.startsWith('*') ? a : '/' + a}`);
      for (const d of dl) lines.push(`Disallow: ${d.startsWith('/') || d.startsWith('*') ? d : '/' + d}`);
      if (!al.length && !dl.length) lines.push('Disallow:');
    }
    const dv = Number(delay.value);
    if (delay.value && Number.isFinite(dv) && dv > 0) lines.push(`Crawl-delay: ${dv}`);
    const sm = sitemaps.value.split('\n').map((x) => x.trim()).filter(Boolean);
    if (sm.length) lines.push('', ...sm.map((s) => `Sitemap: ${s}`));
    out.value = lines.join('\n') + '\n';
    test();
  }
  function test() {
    const groups = parseRobots(out.value);
    let path = testPath.value.trim() || '/';
    try {
      if (/^https?:/i.test(path)) {
        const u = new URL(path);
        path = u.pathname + u.search;
      }
    } catch {
      /* keep */
    }
    if (!path.startsWith('/')) path = '/' + path;
    const r = robotsAllowed(groups, testUa.value.trim() || '*', path);
    setChildren(testOut, h('div', { class: 'dv-flex' }, badge(r.allowed ? 'Allowed' : 'Blocked', r.allowed ? 'ok' : 'bad'), h('span', { class: 'tk-hint' }, `Group: ${r.group} · ${r.rule}`)));
  }
  for (const el of [disallow, allow, sitemaps, delay]) el.addEventListener('input', debounce(build, 120));
  testPath.addEventListener('input', debounce(test, 80));
  testUa.addEventListener('input', debounce(test, 80));
  root.append(
    stack(
      h(
        'div',
        { class: 'tk-grid-2' },
        h(
          'div',
          { class: 'tk-col' },
          panel('Rules for all crawlers', policy, h('div', { class: 'tk-col', style: 'margin-top:12px' }, field('Disallow (one path per line)', disallow, 'Use * as a wildcard and $ to match the end, e.g. /*.pdf$'), field('Allow (exceptions)', allow), field('Crawl-delay in seconds (ignored by Google)', delay))),
          panel('Block AI crawlers', aiBox, h('p', { class: 'tk-hint', style: 'margin:8px 0 0' }, 'Selected bots get "Disallow: /". Well-behaved crawlers respect robots.txt, but it is not an access control.')),
          panel('Block SEO / backlink crawlers', seoBox),
          panel('Block search engines', searchBox),
          panel('Sitemaps', sitemaps),
        ),
        h(
          'div',
          { class: 'tk-col' },
          panel({ title: 'robots.txt', actions: [copyButton(() => out.value), downloadButton('Download', () => out.value, 'robots.txt')] }, out),
          panel('Test a URL', h('div', { class: 'tk-grid-2' }, field('Path or URL', testPath), field('User agent', testUa)), h('div', { style: 'margin-top:10px' }, testOut), h('p', { class: 'tk-hint', style: 'margin:8px 0 0' }, 'Uses Google\'s rules: the most specific user-agent group applies, and the longest matching path wins (Allow wins ties).')),
        ),
      ),
    ),
  );
  build();
};

// ---------------------------------------------------------------------------
// Sitemap
// ---------------------------------------------------------------------------
let lastSitemap: { urls: string[]; o: OptionValues } = { urls: [], o: {} };
function sitemapXml(urls: string[], o: OptionValues) {
  const today = new Date().toISOString().slice(0, 10);
  const lastmod = o.lastmod === 'today' ? today : o.lastmod === 'custom' ? o.date : '';
  const body = urls
    .map((u) => {
      const parts = [`    <loc>${escapeXmlText(u)}</loc>`];
      if (lastmod) parts.push(`    <lastmod>${lastmod}</lastmod>`);
      if (o.changefreq !== 'none') parts.push(`    <changefreq>${o.changefreq}</changefreq>`);
      if (o.priority === 'depth') {
        let depth = 0;
        try {
          depth = new URL(u).pathname.split('/').filter(Boolean).length;
        } catch {
          /* ignore */
        }
        parts.push(`    <priority>${Math.max(0.1, 1 - depth * 0.2).toFixed(1)}</priority>`);
      } else if (o.priority !== 'none') parts.push(`    <priority>${o.priority}</priority>`);
      return `  <url>\n${parts.join('\n')}\n  </url>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}
const sitemapTool = textTool({
  options: [
    { key: 'base', label: 'Base URL for relative paths', type: 'text', default: 'https://www.example.com', mono: true, width: 'lg' },
    { key: 'changefreq', label: 'Change frequency', type: 'select', options: ['none', 'always', 'hourly', 'daily', 'weekly', 'monthly', 'yearly', 'never'], default: 'none' },
    { key: 'priority', label: 'Priority', type: 'select', options: [{ value: 'none', label: 'None' }, { value: 'depth', label: 'Auto (by URL depth)' }, { value: '1.0', label: '1.0' }, { value: '0.8', label: '0.8' }, { value: '0.5', label: '0.5' }], default: 'none' },
    { key: 'lastmod', label: 'Last modified', type: 'select', options: [{ value: 'none', label: 'None' }, { value: 'today', label: 'Today' }, { value: 'custom', label: 'Pick a date' }], default: 'today' },
    { key: 'date', label: 'Date', type: 'date', default: new Date().toISOString().slice(0, 10), showIf: (v) => v.lastmod === 'custom' },
    { key: 'dedupe', label: 'Remove duplicates', type: 'checkbox', default: true },
    { key: 'sort', label: 'Sort URLs', type: 'checkbox' },
    { key: 'sameHost', label: 'Only URLs on the base domain', type: 'checkbox', default: true },
  ],
  transform: (s, o) => {
    let base: URL | null = null;
    try {
      base = new URL(o.base);
    } catch {
      base = null;
    }
    let urls: string[] = [];
    for (const raw of s.split(/[\n\s,]+/).map((x) => x.trim()).filter(Boolean)) {
      try {
        const u = base ? new URL(raw, base) : new URL(raw);
        if (!/^https?:$/.test(u.protocol)) continue;
        if (o.sameHost && base && u.host !== base.host) continue;
        u.hash = '';
        urls.push(u.href);
      } catch {
        /* skip invalid */
      }
    }
    if (o.dedupe) urls = [...new Set(urls)];
    if (o.sort) urls.sort();
    lastSitemap = { urls, o: { ...o } };
    if (!urls.length) return '';
    if (urls.length > 50000) return sitemapXml(urls.slice(0, 50000), o);
    return sitemapXml(urls, o);
  },
  initial: '/\n/about\n/pricing\n/blog/\n/blog/how-to-format-json\n/blog/regex-cheat-sheet\n/contact?ref=footer\nhttps://www.example.com/docs/getting-started#intro\nhttps://other-site.com/ignored',
  mono: true,
  inputLabel: 'URLs or paths (one per line)',
  outputLabel: 'sitemap.xml',
  downloadName: 'sitemap.xml',
  downloadMime: 'application/xml',
  stats: () => [{ label: 'URLs', value: lastSitemap.urls.length.toLocaleString('en-US') }],
  extra: () => {
    const n = lastSitemap.urls.length;
    if (n <= 50000) return null;
    return h(
      'div',
      { style: 'margin-top:10px' },
      notice(`A sitemap can hold at most 50,000 URLs. Download ${Math.ceil(n / 50000)} sitemaps plus a sitemap index as a ZIP.`, 'warn'),
      button('Download ZIP', {
        icon: 'download',
        onClick: () => {
          const files: { name: string; data: string }[] = [];
          const base = String(lastSitemap.o.base || '').replace(/\/$/, '');
          for (let i = 0; i < n; i += 50000) files.push({ name: `sitemap-${i / 50000 + 1}.xml`, data: sitemapXml(lastSitemap.urls.slice(i, i + 50000), lastSitemap.o) });
          files.push({ name: 'sitemap-index.xml', data: `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${files.map((f) => `  <sitemap><loc>${escapeXmlText(`${base}/${f.name}`)}</loc></sitemap>`).join('\n')}\n</sitemapindex>\n` });
          void downloadZip(files, 'sitemaps.zip');
        },
      }),
    );
  },
});

// ---------------------------------------------------------------------------
// Redirects
// ---------------------------------------------------------------------------
const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function redirects(s: string, o: OptionValues): string {
  const code = o.code;
  const rules = s
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'))
    .map((l) => {
      const [from, to] = l.split(/\s+|\s*(?:->|=>|,)\s*/).filter(Boolean);
      return { from, to };
    })
    .filter((r) => r.from && r.to);
  const domain = String(o.domain || 'example.com').replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^www\./, '');
  const out: string[] = [];
  if (o.server === 'apache') {
    out.push('# .htaccess generated by Tuloza', '<IfModule mod_rewrite.c>', 'RewriteEngine On', '');
    if (o.https) out.push('# Force HTTPS', 'RewriteCond %{HTTPS} off', `RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]`, '');
    if (o.www === 'remove') out.push('# Remove www', 'RewriteCond %{HTTP_HOST} ^www\\.(.+)$ [NC]', 'RewriteRule ^ https://%1%{REQUEST_URI} [L,R=301]', '');
    if (o.www === 'add') out.push('# Add www', 'RewriteCond %{HTTP_HOST} !^www\\. [NC]', 'RewriteRule ^ https://www.%{HTTP_HOST}%{REQUEST_URI} [L,R=301]', '');
    if (o.slash === 'remove') out.push('# Remove trailing slash (except folders)', 'RewriteCond %{REQUEST_FILENAME} !-d', 'RewriteRule ^(.+)/$ /$1 [L,R=301]', '');
    if (o.slash === 'add') out.push('# Add trailing slash (except files)', 'RewriteCond %{REQUEST_FILENAME} !-f', 'RewriteRule ^(.*[^/])$ /$1/ [L,R=301]', '');
    if (rules.length) out.push('# Page redirects');
    for (const r of rules) {
      const [path, qs] = r.from.replace(/^https?:\/\/[^/]+/, '').split('?');
      const p = path.replace(/^\//, '');
      if (qs) out.push(`RewriteCond %{QUERY_STRING} ^${escRe(qs)}$`);
      const target = r.to + (qs && !r.to.includes('?') ? '?' : '');
      if (p.endsWith('*')) out.push(`RewriteRule ^${escRe(p.slice(0, -1))}(.*)$ ${r.to.replace(/\*$/, '$1')} [L,R=${code}]`);
      else out.push(`RewriteRule ^${escRe(p.replace(/\/$/, ''))}/?$ ${target} [L,R=${code}]`);
    }
    out.push('</IfModule>');
    if (o.page404) out.push('', `ErrorDocument 404 ${o.page404}`);
  } else {
    // rewrite can only send 301 or 302, so 307 and 308 use a location block that returns the code.
    const move = (re: string, to: string) => (code === '301' || code === '302' ? `rewrite ${re} ${to} ${code === '301' ? 'permanent' : 'redirect'};` : `location ~ ${re} { return ${code} ${to}${to.includes('?') ? '' : '$is_args$args'}; }`);
    out.push('# Nginx configuration generated by Tuloza');
    if (o.https || o.www !== 'none') {
      const canonical = o.www === 'add' ? `www.${domain}` : domain;
      out.push('', '# Redirect HTTP (and the non-canonical host) to the canonical HTTPS site', 'server {', '    listen 80;', '    listen [::]:80;', `    server_name ${domain} www.${domain};`, `    return 301 https://${canonical}$request_uri;`, '}');
      if (o.www !== 'none') out.push('', 'server {', '    listen 443 ssl;', '    listen [::]:443 ssl;', `    server_name ${o.www === 'add' ? domain : 'www.' + domain};`, '    # ssl_certificate ...;', `    return 301 https://${canonical}$request_uri;`, '}');
    }
    out.push('', '# Inside your main server { ... } block:');
    if (o.slash === 'remove') out.push(move('^/(.+)/$', '/$1'));
    if (o.slash === 'add') out.push(move('^([^.]*[^/])$', '$1/'));
    for (const r of rules) {
      const from = r.from.replace(/^https?:\/\/[^/]+/, '');
      if (from.includes('?')) out.push(`if ($request_uri = "${from}") { return ${code} ${r.to}; }`);
      else if (from.endsWith('*')) out.push(move(`^${escRe(from.slice(0, -1))}(.*)$`, r.to.replace(/\*$/, '$1')));
      else out.push(`location = ${from} { return ${code} ${r.to}; }`);
    }
    if (o.page404) out.push(`error_page 404 ${o.page404};`);
  }
  return out.join('\n') + '\n';
}

const redirectTool = textTool({
  options: [
    { key: 'server', label: 'Server', type: 'segmented', options: [{ value: 'apache', label: 'Apache (.htaccess)' }, { value: 'nginx', label: 'Nginx' }], default: 'apache' },
    { key: 'code', label: 'Redirect type', type: 'select', options: [{ value: '301', label: '301 Permanent' }, { value: '302', label: '302 Temporary' }, { value: '307', label: '307 Temporary (keep method)' }, { value: '308', label: '308 Permanent (keep method)' }], default: '301' },
    { key: 'domain', label: 'Domain', type: 'text', default: 'example.com', mono: true, showIf: (v) => v.server === 'nginx' },
    { key: 'https', label: 'Force HTTPS', type: 'checkbox', default: true },
    { key: 'www', label: 'www', type: 'select', options: [{ value: 'none', label: 'Leave as is' }, { value: 'remove', label: 'Remove www' }, { value: 'add', label: 'Add www' }], default: 'remove' },
    { key: 'slash', label: 'Trailing slash', type: 'select', options: [{ value: 'none', label: 'Leave as is' }, { value: 'remove', label: 'Remove' }, { value: 'add', label: 'Add' }], default: 'none' },
    { key: 'page404', label: 'Custom 404 page', type: 'text', default: '/404.html', mono: true },
  ],
  transform: redirects,
  initial: '# old path    new path or URL\n/old-page.html    /new-page/\n/blog/2019/*    /articles/*\n/product.php?id=42    /products/blue-pen/\n/team    https://about.example.com/people',
  mono: true,
  inputLabel: 'Redirects (old → new, one per line)',
  outputLabel: 'Configuration',
  downloadName: (o) => (o.server === 'apache' ? '.htaccess' : 'redirects.conf'),
  extra: () => h('p', { class: 'tk-hint', style: 'margin:8px 0 0' }, 'Test redirects on a staging site first. Permanent (301/308) redirects are cached by browsers.'),
});

export default tools({
  'robots-txt-generator': robotsTool,
  'sitemap-generator': sitemapTool,
  'htaccess-redirect-generator': redirectTool,
});
