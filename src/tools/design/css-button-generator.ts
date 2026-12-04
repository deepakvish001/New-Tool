import { h, setChildren } from '../../lib/ui';
import { cssGenerator, ensureStyles } from './_css';
import { parseColor, toHex, mix, rgbaCss } from './_color';

const darken = (hex: string, t: number) => toHex(mix(parseColor(hex) ?? { r: 0, g: 0, b: 0, a: 1 }, { r: 0, g: 0, b: 0, a: 1 }, t));

function build(v: Record<string, any>) {
  const bg = v.fill === 'gradient' ? `linear-gradient(${v.angle}deg, ${v.bg}, ${v.bg2})` : v.fill === 'outline' ? 'transparent' : v.bg;
  const shadows: Record<string, string> = {
    none: '',
    soft: `0 4px 14px ${rgbaCss(v.bg, 0.35)}`,
    strong: `0 10px 25px -5px ${rgbaCss(v.bg, 0.55)}`,
    hard: `0 4px 0 ${darken(v.bg, 0.35)}`,
    glow: `0 0 0 3px ${rgbaCss(v.bg, 0.25)}, 0 0 24px ${rgbaCss(v.bg, 0.55)}`,
  };
  const base: string[] = [
    'display: inline-flex;',
    'align-items: center;',
    'justify-content: center;',
    `gap: 8px;`,
    `padding: ${v.py}px ${v.px}px;`,
    `font-family: ${v.font};`,
    `font-size: ${v.size}px;`,
    `font-weight: ${v.weight};`,
    v.upper ? 'text-transform: uppercase;' : '',
    v.spacing ? `letter-spacing: ${v.spacing / 100}em;` : '',
    `color: ${v.fill === 'outline' ? v.bg : v.text};`,
    `background: ${bg};`,
    v.borderW || v.fill === 'outline' ? `border: ${Math.max(v.borderW, v.fill === 'outline' ? 2 : 0)}px solid ${v.fill === 'outline' ? v.bg : v.border};` : 'border: 0;',
    `border-radius: ${v.radius}px;`,
    shadows[v.shadow] ? `box-shadow: ${shadows[v.shadow]};` : '',
    'cursor: pointer;',
    `transition: all ${v.speed}ms ease;`,
  ].filter(Boolean);
  const hover: string[] = [];
  if (v.hoverFx === 'darken') {
    if (v.fill === 'solid') hover.push(`background: ${darken(v.bg, 0.12)};`);
    else if (v.fill === 'outline') hover.push(`background: ${v.bg};`, `color: ${v.text};`);
    else hover.push('filter: brightness(0.92);');
  } else if (v.hoverFx === 'lift') hover.push('transform: translateY(-2px);', `box-shadow: 0 12px 24px -8px ${rgbaCss(v.bg, 0.6)};`);
  else if (v.hoverFx === 'grow') hover.push('transform: scale(1.05);');
  else if (v.hoverFx === 'glow') hover.push(`box-shadow: 0 0 0 4px ${rgbaCss(v.bg, 0.25)}, 0 0 28px ${rgbaCss(v.bg, 0.6)};`);
  const active = v.shadow === 'hard' ? ['transform: translateY(3px);', `box-shadow: 0 1px 0 ${darken(v.bg, 0.35)};`] : ['transform: translateY(1px) scale(0.98);'];
  return { base, hover, active };
}

