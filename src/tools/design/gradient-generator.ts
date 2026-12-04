import type { ToolMount } from '../types';
import { h, panel, stack, button, segmented, select, checkbox, field, numberInput, setChildren, sideLayout, downloadBlob, canvasToBlob, createCanvas, busy, toast } from '../../lib/ui';
import { ensureStyles, codePanel, presetChips, type CodeTab } from './_css';
import { colorPicker } from './_picker';
import { colorField } from './_color-ui';
import { angleDial } from './_dial';
import { parseColor, toHex, randomColor } from './_color';
import { defaultGradient, gradientCss, paintGradient, stopEditor, sortStops, GRADIENT_PRESETS, type Gradient } from './_gradient';

const CSS = `
.gg-prev{position:relative;height:340px;border-radius:var(--radius);border:1px solid var(--border);overflow:hidden;background:var(--checker)}
.gg-prev>div{position:absolute;inset:0}
.gg-center{position:absolute;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.35),0 2px 8px rgba(0,0,0,.3);cursor:move;touch-action:none}
.gg-sizes{display:flex;flex-wrap:wrap;gap:6px}
`;

const SIZES: [string, number, number][] = [
  ['HD 1920×1080', 1920, 1080],
  ['QHD 2560×1440', 2560, 1440],
  ['4K 3840×2160', 3840, 2160],
  ['Square 1080', 1080, 1080],
  ['Phone 1170×2532', 1170, 2532],
  ['Banner 1500×500', 1500, 500],
];

