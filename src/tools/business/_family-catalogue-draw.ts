/** Pages of the product catalogue, drawn with the surfaces of the document studio: to a canvas for preview and pictures, to a PDF. */
import { jsPDF } from 'jspdf';
import { createCanvas } from '../../lib/ui';
import { CanvasSurf, PdfSurf, on, shade, tint, wrap, type Surf, type Txt } from '../documents/_docs-draw';
import { qrMatrix } from '../documents/_docs-studio';
import { rupees, waLink, waNumber } from './_kit-shop-core';
import type { Product, Shop } from './_family-catalogue';

export type Photo = ImageBitmap | HTMLImageElement | HTMLCanvasElement;
export type PageDef = { kind: 'cover' } | { kind: 'items'; cat: string; items: Product[]; n: number; total: number };
/** Page sizes in mm: width, height, margin, header, footer, text scale. */
const SIZE = { a4: [210, 297, 10, 17, 11, 1], square: [150, 150, 7, 13, 8, 0.86], phone: [108, 192, 6, 12, 8, 0.8] } as const;
const GRID: Record<Shop['page'], Record<string, [number, number]>> = {
  a4: { '1': [1, 1], '2': [1, 2], '4': [2, 2], '6': [2, 3], '9': [3, 3], list: [1, 11] },
  square: { '1': [1, 1], '2': [2, 1], '4': [2, 2], '6': [3, 2], '9': [3, 3], list: [1, 6] },
  phone: { '1': [1, 1], '2': [1, 2], '4': [2, 2], '6': [2, 3], '9': [3, 3], list: [1, 9] },
};
export const pageSize = (s: Shop): [number, number] => [SIZE[s.page][0], SIZE[s.page][1]];
const W = {
  en: { cat: 'Product catalogue', order: 'Order on WhatsApp', short: 'Order', scan: 'Scan to order on WhatsApp', ask: 'Ask for the price', code: 'Code', sizes: 'Sizes', off: (n: number) => `${n}% off`, hi: (p: string) => `Hello, I would like to order: ${p}`, hello: 'Hello, I have seen your catalogue.' },
  hi: { cat: 'प्रोडक्ट कैटलॉग', order: 'WhatsApp पर ऑर्डर करें', short: 'ऑर्डर', scan: 'WhatsApp पर ऑर्डर के लिए स्कैन करें', ask: 'दाम पूछें', code: 'कोड', sizes: 'साइज़', off: (n: number) => `${n}% छूट`, hi: (p: string) => `नमस्ते, मुझे यह ऑर्डर करना है: ${p}`, hello: 'नमस्ते, मैंने आपका कैटलॉग देखा।' },
};
const collate = (a: string, b: string) => a.localeCompare(b, 'en-IN', { numeric: true });
/** Products by page. With categories each one starts on a new page. */
export function pagesOf(shop: Shop, list: Product[]): PageDef[] {
  const show = list.filter((p) => !p.hide);
  const [c, r] = GRID[shop.page][shop.per];
  const per = c * r;
  const cats = shop.byCat ? [...new Set(show.map((p) => p.cat.trim()))].sort((a, b) => (a && b ? collate(a, b) : a ? -1 : b ? 1 : 0)) : [''];
  const out: Extract<PageDef, { kind: 'items' }>[] = [];
  for (const cat of cats) {
    const l = shop.byCat ? show.filter((p) => p.cat.trim() === cat) : show;
    for (let i = 0; i < l.length; i += per) out.push({ kind: 'items', cat, items: l.slice(i, i + per), n: 0, total: 0 });
  }
  out.forEach((p, i) => ((p.n = i + 1), (p.total = out.length)));
  return [...(shop.cover ? [{ kind: 'cover' } as PageDef] : []), ...out];
}
export const orderLink = (shop: Shop, p?: Product) => {
  const w = W[shop.lang];
  if (!p) return waLink(shop.phone, w.hello);
  return waLink(shop.phone, w.hi([p.name, p.code && `(${w.code} ${p.code})`, shop.prices && p.price ? rupees(p.price) : ''].filter(Boolean).join(' ')));
};
interface Ctx {
  photo: (id: string) => Photo | undefined;
  /** Only in a PDF. */
  link?: (x: number, y: number, w: number, h: number, url: string) => void;
}
const OFF = (p: Product) => (p.price && p.mrp > p.price ? Math.floor(((p.mrp - p.price) / p.mrp) * 100) : 0);

