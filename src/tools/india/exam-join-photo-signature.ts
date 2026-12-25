/** Photo and signature combined in one JPG of an exact size and KB range. */
import { h, stack, panel, button, dropzone, notice, previewBox, setChildren, statGrid, createCanvas, debounce, downloadBlob, toast, clamp, formatBytes } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import type { ToolMount } from '../types';
import { decodeImage, decodedToCanvas, IMAGE_ACCEPT } from '../images/_a-decode';
import { alphaBounds, cropCanvas, ctx2d, resizeHQ } from '../images/_a-img';
import { composeOver, extractInk } from '../images/_a-bg';
import { dmy, drawStrip, encodeToRange, kb, safeBand, todayIso } from './_exam-engine';

async function toBase(file: File): Promise<HTMLCanvasElement> {
  const dec = await decodeImage(file);
  try {
    const s = Math.min(1, 2400 / Math.max(dec.width, dec.height));
    return decodedToCanvas(dec, Math.max(1, Math.round(dec.width * s)), Math.max(1, Math.round(dec.height * s)));
  } finally {
    dec.release();
  }
}

/** Signature on pure white, trimmed to the ink. */
function cleanSignature(src: HTMLCanvasElement): HTMLCanvasElement {
  const s = Math.min(1, 1400 / Math.max(src.width, src.height));
  const small = s < 1 ? resizeHQ(src, src.width * s, src.height * s) : src;
  const ink = extractInk(small, { sensitivity: 0.5, smooth: 0.4, fixLight: true, color: null });
  const b = alphaBounds(ink, 90);
  if (!b) return small;
  const pad = Math.round(Math.max(b.w, b.h) * 0.04) + 2;
  const x = Math.max(0, b.x - pad);
  const y = Math.max(0, b.y - pad);
  return composeOver(cropCanvas(ink, x, y, Math.min(ink.width - x, b.w + pad * 2), Math.min(ink.height - y, b.h + pad * 2)), '#ffffff');
}

