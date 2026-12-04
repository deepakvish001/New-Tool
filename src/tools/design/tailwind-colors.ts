import type { ToolMount } from '../types';
import { h, panel, stack, setChildren, segmented, select, field, input, copyText, toast } from '../../lib/ui';
import { ensureStyles } from './_css';
import { parseColor, toHex, fmtRgb, fmtHsl, fmtOklch, readableOn } from './_color';
import { TW_V3, TW_V4, TW_SHADES } from './_tailwind';

const mount: ToolMount = (root) => {
  ensureStyles({
    id: 'twcolors',
    css: `.tw-grid{display:grid;grid-template-columns:90px repeat(11,minmax(0,1fr));gap:4px;align-items:center}
.tw-head{font-size:.7rem;font-weight:700;color:var(--text-3);text-align:center}
.tw-name{font-size:.8rem;font-weight:650;color:var(--text-2);text-transform:capitalize}
.tw-sw{height:44px;border-radius:8px;border:0;cursor:pointer;position:relative;box-shadow:inset 0 0 0 1px rgba(0,0,0,.06);font:inherit;font-size:.62rem;font-family:var(--mono);color:transparent;transition:transform .1s}
.tw-sw:hover,.tw-sw:focus-visible{transform:scale(1.12);z-index:2;color:inherit;box-shadow:0 4px 14px rgba(0,0,0,.25);outline:none}
.tw-wrap{overflow-x:auto}
.tw-wrap .tw-grid{min-width:760px}`,
  });
  const version = segmented(
    [
      { value: 'v4', label: 'Tailwind v4 (OKLCH)' },
      { value: 'v3', label: 'Tailwind v3 (HEX)' },
    ],
    { value: 'v4', onChange: () => render() },
  );
  const format = select(
    [
      { value: 'class-bg', label: 'Class: bg-red-500' },
      { value: 'class-text', label: 'Class: text-red-500' },
      { value: 'var', label: 'CSS variable: var(--color-red-500)' },
      { value: 'hex', label: 'HEX' },
      { value: 'rgb', label: 'RGB' },
      { value: 'hsl', label: 'HSL' },
      { value: 'oklch', label: 'OKLCH' },
    ],
    { value: 'hex', onChange: () => render() },
  );
  const filter = input({ placeholder: 'Filter colors, e.g. blue, gray' });
  filter.addEventListener('input', () => render());
  const grid = h('div', { class: 'tw-grid' });

  function render() {
    const pal = version.value === 'v4' ? TW_V4 : TW_V3;
    const q = filter.value.trim().toLowerCase();
    const names = Object.keys(pal).filter((n) => !q || n.includes(q));
    const cells: HTMLElement[] = [h('span'), ...TW_SHADES.map((s) => h('span', { class: 'tw-head' }, s))];
    for (const name of names) {
      cells.push(h('span', { class: 'tw-name' }, name));
      for (const shade of TW_SHADES) {
        const raw = pal[name][shade];
        const c = parseColor(raw);
        if (!c) {
          cells.push(h('span'));
          continue;
        }
        const hx = toHex(c);
        const value = () => {
          switch (format.value) {
            case 'class-bg':
              return `bg-${name}-${shade}`;
            case 'class-text':
              return `text-${name}-${shade}`;
            case 'var':
              return `var(--color-${name}-${shade})`;
            case 'rgb':
              return fmtRgb(c);
            case 'hsl':
              return fmtHsl(c);
            case 'oklch':
              return version.value === 'v4' ? raw : fmtOklch(c);
            default:
              return hx;
          }
        };
        cells.push(
          h(
            'button',
            {
              type: 'button',
              class: 'tw-sw',
              style: { background: version.value === 'v4' ? raw : hx, color: readableOn(c) },
              title: `${name}-${shade} · ${hx}${version.value === 'v4' ? ' · ' + raw : ''}`,
              'aria-label': `${name} ${shade}`,
              onClick: async () => {
                const v = value();
                await copyText(v);
                toast(`Copied ${v}`);
              },
            },
            shade,
          ),
        );
      }
    }
    setChildren(grid, cells);
  }
  root.append(
    stack(
      panel(null, h('div', { class: 'tk-row', style: 'align-items:flex-end;gap:14px' }, field('Version', version), field('Copy as', format), h('div', { style: 'flex:1;min-width:200px' }, field('Filter', filter)))),
      panel('Default palette — click any shade to copy', h('div', { class: 'tw-wrap' }, grid), h('div', { class: 'tk-hint', style: 'margin-top:10px' }, 'Tailwind v4 defines its palette in OKLCH; HEX and RGB values are the closest sRGB colors.')),
    ),
  );
  render();
};

export default mount;
