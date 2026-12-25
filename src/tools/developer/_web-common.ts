/**
 * Shared building blocks for the "web" tool pack (headers, SEO, snippets, references).
 */
import type { ToolMount } from '../types';
import {
  h, stack, panel, notice, statGrid, table, setChildren, textarea, input, select, button, copyButton, downloadButton,
  downloadText, debounce, readText, toast, copyText, row, type Child, type Stat, type SelectOption,
} from '../../lib/ui';
import { renderOptions, type OptionSpec, type OptionValues } from '../../lib/options';
import { chip, injectStyle, ensureStyles } from './_dev';

export const CSS = `
.wb-rows{display:flex;flex-direction:column;gap:10px}
.wb-row{display:flex;gap:8px;align-items:flex-start;flex-wrap:wrap;border:1px solid var(--border);border-radius:var(--radius-sm);padding:8px;background:var(--surface-2)}
.wb-row > .wb-cell{flex:1 1 150px;min-width:0}
.wb-row > .wb-cell.wide{flex-basis:100%}
.wb-issues{display:flex;flex-direction:column;gap:8px}
.wb-issue{border:1px solid var(--border);border-left:4px solid var(--border-strong);border-radius:var(--radius-sm);padding:9px 12px;background:var(--surface);font-size:13.5px}
.wb-issue.bad{border-left-color:var(--danger)}.wb-issue.warn{border-left-color:var(--warning)}.wb-issue.ok{border-left-color:var(--success)}
.wb-issue code{display:block;margin-top:5px;color:var(--text-2);word-break:break-all;white-space:pre-wrap;font-size:12px}
.wb-ref td:first-child code{cursor:pointer;white-space:pre-wrap;word-break:break-word}
.wb-ref td:first-child code:hover{color:var(--accent)}
.wb-ref td{vertical-align:top;white-space:normal}.wb-ref td:last-child{min-width:150px}
.tk-table td:has(> .dv-break){white-space:normal;min-width:190px}.tk-table .dv-break{word-break:normal}
.wb-pre{margin:0;overflow:auto;font-family:var(--mono);font-size:13px;line-height:1.2;white-space:pre;padding:14px;background:var(--surface-2);border:1px solid var(--border);border-radius:var(--radius);font-variant-ligatures:none}
`;
export const styles = () => {
  ensureStyles();
  injectStyle('wb-styles', CSS);
};

// ---------------------------------------------------------------------------
// Repeating rows editor
// ---------------------------------------------------------------------------
export interface RowCol {
  key: string;
  label: string;
  placeholder?: string;
  type?: 'text' | 'textarea' | 'select';
  options?: SelectOption[];
  wide?: boolean;
}
export type RowValue = Record<string, string>;
export interface RowsCfg {
  title: string;
  cols: RowCol[];
  initial: RowValue[];
  addLabel?: string;
}

export function rowsEditor(cfg: RowsCfg, onChange: (rows: RowValue[]) => void) {
  const rows: RowValue[] = cfg.initial.map((r) => ({ ...r }));
  const box = h('div', { class: 'wb-rows' });
  const render = () =>
    setChildren(
      box,
      rows.map((r, i) =>
        h(
          'div',
          { class: 'wb-row' },
          cfg.cols.map((c) => {
            const attrs = { 'aria-label': `${c.label} ${i + 1}` };
            const set = (v: string) => {
              r[c.key] = v;
              onChange(rows);
            };
            const el =
              c.type === 'select'
                ? select(c.options ?? [], { value: r[c.key], onChange: set, attrs })
                : c.type === 'textarea'
                  ? textarea({ value: r[c.key] ?? '', rows: 2, placeholder: c.placeholder ?? c.label, onInput: set, attrs })
                  : input({ value: r[c.key] ?? '', placeholder: c.placeholder ?? c.label, onInput: set, attrs });
            if (c.type === 'textarea') el.style.minHeight = '0';
            return h('div', { class: 'wb-cell' + (c.wide || c.type === 'textarea' ? ' wide' : '') }, el);
          }),
          button('', {
            icon: 'x',
            size: 'sm',
            variant: 'ghost',
            title: `Remove row ${i + 1}`,
            onClick: () => {
              rows.splice(i, 1);
              render();
              onChange(rows);
            },
          }),
        ),
      ),
    );
  render();
  const add = button(cfg.addLabel ?? 'Add row', {
    icon: 'plus',
    size: 'sm',
    onClick: () => {
      rows.push(Object.fromEntries(cfg.cols.map((c) => [c.key, c.type === 'select' ? optValue(c.options?.[0]) : ''])));
      render();
      onChange(rows);
    },
  });
  return { el: panel({ title: cfg.title, actions: [add] }, box), rows };
}
const optValue = (o?: SelectOption) => (typeof o === 'string' ? o : (o?.value ?? ''));

