import { calcTool } from '../../lib/factories';
import { h, stack, panel, sideLayout, statGrid, notice, setChildren, select, field, numberInput, fmt, table } from '../../lib/ui';
import type { ToolMount } from '../types';
import { rowsEditor, num, type Row } from './_study-ui';

const ok = Number.isFinite;
const p2 = (n: number) => `${fmt(n, 2)}%`;
const isInt = (n: number) => ok(n) && Number.isInteger(n);

const attendance = calcTool({
  fields: [
    { key: 'held', label: 'Classes held so far', type: 'number', default: 80, min: 0, step: 1 },
    { key: 'att', label: 'Classes attended', type: 'number', default: 56, min: 0, step: 1 },
    { key: 'target', label: 'Required attendance', type: 'range', default: 75, min: 30, max: 100, unit: '%' },
    { key: 'left', label: 'Classes left this term (optional)', type: 'number', default: 40, min: 0, step: 1 },
  ],
  compute: (v) => {
    const { held, att, target: t } = v;
    if (!isInt(held) || !isInt(att) || held <= 0 || att < 0) return { error: 'Enter whole numbers for classes held and attended.' };
    if (att > held) return { error: 'Attended classes cannot be more than classes held.' };
    const cur = (att / held) * 100;
    const okNow = att * 100 >= t * held;
    const bunk = Math.floor((100 * att - t * held) / t);
    const need = t < 100 ? Math.ceil((t * held - 100 * att) / (100 - t)) : Infinity;
    const results: any[] = [{ label: 'Current attendance', value: p2(cur), big: true, hint: okNow ? `Meets the ${t}% rule` : `Below the ${t}% rule` }];
    if (okNow) results.push({ label: 'You can miss in a row', value: `${bunk} ${bunk === 1 ? 'class' : 'classes'}`, hint: `Attendance would be ${p2((att / (held + bunk)) * 100)}` });
    else results.push({ label: 'Attend in a row', value: ok(need) ? `${need} ${need === 1 ? 'class' : 'classes'}` : 'Not possible', hint: ok(need) ? `Attendance would be ${p2(((att + need) / (held + need)) * 100)}` : 'A missed class cannot be undone at 100%' });
    let note = `Rule used: attended ÷ held must be at least ${t}%.`;
    if (ok(v.left)) {
      if (!isInt(v.left) || v.left < 0) return { error: 'Classes left must be a whole number, or leave it empty.' };
      const total = held + v.left;
      const must = Math.max(0, Math.ceil((t * total) / 100 - 1e-9) - att);
      const best = ((att + v.left) / total) * 100;
      if (must > v.left) { results.push({ label: 'By end of term', value: 'Not reachable', hint: `Best possible is ${p2(best)}` }); note += ' Even full attendance from now on will not reach the target.'; }
      else results.push({ label: 'Must attend of those left', value: `${must} of ${v.left}`, hint: `You can skip ${v.left - must} in total` });
    }
    const rows: (string | number)[][] = [];
    for (const n of [1, 2, 3, 5, 10, 15, 20]) rows.push([n, p2(((att + n) / (held + n)) * 100), p2((att / (held + n)) * 100)]);
    return { results, note, table: { headers: ['Next classes', 'If you attend all', 'If you miss all'], rows, title: 'What happens next', csvName: 'attendance.csv' } };
  },
});

function rowTool(build: (box: { out: HTMLElement; side: HTMLElement[] }) => void): ToolMount {
  return (root) => {
    const out = h('div', { class: 'tk-col' });
    const side: HTMLElement[] = [];
    build({ out, side });
    root.append(stack(sideLayout(h('div', { class: 'tk-col' }, side), out)));
  };
}
const bar = (label: string, value: number, text: string, bad = false) =>
  h('div', { style: 'margin:8px 0' }, h('div', { style: 'display:flex;justify-content:space-between;gap:8px;font-size:.88rem;margin-bottom:4px' }, h('span', null, label), h('b', null, text)),
    h('div', { style: 'height:8px;border-radius:6px;background:var(--surface-3);overflow:hidden' }, h('div', { style: `height:100%;border-radius:6px;width:${Math.max(0, Math.min(100, value))}%;background:var(${bad ? '--danger' : '--accent'})` })));

