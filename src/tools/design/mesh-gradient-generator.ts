import { h } from '../../lib/ui';
import type { OptionSpec, OptionValues } from '../../lib/options';
import { canvasGenerator } from './_canvas-gen';
import { ensureStyles, n3 } from './_css';
import { paintGradient, defaultGradient } from './_gradient';
import { randomColor, toHex, fromOklch } from './_color';

const MAX = 6;
const DEF: [number, number, string, number][] = [
  [12, 18, '#ff7eb3', 50],
  [85, 12, '#6d5efc', 55],
  [70, 85, '#22d3ee', 50],
  [15, 88, '#ffd166', 45],
  [50, 50, '#a78bfa', 40],
  [92, 55, '#f472b6', 45],
];

const specs: OptionSpec[] = [
  { key: 'base', label: 'Base color', type: 'color', default: '#1e1b4b' },
  { key: 'points', label: 'Color points', type: 'range', min: 2, max: MAX, default: 4 },
];
for (let i = 1; i <= MAX; i++) {
  const [x, y, c, s] = DEF[i - 1];
  specs.push(
    { key: `c${i}`, label: `Point ${i} color`, type: 'color', default: c, showIf: (v) => v.points >= i },
    { key: `s${i}`, label: `Point ${i} spread`, type: 'range', min: 10, max: 100, default: s, unit: '%', showIf: (v) => v.points >= i },
    { key: `x${i}`, label: 'x', type: 'number', default: x, showIf: () => false },
    { key: `y${i}`, label: 'y', type: 'number', default: y, showIf: () => false },
  );
}

const pts = (v: OptionValues) => Array.from({ length: v.points }, (_, k) => ({ i: k + 1, x: v[`x${k + 1}`], y: v[`y${k + 1}`], c: v[`c${k + 1}`], s: v[`s${k + 1}`] }));

