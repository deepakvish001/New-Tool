import { h, setChildren } from '../../lib/ui';
import { cssGenerator, n3 } from './_css';
import { rgbaCss } from './_color';

type P = { fg: string; bg: string; s: number };
/** Each pattern returns CSS declarations (without selector). */
const PATTERNS: Record<string, { name: string; css: (p: P) => string[] }> = {
  polka: {
    name: 'Polka dots',
    css: ({ fg, bg, s }) => [
      `background-color: ${bg};`,
      `background-image: radial-gradient(${fg} 20%, transparent 21%), radial-gradient(${fg} 20%, transparent 21%);`,
      `background-size: ${s}px ${s}px;`,
      `background-position: 0 0, ${n3(s / 2)}px ${n3(s / 2)}px;`,
    ],
  },
  dots: {
    name: 'Dot grid',
    css: ({ fg, bg, s }) => [`background-color: ${bg};`, `background-image: radial-gradient(${fg} ${n3(Math.max(1, s * 0.08))}px, transparent ${n3(Math.max(1, s * 0.08) + 0.5)}px);`, `background-size: ${s}px ${s}px;`],
  },
  hstripes: {
    name: 'Horizontal stripes',
    css: ({ fg, bg, s }) => [`background: repeating-linear-gradient(0deg, ${fg} 0 ${n3(s / 2)}px, ${bg} ${n3(s / 2)}px ${s}px);`],
  },
  vstripes: {
    name: 'Vertical stripes',
    css: ({ fg, bg, s }) => [`background: repeating-linear-gradient(90deg, ${fg} 0 ${n3(s / 2)}px, ${bg} ${n3(s / 2)}px ${s}px);`],
  },
  diagonal: {
    name: 'Diagonal stripes',
    css: ({ fg, bg, s }) => [`background: repeating-linear-gradient(45deg, ${fg} 0 ${n3(s / 4)}px, ${bg} ${n3(s / 4)}px ${n3(s / 2)}px);`],
  },
  checker: {
    name: 'Checkerboard',
    css: ({ fg, bg, s }) => [`background: conic-gradient(${fg} 25%, ${bg} 0 50%, ${fg} 0 75%, ${bg} 0) 0 0 / ${s}px ${s}px;`],
  },
  diagchecks: {
    name: 'Diamond checks',
    css: ({ fg, bg, s }) => [
      `background-color: ${bg};`,
      `background-image: linear-gradient(45deg, ${fg} 25%, transparent 25%, transparent 75%, ${fg} 75%), linear-gradient(45deg, ${fg} 25%, transparent 25%, transparent 75%, ${fg} 75%);`,
      `background-size: ${s}px ${s}px;`,
      `background-position: 0 0, ${n3(s / 2)}px ${n3(s / 2)}px;`,
    ],
  },
  grid: {
    name: 'Grid lines',
    css: ({ fg, bg, s }) => [`background-color: ${bg};`, `background-image: linear-gradient(${fg} 1px, transparent 1px), linear-gradient(90deg, ${fg} 1px, transparent 1px);`, `background-size: ${s}px ${s}px;`],
  },
  graph: {
    name: 'Graph paper',
    css: ({ fg, bg, s }) => [
      `background-color: ${bg};`,
      `background-image: linear-gradient(${fg} 2px, transparent 2px), linear-gradient(90deg, ${fg} 2px, transparent 2px), linear-gradient(${rgbaCss(fg, 0.45)} 1px, transparent 1px), linear-gradient(90deg, ${rgbaCss(fg, 0.45)} 1px, transparent 1px);`,
      `background-size: ${s * 5}px ${s * 5}px, ${s * 5}px ${s * 5}px, ${s}px ${s}px, ${s}px ${s}px;`,
      `background-position: -2px -2px, -2px -2px, -1px -1px, -1px -1px;`,
    ],
  },
  zigzag: {
    name: 'Zigzag',
    css: ({ fg, bg, s }) => [
      `background-color: ${bg};`,
      `background-image: linear-gradient(135deg, ${fg} 25%, transparent 25%), linear-gradient(225deg, ${fg} 25%, transparent 25%), linear-gradient(315deg, ${fg} 25%, transparent 25%), linear-gradient(45deg, ${fg} 25%, transparent 25%);`,
      `background-position: -${n3(s / 2)}px 0, -${n3(s / 2)}px 0, 0 0, 0 0;`,
      `background-size: ${s}px ${s}px;`,
    ],
  },
  triangles: {
    name: 'Triangles',
    css: ({ fg, bg, s }) => [`background-color: ${bg};`, `background-image: linear-gradient(45deg, ${fg} 50%, transparent 50%);`, `background-size: ${s}px ${s}px;`],
  },
  rings: {
    name: 'Rings',
    css: ({ fg, bg, s }) => [`background-color: ${bg};`, `background-image: radial-gradient(circle, transparent 38%, ${fg} 39%, ${fg} 48%, transparent 49%);`, `background-size: ${s}px ${s}px;`],
  },
  cross: {
    name: 'Plus signs',
    css: ({ fg, bg, s }) => {
      const t = Math.max(2, s * 0.08);
      const [a, b, gap] = [n3((s - t) / 2), n3((s + t) / 2), n3(s * 0.25)];
      // Lines through the middle of each tile, cut off by a frame in the background color.
      const frame = `${bg} ${gap}px, transparent ${gap}px calc(100% - ${gap}px), ${bg} 0`;
      const line = `transparent ${a}px, ${fg} ${a}px ${b}px, transparent 0`;
      return [
        `background-color: ${bg};`,
        `background-image: linear-gradient(90deg, ${frame}), linear-gradient(${frame}), linear-gradient(90deg, ${line}), linear-gradient(${line});`,
        `background-size: ${s}px ${s}px;`,
      ];
    },
  },
  lined: {
    name: 'Lined paper',
    css: ({ fg, bg, s }) => [`background-color: ${bg};`, `background-image: linear-gradient(transparent ${s - 1}px, ${fg} ${s - 1}px);`, `background-size: 100% ${s}px;`],
  },
  bricks: {
    name: 'Bricks',
    css: ({ fg, bg, s }) => [
      `background-color: ${bg};`,
      `background-image: linear-gradient(${fg} 2px, transparent 2px), conic-gradient(from 270deg at 2px ${s}px, ${fg} 90deg, transparent 0), conic-gradient(from 270deg at 2px ${s}px, ${fg} 90deg, transparent 0);`,
      `background-size: ${s * 2}px ${s}px, ${s * 2}px ${s * 2}px, ${s * 2}px ${s * 2}px;`,
      `background-position: 0 0, 0 0, ${s}px ${s}px;`,
    ],
  },
  scales: {
    name: 'Scales',
    css: ({ fg, bg, s }) => [
      `background-color: ${bg};`,
      `background-image: radial-gradient(circle at 50% 100%, transparent 48%, ${fg} 49%, ${fg} 56%, transparent 57%), radial-gradient(circle at 50% 100%, transparent 48%, ${fg} 49%, ${fg} 56%, transparent 57%);`,
      `background-size: ${s}px ${n3(s / 2)}px;`,
      `background-position: 0 0, ${n3(s / 2)}px ${n3(s / 4)}px;`,
    ],
  },
};

