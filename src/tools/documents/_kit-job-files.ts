/** Job application kit: certificates, and building the finished files under a size limit. */
import type { PdfSource } from '../pdf/_doc';
import { createCanvas, extName, baseName, loadImage, readBytes } from '../../lib/ui';
import { drawPage, makePdf, PAPERS, safeName, type Doc } from './_docs-studio';
import { deva } from './_docs-draw';
import type { Kit } from './_kit-job-text';
import { fileBase } from './_kit-job-text';

type Lib = typeof import('../pdf/_doc');
let lib: Promise<Lib> | null = null;
const pdf = () => (lib ??= import('../pdf/_doc'));

export const ATTACH_ACCEPT = '.pdf,application/pdf,image/*';
export interface Att {
  id: string;
  name: string;
  file: File;
  pages: number;
  rot: number;
  thumb: HTMLCanvasElement;
  img?: HTMLImageElement;
  src?: PdfSource;
  cache: Map<string, Made>;
}
let seq = 0;

export async function openAttachment(file: File): Promise<Att> {
  const base = { id: `f${++seq}`, name: baseName(file.name).replace(/[_-]+/g, ' ').trim() || 'Certificate', file, rot: 0, cache: new Map<string, Made>() };
  if (!file.size) throw new Error(`"${file.name}" is empty.`);
  if (extName(file.name) === 'pdf' || file.type === 'application/pdf') {
    const { PdfSource } = await pdf();
    const src = await PdfSource.open(file);
    return { ...base, src, pages: src.pageCount, thumb: await src.render(0, { fit: { w: 160, h: 160 } }) };
  }
  let img: HTMLImageElement;
  try {
    img = await loadImage(file);
    if (!img.naturalWidth) throw 0;
  } catch {
    throw new Error(`"${file.name}" could not be opened. Use a JPG, PNG, WebP or PDF file.`);
  }
  const k = Math.min(1, 160 / Math.max(img.naturalWidth, img.naturalHeight));
  const thumb = createCanvas(img.naturalWidth * k, img.naturalHeight * k);
  thumb.getContext('2d')!.drawImage(img, 0, 0, thumb.width, thumb.height);
  return { ...base, img, pages: 1, thumb };
}
export function closeAttachment(a: Att) {
  a.src?.destroy();
  if (a.img?.src.startsWith('blob:')) URL.revokeObjectURL(a.img.src);
}

/** From best quality to smallest file. */
const LEVELS = [
  { dpi: 300, q: 0.9 },
  { dpi: 200, q: 0.8 },
  { dpi: 150, q: 0.72 },
  { dpi: 120, q: 0.62 },
  { dpi: 100, q: 0.5 },
  { dpi: 80, q: 0.42 },
  { dpi: 64, q: 0.35 },
];
const LAST = LEVELS.length - 1;
// toBlob waits for idle time and can stall for many seconds on a busy phone, so encode directly.
const jpeg = async (c: HTMLCanvasElement, q: number) => {
  const url = c.toDataURL('image/jpeg', q);
  c.width = c.height = 0;
  if (!url.startsWith('data:image/jpeg')) throw new Error('Your browser ran out of memory for this picture. Use a smaller photo.');
  const bin = atob(url.slice(url.indexOf(',') + 1));
  const b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  // Let the page repaint between large pictures.
  await new Promise((r) => setTimeout(r));
  return b;
};

/** `level` is what was really applied: 0 when the original turned out to be the smallest version. */
interface Made {
  b: Uint8Array;
  level: number;
}
/** Called between slow pages with 0..1; throws when a newer build has started. */
type Tick = (f: number) => void;
const STOPPED = Symbol('stopped');

