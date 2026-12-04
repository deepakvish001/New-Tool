# design-social — design and social tools

Metadata: `src/tools/design/meta.ts`, `src/tools/social/meta.ts`. Categories `design`, `social`.
Libraries: svgo (`svgo/browser`), highlight.js (code-to-image). Fonts: system fonts + Inter/JetBrains Mono (already loaded).
Many design tools are CSS generators: live preview + copy CSS (and Tailwind where sensible).

## design (reference)
- `color-tools` — Color Picker & Converter — HEX/RGB/HSL/HSV/CMYK/OKLCH, eyedropper (EyeDropper API when available), shades [also: developer]. popular, featured
- `gradient-generator` — linear/radial/conic CSS gradients, multiple stops, presets. popular
- `svg-tools` — SVG Viewer — preview & inspect safely (sanitize, render as <img>)
- `palette-generator` — harmonies (complementary, triadic, analogous…), lock & shuffle, export CSS/Tailwind/JSON. popular
- `css-shadow` — Box Shadow Generator — layered shadows
- `border-radius` — Border Radius Generator — per-corner, blob-like 8-value
- `contrast-checker` — WCAG 2 contrast (AA/AAA), suggestions [also: developer]
- `type-scale` — modular type scale with preview & CSS vars
- `font-pairing` — curated pairings preview (system/web-safe + Google Fonts names as text), live text
- `font-inspector` — Font Preview — open local font files (.ttf/.otf/.woff/.woff2) via FontFace, specimen, glyph grid [accepts: font]
- `svg-optimizer` — SVGO in browser, before/after size
- `svg-inspector` — elements, viewBox, sizes, colors used
- `spacing-calculator` — spacing scale (4/8-pt) with CSS vars
- `text-shadow-generator`, `glassmorphism-generator`, `neumorphism-generator`, `neo-brutalism-generator`, `css-button-generator`, `css-blob-generator`, `css-noise-generator`
- `clamp-generator` — CSS clamp() for fluid type [also: developer]
- `responsive-font-calculator`
- `px-to-rem` [also: developer, utilities], `viewport-calculator` [also: developer], `grid-calculator` (8px grid) [also: utilities], `golden-ratio` [also: utilities]
- `aspect-ratio` — Aspect Ratio Calculator [also: utilities, images]
- `dpi-calculator` — DPI & Print Size [also: utilities, images]
- `background-generator` — wallpapers (gradients, shapes) any size, PNG [also: images]
- `mesh-gradient-generator` — multi-point mesh gradients, PNG & CSS [also: images]
- `pattern-generator` — dots, grids, stripes, waves, checks → SVG/PNG [also: images]
- `noise-texture-generator` — grainy PNG textures [also: images]
- `css-pattern-generator` — pure-CSS patterns with copyable code [also: images]
- `code-to-image` — Code to Image — highlighted code screenshots with themes, window chrome, padding, background (highlight.js) [also: developer, social]. featured

## design NEW (isNew: true)
- `cubic-bezier-generator` — draggable easing curve editor with animation preview
- `css-loader-generator` — spinners/loaders with copyable CSS
- `flexbox-playground` — visual flexbox generator
- `css-grid-generator` — visual grid template generator
- `gradient-text-generator` — CSS gradient text
- `css-triangle-generator`
- `color-shades-generator` — tints & shades (50–950 scale) from one color, export
- `color-name-finder` — nearest named color (CSS + extended list)
- `tailwind-colors` — Tailwind CSS default color palette reference with copy
- `emoji-picker` — searchable emoji picker with copy (embed a compact dataset in `_emoji.ts`, ~1,500 common emoji with names) [also: social, text]

## social (reference)
- `social-image-maker` — post images with photo, background, headline, templates. featured
- `social-character-counter` — limits for X, Instagram, LinkedIn, TikTok, YouTube, Facebook, SEO title/description, SMS segments. popular
- `caption-formatter` — Instagram-safe line breaks, hashtag block
- `social-image-resizer` — resize/crop to every platform size with safe-area overlay [also: images]
- `instagram-post-image` 1080×1080, `instagram-story-image` 1080×1920, `x-post-image` 1600×900, `x-header-image` 1500×500, `linkedin-post-image` 1200×627, `linkedin-banner-image` 1584×396, `youtube-thumbnail-image` 1280×720, `youtube-banner-image` 2560×1440 — one shared canvas template editor module (map by slug): background color/gradient/photo, text layers, safe areas
- `og-image-maker` — Open Graph Image 1200×630 [also: developer, design]
- `profile-picture-maker` — circle/rounded avatar with ring/background
- `line-break-formatter`, `hashtag-formatter` (#CamelCase), `thread-splitter` (X/Threads/Bluesky/Mastodon limits, numbering)

## social NEW (isNew: true)
- `whatsapp-link-generator` — click-to-chat link + QR, with prefilled message
- `youtube-thumbnail-downloader` — enter a YouTube URL, show all thumbnail sizes from img.youtube.com (images load from YouTube; nothing uploaded) [also: images]
- `youtube-timestamp-link` — make links that start at a given time
- `hashtag-counter` — count & dedupe hashtags against platform limits
Use neutral styling; never imitate a platform's own UI or logos.
