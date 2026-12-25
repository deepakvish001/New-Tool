#!/usr/bin/env node
// Smoke test: opens tool pages in headless Chromium and checks that each tool mounts without errors.
//
// Usage:
//   node scripts/smoke.mjs --base http://localhost:4321 [--category images] [--slugs a,b,c] [--concurrency 4]
//                          [--screenshots dir] [--timeout 20000]
// Exit code 1 if any tool fails. Also prints registry problems reported by the dev server.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
import fs from 'node:fs';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, arr) => {
    if (a.startsWith('--')) acc.push([a.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : 'true']);
    return acc;
  }, []),
);
const base = (args.base || 'http://localhost:4321').replace(/\/$/, '');
const concurrency = Number(args.concurrency || 4);
const timeout = Number(args.timeout || 25000);
const shotDir = args.screenshots;
if (shotDir) fs.mkdirSync(shotDir, { recursive: true });

const prefix = args.prefix || '/tools/'; // e.g. --prefix /hi/tools/ with --slugs
const index = await fetch(`${base}/search-index.json`).then((r) => r.json());
let slugs = index.tools.map((t) => ({ slug: t[0], cat: t[3] }));
if (args.category) {
  const cats = args.category.split(',');
  slugs = slugs.filter((s) => cats.includes(s.cat));
}
if (args.slugs) {
  const want = new Set(args.slugs.split(','));
  slugs = slugs.filter((s) => want.has(s.slug));
}
console.log(`Testing ${slugs.length} tool page(s) on ${base}`);

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
// Block Vite live reload so edits elsewhere don't interrupt a dev-server run.
if (/localhost|127\.0\.0\.1/.test(base)) await context.routeWebSocket(/.*/, () => {});
const results = [];
let next = 0;

async function worker() {
  const page = await context.newPage();
  while (next < slugs.length) {
    const { slug, cat } = slugs[next++];
    const errors = [];
    const onConsole = (m) => {
      if (m.type() === 'error') {
        const t = m.text();
        // Ignore noise unrelated to the tool itself.
        if (/favicon|manifest|sw\.js|Failed to load resource: the server responded with a status of 404/.test(t)) return;
        errors.push('console: ' + t);
      }
    };
    const onPageError = (e) => errors.push('pageerror: ' + (e?.message || e));
    page.on('console', onConsole);
    page.on('pageerror', onPageError);
    const t0 = Date.now();
    let status = 'ok';
    try {
      const resp = await page.goto(`${base}${prefix}${slug}/`, { waitUntil: 'domcontentloaded', timeout });
      if (!resp || resp.status() >= 400) throw new Error(`HTTP ${resp?.status()}`);
      await page.waitForSelector('#tool-root[data-ready="1"], [data-tool-error]', { timeout });
      const err = await page.$('[data-tool-error]');
      if (err) {
        status = 'error';
        errors.push('tool: ' + (await err.innerText()).replace(/\s+/g, ' ').slice(0, 300));
      }
      const empty = await page.$eval('#tool-root', (el) => el.children.length === 0);
      if (empty) {
        status = 'error';
        errors.push('tool rendered nothing');
      }
      await page.waitForTimeout(400);
      if (shotDir) await page.screenshot({ path: `${shotDir}/${slug}.png`, fullPage: false });
    } catch (e) {
      status = 'error';
      errors.push(String(e.message || e).split('\n')[0]);
    }
    if (errors.length && status === 'ok') status = 'error';
    page.off('console', onConsole);
    page.off('pageerror', onPageError);
    results.push({ slug, cat, status, ms: Date.now() - t0, errors });
    process.stdout.write(status === 'ok' ? '.' : 'F');
  }
  await page.close();
}

await Promise.all(Array.from({ length: Math.min(concurrency, slugs.length) }, worker));
await browser.close();
console.log('\n');
const failed = results.filter((r) => r.status !== 'ok');
for (const f of failed) {
  console.log(`FAIL ${f.cat}/${f.slug}`);
  for (const e of f.errors.slice(0, 5)) console.log('   ' + e.slice(0, 400));
}
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
