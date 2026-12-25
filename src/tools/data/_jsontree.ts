/** Collapsible JSON tree viewer with lazy rendering (works with large documents). */
import { h, toast, copyText } from '../../lib/ui';
import { injectCss } from './_kit';
import { pathKey, toJson } from './_json';

injectCss(
  'dt-jtree',
  `
.jt{font-family:var(--mono);font-size:.83rem;line-height:1.65;overflow:auto;max-height:620px;padding:8px 6px;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface)}
.jt-line{display:flex;align-items:baseline;gap:4px;padding:0 6px;border-radius:5px;cursor:default;white-space:nowrap}
.jt-line:hover{background:var(--surface-2)}
.jt-line.sel{background:var(--accent-soft)}
.jt-line.flash{animation:jt-flash 1.4s ease-out}
@keyframes jt-flash{0%{background:color-mix(in srgb,var(--accent) 40%,transparent)}100%{background:transparent}}
.jt-caret{width:14px;flex:0 0 14px;color:var(--text-3);cursor:pointer;-webkit-user-select:none;user-select:none;text-align:center;transition:transform .12s;display:inline-block}
.jt-caret.open{transform:rotate(90deg)}
.jt-caret.leaf{visibility:hidden}
.jt-key{color:var(--text);font-weight:600}
.jt-idx{color:var(--text-3)}
.jt-str{color:#15803d;white-space:pre-wrap;word-break:break-all}
[data-theme=dark] .jt-str{color:#4ade80}
.jt-num{color:#2563eb}
[data-theme=dark] .jt-num{color:#60a5fa}
.jt-bool{color:#c2410c}
[data-theme=dark] .jt-bool{color:#fb923c}
.jt-null{color:var(--text-3);font-style:italic}
.jt-meta{color:var(--text-3);font-size:.76rem}
.jt-children{padding-left:18px;border-left:1px dashed var(--border);margin-left:12px}
.jt-more{margin:2px 0 2px 24px}
.jt-val{overflow:hidden;text-overflow:ellipsis;max-width:70ch;display:inline-block;vertical-align:bottom}
`,
);

type P = (string | number)[];
export interface TreeOpts {
  onSelect?: (path: P, value: unknown) => void;
  /** Expand levels initially (default 2). */
  depth?: number;
  rootName?: string;
}
export type Tree = HTMLElement & {
  setValue(v: unknown): void;
  expandAll(maxDepth?: number): void;
  collapseAll(): void;
  reveal(path: P): void;
};

export const pathString = (p: P) => p.reduce<string>((acc, k) => pathKey(acc, k), '$');

const CHUNK = 200;

