/** Shared parts of the Excel tools: the worker, the box that takes a table, progress with a stop button, previews. */
import { baseName, button, checkbox, downloadBlob, dropzone, field, h, notice, progressBar, select, setChildren, setSelectOptions, textarea, toast, type Child } from '../../lib/ui';
import type { ToolContext } from '../types';
import { injectCss } from './_kit';
import { virtualGrid } from './_grid';
import type { Kind } from './_sheets-cells';
import type { Ref, SheetInfo, TableInfo } from './_sheets-worker';

injectCss(
  'sheets',
  `
.sh-warn{display:flex;flex-direction:column;gap:8px}
.sh-warn:empty,.sh-warn[hidden]{display:none}
.sh-job{display:flex;align-items:center;gap:12px}
.sh-job[hidden]{display:none}
.sh-job .tk-progress{flex:1 1 auto}
.sh-job .tk-hint{flex:0 1 auto;max-width:45%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sh-dl{display:flex;flex-wrap:wrap;gap:8px}
.sh-list{display:flex;flex-direction:column;gap:8px}
.sh-item{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:10px 14px;border-radius:14px;background:var(--card)}
.sh-item b{overflow-wrap:anywhere;font-weight:600}
.sh-grow{flex:1 1 160px;min-width:0}
.sh-more summary{min-height:44px;display:flex;align-items:center;gap:8px;font-weight:600;color:var(--ink)}
.sh-more summary::before{content:'';width:8px;height:8px;border:solid currentColor;border-width:0 2.5px 2.5px 0;transform:rotate(-45deg);transition:transform .15s;margin:0 4px}
.sh-more[open]>summary::before{transform:rotate(45deg)}
.sh-more>summary::-webkit-details-marker{display:none}
.sh-more>:not(summary){margin-top:8px}
.sh-pages{display:flex;align-items:center;gap:8px;justify-content:space-between}
.sh-table td.sh-add,.sh-key.sh-add{background:#c6efce;color:#0b3d1a}
.sh-table td.sh-del,.sh-key.sh-del{background:#ffc7ce;color:#5c0910}
.sh-table td.sh-chg,.sh-key.sh-chg{background:#ffeb9c;color:#4a3800}
.sh-table tbody tr:hover td.sh-add{background:#c6efce}.sh-table tbody tr:hover td.sh-del{background:#ffc7ce}.sh-table tbody tr:hover td.sh-chg{background:#ffeb9c}
.sh-table td s{opacity:.75;margin-right:6px}
.sh-table td{max-width:340px;overflow:hidden;text-overflow:ellipsis}
.sh-steps{margin:0;padding-left:1.3em;display:flex;flex-direction:column;gap:6px}
.sh-empty{padding:22px;text-align:center;color:var(--text-3)}
.sh-scroll{max-height:260px;overflow:auto;padding-right:4px}
.sh-opts{align-items:flex-start!important}
@media (min-width:760px){.sh-opts>.is-check{padding-top:26px}}
@media (pointer:coarse){#tool-root .tk-btn.sh-tap,#tool-root .sh-dl .tk-btn.sm{height:44px;min-height:44px}#tool-root .tk-btn.icon-only.sh-tap{width:44px;min-width:44px}}
`,
);

/** "1 row", "5 rows". */
export const pl = (n: number, one: string, many: string) => `${n.toLocaleString('en-IN')} ${n === 1 ? one : many}`;
export const hindi = () => document.documentElement.lang === 'hi';
export const EXCEL = '.xlsx,.xlsm,.xlsb,.xls,.ods,.csv,.tsv,.txt,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,application/vnd.oasis.opendocument.spreadsheet';
/** Text that must stay as the visitor wrote it, also on the Hindi page. */
export const own = (s: Child, tag = 'span') => h(tag, { 'data-no-translate': '' }, s);

