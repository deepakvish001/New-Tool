/** Single-image editor shell with one live canvas that tools can click and drag on. */
import {
  h,
  stack,
  sideLayout,
  panel,
  row,
  button,
  busy,
  select,
  field,
  previewBox,
  setChildren,
  notice,
  toast,
  canvasToBlob,
  canEncode,
  downloadBlob,
  baseName,
  formatBytes,
  createCanvas,
  type Child,
} from '../../lib/ui';
import { renderOptions, type OptionSpec, type OptionValues, type RenderedOptions } from '../../lib/options';
import { decodeImage, decodedToCanvas, IMAGE_ACCEPT } from './_a-decode';
import { dropzone } from '../../lib/ui';
import { ctxOf, limited, type Pt } from './_pix-core';
import type { ToolContext, ToolMount } from '../types';

const MAX_PIXELS = 40e6;

/** Decode a file to a canvas, reducing extreme sizes that browsers cannot process. */
export async function fileToCanvas(file: File): Promise<HTMLCanvasElement> {
  const dec = await decodeImage(file);
  try {
    let { width: w, height: hh } = dec;
    if (dec.kind === 'SVG' && Math.max(w, hh) < 1000) {
      const s = 1000 / Math.max(w, hh);
      w = Math.round(w * s);
      hh = Math.round(hh * s);
    }
    if (w * hh > MAX_PIXELS) {
      const s = Math.sqrt(MAX_PIXELS / (w * hh));
      w = Math.round(w * s);
      hh = Math.round(hh * s);
    }
    return decodedToCanvas(dec, w, hh);
  } finally {
    dec.release();
  }
}

export interface EditorApi {
  /** Preview-size copy of the source. */
  src: HTMLCanvasElement;
  /** Full-size source. */
  full: HTMLCanvasElement;
  file: File | null;
  view: HTMLCanvasElement;
  opts: RenderedOptions | null;
  /** Redraw the preview on the next frame. */
  refresh(): void;
  /** Only repaint result + overlay without re-running render(). */
  repaint(): void;
  /** Run render() on the full-size image. */
  renderFull(): HTMLCanvasElement;
  /** Canvas pixels per CSS pixel, for constant-size handles. */
  k(): number;
}

export interface EditorConfig {
  options?: OptionSpec[];
  previewMax?: number;
  suffix?: string;
  format?: 'png' | 'jpeg' | 'webp';
  hint?: string;
  dropLabel?: string;
  previewTitle?: string;
  noExport?: boolean;
  setup?(api: EditorApi): {
    /** Elements above / below the options panel. */
    top?: Child[];
    bottom?: Child[];
    /** Extra buttons next to Download. */
    actions?: Child[];
    /** Elements under the preview. */
    below?: Child[];
  };
  onLoad?(api: EditorApi): void;
  onOption?(key: string, o: OptionValues, api: EditorApi): void;
  render(src: HTMLCanvasElement, o: OptionValues, info: { scale: number; preview: boolean; api: EditorApi }): HTMLCanvasElement;
  overlay?(g: CanvasRenderingContext2D, api: EditorApi): void;
  /** Pointer handlers use 0..1 image coordinates. Return true from down() to capture a drag. */
  down?(p: Pt, api: EditorApi, e: PointerEvent): boolean | void;
  move?(p: Pt, api: EditorApi, e: PointerEvent): void;
  hover?(p: Pt | null, api: EditorApi, e: PointerEvent): void;
  cursor?: string;
}

