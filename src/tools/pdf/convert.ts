/** Text, Markdown, HTML and Word (.docx) to PDF. */
import type { ToolMount, ToolContext } from '../types';
import { h, stack, panel, button, setChildren, textarea, select, segmented, checkbox, busy, debounce, notice, dropzone, readText, baseName, formatBytes, toast, type Child } from '../../lib/ui';
import { typeset, htmlToBlocks, printHtml, docCss, type Block, type TypesetOptions } from './_typeset';
import { needsShaping } from './_textpic';
import { openPdfjs, renderPage } from './_pdfjs';
import { resultPanel, showError, group, injectCss, plural } from './_ui';

const CSS = `
.pdfx-conv{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;align-items:start}
@media (max-width:900px){.pdfx-conv{grid-template-columns:minmax(0,1fr)}}
.pdfx-conv .tk-textarea{min-height:420px}
.pdfx-conv iframe{width:100%;height:520px;border:1px solid var(--border);border-radius:10px;background:#fff}
.pdfx-conv .pdfx-pdfprev{display:flex;flex-direction:column;align-items:center;gap:8px;background:var(--surface-2);border:1.5px solid transparent;border-radius:10px;padding:12px;min-height:300px}
.pdfx-conv .pdfx-pdfprev canvas{max-width:100%;height:auto;box-shadow:0 2px 12px rgba(0,0,0,.16)}
`;

interface PageOpts {
  el: HTMLElement;
  get(): TypesetOptions;
}
function pageOptions(onChange: () => void, o: { family?: boolean; spacing?: boolean; defaults?: Partial<TypesetOptions> } = {}): PageOpts {
  const d = { page: 'A4', marginMm: 20, fontSize: 11, family: 'sans', pageNumbers: true, ...o.defaults };
  const size = select(['A4', 'Letter', 'Legal', 'A5', 'A3'], { value: d.page, onChange });
  const orient = segmented([{ value: 'p', label: 'Portrait' }, { value: 'l', label: 'Landscape' }], { value: d.landscape ? 'l' : 'p', onChange });
  const margin = select(['10', '15', '20', '25', '30'].map((v) => ({ value: v, label: `${v} mm` })), { value: String(d.marginMm), onChange });
  const fsize = select(['9', '10', '11', '12', '13', '14', '16', '18'].map((v) => ({ value: v, label: `${v} pt` })), { value: String(d.fontSize), onChange });
  const fam = select([{ value: 'sans', label: 'Sans-serif' }, { value: 'serif', label: 'Serif' }, { value: 'mono', label: 'Monospace' }], { value: d.family as string, onChange });
  const spacing = select([{ value: '1.2', label: 'Tight' }, { value: '1.45', label: 'Normal' }, { value: '1.75', label: 'Wide' }, { value: '2.2', label: 'Double' }], { value: '1.45', onChange });
  const nums = checkbox('Page numbers', { checked: d.pageNumbers, onChange });
  const el = h(
    'div',
    { class: 'tk-options' },
    group('Page size', size),
    group('Orientation', orient),
    group('Margins', margin),
    group('Font size', fsize),
    o.spacing ? group('Line spacing', spacing) : null,
    o.family === false ? null : group('Font', fam),
    h('div', { class: 'tk-field is-check' }, nums),
  );
  return {
    el,
    get: () => ({ page: size.value, landscape: orient.value === 'l', marginMm: Number(margin.value), fontSize: Number(fsize.value), lineHeight: Number(spacing.value), family: fam.value as any, pageNumbers: nums.input.checked }),
  };
}

/** Render page 1 of a generated PDF blob into a preview box. */
async function previewPdf(box: HTMLElement, blob: Blob) {
  const js = await openPdfjs(new Uint8Array(await blob.arrayBuffer()));
  const page = await js.getPage(1);
  const c = await renderPage(page, { width: 700 });
  setChildren(box, c, h('span', { class: 'tk-hint' }, `${plural(js.numPages, 'page')} · ${formatBytes(blob.size)}`));
  js.loadingTask.destroy();
}

