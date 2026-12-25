/** Craft and print tools: bead / cross-stitch pattern, jigsaw, photo sheets. */
import { fileTool } from '../../lib/factories';
import {
  button,
  busy,
  canvasToBlob,
  createCanvas,
  downloadBlob,
  downloadText,
  downloadZip,
  baseName,
  formatBytes,
  h,
  panel,
  previewBox,
  setChildren,
  table,
  toast,
} from '../../lib/ui';
import type { ToolMount } from '../types';
import { IMAGE_ACCEPT } from './_a-decode';
import { encodeAs, fileToCanvas, imageEditor, type EditorApi } from './_pix-editor';
import { ctxOf, limited, luma, pixels, rgbHex, scaled, type Pt, type RGB } from './_pix-core';

const MM = 72 / 25.4;
const PAPER: Record<string, [number, number]> = { a4: [210, 297], letter: [215.9, 279.4], a3: [297, 420] };

async function canvasPdf(c: HTMLCanvasElement, paper: string, marginMm: number, fixedMm?: [number, number]): Promise<Blob> {
  const { PDFDocument } = await import('pdf-lib');
  const doc = await PDFDocument.create();
  let [pw, ph] = PAPER[paper] ?? PAPER.a4;
  if (c.width > c.height) [pw, ph] = [ph, pw];
  const s = fixedMm ? 1 : Math.min((pw - 2 * marginMm) / c.width, (ph - 2 * marginMm) / c.height);
  const w = fixedMm ? fixedMm[0] : c.width * s;
  const hh = fixedMm ? fixedMm[1] : c.height * s;
  const png = await doc.embedPng(new Uint8Array(await (await canvasToBlob(c)).arrayBuffer()));
  doc.addPage([pw * MM, ph * MM]).drawImage(png, { x: ((pw - w) / 2) * MM, y: ((ph - hh) / 2) * MM, width: w * MM, height: hh * MM });
  return new Blob([(await doc.save()) as BlobPart], { type: 'application/pdf' });
}

// --- pixel pattern ---------------------------------------------------------
interface Pattern {
  w: number;
  h: number;
  /** Palette index per cell, -1 for empty. */
  cells: Int16Array;
  colors: { rgb: RGB; n: number; sym: string }[];
}
const SYMBOLS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789abdefghkmnpqrt+*#%&=?@';

/** Reduce to k colours with k-means on the already averaged grid. */
function makePattern(src: HTMLCanvasElement, cols: number, k: number, keepEmpty: boolean): Pattern {
  const w = cols;
  const hh = Math.max(1, Math.round((cols * src.height) / src.width));
  const d = pixels(scaled(src, w, hh)).data;
  const idx: number[] = [];
  const pts: RGB[] = [];
  for (let i = 0; i < w * hh; i++) {
    const a = d[i * 4 + 3] / 255;
    if (keepEmpty && a < 0.5) continue;
    idx.push(i);
    pts.push([0, 1, 2].map((c) => (keepEmpty ? d[i * 4 + c] : d[i * 4 + c] * a + 255 * (1 - a))) as RGB);
  }
  const dist = (a: RGB, b: RGB) => 2 * (a[0] - b[0]) ** 2 + 4 * (a[1] - b[1]) ** 2 + 3 * (a[2] - b[2]) ** 2;
  const cells = new Int16Array(w * hh).fill(-1);
  if (!pts.length) return { w, h: hh, cells, colors: [] };
  // Farthest-point seeding keeps small but distinct accents such as eyes or logos.
  const mean = [0, 1, 2].map((c) => pts.reduce((s, p) => s + p[c], 0) / pts.length) as RGB;
  let centers: RGB[] = [pts.reduce((b, p) => (dist(p, mean) < dist(b, mean) ? p : b))];
  const near = pts.map((p) => dist(p, centers[0]));
  while (centers.length < k) {
    let bi = 0;
    for (let i = 1; i < near.length; i++) if (near[i] > near[bi]) bi = i;
    // Shades this close cannot be told apart in thread or beads.
    if (near[bi] < 500) break;
    const c = pts[bi];
    centers.push(c);
    for (let i = 0; i < pts.length; i++) near[i] = Math.min(near[i], dist(pts[i], c));
  }
  const own = new Int16Array(pts.length);
  for (let it = 0; it < 14; it++) {
    const sum = centers.map(() => [0, 0, 0, 0]);
    let moved = 0;
    for (let i = 0; i < pts.length; i++) {
      let b = 0;
      let bd = Infinity;
      for (let c = 0; c < centers.length; c++) {
        const q = dist(pts[i], centers[c]);
        if (q < bd) (bd = q), (b = c);
      }
      if (own[i] !== b) moved++;
      own[i] = b;
      const s = sum[b];
      s[0] += pts[i][0];
      s[1] += pts[i][1];
      s[2] += pts[i][2];
      s[3]++;
    }
    centers = centers.map((c, i) => (sum[i][3] ? ([sum[i][0] / sum[i][3], sum[i][1] / sum[i][3], sum[i][2] / sum[i][3]] as RGB) : c));
    if (it && !moved) break;
  }
  const count = centers.map(() => 0);
  own.forEach((c) => count[c]++);
  const order = centers.map((_, i) => i).filter((i) => count[i]).sort((a, b) => count[b] - count[a]);
  const rank = new Map(order.map((c, i) => [c, i]));
  idx.forEach((cell, i) => (cells[cell] = rank.get(own[i])!));
  return { w, h: hh, cells, colors: order.map((c, i) => ({ rgb: centers[c].map(Math.round) as RGB, n: count[c], sym: SYMBOLS[i % SYMBOLS.length] })) };
}

