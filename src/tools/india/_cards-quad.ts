/** Picture with four corners to drag (finger, mouse or arrow keys), with a magnifier under the finger. */
import { clamp, h } from '../../lib/ui';
import { handle } from '../images/_pix-editor';
import { ctxOf, detectPage, isConvex, type Pt, type Quad } from '../images/_pix-core';

export const WHOLE: Quad = [[0, 0], [1, 0], [1, 1], [0, 1]];
export const copyQuad = (q: Quad) => q.map((p): Pt => [p[0], p[1]]) as Quad;

/**
 * Corners of a card in a photo. The page finder looks at the outermost points, and on a card with round corners
 * those lie inside the real corner, so a strip along every edge would be lost. Here each side is measured along
 * its straight part and the corners are where the sides meet.
 */
export function cardCorners(src: HTMLCanvasElement): Quad {
  const rough = detectPage(src);
  const W = src.width;
  const H = src.height;
  const P = rough.map((p): Pt => [p[0] * W, p[1] * H]);
  const long = Math.max(W, H);
  const d = ctxOf(src).getImageData(0, 0, W, H).data;
  const lum = (x: number, y: number) => {
    const i = (Math.min(H - 1, Math.max(0, Math.round(y))) * W + Math.min(W - 1, Math.max(0, Math.round(x)))) * 4;
    return (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
  };
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H;
  const reach = long * 0.035;
  const step = Math.max(1, long / 700);
  /** Each side as a point and a direction. */
  const sides: { p: Pt; v: Pt }[] = [];
  for (let i = 0; i < 4; i++) {
    const a = P[i];
    const b = P[(i + 1) % 4];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < long * 0.1) return rough;
    const v: Pt = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    const n: Pt = [v[1], -v[0]]; // out of the card
    const got: [number, number][] = [];
    for (let t = 0.12; t <= 0.88; t += 0.02) {
      const x = a[0] + v[0] * len * t;
      const y = a[1] + v[1] * len * t;
      let best = 14;
      let at = NaN;
      for (let o = -reach * 0.5; o <= reach; o += step) {
        if (!inside(x + n[0] * (o + 3 * step), y + n[1] * (o + 3 * step))) break;
        let diff = 0;
        for (const k of [0.6, 1.5, 2.5]) diff += lum(x + n[0] * (o - k * step), y + n[1] * (o - k * step)) - lum(x + n[0] * (o + k * step), y + n[1] * (o + k * step));
        if (diff / 3 > best) (best = diff / 3), (at = o);
      }
      if (!Number.isNaN(at)) got.push([len * t, at]);
    }
    if (got.length < 14) return rough;
    const mid = got.map((g) => g[1]).sort((p, q) => p - q)[got.length >> 1];
    let use = got.filter((g) => Math.abs(g[1] - mid) < long * 0.012);
    if (use.length < 12) return rough;
    let slope = 0;
    let base = mid;
    for (let k = 0; k < 2; k++) {
      const mx = use.reduce((s, g) => s + g[0], 0) / use.length;
      const my = use.reduce((s, g) => s + g[1], 0) / use.length;
      const xx = use.reduce((s, g) => s + (g[0] - mx) ** 2, 0);
      slope = xx ? use.reduce((s, g) => s + (g[0] - mx) * (g[1] - my), 0) / xx : 0;
      base = my - slope * mx;
      const near = use.filter((g) => Math.abs(g[1] - base - slope * g[0]) < long * 0.004);
      if (near.length >= 10) use = near;
    }
    const on = (s: number): Pt => [a[0] + v[0] * s + n[0] * (base + slope * s), a[1] + v[1] * s + n[1] * (base + slope * s)];
    const [s0, s1] = [on(0), on(len)];
    sides.push({ p: s0, v: [s1[0] - s0[0], s1[1] - s0[1]] });
  }
  const out: Pt[] = [];
  for (let i = 0; i < 4; i++) {
    const q = sides[(i + 3) % 4];
    const r = sides[i];
    const cross = q.v[0] * r.v[1] - q.v[1] * r.v[0];
    if (!cross) return rough;
    const k = ((r.p[0] - q.p[0]) * r.v[1] - (r.p[1] - q.p[1]) * r.v[0]) / cross;
    const c: Pt = [q.p[0] + q.v[0] * k, q.p[1] + q.v[1] * k];
    if (Math.hypot(c[0] - P[i][0], c[1] - P[i][1]) > long * 0.06) return rough;
    out.push([clamp(c[0] / W, 0, 1), clamp(c[1] / H, 0, 1)]);
  }
  return isConvex(out as Quad) ? (out as Quad) : rough;
}

