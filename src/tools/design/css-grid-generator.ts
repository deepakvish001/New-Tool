import type { ToolMount } from '../types';
import { h, panel, stack, sideLayout, setChildren, button, input, toast } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import { ensureStyles, codePanel } from './_css';

interface Area {
  name: string;
  r1: number;
  c1: number;
  r2: number;
  c2: number;
}
const HUES = [262, 330, 190, 30, 140, 210, 0, 290, 90, 170, 50, 240];
const ident = (s: string) => {
  let v = s.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
  if (!/^[a-z]/.test(v)) v = 'area-' + v;
  return v.slice(0, 30) || 'area';
};

const mount: ToolMount = (root) => {
  ensureStyles({
    id: 'gridgen',
    css: `.gg-grid{position:relative;display:grid;min-height:340px;padding:10px;border-radius:var(--radius);background:var(--surface-2);border:1px solid var(--border);-webkit-user-select:none;user-select:none;touch-action:none}
.gg-cell{border:1.5px dashed var(--border-strong);border-radius:8px;min-height:40px;cursor:crosshair;display:grid;place-items:center;color:var(--text-3);font-size:.72rem}
.gg-cell.sel{background:color-mix(in srgb,var(--accent) 25%,transparent);border-color:var(--accent)}
.gg-area{border-radius:10px;display:grid;place-items:center;color:#fff;font-weight:700;font-size:.9rem;pointer-events:none;z-index:1;box-shadow:0 2px 8px rgba(0,0,0,.15);padding:4px;text-align:center;overflow:hidden}
.gg-tracks{display:flex;flex-wrap:wrap;gap:6px}
.gg-tracks .tk-input{width:86px;height:32px;font-size:.8rem}
.gg-arealist{display:flex;flex-direction:column;gap:6px}
.gg-arealist .tk-row{flex-wrap:nowrap}`,
  });
  let cols = ['1fr', '1fr', '1fr', '1fr'];
  let rows = ['auto', '1fr', '1fr', 'auto'];
  let areas: Area[] = [
    { name: 'header', r1: 1, c1: 1, r2: 2, c2: 5 },
    { name: 'sidebar', r1: 2, c1: 1, r2: 4, c2: 2 },
    { name: 'main', r1: 2, c1: 2, r2: 4, c2: 5 },
    { name: 'footer', r1: 4, c1: 1, r2: 5, c2: 5 },
  ];
  const opts = renderOptions(
    [
      { key: 'cols', label: 'Columns', type: 'range', min: 1, max: 12, default: 4 },
      { key: 'rows', label: 'Rows', type: 'range', min: 1, max: 12, default: 4 },
      { key: 'colGap', label: 'Column gap', type: 'range', min: 0, max: 48, default: 12, unit: 'px' },
      { key: 'rowGap', label: 'Row gap', type: 'range', min: 0, max: 48, default: 12, unit: 'px' },
    ],
    (v, key) => {
      if (key === 'cols') {
        cols = Array.from({ length: v.cols }, (_, i) => cols[i] ?? '1fr');
        areas = areas.filter((a) => a.c2 - 1 <= v.cols);
        renderTracks();
      }
      if (key === 'rows') {
        rows = Array.from({ length: v.rows }, (_, i) => rows[i] ?? '1fr');
        areas = areas.filter((a) => a.r2 - 1 <= v.rows);
        renderTracks();
      }
      render();
    },
    { stack: true },
  );
  const colBox = h('div', { class: 'gg-tracks' });
  const rowBox = h('div', { class: 'gg-tracks' });
  const areaList = h('div', { class: 'gg-arealist' });
  const grid = h('div', { class: 'gg-grid' });
  const code = codePanel('Code');

  function trackInput(list: string[], i: number, prop: 'grid-template-columns' | 'grid-template-rows') {
    const inp = input({ value: list[i], mono: true });
    inp.title = `Track ${i + 1}: e.g. 1fr, 200px, auto, minmax(100px, 1fr)`;
    inp.addEventListener('input', () => {
      const v = inp.value.trim();
      const ok = v && CSS.supports(prop, v);
      inp.style.borderColor = ok ? '' : 'var(--danger)';
      if (ok) {
        list[i] = v;
        render();
      }
    });
    return inp;
  }
  function renderTracks() {
    setChildren(colBox, cols.map((_, i) => trackInput(cols, i, 'grid-template-columns')));
    setChildren(rowBox, rows.map((_, i) => trackInput(rows, i, 'grid-template-rows')));
  }

  let dragStart: [number, number] | null = null;
  let dragEnd: [number, number] | null = null;
  const cellEls: HTMLElement[][] = [];
  function markSelection() {
    for (const row of cellEls)
      for (const c of row) {
        const r = Number(c.dataset.r);
        const cc = Number(c.dataset.c);
        const inSel = dragStart && dragEnd && r >= Math.min(dragStart[0], dragEnd[0]) && r <= Math.max(dragStart[0], dragEnd[0]) && cc >= Math.min(dragStart[1], dragEnd[1]) && cc <= Math.max(dragStart[1], dragEnd[1]);
        c.classList.toggle('sel', !!inSel);
      }
  }
  function finishDrag() {
    if (!dragStart || !dragEnd) return;
    const r1 = Math.min(dragStart[0], dragEnd[0]);
    const r2 = Math.max(dragStart[0], dragEnd[0]) + 1;
    const c1 = Math.min(dragStart[1], dragEnd[1]);
    const c2 = Math.max(dragStart[1], dragEnd[1]) + 1;
    dragStart = dragEnd = null;
    // remove overlapping areas
    const before = areas.length;
    areas = areas.filter((a) => a.r2 <= r1 || a.r1 >= r2 || a.c2 <= c1 || a.c1 >= c2);
    if (areas.length < before) toast('Replaced overlapping area');
    let n = 1;
    while (areas.some((a) => a.name === `area-${n}`)) n++;
    areas.push({ name: `area-${n}`, r1, c1, r2, c2 });
    render();
  }
  const onUp = () => finishDrag();
  document.addEventListener('pointerup', onUp);

  function render() {
    const v = opts.values;
    Object.assign(grid.style, { gridTemplateColumns: cols.join(' '), gridTemplateRows: rows.join(' '), columnGap: v.colGap + 'px', rowGap: v.rowGap + 'px' });
    cellEls.length = 0;
    const cells: HTMLElement[] = [];
    for (let r = 1; r <= rows.length; r++) {
      const rowArr: HTMLElement[] = [];
      for (let c = 1; c <= cols.length; c++) {
        const cell = h('div', { class: 'gg-cell', dataset: { r: String(r), c: String(c) }, style: { gridRow: String(r), gridColumn: String(c) } });
        cell.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
          dragStart = dragEnd = [r, c];
          markSelection();
        });
        cell.addEventListener('pointerenter', () => {
          if (!dragStart) return;
          dragEnd = [r, c];
          markSelection();
        });
        rowArr.push(cell);
        cells.push(cell);
      }
      cellEls.push(rowArr);
    }
    const areaEls = areas.map((a, i) => h('div', { class: 'gg-area', style: { gridArea: `${a.r1} / ${a.c1} / ${a.r2} / ${a.c2}`, background: `oklch(0.62 0.16 ${HUES[i % HUES.length]} / 0.92)` } }, a.name));
    setChildren(grid, cells, areaEls);

    setChildren(
      areaList,
      areas.length
        ? areas.map((a, i) => {
            const name = input({ value: a.name, mono: true });
            name.addEventListener('change', () => {
              const id = ident(name.value);
              if (areas.some((x, j) => j !== i && x.name === id)) return toast('Area names must be unique', 'error');
              a.name = id;
              render();
            });
            return h(
              'div',
              { class: 'tk-row' },
              h('span', { style: { width: '14px', height: '14px', borderRadius: '4px', flex: 'none', background: `oklch(0.62 0.16 ${HUES[i % HUES.length]})` } }),
              name,
              button('', { size: 'sm', variant: 'ghost', icon: 'trash', title: 'Delete area', onClick: () => ((areas = areas.filter((x) => x !== a)), render()) }),
            );
          })
        : h('div', { class: 'tk-hint' }, 'No named areas yet. Drag across cells in the preview to create one.'),
    );

    // template areas
    const matrix = Array.from({ length: rows.length }, () => Array.from({ length: cols.length }, () => '.'));
    for (const a of areas) for (let r = a.r1; r < a.r2; r++) for (let c = a.c1; c < a.c2; c++) if (matrix[r - 1] && matrix[r - 1][c - 1] !== undefined) matrix[r - 1][c - 1] = a.name;
    const width = Math.max(1, ...matrix.flat().map((s) => s.length));
    const templ = matrix.map((row) => `    "${row.map((s) => s.padEnd(width)).join(' ').trimEnd()}"`).join('\n');
    const compact = (list: string[]) => {
      if (list.every((x) => x === list[0]) && list.length > 1) return `repeat(${list.length}, ${list[0]})`;
      return list.join(' ');
    };
    const gap = v.colGap === v.rowGap ? `gap: ${v.colGap}px;` : `gap: ${v.rowGap}px ${v.colGap}px;`;
    let css = `.grid {\n  display: grid;\n  grid-template-columns: ${compact(cols)};\n  grid-template-rows: ${compact(rows)};\n  ${gap}${areas.length ? `\n  grid-template-areas:\n${templ};` : ''}\n}`;
    for (const a of areas) css += `\n\n.${a.name} { grid-area: ${a.name}; }`;
    const htmlCode = `<div class="grid">\n${areas.map((a) => `  <div class="${a.name}">${a.name}</div>`).join('\n')}\n</div>`;
    code.update([
      { label: 'CSS', code: css, filename: 'grid.css' },
      { label: 'HTML', code: htmlCode, filename: 'grid.html' },
    ]);
  }
  root.append(
    stack(
      sideLayout(
        h(
          'div',
          { class: 'tk-col' },
          panel('Grid', opts.el),
          panel('Track sizes', h('div', { class: 'tk-hint', style: 'margin-bottom:6px' }, 'Columns'), colBox, h('div', { class: 'tk-hint', style: 'margin:10px 0 6px' }, 'Rows'), rowBox),
          panel({ title: 'Named areas', actions: [button('Clear', { size: 'sm', variant: 'ghost', icon: 'trash', onClick: () => ((areas = []), render()) })] }, areaList),
        ),
        h('div', { class: 'tk-col' }, panel('Preview', h('div', { class: 'tk-hint', style: 'margin-bottom:8px' }, 'Drag across cells to create a named area.'), grid), code.el),
      ),
    ),
  );
  renderTracks();
  render();
  return () => document.removeEventListener('pointerup', onUp);
};

export default mount;
