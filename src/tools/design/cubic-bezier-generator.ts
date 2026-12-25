import type { ToolMount } from '../types';
import { h, panel, stack, sideLayout, setChildren, numberInput, input, field, select, range, button } from '../../lib/ui';
import { ensureStyles, codePanel, presetChips, n3 } from './_css';

const SVGNS = 'http://www.w3.org/2000/svg';
const s = (tag: string, attrs: Record<string, string | number>) => {
  const el = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
};

type B = [number, number, number, number];
const PRESETS: [string, B][] = [
  ['ease', [0.25, 0.1, 0.25, 1]],
  ['linear', [0, 0, 1, 1]],
  ['ease-in', [0.42, 0, 1, 1]],
  ['ease-out', [0, 0, 0.58, 1]],
  ['ease-in-out', [0.42, 0, 0.58, 1]],
  ['easeOutQuart', [0.25, 1, 0.5, 1]],
  ['easeInOutCubic', [0.65, 0, 0.35, 1]],
  ['easeOutExpo', [0.16, 1, 0.3, 1]],
  ['easeInOutCirc', [0.85, 0, 0.15, 1]],
  ['easeInBack', [0.36, 0, 0.66, -0.56]],
  ['easeOutBack', [0.34, 1.56, 0.64, 1]],
  ['easeInOutBack', [0.68, -0.6, 0.32, 1.6]],
  ['snappy', [0.2, 0.9, 0.1, 1]],
  ['material standard', [0.4, 0, 0.2, 1]],
];

const W = 220; // unit square size
const PAD_X = 20;
const PAD_Y = 110;
const VW = W + PAD_X * 2;
const VH = W + PAD_Y * 2;
const toX = (x: number) => PAD_X + x * W;
const toY = (y: number) => PAD_Y + (1 - y) * W;

