/** Scanned PDF to text: reads the letters of scanned pages on the device and writes them invisibly over the pages. */
import type { ToolMount } from '../types';
import {
  h, stack, panel, button, dropzone, setChildren, notice, select, checkbox, input, field, progressBar, textarea, copyButton,
  downloadBlob, downloadText, busy, createCanvas, loadImage, imageToCanvas, canvasToBlob, baseName, persisted, toast, formatBytes, icon,
} from '../../lib/ui';
import { wakeLock } from '../health/_health-timer';
import { PDFName } from '@cantoo/pdf-lib';
import { PdfSource, PDFDocument, saveLib } from './_doc';
import { displaySize, uprightMatrix } from './_build';
import { pdfjs, type PDFPageProxy } from './_pdfjs';
import { textOf } from './_lines';
import { injectCss, outName, parsePages } from './_ui';
import { addBlankFont } from './_ocr-font';
import { apply, layerOps, type LayerWord } from './_ocr-layer';
import { OCR_LANGS, OcrStopped, Reader, type OcrPage } from './_ocr';
import { textDocx } from './_ocr-docx';

const CSS = `
.ocr-out{scroll-margin:calc(var(--header-h) + 12px) 0 80px}
.ocr-out:empty{display:none}
.ocr-pages{display:flex;flex-wrap:wrap;gap:6px;max-height:196px;overflow:auto;padding:2px}
.ocr-pages button{min-width:42px;height:38px;padding:0 8px;border:0;border-radius:11px;background:var(--field);color:var(--text-2);font:600 .93rem/1 var(--font);font-variant-numeric:tabular-nums}
.ocr-pages button[data-state=read]{background:var(--success-soft);color:var(--success)}
.ocr-pages button[data-state=unsure]{background:var(--warning-soft);color:var(--warning)}
.ocr-pages button[data-state=had]{background:var(--info-soft);color:var(--info)}
.ocr-pages button[data-state=failed]{background:var(--danger-soft);color:var(--danger)}
.ocr-pages button[data-state=now]{background:var(--cat);color:var(--surface)}
.ocr-pages button[aria-pressed=true]{box-shadow:inset 0 0 0 2.5px currentColor}
.ocr-pages button:disabled{cursor:default}
.ocr-view{display:grid;place-items:center;min-height:180px;border-radius:16px;background:var(--field);overflow:hidden}
.ocr-view canvas{display:block;max-width:100%;max-height:74vh}
.ocr-nav{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}
.ocr-nav>span{font-weight:600}
@media(max-width:700px){.ocr-pages button{height:44px;min-width:44px}.ocr-out .tk-btn,.ocr-check .tk-btn{min-height:44px}}
`;

type State = 'wait' | 'now' | 'read' | 'unsure' | 'had' | 'blank' | 'failed';
interface PageResult {
  state: State;
  text: string;
  /** What to write over the page, in the size of the page as it is seen (points, from the bottom left). */
  layer: LayerWord[];
  /** Uncertain words, as parts of the page picture. */
  doubt: { x: number; y: number; w: number; h: number }[];
  conf: number;
}