function drawPattern(p: Pattern, u: number, style: string, symbols: boolean, legend: boolean): HTMLCanvasElement {
  const m = Math.round(u * 1.8);
  const W = p.w * u + m * 2;
  const lw = Math.max(110, u * 7);
  const per = Math.max(1, Math.floor((W - 2 * m) / lw));
  const lh = Math.max(26, u * 1.5);
  const H = p.h * u + m * 2 + (legend ? Math.ceil(p.colors.length / per) * lh + m : 0);
  const c = createCanvas(W, H);
  const g = ctxOf(c);
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const ink = (rgb: RGB) => (luma(...rgb) > 140 ? '#111' : '#fff');
  const cell = (x: number, y: number, s: number, k: number) => {
    const q = p.colors[k];
    g.fillStyle = rgbHex(...q.rgb);
    if (style === 'bead') {
      g.beginPath();
      g.arc(x + s / 2, y + s / 2, s * 0.46, 0, Math.PI * 2);
      g.fill();
      if (!symbols) {
        g.fillStyle = '#fff';
        g.beginPath();
        g.arc(x + s / 2, y + s / 2, s * 0.15, 0, Math.PI * 2);
        g.fill();
      }
    } else if (style === 'stitch' && !symbols) {
      g.strokeStyle = g.fillStyle;
      g.lineWidth = s * 0.3;
      g.lineCap = 'round';
      const e = s * 0.2;
      g.beginPath();
      g.moveTo(x + e, y + e);
      g.lineTo(x + s - e, y + s - e);
      g.moveTo(x + s - e, y + e);
      g.lineTo(x + e, y + s - e);
      g.stroke();
    } else g.fillRect(x, y, s, s);
    if (symbols && s >= 8) {
      g.fillStyle = ink(q.rgb);
      g.font = `600 ${s * 0.62}px Arial, sans-serif`;
      g.fillText(q.sym, x + s / 2, y + s * 0.54);
    }
  };
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.cells[y * p.w + x] >= 0) cell(m + x * u, m + y * u, u, p.cells[y * p.w + x]);
  // Grid: thin lines per cell, thick lines and numbers every ten.
  for (let pass = 0; pass < 2; pass++) {
    g.beginPath();
    for (let x = 0; x <= p.w; x++) if ((x % 10 === 0) === !!pass) g.moveTo(m + x * u, m), g.lineTo(m + x * u, m + p.h * u);
    for (let y = 0; y <= p.h; y++) if ((y % 10 === 0) === !!pass) g.moveTo(m, m + y * u), g.lineTo(m + p.w * u, m + y * u);
    g.lineWidth = pass ? Math.max(1.5, u * 0.09) : Math.max(0.5, u * 0.03);
    g.strokeStyle = pass ? '#333' : '#aaa';
    g.stroke();
  }
  g.fillStyle = '#333';
  g.font = `${Math.max(9, u * 0.6)}px Arial, sans-serif`;
  for (let x = 10; x <= p.w; x += 10) g.fillText(String(x), m + x * u, m * 0.55);
  for (let y = 10; y <= p.h; y += 10) g.fillText(String(y), m * 0.5, m + y * u);
  if (legend) {
    const top = m * 2 + p.h * u;
    const s = lh * 0.68;
    p.colors.forEach((q, i) => {
      const x = m + (i % per) * lw;
      const y = top + Math.floor(i / per) * lh;
      g.textAlign = 'center';
      cell(x, y, s, i);
      g.textAlign = 'left';
      g.fillStyle = '#111';
      g.font = `${Math.min(16, lh * 0.42)}px Arial, sans-serif`;
      g.fillText(`${rgbHex(...q.rgb)} × ${q.n}`, x + s * 1.25, y + s / 2, lw - s * 1.35);
    });
  }
  return c;
}