function fileInput(accept: string, onFile: (f: File) => void) {
  const fi = h('input', { type: 'file', accept, style: 'display:none' });
  fi.addEventListener('change', () => {
    const f = fi.files?.[0];
    fi.value = '';
    if (f) onFile(f);
  });
  return { fi, open: () => fi.click() };
}

/** Hindi and other joined scripts go into the PDF as pictures: say so. */
const pictureNote = (text: string) => (needsShaping(text) ? ' Hindi and other joined scripts are placed as sharp pictures: they print well but cannot be searched or copied.' : '');

// ---------------------------------------------------------------------------
// Text to PDF
// ---------------------------------------------------------------------------
const SAMPLE_TEXT = `Meeting notes – Project kickoff

Attendees: Asha, Ben, Carlos, Dana

1. Goals for this quarter
   - Ship the new onboarding flow
   - Reduce support tickets by 20%

2. Next steps
   Everyone reviews the plan by Friday. Questions go to the shared channel.

Long lines are wrapped automatically to fit the page width, and new pages are added when needed.`;

function textToBlocks(text: string, mono: boolean): Block[] {
  if (mono) return [{ t: 'code', text }];
  return text
    .replace(/\r\n?/g, '\n')
    .split(/\n{2,}/)
    .map((para) => ({ t: 'p' as const, runs: [{ text: para }] }));
}

