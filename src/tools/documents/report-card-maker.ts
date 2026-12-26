/** Report cards for a school's own exams: marks by student, by subject or from a table; total, grade, rank, remarks. */
import type { ToolMount } from '../types';
import { renderOptions, type OptionSpec } from '../../lib/options';
import { h, stack, panel, button, busy, checkbox, field, input, numberInput, segmented, select, setChildren, setSelectOptions, textarea, toast, debounce, dropzone, notice, copyText } from '../../lib/ui';
import { injectStyle } from '../utilities/_kit';
import { group, jump, looks, paperStyle, rebuild, result, type Paper } from './_papers-shell';
import { School, classLabel, fileTable, groupsOf, local, mergePeople, numberIn, okDate, parseTable, saveExcel, sessionMonths, str, today, toTsv, type Student } from './_school-core';
import { cleanAtt, sessionSums } from './_school-att';
import { PLANS, SCALES, autoRemark, classOf, cleanBooks, demoBook, followClass, foreign, held, markOf, markTable, newBook, n2, readMark, readTable, setMark, studentsOf, work, type Book, type Mark, type Result } from './_school-marks';
import { listDoc, outcome, reportDoc, say, type ReportStyle } from './_school-report';
import { backupGroup, classSelect, demoNote, hindiPage, peopleGroup, profileGroup, raw, sampleSchool, schoolStyle, shown, storageNote } from './_school-ui';

