/** Flatten PDF (forms + annotations) and Fill PDF Form. */
import type { ToolMount } from '../types';
import { fileTool } from '../../lib/factories';
import { h, stack, panel, dropzone, button, setChildren, input, textarea, select, notice, icon, busy, checkbox, formatBytes, type Child } from '../../lib/ui';
import { PdfSource, PL, saveLib, type PDFDocument } from './_doc';
import { collectGarbage, plainText, needsPicture, textPicture } from './_build';
import { hindiFont, picWidth } from './_textpic';
import { PDF_ACCEPT, resultPanel, outName, plural, showError, injectCss } from './_ui';

/** Draw annotation appearance streams into the page content and remove the annotations. */
function flattenAnnotations(doc: PDFDocument, keepLinks: boolean): number {
  let n = 0;
  const N = PL.PDFName.of;
  for (const page of doc.getPages()) {
    const annots = page.node.Annots();
    if (!annots) continue;
    const keep: PL.PDFObject[] = [];
    for (const ref of annots.asArray()) {
      const a = doc.context.lookup(ref);
      if (!(a instanceof PL.PDFDict)) continue;
      const sub = (a.get(N('Subtype')) as PL.PDFName | undefined)?.decodeText();
      if (sub === 'Link' && keepLinks) {
        keep.push(ref);
        continue;
      }
      if (sub === 'Popup' || sub === 'Link') continue;
      const flags = (a.get(N('F')) as PL.PDFNumber | undefined)?.asNumber() ?? 0;
      const hidden = (flags & 2) !== 0 || (flags & 32) !== 0;
      const ap = a.lookup(N('AP'));
      let stream = ap instanceof PL.PDFDict ? ap.get(N('N')) : undefined;
      const nObj = stream ? doc.context.lookup(stream) : undefined;
      if (nObj instanceof PL.PDFDict && !(nObj instanceof PL.PDFStream)) {
        // appearance sub-dictionary keyed by state (/AS)
        const as = a.get(N('AS'));
        stream = as instanceof PL.PDFName ? nObj.get(as) : undefined;
      }
      const s = stream ? doc.context.lookup(stream) : undefined;
      const rect = a.lookup(N('Rect'));
      if (hidden || !(s instanceof PL.PDFStream) || !(rect instanceof PL.PDFArray)) continue;
      const r = rect.asArray().map((v) => (doc.context.lookup(v) as PL.PDFNumber).asNumber());
      const [rx0, ry0, rx1, ry1] = [Math.min(r[0], r[2]), Math.min(r[1], r[3]), Math.max(r[0], r[2]), Math.max(r[1], r[3])];
      const bboxArr = s.dict.lookup(N('BBox'));
      const bb = bboxArr instanceof PL.PDFArray ? bboxArr.asArray().map((v) => (doc.context.lookup(v) as PL.PDFNumber).asNumber()) : [0, 0, rx1 - rx0, ry1 - ry0];
      const mArr = s.dict.lookup(N('Matrix'));
      const m = mArr instanceof PL.PDFArray ? mArr.asArray().map((v) => (doc.context.lookup(v) as PL.PDFNumber).asNumber()) : [1, 0, 0, 1, 0, 0];
      // transformed bbox
      const pts = [
        [bb[0], bb[1]],
        [bb[2], bb[1]],
        [bb[0], bb[3]],
        [bb[2], bb[3]],
      ].map(([x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]);
      const tx0 = Math.min(...pts.map((p) => p[0]));
      const ty0 = Math.min(...pts.map((p) => p[1]));
      const tx1 = Math.max(...pts.map((p) => p[0]));
      const ty1 = Math.max(...pts.map((p) => p[1]));
      const sx = tx1 - tx0 ? (rx1 - rx0) / (tx1 - tx0) : 1;
      const sy = ty1 - ty0 ? (ry1 - ry0) / (ty1 - ty0) : 1;
      // Make sure it is a Form XObject
      s.dict.set(N('Type'), N('XObject'));
      s.dict.set(N('Subtype'), N('Form'));
      const sRef = stream instanceof PL.PDFRef ? stream : doc.context.register(s);
      const name = page.node.newXObject('FlatAnnot', sRef);
      page.pushOperators(PL.pushGraphicsState(), PL.concatTransformationMatrix(sx, 0, 0, sy, rx0 - sx * tx0, ry0 - sy * ty0), PL.drawObject(name), PL.popGraphicsState());
      n++;
    }
    page.node.set(N('Annots'), doc.context.obj(keep));
  }
  return n;
}

const flatten = fileTool({
  accept: PDF_ACCEPT,
  multiple: true,
  label: 'Drop PDFs with forms or comments to flatten',
  runLabel: 'Flatten PDF',
  options: [
    { key: 'forms', label: 'Flatten form fields', type: 'checkbox', default: true },
    { key: 'annots', label: 'Flatten comments, stamps and drawings', type: 'checkbox', default: true },
    { key: 'links', label: 'Keep clickable links', type: 'checkbox', default: true },
  ],
  run: async (files, o, api) => {
    const outFiles: { name: string; blob: Blob }[] = [];
    const notes: string[] = [];
    for (let i = 0; i < files.length; i++) {
      api.progress(i / files.length, `Flattening ${files[i].name}…`);
      const src = await PdfSource.open(files[i]);
      const doc = await src.lib();
      let fields = 0;
      if (o.forms) {
        const form = doc.getForm();
        fields = form.getFields().length;
        if (form.hasXFA()) form.deleteXFA();
        if (fields) {
          await pictureFields(doc);
          try {
            form.flatten({ updateFieldAppearances: true });
          } catch {
            form.flatten({ updateFieldAppearances: false });
          }
        }
      }
      const annots = o.annots ? flattenAnnotations(doc, !!o.links) : 0;
      collectGarbage(doc);
      const blob = await saveLib(doc);
      outFiles.push({ name: outName(files[i].name, '-flattened'), blob });
      notes.push(`${files[i].name}: ${plural(fields, 'form field')}, ${plural(annots, 'annotation')} flattened`);
      src.destroy();
    }
    return { element: resultPanel({ files: outFiles, zipName: 'flattened-pdfs.zip', message: 'Done. Flattened items are now part of the page and can no longer be edited.', extra: h('div', { class: 'tk-hint' }, notes.join(' · ')) }) };
  },
});

// ---------------------------------------------------------------------------
/**
 * Values the form fonts cannot write (Hindi, the rupee sign) stay in the file as real text; only their look
 * in the box is a picture drawn by the browser.
 */
async function pictureFields(doc: PDFDocument) {
  const form = doc.getForm();
  for (const f of form.getFields()) {
    const isText = f instanceof PL.PDFTextField;
    if (!isText && !(f instanceof PL.PDFDropdown || f instanceof PL.PDFOptionList)) continue;
    const lines = plainText((isText ? f.getText() : f.getSelected().join('\n')) ?? '').split(/\r\n?|\n/);
    if (!lines.some(needsPicture) || !f.needsAppearancesUpdate()) continue;
    await hindiFont();
    for (const w of f.acroField.getWidgets()) {
      const { width: W, height: H } = w.getRectangle();
      const da = w.getDefaultAppearance() ?? f.acroField.getDefaultAppearance() ?? '';
      const many = (isText && f.isMultiline()) || f instanceof PL.PDFOptionList;
      const pad = 3;
      let size = Number(/([\d.]+)\s+Tf/.exec(da)?.[1]) || (many ? 11 : Math.min(14, H * 0.62));
      const widest = Math.max(0.01, ...lines.map((l) => picWidth(l, {})));
      if (!many) size = Math.max(4, Math.min(size, (W - 2 * pad) / widest));
      const rgb = /([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+rg/.exec(da)?.slice(1) ?? Array(3).fill(/([\d.]+)\s+g\b/.exec(da)?.[1] ?? '0');
      const color = '#' + rgb.map((v) => Math.round(Math.min(1, Number(v)) * 255).toString(16).padStart(2, '0')).join('');
      const rows = many
        ? lines.flatMap((l) => {
            const out = [''];
            for (const word of l.split(' ')) {
              const next = `${out[out.length - 1]} ${word}`.trimStart();
              if (picWidth(next, {}) * size > W - 2 * pad && out[out.length - 1]) out.push(word);
              else out[out.length - 1] = next;
            }
            return out;
          })
        : [lines.join(' ')];
      const XObject: Record<string, PL.PDFRef> = {};
      const ops: PL.PDFOperator[] = [PL.pushGraphicsState()];
      const look = w.getAppearanceCharacteristics();
      const bg = look?.getBackgroundColor();
      if (bg?.length) ops.push(PL.setFillingColor(PL.componentsToColor(bg)!), PL.rectangle(0, 0, W, H), PL.fill());
      const edge = look?.getBorderColor();
      if (edge?.length) ops.push(PL.setStrokingColor(PL.componentsToColor(edge)!), PL.setLineWidth(1), PL.rectangle(0.5, 0.5, W - 1, H - 1), PL.stroke());
      const align = isText ? f.getAlignment() : 0;
      rows.forEach((row, i) => {
        if (!row.trim()) return;
        const { pic, ref } = textPicture(doc, row, {}, size, color);
        XObject[`T${i}`] = ref;
        const free = W - 2 * pad - picWidth(row, {}) * size;
        const x = pad + (align === 1 ? free / 2 : align === 2 ? free : 0);
        const y = many ? H - pad - size * (0.95 + 1.25 * i) : (H - size * 0.7) / 2;
        ops.push(PL.pushGraphicsState(), PL.concatTransformationMatrix(pic.w, 0, 0, pic.h, x - pic.left, y + pic.up - pic.h), PL.drawObject(`T${i}`), PL.popGraphicsState());
      });
      ops.push(PL.popGraphicsState());
      w.setNormalAppearance(doc.context.register(doc.context.formXObject(ops, { BBox: [0, 0, W, H], Resources: { XObject } } as any)));
    }
    form.markFieldAsClean(f.ref);
  }
}

// ---------------------------------------------------------------------------
const CSS = `
.pdfx-form{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:14px;align-items:start}
@media (max-width:900px){.pdfx-form{grid-template-columns:minmax(0,1fr)}}
.pdfx-form-prev{position:sticky;top:calc(var(--header-h) + 12px)}
.pdfx-form-prev .pdfx-fp{position:relative;display:inline-block;max-width:100%}
.pdfx-form-prev canvas{max-width:100%;height:auto;display:block;box-shadow:0 2px 12px rgba(0,0,0,.16)}
.pdfx-form-prev .pdfx-fhl{position:absolute;border:2px solid var(--accent);background:color-mix(in srgb,var(--accent) 18%,transparent);border-radius:3px;pointer-events:none;transition:all .15s}
.pdfx-fields{display:flex;flex-direction:column;gap:12px}
.pdfx-fields .pdfx-fpage{font-size:.75rem;font-weight:700;color:var(--text-3);text-transform:uppercase;letter-spacing:.04em;margin-top:6px}
`;

const filler: ToolMount = (root, ctx) => {
  injectCss('pdfx-form-css', CSS);
  const work = h('div', { class: 'tk-col' });
  const out = h('div', { class: 'tk-col' });
  let src: PdfSource | null = null;
  const drop = dropzone({ accept: PDF_ACCEPT, ctx, label: 'Drop a fillable PDF form', onFiles: (f) => load(f[0]) });

  async function load(file: File) {
    setChildren(out);
    setChildren(work, h('div', { class: 'tk-row' }, h('div', { class: 'pdfx-spin' }), h('span', { class: 'tk-hint' }, 'Reading form…')));
    try {
      src?.destroy();
      src = await PdfSource.open(file);
      await build(src);
      drop.classList.add('compact');
    } catch (e) {
      showError(work, e);
    }
  }

  async function build(s: PdfSource) {
    const doc = await s.lib();
    const form = doc.getForm();
    const fields = form.getFields();
    const pages = doc.getPages();
    const pageOfRef = new Map<string, number>();
    pages.forEach((p, i) => p.node.Annots()?.asArray().forEach((r) => pageOfRef.set(r.toString(), i)));
    if (!fields.length) {
      setChildren(work, notice(form.hasXFA() ? 'This PDF uses an XFA form, which browsers cannot fill. Open it in Adobe Reader instead.' : 'This PDF has no fillable form fields. To write on it anyway, use the PDF Editor or Sign PDF tools.', 'warn'));
      return;
    }
    type Entry = { name: string; kind: string; page: number; rect: number[] | null; get: () => any; apply: (d: PDFDocument) => void; el: HTMLElement };
    const entries: Entry[] = [];
    for (const f of fields) {
      const widgets = f.acroField.getWidgets();
      const w0 = widgets[0];
      let page = -1;
      let rect: number[] | null = null;
      if (w0) {
        const ref = doc.context.getObjectRef(w0.dict);
        if (ref) page = pageOfRef.get(ref.toString()) ?? -1;
        const pRef = w0.P();
        if (page < 0 && pRef) page = pages.findIndex((p) => p.ref === pRef);
        const r = w0.getRectangle();
        rect = [r.x, r.y, r.width, r.height];
      }
      const name = f.getName();
      const label = name.replace(/[_.]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').trim();
      const ro = f.isReadOnly();
      let el: HTMLElement;
      let get: () => any;
      let kind = 'other';
      if (f instanceof PL.PDFTextField) {
        kind = 'text';
        const ml = f.isMultiline();
        const ctl = ml ? textarea({ rows: 3, value: f.getText() ?? '' }) : input({ value: f.getText() ?? '' });
        const max = f.getMaxLength();
        if (max) ctl.setAttribute('maxlength', String(max));
        if (ml) (ctl as HTMLTextAreaElement).style.minHeight = '0';
        el = ctl;
        get = () => ctl.value;
      } else if (f instanceof PL.PDFCheckBox) {
        kind = 'check';
        const c = checkbox(label, { checked: f.isChecked() });
        el = c;
        get = () => c.input.checked;
      } else if (f instanceof PL.PDFDropdown || f instanceof PL.PDFOptionList) {
        kind = 'choice';
        const opts = f.getOptions();
        const sel = select([{ value: '', label: '—' }, ...opts.map((x) => ({ value: x, label: x }))], { value: f.getSelected()[0] ?? '' });
        el = sel;
        get = () => sel.value;
      } else if (f instanceof PL.PDFRadioGroup) {
        kind = 'radio';
        const opts = f.getOptions();
        const cur = f.getSelected() ?? '';
        const grp = h('div', { class: 'tk-row' });
        const radios = opts.map((x) => {
          const r = h('input', { type: 'radio', name: `r-${name}`, value: x, checked: x === cur });
          grp.append(h('label', { class: 'tk-check' }, r, h('span', null, x)));
          return r as HTMLInputElement;
        });
        el = grp;
        get = () => radios.find((r) => r.checked)?.value ?? '';
      } else continue;
      if (ro) el.querySelectorAll?.('input,select,textarea').forEach((x) => ((x as HTMLInputElement).disabled = true));
      if (ro && (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement)) el.disabled = true;
      const before = get();
      const apply = (d: PDFDocument) => {
        const ff = d.getForm().getField(name);
        const v = get();
        if (v === before) return; // untouched fields stay exactly as they were
        if (ff instanceof PL.PDFTextField) ff.setText(plainText(String(v ?? '')) || undefined);
        else if (ff instanceof PL.PDFCheckBox) v ? ff.check() : ff.uncheck();
        else if (ff instanceof PL.PDFDropdown || ff instanceof PL.PDFOptionList) v ? ff.select(v) : ff.clear();
        else if (ff instanceof PL.PDFRadioGroup) v ? ff.select(v) : ff.clear();
      };
      entries.push({ name: label, kind, page, rect, get, apply, el });
    }

    // preview with field highlight
    const prevBox = h('div', { class: 'pdfx-fp' });
    const hl = h('div', { class: 'pdfx-fhl', hidden: true });
    let shownPage = -1;
    let shownSize = { w: 1, h: 1 };
    const cropOf = (i: number) => pages[i].getCropBox();
    async function show(e: Entry) {
      const pi = Math.max(0, e.page);
      if (pi !== shownPage) {
        shownPage = pi;
        const c = await s.render(pi, { width: 900, annotations: true });
        c.style.width = '100%';
        setChildren(prevBox, c, hl);
        const inf = await s.pageInfo(pi);
        shownSize = { w: inf.width, h: inf.height };
      }
      const rot = pages[pi].getRotation().angle % 360;
      if (!e.rect || rot) return void (hl.hidden = true);
      const cb = cropOf(pi);
      hl.hidden = false;
      Object.assign(hl.style, {
        left: `${((e.rect[0] - cb.x) / shownSize.w) * 100}%`,
        top: `${((cb.y + cb.height - e.rect[1] - e.rect[3]) / shownSize.h) * 100}%`,
        width: `${(e.rect[2] / shownSize.w) * 100}%`,
        height: `${(e.rect[3] / shownSize.h) * 100}%`,
      });
    }

    const list = h('div', { class: 'pdfx-fields' });
    let lastPage = -2;
    for (const e of [...entries].sort((a, b) => a.page - b.page)) {
      if (e.page !== lastPage) {
        list.append(h('div', { class: 'pdfx-fpage' }, e.page >= 0 ? `Page ${e.page + 1}` : 'Other fields'));
        lastPage = e.page;
      }
      const wrap = e.kind === 'check' ? h('div', { class: 'tk-field' }, e.el) : h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, e.name), e.el);
      wrap.addEventListener('focusin', () => show(e));
      wrap.addEventListener('pointerenter', () => show(e));
      list.append(wrap);
    }
    const flat = checkbox('Flatten after filling (fields become fixed text)');
    const saveBtn = button('Save filled PDF', {
      variant: 'primary',
      size: 'lg',
      icon: 'download',
      onClick: () =>
        busy(saveBtn, async () => {
          setChildren(out);
          try {
            const d = await s.lib();
            for (const e of entries) {
              try {
                e.apply(d);
              } catch (err: any) {
                throw new Error(`Could not fill "${e.name}": ${err?.message ?? err}`);
              }
            }
            const f2 = d.getForm();
            if (f2.hasXFA()) f2.deleteXFA();
            await pictureFields(d);
            if (flat.input.checked) f2.flatten();
            else f2.updateFieldAppearances();
            const blob = await saveLib(d);
            setChildren(out, resultPanel({ files: [{ name: outName(s.name, '-filled'), blob }], message: `Saved ${plural(entries.length, 'field')}.`, stats: [{ label: 'Size', value: formatBytes(blob.size) }] }));
            out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          } catch (e) {
            showError(out, e);
          }
        }, 'Saving…'),
    });
    const resetBtn = button('Clear all', {
      variant: 'ghost',
      icon: 'eraser',
      onClick: () => {
        list.querySelectorAll('input[type=text],textarea').forEach((x) => ((x as HTMLInputElement).value = ''));
        list.querySelectorAll('input[type=checkbox],input[type=radio]').forEach((x) => ((x as HTMLInputElement).checked = false));
        list.querySelectorAll('select').forEach((x) => ((x as HTMLSelectElement).value = ''));
      },
    });
    setChildren(
      work,
      h('div', { class: 'tk-file' }, icon('file-text'), h('span', { class: 'tk-file-name' }, s.name), h('span', { class: 'tk-file-size' }, `${plural(entries.length, 'field')} · ${plural(s.pageCount, 'page')}`)),
      h('div', { class: 'pdfx-form' }, panel({ title: 'Form fields', actions: [resetBtn] }, list), h('div', { class: 'pdfx-form-prev' }, panel('Where is this field?', prevBox))),
      h('div', { class: 'tk-row' }, saveBtn, flat),
    );
    if (entries[0]) show(entries[0]);
  }
  root.append(stack(drop, work, out) as Child as HTMLElement);
  return () => src?.destroy();
};

export default {
  'pdf-flatten': flatten,
  'pdf-form-filler': filler,
};
