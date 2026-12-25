/** PDF Editor, Sign PDF, PDF Annotator, Redact PDF and PDF Studio (all built on _editor.ts). */
import { h, notice, input, button, checkbox, select, toast, segmented, range } from '../../lib/ui';
import { pdfEditor, type EditorApi } from './_editor';
import { PL, type PDFDocument } from './_doc';
import { collectGarbage, drawUpright, plainText } from './_build';
import { forgetPages } from './_whole';
import { embedFont } from './_stamp';
import { charSpan } from './_pdfjs';
import { plural } from './_ui';

// ---------------------------------------------------------------------------
const editor = pdfEditor({
  tools: ['text', 'image', 'signature', 'rect', 'ellipse', 'line', 'arrow', 'ink', 'highlight', 'whiteout', 'note', 'date', 'check', 'cross'],
  pageOps: true,
  exportLabel: 'Save PDF',
  suffix: '-edited',
  snapText: true,
  dropLabel: 'Drop a PDF to edit or click to choose',
});

// ---------------------------------------------------------------------------
const sign = pdfEditor({
  tools: ['signature', 'initials', 'date', 'text', 'check', 'cross'],
  defaultTool: 'signature',
  exportLabel: 'Save signed PDF',
  suffix: '-signed',
  dropLabel: 'Drop the PDF you need to sign',
  intro: notice('Create your signature (draw, type or upload), then click on the page to place it. Drag to move and use the corners to resize. Nothing leaves your device.', 'info'),
});

// ---------------------------------------------------------------------------
const annotate = pdfEditor({
  tools: ['highlight', 'underline', 'strike', 'ink', 'note', 'text', 'rect', 'arrow'],
  defaultTool: 'highlight',
  exportLabel: 'Save annotated PDF',
  suffix: '-annotated',
  snapText: true,
  dropLabel: 'Drop a PDF to annotate',
});

