/** One-step photo effects and shape crops from the "pix" pack. */
import { imageTool } from '../../lib/factories';
import type { OptionSpec, OptionValues } from '../../lib/options';
import { clamp, createCanvas } from '../../lib/ui';
import {
  applyLuts,
  blurCanvas,
  blurChannel,
  ctxOf,
  flattenLighting,
  fromPixels,
  grayChannel,
  histogram,
  levelsLut,
  limited,
  luma,
  percentile,
  pixels,
  seeded,
  type Pt,
} from './_pix-core';

const scaleOf = (src: HTMLCanvasElement, info: { width: number }) => (info.width ? src.width / info.width : 1);

// --- tilt shift ------------------------------------------------------------
function tiltShift(src: HTMLCanvasElement, o: OptionValues) {
  const w = src.width;
  const h = src.height;
  const long = Math.max(w, h);
  const out = createCanvas(w, h);
  const g = ctxOf(out);
  g.drawImage(blurCanvas(src, (o.blur / 1000) * long), 0, 0);
  const sharp = createCanvas(w, h);
  const s = ctxOf(sharp);
  s.drawImage(src, 0, 0);
  s.globalCompositeOperation = 'destination-in';
  const cx = (o.x / 100) * w;
  const cy = (o.y / 100) * h;
  let grad: CanvasGradient;
  if (o.shape === 'circle') {
    const r0 = (o.size / 200) * long;
    const r1 = r0 + Math.max(1, (o.feather / 100) * long);
    grad = s.createRadialGradient(cx, cy, r0, cx, cy, r1);
    grad.addColorStop(0, '#000');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
  } else {
    const a = (o.angle * Math.PI) / 180;
    const half = (o.size / 200) * long;
    const fe = Math.max(1, (o.feather / 100) * long);
    const R = half + fe;
    const nx = -Math.sin(a) * R;
    const ny = Math.cos(a) * R;
    grad = s.createLinearGradient(cx - nx, cy - ny, cx + nx, cy + ny);
    const f = fe / (2 * R);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(f, '#000');
    grad.addColorStop(1 - f, '#000');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
  }
  s.fillStyle = grad;
  s.fillRect(0, 0, w, h);
  g.drawImage(sharp, 0, 0);
  if (o.color === 100) return out;
  const d = pixels(out);
  const p = d.data;
  const sat = o.color / 100;
  const con = 1 + (o.color - 100) / 500;
  for (let i = 0; i < p.length; i += 4) {
    const l = luma(p[i], p[i + 1], p[i + 2]);
    for (let c = 0; c < 3; c++) p[i + c] = (l + (p[i + c] - l) * sat - 127.5) * con + 127.5;
  }
  return fromPixels(d);
}

// --- glitch ----------------------------------------------------------------
function glitch(src: HTMLCanvasElement, o: OptionValues) {
  const w = src.width;
  const h = src.height;
  const rnd = seeded(Number(o.seed) || 1);
  const amt = o.amount / 100;
  const cut = createCanvas(w, h);
  const g = ctxOf(cut);
  g.drawImage(src, 0, 0);
  const slices = Math.round(4 + amt * 30);
  for (let i = 0; i < slices; i++) {
    const y = Math.floor(rnd() * h);
    const sh = Math.max(1, Math.round((0.004 + rnd() * rnd() * 0.09) * h));
    const dx = Math.round((rnd() * 2 - 1) * amt * 0.16 * w);
    g.drawImage(src, 0, y, w, sh, dx, y, w, sh);
    // wrap round so no gap is left at the edge
    g.drawImage(src, 0, y, w, sh, dx > 0 ? dx - w : dx + w, y, w, sh);
  }
  if (o.blocks) {
    for (let i = 0; i < Math.round(amt * 14); i++) {
      const bw = (0.03 + rnd() * 0.2) * w;
      const bh = (0.005 + rnd() * 0.03) * h;
      g.globalAlpha = 0.25 + rnd() * 0.4;
      g.fillStyle = ['#00f0ff', '#ff0055', '#faff00', '#ffffff'][Math.floor(rnd() * 4)];
      g.fillRect(rnd() * w - bw / 4, rnd() * h, bw, bh);
    }
    g.globalAlpha = 1;
  }
  const inp = pixels(cut);
  const s = inp.data;
  const out = new ImageData(w, h);
  const p = out.data;
  const shift = Math.round((o.rgb / 1000) * w);
  const lineH = Math.max(1, Math.round(h / 270));
  const scan = o.scan / 100;
  for (let y = 0; y < h; y++) {
    const dark = Math.floor(y / lineH) % 2 ? 1 - scan * 0.6 : 1;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const l = (y * w + clamp(x - shift, 0, w - 1)) * 4;
      const r = (y * w + clamp(x + shift, 0, w - 1)) * 4;
      p[i] = s[l] * dark;
      p[i + 1] = s[i + 1] * dark;
      p[i + 2] = s[r + 2] * dark;
      p[i + 3] = Math.max(s[i + 3], s[l + 3], s[r + 3]);
    }
  }
  return fromPixels(out);
}