const marks = rowTool(({ out, side }) => {
  const pass = numberInput({ value: 33, min: 0, max: 100, onInput: () => run() });
  const best = numberInput({ value: '', min: 1, placeholder: 'All', onInput: () => run() });
  const ed = rowsEditor([
    { key: 'n', label: 'Subject', width: '120px' }, { key: 'o', label: 'Marks', type: 'number', width: '74px' }, { key: 'm', label: 'Out of', type: 'number', width: '74px' },
  ], [['English', '82'], ['Maths', '91'], ['Science', '76'], ['Social Science', '68'], ['Hindi', '85']].map(([n, o]) => ({ n, o, m: '100' })), () => run(), { add: 'Add subject', blank: () => ({ n: '', o: '', m: '100' }) });
  side.push(panel('Marks', ed.el), panel('Settings', field('Pass mark per subject (%)', pass), field('Best of how many subjects', best, 'Leave empty to count every subject.')));
  function run() {
    const list: { n: string; o: number; m: number; p: number }[] = [];
    for (const [i, r] of ed.rows.entries()) {
      if (r.o === '' || r.o === undefined) continue;
      const o = num(r.o), m = num(r.m);
      const name = r.n?.trim() || `Subject ${i + 1}`;
      if (!ok(o) || !ok(m) || m <= 0 || o < 0) return setChildren(out, notice(`Check the marks for ${name}.`, 'error'));
      if (o > m) return setChildren(out, notice(`${name}: marks are higher than the maximum.`, 'error'));
      list.push({ n: name, o, m, p: (o * 100) / m });
    }
    if (!list.length) return setChildren(out, notice('Enter marks for at least one subject.'));
    const b = num(best.value), ps = ok(num(pass.value)) ? num(pass.value) : 0;
    const used = ok(b) && b >= 1 ? [...list].sort((x, y) => y.p - x.p).slice(0, Math.floor(b)) : list;
    const so = used.reduce((a, x) => a + x.o, 0), sm = used.reduce((a, x) => a + x.m, 0), pc = (so * 100) / sm;
    const failed = list.filter((x) => x.p < ps);
    const div = pc >= 75 ? 'Distinction' : pc >= 60 ? 'First division' : pc >= 45 ? 'Second division' : pc >= 33 ? 'Third division' : 'Below pass';
    setChildren(out, panel('Result', statGrid([
      { label: 'Percentage', value: p2(pc), big: true }, { label: 'Total', value: `${fmt(so)} / ${fmt(sm)}` },
      { label: 'Division (common scale)', value: div }, { label: 'Subjects passed', value: `${list.length - failed.length} / ${list.length}`, hint: failed.length ? 'Below pass: ' + failed.map((x) => x.n).join(', ') : 'All passed' },
    ])), panel('By subject', list.map((x) => bar(x.n + (used.includes(x) ? '' : ' (not counted)'), x.p, p2(x.p), x.p < ps))),
      notice('Percentage = total marks ÷ total maximum marks × 100. Divisions: 75 distinction, 60 first, 45 second, 33 third. Boards differ, so check yours.'));
  }
  run();
});

