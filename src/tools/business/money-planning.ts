/** Planning tools: estimate vs actual, SWOT, OKRs, Gantt, org chart, kanban, decision matrix, Eisenhower matrix. */
import type { ToolMount } from '../types';
import { h, stack, panel, notice, statGrid, setChildren, input, numberInput, textarea, field, persisted, button, copyButton, downloadButton, debounce, fmt, pct, pickFiles, readText, toast, select, clamp } from '../../lib/ui';
import { currencyField, cur, dataTable, xyChart, injectStyle, todayISO, parseISODate, isoDate } from '../utilities/_kit';
import { daysBetween } from '../utilities/_time';
import { rowsEditor, type Row } from '../utilities/_rows';
import { rowTool, num, bad, svg, svgButtons, wrapText } from '../utilities/_money-ui';

injectStyle(
  'money-planning',
  `
.mp-scroll{overflow:auto;border:1px solid var(--border);border-radius:var(--radius);background:#fff}
.mp-board{display:flex;gap:12px;overflow-x:auto;align-items:flex-start;padding-bottom:8px}
.mp-col{flex:0 0 270px;background:var(--surface-2);border:1px solid var(--border);border-radius:var(--radius);padding:10px;display:flex;flex-direction:column;gap:8px}
.mp-col.over{border-color:var(--accent);background:var(--accent-soft)}
.mp-card{background:var(--surface);border:1px solid var(--border);border-left:4px solid var(--mpc,var(--accent));border-radius:10px;padding:9px 10px;display:flex;flex-direction:column;gap:6px;cursor:grab;box-shadow:var(--shadow-sm);overflow-wrap:anywhere;white-space:pre-wrap}
.mp-card.drag{opacity:.45}
.mp-quad{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.mp-q{border:1px solid var(--border);border-top:5px solid var(--mpc);border-radius:var(--radius);background:var(--surface-2);padding:12px;min-height:180px;display:flex;flex-direction:column;gap:7px}
.mp-q.over{background:var(--accent-soft)}
.mp-task{display:flex;gap:8px;align-items:center;background:var(--surface);border:1px solid var(--border);border-radius:9px;padding:6px 8px;cursor:grab;overflow-wrap:anywhere}
.mp-task.done span{text-decoration:line-through;color:var(--text-3)}
.mp-task>span{flex:1;min-width:0}
.mp-mini{height:28px;padding:0 6px;border:1px solid var(--border);border-radius:7px;background:var(--surface);color:var(--text);font:inherit;font-size:.78rem;max-width:118px}
.mp-bar{height:9px;border-radius:99px;background:var(--surface-3);overflow:hidden}
.mp-bar i{display:block;height:100%;background:var(--accent)}
@media (max-width:640px){.mp-quad{grid-template-columns:1fr}}
`,
);
const FONT = 'Helvetica, Arial, sans-serif';
const COLORS = ['#6d5efc', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#8b5cf6', '#64748b'];
const slugify = (s: string, d: string) => s.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 50) || d;
const localHint = () => h('p', { class: 'tk-hint', style: 'margin:0' }, 'Saved automatically in this browser only. Export a copy to keep it safe.');
const uid = () => `${Date.now().toString(36)}${crypto.getRandomValues(new Uint32Array(1))[0].toString(36)}`;

// ---------------------------------------------------------------------------
const estimate = rowTool({
  rowsTitle: 'Estimate and actual',
  addLabel: 'Add line',
  store: 'money-estimate',
  fields: [
    { key: 'unit', label: 'Compare', type: 'segmented', options: [{ value: 'money', label: 'Money' }, { value: 'hours', label: 'Hours' }], default: 'money' },
    { ...currencyField('INR'), showIf: (v: Record<string, any>) => v.unit === 'money' } as ReturnType<typeof currencyField>,
    { key: 'kind', label: 'Lines are', type: 'segmented', options: [{ value: 'cost', label: 'Costs' }, { value: 'income', label: 'Income' }], default: 'cost' },
    { key: 'tol', label: 'Alert above', type: 'range', min: 0, max: 50, default: 10, unit: '%' },
  ],
  cols: [
    { key: 'name', label: 'Item', type: 'text' },
    { key: 'est', label: 'Estimate', type: 'number' },
    { key: 'act', label: 'Actual', type: 'number' },
  ],
  initial: [
    { name: 'Design', est: 40000, act: 46000 },
    { name: 'Development', est: 150000, act: 171000 },
    { name: 'Content', est: 25000, act: 21000 },
    { name: 'Testing', est: 30000, act: 30500 },
  ],
  blank: () => ({ name: '', est: NaN, act: NaN }),
  compute: (rows, v) => {
    const f = (n: number) => (v.unit === 'money' ? cur(n, v.currency, 0) : `${fmt(n, 1)} h`);
    const list = rows.map((r, i) => ({ name: String(r.name || `Item ${i + 1}`), e: num(r.est), a: num(r.act) })).filter((r) => r.e || r.a);
    if (!list.length) return bad('Add at least one line with an estimate or an actual value.');
    const E = list.reduce((a, r) => a + r.e, 0);
    const A = list.reduce((a, r) => a + r.a, 0);
    const good = (d: number) => (v.kind === 'cost' ? d <= 0 : d >= 0);
    const p = (e: number, d: number) => (e ? `${d > 0 ? '+' : ''}${fmt((d / e) * 100, 1)}%` : 'New');
    const state = (r: { e: number; a: number }) => {
      const d = r.a - r.e;
      return good(d) ? 'On track' : r.e && Math.abs(d / r.e) * 100 <= v.tol ? 'Watch' : 'Off plan';
    };
    const worst = [...list].sort((a, b) => (v.kind === 'cost' ? b.a - b.e - (a.a - a.e) : a.a - a.e - (b.a - b.e)))[0];
    const d = A - E;
    return {
      results: [
        { label: 'Total difference', value: `${d > 0 ? '+' : ''}${f(d)}`, big: true, hint: `${p(E, d)}, ${d === 0 ? 'exactly as planned' : good(d) ? 'better than planned' : 'worse than planned'}` },
        { label: 'Estimated', value: f(E) },
        { label: 'Actual', value: f(A) },
        { label: 'Lines off plan', value: `${list.filter((r) => state(r) === 'Off plan').length} of ${list.length}` },
        ...(good(worst.a - worst.e) ? [] : [{ label: 'Biggest problem', value: worst.name, hint: f(worst.a - worst.e) }]),
      ],
      elements: [
        xyChart({ labels: list.map((r) => r.name.slice(0, 14)), series: [{ name: 'Estimate', values: list.map((r) => r.e) }, { name: 'Actual', values: list.map((r) => r.a) }] }),
        dataTable(['Item', 'Estimate', 'Actual', 'Difference', 'Difference %', 'Status'], list.map((r) => [r.name, f(r.e), f(r.a), f(r.a - r.e), p(r.e, r.a - r.e), state(r)]), { title: 'Report', csvName: 'estimate-vs-actual.csv', foot: ['Total', f(E), f(A), f(d), p(E, d), ''] }),
      ],
    };
  },
});

