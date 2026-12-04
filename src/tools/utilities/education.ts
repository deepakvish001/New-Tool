/** Education calculators: GPA, CGPA ⇄ percentage, weighted course grade & final exam needed. */
import { calcTool } from '../../lib/factories';
import type { ToolMount } from '../types';
import { h, stack, panel, select, numberInput, field, statGrid, setChildren, notice, persisted, fmt, pct } from '../../lib/ui';
import { isNum, dataTable } from './_kit';
import { rowsEditor, type Row } from './_rows';

type Scale = { label: string; max: number; grades: [string, number][] };
const SCALES: Record<string, Scale> = {
  us4: {
    label: '4.0 scale (A = 4.0)',
    max: 4,
    grades: [
      ['A', 4],
      ['A-', 3.7],
      ['B+', 3.3],
      ['B', 3],
      ['B-', 2.7],
      ['C+', 2.3],
      ['C', 2],
      ['C-', 1.7],
      ['D+', 1.3],
      ['D', 1],
      ['D-', 0.7],
      ['F', 0],
    ],
  },
  us43: {
    label: '4.3 scale (A+ = 4.3)',
    max: 4.3,
    grades: [
      ['A+', 4.3],
      ['A', 4],
      ['A-', 3.7],
      ['B+', 3.3],
      ['B', 3],
      ['B-', 2.7],
      ['C+', 2.3],
      ['C', 2],
      ['C-', 1.7],
      ['D', 1],
      ['F', 0],
    ],
  },
  in10: {
    label: '10-point scale (O = 10)',
    max: 10,
    grades: [
      ['O', 10],
      ['A+', 9],
      ['A', 8],
      ['B+', 7],
      ['B', 6],
      ['C', 5],
      ['P', 4],
      ['F', 0],
    ],
  },
  pts: { label: 'Enter grade points directly', max: 10, grades: [] },
};

const gpa: ToolMount = (root) => {
  const store = persisted('gpa', {
    scale: 'us4',
    rows: [
      { name: 'Calculus', credits: 4, grade: 'A-' },
      { name: 'Physics', credits: 4, grade: 'B+' },
      { name: 'English', credits: 3, grade: 'A' },
      { name: 'History', credits: 3, grade: 'B' },
    ] as Row[],
    prevGpa: NaN,
    prevCredits: NaN,
  });
  const st = store.get();
  let scale = SCALES[st.scale] ? st.scale : 'us4';
  const out = h('div', { class: 'tk-col' });
  const prevG = numberInput({ value: isNum(st.prevGpa) ? st.prevGpa : '', min: 0, placeholder: 'e.g. 3.4', onInput: () => update() });
  const prevC = numberInput({ value: isNum(st.prevCredits) ? st.prevCredits : '', min: 0, placeholder: 'e.g. 60', onInput: () => update() });
  const pointsOf = (r: Row) => (scale === 'pts' ? Number(r.points) : SCALES[scale].grades.find((g) => g[0] === r.grade)?.[1] ?? NaN);
  const editorBox = h('div');
  let editor: ReturnType<typeof rowsEditor>;
  function buildEditor(rows: Row[]) {
    editor = rowsEditor(
      [
        { key: 'name', label: 'Course', type: 'text', placeholder: 'Course name' },
        { key: 'credits', label: 'Credits', type: 'number', width: '90px' },
        scale === 'pts'
          ? { key: 'points', label: 'Grade points', type: 'number', width: '120px' }
          : { key: 'grade', label: 'Grade', type: 'select', width: '110px', options: () => SCALES[scale].grades.map(([g, p]) => ({ value: g, label: `${g} (${p})` })) },
        { key: '_p', label: 'Points', type: 'computed', width: '80px', compute: (r) => (isNum(pointsOf(r)) && isNum(r.credits) ? fmt(pointsOf(r) * r.credits, 2) : '—') },
      ],
      rows,
      { onChange: () => update(), blank: () => ({ name: '', credits: 3, grade: SCALES[scale].grades[0]?.[0] ?? '', points: NaN }), addLabel: 'Add course' },
    );
    setChildren(editorBox, editor.el);
  }
  buildEditor(st.rows);
  const scaleSel = select(
    Object.entries(SCALES).map(([k, v]) => ({ value: k, label: v.label })),
    {
      value: scale,
      onChange: (v) => {
        const oldScale = scale;
        // carry grades over by their share of the old maximum
        const rows = editor.rows.map((r) => {
          const old = oldScale === 'pts' ? Number(r.points) : SCALES[oldScale].grades.find((g) => g[0] === r.grade)?.[1] ?? NaN;
          const frac = isNum(old) ? old / SCALES[oldScale].max : NaN;
          const target = frac * SCALES[v].max;
          const best = SCALES[v].grades.reduce<[string, number] | null>((acc, g) => (!acc || Math.abs(g[1] - target) < Math.abs(acc[1] - target) ? g : acc), null);
          return { ...r, grade: best?.[0] ?? '', points: isNum(target) ? Math.round(target * 100) / 100 : NaN };
        });
        scale = v;
        st.scale = v;
        buildEditor(rows);
        update();
      },
    },
  );
  function update() {
    st.rows = editor.rows;
    st.prevGpa = prevG.value === '' ? NaN : Number(prevG.value);
    st.prevCredits = prevC.value === '' ? NaN : Number(prevC.value);
    store.set(st);
    const valid = editor.rows.filter((r) => isNum(r.credits) && r.credits > 0 && isNum(pointsOf(r)));
    if (!valid.length) return setChildren(out, notice('Add at least one course with credits and a grade.', 'warn'));
    const cr = valid.reduce((a, r) => a + r.credits, 0);
    const qp = valid.reduce((a, r) => a + r.credits * pointsOf(r), 0);
    const g = qp / cr;
    const max = SCALES[scale].max;
    const stats = [
      { label: 'Semester GPA', value: g.toFixed(2), big: true, hint: `out of ${max}` },
      { label: 'Total credits', value: fmt(cr, 1) },
      { label: 'Quality points', value: fmt(qp, 2) },
    ];
    if (isNum(st.prevGpa) && isNum(st.prevCredits) && st.prevCredits > 0) {
      const cum = (st.prevGpa * st.prevCredits + qp) / (st.prevCredits + cr);
      stats.push({ label: 'Cumulative GPA (CGPA)', value: cum.toFixed(2), hint: `${fmt(st.prevCredits + cr)} credits in total` } as any);
    }
    if (scale === 'in10') stats.push({ label: 'Percentage (× 9.5)', value: pct(g * 9.5, 2) } as any);
    else stats.push({ label: 'As a percentage of max', value: pct((g / max) * 100, 1) } as any);
    setChildren(out, statGrid(stats));
  }
  root.append(
    stack(
      h(
        'div',
        { class: 'tk-side' },
        h('div', { class: 'tk-col' }, panel('Grading scale', scaleSel), panel('Previous semesters (optional)', h('div', { class: 'tk-options stack' }, field('Current CGPA', prevG), field('Credits completed', prevC)))),
        h('div', { class: 'tk-col' }, panel('Courses', editorBox), panel('Result', out)),
      ),
    ),
  );
  update();
};

