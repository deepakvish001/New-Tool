/** PDF to Text, PDF to HTML and PDF Word Counter. */
import { fileTool } from '../../lib/factories';
import { h, notice, statGrid, table, panel, textarea, copyButton, downloadButton, tabs, setChildren, fmt, escapeHtml, baseName } from '../../lib/ui';
import { PdfSource } from './_doc';
import { pageLines, pageText, type TextLine } from './_pdfjs';
import { PDF_ACCEPT, parsePages, plural } from './_ui';

async function readPages(files: File[], range: string, progress: (f: number, l: string) => void) {
  const src = await PdfSource.open(files[0]);
  const idx = range.trim() ? parsePages(range, src.pageCount, { unique: true }) : Array.from({ length: src.pageCount }, (_, i) => i);
  return { src, idx };
}

const scannedNote = () =>
  h(
    'div',
    { class: 'tk-col' },
    notice('No text was found. This PDF is probably a scan, so its pages are pictures.', 'warn'),
    h('div', null, h('a', { class: 'tk-btn', href: '/tools/pdf-ocr/' }, 'Read it with Scanned PDF to Text')),
  );

// ---------------------------------------------------------------------------
const toText = fileTool({
  accept: PDF_ACCEPT,
  auto: true,
  label: 'Drop a PDF to extract its text',
  options: [
    { key: 'sep', label: 'Page separators', type: 'select', options: [{ value: 'line', label: '--- Page 1 ---' }, { value: 'ff', label: 'Form feed (\\f)' }, { value: 'none', label: 'None' }], default: 'line' },
    { key: 'join', label: 'Join lines into paragraphs', type: 'checkbox', default: false },
    { key: 'range', label: 'Pages (optional)', type: 'text', placeholder: 'All pages', width: 'sm' },
  ],
  run: async (files, o, api) => {
    const { src, idx } = await readPages(files, String(o.range ?? ''), api.progress);
    const parts: string[] = [];
    for (let k = 0; k < idx.length; k++) {
      api.progress(k / idx.length, `Reading page ${idx[k] + 1}…`);
      let t = await pageText(await src.page(idx[k]));
      if (o.join) t = t.replace(/([^\n])\n(?!\n)/g, (m, c) => (c === '-' ? '' : c + ' ')).replace(/ +/g, ' ');
      if (o.sep === 'line') parts.push(`--- Page ${idx[k] + 1} ---\n${t}`);
      else parts.push(t);
    }
    const text = parts.join(o.sep === 'ff' ? '\n\f' : '\n\n');
    const words = (text.match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}\u200c\u200d'’-]*/gu) ?? []).length;
    src.destroy();
    const empty = !text.replace(/--- Page \d+ ---/g, '').trim();
    return {
      text,
      textName: `${baseName(files[0].name)}.txt`,
      stats: [
        { label: 'Pages', value: idx.length },
        { label: 'Words', value: fmt(words) },
        { label: 'Characters', value: fmt(text.length) },
      ],
      element: empty ? scannedNote() : undefined,
    };
  },
});

// ---------------------------------------------------------------------------
interface Block {
  kind: 'h1' | 'h2' | 'h3' | 'p' | 'li';
  text: string;
}

function linesToBlocks(pages: TextLine[][]): Block[] {
  const sizes = pages.flat().map((l) => l.size).sort((a, b) => a - b);
  const body = sizes[Math.floor(sizes.length / 2)] || 11;
  const blocks: Block[] = [];
  for (const lines of pages) {
    let cur: Block | null = null;
    let prev: TextLine | null = null;
    for (const l of lines) {
      const t = l.text.trim();
      if (!t) continue;
      const ratio = l.size / body;
      let kind: Block['kind'] = 'p';
      if (ratio >= 1.6) kind = 'h1';
      else if (ratio >= 1.25) kind = 'h2';
      else if ((ratio >= 1.1 || l.bold) && t.length < 90 && !/[.,;:]$/.test(t)) kind = 'h3';
      const bullet = /^([•●▪◦‣\-*–]|\d{1,3}[.)]|[a-z][.)])\s+/.exec(t);
      if (bullet && kind === 'p') kind = 'li';
      const gap = prev ? l.y - (prev.y + prev.size) : 0;
      const close = !!prev && gap < Math.max(prev.size, l.size) * 0.7;
      const continues = !!cur && close && ((cur.kind === kind && kind !== 'li' && Math.abs(prev!.size - l.size) < 0.6) || (cur.kind === 'li' && kind === 'p' && !bullet));
      if (continues && cur) cur.text = cur.text.endsWith('-') ? cur.text.slice(0, -1) + t : `${cur.text} ${t}`;
      else {
        cur = { kind, text: kind === 'li' && bullet ? t.slice(bullet[0].length) : t };
        blocks.push(cur);
      }
      prev = l;
    }
  }
  return blocks;
}

function blocksToHtml(blocks: Block[], title: string, styled: boolean): string {
  const out: string[] = [];
  let inList = false;
  for (const b of blocks) {
    if (b.kind === 'li' && !inList) {
      out.push('<ul>');
      inList = true;
    } else if (b.kind !== 'li' && inList) {
      out.push('</ul>');
      inList = false;
    }
    out.push(`${inList ? '  ' : ''}<${b.kind}>${escapeHtml(b.text)}</${b.kind}>`);
  }
  if (inList) out.push('</ul>');
  const css = styled
    ? `\n  <style>\n    body { font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; line-height: 1.6; max-width: 46rem; margin: 2rem auto; padding: 0 1rem; color: #1f2328; }\n    h1, h2, h3 { line-height: 1.25; margin: 1.6em 0 .6em; }\n    p { margin: 0 0 1em; }\n  </style>`
    : '';
  return `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>${escapeHtml(title)}</title>${css}\n</head>\n<body>\n${out.join('\n')}\n</body>\n</html>\n`;
}

