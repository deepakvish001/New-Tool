/** The font without shapes of _ocr-layer.ts, added to a document of pdf-lib. */
import { PDFName, PDFString, type PDFDocument, type PDFRef } from '@cantoo/pdf-lib';
import { FONT_PARTS, toUnicode } from './_ocr-layer';

export function addBlankFont(doc: PDFDocument): PDFRef {
  const c = doc.context;
  const N = (s: string) => PDFName.of(s);
  const ttf = FONT_PARTS.ttf();
  const file = c.register(c.flateStream(ttf, { Length1: ttf.length }));
  const { Type, FontName, ...rest } = FONT_PARTS.descriptor;
  const descriptor = c.obj({ Type, FontName, ...rest } as any);
  (descriptor as any).set(N('FontFile2'), file);
  const cid = c.obj({
    Type: 'Font', Subtype: 'CIDFontType2', BaseFont: 'TLBlank', DW: 500,
    CIDToGIDMap: c.register(c.flateStream(FONT_PARTS.glyphMap())),
    CIDSystemInfo: { Registry: PDFString.of('Adobe'), Ordering: PDFString.of('Identity'), Supplement: 0 },
    FontDescriptor: c.register(descriptor),
  } as any);
  return c.register(
    c.obj({
      Type: 'Font', Subtype: 'Type0', BaseFont: 'TLBlank', Encoding: 'Identity-H',
      DescendantFonts: [c.register(cid)],
      ToUnicode: c.register(c.flateStream(toUnicode())),
    } as any),
  );
}
