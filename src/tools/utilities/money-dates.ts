/** Countdown, calendar, time card and zodiac tools. */
import { calcTool } from '../../lib/factories';
import type { ToolMount } from '../types';
import { fmt, h, stack, panel, notice, statGrid, setChildren, input, field, persisted, button } from '../../lib/ui';
import { currencyField, cur, isNum, dataTable, col, todayISO, isoDate, parseISODate, longDate, bigText } from './_kit';
import { daysBetween, ymdDiff, isLeap, dayOfYear, isoWeek, WEEKDAYS, pad } from './_time';
import { rowTool, num, bad, svg } from './_money-ui';

const plural = (n: number, w: string) => `${fmt(n)} ${w}${n === 1 ? '' : 's'}`;
const ymdText = (o: { y: number; m: number; d: number }) => [o.y && plural(o.y, 'year'), o.m && plural(o.m, 'month'), (o.d || (!o.y && !o.m)) && plural(o.d, 'day')].filter(Boolean).join(', ');

/** Large days / hours / minutes / seconds display. */
function clockBoxes() {
  const cells = ['days', 'hours', 'minutes', 'seconds'].map((l) => {
    const n = h('div', { style: 'font-size:clamp(1.7rem,6vw,3rem);font-weight:750;font-variant-numeric:tabular-nums;line-height:1.1' }, '0');
    return { n, el: h('div', { style: 'flex:1 1 90px;text-align:center;padding:16px 8px;border-radius:var(--radius);background:var(--surface-2);border:1.5px solid transparent' }, n, h('div', { style: 'color:var(--text-3);font-size:.9rem' }, l)) };
  });
  return {
    el: h('div', { class: 'tk-row', style: 'gap:10px', role: 'timer' }, cells.map((c) => c.el)),
    set(ms: number) {
      const s = Math.max(0, Math.floor(ms / 1000));
      [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].forEach((x, i) => (cells[i].n.textContent = i ? pad(x) : fmt(x)));
    },
  };
}
const every = (fn: () => void, signal: AbortSignal) => {
  const t = setInterval(fn, 250);
  signal.addEventListener('abort', () => clearInterval(t));
};

// ---------------------------------------------------------------------------
const daysUntil: ToolMount = (root, ctx) => {
  const y = new Date().getFullYear();
  const store = persisted('money-days-until', { name: 'New Year', at: `${y + 1}-01-01T00:00` });
  const saved = store.get();
  const name = input({ value: String(saved?.name ?? 'New Year'), placeholder: 'Event name', onInput: () => upd() });
  const at = input({ type: 'datetime-local', value: String(saved?.at ?? `${y + 1}-01-01T00:00`), onInput: () => upd() });
  const clock = clockBoxes();
  const head = h('div', { style: 'font-weight:650;font-size:1.1rem' });
  const box = h('div', { class: 'tk-col' });
  const next = (m: number, d: number) => {
    const t = parseISODate(todayISO())!;
    const x = new Date(t.getFullYear(), m, d);
    return daysBetween(t, x) < 0 ? new Date(t.getFullYear() + 1, m, d) : x;
  };
  const presets: [string, number, number][] = [['New Year', 0, 1], ['Republic Day', 0, 26], ['Valentine’s Day', 1, 14], ['Independence Day', 7, 15], ['Halloween', 9, 31], ['Christmas', 11, 25]];
  let target: Date | null = null;
  let shown = todayISO();
  function tick() {
    if (!target) return;
    if (shown !== todayISO()) return upd(); // a new day began while the page was open
    const ms = target.getTime() - Date.now();
    clock.set(Math.abs(ms));
    head.textContent = ms >= 0 ? `Time until ${name.value || 'your event'}` : `Time since ${name.value || 'your event'}`;
  }
  function upd() {
    shown = todayISO();
    target = at.value ? new Date(at.value) : null;
    if (!target || Number.isNaN(target.getTime()) || target.getFullYear() < 1000) {
      target = null;
      head.textContent = '';
      clock.set(0);
      return setChildren(box, notice('Pick a valid date and time.', 'warn'));
    }
    store.set({ name: name.value, at: at.value });
    tick();
    const today = parseISODate(todayISO())!;
    const day = new Date(target.getFullYear(), target.getMonth(), target.getDate());
    const dd = daysBetween(today, day);
    const past = dd < 0;
    let work = 0;
    const [a, b] = past ? [day, today] : [today, day];
    const n = Math.abs(dd);
    work = Math.floor(n / 7) * 5;
    for (let i = n - (n % 7) + 1; i <= n; i++) {
      const wd = new Date(a.getFullYear(), a.getMonth(), a.getDate() + i).getDay();
      if (wd !== 0 && wd !== 6) work++;
    }
    setChildren(
      box,
      statGrid([
        { label: past ? 'Days since' : 'Days until', value: fmt(n), big: true, hint: longDate(day) },
        { label: 'In years, months, days', value: ymdText(ymdDiff(a, b)) },
        { label: 'Weeks', value: `${fmt(Math.floor(n / 7))} w ${n % 7} d` },
        { label: 'Weekdays (Mon–Fri)', value: fmt(work) },
        { label: 'Weekends', value: fmt(n - work), hint: 'Saturdays and Sundays' },
      ]),
    );
  }
  root.append(
    stack(
      panel(
        'Event',
        h('div', { class: 'tk-options' }, field('Name', name), field('Date and time', at)),
        h(
          'div',
          { class: 'tk-row', style: 'margin-top:12px' },
          presets.map(([l, m, d]) =>
            button(l, {
              size: 'sm',
              onClick: () => {
                name.value = l;
                at.value = `${isoDate(next(m, d))}T00:00`;
                upd();
              },
            }),
          ),
        ),
      ),
      panel(null, h('div', { class: 'tk-col' }, head, clock.el)),
      panel('Details', box),
    ),
  );
  upd();
  every(tick, ctx.signal);
};