const SCALES: Record<string, [string, number][]> = {
  ugc: [['O', 10], ['A+', 9], ['A', 8], ['B+', 7], ['B', 6], ['C', 5], ['P', 4], ['F', 0], ['Ab', 0]],
  us: [['A', 4], ['A-', 3.7], ['B+', 3.3], ['B', 3], ['B-', 2.7], ['C+', 2.3], ['C', 2], ['C-', 1.7], ['D+', 1.3], ['D', 1], ['F', 0]],
};
const sgpa = rowTool(({ out, side }) => {
  let scale = 'ugc';
  const grades = ['A+', 'A', 'O', 'B+', 'A'];
  const start: Row[] = ['Mathematics', 'Physics', 'Programming', 'Electronics', 'Lab'].map((n, i) => ({ n, c: i === 4 ? '2' : '4', g: grades[i], p: '8' }));
  const holder = h('div');
  let ed: ReturnType<typeof rowsEditor>;
  const mk = (rows: Row[]) => {
    ed = rowsEditor([
      { key: 'n', label: 'Course', width: '110px' }, { key: 'c', label: 'Credits', type: 'number', width: '66px' },
      scale === 'points' ? { key: 'p', label: 'Grade point', type: 'number', width: '80px' }
        : { key: 'g', label: 'Grade', type: 'select', width: '100px', options: () => SCALES[scale].map(([l, v]) => ({ value: l, label: `${l} (${v})` })) },
    ], rows, () => run(), { add: 'Add course', blank: () => ({ n: '', c: '3', g: 'A', p: '8' }) });
    setChildren(holder, ed.el);
  };
  const sc = select([{ value: 'ugc', label: '10-point letters (UGC CBCS)' }, { value: 'us', label: '4.0 letters (US)' }, { value: 'points', label: 'Type grade points directly' }], {
    onChange: (v) => { scale = v; const rows = ed.rows.map((r) => ({ ...r, g: v === 'points' || SCALES[v].some(([l]) => l === r.g) ? r.g : 'A' })); mk(rows); run(); },
  });
  const prev = numberInput({ placeholder: 'e.g. 7.8', min: 0, onInput: () => run() });
  const prevC = numberInput({ placeholder: 'e.g. 60', min: 0, onInput: () => run() });
  mk(start);
  side.push(panel('Courses', field('Grading scale', sc), holder), panel('Add earlier semesters (optional)', field('CGPA before this semester', prev), field('Credits before this semester', prevC)));
  function run() {
    let cr = 0, pts = 0;
    const rows: (string | number)[][] = [];
    for (const [i, r] of ed.rows.entries()) {
      const c = num(r.c), name = r.n?.trim() || `Course ${i + 1}`;
      if (!ok(c) || c < 0) return setChildren(out, notice(`Enter credits for ${name}.`, 'error'));
      const g = scale === 'points' ? num(r.p) : (SCALES[scale].find(([l]) => l === r.g)?.[1] ?? NaN);
      if (!ok(g) || g < 0 || g > 10) return setChildren(out, notice(`Enter a grade point from 0 to 10 for ${name}.`, 'error'));
      cr += c; pts += c * g;
      rows.push([name, c, g, Math.round(c * g * 100) / 100]);
    }
    if (cr <= 0) return setChildren(out, notice('Total credits must be more than 0.', 'error'));
    const s = pts / cr, pg = num(prev.value), pc = num(prevC.value), top = scale === 'us' ? 4 : 10;
    if (ok(pg) && (pg < 0 || pg > top)) return setChildren(out, notice(`The CGPA before this semester must be from 0 to ${top}.`, 'error'));
    const stats = [{ label: 'SGPA', value: s.toFixed(2), big: true }, { label: 'Credits', value: fmt(cr) }, { label: 'Credit points', value: fmt(pts) }];
    if (ok(pg) && ok(pc) && pc > 0 && pg >= 0) stats.push({ label: 'New CGPA', value: ((pg * pc + pts) / (pc + cr)).toFixed(2) });
    setChildren(out, panel('Result', statGrid(stats)), panel('Working', table(['Course', 'Credits', 'Grade point', 'Credits × point'], rows)),
      notice('SGPA = sum of (credits × grade point) ÷ total credits. Failed courses count their credits with 0 points, which is the usual rule.'));
  }
  run();
});

const gpa4 = calcTool({
  fields: [
    { key: 'c', label: 'Your CGPA', type: 'number', default: 8.2, min: 0, step: 0.01 },
    { key: 'max', label: 'CGPA scale', type: 'select', options: [{ value: '10', label: 'Out of 10' }, { value: '7', label: 'Out of 7' }, { value: '5', label: 'Out of 5' }], default: '10' },
    { key: 'pass', label: 'Minimum passing CGPA (for the German grade)', type: 'number', default: 4, min: 0, step: 0.1, hint: 'Often 4 on a 10-point scale. Enter the passing CGPA of your own scale.' },
  ],
  compute: (v) => {
    const max = Number(v.max);
    if (!ok(v.c) || v.c < 0 || v.c > max) return { error: `Enter a CGPA between 0 and ${max}.` };
    const g = (v.c / max) * 4;
    const results: any[] = [{ label: 'GPA on the 4.0 scale', value: g.toFixed(2), big: true, hint: 'Linear conversion' }, { label: 'Share of the maximum', value: p2((v.c / max) * 100) }];
    if (ok(v.pass) && v.pass >= 0 && v.pass < max) results.push({ label: 'German grade', value: v.c >= v.pass ? (Math.floor((1 + (3 * (max - v.c)) / (max - v.pass)) * 10 + 1e-9) / 10).toFixed(1) : 'Not passed', hint: 'Modified Bavarian formula' });
    const rows: number[][] = [];
    for (let i = 0; i <= 10; i++) { const c = max - (i * max) / 20; rows.push([Math.round(c * 100) / 100, Math.round((c / max) * 400) / 100]); }
    return { results, table: { headers: ['CGPA', 'GPA (4.0)'], rows, title: 'Quick chart', csvName: 'cgpa-to-gpa.csv' }, note: 'GPA = CGPA ÷ scale × 4. This is an estimate: there is no single official formula. Universities and evaluators such as WES grade each course themselves, so report your original CGPA unless they ask otherwise.' };
  },
});

