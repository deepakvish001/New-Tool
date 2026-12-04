/**
 * Colour blindness tools:
 *  - image-color-blindness: preview images under 8 types of colour vision deficiency.
 *  - color-blindness-simulator: palettes (hex colours) AND images, with "hard to tell apart" warnings.
 */
import type { ToolMount } from '../types';
import { h, stack, panel, tabs, textarea, setChildren, copyText, toast, button, notice, badge, debounce } from '../../lib/ui';
import { effectStudio } from './_fx-studio';
import { CVD_EFFECTS, CVD_MAP, CVD_TYPES, simulate, deltaE } from './_fx-cvd';
import { rgbToHex, hexToRgb, luma, type RGB } from './_fx-core';

const imageSim = effectStudio({
  items: CVD_EFFECTS,
  defaultId: 'deuteranopia',
  galleryTitle: 'Vision types',
  strength: false,
  suffix: (id) => `-${id}`,
  previewMax: 1400,
  note: (id) => CVD_MAP[id]?.note ?? '',
});

function parseColors(s: string): RGB[] {
  const out: RGB[] = [];
  const re = /rgba?\(\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})[^)]*\)|#?\b([0-9a-f]{6}|[0-9a-f]{3})\b/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    if (m[1] !== undefined) out.push([Math.min(255, +m[1]), Math.min(255, +m[2]), Math.min(255, +m[3])]);
    else out.push(hexToRgb(m[4]));
    if (out.length >= 24) break;
  }
  return out;
}

const paletteSim: ToolMount = (root) => {
  const input = textarea({
    rows: 3,
    mono: true,
    value: '#e63946, #2a9d8f, #e9c46a, #264653, #f4a261, #8ab17d',
    placeholder: 'Paste colours: #ff0000, #00ff00, rgb(0,0,255) …',
    onInput: () => run(),
  });
  input.style.minHeight = '0';
  const grid = h('div', { style: 'overflow-x:auto' });
  const issues = h('div', { class: 'tk-col' });
  const swatch = (c: RGB, small = false) => {
    const hex = rgbToHex(c[0], c[1], c[2]);
    const dark = luma(c[0], c[1], c[2]) < 140;
    return h(
      'button',
      {
        type: 'button',
        title: `Copy ${hex}`,
        onClick: async () => {
          await copyText(hex);
          toast(`Copied ${hex}`);
        },
        style: `background:${hex};color:${dark ? '#fff' : '#111'};border:1px solid rgba(0,0,0,.08);border-radius:10px;height:${small ? 44 : 56}px;min-width:84px;flex:1;font:600 11px var(--mono, monospace);display:flex;align-items:flex-end;justify-content:center;padding:6px;cursor:pointer`,
      },
      hex,
    );
  };
  function run() {
    const cols = parseColors(input.value);
    if (!cols.length) {
      setChildren(grid, notice('Enter at least one colour, e.g. #3366ff.', 'warn'));
      setChildren(issues);
      return;
    }
    const rows: [string, string, RGB[]][] = [['normal', 'Normal vision', cols], ...CVD_TYPES.map((t) => [t.id, t.name, cols.map((c) => simulate(c, t.id))] as [string, string, RGB[]])];
    setChildren(
      grid,
      h(
        'div',
        { style: 'display:grid;grid-template-columns:150px 1fr;gap:8px 12px;align-items:center;min-width:520px' },
        rows.flatMap(([id, name, list]) => [
          h('div', null, h('div', { style: 'font-weight:600;font-size:.85rem' }, name), id !== 'normal' ? h('div', { class: 'tk-hint', style: 'font-size:.72rem' }, `${CVD_MAP[id].severity}% severity`) : null),
          h(
            'div',
            { style: 'display:flex;gap:6px;align-items:center' },
            list.map((c) => swatch(c, id !== 'normal')),
            button('', {
              size: 'sm',
              variant: 'ghost',
              icon: 'copy',
              title: 'Copy these colours',
              onClick: async () => {
                await copyText(list.map((c) => rgbToHex(c[0], c[1], c[2])).join(', '));
                toast('Colours copied');
              },
            }),
          ),
        ]),
      ),
    );
    // pairs that are distinct normally but collapse for a deficiency
    const found: HTMLElement[] = [];
    for (const t of CVD_TYPES) {
      if (t.base === 'achroma' && t.severity < 100) continue;
      const sim = cols.map((c) => simulate(c, t.id));
      for (let i = 0; i < cols.length; i++)
        for (let j = i + 1; j < cols.length; j++) {
          const normal = deltaE(cols[i], cols[j]);
          const d = deltaE(sim[i], sim[j]);
          if (normal >= 12 && d < 12) {
            const a = rgbToHex(...cols[i]), b = rgbToHex(...cols[j]);
            found.push(
              h(
                'div',
                { class: 'tk-row', style: 'gap:10px' },
                badge(t.name, d < 6 ? 'bad' : 'warn'),
                h('span', { style: `display:inline-block;width:18px;height:18px;border-radius:5px;background:${a};border:1px solid rgba(0,0,0,.1)` }),
                h('span', { class: 'tk-mono', style: 'font-size:.8rem' }, a),
                h('span', null, 'and'),
                h('span', { style: `display:inline-block;width:18px;height:18px;border-radius:5px;background:${b};border:1px solid rgba(0,0,0,.1)` }),
                h('span', { class: 'tk-mono', style: 'font-size:.8rem' }, b),
                h('span', { class: 'tk-hint' }, `difference ${d.toFixed(1)} (normally ${normal.toFixed(1)})`),
              ),
            );
          }
        }
    }
    setChildren(
      issues,
      found.length
        ? [notice(`${found.length} colour pair${found.length === 1 ? '' : 's'} may be hard to tell apart. Don't rely on colour alone for these: add labels, patterns or a lightness difference.`, 'warn'), ...found]
        : notice(cols.length > 1 ? 'No problem pairs found: every pair of colours stays distinguishable for all simulated types.' : 'Add two or more colours to check whether they can be told apart.', 'success'),
    );
  }
  root.append(
    stack(
      panel({ title: 'Your colours' }, input, h('div', { class: 'tk-hint', style: 'margin-top:6px' }, 'Hex (#e63946 or e63946), short hex (#f00) and rgb() values are recognised. Click a swatch to copy it.')),
      panel('How they look', grid),
      panel('Accessibility check', issues),
    ),
  );
  run();
  void debounce;
};

const combined: ToolMount = (root, ctx) => {
  const host = h('div');
  const mounted: Record<string, HTMLElement> = {};
  const show = (id: string) => {
    for (const el of Object.values(mounted)) el.hidden = true;
    if (!mounted[id]) {
      const el = h('div');
      mounted[id] = el;
      host.append(el);
      if (id === 'palette') paletteSim(el, ctx);
      else imageSim(el, ctx);
    }
    mounted[id].hidden = false;
  };
  const t = tabs(
    [
      { id: 'palette', label: 'Colour palette' },
      { id: 'image', label: 'Image' },
    ],
    { value: ctx.handoff.length ? 'image' : 'palette', onChange: show },
  );
  root.append(stack(t, host));
  show(t.value);
};

export default {
  'image-color-blindness': imageSim,
  'color-blindness-simulator': combined,
};