function picture(s: Surf, shop: Shop, p: Product, c: Ctx, x: number, y: number, w: number, h: number) {
  const im = p.pic ? c.photo(p.pic) : undefined;
  s.rect(x, y, w, h, { fill: im && shop.fit === 'contain' ? '#ffffff' : '#f3f3f4' });
  if (im) s.img(im as any, x, y, w, h, { fit: shop.fit });
  else s.text(([...(p.name || p.code).trim()][0] ?? '?').toUpperCase(), x + w / 2, y + h / 2 + Math.min(w, h) * 0.12, { z: Math.min(w, h) * 0.95, b: true, c: '#c9c9cf', al: 'c' });
  const off = shop.prices && shop.mrp ? OFF(p) : 0;
  if (off) {
    const bw = Math.min(w * 0.38, 22);
    const bh = bw * 0.33;
    s.rect(x, y + bh * 0.4, bw, bh, { fill: '#c62828' });
    s.text(W[shop.lang].off(off), x + bw / 2, y + bh * 1.12, { z: bh * 1.75, b: true, c: '#ffffff', al: 'c', max: bw * 0.9 });
  }
}
/** Price in the shop colour with the MRP crossed out after it. Returns the width used. */
function prices(s: Surf, shop: Shop, p: Product, x: number, y: number, w: number, z: number, al: 'l' | 'r' = 'l') {
  const main = p.price || p.mrp;
  const ink = shade(shop.color, 0.12);
  if (!main) return s.text(W[shop.lang].ask, x, y, { z: z * 0.72, c: '#56666f', al, max: w });
  const mrp = shop.mrp && p.price && p.mrp > p.price ? rupees(p.mrp) : '';
  const t: Txt = { z, b: true, c: ink, al, max: mrp ? w * 0.6 : w };
  const used = s.text(rupees(main), x, y, t);
  if (mrp) {
    const u: Txt = { z: z * 0.66, c: '#7b8890', max: w - used - 2.2 };
    const x2 = al === 'l' ? x + used + 2 : x;
    const y2 = al === 'l' ? y : y + z * 0.36;
    const m = s.text(mrp, x2, y2, { ...u, al });
    const at = al === 'l' ? x2 : x2 - m;
    s.line(at - 0.4, y2 - z * 0.075, at + m + 0.4, y2 - z * 0.075, '#7b8890', 0.25);
  }
}
function button(s: Surf, shop: Shop, p: Product, c: Ctx, x: number, y: number, w: number, h: number) {
  s.rect(x, y, w, h, { fill: '#128c4a', r: h / 2 });
  s.text(w > 34 ? W[shop.lang].order : W[shop.lang].short, x + w / 2, y + h * 0.68, { z: h * 1.62, b: true, c: '#ffffff', al: 'c', max: w * 0.86 });
  c.link!(x, y, w, h, orderLink(shop, p));
}
function lines(s: Surf, t: string, x: number, y: number, w: number, o: Txt, max: number): number {
  const step = (o.z ?? 10) * 0.3528 * 1.28;
  const all = wrap(t, w, o);
  all.slice(0, max).forEach((l, i) => s.text(i === max - 1 && all.length > max ? `${l.replace(/.{0,2}$/u, '')}…` : l, x, y + step * (i + 0.8), o));
  return Math.min(all.length, max) * step;
}