const pixelGrid: ToolMount = (root, ctx) => {
  let last: Pattern | null = null;
  let cacheKey = '';
  const legend = h('div', { class: 'tk-col' });
  const pattern = (api: EditorApi, o: any) => {
    const cols = Math.round(o.cols);
    const key = [api.file?.name, api.file?.lastModified, api.full.width, cols, o.colors, o.empty].join('|');
    if (key !== cacheKey || !last) {
      last = makePattern(limited(api.full, 1600), cols, Math.round(o.colors), o.empty);
      cacheKey = key;
      const p = last;
      const total = p.colors.reduce((a, c) => a + c.n, 0);
      setChildren(
        legend,
        h('div', null, `${p.w} × ${p.h} grid · ${total} pieces · ${p.colors.length} colors`),
        table(
          ['Symbol', 'Color', 'Hex', 'Count', 'Share'],
          p.colors.map((c) => [
            c.sym,
            h('span', { style: { display: 'inline-block', width: '28px', height: '18px', borderRadius: '4px', border: '1px solid var(--border)', background: rgbHex(...c.rgb) } }),
            rgbHex(...c.rgb),
            c.n,
            `${((c.n / total) * 100).toFixed(1)}%`,
          ]),
        ),
      );
    }
    return last;
  };
  return imageEditor({
    suffix: '-pattern',
    previewTitle: 'Pattern',
    options: [
      { key: 'cols', label: 'Cells across', type: 'range', min: 10, max: 200, default: 50 },
      { key: 'colors', label: 'Maximum colors', type: 'range', min: 2, max: 50, default: 16 },
      {
        key: 'style',
        label: 'Style',
        type: 'segmented',
        options: [
          { value: 'square', label: 'Squares' },
          { value: 'stitch', label: 'Cross stitch' },
          { value: 'bead', label: 'Beads' },
        ],
        default: 'square',
      },
      { key: 'symbols', label: 'Show symbols', type: 'checkbox', default: true, hint: 'Symbols make similar colors easy to tell apart on paper.' },
      { key: 'legend', label: 'Color legend on the picture', type: 'checkbox', default: true },
      { key: 'empty', label: 'Leave transparent areas empty', type: 'checkbox', default: true },
      { key: 'cm', label: 'Fabric or board count', type: 'number', default: 14, min: 1, max: 40, hint: 'Cells per inch, used for the finished size. 14 = Aida 14; 5 mm beads are about 5.' },
    ],
    setup: (api) => {
      const size = h('div', { class: 'tk-hint' });
      const update = () => {
        const n = Number(api.opts?.values.cm);
        size.textContent = last && n > 0 ? `Finished size about ${((last.w / n) * 2.54).toFixed(1)} × ${((last.h / n) * 2.54).toFixed(1)} cm` : '';
      };
      const timer = setInterval(update, 600);
      ctx.signal.addEventListener('abort', () => clearInterval(timer));
      const pdf = button('PDF (A4)', {
        icon: 'file-text',
        onClick: () =>
          busy(pdf, async () => {
            try {
              downloadBlob(await canvasPdf(api.renderFull(), 'a4', 8), `${baseName(api.file?.name ?? 'image')}-pattern.pdf`);
            } catch (e: any) {
              toast(e?.message ?? String(e), 'error', 4000);
            }
          }),
      });
      const csv = button('Color list (CSV)', {
        onClick: () => {
          if (last) downloadText('Symbol,Hex,Count\n' + last.colors.map((c) => `"${c.sym}",${rgbHex(...c.rgb)},${c.n}`).join('\n'), 'pattern-colors.csv', 'text/csv');
        },
      });
      return { actions: [pdf, csv], bottom: [size], below: [panel('Color legend', legend)] };
    },
    render: (_src, o, { preview, api }) => {
      const p = pattern(api, o);
      if (!p.colors.length) throw new Error('This image is completely transparent.');
      const u = preview ? Math.max(8, Math.min(24, Math.floor(1400 / p.w))) : Math.max(12, Math.min(32, Math.floor(6000 / Math.max(p.w, p.h))));
      return drawPattern(p, u, o.style, o.symbols, o.legend);
    },
  })(root, ctx);
};

