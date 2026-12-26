/** Opens an EPUB: book details, reading order, table of contents, and every chapter as safe HTML without scripts. */
import DOMPurify from 'dompurify';
import { readZip, entryBlob, type ZipDirectory, type ZipEntry } from '../files/_zip';

export interface TocEntry {
  title: string;
  /** Path in the book, and the place inside the chapter. */
  path: string;
  id: string;
  level: number;
}
export interface Chapter {
  path: string;
  /** Safe HTML of the body. Pictures have data-src instead of src, links data-to or data-web. */
  html: string;
  css: string;
  dir: string;
  lang: string;
}
const MIME: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', svg: 'image/svg+xml', webp: 'image/webp', bmp: 'image/bmp', avif: 'image/avif' };

const xml = (s: string) => new DOMParser().parseFromString(s.replace(/^\ufeff/, '').replace(/^\s+/, ''), 'application/xml');
/** Elements by name, whatever their namespace is called. */
const all = (n: Document | Element, name: string) => [...n.getElementsByTagNameNS('*', name)];
const one = (n: Document | Element, name: string) => n.getElementsByTagNameNS('*', name)[0] as Element | undefined;
const words = (n?: Element | null) => (n?.textContent ?? '').replace(/\s+/g, ' ').trim();

async function text(b: Blob): Promise<string> {
  const u = new Uint8Array(await b.arrayBuffer());
  if (u[0] === 0xff && u[1] === 0xfe) return new TextDecoder('utf-16le').decode(u);
  if (u[0] === 0xfe && u[1] === 0xff) return new TextDecoder('utf-16be').decode(u);
  const name = /^[^>]*encoding=["']([\w-]+)["']/i.exec(new TextDecoder('latin1').decode(u.subarray(0, 200)))?.[1] ?? 'utf-8';
  try {
    return new TextDecoder(name).decode(u);
  } catch {
    return new TextDecoder().decode(u);
  }
}

/** "../Images/a%20b.jpg#x" seen from "OEBPS/Text/c1.xhtml" */
function resolve(from: string, href: string): { path: string; id: string } {
  const [raw, id = ''] = href.split('#');
  const undo = (s: string) => {
    try {
      return decodeURIComponent(s);
    } catch {
      return s;
    }
  };
  if (!raw) return { path: from, id: undo(id) };
  const parts = raw.startsWith('/') ? [] : from.split('/').slice(0, -1);
  for (const p of undo(raw.split('?')[0]).split('/')) {
    if (p === '..') parts.pop();
    else if (p && p !== '.') parts.push(p);
  }
  return { path: parts.join('/'), id: undo(id) };
}

const FONT_LOCK = /^http:\/\/(www\.idpf\.org\/2008\/embedding|ns\.adobe\.com\/pdf\/enc#RC)$/;

export class Book {
  title = '';
  author = '';
  language = '';
  /** Chapters in reading order. */
  spine: string[] = [];
  toc: TocEntry[] = [];
  cover = '';
  /** Pages with a fixed place for everything, such as comics and picture books. */
  fixed = false;
  version = '';
  private files = new Map<string, ZipEntry>();
  private low = new Map<string, string>();
  private urls = new Map<string, Promise<string | null>>();
  private sheets = new Map<string, Promise<string>>();
  private loaded = new Map<string, Promise<Chapter | null>>();

  private constructor(private file: Blob) {}

  static async open(file: File): Promise<Book> {
    const head = new Uint8Array(await file.slice(0, 80).arrayBuffer());
    const begin = String.fromCharCode(...head);
    if (/^%PDF/.test(begin)) throw new Error('This is already a PDF.');
    if (/\.(mobi|azw3?|kfx|prc)$/i.test(file.name) || /BOOKMOBI/.test(begin) || /^\u00eaDRMION/.test(begin) || begin.startsWith('CONT'))
      throw new Error('This is a Kindle file, not an EPUB. Kindle formats (MOBI, AZW3, KFX) can not be opened here. The free program Calibre on a computer turns books without copy protection into EPUB.');
    if (!file.size) throw new Error('This file is empty. Download the book again.');
    if (head[0] !== 0x50 || head[1] !== 0x4b) throw new Error('This file is not an EPUB book. An EPUB is a ZIP file inside, and this one is not. Maybe the download saved a web page instead of the book.');
    let zip: ZipDirectory;
    try {
      zip = await readZip(file);
    } catch {
      throw new Error('This EPUB is damaged or not complete. Download the book again.');
    }
    const b = new Book(file);
    for (const e of zip.entries) {
      if (e.dir) continue;
      b.files.set(e.name, e);
      b.low.set(e.name.toLowerCase(), e.name);
    }
    await b.protection();
    await b.read(file.name);
    return b;
  }

  private find(path: string): ZipEntry | undefined {
    return this.files.get(path) ?? this.files.get(this.low.get(path.toLowerCase()) ?? '');
  }
  private async blob(path: string, type = ''): Promise<Blob | null> {
    const e = this.find(path);
    if (!e) return null;
    try {
      return await entryBlob(this.file, e, undefined, type);
    } catch {
      return null;
    }
  }
  private async source(path: string): Promise<string | null> {
    const b = await this.blob(path);
    return b && text(b);
  }

  private async protection() {
    const locked = (who: string) =>
      new Error(`This book has copy protection (${who}). It can only be read in the app or on the device it was bought for, and this tool does not remove the protection. Ask the shop whether it has a version without DRM.`);
    if (this.find('META-INF/sinf.xml')) throw locked('Apple FairPlay');
    if (this.find('META-INF/license.lcpl')) throw locked('Readium LCP');
    const enc = await this.source('META-INF/encryption.xml');
    const rights = this.find('META-INF/rights.xml') || this.find('rights.xml');
    if (!enc) return;
    const real = all(xml(enc), 'EncryptedData').filter((d) => !FONT_LOCK.test(one(d, 'EncryptionMethod')?.getAttribute('Algorithm') ?? ''));
    if (real.length) throw locked(rights ? 'Adobe DRM' : 'DRM');
  }

  private async read(fileName: string) {
    const box = await this.source('META-INF/container.xml');
    let opf = box ? (all(xml(box), 'rootfile').map((r) => r.getAttribute('full-path') ?? '').find((p) => this.find(p)) ?? '') : '';
    opf ||= [...this.files.keys()].find((k) => /\.opf$/i.test(k)) ?? '';
    const src = opf && (await this.source(opf));
    if (!src) throw new Error(this.find('word/document.xml') ? 'This is a Word file, not an EPUB book.' : 'This ZIP file is not an EPUB book: the list of its chapters is missing.');
    const doc = xml(src);
    this.version = one(doc, 'package')?.getAttribute('version') ?? '';
    const meta = one(doc, 'metadata');
    this.title = words(meta && one(meta, 'title')) || fileName.replace(/\.epub$/i, '');
    this.author = meta ? all(meta, 'creator').map(words).filter(Boolean).join(', ') : '';
    this.language = words(meta && one(meta, 'language'));
    this.fixed = !!meta && all(meta, 'meta').some((m) => m.getAttribute('property') === 'rendition:layout' && words(m) === 'pre-paginated');

    const items = new Map<string, { path: string; type: string; props: string }>();
    const manifest = one(doc, 'manifest');
    for (const it of manifest ? all(manifest, 'item') : [])
      items.set(it.getAttribute('id') ?? '', { path: resolve(opf, it.getAttribute('href') ?? '').path, type: it.getAttribute('media-type') ?? '', props: it.getAttribute('properties') ?? '' });
    const spine = one(doc, 'spine');
    for (const r of spine ? all(spine, 'itemref') : []) {
      const it = items.get(r.getAttribute('idref') ?? '');
      const e = it && this.find(it.path);
      if (e && !this.spine.includes(e.name)) this.spine.push(e.name);
    }
    if (!this.spine.length) this.spine = [...items.values()].filter((i) => /xhtml|html/.test(i.type)).map((i) => this.find(i.path)?.name ?? '').filter(Boolean);
    if (!this.spine.length) throw new Error('This EPUB has no chapters that can be read.');

    const coverId = meta && all(meta, 'meta').find((m) => m.getAttribute('name') === 'cover')?.getAttribute('content');
    const cover = [...items.values()].find((i) => /\bcover-image\b/.test(i.props)) ?? (coverId ? items.get(coverId) : undefined) ?? [...items.values()].find((i) => /^image\//.test(i.type) && /cover/i.test(i.path));
    this.cover = cover && /^image\//.test(cover.type) ? cover.path : '';

    const nav = [...items.values()].find((i) => /\bnav\b/.test(i.props));
    if (nav) await this.readNav(nav.path);
    if (!this.toc.length) {
      const ncx = items.get(spine?.getAttribute('toc') ?? '') ?? [...items.values()].find((i) => /ncx/.test(i.type) || /\.ncx$/i.test(i.path));
      if (ncx) await this.readNcx(ncx.path);
    }
  }

  private add(title: string, from: string, href: string, level: number) {
    const to = resolve(from, href);
    const e = this.find(to.path);
    if (title && e) this.toc.push({ title, path: e.name, id: to.id, level });
  }
  private async readNav(path: string) {
    const src = await this.source(path);
    if (!src) return;
    const doc = page(src);
    const nav = [...doc.querySelectorAll('nav')].find((n) => /\btoc\b/.test(n.getAttributeNS('http://www.idpf.org/2007/ops', 'type') ?? n.getAttribute('epub:type') ?? '')) ?? doc.querySelector('nav');
    const walk = (list: Element, level: number) => {
      for (const li of list.children) {
        if (li.localName !== 'li') continue;
        const a = [...li.children].find((c) => c.localName === 'a' || c.localName === 'span') ?? li.querySelector('a');
        if (a) this.add(words(a), path, a.getAttribute('href') ?? li.querySelector('a')?.getAttribute('href') ?? '', level);
        for (const c of li.children) if (c.localName === 'ol' || c.localName === 'ul') walk(c, level + 1);
      }
    };
    const list = nav && [...nav.children].find((c) => c.localName === 'ol' || c.localName === 'ul');
    if (list) walk(list, 0);
  }
  private async readNcx(path: string) {
    const src = await this.source(path);
    if (!src) return;
    const map = one(xml(src), 'navMap');
    const walk = (n: Element, level: number) => {
      for (const p of n.children) {
        if (p.localName !== 'navPoint') continue;
        const kids = [...p.children];
        this.add(words(kids.find((c) => c.localName === 'navLabel')), path, kids.find((c) => c.localName === 'content')?.getAttribute('src') ?? '', level);
        walk(p, level + 1);
      }
    };
    if (map) walk(map, 0);
  }

  /** Address of a picture of the book. */
  picture(path: string): Promise<string | null> {
    let u = this.urls.get(path);
    if (!u) {
      const type = MIME[path.split('.').pop()?.toLowerCase() ?? ''] ?? 'image/jpeg';
      this.urls.set(path, (u = this.blob(path, type).then((b) => (b?.size ? URL.createObjectURL(b) : null))));
    }
    return u;
  }
  private sheet(path: string): Promise<string> {
    let s = this.sheets.get(path);
    if (!s) this.sheets.set(path, (s = this.source(path).then((c) => cleanCss(c ?? ''))));
    return s;
  }

  chapter(path: string): Promise<Chapter | null> {
    let c = this.loaded.get(path);
    if (!c) {
      if (this.loaded.size > 6) this.loaded.delete(this.loaded.keys().next().value!);
      this.loaded.set(path, (c = this.load(path)));
    }
    return c;
  }
  private async load(path: string): Promise<Chapter | null> {
    if (/\.(jpe?g|png|gif|svg|webp)$/i.test(path)) return { path, html: `<p style="text-align:center;margin:0"><img data-src="${path.replace(/"/g, '&quot;')}" alt=""></p>`, css: '', dir: '', lang: '' };
    const src = await this.source(path);
    if (src === null) return null;
    const doc = page(src);
    const root = doc.documentElement;
    let css = '';
    for (const n of doc.querySelectorAll('link, style')) {
      if (n.localName === 'style') css += cleanCss(n.textContent ?? '');
      else if (/stylesheet/i.test(n.getAttribute('rel') ?? '') && !/alternate/i.test(n.getAttribute('rel') ?? '')) css += `${await this.sheet(resolve(path, n.getAttribute('href') ?? '').path)}\n`;
    }
    const body = doc.querySelector('body') ?? root;
    // Drawings: a drawing that only holds a photo becomes that photo, others become a picture of their own.
    for (const svg of [...body.querySelectorAll('svg')]) {
      if (svg.parentElement?.closest('svg')) continue;
      const img = doc.createElementNS('http://www.w3.org/1999/xhtml', 'img');
      const inner = svg.querySelector('image');
      const href = inner && (inner.getAttribute('href') ?? inner.getAttributeNS('http://www.w3.org/1999/xlink', 'href') ?? inner.getAttribute('xlink:href'));
      if (href && !svg.querySelector('path, text, circle, polygon')) img.setAttribute('src', href);
      else {
        const safe = DOMPurify.sanitize(new XMLSerializer().serializeToString(svg), { USE_PROFILES: { svg: true, svgFilters: true } });
        const made = safe && new DOMParser().parseFromString(safe, 'text/html').querySelector('svg');
        if (!made) continue;
        const box = (made.getAttribute('viewBox') ?? '').split(/[\s,]+/).map(Number);
        for (const [k, i] of [['width', 2], ['height', 3]] as const) if (!/^\d+(\.\d+)?(px)?$/.test(made.getAttribute(k) ?? '') && box[i] > 0) made.setAttribute(k, String(box[i]));
        const id = `svg:${path}:${this.urls.size}`;
        this.urls.set(id, Promise.resolve(URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(made)], { type: 'image/svg+xml' }))));
        img.setAttribute('data-keep', id);
      }
      img.setAttribute('alt', '');
      svg.replaceWith(img);
    }
    // Only what stands inside for very old readers would be left of these ("Your reading system does not support canvas").
    body.querySelectorAll('canvas, video, audio').forEach((n) => n.remove());
    for (const n of body.querySelectorAll('img')) {
      const at = n.getAttribute('data-keep') ?? (/^data:image\//i.test(n.getAttribute('src') ?? '') ? null : resolve(path, n.getAttribute('src') ?? '').path);
      if (at !== null) {
        n.setAttribute('data-src', at);
        n.removeAttribute('src');
      }
      n.removeAttribute('srcset');
    }
    for (const a of body.querySelectorAll('a[href]')) {
      const href = a.getAttribute('href')!.trim();
      a.removeAttribute('href');
      if (/^(https?|mailto|tel):/i.test(href)) a.setAttribute('data-web', href);
      else if (!/^[a-z][\w+.-]*:/i.test(href)) {
        const to = resolve(path, href);
        const e = this.find(to.path);
        if (e) a.setAttribute('data-to', `${e.name}#${to.id}`);
      }
    }
    // The body is moved into an HTML document, so that <a id="x"/> does not swallow the rest of the page.
    const plain = document.implementation.createHTMLDocument('');
    const holder = plain.createElement('div');
    for (const c of [...body.childNodes]) holder.append(plain.importNode(c, true));
    const html = DOMPurify.sanitize(holder.innerHTML, {
      FORBID_TAGS: ['script', 'style', 'link', 'meta', 'base', 'iframe', 'frame', 'object', 'embed', 'form', 'input', 'button', 'select', 'textarea', 'video', 'audio', 'source', 'template'],
      FORBID_ATTR: ['srcset', 'background', 'ping'],
      ADD_ATTR: ['data-src', 'data-to', 'data-web'],
      ALLOW_DATA_ATTR: true,
    }).replace(/(\sstyle=")([^"]*)"/g, (_, a: string, s: string) => `${a}${cleanCss(s.replace(/&quot;/g, "'"))}"`);
    return { path, html, css, dir: body.getAttribute('dir') ?? root.getAttribute('dir') ?? '', lang: body.getAttribute('lang') ?? root.getAttribute('lang') ?? root.getAttribute('xml:lang') ?? this.language };
  }

  close() {
    for (const u of this.urls.values()) void u.then((x) => x && URL.revokeObjectURL(x));
    this.urls.clear();
    this.loaded.clear();
  }
}

/** Reads a chapter. Strict first, because EPUB is XML, and forgiving when the book has mistakes. */
function page(src: string): Document {
  src = src.replace(/^\ufeff/, '').replace(/^\s+/, '');
  const box = document.createElement('textarea');
  const plain = src.replace(/<!DOCTYPE[^>[]*(\[[^\]]*\])?[^>]*>/i, '').replace(/&(?!amp;|lt;|gt;|quot;|apos;|#)(\w+);/g, (m) => {
    box.innerHTML = m;
    return box.value === m ? m.replace('&', '&amp;') : box.value;
  });
  const doc = new DOMParser().parseFromString(plain, 'application/xhtml+xml');
  if (!doc.querySelector('parsererror') && doc.querySelector('body')) return doc;
  return new DOMParser().parseFromString(src.replace(/<(a|p|i|b|em|strong|span|div|title|script|style|td|th|li|h[1-6])(\s[^<>]*)?\/>/gi, '<$1$2></$1>').replace(/^<\?xml[^>]*\?>/, ''), 'text/html');
}

/** Style rules without anything that loads a file or that a page of paper can not show. Fixed sizes follow the chosen letter size. */
function cleanCss(css: string): string {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/<\/?style/gi, '')
    .replace(/@import[^;]+;/gi, '')
    .replace(/@(font-face|page)[^{]*\{[^}]*\}/gi, '')
    .replace(/url\([^)]*\)/gi, 'none')
    .replace(/[^{};]*::?first-(letter|line)[^{}]*\{[^}]*\}/gi, '')
    .replace(/(font-size\s*:\s*)([\d.]+)(px|pt)/gi, (_, a: string, n: string, u: string) => `${a}${Math.round((+n / (u.toLowerCase() === 'px' ? 16 : 12)) * 100) / 100}rem`)
    .replace(/position\s*:\s*(fixed|sticky)/gi, 'position:static');
}
