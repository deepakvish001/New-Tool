/** Low-level PDF inspection helpers (fonts, colour spaces, object sizes, document features). */
import {
  PDFDocument,
  PDFName,
  PDFDict,
  PDFArray,
  PDFRef,
  PDFStream,
  PDFRawStream,
  PDFString,
  PDFHexString,
  PDFNumber,
  PDFBool,
  decodePDFRawStream,
  type PDFObject,
} from '@cantoo/pdf-lib';

export const N = (s: string) => PDFName.of(s);

export function lookup(doc: PDFDocument, o: unknown): PDFObject | undefined {
  return o instanceof PDFRef ? doc.context.lookup(o) : (o as PDFObject | undefined);
}
export function dictOf(doc: PDFDocument, o: unknown): PDFDict | undefined {
  const v = lookup(doc, o);
  if (v instanceof PDFDict) return v;
  if (v instanceof PDFStream) return v.dict;
  return undefined;
}
export function nameOf(o: unknown): string {
  return o instanceof PDFName ? o.decodeText() : '';
}
export function textOf(o: unknown): string {
  if (o instanceof PDFString || o instanceof PDFHexString) return o.decodeText();
  if (o instanceof PDFName) return o.decodeText();
  if (o instanceof PDFNumber) return String(o.asNumber());
  if (o instanceof PDFBool) return String(o.asBoolean());
  return '';
}

/** Header version "1.7" from the raw bytes. */
export function headerVersion(bytes: Uint8Array): string {
  const head = new TextDecoder('latin1').decode(bytes.subarray(0, 1024));
  return /%PDF-(\d\.\d)/.exec(head)?.[1] ?? '?';
}

export function decodeStream(s: PDFObject | undefined): Uint8Array | null {
  try {
    if (s instanceof PDFRawStream) return decodePDFRawStream(s).decode();
    if (s instanceof PDFStream) return s.getContents();
  } catch {
    /* unsupported filter */
  }
  return null;
}

/** Visit each page's resource dictionaries, including nested form XObjects. */
export function walkResources(doc: PDFDocument, pageIndex: number, visit: (res: PDFDict, depth: number) => void) {
  const page = doc.getPages()[pageIndex];
  const seen = new Set<PDFDict>();
  const go = (res: PDFDict | undefined, depth: number) => {
    if (!res || seen.has(res) || depth > 12) return;
    seen.add(res);
    visit(res, depth);
    const xo = dictOf(doc, res.get(N('XObject')));
    if (xo)
      for (const [, v] of xo.entries()) {
        const d = dictOf(doc, v);
        if (d && d.get(N('Subtype')) === N('Form')) go(dictOf(doc, d.get(N('Resources'))), depth + 1);
      }
    // Patterns and annotation appearances may have their own resources
    const pat = dictOf(doc, res.get(N('Pattern')));
    if (pat) for (const [, v] of pat.entries()) go(dictOf(doc, dictOf(doc, v)?.get(N('Resources'))), depth + 1);
  };
  go(dictOf(doc, page.node.Resources()), 0);
  const annots = lookup(doc, page.node.get(N('Annots')));
  if (annots instanceof PDFArray)
    for (const a of annots.asArray()) {
      const ap = dictOf(doc, dictOf(doc, a)?.get(N('AP')));
      const nAp = ap ? lookup(doc, ap.get(N('N'))) : undefined;
      const nd = nAp instanceof PDFStream ? nAp.dict : undefined;
      if (nd) go(dictOf(doc, nd.get(N('Resources'))), 1);
    }
}

export interface FontInfo {
  name: string;
  type: string;
  encoding: string;
  embedded: boolean;
  subset: boolean;
  pages: Set<number>;
  embeddedSize: number;
}

