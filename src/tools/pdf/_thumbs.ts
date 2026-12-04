/**
 * Page thumbnail grid used by organize / delete / reorder / rotate / extract tools.
 * - lazy rendering with pdf.js (only visible thumbnails, 2 at a time)
 * - click / Shift+click / keyboard selection
 * - drag to reorder (mouse, pen and touch with long-press); dragging a selected page moves the whole selection
 * - optional per-page actions: rotate, delete, duplicate
 */
import { h, icon, setChildren } from '../../lib/ui';
import type { PdfSource } from './_doc';
import { injectCss } from './_ui';

export interface PageRef {
  key: string;
  /** null for an inserted blank page. */
  src: PdfSource | null;
  index: number;
  /** Extra rotation applied by the user (0, 90, 180, 270). */
  rotation: number;
  blank?: { width: number; height: number };
  /** Free slot for tools (e.g. marked for deletion). */
  mark?: string;
}

let keySeq = 0;
export const newKey = () => `p${++keySeq}`;

export function pagesOf(src: PdfSource): PageRef[] {
  return Array.from({ length: src.pageCount }, (_, i) => ({ key: newKey(), src, index: i, rotation: 0 }));
}

export type GridAction = 'rotate' | 'delete' | 'duplicate' | 'mark';

export interface GridOptions {
  pages: PageRef[];
  selectable?: boolean;
  reorder?: boolean;
  actions?: GridAction[];
  /** Thumbnail size in CSS px (default 132). */
  size?: number;
  caption?: (p: PageRef, pos: number) => string;
  /** Called after any change of order, rotation, deletion or marks. */
  onChange?: () => void;
  onSelect?: () => void;
  /** Toggle mark on click instead of selecting (used by "delete pages"). */
  clickMarks?: string;
  markLabel?: string;
  /** Custom click handler (replaces selection). */
  onClickPage?: (p: PageRef, pos: number) => void;
  /** Customise a thumbnail after each render. */
  decorate?: (p: PageRef, el: HTMLElement, pos: number) => void;
}

export interface PageGrid {
  el: HTMLElement;
  readonly pages: PageRef[];
  selected: Set<string>;
  setPages(p: PageRef[]): void;
  render(): void;
  selectedPages(): PageRef[];
  setSelected(keys: Iterable<string>): void;
  rotate(keys: Iterable<string>, deg: number): void;
  remove(keys: Iterable<string>): void;
  setSize(px: number): void;
}

const CSS = `
.pdfx-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(var(--tw,132px),1fr));gap:14px;user-select:none;-webkit-user-select:none}
.pdfx-thumb{position:relative;border:1px solid var(--border);border-radius:12px;background:var(--surface);padding:6px 6px 4px;cursor:pointer;outline:none;transition:border-color .15s,box-shadow .15s,opacity .15s;min-width:0}
.pdfx-thumb:hover{border-color:var(--border-strong)}
.pdfx-thumb:focus-visible{box-shadow:var(--ring)}
.pdfx-thumb.sel{border-color:var(--accent);box-shadow:var(--ring);background:var(--accent-soft)}
.pdfx-thumb .pdfx-ti{aspect-ratio:1;border-radius:8px;background:var(--surface-2);display:grid;place-items:center;overflow:hidden;position:relative}
.pdfx-thumb .pdfx-ti img{width:100%;height:100%;object-fit:contain;transition:transform .2s;pointer-events:none;filter:drop-shadow(0 1px 3px rgba(0,0,0,.18))}
.pdfx-thumb .pdfx-ti .pdfx-blank{background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.18);transition:transform .2s}
.pdfx-thumb .pdfx-cap{display:flex;justify-content:space-between;gap:6px;font-size:.74rem;color:var(--text-2);padding:5px 2px 1px;white-space:nowrap;overflow:hidden}
.pdfx-thumb .pdfx-cap span:last-child{color:var(--text-3);overflow:hidden;text-overflow:ellipsis}
.pdfx-thumb .pdfx-check{position:absolute;top:10px;left:10px;width:22px;height:22px;border-radius:50%;display:none;place-items:center;background:var(--accent);color:var(--accent-ink);font-size:13px;z-index:2}
.pdfx-thumb.sel .pdfx-check{display:grid}
.pdfx-thumb .pdfx-acts{position:absolute;top:10px;right:10px;display:flex;gap:4px;opacity:0;transition:opacity .15s;z-index:2}
.pdfx-thumb:hover .pdfx-acts,.pdfx-thumb:focus-within .pdfx-acts{opacity:1}
@media (hover:none){.pdfx-thumb .pdfx-acts{opacity:1}}
.pdfx-acts button{width:26px;height:26px;border-radius:7px;border:0;display:grid;place-items:center;background:rgba(20,20,30,.72);color:#fff;cursor:pointer;font-size:13px;padding:0}
.pdfx-acts button:hover{background:rgba(20,20,30,.92)}
.pdfx-acts button.danger:hover{background:#dc2626}
.pdfx-thumb.marked .pdfx-ti img,.pdfx-thumb.marked .pdfx-blank{opacity:.28}
.pdfx-thumb.marked .pdfx-ti::after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(135deg,transparent 0 10px,color-mix(in srgb,var(--danger) 14%,transparent) 10px 20px)}
.pdfx-thumb .pdfx-markbadge{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);background:var(--danger);color:#fff;font-size:.7rem;font-weight:700;padding:3px 8px;border-radius:6px;display:none;z-index:2}
.pdfx-thumb.marked .pdfx-markbadge{display:block}
.pdfx-thumb.dragging{opacity:.35}
.pdfx-thumb.drop-before::before,.pdfx-thumb.drop-after::after{content:'';position:absolute;top:4px;bottom:4px;width:4px;border-radius:2px;background:var(--accent);z-index:3}
.pdfx-thumb.drop-before::before{left:-10px}
.pdfx-thumb.drop-after::after{right:-10px}
.pdfx-ghost{position:fixed;z-index:400;pointer-events:none;opacity:.9;transform:rotate(3deg);box-shadow:var(--shadow-lg);border-radius:12px}
.pdfx-ghost .pdfx-count{position:absolute;top:-8px;right:-8px;background:var(--accent);color:var(--accent-ink);border-radius:99px;font-size:.75rem;font-weight:700;padding:2px 8px}
.pdfx-spin{width:22px;height:22px;border-radius:50%;border:2px solid var(--border-strong);border-top-color:var(--accent);animation:pdfx-spin .8s linear infinite}
@keyframes pdfx-spin{to{transform:rotate(360deg)}}
`;

