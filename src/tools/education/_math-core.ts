/** Shared helpers for the math pack: number formatting, exact fractions, SVG, step lists and an interactive plot. */
import { calcTool as baseCalcTool, type CalcToolConfig } from '../../lib/factories';
import type { ToolMount } from '../types';
import { h, button, row, col, downloadBlob, downloadText, type Child } from '../../lib/ui';

// ---------------------------------------------------------------- formatting
const SUP: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻', '+': '⁺', n: 'ⁿ',
};
const SUB = '₀₁₂₃₄₅₆₇₈₉';
export const sup = (v: number | string) => String(v).replace(/[0-9+n-]/g, (c) => SUP[c]);
export const sub = (v: number | string) => String(v).replace(/[0-9]/g, (c) => SUB[Number(c)]);

/** Readable number with up to `sig` significant digits. */
export function num(x: number, sig = 10): string {
  if (Number.isNaN(x)) return 'undefined';
  if (!Number.isFinite(x)) return x > 0 ? '∞' : '−∞';
  if (x === 0) return '0';
  const a = Math.abs(x);
  if (a >= 1e15 || a < 1e-6) {
    const [m, e] = x.toExponential(Math.min(sig, 8) - 1).split('e');
    return `${minus(String(Number(m)))} × 10${sup(String(Number(e)))}`;
  }
  const r = Number(x.toPrecision(sig));
  return minus(r.toLocaleString('en-US', { maximumFractionDigits: 12 }));
}
export const minus = (s: string) => s.replace(/-/g, '−');
/** Remove floating point dust around zero. */
export const clean = (x: number, eps = 1e-12) => (Math.abs(x) < eps ? 0 : Number(x.toPrecision(14)));

const plainMinus = (c: string | number) => (typeof c === 'string' && /^−[\d,]*\.?\d+$/.test(c) ? c.replace('−', '-') : c);
/** calcTool whose table numbers use a plain "-", so that a spreadsheet reads the CSV download as numbers. */
export function calcTool(cfg: CalcToolConfig): ToolMount {
  return baseCalcTool({
    ...cfg,
    compute: async (v) => {
      const r = await cfg.compute(v);
      return r.table ? { ...r, table: { ...r.table, rows: r.table.rows.map((q) => q.map(plainMinus)) } } : r;
    },
  });
}

export function need(v: number, label: string, o: { min?: number; max?: number; int?: boolean; positive?: boolean } = {}): number {
  if (!Number.isFinite(v)) throw new Error(`Enter a number for ${label}.`);
  if (o.int && !Number.isInteger(v)) throw new Error(`${cap(label)} must be a whole number.`);
  if (o.positive && v <= 0) throw new Error(`${cap(label)} must be greater than 0.`);
  if (o.min !== undefined && v < o.min) throw new Error(`${cap(label)} must be at least ${o.min}.`);
  if (o.max !== undefined && v > o.max) throw new Error(`${cap(label)} must be at most ${o.max}.`);
  return v;
}
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Parse a list of numbers separated by commas, spaces, semicolons or new lines. */
export function numberList(s: string, label = 'the list'): number[] {
  const parts = s.trim().split(/[\s,;]+/).filter(Boolean);
  return parts.map((p) => {
    const v = Number(p.replace(/−/g, '-'));
    if (!Number.isFinite(v)) throw new Error(`"${p}" in ${label} is not a number.`);
    return v;
  });
}

// ---------------------------------------------------------------- integers
export const babs = (a: bigint) => (a < 0n ? -a : a);
export function bgcd(a: bigint, b: bigint): bigint {
  a = babs(a);
  b = babs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}
