// Notes when the text of a page last really changed, for <lastmod> in the sitemap and for the list of changed pages
// that search engines are told about (scripts/indexnow.mjs). Run it after a build and commit the result:
//   npx astro build && node scripts/pages.mjs [dist]
// A page counts as changed when its title, description or own text changes, not when a list beside it does.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const dist = process.argv[2] ?? 'dist';
const day = process.argv[3] ?? new Date().toISOString().slice(0, 10);
const file = new URL('../src/content/pages.json', import.meta.url);
const before = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
const after = {};
let changed = 0;
const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name === 'index.html') {
      const html = fs.readFileSync(p, 'utf8');
      if (/<meta name="robots" content="noindex/.test(html)) continue;
      const url = '/' + path.relative(dist, dir).split(path.sep).filter(Boolean).map((x) => x + '/').join('');
      const head = (html.match(/<title>.*?<\/title>/s)?.[0] ?? '') + (html.match(/<meta name="description"[^>]*>/)?.[0] ?? '');
      const main = (html.match(/<main.*?<\/main>/s)?.[0] ?? '').replace(/<aside.*?<\/aside>/gs, '').replace(/<(script|style|svg)\b.*?<\/\1>/gs, '').replace(/<[^>]+>/g, ' ');
      const hash = createHash('sha1').update((head + main).replace(/[\d,]+(?= (?:free|tools|tool|मुफ़्त|टूल))/g, '#').replace(/\s+/g, ' ')).digest('hex').slice(0, 8);
      const old = before[url];
      after[url] = old?.[1] === hash ? old : [day, hash];
      if (after[url] !== old) changed++;
    }
  }
};
walk(dist);
fs.writeFileSync(file, '{\n' + Object.keys(after).sort().map((u) => `${JSON.stringify(u)}:${JSON.stringify(after[u])}`).join(',\n') + '\n}\n');
console.log(`${Object.keys(after).length} pages, ${changed} new or changed`);