export default cssGenerator({
  options: [
    { key: 'label', label: 'Button text', type: 'text', default: 'Get started' },
    {
      key: 'fill',
      label: 'Style',
      type: 'segmented',
      options: [
        { value: 'solid', label: 'Solid' },
        { value: 'gradient', label: 'Gradient' },
        { value: 'outline', label: 'Outline' },
      ],
      default: 'solid',
    },
    { key: 'bg', label: 'Main color', type: 'color', default: '#6d5efc' },
    { key: 'bg2', label: 'Gradient end color', type: 'color', default: '#ec4899', showIf: (v) => v.fill === 'gradient' },
    { key: 'angle', label: 'Gradient angle', type: 'range', min: 0, max: 360, default: 135, unit: '°', showIf: (v) => v.fill === 'gradient' },
    { key: 'text', label: 'Text color', type: 'color', default: '#ffffff' },
    { key: 'size', label: 'Font size', type: 'range', min: 11, max: 28, default: 16, unit: 'px' },
    { key: 'weight', label: 'Font weight', type: 'select', options: ['400', '500', '600', '700', '800'], default: '600' },
    {
      key: 'font',
      label: 'Font',
      type: 'select',
      options: [
        { value: 'inherit', label: 'Inherit from page' },
        { value: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif", label: 'System UI' },
        { value: "Georgia, 'Times New Roman', serif", label: 'Serif' },
        { value: 'ui-monospace, Menlo, Consolas, monospace', label: 'Monospace' },
      ],
      default: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    },
    { key: 'px', label: 'Horizontal padding', type: 'range', min: 4, max: 60, default: 24, unit: 'px' },
    { key: 'py', label: 'Vertical padding', type: 'range', min: 2, max: 30, default: 12, unit: 'px' },
    { key: 'radius', label: 'Corner radius', type: 'range', min: 0, max: 40, default: 10, unit: 'px' },
    { key: 'borderW', label: 'Border width', type: 'range', min: 0, max: 6, default: 0, unit: 'px' },
    { key: 'border', label: 'Border color', type: 'color', default: '#4c3fd6', showIf: (v) => v.borderW > 0 && v.fill !== 'outline' },
    {
      key: 'shadow',
      label: 'Shadow',
      type: 'select',
      options: [
        { value: 'none', label: 'None' },
        { value: 'soft', label: 'Soft' },
        { value: 'strong', label: 'Strong' },
        { value: 'hard', label: '3D (hard bottom)' },
        { value: 'glow', label: 'Glow' },
      ],
      default: 'soft',
    },
    {
      key: 'hoverFx',
      label: 'Hover effect',
      type: 'select',
      options: [
        { value: 'darken', label: 'Darken / fill' },
        { value: 'lift', label: 'Lift' },
        { value: 'grow', label: 'Grow' },
        { value: 'glow', label: 'Glow' },
        { value: 'none', label: 'None' },
      ],
      default: 'darken',
    },
    { key: 'upper', label: 'Uppercase', type: 'checkbox', default: false },
    { key: 'spacing', label: 'Letter spacing', type: 'range', min: 0, max: 20, default: 0, format: (x) => `${x / 100}em` },
    { key: 'speed', label: 'Transition', type: 'range', min: 0, max: 600, step: 10, default: 150, unit: 'ms' },
  ],
  presets: [
    { name: 'Primary', values: { fill: 'solid', bg: '#6d5efc', text: '#ffffff', radius: 10, shadow: 'soft', hoverFx: 'darken', borderW: 0, upper: false }, swatch: '#6d5efc' },
    { name: 'Pill gradient', values: { fill: 'gradient', bg: '#6d5efc', bg2: '#ec4899', text: '#ffffff', radius: 40, shadow: 'strong', hoverFx: 'lift', borderW: 0 }, swatch: 'linear-gradient(135deg,#6d5efc,#ec4899)' },
    { name: 'Outline', values: { fill: 'outline', bg: '#0f172a', text: '#ffffff', radius: 8, shadow: 'none', hoverFx: 'darken' }, swatch: '#0f172a' },
    { name: '3D', values: { fill: 'solid', bg: '#22c55e', text: '#ffffff', radius: 12, shadow: 'hard', hoverFx: 'darken', borderW: 0 }, swatch: '#22c55e' },
    { name: 'Neon', values: { fill: 'solid', bg: '#06b6d4', text: '#001014', radius: 6, shadow: 'glow', hoverFx: 'glow', upper: true, spacing: 8 }, swatch: '#06b6d4' },
    { name: 'Square dark', values: { fill: 'solid', bg: '#111827', text: '#f9fafb', radius: 0, shadow: 'none', hoverFx: 'lift', upper: true, spacing: 12, weight: '700' }, swatch: '#111827' },
  ],
  stageHeight: 260,
  render: (inner, v) => {
    const { base, hover, active } = build(v);
    ensureStyles({ id: 'btn-gen', css: '' });
    let styleEl = document.head.querySelector('style[data-ds="btn-gen-live"]') as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = h('style', { 'data-ds': 'btn-gen-live' });
      document.head.append(styleEl);
    }
    styleEl.textContent = `.btn-gen-prev{${base.join('')}}.btn-gen-prev:hover{${hover.join('')}}.btn-gen-prev:active{${active.join('')}}.btn-gen-prev:focus-visible{outline:2px solid ${v.bg};outline-offset:3px}`;
    setChildren(inner, h('button', { type: 'button', class: 'btn-gen-prev' }, v.label || 'Button'));
  },
  code: (v) => {
    const { base, hover, active } = build(v);
    const block = (sel: string, list: string[]) => (list.length ? `${sel} {\n${list.map((r) => '  ' + r).join('\n')}\n}` : '');
    const css = [
      block('.button', base),
      block('.button:hover', hover),
      block('.button:active', active),
      block('.button:focus-visible', [`outline: 2px solid ${v.bg};`, 'outline-offset: 3px;']),
    ]
      .filter(Boolean)
      .join('\n\n');
    const label = String(v.label || 'Button').replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]!);
    return [
      { label: 'CSS', code: css, filename: 'button.css' },
      { label: 'HTML', code: `<button class="button" type="button">${label}</button>`, filename: '', plain: true },
    ];
  },
});