// ---------------------------------------------------------------------------
const FORMULAS = [
  { value: 'cbse', label: 'CBSE: % = CGPA × 9.5' },
  { value: 'x10', label: '10-point (e.g. Anna Univ.): % = CGPA × 10' },
  { value: 'vtu', label: 'VTU: % = (CGPA − 0.75) × 10' },
  { value: 'mu', label: 'Mumbai Univ.: % = 7.1 × CGPA + 11' },
  { value: 'four', label: '4.0 scale: % = GPA ÷ 4 × 100' },
  { value: 'custom', label: 'Custom: % = CGPA × a + b' },
];
const cgpaPct = calcTool({
  fields: [
    { key: 'dir', label: 'Convert', type: 'segmented', options: [{ value: 'to', label: 'CGPA → %' }, { value: 'from', label: '% → CGPA' }], default: 'to' },
    { key: 'formula', label: 'Formula', type: 'select', options: FORMULAS, default: 'cbse' },
    { key: 'cgpa', label: 'CGPA', type: 'number', default: 8.6, min: 0, step: 0.01, showIf: (v) => v.dir === 'to' },
    { key: 'pct', label: 'Percentage', type: 'number', default: 81.7, min: 0, max: 100, step: 0.01, showIf: (v) => v.dir === 'from' },
    { key: 'a', label: 'Multiplier a', type: 'number', default: 9.5, showIf: (v) => v.formula === 'custom' },
    { key: 'b', label: 'Offset b', type: 'number', default: 0, showIf: (v) => v.formula === 'custom' },
  ],
  compute: (v) => {
    const [a, b] = ({ cbse: [9.5, 0], x10: [10, 0], vtu: [10, -7.5], mu: [7.1, 11], four: [25, 0], custom: [v.a, v.b] } as Record<string, number[]>)[v.formula];
    if (!isNum(a) || !isNum(b) || a === 0) return { error: 'Enter the formula values.' };
    const max = v.formula === 'four' ? 4 : 10;
    if (v.dir === 'to') {
      if (!isNum(v.cgpa) || v.cgpa < 0 || v.cgpa > max) return { error: `Enter a CGPA between 0 and ${max}.` };
      const p = v.cgpa * a + b;
      return {
        results: [{ label: 'Percentage', value: pct(Math.max(0, Math.min(100, p)), 2), big: true }],
        table: { headers: ['CGPA', 'Percentage'], rows: Array.from({ length: 11 }, (_, i) => max - i * (max / 10) / 2).filter((x) => x >= 0).map((x) => [fmt(x, 2), pct(Math.max(0, x * a + b), 2)]), title: 'Quick reference' },
        note: v.formula === 'cbse' ? 'CBSE multiplies CGPA by 9.5 because 9.5 was the average of the top 10% scorers. Always use the formula published by your board or university.' : 'Always use the formula published by your board or university.',
      };
    }
    if (!isNum(v.pct) || v.pct < 0 || v.pct > 100) return { error: 'Enter a percentage between 0 and 100.' };
    const c = (v.pct - b) / a;
    return { results: [{ label: 'CGPA', value: fmt(Math.max(0, Math.min(max, c)), 2), big: true, hint: `out of ${max}` }] };
  },
});