export function imageEditor(cfg: EditorConfig): ToolMount {
  return (root: HTMLElement, ctx: ToolContext) => {
    const view = createCanvas(1, 1);
    // Tools without pointer input must not block page scrolling on phones.
    view.style.touchAction = cfg.down ? 'none' : 'auto';
    view.style.cursor = cfg.cursor ?? 'default';
    let result: HTMLCanvasElement | null = null;
    let queued = false;
    const err = h('div');
    const info = h('div', { class: 'tk-hint' });
    const opts = cfg.options?.length
      ? renderOptions(
          cfg.options,
          (v, key) => {
            cfg.onOption?.(key, v, api);
            api.refresh();
          },
          { stack: true },
        )
      : null;
    const paint = () => {
      if (!result) return;
      if (view.width !== result.width || view.height !== result.height) {
        view.width = result.width;
        view.height = result.height;
      }
      const g = ctxOf(view);
      g.clearRect(0, 0, view.width, view.height);
      g.drawImage(result, 0, 0);
      cfg.overlay?.(g, api);
    };
    const api: EditorApi = {
      src: createCanvas(1, 1),
      full: createCanvas(1, 1),
      file: null,
      view,
      opts,
      k: () => view.width / Math.max(1, view.getBoundingClientRect().width || view.width),
      refresh() {
        if (queued || !api.file) return;
        queued = true;
        requestAnimationFrame(() => {
          queued = false;
          try {
            result = cfg.render(api.src, opts?.values ?? {}, { scale: api.src.width / api.full.width, preview: true, api });
            paint();
            setChildren(err);
          } catch (e: any) {
            setChildren(err, notice(e?.message ?? String(e), 'error'));
          }
        });
      },
      repaint: paint,
      renderFull: () => cfg.render(api.full, opts?.values ?? {}, { scale: 1, preview: false, api }),
    };
    const at = (e: PointerEvent): Pt => {
      const r = view.getBoundingClientRect();
      return [(e.clientX - r.left) / Math.max(1, r.width), (e.clientY - r.top) / Math.max(1, r.height)];
    };
    let dragging = false;
    view.addEventListener('pointerdown', (e) => {
      if (cfg.down?.(at(e), api, e)) {
        dragging = true;
        view.setPointerCapture(e.pointerId);
        e.preventDefault();
      }
    });
    view.addEventListener('pointermove', (e) => {
      if (dragging) cfg.move?.(at(e), api, e);
      else cfg.hover?.(at(e), api, e);
    });
    const end = () => (dragging = false);
    view.addEventListener('pointerup', end);
    view.addEventListener('pointercancel', end);
    view.addEventListener('pointerleave', (e) => cfg.hover?.(null, api, e));

    const fmtSel = select(
      [
        { value: 'png', label: 'PNG (lossless)' },
        { value: 'jpeg', label: 'JPG (smaller)' },
        { value: 'webp', label: 'WebP' },
      ],
      { value: cfg.format ?? 'png' },
    );
    const dl = button('Download', {
      variant: 'primary',
      icon: 'download',
      onClick: () =>
        busy(dl, async () => {
          try {
            // Let the button show its busy state before heavy work.
            await new Promise((r) => setTimeout(r, 20));
            const { blob, ext } = await encodeAs(api.renderFull(), fmtSel.value as any);
            const name = `${baseName(api.file?.name ?? 'image')}${cfg.suffix ?? '-edited'}.${ext}`;
            downloadBlob(blob, name);
            toast(`Saved ${name} (${formatBytes(blob.size)})`);
          } catch (e: any) {
            toast(e?.message ?? String(e), 'error', 4500);
          }
        }),
    });
    const extra = cfg.setup?.(api) ?? {};
    const side = h(
      'div',
      { class: 'tk-col' },
      ...(extra.top ?? []),
      opts ? panel('Settings', opts.el) : null,
      ...(extra.bottom ?? []),
      cfg.noExport ? null : panel('Export', h('div', { class: 'tk-col' }, field('Format', fmtSel), row(dl, ...(extra.actions ?? [])))),
    );
    const main = h(
      'div',
      { class: 'tk-col' },
      panel(cfg.previewTitle ?? 'Preview', previewBox(view), h('div', { style: 'margin-top:8px' }, info), err),
      ...(extra.below ?? []),
    );
    const work = sideLayout(side, main);
    work.hidden = true;
    const drop = dropzone({
      accept: IMAGE_ACCEPT,
      ctx,
      label: cfg.dropLabel ?? 'Drop an image here or click to choose',
      hint: cfg.hint ?? 'JPG, PNG, WebP, HEIC, SVG and more · Paste with Ctrl+V · Your image never leaves your device',
      onFiles: async ([f]) => {
        try {
          const full = await fileToCanvas(f);
          api.full = full;
          api.src = limited(full, cfg.previewMax ?? 1200);
          api.file = f;
          work.hidden = false;
          drop.classList.add('compact');
          info.textContent = `${f.name} · ${full.width} × ${full.height} px · ${formatBytes(f.size)}`;
          cfg.onLoad?.(api);
          api.refresh();
        } catch (e: any) {
          toast(`${f.name}: ${e?.message ?? e}`, 'error', 4500);
        }
      },
    });
    root.append(stack(drop, work));
  };
}

export async function encodeAs(c: HTMLCanvasElement, fmt: 'png' | 'jpeg' | 'webp', quality = 0.92): Promise<{ blob: Blob; ext: string }> {
  let type = fmt === 'jpeg' ? 'image/jpeg' : fmt === 'webp' ? 'image/webp' : 'image/png';
  if (fmt === 'webp' && !(await canEncode(type))) {
    toast('This browser cannot write WebP files, so a PNG was saved instead.', 'error', 4000);
    type = 'image/png';
  }
  let out = c;
  if (type === 'image/jpeg') {
    out = createCanvas(c.width, c.height);
    const g = ctxOf(out);
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(c, 0, 0);
  }
  const blob = await canvasToBlob(out, type, quality);
  return { blob, ext: type === 'image/jpeg' ? 'jpg' : type === 'image/webp' ? 'webp' : 'png' };
}

