import { h, stack, panel, sideLayout, button, input, textarea, select, field, numberInput, checkbox, notice, setChildren, persisted, statGrid, badge, downloadText, copyButton, toast, segmented, debounce, fmt } from '../../lib/ui';
import type { ToolMount } from '../types';
import { rowsEditor, num, lines, isoDay, addDays, parseDay, daysBetween, niceDay, csvCell, type Row } from './_study-ui';
import { sheetView, page, txt, rc, wrapText, fitSize } from './_study-sheet';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const PASTEL = ['#dfe7ff', '#dcf5e4', '#ffe9d1', '#fbdfea', '#e8e0fb', '#d8f1f5', '#fdf3c4', '#e6e6ec', '#ffdcd6', '#dff2c8', '#cfe0f0', '#f3dcc8', '#f6d3f5', '#cdeedd', '#e3dcc6', '#d6d0f0'];
/** One colour per different subject, in order of first use (colours repeat after 16). */
const subjectColors = (cells: string[]) => { const m = new Map<string, string>(); for (const c of cells) { const k = c.trim().toLowerCase(); if (k && !m.has(k)) m.set(k, PASTEL[m.size % PASTEL.length]); } return (c: string) => m.get(c.trim().toLowerCase()) ?? '#fff'; };

const timetable: ToolMount = (root) => {
  const P = ['08:00 – 08:45', '08:45 – 09:30', '09:30 – 10:15', '10:15 – 10:35', '10:35 – 11:20', '11:20 – 12:05', '12:05 – 12:50'];
  const S = [['Maths', 'English', 'Science', 'Maths', 'Hindi', 'Art'], ['English', 'Maths', 'History', 'Science', 'Maths', 'Sports'], ['Science', 'Hindi', 'Maths', 'English', 'Geography', 'Library'], ['Break', 'Break', 'Break', 'Break', 'Break', 'Break'], ['Hindi', 'Science', 'English', 'Computer', 'Science', ''], ['History', 'Geography', 'Computer', 'Hindi', 'English', ''], ['Sports', 'Art', 'Sports', 'History', 'Library', '']];
  const init = { title: 'My timetable', days: 6, colors: true, times: P, cells: S };
  const store = persisted('study-timetable', init);
  let st = { ...init, ...store.get() };
  if (!Array.isArray(st.times) || !Array.isArray(st.cells) || st.times.length !== st.cells.length) st = structuredClone(init);
  const view = sheetView(() => 'timetable');
  const grid = h('div');
  const changed = () => { store.set(st); later(); };
  function render() {
    const W = 1123, H = 794, x0 = 50, y0 = 100, tw = 120, dw = (W - 2 * x0 - tw) / st.days, rh = Math.min(82, (H - y0 - 40 - 40) / st.times.length);
    const autoColor = subjectColors(st.cells.flatMap((c) => c.slice(0, st.days).map((x) => x ?? '')));
    let s = txt(W / 2, 62, st.title || 'Timetable', { size: fitSize(st.title || 'Timetable', 900, 28, 700), weight: 700, anchor: 'middle' });
    s += rc(x0, y0, tw, 40, '#2b2b3a') + txt(x0 + tw / 2, y0 + 26, 'Time', { fill: '#fff', weight: 700, anchor: 'middle' });
    for (let d = 0; d < st.days; d++) s += rc(x0 + tw + d * dw, y0, dw, 40, '#2b2b3a') + txt(x0 + tw + (d + 0.5) * dw, y0 + 26, DAYS[d], { fill: '#fff', weight: 700, anchor: 'middle' });
    st.times.forEach((t, r) => {
      const y = y0 + 40 + r * rh, row = st.cells[r];
      s += rc(x0, y, tw, rh, '#f3f3f7', '#888') + txt(x0 + tw / 2, y + rh / 2 + 4, t, { size: fitSize(t, tw - 12, 12.5, 600), weight: 600, anchor: 'middle' });
      const first = (row[0] ?? '').trim(), merged = first && st.days > 1 && row.slice(0, st.days).every((c) => (c ?? '').trim() === first);
      for (let d = 0; d < (merged ? 1 : st.days); d++) {
        const c = (row[d] ?? '').trim(), w = merged ? dw * st.days : dw, x = x0 + tw + d * dw;
        s += rc(x, y, w, rh, c && st.colors ? autoColor(c) : '#fff', '#888');
        const size = Math.min(15, rh * 0.42), l = wrapText(c, w - 12, size, 600).slice(0, Math.max(1, Math.floor((rh - 4) / (size * 1.2))));
        l.forEach((q, i) => (s += txt(x + w / 2, y + rh / 2 + size * 0.35 + (i - (l.length - 1) / 2) * size * 1.2, q, { size, weight: 600, anchor: 'middle' })));
      }
    });
    view.set([page(s, W, H)]);
  }
  const later = debounce(render, 200);
  function draw() {
    setChildren(grid, h('div', { class: 'tk-table-wrap' }, h('table', { class: 'tk-table' }, h('thead', null, h('tr', null, h('th', null, 'Time'), DAYS.slice(0, st.days).map((d) => h('th', null, d)), h('th'))),
      h('tbody', null, st.times.map((t, r) => h('tr', null, h('td', { style: 'padding:4px' }, input({ value: t, onInput: (v) => { st.times[r] = v; changed(); }, attrs: { 'aria-label': `Time, row ${r + 1}`, style: 'min-width:130px' } })),
        DAYS.slice(0, st.days).map((d, c) => h('td', { style: 'padding:4px' }, input({ value: st.cells[r][c] ?? '', onInput: (v) => { st.cells[r][c] = v; changed(); }, attrs: { 'aria-label': `${d}, row ${r + 1}`, style: 'min-width:92px' } }))),
        h('td', { style: 'padding:4px' }, button('', { icon: 'x', size: 'sm', variant: 'ghost', title: 'Remove row', disabled: st.times.length < 2, onClick: () => { st.times.splice(r, 1); st.cells.splice(r, 1); changed(); draw(); } }))))))));
  }
  root.append(stack(panel({ title: 'Timetable', actions: [button('Add period', { icon: 'plus', size: 'sm', onClick: () => { if (st.times.length >= 16) return toast('16 rows is the most that fits on a page'); st.times.push(''); st.cells.push([]); changed(); draw(); } }), button('Clear cells', { icon: 'eraser', size: 'sm', variant: 'ghost', onClick: () => { if (confirm('Clear all subjects?')) { st.cells = st.times.map(() => []); changed(); draw(); } } })] },
    h('div', { class: 'tk-row' }, field('Title', input({ value: st.title, onInput: (v) => { st.title = v; changed(); } })), field('Days', select([{ value: '5', label: 'Monday to Friday' }, { value: '6', label: 'Monday to Saturday' }, { value: '7', label: 'Whole week' }], { value: String(st.days), onChange: (v) => { st.days = Number(v); changed(); draw(); } })), checkbox('Colour by subject', { checked: st.colors, onChange: (v) => { st.colors = v; changed(); } })), grid,
    h('div', { class: 'tk-hint' }, 'The same text in every day of a row, such as Break, is joined into one cell. Saved in this browser.')), view.el));
  draw(); render();
};

