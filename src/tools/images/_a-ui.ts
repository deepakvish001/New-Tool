/**
 * images-a shared UI bits: injected styles (prefix ia-), compare slider, small widgets.
 */
import { h, setChildren, matchesAccept, toast, type Child } from '../../lib/ui';
import { filesFromDataTransfer } from '../files/_fs';
import { IMAGE_ACCEPT } from './_a-decode';

const CSS = `
.ia-compare{position:relative;display:inline-block;max-width:100%;line-height:0;user-select:none;-webkit-user-select:none;touch-action:none;cursor:ew-resize;box-shadow:0 2px 12px rgba(0,0,0,.12)}
.ia-compare img,.ia-compare canvas{display:block;max-width:100%;max-height:62vh;width:auto;height:auto}
.ia-compare .ia-cmp-top{position:absolute;inset:0;overflow:hidden}
.ia-compare .ia-cmp-top img,.ia-compare .ia-cmp-top canvas{width:100%;height:100%;max-height:none;object-fit:fill}
.ia-compare .ia-cmp-line{position:absolute;top:0;bottom:0;width:2px;margin-left:-1px;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.25);pointer-events:none}
.ia-compare .ia-cmp-knob{position:absolute;top:50%;left:50%;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;background:#fff;color:#222;display:grid;place-items:center;box-shadow:0 2px 8px rgba(0,0,0,.35);font:700 14px/1 system-ui}
.ia-compare .ia-cmp-tag{position:absolute;top:8px;padding:3px 8px;border-radius:6px;background:rgba(0,0,0,.6);color:#fff;font:600 11px/1.2 system-ui;pointer-events:none;letter-spacing:.02em}
.ia-compare .ia-cmp-tag.l{left:8px}.ia-compare .ia-cmp-tag.r{right:8px}
.ia-view{position:relative;display:flex;align-items:center;justify-content:center;min-height:240px;padding:12px;border-radius:var(--radius);background:var(--checker);border:1px solid var(--border);overflow:hidden}
.ia-view > img,.ia-view > canvas{max-width:100%;max-height:62vh;display:block;box-shadow:0 2px 12px rgba(0,0,0,.12)}
.ia-view.pick > img,.ia-view.pick > canvas{cursor:crosshair}
.ia-busy{position:absolute;top:10px;right:10px;display:flex;align-items:center;gap:6px;padding:4px 10px;border-radius:99px;background:var(--surface);border:1px solid var(--border);font-size:.75rem;color:var(--text-2);box-shadow:var(--shadow-sm)}
.ia-thumb{width:40px;height:40px;border-radius:7px;object-fit:cover;background:var(--checker);border:1px solid var(--border);display:block}
.ia-files tr{cursor:pointer}
.ia-files tr[aria-selected="true"] td{background:var(--accent-soft)}
.ia-files td{vertical-align:middle}
.ia-files .ia-name{max-width:220px;overflow:hidden;text-overflow:ellipsis;font-weight:550}
.ia-files .ia-sub{font-size:.74rem;color:var(--text-3)}
.ia-chips{display:flex;flex-wrap:wrap;gap:6px}
.ia-chip{border:1px solid var(--border);background:var(--surface);color:var(--text-2);font:inherit;font-size:.8rem;font-weight:600;padding:5px 10px;border-radius:8px;cursor:pointer;line-height:1.2}
.ia-chip:hover{border-color:var(--border-strong);color:var(--text)}
.ia-chip[aria-pressed="true"]{background:var(--accent-soft);border-color:var(--accent);color:var(--accent)}
.ia-stage{position:relative;display:flex;align-items:center;justify-content:center;min-height:300px;padding:16px;border-radius:var(--radius);background:var(--checker);border:1px solid var(--border);overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none}
.ia-stage-inner{position:relative;line-height:0}
.ia-stage-inner > canvas,.ia-stage-inner > img{display:block;max-width:100%}
.ia-crop{position:absolute;box-shadow:0 0 0 9999px rgba(10,10,20,.55);outline:1px solid rgba(255,255,255,.95);cursor:move;touch-action:none}
.ia-crop.circle{border-radius:50%}
.ia-crop .ia-grid{position:absolute;inset:0;pointer-events:none;background-image:linear-gradient(to right,rgba(255,255,255,.45) 1px,transparent 1px),linear-gradient(to bottom,rgba(255,255,255,.45) 1px,transparent 1px);background-size:33.333% 33.333%;background-position:-1px -1px;opacity:0;transition:opacity .15s}
.ia-crop.dragging .ia-grid,.ia-crop:hover .ia-grid{opacity:1}
.ia-crop.circle .ia-grid{border-radius:50%}
.ia-crop .ia-hd{position:absolute;width:14px;height:14px;margin:-7px 0 0 -7px;background:#fff;border:1px solid rgba(0,0,0,.35);border-radius:3px;box-shadow:0 1px 3px rgba(0,0,0,.3)}
.ia-crop .ia-sz{position:absolute;left:50%;bottom:-28px;transform:translateX(-50%);padding:2px 7px;border-radius:6px;background:rgba(0,0,0,.7);color:#fff;font:600 11px/1.4 system-ui;white-space:nowrap;pointer-events:none}
.ia-region{position:absolute;outline:2px solid var(--accent);background:color-mix(in srgb,var(--accent) 12%,transparent);cursor:move}
.ia-region[aria-selected="true"]{outline:2px dashed #fff;box-shadow:0 0 0 2px var(--accent)}
.ia-region .ia-x{position:absolute;top:-11px;right:-11px;width:22px;height:22px;border-radius:50%;border:0;background:var(--danger);color:#fff;display:grid;place-items:center;cursor:pointer;font:700 13px/1 system-ui;padding:0}
.ia-region .ia-hd{position:absolute;right:-6px;bottom:-6px;width:12px;height:12px;background:#fff;border:1px solid rgba(0,0,0,.4);border-radius:3px;cursor:nwse-resize}
.ia-swatches{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:10px}
.ia-sw{border:1px solid var(--border);border-radius:var(--radius);overflow:hidden;background:var(--surface);display:flex;flex-direction:column}
.ia-sw-color{height:76px;cursor:pointer;position:relative}
.ia-sw-color span{position:absolute;right:6px;bottom:6px;font:600 11px/1 system-ui;padding:3px 6px;border-radius:5px;background:rgba(0,0,0,.45);color:#fff}
.ia-sw-body{padding:8px 10px;display:flex;flex-direction:column;gap:2px;font-size:.78rem;color:var(--text-2)}
.ia-sw-body b{font-family:var(--mono);font-size:.86rem;color:var(--text)}
.ia-strip{display:flex;height:46px;border-radius:var(--radius);overflow:hidden;border:1px solid var(--border)}
.ia-strip > div{flex:1 1 0;min-width:4px}
.ia-gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px}
.ia-tile{position:relative;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface);overflow:hidden;font-size:.74rem;color:var(--text-2)}
.ia-tile[aria-selected="true"]{border-color:var(--accent);box-shadow:var(--ring)}
.ia-tile .ia-tile-img{aspect-ratio:1;background:var(--checker);display:grid;place-items:center;overflow:hidden}
.ia-tile .ia-tile-img img,.ia-tile .ia-tile-img canvas{max-width:100%;max-height:100%;object-fit:contain}
.ia-tile .ia-tile-cap{padding:5px 8px;display:flex;justify-content:space-between;gap:6px;align-items:center}
.ia-tile input[type=checkbox]{position:absolute;top:6px;left:6px;width:17px;height:17px;accent-color:var(--accent)}
.ia-kbd{display:inline-block;padding:1px 6px;border:1px solid var(--border-strong);border-bottom-width:2px;border-radius:5px;font:600 .72rem/1.4 var(--mono);color:var(--text-2);background:var(--surface-2)}
.ia-mini{font-size:.78rem;color:var(--text-3)}
.ia-sep{width:1px;align-self:stretch;background:var(--border);margin:0 2px}
@media (max-width:860px){.ia-main-first > :last-child{order:-1}}
`;

