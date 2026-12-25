/**
 * batchImageTool: the shared "images in → processed images out" workspace of images-a.
 * Live preview (optionally the real encoded output with sizes), before/after slider,
 * batch list with per-file sizes, ZIP download, rename patterns, custom side controls.
 */
import {
  h,
  stack,
  panel,
  row,
  button,
  notice,
  dropzone,
  downloadBlob,
  downloadZip,
  toast,
  setChildren,
  formatBytes,
  baseName,
  progressBar,
  busy,
  icon,
  debounce,
  statGrid,
  canEncode,
  type Child,
  type Stat,
} from '../../lib/ui';
import { renderOptions, type OptionSpec, type OptionValues, type RenderedOptions } from '../../lib/options';
import type { ToolMount } from '../types';
import { decodeImage, decodedToCanvas, IMAGE_ACCEPT, type Decoded } from './_a-decode';
import { encodeCanvas, FMT, fmtOfFile, ctx2d, type OutFmt } from './_a-img';
import { ensureStyles, compareSlider, busyPill } from './_a-ui';

export interface BatchResult {
  blob: Blob;
  name: string;
  width: number;
  height: number;
  fmt: string;
  key: string;
  url: string;
  note?: string;
  kept?: boolean;
}
export interface BatchItem {
  id: number;
  file: File;
  dec: Decoded;
  result?: BatchResult;
}
export interface ProcInfo {
  item: BatchItem;
  name: string;
  /** Full-size source dimensions. */
  width: number;
  height: number;
  /** True for the on-screen preview (may be downscaled, see scale). */
  preview: boolean;
  /** Scale of the src canvas relative to the full-size image (1 for downloads). */
  scale: number;
  index: number;
}
export interface ExportValues {
  fmt: OutFmt;
  quality: number;
  bg: string;
}
export interface BatchApi {
  readonly values: OptionValues;
  readonly opts: RenderedOptions | null;
  set(key: string, value: any, fire?: boolean): void;
  current(): BatchItem | undefined;
  items(): BatchItem[];
  /** Invalidate results (e.g. after a custom control changed) and re-render. */
  refresh(): void;
  /** Pixel color [r,g,b,a] of the current item's original at full-size coordinates. */
  sampleColor(x: number, y: number): [number, number, number, number];
  /** Add files programmatically (e.g. from pasted code). */
  addFiles(files: File[]): void;
}
export interface BatchConfig {
  options?: OptionSpec[];
  process?: (src: HTMLCanvasElement, o: OptionValues, info: ProcInfo) => HTMLCanvasElement | Promise<HTMLCanvasElement>;
  /** Custom encoder (e.g. target file size). */
  encode?: (out: HTMLCanvasElement, o: OptionValues, ex: ExportValues, info: ProcInfo) => Promise<{ blob: Blob; fmt?: OutFmt; note?: string; width?: number; height?: number }>;
  /** Output formats offered. Default jpeg/png/webp. */
  formats?: OutFmt[];
  /** Default output format; 'same' keeps the input format. */
  defaultFormat?: OutFmt | 'same';
  /** Offer "Same as input" (default true unless fixedFormat). */
  allowSame?: boolean;
  fixedFormat?: boolean;
  /** Default quality 0..1, or false to hide the slider. */
  quality?: number | false;
  showBg?: boolean;
  suffix?: string;
  accept?: string;
  multiple?: boolean;
  /** Show a before/after slider when shapes match. */
  compare?: boolean;
  /** 'encoded' shows the real output file (sizes); 'canvas' shows the processed canvas (fast). */
  previewMode?: 'encoded' | 'canvas';
  previewMax?: number;
  /** Process every file automatically when files/options change. */
  auto?: boolean;
  keepSmaller?: boolean | 'any-format';
  rename?: boolean;
  sideExtra?: (api: BatchApi) => Child;
  onChange?: (key: string, values: OptionValues, api: BatchApi) => void;
  onItems?: (api: BatchApi) => void;
  onPreviewClick?: (pt: { x: number; y: number }, api: BatchApi) => void;
  previewHint?: string;
  describe?: (r: { width: number; height: number }, item: BatchItem, o: OptionValues) => string;
  intro?: Child;
  dropLabel?: string;
  dropHint?: string;
  zipName?: string;
  settingsTitle?: string;
  downloadLabel?: string;
}