const mount: ToolMount = (root, ctx) => {
  let photo: HTMLCanvasElement | null = null;
  let signature: HTMLCanvasElement | null = null;
  let cleaned: HTMLCanvasElement | null = null;
  let out: Blob | null = null;
  let url = '';
  let seq = 0;

  const opts = renderOptions(
    [
      { key: 'layout', label: 'Layout', type: 'segmented', default: 'below', options: [{ value: 'below', label: 'Signature below' }, { value: 'side', label: 'Side by side' }] },
      { key: 'w', label: 'Width (px)', type: 'number', min: 50, max: 4000, step: 1, default: 420, width: 'sm' },
      { key: 'h', label: 'Height (px)', type: 'number', min: 50, max: 4000, step: 1, default: 700, width: 'sm' },
      { key: 'minKB', label: 'Min KB', type: 'number', min: 0, default: 20, width: 'sm' },
      { key: 'maxKB', label: 'Max KB', type: 'number', min: 1, default: 100, width: 'sm' },
      { key: 'share', label: 'Photo share', type: 'range', min: 40, max: 90, default: 76, unit: '%' },
      { key: 'zoom', label: 'Photo zoom', type: 'range', min: 100, max: 300, default: 100, unit: '%' },
      { key: 'px', label: 'Photo left / right', type: 'range', min: 0, max: 100, default: 50, unit: '%' },
      { key: 'py', label: 'Photo up / down', type: 'range', min: 0, max: 100, default: 25, unit: '%' },
      { key: 'clean', label: 'Clean signature paper to white', type: 'checkbox', default: true },
      { key: 'border', label: 'Thin border around both', type: 'checkbox', default: false },
      { key: 'strip', label: 'Add name and date', type: 'checkbox', default: false },
      { key: 'name', label: 'Name', type: 'text', placeholder: 'As on your application', showIf: (v) => !!v.strip },
      { key: 'date', label: 'Date', type: 'date', default: todayIso(), showIf: (v) => !!v.strip },
    ],
    () => schedule(),
    { stack: true },
  );
  const view = h('img', { alt: 'Joined photo and signature' }) as HTMLImageElement;
  const info = h('div', { class: 'tk-col' }, notice('Add a photo and a signature to see the joined image.', 'info'));
  const dl = button('Download JPG', { variant: 'primary', icon: 'download', onClick: () => out && downloadBlob(out, 'photo-and-signature.jpg') });
  dl.disabled = true;
  const box = previewBox(view, true);
  box.hidden = true;

  function render(): HTMLCanvasElement {
    const v = opts.values;
    if (![v.w, v.h].every((n) => Number.isFinite(n) && n >= 50 && n <= 4000)) throw new Error('Enter a width and height between 50 and 4000 pixels.');
    const W = Math.round(v.w);
    const H = Math.round(v.h);
    const c = createCanvas(W, H);
    const g = ctx2d(c);
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, W, H);
    g.imageSmoothingQuality = 'high';
    const lines = v.strip ? [String(v.name || '').trim(), v.date ? dmy(String(v.date)) : ''].filter(Boolean) : [];
    const side = v.layout === 'side';
    const strip = lines.length ? Math.round(H * (side ? 0.16 : 0.12)) : 0;
    const main = H - strip;
    const share = clamp(v.share, 40, 90) / 100;
    const P = side ? { x: 0, y: 0, w: Math.round(W * share), h: main } : { x: 0, y: 0, w: W, h: Math.round(main * share) };
    // The name strip sits between photo and signature when they are stacked.
    const S = side ? { x: P.w, y: 0, w: W - P.w, h: main } : { x: 0, y: P.h + strip, w: W, h: main - P.h };
    const p = photo!;
    const k = Math.max(P.w / p.width, P.h / p.height) * (v.zoom / 100);
    const cw = P.w / k;
    const ch = P.h / k;
    const crop = cropCanvas(p, (p.width - cw) * (v.px / 100), (p.height - ch) * (v.py / 100), Math.max(1, cw), Math.max(1, ch));
    g.drawImage(resizeHQ(crop, P.w, P.h), P.x, P.y);
    if (v.clean) cleaned ??= cleanSignature(signature!);
    const s = v.clean ? cleaned! : signature!;
    const pad = Math.round(Math.min(S.w, S.h) * 0.07);
    const sk = Math.min((S.w - pad * 2) / s.width, (S.h - pad * 2) / s.height);
    const si = resizeHQ(s, Math.max(1, s.width * sk), Math.max(1, s.height * sk));
    g.drawImage(si, Math.round(S.x + (S.w - si.width) / 2), Math.round(S.y + (S.h - si.height) / 2));
    if (strip) drawStrip(g, 0, side ? main : P.h, W, strip, lines);
    if (v.border) {
      g.strokeStyle = '#000000';
      g.lineWidth = Math.max(1, Math.round(Math.min(W, H) / 300));
      const o = g.lineWidth / 2;
      g.strokeRect(P.x + o, P.y + o, P.w - g.lineWidth, P.h - g.lineWidth);
      g.strokeRect(S.x + o, S.y + o, S.w - g.lineWidth, S.h - g.lineWidth);
    }
    return c;
  }
  async function update() {
    if (!photo || !signature) return;
    const my = ++seq;
    try {
      const v = opts.values;
      const min = Number.isFinite(v.minKB) ? Math.max(0, v.minKB) : 0;
      if (!(v.maxKB > 0)) throw new Error('Enter the maximum file size in KB.');
      if (min > v.maxKB) throw new Error('The minimum KB is larger than the maximum KB.');
      const c = render();
      const { lo, hi } = safeBand(min, v.maxKB);
      const r = await encodeToRange(c, lo, hi, 200);
      if (my !== seq) return;
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(r.blob);
      view.src = url;
      box.hidden = false;
      out = r.ok ? r.blob : null;
      setChildren(
        info,
        statGrid([{ label: 'Size', value: `${c.width} × ${c.height} px` }, { label: 'File size', value: kb(r.blob.size) }, { label: 'KB limit', value: r.ok ? 'Pass' : 'Fail' }, { label: 'JPEG quality', value: `${Math.round(r.quality * 100)}%` }]),
        !r.ok && notice(`Even the lowest quality is above ${v.maxKB} KB. Use fewer pixels or a higher limit.`, 'error'),
      );
    } catch (e: any) {
      if (my !== seq) return;
      out = null;
      setChildren(info, notice(e?.message ?? String(e), 'error'));
    }
    dl.disabled = !out;
  }
  const schedule = debounce(() => void update(), 140);

  const loader = (what: 'photo' | 'signature', first: boolean) => {
    const status = h('div', { class: 'tk-hint' });
    const drop = dropzone({
      accept: IMAGE_ACCEPT,
      // Two files dropped at once: first is the photo, second the signature.
      multiple: first,
      compact: true,
      ctx: first ? ctx : undefined,
      paste: first ? undefined : false,
      label: what === 'photo' ? '1. Drop your photo' : '2. Drop your signature',
      hint: first ? 'JPG, PNG, WebP or HEIC. Stays on your device' : 'A photo of your signature on white paper',
      onFiles: async (files) => {
        await load(what, files[0], status);
        if (first && files[1]) await load('signature', files[1], sig.status);
      },
    });
    return { el: h('div', { class: 'tk-col', style: 'gap:6px' }, drop, status), status };
  };
  async function load(what: 'photo' | 'signature', f: File, status: HTMLElement) {
    try {
      const c = await toBase(f);
      if (what === 'photo') photo = c;
      else {
        signature = c;
        cleaned = null;
      }
      status.textContent = `${f.name} · ${c.width} × ${c.height} px · ${formatBytes(f.size)}`;
      schedule();
    } catch (e: any) {
      toast(`${f.name}: ${e?.message ?? e}`, 'error', 4500);
    }
  }
  const sig = loader('signature', false);
  const pho = loader('photo', true);
  ctx.signal.addEventListener('abort', () => url && URL.revokeObjectURL(url));
  root.append(
    stack(
      h('div', { class: 'tk-grid-2' }, pho.el, sig.el),
      h('div', { class: 'tk-side' }, panel('Settings', opts.el), panel({ title: 'Joined image', actions: [dl] }, box, info)),
    ),
  );
};
export default mount;
