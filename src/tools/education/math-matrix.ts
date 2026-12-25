import type { ToolMount } from '../types';
import { h, stack, panel, row, select, field, button, input, notice, setChildren, statGrid, debounce, copyButton, textarea, numberInput, type Child, type Stat } from '../../lib/ui';
import { Frac, fracText, num, steps, sub, wrap, createPlot, type Step } from './_math-core';
import { parse, simplify, expand, toLinear } from './_math-ast';

type M = Frac[][];
const clone = (m: M): M => m.map((r) => [...r]);
const identity = (n: number): M => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? Frac.one : Frac.zero)));
const mul = (a: M, b: M): M => a.map((r) => b[0].map((_, j) => r.reduce((s, x, k) => s.add(x.mul(b[k][j])), Frac.zero)));
const toText = (m: M) => m.map((r) => r.map((x) => x.toString().replace(/−/g, '-')).join('\t')).join('\n');

/** Matrix drawn with brackets; `bar` draws a divider before that column. */
function matEl(m: M, bar?: number, hl?: (i: number, j: number) => boolean): HTMLElement {
  const b = '2px solid var(--text-2)';
  return h(
    'div',
    { style: 'overflow-x:auto;max-width:100%' },
    h(
      'div',
      { style: `display:inline-grid;grid-template-columns:repeat(${m[0].length},auto);gap:4px 4px;padding:6px 8px;border-left:${b};border-right:${b};border-radius:8px;font-family:var(--mono);font-size:14px` },
      m.flatMap((r, i) => r.map((x, j) => h('span', { style: `padding:3px 9px;text-align:right;border-radius:6px;${j === bar ? 'border-left:1px solid var(--border-strong);border-radius:0;' : ''}${hl?.(i, j) ? 'background:var(--accent-soft);color:var(--accent);font-weight:600;' : ''}` }, x.toString()))),
    ),
  );
}

/** Editable matrix with size selectors. Paste a block from a spreadsheet into any cell. */
function matrixInput(name: string, init: string[][], onChange: () => void, o: { square?: boolean; max?: number } = {}) {
  const max = o.max ?? 8;
  let data = init.map((r) => [...r]);
  const grid = h('div', { style: 'overflow-x:auto' });
  const sizes = Array.from({ length: max }, (_, i) => String(i + 1));
  const rs = select(sizes, { value: String(data.length), attrs: { 'aria-label': `Rows of ${name}` }, onChange: (v) => resize(+v, o.square ? +v : data[0].length) });
  const cs = select(sizes, { value: String(data[0].length), attrs: { 'aria-label': `Columns of ${name}` }, onChange: (v) => resize(data.length, +v) });
  function resize(r: number, c: number) {
    data = Array.from({ length: r }, (_, i) => Array.from({ length: c }, (_, j) => data[i]?.[j] ?? '0'));
    rs.value = String(r);
    cs.value = String(c);
    render();
    onChange();
  }
  function render() {
    setChildren(grid, h('div', { style: `display:inline-grid;grid-template-columns:repeat(${data[0].length},minmax(58px,76px));gap:6px;padding:2px` },
      data.flatMap((r, i) => r.map((v, j) => {
        const el = input({ value: v, mono: true, attrs: { 'aria-label': `${name} row ${i + 1} column ${j + 1}`, style: 'text-align:center;padding-inline:4px', inputmode: 'text', autocomplete: 'off' }, onInput: (t) => { data[i][j] = t; onChange(); } });
        el.addEventListener('focus', () => el.select());
        el.addEventListener('paste', (e) => {
          const t = e.clipboardData?.getData('text') ?? '';
          const rows = t.trim().split(/[\r\n;]+/).map((l) => l.trim().split(/[\t, ]+/));
          if (rows.length < 2 && rows[0].length < 2) return;
          e.preventDefault();
          const R = Math.min(max, Math.max(data.length, i + rows.length)), C = Math.min(max, Math.max(data[0].length, j + rows[0].length));
          const S = Math.max(R, C);
          data = Array.from({ length: o.square ? S : R }, (_, a) => Array.from({ length: o.square ? S : C }, (_, b) => rows[a - i]?.[b - j] ?? data[a]?.[b] ?? '0'));
          resize(data.length, data[0].length);
        });
        return el;
      }))));
  }
  render();
  const el = h('div', { class: 'tk-col', style: 'gap:10px' }, h('div', { class: 'tk-row' }, h('strong', null, name), rs, o.square ? h('span', { class: 'tk-hint' }, `× same`) : ['×', cs]), grid);
  return {
    el, resize,
    set(d: string[][]) { data = d.map((r) => [...r]); resize(d.length, d[0].length); },
    raw: () => data.map((r) => [...r]),
    get(): M { return data.map((r, i) => r.map((v, j) => Frac.parse(v.trim() || '0', `${name}, row ${i + 1}, column ${j + 1}`))); },
  };
}

