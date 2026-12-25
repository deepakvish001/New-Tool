/**
 * Tool UI kit. Small DOM helpers and components used by every tool.
 * Read docs/TOOL_GUIDE.md for examples.
 */
import { ICONS, type IconName } from './icons';
import type { ToolContext } from '../tools/types';

// ---------------------------------------------------------------------------
// Hyperscript
// ---------------------------------------------------------------------------
export type Child = Node | string | number | null | undefined | false | Child[];
export type Props = Record<string, any> | null | undefined;

const PROP_KEYS = new Set([
  'value',
  'checked',
  'selected',
  'disabled',
  'readOnly',
  'multiple',
  'indeterminate',
  'muted',
  'volume',
  'currentTime',
  'srcObject',
  'playsInline',
  'autoplay',
  'loop',
  'controls',
  'htmlFor',
  'tabIndex',
  'spellcheck',
]);

/** Create an element. Props: class, style (string|object), on<Event> handlers, dataset, html (trusted HTML), attributes. */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props?: Props,
  ...children: Child[]
): HTMLElementTagNameMap[K];
export function h(tag: string, props?: Props, ...children: Child[]): HTMLElement;
export function h(tag: string, props?: Props, ...children: Child[]): HTMLElement {
  const el = document.createElement(tag);
  if (props) applyProps(el, props);
  append(el, children);
  return el;
}

export function applyProps(el: HTMLElement, props: Record<string, any>) {
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) {
      if (PROP_KEYS.has(key) && value === false) (el as any)[key] = false;
      continue;
    }
    if (key === 'class' || key === 'className') el.className = String(value);
    else if (key === 'style') {
      if (typeof value === 'string') el.style.cssText = value;
      else
        for (const [k, v] of Object.entries(value)) {
          if (k.startsWith('--')) el.style.setProperty(k, String(v));
          else (el.style as any)[k] = v;
        }
    } else if (key === 'dataset') Object.assign(el.dataset, value);
    else if (key === 'html') el.innerHTML = String(value);
    else if (key.startsWith('on') && typeof value === 'function')
      el.addEventListener(key.slice(2).toLowerCase(), value);
    else if (PROP_KEYS.has(key)) (el as any)[key] = value;
    else if (value === true) el.setAttribute(key, '');
    else el.setAttribute(key, String(value));
  }
}

export function append(el: Node, children: Child[] | Child) {
  const list = Array.isArray(children) ? children : [children];
  for (const c of list) {
    if (c === null || c === undefined || c === false) continue;
    if (Array.isArray(c)) append(el, c);
    else if (c instanceof Node) el.appendChild(c);
    else el.appendChild(document.createTextNode(String(c)));
  }
}

/** Replace all children of el. */
export function setChildren(el: Element, ...children: Child[]) {
  el.replaceChildren();
  append(el, children);
}

/** Inline SVG icon from the kit's icon set (src/lib/icons.ts). */
export function icon(name: IconName | string): HTMLElement {
  const span = document.createElement('span');
  span.style.display = 'inline-flex';
  span.innerHTML = (ICONS as Record<string, string>)[name] ?? ICONS['circle'];
  return span.firstElementChild as HTMLElement;
}

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------
/** Vertical stack that every tool should use as its outer wrapper. */
export const stack = (...children: Child[]) => h('div', { class: 'tk' }, ...children);
export const row = (...children: Child[]) => h('div', { class: 'tk-row' }, ...children);
export const col = (...children: Child[]) => h('div', { class: 'tk-col' }, ...children);
/** Two equal columns (stacks on small screens). */
export const grid2 = (...children: Child[]) => h('div', { class: 'tk-grid-2' }, ...children);
export const grid3 = (...children: Child[]) => h('div', { class: 'tk-grid-3' }, ...children);
/** Narrow settings column on the left, wide content on the right. */
export const sideLayout = (side: Child, main: Child) => h('div', { class: 'tk-side' }, side, main);

/** Card container with optional title and title-bar actions. */
export function panel(title: string | null, ...children: Child[]): HTMLElement;
export function panel(
  opts: { title?: string; actions?: Child[]; class?: string },
  ...children: Child[]
): HTMLElement;
export function panel(t: any, ...children: Child[]) {
  const o = typeof t === 'string' || t === null ? { title: t ?? undefined } : t;
  const el = h('section', { class: 'tk-panel' + (o.class ? ' ' + o.class : '') });
  if (o.title || o.actions?.length)
    el.append(
      h(
        'div',
        { class: 'tk-panel-title' },
        h('span', null, o.title ?? ''),
        o.actions?.length ? h('div', { class: 'tk-row' }, ...o.actions) : null,
      ),
    );
  append(el, children);
  return el;
}

/** Label + control + optional hint. */
export function field(label: string, control: Child, hint?: string, cls = ''): HTMLElement {
  // Only wrap native form controls in <label>; wrapping buttons would make label clicks press them.
  const labelable =
    control instanceof HTMLInputElement || control instanceof HTMLSelectElement || control instanceof HTMLTextAreaElement;
  return h(
    labelable ? 'label' : 'div',
    { class: 'tk-field ' + cls },
    h('span', { class: 'tk-label' }, label),
    control,
    hint ? h('span', { class: 'tk-hint' }, hint) : null,
  );
}

export function notice(
  text: Child,
  kind: 'info' | 'warn' | 'error' | 'success' = 'info',
): HTMLElement {
  const ic =
    kind === 'error'
      ? 'circle-x'
      : kind === 'warn'
        ? 'triangle-exclamation-point'
        : kind === 'success'
          ? 'circle-check'
          : 'info';
  return h('div', { class: `tk-notice ${kind}`, role: kind === 'error' ? 'alert' : 'status' }, icon(ic), h('div', null, text));
}