// ---------------------------------------------------------------------------
// Generator with options + optional rows -> text
// ---------------------------------------------------------------------------
export interface GenResult {
  text: string;
  filename?: string;
  warnings?: string[];
  info?: string[];
  stats?: Stat[];
  element?: Child;
}
export interface GenCfg {
  options?: OptionSpec[];
  rows?: RowsCfg;
  outputLabel?: string;
  filename: string;
  mime?: string;
  outRows?: number;
  generate: (o: OptionValues, rows: RowValue[]) => GenResult | string | Promise<GenResult | string>;
}

export function genTool(cfg: GenCfg): ToolMount {
  return (root) => {
    styles();
    const out = textarea({ rows: cfg.outRows ?? 16, mono: true, readonly: true, attrs: { 'aria-label': 'Generated output' } });
    const notes = h('div', { class: 'tk-col' });
    const extra = h('div', { class: 'tk-col' });
    let name = cfg.filename;
    let seq = 0;
    const run = async () => {
      const my = ++seq;
      try {
        const res = await cfg.generate(opts?.values ?? {}, editor?.rows ?? []);
        if (my !== seq) return;
        const r: GenResult = typeof res === 'string' ? { text: res } : res;
        out.value = r.text;
        name = r.filename ?? cfg.filename;
        setChildren(notes, (r.warnings ?? []).map((w) => notice(w, 'warn')), (r.info ?? []).map((w) => notice(w, 'info')));
        setChildren(extra, r.stats?.length ? statGrid(r.stats) : null, r.element ?? null);
      } catch (e: any) {
        if (my !== seq) return;
        out.value = '';
        setChildren(notes, notice(e?.message ?? String(e), 'error'));
        setChildren(extra);
      }
    };
    const go = debounce(run, 70);
    const opts = cfg.options?.length ? renderOptions(cfg.options, () => go(), { stack: true }) : null;
    const editor = cfg.rows ? rowsEditor(cfg.rows, () => go()) : null;
    root.append(
      h(
        'div',
        { class: 'tk-side' },
        h('div', { class: 'tk-col' }, opts ? panel('Settings', opts.el) : null, editor?.el ?? null),
        h(
          'div',
          { class: 'tk-col' },
          panel(
            {
              title: cfg.outputLabel ?? 'Result',
              actions: [copyButton(() => out.value), downloadButton('Download', () => out.value, () => name, cfg.mime ?? 'text/plain;charset=utf-8')],
            },
            out,
            notes,
          ),
          extra,
        ),
      ),
    );
    void run();
  };
}

// ---------------------------------------------------------------------------
// Inspector: pasted text -> rich result
// ---------------------------------------------------------------------------
export interface InspectCfg {
  sample: string;
  label?: string;
  placeholder?: string;
  options?: OptionSpec[];
  rows?: number;
  accept?: string | false;
  mono?: boolean;
  resultTitle?: string;
  emptyText?: string;
  /** Turns an opened file into the text shown in the input. */
  read?: (f: File) => Promise<string>;
  run: (input: string, o: OptionValues) => Child | Promise<Child>;
}

