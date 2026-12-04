import { h, setChildren } from '../../lib/ui';
import { cssGenerator } from './_css';

function noiseSvg(v: Record<string, any>) {
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${v.tile} ${v.tile}'><filter id='n'><feTurbulence type='${v.kind}' baseFrequency='${v.freq}' numOctaves='${v.octaves}' stitchTiles='stitch'/>${v.mono ? "<feColorMatrix type='saturate' values='0'/>" : ''}</filter><rect width='100%' height='100%' filter='url(%23n)' opacity='${(v.amount / 100).toFixed(2)}'/></svg>`;
}
const dataUri = (svg: string) => `url("data:image/svg+xml,${svg.replace(/</g, '%3C').replace(/>/g, '%3E').replace(/"/g, "'")}")`;

function base(v: Record<string, any>) {
  if (v.base === 'solid') return v.c1;
  if (v.base === 'radial') return `radial-gradient(circle at 30% 20%, ${v.c1}, ${v.c2})`;
  return `linear-gradient(${v.angle}deg, ${v.c1}, ${v.c2})`;
}

export default cssGenerator({
  options: [
    {
      key: 'base',
      label: 'Base',
      type: 'segmented',
      options: [
        { value: 'linear', label: 'Gradient' },
        { value: 'radial', label: 'Radial' },
        { value: 'solid', label: 'Solid' },
      ],
      default: 'linear',
    },
    { key: 'c1', label: 'Color 1', type: 'color', default: '#6d5efc' },
    { key: 'c2', label: 'Color 2', type: 'color', default: '#ff7eb3', showIf: (v) => v.base !== 'solid' },
    { key: 'angle', label: 'Angle', type: 'range', min: 0, max: 360, default: 135, unit: '°', showIf: (v) => v.base === 'linear' },
    { key: 'amount', label: 'Grain strength', type: 'range', min: 0, max: 100, default: 45, unit: '%' },
    { key: 'freq', label: 'Grain size (frequency)', type: 'range', min: 0.2, max: 2, step: 0.05, default: 0.8, hint: 'Higher = finer grain' },
    { key: 'octaves', label: 'Detail (octaves)', type: 'range', min: 1, max: 6, default: 4 },
    {
      key: 'kind',
      label: 'Noise type',
      type: 'segmented',
      options: [
        { value: 'fractalNoise', label: 'Fractal' },
        { value: 'turbulence', label: 'Turbulence' },
      ],
      default: 'fractalNoise',
    },
    {
      key: 'blend',
      label: 'Blend mode',
      type: 'select',
      options: ['overlay', 'soft-light', 'multiply', 'screen', 'normal'],
      default: 'overlay',
    },
    { key: 'mono', label: 'Monochrome grain', type: 'checkbox', default: true },
    { key: 'tile', label: 'Tile size', type: 'range', min: 100, max: 500, step: 10, default: 250, unit: 'px' },
  ],
  presets: [
    { name: 'Grainy gradient', values: { base: 'linear', c1: '#6d5efc', c2: '#ff7eb3', amount: 45, freq: 0.8, blend: 'overlay' }, swatch: 'linear-gradient(135deg,#6d5efc,#ff7eb3)' },
    { name: 'Film grain', values: { base: 'solid', c1: '#1f2937', amount: 35, freq: 1.2, blend: 'screen', octaves: 3 }, swatch: '#1f2937' },
    { name: 'Paper', values: { base: 'solid', c1: '#f5f0e6', amount: 40, freq: 0.9, blend: 'multiply', octaves: 5 }, swatch: '#f5f0e6' },
    { name: 'Sunset glow', values: { base: 'radial', c1: '#ffd166', c2: '#ef476f', amount: 50, freq: 0.7, blend: 'soft-light' }, swatch: 'radial-gradient(#ffd166,#ef476f)' },
    { name: 'Concrete', values: { base: 'solid', c1: '#9ca3af', amount: 70, freq: 0.5, blend: 'overlay', kind: 'turbulence', octaves: 6 }, swatch: '#9ca3af' },
  ],
  stageHeight: 360,
  stageSwitcher: false,
  render: (inner, v, stageEl) => {
    stageEl.style.background = 'var(--surface-2)';
    setChildren(
      inner,
      h('div', {
        style: {
          width: '100%',
          height: '300px',
          borderRadius: '14px',
          background: `${dataUri(noiseSvg(v))}, ${base(v)}`,
          backgroundBlendMode: `${v.blend}, normal`,
          backgroundSize: `${v.tile}px ${v.tile}px, cover`,
        },
      }),
    );
  },
  code: (v) => [
    {
      label: 'CSS',
      code: `.grainy {\n  background:\n    ${dataUri(noiseSvg(v))},\n    ${base(v)};\n  background-size: ${v.tile}px ${v.tile}px, cover;\n  background-blend-mode: ${v.blend}, normal;\n}`,
      filename: 'grain.css',
      wrap: true,
    },
    { label: 'SVG only', code: noiseSvg(v).replace(/%23/g, '#'), filename: 'noise.svg', wrap: true, plain: true },
  ],
});