// --- jigsaw ----------------------------------------------------------------
/** Bezier points of one edge from a to b with a tab bulging to one side. The first point is a. */
function jigEdge(a: Pt, b: Pt, bulge: number, tab: number, depth: number, shift: number): Pt[] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  const nx = (-dy / len) * bulge * depth;
  const ny = (dx / len) * bulge * depth;
  const at = (l: number, w: number): Pt => [a[0] + dx * l + nx * w, a[1] + dy * l + ny * w];
  if (!bulge) return [a, at(1 / 3, 0), at(2 / 3, 0), b];
  const t = tab;
  const m = 0.5 + shift;
  return [a, at(0.2, 0), at(m, -t), at(m - t, t), at(m - 2 * t, 3 * t), at(m + 2 * t, 3 * t), at(m + t, t), at(m, -t), at(0.8, 0), b];
}
function follow(g: CanvasRenderingContext2D, e: Pt[], start: boolean) {
  if (start) g.moveTo(e[0][0], e[0][1]);
  for (let i = 1; i + 2 < e.length; i += 3) g.bezierCurveTo(e[i][0], e[i][1], e[i + 1][0], e[i + 1][1], e[i + 2][0], e[i + 2][1]);
}
function jigsaw(w: number, h2: number, cols: number, rows: number, tab: number, seed: number) {
  let s = (seed * 7919) >>> 0;
  const rnd = () => {
    s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
    return ((s ^ (s >>> 13)) >>> 0) / 4294967296;
  };
  const pw = w / cols;
  const ph = h2 / rows;
  const depth = Math.min(pw, ph);
  // hor[r][c]: edge above row r, drawn left to right. ver[r][c]: edge left of column c, drawn top to bottom.
  const edge = (a: Pt, b: Pt, flat: boolean) => jigEdge(a, b, flat ? 0 : rnd() > 0.5 ? 1 : -1, tab, depth, (rnd() - 0.5) * 0.08);
  const hor = Array.from({ length: rows + 1 }, (_, r) => Array.from({ length: cols }, (_, c) => edge([c * pw, r * ph], [(c + 1) * pw, r * ph], r === 0 || r === rows)));
  const ver = Array.from({ length: rows }, (_, r) => Array.from({ length: cols + 1 }, (_, c) => edge([c * pw, r * ph], [c * pw, (r + 1) * ph], c === 0 || c === cols)));
  return { pw, ph, depth, hor, ver };
}

