import { calcTool } from '../../lib/factories';
import { renderOptions, type OptionSpec, type OptionValues } from '../../lib/options';
import { badge, button, checkbox, downloadButton, downloadText, field, fmt, h, input, notice, panel, persisted, progressBar, row, setChildren, stack, statGrid, table, toast, type Stat } from '../../lib/ui';
import type { ToolMount } from '../types';
import { DAY, NOTE, addMonths, bars, iso, need, parseDay, plural, showDay, stackEls, todayIso } from './_health-core';

const GA = (days: number) => `${Math.floor(days / 7)} weeks ${days % 7} ${days % 7 === 1 ? 'day' : 'days'}`;
const STORE_KEY = 'health-period-tracker';
const NIGHTS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const periodTracker: ToolMount = (root) => {
  type Saved = { starts: string[]; opts: OptionValues };
  let saved: Saved | null = null;
  const store = persisted<Saved | null>(STORE_KEY, null);
  const raw = store.get();
  if (raw && Array.isArray(raw.starts)) saved = raw;
  let remember = !!saved;
  let starts = (saved?.starts ?? [todayIso(-14)]).filter((s) => { try { return parseDay(s) > 0; } catch { return false; } }).sort();
  let example = !saved;

  const listEl = h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px' });
  const out = h('div', { class: 'tk-col' });
  const dateIn = input({ type: 'date', value: todayIso() });
  const save = () => {
    if (remember) store.set({ starts: example ? [] : starts, opts: opts.values });
  };
  const opts = renderOptions(
    [
      { key: 'cycle', label: 'Usual cycle length (days)', type: 'number', default: 28, min: 18, max: 60, hint: 'Used until you have added two period dates.' },
      { key: 'len', label: 'Period length (days)', type: 'number', default: 5, min: 1, max: 14 },
    ],
    () => { save(); update(); },
    { initial: saved?.opts && typeof saved.opts === 'object' ? saved.opts : undefined },
  );
  const add = button('Add period start', {
    icon: 'plus',
    variant: 'primary',
    onClick: () => {
      try {
        const t = parseDay(dateIn.value, 'start date');
        if (t > parseDay(todayIso())) throw new Error('The start date cannot be in the future.');
        if (example) starts = [];
        example = false;
        if (starts.includes(iso(t))) throw new Error('This date is already in the list.');
        starts = [...starts, iso(t)].sort();
        save();
        update();
      } catch (e: any) {
        toast(e.message, 'error');
      }
    },
  });
  const keep = checkbox('Remember my dates on this device', {
    checked: remember,
    onChange: (on) => {
      remember = on;
      if (on) save();
      else forget();
      toast(on ? 'Dates are now saved in this browser' : 'Saved dates removed from this browser');
    },
  });
  function forget() {
    try {
      localStorage.removeItem('tn:tool:' + STORE_KEY);
    } catch {
      /* storage blocked: nothing was saved */
    }
  }
  const clear = button('Clear everything', {
    icon: 'trash',
    variant: 'danger',
    size: 'sm',
    onClick: () => {
      forget();
      remember = false;
      keep.input.checked = false;
      starts = [];
      example = false;
      update();
    },
  });

  function update() {
    setChildren(
      listEl,
      starts.length
        ? starts.map((s) =>
            h('span', { class: 'tk-badge', style: 'display:inline-flex;align-items:center;gap:6px;padding:5px 6px 5px 10px' }, showDay(parseDay(s)),
              button('', { icon: 'x', size: 'sm', title: `Remove ${s}`, onClick: () => { starts = starts.filter((x) => x !== s); example = false; save(); update(); } })),
          )
        : h('span', { class: 'tk-hint' }, 'No dates yet.'),
    );
    try {
      if (!starts.length) throw new Error('Add the first day of your last period to see predictions.');
      const usual = Math.round(need(opts.values.cycle, 'usual cycle length', 18, 60, 'days'));
      const len = Math.round(need(opts.values.len, 'period length', 1, 14, 'days'));
      const t = starts.map((s) => parseDay(s));
      const all = t.slice(1).map((x, i) => (x - t[i]) / DAY);
      const ok = all.filter((d) => d >= 18 && d <= 60).slice(-6);
      const avg = ok.length ? Math.round(ok.reduce((a, b) => a + b, 0) / ok.length) : usual;
      const last = t[t.length - 1];
      const today = parseDay(todayIso());
      const next = last + avg * DAY;
      const day = Math.round((today - last) / DAY) + 1;
      const late = Math.round((today - next) / DAY);
      const spread = ok.length > 1 ? Math.max(...ok) - Math.min(...ok) : null;
      const rows = Array.from({ length: 6 }, (_, i) => {
        const s = last + avg * (i + 1) * DAY;
        const ov = s - 14 * DAY;
        return { s, e: s + (len - 1) * DAY, ov };
      });
      const ics = () => {
        const d = (x: number) => iso(x).replace(/-/g, '');
        const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
        const ev = rows.map((r) => ['BEGIN:VEVENT', `UID:cycle-${d(r.s)}@tuloza`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${d(r.s)}`, `DTEND;VALUE=DATE:${d(r.e + DAY)}`, 'SUMMARY:Expected period', 'END:VEVENT'].join('\r\n'));
        return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tuloza//Cycle//EN', ...ev, 'END:VCALENDAR', ''].join('\r\n');
      };
      const prog = progressBar();
      prog.set(Math.min(1, day / avg));
      setChildren(
        out,
        example ? notice('This is an example date. Add your own start date to replace it.', 'info') : null,
        statGrid([
          { label: 'Next period expected', value: showDay(next), big: true, hint: late > 0 ? `${plural(late, 'day')} past the expected date` : late === 0 ? 'Expected today' : `In ${plural(-late, 'day')}` },
          { label: 'Cycle day today', value: day > 0 ? day : '—' },
          { label: ok.length ? 'Average cycle' : 'Cycle length used', value: plural(avg, 'day'), hint: ok.length ? `From ${plural(ok.length, 'cycle')}` : 'Your entered value' },
          { label: 'Variation', value: spread === null ? '—' : plural(spread, 'day'), hint: spread === null ? 'Needs three dates' : 'Shortest to longest cycle' },
        ]),
        prog,
        late > 7 ? notice('Your period is more than a week later than predicted. Cycles vary, but a pregnancy test or a chat with a doctor may be sensible. If you have had a period since, add its date so the predictions are up to date.', 'warn') : null,
        all.length !== ok.length && all.some((d) => d < 18 || d > 60) ? notice('Gaps shorter than 18 or longer than 60 days are left out of the average. A date may be missing or doubled.', 'info') : null,
        panel(
          { title: 'Next six cycles', actions: [button('Calendar file', { icon: 'calendar', size: 'sm', onClick: () => downloadText(ics(), 'expected-periods.ics', 'text/calendar') }), downloadButton('CSV', () => ['Start,End,Estimated ovulation', ...rows.map((r) => [r.s, r.e, r.ov].map(iso).join(','))].join('\n'), 'cycle-predictions.csv', 'text/csv')] },
          table(['Period', 'Fertile window (estimate)', 'Ovulation (estimate)'], rows.map((r) => [`${showDay(r.s, false)} – ${showDay(r.e, false)}`, `${showDay(r.ov - 5 * DAY, false)} – ${showDay(r.ov, false)}`, showDay(r.ov)])),
        ),
        h('p', { class: 'tk-hint', style: 'margin:0' }, `Predictions use your average cycle and assume ovulation 14 days before the next period. They are not reliable enough for contraception. ${NOTE}`),
      );
    } catch (e: any) {
      setChildren(out, notice(e.message, 'warn'));
    }
  }

  root.append(
    stack(
      panel('Period start dates', listEl, row(field('First day of a period', dateIn), add), opts.el, row(keep, clear), h('p', { class: 'tk-hint', style: 'margin:0' }, 'Dates never leave your browser. Nothing is saved unless you tick the box; do not tick it on a shared device.')),
      panel({ title: 'Predictions', actions: [badge('On this device only', 'ok')] }, out),
    ),
  );
  update();
};

const pregFields: OptionSpec[] = [
  { key: 'by', label: 'I know the', type: 'select', default: 'lmp', options: [{ value: 'lmp', label: 'First day of last period' }, { value: 'due', label: 'Due date' }, { value: 'con', label: 'Conception date' }, { value: 'ivf5', label: 'IVF transfer, day-5 embryo' }, { value: 'ivf3', label: 'IVF transfer, day-3 embryo' }] },
  { key: 'lmp', label: 'First day of last period', type: 'date', default: todayIso(-100), showIf: (v) => v.by === 'lmp' },
  { key: 'cycle', label: 'Cycle length (days)', type: 'number', default: 28, min: 20, max: 45, showIf: (v) => v.by === 'lmp' },
  { key: 'due', label: 'Due date', type: 'date', default: todayIso(180), showIf: (v) => v.by === 'due' },
  { key: 'con', label: 'Conception or transfer date', type: 'date', default: todayIso(-86), showIf: (v) => ['con', 'ivf5', 'ivf3'].includes(v.by) },
  { key: 'on', label: 'Show the week on', type: 'date', default: todayIso() },
];

const NEED = [['9.5', 'Teen, 14–17 (8–10 h)', '9'], ['8', 'Adult, 18–64 (7–9 h)', '8'], ['7.5', '65 and over (7–8 h)', '7.5'], ['10', 'Child, 6–13 (9–11 h)', '10']];

const tools: Record<string, ToolMount> = {
  'period-tracker-calculator': periodTracker,

  'ovulation-calculator': calcTool({
    fields: [
      { key: 'lmp', label: 'First day of last period', type: 'date', default: todayIso(-7) },
      { key: 'cycle', label: 'Cycle length (days)', type: 'number', default: 28, min: 20, max: 45, hint: 'From the first day of one period to the first day of the next.' },
      { key: 'lut', label: 'Luteal phase', type: 'range', default: 14, min: 10, max: 16, unit: ' days', hint: 'Days from ovulation to the next period. Leave at 14 if unsure.' },
    ],
    compute: (v) => {
      const lmp = parseDay(v.lmp, 'last period date'), c = need(v.cycle, 'cycle length', 20, 45, 'days'), today = parseDay(todayIso());
      if (!Number.isInteger(c)) throw new Error('Enter the cycle length as a whole number of days.');
      if (lmp > today) throw new Error('The last period date cannot be in the future.');
      if (today - lmp > 400 * DAY) throw new Error('This date is more than a year ago. Enter your most recent period.');
      let start = lmp, skipped = 0;
      while (start + (c - v.lut) * DAY < today) { start += c * DAY; skipped++; }
      const make = (s: number) => { const ov = s + (c - v.lut) * DAY; return { s, ov, from: ov - 5 * DAY, next: s + c * DAY }; };
      const a = make(start);
      // After ovulation the period still to come belongs to the current cycle, not to the next one shown.
      const period = skipped && start >= today ? start : a.next;
      const inside = today >= a.from && today <= a.ov;
      return {
        results: [
          { label: 'Estimated ovulation', value: showDay(a.ov), big: true, hint: a.ov === today ? 'Today' : `In ${plural((a.ov - today) / DAY, 'day')}` },
          { label: 'Fertile window', value: `${showDay(a.from, false)} – ${showDay(a.ov, false)}`, hint: inside ? 'You are in this window now' : 'Five days before ovulation and the day itself' },
          { label: 'Most fertile days', value: `${showDay(a.ov - 2 * DAY, false)} – ${showDay(a.ov, false)}` },
          { label: 'Next period', value: showDay(period) },
          { label: 'Test from', value: showDay(period), hint: 'Pregnancy tests are most reliable from the day a period is due' },
        ],
        table: { title: 'Next six cycles', headers: ['Period starts', 'Fertile window', 'Ovulation'], rows: Array.from({ length: 6 }, (_, i) => make(start + i * c * DAY)).map((m) => [showDay(m.s), `${showDay(m.from, false)} – ${showDay(m.ov, false)}`, showDay(m.ov)]), csvName: 'ovulation-dates.csv' },
        note: `${skipped ? 'The ovulation in the cycle you entered has passed, so the next one is shown. ' : ''}${skipped && start < today ? `By your cycle length a period was expected on ${showDay(start)}. If it has not come, these dates do not apply. ` : ''}Ovulation = next period minus the luteal phase. The six-day fertile window follows Wilcox et al. (1995). Even regular cycles shift by several days, so do not use this as contraception. ${NOTE}`,
      };
    },
  }),

  'pregnancy-week-calculator': calcTool({
    fields: pregFields,
    compute: (v) => {
      const on = parseDay(v.on, 'date to show');
      let lmp: number;
      if (v.by === 'lmp') {
        const c = need(v.cycle, 'cycle length', 20, 45, 'days');
        lmp = parseDay(v.lmp, 'last period date') + Math.round(c - 28) * DAY;
      } else if (v.by === 'due') lmp = parseDay(v.due, 'due date') - 280 * DAY;
      else lmp = parseDay(v.con, 'conception or transfer date') - (v.by === 'ivf5' ? 19 : v.by === 'ivf3' ? 17 : 14) * DAY;
      const days = Math.round((on - lmp) / DAY), due = lmp + 280 * DAY;
      if (days < 0) throw new Error('The date to show is before the start of this pregnancy. Check the dates.');
      if (days > 308) throw new Error('This is more than 44 weeks. Check the dates.');
      const tri = days < 98 ? 1 : days < 196 ? 2 : 3;
      const bar = progressBar();
      bar.set(Math.min(1, days / 280));
      const steps: [string, number, number?][] = [['Heart activity often visible on scan', 42, 49], ['First-trimester (NT) scan window', 77, 97], ['Second trimester begins', 98], ['Anatomy scan window', 126, 153], ['Movements usually felt by', 168], ['Gestational diabetes test window', 168, 196], ['Third trimester begins', 196], ['Full term begins (39 weeks)', 273], ['Due date (40 weeks)', 280], ['Post-term (42 weeks)', 294]];
      return {
        results: [
          { label: 'You are', value: GA(days), big: true, hint: `In week ${Math.floor(days / 7) + 1}, trimester ${tri}` },
          { label: 'Due date', value: showDay(due), hint: days <= 280 ? `${plural(280 - days, 'day')} to go` : `${plural(days - 280, 'day')} past the due date` },
          { label: 'Progress', value: `${fmt(Math.min(100, (days / 280) * 100), 0)}%` },
          { label: 'Estimated conception', value: showDay(lmp + 14 * DAY) },
        ],
        element: bar,
        table: { title: 'Key dates', headers: ['Milestone', 'Weeks', 'Date'], rows: steps.map(([n, a, b]) => [n, b ? `${Math.floor(a / 7)}–${Math.floor(b / 7)}` : String(a / 7), b ? `${showDay(lmp + a * DAY, false)} – ${showDay(lmp + b * DAY)}` : showDay(lmp + a * DAY)]), csvName: 'pregnancy-key-dates.csv' },
        note: `Weeks are counted from the first day of the last period, or two weeks before conception, as doctors do; term is 280 days (Naegele's rule, ACOG). An early ultrasound is more exact, so use the due date your clinic gives you. Test timing differs by country and clinic. ${NOTE}`,
      };
    },
  }),

  'baby-age-calculator': calcTool({
    fields: [
      { key: 'dob', label: 'Date of birth', type: 'date', default: todayIso(-120) },
      { key: 'on', label: 'Age on', type: 'date', default: todayIso() },
      { key: 'pre', label: 'Born early (premature)', type: 'checkbox', default: false },
      { key: 'due', label: 'Original due date', type: 'date', default: todayIso(-85), showIf: (v) => v.pre },
    ],
    compute: (v) => {
      const dob = parseDay(v.dob, 'date of birth'), on = parseDay(v.on, 'age-on date');
      if (dob > on) throw new Error('The date of birth is after the chosen date.');
      const days = (on - dob) / DAY;
      if (days > 366 * 6) throw new Error('This tool is made for babies and toddlers up to 6 years. Use the age calculator for older children.');
      const months = (from: number) => {
        let m = 0;
        while (addMonths(from, m + 1) <= on) m++;
        return { m, d: (on - addMonths(from, m)) / DAY };
      };
      const a = months(dob);
      const text = (x: { m: number; d: number }) => `${plural(x.m, 'month')}, ${plural(x.d, 'day')}`;
      const results: Stat[] = [
        { label: 'Age in months', value: text(a), big: true, hint: a.m >= 12 ? `${plural(Math.floor(a.m / 12), 'year')} ${plural(a.m % 12, 'month')}` : undefined },
        { label: 'Age in weeks', value: `${plural(Math.floor(days / 7), 'week')}, ${plural(days % 7, 'day')}` },
        { label: 'Total days', value: fmt(days) },
      ];
      if (v.pre) {
        const due = parseDay(v.due, 'original due date');
        const early = (due - dob) / DAY;
        if (early <= 0) throw new Error('For a baby born early, the due date must be after the date of birth.');
        if (early > 133) throw new Error('The due date is more than 19 weeks after birth. Please check it.');
        results.push(due <= on
          ? { label: 'Corrected age', value: text(months(due)), hint: `Born ${plural(Math.floor(early / 7), 'week')} ${plural(early % 7, 'day')} early` }
          : { label: 'Corrected age', value: 'Not yet at the due date', hint: `${plural((due - on) / DAY, 'day')} until the due date` });
      }
      const stones: [string, number][] = [['1 week', dob + 7 * DAY], ['1 month', addMonths(dob, 1)], ['6 weeks', dob + 42 * DAY], ['10 weeks', dob + 70 * DAY], ['14 weeks', dob + 98 * DAY], ['100 days', dob + 100 * DAY], ['6 months', addMonths(dob, 6)], ['9 months', addMonths(dob, 9)], ['First birthday', addMonths(dob, 12)], ['Second birthday', addMonths(dob, 24)], ['1,000 days old', dob + 1000 * DAY], ['Third birthday', addMonths(dob, 36)], ['Fifth birthday', addMonths(dob, 60)]];
      const upcoming = stones.filter((s) => s[1] >= on).slice(0, 8);
      return {
        results,
        table: upcoming.length ? { title: 'Coming up', headers: ['Milestone', 'Date', 'In'], rows: upcoming.map(([n, t]) => [n, showDay(t), plural((t - on) / DAY, 'day')]), csvName: 'baby-milestones.csv' } : undefined,
        note: `The day of birth counts as day 0. Months are calendar months, so "4 months" falls on the same day of the month as the birth. For babies born before 37 weeks, doctors usually use the corrected age for growth and development until about 2 years, but the real age for vaccines. ${NOTE}`,
      };
    },
  }),

  'sleep-debt-calculator': calcTool({
    fields: [
      { key: 'group', label: 'Age group', type: 'select', options: [...NEED.map(([, label, val]) => ({ value: val, label })), { value: 'own', label: 'Set my own need' }], default: '8' },
      { key: 'own', label: 'Hours I need', type: 'range', default: 8, min: 5, max: 12, step: 0.25, unit: ' h', showIf: (v) => v.group === 'own' },
      ...NIGHTS.map((d, i): OptionSpec => ({ key: 'n' + i, label: `${d} night (hours)`, type: 'number', default: [6.5, 7, 6, 6.5, 6, 8.5, 8][i], min: 0, max: 20, step: 0.25, width: 'sm' })),
      { key: 'extra', label: 'Extra sleep per night to catch up', type: 'range', default: 60, min: 15, max: 120, step: 15, unit: ' min' },
    ],
    compute: (v) => {
      const goal = v.group === 'own' ? v.own : Number(v.group);
      const nights = NIGHTS.map((d, i) => ({ d, x: v['n' + i] as number })).filter((n) => Number.isFinite(n.x));
      if (!nights.length) throw new Error('Enter the hours for at least one night.');
      nights.forEach((n) => need(n.x, `${n.d} night`, 0, 20, 'hours'));
      const slept = nights.reduce((s, n) => s + n.x, 0);
      const net = goal * nights.length - slept;
      const hrs = (x: number) => { const m = Math.round(Math.abs(x) * 60); return `${Math.floor(m / 60)} h ${m % 60} min`; };
      return {
        results: [
          { label: net > 0 ? 'Sleep debt' : 'No sleep debt', value: net > 0 ? hrs(net) : net < 0 ? `${hrs(net)} extra` : 'Exactly on target', big: true, hint: `Over ${plural(nights.length, 'night')} with a need of ${fmt(goal, 2)} h` },
          { label: 'Average per night', value: hrs(slept / nights.length) },
          { label: 'Short nights', value: `${nights.filter((n) => n.x < goal).length} of ${nights.length}` },
          { label: 'Time to catch up', value: net > 0 ? plural(Math.ceil((net * 60) / v.extra), 'night') : 'Not needed', hint: net > 0 ? `With ${v.extra} minutes extra each night` : undefined },
        ],
        element: stackEls(bars(nights.map((n) => ({ label: n.d, value: n.x, text: `${fmt(n.x, 2)} h`, tone: n.x >= goal ? ('success' as const) : n.x >= goal - 1 ? ('warning' as const) : ('danger' as const) })), Math.max(goal, ...nights.map((n) => n.x)))),
        note: `Debt = hours needed − hours slept, added up over the week. Needs follow the National Sleep Foundation ranges. Studies suggest one long lie-in does not fully undo a short week, so going to bed a little earlier for several nights works better. If you sleep enough and still feel tired, talk to a doctor. ${NOTE}`,
      };
    },
  }),
};
export default tools;
