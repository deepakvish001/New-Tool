/**
 * Filling a hole in a picture without a model: a small PatchMatch search that copies texture from the
 * known part of the picture. The object remover uses it as its built-in fill, and also to bring fine
 * grain back after the model has worked on a reduced copy. Runs inside the worker.
 */
export interface Picture {
  /** RGB, three numbers per pixel. */
  px: Float32Array;
  w: number;
  h: number;
}

const R = 3; // patch radius: 7 x 7 pixels
let seed = 12345;
const rnd = () => {
  // Small fixed generator, so the same picture gives the same result.
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

/** Average the pixels down (or copy when the size is the same). A pixel is a hole when any part of it is. */
export function shrink(rgba: Uint8ClampedArray | Uint8Array, mask: Uint8Array, W: number, H: number, w: number, h: number): { pic: Picture; hole: Uint8Array } {
  const px = new Float32Array(w * h * 3);
  const hole = new Uint8Array(w * h);
  const sum = new Float32Array(w * h * 3);
  const n = new Float32Array(w * h);
  const all = new Float32Array(w * h);
  const xs = new Int32Array(W);
  for (let x = 0; x < W; x++) xs[x] = Math.min(w - 1, Math.floor(((x + 0.5) * w) / W));
  for (let y = 0; y < H; y++) {
    const r = Math.min(h - 1, Math.floor(((y + 0.5) * h) / H)) * w;
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const d = r + xs[x];
      all[d]++;
      if (mask[i]) {
        hole[d] = 1;
        continue;
      }
      n[d]++;
      sum[d * 3] += rgba[i * 4];
      sum[d * 3 + 1] += rgba[i * 4 + 1];
      sum[d * 3 + 2] += rgba[i * 4 + 2];
    }
  }
  for (let d = 0; d < n.length; d++) for (let c = 0; c < 3; c++) px[d * 3 + c] = n[d] ? sum[d * 3 + c] / n[d] : 0;
  return { pic: { px, w, h }, hole };
}

/** Rough first guess: spread the border colours inwards, then smooth them. */
export function spread(p: Picture, hole: Uint8Array) {
  const { px, w, h } = p;
  const known = new Uint8Array(w * h);
  let front: number[] = [];
  for (let i = 0; i < known.length; i++) known[i] = hole[i] ? 0 : 1;
  const near = (i: number) => {
    const x = i % w;
    const y = (i / w) | 0;
    const out: number[] = [];
    if (x > 0) out.push(i - 1);
    if (x < w - 1) out.push(i + 1);
    if (y > 0) out.push(i - w);
    if (y < h - 1) out.push(i + w);
    return out;
  };
  for (let i = 0; i < known.length; i++) if (!known[i] && near(i).some((j) => known[j])) front.push(i);
  while (front.length) {
    for (const i of front) {
      let n = 0;
      let a = 0;
      let b = 0;
      let c = 0;
      for (const j of near(i))
        if (known[j]) {
          n++;
          a += px[j * 3];
          b += px[j * 3 + 1];
          c += px[j * 3 + 2];
        }
      px[i * 3] = a / n;
      px[i * 3 + 1] = b / n;
      px[i * 3 + 2] = c / n;
    }
    const next = new Set<number>();
    for (const i of front) known[i] = 1;
    for (const i of front) for (const j of near(i)) if (!known[j]) next.add(j);
    front = [...next];
  }
  const list: number[] = [];
  for (let i = 0; i < hole.length; i++) if (hole[i]) list.push(i);
  for (let pass = 0; pass < 30; pass++)
    for (const i of list) {
      const n = near(i);
      for (let c = 0; c < 3; c++) {
        let s = 0;
        for (const j of n) s += px[j * 3 + c];
        px[i * 3 + c] = s / n.length;
      }
    }
}

export interface Matches {
  /** Pixels whose patch touches the hole. */
  list: Int32Array;
  /** For every pixel: the pixel its patch is copied from, or -1. */
  from: Int32Array;
  dist: Float32Array;
}

