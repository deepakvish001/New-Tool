/**
 * PdfSource: one opened PDF file, usable with both pdf.js (render / text) and
 * pdf-lib (edit / save). Handles password-protected files transparently.
 */
import { PDFDocument, PDFName, PDFDict, PDFRef, ParseSpeeds } from '@cantoo/pdf-lib';
import { openPdfjs, PasswordError, friendlyPdfError, renderPage, type PDFDocumentProxy, type PDFPageProxy, type RenderOpts } from './_pdfjs';
import { askPassword } from './_ui';
import { baseName } from '../../lib/ui';

export * as PL from '@cantoo/pdf-lib';
export { PDFDocument };

let seq = 0;

export interface PageInfo {
  /** Size in points as displayed (after page rotation). */
  width: number;
  height: number;
  rotate: number;
}

export class PdfSource {
  readonly id = `src${++seq}`;
  name: string;
  bytes: Uint8Array;
  size: number;
  password: string | undefined;
  encrypted = false;
  pageCount = 0;
  private js: PDFDocumentProxy | null = null;
  private pageCache = new Map<number, Promise<PDFPageProxy>>();

  private constructor(name: string, bytes: Uint8Array) {
    this.name = name;
    this.bytes = bytes;
    this.size = bytes.length;
  }

  get base() {
    return baseName(this.name) || 'document';
  }

  /** Open a file. Prompts for a password if needed (returns null if the user cancels). */
  static async open(file: Blob & { name?: string }, o: { password?: string; prompt?: boolean } = {}): Promise<PdfSource> {
    const bytes = new Uint8Array(await file.arrayBuffer());
    return PdfSource.fromBytes(bytes, file.name ?? 'document.pdf', o);
  }

  static async fromBytes(bytes: Uint8Array, name: string, o: { password?: string; prompt?: boolean } = {}): Promise<PdfSource> {
    if (!looksLikePdf(bytes)) throw new Error(`"${name}" is not a PDF file.`);
    const src = new PdfSource(name, bytes);
    let pw = o.password;
    let wrong = false;
    for (;;) {
      try {
        src.js = await openPdfjs(bytes, pw);
        break;
      } catch (e) {
        if (!(e instanceof PasswordError)) throw e;
        src.encrypted = true;
        if (o.prompt === false) throw e;
        const answer = await askPassword(name, wrong || (pw !== undefined && e.wrong));
        if (answer === null) throw new Error(`"${name}" is password protected. Enter its password to continue.`);
        pw = answer;
        wrong = true;
      }
    }
    src.password = pw;
    src.pageCount = src.js.numPages;
    if (!src.encrypted) {
      // Owner-password-only files open in pdf.js without a password, but are still encrypted.
      try {
        const perms = await src.js.getPermissions();
        if (perms) src.encrypted = true;
      } catch {
        /* ignore */
      }
    }
    return src;
  }

  async pdfjs(): Promise<PDFDocumentProxy> {
    if (!this.js) this.js = await openPdfjs(this.bytes, this.password);
    return this.js;
  }

  page(index: number): Promise<PDFPageProxy> {
    let p = this.pageCache.get(index);
    if (!p) {
      p = this.pdfjs().then((d) => d.getPage(index + 1));
      this.pageCache.set(index, p);
    }
    return p;
  }

  async pageInfo(index: number): Promise<PageInfo> {
    const p = await this.page(index);
    const vp = p.getViewport({ scale: 1 });
    return { width: vp.width, height: vp.height, rotate: p.rotate };
  }

  async render(index: number, o: RenderOpts = {}): Promise<HTMLCanvasElement> {
    return renderPage(await this.page(index), o);
  }

  /** A fresh, decrypted pdf-lib document (safe to modify). */
  async lib(o: { updateMetadata?: boolean } = {}): Promise<PDFDocument> {
    return loadLib(this.bytes, this.password, this.encrypted, o.updateMetadata ?? false);
  }

  destroy() {
    this.js?.loadingTask.destroy();
    this.js = null;
    this.pageCache.clear();
  }
}

export function looksLikePdf(bytes: Uint8Array): boolean {
  const head = new TextDecoder('latin1').decode(bytes.subarray(0, 1024));
  return head.includes('%PDF');
}

/** Load bytes with pdf-lib, decrypting when needed, and strip leftover encryption objects. */
export async function loadLib(bytes: Uint8Array, password: string | undefined, encrypted: boolean, updateMetadata = false): Promise<PDFDocument> {
  try {
    if (!encrypted) {
      try {
        return await PDFDocument.load(bytes, { updateMetadata, ignoreEncryption: false, parseSpeed: ParseSpeeds.Fast });
      } catch (e: any) {
        if (!/encrypted/i.test(String(e?.message))) throw e;
      }
    }
    const raw = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false, parseSpeed: ParseSpeeds.Fast });
    const t = raw.context.trailerInfo;
    const doc = await PDFDocument.load(bytes, { password: password ?? '', updateMetadata, parseSpeed: ParseSpeeds.Fast });
    const ctx = doc.context;
    if (!ctx.trailerInfo.Info && t.Info) ctx.trailerInfo.Info = t.Info;
    if (t.Encrypt instanceof PDFRef) ctx.delete(t.Encrypt);
    delete (ctx.trailerInfo as any).Encrypt;
    for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
      const dict = obj instanceof PDFDict ? obj : (obj as any)?.dict;
      if (dict instanceof PDFDict && dict.get(PDFName.of('Type')) === PDFName.of('XRef')) ctx.delete(ref);
    }
    return doc;
  } catch (e: any) {
    if (/password/i.test(String(e?.message))) throw new Error('The password is incorrect.');
    throw friendlyPdfError(e);
  }
}

/** Open several files, prompting for passwords as needed. */
export async function openAll(files: File[], onProgress?: (i: number, n: number) => void): Promise<PdfSource[]> {
  const out: PdfSource[] = [];
  for (let i = 0; i < files.length; i++) {
    onProgress?.(i, files.length);
    out.push(await PdfSource.open(files[i]));
  }
  return out;
}

/** Save with sensible defaults. */
export async function saveLib(doc: PDFDocument, o: { objectStreams?: boolean } = {}): Promise<Blob> {
  const bytes = await doc.save({ useObjectStreams: o.objectStreams ?? true, objectsPerTick: 400 });
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}

export const pdfBlob = (bytes: Uint8Array) => new Blob([bytes as BlobPart], { type: 'application/pdf' });