// --- mosaic ----------------------------------------------------------------
function mosaic(src: HTMLCanvasElement, o: OptionValues) {
  const w = src.width;
  const h = src.height;
  const size = Math.max(2, w / o.tiles);
  const s = pixels(src).data;
  const avg = (cx: number, cy: number, r: number): string | null => {
    const x0 = Math.max(0, Math.floor(cx - r));
    const x1 = Math.min(w - 1, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r));
    const y1 = Math.min(h - 1, Math.ceil(cy + r));
    const step = Math.max(1, Math.floor(r / 6));
    let R = 0;
    let G = 0;
    let B = 0;
    let A = 0;
    let n = 0;
    for (let y = y0; y <= y1; y += step)
      for (let x = x0; x <= x1; x += step) {
        const i = (y * w + x) * 4;
        const a = s[i + 3];
        R += s[i] * a;
        G += s[i + 1] * a;
        B += s[i + 2] * a;
        A += a;
        n++;
      }
    if (!n || !A) return null;
    const j = 1 + ((rnd() - 0.5) * o.vary) / 100;
    return `rgba(${clamp((R / A) * j, 0, 255) | 0},${clamp((G / A) * j, 0, 255) | 0},${clamp((B / A) * j, 0, 255) | 0},${(A / n / 255).toFixed(3)})`;
  };
  const rnd = seeded(7);
  const out = createCanvas(w, h);
  const g = ctxOf(out);
  if (!o.clear) {
    g.fillStyle = o.grout;
    g.fillRect(0, 0, w, h);
  }
  const gap = (o.gap / 100) * size;
  const poly = (pts: Pt[], fill: string | null) => {
    if (!fill) return;
    // Pull corners towards the centre to leave a grout line.
    const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
    const cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    const rad = Math.hypot(pts[0][0] - cx, pts[0][1] - cy);
    const k = Math.max(0, 1 - gap / 2 / (rad * 0.75));
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(cx + (x - cx) * k, cy + (y - cy) * k) : g.moveTo(cx + (x - cx) * k, cy + (y - cy) * k)));
    g.closePath();
    g.fillStyle = fill;
    g.fill();
  };
  if (o.shape === 'hex') {
    const r = size / Math.sqrt(3);
    for (let row = 0, y = 0; y - r < h; row++, y += r * 1.5)
      for (let x = row % 2 ? size / 2 : 0; x - size / 2 < w; x += size)
        poly(
          Array.from({ length: 6 }, (_, i): Pt => [x + r * Math.sin((i * Math.PI) / 3), y + r * Math.cos((i * Math.PI) / 3)]),
          avg(x, y, size * 0.42),
        );
  } else if (o.shape === 'triangle') {
    const hh = (size * Math.sqrt(3)) / 2;
    for (let row = 0; row * hh < h; row++)
      for (let i = -1; (i * size) / 2 < w; i++) {
        const x = (i * size) / 2;
        const y = row * hh;
        const up = (i + row) % 2 === 0;
        poly(
          up
            ? [
                [x, y + hh],
                [x + size / 2, y],
                [x + size, y + hh],
              ]
            : [
                [x, y],
                [x + size, y],
                [x + size / 2, y + hh],
              ],
          avg(x + size / 2, y + hh * (up ? 0.66 : 0.34), size * 0.24),
        );
      }
  } else {
    for (let y = 0; y < h; y += size)
      for (let x = 0; x < w; x += size) {
        const fill = avg(x + size / 2, y + size / 2, size / 2);
        if (o.shape === 'circle') {
          if (!fill) continue;
          g.beginPath();
          g.arc(x + size / 2, y + size / 2, Math.max(0.5, (size - gap) / 2), 0, Math.PI * 2);
          g.fillStyle = fill;
          g.fill();
        } else if (fill) {
          g.fillStyle = fill;
          g.fillRect(x + gap / 2, y + gap / 2, size - gap, size - gap);
        }
      }
  }
  return out;
}

