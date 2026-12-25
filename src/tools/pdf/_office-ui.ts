/** Parts of the page that PDF to Word and PDF to Excel share. */
import { button, dropzone, h, notice, progressBar, setChildren, type Child } from '../../lib/ui';
import type { ToolContext } from '../types';
import { PdfSource } from './_doc';
import { fileChip, formatPages, injectCss, PDF_ACCEPT, plural, showError } from './_ui';

injectCss(
  'pdfof-css',
  `
.pdfof-note a{font-weight:600;color:var(--ink);text-decoration:underline;text-underline-offset:3px}
@media(max-width:700px){.tk .tk-btn{min-height:44px}.pdfof-note a{display:inline-flex;align-items:center;min-height:44px}}
.tk>.tk-col:empty{display:none}
.pdfof-prog{display:flex;align-items:center;gap:12px}
.pdfof-prog>.tk-col{flex:1;gap:6px}
`,
);

const HINDI = () => location.pathname.startsWith('/hi/');
/** Link to another tool, in the language of this page. */
export const toolLink = (slug: string, text: string) => h('a', { href: `${HINDI() ? '/hi' : ''}/tools/${slug}/` }, text);

export const note = (kind: 'info' | 'warn', ...parts: Child[]) => {
  const n = notice(h('span', null, parts), kind);
  n.classList.add('pdfof-note');
  return n;
};

export function scanNotes(scans: number[], total: number, what: string): HTMLElement[] {
  if (!scans.length) return [];
  const which = formatPages(scans.map((p) => p - 1));
  return [
    note(
      'warn',
      h('span', null, scans.length === total ? 'This PDF is a scan: its pages are photos without text.' : scans.length === 1 ? `Page ${which} is a scan: a photo without text.` : `These pages are scans, photos without text: ${which}.`),
      ' ',
      h('span', null, what),
      ' ',
      toolLink('pdf-ocr', 'Read it with Scanned PDF to Text'),
    ),
  ];
}
export const oldFontNote = (fonts: string[]) =>
  note('warn', h('span', null, `This PDF uses an old Hindi font: ${fonts.join(', ')}.`), ' ', h('span', null, 'Its text is stored as Latin letters and looks like Hindi only with that font.'), ' ', toolLink('krutidev-to-unicode', 'Turn it into Unicode Hindi'));

/** A bar with a label and a Stop button. */
export function worker() {
  const bar = progressBar();
  const label = h('div', { class: 'tk-hint', role: 'status' });
  let abort: AbortController | null = null;
  const el = h('div', { class: 'pdfof-prog' }, h('div', { class: 'tk-col' }, bar, label), button('Stop', { icon: 'x', onClick: () => abort?.abort() }));
  el.hidden = true;
  return {
    el,
    stop: () => abort?.abort(),
    set(f: number | null, text: string) {
      bar.set(f);
      label.textContent = text;
    },
    /** Runs a job. A newer job or Stop ends the one before. */
    async run<T>(job: (signal: AbortSignal) => Promise<T>): Promise<T | null> {
      abort?.abort();
      const mine = (abort = new AbortController());
      el.hidden = false;
      bar.set(null);
      label.textContent = 'Working…';
      try {
        const r = await job(mine.signal);
        return mine.signal.aborted ? null : r;
      } catch (e) {
        if (mine.signal.aborted) return null;
        throw e;
      } finally {
        if (abort === mine) {
          el.hidden = true;
          abort = null;
        }
      }
    },
  };
}

/** Drop box that opens a PDF, asks for its password and shows its name. */
export function pdfInput(o: { ctx: ToolContext; label: string; hint: string; mayOpen?: () => boolean; onOpen: (src: PdfSource) => void }) {
  const status = h('div', { class: 'tk-col' });
  let src: PdfSource | null = null;
  let turn = 0;
  const open = async (file: File) => {
    if (o.mayOpen && !o.mayOpen()) return;
    const my = ++turn;
    setChildren(status, h('div', { class: 'tk-hint' }, `Opening ${file.name}…`));
    try {
      const next = await PdfSource.open(file);
      if (my !== turn) return next.destroy();
      src?.destroy();
      src = next;
      drop.classList.add('compact');
      setChildren(status, fileChip(next.name, plural(next.pageCount, 'page')));
      o.onOpen(next);
    } catch (e) {
      if (my !== turn) return;
      if (src) setChildren(status, fileChip(src.name, plural(src.pageCount, 'page')));
      const err = h('div');
      showError(err, e);
      status.append(err);
    }
  };
  const drop = dropzone({ accept: PDF_ACCEPT, ctx: o.ctx, label: o.label, hint: o.hint, onFiles: (f) => void open(f[0]) });
  o.ctx.signal.addEventListener('abort', () => src?.destroy());
  return { drop, status };
}
