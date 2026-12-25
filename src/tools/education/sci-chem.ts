/** Chemistry tools: formulas, equations, solutions, pH and electron configurations. */
import type { ToolMount } from '../types';
import { calcTool } from '../../lib/factories';
import { h, stack, panel, input, button, copyButton, notice, table, setChildren, debounce, badge, fmt, type Child } from '../../lib/ui';
import { solverTool, sig, sup, need, GRAM, LITRE, MOL, MOLAR, svg } from './_sci-core';
import { BY_SYMBOL, FAMILY, configuration, findElement, isException, subName, unpaired, type Subshell } from './_sci-elements';
import { balance, molarMass, parseFormula, type Parsed } from './_sci-chem';

/** Adds clickable example chips above a factory tool; a chip fills the first text box. */
function withExamples(tool: ToolMount, examples: [string, string][]): ToolMount {
  return (root, ctx) => {
    const r = tool(root, ctx);
    const box = root.querySelector<HTMLInputElement | HTMLTextAreaElement>('input[type=text], textarea');
    const host = box?.closest('.tk-field');
    host?.after(
      h(
        'div',
        { class: 'tk-row', style: 'gap:6px' },
        examples.map(([label, value]) =>
          button(label, {
            size: 'sm',
            variant: 'ghost',
            onClick: () => {
              box!.value = value;
              box!.dispatchEvent(new Event('input', { bubbles: true }));
            },
          }),
        ),
      ),
    );
    return r;
  };
}

const hueOf = (sym: string) => FAMILY[BY_SYMBOL.get(sym)!.family].hue;
/** Horizontal stacked bar of mass shares. */
function compositionBar(parts: { sym: string; share: number }[]): HTMLElement {
  return h(
    'div',
    null,
    h('div', { class: 'tk-label', style: 'margin-bottom:6px' }, 'Share of mass'),
    h(
      'div',
      { style: 'display:flex;height:34px;border-radius:var(--radius-sm);overflow:hidden;gap:2px', role: 'img', 'aria-label': parts.map((p) => `${p.sym} ${fmt(p.share, 1)}%`).join(', ') },
      parts.map((p) =>
        h(
          'div',
          { title: `${BY_SYMBOL.get(p.sym)!.name}: ${fmt(p.share, 3)}%`, style: `flex:${p.share} 1 0;min-width:3px;background:color-mix(in srgb, hsl(${hueOf(p.sym)} 70% 50%) 38%, var(--surface));color:var(--text);display:flex;align-items:center;justify-content:center;font-size:.78rem;font-weight:650;overflow:hidden;white-space:nowrap` },
          p.share >= 6 ? `${p.sym} ${fmt(p.share, 1)}%` : '',
        ),
      ),
    ),
  );
}
function composition(p: Parsed) {
  if (!p.counts.size) throw new Error('An electron has no elemental composition. Enter a chemical formula.');
  const M = molarMass(p.counts);
  return { M, parts: [...p.counts].map(([sym, n]) => ({ sym, n, mass: n * BY_SYMBOL.get(sym)!.mass, share: (100 * n * BY_SYMBOL.get(sym)!.mass) / M })) };
}
const COMPOUNDS: [string, string][] = [['Water', 'H2O'], ['Glucose', 'C6H12O6'], ['Salt', 'NaCl'], ['Caffeine', 'C8H10N4O2'], ['Slaked lime', 'Ca(OH)2'], ['Blue vitriol', 'CuSO4.5H2O']];