// ---------------------------------------------------------------------------
const SW = [
  { k: 's', t: 'Strengths', hint: 'What do you do well?', c: '#15803d', bg: '#e9f7ee' },
  { k: 'w', t: 'Weaknesses', hint: 'What holds you back?', c: '#b42318', bg: '#fdeceb' },
  { k: 'o', t: 'Opportunities', hint: 'What could you use?', c: '#1d4ed8', bg: '#e8effe' },
  { k: 't', t: 'Threats', hint: 'What could hurt you?', c: '#b45309', bg: '#fff3df' },
] as const;
const SWOT0: Record<string, string> = {
  title: 'Neighbourhood bakery',
  s: 'Loyal regular customers\nFresh bread every morning\nSkilled head baker',
  w: 'No online ordering\nSmall kitchen\nDepends on one supplier',
  o: 'Office breakfast orders\nFestival gift boxes\nDelivery apps',
  t: 'New supermarket nearby\nRising flour prices\nHigher rent next year',
};
const swot: ToolMount = (root) => {
  const store = persisted<Record<string, string>>('money-swot', SWOT0);
  const st: Record<string, string> = { ...SWOT0, ...(store.get() ?? {}) };
  const holder = h('div', { class: 'mp-scroll' });
  let el: SVGElement | null = null;
  const lines = (k: string) => String(st[k] ?? '').split('\n').map((x) => x.replace(/^\s*[-•*]\s*/, '').trim()).filter(Boolean);
  const draw = debounce(() => {
    store.set(st);
    const W = 1000;
    const cw = 484;
    const cells = SW.map((q) => lines(q.k).map((t) => wrapText(t, cw - 56, `16px ${FONT}`)));
    const hgt = cells.map((c) => 66 + c.reduce((a, l) => a + l.length * 22 + 8, 0) + 14);
    const r1 = Math.max(200, hgt[0], hgt[1]);
    const r2 = Math.max(200, hgt[2], hgt[3]);
    const head = 66;
    const H = head + r1 + r2 + 12 + 12;
    el = svg('svg', { viewBox: `0 0 ${W} ${H}`, width: '100%', style: 'display:block;min-width:560px', role: 'img', 'aria-label': 'SWOT analysis', 'font-family': FONT });
    el.append(svg('rect', { width: W, height: H, fill: '#ffffff' }), svg('text', { x: W / 2, y: 42, 'text-anchor': 'middle', 'font-size': 26, 'font-weight': 700, fill: '#15151c' }, st.title ? `${st.title.slice(0, 60)}: SWOT analysis` : 'SWOT analysis'));
    SW.forEach((q, i) => {
      const x = i % 2 ? 508 : 8;
      const y = i < 2 ? head : head + r1 + 12;
      const hh = i < 2 ? r1 : r2;
      el!.append(svg('rect', { x, y, width: cw, height: hh, rx: 14, fill: q.bg }), svg('rect', { x, y, width: 8, height: hh, rx: 4, fill: q.c }), svg('text', { x: x + 24, y: y + 38, 'font-size': 21, 'font-weight': 700, fill: q.c }, q.t));
      let ty = y + 70;
      for (const l of cells[i]) {
        el!.append(svg('circle', { cx: x + 30, cy: ty - 5, r: 3, fill: q.c }));
        for (const s of l) {
          el!.append(svg('text', { x: x + 42, y: ty, 'font-size': 16, fill: '#262633' }, s));
          ty += 22;
        }
        ty += 8;
      }
    });
    setChildren(holder, el);
  }, 100);
  const areas: Record<string, HTMLTextAreaElement> = {};
  const title = input({ value: st.title, onInput: (v) => { st.title = v; draw(); } });
  for (const q of SW) areas[q.k] = textarea({ rows: 5, value: st[q.k], placeholder: 'One point per line', onInput: (v) => { st[q.k] = v; draw(); } });
  const fill = (d: Record<string, string>) => {
    Object.assign(st, d);
    title.value = st.title;
    for (const q of SW) areas[q.k].value = st[q.k];
    draw();
  };
  const md = () => `# ${st.title || 'SWOT analysis'}\n\n${SW.map((q) => `## ${q.t}\n${lines(q.k).map((x) => `- ${x}`).join('\n') || '-'}`).join('\n\n')}\n`;
  root.append(
    stack(
      panel(
        { title: 'Your points', actions: [button('Example', { size: 'sm', variant: 'ghost', onClick: () => fill(SWOT0) }), button('Clear', { size: 'sm', variant: 'ghost', icon: 'trash', onClick: () => fill({ title: '', s: '', w: '', o: '', t: '' }) })] },
        h('div', { class: 'tk-col' }, field('Company, product or person', title), h('div', { class: 'tk-grid-2' }, SW.map((q) => field(q.t, areas[q.k], q.hint)))),
      ),
      panel({ title: 'SWOT chart', actions: [...svgButtons(() => el, 'swot-analysis'), copyButton(md, 'Copy text')] }, holder),
      localHint(),
    ),
  );
  draw();
};