const planner: ToolMount = (root) => {
  const today = new Date();
  const init = { start: isoDay(today), end: isoDay(addDays(today, 20)), hours: 3, rev: 3, off: [] as number[], topics: 'Algebra | 4\nGeometry | 3\nTrigonometry | 5\nMechanics | 6\nOptics | 3\nElectricity | 5\nOrganic chemistry | 6\nPeriodic table | 2', done: {} as Record<string, boolean> };
  const store = persisted('study-planner', init);
  let st = { ...init, ...store.get() };
  const out = h('div', { class: 'tk-col' });
  const upd = (k: string, v: any) => { (st as any)[k] = v; store.set(st); later(); };
  let ics = '', csv = '';
  function run() {
    ics = csv = '';
    const a = parseDay(st.start), b = parseDay(st.end);
    if (!a || !b) return setChildren(out, notice('Choose a start date and an exam date.', 'error'));
    const span = daysBetween(a, b);
    if (span < 1) return setChildren(out, notice('The exam date must be after the start date.', 'error'));
    if (span > 730) return setChildren(out, notice('Choose a period of two years or less.', 'error'));
    if (!Number.isFinite(st.hours) || st.hours <= 0 || st.hours > 24) return setChildren(out, notice('Enter 0.5 to 24 study hours per day.', 'error'));
    const topics = lines(st.topics).map((l) => { const m = /^(.*?)\s*(?:[|\t]\s*(?=\d)|[,:]\s*(?=\d{1,2}(?:\.\d+)?\s*h?\s*$))(\d+(?:\.\d+)?)\s*h?\s*$/.exec(l); return m ? { n: m[1].trim() || 'Topic', w: Number(m[2]) } : { n: l, w: 2 }; }).filter((t) => t.w > 0);
    if (!topics.length) return setChildren(out, notice('Add at least one topic.', 'error'));
    const days: Date[] = [];
    for (let i = 0; i < span; i++) { const d = addDays(a, i); if (!st.off.includes((d.getDay() + 6) % 7)) days.push(d); }
    const rev = Math.max(0, Math.min(Number.isFinite(st.rev) ? Math.floor(st.rev) : 0, days.length - 1));
    if (!days.length) return setChildren(out, notice('Every day is a day off. Remove some days off.', 'error'));
    const learn = days.slice(0, days.length - rev), need = topics.reduce((x, t) => x + t.w, 0), cap = learn.length * st.hours;
    const perDay = need / learn.length;
    const plan: { d: Date; items: { n: string; h: number }[] }[] = learn.map((d) => ({ d, items: [] }));
    let di = 0, room = perDay;
    for (const t of topics) {
      let left = t.w;
      while (left > 1e-6 && di < plan.length) {
        const take = Math.min(left, room);
        plan[di].items.push({ n: t.n, h: take });
        left -= take; room -= take;
        if (room < 1e-6) { di++; room = perDay; }
      }
    }
    days.slice(days.length - rev).forEach((d, i) => { const seg = topics.filter((_, k) => k % rev === i); plan.push({ d, items: [{ n: 'Revision: ' + (seg.length ? seg.map((x) => x.n).join(', ') : 'all topics'), h: st.hours }] }); });
    const hm = (x: number) => { const m = Math.max(5, Math.round((x * 60) / 5) * 5); return m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`; };
    const doneN = plan.filter((p) => st.done[isoDay(p.d)]).length;
    csv = 'Date,Topic,Hours\n' + plan.flatMap((p) => p.items.map((i) => [isoDay(p.d), i.n, Math.round(i.h * 100) / 100].map(csvCell).join(','))).join('\n') + '\n';
    const e = (s: string) => s.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');
    const cd = (d: Date) => isoDay(d).replace(/-/g, ''), stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
    const fold = (l: string) => { const o: string[] = []; let c = '', n = 0; for (const ch of l) { const k = new TextEncoder().encode(ch).length; if (n + k > 73) { o.push(c); c = ' '; n = 1; } c += ch; n += k; } o.push(c); return o.join('\r\n'); };
    ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tuloza//Study Planner//EN', ...plan.flatMap((p) => ['BEGIN:VEVENT', `UID:study-${cd(p.d)}@tuloza`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${cd(p.d)}`, `DTEND;VALUE=DATE:${cd(addDays(p.d, 1))}`, 'SUMMARY:' + e(p.items.map((i) => i.n).join(' + ')), 'DESCRIPTION:' + e(p.items.map((i) => `${i.n} (${hm(i.h)})`).join('\n')), 'END:VEVENT']), 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
    setChildren(out, panel('Overview', statGrid([{ label: 'Study per day', value: hm(perDay), big: true }, { label: 'Study days', value: learn.length }, { label: 'Revision days', value: rev }, { label: 'Total hours needed', value: fmt(need, 1) }]),
      need > cap + 1e-6 ? notice(`Your topics need ${fmt(need, 1)} hours but you have ${fmt(cap, 1)}. ${perDay <= 24 ? `Study ${hm(perDay)} a day, start` : 'Start'} earlier or cut some topics.`, 'warn') : notice(`This fits. You have about ${fmt(cap - need, 1)} spare hours.`, 'success')),
      panel({ title: `Plan (${doneN} of ${plan.length} days done)`, actions: [button('Calendar', { icon: 'calendar', size: 'sm', title: 'Download .ics for your calendar', onClick: () => downloadText(ics, 'study-plan.ics', 'text/calendar;charset=utf-8') }), button('CSV', { icon: 'download', size: 'sm', onClick: () => downloadText(csv, 'study-plan.csv', 'text/csv;charset=utf-8') })] },
        plan.map((p) => { const k = isoDay(p.d), c = checkbox(niceDay(p.d), { checked: !!st.done[k], onChange: (v) => { const dn = { ...st.done }; if (v) dn[k] = true; else delete dn[k]; upd('done', dn); } });
          return h('div', { style: `display:grid;grid-template-columns:minmax(150px,190px) 1fr;gap:10px;padding:9px 0;border-bottom:1px solid var(--border);${st.done[k] ? 'opacity:.55' : ''}` }, c, h('div', null, p.items.length ? p.items.map((i) => h('div', null, i.n, ' ', h('span', { class: 'tk-hint' }, hm(i.h)))) : h('span', { class: 'tk-hint' }, 'Spare day'))); })));
  }
  const later = debounce(run, 150);
  const topics = textarea({ rows: 9, value: st.topics, onInput: (v) => upd('topics', v) });
  root.append(stack(sideLayout(panel('Your syllabus', field('Topics, one per line', topics, 'Add hours after a bar: Algebra | 4. Without a number, 2 hours is used.'), field('Start date', input({ type: 'date', value: st.start, onInput: (v) => upd('start', v) })), field('Exam date', input({ type: 'date', value: st.end, onInput: (v) => upd('end', v) })), field('Hours you can study per day', numberInput({ value: st.hours, min: 0.5, max: 24, step: 0.5, onInput: (v) => upd('hours', num(v)) })), field('Days kept for revision', numberInput({ value: st.rev, min: 0, step: 1, onInput: (v) => upd('rev', num(v)) })),
    field('Days off', h('div', { class: 'tk-row' }, DAYS.map((d, i) => checkbox(d.slice(0, 3), { checked: st.off.includes(i), onChange: (v) => upd('off', v ? [...st.off, i] : st.off.filter((x: number) => x !== i)) }))))), out)));
  run();
};

