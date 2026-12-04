/**
 * Gradient model shared by gradient tools and the social image editor:
 * CSS output, canvas painting at any size (including repeating gradients and
 * OKLCH/OKLab interpolation), and a draggable color-stop editor.
 */
import { h, setChildren } from '../../lib/ui';
import { ensureStyles } from './_css';
import { parseColor, toHex, toOklab, fromOklab, toOklch, fromOklch, toHsl, fromHsl, clampRgb, mix, type RGBA } from './_color';

export interface Stop {
  color: string;
  pos: number;
}
export type GradType = 'linear' | 'radial' | 'conic';
export type GradSpace = 'srgb' | 'oklab' | 'oklch' | 'hsl';
export interface Gradient {
  type: GradType;
  angle: number;
  shape: 'circle' | 'ellipse';
  size: 'farthest-corner' | 'closest-side' | 'closest-corner' | 'farthest-side';
  cx: number;
  cy: number;
  repeating: boolean;
  space: GradSpace;
  stops: Stop[];
}

export const defaultGradient = (): Gradient => ({
  type: 'linear',
  angle: 135,
  shape: 'ellipse',
  size: 'farthest-corner',
  cx: 50,
  cy: 50,
  repeating: false,
  space: 'srgb',
  stops: [
    { color: '#6d5efc', pos: 0 },
    { color: '#ff7eb3', pos: 100 },
  ],
});

const r2 = (v: number) => String(Math.round(v * 100) / 100);
export const sortStops = (s: Stop[]) => [...s].sort((a, b) => a.pos - b.pos);

/** CSS gradient function, e.g. "linear-gradient(135deg, #6d5efc 0%, #ff7eb3 100%)". */
export function gradientCss(g: Gradient, o: { space?: boolean } = {}): string {
  const stops = sortStops(g.stops)
    .map((s) => `${s.color} ${r2(s.pos)}%`)
    .join(', ');
  const space = o.space !== false && g.space !== 'srgb' ? `in ${g.space}` : '';
  const at = `at ${r2(g.cx)}% ${r2(g.cy)}%`;
  let head = '';
  if (g.type === 'linear') head = [`${r2(g.angle)}deg`, space].filter(Boolean).join(' ');
  else if (g.type === 'radial') {
    const sz = g.size === 'farthest-corner' ? '' : g.size;
    head = [g.shape, sz, g.cx === 50 && g.cy === 50 ? '' : at, space].filter(Boolean).join(' ');
  } else head = [g.angle ? `from ${r2(g.angle)}deg` : '', g.cx === 50 && g.cy === 50 ? '' : at, space].filter(Boolean).join(' ');
  const fn = (g.repeating ? 'repeating-' : '') + g.type + '-gradient';
  return `${fn}(${head ? head + ', ' : ''}${stops})`;
}

// ---------------------------------------------------------------------------
// Interpolation helpers (for canvas, which only blends in sRGB)
// ---------------------------------------------------------------------------
function lerpHue(a: number, b: number, t: number) {
  let d = b - a;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return a + d * t;
}
export function interpolate(a: RGBA, b: RGBA, t: number, space: GradSpace): RGBA {
  const alpha = a.a + (b.a - a.a) * t;
  if (space === 'oklab') {
    const x = toOklab(a);
    const y = toOklab(b);
    return clampRgb(fromOklab(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t, alpha));
  }
  if (space === 'oklch') {
    const x = toOklch(a);
    const y = toOklch(b);
    // Powerless hue for greys: borrow the other hue.
    const hx = x[1] < 0.002 ? y[2] : x[2];
    const hy = y[1] < 0.002 ? x[2] : y[2];
    return { ...fromOklch(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, lerpHue(hx, hy, t)), a: alpha };
  }
  if (space === 'hsl') {
    const x = toHsl(a);
    const y = toHsl(b);
    const hx = x[1] < 0.5 ? y[0] : x[0];
    const hy = y[1] < 0.5 ? x[0] : y[0];
    return { ...fromHsl(lerpHue(hx, hy, t), x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t), a: alpha };
  }
  return mix(a, b, t);
}
/** Color at position p (0..100) along the stop list. */
export function colorAt(stops: Stop[], p: number, space: GradSpace = 'srgb'): RGBA {
  const s = sortStops(stops);
  if (!s.length) return { r: 0, g: 0, b: 0, a: 1 };
  const col = (x: Stop) => parseColor(x.color) ?? { r: 0, g: 0, b: 0, a: 1 };
  if (p <= s[0].pos) return col(s[0]);
  for (let i = 1; i < s.length; i++) {
    if (p <= s[i].pos) {
      const span = s[i].pos - s[i - 1].pos;
      return interpolate(col(s[i - 1]), col(s[i]), span <= 0 ? 1 : (p - s[i - 1].pos) / span, space);
    }
  }
  return col(s[s.length - 1]);
}

