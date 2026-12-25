/** Interactive periodic table. */
import type { ToolMount } from '../types';
import { h, stack, panel, input, select, setChildren, kv, downloadButton, button, type Child } from '../../lib/ui';
import { ELEMENTS, FAMILY, configuration, subName, type ChemElement, type Family } from './_sci-elements';
import { sig, sup } from './_sci-core';

type Metric = 'family' | 'state' | 'en' | 'ie' | 'density' | 'mp' | 'bp' | 'mass';
const METRICS: Record<Exclude<Metric, 'family' | 'state'>, { label: string; unit: string; log?: boolean }> = {
  en: { label: 'Electronegativity', unit: '' }, ie: { label: 'Ionisation energy', unit: 'eV' }, density: { label: 'Density', unit: 'g/cm³', log: true },
  mp: { label: 'Melting point', unit: 'K' }, bp: { label: 'Boiling point', unit: 'K' }, mass: { label: 'Atomic mass', unit: 'u' },
};
const STATE_HUE = { solid: 220, liquid: 185, gas: 35, unknown: 0 };
const massText = (e: ChemElement) => (e.massNumber ? `[${e.mass}]` : String(e.mass));
const NOBLE = [86, 54, 36, 18, 10, 2];
const shortConfig = (z: number) => {
  const core = NOBLE.find((n) => n < z);
  const inner = new Set(core ? configuration(core).map(subName) : []);
  return (core ? `[${ELEMENTS[core - 1].sym}] ` : '') + configuration(z).filter((s) => !inner.has(subName(s))).map((s) => subName(s) + sup(s.e)).join(' ');
};
const temp = (k?: number) => (k === undefined ? '—' : `${sig(k, 5)} K (${sig(k - 273.15, 5)} °C)`);