const toHtml = fileTool({
  accept: PDF_ACCEPT,
  auto: true,
  label: 'Drop a PDF to convert to HTML',
  options: [
    { key: 'styled', label: 'Include simple CSS styling', type: 'checkbox', default: true },
    { key: 'range', label: 'Pages (optional)', type: 'text', placeholder: 'All pages', width: 'sm' },
  ],
  run: async (files, o, api) => {
    const { src, idx } = await readPages(files, String(o.range ?? ''), api.progress);
    const pages: TextLine[][] = [];
    for (let k = 0; k < idx.length; k++) {
      api.progress(k / idx.length, `Reading page ${idx[k] + 1}…`);
      pages.push(await pageLines(await src.page(idx[k])));
    }
    const lib = await src.lib();
    const title = lib.getTitle() || baseName(files[0].name);
    src.destroy();
    const blocks = linesToBlocks(pages);
    if (!blocks.length) return { element: scannedNote() };
    const html = blocksToHtml(blocks, title, !!o.styled);
    const code = textarea({ rows: 18, mono: true, readonly: true, value: html });
    const frame = h('iframe', { sandbox: '', title: 'HTML preview', style: 'width:100%;height:480px;border:1px solid var(--border);border-radius:12px;background:#fff' }) as HTMLIFrameElement;
    frame.srcdoc = html;
    const body = h('div');
    const tb = tabs(
      [
        { id: 'preview', label: 'Preview' },
        { id: 'code', label: 'HTML code' },
      ],
      { onChange: (id) => setChildren(body, id === 'code' ? code : frame) },
    );
    setChildren(body, frame);
    const name = `${baseName(files[0].name)}.html`;
    return {
      stats: [
        { label: 'Headings', value: blocks.filter((b) => b.kind.startsWith('h')).length },
        { label: 'Paragraphs', value: blocks.filter((b) => b.kind === 'p').length },
        { label: 'List items', value: blocks.filter((b) => b.kind === 'li').length },
      ],
      element: panel({ title: 'Result', actions: [copyButton(() => html, 'Copy HTML'), downloadButton('Download .html', () => html, name, 'text/html', 'primary')] }, tb, h('div', { style: 'margin-top:12px' }, body), h('div', { class: 'tk-hint', style: 'margin-top:8px' }, 'Headings are detected from font sizes. Layout, images and columns are not reproduced; the output is clean, simple HTML.')),
    };
  },
});

// ---------------------------------------------------------------------------
const STOP = new Set('the a an and or of to in on for is are was were be been it this that with as at by from not but have has had they you we he she i its their our your his her them there which will would can could should may might also into than then so if no yes do does did about over more most such other some any all each per'.split(' '));

const wordCounter = fileTool({
  accept: PDF_ACCEPT,
  multiple: false,
  auto: true,
  label: 'Drop a PDF to count its words',
  options: [{ key: 'wpm', label: 'Reading speed (words per minute)', type: 'number', default: 230, min: 50, max: 1000 }],
  run: async (files, o, api) => {
    const src = await PdfSource.open(files[0]);
    const rows: (string | number)[][] = [];
    let words = 0;
    let chars = 0;
    let charsNoSpace = 0;
    let sentences = 0;
    const freq = new Map<string, number>();
    for (let i = 0; i < src.pageCount; i++) {
      api.progress(i / src.pageCount, `Counting page ${i + 1}…`);
      const t = await pageText(await src.page(i));
      const w = t.match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}\u200c\u200d'’-]*/gu) ?? [];
      const s = t.split(/[.!?।]+(?:\s|$)/).filter((x) => x.trim()).length;
      words += w.length;
      chars += [...t].length;
      charsNoSpace += [...t.replace(/\s/g, '')].length;
      sentences += s;
      for (const x of w) {
        const k = x.toLowerCase();
        if (k.length > 2 && !STOP.has(k) && !/^\d+$/.test(k)) freq.set(k, (freq.get(k) ?? 0) + 1);
      }
      rows.push([i + 1, w.length, [...t].length, s]);
    }
    src.destroy();
    const wpm = Number.isFinite(o.wpm) && o.wpm > 0 ? o.wpm : 230;
    const asTime = (m: number) => (m < 1 ? `${Math.max(1, Math.round(m * 60))} sec` : m < 60 ? `${fmt(m, 1)} min` : `${Math.floor(m / 60)} h ${Math.round(m % 60)} min`);
    const top = [...freq].sort((a, b) => b[1] - a[1]).slice(0, 15);
    if (!words) return { element: scannedNote() };
    return {
      element: h(
        'div',
        { class: 'tk-col' },
        statGrid([
          { label: 'Words', value: fmt(words), big: true },
          { label: 'Characters', value: fmt(chars) },
          { label: 'Without spaces', value: fmt(charsNoSpace) },
          { label: 'Sentences', value: fmt(sentences) },
          { label: 'Pages', value: rows.length },
          { label: 'Words per page', value: fmt(words / rows.length, 0) },
          { label: 'Reading time', value: asTime(words / wpm) },
          { label: 'Speaking time', value: asTime(words / 140) },
        ]),
        top.length ? panel('Most frequent words', h('div', { class: 'tk-row' }, top.map(([w, n]) => h('span', { class: 'tk-badge' }, `${w} · ${n}`)))) : null,
        panel(`Per page (${plural(rows.length, 'page')})`, table(['Page', 'Words', 'Characters', 'Sentences'], rows)),
      ),
    };
  },
});

export default {
  'pdf-to-text': toText,
  'pdf-to-html': toHtml,
  'pdf-word-counter': wordCounter,
};