interface State extends ReportStyle {
  cur: string;
  out: 'cards' | 'list';
  mode: 'student' | 'subject' | 'table';
}
const LOOKS = [{ id: 'classic', label: 'Table' }, { id: 'band', label: 'Colour band' }, { id: 'frame', label: 'Frame' }, { id: 'light', label: 'Light' }];
function clean(x: any, hi: boolean): State {
  const s: State = { cur: '', out: 'cards', mode: 'student', look: 'classic', lang: hi ? 'hi' : 'en', colour: '#1f4e79', photo: true, scale: true, parent: true, note: true, teacher: '', next: '', pass: '', comp: '', fail: '', issued: '' };
  if (!x || typeof x !== 'object') return s;
  if (LOOKS.some((l) => l.id === x.look)) s.look = x.look;
  if (['en', 'hi', 'both'].includes(x.lang)) s.lang = x.lang;
  if (['student', 'subject', 'table'].includes(x.mode)) s.mode = x.mode;
  if (/^#[0-9a-f]{6}$/i.test(x.colour)) s.colour = x.colour;
  for (const k of ['photo', 'scale', 'parent', 'note'] as const) if (typeof x[k] === 'boolean') s[k] = x[k];
  for (const k of ['cur', 'teacher', 'next', 'pass', 'comp', 'fail', 'issued'] as const) s[k] = str(x[k], 80);
  if (s.issued && !okDate(s.issued)) s.issued = '';
  return s;
}

const mount: ToolMount = async (root, ctx) => {
  paperStyle();
  schoolStyle();
  injectStyle('school-report', `
.rc-scroll{overflow-x:auto;border-radius:14px;background:var(--surface-2);padding:8px}
.rc-t{border-collapse:separate;border-spacing:4px 4px;width:100%}
.rc-t th{font-weight:600;font-size:.88rem;line-height:1.25;color:var(--text-2);text-align:center;padding:2px 4px;min-width:64px}
.rc-t th:first-child,.rc-t td:first-child{text-align:left;min-width:112px}
.rc-t td:first-child{font-weight:600;padding-right:6px;overflow-wrap:anywhere}
.rc-t .tk-input{height:44px;padding:0 6px;text-align:center;min-width:58px;background:var(--surface)}
.rc-t td:first-child .tk-input{text-align:left;padding:0 10px;min-width:130px}
.rc-t th .tk-input{min-width:100px}
.rc-t .sum{text-align:center;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap;padding:0 6px}
.rc-t .bad{color:var(--danger)}
.tk-input.rc-wrong{border-color:var(--danger);background:var(--danger-soft)}
.rc-list{display:flex;flex-direction:column;max-height:520px;overflow:auto;border-radius:14px;background:var(--surface-2);padding:4px 8px}
.rc-list label{display:grid;grid-template-columns:34px minmax(0,1fr) minmax(84px,.42fr);gap:8px;align-items:center;min-height:52px}
.rc-list.wide label{grid-template-columns:34px minmax(0,1fr) minmax(0,1.5fr)}
.rc-list label>span:first-child{color:var(--text-2);text-align:right;font-variant-numeric:tabular-nums}
.rc-list .tk-input{background:var(--surface);text-align:center}
.rc-list.wide .tk-input{text-align:left}
.rc-nav{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;gap:8px}
`);
  const hi = hindiPage();
  const school = await School.load(ctx.signal);
  if (ctx.signal.aborted) return;
  let st = clean(school.get('report'), hi);
  let books = cleanBooks((school.get('marks') as any)?.books);
  /** Exams and subjects set up while only the sample was there. */
  let proto = cleanBooks([(school.get('report') as any)?.proto])[0];
  let demo = false;
  let book!: Book;
  let one = '';
  let active = '';

  const people = () => shown(school).people;
  const mine = (): Student[] => (demo ? people() : studentsOf(book, people()));
  /** Take the book that is open, or start one for the first class. */
  function choose() {
    const now = shown(school);
    demo = now.demoPeople;
    if (demo) {
      book = demoBook(hi, now.people, proto);
      return;
    }
    const b = books.find((x) => x.id === st.cur) ?? books[0];
    if (b) book = b;
    else {
      book = newBook(groupsOf(now.people)[0].key, hi, proto);
      books.push(book);
    }
    st.cur = book.id;
  }
  let dirty = false;
  const flush = () => {
    if (!dirty) return;
    dirty = false;
    if (demo) proto = { ...structuredClone(book), id: 'proto', marks: {}, areaGrades: {}, present: {}, remarks: {}, days: 0 };
    else void school.put('marks', { books });
    void school.put('report', { ...st, proto });
  };
  const saveSoon = debounce(flush, 400);
  addEventListener('pagehide', flush, { signal: ctx.signal });

  let results: Result[] = [];
  const make = (look = st.look): Paper => {
    const list = mine();
    if (!list.length) throw new Error('This class has no students yet. Add them, or choose another class.');
    if (!book.subjects.length) throw new Error('Add at least one subject.');
    results = work(book, list);
    const chosen = one ? results.filter((r) => r.s.id === one) : results;
    const profile = shown(school).profile;
    const style = { ...st, look };
    const doc = st.out === 'list' ? listDoc(results, book, profile, style) : reportDoc(chosen, book, results, profile, school, style, demo);
    const missing = results.filter((r) => r.state === 'missing');
    const none = results.filter((r) => r.state === 'none');
    const names = (l: Result[]) => l.slice(0, 5).map((r) => r.s.name).join(', ') + (l.length > 5 ? ' …' : '');
    const warn = [
      sampleSchool(school),
      missing.length && `Some marks are missing, so there is no result and no rank yet for: ${names(missing)}.`,
      none.length && none.length < results.length && `No marks yet: ${names(none)}.`,
      none.length === results.length && 'No marks have been entered for this class yet.',
      Object.values(book.present).some((d) => d > book.days) && book.days > 0 && 'Somebody has more days present than there were school days.',
    ].filter(Boolean) as string[];
    return { doc, warn, text: st.lang === 'en' ? list.map((s) => s.name).join(' ') + profile.name : 'हि' };
  };
  const out = result(ctx.signal, make);
  const loaded = new Set<string>();
  async function draw() {
    const need = st.photo && !demo ? mine().filter((s) => s.photo && !school.image(s) && !loaded.has(s.id)) : [];
    if (need.length) {
      await school.loadPhotos(need, ctx.signal);
      need.forEach((s) => loaded.add(s.id));
    }
    if (!ctx.signal.aborted) out.soon();
  }
  const thumbs = looks(LOOKS, st.look, (id) => {
    const l = work(book, mine());
    return reportDoc([l.find((r) => r.s.id === one) ?? l[0]], book, l, shown(school).profile, school, { ...st, look: id }, demo);
  }, (id) => ((st.look = id), changed()));
  function changed(entry = false) {
    dirty = true;
    saveSoon();
    void draw();
    if (!entry) thumbs.soon();
  }

  // ---------------------------------------------------------------------------
  // Marks
  // ---------------------------------------------------------------------------
  const entry = h('div', { class: 'tk-col' });
  let focused: HTMLInputElement | null = null;
  /** An input for one mark. Wrong input stays visible and is not counted. */
  function cell(s: Student, i: number, j: number, after: () => void): HTMLInputElement {
    const el = input({ value: String(markOf(book, s.id, i, j) ?? ''), attrs: { inputmode: 'decimal', autocomplete: 'off', enterkeyhint: 'next', 'aria-label': `${s.name}, ${book.subjects[i].name}, ${book.parts[j]}` } });
    const take = () => {
      const m = readMark(el.value);
      const max = book.subjects[i].max[j]!;
      const ok = m !== undefined && !(typeof m === 'number' && m > max);
      el.classList.toggle('rc-wrong', !ok);
      el.title = ok ? '' : `Enter a number up to ${max}, AB or EX.`;
      setMark(book, s.id, i, j, ok ? (m as Mark) : null);
      after();
      changed(true);
    };
    el.addEventListener('input', take);
    el.addEventListener('focus', () => ((focused = el), el.select()));
    el.addEventListener('change', () => el.classList.contains('rc-wrong') && toast(el.title, 'error', 3000));
    el.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      const all = [...entry.querySelectorAll<HTMLInputElement>('input[data-c]')].filter((x) => x.dataset.c === el.dataset.c);
      all[all.indexOf(el) + (e.key === 'ArrowUp' ? -1 : 1)]?.focus();
    });
    el.dataset.c = String(j);
    return el;
  }
  /** Keys for letters, because the phone shows only numbers for these fields. */
  const letterKeys = () => {
    const key = (label: string, v: string) =>
      button(label, { size: 'sm', attrs: { onPointerdown: (e: Event) => e.preventDefault() }, onClick: () => {
        if (!focused?.isConnected) return toast('Tap a field for marks first.');
        focused.value = v;
        focused.dispatchEvent(new Event('input'));
        const all = [...entry.querySelectorAll<HTMLInputElement>('input[data-c]')].filter((x) => x.dataset.c === focused!.dataset.c);
        all[all.indexOf(focused) + 1]?.focus();
      } });
    return h('div', { class: 'tk-row' }, key('AB (absent)', 'AB'), key('EX (exempt)', 'EX'));
  };
  function byStudent(): Node[] {
    const list = mine();
    if (!list.some((s) => s.id === active)) active = list[0]?.id ?? '';
    const at = list.findIndex((s) => s.id === active);
    const s = list[at];
    if (!s) return [h('div', { class: 'tk-hint' }, 'This class has no students yet. Add them, or choose another class.')];
    const go = (n: number) => ((active = list[(n + list.length) % list.length].id), paint());
    const pick = select(list.map((x) => ({ value: x.id, label: [x.roll, x.name].filter(Boolean).join(' ') })), { value: active, onChange: (id) => ((active = id), paint()), attrs: { 'aria-label': 'Student', 'data-no-translate': '' } });
    const totals = book.subjects.map(() => h('td', { class: 'sum' }));
    const line = h('div', { style: 'font-weight:600' });
    const sums = () => {
      const r = work(book, mine()).find((x) => x.s.id === s.id)!;
      r.rows.forEach((q, i) => {
        totals[i].textContent = q.max ? `${q.got}/${q.max} ${q.grade}` : '';
        totals[i].className = 'sum' + (q.failed ? ' bad' : '');
      });
      setChildren(line, r.max ? [raw(`${r.got} / ${r.max}, ${r.pct.toFixed(2)}%${r.grade ? `, ${r.grade.grade}` : ''}, `), h('span', null, { pass: 'Passed', comp: 'Compartment', fail: 'Not passed', missing: 'Marks missing', none: 'No marks' }[r.state]), r.rank ? [', ', h('span', null, `rank ${r.rank}`)] : null] : '');
    };
    const table = h('table', { class: 'rc-t' },
      h('thead', null, h('tr', null, h('th', null, 'Subject'), book.parts.map((p) => h('th', null, raw(p))), h('th', null, 'Total'))),
      h('tbody', null, book.subjects.map((x, i) => h('tr', null, h('td', null, raw(x.name)), book.parts.map((_, j) => h('td', null, x.max[j] === null ? '–' : cell(s, i, j, sums), x.max[j] === null ? null : h('div', { class: 'tk-hint', style: 'text-align:center;font-size:.8rem', 'data-no-translate': '' }, `/ ${x.max[j]}`))), totals[i]))));
    sums();
    return [
      h('div', { class: 'rc-nav' }, button('', { icon: 'chevron-left', title: 'Student before', onClick: () => go(at - 1) }), pick, button('', { icon: 'chevron-right', title: 'Next student', onClick: () => go(at + 1) })),
      h('div', { class: 'rc-scroll' }, table), line, letterKeys(),
      h('div', { class: 'sc-form' },
        book.areas.map((a, i) => field(a, input({ value: book.areaGrades[s.id]?.[i] ?? '', attrs: { maxlength: 20 }, onInput: (v) => (((book.areaGrades[s.id] ??= [])[i] = v), changed(true)) }))),
        field('Days present', numberInput({ value: book.present[s.id] ?? '', min: 0, max: 400, onInput: (v) => setPresent(s.id, v) })),
        field('Remark', input({ value: book.remarks[s.id] ?? '', attrs: { maxlength: 300 }, onInput: (v) => ((book.remarks[s.id] = v), changed(true)) }), undefined, 'wide')),
    ];
  }
  function setPresent(id: string, v: string) {
    const n = numberIn(v);
    if (n >= 0 && n <= 400) book.present[id] = n;
    else delete book.present[id];
    changed(true);
  }
  let col = '0|0';
  function bySubject(): Node[] {
    const list = mine();
    const opts = [
      ...book.subjects.flatMap((x, i) => book.parts.flatMap((p, j) => (x.max[j] === null ? [] : [{ value: `${i}|${j}`, label: `${x.name}${book.parts.length > 1 ? `, ${p}` : ''} (${x.max[j]})` }]))),
      ...book.areas.map((a, i) => ({ value: `a|${i}`, label: a })),
      { value: 'days', label: 'Days present' }, { value: 'remark', label: 'Remark' },
    ];
    if (!opts.some((o) => o.value === col)) col = opts[0].value;
    const line = (s: Student, el: HTMLElement) => h('label', null, h('span', { 'data-no-translate': '' }, s.roll || '–'), h('span', { 'data-no-translate': '' }, s.name), el);
    const [a, b2] = col.split('|');
    const free = (value: string, set: (v: string) => void, attrs = {}) => {
      const el = input({ value, attrs: { 'data-c': 'x', enterkeyhint: 'next', ...attrs }, onInput: set });
      el.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        const all = [...entry.querySelectorAll<HTMLInputElement>('input[data-c]')];
        all[all.indexOf(el) + 1]?.focus();
      });
      return el;
    };
    const rows = list.map((s) =>
      line(s, col === 'days' ? free(String(book.present[s.id] ?? ''), (v) => setPresent(s.id, v), { inputmode: 'decimal' })
        : col === 'remark' ? free(book.remarks[s.id] ?? '', (v) => ((book.remarks[s.id] = v), changed(true)), { maxlength: 300 })
          : a === 'a' ? free(book.areaGrades[s.id]?.[+b2] ?? '', (v) => (((book.areaGrades[s.id] ??= [])[+b2] = v), changed(true)), { maxlength: 20 })
            : cell(s, +a, +b2, () => undefined)));
    return [
      field('Subject', select(opts, { value: col, onChange: (v) => ((col = v), paint()) })),
      col === 'days' ? field('School days in all', numberInput({ value: book.days || '', min: 0, max: 400, onInput: (v) => ((book.days = Math.min(400, Math.max(0, numberIn(v) || 0))), changed(true)) })) : (null as any),
      h('div', { class: 'rc-list' + (col === 'remark' ? ' wide' : '') }, rows),
      /^\d/.test(col) ? letterKeys() : (null as any),
      h('div', { class: 'tk-hint' }, 'Enter moves to the next student.'),
    ];
  }
  function byTable(): Node[] {
    let rows: string[][] = [];
    const msg = h('div', { class: 'tk-col', style: 'gap:8px' });
    const own = checkbox('Use the columns of this table as subjects, as one exam', { onChange: () => look() });
    const go = button('Put the marks in', { variant: 'primary', icon: 'check', disabled: true, onClick: async () => {
      const keep = structuredClone(book);
      try {
        // The school days of the sample must not end up on real cards.
        if (demo) book.days = 0;
        const r = readTable(book, rows, demo ? [] : mine(), own.input.checked);
        if (r.added.length) {
          mergePeople(school.people, r.added);
          await school.savePeople();
        }
        if (demo) {
          // The first real list: the sample goes away and this table starts the class.
          const g = groupsOf(shown(school).people)[0];
          book = { ...book, id: newBook('', hi).id, key: g.key };
          const ids = new Set(school.people.map((s) => s.id));
          for (const m of [book.marks, book.areaGrades, book.present, book.remarks] as Record<string, unknown>[]) for (const k of Object.keys(m)) if (!ids.has(k)) delete m[k];
          books.push(book);
          st.cur = book.id;
          demo = false;
        }
        st.mode = 'student';
        dirty = true;
        flush();
        build();
        data();
        toast(`${r.n} students read`, 'info', 3000);
      } catch (e: any) {
        Object.assign(book, keep);
        setChildren(msg, notice(e?.message ?? String(e), 'error'));
      }
    } });
    const ta = textarea({ rows: 8, mono: true, placeholder: 'Roll no, Name, Hindi, English, Maths', onInput: debounce((t: string) => ((rows = parseTable(t)), first()), 250) });
    ta.style.whiteSpace = 'pre';
    ta.style.overflowX = 'auto';
    const first = () => {
      own.input.checked = rows.length > 0 && (demo ? foreign({ ...structuredClone(book), marks: {} }, rows) : foreign(book, rows));
      look();
    };
    const look = () => {
      go.disabled = true;
      if (!rows.length) return setChildren(msg);
      try {
        // A trial run on a copy.
        const r = readTable(structuredClone(book), rows, demo ? [] : mine(), own.input.checked);
        go.disabled = false;
        const lines = [...r.problems.slice(0, 6), ...(r.problems.length > 6 ? [`${r.problems.length - 6} more problems in the table.`] : []), ...(r.unused.length ? [`These columns are not used: ${r.unused.join(', ')}.`] : [])];
        setChildren(msg,
          h('div', null, h('b', null, `${r.n} students read`), r.added.length ? [', ', h('span', null, `${r.added.length} of them are new and will be added to your list`)] : null),
          r.subjects.length ? h('div', null, 'Subjects: ', raw(r.subjects.join(', '))) : null,
          own.input.checked && Object.keys(book.marks).length && !demo ? notice('The marks entered so far for this class are replaced.', 'warn') : null,
          lines.length ? notice(h('ul', { class: 'sc-msgs' }, lines.map((x) => h('li', null, x))), 'warn') : null);
      } catch (e: any) {
        setChildren(msg, notice(e?.message ?? String(e), 'error'));
      }
    };
    const table = () => markTable(book, mine());
    return [
      h('div', null, 'Paste a table from Excel with one column for each subject. Or take the empty table of this class, fill it in Excel and open it here.'),
      h('div', { class: 'tk-row' },
        button('Table of this class for Excel', { icon: 'download', size: 'sm', onClick: () => void saveExcel([{ name: 'Marks', rows: table(), widths: [8, 13, 24] }], 'marks') }),
        button('Copy this table', { icon: 'copy', size: 'sm', onClick: async () => (await copyText(toTsv(local(table()))), toast('Copied to clipboard')) })),
      dropzone({ accept: '.csv,.txt,.tsv,.xlsx,.xls,.ods', compact: true, paste: false, label: 'Choose a CSV or Excel file', hint: 'Files stay on your device', onFiles: async ([f]) => {
        try {
          rows = await fileTable(f);
          ta.value = toTsv(rows);
          first();
        } catch (e: any) {
          setChildren(msg, notice(e?.message ?? String(e), 'error'));
        }
      } }),
      field('Mark table', ta), own, msg, h('div', { class: 'tk-row' }, go),
    ];
  }
  function paint() {
    focused = null;
    setChildren(entry,
      segmented([{ value: 'student', label: 'By student' }, { value: 'subject', label: 'By subject' }, { value: 'table', label: 'From a table' }], { value: st.mode, onChange: (m) => ((st.mode = m as State['mode']), paint(), changed(true)) }),
      ...(st.mode === 'student' ? byStudent() : st.mode === 'subject' ? bySubject() : byTable()));
  }

  // ---------------------------------------------------------------------------
  // Exams and subjects
  // ---------------------------------------------------------------------------
  const setup = h('div', { class: 'tk-col' });
  function paintSetup() {
    const again = () => (paintSetup(), paint(), changed());
    const has = (test: (rows: Mark[][]) => boolean) => !demo && Object.values(book.marks).some((m) => m && test(m));
    const sure = (yes: boolean) => !yes || confirm('Marks are already entered there. Delete them?');
    const eachMarks = (fn: (rows: Mark[][]) => void) => Object.values(book.marks).forEach((m) => m && fn(m));
    setChildren(setup,
      field('Start with', select([{ value: '', label: 'Choose…' }, ...PLANS.map((p) => ({ value: p.id, label: p.label }))], { onChange: (id) => {
        const p = PLANS.find((x) => x.id === id);
        if (!p) return;
        if (!sure(has(() => true))) return paintSetup();
        book.parts = p.parts(st.lang === 'hi');
        book.subjects.forEach((s) => (s.max = [...p.max]));
        book.marks = {};
        if (demo) Object.assign(book, demoBook(hi, people(), book));
        again();
      } }), 'All exams and highest marks can be changed below.'),
      h('div', { class: 'rc-scroll' }, h('table', { class: 'rc-t' },
        h('thead', null, h('tr', null, h('th', null, 'Subject'),
          book.parts.map((p, j) => h('th', null,
            input({ value: p, attrs: { maxlength: 40, 'aria-label': 'Name of the exam' }, onInput: (v) => ((book.parts[j] = v), changed()), onChange: () => paint() }),
            book.parts.length > 1 ? button('', { icon: 'trash', size: 'sm', variant: 'ghost', title: 'Remove this exam', onClick: () => {
              if (!sure(has((m) => m.some((r) => r?.[j] !== null && r?.[j] !== undefined)))) return;
              book.parts.splice(j, 1);
              book.subjects.forEach((s) => s.max.splice(j, 1));
              eachMarks((m) => m.forEach((r) => r?.splice(j, 1)));
              again();
            } }) : null)),
          h('th', null, 'Counts in the total'), h('th'))),
        h('tbody', null, book.subjects.map((s, i) => h('tr', null,
          h('td', null, input({ value: s.name, attrs: { maxlength: 60, 'aria-label': 'Subject' }, onInput: (v) => ((s.name = v), changed()), onChange: () => paint() })),
          book.parts.map((_, j) => h('td', null, input({ value: String(s.max[j] ?? ''), placeholder: '–', attrs: { inputmode: 'decimal', 'aria-label': 'Highest marks' }, onChange: (v, e) => {
            const n = numberIn(v);
            const ok = v.trim() === '' || (n >= 1 && n <= 1000);
            (e.target as HTMLElement).classList.toggle('rc-wrong', !ok);
            if (!ok) return toast('Enter the highest marks, from 1 to 1,000, or leave the field empty.', 'error', 3500);
            s.max[j] = v.trim() === '' ? null : n;
            const over = Object.entries(book.marks).filter(([, m]) => typeof m?.[i]?.[j] === 'number' && (m[i][j] as number) > (s.max[j] ?? Infinity)).length;
            if (over) toast(`${over} marks are now above the highest marks. Check them.`, 'error', 5000);
            paint();
            changed();
          } }))),
          h('td', { style: 'text-align:center' }, (() => {
            const c = checkbox('', { checked: !s.extra, onChange: (x) => ((s.extra = !x), paint(), changed()) });
            c.input.setAttribute('aria-label', 'Counts in the total');
            return c;
          })()),
          h('td', null, h('div', { style: 'display:flex' },
            i ? button('', { icon: 'arrow-up', size: 'sm', variant: 'ghost', title: 'Move up', onClick: () => {
              const swap = <T>(a: T[]) => ([a[i - 1], a[i]] = [a[i], a[i - 1]]);
              swap(book.subjects);
              eachMarks((m) => m.length > i && swap(m));
              again();
            } }) : null,
            button('', { icon: 'trash', size: 'sm', variant: 'ghost', title: 'Remove this subject', onClick: () => {
              if (!sure(has((m) => !!m[i]?.some((x) => x !== null)))) return;
              book.subjects.splice(i, 1);
              eachMarks((m) => m.splice(i, 1));
              again();
            } })))))))),
      h('div', { class: 'tk-row' },
        button('Add subject', { icon: 'plus', size: 'sm', onClick: () => {
          if (book.subjects.length >= 25) return toast('This list is full.');
          book.subjects.push({ name: '', max: book.subjects.at(-1)?.max.slice() ?? book.parts.map(() => 100), extra: false });
          again();
          setup.querySelectorAll<HTMLInputElement>('tbody td:first-child input').item(book.subjects.length - 1)?.focus();
        } }),
        button('Add exam or part', { icon: 'plus', size: 'sm', onClick: () => {
          if (book.parts.length >= 10) return toast('This list is full.');
          book.parts.push(hi ? `परीक्षा ${book.parts.length + 1}` : `Exam ${book.parts.length + 1}`);
          book.subjects.forEach((s) => s.max.push(100));
          eachMarks((m) => m.forEach((r) => r?.push(null)));
          again();
        } })),
      h('div', { class: 'tk-hint' }, 'Leave the highest marks empty where a subject has no such exam. An exam without any marks yet is not counted.'));
  }

  // ---------------------------------------------------------------------------
  // The form
  // ---------------------------------------------------------------------------
  const form = h('div', { class: 'pp-form' });
  const note = h('div');
  const cls = classSelect({ value: '', onChange: (k) => ((book.key = k), (one = ''), data()) });
  const who = select([], { onChange: (id) => ((one = id), changed()) });
  const which = h('div');
  let peopleBox: ReturnType<typeof peopleGroup>;
  function data() {
    const now = shown(school);
    if (now.demoPeople !== demo) {
      // The first student was added, or the last one removed.
      flush();
      choose();
      build();
    }
    // A class that was renamed or deleted leaves its marks without students.
    if (!demo && followClass(book, now.people)) dirty = true;
    const groups = groupsOf(now.people);
    setChildren(which,
      !demo && books.length > 1
        ? field('Report cards', select(books.map((b) => ({ value: b.id, label: [classOf(b), b.title].filter(Boolean).join(', ') })), { value: book.id, onChange: (id) => {
            flush();
            st.cur = id;
            one = '';
            choose();
            build();
            data();
          }, attrs: { 'data-no-translate': '' } })) : null);
    cls.fill(now.people, book.key);
    if (!demo && cls.el.value !== book.key) {
      if (Object.keys(book.marks).length) {
        // Keep showing the old class; its students are gone from the list.
        setSelectOptions(cls.el, [{ value: book.key, label: classLabel(classOf(book)) || 'No class given' }, ...groups.map((g) => ({ value: g.key, label: `${classLabel(g.name)} (${g.n})` }))]);
        cls.el.value = book.key;
      } else book.key = cls.el.value;
    }
    const list = mine();
    setSelectOptions(who, [{ value: '', label: `All of them (${list.length})` }, ...list.map((s) => ({ value: s.id, label: [s.roll, s.name].filter(Boolean).join(' ') }))]);
    if (!list.some((s) => s.id === one)) one = '';
    who.value = one;
    setChildren(note, demoNote(now.demoPeople, () => peopleBox.el));
    loaded.clear();
    paint();
    changed();
  }
  const build = () => rebuild(form, fill);
  function fill() {
    const part = (specs: OptionSpec[], from: Record<string, any>, set: (k: string, v: any) => void) => renderOptions(specs, (vals, key) => (set(key, vals[key]), changed()), { initial: from }).el;
    const own = (k: string, v: any) => ((st as any)[k] = v);
    const rules = (k: string, v: any) => {
      (book.rules as any)[k] = typeof v === 'number' ? (Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : 0) : k === 'dense' ? v === 'yes' : v;
      if (st.mode === 'student') paint();
    };
    peopleBox = peopleGroup(school, ctx, { onChange: () => data() });
    paintSetup();
    const areas = textarea({ rows: 4, value: book.areas.join('\n') });
    areas.addEventListener('change', () => {
      const next = areas.value.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 12);
      if (next.length !== book.areas.length) {
        // Grades follow the name of their area.
        const from = next.map((a) => book.areas.indexOf(a));
        for (const [id, g] of Object.entries(book.areaGrades)) book.areaGrades[id] = from.map((i) => (i < 0 ? '' : (g[i] ?? '')));
      }
      book.areas = next;
      paint();
      changed();
    });
    const scaleBox = h('div', { class: 'tk-col' });
    const paintScale = () => setChildren(scaleBox,
      field('Start with', select([{ value: '', label: 'Choose…' }, ...Object.entries(SCALES).map(([v, x]) => ({ value: v, label: x.label }))], { onChange: (id) => id && ((book.scale = SCALES[id].rows(st.lang === 'hi')), paintScale(), paint(), changed()) })),
      h('div', { class: 'rc-scroll' }, h('table', { class: 'rc-t' },
        h('thead', null, h('tr', null, h('th', null, 'From percent'), h('th', null, 'Grade'), h('th', null, 'Meaning (optional)'), h('th'))),
        h('tbody', null, book.scale.map((g, i) => h('tr', null,
          h('td', null, input({ value: String(g.from), attrs: { inputmode: 'decimal', 'aria-label': 'From percent' }, onInput: (v) => {
            const n = numberIn(v);
            if (n >= 0 && n <= 100) (g.from = n), paint(), changed();
          } })),
          h('td', null, input({ value: g.grade, attrs: { maxlength: 12, 'aria-label': 'Grade' }, onInput: (v) => ((g.grade = v), changed()) })),
          h('td', null, input({ value: g.word, attrs: { maxlength: 40, 'aria-label': 'Meaning (optional)' }, onInput: (v) => ((g.word = v), changed()) })),
          h('td', null, button('', { icon: 'trash', size: 'sm', variant: 'ghost', title: 'Remove', onClick: () => (book.scale.length > 1 && book.scale.splice(i, 1), paintScale(), paint(), changed()) }))))))),
      h('div', null, button('Add grade', { icon: 'plus', size: 'sm', onClick: () => (book.scale.length < 15 && book.scale.push({ from: 0, grade: '', word: '' }), paintScale(), changed()) })));
    paintScale();
    const taken = button('Take days from the attendance register', { icon: 'calendar', size: 'sm' });
    taken.addEventListener('click', () => {
      const list = mine();
      const year = /^(\d{4})/.exec(shown(school).profile.session)?.[1];
      const inside = sessionMonths(year ? `${year}-04` : today().slice(0, 7));
      const sums = sessionSums(school, inside, cleanAtt(school.get('attset')), list);
      const most = Math.max(0, ...[...sums.values()].map((s) => s.of));
      if (demo || !most) return toast('The attendance register has no entries for this class in this session.', 'error', 4000);
      book.days = most;
      for (const [id, s] of sums) if (s.of) book.present[id] = n2(s.got);
      paint();
      build();
      changed();
      toast('Days are filled in');
    });
    setChildren(form,
      panel('Report cards for', note, which,
        h('div', { class: 'sc-form' }, field('Class', cls.el), field('Who', who), field('Title', input({ value: book.title, attrs: { maxlength: 100 }, onInput: (v) => ((book.title = v), changed()) }), undefined, 'wide')),
        demo ? null : h('div', { class: 'tk-row' },
          button('New exam or class', { icon: 'plus', size: 'sm', onClick: () => {
            flush();
            const used = new Set(books.map((b) => b.key));
            const g = groupsOf(shown(school).people);
            book = newBook((g.find((x) => !used.has(x.key)) ?? g.find((x) => x.key === book.key) ?? g[0]).key, hi, book);
            books.push(book);
            st.cur = book.id;
            one = '';
            build();
            data();
            toast('The subjects were copied. Choose the class and enter the marks.', 'info', 4000);
          } }),
          button('Delete these marks', { icon: 'trash', size: 'sm', variant: 'ghost', onClick: () => {
            if (!confirm('Delete the marks, remarks and settings of this report card for the whole class?')) return;
            books = books.filter((b) => b !== book);
            st.cur = '';
            choose();
            dirty = true;
            flush();
            build();
            data();
          } })),
        jump()),
      profileGroup(school, () => data()),
      peopleBox.el,
      group('Exams and subjects', false, setup),
      group('Marks', false, entry),
      group('Attendance, remarks and other areas', true,
        field('Areas without marks, one in each line', areas, 'For example discipline, art or sport, with a grade such as A, B or C.'),
        field('School days in all', numberInput({ value: book.days || '', min: 0, max: 400, onInput: (v) => ((book.days = Math.min(400, Math.max(0, numberIn(v) || 0))), changed()) })),
        h('div', { class: 'tk-row' }, taken,
          button('Fill empty remarks from the result', { icon: 'sparkles', size: 'sm', onClick: () => {
            for (const r of work(book, mine())) if (!book.remarks[r.s.id]?.trim()) {
              const t = autoRemark(r, st.lang === 'hi');
              if (t) book.remarks[r.s.id] = t;
            }
            paint();
            changed();
          } }))),
      group('Pass, grace and rank', true,
        part([
          { key: 'pass', label: 'Percent needed to pass', type: 'number', min: 0, max: 100 },
          { key: 'comp', label: 'Compartment for up to this many failed subjects', type: 'number', min: 0, max: 25, hint: '0 = no compartment, one failed subject means not passed.' },
          { key: 'round', label: 'Round the percent to a whole number before pass and grade are read', type: 'checkbox', width: 'full', hint: 'So 26 of 80, which is 32.5 percent, counts as 33.' },
          { key: 'each', label: 'Every exam or part has to be passed too, such as theory and practical', type: 'checkbox', width: 'full' },
          { key: 'grace', label: 'Grace marks for each student, at most', type: 'number', min: 0, max: 100, hint: 'Given only where they are enough to pass a subject, the smallest shortage first. Not for a subject missed as absent.' },
          { key: 'graceSubjects', label: 'In at most this many subjects', type: 'number', min: 0, max: 25, showIf: (v) => v.grace > 0 },
          { key: 'graceAdd', label: 'Add grace marks to the total', type: 'checkbox', width: 'full', showIf: (v) => v.grace > 0 },
          { key: 'rank', label: 'Show the rank in class', type: 'checkbox', width: 'full' },
          { key: 'rankPassed', label: 'Rank only those who passed', type: 'checkbox', width: 'full', showIf: (v) => v.rank },
          { key: 'dense', label: 'After two students on rank 1 comes', type: 'segmented', options: [{ value: 'no', label: 'Rank 3' }, { value: 'yes', label: 'Rank 2' }], showIf: (v) => v.rank },
        ], { ...book.rules, dense: book.rules.dense ? 'yes' : 'no' }, rules),
        part([{ key: 'pass', label: 'Word for passed', type: 'text', placeholder: say('pass', st.lang) }, { key: 'comp', label: 'Word for compartment', type: 'text', placeholder: say('comp', st.lang) }, { key: 'fail', label: 'Word for not passed', type: 'text', placeholder: say('fail', st.lang) }, { key: 'next', label: 'Promoted to class (optional)', type: 'text' }], st, own)),
      group('Grades', true, scaleBox),
      group('Look and page', false,
        segmented([{ value: 'cards', label: 'Report cards' }, { value: 'list', label: 'Result list of the class' }], { value: st.out, onChange: (v) => ((st.out = v as State['out']), changed()) }),
        thumbs.el,
        part([
          { key: 'lang', label: 'Language of the card', type: 'segmented', options: [{ value: 'en', label: 'English' }, { value: 'hi', label: 'हिन्दी' }, { value: 'both', label: 'Both' }] },
          { key: 'colour', label: 'Colour', type: 'color' },
          { key: 'teacher', label: 'Class teacher (optional)', type: 'text' }, { key: 'issued', label: 'Date on the card (optional)', type: 'date' },
          { key: 'photo', label: 'Photo of the student', type: 'checkbox' }, { key: 'scale', label: 'Table of grades', type: 'checkbox' }, { key: 'parent', label: 'Line for the parent to sign', type: 'checkbox' },
          { key: 'note', label: 'Note that this is not a marksheet of a board', type: 'checkbox', width: 'full' },
        ], st, own),
        h('div', { class: 'tk-row' }, excelBtn())),
      backupGroup(school, restored));
  }
  function excelBtn() {
    const b = button('Result list as Excel file', { icon: 'table', size: 'sm' });
    b.addEventListener('click', () => busy(b, async () => {
      const list = work(book, mine());
      const L = st.lang === 'both' ? 'en' : st.lang;
      const w = (k: string) => say(k, L);
      const on = held(book, mine());
      const rows = [
        [w('roll'), w('adm'), w('name'), ...book.subjects.flatMap((x) => [...(book.parts.length > 1 ? book.parts.filter((_, j) => on[j]).map((p) => `${x.name} ${p}`) : []), x.name, `${x.name} ${w('grade')}`]), w('total'), w('max'), w('pct'), w('grade'), w('result'), w('rank'), w('att')],
        ...list.map((r) => [r.s.roll, r.s.adm, r.s.name, ...r.rows.flatMap((q) => [...(book.parts.length > 1 ? q.cells.filter((_, j) => on[j]).map((m) => m ?? '') : []), q.max ? q.got : '', q.grade]), r.max ? r.got : '', r.max || '', r.max ? n2(r.pct) : '', r.grade?.grade ?? '', outcome(r, { ...st, lang: L }), r.rank || '', book.present[r.s.id] ?? '']),
      ];
      await saveExcel([{ name: classOf(book) || w('list'), rows, widths: [8, 13, 24] }, { name: 'Marks', rows: markTable(book, mine()), widths: [8, 13, 24] }], 'result-list');
    }));
    return b;
  }
  function restored() {
    st = clean(school.get('report'), hi);
    books = cleanBooks((school.get('marks') as any)?.books);
    proto = cleanBooks([(school.get('report') as any)?.proto])[0];
    one = '';
    choose();
    build();
    data();
  }
  school.onOutside(() => {
    // Another tab saved: take its marks unless something here is still unsaved.
    if (!dirty) restored();
  });
  choose();
  root.append(stack(storageNote(school), h('div', { class: 'pp' }, form, out.el)));
  build();
  data();
  dirty = false;
  await draw();
  return flush;
};
export default mount;