// ---------------------------------------------------------------------------
// Thumbnail rendering cache + queue
// ---------------------------------------------------------------------------
const cache = new Map<string, Promise<string>>();
const queue: (() => Promise<void>)[] = [];
let running = 0;
function pump() {
  while (running < 2 && queue.length) {
    const job = queue.shift()!;
    running++;
    job().finally(() => {
      running--;
      pump();
    });
  }
}

/** Blob URL of a page thumbnail (rendered once per source/page/size). */
export function thumbUrl(src: PdfSource, index: number, px = 260): Promise<string> {
  const k = `${src.id}:${index}:${px}`;
  let p = cache.get(k);
  if (!p) {
    p = new Promise<string>((resolve, reject) => {
      queue.push(async () => {
        try {
          const c = await src.render(index, { fit: { w: px, h: px }, annotations: true });
          const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.82));
          c.width = c.height = 0;
          resolve(blob ? URL.createObjectURL(blob) : '');
        } catch (e) {
          reject(e);
        }
      });
      pump();
    });
    p.catch(() => cache.delete(k));
    cache.set(k, p);
  }
  return p;
}

/** Element showing one page thumbnail (lazy). */
export function thumbImage(p: PageRef, px = 260): HTMLElement {
  const box = h('div', { class: 'pdfx-ti' });
  applyThumb(box, p, px);
  return box;
}

const io =
  typeof IntersectionObserver !== 'undefined'
    ? new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (!e.isIntersecting) continue;
            io!.unobserve(e.target);
            (e.target as any).__load?.();
          }
        },
        { rootMargin: '300px' },
      )
    : null;

function applyThumb(box: HTMLElement, p: PageRef, px: number) {
  const rot = ((p.rotation % 360) + 360) % 360;
  box.dataset.rot = String(rot);
  if (!p.src) {
    const b = p.blank ?? { width: 595, height: 842 };
    const ratio = b.width / b.height;
    const blank = h('div', {
      class: 'pdfx-blank',
      style: { width: ratio >= 1 ? '86%' : `${86 * ratio}%`, aspectRatio: `${b.width} / ${b.height}`, transform: `rotate(${rot}deg)` },
    });
    setChildren(box, blank);
    return;
  }
  const existing = box.querySelector('img');
  if (existing && box.dataset.k === `${p.src.id}:${p.index}`) {
    existing.style.transform = `rotate(${rot}deg)`;
    return;
  }
  box.dataset.k = `${p.src.id}:${p.index}`;
  setChildren(box, h('div', { class: 'pdfx-spin' }));
  const src = p.src;
  const load = () =>
    thumbUrl(src, p.index, px).then(
      (url) => {
        if (box.dataset.k !== `${src.id}:${p.index}`) return;
        const img = h('img', { src: url, alt: `Page ${p.index + 1}`, draggable: 'false' });
        img.style.transform = `rotate(${box.dataset.rot ?? 0}deg)`;
        setChildren(box, img);
      },
      () => setChildren(box, h('span', { class: 'tk-hint' }, 'Preview failed')),
    );
  if (io) {
    (box as any).__load = load;
    io.observe(box);
  } else load();
}

