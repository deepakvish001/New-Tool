/**
 * Shared helpers for the data and text tools (owned by the data-text group).
 * Small UI pieces that the global kit does not have, plus a scoped stylesheet.
 */
import { h, button, icon, toast, copyText, type Child } from '../../lib/ui';
import { toJson } from './_json';

const injected = new Set<string>();
/** Inject a stylesheet once per page. */
export function injectCss(id: string, css: string) {
  if (injected.has(id) || typeof document === 'undefined') return;
  injected.add(id);
  const el = document.createElement('style');
  el.dataset.dt = id;
  el.textContent = css;
  document.head.append(el);
}

injectCss(
  'dt-kit',
  `
.dt-chips{display:flex;flex-wrap:wrap;gap:6px}
.dt-chip{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 10px;border-radius:99px;border:1px solid var(--border);background:var(--surface);color:var(--text-2);font:inherit;font-size:.8rem;font-weight:600;cursor:pointer;max-width:260px}
.dt-chip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dt-chip[aria-pressed=true]{background:var(--accent-soft);border-color:color-mix(in srgb,var(--accent) 45%,transparent);color:var(--accent)}
.dt-chip:hover{border-color:var(--border-strong)}
.dt-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.dt-spacer{flex:1}
.dt-muted{color:var(--text-3);font-size:.8rem}
.dt-err-pos{font-family:var(--mono);font-size:.8rem;white-space:pre;overflow:auto;margin-top:6px;color:var(--text-2)}
.dt-mono-out{font-family:var(--mono);font-size:.84rem}
.dt-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px}
.dt-card{border:1px solid var(--border);border-radius:var(--radius);background:var(--surface);padding:10px 12px;display:flex;flex-direction:column;gap:6px;min-width:0}
.dt-card-head{display:flex;align-items:center;gap:8px;justify-content:space-between;font-size:.78rem;font-weight:650;color:var(--text-3)}
.dt-card-body{font-size:1rem;overflow-wrap:anywhere;color:var(--text);min-height:1.4em;white-space:pre-wrap}
.dt-card-body.mono{font-family:var(--mono);font-size:.86rem}
.dt-card.clickable{cursor:pointer;transition:border-color .15s, box-shadow .15s}
.dt-card.clickable:hover{border-color:color-mix(in srgb,var(--accent) 50%,var(--border));box-shadow:var(--shadow-sm)}
.dt-hl{background:color-mix(in srgb,#facc15 45%,transparent);color:inherit;border-radius:3px;padding:0 1px}
.dt-hl.cur{background:color-mix(in srgb,var(--accent) 45%,transparent)}
.dt-pre{font-family:var(--mono);font-size:.84rem;background:var(--surface-2);border:1px solid var(--border);border-radius:var(--radius);padding:12px 14px;overflow:auto;white-space:pre-wrap;word-break:break-word;margin:0;max-height:520px;line-height:1.55}
.dt-meter{height:8px;border-radius:99px;background:var(--surface-3);overflow:hidden;min-width:60px}
.dt-meter>div{height:100%;background:var(--accent);border-radius:99px}
.dt-meter.warn>div{background:var(--warning)}
.dt-meter.bad>div{background:var(--danger)}
.dt-kbd{font-family:var(--mono);font-size:.75rem;border:1px solid var(--border);border-bottom-width:2px;border-radius:5px;padding:0 5px;background:var(--surface-2);color:var(--text-2)}
.dt-scroll{overflow:auto;max-height:520px}
.dt-empty{padding:28px 12px;text-align:center;color:var(--text-3);font-size:.9rem}
.dt-legend{display:flex;gap:12px;flex-wrap:wrap;font-size:.78rem;color:var(--text-3);align-items:center}
.dt-legend i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}
`,
);

/** Toggle chips for choosing several items (e.g. columns). */
export function chipPicker(
  items: string[],
  o: { selected?: Iterable<string | number>; onChange?: (selected: number[]) => void; byIndex?: boolean } = {},
): HTMLElement & { selected: number[]; set(sel: number[]): void } {
  const el = h('div', { class: 'dt-chips' }) as any;
  let sel = new Set<number>();
  if (o.selected) for (const s of o.selected) sel.add(typeof s === 'number' ? s : items.indexOf(s));
  const buttons = items.map((name, i) => {
    const b = h('button', { type: 'button', class: 'dt-chip', title: name }, h('span', null, name || `(column ${i + 1})`));
    b.addEventListener('click', () => {
      if (sel.has(i)) sel.delete(i);
      else sel.add(i);
      sync();
      o.onChange?.(el.selected);
    });
    return b;
  });
  const sync = () => buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(sel.has(i))));
  el.append(...buttons);
  sync();
  Object.defineProperty(el, 'selected', { get: () => [...sel].filter((i) => i >= 0).sort((a, b) => a - b) });
  el.set = (s: number[]) => {
    sel = new Set(s);
    sync();
  };
  return el;
}

