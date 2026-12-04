import type { ToolMount } from '../types';
import { h, panel, stack, grid2, numberInput, field, textarea, setChildren, copyText, toast, checkbox, segmented, copyButton, button, fmt } from '../../lib/ui';
import { ensureStyles, n3 } from './_css';

const COMMON = [1, 2, 4, 6, 8, 10, 12, 13, 14, 15, 16, 18, 20, 22, 24, 28, 32, 36, 40, 44, 48, 56, 64, 72, 80, 96, 128];
const SAMPLE = `.card {\n  padding: 24px 32px;\n  margin-bottom: 16px;\n  font-size: 14px;\n  border: 1px solid #ddd;\n  border-radius: 12px;\n}\n\nh1 { font-size: 40px; line-height: 48px; }`;

const mount: ToolMount = (root) => {
  ensureStyles({
    id: 'pxrem',
    css: `.pr-big{display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:end}
.pr-big .tk-input{height:52px;font-size:1.35rem;font-weight:700}
.pr-eq{font-size:1.4rem;font-weight:700;color:var(--text-3);padding-bottom:12px}
.pr-table{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:6px}
.pr-cell{display:flex;justify-content:space-between;gap:8px;padding:7px 10px;border:1px solid var(--border);border-radius:9px;background:var(--surface);font-family:var(--mono);font-size:.8rem;cursor:pointer;color:var(--text)}
.pr-cell:hover{border-color:var(--accent)}
.pr-cell b{color:var(--text-3);font-weight:500}`,
  });
  const base = numberInput({ value: 16, min: 1, step: 1 });
  const px = numberInput({ value: 24, step: 'any' });
  const rem = numberInput({ value: 1.5, step: 'any' });
  const table = h('div', { class: 'pr-table' });
  const rootPx = () => (Number(base.value) > 0 ? Number(base.value) : 16);

  px.addEventListener('input', () => {
    const v = Number(px.value);
    if (px.value !== '' && Number.isFinite(v)) rem.value = n3(v / rootPx(), 4);
  });
  rem.addEventListener('input', () => {
    const v = Number(rem.value);
    if (rem.value !== '' && Number.isFinite(v)) px.value = n3(v * rootPx(), 3);
  });
  base.addEventListener('input', () => {
    const v = Number(px.value);
    if (Number.isFinite(v)) rem.value = n3(v / rootPx(), 4);
    renderTable();
    convert();
  });
  function renderTable() {
    const r = rootPx();
    setChildren(
      table,
      COMMON.map((p) => {
        const val = `${n3(p / r, 4)}rem`;
        return h('button', { type: 'button', class: 'pr-cell', title: `Copy ${val}`, onClick: async () => (await copyText(val), toast(`Copied ${val}`)) }, h('b', null, `${p}px`), h('span', null, val));
      }),
    );
  }

  // Bulk converter
  const dir = segmented(
    [
      { value: 'p2r', label: 'px → rem' },
      { value: 'r2p', label: 'rem → px' },
    ],
    { value: 'p2r', onChange: () => convert() },
  );
  const keep1 = checkbox('Keep 1px values (borders, hairlines)', { checked: true, onChange: () => convert() });
  const inp = textarea({ rows: 12, mono: true, value: SAMPLE, placeholder: 'Paste CSS here' });
  const out = textarea({ rows: 12, mono: true, readonly: true });
  const info = h('div', { class: 'tk-hint' });
  inp.addEventListener('input', () => convert());
  function convert() {
    const r = rootPx();
    let count = 0;
    if (dir.value === 'p2r') {
      out.value = inp.value.replace(/(-?\d*\.?\d+)px\b/g, (m, n) => {
        const v = Number(n);
        if (keep1.input.checked && Math.abs(v) <= 1) return m;
        count++;
        return v === 0 ? '0' : `${n3(v / r, 4)}rem`;
      });
    } else {
      out.value = inp.value.replace(/(-?\d*\.?\d+)rem\b/g, (_m, n) => {
        count++;
        return `${n3(Number(n) * r, 3)}px`;
      });
    }
    info.textContent = `${fmt(count)} value${count === 1 ? '' : 's'} converted using ${r}px = 1rem.`;
  }

  root.append(
    stack(
      panel(
        null,
        h(
          'div',
          { class: 'pr-big' },
          field('Pixels (px)', px),
          h('div', { class: 'pr-eq' }, '='),
          field('REM (and EM at root)', rem),
        ),
        h('div', { class: 'tk-row', style: 'margin-top:12px;align-items:end' }, h('div', { style: 'width:200px' }, field('Root font size (px)', base, 'Browsers default to 16px')), copyButton(() => `${rem.value}rem`, 'Copy rem'), copyButton(() => `${px.value}px`, 'Copy px')),
      ),
      panel(`Quick reference`, table),
      panel(
        { title: 'Convert a whole stylesheet', actions: [button('Sample', { size: 'sm', variant: 'ghost', onClick: () => ((inp.value = SAMPLE), convert()) })] },
        h('div', { class: 'tk-row', style: 'margin-bottom:10px' }, dir, keep1),
        grid2(h('div', { class: 'tk-col', style: 'gap:6px' }, h('span', { class: 'tk-label' }, 'Your CSS'), inp), h('div', { class: 'tk-col', style: 'gap:6px' }, h('div', { class: 'tk-row between' }, h('span', { class: 'tk-label' }, 'Converted'), copyButton(() => out.value)), out)),
        h('div', { style: 'margin-top:8px' }, info),
      ),
    ),
  );
  renderTable();
  convert();
};

export default mount;