const puzzle: ToolMount = (root, ctx) => {
  return imageEditor({
    suffix: '-puzzle',
    options: [
      { key: 'cols', label: 'Pieces across', type: 'range', min: 2, max: 30, default: 6 },
      { key: 'rows', label: 'Pieces down', type: 'range', min: 2, max: 30, default: 4 },
      { key: 'tab', label: 'Tab size', type: 'range', min: 6, max: 13, step: 0.5, default: 9.5 },
      { key: 'seed', label: 'Cut variation', type: 'range', min: 1, max: 100, default: 5 },
      { key: 'line', label: 'Line width', type: 'range', min: 0.5, max: 8, step: 0.5, default: 2 },
      { key: 'color', label: 'Line color', type: 'color', default: '#ffffff' },
      { key: 'shade', label: 'Dark edge for visibility', type: 'checkbox', default: true },
      { key: 'only', label: 'Cut lines only (no picture)', type: 'checkbox', default: false, hint: 'Use as a template for the back of the print.' },
    ],
    setup: (api) => {
      const pdf = button('PDF (A4)', {
        icon: 'file-text',
        onClick: () =>
          busy(pdf, async () => {
            try {
              downloadBlob(await canvasPdf(limited(api.renderFull(), 3300), 'a4', 10), `${baseName(api.file?.name ?? 'image')}-puzzle.pdf`);
            } catch (e: any) {
              toast(e?.message ?? String(e), 'error', 4000);
            }
          }),
      });
      const zip = button('Loose pieces (ZIP)', {
        icon: 'file-archive',
        onClick: () =>
          busy(zip, async () => {
            try {
              const o = api.opts!.values;
              const src = limited(api.full, 4000);
              const cols = Math.round(o.cols);
              const rows = Math.round(o.rows);
              const j = jigsaw(src.width, src.height, cols, rows, o.tab / 100, o.seed);
              const pad = Math.ceil(j.depth * 0.36);
              const files: { name: string; data: Blob }[] = [];
              for (let r = 0; r < rows; r++)
                for (let c = 0; c < cols; c++) {
                  const cv = createCanvas(j.pw + pad * 2, j.ph + pad * 2);
                  const g = ctxOf(cv);
                  g.translate(pad - c * j.pw, pad - r * j.ph);
                  g.beginPath();
                  follow(g, j.hor[r][c], true);
                  follow(g, j.ver[r][c + 1], false);
                  follow(g, [...j.hor[r + 1][c]].reverse(), false);
                  follow(g, [...j.ver[r][c]].reverse(), false);
                  g.closePath();
                  g.clip();
                  g.drawImage(src, 0, 0);
                  files.push({ name: `piece-${String(r + 1).padStart(2, '0')}-${String(c + 1).padStart(2, '0')}.png`, data: await canvasToBlob(cv) });
                }
              await downloadZip(files, `${baseName(api.file?.name ?? 'image')}-pieces.zip`);
            } catch (e: any) {
              toast(e?.message ?? String(e), 'error', 4000);
            }
          }),
      });
      return { actions: [pdf, zip] };
    },
    render: (src, o) => {
      const cols = Math.round(o.cols);
      const rows = Math.round(o.rows);
      const out = createCanvas(src.width, src.height);
      const g = ctxOf(out);
      if (o.only) {
        g.fillStyle = '#fff';
        g.fillRect(0, 0, out.width, out.height);
      } else g.drawImage(src, 0, 0);
      const j = jigsaw(src.width, src.height, cols, rows, o.tab / 100, o.seed);
      g.beginPath();
      for (let r = 0; r <= rows; r++) for (let c = 0; c < cols; c++) follow(g, j.hor[r][c], true);
      for (let r = 0; r < rows; r++) for (let c = 0; c <= cols; c++) follow(g, j.ver[r][c], true);
      const lw = (o.line * Math.max(src.width, src.height)) / 1200;
      g.lineJoin = 'round';
      if (o.shade && !o.only) {
        g.lineWidth = lw * 2.2;
        g.strokeStyle = 'rgba(0,0,0,.4)';
        g.stroke();
      }
      g.lineWidth = lw;
      g.strokeStyle = o.only && o.color.toLowerCase() === '#ffffff' ? '#111111' : o.color;
      g.stroke();
      return out;
    },
  })(root, ctx);
};

// --- photo sheets ----------------------------------------------------------
const LAYOUTS: Record<string, [number, number]> = { '1': [1, 1], '2': [1, 2], '4': [2, 2], '6': [2, 3], '8': [2, 4], '9': [3, 3], '12': [3, 4], '16': [4, 4], '20': [4, 5], '30': [5, 6] };
const SIZES: Record<string, [number, number]> = { passport: [35, 45], us: [50.8, 50.8], wallet: [63.5, 88.9], p35: [88.9, 127], p46: [101.6, 152.4], p57: [127, 177.8] };

