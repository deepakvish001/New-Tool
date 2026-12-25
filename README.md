# Tuloza

A fast, private collection of 1,300+ free online tools for images, PDFs, data, code, text, design, media, business and more. Every tool runs **entirely in the browser**: files are never uploaded.

- Static site built with [Astro](https://astro.build), plain TypeScript tools, no backend.
- One page per tool (`/tools/<slug>/`) with SEO metadata, JSON-LD, FAQ and related tools.
- Search all tools with <kbd>Ctrl</kbd>+<kbd>K</kbd> or <kbd>/</kbd>, saved and recently used tools, dark mode.
- English and Hindi: more than 100 tools, the guides and a home page of its own under `/hi/`.
- "Universal drop" on the home page: drop any file and pick a tool to open it with.
- Installable PWA that keeps working offline.

## What's inside

18 categories in four groups. Counts are shown on the site and come from the tool metadata at build time.

| Group | Categories |
|---|---|
| Files and media | Images, PDF, Media, Documents, Files |
| Everyday | India, Utilities, Converters, Health, Education |
| Work | Business, Data, Developer, Design |
| Words and AI | AI, Text, Social, Security |

AI tools run in the browser with `@huggingface/transformers`. They download a model from the Hugging Face CDN after the visitor clicks, and process everything on the device.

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

- **Vercel (set up):** the Vercel project `tuloza` is linked to this GitHub repository. Every push deploys automatically: pushes to `main` go to production, other branches get preview URLs. `vercel.json` sets caching and security headers. The production domain is used for canonical URLs automatically; set `SITE_URL` once you add a custom domain.
- **Netlify / Cloudflare Pages:** build command `npm run build`, output directory `dist`, and set the `SITE_URL` environment variable.
- **GitHub Pages / any web server:** upload the contents of `dist/`.

## Rename / rebrand

Edit `src/site.config.ts` (name, tagline, description, logo mark, theme color), replace `public/favicon.svg`, then regenerate the app icons and social images with `node scripts/gen-brand-assets.cjs` (edit the text inside it first). The category colours are made by `node scripts/gen-palettes.mjs`, which writes `src/styles/palettes.css` and the colours in `src/tools/categories.ts`.

## Project layout

```
src/
  site.config.ts          branding
  tools/
    categories.ts         categories (name, icon, color)
    sections.ts           category groups in the menu and on the home page
    groups.ts             sub-headings inside each category page
    drawers.ts            what the home page shows from each category
    types.ts              ToolMeta / ToolMount types
    registry.ts           collects all tool metadata, validates it
    <category>/meta.ts    tool metadata for a category
    <category>/<slug>.ts  tool implementation (default export = mount function)
  lib/
    ui.ts                 UI kit used by tools (controls, drop zone, downloads, ...)
    options.ts            declarative option forms
    factories.ts          textTool, calcTool, unitTool, imageTool, generatorTool, fileTool
    intent.ts             turns a typed phrase into a tool with its settings
  layouts/Base.astro      head, menu, top line and footer of every page
  components/             parts of pages (see "Look and feel")
    art/                  one drawing per file, named after its tool
    live/                 small tools that run on the home pages
    home/                 the opening mosaic (both languages) and the groups of the Hindi home page
  content/                guides, ready-made task pages, texts of categories and tools
  i18n/                   words of the site and Hindi texts of the tools
  pages/                  home, category pages, tool pages, guides, search index, settings ...
    hi/                   the Hindi pages
  scripts/                client scripts (tool runner, search window, home page, menu, theme)
  styles/                 see "Look and feel"
docs/TOOL_GUIDE.md        how to add a tool
scripts/smoke.mjs         opens every tool page in headless Chromium and checks it mounts
```

## Look and feel

No framework and no animation library. `src/styles/global.css` is on every page and brings in `fonts`, `tokens`, `palettes`, `base`, `shell` and `components`. The rest is loaded only by the pages that need it:

| File | For |
|---|---|
| `home.css` | both home pages and the small live tools |
| `category.css` | category pages, All tools |
| `tool.css`, `toolkit.css` | tool pages and the `tk-` parts that `lib/ui.ts` builds |
| `prose.css` | guides, tables, About, Privacy, Settings, page not found |

- **Colours:** set `data-c="images"` (any category) on a wrapper and everything inside takes that category's `--tint`, `--ink`, `--cat` and the other colours, light and dark.
- **Pictures:** `src/components/art/<slug>.astro` is an SVG drawn only with those variables. `<Art slug="..." />` shows it, or the tool's icon when there is no drawing. Parts with a `k-` class move once when the picture is seen. Every movement ends where it began, and none runs when the visitor asks for less motion.
- **Type:** Baloo 2 for headings and Mukta for text, cut into Latin and Devanagari files (`src/assets/fonts/README.md`). Hindi needs taller lines; the rules are at the end of `components.css`.
- **Far sections** carry the class `cv` with their height as `--hd` (computer) and `--hm` (phone), so they are laid out only when near and nothing jumps. Measure again after changing a section.

## Adding a tool

1. Add an entry to `src/tools/<category>/meta.ts`.
2. Create `src/tools/<category>/<slug>.ts`. Most tools are a few lines with a factory:

```ts
import { textTool } from '../../lib/factories';
export default textTool({ transform: (s) => s.split('').reverse().join('') });
```

See [`docs/TOOL_GUIDE.md`](docs/TOOL_GUIDE.md) for every option.

## Kits, search, Hindi and sharing

- **Kits** put several steps on one page: `src/tools/india/kit-exam-form.ts`, `src/tools/business/kit-*.ts`, `src/tools/documents/kit-job-application.ts`. Files starting with `_` are helpers, not tools.
- **Type-a-job search:** `src/lib/intent.ts` turns a phrase ("photo 20 kb") into a tool plus settings. Settings travel in the address as `?set=key:value` (`src/lib/preset.ts`).
- **Hindi pages:** add `src/i18n/hi/tools/<slug>.ts` (a `ToolText`, see `src/i18n/types.ts`) and `/hi/tools/<slug>/` is built. Strings shared by many tools live in `src/i18n/hi/common.ts`. The groups of the Hindi home page are in `src/pages/hi/index.astro`; a Hindi tool that is in none of them is added to the everyday group by itself.
- **Guides:** one file per guide in `src/content/guides/`, with the English and the Hindi text. `/guides/<slug>/` and `/hi/guides/<slug>/` are built from it, with the picture of its first tool that has one.
- **Next step and phone sharing:** a finished file can be handed to another tool (`src/scripts/next-step.ts`), and the installed app receives files from the phone's share menu (`public/sw.js`).

## Testing

```bash
npm run build && npm run preview -- --port 4321 &
node scripts/smoke.mjs --base http://localhost:4321            # every tool
node scripts/smoke.mjs --base http://localhost:4321 --category pdf
node scripts/smoke.mjs --base http://localhost:4321 --prefix /hi/tools/ --slugs image-compress,pdf-merge
```

The production build fails if tool metadata is invalid (duplicate slug, missing implementation, unknown icon).
