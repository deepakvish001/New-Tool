/**
 * The document studio: form on the left, live preview on the right, template thumbnails,
 * theme colours, drafts saved in this browser, and PDF / PNG / ZIP export.
 * Every document maker is a small config with a render() that returns pages.
 */
import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import type { ToolMount } from '../types';
import { renderOptions, defaultsOf, type OptionSpec, type RenderedOptions } from '../../lib/options';
import {
  h, stack, panel, button, input, textarea, field, setChildren, notice, toast, persisted, pickFiles, loadImage,
  downloadBlob, downloadZip, canvasToBlob, createCanvas, debounce, busy, select, colorInput, progressBar,
} from '../../lib/ui';
import { CanvasSurf, PdfSurf, loadFonts, type Surf } from './_docs-draw';

export type V = Record<string, any>;
export interface Theme {
  /** main colour */
  m: string;
  /** accent colour */
  a: string;
  /** light background */
  bg: string;
}
export interface Doc {
  w: number;
  h: number;
  pages: ((s: Surf) => void)[];
  file: string;
  /** One name per page: enables the "separate files" ZIP. */
  names?: string[];
  note?: string;
}
export interface ListSpec {
  list: string;
  label: string;
  add: string;
  fields: { key: string; label: string; type?: 'text' | 'textarea'; placeholder?: string; half?: boolean }[];
  default: Record<string, string>[];
}
export interface ImageSpec {
  image: string;
  label: string;
}
export type FormItem = OptionSpec | ListSpec | ImageSpec;
export interface Group {
  title: string;
  items: FormItem[];
  /** collapsed at first */
  closed?: boolean;
}
export interface RenderCtx {
  t: Theme;
  /** template id */
  tpl: string;
  img: Record<string, HTMLImageElement | undefined>;
  /** QR matrix for a text (never throws on long input; returns null instead) */
  qr: (text: string) => { size: number; data: ArrayLike<number> } | null;
}
export interface StudioConfig {
  id: string;
  templates: { id: string; label: string }[];
  templateLabel?: string;
  themes: [string, string, string, string][]; // name, main, accent, background
  groups: Group[];
  render: (v: V, c: RenderCtx) => Doc;
  /** PNG resolution */
  dpi?: number;
  /** Presets that fill several fields at once */
  presets?: { label: string; options: { value: string; label: string; set: V }[] };
}

const isList = (i: FormItem): i is ListSpec => 'list' in i;
const isImage = (i: FormItem): i is ImageSpec => 'image' in i;

let styled = false;
function style() {
  if (styled) return;
  styled = true;
  document.head.append(
    h('style', null, `
.ds{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:16px;align-items:start}
.ds-form{display:flex;flex-direction:column;gap:12px;min-width:0}
.ds-prev{position:sticky;top:76px;display:flex;flex-direction:column;gap:12px;min-width:0}
.ds-pages{background:var(--surface-2);border:1px solid var(--border);border-radius:var(--radius);padding:16px;display:flex;flex-direction:column;gap:16px;align-items:center;max-height:76vh;overflow:auto}
.ds-pages canvas{max-width:100%;height:auto;display:block;box-shadow:0 1px 3px rgba(0,0,0,.18),0 8px 24px rgba(0,0,0,.14)}
.ds-tpls{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:10px}
.ds-tpl{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:6px;padding:8px 6px;border:1.5px solid var(--border);border-radius:var(--radius);background:var(--surface);color:var(--text-2);cursor:pointer;font:inherit;font-size:.76rem;font-weight:600;line-height:1.2;text-align:center}
.ds-tpl canvas{max-width:100%;max-height:104px;box-shadow:0 1px 4px rgba(0,0,0,.2);background:#fff}
.ds-tpl:hover{border-color:var(--text-2)}
.ds-tpl[aria-pressed=true]{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent);color:var(--text)}
.ds-themes{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}
.ds-theme{width:36px;height:36px;border-radius:50%;border:2px solid var(--border);padding:0;cursor:pointer;overflow:hidden}
.ds-theme[aria-pressed=true]{outline:2px solid var(--accent);outline-offset:2px}
.ds-group>summary{cursor:pointer;font-weight:650;list-style:none;display:flex;justify-content:space-between;align-items:center}
.ds-group>summary::-webkit-details-marker{display:none}
.ds-group>summary::after{content:"+";font-size:1.15rem;color:var(--text-2);line-height:1}
.ds-group[open]>summary::after{content:"\\2212"}
.ds-group[open]>summary{margin-bottom:12px}
.ds-body{display:flex;flex-direction:column;gap:14px}
.ds-item{border:1px solid var(--border);border-radius:var(--radius);padding:12px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;background:var(--surface-2)}
.ds-item>*{grid-column:1/-1}.ds-item>.half{grid-column:auto}
.ds-item .tools{display:flex;justify-content:flex-end;gap:4px}
.ds-imgrow{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.ds-imgrow img{width:44px;height:44px;object-fit:cover;border-radius:8px;border:1px solid var(--border)}
@media (max-width:980px){.ds{grid-template-columns:minmax(0,1fr)}.ds-prev{position:static;order:-1}.ds-pages{max-height:60vh}}
@media (max-width:520px){.ds-item>.half{grid-column:1/-1}}
`),
  );
}

