import { h, button, input, select, setChildren, type SelectOption } from '../../lib/ui';

export interface Col { key: string; label: string; type?: 'text' | 'number' | 'select' | 'date' | 'time'; options?: () => SelectOption[]; width?: string; placeholder?: string }
export type Row = Record<string, string>;

/** Editable list of rows with add / remove buttons. */
export function rowsEditor(cols: Col[], initial: Row[], onChange: (rows: Row[]) => void, o: { add?: string; blank?: () => Row; min?: number } = {}) {
  let rows = initial.map((r) => ({ ...r }));
  const body = h('tbody');
  const el = h('div', { class: 'tk-col' },
    h('div', { class: 'tk-table-wrap' }, h('table', { class: 'tk-table' }, h('thead', null, h('tr', null, cols.map((c) => h('th', null, c.label)), h('th'))), body)),
    h('div', null, button(o.add ?? 'Add row', { icon: 'plus', size: 'sm', onClick: () => { rows.push(o.blank ? o.blank() : Object.fromEntries(cols.map((c) => [c.key, '']))); draw(); onChange(rows); (body.lastElementChild?.querySelector('input,select') as HTMLElement | null)?.focus(); } })));
  function draw() {
    setChildren(body, rows.map((r, i) => h('tr', null,
      cols.map((c) => {
        const set = (v: string) => { r[c.key] = v; onChange(rows); };
        const attrs = { 'aria-label': `${c.label}, row ${i + 1}`, style: `min-width:${c.width ?? '90px'}` };
        return h('td', { style: 'padding:5px 6px' }, c.type === 'select'
          ? select(c.options!(), { value: r[c.key], onChange: set, attrs })
          : input({ type: c.type ?? 'text', value: r[c.key] ?? '', placeholder: c.placeholder, onInput: set, attrs: { ...attrs, ...(c.type === 'number' ? { step: 'any' } : {}) } }));
      }),
      h('td', { style: 'padding:5px 6px;width:44px' }, button('', { icon: 'x', size: 'sm', variant: 'ghost', title: 'Remove row', disabled: rows.length <= (o.min ?? 1), onClick: () => { rows.splice(i, 1); draw(); onChange(rows); } })))));
  }
  draw();
  return { el, get rows() { return rows; }, set(r: Row[]) { rows = r.map((x) => ({ ...x })); draw(); }, redraw: draw };
}

export const num = (s: unknown) => (s === '' || s === null || s === undefined ? NaN : Number(s));
export const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);
export const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export function parseDay(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s ?? '');
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return Number.isNaN(d.getTime()) ? null : d;
}
export const daysBetween = (a: Date, b: Date) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
export const niceDay = (d: Date) => d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
export const csvCell = (v: string | number) => {
  let s = String(v);
  if (typeof v === 'string' && /^[=+\-@\t]/.test(s) && !Number.isFinite(Number(s))) s = "'" + s;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
/** CSV / TSV parser with quoted fields. */
export function parseCsv(text: string): string[][] {
  const t = text.replace(/^\uFEFF/, '');
  const first = t.split('\n')[0];
  const sep = first.includes('\t') ? '\t' : !first.includes(',') && first.includes(';') ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [], cell = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"' && !cell.trim()) { cell = ''; q = true; }
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}
