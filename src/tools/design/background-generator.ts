import { withFilter } from '../../lib/ui';
import { canvasGenerator } from './_canvas-gen';
import { rng } from './_css';
import { parseColor, toHex, mixOklab, randomColor, rotateHue, toOklch, fromOklch, type RGBA } from './_color';
import { paintGradient, defaultGradient } from './_gradient';

const col = (s: string): RGBA => parseColor(s) ?? { r: 0, g: 0, b: 0, a: 1 };
function palette(v: Record<string, any>): string[] {
  return [v.c1, v.c2, v.c3, v.c4].slice(0, v.colors);
}
/** Color along the palette (t in 0..1), blended in OKLab. */
function along(pal: string[], t: number): RGBA {
  if (pal.length === 1) return col(pal[0]);
  const x = Math.min(0.9999, Math.max(0, t)) * (pal.length - 1);
  const i = Math.floor(x);
  return mixOklab(col(pal[i]), col(pal[i + 1]), x - i);
}

function grain(g: CanvasRenderingContext2D, w: number, hh: number, amount: number, seed: number) {
  if (!amount) return;
  const img = g.getImageData(0, 0, w, hh);
  const d = img.data;
  const r = rng(seed * 7 + 1);
  const a = amount * 0.6;
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * a;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
}

export default canvasGenerator({
  filename: 'background',
  options: [
    {
      key: 'style',
      label: 'Style',
      type: 'select',
      options: [
        { value: 'blobs', label: 'Soft blobs' },
        { value: 'gradient', label: 'Gradient' },
        { value: 'waves', label: 'Layered waves' },
        { value: 'circles', label: 'Circles' },
        { value: 'lowpoly', label: 'Low poly' },
        { value: 'stripes', label: 'Diagonal bands' },
      ],
      default: 'blobs',
    },
    { key: 'colors', label: 'Number of colors', type: 'range', min: 2, max: 4, default: 3 },
    { key: 'c1', label: 'Color 1', type: 'color', default: '#1e1b4b' },
    { key: 'c2', label: 'Color 2', type: 'color', default: '#6d5efc' },
    { key: 'c3', label: 'Color 3', type: 'color', default: '#ff7eb3', showIf: (v) => v.colors >= 3 },
    { key: 'c4', label: 'Color 4', type: 'color', default: '#ffd166', showIf: (v) => v.colors >= 4 },
    { key: 'seed', label: 'Variation', type: 'range', min: 1, max: 500, default: 7, format: (x) => `#${x}` },
    { key: 'angle', label: 'Angle', type: 'range', min: 0, max: 360, default: 135, unit: '°', showIf: (v) => v.style === 'gradient' || v.style === 'stripes' },
    { key: 'count', label: 'Amount', type: 'range', min: 2, max: 40, default: 8, showIf: (v) => v.style !== 'gradient' },
    { key: 'softness', label: 'Softness', type: 'range', min: 0, max: 100, default: 70, unit: '%', showIf: (v) => v.style === 'blobs' || v.style === 'circles' },
    { key: 'grain', label: 'Grain', type: 'range', min: 0, max: 60, default: 12 },
    { key: 'vignette', label: 'Vignette', type: 'range', min: 0, max: 100, default: 0, unit: '%' },
  ],
  presets: [
    { name: 'Midnight', values: { style: 'blobs', colors: 3, c1: '#0b1020', c2: '#6d5efc', c3: '#22d3ee', seed: 12, count: 7, grain: 14 }, swatch: 'linear-gradient(135deg,#0b1020,#6d5efc,#22d3ee)' },
    { name: 'Peach', values: { style: 'blobs', colors: 3, c1: '#fff1e6', c2: '#ffb4a2', c3: '#e5989b', seed: 3, count: 6, grain: 8 }, swatch: 'linear-gradient(135deg,#fff1e6,#ffb4a2,#e5989b)' },
    { name: 'Ocean waves', values: { style: 'waves', colors: 3, c1: '#caf0f8', c2: '#0096c7', c3: '#03045e', count: 6, grain: 0 }, swatch: 'linear-gradient(180deg,#caf0f8,#0096c7,#03045e)' },
    { name: 'Sunset waves', values: { style: 'waves', colors: 4, c1: '#ffd166', c2: '#f78c6b', c3: '#ef476f', c4: '#3d1a5b', count: 5, grain: 6 }, swatch: 'linear-gradient(180deg,#ffd166,#ef476f,#3d1a5b)' },
    { name: 'Crystal', values: { style: 'lowpoly', colors: 3, c1: '#4c1d95', c2: '#7c3aed', c3: '#f0abfc', count: 14, grain: 0 }, swatch: 'linear-gradient(135deg,#4c1d95,#7c3aed,#f0abfc)' },
    { name: 'Bubbles', values: { style: 'circles', colors: 3, c1: '#0f172a', c2: '#38bdf8', c3: '#a78bfa', count: 18, softness: 20 }, swatch: 'radial-gradient(#38bdf8,#0f172a)' },
    { name: 'Retro bands', values: { style: 'stripes', colors: 4, c1: '#264653', c2: '#2a9d8f', c3: '#e9c46a', c4: '#e76f51', count: 8, angle: 120, grain: 10 }, swatch: 'linear-gradient(120deg,#264653,#2a9d8f,#e9c46a,#e76f51)' },
  ],
  random: (v) => {
    const base = randomColor();
    const [L, C, hh] = toOklch(base);
    const n = v.colors as number;
    const cs = Array.from({ length: 4 }, (_, i) => toHex(i === 0 ? fromOklch(Math.max(0.18, L - 0.4), C * 0.6, hh) : rotateHue(fromOklch(Math.min(0.92, L + (i - 1) * 0.08), C, hh), i * (Math.random() < 0.5 ? 40 : 120))));
    return { c1: cs[0], c2: cs[1], c3: cs[2], c4: cs[3], seed: 1 + Math.floor(Math.random() * 499), colors: n };
  },
  draw: (g, w, hh, v, u) => {
    const pal = palette(v);
    const r = rng(v.seed);
    const minSide = Math.min(w, hh);
    switch (v.style) {
      case 'gradient': {
        const gr = defaultGradient();
        gr.angle = v.angle;
        gr.space = 'oklab';
        gr.stops = pal.map((c, i) => ({ color: c, pos: (i / (pal.length - 1)) * 100 }));
        paintGradient(g, gr, 0, 0, w, hh);
        break;
      }
      case 'blobs': {
        g.fillStyle = pal[0];
        g.fillRect(0, 0, w, hh);
        const blur = (v.softness / 100) * minSide * 0.12;
        for (let i = 0; i < v.count; i++) {
          const c = pal[1 + (i % (pal.length - 1))];
          const x = r() * w;
          const y = r() * hh;
          const rad = minSide * (0.15 + r() * 0.35);
          const grd = g.createRadialGradient(x, y, 0, x, y, rad);
          const cc = col(c);
          grd.addColorStop(0, toHex({ ...cc, a: 0.95 }, true));
          grd.addColorStop(1, toHex({ ...cc, a: 0 }, true));
          const [rx, ry, turn] = [rad * (0.8 + r() * 0.5), rad * (0.8 + r() * 0.5), r() * Math.PI];
          withFilter(g, blur > 0.5 ? `blur(${blur}px)` : 'none', (t) => {
            t.fillStyle = grd;
            t.beginPath();
            t.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
            t.fill();
          });
        }
        break;
      }
      case 'waves': {
        g.fillStyle = pal[0];
        g.fillRect(0, 0, w, hh);
        const layers = Math.max(2, Math.min(12, v.count));
        for (let i = 0; i < layers; i++) {
          const t = (i + 1) / layers;
          const base = hh * (0.25 + 0.7 * t);
          const amp = hh * (0.04 + r() * 0.06);
          const freq = (1 + r() * 2) * Math.PI * 2;
          const phase = r() * Math.PI * 2;
          g.fillStyle = toHex(along(pal, t));
          g.beginPath();
          g.moveTo(0, hh);
          for (let x = 0; x <= w; x += Math.max(2, w / 200)) g.lineTo(x, base + Math.sin((x / w) * freq + phase) * amp + Math.sin((x / w) * freq * 2.3 + phase) * amp * 0.35);
          g.lineTo(w, hh);
          g.closePath();
          g.fill();
        }
        break;
      }
      case 'circles': {
        g.fillStyle = pal[0];
        g.fillRect(0, 0, w, hh);
        const blur = (v.softness / 100) * minSide * 0.04;
        for (let i = 0; i < v.count; i++) {
          const soft = blur > 0.5 && r() < 0.6 ? `blur(${blur * r()}px)` : 'none';
          const c = col(pal[1 + (i % (pal.length - 1))]);
          const fill = toHex({ ...c, a: 0.35 + r() * 0.5 }, true);
          const [x, y, rad] = [r() * w, r() * hh, minSide * (0.03 + r() * 0.22)];
          withFilter(g, soft, (t) => {
            t.fillStyle = fill;
            t.beginPath();
            t.arc(x, y, rad, 0, Math.PI * 2);
            t.fill();
          });
        }
        break;
      }
      case 'lowpoly': {
        const cols = Math.max(3, Math.round(v.count * (w / minSide)));
        const rows = Math.max(3, Math.round(v.count * (hh / minSide)));
        const cw = w / cols;
        const ch = hh / rows;
        const pts: [number, number][][] = [];
        for (let y = 0; y <= rows; y++) {
          pts.push([]);
          for (let x = 0; x <= cols; x++) {
            const jx = x === 0 || x === cols ? 0 : (r() - 0.5) * cw * 0.8;
            const jy = y === 0 || y === rows ? 0 : (r() - 0.5) * ch * 0.8;
            pts[y].push([x * cw + jx, y * ch + jy]);
          }
        }
        const a = (v.angle ?? 135) * (Math.PI / 180);
        const tri = (p: [number, number][]) => {
          const cx = (p[0][0] + p[1][0] + p[2][0]) / 3;
          const cy = (p[0][1] + p[1][1] + p[2][1]) / 3;
          const t = ((cx / w - 0.5) * Math.sin(a) - (cy / hh - 0.5) * Math.cos(a) + 0.5 + (r() - 0.5) * 0.12) * 1;
          g.fillStyle = g.strokeStyle = toHex(along(pal, t));
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(p[0][0], p[0][1]);
          g.lineTo(p[1][0], p[1][1]);
          g.lineTo(p[2][0], p[2][1]);
          g.closePath();
          g.fill();
          g.stroke();
        };
        for (let y = 0; y < rows; y++)
          for (let x = 0; x < cols; x++) {
            const p00 = pts[y][x];
            const p10 = pts[y][x + 1];
            const p01 = pts[y + 1][x];
            const p11 = pts[y + 1][x + 1];
            if ((x + y) % 2) {
              tri([p00, p10, p11]);
              tri([p00, p11, p01]);
            } else {
              tri([p00, p10, p01]);
              tri([p10, p11, p01]);
            }
          }
        break;
      }
      case 'stripes': {
        const a = (v.angle * Math.PI) / 180;
        const diag = Math.hypot(w, hh);
        g.save();
        g.translate(w / 2, hh / 2);
        g.rotate(a);
        const n = Math.max(2, v.count);
        const bw = diag / n;
        for (let i = 0; i < n; i++) {
          g.fillStyle = toHex(col(pal[i % pal.length]));
          g.fillRect(-diag / 2 + i * bw, -diag / 2, bw + 1, diag);
        }
        g.restore();
        break;
      }
    }
    if (v.vignette > 0) {
      const grd = g.createRadialGradient(w / 2, hh / 2, minSide * 0.25, w / 2, hh / 2, Math.hypot(w, hh) / 2);
      grd.addColorStop(0, 'rgba(0,0,0,0)');
      grd.addColorStop(1, `rgba(0,0,0,${(v.vignette / 100) * 0.75})`);
      g.fillStyle = grd;
      g.fillRect(0, 0, w, hh);
    }
    grain(g, w, hh, v.grain, v.seed);
    void u;
  },
});