// ---------------------------------------------------------------------------
const birthday: ToolMount = (root, ctx) => {
  const store = persisted('money-birthday', { name: '', dob: '2000-08-15' });
  const name = input({ value: String(store.get()?.name ?? ''), placeholder: 'Optional', onInput: () => upd() });
  const dob = input({ type: 'date', value: String(store.get()?.dob ?? '2000-08-15'), attrs: { max: todayISO() }, onInput: () => upd() });
  const clock = clockBoxes();
  const head = h('div', { style: 'font-weight:650;font-size:1.1rem' });
  const box = h('div', { class: 'tk-col' });
  let target: Date | null = null;
  const bday = (b: Date, y: number) => new Date(y, b.getMonth(), b.getMonth() === 1 && b.getDate() === 29 && !isLeap(y) ? 28 : b.getDate());
  let shown = todayISO();
  function tick() {
    if (!target) return;
    if (shown !== todayISO()) return upd(); // a new day began while the page was open
    clock.set(target.getTime() - Date.now());
  }
  function upd() {
    shown = todayISO();
    const b = parseISODate(dob.value);
    const now = parseISODate(todayISO())!;
    if (!b || daysBetween(b, now) < 0) {
      target = null;
      head.textContent = '';
      return setChildren(box, notice('Pick a date of birth in the past.', 'warn'));
    }
    store.set({ name: name.value, dob: dob.value });
    let y = now.getFullYear();
    if (daysBetween(now, bday(b, y)) < 0) y++;
    target = bday(b, y);
    const left = daysBetween(now, target);
    const who = name.value.trim();
    const turn = y - b.getFullYear();
    head.textContent = left === 0 ? `Happy birthday${who ? `, ${who}` : ''}! ${turn ? `${turn} today.` : ''}` : `${who ? `${who}’s` : 'Next'} birthday: turning ${turn}`;
    tick();
    const age = ymdDiff(b, now);
    const lived = daysBetween(b, now);
    const mile = (Math.floor(lived / 1000) + 1) * 1000;
    const mileDate = new Date(b.getFullYear(), b.getMonth(), b.getDate() + mile);
    setChildren(
      box,
      statGrid([
        { label: 'Days left', value: fmt(left), big: true, hint: longDate(target) },
        { label: 'Age today', value: ymdText(age) },
        { label: 'Days lived', value: fmt(lived) },
        { label: 'Born on a', value: WEEKDAYS[b.getDay()] },
        { label: `Day number ${fmt(mile)}`, value: longDate(mileDate) },
        { label: 'Half birthday', value: new Date(b.getFullYear() + 1, b.getMonth() + 6, 1).getMonth() === new Date(b.getFullYear() + 1, b.getMonth() + 6, b.getDate()).getMonth() ? new Date(2001, b.getMonth() + 6, b.getDate()).toLocaleDateString('en-US', { month: 'long', day: 'numeric' }) : new Date(2001, b.getMonth() + 7, 0).toLocaleDateString('en-US', { month: 'long', day: 'numeric' }) },
      ]),
      dataTable(
        ['Year', 'Age', 'Weekday', 'Date'],
        Array.from({ length: 10 }, (_, i) => y + i).map((yy) => [String(yy), yy - b.getFullYear(), WEEKDAYS[bday(b, yy).getDay()], longDate(bday(b, yy))]),
        { title: 'Next 10 birthdays', highlight: (r) => r[2] === 'Saturday' || r[2] === 'Sunday' },
      ),
    );
  }
  root.append(stack(panel('Birthday', h('div', { class: 'tk-options' }, field('Name', name), field('Date of birth', dob))), panel(null, h('div', { class: 'tk-col' }, head, clock.el)), panel('Details', box)));
  upd();
  every(tick, ctx.signal);
};

// ---------------------------------------------------------------------------
const businessDays = calcTool({
  fields: [
    { key: 'from', label: 'Start date', type: 'date', default: todayISO() },
    { key: 'to', label: 'Deadline', type: 'date', default: todayISO(45) },
    { key: 'week', label: 'Weekend', type: 'select', options: [{ value: '0,6', label: 'Saturday and Sunday' }, { value: '0', label: 'Sunday only' }, { value: '5,6', label: 'Friday and Saturday' }, { value: '', label: 'No weekend' }], default: '0,6' },
    { key: 'incl', label: 'Count the start date', type: 'checkbox', default: false },
    { key: 'hol', label: 'Holidays (one date per line, YYYY-MM-DD)', type: 'textarea', rows: 4, default: '', placeholder: '2026-01-26\n2026-08-15' },
    { key: 'hours', label: 'Working hours per day', type: 'number', default: 8, min: 0, max: 24 },
  ],
  compute: (v) => {
    const a = parseISODate(v.from);
    const b = parseISODate(v.to);
    if (!a || !b) return bad('Pick both dates.');
    const n = daysBetween(a, b);
    if (n < 0) return bad('The deadline is before the start date.');
    if (n > 40000) return bad('Choose dates less than about 100 years apart.');
    const tokens = String(v.hol).split(/[\s,;]+/).filter(Boolean);
    const wrong = tokens.filter((t) => !parseISODate(t) || isoDate(parseISODate(t)!) !== t);
    if (wrong.length) return bad(`Cannot read this holiday date: ${wrong[0]}. Use YYYY-MM-DD.`);
    const hol = new Set(tokens);
    const off = new Set(String(v.week).split(',').filter(Boolean).map(Number));
    let work = 0;
    let we = 0;
    let hd = 0;
    const months = new Map<string, number>();
    for (let i = v.incl ? 0 : 1; i <= n; i++) {
      const d = new Date(a.getFullYear(), a.getMonth(), a.getDate() + i);
      if (off.has(d.getDay())) we++;
      else if (hol.has(isoDate(d))) hd++;
      else {
        work++;
        const k = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        months.set(k, (months.get(k) ?? 0) + 1);
      }
    }
    const wpd = 7 - off.size;
    return {
      results: [
        { label: 'Business days left', value: fmt(work), big: true, hint: `until ${longDate(b)}` },
        { label: 'Calendar days', value: fmt(n + (v.incl ? 1 : 0)) },
        { label: 'Weekend days', value: fmt(we) },
        { label: 'Holidays on workdays', value: fmt(hd) },
        { label: 'Working weeks', value: fmt(work / wpd, 1) },
        { label: 'Working hours', value: fmt(work * num(v.hours), 1) },
      ],
      element: dataTable(['Month', 'Business days'], [...months], { title: 'By month', csvName: 'business-days.csv' }),
      note: 'The deadline day itself is counted when it is a workday.',
    };
  },
});