// ---------------------------------------------------------------------------
// The worker
// ---------------------------------------------------------------------------
export class Stopped extends Error {}
type Prog = (f: number | null, label?: string) => void;
export class Engine {
  private w: Worker | null = null;
  private n = 0;
  private books = new Map<string, { name: string; file?: File; src?: string }>();
  private open = new Set<string>();
  private wait = new Map<number, { ok: (v: any) => void; bad: (e: Error) => void; prog?: Prog }>();
  constructor(ctx: ToolContext) {
    ctx.signal.addEventListener('abort', () => this.w?.terminate());
  }
  private send<T>(method: string, args: unknown, prog?: Prog): Promise<T> {
    if (!this.w) {
      this.w = new Worker(new URL('./_sheets-worker.ts', import.meta.url), { type: 'module' });
      this.w.onmessage = (e) => {
        const { id, f, label, out, error } = e.data;
        const p = this.wait.get(id);
        if (!p) return;
        if (f !== undefined) return void p.prog?.(f, label);
        this.wait.delete(id);
        if (error !== undefined) p.bad(new Error(error));
        else p.ok(out);
      };
      this.w.onerror = (e) => {
        e.preventDefault?.();
        this.fail(new Error('Your browser ran out of memory or could not start. Try a smaller file.'));
      };
    }
    return new Promise((ok, bad) => {
      const id = ++this.n;
      this.wait.set(id, { ok, bad, prog });
      this.w!.postMessage({ id, method, args });
    });
  }
  private fail(e: Error) {
    this.w?.terminate();
    this.w = null;
    this.open.clear();
    const all = [...this.wait.values()];
    this.wait.clear();
    all.forEach((p) => p.bad(e));
  }
  /** Ends what is running. Files are read again when they are needed. */
  stop() {
    this.fail(new Stopped('Stopped.'));
  }
  async add(src: File | string, name: string, prog?: Prog): Promise<{ id: string; sheets: SheetInfo[] }> {
    const id = 'b' + ++this.n;
    const book = typeof src === 'string' ? { name, src } : { name, file: src };
    const r = await this.send<{ sheets: SheetInfo[] }>('open', { id, ...book }, prog);
    this.books.set(id, book);
    this.open.add(id);
    return { id, sheets: r.sheets };
  }
  drop(id: string) {
    this.books.delete(id);
    if (this.open.delete(id)) void this.send('close', { id }).catch(() => {});
  }
  async run<T>(method: string, args: unknown, prog?: Prog): Promise<T> {
    for (const [id, b] of this.books)
      if (!this.open.has(id)) {
        await this.send('open', { id, ...b });
        this.open.add(id);
      }
    return this.send<T>(method, args, prog);
  }
}

/** Progress line with a stop button. job() shows errors in `out` and gives undefined when it was stopped. */
export function jobBar(engine: Engine) {
  const bar = progressBar();
  const label = h('span', { class: 'tk-hint' });
  const stop = button('Stop', { size: 'sm', icon: 'square', attrs: { class: 'tk-btn sm sh-tap' }, onClick: () => engine.stop() });
  const el = h('div', { class: 'sh-job', hidden: true }, bar, label, stop);
  let run = 0;
  return {
    el,
    async job<T>(name: string, fn: (prog: Prog) => Promise<T>, onError: (e: Error) => void): Promise<T | undefined> {
      const mine = ++run;
      const prog: Prog = (f, l) => {
        if (mine !== run) return;
        bar.set(f);
        if (l) label.textContent = l;
      };
      const show = setTimeout(() => mine === run && (el.hidden = false), 250);
      label.textContent = name;
      bar.set(null);
      try {
        return await fn(prog);
      } catch (e: any) {
        if (e instanceof Stopped) toast('Stopped.');
        else onError(e instanceof Error ? e : new Error(String(e)));
        return undefined;
      } finally {
        clearTimeout(show);
        if (mine === run) el.hidden = true;
      }
    },
  };
}