export const divider = () => h('div', { class: 'tk-divider' });

// ---------------------------------------------------------------------------
// Controls (thin wrappers returning native elements)
// ---------------------------------------------------------------------------
type InputOpts = {
  value?: string | number;
  placeholder?: string;
  type?: string;
  mono?: boolean;
  min?: number | string;
  max?: number | string;
  step?: number | string;
  readonly?: boolean;
  onInput?: (value: string, e: Event) => void;
  onChange?: (value: string, e: Event) => void;
  attrs?: Record<string, any>;
};
export function input(o: InputOpts = {}): HTMLInputElement {
  const el = h('input', {
    class: 'tk-input' + (o.mono ? ' tk-mono' : ''),
    type: o.type ?? 'text',
    placeholder: o.placeholder,
    min: o.min,
    max: o.max,
    step: o.step,
    readOnly: o.readonly,
    spellcheck: o.mono ? false : undefined,
    ...o.attrs,
  });
  if (o.value !== undefined) el.value = String(o.value);
  if (o.onInput) el.addEventListener('input', (e) => o.onInput!(el.value, e));
  if (o.onChange) el.addEventListener('change', (e) => o.onChange!(el.value, e));
  return el;
}

export function numberInput(o: Omit<InputOpts, 'type'> = {}): HTMLInputElement {
  return input({ ...o, type: 'number', attrs: { inputmode: 'decimal', ...o.attrs } });
}

type TextareaOpts = {
  value?: string;
  placeholder?: string;
  rows?: number;
  mono?: boolean;
  readonly?: boolean;
  wrap?: boolean;
  onInput?: (value: string, e: Event) => void;
  attrs?: Record<string, any>;
};
export function textarea(o: TextareaOpts = {}): HTMLTextAreaElement {
  const el = h('textarea', {
    class: 'tk-textarea' + (o.mono ? ' tk-mono' : ''),
    placeholder: o.placeholder,
    rows: o.rows ?? 10,
    readOnly: o.readonly,
    spellcheck: o.mono ? false : undefined,
    wrap: o.wrap === false ? 'off' : undefined,
    ...o.attrs,
  });
  if (o.value !== undefined) el.value = o.value;
  if (o.onInput) el.addEventListener('input', (e) => o.onInput!(el.value, e));
  return el;
}

export type SelectOption = string | { value: string; label: string; group?: string };
export function select(
  options: SelectOption[],
  o: { value?: string; onChange?: (value: string) => void; attrs?: Record<string, any> } = {},
): HTMLSelectElement {
  const el = h('select', { class: 'tk-select', ...o.attrs });
  setSelectOptions(el, options);
  if (o.value !== undefined) el.value = o.value;
  if (o.onChange) el.addEventListener('change', () => o.onChange!(el.value));
  return el;
}
export function setSelectOptions(el: HTMLSelectElement, options: SelectOption[]) {
  const prev = el.value;
  el.replaceChildren();
  const groups = new Map<string, HTMLOptGroupElement>();
  for (const opt of options) {
    const { value, label, group } =
      typeof opt === 'string' ? { value: opt, label: opt, group: undefined } : opt;
    const node = h('option', { value }, label);
    if (group) {
      let g = groups.get(group);
      if (!g) {
        g = h('optgroup', { label: group });
        groups.set(group, g);
        el.append(g);
      }
      g.append(node);
    } else el.append(node);
  }
  if ([...el.options].some((o) => o.value === prev)) el.value = prev;
}

export function checkbox(
  label: string,
  o: { checked?: boolean; onChange?: (checked: boolean) => void } = {},
): HTMLLabelElement & { input: HTMLInputElement } {
  const inp = h('input', { type: 'checkbox', checked: !!o.checked });
  if (o.onChange) inp.addEventListener('change', () => o.onChange!(inp.checked));
  const el = h('label', { class: 'tk-check' }, inp, h('span', null, label)) as any;
  el.input = inp;
  return el;
}

export function range(o: {
  min: number;
  max: number;
  step?: number;
  value: number;
  onInput?: (v: number) => void;
}): HTMLInputElement {
  const el = h('input', { type: 'range', class: 'tk-range', min: o.min, max: o.max, step: o.step ?? 1 });
  el.value = String(o.value);
  if (o.onInput) el.addEventListener('input', () => o.onInput!(Number(el.value)));
  return el;
}

/** Segmented toggle (like tabs). Returns element with .value getter/setter. */
export function segmented(
  options: SelectOption[],
  o: { value?: string; onChange?: (value: string) => void } = {},
): HTMLElement & { value: string } {
  const el = h('div', { class: 'tk-seg', role: 'group' }) as any;
  let current = o.value ?? (typeof options[0] === 'string' ? options[0] : options[0]?.value) ?? '';
  const buttons: HTMLButtonElement[] = [];
  const sync = () => buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === current)));
  for (const opt of options) {
    const { value, label } = typeof opt === 'string' ? { value: opt, label: opt } : opt;
    const b = h('button', { type: 'button', dataset: { value } }, label);
    b.addEventListener('click', () => {
      if (current === value) return;
      current = value;
      sync();
      o.onChange?.(value);
    });
    buttons.push(b);
    el.append(b);
  }
  sync();
  Object.defineProperty(el, 'value', {
    get: () => current,
    set: (v: string) => {
      current = v;
      sync();
    },
  });
  return el;
}

