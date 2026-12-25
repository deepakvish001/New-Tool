// Writes src/styles/palettes.css: ten matching tones for each of the 18 categories, light and dark.
// The hues step round the colour wheel at one lightness per tone, so no category shouts over another.
// Run: node scripts/gen-palettes.mjs  (it also writes the main colour of each category into src/tools/categories.ts)
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const at = (p) => fileURLToPath(new URL(`../src/${p}`, import.meta.url));

const HUE = { india: 74, utilities: 56, converters: 98, health: 38, education: 262, pdf: 22, images: 352, media: 324, documents: 302, files: 282, business: 226, data: 172, developer: 244, design: 208, ai: 190, text: 158, social: 142, security: 122 };
// Ground of the living tiles: lightness, chroma, hue. Louder than the rest, tuned by eye.
const VIVID = { india: [0.865, 0.15, 84], utilities: [0.82, 0.13, 62], converters: [0.875, 0.13, 100], health: [0.81, 0.12, 36], pdf: [0.8, 0.12, 25], images: [0.835, 0.12, 352], media: [0.83, 0.12, 324], documents: [0.83, 0.11, 304], files: [0.83, 0.1, 282], business: [0.85, 0.11, 226], data: [0.86, 0.11, 172], developer: [0.85, 0.095, 246], education: [0.83, 0.1, 262], design: [0.87, 0.1, 208], ai: [0.87, 0.1, 188], text: [0.86, 0.12, 158], social: [0.87, 0.13, 142], security: [0.88, 0.14, 118] };

const rgb = (L, C, H) => {
  const h = (H * Math.PI) / 180, a = C * Math.cos(h), b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
};
/** OKLCH to hex, with the chroma lowered until the colour fits a screen. */
const hex = (L, C, H) => {
  let out;
  for (let c = C; c >= 0; c -= 0.002) if ((out = rgb(L, c, H)).every((x) => x >= -0.0005 && x <= 1.0005)) break;
  return '#' + out.map((x) => Math.min(1, Math.max(0, x))).map((x) => Math.round((x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055) * 255).toString(16).padStart(2, '0')).join('');
};
const tones = (id, dark) => {
  const h = HUE[id], pop = (h + 165) % 360, [vl, vc, vh] = VIVID[id];
  return dark
    ? { cat: hex(0.76, 0.13, h), ink: hex(0.88, 0.07, h), deep: hex(0.27, 0.06, h), tint: hex(0.355, 0.055, h), 'tint-soft': hex(0.275, 0.03, h), ground: hex(0.475, 0.09, h), vivid: hex(0.43, 0.085, vh), mid: hex(0.71, 0.09, h), pale: hex(0.88, 0.035, h), pop: hex(0.83, 0.11, pop) }
    : { cat: hex(0.72, 0.15, h), ink: hex(0.42, 0.105, h), deep: hex(0.36, 0.09, h), tint: hex(0.915, 0.05, h), 'tint-soft': hex(0.962, 0.022, h), ground: hex(0.875, 0.085, h), vivid: hex(vl, vc, vh), mid: hex(0.805, 0.105, h), pale: hex(0.95, 0.028, h), pop: hex(0.85, 0.115, pop) };
};
const line = (o) => Object.entries(o).map(([k, v]) => `--${k}: ${v}`).join('; ');
let css = '/* Made by scripts/gen-palettes.mjs. Change the numbers there, not here.\n   cat: main colour. ink: text on tint, ground and vivid. deep, mid, pale, pop: parts of a picture.\n   tint: soft tile. tint-soft: hover. ground: behind a picture. vivid: living tiles of the home page. */\n';
for (const id of Object.keys(HUE)) css += `[data-c='${id}'] { ${line(tones(id, false))}; }\n`;
for (const id of Object.keys(HUE)) css += `[data-theme='dark'] [data-c='${id}'] { ${line(tones(id, true))}; }\n`;
fs.writeFileSync(at('styles/palettes.css'), css);

let src = fs.readFileSync(at('tools/categories.ts'), 'utf8');
for (const id of Object.keys(HUE)) src = src.replace(new RegExp(`(id: '${id}',[\\s\\S]*?color: ')#[0-9a-f]{6}`), `$1${tones(id, false).cat}`);
fs.writeFileSync(at('tools/categories.ts'), src);
