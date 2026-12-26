/** Puts the layers of a Photoshop file together on a canvas: groups, masks, clipping, opacity and blend modes. */
import { createCanvas } from '../../lib/ui';
import type { Fill, Node, Outline, Pixels } from './_psd-worker';

/** What a canvas can blend by itself. */
const NATIVE: Record<string, GlobalCompositeOperation> = {
  normal: 'source-over', 'pass through': 'source-over', dissolve: 'source-over', multiply: 'multiply', screen: 'screen', overlay: 'overlay', darken: 'darken', lighten: 'lighten',
  'color dodge': 'color-dodge', 'color burn': 'color-burn', 'hard light': 'hard-light', difference: 'difference', exclusion: 'exclusion', hue: 'hue', saturation: 'saturation', color: 'color', luminosity: 'luminosity',
};
/** The others are worked out pixel by pixel. b = below, s = this layer, 0 to 1. */
const OWN: Record<string, (b: number, s: number) => number> = {
  'soft light': (b, s) => (s <= 0.5 ? b - (1 - 2 * s) * b * (1 - b) : b + (2 * s - 1) * (Math.sqrt(b) - b)),
  'linear dodge': (b, s) => b + s,
  'linear burn': (b, s) => b + s - 1,
  'vivid light': (b, s) => (s <= 0.5 ? (s <= 0 ? 0 : 1 - (1 - b) / (2 * s)) : s >= 1 ? 1 : b / (2 * (1 - s))),
  'linear light': (b, s) => b + 2 * s - 1,
  'pin light': (b, s) => (s <= 0.5 ? Math.min(b, 2 * s) : Math.max(b, 2 * s - 1)),
  'hard mix': (b, s) => (b <= 0 ? 0 : b >= 1 || b + s >= 1 ? 1 : 0),
  subtract: (b, s) => b - s,
  divide: (b, s) => (b <= 0 ? 0 : s <= 0 ? 1 : b / s),
};
const over = (b: number, s: number) => (s <= 0.5 ? 2 * b * s : 1 - 2 * (1 - b) * (1 - s));
/** The same for what a canvas can do too. Only needed for clipped layers, which must keep the edge of the layer below. */
const PLAIN: Record<string, (b: number, s: number) => number> = {
  multiply: (b, s) => b * s,
  screen: (b, s) => b + s - b * s,
  overlay: (b, s) => over(s, b),
  'hard light': over,
  darken: Math.min,
  lighten: Math.max,
  'color dodge': (b, s) => (b <= 0 ? 0 : s >= 1 ? 1 : b / (1 - s)),
  'color burn': (b, s) => (b >= 1 ? 1 : s <= 0 ? 0 : 1 - (1 - b) / s),
  difference: (b, s) => Math.abs(b - s),
  exclusion: (b, s) => b + s - 2 * b * s,
};
export const known = (mode: string) => mode in NATIVE || mode in OWN || mode === 'darker color' || mode === 'lighter color';

/** The soft edge of a mask in Photoshop, as the measure of the blur of a canvas. */
const SOFT = 1;

function blend(below: CanvasRenderingContext2D, top: HTMLCanvasElement, mode: string, opacity: number, clipped = false) {
  const native = NATIVE[mode];
  if (clipped && native === 'source-over') {
    below.globalAlpha = opacity;
    below.globalCompositeOperation = 'source-atop';
    below.drawImage(top, 0, 0);
    below.globalAlpha = 1;
    below.globalCompositeOperation = 'source-over';
    return;
  }
  if (!(clipped && mode in PLAIN) && (native || !known(mode))) {
    below.globalAlpha = opacity;
    below.globalCompositeOperation = native ?? 'source-over';
    below.drawImage(top, 0, 0);
    below.globalAlpha = 1;
    below.globalCompositeOperation = 'source-over';
    return;
  }
  const { width, height } = below.canvas;
  const f = OWN[mode] ?? PLAIN[mode];
  const lum = (d: Uint8ClampedArray, i: number) => 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
  const tg = top.getContext('2d', { willReadFrequently: true })!;
  // In strips, so that a large picture is never held twice.
  for (let y = 0; y < height; y += 512) {
    const n = Math.min(512, height - y);
    const B = below.getImageData(0, y, width, n);
    const b = B.data;
    const s = tg.getImageData(0, y, width, n).data;
    for (let i = 0; i < b.length; i += 4) {
      const as = (s[i + 3] / 255) * opacity;
      if (!as) continue;
      const ab = clipped ? 1 : b[i + 3] / 255;
      const a = as + ab * (1 - as);
      const whole = !f && (mode === 'darker color' ? lum(s, i) < lum(b, i) : lum(s, i) > lum(b, i));
      for (let k = i; k < i + 3; k++) {
        const cb = b[k] / 255;
        const cs = s[k] / 255;
        const mixed = f ? Math.min(1, Math.max(0, f(cb, cs))) : whole ? cs : cb;
        b[k] = Math.round(((as * (1 - ab) * cs + as * ab * mixed + (1 - as) * ab * cb) / a) * 255);
      }
      if (!clipped) b[i + 3] = Math.round(a * 255);
    }
    below.putImageData(B, 0, y);
  }
}

