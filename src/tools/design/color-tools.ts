import type { ToolMount } from '../types';
import { h, panel, stack, button, setChildren, badge, toast, persisted, copyText, sideLayout } from '../../lib/ui';
import { ensureStyles, valueRow } from './_css';
import { colorPicker } from './_picker';
import { swatchStrip, colorField } from './_color-ui';
import {
  parseColor,
  toHex,
  fmtRgb,
  fmtHsl,
  fmtHsv,
  fmtHwb,
  fmtCmyk,
  fmtLab,
  fmtLch,
  fmtOklab,
  fmtOklch,
  contrastRatio,
  readableOn,
  nearestNamed,
  mix,
  rotateHue,
  randomColor,
  over,
  type RGBA,
} from './_color';

const CSS = `
.ct-hero{position:relative;border-radius:var(--radius-lg);min-height:170px;padding:18px 20px;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;border:1px solid var(--border)}
.ct-hero .ct-big{font-size:2rem;font-weight:750;letter-spacing:-.02em;font-family:var(--mono)}
.ct-hero .ct-name{font-size:.9rem;opacity:.85}
.ct-cmp{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.ct-cmp>div{border-radius:10px;padding:10px 12px;display:flex;align-items:center;justify-content:space-between;gap:8px;border:1px solid var(--border);font-weight:700}
.ct-cmp small{font-weight:600;font-size:.78rem}
.ct-harm{display:grid;grid-template-columns:120px 1fr;gap:10px 14px;align-items:center}
.ct-harm>span{font-size:.8rem;font-weight:600;color:var(--text-2)}
@media (max-width:600px){.ct-harm{grid-template-columns:1fr}}
`;