let nextId = 1;
const sameFmt = (f: File): OutFmt => {
  const k = fmtOfFile(f);
  if (k === 'jpeg' || k === 'png' || k === 'webp' || k === 'avif' || k === 'bmp') return k;
  // Browsers cannot write HEIC, and an iPhone photo as PNG would be huge.
  return /\.(heic|heif|hif)$/i.test(f.name) || /hei[cf]/.test(f.type) ? 'jpeg' : 'png';
};
const safeName = (s: string) => s.replace(/[\\/:*?"<>|]+/g, '_').trim() || 'image';

export function batchImageTool(cfg: BatchConfig): ToolMount {
  return (root, ctx) => {
    ensureStyles();
    const multiple = cfg.multiple !== false;
    const mode = cfg.previewMode ?? 'canvas';
    const suffix = cfg.suffix ?? '-edited';
    let items: BatchItem[] = [];
    let cur = 0;
    let version = 0;

    // ----- options ----------------------------------------------------------
    const opts = cfg.options?.length ? renderOptions(cfg.options, (_v, key) => changed(key), { stack: true }) : null;
    const values: OptionValues = opts?.values ?? {};

    const formats = cfg.formats ?? ['jpeg', 'png', 'webp'];
    const allowSame = cfg.allowSame ?? !cfg.fixedFormat;
    const defFmt = cfg.defaultFormat ?? (allowSame ? 'same' : formats[0]);
    const fmtChoices = [
      ...(allowSame ? [{ value: 'same', label: 'Same as input' }] : []),
      ...formats.map((f) => ({ value: f, label: FMT[f].label + (f === 'jpeg' ? ' (JPEG)' : '') })),
    ];
    let exv: OptionValues = {};
    const exSpecs: OptionSpec[] = [];
    if (!cfg.fixedFormat && fmtChoices.length > 1) exSpecs.push({ key: 'fmt', label: 'Output format', type: 'select', options: fmtChoices, default: defFmt });
    if (cfg.quality !== false)
      exSpecs.push({ key: 'q', label: 'Quality', type: 'range', min: 1, max: 100, default: Math.round((cfg.quality ?? 0.9) * 100), unit: '%', showIf: (v) => FMT[outFmt(items[cur], v)].lossy });
    if (cfg.showBg !== false)
      exSpecs.push({ key: 'bg', label: 'Background (for transparent areas)', type: 'color', default: '#ffffff', showIf: (v) => !FMT[outFmt(items[cur], v)].alpha });
    if (cfg.keepSmaller) exSpecs.push({ key: 'keep', label: 'Keep the original when it is already smaller', type: 'checkbox', default: true });
    if (cfg.rename)
      exSpecs.push({ key: 'pattern', label: 'File names', type: 'text', default: '{name}' + suffix, hint: 'Tokens: {name} original name · {n} number · {w} {h} size' });
    function outFmt(it: BatchItem | undefined = items[cur], vals: OptionValues = exv): OutFmt {
      const v = (cfg.fixedFormat ? defFmt : (vals.fmt ?? defFmt)) as OutFmt | 'same';
      if (v === 'same') return it ? sameFmt(it.file) : 'png';
      return v;
    }
    const ex = renderOptions(exSpecs, () => changed('_export'), { stack: true });
    exv = ex.values;

    const exportValues = (it?: BatchItem): ExportValues => ({
      fmt: outFmt(it),
      quality: cfg.quality === false ? 0.92 : Number(ex.values.q ?? 90) / 100,
      bg: ex.values.bg ?? '#ffffff',
    });

    // Mark AVIF (and WebP on old Safari) as unavailable when the browser cannot encode it.
    for (const f of ['avif', 'webp'] as OutFmt[]) {
      if (!formats.includes(f)) continue;
      canEncode(FMT[f].mime).then((ok) => {
        if (ok) return;
        const sel = ex.el.querySelector('select');
        const op = sel && [...sel.options].find((o) => o.value === f);
        if (op) {
          op.textContent = `${FMT[f].label} (not supported by this browser)`;
          op.disabled = true;
        }
      });
    }

    const keyOf = () => JSON.stringify([values, ex.values, version]);

    // ----- api ------------------------------------------------------------
    let sampleCache: { id: number; c: HTMLCanvasElement } | null = null;
    const api: BatchApi = {
      values,
      opts,
      set: (k, v, fire = false) => opts?.set(k, v, fire),
      current: () => items[cur],
      items: () => items,
      refresh: () => {
        version++;
        changed('_refresh');
      },
      addFiles: (files) => void addFiles(files),
      sampleColor(x, y) {
        const it = items[cur];
        if (!it) return [0, 0, 0, 0];
        if (!sampleCache || sampleCache.id !== it.id) sampleCache = { id: it.id, c: decodedToCanvas(it.dec) };
        const c = sampleCache.c;
        const px = ctx2d(c, true).getImageData(Math.max(0, Math.min(c.width - 1, Math.round(x))), Math.max(0, Math.min(c.height - 1, Math.round(y))), 1, 1).data;
        return [px[0], px[1], px[2], px[3]];
      },
    };

    // ----- processing -------------------------------------------------------
    async function render(it: BatchItem, preview: boolean, index: number) {
      const W = it.dec.width;
      const H = it.dec.height;
      let scale = 1;
      if (preview && cfg.previewMax && Math.max(W, H) > cfg.previewMax) scale = cfg.previewMax / Math.max(W, H);
      const src = decodedToCanvas(it.dec, Math.max(1, Math.round(W * scale)), Math.max(1, Math.round(H * scale)));
      const info: ProcInfo = { item: it, name: it.file.name, width: W, height: H, preview, scale, index };
      const out = cfg.process ? await cfg.process(src, values, info) : src;
      return { out, info };
    }

    function makeName(it: BatchItem, index: number, w: number, hh: number, ext: string) {
      const pattern = cfg.rename ? String(ex.values.pattern || '{name}' + suffix) : '{name}' + suffix;
      const n = String(index + 1).padStart(String(items.length).length, '0');
      const base = pattern
        .replace(/\{name\}/g, baseName(it.file.name))
        .replace(/\{n\}/g, n)
        .replace(/\{w\}/g, String(w))
        .replace(/\{h\}/g, String(hh));
      return `${safeName(base)}.${ext}`;
    }

    const inflight = new Map<string, Promise<BatchResult>>();
    function produce(it: BatchItem): Promise<BatchResult> {
      const key = keyOf();
      if (it.result && it.result.key === key) return Promise.resolve(it.result);
      const fk = it.id + '|' + key;
      const existing = inflight.get(fk);
      if (existing) return existing;
      const p = (async () => {
        const index = items.indexOf(it);
        const { out, info } = await render(it, false, index);
        const xv = exportValues(it);
        let blob: Blob;
        let fmt: OutFmt = xv.fmt;
        let note: string | undefined;
        let ow = out.width;
        let oh = out.height;
        if (cfg.encode) {
          const r = await cfg.encode(out, values, xv, info);
          blob = r.blob;
          fmt = r.fmt ?? fmt;
          note = r.note;
          ow = r.width ?? ow;
          oh = r.height ?? oh;
        } else {
          const r = await encodeCanvas(out, fmt, xv.quality, xv.bg);
          blob = r.blob;
          fmt = r.fmt;
          note = r.note;
        }
        let kept = false;
        const origFmt = fmtOfFile(it.file);
        if (cfg.keepSmaller && ex.values.keep && origFmt && (origFmt === fmt || cfg.keepSmaller === 'any-format') && blob.size >= it.file.size && ow === it.dec.width && oh === it.dec.height) {
          blob = it.file;
          fmt = origFmt;
          kept = true;
          note = 'The original file is already smaller, so it is kept unchanged.';
        }
        const res: BatchResult = {
          blob,
          name: makeName(it, index, ow, oh, FMT[fmt].ext),
          width: ow,
          height: oh,
          fmt: FMT[fmt].label,
          key,
          url: URL.createObjectURL(blob),
          note,
          kept,
        };
        if (keyOf() === key && items.includes(it)) {
          if (it.result) URL.revokeObjectURL(it.result.url);
          it.result = res;
        }
        return res;
      })();
      inflight.set(fk, p);
      p.finally(() => inflight.delete(fk)).catch(() => {});
      return p;
    }

    // ----- preview ----------------------------------------------------------
    const view = h('div', { class: 'ia-view' + (cfg.onPreviewClick ? ' pick' : '') });
    const pill = busyPill();
    const viewWrap = h('div', { style: 'position:relative' }, view, pill);
    const stats = statGrid();
    const infoLine = h('div', { class: 'tk-hint' });
    const err = h('div');
    const counter = h('span', { class: 'ia-mini' });
    const prevBtn = button('', { size: 'sm', variant: 'ghost', icon: 'chevron-left', title: 'Previous image', onClick: () => select(cur - 1) });
    const nextBtn = button('', { size: 'sm', variant: 'ghost', icon: 'chevron-right', title: 'Next image', onClick: () => select(cur + 1) });
    const nav = h('div', { class: 'tk-row' }, prevBtn, counter, nextBtn);
    const clearBtn = button('Clear', { size: 'sm', variant: 'ghost', icon: 'trash', onClick: () => setItems([]) });

    let running = false;
    let again = false;
    async function previewLoop() {
      if (running) {
        again = true;
        return;
      }
      running = true;
      try {
        do {
          again = false;
          await previewOnce();
        } while (again);
      } finally {
        running = false;
      }
    }
    const schedulePreview = debounce(() => void previewLoop(), mode === 'encoded' ? 220 : 40);

    async function previewOnce() {
      const it = items[cur];
      if (!it) return;
      pill.hidden = false;
      try {
        let after: string | HTMLCanvasElement;
        let rw: number;
        let rh: number;
        const s: Stat[] = [];
        let note: string | undefined;
        if (mode === 'encoded') {
          const r = await produce(it);
          if (items[cur] !== it) return;
          after = r.url;
          rw = r.width;
          rh = r.height;
          note = r.note;
          const change = r.blob.size / it.file.size - 1;
          s.push(
            { label: 'Original', value: formatBytes(it.file.size), hint: `${it.dec.width} × ${it.dec.height} px` },
            { label: 'Result', value: formatBytes(r.blob.size), hint: `${r.width} × ${r.height} px · ${r.fmt}` },
            {
              label: change <= 0 ? 'Saved' : 'Larger by',
              value: `${Math.abs(Math.round(change * 100))}%`,
              hint: change <= 0 ? `${formatBytes(it.file.size - r.blob.size)} smaller` : `${formatBytes(r.blob.size - it.file.size)} bigger`,
            },
          );
        } else {
          const { out, info } = await render(it, true, cur);
          if (items[cur] !== it) return;
          after = out;
          rw = Math.round(out.width / info.scale);
          rh = Math.round(out.height / info.scale);
          s.push(
            { label: 'Original', value: `${it.dec.width} × ${it.dec.height}`, hint: formatBytes(it.file.size) },
            { label: 'Result', value: `${rw} × ${rh}`, hint: `px · ${FMT[outFmt(it)].label}` },
          );
        }
        const sameShape = Math.abs(rw / rh - it.dec.width / it.dec.height) < 0.01;
        let shown: HTMLElement;
        if (cfg.compare && sameShape) {
          shown = compareSlider(it.dec.url, after);
          setChildren(view, shown);
        } else {
          shown = typeof after === 'string' ? h('img', { src: after, alt: 'Result preview' }) : after;
          setChildren(view, shown);
        }
        if (cfg.onPreviewClick) {
          const target = shown;
          target.addEventListener('click', (e: MouseEvent) => {
            const rect = target.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * it.dec.width;
            const y = ((e.clientY - rect.top) / rect.height) * it.dec.height;
            cfg.onPreviewClick!({ x, y }, api);
          });
        }
        stats.update(s);
        const desc = cfg.describe ? cfg.describe({ width: rw, height: rh }, it, values) : '';
        setChildren(infoLine, [desc, note ? (desc ? ' · ' : '') + note : '', cfg.previewHint ? h('div', null, cfg.previewHint) : null]);
        setChildren(err);
      } catch (e: any) {
        console.warn(e);
        setChildren(err, notice(e?.message ?? String(e), 'error'));
      } finally {
        pill.hidden = true;
        renderTable();
      }
    }

    // ----- batch list -------------------------------------------------------
    const tbody = h('tbody');
    const filesTable = h(
      'div',
      { class: 'tk-table-wrap' },
      h('table', { class: 'tk-table ia-files' }, h('thead', null, h('tr', null, h('th', null, ''), h('th', null, 'File'), h('th', { class: 'num' }, 'Original'), h('th', { class: 'num' }, 'Result'), h('th', null, ''))), tbody),
    );
    const allProg = progressBar();
    allProg.hidden = true;
    const zipBtn2 = button('Download all (ZIP)', { size: 'sm', variant: 'primary', icon: 'file-archive', onClick: () => busy(zipBtn2, downloadAll) });
    const filesPanel = panel({ title: 'Files', actions: [zipBtn2] }, filesTable, allProg);

    function renderTable() {
      filesPanel.hidden = items.length < 2;
      const title = filesPanel.querySelector('.tk-panel-title > span');
      if (title) title.textContent = `Files (${items.length})`;
      const key = keyOf();
      setChildren(
        tbody,
        items.map((it, i) => {
          const r = it.result && it.result.key === key ? it.result : null;
          const change = r ? r.blob.size / it.file.size - 1 : 0;
          return h(
            'tr',
            { 'aria-selected': String(i === cur), onClick: () => select(i) },
            h('td', null, h('img', { class: 'ia-thumb', src: it.dec.url, alt: '', loading: 'lazy' })),
            h('td', null, h('div', { class: 'ia-name', title: it.file.name }, it.file.name), h('div', { class: 'ia-sub' }, `${it.dec.width} × ${it.dec.height}`)),
            h('td', { class: 'num' }, formatBytes(it.file.size)),
            h(
              'td',
              { class: 'num' },
              r ? h('div', null, formatBytes(r.blob.size), h('div', { class: 'ia-sub', style: { color: change <= 0 ? 'var(--success)' : 'var(--warning)' } }, `${change <= 0 ? '−' : '+'}${Math.abs(Math.round(change * 100))}%`)) : h('span', { class: 'ia-sub' }, '—'),
            ),
            h(
              'td',
              null,
              h(
                'div',
                { class: 'tk-row', style: 'flex-wrap:nowrap;justify-content:flex-end' },
                button('', {
                  size: 'sm',
                  variant: 'ghost',
                  icon: 'download',
                  title: 'Download this file',
                  onClick: (e) => {
                    e.stopPropagation();
                    void downloadItem(it);
                  },
                }),
                button('', {
                  size: 'sm',
                  variant: 'ghost',
                  icon: 'x',
                  title: 'Remove',
                  onClick: (e) => {
                    e.stopPropagation();
                    setItems(items.filter((x) => x !== it));
                  },
                }),
              ),
            ),
          );
        }),
      );
      counter.textContent = items.length ? `${cur + 1} / ${items.length}` : '';
      nav.hidden = items.length < 2;
      prevBtn.disabled = cur <= 0;
      nextBtn.disabled = cur >= items.length - 1;
      zipBtn.hidden = items.length < 2;
    }

    let allGen = 0;
    async function processAll(showProgress = true): Promise<BatchResult[] | null> {
      const gen = ++allGen;
      const out: BatchResult[] = [];
      if (showProgress) allProg.hidden = false;
      try {
        // Current item first so the preview is ready quickly.
        const order = [items[cur], ...items.filter((_, i) => i !== cur)].filter(Boolean) as BatchItem[];
        for (let i = 0; i < order.length; i++) {
          if (gen !== allGen) return null;
          allProg.set(i / order.length);
          out.push(await produce(order[i]));
          renderTable();
          await new Promise((r) => setTimeout(r, 0));
        }
        allProg.set(1);
        return items.map((it) => it.result!).filter(Boolean);
      } finally {
        if (gen === allGen) allProg.hidden = true;
      }
    }
    const scheduleAll = debounce(() => {
      if (items.length) processAll().catch((e) => toast(e?.message ?? String(e), 'error', 4000));
    }, 350);

    async function downloadItem(it: BatchItem) {
      try {
        const r = await produce(it);
        downloadBlob(r.blob, r.name);
        toast(`Saved ${r.name} (${formatBytes(r.blob.size)})`);
      } catch (e: any) {
        toast(e?.message ?? String(e), 'error', 4000);
      }
    }
    async function downloadAll() {
      try {
        const res = await processAll();
        if (!res) return;
        await downloadZip(
          res.map((r) => ({ name: r.name, data: r.blob })),
          cfg.zipName ?? 'images.zip',
        );
      } catch (e: any) {
        toast(e?.message ?? String(e), 'error', 4000);
      }
    }

    // ----- items ------------------------------------------------------------
    function select(i: number) {
      if (i < 0 || i >= items.length) return;
      cur = i;
      ex.refresh();
      renderTable();
      schedulePreview();
    }

    function setItems(list: BatchItem[]) {
      for (const it of items)
        if (!list.includes(it)) {
          it.dec.release();
          if (it.result) URL.revokeObjectURL(it.result.url);
        }
      items = list;
      cur = Math.max(0, Math.min(cur, items.length - 1));
      sampleCache = null;
      workspace.hidden = items.length === 0;
      drop.classList.toggle('compact', items.length > 0);
      if (!items.length) {
        setChildren(view);
        setChildren(err);
        stats.update([]);
        setChildren(infoLine);
      }
      ex.refresh();
      cfg.onItems?.(api);
      renderTable();
      if (items.length) {
        schedulePreview();
        if (cfg.auto) scheduleAll();
      }
    }

    async function addFiles(files: File[]) {
      const loaded: BatchItem[] = [];
      const t = files.length > 3 ? toastProgress(files.length) : null;
      for (const f of files) {
        try {
          const dec = await decodeImage(f);
          loaded.push({ id: nextId++, file: f, dec });
        } catch (e: any) {
          toast(`${f.name}: ${e?.message ?? e}`, 'error', 4500);
        }
        t?.step();
      }
      t?.done();
      if (!loaded.length) return;
      const before = items.length;
      setItems(multiple ? [...items, ...loaded] : loaded.slice(0, 1));
      if (multiple) select(before);
    }

    function changed(key: string) {
      if (key !== '_export' && key !== '_refresh') cfg.onChange?.(key, values, api);
      ex.refresh();
      renderTable();
      schedulePreview();
      if (cfg.auto) scheduleAll();
    }

    // ----- layout -----------------------------------------------------------
    const drop = dropzone({
      accept: cfg.accept ?? IMAGE_ACCEPT,
      multiple,
      ctx,
      label: cfg.dropLabel ?? (multiple ? 'Drop images here or click to choose' : 'Drop an image here or click to choose'),
      hint: cfg.dropHint ?? 'JPG, PNG, WebP, AVIF, GIF, BMP, SVG, HEIC, ICO · Paste with Ctrl+V · Images never leave your device',
      onFiles: (f) => void addFiles(f),
    });
    const dlBtn = button(cfg.downloadLabel ?? 'Download', { variant: 'primary', icon: 'download', onClick: () => busy(dlBtn, () => downloadItem(items[cur])) });
    const zipBtn = button('Download all (ZIP)', { icon: 'file-archive', onClick: () => busy(zipBtn, downloadAll) });
    const extra = cfg.sideExtra ? cfg.sideExtra(api) : null;
    const settings = h(
      'div',
      { class: 'tk-col' },
      opts || extra ? panel(cfg.settingsTitle ?? 'Settings', opts?.el ?? null, extra) : null,
      panel('Export', exSpecs.length ? ex.el : null, row(dlBtn, zipBtn)),
    );
    const viewer = h(
      'div',
      { class: 'tk-col' },
      panel({ title: 'Preview', actions: [nav, clearBtn] }, viewWrap, stats, infoLine, err),
      filesPanel,
    );
    const workspace = h('div', { class: 'tk-side' }, settings, viewer);
    workspace.hidden = true;
    filesPanel.hidden = true;
    root.append(stack(cfg.intro ?? null, drop, workspace));
    renderTable();
    return () => setItems([]);
  };
}

function toastProgress(total: number) {
  let n = 0;
  const el = h('div', { class: 'tk-toast' }, `Opening ${total} images…`);
  let host = document.querySelector('.tk-toasts');
  if (!host) {
    host = h('div', { class: 'tk-toasts', 'aria-live': 'polite' });
    document.body.append(host);
  }
  host.append(el);
  return {
    step() {
      n++;
      el.textContent = `Opening images… ${n}/${total}`;
    },
    done() {
      el.remove();
    },
  };
}

