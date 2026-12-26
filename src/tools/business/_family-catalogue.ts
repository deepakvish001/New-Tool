/** Product catalogue: what is stored, and reading names, prices and tables. No page here. Photos are kept in IndexedDB as small JPGs. */
import { canvasToBlob, createCanvas, loadImage } from '../../lib/ui';
import { parseMoney as money2 } from './_kit-shop-core';
import { digits, int, newId, okId, str } from '../utilities/_family-store';
export const parseMoney = (s: string) => money2(digits(s));

export interface Product {
  id: string;
  name: string;
  code: string;
  /** paise; 0 = no price */
  price: number;
  mrp: number;
  sizes: string;
  desc: string;
  cat: string;
  /** id of the photo, or '' */
  pic: string;
  /** left out of the catalogue, for example because it is sold out */
  hide?: boolean;
}
export const PER = ['1', '2', '4', '6', '9', 'list'] as const;
export const PAGES = ['a4', 'square', 'phone'] as const;
export interface Shop {
  name: string;
  title: string;
  tag: string;
  phone: string;
  address: string;
  note: string;
  logo: string;
  color: string;
  per: (typeof PER)[number];
  page: (typeof PAGES)[number];
  cover: boolean;
  prices: boolean;
  mrp: boolean;
  codes: boolean;
  byCat: boolean;
  order: boolean;
  /** whole photo with a margin, or cut to fill the box */
  fit: 'contain' | 'cover';
  lang: 'en' | 'hi';
}
export const freshShop = (lang: 'en' | 'hi'): Shop => ({ name: '', title: '', tag: '', phone: '', address: '', note: '', logo: '', color: '#8a1c4a', per: '4', page: 'a4', cover: true, prices: true, mrp: true, codes: true, byCat: false, order: true, fit: 'cover', lang });
export function cleanShop(x: any, lang: 'en' | 'hi'): Shop {
  const o = freshShop(lang);
  if (!x || typeof x !== 'object') return o;
  for (const [k, n] of [['name', 80], ['title', 80], ['tag', 160], ['phone', 20], ['address', 200], ['note', 200]] as const) o[k] = str(x[k], n);
  if (typeof x.logo === 'string' && /^data:image\/(png|jpeg|webp);base64,/.test(x.logo) && x.logo.length < 4e6) o.logo = x.logo;
  if (/^#[0-9a-f]{6}$/i.test(x.color)) o.color = x.color;
  if (PER.includes(x.per)) o.per = x.per;
  if (PAGES.includes(x.page)) o.page = x.page;
  for (const k of ['cover', 'prices', 'mrp', 'codes', 'byCat', 'order'] as const) if (typeof x[k] === 'boolean') o[k] = x[k];
  if (x.fit === 'contain') o.fit = 'contain';
  if (x.lang === 'en' || x.lang === 'hi') o.lang = x.lang;
  return o;
}
export function cleanProduct(x: any): Product | null {
  if (!okId(x?.id)) return null;
  return { id: x.id, name: str(x.name, 120), code: str(x.code, 40), price: int(x.price, 1e10), mrp: int(x.mrp, 1e10), sizes: str(x.sizes, 120), desc: str(x.desc, 600), cat: str(x.cat, 60), pic: okId(x.pic) ? x.pic : '', ...(x.hide === true ? { hide: true } : {}) };
}
export const blank = (): Product => ({ id: newId(), name: '', code: '', price: 0, mrp: 0, sizes: '', desc: '', cat: '', pic: '' });

// ---------------------------------------------------------------------------
// Reading names and tables
// ---------------------------------------------------------------------------
/** "blue_silk-saree Rs 1299.jpg" -> name and price. Camera names such as IMG_2024 give nothing. */
export function fromFile(file: string): { name: string; price: number } {
  let t = file.replace(/\.[a-z0-9]{2,5}$/i, '').normalize('NFC').replace(/[_+]+/g, ' ').replace(/(\p{L}{2})-(?=\p{L}{2})/gu, '$1 ').replace(/\s+/g, ' ').trim();
  let price = 0;
  const m = /(?:₹|\brs\.?|\binr)\s*([\d,]+(?:\.\d{1,2})?)(?:\s*\/-)?/i.exec(t);
  if (m) {
    price = parseMoney(m[1]) ?? 0;
    t = t.replace(m[0], ' ').replace(/\s+/g, ' ').replace(/[\s,-]+$/, '').trim();
  }
  t = t.replace(/\s*\(\d+\)$/, '');
  // Additions of phone cameras: "PXL_20260101_101010123.MP", "IMG_2024_HDR".
  t = t.replace(/^((?:img|pxl|dsc|vid)?[\s\d]{8,}?)(?:[\s.~]*(?:mp|hdr|portrait|night|cover|burst|collage|edited)\d*)+$/i, '$1').trim();
  if ((/^(img|image|photo|pic|dsc[nf]?|pxl|mvimg|vid|screenshot|whatsapp image|snapchat|inshot|received|file|mmexport|fb img)?[\s\d-]*(at)?[\s\d.:-]*(am|pm)?[\s\dvw~-]*(wa\d+)?$/i.test(t) && !/^\d{1,7}$/.test(t)) || /^(screenshot|whatsapp image)\b/i.test(t) || /^[0-9a-f]{8}-?[0-9a-f-]{8,}$/i.test(t)) t = '';
  if (t && /^\p{Ll}/u.test(t)) t = t[0].toUpperCase() + t.slice(1);
  return { name: t.slice(0, 120), price };
}
export const keyOf = (s: string) => s.toLowerCase().normalize('NFC').replace(/[\s_\-./]+/g, '');
type Col = 'name' | 'code' | 'price' | 'mrp' | 'sizes' | 'desc' | 'cat';
const HEAD: [Col, RegExp][] = [
  ['mrp', /^(mrp|m\.r\.p\.?|list ?price|old ?price|एमआरपी|एम ?आर ?पी|अधिकतम मूल्य)/i],
  ['price', /^(price|rate|selling|sale ?price|offer|amount|our ?price|दाम|कीमत|क़ीमत|रेट|मूल्य|भाव)/i],
  ['code', /^(code|sku|item ?(no|code)|product ?(code|id)|art(icle)? ?no|design ?no|model|कोड|नंबर)/i],
  ['sizes', /^(size|variant|colou?r|pack|weight|साइज|साइज़|आकार|वज़न|वजन|रंग)/i],
  ['cat', /^(categor|type|group|section|collection|श्रेणी|कैटेगरी|प्रकार)/i],
  ['desc', /^(desc|detail|about|note|material|विवरण|जानकारी)/i],
  ['name', /^(name|product|item|title|particular|नाम|सामान|उत्पाद|प्रोडक्ट)/i],
];
const ORDER: Col[] = ['name', 'price', 'mrp', 'code', 'sizes', 'cat', 'desc'];
export interface TableResult {
  rows: Partial<Product>[];
  /** Lines whose price could not be read. */
  bad: number[];
  heads: boolean;
}
export function fromRows(rows: string[][]): TableResult {
  const list = rows.map((r) => r.map((c) => String(c ?? '').replace(/\s+/g, ' ').trim())).filter((r) => r.some(Boolean));
  const out: TableResult = { rows: [], bad: [], heads: false };
  if (!list.length) return out;
  const found = list[0].map((c) => HEAD.find(([, re]) => re.test(c))?.[0]);
  // A heading has no prices in it, and at least the name or two known columns.
  out.heads = !list[0].some((c) => /^\W*\d[\d,.]*\W*$/.test(c)) && (found.includes('name') || found.filter(Boolean).length > 1);
  const cols: (Col | undefined)[] = out.heads ? found.map((c, i) => (c && found.indexOf(c) === i ? c : undefined)) : ORDER;
  list.slice(out.heads ? 1 : 0).forEach((r, n) => {
    const p: Partial<Product> = {};
    cols.forEach((c, i) => {
      const v = r[i];
      if (!c || !v) return;
      if (c === 'price' || c === 'mrp') {
        const a = parseMoney(/\d[\d,]*(\.\d{1,2})?/.exec(digits(v))?.[0] ?? '');
        if (a) p[c] = a;
        else if (!out.bad.includes(n + 1)) out.bad.push(n + 1);
      } else p[c] = v.slice(0, c === 'desc' ? 600 : 120);
    });
    if (p.name || p.code) out.rows.push(p);
  });
  return out;
}
/** Update products with the same code or name, add the rest. Photos stay. */
export function mergeRows(list: Product[], rows: Partial<Product>[]): { list: Product[]; added: number; changed: number } {
  const out = [...list];
  let added = 0;
  let changed = 0;
  for (const r of rows) {
    const at = out.findIndex((p) => (r.code && p.code ? keyOf(p.code) === keyOf(r.code) : !!r.name && keyOf(p.name) === keyOf(r.name)));
    if (at >= 0) out[at] = { ...out[at], ...r }, changed++;
    else out.push({ ...blank(), ...r, name: r.name ?? r.code ?? '' }), added++;
  }
  return { list: out, added, changed };
}

// ---------------------------------------------------------------------------
// Photos
// ---------------------------------------------------------------------------
export interface Pic {
  full: Blob;
  thumb: Blob;
}
export async function smaller(f: Blob): Promise<Pic> {
  const im = await loadImage(f);
  const make = async (max: number, q: number) => {
    const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
    const c = createCanvas(im.naturalWidth * k, im.naturalHeight * k);
    const g = c.getContext('2d')!;
    // JPG has no see-through parts.
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, c.width, c.height);
    g.imageSmoothingQuality = 'high';
    g.drawImage(im, 0, 0, c.width, c.height);
    const b = await canvasToBlob(c, 'image/jpeg', q);
    c.width = c.height = 0;
    return b;
  };
  const out = { full: await make(1100, 0.84), thumb: await make(180, 0.75) };
  URL.revokeObjectURL(im.src);
  return out;
}

