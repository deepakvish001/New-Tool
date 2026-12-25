// Reads and writes PDF files. pdf.js (in pdf.js) shows pages; pdf-lib (here) changes them.
import { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFNumber, PDFObjectCopier, PDFPage, PDFPageLeaf, PDFPageTree, PDFRawStream, PDFRef, PDFStream, ParseSpeeds } from './vendor/pdf-lib.esm.min.js';
import { answer } from './rpc.js';

const N = (s) => PDFName.of(s);

async function load({ bytes, password, encrypted }) {
  const o = { updateMetadata: false, parseSpeed: ParseSpeeds.Fastest };
  if (!encrypted) {
    try {
      return await PDFDocument.load(bytes, o);
    } catch (e) {
      if (!/encrypted/i.test(String(e?.message))) throw e;
    }
  }
  // Open with the password, then drop what is left of the lock.
  const t = (await PDFDocument.load(bytes, { ...o, ignoreEncryption: true })).context.trailerInfo;
  const doc = await PDFDocument.load(bytes, { ...o, password: password ?? '' });
  const ctx = doc.context;
  if (!ctx.trailerInfo.Info && t.Info) ctx.trailerInfo.Info = t.Info;
  if (t.Encrypt instanceof PDFRef) ctx.delete(t.Encrypt);
  delete ctx.trailerInfo.Encrypt;
  for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
    const dict = obj instanceof PDFDict ? obj : obj?.dict;
    if (dict instanceof PDFDict && dict.get(N('Type')) === N('XRef')) ctx.delete(ref);
  }
  return doc;
}
const save = async (doc) => new Blob([await doc.save({ useObjectStreams: true, objectsPerTick: Infinity })], { type: 'application/pdf' });

/** A digital signature covers the exact file, so any change ends it. */
function signed(doc) {
  const form = doc.catalog.lookup(N('AcroForm'));
  const flags = form instanceof PDFDict ? form.lookup(N('SigFlags')) : null;
  return flags instanceof PDFNumber && (flags.asNumber() & 1) === 1;
}

/** Removes everything that cannot be reached any more; `dead` objects count as gone. */
function sweep(doc, dead = new Set()) {
  const ctx = doc.context;
  const seen = new Set();
  const stack = [ctx.trailerInfo.Root, ctx.trailerInfo.Info];
  while (stack.length) {
    const o = stack.pop();
    if (o instanceof PDFRef) {
      const k = o.toString();
      if (seen.has(k) || dead.has(k)) continue;
      seen.add(k);
      stack.push(ctx.lookup(o));
    } else if (o instanceof PDFDict) for (const [, v] of o.entries()) stack.push(v);
    else if (o instanceof PDFArray) stack.push(...o.asArray());
    else if (o instanceof PDFStream) stack.push(o.dict);
  }
  for (const [ref] of ctx.enumerateIndirectObjects()) if (!seen.has(ref.toString())) ctx.delete(ref);
}

/** Same look, tighter file: packs loose streams and drops previews and leftovers. */
function tidy(doc) {
  const ctx = doc.context;
  for (const d of [doc.catalog, ...doc.getPages().map((p) => p.node)]) {
    d.delete(N('PieceInfo'));
    d.delete(N('Thumb'));
  }
  for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream) || obj.contents.length < 256 || obj.dict.get(N('Filter'))) continue;
    if ([N('XRef'), N('ObjStm')].includes(obj.dict.get(N('Type')))) continue;
    const rest = Object.fromEntries(obj.dict.entries().filter(([k]) => k !== N('Length')).map(([k, v]) => [k.decodeText(), v]));
    ctx.assign(ref, ctx.flateStream(obj.contents, rest));
  }
  sweep(doc);
}

/** Drops the tag tree for screen readers, often the largest part of a file from Chrome or Word. Looks stay the same. */
function untag(doc) {
  // Bookmarks point into the tree and would keep it alive.
  for (const [, o] of doc.context.enumerateIndirectObjects()) if (o instanceof PDFDict && o.get(N('Title')) && o.get(N('Parent'))) o.delete(N('SE'));
  for (const k of ['StructTreeRoot', 'MarkInfo']) doc.catalog.delete(N(k));
  for (const p of doc.getPages()) p.node.delete(N('StructParents'));
}

