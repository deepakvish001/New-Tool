# How to build a tool

Every tool is two things:

1. **Metadata** in `src/tools/<category>/meta.ts` (or any `meta.<name>.ts` file in that folder, e.g. `meta.fx.ts`) (name, description, icon, keywords...).
2. **An implementation module** `src/tools/<category>/<module>.ts` whose default export mounts the UI.

The tool page `/tools/<slug>/` is generated automatically from the metadata. The page shell (title, breadcrumbs, how-to steps, FAQ, related tools, SEO) is done for you. You only build the interactive part.

Everything runs **in the browser**. Never upload user files or text anywhere. Network use is only allowed for (a) loading code/assets/models from a public CDN when a library needs it (e.g. tesseract.js language data, ffmpeg core) and (b) tools whose whole purpose is a network request the user asks for (HTTP client). Say so in the UI when a tool downloads something.

---

## 1. Metadata (`meta.ts`)

```ts
import { defineTools } from '../define';

export default defineTools('images', [
  {
    slug: 'image-compress',                 // kebab-case, globally unique, URL /tools/image-compress/
    name: 'Image Compressor',               // Title Case, short
    description: 'Make JPG, PNG and WebP images smaller with a live quality preview.', // 1 sentence, <= 160 chars
    icon: 'minimize',                       // Lucide icon name (https://lucide.dev/icons), must exist in lucide-static
    accepts: ['image'],                     // file kinds the tool opens (drives the home-page drop box)
    keywords: ['reduce size', 'optimize', 'tinypng', 'kb'], // search synonyms
    also: ['social'],                       // other categories where it is listed (optional)
    popular: true,                          // optional; only for genuinely common tools (max ~6 per category)
    featured: true,                         // optional; shown in the category "Featured" strip (max ~6 per category)
    isNew: true,                            // optional; for tools beyond the reference list (our "extra" tools)
    module: 'converters',                   // optional; implementation file name if not the slug
    steps: ['...', '...', '...'],           // optional custom "How to use" steps
    faq: [{ q: '...', a: '...' }],          // optional tool-specific FAQ (shown before the generic ones)
    about: '...',                           // optional longer paragraph for SEO (2–4 sentences, plain text)
    requires: 'camera access',              // optional, for tools needing camera/mic/screen
  },
]);
```

Rules:
- Keep `meta.ts` valid TypeScript at all times: the dev server imports every `meta.ts` for every page, so a syntax error breaks the whole site for everyone. Write the complete file in one go; don't leave it half-edited.
- `accepts` kinds: `image pdf csv json zip text audio video svg font docx xlsx any`.
- Check an icon exists: `node -e "console.log(!!require('lucide-static/icon-nodes.json')['file-text'])"`. Many classic names were renamed in this Lucide version (e.g. `trash-2` → `trash`, `alert-triangle` → `triangle-exclamation-point`, `unlock` → `lock-open`, `history` → `clock`, `fingerprint` → `fingerprint-pattern`, `music` → `audio-lines`). To list matches: `node -e "console.log(Object.keys(require('lucide-static/icon-nodes.json')).filter(k=>k.includes('music')).join(' '))"`.
- Write descriptions for users, not developers. Good: "Merge several PDFs into one file in the order you choose." Bad: "PDF merge utility using pdf-lib."
- Add `about` and a tool-specific `faq` entry for important/popular tools (helps SEO).

## 2. Implementation module

The module's default export is either one mount function, or a map `{ [slug]: mount }` when several tools share a module (set `module` in their metadata).

```ts
import type { ToolMount } from '../types';
const mount: ToolMount = (root, ctx) => {
  // build UI into root; return an optional cleanup function
};
export default mount;
```

`ctx` gives `ctx.handoff` (files dropped on the home page; `dropzone({ ctx })` consumes them automatically), and `ctx.signal` (aborted when the page unloads; stop timers/streams with it).

Helper files that are not tools must start with `_` (e.g. `_pdf.ts`, `_canvas.ts`). They are excluded from tool loading. Put shared code for your category there.

Heavy libraries must be imported **lazily inside the tool module** (the tool module itself is already lazy-loaded, so a top-level `import { PDFDocument } from 'pdf-lib'` in a tool module is fine). Never import heavy libraries from `src/lib/*`.

## 3. Factories (use them whenever they fit)

All in `src/lib/factories.ts`. They give a consistent, polished UI for free.

### textTool — text in, text out
```ts
import { textTool } from '../../lib/factories';
export default textTool({
  transform: (input, o) => o.reverse ? input.split('\n').reverse().join('\n') : input,
  options: [{ key: 'reverse', label: 'Reverse order', type: 'checkbox', default: true }],
  sample: 'line 1\nline 2',        // "Sample" button
  mono: true,                       // monospace editors
  swap: true,                       // "use output as input"
  downloadName: 'result.txt',
  stats: (inp, out) => [{ label: 'Lines', value: out.split('\n').length }],
  live: true,                       // default; set false to show a Run button (runLabel)
  layout: 'side',                   // or 'stack'
  extra: (out) => someElement,      // optional extra element under the output (e.g. rendered preview)
});
```
Throw an `Error('Readable message')` from `transform` to show a friendly error.