function card(s: Surf, shop: Shop, p: Product, c: Ctx, x: number, y: number, w: number, h: number) {
  const l = W[shop.lang];
  const big = shop.per === '1' || shop.per === '2';
  const side = w > h * 1.2;
  s.rect(x, y, w, h, { fill: '#ffffff', stroke: '#dcdfe2', lw: 0.25 });
  const pad = Math.min(4, w * 0.045);
  const inner = side ? w * 0.5 - pad * 2 : w - pad * 2;
  const z = Math.max(6.6, Math.min(big ? 19 : 15, inner * 0.155 + 1.6));
  const name: Txt = { z, b: true, c: '#1d2a32' };
  const sub: Txt = { z: Math.max(5.6, z * 0.68), c: '#56666f' };
  const step = (o: Txt) => (o.z ?? 10) * 0.3528 * 1.28;
  // A small box has no room for a button and two lines of details: the photo comes first.
  const tight = h < 46;
  const info = [shop.codes && p.code ? `${l.code}: ${p.code}` : '', p.sizes ? `${l.sizes}: ${p.sizes}` : ''].filter(Boolean);
  const meta = tight && info.length > 1 ? [`${p.code}.  ${p.sizes}`] : info;
  const descMax = shop.per === '1' ? 6 : big ? 4 : shop.per === '4' ? 2 : 0;
  const nName = Math.min(2, wrap(p.name, inner, name).length);
  const nMeta = meta.reduce((a, t) => a + Math.min(shop.per === '9' ? 1 : 2, wrap(t, inner, sub).length), 0);
  const nDesc = p.desc ? Math.min(descMax, wrap(p.desc, inner, sub).length) : 0;
  const zp = z * 1.18;
  const hp = shop.prices ? zp * 0.3528 * 1.35 : 0;
  const link = !!c.link && shop.order && !!waNumber(shop.phone);
  const hb = link && !tight ? Math.max(4.6, Math.min(8, z * 0.52)) : 0;
  const text = nName * step(name) + (nMeta + nDesc) * step(sub) + hp + (hb ? hb + pad * 0.6 : 0) + pad * 1.5;
  let ty: number;
  let tx = x + pad;
  if (side) {
    picture(s, shop, p, c, x, y, w * 0.5, h);
    tx = x + w * 0.5 + pad;
    ty = y + Math.max(pad, (h - text) / 2);
  } else {
    const ph = Math.max(h * 0.35, h - text);
    picture(s, shop, p, c, x, y, w, ph);
    ty = y + ph + pad * 0.6;
  }
  ty += lines(s, p.name, tx, ty, inner, name, 2);
  for (const t of meta) ty += lines(s, t, tx, ty, inner, sub, shop.per === '9' ? 1 : 2);
  if (nDesc) ty += lines(s, p.desc, tx, ty, inner, sub, descMax);
  if (shop.prices) prices(s, shop, p, tx, ty + zp * 0.3528 * 0.98, inner, zp), (ty += hp);
  if (link && tight) c.link!(x, y, w, h, orderLink(shop, p));
  if (hb) button(s, shop, p, c, tx, side ? ty + pad * 0.6 : y + h - hb - pad * 0.7, Math.min(inner, 62), hb);
}
function rowItem(s: Surf, shop: Shop, p: Product, c: Ctx, x: number, y: number, w: number, h: number, k: number) {
  const l = W[shop.lang];
  const ph = h - 2.4;
  picture(s, { ...shop, mrp: false }, p, c, x, y + 1.2, ph, ph);
  const right = shop.prices ? w * 0.22 : 0;
  const link = !!c.link && shop.order && !!waNumber(shop.phone);
  const mid = w - ph - right - 5;
  const z = 11.5 * k + (shop.page === 'a4' ? 0 : 0.6);
  let ty = y + 1.4;
  ty += lines(s, p.name, x + ph + 3, ty, mid, { z, b: true, c: '#1d2a32' }, shop.page === 'phone' ? 2 : 1);
  const meta = [shop.codes && p.code ? `${l.code}: ${p.code}` : '', p.sizes ? `${l.sizes}: ${p.sizes}` : '', p.desc].filter(Boolean).join('.  ');
  if (meta) lines(s, meta, x + ph + 3, ty, mid, { z: z * 0.76, c: '#56666f' }, Math.max(1, Math.floor((y + h - 1.6 - ty) / (z * 0.76 * 0.3528 * 1.28))));
  if (shop.prices) prices(s, shop, p, x + w, y + h * (link ? 0.32 : 0.5), right, z * 1.1, 'r');
  if (link) button(s, shop, p, c, x + w - Math.max(18, right * 0.7), y + h - 7.4, Math.max(18, right * 0.7), 5.4);
  s.line(x, y + h, x + w, y + h, '#dcdfe2', 0.2);
}