const STANDARD14 = new Set(['Times-Roman', 'Times-Bold', 'Times-Italic', 'Times-BoldItalic', 'Helvetica', 'Helvetica-Bold', 'Helvetica-Oblique', 'Helvetica-BoldOblique', 'Courier', 'Courier-Bold', 'Courier-Oblique', 'Courier-BoldOblique', 'Symbol', 'ZapfDingbats']);
export const isStandard14 = (n: string) => STANDARD14.has(n.replace(/^[A-Z]{6}\+/, ''));

export function listFonts(doc: PDFDocument): FontInfo[] {
  const map = new Map<PDFDict, FontInfo>();
  const n = doc.getPageCount();
  for (let i = 0; i < n; i++) {
    walkResources(doc, i, (res) => {
      const fonts = dictOf(doc, res.get(N('Font')));
      if (!fonts) return;
      for (const [, v] of fonts.entries()) {
        const f = dictOf(doc, v);
        if (!f) continue;
        let info = map.get(f);
        if (!info) {
          const subtype = nameOf(f.get(N('Subtype')));
          let base = nameOf(f.get(N('BaseFont'))) || textOf(f.get(N('Name'))) || '(unnamed)';
          let desc = dictOf(doc, f.get(N('FontDescriptor')));
          let type = subtype;
          if (subtype === 'Type0') {
            const desc0 = lookup(doc, f.get(N('DescendantFonts')));
            const d0 = desc0 instanceof PDFArray ? dictOf(doc, desc0.get(0)) : undefined;
            if (d0) {
              desc = dictOf(doc, d0.get(N('FontDescriptor')));
              type = `Type0 (${nameOf(d0.get(N('Subtype'))) || 'CID'})`;
            }
          }
          let embedded = false;
          let size = 0;
          let fileKind = '';
          if (desc)
            for (const k of ['FontFile', 'FontFile2', 'FontFile3']) {
              const ff = lookup(doc, desc.get(N(k)));
              if (ff instanceof PDFStream) {
                embedded = true;
                size = ff instanceof PDFRawStream ? ff.contents.length : 0;
                fileKind = k === 'FontFile2' ? 'TrueType' : k === 'FontFile3' ? nameOf(ff.dict.get(N('Subtype'))) || 'CFF' : 'Type 1';
              }
            }
          if (subtype === 'Type3') embedded = true;
          const enc = f.get(N('Encoding'));
          const encoding = enc instanceof PDFName ? enc.decodeText() : enc ? 'Custom' : subtype === 'Type0' ? 'Identity' : 'Built-in';
          info = {
            name: base,
            type: fileKind && !type.includes(fileKind) ? `${type} · ${fileKind}` : type,
            encoding,
            embedded,
            subset: /^[A-Z]{6}\+/.test(base),
            pages: new Set(),
            embeddedSize: size,
          };
          base = info.name;
          map.set(f, info);
        }
        info.pages.add(i);
      }
    });
  }
  return [...map.values()];
}

export interface ColorUsage {
  spaces: Map<string, Set<number>>;
  images: { page: number; name: string; space: string; w: number; h: number; bpc: number }[];
}

/** Describe a colour space object, e.g. "DeviceCMYK", "ICCBased (RGB)", "Separation (PANTONE 123 C)". */
export function describeColorSpace(doc: PDFDocument, cs: unknown): string {
  const v = lookup(doc, cs);
  if (v instanceof PDFName) {
    const n = v.decodeText();
    return n === 'RGB' ? 'DeviceRGB' : n === 'CMYK' ? 'DeviceCMYK' : n === 'G' ? 'DeviceGray' : n;
  }
  if (v instanceof PDFArray) {
    const kind = nameOf(lookup(doc, v.get(0)));
    if (kind === 'ICCBased') {
      const s = lookup(doc, v.get(1));
      const nComp = s instanceof PDFStream ? (s.dict.get(N('N')) as PDFNumber | undefined)?.asNumber() : undefined;
      return `ICCBased (${nComp === 4 ? 'CMYK' : nComp === 1 ? 'Gray' : 'RGB'})`;
    }
    if (kind === 'Separation') return `Separation (${nameOf(lookup(doc, v.get(1))) || 'spot'})`;
    if (kind === 'DeviceN') {
      const names = lookup(doc, v.get(1));
      return `DeviceN (${names instanceof PDFArray ? names.asArray().map(nameOf).join(', ') : ''})`;
    }
    if (kind === 'Indexed') return `Indexed → ${describeColorSpace(doc, v.get(1))}`;
    if (kind === 'Pattern') return 'Pattern';
    if (kind) return kind;
  }
  return 'Unknown';
}

