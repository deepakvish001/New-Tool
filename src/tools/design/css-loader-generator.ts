import type { ToolMount } from '../types';
import { h, panel, stack, sideLayout, setChildren } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import { ensureStyles, codePanel, stage, n3 } from './_css';

type O = { color: string; track: string; size: number; speed: number; thick: number };
interface Loader {
  id: string;
  name: string;
  spans: number;
  css: (o: O) => string;
}
const r = (v: number) => n3(v, 2);

const LOADERS: Loader[] = [
  {
    id: 'ring',
    name: 'Ring',
    spans: 0,
    css: (o) => `.loader {
  width: ${o.size}px;
  height: ${o.size}px;
  border: ${o.thick}px solid ${o.track};
  border-top-color: ${o.color};
  border-radius: 50%;
  animation: loader-spin ${o.speed}s linear infinite;
}
@keyframes loader-spin {
  to { transform: rotate(360deg); }
}`,
  },
  {
    id: 'dual',
    name: 'Dual ring',
    spans: 0,
    css: (o) => `.loader {
  width: ${o.size}px;
  height: ${o.size}px;
  border: ${o.thick}px solid transparent;
  border-top-color: ${o.color};
  border-bottom-color: ${o.color};
  border-radius: 50%;
  animation: loader-spin ${o.speed}s cubic-bezier(0.5, 0.1, 0.5, 0.9) infinite;
}
@keyframes loader-spin {
  to { transform: rotate(360deg); }
}`,
  },
  {
    id: 'gradient',
    name: 'Gradient arc',
    spans: 0,
    css: (o) => `.loader {
  width: ${o.size}px;
  height: ${o.size}px;
  border-radius: 50%;
  background: conic-gradient(from 0deg, transparent 10%, ${o.color});
  -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - ${o.thick}px), #000 calc(100% - ${o.thick}px + 1px));
  mask: radial-gradient(farthest-side, transparent calc(100% - ${o.thick}px), #000 calc(100% - ${o.thick}px + 1px));
  animation: loader-spin ${o.speed}s linear infinite;
}
@keyframes loader-spin {
  to { transform: rotate(360deg); }
}`,
  },
  {
    id: 'dots',
    name: 'Bouncing dots',
    spans: 3,
    css: (o) => `.loader {
  display: inline-flex;
  gap: ${r(o.size * 0.14)}px;
}
.loader span {
  width: ${r(o.size * 0.26)}px;
  height: ${r(o.size * 0.26)}px;
  border-radius: 50%;
  background: ${o.color};
  animation: loader-bounce ${o.speed}s ease-in-out infinite both;
}
.loader span:nth-child(1) { animation-delay: -${r(o.speed * 0.32)}s; }
.loader span:nth-child(2) { animation-delay: -${r(o.speed * 0.16)}s; }
@keyframes loader-bounce {
  0%, 80%, 100% { transform: scale(0); }
  40% { transform: scale(1); }
}`,
  },
  {
    id: 'typing',
    name: 'Typing dots',
    spans: 3,
    css: (o) => `.loader {
  display: inline-flex;
  gap: ${r(o.size * 0.12)}px;
}
.loader span {
  width: ${r(o.size * 0.2)}px;
  height: ${r(o.size * 0.2)}px;
  border-radius: 50%;
  background: ${o.color};
  animation: loader-typing ${o.speed}s ease-in-out infinite;
}
.loader span:nth-child(2) { animation-delay: ${r(o.speed * 0.15)}s; }
.loader span:nth-child(3) { animation-delay: ${r(o.speed * 0.3)}s; }
@keyframes loader-typing {
  0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
  30% { transform: translateY(-${r(o.size * 0.2)}px); opacity: 1; }
}`,
  },
  {
    id: 'bars',
    name: 'Equalizer bars',
    spans: 5,
    css: (o) => `.loader {
  display: inline-flex;
  align-items: center;
  gap: ${r(o.size * 0.08)}px;
  height: ${o.size}px;
}
.loader span {
  width: ${r(Math.max(2, o.thick))}px;
  height: 100%;
  border-radius: ${r(o.thick / 2)}px;
  background: ${o.color};
  animation: loader-bars ${o.speed}s ease-in-out infinite;
}
.loader span:nth-child(2) { animation-delay: -${r(o.speed * 0.8)}s; }
.loader span:nth-child(3) { animation-delay: -${r(o.speed * 0.6)}s; }
.loader span:nth-child(4) { animation-delay: -${r(o.speed * 0.4)}s; }
.loader span:nth-child(5) { animation-delay: -${r(o.speed * 0.2)}s; }
@keyframes loader-bars {
  0%, 40%, 100% { transform: scaleY(0.35); }
  20% { transform: scaleY(1); }
}`,
  },
  {
    id: 'pulse',
    name: 'Pulse',
    spans: 0,
    css: (o) => `.loader {
  width: ${o.size}px;
  height: ${o.size}px;
  border-radius: 50%;
  background: ${o.color};
  animation: loader-pulse ${o.speed}s ease-in-out infinite;
}
@keyframes loader-pulse {
  0% { transform: scale(0); opacity: 1; }
  100% { transform: scale(1); opacity: 0; }
}`,
  },
  {
    id: 'ripple',
    name: 'Ripple',
    spans: 2,
    css: (o) => `.loader {
  position: relative;
  width: ${o.size}px;
  height: ${o.size}px;
}
.loader span {
  position: absolute;
  inset: 0;
  border: ${o.thick}px solid ${o.color};
  border-radius: 50%;
  opacity: 0;
  animation: loader-ripple ${o.speed}s cubic-bezier(0, 0.2, 0.8, 1) infinite;
}
.loader span:nth-child(2) { animation-delay: -${r(o.speed / 2)}s; }
@keyframes loader-ripple {
  0% { transform: scale(0.1); opacity: 1; }
  100% { transform: scale(1); opacity: 0; }
}`,
  },
  {
    id: 'orbit',
    name: 'Orbit',
    spans: 0,
    css: (o) => `.loader {
  position: relative;
  width: ${o.size}px;
  height: ${o.size}px;
  border: ${Math.max(1, Math.round(o.thick / 2))}px solid ${o.track};
  border-radius: 50%;
  animation: loader-spin ${o.speed}s linear infinite;
}
.loader::before {
  content: '';
  position: absolute;
  top: -${r(o.size * 0.11)}px;
  left: 50%;
  width: ${r(o.size * 0.22)}px;
  height: ${r(o.size * 0.22)}px;
  margin-left: -${r(o.size * 0.11)}px;
  border-radius: 50%;
  background: ${o.color};
}
@keyframes loader-spin {
  to { transform: rotate(360deg); }
}`,
  },
  {
    id: 'flip',
    name: 'Flipping square',
    spans: 0,
    css: (o) => `.loader {
  width: ${r(o.size * 0.8)}px;
  height: ${r(o.size * 0.8)}px;
  background: ${o.color};
  border-radius: ${r(o.size * 0.08)}px;
  animation: loader-flip ${o.speed}s ease-in-out infinite;
}
@keyframes loader-flip {
  0% { transform: perspective(${o.size * 3}px) rotateX(0) rotateY(0); }
  50% { transform: perspective(${o.size * 3}px) rotateX(-180deg) rotateY(0); }
  100% { transform: perspective(${o.size * 3}px) rotateX(-180deg) rotateY(-180deg); }
}`,
  },
  {
    id: 'progress',
    name: 'Progress bar',
    spans: 0,
    css: (o) => `.loader {
  position: relative;
  width: ${o.size * 3}px;
  height: ${Math.max(2, o.thick)}px;
  border-radius: 99px;
  background: ${o.track};
  overflow: hidden;
}
.loader::before {
  content: '';
  position: absolute;
  inset: 0 auto 0 0;
  width: 40%;
  border-radius: inherit;
  background: ${o.color};
  animation: loader-slide ${o.speed}s ease-in-out infinite;
}
@keyframes loader-slide {
  0% { transform: translateX(-100%); }
  100% { transform: translateX(250%); }
}`,
  },
];