// ---------------------------------------------------------------------------
// Grid
// ---------------------------------------------------------------------------
export function pageGrid(o: GridOptions): PageGrid {
  injectCss('pdfx-grid-css', CSS);
  let pages = [...o.pages];
  const selected = new Set<string>();
  const el = h('div', { class: 'pdfx-grid', role: 'listbox', 'aria-multiselectable': o.selectable ? 'true' : undefined, 'aria-label': 'Pages' });
  let size = o.size ?? 132;
  el.style.setProperty('--tw', `${size}px`);
  const nodes = new Map<string, HTMLElement>();
  let anchor: string | null = null;

  const changed = () => {
    render();
    o.onChange?.();
  };
  const selChanged = () => {
    syncSelection();
    o.onSelect?.();
  };

  function caption(p: PageRef, pos: number) {
    return o.caption ? o.caption(p, pos) : p.src ? `p. ${p.index + 1}${pages.some((q) => q.src !== p.src && q.src) ? ` · ${p.src.name}` : ''}` : 'Blank';
  }

  function makeNode(p: PageRef): HTMLElement {
    const acts = h('div', { class: 'pdfx-acts' });
    const add = (ic: string, title: string, fn: () => void, cls = '') =>
      acts.append(
        h(
          'button',
          {
            type: 'button',
            title,
            'aria-label': title,
            class: cls,
            tabIndex: -1,
            onPointerdown: (e: Event) => e.stopPropagation(),
            onClick: (e: Event) => {
              e.stopPropagation();
              fn();
            },
          },
          icon(ic),
        ),
      );
    if (o.actions?.includes('rotate')) {
      add('rotate-ccw', 'Rotate left', () => rotate([p.key], -90));
      add('rotate-cw', 'Rotate right', () => rotate([p.key], 90));
    }
    if (o.actions?.includes('duplicate')) add('copy', 'Duplicate page', () => duplicate([p.key]));
    if (o.actions?.includes('mark')) add('trash', 'Mark for removal', () => toggleMark(p.key), 'danger');
    if (o.actions?.includes('delete')) add('trash', 'Delete page', () => remove([p.key]), 'danger');
    const node = h(
      'div',
      { class: 'pdfx-thumb', role: 'option', tabindex: 0, dataset: { key: p.key } },
      h('div', { class: 'pdfx-check' }, icon('check')),
      acts,
      thumbImage(p),
      h('div', { class: 'pdfx-markbadge' }, o.markLabel ?? 'Removed'),
      h('div', { class: 'pdfx-cap' }, h('span'), h('span')),
    );
    node.addEventListener('pointerdown', (e) => onPointerDown(e, p.key, node));
    node.addEventListener('keydown', (e) => onKey(e, p.key));
    return node;
  }

  function render() {
    const keep = new Set(pages.map((p) => p.key));
    for (const [k, n] of nodes) if (!keep.has(k)) (n.remove(), nodes.delete(k));
    for (const k of [...selected]) if (!keep.has(k)) selected.delete(k);
    pages.forEach((p, i) => {
      let n = nodes.get(p.key);
      if (!n) {
        n = makeNode(p);
        nodes.set(p.key, n);
      } else applyThumb(n.querySelector('.pdfx-ti') as HTMLElement, p, 260);
      if (el.children[i] !== n) el.insertBefore(n, el.children[i] ?? null);
      const cap = n.querySelector('.pdfx-cap')!;
      (cap.children[0] as HTMLElement).textContent = String(i + 1);
      (cap.children[1] as HTMLElement).textContent = caption(p, i);
      n.classList.toggle('marked', !!p.mark);
      n.setAttribute('aria-label', `Page ${i + 1}${p.mark ? ', marked' : ''}`);
      o.decorate?.(p, n, i);
    });
    syncSelection();
  }

  function syncSelection() {
    for (const [k, n] of nodes) {
      const s = selected.has(k);
      n.classList.toggle('sel', s);
      n.setAttribute('aria-selected', String(s));
    }
  }

  function rotate(keys: Iterable<string>, deg: number) {
    const ks = new Set(keys);
    for (const p of pages) if (ks.has(p.key)) p.rotation = (((p.rotation + deg) % 360) + 360) % 360;
    changed();
  }
  function remove(keys: Iterable<string>) {
    const ks = new Set(keys);
    pages = pages.filter((p) => !ks.has(p.key));
    changed();
  }
  function duplicate(keys: Iterable<string>) {
    const ks = new Set(keys);
    const out: PageRef[] = [];
    for (const p of pages) {
      out.push(p);
      if (ks.has(p.key)) out.push({ ...p, key: newKey() });
    }
    pages = out;
    changed();
  }
  function toggleMark(key: string, label = o.clickMarks ?? 'delete') {
    const p = pages.find((x) => x.key === key);
    if (!p) return;
    p.mark = p.mark ? undefined : label;
    changed();
  }

  function clickSelect(key: string, shift: boolean) {
    if (o.onClickPage) {
      const i = pages.findIndex((p) => p.key === key);
      if (i >= 0) o.onClickPage(pages[i], i);
      return;
    }
    if (o.clickMarks) return toggleMark(key);
    if (!o.selectable) return;
    if (shift && anchor) {
      const a = pages.findIndex((p) => p.key === anchor);
      const b = pages.findIndex((p) => p.key === key);
      const [s, t] = a < b ? [a, b] : [b, a];
      for (let i = s; i <= t; i++) selected.add(pages[i].key);
    } else {
      if (selected.has(key)) selected.delete(key);
      else selected.add(key);
      anchor = key;
    }
    selChanged();
  }

  function onKey(e: KeyboardEvent, key: string) {
    const i = pages.findIndex((p) => p.key === key);
    const focusAt = (j: number) => nodes.get(pages[Math.max(0, Math.min(pages.length - 1, j))]?.key)?.focus();
    const cols = Math.max(1, Math.round(el.clientWidth / (size + 14)));
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      clickSelect(key, e.shiftKey);
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowDown' ? cols : -cols;
      if ((e.ctrlKey || e.metaKey || e.altKey) && o.reorder) {
        const j = Math.max(0, Math.min(pages.length - 1, i + d));
        const [p] = pages.splice(i, 1);
        pages.splice(j, 0, p);
        changed();
        nodes.get(key)?.focus();
      } else focusAt(i + d);
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && (o.actions?.includes('delete') || o.actions?.includes('mark'))) {
      e.preventDefault();
      if (o.actions?.includes('delete')) {
        remove(selected.size && selected.has(key) ? [...selected] : [key]);
        focusAt(i);
      } else toggleMark(key);
    } else if ((e.key === 'r' || e.key === 'R') && o.actions?.includes('rotate')) {
      rotate(selected.size && selected.has(key) ? [...selected] : [key], e.shiftKey ? -90 : 90);
      nodes.get(key)?.focus();
    }
  }

  // ---- pointer drag & click ------------------------------------------------
  function onPointerDown(e: PointerEvent, key: string, node: HTMLElement) {
    if (e.button !== 0) return;
    const startX = e.clientX;
    const startY = e.clientY;
    let dragging = false;
    let ghost: HTMLElement | null = null;
    let dropTarget: { key: string; after: boolean } | null = null;
    let longPress: ReturnType<typeof setTimeout> | undefined;
    let touchReady = e.pointerType !== 'touch';
    let scrollTimer: ReturnType<typeof setInterval> | undefined;
    let lastY = e.clientY;
    if (!touchReady && o.reorder)
      longPress = setTimeout(() => {
        touchReady = true;
        startDrag(lastX, lastY);
      }, 350);
    let lastX = e.clientX;

    const movingKeys = () => (selected.has(key) && selected.size > 1 ? pages.filter((p) => selected.has(p.key)).map((p) => p.key) : [key]);

    function startDrag(x: number, y: number) {
      if (!o.reorder || dragging) return;
      dragging = true;
      const keys = movingKeys();
      for (const k of keys) nodes.get(k)?.classList.add('dragging');
      const r = node.getBoundingClientRect();
      ghost = node.cloneNode(true) as HTMLElement;
      ghost.classList.remove('dragging', 'sel');
      ghost.classList.add('pdfx-ghost');
      ghost.style.width = `${r.width}px`;
      if (keys.length > 1) ghost.append(h('span', { class: 'pdfx-count' }, String(keys.length)));
      document.body.append(ghost);
      moveGhost(x, y);
      scrollTimer = setInterval(() => {
        const edge = 60;
        if (lastY < edge) window.scrollBy(0, -12);
        else if (lastY > window.innerHeight - edge) window.scrollBy(0, 12);
      }, 16);
    }
    function moveGhost(x: number, y: number) {
      if (!ghost) return;
      ghost.style.left = `${x - ghost.offsetWidth / 2}px`;
      ghost.style.top = `${y - 30}px`;
      const under = document.elementFromPoint(x, y)?.closest('.pdfx-thumb') as HTMLElement | null;
      for (const n of nodes.values()) n.classList.remove('drop-before', 'drop-after');
      dropTarget = null;
      if (under && el.contains(under) && under.dataset.key) {
        const r = under.getBoundingClientRect();
        const after = x > r.left + r.width / 2;
        under.classList.add(after ? 'drop-after' : 'drop-before');
        dropTarget = { key: under.dataset.key, after };
      }
    }
    const onMove = (ev: PointerEvent) => {
      lastX = ev.clientX;
      lastY = ev.clientY;
      const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
      if (!dragging) {
        if (dist > 8) {
          clearTimeout(longPress);
          if (touchReady) startDrag(ev.clientX, ev.clientY);
          else cleanup(false);
        }
        return;
      }
      ev.preventDefault();
      moveGhost(ev.clientX, ev.clientY);
    };
    const onTouchMove = (ev: TouchEvent) => {
      if (dragging) ev.preventDefault();
    };
    const onUp = (ev: PointerEvent) => cleanup(ev.type === 'pointerup', ev.shiftKey);
    function cleanup(commit: boolean, shift = false) {
      clearTimeout(longPress);
      clearInterval(scrollTimer);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('touchmove', onTouchMove);
      ghost?.remove();
      for (const n of nodes.values()) n.classList.remove('drop-before', 'drop-after', 'dragging');
      if (!commit) return;
      if (!dragging) {
        node.focus({ preventScroll: true });
        clickSelect(key, shift);
        return;
      }
      if (!dropTarget) return;
      const keys = movingKeys();
      if (keys.includes(dropTarget.key) && keys.length === 1) return;
      const moving = pages.filter((p) => keys.includes(p.key));
      const rest = pages.filter((p) => !keys.includes(p.key));
      let at = rest.findIndex((p) => p.key === dropTarget!.key);
      if (at < 0) {
        // dropped on one of the moving pages: keep position
        return;
      }
      if (dropTarget.after) at++;
      rest.splice(at, 0, ...moving);
      pages = rest;
      changed();
    }
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('touchmove', onTouchMove, { passive: false });
  }

  render();

  return {
    el,
    get pages() {
      return pages;
    },
    selected,
    setPages(p: PageRef[]) {
      pages = [...p];
      render();
    },
    render,
    selectedPages: () => pages.filter((p) => selected.has(p.key)),
    setSelected(keys) {
      selected.clear();
      for (const k of keys) selected.add(k);
      selChanged();
    },
    rotate,
    remove,
    setSize(px: number) {
      size = px;
      el.style.setProperty('--tw', `${px}px`);
    },
  };
}

