/** PDF repair: finds out what is wrong with a file, tries three ways to save its pages and shows honestly what came out. */
import type { ToolMount } from '../types';
import { h, stack, panel, button, dropzone, setChildren, notice, progressBar, statGrid, badge, icon, checkbox, downloadBlob, formatBytes, baseName } from '../../lib/ui';
import { askPassword } from './_ui';
import { openPdfjs, renderPage, PasswordError, type PDFDocumentProxy } from './_pdfjs';

const CSS = `
.rp-steps{display:flex;flex-direction:column;gap:8px}
.rp-step{display:flex;gap:10px;align-items:flex-start;line-height:1.4}
.rp-step .icon{flex:none;width:20px;height:20px;margin-top:2px;color:var(--text-3)}
.rp-step.ok .icon{color:var(--success)}
.rp-step.bad .icon{color:var(--danger)}
.rp-pages{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}
.rp-page{display:flex;flex-direction:column;gap:8px;padding:10px;border-radius:16px;background:var(--card,var(--surface-2))}
.rp-page>div:first-child{display:flex;gap:8px;align-items:center;justify-content:space-between;font-weight:600}
.rp-two{display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:.84rem;color:var(--text-2);text-align:center}
.rp-two canvas{display:block;width:100%;height:auto;margin-top:4px;border-radius:6px;box-shadow:0 0 0 1px var(--border)}
.rp-none{display:grid;place-items:center;aspect-ratio:.72;margin-top:4px;padding:6px;border-radius:6px;background:var(--surface-3);color:var(--text-3)}
.rp-log{max-height:220px;overflow:auto;margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font-size:.84rem}
.rp-go{display:flex;flex-wrap:wrap;gap:8px}
`;
const THUMB = 116;
const SHOW = 60;

/** How a page came out. */
type State = 'same' | 'back' | 'differs' | 'part' | 'gone' | 'blank' | 'maybe';
interface Shot {
  no: number;
  before: HTMLCanvasElement | null;
  after: HTMLCanvasElement | null;
  state: State;
}
interface Try {
  way: 'qpdf' | 'tree' | 'pictures';
  bytes: Uint8Array;
  pages: number;
  loss: ('gone' | 'part' | '')[];
}

