/**
 * Tool factories: build a complete, consistent tool UI from a small config.
 * Each factory returns a ToolMount, so a tool module can simply be:
 *
 *   export default textTool({ transform: (s) => s.toUpperCase() });
 *
 * See docs/TOOL_GUIDE.md for all options and examples.
 */
import type { ToolMount, ToolContext } from '../tools/types';
import {
  h,
  stack,
  panel,
  grid2,
  row,
  button,
  textarea,
  notice,
  statGrid,
  table,
  dropzone,
  copyButton,
  downloadButton,
  downloadBlob,
  downloadZip,
  toast,
  setChildren,
  loadImage,
  imageToCanvas,
  canvasToBlob,
  canEncode,
  formatBytes,
  baseName,
  extName,
  previewBox,
  progressBar,
  busy,
  icon,
  numberInput,
  select,
  debounce,
  fmt,
  readText,
  type Stat,
  type Child,
} from './ui';
import { renderOptions, type OptionSpec, type OptionValues } from './options';
import { presets } from './preset';

export type { OptionSpec, OptionValues };

// ---------------------------------------------------------------------------
// textTool: text in -> text out
// ---------------------------------------------------------------------------
export interface TextToolConfig {
  transform: (input: string, opts: OptionValues) => string | Promise<string>;
  options?: OptionSpec[];
  inputLabel?: string;
  outputLabel?: string;
  placeholder?: string;
  /** Example input; shows a "Sample" button. */
  sample?: string;
  /** Initial input value. */
  initial?: string;
  /** Re-run on every keystroke (default true). When false a Run button is shown. */
  live?: boolean;
  runLabel?: string;
  mono?: boolean;
  monoOutput?: boolean;
  rows?: number;
  /** Download file name for the output (default "output.txt"). Empty string hides download. */
  downloadName?: string | ((opts: OptionValues) => string);
  downloadMime?: string;
  /** Extra numbers shown under the output. */
  stats?: (input: string, output: string, opts: OptionValues) => Stat[];
  /** Allow opening a text file into the input. Accept string, default text-like files. */
  acceptFile?: string | false;
  /** Show a "Use output as input" button. */
  swap?: boolean;
  /** Layout: side by side (default) or stacked. */
  layout?: 'side' | 'stack';
  /** Optional extra content under the output (e.g. a rendered preview). Called after each run. */
  extra?: (output: string, opts: OptionValues, input: string) => Child;
}

