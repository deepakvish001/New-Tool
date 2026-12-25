/** Print and save the pages of a document made with the drawing kit of the document tools. */
import { canvasToBlob, h, sleep } from '../../lib/ui';
import { setJpegDpi } from '../images/_a-meta';
import { drawPage, type Doc } from '../documents/_docs-studio';

/** One page as a JPG that knows its real size (dots per inch). */
export async function pageJpg(doc: Doc, i = 0, dpi = 300, quality = 0.92): Promise<Blob> {
  const c = drawPage(doc, i, dpi / 25.4);
  const b = new Uint8Array(await (await canvasToBlob(c, 'image/jpeg', quality)).arrayBuffer());
  c.width = c.height = 0;
  return new Blob([setJpegDpi(b, dpi) as BlobPart], { type: 'image/jpeg' });
}

/** Opens the print window with the pages at their real size. */
export async function printDoc(doc: Doc): Promise<void> {
  const srcs: string[] = [];
  // One page at a time: phones run out of canvas memory after a few A4 pages.
  for (let i = 0; i < doc.pages.length; i++) {
    const c = drawPage(doc, i, 10);
    srcs.push(c.toDataURL('image/png'));
    c.width = c.height = 0;
    await sleep(0);
  }
  const f = h('iframe', { title: 'Print', style: 'position:fixed;left:-9999px;top:0;width:297mm;height:297mm;border:0' });
  document.body.append(f);
  const d = f.contentDocument!;
  const css = d.createElement('style');
  css.textContent = `@page{size:${doc.w}mm ${doc.h}mm;margin:0}html,body{margin:0}img{display:block;width:${doc.w}mm;height:${doc.h - 0.4}mm;object-fit:cover;object-position:top;break-after:page}img:last-child{break-after:auto}`;
  d.title = doc.file;
  d.head.append(css);
  d.body.append(...srcs.map((src) => h('img', { src, alt: '' })));
  await Promise.all([...d.images].map((i) => i.decode().catch(() => undefined)));
  await sleep(30);
  const win = f.contentWindow!;
  const done = () => f.remove();
  win.addEventListener('afterprint', () => setTimeout(done, 500));
  setTimeout(done, 120_000);
  win.focus();
  win.print();
}