/** Small "all / none" helper buttons for a chip picker. */
export function chipActions(p: ReturnType<typeof chipPicker>, count: number, onChange: () => void) {
  return [
    button('All', { size: 'sm', variant: 'ghost', onClick: () => (p.set([...Array(count).keys()]), onChange()) }),
    button('None', { size: 'sm', variant: 'ghost', onClick: () => (p.set([]), onChange()) }),
  ];
}

/** A card with a title, a value and a copy button. */
export function copyCard(title: string, value: string, o: { mono?: boolean; extra?: Child; note?: string } = {}) {
  const body = h('div', { class: 'dt-card-body' + (o.mono ? ' mono' : '') }, value);
  const copy = button('', { size: 'sm', variant: 'ghost', icon: 'copy', title: `Copy ${title}` });
  const card = h(
    'div',
    { class: 'dt-card clickable', title: 'Click to copy' },
    h('div', { class: 'dt-card-head' }, h('span', null, title), h('div', { class: 'tk-row' }, o.extra ?? null, copy)),
    body,
    o.note ? h('div', { class: 'dt-muted' }, o.note) : null,
  ) as unknown as HTMLElement & { set(v: string): void; value: string };
  card.value = value;
  card.set = (v: string) => {
    card.value = v;
    body.textContent = v;
  };
  const doCopy = async (e: Event) => {
    e.stopPropagation();
    if (!card.value) return toast('Nothing to copy');
    await copyText(card.value);
    toast(`Copied ${title}`);
  };
  copy.addEventListener('click', doCopy);
  card.addEventListener('click', (e) => {
    if (window.getSelection()?.toString()) return;
    doCopy(e);
  });
  return card;
}

/** Render text with highlighted ranges using text nodes only (safe for user strings). */
export function highlightRanges(text: string, ranges: [number, number][], max = 200_000, curIndex = -1): DocumentFragment {
  const frag = document.createDocumentFragment();
  let pos = 0;
  const t = text.length > max ? text.slice(0, max) : text;
  ranges.forEach(([a, b], i) => {
    if (a >= t.length) return;
    if (a > pos) frag.append(t.slice(pos, a));
    const m = document.createElement('mark');
    m.className = 'dt-hl' + (i === curIndex ? ' cur' : '');
    m.textContent = t.slice(a, Math.min(b, t.length));
    frag.append(m);
    pos = Math.min(b, t.length);
  });
  if (pos < t.length) frag.append(t.slice(pos));
  if (text.length > max) frag.append(`\n… (${(text.length - max).toLocaleString()} more characters not shown)`);
  return frag;
}

/** Hidden file input + button that reads a text file. */
export function openTextButton(onText: (text: string, file: File) => void, accept = '.txt,.md,.csv,.json,.xml,.html,.yaml,.yml,.toml,.tsv,.log,text/*', label = 'Open') {
  const fi = h('input', { type: 'file', accept, style: 'display:none' });
  fi.addEventListener('change', async () => {
    const f = fi.files?.[0];
    if (f) onText(await f.text(), f);
    fi.value = '';
  });
  const b = button(label, { size: 'sm', variant: 'ghost', icon: 'folder-open', onClick: () => fi.click() });
  return [fi, b];
}

/** Meter bar (0..1). */
export function meter(frac: number, kind: '' | 'warn' | 'bad' = '') {
  return h('div', { class: 'dt-meter ' + kind }, h('div', { style: { width: `${Math.max(0, Math.min(1, frac)) * 100}%` } }));
}

