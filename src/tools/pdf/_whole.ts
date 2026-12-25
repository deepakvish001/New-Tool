/**
 * What belongs to a PDF as a whole and not to one page: form answers, bookmarks, link targets, layers and the tag tree.
 * Pages point into it and it points back at pages, so pages cannot simply be copied or removed: answers go missing,
 * or the content of a page that was left out stays hidden in the new file.
 */
import { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFNumber, PDFObjectCopier, PDFPage, PDFPageLeaf, PDFRef, type PDFObject } from '@cantoo/pdf-lib';

const N = (s: string) => PDFName.of(s);
type Key = string; // "12 0 R"

const dictOf = (o: unknown): PDFDict | null => (o instanceof PDFDict ? o : null);
const inside = (d: PDFDict | null, key: string): PDFObject | undefined => d?.lookup(N(key));
const listOf = (d: PDFDict | null, key: string): PDFObject[] => {
  const v = inside(d, key);
  return v instanceof PDFArray ? v.asArray() : [];
};
const textOf = (o: unknown): string | null => (o as { decodeText?: () => string } | undefined)?.decodeText?.() ?? null;
const boxesOf = (pages: PDFPage[]): Key[] => pages.flatMap((p) => listOf(p.node, 'Annots')).map(String);

/** Link targets that have a name ("chapter 2"), from both places where a PDF can keep them. */
function namedTargets(doc: PDFDocument): Map<string, PDFArray> {
  const ctx = doc.context;
  const out = new Map<string, PDFArray>();
  const add = (name: string | null, v: PDFObject) => {
    const o = ctx.lookup(v);
    const d = o instanceof PDFDict ? o.lookup(N('D')) : o;
    if (name !== null && d instanceof PDFArray) out.set(name, d);
  };
  for (const [k, v] of dictOf(inside(doc.catalog, 'Dests'))?.entries() ?? []) add(k.decodeText(), v);
  const seen = new Set<PDFDict>();
  const walk = (node: PDFDict | null) => {
    if (!node || seen.has(node)) return;
    seen.add(node);
    const names = listOf(node, 'Names');
    for (let i = 0; i + 1 < names.length; i += 2) add(textOf(ctx.lookup(names[i])), names[i + 1]);
    for (const kid of listOf(node, 'Kids')) walk(dictOf(ctx.lookup(kid)));
  };
  walk(dictOf(inside(dictOf(inside(doc.catalog, 'Names')), 'Dests')));
  return out;
}
/** Writes a named target on the link or bookmark itself, and returns where it goes. */
function direct(d: PDFDict, targets: Map<string, PDFArray>): PDFArray | null {
  let found: PDFArray | null = null;
  for (const [holder, key] of [[d, 'Dest'], [dictOf(inside(d, 'A')), 'D']] as const) {
    const now = inside(holder, key);
    const to = now instanceof PDFArray ? now : targets.get(textOf(now) ?? '\0');
    if (!to || !holder) continue;
    if (to !== now) holder.set(N(key), to);
    found ??= to;
  }
  return found;
}
const ready = new WeakSet<PDFDocument>();
function directLinks(doc: PDFDocument, targets = namedTargets(doc)) {
  if (ready.has(doc)) return;
  ready.add(doc);
  if (!targets.size) return;
  for (const p of doc.getPages())
    for (const ref of listOf(p.node, 'Annots')) {
      const a = dictOf(doc.context.lookup(ref));
      if (a) direct(a, targets);
    }
}

/**
 * Finds the form fields that have a box on one of the `stay` pages. The others, with their answers, are added to `dead`.
 * Returns the top fields that stay.
 */
function livingFields(doc: PDFDocument, stay: PDFPage[], dead: Set<Key>): PDFObject[] {
  const live = new Set(boxesOf(stay));
  const seen = new Set<Key>();
  const lives = (ref: PDFObject): boolean => {
    const k = ref.toString();
    if (dead.has(k) || seen.has(k)) return false;
    seen.add(k);
    const kids = listOf(dictOf(doc.context.lookup(ref)), 'Kids');
    // Look at every kid: each dead one has to be known.
    const ok = kids.length ? kids.filter(lives).length > 0 : live.has(k);
    if (!ok && ref instanceof PDFRef) dead.add(k);
    return ok;
  };
  return listOf(dictOf(inside(doc.catalog, 'AcroForm')), 'Fields').filter(lives);
}
/** Takes the refs in `dead` out of the lists of boxes. */
function cutKids(doc: PDFDocument, fields: PDFObject[], dead: Set<Key>) {
  const seen = new Set<Key>();
  for (const stack = [...fields]; stack.length; ) {
    const ref = stack.pop()!;
    if (seen.has(ref.toString())) continue;
    seen.add(ref.toString());
    const field = dictOf(doc.context.lookup(ref));
    const kids = listOf(field, 'Kids');
    if (!kids.length) continue;
    const left = kids.filter((k) => !dead.has(k.toString()));
    if (left.length < kids.length) field!.set(N('Kids'), doc.context.obj(left));
    stack.push(...left);
  }
}