// ---------------------------------------------------------------------------
const mins = (t: unknown) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(t ?? '').trim());
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return NaN;
  return Number(m[1]) * 60 + Number(m[2]);
};
const hm = (m: number) => `${Math.floor(m / 60)}:${pad(Math.round(m % 60))}`;
const cardMinutes = (r: Record<string, any>) => {
  const a = mins(r.in);
  const b = mins(r.out);
  if (!isNum(a) || !isNum(b)) return NaN;
  return Math.max(0, (b < a ? b + 1440 : b) - a - Math.max(0, num(r.brk)));
};
const timeCard = rowTool({
  rowsTitle: 'Hours',
  addLabel: 'Add day',
  store: 'money-timecard',
  fields: [
    currencyField('INR'),
    { key: 'rate', label: 'Pay per hour', type: 'number', default: 300, min: 0 },
    { key: 'round', label: 'Round each day', type: 'select', options: [{ value: '1', label: 'No rounding' }, { value: '5', label: 'Nearest 5 min' }, { value: '6', label: 'Nearest 6 min' }, { value: '15', label: 'Nearest 15 min' }, { value: '30', label: 'Nearest 30 min' }], default: '1' },
    { key: 'dayOt', label: 'Daily overtime after (h)', type: 'number', min: 0, placeholder: 'Off' },
    { key: 'weekOt', label: 'Weekly overtime after (h)', type: 'number', default: 40, min: 0 },
    { key: 'mult', label: 'Overtime multiplier', type: 'number', default: 1.5, min: 1, step: 0.1 },
  ],
  cols: [
    { key: 'day', label: 'Day', type: 'text', width: 'minmax(0,1.3fr)' },
    { key: 'in', label: 'Start (24 h)', type: 'text', width: 'minmax(0,1fr)', placeholder: '09:00' },
    { key: 'out', label: 'End (24 h)', type: 'text', width: 'minmax(0,1fr)', placeholder: '18:00' },
    { key: 'brk', label: 'Break (min)', type: 'number' },
    { key: 'sum', label: 'Hours', type: 'computed', compute: (r) => (isNum(cardMinutes(r)) ? hm(cardMinutes(r)) : '—') },
  ],
  initial: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((day, i) => ({ day, in: '09:00', out: i === 2 ? '19:30' : '18:00', brk: 45 })),
  blank: () => ({ day: '', in: '09:00', out: '18:00', brk: 45 }),
  compute: (rows, v) => {
    const step = Number(v.round);
    const badRow = rows.findIndex((r) => (r.in || r.out) && !isNum(cardMinutes(r)));
    if (badRow >= 0) return bad(`Row ${badRow + 1}: write times as HH:MM on a 24-hour clock, for example 09:00 or 17:30.`);
    let total = 0;
    let dOt = 0;
    const out = rows.filter((r) => isNum(cardMinutes(r))).map((r) => {
      const m = Math.round(cardMinutes(r) / step) * step;
      total += m;
      const o = v.dayOt > 0 ? Math.max(0, m - v.dayOt * 60) : 0;
      dOt += o;
      return [String(r.day || '—'), r.in, r.out, num(r.brk), hm(m), fmt(m / 60, 2)];
    });
    if (!out.length) return bad('Enter at least one start and end time.');
    const wOt = v.weekOt > 0 ? Math.max(0, total - dOt - v.weekOt * 60) : 0;
    const ot = dOt + wOt;
    const pay = ((total - ot) / 60) * num(v.rate) + (ot / 60) * num(v.rate) * num(v.mult, 1);
    return {
      results: [
        { label: 'Total hours', value: hm(total), big: true, hint: `${fmt(total / 60, 2)} decimal hours` },
        { label: 'Regular', value: hm(total - ot) },
        { label: 'Overtime', value: hm(ot) },
        { label: 'Total pay', value: num(v.rate) ? cur(pay, v.currency) : '—', hint: 'before tax' },
      ],
      elements: [dataTable(['Day', 'Start', 'End', 'Break', 'Hours', 'Decimal'], out, { title: 'Time card', csvName: 'time-card.csv', foot: ['Total', '', '', '', hm(total), fmt(total / 60, 2)] })],
      note: 'If the end time is earlier than the start time, the shift is counted past midnight.',
    };
  },
});

// ---------------------------------------------------------------------------
const decimalTime: ToolMount = (root) => {
  const t = input({ value: '7:45', mono: true, onInput: () => fromT() });
  const d = input({ value: '7.75', mono: true, onInput: () => fromD() });
  const box = h('div', { class: 'tk-col' });
  const show = (sec: number) => {
    const s = Math.abs(sec);
    const sg = sec < 0 ? '-' : '';
    setChildren(
      box,
      statGrid([
        { label: 'Decimal hours', value: sg + fmt(s / 3600, 4), big: true },
        { label: 'Hours and minutes', value: `${sg}${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min${Math.round(s % 60) ? ` ${Math.round(s % 60)} s` : ''}` },
        { label: 'Minutes', value: sg + fmt(s / 60, 2) },
        { label: 'Seconds', value: sg + fmt(s, 0) },
        { label: 'Days', value: sg + fmt(s / 86400, 4) },
      ]),
    );
  };
  const hms = (s: number) => {
    const r = Math.round(Math.abs(s));
    return (s < 0 ? '-' : '') + `${Math.floor(r / 3600)}:${pad(Math.floor(r / 60) % 60)}${r % 60 ? ':' + pad(r % 60) : ''}`;
  };
  function fromT() {
    const m = /^(-)?(\d{1,6}):([0-5]?\d)(?::([0-5]?\d))?$/.exec(t.value.trim());
    if (!m) return setChildren(box, notice('Write the time like 7:45 or 7:45:30.', 'warn'));
    const s = (Number(m[2]) * 3600 + Number(m[3]) * 60 + Number(m[4] ?? 0)) * (m[1] ? -1 : 1);
    d.value = String(Number((s / 3600).toFixed(4)));
    show(s);
  }
  function fromD() {
    const x = Number(d.value.trim().replace(',', '.'));
    if (!d.value.trim() || !Number.isFinite(x) || Math.abs(x) > 999999) return setChildren(box, notice('Write decimal hours like 7.75.', 'warn'));
    t.value = hms(x * 3600);
    show(Math.round(x * 3600));
  }
  root.append(
    stack(
      panel('Convert either way', h('div', { class: 'tk-options' }, field('Time (hours:minutes)', t), field('Decimal hours', d))),
      panel('Result', box),
      dataTable(['Minutes', 'Decimal hours'], Array.from({ length: 12 }, (_, i) => (i + 1) * 5).map((m) => [`${m} min`, fmt(m / 60, 3)]), { title: 'Minutes to decimal chart', csvName: 'minutes-to-decimal.csv' }),
    ),
  );
  fromT();
};

