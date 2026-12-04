# data-text — data and text tools

Metadata: `src/tools/data/meta.ts` and `src/tools/text/meta.ts` (text/meta.ts already has word-counter, uppercase, lowercase). Categories `data`, `text`.
Libraries: papaparse (CSV), js-yaml, smol-toml, fast-xml-parser, xlsx (SheetJS), jsonpath-plus, chart.js, marked + dompurify, turndown (HTML→MD), diff (jsdiff). Use `textTool` heavily for text tools.

## data (reference)
- `csv-studio` — CSV Studio — view big CSVs in a virtualized grid, sort/filter, column profile, clean, chart, export CSV/JSON/XLSX. Flagship. featured, popular. Use a Web Worker or chunked parsing for large files.
- `json-studio` — JSON Studio — format, validate, tree explore, search, convert (CSV/YAML/XML). featured
- `csv-analyzer` — CSV Analyzer — column types, stats, outliers
- `csv-cleaner` — CSV Cleaner — trim, dedupe, rename, drop/split columns, fix case
- `csv-chart` — CSV Charts — bar, line, histogram, scatter, pie (chart.js), PNG export
- `csv-duplicates` — Duplicate Row Finder
- `csv-missing` — Missing Value Analyzer
- `csv-split-column` — Column Splitter
- `csv-merge-columns` — Column Merger
- `csv-sort-filter` — Sort & Filter Data
- `csv-to-json` — CSV to JSON. popular
- `json-to-csv` — JSON to CSV — flatten nested. popular
- `json-formatter` — JSON Formatter — beautify/minify, indent options [also: developer]. popular, featured
- `json-validator` — JSON Validator — errors with line & column [also: developer]
- `json-viewer` — JSON Viewer — collapsible tree [also: developer]
- `json-schema` — JSON Schema Generator [also: developer]
- `json-diff` — JSON Diff — key-order-insensitive structural diff [also: developer]
- `tsv-to-csv`, `csv-to-tsv`, `csv-delimiter-converter`, `csv-validator`, `csv-formatter`
- `statistics-calculator` — Statistics Calculator — mean, median, mode, SD, variance, percentiles, histogram [also: utilities]
- `standard-deviation` — Standard Deviation Calculator — sample & population, steps [also: utilities]
- `percentile-calculator` — Percentile Calculator — quartiles, IQR, P10–P99 [also: utilities]
- `yaml-json` — YAML ⇄ JSON [also: developer]
- `json-minifier`, `json-sort-keys`, `json-flatten`, `json-unflatten`, `json-escape`, `json-unescape` [also: developer]
- `json-path` — JSONPath Tester [also: developer]
- `json-to-typescript` — JSON to TypeScript interfaces [also: developer]
- `csv-to-sql` — CSV to SQL INSERT (+ CREATE TABLE, dialects) [also: developer]
- `json-to-sql` — JSON to SQL INSERT [also: developer]
- `mock-data-generator` — Mock Data Generator — users/orders/products; JSON/CSV/SQL/TS; seedable [also: developer]
- `mock-csv` — Mock CSV Generator — from a column schema [also: developer]
- `mock-json` — Mock JSON Generator — from a template [also: developer]

## data NEW (isNew: true)
- `excel-to-csv`, `csv-to-excel`, `excel-to-json`, `json-to-excel` — SheetJS; multi-sheet support
- `excel-viewer` — Excel Viewer — open .xlsx/.xls/.ods in the browser, sheets as tabs
- `xml-to-json`, `json-to-xml` — fast-xml-parser
- `toml-to-json`, `json-to-toml` — smol-toml
- `csv-splitter` — CSV Splitter — split by rows per file or by column value, ZIP
- `csv-merger` — CSV Merger — combine files with header alignment
- `json-to-yaml` is covered by yaml-json (don't add)

## text (reference)
- `markdown-editor` — Markdown Editor — live sanitized preview, toolbar, export MD/HTML. featured
- `text-cleaner` — Text Cleaner — trim, dedupe, sort, remove empty, normalize spaces
- `markdown-preview`, `text-analyzer` (words, sentences, readability), `character-counter` (with/without spaces, bytes UTF-8), `reading-time`
- `remove-duplicate-lines`, `sort-lines` (alpha, natural, length, reverse, numeric), `reverse-lines`, `remove-empty-lines`
- `extract-urls`, `extract-emails`, `extract-hashtags` [also: social], `extract-mentions` [also: social], `extract-numbers`, `extract-phone-numbers`
- `case-converter` — all cases at once. popular
- `camel-case`, `pascal-case`, `snake-case`, `kebab-case`, `constant-case`, `dot-case`, `path-case`, `title-case`, `sentence-case` (+ existing `uppercase`, `lowercase`) [all also: developer]
- `slug-generator` [also: developer]
- `lorem-ipsum` — paragraphs/sentences/words, HTML option [also: design]
- `text-diff` — Text Diff — side by side & inline, word/char level. popular
- `find-replace` — Find & Replace — plain or regex, case, whole word, preview count
- `line-numbers`, `whitespace-visualizer` [also: developer]
- `markdown-to-html` (sanitized), `html-to-markdown` (turndown), `markdown-toc`, `markdown-link-extractor`, `markdown-formatter`, `markdown-diff`
- `duplicate-word-finder`, `repeated-phrase-finder`, `shuffle-lines`, `trim-whitespace`, `remove-extra-spaces`, `strip-html-tags`, `smart-quotes`
- `sentence-counter` (+ readability scores), `paragraph-counter`, `line-counter`
- `fancy-text-generator` — 30 Unicode styles, copy each [also: social]. popular
- `bold-text-generator`, `italic-text-generator`, `cursive-text-generator`, `strikethrough-text`, `upside-down-text`, `small-caps-text`, `bubble-text` [also: social]
- `fancy-to-plain-text` [also: social]

## text NEW (isNew: true)
- `word-frequency` — Word Frequency Counter — table + CSV, stop-word filter
- `text-to-speech` — Text to Speech — speechSynthesis voices (incl. Hindi when available), rate/pitch; note audio is spoken by the device. (Recording to file is not possible with speechSynthesis; don't promise it.)
- `typing-speed-test` — Typing Speed Test — WPM, accuracy, timed passages
- `markdown-table-generator` — Markdown Table Generator — editable grid → MD table; also paste CSV [also: developer]
- `text-to-handwriting` — Text to Handwriting — render text on ruled paper with a handwriting font (install `@fontsource/caveat` via the flock rule, or use any handwriting-like canvas font) and export PNG/PDF
- `random-text-generator`? skip. `text-repeater` — Text Repeater — repeat text N times with separator
- `invisible-character` — Invisible Text / Blank Character — copy zero-width/blank characters [also: social]
- `text-encoding-fixer` — Fix Mojibake — repair text decoded with the wrong encoding (e.g. â€™ → ’)