export function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById('ia-styles')) return;
  const s = document.createElement('style');
  s.id = 'ia-styles';
  s.textContent = CSS;
  document.head.append(s);
}

/** Wrap a raw lucide SVG string (from lucide-static/dist/esm/icons/*.mjs) into an element sized like kit icons. */
export function rawIcon(svg: string): HTMLElement {
  const span = document.createElement('span');
  span.style.display = 'inline-flex';
  span.innerHTML = svg.trim();
  const el = span.firstElementChild as HTMLElement;
  el.setAttribute('class', 'icon');
  el.setAttribute('width', '1em');
  el.setAttribute('height', '1em');
  el.setAttribute('aria-hidden', 'true');
  return el;
}

/** Row of toggle chips (single select). Returns element with value getter/setter. */
export function chips(
  options: { value: string; label: string; title?: string }[],
  o: { value?: string; onChange?: (v: string) => void } = {},
): HTMLElement & { value: string } {
  const el = h('div', { class: 'ia-chips', role: 'group' }) as any;
  let cur = o.value ?? options[0]?.value ?? '';
  const btns = options.map((op) =>
    h(
      'button',
      {
        type: 'button',
        class: 'ia-chip',
        title: op.title,
        onClick: () => {
          cur = op.value;
          sync();
          o.onChange?.(op.value);
        },
      },
      op.label,
    ),
  );
  const sync = () => btns.forEach((b, i) => b.setAttribute('aria-pressed', String(options[i].value === cur)));
  el.append(...btns);
  sync();
  Object.defineProperty(el, 'value', {
    get: () => cur,
    set: (v: string) => {
      cur = v;
      sync();
    },
  });
  return el;
}