// ---------------------------------------------------------------------------
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty'];
const word2 = (n: number) => (n < 10 ? `zero ${ONES[n]}` : n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : ''));
const speak = (hh: number, m: number) => (m === 0 ? `${hh === 0 ? 'zero' : word2(hh)} hundred hours` : `${hh === 0 ? 'zero zero' : word2(hh)} ${word2(m)} hours`);
const h12 = (hh: number, m: number) => `${hh % 12 || 12}:${pad(m)} ${hh < 12 ? 'AM' : 'PM'}`;
function parseClock(raw: string): [number, number] | null {
  const s = raw.trim().toLowerCase().replace(/\s*(hours|hrs|h)$/, '');
  const m = /^(\d{1,2})(?:[:.\s]?(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)?$/.exec(s);
  if (!m) return null;
  let hh = Number(m[1]);
  let mm = Number(m[2] ?? 0);
  if (!m[2] && /^\d{3}$/.test(s)) {
    hh = Number(s[0]);
    mm = Number(s.slice(1));
  }
  if (mm > 59) return null;
  if (m[3]) {
    if (hh < 1 || hh > 12) return null;
    hh = (hh % 12) + (m[3].startsWith('p') ? 12 : 0);
  }
  if (hh === 24 && mm === 0) hh = 0;
  return hh > 23 ? null : [hh, mm];
}
const military: ToolMount = (root) => {
  const inp = input({ value: '1430', mono: true, placeholder: '1430, 14:30 or 2:30 pm', onInput: () => run() });
  const box = h('div', { class: 'tk-col' });
  function run() {
    const s = inp.value.trim();
    const t = /^\d{3}$/.test(s) ? ([Number(s[0]), Number(s.slice(1))] as [number, number]) : parseClock(s);
    if (!t || t[1] > 59) return setChildren(box, notice('Write a time like 1430, 14:30 or 2:30 pm.', 'warn'));
    const [hh, m] = t;
    setChildren(
      box,
      statGrid([
        { label: 'Military time', value: pad(hh) + pad(m), big: true },
        { label: '12-hour clock', value: h12(hh, m) },
        { label: '24-hour clock', value: `${pad(hh)}:${pad(m)}` },
        { label: 'Part of the day', value: hh < 5 ? 'Night' : hh < 12 ? 'Morning' : hh < 17 ? 'Afternoon' : hh < 21 ? 'Evening' : 'Night' },
      ]),
      bigText(`Say: “${speak(hh, m)}”`, { copy: false }),
    );
  }
  root.append(
    stack(
      panel(
        {
          title: 'Time',
          actions: [
            button('Now', {
              size: 'sm',
              icon: 'clock',
              onClick: () => {
                const n = new Date();
                inp.value = pad(n.getHours()) + pad(n.getMinutes());
                run();
              },
            }),
          ],
        },
        field('Military, 24-hour or 12-hour time', inp),
      ),
      panel('Result', box),
      dataTable(['12-hour', 'Military', 'Spoken'], Array.from({ length: 24 }, (_, i) => [h12(i, 0), pad(i) + '00', speak(i, 0)]), { title: 'Military time chart', csvName: 'military-time-chart.csv' }),
    ),
  );
  run();
};

// ---------------------------------------------------------------------------
// Moon: J. Meeus, Astronomical Algorithms, chapters 48 and 49 (main terms).
const RAD = Math.PI / 180;
const sin = (d: number) => Math.sin(d * RAD);
const cos = (d: number) => Math.cos(d * RAD);
const jdOf = (d: Date) => d.getTime() / 86400000 + 2440587.5;
const dateOf = (jd: number) => new Date((jd - 2440587.5) * 86400000);
/** Time of a phase. k: whole = new moon, .25 first quarter, .5 full, .75 last quarter. */
function phaseTime(k: number): Date {
  const T = k / 1236.85;
  const q = Math.round((((k % 1) + 1) % 1) * 4) % 4;
  let jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T - 0.00000015 * T ** 3;
  const E = 1 - 0.002516 * T - 0.0000074 * T * T;
  const M = 2.5534 + 29.1053567 * k - 0.0000014 * T * T;
  const N = 201.5643 + 385.81693528 * k + 0.0107582 * T * T;
  const F = 160.7108 + 390.67050284 * k - 0.0016118 * T * T;
  const O = 124.7746 - 1.56375588 * k + 0.0020672 * T * T;
  if (q === 0 || q === 2) {
    const c = q === 0 ? [-0.4072, 0.17241, 0.01608, 0.01039, 0.00739, -0.00514, 0.00208] : [-0.40614, 0.17302, 0.01614, 0.01043, 0.00734, -0.00515, 0.00209];
    jde += c[0] * sin(N) + c[1] * E * sin(M) + c[2] * sin(2 * N) + c[3] * sin(2 * F) + c[4] * E * sin(N - M) + c[5] * E * sin(N + M) + c[6] * E * E * sin(2 * M) - 0.00111 * sin(N - 2 * F) - 0.00057 * sin(N + 2 * F) + 0.00056 * E * sin(2 * N + M) - 0.00042 * sin(3 * N) + 0.00042 * E * sin(M + 2 * F) + 0.00038 * E * sin(M - 2 * F) - 0.00024 * E * sin(2 * N - M) - 0.00017 * sin(O);
  } else {
    jde += -0.62801 * sin(N) + 0.17172 * E * sin(M) - 0.01183 * E * sin(N + M) + 0.00862 * sin(2 * N) + 0.00804 * sin(2 * F) + 0.00454 * E * sin(N - M) + 0.00204 * E * E * sin(2 * M) - 0.0018 * sin(N - 2 * F) - 0.0007 * sin(N + 2 * F) - 0.0004 * sin(3 * N) - 0.00034 * E * sin(2 * N - M) + 0.00032 * E * sin(M + 2 * F) + 0.00032 * E * sin(M - 2 * F) - 0.00017 * sin(O);
    const W = 0.00306 - 0.00038 * E * cos(M) + 0.00026 * cos(N) - 0.00002 * cos(N - M) + 0.00002 * cos(N + M) + 0.00002 * cos(2 * F);
    jde += q === 1 ? W : -W;
  }
  return dateOf(jde - 69 / 86400);
}
function moonAt(d: Date) {
  const T = (jdOf(d) + 69 / 86400 - 2451545) / 36525;
  const D = 297.8501921 + 445267.1114034 * T - 0.0018819 * T * T;
  const M = 357.5291092 + 35999.0502909 * T;
  const N = 134.9633964 + 477198.8675055 * T + 0.0087414 * T * T;
  const i = 180 - D - 6.289 * sin(N) + 2.1 * sin(M) - 1.274 * sin(2 * D - N) - 0.658 * sin(2 * D) - 0.214 * sin(2 * N) - 0.11 * sin(D);
  const el = (((180 - i) % 360) + 360) % 360;
  return { lit: (1 + cos(i)) / 2, el };
}
const PHASES = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
function phaseName(el: number) {
  for (let q = 0; q < 4; q++) if (Math.abs(((el - q * 90 + 540) % 360) - 180) < 6.1) return PHASES[q * 2];
  return PHASES[Math.floor(el / 90) * 2 + 1];
}
function moonSvg(el: number, size: number, south: boolean) {
  const g = svg('svg', { viewBox: '-52 -52 104 104', width: size, height: size, role: 'img', 'aria-label': phaseName(el), style: 'flex:none' });
  const lit = (1 - cos(el)) / 2;
  const right = el < 180 !== south;
  const rx = 50 * Math.abs(1 - 2 * lit);
  const s = right ? 1 : 0;
  g.append(
    svg('circle', { r: 50, fill: '#2b2d3a' }),
    svg('path', { d: `M0,-50 A50,50 0 0 ${s} 0,50 A${rx},50 0 0 ${lit > 0.5 ? s : 1 - s} 0,-50 Z`, fill: '#f4efd8' }),
    svg('circle', { r: 50, fill: 'none', stroke: '#8a8a99', 'stroke-width': 1 }),
  );
  return g;
}
const moon = calcTool({
  fields: [
    { key: 'date', label: 'Date', type: 'date', default: todayISO() },
    { key: 'time', label: 'Time', type: 'time', default: '21:00' },
    { key: 'hemi', label: 'Seen from', type: 'segmented', options: [{ value: 'n', label: 'Northern' }, { value: 's', label: 'Southern' }], default: 'n', hint: 'Hemisphere' },
  ],
  compute: (v) => {
    const d0 = parseISODate(v.date);
    if (!d0) return bad('Pick a date.');
    if (d0.getFullYear() < 1600 || d0.getFullYear() > 2400) return bad('Choose a year between 1600 and 2400.');
    const t = mins(v.time);
    const d = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate(), 0, isNum(t) ? t : 1260);
    const south = v.hemi === 's';
    const m = moonAt(d);
    const k0 = Math.floor((jdOf(d) - 2451550.1) / 29.530588861);
    let last = phaseTime(k0 - 1);
    for (const k of [k0, k0 + 1]) if (phaseTime(k) <= d) last = phaseTime(k);
    const next: [string, Date][] = [];
    for (let k = (k0 - 1) * 4; next.length < 12 && k < (k0 + 8) * 4; k++) {
      const x = phaseTime(k / 4);
      if (x > d) next.push([PHASES[(((k % 4) + 4) % 4) * 2], x]);
    }
    const when = (x: Date) => x.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const inDays = (x: Date) => `in ${fmt((x.getTime() - d.getTime()) / 86400000, 1)} days`;
    const full = next.find((x) => x[0] === 'Full moon')!;
    const nw = next.find((x) => x[0] === 'New moon')!;
    const y = d.getFullYear();
    const mo = d.getMonth();
    const count = new Date(y, mo + 1, 0).getDate();
    const cal = h(
      'div',
      { style: 'display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;text-align:center;font-size:.86rem' },
      WEEKDAYS.map((w) => h('div', { style: 'color:var(--text-3)' }, w.slice(0, 2))),
      Array.from({ length: new Date(y, mo, 1).getDay() }, () => h('div')),
      Array.from({ length: count }, (_, i) => {
        const x = moonAt(new Date(y, mo, i + 1, 21));
        return h('div', { title: `${phaseName(x.el)}, ${fmt(x.lit * 100, 0)}% lit`, style: `display:flex;flex-direction:column;align-items:center;gap:3px;padding:5px 0;border-radius:8px;${i + 1 === d.getDate() ? 'background:var(--accent-soft)' : ''}` }, moonSvg(x.el, 24, south), String(i + 1));
      }),
    );
    return {
      results: [
        { label: 'Moon phase', value: phaseName(m.el), big: true, hint: `${when(d)}` },
        { label: 'Lit by the sun', value: `${fmt(m.lit * 100, 1)}%` },
        { label: 'Moon age', value: `${fmt((d.getTime() - last.getTime()) / 86400000, 1)} days`, hint: 'since the last new moon' },
        { label: 'Next full moon', value: longDate(full[1]), hint: inDays(full[1]) },
        { label: 'Next new moon', value: longDate(nw[1]), hint: inDays(nw[1]) },
      ],
      element: col(
        h('div', { style: 'display:flex;justify-content:center;padding:8px' }, moonSvg(m.el, 170, south)),
        panel(d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }), cal),
        dataTable(['Phase', 'Date and time (your time zone)'], next.map(([n, x]) => [n, when(x)]), { title: 'Upcoming phases', csvName: 'moon-phases.csv' }),
      ),
      note: 'Computed on your device with Jean Meeus’ astronomical formulas. Phase times are accurate to within a few minutes for modern dates.',
    };
  },
});