const pctCgpa = calcTool({
  fields: [
    { key: 'p', label: 'Percentage', type: 'number', default: 76, min: 0, max: 100, step: 0.01 },
    { key: 'm', label: 'Conversion rule', type: 'select', default: 'cbse', options: [
      { value: 'cbse', label: 'CBSE style: % ÷ 9.5' }, { value: 'ten', label: 'Simple: % ÷ 10' }, { value: 'vtu', label: 'VTU, older schemes: % ÷ 10 + 0.75' }, { value: 'mu', label: 'Mumbai University engineering: (% − 11) ÷ 7.1' }, { value: 'custom', label: 'My own multiplier' }] },
    { key: 'k', label: 'Percentage = CGPA ×', type: 'number', default: 9.5, step: 0.01, showIf: (v) => v.m === 'custom' },
    { key: 'b', label: 'plus', type: 'number', default: 0, step: 0.01, showIf: (v) => v.m === 'custom' },
  ],
  compute: (v) => {
    if (!ok(v.p) || v.p < 0 || v.p > 100) return { error: 'Enter a percentage from 0 to 100.' };
    if (v.m === 'custom' && (!ok(v.k) || v.k <= 0 || !ok(v.b))) return { error: 'Enter a multiplier above 0.' };
    const rules: Record<string, [string, (p: number) => number]> = {
      cbse: ['% ÷ 9.5', (p) => p / 9.5], ten: ['% ÷ 10', (p) => p / 10], vtu: ['% ÷ 10 + 0.75', (p) => (p > 0 ? p / 10 + 0.75 : 0)], mu: ['(% − 11) ÷ 7.1', (p) => (p - 11) / 7.1],
      custom: [`(% − ${fmt(v.b)}) ÷ ${fmt(v.k)}`, (p) => (p - v.b) / v.k],
    };
    const cap = (n: number) => Math.min(10, Math.max(0, n));
    const [name, f] = rules[v.m];
    const c = f(v.p);
    return {
      results: [{ label: 'CGPA out of 10', value: cap(c).toFixed(2), big: true, hint: c > 10 ? 'Capped at 10' : name }, { label: 'On a 4.0 scale (linear)', value: ((cap(c) / 10) * 4).toFixed(2) }],
      table: { headers: ['Rule', 'CGPA'], rows: ['cbse', 'ten', 'vtu', 'mu'].map((k) => [rules[k][0], cap(rules[k][1](v.p)).toFixed(2)]), title: 'Same marks, other rules', csvName: 'percentage-to-cgpa.csv' },
      note: 'Every board or university sets its own rule, and rules change: some newer VTU and Mumbai University schemes use other formulas. Use the one printed on your marksheet or in its regulations. Results are kept between 0 and 10.',
    };
  },
});

