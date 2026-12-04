/**
 * Colour image tracing to SVG: k-means posterization, majority-filter despeckle,
 * pixel-edge contour tracing, Ramer–Douglas–Peucker simplification and optional
 * quadratic curve smoothing. Layers are stacked (each layer covers itself and all
 * later, smaller layers) so there are no hairline gaps between regions.
 */
import { kmeansPalette, nearestIndex, blurImageData, rgbToHex, type RGB } from './_fx-core';

export interface TraceOpts {
  colors: number;
  simplify: number; // RDP tolerance in trace pixels
  despeckle: number; // majority filter passes
  smooth: boolean; // quadratic curves
  corner: number; // degrees: sharper turns stay corners
  minArea: number; // drop loops smaller than this (trace px²)
  blur: number; // pre-blur sigma
}
export interface TraceResult {
  svg: string;
  paths: number;
  palette: string[];
}

type Pt = [number, number];

function majority(labels: Int16Array, w: number, h: number, k: number, passes: number): Int16Array {
  let src = labels;
  const counts = new Int32Array(k + 1);
  for (let p = 0; p < passes; p++) {
    const dst = new Int16Array(src.length);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const own = src[i];
        if (own < 0) {
          dst[i] = own;
          continue;
        }
        counts.fill(0);
        for (let dy = -1; dy <= 1; dy++) {
          const yy = y + dy;
          if (yy < 0 || yy >= h) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const xx = x + dx;
            if (xx < 0 || xx >= w) continue;
            const l = src[yy * w + xx];
            if (l >= 0) counts[l]++;
          }
        }
        let best = own, bc = counts[own];
        for (let l = 0; l < k; l++)
          if (counts[l] > bc) {
            bc = counts[l];
            best = l;
          }
        dst[i] = bc >= 5 ? best : own;
      }
    src = dst;
  }
  return src;
}

/** Trace boundaries of a binary mask into closed loops (pixel-corner coordinates). */
function traceMask(mask: Uint8Array, w: number, h: number): Pt[][] {
  const W1 = w + 1;
  // up to 2 outgoing edges per vertex; edge encoded as direction 0..3 (R, D, L, U)
  const out0 = new Int8Array(W1 * (h + 1)).fill(-1);
  const out1 = new Int8Array(W1 * (h + 1)).fill(-1);
  const add = (x: number, y: number, dir: number) => {
    const v = y * W1 + x;
    if (out0[v] < 0) out0[v] = dir;
    else out1[v] = dir;
  };
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && mask[y * w + x] === 1;
  let edgeCount = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      if (!inside(x, y - 1)) (add(x, y, 0), edgeCount++); // top: (x,y)->(x+1,y) moving right
      if (!inside(x + 1, y)) (add(x + 1, y, 1), edgeCount++); // right: down
      if (!inside(x, y + 1)) (add(x + 1, y + 1, 2), edgeCount++); // bottom: left
      if (!inside(x - 1, y)) (add(x, y + 1, 3), edgeCount++); // left: up
    }
  const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
  const loops: Pt[][] = [];
  const take = (v: number, prefer: number[]): number => {
    for (const d of prefer) {
      if (out0[v] === d) {
        out0[v] = out1[v];
        out1[v] = -1;
        return d;
      }
      if (out1[v] === d) {
        out1[v] = -1;
        return d;
      }
    }
    return -1;
  };
  for (let sy = 0; sy <= h && edgeCount > 0; sy++)
    for (let sx = 0; sx <= w && edgeCount > 0; sx++) {
      let v = sy * W1 + sx;
      while (out0[v] >= 0) {
        let x = sx, y = sy;
        let dir = take(v, [out0[v]]);
        const pts: Pt[] = [[x, y]];
        let guard = 0;
        while (dir >= 0 && guard++ < 4 * (w + 1) * (h + 1)) {
          edgeCount--;
          x += DX[dir];
          y += DY[dir];
          const nv = y * W1 + x;
          // prefer right turn, then straight, then left (keeps diagonal regions separate)
          const next = take(nv, [(dir + 1) % 4, dir, (dir + 3) % 4]);
          if (next < 0) break; // back at the start (in-degree = out-degree everywhere)
          if (next !== dir) pts.push([x, y]); // keep only corners
          dir = next;
        }
        if (pts.length >= 3) loops.push(pts);
        v = sy * W1 + sx;
      }
    }
  return loops;
}

function area(p: Pt[]): number {
  let a = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j][0] + p[i][0]) * (p[j][1] - p[i][1]);
  return a / 2;
}

