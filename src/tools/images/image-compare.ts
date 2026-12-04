import { h, stack, panel, button, setChildren, createCanvas, dropzone, toast, tabs, downloadBlob, canvasToBlob, notice, statGrid, fmt } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import type { ToolMount } from '../types';
import { decodeImage, decodedToCanvas, IMAGE_ACCEPT, type Decoded } from './_a-decode';
import { ctx2d, hexToRgb } from './_a-img';
import { ensureStyles, compareSlider } from './_a-ui';

const mount: ToolMount = (root, ctx) => {
  ensureStyles();
  const slots: ({ file: File; dec: Decoded } | null)[] = [null, null];
  let A: HTMLCanvasElement | null = null;
  let B: HTMLCanvasElement | null = null;
  let mode = 'slider';
  let blinkTimer: ReturnType<typeof setInterval> | null = null;
  const opts = renderOptions(
    [
      { key: 'threshold', label: 'Ignore differences below', type: 'range', min: 0, max: 100, default: 8, unit: '', hint: 'Raise it to ignore JPEG noise and tiny color shifts.' },
      { key: 'color', label: 'Highlight color', type: 'color', default: '#ff1f5a' },
      {
        key: 'view',
        label: 'Show',
        type: 'segmented',
        options: [
          { value: 'highlight', label: 'Highlight on image' },
          { value: 'raw', label: 'Raw difference' },
        ],
        default: 'highlight',
      },
      { key: 'opacity', label: 'Top image opacity', type: 'range', min: 0, max: 100, default: 50, unit: '%' },
    ],
    () => render(),
    { stack: true },
  );
  const view = h('div', { class: 'ia-view', style: 'min-height:320px' });
  const stats = statGrid();
  const note = h('div');
  const labels = ['Image A (before)', 'Image B (after)'];
  const slotEls = [0, 1].map((i) => {
    const thumb = h('div', { class: 'ia-mini' }, 'No image yet');
    const dz = dropzone({
      accept: IMAGE_ACCEPT,
      multiple: true,
      paste: false,
      compact: true,
      label: labels[i],
      hint: 'Drop or click to choose',
      ctx: i === 0 ? ctx : undefined,
      onFiles: (files) => void load(i, files),
    });
    return { dz, thumb };
  });
  async function load(i: number, files: File[]) {
    for (let k = 0; k < files.length && i + k < 2; k++) {
      const f = files[k];
      try {
        slots[i + k]?.dec.release();
        slots[i + k] = { file: f, dec: await decodeImage(f) };
        setChildren(slotEls[i + k].thumb, h('span', null, `${f.name} · ${slots[i + k]!.dec.width} × ${slots[i + k]!.dec.height}`));
      } catch (e: any) {
        toast(`${f.name}: ${e?.message ?? e}`, 'error');
      }
    }
    prepare();
  }
  const onPaste = (e: ClipboardEvent) => {
    const t = e.target as HTMLElement;
    if (!root.isConnected || (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA'))) return;
    const files = [...(e.clipboardData?.files ?? [])];
    if (!files.length) return;
    e.preventDefault();
    void load(slots[0] ? 1 : 0, files);
  };
  document.addEventListener('paste', onPaste);
  ctx.signal.addEventListener('abort', () => document.removeEventListener('paste', onPaste));

  function prepare() {
    if (!slots[0] || !slots[1]) {
      setChildren(view, h('div', { class: 'tk-hint' }, slots[0] ? 'Now add image B.' : 'Add two images to compare them.'));
      return;
    }
    const a = slots[0].dec;
    const b = slots[1].dec;
    const s = Math.min(1, 2000 / Math.max(a.width, a.height));
    const w = Math.round(a.width * s);
    const hh = Math.round(a.height * s);
    A = decodedToCanvas(a, w, hh);
    B = decodedToCanvas(b, w, hh);
    setChildren(note, a.width !== b.width || a.height !== b.height ? notice(`The images have different sizes (${a.width} × ${a.height} vs ${b.width} × ${b.height}). Image B is stretched to match A.`, 'warn') : null);
    render();
  }

  function diff() {
    const w = A!.width;
    const hh = A!.height;
    const da = ctx2d(A!, true).getImageData(0, 0, w, hh).data;
    const db = ctx2d(B!, true).getImageData(0, 0, w, hh).data;
    const out = createCanvas(w, hh);
    const g = ctx2d(out);
    const img = g.createImageData(w, hh);
    const o = img.data;
    const th = (opts.values.threshold / 100) * 255;
    const [hr, hg, hb] = hexToRgb(opts.values.color);
    let changed = 0;
    let se = 0;
    let x0 = w,
      y0 = hh,
      x1 = -1,
      y1 = -1;
    for (let i = 0, p = 0; p < da.length; i++, p += 4) {
      const dr = Math.abs(da[p] - db[p]);
      const dg = Math.abs(da[p + 1] - db[p + 1]);
      const dbb = Math.abs(da[p + 2] - db[p + 2]);
      const da2 = Math.abs(da[p + 3] - db[p + 3]);
      const m = Math.max(dr, dg, dbb, da2);
      se += (dr * dr + dg * dg + dbb * dbb) / 3;
      const hit = m > th;
      if (hit) {
        changed++;
        const x = i % w;
        const y = (i / w) | 0;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
      if (opts.values.view === 'raw') {
        o[p] = Math.min(255, dr * 4);
        o[p + 1] = Math.min(255, dg * 4);
        o[p + 2] = Math.min(255, dbb * 4);
        o[p + 3] = 255;
      } else {
        const l = (0.299 * da[p] + 0.587 * da[p + 1] + 0.114 * da[p + 2]) * 0.35 + 255 * 0.55;
        o[p] = hit ? hr : l;
        o[p + 1] = hit ? hg : l;
        o[p + 2] = hit ? hb : l;
        o[p + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    if (x1 >= 0 && opts.values.view !== 'raw') {
      g.strokeStyle = opts.values.color;
      g.lineWidth = Math.max(2, w / 400);
      g.setLineDash([8, 6]);
      g.strokeRect(x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8);
    }
    const n = w * hh;
    const mse = se / n;
    return { out, pct: (changed / n) * 100, psnr: mse ? 10 * Math.log10((255 * 255) / mse) : Infinity, box: x1 >= 0 ? { x0, y0, x1, y1 } : null };
  }

  let lastDiff: HTMLCanvasElement | null = null;
  function render() {
    if (blinkTimer) clearInterval(blinkTimer);
    blinkTimer = null;
    if (!A || !B) return;
    thresholdFields(mode);
    const d = diff();
    lastDiff = d.out;
    stats.update([
      { label: 'Pixels changed', value: `${fmt(d.pct, d.pct < 1 ? 3 : 1)}%` },
      { label: 'Similarity (PSNR)', value: Number.isFinite(d.psnr) ? `${fmt(d.psnr, 1)} dB` : 'Identical' },
      { label: 'Changed area', value: d.box ? `${d.box.x1 - d.box.x0 + 1} × ${d.box.y1 - d.box.y0 + 1}` : 'None' },
    ]);
    const fit = (c: HTMLCanvasElement) => {
      c.style.maxWidth = '100%';
      c.style.maxHeight = '62vh';
      return c;
    };
    const copy = (c: HTMLCanvasElement) => {
      const n = createCanvas(c.width, c.height);
      ctx2d(n).drawImage(c, 0, 0);
      return fit(n);
    };
    if (mode === 'slider') setChildren(view, compareSlider(copy(A), copy(B), { beforeLabel: 'A', afterLabel: 'B' }));
    else if (mode === 'side')
      setChildren(
        view,
        h(
          'div',
          { class: 'tk-grid-2', style: 'width:100%;align-items:center' },
          h('div', { class: 'tk-col', style: 'gap:4px;align-items:center' }, h('span', { class: 'tk-label' }, 'A'), copy(A)),
          h('div', { class: 'tk-col', style: 'gap:4px;align-items:center' }, h('span', { class: 'tk-label' }, 'B'), copy(B)),
        ),
      );
    else if (mode === 'diff') setChildren(view, fit(d.out));
    else if (mode === 'onion') {
      const c = createCanvas(A.width, A.height);
      const g = ctx2d(c);
      g.drawImage(A, 0, 0);
      g.globalAlpha = opts.values.opacity / 100;
      g.drawImage(B, 0, 0);
      setChildren(view, fit(c));
    } else if (mode === 'blink') {
      const ca = copy(A);
      const cb = copy(B);
      let on = false;
      setChildren(view, ca);
      blinkTimer = setInterval(() => {
        on = !on;
        setChildren(view, on ? cb : ca);
      }, 600);
    }
  }
  ctx.signal.addEventListener('abort', () => blinkTimer && clearInterval(blinkTimer));
  function thresholdFields(m: string) {
    const fields = opts.el.querySelectorAll<HTMLElement>(':scope > .tk-field');
    fields.forEach((f, i) => (f.hidden = m === 'diff' ? i === 3 : m === 'onion' ? i !== 3 : i !== 0));
  }
  const modeTabs = tabs(
    [
      { id: 'slider', label: 'Slider' },
      { id: 'side', label: 'Side by side' },
      { id: 'diff', label: 'Difference' },
      { id: 'onion', label: 'Overlay' },
      { id: 'blink', label: 'Blink' },
    ],
    {
      value: mode,
      onChange: (id) => {
        mode = id;
        render();
      },
    },
  );
  const swap = button('Swap A and B', {
    size: 'sm',
    icon: 'arrow-left-right',
    onClick: () => {
      slots.reverse();
      slotEls.forEach((s, i) => setChildren(s.thumb, slots[i] ? `${slots[i]!.file.name} · ${slots[i]!.dec.width} × ${slots[i]!.dec.height}` : 'No image yet'));
      prepare();
    },
  });
  const saveDiff = button('Download difference', {
    size: 'sm',
    icon: 'download',
    onClick: async () => {
      if (!lastDiff) return toast('Add two images first', 'error');
      downloadBlob(await canvasToBlob(lastDiff), 'image-difference.png');
    },
  });
  root.append(
    stack(
      h('div', { class: 'tk-grid-2' }, ...slotEls.map((s) => h('div', { class: 'tk-col', style: 'gap:6px' }, s.dz, s.thumb))),
      h('div', { class: 'tk-side' }, panel('Options', opts.el, h('div', { class: 'tk-row', style: 'margin-top:12px' }, swap, saveDiff)), panel(null, modeTabs, note, h('div', { style: 'margin-top:12px' }, view), h('div', { style: 'margin-top:12px' }, stats))),
    ),
  );
  thresholdFields(mode);
  prepare();
};

export default mount;