// --- kaleidoscope ----------------------------------------------------------
function kaleidoscope(full: HTMLCanvasElement, o: OptionValues) {
  const src = limited(full, 1800);
  const side = Math.min(full.width, full.height);
  const W = o.shape === 'original' ? full.width : side;
  const H = o.shape === 'original' ? full.height : side;
  // Mirrored 2x2 tile: the texture never ends, however far a wedge reaches.
  const tile = createCanvas(src.width * 2, src.height * 2);
  const t = ctxOf(tile);
  for (const [sx, sy] of [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ]) {
    t.setTransform(sx, 0, 0, sy, sx < 0 ? src.width * 2 : 0, sy < 0 ? src.height * 2 : 0);
    t.drawImage(src, 0, 0);
  }
  const out = createCanvas(W, H);
  const g = ctxOf(out);
  const n = Math.max(2, Math.round(o.segments / 2)) * 2;
  const step = (Math.PI * 2) / n;
  const R = o.shape === 'circle' ? side / 2 : Math.hypot(W, H) / 2;
  const pattern = g.createPattern(tile, 'repeat')!;
  const zoom = (side / Math.min(src.width, src.height)) * (o.zoom / 100);
  pattern.setTransform(
    new DOMMatrix()
      .rotate(o.turn)
      .scale(zoom)
      .translate(-(o.x / 100) * src.width, -(o.y / 100) * src.height),
  );
  for (let i = 0; i < n; i++) {
    g.save();
    g.translate(W / 2, H / 2);
    g.rotate(i * step + (o.spin * Math.PI) / 180);
    if (i % 2) g.scale(1, -1);
    g.beginPath();
    g.moveTo(0, 0);
    // Slight overlap hides hairline seams between wedges.
    g.arc(0, 0, R, -step / 2 - 0.002, step / 2 + 0.002);
    g.closePath();
    g.fillStyle = pattern;
    g.fill();
    g.restore();
  }
  return out;
}

// --- postage stamp ---------------------------------------------------------
function stamp(src: HTMLCanvasElement, o: OptionValues) {
  const short = Math.min(src.width, src.height);
  const border = (o.border / 100) * short;
  const W = src.width + border * 2;
  const H = src.height + border * 2;
  const shadow = o.shadow ? short * 0.03 : 0;
  const pad = Math.ceil(shadow * 2);
  const c = createCanvas(W, H);
  const g = ctxOf(c);
  g.fillStyle = o.paper;
  g.fillRect(0, 0, W, H);
  g.drawImage(src, border, border);
  if (o.line) {
    g.strokeStyle = o.ink;
    g.lineWidth = Math.max(1, short * 0.003);
    const q = border * 0.8;
    g.strokeRect(q, q, W - q * 2, H - q * 2);
  }
  const text = String(o.text ?? '').trim();
  if (text) {
    const fs = short * 0.09;
    g.font = `700 ${fs}px Georgia, "Times New Roman", serif`;
    g.textAlign = o.corner.endsWith('l') ? 'left' : 'right';
    g.textBaseline = o.corner.startsWith('t') ? 'top' : 'alphabetic';
    const m = border + short * 0.05;
    const x = o.corner.endsWith('l') ? m : W - m;
    const y = o.corner.startsWith('t') ? m : H - m;
    g.lineWidth = fs * 0.12;
    g.lineJoin = 'round';
    g.strokeStyle = o.paper;
    g.globalAlpha = 0.85;
    g.strokeText(text, x, y, W - m * 2);
    g.globalAlpha = 1;
    g.fillStyle = o.ink;
    g.fillText(text, x, y, W - m * 2);
  }
  const pitch = (o.teeth / 100) * short;
  const r = pitch * 0.3;
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = '#000';
  const nx = Math.max(3, Math.round(W / pitch));
  const ny = Math.max(3, Math.round(H / pitch));
  const hole = (x: number, y: number) => {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };
  for (let i = 0; i <= nx; i++) {
    hole((i * c.width) / nx, 0);
    hole((i * c.width) / nx, c.height);
  }
  for (let i = 1; i < ny; i++) {
    hole(0, (i * c.height) / ny);
    hole(c.width, (i * c.height) / ny);
  }
  if (!pad) return c;
  const out = createCanvas(c.width + pad * 2, c.height + pad * 2);
  const q = ctxOf(out);
  q.shadowColor = 'rgba(0,0,0,.4)';
  q.shadowBlur = shadow;
  q.shadowOffsetY = shadow * 0.35;
  q.drawImage(c, pad, pad);
  return out;
}