const countdown: ToolMount = (root, ctx) => {
  const t0 = new Date();
  const store = persisted<Row[]>('study-exams', [{ n: 'Mathematics', d: isoDay(addDays(t0, 21)), t: '09:00' }, { n: 'Physics', d: isoDay(addDays(t0, 25)), t: '09:00' }, { n: 'English', d: isoDay(addDays(t0, 30)), t: '14:00' }]);
  const out = h('div', { class: 'tk-col' });
  const ed = rowsEditor([{ key: 'n', label: 'Exam', width: '130px' }, { key: 'd', label: 'Date', type: 'date', width: '130px' }, { key: 't', label: 'Time', type: 'time', width: '100px' }], Array.isArray(store.get()) ? store.get() : [], (r) => { store.set(r); draw(); }, { add: 'Add exam', blank: () => ({ n: '', d: '', t: '09:00' }), min: 0 });
  let live: { at: number; el: HTMLElement }[] = [];
  const parts = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); return [[Math.floor(s / 86400), 'days'], [Math.floor(s / 3600) % 24, 'hours'], [Math.floor(s / 60) % 60, 'min'], [s % 60, 'sec']] as [number, string][]; };
  const tick = () => { if (live.some((l) => l.at <= Date.now())) return draw(); for (const l of live) { const ms = l.at - Date.now(); setChildren(l.el, parts(ms).map(([v, u]) => h('div', { style: 'text-align:center;min-width:52px' }, h('div', { style: 'font-size:1.6rem;font-weight:750;font-variant-numeric:tabular-nums;color:var(--accent)' }, String(v)), h('div', { class: 'tk-hint' }, u)))); } };
  function draw() {
    const list = ed.rows.map((r) => { const d = parseDay(r.d), m = /^(\d{1,2}):(\d{2})$/.exec((r.t ?? '').trim()); if (!d) return null; d.setHours(m ? Math.min(23, +m[1]) : 0, m ? Math.min(59, +m[2]) : 0); return { n: r.n?.trim() || 'Exam', d }; }).filter((x): x is { n: string; d: Date } => !!x).sort((a, b) => +a.d - +b.d);
    const next = list.filter((x) => +x.d > Date.now()), past = list.filter((x) => +x.d <= Date.now());
    live = [];
    const row = (x: { n: string; d: Date }, big = false) => { const el = h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap' }); live.push({ at: +x.d, el }); const left = daysBetween(new Date(), x.d);
      return h('div', { style: `display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;align-items:center;padding:14px 16px;border:1px solid var(${big ? '--accent' : '--border'});border-radius:var(--radius);background:var(${big ? '--accent-soft' : '--surface'})` }, h('div', null, h('div', { style: 'font-weight:700;font-size:1.05rem' }, x.n), h('div', { class: 'tk-hint' }, `${niceDay(x.d)}, ${x.d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · ${left <= 0 ? 'today' : left === 1 ? 'tomorrow' : `in ${left} days`}`)), el); };
    setChildren(out, next.length ? panel(`Next: ${next[0].n}`, next.map((x, i) => row(x, i === 0))) : notice('Add an exam with a date in the future to start the countdown.'), past.length ? panel('Started or finished', past.map((x) => h('div', { class: 'tk-hint' }, `${x.n}, ${niceDay(x.d)}`))) : null);
    tick();
  }
  root.append(stack(out, panel('Your exams', ed.el, h('div', { class: 'tk-hint' }, 'Exams are saved in this browser and sorted by date. Without a time, the countdown runs to the start of that day.'))));
  draw();
  const iv = setInterval(tick, 1000);
  ctx.signal.addEventListener('abort', () => clearInterval(iv));
  return () => clearInterval(iv);
};