async function attachmentPdf(a: Att, level: number, paper: Kit['paper'], tick: Tick): Promise<Made> {
  const key = `${level}|${a.rot}|${paper}`;
  const hit = a.cache.get(key);
  if (hit) return hit;
  const { PDFDocument, PL } = await pdf();
  const { dpi, q } = LEVELS[level];
  let out: Made;
  if (a.img) {
    const turn = a.rot % 180 !== 0;
    const [iw, ih] = [a.img.naturalWidth, a.img.naturalHeight];
    const [w, h] = turn ? [ih, iw] : [iw, ih];
    const [pw, ph] = PAPERS[paper];
    const [W, H] = (w > h ? [ph, pw] : [pw, ph]).map((x) => (x * 72) / 25.4);
    const m = 28;
    const fit = Math.min((W - 2 * m) / w, (H - 2 * m) / h);
    const px = Math.min(1, (fit * dpi) / 72);
    const c = createCanvas(w * px, h * px);
    const g = c.getContext('2d')!;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    g.imageSmoothingQuality = 'high';
    g.translate(c.width / 2, c.height / 2);
    g.rotate((a.rot * Math.PI) / 180);
    g.drawImage(a.img, (-iw * px) / 2, (-ih * px) / 2, iw * px, ih * px);
    const doc = await PDFDocument.create();
    const im = await doc.embedJpg(await jpeg(c, q));
    doc.addPage([W, H]).drawImage(im, { x: (W - w * fit) / 2, y: (H - h * fit) / 2, width: w * fit, height: h * fit });
    out = { b: await doc.save(), level };
  } else {
    const src = a.src!;
    const shot = async (i: number, l: number) => {
      const c = await src.render(i, { scale: LEVELS[l].dpi / 72, rotation: a.rot, intent: 'print' });
      const size: [number, number] = [(c.width * 72) / LEVELS[l].dpi, (c.height * 72) / LEVELS[l].dpi];
      return { size, jpg: await jpeg(c, LEVELS[l].q) };
    };
    const asPictures = async (l: number) => {
      const doc = await PDFDocument.create();
      for (let i = 0; i < src.pageCount; i++) {
        tick(i / src.pageCount);
        const { size, jpg } = await shot(i, l);
        doc.addPage(size).drawImage(await doc.embedJpg(jpg), { x: 0, y: 0, width: size[0], height: size[1] });
      }
      return doc.save();
    };
    if (!level) {
      try {
        const doc = await src.lib();
        if (!doc.getPages().length) throw 0;
        if (!a.rot && !src.encrypted) out = { b: src.bytes, level };
        else {
          for (const p of doc.getPages()) p.setRotation(PL.degrees((p.getRotation().angle + a.rot) % 360));
          out = { b: await doc.save(), level };
        }
      } catch {
        // Damaged files can often still be shown. Use pictures of the pages instead of failing everything.
        out = { b: await asPictures(1), level: 1 };
      }
    } else {
      const best = await attachmentPdf(a, 0, paper, tick);
      out = best;
      // A PDF made of text is usually smaller than pictures of it. Three pages are enough to tell for a long file.
      let worth = true;
      if (src.pageCount > 8) {
        let sum = 0;
        for (const i of [0, src.pageCount >> 1, src.pageCount - 1]) {
          tick(0);
          sum += (await shot(i, level)).jpg.length;
        }
        worth = (sum / 3) * src.pageCount < best.b.length * 1.5;
      }
      if (worth) {
        const small = await asPictures(level);
        if (small.length < best.b.length) out = { b: small, level };
      }
    }
  }
  a.cache.set(key, out);
  return out;
}

/** The resume or letter. Hindi text is stored as pictures, so it can also be made smaller. */
async function ownPdf(doc: Doc, level: number, text: string, cache: Map<string, Made>, tag: string): Promise<Made> {
  const real = cache.get(tag) ?? { b: await readBytes(makePdf(doc)), level: 0 };
  cache.set(tag, real);
  if (!level || !deva.test(text)) return real;
  const key = `${tag}|${level}`;
  let out = cache.get(key);
  if (!out) {
    const { PDFDocument } = await pdf();
    const { dpi, q } = LEVELS[level];
    const d = await PDFDocument.create();
    const [w, h] = [(doc.w * 72) / 25.4, (doc.h * 72) / 25.4];
    for (let i = 0; i < doc.pages.length; i++) {
      const im = await d.embedJpg(await jpeg(drawPage(doc, i, dpi / 25.4), q));
      d.addPage([w, h]).drawImage(im, { x: 0, y: 0, width: w, height: h });
    }
    const small = await d.save();
    out = small.length < real.b.length ? { b: small, level } : real;
    cache.set(key, out);
  }
  return out;
}

export interface Part {
  kind: 'letter' | 'resume' | 'file';
  title: string;
  doc?: Doc;
  text?: string;
  att?: Att;
}
export interface Output {
  kind: Part['kind'] | 'all';
  title: string;
  name: string;
  blob: Blob;
  pages: number;
  /** false when it could not be brought under the limit */
  fits: boolean;
  /** 0 = original quality */
  level: number;
}

/** The next setting worth trying for a file that is `over` times too large. Leans towards better quality. */
const nextLevel = (from: number, over: number) => {
  if (!from) return 1;
  let l = from + 1;
  while (l < LAST && ((LEVELS[l].dpi / LEVELS[from].dpi) ** 1.8 * (LEVELS[l].q / LEVELS[from].q) ** 0.7) * over > 1.6) l++;
  return Math.min(l, LAST);
};
const toBlob = (b: Uint8Array) => new Blob([b as BlobPart], { type: 'application/pdf' });