// --- shape crops -----------------------------------------------------------
function normalise(pts: Pt[]): Pt[] {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  const s = 1 / Math.max(x1 - x0, y1 - y0);
  return pts.map(([x, y]) => [(x - (x0 + x1) / 2) * s, (y - (y0 + y1) / 2) * s]);
}
const heartPts = () =>
  normalise(
    Array.from({ length: 240 }, (_, i): Pt => {
      const t = (i / 240) * Math.PI * 2;
      return [16 * Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))];
    }),
  );
const starPts = (n: number, inner: number, rot: number) =>
  normalise(
    Array.from({ length: n * 2 }, (_, i): Pt => {
      const a = (i * Math.PI) / n - Math.PI / 2 + (rot * Math.PI) / 180;
      const r = i % 2 ? inner : 1;
      return [r * Math.cos(a), r * Math.sin(a)];
    }),
  );
const polyPts = (n: number, rot: number) =>
  normalise(
    Array.from({ length: n }, (_, i): Pt => {
      const a = (i * 2 * Math.PI) / n - Math.PI / 2 + (rot * Math.PI) / 180;
      return [Math.cos(a), Math.sin(a)];
    }),
  );

const SHAPE_COMMON: OptionSpec[] = [
  { key: 'zoom', label: 'Photo zoom', type: 'range', min: 100, max: 400, default: 100, unit: '%' },
  { key: 'x', label: 'Move left / right', type: 'range', min: 0, max: 100, default: 50, unit: '%' },
  { key: 'y', label: 'Move up / down', type: 'range', min: 0, max: 100, default: 50, unit: '%' },
  { key: 'line', label: 'Outline', type: 'range', min: 0, max: 12, step: 0.5, default: 0, unit: '%' },
  { key: 'lineColor', label: 'Outline color', type: 'color', default: '#ffffff', showIf: (v) => v.line > 0 },
  { key: 'solid', label: 'Fill the background', type: 'checkbox', default: false },
  { key: 'bg', label: 'Background color', type: 'color', default: '#ffffff', showIf: (v) => v.solid },
];

function shapeCrop(ptsOf: (o: OptionValues) => Pt[], suffix: string, extra: OptionSpec[] = []) {
  return imageTool({
    options: [...extra, ...SHAPE_COMMON],
    previewMax: 1200,
    suffix,
    defaultFormat: 'png',
    formats: ['png', 'webp', 'jpeg'],
    process: (src, o) => {
      const S = Math.min(src.width, src.height);
      const out = createCanvas(S, S);
      const g = ctxOf(out);
      if (o.solid) {
        g.fillStyle = o.bg;
        g.fillRect(0, 0, S, S);
      }
      const lw = (o.line / 100) * S;
      const pts = ptsOf(o);
      const path = (size: number) => {
        g.beginPath();
        pts.forEach(([x, y], i) => (i ? g.lineTo(S / 2 + x * size, S / 2 + y * size) : g.moveTo(S / 2 + x * size, S / 2 + y * size)));
        g.closePath();
      };
      g.save();
      path(S - lw);
      g.clip();
      const side = S / (o.zoom / 100);
      g.imageSmoothingQuality = 'high';
      g.drawImage(src, (src.width - side) * (o.x / 100), (src.height - side) * (o.y / 100), side, side, 0, 0, S, S);
      g.restore();
      if (lw > 0) {
        path(S - lw);
        g.lineWidth = lw;
        g.lineJoin = 'round';
        g.strokeStyle = o.lineColor;
        g.stroke();
      }
      return out;
    },
  });
}