export interface Source {
  layer(n: Node): Promise<Pixels | null>;
  mask(n: Node, which: 'mask' | 'real'): Promise<Pixels | null>;
}
export interface DrawOptions {
  width: number;
  height: number;
  /** Size of the drawing compared to the document. */
  scale: number;
  shown: (n: Node) => boolean;
  /** Decoded and made small already, for the preview. */
  cache?: Map<string, HTMLCanvasElement | null>;
  signal?: AbortSignal;
}

export function toCanvas(p: Pixels): HTMLCanvasElement {
  const c = createCanvas(p.width, p.height);
  c.getContext('2d', { willReadFrequently: true })!.putImageData(new ImageData(p.data, p.width, p.height), 0, 0);
  return c;
}

/** Draws an outline: its shapes are added, taken away or crossed one after the other. */
function cutOut(g: CanvasRenderingContext2D, o: Outline, scale: number) {
  const { width, height } = g.canvas;
  g.fillStyle = '#000';
  if (o.parts.length ? o.parts[0].op === 'subtract' || o.parts[0].op === 'intersect' : o.full) g.fillRect(0, 0, width, height);
  const OPS = { combine: 'source-over', subtract: 'destination-out', intersect: 'destination-in', exclude: 'xor' } as const;
  for (const p of o.parts) {
    g.beginPath();
    for (const l of p.lines) {
      const v = l.map((x) => x * scale);
      g.moveTo(v[0], v[1]);
      for (let i = 2; i < v.length; i += 6) g.bezierCurveTo(v[i], v[i + 1], v[i + 2], v[i + 3], v[i + 4], v[i + 5]);
      g.closePath();
    }
    g.globalCompositeOperation = OPS[p.op];
    g.fill(p.evenOdd ? 'evenodd' : 'nonzero');
  }
  if (o.invert) {
    g.globalCompositeOperation = 'xor';
    g.fillRect(0, 0, width, height);
  }
  g.globalCompositeOperation = 'source-over';
}

