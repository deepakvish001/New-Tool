import type { ToolMount } from '../types';
import { h, panel, stack, sideLayout, setChildren } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import { ensureStyles, codePanel, n3 } from './_css';

export const RATIOS = [
  { value: '1.067', label: 'Minor second (1.067)' },
  { value: '1.125', label: 'Major second (1.125)' },
  { value: '1.2', label: 'Minor third (1.2)' },
  { value: '1.25', label: 'Major third (1.25)' },
  { value: '1.333', label: 'Perfect fourth (1.333)' },
  { value: '1.414', label: 'Augmented fourth (1.414)' },
  { value: '1.5', label: 'Perfect fifth (1.5)' },
  { value: '1.618', label: 'Golden ratio (1.618)' },
  { value: 'custom', label: 'Custom…' },
];
const FONTS = [
  { value: "'Inter Variable', system-ui, sans-serif", label: 'Inter' },
  { value: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif", label: 'System UI' },
  { value: "Georgia, 'Times New Roman', serif", label: 'Georgia' },
  { value: "'Palatino Linotype', Palatino, 'Book Antiqua', serif", label: 'Palatino' },
  { value: "'Trebuchet MS', sans-serif", label: 'Trebuchet MS' },
  { value: "'JetBrains Mono Variable', ui-monospace, monospace", label: 'Monospace' },
];

const stepName = (i: number) => (i === 0 ? 'base' : i === -1 ? 'sm' : i === -2 ? 'xs' : i < -2 ? `${-i - 1}xs` : i === 1 ? 'lg' : i === 2 ? 'xl' : `${i - 1}xl`);

const mount: ToolMount = (root) => {
  ensureStyles({
    id: 'typescale',
    css: `.ts-row{display:grid;grid-template-columns:70px 110px minmax(0,1fr);gap:12px;align-items:baseline;padding:10px 4px;border-bottom:1px solid var(--border)}
.ts-row:last-child{border-bottom:0}
.ts-name{font-family:var(--mono);font-size:.78rem;color:var(--accent);font-weight:700}
.ts-size{font-family:var(--mono);font-size:.76rem;color:var(--text-3)}
.ts-sample{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--text);line-height:1.15}`,
  });
  const opts = renderOptions(
    [
      { key: 'base', label: 'Base font size', type: 'number', default: 16, min: 8, max: 40, step: 1 },
      { key: 'ratio', label: 'Scale ratio', type: 'select', options: RATIOS, default: '1.25' },
      { key: 'custom', label: 'Custom ratio', type: 'number', default: 1.3, min: 1.01, max: 3, step: 0.001, showIf: (v) => v.ratio === 'custom' },
      { key: 'up', label: 'Steps up', type: 'range', min: 1, max: 10, default: 6 },
      { key: 'down', label: 'Steps down', type: 'range', min: 0, max: 4, default: 2 },
      { key: 'unit', label: 'Unit', type: 'segmented', options: ['rem', 'px'], default: 'rem' },
      { key: 'root', label: 'Root font size (for rem)', type: 'number', default: 16, min: 1, showIf: (v) => v.unit === 'rem' },
      { key: 'fluid', label: 'Fluid sizes with clamp()', type: 'checkbox', default: false },
      { key: 'minVw', label: 'Min viewport (px)', type: 'number', default: 360, showIf: (v) => v.fluid },
      { key: 'maxVw', label: 'Max viewport (px)', type: 'number', default: 1280, showIf: (v) => v.fluid },
      { key: 'minScale', label: 'Scale at min viewport', type: 'range', min: 0.6, max: 1, step: 0.05, default: 0.8, format: (x) => `${Math.round(x * 100)}% of max`, showIf: (v) => v.fluid },
      { key: 'font', label: 'Preview font', type: 'select', options: FONTS, default: FONTS[0].value },
      { key: 'weight', label: 'Preview weight', type: 'select', options: ['400', '500', '600', '700', '800'], default: '600' },
      { key: 'sample', label: 'Preview text', type: 'text', default: 'The quick brown fox' },
    ],
    () => update(),
    { stack: true },
  );
  const list = h('div');
  const err = h('div');
  const code = codePanel('Export');
  function update() {
    const v = opts.values;
    const ratio = v.ratio === 'custom' ? v.custom : Number(v.ratio);
    const rootPx = v.unit === 'rem' ? (Number.isFinite(v.root) && v.root > 0 ? v.root : 16) : 16;
    if (!(Number.isFinite(v.base) && v.base > 0 && Number.isFinite(ratio) && ratio > 1)) {
      setChildren(err, h('div', { class: 'tk-notice warn' }, 'Enter a base size above 0 and a ratio above 1.'));
      return;
    }
    setChildren(err);
    const steps: { i: number; name: string; px: number; css: string }[] = [];
    const fmtU = (px: number) => (v.unit === 'rem' ? `${n3(px / rootPx, 4)}rem` : `${n3(px, 2)}px`);
    for (let i = v.up; i >= -v.down; i--) {
      const px = v.base * ratio ** i;
      let css = fmtU(px);
      if (v.fluid && Number.isFinite(v.minVw) && Number.isFinite(v.maxVw) && v.maxVw > v.minVw) {
        const minPx = px * v.minScale;
        const slope = (px - minPx) / (v.maxVw - v.minVw);
        const inter = minPx - slope * v.minVw;
        css = `clamp(${fmtU(minPx)}, ${v.unit === 'rem' ? n3(inter / rootPx, 4) + 'rem' : n3(inter, 2) + 'px'} + ${n3(slope * 100, 4)}vw, ${fmtU(px)})`;
      }
      steps.push({ i, name: stepName(i), px, css });
    }
    setChildren(
      list,
      steps.map((s) =>
        h(
          'div',
          { class: 'ts-row' },
          h('span', { class: 'ts-name' }, s.name),
          h('span', { class: 'ts-size' }, `${n3(s.px, 1)}px${v.unit === 'rem' ? ` · ${n3(s.px / rootPx, 3)}rem` : ''}`),
          h('span', { class: 'ts-sample', style: { fontSize: `${s.px}px`, fontFamily: v.font, fontWeight: s.i > 0 ? v.weight : '400' } }, v.sample || 'The quick brown fox'),
        ),
      ),
    );
    const tw = steps.map((s) => `        '${s.name}': ['${s.css}', { lineHeight: '${s.i > 2 ? '1.1' : s.i > 0 ? '1.25' : '1.5'}' }],`).join('\n');
    code.update([
      { label: 'CSS variables', code: `:root {\n${steps.map((s) => `  --text-${s.name}: ${s.css};`).join('\n')}\n}`, filename: 'type-scale.css' },
      { label: 'Tailwind v4', code: `@theme {\n${steps.map((s) => `  --text-${s.name}: ${s.css};`).join('\n')}\n}`, filename: 'type-scale.css' },
      { label: 'Tailwind v3', code: `// tailwind.config.js\nmodule.exports = {\n  theme: {\n    extend: {\n      fontSize: {\n${tw}\n      },\n    },\n  },\n};`, filename: 'tailwind.type-scale.js' },
      { label: 'SCSS', code: steps.map((s) => `$text-${s.name}: ${s.css};`).join('\n'), filename: 'type-scale.scss' },
      { label: 'JSON', code: JSON.stringify(Object.fromEntries(steps.map((s) => [s.name, s.css])), null, 2), filename: 'type-scale.json', plain: true },
    ]);
  }
  root.append(stack(sideLayout(panel('Scale settings', opts.el), h('div', { class: 'tk-col' }, panel('Preview', err, list), code.el))));
  update();
};

export default mount;