function rdp(pts: Pt[], eps: number): Pt[] {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    let md = -1, mi = -1;
    const [ax, ay] = pts[a], [bx, by] = pts[b];
    const dx = bx - ax, dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + bx * ay - by * ax) / len;
      if (d > md) {
        md = d;
        mi = i;
      }
    }
    if (md > eps && mi > 0) {
      keep[mi] = 1;
      stack.push([a, mi], [mi, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}
function simplifyClosed(pts: Pt[], eps: number): Pt[] {
  if (pts.length < 4 || eps <= 0) return pts;
  // split at the point farthest from the first to simplify a closed ring
  let far = 0, fd = -1;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]);
    if (d > fd) {
      fd = d;
      far = i;
    }
  }
  const a = rdp(pts.slice(0, far + 1), eps);
  const b = rdp([...pts.slice(far), pts[0]], eps);
  const res = [...a.slice(0, -1), ...b.slice(0, -1)];
  return res.length >= 3 ? res : pts;
}

const f1 = (n: number) => (Math.round(n * 10) / 10).toString();

function pathFor(loop: Pt[], smooth: boolean, cornerDeg: number): string {
  const n = loop.length;
  if (!smooth || n < 3) return 'M' + loop.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L') + 'Z';
  const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const cornerCos = Math.cos(((180 - cornerDeg) * Math.PI) / 180);
  let d = '';
  const start = mid(loop[n - 1], loop[0]);
  d += `M${f1(start[0])} ${f1(start[1])}`;
  for (let i = 0; i < n; i++) {
    const p = loop[i], prev = loop[(i - 1 + n) % n], next = loop[(i + 1) % n];
    const m = mid(p, next);
    const v1x = p[0] - prev[0], v1y = p[1] - prev[1], v2x = next[0] - p[0], v2y = next[1] - p[1];
    const cos = (v1x * v2x + v1y * v2y) / ((Math.hypot(v1x, v1y) || 1) * (Math.hypot(v2x, v2y) || 1));
    // cos < cornerCos means a sharp turn -> keep as corner
    if (cos < cornerCos) d += `L${f1(p[0])} ${f1(p[1])}L${f1(m[0])} ${f1(m[1])}`;
    else d += `Q${f1(p[0])} ${f1(p[1])} ${f1(m[0])} ${f1(m[1])}`;
  }
  return d + 'Z';
}

export function traceImage(d: ImageData, outW: number, outH: number, o: TraceOpts, progress?: (f: number) => void): TraceResult {
  const { width: w, height: h } = d;
  const src = o.blur > 0 ? blurImageData(new ImageData(new Uint8ClampedArray(d.data), w, h), o.blur) : d;
  const p = src.data;
  const pal: RGB[] = kmeansPalette(src, Math.max(2, o.colors), { samples: 30000, seed: 11 });
  const k = pal.length;
  let labels: Int16Array = new Int16Array(w * h);
  const cache = new Map<number, number>();
  let transparent = 0;
  for (let i = 0, j = 0; j < labels.length; i += 4, j++) {
    if (d.data[i + 3] < 128) {
      labels[j] = -1;
      transparent++;
      continue;
    }
    const key = ((p[i] >> 2) << 12) | ((p[i + 1] >> 2) << 6) | (p[i + 2] >> 2);
    let l = cache.get(key);
    if (l === undefined) {
      l = nearestIndex(pal, p[i], p[i + 1], p[i + 2]);
      cache.set(key, l);
    }
    labels[j] = l;
  }
  progress?.(0.25);
  if (o.despeckle > 0) labels = majority(labels, w, h, k, o.despeckle);
  // order colours by area (largest first)
  const count = new Int32Array(k);
  for (let j = 0; j < labels.length; j++) if (labels[j] >= 0) count[labels[j]]++;
  const order = [...Array(k).keys()].filter((c) => count[c] > 0).sort((a, b) => count[b] - count[a]);
  const rank = new Int16Array(k).fill(-1);
  order.forEach((c, r) => (rank[c] = r));
  const parts: string[] = [];
  let paths = 0;
  const hasBg = transparent === 0;
  if (hasBg && order.length) {
    const c = pal[order[0]];
    parts.push(`<rect width="${w}" height="${h}" fill="${rgbToHex(c[0], c[1], c[2])}"/>`);
    paths++;
  }
  const startRank = hasBg ? 1 : 0;
  const mask = new Uint8Array(w * h);
  for (let r = startRank; r < order.length; r++) {
    for (let j = 0; j < labels.length; j++) mask[j] = labels[j] >= 0 && rank[labels[j]] >= r ? 1 : 0;
    const loops = traceMask(mask, w, h)
      .map((l) => simplifyClosed(l, o.simplify))
      .filter((l) => l.length >= 3 && Math.abs(area(l)) >= o.minArea);
    if (loops.length) {
      const c = pal[order[r]];
      parts.push(`<path fill="${rgbToHex(c[0], c[1], c[2])}" fill-rule="evenodd" d="${loops.map((l) => pathFor(l, o.smooth, o.corner)).join('')}"/>`);
      paths++;
    }
    progress?.(0.25 + (0.75 * (r + 1)) / order.length);
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(outW)}" height="${Math.round(outH)}" viewBox="0 0 ${w} ${h}">${parts.join('')}</svg>`;
  return { svg, paths, palette: order.map((c) => rgbToHex(pal[c][0], pal[c][1], pal[c][2])) };
}
