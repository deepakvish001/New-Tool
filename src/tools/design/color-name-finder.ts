import type { ToolMount } from '../types';
import { h, panel, stack, setChildren, input, copyText, toast, grid2, segmented } from '../../lib/ui';
import { ensureStyles } from './_css';
import { colorField } from './_color-ui';
import { colorPicker } from './_picker';
import { parseColor, toHex, deltaE, readableOn, NAMED, fmtRgb, type RGBA } from './_color';
import { XKCD_COLORS } from './_xkcd-colors';

interface Named {
  name: string;
  hex: string;
  c: RGBA;
  src: 'CSS' | 'Common';
}
const ALL: Named[] = [
  ...[...NAMED].map(([name, hx]) => ({ name, hex: hx, c: parseColor(hx)!, src: 'CSS' as const })),
  ...XKCD_COLORS.split(';').map((p) => {
    const [name, hx] = p.split(':');
    return { name, hex: '#' + hx, c: parseColor('#' + hx)!, src: 'Common' as const };
  }),
];

const mount: ToolMount = (root) => {
  ensureStyles({
    id: 'colorname',
    css: `.cn-hero{border-radius:var(--radius-lg);padding:22px;min-height:150px;display:flex;flex-direction:column;justify-content:flex-end;gap:4px;border:1px solid var(--border)}
.cn-hero b{font-size:1.9rem;letter-spacing:-.02em;line-height:1.1;text-transform:capitalize}
.cn-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px}
.cn-item{display:flex;align-items:center;gap:10px;padding:8px;border:1px solid var(--border);border-radius:12px;background:var(--surface);cursor:pointer;text-align:left;font:inherit;color:var(--text)}
.cn-item:hover{border-color:var(--border-strong);background:var(--surface-2)}
.cn-item i{width:40px;height:40px;border-radius:9px;flex:none;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--text) 12%,transparent)}
.cn-item div{min-width:0;display:flex;flex-direction:column}
.cn-item b{font-size:.88rem;text-transform:capitalize;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cn-item span{font-family:var(--mono);font-size:.72rem;color:var(--text-3)}`,
  });
  let color: RGBA = parseColor('#6d5efc')!;
  const field = colorField({ value: '#6d5efc', onInput: (c) => ((color = { ...c, a: 1 }), picker.set(color), update()) });
  const picker = colorPicker({ value: color, onInput: (c) => ((color = c), field.set(toHex(c)), update()), height: 170 });
  const hero = h('div', { class: 'cn-hero' });
  const matches = h('div', { class: 'cn-list' });
  const src = segmented(
    [
      { value: 'all', label: 'All names' },
      { value: 'CSS', label: 'CSS names only' },
    ],
    { value: 'all', onChange: () => update() },
  );
  const search = input({ placeholder: 'Search color names, e.g. “teal”, “salmon”, “sky”' });
  const results = h('div', { class: 'cn-list' });
  search.addEventListener('input', () => renderSearch());

  const item = (n: Named, extra?: string) =>
    h(
      'button',
      { type: 'button', class: 'cn-item', title: 'Click to use this color', onClick: () => ((color = n.c), field.set(n.hex), picker.set(n.c), update()) },
      h('i', { style: { background: n.hex } }),
      h('div', null, h('b', null, n.name), h('span', null, `${n.hex}${extra ? ' · ' + extra : ''}`), h('span', null, n.src === 'CSS' ? 'CSS color name' : 'Common name')),
    );

  function update() {
    const pool = src.value === 'CSS' ? ALL.filter((n) => n.src === 'CSS') : ALL;
    const ranked = pool.map((n) => ({ n, d: deltaE(color, n.c) })).sort((a, b) => a.d - b.d);
    const seen = new Set<string>();
    const top = ranked.filter(({ n }) => (seen.has(n.name) ? false : (seen.add(n.name), true))).slice(0, 12);
    const best = top[0];
    const hx = toHex(color);
    const exact = best.d < 0.002;
    hero.style.background = hx;
    hero.style.color = readableOn(color);
    setChildren(
      hero,
      h('span', { style: 'font-size:.85rem;opacity:.8' }, exact ? 'This color is' : 'Closest name'),
      h('b', null, best.n.name),
      h('span', { style: 'font-family:var(--mono);font-size:.85rem;opacity:.85' }, `${hx} · ${fmtRgb(color)}${exact ? '' : ` · nearest is ${best.n.hex}`}`),
      h(
        'div',
        { class: 'tk-row', style: 'margin-top:8px' },
        h('button', { type: 'button', class: 'tk-btn sm', onClick: async () => (await copyText(best.n.name), toast(`Copied “${best.n.name}”`)) }, 'Copy name'),
      ),
    );
    setChildren(
      matches,
      top.map(({ n, d }) => item(n, d < 0.002 ? 'exact' : `ΔE ${(d * 100).toFixed(1)}`)),
    );
  }
  function renderSearch() {
    const q = search.value.trim().toLowerCase();
    if (!q) return setChildren(results, h('div', { class: 'tk-hint' }, `${ALL.length.toLocaleString()} names: 148 CSS colors plus ${(ALL.length - 148).toLocaleString()} common color names.`));
    const found = ALL.filter((n) => n.name.toLowerCase().includes(q)).slice(0, 60);
    setChildren(results, found.length ? found.map((n) => item(n)) : h('div', { class: 'tk-hint' }, 'No color names match.'));
  }
  root.append(
    stack(
      grid2(panel('Your color', picker.el, h('div', { style: 'margin-top:12px' }, field.el)), h('div', { class: 'tk-col' }, hero, panel({ title: 'Closest matches', actions: [src] }, matches))),
      panel('Browse names', search, h('div', { style: 'margin-top:12px' }, results)),
    ),
  );
  update();
  renderSearch();
};

export default mount;
