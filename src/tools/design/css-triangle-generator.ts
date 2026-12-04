import { h, setChildren } from '../../lib/ui';
import { cssGenerator } from './_css';

type Dir = 'top' | 'right' | 'bottom' | 'left' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

function borderRules(d: Dir, w: number, hh: number, c: string): string[] {
  const t = 'transparent';
  const half = (v: number) => Math.round((v / 2) * 100) / 100;
  switch (d) {
    case 'top':
      return [`border-left: ${half(w)}px solid ${t};`, `border-right: ${half(w)}px solid ${t};`, `border-bottom: ${hh}px solid ${c};`];
    case 'bottom':
      return [`border-left: ${half(w)}px solid ${t};`, `border-right: ${half(w)}px solid ${t};`, `border-top: ${hh}px solid ${c};`];
    case 'left':
      return [`border-top: ${half(hh)}px solid ${t};`, `border-bottom: ${half(hh)}px solid ${t};`, `border-right: ${w}px solid ${c};`];
    case 'right':
      return [`border-top: ${half(hh)}px solid ${t};`, `border-bottom: ${half(hh)}px solid ${t};`, `border-left: ${w}px solid ${c};`];
    case 'top-left':
      return [`border-top: ${hh}px solid ${c};`, `border-right: ${w}px solid ${t};`];
    case 'top-right':
      return [`border-top: ${hh}px solid ${c};`, `border-left: ${w}px solid ${t};`];
    case 'bottom-left':
      return [`border-bottom: ${hh}px solid ${c};`, `border-right: ${w}px solid ${t};`];
    case 'bottom-right':
      return [`border-bottom: ${hh}px solid ${c};`, `border-left: ${w}px solid ${t};`];
  }
}
const CLIP: Record<Dir, string> = {
  top: 'polygon(50% 0, 100% 100%, 0 100%)',
  bottom: 'polygon(0 0, 100% 0, 50% 100%)',
  left: 'polygon(0 50%, 100% 0, 100% 100%)',
  right: 'polygon(0 0, 100% 50%, 0 100%)',
  'top-left': 'polygon(0 0, 100% 0, 0 100%)',
  'top-right': 'polygon(0 0, 100% 0, 100% 100%)',
  'bottom-left': 'polygon(0 0, 0 100%, 100% 100%)',
  'bottom-right': 'polygon(100% 0, 100% 100%, 0 100%)',
};

function rules(v: Record<string, any>): string[] {
  if (v.method === 'clip') return [`width: ${v.w}px;`, `height: ${v.h}px;`, `background: ${v.color};`, `clip-path: ${CLIP[v.dir as Dir]};`];
  return ['width: 0;', 'height: 0;', ...borderRules(v.dir, v.w, v.h, v.color)];
}

export default cssGenerator({
  options: [
    {
      key: 'dir',
      label: 'Direction',
      type: 'segmented',
      options: [
        { value: 'top-left', label: '↖' },
        { value: 'top', label: '↑' },
        { value: 'top-right', label: '↗' },
        { value: 'left', label: '←' },
        { value: 'right', label: '→' },
        { value: 'bottom-left', label: '↙' },
        { value: 'bottom', label: '↓' },
        { value: 'bottom-right', label: '↘' },
      ],
      default: 'top',
    },
    { key: 'w', label: 'Width', type: 'range', min: 4, max: 300, default: 120, unit: 'px' },
    { key: 'h', label: 'Height', type: 'range', min: 4, max: 300, default: 100, unit: 'px' },
    { key: 'color', label: 'Color', type: 'color', default: '#6d5efc' },
    {
      key: 'method',
      label: 'Technique',
      type: 'segmented',
      options: [
        { value: 'border', label: 'Border trick' },
        { value: 'clip', label: 'clip-path' },
      ],
      default: 'border',
      hint: 'clip-path also works with gradients and images.',
    },
  ],
  presets: [
    { name: 'Tooltip arrow', values: { dir: 'bottom', w: 16, h: 8, color: '#111827', method: 'border' }, swatch: '#111827' },
    { name: 'Play icon', values: { dir: 'right', w: 60, h: 70, color: '#ef4444', method: 'clip' }, swatch: '#ef4444' },
    { name: 'Equilateral', values: { dir: 'top', w: 120, h: 104, color: '#6d5efc', method: 'border' }, swatch: '#6d5efc' },
    { name: 'Corner ribbon', values: { dir: 'top-right', w: 80, h: 80, color: '#f59e0b', method: 'border' }, swatch: '#f59e0b' },
  ],
  stageHeight: 320,
  render: (inner, v) => {
    const el = h('div');
    el.style.cssText = rules(v).join('');
    setChildren(inner, el);
  },
  code: (v) => [{ label: 'CSS', code: `.triangle {\n${rules(v).map((r) => '  ' + r).join('\n')}\n}`, filename: 'triangle.css' }],
});
