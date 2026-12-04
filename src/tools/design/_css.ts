/**
 * Shared building blocks for the design tools: injected styles (ds- prefix), a code panel with
 * light CSS highlighting, a preview stage with background switcher, preset chips, a generic
 * "options -> live preview -> CSS" generator and a layer list editor.
 */
import type { ToolMount } from '../types';
import { h, panel, stack, tabs, setChildren, copyButton, downloadButton, button, sideLayout, type Child } from '../../lib/ui';
import { renderOptions, type OptionSpec, type OptionValues, type RenderedOptions } from '../../lib/options';

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------
const CSS = `
.ds-stage{position:relative;display:grid;place-items:center;min-height:320px;padding:28px;border-radius:var(--radius);border:1px solid var(--border);overflow:hidden;isolation:isolate}
.ds-stage[data-bg=grid]{background:var(--surface-2);background-image:linear-gradient(color-mix(in srgb,var(--text) 6%,transparent) 1px,transparent 1px),linear-gradient(90deg,color-mix(in srgb,var(--text) 6%,transparent) 1px,transparent 1px);background-size:20px 20px}
.ds-stage[data-bg=light]{background:#f4f4f7}
.ds-stage[data-bg=dark]{background:#14141b}
.ds-stage[data-bg=checker]{background:var(--checker)}
.ds-stage[data-bg=none]{background:transparent}
.ds-stage-bar{position:absolute;top:8px;right:8px;z-index:5;display:flex;gap:4px;padding:3px;border-radius:9px;background:color-mix(in srgb,var(--surface) 85%,transparent);border:1px solid var(--border);backdrop-filter:blur(6px)}
.ds-stage-bar button{width:22px;height:22px;border-radius:6px;border:1px solid var(--border-strong);cursor:pointer;padding:0}
.ds-stage-bar button[aria-pressed=true]{outline:2px solid var(--accent);outline-offset:1px}
.ds-code{font-family:var(--mono);font-size:.83rem;line-height:1.6;background:var(--surface-2);border:1px solid var(--border);border-radius:var(--radius);padding:12px 14px;margin:0;overflow:auto;max-height:440px;white-space:pre;tab-size:2;color:var(--text);--c-prop:#7c3aed;--c-sel:#0369a1;--c-num:#b45309;--c-str:#15803d;--c-com:#80808d;--c-fn:#be185d}
[data-theme=dark] .ds-code{--c-prop:#c4b5fd;--c-sel:#7dd3fc;--c-num:#fcd34d;--c-str:#86efac;--c-com:#8a8a99;--c-fn:#f9a8d4}
.ds-code .t-prop{color:var(--c-prop)}.ds-code .t-sel{color:var(--c-sel);font-weight:600}.ds-code .t-num{color:var(--c-num)}.ds-code .t-str{color:var(--c-str)}.ds-code .t-com{color:var(--c-com);font-style:italic}.ds-code .t-fn{color:var(--c-fn)}
.ds-code.wrap{white-space:pre-wrap;word-break:break-all}
.ds-presets{display:flex;flex-wrap:wrap;gap:6px}
.ds-preset{display:inline-flex;align-items:center;gap:7px;height:30px;padding:0 10px 0 6px;border-radius:99px;border:1px solid var(--border);background:var(--surface);color:var(--text-2);font:inherit;font-size:.8rem;font-weight:600;cursor:pointer;transition:border-color .15s,background .15s}
.ds-preset:hover{border-color:var(--border-strong);background:var(--surface-2);color:var(--text)}
.ds-preset.no-sw{padding-left:10px}
.ds-preset i{width:18px;height:18px;border-radius:50%;border:1px solid color-mix(in srgb,var(--text) 15%,transparent);flex:none}
.ds-layers{display:flex;flex-direction:column;gap:6px}
.ds-layer{display:flex;align-items:center;gap:8px;padding:6px 6px 6px 10px;border:1px solid var(--border);border-radius:10px;background:var(--surface);cursor:pointer;font-size:.85rem;min-width:0}
.ds-layer[aria-selected=true]{border-color:var(--accent);box-shadow:var(--ring)}
.ds-layer .ds-layer-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:550}
.ds-layer .ds-layer-sw{width:16px;height:16px;border-radius:5px;border:1px solid var(--border-strong);flex:none}
.ds-swatches{display:grid;gap:8px}
.ds-chip-copy{display:inline-flex;align-items:center;gap:6px;cursor:pointer;border:1px solid var(--border);border-radius:8px;padding:4px 8px;background:var(--surface);font-family:var(--mono);font-size:.78rem;color:var(--text)}
.ds-chip-copy:hover{border-color:var(--border-strong);background:var(--surface-2)}
.ds-rowlist{display:flex;flex-direction:column;gap:6px}
.ds-out-row{display:flex;align-items:center;gap:10px;padding:7px 8px 7px 12px;border:1px solid var(--border);border-radius:10px;background:var(--surface);min-width:0}
.ds-out-row .ds-k{width:64px;flex:none;font-size:.74rem;font-weight:700;color:var(--text-3);text-transform:uppercase;letter-spacing:.04em}
.ds-out-row .ds-v{flex:1;min-width:0;font-family:var(--mono);font-size:.86rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ds-muted{color:var(--text-3);font-size:.8rem}
.ds-kbd{font-family:var(--mono);font-size:.75rem;padding:1px 6px;border-radius:5px;border:1px solid var(--border-strong);background:var(--surface-2)}
`;
let styled = false;
export function ensureStyles(extra?: { id: string; css: string }) {
  if (!styled) {
    styled = true;
    document.head.append(h('style', { 'data-ds': 'core' }, CSS));
  }
  if (extra && !document.head.querySelector(`style[data-ds="${extra.id}"]`)) document.head.append(h('style', { 'data-ds': extra.id }, extra.css));
}

