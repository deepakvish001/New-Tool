/** Word cloud generator: measures words on a canvas, packs them on a spiral and exports SVG or PNG. */
import { generatorTool } from '../../lib/factories';
import { button, canvasToBlob, createCanvas, downloadBlob, escapeHtml, h, row, fmt } from '../../lib/ui';
import type { OptionValues } from '../../lib/options';
import { words, STOP_WORDS } from './_text';

const SAMPLE = `Design is how a product works, not only how it looks. Good design makes a product useful and easy to understand. A clear product helps people finish their work with less effort. Simple tools, honest words and careful details build trust. Teams that listen to people learn faster, and learning helps them build better products. Write simple words, test with real people, fix small details and share the work early. Useful tools respect time, privacy and attention. People remember products that feel simple, fast and calm.`;
const PALETTES: Record<string, string[]> = {
  violet: ['#5b4bea', '#8a7dff', '#2b2370', '#c0397b', '#1f8a8a'],
  ocean: ['#0b4f6c', '#01baef', '#1b7f9e', '#20639b', '#3caea3'],
  sunset: ['#d1495b', '#ed8936', '#c05621', '#7b2d43', '#e0a100'],
  forest: ['#1b4332', '#2d6a4f', '#40916c', '#7a8b2a', '#8d5b34'],
  mono: ['#15151c', '#3a3a49', '#5c5c6b', '#7d7d8c'],
  neon: ['#00e5ff', '#ff4fd8', '#b6ff3b', '#ffd23f', '#9d7bff'],
};
const FONTS: Record<string, string> = {
  sans: 'Inter, "Segoe UI", Roboto, Arial, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  round: '"Trebuchet MS", Verdana, sans-serif',
  impact: 'Impact, "Arial Narrow", "Arial Black", sans-serif',
  mono: 'Menlo, Consolas, "Courier New", monospace',
};
/** Whether a point is inside the shape. x and y run from -1 to 1. */
const SHAPES: Record<string, (x: number, y: number) => boolean> = {
  rect: () => true,
  ellipse: (x, y) => x * x + y * y <= 1,
  diamond: (x, y) => Math.abs(x) + Math.abs(y) <= 1,
  triangle: (x, y) => y >= -1 && Math.abs(x) <= (y + 1) / 2,
  heart: (x, y) => {
    const X = x * 1.2;
    const Y = -y * 1.2 + 0.18;
    return (X * X + Y * Y - 1) ** 3 - X * X * Y ** 3 <= 0;
  },
};

