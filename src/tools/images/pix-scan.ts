/** Perspective correction and the multi-page document scanner. */
import {
  h,
  stack,
  sideLayout,
  panel,
  row,
  button,
  busy,
  dropzone,
  previewBox,
  setChildren,
  toast,
  notice,
  clamp,
  createCanvas,
  canvasToBlob,
  downloadBlob,
  downloadZip,
  baseName,
  formatBytes,
} from '../../lib/ui';
import { renderOptions, type OptionValues } from '../../lib/options';
import type { ToolMount } from '../types';
import { IMAGE_ACCEPT } from './_a-decode';
import { encodeAs, fileToCanvas, handle } from './_pix-editor';
import { ctxOf, detectPage, flattenLighting, isConvex, limited, quadSize, rectAspect, warpQuad, type Pt, type Quad } from './_pix-core';

const FULL: Quad = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];
const copyQuad = (q: Quad) => q.map((p): Pt => [p[0], p[1]]) as Quad;

/** Canvas with four draggable corners and a magnifier while dragging. */
function quadEditor(onChange: (q: Quad) => void) {
  const view = createCanvas(1, 1);
  view.style.touchAction = 'none';
  view.style.cursor = 'grab';
  view.tabIndex = 0;
  view.setAttribute('role', 'application');
  view.setAttribute('aria-label', 'Drag the four corners onto the corners of the document');
  let src: HTMLCanvasElement | null = null;
  let quad = copyQuad(FULL);
  let active = -1;
  const draw = () => {
    if (!src) return;
    const w = (view.width = src.width);
    const hh = (view.height = src.height);
    const g = ctxOf(view);
    const k = w / Math.max(1, view.getBoundingClientRect().width || w);
    g.drawImage(src, 0, 0);
    const P = quad.map((p): Pt => [p[0] * w, p[1] * hh]);
    g.beginPath();
    g.rect(0, 0, w, hh);
    P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.closePath();
    g.fillStyle = 'rgba(0,0,0,.5)';
    g.fill('evenodd');
    g.beginPath();
    P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.closePath();
    g.lineWidth = 2.5 * k;
    g.strokeStyle = isConvex(quad) ? '#1f6feb' : '#e5484d';
    g.stroke();
    P.forEach((p, i) => handle(g, p[0], p[1], i === active ? 11 : 9, k));
    if (active >= 0) {
      const [x, y] = P[active];
      const r = 55 * k;
      const lx = x < w / 2 ? w - r - 8 * k : r + 8 * k;
      const ly = r + 8 * k;
      g.save();
      g.beginPath();
      g.arc(lx, ly, r, 0, Math.PI * 2);
      g.fillStyle = '#222';
      g.fill();
      g.clip();
      const z = 3;
      g.drawImage(src, x - r / z, y - r / z, (r * 2) / z, (r * 2) / z, lx - r, ly - r, r * 2, r * 2);
      g.strokeStyle = '#1f6feb';
      g.lineWidth = 1.5 * k;
      g.beginPath();
      g.moveTo(lx - 14 * k, ly);
      g.lineTo(lx + 14 * k, ly);
      g.moveTo(lx, ly - 14 * k);
      g.lineTo(lx, ly + 14 * k);
      g.stroke();
      g.restore();
      g.beginPath();
      g.arc(lx, ly, r, 0, Math.PI * 2);
      g.strokeStyle = '#fff';
      g.lineWidth = 2 * k;
      g.stroke();
    }
  };
  const at = (e: PointerEvent): Pt => {
    const r = view.getBoundingClientRect();
    return [clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1)];
  };
  let off: Pt = [0, 0];
  view.addEventListener('pointerdown', (e) => {
    const p = at(e);
    let best = Infinity;
    quad.forEach((q, i) => {
      const d = Math.hypot((q[0] - p[0]) * view.width, (q[1] - p[1]) * view.height);
      if (d < best) (best = d), (active = i);
    });
    // Grab the nearest corner from anywhere, but keep the finger offset so it never jumps.
    off = [quad[active][0] - p[0], quad[active][1] - p[1]];
    view.setPointerCapture(e.pointerId);
    draw();
    e.preventDefault();
  });
  view.addEventListener('pointermove', (e) => {
    if (active < 0) return;
    const p = at(e);
    quad[active] = [clamp(p[0] + off[0], 0, 1), clamp(p[1] + off[1], 0, 1)];
    draw();
  });
  const end = () => {
    if (active < 0) return;
    active = -1;
    draw();
    onChange(copyQuad(quad));
  };
  view.addEventListener('pointerup', end);
  view.addEventListener('pointercancel', end);
  return {
    view,
    set(canvas: HTMLCanvasElement, q: Quad) {
      src = canvas;
      quad = copyQuad(q);
      draw();
      // Handle size depends on the laid-out width.
      requestAnimationFrame(draw);
    },
  };
}