// ---------------------------------------------------------------------------
const leap = calcTool({
  fields: [
    { key: 'y', label: 'Year', type: 'number', default: new Date().getFullYear(), min: 1, max: 999999, step: 1 },
    { key: 'a', label: 'List leap years from', type: 'number', default: 2000, min: 1, step: 1 },
    { key: 'b', label: 'to', type: 'number', default: 2060, min: 1, step: 1 },
  ],
  compute: (v) => {
    const y = v.y;
    if (!Number.isInteger(y) || y < 1 || y > 999999) return bad('Enter a whole year above zero.');
    const yes = isLeap(y);
    const why = y % 4 ? `${y} cannot be divided by 4.` : y % 100 ? `${y} can be divided by 4 and is not a century year.` : y % 400 ? `${y} is a century year that cannot be divided by 400.` : `${y} can be divided by 400.`;
    let n = y + 1;
    while (!isLeap(n)) n++;
    let p = y - 1;
    while (p > 0 && !isLeap(p)) p--;
    const list: number[] = [];
    if (Number.isInteger(v.a) && Number.isInteger(v.b) && v.b >= v.a && v.b - v.a <= 4000) for (let i = Math.max(1, v.a); i <= v.b; i++) if (isLeap(i)) list.push(i);
    const jan = new Date(2000, 0, 1);
    jan.setFullYear(y);
    const feb = new Date(2000, 1, 29);
    feb.setFullYear(yes ? y : n);
    return {
      results: [
        { label: `Is ${y} a leap year?`, value: yes ? 'Yes' : 'No', big: true, hint: why },
        { label: 'Days in the year', value: yes ? 366 : 365 },
        { label: 'Next leap year', value: String(n) },
        { label: 'Previous leap year', value: p > 0 ? String(p) : '—' },
        { label: '1 January is a', value: WEEKDAYS[jan.getDay()] },
        { label: `29 February ${yes ? y : n} is a`, value: WEEKDAYS[feb.getDay()] },
      ],
      element: list.length ? panel(`${list.length} leap years from ${v.a} to ${v.b}`, bigText(list.join(', '))) : notice('Enter a start year, and an end year up to 4,000 years later, to see a list.', 'info'),
      note: 'Rule: divisible by 4, except century years, which must be divisible by 400. The Gregorian calendar began in 1582; earlier years follow the same rule here.',
    };
  },
});