export default canvasGenerator({
  filename: 'mesh-gradient',
  defaultSize: '1920x1080',
  options: specs,
  presets: [
    { name: 'Aurora', values: { base: '#0b1020', points: 4, c1: '#00c9ff', c2: '#92fe9d', c3: '#f472b6', c4: '#6d5efc' }, swatch: 'linear-gradient(135deg,#00c9ff,#92fe9d,#f472b6)' },
    { name: 'Candy', values: { base: '#ffe4f1', points: 4, c1: '#ff7eb3', c2: '#a78bfa', c3: '#7dd3fc', c4: '#fde68a' }, swatch: 'linear-gradient(135deg,#ff7eb3,#a78bfa,#7dd3fc)' },
    { name: 'Sunset', values: { base: '#3d1a5b', points: 4, c1: '#ff512f', c2: '#f09819', c3: '#ef476f', c4: '#ffd166' }, swatch: 'linear-gradient(135deg,#ff512f,#f09819,#ef476f)' },
    { name: 'Forest', values: { base: '#052e16', points: 3, c1: '#22c55e', c2: '#a3e635', c3: '#14b8a6' }, swatch: 'linear-gradient(135deg,#22c55e,#a3e635,#14b8a6)' },
    { name: 'Mono blue', values: { base: '#eff6ff', points: 3, c1: '#93c5fd', c2: '#3b82f6', c3: '#bfdbfe' }, swatch: 'linear-gradient(135deg,#93c5fd,#3b82f6)' },
  ],
  random: (v) => {
    const out: OptionValues = { base: toHex(fromOklch(0.2 + Math.random() * 0.1, 0.05, Math.random() * 360)) };
    for (let i = 1; i <= MAX; i++) {
      out[`c${i}`] = toHex(randomColor());
      out[`x${i}`] = Math.round(Math.random() * 100);
      out[`y${i}`] = Math.round(Math.random() * 100);
      out[`s${i}`] = 35 + Math.round(Math.random() * 35);
    }
    out.points = v.points;
    return out;
  },
  draw: (g, w, hh, v) => {
    g.fillStyle = v.base;
    g.fillRect(0, 0, w, hh);
    // CSS paints the first background layer on top, so draw in reverse.
    for (const p of pts(v).reverse()) {
      const gr = defaultGradient();
      gr.type = 'radial';
      gr.shape = 'ellipse';
      gr.size = 'farthest-corner';
      gr.cx = p.x;
      gr.cy = p.y;
      gr.stops = [
        { color: p.c, pos: 0 },
        { color: p.c + '00', pos: p.s },
      ];
      paintGradient(g, gr, 0, 0, w, hh);
    }
  },
  code: (v) => {
    const layers = pts(v).map((p) => `radial-gradient(at ${n3(p.x, 1)}% ${n3(p.y, 1)}%, ${p.c} 0px, transparent ${p.s}%)`);
    return [
      { label: 'CSS', code: `.mesh {\n  background-color: ${v.base};\n  background-image:\n    ${layers.join(',\n    ')};\n}`, filename: 'mesh-gradient.css' },
      { label: 'Tailwind', code: `bg-[${v.base}] bg-[${layers.join(',').replace(/ /g, '_')}]`, filename: '', plain: true, wrap: true },
    ];
  },
  overlay: (stageEl, canvas, opts, refresh) => {
    ensureStyles({
      id: 'mesh-handles',
      css: `.mg-h{position:absolute;width:24px;height:24px;margin:-12px 0 0 -12px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.35),0 3px 10px rgba(0,0,0,.35);cursor:grab;touch-action:none;z-index:2;padding:0}
.mg-h:focus-visible{outline:none;box-shadow:var(--ring)}`,
    });
    const v = opts.values;
    let handles = [...stageEl.querySelectorAll<HTMLButtonElement>('.mg-h')];
    while (handles.length < MAX) {
      const i = handles.length + 1;
      const b = h('button', { type: 'button', class: 'mg-h', 'aria-label': `Move color point ${i}`, title: 'Drag to move' });
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        b.setPointerCapture(e.pointerId);
        const move = (ev: PointerEvent) => {
          const r = (stageEl.querySelector('canvas') as HTMLCanvasElement).getBoundingClientRect();
          opts.set(`x${i}`, Math.round(Math.min(100, Math.max(0, ((ev.clientX - r.left) / r.width) * 100)) * 10) / 10);
          opts.set(`y${i}`, Math.round(Math.min(100, Math.max(0, ((ev.clientY - r.top) / r.height) * 100)) * 10) / 10);
          refresh();
        };
        const up = () => {
          b.removeEventListener('pointermove', move);
          b.removeEventListener('pointerup', up);
        };
        b.addEventListener('pointermove', move);
        b.addEventListener('pointerup', up);
      });
      b.addEventListener('keydown', (e) => {
        const d: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
        const m = d[e.key];
        if (!m) return;
        e.preventDefault();
        const st = e.shiftKey ? 5 : 1;
        opts.set(`x${i}`, Math.min(100, Math.max(0, opts.values[`x${i}`] + m[0] * st)));
        opts.set(`y${i}`, Math.min(100, Math.max(0, opts.values[`y${i}`] + m[1] * st)));
        refresh();
      });
      stageEl.append(b);
      handles = [...stageEl.querySelectorAll<HTMLButtonElement>('.mg-h')];
    }
    // Position handles relative to the canvas box (stage is the canvas' positioned parent).
    const position = () => {
      const cv = stageEl.querySelector('canvas') as HTMLCanvasElement | null;
      if (!cv) return;
      const vals = opts.values;
      stageEl.querySelectorAll<HTMLButtonElement>('.mg-h').forEach((b, k) => {
        const i = k + 1;
        b.hidden = i > vals.points;
        b.style.left = `${(vals[`x${i}`] / 100) * cv.clientWidth + cv.offsetLeft}px`;
        b.style.top = `${(vals[`y${i}`] / 100) * cv.clientHeight + cv.offsetTop}px`;
        b.style.background = vals[`c${i}`];
      });
    };
    position();
    if (!stageEl.dataset.ro) {
      stageEl.dataset.ro = '1';
      new ResizeObserver(() => position()).observe(stageEl);
    }
    void canvas;
    void v;
  },
});