/** 1,024 steps of a gradient. The middle between two stops can be moved. */
function ramp(f: Extract<Fill, { type: 'gradient' }>): Uint8ClampedArray {
  const out = new Uint8ClampedArray(4096);
  const at = <T>(list: { at: number; mid: number; v: T }[], t: number, mix: (a: T, b: T, k: number) => T): T => {
    if (t <= list[0].at) return list[0].v;
    for (let i = 1; i < list.length; i++) {
      const [a, b] = [list[i - 1], list[i]];
      if (t > b.at) continue;
      const k = b.at > a.at ? (t - a.at) / (b.at - a.at) : 1;
      const m = Math.min(0.99, Math.max(0.01, b.mid));
      const q = k < m ? (0.5 * k) / m : 0.5 + (0.5 * (k - m)) / (1 - m);
      // Photoshop rounds the way from one colour to the next. Half of this curve comes closest to its pictures.
      return mix(a.v, b.v, q + 0.5 * f.smooth * (q * q * (3 - 2 * q) - q));
    }
    return list[list.length - 1].v;
  };
  for (let i = 0; i < 1024; i++) {
    const t = f.reverse ? 1 - i / 1023 : i / 1023;
    const c = at(f.colors, t, (a, b, k) => [0, 1, 2].map((j) => a[j] + (b[j] - a[j]) * k) as [number, number, number]);
    out.set(c, i * 4);
    out[i * 4 + 3] = (f.alphas.length ? at(f.alphas, t, (a, b, k) => a + (b - a) * k) : 1) * 255;
  }
  return out;
}
function paintFill(g: CanvasRenderingContext2D, f: Fill, scale: number) {
  const { width: W, height: H } = g.canvas;
  if (f.type === 'color') {
    g.fillStyle = `rgb(${f.color.map(Math.round).join(',')})`;
    g.fillRect(0, 0, W, H);
  }
  if (f.type !== 'gradient') return;
  const steps = new Uint32Array(ramp(f).buffer);
  const [x0, y0, x1, y1] = f.box ? f.box.map((v) => v * scale) : [0, 0, W, H];
  const [w, h] = [x1 - x0, y1 - y0];
  const turn = (((f.angle % 360) + 360) % 360) * (Math.PI / 180);
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const half = (Math.max(1, LENGTH(w, h, turn)) * f.scale) / 2;
  const [cx, cy] = [x0 + w / 2 + f.dx * w - 0.5, y0 + h / 2 + f.dy * h - 0.5];
  for (let top = 0; top < H; top += 512) {
    const n = Math.min(512, H - top);
    const im = g.createImageData(W, n);
    const d = new Uint32Array(im.data.buffer);
    for (let y = 0, i = 0; y < n; y++)
      for (let x = 0; x < W; x++, i++) {
        const X = (x - cx) / half;
        const Y = (y + top - cy) / half;
        let t: number;
        if (f.style === 'radial') t = Math.sqrt(X * X + Y * Y);
        else if (f.style === 'angle') t = (((Math.atan2(Y, X) + turn) / (2 * Math.PI)) % 1 + 1) % 1;
        else if (f.style === 'reflected') t = Math.abs(X * cos - Y * sin);
        else if (f.style === 'diamond') t = Math.abs(X * cos - Y * sin) + Math.abs(X * sin + Y * cos);
        else t = 0.5 * (X * cos - Y * sin + 1);
        d[i] = steps[t <= 0 ? 0 : t >= 1 ? 1023 : (t * 1023 + 0.5) | 0];
      }
    g.putImageData(im, 0, top);
  }
}
/** How long a gradient is: from edge to edge of its box, in its own direction. */
const LENGTH = (w: number, h: number, turn: number) => {
  const c = Math.abs(Math.cos(turn));
  const s = Math.abs(Math.sin(turn));
  return Math.min(c > 1e-6 ? w / c : Infinity, s > 1e-6 ? h / s : Infinity);
};

