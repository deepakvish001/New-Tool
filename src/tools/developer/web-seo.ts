import type { ToolModuleDefault } from '../types';
import { h, badge, checkbox, copyButton, grid2, notice, panel, setChildren, statGrid, table, textarea, input, field, segmented, debounce } from '../../lib/ui';
import { textTool } from '../../lib/factories';
import { inspectTool, issue, issueList, parseHtml, snippet, styles, tablePanel, textPanel, toCsv } from './_web-common';

const SAMPLE_PAGE = `<!doctype html>
<html>
<head>
  <title>Handmade leather bags | Example Shop</title>
  <meta name="description" content="Shop handmade leather bags with free delivery. Every bag is cut and stitched by hand.">
  <meta property="og:title" content="Handmade leather bags">
  <meta property="og:description" content="Cut and stitched by hand. Free delivery on every order.">
  <meta property="og:url" content="https://www.example.com/bags/">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="viewport" content="width=device-width, user-scalable=no">
</head>
<body>
  <h1>Handmade leather bags</h1>
  <a href="/"><img src="/img/logo.png"></a>
  <h3>Our story</h3>
  <p>We have made bags since 1998. <a href="https://blog.example.org/craft" target="_blank">Click here</a> or <a href="mailto:hello@example.com">write to us</a>.</p>
  <img src="/img/DSC_0042.jpg" alt="DSC_0042.jpg">
  <img src="/img/tote.jpg" alt="Brown leather tote bag on a wooden table">
  <img src="/img/line.png" alt="">
  <h2></h2>
  <form><input type="email" placeholder="Email"><button><svg></svg></button></form>
  <a href="/contact#map" rel="nofollow">Contact page</a>
</body>
</html>`;
const text = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();

// ---------------------------------------------------------------------------
// Pixel widths
// ---------------------------------------------------------------------------
let g: CanvasRenderingContext2D | null = null;
export function pxWidth(s: string, size: number): number {
  g ??= document.createElement('canvas').getContext('2d');
  if (!g) return s.length * size * 0.5;
  g.font = `${size}px Arial, "Liberation Sans", Helvetica, sans-serif`;
  return g.measureText(s).width;
}
export function fitPx(s: string, size: number, max: number): string {
  if (pxWidth(s, size) <= max) return s;
  let lo = 0, hi = s.length;
  while (lo < hi) {
    const m = (lo + hi + 1) >> 1;
    if (pxWidth(s.slice(0, m).trimEnd() + ' …', size) <= max) lo = m;
    else hi = m - 1;
  }
  const cut = s.slice(0, lo);
  const sp = cut.lastIndexOf(' ');
  return (sp > lo * 0.6 ? cut.slice(0, sp) : cut).trimEnd() + ' …';
}
const LIMIT = { desktop: { title: 580, size: 20, desc: 920 }, mobile: { title: 580, size: 20, desc: 680 } };

