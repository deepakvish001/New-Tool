/** Attendance register of a class: by day or on a month grid, with totals, print and Excel. */
import type { ToolMount } from '../types';
import { renderOptions } from '../../lib/options';
import { h, stack, panel, button, busy, checkbox, field, input, numberInput, segmented, setChildren, toast, statGrid } from '../../lib/ui';
import { injectStyle } from '../utilities/_kit';
import { group, paperStyle, result, type Paper } from './_papers-shell';
import { School, className, daysIn, groupName, groupsOf, inGroup, monthName, okDate, saveExcel, sessionMonths, shiftMonth, str, today, two, type Group, type Student } from './_school-core';
import { attKey, cleanAtt, cleanMonth, closed, inRegister, markAt, months, pct, plus, put, sessionSums, sum, noSum, weeklyOff, type Code, type MonthBook, type Sum } from './_school-att';
import { heading, registerDoc, registerRows, type RegStyle } from './_school-register';
import { backupGroup, classSelect, demoNote, hindiPage, peopleGroup, profileGroup, raw, sampleSchool, schoolStyle, shown, storageNote } from './_school-ui';

const SIGN: Record<Code, string> = { P: 'P', A: 'A', L: 'L', F: '½', H: 'H', '.': '' };
const NAME: Record<Exclude<Code, '.' | 'H'>, string> = { P: 'Present', A: 'Absent', L: 'Leave', F: 'Half day' };