export function textTool(cfg: TextToolConfig): ToolMount {
  return (root, ctx) => {
    const opts = cfg.options?.length ? renderOptions(cfg.options, () => run()) : null;
    const inp = textarea({
      rows: cfg.rows ?? 12,
      mono: cfg.mono,
      placeholder: cfg.placeholder ?? 'Type or paste text here',
      value: cfg.initial ?? '',
    });
    const out = textarea({
      rows: cfg.rows ?? 12,
      mono: cfg.mono || cfg.monoOutput,
      readonly: true,
      placeholder: 'Result appears here',
    });
    const err = h('div');
    const stats = cfg.stats ? statGrid() : null;
    const extra = cfg.extra ? h('div') : null;
    const live = cfg.live !== false;
    let seq = 0;
    // Kept outside the box, because a text box drops the \r of Windows line endings.
    let result = '';

    async function run() {
      const my = ++seq;
      const values = opts?.values ?? {};
      try {
        const res = await cfg.transform(inp.value, values);
        if (my !== seq) return;
        out.value = result = res;
        setChildren(err);
      } catch (e: any) {
        if (my !== seq) return;
        out.value = result = '';
        setChildren(err, notice(e?.message ?? String(e), 'error'));
      }
      stats?.update(cfg.stats!(inp.value, out.value, values));
      if (extra) setChildren(extra, cfg.extra!(out.value, values, inp.value));
    }
    const runDebounced = debounce(run, 80);
    if (live) inp.addEventListener('input', runDebounced);

    const inActions: HTMLElement[] = [];
    if (cfg.sample)
      inActions.push(
        button('Sample', {
          size: 'sm',
          variant: 'ghost',
          onClick: () => {
            inp.value = cfg.sample!;
            run();
          },
        }),
      );
    if (cfg.acceptFile !== false) {
      const accept = cfg.acceptFile ?? '.txt,.md,.csv,.json,.xml,.html,.css,.js,.ts,.yaml,.yml,.log,.sql,.tsv,text/*';
      const fi = h('input', { type: 'file', accept, style: 'display:none' });
      fi.addEventListener('change', async () => {
        const f = fi.files?.[0];
        if (f) {
          inp.value = await readText(f);
          run();
        }
        fi.value = '';
      });
      inActions.push(fi, button('Open', { size: 'sm', variant: 'ghost', icon: 'folder-open', onClick: () => fi.click() }));
      if (ctx.handoff.length) {
        const f = ctx.handoff.splice(0)[0];
        readText(f).then((t) => {
          inp.value = t;
          run();
        });
      }
    }
    inActions.push(
      button('', {
        size: 'sm',
        variant: 'ghost',
        icon: 'x',
        title: 'Clear',
        onClick: () => {
          inp.value = '';
          run();
          inp.focus();
        },
      }),
    );

    const outActions: HTMLElement[] = [copyButton(() => result)];
    if (cfg.swap)
      outActions.unshift(
        button('', {
          size: 'sm',
          variant: 'ghost',
          icon: 'arrow-left-right',
          title: 'Use output as input',
          onClick: () => {
            inp.value = out.value;
            run();
          },
        }),
      );
    if (cfg.downloadName !== '')
      outActions.push(
        downloadButton(
          'Download',
          () => result,
          () =>
            typeof cfg.downloadName === 'function'
              ? cfg.downloadName(opts?.values ?? {})
              : (cfg.downloadName ?? 'output.txt'),
          cfg.downloadMime,
        ),
      );

    const inPanel = panel({ title: cfg.inputLabel ?? 'Input', actions: inActions }, inp);
    const outPanel = panel({ title: cfg.outputLabel ?? 'Output', actions: outActions }, out, err, stats, extra);
    const runBtn = live
      ? null
      : row(button(cfg.runLabel ?? 'Convert', { variant: 'primary', icon: 'play', onClick: run }));
    const body =
      cfg.layout === 'stack' ? [inPanel, runBtn, outPanel] : [grid2(inPanel, outPanel), runBtn];
    root.append(stack(opts ? panel('Options', opts.el) : null, ...body));
    if (inp.value || live) run();
  };
}

// ---------------------------------------------------------------------------
// calcTool: form in -> numbers/table out
// ---------------------------------------------------------------------------
export interface CalcResult {
  /** Stat cards. Mark the main one with big: true. */
  results?: Stat[];
  table?: { headers: string[]; rows: (string | number)[][]; title?: string; csvName?: string };
  /** Plain-text explanation shown under the results. */
  note?: string;
  /** Custom element (e.g. a chart). */
  element?: HTMLElement;
  /** Show an error instead of results. */
  error?: string;
  /** ∞ is a real answer here and not a sign of an empty field. */
  infinite?: boolean;
}
export interface CalcToolConfig {
  fields: OptionSpec[];
  compute: (values: OptionValues) => CalcResult | Promise<CalcResult>;
  /** "side" (default): form left, results right. "stack": form above results. */
  layout?: 'side' | 'stack';
  resultsTitle?: string;
  formTitle?: string;
}