const outline: ToolMount = (root) => {
  const init = { type: 'argument', topic: 'School uniforms should be optional', thesis: 'School uniforms should be optional because choice supports self-expression, lowers costs and does not harm learning.', words: 800, points: 'Self-expression\nCost to families\nEffect on learning' };
  const store = persisted('study-outline', init);
  const st = { ...init, ...store.get() };
  const ta = textarea({ rows: 26 });
  const KEY: Record<string, { intro: string[]; body: (p: string) => string[]; extra?: string; end: string[] }> = {
    argument: { intro: ['Hook: a fact, question or short story', 'Background the reader needs', 'Thesis'], body: () => ['Topic sentence that states this reason', 'Evidence: data, quote or example (add source)', 'Explain how the evidence supports the thesis', 'Link to the next point'], extra: 'Counter-argument', end: ['Restate the thesis in new words', 'Bring the main reasons together', 'Final thought or call to action'] },
    explain: { intro: ['Hook', 'Define the topic and key terms', 'Thesis: what the essay will explain'], body: () => ['Topic sentence', 'Fact or detail (add source)', 'Example that makes it clear', 'Link to the next point'], end: ['Sum up the main ideas', 'Why the topic matters'] },
    compare: { intro: ['Introduce both subjects', 'Why the comparison is useful', 'Thesis: the main similarity or difference'], body: () => ['Topic sentence for this point of comparison', 'First subject: evidence', 'Second subject: evidence', 'What the comparison shows'], end: ['Overall comparison', 'Which matters more, and why'] },
    story: { intro: ['Set the scene: who, where, when', 'Hint at the problem or lesson'], body: () => ['What happened', 'Senses, feelings and dialogue', 'How it leads to the next moment'], end: ['How it ended', 'What you learned or how you changed'] },
  };
  function run() {
    store.set(st);
    const k = KEY[st.type] ?? KEY.argument, pts = lines(st.points), w = Number.isFinite(st.words) && st.words > 0 ? st.words : 0;
    if (!pts.length) pts.push('Main point 1', 'Main point 2', 'Main point 3');
    const n = pts.length + (k.extra ? 1 : 0), iw = Math.round((w * 0.12) / 10) * 10, bw = Math.round((w * 0.76) / n / 10) * 10;
    const tag = (x: number) => (w ? ` (about ${x} words)` : '');
    const R = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'];
    let i = 0;
    const sec = (t: string, items: string[], x: number) => `${R[i++] ?? i}. ${t}${tag(x)}\n${items.map((q, j) => `   ${String.fromCharCode(65 + j)}. ${q}`).join('\n')}`;
    const parts = [sec('Introduction', k.intro.map((q) => (q.startsWith('Thesis') && st.thesis.trim() ? 'Thesis: ' + st.thesis.trim() : q)), iw), ...pts.map((p) => sec(p, k.body(p), bw))];
    if (k.extra) parts.push(sec(k.extra, ['What someone who disagrees would say', 'Why your position is still stronger (evidence)'], bw));
    parts.push(sec('Conclusion', k.end, iw));
    ta.value = `${st.topic.trim() || 'Essay outline'}\n${'='.repeat(Math.min(60, (st.topic.trim() || 'Essay outline').length))}\n\n${parts.join('\n\n')}\n`;
  }
  const inTa = (v: string, r: number, f: (v: string) => void) => { const t = textarea({ rows: r, value: v, onInput: (x) => { f(x); run(); } }); t.style.minHeight = '0'; return t; };
  root.append(stack(sideLayout(panel('Your essay', field('Essay type', select([{ value: 'argument', label: 'Argument or opinion' }, { value: 'explain', label: 'Explanation' }, { value: 'compare', label: 'Compare and contrast' }, { value: 'story', label: 'Personal story' }], { value: st.type, onChange: (v) => { st.type = v; run(); } })), field('Title or question', input({ value: st.topic, onInput: (v) => { st.topic = v; run(); } })), field('Thesis (main claim in one sentence)', inTa(st.thesis, 3, (v) => (st.thesis = v))), field('Main points, one per line', inTa(st.points, 5, (v) => (st.points = v))), field('Word limit', numberInput({ value: st.words, min: 0, step: 50, onInput: (v) => { st.words = num(v); run(); } }), 'Splits your words: about 12% each for the introduction and the conclusion.')),
    panel({ title: 'Outline', actions: [copyButton(() => ta.value), button('Download', { icon: 'download', size: 'sm', onClick: () => downloadText(ta.value, 'essay-outline.txt') })] }, ta, h('div', { class: 'tk-hint' }, 'You can edit this outline. Changing the form on the left writes it again.')))));
  run();
};

