/**
 * Gets the Chrome extension ready: puts the two PDF libraries in extension/vendor (they are not kept in Git)
 * and writes dist-extension/Tuloza-extension-<version>.zip for the Chrome Web Store.
 * Run: node scripts/extension.mjs
 */
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const ext = `${root}extension/`;
const js = `${root}node_modules/pdfjs-dist/`;
const lib = `${root}node_modules/@cantoo/pdf-lib/`;
const to = `${ext}vendor/`;

rmSync(to, { recursive: true, force: true });
mkdirSync(`${to}wasm`, { recursive: true });
// The "legacy" build also runs in Chrome versions that are not fully up to date.
for (const f of ['pdf.min.mjs', 'pdf.worker.min.mjs']) cpSync(`${js}legacy/build/${f}`, to + f);
cpSync(`${js}LICENSE`, `${to}LICENSE-pdfjs.txt`);
for (const dir of ['cmaps', 'standard_fonts']) cpSync(js + dir, to + dir, { recursive: true });
// Picture decoders only; the script engine for forms (quickjs) and the copies without WebAssembly stay out.
for (const f of readdirSync(`${js}wasm`)) if (/^(jbig2|openjpeg|qcms_bg)\.wasm$|^LICENSE_(?!.*QUICKJS)/.test(f)) cpSync(`${js}wasm/${f}`, `${to}wasm/${f}`);
cpSync(`${lib}dist/pdf-lib.esm.min.js`, `${to}pdf-lib.esm.min.js`);
cpSync(`${lib}LICENSE.md`, `${to}LICENSE-pdf-lib.txt`);

const { version } = JSON.parse(readFileSync(`${ext}manifest.json`, 'utf8'));
const out = `${root}dist-extension/`;
mkdirSync(out, { recursive: true });
const zip = `${out}Tuloza-extension-${version}.zip`;
rmSync(zip, { force: true });
execFileSync('zip', ['-qr', '-X', zip, '.', '-x', 'README.md', '.*'], { cwd: ext });
console.log(zip);