const listOf = (dict, key) => {
  const v = dict instanceof PDFDict ? dict.lookup(N(key)) : null;
  return v instanceof PDFArray ? v.asArray() : [];
};
/** Links may name their target ("chapter 2") in a list of the whole file. Writes the target on the link itself. */
function directLinks(doc) {
  const ctx = doc.context;
  const targets = new Map();
  const text = (o) => o?.decodeText?.() ?? null;
  const add = (name, v) => {
    const o = ctx.lookup(v);
    const d = o instanceof PDFDict ? o.lookup(N('D')) : o;
    if (name !== null && d instanceof PDFArray) targets.set(name, d);
  };
  const old = doc.catalog.lookup(N('Dests'));
  if (old instanceof PDFDict) for (const [k, v] of old.entries()) add(k.decodeText(), v);
  const seen = new Set();
  const walk = (node) => {
    if (!(node instanceof PDFDict) || seen.has(node)) return;
    seen.add(node);
    const names = listOf(node, 'Names');
    for (let i = 0; i + 1 < names.length; i += 2) add(text(ctx.lookup(names[i])), names[i + 1]);
    for (const kid of listOf(node, 'Kids')) walk(ctx.lookup(kid));
  };
  const names = doc.catalog.lookup(N('Names'));
  if (names instanceof PDFDict) walk(names.lookup(N('Dests')));
  if (!targets.size) return;
  for (const p of doc.getPages())
    for (const ref of listOf(p.node, 'Annots')) {
      const a = ctx.lookup(ref);
      if (!(a instanceof PDFDict)) continue;
      const act = a.lookup(N('A'));
      for (const [d, k] of [[a, 'Dest'], [act, 'D']]) {
        const hit = d instanceof PDFDict && targets.get(text(d.lookup(N(k))));
        if (hit) d.set(N(k), hit);
      }
    }
}

/** Takes the boxes in `dead` out of the form, and every field that has no box left, with its answer. */
function pruneForm(doc, dead) {
  const form = doc.catalog.lookup(N('AcroForm'));
  if (!(form instanceof PDFDict)) return;
  const ctx = doc.context;
  const seen = new Set();
  const stays = (ref) => {
    const k = ref.toString();
    if (dead.has(k) || seen.has(k)) return false;
    seen.add(k);
    const field = ctx.lookup(ref);
    const kids = listOf(field, 'Kids');
    if (!kids.length) return true;
    const left = kids.filter(stays);
    field.set(N('Kids'), ctx.obj(left));
    if (!left.length) dead.add(k);
    return left.length > 0;
  };
  form.set(N('Fields'), ctx.obj(listOf(form, 'Fields').filter(stays)));
  // The order of sums, and a second copy of all answers.
  for (const k of ['CO', 'XFA']) form.delete(N(k));
}

/** Keeps only the pages in `pick` (0-based). Nothing of the other pages may stay behind in the file. */
function keep(doc, pick) {
  directLinks(doc);
  const ctx = doc.context;
  const all = doc.getPages();
  const chosen = new Set(pick);
  const oldTree = doc.catalog.get(N('Pages'));
  const tree = PDFPageTree.withContext(ctx);
  const treeRef = ctx.register(tree);
  for (const i of pick) {
    const { node, ref } = all[i];
    // Size and fonts may be written once for all pages: put them on the page itself.
    for (const k of PDFPageLeaf.InheritableEntries) {
      const v = node.get(N(k)) ?? node.getInheritableAttribute(N(k));
      if (v) node.set(N(k), v);
    }
    node.set(N('Parent'), treeRef);
    tree.pushLeafNode(ref);
  }
  doc.catalog.set(N('Pages'), treeRef);
  doc.catalog.delete(N('PageLabels'));
  doc.pageCache.invalidate();
  doc.pageCount = undefined;
  const dead = new Set(all.filter((_, i) => !chosen.has(i)).map((p) => p.ref.toString()));
  if (oldTree instanceof PDFRef) dead.add(oldTree.toString());
  const boxes = (list) => list.flatMap((p) => listOf(p.node, 'Annots')).map(String);
  const live = new Set(boxes(all.filter((_, i) => chosen.has(i))));
  for (const k of boxes(all.filter((_, i) => !chosen.has(i)))) if (!live.has(k)) dead.add(k);
  pruneForm(doc, dead);
  untag(doc);
  for (const k of ['Outlines', 'Dests', 'Names', 'OpenAction', 'Threads']) doc.catalog.delete(N(k));
  sweep(doc, dead);
}

