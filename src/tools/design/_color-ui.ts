/** Small UI pieces shared by the color tools (swatch strips, color text inputs). */
import { h, copyText, toast, input } from '../../lib/ui';
import { ensureStyles } from './_css';
import { parseColor, toHex, readableOn, type RGBA } from './_color';

const CSS = `
.ds-strip{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px}
.ds-tile{display:flex;flex-direction:column;gap:4px;min-width:0;cursor:pointer;border:0;background:none;padding:0;font:inherit;color:var(--text-2)}
.ds-tile>i{display:block;height:44px;border-radius:9px;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--text) 12%,transparent);transition:transform .12s}
.ds-tile:hover>i{transform:translateY(-2px)}
.ds-tile:focus-visible{outline:none}.ds-tile:focus-visible>i{box-shadow:var(--ring)}
.ds-tile>span{font-family:var(--mono);font-size:.68rem;text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ds-tile[aria-current=true]>i{outline:2px solid var(--text);outline-offset:2px}
.ds-cin{display:flex;gap:6px;align-items:center}
.ds-cin .ds-dot{width:38px;height:38px;flex:none;border-radius:9px;border:1px solid var(--border-strong);background-clip:padding-box;position:relative;overflow:hidden;cursor:pointer}
.ds-cin .ds-dot input{position:absolute;inset:-8px;width:calc(100% + 16px);height:calc(100% + 16px);opacity:0;cursor:pointer}
.ds-cin .tk-input.bad{border-color:var(--danger)}
`;

export function swatchStrip(
  colors: { color: RGBA; label?: string }[],
  o: { onPick?: (c: RGBA) => void; current?: string; showLabel?: boolean } = {},
): HTMLElement {
  ensureStyles({ id: 'color-ui', css: CSS });
  return h(
    'div',
    { class: 'ds-strip' },
    colors.map(({ color, label }) => {
      const hx = toHex(color);
      return h(
        'button',
        {
          type: 'button',
          class: 'ds-tile',
          title: `${label ? label + ' · ' : ''}${hx} — click to ${o.onPick ? 'use' : 'copy'}`,
          'aria-current': o.current && o.current === hx ? 'true' : undefined,
          onClick: async () => {
            if (o.onPick) o.onPick(color);
            else {
              await copyText(hx);
              toast(`Copied ${hx}`);
            }
          },
        },
        h('i', { style: { background: hx } }),
        o.showLabel === false ? null : h('span', null, label ?? hx.replace('#', '')),
      );
    }),
  );
}

/** Text input that accepts any color notation, with a native color swatch button. */
export function colorField(o: { value: string; onInput: (c: RGBA, text: string) => void; placeholder?: string }) {
  ensureStyles({ id: 'color-ui', css: CSS });
  const initial = parseColor(o.value) ?? { r: 0, g: 0, b: 0, a: 1 };
  const native = h('input', { type: 'color', 'aria-label': 'Pick color' });
  native.value = toHex({ ...initial, a: 1 });
  const dot = h('label', { class: 'ds-dot', style: { background: toHex(initial) } }, native);
  const txt = input({ value: o.value, mono: true, placeholder: o.placeholder ?? '#hex, rgb(), hsl(), oklch(), name…' });
  txt.setAttribute('aria-label', 'Color value');
  const el = h('div', { class: 'ds-cin' }, dot, txt);
  const setDot = (c: RGBA) => {
    dot.style.background = toHex(c);
    native.value = toHex({ ...c, a: 1 });
  };
  txt.addEventListener('input', () => {
    const c = parseColor(txt.value);
    txt.classList.toggle('bad', !c && txt.value.trim() !== '');
    if (c) {
      setDot(c);
      o.onInput(c, txt.value);
    }
  });
  native.addEventListener('input', () => {
    const c = parseColor(native.value)!;
    txt.value = native.value;
    txt.classList.remove('bad');
    setDot(c);
    o.onInput(c, native.value);
  });
  return {
    el,
    input: txt,
    set(c: RGBA | string) {
      const col = typeof c === 'string' ? parseColor(c) : c;
      if (!col) return;
      txt.value = typeof c === 'string' ? c : toHex(col);
      txt.classList.remove('bad');
      setDot(col);
    },
    get value(): RGBA {
      return parseColor(txt.value) ?? initial;
    },
  };
}

export const textOn = (c: RGBA) => readableOn(c);