/** Builds the single PDF and the separate files, each at the best quality that stays under the limit. */
export async function buildAll(k: Kit, parts: Part[], o: { progress: (f: number, label: string) => void; stopped: () => boolean }): Promise<Output[]> {
  try {
    return await build(k, parts, o);
  } catch (e) {
    if (e === STOPPED) return [];
    throw e;
  }
}
async function build(k: Kit, parts: Part[], o: { progress: (f: number, label: string) => void; stopped: () => boolean }): Promise<Output[]> {
  const cache = new Map<string, Made>();
  const limit = k.limit || Infinity;
  const say = async (f: number, label: string) => {
    o.progress(f, label);
    await new Promise((r) => setTimeout(r));
    if (o.stopped()) throw STOPPED;
  };
  const base = fileBase(k);
  const used = new Set<string>();
  const nameFor = (s: string) => {
    let n = `${base}-${safeName(s, 'Certificate')}`;
    for (let i = 2; used.has(n.toLowerCase()); i++) n = `${base}-${safeName(s, 'Certificate')}-${i}`;
    used.add(n.toLowerCase());
    return n + '.pdf';
  };
  nameFor('Application');

  /** Quality setting last tried for each part, and the result. */
  const tried: number[] = [];
  const made: Made[] = [];
  const make = async (i: number, level: number, from: number, span: number) => {
    const p = parts[i];
    const label = level ? `Making ${p.title} smaller` : `Preparing ${p.title}`;
    await say(from, label);
    const tick: Tick = (f) => {
      if (o.stopped()) throw STOPPED;
      o.progress(from + span * f, label);
    };
    tried[i] = level;
    try {
      made[i] = p.att ? await attachmentPdf(p.att, level, k.paper, tick) : await ownPdf(p.doc!, level, p.text ?? '', cache, p.kind);
    } catch (e: any) {
      if (e === STOPPED) throw e;
      throw new Error(`"${p.title}" could not be added. ${p.att ? 'Remove it, or save it again as a PDF or JPG and add the new file.' : e?.message ?? ''}`.trim());
    }
  };
  const each: Output[] = [];
  for (const [i, p] of parts.entries()) {
    const [from, span] = [(i / parts.length) * 0.6, 0.6 / parts.length];
    await make(i, 0, from, span);
    while (made[i].b.length > limit && tried[i] < LAST) await make(i, nextLevel(tried[i], made[i].b.length / limit), from, span);
    each.push({ kind: p.kind, title: p.title, name: nameFor(p.kind === 'resume' ? 'Resume' : p.kind === 'letter' ? 'Cover-Letter' : p.title), blob: toBlob(made[i].b), pages: p.att?.pages ?? p.doc!.pages.length, fits: made[i].b.length <= limit, level: made[i].level });
  }

  const { PDFDocument } = await pdf();
  const { addOutline } = await import('../pdf/_build');
  const { copyWhole } = await import('../pdf/_whole');
  const join = async () => {
    await say(0.92, 'Joining the pages');
    const out = await PDFDocument.create();
    const marks: { title: string; ref: any }[] = [];
    for (const [i, m] of made.entries()) {
      const pages = await copyWhole(out, await PDFDocument.load(m.b, { updateMetadata: false }), Array.from({ length: each[i].pages }, (_, n) => n));
      pages.forEach((p) => out.addPage(p));
      if (pages[0]) marks.push({ title: parts[i].title, ref: pages[0].ref });
    }
    if (marks.length > 1) addOutline(out, marks);
    out.setTitle([k.name, k.job].map((x) => x.trim()).filter(Boolean).join(' - ') || 'Job application');
    if (k.name.trim()) out.setAuthor(k.name.trim());
    out.setCreator('Tuloza');
    return out.save();
  };
  const total = () => made.reduce((n, m) => n + m.b.length, 0);
  // Always reduce the largest file first, so one heavy scan does not blur the small certificates.
  let step = 0;
  const reduce = async () => {
    const i = made.map((_, n) => n).filter((n) => tried[n] < LAST && (parts[n].att || deva.test(parts[n].text ?? ''))).sort((a, b) => made[b].b.length - made[a].b.length)[0];
    if (i === undefined) return false;
    const rest = total() - made[i].b.length;
    const over = made[i].b.length / Math.max(limit - rest, limit / parts.length);
    await make(i, nextLevel(tried[i], over), 0.6 + 0.3 * (1 - 0.8 ** step++), 0.02);
    return true;
  };
  let merged: Uint8Array;
  for (;;) {
    while (total() > limit * 1.05 && (await reduce()));
    merged = await join();
    if (merged.length <= limit || !(await reduce())) break;
  }
  o.progress(1, 'Done');
  return [{ kind: 'all', title: 'Complete application', name: `${base}-Application.pdf`, blob: toBlob(merged), pages: each.reduce((n, x) => n + x.pages, 0), fits: merged.length <= limit, level: Math.max(0, ...made.map((m) => m.level)) }, ...each];
}
export const levelNote = (n: number) => (!n ? '' : n >= 4 ? 'Pictures were reduced a lot to fit. Open it and check that the small print is readable.' : `Pictures reduced to ${LEVELS[n].dpi} dpi to fit`);