export function colorFamily(desc: string): 'RGB' | 'CMYK' | 'Gray' | 'Spot' | 'Other' {
  if (/CMYK/.test(desc)) return 'CMYK';
  if (/RGB|CalRGB|Lab/.test(desc)) return 'RGB';
  if (/Gray|CalGray/.test(desc)) return 'Gray';
  if (/Separation|DeviceN/.test(desc)) return 'Spot';
  return 'Other';
}

export function colorUsage(doc: PDFDocument): ColorUsage {
  const spaces = new Map<string, Set<number>>();
  const images: ColorUsage['images'] = [];
  const add = (k: string, p: number) => {
    if (!spaces.has(k)) spaces.set(k, new Set());
    spaces.get(k)!.add(p);
  };
  const pages = doc.getPages();
  const seenImg = new Set<PDFObject>();
  pages.forEach((page, i) => {
    // Content stream operators
    const contents = lookup(doc, page.node.get(N('Contents')));
    const streams = contents instanceof PDFArray ? contents.asArray().map((x) => lookup(doc, x)) : [contents];
    for (const s of streams) {
      const bytes = decodeStream(s);
      if (!bytes) continue;
      const txt = new TextDecoder('latin1').decode(bytes.length > 4e6 ? bytes.subarray(0, 4e6) : bytes);
      if (/(^|\s)(rg|RG)(\s|$)/m.test(txt)) add('DeviceRGB', i);
      if (/(^|\s)(k|K)(\s|$)/m.test(txt)) add('DeviceCMYK', i);
      if (/(^|\s)(g|G)(\s|$)/m.test(txt)) add('DeviceGray', i);
    }
    walkResources(doc, i, (res) => {
      const cs = dictOf(doc, res.get(N('ColorSpace')));
      if (cs) for (const [, v] of cs.entries()) add(describeColorSpace(doc, v), i);
      const xo = dictOf(doc, res.get(N('XObject')));
      if (xo)
        for (const [k, v] of xo.entries()) {
          const d = dictOf(doc, v);
          if (!d || d.get(N('Subtype')) !== N('Image')) continue;
          const obj = lookup(doc, v)!;
          if (seenImg.has(obj)) continue;
          seenImg.add(obj);
          const isMask = (d.get(N('ImageMask')) as PDFBool | undefined)?.asBoolean?.();
          const space = isMask ? 'Stencil mask' : d.get(N('ColorSpace')) ? describeColorSpace(doc, d.get(N('ColorSpace'))) : nameOf(d.get(N('Filter'))) === 'JPXDecode' ? 'JPEG 2000 (embedded)' : 'Unknown';
          if (!isMask) add(space, i);
          images.push({
            page: i,
            name: k.decodeText(),
            space,
            w: (d.get(N('Width')) as PDFNumber | undefined)?.asNumber?.() ?? 0,
            h: (d.get(N('Height')) as PDFNumber | undefined)?.asNumber?.() ?? 0,
            bpc: (d.get(N('BitsPerComponent')) as PDFNumber | undefined)?.asNumber?.() ?? 0,
          });
        }
    });
  });
  return { spaces, images };
}

export interface SizeItem {
  ref: string;
  kind: string;
  bytes: number;
  detail: string;
}

