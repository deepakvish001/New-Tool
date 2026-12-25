/** Lays out a chat as pages with bubbles. */
import { graphemes } from '../documents/_docs-draw';
import { PicturePdf } from '../pdf/_picture-pdf';

export interface Row {
  kind: 'day' | 'note' | 'msg';
  text: string;
  /** Shown above the bubble, when somebody else begins to write. */
  name?: string;
  color?: string;
  mine?: boolean;
  time?: string;
  /** "Photo", "Voice message": a line in small letters above the text. */
  label?: string;
  /** The text is a remark such as "Message deleted". */
  quiet?: boolean;
  photo?: () => Promise<CanvasImageSource & { width: number; height: number } | null>;
  /** Stands in for a photo that can not be opened. */
  alt?: string;
  sticker?: boolean;
  /** Bookmark for this place. */
  mark?: string;
}

export interface PdfOptions {
  title: string;
  /** Line under the title on the first page. */
  about: string;
  /** "Page" in the language of the document. */
  page: string;
  size: number;
  paper: [number, number];
}

const FAMILY =
  'Mukta, "Noto Sans Devanagari", "Nirmala UI", "Kohinoor Devanagari", system-ui, Roboto, "Segoe UI", Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji"';
const RTL = /^[^\p{L}]*[\u0590-\u08ff]/u;
const M = 30;