/** Escape a CSV cell. */
export function csvCell(v: unknown, delim = ',', quoteAll = false): string {
  const s = v === null || v === undefined ? '' : typeof v === 'object' ? toJson(v) : String(v);
  if (delim === '\t' && !quoteAll) return /[\t\r\n]/.test(s) || s.startsWith('"') ? '"' + s.replace(/"/g, '""') + '"' : s;
  if (quoteAll || s.includes(delim) || /["\r\n]/.test(s) || /^\s|\s$/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

export { icon };

injectCss(
  'dt-editor',
  `
.dt-ed{display:flex;border:1px solid var(--border);border-radius:9px;background:var(--surface);overflow:hidden;min-height:200px}
.dt-ed:focus-within{border-color:var(--accent);box-shadow:var(--ring)}
.dt-ed-gut{flex:0 0 auto;min-width:42px;padding:10px 8px 10px 6px;text-align:right;font-family:var(--mono);font-size:.86rem;line-height:1.5;color:var(--text-3);background:var(--surface-2);border-right:1px solid var(--border);overflow:hidden;white-space:pre;-webkit-user-select:none;user-select:none;position:relative}
.dt-ed-gut .err{position:absolute;left:0;right:0;background:color-mix(in srgb,var(--danger) 22%,transparent);pointer-events:none}
.dt-ed textarea{flex:1;border:0 !important;box-shadow:none !important;border-radius:0;resize:vertical;min-height:inherit;line-height:1.5 !important;white-space:pre;overflow:auto;background:var(--surface)}
.dt-ed textarea:focus{box-shadow:none}
.dt-ed textarea[readonly]{background:var(--surface-2)}
/* iPhones zoom the page when a smaller text box is tapped. Layers that must line up change together. */
@supports (-webkit-touch-callout:none){.dt-ed-gut,.dt-ed textarea{font-size:16px !important}}
`,
);

/** Monospace editor with a line-number gutter. */
export function codeEditor(o: { value?: string; rows?: number; placeholder?: string; readonly?: boolean; onInput?: (v: string) => void } = {}) {
  const ta = h('textarea', { class: 'tk-textarea tk-mono', rows: o.rows ?? 16, spellcheck: false, wrap: 'off', placeholder: o.placeholder, readOnly: o.readonly, autocapitalize: 'off', autocomplete: 'off' }) as HTMLTextAreaElement;
  if (o.value) ta.value = o.value;
  const nums = h('div');
  const errBar = h('div', { class: 'err' });
  errBar.hidden = true;
  const gut = h('div', { class: 'dt-ed-gut', 'aria-hidden': 'true' }, nums, errBar);
  const el = h('div', { class: 'dt-ed' }, gut, ta);
  let lines = 1;
  let lhCache = 0;
  const lh = () => lhCache || (lhCache = parseFloat(getComputedStyle(ta).lineHeight) || 20);
  let errLine = 0;
  const countLines = () => {
    const v = ta.value;
    let n = 1;
    for (let i = v.indexOf('\n'); i >= 0; i = v.indexOf('\n', i + 1)) n++;
    lines = n;
  };
  // Only the visible line numbers are rendered, so huge documents stay fast.
  const sync = () => {
    const h0 = lh();
    const first = Math.floor(ta.scrollTop / h0);
    const count = Math.ceil((ta.clientHeight || 400) / h0) + 2;
    let s = '';
    for (let i = first + 1; i <= Math.min(lines, first + count); i++) s += i + '\n';
    nums.textContent = s;
    nums.style.transform = `translateY(${first * h0 - ta.scrollTop}px)`;
    gut.style.minWidth = `${Math.max(42, String(lines).length * 9 + 18)}px`;
    if (errLine) {
      errBar.style.top = 10 + (errLine - 1) * h0 - ta.scrollTop + 'px';
      errBar.style.height = h0 + 'px';
    }
  };
  ta.addEventListener('input', () => {
    countLines();
    sync();
    o.onInput?.(ta.value);
  });
  ta.addEventListener('scroll', sync);
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' && !ta.readOnly) {
      e.preventDefault();
      const s = ta.selectionStart;
      ta.setRangeText('  ', s, ta.selectionEnd, 'end');
      ta.dispatchEvent(new Event('input'));
    }
  });
  queueMicrotask(() => (countLines(), sync()));
  if ('ResizeObserver' in window) new ResizeObserver(() => requestAnimationFrame(sync)).observe(ta);
  return {
    el,
    ta,
    get value() {
      return ta.value;
    },
    set(v: string) {
      ta.value = v;
      countLines();
      sync();
    },
    markError(line: number | null) {
      errLine = line ?? 0;
      errBar.hidden = !line;
      sync();
    },
    goTo(pos: number) {
      ta.focus();
      ta.setSelectionRange(pos, Math.min(ta.value.length, pos + 1));
      const line = ta.value.slice(0, pos).split('\n').length;
      ta.scrollTop = Math.max(0, (line - 4) * lh());
      sync();
    },
    sync,
  };
}

/** A caret snippet under an error, e.g. for JSON/YAML parse errors. */
export function errorSnippet(text: string, line: number, col: number): string {
  const ls = text.split('\n');
  const from = Math.max(0, line - 3);
  const to = Math.min(ls.length, line + 1);
  const w = String(to).length;
  const out: string[] = [];
  for (let i = from; i < to; i++) {
    const t = ls[i].length > 160 ? ls[i].slice(Math.max(0, col - 80), Math.max(0, col - 80) + 160) : ls[i];
    out.push(`${String(i + 1).padStart(w)} | ${t}`);
    if (i === line - 1) out.push(`${' '.repeat(w)} | ${' '.repeat(Math.max(0, (ls[i].length > 160 ? Math.min(col - 1, 79) : col - 1)))}^`);
  }
  return out.join('\n');
}