const mount: ToolMount = (root) => {
  let metric: Metric = 'family';
  let query = '';
  let fam: Family | '' = '';
  let state = '';
  let current = ELEMENTS[25];
  const cells = new Map<number, HTMLButtonElement>();
  const detail = h('div');
  const legend = h('div', { style: 'display:flex;flex-wrap:wrap;gap:6px' });

  const place = (e: ChemElement): [number, number] => (e.group ? [e.period, e.group] : [e.period + 3, e.z - (e.period === 6 ? 57 : 89) + 3]);
  const grid = h('div', { style: 'display:grid;grid-template-columns:repeat(18,minmax(44px,1fr));gap:3px;min-width:850px', role: 'group', 'aria-label': 'Periodic table' });
  for (const e of ELEMENTS) {
    const [r, c] = place(e);
    const b = h(
      'button',
      { type: 'button', title: `${e.name} (${e.sym}), atomic number ${e.z}`, 'aria-label': `${e.name}, atomic number ${e.z}`, onClick: () => pick(e) },
      h('span', { style: 'font-size:.6rem;opacity:.75;line-height:1;align-self:flex-start' }, String(e.z)),
      h('span', { style: 'font-size:1rem;font-weight:700;line-height:1.15' }, e.sym),
      h('span', { class: 'pt-sub', style: 'font-size:.56rem;opacity:.8;line-height:1.1;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap' }),
    ) as HTMLButtonElement;
    b.dataset.pos = `grid-row:${r};grid-column:${c}`;
    cells.set(e.z, b);
    grid.append(b);
  }
  for (const [row, text] of [[6, '57–71'], [7, '89–103']] as const) grid.append(h('div', { style: `grid-row:${row};grid-column:3;display:flex;align-items:center;justify-content:center;font-size:.62rem;color:var(--text-3);border:1px dashed var(--border-strong);border-radius:var(--radius-xs)` }, text));
  grid.append(h('div', { style: 'grid-row:8;height:8px' }));
  grid.addEventListener('keydown', (ev) => {
    const i = [...cells].find(([, b]) => b === document.activeElement)?.[0];
    if (!i) return;
    const [r, c] = place(ELEMENTS[i - 1]);
    const d = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[ev.key];
    if (!d) return;
    ev.preventDefault();
    for (let k = 1; k < 19; k++) {
      const t = ELEMENTS.find((e) => { const p = place(e); return p[0] === r + d[0] * k && p[1] === c + d[1] * k; });
      if (t) return cells.get(t.z)!.focus();
    }
  });

  const matches = (e: ChemElement) => {
    const q = query.toLowerCase();
    if (fam && e.family !== fam) return false;
    if (state && e.state !== state) return false;
    const alias = e.sym === 'Al' ? 'aluminum' : e.sym === 'Cs' ? 'cesium' : e.sym === 'S' ? 'sulphur' : '';
    return !q || e.sym.toLowerCase() === q || e.name.toLowerCase().startsWith(q) || (q.length > 2 && e.name.toLowerCase().includes(q)) || (alias && alias.startsWith(q)) || String(e.z) === q;
  };
  function paint() {
    const isNum = metric !== 'family' && metric !== 'state';
    const m = isNum ? METRICS[metric as keyof typeof METRICS] : null;
    const val = (e: ChemElement) => (isNum ? (e[metric as 'en'] as number | undefined) : undefined);
    const tr = (x: number) => (m?.log ? Math.log10(x) : x);
    const vals = ELEMENTS.map(val).filter((x): x is number => x !== undefined).map(tr);
    const lo = Math.min(...vals);
    const hi = Math.max(...vals);
    for (const e of ELEMENTS) {
      const b = cells.get(e.z)!;
      const v = val(e);
      let bg: string;
      if (metric === 'family') bg = `color-mix(in srgb, hsl(${FAMILY[e.family].hue} 80% 52%) 24%, var(--surface))`;
      else if (metric === 'state') bg = e.state === 'unknown' ? 'var(--surface-3)' : `color-mix(in srgb, hsl(${STATE_HUE[e.state]} 80% 52%) 28%, var(--surface))`;
      else bg = v === undefined ? 'var(--surface-3)' : `color-mix(in srgb, var(--accent) ${Math.round(6 + (62 * (tr(v) - lo)) / (hi - lo))}%, var(--surface))`;
      const on = matches(e);
      const sel = e === current;
      b.setAttribute('style', `${b.dataset.pos};background:${bg};color:var(--text);border:1px solid ${sel ? 'var(--accent)' : 'var(--border)'};border-radius:var(--radius-xs);padding:4px 3px;min-height:54px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;cursor:pointer;font-family:inherit;min-width:0;opacity:${on ? 1 : 0.16};${sel ? 'box-shadow:0 0 0 2px var(--accent);z-index:1;' : ''}`);
      b.setAttribute('aria-pressed', String(sel));
      b.querySelector('.pt-sub')!.textContent = isNum ? (v === undefined ? '—' : sig(v, 3)) : e.massNumber ? `[${e.mass}]` : String(Number(e.mass.toFixed(3)));
    }
    const dot = (bg: string, text: string, on?: () => void, active = false) =>
      h('button', { type: 'button', onClick: on, disabled: !on, 'aria-pressed': on ? String(active) : undefined, style: `display:inline-flex;align-items:center;gap:6px;font:inherit;font-size:.76rem;color:var(--text-2);background:${active ? 'var(--accent-soft)' : 'transparent'};border:1px solid ${active ? 'var(--accent)' : 'var(--border)'};border-radius:999px;padding:3px 10px;cursor:${on ? 'pointer' : 'default'}` }, h('span', { style: `width:10px;height:10px;border-radius:3px;background:${bg}` }), text);
    if (metric === 'family') setChildren(legend, (Object.keys(FAMILY) as Family[]).map((f) => dot(`hsl(${FAMILY[f].hue} 70% 55%)`, FAMILY[f].name, () => { fam = fam === f ? '' : f; paint(); }, fam === f)));
    else if (metric === 'state') setChildren(legend, (['solid', 'liquid', 'gas', 'unknown'] as const).map((s) => dot(s === 'unknown' ? 'var(--border-strong)' : `hsl(${STATE_HUE[s]} 70% 55%)`, s === 'unknown' ? 'Unknown' : s[0].toUpperCase() + s.slice(1), () => { state = state === s ? '' : s; stateSel.value = state; paint(); }, state === s)));
    else {
      const un = (x: number) => `${sig(m!.log ? 10 ** x : x, 3)} ${m!.unit}`.trim();
      setChildren(legend, h('span', { class: 'tk-hint' }, un(lo)), h('span', { style: 'width:160px;height:12px;border-radius:6px;align-self:center;background:linear-gradient(90deg,color-mix(in srgb,var(--accent) 6%,var(--surface)),color-mix(in srgb,var(--accent) 68%,var(--surface)));border:1px solid var(--border)' }), h('span', { class: 'tk-hint' }, un(hi) + (m!.log ? ' (log scale)' : '')), h('span', { class: 'tk-hint' }, 'Grey: no reliable value'));
    }
  }
  function pick(e: ChemElement) {
    current = e;
    paint();
    const f = FAMILY[e.family];
    const shells: number[] = [];
    for (const s of configuration(e.z)) shells[s.n - 1] = (shells[s.n - 1] ?? 0) + s.e;
    const pairs: [string, Child][] = [
      ['Atomic mass', `${massText(e)} u${e.massNumber ? ' (mass number of a long-lived isotope)' : ''}`],
      ['Group, period', `${e.group ?? (e.family === 'l' ? 'lanthanide series' : 'actinide series')}, ${e.period}`],
      ['State at 25 °C', e.state === 'unknown' ? 'Unknown, too few atoms made' : e.state[0].toUpperCase() + e.state.slice(1)],
      ['Electron configuration', shortConfig(e.z) + (e.z >= 104 ? ' (predicted)' : '')],
      ['Electrons per shell', Array.from(shells, (x) => x ?? 0).join(', ')],
      ['Common oxidation states', e.ox.length ? e.ox.map((o) => o.replace('-', '−')).join(', ') : '—'],
      ['Electronegativity (Pauling)', e.en === undefined ? '—' : String(e.en)],
      ['First ionisation energy', e.ie === undefined ? '—' : `${sig(e.ie, 5)} eV (${sig(e.ie * 96.48533, 4)} kJ/mol)`],
      ['Melting point', temp(e.mp) + (e.sublimes && e.mp !== undefined ? ' under pressure' : '')],
      [e.sublimes ? 'Sublimes at' : 'Boiling point', temp(e.bp)],
      [e.state === 'gas' ? 'Density at 25 °C' : 'Density', e.density === undefined ? '—' : e.density < 0.02 ? `${sig(e.density * 1000, 4)} g/L` : `${sig(e.density, 4)} g/cm³`],
      ['Discovered or first isolated', e.year ? String(e.year) : 'Known since early times'],
    ];
    setChildren(
      detail,
      h(
        'div',
        { style: 'display:flex;gap:18px;flex-wrap:wrap;align-items:flex-start' },
        h('div', { style: `width:132px;padding:14px;border-radius:var(--radius);border:1px solid var(--border);background:color-mix(in srgb, hsl(${f.hue} 80% 52%) 24%, var(--surface));display:flex;flex-direction:column;gap:2px` }, h('span', { style: 'font-weight:600' }, String(e.z)), h('span', { style: 'font-size:2.9rem;font-weight:800;line-height:1.05;letter-spacing:-.03em' }, e.sym), h('span', { style: 'font-weight:650' }, e.name), h('span', { class: 'tk-hint' }, massText(e))),
        h('div', { style: 'flex:1 1 300px;min-width:0' }, h('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px;flex-wrap:wrap' }, h('span', { style: 'font-size:.84rem;color:var(--text-2);font-weight:600' }, f.name + (e.z >= 109 && e.z !== 112 ? ' (predicted)' : '')), h('div', { class: 'tk-row', style: 'gap:6px' }, button('', { size: 'sm', icon: 'chevron-left', title: 'Previous element', onClick: () => pick(ELEMENTS[(e.z + 116) % 118]) }), button('', { size: 'sm', icon: 'chevron-right', title: 'Next element', onClick: () => pick(ELEMENTS[e.z % 118]) }))), kv(pairs)),
      ),
    );
  }
  const stateSel = select([{ value: '', label: 'Any state' }, { value: 'solid', label: 'Solids' }, { value: 'liquid', label: 'Liquids' }, { value: 'gas', label: 'Gases' }, { value: 'unknown', label: 'Unknown state' }], { attrs: { 'aria-label': 'Filter by state' }, onChange: (v) => { state = v; paint(); } });
  const search = input({ type: 'search', placeholder: 'Name, symbol or number', attrs: { 'aria-label': 'Search elements' }, onInput: (v) => {
    query = v.trim();
    const hit = query && (ELEMENTS.find((e) => e.sym.toLowerCase() === query.toLowerCase() || String(e.z) === query) ?? ELEMENTS.find(matches));
    if (hit) pick(hit);
    else paint();
  } });
  const color = select([{ value: 'family', label: 'Colour by family' }, { value: 'state', label: 'Colour by state' }, ...Object.entries(METRICS).map(([value, m]) => ({ value, label: `Colour by ${m.label.toLowerCase()}` }))], { attrs: { 'aria-label': 'Colour by' }, onChange: (v) => { metric = v as Metric; if (metric !== 'family') fam = ''; paint(); } });
  const csv = () =>
    ['Number,Symbol,Name,Atomic mass,Group,Period,Family,State,Electronegativity,Ionisation energy (eV),Melting point (K),Boiling point (K),Density (g/cm3),Year discovered', ...ELEMENTS.map((e) => [e.z, e.sym, e.name, e.mass, e.group ?? '', e.period, FAMILY[e.family].name, e.state, e.en ?? '', e.ie ?? '', e.mp ?? '', e.bp ?? '', e.density ?? '', e.year ?? ''].join(','))].join('\n');
  root.append(
    stack(
      panel(
        { title: 'Periodic table', actions: [downloadButton('CSV', csv, 'periodic-table.csv', 'text/csv')] },
        h('div', { class: 'tk-col' }, h('div', { class: 'tk-grid-3' }, search, stateSel, color), legend, h('div', { style: 'overflow-x:auto;padding:4px' }, grid)),
      ),
      panel('Element details', detail),
    ),
  );
  pick(current);
};
export default { 'periodic-table': mount } satisfies Record<string, ToolMount>;