// ---------------------------------------------------------------------------
// Open Graph preview
// ---------------------------------------------------------------------------
const og = inspectTool({
  label: 'Page HTML or <head>', sample: SAMPLE_PAGE, rows: 11, accept: '.html,.htm,text/html',
  options: [{ key: 'load', label: 'Load the preview image from its web address', type: 'checkbox', default: false }],
  run: (s, o) => {
    const d = parseHtml(s);
    const meta: Record<string, string> = {};
    for (const m of d.querySelectorAll('meta')) {
      const k = (m.getAttribute('property') ?? m.getAttribute('name') ?? '').toLowerCase();
      const c = m.getAttribute('content');
      if (k && c !== null && !(k in meta)) meta[k] = c.trim();
    }
    const title = meta['og:title'] || meta['twitter:title'] || text(d.querySelector('title'));
    const desc = meta['og:description'] || meta['twitter:description'] || meta.description || '';
    const pageUrl = meta['og:url'] || d.querySelector('link[rel~=canonical]')?.getAttribute('href') || '';
    let host = '';
    try { host = new URL(pageUrl).hostname.replace(/^www\./, ''); } catch { /* relative or empty */ }
    let img = meta['og:image'] || meta['og:image:url'] || meta['twitter:image'] || '';
    let imgOk = false;
    try {
      const u = new URL(img, /^https?:/.test(pageUrl) ? pageUrl : undefined);
      imgOk = !!img && /^https?:$/.test(u.protocol);
      if (imgOk) img = u.href;
    } catch { /* invalid */ }
    const list: HTMLElement[] = [];
    const need = (k: string, why: string, kind: 'bad' | 'warn' = 'warn') => !meta[k] && list.push(issue(kind, `Missing ${k}: ${why}`));
    need('og:title', title ? 'the page title is used instead.' : 'the card will have no title.', title ? 'warn' : 'bad');
    need('og:description', desc ? 'another description is used instead.' : 'the card will have no text.');
    need('og:image', 'the link will be shared without a picture.', img ? 'warn' : 'bad');
    need('og:url', 'likes and shares may be split over several addresses.');
    need('og:type', '"website" is assumed.');
    if (!meta['twitter:card']) list.push(issue('warn', 'Missing twitter:card: X may show a small card or only the link. Use summary_large_image.'));
    if (meta['og:image'] && !/^https?:\/\//i.test(meta['og:image'])) list.push(issue('bad', 'og:image must be a full address starting with https://.', meta['og:image']));
    if (meta['og:image'] && !meta['og:image:width']) list.push(issue('warn', 'Add og:image:width and og:image:height so the picture shows on the first share. 1200 × 630 is a safe size.'));
    if (title.length > 70) list.push(issue('warn', `The title has ${title.length} characters and will probably be cut.`));
    if (desc.length > 200) list.push(issue('warn', `The description has ${desc.length} characters; most apps show fewer than 200.`));
    if (!list.length) list.push(issue('ok', 'All the important tags are there.'));
    const pic = (ratio: string, w = '100%') => h('div', { style: `aspect-ratio:${ratio};width:${w};flex:none;background:var(--surface-3);display:grid;place-items:center;overflow:hidden;color:var(--text-3);font-size:13px;text-align:center` },
      o.load && imgOk ? h('img', { src: img, alt: 'Preview image', referrerpolicy: 'no-referrer', style: 'width:100%;height:100%;object-fit:cover' }) : img ? 'Image not loaded' : 'No image');
    const box = 'border:1px solid var(--border);border-radius:var(--radius);overflow:hidden;background:var(--surface);max-width:520px';
    const body = (lines: number) => h('div', { style: 'padding:10px 12px;min-width:0' }, h('div', { class: 'tk-hint' }, host || 'your-site.com'), h('div', { style: 'font-weight:650;overflow-wrap:anywhere' }, title || '(no title)'), h('div', { style: `font-size:13.5px;color:var(--text-2);display:-webkit-box;-webkit-line-clamp:${lines};-webkit-box-orient:vertical;overflow:hidden` }, desc));
    return [
      grid2(panel('Large card', h('div', { style: box }, pic('1.91 / 1'), body(2))), panel('Compact card (chat apps)', h('div', { style: box + ';display:flex' }, pic('1 / 1', '110px'), body(3)))),
      panel('Checks', issueList(list)),
      tablePanel('Tags found', ['Tag', 'Content'], Object.entries(meta).filter(([k]) => /^(og|twitter|article|product|fb):|^description$/.test(k)).map(([k, v]) => [k, h('span', { class: 'dv-break' }, v)]), 'meta-tags.csv'),
    ];
  },
});

// ---------------------------------------------------------------------------
// SERP preview
// ---------------------------------------------------------------------------
const serp = (root: HTMLElement) => {
  styles();
  let mode: 'desktop' | 'mobile' = 'desktop';
  const box = h('div', { class: 'tk-col' });
  const upd = debounce(() => render(), 60);
  const t = input({ value: 'Handmade Leather Bags With Free Delivery | Example Shop', onInput: () => upd() });
  const d = textarea({ rows: 4, value: 'Shop handmade leather bags with free delivery. Every bag is cut and stitched by hand in our workshop and comes with a five-year repair promise.', onInput: () => upd() });
  const u = input({ value: 'https://www.example.com/bags/leather/', onInput: () => upd() });
  const site = input({ value: 'Example Shop', onInput: () => upd() });
  const kw = input({ value: 'leather bags', onInput: () => upd() });
  const date = checkbox('Show a date before the description', { onChange: () => upd() });
  const bold = (s: string) => {
    const words = kw.value.trim().split(/\s+/).filter(Boolean).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (!words.length) return [s];
    return s.split(new RegExp(`(${words.join('|')})`, 'gi')).map((p, i) => (i % 2 ? h('b', null, p) : p));
  };
  const status = (v: number, min: number, max: number) => (v === 0 ? 'Empty' : v > max ? 'Too long' : v < min ? 'Short' : 'Good');
  function render() {
    const L = LIMIT[mode];
    const title = t.value.trim(), desc = d.value.replace(/\s+/g, ' ').trim();
    let host = 'example.com', path: string[] = [], err = '';
    try {
      const x = new URL(u.value.trim());
      host = `${x.protocol}//${x.hostname}`;
      path = x.pathname.split('/').filter(Boolean).map((p) => { try { return decodeURIComponent(p); } catch { return p; } });
    } catch { err = 'Enter a full page address that starts with https://.'; }
    const tw = Math.round(pxWidth(title, L.size)), dw = Math.round(pxWidth(desc, 14));
    const prefix = date.input.checked ? `${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} — ` : '';
    const room = L.desc - pxWidth(prefix, 14);
    setChildren(box,
      panel('Preview', h('div', { style: `max-width:${mode === 'desktop' ? 652 : 390}px;font-family:Arial,'Liberation Sans',Helvetica,sans-serif;border:1px solid var(--border);border-radius:var(--radius);padding:16px;background:var(--surface)` },
        h('div', { style: 'display:flex;gap:10px;align-items:center' }, h('span', { style: 'width:28px;height:28px;border-radius:50%;background:var(--surface-3);display:grid;place-items:center;font-size:13px;color:var(--text-2);flex:none' }, (site.value.trim()[0] ?? 'S').toUpperCase()),
          h('div', { style: 'min-width:0' }, h('div', { style: 'font-size:14px' }, site.value.trim() || host.replace(/^https?:\/\//, '')), h('div', { style: 'font-size:12px;color:var(--text-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap' }, [host, ...path].join(' › ')))),
        h('div', { style: `font-size:${L.size}px;line-height:1.3;color:var(--accent);margin:8px 0 4px;overflow-wrap:anywhere` }, title ? fitPx(title, L.size, L.title) : '(no title)'),
        h('div', { style: 'font-size:14px;line-height:1.58;color:var(--text-2);overflow-wrap:anywhere' }, prefix ? h('span', { style: 'color:var(--text-3)' }, prefix) : null, desc ? bold(fitPx(desc, 14, room)) : 'No description: the search engine will pick text from the page.'))),
      statGrid([
        { label: 'Title width', value: `${tw} / ${L.title} px`, hint: `${title.length} characters · ${status(tw, 285, L.title)}` },
        { label: 'Description width', value: `${dw} / ${L.desc} px`, hint: `${desc.length} characters · ${status(dw, 430, L.desc)}` },
        { label: 'Keyword', value: !kw.value.trim() ? '—' : title.toLowerCase().includes(kw.value.trim().toLowerCase()) ? 'In title' : desc.toLowerCase().includes(kw.value.trim().toLowerCase()) ? 'In description' : 'Not found' },
      ]),
      err ? notice(err, 'warn') : null,
      notice('The limits are estimates. Search engines change their layout often and may rewrite titles and descriptions for a query.', 'info'),
    );
  }
  root.append(h('div', { class: 'tk-side' },
    panel('Page details', h('div', { class: 'tk-col' }, segmented([{ value: 'desktop', label: 'Desktop' }, { value: 'mobile', label: 'Mobile' }], { value: mode, onChange: (v) => { mode = v as typeof mode; render(); } }), field('Title', t), field('Meta description', d), field('Page address', u), field('Site name', site), field('Keyword to highlight', kw), date)), box));
  render();
};

const titleLength = inspectTool({
  label: 'Titles (one per line)', mono: false, rows: 7, accept: '.txt,.csv,text/*',
  sample: 'Handmade Leather Bags With Free Delivery | Example Shop\nBags\nThe Complete Beginner’s Guide to Choosing, Cleaning and Repairing Handmade Leather Bags in 2026',
  options: [{ key: 'max', label: 'Pixel limit', type: 'range', min: 400, max: 700, step: 10, default: 580, unit: 'px' }, { key: 'suffix', label: 'Add to every title', type: 'text', placeholder: ' | Brand' }],
  run: (s, o) => {
    const all = s.split(/\r?\n/).map((x) => x.trim()).filter(Boolean).slice(0, 2000).map((x) => x + (o.suffix ?? ''));
    const rows = all.map((t) => {
      const w = Math.round(pxWidth(t, 20));
      const state = w > o.max ? 'Too long' : t.length < 30 ? 'Short' : 'Good';
      return { t, w, state, shown: fitPx(t, 20, o.max) };
    });
    return [
      statGrid([{ label: 'Titles', value: rows.length }, { label: 'Good', value: rows.filter((r) => r.state === 'Good').length }, { label: 'Too long', value: rows.filter((r) => r.state === 'Too long').length }, { label: 'Short', value: rows.filter((r) => r.state === 'Short').length }]),
      tablePanel('Results', ['Shown as', 'Characters', 'Pixels', 'Result'], rows.map((r) => [r.shown, [...r.t].length, r.w, badge(r.state, r.state === 'Good' ? 'ok' : r.state === 'Short' ? 'warn' : 'bad')]), 'title-lengths.csv', rows.map((r) => [r.t, [...r.t].length, r.w, r.state])),
      h('p', { class: 'tk-hint' }, 'Width is measured in 20px Arial, close to desktop search results.'),
    ];
  },
});

// ---------------------------------------------------------------------------
// Keyword density
// ---------------------------------------------------------------------------
const STOP = new Set("a about after all also am an and any are as at be because been before being but by can could did do does for from get had has have he her here him his how i if in into is it its just like me more most my no not now of on one only or other our out over she so some such than that the their them then there these they this those through to too up us very was we were what when where which who why will with would you your it's don't i'm you're we're they're that's".split(' '));
const density = inspectTool({
  label: 'Text or HTML', mono: false, rows: 10, sample: 'Leather bags last longer when you clean them. A leather bag needs a soft cloth, a little water and a good leather conditioner. Clean leather bags every three months, and keep each leather bag away from heat. A dry bag cracks; a conditioned bag stays soft.',
  options: [
    { key: 'kw', label: 'Check a keyword or phrase', type: 'text', default: 'leather bag' },
    { key: 'n', label: 'Phrase length', type: 'segmented', options: [{ value: '1', label: '1 word' }, { value: '2', label: '2 words' }, { value: '3', label: '3 words' }], default: '1' },
    { key: 'stop', label: 'Ignore common English words', type: 'checkbox', default: true },
    { key: 'min', label: 'Minimum uses', type: 'number', min: 1, default: 1 },
  ],
  run: (s, o) => {
    let src = s;
    if (/<(p|div|body|html|h\d|span|li)\b[^>]*>/i.test(s)) {
      const d = parseHtml(s);
      d.querySelectorAll('script,style,noscript,template').forEach((e) => e.remove());
      const tw = d.createTreeWalker(d.body, 4);
      while (tw.nextNode()) tw.currentNode.nodeValue = (tw.currentNode.nodeValue ?? '').replace(/\s+/g, ' ');
      d.querySelectorAll('p,div,li,h1,h2,h3,h4,h5,h6,td,th,br,section,article,header,footer,blockquote,dt,dd').forEach((e) => { e.prepend(' \n '); e.append(' \n '); });
      src = d.body.textContent ?? '';
    }
    const word = /[\p{L}\p{M}\p{N}]+(?:(?:['’-]|[.,](?=\p{N}))[\p{L}\p{M}\p{N}]+)*/gu;
    const sentences = src.toLowerCase().replace(/’/g, "'").split(/[.!?;:]+(?=[\s"')\]”’]|$)|\n+|[…。！？]/).map((x) => x.match(word) ?? []);
    const total = sentences.reduce((n, x) => n + x.length, 0);
    if (!total) throw new Error('No words found.');
    const n = Number(o.n);
    const count = new Map<string, number>();
    for (const w of sentences) for (let i = 0; i + n <= w.length; i++) {
      const p = w.slice(i, i + n);
      if (o.stop && (n === 1 ? STOP.has(p[0]) : STOP.has(p[0]) || STOP.has(p[n - 1]))) continue;
      const k = p.join(' ');
      count.set(k, (count.get(k) ?? 0) + 1);
    }
    const min = Number.isFinite(o.min) ? o.min : 1;
    const rows = [...count].filter(([, c]) => c >= min).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 300);
    const kw = String(o.kw ?? '').toLowerCase().replace(/’/g, "'").match(word) ?? [];
    let hits = 0;
    if (kw.length) for (const w of sentences) for (let i = 0; i + kw.length <= w.length; i++) if (kw.every((k, j) => w[i + j] === k)) hits++;
    const pc = (c: number, len: number) => ((c * len) / total) * 100;
    return [
      statGrid([{ label: 'Words', value: total }, { label: 'Unique words', value: new Set(sentences.flat()).size }, ...(kw.length ? [{ label: `“${kw.join(' ')}”`, value: `${hits} ×`, hint: `${pc(hits, kw.length).toFixed(2)}% of all words` }] : [])]),
      kw.length && pc(hits, kw.length) > 5 ? notice('The keyword makes up more than 5% of the text. It may read as stuffed; try synonyms.', 'warn') : null,
      tablePanel('Most used', ['Phrase', 'Uses', 'Density'], rows.map(([k, c]) => [k, c, `${pc(c, n).toFixed(2)}%`]), 'keyword-density.csv'),
      h('p', { class: 'tk-hint' }, 'Density = uses × words in the phrase ÷ total words. There is no ideal value; write for people first.'),
    ];
  },
});

// ---------------------------------------------------------------------------
// Headings
// ---------------------------------------------------------------------------
const headingsOf = (d: Document) => [...d.querySelectorAll('h1,h2,h3,h4,h5,h6,[role=heading]')].map((el) => ({
  el, level: /^H[1-6]$/.test(el.tagName) && !el.hasAttribute('aria-level') ? Number(el.tagName[1]) : Number(el.getAttribute('aria-level')) || 2,
  text: text(el) || [...el.querySelectorAll('img')].map((i) => i.getAttribute('alt') ?? '').join(' ').trim(),
}));
const headings = inspectTool({
  label: 'Page HTML', sample: SAMPLE_PAGE, accept: '.html,.htm,text/html',
  run: (s) => {
    const hs = headingsOf(parseHtml(s));
    if (!hs.length) throw new Error('No headings (h1 to h6) found in this HTML.');
    const list: HTMLElement[] = [];
    const h1 = hs.filter((x) => x.level === 1);
    if (!h1.length) list.push(issue('bad', 'No h1. Give the page one main heading.'));
    if (h1.length > 1) list.push(issue('warn', `${h1.length} h1 headings. One is clearer for readers and screen readers.`));
    let prev = 0;
    hs.forEach((x, i) => {
      if (!x.text) list.push(issue('bad', `Heading ${i + 1} is empty.`, snippet(x.el)));
      if (prev && x.level > prev + 1) list.push(issue('warn', `Jumps from h${prev} to h${x.level}: “${x.text || 'empty'}”.`));
      if (x.text.length > 90) list.push(issue('warn', `Very long heading (${x.text.length} characters): “${x.text.slice(0, 80)}…”`));
      prev = x.level;
    });
    const seen = new Map<string, number>();
    hs.forEach((x) => x.text && seen.set(x.text.toLowerCase(), (seen.get(x.text.toLowerCase()) ?? 0) + 1));
    for (const [t, c] of seen) if (c > 1) list.push(issue('warn', `“${t}” is used ${c} times.`));
    if (!list.length) list.push(issue('ok', 'The heading structure looks good.'));
    const outline = hs.map((x) => `${'  '.repeat(x.level - 1)}h${x.level} ${x.text || '(empty)'}`).join('\n');
    return [
      statGrid([1, 2, 3, 4, 5, 6].map((l) => ({ label: `h${l}`, value: hs.filter((x) => x.level === l).length }))),
      panel({ title: 'Outline', actions: [copyButton(() => outline)] }, h('div', null, hs.map((x) => h('div', { style: `padding:5px 0;padding-left:${(x.level - 1) * 22}px;display:flex;gap:8px;align-items:baseline` }, badge('h' + x.level, x.text ? '' : 'bad'), x.text || h('i', { style: 'color:var(--danger)' }, 'empty'))))),
      panel('Checks', issueList(list)),
    ];
  },
});

// ---------------------------------------------------------------------------
// Alt text
// ---------------------------------------------------------------------------
const alt = inspectTool({
  label: 'Page HTML', sample: SAMPLE_PAGE, accept: '.html,.htm,text/html',
  options: [{ key: 'only', label: 'Show only images with a problem', type: 'checkbox', default: false }],
  run: (s, o) => {
    const els = [...parseHtml(s).querySelectorAll('img,input[type=image],area[href],svg[role=img],[role=img]:not(svg):not(img)')];
    if (!els.length) throw new Error('No images found in this HTML.');
    const rows = els.map((el) => {
      const native = /^(IMG|INPUT|AREA)$/.test(el.tagName);
      const a = native ? el.getAttribute('alt') : (el.getAttribute('aria-label') ?? (text(el.querySelector('title')) || null));
      const label = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby');
      const src = el.getAttribute('src') ?? el.getAttribute('data-src') ?? el.getAttribute('href') ?? `<${el.tagName.toLowerCase()}>`;
      const link = el.closest('a,button');
      const linkName = link ? text(link) || link.getAttribute('aria-label') || link.getAttribute('title') || '' : '';
      const v = (a ?? '').trim();
      let kind: 'bad' | 'warn' | 'ok' = 'ok', msg = 'Good';
      if (/^(none|presentation)$/.test(el.getAttribute('role') ?? '') || el.getAttribute('aria-hidden') === 'true') msg = 'Hidden from screen readers by its role or aria-hidden.';
      else if (a === null && !label) [kind, msg] = ['bad', 'No alt text. Screen readers may read the file name.'];
      else if (link && !linkName && !v && !label) [kind, msg] = ['bad', 'The only content of a link: the alt text must say where it leads.'];
      else if (!v && !label) [kind, msg] = el.tagName === 'IMG' ? ['ok', 'Decorative (empty alt): skipped by screen readers.'] : ['bad', 'Needs a description.'];
      else if (/\.(jpe?g|png|gif|webp|svg|avif)$/i.test(v) || /^(img|dsc|image|photo|picture|screenshot)[-_ ]?\d*$/i.test(v)) [kind, msg] = ['bad', 'This is a file name, not a description.'];
      else if (/^(image|picture|photo|graphic|icon) of\b/i.test(v)) [kind, msg] = ['warn', 'Leave out “image of”; screen readers already say it.'];
      else if (v.length > 150) [kind, msg] = ['warn', `Long (${v.length} characters). Move details into the page text.`];
      return { src, a, v, kind, msg, label };
    });
    const show = o.only ? rows.filter((r) => r.kind !== 'ok') : rows;
    return [
      statGrid([{ label: 'Images', value: rows.length }, { label: 'Problems', value: rows.filter((r) => r.kind === 'bad').length }, { label: 'Could be better', value: rows.filter((r) => r.kind === 'warn').length }, { label: 'Decorative', value: rows.filter((r) => r.kind === 'ok' && r.a !== null && !r.v && !r.label).length }]),
      show.length ? tablePanel('Images', ['Image', 'Alt text', 'Status', 'Note'], show.map((r) => [h('span', { class: 'dv-break' }, r.src.slice(0, 200)), r.a === null ? (r.label ? '(uses aria-label)' : '(missing)') : r.v || '(empty)', badge(r.kind === 'ok' ? 'OK' : r.kind === 'warn' ? 'Check' : 'Fix', r.kind), r.msg]), 'alt-text.csv') : notice('No problems found.', 'success'),
    ];
  },
});

// ---------------------------------------------------------------------------
// Accessibility checks
// ---------------------------------------------------------------------------
const ROLES = new Set('alert alertdialog application article banner blockquote button caption cell checkbox code columnheader combobox comment complementary contentinfo definition deletion dialog directory document emphasis feed figure form generic grid gridcell group heading img image insertion link list listbox listitem log main mark marquee math menu menubar menuitem menuitemcheckbox menuitemradio meter navigation none note option paragraph presentation progressbar radio radiogroup region row rowgroup rowheader scrollbar search searchbox separator slider spinbutton status strong subscript suggestion superscript switch tab table tablist tabpanel term textbox time timer toolbar tooltip tree treegrid treeitem'.split(' '));
const FOCUS = ['a[href]', 'button:not([disabled])', 'input:not([type=hidden]):not([disabled])', 'select:not([disabled])', 'textarea:not([disabled])', 'iframe', '[tabindex]'].map((x) => x + ':not([tabindex^="-"])').join(',');
function nameOf(el: Element, d: Document): string {
  const by = el.getAttribute('aria-labelledby');
  if (by) {
    const t = by.split(/\s+/).map((id) => text(d.getElementById(id))).join(' ').trim();
    if (t) return t;
  }
  const inner = el.tagName === 'IFRAME' ? '' : [text(el), ...[...el.querySelectorAll('img[alt]')].map((i) => i.getAttribute('alt')), ...[...el.querySelectorAll('[aria-label]')].map((i) => i.getAttribute('aria-label'))].join(' ').trim();
  return (el.getAttribute('aria-label') || inner || el.getAttribute('title') || '').trim();
}
const a11y = inspectTool({
  label: 'Page HTML', sample: SAMPLE_PAGE, accept: '.html,.htm,text/html', rows: 12,
  run: (s) => {
    const d = parseHtml(s);
    const full = /<html[\s>]|<!doctype/i.test(s);
    type Hit = { level: 'bad' | 'warn'; rule: string; sc: string; msg: string; els: string[] };
    const hits: Hit[] = [];
    let passed = 0;
    const rule = (level: Hit['level'], name: string, sc: string, msg: string, els: Element[] | boolean) => {
      const l = els === true ? [''] : els === false ? [] : els.map((e) => snippet(e));
      if (l.length) hits.push({ level, rule: name, sc, msg, els: l.filter(Boolean) });
      else passed++;
    };
    const $ = (q: string) => [...d.querySelectorAll(q)];
    if (full) {
      rule('bad', 'Page language', '3.1.1', 'Add a language, for example <html lang="en">.', !d.documentElement.getAttribute('lang')?.trim());
      rule('bad', 'Page title', '2.4.2', 'Add a descriptive <title>.', !text(d.querySelector('title')));
      rule('warn', 'Main landmark', '1.3.1', 'Wrap the main content in <main>.', !d.querySelector('main,[role=main]'));
    }
    rule('bad', 'Zoom is blocked', '1.4.4', 'Remove user-scalable=no and maximum-scale below 2 from the viewport tag.', $('meta[name=viewport]').filter((m) => {
      const c = m.getAttribute('content') ?? '';
      const max = /maximum-scale\s*=\s*([\d.]+)/i.exec(c)?.[1];
      return /user-scalable\s*=\s*(no|0)/i.test(c) || (max !== undefined && Number(max) < 2);
    }));
    rule('bad', 'Automatic refresh', '2.2.1', 'Do not reload or redirect the page on a timer.', $('meta[http-equiv=refresh i]').filter((m) => !/^\s*0\b/.test(m.getAttribute('content') ?? '')));
    rule('bad', 'Images without alt', '1.1.1', 'Every image needs an alt attribute. Use alt="" for decoration.', $('img:not([alt])').filter((e) => !e.hasAttribute('aria-label') && !e.hasAttribute('aria-labelledby') && !/^(none|presentation)$/.test(e.getAttribute('role') ?? '')));
    rule('bad', 'Image buttons and map areas without alt', '1.1.1', 'The alt text must say what the button does or where the area leads.', $('input[type=image],area[href]').filter((e) => !(e.getAttribute('alt') ?? '').trim() && !nameOf(e, d)));
    rule('bad', 'Links without text', '2.4.4', 'Give each link visible text, alt text or an aria-label.', $('a[href]').filter((e) => !nameOf(e, d)));
    rule('bad', 'Buttons without a name', '4.1.2', 'Give each button text or an aria-label.', [...$('button,[role=button]').filter((e) => !nameOf(e, d)), ...$('input[type=button]').filter((e) => !e.getAttribute('value') && !nameOf(e, d))]);
    const labels = $('label');
    rule('bad', 'Form fields without a label', '1.3.1', 'Connect a <label for="…">. A placeholder is not a label.', $('input:not([type=hidden]):not([type=submit]):not([type=reset]):not([type=button]):not([type=image]),select,textarea').filter((e) => {
      const own = e.getAttribute('aria-label') || e.getAttribute('title') || (e.getAttribute('aria-labelledby') ?? '').split(/\s+/).some((id) => id && text(d.getElementById(id)));
      const wrap = e.closest('label');
      return !own && !(wrap && text(wrap)) && !(e.id && labels.some((l) => l.getAttribute('for') === e.id && text(l)));
    }));
    rule('warn', 'Labels that point nowhere', '1.3.1', 'The for attribute must match the id of a field.', labels.filter((l) => l.getAttribute('for') && !d.getElementById(l.getAttribute('for')!)));
    const ids = new Map<string, Element[]>();
    $('[id]').forEach((e) => ids.set(e.id, [...(ids.get(e.id) ?? []), e]));
    rule('warn', 'Duplicate ids', '1.3.1', 'An id may be used once per page; labels and ARIA may point to the wrong element.', [...ids.values()].filter((x) => x.length > 1).map((x) => x[1]));
    rule('bad', 'Broken ARIA references', '4.1.2', 'aria-labelledby, aria-describedby and aria-controls must use ids that exist.', $('[aria-labelledby],[aria-describedby],[aria-controls]').filter((e) => ['aria-labelledby', 'aria-describedby', 'aria-controls'].some((a) => !(a === 'aria-controls' && (e.getAttribute('aria-expanded') === 'false' || e.getAttribute('aria-selected') === 'false')) && (e.getAttribute(a) ?? '').split(/\s+/).some((id) => id && !d.getElementById(id)))));
    rule('bad', 'Unknown roles', '4.1.2', 'Use a role defined by ARIA.', $('[role]').filter((e) => !(e.getAttribute('role') ?? '').toLowerCase().split(/\s+/).some((r) => ROLES.has(r) || r.startsWith('doc-') || r.startsWith('graphics-'))));
    rule('bad', 'Hidden but focusable', '4.1.2', 'aria-hidden="true" must not contain links, buttons or fields.', $('[aria-hidden=true]').filter((e) => e.matches(FOCUS) || e.querySelector(FOCUS)));
    rule('warn', 'Positive tabindex', '2.4.3', 'Use tabindex="0" or "-1"; higher numbers break the natural order.', $('[tabindex]').filter((e) => Number(e.getAttribute('tabindex')) > 0));
    rule('bad', 'Frames without a title', '4.1.2', 'Give each iframe a title that describes its content.', $('iframe').filter((e) => !nameOf(e, d) && e.getAttribute('aria-hidden') !== 'true'));
    rule('warn', 'Click handlers on plain elements', '2.1.1', 'Use a <button>, or add a role, tabindex and keyboard support.', $('div[onclick],span[onclick],li[onclick],td[onclick],p[onclick],img[onclick]').filter((e) => !e.hasAttribute('role') || !e.hasAttribute('tabindex')));
    const hs = headingsOf(d);
    rule('bad', 'Empty headings', '1.3.1', 'Remove the heading or give it text.', hs.filter((x) => !x.text).map((x) => x.el));
    rule('warn', 'Skipped heading levels', '1.3.1', 'Go down one level at a time.', hs.filter((x, i) => i > 0 && x.level > hs[i - 1].level + 1).map((x) => x.el));
    rule('warn', 'Vague link text', '2.4.4', 'Say where the link goes instead of “click here”.', $('a[href]').filter((e) => /^(click here|here|read more|more|link|this|learn more|details)\W*$/i.test(nameOf(e, d))));
    rule('warn', 'Tables without header cells', '1.3.1', 'Mark column or row headings with <th>.', $('table').filter((e) => !e.querySelector('th') && !/^(none|presentation)$/.test(e.getAttribute('role') ?? '') && e.querySelectorAll('tr').length > 1));
    rule('bad', 'Media that plays with sound', '1.4.2', 'Add controls and do not autoplay audio.', $('video[autoplay]:not([muted]),audio[autoplay]'));
    rule('warn', 'Videos without captions', '1.2.2', 'Add <track kind="captions">.', $('video:not([muted])').filter((v) => !v.querySelector('track[kind=captions],track[kind=subtitles],track:not([kind])')));
    rule('warn', 'List items outside a list', '1.3.1', 'Put <li> inside <ul>, <ol> or <menu>.', $('li').filter((e) => !/^(UL|OL|MENU)$/.test(e.parentElement?.tagName ?? '')));
    rule('bad', 'Moving text', '2.2.2', 'Replace <marquee> and <blink>.', $('marquee,blink'));
    const bad = hits.filter((x) => x.level === 'bad'), warn = hits.filter((x) => x.level === 'warn');
    const report = [['Level', 'Rule', 'WCAG', 'Advice', 'Element'], ...hits.flatMap((x) => (x.els.length ? x.els : ['']).map((e) => [x.level === 'bad' ? 'Error' : 'Warning', x.rule, x.sc, x.msg, e]))];
    return [
      statGrid([{ label: 'Errors', value: bad.length }, { label: 'Warnings', value: warn.length }, { label: 'Checks passed', value: passed }]),
      ...[...bad, ...warn].map((x) => h('div', { class: 'wb-issue ' + x.level }, h('div', { class: 'dv-flex' }, h('b', null, x.rule), badge(`WCAG ${x.sc}`), x.els.length > 1 ? badge(`${x.els.length} elements`) : null), h('div', { style: 'margin-top:3px' }, x.msg), x.els.slice(0, 5).map((e) => h('code', null, e)), x.els.length > 5 ? h('div', { class: 'tk-hint' }, `and ${x.els.length - 5} more`) : null)),
      hits.length ? textPanel('Report (CSV)', toCsv(report), 'accessibility-report.csv', 'text/csv', 6) : notice('No problems found by these checks.', 'success'),
      notice(`Static checks find only part of the problems. Color contrast, keyboard use and content added by scripts need a test on the live page.${full ? '' : ' Page-level checks were skipped because this is not a full document.'}`, 'info'),
    ];
  },
});

// ---------------------------------------------------------------------------
// Links
// ---------------------------------------------------------------------------
const links = inspectTool({
  label: 'Page HTML', sample: SAMPLE_PAGE, accept: '.html,.htm,text/html',
  options: [
    { key: 'base', label: 'Page address (to complete relative links)', type: 'text', default: 'https://www.example.com/bags/', width: 'lg' },
    { key: 'kind', label: 'Show', type: 'select', options: [{ value: 'all', label: 'All links' }, { value: 'internal', label: 'Internal' }, { value: 'external', label: 'External' }, { value: 'other', label: 'Email, phone and other' }], default: 'all' },
    { key: 'uniq', label: 'Unique addresses only', type: 'checkbox', default: true },
  ],
  run: (s, o) => {
    const d = parseHtml(s);
    let base: URL | null = null;
    const page = String(o.base ?? '').trim(), tag = d.querySelector('base[href]')?.getAttribute('href')?.trim();
    if (page) try { base = new URL(page); } catch { /* reported below */ }
    if (page && (!base || !/^https?:$/.test(base.protocol))) throw new Error('The page address must be complete, such as https://example.com/page.');
    if (tag) try { base = new URL(tag, base ?? undefined); } catch { /* relative <base> without a page address */ }
    let all = [...d.querySelectorAll('a[href],area[href]')].map((a) => {
      const raw = a.getAttribute('href')!.trim();
      let u = raw, kind = 'internal';
      try {
        const x = new URL(raw, base ?? 'http://relative.invalid/');
        if (!/^https?:$/.test(x.protocol)) kind = 'other';
        else if (x.hostname !== (base?.hostname ?? 'relative.invalid')) kind = 'external';
        if (base || kind !== 'internal') u = x.href;
      } catch { kind = 'other'; }
      return { u, kind, t: text(a) || a.querySelector('img')?.getAttribute('alt') || a.getAttribute('aria-label') || a.getAttribute('alt') || '', rel: a.getAttribute('rel') ?? '', target: a.getAttribute('target') ?? '' };
    });
    const total = all.length;
    if (!total) throw new Error('No links found in this HTML.');
    if (o.uniq) all = all.filter((x, i) => all.findIndex((y) => y.u === x.u) === i);
    const n = (k: string) => all.filter((x) => x.kind === k).length;
    const show = o.kind === 'all' ? all : all.filter((x) => x.kind === o.kind);
    return [
      statGrid([{ label: 'Links on the page', value: total }, { label: 'Internal', value: n('internal') }, { label: 'External', value: n('external') }, { label: 'Other', value: n('other') }, { label: 'nofollow', value: all.filter((x) => /\bnofollow\b/i.test(x.rel)).length }]),
      show.length ? tablePanel('Links', ['Address', 'Text', 'Type', 'rel', 'target'], show.map((x) => [h('span', { class: 'dv-break' }, x.u), x.t || '(no text)', x.kind, x.rel, x.target]), 'links.csv') : notice('No links of this type.', 'info'),
      show.length ? textPanel('Addresses only', show.map((x) => x.u).join('\n'), 'links.txt') : null,
    ];
  },
});

// ---------------------------------------------------------------------------
// Table to CSV
// ---------------------------------------------------------------------------
export function tableGrid(t: HTMLTableElement, fill: boolean): string[][] {
  const grid: string[][] = [];
  [...t.rows].forEach((r, y) => {
    grid[y] ??= [];
    let x = 0;
    for (const c of [...r.cells]) {
      while (grid[y][x] !== undefined) x++;
      c.querySelectorAll('br,p,div,li,h1,h2,h3,h4,h5,h6').forEach((b) => b.after(' '));
      c.querySelectorAll('script,style').forEach((b) => b.remove());
      const v = text(c);
      const cs = Math.min(1000, Math.max(1, c.colSpan)), rs = c.rowSpan === 0 ? t.rows.length - y : Math.min(c.rowSpan, t.rows.length - y);
      for (let dy = 0; dy < rs; dy++) for (let dx = 0; dx < cs; dx++) (grid[y + dy] ??= [])[x + dx] = fill || (!dx && !dy) ? v : '';
      x += cs;
    }
  });
  const w = Math.max(0, ...grid.map((r) => r.length));
  return grid.map((r) => Array.from({ length: w }, (_, i) => r[i] ?? ''));
}
const DELIM: Record<string, string> = { comma: ',', semi: ';', tab: '\t', pipe: '|' };
const pickTable = (s: string, n: number) => {
  const all = [...parseHtml(s).querySelectorAll('table')];
  if (!all.length) throw new Error('No <table> found. Paste HTML that contains a table.');
  if (!Number.isInteger(n) || n < 1 || n > all.length) throw new Error(`This HTML has ${all.length} table(s). Choose a number from 1 to ${all.length}.`);
  return all[n - 1];
};
const tableCsv = textTool({
  mono: true, inputLabel: 'HTML with a table', outputLabel: 'CSV', downloadMime: 'text/csv', downloadName: (o) => (o.delim === 'tab' ? 'table.tsv' : 'table.csv'), acceptFile: '.html,.htm,text/html',
  initial: '<table>\n  <tr><th>City</th><th>Country</th><th>Population</th></tr>\n  <tr><td>Mumbai</td><td rowspan="2">India</td><td>12,442,373</td></tr>\n  <tr><td>Pune</td><td>3,124,458</td></tr>\n  <tr><td>Paris</td><td>France</td><td>2,113,705</td></tr>\n</table>',
  sample: '<table><tr><th>Name</th><th>Note</th></tr><tr><td>Asha</td><td>Says "hi", often</td></tr></table>',
  options: [
    { key: 'n', label: 'Table number', type: 'number', min: 1, step: 1, default: 1 },
    { key: 'delim', label: 'Separator', type: 'select', options: [{ value: 'comma', label: 'Comma (CSV)' }, { value: 'semi', label: 'Semicolon' }, { value: 'tab', label: 'Tab (TSV)' }, { value: 'pipe', label: 'Pipe' }], default: 'comma' },
    { key: 'fill', label: 'Repeat merged cells', type: 'checkbox', default: true },
    { key: 'all', label: 'Quote every cell', type: 'checkbox', default: false },
  ],
  transform: (s, o) => {
    if (!s.trim()) return '';
    const d = DELIM[o.delim];
    return tableGrid(pickTable(s, o.n), o.fill).map((r) => r.map((c) => (o.all || c.includes(d) || /["\r\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(d)).join('\r\n');
  },
  extra: (out, o, s) => {
    if (!out) return null;
    const grid = tableGrid(pickTable(s, o.n), o.fill);
    return grid.length ? h('div', { style: 'margin-top:12px' }, table(grid[0], grid.slice(1), { maxRows: 100 })) : null;
  },
});

// ---------------------------------------------------------------------------
// HTML to text
// ---------------------------------------------------------------------------
const BLOCK = new Set('ADDRESS ARTICLE ASIDE BLOCKQUOTE BODY DD DETAILS DIV DL DT FIELDSET FIGCAPTION FIGURE FOOTER FORM H1 H2 H3 H4 H5 H6 HEADER HGROUP HR LI MAIN NAV OL P PRE SECTION SUMMARY TABLE TR UL'.split(' '));
const GAP = new Set('BLOCKQUOTE DL FIGURE H1 H2 H3 H4 H5 H6 OL P PRE TABLE UL'.split(' '));
export function htmlToText(html: string, o: Record<string, any>): string {
  const d = parseHtml(html);
  d.querySelectorAll('script,style,noscript,template,head,iframe,object').forEach((e) => e.remove());
  // Finished text moves to `done`, so that the end of `out` stays cheap to inspect in long documents.
  const done: string[] = [];
  let out = '', held = 0, bullet = -1;
  const br = (n: number) => {
    let e = out.length;
    while (e && (out[e - 1] === ' ' || out[e - 1] === '\t')) e--;
    out = out.slice(0, e);
    if (!out) return;
    let have = 0;
    while (have < e && out[e - 1 - have] === '\n') have++;
    out += '\n'.repeat(Math.max(0, n - have));
    if (!held && out.length > 4000) { done.push(out.slice(0, -4)); out = out.slice(-4); bullet = -1; }
  };
  const walk = (node: Node, pre: boolean, depth: number) => {
    if (node.nodeType === 3) {
      const v = node.nodeValue ?? '';
      if (pre) out += v;
      else {
        const t = v.replace(/[ \t\r\n\f]+/g, ' ');
        out += !out || /\s/.test(out[out.length - 1]) ? t.replace(/^ /, '') : t;
      }
      return;
    }
    if (node.nodeType !== 1) return;
    const el = node as HTMLElement, tag = el.tagName;
    if (el.hidden) return;
    if (tag === 'BR') return void (out += '\n');
    if (tag === 'IMG') return void (o.images && el.getAttribute('alt') && (out += `[${el.getAttribute('alt')}]`));
    if (tag === 'HR') { br(2); out += '----------'; br(2); return; }
    const block = BLOCK.has(tag);
    const nested = (tag === 'UL' || tag === 'OL') && depth > 0;
    // <li><p>…: keep the text next to its bullet.
    if (block && !(bullet === out.length && !nested)) br(GAP.has(tag) && !nested ? 2 : 1);
    if (tag === 'LI') {
      const p = el.parentElement;
      const n = p?.tagName === 'OL' ? `${(Number(p.getAttribute('start')) || 1) + [...p.children].filter((c) => c.tagName === 'LI').indexOf(el)}.` : '-';
      out += '  '.repeat(Math.max(0, depth - 1)) + n + ' ';
      bullet = out.length;
    }
    if ((tag === 'TD' || tag === 'TH') && el.previousElementSibling) out = out.replace(/ $/, '') + '\t';
    const from = out.length, hold = tag === 'A' || /^H[1-6]$/.test(tag);
    if (hold) held++;
    for (const c of [...el.childNodes]) walk(c, pre || tag === 'PRE', depth + (tag === 'UL' || tag === 'OL' ? 1 : 0));
    if (tag === 'A' && o.links) {
      const href = el.getAttribute('href') ?? '';
      const shown = out.slice(from).trim();
      if (/^(https?:|mailto:|tel:|\/)/i.test(href) && href.replace(/^(mailto|tel):/i, '') !== shown) out += ` (${href})`;
    }
    if (o.upper && /^H[1-6]$/.test(tag)) out = out.slice(0, from) + out.slice(from).toUpperCase();
    if (hold) held--;
    bullet = -1;
    if (block) br(GAP.has(tag) && !nested ? 2 : 1);
  };
  walk(d.body, false, 0);
  let res = (done.join('') + out).replace(/\u00a0/g, ' ').replace(/[ ]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (o.compact) res = res.replace(/\n{2,}/g, '\n');
  return res;
}
const toText = textTool({
  inputLabel: 'HTML', outputLabel: 'Plain text', mono: true, downloadName: 'text.txt', acceptFile: '.html,.htm,text/html',
  initial: '<h1>Weekend menu</h1>\n<p>Fresh food &amp; good company.<br>Book a table <a href="https://www.example.com/book">online</a>.</p>\n<ul>\n  <li>Tomato soup</li>\n  <li>Mains\n    <ol><li>Dosa</li><li>Biryani</li></ol>\n  </li>\n</ul>\n<table><tr><th>Day</th><th>Open</th></tr><tr><td>Sat</td><td>10–23</td></tr></table>',
  sample: SAMPLE_PAGE,
  options: [
    { key: 'links', label: 'Keep link addresses', type: 'checkbox', default: true }, { key: 'images', label: 'Keep image alt text', type: 'checkbox', default: false },
    { key: 'upper', label: 'Headings in capitals', type: 'checkbox', default: false }, { key: 'compact', label: 'No blank lines', type: 'checkbox', default: false },
  ],
  transform: (s, o) => (s.trim() ? htmlToText(s, o) : ''),
  stats: (inp, out) => [{ label: 'Characters', value: out.length }, { label: 'Words', value: out.split(/\s+/).filter(Boolean).length }, { label: 'Removed', value: inp ? `${Math.max(0, Math.round((1 - out.length / inp.length) * 100))}%` : '0%' }],
});

export default {
  'og-tag-preview': og,
  'serp-snippet-preview': serp,
  'title-length-checker': titleLength,
  'keyword-density-checker': density,
  'heading-structure-checker': headings,
  'alt-text-checker': alt,
  'html-accessibility-checker': a11y,
  'html-link-extractor': links,
  'html-table-to-csv': tableCsv,
  'html-to-text': toText,
} satisfies ToolModuleDefault;