/** Canvas color stops (offset 0..1) with densified interpolation and repeat expansion. */
function canvasStops(g: Gradient, scale = 1, extent = 1): [number, string][] {
  const s = sortStops(g.stops);
  if (!s.length) return [[0, '#000']];
  let list: [number, RGBA][] = [];
  const col = (x: Stop) => parseColor(x.color) ?? { r: 0, g: 0, b: 0, a: 1 };
  for (let i = 0; i < s.length; i++) {
    if (i > 0 && g.space !== 'srgb') {
      const a = col(s[i - 1]);
      const b = col(s[i]);
      const n = 24;
      for (let k = 1; k < n; k++) list.push([s[i - 1].pos + ((s[i].pos - s[i - 1].pos) * k) / n, interpolate(a, b, k / n, g.space)]);
    }
    list.push([s[i].pos, col(s[i])]);
  }
  // positions as fraction of the canvas gradient length
  list = list.map(([p, c]) => [(p / 100) * scale, c]);
  if (g.repeating) {
    const first = list[0][0];
    const period = list[list.length - 1][0] - first;
    if (period > 0.002) {
      const out: [number, RGBA][] = [];
      const kStart = Math.floor((0 - first) / period) - 1;
      for (let k = kStart; first + k * period < extent; k++) for (const [p, c] of list) out.push([p + k * period, c]);
      // clip to [0, extent] with interpolated end colors
      const clipped: [number, RGBA][] = [];
      for (let i = 0; i < out.length; i++) {
        const [p, c] = out[i];
        if (p < 0) {
          const nx = out[i + 1];
          if (nx && nx[0] > 0) clipped.push([0, mix(c, nx[1], (0 - p) / Math.max(1e-6, nx[0] - p))]);
          continue;
        }
        if (p > extent) {
          const pv = out[i - 1];
          if (pv && pv[0] < extent) clipped.push([extent, mix(pv[1], c, (extent - pv[0]) / Math.max(1e-6, p - pv[0]))]);
          break;
        }
        clipped.push([p, c]);
      }
      list = clipped;
    }
  }
  return list.map(([p, c]) => [Math.min(1, Math.max(0, p / extent)), toHex(c, true)]);
}