export function calcTool(cfg: CalcToolConfig): ToolMount {
  return (root) => {
    const resultsBox = h('div', { class: 'tk-col' });
    let seq = 0;
    const update = async (values: OptionValues) => {
      const my = ++seq;
      let r: CalcResult;
      try {
        r = await cfg.compute(values);
      } catch (e: any) {
        r = { error: e?.message ?? String(e) };
      }
      if (my !== seq) return;
      if (r.results?.some((x) => (r.infinite ? /NaN|Infinity/ : /NaN|Infinity|∞/).test(String(x.value)))) r = { error: 'Fill in every number with a sensible value to see the result.' };
      if (r.error) return setChildren(resultsBox, notice(r.error, 'warn'));
      const parts: Child[] = [];
      if (r.results?.length) parts.push(statGrid(r.results));
      if (r.note) parts.push(h('p', { class: 'tk-hint', style: 'margin:0' }, r.note));
      if (r.element) parts.push(r.element);
      if (r.table) {
        const t = r.table;
        const csv = () =>
          [t.headers, ...t.rows].map((rr) => rr.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
        parts.push(
          panel(
            {
              title: t.title ?? 'Details',
              actions: [downloadButton('CSV', csv, t.csvName ?? 'table.csv', 'text/csv')],
            },
            table(t.headers, t.rows),
          ),
        );
      }
      setChildren(resultsBox, parts);
    };
    const form = renderOptions(cfg.fields, debounce((v) => update(v), 60), { stack: cfg.layout !== 'stack' });
    const formPanel = panel(cfg.formTitle ?? 'Inputs', form.el);
    const resPanel = panel(cfg.resultsTitle ?? 'Result', resultsBox);
    root.append(
      cfg.layout === 'stack'
        ? stack(formPanel, resPanel)
        : h('div', { class: 'tk-side' }, formPanel, resPanel),
    );
    update(form.values);
  };
}

// ---------------------------------------------------------------------------
// unitTool: unit converter
// ---------------------------------------------------------------------------
export interface Unit {
  id: string;
  label: string;
  /** Multiply by factor to get the base unit (ignored if toBase/fromBase given). */
  factor?: number;
  toBase?: (v: number) => number;
  fromBase?: (v: number) => number;
}
export function unitTool(cfg: { units: Unit[]; from?: string; to?: string; value?: number; precision?: number }): ToolMount {
  return (root) => {
    const toBase = (u: Unit, v: number) => (u.toBase ? u.toBase(v) : v * (u.factor ?? 1));
    const fromBase = (u: Unit, v: number) => (u.fromBase ? u.fromBase(v) : v / (u.factor ?? 1));
    const opts = cfg.units.map((u) => ({ value: u.id, label: u.label }));
    // ?set=v:5,from:kg,to:lb fills the converter from a "do it" search result.
    const given = presets();
    const pick = (id: string | undefined, fallback: string) => (id !== undefined && cfg.units.some((u) => u.id === id) ? id : fallback);
    const val = numberInput({ value: given.v && Number.isFinite(Number(given.v)) ? Number(given.v) : (cfg.value ?? 1), onInput: () => update() });
    const from = select(opts, { value: pick(given.from, cfg.from ?? cfg.units[0].id), onChange: () => update() });
    const to = select(opts, { value: pick(given.to, cfg.to ?? cfg.units[1]?.id ?? cfg.units[0].id), onChange: () => update() });
    const swap = button('', {
      icon: 'arrow-left-right',
      title: 'Swap units',
      onClick: () => {
        const a = from.value;
        from.value = to.value;
        to.value = a;
        update();
      },
    });
    const big = h('div', { class: 'tk-big-result' });
    const sub = h('div', { class: 'tk-hint' });
    const list = h('div');
    const p = cfg.precision ?? 8;
    const show = (n: number) => {
      if (!Number.isFinite(n)) return '—';
      if (n !== 0 && (Math.abs(n) >= 1e15 || Math.abs(n) < 1e-6)) return n.toExponential(6);
      return fmt(n, p);
    };
    function update() {
      const v = Number(val.value);
      const fu = cfg.units.find((u) => u.id === from.value)!;
      const tu = cfg.units.find((u) => u.id === to.value)!;
      if (val.value === '' || !Number.isFinite(v)) {
        big.textContent = '—';
        sub.textContent = 'Enter a number';
        setChildren(list);
        return;
      }
      const base = toBase(fu, v);
      const r = fromBase(tu, base);
      big.textContent = `${show(r)} ${tu.label.replace(/\s*\(.*\)\s*$/, '')}`;
      sub.textContent = `${show(v)} ${fu.label} = ${show(r)} ${tu.label}`;
      setChildren(
        list,
        table(
          ['Unit', 'Value'],
          cfg.units.map((u) => [u.label, show(fromBase(u, base))]),
        ),
      );
    }
    root.append(
      stack(
        panel(
          null,
          h(
            'div',
            { class: 'tk-options' },
            h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Value'), val),
            h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'From'), from),
            h('div', { class: 'tk-field', style: 'flex:0 0 auto' }, swap),
            h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'To'), to),
          ),
          h('div', { style: 'margin-top:16px' }, big, sub),
        ),
        panel('All units', list),
      ),
    );
    update();
  };
}

