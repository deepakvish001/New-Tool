/**
 * Visual color picker: saturation/value area, hue slider and optional alpha slider.
 * Keeps HSV state internally so the hue does not jump when the color is grey.
 */
import { h } from '../../lib/ui';
import { ensureStyles } from './_css';
import { fromHsv, toHsv, toHex, type RGBA } from './_color';

const CSS = `
.ds-picker{display:flex;flex-direction:column;gap:12px;user-select:none;-webkit-user-select:none}
.ds-sv{position:relative;height:220px;border-radius:12px;cursor:crosshair;touch-action:none;outline:none;box-shadow:inset 0 0 0 1px rgba(0,0,0,.08)}
.ds-sv:focus-visible{box-shadow:var(--ring)}
.ds-sv-white,.ds-sv-black{position:absolute;inset:0;border-radius:inherit;pointer-events:none}
.ds-sv-white{background:linear-gradient(to right,#fff,rgba(255,255,255,0))}
.ds-sv-black{background:linear-gradient(to top,#000,rgba(0,0,0,0))}
.ds-thumb{position:absolute;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.25),0 2px 6px rgba(0,0,0,.3);pointer-events:none}
.ds-slider{position:relative;height:16px;border-radius:99px;cursor:pointer;touch-action:none;outline:none;box-shadow:inset 0 0 0 1px rgba(0,0,0,.08)}
.ds-slider:focus-visible{box-shadow:var(--ring)}
.ds-slider .ds-thumb{top:50%}
.ds-hue{background:linear-gradient(to right,#f00 0%,#ff0 16.66%,#0f0 33.33%,#0ff 50%,#00f 66.66%,#f0f 83.33%,#f00 100%)}
.ds-alpha{background:var(--checker)}
.ds-alpha>i{position:absolute;inset:0;border-radius:inherit}
`;

export interface Picker {
  el: HTMLElement;
  set(c: RGBA): void;
  get(): RGBA;
}

export function colorPicker(o: { value: RGBA; alpha?: boolean; onInput: (c: RGBA) => void; height?: number }): Picker {
  ensureStyles({ id: 'picker', css: CSS });
  let [hh, ss, vv] = toHsv(o.value);
  let aa = o.value.a;
  const svThumb = h('div', { class: 'ds-thumb' });
  const sv = h(
    'div',
    { class: 'ds-sv', tabindex: 0, role: 'slider', 'aria-label': 'Saturation and brightness' },
    h('div', { class: 'ds-sv-white' }),
    h('div', { class: 'ds-sv-black' }),
    svThumb,
  );
  if (o.height) sv.style.height = o.height + 'px';
  const hueThumb = h('div', { class: 'ds-thumb' });
  const hue = h('div', { class: 'ds-slider ds-hue', tabindex: 0, role: 'slider', 'aria-label': 'Hue', 'aria-valuemin': 0, 'aria-valuemax': 360 }, hueThumb);
  const alphaFill = h('i');
  const alphaThumb = h('div', { class: 'ds-thumb' });
  const alpha = h('div', { class: 'ds-slider ds-alpha', tabindex: 0, role: 'slider', 'aria-label': 'Opacity', 'aria-valuemin': 0, 'aria-valuemax': 100 }, alphaFill, alphaThumb);
  const el = h('div', { class: 'ds-picker' }, sv, hue, o.alpha ? alpha : null);

  const current = (): RGBA => ({ ...fromHsv(hh, ss, vv), a: aa });
  function paint() {
    sv.style.background = `hsl(${hh} 100% 50%)`;
    svThumb.style.left = ss + '%';
    svThumb.style.top = 100 - vv + '%';
    const c = current();
    svThumb.style.background = toHex({ ...c, a: 1 });
    hueThumb.style.left = (hh / 360) * 100 + '%';
    hueThumb.style.background = `hsl(${hh} 100% 50%)`;
    hue.setAttribute('aria-valuenow', String(Math.round(hh)));
    const solid = toHex({ ...c, a: 1 });
    alphaFill.style.background = `linear-gradient(to right, ${solid}00, ${solid})`;
    alphaThumb.style.left = aa * 100 + '%';
    alphaThumb.style.background = solid;
    alpha.setAttribute('aria-valuenow', String(Math.round(aa * 100)));
  }
  const emit = () => {
    paint();
    o.onInput(current());
  };
  function drag(target: HTMLElement, onMove: (fx: number, fy: number) => void) {
    const move = (e: PointerEvent) => {
      const r = target.getBoundingClientRect();
      onMove(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)));
      emit();
    };
    target.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      target.focus();
      target.setPointerCapture(e.pointerId);
      move(e);
      const up = () => {
        target.removeEventListener('pointermove', move);
        target.removeEventListener('pointerup', up);
        target.removeEventListener('pointercancel', up);
      };
      target.addEventListener('pointermove', move);
      target.addEventListener('pointerup', up);
      target.addEventListener('pointercancel', up);
    });
  }
  drag(sv, (x, y) => {
    ss = x * 100;
    vv = (1 - y) * 100;
  });
  drag(hue, (x) => (hh = Math.min(359.9, x * 360)));
  drag(alpha, (x) => (aa = Math.round(x * 100) / 100));
  const key = (target: HTMLElement, fn: (dx: number, dy: number, big: boolean) => void) =>
    target.addEventListener('keydown', (e) => {
      const d: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
      const v = d[e.key];
      if (!v) return;
      e.preventDefault();
      fn(v[0], v[1], e.shiftKey);
      emit();
    });
  key(sv, (dx, dy, big) => {
    ss = Math.min(100, Math.max(0, ss + dx * (big ? 10 : 1)));
    vv = Math.min(100, Math.max(0, vv + dy * (big ? 10 : 1)));
  });
  key(hue, (dx, dy, big) => (hh = (hh + (dx || dy) * (big ? 10 : 1) + 360) % 360));
  key(alpha, (dx, dy, big) => (aa = Math.min(1, Math.max(0, Math.round((aa + (dx || dy) * (big ? 0.1 : 0.01)) * 100) / 100))));
  paint();
  return {
    el,
    set(c: RGBA) {
      const [nh, ns, nv] = toHsv(c);
      // Keep hue when the new color has no saturation, keep saturation at zero brightness.
      if (ns > 0.5 && nv > 0.5) hh = nh;
      if (nv > 0.5) ss = ns;
      vv = nv;
      aa = c.a;
      paint();
    },
    get: current,
  };
}