/** Places a patch may be copied from: all of it is inside the picture and known. */
function sources(hole: Uint8Array, w: number, h: number): { ok: Uint8Array; list: Int32Array } {
  const ok = new Uint8Array(w * h);
  const out: number[] = [];
  // Running sums tell quickly whether a patch holds any hole pixel.
  const s = new Int32Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) s[(y + 1) * (w + 1) + x + 1] = hole[y * w + x] + s[y * (w + 1) + x + 1] + s[(y + 1) * (w + 1) + x] - s[y * (w + 1) + x];
  for (let y = R; y < h - R; y++)
    for (let x = R; x < w - R; x++) {
      const a = (y - R) * (w + 1) + x - R;
      const b = (y + R + 1) * (w + 1) + x - R;
      if (s[b + 2 * R + 1] - s[b] - s[a + 2 * R + 1] + s[a] === 0) {
        ok[y * w + x] = 1;
        out.push(y * w + x);
      }
    }
  return { ok, list: Int32Array.from(out) };
}

function patchDist(px: Float32Array, w: number, h: number, p: number, q: number, best: number): number {
  const x = p % w;
  const y = (p / w) | 0;
  let d = 0;
  for (let j = -R; j <= R; j++) {
    const yy = y + j;
    if (yy < 0 || yy >= h) continue;
    for (let i = -R; i <= R; i++) {
      const xx = x + i;
      if (xx < 0 || xx >= w) continue;
      const a = (yy * w + xx) * 3;
      const b = (q + j * w + i) * 3;
      const r = px[a] - px[b];
      const g = px[a + 1] - px[b + 1];
      const u = px[a + 2] - px[b + 2];
      d += r * r + g * g + u * u;
    }
    if (d >= best) return d;
  }
  return d;
}

/** Find the most similar known patch for every patch that touches the hole. Null when nothing is known around it. */
export function match(p: Picture, hole: Uint8Array, rounds: number, start?: Int32Array): Matches | null {
  const { px, w, h } = p;
  const src = sources(hole, w, h);
  if (!src.list.length) return null;
  const from = new Int32Array(w * h).fill(-1);
  const dist = new Float32Array(w * h).fill(Infinity);
  const list: number[] = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let near = false;
      for (let j = Math.max(0, y - R); j <= Math.min(h - 1, y + R) && !near; j++) for (let i = Math.max(0, x - R); i <= Math.min(w - 1, x + R); i++) if (hole[j * w + i]) { near = true; break; }
      if (near) list.push(y * w + x);
    }
  for (const i of list) {
    const s = start?.[i] ?? -1;
    from[i] = s >= 0 && src.ok[s] ? s : src.list[(rnd() * src.list.length) | 0];
    dist[i] = patchDist(px, w, h, i, from[i], Infinity);
  }
  const tryAt = (i: number, q: number) => {
    if (q < 0 || q >= src.ok.length || !src.ok[q] || q === from[i]) return;
    const d = patchDist(px, w, h, i, q, dist[i]);
    if (d < dist[i]) {
      dist[i] = d;
      from[i] = q;
    }
  };
  for (let r = 0; r < rounds; r++) {
    const back = r % 2 === 1;
    const step = back ? 1 : -1;
    for (let k = 0; k < list.length; k++) {
      const i = list[back ? list.length - 1 - k : k];
      const x = i % w;
      if (x + step >= 0 && x + step < w && from[i + step] >= 0) tryAt(i, from[i + step] - step);
      const v = i + step * w;
      if (v >= 0 && v < from.length && from[v] >= 0) tryAt(i, from[v] - step * w);
      for (let reach = Math.max(w, h); reach >= 1; reach /= 2) {
        const f = from[i];
        const qx = (f % w) + Math.round((rnd() * 2 - 1) * reach);
        const qy = ((f / w) | 0) + Math.round((rnd() * 2 - 1) * reach);
        if (qx >= R && qy >= R && qx < w - R && qy < h - R) tryAt(i, qy * w + qx);
      }
    }
  }
  return { list: Int32Array.from(list), from, dist };
}

/** Every hole pixel becomes the weighted mean of the copied patches that cover it. */
function vote(p: Picture, hole: Uint8Array, m: Matches, deep: Float32Array) {
  const { px, w, h } = p;
  const ds = Float32Array.from(m.list, (i) => m.dist[i]).sort();
  const sigma = Math.max(1, ds[Math.floor(ds.length * 0.75)]);
  const sum = new Float32Array(w * h * 3);
  const n = new Float32Array(w * h);
  for (const i of m.list) {
    const q = m.from[i];
    const x = i % w;
    const y = (i / w) | 0;
    const weight = Math.exp(-m.dist[i] / (2 * sigma)) * deep[i] + 1e-6;
    for (let j = -R; j <= R; j++) {
      if (y + j < 0 || y + j >= h) continue;
      for (let k = -R; k <= R; k++) {
        if (x + k < 0 || x + k >= w) continue;
        const d = i + j * w + k;
        if (!hole[d]) continue;
        const s = (q + j * w + k) * 3;
        sum[d * 3] += px[s] * weight;
        sum[d * 3 + 1] += px[s + 1] * weight;
        sum[d * 3 + 2] += px[s + 2] * weight;
        n[d] += weight;
      }
    }
  }
  for (let d = 0; d < n.length; d++) if (n[d]) for (let c = 0; c < 3; c++) px[d * 3 + c] = sum[d * 3 + c] / n[d];
}