### calcTool — form in, numbers/table out
```ts
export default calcTool({
  fields: [
    { key: 'principal', label: 'Loan amount', type: 'number', default: 500000, min: 0 },
    { key: 'rate', label: 'Interest rate (% per year)', type: 'number', default: 9 },
    { key: 'years', label: 'Tenure (years)', type: 'range', min: 1, max: 30, default: 5, unit: ' yr' },
  ],
  compute: (v) => ({
    results: [{ label: 'Monthly EMI', value: money(emi, 'INR'), big: true }, { label: 'Total interest', value: money(i, 'INR') }],
    table: { headers: ['Month', 'Principal', 'Interest', 'Balance'], rows, title: 'Schedule', csvName: 'schedule.csv' },
    note: 'Plain text explanation of the formula.',
    element: chartElement,  // optional
    // or: error: 'Enter a positive amount.'
  }),
});
```

### unitTool — unit converters
```ts
export default unitTool({ units: [{ id: 'm', label: 'Metres (m)', factor: 1 }, { id: 'ft', label: 'Feet (ft)', factor: 0.3048 }], from: 'm', to: 'ft' });
// Non-linear units: { id: 'f', label: 'Fahrenheit (°F)', toBase: (f) => (f - 32) * 5/9, fromBase: (c) => c * 9/5 + 32 }
```

### imageTool — images in, processed images out (batch + ZIP + format/quality built in)
```ts
export default imageTool({
  options: [{ key: 'radius', label: 'Blur radius', type: 'range', min: 0, max: 50, default: 8, unit: 'px' }],
  process: (src, o, info) => {           // src: canvas with the image at natural size; return a canvas
    const c = createCanvas(src.width, src.height);
    const g = c.getContext('2d')!;
    g.filter = `blur(${o.radius}px)`;
    g.drawImage(src, 0, 0);
    return c;
  },
  suffix: '-blurred',
  compare: true,          // show original next to result
  previewMax: 1600,       // process the preview on a downscaled copy (downloads stay full size)
  formats: ['png', 'jpeg', 'webp', 'avif'], defaultFormat: 'same', fixedFormat: false,
  multiple: true,
  describe: (out) => `${out.width} × ${out.height}px`,
});
```
`info.preview` is true while rendering the on-screen preview (when you need to scale pixel sizes, compare `src.width` with `info.width`).

### generatorTool — options in, generated text / canvas / SVG out
```ts
export default generatorTool({
  options: [...],
  generate: (o) => 'text'                       // or a canvas, or
           // { svg: '<svg…>', canvas, text, element, filename: 'qr.svg', stats: [...] }
  regenerate: true,   // shows "Regenerate" (random output)
  live: true,         // regenerate on option change
  mono: true, filename: 'passwords.txt',
});
```

### fileTool — file(s) in, files / text / element out
```ts
export default fileTool({
  accept: '.pdf,application/pdf',
  multiple: true, minFiles: 2, reorder: true,    // reorderable list (merge)
  runLabel: 'Merge PDFs',
  options: [...],
  auto: false,                                   // true: run immediately (inspectors/viewers)
  run: async (files, o, api) => {
    api.progress(0.5, 'Merging…');               // null = indeterminate
    return {
      files: [{ name: 'merged.pdf', blob }],     // download list (+ ZIP when several)
      stats: [{ label: 'Pages', value: 12 }],
      text: '...', textName: 'out.txt',          // text output with copy/download
      table: { headers, rows },
      element: someElement,                      // any custom element
      message: 'Done! 3 files merged.',
    };
  },
});
```
Throw `new Error('Readable message')` for user errors (e.g. wrong password).

### OptionSpec (used by every factory, and `renderOptions()` directly)
Types: `checkbox`, `select` (options: `string[]` or `{value,label}[]`), `segmented`, `number` (min/max/step), `range` (min,max,step,unit,format), `text` (placeholder, mono), `textarea` (rows, mono), `color`, `date`, `time`, `datetime-local`, `month`. Common: `hint`, `width: 'sm'|'md'|'lg'|'full'`, `showIf: (values) => boolean`.
Number values are `NaN` when empty: always validate with `Number.isFinite`.

## 4. Building custom UIs (when no factory fits)

`src/lib/ui.ts` exports everything you need. Prefer these over raw DOM so tools look consistent:

- Layout: `stack(...)` (outer wrapper of every tool), `panel(title | {title, actions}, ...children)`, `row`, `col`, `grid2`, `grid3`, `sideLayout(side, main)`, `field(label, control, hint)`, `divider()`
- Controls: `input`, `numberInput`, `textarea`, `select`, `checkbox`, `range`, `segmented`, `tabs`, `colorInput`, `button(label, {variant:'primary'|'ghost'|'danger', icon, size:'sm'|'lg', onClick})`, `busy(btn, asyncFn)`
- Output: `outputArea({title, mono, filename})`, `statGrid(stats)` (`.update(stats)`), `table(headers, rows)`, `kv(pairs)`, `badge(text, 'ok'|'bad'|'warn')`, `codeBlock(text)`, `notice(text, 'info'|'warn'|'error'|'success')`, `previewBox(el)` (checkerboard), `progressBar()` (`.set(0..1|null)`)
- Files: `dropzone({accept, multiple, onFiles, ctx, label, hint, compact, directory})`, `pickFiles(accept, multiple)`, `readText`, `readBuffer`, `readBytes`, `readDataURL`, `loadImage`, `imageToCanvas`, `createCanvas`, `canvasToBlob`, `canEncode(mime)`
- Download/clipboard: `downloadBlob(blob, name)`, `downloadText(text, name, mime)`, `downloadZip([{name, data}], 'x.zip')`, `copyText`, `copyButton(getText)`, `downloadButton(label, getData, filename, mime)`, `toast(msg, 'info'|'error')`
- DOM: `h(tag, props, ...children)` (props: `class`, `style` string|object, `onClick`…, `dataset`, `html` for trusted SVG only), `setChildren(el, ...children)`, `icon(name)` (kit icon set in `src/lib/icons.ts`; regenerate with `node scripts/gen-icons.mjs extra-name` is NOT allowed during parallel work: for other icons deep-import `lucide-static/dist/esm/icons/<name>.mjs`, which default-exports an SVG string)
- Formatting: `fmt(n, maxDecimals)`, `money(n, 'INR'|'USD'|...)` (INR uses 1,00,000 grouping), `pct(n)`, `formatBytes(n)`, `clamp`, `debounce`, `baseName`, `extName`, `replaceExt`, `escapeHtml`, `persisted(key, initial)` (remember settings)

CSS classes available (see `src/styles/toolkit.css`, prefix `tk-`; colours and radii are in `src/styles/tokens.css`): `tk-panel tk-row tk-col tk-grid-2 tk-grid-3 tk-side tk-options tk-field tk-label tk-hint tk-input tk-select tk-textarea tk-mono tk-btn (primary|ghost|danger|sm|lg) tk-seg tk-tabs tk-drop tk-stats tk-stat tk-table tk-kv tk-badge tk-notice tk-preview tk-thumbs tk-files tk-file tk-progress tk-code tk-big-result tk-swatch`. Use CSS variables (`var(--accent)`, `var(--surface)`, `var(--border)`, `var(--text-2)`, `var(--radius)`) for any inline style so dark mode works. Never hard-code white/black backgrounds for UI chrome (canvas content is fine). For a small block inside a tool use `var(--card)` as its ground and no border line; for a chosen thing use `background:var(--pick);color:var(--pick-ink)`; the category's own colours are `--cat` (lines, bars, waves), `--tint` (soft ground) and `--ink` (words on it). In a tool that takes a picture or a video, `tk-side` puts the picture on the left and the settings on the right by itself, and the picture on top on a phone.

**Security:** never assign user-controlled strings to `innerHTML`. Use `h()` / `textContent`. To render user HTML/Markdown, sanitize with DOMPurify and preferably render inside a sandboxed `<iframe sandbox srcdoc>`.

## 5. Quality bar

- Works on first load with sensible defaults; calculators/generators show a result immediately (use realistic defaults or a sample).
- Handles bad input gracefully (empty input, NaN, wrong file type, corrupt file, wrong password) with a readable message, never an uncaught exception.
- Large inputs don't freeze the page needlessly (debounce live updates; show progress for long jobs).
- Mobile friendly (factories and `tk-` layouts already are).
- Output file names are sensible (`photo-compressed.jpg`, `merged.pdf`).
- No console errors.

## 6. Checking your work

Run your own dev server (unique port and cache dir so you don't clash with others):

```bash
VITE_CACHE_DIR=node_modules/.vite-<group> npx astro dev --port <port> --host 127.0.0.1 --ignore-lock
```

Smoke-test your tools (each page must mount with no console errors):

```bash
node scripts/smoke.mjs --base http://127.0.0.1:<port> --category <cat1,cat2> --concurrency 3
node scripts/smoke.mjs --base http://127.0.0.1:<port> --slugs slug-a,slug-b --screenshots /tmp/<group>-shots
```

Registry problems (missing module, bad icon, duplicate slug) are printed as a warning in the dev server output; a production build fails on them.

Type-check only your files:

```bash
npx tsc --noEmit -p . 2>&1 | grep "src/tools/<category>/"
```

For real functional checks, write a small Playwright script in your scratch directory (`require('playwright')` works; browser is preinstalled) that uploads a fixture with `page.setInputFiles('input[type=file]', path)`, clicks buttons, and checks output or downloads (`page.waitForEvent('download')`).

Installing an npm package: avoid if possible. If you must, serialize with the shared lock: `flock /home/user/New-Tool/.npm.lock npm install --no-audit --no-fund <pkg>`. Never run `npm install` without the lock, never remove packages, never edit `package.json` by hand.