// ---------------------------------------------------------------------------
// Taking a table
// ---------------------------------------------------------------------------
export interface Picked extends TableInfo {
  ref: Ref;
  name: string;
}
/** Options for "which row has the column names". */
export function headerOptions(s: SheetInfo) {
  return [{ value: '0', label: 'No column names' }, ...s.top.map((r, i) => ({ value: String(i + 1), label: `Row ${i + 1}: ${r.filter(Boolean).join(', ').replace(/\s+/g, ' ').slice(0, 50) || '(empty)'}` }))];
}
export function sheetWarnings(sheets: SheetInfo[]): HTMLElement[] {
  const cut = sheets.reduce((a, s) => a + s.cut, 0);
  const nov = sheets.reduce((a, s) => a + s.noValue, 0);
  return [
    cut ? notice(`Long numbers already cut short in this file, such as 9.87E+09: ${cut}. The missing digits can not be brought back. Take the original Excel file, or save the CSV again with that column as text.`, 'warn') : null,
    nov ? notice(`Formulas without a saved result: ${nov}. Those cells are empty here. Open the file in Excel, save it once and choose it again.`, 'warn') : null,
  ].filter(Boolean) as HTMLElement[];
}

export interface SourceOpts {
  ctx: ToolContext;
  engine: Engine;
  label: string;
  hint?: string;
  /** Pasted rows allowed (default true). */
  paste?: boolean;
  pasteLabel?: string;
  pastePlaceholder?: string;
  sample?: { name: string; text: () => string };
  onTable: (t: Picked | null) => void | Promise<void>;
}
/** File or pasted rows, sheet and header choice. */
export function tableSource(o: SourceOpts) {
  const jobs = jobBar(o.engine);
  const err = h('div', { class: 'sh-warn' });
  const info = h('div', { class: 'sh-item', hidden: true });
  const sheetSel = select([], { onChange: () => pickSheet(Number(sheetSel.value)) });
  const headSel = select([], { onChange: () => load() });
  const fSheet = field('Sheet', sheetSel);
  const fHead = field('Column names are in', headSel);
  const choose = h('div', { class: 'tk-options', hidden: true }, fSheet, fHead);
  sheetSel.setAttribute('data-no-translate', '');
  let book: { id: string; name: string; file: boolean; sheets: SheetInfo[] } | null = null;
  let turn = 0;
  let last: Picked | null = null;

  async function take(src: File | string, name: string) {
    const mine = ++turn;
    setChildren(err);
    const b = await jobs.job(`Reading ${name}…`, (p) => o.engine.add(src, name, p), (e) => setChildren(err, notice(e.message, 'error')));
    if (!b || mine !== turn) return;
    if (book) o.engine.drop(book.id);
    book = { ...b, name, file: typeof src !== 'string' };
    const sheets = b.sheets.map((s, i) => ({ s, i })).filter((x) => x.s.rows);
    if (!sheets.length) {
      setChildren(err, notice('There are no filled cells in this file.', 'error'));
      choose.hidden = info.hidden = true;
      return void o.onTable(null);
    }
    setSelectOptions(sheetSel, sheets.map(({ s, i }) => ({ value: String(i), label: s.name })));
    fSheet.hidden = sheets.length < 2;
    const first = sheets.find((x) => !x.s.hidden) ?? sheets[0];
    sheetSel.value = String(first.i);
    choose.hidden = false;
    await pickSheet(first.i);
  }
  async function pickSheet(i: number) {
    const s = book!.sheets[i];
    setSelectOptions(headSel, headerOptions(s));
    headSel.value = String(s.header);
    setChildren(err, ...sheetWarnings([s]));
    await load();
  }
  async function load() {
    const mine = ++turn;
    const ref: Ref = { book: book!.id, sheet: Number(sheetSel.value), header: Number(headSel.value) };
    const t = await jobs.job('Working…', () => o.engine.run<TableInfo>('table', { ref }), (e) => setChildren(err, notice(e.message, 'error')));
    if (!t || mine !== turn) return;
    info.hidden = false;
    setChildren(info, h('b', { class: 'sh-grow', 'data-no-translate': book!.file ? '' : undefined }, book!.name), h('span', null, `${pl(t.count, 'row', 'rows')}, ${pl(t.headers.length, 'column', 'columns')}`));
    if (!t.count) setChildren(err, notice('There are no rows under the column names. Check which row has the names.', 'warn'));
    last = t.count ? { ...t, ref, name: book!.name } : null;
    await o.onTable(last);
  }

  const drop = dropzone({ ctx: o.ctx, accept: EXCEL, label: o.label, hint: o.hint ?? 'Excel, ODS or CSV. The file stays on your device.', compact: true, onFiles: (f) => take(f[0], f[0].name) });
  const ta = textarea({ rows: 6, mono: true, wrap: false, placeholder: o.pastePlaceholder ?? 'Copy the rows in Excel or Google Sheets and paste them here', attrs: { 'aria-label': 'Paste rows' } });
  let timer = 0;
  ta.addEventListener('input', () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => ta.value.trim() && take(ta.value, 'Pasted rows'), 350);
  });
  const paste = h('details', { class: 'sh-more' }, h('summary', null, o.pasteLabel ?? 'Paste rows instead'), ta);
  const sample = o.sample ? button('Try with a sample', { size: 'sm', variant: 'ghost', attrs: { class: 'tk-btn sm ghost sh-tap' }, onClick: () => take(o.sample!.text(), o.sample!.name) }) : null;
  const el = h('div', { class: 'tk-col' }, drop, o.paste === false ? null : paste, sample ? h('div', null, sample) : null, jobs.el, info, choose, err);
  return { el, take, last: () => last, base: () => (book?.name === 'Pasted rows' ? 'list' : baseName(book?.name ?? 'list')) };
}

