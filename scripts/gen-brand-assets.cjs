// Draws the app icons and the pictures for link previews into public/. Run: node scripts/gen-brand-assets.cjs
// Names, lines, colours and drawings are read from the source, so the pictures follow it.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const out = (f) => path.join(__dirname, '..', 'public', f);
const src = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f));
const text = (f) => src(f).toString('utf8');
const GREEN = '#0a7355';
const T = '<path fill="#fff" fill-rule="evenodd" d="M9.5 7h13a3.5 3.5 0 0 1 0 7H19.5v8.5a3.5 3.5 0 0 1-7 0V14h-3a3.5 3.5 0 0 1 0-7Zm12.8 1.9a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2Z"/>';
const icon = (size) => `<body style="margin:0;background:${GREEN}"><svg width="${size}" height="${size}" viewBox="0 0 32 32">${T}</svg></body>`;
const NAME = /name: '([^']+)'/.exec(text('site.config.ts'))[1];

const face = (family, file, weight, range = '') => `@font-face{font-family:'${family}';font-weight:${weight};src:url(data:font/woff2;base64,${src(`assets/fonts/${file}.woff2`).toString('base64')})${range && `;unicode-range:${range}`}}`;
const css = `${face('Baloo 2', 'baloo2-latin', '500 700')}${face('Baloo 2', 'baloo2-rupee', '500 700', 'U+20B9')}${face('Baloo 2', 'baloo2-site-hindi', '500 700', 'U+900-97F')}${face('Mukta', 'mukta-latin-400', '400')}
${text('styles/palettes.css')}
:root{--display:'Baloo 2';--paper:#fff;--brand:${GREEN}}*{box-sizing:border-box}
body{margin:0;width:1200px;height:630px;padding:44px;background:#f0f5f8;color:#17303b;font:400 34px/1.35 Mukta}
.card{display:grid;grid-template-columns:1fr 520px;gap:36px;height:542px;padding:22px 22px 22px 52px;border-radius:48px;background:var(--tint);color:var(--ink)}
.card>div:first-child{display:flex;flex-direction:column;justify-content:space-between;padding:26px 0}
.name{display:flex;align-items:center;gap:18px;font:600 42px/1 'Baloo 2'}
h1{margin:0;font:600 82px/1.02 'Baloo 2';letter-spacing:-.015em;text-wrap:balance}p{margin:0}
.art{--shade:color-mix(in srgb,var(--cat) 35%,transparent);position:relative;display:block;border-radius:32px;background:var(--ground);overflow:hidden}
.art svg{position:absolute;inset:0;width:100%;height:100%}.art text{font-family:'Baloo 2'}
.home{background:#0a5f49;color:#fff;grid-template-columns:1fr 560px}.four{display:grid;grid-template-columns:1fr 1fr;gap:16px}.four .art{background:var(--vivid);border-radius:30px}
.k-wipe{clip-path:inset(0 0 0 50%)}`;
// Drawings that are built by code in their file cannot be read as plain SVG.
const drawing = (slug) => {
  const s = text(`components/art/${slug}.astro`).replace(/^---[\s\S]*?---/, '').replace(/<style is:global>/g, '<style>').replace(/\{'([{}])'\}/g, '$1');
  return /=\{|\.map\(/.test(s) ? null : s;
};
// Stands in for them: a fan of colour cards.
const FAN = `<svg viewBox="0 0 320 200">${['cat', 'mid', 'pop', 'paper', 'deep'].map((c, i) => `<g transform="rotate(${-36 + i * 18} 160 196)"><rect x="133" y="22" width="54" height="146" rx="14" fill="var(--${c})"/><circle cx="160" cy="146" r="5" fill="var(--ground)"/></g>`).join('')}</svg>`;
const pictures = Object.fromEntries([...text('tools/drawers.ts').matchAll(/\{ id: '(\w+)',[\s\S]*?art: \[([\s\S]*?)\](?:, live|, links)/g)].map((m) => [m[1], [...m[2].matchAll(/slug: '([^']+)'/g)].map((x) => x[1])]));
const cats = [...text('tools/categories.ts').matchAll(/id: '([^']+)',\s*name: '([^']+)',\s*tagline: '((?:[^'\\]|\\.)*)'/g)].map((m) => ({
  id: m[1],
  big: { images: 'Image tools', converters: 'Converters', utilities: 'Everyday tools', documents: 'Document tools', files: 'File tools', media: 'Audio and video', education: 'Study tools' }[m[1]] ?? `${m[2]} tools`,
  small: m[3].replace(/\\'/g, "'"),
  art: pictures[m[1]].map(drawing).find(Boolean) ?? FAN,
}));
const logo = `<div class="name"><svg width="64" height="64" viewBox="0 0 32 32"><rect width="32" height="32" rx="10" fill="${GREEN}"/>${T}</svg>${NAME}</div>`;
const page = (body) => `<!doctype html><style>${css}</style><body>${body}</body>`;
const card = (c) => page(`<div class="card" data-c="${c.c ?? c.id}"><div>${logo}<h1>${c.big}</h1><p>${c.small}</p></div><span class="art">${c.art}</span></div>`);
const home = page(`<div class="card home"><div>${logo.replace(`fill="${GREEN}"`, 'fill="#ffcb52"').replace('fill="#fff"', 'fill="#0a5f49"')}<h1>What do you need done?</h1><p>Free tools for photos, PDFs, forms and bills. Your files stay on your device.</p></div><div class="four">${[['images', 'image-compress'], ['india', 'exam-form-kit'], ['pdf', 'pdf-merge'], ['documents', 'resume-builder']].map(([c, s]) => `<span class="art" data-c="${c}">${drawing(s)}</span>`).join('')}</div></div>`);

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  for (const s of [192, 512]) {
    await p.setViewportSize({ width: s, height: s });
    await p.setContent(icon(s));
    await p.screenshot({ path: out(`icon-${s}.png`) });
  }
  await p.setViewportSize({ width: 1200, height: 630 });
  fs.mkdirSync(out('og'), { recursive: true });
  const guides = { id: 'guides', c: 'images', big: 'Step by step guides', small: 'Form photos, PDFs, bills and resumes, done on your phone.', art: drawing('passport-photo-maker') };
  for (const [file, html] of [['og.png', home], ...[...cats, guides].map((c) => [`og/${c.id}.png`, card(c)])]) {
    await p.setContent(html);
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: out(file) });
  }
  await b.close();
  fs.writeFileSync(out('favicon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="10" fill="${GREEN}"/>${T}</svg>\n`);
})();
