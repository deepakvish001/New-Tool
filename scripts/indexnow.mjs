// Tells Bing, Yandex and the other IndexNow search engines which pages are new or changed. Google does not take part:
// it reads the sitemap that is sent in through Search Console. Run it when the new version is live:
//   node scripts/indexnow.mjs https://tuloza.vercel.app [YYYY-MM-DD]
// Only pages with this date or a later one in src/content/pages.json are sent; without a date, those of the last day.
import fs from 'node:fs';

const site = new URL(process.argv[2] ?? 'https://tuloza.vercel.app');
const pages = Object.entries(JSON.parse(fs.readFileSync(new URL('../src/content/pages.json', import.meta.url), 'utf8')));
const since = process.argv[3] ?? pages.map(([, [day]]) => day).sort().at(-1);
const key = fs.readdirSync(new URL('../public/', import.meta.url)).find((f) => /^[0-9a-f]{32}\.txt$/.test(f)).slice(0, 32);
const urlList = pages.filter(([, [day]]) => day >= since).map(([u]) => new URL(u, site).toString());
const live = await fetch(new URL(`/${key}.txt`, site)).then((r) => r.text()).catch(() => '');
if (live.trim() !== key) throw new Error(`The key file is not live on ${site.host} yet`);
const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: site.host, key, keyLocation: new URL(`/${key}.txt`, site).toString(), urlList }),
});
console.log(`${urlList.length} pages since ${since}: ${res.status} ${await res.text()}`);
if (!res.ok) process.exitCode = 1;