// ---------------------------------------------------------------------------
const LETTERS: [number, string][] = [
  [97, 'A+'],
  [93, 'A'],
  [90, 'A-'],
  [87, 'B+'],
  [83, 'B'],
  [80, 'B-'],
  [77, 'C+'],
  [73, 'C'],
  [70, 'C-'],
  [67, 'D+'],
  [63, 'D'],
  [60, 'D-'],
  [0, 'F'],
];
const letter = (p: number) => LETTERS.find(([t]) => p >= t)?.[1] ?? 'F';
const grade: ToolMount = (root) => {
  const store = persisted('grade-calc', {
    rows: [
      { name: 'Homework', score: 92, weight: 20 },
      { name: 'Quizzes', score: 85, weight: 15 },
      { name: 'Midterm', score: 78, weight: 25 },
    ] as Row[],
    finalW: 40,
    target: 85,
  });
  const st = store.get();
  const out = h('div', { class: 'tk-col' });
  const finalW = numberInput({ value: st.finalW, min: 0, max: 100, onInput: () => update() });
  const target = numberInput({ value: st.target, min: 0, max: 200, onInput: () => update() });
  const editor = rowsEditor(
    [
      { key: 'name', label: 'Assignment / category', type: 'text' },
      { key: 'score', label: 'Score %', type: 'number', width: '100px' },
      { key: 'weight', label: 'Weight %', type: 'number', width: '100px' },
    ],
    st.rows,
    { onChange: () => update(), blank: () => ({ name: '', score: NaN, weight: NaN }), addLabel: 'Add item' },
  );
  function update() {
    st.rows = editor.rows;
    st.finalW = Number(finalW.value);
    st.target = Number(target.value);
    store.set(st);
    const valid = editor.rows.filter((r) => isNum(r.score) && isNum(r.weight) && r.weight > 0);
    if (!valid.length) return setChildren(out, notice('Add at least one graded item with a score and weight.', 'warn'));
    const W = valid.reduce((a, r) => a + r.weight, 0);
    const cur = valid.reduce((a, r) => a + r.score * r.weight, 0) / W;
    const fw = Number(finalW.value);
    const tg = Number(target.value);
    const stats: any[] = [{ label: 'Current grade', value: `${fmt(cur, 2)}%`, big: true, hint: `${letter(cur)} · based on ${fmt(W)}% of the course` }];
    const parts: HTMLElement[] = [];
    if (isNum(fw) && fw > 0 && fw < 100 && isNum(tg)) {
      const otherW = 100 - fw;
      if (Math.abs(W - otherW) > 0.01) parts.push(notice(`Your items add up to ${fmt(W)}% and the final is ${fmt(fw)}%. The other items should total ${fmt(otherW)}%, so the current grade is scaled to that share.`, 'info'));
      const need = (tg - cur * (otherW / 100)) / (fw / 100);
      stats.push({ label: `Needed on the final for ${fmt(tg)}%`, value: `${fmt(need, 2)}%`, hint: need > 100 ? 'above 100%: not reachable without extra credit' : need <= 0 ? 'you already have it' : letter(need) });
      const rows = [100, 90, 80, 70, 60, 50].map((f) => {
        const total = cur * (otherW / 100) + f * (fw / 100);
        return [`${f}%`, `${fmt(total, 2)}%`, letter(total)];
      });
      parts.push(dataTable(['If you score on the final', 'Course grade', 'Letter'], rows, { title: 'What-if' }));
    }
    setChildren(out, statGrid(stats), parts);
  }
  root.append(
    stack(
      h(
        'div',
        { class: 'tk-side' },
        panel('Final exam', h('div', { class: 'tk-options stack' }, field('Final exam weight (%)', finalW), field('Grade you want in the course (%)', target))),
        h('div', { class: 'tk-col' }, panel('Graded so far', editor.el), panel('Result', out)),
      ),
    ),
  );
  update();
};

export default {
  'gpa-calculator': gpa,
  'cgpa-to-percentage': cgpaPct,
  'grade-calculator': grade,
};