const photoGrid = fileTool({
  accept: IMAGE_ACCEPT,
  multiple: true,
  reorder: true,
  label: 'Drop your photos here or click to choose',
  hint: 'JPG, PNG, WebP, HEIC · Photos stay on your device',
  runLabel: 'Create PDF',
  options: [
    {
      key: 'mode',
      label: 'Arrange by',
      type: 'segmented',
      options: [
        { value: 'count', label: 'Photos per page' },
        { value: 'size', label: 'Photo size' },
      ],
      default: 'count',
    },
    { key: 'n', label: 'Photos per page', type: 'select', options: Object.keys(LAYOUTS).map((k) => ({ value: k, label: `${k} (${LAYOUTS[k][0]} × ${LAYOUTS[k][1]})` })), default: '4', showIf: (v) => v.mode === 'count' },
    {
      key: 'size',
      label: 'Photo size',
      type: 'select',
      options: [
        { value: 'p46', label: '4 × 6 in (10 × 15 cm)' },
        { value: 'p35', label: '3.5 × 5 in' },
        { value: 'p57', label: '5 × 7 in' },
        { value: 'wallet', label: 'Wallet, 2.5 × 3.5 in' },
        { value: 'passport', label: '35 × 45 mm' },
        { value: 'us', label: '2 × 2 in' },
        { value: 'own', label: 'My own size' },
      ],
      default: 'p46',
      showIf: (v) => v.mode === 'size',
    },
    { key: 'w', label: 'Width (mm)', type: 'number', default: 60, min: 10, max: 400, width: 'sm', showIf: (v) => v.mode === 'size' && v.size === 'own' },
    { key: 'h', label: 'Height (mm)', type: 'number', default: 80, min: 10, max: 400, width: 'sm', showIf: (v) => v.mode === 'size' && v.size === 'own' },
    {
      key: 'paper',
      label: 'Paper',
      type: 'select',
      options: [
        { value: 'a4', label: 'A4' },
        { value: 'letter', label: 'Letter' },
        { value: 'a3', label: 'A3' },
      ],
      default: 'a4',
    },
    {
      key: 'orient',
      label: 'Orientation',
      type: 'segmented',
      options: [
        { value: 'p', label: 'Portrait' },
        { value: 'l', label: 'Landscape' },
      ],
      default: 'p',
    },
    { key: 'copies', label: 'Copies of each photo', type: 'number', default: 1, min: 1, max: 60, step: 1 },
    {
      key: 'fit',
      label: 'Fit',
      type: 'segmented',
      options: [
        { value: 'cover', label: 'Fill (crop edges)' },
        { value: 'contain', label: 'Show whole photo' },
      ],
      default: 'cover',
    },
    { key: 'turn', label: 'Rotate photos to fit the space', type: 'checkbox', default: true },
    { key: 'margin', label: 'Page margin', type: 'range', min: 0, max: 30, default: 8, unit: ' mm' },
    { key: 'gap', label: 'Gap between photos', type: 'range', min: 0, max: 20, default: 4, unit: ' mm' },
    { key: 'cut', label: 'Thin cutting frame', type: 'checkbox', default: false },
  ],
  run: async (files, o, api) => {
    const copies = Math.round(Number(o.copies));
    if (!Number.isFinite(copies) || copies < 1 || copies > 60) throw new Error('Enter between 1 and 60 copies.');
    let [pw, ph] = PAPER[o.paper];
    if (o.orient === 'l') [pw, ph] = [ph, pw];
    const aw = pw - 2 * o.margin;
    const ah = ph - 2 * o.margin;
    let cols: number;
    let rows: number;
    let cw: number;
    let ch: number;
    if (o.mode === 'count') {
      [cols, rows] = LAYOUTS[o.n];
      if (o.orient === 'l') [cols, rows] = [rows, cols];
      cw = (aw - (cols - 1) * o.gap) / cols;
      ch = (ah - (rows - 1) * o.gap) / rows;
      if (cw < 5 || ch < 5) throw new Error('The margins and gaps leave no room for the photos. Make them smaller.');
    } else {
      [cw, ch] = o.size === 'own' ? [Number(o.w), Number(o.h)] : SIZES[o.size];
      if (!(cw >= 10 && ch >= 10)) throw new Error('Enter a photo width and height of at least 10 mm.');
      const fit = (w: number, hh: number): [number, number] => [Math.floor((aw + o.gap + 0.01) / (w + o.gap)), Math.floor((ah + o.gap + 0.01) / (hh + o.gap))];
      const a = fit(cw, ch);
      const b = fit(ch, cw);
      // Turning the frame sideways can fit more prints on the sheet.
      if (o.turn && b[0] * b[1] > a[0] * a[1]) {
        [cw, ch] = [ch, cw];
        [cols, rows] = b;
      } else [cols, rows] = a;
      if (cols < 1 || rows < 1) throw new Error('This photo size does not fit on the page. Use larger paper or a smaller margin.');
    }
    const { PDFDocument, rgb } = await import('pdf-lib');
    const doc = await PDFDocument.create();
    doc.setTitle('Photo sheet');
    const per = cols * rows;
    const gx = (pw - cols * cw - (cols - 1) * o.gap) / 2;
    const gy = (ph - rows * ch - (rows - 1) * o.gap) / 2;
    const k = 900 / Math.max(pw, ph);
    const prev = createCanvas(pw * k, ph * k);
    const pg = ctxOf(prev);
    pg.fillStyle = '#fff';
    pg.fillRect(0, 0, prev.width, prev.height);
    let page: any = null;
    let slot = 0;
    let low = 0;
    for (let f = 0; f < files.length; f++) {
      if (api.signal.aborted) return;
      api.progress(f / files.length, `Adding ${files[f].name}`);
      let src = await fileToCanvas(files[f]);
      if (o.turn && src.width !== src.height && src.width > src.height !== cw > ch) {
        const r = createCanvas(src.height, src.width);
        const g = ctxOf(r);
        g.translate(r.width, 0);
        g.rotate(Math.PI / 2);
        g.drawImage(src, 0, 0);
        src = r;
      }
      let w = cw;
      let hh = ch;
      let sx = 0;
      let sy = 0;
      let sw = src.width;
      let sh = src.height;
      if (o.fit === 'cover') {
        const s = Math.min(src.width / cw, src.height / ch);
        sw = cw * s;
        sh = ch * s;
        sx = (src.width - sw) / 2;
        sy = (src.height - sh) / 2;
      } else {
        const s = Math.min(cw / src.width, ch / src.height);
        w = src.width * s;
        hh = src.height * s;
      }
      if (sw / (w / 25.4) < 150) low++;
      // 300 dpi is enough for photo prints; more only makes the file bigger.
      const target = Math.min(sw, (w / 25.4) * 300);
      const crop = createCanvas(sw, sh);
      ctxOf(crop).drawImage(src, -sx, -sy);
      const img = scaled(crop, target, (target * sh) / sw);
      const jpg = await doc.embedJpg(new Uint8Array(await (await encodeAs(img, 'jpeg', 0.92)).blob.arrayBuffer()));
      for (let n = 0; n < copies; n++, slot++) {
        const i = slot % per;
        if (i === 0) page = doc.addPage([pw * MM, ph * MM]);
        const x = gx + (i % cols) * (cw + o.gap);
        const y = gy + Math.floor(i / cols) * (ch + o.gap);
        const ox = x + (cw - w) / 2;
        const oy = y + (ch - hh) / 2;
        page.drawImage(jpg, { x: ox * MM, y: (ph - oy - hh) * MM, width: w * MM, height: hh * MM });
        if (o.cut) page.drawRectangle({ x: x * MM, y: (ph - y - ch) * MM, width: cw * MM, height: ch * MM, borderColor: rgb(0.6, 0.6, 0.6), borderWidth: 0.4 });
        if (slot < per) {
          pg.drawImage(img, ox * k, oy * k, w * k, hh * k);
          if (o.cut) {
            pg.strokeStyle = '#999';
            pg.lineWidth = 1;
            pg.strokeRect(x * k, y * k, cw * k, ch * k);
          }
        }
      }
    }
    const blob = new Blob([(await doc.save()) as BlobPart], { type: 'application/pdf' });
    return {
      files: [{ name: 'photo-sheet.pdf', blob }],
      stats: [
        { label: 'Pages', value: Math.ceil(slot / per) },
        { label: 'Photos per page', value: `${per} (${cols} × ${rows})` },
        { label: 'Space per photo', value: `${cw.toFixed(0)} × ${ch.toFixed(0)} mm` },
        { label: 'File size', value: formatBytes(blob.size) },
      ],
      message: `Print at 100% or "Actual size" to keep the sizes exact.${low ? ` ${low} photo${low > 1 ? 's have' : ' has'} fewer than 150 dots per inch at this size and may look soft.` : ''}`,
      element: panel('First page', previewBox(prev)),
    };
  },
});


export default { 'image-to-pixel-grid': pixelGrid, 'image-puzzle-maker': puzzle, 'photo-grid-printer': photoGrid };
