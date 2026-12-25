/** Exam form kit: one uploaded picture per slot. Decoding, automatic crop, rendering to the exact size and the pass/fail checks. */
import { clamp, createCanvas } from '../../lib/ui';
import { decodeImage, decodedToCanvas } from '../images/_a-decode';
import { alphaBounds, cropCanvas, ctx2d, resizeHQ } from '../images/_a-img';
import { colorKey, composeOver, detectBorderColor, extractInk, toHex } from '../images/_a-bg';
import type { CropRect } from '../images/_a-crop';
import { dmy, drawStrip, encodeToRange, kb, rotate90, safeBand, toPx } from './_exam-engine';
import { kbText, rangeText } from './_exam-form';
import type { SlotCfg } from './_kit-exam-data';

export interface Look {
  /** Photos: replace a plain background with white. */
  white: boolean;
  tol: number;
  bright: number;
  strip: boolean;
  /** Ink: turn paper to pure white. */
  clean: boolean;
  sens: number;
  ink: 'keep' | 'black' | 'blue';
  /** Crop keeps the exact output shape. Off: the picture is fitted with margins. */
  lock: boolean;
}
export interface Check {
  label: string;
  state: 'ok' | 'warn' | 'bad';
  yours: string;
  limit: string;
}
export interface Output {
  blob: Blob;
  url: string;
  w: number;
  h: number;
  dpi: number;
  checks: Check[];
  notes: { text: string; kind: 'info' | 'warn' | 'error' }[];
  state: Check['state'];
}
export interface Shot {
  cfg: SlotCfg;
  file: File | null;
  /** Source as decoded, and the same picture after rotation. */
  raw: HTMLCanvasElement | null;
  base: HTMLCanvasElement | null;
  turns: number;
  rect: CropRect;
  /** The user moved the crop, so keep it when limits change. */
  touched: boolean;
  look: Look;
  out: Output | null;
  error: string;
  busy: boolean;
  seq: number;
}
export interface StripText {
  name: string;
  date: string;
}

export const defaultLook = (c: SlotCfg): Look => ({
  white: false, tol: 30, bright: 0, strip: !!c.strip,
  clean: c.kind === 'signature' || c.kind === 'document', sens: 50, ink: 'keep',
  lock: c.kind === 'photo' || c.kind === 'thumb',
});
export const newShot = (cfg: SlotCfg): Shot => ({
  cfg, file: null, raw: null, base: null, turns: 0, rect: { x: 0, y: 0, w: 1, h: 1 }, touched: false,
  look: defaultLook(cfg), out: null, error: '', busy: false, seq: 0,
});

export async function openPicture(file: File, max = 2600): Promise<HTMLCanvasElement> {
  const dec = await decodeImage(file).catch(() => {
    throw new Error(`${file.name} could not be opened as a picture. Try a JPG or PNG.`);
  });
  try {
    const s = Math.min(1, max / Math.max(dec.width, dec.height));
    const c = createCanvas(dec.width * s, dec.height * s);
    const g = ctx2d(c);
    g.fillStyle = '#ffffff'; // transparent PNGs become black in a JPG otherwise
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(decodedToCanvas(dec, c.width, c.height), 0, 0);
    return c;
  } finally {
    dec.release();
  }
}

export function setSource(s: Shot, file: File, raw: HTMLCanvasElement) {
  dropOutput(s);
  Object.assign(s, { file, raw, base: raw, turns: 0, touched: false, error: '' });
  s.rect = autoRect(s);
}
export function clearShot(s: Shot) {
  s.seq++;
  dropOutput(s);
  Object.assign(s, { file: null, raw: null, base: null, turns: 0, touched: false, error: '', busy: false, look: defaultLook(s.cfg) });
}
export function turn(s: Shot) {
  if (!s.raw) return;
  s.turns = (s.turns + 1) % 4;
  s.base = rotate90(s.raw, s.turns);
  s.touched = false;
  s.rect = autoRect(s);
}
function dropOutput(s: Shot) {
  if (s.out) URL.revokeObjectURL(s.out.url);
  s.out = null;
}