/** Trust patches near the border of the hole more: they rest on real pixels. */
function trust(hole: Uint8Array, w: number, h: number): Float32Array {
  const d = distance(hole, w, h, true);
  return Float32Array.from(d, (v) => Math.pow(1.2, -Math.min(60, v)));
}

/**
 * Distance in pixels to the nearest marked pixel (inside = false), or for marked pixels to the
 * nearest unmarked one (inside = true). Two passes with straight and diagonal steps.
 */
export function distance(mask: Uint8Array, w: number, h: number, inside: boolean): Float32Array {
  const d = new Float32Array(w * h);
  const D = Math.SQRT2;
  for (let i = 0; i < d.length; i++) d[i] = !!mask[i] === inside ? 1e6 : 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      let v = d[i];
      if (!v) continue;
      if (x > 0) v = Math.min(v, d[i - 1] + 1);
      if (y > 0) {
        v = Math.min(v, d[i - w] + 1);
        if (x > 0) v = Math.min(v, d[i - w - 1] + D);
        if (x < w - 1) v = Math.min(v, d[i - w + 1] + D);
      }
      d[i] = v;
    }
  for (let y = h - 1; y >= 0; y--)
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      let v = d[i];
      if (!v) continue;
      if (x < w - 1) v = Math.min(v, d[i + 1] + 1);
      if (y < h - 1) {
        v = Math.min(v, d[i + w] + 1);
        if (x < w - 1) v = Math.min(v, d[i + w + 1] + D);
        if (x > 0) v = Math.min(v, d[i + w - 1] + D);
      }
      d[i] = v;
    }
  return d;
}

function halve(p: Picture, hole: Uint8Array) {
  const w = Math.ceil(p.w / 2);
  const h = Math.ceil(p.h / 2);
  const px = new Float32Array(w * h * 3);
  const n = new Float32Array(w * h);
  const small = new Uint8Array(w * h);
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++) {
      const i = y * p.w + x;
      const d = (y >> 1) * w + (x >> 1);
      if (hole[i]) {
        small[d] = 1;
        continue;
      }
      n[d]++;
      for (let c = 0; c < 3; c++) px[d * 3 + c] += p.px[i * 3 + c];
    }
  for (let d = 0; d < n.length; d++) if (n[d]) for (let c = 0; c < 3; c++) px[d * 3 + c] /= n[d];
  return { pic: { px, w, h }, hole: small };
}

/** Fill the hole by copying texture, from a tiny copy of the picture up to full size. Changes p. */
export function patchFill(p: Picture, hole: Uint8Array, onStep: (done: number) => void) {
  const levels = [{ pic: p, hole }];
  for (;;) {
    const top = levels[levels.length - 1];
    if (Math.min(top.pic.w, top.pic.h) < 40) break;
    const next = halve(top.pic, top.hole);
    if (!sources(next.hole, next.pic.w, next.pic.h).list.length) break;
    levels.push(next);
    if (Math.max(...distance(next.hole, next.pic.w, next.pic.h, true)) < 2) break;
  }
  let up: Int32Array | undefined;
  for (let l = levels.length - 1; l >= 0; l--) {
    const { pic, hole: hh } = levels[l];
    const { w, h } = pic;
    if (l === levels.length - 1) spread(pic, hh);
    const deep = trust(hh, w, h);
    let m: Matches | null = null;
    if (up) {
      // Start from the matches of the smaller copy.
      const start = new Int32Array(w * h).fill(-1);
      const sw = levels[l + 1].pic.w;
      const small = levels[l + 1].pic;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const q = up[(y >> 1) * sw + (x >> 1)];
          if (q >= 0) start[y * w + x] = Math.min(h - 1, ((q / sw) | 0) * 2 + (y & 1)) * w + Math.min(w - 1, (q % sw) * 2 + (x & 1));
          if (hh[y * w + x]) for (let c = 0; c < 3; c++) pic.px[(y * w + x) * 3 + c] = small.px[((y >> 1) * sw + (x >> 1)) * 3 + c];
        }
      up = start;
    }
    const times = l === levels.length - 1 ? 12 : l > 0 ? 5 : 3;
    for (let t = 0; t < times; t++) {
      m = match(pic, hh, up ? 2 : 4, m?.from ?? up);
      if (!m) return;
      vote(pic, hh, m, deep);
      onStep((levels.length - 1 - l + (t + 1) / times) / levels.length);
    }
    up = m?.from;
  }
}