export const safeName = (s: string, fallback = 'document') =>
  String(s || '').normalize('NFC').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').trim().replace(/\s+/g, '-').slice(0, 60) || fallback;

export function qrMatrix(text: string) {
  if (!text.trim()) return null;
  try {
    // "example.com/menu" alone is read as plain text by many scanners, so complete it to a link.
    const s = text.trim();
    const bare = /^(?=[^\s@]+$)[a-z\d-]+(\.[a-z\d-]+)*\.[a-z]{2,}(:\d+)?([/?#]\S*)?$/i.test(s);
    const m = QRCode.create(bare ? 'https://' + s : s, { errorCorrectionLevel: 'M' }).modules;
    return { size: m.size, data: m.data as ArrayLike<number> };
  } catch {
    return null;
  }
}

export function drawPage(doc: Doc, i: number, k: number): HTMLCanvasElement {
  const c = createCanvas(doc.w * k, doc.h * k);
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, c.width, c.height);
  doc.pages[i](new CanvasSurf(g, doc.w, doc.h, k));
  return c;
}
export function makePdf(doc: Doc, only?: number): Blob {
  const o = doc.w > doc.h ? 'landscape' : 'portrait';
  const pdf = new jsPDF({ unit: 'mm', format: [doc.w, doc.h], orientation: o, compress: true });
  const list = only === undefined ? doc.pages : [doc.pages[only]];
  list.forEach((p, i) => {
    if (i) pdf.addPage([doc.w, doc.h], o);
    p(new PdfSurf(pdf, doc.w, doc.h));
  });
  pdf.setProperties({ title: doc.file, creator: 'Tuloza' });
  return pdf.output('blob');
}

/** Shrink an uploaded picture so drafts stay small. Keeps transparency. */
export async function shrink(f: File): Promise<string> {
  const im = await loadImage(f);
  const k = Math.min(1, 1000 / Math.max(im.naturalWidth, im.naturalHeight));
  const c = createCanvas(im.naturalWidth * k, im.naturalHeight * k);
  c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height);
  return /png|svg|webp|gif/.test(f.type) ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.88);
}