const drawn = (bitmap, w, h) => {
  const c = new OffscreenCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  g.imageSmoothingQuality = 'high';
  g.drawImage(bitmap, 0, 0, c.width, c.height);
  return c;
};
const jpeg = async (canvas, quality) => new Uint8Array(await (await canvas.convertToBlob({ type: 'image/jpeg', quality })).arrayBuffer());

// ---- Under a limit -------------------------------------------------------------
// Two ways down, each from best to smallest: [dots per inch, JPG quality].
const PICTURES = [[220, 0.8], [190, 0.75], [165, 0.7], [145, 0.65], [128, 0.6], [112, 0.54], [98, 0.48], [86, 0.42], [76, 0.36], [66, 0.32]];
const PAGES = [[150, 0.7], [138, 0.62], [126, 0.55], [115, 0.49], [105, 0.43], [95, 0.38], [85, 0.34], [75, 0.3], [64, 0.27], [54, 0.24], [45, 0.22]];
/** The file being made smaller; one at a time. */
let job = null;

const isPicture = (o) => o instanceof PDFRawStream && o.dict.get(N('Subtype')) === N('Image');
/** A picture that can be written again as a plain JPG without changing the page. */
function plainPicture(ref) {
  const s = job.doc.context.lookup(ref);
  if (!isPicture(s) || s.contents.length < 12 * 1024) return null;
  const d = s.dict;
  if (['Mask', 'ImageMask'].some((k) => d.get(N(k))) || d.lookup(N('SMask'))?.dict?.get(N('Matte'))) return null;
  const bits = d.lookup(N('BitsPerComponent'));
  if (bits instanceof PDFNumber && bits.asNumber() < 8) return null;
  const f = d.lookup(N('Filter'));
  const filters = f instanceof PDFArray ? f.asArray() : [f];
  return filters.some((x) => x === N('JBIG2Decode') || x === N('CCITTFaxDecode')) ? null : s;
}

/** Page picture with white room around it, or a page of the picture's own shape. */
async function picturePage(out, { bitmap, paper }) {
  const land = bitmap.width > bitmap.height;
  const [W, H] = land ? [841.89, 595.28] : [595.28, 841.89];
  const m = paper === 'a4' ? 14 : 0;
  const k = Math.min((W - m * 2) / bitmap.width, (H - m * 2) / bitmap.height);
  const w = bitmap.width * k;
  const h = bitmap.height * k;
  const px = Math.min(1, ((w / 72) * 200) / bitmap.width);
  const img = await out.embedJpg(await jpeg(drawn(bitmap, bitmap.width * px, bitmap.height * px), 0.88));
  bitmap.close();
  const page = out.addPage(m ? [W, H] : [w, h]);
  page.drawImage(img, { x: (page.getWidth() - w) / 2, y: (page.getHeight() - h) / 2, width: w, height: h });
}