const mount: ToolMount = (root, ctx) => {
  injectCss('pdf-ocr-css', CSS);
  const hindi = document.documentElement.lang.startsWith('hi');
  const saved = persisted('pdf-ocr:lang', hindi ? 'hin' : 'eng');
  let src: PdfSource | null = null;
  let madeFrom = '';
  let results = new Map<number, PageResult>();
  let usedFor = '';
  let turn = 0;
  let running = false;
  let stopped = false;
  let shown = -1;
  let made: Blob | null = null;
  let showJob = 0;
  const reader = new Reader();
  const awake = wakeLock();
  ctx.signal.addEventListener('abort', () => {
    stopped = true;
    reader.stop();
    awake.off();
    src?.destroy();
  });
  // Reading a long file takes minutes: ask before a reload throws it away.
  addEventListener('beforeunload', (e) => running && e.preventDefault(), { signal: ctx.signal });

  // ---- Settings ----
  const lang = select(OCR_LANGS.map(([value, label]) => ({ value, label })), {
    value: OCR_LANGS.some(([v]) => v === saved.get()) ? saved.get() : 'eng',
    onChange: (v) => {
      saved.set(v);
      syncLang();
    },
  });
  const withEnglish = checkbox('The pages also have English words or numbers like 123', { checked: true });
  const syncLang = () => (withEnglish.hidden = lang.value === 'eng');
  syncLang();
  const range = input({ placeholder: 'All pages' });
  const tidy = checkbox('Straighten and clean each page before reading', { checked: true });
  const again = checkbox('Also read pages that already have text', { checked: false });
  const runBtn = button('Read the pages', { variant: 'primary', icon: 'scan-text', onClick: () => void run() });
  const chip = h('div', { class: 'tk-files' });
  const settings = panel(
    'What to read',
    h(
      'div',
      { class: 'tk-col' },
      chip,
      field('Language on the pages', lang),
      withEnglish,
      field('Pages', range, 'For example 1-3, 7. Leave it empty for all pages.'),
      h('div', null, tidy, h('div', { class: 'tk-hint' }, 'Helps with photos and crooked scans. Only a copy is changed, the PDF keeps its look.')),
      h('div', null, again, h('div', { class: 'tk-hint' }, 'Turn this on when copied text comes out as random letters, as in PDFs made with Kruti Dev.')),
      h('div', { class: 'tk-row' }, runBtn),
      h('div', { class: 'tk-hint' }, 'The first time, the reading engine and the language data are downloaded (about 3 to 10 MB). Your pages are not uploaded.'),
    ),
  );

  // ---- Progress ----
  const label = h('div', { style: 'font-weight:600' });
  const sub = h('div', { class: 'tk-hint' });
  const bar = progressBar();
  const stopBtn = button('Stop', { icon: 'square', onClick: () => stop() });
  const progress = panel(null, h('div', { class: 'tk-col', style: 'gap:10px' }, h('div', { class: 'tk-row between' }, h('div', null, label, sub), stopBtn), bar));
  progress.hidden = true;
  const chips = h('div', { class: 'ocr-pages' });
  const legend = h('div', { class: 'tk-hint' });
  const pagesPanel = panel('Pages', chips, legend);
  pagesPanel.hidden = true;
  const err = h('div', { class: 'ocr-out' });
  const done = h('div', { class: 'tk-col ocr-out' });

  // ---- Reading along ----
  const view = h('div', { class: 'ocr-view' });
  const title = h('span');
  const prev = button('', { icon: 'chevron-left', title: 'Previous page', onClick: () => step(-1) });
  const next = button('', { icon: 'chevron-right', title: 'Next page', onClick: () => step(1) });
  const text = textarea({ rows: 16, placeholder: 'No text on this page', attrs: { 'aria-label': 'Text of this page' } });
  text.addEventListener('input', () => {
    const r = results.get(shown);
    if (r) r.text = text.value;
  });
  const check = panel(
    { title: 'Check the text', actions: [copyButton(() => text.value, 'Copy this page')] },
    h('div', { class: 'ocr-nav' }, prev, title, next),
    h('div', { class: 'tk-grid-2' }, h('div', null, view, h('div', { class: 'tk-hint', style: 'margin-top:6px' }, 'Yellow marks words that may be wrong.')), h('div', { class: 'tk-col' }, text, h('div', { class: 'tk-hint' }, 'You can correct the text here. Corrections go into the .txt and Word files, not into the PDF.'))),
  );
  check.classList.add('ocr-check');
  check.hidden = true;

  const ready = () => [...results].filter(([, r]) => r.state !== 'failed').sort((a, b) => a[0] - b[0]);
  function step(by: number) {
    const list = ready().map(([i]) => i);
    const at = list.indexOf(shown) + by;
    if (list[at] !== undefined) void show(list[at]);
  }
  async function show(i: number) {
    const r = results.get(i);
    if (!src || !r || r.state === 'failed') return;
    shown = i;
    const list = ready().map(([k]) => k);
    prev.disabled = list.indexOf(i) <= 0;
    next.disabled = list.indexOf(i) >= list.length - 1;
    title.textContent = `Page ${i + 1}`;
    text.value = r.text;
    check.hidden = false;
    markShown();
    const job = ++showJob;
    try {
      const c = await src.render(i, { fit: { w: 1000, h: 1300 } });
      if (job !== showJob) return;
      const g = c.getContext('2d')!;
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = '#ffd94a';
      for (const d of r.doubt) g.fillRect(d.x * c.width, d.y * c.height, d.w * c.width, d.h * c.height);
      setChildren(view, c);
    } catch {
      setChildren(view, h('span', { class: 'tk-hint' }, 'No preview of this page'));
    }
  }

  // ---- Files ----
  const drop = dropzone({
    accept: '.pdf,application/pdf,image/*',
    multiple: true,
    ctx,
    label: 'Drop a scanned PDF or photos of pages',
    hint: 'One PDF, or one or more photos. Files stay on your device',
    onFiles: (f) => void open(f),
  });
  async function open(files: File[]) {
    if (running) return toast('Stop the reading first', 'error');
    setChildren(err);
    const pdfs = files.filter((f) => /\.pdf$/i.test(f.name) || f.type === 'application/pdf');
    try {
      if (pdfs.length > 1 || (pdfs.length && files.length > pdfs.length)) toast('Only the first PDF is used. Read one PDF at a time.', 'info', 5000);
      setChildren(err, notice('Opening the file…', 'info'));
      const fresh = pdfs.length ? await PdfSource.open(pdfs[0]) : await PdfSource.fromBytes(await photosPdf(files), `${baseName(files[0].name)}.pdf`);
      src?.destroy();
      src = fresh;
      madeFrom = pdfs.length ? '' : files.length > 1 ? 'photos' : 'photo';
      setChildren(err);
    } catch (e: any) {
      setChildren(err, notice(e?.message ?? String(e), 'error'));
      return;
    }
    results = new Map();
    made = null;
    usedFor = '';
    turn = 0;
    shown = -1;
    range.value = '';
    setChildren(done);
    check.hidden = true;
    pagesPanel.hidden = true;
    setChildren(runBtn, icon('scan-text'), h('span', null, 'Read the pages'));
    const n = src.pageCount;
    setChildren(chip, h('div', { class: 'tk-file' }, icon(madeFrom ? 'image' : 'file-text'), h('span', { class: 'tk-file-name', title: src.name }, madeFrom === 'photos' ? files[0].name + ' …' : madeFrom ? files[0].name : src.name), h('span', { class: 'tk-file-size' }, `${n} page${n === 1 ? '' : 's'}`)));
    work.hidden = false;
    drop.classList.add('compact');
  }
  /** Photos become a PDF with one page each. A JPG goes in as it is. */
  async function photosPdf(files: File[]): Promise<Uint8Array> {
    const doc = await PDFDocument.create();
    for (const f of files) {
      const im = await loadImage(f).catch(() => {
        throw new Error(`${f.name}: Could not decode this image. The format may not be supported by your browser.`);
      });
      const bytes = new Uint8Array(await f.arrayBuffer());
      let pic: Awaited<ReturnType<PDFDocument['embedJpg']>> | null = null;
      if (bytes[0] === 0xff && bytes[1] === 0xd8) {
        const raw = await doc.embedJpg(bytes).catch(() => null);
        // A photo that is stored turned has other sides than the picture people see: that one is drawn upright below.
        if (raw && raw.width === im.naturalWidth && raw.height === im.naturalHeight && !turned(bytes)) pic = raw;
      }
      if (!pic) {
        const c = createCanvas(im.naturalWidth, im.naturalHeight);
        const g = c.getContext('2d')!;
        g.fillStyle = '#fff';
        g.fillRect(0, 0, c.width, c.height);
        g.drawImage(imageToCanvas(im), 0, 0);
        pic = await doc.embedJpg(new Uint8Array(await (await canvasToBlob(c, 'image/jpeg', 0.93)).arrayBuffer()));
        c.width = c.height = 0;
      }
      URL.revokeObjectURL(im.src);
      // A long screenshot gets the width of A4 and its own height. A PDF page can not be longer than 14400 points.
      const [short, long] = [Math.min(pic.width, pic.height), Math.max(pic.width, pic.height)];
      const k = long > short * 2 ? Math.min(595.28 / short, 14400 / long) : 841.89 / long;
      const page = doc.addPage([pic.width * k, pic.height * k]);
      page.drawImage(pic, { x: 0, y: 0, width: pic.width * k, height: pic.height * k });
    }
    return doc.save();
  }

  // ---- Reading ----
  const stop = () => {
    stopped = true;
    stopBtn.disabled = true;
    reader.stop();
  };
  const setState = (i: number, s: State) => {
    const b = chips.querySelector<HTMLButtonElement>(`[data-page="${i}"]`);
    if (!b) return;
    b.dataset.state = s;
    b.disabled = s === 'wait' || s === 'now' || s === 'failed';
    const words: Record<State, string> = { wait: 'waiting', now: 'being read', read: 'read', unsure: 'read, but check it', had: 'had text already', blank: 'no text found', failed: 'could not be read' };
    b.title = `Page ${i + 1}: ${words[s]}`;
  };
  const markShown = () => chips.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.page === String(shown))));
  const count = (s: State) => [...results.values()].filter((r) => r.state === s).length;
  function summary() {
    const parts: [number, string][] = [
      [count('read') + count('unsure'), 'read'],
      [count('had'), 'had text already'],
      [count('blank'), 'without text'],
      [count('failed'), 'could not be read'],
    ];
    setChildren(legend, parts.filter(([n]) => n).map(([n, w], i) => h('span', null, i ? ', ' : '', h('span', null, `${n} ${w}`))));
  }

  async function run() {
    if (!src || running) return;
    setChildren(err);
    let want: number[];
    try {
      want = parsePages(range.value.trim() || 'all', src.pageCount, { unique: true }).sort((a, b) => a - b);
    } catch (e: any) {
      return setChildren(err, notice(e.message, 'error'));
    }
    const langs = [lang.value, lang.value !== 'eng' && withEnglish.input.checked ? 'eng' : ''].filter(Boolean).join('+');
    const key = [langs, tidy.input.checked, again.input.checked].join('|');
    // The same settings go on where the last run stopped; other settings start over.
    if (key !== usedFor || want.every((i) => results.has(i) && results.get(i)!.state !== 'failed')) results = new Map();
    usedFor = key;
    const todo = want.filter((i) => !results.has(i) || results.get(i)!.state === 'failed');
    setChildren(
      chips,
      want.map((i) => h('button', { type: 'button', dataset: { page: String(i) }, 'aria-pressed': 'false', onClick: () => void show(i) }, String(i + 1))),
    );
    for (const i of want) setState(i, results.get(i)?.state ?? 'wait');
    pagesPanel.hidden = false;
    setChildren(done);
    made = null;
    running = true;
    stopped = false;
    stopBtn.disabled = false;
    runBtn.disabled = true;
    progress.hidden = false;
    progress.scrollIntoView({ behavior: 'smooth', block: 'center' });
    void awake.on();
    let fatal: Error | null = null;
    let spent = 0;
    let readCount = 0;
    try {
      for (let k = 0; k < todo.length && !stopped; k++) {
        const i = todo[k];
        const say = (part: number | null) => bar.set(part === null ? null : (k + part) / todo.length);
        label.textContent = `Page ${i + 1}, ${k + 1} of ${todo.length}`;
        const left = readCount ? Math.ceil(((spent / readCount) * (todo.length - k)) / 60000) : 0;
        const note = left ? `About ${left} min left. Keep this tab open.` : 'Keep this tab open while it works.';
        sub.textContent = note;
        say(0);
        setState(i, 'now');
        reader.onProgress = (p, loading) => {
          sub.textContent = loading ? 'Getting the reading engine ready. It is downloaded only once.' : note;
          say(loading ? 0 : (p ?? 0) * 0.95);
        };
        const t0 = performance.now();
        try {
          const r = await onePage(i, langs);
          results.set(i, r);
          setState(i, r.state);
          if (r.state === 'read' || r.state === 'unsure') {
            spent += performance.now() - t0;
            readCount++;
          }
          if (shown < 0 || check.hidden) void show(i);
          else markShown();
        } catch (e: any) {
          if (e instanceof OcrStopped) {
            setState(i, 'wait');
            break;
          }
          if (/^Could not download/.test(e?.message ?? '')) {
            setState(i, 'wait');
            throw e;
          }
          console.warn(e);
          results.set(i, { state: 'failed', text: '', layer: [], doubt: [], conf: 0 });
          setState(i, 'failed');
          // The engine can break on one page (out of memory): the next page gets a new one.
          await reader.close();
        }
        summary();
        await new Promise((r) => setTimeout(r, 0));
      }
      if (ctx.signal.aborted) return;
      if (ready().length) {
        label.textContent = 'Making the PDF';
        sub.textContent = '';
        bar.set(null);
        made = await buildPdf();
      }
    } catch (e: any) {
      fatal = e;
    } finally {
      running = false;
      runBtn.disabled = false;
      progress.hidden = true;
      awake.off();
      void reader.close();
    }
    if (ctx.signal.aborted) return;
    const rest = want.length - ready().length;
    setChildren(runBtn, icon('scan-text'), h('span', null, rest && ready().length ? 'Read the other pages' : 'Read the pages'));
    if (fatal) setChildren(err, notice(fatal.message || 'Something went wrong while making the PDF.', 'error'));
    finish(want.length);
    done.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  async function onePage(i: number, langs: string): Promise<PageResult> {
    const page = await src!.page(i);
    const boxes = await textBoxes(page);
    const had = boxes.reduce((a, b) => a + b.n, 0);
    if (had && !again.input.checked) {
      // A page number or a stamp on a scan does not count as text of the page.
      const cover = had < 600 ? await largestPicture(page) : 0;
      if (!((had < 100 && cover > 0.25) || cover > 0.6)) return { state: 'had', text: await textOf(src!, i), layer: [], doubt: [], conf: 100 };
    }
    await reader.open(langs);
    if (stopped) throw new OcrStopped();
    const small = ((navigator as any).deviceMemory ?? 8) <= 3;
    const vp = page.getViewport({ scale: 1 });
    // 300 dots per inch for A4; small pages get more, posters less. The area counts, not the longer side: a long
    // screenshot or a till receipt would become a narrow strip that nobody can read.
    const scale = Math.min(Math.sqrt((small ? 5.2e6 : 8.7e6) / (vp.width * vp.height)), (small ? 6000 : 9000) / Math.max(vp.width, vp.height));
    const c = await src!.render(i, { scale, signal: ctx.signal });
    let got: OcrPage;
    const { width: W, height: H } = c;
    try {
      got = await reader.page(c, tidy.input.checked, turn);
    } finally {
      c.width = c.height = 0;
      page.cleanup();
    }
    if (!got.words.length) return { state: 'blank', text: '', layer: [], doubt: [], conf: 0 };
    turn = got.turn;
    const k = vp.width / W;
    const layer: LayerWord[] = [];
    const doubt: PageResult['doubt'] = [];
    for (const w of got.words) {
      if (w.conf < 70) {
        const dx = w.x2 - w.x;
        const dy = w.y2 - w.y;
        const len = Math.hypot(dx, dy) || 1;
        // Up from the baseline, seen from the word.
        const ux = (dy / len) * w.size;
        const uy = (-dx / len) * w.size;
        const xs = [w.x, w.x2, w.x + ux * 0.8, w.x2 + ux * 0.8, w.x - ux * 0.2, w.x2 - ux * 0.2];
        const ys = [w.y, w.y2, w.y + uy * 0.8, w.y2 + uy * 0.8, w.y - uy * 0.2, w.y2 - uy * 0.2];
        const x0 = Math.min(...xs);
        const y0 = Math.min(...ys);
        doubt.push({ x: x0 / W, y: y0 / H, w: (Math.max(...xs) - x0) / W, h: (Math.max(...ys) - y0) / H });
      }
      const [x, y, x2, y2] = [w.x * k, w.y * k, w.x2 * k, w.y2 * k];
      // Text that is there already is not written a second time.
      const mx = (x + x2) / 2;
      const my = (y + y2) / 2 - w.size * k * 0.25;
      if (!again.input.checked && boxes.some((b) => mx > b.x0 && mx < b.x1 && my > b.y0 && my < b.y1)) continue;
      layer.push({ text: w.text, x, y: vp.height - y, x2, y2: vp.height - y2, size: w.size * k });
    }
    return { state: got.conf < 75 ? 'unsure' : 'read', text: got.text, layer, doubt, conf: got.conf };
  }

  /** The file as it was, with the words written invisibly over the pages that were read. */
  async function buildPdf(): Promise<Blob> {
    const doc = await src!.lib();
    const pages = doc.getPages();
    let font: ReturnType<typeof addBlankFont> | null = null;
    for (const [i, r] of results) {
      const page = pages[i];
      if (!r.layer.length || !page) continue;
      const m = uprightMatrix(page);
      const size = displaySize(page);
      const vp = (await src!.page(i)).getViewport({ scale: 1 });
      const kx = size.width / vp.width;
      const ky = size.height / vp.height;
      const words = r.layer.map((w) => {
        const [x, y] = apply(m, w.x * kx, w.y * ky);
        const [x2, y2] = apply(m, w.x2 * kx, w.y2 * ky);
        return { ...w, x, y, x2, y2, size: w.size * ky };
      });
      font ??= addBlankFont(doc);
      page.node.normalize();
      page.node.setFontDictionary(PDFName.of('TLText'), font);
      const ops = layerOps(words, 'TLText');
      if (ops) page.node.addContentStream(doc.context.register(doc.context.flateStream(ops)));
    }
    return saveLib(doc);
  }

  function finish(total: number) {
    const got = ready();
    summary();
    if (!got.length) {
      if (stopped) setChildren(done, notice('Stopped before the first page was read.', 'info'));
      return;
    }
    const base = src!.base;
    const words = got.reduce((a, [, r]) => a + (r.text.match(/\S+/g)?.length ?? 0), 0);
    const nothing = got.every(([, r]) => r.state === 'blank');
    const allHad = got.every(([, r]) => r.state === 'had');
    const txt = () => got.map(([i, r]) => (got.length > 1 ? `--- ${hindi ? 'पेज' : 'Page'} ${i + 1} ---\n${r.text}` : r.text)).join('\n\n') + '\n';
    const layered = got.some(([, r]) => r.layer.length);
    setChildren(
      done,
      stopped && got.length < total ? notice(`Stopped. ${got.length} of ${total} pages are done, the others are in the PDF as they were.`, 'warn') : null,
      nothing
        ? notice('No letters were found. Check the language, or try a sharper scan.', 'warn')
        : allHad
          ? notice('These pages already have text, so nothing was read. To read them anyway, turn on "Also read pages that already have text".', 'info')
          : null,
      nothing
        ? null
        : panel(
            'Your files',
            h(
              'div',
              { class: 'tk-files' },
              layered && made ? fileRow('file-text', 'Searchable PDF', formatBytes(made.size), true, () => downloadBlob(made!, outName(base, '-searchable'))) : null,
              fileRow('file', 'Text file (.txt)', `${words} word${words === 1 ? '' : 's'}`, !layered, () => downloadText(txt(), outName(base, '-text', 'txt'))),
              fileRow('file', 'Word file (.docx)', '', false, async () => downloadBlob(await textDocx(got.map(([, r]) => r.text)), outName(base, '-text', 'docx'))),
            ),
            layered ? h('div', { class: 'tk-hint' }, 'The PDF looks the same as before. Now you can search it and copy from it. Reading is never perfect: check names, numbers and dates.') : null,
            layered && src!.encrypted ? h('div', { class: 'tk-hint' }, 'The new PDF is not protected any more: it opens without a password.') : null,
            h('div', { class: 'tk-row' }, copyButton(txt, 'Copy all text')),
          ),
    );
    if (!src || check.hidden || !results.has(shown)) void show(got[0][0]);
    else void show(shown);
  }
  const fileRow = (ic: string, name: string, info: string, main: boolean, go: () => unknown) => {
    const b = button('Download', { size: 'sm', icon: 'download', variant: main ? 'primary' : 'secondary', onClick: () => void busy(b, async () => void (await go())) });
    return h('div', { class: 'tk-file' }, icon(ic), h('span', { class: 'tk-file-name', style: 'white-space:normal' }, name), h('span', { class: 'tk-file-size' }, info), b);
  };

  const work = h('div', { class: 'tk-col', hidden: true }, settings, progress, pagesPanel, done, check);
  root.append(stack(drop, err, work));
};