/** Tabs: returns the tab bar and calls onChange with the selected id. */
export function tabs(
  items: { id: string; label: string }[],
  o: { value?: string; onChange: (id: string) => void },
): HTMLElement & { value: string } {
  const el = h('div', { class: 'tk-tabs', role: 'tablist' }) as any;
  let current = o.value ?? items[0]?.id;
  const btns = items.map((it) =>
    h('button', {
      type: 'button',
      role: 'tab',
      onClick: () => {
        current = it.id;
        sync();
        o.onChange(it.id);
      },
    }, it.label),
  );
  const sync = () => btns.forEach((b, i) => b.setAttribute('aria-selected', String(items[i].id === current)));
  el.append(...btns);
  sync();
  Object.defineProperty(el, 'value', {
    get: () => current,
    set: (v: string) => {
      current = v;
      sync();
    },
  });
  return el;
}

export function colorInput(o: { value?: string; onInput?: (hex: string) => void } = {}): HTMLElement & {
  value: string;
} {
  const pick = h('input', { type: 'color', class: 'tk-input' });
  const txt = h('input', { type: 'text', class: 'tk-input', spellcheck: false, maxlength: 9 });
  pick.value = normalizeHex(o.value ?? '#6d5efc');
  txt.value = pick.value;
  const el = h('div', { class: 'tk-color' }, pick, txt) as any;
  pick.addEventListener('input', () => {
    txt.value = pick.value;
    o.onInput?.(pick.value);
  });
  txt.addEventListener('input', () => {
    const v = txt.value.trim();
    if (/^#?[0-9a-f]{3}([0-9a-f]{3})?$/i.test(v)) {
      pick.value = normalizeHex(v);
      o.onInput?.(pick.value);
    }
  });
  Object.defineProperty(el, 'value', {
    get: () => pick.value,
    set: (v: string) => {
      pick.value = normalizeHex(v);
      txt.value = pick.value;
    },
  });
  return el;
}
function normalizeHex(v: string): string {
  let s = v.trim().replace(/^#/, '');
  if (s.length === 3) s = s.split('').map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(s)) s = s.slice(0, 6).padEnd(6, '0');
  return '#' + s.toLowerCase();
}

type BtnOpts = {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  icon?: IconName | string;
  size?: 'sm' | 'md' | 'lg';
  title?: string;
  disabled?: boolean;
  onClick?: (e: MouseEvent) => void;
  attrs?: Record<string, any>;
};
export function button(label: string, o: BtnOpts = {}): HTMLButtonElement {
  const cls = ['tk-btn'];
  if (o.variant && o.variant !== 'secondary') cls.push(o.variant);
  if (o.size && o.size !== 'md') cls.push(o.size);
  if (!label) cls.push('icon-only');
  const b = h(
    'button',
    {
      type: 'button',
      class: cls.join(' '),
      title: o.title ?? (label ? undefined : o.icon),
      'aria-label': label ? undefined : (o.title ?? o.icon),
      disabled: o.disabled,
      ...o.attrs,
    },
    o.icon ? icon(o.icon) : null,
    label ? h('span', null, label) : null,
  );
  if (o.onClick) b.addEventListener('click', o.onClick);
  return b;
}

/** Disable a button while an async action runs. Shows a spinner label. */
export async function busy<T>(btn: HTMLButtonElement, fn: () => Promise<T>, label = 'Working…'): Promise<T> {
  const prev = [...btn.childNodes];
  btn.disabled = true;
  setChildren(btn, h('span', { class: 'spinner', style: 'width:14px;height:14px' }), h('span', null, label));
  try {
    return await fn();
  } finally {
    btn.disabled = false;
    btn.replaceChildren(...prev);
  }
}

export function copyButton(getText: () => string, label = 'Copy'): HTMLButtonElement {
  const b = button(label, { icon: 'copy', size: 'sm' });
  b.addEventListener('click', async () => {
    const t = getText();
    if (!t) return toast('Nothing to copy');
    await copyText(t);
    toast('Copied to clipboard');
  });
  return b;
}

export function downloadButton(
  label: string,
  getData: () => Blob | string | null | undefined | Promise<Blob | string | null | undefined>,
  filename: string | (() => string),
  mime = 'text/plain;charset=utf-8',
  variant: BtnOpts['variant'] = 'secondary',
): HTMLButtonElement {
  const b = button(label, { icon: 'download', size: 'sm', variant });
  b.addEventListener('click', async () => {
    const d = await getData();
    if (d === null || d === undefined || d === '') return toast('Nothing to download');
    const name = typeof filename === 'function' ? filename() : filename;
    downloadBlob(typeof d === 'string' ? new Blob([d], { type: mime }) : d, name);
  });
  return b;
}

// ---------------------------------------------------------------------------
// Composite output components
// ---------------------------------------------------------------------------
/** Read-only text output with copy + download buttons. */
export function outputArea(o: {
  title?: string;
  rows?: number;
  mono?: boolean;
  filename?: string;
  mime?: string;
  placeholder?: string;
} = {}) {
  const ta = textarea({ rows: o.rows ?? 10, mono: o.mono, readonly: true, placeholder: o.placeholder ?? 'Output appears here' });
  const actions = [
    copyButton(() => ta.value),
    o.filename !== '' ? downloadButton('Download', () => ta.value, o.filename ?? 'output.txt', o.mime) : null,
  ].filter(Boolean) as HTMLElement[];
  const el = panel({ title: o.title ?? 'Output', actions }, ta);
  return {
    el,
    textarea: ta,
    set(v: string) {
      ta.value = v;
    },
    get: () => ta.value,
  };
}