// ---------------------------------------------------------------------------
// Preview and downloads
// ---------------------------------------------------------------------------
export const grid = (height = 380) => {
  const g = virtualGrid({ height, emptyText: ' ' });
  g.setAttribute('data-no-translate', '');
  return g;
};
/** A short table needs no tall box. */
export const fitGrid = (g: HTMLElement, rows: number, most = 380) => ((g.firstElementChild as HTMLElement).style.height = `${Math.min(most, Math.max(110, 56 + rows * 30))}px`);
/** Shows the result the worker holds; rows are fetched while scrolling. */
export function resultGrid(engine: Engine, headers: string[], count: number, kinds?: Kind[]) {
  const g = grid();
  fitGrid(g, count);
  void engine.run<string[][]>('page', { from: 0, to: 60 }).then((first) => {
    const widths = headers.map((x, j) => Math.round(Math.min(300, Math.max(70, Math.max(x.length + 3, ...first.map((r) => (r[j] ?? '').length)) * 8 + 24))));
    g.setSource({ rowCount: count, columns: headers.map((name, j) => ({ name, width: widths[j], num: kinds?.[j] === 'number' })), fetchRows: (from, to) => engine.run<string[][]>('page', { from, to }) });
  }).catch(() => {});
  return g;
}
/** Button that makes a file with the worker and saves it. */
export function saveButton(label: string, jobs: ReturnType<typeof jobBar>, make: (p: Prog) => Promise<Blob>, name: () => string, onError: (e: Error) => void, primary = false) {
  const b = button(label, { icon: 'download', variant: primary ? 'primary' : 'secondary' });
  b.addEventListener('click', async () => {
    b.disabled = true;
    const blob = await jobs.job('Making the file…', make, onError);
    b.disabled = false;
    if (blob) downloadBlob(blob, name());
  });
  return b;
}
export const fileName = (s: string) => s.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'file';
/** Saved settings: only fields that are still of the expected kind, and one of the allowed words, are taken over. */
export function savedOptions<T extends Record<string, unknown>>(got: unknown, start: T, allowed: Partial<Record<keyof T, string[]>> = {}): T {
  const o = { ...start };
  if (got && typeof got === 'object') for (const k of Object.keys(start) as (keyof T)[]) {
    const v = (got as T)[k];
    if (typeof v === typeof start[k] && (typeof v !== 'number' || Number.isFinite(v)) && !(v === null) && (!allowed[k] || allowed[k]!.includes(String(v)))) o[k] = v;
  }
  return o;
}
export const check = (label: string, checked: boolean, onChange: (v: boolean) => void) => h('div', { class: 'tk-field is-check' }, checkbox(label, { checked, onChange }));
