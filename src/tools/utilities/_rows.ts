/** Editable table of rows (line items, courses, assignments). */
import { h, button, setChildren, type SelectOption, setSelectOptions } from '../../lib/ui';
import { injectStyle } from './_kit';

injectStyle(
  'rows',
  `
.ub-rows{display:flex;flex-direction:column;gap:6px}
.ub-rowgrid{display:grid;gap:6px;align-items:center}
.ub-rowgrid.head{font-size:.74rem;font-weight:600;color:var(--text-3);text-transform:uppercase;letter-spacing:.03em}
.ub-rowgrid .tk-input,.ub-rowgrid .tk-select{height:34px;padding:0 8px}
.ub-rowgrid .num{text-align:right}
.ub-rowgrid .ub-cellv{text-align:right;font-variant-numeric:tabular-nums;font-weight:600;font-size:.9rem;padding-right:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@media (max-width:640px){
  .ub-rowgrid{grid-template-columns:1fr 1fr !important}
  .ub-rowgrid.head{display:none}
  .ub-rowgrid > :first-child{grid-column:1/-1}
  .ub-rowgrid{border:1px solid var(--border);border-radius:10px;padding:8px}
}
`,
);

export interface RowCol {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'select' | 'date' | 'computed';
  width?: string; // grid track, e.g. '2fr' or '90px'
  options?: SelectOption[] | (() => SelectOption[]);
  placeholder?: string;
  step?: string;
  compute?: (row: Record<string, any>) => string;
}
export type Row = Record<string, any>;

export interface RowsEditor {
  el: HTMLElement;
  get rows(): Row[];
  set(rows: Row[]): void;
  refreshOptions(): void;
  refreshComputed(): void;
}

export function rowsEditor(cols: RowCol[], initial: Row[], o: { onChange: (rows: Row[]) => void; blank: () => Row; addLabel?: string; min?: number }): RowsEditor {
  let rows: Row[] = initial.map((r) => ({ ...r }));
  const tpl = cols.map((c) => c.width ?? (c.type === 'text' ? 'minmax(0,2fr)' : 'minmax(0,1fr)')).join(' ') + ' 34px';
  const list = h('div', { class: 'ub-rows' });
  const selects: { el: HTMLSelectElement; col: RowCol }[] = [];
  const computed: { el: HTMLElement; col: RowCol; row: Row }[] = [];
  const opts = (c: RowCol) => (typeof c.options === 'function' ? c.options() : c.options ?? []);

  function render() {
    selects.length = 0;
    computed.length = 0;
    const head = h('div', { class: 'ub-rowgrid head', style: `grid-template-columns:${tpl}` }, cols.map((c) => h('span', { class: c.type === 'number' || c.type === 'computed' ? 'num' : '' }, c.label)), h('span'));
    setChildren(
      list,
      head,
      rows.map((row, idx) =>
        h(
          'div',
          { class: 'ub-rowgrid', style: `grid-template-columns:${tpl}` },
          cols.map((c) => {
            if (c.type === 'computed') {
              const el = h('div', { class: 'ub-cellv', title: c.label }, c.compute?.(row) ?? '');
              computed.push({ el, col: c, row });
              return el;
            }
            if (c.type === 'select') {
              const el = h('select', { class: 'tk-select', 'aria-label': c.label }) as HTMLSelectElement;
              setSelectOptions(el, opts(c));
              el.value = String(row[c.key] ?? '');
              if (el.value !== String(row[c.key] ?? '') && el.options.length) row[c.key] = el.value;
              el.addEventListener('change', () => {
                row[c.key] = el.value;
                changed();
              });
              selects.push({ el, col: c });
              return el;
            }
            const el = h('input', {
              class: 'tk-input' + (c.type === 'number' ? ' num' : ''),
              type: c.type === 'number' ? 'number' : c.type === 'date' ? 'date' : 'text',
              step: c.step ?? (c.type === 'number' ? 'any' : undefined),
              placeholder: c.placeholder ?? c.label,
              'aria-label': c.label,
              inputmode: c.type === 'number' ? 'decimal' : undefined,
            }) as HTMLInputElement;
            el.value = row[c.key] === undefined || row[c.key] === null || (typeof row[c.key] === 'number' && !Number.isFinite(row[c.key])) ? '' : String(row[c.key]);
            el.addEventListener('input', () => {
              row[c.key] = c.type === 'number' ? (el.value === '' ? NaN : Number(el.value)) : el.value;
              changed();
            });
            return el;
          }),
          button('', {
            size: 'sm',
            variant: 'ghost',
            icon: 'x',
            title: 'Remove row',
            disabled: rows.length <= (o.min ?? 1),
            onClick: () => {
              rows.splice(idx, 1);
              render();
              changed();
            },
          }),
        ),
      ),
    );
  }
  function changed() {
    for (const c of computed) c.el.textContent = c.col.compute?.(c.row) ?? '';
    o.onChange(rows);
  }
  const add = button(o.addLabel ?? 'Add row', {
    size: 'sm',
    icon: 'plus',
    onClick: () => {
      rows.push(o.blank());
      render();
      changed();
      const inputs = list.querySelectorAll<HTMLInputElement>('.ub-rowgrid:last-child input');
      inputs[0]?.focus();
    },
  });
  render();
  return {
    el: h('div', { class: 'tk-col', style: 'gap:8px' }, list, h('div', { class: 'tk-row' }, add)),
    get rows() {
      return rows;
    },
    set(r: Row[]) {
      rows = r.map((x) => ({ ...x }));
      render();
      changed();
    },
    refreshOptions() {
      for (const s of selects) {
        const prev = s.el.value;
        setSelectOptions(s.el, opts(s.col));
        if (s.el.value !== prev) s.el.dispatchEvent(new Event('change'));
      }
    },
    refreshComputed() {
      for (const c of computed) c.el.textContent = c.col.compute?.(c.row) ?? '';
    },
  };
}