const needed = calcTool({
  fields: [
    { key: 'cur', label: 'Your average so far (%)', type: 'number', default: 72, min: 0, max: 100 },
    { key: 'w', label: 'Weight of the final exam', type: 'range', default: 40, min: 1, max: 100, unit: '%' },
    { key: 't', label: 'Overall grade you want (%)', type: 'number', default: 80, min: 0, max: 100 },
    { key: 'max', label: 'Final exam is out of', type: 'number', default: 100, min: 1 },
  ],
  compute: (v) => {
    if (![v.cur, v.t, v.max].every(ok) || v.cur < 0 || v.cur > 100 || v.t < 0 || v.t > 100 || v.max <= 0) return { error: 'Enter percentages from 0 to 100 and a maximum mark above 0.' };
    const w = v.w / 100, base = v.cur * (1 - w), need = (v.t - base) / w;
    const say = (n: number) => (n > 100 + 1e-9 ? 'Not possible' : n <= 0 ? 'Already secured' : p2(n));
    const rows = [40, 50, 60, 70, 75, 80, 85, 90, 95].map((t) => { const n = (t - base) / w; return [`${t}%`, say(n), n > 100 + 1e-9 || n <= 0 ? '—' : `${fmt((n * v.max) / 100, 1)} / ${fmt(v.max)}`]; });
    return {
      results: [{ label: 'You need in the final', value: say(need), big: true, hint: need > 100 + 1e-9 ? `Would need ${p2(need)}` : undefined },
        { label: 'In marks', value: need > 100 + 1e-9 ? '—' : `${fmt((Math.max(0, need) * v.max) / 100, 1)} / ${fmt(v.max)}` },
        { label: 'Highest possible overall', value: p2(base + 100 * w) }, { label: 'If you score 0', value: p2(base) }],
      table: { headers: ['Overall goal', 'Final exam score', 'Marks'], rows, title: 'Other goals', csvName: 'marks-needed.csv' },
      note: `Needed = (goal − average × ${fmt(100 - v.w)}%) ÷ ${v.w}%. "Average so far" means the average of everything except the final.`,
    };
  },
});

const rankPct = calcTool({
  fields: [
    { key: 'mode', label: 'I want to find', type: 'segmented', options: [{ value: 'p', label: 'Percentile' }, { value: 'r', label: 'Rank' }], default: 'p' },
    { key: 'n', label: 'Total candidates', type: 'number', default: 100000, min: 1, step: 1 },
    { key: 'r', label: 'Your rank', type: 'number', default: 1500, min: 1, step: 1, showIf: (v) => v.mode === 'p' },
    { key: 'p', label: 'Your percentile', type: 'number', default: 98.5, min: 0, max: 100, step: 0.0000001, showIf: (v) => v.mode === 'r' },
  ],
  compute: (v) => {
    if (!isInt(v.n) || v.n < 1) return { error: 'Enter the total number of candidates as a whole number.' };
    if (v.mode === 'p') {
      if (!isInt(v.r) || v.r < 1 || v.r > v.n) return { error: `Enter a rank between 1 and ${fmt(v.n)}.` };
      const a = ((v.n - v.r + 1) / v.n) * 100, b = ((v.n - v.r) / v.n) * 100;
      return { results: [{ label: 'Percentile', value: fmt(a, 7), big: true, hint: 'JEE / NTA style: at or below you' }, { label: 'Strictly below you', value: fmt(b, 7), hint: 'CAT style definition' }, { label: 'You are in the top', value: p2((v.r / v.n) * 100) }, { label: 'Candidates behind you', value: fmt(v.n - v.r) }],
        note: 'NTA style percentile = candidates with a score equal to or below yours ÷ total × 100. The second value counts only candidates below you. Both assume no ties.' };
    }
    if (!ok(v.p) || v.p < 0 || v.p > 100) return { error: 'Enter a percentile from 0 to 100.' };
    const rank = (p: number) => Math.min(v.n, Math.max(1, Math.round(((100 - p) * v.n) / 100) + 1));
    return { results: [{ label: 'Estimated rank', value: fmt(rank(v.p)), big: true }, { label: 'Candidates ahead', value: fmt(rank(v.p) - 1) }],
      table: { headers: ['Percentile', 'Estimated rank'], rows: [99.9, 99.5, 99, 98, 97, 95, 90, 85, 80, 70, 50].map((p) => [p, fmt(rank(p))]), title: `With ${fmt(v.n)} candidates`, csvName: 'percentile-rank.csv' },
      note: 'Rank ≈ (100 − percentile) ÷ 100 × candidates + 1. Real ranks shift with ties, several shifts and category lists.' };
  },
});