const molar = withExamples(
  calcTool({
    fields: [
      { key: 'f', label: 'Chemical formula', type: 'text', default: 'CuSO4.5H2O', mono: true, hint: 'Capital letters matter. Brackets and hydrates work: Ca(OH)2, Na2CO3.10H2O.' },
      { key: 'by', label: 'Convert from', type: 'segmented', options: [{ value: 'g', label: 'Grams' }, { value: 'mol', label: 'Moles' }], default: 'g' },
      { key: 'x', label: 'Amount', type: 'number', default: 10, min: 0 },
    ],
    compute: (v) => {
      const p = parseFormula(v.f);
      const { M, parts } = composition(p);
      const atoms = parts.reduce((a, x) => a + x.n, 0);
      const x = v.x;
      const ok = Number.isFinite(x) && x >= 0;
      const mol = v.by === 'g' ? x / M : x;
      return {
        results: [
          { label: `Molar mass of ${p.pretty}`, value: `${fmt(M, 3)} g/mol`, big: true },
          ...(ok
            ? [
                v.by === 'g' ? { label: `Moles in ${sig(x)} g`, value: `${sig(mol)} mol` } : { label: `Mass of ${sig(x)} mol`, value: `${sig(mol * M)} g` },
                { label: 'Formula units', value: sig(mol * 6.02214076e23, 5) },
              ]
            : []),
          { label: 'Atoms per formula unit', value: fmt(atoms, 0) },
        ],
        element: compositionBar(parts),
        table: { title: 'Breakdown by element', csvName: 'molar-mass.csv', headers: ['Element', 'Atoms', 'Atomic mass', 'Subtotal (g/mol)', 'Mass %'], rows: parts.map((q) => [`${BY_SYMBOL.get(q.sym)!.name} (${q.sym})`, q.n, String(BY_SYMBOL.get(q.sym)!.mass), fmt(q.mass, 3), `${fmt(q.share, 2)}%`]) },
        note: [...p.counts.keys()].some((s) => BY_SYMBOL.get(s)!.massNumber) ? 'Contains a radioactive element without a standard atomic weight; the mass number of a long-lived isotope is used.' : 'Uses IUPAC standard atomic weights.',
      };
    },
  }),
  COMPOUNDS,
);

const percent = withExamples(
  calcTool({
    fields: [
      { key: 'f', label: 'Chemical formula', type: 'text', default: 'NH4NO3', mono: true },
      { key: 'm', label: 'Sample mass (g)', type: 'number', default: 100, min: 0, hint: 'To find how many grams of each element the sample contains.' },
    ],
    compute: (v) => {
      const p = parseFormula(v.f);
      const { M, parts } = composition(p);
      const m = need(v, 'm', 'sample mass');
      const atoms = parts.reduce((a, x) => a + x.n, 0);
      const sorted = [...parts].sort((a, b) => b.share - a.share);
      return {
        results: sorted.map((x, i) => ({ label: `${BY_SYMBOL.get(x.sym)!.name} (${x.sym})`, value: `${fmt(x.share, 2)}%`, hint: `${sig((m * x.share) / 100, 5)} g in ${sig(m)} g`, big: i === 0 && sorted.length < 7 })),
        element: compositionBar(parts),
        table: { title: `Working for ${p.pretty}`, csvName: 'percent-composition.csv', headers: ['Element', 'Calculation', 'Mass %', 'Atom %', 'Grams in sample'], rows: parts.map((x) => [x.sym, `${x.n} × ${BY_SYMBOL.get(x.sym)!.mass} ÷ ${fmt(M, 3)}`, `${fmt(x.share, 3)}%`, `${fmt((100 * x.n) / atoms, 2)}%`, sig((m * x.share) / 100, 5)]) },
        note: `Mass % = atoms × atomic mass ÷ molar mass × 100. The molar mass of ${p.pretty} is ${fmt(M, 3)} g/mol.`,
      };
    },
  }),
  [['Ammonium nitrate', 'NH4NO3'], ['Urea', 'CO(NH2)2'], ['Rust', 'Fe2O3'], ...COMPOUNDS.slice(0, 2)],
);

