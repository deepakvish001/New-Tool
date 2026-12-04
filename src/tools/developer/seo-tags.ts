// SEO meta tag generator with search-result and social-card previews.
import type { ToolMount } from '../types';
import { h, stack, panel, setChildren, copyButton, downloadButton, badge, escapeHtml, debounce } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import { ensureStyles, injectStyle } from './_dev';

const attr = (s: string) => escapeHtml(s);

let measureCtx: CanvasRenderingContext2D | null = null;
function textWidth(s: string, font: string) {
  measureCtx ??= document.createElement('canvas').getContext('2d');
  if (!measureCtx) return s.length * 9;
  measureCtx.font = font;
  return measureCtx.measureText(s).width;
}
function truncatePx(s: string, px: number, font: string) {
  if (textWidth(s, font) <= px) return s;
  let lo = 0;
  let hi = s.length;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (textWidth(s.slice(0, mid) + '…', font) <= px) lo = mid;
    else hi = mid - 1;
  }
  return s.slice(0, lo).trimEnd() + '…';
}

const mount: ToolMount = (root) => {
  ensureStyles();
  injectStyle(
    'dv-meta',
    `.dv-serp{font-family:Arial,Helvetica,sans-serif;max-width:600px;padding:14px 16px;border:1px solid var(--border);border-radius:12px;background:#fff;color:#202124}
.dv-serp .site{display:flex;gap:10px;align-items:center;font-size:14px;color:#202124}
.dv-serp .fav{width:26px;height:26px;border-radius:50%;background:#f1f3f4;display:grid;place-items:center;font-size:12px;color:#5f6368;flex:0 0 26px;overflow:hidden}
.dv-serp .fav img{width:16px;height:16px}
.dv-serp .crumb{font-size:12px;color:#4d5156}
.dv-serp .t{font-size:20px;line-height:1.3;color:#1a0dab;margin:6px 0 3px}
.dv-serp .d{font-size:14px;line-height:1.58;color:#4d5156}
.dv-card-prev{max-width:520px;border:1px solid #d0d7de;border-radius:14px;overflow:hidden;background:#fff;color:#0f1419;font-family:system-ui,sans-serif}
.dv-card-prev .img{aspect-ratio:1.91/1;background:linear-gradient(135deg,#e0e7ff,#fce7f3);display:grid;place-items:center;color:#64748b;font-size:13px;overflow:hidden}
.dv-card-prev .img img{width:100%;height:100%;object-fit:cover;display:block}
.dv-card-prev .body{padding:10px 14px;border-top:1px solid #d0d7de}
.dv-card-prev .dom{font-size:12.5px;color:#536471;text-transform:lowercase}
.dv-card-prev .tt{font-size:15px;font-weight:600;margin:2px 0;line-height:1.3}
.dv-card-prev .dd{font-size:14px;color:#536471;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.dv-card-prev.small{display:flex}
.dv-card-prev.small .img{width:130px;aspect-ratio:1;flex:0 0 130px}
.dv-card-prev.small .body{border-top:0;border-left:1px solid #d0d7de;display:flex;flex-direction:column;justify-content:center}`,
  );
  const opts = renderOptions(
    [
      { key: 'title', label: 'Page title', type: 'text', default: 'ToolNest – Free Online Developer Tools', width: 'full' },
      { key: 'description', label: 'Description', type: 'textarea', rows: 4, default: 'Format JSON, test regex, decode JWTs and convert timestamps right in your browser. Fast, private and free – no sign-up.', width: 'full' },
      { key: 'url', label: 'Canonical URL', type: 'text', default: 'https://toolnest.example/developer/', width: 'full', mono: true },
      { key: 'siteName', label: 'Site name', type: 'text', default: 'ToolNest' },
      { key: 'type', label: 'Content type (og:type)', type: 'select', options: ['website', 'article', 'product', 'profile', 'video.other', 'book'], default: 'website' },
      { key: 'image', label: 'Share image URL (1200×630)', type: 'text', default: '', placeholder: 'https://example.com/og.png', width: 'full', mono: true },
      { key: 'imageAlt', label: 'Image description', type: 'text', default: '', width: 'full' },
      { key: 'twitterCard', label: 'Twitter / X card', type: 'select', options: [{ value: 'summary_large_image', label: 'Large image' }, { value: 'summary', label: 'Small summary' }], default: 'summary_large_image' },
      { key: 'twitterSite', label: 'X account (@site)', type: 'text', default: '', placeholder: '@yourbrand' },
      { key: 'author', label: 'Author', type: 'text', default: '' },
      { key: 'locale', label: 'Locale', type: 'select', options: ['en_US', 'en_GB', 'en_IN', 'hi_IN', 'de_DE', 'fr_FR', 'es_ES', 'pt_BR', 'ja_JP', 'zh_CN'], default: 'en_US' },
      { key: 'keywords', label: 'Keywords (optional, ignored by Google)', type: 'text', default: '', width: 'full' },
      { key: 'themeColor', label: 'Theme colour', type: 'color', default: '#6d5efc' },
      { key: 'index', label: 'Allow search engines to index', type: 'checkbox', default: true },
      { key: 'follow', label: 'Allow following links', type: 'checkbox', default: true },
      { key: 'basics', label: 'Include charset & viewport', type: 'checkbox', default: true },
    ],
    () => updateSoon(),
    { stack: true },
  );
  const code = h('pre', { class: 'tk-code', style: 'margin:0;max-height:460px;overflow:auto;white-space:pre' });
  const counters = h('div', { class: 'dv-flex' });
  const serp = h('div');
  const card = h('div');
  let html = '';

  function build() {
    const o = opts.values;
    const lines: string[] = [];
    if (o.basics) lines.push('<meta charset="utf-8">', '<meta name="viewport" content="width=device-width, initial-scale=1">');
    lines.push(`<title>${attr(o.title)}</title>`);
    if (o.description) lines.push(`<meta name="description" content="${attr(o.description)}">`);
    if (o.keywords) lines.push(`<meta name="keywords" content="${attr(o.keywords)}">`);
    if (o.author) lines.push(`<meta name="author" content="${attr(o.author)}">`);
    if (!o.index || !o.follow) lines.push(`<meta name="robots" content="${o.index ? 'index' : 'noindex'}, ${o.follow ? 'follow' : 'nofollow'}">`);
    if (o.url) lines.push(`<link rel="canonical" href="${attr(o.url)}">`);
    if (o.themeColor) lines.push(`<meta name="theme-color" content="${attr(o.themeColor)}">`);
    lines.push('', '<!-- Open Graph -->');
    lines.push(`<meta property="og:type" content="${attr(o.type)}">`);
    if (o.siteName) lines.push(`<meta property="og:site_name" content="${attr(o.siteName)}">`);
    lines.push(`<meta property="og:title" content="${attr(o.title)}">`);
    if (o.description) lines.push(`<meta property="og:description" content="${attr(o.description)}">`);
    if (o.url) lines.push(`<meta property="og:url" content="${attr(o.url)}">`);
    lines.push(`<meta property="og:locale" content="${attr(o.locale)}">`);
    if (o.image) {
      lines.push(`<meta property="og:image" content="${attr(o.image)}">`);
      if (o.twitterCard === 'summary_large_image') lines.push('<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">');
      if (o.imageAlt) lines.push(`<meta property="og:image:alt" content="${attr(o.imageAlt)}">`);
    }
    lines.push('', '<!-- Twitter / X -->');
    lines.push(`<meta name="twitter:card" content="${attr(o.twitterCard)}">`);
    if (o.twitterSite) lines.push(`<meta name="twitter:site" content="${attr(o.twitterSite.startsWith('@') ? o.twitterSite : '@' + o.twitterSite)}">`);
    lines.push(`<meta name="twitter:title" content="${attr(o.title)}">`);
    if (o.description) lines.push(`<meta name="twitter:description" content="${attr(o.description)}">`);
    if (o.image) lines.push(`<meta name="twitter:image" content="${attr(o.image)}">`);
    if (o.image && o.imageAlt) lines.push(`<meta name="twitter:image:alt" content="${attr(o.imageAlt)}">`);
    html = lines.join('\n');
    code.textContent = html;

    const tl = [...o.title].length;
    const dl = [...o.description].length;
    const tPx = Math.round(textWidth(o.title, '20px Arial'));
    setChildren(
      counters,
      badge(`Title: ${tl} chars · ${tPx}px`, tl === 0 ? 'bad' : tPx > 600 || tl > 65 ? 'warn' : tl < 25 ? 'warn' : 'ok'),
      badge(`Description: ${dl} chars`, dl === 0 ? 'bad' : dl > 160 || dl < 70 ? 'warn' : 'ok'),
      o.image ? badge('Share image set', 'ok') : badge('No share image', 'warn'),
      !o.index ? badge('noindex', 'warn') : null,
    );

    let host = '';
    let path = '';
    try {
      const u = new URL(o.url);
      host = u.hostname;
      path = u.pathname.split('/').filter(Boolean).join(' › ');
    } catch {
      host = 'example.com';
    }
    setChildren(
      serp,
      h(
        'div',
        { class: 'dv-serp' },
        h('div', { class: 'site' }, h('div', { class: 'fav' }, (o.siteName || host || '?')[0].toUpperCase()), h('div', null, h('div', null, o.siteName || host), h('div', { class: 'crumb' }, `https://${host}${path ? ' › ' + path : ''}`))),
        h('div', { class: 't' }, truncatePx(o.title || 'Untitled page', 600, '20px Arial')),
        h('div', { class: 'd' }, dl > 160 ? [...o.description].slice(0, 157).join('').trimEnd() + '…' : o.description || 'No description: search engines will pick text from the page.'),
      ),
    );
    const img = o.image && /^https?:\/\//i.test(o.image) ? h('img', { src: o.image, alt: o.imageAlt || '', referrerpolicy: 'no-referrer', loading: 'lazy', onError: (e: Event) => ((e.target as HTMLElement).replaceWith('Image could not be loaded')) }) : 'Add a 1200×630 image URL to preview it';
    setChildren(
      card,
      h(
        'div',
        { class: 'dv-card-prev' + (o.twitterCard === 'summary' ? ' small' : '') },
        h('div', { class: 'img' }, img),
        h('div', { class: 'body' }, h('div', { class: 'dom' }, host), h('div', { class: 'tt' }, o.title || 'Untitled'), h('div', { class: 'dd' }, o.description)),
      ),
    );
  }
  const updateSoon = debounce(build, 120);
  root.append(
    stack(
      h(
        'div',
        { class: 'tk-side' },
        panel('Page details', opts.el),
        h(
          'div',
          { class: 'tk-col' },
          panel('Search result preview', h('div', { style: 'margin-bottom:10px' }, counters), serp, h('p', { class: 'tk-hint', style: 'margin:8px 0 0' }, 'Approximate: search engines may rewrite titles and descriptions.')),
          panel('Social share preview', card),
          panel({ title: 'HTML for your <head>', actions: [copyButton(() => html), downloadButton('Download', () => html, 'meta-tags.html', 'text/html')] }, code),
        ),
      ),
    ),
  );
  build();
};

export default mount;