// --- auto enhance ----------------------------------------------------------
function autoEnhance(src: HTMLCanvasElement, o: OptionValues) {
  const hist = histogram(pixels(limited(src, 700)));
  if (!hist.n) return src;
  const clip = 0.004;
  const amt = o.amount / 100;
  const lo = percentile(hist.l, hist.n, clip);
  const hi = percentile(hist.l, hist.n, 1 - clip);
  const mid = percentile(hist.l, hist.n, 0.5);
  const m = clamp((mid - lo) / Math.max(1, hi - lo), 0.05, 0.95);
  // Pull the median towards a natural mid-tone, but never by more than a stop or so.
  const gamma = clamp(Math.log(m) / Math.log(0.46), 0.7, 1.7);
  const lut = (h: Uint32Array) => {
    let a = lo;
    let b = hi;
    if (o.cast) {
      a = a * 0.4 + percentile(h, hist.n, clip) * 0.6;
      b = b * 0.4 + percentile(h, hist.n, 1 - clip) * 0.6;
    }
    // A flat image (one colour) must not be stretched into noise.
    if (b - a < 24) return levelsLut(0, 1, 255);
    const t = levelsLut(a, gamma, b);
    return t.map((v, i) => i + (v - i) * amt) as unknown as Uint8ClampedArray;
  };
  let out = applyLuts(src, lut(hist.r), lut(hist.g), lut(hist.b));
  const vib = (o.vibrance / 100) * 0.8;
  const sharp = o.sharpen / 100;
  if (vib || sharp) {
    const d = pixels(out);
    const p = d.data;
    const w = src.width;
    const h = src.height;
    let detail: Float32Array | null = null;
    if (sharp) {
      const y = grayChannel(d);
      const bl = blurChannel(y, w, h, Math.max(1, Math.max(w, h) / 1600));
      detail = y;
      for (let i = 0; i < y.length; i++) detail[i] = (y[i] - bl[i]) * sharp;
    }
    for (let i = 0, j = 0; i < p.length; i += 4, j++) {
      const mx = Math.max(p[i], p[i + 1], p[i + 2]);
      const mn = Math.min(p[i], p[i + 1], p[i + 2]);
      const l = luma(p[i], p[i + 1], p[i + 2]);
      // Vibrance: muted colours get more than already vivid ones.
      const k = 1 + vib * (1 - (mx - mn) / 255);
      const add = detail ? detail[j] : 0;
      p[i] = l + (p[i] - l) * k + add;
      p[i + 1] = l + (p[i + 1] - l) * k + add;
      p[i + 2] = l + (p[i + 2] - l) * k + add;
    }
    out = fromPixels(d);
  }
  return out;
}

// --- colouring page --------------------------------------------------------
function coloringPage(full: HTMLCanvasElement, o: OptionValues) {
  const src = limited(full, 1800);
  const w = src.width;
  const h = src.height;
  const k = Math.max(w, h) / 1000;
  // A square-root scale brings out edges between dark areas, as the eye sees them.
  const tone = grayChannel(pixels(src)).map((v) => Math.sqrt(v * 255));
  const smooth = blurChannel(tone, w, h, Math.max(0.6, (0.4 + o.simplify / 22) * k));
  const wide = blurChannel(smooth, w, h, Math.max(1.4, (1 + o.thickness * 0.8) * k));
  const thr = 11 - (o.detail / 100) * 10;
  const ink = new Uint8Array(w * h);
  for (let i = 0; i < ink.length; i++) if (wide[i] - smooth[i] > thr) ink[i] = 1;
  // Drop isolated specks: they are noise, not lines a child can colour between.
  const minArea = Math.round((o.specks / 100) * 160 * k * k);
  if (minArea > 1) {
    const seen = new Uint8Array(w * h);
    for (let i = 0; i < ink.length; i++) {
      if (!ink[i] || seen[i]) continue;
      const list = [i];
      seen[i] = 1;
      for (let q = 0; q < list.length; q++) {
        const j = list[q];
        const x = j % w;
        for (let dy = -w; dy <= w; dy += w)
          for (let dx = -1; dx <= 1; dx++) {
            const n = j + dy + dx;
            if (n < 0 || n >= ink.length || Math.abs((n % w) - x) > 1) continue;
            if (ink[n] && !seen[n]) {
              seen[n] = 1;
              list.push(n);
            }
          }
      }
      if (list.length < minArea) for (const j of list) ink[j] = 0;
    }
  }
  const d = new ImageData(w, h);
  for (let i = 0; i < ink.length; i++) {
    const v = ink[i] ? clamp(110 - (wide[i] - smooth[i] - thr) * 26, 0, 110) : 255;
    d.data.set([v, v, v, 255], i * 4);
  }
  const art = fromPixels(d);
  if (o.page === 'none') return art;
  // A4 at 200 dpi with a 10 mm margin
  const land = w > h;
  const pw = land ? 2339 : 1654;
  const ph = land ? 1654 : 2339;
  const c = createCanvas(pw, ph);
  const g = ctxOf(c);
  g.fillStyle = '#fff';
  g.fillRect(0, 0, pw, ph);
  const s = Math.min((pw - 158) / w, (ph - 158) / h);
  g.imageSmoothingQuality = 'high';
  g.drawImage(art, (pw - w * s) / 2, (ph - h * s) / 2, w * s, h * s);
  return c;
}

