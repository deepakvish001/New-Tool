// Renders PWA icons and the default Open Graph image into public/. Run: node scripts/gen-brand-assets.cjs
const { chromium } = require('playwright');
const path = require('path');
const out = (f) => path.join(__dirname, '..', 'public', f);
const T = '<path fill="#fff" fill-rule="evenodd" d="M9.5 7h13a3.5 3.5 0 0 1 0 7H19.5v8.5a3.5 3.5 0 0 1-7 0V14h-3a3.5 3.5 0 0 1 0-7Zm12.8 1.9a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2Z"/>';
const fs = require('fs');
const font = fs.readFileSync(path.join(__dirname, '..', 'node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2')).toString('base64');
const icon = (size) => `<html><body style="margin:0;background:#0b6b4f"><svg width="${size}" height="${size}" viewBox="0 0 32 32">${T}</svg></body></html>`;
const src = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const NAME = /name: '([^']+)'/.exec(src('site.config.ts'))[1];
// Category id, name, line and colour, read from the source so the pictures follow it.
const cats = [...src('tools/categories.ts').matchAll(/id: '([^']+)',\s*name: '([^']+)',\s*tagline: '((?:[^'\\]|\\.)*)'[\s\S]*?color: '([^']+)'/g)].map((m) => ({ id: m[1], big: m[2] + ' tools', small: m[3].replace(/\\'/g, "'"), color: m[4] }));
cats.push({ id: 'guides', big: 'Step by step guides', small: 'Form photos, PDFs, bills and resumes, done on your phone.', color: '#17936d' });
const og = (big, small, color = '#17936d') => `<html><style>@font-face{font-family:B;src:url(data:font/woff2;base64,${font});font-weight:200 800}</style><body style="margin:0;width:1200px;height:630px;font-family:B;background:#0c1f19;color:#eef5f2;box-sizing:border-box;padding:76px 80px;display:flex;flex-direction:column;justify-content:space-between;border-left:28px solid ${color}">
<div style="display:flex;align-items:center;gap:20px;font-size:46px;font-weight:700;letter-spacing:-1.5px"><svg width="68" height="68" viewBox="0 0 32 32"><rect width="32" height="32" rx="9" fill="#17936d"/>${T}</svg>${NAME}</div>
<div style="font-size:112px;font-weight:700;line-height:.98;letter-spacing:-5px">${big}</div>
<div style="font-size:32px;color:#a9beb5;font-weight:450">${small}</div></body></html>`;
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
  const list = [['og.png', 'Small tools,<br>one tidy place', 'Images, PDF, India, documents, code and more. Free, with no uploads.'], ...cats.map((c) => [`og/${c.id}.png`, c.big, c.small, c.color])];
  for (const [file, ...x] of list) {
    await p.setContent(og(...x));
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: out(file) });
  }
  await b.close();
})();
