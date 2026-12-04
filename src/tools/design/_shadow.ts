/** Layered shadow editor shared by the box-shadow and text-shadow generators. */
import type { ToolMount } from '../types';
import { h, panel, stack, sideLayout, setChildren } from '../../lib/ui';
import { renderOptions, type OptionSpec, type OptionValues } from '../../lib/options';
import { ensureStyles, codePanel, stage, presetChips, layerEditor, applyValues, px } from './_css';
import { rgbaCss } from './_color';

type Layer = OptionValues & { x: number; y: number; blur: number; spread: number; color: string; opacity: number; inset: boolean };

const L = (x: number, y: number, blur: number, spread: number, color: string, opacity: number, inset = false): Layer => ({ x, y, blur, spread, color, opacity, inset });

export function layerCss(l: Layer, kind: 'box' | 'text'): string {
  const parts = [px(l.x), px(l.y), px(l.blur)];
  if (kind === 'box' && l.spread) parts.push(px(l.spread));
  const col = l.opacity >= 100 ? l.color : rgbaCss(l.color, l.opacity / 100);
  return (kind === 'box' && l.inset ? 'inset ' : '') + parts.join(' ') + ' ' + col;
}

const BOX_PRESETS: { name: string; layers: Layer[]; page?: OptionValues }[] = [
  { name: 'Soft', layers: [L(0, 10, 30, -12, '#0f172a', 28)] },
  { name: 'Smooth layered', layers: [L(0, 1, 1, 0, '#0f172a', 8), L(0, 2, 2, 0, '#0f172a', 8), L(0, 4, 4, 0, '#0f172a', 8), L(0, 8, 8, 0, '#0f172a', 8), L(0, 16, 16, 0, '#0f172a', 8)] },
  { name: 'Elevation 1', layers: [L(0, 1, 3, 0, '#000000', 12), L(0, 1, 2, 0, '#000000', 24)] },
  { name: 'Elevation 3', layers: [L(0, 10, 20, 0, '#000000', 19), L(0, 6, 6, 0, '#000000', 23)] },
  { name: 'Elevation 5', layers: [L(0, 19, 38, 0, '#000000', 30), L(0, 15, 12, 0, '#000000', 22)] },
  { name: 'Floating', layers: [L(0, 30, 60, -15, '#1e1b4b', 35)] },
  { name: 'Sharp', layers: [L(6, 6, 0, 0, '#111827', 100)] },
  { name: 'Inner', layers: [L(0, 2, 6, 0, '#000000', 22, true)] },
  { name: 'Glow', layers: [L(0, 0, 0, 1, '#6d5efc', 30), L(0, 0, 24, 2, '#6d5efc', 55)] },
  { name: 'Ring', layers: [L(0, 0, 0, 3, '#6d5efc', 100), L(0, 0, 0, 6, '#c4bdfd', 100)] },
];
const TEXT_PRESETS: { name: string; layers: Layer[]; page?: OptionValues }[] = [
  { name: 'Soft', layers: [L(0, 2, 8, 0, '#000000', 30)] },
  { name: 'Hard', layers: [L(3, 3, 0, 0, '#111827', 100)] },
  { name: 'Neon', layers: [L(0, 0, 4, 0, '#ffffff', 100), L(0, 0, 10, 0, '#ff2bd6', 100), L(0, 0, 20, 0, '#ff2bd6', 100), L(0, 0, 40, 0, '#ff2bd6', 100)], page: { text: '#ffffff', bg: '#120b1f' } },
  { name: 'Retro 3D', layers: [1, 2, 3, 4, 5, 6].map((i) => L(i, i, 0, 0, i % 2 ? '#f97316' : '#ea580c', 100)), page: { text: '#fde047', bg: '#1f2937' } },
  { name: 'Outline', layers: [L(-2, -2, 0, 0, '#111827', 100), L(2, -2, 0, 0, '#111827', 100), L(-2, 2, 0, 0, '#111827', 100), L(2, 2, 0, 0, '#111827', 100)], page: { text: '#ffffff', bg: '#e0e7ff' } },
  { name: 'Long shadow', layers: Array.from({ length: 12 }, (_, i) => L(i + 1, i + 1, 0, 0, '#4338ca', 100 - i * 6)), page: { text: '#ffffff', bg: '#6366f1' } },
  { name: 'Emboss', layers: [L(-1, -1, 0, 0, '#ffffff', 70), L(1, 1, 0, 0, '#000000', 25)], page: { text: '#d4d4d8', bg: '#d4d4d8' } },
  { name: 'Glitch', layers: [L(-3, 0, 0, 0, '#00e5ff', 100), L(3, 0, 0, 0, '#ff0055', 100)], page: { text: '#ffffff', bg: '#0b0b12' } },
  { name: 'Fire', layers: [L(0, -2, 4, 0, '#ffd166', 100), L(0, -6, 10, 0, '#ff9f1c', 100), L(0, -12, 20, 0, '#ef476f', 100)], page: { text: '#ffffff', bg: '#111111' } },
];