// ---------------------------------------------------------------------------
const empirical = withExamples(
  calcTool({
    fields: [
      { key: 'd', label: 'Element and percent (or grams), one per line', type: 'textarea', rows: 5, mono: true, default: 'C 40.00\nH 6.71\nO 53.29' },
      { key: 'M', label: 'Molar mass (g/mol, optional)', type: 'number', default: 180.16, min: 0, hint: 'Needed for the molecular formula.' },
    ],
    compute: (v) => {
      const items = new Map<string, number>();
      for (const line of String(v.d).split(/[\n;]+/).map((l) => l.trim()).filter(Boolean)) {
        const m = line.match(/^([A-Za-z]+)[\s:=,]*([\d.,]+)\s*(?:%|g)?$/);
        if (!m) throw new Error(`Cannot read "${line}". Write an element and a number, like C 40.0.`);
        const e = findElement(m[1]);
        const n = Number(m[2].replace(',', '.'));
        if (!e) throw new Error(`"${m[1]}" is not an element.`);
        if (!(n > 0) || !Number.isFinite(n)) throw new Error(`Enter an amount above zero for ${e.name}.`);
        items.set(e.sym, (items.get(e.sym) ?? 0) + n);
      }
      if (!items.size) throw new Error('Enter at least one element with its percent or mass.');
      const sum = [...items.values()].reduce((a, b) => a + b, 0);
      const mol = [...items].map(([sym, g]) => ({ sym, g, mol: g / BY_SYMBOL.get(sym)!.mass }));
      const min = Math.min(...mol.map((x) => x.mol));
      const ratio = mol.map((x) => x.mol / min);
      const dev = (k: number) => Math.max(...ratio.map((r) => Math.abs(r * k - Math.round(r * k))));
      const ks = Array.from({ length: 12 }, (_, i) => i + 1);
      const good = ks.find((k) => dev(k) <= 0.08);
      const k = good ?? ks.reduce((a, b) => (dev(b) < dev(a) ? b : a));
      const counts = new Map(mol.map((x, i) => [x.sym, Math.max(1, Math.round(ratio[i] * k))]));
      const write = (f = 1) => [...counts].map(([s, n]) => s + (n * f > 1 ? n * f : '')).join('');
      const EM = molarMass(counts);
      const results = [
        { label: 'Empirical formula', value: parseFormula(write()).pretty, big: true },
        { label: 'Empirical formula mass', value: `${fmt(EM, 3)} g/mol` },
      ];
      const notes: string[] = [];
      if (Number.isFinite(v.M) && v.M > 0) {
        const q = v.M / EM;
        const f = Math.max(1, Math.round(q));
        results.push({ label: `Molecular formula (× ${f})`, value: parseFormula(write(f)).pretty, big: true });
        if (Math.abs(q - f) > 0.1) notes.push(`The molar mass is ${sig(q, 4)} times the empirical mass, which is not close to a whole number. Check the molar mass.`);
      }
      if (good === undefined) notes.push('The mole ratios are not close to small whole numbers, so this is only the best guess. Check the data.');
      if (sum > 90 && sum < 110 && Math.abs(sum - 100) > 0.6) notes.push(`The percentages add up to ${fmt(sum, 2)}%, not 100%. An element may be missing.`);
      return {
        results,
        note: notes.join(' ') || 'Divide each amount by the atomic mass, divide by the smallest result, then multiply until all numbers are whole.',
        table: { title: 'Steps', csvName: 'empirical-formula.csv', headers: ['Element', '% or grams', 'Moles', 'Ratio', `Ratio × ${k}`, 'Atoms'], rows: mol.map((x, i) => [x.sym, sig(x.g), sig(x.mol, 5), fmt(ratio[i], 3), fmt(ratio[i] * k, 3), counts.get(x.sym)!]) },
      };
    },
  }),
  [['Glucose', 'C 40.00\nH 6.71\nO 53.29'], ['Iron oxide', 'Fe 69.94\nO 30.06'], ['Caffeine', 'C 49.48\nH 5.19\nN 28.85\nO 16.48']],
);