// ---------------------------------------------------------------------------
const whatDay = calcTool({
  fields: [{ key: 'd', label: 'Date', type: 'date', default: '1947-08-15' }],
  compute: (v) => {
    const d = parseISODate(v.d);
    if (!d) return bad('Pick a date.');
    if (Number(String(v.d).slice(0, 4)) < 100) return bad('Enter a full four-digit year.');
    const y = d.getFullYear();
    const now = parseISODate(todayISO())!;
    const diff = daysBetween(d, now);
    const wd = WEEKDAYS[d.getDay()];
    const same: number[] = [];
    for (let i = y + 1; same.length < 8 && i < y + 60; i++) {
      const x = new Date(i, d.getMonth(), d.getDate());
      if (x.getMonth() === d.getMonth() && x.getDay() === d.getDay()) same.push(i);
    }
    const f = (o: Intl.DateTimeFormatOptions) => d.toLocaleDateString('en-US', o);
    const total = isLeap(y) ? 366 : 365;
    return {
      results: [
        { label: f({ year: 'numeric', month: 'long', day: 'numeric' }), value: wd, big: true, hint: diff === 0 ? 'that is today' : diff > 0 ? `${fmt(diff)} days ago` : `in ${fmt(-diff)} days` },
        { label: diff >= 0 ? 'Time since' : 'Time until', value: ymdText(diff >= 0 ? ymdDiff(d, now) : ymdDiff(now, d)) },
        { label: 'Day of the year', value: `${dayOfYear(d)} of ${total}` },
        { label: 'ISO week', value: `Week ${isoWeek(d).week}, ${isoWeek(d).year}` },
        { label: 'Leap year', value: isLeap(y) ? 'Yes' : 'No' },
      ],
      element: dataTable(['Year', 'Weekday'], Array.from({ length: 11 }, (_, i) => y - 5 + i).filter((i) => i >= 100).map((i) => { const x = new Date(i, d.getMonth(), d.getDate()); return [String(i), x.getMonth() === d.getMonth() ? WEEKDAYS[x.getDay()] : 'No 29 February']; }), { title: 'The same date in nearby years', highlight: (r) => r[0] === String(y) }),
      note: `${f({ month: 'long', day: 'numeric' })} next falls on a ${wd} in ${same.join(', ')}. Dates before 1582 use the modern calendar extended backwards.`,
    };
  },
});