// --- noise removal ---------------------------------------------------------
function median(src: HTMLCanvasElement, r: number) {
  const d = pixels(src);
  const s = d.data;
  const w = src.width;
  const h = src.height;
  const out = new ImageData(new Uint8ClampedArray(s), w, h);
  const half = ((2 * r + 1) ** 2) >> 1;
  const hist = new Uint16Array(256);
  for (let c = 0; c < 3; c++)
    for (let y = 0; y < h; y++) {
      hist.fill(0);
      const rows: number[] = [];
      for (let k = -r; k <= r; k++) rows.push(clamp(y + k, 0, h - 1) * w);
      for (const o of rows) for (let k = -r; k <= r; k++) hist[s[(o + clamp(k, 0, w - 1)) * 4 + c]]++;
      // Sliding histogram (Huang): keep the median and the count below it up to date.
      let med = 0;
      let below = 0;
      while (below + hist[med] <= half) below += hist[med++];
      for (let x = 0; x < w; x++) {
        out.data[(y * w + x) * 4 + c] = med;
        const x0 = Math.max(0, x - r);
        const x1 = Math.min(w - 1, x + r + 1);
        for (const o of rows) {
          const a = s[(o + x0) * 4 + c];
          const b = s[(o + x1) * 4 + c];
          hist[a]--;
          if (a < med) below--;
          hist[b]++;
          if (b < med) below++;
        }
        while (below > half) below -= hist[--med];
        while (below + hist[med] <= half) below += hist[med++];
      }
    }
  return fromPixels(out);
}

function bilateral(src: HTMLCanvasElement, r: number, strength: number) {
  const s = pixels(src).data;
  const w = src.width;
  const h = src.height;
  const out = new ImageData(new Uint8ClampedArray(s), w, h);
  const p = out.data;
  const sr = 8 + strength * 0.7;
  const range = new Float32Array(766);
  for (let i = 0; i < 766; i++) range[i] = Math.exp(-((i / 3) ** 2) / (2 * sr * sr));
  const off: { dx: number; dy: number; k: number }[] = [];
  for (let dy = -r; dy <= r; dy++)
    for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r + 1) off.push({ dx, dy, k: Math.exp(-(dx * dx + dy * dy) / (2 * (r * 0.7) ** 2)) });
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      let R = 0;
      let G = 0;
      let B = 0;
      let W = 0;
      for (const q of off) {
        const xx = x + q.dx;
        const yy = y + q.dy;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const j = (yy * w + xx) * 4;
        const k = q.k * range[Math.abs(s[j] - s[i]) + Math.abs(s[j + 1] - s[i + 1]) + Math.abs(s[j + 2] - s[i + 2])];
        R += s[j] * k;
        G += s[j + 1] * k;
        B += s[j + 2] * k;
        W += k;
      }
      p[i] = R / W;
      p[i + 1] = G / W;
      p[i + 2] = B / W;
    }
  return fromPixels(out);
}

const PERCENT_XY = (x = 50, y = 50): OptionSpec[] => [
  { key: 'x', label: 'Focus left / right', type: 'range', min: 0, max: 100, default: x, unit: '%' },
  { key: 'y', label: 'Focus up / down', type: 'range', min: 0, max: 100, default: y, unit: '%' },
];