// ---------------------------------------------------------------------------
// Code highlighting (CSS / HTML / JS-ish). Builds nodes, never innerHTML.
// ---------------------------------------------------------------------------
export function highlightCss(code: string): DocumentFragment {
  const frag = document.createDocumentFragment();
  const re = /(\/\*[\s\S]*?\*\/)|("[^"\n]*"|'[^'\n]*')|(-?\d*\.?\d+(?:px|rem|em|%|deg|s|ms|vw|vh|fr|ch|turn)?\b|#[0-9a-fA-F]{3,8}\b)|([a-z-]+)(?=\()|(^|[;{\s])(--?[a-zA-Z][\w-]*|[a-z-]+)(?=\s*:)|((?:^|\n)[^\s{};][^{}\n]*?)(?=\s*\{)|(<\/?[a-zA-Z][\w-]*|\/?>)/gm;
  let last = 0;
  let m: RegExpExecArray | null;
  const push = (text: string, cls?: string) => {
    if (!text) return;
    if (cls) frag.append(h('span', { class: cls }, text));
    else frag.append(document.createTextNode(text));
  };
  while ((m = re.exec(code))) {
    push(code.slice(last, m.index));
    if (m[1]) push(m[1], 't-com');
    else if (m[2]) push(m[2], 't-str');
    else if (m[3]) push(m[3], 't-num');
    else if (m[4]) push(m[4], 't-fn');
    else if (m[6]) {
      push(m[5]);
      push(m[6], 't-prop');
    } else if (m[7]) {
      const lead = m[7].match(/^\n?/)![0];
      push(lead);
      push(m[7].slice(lead.length), 't-sel');
    } else if (m[8]) push(m[8], 't-sel');
    last = re.lastIndex;
    if (m[0] === '') re.lastIndex++;
  }
  push(code.slice(last));
  return frag;
}

export interface CodeTab {
  label: string;
  code: string;
  filename?: string;
  mime?: string;
  /** Wrap long lines (e.g. data URIs). */
  wrap?: boolean;
  plain?: boolean;
}

/** Panel showing one or more code tabs with copy and download buttons. */
export function codePanel(title = 'Code') {
  ensureStyles();
  let list: CodeTab[] = [];
  let current = 0;
  const pre = h('pre', { class: 'ds-code' });
  const tabHost = h('div');
  const dl = downloadButton('Download', () => list[current]?.code, () => list[current]?.filename ?? 'styles.css', 'text/plain;charset=utf-8');
  const el = panel({ title, actions: [copyButton(() => list[current]?.code ?? ''), dl] }, tabHost, pre);
  let tabBar: (HTMLElement & { value: string }) | null = null;
  let labels = '';
  function show() {
    const t = list[current];
    if (!t) return setChildren(pre);
    pre.classList.toggle('wrap', !!t.wrap);
    setChildren(pre, t.plain ? t.code : highlightCss(t.code));
    dl.hidden = t.filename === '';
  }
  return {
    el,
    update(tabsList: CodeTab[]) {
      list = tabsList.filter((t) => t.code !== undefined);
      const key = list.map((t) => t.label).join('|');
      if (key !== labels) {
        labels = key;
        current = Math.min(current, list.length - 1);
        if (list.length > 1) {
          tabBar = tabs(
            list.map((t, i) => ({ id: String(i), label: t.label })),
            { value: String(current), onChange: (id) => ((current = Number(id)), show()) },
          );
          setChildren(tabHost, tabBar);
          tabHost.hidden = false;
        } else {
          setChildren(tabHost);
          tabHost.hidden = true;
        }
      }
      show();
    },
    get current() {
      return list[current];
    },
  };
}