const mount: ToolMount = async (root, ctx) => {
  paperStyle();
  schoolStyle();
  injectStyle('school-att', `
.ar{display:flex;flex-direction:column;gap:12px}
.ar-top{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr) auto;gap:12px;align-items:end}
.ar-nav{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;gap:8px;align-items:center;text-align:center}
.ar-nav b{font:600 1.12rem/1.25 var(--display)}
.ar-days{display:flex;flex-direction:column;gap:0;margin:0 -4px}
.ar-row{display:grid;grid-template-columns:30px minmax(0,1fr) repeat(4,48px);gap:6px;align-items:center;min-height:54px;padding:4px;border-bottom:1px solid var(--border)}
.ar-row:last-child{border-bottom:0}
.ar-row>span{overflow:hidden;text-overflow:ellipsis}
.ar-row .n{text-align:right;color:var(--text-2);font-variant-numeric:tabular-nums}
.ar-row .who{font-weight:600;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.ar-row button,.ar-brush button{height:46px;border:0;border-radius:13px;background:var(--surface-2);color:var(--text-2);font:600 1.08rem/1 var(--font);cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.ar button.P[aria-pressed=true]{background:var(--success);color:var(--surface)}
.ar button.A[aria-pressed=true]{background:var(--danger);color:var(--surface)}
.ar button.L[aria-pressed=true]{background:var(--warning);color:var(--surface)}
.ar button.F[aria-pressed=true]{background:var(--info);color:var(--surface)}
.ar button.E[aria-pressed=true]{background:var(--pick);color:var(--pick-ink)}
.ar-brush{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;max-width:520px}
.ar-brush button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;height:54px}
.ar-brush small{font-weight:400;font-size:.8rem}
.ar-wrap{overflow:auto;max-height:min(76vh,900px);border-radius:16px;background:var(--surface);box-shadow:inset 0 0 0 1.5px var(--border);overscroll-behavior-x:contain}
.ar-grid{border-collapse:separate;border-spacing:0;font-variant-numeric:tabular-nums}
.ar-grid th,.ar-grid td{border-right:1px solid var(--border);border-bottom:1px solid var(--border);text-align:center;padding:0}
.ar-grid thead th{position:sticky;top:0;z-index:2;background:var(--tint-soft);font-weight:600}
.ar-grid thead button{display:block;width:100%;min-width:36px;height:46px;border:0;background:none;color:var(--text);font:600 .95rem/1.15 var(--font);cursor:pointer;padding:0}
.ar-grid thead button small{display:block;font-weight:400;font-size:.74rem;color:var(--text-2)}
.ar-grid thead button[aria-pressed=true]{background:var(--pick);color:var(--pick-ink)}
.ar-grid thead button[aria-pressed=true] small{color:inherit}
.ar-grid .nm{position:sticky;left:0;z-index:1;background:var(--surface);text-align:left;padding:0 10px;min-width:190px;max-width:190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}
.ar-grid thead .nm{z-index:3;background:var(--tint-soft)}
.ar-grid .nm i{font-style:normal;font-weight:400;color:var(--text-2);margin-right:7px}
.ar-grid td.c{width:36px;min-width:36px;height:36px;font-weight:600;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;user-select:none}
.ar-grid td.c:focus-visible{outline:3px solid var(--accent);outline-offset:-3px}
.ar-grid td.P{color:var(--success)}
.ar-grid td.A{background:var(--danger-soft);color:var(--danger)}
.ar-grid td.L{background:var(--warning-soft);color:var(--warning)}
.ar-grid td.F{background:var(--info-soft);color:var(--info)}
.ar-grid .x{background:var(--surface-3);cursor:default}
.ar-grid td.s{min-width:44px;padding:0 6px}
.ar-grid .low{color:var(--danger);font-weight:600}
.ar-grid tfoot td{background:var(--tint-soft);font-weight:600;height:36px;border-bottom:0}
.ar-grid tfoot .nm{background:var(--tint-soft)}
.ar-tools{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.ar-wd{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px;max-width:460px}
.ar-wd button{min-height:44px;padding:0;border:0;border-radius:12px;background:var(--card);color:var(--text-2);font:600 .92rem/1 var(--font);cursor:pointer}
.ar-wd button[aria-pressed=true]{background:var(--pick);color:var(--pick-ink)}
.ar .pp-pages{max-height:none}
.ar [hidden]{display:none!important}
.ar .pp-prev{position:static}
.ar>div:empty{display:none}
@media (max-width:700px){.ar{gap:8px}.ar-top{grid-template-columns:minmax(0,1fr)}.ar-row{grid-template-columns:24px minmax(0,1fr) repeat(4,44px);gap:5px}.ar-grid td.c{width:44px;min-width:44px;height:44px}.ar-grid thead button{min-width:44px}.ar-grid .nm{min-width:122px;max-width:122px;padding:0 6px}.ar-grid tbody .nm{white-space:normal;font-size:.88rem;line-height:1.15;height:44px;overflow-wrap:anywhere}.ar-tools .tk-btn,.ar .tk-btn{min-height:44px}.ar .tk-panel>.tk-seg{display:flex}}
@media (max-width:360px){.ar-row{grid-template-columns:20px minmax(0,1fr) repeat(4,40px);gap:4px}}
`);
  const hi = hindiPage();
  const loc = hi ? 'hi-IN-u-nu-latn' : 'en-GB';
  const school = await School.load(ctx.signal);
  if (ctx.signal.aborted) return;
  const saved = (school.get('attset') ?? {}) as any;
  let rules = cleanAtt(saved);
  const reg: RegStyle = { lang: ['en', 'hi'].includes(saved.lang) ? saved.lang : hi ? 'hi' : 'en', colour: /^#[0-9a-f]{6}$/i.test(saved.colour) ? saved.colour : '#1f5673', filled: saved.filled !== false, extra: Number.isInteger(saved.extra) && saved.extra >= 0 && saved.extra <= 200 ? saved.extra : 0, rows: [25, 30, 35, 40].includes(saved.rows) ? saved.rows : 30 };
  let key = str(saved.key);
  let tab: 'day' | 'month' | 'sum' = ['day', 'month', 'sum'].includes(saved.tab) ? saved.tab : matchMedia('(max-width:700px)').matches ? 'day' : 'month';
  let now = today();
  let month = now.slice(0, 7);
  let day = Number(now.slice(8));
  let book: MonthBook = cleanMonth(null, month);
  let list: Student[] = [];
  let demo = false;
  let brush: Code = 'P';
  let onlyLow = false;
  /** Marks of the sample are kept only on the page. */
  const demoBooks = new Map<string, MonthBook>();

  const saveSet = () => school.soon('attset', () => ({ ...rules, ...reg, key, tab }));
  function demoMonth(m: string): MonthBook {
    const b = cleanMonth(null, m);
    const n = daysIn(m);
    const until = m < now.slice(0, 7) ? n : m === now.slice(0, 7) ? Number(now.slice(8)) - 1 : 0;
    list.forEach((s, i) => {
      for (let d = 1; d <= until; d++) if (!weeklyOff(rules, m, d)) put(b, s.id, d, i === 5 ? (d % 3 ? 'P' : 'A') : (d * 7 + i * 5) % 23 === 0 ? 'A' : (d * 5 + i * 11) % 31 === 0 ? 'L' : (d + i * 3) % 37 === 0 ? 'F' : 'P', n);
    });
    return b;
  }
  /** The classes, each section with its own register, and older registers whose students have moved to another class. */
  function classes(people: Student[]): Group[] {
    const now = groupsOf(people).filter((g) => !g.key.endsWith('|*'));
    if (demo) return now;
    const ids = new Set(people.map((s) => s.id));
    const old = [...new Set(school.keys('att|').map((k) => k.slice(12)))].filter((k) => k.includes('|') && !now.some((g) => g.key === k) && [...inRegister(school, k)].some((id) => ids.has(id)));
    return [...now, ...old.map((k) => ({ key: k, name: groupName(k), n: 0, old: true }))];
  }
  /** Open the class and the month. */
  function open() {
    const all = shown(school);
    demo = all.demoPeople;
    const groups = classes(all.people);
    if (!groups.some((g) => g.key === key)) key = groups[0].key;
    list = all.people.filter((s) => inGroup(s, key));
    if (!list.length) {
      const then = inRegister(school, key);
      list = all.people.filter((s) => then.has(s.id));
    }
    if (demo) {
      if (!demoBooks.has(month)) demoBooks.set(month, demoMonth(month));
      book = demoBooks.get(month)!;
      return;
    }
    book = cleanMonth(school.get(attKey(key, month)), month);
    // Whoever was in the class then stays in the register of that month, also after moving up.
    const here = new Set(list.map((s) => s.id));
    list.push(...all.people.filter((s) => !here.has(s.id) && book.marks[s.id]));
    day = Math.min(day, daysIn(month));
  }
  function store() {
    if (demo) return;
    void school.put(attKey(key, month), book);
  }

  // ---------------------------------------------------------------------------
  // Sums
  // ---------------------------------------------------------------------------
  let session = new Map<string, Sum>();
  /** The session without the open month, so that a tap only needs the open month. */
  function before() {
    const inside = sessionMonths(month);
    session = demo ? new Map() : sessionSums(school, inside, rules, list, attKey(key, month));
  }
  const monthSum = (s: Student) => sum(rules, book, month, s.id);
  const yearSum = (s: Student) => plus(session.get(s.id) ?? noSum(), monthSum(s));
  const show = (v: Sum) => (Number.isFinite(pct(v)) ? `${Math.floor(pct(v) * 10 + 1e-9) / 10}%` : '–');
  const low = (v: Sum) => pct(v) < rules.low;

  // ---------------------------------------------------------------------------
  // Views
  // ---------------------------------------------------------------------------
  const main = h('div', { class: 'tk-col' });
  let after: (() => void) | null = null;
  function set(ids: string[], d: number, c: Code) {
    const n = daysIn(month);
    for (const id of ids) put(book, id, d, c, n);
    store();
    after?.();
    preview();
  }
  const dayText = (d: number, long = true) => new Date(+month.slice(0, 4), +month.slice(5, 7) - 1, d).toLocaleDateString(loc, long ? { weekday: 'long', day: 'numeric', month: 'long' } : { weekday: 'short' });

  /** Buttons for one day: all present, holiday, clear. */
  function dayTools(again: () => void): HTMLElement {
    const why = closed(rules, book, month, day);
    const box = h('div', { class: 'ar-tools' });
    const marked = () => list.some((s) => markAt(book, s.id, day) !== '.');
    if (why) {
      setChildren(box, h('div', null, why === '-' ? 'No school on this day.' : ['Holiday: ', raw(why)]), button('School was open', { size: 'sm', onClick: () => {
        delete book.off[String(day)];
        if (weeklyOff(rules, month, day) && !book.open.includes(day)) book.open.push(day);
        store();
        again();
        preview();
      } }));
      return box;
    }
    setChildren(box,
      button('Mark the rest present', { icon: 'check', size: 'sm', variant: 'primary', onClick: () => (set(list.filter((s) => markAt(book, s.id, day) === '.').map((s) => s.id), day, 'P'), again()) }),
      button('Holiday', { icon: 'sun', size: 'sm', onClick: () => {
        const name = input({ placeholder: hi ? 'जैसे दिवाली' : 'For example Diwali', attrs: { maxlength: 40 } });
        const ok = () => {
          book.open = book.open.filter((d) => d !== day);
          book.off[String(day)] = name.value.trim();
          store();
          again();
          preview();
        };
        name.addEventListener('keydown', (e) => e.key === 'Enter' && ok());
        setChildren(box, field('Name of the holiday (optional)', name), button('Save', { size: 'sm', variant: 'primary', onClick: ok }), button('Cancel', { size: 'sm', variant: 'ghost', onClick: again }));
        name.focus();
      } }),
      marked() ? button('Clear this day', { icon: 'eraser', size: 'sm', variant: 'ghost', onClick: () => confirm('Delete all marks of this day?') && (set(list.map((s) => s.id), day, '.'), again()) }) : null);
    return box;
  }
  function counts(): string {
    const n: Record<string, number> = { P: 0, A: 0, L: 0, F: 0, '.': 0 };
    for (const s of list) n[markAt(book, s.id, day)] = (n[markAt(book, s.id, day)] ?? 0) + 1;
    return `${n.P} present, ${n.A} absent, ${n.L} on leave, ${n.F} half day, ${n['.'] + (n.H ?? 0)} not marked`;
  }

  function dayView(): Node[] {
    const line = h('div', { class: 'tk-hint' });
    const shut = !!closed(rules, book, month, day);
    const rowsBox = h('div', { class: 'ar-days', role: 'group', 'aria-label': 'Students' });
    const btns = new Map<string, HTMLButtonElement[]>();
    const sync = (id: string) => btns.get(id)!.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.c === markAt(book, id, day))));
    if (!shut)
      for (const s of list) {
        const four = (['P', 'A', 'L', 'F'] as const).map((c) => h('button', { type: 'button', class: c, dataset: { c, id: s.id }, 'aria-label': `${NAME[c]}: ${s.name}` }, SIGN[c]));
        btns.set(s.id, four);
        rowsBox.append(h('div', { class: 'ar-row' }, h('span', { class: 'n', 'data-no-translate': '' }, s.roll || '–'), h('span', { class: 'who', 'data-no-translate': '' }, s.name), four));
        sync(s.id);
      }
    rowsBox.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-c]');
      if (!b) return;
      const { id, c } = b.dataset as { id: string; c: Code };
      set([id], day, markAt(book, id, day) === c ? '.' : c);
    });
    after = () => {
      btns.forEach((_, id) => sync(id));
      line.textContent = shut ? '' : counts();
    };
    after();
    const go = (n: number) => {
      const d = new Date(+month.slice(0, 4), +month.slice(5, 7) - 1, day + n);
      const m = `${d.getFullYear()}-${two(d.getMonth() + 1)}`;
      day = d.getDate();
      if (m !== month) (month = m), reopen();
      else paint();
    };
    const date = input({ type: 'date', value: `${month}-${two(day)}`, attrs: { 'aria-label': 'Date' }, onChange: (v) => {
      if (!okDate(v)) return;
      day = Number(v.slice(8));
      if (v.slice(0, 7) !== month) (month = v.slice(0, 7)), reopen();
      else paint();
    } });
    return [
      h('div', { class: 'ar-nav' }, button('', { icon: 'chevron-left', title: 'Day before', onClick: () => go(-1) }), h('b', { 'data-no-translate': '' }, dayText(day)), button('', { icon: 'chevron-right', title: 'Next day', onClick: () => go(1) })),
      h('div', { class: 'ar-tools' }, date, `${month}-${two(day)}` === now ? null : button('Today', { size: 'sm', onClick: () => ((month = now.slice(0, 7)), (day = Number(now.slice(8))), reopen()) })),
      dayTools(paint), line, rowsBox,
    ];
  }

  function monthView(): Node[] {
    const n = daysIn(month);
    const cells = new Map<string, HTMLTableCellElement[]>();
    const ends = new Map<string, HTMLTableCellElement[]>();
    const why = Array.from({ length: n }, (_, i) => closed(rules, book, month, i + 1));
    const tools = h('div');
    const again = () => paint();
    const heads = why.map((_, i) => h('button', { type: 'button', 'aria-pressed': 'false', 'aria-label': dayText(i + 1), onClick: () => ((day = i + 1), pickDay()) }, String(i + 1), h('small', { 'data-no-translate': '' }, dayText(i + 1, false))));
    const pickDay = () => {
      heads.forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === day)));
      setChildren(tools, h('div', { style: 'font-weight:600;margin-bottom:6px', 'data-no-translate': '' }, dayText(day)), dayTools(again));
    };
    const foot = why.map(() => h('td', { 'data-no-translate': '' }));
    const paintCell = (id: string, d: number) => {
      const td = cells.get(id)![d - 1];
      const c = markAt(book, id, d);
      td.textContent = why[d - 1] ? '' : SIGN[c];
      td.className = why[d - 1] ? 'x' : `c ${c === '.' ? '' : c}`;
    };
    const paintEnd = (s: Student) => {
      const v = monthSum(s);
      const e = ends.get(s.id)!;
      [v.p, v.a, v.l, v.f].forEach((x, i) => (e[i].textContent = String(x)));
      e[4].textContent = show(v);
      e[4].className = 's' + (low(v) ? ' low' : '');
    };
    const paintFoot = (d: number) => {
      let k = 0;
      let any = false;
      for (const s of list) {
        const c = markAt(book, s.id, d);
        if (c !== '.') any = true;
        k += c === 'P' ? 1 : c === 'F' ? 0.5 : 0;
      }
      foot[d - 1].textContent = any && !why[d - 1] ? String(k) : '';
    };
    const body = h('tbody');
    for (const s of list) {
      const tds = why.map((_, i) => h('td', { dataset: { id: s.id, d: String(i + 1) } }) as HTMLTableCellElement);
      const es = Array.from({ length: 5 }, () => h('td', { class: 's', 'data-no-translate': '' }) as HTMLTableCellElement);
      cells.set(s.id, tds);
      ends.set(s.id, es);
      tds.forEach((_, i) => paintCell(s.id, i + 1));
      paintEnd(s);
      body.append(h('tr', null, h('th', { class: 'nm', scope: 'row', title: s.name, 'data-no-translate': '' }, s.roll ? h('i', null, s.roll) : null, s.name), tds, es));
    }
    why.forEach((_, i) => paintFoot(i + 1));
    const table = h('table', { class: 'ar-grid' },
      h('thead', null, h('tr', null, h('th', { class: 'nm' }, 'Name'), heads.map((b, i) => h('th', { class: why[i] ? 'x' : '' }, b)), ['P', 'A', 'L', '½', '%'].map((x) => h('th', null, x)))),
      body, h('tfoot', null, h('tr', null, h('td', { class: 'nm' }, 'Present'), foot, Array.from({ length: 5 }, () => h('td')))));
    // One stop for the Tab key, arrows inside.
    let focus: HTMLElement | null = null;
    const hold = (td: HTMLElement | null) => {
      if (focus) focus.tabIndex = -1;
      focus = td;
      if (td) td.tabIndex = 0;
    };
    hold(body.querySelector<HTMLElement>('td.c'));
    const mark = (td: HTMLElement, c: Code) => {
      const { id, d } = td.dataset as { id: string; d: string };
      const old = markAt(book, id, +d);
      put(book, id, +d, old === c ? '.' : c, n);
      paintCell(id, +d);
      paintEnd(list.find((s) => s.id === id)!);
      paintFoot(+d);
      store();
      preview();
    };
    body.addEventListener('click', (e) => {
      const td = (e.target as HTMLElement).closest<HTMLElement>('td.c');
      if (!td) return;
      mark(td, brush);
      hold(td);
      td.focus({ preventScroll: true });
    });
    body.addEventListener('keydown', (e) => {
      const td = (e.target as HTMLElement).closest<HTMLElement>('td.c');
      if (!td || e.ctrlKey || e.metaKey || e.altKey) return;
      const step = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
      const c = ({ p: 'P', a: 'A', l: 'L', h: 'F', f: 'F', '2': 'F', delete: '.', backspace: '.', ' ': brush, enter: brush } as Record<string, Code>)[e.key.toLowerCase()];
      if (step) {
        e.preventDefault();
        const row = list.findIndex((s) => s.id === td.dataset.id) + step[0];
        let d = Number(td.dataset.d) + step[1];
        while (why[d - 1] && step[1]) d += step[1];
        const to = list[row] && cells.get(list[row].id)![d - 1];
        if (to?.classList.contains('c')) hold(to), to.focus();
      } else if (c) {
        e.preventDefault();
        if (c === '.' || markAt(book, td.dataset.id!, Number(td.dataset.d)) !== c) mark(td, c);
        // Go down to the next student after a letter.
        if (e.key.length === 1 && e.key !== ' ') {
          const next = list[list.findIndex((s) => s.id === td.dataset.id) + 1];
          const to = next && cells.get(next.id)![Number(td.dataset.d) - 1];
          if (to) hold(to), to.focus();
        }
      }
    });
    after = () => {
      for (const s of list) why.forEach((_, i) => paintCell(s.id, i + 1)), paintEnd(s);
      why.forEach((_, i) => paintFoot(i + 1));
    };
    const kinds: [Code, string, string][] = [['P', 'P', 'Present'], ['A', 'A', 'Absent'], ['L', 'L', 'Leave'], ['F', '½', 'Half day'], ['.', '×', 'Delete']];
    const brushes = kinds.map(([c, s, label]) => h('button', { type: 'button', class: c === '.' ? 'E' : c, 'aria-pressed': String(brush === c), onClick: () => ((brush = c), brushes.forEach((b, i) => b.setAttribute('aria-pressed', String(kinds[i][0] === c)))) }, h('span', { 'data-no-translate': '' }, s), h('small', null, label)));
    const wrap = h('div', { class: 'ar-wrap' }, table);
    pickDay();
    // Start where today is.
    requestAnimationFrame(() => {
      const th = heads[day - 1].parentElement!;
      const name = table.querySelector<HTMLElement>('.nm')!.offsetWidth;
      wrap.scrollLeft = Math.max(0, th.offsetLeft - name - (wrap.clientWidth - name) / 2);
    });
    return [
      h('div', { class: 'ar-brush', role: 'group', 'aria-label': 'Mark with' }, brushes),
      h('div', { class: 'tk-hint' }, 'Choose a letter, then tap the squares. A second tap takes the mark away. Tap a date for the whole day. On a keyboard use the arrows and P, A, L or H for half day.'),
      tools, wrap,
    ];
  }

  function sumView(): Node[] {
    after = null;
    const inside = sessionMonths(month);
    const box = h('div');
    const rows = list.map((s) => ({ s, m: monthSum(s), y: yearSum(s) }));
    const under = rows.filter((r) => low(r.y));
    const all = rows.reduce((a, r) => plus(a, r.m), noSum());
    const draw = () => setChildren(box, h('div', { class: 'tk-table-wrap' }, h('table', { class: 'tk-table' },
      h('thead', null, h('tr', null, ['Name', 'This month', 'Session', 'Present', 'Absent', 'Leave', 'Half days', 'Days counted'].map((x) => h('th', null, x)))),
      h('tbody', null, (onlyLow ? under : rows).map((r) => h('tr', null, h('td', { 'data-no-translate': '' }, [r.s.roll, r.s.name].filter(Boolean).join(' ')), h('td', { class: 'num', 'data-no-translate': '' }, show(r.m)), h('td', { class: 'num' }, low(r.y) ? h('span', { class: 'tk-badge bad', 'data-no-translate': '' }, show(r.y)) : raw(show(r.y))), [r.y.p, r.y.a, r.y.l, r.y.f, r.y.of].map((x) => h('td', { class: 'num' }, x))))))));
    draw();
    const stored = demo ? 1 : months(school, key, inside).length;
    return [
      statGrid([
        { label: 'Class this month', value: show(all) }, { label: 'School days this month', value: heading(rules, book, month) },
        { label: `Under ${rules.low}% in the session`, value: under.length, hint: `${stored} months with entries` },
      ]),
      checkbox(`Only students under ${rules.low}%`, { checked: onlyLow, onChange: (x) => ((onlyLow = x), draw()) }), box,
      h('div', { class: 'tk-hint' }, 'The session runs from April to March. Percent = (present days + half of the half days) x 100 / days counted. Sundays, holidays and days without a mark are not counted.'),
    ];
  }

  const monthTitle = h('b', { 'data-no-translate': '' });
  const cls = classSelect({ value: key, onChange: (k) => ((key = k), saveSet(), reopen()) });
  const note = h('div');
  const tabs = segmented([{ value: 'day', label: 'One day' }, { value: 'month', label: 'Whole month' }, { value: 'sum', label: 'Totals' }], { value: tab, onChange: (t) => ((tab = t as typeof tab), saveSet(), paint()) });
  function paint() {
    monthTitle.textContent = monthName(month, hi);
    setChildren(main, ...(tab === 'day' ? dayView() : tab === 'month' ? monthView() : sumView()));
  }
  function reopen() {
    open();
    before();
    const s = shown(school);
    key = cls.fill(s.people, key, classes(s.people));
    setChildren(note, demoNote(s.demoPeople, () => people.el));
    paint();
    preview();
  }
  const step = (n: number) => {
    month = shiftMonth(month, n);
    day = month === now.slice(0, 7) ? Number(now.slice(8)) : 1;
    reopen();
  };

  // ---------------------------------------------------------------------------
  // Print and Excel
  // ---------------------------------------------------------------------------
  const make = (): Paper => {
    const people = list;
    const warn = [sampleSchool(school)].filter(Boolean);
    if (!people.length && !reg.extra) throw new Error('This class has no students yet. Add them, or choose another class.');
    const name = demo ? className(list[0]) : groupName(key);
    return { doc: registerDoc(people, name, month, book, rules, shown(school).profile, school, reg), text: reg.lang === 'hi' ? 'हि' : people.map((s) => s.name).join(' ') + shown(school).profile.name, warn };
  };
  const out = result(ctx.signal, make);
  const printBox = h('details', { class: 'tk-panel pp-group' });
  const preview = () => {
    if (printBox.open) out.soon();
  };
  const xls = (label: string, fn: () => Promise<void>) => {
    const b = button(label, { icon: 'download', size: 'sm' });
    b.addEventListener('click', () => busy(b, fn));
    return b;
  };
  const widths = [8, 24, ...Array.from({ length: 31 }, () => 4), 8, 8, 8, 9, 12, 8];
  const part = renderOptions([
    { key: 'filled', label: 'What to print', type: 'segmented', options: [{ value: 'yes', label: 'With the marks' }, { value: 'no', label: 'Empty, to fill by hand' }], width: 'full' },
    { key: 'rows', label: 'Lines on a page', type: 'select', options: ['25', '30', '35', '40'] },
    { key: 'extra', label: 'Empty lines at the end', type: 'number', min: 0, max: 200, step: 1 },
    { key: 'lang', label: 'Language of the register', type: 'segmented', options: [{ value: 'en', label: 'English' }, { value: 'hi', label: 'हिन्दी' }] },
    { key: 'colour', label: 'Colour', type: 'color' },
  ], (v) => {
    reg.filled = v.filled === 'yes';
    reg.rows = Number(v.rows);
    reg.extra = Number.isInteger(v.extra) ? Math.min(200, Math.max(0, v.extra)) : 0;
    reg.lang = v.lang;
    reg.colour = v.colour;
    saveSet();
    preview();
  }, { initial: { ...reg, filled: reg.filled ? 'yes' : 'no', rows: String(reg.rows) } }).el;
  setChildren(printBox, h('summary', null, 'Print and Excel'), h('div', { class: 'pp-body' }, part,
    h('div', { class: 'tk-row' },
      xls('This month as Excel file', () => saveExcel([{ name: month, rows: registerRows(list, month, book, rules), widths }], `attendance-${groupName(key) || 'class'}-${month}`.replace(/\s+/g, '-'))),
      xls('Whole session as Excel file', async () => {
        const inside = sessionMonths(month);
        const all: [string, MonthBook][] = demo ? [[month, book]] : months(school, key, inside);
        if (!all.length) return toast('There are no entries in this session yet.');
        const total = [['Roll no', 'Name', ...all.map(([m]) => `${m} %`), 'Present', 'Absent', 'Leave', 'Half days', 'Days counted', 'Percent'],
          ...list.map((s) => {
            const each = all.map(([m, b]) => sum(rules, b, m, s.id));
            // The same sum as on the page, with days in another section of the school.
            const y = yearSum(s);
            const p2 = (v: Sum) => (v.of ? Math.round(pct(v) * 100) / 100 : '');
            return [s.roll, s.name, ...each.map(p2), y.p, y.a, y.l, y.f, y.of, p2(y)];
          })];
        await saveExcel([{ name: 'Session', rows: total, widths: [8, 24] }, ...all.map(([m, b]) => ({ name: m, rows: registerRows(list, m, b, rules), widths }))], `attendance-${groupName(key) || 'class'}-session`.replace(/\s+/g, '-'));
      })),
    out.el));
  printBox.addEventListener('toggle', () => printBox.open && void out.draw());

  // ---------------------------------------------------------------------------
  // Settings
  // ---------------------------------------------------------------------------
  const settings = () => {
    const days = h('div', { class: 'ar-wd', role: 'group', 'aria-label': 'Weekly days off' });
    const names = Array.from({ length: 7 }, (_, i) => new Date(2023, 0, 1 + i).toLocaleDateString(loc, { weekday: 'short' }));
    const change = () => {
      saveSet();
      before();
      paint();
      preview();
    };
    const wd = names.map((n, i) => h('button', { type: 'button', 'data-no-translate': '', 'aria-pressed': String(rules.weekly.includes(i)), onClick: () => {
      rules.weekly = rules.weekly.includes(i) ? rules.weekly.filter((x) => x !== i) : [...rules.weekly, i];
      wd[i].setAttribute('aria-pressed', String(rules.weekly.includes(i)));
      change();
    } }, n));
    days.append(...wd);
    return group('Days off and percent', true,
      h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Weekly days off'), days),
      checkbox('Second and fourth Saturday are off too', { checked: rules.sat24, onChange: (x) => ((rules.sat24 = x), change()) }),
      checkbox('Leave counts as a day missed', { checked: rules.leave, onChange: (x) => ((rules.leave = x), change()) }),
      h('div', { class: 'sc-form' }, field('Mark students under (percent)', numberInput({ value: rules.low, min: 0, max: 100, onInput: (v) => {
        const n = Number(v);
        if (v !== '' && n >= 0 && n <= 100) (rules.low = n), change();
      } }))),
      h('div', { class: 'tk-hint' }, 'CBSE asks for 75 percent attendance for the board exams of class 10 and 12. Other boards and colleges have rules of their own.'));
  };
  const below = h('div', { class: 'tk-col' });
  let people: ReturnType<typeof peopleGroup>;
  function build() {
    people = peopleGroup(school, ctx, { onChange: () => reopen() });
    setChildren(below, printBox, people.el, settings(), profileGroup(school, () => preview()), backupGroup(school, () => {
      rules = cleanAtt(school.get('attset'));
      build();
      reopen();
    }));
    if (!demo) people.el.removeAttribute('open');
  }
  school.onOutside(() => {
    people.refresh();
    reopen();
  });
  // A page left open over night goes on with the new day.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || today() === now) return;
    const was = `${month}-${two(day)}` === now;
    now = today();
    if (was) (month = now.slice(0, 7)), (day = Number(now.slice(8)));
    reopen();
  }, { signal: ctx.signal });

  root.append(stack(storageNote(school), h('div', { class: 'ar' },
    note, panel({}, h('div', { class: 'ar-top' }, field('Class', cls.el), h('div', { class: 'ar-nav' }, button('', { icon: 'chevron-left', title: 'Month before', onClick: () => step(-1) }), monthTitle, button('', { icon: 'chevron-right', title: 'Next month', onClick: () => step(1) })), tabs)),
    panel({}, main), below)));
  open();
  build();
  reopen();
};
export default mount;