// ---------------------------------------------------------------------------
const balancer: ToolMount = (root) => {
  const out = h('div', { class: 'tk-col' });
  const box = input({ value: 'C3H8 + O2 -> CO2 + H2O', mono: true, attrs: { 'aria-label': 'Chemical equation', style: 'font-size:1.05rem;height:46px' }, onInput: debounce(() => run(), 120) });
  const examples: [string, string][] = [
    ['Rusting', 'Fe + O2 -> Fe2O3'], ['Photosynthesis', 'CO2 + H2O -> C6H12O6 + O2'], ['Combustion', 'C8H18 + O2 -> CO2 + H2O'],
    ['Precipitation', 'Al2(SO4)3 + Ca(OH)2 -> Al(OH)3 + CaSO4'], ['Permanganate', 'KMnO4 + HCl -> KCl + MnCl2 + H2O + Cl2'], ['Ionic redox', 'MnO4^- + Fe^2+ + H^+ -> Mn^2+ + Fe^3+ + H2O'],
  ];
  function run() {
    try {
      const b = balance(box.value);
      const term = (p: Parsed, n: number) => h('span', { style: 'white-space:nowrap' }, n > 1 ? h('b', { style: 'color:var(--accent);margin-right:3px' }, String(n)) : null, p.pretty);
      const side = (ps: Parsed[], off: number) => ps.flatMap((p, i): Child[] => [i ? h('span', { style: 'color:var(--text-3)' }, '+') : null, term(p, b.coef[off + i])]);
      const text = (ps: Parsed[], off: number) => ps.map((p, i) => (b.coef[off + i] > 1 ? `${b.coef[off + i]}` : '') + p.pretty).join(' + ');
      const plain = `${text(b.left, 0)} → ${text(b.right, b.left.length)}`;
      const all = [...b.left, ...b.right];
      const els = [...new Set(all.flatMap((p) => [...p.counts.keys()]))];
      const count = (ps: Parsed[], off: number, e: string) => ps.reduce((a, p, i) => a + b.coef[off + i] * (p.counts.get(e) ?? 0), 0);
      const chg = (ps: Parsed[], off: number) => ps.reduce((a, p, i) => a + b.coef[off + i] * p.charge, 0);
      const rows: (string | number | Node)[][] = els.map((e) => [`${BY_SYMBOL.get(e)!.name} (${e})`, count(b.left, 0, e), count(b.right, b.left.length, e), badge('Balanced', 'ok')]);
      if (b.hasCharge) rows.push(['Charge', chg(b.left, 0), chg(b.right, b.left.length), badge('Balanced', 'ok')]);
      setChildren(
        out,
        h(
          'div',
          { style: 'background:linear-gradient(135deg,var(--accent-soft),var(--surface-2));border:1px solid var(--accent-soft-2);border-radius:var(--radius);padding:20px;font-size:1.45rem;font-weight:600;display:flex;flex-wrap:wrap;gap:6px 12px;align-items:baseline' },
          side(b.left, 0),
          h('span', { style: 'color:var(--accent)' }, '→'),
          side(b.right, b.left.length),
        ),
        h('div', { class: 'tk-row' }, copyButton(() => plain, 'Copy equation')),
        b.ambiguous ? notice('This equation can be balanced in more than one independent way. The version with the smallest numbers found is shown; real amounts depend on the conditions.', 'warn') : null,
        panel('Atom count check', table(['Element', 'Reactants', 'Products', 'Status'], rows)),
        panel('Masses for the balanced amounts', table(['Substance', 'Moles', 'Molar mass (g/mol)', 'Mass (g)'], all.map((p, i) => [p.pretty, b.coef[i], p.counts.size ? fmt(molarMass(p.counts), 3) : '≈ 0', p.counts.size ? fmt(b.coef[i] * molarMass(p.counts), 3) : '≈ 0']))),
      );
    } catch (e) {
      setChildren(out, notice(e instanceof Error ? e.message : String(e), 'warn'));
    }
  }
  root.append(
    stack(
      panel(
        'Equation',
        h('label', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Unbalanced equation'), box, h('span', { class: 'tk-hint' }, 'Use -> or = as the arrow. Write charges with ^, like Fe^3+ or SO4^2-. Electrons are e-.')),
        h('div', { class: 'tk-row', style: 'gap:6px' }, examples.map(([l, v]) => button(l, { size: 'sm', onClick: () => { box.value = v; run(); } }))),
      ),
      panel('Balanced equation', out),
    ),
  );
  run();
};

// ---------------------------------------------------------------------------
const MM: [string, number][] = [['NaCl 58.44', 58.44], ['NaOH 40.00', 39.997], ['HCl 36.46', 36.458], ['H₂SO₄ 98.07', 98.072], ['Glucose 180.16', 180.156], ['CuSO₄·5H₂O 249.68', 249.677], ['KMnO₄ 158.03', 158.032]];
const molarity = solverTool({
  q: {
    c: { label: 'Molarity', sym: 'c', units: MOLAR, value: 0.5 },
    m: { label: 'Mass of solute', sym: 'm', units: GRAM, value: 29.22 },
    M: { label: 'Molar mass', sym: 'M', units: [{ id: 'g/mol', f: 1 }], value: 58.44, presets: MM },
    V: { label: 'Volume of solution', sym: 'V', units: LITRE, value: 1 },
    n: { label: 'Moles of solute', sym: 'n', units: MOL, value: 0.5 },
    gl: { label: 'Mass concentration', sym: 'ρ', units: [{ id: 'g/L', f: 1 }], value: 1 },
  },
  modes: [
    { id: 'm', label: 'Mass to weigh out', needs: ['c', 'V', 'M'], formula: 'm = c × V × M', calc: (v) => ({ m: v.c * v.V * v.M, n: v.c * v.V, gl: v.c * v.M }) },
    { id: 'c', label: 'Molarity from mass', needs: ['m', 'M', 'V'], formula: 'c = m ÷ (M × V)', calc: (v) => ({ c: v.m / v.M / v.V, n: v.m / v.M, gl: v.m / v.V }) },
    { id: 'cn', label: 'Molarity from moles', needs: ['n', 'V'], formula: 'c = n ÷ V', calc: (v) => ({ c: v.n / v.V }) },
    { id: 'V', label: 'Volume you can make', needs: ['m', 'M', 'c'], formula: 'V = m ÷ (M × c)', calc: (v) => ({ V: v.m / v.M / v.c, n: v.m / v.M }) },
    { id: 'M', label: 'Molar mass', needs: ['m', 'c', 'V'], formula: 'M = m ÷ (c × V)', calc: (v) => ({ M: v.m / (v.c * v.V), n: v.c * v.V }) },
  ],
  note: () => 'Volume means the final volume of solution. Dissolve the solute in less solvent first, then top up to the mark.',
});

const dilution = solverTool({
  q: {
    c1: { label: 'Stock concentration', sym: 'C₁', units: MOLAR, value: 12 },
    V1: { label: 'Stock volume', sym: 'V₁', units: LITRE, unit: 'mL', value: 10 },
    c2: { label: 'Final concentration', sym: 'C₂', units: MOLAR, value: 1 },
    V2: { label: 'Final volume', sym: 'V₂', units: LITRE, unit: 'mL', value: 500 },
    w: { label: 'Solvent to add', sym: 'V₂ − V₁', units: LITRE, unit: 'mL', value: 1 },
    df: { label: 'Dilution factor', sym: 'DF', units: [{ id: '×', f: 1 }], value: 1 },
  },
  modes: [
    { id: 'V1', label: 'Stock volume needed', needs: ['c1', 'c2', 'V2'], formula: 'V₁ = C₂ × V₂ ÷ C₁', calc: (v) => {
      if (v.c2 > v.c1) throw new Error('The final concentration cannot be higher than the stock. Diluting only makes a solution weaker.');
      const V1 = (v.c2 * v.V2) / v.c1;
      return { V1, w: v.V2 - V1, df: v.c1 / v.c2 };
    } },
    { id: 'c2', label: 'Final concentration', needs: ['c1', 'V1', 'V2'], formula: 'C₂ = C₁ × V₁ ÷ V₂', calc: (v) => {
      if (v.V1 > v.V2) throw new Error('The final volume must be at least the stock volume.');
      return { c2: (v.c1 * v.V1) / v.V2, w: v.V2 - v.V1, df: v.V2 / v.V1 };
    } },
    { id: 'V2', label: 'Final volume', needs: ['c1', 'V1', 'c2'], formula: 'V₂ = C₁ × V₁ ÷ C₂', calc: (v) => {
      if (v.c2 > v.c1) throw new Error('The final concentration cannot be higher than the stock.');
      const V2 = (v.c1 * v.V1) / v.c2;
      return { V2, w: V2 - v.V1, df: v.c1 / v.c2 };
    } },
    { id: 'c1', label: 'Stock concentration', needs: ['V1', 'c2', 'V2'], formula: 'C₁ = C₂ × V₂ ÷ V₁', calc: (v) => {
      if (v.V1 > v.V2) throw new Error('The final volume must be at least the stock volume.');
      return { c1: (v.c2 * v.V2) / v.V1, w: v.V2 - v.V1, df: v.V2 / v.V1 };
    } },
  ],
  note: () => 'Safety: always add strong acid to water, never water to acid. Volumes are assumed to add up exactly.',
});

// ---------------------------------------------------------------------------
const KW = 1e-14;
/** Solve f(h) = 0 for [H+] by bisection on pH; f must decrease as pH rises. */
function solveH(f: (H: number) => number): number {
  let lo = -3;
  let hi = 17;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    if (f(10 ** -mid) > 0) lo = mid;
    else hi = mid;
  }
  return 10 ** (-(lo + hi) / 2);
}
function phScale(pH: number): HTMLElement {
  const X = 20;
  const W = 600;
  const s = svg('svg', { viewBox: '0 0 640 84', role: 'img', 'aria-label': `pH scale, marker at ${fmt(pH, 2)}`, style: 'width:100%;height:auto;display:block' });
  for (let i = 0; i < 14; i++) s.append(svg('rect', { x: X + (i * W) / 14, y: 26, width: W / 14 + 0.5, height: 26, fill: `hsl(${i < 7 ? i * 17 : 119 + (i - 6) * 20} 72% 50%)` }));
  for (let i = 0; i <= 14; i++) s.append(svg('text', { x: X + (i * W) / 14, y: 68, 'text-anchor': 'middle', style: 'fill:var(--text-3);font-size:11px;font-family:var(--font)' }, String(i)));
  const x = X + (Math.min(14, Math.max(0, pH)) * W) / 14;
  s.append(svg('path', { d: `M${x} 26 l-8 -13 h16 z`, style: 'fill:var(--text)' }), svg('line', { x1: x, x2: x, y1: 26, y2: 52, style: 'stroke:var(--text);stroke-width:2.5' }));
  s.append(svg('text', { x: X, y: 81, style: 'fill:var(--text-3);font-size:11px;font-family:var(--font)' }, 'acidic'), svg('text', { x: X + W, y: 81, 'text-anchor': 'end', style: 'fill:var(--text-3);font-size:11px;font-family:var(--font)' }, 'basic'));
  return h('div', null, s);
}
const m = (...ids: string[]) => (v: any) => ids.includes(v.mode);
const ph = calcTool({
  fields: [
    { key: 'mode', label: 'Calculate from', type: 'select', default: 'wa', options: [
      { value: 'wa', label: 'Weak acid (pKa)' }, { value: 'wb', label: 'Weak base (pKb)' }, { value: 'sa', label: 'Strong acid' }, { value: 'sb', label: 'Strong base' }, { value: 'buf', label: 'Buffer (Henderson-Hasselbalch)' }, { value: 'h', label: 'H⁺ concentration' }, { value: 'oh', label: 'OH⁻ concentration' }, { value: 'ph', label: 'pH value' },
    ] },
    { key: 'c', label: 'Concentration (mol/L)', type: 'number', default: 0.1, min: 0, showIf: m('wa', 'wb', 'sa', 'sb', 'h', 'oh') },
    { key: 'n', label: 'H⁺ or OH⁻ per molecule', type: 'number', default: 1, min: 1, max: 3, step: 1, showIf: m('sa', 'sb'), hint: '1 for HCl or NaOH, 2 for Ca(OH)₂.' },
    { key: 'pk', label: 'pKa (or pKb)', type: 'number', default: 4.76, showIf: m('wa', 'wb', 'buf'), hint: 'If you have Ka, use pKa = −log₁₀(Ka). Acetic acid 4.76, ammonia pKb 4.75, HF 3.17, carbonic acid 6.35.' },
    { key: 'ha', label: 'Acid concentration [HA] (mol/L)', type: 'number', default: 0.1, min: 0, showIf: m('buf') },
    { key: 'a', label: 'Salt concentration [A⁻] (mol/L)', type: 'number', default: 0.2, min: 0, showIf: m('buf') },
    { key: 'p', label: 'pH', type: 'number', default: 7.4, showIf: m('ph') },
  ],
  compute: (v) => {
    let H: number;
    let formula: string;
    let extra: { label: string; value: string }[] = [];
    const pk = () => {
      const k = need(v, 'pk', 'pKa', 'any');
      if (k < -5 || k > 20) throw new Error('pKa should be between −5 and 20.');
      return 10 ** -k;
    };
    const conc = () => {
      const c = need(v, 'c', 'concentration');
      if (c > 20) throw new Error('That concentration is too high for these formulas. Use mol/L.');
      return c;
    };
    if (v.mode === 'sa' || v.mode === 'sb') {
      const n = need(v, 'n', 'number of H⁺ or OH⁻');
      const c = conc() * n;
      const x = (c + Math.sqrt(c * c + 4 * KW)) / 2;
      H = v.mode === 'sa' ? x : KW / x;
      formula = v.mode === 'sa' ? 'Fully dissociated: [H⁺] = n × C, corrected for water at very low concentrations.' : 'Fully dissociated: [OH⁻] = n × C, corrected for water at very low concentrations.';
    } else if (v.mode === 'wa' || v.mode === 'wb') {
      const c = conc();
      const K = pk();
      // Charge balance: x = c K / (K + x) + Kw / x
      const x = solveH((q) => q - (c * K) / (K + q) - KW / q);
      H = v.mode === 'wa' ? x : KW / x;
      const ion = (100 * K) / (K + x);
      extra = [{ label: v.mode === 'wa' ? 'Ka' : 'Kb', value: sig(K, 4) }, { label: 'Percent ionised', value: `${sig(ion, 4)}%` }];
      formula = v.mode === 'wa' ? 'Solved exactly from Ka = [H⁺][A⁻] ÷ [HA], including the ionisation of water.' : 'Solved exactly from Kb = [BH⁺][OH⁻] ÷ [B], including the ionisation of water.';
    } else if (v.mode === 'buf') {
      const [ha, a] = [need(v, 'ha', 'acid concentration'), need(v, 'a', 'salt concentration')];
      H = (pk() * ha) / a;
      extra = [{ label: 'Ratio [A⁻] ÷ [HA]', value: sig(a / ha, 4) }];
      formula = `pH = pKa + log₁₀([A⁻] ÷ [HA]).${a / ha > 10 || a / ha < 0.1 ? ' This ratio is outside 0.1 to 10, where a buffer works poorly.' : ''}`;
    } else if (v.mode === 'ph') {
      H = 10 ** -need(v, 'p', 'pH', 'any');
      formula = '[H⁺] = 10^(−pH) and pOH = 14 − pH.';
    } else {
      const c = conc();
      H = v.mode === 'h' ? c : KW / c;
      formula = v.mode === 'h' ? 'pH = −log₁₀[H⁺]' : 'pOH = −log₁₀[OH⁻], pH = 14 − pOH';
    }
    const pH = -Math.log10(H);
    if (!Number.isFinite(pH) || pH < -3 || pH > 17) throw new Error('These values give a pH outside any realistic range.');
    const kind = Math.abs(pH - 7) < 0.005 ? 'Neutral' : pH < 3 ? 'Very acidic' : pH < 7 ? 'Acidic' : pH > 11 ? 'Very basic' : 'Basic';
    const nz = (x: number) => fmt(Math.abs(x) < 5e-4 ? 0 : x, 3);
    return {
      results: [{ label: 'pH', value: nz(pH), big: true, hint: kind }, { label: 'pOH', value: nz(14 - pH) }, { label: '[H⁺]', value: `${sig(H, 4)} mol/L` }, { label: '[OH⁻]', value: `${sig(KW / H, 4)} mol/L` }, ...extra],
      note: `${formula} Assumes 25 °C (Kw = 1.0 × 10⁻¹⁴) and ideal, dilute solutions.`,
      element: phScale(pH),
    };
  },
});

