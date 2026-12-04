import { h, setChildren, button, downloadText } from '../../lib/ui';
import { cssGenerator, ensureStyles, rng } from './_css';

function radiusFor(seed: number, randomness: number) {
  const r = rng(seed);
  const spread = 10 + randomness * 0.4;
  const v = () => Math.round(Math.min(92, Math.max(8, 50 + (r() * 2 - 1) * spread)));
  const [a, b, c, d] = [v(), v(), v(), v()];
  return `${a}% ${100 - a}% ${b}% ${100 - b}% / ${c}% ${d}% ${100 - d}% ${100 - c}%`;
}

/** Smooth closed SVG path through points around a circle (Catmull-Rom -> cubic Bezier). */
function blobPath(seed: number, points: number, randomness: number, size = 200): string {
  const r = rng(seed);
  const cx = size / 2;
  const R = size * 0.42;
  const pts: [number, number][] = [];
  for (let i = 0; i < points; i++) {
    const ang = (i / points) * Math.PI * 2;
    const rad = R * (1 - (randomness / 100) * 0.55 * r());
    pts.push([cx + Math.cos(ang) * rad, cx + Math.sin(ang) * rad]);
  }
  const n = pts.length;
  const f = (v: number) => Math.round(v * 10) / 10;
  let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${f(c1[0])},${f(c1[1])} ${f(c2[0])},${f(c2[1])} ${f(p2[0])},${f(p2[1])}`;
  }
  return d + 'Z';
}

function svgCode(v: Record<string, any>) {
  const fill = v.gradient ? 'url(#blob-gradient)' : v.color1;
  const defs = v.gradient
    ? `<defs><linearGradient id="blob-gradient" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${v.color1}"/><stop offset="100%" stop-color="${v.color2}"/></linearGradient></defs>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="${v.size}" height="${v.size}">${defs}<path fill="${fill}" d="${blobPath(v.seed, v.points, v.randomness)}"/></svg>`;
}

let lastSvg = '';

export default cssGenerator({
  options: [
    {
      key: 'mode',
      label: 'Output',
      type: 'segmented',
      options: [
        { value: 'css', label: 'CSS (border-radius)' },
        { value: 'svg', label: 'SVG path' },
      ],
      default: 'css',
    },
    { key: 'seed', label: 'Shape', type: 'range', min: 1, max: 999, default: 42, format: (x) => `#${x}` },
    { key: 'randomness', label: 'Randomness', type: 'range', min: 0, max: 100, default: 55, unit: '%' },
    { key: 'points', label: 'Complexity (points)', type: 'range', min: 3, max: 14, default: 7, showIf: (v) => v.mode === 'svg' },
    { key: 'size', label: 'Size', type: 'range', min: 80, max: 320, default: 260, unit: 'px' },
    { key: 'gradient', label: 'Gradient fill', type: 'checkbox', default: true },
    { key: 'color1', label: 'Color', type: 'color', default: '#6d5efc' },
    { key: 'color2', label: 'Second color', type: 'color', default: '#ff7eb3', showIf: (v) => v.gradient },
    { key: 'animate', label: 'Morph animation', type: 'checkbox', default: false, showIf: (v) => v.mode === 'css' },
    { key: 'duration', label: 'Animation duration', type: 'range', min: 2, max: 20, default: 8, unit: 's', showIf: (v) => v.mode === 'css' && v.animate },
  ],
  random: () => ({ seed: 1 + Math.floor(Math.random() * 998) }),
  stageHeight: 380,
  render: (inner, v) => {
    const fill = v.gradient ? `linear-gradient(135deg, ${v.color1}, ${v.color2})` : v.color1;
    if (v.mode === 'svg') {
      lastSvg = svgCode(v);
      const img = h('img', { src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(lastSvg), alt: 'Blob preview', width: v.size, height: v.size });
      setChildren(
        inner,
        h(
          'div',
          { style: 'display:flex;flex-direction:column;align-items:center;gap:12px' },
          img,
          button('Download SVG', { size: 'sm', icon: 'download', onClick: () => downloadText(lastSvg, 'blob.svg', 'image/svg+xml') }),
        ),
      );
      return;
    }
    const css = radiusFor(v.seed, v.randomness);
    let styleEl = document.head.querySelector('style[data-ds="blob-live"]') as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = h('style', { 'data-ds': 'blob-live' });
      document.head.append(styleEl);
    }
    styleEl.textContent = v.animate
      ? `@keyframes blob-live-morph{0%,100%{border-radius:${css}}33%{border-radius:${radiusFor(v.seed + 1, v.randomness)}}66%{border-radius:${radiusFor(v.seed + 2, v.randomness)}}}.blob-live{animation:blob-live-morph ${v.duration}s ease-in-out infinite}`
      : '';
    ensureStyles();
    setChildren(inner, h('div', { class: 'blob-live', style: { width: v.size + 'px', height: v.size + 'px', background: fill, borderRadius: css } }));
  },
  code: (v) => {
    const fill = v.gradient ? `linear-gradient(135deg, ${v.color1}, ${v.color2})` : v.color1;
    if (v.mode === 'svg') return [{ label: 'SVG', code: svgCode(v), filename: 'blob.svg', wrap: true }];
    const css = radiusFor(v.seed, v.randomness);
    let out = `.blob {\n  width: ${v.size}px;\n  height: ${v.size}px;\n  background: ${fill};\n  border-radius: ${css};${v.animate ? `\n  animation: blob-morph ${v.duration}s ease-in-out infinite;` : ''}\n}`;
    if (v.animate)
      out += `\n\n@keyframes blob-morph {\n  0%, 100% { border-radius: ${css}; }\n  33% { border-radius: ${radiusFor(v.seed + 1, v.randomness)}; }\n  66% { border-radius: ${radiusFor(v.seed + 2, v.randomness)}; }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .blob { animation: none; }\n}`;
    return [{ label: 'CSS', code: out, filename: 'blob.css' }];
  },
});
