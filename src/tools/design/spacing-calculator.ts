import type { ToolMount } from '../types';
import { h, panel, stack, sideLayout, setChildren, notice } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import { ensureStyles, codePanel, n3 } from './_css';

const TSHIRT = ['3xs', '2xs', 'xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl'];

function scale(type: string, base: number, steps: number): { name: string; mult: number }[] {
  switch (type) {
    case 'tailwind':
      return [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48].slice(0, steps).map((m) => ({ name: String(m).replace('.', '_'), mult: m }));
    case 'tshirt': {
      const mults = [0.25, 0.5, 1, 1.5, 2, 3, 4, 6, 8, 12, 16, 24];
      return mults.slice(0, steps).map((m, i) => ({ name: TSHIRT[i], mult: m }));
    }
    case 'geometric':
      return Array.from({ length: steps }, (_, i) => ({ name: String(i + 1), mult: 2 ** (i - 1) }));
    case 'fibonacci': {
      const f = [1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233];
      return f.slice(0, steps).map((m, i) => ({ name: String(i + 1), mult: m }));
    }
    default:
      return Array.from({ length: steps }, (_, i) => ({ name: String(i + 1), mult: i + 1 }));
  }
}

const mount: ToolMount = (root) => {
  ensureStyles({
    id: 'spacing',
    css: `.sp-row{display:grid;grid-template-columns:72px 120px minmax(0,1fr);gap:12px;align-items:center;padding:6px 0;border-bottom:1px solid var(--border)}
.sp-row:last-child{border-bottom:0}
.sp-name{font-family:var(--mono);font-weight:700;color:var(--accent);font-size:.8rem}
.sp-val{font-family:var(--mono);font-size:.76rem;color:var(--text-3)}
.sp-bar{height:18px;border-radius:4px;background:linear-gradient(90deg,var(--accent),color-mix(in srgb,var(--accent) 55%,#ec4899));min-width:2px}`,
  });
  const opts = renderOptions(
    [
      { key: 'base', label: 'Base unit (px)', type: 'select', options: [{ value: '4', label: '4px (4-pt grid)' }, { value: '8', label: '8px (8-pt grid)' }, { value: '5', label: '5px' }, { value: '6', label: '6px' }, { value: '10', label: '10px' }], default: '8' },
      {
        key: 'type',
        label: 'Scale',
        type: 'select',
        options: [
          { value: 'linear', label: 'Linear (1×, 2×, 3×…)' },
          { value: 'tshirt', label: 'T-shirt sizes (xs, sm, md…)' },
          { value: 'tailwind', label: 'Tailwind-style (0.5, 1, 1.5, 2…)' },
          { value: 'geometric', label: 'Doubling (×2 each step)' },
          { value: 'fibonacci', label: 'Fibonacci' },
        ],
        default: 'tshirt',
      },
      { key: 'steps', label: 'Steps', type: 'range', min: 3, max: 12, default: 10 },
      { key: 'unit', label: 'Output unit', type: 'segmented', options: ['px', 'rem'], default: 'rem' },
      { key: 'root', label: 'Root font size (px)', type: 'number', default: 16, min: 1, showIf: (v) => v.unit === 'rem' },
      { key: 'prefix', label: 'Token prefix', type: 'text', default: 'space' },
    ],
    () => update(),
    { stack: true },
  );
  const list = h('div');
  const err = h('div');
  const code = codePanel('Export');
  function update() {
    const v = opts.values;
    const base = Number(v.base);
    const rootPx = v.root > 0 ? v.root : 16;
    const prefix = String(v.prefix || 'space').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'space';
    if (v.unit === 'rem' && !(v.root > 0)) setChildren(err, notice('Enter a root font size above 0.', 'warn'));
    else setChildren(err);
    const items = scale(v.type, base, v.steps).map((s) => ({ ...s, px: s.mult * base }));
    const fmtV = (px: number) => (v.unit === 'rem' ? `${n3(px / rootPx, 4)}rem` : `${n3(px, 2)}px`);
    const max = Math.max(...items.map((i) => i.px));
    setChildren(
      list,
      items.map((i) =>
        h(
          'div',
          { class: 'sp-row' },
          h('span', { class: 'sp-name' }, i.name),
          h('span', { class: 'sp-val' }, `${n3(i.px, 2)}px${v.unit === 'rem' ? ' · ' + fmtV(i.px) : ''}`),
          h('div', { class: 'sp-bar', style: { width: `${(i.px / max) * 100}%` } }),
        ),
      ),
    );
    code.update([
      { label: 'CSS variables', code: `:root {\n${items.map((i) => `  --${prefix}-${i.name}: ${fmtV(i.px)};`).join('\n')}\n}`, filename: 'spacing.css' },
      { label: 'Tailwind v4', code: `@theme {\n${items.map((i) => `  --spacing-${i.name}: ${fmtV(i.px)};`).join('\n')}\n}`, filename: 'spacing.css' },
      { label: 'Tailwind v3', code: `// tailwind.config.js\nmodule.exports = {\n  theme: {\n    extend: {\n      spacing: {\n${items.map((i) => `        '${i.name.replace('_', '.')}': '${fmtV(i.px)}',`).join('\n')}\n      },\n    },\n  },\n};`, filename: 'tailwind.spacing.js' },
      { label: 'SCSS', code: items.map((i) => `$${prefix}-${i.name}: ${fmtV(i.px)};`).join('\n'), filename: 'spacing.scss' },
      { label: 'JSON', code: JSON.stringify(Object.fromEntries(items.map((i) => [i.name, fmtV(i.px)])), null, 2), filename: 'spacing.json', plain: true },
    ]);
  }
  root.append(stack(sideLayout(panel('Scale settings', opts.el, err), h('div', { class: 'tk-col' }, panel('Spacing scale', list), code.el))));
  update();
};

export default mount;