/** Selection toolbar: All / None / Invert / Odd / Even. */
export function selectionBar(grid: PageGrid): HTMLElement {
  const b = (label: string, fn: () => void) =>
    h('button', { type: 'button', class: 'tk-btn sm ghost', onClick: fn }, label);
  return h(
    'div',
    { class: 'tk-row', style: 'gap:4px' },
    h('span', { class: 'tk-hint', style: 'margin-right:4px' }, 'Select:'),
    b('All', () => grid.setSelected(grid.pages.map((p) => p.key))),
    b('None', () => grid.setSelected([])),
    b('Invert', () => grid.setSelected(grid.pages.filter((p) => !grid.selected.has(p.key)).map((p) => p.key))),
    b('Odd', () => grid.setSelected(grid.pages.filter((_, i) => i % 2 === 0).map((p) => p.key))),
    b('Even', () => grid.setSelected(grid.pages.filter((_, i) => i % 2 === 1).map((p) => p.key))),
  );
}

/** Zoom slider for thumbnail size. */
export function zoomControl(grid: PageGrid, initial = 132): HTMLElement {
  const r = h('input', { type: 'range', class: 'tk-range', min: 90, max: 260, step: 10, 'aria-label': 'Thumbnail size', style: 'width:110px;height:30px' });
  r.value = String(initial);
  r.addEventListener('input', () => grid.setSize(Number(r.value)));
  return h('div', { class: 'tk-row', style: 'gap:6px' }, icon('zoom-out'), r, icon('zoom-in'));
}
