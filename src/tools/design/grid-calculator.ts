import { calcTool } from '../../lib/factories';
import { h } from '../../lib/ui';
import { codePanel, n3 } from './_css';

export default calcTool({
  fields: [
    { key: 'width', label: 'Container width (px)', type: 'number', default: 1200, min: 1 },
    { key: 'cols', label: 'Columns', type: 'range', min: 1, max: 24, default: 12 },
    { key: 'gutter', label: 'Gutter (px)', type: 'number', default: 24, min: 0 },
    { key: 'margin', label: 'Outer margin (px)', type: 'number', default: 0, min: 0 },
    { key: 'base', label: 'Baseline grid (px)', type: 'select', options: ['4', '8', '10', '12'], default: '8' },
    { key: 'span', label: 'Width of an element spanning N columns', type: 'range', min: 1, max: 24, default: 4 },
  ],
  compute: (v) => {
    if (!(v.width > 0) || !Number.isFinite(v.gutter) || !Number.isFinite(v.margin)) return { error: 'Enter a container width, gutter and margin.' };
    const inner = v.width - v.margin * 2;
    const col = (inner - v.gutter * (v.cols - 1)) / v.cols;
    if (col <= 0) return { error: 'Columns don’t fit: reduce the gutter, margin or number of columns.' };
    const base = Number(v.base);
    const snap = (x: number) => Math.round(x / base) * base;
    const span = Math.min(v.span, v.cols);
    const spanW = col * span + v.gutter * (span - 1);
    const onGrid = (x: number) => Math.abs(x - snap(x)) < 0.01;
    // Suggest a container width that makes columns land on the baseline grid
    let suggestion = '';
    for (let d = 0; d <= 200; d++) {
      for (const w of [v.width + d, v.width - d]) {
        const c = (w - v.margin * 2 - v.gutter * (v.cols - 1)) / v.cols;
        if (c > 0 && onGrid(c) && onGrid(w)) {
          suggestion = `${w}px (columns ${n3(c)}px)`;
          break;
        }
      }
      if (suggestion) break;
    }
    const preview = h(
      'div',
      { style: { display: 'grid', gridTemplateColumns: `repeat(${v.cols}, 1fr)`, gap: `${Math.max(2, (v.gutter / v.width) * 600)}px`, padding: `0 ${(v.margin / v.width) * 100}%`, height: '90px', background: 'var(--surface-2)', borderRadius: '10px', border: '1px solid var(--border)', overflow: 'hidden' } },
      Array.from({ length: v.cols }, (_, i) => h('div', { style: { background: i < span ? 'color-mix(in srgb, var(--accent) 55%, transparent)' : 'color-mix(in srgb, var(--accent) 18%, transparent)' } })),
    );
    const code = codePanel('CSS');
    code.update([
      {
        label: 'CSS grid',
        code: `.container {\n  max-width: ${v.width}px;\n  margin: 0 auto;\n  padding: 0 ${v.margin}px;\n  display: grid;\n  grid-template-columns: repeat(${v.cols}, 1fr);\n  column-gap: ${v.gutter}px;\n}\n\n.span-${span} {\n  grid-column: span ${span};\n}`,
        filename: 'grid.css',
      },
    ]);
    return {
      results: [
        { label: 'Column width', value: `${n3(col)}px`, big: true, hint: onGrid(col) ? `on the ${base}px grid` : `nearest ${base}px step: ${snap(col)}px` },
        { label: `${span}-column span`, value: `${n3(spanW)}px` },
        { label: 'Content width', value: `${n3(inner)}px` },
        { label: 'Total gutters', value: `${n3(v.gutter * (v.cols - 1))}px` },
        { label: 'Gutter on grid?', value: onGrid(v.gutter) ? 'Yes' : `No → ${snap(v.gutter)}px` },
        { label: 'Grid-friendly width', value: suggestion || '—' },
      ],
      table: {
        title: 'Column spans',
        headers: ['Columns', 'Width (px)', `Snapped to ${base}px`, '% of content'],
        rows: Array.from({ length: v.cols }, (_, i) => {
          const w = col * (i + 1) + v.gutter * i;
          return [i + 1, n3(w), snap(w), `${n3((w / inner) * 100, 2)}%`];
        }),
        csvName: 'grid-columns.csv',
      },
      element: h('div', { class: 'tk-col' }, preview, code.el),
    };
  },
});