type RStep = [string, HTMLElement];
/** Gauss-Jordan elimination with recorded steps. */
function rref(m0: M, bar?: number, pivotCols = m0[0].length): { m: M; pivots: number[]; log: RStep[] } {
  const m = clone(m0), log: RStep[] = [], pivots: number[] = [];
  const rec = (t: string) => log.push([t, matEl(m, bar)]);
  let r = 0;
  for (let c = 0; c < pivotCols && r < m.length; c++) {
    let p = m.findIndex((x, i) => i >= r && x[c].isOne);
    if (p < 0) p = m.findIndex((x, i) => i >= r && !x[c].isZero);
    if (p < 0) continue;
    if (p !== r) { [m[p], m[r]] = [m[r], m[p]]; rec(`Swap rows: R${sub(r + 1)} ↔ R${sub(p + 1)}`); }
    const pv = m[r][c];
    if (!pv.isOne) { m[r] = m[r].map((x) => x.div(pv)); rec(`Make the pivot 1: R${sub(r + 1)} → R${sub(r + 1)} ÷ ${pv.sign < 0 || !pv.isInt ? `(${pv})` : pv}`); }
    const ops: string[] = [];
    for (let i = 0; i < m.length; i++) {
      if (i === r || m[i][c].isZero) continue;
      const k = m[i][c];
      m[i] = m[i].map((x, j) => x.sub(k.mul(m[r][j])));
      const a = k.abs();
      ops.push(`R${sub(i + 1)} → R${sub(i + 1)} ${k.sign > 0 ? '−' : '+'} ${a.isOne ? '' : a.isInt ? a : `(${a})`}R${sub(r + 1)}`);
    }
    if (ops.length) rec(`Clear column ${c + 1}: ${ops.join(', ')}`);
    pivots.push(c);
    r++;
  }
  return { m, pivots, log };
}

function determinant(m0: M): { det: Frac; log: Step[] } {
  const n = m0.length, log: Step[] = [];
  const pr = (f: Frac) => (f.sign < 0 || !f.isInt ? `(${f})` : f.toString());
  if (n === 1) return { det: m0[0][0], log: [['The determinant of a 1 × 1 matrix is its only entry', `det = ${m0[0][0]}`]] };
  if (n === 2) {
    const [[a, b], [c, d]] = m0, det = a.mul(d).sub(b.mul(c));
    return { det, log: [['Use ad − bc', `${pr(a)}·${pr(d)} − ${pr(b)}·${pr(c)} = ${a.mul(d)} − ${pr(b.mul(c))} = ${det}`]] };
  }
  if (n === 3) {
    const minor = (j: number) => m0.slice(1).map((r) => r.filter((_, k) => k !== j));
    let det = Frac.zero;
    const terms: string[] = [], vals: string[] = [];
    m0[0].forEach((x, j) => {
      const mm = minor(j), [[a, b], [c, d]] = mm, md = a.mul(d).sub(b.mul(c));
      log.push([`Minor of the entry ${x} (row 1, column ${j + 1}): remove its row and column`, matEl(mm), `${pr(a)}·${pr(d)} − ${pr(b)}·${pr(c)} = ${md}`]);
      const t = x.mul(md);
      det = j === 1 ? det.sub(t) : det.add(t);
      terms.push(`${j === 1 ? ' − ' : j ? ' + ' : ''}${pr(x)}·${pr(md)}`);
      vals.push(`${j === 1 ? ' − ' : j ? ' + ' : ''}${pr(t)}`);
    });
    log.push(['Expand along the first row with signs + − +', `det = ${terms.join('')}`, `    = ${vals.join('')} = ${det}`]);
    return { det, log };
  }
  const m = clone(m0);
  let sign = 1;
  for (let c = 0; c < n; c++) {
    const p = m.findIndex((r, i) => i >= c && !r[c].isZero);
    if (p < 0) {
      log.push([`Column ${c + 1} has no pivot left, so the determinant is 0`, matEl(m)]);
      return { det: Frac.zero, log };
    }
    if (p !== c) { [m[p], m[c]] = [m[c], m[p]]; sign = -sign; log.push([`Swap R${sub(c + 1)} and R${sub(p + 1)}. This flips the sign of the determinant`, matEl(m)]); }
    const ops: string[] = [];
    for (let i = c + 1; i < n; i++) {
      if (m[i][c].isZero) continue;
      const k = m[i][c].div(m[c][c]);
      m[i] = m[i].map((x, j) => x.sub(k.mul(m[c][j])));
      ops.push(`R${sub(i + 1)} → R${sub(i + 1)} − ${pr(k)}R${sub(c + 1)}`);
    }
    if (ops.length) log.push([`Clear below the pivot in column ${c + 1} (this does not change the determinant)`, ops.join('\n'), matEl(m)]);
  }
  const det = m.reduce((d, r, i) => d.mul(r[i]), new Frac(sign));
  log.push(['Multiply the diagonal of the triangular matrix' + (sign < 0 ? ' and apply the sign change' : ''), `det = ${sign < 0 ? '−1 × ' : ''}${m.map((r, i) => pr(r[i])).join(' × ')} = ${det}`]);
  return { det, log };
}
function inverse(m: M): { inv: M | null; log: RStep[]; reduced: M } {
  const n = m.length, id = identity(n);
  const r = rref(m.map((x, i) => [...x, ...id[i]]), n, n);
  return { inv: r.pivots.length === n ? r.m.map((x) => x.slice(n)) : null, log: r.log, reduced: r.m };
}
const decimals = (m: M) =>
  m.some((r) => r.some((x) => !x.isInt)) ? h('div', { class: 'tk-hint', style: 'font-family:var(--mono);white-space:pre;overflow-x:auto' }, 'Decimal: \n' + m.map((r) => r.map((x) => num(x.toNumber(), 6).padStart(10)).join(' ')).join('\n')) : null;