// --- geometry ------------------------------------------------------------------
const STRIP = 0.16;
export function geometry(cfg: SlotCfg, look: Look, text: StripText) {
  const dpi = Number.isFinite(cfg.dpi) && cfg.dpi >= 30 ? clamp(cfg.dpi, 30, 1200) : 200;
  if (!(cfg.w > 0) || !(cfg.h > 0)) throw new Error('Enter a width and height greater than zero in step 1.');
  const W = toPx(cfg.w, cfg.unit, dpi);
  const H = toPx(cfg.h, cfg.unit, dpi);
  if (W < 10 || H < 10) throw new Error('That size is smaller than 10 pixels. Check the unit in step 1.');
  if (W > 6000 || H > 6000) throw new Error('That size is above 6000 pixels. Check the unit and DPI in step 1.');
  const lines = cfg.kind === 'photo' && look.strip ? [text.name.trim(), text.date ? dmy(text.date) : ''].filter(Boolean) : [];
  const strip = lines.length ? Math.round(H * STRIP) : 0;
  return { dpi, W, H, lines, strip, PH: H - strip };
}
export function aspectOf(s: Shot, text: StripText): number | null {
  if (!s.look.lock) return null;
  try {
    const g = geometry(s.cfg, s.look, text);
    return g.W / g.PH;
  } catch {
    return null;
  }
}

/** Largest box of the given shape inside the picture. */
function biggest(W: number, H: number, a: number) {
  return W / H > a ? { w: H * a, h: H } : { w: W, h: W / a };
}
const into = (r: CropRect, W: number, H: number): CropRect => {
  const w = Math.min(W, r.w);
  const h = Math.min(H, r.h);
  return { w, h, x: clamp(r.x, 0, W - w), y: clamp(r.y, 0, H - h) };
};

/** First guess for the crop: head and shoulders for photos, the ink for everything else. */
export function autoRect(s: Shot, text: StripText = { name: '', date: '' }): CropRect {
  const b = s.base!;
  const a = aspectOf(s, text);
  return s.cfg.kind === 'photo' ? photoRect(b, a ?? s.cfg.w / s.cfg.h) : inkRect(b, a) ?? (a ? centred(b, a, 0.5) : { x: 0, y: 0, w: b.width, h: b.height });
}
function centred(b: HTMLCanvasElement, a: number, yShare: number): CropRect {
  const m = biggest(b.width, b.height, a);
  return { ...m, x: (b.width - m.w) / 2, y: (b.height - m.h) * yShare };
}

const topEdge = (c: HTMLCanvasElement) => cropCanvas(c, 0, 0, c.width, Math.max(1, Math.round(c.height * 0.35)));
function edgeSeeds(c: HTMLCanvasElement) {
  const seeds: { x: number; y: number }[] = [];
  for (let x = 0; x < c.width; x += 2) seeds.push({ x, y: 0 });
  for (let y = 0; y < c.height * 0.6; y += 2) seeds.push({ x: 0, y }, { x: c.width - 1, y });
  return seeds;
}
const cutOut = (c: HTMLCanvasElement, tol: number) =>
  colorKey(c, detectBorderColor(topEdge(c)), { tol: tol * 0.45, soft: 0.06, contiguous: true, seeds: edgeSeeds(c) });

/** Finds the person against a plain wall: centres on the head and leaves a little room above the hair. */
function photoRect(b: HTMLCanvasElement, a: number): CropRect {
  const k = Math.min(1, 240 / Math.max(b.width, b.height));
  const c = cutOut(resizeHQ(b, b.width * k, b.height * k), 0.3);
  const { width: w, height: hh } = c;
  const d = ctx2d(c, true).getImageData(0, 0, w, hh).data;
  const rows: { n: number; mid: number }[] = [];
  let area = 0;
  for (let y = 0; y < hh; y++) {
    let n = 0;
    let sum = 0;
    for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 140) { n++; sum += x; }
    rows.push({ n, mid: n ? sum / n : w / 2 });
    area += n;
  }
  const top = rows.findIndex((r, y) => r.n > w * 0.05 && (rows[y + 3]?.n ?? 0) > w * 0.05);
  const share = area / (w * hh);
  if (top <= 1 || share < 0.08 || share > 0.85 || top > hh * 0.6) return centred(b, a, 0.18);
  const head = rows.slice(top, top + Math.max(4, Math.round((hh - top) * 0.3)));
  const cx = head.reduce((t, r) => t + r.mid, 0) / head.length / k;
  const y0 = top / k;
  const max = biggest(b.width, b.height, a);
  const h = Math.min(max.h, (b.height - y0) / 0.9);
  return into({ x: cx - (h * a) / 2, y: y0 - h * 0.1, w: h * a, h }, b.width, b.height);
}