export async function chatPdf(rows: Row[], o: PdfOptions, tick: (done: number, pages: number) => void, signal: AbortSignal): Promise<Blob> {
  const sample = 'aक₹1';
  await Promise.all([document.fonts.load(`400 12px Mukta`, sample), document.fonts.load(`600 12px Mukta`, sample)]).catch(() => {});
  const [W, H] = o.paper;
  const pdf = new PicturePdf(o.title, FAMILY, W, H);
  const wide = (s: string, size: number, bold = false) => pdf.width(s, size, bold);

  function wrap(text: string, size: number, max: number): { s: string; w: number }[] {
    const out: { s: string; w: number }[] = [];
    const gap = wide(' ', size);
    for (const para of text.replace(/\t/g, '    ').split('\n')) {
      let line = '';
      let w = 0;
      for (const word of para.split(' ')) {
        const ww = wide(word, size);
        if (line && w + gap + ww <= max) {
          line += ` ${word}`;
          w += gap + ww;
          continue;
        }
        if (!line && ww <= max) {
          line = word;
          w = ww;
          continue;
        }
        if (line) out.push({ s: line, w });
        line = word;
        w = ww;
        if (ww > max) {
          // A long link: break it where the line ends, never inside a Hindi syllable or an emoji.
          line = '';
          w = 0;
          for (const c of graphemes(word)) {
            const cw = wide(c, size);
            if (line && w + cw > max) {
              out.push({ s: line, w });
              line = '';
              w = 0;
            }
            line += c;
            w += cw;
          }
        }
      }
      out.push({ s: line, w });
    }
    return out;
  }

  let y = 0;
  const bottom = H - M - 14;
  const S = o.size;
  const LH = S * 1.46;
  const small = Math.max(6.5, S * 0.72);
  const maxW = (W - 2 * M) * 0.76;
  const PX = S * 0.85;
  const PY = S * 0.5;

  const put = pdf.text.bind(pdf);
  async function fresh() {
    const label = `${o.page} ${pdf.pages + 1}`;
    put(label, (W - wide(label, 8)) / 2, H - M + 4, 8, '#5d6b72');
    await pdf.endPage();
    y = M;
  }

  y = M;
  for (const [i, l] of wrap(o.title, 17, W - 2 * M).entries()) {
    if (i > 2) break;
    y += i ? 22 : 15;
    put(l.s, M, y, 17, '#17303b', true);
  }
  for (const l of wrap(o.about, 9, W - 2 * M)) {
    y += 14;
    put(l.s, M, y, 9, '#4a5f69');
  }
  y += 12;
  pdf.box(M, y, W - 2 * M, 0.8, 0, '#d5dfe4');
  y += 10;

  for (let n = 0; n < rows.length; n++) {
    if (signal.aborted) throw new DOMException('Stopped', 'AbortError');
    const r = rows[n];
    if (n % 40 === 0) {
      tick(n, pdf.pages);
      await new Promise((res) => setTimeout(res, 0));
    }

    if (r.kind !== 'msg') {
      const size = r.kind === 'day' ? S * 0.86 : S * 0.8;
      const lines = wrap(r.text, size, (W - 2 * M) * 0.7);
      const lh = size * 1.42;
      const hh = lines.length * lh + size * 0.6;
      // A date at the very end of a page goes to the next one, with its messages.
      if (y + hh + (r.kind === 'day' ? LH * 3 : 0) > bottom) await fresh();
      if (r.mark) pdf.mark(r.mark);
      const w = Math.max(...lines.map((l) => l.w)) + size * 1.6;
      pdf.box((W - w) / 2, y + 3, w, hh, 8, r.kind === 'day' ? '#e6eef2' : '#f7f1dc');
      lines.forEach((l, k) => put(l.s, (W - l.w) / 2, y + 3 + size * 0.3 + lh * k + lh * 0.72, size, '#4a5f69', r.kind === 'day', wide(l.s, size, r.kind === 'day')));
      y += hh + 9;
      continue;
    }

    const lines = r.text ? wrap(r.text, S, maxW - 2 * PX) : [];
    const pic = r.photo ? await r.photo().catch(() => null) : null;
    let pw = 0;
    let ph = 0;
    if (pic) {
      const k = (r.sticker ? 90 : 210) / pic.width;
      pw = pic.width * k;
      ph = (pw / pic.width) * pic.height;
      if (ph > 250) [pw, ph] = [(250 / ph) * pw, 250];
    }
    const nameH = r.name ? S * 1.35 : 0;
    const said = r.label ?? (r.photo && !pic ? r.alt : '');
    const label = said ? wrap(said, S * 0.88, maxW - 2 * PX) : [];
    const labelH = label.length * S * 1.3;
    const timeW = r.time ? wide(r.time, small) : 0;
    const last = lines.length ? lines[lines.length - 1].w : label.length && !pic ? label[label.length - 1].w : 0;
    // The time stands at the end of the last line when there is room for it.
    const inline = !!(lines.length || label.length) && !RTL.test(lines[lines.length - 1]?.s ?? '') && last + S + timeW <= maxW - 2 * PX;
    const inner = Math.max(pw, r.name ? wide(r.name, S * 0.88, true) : 0, ...lines.map((l) => l.w), ...label.map((l) => l.w), timeW, inline ? last + S + timeW : 0);
    const w = Math.min(maxW, inner + 2 * PX);
    const x = r.mine ? W - M - w : M;
    const timeH = inline || !r.time ? 0 : small * 1.35;
    const head = PY + nameH + (pic ? ph + 4 : 0) + labelH;
    const gap = r.name ? 7 : 3;
    const total = head + lines.length * LH + timeH + PY;
    if (y + gap + total > bottom && (total < (bottom - M) * 0.4 || y + gap + head + LH * 2 > bottom)) await fresh();
    else y += gap;

    const ground = r.mine ? '#d8f3e4' : '#eef2f4';
    let from = 0;
    let first = true;
    for (;;) {
      const top = first ? head : PY;
      const room = Math.max(1, Math.floor((bottom - y - top - PY - timeH) / LH));
      const part = lines.slice(from, from + room);
      const end = from + part.length >= lines.length;
      const hh = top + part.length * LH + PY + (end ? timeH : 0);
      pdf.box(x, y, w, hh, 7, ground);
      let at = y + PY;
      if (first) {
        if (r.name) {
          put(r.name, x + PX, at + S * 0.95, S * 0.88, r.color ?? '#0a7355', true);
          at += nameH;
        }
        if (pic) {
          await pdf.photo(pic, x + PX, at + 1, pw, ph, ground);
          (pic as ImageBitmap).close?.();
          at += ph + 4;
        }
        for (const l of label) {
          put(l.s, x + PX, at + S * 0.92, S * 0.88, '#4a5f69');
          at += S * 1.3;
        }
      }
      for (const l of part) {
        const rtl = RTL.test(l.s);
        put(l.s, rtl ? x + w - PX - l.w : x + PX, at + LH * 0.72, S, r.quiet ? '#586d77' : '#17242b', false, l.w);
        at += LH;
      }
      if (end && r.time) put(r.time, x + w - PX - timeW, y + hh - PY - small * 0.25, small, '#586d77');
      y += hh;
      if (end) break;
      from += part.length;
      first = false;
      await fresh();
    }
  }
  if (!pdf.empty) await fresh();
  tick(rows.length, pdf.pages);
  return pdf.finish();
}