function weights(o: OptionValues): [string, number][] {
  const text = String(o.text ?? '');
  if (o.source === 'list') {
    const m = new Map<string, number>();
    for (const l of text.split(/\n/)) {
      const t = l.trim();
      if (!t) continue;
      const r = /^(.*?)[\t,:;=\s]+(\d{1,3}(?:,\d{3})+(?:\.\d+)?|[\d.]+)$/.exec(t);
      const n = r ? Number(r[2].replace(/,/g, '')) : 1;
      if (Number.isFinite(n) && n > 0) m.set(r ? r[1] : t, (m.get(r ? r[1] : t) ?? 0) + n);
    }
    return [...m].sort((a, b) => b[1] - a[1]);
  }
  const extra = new Set(String(o.exclude ?? '').toLowerCase().split(/[\s,]+/).filter(Boolean));
  const m = new Map<string, { n: number; forms: Map<string, number> }>();
  for (const w0 of words(text)) {
    const w = w0.replace(/['’]s$/, '').replace(/[_'’-]+$/, '');
    const k = w.toLowerCase();
    if ([...k].length < o.minLen || extra.has(k) || (o.stop && STOP_WORDS.has(k.replace(/’/g, "'"))) || (o.nums && /^[\p{N}.,-]+$/u.test(k))) continue;
    const e = m.get(k) ?? { n: 0, forms: new Map() };
    e.n++;
    e.forms.set(w, (e.forms.get(w) ?? 0) + 1);
    m.set(k, e);
  }
  return [...m]
    .map(([k, e]) => {
      const form = o.case === 'lower' ? k : o.case === 'upper' ? k.toUpperCase() : [...e.forms].sort((a, b) => b[1] - a[1])[0][0];
      return [form, e.n] as [string, number];
    })
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

interface Placed { t: string; n: number; x: number; y: number; w: number; h: number; size: number; rot: boolean; color: string; base: number; left: number; adv: number }

function layout(list: [string, number][], o: OptionValues, W: number, H: number, seed0: number): { placed: Placed[]; dropped: string[] } {
  let seed = (seed0 * 2654435761) >>> 0 || 1;
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const g = createCanvas(8, 8).getContext('2d')!;
  const font = FONTS[o.font];
  const inside = SHAPES[o.shape];
  const pad = o.gap;
  const max = list[0][1];
  const min = list[list.length - 1][1];
  const share = (n: number) => (max === min ? 0.6 : Math.sqrt((n - min) / (max - min)));
  const area = o.shape === 'rect' ? 1 : o.shape === 'ellipse' ? 0.79 : 0.55;
  const colors = o.palette === 'custom' ? [o.c1, o.c2, o.c3] : PALETTES[o.palette];
  const m = 24;
  const rx = W / 2 - m;
  const ry = H / 2 - m;

  const attempt = (scale: number) => {
    const placed: Placed[] = [];
    const dropped: string[] = [];
    const hi = Math.min(W, H) * 0.24 * scale;
    const lo = Math.max(9, hi * 0.14);
    const put = (t: string, n: number, size0: number, maxTries: number, scatter = false): boolean => {
      let size = size0;
      const color = colors[Math.floor(rnd() * colors.length)];
      const wantRot = o.rotate === 'none' ? false : o.rotate === 'half' ? rnd() < 0.5 : rnd() < 0.25;
      let ok = false;
      for (let tries = 0; tries < maxTries && !ok; tries++, size *= 0.84) {
        if (size < 8) break;
        g.font = `${o.bold ? 700 : 400} ${size}px ${font}`;
        const mt = g.measureText(t);
        const left = mt.actualBoundingBoxLeft;
        const tw = left + mt.actualBoundingBoxRight;
        const asc = mt.actualBoundingBoxAscent;
        const th = asc + mt.actualBoundingBoxDescent;
        const rot = tries % 2 ? !wantRot && o.rotate !== 'none' : wantRot;
        const w = (rot ? th : tw) + pad;
        const hh = (rot ? tw : th) + pad;
        if (w > W - 2 * m || hh > H - 2 * m) continue;
        let a = rnd() * Math.PI * 2;
        const dir = rnd() < 0.5 ? 1 : -1;
        for (let r = 0; r < 1.45 && !ok; ) {
          const x = scatter ? m + rnd() * (W - 2 * m - w) : W / 2 + Math.cos(a) * r * rx - w / 2;
          const y = scatter ? m + rnd() * (H - 2 * m - hh) : H / 2 + Math.sin(a) * r * ry - hh / 2 + (o.shape === 'triangle' ? H * 0.14 * (1 - r) : 0);
          const stepA = 0.35 / Math.max(0.12, r * 3);
          a += dir * Math.min(0.6, stepA);
          r += 0.0009;
          if (x < m || y < m || x + w > W - m || y + hh > H - m) continue;
          if (o.shape !== 'rect') {
            const nx = (v: number) => (v - W / 2) / rx;
            const ny = (v: number) => (v - H / 2) / ry;
            if (!inside(nx(x), ny(y)) || !inside(nx(x + w), ny(y)) || !inside(nx(x), ny(y + hh)) || !inside(nx(x + w), ny(y + hh))) continue;
          }
          let hit = false;
          for (const p of placed) if (x < p.x + p.w && x + w > p.x && y < p.y + p.h && y + hh > p.y) { hit = true; break; }
          if (hit) continue;
          placed.push({ t, n, x, y, w, h: hh, size, rot, color, base: asc, left, adv: mt.width });
          ok = true;
        }
      }
      return ok;
    };
    for (const [t, n] of list) if (!put(t, n, lo + (hi - lo) * share(n), 6)) dropped.push(t);
    return { placed, dropped, put, lo, hi };
  };
  // Start from a size that roughly fills the shape and shrink until (nearly) everything fits.
  const s0 = Math.min(1.25, Math.sqrt((area * 34) / Math.max(8, list.length)) + 0.18);
  let best = attempt(s0);
  for (let k = 1; k < 4 && best.dropped.length > list.length * 0.03; k++) {
    const next = attempt(s0 * 0.84 ** k);
    if (next.dropped.length < best.dropped.length) best = next;
  }
  // Few words: grow them while they all still fit, so the shape is filled.
  for (let k = 1; k < 6 && !best.dropped.length; k++) {
    const next = attempt(s0 * 1.14 ** k);
    if (next.dropped.length) break;
    best = next;
  }
  if (o.fill) {
    const { put, lo } = best;
    for (const size of [lo * 1.3, lo * 0.85, lo * 0.6]) {
      for (let i = 0, miss = 0; miss < 15 && i < 250 && best.placed.length < 600; i++) {
        const [t, n] = list[i % list.length];
        miss = put(t, n, Math.max(9, size), 1, true) ? 0 : miss + 1;
      }
    }
  }
  return best;
}

/** Text origin and rotation for a placed word (baseline coordinates). */
function origin(p: Placed, pad: number): [number, number] {
  return p.rot ? [p.x + pad / 2 + p.base, p.y + p.h - pad / 2 - p.left] : [p.x + pad / 2 + p.left, p.y + pad / 2 + p.base];
}
function draw(placed: Placed[], o: OptionValues, W: number, H: number, scale: number): HTMLCanvasElement {
  const c = createCanvas(W * scale, H * scale);
  const g = c.getContext('2d')!;
  g.scale(scale, scale);
  if (!o.transparent) {
    g.fillStyle = o.bg;
    g.fillRect(0, 0, W, H);
  }
  for (const p of placed) {
    const [x, y] = origin(p, o.gap);
    g.save();
    g.translate(x, y);
    if (p.rot) g.rotate(-Math.PI / 2);
    g.font = `${o.bold ? 700 : 400} ${p.size}px ${FONTS[o.font]}`;
    g.fillStyle = p.color;
    g.fillText(p.t, 0, 0);
    g.restore();
  }
  return c;
}
function toSvg(placed: Placed[], o: OptionValues, W: number, H: number): string {
  const n = (v: number) => String(Math.round(v * 100) / 100);
  const body = placed
    .map((p) => {
      const [x, y] = origin(p, o.gap);
      return `<text transform="translate(${n(x)} ${n(y)})${p.rot ? ' rotate(-90)' : ''}" font-size="${n(p.size)}" textLength="${n(p.adv)}" lengthAdjust="spacingAndGlyphs" fill="${escapeHtml(p.color)}">${escapeHtml(p.t)}</text>`;
    })
    .join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="max-width:100%;height:auto" font-family="${escapeHtml(FONTS[o.font])}" font-weight="${o.bold ? 700 : 400}">\n${o.transparent ? '' : `<rect width="${W}" height="${H}" fill="${escapeHtml(o.bg)}"/>\n`}${body}\n</svg>`;
}

const SIZES: Record<string, [number, number]> = { wide: [1200, 675], square: [1000, 1000], tall: [900, 1200], a4: [1123, 794] };
let lastKey = '';
let seed = 1;

export default generatorTool({
  regenerate: true,
  generateLabel: 'New arrangement',
  outputLabel: 'Word cloud',
  options: [
    { key: 'text', label: 'Text', type: 'textarea', rows: 8, default: SAMPLE, width: 'full' },
    { key: 'source', label: 'Read it as', type: 'select', options: [{ value: 'text', label: 'Normal text (count words)' }, { value: 'list', label: 'List: "word 25", one per line' }] },
    { key: 'shape', label: 'Shape', type: 'select', options: [{ value: 'ellipse', label: 'Oval / circle' }, { value: 'rect', label: 'Rectangle' }, { value: 'heart', label: 'Heart' }, { value: 'diamond', label: 'Diamond' }, { value: 'triangle', label: 'Triangle' }] },
    { key: 'size', label: 'Canvas', type: 'select', options: [{ value: 'wide', label: 'Wide 16:9' }, { value: 'square', label: 'Square' }, { value: 'tall', label: 'Tall 3:4' }, { value: 'a4', label: 'A4 landscape' }] },
    { key: 'max', label: 'Most words to show', type: 'range', min: 10, max: 200, step: 5, default: 80 },
    { key: 'palette', label: 'Colors', type: 'select', options: [{ value: 'violet', label: 'Violet' }, { value: 'ocean', label: 'Ocean' }, { value: 'sunset', label: 'Sunset' }, { value: 'forest', label: 'Forest' }, { value: 'mono', label: 'Grey' }, { value: 'neon', label: 'Neon (dark background)' }, { value: 'custom', label: 'Custom' }] },
    { key: 'c1', label: 'Color 1', type: 'color', default: '#5b4bea', showIf: (v) => v.palette === 'custom' },
    { key: 'c2', label: 'Color 2', type: 'color', default: '#c0397b', showIf: (v) => v.palette === 'custom' },
    { key: 'c3', label: 'Color 3', type: 'color', default: '#1f8a8a', showIf: (v) => v.palette === 'custom' },
    { key: 'transparent', label: 'Transparent background', type: 'checkbox' },
    { key: 'bg', label: 'Background', type: 'color', default: '#ffffff', showIf: (v) => !v.transparent },
    { key: 'font', label: 'Font', type: 'select', options: [{ value: 'sans', label: 'Sans' }, { value: 'serif', label: 'Serif' }, { value: 'round', label: 'Friendly' }, { value: 'impact', label: 'Impact' }, { value: 'mono', label: 'Monospace' }] },
    { key: 'bold', label: 'Bold', type: 'checkbox', default: true },
    { key: 'rotate', label: 'Vertical words', type: 'segmented', options: [{ value: 'some', label: 'Some' }, { value: 'half', label: 'Half' }, { value: 'none', label: 'None' }] },
    { key: 'fill', label: 'Repeat words to fill the shape', type: 'checkbox' },
    { key: 'gap', label: 'Space between words', type: 'range', min: 2, max: 20, default: 7 },
    { key: 'stop', label: 'Hide common words (the, and, is…)', type: 'checkbox', default: true, showIf: (v) => v.source === 'text' },
    { key: 'nums', label: 'Hide numbers', type: 'checkbox', default: true, showIf: (v) => v.source === 'text' },
    { key: 'minLen', label: 'Shortest word', type: 'range', min: 1, max: 8, default: 3, unit: ' letters', showIf: (v) => v.source === 'text' },
    { key: 'case', label: 'Letters', type: 'select', options: [{ value: 'keep', label: 'Most common form' }, { value: 'lower', label: 'lowercase' }, { value: 'upper', label: 'UPPERCASE' }], showIf: (v) => v.source === 'text' },
    { key: 'exclude', label: 'Also hide these words', type: 'text', placeholder: 'word, another', showIf: (v) => v.source === 'text' },
  ],
  generate: (o0) => {
    const o = { ...o0 };
    if (o.palette === 'neon' && o.bg.toLowerCase() === '#ffffff') o.bg = '#14141f';
    const key = JSON.stringify(o0);
    if (key === lastKey) seed++;
    lastKey = key;
    const all = weights(o);
    if (!all.length) throw new Error('No words to show. Add more text, or allow shorter and common words.');
    const list = all.slice(0, o.max);
    const [W, H] = SIZES[o.size];
    const { placed, dropped } = layout(list, o, W, H, seed);
    const shown = list.length - dropped.length;
    const png = (scale: number) =>
      button(`PNG ${W * scale} × ${H * scale}`, {
        size: 'sm',
        icon: 'download',
        variant: scale === 2 ? 'primary' : 'secondary',
        onClick: async () => downloadBlob(await canvasToBlob(draw(placed, o, W, H, scale)), 'word-cloud.png'),
      });
    return {
      svg: toSvg(placed, o, W, H),
      filename: 'word-cloud.svg',
      element: h(
        'div',
        { class: 'tk-col' },
        row(png(1), png(2), png(4)),
        dropped.length ? h('div', { class: 'tk-hint' }, `${dropped.length} word(s) did not fit: ${dropped.slice(0, 12).join(', ')}${dropped.length > 12 ? '…' : ''}. Show fewer words or reduce the spacing.`) : null,
      ),
      stats: [
        { label: 'Words shown', value: shown },
        { label: 'Different words found', value: fmt(all.length) },
        { label: 'Most frequent', value: `${list[0][0]} (${fmt(list[0][1])})` },
      ],
    };
  },
});