export function parseBig(s: string, label = 'the number'): bigint {
  const t = String(s).trim().replace(/[,_\s]/g, '').replace(/−/g, '-');
  if (!/^[-+]?\d+$/.test(t)) throw new Error(`Enter a whole number for ${label}.`);
  if (t.length > 400) throw new Error(`${cap(label)} is too long (400 digits at most).`);
  return BigInt(t.replace(/^\+/, ''));
}
/** Prime factorisation by trial division (n up to 10^12). */
export function factorize(n: number): number[] {
  const out: number[] = [];
  let m = n;
  for (let p = 2; p * p <= m; p += p === 2 ? 1 : 2) {
    while (m % p === 0) {
      out.push(p);
      m /= p;
    }
  }
  if (m > 1) out.push(m);
  return out;
}
export function countFactors(fs: number[]): [number, number][] {
  const m = new Map<number, number>();
  fs.forEach((f) => m.set(f, (m.get(f) ?? 0) + 1));
  return [...m];
}
export const factorText = (fs: number[]) =>
  countFactors(fs).map(([p, k]) => (k > 1 ? `${p}${sup(k)}` : `${p}`)).join(' × ') || '1';
export const group = (s: string) => {
  const m = /^([-−]?)(\d+)(.*)$/.exec(s);
  return m ? m[1].replace('-', '−') + m[2].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + m[3] : s;
};