export function studio(cfg: StudioConfig): ToolMount {
  return async (root, ctx) => {
    style();
    const store = persisted<{ v: V; t: Theme; tpl: string } | null>('docs-' + cfg.id, null);
    const items = cfg.groups.flatMap((g) => g.items);
    const specs = items.filter((i): i is OptionSpec => !isList(i) && !isImage(i));
    const toTheme = (x: [string, string, string, string]): Theme => ({ m: x[1], a: x[2], bg: x[3] });
    const fresh = (): V => {
      const v: V = defaultsOf(specs);
      for (const i of items) {
        if (isList(i)) v[i.list] = i.default.map((r) => ({ ...r }));
        if (isImage(i)) v[i.image] = '';
      }
      return v;
    };
    const saved = store.get();
    let v: V = { ...fresh(), ...(saved?.v ?? {}) };
    // JSON turns empty numbers into null.
    for (const s of specs) if (v[s.key] === null) v[s.key] = s.type === 'number' ? NaN : '';
    for (const i of items) if (isList(i) && !Array.isArray(v[i.list])) v[i.list] = [];
    let theme: Theme = { ...toTheme(cfg.themes[0]), ...(saved?.t ?? {}) };
    let tpl = cfg.templates.some((t) => t.id === saved?.tpl) ? saved!.tpl : cfg.templates[0].id;
    const imgs = new Map<string, HTMLImageElement>();
    let doc: Doc | null = null;

    const pagesEl = h('div', { class: 'ds-pages', tabindex: 0, 'aria-label': 'Preview' });
    const msg = h('div');
    const info = h('div', { class: 'tk-hint' });
    const form = h('div', { class: 'ds-form' });
    const bar = progressBar();
    bar.hidden = true;

    const context = (id: string): RenderCtx => ({
      t: theme,
      tpl: id,
      img: Object.fromEntries(items.filter(isImage).map((i) => [i.image, v[i.image] ? imgs.get(v[i.image]) : undefined])),
      qr: qrMatrix,
    });
    const loadImages = () =>
      Promise.all(
        items.filter(isImage).map(async (i) => {
          const src = v[i.image];
          if (!src || imgs.has(src)) return;
          try {
            imgs.set(src, await loadImage(src));
          } catch {
            v[i.image] = '';
          }
        }),
      );

    let seq = 0;
    async function draw() {
      const my = ++seq;
      await loadImages();
      if (my !== seq || ctx.signal.aborted) return;
      try {
        doc = cfg.render(v, context(tpl));
        if (!doc.pages.length) throw new Error('Nothing to show yet. Fill in the form.');
        const shown = Math.min(doc.pages.length, 12);
        const px = Math.min((shown > 3 ? 760 : 1100) / doc.w, 1500 / doc.h);
        setChildren(pagesEl, Array.from({ length: shown }, (_, i) => drawPage(doc!, i, px)));
        setChildren(msg);
        const n = doc.pages.length;
        info.textContent = `${n} page${n === 1 ? '' : 's'} · ${+doc.w.toFixed(1)} × ${+doc.h.toFixed(1)} mm${n > shown ? ` · showing the first ${shown}` : ''}${doc.note ? ' · ' + doc.note : ''}`;
        zipPdf.hidden = zipPng.hidden = !(doc.names && n > 1);
      } catch (e: any) {
        doc = null;
        setChildren(msg, notice(e?.message ?? String(e), 'error'));
      }
    }
    const thumbs = new Map<string, HTMLElement>();
    const drawThumbs = debounce(() => {
      if (ctx.signal.aborted) return;
      for (const [id, holder] of thumbs) {
        try {
          const d = cfg.render(v, context(id));
          if (d.pages.length) setChildren(holder, drawPage({ ...d, pages: d.pages.slice(0, 1) }, 0, 200 / Math.max(d.w, d.h)));
        } catch {
          setChildren(holder);
        }
      }
    }, 500);
    const redraw = debounce(() => {
      store.set({ v, t: theme, tpl });
      draw();
      drawThumbs();
    }, 160);

    // ---- templates
    const tplButtons = cfg.templates.map((t) => {
      const holder = h('span');
      thumbs.set(t.id, holder);
      const b = h('button', { type: 'button', class: 'ds-tpl', 'aria-pressed': String(t.id === tpl), onClick: () => {
        tpl = t.id;
        tplButtons.forEach((x, i) => x.setAttribute('aria-pressed', String(cfg.templates[i].id === tpl)));
        redraw();
      } }, holder, h('span', null, t.label));
      return b;
    });

    function build() {
      const mainC = colorInput({ value: theme.m, onInput: (c) => ((theme = { ...theme, m: c }), mark(), redraw()) });
      const accC = colorInput({ value: theme.a, onInput: (c) => ((theme = { ...theme, a: c }), mark(), redraw()) });
      const bgC = colorInput({ value: theme.bg, onInput: (c) => ((theme = { ...theme, bg: c }), mark(), redraw()) });
      const chips = cfg.themes.map((x) =>
        h('button', {
          type: 'button', class: 'ds-theme', title: x[0], 'aria-label': `Colour theme: ${x[0]}`,
          style: `background:linear-gradient(135deg,${x[1]} 0 50%,${x[2]} 50% 75%,${x[3]} 75%)`,
          onClick: () => {
            theme = toTheme(x);
            mainC.value = theme.m;
            accC.value = theme.a;
            bgC.value = theme.bg;
            mark();
            redraw();
          },
        }),
      );
      const mark = () => chips.forEach((c, i) => c.setAttribute('aria-pressed', String(cfg.themes[i][1] === theme.m && cfg.themes[i][2] === theme.a && cfg.themes[i][3] === theme.bg)));
      mark();

      const forms: RenderedOptions[] = [];
      const groups = cfg.groups.map((g) => {
        const body = h('div', { class: 'ds-body' });
        let run: OptionSpec[] = [];
        const flush = () => {
          if (!run.length) return;
          const f = renderOptions(run, (vals, key) => {
            v[key] = vals[key];
            // Other groups may have showIf conditions on this value.
            for (const o of forms) if (o !== f) Object.assign(o.values, { [key]: vals[key] }), o.refresh();
            redraw();
          }, { initial: v });
          forms.push(f);
          body.append(f.el);
          run = [];
        };
        for (const i of g.items) {
          if (isList(i)) {
            flush();
            body.append(listEditor(i));
          } else if (isImage(i)) {
            flush();
            body.append(imageField(i));
          } else run.push(i);
        }
        flush();
        return h('details', { class: 'tk-panel ds-group', open: g.closed ? undefined : true }, h('summary', null, g.title), body);
      });

      const preset = cfg.presets
        ? panel(cfg.presets.label, select([{ value: '', label: 'Choose…' }, ...cfg.presets.options.map((o) => ({ value: o.value, label: o.label }))], {
            onChange: (id) => {
              const p = cfg.presets!.options.find((o) => o.value === id);
              if (!p) return;
              // Fields that another preset filled in go back to their sample text; the user's own text stays.
              const base = fresh();
              for (const o of cfg.presets!.options)
                for (const [k, x] of Object.entries(o.set)) if (!(k in p.set) && v[k] === x) v[k] = base[k];
              v = { ...v, ...p.set };
              build();
              redraw();
            },
          }))
        : null;
      setChildren(
        form,
        panel(cfg.templateLabel ?? 'Template', h('div', { class: 'ds-tpls' }, tplButtons)),
        preset,
        groups,
        h('details', { class: 'tk-panel ds-group', open: true }, h('summary', null, 'Colours'), h('div', { class: 'ds-themes' }, chips),
          h('div', { class: 'tk-options' }, field('Main', mainC), field('Accent', accC), field('Background', bgC))),
      );
    }

    function listEditor(spec: ListSpec): HTMLElement {
      const box = h('div', { class: 'ds-body' });
      const paint = () => {
        const rows: Record<string, string>[] = v[spec.list];
        const move = (i: number, d: number) => {
          const [r] = rows.splice(i, 1);
          rows.splice(i + d, 0, r);
          paint();
          redraw();
        };
        setChildren(
          box,
          h('div', { class: 'tk-label' }, spec.label),
          rows.map((r, i) =>
            h('div', { class: 'ds-item' },
              spec.fields.map((f) => {
                const set = (x: string) => ((r[f.key] = x), redraw());
                const el = f.type === 'textarea'
                  ? textarea({ rows: 3, value: r[f.key] ?? '', placeholder: f.placeholder })
                  : input({ value: r[f.key] ?? '', placeholder: f.placeholder });
                el.addEventListener('input', () => set(el.value));
                return field(f.label, el, undefined, f.half ? 'half' : '');
              }),
              h('div', { class: 'tools' },
                i > 0 && button('', { icon: 'arrow-up', size: 'sm', variant: 'ghost', title: 'Move up', onClick: () => move(i, -1) }),
                i < rows.length - 1 && button('', { icon: 'arrow-down', size: 'sm', variant: 'ghost', title: 'Move down', onClick: () => move(i, 1) }),
                button('', { icon: 'trash', size: 'sm', variant: 'ghost', title: 'Remove', onClick: () => (rows.splice(i, 1), paint(), redraw()) }),
              ),
            ),
          ),
          h('div', null, button(spec.add, { icon: 'plus', size: 'sm', onClick: () => (rows.push(Object.fromEntries(spec.fields.map((f) => [f.key, '']))), paint(), redraw()) })),
        );
      };
      paint();
      return box;
    }

    function imageField(spec: ImageSpec): HTMLElement {
      const box = h('div', { class: 'ds-imgrow' });
      const paint = () =>
        setChildren(
          box,
          v[spec.image] ? h('img', { src: v[spec.image], alt: '' }) : null,
          button(v[spec.image] ? 'Change' : 'Choose image', {
            icon: 'image', size: 'sm',
            onClick: async () => {
              const [f] = await pickFiles('image/*');
              if (!f) return;
              try {
                v[spec.image] = await shrink(f);
                paint();
                redraw();
              } catch (e: any) {
                toast(e?.message ?? 'Could not read this image', 'error');
              }
            },
          }),
          v[spec.image] ? button('Remove', { size: 'sm', variant: 'ghost', onClick: () => ((v[spec.image] = ''), paint(), redraw()) }) : null,
        );
      paint();
      return field(spec.label, box);
    }

    // ---- export
    const guard = (btn: HTMLButtonElement, fn: (d: Doc) => Promise<void>) =>
      btn.addEventListener('click', () =>
        busy(btn, async () => {
          await draw();
          if (!doc) return toast('Fix the form first', 'error');
          try {
            await fn(doc);
          } catch (e: any) {
            toast(e?.message ?? 'Export failed', 'error');
          } finally {
            bar.hidden = true;
          }
        }),
      );
    const pause = () => new Promise((r) => setTimeout(r));
    const pxPerMm = (d: Doc) => Math.min((cfg.dpi ?? 300) / 25.4, 6000 / Math.max(d.w, d.h));
    const png = async (d: Doc, i: number) => canvasToBlob(drawPage(d, i, pxPerMm(d)));
    const pdfBtn = button('Download PDF', { icon: 'download', variant: 'primary' });
    const pngBtn = button('PNG', { icon: 'image' });
    const zipPdf = button('One PDF each (ZIP)', { icon: 'file-archive' });
    const zipPng = button('One PNG each (ZIP)', { icon: 'file-archive' });
    guard(pdfBtn, async (d) => {
      await pause();
      downloadBlob(makePdf(d), d.file + '.pdf');
    });
    const zipAll = async (d: Doc, ext: 'pdf' | 'png') => {
      const files: { name: string; data: Blob }[] = [];
      bar.hidden = false;
      for (let i = 0; i < d.pages.length; i++) {
        bar.set(i / d.pages.length);
        await pause();
        if (ctx.signal.aborted) return;
        const name = d.names?.[i] ? safeName(d.names[i]) : `${d.file}-${String(i + 1).padStart(2, '0')}`;
        files.push({ name: `${name}.${ext}`, data: ext === 'pdf' ? makePdf(d, i) : await png(d, i) });
      }
      await downloadZip(files, d.file + '.zip');
    };
    guard(pngBtn, async (d) => {
      if (d.pages.length === 1) downloadBlob(await png(d, 0), d.file + '.png');
      else await zipAll(d, 'png');
    });
    guard(zipPdf, (d) => zipAll(d, 'pdf'));
    guard(zipPng, (d) => zipAll(d, 'png'));
    const reset = button('Reset', {
      icon: 'rotate-ccw', variant: 'ghost',
      onClick: () => {
        if (!confirm('Clear your saved draft and start again from the sample?')) return;
        v = fresh();
        theme = toTheme(cfg.themes[0]);
        build();
        redraw();
      },
    });

    root.append(
      stack(
        h('div', { class: 'ds' }, form,
          h('div', { class: 'ds-prev' }, h('div', { class: 'tk-row' }, pdfBtn, pngBtn, zipPdf, zipPng, reset), bar, msg, pagesEl, info,
            h('div', { class: 'tk-hint' }, 'Your draft is saved only in this browser. For printing, choose "Actual size" or 100% in the print dialog.'))),
      ),
    );
    build();
    await loadFonts();
    await draw();
    drawThumbs();
  };
}