/** Classify every indirect object and its stored size. */
export function sizeBreakdown(doc: PDFDocument): SizeItem[] {
  const ctx = doc.context;
  const fontFiles = new Set<PDFObject>();
  const contentStreams = new Set<PDFObject>();
  for (const p of doc.getPages()) {
    const c = lookup(doc, p.node.get(N('Contents')));
    for (const s of c instanceof PDFArray ? c.asArray().map((x) => lookup(doc, x)) : [c]) if (s) contentStreams.add(s);
  }
  for (const [, obj] of ctx.enumerateIndirectObjects()) {
    if (obj instanceof PDFDict && obj.get(N('Type')) === N('FontDescriptor'))
      for (const k of ['FontFile', 'FontFile2', 'FontFile3']) {
        const ff = lookup(doc, obj.get(N(k)));
        if (ff) fontFiles.add(ff);
      }
  }
  const out: SizeItem[] = [];
  for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
    let bytes = 0;
    try {
      bytes = obj.sizeInBytes();
    } catch {
      bytes = 0;
    }
    let kind = 'Other objects';
    let detail = '';
    if (obj instanceof PDFStream) {
      const d = obj.dict;
      const sub = nameOf(d.get(N('Subtype')));
      const type = nameOf(d.get(N('Type')));
      if (sub === 'Image') {
        kind = 'Images';
        const w = (d.get(N('Width')) as PDFNumber | undefined)?.asNumber?.() ?? 0;
        const hh = (d.get(N('Height')) as PDFNumber | undefined)?.asNumber?.() ?? 0;
        const f = d.get(N('Filter'));
        const filt = f instanceof PDFArray ? f.asArray().map(nameOf).join('+') : nameOf(f);
        detail = `${w}×${hh} ${filt.replace('Decode', '') || 'raw'}`;
      } else if (fontFiles.has(obj)) {
        kind = 'Fonts';
        detail = 'Embedded font program';
      } else if (contentStreams.has(obj)) {
        kind = 'Page content';
        detail = 'Page drawing instructions';
      } else if (sub === 'Form') {
        kind = 'Forms & graphics';
        detail = 'Form XObject';
      } else if (type === 'Metadata' || sub === 'XML') {
        kind = 'Metadata';
        detail = 'XMP metadata';
      } else if (type === 'EmbeddedFile') {
        kind = 'Attachments';
        detail = textOf(d.get(N('Subtype'))) || 'Embedded file';
      } else if (d.get(N('N')) && d.get(N('Alternate'))) {
        kind = 'Color profiles';
        detail = 'ICC profile';
      } else if (type === 'ObjStm' || type === 'XRef') {
        kind = 'Structure';
      } else {
        kind = 'Other streams';
        detail = type || sub || '';
      }
    } else if (obj instanceof PDFDict) {
      const type = nameOf(obj.get(N('Type')));
      if (type === 'Font' || type === 'FontDescriptor') kind = 'Fonts';
      else if (type === 'Annot') kind = 'Annotations & forms';
      else if (type === 'Page' || type === 'Pages') kind = 'Structure';
      else if (obj.get(N('FT')) || obj.get(N('Fields'))) kind = 'Annotations & forms';
      detail = type;
    }
    out.push({ ref: ref.toString(), kind, bytes, detail });
  }
  return out;
}

export interface DocFeatures {
  header: string;
  catalogVersion: string;
  pages: number;
  linearized: boolean;
  tagged: boolean;
  pdfa: string;
  forms: number;
  xfa: boolean;
  javascript: boolean;
  attachments: number;
  outlines: boolean;
  layers: boolean;
  signatures: number;
  transparency: boolean;
  objectStreams: boolean;
  pageLabels: boolean;
  annotations: number;
  lang: string;
}