// ---------------------------------------------------------------------------
interface KR { name: string; start: number; now: number; goal: number }
interface Obj { name: string; owner: string; krs: KR[] }
const krScore = (k: KR) => {
  const [a, n, g] = [num(k.start), num(k.now), num(k.goal)];
  return g === a ? (n >= g ? 1 : 0) : clamp((n - a) / (g - a), 0, 1);
};
const okr: ToolMount = (root) => {
  const demo = (): Obj[] => [
    { name: 'Make customers love our support', owner: 'Support', krs: [{ name: 'First reply time (hours)', start: 12, now: 5, goal: 2 }, { name: 'Satisfaction score (%)', start: 78, now: 86, goal: 92 }] },
    { name: 'Grow the online store', owner: 'Marketing', krs: [{ name: 'Orders per month', start: 400, now: 520, goal: 800 }, { name: 'Newsletter subscribers', start: 1500, now: 2600, goal: 3000 }] },
  ];
  const q = `Q${Math.floor(new Date().getMonth() / 3) + 1} ${new Date().getFullYear()}`;
  const store = persisted<{ period: string; list: Obj[] }>('money-okr', { period: q, list: demo() });
  const sv = store.get();
  let list: Obj[] = (Array.isArray(sv?.list) ? sv.list : demo()).map((o) => ({ name: String(o?.name ?? ''), owner: String(o?.owner ?? ''), krs: (Array.isArray(o?.krs) ? o.krs : []).map((k) => ({ name: String(k?.name ?? ''), start: num(k?.start), now: num(k?.now), goal: num(k?.goal) })) }));
  const period = input({ value: sv?.period ?? q, onInput: () => summary() });
  const stats = statGrid();
  const box = h('div', { class: 'tk-col' });
  const score = (o: Obj) => (o.krs.length ? o.krs.reduce((a, k) => a + krScore(k), 0) / o.krs.length : 0);
  const word = (s: number) => (s >= 0.7 ? 'On track' : s >= 0.4 ? 'At risk' : 'Behind');
  const updaters: (() => void)[] = [];
  function summary() {
    store.set({ period: period.value, list });
    const all = list.length ? list.reduce((a, o) => a + score(o), 0) / list.length : 0;
    stats.update([
      { label: 'Overall progress', value: pct(all * 100, 0), big: true, hint: word(all) },
      { label: 'Objectives', value: list.length },
      { label: 'Key results', value: list.reduce((a, o) => a + o.krs.length, 0) },
      { label: 'Finished key results', value: list.reduce((a, o) => a + o.krs.filter((k) => krScore(k) >= 1).length, 0) },
    ]);
    updaters.forEach((f) => f());
  }
  const bar = (get: () => number) => {
    const i = h('i');
    const t = h('span', { class: 'tk-hint', style: 'min-width:42px;text-align:right' });
    updaters.push(() => {
      const p = get();
      i.style.width = `${p * 100}%`;
      t.textContent = pct(p * 100, 0);
    });
    return h('div', { style: 'display:flex;gap:8px;align-items:center' }, h('div', { class: 'mp-bar', style: 'flex:1' }, i), t);
  };
  function render() {
    updaters.length = 0;
    setChildren(
      box,
      list.map((o, oi) =>
        panel(
          { title: `Objective ${oi + 1}`, actions: [button('', { size: 'sm', variant: 'ghost', icon: 'trash', title: 'Delete objective', onClick: () => { list.splice(oi, 1); render(); } })] },
          h(
            'div',
            { class: 'tk-col' },
            h('div', { class: 'tk-options' }, field('Objective', input({ value: o.name, onInput: (v) => { o.name = v; summary(); } }), undefined, 'w-lg'), field('Owner', input({ value: o.owner, onInput: (v) => { o.owner = v; summary(); } }))),
            bar(() => score(o)),
            rowsEditor(
              [
                { key: 'name', label: 'Key result', type: 'text' },
                { key: 'start', label: 'Start', type: 'number' },
                { key: 'now', label: 'Now', type: 'number' },
                { key: 'goal', label: 'Goal', type: 'number' },
                { key: 'p', label: 'Done', type: 'computed', compute: (r) => pct(krScore(r as KR) * 100, 0) },
              ],
              o.krs,
              { onChange: (rows) => { o.krs = rows.map((r) => ({ name: String(r.name ?? ''), start: num(r.start), now: num(r.now), goal: num(r.goal) })); summary(); }, blank: () => ({ name: '', start: 0, now: 0, goal: 100 }), addLabel: 'Add key result', min: 0 },
            ).el,
          ),
        ),
      ),
      list.length ? null : notice('No objectives yet. Add your first one.', 'info'),
    );
    summary();
  }
  const md = () => `# OKRs ${period.value}\n\n${list.map((o, i) => `## ${i + 1}. ${o.name || 'Objective'}${o.owner ? ` (${o.owner})` : ''}: ${pct(score(o) * 100, 0)}\n${o.krs.map((k) => `- ${k.name || 'Key result'}: ${fmt(k.now)} (from ${fmt(k.start)} to ${fmt(k.goal)}), ${pct(krScore(k) * 100, 0)}`).join('\n')}`).join('\n\n')}\n`;
  const esc = (x: string | number) => `"${String(x).replace(/"/g, '""')}"`;
  const csv = () => ['Objective,Owner,Key result,Start,Now,Goal,Progress %', ...list.flatMap((o) => o.krs.map((k) => [o.name, o.owner, k.name, k.start, k.now, k.goal, fmt(krScore(k) * 100, 0)].map(esc).join(',')))].join('\n');
  root.append(
    stack(
      panel(
        { title: 'Plan', actions: [copyButton(md, 'Copy text'), downloadButton('CSV', csv, 'okrs.csv', 'text/csv'), downloadButton('Markdown', md, 'okrs.md', 'text/markdown')] },
        h('div', { class: 'tk-col' }, h('div', { class: 'tk-options' }, field('Period', period)), stats),
      ),
      box,
      h('div', { class: 'tk-row' }, button('Add objective', { variant: 'primary', icon: 'plus', onClick: () => { list.push({ name: '', owner: '', krs: [{ name: '', start: 0, now: 0, goal: 100 }] }); render(); } }), button('Load example', { variant: 'ghost', onClick: () => { list = demo(); render(); } })),
      localHint(),
    ),
  );
  render();
};