const resultBlock = (title: string, m: M, bar?: number) => h('div', { class: 'tk-col', style: 'gap:8px' }, h('div', { class: 'tk-row between' }, h('strong', null, title), copyButton(() => toText(m), 'Copy matrix')), matEl(m, bar), decimals(m));

function live(out: HTMLElement, fn: () => Child[]) {
  const run = () => {
    try { setChildren(out, ...fn()); } catch (e: any) { setChildren(out, notice(e?.message ?? String(e), 'warn')); }
  };
  return { run, later: debounce(run, 120) };
}
const HELP = 'Whole numbers, decimals and fractions such as 3/4 all work. You can paste a block copied from a spreadsheet.';

// ================================================================ matrix calculator
const matrixCalc: ToolMount = (root) => {
  const out = h('div', { class: 'tk-col', style: 'gap:18px' });
  const two = new Set(['add', 'sub', 'mul', 'mulba']);
  const needsSquare = new Set(['det', 'inv', 'pow']);
  const later = () => run.later();
  const A = matrixInput('Matrix A', [['1', '2', '3'], ['0', '1', '4'], ['5', '6', '0']], later);
  const B = matrixInput('Matrix B', [['2', '0', '1'], ['1', '3', '0'], ['0', '1', '1']], later);
  const op = select(
    [
      { value: 'mul', label: 'A × B', group: 'Two matrices' }, { value: 'mulba', label: 'B × A', group: 'Two matrices' },
      { value: 'add', label: 'A + B', group: 'Two matrices' }, { value: 'sub', label: 'A − B', group: 'Two matrices' },
      { value: 'det', label: 'Determinant of A', group: 'One matrix' }, { value: 'inv', label: 'Inverse of A', group: 'One matrix' },
      { value: 'rref', label: 'Reduced row echelon form (RREF)', group: 'One matrix' }, { value: 'rank', label: 'Rank and nullity of A', group: 'One matrix' },
      { value: 'tr', label: 'Transpose of A', group: 'One matrix' }, { value: 'scale', label: 'k × A', group: 'One matrix' }, { value: 'pow', label: 'Power Aⁿ', group: 'One matrix' },
    ],
    { value: 'mul', onChange: () => { sync(); run.run(); } },
  );
  const k = input({ value: '2', mono: true, onInput: later });
  const kf = field('Scalar k', k), n = numberInput({ value: 2, min: -10, max: 20, step: 1, onInput: later }), nf = field('Power n', n);
  const bBox = h('div', null, B.el);
  const sync = () => { bBox.hidden = !two.has(op.value); kf.hidden = op.value !== 'scale'; nf.hidden = op.value !== 'pow'; };
  const dim = (m: M) => `${m.length} × ${m[0].length}`;
  const run = live(out, () => {
    const a = A.get(), o = op.value;
    if (needsSquare.has(o) && a.length !== a[0].length) throw new Error(`This needs a square matrix, but A is ${dim(a)}.`);
    if (o === 'add' || o === 'sub') {
      const b = B.get();
      if (dim(a) !== dim(b)) throw new Error(`A and B must have the same size (now ${dim(a)} and ${dim(b)}).`);
      return [resultBlock(o === 'add' ? 'A + B' : 'A − B', a.map((r, i) => r.map((x, j) => (o === 'add' ? x.add(b[i][j]) : x.sub(b[i][j]))))), h('p', { class: 'tk-hint' }, `Each entry of B is ${o === 'add' ? 'added to' : 'subtracted from'} the entry of A in the same position.`)];
    }
    if (o === 'mul' || o === 'mulba') {
      const [x, y, nx, ny] = o === 'mul' ? [a, B.get(), 'A', 'B'] : [B.get(), a, 'B', 'A'];
      if (x[0].length !== y.length) throw new Error(`To multiply ${nx} × ${ny}, the columns of ${nx} (${x[0].length}) must equal the rows of ${ny} (${y.length}).`);
      const r = mul(x, y);
      const br = (f: Frac) => (f.sign < 0 ? `(${f})` : f.toString());
      const lines = r.flatMap((rw, i) => rw.map((v, j) => `c${sub(`${i + 1}${j + 1}`)} = ${x[i].map((p, q) => `${br(p)}·${br(y[q][j])}`).join(' + ')} = ${v}`));
      return [resultBlock(`${nx} × ${ny}`, r), steps([[`Each entry is a row of ${nx} times a column of ${ny}`, lines.slice(0, 36).join('\n')]])];
    }
    if (o === 'det') { const d = determinant(a); return [statGrid([{ label: 'det(A)', value: fracText(d.det), big: true }, { label: 'Invertible', value: d.det.isZero ? 'No' : 'Yes' }]), steps(d.log)]; }
    if (o === 'inv') return inverseView(a);
    if (o === 'rref' || o === 'rank') {
      const r = rref(a);
      const st: Stat[] = [{ label: 'Rank', value: r.pivots.length, big: o === 'rank' }, { label: 'Nullity', value: a[0].length - r.pivots.length }, { label: 'Pivot columns', value: r.pivots.map((p) => p + 1).join(', ') || 'None' }];
      return [statGrid(st), resultBlock('Reduced row echelon form', r.m), r.log.length ? steps(r.log) : notice('The matrix is already in reduced row echelon form.', 'info')];
    }
    if (o === 'tr') return [resultBlock('Aᵀ', a[0].map((_, j) => a.map((r) => r[j])))];
    if (o === 'scale') { const s = Frac.parse(k.value, 'the scalar'); return [resultBlock(`${s} × A`, a.map((r) => r.map((x) => x.mul(s))))]; }
    const p = Number(n.value);
    if (!Number.isInteger(p) || p < -10 || p > 20) throw new Error('The power must be a whole number from −10 to 20.');
    let base = a;
    if (p < 0) { const i = inverse(a).inv; if (!i) throw new Error('A has no inverse, so negative powers do not exist.'); base = i; }
    let r = identity(a.length);
    for (let i = 0; i < Math.abs(p); i++) r = mul(r, base);
    return [resultBlock(`A to the power ${p}`, r)];
  });
  const swap = button('Swap A and B', { size: 'sm', variant: 'ghost', icon: 'arrow-left-right', onClick: () => { const a = A.raw(), b = B.raw(); A.set(b); B.set(a); } });
  sync();
  root.append(stack(panel('Matrices', row(field('Operation', op), kf, nf, swap), h('div', { class: 'tk-grid-2' }, A.el, bBox), h('div', { class: 'tk-hint' }, HELP)), panel('Result', out)));
  run.run();
};