export function features(doc: PDFDocument, bytes: Uint8Array): DocFeatures {
  const cat = doc.catalog;
  const head = new TextDecoder('latin1').decode(bytes.subarray(0, 2048));
  const acro = dictOf(doc, cat.get(N('AcroForm')));
  let forms = 0;
  let sigs = 0;
  if (acro) {
    const fields = lookup(doc, acro.get(N('Fields')));
    const walk = (arr: unknown, depth = 0) => {
      const a = lookup(doc, arr);
      if (!(a instanceof PDFArray) || depth > 20) return;
      for (const f of a.asArray()) {
        const d = dictOf(doc, f);
        if (!d) continue;
        const kids = d.get(N('Kids'));
        if (d.get(N('FT')) === N('Sig')) sigs++;
        if (kids && lookup(doc, kids) instanceof PDFArray && (lookup(doc, kids) as PDFArray).asArray().some((k) => dictOf(doc, k)?.get(N('T')))) walk(kids, depth + 1);
        else forms++;
      }
    };
    walk(fields);
  }
  const names = dictOf(doc, cat.get(N('Names')));
  const countTree = (tree: PDFDict | undefined): number => {
    if (!tree) return 0;
    const nm = lookup(doc, tree.get(N('Names')));
    let n = nm instanceof PDFArray ? Math.floor(nm.size() / 2) : 0;
    const kids = lookup(doc, tree.get(N('Kids')));
    if (kids instanceof PDFArray) for (const k of kids.asArray()) n += countTree(dictOf(doc, k));
    return n;
  };
  let transparency = false;
  let annotations = 0;
  const pages = doc.getPages();
  pages.forEach((p, i) => {
    if (p.node.get(N('Group'))) transparency = true;
    const an = lookup(doc, p.node.get(N('Annots')));
    if (an instanceof PDFArray) annotations += an.size();
    if (!transparency && i < 50)
      walkResources(doc, i, (res) => {
        const gs = dictOf(doc, res.get(N('ExtGState')));
        if (gs)
          for (const [, v] of gs.entries()) {
            const d = dictOf(doc, v);
            const ca = d?.get(N('ca')) ?? d?.get(N('CA'));
            if ((ca instanceof PDFNumber && ca.asNumber() < 1) || (d?.get(N('SMask')) && d.get(N('SMask')) !== N('None'))) transparency = true;
          }
      });
  });
  const meta = lookup(doc, cat.get(N('Metadata')));
  let pdfa = '';
  const xmp = decodeStream(meta);
  if (xmp) {
    const x = new TextDecoder().decode(xmp);
    const part = /pdfaid:part(?:>|=")(\d)/.exec(x)?.[1];
    const conf = /pdfaid:conformance(?:>|=")([A-Za-z])/.exec(x)?.[1];
    if (part) pdfa = `PDF/A-${part}${(conf ?? '').toLowerCase()}`;
  }
  let objectStreams = false;
  for (const [, o] of doc.context.enumerateIndirectObjects()) if (o instanceof PDFStream && o.dict.get(N('Type')) === N('ObjStm')) objectStreams = true;
  objectStreams ||= /\/Type\s*\/ObjStm/.test(new TextDecoder('latin1').decode(bytes.subarray(0, Math.min(bytes.length, 4e6))));
  const mark = dictOf(doc, cat.get(N('MarkInfo')));
  return {
    header: headerVersion(bytes),
    catalogVersion: nameOf(cat.get(N('Version'))),
    pages: pages.length,
    linearized: /\/Linearized/.test(head),
    tagged: !!cat.get(N('StructTreeRoot')) || (mark?.get(N('Marked')) as PDFBool | undefined)?.asBoolean?.() === true,
    pdfa,
    forms,
    xfa: !!acro?.get(N('XFA')),
    javascript: !!dictOf(doc, names?.get(N('JavaScript'))) || /\/JS\b|\/JavaScript\b/.test(new TextDecoder('latin1').decode(bytes.subarray(0, Math.min(bytes.length, 2e6)))),
    attachments: countTree(dictOf(doc, names?.get(N('EmbeddedFiles')))),
    outlines: !!dictOf(doc, cat.get(N('Outlines')))?.get(N('First')),
    layers: !!cat.get(N('OCProperties')),
    signatures: sigs,
    transparency,
    objectStreams,
    pageLabels: !!cat.get(N('PageLabels')),
    annotations,
    lang: textOf(cat.get(N('Lang'))),
  };
}