export async function drawLayers(nodes: Node[], src: Source, o: DrawOptions): Promise<HTMLCanvasElement> {
  const W = Math.max(1, Math.round(o.width * o.scale));
  const H = Math.max(1, Math.round(o.height * o.scale));
  const fresh = () => createCanvas(W, H);
  const pen = (c: HTMLCanvasElement) => c.getContext('2d', { willReadFrequently: true })!;
  const stop = () => {
    if (o.signal?.aborted) throw new DOMException('Stopped', 'AbortError');
  };
  /** One picture at its place, on a canvas of the full size. */
  async function placed(key: string, get: () => Promise<Pixels | null>, x: number, y: number): Promise<HTMLCanvasElement | null> {
    const old = o.cache?.get(key);
    if (old !== undefined) return old;
    const p = await get();
    stop();
    let out: HTMLCanvasElement | null = null;
    if (p) {
      const raw = toCanvas(p);
      out = fresh();
      const g = pen(out);
      g.imageSmoothingQuality = 'high';
      g.drawImage(raw, x * o.scale, y * o.scale, p.width * o.scale, p.height * o.scale);
      raw.width = raw.height = 0;
    }
    o.cache?.set(key, out);
    return out;
  }
  /** Black hides, white shows. */
  async function masked(c: HTMLCanvasElement, n: Node) {
    for (const m of n.masks) {
      if (m.off) continue;
      const key = `${n.id}${m.which}`;
      let a = o.cache?.get(key);
      if (!a) {
        const p = m.w && m.h ? await src.mask(n, m.which) : null;
        stop();
        a = fresh();
        const g = pen(a);
        if (m.ground) g.fillRect(0, 0, W, H);
        if (p) {
          // The grey value becomes the transparency.
          for (let i = 0; i < p.data.length; i += 4) {
            p.data[i + 3] = p.data[i];
            p.data[i] = p.data[i + 1] = p.data[i + 2] = 0;
          }
          const raw = toCanvas(p);
          g.clearRect(m.x * o.scale, m.y * o.scale, m.w * o.scale, m.h * o.scale);
          g.drawImage(raw, m.x * o.scale, m.y * o.scale, m.w * o.scale, m.h * o.scale);
        }
        const soft = m.soft * o.scale * SOFT;
        if (soft > 0.2) {
          // Room at all sides, so that the edge of the picture does not get soft too.
          const room = Math.ceil(soft * 3);
          const wide = createCanvas(W + 2 * room, H + 2 * room);
          const wg = pen(wide);
          if (m.ground) wg.fillRect(0, 0, wide.width, wide.height);
          wg.clearRect(room, room, W, H);
          wg.drawImage(a, room, room);
          g.clearRect(0, 0, W, H);
          g.filter = `blur(${soft}px)`;
          g.drawImage(wide, -room, -room);
          g.filter = 'none';
        }
        if (m.solid < 1) {
          const under = copy(a);
          g.globalCompositeOperation = 'copy';
          g.globalAlpha = m.solid;
          g.drawImage(under, 0, 0);
          g.globalCompositeOperation = 'lighter';
          g.globalAlpha = 1 - m.solid;
          g.fillStyle = '#000';
          g.fillRect(0, 0, W, H);
          g.globalAlpha = 1;
          g.globalCompositeOperation = 'source-over';
        }
        o.cache?.set(key, a);
      }
      const g = pen(c);
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(a, 0, 0);
      g.globalCompositeOperation = 'source-over';
    }
    if (n.path) {
      let a = o.cache?.get(`${n.id}path`);
      if (!a) {
        a = fresh();
        cutOut(pen(a), n.path, o.scale);
        o.cache?.set(`${n.id}path`, a);
      }
      const g = pen(c);
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(a, 0, 0);
      g.globalCompositeOperation = 'source-over';
    }
  }
  const copy = (c: HTMLCanvasElement) => {
    const d = fresh();
    pen(d).drawImage(c, 0, 0);
    return d;
  };

  /** The content of one layer or closed group, already masked, without its blend mode and opacity. */
  async function content(n: Node): Promise<HTMLCanvasElement | null> {
    let c: HTMLCanvasElement | null = null;
    if (n.kind === 'group') {
      c = fresh();
      await stackUp(n.kids, pen(c));
    } else if (n.kind === 'adjust') return null;
    else {
      const p = n.w && n.h ? await placed(String(n.id), () => src.layer(n), n.x, n.y) : null;
      if (p) c = copy(p);
      else if (n.fill && n.fill.type !== 'missing') {
        c = fresh();
        paintFill(pen(c), n.fill, o.scale);
      }
    }
    if (c) await masked(c, n);
    return c;
  }

  async function stackUp(list: Node[], g: CanvasRenderingContext2D) {
    for (let i = 0; i < list.length; i++) {
      stop();
      const n = list[i];
      // Layers that are clipped to this one follow directly.
      const clips: Node[] = [];
      while (i + 1 < list.length && list[i + 1].clipping) clips.push(list[++i]);
      if (!o.shown(n)) continue;
      if (n.kind === 'group' && n.mode === 'pass through' && !clips.length) {
        if (n.opacity >= 0.999 && !n.path && !n.masks.some((m) => !m.off)) {
          await stackUp(n.kids, g);
          continue;
        }
        const over = copy(g.canvas);
        await stackUp(n.kids, pen(over));
        await masked(over, n);
        blend(g, over, 'normal', n.opacity);
        continue;
      }
      const c = await content(n);
      if (!c) continue;
      if (clips.some(o.shown)) {
        const base = copy(c);
        for (const k of clips) {
          if (!o.shown(k)) continue;
          const top = await content(k);
          if (!top) continue;
          blend(pen(c), top, k.mode, k.opacity, true);
          top.width = 0;
        }
        // Modes without a clipped form of their own may have spilled over the edge.
        const b = pen(c);
        if (clips.some((k) => ['hue', 'saturation', 'color', 'luminosity'].includes(k.mode))) {
          b.globalCompositeOperation = 'destination-in';
          b.drawImage(base, 0, 0);
          b.globalCompositeOperation = 'source-over';
        }
        base.width = 0;
      }
      blend(g, c, n.mode, n.opacity);
      c.width = 0;
    }
  }

  const out = fresh();
  await stackUp(nodes, pen(out));
  return out;
}