const cl = (v: number, max: number) => (v < 0 ? 0 : v > max ? max : v);

/** Smooth sampling of the small picture at a place between pixels (Catmull-Rom). */
function sample(p: Picture, fx: number, fy: number, out: Float32Array) {
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;
  const k = (t: number) => [((-0.5 * t + 1) * t - 0.5) * t, (1.5 * t - 2.5) * t * t + 1, ((-1.5 * t + 2) * t + 0.5) * t, (0.5 * t - 0.5) * t * t];
  const kx = k(tx);
  const ky = k(ty);
  out[0] = out[1] = out[2] = 0;
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 4; i++) {
      const s = (cl(y0 - 1 + j, p.h - 1) * p.w + cl(x0 - 1 + i, p.w - 1)) * 3;
      const v = kx[i] * ky[j];
      out[0] += p.px[s] * v;
      out[1] += p.px[s + 1] * v;
      out[2] += p.px[s + 2] * v;
    }
}

/**
 * Bring a small filled picture back to full size. The fine grain that the small copy lost is taken
 * from the places the matches point to, so grass stays grass and a wall does not turn to plastic.
 * Writes into rgba where mask is set.
 */
export function enlarge(small: Picture, m: Matches | null, rgba: Uint8ClampedArray, mask: Uint8Array, W: number, H: number) {
  const { w, h } = small;
  const sx = W / w;
  const sy = H / h;
  const a = new Float32Array(3);
  const b = new Float32Array(3);
  const src = rgba.slice();
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!mask[i]) continue;
      const fx = (x + 0.5) / sx - 0.5;
      const fy = (y + 0.5) / sy - 0.5;
      sample(small, fx, fy, a);
      if (m) {
        // Mix the grain of the four nearest matches, so no seams show between them.
        const x0 = Math.floor(fx);
        const y0 = Math.floor(fy);
        let r = 0;
        let g = 0;
        let u = 0;
        let power = 0;
        let last = -1;
        let lastWeight = 0;
        for (let k = 0; k < 4; k++) {
          const cx = cl(x0 + (k & 1), w - 1);
          const cy = cl(y0 + (k >> 1), h - 1);
          const q = m.from[cy * w + cx];
          if (q < 0) continue;
          const dx = (q % w) - cx;
          const dy = ((q / w) | 0) - cy;
          const qx = Math.round(x + dx * sx);
          const qy = Math.round(y + dy * sy);
          if (qx < 0 || qy < 0 || qx >= W || qy >= H || mask[qy * W + qx]) continue;
          const weight = (k & 1 ? fx - x0 : 1 - fx + x0) * (k >> 1 ? fy - y0 : 1 - fy + y0);
          if (!weight) continue;
          sample(small, (qx + 0.5) / sx - 0.5, (qy + 0.5) / sy - 0.5, b);
          const s = (qy * W + qx) * 4;
          r += (src[s] - b[0]) * weight;
          g += (src[s + 1] - b[1]) * weight;
          u += (src[s + 2] - b[2]) * weight;
          const same = dy * w * 4 + dx;
          if (same === last) {
            power += (lastWeight + weight) ** 2 - lastWeight ** 2;
            lastWeight += weight;
          } else {
            power += weight * weight;
            last = same;
            lastWeight = weight;
          }
        }
        if (power > 0) {
          const gain = 1 / Math.sqrt(Math.min(1, power));
          a[0] += r * gain;
          a[1] += g * gain;
          a[2] += u * gain;
        }
      }
      rgba[i * 4] = a[0];
      rgba[i * 4 + 1] = a[1];
      rgba[i * 4 + 2] = a[2];
      rgba[i * 4 + 3] = 255;
    }
}
