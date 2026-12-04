/** Angle dial control (0deg = up, clockwise, like CSS). */
import { h, numberInput } from '../../lib/ui';
import { ensureStyles } from './_css';

const CSS = `
.ds-dial-wrap{display:flex;align-items:center;gap:12px}
.ds-dial{position:relative;width:64px;height:64px;flex:none;border-radius:50%;background:var(--surface-2);border:1px solid var(--border-strong);cursor:pointer;touch-action:none;outline:none}
.ds-dial:focus-visible{box-shadow:var(--ring)}
.ds-dial>i{position:absolute;left:50%;top:50%;width:2px;height:26px;margin-left:-1px;background:var(--accent);transform-origin:50% 0;border-radius:2px}
.ds-dial>b{position:absolute;left:50%;top:50%;width:8px;height:8px;margin:-4px 0 0 -4px;border-radius:50%;background:var(--accent)}
.ds-dial-wrap .tk-input{width:90px}
`;

export function angleDial(o: { value: number; onInput: (deg: number) => void; snap?: number }) {
  ensureStyles({ id: 'dial', css: CSS });
  let v = o.value;
  const needle = h('i');
  const dial = h('div', { class: 'ds-dial', tabindex: 0, role: 'slider', 'aria-label': 'Angle', 'aria-valuemin': 0, 'aria-valuemax': 360 }, needle, h('b'));
  const num = numberInput({ value: v, min: 0, max: 360, step: 1, onInput: (s) => {
    const n = Number(s);
    if (Number.isFinite(n)) set(n, true, false);
  } });
  const el = h('div', { class: 'ds-dial-wrap' }, dial, h('div', { class: 'tk-row', style: 'gap:6px' }, num, h('span', { class: 'tk-hint' }, 'deg')));
  function paint() {
    needle.style.transform = `rotate(${v + 180}deg)`;
    dial.setAttribute('aria-valuenow', String(Math.round(v)));
  }
  function set(n: number, fire: boolean, updateInput = true) {
    v = ((Math.round(n) % 360) + 360) % 360;
    if (updateInput) num.value = String(v);
    paint();
    if (fire) o.onInput(v);
  }
  dial.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    dial.focus();
    dial.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => {
      const r = dial.getBoundingClientRect();
      let deg = (Math.atan2(ev.clientX - (r.left + r.width / 2), -(ev.clientY - (r.top + r.height / 2))) * 180) / Math.PI;
      if (ev.shiftKey || o.snap) deg = Math.round(deg / (o.snap ?? 15)) * (o.snap ?? 15);
      set(deg, true);
    };
    move(e);
    const up = () => {
      dial.removeEventListener('pointermove', move);
      dial.removeEventListener('pointerup', up);
    };
    dial.addEventListener('pointermove', move);
    dial.addEventListener('pointerup', up);
  });
  dial.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    set(v + d * (e.shiftKey ? 15 : 1), true);
  });
  paint();
  return { el, set: (n: number) => set(n, false), get value() { return v; } };
}