function inverseView(a: M): Child[] {
  const r = inverse(a), n = a.length, d = determinant(a).det;
  if (!r.inv) return [statGrid([{ label: 'Inverse', value: 'Does not exist', big: true }, { label: 'det(A)', value: '0' }]), notice('The matrix is singular: its rows are linearly dependent, so the left side cannot be turned into the identity matrix.', 'info'), steps(r.log)];
  const st: Step[] = [];
  if (n === 2) {
    const [[p, q], [s, t]] = a;
    st.push(['For a 2 × 2 matrix, swap the diagonal, negate the other two entries and divide by the determinant', matEl([[t, q.neg()], [s.neg(), p]]), `divided by det = ${d}`]);
  } else st.push(['Write A next to the identity matrix', matEl(a.map((x, i) => [...x, ...identity(n)[i]]), n)], ...r.log, ['The left side is now the identity, so the right side is A⁻¹', matEl(r.inv)]);
  return [statGrid([{ label: 'det(A)', value: fracText(d) }, { label: 'Size', value: `${n} × ${n}` }]), resultBlock('A⁻¹', r.inv), steps(st)];
}

const single = (init: string[][], view: (m: M) => Child[]): ToolMount => (root) => {
  const out = h('div', { class: 'tk-col', style: 'gap:18px' });
  const A = matrixInput('Matrix', init, () => run.later(), { square: true });
  const run = live(out, () => view(A.get()));
  root.append(stack(panel({ title: 'Square matrix', actions: [button('Clear', { size: 'sm', variant: 'ghost', onClick: () => A.set(init.map((r) => r.map(() => '0'))) })] }, A.el, h('div', { class: 'tk-hint' }, HELP)), panel('Result', out)));
  run.run();
};
const det = single([['2', '-1', '3'], ['0', '4', '1'], ['5', '2', '-2']], (m) => {
  const d = determinant(m);
  return [
    statGrid([{ label: 'Determinant', value: fracText(d.det), big: true }, { label: 'Matrix is', value: d.det.isZero ? 'Singular' : 'Invertible' }, { label: 'Trace', value: m.reduce((s, r, i) => s.add(r[i]), Frac.zero).toString() }]),
    h('p', { class: 'tk-hint', style: 'margin:0' }, d.det.isZero ? 'A zero determinant means the rows are linearly dependent and the matrix has no inverse.' : `The matrix scales ${m.length === 2 ? 'areas' : m.length === 3 ? 'volumes' : 'volumes (in higher dimensions)'} by a factor of ${d.det.abs()}${d.det.sign < 0 ? ' and flips orientation' : ''}.`),
    steps(d.log),
  ];
});
const inv = single([['2', '1', '1'], ['1', '3', '2'], ['1', '0', '0']], inverseView);