// ---------------------------------------------------------------- exact fractions
export class Frac {
  readonly n: bigint;
  readonly d: bigint;
  constructor(n: bigint | number, d: bigint | number = 1n) {
    let a = BigInt(n);
    let b = BigInt(d);
    if (b === 0n) throw new Error('Division by zero.');
    if (b < 0n) {
      a = -a;
      b = -b;
    }
    const g = bgcd(a, b) || 1n;
    this.n = a / g;
    this.d = b / g;
  }
  static zero = new Frac(0n);
  static one = new Frac(1n);
  /** "3", "-1/2", "0.25", "1.5e3", "1.5/2" */
  static parse(src: string, label = 'the value'): Frac {
    const s = String(src).trim().replace(/[−–]/g, '-').replace(/\s+/g, '').replace(/,/g, '');
    if (!s) throw new Error(`Enter a number for ${label}.`);
    const parts = s.split('/');
    if (parts.length > 2) throw new Error(`"${src}" is not a number.`);
    const one = (t: string) => {
      const m = /^([-+]?)(\d*)(?:\.(\d*))?(?:[eE]([-+]?\d{1,3}))?$/.exec(t);
      if (!m || (!m[2] && !m[3])) throw new Error(`"${src}" is not a number. Use values like 3, -1/2 or 0.75.`);
      const dec = m[3] ?? '';
      let v = new Frac(BigInt((m[2] || '0') + dec), 10n ** BigInt(dec.length));
      const e = Number(m[4] ?? 0);
      if (e > 0) v = v.mul(new Frac(10n ** BigInt(e)));
      if (e < 0) v = v.div(new Frac(10n ** BigInt(-e)));
      return m[1] === '-' ? v.neg() : v;
    };
    const a = one(parts[0]);
    return parts.length === 2 ? a.div(one(parts[1])) : a;
  }
  static of(x: number): Frac {
    if (Number.isInteger(x)) return new Frac(BigInt(x));
    return Frac.parse(String(x));
  }
  add(o: Frac) { return new Frac(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o: Frac) { return new Frac(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o: Frac) { return new Frac(this.n * o.n, this.d * o.d); }
  div(o: Frac) {
    if (o.n === 0n) throw new Error('Division by zero.');
    return new Frac(this.n * o.d, this.d * o.n);
  }
  neg() { return new Frac(-this.n, this.d); }
  abs() { return this.n < 0n ? this.neg() : this; }
  pow(e: number): Frac {
    if (e < 0) return Frac.one.div(this.pow(-e));
    return new Frac(this.n ** BigInt(e), this.d ** BigInt(e));
  }
  cmp(o: Frac) {
    const v = this.n * o.d - o.n * this.d;
    return v < 0n ? -1 : v > 0n ? 1 : 0;
  }
  eq(o: Frac) { return this.n === o.n && this.d === o.d; }
  get isZero() { return this.n === 0n; }
  get isInt() { return this.d === 1n; }
  get isOne() { return this.n === 1n && this.d === 1n; }
  get sign() { return this.n < 0n ? -1 : this.n > 0n ? 1 : 0; }
  toNumber(): number {
    const a = Number(this.n);
    const b = Number(this.d);
    if (Number.isFinite(a) && Number.isFinite(b)) return a / b;
    const shift = BigInt(Math.max(0, Math.max(this.n.toString().length, this.d.toString().length) - 300));
    return Number(this.n / 10n ** shift) / Number(this.d / 10n ** shift);
  }
  toString() { return minus(this.d === 1n ? `${this.n}` : `${this.n}/${this.d}`); }
  /** Exact decimal when it terminates within `places`, otherwise a rounded decimal. */
  toDecimal(places = 10): string {
    const neg = this.n < 0n;
    const scale = 10n ** BigInt(places);
    const a = babs(this.n) * scale;
    let q = a / this.d;
    if ((a % this.d) * 2n >= this.d) q += 1n;
    const s = q.toString().padStart(places + 1, '0');
    const int = s.slice(0, s.length - places);
    const dec = places ? s.slice(s.length - places).replace(/0+$/, '') : '';
    return (neg && q !== 0n ? '−' : '') + int + (dec ? '.' + dec : '');
  }
}
/** "3/4 (0.75)" or "5" */
export const fracText = (f: Frac) => (f.isInt ? f.toString() : `${f} (${num(f.toNumber(), 8)})`);

// ---------------------------------------------------------------- SVG + steps
export function svg(tag: string, attrs: Record<string, string | number | undefined> = {}, ...kids: (Node | string | null)[]): SVGElement {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined) el.setAttribute(k, String(v));
  for (const k of kids) if (k !== null) el.append(k);
  return el;
}
export function svgRoot(w: number, hgt: number, label: string, ...kids: (Node | null)[]): SVGSVGElement {
  return svg(
    'svg',
    { viewBox: `0 0 ${w} ${hgt}`, role: 'img', 'aria-label': label, style: `width:100%;max-width:${w}px;height:auto;display:block;margin:0 auto`, 'font-family': 'system-ui, sans-serif' },
    ...kids,
  ) as SVGSVGElement;
}
export const text = (x: number, y: number, s: string, a: Record<string, string | number> = {}) =>
  svg('text', { x, y, 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'font-size': 14, fill: 'var(--text)', ...a }, s);

/** Serialise an SVG with the current theme's CSS variables resolved. */
export function svgSource(el: SVGSVGElement): string {
  const css = getComputedStyle(document.documentElement);
  const c = el.cloneNode(true) as SVGSVGElement;
  c.removeAttribute('style');
  c.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const vb = (el.getAttribute('viewBox') ?? '0 0 600 400').split(' ');
  c.setAttribute('width', vb[2]);
  c.setAttribute('height', vb[3]);
  c.prepend(svg('rect', { x: vb[0], y: vb[1], width: vb[2], height: vb[3], fill: css.getPropertyValue('--surface').trim() || '#fff' }));
  return new XMLSerializer().serializeToString(c).replace(/var\((--[\w-]+)\)/g, (_, v) => css.getPropertyValue(v).trim() || '#888');
}
export async function svgToPng(el: SVGSVGElement, scale = 2): Promise<Blob> {
  const src = svgSource(el);
  const vb = (el.getAttribute('viewBox') ?? '0 0 600 400').split(' ').map(Number);
  const img = new Image();
  const url = URL.createObjectURL(new Blob([src], { type: 'image/svg+xml' }));
  try {
    img.src = url;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = Math.round(vb[2] * scale);
    c.height = Math.round(vb[3] * scale);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Could not create the image.'))), 'image/png'));
  } finally {
    URL.revokeObjectURL(url);
  }
}
export function svgButtons(get: () => SVGSVGElement | null, name: string): HTMLElement {
  return row(
    button('PNG', { icon: 'download', size: 'sm', onClick: async () => { const s = get(); if (s) downloadBlob(await svgToPng(s), `${name}.png`); } }),
    button('SVG', { icon: 'download', size: 'sm', onClick: () => { const s = get(); if (s) downloadText(svgSource(s), `${name}.svg`, 'image/svg+xml'); } }),
  );
}

export type Step = [title: string, ...body: Child[]];
/** Numbered "how it was worked out" list. String bodies render in the mono font. */
export function steps(list: Step[], title = 'Step by step'): HTMLElement {
  return h(
    'div',
    { class: 'tk-col', style: 'gap:10px' },
    title ? h('strong', { style: 'font-size:14px' }, title) : null,
    h(
      'ol',
      { style: 'list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:12px' },
      list.map(([t, ...body], i) =>
        h(
          'li',
          { style: 'display:flex;gap:12px;align-items:flex-start' },
          h('span', { style: 'flex:none;width:24px;height:24px;border-radius:50%;background:var(--accent-soft);color:var(--accent);font-size:12px;font-weight:600;display:grid;place-items:center' }, String(i + 1)),
          h(
            'div',
            { style: 'min-width:0;flex:1;display:flex;flex-direction:column;gap:4px' },
            h('div', { style: 'color:var(--text-2);font-size:14px' }, t),
            body.map((b) => (typeof b === 'string' ? mathLine(b) : b)),
          ),
        ),
      ),
    ),
  );
}
export const mathLine = (s: string) =>
  h('div', { style: 'font-family:var(--mono);font-size:14px;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.6' }, s);
export const pre = (s: string, size = 16) =>
  h('pre', { style: `font-family:var(--mono);font-size:${size}px;line-height:1.45;margin:0;padding:16px;overflow:auto;background:var(--surface-2);border:1px solid var(--border);border-radius:var(--radius-sm);color:var(--text)` }, s);
export const wrap = (...c: Child[]) => col(...c);

// ---------------------------------------------------------------- bar chart
export function barChart(bars: { label: string; value: number; on?: boolean }[], label: string): SVGSVGElement {
  const W = 640, H = 260, L = 46, B = 30, T = 10;
  const max = Math.max(...bars.map((b) => b.value), 1e-300);
  const bw = (W - L - 8) / bars.length;
  const every = Math.ceil(bars.length / 16);
  return svgRoot(
    W, H, label,
    ...[0, 0.5, 1].flatMap((f) => {
      const y = T + (H - T - B) * (1 - f);
      return [
        svg('line', { x1: L, x2: W - 8, y1: y, y2: y, stroke: 'var(--border)' }),
        text(L - 6, y, num(max * f, 3), { 'text-anchor': 'end', 'font-size': 11, fill: 'var(--text-3)' }),
      ];
    }),
    ...bars.flatMap((b, i) => {
      const hh = ((H - T - B) * b.value) / max;
      const r = svg('rect', { x: L + i * bw + Math.min(1.5, bw * 0.1), y: H - B - hh, width: Math.max(0.5, bw - Math.min(3, bw * 0.2)), height: hh, rx: Math.min(3, bw / 5), fill: b.on === false ? 'var(--border-strong)' : 'var(--accent)' }, svg('title', {}, `${b.label}: ${num(b.value, 6)}`));
      return i % every === 0 ? [r, text(L + (i + 0.5) * bw, H - B + 14, b.label, { 'font-size': 11, fill: 'var(--text-3)' })] : [r];
    }),
  );
}

// ---------------------------------------------------------------- interactive plot
export const PLOT_COLORS = ['#6d5efc', '#e5484d', '#0d9f6e', '#e08700', '#0091c7', '#c026a8', '#7a8b00', '#8d5a3b'];
export interface Curve {
  fn: (x: number) => number;
  color?: string;
  dash?: number[];
  width?: number;
  /** Shade between the curve and the x axis on [a, b]. */
  shade?: [number, number];
}
export interface PlotData {
  curves?: Curve[];
  points?: { x: number; y: number; label?: string; color?: string; r?: number }[];
  /** Straight segments in graph units. */
  segments?: { x1: number; y1: number; x2: number; y2: number; color?: string; dash?: number[]; arrow?: boolean; width?: number }[];
  vlines?: { x: number; color?: string; dash?: number[] }[];
}
export interface View { xmin: number; xmax: number; ymin: number; ymax: number }
export interface Plot { el: HTMLElement; canvas: HTMLCanvasElement; set(d: PlotData, view?: View): void; redraw(): void; readonly view: View }

/** Pick a y range that shows a curve well, ignoring blow-ups near asymptotes. */
export function autoY(fns: ((x: number) => number)[], xmin: number, xmax: number, includeZero = true): [number, number] {
  const ys: number[] = [];
  for (const f of fns)
    for (let i = 0; i <= 200; i++) {
      const y = f(xmin + ((xmax - xmin) * i) / 200);
      if (Number.isFinite(y)) ys.push(y);
    }
  if (!ys.length) return [-5, 5];
  ys.sort((a, b) => a - b);
  const q = (p: number) => ys[Math.min(ys.length - 1, Math.max(0, Math.round(p * (ys.length - 1))))];
  let lo = q(0.03), hi = q(0.97);
  const span = hi - lo || Math.abs(hi) || 1;
  if (ys[0] > lo - span) lo = ys[0];
  if (ys[ys.length - 1] < hi + span) hi = ys[ys.length - 1];
  if (includeZero) {
    lo = Math.min(lo, 0);
    hi = Math.max(hi, 0);
  }
  if (hi - lo < 1e-9) { lo -= 1; hi += 1; }
  const pad = (hi - lo) * 0.12;
  return [lo - pad, hi + pad];
}

function niceStep(span: number, target: number): number {
  const raw = span / target;
  const p = 10 ** Math.floor(Math.log10(raw));
  const m = raw / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}

export function createPlot(o: { height?: number; label?: string; equal?: boolean; view?: View; interactive?: boolean; filename?: string } = {}): Plot {
  const H = o.height ?? 360;
  const canvas = h('canvas', { style: `width:100%;height:${H}px;display:block;touch-action:${o.view ? 'none' : 'pan-y'};cursor:grab;border-radius:var(--radius-sm)`, role: 'img', 'aria-label': o.label ?? 'Graph', tabindex: 0 }) as HTMLCanvasElement;
  const read = h('div', { class: 'tk-hint', style: 'font-family:var(--mono);min-height:18px' }, 'Drag to move, scroll or pinch to zoom.');
  let data: PlotData = {};
  let home: View = o.view ?? { xmin: -10, xmax: 10, ymin: -10, ymax: 10 };
  let v: View = { ...home };
  let hover: number | null = null;
  let W = 640;

  const squared = (view: View): View => {
    if (!o.equal) return { ...view };
    const sx = (view.xmax - view.xmin) / W;
    const sy = (view.ymax - view.ymin) / H;
    const s = Math.max(sx, sy);
    const cx = (view.xmin + view.xmax) / 2, cy = (view.ymin + view.ymax) / 2;
    return { xmin: cx - (s * W) / 2, xmax: cx + (s * W) / 2, ymin: cy - (s * H) / 2, ymax: cy + (s * H) / 2 };
  };

  function draw() {
    const g = canvas.getContext('2d');
    if (!g) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const cw = Math.max(1, Math.round(W * dpr)), ch = Math.round(H * dpr);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const css = getComputedStyle(document.documentElement);
    const c = (n: string, f: string) => css.getPropertyValue(n).trim() || f;
    g.fillStyle = c('--surface', '#fff');
    g.fillRect(0, 0, W, H);
    const X = (x: number) => ((x - v.xmin) / (v.xmax - v.xmin)) * W;
    const Y = (y: number) => H - ((y - v.ymin) / (v.ymax - v.ymin)) * H;
    const sx = niceStep(v.xmax - v.xmin, W / 80), sy = niceStep(v.ymax - v.ymin, H / 50);
    g.lineWidth = 1;
    g.strokeStyle = c('--border', '#ddd');
    g.beginPath();
    for (let i = Math.ceil(v.xmin / sx); i * sx <= v.xmax; i++) { const p = Math.round(X(i * sx)) + 0.5; g.moveTo(p, 0); g.lineTo(p, H); }
    for (let i = Math.ceil(v.ymin / sy); i * sy <= v.ymax; i++) { const p = Math.round(Y(i * sy)) + 0.5; g.moveTo(0, p); g.lineTo(W, p); }
    g.stroke();
    g.strokeStyle = c('--text-3', '#888');
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(X(0), 0); g.lineTo(X(0), H);
    g.moveTo(0, Y(0)); g.lineTo(W, Y(0));
    g.stroke();

    // curves
    const at = (fn: Curve['fn'], x: number) => { try { return fn(x); } catch { return NaN; } };
    for (const [i, cu] of (data.curves ?? []).entries()) {
      const color = cu.color ?? PLOT_COLORS[i % PLOT_COLORS.length];
      if (cu.shade) {
        const a = Math.max(cu.shade[0], v.xmin), b = Math.min(cu.shade[1], v.xmax);
        if (b > a) {
          const n = 400;
          g.fillStyle = color;
          g.globalAlpha = 0.22;
          g.beginPath();
          g.moveTo(X(a), Y(0));
          for (let k = 0; k <= n; k++) {
            const x = a + ((b - a) * k) / n;
            const y = at(cu.fn, x);
            g.lineTo(X(x), Number.isFinite(y) ? Math.max(-H, Math.min(2 * H, Y(y))) : Y(0));
          }
          g.lineTo(X(b), Y(0));
          g.closePath();
          g.fill();
          g.globalAlpha = 1;
        }
      }
      g.strokeStyle = color;
      g.lineWidth = cu.width ?? 2.5;
      g.lineJoin = 'round';
      g.setLineDash(cu.dash ?? []);
      g.beginPath();
      let pen = false, prevY = 0, prevX = 0;
      const N = Math.round(W * 1.5);
      for (let k = 0; k <= N; k++) {
        const x = v.xmin + ((v.xmax - v.xmin) * k) / N;
        const y = at(cu.fn, x);
        if (!Number.isFinite(y)) { pen = false; continue; }
        const py = Y(y);
        const cy = Math.max(-H * 2, Math.min(H * 3, py));
        if (pen && Math.abs(py - prevY) > H * 0.7) {
          // Big jump between neighbours: draw only if the midpoint is really in between (steep, not an asymptote).
          const m = at(cu.fn, (x + prevX) / 2);
          const pm = Y(m);
          const lo = Math.min(py, prevY), hi = Math.max(py, prevY);
          if (!Number.isFinite(m) || pm < lo || pm > hi || (py < 0 && prevY > H) || (py > H && prevY < 0)) pen = false;
        }
        if (pen) g.lineTo(X(x), cy);
        else g.moveTo(X(x), cy);
        pen = true;
        prevY = py;
        prevX = x;
      }
      g.stroke();
      g.setLineDash([]);
    }
    for (const l of data.vlines ?? []) {
      g.strokeStyle = l.color ?? c('--text-3', '#888');
      g.setLineDash(l.dash ?? [5, 5]);
      g.lineWidth = 2;
      g.beginPath(); g.moveTo(X(l.x), 0); g.lineTo(X(l.x), H); g.stroke();
      g.setLineDash([]);
    }
    for (const s of data.segments ?? []) {
      const color = s.color ?? PLOT_COLORS[0];
      g.strokeStyle = g.fillStyle = color;
      g.lineWidth = s.width ?? 2.5;
      g.setLineDash(s.dash ?? []);
      const x1 = X(s.x1), y1 = Y(s.y1), x2 = X(s.x2), y2 = Y(s.y2);
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      g.setLineDash([]);
      if (s.arrow && Math.hypot(x2 - x1, y2 - y1) > 4) {
        const t = Math.atan2(y2 - y1, x2 - x1);
        g.beginPath(); g.moveTo(x2, y2);
        g.lineTo(x2 - 11 * Math.cos(t - 0.42), y2 - 11 * Math.sin(t - 0.42));
        g.lineTo(x2 - 11 * Math.cos(t + 0.42), y2 - 11 * Math.sin(t + 0.42));
        g.closePath(); g.fill();
      }
    }
    // tick labels
    g.font = '11px system-ui, sans-serif';
    g.fillStyle = c('--text-2', '#555');
    const ax = Math.max(4, Math.min(W - 40, X(0) + 5)), ay = Math.max(12, Math.min(H - 6, Y(0) + 14));
    g.textAlign = 'center';
    for (let i = Math.ceil(v.xmin / sx); i * sx <= v.xmax; i++) if (i !== 0) { const p = X(i * sx); if (p > 14 && p < W - 14) g.fillText(num(i * sx, 6), p, ay); }
    g.textAlign = 'left';
    for (let i = Math.ceil(v.ymin / sy); i * sy <= v.ymax; i++) if (i !== 0) { const p = Y(i * sy); if (p > 10 && p < H - 10) g.fillText(num(i * sy, 6), ax, p + 4); }
    // points
    g.font = '600 12px system-ui, sans-serif';
    for (const p of data.points ?? []) {
      const px = X(p.x), py = Y(p.y);
      if (!Number.isFinite(px) || !Number.isFinite(py) || px < -20 || px > W + 20 || py < -20 || py > H + 20) continue;
      g.fillStyle = p.color ?? c('--danger', '#d33');
      g.beginPath(); g.arc(px, py, p.r ?? 5, 0, 7); g.fill();
      if (p.label) {
        const w = g.measureText(p.label).width;
        const right = px + 8 + w < W;
        g.fillStyle = c('--text', '#111');
        g.fillText(p.label, right ? px + 8 : px - 8 - w, py < 20 ? py + 16 : py - 8);
      }
    }
    if (hover !== null && data.curves?.length) {
      const x = v.xmin + (hover / W) * (v.xmax - v.xmin);
      data.curves.forEach((cu, i) => {
        const y = at(cu.fn, x);
        if (!Number.isFinite(y)) return;
        g.fillStyle = cu.color ?? PLOT_COLORS[i % PLOT_COLORS.length];
        g.beginPath(); g.arc(hover!, Y(y), 4.5, 0, 7); g.fill();
      });
      const near0 = (q: number, span: number) => (Math.abs(q) < span * 1e-9 ? 0 : q);
      read.textContent = `x = ${num(near0(x, v.xmax - v.xmin), 5)}   ` + data.curves.map((cu, i) => `${data.curves!.length > 1 ? `y${sub(i + 1)}` : 'y'} = ${num(near0(at(cu.fn, x), v.ymax - v.ymin), 6)}`).join('   ');
    }
  }
  const zoom = (f: number, cx = W / 2, cy = H / 2) => {
    const x = v.xmin + (cx / W) * (v.xmax - v.xmin), y = v.ymax - (cy / H) * (v.ymax - v.ymin);
    const nw = (v.xmax - v.xmin) * f;
    if (nw < 1e-9 || nw > 1e12) return;
    v = { xmin: x - (x - v.xmin) * f, xmax: x + (v.xmax - x) * f, ymin: y - (y - v.ymin) * f, ymax: y + (v.ymax - y) * f };
    draw();
  };
  const pan = (dx: number, dy: number) => {
    const ux = (dx / W) * (v.xmax - v.xmin), uy = (dy / H) * (v.ymax - v.ymin);
    v = { xmin: v.xmin - ux, xmax: v.xmax - ux, ymin: v.ymin + uy, ymax: v.ymax + uy };
  };
  const ptrs = new Map<number, { x: number; y: number }>();
  const pos = (e: PointerEvent | WheelEvent) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); const p = pos(e); zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.003), p.x, p.y); }, { passive: false });
  canvas.addEventListener('pointerdown', (e) => { try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic event */ } ptrs.set(e.pointerId, pos(e)); canvas.style.cursor = 'grabbing'; });
  canvas.addEventListener('pointermove', (e) => {
    const p = pos(e);
    const old = ptrs.get(e.pointerId);
    if (old) {
      if (ptrs.size === 2) {
        const other = [...ptrs].find(([id]) => id !== e.pointerId)![1];
        const d0 = Math.hypot(old.x - other.x, old.y - other.y), d1 = Math.hypot(p.x - other.x, p.y - other.y);
        ptrs.set(e.pointerId, p);
        if (d1 > 5 && d0 > 5) zoom(d0 / d1, (p.x + other.x) / 2, (p.y + other.y) / 2);
        return;
      }
      pan(p.x - old.x, p.y - old.y);
      ptrs.set(e.pointerId, p);
    }
    hover = p.x;
    draw();
  });
  const up = (e: PointerEvent) => { ptrs.delete(e.pointerId); canvas.style.cursor = 'grab'; };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', () => { hover = null; draw(); });
  canvas.addEventListener('keydown', (e) => {
    const k = e.key;
    if (k === '+' || k === '=') zoom(0.8);
    else if (k === '-') zoom(1.25);
    else if (k === '0') { v = squared(home); draw(); }
    else if (k.startsWith('Arrow')) { pan(k === 'ArrowLeft' ? 40 : k === 'ArrowRight' ? -40 : 0, k === 'ArrowUp' ? 40 : k === 'ArrowDown' ? -40 : 0); draw(); }
    else return;
    e.preventDefault();
  });
  const ro = new ResizeObserver(() => {
    const w = canvas.clientWidth;
    if (w > 0 && w !== W) {
      const fresh = W === 640;
      const old = W;
      W = w;
      if (fresh) v = squared(home);
      else if (o.equal) { const cx = (v.xmin + v.xmax) / 2, hw = ((v.xmax - v.xmin) * w) / old / 2; v = { ...v, xmin: cx - hw, xmax: cx + hw }; }
    }
    if (w > 0) draw();
  });
  ro.observe(canvas);
  let seen = false;
  const mo = new MutationObserver(() => {
    if (canvas.isConnected) { seen = true; draw(); }
    else if (seen) { mo.disconnect(); ro.disconnect(); }
  });
  mo.observe(document.documentElement, { attributes: true });

  const bar = row(
    button('', { icon: 'plus', size: 'sm', title: 'Zoom in', onClick: () => zoom(0.7) }),
    button('', { icon: 'minus', size: 'sm', title: 'Zoom out', onClick: () => zoom(1 / 0.7) }),
    button('Reset view', { size: 'sm', variant: 'ghost', onClick: () => { v = squared(home); draw(); } }),
    button('PNG', { size: 'sm', icon: 'download', title: 'Download graph as PNG', onClick: () => canvas.toBlob((b) => b && downloadBlob(b, `${o.filename ?? 'graph'}.png`)) }),
  );
  const el = h('div', { class: 'tk-col', style: 'gap:8px' }, h('div', { style: 'border:1px solid var(--border);border-radius:var(--radius-sm);overflow:hidden' }, canvas), h('div', { class: 'tk-row between' }, bar, read));
  return {
    el, canvas,
    set(d, view) { data = d; if (view) { home = view; v = squared(view); } draw(); },
    redraw: draw,
    get view() { return v; },
  };
}