export default {
  'image-tilt-shift': imageTool({
    options: [
      {
        key: 'shape',
        label: 'Focus area',
        type: 'segmented',
        options: [
          { value: 'band', label: 'Band' },
          { value: 'circle', label: 'Circle' },
        ],
        default: 'band',
      },
      ...PERCENT_XY(50, 58),
      { key: 'size', label: 'Sharp area size', type: 'range', min: 2, max: 70, default: 16, unit: '%' },
      { key: 'feather', label: 'Transition', type: 'range', min: 2, max: 60, default: 22, unit: '%' },
      { key: 'angle', label: 'Band angle', type: 'range', min: -90, max: 90, default: 0, unit: '°', showIf: (v) => v.shape === 'band' },
      { key: 'blur', label: 'Blur strength', type: 'range', min: 1, max: 30, default: 8 },
      { key: 'color', label: 'Color boost', type: 'range', min: 100, max: 200, default: 135, unit: '%' },
    ],
    previewMax: 1400,
    suffix: '-tilt-shift',
    process: (src, o) => tiltShift(src, o),
  }),
  'image-glitch': imageTool({
    options: [
      { key: 'amount', label: 'Glitch amount', type: 'range', min: 0, max: 100, default: 45, unit: '%' },
      { key: 'rgb', label: 'Color split', type: 'range', min: 0, max: 60, default: 12 },
      { key: 'scan', label: 'Scan lines', type: 'range', min: 0, max: 100, default: 30, unit: '%' },
      { key: 'blocks', label: 'Color blocks', type: 'checkbox', default: true },
      { key: 'seed', label: 'Variation', type: 'range', min: 1, max: 200, default: 12, hint: 'Each number gives a different, repeatable pattern.' },
    ],
    previewMax: 1400,
    suffix: '-glitch',
    process: (src, o) => glitch(src, o),
  }),
  'image-mosaic': imageTool({
    options: [
      {
        key: 'shape',
        label: 'Tile shape',
        type: 'select',
        options: [
          { value: 'square', label: 'Square' },
          { value: 'hex', label: 'Hexagon (honeycomb)' },
          { value: 'triangle', label: 'Triangle' },
          { value: 'circle', label: 'Round dots' },
        ],
        default: 'hex',
      },
      { key: 'tiles', label: 'Tiles across', type: 'range', min: 8, max: 160, default: 56 },
      { key: 'gap', label: 'Grout width', type: 'range', min: 0, max: 40, default: 8, unit: '%' },
      { key: 'clear', label: 'Transparent grout', type: 'checkbox', default: false },
      { key: 'grout', label: 'Grout color', type: 'color', default: '#f4f1ea', showIf: (v) => !v.clear },
      { key: 'vary', label: 'Tile color variation', type: 'range', min: 0, max: 40, default: 8, unit: '%' },
    ],
    previewMax: 1400,
    suffix: '-mosaic',
    process: (src, o) => mosaic(src, o),
  }),
  'kaleidoscope-image': imageTool({
    options: [
      { key: 'segments', label: 'Segments', type: 'range', min: 4, max: 32, step: 2, default: 12 },
      { key: 'zoom', label: 'Zoom', type: 'range', min: 40, max: 400, default: 120, unit: '%' },
      { key: 'x', label: 'Source left / right', type: 'range', min: 0, max: 100, default: 45, unit: '%' },
      { key: 'y', label: 'Source up / down', type: 'range', min: 0, max: 100, default: 40, unit: '%' },
      { key: 'turn', label: 'Turn the photo', type: 'range', min: 0, max: 360, default: 20, unit: '°' },
      { key: 'spin', label: 'Turn the pattern', type: 'range', min: 0, max: 180, default: 0, unit: '°' },
      {
        key: 'shape',
        label: 'Output shape',
        type: 'segmented',
        options: [
          { value: 'square', label: 'Square' },
          { value: 'circle', label: 'Circle' },
          { value: 'original', label: 'Original' },
        ],
        default: 'square',
      },
    ],
    previewMax: 1100,
    suffix: '-kaleidoscope',
    defaultFormat: 'png',
    process: (src, o) => kaleidoscope(src, o),
  }),
  'image-frame-stamp': imageTool({
    options: [
      { key: 'border', label: 'Paper border', type: 'range', min: 3, max: 25, default: 9, unit: '%' },
      { key: 'teeth', label: 'Perforation size', type: 'range', min: 3, max: 14, step: 0.5, default: 6, unit: '%' },
      { key: 'paper', label: 'Paper color', type: 'color', default: '#fbf8f0' },
      { key: 'text', label: 'Value or text', type: 'text', default: '50', placeholder: 'e.g. 50 or LOVE' },
      {
        key: 'corner',
        label: 'Text position',
        type: 'select',
        options: [
          { value: 'tl', label: 'Top left' },
          { value: 'tr', label: 'Top right' },
          { value: 'bl', label: 'Bottom left' },
          { value: 'br', label: 'Bottom right' },
        ],
        default: 'tr',
      },
      { key: 'ink', label: 'Ink color', type: 'color', default: '#7a1f2b' },
      { key: 'line', label: 'Thin inner line', type: 'checkbox', default: true },
      { key: 'shadow', label: 'Drop shadow', type: 'checkbox', default: true },
    ],
    previewMax: 1200,
    suffix: '-stamp',
    defaultFormat: 'png',
    formats: ['png', 'webp', 'jpeg'],
    process: (src, o) => stamp(src, o),
  }),
  'heart-shape-crop': shapeCrop(heartPts, '-heart'),
  'star-shape-crop': shapeCrop((o) => starPts(Math.round(o.points), o.inner / 100, o.rot), '-star', [
    { key: 'points', label: 'Points', type: 'range', min: 3, max: 16, default: 5 },
    { key: 'inner', label: 'Point depth', type: 'range', min: 20, max: 90, default: 45, unit: '%', hint: 'Lower values give sharper points.' },
    { key: 'rot', label: 'Rotation', type: 'range', min: 0, max: 180, default: 0, unit: '°' },
  ]),
  'hexagon-shape-crop': shapeCrop((o) => polyPts(Math.round(o.sides), o.rot), '-hexagon', [
    { key: 'sides', label: 'Sides', type: 'range', min: 3, max: 12, default: 6, hint: '6 is a hexagon; try 8 for an octagon.' },
    { key: 'rot', label: 'Rotation', type: 'range', min: 0, max: 90, default: 0, unit: '°', hint: '30° gives a flat-topped hexagon.' },
  ]),
  'whiteboard-cleaner': imageTool({
    options: [
      {
        key: 'mode',
        label: 'Result',
        type: 'segmented',
        options: [
          { value: 'color', label: 'Color' },
          { value: 'gray', label: 'Gray' },
          { value: 'bw', label: 'Black & white' },
        ],
        default: 'color',
      },
      { key: 'white', label: 'Background cleaning', type: 'range', min: 0, max: 100, default: 45, unit: '%', hint: 'Raise it if gray smudges remain; lower it if faint strokes vanish.' },
      { key: 'black', label: 'Ink darkness', type: 'range', min: 0, max: 100, default: 45, unit: '%' },
      { key: 'sat', label: 'Marker color boost', type: 'range', min: 100, max: 300, default: 170, unit: '%', showIf: (v) => v.mode === 'color' },
    ],
    compare: true,
    previewMax: 1400,
    suffix: '-clean',
    process: (src, o) =>
      flattenLighting(src, { mode: o.mode, white: 252 - o.white * 0.9, black: o.black * 1.3, saturation: o.sat / 100, threshold: 120 + (100 - o.white) * 0.9 }),
  }),
  'auto-enhance-image': imageTool({
    options: [
      { key: 'amount', label: 'Contrast and brightness', type: 'range', min: 0, max: 100, default: 85, unit: '%' },
      { key: 'cast', label: 'Correct color cast', type: 'checkbox', default: true, hint: 'Turn off for sunsets and other intentionally warm photos.' },
      { key: 'vibrance', label: 'Vibrance', type: 'range', min: 0, max: 100, default: 25, unit: '%' },
      { key: 'sharpen', label: 'Sharpness', type: 'range', min: 0, max: 150, default: 40, unit: '%' },
    ],
    compare: true,
    previewMax: 1400,
    suffix: '-enhanced',
    process: (src, o) => autoEnhance(src, o),
  }),
  'image-to-coloring-page': imageTool({
    options: [
      { key: 'detail', label: 'Detail', type: 'range', min: 0, max: 100, default: 65, unit: '%' },
      { key: 'thickness', label: 'Line thickness', type: 'range', min: 1, max: 8, default: 3 },
      { key: 'simplify', label: 'Smooth small texture', type: 'range', min: 0, max: 100, default: 30, unit: '%' },
      { key: 'specks', label: 'Remove specks', type: 'range', min: 0, max: 100, default: 40, unit: '%' },
      {
        key: 'page',
        label: 'Page',
        type: 'segmented',
        options: [
          { value: 'none', label: 'Image size' },
          { value: 'a4', label: 'A4 page' },
        ],
        default: 'none',
      },
    ],
    compare: true,
    previewMax: 1200,
    suffix: '-coloring-page',
    defaultFormat: 'png',
    process: (src, o) => coloringPage(src, o),
  }),
  'image-noise-remover': imageTool({
    options: [
      {
        key: 'method',
        label: 'Method',
        type: 'select',
        options: [
          { value: 'smooth', label: 'Smooth grain, keep edges (bilateral)' },
          { value: 'median', label: 'Remove specks (median)' },
          { value: 'both', label: 'Both' },
        ],
        default: 'smooth',
      },
      { key: 'strength', label: 'Strength', type: 'range', min: 5, max: 100, default: 40, unit: '%', showIf: (v) => v.method !== 'median' },
      { key: 'radius', label: 'Radius', type: 'range', min: 1, max: 4, default: 2, unit: ' px' },
      { key: 'blend', label: 'Blend with original', type: 'range', min: 0, max: 80, default: 0, unit: '%', hint: 'Bring back a little natural texture.' },
    ],
    compare: true,
    previewMax: 1200,
    suffix: '-denoised',
    describe: (_r, info) => `${info.width} × ${info.height}px · the preview is reduced, so the full-size file shows the effect best`,
    process: (src, o, info) => {
      // Keep the look of the preview close to the export: the radius is in full-size pixels.
      const r = Math.max(1, Math.round(o.radius * Math.max(0.5, scaleOf(src, info))));
      let out = src;
      if (o.method !== 'smooth') out = median(out, r);
      if (o.method !== 'median') out = bilateral(out, r, o.strength);
      if (o.blend > 0) {
        const g = ctxOf(out);
        g.globalAlpha = o.blend / 100;
        g.drawImage(src, 0, 0);
        g.globalAlpha = 1;
      }
      return out;
    },
  }),
};