// ================================================================ system of equations
const system: ToolMount = (root) => {
  const out = h('div', { class: 'tk-col', style: 'gap:18px' });
  const ta = textarea({ rows: 5, mono: true, value: 'x + y + z = 6\n2y + 5z = -4\n2x + 5y - z = 27', placeholder: '2x + 3y = 8\nx - y = 1', attrs: { 'aria-label': 'Equations, one per line' }, onInput: () => run.later() });
  const run = live(out, () => {
    const lines = ta.value.split(/[\n;]+/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) throw new Error('Enter at least one equation.');
    if (lines.length > 10) throw new Error('Up to 10 equations are supported.');
    const forms = lines.map((l, i) => {
      const p = l.split('=');
      if (p.length !== 2 || !p[0].trim() || !p[1].trim()) throw new Error(`Line ${i + 1} must be an equation with one "=" sign.`);
      try {
        const L = toLinear(simplify(expand(simplify(parse(p[0]))))), R = toLinear(simplify(expand(simplify(parse(p[1])))));
        const m = new Map(L);
        for (const [k, c] of R) m.set(k, (m.get(k) ?? Frac.zero).sub(c));
        return m;
      } catch (e: any) { throw new Error(`Line ${i + 1}: ${e.message}`); }
    });
    const vars = [...new Set(forms.flatMap((f) => [...f.keys()]))].filter(Boolean).sort();
    if (!vars.length) throw new Error('There are no unknowns in these equations.');
    if (vars.length > 10) throw new Error('Up to 10 unknowns are supported.');
    const aug: M = forms.map((f) => [...vars.map((v) => f.get(v) ?? Frac.zero), (f.get('') ?? Frac.zero).neg()]);
    const n = vars.length;
    const r = rref(aug, n, n);
    const bad = r.m.findIndex((x) => x.slice(0, n).every((c) => c.isZero) && !x[n].isZero);
    const log: Step[] = [[`Write the system as an augmented matrix (columns ${vars.join(', ')} and the constant)`, matEl(aug, n)], ...r.log];
    const stats: Stat[] = [];
    let msg: HTMLElement | null = null;
    if (bad >= 0) {
      stats.push({ label: 'Solution', value: 'No solution', big: true });
      log.push([`Row ${bad + 1} now says 0 = ${r.m[bad][n]}, which is impossible`, 'The system is inconsistent']);
      msg = notice('The equations contradict each other, so no values satisfy all of them.', 'info');
    } else if (r.pivots.length === n) {
      r.pivots.forEach((c, i) => stats.push({ label: vars[c], value: r.m[i][n].toString(), hint: r.m[i][n].isInt ? undefined : `≈ ${num(r.m[i][n].toNumber(), 9)}`, big: true }));
      log.push(['Read the solution from the last column', r.pivots.map((c, i) => `${vars[c]} = ${fracText(r.m[i][n])}`).join('\n')]);
      const sol = r.pivots.map((_, i) => r.m[i][n]);
      log.push(['Check in the original equations', lines.map((l, i) => `${l}   →   ${vars.map((_, j) => sol[j].mul(aug[i][j])).reduce((s, x) => s.add(x), Frac.zero)} = ${aug[i][n]} ✓`).join('\n')]);
    } else {
      const free = vars.filter((_, j) => !r.pivots.includes(j));
      stats.push({ label: 'Solution', value: 'Infinitely many', big: true }, { label: 'Free unknowns', value: free.join(', ') });
      const body = r.pivots.map((c, i) => {
        const row = r.m[i];
        const t = [row[n].isZero ? '' : row[n].toString()];
        vars.forEach((v, j) => { if (j !== c && !row[j].isZero) { const k = row[j].neg(), a = k.abs(); t.push(`${k.sign < 0 ? '−' : '+'} ${a.isOne ? '' : a.isInt ? a : `(${a})`}${v}`); } });
        const s = t.filter(Boolean).join(' ').replace(/^\+ /, '').replace(/^− /, '−') || '0';
        return `${vars[c]} = ${s}`;
      });
      log.push([`Write the pivot unknowns using the free ones (${free.join(', ')} can be any number)`, body.join('\n')]);
      msg = h('div', { class: 'tk-col', style: 'font-family:var(--mono);gap:4px' }, body.map((b) => h('div', null, b)), h('div', null, `${free.join(', ')} = any real number`));
    }
    let graph: HTMLElement | null = null;
    if (n === 2) {
      const sol = bad < 0 && r.pivots.length === 2 ? { x: r.m[0][2].toNumber(), y: r.m[1][2].toNumber() } : { x: 0, y: 0 };
      const span = Math.max(6, Math.abs(sol.x) * 0.6, Math.abs(sol.y) * 0.6);
      const p = createPlot({ height: 320, equal: true, label: 'Lines of the system', filename: 'system-graph' });
      const nums = aug.map((x) => x.map((c) => c.toNumber()));
      p.set({
        curves: nums.filter((c) => c[1] !== 0).map((c) => ({ fn: (x: number) => (c[2] - c[0] * x) / c[1] })),
        vlines: nums.filter((c) => c[1] === 0 && c[0] !== 0).map((c) => ({ x: c[2] / c[0], dash: [], color: '#e08700' })),
        points: bad < 0 && r.pivots.length === 2 ? [{ ...sol, label: `(${num(sol.x, 5)}, ${num(sol.y, 5)})` }] : [],
      }, { xmin: sol.x - span, xmax: sol.x + span, ymin: sol.y - span * 0.7, ymax: sol.y + span * 0.7 });
      graph = wrap(h('strong', { style: 'font-size:14px' }, `Graph (${vars[0]} across, ${vars[1]} up)`), p.el);
    }
    return [statGrid(stats), msg, graph, steps(log, 'Gauss–Jordan elimination')];
  });
  const ex = (label: string, t: string) => button(label, { size: 'sm', variant: 'ghost', onClick: () => { ta.value = t; run.run(); } });
  root.append(stack(
    panel('Equations', field('One linear equation per line', ta, 'Use any letters except e. Fractions and brackets are fine, for example 2(x - 1) = y/3.'),
      row(h('span', { class: 'tk-hint' }, 'Examples:'), ex('2 unknowns', '2x + 3y = 8\nx - y = -1'), ex('No solution', 'x + y = 2\nx + y = 5'), ex('Infinitely many', 'x + y + z = 3\nx - y + z = 1'), ex('4 unknowns', 'a + b + c + d = 10\na - b = -1\nc - d = -1\na + 2c = 7'))),
    panel('Solution', out),
  ));
  run.run();
};

export default {
  'matrix-calculator': matrixCalc,
  'determinant-calculator': det,
  'matrix-inverse-calculator': inv,
  'system-of-equations-solver': system,
} satisfies Record<string, ToolMount>;