/** Paint the gradient onto a 2D context covering x,y,w,h. */
export function paintGradient(ctx: CanvasRenderingContext2D, g: Gradient, x: number, y: number, w: number, hgt: number) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, hgt);
  ctx.clip();
  const add = (grad: CanvasGradient, stops: [number, string][]) => {
    for (const [o, c] of stops) grad.addColorStop(o, c);
  };
  if (g.type === 'linear') {
    const a = (g.angle * Math.PI) / 180;
    const dx = Math.sin(a);
    const dy = -Math.cos(a);
    const len = Math.abs(w * dx) + Math.abs(hgt * dy);
    const cx = x + w / 2;
    const cy = y + hgt / 2;
    if (g.repeating) {
      // extend the line far enough that repeats cover the whole box
      const grad = ctx.createLinearGradient(cx - (dx * len) / 2, cy - (dy * len) / 2, cx + (dx * len) / 2, cy + (dy * len) / 2);
      add(grad, canvasStops(g, 1, 1));
      ctx.fillStyle = grad;
    } else {
      const grad = ctx.createLinearGradient(cx - (dx * len) / 2, cy - (dy * len) / 2, cx + (dx * len) / 2, cy + (dy * len) / 2);
      add(grad, canvasStops(g));
      ctx.fillStyle = grad;
    }
    ctx.fillRect(x, y, w, hgt);
  } else if (g.type === 'radial') {
    const px = (g.cx / 100) * w;
    const py = (g.cy / 100) * hgt;
    const sides = [px, w - px, py, hgt - py];
    const cs = { x: Math.min(px, w - px), y: Math.min(py, hgt - py) };
    const fs = { x: Math.max(px, w - px), y: Math.max(py, hgt - py) };
    let rx: number;
    let ry: number;
    const corners = [
      [px, py],
      [w - px, py],
      [px, hgt - py],
      [w - px, hgt - py],
    ];
    const dists = corners.map(([a, b]) => Math.hypot(a, b));
    if (g.shape === 'circle') {
      let r: number;
      if (g.size === 'closest-side') r = Math.min(...sides);
      else if (g.size === 'farthest-side') r = Math.max(...sides);
      else if (g.size === 'closest-corner') r = Math.min(...dists);
      else r = Math.max(...dists);
      rx = ry = r;
    } else if (g.size === 'closest-side' || g.size === 'farthest-side') {
      const s = g.size === 'closest-side' ? cs : fs;
      rx = s.x;
      ry = s.y;
    } else {
      const s = g.size === 'closest-corner' ? cs : fs;
      const k = s.y > 0 ? s.x / s.y : 1;
      const idx = g.size === 'closest-corner' ? dists.indexOf(Math.min(...dists)) : dists.indexOf(Math.max(...dists));
      const [ddx, ddy] = corners[idx];
      ry = Math.sqrt((ddx / k) ** 2 + ddy ** 2);
      rx = k * ry;
    }
    rx = Math.max(rx, 0.5);
    ry = Math.max(ry, 0.5);
    const sy = ry / rx;
    ctx.translate(x + px, y + py);
    ctx.scale(1, sy);
    let extent = 1;
    if (g.repeating) {
      const far = Math.max(...corners.map(([a, b]) => Math.hypot(a, b / sy)));
      extent = Math.max(1, far / rx);
    }
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, rx * extent);
    add(grad, canvasStops(g, 1, extent));
    ctx.fillStyle = grad;
    ctx.fillRect(-px - 1, (-py - 1) / sy, w + 2, (hgt + 2) / sy);
  } else {
    const px = x + (g.cx / 100) * w;
    const py = y + (g.cy / 100) * hgt;
    const grad = ctx.createConicGradient(((g.angle - 90) * Math.PI) / 180, px, py);
    add(grad, canvasStops(g, 1, 1));
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, hgt);
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Stop editor
// ---------------------------------------------------------------------------
const CSS = `
.ds-gbar{position:relative;height:34px;margin:6px 10px 22px;border-radius:9px;cursor:copy;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--text) 14%,transparent)}
.ds-gbar-bg{position:absolute;inset:0;border-radius:inherit;background:var(--checker)}
.ds-gbar-fill{position:absolute;inset:0;border-radius:inherit}
.ds-gstop{position:absolute;top:100%;width:20px;height:28px;margin-left:-10px;margin-top:-10px;cursor:grab;touch-action:none;border:0;padding:0;background:none}
.ds-gstop::before{content:'';position:absolute;left:50%;top:-24px;height:26px;width:2px;margin-left:-1px;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.35)}
.ds-gstop i{position:absolute;left:0;top:4px;width:20px;height:20px;border-radius:6px;border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.3),0 2px 6px rgba(0,0,0,.25)}
.ds-gstop[aria-selected=true] i{box-shadow:0 0 0 2px var(--accent),0 2px 8px rgba(0,0,0,.3)}
.ds-gstop:focus-visible{outline:none}.ds-gstop:focus-visible i{box-shadow:var(--ring)}
`;