// ---------------------------------------------------------------------------
const redact = (() => {
  let dpi = 200;
  let png = false;
  let scrub = true;
  return pdfEditor({
    tools: ['redact'],
    defaultTool: 'redact',
    exportLabel: 'Apply redactions & save',
    suffix: '-redacted',
    dropLabel: 'Drop a PDF to redact',
    intro: notice('Draw black boxes over sensitive content, or search for text to mark it automatically. When you save, every page with a box is rebuilt as an image with the boxes burned in, so the hidden text is permanently removed.', 'warn'),
    extraPanel: (ed) => {
      const q = input({ placeholder: 'Text to find, e.g. a name or account number', attrs: { 'aria-label': 'Text to redact' } });
      const caseBox = checkbox('Match case');
      const status = h('span', { class: 'tk-hint' });
      const run = async (re: RegExp, label: string) => {
        let count = 0;
        for (let pi = 0; pi < ed.pages.length; pi++) {
          const p = ed.pages[pi];
          if (p.index === null) continue;
          const page = await ed.src.page(p.index);
          const tc = await page.getTextContent();
          const vp = page.getViewport({ scale: 1, rotation: (page.rotate + p.rotation) % 360 });
          for (const it of tc.items as any[]) {
            const str: string = it.str ?? '';
            if (!str) continue;
            re.lastIndex = 0;
            let m: RegExpExecArray | null;
            while ((m = re.exec(str))) {
              if (!m[0]) {
                re.lastIndex++;
                continue;
              }
              // Position inside the item in text space, then transform to the viewport.
              const fs = Math.hypot(it.transform[2], it.transform[3]) || it.height || 10;
              const span = charSpan(str, m.index, m.index + m[0].length, tc.styles?.[it.fontName]?.fontFamily);
              // generous padding so nothing of the glyphs survives
              const a = span[0] * it.width - fs * 0.15;
              const b = span[1] * it.width + fs * 0.15;
              const corners = [
                [a, -fs * 0.25],
                [b, -fs * 0.25],
                [a, fs * 0.95],
                [b, fs * 0.95],
              ].map(([x, y]) => {
                // unit text direction in user space
                const ux = it.transform[0] / (Math.hypot(it.transform[0], it.transform[1]) || 1);
                const uy = it.transform[1] / (Math.hypot(it.transform[0], it.transform[1]) || 1);
                const px = it.transform[4] + x * ux - y * uy;
                const py = it.transform[5] + x * uy + y * ux;
                const m2 = vp.transform;
                return [px * m2[0] + py * m2[2] + m2[4], px * m2[1] + py * m2[3] + m2[5]];
              });
              const xs = corners.map((c) => c[0]);
              const ys = corners.map((c) => c[1]);
              const x0 = Math.min(...xs) - 1;
              const y0 = Math.min(...ys) - 1;
              ed.addObj(pi, { type: 'redact', x: x0, y: y0, w: Math.max(...xs) - x0 + 1, h: Math.max(...ys) - y0 + 1 });
              count++;
            }
          }
          // Answers typed into a form are not part of the page text: cover the whole box.
          for (const a of (await page.getAnnotations()) as any[]) {
            const said = [a.fieldValue, a.contentsObj?.str, ...(a.textContent ?? [])].flat().filter((x) => typeof x === 'string').join('\n');
            re.lastIndex = 0;
            if (!said || a.hidden || !re.test(said)) continue;
            const [m0, m1, m2, m3, m4, m5] = vp.transform;
            const [xa, ya, xb, yb] = [0, 2].flatMap((k) => [a.rect[k] * m0 + a.rect[k + 1] * m2 + m4, a.rect[k] * m1 + a.rect[k + 1] * m3 + m5]);
            ed.addObj(pi, { type: 'redact', x: Math.min(xa, xb) - 1, y: Math.min(ya, yb) - 1, w: Math.abs(xa - xb) + 2, h: Math.abs(ya - yb) + 2 });
            count++;
          }
        }
        ed.commit();
        ed.refresh();
        status.textContent = count ? `Marked ${plural(count, 'match')} for ${label}. Review the boxes before saving.` : `No matches for ${label}.`;
      };
      const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return h(
        'section',
        { class: 'tk-panel' },
        h('div', { class: 'tk-panel-title' }, h('span', null, 'Find and redact')),
        h(
          'div',
          { class: 'tk-col' },
          h(
            'div',
            { class: 'tk-row', style: 'flex-wrap:nowrap' },
            q,
            button('Mark matches', {
              icon: 'search',
              onClick: () => {
                const t = q.value.trim();
                if (!t) return toast('Type the text to find', 'error');
                run(new RegExp(esc(t), caseBox.input.checked ? 'g' : 'gi'), `"${t}"`);
              },
            }),
          ),
          h(
            'div',
            { class: 'tk-row' },
            caseBox,
            h('span', { class: 'tk-hint' }, 'Quick:'),
            button('Email addresses', { size: 'sm', variant: 'ghost', onClick: () => run(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, 'email addresses') }),
            button('Phone numbers', { size: 'sm', variant: 'ghost', onClick: () => run(/\+?\d[\d\s().-]{7,}\d/g, 'phone numbers') }),
            button('Long numbers (IDs, accounts)', { size: 'sm', variant: 'ghost', onClick: () => run(/\b\d[\d -]{5,}\d\b/g, 'long numbers') }),
          ),
          status,
          h(
            'div',
            { class: 'tk-row' },
            h('span', { class: 'tk-hint' }, 'Output quality'),
            segmented(
              [
                { value: '150', label: '150 DPI' },
                { value: '200', label: '200 DPI' },
                { value: '300', label: '300 DPI' },
              ],
              { value: '200', onChange: (v) => (dpi = Number(v)) },
            ),
            checkbox('Lossless images (larger file)', { onChange: (v) => (png = v) }),
            checkbox('Also remove document metadata', { checked: true, onChange: (v) => (scrub = v) }),
          ),
        ),
      );
    },
    exportDoc: async (ed) => {
      const doc = await ed.src.lib();
      const targets = ed.pages.map((p, i) => (p.objs.some((o) => o.type === 'redact') ? i : -1)).filter((i) => i >= 0);
      if (!targets.length) throw new Error('Draw at least one redaction box first.');
      const original = doc.getPages();
      // Answers, bookmarks and tags of a redacted page would still tell what was on it.
      const dead = forgetPages(doc, targets.map((i) => original[ed.pages[i].index!]));
      for (const i of targets) {
        const ep = ed.pages[i];
        const c = await ed.src.render(ep.index!, { scale: dpi / 72, annotations: true, intent: 'print', rotation: ep.rotation });
        const g = c.getContext('2d')!;
        g.fillStyle = '#000';
        const sx = c.width / ep.w;
        const sy = c.height / ep.h;
        for (const o of ep.objs) if (o.type === 'redact') g.fillRect(Math.floor(o.x * sx), Math.floor(o.y * sy), Math.ceil(o.w * sx) + 1, Math.ceil(o.h * sy) + 1);
        const blob = await new Promise<Blob | null>((r) => c.toBlob(r, png ? 'image/png' : 'image/jpeg', png ? undefined : 0.9));
        c.width = c.height = 0;
        if (!blob) throw new Error('Could not render the page. Try a lower resolution.');
        const bytes = new Uint8Array(await blob.arrayBuffer());
        const img = png ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
        const pageIndex = doc.getPages().indexOf(original[ep.index!]);
        const np = doc.insertPage(pageIndex, [ep.w, ep.h]);
        np.drawImage(img, { x: 0, y: 0, width: ep.w, height: ep.h });
        doc.removePage(pageIndex + 1);
      }
      if (scrub) {
        delete (doc.context.trailerInfo as any).Info;
        doc.catalog.delete(PL.PDFName.of('Metadata'));
      }
      collectGarbage(doc, dead);
      return doc;
    },
  });
})();

