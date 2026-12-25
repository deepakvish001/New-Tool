import { h, setChildren } from '../../lib/ui';
import { cssGenerator } from './_css';

const FONTS: { value: string; label: string }[] = [
  { value: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif", label: 'System sans' },
  { value: "'Inter Variable', Inter, system-ui, sans-serif", label: 'Inter' },
  { value: "Georgia, 'Times New Roman', serif", label: 'Georgia (serif)' },
  { value: "'Trebuchet MS', Helvetica, sans-serif", label: 'Trebuchet' },
  { value: "Impact, 'Arial Black', sans-serif", label: 'Impact' },
  { value: "'JetBrains Mono Variable', ui-monospace, monospace", label: 'Monospace' },
];

function gradient(v: Record<string, any>) {
  const colors = [v.c1, v.c2, ...(v.three ? [v.c3] : [])];
  const list = v.animate ? [...colors, colors[0]] : colors;
  return `linear-gradient(${v.angle}deg, ${list.join(', ')})`;
}

export default cssGenerator({
  options: [
    { key: 'text', label: 'Text', type: 'text', default: 'Gradient Text' },
    { key: 'c1', label: 'Color 1', type: 'color', default: '#6d5efc' },
    { key: 'c2', label: 'Color 2', type: 'color', default: '#ec4899' },
    { key: 'three', label: 'Add a third color', type: 'checkbox', default: true },
    { key: 'c3', label: 'Color 3', type: 'color', default: '#f59e0b', showIf: (v) => v.three },
    { key: 'angle', label: 'Angle', type: 'range', min: 0, max: 360, default: 90, unit: '°' },
    { key: 'size', label: 'Font size', type: 'range', min: 16, max: 140, default: 72, unit: 'px' },
    { key: 'weight', label: 'Weight', type: 'select', options: ['400', '500', '600', '700', '800', '900'], default: '800' },
    { key: 'font', label: 'Font', type: 'select', options: FONTS, default: FONTS[0].value },
    { key: 'animate', label: 'Animated shimmer', type: 'checkbox', default: false },
    { key: 'speed', label: 'Animation speed', type: 'range', min: 1, max: 12, default: 4, unit: 's', showIf: (v) => v.animate },
  ],
  presets: [
    { name: 'Sunset', values: { c1: '#f97316', c2: '#ec4899', c3: '#8b5cf6', three: true }, swatch: 'linear-gradient(90deg,#f97316,#ec4899,#8b5cf6)' },
    { name: 'Ocean', values: { c1: '#06b6d4', c2: '#3b82f6', three: false }, swatch: 'linear-gradient(90deg,#06b6d4,#3b82f6)' },
    { name: 'Lime', values: { c1: '#84cc16', c2: '#14b8a6', three: false }, swatch: 'linear-gradient(90deg,#84cc16,#14b8a6)' },
    { name: 'Gold', values: { c1: '#b45309', c2: '#fde68a', c3: '#b45309', three: true }, swatch: 'linear-gradient(90deg,#b45309,#fde68a,#b45309)' },
    { name: 'Rainbow', values: { c1: '#ef4444', c2: '#22c55e', c3: '#3b82f6', three: true, animate: true }, swatch: 'linear-gradient(90deg,#ef4444,#22c55e,#3b82f6)' },
  ],
  stageHeight: 280,
  render: (inner, v) => {
    let styleEl = document.head.querySelector('style[data-ds="gtext-live"]') as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = h('style', { 'data-ds': 'gtext-live' });
      document.head.append(styleEl);
    }
    styleEl.textContent = `@keyframes gtext-live{to{background-position:200% center}}`;
    const el = h('div', {
      style: {
        backgroundImage: gradient(v),
        backgroundSize: v.animate ? '200% auto' : '100% 100%',
        webkitBackgroundClip: 'text',
        backgroundClip: 'text',
        color: 'transparent',
        webkitTextFillColor: 'transparent',
        fontSize: v.size + 'px',
        fontWeight: v.weight,
        fontFamily: v.font,
        lineHeight: '1.15',
        textAlign: 'center',
        overflowWrap: 'anywhere',
        animation: v.animate ? `gtext-live ${v.speed}s linear infinite` : 'none',
      },
    });
    el.textContent = v.text || 'Gradient Text';
    setChildren(inner, el);
  },
  code: (v) => {
    const lines = [
      `  background: ${gradient(v)};`,
      v.animate ? '  background-size: 200% auto;' : '',
      '  -webkit-background-clip: text;',
      '  background-clip: text;',
      '  color: transparent;',
      '  -webkit-text-fill-color: transparent;',
      `  font-size: ${v.size}px;`,
      `  font-weight: ${v.weight};`,
      v.animate ? `  animation: text-shimmer ${v.speed}s linear infinite;` : '',
    ].filter(Boolean);
    let css = `.gradient-text {\n${lines.join('\n')}\n}`;
    if (v.animate) css += `\n\n@keyframes text-shimmer {\n  to { background-position: 200% center; }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .gradient-text { animation: none; }\n}`;
    return [
      { label: 'CSS', code: css, filename: 'gradient-text.css' },
      {
        label: 'Tailwind',
        code:
          `bg-[${gradient(v).replace(/, /g, ',')}] bg-clip-text text-transparent` +
          (v.animate ? ` bg-[length:200%_auto] animate-[text-shimmer_${v.speed}s_linear_infinite] motion-reduce:animate-none\n\n/* Add this to your CSS file */\n@keyframes text-shimmer {\n  to { background-position: 200% center; }\n}` : ''),
        filename: '',
        plain: true,
      },
    ];
  },
});