const html = (l: Loader, cls = 'loader') => `<div class="${cls}" role="status" aria-label="Loading">${'<span></span>'.repeat(l.spans)}</div>`;
const scoped = (css: string, id: string) => css.replace(/\bloader-/g, `ldg${id}-`).replace(/\.loader\b/g, `.ldg${id}`);
function node(l: Loader, cls: string) {
  const el = h('div', { class: cls, role: 'img', 'aria-label': l.name + ' loader' });
  for (let i = 0; i < l.spans; i++) el.append(h('span'));
  return el;
}

const mount: ToolMount = (root, ctx) => {
  ensureStyles({
    id: 'loaders',
    css: `.ld-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:10px}
.ld-card{display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:8px;height:118px;padding:14px 8px 10px;border-radius:12px;border:1px solid var(--border);background:var(--surface-2);cursor:pointer;font:inherit;font-size:.78rem;font-weight:600;color:var(--text-2)}
.ld-card>div:first-child{flex:1;display:grid;place-items:center}
.ld-card[aria-pressed=true]{border-color:var(--accent);box-shadow:var(--ring);color:var(--text)}`,
  });
  let current = LOADERS[0];
  const styleEl = h('style', { 'data-ds': 'loader-live' });
  document.head.append(styleEl);
  ctx.signal.addEventListener('abort', () => styleEl.remove());
  const opts = renderOptions(
    [
      { key: 'color', label: 'Color', type: 'color', default: '#6d5efc' },
      { key: 'track', label: 'Track color', type: 'color', default: '#e4e1fe' },
      { key: 'size', label: 'Size', type: 'range', min: 16, max: 120, default: 48, unit: 'px' },
      { key: 'thick', label: 'Thickness', type: 'range', min: 2, max: 16, default: 5, unit: 'px' },
      { key: 'speed', label: 'Duration', type: 'range', min: 0.3, max: 3, step: 0.1, default: 1, unit: 's' },
    ],
    () => update(),
    { stack: true },
  );
  const st = stage({ height: 260 });
  const grid = h('div', { class: 'ld-grid' });
  const code = codePanel('Code');
  const cards = LOADERS.map((l) => {
    const b = h('button', { type: 'button', class: 'ld-card', 'aria-pressed': String(l === current), onClick: () => ((current = l), update()) }, h('div', null, node(l, 'ldg' + l.id + 'g')), l.name);
    return b;
  });
  setChildren(grid, cards);

  function update() {
    const v = opts.values as O;
    const thumb: O = { ...v, size: Math.min(v.size, 40), thick: Math.min(v.thick, 6) };
    styleEl.textContent =
      LOADERS.map((l) => scoped(l.css(thumb), l.id + 'g')).join('\n') + '\n' + scoped(current.css(v), 'main');
    cards.forEach((c, i) => c.setAttribute('aria-pressed', String(LOADERS[i] === current)));
    setChildren(st.inner, node(current, 'ldgmain'));
    const css = current.css(v) + `\n\n@media (prefers-reduced-motion: reduce) {\n  .loader${current.spans ? ', .loader span' : ''}${current.css(v).includes('::before') ? ', .loader::before' : ''} { animation-duration: ${r(v.speed * 3)}s; }\n}`;
    code.update([
      { label: 'CSS', code: css, filename: 'loader.css' },
      { label: 'HTML', code: html(current), filename: '', plain: true },
    ]);
  }
  root.append(stack(sideLayout(panel('Settings', opts.el), h('div', { class: 'tk-col' }, panel('Choose a loader', grid), panel('Preview', st.el), code.el))));
  update();
};

export default mount;