function cover(s: Surf, shop: Shop, c: Ctx, logo?: Photo) {
  const l = W[shop.lang];
  const ink = on(shop.color);
  const { w, h } = s;
  const u = Math.min(w / 210, h / 260);
  s.bg(shop.color);
  s.circle(w * 1.02, h * 0.02, w * 0.46, { fill: tint(shop.color, 0.16) });
  s.circle(w * 1.02, h * 0.02, w * 0.3, { fill: tint(shop.color, 0.28) });
  s.circle(-w * 0.04, h * 0.99, w * 0.36, { fill: shade(shop.color, 0.16) });
  const link = !!waNumber(shop.phone);
  let y = h * (link ? 0.13 : 0.24);
  if (logo) {
    const b = 46 * u;
    s.rect(w / 2 - b / 2, y, b, b, { fill: '#ffffff', r: 5 * u });
    s.img(logo as any, w / 2 - b / 2 + 3 * u, y + 3 * u, b - 6 * u, b - 6 * u, { fit: 'contain' });
    y += b + 12 * u;
  } else y += 16 * u;
  y = s.para(shop.name || l.cat, w * 0.08, y, w * 0.84, { z: 36 * u, b: true, c: ink, al: 'c', lh: 1.2 }, 3) + 3 * u;
  if (shop.name || shop.title) y = s.para(shop.title || l.cat, w * 0.08, y, w * 0.84, { z: 19 * u, c: ink, al: 'c' }, 2) + 2 * u;
  s.rect(w / 2 - 14 * u, y + 2 * u, 28 * u, 1 * u, { fill: ink });
  y += 8 * u;
  if (shop.tag) y = s.para(shop.tag, w * 0.12, y, w * 0.76, { z: 13 * u, c: ink, al: 'c' }, 3);
  const foot = [shop.phone, shop.address].filter(Boolean);
  let fy = h - 9 * u - foot.length * 7 * u;
  if (link) {
    const m = qrMatrix(orderLink(shop));
    const q = 40 * u;
    const top = fy - q - 14 * u;
    if (m) {
      s.rect(w / 2 - q / 2 - 2 * u, top - 2 * u, q + 4 * u, q + 12 * u, { fill: '#ffffff', r: 3 * u });
      const n = m.size;
      const cell = q / n;
      for (let r = 0; r < n; r++) for (let i = 0; i < n; i++) {
        let len = 0;
        while (i + len < n && m.data[r * n + i + len]) len++;
        if (len) s.rect(w / 2 - q / 2 + i * cell, top + r * cell, len * cell + 0.01, cell * 1.02, { fill: '#111111' });
        i += len;
      }
      s.text(l.scan, w / 2, top + q + 6 * u, { z: 8.4 * u, c: '#22303a', al: 'c', max: q + 1 });
      c.link?.(w / 2 - q / 2, top, q, q + 8 * u, orderLink(shop));
    }
  }
  for (const t of foot) s.text(t, w / 2, (fy += 6.6 * u), { z: 12 * u, c: ink, al: 'c', max: w * 0.9 });
}

