import { h, setChildren } from '../../lib/ui';
import { cssGenerator } from './_css';
import { parseColor, toHex, readableOn } from './_color';

/** Lighten (lum > 0) or darken (lum < 0) by scaling each channel, like neumorphism tools do. */
function shade(hex: string, lum: number): string {
  const c = parseColor(hex) ?? { r: 224, g: 229, b: 236, a: 1 };
  const f = (v: number) => Math.min(255, Math.max(0, Math.round(v + v * lum)));
  return toHex({ r: f(c.r), g: f(c.g), b: f(c.b), a: 1 });
}

const LIGHT: Record<string, { dx: number; dy: number; angle: number }> = {
  'top-left': { dx: 1, dy: 1, angle: 145 },
  'top-right': { dx: -1, dy: 1, angle: 225 },
  'bottom-right': { dx: -1, dy: -1, angle: 315 },
  'bottom-left': { dx: 1, dy: -1, angle: 45 },
};

function build(v: Record<string, any>) {
  const d = v.distance;
  const L = LIGHT[v.light] ?? LIGHT['top-left'];
  const dark = shade(v.color, -v.intensity / 100);
  const light = shade(v.color, v.intensity / 100);
  const ox = L.dx * d;
  const oy = L.dy * d;
  const inset = v.shape === 'pressed' ? 'inset ' : '';
  const shadow = `${inset}${ox}px ${oy}px ${v.blur}px ${dark}, ${inset}${-ox}px ${-oy}px ${v.blur}px ${light}`;
  let background = v.color;
  if (v.shape === 'concave') background = `linear-gradient(${L.angle}deg, ${shade(v.color, -0.07)}, ${shade(v.color, 0.07)})`;
  if (v.shape === 'convex') background = `linear-gradient(${L.angle}deg, ${shade(v.color, 0.07)}, ${shade(v.color, -0.07)})`;
  return { shadow, background };
}

export default cssGenerator({
  options: [
    { key: 'color', label: 'Color', type: 'color', default: '#e0e5ec' },
    { key: 'size', label: 'Size', type: 'range', min: 60, max: 300, default: 200, unit: 'px' },
    { key: 'radius', label: 'Radius', type: 'range', min: 0, max: 150, default: 40, unit: 'px' },
    { key: 'distance', label: 'Distance', type: 'range', min: 2, max: 50, default: 18, unit: 'px' },
    { key: 'intensity', label: 'Intensity', type: 'range', min: 1, max: 40, default: 15, unit: '%' },
    { key: 'blur', label: 'Blur', type: 'range', min: 0, max: 100, default: 36, unit: 'px' },
    {
      key: 'shape',
      label: 'Shape',
      type: 'segmented',
      options: [
        { value: 'flat', label: 'Flat' },
        { value: 'concave', label: 'Concave' },
        { value: 'convex', label: 'Convex' },
        { value: 'pressed', label: 'Pressed' },
      ],
      default: 'flat',
    },
    {
      key: 'light',
      label: 'Light source',
      type: 'segmented',
      options: [
        { value: 'top-left', label: '↖' },
        { value: 'top-right', label: '↗' },
        { value: 'bottom-left', label: '↙' },
        { value: 'bottom-right', label: '↘' },
      ],
      default: 'top-left',
    },
  ],
  presets: [
    { name: 'Classic', values: { color: '#e0e5ec', distance: 18, intensity: 15, blur: 36, shape: 'flat' }, swatch: '#e0e5ec' },
    { name: 'Pressed', values: { color: '#e0e5ec', distance: 10, intensity: 15, blur: 20, shape: 'pressed' }, swatch: '#d1d9e6' },
    { name: 'Soft blue', values: { color: '#dde7f3', distance: 14, intensity: 12, blur: 30, shape: 'convex' }, swatch: '#dde7f3' },
    { name: 'Warm', values: { color: '#f0e6dc', distance: 16, intensity: 14, blur: 32, shape: 'concave' }, swatch: '#f0e6dc' },
    { name: 'Dark', values: { color: '#2b2f38', distance: 14, intensity: 30, blur: 28, shape: 'flat' }, swatch: '#2b2f38' },
  ],
  stageHeight: 380,
  stageSwitcher: false,
  render: (inner, v, stageEl) => {
    const { shadow, background } = build(v);
    stageEl.style.background = v.color;
    setChildren(
      inner,
      h(
        'div',
        {
          style: {
            width: v.size + 'px',
            height: v.size + 'px',
            borderRadius: v.radius + 'px',
            background,
            boxShadow: shadow,
            display: 'grid',
            placeItems: 'center',
            color: readableOn(parseColor(v.color)!) === '#000000' ? 'rgba(0,0,0,.35)' : 'rgba(255,255,255,.4)',
            fontWeight: '700',
          },
        },
        'Soft UI',
      ),
    );
  },
  code: (v) => {
    const { shadow, background } = build(v);
    return [
      {
        label: 'CSS',
        code: `.neumorphic {\n  width: ${v.size}px;\n  height: ${v.size}px;\n  border-radius: ${v.radius}px;\n  background: ${background};\n  box-shadow: ${shadow.replace(', ', ',\n              ')};\n}\n\n/* The page behind the element should use the same color */\nbody {\n  background: ${v.color};\n}`,
        filename: 'neumorphism.css',
      },
    ];
  },
});