export function inspectTool(cfg: InspectCfg): ToolMount {
  return (root, ctx) => {
    styles();
    const result = h('div', { class: 'tk-col' });
    let seq = 0;
    const run = async () => {
      const my = ++seq;
      if (!inp.value.trim()) return setChildren(result, notice(cfg.emptyText ?? 'Paste something above to see the result.', 'info'));
      try {
        const r = await cfg.run(inp.value, opts?.values ?? {});
        if (my === seq) setChildren(result, r);
      } catch (e: any) {
        if (my === seq) setChildren(result, notice(e?.message ?? String(e), 'error'));
      }
    };
    const go = debounce(run, 150);
    const inp = textarea({ rows: cfg.rows ?? 9, mono: cfg.mono !== false, placeholder: cfg.placeholder ?? 'Paste here', value: cfg.sample, onInput: () => go() });
    const opts = cfg.options?.length ? renderOptions(cfg.options, () => go()) : null;
    const actions: Child[] = [
      button('Sample', { size: 'sm', variant: 'ghost', onClick: () => ((inp.value = cfg.sample), void run()) }),
    ];
    if (cfg.accept !== false) {
      const fi = h('input', { type: 'file', accept: cfg.accept ?? '.html,.htm,.txt,text/*', style: 'display:none' }) as HTMLInputElement;
      const load = async (f: File) => {
        if (f.size > 60e6) return toast('That file is too large (60 MB maximum).', 'error');
        inp.value = await (cfg.read ?? readText)(f);
        void run();
      };
      fi.addEventListener('change', () => {
        if (fi.files?.[0]) void load(fi.files[0]);
        fi.value = '';
      });
      actions.push(fi, button('Open', { size: 'sm', variant: 'ghost', icon: 'folder-open', onClick: () => fi.click() }));
      if (ctx.handoff.length) void load(ctx.handoff.splice(0)[0]);
    }
    actions.push(button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Clear', onClick: () => ((inp.value = ''), void run(), inp.focus()) }));
    root.append(stack(panel({ title: cfg.label ?? 'Input', actions }, inp, opts ? h('div', { style: 'margin-top:12px' }, opts.el) : null), result));
    void run();
  };
}

// ---------------------------------------------------------------------------
// Reference: searchable, grouped, click to copy
// ---------------------------------------------------------------------------
export interface RefItem {
  group: string;
  key: string;
  desc: string;
}
/** Parse "## Group" headings and "key :: description" lines. */
export function parseRef(src: string): RefItem[] {
  let group = 'General';
  const out: RefItem[] = [];
  for (const line of src.split('\n')) {
    const t = line.trim();
    if (!t) continue;
    if (t.startsWith('## ')) group = t.slice(3);
    else {
      const i = t.indexOf(' :: ');
      if (i > 0) out.push({ group, key: t.slice(0, i), desc: t.slice(i + 4) });
    }
  }
  return out;
}
export const csvCell = (s: string | number) => (/[",\n\r]/.test(String(s)) ? `"${String(s).replace(/"/g, '""')}"` : String(s));
export const toCsv = (rows: (string | number)[][]) => rows.map((r) => r.map(csvCell).join(',')).join('\r\n');

export function refTool(cfg: { data: string | RefItem[]; headers: [string, string]; placeholder: string; file: string; note?: Child }): ToolMount {
  return (root) => {
    styles();
    const items = typeof cfg.data === 'string' ? parseRef(cfg.data) : cfg.data;
    const groups = [...new Set(items.map((i) => i.group))];
    let active = 'All';
    const search = input({ placeholder: cfg.placeholder, onInput: () => render(), attrs: { type: 'search', 'aria-label': 'Search' } });
    const chips = h('div', { class: 'dv-flex' });
    const list = h('div', { class: 'wb-ref tk-col' });
    const count = h('span', { class: 'tk-hint' });
    let shown: RefItem[] = items;
    function render() {
      const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
      const hit = items.filter((i) => {
        const s = `${i.key} ${i.desc} ${i.group}`.toLowerCase();
        return words.every((w) => s.includes(w));
      });
      setChildren(
        chips,
        ['All', ...groups].map((g) =>
          chip(g, g === active, () => {
            active = g;
            render();
          }, g === 'All' ? hit.length : hit.filter((i) => i.group === g).length),
        ),
      );
      shown = hit.filter((i) => active === 'All' || i.group === active);
      count.textContent = `${shown.length} of ${items.length} entries. Click an entry to copy it.`;
      setChildren(
        list,
        shown.length
          ? groups
              .filter((g) => shown.some((i) => i.group === g))
              .map((g) =>
                h(
                  'div',
                  null,
                  h('div', { class: 'dv-section-title' }, g),
                  table(
                    [...cfg.headers],
                    shown
                      .filter((i) => i.group === g)
                      .map((i) => [
                        h('code', { tabindex: '0', role: 'button', title: 'Copy', onClick: () => copyText(i.key), onKeydown: (e: KeyboardEvent) => e.key === 'Enter' && copyText(i.key) }, i.key),
                        i.desc,
                      ]),
                  ),
                ),
              )
          : notice('Nothing matches. Try a shorter word.', 'info'),
      );
    }
    root.append(
      stack(
        cfg.note ?? null,
        panel(
          {
            title: 'Search',
            actions: [
              button('CSV', {
                size: 'sm',
                icon: 'download',
                onClick: () => downloadText(toCsv([['Group', ...cfg.headers], ...shown.map((i) => [i.group, i.key, i.desc])]), cfg.file, 'text/csv'),
              }),
            ],
          },
          search,
          h('div', { style: 'margin-top:10px' }, chips),
          h('div', { style: 'margin-top:8px' }, count),
        ),
        list,
      ),
    );
    render();
  };
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------
export const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function httpUrl(s: string, what = 'URL'): URL {
  let u: URL;
  try {
    u = new URL(s.trim());
  } catch {
    throw new Error(`${what} must be a full address such as https://example.com/page.`);
  }
  if (!/^https?:$/.test(u.protocol)) throw new Error(`${what} must start with https:// or http://.`);
  return u;
}

/** Parsed documents are inert: scripts do not run and images do not load. */
export const parseHtml = (s: string) => new DOMParser().parseFromString(s, 'text/html');

export function issue(kind: 'bad' | 'warn' | 'ok', text: string, code?: string) {
  return h('div', { class: 'wb-issue ' + kind }, text, code ? h('code', null, code) : null);
}
export const issueList = (list: HTMLElement[]) => h('div', { class: 'wb-issues' }, list);

export function snippet(el: Element, max = 160): string {
  const s = (el.cloneNode(true) as Element).outerHTML.replace(/\s+/g, ' ');
  return s.length > max ? s.slice(0, max) + '…' : s;
}

export function textPanel(title: string, text: string, filename: string, mime = 'text/plain', rows = 8) {
  const ta = textarea({ rows, mono: true, readonly: true, value: text });
  return panel({ title, actions: [copyButton(() => ta.value), downloadButton('Download', () => ta.value, filename, mime)] }, ta);
}
export function tablePanel(title: string, headers: string[], rows: (string | number | Node)[][], csvName?: string, csvRows?: (string | number)[][]) {
  const plain = csvRows ?? rows.map((r) => r.map((c) => (c instanceof Node ? (c.textContent ?? '') : c)));
  return panel(
    { title, actions: csvName ? [button('CSV', { size: 'sm', icon: 'download', onClick: () => downloadText(toCsv([headers, ...plain]), csvName, 'text/csv') })] : [] },
    table(headers, rows),
  );
}
export { row };
export type { OptionSpec };