export function stopEditor(o: { stops: Stop[]; onChange: (stops: Stop[]) => void; onSelect?: (index: number, stop: Stop) => void }) {
  ensureStyles({ id: 'gradient', css: CSS });
  let stops = o.stops.map((s) => ({ ...s }));
  let sel = 0;
  const fill = h('div', { class: 'ds-gbar-fill' });
  const handles = h('div');
  const bar = h('div', { class: 'ds-gbar', title: 'Click to add a color stop' }, h('div', { class: 'ds-gbar-bg' }), fill, handles);
  const emit = () => o.onChange(stops.map((s) => ({ ...s })));
  function render() {
    fill.style.background = `linear-gradient(90deg, ${sortStops(stops)
      .map((s) => `${s.color} ${s.pos}%`)
      .join(', ')})`;
    setChildren(
      handles,
      stops.map((s, i) => {
        const b = h('button', {
          type: 'button',
          class: 'ds-gstop',
          'aria-selected': String(i === sel),
          'aria-label': `Color stop ${i + 1}: ${s.color} at ${Math.round(s.pos)}%`,
          title: `${s.color} · ${Math.round(s.pos)}% — drag to move, Delete to remove`,
          style: { left: s.pos + '%' },
        });
        b.append(h('i', { style: { background: s.color } }));
        b.addEventListener('pointerdown', (e) => {
          e.stopPropagation();
          e.preventDefault();
          select(i);
          b.setPointerCapture(e.pointerId);
          const rect = bar.getBoundingClientRect();
          const move = (ev: PointerEvent) => {
            stops[i].pos = Math.round(Math.min(100, Math.max(0, ((ev.clientX - rect.left) / rect.width) * 100)) * 10) / 10;
            b.style.left = stops[i].pos + '%';
            fill.style.background = `linear-gradient(90deg, ${sortStops(stops)
              .map((x) => `${x.color} ${x.pos}%`)
              .join(', ')})`;
            emit();
            o.onSelect?.(sel, stops[sel]);
          };
          const up = () => {
            b.removeEventListener('pointermove', move);
            b.removeEventListener('pointerup', up);
            render();
            (handles.children[sel] as HTMLElement | undefined)?.focus();
          };
          b.addEventListener('pointermove', move);
          b.addEventListener('pointerup', up);
        });
        b.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault();
            stops[i].pos = Math.min(100, Math.max(0, stops[i].pos + (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 10 : 1)));
            render();
            emit();
            o.onSelect?.(sel, stops[sel]);
            (handles.children[i] as HTMLElement).focus();
          } else if (e.key === 'Delete' || e.key === 'Backspace') {
            e.preventDefault();
            remove(i);
          }
        });
        return b;
      }),
    );
  }
  function select(i: number) {
    sel = i;
    [...handles.children].forEach((c, j) => c.setAttribute('aria-selected', String(j === i)));
    o.onSelect?.(i, stops[i]);
  }
  function remove(i: number) {
    if (stops.length <= 2) return;
    stops.splice(i, 1);
    sel = Math.min(sel, stops.length - 1);
    render();
    emit();
    o.onSelect?.(sel, stops[sel]);
  }
  bar.addEventListener('pointerdown', (e) => {
    if (e.target !== bar && !(e.target as HTMLElement).classList.contains('ds-gbar-fill')) return;
    const rect = bar.getBoundingClientRect();
    const pos = Math.round(((e.clientX - rect.left) / rect.width) * 1000) / 10;
    const c = colorAt(stops, pos);
    stops.push({ color: toHex(c), pos });
    sel = stops.length - 1;
    render();
    emit();
    o.onSelect?.(sel, stops[sel]);
  });
  render();
  return {
    el: bar,
    get stops() {
      return stops;
    },
    get selected() {
      return sel;
    },
    set(next: Stop[], keepSel = false) {
      stops = next.map((s) => ({ ...s }));
      if (!keepSel) sel = 0;
      sel = Math.min(sel, stops.length - 1);
      render();
      o.onSelect?.(sel, stops[sel]);
    },
    update(i: number, patch: Partial<Stop>) {
      Object.assign(stops[i], patch);
      render();
      emit();
    },
    remove: () => remove(sel),
    select,
  };
}

