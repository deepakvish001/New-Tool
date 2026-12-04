import { h, setChildren } from '../../lib/ui';
import { cssGenerator, n3 } from './_css';
import { rgbaCss } from './_color';

const SCENES: Record<string, string> = {
  blobs:
    'radial-gradient(circle at 20% 25%, #ff7eb3 0 18%, transparent 19%), radial-gradient(circle at 80% 70%, #6d5efc 0 22%, transparent 23%), radial-gradient(circle at 65% 15%, #ffd166 0 10%, transparent 11%), linear-gradient(135deg, #1e1b4b, #312e81)',
  sunset: 'linear-gradient(135deg, #ff512f 0%, #f09819 45%, #ffd194 100%)',
  ocean: 'radial-gradient(circle at 30% 70%, #38bdf8 0 20%, transparent 21%), radial-gradient(circle at 75% 30%, #a78bfa 0 16%, transparent 17%), linear-gradient(160deg, #0f172a, #0e7490)',
  aurora: 'radial-gradient(at 10% 20%, #00c9ff 0, transparent 50%), radial-gradient(at 90% 10%, #92fe9d 0, transparent 50%), radial-gradient(at 50% 90%, #f472b6 0, transparent 55%), #0b1020',
  light: 'radial-gradient(circle at 25% 30%, #fbcfe8 0 20%, transparent 21%), radial-gradient(circle at 75% 70%, #c7d2fe 0 24%, transparent 25%), #f8fafc',
};

export default cssGenerator({
  options: [
    { key: 'blur', label: 'Blur', type: 'range', min: 0, max: 40, default: 14, unit: 'px' },
    { key: 'opacity', label: 'Transparency (fill opacity)', type: 'range', min: 0, max: 100, default: 18, unit: '%' },
    { key: 'color', label: 'Glass tint', type: 'color', default: '#ffffff' },
    { key: 'saturate', label: 'Saturation', type: 'range', min: 100, max: 220, default: 160, unit: '%' },
    { key: 'border', label: 'Border opacity', type: 'range', min: 0, max: 100, default: 30, unit: '%' },
    { key: 'radius', label: 'Corner radius', type: 'range', min: 0, max: 48, default: 20, unit: 'px' },
    { key: 'shadow', label: 'Drop shadow', type: 'checkbox', default: true },
    {
      key: 'scene',
      label: 'Preview background',
      type: 'select',
      options: [
        { value: 'blobs', label: 'Colorful blobs' },
        { value: 'aurora', label: 'Aurora' },
        { value: 'ocean', label: 'Ocean' },
        { value: 'sunset', label: 'Sunset' },
        { value: 'light', label: 'Light pastel' },
      ],
      default: 'blobs',
    },
  ],
  presets: [
    { name: 'Frosted', values: { blur: 14, opacity: 18, color: '#ffffff', saturate: 160, border: 30 }, swatch: 'rgba(255,255,255,.6)' },
    { name: 'Clear', values: { blur: 6, opacity: 8, color: '#ffffff', saturate: 120, border: 45 }, swatch: 'rgba(255,255,255,.2)' },
    { name: 'Heavy', values: { blur: 30, opacity: 30, color: '#ffffff', saturate: 200, border: 20 }, swatch: '#e2e8f0' },
    { name: 'Dark glass', values: { blur: 16, opacity: 35, color: '#0f172a', saturate: 140, border: 15 }, swatch: '#0f172a' },
    { name: 'Violet tint', values: { blur: 12, opacity: 22, color: '#8b5cf6', saturate: 180, border: 30 }, swatch: '#8b5cf6' },
  ],
  stageHeight: 380,
  stageSwitcher: false,
  render: (inner, v, stageEl) => {
    stageEl.style.background = SCENES[v.scene] ?? SCENES.blobs;
    const card = h(
      'div',
      {
        style: {
          width: 'min(340px, 90%)',
          padding: '26px',
          color: v.color === '#ffffff' || v.scene !== 'light' ? '#ffffff' : '#111827',
          background: rgbaCss(v.color, v.opacity / 100),
          backdropFilter: `blur(${v.blur}px) saturate(${v.saturate}%)`,
          webkitBackdropFilter: `blur(${v.blur}px) saturate(${v.saturate}%)`,
          border: `1px solid ${rgbaCss('#ffffff', v.border / 100)}`,
          borderRadius: v.radius + 'px',
          boxShadow: v.shadow ? '0 8px 32px rgba(15, 23, 42, 0.25)' : 'none',
        },
      },
      h('div', { style: 'font-size:.8rem;opacity:.8;letter-spacing:.08em;text-transform:uppercase;font-weight:700' }, 'Glass card'),
      h('div', { style: 'font-size:1.5rem;font-weight:750;margin:6px 0 8px' }, 'Frosted glass UI'),
      h('div', { style: 'font-size:.92rem;opacity:.9;line-height:1.5' }, 'Backdrop blur makes whatever is behind this card soft and readable.'),
    );
    if (v.scene === 'light') card.style.color = '#111827';
    setChildren(inner, card);
  },
  code: (v) => {
    const filter = `blur(${v.blur}px) saturate(${v.saturate}%)`;
    const css = [
      `  background: ${rgbaCss(v.color, v.opacity / 100)};`,
      `  backdrop-filter: ${filter};`,
      `  -webkit-backdrop-filter: ${filter};`,
      v.border > 0 ? `  border: 1px solid ${rgbaCss('#ffffff', v.border / 100)};` : '',
      `  border-radius: ${v.radius}px;`,
      v.shadow ? '  box-shadow: 0 8px 32px rgba(15, 23, 42, 0.25);' : '',
    ].filter(Boolean);
    return [
      { label: 'CSS', code: `.glass {\n${css.join('\n')}\n}`, filename: 'glass.css' },
      {
        label: 'Tailwind',
        code: `bg-[${rgbaCss(v.color, v.opacity / 100).replace(/ /g, '')}] backdrop-blur-[${v.blur}px] backdrop-saturate-[${n3(v.saturate / 100, 2)}] ${v.border > 0 ? `border border-white/${v.border} ` : ''}rounded-[${v.radius}px]${v.shadow ? ' shadow-[0_8px_32px_rgba(15,23,42,0.25)]' : ''}`,
        filename: '',
        plain: true,
      },
    ];
  },
});