/** Box around the pen or ink-pad marks, widened to the locked shape when there is one. */
export function inkRect(b: HTMLCanvasElement, a: number | null): CropRect | null {
  const k = Math.min(1, 900 / Math.max(b.width, b.height));
  const m = alphaBounds(extractInk(resizeHQ(b, b.width * k, b.height * k), { sensitivity: 0.4, smooth: 0.2, fixLight: true, color: null }), 90);
  if (!m || m.w < 4 || m.h < 4) return null;
  const pad = Math.max(m.w, m.h) * (a ? 0.1 : 0.05);
  let r = { x: (m.x - pad) / k, y: (m.y - pad) / k, w: (m.w + pad * 2) / k, h: (m.h + pad * 2) / k };
  if (!a) {
    const x = Math.max(0, r.x);
    const y = Math.max(0, r.y);
    return { x, y, w: Math.min(b.width, r.x + r.w) - x, h: Math.min(b.height, r.y + r.h) - y };
  }
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const h = Math.min(Math.max(r.h, r.w / a), biggest(b.width, b.height, a).h);
  r = { x: cx - (h * a) / 2, y: cy - h / 2, w: h * a, h };
  return into(r, b.width, b.height);
}

// --- rendering -------------------------------------------------------------------
function draw(s: Shot, text: StripText): HTMLCanvasElement {
  const { cfg, look: v, rect: r } = s;
  const { W, H, PH, lines, strip } = geometry(cfg, v, text);
  const photo = cfg.kind === 'photo';
  let c = cropCanvas(s.base!, r.x, r.y, r.w, r.h);
  let edge = '#ffffff';
  if (!photo && v.clean) {
    // Work at up to twice the output size so thin strokes survive.
    const k = Math.min(1, (Math.max(W, PH) * 2) / Math.max(c.width, c.height));
    if (k < 1) c = resizeHQ(c, c.width * k, c.height * k);
    const ink: [number, number, number] | null = v.ink === 'black' ? [17, 17, 17] : v.ink === 'blue' ? [16, 32, 110] : null;
    c = composeOver(extractInk(c, { sensitivity: v.sens / 100, smooth: 0.4, fixLight: true, color: ink }), '#ffffff');
  } else if (photo && v.white) {
    const k = Math.min(1, 1600 / Math.max(c.width, c.height));
    if (k < 1) c = resizeHQ(c, c.width * k, c.height * k);
    edge = cfg.bgColor ?? '#ffffff';
    c = composeOver(cutOut(c, v.tol / 100), edge);
  } else if (!v.lock) edge = toHex(detectBorderColor(c));

  const o = createCanvas(W, H);
  const g = ctx2d(o);
  g.fillStyle = edge;
  g.fillRect(0, 0, W, H);
  g.imageSmoothingQuality = 'high';
  if (photo && v.bright) g.filter = `brightness(${100 + v.bright}%)`;
  if (v.lock) g.drawImage(resizeHQ(c, W, PH), 0, 0);
  else {
    const k = Math.min(W / c.width, PH / c.height);
    const t = resizeHQ(c, Math.max(1, c.width * k), Math.max(1, c.height * k));
    g.drawImage(t, Math.round((W - t.width) / 2), Math.round((PH - t.height) / 2));
  }
  g.filter = 'none';
  if (strip) drawStrip(g, 0, PH, W, strip, lines);
  return o;
}

/** Darkest channel average of the two top corners: a quick test for a plain light background. */
function cornerLight(c: HTMLCanvasElement): number {
  const n = Math.max(2, Math.round(Math.min(c.width, c.height) * 0.08));
  let min = 255;
  for (const x of [0, c.width - n]) {
    const d = ctx2d(c, true).getImageData(x, 0, n, n).data;
    const t = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) t[j] += d[i + j];
    min = Math.min(min, ...t.map((v) => v / (n * n)));
  }
  return min;
}