// ---------------------------------------------------------------------------
// imageTool: image(s) in -> processed image(s) out
// ---------------------------------------------------------------------------
export type ImageFormat = 'png' | 'jpeg' | 'webp' | 'avif';
export interface ImageInfo {
  file: File;
  name: string;
  width: number;
  height: number;
  /** True when rendering the on-screen preview (you may skip expensive work). */
  preview: boolean;
}
export interface ImageToolConfig {
  options?: OptionSpec[];
  /** Receives a canvas with the source image at natural size. Return a new or the same canvas. */
  process: (src: HTMLCanvasElement, opts: OptionValues, info: ImageInfo) => HTMLCanvasElement | Promise<HTMLCanvasElement>;
  /** Allow several images (default true). */
  multiple?: boolean;
  /** Output format choices. Default: same as input, PNG, JPEG, WebP. */
  formats?: ImageFormat[];
  /** Default output format. 'same' keeps the input format when possible. */
  defaultFormat?: ImageFormat | 'same';
  /** Hide the format selector (always use defaultFormat). */
  fixedFormat?: boolean;
  /** Suffix added to output file names (default "-edited"). */
  suffix?: string;
  /** Show the original next to the result. */
  compare?: boolean;
  /** Max preview edge in px. The preview is processed on a downscaled copy for speed; downloads use full size. */
  previewMax?: number;
  accept?: string;
  /** Show extra info under the preview, e.g. dimensions. */
  describe?: (result: HTMLCanvasElement, info: ImageInfo, opts: OptionValues) => string;
}

const MIME: Record<ImageFormat, string> = {
  png: 'image/png',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  avif: 'image/avif',
};
function formatOfFile(f: File): ImageFormat {
  const t = f.type;
  if (t === 'image/jpeg') return 'jpeg';
  if (t === 'image/webp') return 'webp';
  if (t === 'image/avif') return 'avif';
  return 'png';
}

