import type { ToolMount } from '../types';
import { h, panel, stack, sideLayout, setChildren, range, table, notice } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import { ensureStyles, codePanel, n3 } from './_css';
import { fluid, COMMON_WIDTHS } from './_fluid';

const mount: ToolMount = (root) => {
  ensureStyles({
    id: 'clamp',
    css: `.cl-view{border:1px solid var(--border);border-radius:var(--radius);background:var(--surface-2);padding:16px;overflow:hidden}
.cl-frame{background:var(--surface);border:1px solid var(--border-strong);border-radius:10px;padding:16px;margin:0 auto;transition:width .1s;overflow:hidden}
.cl-bar{height:24px;border-radius:6px;background:linear-gradient(90deg,var(--accent),#ec4899)}`,
  });
  const opts = renderOptions(
    [
      { key: 'property', label: 'CSS property', type: 'select', options: ['font-size', 'padding', 'margin', 'gap', 'width', 'height', 'border-radius', 'line-height'], default: 'font-size' },
      { key: 'minSize', label: 'Minimum size (px)', type: 'number', default: 18, min: 0 },
      { key: 'maxSize', label: 'Maximum size (px)', type: 'number', default: 40, min: 0 },
      { key: 'minVw', label: 'Start scaling at viewport (px)', type: 'number', default: 375, min: 1 },
      { key: 'maxVw', label: 'Stop scaling at viewport (px)', type: 'number', default: 1440, min: 1 },
      { key: 'unit', label: 'Output unit', type: 'segmented', options: ['rem', 'px'], default: 'rem' },
      { key: 'root', label: 'Root font size (px)', type: 'number', default: 16, min: 1, showIf: (v) => v.unit === 'rem' },
    ],
    () => update(),
    { stack: true },
  );
  const vwLbl = h('span', { class: 'tk-val' });
  const vw = range({ min: 320, max: 1920, step: 1, value: 1024, onInput: () => update() });
  const frame = h('div', { class: 'cl-frame' });
  const out = h('div', { class: 'tk-col' });
  const err = h('div');
  const code = codePanel('CSS');
  function update() {
    const v = opts.values;
    const bad = [v.minSize, v.maxSize, v.minVw, v.maxVw].some((x) => !Number.isFinite(x)) || v.maxVw <= v.minVw || (v.unit === 'rem' && !(v.root > 0));
    if (bad) {
      setChildren(err, notice('Fill in all sizes. The “stop” viewport must be larger than the “start” viewport.', 'warn'));
      return;
    }
    setChildren(err);
    const f = fluid({ minSize: v.minSize, maxSize: v.maxSize, minVw: v.minVw, maxVw: v.maxVw, unit: v.unit, root: v.root || 16 });
    const w = Number(vw.value);
    vwLbl.textContent = `${w}px → ${n3(f.at(w), 2)}px`;
    frame.style.width = `${Math.min(100, (w / 1920) * 100)}%`;
    const size = f.at(w);
    if (v.property === 'font-size' || v.property === 'line-height')
      setChildren(frame, h('div', { style: { fontSize: size + 'px', fontWeight: '700', lineHeight: '1.15', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, 'Fluid heading'), h('div', { class: 'tk-hint' }, `font-size: ${n3(size, 2)}px`));
    else setChildren(frame, h('div', { class: 'cl-bar', style: { width: Math.min(size * 4, 2000) + 'px', maxWidth: '100%' } }), h('div', { class: 'tk-hint', style: 'margin-top:6px' }, `${v.property}: ${n3(size, 2)}px`));
    setChildren(
      out,
      table(
        ['Viewport width', 'Computed value'],
        COMMON_WIDTHS.map((x) => [`${x}px`, `${n3(f.at(x), 2)}px`]),
      ),
    );
    const prop = v.property === 'line-height' ? 'line-height' : v.property;
    code.update([
      { label: 'CSS', code: `.element {\n  ${prop}: ${f.css};\n}`, filename: 'clamp.css' },
      { label: 'Value only', code: f.css, filename: '', plain: true },
      { label: 'Tailwind', code: `[${prop}:${f.css.replace(/ /g, '_')}]`, filename: '', plain: true },
    ]);
  }
  root.append(
    stack(
      sideLayout(
        panel('Settings', opts.el, err),
        h(
          'div',
          { class: 'tk-col' },
          code.el,
          panel('Try it', h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Simulated viewport width', vwLbl), vw), h('div', { class: 'cl-view', style: 'margin-top:10px' }, frame)),
          panel('Values at common screen widths', out),
        ),
      ),
    ),
  );
  update();
};

export default mount;
