/**
 * Virtualized data grid: renders only the visible rows and columns, so it stays fast
 * with hundreds of thousands of rows. Data can be synchronous (getCell) or fetched in
 * blocks asynchronously (fetchRows), e.g. from a Web Worker.
 */
import { h } from '../../lib/ui';
import { injectCss } from './_kit';

injectCss(
  'dt-grid',
  `
.dt-grid{position:relative;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface);overflow:hidden;font-size:.84rem;font-variant-numeric:tabular-nums}
.dt-grid-scroll{overflow:auto;position:relative;outline:none}
.dt-grid-sizer{position:relative}
.dt-grid-head{position:sticky;top:0;z-index:3;display:flex;background:var(--surface-2);border-bottom:1px solid var(--border)}
.dt-grid-rows{position:absolute;left:0;top:0}
.dt-grid-row{display:flex;border-bottom:1px solid color-mix(in srgb,var(--border) 70%,transparent)}
.dt-grid-row:nth-child(even) .dt-gc{background:color-mix(in srgb,var(--surface-2) 55%,var(--surface))}
.dt-grid-row:hover .dt-gc{background:color-mix(in srgb,var(--accent-soft) 60%,var(--surface))}
.dt-gc{flex:0 0 auto;padding:0 10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border-right:1px solid color-mix(in srgb,var(--border) 60%,transparent);background:var(--surface);color:var(--text);box-sizing:border-box}
.dt-gc.num{text-align:right}
.dt-gc.empty{color:var(--text-3)}
.dt-gc.sel{outline:2px solid var(--accent);outline-offset:-2px}
.dt-gc.loading{color:var(--text-3)}
.dt-gh{position:relative;flex:0 0 auto;padding:0 22px 0 10px;font-weight:650;color:var(--text-2);font-size:.78rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border-right:1px solid var(--border);box-sizing:border-box;cursor:pointer;-webkit-user-select:none;user-select:none;background:var(--surface-2)}
.dt-gh:hover{color:var(--text)}
.dt-gh .dt-gh-type{display:block;font-size:.66rem;font-weight:600;color:var(--text-3);text-transform:uppercase;letter-spacing:.04em;line-height:1}
.dt-gh .dt-gh-sort{position:absolute;right:6px;top:50%;transform:translateY(-50%);color:var(--accent);font-size:.8rem}
.dt-gh .dt-gh-rs{position:absolute;right:-3px;top:0;bottom:0;width:7px;cursor:col-resize;z-index:2}
.dt-gh .dt-gh-rs:hover{background:color-mix(in srgb,var(--accent) 40%,transparent)}
.dt-rn{position:sticky;left:0;z-index:2;flex:0 0 auto;text-align:right;padding:0 8px;color:var(--text-3);font-size:.74rem;background:var(--surface-2) !important;border-right:1px solid var(--border);box-sizing:border-box;white-space:nowrap;overflow:hidden}
.dt-grid-head .dt-rn{z-index:4}
.dt-grid-empty{position:absolute;inset:40px 0 auto;text-align:center;color:var(--text-3);font-size:.9rem;pointer-events:none}
`,
);

export interface GridColumn {
  name: string;
  width?: number;
  /** Right-align (numbers). */
  num?: boolean;
  /** Small label under the header name (e.g. type). */
  sub?: string;
}

export interface GridSource {
  rowCount: number;
  columns: GridColumn[];
  getCell?: (row: number, col: number) => string;
  fetchRows?: (start: number, end: number) => Promise<string[][]>;
  /** Display row numbers (default: index+1). */
  rowLabel?: (row: number) => string;
}

export interface GridOptions {
  height?: number | string;
  rowHeight?: number;
  onHeaderClick?: (col: number, e: MouseEvent) => void;
  onCellClick?: (row: number, col: number, value: string) => void;
  emptyText?: string;
}