/** Removes bookmarks to pages that are gone. Living bookmarks below such a one move up into its place. */
function cutBookmarks(doc: PDFDocument, dead: Set<Key>, targets: Map<string, PDFArray>) {
  const rootRef = doc.catalog.get(N('Outlines'));
  const root = dictOf(inside(doc.catalog, 'Outlines'));
  if (!root) return;
  const ctx = doc.context;
  const seen = new Set<Key>();
  const living = (parent: PDFDict): PDFRef[] => {
    const left: PDFRef[] = [];
    for (let ref = parent.get(N('First')); ref instanceof PDFRef && !seen.has(ref.toString()); ) {
      seen.add(ref.toString());
      const item = dictOf(ctx.lookup(ref));
      if (!item) break;
      const next = item.get(N('Next'));
      const to = direct(item, targets)?.get(0);
      const below = living(item);
      if (to instanceof PDFRef && dead.has(to.toString())) left.push(...below);
      else {
        // This entry leads into the tag tree, which holds the text of every page.
        item.delete(N('SE'));
        chain(item, ref, below);
        left.push(ref);
      }
      ref = next;
    }
    return left;
  };
  const chain = (parent: PDFDict, parentRef: PDFObject | undefined, items: PDFRef[]) => {
    items.forEach((ref, i) => {
      const item = ctx.lookup(ref, PDFDict);
      if (parentRef) item.set(N('Parent'), parentRef);
      for (const [k, v] of [['Prev', items[i - 1]], ['Next', items[i + 1]]] as const) v ? item.set(N(k), v) : item.delete(N(k));
    });
    if (!items.length) return ['First', 'Last', 'Count'].forEach((k) => parent.delete(N(k)));
    parent.set(N('First'), items[0]);
    parent.set(N('Last'), items[items.length - 1]);
    const open = inside(parent, 'Count');
    parent.set(N('Count'), PDFNumber.of(open instanceof PDFNumber && open.asNumber() < 0 ? -items.length : items.length));
  };
  const top = living(root);
  if (top.length) chain(root, rootRef, top);
  else doc.catalog.delete(N('Outlines'));
}

/**
 * Call this before pages are taken out of a document. It removes what the document as a whole still knows about them:
 * form answers, bookmarks, link targets and tags. Give the result to collectGarbage() as `dead`.
 */
export function forgetPages(doc: PDFDocument, gone: PDFPage[]): Set<Key> {
  const dead = new Set(gone.map((p) => p.ref.toString()));
  if (!gone.length) return dead;
  const stay = doc.getPages().filter((p) => !dead.has(p.ref.toString()));
  const targets = namedTargets(doc);
  directLinks(doc, targets);
  const live = new Set(boxesOf(stay));
  for (const k of boxesOf(gone)) if (!live.has(k)) dead.add(k);
  const form = dictOf(inside(doc.catalog, 'AcroForm'));
  if (form) {
    const fields = livingFields(doc, stay, dead);
    cutKids(doc, fields, dead);
    form.set(N('Fields'), doc.context.obj(fields));
    // XFA is a second copy of the whole form with all answers; CO is the order of its sums.
    for (const k of ['XFA', 'CO']) form.delete(N(k));
  }
  cutBookmarks(doc, dead, targets);
  // Links and bookmarks now carry their target themselves.
  dictOf(inside(doc.catalog, 'Names'))?.delete(N('Dests'));
  for (const k of ['Dests', 'StructTreeRoot', 'MarkInfo', 'Threads', 'PieceInfo', 'OpenAction']) doc.catalog.delete(N(k));
  for (const p of stay) p.node.delete(N('StructParents'));
  return dead;
}

/**
 * Copies pages (0-based) of `src` for `out`, like pdf-lib's copyPages(), and returns them for out.addPage(). Unlike
 * copyPages() it brings the form fields and layers along, keeps links between the copied pages working, and takes
 * nothing of the pages that are not in the list.
 */
