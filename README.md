# ToolNest

A fast, private collection of 680 free online tools for images, PDFs, data, code, text, design, media, business and more. Every tool runs **entirely in the browser**: files are never uploaded.

- Static site built with [Astro](https://astro.build), plain TypeScript tools, no backend.
- One page per tool (`/tools/<slug>/`) with SEO metadata, JSON-LD, FAQ and related tools.
- Search all tools with <kbd>Ctrl</kbd>+<kbd>K</kbd>, favorites and recently used tools, dark mode.
- "Universal drop" on the home page: drop any file and pick a tool to open it with.
- Installable PWA that keeps working offline.

## What's inside

| Category | Tools | Highlights |
|---|---|---|
| Images | 121 | photo editor, compressor, resizer, converters (incl. HEIC), OCR, passport photo, effects, favicons, mockups, GIF maker |
| PDF | 68 | merge, split, compress, edit, sign, organize, protect/unlock (AES-256), watermark, page numbers, PDF ⇄ images, Word/PowerPoint/Excel to PDF |
| Data | 51 | CSV Studio (500k+ rows), JSON Studio, CSV/JSON/YAML/XML/TOML/Excel/SQL converters, statistics |
| Developer | 167 | regex tester, diff, JWT, hashes, Base64, cron, cURL converter (13 languages), HTTP client, playgrounds, subnet calculator |
| Text | 84 | word counter, case converters, diff, Markdown editor, fancy text, text to speech, typing test, handwriting |
| Design | 75 | color tools, palettes, gradients, CSS generators, contrast checker, SVG optimizer, code to image |
| Files | 22 | ZIP create/extract, hex viewer, batch rename, duplicate finder, file splitter, encoding converter |
| Utilities | 104 | scientific calculator, unit converters, finance calculators, QR codes and barcodes, timers |
| Business | 49 | invoices, quotes, receipts and purchase orders as PDFs, margin/markup/ROI/ad metrics |
| Social | 62 | post image templates for every platform, character counter, thread splitter, caption tools |
| Security | 41 | passwords, encryption, 2FA (TOTP), SSH/RSA keys, bcrypt, steganography, metadata removal |
| Media | 53 | audio trimmer, MP3 converter, screen/voice/webcam recorder, video to GIF, tuner, metronome |
| India | 35 | income tax (new vs old regime), GST, GST invoice, UPI QR, PAN/GSTIN/Aadhaar checks, PPF/FD/RD/EPF/HRA |

Counts include tools listed in more than one category (680 unique tools, 134 of them marked "New").

## Quick start

```bash
npm install
npm run dev        # http://localhost:4321
```

```bash
npm run build      # static site in dist/
npm run preview    # serve dist/ locally
```

Set your real domain when building for production (used for canonical URLs, sitemap and Open Graph):

```bash
SITE_URL=https://your-domain.com npm run build
```

## Deploying

`dist/` is plain static files. Any static host works:

- **Vercel (set up):** the Vercel project `toolnest` is linked to this GitHub repository. Every push deploys automatically: pushes to `main` go to production, other branches get preview URLs. `vercel.json` sets caching and security headers. The production domain is used for canonical URLs automatically; set `SITE_URL` once you add a custom domain.
- **Netlify / Cloudflare Pages:** build command `npm run build`, output directory `dist`, and set the `SITE_URL` environment variable.
- **GitHub Pages / any web server:** upload the contents of `dist/`.

## Rename / rebrand

Edit `src/site.config.ts` (name, tagline, description, logo mark, theme color), replace `public/favicon.svg`, then regenerate the app icons and social image with `node scripts/gen-brand-assets.cjs` (edit the text inside it first).

## Project layout

```
src/
  site.config.ts          branding
  tools/
    categories.ts         categories (name, icon, color)
    types.ts              ToolMeta / ToolMount types
    registry.ts           collects all tool metadata, validates it
    <category>/meta.ts    tool metadata for a category
    <category>/<slug>.ts  tool implementation (default export = mount function)
  lib/
    ui.ts                 UI kit used by tools (controls, drop zone, downloads, ...)
    options.ts            declarative option forms
    factories.ts          textTool, calcTool, unitTool, imageTool, generatorTool, fileTool
  pages/                  home, category pages, tool pages, search index, settings ...
  scripts/                client scripts (tool runner, search palette)
docs/TOOL_GUIDE.md        how to add a tool
scripts/smoke.mjs         opens every tool page in headless Chromium and checks it mounts
```

## Adding a tool

1. Add an entry to `src/tools/<category>/meta.ts`.
2. Create `src/tools/<category>/<slug>.ts`. Most tools are a few lines with a factory:

```ts
import { textTool } from '../../lib/factories';
export default textTool({ transform: (s) => s.split('').reverse().join('') });
```

See [`docs/TOOL_GUIDE.md`](docs/TOOL_GUIDE.md) for every option.

## Testing

```bash
npm run build && npm run preview -- --port 4321 &
node scripts/smoke.mjs --base http://localhost:4321            # every tool
node scripts/smoke.mjs --base http://localhost:4321 --category pdf
```

The production build fails if tool metadata is invalid (duplicate slug, missing implementation, unknown icon).