const mount: ToolMount = (root, ctx) => {
  if (!document.getElementById('rp-css')) document.head.append(h('style', { id: 'rp-css' }, CSS));
  let worker: Worker | null = null;
  let seq = 0;
  let job: AbortController | null = null;
  const status = h('div', { class: 'tk-col' });
  const bar = progressBar();
  const barText = h('div', { class: 'tk-hint' });
  let enough = false;
  const skip = button('Skip the comparison', { icon: 'chevron-right', size: 'sm', onClick: () => (enough = true) });
  const progress = panel(null, barText, bar, h('div', { class: 'rp-go', style: 'margin-top:10px' }, button('Stop', { icon: 'x', size: 'sm', onClick: () => job?.abort() }), skip));
  progress.hidden = true;
  const say = (t: string, part: number | null = null) => {
    barText.textContent = t;
    bar.set(part);
  };

  function qpdf(bytes: Uint8Array, password: string | undefined, signal: AbortSignal): Promise<{ out: Uint8Array | null; said: string[] }> {
    return new Promise((res, rej) => {
      worker ??= new Worker(new URL('./_repair-worker.ts', import.meta.url), { type: 'module' });
      const id = ++seq;
      const end = () => {
        worker?.terminate();
        worker = null;
        rej(new DOMException('Stopped', 'AbortError'));
      };
      signal.addEventListener('abort', end, { once: true });
      worker.onmessage = (e) => {
        if (e.data.id !== id) return;
        signal.removeEventListener('abort', end);
        res(e.data);
      };
      worker.onerror = (e) => {
        e.preventDefault();
        signal.removeEventListener('abort', end);
        worker?.terminate();
        worker = null;
        res({ out: null, said: ['qpdf could not be started.'] });
      };
      const copy = bytes.slice();
      worker.postMessage({ id, bytes: copy, password }, [copy.buffer]);
    });
  }

  const shot = async (doc: PDFDocumentProxy | null, no: number): Promise<HTMLCanvasElement | null> => {
    if (!doc || no > doc.numPages) return null;
    try {
      return await renderPage(await doc.getPage(no), { width: THUMB * 2 });
    } catch {
      return null;
    }
  };
  /** 0 = the same, 1 = nothing in common. Also says whether a page is empty. */
  function compare(a: HTMLCanvasElement | null, b: HTMLCanvasElement | null): { far: number; blankA: boolean; blankB: boolean } {
    const S = 48;
    const read = (c: HTMLCanvasElement | null) => {
      if (!c) return null;
      const s = document.createElement('canvas');
      s.width = s.height = S;
      const g = s.getContext('2d', { willReadFrequently: true })!;
      g.imageSmoothingQuality = 'high';
      g.drawImage(c, 0, 0, S, S);
      return g.getImageData(0, 0, S, S).data;
    };
    const [x, y] = [read(a), read(b)];
    const blank = (d: Uint8ClampedArray | null) => {
      if (!d) return true;
      for (let i = 0; i < d.length; i += 4) if (d[i] < 250 || d[i + 1] < 250 || d[i + 2] < 250) return false;
      return true;
    };
    let far = 1;
    if (x && y) {
      let off = 0;
      for (let i = 0; i < x.length; i += 4) if (Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]) > 90) off++;
      far = off / (S * S);
    }
    return { far, blankA: blank(x), blankB: blank(y) };
  }

  async function run(f: File) {
    job?.abort();
    const mine = (job = new AbortController());
    const { signal } = mine;
    const check = () => {
      if (signal.aborted) throw new DOMException('Stopped', 'AbortError');
    };
    setChildren(status);
    progress.hidden = false;
    skip.hidden = true;
    enough = false;
    say('Looking at the file…');
    let before: PDFDocumentProxy | null = null;
    let after: PDFDocumentProxy | null = null;
    try {
      if (f.size > 600e6) throw new Error('This file is too large for the memory of a browser. Up to about 600 MB can be tried.');
      const core = await import('./_repair-core');
      const bytes = new Uint8Array(await f.arrayBuffer());
      const seen = core.examine(bytes);
      if (seen.hopeless) {
        setChildren(status, notice(seen.hopeless, 'error'), h('p', { class: 'tk-hint', style: 'margin:0' }, 'No tool can repair this, because the pages are not in the file.'));
        return;
      }
      check();
      // What a tolerant reader can show of the file as it is.
      let password: string | undefined;
      for (;;) {
        try {
          before = await openPdfjs(bytes, password);
          break;
        } catch (e) {
          if (!(e instanceof PasswordError)) break;
          const typed = await askPassword(f.name, e.wrong);
          if (typed === null) {
            setChildren(status, notice('This PDF has a password. Without it, nothing in the file can be checked or repaired.', 'warn'));
            return;
          }
          password = typed;
        }
      }
      check();
      const told = seen.encrypted ? { pages: before?.numPages ?? 0, sure: !!before } : await core.expected(seen.clean);
      const says = Math.max(seen.says, told.pages, before?.numPages ?? 0);
      const sure = told.sure || seen.says > 0;
      check();

      const steps: { ok: boolean; text: string }[] = [];
      const tries: Try[] = [];
      const good = (t: Try) => t.pages >= Math.max(1, says) && t.loss.every((x) => !x);
      let log: string[] = [];

      say('Way 1 of 3: building the file again with qpdf…');
      let q = await qpdf(seen.clean, password, signal);
      let table = false;
      if (!q.out) {
        const again = core.newTable(seen.clean);
        if (again) {
          const second = await qpdf(again, password, signal);
          table = !!second.out;
          q = { out: second.out, said: [...q.said, ...second.said] };
        }
      }
      log = q.said.map((s) => s.replace(/\/(in|out)\.pdf/g, f.name));
      const fixes = q.said.filter((s) => /WARNING|error/i.test(s)).length;
      const count = async (b: Uint8Array): Promise<number> => {
        try {
          const d = await openPdfjs(b, password);
          const n = d.numPages;
          await d.loadingTask.destroy();
          return n;
        } catch {
          return 0;
        }
      };
      if (q.out) {
        const pages = await count(q.out);
        if (pages) {
          let loss = seen.encrypted ? [] : await core.losses(q.out).catch(() => []);
          // qpdf leaves out what points to nothing, so in its file a lost font or picture can not be seen any more.
          if (!seen.encrypted && (seen.wrong.length || table || fixes)) {
            const old = await core.losses(seen.clean).catch(() => []);
            if (old.length === loss.length) loss = loss.map((x, i) => (x === 'gone' || old[i] === 'gone' ? 'gone' : x || old[i]));
          }
          tries.push({ way: 'qpdf', bytes: q.out, pages, loss });
        }
        steps.push({ ok: !!pages, text: pages ? (table ? 'All parts were looked up and got a new table. With it, qpdf could build the file again.' : 'qpdf could build the file again.') : 'qpdf wrote a file, but no page in it can be opened.' });
      } else steps.push({ ok: false, text: 'qpdf could not build the file again.' });
      check();

      if (!tries.some(good) && !seen.encrypted) {
        say('Way 2 of 3: looking for pages one by one…');
        const s = await core.salvage(seen.clean).catch(() => null);
        check();
        const pages = s ? await count(s.blob) : 0;
        if (s && pages) {
          const loss = await core.losses(s.blob).catch(() => []);
          // A last pass through qpdf tidies up what still points to lost parts, so that strict programs accept the file.
          const tidy = await qpdf(s.blob, undefined, signal);
          tries.push({ way: 'tree', bytes: tidy.out && (await count(tidy.out)) === pages ? tidy.out : s.blob, pages, loss });
        }
        steps.push({ ok: !!pages, text: pages ? `Read part by part, the file still has ${pages === 1 ? '1 page' : `${pages} pages`}.` : 'Reading the file part by part found no page.' });
      }
      check();
      const score = (t: Try) => Array.from({ length: t.pages }, (_, i) => (t.loss[i] === 'gone' ? 0 : t.loss[i] === 'part' ? 0.6 : 1)).reduce((a: number, b) => a + b, 0);
      tries.sort((a, b) => score(b) - score(a) || (a.way === 'qpdf' ? -1 : 1));
      let best: Try | undefined = tries[0];

      // Pictures are the last way: they save what can be seen, but text and links are gone.
      if ((!best || !score(best)) && before) {
        say('Way 3 of 3: taking a picture of every page…');
        const made = await pictures(before, signal);
        if (made) {
          best = { way: 'pictures', bytes: made, pages: before.numPages, loss: [] };
          steps.push({ ok: true, text: 'The pages could still be drawn, so every page is a picture now. Text can not be searched or copied any more.' });
        } else steps.push({ ok: false, text: 'The pages could not be drawn either.' });
      }
      if (!best) {
        setChildren(
          status,
          notice('No page could be saved. The part of the file that is left holds no complete page.', 'error'),
          wrongPanel(seen.wrong, steps),
          log.length ? logPanel(log) : null,
          h('p', { class: 'tk-hint', style: 'margin:0' }, 'Try to get the file once more: load it again, ask the sender, or look for an older copy in your mail, in the cloud or in WhatsApp.'),
        );
        return;
      }

      after = await openPdfjs(best.bytes, password);
      const shots: Shot[] = [];
      const total = Math.max(after.numPages, before?.numPages ?? 0, 0);
      const sane = best.way === 'qpdf' && !table && !seen.wrong.length && !log.length;
      skip.hidden = total <= 20;
      for (let i = 1; i <= total && !enough; i++) {
        check();
        say(`Comparing page ${i} of ${total}…`, i / total);
        const b = await shot(after, i);
        // In a sound file it is enough to see that the later pages can be drawn.
        const a = sane && i > SHOW ? b : await shot(before, i);
        const { far, blankA, blankB } = compare(a, b);
        const loss = best.loss[i - 1];
        const state: State = !b || loss === 'gone' ? 'gone' : loss === 'part' ? 'part' : blankB ? (a && blankA ? 'blank' : a ? 'gone' : 'maybe') : !a || blankA ? 'back' : far > 0.04 ? (seen.mended ? 'back' : 'differs') : 'same';
        const bad = state !== 'same' && state !== 'back';
        const keep = shots.length < SHOW || bad;
        shots.push({ no: i, before: keep ? a : null, after: keep ? b : null, state });
        if (i % 8 === 0) await new Promise((r) => setTimeout(r, 0));
      }
      show(f, best, shots, total, sure ? says : 0, seen.wrong, steps, log, fixes, !!before);
    } catch (e: any) {
      if (e?.name === 'AbortError' || signal.aborted) {
        if (job === mine) setChildren(status, notice('Stopped.', 'info'));
      } else {
        console.warn(e);
        setChildren(status, notice(/memory|allocation/i.test(e?.message ?? '') ? 'This file needs more memory than the browser gives. Try it on a computer.' : e?.message?.startsWith('This file is too large') ? e.message : 'This file could not be read at all.', 'error'));
      }
    } finally {
      void before?.loadingTask.destroy();
      void after?.loadingTask.destroy();
      if (job === mine) {
        progress.hidden = true;
        job = null;
      }
    }
  }

  async function pictures(doc: PDFDocumentProxy, signal: AbortSignal): Promise<Uint8Array | null> {
    const { PDFDocument } = await import('@cantoo/pdf-lib');
    const out = await PDFDocument.create();
    let drawn = 0;
    let seen = 0;
    for (let i = 1; i <= doc.numPages; i++) {
      if (signal.aborted) throw new DOMException('Stopped', 'AbortError');
      say(`Way 3 of 3: taking a picture of page ${i} of ${doc.numPages}…`, i / doc.numPages);
      try {
        const page = await doc.getPage(i);
        const v = page.getViewport({ scale: 1 });
        const c = await renderPage(page, { scale: 2.1, intent: 'print' });
        if (!compare(c, null).blankA) seen++;
        const jpg = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/jpeg', 0.88));
        c.width = c.height = 0;
        if (!jpg) throw new Error();
        const im = await out.embedJpg(await jpg.arrayBuffer());
        out.addPage([v.width, v.height]).drawImage(im, { x: 0, y: 0, width: v.width, height: v.height });
        drawn++;
      } catch {
        out.addPage();
      }
    }
    // White pages only: nothing was saved.
    return drawn && seen ? out.save() : null;
  }

  const wrongPanel = (wrong: string[], steps: { ok: boolean; text: string }[]) =>
    panel(
      'What was found and done',
      h(
        'div',
        { class: 'rp-steps' },
        wrong.map((t) => h('div', { class: 'rp-step bad' }, icon('triangle-exclamation-point'), h('span', null, t))),
        steps.map((s) => h('div', { class: `rp-step ${s.ok ? 'ok' : 'bad'}` }, icon(s.ok ? 'circle-check' : 'circle-x'), h('span', null, s.text))),
      ),
    );
  const logPanel = (log: string[]) => h('details', { class: 'tk-panel' }, h('summary', { style: 'cursor:pointer;min-height:32px;font-weight:600' }, 'Messages of qpdf (in English)'), h('pre', { class: 'rp-log', 'data-no-translate': '' }, log.join('\n')));

  function show(f: File, best: Try, shots: Shot[], total: number, says: number, wrong: string[], steps: { ok: boolean; text: string }[], log: string[], fixes: number, readable: boolean) {
    // Pages behind the last saved one are counted as missing, not here.
    const count = (s: State) => shots.filter((x) => x.state === s && x.no <= best.pages).length;
    const missing = Math.max(0, says - best.pages);
    const gone = count('gone');
    const part = count('part');
    const differs = count('differs');
    const blank = count('blank');
    const maybe = count('maybe');
    const whole = best.pages - gone - part - differs - maybe;
    const perfect = !missing && !gone && !part && !differs && !maybe;
    const healthy = perfect && !wrong.length && !fixes && best.way === 'qpdf' && !log.length;
    const ways = { qpdf: 'Built again with qpdf', tree: 'Pages collected one by one', pictures: 'Pages as pictures' };
    const pages = (n: number) => (n === 1 ? '1 page' : `${n} pages`);
    const cut = shots.length < total;
    const drawn = cut ? `${shots.length} of them were drawn and compared, the rest was skipped.` : '';
    let head: HTMLElement;
    if (healthy) head = notice(cut ? `No damage found in the structure. The file has ${pages(best.pages)}. ${drawn}` : 'No damage found. The structure is complete and every page can be drawn. If another program refuses it, the clean copy below may help.', 'success');
    else if (perfect && best.way !== 'pictures') head = notice(cut ? `Repaired. All ${pages(best.pages)} are there. ${drawn}` : says ? (best.pages === 1 ? 'Repaired. The page is there and can be drawn.' : `Repaired. All ${best.pages} pages are there, and every one can be drawn.`) : `${pages(best.pages)} could be saved, and every one can be drawn. The file does not say how many it had.`, says || !wrong.length ? 'success' : 'warn');
    else if (perfect) head = notice(`${pages(best.pages)} could be saved, but only as pictures. The file itself is not repaired.`, 'warn');
    else {
      const list = [
        missing ? `Pages missing: ${missing} of ${says}. They are not in this file any more.` : '',
        gone ? `Pages that came out without any content: ${gone}` : '',
        part ? `Pages that lost a part, such as a picture, a font or some of the text: ${part}` : '',
        maybe ? `Pages that are empty now, where perhaps something was before: ${maybe}` : '',
        says ? '' : 'The file does not say how many pages it had. There may have been more.',
        differs ? `Pages that look different from before (see below): ${differs}` : '',
      ].filter(Boolean);
      head = notice([h('div', null, h('strong', null, 'Only a part could be saved. This file is not fully repaired.')), list.map((x) => h('div', null, x))], 'warn');
    }
    const name = `${baseName(f.name) || 'document'}-${healthy ? 'clean' : perfect && says && best.way !== 'pictures' ? 'repaired' : 'saved-part'}.pdf`;
    const only = checkbox('Show only pages with a problem', { onChange: () => fill() });
    const grid = h('div', { class: 'rp-pages' });
    const LABEL: Record<State, [string, 'ok' | 'bad' | 'warn' | '']> = { same: ['same as before', 'ok'], back: ['readable again', 'ok'], differs: ['looks different', 'warn'], part: ['a part is lost', 'warn'], gone: ['content is lost', 'bad'], blank: ['empty page', ''], maybe: ['empty now', 'warn'] };
    const pic = (c: HTMLCanvasElement | null) => c ?? h('div', { class: 'rp-none' }, 'nothing to see');
    function fill() {
      const list = shots.filter((s) => (only.input.checked ? s.state !== 'same' && s.state !== 'back' : true) && (s.after || s.before || s.state === 'gone'));
      setChildren(
        grid,
        list.map((s) => h('div', { class: 'rp-page' }, h('div', null, h('span', null, `Page ${s.no}`), badge(LABEL[s.state][0], LABEL[s.state][1])), h('div', { class: 'rp-two' }, h('div', null, 'Before', pic(s.before)), h('div', null, 'After', pic(s.after))))),
        missing && !only.input.checked ? Array.from({ length: Math.min(missing, 6) }, (_, i) => h('div', { class: 'rp-page' }, h('div', null, h('span', null, i === 5 && missing > 6 ? `${missing - 5} more pages` : 'Page'), badge('missing', 'bad')))) : null,
        list.length ? null : h('div', { class: 'tk-hint' }, 'No page with a problem.'),
      );
    }
    fill();
    setChildren(
      status,
      head,
      statGrid([
        { label: 'Pages saved', value: missing || gone ? `${best.pages - gone} of ${Math.max(says, best.pages)}` : best.pages },
        { label: 'Pages without loss', value: cut ? 'not all checked' : Math.max(0, whole) },
        { label: 'What worked', value: ways[best.way] },
        { label: 'File size', value: formatBytes(best.bytes.length), hint: `Before: ${formatBytes(f.size)}` },
      ]),
      h('div', { class: 'rp-go' }, button(healthy ? 'Download a clean copy' : perfect && says && best.way !== 'pictures' ? 'Download the repaired PDF' : 'Download what could be saved', { variant: 'primary', size: 'lg', icon: 'download', onClick: () => downloadBlob(new Blob([best.bytes as BlobPart], { type: 'application/pdf' }), name) })),
      wrongPanel(wrong, steps),
      panel({ title: 'Page by page', actions: [only] }, h('p', { class: 'tk-hint', style: 'margin:0 0 10px' }, readable ? '"Before" is what a very tolerant reader still shows of your file. Other programs may have shown nothing.' : 'Before the repair no page of this file could be opened.', shots.length > SHOW ? ` Shown are the first ${SHOW} pages and all pages with a problem.` : '', blank ? ' Empty pages were empty before too.' : ''), grid),
      log.length ? logPanel(log) : null,
      h('p', { class: 'tk-hint', style: 'margin:0' }, 'Keep the damaged file until you have looked through the new one. A fault inside a picture or in a single line can not always be found by the tool.'),
    );
  }

  const drop = dropzone({
    ctx,
    label: 'Choose a damaged PDF',
    hint: 'It is checked and repaired on your device. Your file itself is not changed.',
    onFiles: ([f]) => {
      drop.classList.add('compact');
      void run(f);
    },
  });
  root.append(stack(drop, progress, status));
  return () => {
    job?.abort();
    worker?.terminate();
  };
};
export default mount;
