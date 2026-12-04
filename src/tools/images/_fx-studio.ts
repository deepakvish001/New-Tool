/**
 * "Effect studio": a gallery-driven image editor used by Image Effects and Image Filters.
 * Drop images, pick an effect from the thumbnail strip, tweak it, compare, export (batch + ZIP).
 */
import type { ToolMount } from '../types';
import type { OptionSpec, OptionValues } from '../../lib/options';
import { renderOptions, defaultsOf } from '../../lib/options';
import {
  h,
  stack,
  panel,
  row,
  button,
  busy,
  dropzone,
  loadImage,
  imageToCanvas,
  setChildren,
  toast,
  icon,
  downloadBlob,
  downloadZip,
  formatBytes,
  progressBar,
  notice,
  range,
  baseName,
} from '../../lib/ui';
import type { EffectDef } from './_fx-effects';
import { cloneCanvas, mixCanvas, scaleSmooth } from './_fx-core';
import { compareView, exportControls, galleryCard, idleQueue, copyCanvas, previewColumn } from './_fx-ui';

export interface StudioConfig {
  items: EffectDef[];
  defaultId: string;
  galleryTitle: string;
  /** Global strength slider (mix with original). */
  strength?: boolean;
  /** Extra options applied after the effect (e.g. fine-tune sliders). */
  extraTitle?: string;
  extraOptions?: OptionSpec[];
  post?: (c: HTMLCanvasElement, o: OptionValues, s: number) => HTMLCanvasElement;
  suffix: (id: string) => string;
  previewMax?: number;
  /** Optional explanation shown under the selected item's name. */
  note?: (id: string) => string;
}

type Item = { file: File; img: HTMLImageElement; url: string; prev?: HTMLCanvasElement; thumb?: HTMLCanvasElement };