export function imageTool(cfg: ImageToolConfig): ToolMount {
  return (root, ctx) => {
    const multiple = cfg.multiple !== false;
    let items: { file: File; img: HTMLImageElement; url: string }[] = [];
    let current = 0;
    const formats = cfg.formats ?? ['png', 'jpeg', 'webp'];
    const outFormat = select(
      [
        ...(cfg.fixedFormat ? [] : [{ value: 'same', label: 'Same as input' }]),
        ...formats.map((f) => ({ value: f, label: f.toUpperCase() })),
      ],
      { value: cfg.defaultFormat ?? 'same', onChange: () => syncQuality() },
    );
    const quality = h('input', { type: 'range', class: 'tk-range', min: 0.1, max: 1, step: 0.01, value: 0.9 });
    const qLabel = h('span', { class: 'tk-val' }, '90%');
    quality.addEventListener('input', () => (qLabel.textContent = Math.round(Number(quality.value) * 100) + '%'));
    const qField = h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Quality', qLabel), quality);
    const fmtField = h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Output format'), outFormat);
    if (cfg.fixedFormat) fmtField.hidden = true;
    function chosenFormat(file: File): ImageFormat {
      const v = outFormat.value as ImageFormat | 'same';
      return v === 'same' ? formatOfFile(file) : v;
    }
    function syncQuality() {
      const f = items[current] ? chosenFormat(items[current].file) : (outFormat.value as string);
      qField.hidden = !(f === 'jpeg' || f === 'webp' || f === 'avif');
    }

    const opts = cfg.options?.length ? renderOptions(cfg.options, () => schedulePreview(), { stack: true }) : null;
    const preview = previewBox();
    const original = cfg.compare ? previewBox() : null;
    const info = h('div', { class: 'tk-hint' });
    const thumbs = h('div', { class: 'tk-thumbs' });
    const err = h('div');
    const dlOne = button('Download', { variant: 'primary', icon: 'download', onClick: () => busy(dlOne, () => downloadCurrent()) });
    const dlAll = button('Download all (ZIP)', { icon: 'file-archive', onClick: () => busy(dlAll, () => downloadAll()) });
    const clear = button('Clear', { variant: 'ghost', icon: 'trash', onClick: () => setItems([]) });
    const prog = progressBar();
    prog.hidden = true;

    const drop = dropzone({
      accept: cfg.accept ?? 'image/*',
      multiple,
      ctx,
      label: multiple ? 'Drop images here or click to choose' : 'Drop an image here or click to choose',
      hint: 'PNG, JPEG, WebP, GIF, BMP, SVG, AVIF · You can paste with Ctrl+V · Images never leave your device',
      onFiles: (files) => addFiles(files),
    });

    async function addFiles(files: File[]) {
      const loaded: typeof items = [];
      for (const f of files) {
        try {
          const img = await loadImage(f);
          loaded.push({ file: f, img, url: img.src });
        } catch (e: any) {
          toast(`${f.name}: ${e.message}`, 'error', 4000);
        }
      }
      setItems(multiple ? [...items, ...loaded] : loaded.slice(0, 1));
    }

    function setItems(list: typeof items) {
      for (const it of items) if (!list.includes(it)) URL.revokeObjectURL(it.url);
      items = list;
      current = Math.min(current, Math.max(0, items.length - 1));
      renderThumbs();
      workspace.hidden = items.length === 0;
      drop.classList.toggle('compact', items.length > 0);
      syncQuality();
      schedulePreview();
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
                renderThumbs();
                syncQuality();
                schedulePreview();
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

    async function render(it: (typeof items)[number], isPreview: boolean) {
      const img = it.img;
      let w = img.naturalWidth || 512;
      let hh = img.naturalHeight || 512;
      if (isPreview && cfg.previewMax && Math.max(w, hh) > cfg.previewMax) {
        const s = cfg.previewMax / Math.max(w, hh);
        w = Math.round(w * s);
        hh = Math.round(hh * s);
      }
      const src = imageToCanvas(img, w, hh);
      const information: ImageInfo = {
        file: it.file,
        name: it.file.name,
        width: img.naturalWidth,
        height: img.naturalHeight,
        preview: isPreview,
      };
      const out = await cfg.process(src, opts?.values ?? {}, information);
      return { out, information };
    }

    let pending = false;
    let running = false;
    function schedulePreview() {
      if (running) {
        pending = true;
        return;
      }
      requestAnimationFrame(() => void doPreview());
    }
    async function doPreview() {
      const it = items[current];
      if (!it) return;
      running = true;
      try {
        const { out, information } = await render(it, true);
        out.style.maxWidth = '100%';
        setChildren(preview, out);
        if (original) setChildren(original, h('img', { src: it.url, alt: 'Original' }));
        const fmtName = chosenFormat(it.file).toUpperCase();
        info.textContent =
          (cfg.describe ? cfg.describe(out, information, opts?.values ?? {}) : `${out.width} × ${out.height}px`) +
          ` · ${it.file.name} (${formatBytes(it.file.size)}) → ${fmtName}`;
        setChildren(err);
      } catch (e: any) {
        setChildren(err, notice(e?.message ?? String(e), 'error'));
      } finally {
        running = false;
        if (pending) {
          pending = false;
          schedulePreview();
        }
      }
    }

    async function encode(it: (typeof items)[number]) {
      const { out } = await render(it, false);
      let fmtv = chosenFormat(it.file);
      if (!(await canEncode(MIME[fmtv]))) {
        toast(`${fmtv.toUpperCase()} encoding is not supported in this browser, using PNG`, 'error', 3500);
        fmtv = 'png';
      }
      let canvas = out;
      if (fmtv === 'jpeg') {
        // JPEG has no transparency: paint on white.
        const c = document.createElement('canvas');
        c.width = out.width;
        c.height = out.height;
        const g = c.getContext('2d')!;
        g.fillStyle = '#ffffff';
        g.fillRect(0, 0, c.width, c.height);
        g.drawImage(out, 0, 0);
        canvas = c;
      }
      const blob = await canvasToBlob(canvas, MIME[fmtv], Number(quality.value));
      const ext = fmtv === 'jpeg' ? 'jpg' : fmtv;
      const suffix = cfg.suffix ?? '-edited';
      return { blob, name: `${baseName(it.file.name)}${suffix}.${ext}` };
    }

    async function downloadCurrent() {
      const it = items[current];
      if (!it) return;
      try {
        const { blob, name } = await encode(it);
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
          const { blob, name } = await encode(items[i]);
          files.push({ name, data: blob });
        }
        prog.set(1);
        await downloadZip(files, 'images.zip');
      } catch (e: any) {
        toast(e?.message ?? String(e), 'error', 4000);
      } finally {
        prog.hidden = true;
      }
    }

    const settings = h(
      'div',
      { class: 'tk-col' },
      opts ? panel('Settings', opts.el) : null,
      panel('Export', h('div', { class: 'tk-options stack' }, fmtField, qField), row(dlOne, dlAll), prog),
    );
    const viewer = panel(
      { title: 'Preview', actions: [clear] },
      original ? grid2(h('div', { class: 'tk-col' }, h('div', { class: 'tk-hint' }, 'Original'), original), h('div', { class: 'tk-col' }, h('div', { class: 'tk-hint' }, 'Result'), preview)) : preview,
      h('div', { style: 'margin-top:8px' }, info),
      err,
      h('div', { style: 'margin-top:12px' }, thumbs),
    );
    const workspace = h('div', { class: 'tk-side' }, settings, viewer);
    workspace.hidden = true;
    root.append(stack(drop, workspace));
    syncQuality();
  };
}

