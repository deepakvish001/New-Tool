/** Helpers shared by the "money" pack: row based calculators, secure random numbers, SVG export. */
import type { ToolMount } from '../types';
import { h, stack, panel, button, notice, statGrid, setChildren, debounce, persisted, canvasToBlob, downloadBlob, downloadText, toast, type Stat, type Child } from '../../lib/ui';
import { renderOptions, type OptionSpec, type OptionValues } from '../../lib/options';
import { rowsEditor, type Row, type RowCol } from './_rows';

export type { Row, RowCol };
export const num = (v: unknown, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
export const bad = (error: string) => ({ error });

export interface RowResult {
  error?: string;
  results?: Stat[];
  note?: string;
  elements?: Child[];
}
export interface RowToolConfig {
  cols: RowCol[];
  initial: Row[] | (() => Row[]);
  blank: () => Row;
  fields?: OptionSpec[];
  rowsTitle: string;
  addLabel?: string;
  min?: number;
  /** Save rows and fields in this browser under this key. */
  store?: string;
  compute: (rows: Row[], v: OptionValues) => RowResult;
}

/** Options + editable table in, stats and tables out. */
export function rowTool(cfg: RowToolConfig): ToolMount {
  return (root) => {
    const defaults = () => (typeof cfg.initial === 'function' ? cfg.initial() : cfg.initial);
    const store = cfg.store ? persisted<{ rows: Row[]; values: OptionValues } | null>(cfg.store, null) : null;
    const saved = store?.get();
    const box = h('div', { class: 'tk-col' });
    const run = debounce(() => {
      if (store) store.set({ rows: editor.rows, values: opts?.values ?? {} });
      let r: RowResult;
      try {
        r = cfg.compute(editor.rows, opts?.values ?? {});
      } catch (e: any) {
        r = { error: e?.message ?? 'Something went wrong. Check your inputs.' };
      }
      if (r.error) return setChildren(box, notice(r.error, 'warn'));
      setChildren(box, r.results?.length ? statGrid(r.results) : null, r.note ? h('p', { class: 'tk-hint', style: 'margin:0' }, r.note) : null, r.elements ?? []);
    }, 60);
    const initial = Object.fromEntries(Object.entries(saved?.values ?? {}).filter(([, v]) => v !== null));
    const opts = cfg.fields?.length ? renderOptions(cfg.fields, run, { initial }) : null;
    const editor = rowsEditor(cfg.cols, Array.isArray(saved?.rows) && saved.rows.length ? saved.rows : defaults(), {
      onChange: run,
      blank: cfg.blank,
      addLabel: cfg.addLabel,
      min: cfg.min,
    });
    const actions = [button('Reset', { size: 'sm', variant: 'ghost', icon: 'rotate-ccw', onClick: () => editor.set(defaults()) })];
    root.append(
      stack(
        opts ? panel('Settings', opts.el) : null,
        panel({ title: cfg.rowsTitle, actions }, editor.el),
        panel('Result', box),
        store ? h('p', { class: 'tk-hint', style: 'margin:0' }, 'Your entries are saved only in this browser.') : null,
      ),
    );
    run();
  };
}

/** Secure uniform integer in [min, max]. */
export function randInt(min: number, max: number): number {
  const span = max - min + 1;
  if (!(span > 0) || span > 2 ** 48) throw new Error('The range is not valid.');
  const limit = Math.floor(2 ** 48 / span) * span;
  const buf = new Uint32Array(2);
  for (;;) {
    crypto.getRandomValues(buf);
    const x = (buf[0] & 0xffff) * 2 ** 32 + buf[1];
    if (x < limit) return min + (x % span);
  }
}

const NS = 'http://www.w3.org/2000/svg';
export type SvgAttrs = Record<string, string | number | undefined>;
/** Create an SVG element. Text children are added as text nodes, never parsed. */
export function svg(tag: string, attrs: SvgAttrs = {}, ...kids: (Node | string | null | undefined)[]): SVGElement {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined) el.setAttribute(k, String(v));
  for (const k of kids) if (k !== null && k !== undefined) el.append(k);
  return el;
}

/** Break text into lines that fit a pixel width. */
let mctx: CanvasRenderingContext2D | null = null;
export function wrapText(text: string, width: number, font = '13px Helvetica, Arial, sans-serif', maxLines = 99): string[] {
  mctx ??= document.createElement('canvas').getContext('2d');
  const g = mctx!;
  g.font = font;
  const out: string[] = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (let word of para.split(/\s+/).filter(Boolean)) {
      if (g.measureText(line ? `${line} ${word}` : word).width <= width) {
        line = line ? `${line} ${word}` : word;
        continue;
      }
      if (line) out.push(line);
      while (g.measureText(word).width > width && word.length > 1) {
        let n = word.length - 1;
        while (n > 1 && g.measureText(word.slice(0, n)).width > width) n--;
        out.push(word.slice(0, n));
        word = word.slice(n);
      }
      line = word;
    }
    if (line) out.push(line);
  }
  if (out.length > maxLines) {
    out.length = maxLines;
    out[maxLines - 1] = out[maxLines - 1].replace(/.{1,2}$/, '') + '…';
  }
  return out;
}

/** Download buttons for an SVG drawing (PNG at 2x and SVG). */
export function svgButtons(get: () => SVGElement | null, name: string): HTMLElement[] {
  const source = (el: SVGElement) => {
    const c = el.cloneNode(true) as SVGElement;
    const vb = (el.getAttribute('viewBox') ?? '0 0 800 600').split(/\s+/).map(Number);
    c.removeAttribute('style');
    c.setAttribute('xmlns', NS);
    c.setAttribute('width', String(vb[2]));
    c.setAttribute('height', String(vb[3]));
    return { xml: new XMLSerializer().serializeToString(c), w: vb[2], h: vb[3] };
  };
  const png = async () => {
    const el = get();
    if (!el) return toast('Nothing to download yet', 'error');
    const { xml, w, h: hh } = source(el);
    const url = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml' }));
    try {
      const img = new Image();
      await new Promise<void>((ok, fail) => {
        img.onload = () => ok();
        img.onerror = () => fail(new Error('The browser could not draw this chart.'));
        img.src = url;
      });
      const scale = Math.max(0.25, Math.min(2, 12000 / Math.max(w, hh)));
      const c = document.createElement('canvas');
      c.width = Math.round(w * scale);
      c.height = Math.round(hh * scale);
      const g = c.getContext('2d')!;
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      downloadBlob(await canvasToBlob(c, 'image/png'), `${name}.png`);
    } catch (e: any) {
      toast(e?.message ?? 'Export failed', 'error');
    } finally {
      URL.revokeObjectURL(url);
    }
  };
  return [
    button('PNG', { size: 'sm', icon: 'download', onClick: () => void png() }),
    button('SVG', {
      size: 'sm',
      variant: 'ghost',
      icon: 'download',
      onClick: () => {
        const el = get();
        if (el) downloadText(source(el).xml, `${name}.svg`, 'image/svg+xml');
      },
    }),
  ];
}
