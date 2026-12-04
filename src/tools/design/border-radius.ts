import type { ToolMount } from '../types';
import { h, panel, stack, sideLayout, setChildren, segmented, button, field, colorInput } from '../../lib/ui';
import { renderOptions } from '../../lib/options';
import { ensureStyles, codePanel, presetChips, stage, n3 } from './_css';

const CSS = `
.br-box{position:relative;touch-action:none}
.br-shape{position:absolute;inset:0;transition:border-radius .05s}
.br-outline{position:absolute;inset:0;border:1px dashed color-mix(in srgb,var(--text) 35%,transparent);pointer-events:none}
.br-h{position:absolute;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:#fff;border:3px solid var(--accent);box-shadow:0 2px 6px rgba(0,0,0,.3);cursor:grab;touch-action:none;z-index:2}
.br-h:focus-visible{outline:none;box-shadow:var(--ring)}
`;

// Radii in % (advanced) : [TLh, TRh, BRh, BLh, TLv, TRv, BRv, BLv]
type Eight = [number, number, number, number, number, number, number, number];
const PRESETS: { name: string; v: Eight }[] = [
  { name: 'Blob', v: [30, 70, 70, 30, 30, 30, 70, 70] },
  { name: 'Organic', v: [63, 37, 54, 46, 55, 48, 52, 45] },
  { name: 'Leaf', v: [0, 100, 0, 100, 0, 100, 0, 100] },
  { name: 'Egg', v: [50, 50, 50, 50, 60, 60, 40, 40] },
  { name: 'Drop', v: [50, 50, 50, 0, 50, 50, 50, 0] },
  { name: 'Pebble', v: [42, 58, 70, 30, 45, 45, 55, 55] },
  { name: 'Wave', v: [80, 20, 80, 20, 20, 80, 20, 80] },
  { name: 'Circle', v: [50, 50, 50, 50, 50, 50, 50, 50] },
];