/** Is this JPG stored turned, with a note to show it upright? */
function turned(b: Uint8Array): boolean {
  const head = b.subarray(0, 65536);
  for (let i = 0; i + 12 < head.length; i++)
    if (head[i] === 0x01 && head[i + 1] === 0x12 && head[i + 2] === 0 && head[i + 3] === 3) return head[i + 9] > 1;
    else if (head[i] === 0x12 && head[i + 1] === 0x01 && head[i + 2] === 3 && head[i + 3] === 0) return head[i + 8] > 1;
  return false;
}

interface TextBox {
  n: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
/** Where text is already on the page, in points from the top left. */
async function textBoxes(page: PDFPageProxy): Promise<TextBox[]> {
  const vp = page.getViewport({ scale: 1 });
  const out: TextBox[] = [];
  for (const it of (await page.getTextContent()).items as any[]) {
    const n = typeof it.str === 'string' ? it.str.replace(/\s/g, '').length : 0;
    if (!n) continue;
    const t = pdfjs.Util.transform(vp.transform, it.transform);
    const size = Math.hypot(t[2], t[3]) || 1;
    const run = Math.hypot(t[0], t[1]) || 1;
    const [dx, dy] = [(t[0] / run) * it.width, (t[1] / run) * it.width];
    const [ux, uy] = [(t[2] / size) * size, (t[3] / size) * size];
    const xs = [t[4], t[4] + dx, t[4] + ux, t[4] + dx + ux, t[4] - ux * 0.3];
    const ys = [t[5], t[5] + dy, t[5] + uy, t[5] + dy + uy, t[5] - uy * 0.3];
    out.push({ n, x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) });
  }
  return out;
}