// ---------------------------------------------------------------------------
// generatorTool: options -> generated text / image / svg / element
// ---------------------------------------------------------------------------
export type GenOutput =
  | string
  | HTMLCanvasElement
  | {
      text?: string;
      canvas?: HTMLCanvasElement;
      svg?: string;
      element?: HTMLElement;
      /** Download file name (extension decides type). */
      filename?: string;
      stats?: Stat[];
    };
export interface GeneratorToolConfig {
  options?: OptionSpec[];
  generate: (opts: OptionValues) => GenOutput | Promise<GenOutput>;
  /** Re-generate on option change (default true). */
  live?: boolean;
  /** Show a Regenerate button (for random output). */
  regenerate?: boolean;
  generateLabel?: string;
  outputLabel?: string;
  mono?: boolean;
  rows?: number;
  /** Default download name for text output. */
  filename?: string;
  layout?: 'side' | 'stack';
}

export function generatorTool(cfg: GeneratorToolConfig): ToolMount {
  return (root) => {
    const outBox = h('div', { class: 'tk-col' });
    const actions = h('div', { class: 'tk-row' });
    let last: { text?: string; canvas?: HTMLCanvasElement; svg?: string; filename?: string } = {};
    let seq = 0;
    async function run() {
      const my = ++seq;
      let r: GenOutput;
      try {
        r = await cfg.generate(opts?.values ?? {});
      } catch (e: any) {
        if (my === seq) {
          setChildren(outBox, notice(e?.message ?? String(e), 'warn'));
          setChildren(actions);
        }
        return;
      }
      if (my !== seq) return;
      const o =
        typeof r === 'string' ? { text: r } : r instanceof HTMLCanvasElement ? { canvas: r } : r;
      last = o;
      const parts: Child[] = [];
      const acts: HTMLElement[] = [];
      if (o.svg) {
        parts.push(previewBox(h('div', { html: o.svg, style: 'display:contents' })));
        acts.push(
          copyButton(() => o.svg!, 'Copy SVG'),
          downloadButton('SVG', () => o.svg!, o.filename ?? 'image.svg', 'image/svg+xml'),
        );
      }
      if (o.canvas) {
        parts.push(previewBox(o.canvas));
        acts.push(
          button('PNG', {
            size: 'sm',
            icon: 'download',
            variant: o.svg ? 'secondary' : 'primary',
            onClick: async () => downloadBlob(await canvasToBlob(o.canvas!), (o.filename ?? 'image.png').replace(/\.\w+$/, '.png')),
          }),
          button('JPG', {
            size: 'sm',
            icon: 'download',
            onClick: async () => {
              const c = document.createElement('canvas');
              c.width = o.canvas!.width;
              c.height = o.canvas!.height;
              const g = c.getContext('2d')!;
              g.fillStyle = '#fff';
              g.fillRect(0, 0, c.width, c.height);
              g.drawImage(o.canvas!, 0, 0);
              downloadBlob(await canvasToBlob(c, 'image/jpeg', 0.92), (o.filename ?? 'image.png').replace(/\.\w+$/, '.jpg'));
            },
          }),
        );
      }
      if (o.text !== undefined) {
        const ta = textarea({ rows: cfg.rows ?? 10, mono: cfg.mono, readonly: true });
        ta.value = o.text;
        parts.push(ta);
        acts.push(copyButton(() => ta.value), downloadButton('Download', () => ta.value, o.filename ?? cfg.filename ?? 'output.txt'));
      }
      if (o.element) parts.push(o.element);
      if ('stats' in o && o.stats) parts.push(statGrid(o.stats));
      setChildren(outBox, parts);
      setChildren(actions, acts);
    }
    const live = cfg.live !== false;
    const opts = cfg.options?.length ? renderOptions(cfg.options, live ? debounce(() => run(), 60) : undefined, { stack: cfg.layout !== 'stack' }) : null;
    const genBtn =
      cfg.regenerate || !live
        ? button(cfg.generateLabel ?? (cfg.regenerate ? 'Regenerate' : 'Generate'), {
            variant: 'primary',
            icon: cfg.regenerate ? 'refresh-cw' : 'play',
            onClick: () => run(),
          })
        : null;
    const out = panel({ title: cfg.outputLabel ?? 'Result', actions: [actions] }, outBox);
    const side = h('div', { class: 'tk-col' }, opts ? panel('Options', opts.el) : null, genBtn ? row(genBtn) : null);
    if (!opts && !genBtn) root.append(stack(out));
    else root.append(cfg.layout === 'stack' ? stack(side, out) : h('div', { class: 'tk-side' }, side, out));
    void last;
    run();
  };
}