export type Grid = HTMLElement & {
  setSource(src: GridSource, keepScroll?: boolean): void;
  setSort(col: number | null, dir?: 'asc' | 'desc'): void;
  refresh(): void;
  invalidate(): void;
  scrollToRow(row: number): void;
  widths: number[];
};

const BLOCK = 200;
const MAX_PX = 15_000_000;

export function measureWidths(cols: GridColumn[], sample: (string | undefined)[][]): number[] {
  return cols.map((c, j) => {
    let max = Math.max(c.name.length + 3, (c.sub?.length ?? 0) * 0.8);
    for (const r of sample) {
      const v = r[j];
      if (v && v.length > max) max = v.length;
    }
    return Math.round(Math.min(340, Math.max(64, max * 8 + 24)));
  });
}

export function virtualGrid(o: GridOptions = {}): Grid {
  const rowH = o.rowHeight ?? 30;
  const headH = 38;
  const el = h('div', { class: 'dt-grid' }) as unknown as Grid;
  const scroller = h('div', { class: 'dt-grid-scroll', tabindex: 0 });
  scroller.style.height = typeof o.height === 'number' ? `${o.height}px` : (o.height ?? '520px');
  const sizer = h('div', { class: 'dt-grid-sizer' });
  const head = h('div', { class: 'dt-grid-head', style: { height: headH + 'px' } });
  const rowsBox = h('div', { class: 'dt-grid-rows' });
  const empty = h('div', { class: 'dt-grid-empty' }, o.emptyText ?? 'No rows');
  sizer.append(head, rowsBox);
  scroller.append(sizer);
  el.append(scroller, empty);

  let src: GridSource = { rowCount: 0, columns: [] };
  let widths: number[] = [];
  let offsets: number[] = [0];
  let rnW = 48;
  let sort: { col: number; dir: 'asc' | 'desc' } | null = null;
  let cache = new Map<number, string[][]>();
  let pending = new Set<number>();
  let version = 0;
  let sel: { row: number; col: number } | null = null;
  let raf = 0;

  function layout() {
    offsets = [0];
    for (const w of widths) offsets.push(offsets[offsets.length - 1] + w);
    const digits = String(Math.max(1, src.rowCount)).length;
    rnW = Math.max(40, digits * 7.5 + 18);
    const total = rnW + offsets[offsets.length - 1];
    const realH = src.rowCount * rowH;
    sizer.style.width = total + 'px';
    sizer.style.height = headH + Math.min(realH, MAX_PX) + 'px';
    head.style.width = total + 'px';
    empty.hidden = src.rowCount > 0 || src.columns.length === 0;
  }

  function renderHead() {
    head.replaceChildren(h('div', { class: 'dt-rn', style: { width: rnW + 'px', lineHeight: headH + 'px' } }, '#'));
    src.columns.forEach((c, j) => {
      const cell = h(
        'div',
        { class: 'dt-gh', style: { width: widths[j] + 'px', paddingTop: c.sub ? '5px' : '0', lineHeight: c.sub ? '18px' : headH + 'px' }, title: c.name + (c.sub ? ` (${c.sub})` : '') },
        c.name || `Column ${j + 1}`,
        c.sub ? h('span', { class: 'dt-gh-type' }, c.sub) : null,
        sort && sort.col === j ? h('span', { class: 'dt-gh-sort' }, sort.dir === 'asc' ? '▲' : '▼') : null,
      );
      const rs = h('div', { class: 'dt-gh-rs', title: 'Drag to resize' });
      rs.addEventListener('mousedown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const x0 = e.clientX;
        const w0 = widths[j];
        const move = (ev: MouseEvent) => {
          widths[j] = Math.max(40, w0 + ev.clientX - x0);
          layout();
          renderHead();
          schedule();
        };
        const up = () => {
          removeEventListener('mousemove', move);
          removeEventListener('mouseup', up);
        };
        addEventListener('mousemove', move);
        addEventListener('mouseup', up);
      });
      rs.addEventListener('click', (e) => e.stopPropagation());
      cell.append(rs);
      if (o.onHeaderClick) cell.addEventListener('click', (e) => o.onHeaderClick!(j, e));
      head.append(cell);
    });
  }

  function getRowData(r: number): string[] | null {
    if (src.getCell) return null;
    const b = Math.floor(r / BLOCK);
    const block = cache.get(b);
    if (!block) {
      request(b);
      return undefined as any;
    }
    return block[r - b * BLOCK] ?? [];
  }

  function request(b: number) {
    if (!src.fetchRows || pending.has(b)) return;
    pending.add(b);
    const v = version;
    const start = b * BLOCK;
    const end = Math.min(src.rowCount, start + BLOCK);
    src
      .fetchRows(start, end)
      .then((rows) => {
        if (v !== version) return;
        pending.delete(b);
        cache.set(b, rows);
        if (cache.size > 300) cache.delete(cache.keys().next().value!);
        schedule();
      })
      .catch(() => pending.delete(b));
  }

  function render() {
    raf = 0;
    const n = src.rowCount;
    const viewH = scroller.clientHeight - headH;
    const realH = n * rowH;
    const virtH = Math.min(realH, MAX_PX);
    const st = scroller.scrollTop;
    const k = virtH > viewH && realH > virtH ? (realH - viewH) / (virtH - viewH) : 1;
    const realTop = st * k;
    let first = Math.floor(realTop / rowH);
    const within = realTop - first * rowH;
    const count = Math.ceil((viewH + within) / rowH) + 1;
    first = Math.max(0, first);
    const last = Math.min(n, first + count);
    rowsBox.style.transform = `translateY(${headH + st - within}px)`;
    // visible columns
    const sl = scroller.scrollLeft;
    const vw = scroller.clientWidth - rnW;
    let c0 = 0;
    while (c0 < widths.length - 1 && offsets[c0 + 1] < sl) c0++;
    let c1 = c0;
    while (c1 < widths.length && offsets[c1] < sl + vw + 40) c1++;
    const frag = document.createDocumentFragment();
    for (let r = first; r < last; r++) {
      const row = h('div', { class: 'dt-grid-row', style: { height: rowH + 'px', lineHeight: rowH - 1 + 'px', width: rnW + offsets[offsets.length - 1] + 'px' } });
      row.append(h('div', { class: 'dt-rn', style: { width: rnW + 'px' } }, src.rowLabel ? src.rowLabel(r) : String(r + 1)));
      if (c0 > 0) row.append(h('div', { style: { flex: `0 0 ${offsets[c0]}px` } }));
      const data = src.getCell ? null : getRowData(r);
      for (let c = c0; c < c1; c++) {
        let v: string;
        let loading = false;
        if (src.getCell) v = src.getCell(r, c) ?? '';
        else if (data === undefined) {
          v = '…';
          loading = true;
        } else v = data?.[c] ?? '';
        const cell = document.createElement('div');
        let cls = 'dt-gc';
        if (src.columns[c]?.num) cls += ' num';
        if (loading) cls += ' loading';
        if (sel && sel.row === r && sel.col === c) cls += ' sel';
        cell.className = cls;
        cell.style.width = widths[c] + 'px';
        cell.dataset.r = String(r);
        cell.dataset.c = String(c);
        cell.textContent = v.length > 500 ? v.slice(0, 500) + '…' : v;
        if (v.length > 30) cell.title = v.length > 2000 ? v.slice(0, 2000) + '…' : v;
        row.append(cell);
      }
      frag.append(row);
    }
    rowsBox.replaceChildren(frag);
  }

  function schedule() {
    if (!raf) raf = requestAnimationFrame(render);
  }

  scroller.addEventListener('scroll', schedule, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(() => schedule()).observe(scroller);
  rowsBox.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest('.dt-gc') as HTMLElement | null;
    if (!t) return;
    const r = Number(t.dataset.r);
    const c = Number(t.dataset.c);
    sel = { row: r, col: c };
    const v = src.getCell ? src.getCell(r, c) : (cache.get(Math.floor(r / BLOCK))?.[r % BLOCK]?.[c] ?? '');
    o.onCellClick?.(r, c, v ?? '');
    schedule();
  });
  scroller.addEventListener('keydown', async (e) => {
    if (!sel) return;
    const k = e.key;
    if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'c') {
      const v = src.getCell ? src.getCell(sel.row, sel.col) : (cache.get(Math.floor(sel.row / BLOCK))?.[sel.row % BLOCK]?.[sel.col] ?? '');
      try {
        await navigator.clipboard.writeText(v ?? '');
      } catch {
        /* ignore */
      }
      return;
    }
    const mv: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    if (!mv[k]) return;
    e.preventDefault();
    sel = { row: Math.max(0, Math.min(src.rowCount - 1, sel.row + mv[k][0])), col: Math.max(0, Math.min(src.columns.length - 1, sel.col + mv[k][1])) };
    const v = src.getCell ? src.getCell(sel.row, sel.col) : (cache.get(Math.floor(sel.row / BLOCK))?.[sel.row % BLOCK]?.[sel.col] ?? '');
    o.onCellClick?.(sel.row, sel.col, v ?? '');
    el.scrollToRow(sel.row);
    const left = offsets[sel.col];
    const right = offsets[sel.col + 1];
    const vw = scroller.clientWidth - rnW;
    if (left < scroller.scrollLeft) scroller.scrollLeft = left;
    else if (right > scroller.scrollLeft + vw) scroller.scrollLeft = right - vw;
    schedule();
  });

  el.setSource = (s, keepScroll = false) => {
    const sameCols = s.columns.length === src.columns.length && s.columns.every((c, i) => c.name === src.columns[i]?.name);
    src = s;
    version++;
    cache = new Map();
    pending = new Set();
    sel = null;
    if (!sameCols || widths.length !== s.columns.length) {
      const sample: string[][] = [];
      if (s.getCell) for (let r = 0; r < Math.min(60, s.rowCount); r++) sample.push(s.columns.map((_, c) => s.getCell!(r, c)));
      widths = s.columns.map((c, i) => c.width ?? measureWidths([c], sample.map((r) => [r[i]]))[0]);
    }
    layout();
    renderHead();
    if (!keepScroll) {
      scroller.scrollTop = 0;
      scroller.scrollLeft = 0;
    }
    schedule();
  };
  el.setSort = (col, dir = 'asc') => {
    sort = col === null ? null : { col, dir };
    renderHead();
  };
  el.refresh = () => {
    layout();
    renderHead();
    schedule();
  };
  el.invalidate = () => {
    version++;
    cache = new Map();
    pending = new Set();
    schedule();
  };
  el.scrollToRow = (row: number) => {
    const viewH = scroller.clientHeight - headH;
    const realH = src.rowCount * rowH;
    const virtH = Math.min(realH, MAX_PX);
    const k = virtH > viewH && realH > virtH ? (realH - viewH) / (virtH - viewH) : 1;
    const top = row * rowH;
    const cur = scroller.scrollTop * k;
    if (top < cur) scroller.scrollTop = top / k;
    else if (top + rowH > cur + viewH) scroller.scrollTop = (top + rowH - viewH) / k;
  };
  Object.defineProperty(el, 'widths', { get: () => widths });
  return el;
}

/** Convenience: a grid over an in-memory table. */
export function staticGrid(headers: string[], rows: string[][], o: GridOptions & { numeric?: boolean[]; sub?: string[] } = {}) {
  const g = virtualGrid(o);
  const cols = headers.map((name, i) => ({ name, num: o.numeric?.[i], sub: o.sub?.[i] }));
  const sample = rows.slice(0, 80);
  const w = measureWidths(cols, sample);
  g.setSource({ rowCount: rows.length, columns: cols.map((c, i) => ({ ...c, width: w[i] })), getCell: (r, c) => rows[r]?.[c] ?? '' });
  return g;
}