const decls = (v: Record<string, any>) => {
  const fg = v.opacity < 100 ? rgbaCss(v.fg, v.opacity / 100) : v.fg;
  return (PATTERNS[v.pattern] ?? PATTERNS.polka).css({ fg, bg: v.bg, s: v.size });
};

export default cssGenerator({
  options: [
    { key: 'pattern', label: 'Pattern', type: 'select', options: Object.entries(PATTERNS).map(([value, p]) => ({ value, label: p.name })), default: 'polka' },
    { key: 'fg', label: 'Pattern color', type: 'color', default: '#6d5efc' },
    { key: 'bg', label: 'Background color', type: 'color', default: '#f4f2ff' },
    { key: 'size', label: 'Size', type: 'range', min: 6, max: 120, default: 32, unit: 'px' },
    { key: 'opacity', label: 'Pattern opacity', type: 'range', min: 5, max: 100, default: 100, unit: '%' },
  ],
  presets: Object.entries(PATTERNS)
    .slice(0, 16)
    .map(([value, p]) => ({ name: p.name, values: { pattern: value } })),
  stageHeight: 360,
  stageSwitcher: false,
  render: (inner, v, stageEl) => {
    stageEl.style.background = 'var(--surface-2)';
    const el = h('div', { style: 'width:100%;height:320px;border-radius:12px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.06)' });
    el.style.cssText += decls(v)
      .filter((d) => !d.startsWith('/*'))
      .join('');
    setChildren(inner, el);
  },
  code: (v) => [{ label: 'CSS', code: `.pattern {\n${decls(v).map((d) => '  ' + d).join('\n')}\n}`, filename: 'pattern.css' }],
});