/** Adds all pages of a file, with what they need from the file as a whole: links, form fields and layers. */
function append(j, src) {
  const { context, catalog } = j.doc;
  const no = ++j.files;
  directLinks(src);
  const copier = PDFObjectCopier.for(src.context, context);
  // Every page gets its new place first, so links and fields find the copy and do not bring a second one.
  const pages = src.getPages().map(({ node, ref }) => {
    const at = context.nextRef();
    copier.traversedObjects.set(ref, at);
    return { node, at };
  });
  for (const { node, at } of pages) {
    const leaf = copier.copy(node);
    leaf.delete(N('StructParents'));
    context.assign(at, leaf);
    j.doc.addPage(PDFPage.of(leaf, at, j.doc));
  }
  const bring = (key) => {
    const theirs = src.catalog.lookup(N(key));
    const mine = catalog.lookup(N(key));
    return [theirs instanceof PDFDict ? copier.copy(theirs) : null, mine instanceof PDFDict ? mine : null];
  };
  const more = (to, from, key) => {
    const list = listOf(from, key);
    if (list.length) to.set(N(key), context.obj([...listOf(to, key), ...list]));
  };

  const [form, myForm] = bring('AcroForm');
  if (form) {
    for (const k of ['XFA', 'SigFlags', 'CO']) form.delete(N(k));
    if (!myForm) catalog.set(N('AcroForm'), form);
    else {
      // The same field name in two files would make them share one answer.
      for (const ref of listOf(form, 'Fields')) {
        const field = context.lookup(ref);
        const name = field instanceof PDFDict ? field.lookup(N('T')) : null;
        if (name) field.set(N('T'), PDFHexString.fromText(`${no}-${name.decodeText()}`));
      }
      more(myForm, form, 'Fields');
      if (!myForm.get(N('DA')) && form.get(N('DA'))) myForm.set(N('DA'), form.get(N('DA')));
      const [a, b] = [myForm, form].map((f) => f.lookup(N('DR')));
      if (b instanceof PDFDict && !(a instanceof PDFDict)) myForm.set(N('DR'), b);
      else if (b instanceof PDFDict) {
        const [x, y] = [a, b].map((f) => f.lookup(N('Font')));
        if (y instanceof PDFDict && !(x instanceof PDFDict)) a.set(N('Font'), y);
        else if (y instanceof PDFDict) for (const [k, v] of y.entries()) if (!x.get(k)) x.set(k, v);
      }
    }
  }
  // Some files leave drawing the answers to the program that shows them. That then goes for all files together, and
  // needs the font for ticks, which files with ready-made boxes may not name.
  const all = catalog.lookup(N('AcroForm'));
  if (form && [form, all].some((f) => String(f.get(N('NeedAppearances'))) === 'true')) {
    all.set(N('NeedAppearances'), context.obj(true));
    const part = (dict, key) => dict.lookup(N(key)) ?? (dict.set(N(key), context.obj({})), dict.lookup(N(key)));
    const fonts = part(part(all, 'DR'), 'Font');
    if (!fonts.get(N('ZaDb'))) fonts.set(N('ZaDb'), context.obj({ Type: 'Font', Subtype: 'Type1', BaseFont: 'ZapfDingbats' }));
  }
  const [layers, myLayers] = bring('OCProperties');
  if (layers && !myLayers) catalog.set(N('OCProperties'), layers);
  else if (layers) {
    const [a, b] = [myLayers, layers].map((l) => l.lookup(N('D')));
    more(myLayers, layers, 'OCGs');
    if (a instanceof PDFDict && b instanceof PDFDict) {
      if (b.get(N('BaseState')) === N('OFF')) {
        // One file can have only one starting state: name the layers that are off.
        const on = new Set(listOf(b, 'ON').map(String));
        b.set(N('OFF'), context.obj(listOf(layers, 'OCGs').filter((r) => !on.has(r.toString()))));
      }
      for (const k of ['ON', 'OFF', 'Order', 'AS']) more(a, b, k);
    }
  }
}