export function shadowTool(kind: 'box' | 'text'): ToolMount {
  return (root) => {
    ensureStyles();
    const isBox = kind === 'box';
    const layerSpecs: OptionSpec[] = [
      { key: 'x', label: 'Horizontal offset', type: 'range', min: -100, max: 100, default: 0, unit: 'px' },
      { key: 'y', label: 'Vertical offset', type: 'range', min: -100, max: 100, default: 10, unit: 'px' },
      { key: 'blur', label: 'Blur', type: 'range', min: 0, max: 150, default: 30, unit: 'px' },
      ...(isBox ? ([{ key: 'spread', label: 'Spread', type: 'range', min: -80, max: 80, default: 0, unit: 'px' }] as OptionSpec[]) : []),
      { key: 'color', label: 'Color', type: 'color', default: '#0f172a' },
      { key: 'opacity', label: 'Opacity', type: 'range', min: 0, max: 100, default: 30, unit: '%' },
      ...(isBox ? ([{ key: 'inset', label: 'Inset (inner shadow)', type: 'checkbox', default: false }] as OptionSpec[]) : []),
    ];
    const pageSpecs: OptionSpec[] = isBox
      ? [
          { key: 'box', label: 'Box color', type: 'color', default: '#ffffff' },
          { key: 'bg', label: 'Page color', type: 'color', default: '#eef0f6' },
          { key: 'radius', label: 'Corner radius', type: 'range', min: 0, max: 120, default: 18, unit: 'px' },
          { key: 'size', label: 'Box size', type: 'range', min: 80, max: 280, default: 200, unit: 'px' },
        ]
      : [
          { key: 'sample', label: 'Preview text', type: 'text', default: 'Shadow' },
          { key: 'text', label: 'Text color', type: 'color', default: '#1f2937' },
          { key: 'bg', label: 'Background', type: 'color', default: '#f4f4f7' },
          { key: 'size', label: 'Font size', type: 'range', min: 16, max: 160, default: 88, unit: 'px' },
          { key: 'weight', label: 'Weight', type: 'select', options: ['400', '600', '800', '900'], default: '800' },
        ];
    const presets = isBox ? BOX_PRESETS : TEXT_PRESETS;
    const st = stage({ bg: 'none', height: 340, switcher: false });
    const code = codePanel('CSS');
    const page = renderOptions(pageSpecs, () => refresh(), { stack: true });
    const editor = layerEditor<Layer>({
      specs: layerSpecs,
      layers: presets[0].layers,
      make: (prev) => ({ ...(prev ?? L(0, 10, 30, 0, '#0f172a', 30)), y: (prev?.y ?? 0) + 4 }),
      label: (l) => layerCss(l, kind),
      swatch: (l) => rgbaCss(l.color, l.opacity / 100),
      onChange: () => refresh(),
      max: 16,
      noun: 'shadow',
    });
    const target = isBox ? h('div', { style: 'display:grid;place-items:center;color:var(--text-3);font-size:.85rem' }) : h('div', { style: 'text-align:center;line-height:1.1;overflow-wrap:anywhere;max-width:100%' });
    setChildren(st.inner, target);

    function refresh() {
      const v = page.values;
      const value = editor.layers.map((l) => layerCss(l, kind)).join(',\n    ');
      const flat = editor.layers.map((l) => layerCss(l, kind)).join(', ');
      st.el.style.background = v.bg;
      if (isBox) {
        Object.assign(target.style, { width: v.size + 'px', height: v.size + 'px', background: v.box, borderRadius: v.radius + 'px', boxShadow: flat });
      } else {
        target.textContent = v.sample || 'Shadow';
        Object.assign(target.style, { color: v.text, fontSize: v.size + 'px', fontWeight: v.weight, textShadow: flat });
      }
      const prop = isBox ? 'box-shadow' : 'text-shadow';
      const tw = (isBox ? 'shadow' : '[text-shadow') + '-[' + flat.replace(/,\s*/g, ',').replace(/ /g, '_') + ']' + (isBox ? '' : ']');
      code.update([
        { label: 'CSS', code: `.element {\n  ${prop}: ${editor.layers.length > 1 ? '\n    ' : ''}${value};\n}`, filename: `${prop}.css` },
        { label: 'Tailwind', code: isBox ? tw : `[text-shadow:${flat.replace(/,\s*/g, ',').replace(/ /g, '_')}]`, filename: '', plain: true },
        { label: 'Value only', code: flat, filename: '', plain: true },
      ]);
    }

    const presetEl = presetChips(
      presets.map((p) => ({ name: p.name, values: { layers: p.layers, page: p.page } })),
      (p) => {
        if (p.values.page) applyValues(page, p.values.page, false);
        else if (!isBox) applyValues(page, { text: '#1f2937', bg: '#f4f4f7' }, false);
        editor.set(p.values.layers);
      },
    );
    root.append(
      stack(
        sideLayout(
          h('div', { class: 'tk-col' }, panel(isBox ? 'Shadow layers' : 'Text shadow layers', editor.el)),
          h('div', { class: 'tk-col' }, panel('Preview', st.el), code.el, panel('Presets', presetEl), panel('Preview settings', page.el)),
        ),
      ),
    );
    refresh();
  };
}
