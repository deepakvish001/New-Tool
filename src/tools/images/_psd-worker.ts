/** Reads a Photoshop file with ag-psd away from the page. Pictures are only unpacked when they are asked for. */
import { readPsd, initializeCanvas, getLayerImageData, getLayerMaskImageData, getLayerRealMaskImageData, getCompositeImageData } from 'ag-psd';
import type { Layer, Psd, PixelData } from 'ag-psd';

declare const self: { postMessage(m: any, t?: Transferable[]): void; onmessage: ((e: MessageEvent) => void) | null };

export interface Node {
  /** Number of the layer in the file, counted through all groups. */
  id: number;
  name: string;
  /** 'group' has kids; 'adjust' changes what is below it and has no picture. */
  kind: 'group' | 'picture' | 'text' | 'shape' | 'smart' | 'adjust' | 'fill' | 'empty';
  hidden: boolean;
  mode: string;
  /** 0 to 1, with the fill opacity already in it. */
  opacity: number;
  clipping: boolean;
  open: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  /** `solid` = how much the mask hides (1 = fully), `soft` = its soft edge in pixels. */
  masks: { x: number; y: number; w: number; h: number; ground: number; which: 'mask' | 'real'; off: boolean; solid: number; soft: number }[];
  /** An outline that cuts the layer and is not in its pixels yet. */
  path?: Outline;
  effects: string[];
  adjust?: string;
  /** What a fill layer without a picture of its own is filled with. */
  fill?: Fill;
  text?: { text: string; font: string; size: number };
  kids: Node[];
}
type Rgb = [number, number, number];
export interface Outline {
  /** Rows of curves: start point, then two control points and an end point each time. */
  parts: { op: 'exclude' | 'combine' | 'subtract' | 'intersect'; lines: number[][]; evenOdd: boolean }[];
  full: boolean;
  invert: boolean;
}
export type Fill =
  | { type: 'color'; color: Rgb }
  | { type: 'gradient'; style: string; angle: number; scale: number; dx: number; dy: number; reverse: boolean; smooth: number; colors: { at: number; mid: number; v: Rgb }[]; alphas: { at: number; mid: number; v: number }[]; box: [number, number, number, number] | null }
  /** A pattern or a noise gradient, which is not drawn. */
  | { type: 'missing' };
export interface Doc {
  width: number;
  height: number;
  channels: number;
  bits: number;
  mode: string;
  big: boolean;
  dpi: number;
  /** The file holds a picture of all layers together. */
  merged: boolean;
  /** That picture is only a white place holder. */
  hollow: boolean;
  nodes: Node[];
  artboards: number;
}
export interface Pixels {
  data: Uint8ClampedArray<ArrayBuffer>;
  width: number;
  height: number;
}

const MODES = ['Bitmap', 'Grayscale', 'Indexed', 'RGB', 'CMYK', '', '', 'Multichannel', 'Duotone', 'Lab'];
const EFFECTS: Record<string, string> = { dropShadow: 'Drop shadow', innerShadow: 'Inner shadow', outerGlow: 'Outer glow', innerGlow: 'Inner glow', bevel: 'Bevel', solidFill: 'Colour overlay', satin: 'Satin', stroke: 'Stroke', gradientOverlay: 'Gradient overlay', patternOverlay: 'Pattern overlay' };

let psd: Psd | null = null;
let layers: Layer[] = [];

initializeCanvas(
  (w, h) => new OffscreenCanvas(w, h) as unknown as HTMLCanvasElement,
  (w, h) => new ImageData(w, h),
);

/** Any depth to 8 bits for the screen. */
function eight(p: PixelData | undefined): Pixels | null {
  if (!p || !p.width || !p.height) return null;
  const s = p.data;
  if (s instanceof Uint8ClampedArray) return { data: s as any, width: p.width, height: p.height };
  const d = new Uint8ClampedArray(s.length);
  if (s instanceof Float32Array) {
    // 32 bits per channel hold light, not screen values.
    for (let i = 0; i < s.length; i++) d[i] = i % 4 === 3 ? s[i] * 255 : Math.pow(Math.max(0, s[i]), 1 / 2.2) * 255;
  } else if (s instanceof Uint16Array) for (let i = 0; i < s.length; i++) d[i] = s[i] >> 8;
  else d.set(s);
  return { data: d, width: p.width, height: p.height };
}

