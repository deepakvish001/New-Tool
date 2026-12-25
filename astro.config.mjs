// @ts-check
import fs from 'node:fs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Public URL of the deployed site (used for sitemap, canonical and Open Graph URLs).
// Set SITE_URL when building for production, e.g. SITE_URL=https://example.com npm run build
// On Vercel the production domain is picked up automatically when SITE_URL is not set.
const SITE_URL =
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '') ||
  'https://tuloza.vercel.app';

/** @type {Record<string, [day: string, hash: string]>} */
const PAGES = JSON.parse(fs.readFileSync(new URL('./src/content/pages.json', import.meta.url), 'utf8'));

export default defineConfig({
  site: SITE_URL,
  trailingSlash: 'always',
  // OUT_DIR / VITE_CACHE_DIR let several builds or dev servers run side by side.
  outDir: process.env.OUT_DIR || './dist',
  integrations: [
    sitemap({
      // Personal pages are not for search engines; Hindi pages point to their English twin and back.
      filter: (page) => !/\/(settings|favorites|recent)\/$/.test(page),
      i18n: { defaultLocale: 'en', locales: { en: 'en', hi: 'hi' } },
      // The day the text of a page last changed (scripts/pages.mjs). A date that is always today would be ignored.
      serialize: (item) => {
        const seen = PAGES[decodeURI(new URL(item.url).pathname)];
        return seen ? { ...item, lastmod: seen[0] } : item;
      },
    }),
  ],
  build: { format: 'directory' },
  devToolbar: { enabled: false },
  vite: {
    cacheDir: process.env.VITE_CACHE_DIR || 'node_modules/.vite',
    build: { chunkSizeWarningLimit: 4000 },
    worker: { format: 'es' },
    optimizeDeps: { exclude: ['@ffmpeg/ffmpeg', '@ffmpeg/util', 'harper.js', 'libarchive.js', 'sql.js', '@neslinesli93/qpdf-wasm'] },
  },
});
