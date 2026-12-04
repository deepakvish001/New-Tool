/** Virtualised list: renders only the visible rows, so 100,000+ items stay fast. */
import { h } from '../../lib/ui';

const MAX_PX = 8_000_000;

export interface VirtualList<T> {
  el: HTMLElement;
  setItems(items: T[]): void;
  refresh(): void;
  scrollToIndex(i: number): void;
  readonly items: T[];
}

export function virtualList<T>(o: { rowHeight: number; height?: string; /** Grow with the content up to this many px. */ fit?: number; render: (item: T, index: number) => HTMLElement; empty?: string; signal?: AbortSignal }): VirtualList<T> {
  let items: T[] = [];
  const scroller = h('div', { style: `height:${o.height ?? 'min(60vh,560px)'};overflow:auto;position:relative;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface)` });
  const inner = h('div', { style: 'position:relative' });
  const view = h('div', { style: 'position:sticky;top:0;overflow:hidden' });
  inner.append(view);
  scroller.append(inner);
  const rh = o.rowHeight;
  const total = () => items.length * rh;
  const scrollH = () => Math.min(total(), MAX_PX);
  const visible = () => Math.max(1, Math.ceil(scroller.clientHeight / rh) + 1);
  function first(): number {
    if (total() <= MAX_PX) return Math.floor(scroller.scrollTop / rh);
    const maxTop = Math.max(1, scrollH() - scroller.clientHeight);
    return Math.round((scroller.scrollTop / maxTop) * Math.max(0, items.length - visible() + 1));
  }
  let raf = 0;
  function refresh() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(draw);
  }
  function draw() {
    if (o.fit) scroller.style.height = `${Math.max(rh * 2, Math.min(o.fit, items.length * rh + 2))}px`;
    inner.style.height = `${Math.max(scrollH(), 1)}px`;
    view.style.height = `${scroller.clientHeight}px`;
    if (!items.length) {
      view.replaceChildren(h('div', { class: 'tk-hint', style: 'padding:14px' }, o.empty ?? 'Nothing to show'));
      return;
    }
    const f = Math.max(0, Math.min(first(), items.length - 1));
    const offset = total() <= MAX_PX ? -(scroller.scrollTop - f * rh) : 0;
    const rows: HTMLElement[] = [];
    for (let i = f; i < Math.min(items.length, f + visible()); i++) {
      const r = o.render(items[i], i);
      r.style.height = `${rh}px`;
      rows.push(r);
    }
    view.replaceChildren(...rows);
    view.style.transform = `translateY(${offset}px)`;
  }
  scroller.addEventListener('scroll', refresh, { passive: true });
  const ro = new ResizeObserver(refresh);
  ro.observe(scroller);
  o.signal?.addEventListener('abort', () => ro.disconnect());
  return {
    el: scroller,
    get items() {
      return items;
    },
    setItems(list: T[]) {
      items = list;
      refresh();
    },
    refresh,
    scrollToIndex(i: number) {
      if (total() <= MAX_PX) scroller.scrollTop = i * rh;
      else scroller.scrollTop = (i / Math.max(1, items.length - visible())) * Math.max(1, scrollH() - scroller.clientHeight);
      refresh();
    },
  };
}