/** Files with 32 bits hold light and not screen values, also in the colours of fills. */
const glow = (v: Rgb): Rgb => v.map((x) => Math.max(0, x / 255) ** (1 / 2.2) * 255) as Rgb;
/** Any kind of colour in the file as red, green and blue. */
function rgb(c: any): Rgb {
  if (!c) return [0, 0, 0];
  if ('r' in c) return psd?.bitsPerChannel === 32 ? glow([c.r, c.g, c.b]) : [c.r, c.g, c.b];
  if ('fr' in c) return glow([c.fr * 255, c.fg * 255, c.fb * 255]);
  if ('h' in c) {
    const f = (n: number) => {
      const k = (n + c.h * 6) % 6;
      return (c.b - c.b * c.s * Math.max(0, Math.min(k, 4 - k, 1))) * 255;
    };
    return [f(5), f(3), f(1)];
  }
  if ('c' in c) return [c.c, c.m, c.y].map((x: number) => 255 - Math.min(255, (x * (255 - c.k)) / 255 + c.k)) as Rgb;
  if ('k' in c) return [255 - c.k, 255 - c.k, 255 - c.k];
  if ('l' in c) {
    // L from 0 to 1, a and b from -1 to 1.
    const y = (c.l * 100 + 16) / 116;
    const f = (t: number) => (t ** 3 > 0.008856 ? t ** 3 : (t - 16 / 116) / 7.787);
    const [X, Y, Z] = [f(y + (c.a * 128) / 500) * 0.9642, f(y), f(y - (c.b * 128) / 200) * 0.8249];
    const g = (v: number) => 255 * Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));
    return [g(3.1339 * X - 1.6169 * Y - 0.4906 * Z), g(-0.9788 * X + 1.9161 * Y + 0.0335 * Z), g(0.0719 * X - 0.229 * Y + 1.4052 * Z)];
  }
  return [0, 0, 0];
}

function outline(l: Layer): Outline | undefined {
  const m = l.vectorMask;
  if (!m || m.disable) return;
  const parts: Outline['parts'] = [];
  for (const p of m.paths) {
    const k = p.knots.map((x) => x.points);
    if (k.length < 2) continue;
    const line = [k[0][2], k[0][3]];
    k.forEach((a, i) => {
      const b = k[(i + 1) % k.length];
      line.push(a[4], a[5], b[0], b[1], b[2], b[3]);
    });
    // Without a command of its own, a line belongs to the shape before it: the hole of a ring, for example.
    if (p.operation || !parts.length) parts.push({ op: p.operation ?? 'combine', lines: [line], evenOdd: p.fillRule === 'even-odd' });
    else parts[parts.length - 1].lines.push(line);
  }
  return { parts, full: !!m.fillStartsWithAllPixels, invert: !!m.invert };
}

function filling(l: Layer, cut?: Outline): Fill | undefined {
  const f = l.vectorFill as any;
  if (!f) return;
  if (f.type === 'color') return { type: 'color', color: rgb(f.color) };
  if (f.type !== 'solid' || !f.colorStops?.length) return { type: 'missing' };
  const pts = cut?.parts.flatMap((p) => p.lines.flat()) ?? [];
  let box: [number, number, number, number] | null = null;
  if (pts.length && f.align !== false) {
    const xs = pts.filter((_, i) => !(i % 2));
    const ys = pts.filter((_, i) => i % 2);
    box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  }
  const stops = (list: any[], v: (s: any) => any) => list.map((s) => ({ at: s.location, mid: s.midpoint ?? 0.5, v: v(s) })).sort((a, b) => a.at - b.at);
  return { type: 'gradient', style: f.style ?? 'linear', angle: f.angle ?? 0, scale: f.scale ?? 1, dx: f.offset?.x ?? 0, dy: f.offset?.y ?? 0, reverse: !!f.reverse, smooth: f.smoothness ?? 1, colors: stops(f.colorStops, (s) => rgb(s.color)), alphas: stops(f.opacityStops ?? [], (s) => s.opacity ?? 1), box };
}