// ---------------------------------------------------------------------------
const gantt: ToolMount = (root) => {
  const demo = (): Row[] => [
    { name: 'Research', from: todayISO(), to: todayISO(6), done: 100, group: 'Plan' },
    { name: 'Wireframes', from: todayISO(5), to: todayISO(12), done: 60, group: 'Design' },
    { name: 'Visual design', from: todayISO(11), to: todayISO(22), done: 20, group: 'Design' },
    { name: 'Development', from: todayISO(18), to: todayISO(44), done: 0, group: 'Build' },
    { name: 'Testing', from: todayISO(40), to: todayISO(52), done: 0, group: 'Build' },
    { name: 'Launch', from: todayISO(54), to: todayISO(54), done: 0, group: 'Launch' },
  ];
  const store = persisted<{ title: string; rows: Row[]; scale: string }>('money-gantt', { title: 'Website project', rows: demo(), scale: 'auto' });
  const sv = store.get();
  const title = input({ value: sv?.title ?? 'Website project', onInput: () => draw() });
  const scale = select([{ value: 'auto', label: 'Automatic' }, { value: 'day', label: 'Days' }, { value: 'week', label: 'Weeks' }, { value: 'month', label: 'Months' }], { value: sv?.scale ?? 'auto', onChange: () => draw() });
  const holder = h('div', { class: 'mp-scroll' });
  const info = h('div', { class: 'tk-hint' });
  let el: SVGElement | null = null;
  const draw = debounce(() => {
    store.set({ title: title.value, rows: ed.rows, scale: scale.value });
    const list = ed.rows.map((r, i) => ({ name: String(r.name || `Task ${i + 1}`), a: parseISODate(r.from), b: parseISODate(r.to), done: clamp(num(r.done), 0, 100), group: String(r.group ?? '').trim() }));
    const wrong = list.find((t) => !t.a || !t.b || daysBetween(t.a, t.b) < 0);
    el = null;
    if (wrong) return setChildren(holder, notice(`“${wrong.name}”: pick a start date and an end date that is not earlier.`, 'warn'));
    const tasks = list as { name: string; a: Date; b: Date; done: number; group: string }[];
    const min = tasks.reduce((m, t) => (t.a < m ? t.a : m), tasks[0].a);
    const max = tasks.reduce((m, t) => (t.b > m ? t.b : m), tasks[0].b);
    const total = daysBetween(min, max) + 1;
    if (total > 7400) return setChildren(holder, notice('The plan covers more than 20 years. Check the dates.', 'warn'));
    const mode = scale.value === 'auto' ? (total <= 45 ? 'day' : total <= 200 ? 'week' : 'month') : scale.value;
    const dw = Math.min(mode === 'day' ? 26 : mode === 'week' ? 9 : 3, 14000 / total);
    const L = 210;
    const RH = 36;
    const top = 92;
    const W = Math.max(720, L + total * dw + 24);
    const H = top + tasks.length * RH + 20;
    const X = (d: Date) => L + daysBetween(min, d) * dw;
    const groups = [...new Set(tasks.map((t) => t.group))];
    el = svg('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, style: 'display:block', role: 'img', 'aria-label': 'Gantt chart', 'font-family': FONT });
    el.append(svg('rect', { width: W, height: H, fill: '#ffffff' }), svg('text', { x: 16, y: 32, 'font-size': 20, 'font-weight': 700, fill: '#15151c' }, title.value.slice(0, 80) || 'Project plan'));
    const end = new Date(max.getFullYear(), max.getMonth(), max.getDate() + 1);
    let lastLabel = -99;
    for (let i = 0; i < total; i++) {
      const d = new Date(min.getFullYear(), min.getMonth(), min.getDate() + i);
      const x = L + i * dw;
      const we = d.getDay() === 0 || d.getDay() === 6;
      if (mode === 'day' && we) el.append(svg('rect', { x, y: 62, width: dw, height: H - 82, fill: '#f3f3f7' }));
      if ((i === 0 || d.getDate() === 1) && x - lastLabel > 62) {
        el.append(svg('text', { x: x + 4, y: 58, 'font-size': 12, 'font-weight': 700, fill: '#4b4b58' }, d.toLocaleDateString('en-US', { month: 'short', year: total > 300 || d.getMonth() === 0 || i === 0 ? 'numeric' : undefined })));
        lastLabel = x;
      }
      const tick = mode === 'day' || (mode === 'week' && d.getDay() === 1) || (mode === 'month' && d.getDate() === 1);
      if (tick) {
        el.append(svg('line', { x1: x, x2: x, y1: 66, y2: H - 20, stroke: '#e3e3ea' }));
        if (mode !== 'month') el.append(svg('text', { x: mode === 'day' ? x + dw / 2 : x + 3, y: 80, 'text-anchor': mode === 'day' ? 'middle' : 'start', 'font-size': 10.5, fill: '#80808d' }, String(d.getDate())));
      }
    }
    tasks.forEach((t, i) => {
      const y = top + i * RH;
      const c = COLORS[Math.max(0, groups.indexOf(t.group)) % COLORS.length];
      const days = daysBetween(t.a, t.b) + 1;
      const w = days * dw;
      el!.append(svg('line', { x1: 0, x2: W, y1: y + RH, y2: y + RH, stroke: '#eeeef3' }), svg('text', { x: 16, y: y + 22, 'font-size': 13, fill: '#262633' }, wrapText(t.name, L - 28, `13px ${FONT}`, 1)[0] ?? ''));
      const g = svg('g', {}, svg('title', {}, `${t.name}: ${isoDate(t.a)} to ${isoDate(t.b)}, ${days} days, ${t.done}% done`));
      if (days === 1) {
        const cx = X(t.a) + dw / 2;
        g.append(svg('path', { d: `M${cx},${y + 7} l11,11 l-11,11 l-11,-11 Z`, fill: c }));
      } else {
        g.append(svg('rect', { x: X(t.a), y: y + 7, width: w, height: 22, rx: 6, fill: c, 'fill-opacity': 0.28 }));
        if (t.done > 0) g.append(svg('rect', { x: X(t.a), y: y + 7, width: (w * t.done) / 100, height: 22, rx: 6, fill: c }));
        if (w > 46) g.append(svg('text', { x: X(t.a) + 8, y: y + 22, 'font-size': 11, 'font-weight': 700, fill: t.done >= 30 ? '#ffffff' : '#262633' }, `${fmt(t.done, 0)}%`));
      }
      el!.append(g);
    });
    const now = parseISODate(todayISO())!;
    if (now >= min && now < end) {
      const x = X(now) + dw / 2;
      el.append(svg('line', { x1: x, x2: x, y1: 64, y2: H - 20, stroke: '#ef4444', 'stroke-width': 2, 'stroke-dasharray': '5 4' }));
    }
    setChildren(holder, el);
    const work = tasks.reduce((a, t) => a + daysBetween(t.a, t.b) + 1, 0);
    info.textContent = `${tasks.length} tasks over ${fmt(total)} days. Overall progress ${pct(tasks.reduce((a, t) => a + t.done * (daysBetween(t.a, t.b) + 1), 0) / work, 0)}. The red line is today; one-day tasks are shown as milestones.`;
  }, 100);
  const ed = rowsEditor(
    [
      { key: 'name', label: 'Task', type: 'text' },
      { key: 'from', label: 'Start', type: 'date', width: 'minmax(0,1.2fr)' },
      { key: 'to', label: 'End', type: 'date', width: 'minmax(0,1.2fr)' },
      { key: 'done', label: 'Done %', type: 'number' },
      { key: 'group', label: 'Phase', type: 'text', width: 'minmax(0,1fr)' },
    ],
    Array.isArray(sv?.rows) && sv.rows.length ? sv.rows : demo(),
    {
      onChange: () => draw(),
      blank: () => {
        const last = parseISODate(ed.rows[ed.rows.length - 1]?.to ?? '') ?? new Date();
        const at = (n: number) => isoDate(new Date(last.getFullYear(), last.getMonth(), last.getDate() + n));
        return { name: '', from: at(1), to: at(7), done: 0, group: ed.rows[ed.rows.length - 1]?.group ?? '' };
      },
      addLabel: 'Add task',
    },
  );
  const csv = () => ['Task,Start,End,Done %,Phase', ...ed.rows.map((r) => [r.name, r.from, r.to, num(r.done), r.group].map((x) => `"${String(x ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
  root.append(
    stack(
      panel({ title: 'Tasks', actions: [button('Sort by start', { size: 'sm', variant: 'ghost', onClick: () => ed.set([...ed.rows].sort((a, b) => String(a.from).localeCompare(String(b.from)))) }), button('Example', { size: 'sm', variant: 'ghost', onClick: () => ed.set(demo()) })] }, h('div', { class: 'tk-col' }, h('div', { class: 'tk-options' }, field('Project name', title), field('Time scale', scale)), ed.el)),
      panel({ title: 'Gantt chart', actions: [...svgButtons(() => el, slugify(title.value, 'gantt-chart')), downloadButton('CSV', csv, 'gantt-tasks.csv', 'text/csv')] }, h('div', { class: 'tk-col' }, holder, info)),
      localHint(),
    ),
  );
  draw();
};

// ---------------------------------------------------------------------------
interface P { name: string; role: string; kids: P[]; x: number; w: number; depth: number }
const ORG0 = `Priya Sharma | Founder & CEO
  Arjun Mehta | Head of Product
    Neha Rao | Designer
    Karan Singh | Engineer
  Sara Khan | Head of Sales
    Vikram Das | Account Manager
    Leela Nair | Support Lead
  Tom Wilson | Finance`;
function parseOrg(text: string): P[] {
  const roots: P[] = [];
  const path: { ind: number; p: P }[] = [];
  for (const raw of text.split('\n')) {
    if (!raw.trim()) continue;
    const line = raw.replace(/\t/g, '  ');
    const ind = line.length - line.trimStart().length;
    const [name, ...rest] = line.trim().replace(/^[-•*]\s+/, '').split('|');
    const p: P = { name: name.trim(), role: rest.join('|').trim(), kids: [], x: 0, w: 0, depth: 0 };
    while (path.length && path[path.length - 1].ind >= ind) path.pop();
    const up = path[path.length - 1]?.p;
    p.depth = up ? up.depth + 1 : 0;
    (up ? up.kids : roots).push(p);
    path.push({ ind, p });
  }
  return roots;
}
const org: ToolMount = (root) => {
  const store = persisted('money-org', { text: ORG0, color: COLORS[0] });
  const sv = store.get();
  let color = COLORS.includes(sv?.color) ? sv.color : COLORS[0];
  const ta = textarea({ rows: 14, mono: true, wrap: false, value: String(sv?.text ?? ORG0), onInput: () => draw() });
  const holder = h('div', { class: 'mp-scroll' });
  const info = h('div', { class: 'tk-hint' });
  let el: SVGElement | null = null;
  const BW = 172;
  const BH = 64;
  const GX = 22;
  const GY = 54;
  ta.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || e.ctrlKey || e.altKey) return;
    const s = ta.value.lastIndexOf('\n', ta.selectionStart - 1) + 1;
    const pos = ta.selectionStart;
    if (e.shiftKey && !ta.value.slice(s).startsWith('  ')) return;
    e.preventDefault();
    ta.value = e.shiftKey ? ta.value.slice(0, s) + ta.value.slice(s + 2) : ta.value.slice(0, s) + '  ' + ta.value.slice(s);
    const np = Math.max(s, pos + (e.shiftKey ? -2 : 2));
    ta.setSelectionRange(np, np);
    draw();
  });
  const draw = debounce(() => {
    store.set({ text: ta.value, color });
    const roots = parseOrg(ta.value);
    el = null;
    if (!roots.length) return setChildren(holder, notice('Write one person per line: Name | Job title. Indent people under their manager.', 'info'));
    let count = 0;
    let deep = 0;
    const place = (p: P, x: number) => {
      count++;
      deep = Math.max(deep, p.depth);
      let cx = x;
      for (const k of p.kids) {
        place(k, cx);
        cx += k.w + GX;
      }
      const kw = p.kids.length ? cx - GX - x : 0;
      p.w = Math.max(BW, kw);
      p.x = p.kids.length ? (p.kids[0].x + p.kids[p.kids.length - 1].x) / 2 : x;
    };
    let x = 24;
    for (const r of roots) {
      place(r, x);
      x += r.w + GX * 2;
    }
    const W = Math.max(500, x - GX * 2 + 24);
    const H = 48 + (deep + 1) * BH + deep * GY;
    if (count > 600) return setChildren(holder, notice('That is a lot of people. Use up to 600 lines.', 'warn'));
    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, style: 'display:block', role: 'img', 'aria-label': 'Organisation chart', 'font-family': FONT });
    s.append(svg('rect', { width: W, height: H, fill: '#ffffff' }));
    const walk = (p: P) => {
      const y = 24 + p.depth * (BH + GY);
      const mid = p.x + BW / 2;
      for (const k of p.kids) {
        const kx = k.x + BW / 2;
        s.append(svg('path', { d: `M${mid},${y + BH} V${y + BH + GY / 2} H${kx} V${y + BH + GY}`, fill: 'none', stroke: '#b4b4c2', 'stroke-width': 1.6 }));
      }
      const top = p.depth === 0;
      s.append(
        svg('rect', { x: p.x, y, width: BW, height: BH, rx: 10, fill: top ? color : '#ffffff', stroke: color, 'stroke-width': top ? 0 : 1.6 }),
        svg('text', { x: mid, y: y + (p.role ? 27 : 37), 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, fill: top ? '#ffffff' : '#15151c' }, wrapText(p.name, BW - 18, `bold 14px ${FONT}`, 1)[0] ?? ''),
      );
      if (p.role) s.append(svg('text', { x: mid, y: y + 46, 'text-anchor': 'middle', 'font-size': 12, fill: top ? '#ffffff' : '#5b5b6a' }, wrapText(p.role, BW - 18, `12px ${FONT}`, 1)[0] ?? ''));
      p.kids.forEach(walk);
    };
    roots.forEach(walk);
    el = s;
    setChildren(holder, s);
    info.textContent = `${count} ${count === 1 ? 'person' : 'people'} on ${deep + 1} level${deep ? 's' : ''}.`;
  }, 120);
  const sw = h('div', { class: 'tk-row', style: 'gap:6px' }, COLORS.map((c) => h('button', { type: 'button', 'aria-label': `Colour ${c}`, title: c, style: `width:28px;height:28px;border-radius:8px;border:1px solid var(--border);cursor:pointer;background:${c}`, onClick: () => { color = c; draw(); } })));
  root.append(
    stack(
      panel({ title: 'People', actions: [button('Example', { size: 'sm', variant: 'ghost', onClick: () => { ta.value = ORG0; draw(); } })] }, h('div', { class: 'tk-col' }, ta, h('div', { class: 'tk-hint' }, 'One person per line as “Name | Job title”. Press Tab to move a line under the person above, Shift+Tab to move it back.'), field('Colour', sw))),
      panel({ title: 'Org chart', actions: svgButtons(() => el, 'org-chart') }, h('div', { class: 'tk-col' }, holder, info)),
      localHint(),
    ),
  );
  draw();
};

// ---------------------------------------------------------------------------
interface Card { id: string; text: string; color: string; due: string }
interface Col { id: string; name: string; cards: Card[] }
const kanban: ToolMount = (root) => {
  const card = (text: string, c = 0, due = ''): Card => ({ id: uid(), text, color: COLORS[c], due });
  const demo = (): Col[] => [
    { id: uid(), name: 'To do', cards: [card('Write the brief', 0, todayISO(3)), card('Collect logo files', 3)] },
    { id: uid(), name: 'Doing', cards: [card('Design the home page', 1, todayISO(5))] },
    { id: uid(), name: 'Done', cards: [card('Kick-off call', 2)] },
  ];
  const clean = (x: unknown): Col[] | null => {
    if (!Array.isArray(x) || !x.length) return null;
    return x.slice(0, 30).map((c: any) => ({ id: uid(), name: String(c?.name ?? 'Column').slice(0, 80), cards: (Array.isArray(c?.cards) ? c.cards : []).slice(0, 2000).map((k: any) => ({ id: uid(), text: String(k?.text ?? '').slice(0, 5000), color: COLORS.includes(k?.color) ? k.color : COLORS[0], due: parseISODate(String(k?.due ?? '')) ? String(k.due) : '' })) }));
  };
  const store = persisted<Col[]>('money-kanban', demo());
  let cols = clean(store.get()) ?? demo();
  let filter = '';
  let drag: string | null = null;
  const board = h('div', { class: 'mp-board' });
  const info = h('div', { class: 'tk-hint' });
  const find = (id: string) => {
    for (const c of cols) {
      const i = c.cards.findIndex((k) => k.id === id);
      if (i >= 0) return { c, i };
    }
    return null;
  };
  function move(id: string, to: Col, near?: string, after = false) {
    const f = find(id);
    if (!f || near === id) return;
    const [k] = f.c.cards.splice(f.i, 1);
    const at = near ? to.cards.findIndex((x) => x.id === near) : -1;
    to.cards.splice(at < 0 ? to.cards.length : at + (after ? 1 : 0), 0, k);
    render();
  }
  function edit(node: HTMLElement, k: Card) {
    const t = textarea({ rows: 3, value: k.text });
    const due = input({ type: 'date', value: k.due });
    let color = k.color;
    const dots = h('div', { class: 'tk-row', style: 'gap:5px' }, COLORS.map((c) => h('button', { type: 'button', 'aria-label': 'Card colour', style: `width:22px;height:22px;border-radius:6px;border:1px solid var(--border);cursor:pointer;background:${c}`, onClick: () => { color = c; box.style.setProperty('--mpc', c); } })));
    const done = () => {
      const text = t.value.trim();
      if (text) Object.assign(k, { text, due: due.value, color });
      render();
    };
    const box = h('div', { class: 'mp-card', style: { '--mpc': k.color, cursor: 'default' } }, t, due, dots, h('div', { class: 'tk-row' }, button('Save', { size: 'sm', variant: 'primary', onClick: done }), button('Delete', { size: 'sm', variant: 'danger', onClick: () => { const f = find(k.id); if (f) f.c.cards.splice(f.i, 1); render(); } })));
    t.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) done();
      if (e.key === 'Escape') render();
    });
    node.replaceWith(box);
    t.focus();
  }
  function render() {
    store.set(cols);
    const today = todayISO();
    const last = cols[cols.length - 1];
    setChildren(
      board,
      cols.map((c, ci) => {
        const list = h(
          'div',
          { class: 'tk-col', style: 'gap:8px;min-height:30px' },
          c.cards.filter((k) => !filter || k.text.toLowerCase().includes(filter)).map((k) => {
            const late = k.due && k.due < today && c !== last;
            const node = h(
              'div',
              { class: 'mp-card', draggable: 'true', style: { '--mpc': k.color } },
              h('div', null, k.text),
              h(
                'div',
                { class: 'tk-row', style: 'gap:4px;justify-content:space-between' },
                h('span', { class: 'tk-hint', style: late ? 'color:var(--danger)' : '' }, k.due ? `${late ? 'Late: ' : ''}${parseISODate(k.due)!.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}` : ''),
                h('span', { class: 'tk-row', style: 'gap:2px' }, button('', { size: 'sm', variant: 'ghost', icon: 'arrow-left', title: 'Move left', disabled: ci === 0, onClick: () => move(k.id, cols[ci - 1]) }), button('', { size: 'sm', variant: 'ghost', icon: 'pen', title: 'Edit card', onClick: () => edit(node, k) }), button('', { size: 'sm', variant: 'ghost', icon: 'arrow-right', title: 'Move right', disabled: ci === cols.length - 1, onClick: () => move(k.id, cols[ci + 1]) })),
              ),
            );
            node.addEventListener('dragstart', (e) => {
              drag = k.id;
              e.dataTransfer?.setData('text/plain', k.text);
              node.classList.add('drag');
            });
            node.addEventListener('dragend', () => {
              drag = null;
              node.classList.remove('drag');
            });
            node.addEventListener('dragover', (e) => drag && e.preventDefault());
            node.addEventListener('drop', (e) => {
              if (!drag) return;
              e.preventDefault();
              e.stopPropagation();
              const r = node.getBoundingClientRect();
              move(drag, c, k.id, e.clientY > r.top + r.height / 2);
            });
            node.addEventListener('dblclick', () => edit(node, k));
            return node;
          }),
        );
        const add = input({ placeholder: 'Add a card, press Enter', attrs: { 'aria-label': `Add a card to ${c.name}` } });
        add.addEventListener('keydown', (e) => {
          if (e.key !== 'Enter' || !add.value.trim()) return;
          c.cards.push(card(add.value.trim()));
          render();
          (board.children[ci]?.querySelector('.mp-add input') as HTMLInputElement | null)?.focus();
        });
        const el = h(
          'div',
          { class: 'mp-col' },
          h('div', { style: 'display:flex;gap:4px;align-items:center' }, input({ value: c.name, attrs: { 'aria-label': 'Column name', style: 'font-weight:700;background:transparent;border-color:transparent' }, onInput: (v) => { c.name = v; store.set(cols); } }), h('span', { class: 'tk-hint' }, String(c.cards.length)), button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Delete column', disabled: cols.length < 2, onClick: () => { if (c.cards.length && !confirm(`Delete “${c.name}” and its ${c.cards.length} cards?`)) return; cols.splice(ci, 1); render(); } })),
          list,
          h('div', { class: 'mp-add' }, add),
        );
        el.addEventListener('dragover', (e) => {
          if (!drag) return;
          e.preventDefault();
          el.classList.add('over');
        });
        el.addEventListener('dragleave', (e) => {
          if (!el.contains(e.relatedTarget as Node)) el.classList.remove('over');
        });
        el.addEventListener('drop', (e) => {
          if (!drag) return;
          e.preventDefault();
          move(drag, c);
        });
        return el;
      }),
    );
    const n = cols.reduce((a, c) => a + c.cards.length, 0);
    info.textContent = `${n} cards. ${n ? pct((last.cards.length / n) * 100, 0) : '0%'} are in “${last.name}”. Drag cards, or use the arrows.`;
  }
  root.append(
    stack(
      panel(
        {
          title: 'Board',
          actions: [
            button('Add column', { size: 'sm', icon: 'plus', onClick: () => { if (cols.length >= 30) return toast('Up to 30 columns', 'error'); cols.push({ id: uid(), name: 'New column', cards: [] }); render(); } }),
            downloadButton('Backup', () => JSON.stringify(cols.map((c) => ({ name: c.name, cards: c.cards.map(({ text, color, due }) => ({ text, color, due })) })), null, 2), 'kanban-board.json', 'application/json'),
            button('Restore', {
              size: 'sm',
              variant: 'ghost',
              icon: 'upload',
              onClick: async () => {
                const [f] = await pickFiles('.json,application/json');
                if (!f) return;
                try {
                  const c = clean(JSON.parse(await readText(f)));
                  if (!c) throw new Error('empty');
                  cols = c;
                  render();
                  toast('Board restored');
                } catch {
                  toast('This file is not a board backup', 'error');
                }
              },
            }),
            button('Clear', { size: 'sm', variant: 'ghost', icon: 'trash', onClick: () => { if (!confirm('Remove all cards from the board?')) return; cols.forEach((c) => (c.cards = [])); render(); } }),
          ],
        },
        h('div', { class: 'tk-col' }, input({ placeholder: 'Filter cards', onInput: (v) => { filter = v.trim().toLowerCase(); render(); } }), board, info),
      ),
      localHint(),
    ),
  );
  render();
};

// ---------------------------------------------------------------------------
interface DM { crit: { name: string; w: number }[]; opts: { name: string; s: number[] }[] }
const decision: ToolMount = (root) => {
  const demo = (): DM => ({ crit: [{ name: 'Price', w: 5 }, { name: 'Quality', w: 4 }, { name: 'Support', w: 3 }, { name: 'Ease of use', w: 3 }], opts: [{ name: 'Vendor A', s: [8, 6, 7, 9] }, { name: 'Vendor B', s: [6, 9, 8, 7] }, { name: 'Vendor C', s: [9, 5, 5, 6] }] });
  const store = persisted<DM>('money-decision', demo());
  const ok = (m: any): m is DM => Array.isArray(m?.crit) && m.crit.length && Array.isArray(m?.opts) && m.opts.length && m.opts.every((o: any) => Array.isArray(o?.s));
  let m: DM = ok(store.get()) ? store.get() : demo();
  const grid = h('div', { class: 'tk-table-wrap' });
  const out = h('div', { class: 'tk-col' });
  const calc = () => {
    const tw = m.crit.reduce((a, c) => a + Math.max(0, num(c.w)), 0);
    return m.opts.map((o, i) => {
      const t = m.crit.reduce((a, c, k) => a + Math.max(0, num(c.w)) * clamp(num(o.s[k]), 0, 10), 0);
      return { name: o.name || `Option ${i + 1}`, t, p: tw ? t / (tw * 10) : 0, i };
    });
  };
  function result() {
    store.set(m);
    const r = calc().sort((a, b) => b.t - a.t);
    if (!m.crit.some((c) => num(c.w) > 0)) return setChildren(out, notice('Give at least one criterion a weight above zero.', 'warn'));
    const tie = r.length > 1 && Math.abs(r[0].t - r[1].t) < 1e-9;
    // How often does the winner stay first when one criterion is ignored?
    const fragile = tie ? [] : m.crit.filter((_, k) => { const s = m.opts.map((o, i) => ({ i, t: m.crit.reduce((a, c, j) => (j === k ? a : a + Math.max(0, num(c.w)) * clamp(num(o.s[j]), 0, 10)), 0) })).sort((a, b) => b.t - a.t); return s[0].i !== r[0].i; });
    setChildren(
      out,
      statGrid([
        { label: 'Best choice', value: tie ? 'Tie' : r[0].name, big: true, hint: tie ? r.filter((x) => Math.abs(x.t - r[0].t) < 1e-9).map((x) => x.name).join(' and ') : `${fmt(r[0].p * 100, 1)}% of the maximum score` },
        ...(r.length > 1 && !tie ? [{ label: 'Lead over second place', value: `${fmt((r[0].p - r[1].p) * 100, 1)} points`, hint: r[1].name }] : []),
        ...(tie ? [] : [{ label: 'Depends on', value: fragile.length ? fragile.map((c) => c.name || 'a criterion').join(', ') : 'No single criterion', hint: fragile.length ? 'without it another option wins' : 'a solid result' }]),
      ]),
      r.map((x, i) => h('div', null, h('div', { style: 'display:flex;justify-content:space-between;gap:10px;font-size:.9rem;margin-bottom:4px' }, h('strong', null, `${i + 1}. ${x.name}`), h('span', null, `${fmt(x.t, 1)} (${fmt(x.p * 100, 1)}%)`)), h('div', { class: 'mp-bar' }, h('i', { style: `width:${x.p * 100}%` })))),
    );
  }
  function render() {
    const nInput = (v: number, max: number, label: string, set: (n: number) => void) => numberInput({ value: Number.isFinite(v) ? v : '', min: 0, max, step: 1, attrs: { 'aria-label': label, style: 'min-width:70px' }, onInput: (x) => { set(x === '' ? 0 : Number(x)); result(); } });
    const x = (title: string, dis: boolean, fn: () => void) => button('', { size: 'sm', variant: 'ghost', icon: 'x', title, disabled: dis, onClick: () => { fn(); render(); } });
    setChildren(
      grid,
      h(
        'table',
        { class: 'tk-table' },
        h('thead', null, h('tr', null, h('th', null, 'Criterion'), h('th', null, 'Weight'), m.opts.map((o, i) => h('th', null, h('div', { style: 'display:flex;align-items:center;min-width:140px' }, input({ value: o.name, attrs: { 'aria-label': 'Option name' }, onInput: (v) => { o.name = v; result(); } }), x('Remove option', m.opts.length < 2, () => m.opts.splice(i, 1))))), h('th'))),
        h('tbody', null, m.crit.map((c, k) => h('tr', null, h('td', null, input({ value: c.name, attrs: { 'aria-label': 'Criterion name', style: 'min-width:130px' }, onInput: (v) => { c.name = v; result(); } })), h('td', null, nInput(c.w, 10, 'Weight', (n) => (c.w = n))), m.opts.map((o) => h('td', null, nInput(o.s[k], 10, `${o.name}: ${c.name}`, (n) => (o.s[k] = n)))), h('td', null, x('Remove criterion', m.crit.length < 2, () => { m.crit.splice(k, 1); m.opts.forEach((o) => o.s.splice(k, 1)); }))))),
      ),
    );
    result();
  }
  const csv = () => {
    const e = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    return [['Criterion', 'Weight', ...m.opts.map((o) => o.name)], ...m.crit.map((c, k) => [c.name, num(c.w), ...m.opts.map((o) => num(o.s[k]))]), ['Weighted total', '', ...calc().map((r) => r.t)]].map((r) => r.map(e).join(',')).join('\n');
  };
  root.append(
    stack(
      panel(
        { title: 'Score each option from 0 to 10', actions: [button('Example', { size: 'sm', variant: 'ghost', onClick: () => { m = demo(); render(); } }), downloadButton('CSV', csv, 'decision-matrix.csv', 'text/csv')] },
        h('div', { class: 'tk-col' }, grid, h('div', { class: 'tk-row' }, button('Add option', { size: 'sm', icon: 'plus', onClick: () => { m.opts.push({ name: `Option ${m.opts.length + 1}`, s: m.crit.map(() => 5) }); render(); } }), button('Add criterion', { size: 'sm', icon: 'plus', onClick: () => { m.crit.push({ name: '', w: 3 }); m.opts.forEach((o) => o.s.push(5)); render(); } }))),
      ),
      panel('Ranking', out),
      h('p', { class: 'tk-hint', style: 'margin:0' }, 'Weight says how much a criterion matters (0 to 10). Give 10 for the best result, so a low price gets a high score.'),
      localHint(),
    ),
  );
  render();
};

// ---------------------------------------------------------------------------
interface Task { id: string; text: string; q: number; done: boolean }
const QS = [
  { t: 'Do first', s: 'Urgent and important', c: '#dc2626' },
  { t: 'Schedule', s: 'Important, not urgent', c: '#2563eb' },
  { t: 'Delegate', s: 'Urgent, not important', c: '#d97706' },
  { t: 'Drop', s: 'Neither urgent nor important', c: '#64748b' },
];
const eisenhower: ToolMount = (root) => {
  const demo = (): Task[] => ([['Send the client proposal', 0], ['Fix the payment error', 0], ['Plan next quarter', 1], ['Exercise', 1], ['Book the meeting room', 2], ['Answer routine emails', 2], ['Scroll social media', 3]] as [string, number][]).map(([text, q]) => ({ id: uid(), text, q, done: false }));
  const store = persisted<Task[]>('money-eisenhower', demo());
  let tasks: Task[] = (Array.isArray(store.get()) ? store.get() : demo()).map((t) => ({ id: uid(), text: String(t?.text ?? ''), q: [0, 1, 2, 3].includes(t?.q) ? t.q : 0, done: Boolean(t?.done) }));
  let drag: string | null = null;
  const box = h('div', { class: 'mp-quad' });
  const info = h('div', { class: 'tk-hint' });
  const text = input({ placeholder: 'What needs doing?' });
  const urgent = select([{ value: '1', label: 'Urgent' }, { value: '0', label: 'Not urgent' }]);
  const important = select([{ value: '1', label: 'Important' }, { value: '0', label: 'Not important' }]);
  const add = () => {
    const t = text.value.trim();
    if (!t) return text.focus();
    const u = urgent.value === '1';
    const i = important.value === '1';
    tasks.push({ id: uid(), text: t.slice(0, 500), q: i ? (u ? 0 : 1) : u ? 2 : 3, done: false });
    text.value = '';
    text.focus();
    render();
  };
  text.addEventListener('keydown', (e) => e.key === 'Enter' && add());
  function render() {
    store.set(tasks);
    setChildren(
      box,
      QS.map((q, qi) => {
        const el = h(
          'div',
          { class: 'mp-q', style: { '--mpc': q.c } },
          h('div', null, h('strong', null, q.t), h('div', { class: 'tk-hint' }, q.s)),
          tasks.filter((t) => t.q === qi).map((t) => {
            const cb = h('input', { type: 'checkbox', checked: t.done, 'aria-label': `Done: ${t.text}` }) as HTMLInputElement;
            cb.addEventListener('change', () => { t.done = cb.checked; render(); });
            const to = h('select', { class: 'mp-mini', 'aria-label': 'Move to' }, QS.map((x, i) => h('option', { value: i }, x.t))) as HTMLSelectElement;
            to.value = String(qi);
            to.addEventListener('change', () => { t.q = Number(to.value); render(); });
            const node = h('div', { class: 'mp-task' + (t.done ? ' done' : ''), draggable: 'true' }, cb, h('span', null, t.text), to, button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Delete task', onClick: () => { tasks = tasks.filter((x) => x !== t); render(); } }));
            node.addEventListener('dragstart', (e) => { drag = t.id; e.dataTransfer?.setData('text/plain', t.text); });
            node.addEventListener('dragend', () => (drag = null));
            return node;
          }),
        );
        el.addEventListener('dragover', (e) => { if (drag) { e.preventDefault(); el.classList.add('over'); } });
        el.addEventListener('dragleave', (e) => { if (!el.contains(e.relatedTarget as Node)) el.classList.remove('over'); });
        el.addEventListener('drop', (e) => {
          const t = tasks.find((x) => x.id === drag);
          if (!t) return;
          e.preventDefault();
          t.q = qi;
          tasks = [...tasks.filter((x) => x !== t), t];
          render();
        });
        return el;
      }),
    );
    const n = tasks.filter((t) => t.done).length;
    info.textContent = `${tasks.length} tasks, ${n} done.${tasks.filter((t) => t.q === 0 && !t.done).length > 5 ? ' “Do first” is crowded: move what can wait to “Schedule”.' : ''}`;
  }
  const md = () => QS.map((q, i) => `## ${q.t} (${q.s.toLowerCase()})\n${tasks.filter((t) => t.q === i).map((t) => `- [${t.done ? 'x' : ' '}] ${t.text}`).join('\n')}`).join('\n\n') + '\n';
  root.append(
    stack(
      panel('Add a task', h('div', { class: 'tk-options' }, field('Task', text, undefined, 'w-lg'), field('Urgency', urgent), field('Importance', important), h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, '\u00a0'), button('Add', { variant: 'primary', icon: 'plus', onClick: add })))),
      panel({ title: 'Matrix', actions: [button('Clear done', { size: 'sm', variant: 'ghost', icon: 'check', onClick: () => { tasks = tasks.filter((t) => !t.done); render(); } }), button('Clear all', { size: 'sm', variant: 'ghost', icon: 'trash', onClick: () => { if (tasks.length && !confirm('Remove all tasks?')) return; tasks = []; render(); } }), copyButton(md, 'Copy text'), downloadButton('Markdown', md, 'eisenhower-matrix.md', 'text/markdown')] }, h('div', { class: 'tk-col' }, box, info)),
      localHint(),
    ),
  );
  render();
};

export default {
  'estimate-vs-actual': estimate,
  'swot-maker': swot,
  'okr-planner': okr,
  'gantt-chart-maker': gantt,
  'org-chart-maker': org,
  'kanban-board': kanban,
  'decision-matrix': decision,
  'eisenhower-matrix': eisenhower,
};