export type Stat = { label: string; value: string | number; hint?: string; big?: boolean };
/** Grid of labelled values. Returns element with update(stats). */
export function statGrid(stats: Stat[] = []): HTMLElement & { update(stats: Stat[]): void } {
  const el = h('div', { class: 'tk-stats' }) as any;
  el.update = (list: Stat[]) =>
    setChildren(
      el,
      list.map((s) =>
        h(
          'div',
          { class: 'tk-stat' + (s.big ? ' big' : '') },
          h('div', { class: 'tk-stat-label' }, s.label),
          h('div', { class: 'tk-stat-value' }, String(s.value)),
          s.hint ? h('div', { class: 'tk-stat-hint' }, s.hint) : null,
        ),
      ),
    );
  el.update(stats);
  return el;
}

/** Simple data table. Numbers are right-aligned. */
export function table(headers: string[], rows: (string | number | Node | null)[][], o: { maxRows?: number } = {}) {
  const max = o.maxRows ?? 2000;
  const isNum = (v: unknown) => typeof v === 'number';
  const t = h(
    'table',
    { class: 'tk-table' },
    h('thead', null, h('tr', null, headers.map((x) => h('th', null, x)))),
    h(
      'tbody',
      null,
      rows.slice(0, max).map((r) =>
        h('tr', null, r.map((c) => h('td', { class: isNum(c) ? 'num' : undefined }, c instanceof Node ? c : c ?? ''))),
      ),
    ),
  );
  const wrap = h('div', { class: 'tk-table-wrap' }, t);
  if (rows.length > max)
    return h('div', { class: 'tk-col' }, wrap, h('div', { class: 'tk-hint' }, `Showing ${max} of ${rows.length} rows`));
  return wrap;
}

/** Key/value list. */
export function kv(pairs: [string, Child][]): HTMLElement {
  return h('div', { class: 'tk-kv' }, pairs.flatMap(([k, v]) => [h('div', null, k), h('div', null, v ?? '—')]));
}

export function badge(text: string, kind: 'ok' | 'bad' | 'warn' | '' = ''): HTMLElement {
  return h('span', { class: 'tk-badge ' + kind }, text);
}

export function codeBlock(text: string): HTMLPreElement {
  return h('pre', { class: 'tk-code' }, text);
}

export function progressBar(): HTMLElement & { set(fraction: number | null): void } {
  const bar = h('div');
  const el = h('div', { class: 'tk-progress', role: 'progressbar' }, bar) as any;
  el.set = (f: number | null) => {
    if (f === null) {
      el.classList.add('indeterminate');
      bar.style.width = '';
    } else {
      el.classList.remove('indeterminate');
      bar.style.width = Math.round(Math.max(0, Math.min(1, f)) * 100) + '%';
      el.setAttribute('aria-valuenow', String(Math.round(f * 100)));
    }
  };
  return el;
}

/** Preview area with a checkerboard background (for images/canvas/svg). */
export function previewBox(content?: Child, plain = false): HTMLElement {
  return h('div', { class: 'tk-preview' + (plain ? ' plain' : '') }, content);
}

// ---------------------------------------------------------------------------
// Files: drop zone
// ---------------------------------------------------------------------------
export type DropzoneOpts = {
  /** Same syntax as <input accept>, e.g. "image/*" or ".pdf,application/pdf". */
  accept?: string;
  multiple?: boolean;
  label?: string;
  hint?: string;
  onFiles: (files: File[]) => void;
  /** Pass the tool context so files from the home-page drop box are delivered. */
  ctx?: ToolContext;
  /** Accept Ctrl/Cmd+V paste of files (default true). */
  paste?: boolean;
  compact?: boolean;
  /** Allow selecting folders (webkitdirectory). */
  directory?: boolean;
};

export function matchesAccept(file: File, accept?: string): boolean {
  if (!accept) return true;
  const name = file.name.toLowerCase();
  const type = (file.type || '').toLowerCase();
  return accept
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .some((a) => {
      if (a === '*' || a === '*/*') return true;
      if (a.startsWith('.')) return name.endsWith(a);
      if (a === 'image/*' && /\.hei[cf]$/.test(name)) return true; // iPhone photos often arrive without a type
      if (a.endsWith('/*')) return type.startsWith(a.slice(0, -1));
      return type === a;
    });
}