const mount: ToolMount = (root) => {
  ensureStyles({ id: 'gradient-gen', css: CSS });
  let g: Gradient = defaultGradient();
  let selStop = 0;

  // --- controls
  const typeSeg = segmented(
    [
      { value: 'linear', label: 'Linear' },
      { value: 'radial', label: 'Radial' },
      { value: 'conic', label: 'Conic' },
    ],
    { value: g.type, onChange: (v) => ((g.type = v as Gradient['type']), sync()) },
  );
  const dial = angleDial({ value: g.angle, onInput: (v) => ((g.angle = v), update()) });
  const angleField = field('Angle', dial.el);
  const shapeSel = select(['ellipse', 'circle'], { value: g.shape, onChange: (v) => ((g.shape = v as Gradient['shape']), update()) });
  const sizeSel = select(
    [
      { value: 'farthest-corner', label: 'Farthest corner' },
      { value: 'farthest-side', label: 'Farthest side' },
      { value: 'closest-corner', label: 'Closest corner' },
      { value: 'closest-side', label: 'Closest side' },
    ],
    { value: g.size, onChange: (v) => ((g.size = v as Gradient['size']), update()) },
  );
  const radialFields = h('div', { class: 'tk-grid-2' }, field('Shape', shapeSel), field('Size', sizeSel));
  const cxIn = numberInput({ value: g.cx, min: 0, max: 100, step: 1, onInput: (v) => Number.isFinite(+v) && ((g.cx = +v), update(false)) });
  const cyIn = numberInput({ value: g.cy, min: 0, max: 100, step: 1, onInput: (v) => Number.isFinite(+v) && ((g.cy = +v), update(false)) });
  const posFields = h('div', { class: 'tk-col', style: 'gap:6px' }, h('div', { class: 'tk-grid-2' }, field('Center X (%)', cxIn), field('Center Y (%)', cyIn)), h('div', { class: 'tk-hint' }, 'Tip: drag the white dot on the preview.'));
  const spaceSel = select(
    [
      { value: 'srgb', label: 'sRGB (classic)' },
      { value: 'oklch', label: 'OKLCH (vivid)' },
      { value: 'oklab', label: 'OKLab (smooth)' },
      { value: 'hsl', label: 'HSL' },
    ],
    { value: g.space, onChange: (v) => ((g.space = v as Gradient['space']), update()) },
  );
  const repeat = checkbox('Repeating', { checked: g.repeating, onChange: (v) => ((g.repeating = v), update()) });

  // --- stops
  const stopPicker = colorPicker({
    value: parseColor(g.stops[0].color)!,
    alpha: true,
    height: 150,
    onInput: (c) => {
      stops.update(selStop, { color: toHex(c) });
      stopField.set(toHex(c));
    },
  });
  const stopField = colorField({
    value: g.stops[0].color,
    onInput: (c) => {
      stops.update(selStop, { color: toHex(c) });
      stopPicker.set(c);
    },
  });
  const stopPos = numberInput({ value: g.stops[0].pos, min: 0, max: 100, step: 1, onInput: (v) => Number.isFinite(+v) && stops.update(selStop, { pos: Math.min(100, Math.max(0, +v)) }) });
  const stops = stopEditor({
    stops: g.stops,
    onChange: (s) => {
      g.stops = s;
      update();
    },
    onSelect: (i, s) => {
      selStop = i;
      if (!s) return;
      const c = parseColor(s.color);
      if (c) stopPicker.set(c);
      stopField.set(s.color);
      if (document.activeElement !== stopPos) stopPos.value = String(Math.round(s.pos * 10) / 10);
    },
  });
  const delBtn = button('', { icon: 'trash', title: 'Remove selected stop', onClick: () => (g.stops.length > 2 ? stops.remove() : toast('A gradient needs at least two colors', 'error')) });
  const reverse = button('Reverse', {
    size: 'sm',
    variant: 'ghost',
    icon: 'arrow-left-right',
    onClick: () => {
      g.stops = sortStops(g.stops).map((s) => ({ ...s, pos: 100 - s.pos })).reverse();
      stops.set(g.stops);
      update();
    },
  });
  const randomBtn = button('Random', {
    size: 'sm',
    variant: 'ghost',
    icon: 'shuffle',
    onClick: () => {
      const n = 2 + Math.floor(Math.random() * 2);
      g.stops = Array.from({ length: n }, (_, i) => ({ color: toHex(randomColor()), pos: Math.round((i / (n - 1)) * 100) }));
      g.angle = Math.round(Math.random() * 24) * 15;
      dial.set(g.angle);
      stops.set(g.stops);
      update();
    },
  });

  // --- preview
  const fillEl = h('div');
  const center = h('div', { class: 'gg-center', title: 'Drag to move the gradient center' });
  const prev = h('div', { class: 'gg-prev' }, fillEl, center);
  center.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    center.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => {
      const r = prev.getBoundingClientRect();
      g.cx = Math.round(Math.min(100, Math.max(0, ((ev.clientX - r.left) / r.width) * 100)));
      g.cy = Math.round(Math.min(100, Math.max(0, ((ev.clientY - r.top) / r.height) * 100)));
      cxIn.value = String(g.cx);
      cyIn.value = String(g.cy);
      update(false);
    };
    const up = () => {
      center.removeEventListener('pointermove', move);
      center.removeEventListener('pointerup', up);
    };
    center.addEventListener('pointermove', move);
    center.addEventListener('pointerup', up);
  });

  const code = codePanel('CSS');

  // --- export
  const wIn = numberInput({ value: 1920, min: 1, max: 8000, step: 1 });
  const hIn = numberInput({ value: 1080, min: 1, max: 8000, step: 1 });
  const sizeChips = h(
    'div',
    { class: 'gg-sizes' },
    SIZES.map(([label, w, hh]) => button(label, { size: 'sm', variant: 'ghost', onClick: () => ((wIn.value = String(w)), (hIn.value = String(hh))) })),
  );
  const dlBtn = button('Download PNG', {
    variant: 'primary',
    icon: 'download',
    onClick: () =>
      busy(dlBtn, async () => {
        const w = Math.round(Number(wIn.value));
        const hh = Math.round(Number(hIn.value));
        if (!(w > 0 && hh > 0 && w <= 8000 && hh <= 8000)) return toast('Enter a width and height between 1 and 8000 px', 'error');
        const c = createCanvas(w, hh);
        paintGradient(c.getContext('2d')!, g, 0, 0, w, hh);
        downloadBlob(await canvasToBlob(c), `gradient-${w}x${hh}.png`);
      }, 'Rendering…'),
  });

  function sync() {
    const lin = g.type === 'linear';
    const rad = g.type === 'radial';
    angleField.hidden = rad;
    (angleField.querySelector('.tk-label') as HTMLElement).textContent = g.type === 'conic' ? 'Start angle (from)' : 'Angle';
    radialFields.hidden = !rad;
    posFields.hidden = lin;
    update();
  }

  function update(full = true) {
    const css = gradientCss(g);
    const fallback = g.space !== 'srgb' ? gradientCss(g, { space: false }) : '';
    fillEl.style.background = css;
    center.hidden = g.type === 'linear';
    center.style.left = g.cx + '%';
    center.style.top = g.cy + '%';
    const first = sortStops(g.stops)[0]?.color ?? '#000';
    const cssText = `background: ${first};${fallback ? `\nbackground: ${fallback};` : ''}\nbackground: ${css};`;
    const tabsList: CodeTab[] = [
      { label: 'CSS', code: `.gradient {\n  ${cssText.replace(/\n/g, '\n  ')}\n}`, filename: 'gradient.css' },
      { label: 'Tailwind', code: `bg-[${css.replace(/\s*,\s*/g, ',').replace(/ /g, '_')}]`, filename: '', plain: true },
      { label: 'Value only', code: css, filename: '', plain: true },
    ];
    code.update(tabsList);
    void full;
  }

  const presetEl = presetChips(
    GRADIENT_PRESETS.map((p) => ({ name: p.name, values: p.g, swatch: gradientCss({ ...defaultGradient(), ...p.g } as Gradient) })),
    (p) => {
      g = { ...defaultGradient(), ...(p.values as Partial<Gradient>) } as Gradient;
      g.stops = g.stops.map((s) => ({ ...s }));
      typeSeg.value = g.type;
      dial.set(g.angle);
      shapeSel.value = g.shape;
      sizeSel.value = g.size;
      spaceSel.value = g.space;
      repeat.input.checked = g.repeating;
      cxIn.value = String(g.cx);
      cyIn.value = String(g.cy);
      stops.set(g.stops);
      sync();
    },
  );

  const left = h(
    'div',
    { class: 'tk-col' },
    panel(
      'Gradient',
      h('div', { class: 'tk-col' }, typeSeg, angleField, radialFields, posFields, field('Interpolation', spaceSel, 'How colors blend between stops'), repeat),
    ),
    panel(
      { title: 'Color stops', actions: [reverse, randomBtn] },
      stops.el,
      h('div', { class: 'tk-hint' }, 'Click the bar to add a stop. Drag stops to move them.'),
      stopPicker.el,
      h('div', { class: 'tk-row', style: 'flex-wrap:nowrap' }, h('div', { style: 'flex:1;min-width:0' }, stopField.el), h('div', { style: 'width:84px' }, stopPos), delBtn),
    ),
  );
  const right = h(
    'div',
    { class: 'tk-col' },
    panel('Preview', prev),
    code.el,
    panel('Presets', presetEl),
    panel(
      'Export image',
      h('div', { class: 'tk-col' }, sizeChips, h('div', { class: 'tk-row', style: 'flex-wrap:nowrap' }, field('Width (px)', wIn), field('Height (px)', hIn)), h('div', { class: 'tk-row' }, dlBtn)),
    ),
  );
  root.append(stack(sideLayout(left, right)));
  setChildren(prev, fillEl, center);
  sync();
};

export default mount;