const tracker: ToolMount = (root) => {
  interface A { id: number; t: string; s: string; d: string; p: string; done: boolean }
  const t0 = new Date();
  const store = persisted<A[]>('study-assignments', [{ id: 1, t: 'Lab report on pendulums', s: 'Physics', d: isoDay(addDays(t0, 3)), p: 'High', done: false }, { id: 2, t: 'Chapter 4 exercises', s: 'Maths', d: isoDay(addDays(t0, 1)), p: 'Medium', done: false }, { id: 3, t: 'Read poem and make notes', s: 'English', d: isoDay(addDays(t0, 6)), p: 'Low', done: true }]);
  let list: A[] = Array.isArray(store.get()) ? store.get() : [], show = 'open';
  const out = h('div', { class: 'tk-col' });
  const t = input({ placeholder: 'What do you have to do?' }), s = input({ placeholder: 'Subject' }), d = input({ type: 'date', value: isoDay(addDays(t0, 7)) }), p = select(['High', 'Medium', 'Low'], { value: 'Medium' });
  const add = () => { if (!t.value.trim()) { toast('Type the assignment first', 'error'); return t.focus(); } list.push({ id: Date.now(), t: t.value.trim(), s: s.value.trim(), d: d.value, p: p.value, done: false }); t.value = ''; save(); t.focus(); };
  const save = () => { store.set(list); draw(); };
  t.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
  function draw() {
    const now = new Date(), left = (a: A) => { const x = parseDay(a.d); return x ? daysBetween(now, x) : Infinity; }, rank: Record<string, number> = { High: 0, Medium: 1, Low: 2 };
    const vis = list.filter((a) => show === 'all' || (show === 'done') === a.done).sort((a, b) => Number(a.done) - Number(b.done) || (left(a) === left(b) ? 0 : left(a) - left(b)) || rank[a.p] - rank[b.p]);
    const open = list.filter((a) => !a.done);
    setChildren(out, statGrid([{ label: 'To do', value: open.length, big: true }, { label: 'Due in 7 days', value: open.filter((a) => left(a) >= 0 && left(a) <= 7).length }, { label: 'Late', value: open.filter((a) => left(a) < 0).length }, { label: 'Done', value: list.length - open.length }]),
      panel({ title: 'Assignments', actions: [button('CSV', { icon: 'download', size: 'sm', onClick: () => downloadText('Assignment,Subject,Due,Priority,Done\n' + list.map((a) => [a.t, a.s, a.d, a.p, a.done ? 'Yes' : 'No'].map(csvCell).join(',')).join('\n') + '\n', 'assignments.csv', 'text/csv;charset=utf-8') }), button('Remove done', { icon: 'trash', size: 'sm', variant: 'ghost', onClick: () => { list = list.filter((a) => !a.done); save(); } })] },
        segmented([{ value: 'open', label: 'To do' }, { value: 'done', label: 'Done' }, { value: 'all', label: 'All' }], { value: show, onChange: (v) => { show = v; draw(); } }),
        vis.length ? vis.map((a) => { const n = left(a), c = checkbox(a.t, { checked: a.done, onChange: (v) => { a.done = v; save(); } });
          return h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;padding:10px 0;border-bottom:1px solid var(--border)' }, h('div', { style: `flex:1 1 200px;min-width:0;overflow-wrap:anywhere;${a.done ? 'opacity:.55;text-decoration:line-through' : 'font-weight:600'}` }, c), a.s ? badge(a.s) : null, a.done ? null : badge(a.p, a.p === 'High' ? 'bad' : a.p === 'Medium' ? 'warn' : ''),
            h('span', { style: `font-size:.86rem;color:var(${!a.done && n < 0 ? '--danger' : !a.done && n <= 1 ? '--warning' : '--text-2'})` }, !Number.isFinite(n) ? 'No date' : a.done ? a.d : n < 0 ? `${-n} ${n === -1 ? 'day' : 'days'} late` : n === 0 ? 'Due today' : n === 1 ? 'Due tomorrow' : `Due in ${n} days`), button('', { icon: 'trash', size: 'sm', variant: 'ghost', title: 'Delete', onClick: () => { list = list.filter((x) => x !== a); save(); } })); }) : h('div', { class: 'tk-hint' }, 'Nothing here.')));
  }
  root.append(stack(panel('Add an assignment', h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px' }, field('Assignment', t), field('Subject', s), field('Due date', d), field('Priority', p)), h('div', null, button('Add', { variant: 'primary', icon: 'plus', onClick: add }))), out));
  draw();
};

export default { 'timetable-maker': timetable, 'study-planner': planner, 'exam-countdown': countdown, 'essay-outline-maker': outline, 'assignment-tracker': tracker } as Record<string, ToolMount>;