export function drawDef(s: Surf, d: PageDef, shop: Shop, c: Ctx, logo?: Photo) {
  if (d.kind === 'cover') return cover(s, shop, c, logo);
  const [w, h, m, head, foot, k] = SIZE[shop.page];
  const ink = on(shop.color);
  s.bg('#ffffff');
  s.rect(-0.3, -0.3, w + 0.6, head - 2.7, { fill: shop.color });
  const base = (head - 3) * 0.66;
  const right = d.cat ? s.text(d.cat, w - m, base, { z: 13 * k, b: true, c: ink, al: 'r', max: w * 0.45 }) : 0;
  s.text(shop.name || W[shop.lang].cat, m, base, { z: 13 * k, b: true, c: ink, max: w - 2 * m - right - 6 });
  const fy = h - foot * 0.42;
  s.text(`${d.n} / ${d.total}`, w - m, fy, { z: 8.5 * k, c: '#56666f', al: 'r' });
  s.text([shop.phone, shop.note].filter(Boolean).join('.  '), m, fy, { z: 8.5 * k, c: '#56666f', max: w - 2 * m - 22 });
  if (waNumber(shop.phone)) c.link?.(m, h - foot, 60 * k, foot - 1, orderLink(shop));
  const [cols, rows] = GRID[shop.page][shop.per];
  const area = h - head - foot;
  if (shop.per === 'list') return d.items.forEach((p, i) => rowItem(s, shop, p, c, m, head + (area / rows) * i, w - 2 * m, area / rows, k));
  const gap = cols > 2 ? 3 * k : 5 * k;
  const cw = (w - 2 * m - gap * (cols - 1)) / cols;
  const ch = (area - gap * (rows - 1)) / rows;
  d.items.forEach((p, i) => card(s, shop, p, c, m + (i % cols) * (cw + gap), head + Math.floor(i / cols) * (ch + gap), cw, ch));
}

export function toCanvas(d: PageDef, shop: Shop, photo: Ctx['photo'], logo: Photo | undefined, px: number): HTMLCanvasElement {
  const [w, h] = pageSize(shop);
  const k = px / w;
  const c = createCanvas(w * k, h * k);
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, c.width, c.height);
  drawDef(new CanvasSurf(g, w, h, k), d, shop, { photo }, logo);
  return c;
}

/** Photos at 150 dots per inch as JPG: enough for a phone and for print, and 200 products stay a file that can be sent. */
class LightPdf extends PdfSurf {
  img(im: any, x: number, y: number, w: number, h: number, o: any = {}) {
    const iw = im.naturalWidth || im.width;
    const ih = im.naturalHeight || im.height;
    if (!iw || !ih) return;
    const s = o.fit === 'contain' ? Math.min(w / iw, h / ih) : Math.max(w / iw, h / ih);
    // The part of the photo that is seen, in photo pixels.
    const [vw, vh] = o.fit === 'contain' ? [iw, ih] : [w / s, h / s];
    const [bw, bh] = [vw * s, vh * s];
    const k = Math.min(5.9, vw / bw);
    const c = createCanvas(bw * k, bh * k);
    const g = c.getContext('2d')!;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, c.width, c.height);
    g.imageSmoothingQuality = 'high';
    g.drawImage(im, (iw - vw) / 2, (ih - vh) * 0.35, vw, vh, 0, 0, c.width, c.height);
    this.d.addImage(c.toDataURL('image/jpeg', 0.8), 'JPEG', x + this.ox + (w - bw) / 2, y + this.oy + (h - bh) / 2, bw, bh, undefined, 'FAST');
    c.width = c.height = 0;
  }
}
export class CataloguePdf {
  private d: jsPDF;
  private first = true;
  private size: [number, number];
  constructor(private shop: Shop) {
    this.size = pageSize(shop);
    this.d = new jsPDF({ unit: 'mm', format: this.size, orientation: 'portrait', compress: true });
    this.d.setProperties({ title: [shop.name, shop.title || W[shop.lang].cat].filter(Boolean).join(', '), creator: 'Tuloza' });
  }
  add(d: PageDef, photo: Ctx['photo'], logo?: Photo) {
    if (!this.first) this.d.addPage(this.size, 'portrait');
    this.first = false;
    drawDef(new LightPdf(this.d, ...this.size), d, this.shop, { photo, link: (x, y, w, h, url) => this.d.link(x, y, w, h, { url }) }, logo);
  }
  blob = () => this.d.output('blob');
}