let joined = null;
answer({
  // Joining: start, one message for each file, then the end.
  async joinStart() {
    joined = { doc: await PDFDocument.create({ updateMetadata: false }), signed: false, files: 0 };
  },
  async joinAdd({ part }) {
    if (part.bitmap) return picturePage(joined.doc, part);
    const src = await load(part);
    joined.signed ||= signed(src);
    append(joined, src);
  },
  async joinEnd() {
    const j = joined;
    joined = null;
    return { blob: await save(j.doc), signed: j.signed };
  },
  async pick({ file, pages }) {
    const doc = await load(file);
    const was = signed(doc);
    keep(doc, pages);
    return { blob: await save(doc), signed: was };
  },

  async shrinkStart({ file }) {
    const doc = await load(file);
    const was = signed(doc);
    tidy(doc);
    const blob = await save(doc);
    let pictures = 0;
    for (const [, o] of doc.context.enumerateIndirectObjects()) if (isPicture(o)) pictures += o.contents.length;
    job = { doc, base: blob.size, found: [], pages: [] };
    return { blob, signed: was, pictures };
  },
  /** The same without tags; the steps after this one build on it. */
  async shrinkBare() {
    untag(job.doc);
    sweep(job.doc);
    const blob = await save(job.doc);
    job.base = blob.size;
    return blob;
  },
  /** One picture of the file, written in every step's size and quality. */
  async shrinkPicture({ ref, bitmap, points }) {
    const target = PDFRef.of(ref.num, ref.gen);
    const old = plainPicture(target);
    if (!old) return bitmap.close();
    const steps = [];
    for (const [dpi, q] of PICTURES) {
      const k = Math.min(1, Math.max(64, (points / 72) * dpi) / Math.max(bitmap.width, bitmap.height));
      const c = drawn(bitmap, bitmap.width * k, bitmap.height * k);
      const bytes = await jpeg(c, q);
      const best = steps.at(-1);
      steps.push(bytes.length < (best?.bytes.length ?? old.contents.length * 0.92) ? { bytes, w: c.width, h: c.height } : best);
    }
    bitmap.close();
    job.found.push({ target, old, steps });
  },
  async shrinkFit({ limit }) {
    const { doc, base, found } = job;
    let last = null;
    for (let i = 0; i < PICTURES.length; i++) {
      const guess = found.reduce((n, f) => n - (f.steps[i] ? f.old.contents.length - f.steps[i].bytes.length : 0), base);
      if (guess > limit * 1.03 && i < PICTURES.length - 1) continue;
      for (const { target, old, steps } of found) {
        const s = steps[i];
        if (!s) continue;
        const dict = { Type: 'XObject', Subtype: 'Image', Width: s.w, Height: s.h, ColorSpace: 'DeviceRGB', BitsPerComponent: 8, Filter: 'DCTDecode' };
        for (const k of ['Interpolate', 'OC', 'SMask']) if (old.dict.get(N(k))) dict[k] = old.dict.get(N(k));
        doc.context.assign(target, doc.context.stream(s.bytes, dict));
      }
      last = { blob: await save(doc), dpi: PICTURES[i][0] };
      if (last.blob.size <= limit) break;
    }
    return last;
  },
  /** One whole page as a picture, drawn at PAGES[0] dots per inch. */
  async shrinkPage({ bitmap, width, height }) {
    const steps = await Promise.all(PAGES.map(([dpi, q]) => jpeg(drawn(bitmap, (bitmap.width * dpi) / PAGES[0][0], (bitmap.height * dpi) / PAGES[0][0]), q)));
    bitmap.close();
    job.pages.push({ width, height, steps });
  },
  async shrinkPagesFit({ limit }) {
    const { pages, doc: old } = job;
    const room = 900 + 450 * pages.length;
    let i = PAGES.findIndex((_, n) => pages.reduce((s, p) => s + p.steps[n].length, room) <= limit);
    if (i < 0) i = PAGES.length - 1;
    const out = await PDFDocument.create({ updateMetadata: false });
    const title = old.getTitle();
    if (title) out.setTitle(title);
    for (const p of pages) out.addPage([p.width, p.height]).drawImage(await out.embedJpg(p.steps[i]), { x: 0, y: 0, width: p.width, height: p.height });
    return { blob: await save(out), dpi: PAGES[i][0] };
  },
  shrinkEnd: () => void (job = null),
});