// ---------------------------------------------------------------------------
// Preview stage
// ---------------------------------------------------------------------------
export type StageBg = 'grid' | 'light' | 'dark' | 'checker' | 'none';
export function stage(o: { bg?: StageBg; height?: number; switcher?: boolean } = {}) {
  ensureStyles();
  const inner = h('div', { style: 'display:contents' });
  const el = h('div', { class: 'ds-stage', dataset: { bg: o.bg ?? 'grid' } }, inner);
  if (o.height) el.style.minHeight = o.height + 'px';
  if (o.switcher !== false) {
    const opts: [StageBg, string, string][] = [
      ['grid', 'Grid', 'var(--surface-2)'],
      ['light', 'Light', '#f4f4f7'],
      ['dark', 'Dark', '#14141b'],
      ['checker', 'Transparent', 'var(--checker)'],
    ];
    const btns = opts.map(([id, label, bg]) => {
      const b = h('button', { type: 'button', title: label + ' background', 'aria-label': label + ' background', style: { background: bg } });
      b.addEventListener('click', () => {
        el.dataset.bg = id;
        btns.forEach((x, i) => x.setAttribute('aria-pressed', String(opts[i][0] === id)));
      });
      b.setAttribute('aria-pressed', String(id === (o.bg ?? 'grid')));
      return b;
    });
    el.append(h('div', { class: 'ds-stage-bar' }, btns));
  }
  return { el, inner };
}

// ---------------------------------------------------------------------------
// Presets
// ---------------------------------------------------------------------------
export interface Preset {
  name: string;
  values: OptionValues;
  /** CSS background used for the little swatch. */
  swatch?: string;
}
export function presetChips(presets: Preset[], onPick: (p: Preset) => void): HTMLElement {
  ensureStyles();
  return h(
    'div',
    { class: 'ds-presets' },
    presets.map((p) =>
      h(
        'button',
        { type: 'button', class: 'ds-preset' + (p.swatch ? '' : ' no-sw'), onClick: () => onPick(p) },
        p.swatch ? h('i', { style: { background: p.swatch } }) : null,
        p.name,
      ),
    ),
  );
}
/** Apply preset values to rendered options (fires one change at the end). */
export function applyValues(opts: RenderedOptions, values: OptionValues, fire = true) {
  const keys = Object.keys(values);
  keys.forEach((k, i) => opts.set(k, values[k], fire && i === keys.length - 1));
  if (fire && !keys.length) opts.refresh();
}

// ---------------------------------------------------------------------------
// Generic generator: options -> preview stage -> code tabs
// ---------------------------------------------------------------------------
export interface CssGenConfig {
  options: OptionSpec[];
  presets?: Preset[];
  /** Update the preview (called after every change). */
  render: (inner: HTMLElement, v: OptionValues, stageEl: HTMLElement) => void;
  code: (v: OptionValues) => CodeTab[];
  stageBg?: StageBg;
  stageHeight?: number;
  /** Show the preview background switcher (default true). */
  stageSwitcher?: boolean;
  /** Random values for a "Randomize" button. */
  random?: (v: OptionValues) => OptionValues;
  /** Extra content under the options. */
  extra?: (v: OptionValues) => Child;
  optionsTitle?: string;
  codeTitle?: string;
  previewTitle?: string;
  /** Called once after mounting (e.g. for animations needing cleanup). */
  setup?: (api: { opts: RenderedOptions; refresh: () => void }) => void | (() => void);
}

export function cssGenerator(cfg: CssGenConfig): ToolMount {
  return (root) => {
    ensureStyles();
    const st = stage({ bg: cfg.stageBg, height: cfg.stageHeight, switcher: cfg.stageSwitcher });
    const code = codePanel(cfg.codeTitle ?? 'CSS');
    const extraBox = h('div');
    const refresh = () => {
      const v = opts.values;
      try {
        cfg.render(st.inner, v, st.el);
        code.update(cfg.code(v));
        if (cfg.extra) setChildren(extraBox, cfg.extra(v));
      } catch (e) {
        console.warn(e);
      }
    };
    let raf = 0;
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(refresh);
    };
    const opts = renderOptions(cfg.options, schedule, { stack: true });
    const side: Child[] = [];
    if (cfg.presets?.length) side.push(panel('Presets', presetChips(cfg.presets, (p) => applyValues(opts, p.values))));
    const actions = cfg.random
      ? [button('Randomize', { size: 'sm', variant: 'ghost', icon: 'shuffle', onClick: () => applyValues(opts, cfg.random!(opts.values)) })]
      : [];
    side.push(panel({ title: cfg.optionsTitle ?? 'Settings', actions }, opts.el, extraBox));
    root.append(
      stack(sideLayout(h('div', { class: 'tk-col' }, side), h('div', { class: 'tk-col' }, panel(cfg.previewTitle ?? 'Preview', st.el), code.el))),
    );
    refresh();
    const cleanup = cfg.setup?.({ opts, refresh });
    return () => {
      cancelAnimationFrame(raf);
      if (typeof cleanup === 'function') cleanup();
    };
  };
}

