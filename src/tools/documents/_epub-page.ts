/** Shows one chapter in a frame in which no script can run and nothing can be loaded from the internet. */
import muktaUrl from '../../assets/fonts/mukta-devanagari-400.woff2?url';
import muktaBoldUrl from '../../assets/fonts/mukta-devanagari-600.woff2?url';
import type { Book, Chapter } from './_epub-read';

export interface Look {
  /** Letter size in CSS pixels. */
  size: number;
  font: 'serif' | 'sans';
  /** Use the style sheets of the book. */
  styles: boolean;
  /** Straight right edge. */
  justify: boolean;
  /** Largest height of a picture in pixels; 0 = no limit. */
  tall: number;
  colors?: { ground: string; ink: string; link: string };
  padding?: string;
}

const HINDI = '"TL Book"';
const EMOJI = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji"';
export const FAMILY = {
  serif: `"Times New Roman", Times, "Liberation Serif", Tinos, ${HINDI}, "Noto Serif", serif, ${EMOJI}`,
  sans: `Helvetica, Arial, "Liberation Sans", Arimo, ${HINDI}, "Noto Sans", sans-serif, ${EMOJI}`,
  mono: `"Courier New", Courier, "Liberation Mono", Cousine, ${HINDI}, monospace`,
};

let fonts: Promise<[ArrayBuffer, ArrayBuffer]> | null = null;
/** The Hindi letters of this site, for a page or a frame. Other scripts use the letters of the device. */
export async function hindiLetters(win: Window) {
  if ((win as any).tlBook) return;
  (win as any).tlBook = true;
  fonts ??= Promise.all([muktaUrl, muktaBoldUrl].map((u) => fetch(u).then((r) => r.arrayBuffer()))) as Promise<[ArrayBuffer, ArrayBuffer]>;
  try {
    const data = await fonts;
    for (const [i, weight] of ['400', '700'].entries()) {
      const f: FontFace = new (win as any).FontFace('TL Book', data[i], { weight, unicodeRange: 'U+0900-097F, U+200C-200D, U+25CC, U+A8E0-A8FF' });
      await f.load();
      (win.document as any).fonts.add(f);
    }
  } catch {
    fonts = null; // the letters of the device do it too
  }
}

const css = (o: Look) => `
html{font-size:${o.size}px;background:${o.colors?.ground ?? '#fff'};-webkit-text-size-adjust:none;text-size-adjust:none}
body{margin:0!important;padding:${o.padding ?? '0'}!important;font-size:1rem;line-height:1.45;color:#111;width:auto!important;max-width:none!important;height:auto!important;overflow-wrap:break-word;${o.justify ? 'text-align:justify;' : ''}position:static!important;float:none!important;columns:auto!important}
p{margin:0 0 .7em}h1,h2,h3,h4,h5,h6{line-height:1.25;margin:1.1em 0 .6em;text-align:left}h1{font-size:1.6em}h2{font-size:1.35em}h3{font-size:1.15em}h4,h5,h6{font-size:1em}
blockquote{margin:.8em 1.4em}table{border-collapse:collapse;max-width:100%}td,th{padding:.25em .5em;vertical-align:top}ul,ol{margin:.5em 0;padding-left:1.7em}pre{white-space:pre-wrap!important;overflow-wrap:anywhere}`;
const over = (o: Look) => `
*{font-family:${FAMILY[o.font]}!important;letter-spacing:normal!important;font-variant:normal!important;hyphens:manual!important;writing-mode:horizontal-tb!important;-webkit-box-decoration-break:clone;transform:none!important;animation:none!important;transition:none!important;text-shadow:none!important}
pre,pre *,code,code *,tt,kbd,samp{font-family:${FAMILY.mono}!important}
*:not(img){max-width:100%;max-height:none!important}
img{max-width:100%!important;${o.tall ? `max-height:${Math.floor(o.tall)}px!important;` : ''}object-fit:contain}
a{color:${o.colors?.link ?? '#1d4f91'};text-decoration:none!important}
${o.justify ? 'p,li,dd{text-align:justify}' : ''}
${o.colors ? `*{color:${o.colors.ink}!important;background-color:transparent!important;border-color:currentColor!important}html{background:${o.colors.ground}!important}a,a *{color:${o.colors.link}!important}a[data-to],a[data-web]{cursor:pointer;text-decoration:underline!important}` : ''}`;

/** Fills a frame with a chapter and waits until its pictures and letters are there. */
export async function fillFrame(frame: HTMLIFrameElement, book: Book, c: Chapter, look: Look): Promise<Document> {
  frame.setAttribute('sandbox', 'allow-same-origin');
  const attr = (s: string) => s.replace(/[^\w-]/g, '');
  frame.srcdoc = `<!DOCTYPE html><html lang="${attr(c.lang)}"${/^rtl$/i.test(c.dir) ? ' dir="rtl"' : ''}><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src blob: data:; style-src 'unsafe-inline'"><style>${css(look)}</style><style id="b"></style><style>${over(look)}</style></head><body></body></html>`;
  await new Promise<void>((res) => frame.addEventListener('load', () => res(), { once: true }));
  const doc = frame.contentDocument!;
  if (look.styles) doc.getElementById('b')!.textContent = c.css;
  doc.body.innerHTML = c.html;
  if (/[\u0900-\u097f]/.test(c.html)) await hindiLetters(frame.contentWindow!);
  await Promise.all(
    [...doc.images].map(async (img) => {
      const at = img.dataset.src;
      if (at) {
        const url = await book.picture(at);
        if (url) img.src = url;
        else return img.remove();
      }
      await img.decode().catch(() => img.remove());
    }),
  );
  return doc;
}

/** The text of a chapter without any looks: paragraphs with an empty line between them. */
export function plainText(c: Chapter): string {
  const doc = new DOMParser().parseFromString(c.html, 'text/html');
  const BLOCK = /^(p|div|h[1-6]|li|tr|blockquote|section|article|header|footer|figure|figcaption|dt|dd|table|ul|ol|dl|pre|hr|aside|nav|main)$/;
  let out = '';
  const gap = (n: number) => {
    out = out.replace(/[ \t]+$/, '');
    const have = /\n*$/.exec(out)![0].length;
    if (out) out += '\n'.repeat(Math.max(0, n - have));
  };
  const walk = (n: Node, pre: boolean) => {
    if (n.nodeType === 3) {
      let t = (n.nodeValue ?? '').replace(/\u00ad/g, '');
      if (!pre) t = t.replace(/[ \t\r\n\f]+/g, ' ');
      if (!pre && (!out || /\s$/.test(out))) t = t.replace(/^ /, '');
      out += t;
      return;
    }
    if (!(n instanceof Element)) return;
    const tag = n.localName;
    if (tag === 'br') return void (out = `${out.replace(/ $/, '')}\n`);
    const block = BLOCK.test(tag);
    const tight = tag === 'li' || tag === 'tr' || tag === 'dt' || tag === 'dd';
    if (block) gap(tight ? 1 : 2);
    if (tag === 'li') out += n.parentElement?.localName === 'ol' ? `${[...n.parentElement.children].indexOf(n) + (Number(n.parentElement.getAttribute('start')) || 1)}. ` : '- ';
    for (const c of n.childNodes) walk(c, pre || tag === 'pre');
    if (tag === 'td' || tag === 'th') out += '\t';
    if (block) gap(tight ? 1 : 2);
  };
  walk(doc.body, false);
  return out.trim();
}
