/**
 * Turns the letters that the browser has drawn into outlines, like those in a font. The edge is taken from the grey
 * values at the rim, so it is smooth, and it stays sharp at every zoom.
 */

/** Where the edge leaves a square of four points, for each pattern of points inside (tl 8, tr 4, br 2, bl 1). 0 top, 1 right, 2 bottom, 3 left. */
const WAYS: number[][] = [[], [3, 2], [2, 1], [3, 1], [1, 0], [3, 2, 1, 0], [2, 0], [3, 0], [0, 3], [0, 2], [0, 3, 2, 1], [0, 1], [1, 3], [1, 2], [2, 3], []];

/** `alpha` has a clear rim of at least one point. Returns closed lines as x, y, x, y... in pixels. */
export function outlines(alpha: Uint8Array, w: number, h: number, tolerance = 0.16): number[][] {
  const next = new Map<number, number>();
  const HALF = 127.5;
  for (let y = 0; y < h - 1; y++)
    for (let x = 0; x < w - 1; x++) {
      const i = y * w + x;
      const kind = (alpha[i] > HALF ? 8 : 0) | (alpha[i + 1] > HALF ? 4 : 0) | (alpha[i + w + 1] > HALF ? 2 : 0) | (alpha[i + w] > HALF ? 1 : 0);
      if (kind === 0 || kind === 15) continue;
      // Every side of a square has a number of its own: twice the point for a side to the right, plus one for a side down.
      const side = [i * 2, (i + 1) * 2 + 1, (i + w) * 2, i * 2 + 1];
      const way = WAYS[kind];
      for (let k = 0; k < way.length; k += 2) next.set(side[way[k]], side[way[k + 1]]);
    }
  const place = (s: number): [number, number] => {
    const i = s >> 1;
    const x = i % w;
    const y = (i - x) / w;
    const a = alpha[i];
    const b = alpha[s & 1 ? i + w : i + 1];
    const t = (HALF - a) / (b - a);
    return s & 1 ? [x, y + t] : [x + t, y];
  };
  const out: number[][] = [];
  for (const start of next.keys()) {
    if (!next.has(start)) continue;
    const line: [number, number][] = [];
    let s: number | undefined = start;
    while (s !== undefined && next.has(s)) {
      const to: number = next.get(s)!;
      next.delete(s);
      line.push(place(s));
      s = to;
    }
    if (line.length > 2) {
      const few = thin(line, tolerance);
      if (few.length > 5) out.push(few);
    }
  }
  return out;
}

/** Leaves out points that lie on the way (Douglas and Peucker), for a closed line. */
function thin(p: [number, number][], tolerance: number): number[] {
  const n = p.length;
  let far = 0;
  let top = -1;
  for (let i = 1; i < n; i++) {
    const d = (p[i][0] - p[0][0]) ** 2 + (p[i][1] - p[0][1]) ** 2;
    if (d > top) [top, far] = [d, i];
  }
  const keep = new Uint8Array(n + 1);
  keep[0] = keep[far] = keep[n] = 1;
  const stack = [[0, far], [far, n]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    if (b - a < 2) continue;
    const [ax, ay] = p[a];
    const [bx, by] = p[b % n];
    const len = Math.hypot(bx - ax, by - ay) || 1e-9;
    let worst = tolerance;
    let at = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((bx - ax) * (p[i][1] - ay) - (by - ay) * (p[i][0] - ax)) / len;
      if (d > worst) [worst, at] = [d, i];
    }
    if (at < 0) continue;
    keep[at] = 1;
    stack.push([a, at], [at, b]);
  }
  const out: number[] = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(p[i][0], p[i][1]);
  return out;
}