// ---------------------------------------------------------------------------
// Layer list editor (shadows, text shadows...)
// ---------------------------------------------------------------------------
export function layerEditor<T extends OptionValues>(o: {
  specs: OptionSpec[];
  layers: T[];
  make: (prev?: T) => T;
  label: (l: T, i: number) => string;
  swatch?: (l: T) => string;
  onChange: (layers: T[]) => void;
  max?: number;
  noun?: string;
}) {
  ensureStyles();
  let layers = o.layers.map((l) => ({ ...l }));
  let sel = 0;
  const listEl = h('div', { class: 'ds-layers' });
  const formEl = h('div');
  const addBtn = button('Add ' + (o.noun ?? 'layer'), { size: 'sm', icon: 'plus', onClick: () => add() });
  const emit = () => o.onChange(layers);
  function add() {
    if (o.max && layers.length >= o.max) return;
    layers.push(o.make(layers[sel]));
    sel = layers.length - 1;
    renderAll();
    emit();
  }
  function renderList() {
    setChildren(
      listEl,
      layers.map((l, i) =>
        h(
          'div',
          {
            class: 'ds-layer',
            'aria-selected': String(i === sel),
            onClick: () => {
              if (sel === i) return;
              sel = i;
              renderAll();
            },
          },
          o.swatch ? h('span', { class: 'ds-layer-sw', style: { background: o.swatch(l) } }) : null,
          h('span', { class: 'ds-layer-name' }, o.label(l, i)),
          button('', {
            size: 'sm',
            variant: 'ghost',
            icon: 'copy',
            title: 'Duplicate',
            onClick: (e) => {
              e.stopPropagation();
              if (o.max && layers.length >= o.max) return;
              layers.splice(i + 1, 0, { ...l });
              sel = i + 1;
              renderAll();
              emit();
            },
          }),
          button('', {
            size: 'sm',
            variant: 'ghost',
            icon: 'trash',
            title: 'Remove',
            disabled: layers.length <= 1,
            onClick: (e) => {
              e.stopPropagation();
              layers.splice(i, 1);
              sel = Math.min(sel, layers.length - 1);
              renderAll();
              emit();
            },
          }),
        ),
      ),
    );
    addBtn.disabled = !!o.max && layers.length >= o.max;
  }
  function renderForm() {
    const layer = layers[sel];
    if (!layer) return setChildren(formEl);
    const f = renderOptions(
      o.specs,
      (v) => {
        Object.assign(layer, v);
        renderList();
        emit();
      },
      { stack: true, initial: layer },
    );
    setChildren(formEl, f.el);
  }
  function renderAll() {
    renderList();
    renderForm();
  }
  renderAll();
  const el = h('div', { class: 'tk-col' }, listEl, h('div', { class: 'tk-row' }, addBtn), h('div', { class: 'tk-divider' }), formEl);
  return {
    el,
    get layers() {
      return layers;
    },
    set(next: T[]) {
      layers = next.map((l) => ({ ...l }));
      sel = 0;
      renderAll();
      emit();
    },
  };
}

/** Small "label  value  [copy]" row used by color tools. */
export function valueRow(label: string, value: string, onCopy?: () => void): HTMLElement {
  ensureStyles();
  return h(
    'div',
    { class: 'ds-out-row' },
    h('span', { class: 'ds-k' }, label),
    h('span', { class: 'ds-v', title: value }, value),
    copyButton(() => value, ''),
    onCopy ? null : null,
  );
}

/** Format a number for CSS (max 3 decimals, no trailing zeros). */
export const n3 = (v: number, d = 3) => {
  const r = Math.round(v * 10 ** d) / 10 ** d;
  return String(Object.is(r, -0) ? 0 : r);
};
/** px value, "0" for zero. */
export const px = (v: number) => (v === 0 ? '0' : n3(v) + 'px');

/** Small deterministic PRNG (mulberry32) so a seed always gives the same result. */
export function rng(seed: number) {
  let a = seed >>> 0 || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