export function effectStudio(cfg: StudioConfig): ToolMount {
  return (root, ctx) => {
    let items: Item[] = [];
    let current = 0;
    let activeId = cfg.defaultId;
    const saved: Record<string, OptionValues> = {};
    let strength = 100;
    const defMap = new Map(cfg.items.map((d) => [d.id, d]));
    const def = () => defMap.get(activeId) ?? cfg.items[0];

    // ---------- option panels
    const optsHost = h('div');
    const optTitle = h('span');
    const optNote = h('div', { class: 'tk-hint', style: 'margin:-4px 0 10px' });
    let opts: ReturnType<typeof renderOptions> | null = null;
    function buildOptions() {
      const d = def();
      optTitle.textContent = d.name;
      optNote.textContent = cfg.note?.(d.id) ?? '';
      optNote.hidden = !optNote.textContent;
      opts = d.options.length ? renderOptions(d.options, () => schedule(), { stack: true, initial: saved[d.id] }) : null;
      if (opts) saved[d.id] = opts.values;
      const resetBtn = d.options.length
        ? button('Reset', {
            size: 'sm',
            variant: 'ghost',
            icon: 'rotate-ccw',
            onClick: () => {
              delete saved[d.id];
              buildOptions();
              schedule();
            },
          })
        : null;
      setChildren(
        optsHost,
        opts ? opts.el : h('div', { class: 'tk-hint' }, 'This look has no extra settings. Use Strength to blend it with your photo.'),
        resetBtn ? h('div', { style: 'margin-top:8px' }, resetBtn) : null,
      );
    }
    const strVal = h('span', { class: 'tk-val' }, '100%');
    const strRange = range({
      min: 0,
      max: 100,
      value: 100,
      onInput: (v) => {
        strength = v;
        strVal.textContent = v + '%';
        schedule();
      },
    });
    const strengthField = cfg.strength
      ? h('div', { class: 'tk-field', style: 'margin-top:12px' }, h('span', { class: 'tk-label' }, 'Strength', strVal), strRange)
      : null;
    const extra = cfg.extraOptions?.length ? renderOptions(cfg.extraOptions, () => schedule(), { stack: true }) : null;
    const resetExtra = extra
      ? button('Reset', {
          size: 'sm',
          variant: 'ghost',
          icon: 'rotate-ccw',
          onClick: () => {
            for (const [k, v] of Object.entries(defaultsOf(cfg.extraOptions!))) extra.set(k, v);
            schedule();
          },
        })
      : null;

    // ---------- export
    const exp = exportControls({ sameAs: true });
    const dlOne = button('Download', { variant: 'primary', icon: 'download', onClick: () => busy(dlOne, downloadCurrent, 'Rendering…') });
    const dlAll = button('Download all (ZIP)', { icon: 'file-archive', onClick: () => busy(dlAll, downloadAll, 'Rendering…') });
    const copyBtn = button('Copy', { icon: 'copy', onClick: () => busy(copyBtn, async () => void (await copyCanvas(await renderFull(items[current])))) });
    const prog = progressBar();
    prog.hidden = true;

    // ---------- preview
    const cmp = compareView();
    const status = h('div', { class: 'tk-hint', style: 'min-height:1.2em' });
    const err = h('div');
    const thumbs = h('div', { class: 'tk-thumbs' });
    const clearBtn = button('Clear', { size: 'sm', variant: 'ghost', icon: 'trash', onClick: () => setItems([]) });

    // ---------- gallery strip
    const strip = h('div', {
      style:
        'display:grid;grid-auto-flow:column;grid-auto-columns:96px;gap:8px;overflow-x:auto;padding:2px 2px 8px;scroll-snap-type:x proximity',
    });
    const cards = new Map<string, ReturnType<typeof galleryCard>>();
    for (const d of cfg.items) {
      const card = galleryCard(d.name, () => select(d.id));
      card.el.style.scrollSnapAlign = 'start';
      cards.set(d.id, card);
      strip.append(card.el);
    }
    const queue = idleQueue();

    function select(id: string) {
      if (!defMap.has(id)) return;
      activeId = id;
      for (const [k, c] of cards) c.setSelected(k === id);
      buildOptions();
      schedule();
    }

    // ---------- images
    const drop = dropzone({
      accept: 'image/*',
      multiple: true,
      ctx,
      label: 'Drop images here or click to choose',
      hint: 'PNG, JPEG, WebP, GIF, BMP, AVIF · Paste with Ctrl+V · Images never leave your device',
      onFiles: (f) => addFiles(f),
    });
    async function addFiles(files: File[]) {
      const loaded: Item[] = [];
      for (const f of files) {
        try {
          const img = await loadImage(f);
          loaded.push({ file: f, img, url: img.src });
        } catch (e: any) {
          toast(`${f.name}: ${e.message}`, 'error', 4000);
        }
      }
      if (loaded.length) {
        const wasEmpty = items.length === 0;
        setItems([...items, ...loaded]);
        if (wasEmpty) current = 0;
      }
    }
    function setItems(list: Item[]) {
      for (const it of items) if (!list.includes(it)) URL.revokeObjectURL(it.url);
      items = list;
      current = Math.min(current, Math.max(0, items.length - 1));
      workspace.hidden = items.length === 0;
      drop.classList.toggle('compact', items.length > 0);
      renderThumbs();
      if (items.length) {
        exp.setFile(items[current].file);
        refreshGallery();
        schedule();
      }
    }
    function renderThumbs() {
      thumbs.hidden = items.length < 2;
      dlAll.hidden = items.length < 2;
      setChildren(
        thumbs,
        items.map((it, i) =>
          h(
            'div',
            {
              class: 'tk-thumb',
              'aria-selected': String(i === current),
              title: it.file.name,
              onClick: () => {
                current = i;
                exp.setFile(it.file);
                renderThumbs();
                refreshGallery();
                schedule();
              },
            },
            h('div', { class: 'tk-thumb-img' }, h('img', { src: it.url, alt: '' })),
            h('div', { class: 'tk-thumb-name' }, it.file.name),
            h(
              'button',
              {
                class: 'tk-thumb-x',
                type: 'button',
                title: 'Remove',
                onClick: (e: Event) => {
                  e.stopPropagation();
                  setItems(items.filter((_, j) => j !== i));
                },
              },
              icon('x'),
            ),
          ),
        ),
      );
    }
    const natW = (it: Item) => it.img.naturalWidth || it.img.width || 512;
    const natH = (it: Item) => it.img.naturalHeight || it.img.height || 512;
    function previewSrc(it: Item) {
      if (!it.prev) {
        const max = cfg.previewMax ?? 1400;
        const w = natW(it), hh = natH(it);
        const k = Math.min(1, max / Math.max(w, hh));
        it.prev = k < 1 ? scaleSmooth(it.img, w * k, hh * k) : imageToCanvas(it.img, w, hh);
      }
      return it.prev;
    }
    function thumbSrc(it: Item) {
      if (!it.thumb) {
        const w = natW(it), hh = natH(it);
        const side = 168;
        const k = side / Math.min(w, hh);
        const full = scaleSmooth(it.img, Math.max(1, w * k), Math.max(1, hh * k));
        const c = document.createElement('canvas');
        c.width = side;
        c.height = side;
        c.getContext('2d')!.drawImage(full, (side - full.width) / 2, (side - full.height) / 2);
        it.thumb = c;
      }
      return it.thumb;
    }
    function refreshGallery() {
      const it = items[current];
      if (!it) return;
      const src = thumbSrc(it);
      const s = Math.max(src.width / natW(it), src.width / 640);
      queue.run(
        cfg.items.map((d) => () => {
          try {
            const out = d.apply(cloneCanvas(src), defaultsOf(d.options), s);
            cards.get(d.id)!.setThumb(out);
          } catch {
            /* ignore thumbnail failures */
          }
        }),
      );
    }

    function process(src: HTMLCanvasElement, s: number): HTMLCanvasElement {
      const d = def();
      let out = d.apply(cloneCanvas(src), opts?.values ?? defaultsOf(d.options), s);
      if (extra && cfg.post) out = cfg.post(out, extra.values, s);
      if (cfg.strength && strength < 100) out = mixCanvas(src, out, strength / 100);
      return out;
    }

    let seq = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    function schedule() {
      clearTimeout(timer);
      timer = setTimeout(renderPreview, 40);
    }
    async function renderPreview() {
      const it = items[current];
      if (!it) return;
      const my = ++seq;
      status.textContent = 'Rendering preview…';
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      if (my !== seq) return;
      try {
        const src = previewSrc(it);
        const t0 = performance.now();
        const out = process(src, src.width / natW(it));
        if (my !== seq) return;
        cmp.set(src, out);
        setChildren(err);
        const ms = performance.now() - t0;
        status.textContent = `${natW(it)} × ${natH(it)}px · ${it.file.name} (${formatBytes(it.file.size)})${ms > 400 ? ' · preview is scaled down, download is full size' : ''}`;
      } catch (e: any) {
        status.textContent = '';
        setChildren(err, notice(e?.message ?? String(e), 'error'));
      }
    }

    async function renderFull(it: Item): Promise<HTMLCanvasElement> {
      await new Promise((r) => setTimeout(r, 0));
      const src = imageToCanvas(it.img, natW(it), natH(it));
      return process(src, 1);
    }
    async function downloadCurrent() {
      const it = items[current];
      if (!it) return;
      try {
        const out = await renderFull(it);
        exp.setFile(it.file);
        const blob = await exp.encode(out);
        const name = exp.name(baseName(it.file.name), cfg.suffix(activeId));
        downloadBlob(blob, name);
        toast(`Saved ${name} (${formatBytes(blob.size)})`);
      } catch (e: any) {
        toast(e?.message ?? String(e), 'error', 4000);
      }
    }
    async function downloadAll() {
      prog.hidden = false;
      const files: { name: string; data: Blob }[] = [];
      try {
        for (let i = 0; i < items.length; i++) {
          prog.set(i / items.length);
          const out = await renderFull(items[i]);
          exp.setFile(items[i].file);
          files.push({ name: exp.name(baseName(items[i].file.name), cfg.suffix(activeId)), data: await exp.encode(out) });
        }
        prog.set(1);
        await downloadZip(files, `images${cfg.suffix(activeId)}.zip`);
      } catch (e: any) {
        toast(e?.message ?? String(e), 'error', 4000);
      } finally {
        prog.hidden = true;
        if (items[current]) exp.setFile(items[current].file);
      }
    }

    const settings = h(
      'div',
      { class: 'tk-col' },
      panel({ title: 'Settings' }, h('div', { style: 'font-weight:650;margin-bottom:10px' }, optTitle), optNote, optsHost, strengthField),
      extra ? panel({ title: cfg.extraTitle ?? 'Fine-tune', actions: [resetExtra!] }, extra.el) : null,
      panel('Export', exp.el, h('div', { class: 'tk-row', style: 'margin-top:12px' }, dlOne, copyBtn, dlAll), prog),
    );
    const viewer = h(
      'div',
      { class: 'tk-col' },
      panel({ title: cfg.galleryTitle }, strip),
      panel({ title: 'Preview', actions: [cmp.modeSel, clearBtn] }, cmp.el, h('div', { style: 'margin-top:8px' }, status), err, h('div', { style: 'margin-top:12px' }, thumbs)),
    );
    const workspace = h('div', { class: 'tk-side' }, settings, previewColumn(viewer, false));
    workspace.hidden = true;
    root.append(stack(drop, workspace));
    select(activeId);
    void row;
  };
}
