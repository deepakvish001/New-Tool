/**
 * Dominant colors (k-means++ on sampled pixels, in a perceptual-ish space) and color naming.
 */
import { createCanvas } from '../../lib/ui';
import { ctx2d, rgbToHex, rgbToHsl } from './_a-img';

export interface Swatch {
  r: number;
  g: number;
  b: number;
  hex: string;
  share: number;
  name: string;
}

/** Sample up to `max` opaque pixels from an image source. */
export function samplePixels(src: CanvasImageSource, w: number, hh: number, max = 40000): Float32Array {
  const s = Math.min(1, Math.sqrt(max / (w * hh)));
  const c = createCanvas(Math.max(1, Math.round(w * s)), Math.max(1, Math.round(hh * s)));
  const g = ctx2d(c, true);
  g.drawImage(src, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  const out: number[] = [];
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) out.push(d[i], d[i + 1], d[i + 2]);
  return Float32Array.from(out);
}

/** k-means++ clustering of RGB samples (weights green higher, like human vision). */
export function dominantColors(px: Float32Array, k: number, seed = 7): Swatch[] {
  const n = px.length / 3;
  if (!n) return [];
  k = Math.max(1, Math.min(k, n));
  const W = [0.3, 0.59, 0.11].map((x) => Math.sqrt(x * 3));
  const dist = (i: number, c: number[]) => {
    const dr = (px[i * 3] - c[0]) * W[0];
    const dg = (px[i * 3 + 1] - c[1]) * W[1];
    const db = (px[i * 3 + 2] - c[2]) * W[2];
    return dr * dr + dg * dg + db * db;
  };
  let rnd = seed;
  const rand = () => ((rnd = (rnd * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const centers: number[][] = [];
  const first = Math.floor(rand() * n);
  centers.push([px[first * 3], px[first * 3 + 1], px[first * 3 + 2]]);
  const dmin = new Float64Array(n).fill(Infinity);
  while (centers.length < k) {
    let sum = 0;
    const last = centers[centers.length - 1];
    for (let i = 0; i < n; i++) {
      const d = dist(i, last);
      if (d < dmin[i]) dmin[i] = d;
      sum += dmin[i];
    }
    if (sum === 0) break;
    let t = rand() * sum;
    let pick = 0;
    for (let i = 0; i < n; i++) {
      t -= dmin[i];
      if (t <= 0) {
        pick = i;
        break;
      }
    }
    centers.push([px[pick * 3], px[pick * 3 + 1], px[pick * 3 + 2]]);
  }
  const assign = new Int32Array(n);
  for (let iter = 0; iter < 14; iter++) {
    const acc = centers.map(() => [0, 0, 0, 0]);
    let moved = 0;
    for (let i = 0; i < n; i++) {
      let best = 0;
      let bd = Infinity;
      for (let c = 0; c < centers.length; c++) {
        const d = dist(i, centers[c]);
        if (d < bd) {
          bd = d;
          best = c;
        }
      }
      if (assign[i] !== best) moved++;
      assign[i] = best;
      const a = acc[best];
      a[0] += px[i * 3];
      a[1] += px[i * 3 + 1];
      a[2] += px[i * 3 + 2];
      a[3]++;
    }
    centers.forEach((c, j) => {
      const a = acc[j];
      if (a[3]) {
        c[0] = a[0] / a[3];
        c[1] = a[1] / a[3];
        c[2] = a[2] / a[3];
      }
    });
    if (iter > 2 && moved < n * 0.002) break;
  }
  const counts = new Array(centers.length).fill(0);
  for (let i = 0; i < n; i++) counts[assign[i]]++;
  return centers
    .map((c, j) => ({ c, share: counts[j] / n }))
    .filter((x) => x.share > 0)
    .sort((a, b) => b.share - a.share)
    .map(({ c, share }) => {
      const [r, g, b] = c.map((v) => Math.round(v));
      return { r, g, b, hex: rgbToHex(r, g, b), share, name: colorName(r, g, b) };
    });
}

export function sortSwatches(list: Swatch[], by: 'share' | 'hue' | 'light' | 'dark'): Swatch[] {
  const arr = [...list];
  if (by === 'hue') arr.sort((a, b) => rgbToHsl(a.r, a.g, a.b)[0] - rgbToHsl(b.r, b.g, b.b)[0]);
  else if (by === 'light') arr.sort((a, b) => lum(a) - lum(b));
  else if (by === 'dark') arr.sort((a, b) => lum(b) - lum(a));
  else arr.sort((a, b) => b.share - a.share);
  return arr;
}
const lum = (s: { r: number; g: number; b: number }) => 0.299 * s.r + 0.587 * s.g + 0.114 * s.b;

/** Black or white text for a background color. */
export const inkFor = (r: number, g: number, b: number) => (0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#111111' : '#ffffff');

// CSS named colors (for friendly names).
const NAMED =
  'black:000000,navy:000080,darkblue:00008b,mediumblue:0000cd,blue:0000ff,darkgreen:006400,green:008000,teal:008080,darkcyan:008b8b,deepskyblue:00bfff,darkturquoise:00ced1,mediumspringgreen:00fa9a,lime:00ff00,springgreen:00ff7f,cyan:00ffff,midnightblue:191970,dodgerblue:1e90ff,lightseagreen:20b2aa,forestgreen:228b22,seagreen:2e8b57,darkslategray:2f4f4f,limegreen:32cd32,mediumseagreen:3cb371,turquoise:40e0d0,royalblue:4169e1,steelblue:4682b4,darkslateblue:483d8b,mediumturquoise:48d1cc,indigo:4b0082,darkolivegreen:556b2f,cadetblue:5f9ea0,cornflowerblue:6495ed,rebeccapurple:663399,mediumaquamarine:66cdaa,dimgray:696969,slateblue:6a5acd,olivedrab:6b8e23,slategray:708090,lightslategray:778899,mediumslateblue:7b68ee,lawngreen:7cfc00,chartreuse:7fff00,aquamarine:7fffd4,maroon:800000,purple:800080,olive:808000,gray:808080,skyblue:87ceeb,lightskyblue:87cefa,blueviolet:8a2be2,darkred:8b0000,darkmagenta:8b008b,saddlebrown:8b4513,darkseagreen:8fbc8f,lightgreen:90ee90,mediumpurple:9370db,darkviolet:9400d3,palegreen:98fb98,darkorchid:9932cc,yellowgreen:9acd32,sienna:a0522d,brown:a52a2a,darkgray:a9a9a9,lightblue:add8e6,greenyellow:adff2f,paleturquoise:afeeee,lightsteelblue:b0c4de,powderblue:b0e0e6,firebrick:b22222,darkgoldenrod:b8860b,mediumorchid:ba55d3,rosybrown:bc8f8f,darkkhaki:bdb76b,silver:c0c0c0,mediumvioletred:c71585,indianred:cd5c5c,peru:cd853f,chocolate:d2691e,tan:d2b48c,lightgray:d3d3d3,thistle:d8bfd8,orchid:da70d6,goldenrod:daa520,palevioletred:db7093,crimson:dc143c,gainsboro:dcdcdc,plum:dda0dd,burlywood:deb887,lightcyan:e0ffff,lavender:e6e6fa,darksalmon:e9967a,violet:ee82ee,palegoldenrod:eee8aa,lightcoral:f08080,khaki:f0e68c,aliceblue:f0f8ff,honeydew:f0fff0,azure:f0ffff,sandybrown:f4a460,wheat:f5deb3,beige:f5f5dc,whitesmoke:f5f5f5,mintcream:f5fffa,ghostwhite:f8f8ff,salmon:fa8072,antiquewhite:faebd7,linen:faf0e6,lightgoldenrodyellow:fafad2,oldlace:fdf5e6,red:ff0000,magenta:ff00ff,deeppink:ff1493,orangered:ff4500,tomato:ff6347,hotpink:ff69b4,coral:ff7f50,darkorange:ff8c00,lightsalmon:ffa07a,orange:ffa500,lightpink:ffb6c1,pink:ffc0cb,gold:ffd700,peachpuff:ffdab9,navajowhite:ffdead,moccasin:ffe4b5,bisque:ffe4c4,mistyrose:ffe4e1,blanchedalmond:ffebcd,papayawhip:ffefd5,lavenderblush:fff0f5,seashell:fff5ee,cornsilk:fff8dc,lemonchiffon:fffacd,floralwhite:fffaf0,snow:fffafa,yellow:ffff00,lightyellow:ffffe0,ivory:fffff0,white:ffffff';
let NAMED_LIST: { n: string; r: number; g: number; b: number }[] | null = null;
const pretty = (s: string) =>
  s
    .replace(/(goldenrod|violet|dark|light|medium|pale|deep|hot|dodger|cornflower|royal|steel|sea|spring|lawn|green|yellow|blue|slate|olive|rosy|indian|misty|ghost|floral|antique|navajo|blanched|lemon|papaya|old|lavender|mint|honey|alice|white|sandy|saddle|fire|forest|lime|midnight|cadet|light)(?=[a-z])/g, '$1 ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

export function colorName(r: number, g: number, b: number): string {
  if (!NAMED_LIST)
    NAMED_LIST = NAMED.split(',').map((p) => {
      const [n, hx] = p.split(':');
      const v = parseInt(hx, 16);
      return { n, r: (v >> 16) & 255, g: (v >> 8) & 255, b: v & 255 };
    });
  let best = NAMED_LIST[0];
  let bd = Infinity;
  for (const c of NAMED_LIST) {
    const rm = (r + c.r) / 2;
    const dr = r - c.r;
    const dg = g - c.g;
    const db = b - c.b;
    const d = (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db;
    if (d < bd) {
      bd = d;
      best = c;
    }
  }
  return pretty(best.n);
}

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