/** Part of the page that the largest picture covers, 0 to 1. */
async function largestPicture(page: PDFPageProxy): Promise<number> {
  const O = pdfjs.OPS;
  const list = await page.getOperatorList();
  const pics = new Set<number>([O.paintImageXObject, O.paintInlineImageXObject, O.paintImageMaskXObject, O.paintImageXObjectRepeat]);
  const [x0, y0, x1, y1] = page.view;
  const whole = Math.abs((x1 - x0) * (y1 - y0)) || 1;
  let m = [1, 0, 0, 1, 0, 0];
  const keep: number[][] = [];
  let top = 0;
  list.fnArray.forEach((fn, i) => {
    const a = list.argsArray[i] as any;
    if (fn === O.save) keep.push(m);
    else if (fn === O.restore) m = keep.pop() ?? m;
    else if (fn === O.transform) m = pdfjs.Util.transform(m, a);
    else if (fn === O.paintFormXObjectBegin) {
      keep.push(m);
      if (a?.[0]) m = pdfjs.Util.transform(m, a[0]);
    } else if (fn === O.paintFormXObjectEnd) m = keep.pop() ?? m;
    else if (pics.has(fn)) top = Math.max(top, Math.abs(m[0] * m[3] - m[1] * m[2]) / whole);
  });
  return Math.min(1, top);
}

export default mount;