const curve = calcTool({
  fields: [
    { key: 's', label: 'Scores (one per line, name optional)', type: 'textarea', rows: 9, default: 'Asha, 62\nBen, 48\nChen, 71\nDiya, 55\nEthan, 39\nFatima, 80\nGaurav, 66\nHana, 58' },
    { key: 'max', label: 'Maximum score', type: 'number', default: 100, min: 1 },
    { key: 'm', label: 'Method', type: 'select', default: 'top', options: [{ value: 'top', label: 'Add points so the best score is the maximum' }, { value: 'flat', label: 'Add the same points to everyone' }, { value: 'scale', label: 'Scale so the best score is the maximum' }, { value: 'sqrt', label: 'Square root curve' }, { value: 'linear', label: 'Set a new average and top score' }, { value: 'bell', label: 'Bell curve (average and spread)' }] },
    { key: 'add', label: 'Points to add', type: 'number', default: 5, showIf: (v) => v.m === 'flat' },
    { key: 'mean', label: 'New average', type: 'number', default: 70, showIf: (v) => v.m === 'linear' || v.m === 'bell' },
    { key: 'hi', label: 'New top score', type: 'number', default: 95, showIf: (v) => v.m === 'linear' },
    { key: 'sd', label: 'New standard deviation', type: 'number', default: 10, min: 0, showIf: (v) => v.m === 'bell' },
    { key: 'low', label: 'Never lower a score', type: 'checkbox', default: true },
  ],
  compute: (v) => {
    if (!ok(v.max) || v.max <= 0) return { error: 'Enter a maximum score above 0.' };
    const list: { n: string; x: number }[] = [];
    for (const [i, l] of String(v.s).split('\n').entries()) {
      if (!l.trim()) continue;
      const m = /^(.*?)[\s,;\t:]*(-?\d+(?:\.\d+)?)\s*$/.exec(l.trim());
      if (!m) return { error: `Line ${i + 1} has no score at the end.` };
      const x = Number(m[2]);
      if (x < 0 || x > v.max) return { error: `Line ${i + 1}: the score must be between 0 and ${v.max}.` };
      list.push({ n: m[1].trim() || `Student ${list.length + 1}`, x });
    }
    if (!list.length) return { error: 'Enter at least one score.' };
    const xs = list.map((a) => a.x), mean = xs.reduce((a, b) => a + b, 0) / xs.length, top = Math.max(...xs);
    const sd = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / xs.length);
    let f: (x: number) => number;
    if (v.m === 'flat') { if (!ok(v.add)) return { error: 'Enter the points to add.' }; f = (x) => x + v.add; }
    else if (v.m === 'top') f = (x) => x + v.max - top;
    else if (v.m === 'scale') { if (top <= 0) return { error: 'The best score is 0, so scores cannot be scaled.' }; f = (x) => (x / top) * v.max; }
    else if (v.m === 'sqrt') f = (x) => Math.sqrt(x / v.max) * v.max;
    else {
      if (!ok(v.mean)) return { error: 'Enter the new average.' };
      if (sd === 0) return { error: 'All scores are the same, so this method cannot spread them.' };
      if (v.m === 'linear') { if (!ok(v.hi) || v.hi <= v.mean) return { error: 'The new top score must be above the new average.' }; f = (x) => v.mean + ((v.hi - v.mean) / (top - mean)) * (x - mean); }
      else { if (!ok(v.sd) || v.sd < 0) return { error: 'Enter a spread of 0 or more.' }; f = (x) => v.mean + ((x - mean) / sd) * v.sd; }
    }
    const res = list.map((a) => { let y = Math.min(v.max, Math.max(0, f(a.x))); if (v.low) y = Math.max(y, a.x); return { ...a, y }; });
    const m2 = res.reduce((a, b) => a + b.y, 0) / res.length;
    return {
      results: [{ label: 'New average', value: fmt(m2, 1), big: true, hint: `Was ${fmt(mean, 1)}` }, { label: 'Top score', value: `${fmt(top, 1)} → ${fmt(Math.max(...res.map((r) => r.y)), 1)}` }, { label: 'Lowest', value: `${fmt(Math.min(...xs), 1)} → ${fmt(Math.min(...res.map((r) => r.y)), 1)}` }, { label: 'Spread before (SD)', value: fmt(sd, 1) }],
      table: { headers: ['Student', 'Original', 'Curved', 'Change'], rows: res.map((r) => [r.n, r.x, Math.round(r.y * 10) / 10, Math.round((r.y - r.x) * 10) / 10]), title: 'Curved scores', csvName: 'curved-scores.csv' },
      note: `Results are kept between 0 and ${fmt(v.max)}. Scores already near the limit may move less.`,
    };
  },
});

export default {
  'attendance-calculator': attendance, 'marks-percentage-calculator': marks, 'sgpa-calculator': sgpa, 'cgpa-to-gpa-4': gpa4, 'percentage-to-cgpa': pctCgpa,
  'marks-needed-calculator': needed, 'rank-percentile-calculator': rankPct, 'grade-curve-calculator': curve,
} as Record<string, ToolMount>;
