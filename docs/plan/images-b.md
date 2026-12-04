# images-b — image effects, generators and mockups

Metadata: `src/tools/images/meta.fx.ts` (already contains `grayscale-image`). Helpers: `src/tools/images/_fx-*.ts`. Category `images`.
Use `imageTool` for effects (one shared module e.g. `effects.ts` with a map by slug is fine). gifenc is available for GIF encoding.

## Reference tools (must build all)
- `image-filters` — Image Filters — film-look presets (Noir, Warm, Matte, Vintage, Cool, Fade…) with strength. popular
- `image-effects` — Image Effects — 20+ effects in one tool (duotone, halftone, sketch, emboss, posterize, glitch, etc.) with a gallery of thumbnails
- `grayscale-image` (exists), `sepia-filter`, `invert-image`, `duotone-generator`, `posterize-image`, `threshold-image`, `emboss-image`, `edge-detection` (Sobel), `photo-to-sketch`, `halftone-generator`, `pixel-art-maker` (whole-image pixelation with palette reduction), `colorize-image`, `vignette-effect`, `film-grain`, `blur-image`, `sharpen-image`, `gamma-correction`, `hue-shift`, `solarize-image` — single-effect tools with sliders and before/after compare
- `image-color-blindness` — Color Blindness Check (Image) — preview under protanopia/deuteranopia/tritanopia/achromatopsia [also: design]
- `color-blindness-simulator` — Color Blindness Simulator — images AND palettes (enter hex colors) [also: design]
- `gif-maker` — GIF Maker — animated GIF from images: order, frame delay, loop, size (gifenc) [also: media]
- `favicon-generator` — Favicon Generator — favicon.ico (multi-size, write ICO container yourself), PNGs 16–512, apple-touch-icon, site.webmanifest, HTML snippet, ZIP [also: design, developer]. popular
- `text-favicon` — Letter / Emoji Favicon — favicon from letters or emoji, colors, shape [also: design]
- `image-to-ico` — Image to ICO — multi-size .ico
- `app-icon-generator` — App Icon Generator — iOS and Android icon sets (all sizes) as ZIP [also: developer]
- `meme-generator` — Meme Generator — classic top/bottom Impact-style text, plus free text boxes [also: social]
- `add-caption` — Add Caption to Image — caption bar above/below [also: social]
- `add-text-to-image` — Add Text to Image — draggable outlined text, fonts, colors [also: social]
- `image-to-ascii` — Image to ASCII Art — characters set, width, invert, color HTML output [also: text]
- `sprite-sheet-generator` — Sprite Sheet Generator — pack images into one PNG + CSS + JSON atlas [also: design, developer]
- `placeholder-image` — Placeholder Image Generator — any size, colors, text, PNG/SVG/data URI [also: design, developer]
- `browser-mockup`, `macos-window-frame`, `windows-window-frame`, `phone-mockup`, `laptop-mockup` — frame a screenshot (draw frames with canvas, light/dark variants, background gradient, padding, shadow) [also: design, social]
- `screenshot-studio` — Screenshot Studio — beautify screenshots: background gradients, padding, rounded corners, shadow, window chrome, aspect presets for social. featured [also: social, design]
- `pixel-art-maker` (see above)

## NEW tools (isNew: true)
- `collage-maker` — Collage Maker — layouts (2–9 photos), spacing, border radius, background, export size presets [also: social]
- `instagram-grid-splitter` — Instagram Grid Splitter — split one image into 3×1, 3×2, 3×3 tiles for profile grids [also: social]
- `polaroid-frame` — Polaroid Frame — polaroid-style frame with handwritten-look caption
- `image-shadow` — Drop Shadow — add soft shadow/glow around transparent PNGs or photos
- `image-upscale` — Image Upscaler — 2×/3×/4× upscaling with high-quality resampling + optional sharpening (state honestly it's not AI)
- `image-to-svg` — Image to SVG (Trace) — posterize + trace color regions into SVG paths (simple marching squares/contour tracing), for logos/icons