export interface QuadEditor {
  el: HTMLElement;
  set(src: HTMLCanvasElement, q: Quad): void;
}
export function quadEditor(label: string, onChange: (q: Quad) => void): QuadEditor {
  const view = h('canvas', { tabindex: 0, role: 'application', 'aria-label': label, style: 'display:block;margin:0 auto;max-width:100%;max-height:56vh;touch-action:pan-x pan-y pinch-zoom;cursor:grab;border-radius:12px' });
  let src: HTMLCanvasElement | null = null;
  let quad = copyQuad(WHOLE);
  let active = -1;
  let picked = 0;
  let off: Pt = [0, 0];
  const pad = () => Math.round(Math.max(src!.width, src!.height) * 0.035);

  function draw(glass = active >= 0) {
    if (!src) return;
    // A margin around the picture, so corners at its edge can be taken with a finger.
    const m = pad();
    const w = src.width;
    const hh = src.height;
    view.width = w + 2 * m;
    view.height = hh + 2 * m;
    const g = ctxOf(view);
    const k = view.width / Math.max(1, view.getBoundingClientRect().width || view.width);
    g.translate(m, m);
    g.drawImage(src, 0, 0);
    const P = quad.map((p): Pt => [p[0] * w, p[1] * hh]);
    const trace = () => {
      P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
      g.closePath();
    };
    g.beginPath();
    g.rect(0, 0, w, hh);
    trace();
    g.fillStyle = 'rgba(0,0,0,.5)';
    g.fill('evenodd');
    g.beginPath();
    trace();
    g.lineWidth = 2.5 * k;
    g.strokeStyle = isConvex(quad) ? '#1f6feb' : '#e5484d';
    g.stroke();
    const focus = document.activeElement === view;
    P.forEach((p, i) => handle(g, p[0], p[1], i === active || (focus && i === picked) ? 12 : 9, k, focus && i === picked ? '#ffcb52' : undefined));
    if (!glass || active < 0) return;
    const [x, y] = P[active];
    const r = Math.min(58 * k, w * 0.24);
    const lx = x < w / 2 ? w - r : r;
    const ly = y < hh / 2 ? hh - r : r;
    g.save();
    g.beginPath();
    g.arc(lx, ly, r, 0, 7);
    g.fillStyle = '#222';
    g.fill();
    g.clip();
    g.drawImage(src, x - r / 3, y - r / 3, (r * 2) / 3, (r * 2) / 3, lx - r, ly - r, r * 2, r * 2);
    g.strokeStyle = '#1f6feb';
    g.lineWidth = 1.5 * k;
    g.beginPath();
    g.moveTo(lx - r / 3, ly);
    g.lineTo(lx + r / 3, ly);
    g.moveTo(lx, ly - r / 3);
    g.lineTo(lx, ly + r / 3);
    g.stroke();
    g.restore();
    g.beginPath();
    g.arc(lx, ly, r, 0, 7);
    g.strokeStyle = '#fff';
    g.lineWidth = 2 * k;
    g.stroke();
  }
  const at = (e: { clientX: number; clientY: number }): Pt => {
    const r = view.getBoundingClientRect();
    const m = pad();
    return [(((e.clientX - r.left) / r.width) * view.width - m) / src!.width, (((e.clientY - r.top) / r.height) * view.height - m) / src!.height];
  };
  /** The corner next to this point and its distance on the screen. */
  const nearest = (p: Pt) => {
    let best = Infinity;
    let i = 0;
    quad.forEach((q, n) => {
      const d = Math.hypot((q[0] - p[0]) * src!.width, (q[1] - p[1]) * src!.height);
      if (d < best) (best = d), (i = n);
    });
    return { i, far: (best * view.getBoundingClientRect().width) / view.width };
  };
  // A finger that starts away from the corners scrolls the page and must not move anything.
  const GRAB = 42;
  view.addEventListener('touchstart', (e) => src && e.touches.length === 1 && nearest(at(e.touches[0])).far <= GRAB && e.preventDefault(), { passive: false });
  view.addEventListener('pointerdown', (e) => {
    if (!src || e.button > 0) return;
    const p = at(e);
    const { i, far } = nearest(p);
    if (e.pointerType === 'touch' && far > GRAB) return;
    active = i;
    picked = active;
    // With a mouse the nearest corner moves from anywhere, without jumping under the pointer.
    off = [quad[active][0] - p[0], quad[active][1] - p[1]];
    try {
      view.setPointerCapture(e.pointerId);
    } catch {
      /* the pointer is already gone */
    }
    draw();
    e.preventDefault();
    view.focus({ preventScroll: true });
  });
  view.addEventListener('pointermove', (e) => {
    if (active < 0 || !src) return;
    const p = at(e);
    quad[active] = [clamp(p[0] + off[0], 0, 1), clamp(p[1] + off[1], 0, 1)];
    draw();
  });
  const end = () => {
    if (active < 0) return;
    active = -1;
    draw();
    onChange(copyQuad(quad));
  };
  view.addEventListener('pointerup', end);
  view.addEventListener('pointercancel', end);
  view.addEventListener('keydown', (e) => {
    const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, number[]>)[e.key];
    if (e.key === 'Enter' || e.key === ' ') picked = (picked + 1) % 4;
    else if (d) quad[picked] = [clamp(quad[picked][0] + d[0] * 0.004, 0, 1), clamp(quad[picked][1] + d[1] * 0.004, 0, 1)];
    else return;
    e.preventDefault();
    draw();
    if (d) onChange(copyQuad(quad));
  });
  view.addEventListener('focus', () => draw());
  view.addEventListener('blur', () => draw());
  return {
    el: view,
    set(canvas, q) {
      src = canvas;
      quad = copyQuad(q);
      draw();
      requestAnimationFrame(() => draw()); // the size of the corners depends on the final width
    },
  };
}