// ---------------------------------------------------------------------------
const SIGNS: [string, string, number, number, string, string, string][] = [
  // name, symbol, month, day (start), element, quality, ruler
  ['Capricorn', '♑', 12, 22, 'Earth', 'Cardinal', 'Saturn'],
  ['Aquarius', '♒', 1, 20, 'Air', 'Fixed', 'Uranus'],
  ['Pisces', '♓', 2, 19, 'Water', 'Mutable', 'Neptune'],
  ['Aries', '♈', 3, 21, 'Fire', 'Cardinal', 'Mars'],
  ['Taurus', '♉', 4, 20, 'Earth', 'Fixed', 'Venus'],
  ['Gemini', '♊', 5, 21, 'Air', 'Mutable', 'Mercury'],
  ['Cancer', '♋', 6, 21, 'Water', 'Cardinal', 'Moon'],
  ['Leo', '♌', 7, 23, 'Fire', 'Fixed', 'Sun'],
  ['Virgo', '♍', 8, 23, 'Earth', 'Mutable', 'Mercury'],
  ['Libra', '♎', 9, 23, 'Air', 'Cardinal', 'Venus'],
  ['Scorpio', '♏', 10, 23, 'Water', 'Fixed', 'Pluto'],
  ['Sagittarius', '♐', 11, 22, 'Fire', 'Mutable', 'Jupiter'],
];
const RASHI: Record<string, string> = { Aries: 'Mesh', Taurus: 'Vrishabh', Gemini: 'Mithun', Cancer: 'Kark', Leo: 'Simha', Virgo: 'Kanya', Libra: 'Tula', Scorpio: 'Vrishchik', Sagittarius: 'Dhanu', Capricorn: 'Makar', Aquarius: 'Kumbh', Pisces: 'Meen' };
const TRAITS: Record<string, string> = { Fire: 'energetic, direct and enthusiastic', Earth: 'practical, patient and reliable', Air: 'curious, social and quick-thinking', Water: 'sensitive, intuitive and caring' };
const zodiac = calcTool({
  fields: [{ key: 'd', label: 'Date of birth', type: 'date', default: '1998-11-05' }],
  compute: (v) => {
    const d = parseISODate(v.d);
    if (!d) return bad('Pick a date of birth.');
    const m = d.getMonth() + 1;
    const day = d.getDate();
    const cur0 = SIGNS.find((s) => s[2] === m)!;
    const i = day >= cur0[3] ? SIGNS.indexOf(cur0) : (SIGNS.indexOf(cur0) + 11) % 12;
    const s = SIGNS[i];
    const label = (k: number) => {
      const a = SIGNS[k];
      const b = SIGNS[(k + 1) % 12];
      const f = (mo: number, dd: number) => new Date(2001, mo - 1, dd).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
      return `${f(a[2], a[3])} – ${f(b[2], b[3] - 1)}`;
    };
    const friend = { Fire: 'Fire and Air', Air: 'Air and Fire', Earth: 'Earth and Water', Water: 'Water and Earth' }[s[4]];
    const edge = Math.abs(day - cur0[3]) <= 1;
    return {
      results: [
        { label: 'Your sun sign', value: `${s[1]} ${s[0]}`, big: true, hint: label(i) },
        { label: 'Name in Hindi', value: RASHI[s[0]], hint: 'the same sign, Western dates' },
        { label: 'Element', value: s[4] },
        { label: 'Quality', value: s[5] },
        { label: 'Ruling planet', value: s[6] },
        { label: 'Gets along with', value: `${friend} signs` },
      ],
      element: dataTable(['Sign', 'Dates', 'Element'], SIGNS.map((x, k) => [`${x[1]} ${x[0]}`, label(k), x[4]]), { title: 'All zodiac signs', highlight: (_r, k) => k === i }),
      note: `Astrology describes ${s[4].toLowerCase()} signs as ${TRAITS[s[4]]}. ${edge ? 'You were born next to a sign change; the exact day shifts by a day in some years, so check a chart for your birth year. ' : ''}This is the Western sun sign. A Vedic rashi is based on the moon and needs the birth time and place. For fun, not science.`,
    };
  },
});

// ---------------------------------------------------------------------------
const ANIMALS = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];
const ELEMS = ['Metal', 'Water', 'Wood', 'Fire', 'Earth'];
const AN_TRAITS = ['quick-witted and resourceful', 'steady and hard-working', 'brave and competitive', 'gentle and careful', 'confident and ambitious', 'wise and private', 'active and free-spirited', 'kind and creative', 'clever and playful', 'observant and punctual', 'loyal and honest', 'generous and easy-going'];
let zh: Intl.DateTimeFormat | null = null;
/** Chinese lunar year that contains a date (Intl Chinese calendar, falls back to 4 February). */
function lunarYear(d: Date): { y: number; exact: boolean } {
  try {
    zh ??= new Intl.DateTimeFormat('en-u-ca-chinese', { year: 'numeric', month: 'numeric', day: 'numeric' });
    const p = zh.formatToParts(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12)).find((x) => (x.type as string) === 'relatedYear');
    const n = Number(p?.value);
    // The calendar built into browsers is a day off in these two years, where the new moon falls close to midnight in Beijing.
    const start = { 2027: 6, 2030: 3 }[d.getFullYear() as 2027 | 2030];
    if (start && d.getMonth() === 1) return { y: d.getFullYear() - Number(d.getDate() < start), exact: true };
    if (Number.isFinite(n) && Math.abs(n - d.getFullYear()) <= 1) return { y: n, exact: true };
  } catch {
    /* fall through */
  }
  return { y: d.getMonth() === 0 || (d.getMonth() === 1 && d.getDate() < 4) ? d.getFullYear() - 1 : d.getFullYear(), exact: false };
}
const chinese = calcTool({
  fields: [{ key: 'd', label: 'Date of birth', type: 'date', default: '2000-01-20' }],
  compute: (v) => {
    const d = parseISODate(v.d);
    if (!d) return bad('Pick a date of birth.');
    if (d.getFullYear() < 1900 || d.getFullYear() > 2100) return bad('Choose a year between 1900 and 2100.');
    const { y, exact } = lunarYear(d);
    const ix = (n: number) => (((n - 4) % 12) + 12) % 12;
    const el = (n: number) => ELEMS[Math.floor((n % 10) / 2)];
    const i = ix(y);
    let start: Date | null = null;
    if (exact) for (let k = 20; k < 53 && !start; k++) if (lunarYear(new Date(y, 0, k)).y === y) start = new Date(y, 0, k);
    const best = [(i + 4) % 12, (i + 8) % 12, (13 - i) % 12];
    const years = Array.from({ length: 9 }, (_, k) => y - 48 + k * 12);
    return {
      results: [
        { label: 'Your animal', value: `${el(y)} ${ANIMALS[i]}`, big: true, hint: `Chinese year ${y}` },
        { label: 'Element', value: el(y) },
        { label: 'Energy', value: y % 2 === 0 ? 'Yang' : 'Yin' },
        { label: 'That year began on', value: start ? longDate(start) : 'late January or February' },
        { label: 'Best matches', value: best.map((k) => ANIMALS[k]).join(', ') },
        { label: 'Opposite sign', value: ANIMALS[(i + 6) % 12] },
      ],
      element: dataTable(['Chinese year', 'Animal and element'], years.map((n) => [String(n), `${el(n)} ${ANIMALS[i]}`]), { title: `Years of the ${ANIMALS[i]}`, highlight: (r) => r[0] === String(y) }),
      note: `${y !== d.getFullYear() ? `You were born before the Chinese New Year of ${d.getFullYear()}, so your sign belongs to ${y}. ` : ''}${exact ? '' : 'Your browser has no Chinese calendar, so 4 February was used as the start of the year. '}Tradition describes the ${ANIMALS[i]} as ${AN_TRAITS[i]}. For fun, not science.`,
    };
  },
});

