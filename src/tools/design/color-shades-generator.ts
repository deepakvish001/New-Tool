import type { ToolMount } from '../types';
import { h, panel, stack, sideLayout, setChildren, copyText, toast, persisted } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import { ensureStyles, codePanel } from './_css';
import { colorField } from './_color-ui';
import { parseColor, toHex, shadeScale, mix, readableOn, contrastRatio, fmtOklch, fmtRgb, fmtHsl, SCALE_STEPS, type RGBA } from './_color';

const WHITE: RGBA = { r: 255, g: 255, b: 255, a: 1 };
const BLACK: RGBA = { r: 0, g: 0, b: 0, a: 1 };

function mixScale(base: RGBA): { step: number; color: RGBA }[] {
  const t = [0.95, 0.9, 0.75, 0.6, 0.3, 0, 0.15, 0.3, 0.45, 0.6, 0.75];
  return SCALE_STEPS.map((step, i) => ({ step, color: i < 5 ? mix(base, WHITE, t[i]) : i === 5 ? base : mix(base, BLACK, t[i]) }));
}

const mount: ToolMount = (root) => {
  ensureStyles({
    id: 'shades',
    css: `.sh-scale{display:grid;grid-template-columns:repeat(11,minmax(0,1fr));gap:6px}
.sh-sw{display:flex;flex-direction:column;gap:6px;cursor:pointer;border:0;background:none;padding:0;font:inherit;color:var(--text-2);min-width:0}
.sh-sw i{display:flex;align-items:flex-end;justify-content:center;height:120px;border-radius:12px;font-style:normal;font-weight:700;font-size:.78rem;padding-bottom:8px;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--text) 10%,transparent);transition:transform .12s}
.sh-sw:hover i{transform:translateY(-3px)}
.sh-sw b{font-size:.78rem;text-align:center}
.sh-sw span{font-family:var(--mono);font-size:.68rem;text-align:center;color:var(--text-3);overflow:hidden;text-overflow:ellipsis}
.sh-sw[data-base=true] i{outline:2px solid var(--text);outline-offset:2px}
@media (max-width:760px){.sh-scale{grid-template-columns:repeat(4,minmax(0,1fr))}}`,
  });
  const saved = persisted<string>('shades:color', '#6d5efc');
  let base: RGBA = parseColor(saved.get()) ?? parseColor('#6d5efc')!;
  const field1 = colorField({ value: toHex(base), onInput: (c) => ((base = { ...c, a: 1 }), saved.set(toHex(base)), update()) });
  const opts = renderOptions(
    [
      { key: 'name', label: 'Color name (for tokens)', type: 'text', default: 'brand' },
      {
        key: 'method',
        label: 'Method',
        type: 'segmented',
        options: [
          { value: 'oklch', label: 'Perceptual (OKLCH)' },
          { value: 'mix', label: 'Mix white/black' },
        ],
        default: 'oklch',
      },
      { key: 'anchor', label: 'Keep my exact color in the scale', type: 'checkbox', default: true, showIf: (v) => v.method === 'oklch' },
      { key: 'hue', label: 'Hue shift toward the ends', type: 'range', min: -40, max: 40, default: 0, unit: '°', showIf: (v) => v.method === 'oklch' },
      { key: 'chroma', label: 'Saturation', type: 'range', min: 40, max: 150, default: 100, unit: '%', showIf: (v) => v.method === 'oklch' },
      { key: 'format', label: 'Export format', type: 'select', options: [{ value: 'hex', label: 'HEX' }, { value: 'oklch', label: 'OKLCH' }, { value: 'rgb', label: 'RGB' }, { value: 'hsl', label: 'HSL' }], default: 'hex' },
    ],
    () => update(),
    { stack: true },
  );
  const scaleEl = h('div', { class: 'sh-scale' });
  const code = codePanel('Export');
  const tokenName = () => String(opts.values.name || 'brand').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'brand';

  function update() {
    const v = opts.values;
    const list = v.method === 'mix' ? mixScale(base) : shadeScale(base, { anchor: v.anchor, hueShift: v.hue, chroma: v.chroma / 100 });
    const baseHex = toHex(base);
    setChildren(
      scaleEl,
      list.map(({ step, color }) => {
        const hx = toHex(color);
        const cw = contrastRatio(color, WHITE);
        const ink = cw >= 4.5 ? '#ffffff' : readableOn(color);
        const cb = contrastRatio(color, BLACK);
        return h(
          'button',
          {
            type: 'button',
            class: 'sh-sw',
            dataset: { base: String(hx === baseHex) },
            title: `${hx} · ${cw.toFixed(2)}:1 on white · ${cb.toFixed(2)}:1 on black — click to copy`,
            onClick: async () => (await copyText(hx), toast(`Copied ${hx}`)),
          },
          h('i', { style: { background: hx, color: ink } }, cw >= 4.5 ? 'AA' : ''),
          h('b', null, String(step)),
          h('span', null, hx),
        );
      }),
    );
    const fmt = (c: RGBA) => (v.format === 'oklch' ? fmtOklch(c) : v.format === 'rgb' ? fmtRgb(c) : v.format === 'hsl' ? fmtHsl(c) : toHex(c));
    const n = tokenName();
    code.update([
      { label: 'CSS variables', code: `:root {\n${list.map((s) => `  --${n}-${s.step}: ${fmt(s.color)};`).join('\n')}\n}`, filename: `${n}-shades.css` },
      { label: 'Tailwind v4', code: `@theme {\n${list.map((s) => `  --color-${n}-${s.step}: ${fmt(s.color)};`).join('\n')}\n}`, filename: `${n}-shades.css` },
      { label: 'Tailwind v3', code: `// tailwind.config.js\nmodule.exports = {\n  theme: {\n    extend: {\n      colors: {\n        '${n}': {\n${list.map((s) => `          ${s.step}: '${fmt(s.color)}',`).join('\n')}\n        },\n      },\n    },\n  },\n};`, filename: `tailwind.${n}.js` },
      { label: 'SCSS', code: list.map((s) => `$${n}-${s.step}: ${fmt(s.color)};`).join('\n'), filename: `${n}-shades.scss` },
      { label: 'JSON', code: JSON.stringify({ [n]: Object.fromEntries(list.map((s) => [s.step, fmt(s.color)])) }, null, 2), filename: `${n}-shades.json`, plain: true },
    ]);
  }
  root.append(
    stack(
      sideLayout(
        panel('Base color', field1.el, h('div', { style: 'margin-top:14px' }, opts.el)),
        h('div', { class: 'tk-col' }, panel('Scale (click a swatch to copy)', scaleEl, h('div', { class: 'tk-hint', style: 'margin-top:10px' }, '“AA” marks shades dark enough for white text on them, or as text on white (contrast of 4.5:1 or more).')), code.el),
      ),
    ),
  );
  update();
};

export default mount;
