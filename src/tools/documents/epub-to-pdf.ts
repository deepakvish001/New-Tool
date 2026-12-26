/** EPUB to PDF: opens a book on the device, makes a PDF of it, shows it as a simple reader and gives its text. */
import type { ToolMount } from '../types';
import {
  h, stack, panel, button, dropzone, setChildren, notice, select, checkbox, range, segmented, progressBar, statGrid, grid2, icon, tabs, textarea,
  downloadBlob, downloadText, copyButton, formatBytes, persisted, debounce,
} from '../../lib/ui';
import { wakeLock } from '../health/_health-timer';
import { group } from '../pdf/_ui';
import { Book } from './_epub-read';
import { fillFrame, plainText } from './_epub-page';

const CSS = `
.eb-book{display:flex;gap:16px;align-items:center}
.eb-book img{flex:none;width:76px;max-height:116px;object-fit:contain;border-radius:8px}
.eb-book b{display:block;font:600 1.2rem/1.3 var(--display);overflow-wrap:anywhere}
.eb-book p{margin:4px 0 0;color:var(--text-2)}
.eb-val{display:flex;align-items:center;gap:12px}
.eb-val output{min-width:58px;text-align:right;font-variant-numeric:tabular-nums}
.eb-val input{flex:1}
.eb-read{border-radius:var(--radius);overflow:hidden;border:1px solid var(--border)}
.eb-read iframe{display:block;width:100%;height:min(72vh,760px);border:0}
.eb-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.eb-bar .tk-select{flex:1 1 180px;min-width:0}
.eb-go{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.eb-page{display:block;width:100%;max-width:460px;height:auto;margin:0 auto;border-radius:6px;box-shadow:0 1px 8px rgba(0,0,0,.22)}
@media (max-width:700px){.eb-go .tk-btn{flex:1 1 auto}}
`;
const MM = 72 / 25.4;
const PAPERS: Record<string, [number, number]> = { a5: [148 * MM, 210 * MM], a4: [210 * MM, 297 * MM], phone: [90 * MM, 160 * MM], letter: [612, 792] };
const EDGE: Record<string, number> = { narrow: 0.055, normal: 0.095, wide: 0.14 };
const GROUND = {
  light: { ground: '#ffffff', ink: '#1b1b1b', link: '#1d4f91' },
  sepia: { ground: '#f6ecd9', ink: '#3b2f22', link: '#7a4a12' },
  dark: { ground: '#14191c', ink: '#d6dde0', link: '#8fc3ff' },
};
type Ground = keyof typeof GROUND;

const START = { paper: 'a5', size: 11, edge: 'normal', font: 'serif' as 'serif' | 'sans', styles: true, justify: false, numbers: true, contents: true, read: 18, ground: '' as '' | Ground };
type Prefs = typeof START;
/** Stored settings may be old or broken: take only what fits. */
function clean(v: any): Prefs {
  const p = { ...START };
  if (!v || typeof v !== 'object') return p;
  if (v.paper in PAPERS) p.paper = v.paper;
  if (v.size >= 8 && v.size <= 24) p.size = +v.size;
  if (v.edge in EDGE) p.edge = v.edge;
  if (v.font === 'sans') p.font = 'sans';
  for (const k of ['styles', 'justify', 'numbers', 'contents'] as const) if (typeof v[k] === 'boolean') p[k] = v[k];
  if (v.read >= 12 && v.read <= 34) p.read = +v.read;
  if (v.ground in GROUND) p.ground = v.ground;
  return p;
}