// ---------------------------------------------------------------------------
const studio = (() => {
  const state = { wm: false, wmText: 'DRAFT', wmOpacity: 0.15, numbers: false, numFmt: 'Page {n} of {total}' };
  return pdfEditor({
    tools: ['text', 'image', 'signature', 'initials', 'date', 'rect', 'ellipse', 'arrow', 'ink', 'highlight', 'underline', 'strike', 'whiteout', 'note', 'check'],
    pageOps: true,
    exportLabel: 'Export PDF',
    suffix: '-studio',
    snapText: true,
    dropLabel: 'Drop a PDF to open it in the studio',
    extraPanel: () => {
      const wmText = input({ value: state.wmText, attrs: { 'aria-label': 'Watermark text', style: 'max-width:200px' }, onInput: (v) => (state.wmText = v) });
      const wmOp = range({ min: 5, max: 60, value: 15, onInput: (v) => (state.wmOpacity = v / 100) });
      wmOp.style.width = '100px';
      const fmt = select(['Page {n} of {total}', '{n}', '{n} / {total}', 'Page {n}'], { value: state.numFmt, onChange: (v) => (state.numFmt = v), attrs: { 'aria-label': 'Page number format', style: 'width:auto;height:32px' } });
      const body = h(
        'div',
        { class: 'tk-row', style: 'gap:16px' },
        h('div', { class: 'tk-row' }, checkbox('Watermark', { onChange: (v) => (state.wm = v) }), wmText, h('span', { class: 'tk-hint' }, 'opacity'), wmOp),
        h('div', { class: 'tk-row' }, checkbox('Page numbers', { onChange: (v) => (state.numbers = v) }), fmt),
      );
      return h('section', { class: 'tk-panel' }, h('div', { class: 'tk-panel-title' }, h('span', null, 'Applied on export')), body, h('div', { class: 'tk-hint', style: 'margin-top:8px' }, 'Organise pages in the sidebar, annotate and sign on the pages, then export once.'));
    },
    postProcess: async (doc: PDFDocument, _ed: EditorApi) => {
      if (!state.wm && !state.numbers) return;
      const font = await embedFont(doc, 'Helvetica-Bold');
      const reg = await doc.embedFont(PL.StandardFonts.Helvetica);
      const pages = doc.getPages();
      pages.forEach((p, i) => {
        drawUpright(p, ({ width: W, height: H }) => {
          if (state.wm && state.wmText.trim()) {
            const t = plainText(state.wmText.trim());
            const size = Math.min(140, (W * 0.6) / Math.max(1, font.widthOfTextAtSize(t, 1)));
            const tw = font.widthOfTextAtSize(t, size);
            const ang = Math.atan2(H, W);
            const cx = W / 2 - (tw / 2) * Math.cos(ang) + (size * 0.35) * Math.sin(ang);
            const cy = H / 2 - (tw / 2) * Math.sin(ang) - (size * 0.35) * Math.cos(ang);
            font.draw(p, t, { x: cx, y: cy, size, color: '#808080', opacity: state.wmOpacity, rotate: (ang * 180) / Math.PI });
          }
          if (state.numbers) {
            const t = state.numFmt.replace('{n}', String(i + 1)).replace('{total}', String(pages.length));
            const tw = reg.widthOfTextAtSize(t, 10);
            p.drawText(t, { x: (W - tw) / 2, y: 22, size: 10, font: reg, color: PL.rgb(0.25, 0.25, 0.25) });
          }
        });
      });
    },
  });
})();

export default {
  'pdf-editor': editor,
  'pdf-sign': sign,
  'pdf-annotate': annotate,
  'pdf-redact': redact,
  'pdf-studio': studio,
};