export function dropzone(o: DropzoneOpts): HTMLElement {
  const inp = h('input', {
    type: 'file',
    accept: o.accept,
    multiple: !!o.multiple || !!o.directory,
    webkitdirectory: o.directory ? true : undefined,
  });
  const el = h(
    'div',
    {
      class: 'tk-drop' + (o.compact ? ' compact' : ''),
      tabindex: 0,
      role: 'button',
      'aria-label': o.label ?? 'Choose files',
    },
    h('div', { class: 'tk-drop-icon' }, icon('upload')),
    h(
      'div',
      null,
      h('div', { class: 'tk-drop-title' }, o.label ?? (o.multiple ? 'Drop files here or click to choose' : 'Drop a file here or click to choose')),
      h('div', { class: 'tk-drop-hint' }, o.hint ?? (o.paste === false ? 'Files stay on your device' : 'You can also paste with Ctrl+V · Files stay on your device')),
    ),
    inp,
  );
  const deliver = (list: File[]) => {
    let files = list.filter((f) => matchesAccept(f, o.accept));
    if (!files.length) {
      if (list.length) toast('That file type is not supported here', 'error');
      return;
    }
    if (!o.multiple) files = files.slice(0, 1);
    o.onFiles(files);
  };
  el.addEventListener('click', () => inp.click());
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      inp.click();
    }
  });
  inp.addEventListener('change', () => {
    deliver([...(inp.files ?? [])]);
    inp.value = '';
  });
  el.addEventListener('dragover', (e) => {
    e.preventDefault();
    el.classList.add('dragover');
  });
  el.addEventListener('dragleave', () => el.classList.remove('dragover'));
  el.addEventListener('drop', (e) => {
    e.preventDefault();
    el.classList.remove('dragover');
    deliver([...(e.dataTransfer?.files ?? [])]);
  });
  if (o.paste !== false) {
    const onPaste = (e: ClipboardEvent) => {
      // Only the first visible drop zone on the page takes a pasted file.
      if (!el.isConnected || e.defaultPrevented || el.offsetParent === null) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT' || t.isContentEditable)) return;
      const files = [...(e.clipboardData?.files ?? [])];
      if (files.length) {
        e.preventDefault();
        deliver(files);
      }
    };
    document.addEventListener('paste', onPaste);
    o.ctx?.signal.addEventListener('abort', () => document.removeEventListener('paste', onPaste));
  }
  if (o.ctx && o.ctx.handoff.length) {
    const handed = o.ctx.handoff.splice(0).filter((f) => matchesAccept(f, o.accept));
    if (handed.length) queueMicrotask(() => deliver(handed));
  }
  return el;
}

/** Programmatically open a file picker. */
export function pickFiles(accept?: string, multiple = false): Promise<File[]> {
  return new Promise((resolve) => {
    const inp = h('input', { type: 'file', accept, multiple, style: 'display:none' });
    const done = (files: File[]) => {
      inp.remove();
      resolve(files);
    };
    inp.addEventListener('change', () => done([...(inp.files ?? [])]));
    inp.addEventListener('cancel', () => done([]));
    // iPhones can drop an input that is not in the page while the photo picker is open.
    document.body.append(inp);
    inp.click();
  });
}

// ---------------------------------------------------------------------------
// Full screen
// ---------------------------------------------------------------------------
const filled = new WeakMap<HTMLElement, () => void>();
/** Show an element on the full screen, or leave it. iPhones have no full screen API: there it fills the page. */
export function toggleFullscreen(el: HTMLElement) {
  if (document.fullscreenElement) return void document.exitFullscreen();
  if (el.requestFullscreen) return void el.requestFullscreen().catch(() => toast('Full screen is not available here', 'error'));
  if (filled.has(el)) return filled.get(el)!();
  const css = el.style.cssText;
  const overflow = document.body.style.overflow;
  const close = button('', { icon: 'x', title: 'Close full screen', attrs: { style: 'position:fixed;top:calc(8px + env(safe-area-inset-top));right:8px;z-index:1001' } });
  const onKey = (e: KeyboardEvent) => e.key === 'Escape' && leave();
  const leave = () => {
    el.style.cssText = css;
    document.body.style.overflow = overflow;
    document.removeEventListener('keydown', onKey);
    close.remove();
    filled.delete(el);
    dispatchEvent(new Event('resize'));
  };
  filled.set(el, leave);
  close.addEventListener('click', leave);
  document.addEventListener('keydown', onKey);
  document.body.style.overflow = 'hidden';
  Object.assign(el.style, { position: 'fixed', inset: '0', zIndex: '1000', width: '100%', height: '100%', maxWidth: 'none', maxHeight: 'none', margin: '0', borderRadius: '0', overflow: 'auto', boxSizing: 'border-box', paddingTop: 'calc(52px + env(safe-area-inset-top))' });
  if (!el.style.background && getComputedStyle(el).backgroundColor === 'rgba(0, 0, 0, 0)') el.style.background = 'var(--surface)';
  document.body.append(close);
  dispatchEvent(new Event('resize'));
}

// ---------------------------------------------------------------------------
// Toasts
// ---------------------------------------------------------------------------
let toastHost: HTMLElement | null = null;
export function toast(msg: string, kind: 'info' | 'error' = 'info', ms = 2200) {
  if (!toastHost || !toastHost.isConnected) {
    toastHost = h('div', { class: 'tk-toasts', 'aria-live': 'polite' });
    document.body.append(toastHost);
  }
  const t = h('div', { class: 'tk-toast' + (kind === 'error' ? ' error' : '') }, msg);
  toastHost.append(t);
  setTimeout(() => t.remove(), ms);
}

// ---------------------------------------------------------------------------
// Clipboard & downloads
// ---------------------------------------------------------------------------
export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = h('textarea', { style: 'position:fixed;opacity:0' });
    ta.value = text;
    document.body.append(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
}

/**
 * Copy an image. The picture is handed over as a promise because Safari only allows clipboard
 * access straight from the tap, not after waiting for the picture to be drawn.
 */
export async function copyImage(png: Blob | Promise<Blob>): Promise<void> {
  if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) {
    Promise.resolve(png).catch(() => {});
    throw new Error('Copying images is not supported in this browser');
  }
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
}

/** Tell the page which files were just saved, so it can offer to continue with them in another tool. */
let quiet = false;
export function announceOutput(files: File[]) {
  if (files.length) dispatchEvent(new CustomEvent('tn:output', { detail: files }));
}

export function downloadBlob(blob: Blob, filename: string) {
  if (!quiet) announceOutput([new File([blob], filename, { type: blob.type })]);
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: filename, style: 'display:none' });
  document.body.append(a);
  a.click();
  a.remove();
  // Phones ask before they save: keep the file long enough for a slow answer.
  setTimeout(() => URL.revokeObjectURL(url), 180_000);
}