// ---------------------------------------------------------------------------
// Shared pieces for the individual makers
// ---------------------------------------------------------------------------
export const PAPERS: Record<string, [number, number, string]> = {
  a3: [297, 420, 'A3'],
  a4: [210, 297, 'A4'],
  a5: [148, 210, 'A5'],
  a6: [105, 148, 'A6'],
  letter: [215.9, 279.4, 'US Letter'],
  '5x7': [127, 177.8, '5 × 7 in card'],
  '4x6': [101.6, 152.4, '4 × 6 in card'],
  square: [140, 140, 'Square (social post)'],
  story: [101.25, 180, 'Phone screen (9:16)'],
};
export const paperOption = (keys: string[], def = keys[0], label = 'Size'): OptionSpec => ({
  key: 'paper', label, type: 'select', default: def, options: keys.map((k) => ({ value: k, label: PAPERS[k][2] })),
});
export const paperOf = (v: V, landscape = false): [number, number] => {
  const [w, h2] = PAPERS[v.paper] ?? PAPERS.a4;
  return landscape ? [h2, w] : [w, h2];
};
export const linesOf = (t: any) => String(t ?? '').split('\n').map((x) => x.trim()).filter(Boolean);

/** Print many small cards on sheets, with cut marks. */
export function sheets(count: number, cw: number, ch: number, page: [number, number], draw: (s: Surf, i: number) => void, o: { gap?: number; marks?: boolean; outline?: boolean; margin?: number } = {}): { pages: ((s: Surf) => void)[]; per: number } {
  const gap = o.gap ?? 0;
  const m = o.margin ?? 6;
  const nx = Math.max(1, Math.floor((page[0] - 2 * m + gap + 0.01) / (cw + gap)));
  const ny = Math.max(1, Math.floor((page[1] - 2 * m + gap + 0.01) / (ch + gap)));
  const per = nx * ny;
  const x0 = (page[0] - nx * cw - (nx - 1) * gap) / 2;
  const y0 = (page[1] - ny * ch - (ny - 1) * gap) / 2;
  const pages = Array.from({ length: Math.ceil(count / per) }, (_, p) => (s: Surf) => {
    for (let j = 0; j < per && p * per + j < count; j++) {
      const x = x0 + (j % nx) * (cw + gap);
      const y = y0 + Math.floor(j / nx) * (ch + gap);
      s.sub(x, y, cw, ch, (z) => draw(z, p * per + j));
      if (o.outline) s.rect(x, y, cw, ch, { stroke: '#c9c9cf', lw: 0.1, dash: [1, 1] });
    }
    if (o.marks !== false) {
      const c = '#9a9aa2';
      const L = Math.min(4, x0 - 1);
      const T = Math.min(4, y0 - 1);
      for (let i = 0; i < nx; i++)
        for (const x of [x0 + i * (cw + gap), x0 + i * (cw + gap) + cw]) {
          if (T <= 0) continue;
          s.line(x, y0 - 1 - T, x, y0 - 1, c, 0.1);
          s.line(x, page[1] - y0 + 1, x, page[1] - y0 + 1 + T, c, 0.1);
        }
      for (let i = 0; i < ny; i++)
        for (const y of [y0 + i * (ch + gap), y0 + i * (ch + gap) + ch]) {
          if (L <= 0) continue;
          s.line(x0 - 1 - L, y, x0 - 1, y, c, 0.1);
          s.line(page[0] - x0 + 1, y, page[0] - x0 + 1 + L, y, c, 0.1);
        }
    }
  });
  return { pages, per };
}

export const fmtDate = (iso: string, locale = 'en-GB', o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '');
  if (!m) return String(iso ?? '');
  return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString(locale, o);
};
/** Date language that matches the text it is printed with. */
export const localeFor = (...t: unknown[]) => (/[\u0900-\u097f]/.test(t.join(' ')) ? 'hi-IN' : 'en-GB');
export const isoToday = (add = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + add);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const parseISO = (iso: string): Date => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '');
  if (!m) throw new Error('Choose a valid date.');
  return new Date(+m[1], +m[2] - 1, +m[3]);
};