export function jsonTree(o: TreeOpts = {}): Tree {
  const el = h('div', { class: 'jt', tabindex: 0, role: 'tree' }) as unknown as Tree;
  let value: unknown;
  let selected: HTMLElement | null = null;

  function scalarEl(v: unknown): HTMLElement {
    if (v === null) return h('span', { class: 'jt-null' }, 'null');
    if (typeof v === 'string') return h('span', { class: 'jt-str jt-val', title: v.length > 70 ? v.slice(0, 2000) : undefined }, JSON.stringify(v));
    if (typeof v === 'number' || typeof v === 'bigint') return h('span', { class: 'jt-num' }, String(v));
    if (typeof v === 'boolean') return h('span', { class: 'jt-bool' }, String(v));
    return h('span', null, String(v));
  }

  function node(v: unknown, key: string | number | null, path: P, depth: number, autoDepth: number): HTMLElement {
    const isObj = v !== null && typeof v === 'object';
    const wrap = h('div', { class: 'jt-node', role: 'treeitem' });
    const caret = h('span', { class: 'jt-caret' + (isObj ? '' : ' leaf') }, '▶');
    const keyEl = key === null ? h('span', { class: 'jt-key' }, o.rootName ?? 'root') : typeof key === 'number' ? h('span', { class: 'jt-idx' }, String(key)) : h('span', { class: 'jt-key' }, JSON.stringify(key));
    const line = h('div', { class: 'jt-line' }, caret, keyEl, h('span', { class: 'jt-meta' }, ':'));
    (line as any)._path = path;
    (line as any)._value = v;
    wrap.append(line);
    if (!isObj) {
      line.append(scalarEl(v));
    } else {
      const arr = Array.isArray(v);
      const entries = arr ? (v as unknown[]).length : Object.keys(v as object).length;
      const summary = h('span', { class: 'jt-meta' }, arr ? `[${entries}]` : `{${entries}}`);
      const pv = h('span', { class: 'jt-meta jt-val' }, previewOf(v));
      line.append(summary, pv);
      const kids = h('div', { class: 'jt-children', role: 'group' });
      kids.hidden = true;
      wrap.append(kids);
      let rendered = 0;
      const keys = arr ? null : Object.keys(v as object);
      const renderMore = (auto: number) => {
        const more = kids.querySelector(':scope > .jt-more');
        more?.remove();
        const end = Math.min(entries, rendered + CHUNK);
        const frag = document.createDocumentFragment();
        for (let i = rendered; i < end; i++) {
          const k = arr ? i : keys![i];
          // large containers: show the items collapsed so the first render stays light
          frag.append(node((v as any)[k], k, [...path, k], depth + 1, entries > 50 ? Math.min(auto, depth + 1) : auto));
        }
        rendered = end;
        kids.append(frag);
        if (rendered < entries) {
          const b = h('button', { type: 'button', class: 'tk-btn sm ghost jt-more' }, `Show ${Math.min(CHUNK, entries - rendered)} more of ${entries - rendered} remaining`);
          b.addEventListener('click', (e) => {
            e.stopPropagation();
            renderMore(0);
          });
          kids.append(b);
        }
      };
      const setOpen = (open: boolean, auto = 0) => {
        if (open && rendered === 0 && entries) renderMore(auto);
        kids.hidden = !open;
        caret.classList.toggle('open', open);
        pv.hidden = open;
        line.setAttribute('aria-expanded', String(open));
      };
      (wrap as any)._setOpen = setOpen;
      (wrap as any)._ensure = (k: string | number) => {
        const idx = arr ? (k as number) : keys!.indexOf(k as string);
        while (rendered <= idx && rendered < entries) renderMore(0);
      };
      caret.addEventListener('click', (e) => {
        e.stopPropagation();
        setOpen(kids.hidden === true);
      });
      line.addEventListener('dblclick', (e) => {
        e.preventDefault();
        setOpen(kids.hidden === true);
      });
      if (depth < autoDepth) setOpen(true, autoDepth);
    }
    return wrap;
  }

  el.addEventListener('click', (e) => {
    const line = (e.target as HTMLElement).closest('.jt-line') as HTMLElement | null;
    if (!line) return;
    selected?.classList.remove('sel');
    selected = line;
    line.classList.add('sel');
    o.onSelect?.((line as any)._path, (line as any)._value);
  });

  el.setValue = (v: unknown) => {
    value = v;
    selected = null;
    el.replaceChildren(node(v, null, [], 0, o.depth ?? 2));
  };
  el.expandAll = (max = 6) => {
    value !== undefined && el.replaceChildren(node(value, null, [], 0, max));
  };
  el.collapseAll = () => {
    value !== undefined && el.replaceChildren(node(value, null, [], 0, 1));
  };
  el.reveal = (path: P) => {
    let cur = el.firstElementChild as HTMLElement | null;
    for (const k of path) {
      if (!cur) return;
      (cur as any)._setOpen?.(true);
      (cur as any)._ensure?.(k);
      const kids = cur.querySelector(':scope > .jt-children');
      if (!kids) return;
      cur = ([...kids.children] as HTMLElement[]).find((c) => {
        const line = c.querySelector(':scope > .jt-line') as any;
        return line && line._path[line._path.length - 1] === k;
      }) ?? null;
    }
    const line = cur?.querySelector(':scope > .jt-line') as HTMLElement | null;
    if (line) {
      line.scrollIntoView({ block: 'center' });
      line.classList.remove('flash');
      void line.offsetWidth;
      line.classList.add('flash');
      selected?.classList.remove('sel');
      selected = line;
      line.classList.add('sel');
      o.onSelect?.((line as any)._path, (line as any)._value);
    }
  };
  return el;
}

export function previewOf(v: unknown, max = 60): string {
  if (Array.isArray(v)) {
    const s = toJson(v.slice(0, 5));
    return s.length > max ? s.slice(0, max) + '…' : v.length > 5 ? s.slice(0, -1) + ', …]' : s;
  }
  if (v && typeof v === 'object') {
    const keys = Object.keys(v);
    const s = keys.slice(0, 6).join(', ');
    return '{ ' + (s.length > max ? s.slice(0, max) + '…' : s) + (keys.length > 6 ? ', …' : '') + ' }';
  }
  return toJson(v);
}

/** Search keys and values; returns matching paths (capped). */
export function searchJson(v: unknown, q: string, o: { keys?: boolean; values?: boolean; max?: number; caseSensitive?: boolean } = {}): { path: P; where: 'key' | 'value'; text: string }[] {
  const out: { path: P; where: 'key' | 'value'; text: string }[] = [];
  const max = o.max ?? 500;
  const needle = o.caseSensitive ? q : q.toLowerCase();
  const norm = (s: string) => (o.caseSensitive ? s : s.toLowerCase());
  const walk = (x: unknown, path: P) => {
    if (out.length >= max) return;
    if (x !== null && typeof x === 'object') {
      const entries = Array.isArray(x) ? x.map((v, i) => [i, v] as const) : Object.entries(x);
      for (const [k, val] of entries) {
        if (out.length >= max) return;
        const p = [...path, k];
        if (o.keys !== false && typeof k === 'string' && norm(k).includes(needle)) out.push({ path: p, where: 'key', text: k });
        walk(val, p);
      }
    } else if (o.values !== false) {
      const s = x === null ? 'null' : String(x);
      if (norm(s).includes(needle)) out.push({ path, where: 'value', text: s });
    }
  };
  walk(v, []);
  return out;
}

export function copyPathButtons(getPath: () => P | null, getValue: () => unknown) {
  return [
    h('button', { type: 'button', class: 'tk-btn sm', onClick: async () => { const p = getPath(); if (!p) return toast('Select a node first'); await copyText(pathString(p)); toast('Path copied'); } }, 'Copy path'),
    h('button', { type: 'button', class: 'tk-btn sm', onClick: async () => { const p = getPath(); if (!p) return toast('Select a node first'); const v = getValue(); await copyText(typeof v === 'string' ? v : toJson(v, 2)); toast('Value copied'); } }, 'Copy value'),
  ];
}