// ---------------------------------------------------------------------------
const MEAN: Record<number, string> = { 1: 'Leader: independent, original, driven', 2: 'Peacemaker: cooperative, tactful, sensitive', 3: 'Communicator: creative, cheerful, expressive', 4: 'Builder: organised, honest, hard-working', 5: 'Explorer: adaptable, curious, freedom-loving', 6: 'Caregiver: responsible, warm, protective', 7: 'Thinker: analytical, private, spiritual', 8: 'Achiever: ambitious, practical, confident', 9: 'Humanitarian: generous, idealistic, wise', 11: 'Master number: intuitive and inspiring', 22: 'Master number: turns big plans into reality', 33: 'Master number: the teacher who helps others' };
const digits = (n: number) => String(n).split('').reduce((a, x) => a + Number(x), 0);
const reduce = (n: number, master: boolean) => {
  while (n > 9 && !(master && (n === 11 || n === 22 || n === 33))) n = digits(n);
  return n;
};
const CHALDEAN: Record<string, number> = Object.fromEntries(['AIJQY', 'BKR', 'CGLS', 'DMT', 'EHNX', 'UVW', 'OZ', 'FP'].flatMap((s, i) => s.split('').map((c) => [c, i + 1])));
const numerology = calcTool({
  fields: [
    { key: 'name', label: 'Full name', type: 'text', default: 'Asha Verma', placeholder: 'Latin letters' },
    { key: 'd', label: 'Date of birth', type: 'date', default: '1995-07-14' },
    { key: 'sys', label: 'Letter system', type: 'segmented', options: [{ value: 'p', label: 'Pythagorean' }, { value: 'c', label: 'Chaldean' }], default: 'p' },
    { key: 'master', label: 'Keep master numbers 11, 22 and 33', type: 'checkbox', default: true },
  ],
  compute: (v) => {
    const d = parseISODate(v.d);
    if (!d) return bad('Pick a date of birth.');
    const L = String(v.name).normalize('NFD').toUpperCase().replace(/[^A-Z]/g, '').split('').filter(Boolean);
    const val = (c: string) => (v.sys === 'c' ? CHALDEAN[c] : ((c.charCodeAt(0) - 65) % 9) + 1);
    const sum = (f: (c: string) => boolean) => L.filter(f).reduce((a, c) => a + val(c), 0);
    const vow = (c: string) => 'AEIOU'.includes(c);
    const R = (n: number) => reduce(n, v.master);
    const day = d.getDate();
    const mo = d.getMonth() + 1;
    const y = d.getFullYear();
    const path = R(R(day) + R(mo) + R(digits(y)));
    const now = new Date();
    const items: [string, number, string][] = [
      ['Life path', path, 'day + month + year of birth'],
      ['Birthday (mulank)', reduce(day, false), 'day of birth only'],
      ['Personal year', reduce(digits(day) + digits(mo) + digits(now.getFullYear()), false), `for ${now.getFullYear()}`],
    ];
    if (L.length) items.push(['Expression / destiny', R(sum(() => true)), 'all letters of the name'], ['Soul urge', R(sum(vow)), 'vowels'], ['Personality', R(sum((c) => !vow(c))), 'consonants']);
    const ok = items.filter((x) => x[1] > 0);
    return {
      results: ok.map(([label, n, hint], i) => ({ label, value: n, hint, big: i === 0 })),
      element: col(
        dataTable(['Number', 'Value', 'Traditional meaning'], ok.map(([l, n]) => [l, n, MEAN[n] ?? '']), { title: 'What the numbers stand for', csvName: 'numerology.csv' }),
        L.length ? panel('Letter values', h('div', { class: 'tk-row', style: 'gap:6px' }, L.slice(0, 60).map((c) => h('div', { style: 'min-width:30px;text-align:center;padding:4px;border:1px solid var(--border);border-radius:8px' }, h('div', { style: 'font-weight:700' }, c), h('div', { class: 'tk-hint' }, String(val(c))))))) : null,
      ),
      note: L.length ? 'Numerology is a tradition, not a science. Use it for fun.' : 'Type a name in Latin letters to see the name numbers too.',
    };
  },
});

export default {
  'days-until': daysUntil,
  'birthday-countdown': birthday,
  'business-days-until': businessDays,
  'time-card-calculator': timeCard,
  'decimal-time-converter': decimalTime,
  'military-time': military,
  'moon-phase': moon,
  'leap-year-checker': leap,
  'what-day-was-it': whatDay,
  'zodiac-sign': zodiac,
  'chinese-zodiac': chinese,
  'numerology-number': numerology,
};