export function downloadText(text: string, filename: string, mime = 'text/plain;charset=utf-8') {
  downloadBlob(new Blob([text], { type: mime }), filename);
}

/** Zip several files and download them. */
export async function downloadZip(files: { name: string; data: Blob | ArrayBuffer | Uint8Array | string }[], zipName = 'files.zip') {
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  const used = new Set<string>();
  for (const f of files) {
    let name = f.name;
    let i = 1;
    while (used.has(name)) name = f.name.replace(/(\.[^.]*)?$/, (ext) => ` (${i++})${ext}`);
    used.add(name);
    zip.file(name, f.data as any);
  }
  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
  quiet = true;
  downloadBlob(blob, zipName);
  quiet = false;
  const parts = files.filter((f) => f.data instanceof Blob).map((f) => new File([f.data as Blob], f.name.split('/').pop()!, { type: (f.data as Blob).type }));
  announceOutput(parts.length ? parts : [new File([blob], zipName, { type: 'application/zip' })]);
}

// ---------------------------------------------------------------------------
// File reading
// ---------------------------------------------------------------------------
export const readText = (f: Blob) => f.text();
export const readBuffer = (f: Blob) => f.arrayBuffer();
export async function readBytes(f: Blob) {
  return new Uint8Array(await f.arrayBuffer());
}
export function readDataURL(f: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(f);
  });
}

/** Any browser can handle a canvas of this many pixels. Phones can fail above it. */
const SAFE_AREA = 4096 * 4096;
let knownGood = SAFE_AREA;
let knownBad = Infinity;
/** Whether a canvas of this size can really be drawn on (iPhones silently refuse very large ones). */
export function canvasFits(w: number, hgt: number): boolean {
  w = Math.floor(w);
  hgt = Math.floor(hgt);
  const area = w * hgt;
  if (area <= knownGood) return true;
  if (area >= knownBad) return false;
  const c = document.createElement('canvas');
  let ok = false;
  try {
    c.width = w;
    c.height = hgt;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    g.fillRect(w - 1, hgt - 1, 1, 1);
    ok = g.getImageData(w - 1, hgt - 1, 1, 1).data[3] === 255;
  } catch {
    /* too large */
  }
  c.width = c.height = 0;
  if (ok) knownGood = area;
  else if (Math.max(w, hgt) < 16000) knownBad = area;
  return ok;
}

/**
 * Load an image from a File/Blob/URL. Rejects for undecodable files. A photo with more pixels than
 * this device can edit is replaced by a smaller copy, and the visitor is told.
 */
export async function loadImage(src: Blob | string): Promise<HTMLImageElement> {
  const img = await decodeImg(src).catch(async (e) => decodeImg(await heicToPng(src, e)));
  const w = img.naturalWidth;
  const hgt = img.naturalHeight;
  if (typeof src === 'string' || !w || !hgt || src.type === 'image/svg+xml' || canvasFits(w, hgt)) return img;
  const k = Math.sqrt((SAFE_AREA * 0.98) / (w * hgt));
  const c = createCanvas(w * k, hgt * k);
  const g = c.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, 0, 0, c.width, c.height);
  const small = await canvasToBlob(c, src.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', 0.95);
  toast(`This picture is too large for your device, so it was reduced from ${w} × ${hgt} to ${c.width} × ${c.height}.`, 'info', 6000);
  c.width = c.height = 0;
  URL.revokeObjectURL(img.src);
  return decodeImg(small);
}
/** iPhone HEIC photos open by themselves only in Safari; other browsers need a decoder. Rethrows for any other file. */
async function heicToPng(src: Blob | string, error: unknown): Promise<Blob> {
  if (typeof src === 'string') throw error;
  const box = new TextDecoder('latin1').decode(await src.slice(4, 12).arrayBuffer());
  if (!/^ftyp(heic|heix|hevc|hevx|heim|heis|mif1|msf1|mif2)$/.test(box)) throw error;
  const mod: any = await import('heic2any');
  const out = await (mod.default ?? mod)({ blob: src, toType: 'image/png' }).catch(() => {
    throw error;
  });
  return Array.isArray(out) ? out[0] : out;
}
function decodeImg(src: Blob | string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    const url = typeof src === 'string' ? src : URL.createObjectURL(src);
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('Could not decode this image. The format may not be supported by your browser.'));
    img.decoding = 'async';
    img.src = url;
  });
}

/** Draw an image (or canvas) onto a new canvas at its natural size (or a given size). */
export function imageToCanvas(
  img: CanvasImageSource & { naturalWidth?: number; naturalHeight?: number; width?: any; height?: any },
  w?: number,
  hgt?: number,
): HTMLCanvasElement {
  const width = w ?? (img as any).naturalWidth ?? (img as any).videoWidth ?? (img as any).width;
  const height = hgt ?? (img as any).naturalHeight ?? (img as any).videoHeight ?? (img as any).height;
  const c = createCanvas(width, height);
  c.getContext('2d')!.drawImage(img, 0, 0, width, height);
  return c;
}

export function createCanvas(w: number, hgt: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(hgt));
  return c;
}

export function canvasToBlob(canvas: HTMLCanvasElement, type = 'image/png', quality?: number): Promise<Blob> {
  return new Promise((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error('Could not encode image'))), type, quality),
  );
}

/** Safari has no filter on canvas contexts. */
export const hasCanvasFilter = typeof CanvasRenderingContext2D !== 'undefined' && 'filter' in CanvasRenderingContext2D.prototype;

/**
 * Draw with a CSS filter such as "grayscale(1) contrast(1.4)" or "blur(8px)". Uses the canvas filter
 * where the browser has one and does the same sums on the pixels where it has not (Safari).
 * `draw` gets the context to draw on.
 */