export async function copyWhole(out: PDFDocument, src: PDFDocument, indices: number[]): Promise<PDFPage[]> {
  await src.flush();
  directLinks(src);
  const { context, catalog } = out;
  const all = src.getPages();
  const chosen = new Set(indices);
  const stay = all.filter((_, i) => chosen.has(i));
  const gone = all.filter((_, i) => !chosen.has(i));

  const dead = new Set(gone.map((p) => p.ref.toString()));
  const live = new Set(boxesOf(stay));
  for (const k of boxesOf(gone)) if (!live.has(k)) dead.add(k);
  const fields = livingFields(src, stay, dead);

  const copier = PDFObjectCopier.for(src.context, context);
  const placed = (copier as unknown as { traversedObjects: Map<PDFObject, PDFObject> }).traversedObjects;
  // Whatever is left out becomes a place where nothing is. The pages get their new place before anything is copied.
  const nowhere = context.nextRef();
  for (const k of dead) {
    const [num, gen] = k.split(' ').map(Number);
    placed.set(PDFRef.of(num, gen), nowhere);
  }
  const first = new Map<number, PDFRef>();
  for (const i of chosen) {
    const at = context.nextRef();
    first.set(i, at);
    placed.set(all[i].ref, at);
  }
  const used = new Set<number>();
  const pages = indices.map((i) => {
    const leaf = copier.copy(all[i].node as PDFPageLeaf);
    leaf.delete(N('StructParents'));
    let at = first.get(i)!;
    if (used.has(i)) {
      // The same page once more: a form box can only be in one place.
      at = context.nextRef();
      const left = listOf(leaf, 'Annots').filter((a) => inside(dictOf(context.lookup(a)), 'Subtype') !== N('Widget'));
      leaf.set(N('Annots'), context.obj(left));
    }
    used.add(i);
    context.assign(at, leaf);
    return PDFPage.of(leaf, at, out);
  });

  const more = (to: PDFDict, from: PDFDict, key: string) => {
    const list = listOf(from, key);
    if (list.length) to.set(N(key), context.obj([...listOf(to, key), ...list]));
  };
  const form = dictOf(inside(src.catalog, 'AcroForm'));
  if (form && fields.length) {
    const mine = fields.map((f) => copier.copy(f));
    cutKids(out, mine, new Set([nowhere.toString()]));
    let all = dictOf(inside(catalog, 'AcroForm'));
    if (!all) catalog.set(N('AcroForm'), (all = context.obj({ Fields: [] }) as PDFDict));
    // The same field name in two files would make them share one answer.
    const names = new Set(listOf(all, 'Fields').map((f) => textOf(inside(dictOf(context.lookup(f)), 'T'))));
    for (const f of mine) {
      const field = dictOf(context.lookup(f));
      const name = textOf(inside(field, 'T'));
      if (field && name !== null && names.has(name)) {
        let n = 2;
        while (names.has(`${name}_${n}`)) n++;
        field.set(N('T'), PDFHexString.fromText(`${name}_${n}`));
      }
    }
    dropSignatures(out, mine);
    all.set(N('Fields'), context.obj([...listOf(all, 'Fields'), ...mine]));
    shareLook(out, all, form, copier);
  }

  const layers = dictOf(inside(src.catalog, 'OCProperties'));
  if (layers) {
    const theirs = copier.copy(layers);
    const mine = dictOf(inside(catalog, 'OCProperties'));
    if (!mine) catalog.set(N('OCProperties'), theirs);
    else {
      const [a, b] = [mine, theirs].map((l) => dictOf(inside(l, 'D')));
      const known = new Set(listOf(mine, 'OCGs').map(String));
      more(mine, theirs, 'OCGs');
      if (a && b) {
        if (inside(b, 'BaseState') === N('OFF')) {
          // One file has one starting state: name the layers that are off.
          const on = new Set(listOf(b, 'ON').map(String));
          b.set(N('OFF'), context.obj(listOf(theirs, 'OCGs').filter((r) => !on.has(r.toString()) && !known.has(r.toString()))));
        }
        for (const k of ['ON', 'OFF', 'Order', 'AS']) more(a, b, k);
      }
    }
  }
  return pages;
}

/** A digital signature is only valid for the exact old file. Its picture stays, the broken seal goes. */
function dropSignatures(doc: PDFDocument, fields: PDFObject[]) {
  const seen = new Set<Key>();
  for (const stack = [...fields]; stack.length; ) {
    const ref = stack.pop()!;
    if (seen.has(ref.toString())) continue;
    seen.add(ref.toString());
    const f = dictOf(doc.context.lookup(ref));
    if (!f) continue;
    const v = f.get(N('V'));
    if (inside(f, 'FT') === N('Sig') && v) {
      f.delete(N('V'));
      if (v instanceof PDFRef) doc.context.delete(v);
    }
    stack.push(...listOf(f, 'Kids'));
  }
}

/** Fonts and settings that the boxes of a copied form need to be drawn. */
function shareLook(doc: PDFDocument, all: PDFDict, form: PDFDict, copier: PDFObjectCopier) {
  const { context } = doc;
  const part = (d: PDFDict, key: string): PDFDict => {
    if (!dictOf(inside(d, key))) d.set(N(key), context.obj({}));
    return d.lookup(N(key), PDFDict);
  };
  const theirs = dictOf(inside(form, 'DR'));
  if (theirs) {
    const mine = part(all, 'DR');
    for (const [k, v] of theirs.entries()) {
      const set = dictOf(context.lookup(copier.copy(v)));
      if (!set) continue;
      const to = part(mine, k.decodeText());
      for (const [name, res] of set.entries()) if (!to.get(name)) to.set(name, res);
    }
  }
  const da = form.get(N('DA'));
  if (da && !all.get(N('DA'))) all.set(N('DA'), copier.copy(da));
  // Some files leave drawing the answers to the program that shows them. That then goes for all files together, and
  // needs the font for ticks, which files with ready-made boxes may not name.
  if (String(inside(form, 'NeedAppearances')) === 'true') all.set(N('NeedAppearances'), context.obj(true));
  if (String(inside(all, 'NeedAppearances')) === 'true') {
    const fonts = part(part(all, 'DR'), 'Font');
    if (!fonts.get(N('ZaDb'))) fonts.set(N('ZaDb'), context.obj({ Type: 'Font', Subtype: 'Type1', BaseFont: 'ZapfDingbats' }));
  }
}