function node(l: Layer): Node {
  const id = layers.push(l) - 1;
  const w = Math.max(0, (l.right ?? 0) - (l.left ?? 0));
  const h = Math.max(0, (l.bottom ?? 0) - (l.top ?? 0));
  const fx = l.effects && !l.effects.disabled ? Object.entries(EFFECTS).filter(([k]) => [(l.effects as any)[k]].flat().some((e: any) => e && e.enabled !== false)).map(([, v]) => v) : [];
  const cut = outline(l);
  const mask = (m: Layer['mask'], which: 'mask' | 'real') => (m && (m.right ?? 0) >= (m.left ?? 0) ? [{ x: m.left ?? 0, y: m.top ?? 0, w: (m.right ?? 0) - (m.left ?? 0), h: (m.bottom ?? 0) - (m.top ?? 0), ground: m.defaultColor ?? 0, which, off: !!m.disabled, solid: m.fromVectorData ? 1 : (m.userMaskDensity ?? 1), soft: m.fromVectorData ? 0 : (m.userMaskFeather ?? 0) }] : []);
  const style = l.text?.styleRuns?.[0]?.style ?? l.text?.style;
  return {
    id,
    name: l.name ?? '',
    kind: l.children ? 'group' : l.adjustment ? 'adjust' : l.text ? 'text' : l.placedLayer ? 'smart' : l.vectorFill && l.vectorMask ? 'shape' : l.vectorFill ? 'fill' : w && h ? 'picture' : 'empty',
    hidden: !!l.hidden,
    mode: l.blendMode ?? 'normal',
    opacity: (l.opacity ?? 1) * (l.fillOpacity ?? 1),
    clipping: !!l.clipping,
    open: l.opened !== false,
    x: l.left ?? 0,
    y: l.top ?? 0,
    w,
    h,
    // A mask made from an outline has the mask painted by hand in it already.
    masks: l.mask?.fromVectorData ? mask(l.mask, 'mask') : [...mask(l.mask, 'mask'), ...mask(l.realMask, 'real')],
    path: l.mask?.fromVectorData || (l.vectorFill && w && h) ? undefined : cut,
    effects: fx,
    adjust: l.adjustment?.type,
    fill: w && h ? undefined : filling(l, cut),
    text: l.text ? { text: l.text.text.replace(/\r\n?|\u0003/g, '\n'), font: style?.font?.name ?? '', size: style?.fontSize ?? 0 } : undefined,
    // The file counts from the bottom, the list on the page begins at the top.
    kids: (l.children ?? []).map(node),
  };
}

async function open(file: Blob): Promise<Doc> {
  const bytes = await file.arrayBuffer();
  const v = new DataView(bytes);
  const s = String.fromCharCode(...new Uint8Array(bytes, 0, Math.min(4, bytes.byteLength)));
  if (!bytes.byteLength) throw new Error('empty');
  if (s !== '8BPS') throw new Error('notpsd');
  if (bytes.byteLength < 26) throw new Error('damaged');
  const mode = v.getUint16(24);
  if (![0, 1, 2, 3, 4].includes(mode)) throw new Error(`mode:${MODES[mode] || mode}`);
  layers = [];
  psd = readPsd(bytes, { useRawData: true, skipThumbnail: true, skipLinkedFilesData: true, totalMemoryLimit: undefined });
  const r = psd.imageResources?.resolutionInfo;
  const dpi = r ? r.horizontalResolution * (r.horizontalResolutionUnit === 'PPCM' ? 2.54 : 1) : 72;
  const nodes = (psd.children ?? []).map(node);
  return {
    width: psd.width,
    height: psd.height,
    channels: psd.channels ?? 3,
    bits: psd.bitsPerChannel ?? 8,
    mode: MODES[mode],
    big: v.getUint16(4) === 2,
    dpi: dpi > 0 && dpi < 20000 ? Math.round(dpi * 100) / 100 : 72,
    merged: !!psd.rawCompositeData?.length,
    hollow: psd.imageResources?.versionInfo?.hasRealMergedData === false,
    nodes,
    artboards: layers.filter((l) => l.artboard).length,
  };
}

/** The small JPEG that Photoshop puts into the file for the file list. */
async function thumb(file: Blob): Promise<Blob | null> {
  const b = new Uint8Array(await file.slice(0, 8 << 20).arrayBuffer());
  const v = new DataView(b.buffer);
  let at = 26;
  at += 4 + v.getUint32(at);
  const end = Math.min(b.length, at + 4 + v.getUint32(at));
  at += 4;
  while (at + 12 < end && v.getUint32(at) === 0x3842494d) {
    const id = v.getUint16(at + 4);
    const name = b[at + 6] + 1;
    at += 6 + name + (name % 2);
    const size = v.getUint32(at);
    at += 4;
    if (id === 1036 && v.getUint32(at) === 1) return new Blob([b.slice(at + 28, at + size)], { type: 'image/jpeg' });
    at += size + (size % 2);
  }
  return null;
}

self.onmessage = async (ev) => {
  const m = ev.data;
  const post = (x: any, t: Transferable[] = []) => self.postMessage({ id: m.id, ...x }, t);
  try {
    if (m.type === 'open') post({ ok: await open(m.file) });
    else if (m.type === 'thumb') post({ ok: await thumb(m.file).catch(() => null) });
    else {
      const l = layers[m.layer];
      const p = eight(m.type === 'merged' ? getCompositeImageData(psd!) : m.type === 'mask' ? getLayerMaskImageData(l) : m.type === 'real' ? getLayerRealMaskImageData(l) : getLayerImageData(l));
      post({ ok: p }, p ? [p.data.buffer] : []);
    }
  } catch (e: any) {
    post({ fail: e instanceof RangeError || /memory|allocation/i.test(String(e?.message)) ? 'memory' : String(e?.message ?? e) });
  }
};
