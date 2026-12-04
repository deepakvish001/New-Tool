# images-a — core image tools

Metadata: `src/tools/images/meta.ts`. Helpers: `src/tools/images/_a-*.ts`. Category `images`.
Libraries available: exifr (EXIF read), jszip, gifenc (GIF encode), heic2any (HEIC decode), tesseract.js (OCR), pdf-lib (not needed here). Use `imageTool` wherever it fits.

## Reference tools (must build all)
- `photo-editor` — Photo Editor — crop, rotate, adjust (brightness/contrast/saturation/exposure/temperature), filters, text, draw/annotate, undo/redo, export. Flagship: make it good. [also: design]
- `image-compress` — Image Compressor — smaller JPG/PNG/WebP with live quality preview & size before/after, batch + ZIP. popular, featured
- `image-convert` — Image Converter — any to PNG/JPEG/WebP/AVIF (AVIF only if browser can encode; say so), batch. popular, featured
- `image-resize` — Image Resizer — by px or %, keep aspect, fit/fill modes, batch. popular, featured
- `image-crop` — Image Cropper — interactive crop box, preset ratios (1:1, 4:5, 16:9, 3:2, free), exact px. popular
- `image-rotate` — Image Rotator — rotate 90/180/any angle, straighten, background fill
- `image-flip` — Image Flipper — mirror horizontally/vertically
- `image-metadata` — Image Metadata — EXIF/camera/GPS/dimensions viewer (exifr), map link for GPS [also: security]
- `remove-metadata` — Remove Metadata — strip EXIF/GPS (re-encode via canvas, or byte-strip JPEG APP1 segments without re-encoding — preferred for JPEG) [also: security]
- `image-optimizer` — Image Optimizer — one-click WebP conversion with smart quality
- `batch-resize` — Batch Resize — many images, one size, ZIP
- `batch-convert` — Batch Converter — many images to one format, ZIP
- `batch-compress` — Batch Compressor — many images, target quality, ZIP
- `batch-rotate` — Batch Rotate — rotate/flip many images
- `batch-crop` — Batch Crop to Ratio — center-crop many to 1:1, 4:5, 16:9…
- `batch-images` — Batch Image Processor — resize + convert + compress pipeline to ZIP [also: files]
- `image-transform` — Rotate, Flip & Crop (Batch) — combined transform with frame padding
- `image-redact` — Blur & Redact — draw boxes to blur/pixelate/black-out regions [also: security]
- `image-pixelate` — Pixelate — pixelate selected areas
- `image-split` — Image Splitter — cut into an N×M grid of tiles, ZIP
- `image-combine` — Image Combiner — join images side by side or stacked, spacing, background
- `contact-sheet` — Contact Sheet — captioned grid of many images [also: files]
- `color-extractor` — Color Extractor — dominant colors (k-means/median-cut) with hex/rgb, copy [also: design]
- `image-palette` — Palette from Image — CSS variables / Tailwind / JSON palette export [also: design]
- `image-dimensions` — Image Dimensions — width, height, ratio, megapixels, print size at DPI
- `image-compare` — Image Compare — slider, side by side, difference highlighting
- `image-watermark` — Image Watermark — text or logo watermark, position, opacity, tiling, batch
- `image-viewer` — Image Viewer — zoom, pan, fit, keyboard navigation through many images
- `image-border` — Add Border & Frame — border, padding, radius, shadow
- `rounded-corners` — Rounded Corners — transparent PNG corners
- `circle-crop` — Circle Crop — circular avatar crop with transparent background
- `screenshot-stitch-vertical` — Stitch Screenshots (Vertical) — one long image
- `screenshot-stitch-horizontal` — Stitch Images (Side by Side)
- `jpg-to-png`, `png-to-jpg`, `jpg-to-webp`, `png-to-webp`, `webp-to-jpg`, `webp-to-png`, `avif-to-jpg`, `avif-to-png`, `bmp-to-png`, `gif-to-png` — format converters (one shared module `format-convert.ts`, map by slug), batch + ZIP
- `image-to-base64` — Image to Base64 — data URI, CSS `url()`, `<img>` snippet [also: developer]
- `svg-to-png` — SVG to PNG — rasterize at chosen scale/size, transparent or background [also: design]
- `gif-frames` — GIF Frame Extractor — split an animated GIF into PNG frames (decode with a small GIF parser/LZW decoder you write in `_a-gif.ts`, or ImageDecoder API when available), ZIP [also: media]
- `remove-background` — Remove Solid Background — flood/color-key a plain background to transparent with tolerance
- `remove-white-background` — Remove White Background
- `signature-extractor` — Signature Extractor — photo of signature on paper → clean transparent PNG (threshold + ink color) [also: business, pdf]
- `green-screen-remover` — Green Screen Remover — chroma key with tolerance & spill suppression

## NEW tools (isNew: true)
- `heic-to-jpg` — HEIC to JPG (iPhone photos) using heic2any; batch
- `heic-to-png` — HEIC to PNG
- `image-to-text` — Image to Text (OCR) — tesseract.js; languages incl. English + Hindi; note that language data is downloaded once from a CDN, the image is never uploaded [also: text]
- `passport-photo-maker` — Passport Photo Maker — crop face photo to standard sizes (India 35×45 mm, US 2×2 in, etc.), background color, print sheet (4×6 in / A4) with N copies [also: india]
- `ico-to-png` — ICO to PNG — extract images from .ico files
- `image-resizer-kb` — Resize Image to KB — compress/resize to hit a target file size (e.g. 20 KB, 50 KB, 100 KB for exam/job forms) [also: india]
