/** Images to PDF (also JPG to PDF and PNG to PDF). */
import type { ToolMount, ToolContext } from '../types';
import {
  h,
  stack,
  panel,
  dropzone,
  button,
  setChildren,
  formatBytes,
  busy,
  toast,
  select,
  segmented,
  numberInput,
  checkbox,
  range,
  input,
  icon,
  loadImage,
  progressBar,
} from '../../lib/ui';
import { PDFDocument, saveLib } from './_doc';
import { PAPER, mmToPt, resultPanel, showError, plural, group, injectCss, paperOptions } from './_ui';
import { PL } from './_doc';

const CSS = `
.pdfx-ilist{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}
.pdfx-icard{position:relative;border:1px solid var(--border);border-radius:12px;background:var(--surface);padding:6px;display:flex;flex-direction:column;gap:6px;cursor:grab;min-width:0}
.pdfx-icard.dragging{opacity:.35}
.pdfx-icard.drop-before{box-shadow:-5px 0 0 -1px var(--accent)}
.pdfx-icard.drop-after{box-shadow:5px 0 0 -1px var(--accent)}
.pdfx-icard .pdfx-iimg{aspect-ratio:1;border-radius:8px;background:var(--checker);display:grid;place-items:center;overflow:hidden}
.pdfx-icard img{max-width:100%;max-height:100%;object-fit:contain;transition:transform .2s;pointer-events:none}
.pdfx-icard .pdfx-icap{font-size:.74rem;color:var(--text-2);display:flex;justify-content:space-between;gap:4px;white-space:nowrap;overflow:hidden}
.pdfx-icard .pdfx-icap span:first-child{overflow:hidden;text-overflow:ellipsis}
.pdfx-icard .pdfx-iacts{position:absolute;top:10px;right:10px;display:flex;gap:4px}
.pdfx-icard .pdfx-iacts button{width:26px;height:26px;border-radius:7px;border:0;display:grid;place-items:center;background:rgba(20,20,30,.72);color:#fff;cursor:pointer;font-size:13px;padding:0}
.pdfx-icard .pdfx-num{position:absolute;top:10px;left:10px;min-width:22px;height:22px;padding:0 6px;border-radius:99px;background:var(--accent);color:var(--accent-ink);font-size:.74rem;font-weight:700;display:grid;place-items:center}
.pdfx-icard .pdfx-imove{display:flex;justify-content:space-between}
.pdfx-layout-prev{display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end}
.pdfx-layout-prev canvas{border:1px solid var(--border);border-radius:4px;box-shadow:var(--shadow-sm);background:#fff}
`;

interface Img {
  file: File;
  url: string;
  w: number;
  h: number;
  /** EXIF orientation of JPEGs (1 = normal). */
  exif: number;
  /** User rotation, clockwise. */
  rot: number;
  kind: 'jpg' | 'png' | 'other';
}