// ---------------------------------------------------------------------------
// fileTool: file(s) in -> files / text / element out
// ---------------------------------------------------------------------------
export interface RunApi {
  /** Report progress 0..1 (null = indeterminate) with an optional label. */
  progress(fraction: number | null, label?: string): void;
  signal: AbortSignal;
  ctx: ToolContext;
}
export interface FileResult {
  files?: { name: string; blob: Blob }[];
  text?: string;
  textName?: string;
  element?: HTMLElement;
  stats?: Stat[];
  table?: { headers: string[]; rows: (string | number)[][] };
  message?: string;
  /** Name of the ZIP when several files are returned. */
  zipName?: string;
}
export interface FileToolConfig {
  accept: string;
  multiple?: boolean;
  label?: string;
  hint?: string;
  options?: OptionSpec[];
  runLabel?: string;
  minFiles?: number;
  /** Let the user reorder the file list (e.g. for merging). */
  reorder?: boolean;
  /** Run automatically when files or options change (for inspectors/viewers). */
  auto?: boolean;
  run: (files: File[], opts: OptionValues, api: RunApi) => Promise<FileResult | void> | FileResult | void;
  /** Optional element rendered above the options (e.g. instructions). */
  intro?: Child;
}

export function fileTool(cfg: FileToolConfig): ToolMount {
  return (root, ctx) => {
    let files: File[] = [];
    const list = h('div', { class: 'tk-files' });
    const out = h('div', { class: 'tk-col' });
    const prog = progressBar();
    const progLabel = h('div', { class: 'tk-hint' });
    const progWrap = h('div', { class: 'tk-col', style: 'gap:6px' }, prog, progLabel);
    progWrap.hidden = true;
    const opts = cfg.options?.length ? renderOptions(cfg.options, () => cfg.auto && files.length && go()) : null;
    const runBtn = button(cfg.runLabel ?? 'Process', { variant: 'primary', icon: 'play', size: 'lg', onClick: () => go() });
    const clearBtn = button('Clear', { variant: 'ghost', icon: 'trash', onClick: () => setFiles([]) });
    const drop = dropzone({
      accept: cfg.accept,
      multiple: cfg.multiple,
      ctx,
      label: cfg.label,
      hint: cfg.hint,
      onFiles: (f) => setFiles(cfg.multiple ? [...files, ...f] : f),
    });
    let abort: AbortController | null = null;

    function setFiles(f: File[]) {
      files = f;
      renderList();
      workspace.hidden = files.length === 0;
      drop.classList.toggle('compact', files.length > 0);
      setChildren(out);
      runBtn.disabled = files.length < (cfg.minFiles ?? 1);
      if (cfg.auto && files.length) go();
    }
    let dragFrom = -1;
    function renderList() {
      setChildren(
        list,
        files.map((f, i) => {
          const item = h(
            'div',
            { class: 'tk-file', draggable: cfg.reorder ? 'true' : undefined },
            cfg.reorder ? icon('grip-vertical') : icon('file'),
            h('span', { class: 'tk-file-name', title: f.name }, f.name),
            h('span', { class: 'tk-file-size' }, formatBytes(f.size)),
            cfg.reorder && cfg.multiple
              ? [
                  button('', { size: 'sm', variant: 'ghost', icon: 'arrow-up', title: 'Move up', disabled: i === 0, onClick: () => move(i, i - 1) }),
                  button('', { size: 'sm', variant: 'ghost', icon: 'arrow-down', title: 'Move down', disabled: i === files.length - 1, onClick: () => move(i, i + 1) }),
                ]
              : null,
            button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Remove', onClick: () => setFiles(files.filter((_, j) => j !== i)) }),
          );
          if (cfg.reorder) {
            item.addEventListener('dragstart', () => {
              dragFrom = i;
              item.classList.add('dragging');
            });
            item.addEventListener('dragend', () => item.classList.remove('dragging'));
            item.addEventListener('dragover', (e) => e.preventDefault());
            item.addEventListener('drop', (e) => {
              e.preventDefault();
              e.stopPropagation();
              if (dragFrom >= 0) move(dragFrom, i);
            });
          }
          return item;
        }),
      );
    }
    function move(a: number, b: number) {
      if (b < 0 || b >= files.length) return;
      const f = [...files];
      const [x] = f.splice(a, 1);
      f.splice(b, 0, x);
      files = f;
      renderList();
    }

    async function go() {
      if (files.length < (cfg.minFiles ?? 1)) {
        toast(`Add at least ${cfg.minFiles ?? 1} file${(cfg.minFiles ?? 1) > 1 ? 's' : ''}`, 'error');
        return;
      }
      abort?.abort();
      abort = new AbortController();
      const my = abort;
      progWrap.hidden = false;
      prog.set(null);
      progLabel.textContent = 'Working…';
      runBtn.disabled = true;
      setChildren(out);
      try {
        const r = await cfg.run(files, opts?.values ?? {}, {
          progress: (f, label) => {
            prog.set(f);
            if (label !== undefined) progLabel.textContent = label;
          },
          signal: my.signal,
          ctx,
        });
        if (my.signal.aborted) return;
        renderResult(r || {});
      } catch (e: any) {
        if (my.signal.aborted) return;
        console.warn(e);
        setChildren(out, notice(e?.message ?? String(e), 'error'));
      } finally {
        if (abort === my) {
          progWrap.hidden = true;
          runBtn.disabled = files.length < (cfg.minFiles ?? 1);
        }
      }
    }

    function renderResult(r: FileResult) {
      const parts: Child[] = [];
      if (r.message) parts.push(notice(r.message, 'success'));
      if (r.stats?.length) parts.push(statGrid(r.stats));
      if (r.files?.length) {
        const rows = r.files.map((f) =>
          h(
            'div',
            { class: 'tk-file' },
            icon('file'),
            h('span', { class: 'tk-file-name', title: f.name }, f.name),
            h('span', { class: 'tk-file-size' }, formatBytes(f.blob.size)),
            button('Download', { size: 'sm', variant: r.files!.length === 1 ? 'primary' : 'secondary', icon: 'download', onClick: () => downloadBlob(f.blob, f.name) }),
          ),
        );
        const all =
          r.files.length > 1
            ? row(
                button('Download all (ZIP)', {
                  variant: 'primary',
                  icon: 'file-archive',
                  onClick: (e) =>
                    busy(e.currentTarget as HTMLButtonElement, () =>
                      downloadZip(r.files!.map((f) => ({ name: f.name, data: f.blob })), r.zipName ?? 'files.zip'),
                    ),
                }),
              )
            : null;
        parts.push(panel(r.files.length > 1 ? `${r.files.length} files ready` : 'Your file is ready', h('div', { class: 'tk-files' }, rows), all ? h('div', { style: 'margin-top:10px' }, all) : null));
        if (r.files.length === 1) {
          // Auto-download single results is surprising; just highlight the button.
        }
      }
      if (r.text !== undefined) {
        const ta = textarea({ rows: 14, readonly: true, mono: true });
        ta.value = r.text;
        parts.push(
          panel(
            { title: 'Output', actions: [copyButton(() => ta.value), downloadButton('Download', () => ta.value, r.textName ?? 'output.txt')] },
            ta,
          ),
        );
      }
      if (r.table) parts.push(table(r.table.headers, r.table.rows));
      if (r.element) parts.push(r.element);
      setChildren(out, parts);
    }

    const workspace = h(
      'div',
      { class: 'tk-col' },
      panel({ title: cfg.multiple ? 'Files' : 'File', actions: [clearBtn] }, list),
      opts ? panel('Options', opts.el) : null,
      cfg.auto ? null : row(runBtn),
      progWrap,
      out,
    );
    workspace.hidden = true;
    root.append(stack(cfg.intro ?? null, drop, workspace));
  };
}

/** Utility for modules that implement several tools: map slug -> mount. */
export function tools(map: Record<string, ToolMount>) {
  return map;
}

export { extName };