/**
 * Before/after comparison slider. `before` and `after` are image URLs or canvases.
 * Both are drawn at the same box size, so they should have the same aspect ratio.
 */
export function compareSlider(
  before: string | HTMLCanvasElement,
  after: string | HTMLCanvasElement,
  o: { beforeLabel?: string; afterLabel?: string; start?: number } = {},
): HTMLElement {
  const mk = (s: string | HTMLCanvasElement) => (typeof s === 'string' ? h('img', { src: s, alt: '', draggable: 'false' }) : s);
  const base = mk(after);
  const topImg = mk(before);
  const top = h('div', { class: 'ia-cmp-top' }, topImg);
  const line = h('div', { class: 'ia-cmp-line' }, h('div', { class: 'ia-cmp-knob' }, '⇆'));
  const el = h(
    'div',
    { class: 'ia-compare', role: 'slider', tabindex: 0, 'aria-label': 'Drag to compare before and after', 'aria-valuemin': 0, 'aria-valuemax': 100 },
    base,
    top,
    line,
    h('div', { class: 'ia-cmp-tag l' }, o.beforeLabel ?? 'Before'),
    h('div', { class: 'ia-cmp-tag r' }, o.afterLabel ?? 'After'),
  );
  let pos = o.start ?? 50;
  const apply = () => {
    top.style.clipPath = `inset(0 ${100 - pos}% 0 0)`;
    line.style.left = pos + '%';
    el.setAttribute('aria-valuenow', String(Math.round(pos)));
  };
  apply();
  const fromEvent = (e: PointerEvent) => {
    const r = el.getBoundingClientRect();
    pos = Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100));
    apply();
  };
  el.addEventListener('pointerdown', (e) => {
    el.setPointerCapture(e.pointerId);
    fromEvent(e);
  });
  el.addEventListener('pointermove', (e) => {
    if (el.hasPointerCapture(e.pointerId)) fromEvent(e);
  });
  el.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      pos = Math.max(0, Math.min(100, pos + (e.key === 'ArrowLeft' ? -5 : 5)));
      apply();
    }
  });
  return el;
}

/** Small "working" pill that can be shown over a preview. */
export function busyPill(text = 'Updating…'): HTMLElement {
  const el = h('div', { class: 'ia-busy' }, h('span', { class: 'spinner', style: 'width:12px;height:12px' }), text);
  el.hidden = true;
  return el;
}

/** Label + control row used in custom panels (keeps kit look). */
export function fieldRow(label: string | Child, control: Child, hint?: string): HTMLElement {
  return h(
    'div',
    { class: 'tk-field' },
    h('span', { class: 'tk-label' }, label as any),
    control,
    hint ? h('span', { class: 'tk-hint' }, hint) : null,
  );
}

export function clearEl(el: Element) {
  setChildren(el);
}

/** Let a drop zone take whole folders too: every image inside is handed over. */
export function allowFolders(drop: HTMLElement, onFiles: (files: File[]) => void) {
  drop.addEventListener(
    'drop',
    async (e) => {
      const dt = e.dataTransfer;
      if (!dt || ![...dt.items].some((i) => i.webkitGetAsEntry?.()?.isDirectory)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      drop.classList.remove('dragover');
      const files = (await filesFromDataTransfer(dt)).map((x) => x.file).filter((f) => matchesAccept(f, IMAGE_ACCEPT));
      if (files.length) onFiles(files);
      else toast('No images found in that folder', 'error');
    },
    true,
  );
}