// ---------------------------------------------------------------------------
// Storage
// ---------------------------------------------------------------------------
const DB = 'tn-catalogue';
const wait = <T,>(r: IDBRequest<T>) => new Promise<T>((res, rej) => ((r.onsuccess = () => res(r.result)), (r.onerror = () => rej(r.error))));
export class CatalogueStore {
  private db: IDBDatabase | null = null;
  /** Used when the browser has no storage (private window). */
  private mem = new Map<string, Pic>();
  get saves() {
    return !!this.db;
  }
  private async connect() {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => ['kv', 'full', 'thumb'].forEach((s) => r.result.createObjectStore(s));
    this.db = await wait(r);
    this.db.onversionchange = () => this.db?.close();
  }
  static async open(): Promise<CatalogueStore> {
    const s = new CatalogueStore();
    try {
      await s.connect();
    } catch (e) {
      console.warn('Catalogue storage is not available', e);
      s.db = null;
    }
    return s;
  }
  private async tx(names: string[], mode: IDBTransactionMode): Promise<IDBTransaction> {
    try {
      return this.db!.transaction(names, mode);
    } catch {
      // Phones drop the connection of a page that was in the background.
      await this.connect();
      return this.db!.transaction(names, mode);
    }
  }
  private async write(names: string[], fn: (t: IDBTransaction) => void) {
    if (!this.db) return;
    const t = await this.tx(names, 'readwrite');
    await new Promise<void>((res, rej) => {
      t.oncomplete = () => res();
      t.onerror = t.onabort = () => rej(new Error(t.error?.name === 'QuotaExceededError' ? 'This device is out of storage, so the change was not saved.' : 'The change could not be saved on this device.'));
      fn(t);
    });
  }
  async load(): Promise<{ shop: unknown; items: unknown }> {
    if (!this.db) return { shop: null, items: null };
    const t = await this.tx(['kv'], 'readonly');
    const [shop, items] = await Promise.all([wait(t.objectStore('kv').get('shop')), wait(t.objectStore('kv').get('items'))]);
    return { shop, items };
  }
  save(shop: Shop, items: Product[]) {
    return this.write(['kv'], (t) => {
      t.objectStore('kv').put(shop, 'shop');
      t.objectStore('kv').put(items, 'items');
    });
  }
  async putPic(id: string, p: Pic) {
    if (!this.db) return void this.mem.set(id, p);
    await this.write(['full', 'thumb'], (t) => {
      t.objectStore('full').put(p.full, id);
      t.objectStore('thumb').put(p.thumb, id);
    });
    void navigator.storage?.persist?.().catch(() => undefined);
  }
  async pic(id: string, kind: 'full' | 'thumb'): Promise<Blob | undefined> {
    if (!this.db) return this.mem.get(id)?.[kind];
    const t = await this.tx([kind], 'readonly');
    return wait(t.objectStore(kind).get(id));
  }
  /** Remove photos that no product uses any more. */
  async sweep(items: Product[]) {
    const used = new Set(items.map((p) => p.pic));
    for (const id of this.mem.keys()) if (!used.has(id)) this.mem.delete(id);
    if (!this.db) return;
    const t = await this.tx(['full'], 'readonly');
    const gone = (await wait(t.objectStore('full').getAllKeys())).filter((id) => !used.has(String(id)));
    if (gone.length) await this.write(['full', 'thumb'], (w) => gone.forEach((id) => (w.objectStore('full').delete(id), w.objectStore('thumb').delete(id))));
  }
}