/** A round drag handle that stays visible on light and dark images. */
export function handle(g: CanvasRenderingContext2D, x: number, y: number, r: number, k: number, fill = '#ffffff') {
  g.beginPath();
  g.arc(x, y, r * k, 0, Math.PI * 2);
  g.fillStyle = fill;
  g.fill();
  g.lineWidth = 2 * k;
  g.strokeStyle = '#1f6feb';
  g.stroke();
}

/** Design canvas without an input photo (optional background photo): options on the left, live canvas on the right. */
export function designer(cfg: {
  options: OptionSpec[];
  photo?: boolean;
  photoLabel?: string;
  filename: (o: OptionValues) => string;
  onOption?: (key: string, o: OptionValues, set: (k: string, v: any) => void) => void;
  draw: (o: OptionValues, photo: HTMLCanvasElement | null) => HTMLCanvasElement | Promise<HTMLCanvasElement>;
  extra?: (api: { values: OptionValues; photo: () => HTMLCanvasElement | null }) => Child[];
  note?: string;
}): ToolMount {
  return (root, ctx) => {
    let photo: HTMLCanvasElement | null = null;
    let current: HTMLCanvasElement | null = null;
    let seq = 0;
    let timer = 0;
    const box = previewBox();
    const info = h('div', { class: 'tk-hint' });
    const err = h('div');
    async function run() {
      const my = ++seq;
      try {
        const c = await cfg.draw(opts.values, photo);
        if (my !== seq) return;
        current = c;
        setChildren(box, c);
        setChildren(err);
        info.textContent = `${c.width} × ${c.height} px`;
      } catch (e: any) {
        if (my === seq) setChildren(err, notice(e?.message ?? String(e), 'warn'));
      }
    }
    const opts = renderOptions(
      cfg.options,
      (v, key) => {
        cfg.onOption?.(key, v, (k, val) => opts.set(k, val));
        clearTimeout(timer);
        timer = window.setTimeout(run, 60);
      },
      { stack: true },
    );
    const save = (label: string, fmt: 'png' | 'jpeg', primary: boolean) => {
      const b = button(label, {
        variant: primary ? 'primary' : 'secondary',
        icon: 'download',
        onClick: () =>
          busy(b, async () => {
            if (!current) return void toast('Nothing to download yet', 'error');
            const { blob, ext } = await encodeAs(current, fmt);
            downloadBlob(blob, `${cfg.filename(opts.values)}.${ext}`);
          }),
      });
      return b;
    };
    const clear = button('Remove photo', {
      size: 'sm',
      variant: 'ghost',
      icon: 'trash',
      onClick: () => {
        photo = null;
        clear.hidden = true;
        void run();
      },
    });
    clear.hidden = true;
    const drop = cfg.photo
      ? dropzone({
          accept: IMAGE_ACCEPT,
          ctx,
          compact: true,
          label: cfg.photoLabel ?? 'Add a background photo (optional)',
          hint: 'The photo stays on your device',
          onFiles: async ([f]) => {
            try {
              photo = limited(await fileToCanvas(f), 3000);
              clear.hidden = false;
              void run();
            } catch (e: any) {
              toast(`${f.name}: ${e?.message ?? e}`, 'error', 4500);
            }
          },
        })
      : null;
    root.append(
      stack(
        sideLayout(
          h('div', { class: 'tk-col' }, drop ? h('div', { class: 'tk-col' }, drop, clear) : null, panel('Design', opts.el)),
          h(
            'div',
            { class: 'tk-col' },
            panel({ title: 'Preview', actions: [save('PNG', 'png', true), save('JPG', 'jpeg', false)] }, box, h('div', { style: 'margin-top:8px' }, info), err),
            cfg.note ? h('div', { class: 'tk-hint' }, cfg.note) : null,
            ...(cfg.extra?.({ values: opts.values, photo: () => photo }) ?? []),
          ),
        ),
      ),
    );
    void run();
    return () => clearTimeout(timer);
  };
}

/** Draw a photo so it covers a rectangle (like CSS object-fit: cover). */
export function drawCover(g: CanvasRenderingContext2D, img: HTMLCanvasElement, x: number, y: number, w: number, hh: number, px = 0.5, py = 0.5, zoom = 1) {
  const s = Math.max(w / img.width, hh / img.height) * zoom;
  const sw = w / s;
  const sh = hh / s;
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, (img.width - sw) * px, (img.height - sh) * py, sw, sh, x, y, w, hh);
}