const RATIOS = [
  { value: 'auto', label: 'Automatic (from the corners)' },
  { value: '1.41421', label: 'A4 / A5 paper' },
  { value: '1.29412', label: 'Letter paper' },
  { value: '1.58577', label: 'ID / bank card' },
  { value: '1', label: 'Square' },
  { value: '1.77778', label: '16:9 screen' },
];

function correct(src: HTMLCanvasElement, q: Quad, ratio: string, max: number): HTMLCanvasElement {
  const Q = q.map((p): Pt => [p[0] * src.width, p[1] * src.height]) as Quad;
  let { w, h: hh } = quadSize(Q);
  const r = Number(ratio);
  if (Number.isFinite(r) && r > 0) {
    // Keep the orientation the corners suggest and apply the known paper ratio.
    if (hh >= w) hh = w * r;
    else w = hh * r;
  } else {
    const real = rectAspect(Q, src.width, src.height);
    if (w / hh < real) w = hh * real;
    else hh = w / real;
  }
  if (w < 4 || hh < 4) throw new Error('The selected area is too small. Move the corners further apart.');
  const s = Math.min(1, max / Math.max(w, hh));
  return warpQuad(src, Q, w * s, hh * s);
}

function rotate(c: HTMLCanvasElement, turns: number): HTMLCanvasElement {
  const t = ((turns % 4) + 4) % 4;
  if (!t) return c;
  const o = createCanvas(t % 2 ? c.height : c.width, t % 2 ? c.width : c.height);
  const g = ctxOf(o);
  g.translate(o.width / 2, o.height / 2);
  g.rotate((t * Math.PI) / 2);
  g.drawImage(c, -c.width / 2, -c.height / 2);
  return o;
}

// --- single image ----------------------------------------------------------
const perspective: ToolMount = (root, ctx) => {
  let full: HTMLCanvasElement | null = null;
  let small: HTMLCanvasElement | null = null;
  let file: File | null = null;
  let quad = copyQuad(FULL);
  let turns = 0;
  const box = previewBox();
  const info = h('div', { class: 'tk-hint' });
  const ed = quadEditor((q) => {
    quad = q;
    preview();
  });
  const opts = renderOptions(
    [
      { key: 'ratio', label: 'Real shape', type: 'select', options: RATIOS, default: 'auto', hint: 'Choose the real proportions if you know them; the result is then never stretched.' },
      {
        key: 'fmt',
        label: 'Format',
        type: 'select',
        options: [
          { value: 'jpeg', label: 'JPG' },
          { value: 'png', label: 'PNG' },
          { value: 'webp', label: 'WebP' },
        ],
        default: 'jpeg',
      },
    ],
    () => preview(),
    { stack: true },
  );
  function preview() {
    if (!small || !full) return;
    try {
      const c = rotate(correct(small, quad, opts.values.ratio, 1200), turns);
      setChildren(box, c);
      const k = full.width / small.width;
      info.textContent = `Result about ${Math.round(c.width * k)} × ${Math.round(c.height * k)} px`;
    } catch (e: any) {
      setChildren(box, notice(e?.message ?? String(e), 'warn'));
    }
  }
  const use = (q: Quad) => {
    quad = q;
    if (small) ed.set(small, quad);
    preview();
  };
  const dl = button('Download', {
    variant: 'primary',
    icon: 'download',
    onClick: () =>
      busy(dl, async () => {
        if (!full || !file) return;
        try {
          await new Promise((r) => setTimeout(r, 20));
          const { blob, ext } = await encodeAs(rotate(correct(full, quad, opts.values.ratio, 6000), turns), opts.values.fmt);
          downloadBlob(blob, `${baseName(file.name)}-straight.${ext}`);
        } catch (e: any) {
          toast(e?.message ?? String(e), 'error', 4500);
        }
      }),
  });
  const work = h(
    'div',
    { class: 'tk-col' },
    h(
      'div',
      { class: 'tk-grid-2' },
      panel(
        'Drag the corners',
        previewBox(ed.view),
        h('div', { style: 'margin-top:10px' }, row(button('Find corners', { size: 'sm', icon: 'sparkles', onClick: () => small && use(detectPage(small)) }), button('Whole image', { size: 'sm', onClick: () => use(copyQuad(FULL)) }))),
      ),
      panel('Result', box, h('div', { style: 'margin-top:8px' }, info)),
    ),
    panel('Export', h('div', { class: 'tk-col' }, opts.el, row(dl, button('Rotate 90°', { icon: 'refresh-cw', onClick: () => ((turns = (turns + 1) % 4), preview()) })))),
  );
  work.hidden = true;
  const drop = dropzone({
    accept: IMAGE_ACCEPT,
    ctx,
    label: 'Drop a photo taken at an angle, or click to choose',
    hint: 'Documents, signs, paintings, screens · The photo stays on your device',
    onFiles: async ([f]) => {
      try {
        full = await fileToCanvas(f);
        small = limited(full, 1100);
        file = f;
        turns = 0;
        work.hidden = false;
        drop.classList.add('compact');
        use(detectPage(small));
      } catch (e: any) {
        toast(`${f.name}: ${e?.message ?? e}`, 'error', 4500);
      }
    },
  });
  root.append(stack(drop, work));
};

