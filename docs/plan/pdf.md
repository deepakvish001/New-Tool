# pdf — PDF tools

Metadata: `src/tools/pdf/meta.ts`. Helpers: `src/tools/pdf/_*.ts` (e.g. `_pdfjs.ts` to set up pdfjs-dist worker: `import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'`; `GlobalWorkerOptions.workerSrc = workerUrl`). Category `pdf`.
Libraries: pdf-lib (edit/create), @cantoo/pdf-lib (pdf-lib fork with encryption: `encrypt()`, and load with `{ password }` — verify its API in node_modules), pdfjs-dist v6 (render pages, extract text), jspdf + jspdf-autotable, mammoth (DOCX→HTML), html2canvas, jszip, katex, marked + dompurify.
Build a reusable page-thumbnail grid helper (render page thumbnails with pdfjs) for organize/delete/reorder/rotate/extract tools: select pages by clicking, drag to reorder.

## Reference tools (must build all)
- `pdf-editor` — PDF Editor — add text, images, signatures, shapes, whiteout/redact boxes, page add/delete/rotate; flatten into PDF with pdf-lib. Flagship. featured
- `pdf-studio` — PDF Studio — organize + annotate + sign + watermark in one workspace (may share code with pdf-editor)
- `pdf-compress` — Compress PDF — (1) lossless: re-save with object streams & drop unused objects; (2) strong: re-render pages as JPEG at chosen DPI/quality (warn: text becomes image). Show size before/after. popular, featured
- `pdf-merge` — Merge PDF — reorderable list, page ranges per file optional. popular, featured
- `pdf-split` — Split PDF — by ranges, every page, every N pages, ZIP. popular, featured
- `pdf-extract` — Extract Pages — chosen pages to new PDF
- `pdf-delete-pages` — Delete Pages
- `pdf-reorder` — Reorder Pages — drag thumbnails
- `pdf-rotate` — Rotate Pages — some or all
- `pdf-duplicate` — Duplicate Pages
- `pdf-reverse` — Reverse Pages
- `pdf-organizer` — Page Organizer — visual grid: reorder, rotate, delete, insert blank
- `pdf-annotate` — PDF Annotator — highlight, underline, freehand, text comments
- `pdf-sign` — Sign PDF — draw/type/upload signature, place & resize on pages. popular
- `pdf-to-images` — PDF to Images — PNG/JPEG at chosen DPI, ZIP [also: images]. popular
- `pdf-to-jpg`, `pdf-to-png`, `pdf-to-webp` — same module, fixed format [also: images]
- `pdf-to-text` — PDF to Text — text layer extraction with page separators [also: text]
- `pdf-inspector` — PDF Metadata — view & edit title/author/subject/keywords/dates
- `pdf-remove-metadata` — Remove PDF Metadata — strip info dict + XMP [also: security]
- `pdf-size-analyzer` — PDF Size Analyzer — what makes a PDF large (images, fonts, streams per page)
- `pdf-watermark` — Add Watermark — text (diagonal/tiled) or image, opacity, pages
- `pdf-page-numbers` — Add Page Numbers — formats ("1", "Page 1 of N", roman), position, font size, start number, skip first
- `pdf-images` — Extract PDF Images — embedded images (via pdfjs operator list / pdf-lib XObjects) [also: images]
- `pdf-screenshot` — PDF Screenshot — select a region of a page and export PNG
- `pdf-delete-blank` — Remove Pages by Range — delete ranges like "2-4, 9" (also offer auto-detect blank pages)
- `pdf-compare` — Compare PDFs — side by side, overlay, blink, pixel difference, plus text diff
- `pdf-redact` — Redact PDF (secure) — draw boxes; output rasterizes affected pages so text is truly removed [also: security]
- `pdf-header-footer` — PDF Header & Footer — file name, date, page numbers, custom text
- `pdf-add-date` — Add Date to PDF — stamp a date
- `pdf-bates` — Bates Numbering — prefix, digits, start, position
- `pdf-flatten` — Flatten PDF Form — form fields to fixed content
- `pdf-structure` — PDF Structure Inspector — version, pages, fonts, attachments, encryption, tagging
- `pdf-page-counter` — PDF Page Counter — pages, paper sizes, orientation, many files at once
- `pdf-page-dimensions` — PDF Page Size & Orientation — per page sizes (mm/in/pt), boxes
- `pdf-version` — PDF Version Checker
- `pdf-fonts` — PDF Font Inspector — embedded/subset/missing fonts
- `pdf-attachments` — PDF Attachment Extractor
- `pdf-color-space` — PDF Color Space Inspector — RGB/CMYK/Gray usage
- `text-to-pdf` — Text to PDF — font, size, margins, page size [also: text]
- `markdown-to-pdf` — Markdown to PDF — styled (render HTML, print or jsPDF/html2canvas) [also: text]
- `docx-to-pdf` — Word to PDF — mammoth → HTML → PDF (state that complex layouts are approximated)
- `pptx-to-pdf` — PowerPoint to PDF — parse slides (JSZip + XML): text boxes, images, basic shapes → PDF (state limitations)
- `html-to-pdf` — HTML to PDF — sanitized HTML → print/PDF [also: developer]
- `pdf-word-counter` — PDF Word Counter — words, characters, reading time
- `pdf-to-html` — PDF to HTML — simple semantic HTML from text
- `pdf-presentation` — PDF Presentation Mode — full-screen slides, keyboard navigation
- `pdf-extract-odd-even` — Extract Odd or Even Pages
- `pdf-unlock` — Unlock PDF — remove password (user knows it) / owner restrictions [also: security]
- `pdf-protect` — Protect PDF — AES-256 password [also: security]
- `pdf-change-password` — Change PDF Password [also: security]
- `pdf-restrict` — Restrict PDF Permissions — block copy/edit/print [also: security]
- `pdf-n-up` — N-up PDF — 2/4/6/9/16 pages per sheet
- `pdf-booklet` — PDF Booklet Maker — imposition for saddle-stitch folding
- `pdf-crop` — Crop PDF — margins, auto white-space detection
- `pdf-resize` — Resize PDF Pages — A4, Letter, A3, A5, Legal, custom; scale content
- `pdf-margins` — Add Margins to PDF
- `pdf-interleave` — Merge Front & Back Scans — interleave two PDFs (back reversed option)
- `images-to-pdf` — Images to PDF — page size, orientation, margins, fit, order [also: images]. popular
- `latex-editor` — LaTeX Editor — write LaTeX math/doc snippets with live KaTeX preview; export PDF/PNG/HTML; templates (equations, matrices). State that full TeX documents are not compiled. [also: text]

## NEW tools (isNew: true)
- `jpg-to-pdf`, `png-to-pdf` — SEO variants of images-to-pdf (same module, map by slug) [also: images]
- `excel-to-pdf` — Excel to PDF — xlsx (SheetJS `xlsx` package) sheet → table PDF (jspdf-autotable) [also: data]
- `pdf-form-filler` — Fill PDF Form — list AcroForm fields, fill, optionally flatten, download
- `pdf-grayscale` — Grayscale PDF — rasterize pages in grayscale (print-friendly), warn text becomes image
- `pdf-to-epub`? skip. Instead: `pdf-split-by-size` — Split PDF by File Size — chunks under N MB (email limits)
