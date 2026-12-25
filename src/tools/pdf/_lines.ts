/**
 * The text of a page, line by line. pdf.js alone breaks Hindi and other Indian scripts: letters go missing or change
 * places, because the file spells joined letters out in a way that it leaves out. Pages with such letters are read
 * like PDF to Word does (_office-read.ts).
 */
import { joinLines, pageLines, type TextLine } from './_pdfjs';
import type { PdfSource } from './_doc';
import { readPage, type Word } from './_office-read';

const INDIAN = /[\u0900-\u0DFF]/;

export async function linesOf(src: PdfSource, index: number): Promise<TextLine[]> {
  const plain = await pageLines(await src.page(index));
  if (!plain.some((l) => INDIAN.test(l.text))) return plain;
  const data = await readPage(src, index);
  const rows: { y: number; size: number; words: Word[] }[] = [];
  for (const w of data.words) {
    const near = (r: (typeof rows)[0]) => Math.abs(r.y - w.y) <= Math.max(2, Math.min(r.size, w.size) * 0.4);
    let row = rows[rows.length - 1];
    if (!row || !near(row)) row = rows.find(near)!;
    if (!row) rows.push((row = { y: w.y, size: w.size, words: [] }));
    row.words.push(w);
    row.size = Math.max(row.size, w.size);
  }
  const lines = rows.map((r) => {
    r.words.sort((a, b) => a.x0 - b.x0);
    let text = '';
    let end = 0;
    for (const w of r.words) {
      if (text && !w.glue) text += w.x0 - end > w.size * 2.5 ? '    ' : ' ';
      text += w.t;
      end = Math.max(end, w.x1);
    }
    return { text, x: r.words[0].x0, y: r.y - r.size, size: Math.round(r.size * 10) / 10, bold: r.words[0].bold };
  });
  lines.sort((a, b) => a.y - b.y || a.x - b.x);
  // Words that stand sideways have no place in the lines.
  const last = lines[lines.length - 1];
  if (data.slanted.length) lines.push({ text: data.slanted.join(' '), x: 0, y: last ? last.y + last.size * 3 : 0, size: 10, bold: false });
  return lines;
}
export const textOf = async (src: PdfSource, index: number) => joinLines(await linesOf(src, index));