const mount: ToolMount = (root) => {
  ensureStyles({ id: 'border-radius', css: CSS });
  let mode: 'simple' | 'blob' = 'simple';
  let eight: Eight = [...PRESETS[0].v] as Eight;

  const simple = renderOptions(
    [
      { key: 'link', label: 'Same radius for all corners', type: 'checkbox', default: false },
      { key: 'unit', label: 'Unit', type: 'segmented', options: ['px', '%'], default: 'px' },
      { key: 'tl', label: 'Top left', type: 'range', min: 0, max: 200, default: 24 },
      { key: 'tr', label: 'Top right', type: 'range', min: 0, max: 200, default: 24 },
      { key: 'br', label: 'Bottom right', type: 'range', min: 0, max: 200, default: 24 },
      { key: 'bl', label: 'Bottom left', type: 'range', min: 0, max: 200, default: 24 },
    ],
    (v, key) => {
      if (v.link && ['tl', 'tr', 'br', 'bl'].includes(key)) for (const k of ['tl', 'tr', 'br', 'bl']) if (k !== key) simple.set(k, v[key]);
      if (key === 'link' && v.link) for (const k of ['tr', 'br', 'bl']) simple.set(k, v.tl);
      update();
    },
    { stack: true },
  );
  const sizeOpts = renderOptions(
    [
      { key: 'w', label: 'Preview width', type: 'range', min: 80, max: 420, default: 280, unit: 'px' },
      { key: 'h', label: 'Preview height', type: 'range', min: 80, max: 360, default: 240, unit: 'px' },
    ],
    () => update(),
    { stack: true },
  );
  const fill = colorInput({ value: '#6d5efc', onInput: () => update() });
  const st = stage({ height: 400 });
  const shape = h('div', { class: 'br-shape' });
  const handles = h('div');
  const box = h('div', { class: 'br-box' }, h('div', { class: 'br-outline' }), shape, handles);
  setChildren(st.inner, box);
  const code = codePanel('CSS');

  const modeSeg = segmented(
    [
      { value: 'simple', label: 'Corners' },
      { value: 'blob', label: 'Blob (8 values)' },
    ],
    { value: mode, onChange: (v) => ((mode = v as typeof mode), syncMode()) },
  );
  const blobHelp = h('div', { class: 'tk-col' }, h('div', { class: 'tk-hint' }, 'Drag the 8 handles on the edges of the shape. Each handle sets one horizontal or vertical corner radius.'), presetChips(PRESETS.map((p) => ({ name: p.name, values: { v: p.v } })), (p) => ((eight = [...p.values.v] as Eight), update())), h('div', { class: 'tk-row' }, button('Random blob', { size: 'sm', icon: 'shuffle', onClick: () => randomBlob() })));

  function randomBlob() {
    const r = () => Math.round(20 + Math.random() * 60);
    const [a, b, c, d] = [r(), r(), r(), r()];
    eight = [a, 100 - a, b, 100 - b, c, d, 100 - d, 100 - c];
    update();
  }

  function value(): string {
    if (mode === 'simple') {
      const v = simple.values;
      const u = v.unit;
      const vals = [v.tl, v.tr, v.br, v.bl].map((x: number) => (x === 0 ? '0' : x + u));
      if (vals.every((x) => x === vals[0])) return vals[0];
      if (vals[0] === vals[2] && vals[1] === vals[3]) return `${vals[0]} ${vals[1]}`;
      return vals.join(' ');
    }
    const p = eight.map((x) => (x === 0 ? '0' : n3(x, 1) + '%'));
    const hz = p.slice(0, 4);
    const vt = p.slice(4);
    if (hz.join() === vt.join()) return hz.every((x) => x === hz[0]) ? hz[0] : hz.join(' ');
    return `${hz.join(' ')} / ${vt.join(' ')}`;
  }

  // handle positions: [index in eight, edge, invert]
  const HANDLES: [number, 'top' | 'bottom' | 'left' | 'right', boolean][] = [
    [0, 'top', false],
    [1, 'top', true],
    [2, 'bottom', true],
    [3, 'bottom', false],
    [4, 'left', false],
    [7, 'left', true],
    [5, 'right', false],
    [6, 'right', true],
  ];
  const handleEls = HANDLES.map(([idx, edge, inv]) => {
    const el = h('button', { type: 'button', class: 'br-h', 'aria-label': `Radius handle ${idx + 1}` });
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      const move = (ev: PointerEvent) => {
        const r = box.getBoundingClientRect();
        const horiz = edge === 'top' || edge === 'bottom';
        let f = horiz ? (ev.clientX - r.left) / r.width : (ev.clientY - r.top) / r.height;
        f = Math.min(1, Math.max(0, f)) * 100;
        eight[idx] = Math.round(inv ? 100 - f : f);
        update();
      };
      const up = () => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', up);
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', up);
    });
    el.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      eight[idx] = Math.min(100, Math.max(0, eight[idx] + (inv ? -d : d) * (e.shiftKey ? 10 : 1)));
      update();
    });
    return el;
  });
  setChildren(handles, handleEls);

  function update() {
    const sv = sizeOpts.values;
    box.style.width = sv.w + 'px';
    box.style.height = sv.h + 'px';
    shape.style.background = fill.value;
    const val = value();
    shape.style.borderRadius = val;
    handles.hidden = mode !== 'blob';
    HANDLES.forEach(([idx, edge, inv], i) => {
      const f = inv ? 100 - eight[idx] : eight[idx];
      const el = handleEls[i];
      if (edge === 'top' || edge === 'bottom') {
        el.style.left = f + '%';
        el.style.top = edge === 'top' ? '0%' : '100%';
      } else {
        el.style.top = f + '%';
        el.style.left = edge === 'left' ? '0%' : '100%';
      }
    });
    code.update([
      { label: 'CSS', code: `.shape {\n  border-radius: ${val};\n}`, filename: 'border-radius.css' },
      { label: 'Tailwind', code: `rounded-[${val.replace(/ /g, '_')}]`, filename: '', plain: true },
    ]);
  }
  const simpleWrap = h('div', null, simple.el);
  function syncMode() {
    simpleWrap.hidden = mode !== 'simple';
    blobHelp.hidden = mode !== 'blob';
    update();
  }
  root.append(
    stack(
      sideLayout(
        h('div', { class: 'tk-col' }, panel('Mode', modeSeg, h('div', { style: 'margin-top:14px' }, simpleWrap, blobHelp)), panel('Preview', sizeOpts.el, h('div', { style: 'margin-top:12px' }, field('Fill color', fill)))),
        h('div', { class: 'tk-col' }, panel('Preview', st.el), code.el),
      ),
    ),
  );
  syncMode();
};

export default mount;