const mount: ToolMount = (root) => {
  ensureStyles({
    id: 'bezier',
    css: `.bz-svg{width:100%;max-width:300px;height:auto;display:block;margin:0 auto;touch-action:none;-webkit-user-select:none;user-select:none}
.bz-h{cursor:grab}
.bz-track{position:relative;height:44px;border-radius:12px;background:var(--surface-2);border:1.5px solid transparent;overflow:hidden}
.bz-ball{position:absolute;top:8px;left:8px;width:28px;height:28px;border-radius:8px}
.bz-lab{font-size:.86rem;color:var(--text-3);font-weight:600;margin-bottom:4px}`,
  });
  let b: B = [0.25, 0.1, 0.25, 1];
  const svg = s('svg', { viewBox: `0 0 ${VW} ${VH}`, class: 'bz-svg', role: 'img', 'aria-label': 'Easing curve editor' }) as SVGSVGElement;
  const accent = 'var(--accent)';
  svg.append(
    s('rect', { x: PAD_X, y: PAD_Y, width: W, height: W, rx: 6, fill: 'var(--surface-2)', stroke: 'var(--border)' }),
    ...[0.25, 0.5, 0.75].flatMap((g) => [
      s('line', { x1: toX(g), y1: PAD_Y, x2: toX(g), y2: PAD_Y + W, stroke: 'var(--border)', 'stroke-dasharray': '3 4' }),
      s('line', { x1: PAD_X, y1: toY(g), x2: PAD_X + W, y2: toY(g), stroke: 'var(--border)', 'stroke-dasharray': '3 4' }),
    ]),
    s('line', { x1: toX(0), y1: toY(0), x2: toX(1), y2: toY(1), stroke: 'var(--text-3)', 'stroke-dasharray': '4 4', 'stroke-width': 1 }),
  );
  const l1 = s('line', { stroke: 'var(--text-3)', 'stroke-width': 1.5 });
  const l2 = s('line', { stroke: 'var(--text-3)', 'stroke-width': 1.5 });
  const curve = s('path', { fill: 'none', stroke: accent, 'stroke-width': 3.5, 'stroke-linecap': 'round' });
  const h1 = s('circle', { r: 9, fill: '#ec4899', stroke: '#fff', 'stroke-width': 3, class: 'bz-h', tabindex: 0, 'aria-label': 'Control point 1' });
  const h2 = s('circle', { r: 9, fill: '#06b6d4', stroke: '#fff', 'stroke-width': 3, class: 'bz-h', tabindex: 0, 'aria-label': 'Control point 2' });
  svg.append(l1, l2, curve, s('circle', { cx: toX(0), cy: toY(0), r: 4, fill: 'var(--text-2)' }), s('circle', { cx: toX(1), cy: toY(1), r: 4, fill: 'var(--text-2)' }), h1, h2);

  const nums = [0, 1, 2, 3].map((i) =>
    numberInput({
      value: b[i],
      step: 0.01,
      min: i % 2 === 0 ? 0 : -1,
      max: i % 2 === 0 ? 1 : 2,
      onInput: (v) => {
        const n = Number(v);
        if (!Number.isFinite(n) || v === '') return;
        b[i] = i % 2 === 0 ? Math.min(1, Math.max(0, n)) : Math.min(2, Math.max(-1, n));
        update(false);
      },
    }),
  );
  const paste = input({ placeholder: 'Paste cubic-bezier(0.25, 0.1, 0.25, 1)', mono: true });
  paste.addEventListener('input', () => {
    const m = paste.value.match(/-?\d*\.?\d+/g);
    if (m && m.length === 4) {
      const v = m.map(Number) as B;
      if (v[0] >= 0 && v[0] <= 1 && v[2] >= 0 && v[2] <= 1) {
        b = v;
        update();
      }
    }
  });
  const dur = range({ min: 200, max: 3000, step: 50, value: 1000, onInput: () => (durLbl.textContent = dur.value + 'ms', animate()) });
  const durLbl = h('span', { class: 'tk-val' }, '1000ms');
  const prop = select(
    [
      { value: 'transform', label: 'transform' },
      { value: 'opacity', label: 'opacity' },
      { value: 'all', label: 'all' },
    ],
    { value: 'transform', onChange: () => update(false) },
  );
  const ballA = h('div', { class: 'bz-ball', style: { background: 'var(--accent)' } });
  const ballB = h('div', { class: 'bz-ball', style: { background: 'var(--text-3)', opacity: '0.6' } });
  const trackA = h('div', { class: 'bz-track' }, ballA);
  const trackB = h('div', { class: 'bz-track' }, ballB);
  const code = codePanel('CSS');
  let anims: Animation[] = [];

  function drag(handle: SVGElement, idx: 0 | 2) {
    handle.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      (handle as any).setPointerCapture((e as PointerEvent).pointerId);
      const move = (ev: PointerEvent) => {
        const pt = svg.createSVGPoint();
        pt.x = ev.clientX;
        pt.y = ev.clientY;
        const p = pt.matrixTransform(svg.getScreenCTM()!.inverse());
        b[idx] = Math.round(Math.min(1, Math.max(0, (p.x - PAD_X) / W)) * 100) / 100;
        b[idx + 1] = Math.round(Math.min(1.5, Math.max(-0.5, 1 - (p.y - PAD_Y) / W)) * 100) / 100;
        update(false);
      };
      const up = () => {
        handle.removeEventListener('pointermove', move as any);
        handle.removeEventListener('pointerup', up);
        animate();
      };
      handle.addEventListener('pointermove', move as any);
      handle.addEventListener('pointerup', up);
    });
    handle.addEventListener('keydown', (e: Event) => {
      const k = (e as KeyboardEvent).key;
      const step = (e as KeyboardEvent).shiftKey ? 0.1 : 0.01;
      if (k === 'ArrowLeft') b[idx] = Math.max(0, b[idx] - step);
      else if (k === 'ArrowRight') b[idx] = Math.min(1, b[idx] + step);
      else if (k === 'ArrowUp') b[idx + 1] = Math.min(1.5, b[idx + 1] + step);
      else if (k === 'ArrowDown') b[idx + 1] = Math.max(-0.5, b[idx + 1] - step);
      else return;
      e.preventDefault();
      b = b.map((v) => Math.round(v * 100) / 100) as B;
      update();
    });
  }
  drag(h1, 0);
  drag(h2, 2);

  const value = () => `cubic-bezier(${b.map((v) => n3(v, 2)).join(', ')})`;
  function animate() {
    anims.forEach((a) => a.cancel());
    const d = Number(dur.value);
    const frames = [{ left: '8px' }, { left: 'calc(100% - 36px)' }];
    const opts = { duration: d, iterations: Infinity, direction: 'alternate' as const, endDelay: 400 };
    anims = [ballA.animate(frames, { ...opts, easing: value() }), ballB.animate(frames, { ...opts, easing: 'linear' })];
  }
  function update(restart = true) {
    const [x1, y1, x2, y2] = b;
    h1.setAttribute('cx', String(toX(x1)));
    h1.setAttribute('cy', String(toY(y1)));
    h2.setAttribute('cx', String(toX(x2)));
    h2.setAttribute('cy', String(toY(y2)));
    l1.setAttribute('x1', String(toX(0)));
    l1.setAttribute('y1', String(toY(0)));
    l1.setAttribute('x2', String(toX(x1)));
    l1.setAttribute('y2', String(toY(y1)));
    l2.setAttribute('x1', String(toX(1)));
    l2.setAttribute('y1', String(toY(1)));
    l2.setAttribute('x2', String(toX(x2)));
    l2.setAttribute('y2', String(toY(y2)));
    curve.setAttribute('d', `M${toX(0)},${toY(0)} C${toX(x1)},${toY(y1)} ${toX(x2)},${toY(y2)} ${toX(1)},${toY(1)}`);
    nums.forEach((n, i) => {
      if (document.activeElement !== n) n.value = String(b[i]);
    });
    const v = value();
    const d = dur.value;
    code.update([
      { label: 'Transition', code: `.element {\n  transition: ${prop.value} ${d}ms ${v};\n}`, filename: 'easing.css' },
      { label: 'Animation', code: `.element {\n  animation: my-animation ${d}ms ${v} both;\n}`, filename: 'easing.css' },
      { label: 'Value only', code: v, filename: '', plain: true },
      { label: 'JS (WAAPI)', code: `element.animate(keyframes, { duration: ${d}, easing: '${v}' });`, filename: '', plain: true },
    ]);
    if (restart) animate();
  }

  root.append(
    stack(
      sideLayout(
        h(
          'div',
          { class: 'tk-col' },
          panel('Curve', svg, h('div', { class: 'tk-hint', style: 'text-align:center' }, 'Drag the pink and blue handles.')),
          panel('Values', h('div', { class: 'tk-grid-2' }, field('x1', nums[0]), field('y1', nums[1]), field('x2', nums[2]), field('y2', nums[3])), h('div', { style: 'margin-top:10px' }, paste)),
        ),
        h(
          'div',
          { class: 'tk-col' },
          panel(
            { title: 'Preview', actions: [button('Replay', { size: 'sm', icon: 'play', onClick: () => animate() })] },
            h('div', { class: 'bz-lab' }, 'Your curve'),
            trackA,
            h('div', { class: 'bz-lab', style: 'margin-top:10px' }, 'Linear (for comparison)'),
            trackB,
            h('div', { class: 'tk-grid-2', style: 'margin-top:12px' }, h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Duration', durLbl), dur), field('Property', prop)),
          ),
          code.el,
          panel('Presets', presetChips(PRESETS.map(([name, v]) => ({ name, values: { v } })), (p) => ((b = [...p.values.v] as B), update()))),
        ),
      ),
    ),
  );
  update();
  return () => anims.forEach((a) => a.cancel());
};

export default mount;
