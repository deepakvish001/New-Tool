import { canvasGenerator } from './_canvas-gen';
import { rng } from './_css';
import { paintGradient, defaultGradient } from './_gradient';

/** Box-Muller gaussian from a uniform PRNG. */
function gauss(r: () => number) {
  let u = 0;
  while (u === 0) u = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}

export default canvasGenerator({
  filename: 'noise-texture',
  defaultSize: '2048x2048',
  options: [
    {
      key: 'base',
      label: 'Base',
      type: 'segmented',
      options: [
        { value: 'solid', label: 'Solid' },
        { value: 'gradient', label: 'Gradient' },
        { value: 'none', label: 'Transparent' },
      ],
      default: 'gradient',
    },
    { key: 'c1', label: 'Color 1', type: 'color', default: '#6d5efc', showIf: (v) => v.base !== 'none' },
    { key: 'c2', label: 'Color 2', type: 'color', default: '#ff7eb3', showIf: (v) => v.base === 'gradient' },
    { key: 'angle', label: 'Gradient angle', type: 'range', min: 0, max: 360, default: 135, unit: '°', showIf: (v) => v.base === 'gradient' },
    {
      key: 'kind',
      label: 'Noise',
      type: 'select',
      options: [
        { value: 'gaussian', label: 'Film grain (gaussian)' },
        { value: 'uniform', label: 'Uniform (white noise)' },
        { value: 'color', label: 'Color noise' },
        { value: 'salt', label: 'Speckles (salt & pepper)' },
      ],
      default: 'gaussian',
    },
    { key: 'amount', label: 'Intensity', type: 'range', min: 0, max: 100, default: 35, unit: '%' },
    { key: 'size', label: 'Grain size', type: 'range', min: 1, max: 6, step: 0.5, default: 1, unit: 'px' },
    { key: 'density', label: 'Density', type: 'range', min: 1, max: 100, default: 100, unit: '%', hint: 'Lower values leave some pixels untouched.' },
    { key: 'seed', label: 'Variation', type: 'range', min: 1, max: 999, default: 1, format: (x) => `#${x}` },
  ],
  presets: [
    { name: 'Grainy gradient', values: { base: 'gradient', c1: '#6d5efc', c2: '#ff7eb3', kind: 'gaussian', amount: 35, size: 1 }, swatch: 'linear-gradient(135deg,#6d5efc,#ff7eb3)' },
    { name: 'Film', values: { base: 'solid', c1: '#1f2937', kind: 'gaussian', amount: 30, size: 1.5 }, swatch: '#1f2937' },
    { name: 'Paper', values: { base: 'solid', c1: '#f3ede2', kind: 'uniform', amount: 18, size: 1 }, swatch: '#f3ede2' },
    { name: 'TV static', values: { base: 'solid', c1: '#808080', kind: 'uniform', amount: 100, size: 2 }, swatch: '#808080' },
    { name: 'Overlay only', values: { base: 'none', kind: 'gaussian', amount: 40, size: 1 }, swatch: 'var(--checker)' },
  ],
  draw: (g, w, hh, v, u) => {
    if (v.base === 'solid') {
      g.fillStyle = v.c1;
      g.fillRect(0, 0, w, hh);
    } else if (v.base === 'gradient') {
      const gr = defaultGradient();
      gr.angle = v.angle;
      gr.space = 'oklab';
      gr.stops = [
        { color: v.c1, pos: 0 },
        { color: v.c2, pos: 100 },
      ];
      paintGradient(g, gr, 0, 0, w, hh);
    }
    // Grain size is defined at full resolution; scale it for previews.
    const full = u * 1000; // min side of the rendered canvas
    const cell = Math.max(1, v.size * (full / Math.max(full, 1000)));
    const nw = Math.max(1, Math.ceil(w / cell));
    const nh = Math.max(1, Math.ceil(hh / cell));
    const noise = document.createElement('canvas');
    noise.width = nw;
    noise.height = nh;
    const ng = noise.getContext('2d')!;
    const img = ng.createImageData(nw, nh);
    const d = img.data;
    const r = rng(v.seed * 9973 + 17);
    const amt = v.amount / 100;
    const dens = v.density / 100;
    const base = v.base === 'none';
    for (let i = 0; i < d.length; i += 4) {
      if (dens < 1 && r() > dens) continue;
      if (v.kind === 'salt') {
        const on = r() < 0.5 ? 0 : 255;
        d[i] = d[i + 1] = d[i + 2] = on;
        d[i + 3] = 255 * amt;
        continue;
      }
      if (v.kind === 'color') {
        d[i] = r() * 255;
        d[i + 1] = r() * 255;
        d[i + 2] = r() * 255;
        d[i + 3] = 255 * amt * 0.8;
        continue;
      }
      const n = v.kind === 'gaussian' ? gauss(r) * 0.35 : r() * 2 - 1;
      // Positive = lighten (white), negative = darken (black); alpha scales with strength.
      const val = n > 0 ? 255 : 0;
      d[i] = d[i + 1] = d[i + 2] = val;
      d[i + 3] = Math.min(255, Math.abs(n) * 255 * amt * (base ? 1.2 : 1));
    }
    ng.putImageData(img, 0, 0);
    g.imageSmoothingEnabled = cell > 1.5 ? true : false;
    g.drawImage(noise, 0, 0, nw * cell, nh * cell);
  },
});