// ---------------------------------------------------------------------------
const NOBLE = [86, 54, 36, 18, 10, 2];
const orbitalBoxes = (s: Subshell) => {
  const boxes = 2 * s.l + 1;
  return h(
    'div',
    { style: 'display:flex;align-items:center;gap:10px' },
    h('span', { class: 'tk-mono', style: 'width:2.4em;font-weight:650' }, subName(s)),
    h('div', { style: 'display:flex;gap:3px;flex-wrap:wrap' }, Array.from({ length: boxes }, (_, i) => {
      const n = s.e > i + boxes ? 2 : s.e > i ? 1 : 0;
      return h('span', { style: `width:26px;height:28px;border:1px solid var(--border-strong);border-radius:var(--radius-xs);display:inline-flex;align-items:center;justify-content:center;font-size:.95rem;background:${n === 1 ? 'var(--accent-soft)' : 'var(--surface)'};color:var(--text)` }, n === 2 ? '↑↓' : n === 1 ? '↑' : '');
    })),
    h('span', { class: 'tk-hint' }, `${s.e} of ${4 * s.l + 2}`),
  );
};
const electron = withExamples(
  calcTool({
    fields: [
      { key: 'e', label: 'Element (symbol, name or atomic number)', type: 'text', default: 'Fe' },
      { key: 'q', label: 'Ion charge', type: 'number', default: 0, step: 1, min: -4, max: 8, hint: '0 for a neutral atom, 2 for Fe²⁺, -1 for Cl⁻.' },
      { key: 'o', label: 'Write subshells by', type: 'segmented', options: [{ value: 'fill', label: 'Filling order' }, { value: 'shell', label: 'Shell' }], default: 'fill' },
    ],
    compute: (v) => {
      const el = findElement(v.e);
      if (!el) throw new Error(v.e.trim() ? `No element matches "${v.e}".` : 'Enter an element, for example Fe, iron or 26.');
      const q = need(v, 'q', 'ion charge', 'any');
      if (!Number.isInteger(q) || q < -4 || q > 8) throw new Error('Ion charge must be a whole number from −4 to 8.');
      const total = el.z - q;
      if (total < 1) throw new Error(`${el.name} has only ${el.z} electron${el.z === 1 ? '' : 's'}, so this ion has none left.`);
      if (total > 118) throw new Error('That ion has more electrons than any known element.');
      const cfg = configuration(el.z, q);
      const order = (c: Subshell[]) => (v.o === 'shell' ? [...c].sort((a, b) => a.n - b.n || a.l - b.l) : c);
      const write = (c: Subshell[]) => order(c).map((s) => subName(s) + sup(s.e)).join(' ');
      // The core must be contained in the configuration (ions such as Fe3+ keep a [Ar] core).
      const core = NOBLE.find((z) => z < total && configuration(z).every((s) => cfg.find((c) => c.n === s.n && c.l === s.l)?.e === s.e));
      const coreSet = new Set(core ? configuration(core).map(subName) : []);
      const rest = cfg.filter((s) => !coreSet.has(subName(s)));
      const short = core ? `[${findElement(String(core))!.sym}] ${write(rest)}`.trim() : write(cfg);
      const shells: number[] = [];
      for (const s of cfg) shells[s.n - 1] = (shells[s.n - 1] ?? 0) + s.e;
      const up = unpaired(cfg);
      const label = el.sym + (q ? sup(Math.abs(q) === 1 ? '' : Math.abs(q)) + (q > 0 ? '⁺' : '⁻') : '');
      return {
        results: [
          { label: `${el.name} (${label}), short form`, value: short, big: true },
          { label: 'Full configuration', value: write(cfg) },
          { label: 'Electrons per shell', value: Array.from(shells, (x) => x ?? 0).join(', ') },
          { label: 'Unpaired electrons', value: up, hint: up ? 'Paramagnetic atom or ion' : 'Diamagnetic atom or ion' },
          { label: 'Total electrons', value: total },
        ],
        element: panel('Orbital diagram', h('div', { style: 'display:flex;flex-direction:column;gap:8px' }, order(rest.length ? rest : cfg).map(orbitalBoxes), h('span', { class: 'tk-hint' }, core ? `Orbitals beyond the ${findElement(String(core))!.name.toLowerCase()} core. Highlighted boxes hold an unpaired electron.` : 'Highlighted boxes hold an unpaired electron.'))),
        note: [
          isException(el.z) && q === 0 ? `${el.name} is an exception to the simple filling order; the observed ground state is shown.` : '',
          q > 0 ? 'Positive ions lose their outermost s and p electrons before inner d or f electrons.' : '',
          el.z >= 104 ? 'For superheavy elements this is a theoretical prediction.' : '',
        ].filter(Boolean).join(' ') || 'Electrons fill the lowest-energy subshells first, and spread out singly before pairing (Hund’s rule).',
      };
    },
  }),
  [['Chromium', 'Cr'], ['Copper', 'Cu'], ['Oxygen', 'O'], ['Gold', 'Au'], ['Uranium', 'U']],
);

export default {
  'molar-mass-calculator': molar,
  'percent-composition': percent,
  'empirical-formula': empirical,
  'chemical-equation-balancer': balancer,
  'molarity-calculator': molarity,
  'dilution-calculator': dilution,
  'ph-calculator': ph,
  'electron-configuration': electron,
} satisfies Record<string, ToolMount>;