const mount: ToolMount = (root) => {
  ensureStyles({ id: 'color-tools', css: CSS });
  const last = persisted<string>('color-tools:last', '#6d5efc');
  const recent = persisted<string[]>('color-tools:recent', []);
  let color: RGBA = parseColor(last.get()) ?? parseColor('#6d5efc')!;

  const picker = colorPicker({ value: color, alpha: true, onInput: (c) => setColor(c, 'picker') });
  const field = colorField({ value: toHex(color), onInput: (c) => setColor(c, 'field') });
  const hasEyeDropper = typeof (window as any).EyeDropper === 'function';
  const eye = button('Eyedropper', {
    icon: 'pipette',
    title: hasEyeDropper ? 'Pick a color from anywhere on your screen' : 'Your browser does not support the screen eyedropper (try Chrome or Edge on desktop)',
    disabled: !hasEyeDropper,
    onClick: async () => {
      try {
        const res = await new (window as any).EyeDropper().open();
        const c = parseColor(res.sRGBHex);
        if (c) setColor(c, 'eye');
      } catch {
        /* cancelled */
      }
    },
  });
  const rand = button('Random', { icon: 'shuffle', onClick: () => setColor(randomColor(), 'random') });

  const hero = h('div', { class: 'ct-hero' });
  const formats = h('div', { class: 'ds-rowlist' });
  const shades = h('div', { class: 'tk-col' });
  const harmonies = h('div', { class: 'ct-harm' });
  const recentBox = h('div');
  const cmp = h('div', { class: 'ct-cmp' });

  let recentTimer: ReturnType<typeof setTimeout> | undefined;
  function remember() {
    clearTimeout(recentTimer);
    recentTimer = setTimeout(() => {
      const hx = toHex(color);
      const list = [hx, ...recent.get().filter((x) => x !== hx)].slice(0, 16);
      recent.set(list);
      renderRecent();
    }, 900);
  }

  function setColor(c: RGBA, from: string) {
    color = c;
    if (from !== 'picker') picker.set(c);
    if (from !== 'field') field.set(toHex(c));
    last.set(toHex(c));
    render();
    remember();
  }

  function render() {
    const hx = toHex(color);
    const solid = { ...color, a: 1 };
    const shown = over(color, { r: 255, g: 255, b: 255, a: 1 });
    const ink = readableOn(shown);
    const named = nearestNamed(solid);
    hero.style.background = `linear-gradient(${hx}, ${hx}), var(--checker)`;
    hero.style.color = ink;
    setChildren(
      hero,
      h('div', null, h('div', { class: 'ct-big' }, hx.toUpperCase()), h('div', { class: 'ct-name' }, named.distance < 0.003 ? named.name : `close to ${named.name}`)),
      h('div', { class: 'tk-row' }, h('span', { style: 'font-size:.85rem;font-weight:600' }, fmtOklch(color))),
    );
    const rows: [string, string][] = [
      ['HEX', hx],
      ['RGB', fmtRgb(color)],
      ['HSL', fmtHsl(color)],
      ['HSV', fmtHsv(color)],
      ['HWB', fmtHwb(color)],
      ['CMYK', fmtCmyk(color)],
      ['LAB', fmtLab(color)],
      ['LCH', fmtLch(color)],
      ['OKLAB', fmtOklab(color)],
      ['OKLCH', fmtOklch(color)],
      ['Name', named.name + (named.distance < 0.003 ? '' : ` (≈ ${named.hex})`)],
    ];
    if (color.a === 1) rows.splice(1, 0, ['HEX8', hx + 'ff']);
    setChildren(formats, rows.map(([k, v]) => valueRow(k, v)));

    // Contrast against white and black
    const cw = contrastRatio(solid, { r: 255, g: 255, b: 255, a: 1 });
    const cb = contrastRatio(solid, { r: 0, g: 0, b: 0, a: 1 });
    const cmpCell = (bg: string, fg: string, ratio: number) =>
      h(
        'div',
        { style: { background: bg, color: fg } },
        h('span', null, 'Aa'),
        h('small', null, `${(Math.floor(ratio * 100) / 100).toFixed(2)}:1 `, badge(ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : ratio >= 3 ? 'AA large' : 'Fail', ratio >= 4.5 ? 'ok' : ratio >= 3 ? 'warn' : 'bad')),
      );
    setChildren(cmp, cmpCell('#ffffff', toHex(solid), cw), cmpCell('#000000', toHex(solid), cb));

    // Tints and shades
    const tints = Array.from({ length: 10 }, (_, i) => ({ color: mix(solid, { r: 255, g: 255, b: 255, a: 1 }, (10 - i) / 11), label: `${Math.round(((10 - i) / 11) * 100)}%` }));
    const shadeList = Array.from({ length: 10 }, (_, i) => ({ color: mix(solid, { r: 0, g: 0, b: 0, a: 1 }, (i + 1) / 11), label: `${Math.round(((i + 1) / 11) * 100)}%` }));
    const pick = (c: RGBA) => setColor({ ...c, a: 1 }, 'tile');
    setChildren(
      shades,
      h('div', { class: 'tk-hint' }, 'Tints (mixed with white)'),
      swatchStrip(tints.map((t) => ({ color: t.color })), { onPick: pick }),
      h('div', { class: 'tk-hint' }, 'Shades (mixed with black)'),
      swatchStrip(shadeList.map((t) => ({ color: t.color })), { onPick: pick }),
    );

    const harm: [string, number[]][] = [
      ['Complementary', [0, 180]],
      ['Analogous', [-30, 0, 30]],
      ['Triadic', [0, 120, 240]],
      ['Split complementary', [0, 150, 210]],
      ['Tetradic', [0, 90, 180, 270]],
    ];
    setChildren(
      harmonies,
      harm.flatMap(([name, degs]) => [
        h('span', null, name),
        swatchStrip(degs.map((d) => ({ color: d === 0 ? solid : rotateHue(solid, d) })), { onPick: pick, current: toHex(solid) }),
      ]),
    );
  }

  function renderRecent() {
    const list = recent.get();
    setChildren(
      recentBox,
      list.length
        ? swatchStrip(list.map((x) => ({ color: parseColor(x)! })), { onPick: (c) => setColor(c, 'recent'), showLabel: false })
        : h('div', { class: 'tk-hint' }, 'Colors you pick will appear here.'),
    );
  }

  const left = h(
    'div',
    { class: 'tk-col' },
    panel('Pick a color', picker.el, h('div', { style: 'margin-top:12px' }, field.el), h('div', { class: 'tk-row', style: 'margin-top:10px' }, eye, rand)),
    panel(
      {
        title: 'Recent',
        actions: [
          button('', {
            size: 'sm',
            variant: 'ghost',
            icon: 'trash',
            title: 'Clear recent colors',
            onClick: () => {
              recent.set([]);
              renderRecent();
            },
          }),
        ],
      },
      recentBox,
    ),
  );
  const right = h(
    'div',
    { class: 'tk-col' },
    hero,
    cmp,
    panel(
      {
        title: 'Color codes',
        actions: [
          button('Copy all', {
            size: 'sm',
            icon: 'copy',
            onClick: async () => {
              const text = [...formats.querySelectorAll('.ds-out-row')].map((r) => `${r.children[0].textContent}: ${r.children[1].textContent}`).join('\n');
              await copyText(text);
              toast('Copied all formats');
            },
          }),
        ],
      },
      formats,
    ),
    panel('Tints & shades', shades),
    panel('Harmonies', harmonies),
  );
  root.append(stack(sideLayout(left, right)));
  render();
  renderRecent();
};

export default mount;