export function withFilter(g: CanvasRenderingContext2D, filter: string, draw: (g: CanvasRenderingContext2D) => void) {
  if (!filter || filter === 'none') return draw(g);
  if (hasCanvasFilter) {
    g.filter = filter;
    draw(g);
    g.filter = 'none';
    return;
  }
  const W = g.canvas.width;
  const H = g.canvas.height;
  // A blur also mixes in what lies just outside the canvas, so draw a wider picture, and a smaller one to keep it quick.
  const blur = Number(/blur\(\s*([\d.]+)/.exec(filter)?.[1] ?? 0);
  const pad = Math.ceil(blur * 3);
  const k = Math.min(8, Math.max(1, blur / 2.5));
  const c = createCanvas((W + 2 * pad) / k, (H + 2 * pad) / k);
  const t = c.getContext('2d')!;
  t.setTransform(new DOMMatrix([1 / k, 0, 0, 1 / k, pad / k, pad / k]).multiply(g.getTransform()));
  t.imageSmoothingEnabled = g.imageSmoothingEnabled;
  t.imageSmoothingQuality = g.imageSmoothingQuality;
  t.fillStyle = g.fillStyle;
  t.strokeStyle = g.strokeStyle;
  t.lineWidth = g.lineWidth;
  t.font = g.font;
  t.textAlign = g.textAlign;
  t.textBaseline = g.textBaseline;
  draw(t);
  const out = filterCanvas(c, filter, blur / k);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(out, -pad, -pad, c.width * k, c.height * k);
  g.restore();
}

/** CSS filter functions on the pixels of a canvas. Color steps change `c`; a larger blur returns a new, smaller canvas. */
function filterCanvas(c: HTMLCanvasElement, filter: string, blur: number): HTMLCanvasElement {
  // Each step is a 3x3 matrix plus an offset, as in the CSS Filter Effects standard.
  const steps: { m: number[]; o: number }[] = [];
  for (const [, name, arg] of filter.matchAll(/([a-z-]+)\(\s*([-\d.]*)/g)) {
    const pct = new RegExp(`${name}\\([^)]*%`).test(filter);
    const v = arg === '' ? 1 : Number(arg) / (pct ? 100 : 1);
    if (name === 'brightness') steps.push({ m: [v, 0, 0, 0, v, 0, 0, 0, v], o: 0 });
    else if (name === 'contrast') steps.push({ m: [v, 0, 0, 0, v, 0, 0, 0, v], o: 127.5 * (1 - v) });
    else if (name === 'invert') steps.push({ m: [1 - 2 * v, 0, 0, 0, 1 - 2 * v, 0, 0, 0, 1 - 2 * v], o: 255 * v });
    else if (name === 'grayscale' || name === 'saturate') {
      const s = name === 'saturate' ? v : 1 - Math.min(1, v);
      const [r, gr, b] = [0.2126 * (1 - s), 0.7152 * (1 - s), 0.0722 * (1 - s)];
      steps.push({ m: [r + s, gr, b, r, gr + s, b, r, gr, b + s], o: 0 });
    } else if (name === 'sepia') {
      const s = 1 - Math.min(1, v);
      const mix = (a: number, one: number) => a * (1 - s) + one * s;
      steps.push({ m: [mix(0.393, 1), mix(0.769, 0), mix(0.189, 0), mix(0.349, 0), mix(0.686, 1), mix(0.168, 0), mix(0.272, 0), mix(0.534, 0), mix(0.131, 1)], o: 0 });
    } else if (name === 'hue-rotate') {
      const a = (Number(arg) * Math.PI) / 180;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      steps.push({
        m: [
          0.213 + cos * 0.787 - sin * 0.213, 0.715 - cos * 0.715 - sin * 0.715, 0.072 - cos * 0.072 + sin * 0.928,
          0.213 - cos * 0.213 + sin * 0.143, 0.715 + cos * 0.285 + sin * 0.14, 0.072 - cos * 0.072 - sin * 0.283,
          0.213 - cos * 0.213 - sin * 0.787, 0.715 - cos * 0.715 + sin * 0.715, 0.072 + cos * 0.928 + sin * 0.072,
        ],
        o: 0,
      });
    }
  }
  if (steps.length) {
    const t = c.getContext('2d')!;
    const img = t.getImageData(0, 0, c.width, c.height);
    const d = img.data;
    const cl = (x: number) => (x < 0 ? 0 : x > 255 ? 255 : x);
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      let r = d[i];
      let gr = d[i + 1];
      let b = d[i + 2];
      for (const { m, o } of steps) {
        const r2 = cl(m[0] * r + m[1] * gr + m[2] * b + o);
        const g2 = cl(m[3] * r + m[4] * gr + m[5] * b + o);
        b = cl(m[6] * r + m[7] * gr + m[8] * b + o);
        r = r2;
        gr = g2;
      }
      d[i] = r;
      d[i + 1] = gr;
      d[i + 2] = b;
    }
    t.putImageData(img, 0, 0);
  }
  if (blur < 0.3) return c;
  // Blur a reduced copy: three box passes are close to a Gaussian, and the reduction keeps it quick.
  let k = Math.max(1, blur / 2.5);
  let s = c;
  while (k >= 2) {
    const n = createCanvas(Math.ceil(s.width / 2), Math.ceil(s.height / 2));
    const t = n.getContext('2d')!;
    t.imageSmoothingQuality = 'high';
    t.drawImage(s, 0, 0, n.width, n.height);
    s = n;
    k /= 2;
    blur /= 2;
  }
  const t = s.getContext('2d')!;
  const { width: w, height: hgt } = s;
  const img = t.getImageData(0, 0, w, hgt);
  const px = new Float32Array(img.data);
  for (let i = 0; i < px.length; i += 4) for (let j = 0; j < 3; j++) px[i + j] *= px[i + 3] / 255;
  // Box widths for three passes with the wanted standard deviation (outside the canvas is transparent).
  const ideal = Math.sqrt(4 * blur * blur + 1);
  const lo = Math.max(1, Math.floor(ideal) - (Math.floor(ideal) % 2 ? 0 : 1));
  const small = Math.round((12 * blur * blur - 3 * lo * lo - 12 * lo - 9) / (-4 * lo - 4));
  const tmp = new Float32Array(Math.max(w, hgt));
  const line = (start: number, step: number, n: number, size: number) => {
    const r = (size - 1) / 2;
    let sum = 0;
    for (let i = 0; i <= Math.min(r, n - 1); i++) sum += px[start + i * step];
    for (let i = 0; i < n; i++) {
      tmp[i] = sum / size;
      if (i + r + 1 < n) sum += px[start + (i + r + 1) * step];
      if (i - r >= 0) sum -= px[start + (i - r) * step];
    }
    for (let i = 0; i < n; i++) px[start + i * step] = tmp[i];
  };
  for (let pass = 0; pass < 3; pass++) {
    const size = pass < small ? lo : lo + 2;
    if (size < 2) continue;
    for (let j = 0; j < 4; j++) {
      for (let y = 0; y < hgt; y++) line(y * w * 4 + j, 4, w, size);
      for (let x = 0; x < w; x++) line(x * 4 + j, w * 4, hgt, size);
    }
  }
  for (let i = 0; i < px.length; i += 4) {
    const a = px[i + 3];
    for (let j = 0; j < 3; j++) img.data[i + j] = a > 0 ? (px[i + j] * 255) / a : 0;
    img.data[i + 3] = a;
  }
  t.putImageData(img, 0, 0);
  return s;
}

/** Whether the browser can encode a MIME type with canvas.toBlob (e.g. image/webp, image/avif). */
const encodeSupport = new Map<string, Promise<boolean>>();
export function canEncode(type: string): Promise<boolean> {
  if (!encodeSupport.has(type)) {
    encodeSupport.set(
      type,
      new Promise((res) => {
        const c = createCanvas(2, 2);
        c.toBlob((b) => res(!!b && b.type === type), type);
      }),
    );
  }
  return encodeSupport.get(type)!;
}

// ---------------------------------------------------------------------------
// Formatting & misc helpers
// ---------------------------------------------------------------------------
export function formatBytes(n: number, decimals = 1): string {
  if (!Number.isFinite(n)) return '—';
  if (Math.abs(n) < 1024) return `${n} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let v = n;
  let i = -1;
  do {
    v /= 1024;
    i++;
  } while (Math.abs(v) >= 1024 && i < units.length - 1);
  return `${v.toFixed(decimals)} ${units[i]}`;
}

// Building a number format is slow, and a loan schedule needs thousands of numbers: keep one per kind.
const formats = new Map<string, Intl.NumberFormat>();
function format(locale: string, max: number, currency?: string): Intl.NumberFormat {
  const key = `${locale}|${max}|${currency ?? ''}`;
  let f = formats.get(key);
  if (!f) {
    f = new Intl.NumberFormat(locale, { maximumFractionDigits: max, ...(currency ? { style: 'currency', currency } : {}) });
    formats.set(key, f);
  }
  return f;
}

/** Format a number with thousands separators and at most `max` decimals. */
export function fmt(n: number, max = 2, locale?: string): string {
  if (!Number.isFinite(n)) return '—';
  return format(locale ?? 'en-US', max).format(n);
}

/** Format money. currency: ISO code like 'USD', 'INR', 'EUR'. INR uses the Indian grouping (1,00,000). */
export function money(n: number, currency = 'USD', max = 2): string {
  if (!Number.isFinite(n)) return '—';
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  try {
    return format(locale, max, currency).format(n);
  } catch {
    return fmt(n, max, locale);
  }
}

export function pct(n: number, max = 2): string {
  return Number.isFinite(n) ? `${fmt(n, max)}%` : '—';
}

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function debounce<A extends any[]>(fn: (...a: A) => void, ms = 150) {
  let t: ReturnType<typeof setTimeout> | undefined;
  return (...a: A) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...a), ms);
  };
}

/** "photo.final.jpg" -> "photo.final" */
export const baseName = (name: string) => name.replace(/\.[^./\\]+$/, '');
/** "photo.jpg" -> "jpg" */
export const extName = (name: string) => (/\.([^./\\]+)$/.exec(name)?.[1] ?? '').toLowerCase();
export const replaceExt = (name: string, ext: string) => `${baseName(name)}.${ext.replace(/^\./, '')}`;

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Escape text for safe use inside HTML strings. Prefer h() which escapes automatically. */
export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

/** Persist small tool settings in localStorage, namespaced per tool. */
export function persisted<T>(key: string, initial: T) {
  const k = 'tn:tool:' + key;
  let value: T = initial;
  try {
    const raw = localStorage.getItem(k);
    if (raw !== null) value = JSON.parse(raw);
  } catch {
    /* ignore */
  }
  return {
    get: () => value,
    set(v: T) {
      value = v;
      try {
        localStorage.setItem(k, JSON.stringify(v));
      } catch {
        /* ignore */
      }
    },
  };
}