/** Render, compress and check one slot. Returns false when a newer run replaced this one. */
export async function processShot(s: Shot, text: StripText): Promise<boolean> {
  if (!s.base) return false;
  const my = ++s.seq;
  s.busy = true;
  const { cfg, look } = s;
  try {
    const { W, H, dpi } = geometry(cfg, look, text);
    const min = Number.isFinite(cfg.minKB) ? Math.max(0, cfg.minKB) : 0;
    const max = cfg.maxKB;
    if (!Number.isFinite(max) || max <= 0) throw new Error('Enter the maximum file size in KB in step 1.');
    if (min > max) throw new Error('The minimum KB is larger than the maximum KB. Correct it in step 1.');
    const c = draw(s, text);
    const { lo, hi } = safeBand(min, max);
    const fit = await encodeToRange(c, lo, hi, dpi);
    if (my !== s.seq) return false;
    const size = fit.blob.size;
    const r = cfg.range;
    const pxOk = !r || (W >= r.minW && H >= r.minH && W <= (r.maxW ?? Infinity) && H <= (r.maxH ?? Infinity));
    const checks: Check[] = [
      { label: 'Pixels', state: pxOk ? 'ok' : 'bad', yours: `${W} × ${H}`, limit: r ? rangeText(r) : `${W} × ${H} px` },
      { label: 'File size', state: size >= min * 1000 && size <= max * 1024 ? 'ok' : 'bad', yours: kb(size), limit: kbText(min, max) },
    ];
    const notes: Output['notes'] = [];
    if (cfg.whiteBg && cfg.kind === 'photo') {
      const ok = cornerLight(c) >= 215;
      checks.push({ label: 'Background', state: ok ? 'ok' : 'warn', yours: ok ? 'Light' : 'Dark or coloured', limit: 'Plain, light' });
      if (!ok && !look.white) notes.push({ kind: 'warn', text: 'The background looks dark or coloured. Turn on “Make the background white”, or take the photo against a white wall.' });
    }
    if (cfg.kind !== 'photo' && guessByLook(s.base) === 'photo') notes.push({ kind: 'warn', text: `This looks like a photo, not a ${cfg.label.toLowerCase()}. If it is in the wrong place, move it with the menu below.` });
    if (!fit.ok) notes.push({ kind: 'error', text: `Even the lowest quality is above ${max} KB at this size. Use fewer pixels or a higher limit in step 1.` });
    else if (fit.quality < 0.35) notes.push({ kind: 'warn', text: 'This needed strong compression, so the picture may look blocky.' });
    if (look.lock && s.rect.w < W * 0.7) notes.push({ kind: 'warn', text: `The crop is only ${Math.round(s.rect.w)} px wide and is being enlarged to ${W} px. A closer or larger original will look sharper.` });
    if (cfg.kind === 'photo' && look.strip && !text.name.trim()) notes.push({ kind: 'info', text: 'Type your name below to add it to the strip.' });
    if (fit.padded) notes.push({ kind: 'info', text: `The picture needs only ${kb(size - fit.padded)}, so an invisible comment was added to reach the minimum size. The picture is unchanged.` });
    dropOutput(s);
    s.out = {
      blob: fit.blob, url: URL.createObjectURL(fit.blob), w: W, h: H, dpi, checks, notes,
      state: checks.some((k) => k.state === 'bad') ? 'bad' : checks.some((k) => k.state === 'warn') ? 'warn' : 'ok',
    };
    s.error = '';
  } catch (e) {
    if (my !== s.seq) return false;
    dropOutput(s);
    s.error = e instanceof Error ? e.message : String(e);
  }
  s.busy = false;
  return true;
}

/** Rough look at a picture without a helpful name, from its colour and from where the ink sits on the paper. */
export function guessByLook(c: HTMLCanvasElement): 'photo' | 'signature' | 'thumb' | 'doc' {
  const k = Math.min(1, 240 / Math.max(c.width, c.height));
  const t = resizeHQ(c, c.width * k, c.height * k);
  const n = t.width * t.height;
  const d = ctx2d(t, true).getImageData(0, 0, t.width, t.height).data;
  let colour = 0;
  for (let i = 0; i < d.length; i += 4) if (Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) > 45) colour++;
  if (colour / n > 0.12) return t.width / t.height > 1.6 ? 'doc' : 'photo';
  const ink = extractInk(t, { sensitivity: 0.4, smooth: 0.2, fixLight: true, color: null });
  const b = alphaBounds(ink, 90);
  if (!b || (b.w > t.width * 0.75 && b.h > t.height * 0.7)) return 'doc';
  const a = ctx2d(ink, true).getImageData(b.x, b.y, b.w, b.h).data;
  let marks = 0;
  for (let i = 3; i < a.length; i += 4) if (a[i] > 90) marks++;
  const shape = b.w / b.h;
  if (shape > 0.5 && shape < 1.5 && marks / (b.w * b.h) > 0.25) return 'thumb';
  return shape > 1.5 && b.h < t.height * 0.6 ? 'signature' : 'doc';
}