const safe = (title: string) => title.replace(/[<>:"/\\|?*\x00-\x1f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90) || 'book';

const mount: ToolMount = (root, ctx) => {
  if (!document.getElementById('eb-css')) document.head.append(h('style', { id: 'eb-css' }, CSS));
  const hindi = document.documentElement.lang.startsWith('hi');
  const store = persisted<any>('epub', START);
  const prefs = clean(store.get());
  const keep = () => store.set(prefs);
  /** Where the reader stopped, for the last few books. */
  const marks = persisted<any>('epub-place', {});

  let book: Book | null = null;
  let job: AbortController | null = null;
  let fileKey = '';
  const status = h('div', { class: 'tk-col' });
  const work = h('div', { class: 'tk-col' });
  const card = h('div', { class: 'eb-book' });
  work.hidden = true;

  async function open(f: File) {
    job?.abort();
    book?.close();
    book = null;
    work.hidden = true;
    setChildren(result);
    setChildren(status, h('div', { class: 'tk-hint' }, 'Opening the book…'));
    try {
      book = await Book.open(f);
    } catch (e: any) {
      setChildren(status, notice(e?.message ?? 'This EPUB is damaged or not complete. Download the book again.', 'error'));
      return;
    }
    setChildren(status);
    fileKey = `${f.name}|${f.size}`;
    const cover = book.cover ? await book.picture(book.cover) : null;
    const pic = cover ? h('img', { src: cover, alt: '' }) : null;
    pic?.addEventListener('error', () => pic.remove());
    setChildren(card, pic, h('div', { style: 'min-width:0' }, h('b', { 'data-no-translate': '' }, book.title), book.author ? h('p', { 'data-no-translate': '' }, book.author) : null, h('p', null, `EPUB ${book.version.split('.')[0] || '2'}, ${book.spine.length === 1 ? '1 part' : `${book.spine.length} parts`}, ${formatBytes(f.size)}`)));
    setChildren(note, book.fixed ? notice('This book has a fixed layout, like a comic or a picture book. The pictures and the text go into the PDF, but not always in the same place as in the book.', 'warn') : null);
    work.hidden = false;
    textReady = false;
    fillChapters();
    show(tab.value);
  }

  // ---- PDF ----
  const note = h('div');
  const result = h('div', { class: 'tk-col' });
  const bar = progressBar();
  const barText = h('div', { class: 'tk-hint' });
  const progress = h('div', { class: 'tk-col' }, barText, bar, h('div', null, button('Stop', { icon: 'x', size: 'sm', onClick: () => job?.abort() })));
  progress.hidden = true;
  const sizeText = h('output', null, `${prefs.size} pt`);
  const make = button('Make the PDF', { variant: 'primary', icon: 'file-text', onClick: () => void run() });
  const pdfPart = h(
    'div',
    { class: 'tk-col' },
    panel(
      'How the PDF looks',
      grid2(
        group('Page size', select([{ value: 'a5', label: 'A5, like a book' }, { value: 'a4', label: 'A4, for printing' }, { value: 'phone', label: 'Phone screen' }, { value: 'letter', label: 'US Letter' }], { value: prefs.paper, onChange: (v) => ((prefs.paper = v), keep()) })),
        group('Letter size', h('div', { class: 'eb-val' }, range({ min: 8, max: 24, step: 0.5, value: prefs.size, onInput: (v) => {
          prefs.size = v;
          sizeText.textContent = `${v} pt`;
          keep();
        } }), sizeText)),
        group('Margins', segmented([{ value: 'narrow', label: 'Narrow' }, { value: 'normal', label: 'Normal' }, { value: 'wide', label: 'Wide' }], { value: prefs.edge, onChange: (v) => ((prefs.edge = v), keep()) })),
        group('Letters', segmented([{ value: 'serif', label: 'Times' }, { value: 'sans', label: 'Helvetica' }], { value: prefs.font, onChange: (v) => ((prefs.font = v as 'serif'), keep()) })),
      ),
      h(
        'div',
        { class: 'tk-col', style: 'margin-top:12px;gap:4px' },
        checkbox('Page numbers', { checked: prefs.numbers, onChange: (v) => ((prefs.numbers = v), keep()) }),
        checkbox('Contents page with links', { checked: prefs.contents, onChange: (v) => ((prefs.contents = v), keep()) }),
        checkbox('Keep the styles of the book', { checked: prefs.styles, onChange: (v) => ((prefs.styles = v), keep()) }),
        checkbox('Straight right edge', { checked: prefs.justify, onChange: (v) => ((prefs.justify = v), keep()) }),
      ),
      note,
      h('div', { class: 'eb-go' }, make),
      progress,
    ),
    result,
  );

  async function run() {
    if (!book || job) return;
    const b = book;
    const [W, H] = PAPERS[prefs.paper];
    job = new AbortController();
    const { signal } = job;
    const awake = wakeLock();
    void awake.on();
    make.disabled = true;
    progress.hidden = false;
    bar.set(0);
    barText.textContent = 'Starting…';
    setChildren(result);
    try {
      const { epubToPdf } = await import('./_epub-pdf');
      const out = await epubToPdf(
        b,
        { paper: [W, H], margin: Math.round(W * EDGE[prefs.edge]), size: prefs.size, font: prefs.font, styles: prefs.styles, justify: prefs.justify, numbers: prefs.numbers, contents: prefs.contents, contentsTitle: /^hi/i.test(b.language) || (hindi && !b.language) ? 'विषय सूची' : 'Contents' },
        (part, c, pages) => {
          bar.set(part);
          barText.textContent = pages ? `Part ${c} of ${b.spine.length}, ${pages} pages so far` : `Part ${c} of ${b.spine.length}`;
        },
        signal,
      );
      const name = `${safe(b.title)}.pdf`;
      setChildren(
        result,
        statGrid([{ label: 'Pages', value: out.pages.toLocaleString('en-IN') }, { label: 'File size', value: formatBytes(out.blob.size) }]),
        out.lost.length ? notice(['These parts of the book are missing or damaged and are not in the PDF: ', h('span', { 'data-no-translate': '' }, out.lost.join(', '))], 'warn') : null,
        notice(
          !out.real && !out.drawn
            ? 'This book has only pictures, so the PDF has no text to search or copy.'
            : !out.drawn
              ? 'All text is real text: you can search and copy it.'
              : out.real > out.drawn * 20
                ? 'The text is real text. A few signs that PDF fonts do not have were drawn as shapes, with invisible text on top.'
                : 'Hindi and other letters that PDF fonts do not have were drawn as sharp shapes, with invisible text on top. Searching works in most PDF apps, but copied text can lose a sign here and there.',
          'success',
        ),
        h('div', { class: 'eb-go', style: 'margin-top:0' }, button('Download PDF', { variant: 'primary', icon: 'download', size: 'lg', onClick: () => downloadBlob(out.blob, name) })),
        await preview(out.blob),
      );
      result.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    } catch (e: any) {
      if (e?.name === 'AbortError' || signal.aborted) setChildren(result, notice('Stopped. No PDF was made.', 'info'));
      else {
        console.warn(e);
        setChildren(result, notice(/memory|allocation|array length/i.test(e?.message ?? '') ? 'The book is too large for the memory of this browser. Choose smaller letters or try it on a computer.' : e?.message === 'No page could be made from this book.' ? e.message : 'The PDF could not be made from this book. Try again with "Keep the styles of the book" switched off.', 'error'));
      }
    } finally {
      awake.off();
      job = null;
      make.disabled = false;
      progress.hidden = true;
    }
  }

  async function preview(blob: Blob): Promise<HTMLElement> {
    const { openPdfjs, renderPage } = await import('../pdf/_pdfjs');
    const doc = await openPdfjs(new Uint8Array(await blob.arrayBuffer()));
    ctx.signal.addEventListener('abort', () => void doc.loadingTask.destroy());
    const box = h('div');
    const text = h('span', { class: 'tk-hint' });
    let at = 1;
    let turn = 0;
    const go = async (d: number) => {
      at = Math.min(doc.numPages, Math.max(1, at + d));
      const mine = ++turn;
      text.textContent = `Page ${at} of ${doc.numPages}`;
      const c = await renderPage(await doc.getPage(at), { width: 460 * Math.min(2, devicePixelRatio || 1) });
      if (mine !== turn) return;
      c.className = 'eb-page';
      setChildren(box, c);
    };
    await go(0);
    return panel('Preview', h('div', { class: 'eb-bar', style: 'justify-content:center;margin-bottom:12px' }, button('', { icon: 'chevron-left', title: 'Previous page', onClick: () => void go(-1) }), text, button('', { icon: 'chevron-right', title: 'Next page', onClick: () => void go(1) })), box);
  }

  // ---- Reader ----
  let at = 0;
  const frame = h('iframe', { title: 'Book', sandbox: 'allow-same-origin' }) as HTMLIFrameElement;
  const chapters = select([], { attrs: { 'aria-label': 'Chapter' }, onChange: (v) => {
    const [i, id] = [Number(v.split('|')[0]), v.slice(v.indexOf('|') + 1)];
    void turnTo(i, id);
  } });
  const prev = button('', { icon: 'chevron-left', title: 'Previous part', onClick: () => void turnTo(at - 1) });
  const next = button('Next part', { icon: 'chevron-right', onClick: () => void turnTo(at + 1) });
  const ground = (): Ground => prefs.ground || (document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light');
  const again = debounce(() => void turnTo(at, undefined, true), 200);
  const paint = segmented([{ value: 'light', label: 'Light' }, { value: 'sepia', label: 'Sepia' }, { value: 'dark', label: 'Dark' }], { value: ground(), onChange: (v) => {
    prefs.ground = v as Ground;
    keep();
    again();
  } });
  const letters = (d: number) => {
    prefs.read = Math.min(34, Math.max(12, prefs.read + d));
    keep();
    again();
  };
  const readPart = panel(
    null,
    h('div', { class: 'eb-bar', style: 'margin-bottom:10px' }, prev, chapters),
    h('div', { class: 'eb-read' }, frame),
    h('div', { class: 'eb-bar', style: 'margin-top:10px' }, button('', { icon: 'minus', title: 'Smaller letters', onClick: () => letters(-2) }), button('', { icon: 'plus', title: 'Larger letters', onClick: () => letters(2) }), paint, h('span', { style: 'flex:1' }), next),
  );
  function fillChapters() {
    const b = book!;
    const place = new Map(b.spine.map((p, i) => [p, i]));
    const toc = b.toc.filter((t) => place.has(t.path));
    const list = toc.length > 1 ? toc.map((t) => ({ value: `${place.get(t.path)}|${t.id}`, label: `${'\u2003'.repeat(Math.min(3, t.level))}${t.title}` })) : b.spine.map((_, i) => ({ value: `${i}|`, label: `Part ${i + 1}` }));
    setChildren(chapters, list.map((x) => h('option', { value: x.value, 'data-no-translate': toc.length > 1 ? '' : undefined }, x.label)));
    const saved = Number(marks.get()?.[fileKey]?.[0]);
    at = saved >= 0 && saved < b.spine.length ? saved : 0;
  }
  let turning = 0;
  async function turnTo(i: number, id?: string, stay = false) {
    const b = book;
    if (!b || i < 0 || i >= b.spine.length) return;
    const mine = ++turning;
    const part = stay && frame.contentDocument?.documentElement ? frame.contentDocument.documentElement.scrollTop / Math.max(1, frame.contentDocument.documentElement.scrollHeight) : 0;
    at = i;
    prev.disabled = !i;
    next.disabled = i >= b.spine.length - 1;
    const c = await b.chapter(b.spine[i]);
    if (mine !== turning) return;
    if (!c) return setChildren(status, notice('This part of the book is missing or damaged.', 'error'));
    const doc = await fillFrame(frame, b, c, { size: prefs.read, font: prefs.font, styles: prefs.styles, justify: false, tall: 0, colors: GROUND[ground()], padding: '18px clamp(14px,5vw,48px) 40px' });
    if (mine !== turning) return;
    const top = doc.documentElement;
    const seek = (x?: string) => {
      const el = x && (doc.getElementById(x) ?? doc.getElementsByName(x)[0]);
      if (el) top.scrollTop = el.getBoundingClientRect().top + top.scrollTop - 12;
    };
    if (id) seek(id);
    else if (stay) top.scrollTop = part * top.scrollHeight;
    // The frame runs no scripts of the book. Taps on its links are handled out here.
    doc.addEventListener('click', (e) => {
      const a = (e.target as Element).closest?.('a[data-to],a[data-web]');
      if (!a) return;
      e.preventDefault();
      const to = a.getAttribute('data-to');
      if (to) {
        const [p, x] = [to.slice(0, to.indexOf('#')), to.slice(to.indexOf('#') + 1)];
        const k = b.spine.indexOf(p);
        if (k === at) seek(x);
        else void turnTo(k, x);
      } else window.open(a.getAttribute('data-web')!, '_blank', 'noopener,noreferrer');
    });
    const here = [...chapters.options].filter((x) => Number(x.value.split('|')[0]) <= i).pop();
    const exact = [...chapters.options].find((x) => x.value === `${i}|${id ?? ''}`) ?? [...chapters.options].find((x) => Number(x.value.split('|')[0]) === i);
    if (exact ?? here) chapters.value = (exact ?? here)!.value;
    const old = marks.get();
    const all = Object.entries(old && typeof old === 'object' && !Array.isArray(old) ? old : {}).filter(([k]) => k !== fileKey).slice(-19);
    marks.set(Object.fromEntries([...all, [fileKey, [i]]]));
  }

  // ---- Text ----
  let textReady = false;
  let whole = '';
  const area = textarea({ rows: 18, readonly: true, attrs: { 'aria-label': 'Text of the book' } });
  const areaHint = h('div', { class: 'tk-hint' });
  const textPart = panel({ title: 'Text of the book', actions: [copyButton(() => whole), button('Download TXT', { icon: 'download', size: 'sm', onClick: () => downloadText(`\ufeff${whole}`, `${safe(book?.title ?? '')}.txt`) })] }, area, areaHint);
  async function fillText() {
    if (textReady || !book) return;
    const b = book;
    whole = '';
    area.value = '';
    areaHint.textContent = 'Reading the book…';
    const parts: string[] = [];
    for (const p of b.spine) {
      const c = await b.chapter(p);
      if (b !== book) return;
      const t = c && plainText(c);
      if (t) parts.push(t);
    }
    whole = parts.join('\n\n\n');
    textReady = true;
    const LIMIT = 300_000;
    area.value = whole.slice(0, LIMIT);
    const count = whole.split(/\s+/).filter(Boolean).length;
    areaHint.textContent = !whole ? 'This book has only pictures and no text.' : whole.length > LIMIT ? `${count.toLocaleString('en-IN')} words. Only the beginning is shown, the download has everything.` : `${count.toLocaleString('en-IN')} words`;
  }

  // ---- Page ----
  const parts: Record<string, HTMLElement> = { pdf: pdfPart, read: readPart, text: textPart };
  const tab = tabs([{ id: 'pdf', label: 'Make a PDF' }, { id: 'read', label: 'Read here' }, { id: 'text', label: 'Text' }], { onChange: show });
  function show(id: string) {
    for (const [k, el] of Object.entries(parts)) el.hidden = k !== id;
    if (id === 'read') void turnTo(at);
    if (id === 'text') void fillText();
  }
  work.append(panel(null, card), tab, pdfPart, readPart, textPart);
  const drop = dropzone({
    accept: '.epub,application/epub+zip,.zip,.mobi,.azw,.azw3,.kfx,.prc,.pdf',
    ctx,
    label: 'Choose an EPUB book',
    hint: 'The book stays on your device.',
    onFiles: ([f]) => {
      drop.classList.add('compact');
      void open(f);
    },
  });
  root.append(stack(drop, status, work));
  return () => {
    job?.abort();
    book?.close();
  };
};
export default mount;