export const GRADIENT_PRESETS: { name: string; g: Partial<Gradient> }[] = [
  { name: 'Violet dream', g: { type: 'linear', angle: 135, stops: [{ color: '#6d5efc', pos: 0 }, { color: '#ff7eb3', pos: 100 }] } },
  { name: 'Sunset', g: { type: 'linear', angle: 120, stops: [{ color: '#ff512f', pos: 0 }, { color: '#f09819', pos: 50 }, { color: '#ffd194', pos: 100 }] } },
  { name: 'Ocean', g: { type: 'linear', angle: 160, stops: [{ color: '#2193b0', pos: 0 }, { color: '#6dd5ed', pos: 100 }] } },
  { name: 'Emerald', g: { type: 'linear', angle: 135, stops: [{ color: '#11998e', pos: 0 }, { color: '#38ef7d', pos: 100 }] } },
  { name: 'Night sky', g: { type: 'linear', angle: 180, stops: [{ color: '#0f2027', pos: 0 }, { color: '#203a43', pos: 50 }, { color: '#2c5364', pos: 100 }] } },
  { name: 'Peach', g: { type: 'linear', angle: 90, stops: [{ color: '#ffecd2', pos: 0 }, { color: '#fcb69f', pos: 100 }] } },
  { name: 'Aurora', g: { type: 'linear', angle: 115, space: 'oklch', stops: [{ color: '#00c9ff', pos: 0 }, { color: '#92fe9d', pos: 100 }] } },
  { name: 'Cotton candy', g: { type: 'linear', angle: 45, stops: [{ color: '#a1c4fd', pos: 0 }, { color: '#c2e9fb', pos: 50 }, { color: '#fbc2eb', pos: 100 }] } },
  { name: 'Fire', g: { type: 'linear', angle: 0, space: 'oklch', stops: [{ color: '#f12711', pos: 0 }, { color: '#f5af19', pos: 100 }] } },
  { name: 'Spotlight', g: { type: 'radial', shape: 'circle', cx: 50, cy: 30, stops: [{ color: '#fdfbfb', pos: 0 }, { color: '#9aa5b1', pos: 60 }, { color: '#2d3748', pos: 100 }] } },
  { name: 'Glow', g: { type: 'radial', shape: 'ellipse', stops: [{ color: '#ffd86f', pos: 0 }, { color: '#fc6262', pos: 55 }, { color: '#3a1c71', pos: 100 }] } },
  { name: 'Rainbow wheel', g: { type: 'conic', angle: 0, space: 'oklch', stops: [{ color: '#ff3d3d', pos: 0 }, { color: '#ffd23d', pos: 20 }, { color: '#3dff8b', pos: 40 }, { color: '#3db5ff', pos: 60 }, { color: '#b23dff', pos: 80 }, { color: '#ff3d3d', pos: 100 }] } },
  { name: 'Pie', g: { type: 'conic', angle: 45, stops: [{ color: '#6d5efc', pos: 0 }, { color: '#6d5efc', pos: 25 }, { color: '#22d3ee', pos: 25 }, { color: '#22d3ee', pos: 60 }, { color: '#f472b6', pos: 60 }, { color: '#f472b6', pos: 100 }] } },
  { name: 'Stripes', g: { type: 'linear', angle: 45, repeating: true, stops: [{ color: '#fde047', pos: 0 }, { color: '#fde047', pos: 5 }, { color: '#1f2937', pos: 5 }, { color: '#1f2937', pos: 10 }] } },
  { name: 'Mono slate', g: { type: 'linear', angle: 180, stops: [{ color: '#e2e8f0', pos: 0 }, { color: '#64748b', pos: 100 }] } },
  { name: 'Lime fizz', g: { type: 'linear', angle: 135, space: 'oklab', stops: [{ color: '#d4fc79', pos: 0 }, { color: '#96e6a1', pos: 100 }] } },
];