const textToPdf: ToolMount = (root, ctx) => {
  injectCss('pdfx-conv-css', CSS);
  const ta = textarea({ rows: 18, placeholder: 'Type or paste your text here, or open a .txt file', value: SAMPLE_TEXT });
  const prev = h('div', { class: 'pdfx-pdfprev' });
  const out = h('div', { class: 'tk-col' });
  const keepLayout = checkbox('Keep exact spacing (monospace, no reflow)', { onChange: () => update() });
  const opts = pageOptions(() => update(), { spacing: true });
  let fileName = 'text';
  const file = fileInput('.txt,.text,.log,.csv,.md,text/*', async (f) => {
    ta.value = await readText(f);
    fileName = baseName(f.name);
    update();
  });
  if (ctx.handoff.length)
    readText(ctx.handoff.splice(0)[0]).then((t) => {
      ta.value = t;
      update();
    });
  const build = () => {
    const o = opts.get();
    const mono = keepLayout.input.checked || o.family === 'mono';
    return typeset(textToBlocks(ta.value || ' ', mono), { ...o, family: mono ? 'mono' : o.family, title: fileName });
  };
  let seq = 0;
  const update = debounce(async () => {
    const my = ++seq;
    try {
      const blob = await build();
      if (my === seq) await previewPdf(prev, blob);
    } catch (e) {
      if (my === seq) showError(prev, e);
    }
  }, 400);
  ta.addEventListener('input', update);
  const dl = button('Create PDF', {
    variant: 'primary',
    size: 'lg',
    icon: 'download',
    onClick: () =>
      busy(dl, async () => {
        try {
          if (!ta.value.trim()) throw new Error('Type or paste some text first.');
          const blob = await build();
          setChildren(out, resultPanel({ files: [{ name: `${fileName}.pdf`, blob }], message: `PDF created.${pictureNote(ta.value)}` }));
        } catch (e) {
          showError(out, e);
        }
      }),
  });
  root.append(
    stack(
      panel('Page setup', opts.el, h('div', { style: 'margin-top:8px' }, keepLayout)),
      h(
        'div',
        { class: 'pdfx-conv' },
        panel({ title: 'Text', actions: [file.fi, button('Open file', { size: 'sm', variant: 'ghost', icon: 'folder-open', onClick: file.open }), button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Clear', onClick: () => ((ta.value = ''), update()) })] }, ta),
        panel('Preview (page 1)', prev),
      ),
      h('div', { class: 'tk-row' }, dl, h('span', { class: 'tk-hint' }, 'Text stays selectable and searchable in the PDF, except Hindi and other joined scripts, which are placed as pictures.')),
      out,
    ),
  );
  update();
};

// ---------------------------------------------------------------------------
// Shared HTML document converter (Markdown, HTML, Word)
// ---------------------------------------------------------------------------
async function sanitize(html: string, o: { keepStyles?: boolean } = {}) {
  const { default: DOMPurify } = await import('dompurify');
  return DOMPurify.sanitize(html, {
    WHOLE_DOCUMENT: false,
    // Keeps a <style> block from the <head> or the very start; the page title is not page text.
    FORCE_BODY: true,
    ADD_FORBID_CONTENTS: ['title'],
    ADD_TAGS: o.keepStyles ? ['style'] : [],
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'link', 'meta', 'base', 'title'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick'],
    ALLOW_DATA_ATTR: false,
  }) as string;
}

function wrapDoc(bodyHtml: string, css: string, title: string) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title.replace(/[<>&]/g, '')}</title><style>${css}</style></head><body>${bodyHtml}</body></html>`;
}

interface DocToolConfig {
  intro?: Child;
  /** Returns sanitized body HTML (and an optional file name). */
  source(api: { update: () => void; ctx: ToolContext }): { el: HTMLElement; html(): Promise<string>; name(): string; ready(): boolean; keepStyles?: boolean };
  /** Allow the image-based "exact look" export (HTML). */
  exact?: boolean;
}

function docTool(cfg: DocToolConfig): ToolMount {
  return (root, ctx) => {
    injectCss('pdfx-conv-css', CSS);
    const frame = h('iframe', { sandbox: 'allow-same-origin', title: 'Preview' }) as HTMLIFrameElement;
    const out = h('div', { class: 'tk-col' });
    const opts = pageOptions(() => update());
    let lastHtml = '';
    const src = cfg.source({ update: () => update(), ctx });
    const css = () => {
      const o = opts.get();
      return docCss({ family: o.family, size: o.fontSize, margin: o.marginMm, page: o.page, landscape: o.landscape });
    };
    const update = debounce(async () => {
      if (!src.ready()) return;
      try {
        lastHtml = await src.html();
        frame.srcdoc = wrapDoc(lastHtml, css(), src.name());
      } catch (e: any) {
        frame.srcdoc = `<p style="color:#b91c1c;font-family:sans-serif">${String(e?.message ?? e).replace(/[<>&]/g, '')}</p>`;
      }
    }, 300);
    const pdfBtn = button('Download PDF', {
      variant: 'primary',
      size: 'lg',
      icon: 'download',
      onClick: () =>
        busy(pdfBtn, async () => {
          setChildren(out);
          try {
            if (!src.ready()) throw new Error('Add some content first.');
            lastHtml = await src.html();
            const holder = document.createElement('div');
            holder.innerHTML = lastHtml;
            const blocks = await htmlToBlocks(holder);
            if (!blocks.length) throw new Error('There is no content to convert.');
            const blob = await typeset(blocks, { ...opts.get(), title: src.name() });
            const prev = h('div', { class: 'pdfx-pdfprev', style: 'min-height:0' });
            setChildren(out, resultPanel({ files: [{ name: `${src.name()}.pdf`, blob }], message: `PDF created with selectable text.${pictureNote(holder.textContent ?? '')}`, extra: h('details', null, h('summary', { class: 'tk-hint', style: 'cursor:pointer' }, 'Preview first page'), prev) }));
            previewPdf(prev, blob).catch(() => {});
          } catch (e) {
            showError(out, e);
          }
        }, 'Creating PDF…'),
    });
    const printBtn = button('Print / Save as PDF', {
      icon: 'printer',
      title: "Uses your browser's print dialog: best for complex layouts and every language",
      onClick: async () => {
        if (!src.ready()) return toast('Add some content first', 'error');
        lastHtml = await src.html();
        printHtml(wrapDoc(lastHtml, css(), src.name()), src.name());
      },
    });
    const exactBtn = cfg.exact
      ? button('Exact look (image PDF)', {
          icon: 'image',
          title: 'Captures the preview pixel-for-pixel; text becomes an image',
          onClick: () =>
            busy(exactBtn!, async () => {
              setChildren(out);
              try {
                const blob = await snapshotPdf(frame, opts.get());
                setChildren(out, resultPanel({ files: [{ name: `${src.name()}.pdf`, blob }], message: 'PDF created from a snapshot of the preview (text is not selectable).' }));
              } catch (e) {
                showError(out, e);
              }
            }, 'Capturing…'),
        })
      : null;
    root.append(
      stack(
        cfg.intro ?? null,
        panel('Page setup', opts.el),
        h('div', { class: 'pdfx-conv' }, src.el, panel('Preview', frame)),
        h('div', { class: 'tk-row' }, pdfBtn, printBtn, exactBtn),
        h('div', { class: 'tk-hint' }, '"Download PDF" builds a clean document with selectable text. "Print / Save as PDF" opens your browser’s print dialog (choose "Save as PDF") and keeps the exact web layout and fonts.'),
        out,
      ),
    );
    update();
  };
}

/** Render the iframe document with html2canvas and slice it into pages. */
async function snapshotPdf(frame: HTMLIFrameElement, o: TypesetOptions): Promise<Blob> {
  const { default: html2canvas } = await import('html2canvas');
  const { jsPDF } = await import('jspdf');
  const { PAPER, mmToPt } = await import('./_ui');
  let [W, H] = PAPER[o.page ?? 'A4'];
  if (o.landscape) [W, H] = [H, W];
  const M = mmToPt(o.marginMm ?? 20);
  const doc = frame.contentDocument;
  if (!doc?.body) throw new Error('Nothing to capture yet.');
  const cssWidth = Math.round(((W - 2 * M) / 72) * 96);
  const prevW = frame.style.width;
  frame.style.width = `${cssWidth + 30}px`;
  await new Promise((r) => setTimeout(r, 150));
  const canvas = await html2canvas(doc.body, { scale: 2, backgroundColor: '#ffffff', useCORS: false, windowWidth: cssWidth + 30 });
  frame.style.width = prevW;
  const pdf = new jsPDF({ unit: 'pt', format: [W, H], orientation: o.landscape ? 'landscape' : 'portrait' });
  const pxPerPt = canvas.width / (W - 2 * M);
  const sliceH = Math.floor((H - 2 * M) * pxPerPt);
  for (let y = 0, page = 0; y < canvas.height; y += sliceH, page++) {
    const c = document.createElement('canvas');
    c.width = canvas.width;
    c.height = Math.min(sliceH, canvas.height - y);
    c.getContext('2d')!.drawImage(canvas, 0, y, c.width, c.height, 0, 0, c.width, c.height);
    if (page) pdf.addPage([W, H], o.landscape ? 'landscape' : 'portrait');
    pdf.addImage(c.toDataURL('image/jpeg', 0.92), 'JPEG', M, M, W - 2 * M, c.height / pxPerPt);
  }
  return pdf.output('blob');
}

// ---------------------------------------------------------------------------
const SAMPLE_MD = `# Project report

This document was written in **Markdown** and converted to PDF *in your browser*.

## Highlights

- Fast, private conversion
- Headings, lists, \`inline code\` and [links](https://example.com)
- Tables and quotes

> Good documentation is a love letter to your future self.

| Feature | Status |
|---|---|
| Headings | Done |
| Tables | Done |

\`\`\`js
function hello(name) {
  return 'Hello ' + name;
}
\`\`\`
`;

const markdownToPdf = docTool({
  source: ({ update, ctx }) => {
    const ta = textarea({ rows: 22, mono: true, value: SAMPLE_MD, placeholder: 'Write Markdown here…' });
    ta.addEventListener('input', update);
    let name = 'document';
    const file = fileInput('.md,.markdown,.txt,text/*', async (f) => {
      ta.value = await readText(f);
      name = baseName(f.name);
      update();
    });
    if (ctx.handoff.length)
      readText(ctx.handoff.splice(0)[0]).then((t) => {
        ta.value = t;
        update();
      });
    return {
      el: panel({ title: 'Markdown', actions: [file.fi, button('Open file', { size: 'sm', variant: 'ghost', icon: 'folder-open', onClick: file.open })] }, ta),
      html: async () => {
        const { marked } = await import('marked');
        return sanitize(await marked.parse(ta.value, { gfm: true, breaks: false }));
      },
      name: () => name,
      ready: () => !!ta.value.trim(),
    };
  },
});

// ---------------------------------------------------------------------------
const SAMPLE_HTML = `<h1>Invoice #1042</h1>
<p>Thank you for your order. <strong>Payment is due within 14 days.</strong></p>
<table>
  <thead><tr><th>Item</th><th>Qty</th><th>Price</th></tr></thead>
  <tbody>
    <tr><td>Design work</td><td>10 h</td><td>$600</td></tr>
    <tr><td>Hosting</td><td>1 year</td><td>$120</td></tr>
  </tbody>
</table>
<p style="text-align:right">Total: <b>$720</b></p>`;

const htmlToPdf = docTool({
  exact: true,
  intro: notice('Scripts are removed and the HTML is shown in a sandbox. Images and fonts linked from the web are loaded from their own server for the preview and for printing. "Download PDF" and "Exact look" leave them out.', 'info'),
  source: ({ update, ctx }) => {
    const ta = textarea({ rows: 22, mono: true, value: SAMPLE_HTML, placeholder: 'Paste HTML here…' });
    ta.addEventListener('input', update);
    let name = 'page';
    const file = fileInput('.html,.htm,text/html', async (f) => {
      ta.value = await readText(f);
      name = baseName(f.name);
      update();
    });
    if (ctx.handoff.length)
      readText(ctx.handoff.splice(0)[0]).then((t) => {
        ta.value = t;
        update();
      });
    return {
      el: panel({ title: 'HTML', actions: [file.fi, button('Open file', { size: 'sm', variant: 'ghost', icon: 'folder-open', onClick: file.open })] }, ta),
      html: () => sanitize(ta.value, { keepStyles: true }),
      name: () => name,
      ready: () => !!ta.value.trim(),
      keepStyles: true,
    };
  },
});

// ---------------------------------------------------------------------------
const docxToPdf = docTool({
  intro: notice('Text, headings, lists, tables, links and images are converted. Complex Word layouts (columns, text boxes, headers and footers, exact fonts) are approximated.', 'info'),
  source: ({ update, ctx }) => {
    let html = '';
    let name = 'document';
    const info = h('div', { class: 'tk-hint' });
    const warn = h('div');
    const box = h('div', { class: 'tk-col' });
    const drop = dropzone({
      accept: '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ctx,
      label: 'Drop a Word document (.docx)',
      hint: 'Old .doc files are not supported: save them as .docx first',
      onFiles: async (f) => {
        try {
          info.textContent = 'Reading document…';
          const mammoth: any = await import('mammoth');
          const m = mammoth.default ?? mammoth;
          const res = await m.convertToHtml({ arrayBuffer: await f[0].arrayBuffer() });
          html = await sanitize(res.value);
          name = baseName(f[0].name);
          info.textContent = `${f[0].name} · ${formatBytes(f[0].size)}`;
          const warnings = (res.messages ?? []).filter((x: any) => x.type === 'warning');
          setChildren(warn, warnings.length ? notice(`${plural(warnings.length, 'element')} could not be converted exactly (for example unusual styles).`, 'warn') : null);
          drop.classList.add('compact');
          update();
        } catch (e: any) {
          info.textContent = '';
          setChildren(warn, notice(/zip|central directory|corrupt/i.test(e?.message ?? '') ? 'This file is not a valid .docx document.' : e?.message ?? String(e), 'error'));
        }
      },
    });
    setChildren(box, drop, info, warn);
    return { el: panel({ title: 'Word document' }, box), html: async () => html, name: () => name, ready: () => !!html };
  },
});

export default {
  'text-to-pdf': textToPdf,
  'markdown-to-pdf': markdownToPdf,
  'html-to-pdf': htmlToPdf,
  'docx-to-pdf': docxToPdf,
};