// --- document scanner ------------------------------------------------------
interface Page {
  id: number;
  name: string;
  full: HTMLCanvasElement;
  small: HTMLCanvasElement;
  quad: Quad;
  turns: number;
  look: OptionValues;
  thumb: HTMLCanvasElement | null;
}

function look(c: HTMLCanvasElement, o: OptionValues): HTMLCanvasElement {
  if (o.mode === 'photo') return c;
  return flattenLighting(c, { mode: o.mode, white: 250 - o.clean * 0.8, black: o.ink * 1.2, saturation: 1.15, threshold: 110 + (100 - o.clean) * 1.1 });
}

const scanner: ToolMount = (root, ctx) => {
  const pages: Page[] = [];
  let cur = 0;
  let nextId = 1;
  let timer = 0;
  const box = previewBox();
  const strip = h('div', { class: 'tk-thumbs' });
  const status = h('div', { class: 'tk-hint' });
  const page = () => pages[cur] as Page | undefined;
  const ed = quadEditor((q) => {
    const p = page();
    if (p) p.quad = q;
    preview();
  });
  const opts = renderOptions(
    [
      {
        key: 'mode',
        label: 'Look',
        type: 'segmented',
        options: [
          { value: 'color', label: 'Color' },
          { value: 'gray', label: 'Gray' },
          { value: 'bw', label: 'B&W' },
          { value: 'photo', label: 'Original' },
        ],
        default: 'color',
      },
      { key: 'clean', label: 'Paper whitening', type: 'range', min: 0, max: 100, default: 40, unit: '%', showIf: (v) => v.mode !== 'photo' },
      { key: 'ink', label: 'Text darkness', type: 'range', min: 0, max: 100, default: 35, unit: '%', showIf: (v) => v.mode !== 'photo' },
      { key: 'ratio', label: 'Page shape', type: 'select', options: RATIOS.slice(0, 4), default: 'auto' },
      { key: 'all', label: 'Use these settings for every page', type: 'checkbox', default: true },
    ],
    () => {
      const o = { ...opts.values };
      if (o.all) for (const p of pages) (p.look = { ...o }), (p.thumb = null);
      else if (page()) page()!.look = o;
      clearTimeout(timer);
      timer = window.setTimeout(preview, 80);
    },
    { stack: true },
  );
  const pdfOpts = renderOptions(
    [
      {
        key: 'size',
        label: 'PDF page size',
        type: 'select',
        options: [
          { value: 'a4', label: 'A4' },
          { value: 'letter', label: 'Letter' },
          { value: 'fit', label: 'Same as each scan' },
        ],
        default: 'a4',
      },
      { key: 'margin', label: 'Margin', type: 'range', min: 0, max: 25, default: 0, unit: ' mm', showIf: (v) => v.size !== 'fit' },
      { key: 'quality', label: 'Image quality', type: 'range', min: 40, max: 95, default: 78, unit: '%' },
      {
        key: 'res',
        label: 'Resolution limit',
        type: 'select',
        options: [
          { value: '1650', label: 'Small file (about 140 dpi)' },
          { value: '2340', label: 'Standard (about 200 dpi)' },
          { value: '3508', label: 'High (about 300 dpi)' },
        ],
        default: '2340',
      },
    ],
    undefined,
    { stack: true },
  );
  const scan = (p: Page, src: HTMLCanvasElement, max: number) => rotate(look(correct(src, p.quad, p.look.ratio, max), p.look), p.turns);

  function preview() {
    const p = page();
    if (!p) return;
    try {
      const c = scan(p, p.small, 1100);
      p.thumb = limited(c, 220);
      setChildren(box, c);
    } catch (e: any) {
      setChildren(box, notice(e?.message ?? String(e), 'warn'));
    }
    renderStrip();
  }
  function select(i: number) {
    cur = clamp(i, 0, Math.max(0, pages.length - 1));
    const p = page();
    work.hidden = !p;
    drop.classList.toggle('compact', !!p);
    if (!p) return;
    if (!opts.values.all) for (const k of Object.keys(p.look)) if (k !== 'all') opts.set(k, p.look[k]);
    opts.refresh();
    ed.set(p.small, p.quad);
    preview();
  }
  function renderStrip() {
    status.textContent = `${pages.length} page${pages.length === 1 ? '' : 's'} · page ${cur + 1} selected`;
    setChildren(
      strip,
      pages.map((p, i) => {
        if (!p.thumb) {
          try {
            p.thumb = scan(p, limited(p.small, 300), 220);
          } catch {
            p.thumb = limited(p.small, 220);
          }
        }
        p.thumb.style.cssText = 'max-width:100%;max-height:100%;display:block';
        return h(
          'div',
          { class: 'tk-thumb', 'aria-selected': String(i === cur), title: p.name, onClick: () => select(i) },
          h('div', { class: 'tk-thumb-img' }, p.thumb),
          h('div', { class: 'tk-thumb-name' }, `Page ${i + 1}`),
        );
      }),
    );
  }
  const move = (d: number) => {
    const j = cur + d;
    if (j < 0 || j >= pages.length) return;
    [pages[cur], pages[j]] = [pages[j], pages[cur]];
    cur = j;
    renderStrip();
  };
  const reQuad = (q: Quad) => {
    const p = page();
    if (!p) return;
    p.quad = q;
    ed.set(p.small, q);
    preview();
  };

  async function renderAll(max: number, quality: number) {
    const out: { blob: Blob; w: number; h: number }[] = [];
    for (let i = 0; i < pages.length; i++) {
      status.textContent = `Preparing page ${i + 1} of ${pages.length}…`;
      await new Promise((r) => setTimeout(r, 10));
      const p = pages[i];
      const c = scan(p, p.full, max);
      // Two-colour pages are far smaller and sharper as PNG than as JPEG.
      const blob = p.look.mode === 'bw' ? await canvasToBlob(c, 'image/png') : (await encodeAs(c, 'jpeg', quality)).blob;
      out.push({ blob, w: c.width, h: c.height });
    }
    return out;
  }
  const pdfBtn = button('Download PDF', {
    variant: 'primary',
    icon: 'file-text',
    onClick: () =>
      busy(pdfBtn, async () => {
        try {
          const o = pdfOpts.values;
          const imgs = await renderAll(Number(o.res), o.quality / 100);
          const { PDFDocument } = await import('pdf-lib');
          const doc = await PDFDocument.create();
          doc.setTitle('Scanned document');
          for (const im of imgs) {
            const bytes = new Uint8Array(await im.blob.arrayBuffer());
            const e = im.blob.type === 'image/png' ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
            let pw = o.size === 'letter' ? 612 : 595.28;
            let ph = o.size === 'letter' ? 792 : 841.89;
            if (o.size === 'fit') {
              const s = 841.89 / Math.max(im.w, im.h);
              pw = im.w * s;
              ph = im.h * s;
            } else if (im.w > im.h) [pw, ph] = [ph, pw];
            const m = o.size === 'fit' ? 0 : (o.margin * 72) / 25.4;
            const s = Math.min((pw - 2 * m) / im.w, (ph - 2 * m) / im.h);
            doc.addPage([pw, ph]).drawImage(e, { x: (pw - im.w * s) / 2, y: (ph - im.h * s) / 2, width: im.w * s, height: im.h * s });
          }
          const blob = new Blob([(await doc.save()) as BlobPart], { type: 'application/pdf' });
          downloadBlob(blob, 'scan.pdf');
          toast(`Saved scan.pdf (${formatBytes(blob.size)})`);
        } catch (e: any) {
          toast(e?.message ?? String(e), 'error', 4500);
        } finally {
          renderStrip();
        }
      }),
  });
  const imgBtn = button('Download images', {
    icon: 'download',
    onClick: () =>
      busy(imgBtn, async () => {
        try {
          const imgs = await renderAll(5000, pdfOpts.values.quality / 100);
          const files = imgs.map((im, i) => ({ name: `scan-page-${String(i + 1).padStart(2, '0')}.${im.blob.type === 'image/png' ? 'png' : 'jpg'}`, data: im.blob }));
          if (files.length === 1) downloadBlob(files[0].data, files[0].name);
          else await downloadZip(files, 'scan-pages.zip');
        } catch (e: any) {
          toast(e?.message ?? String(e), 'error', 4500);
        } finally {
          renderStrip();
        }
      }),
  });
  const work = sideLayout(
    h('div', { class: 'tk-col' }, panel('Scan look', opts.el), panel('Export', h('div', { class: 'tk-col' }, pdfOpts.el, row(pdfBtn, imgBtn)))),
    h(
      'div',
      { class: 'tk-col' },
      panel(
        {
          title: 'Pages',
          actions: [
            button('', { size: 'sm', variant: 'ghost', icon: 'arrow-up', title: 'Move page earlier', onClick: () => move(-1) }),
            button('', { size: 'sm', variant: 'ghost', icon: 'arrow-down', title: 'Move page later', onClick: () => move(1) }),
            button('Remove', {
              size: 'sm',
              variant: 'ghost',
              icon: 'trash',
              onClick: () => {
                pages.splice(cur, 1);
                select(cur);
              },
            }),
          ],
        },
        strip,
        h('div', { style: 'margin-top:8px' }, status),
      ),
      h(
        'div',
        { class: 'tk-grid-2' },
        panel(
          'Drag corners to the page edges',
          previewBox(ed.view),
          h(
            'div',
            { style: 'margin-top:10px' },
            row(
              button('Find page', { size: 'sm', icon: 'sparkles', onClick: () => page() && reQuad(detectPage(page()!.small)) }),
              button('Whole photo', { size: 'sm', onClick: () => reQuad(copyQuad(FULL)) }),
            ),
          ),
        ),
        panel(
          'Scan',
          box,
          h(
            'div',
            { style: 'margin-top:10px' },
            row(
              button('Rotate 90°', {
                size: 'sm',
                icon: 'refresh-cw',
                onClick: () => {
                  const p = page();
                  if (p) p.turns = (p.turns + 1) % 4;
                  preview();
                },
              }),
            ),
          ),
        ),
      ),
    ),
  );
  work.hidden = true;
  const drop = dropzone({
    accept: IMAGE_ACCEPT,
    multiple: true,
    ctx,
    label: 'Drop photos of your pages, or click to take or choose them',
    hint: 'One photo per page, on a darker background if possible · Nothing is uploaded',
    onFiles: async (files) => {
      const first = pages.length;
      for (const f of files) {
        try {
          // Keep pages at a scan-like size so long documents fit in memory.
          const full = limited(await fileToCanvas(f), 3800);
          const small = limited(full, 1000);
          pages.push({ id: nextId++, name: f.name, full, small, quad: detectPage(small), turns: 0, look: { ...opts.values }, thumb: null });
        } catch (e: any) {
          toast(`${f.name}: ${e?.message ?? e}`, 'error', 4500);
        }
      }
      if (pages.length > first) select(first);
    },
  });
  root.append(stack(drop, work));
  return () => clearTimeout(timer);
};

export default { 'image-perspective-correct': perspective, 'document-scanner': scanner };