/** Read the EXIF orientation of a JPEG (1..8), 1 when missing. */
function jpegOrientation(b: Uint8Array): number {
  if (b[0] !== 0xff || b[1] !== 0xd8) return 1;
  let i = 2;
  while (i + 4 < b.length) {
    if (b[i] !== 0xff) return 1;
    const marker = b[i + 1];
    const len = (b[i + 2] << 8) | b[i + 3];
    if (marker === 0xe1 && b[i + 4] === 0x45 && b[i + 5] === 0x78 && b[i + 6] === 0x69 && b[i + 7] === 0x66) {
      const t = i + 10;
      const le = b[t] === 0x49;
      const r16 = (o: number) => (le ? b[o] | (b[o + 1] << 8) : (b[o] << 8) | b[o + 1]);
      const r32 = (o: number) => (le ? (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0 : ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0);
      const ifd = t + r32(t + 4);
      const n = r16(ifd);
      for (let k = 0; k < n; k++) {
        const e = ifd + 2 + k * 12;
        if (r16(e) === 0x0112) return r16(e + 8) || 1;
      }
      return 1;
    }
    if (marker === 0xda) return 1;
    i += 2 + len;
  }
  return 1;
}

const exifRot: Record<number, number> = { 1: 0, 3: 180, 6: 90, 8: 270 };

function make(defaultAccept: string, label: string): ToolMount {
  return (root: HTMLElement, ctx: ToolContext) => {
    injectCss('pdfx-images-css', CSS);
    let items: Img[] = [];
    const list = h('div', { class: 'pdfx-ilist' });
    const out = h('div', { class: 'tk-col' });
    const prog = progressBar();
    prog.hidden = true;
    const drop = dropzone({
      accept: defaultAccept,
      multiple: true,
      ctx,
      label,
      hint: 'JPG, PNG, WebP, GIF, BMP, AVIF and SVG · Paste screenshots with Ctrl+V · Files stay on your device',
      onFiles: (f) => add(f),
    });

    async function add(files: File[]) {
      for (const file of files) {
        try {
          const url = URL.createObjectURL(file);
          const im = await loadImage(url);
          const head = new Uint8Array(await file.slice(0, 256 * 1024).arrayBuffer());
          const isJpg = head[0] === 0xff && head[1] === 0xd8;
          const isPng = head[0] === 0x89 && head[1] === 0x50;
          const exif = isJpg ? jpegOrientation(head) : 1;
          items.push({ file, url, w: im.naturalWidth, h: im.naturalHeight, exif, rot: 0, kind: isJpg ? 'jpg' : isPng ? 'png' : 'other' });
        } catch {
          toast(`${file.name} could not be read as an image`, 'error');
        }
      }
      render();
    }

    let dragFrom = -1;
    function move(i: number, to: number) {
      items.splice(to, 0, items.splice(i, 1)[0]);
      render();
      // Keep the keyboard focus on the same image, so the arrow can be pressed again.
      const [prev, next] = list.children[to].querySelectorAll<HTMLButtonElement>('.pdfx-imove button');
      (next.disabled || (to < i && !prev.disabled) ? prev : next).focus();
    }
    function render() {
      work.hidden = !items.length;
      drop.classList.toggle('compact', items.length > 0);
      setChildren(
        list,
        items.map((it, i) => {
          const img = h('img', { src: it.url, alt: it.file.name });
          img.style.transform = `rotate(${it.rot}deg)`;
          const card = h(
            'div',
            { class: 'pdfx-icard', draggable: 'true' },
            h('div', { class: 'pdfx-iimg' }, img),
            h('span', { class: 'pdfx-num' }, String(i + 1)),
            h(
              'div',
              { class: 'pdfx-iacts' },
              h('button', { type: 'button', title: 'Rotate left', 'aria-label': 'Rotate left', onClick: () => ((it.rot = (it.rot + 270) % 360), render()) }, icon('rotate-ccw')),
              h('button', { type: 'button', title: 'Rotate right', 'aria-label': 'Rotate right', onClick: () => ((it.rot = (it.rot + 90) % 360), render()) }, icon('rotate-cw')),
              h('button', { type: 'button', title: 'Remove', 'aria-label': 'Remove', onClick: () => (URL.revokeObjectURL(it.url), items.splice(i, 1), render()) }, icon('x')),
            ),
            h('div', { class: 'pdfx-icap' }, h('span', { title: it.file.name }, it.file.name), h('span', null, `${it.w}×${it.h}`)),
            h(
              'div',
              { class: 'pdfx-imove' },
              button('', { size: 'sm', variant: 'ghost', icon: 'arrow-left', title: 'Move earlier', disabled: i === 0, onClick: () => move(i, i - 1) }),
              button('', { size: 'sm', variant: 'ghost', icon: 'arrow-right', title: 'Move later', disabled: i === items.length - 1, onClick: () => move(i, i + 1) }),
            ),
          );
          card.addEventListener('dragstart', (e) => {
            dragFrom = i;
            card.classList.add('dragging');
            e.dataTransfer?.setData('text/plain', String(i));
          });
          card.addEventListener('dragend', () => card.classList.remove('dragging'));
          card.addEventListener('dragover', (e) => {
            if (dragFrom < 0) return;
            e.preventDefault();
            const r = card.getBoundingClientRect();
            const after = e.clientX > r.left + r.width / 2;
            card.classList.toggle('drop-after', after);
            card.classList.toggle('drop-before', !after);
          });
          card.addEventListener('dragleave', () => card.classList.remove('drop-before', 'drop-after'));
          card.addEventListener('drop', (e) => {
            if (dragFrom < 0) return;
            e.preventDefault();
            e.stopPropagation();
            const r = card.getBoundingClientRect();
            let to = i + (e.clientX > r.left + r.width / 2 ? 1 : 0);
            const from = dragFrom;
            dragFrom = -1;
            if (from < to) to--;
            const [x] = items.splice(from, 1);
            items.splice(to, 0, x);
            render();
          });
          return card;
        }),
      );
      summary.textContent = `${plural(items.length, 'image')} · ${formatBytes(items.reduce((a, b) => a + b.file.size, 0))}`;
      drawPreview();
    }

    // ---- options -------------------------------------------------------------
    const sizeSel = select([{ value: 'fit', label: 'Same as image (no borders)' }, ...paperOptions()], { value: 'A4', onChange: () => (syncOpts(), drawPreview()) });
    const orientSeg = segmented(
      [
        { value: 'auto', label: 'Auto' },
        { value: 'portrait', label: 'Portrait' },
        { value: 'landscape', label: 'Landscape' },
      ],
      { value: 'auto', onChange: () => drawPreview() },
    );
    const marginSel = select(
      [
        { value: '0', label: 'No margin' },
        { value: '5', label: 'Small (5 mm)' },
        { value: '10', label: 'Medium (10 mm)' },
        { value: '20', label: 'Large (20 mm)' },
        { value: 'custom', label: 'Custom…' },
      ],
      { value: '10', onChange: () => ((marginCustom.hidden = marginSel.value !== 'custom'), drawPreview()) },
    );
    const marginCustom = numberInput({ value: 15, min: 0, max: 100, onInput: () => drawPreview(), attrs: { 'aria-label': 'Margin in mm' } });
    marginCustom.hidden = true;
    const fitSeg = segmented(
      [
        { value: 'contain', label: 'Fit' },
        { value: 'cover', label: 'Fill (crop)' },
        { value: 'stretch', label: 'Stretch' },
        { value: 'original', label: 'Actual size' },
      ],
      { value: 'contain', onChange: () => drawPreview() },
    );
    const compress = checkbox('Compress images (smaller PDF)', { onChange: () => (qField.hidden = !compress.input.checked) });
    const qLabel = h('span', { class: 'tk-val' }, '80%');
    const q = range({ min: 30, max: 95, value: 80, onInput: (v) => (qLabel.textContent = `${v}%`) });
    const qField = h('div', { class: 'tk-field' }, h('label', { class: 'tk-label' }, h('span', null, 'JPEG quality'), qLabel), q);
    qField.hidden = true;
    const nameIn = input({ value: 'images.pdf', attrs: { 'aria-label': 'Output file name', style: 'max-width:260px' } });
    const fitRow = group('Image placement', fitSeg);
    const orientRow = group('Orientation', orientSeg);
    function syncOpts() {
      const fit = sizeSel.value === 'fit';
      fitRow.hidden = fit;
      orientRow.hidden = fit;
    }
    const marginPt = () => mmToPt(marginSel.value === 'custom' ? Math.max(0, Number(marginCustom.value) || 0) : Number(marginSel.value));

    /** Page size and image rectangle (points) for one image. */
    function layout(it: Img) {
      // it.w / it.h already include the EXIF orientation (browsers apply it when decoding).
      const swap = it.rot % 180 !== 0;
      const iw = swap ? it.h : it.w;
      const ih = swap ? it.w : it.h;
      const m = marginPt();
      if (sizeSel.value === 'fit') {
        const s = 72 / 96;
        const W = iw * s + 2 * m;
        const H = ih * s + 2 * m;
        return { W, H, x: m, y: m, w: iw * s, h: ih * s, clip: false };
      }
      let [W, H] = PAPER[sizeSel.value];
      const o = orientSeg.value;
      if ((o === 'landscape' || (o === 'auto' && iw > ih)) && W < H) [W, H] = [H, W];
      if (o === 'portrait' && W > H) [W, H] = [H, W];
      const bw = Math.max(1, W - 2 * m);
      const bh = Math.max(1, H - 2 * m);
      let w = bw;
      let hh = bh;
      const fit = fitSeg.value;
      if (fit === 'contain' || fit === 'original') {
        let s = Math.min(bw / iw, bh / ih);
        if (fit === 'original') s = Math.min(s, 72 / 96);
        w = iw * s;
        hh = ih * s;
      } else if (fit === 'cover') {
        const s = Math.max(bw / iw, bh / ih);
        w = iw * s;
        hh = ih * s;
      }
      return { W, H, x: m + (bw - w) / 2, y: m + (bh - hh) / 2, w, h: hh, clip: fit === 'cover', box: { x: m, y: m, w: bw, h: bh } };
    }

    const previewBox = h('div', { class: 'pdfx-layout-prev' });
    let prevTimer: any;
    function drawPreview() {
      clearTimeout(prevTimer);
      prevTimer = setTimeout(async () => {
        const nodes: HTMLElement[] = [];
        for (const it of items.slice(0, 4)) {
          const L = layout(it);
          const scale = 150 / Math.max(L.W, L.H);
          const c = document.createElement('canvas');
          c.width = Math.round(L.W * scale);
          c.height = Math.round(L.H * scale);
          const g = c.getContext('2d')!;
          g.fillStyle = '#fff';
          g.fillRect(0, 0, c.width, c.height);
          const im = await loadImage(it.url).catch(() => null);
          if (!im) continue;
          g.save();
          if (L.clip && L.box) {
            g.beginPath();
            g.rect(L.box.x * scale, (L.H - L.box.y - L.box.h) * scale, L.box.w * scale, L.box.h * scale);
            g.clip();
          }
          const cx = (L.x + L.w / 2) * scale;
          const cy = (L.H - L.y - L.h / 2) * scale;
          g.translate(cx, cy);
          g.rotate((it.rot * Math.PI) / 180);
          const turned = it.rot % 180 !== 0;
          const dw = (turned ? L.h : L.w) * scale;
          const dh = (turned ? L.w : L.h) * scale;
          g.drawImage(im, -dw / 2, -dh / 2, dw, dh);
          g.restore();
          nodes.push(h('div', { class: 'tk-col', style: 'gap:4px;align-items:center' }, c, h('span', { class: 'tk-hint' }, `${Math.round((L.W * 25.4) / 72)} × ${Math.round((L.H * 25.4) / 72)} mm`)));
        }
        setChildren(previewBox, nodes.length ? nodes : h('span', { class: 'tk-hint' }, 'Add images to see a preview'));
      }, 60);
    }

    async function build(): Promise<Blob> {
      if (!items.length) throw new Error('Add at least one image.');
      const doc = await PDFDocument.create();
      const quality = Number(q.value) / 100;
      for (let i = 0; i < items.length; i++) {
        prog.set(i / items.length);
        const it = items[i];
        const L = layout(it);
        const page = doc.addPage([L.W, L.H]);
        let embedded: Awaited<ReturnType<PDFDocument['embedPng']>>;
        let rot = it.rot; // extra clockwise rotation to apply when drawing raw data
        const rawOk = !compress.input.checked && (it.kind === 'png' || (it.kind === 'jpg' && exifRot[it.exif] !== undefined));
        if (rawOk) {
          const bytes = new Uint8Array(await it.file.arrayBuffer());
          if (it.kind === 'jpg') {
            embedded = await doc.embedJpg(bytes);
            rot = (rot + (exifRot[it.exif] ?? 0)) % 360;
          } else embedded = await doc.embedPng(bytes);
        } else {
          // Decode (applies EXIF) and re-encode.
          const im = await loadImage(it.url);
          const c = document.createElement('canvas');
          c.width = im.naturalWidth;
          c.height = im.naturalHeight;
          const g = c.getContext('2d')!;
          const asJpeg = compress.input.checked || it.kind === 'jpg';
          if (asJpeg) {
            g.fillStyle = '#fff';
            g.fillRect(0, 0, c.width, c.height);
          }
          g.drawImage(im, 0, 0);
          const blob = await new Promise<Blob | null>((r) => c.toBlob(r, asJpeg ? 'image/jpeg' : 'image/png', asJpeg ? (compress.input.checked ? quality : 0.92) : undefined));
          c.width = c.height = 0;
          if (!blob) throw new Error(`Could not convert ${it.file.name}.`);
          const bytes = new Uint8Array(await blob.arrayBuffer());
          embedded = asJpeg ? await doc.embedJpg(bytes) : await doc.embedPng(bytes);
        }
        if (L.clip && L.box) {
          page.pushOperators(
            PL.pushGraphicsState(),
            PL.rectangle(L.box.x, L.box.y, L.box.w, L.box.h),
            PL.clip(),
            PL.endPath(),
          );
        }
        const { x: X, y: Y, w: W, h: H } = L;
        if (rot === 90) page.drawImage(embedded, { x: X, y: Y + H, width: H, height: W, rotate: PL.degrees(-90) });
        else if (rot === 180) page.drawImage(embedded, { x: X + W, y: Y + H, width: W, height: H, rotate: PL.degrees(180) });
        else if (rot === 270) page.drawImage(embedded, { x: X + W, y: Y, width: H, height: W, rotate: PL.degrees(90) });
        else page.drawImage(embedded, { x: X, y: Y, width: W, height: H });
        if (L.clip) page.pushOperators(PL.popGraphicsState());
        await new Promise((r) => setTimeout(r));
      }
      doc.setTitle(nameIn.value.replace(/\.pdf$/i, ''));
      prog.set(1);
      return saveLib(doc);
    }

    const summary = h('span', { class: 'tk-hint' });
    const convertBtn = button('Convert to PDF', {
      variant: 'primary',
      size: 'lg',
      icon: 'file-text',
      onClick: () =>
        busy(convertBtn, async () => {
          setChildren(out);
          prog.hidden = false;
          try {
            const blob = await build();
            let name = nameIn.value.trim() || 'images.pdf';
            if (!/\.pdf$/i.test(name)) name += '.pdf';
            setChildren(out, resultPanel({ files: [{ name, blob }], message: `Created a ${plural(items.length, 'page')} PDF.`, stats: [{ label: 'Pages', value: items.length }, { label: 'Size', value: formatBytes(blob.size) }] }));
            out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          } catch (e) {
            showError(out, e);
          } finally {
            prog.hidden = true;
          }
        }, 'Creating PDF…'),
    });

    const work = h(
      'div',
      { class: 'tk-col' },
      panel(
        {
          title: 'Images',
          actions: [
            button('A→Z', { size: 'sm', variant: 'ghost', onClick: () => (items.sort((a, b) => a.file.name.localeCompare(b.file.name, undefined, { numeric: true })), render()) }),
            button('Reverse', { size: 'sm', variant: 'ghost', icon: 'arrow-left-right', onClick: () => (items.reverse(), render()) }),
            button('Clear', { size: 'sm', variant: 'ghost', icon: 'trash', onClick: () => (items.forEach((i) => URL.revokeObjectURL(i.url)), (items = []), render()) }),
          ],
        },
        h('div', { class: 'tk-hint', style: 'margin-bottom:10px' }, 'Drag or use the arrows to reorder. Each image becomes one page.'),
        list,
      ),
      panel(
        'Page setup',
        h(
          'div',
          { class: 'tk-col' },
          h('div', { class: 'tk-options' }, group('Page size', sizeSel), orientRow, group('Margin', h('div', { class: 'tk-row', style: 'flex-wrap:nowrap' }, marginSel, marginCustom))),
          h('div', { class: 'tk-options' }, fitRow, h('div', { class: 'tk-field is-check' }, compress), qField),
          h('div', null, h('div', { class: 'tk-label', style: 'margin-bottom:6px' }, 'Preview'), previewBox),
        ),
      ),
      h('div', { class: 'tk-row' }, convertBtn, h('label', { class: 'tk-row', style: 'gap:6px' }, icon('pen-line'), nameIn), summary),
      prog,
    );
    work.hidden = true;
    syncOpts();
    root.append(stack(drop, work, out));
    return () => items.forEach((i) => URL.revokeObjectURL(i.url));
  };
}

export default {
  'images-to-pdf': make('image/*,.jpg,.jpeg,.png,.webp,.gif,.bmp,.avif,.svg', 'Drop images here or click to choose'),
  'jpg-to-pdf': make('image/*,.jpg,.jpeg', 'Drop JPG photos here or click to choose'),
  'png-to-pdf': make('image/*,.png', 'Drop PNG images here or click to choose'),
};
