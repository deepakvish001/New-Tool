/** Date & time calculators. */
import { calcTool, type CalcResult } from '../../lib/factories';
import { h, fmt, copyButton } from '../../lib/ui';
import { dataTable, parseISODate, isoDate, todayISO, longDate, col, isNum } from './_kit';
import {
  DAY,
  WEEKDAYS,
  isoWeek,
  dayOfYear,
  isLeap,
  daysBetween,
  ymdDiff,
  addMonthsClamp,
  zoneParts,
  offsetStr,
  zoneOptions,
  localTz,
  pad,
} from './_time';

const bad = (msg: string): CalcResult => ({ error: msg });
const plural = (n: number, w: string) => `${fmt(n)} ${w}${n === 1 ? '' : 's'}`;
const shortDate = (d: Date) => d.toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });

function nowLocalInput(offsetMin = 0): string {
  const d = new Date(Date.now() + offsetMin * 60000);
  return `${isoDate(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function parseLocalDT(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/.exec(s ?? '');
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] ?? 0));
  return Number.isNaN(d.getTime()) ? null : d;
}
function hms(totalSec: number, showDays = false): string {
  const neg = totalSec < 0;
  let s = Math.round(Math.abs(totalSec));
  const d = showDays ? Math.floor(s / 86400) : 0;
  s -= d * 86400;
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return `${neg ? '−' : ''}${d ? d + 'd ' : ''}${hh}:${pad(mm)}:${pad(ss)}`;
}
function words(totalSec: number): string {
  let s = Math.round(Math.abs(totalSec));
  const parts: string[] = [];
  const units: [number, string][] = [
    [86400, 'day'],
    [3600, 'hour'],
    [60, 'minute'],
    [1, 'second'],
  ];
  for (const [u, n] of units) {
    const q = Math.floor(s / u);
    s -= q * u;
    if (q) parts.push(plural(q, n));
  }
  return (totalSec < 0 ? 'minus ' : '') + (parts.join(', ') || '0 seconds');
}

// ---------------------------------------------------------------------------
// Time calculator: total a list of durations
// ---------------------------------------------------------------------------
function parseDuration(line: string, colon: 'hm' | 'ms', plain: 'h' | 'm' | 's'): number | null {
  let t = line.trim().toLowerCase();
  if (!t) return null;
  let sign = 1;
  if (/^[-−–]/.test(t)) {
    sign = -1;
    t = t.slice(1).trim();
  } else if (t.startsWith('+')) t = t.slice(1).trim();
  if (/^\d+(:\d{1,2}){1,2}(\.\d+)?$/.test(t)) {
    const p = t.split(':').map(Number);
    if (p.length === 3) return sign * (p[0] * 3600 + p[1] * 60 + p[2]);
    return sign * (colon === 'hm' ? p[0] * 3600 + p[1] * 60 : p[0] * 60 + p[1]);
  }
  if (/^\d+(\.\d+)?$/.test(t)) return sign * Number(t) * (plain === 'h' ? 3600 : plain === 'm' ? 60 : 1);
  const re = /(\d+(?:\.\d+)?)\s*(days?|d|hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s)\b/g;
  let total = 0;
  let found = false;
  let m: RegExpExecArray | null;
  while ((m = re.exec(t))) {
    found = true;
    const v = Number(m[1]);
    const u = m[2][0];
    total += v * (u === 'd' ? 86400 : u === 'h' ? 3600 : u === 'm' ? 60 : 1);
  }
  return found ? sign * total : NaN;
}
const timeCalc = calcTool({
  fields: [
    {
      key: 'list',
      label: 'Durations (one per line, start with − to subtract)',
      type: 'textarea',
      rows: 7,
      default: '1:45\n2h 30m\n0:50:20\n-15m\n3.5h',
      hint: 'Formats: 1:30, 1:30:15, 2h 15m 10s, 45m, 1.5h, 1d 2h.',
    },
    { key: 'colon', label: 'Two-part times like 1:30 mean', type: 'segmented', options: [{ value: 'hm', label: 'h:mm' }, { value: 'ms', label: 'm:ss' }], default: 'hm' },
    { key: 'plain', label: 'Plain numbers are', type: 'segmented', options: [{ value: 'h', label: 'Hours' }, { value: 'm', label: 'Minutes' }, { value: 's', label: 'Seconds' }], default: 'h' },
    { key: 'start', label: 'Add the total to a clock time (optional)', type: 'time', default: '' },
  ],
  compute: (v) => {
    const rows: (string | number)[][] = [];
    let total = 0;
    let bads = 0;
    String(v.list)
      .split('\n')
      .forEach((line, i) => {
        if (!line.trim()) return;
        const s = parseDuration(line, v.colon, v.plain);
        if (s === null) return;
        if (!Number.isFinite(s)) {
          bads++;
          rows.push([i + 1, line.trim(), 'not understood', '']);
          return;
        }
        total += s;
        rows.push([i + 1, line.trim(), hms(s), hms(total)]);
      });
    if (!rows.length) return bad('Enter at least one duration.');
    const results: CalcResult['results'] = [
      { label: 'Total', value: hms(total), big: true, hint: words(total) },
      { label: 'Decimal hours', value: fmt(total / 3600, 4) },
      { label: 'Total minutes', value: fmt(total / 60, 2) },
      { label: 'Total seconds', value: fmt(total, 0) },
      { label: 'Days, hours…', value: hms(total, true) },
    ];
    const m = /^(\d{2}):(\d{2})$/.exec(v.start || '');
    if (m) {
      const startSec = +m[1] * 3600 + +m[2] * 60;
      let end = startSec + total;
      const dayShift = Math.floor(end / 86400);
      end = ((end % 86400) + 86400) % 86400;
      results.push({ label: `${v.start} + total`, value: `${pad(Math.floor(end / 3600))}:${pad(Math.floor((end % 3600) / 60))}`, hint: dayShift ? `${dayShift > 0 ? '+' : ''}${dayShift} day${Math.abs(dayShift) === 1 ? '' : 's'}` : 'same day' });
    }
    return {
      results,
      element: dataTable(['#', 'Entry', 'Duration', 'Running total'], rows, { title: 'Entries', csvName: 'time-total.csv' }),
      note: bads ? `${bads} line(s) could not be read and were skipped.` : undefined,
    };
  },
});

// ---------------------------------------------------------------------------
function businessDays(a: Date, b: Date, working = [1, 2, 3, 4, 5], holidays: Set<string> = new Set()) {
  // inclusive of a, exclusive of b; whole weeks are counted arithmetically
  const total = daysBetween(a, b);
  if (total <= 0) return 0;
  const weeks = Math.floor(total / 7);
  let n = holidays.size ? 0 : weeks * working.length;
  const d = new Date(a);
  if (!holidays.size) d.setDate(d.getDate() + weeks * 7);
  let guard = 0;
  while (daysBetween(d, b) > 0 && guard++ < 400000) {
    if (working.includes(d.getDay()) && !holidays.has(isoDate(d))) n++;
    d.setDate(d.getDate() + 1);
  }
  return n;
}

const dateDiff = calcTool({
  fields: [
    { key: 'a', label: 'Start date', type: 'date', default: todayISO() },
    { key: 'b', label: 'End date', type: 'date', default: `${new Date().getFullYear() + 1}-01-01` },
    { key: 'incl', label: 'Include the end date (add 1 day)', type: 'checkbox', default: false },
  ],
  compute: (v) => {
    let a = parseISODate(v.a);
    let b = parseISODate(v.b);
    if (!a || !b) return bad('Choose both dates.');
    let neg = false;
    if (b < a) {
      [a, b] = [b, a];
      neg = true;
    }
    const bEff = new Date(b);
    if (v.incl) bEff.setDate(bEff.getDate() + 1);
    const days = daysBetween(a, bEff);
    const { y, m, d, months } = ymdDiff(a, bEff);
    const biz = businessDays(a, bEff);
    return {
      results: [
        { label: neg ? 'Time between (end is before start)' : 'Time between', value: [y && plural(y, 'year'), m && plural(m, 'month'), plural(d, 'day')].filter(Boolean).join(', '), big: true },
        { label: 'Total days', value: fmt(days) },
        { label: 'Weeks', value: `${fmt(Math.floor(days / 7))} weeks ${days % 7 ? plural(days % 7, 'day') : ''}`.trim() },
        { label: 'Total months', value: `${fmt(months)} months ${d ? plural(d, 'day') : ''}`.trim() },
        { label: 'Business days (Mon–Fri)', value: fmt(biz) },
        { label: 'Weekend days', value: fmt(days - biz) },
        { label: 'Hours', value: fmt(days * 24) },
        { label: 'Minutes', value: fmt(days * 1440) },
        { label: 'Seconds', value: fmt(days * 86400) },
      ],
      note: `From ${longDate(a)} to ${longDate(b)}${v.incl ? ', counting the end date' : ' (end date not counted)'}. Business days exclude Saturdays and Sundays but not public holidays; use the Working Days Calculator for holidays.`,
    };
  },
});

// ---------------------------------------------------------------------------
const weekNumber = calcTool({
  fields: [{ key: 'date', label: 'Date', type: 'date', default: todayISO() }],
  compute: (v) => {
    const d = parseISODate(v.date);
    if (!d) return bad('Choose a date.');
    const { week, year } = isoWeek(d);
    const mon = new Date(d);
    mon.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    const sun = new Date(mon);
    sun.setDate(mon.getDate() + 6);
    const jan1 = new Date(d.getFullYear(), 0, 1);
    const usWeek = Math.floor((dayOfYear(d) - 1 + jan1.getDay()) / 7) + 1;
    const doy = dayOfYear(d);
    const yearDays = isLeap(d.getFullYear()) ? 366 : 365;
    // all ISO weeks of the ISO year
    const rows: (string | number)[][] = [];
    const jan4 = new Date(year, 0, 4);
    const w1 = new Date(jan4);
    w1.setDate(jan4.getDate() - ((jan4.getDay() + 6) % 7));
    for (let i = 0; i < 53; i++) {
      const s = new Date(w1);
      s.setDate(w1.getDate() + i * 7);
      if (isoWeek(s).year !== year) break;
      const e = new Date(s);
      e.setDate(s.getDate() + 6);
      rows.push([`W${pad(i + 1)}`, shortDate(s), shortDate(e)]);
    }
    return {
      results: [
        { label: 'ISO week number', value: `Week ${week}`, big: true, hint: `${year}-W${pad(week)}-${(d.getDay() + 6) % 7 + 1}` },
        { label: 'Week runs', value: `${shortDate(mon)} – ${shortDate(sun)}` },
        { label: 'Day of the year', value: `${doy} of ${yearDays}`, hint: `${yearDays - doy} days left` },
        { label: 'Weekday', value: WEEKDAYS[d.getDay()] },
        { label: 'Quarter', value: `Q${Math.floor(d.getMonth() / 3) + 1}` },
        { label: 'US week number', value: `Week ${usWeek}`, hint: 'weeks start Sunday, Jan 1 is in week 1' },
        { label: 'Weeks in ISO year', value: rows.length },
      ],
      element: dataTable(['Week', 'Monday', 'Sunday'], rows, { title: `All ISO weeks of ${year}`, csvName: `iso-weeks-${year}.csv`, highlight: (r) => r[0] === `W${pad(week)}` }),
      note: 'ISO 8601 weeks start on Monday, and week 1 is the week containing the year’s first Thursday.',
    };
  },
});

// ---------------------------------------------------------------------------
const isoFormatter = calcTool({
  fields: [
    { key: 'src', label: 'Date & time', type: 'segmented', options: [{ value: 'now', label: 'Now' }, { value: 'pick', label: 'Pick' }, { value: 'text', label: 'Parse text' }], default: 'now' },
    { key: 'dt', label: 'Local date & time', type: 'datetime-local', default: nowLocalInput(), showIf: (v) => v.src === 'pick' },
    { key: 'text', label: 'Date text or Unix timestamp', type: 'text', default: '2026-03-15T14:30:00Z', mono: true, showIf: (v) => v.src === 'text', placeholder: 'ISO, RFC 2822, "March 5 2026 10:00", 1767225600' },
    { key: 'tz', label: 'Show in time zone', type: 'select', options: [{ value: 'UTC', label: 'UTC' }, ...zoneOptions()], default: localTz() },
  ],
  compute: (v) => {
    let d: Date | null;
    if (v.src === 'now') d = new Date();
    else if (v.src === 'pick') d = parseLocalDT(v.dt);
    else {
      const t = String(v.text).trim();
      if (/^-?\d{9,13}$/.test(t)) d = new Date(t.length > 11 ? Number(t) : Number(t) * 1000);
      else d = t ? new Date(t) : null;
    }
    if (!d || Number.isNaN(d.getTime())) return bad('Could not read that date. Try an ISO date like 2026-03-15T14:30:00Z.');
    const tz = v.tz || 'UTC';
    const p = zoneParts(d, tz);
    const off = offsetStr(p.offset);
    const date = `${p.y}-${pad(p.mo)}-${pad(p.d)}`;
    const time = `${pad(p.h)}:${pad(p.mi)}:${pad(p.s)}`;
    const wall = new Date(Date.UTC(p.y, p.mo - 1, p.d));
    const wk = isoWeek(new Date(p.y, p.mo - 1, p.d));
    const ordinal = dayOfYear(new Date(p.y, p.mo - 1, p.d));
    const wd = wall.getUTCDay();
    const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][wd];
    const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][p.mo - 1];
    const rows: [string, string][] = [
      ['ISO 8601 (with offset)', `${date}T${time}${p.offset === 0 && tz === 'UTC' ? 'Z' : off}`],
      ['ISO 8601 UTC', d.toISOString().replace(/\.\d{3}Z$/, 'Z')],
      ['ISO 8601 UTC with ms', d.toISOString()],
      ['ISO 8601 basic', `${date.replace(/-/g, '')}T${time.replace(/:/g, '')}${offsetStr(p.offset, false)}`],
      ['Date only', date],
      ['Time only', `${time}${off}`],
      ['Week date', `${wk.year}-W${pad(wk.week)}-${((wd + 6) % 7) + 1}`],
      ['Ordinal date', `${p.y}-${pad(ordinal, 3)}`],
      ['RFC 3339', `${date} ${time}${off}`],
      ['RFC 2822 / email', `${DOW}, ${pad(p.d)} ${MON} ${p.y} ${time} ${offsetStr(p.offset, false)}`],
      ['HTTP date (UTC)', d.toUTCString()],
      ['Unix timestamp (s)', String(Math.floor(d.getTime() / 1000))],
      ['Unix timestamp (ms)', String(d.getTime())],
      ['Readable', d.toLocaleString('en-US', { timeZone: tz, dateStyle: 'full', timeStyle: 'long' })],
    ];
    return {
      results: [{ label: `ISO 8601 in ${tz}`, value: rows[0][1], big: true }],
      element: dataTable(
        ['Format', 'Value', ''],
        rows.map(([k, val]) => [k, h('code', { style: 'font-family:var(--mono);font-size:.85rem' }, val), copyButton(() => val)]),
        { title: 'All formats', maxRows: 50 },
      ),
    };
  },
});

// ---------------------------------------------------------------------------
const LANGS = [
  ['en', 'English'],
  ['hi', 'Hindi'],
  ['es', 'Spanish'],
  ['fr', 'French'],
  ['de', 'German'],
  ['pt', 'Portuguese'],
  ['it', 'Italian'],
  ['ja', 'Japanese'],
  ['zh', 'Chinese'],
  ['ar', 'Arabic'],
  ['ru', 'Russian'],
  ['bn', 'Bengali'],
  ['ta', 'Tamil'],
];
function relParts(diffMs: number): [number, Intl.RelativeTimeFormatUnit] {
  const s = diffMs / 1000;
  const a = Math.abs(s);
  if (a < 45) return [Math.round(s), 'second'];
  if (a < 2700) return [Math.round(s / 60), 'minute'];
  if (a < 79200) return [Math.round(s / 3600), 'hour'];
  if (a < 6 * 86400) return [Math.round(s / 86400), 'day'];
  if (a < 26 * 86400) return [Math.round(s / 604800), 'week'];
  if (a < 320 * 86400) return [Math.round(s / 2629746), 'month'];
  return [Math.round(s / 31556952), 'year'];
}
const relative = calcTool({
  fields: [
    { key: 'dt', label: 'Date & time', type: 'datetime-local', default: nowLocalInput(-3 * 1440 - 125) },
    { key: 'ref', label: 'Compared with', type: 'segmented', options: [{ value: 'now', label: 'Now' }, { value: 'custom', label: 'Another date' }], default: 'now' },
    { key: 'refdt', label: 'Reference date & time', type: 'datetime-local', default: nowLocalInput(), showIf: (v) => v.ref === 'custom' },
    { key: 'style', label: 'Style', type: 'segmented', options: [{ value: 'long', label: 'Long' }, { value: 'short', label: 'Short' }, { value: 'narrow', label: 'Narrow' }], default: 'long' },
    { key: 'numeric', label: 'Use words like "yesterday" and "next week"', type: 'checkbox', default: true },
  ],
  compute: (v) => {
    const d = parseLocalDT(v.dt);
    const ref = v.ref === 'now' ? new Date() : parseLocalDT(v.refdt);
    if (!d || !ref) return bad('Choose the date and time.');
    const diff = d.getTime() - ref.getTime();
    const [n, unit] = relParts(diff);
    const fmtIn = (lang: string) => new Intl.RelativeTimeFormat(lang, { numeric: v.numeric ? 'auto' : 'always', style: v.style }).format(n, unit);
    const a = diff < 0 ? d : ref;
    const b = diff < 0 ? ref : d;
    const { y, m, d: dd } = ymdDiff(a, b);
    const rest = Math.abs(diff) % DAY;
    const exact = [y && plural(y, 'year'), m && plural(m, 'month'), dd && plural(dd, 'day'), Math.floor(rest / 3600000) && plural(Math.floor(rest / 3600000), 'hour'), Math.floor((rest % 3600000) / 60000) && plural(Math.floor((rest % 3600000) / 60000), 'minute')]
      .filter(Boolean)
      .join(', ');
    return {
      results: [
        { label: diff < 0 ? 'In the past' : diff > 0 ? 'In the future' : 'Right now', value: fmtIn('en'), big: true },
        { label: 'Exact difference', value: exact || 'less than a minute' },
        { label: 'In days', value: fmt(diff / DAY, 3) },
        { label: 'In hours', value: fmt(diff / 3600000, 2) },
        { label: 'In seconds', value: fmt(Math.round(diff / 1000)) },
      ],
      element: dataTable(['Language', 'Phrase'], LANGS.map(([code, name]) => [name, fmtIn(code)]), { title: 'In other languages' }),
      note: 'Rounded to the most natural unit, like most apps do. Uses your browser’s built-in Intl.RelativeTimeFormat.',
    };
  },
});

// ---------------------------------------------------------------------------
const duration = calcTool({
  fields: [
    { key: 'a', label: 'Start', type: 'datetime-local', default: `${todayISO()}T09:00` },
    { key: 'b', label: 'End', type: 'datetime-local', default: `${todayISO()}T17:30` },
    { key: 'brk', label: 'Unpaid breaks (minutes)', type: 'number', default: 30, min: 0 },
    { key: 'rate', label: 'Hourly rate (optional, for pay)', type: 'number', min: 0 },
  ],
  compute: (v) => {
    const a = parseLocalDT(v.a);
    const b = parseLocalDT(v.b);
    if (!a || !b) return bad('Choose the start and end.');
    const sec = (b.getTime() - a.getTime()) / 1000;
    const work = sec - (isNum(v.brk) ? v.brk : 0) * 60;
    return {
      results: [
        { label: sec < 0 ? 'Duration (end is before start)' : 'Duration', value: words(sec), big: true },
        { label: 'h:mm:ss', value: hms(sec) },
        { label: 'Decimal hours', value: fmt(sec / 3600, 4) },
        { label: 'Minutes', value: fmt(sec / 60, 2) },
        { label: 'Seconds', value: fmt(sec, 0) },
        ...(isNum(v.brk) && v.brk > 0 ? [{ label: 'After breaks', value: hms(work), hint: `${fmt(work / 3600, 2)} hours` }] : []),
        ...(isNum(v.rate) && v.rate > 0 ? [{ label: 'Pay', value: fmt((work / 3600) * v.rate, 2) }] : []),
      ],
      note: 'Uses your local time zone, so daylight-saving changes between the two times are taken into account.',
    };
  },
});

// ---------------------------------------------------------------------------
const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const working = calcTool({
  fields: [
    { key: 'mode', label: 'Mode', type: 'segmented', options: [{ value: 'count', label: 'Count working days' }, { value: 'add', label: 'Add working days' }], default: 'count' },
    { key: 'a', label: 'Start date', type: 'date', default: todayISO() },
    { key: 'b', label: 'End date', type: 'date', default: todayISO(60), showIf: (v) => v.mode === 'count' },
    { key: 'n', label: 'Working days to add (negative to go back)', type: 'number', default: 10, step: 1, showIf: (v) => v.mode === 'add' },
    { key: 'inclEnd', label: 'Count the end date too', type: 'checkbox', default: true, showIf: (v) => v.mode === 'count' },
    ...DAY_KEYS.map((k, i) => ({ key: k, label: WEEKDAYS[i], type: 'checkbox' as const, default: i >= 1 && i <= 5 })),
    { key: 'hol', label: 'Holidays (one date per line, optional name)', type: 'textarea', rows: 4, default: `${new Date().getFullYear() + 1}-01-01 New Year’s Day`, hint: 'Format: YYYY-MM-DD, e.g. 2026-12-25 Christmas' },
  ],
  compute: (v) => {
    const workdays = DAY_KEYS.map((k, i) => (v[k] ? i : -1)).filter((i) => i >= 0);
    if (!workdays.length) return bad('Tick at least one working weekday.');
    const holidays = new Map<string, string>();
    for (const line of String(v.hol).split('\n')) {
      const m = /(\d{4}-\d{2}-\d{2})\s*(.*)/.exec(line.trim());
      if (m && parseISODate(m[1])) holidays.set(m[1], m[2] || 'Holiday');
    }
    const isWork = (d: Date) => workdays.includes(d.getDay()) && !holidays.has(isoDate(d));
    const a = parseISODate(v.a);
    if (!a) return bad('Choose a start date.');
    if (v.mode === 'add') {
      const n = Math.trunc(v.n);
      if (!isNum(n)) return bad('Enter the number of working days.');
      if (Math.abs(n) > 50000) return bad('Enter at most 50,000 working days.');
      const d = new Date(a);
      const step = n >= 0 ? 1 : -1;
      let left = Math.abs(n);
      let skipped = 0;
      let guard = 0;
      while (left > 0 && guard++ < 100000) {
        d.setDate(d.getDate() + step);
        if (isWork(d)) left--;
        else skipped++;
      }
      return {
        results: [
          { label: `${fmt(Math.abs(n))} working days ${n >= 0 ? 'after' : 'before'} ${shortDate(a)}`, value: longDate(d), big: true },
          { label: 'Calendar days', value: fmt(Math.abs(daysBetween(a, d))) },
          { label: 'Non-working days skipped', value: fmt(skipped) },
        ],
        note: 'The start date itself is not counted.',
      };
    }
    let b = parseISODate(v.b);
    if (!b) return bad('Choose an end date.');
    let s = a;
    if (b < s) [s, b] = [b, s];
    const endEx = new Date(b);
    if (v.inclEnd) endEx.setDate(endEx.getDate() + 1);
    let work = 0;
    let weekend = 0;
    const hit: (string | number)[][] = [];
    const d = new Date(s);
    let guard = 0;
    while (daysBetween(d, endEx) > 0 && guard++ < 400000) {
      const k = isoDate(d);
      if (!workdays.includes(d.getDay())) weekend++;
      else if (holidays.has(k)) hit.push([k, WEEKDAYS[d.getDay()], holidays.get(k)!]);
      else work++;
      d.setDate(d.getDate() + 1);
    }
    const total = daysBetween(s, endEx);
    return {
      results: [
        { label: 'Working days', value: fmt(work), big: true, hint: `${shortDate(s)} – ${shortDate(b)}` },
        { label: 'Calendar days', value: fmt(total) },
        { label: 'Weekend / non-working days', value: fmt(weekend) },
        { label: 'Holidays on working days', value: fmt(hit.length) },
        { label: 'Working weeks', value: fmt(work / workdays.length, 2) },
        { label: 'Working hours (8 h/day)', value: fmt(work * 8) },
      ],
      element: hit.length ? dataTable(['Date', 'Weekday', 'Holiday'], hit, { title: 'Holidays excluded' }) : undefined,
    };
  },
});

// ---------------------------------------------------------------------------
const addDays = calcTool({
  fields: [
    { key: 'date', label: 'Start date', type: 'date', default: todayISO() },
    { key: 'op', label: 'Operation', type: 'segmented', options: [{ value: '+', label: 'Add' }, { value: '-', label: 'Subtract' }], default: '+' },
    { key: 'n', label: 'Amount', type: 'number', default: 90, min: 0, step: 1 },
    { key: 'unit', label: 'Unit', type: 'select', options: [{ value: 'd', label: 'Days' }, { value: 'w', label: 'Weeks' }, { value: 'm', label: 'Months' }, { value: 'y', label: 'Years' }, { value: 'b', label: 'Business days (Mon–Fri)' }], default: 'd' },
  ],
  compute: (v) => {
    const a = parseISODate(v.date);
    if (!a) return bad('Choose a start date.');
    if (!isNum(v.n) || v.n < 0) return bad('Enter an amount of 0 or more.');
    if (v.n > (v.unit === 'b' ? 100000 : v.unit === 'y' ? 5000 : v.unit === 'm' ? 60000 : v.unit === 'w' ? 250000 : 2000000)) return bad('That amount is too large.');
    const n = Math.round(v.n) * (v.op === '-' ? -1 : 1);
    let d: Date;
    if (v.unit === 'd') {
      d = new Date(a);
      d.setDate(d.getDate() + n);
    } else if (v.unit === 'w') {
      d = new Date(a);
      d.setDate(d.getDate() + n * 7);
    } else if (v.unit === 'm') d = addMonthsClamp(a, n);
    else if (v.unit === 'y') d = addMonthsClamp(a, n * 12);
    else {
      d = new Date(a);
      let left = Math.abs(n);
      while (left > 0) {
        d.setDate(d.getDate() + Math.sign(n));
        if (d.getDay() !== 0 && d.getDay() !== 6) left--;
      }
    }
    const wk = isoWeek(d);
    const quick = [7, 14, 30, 60, 90, 180, 365].map((k) => {
      const q = new Date(a);
      q.setDate(q.getDate() + (v.op === '-' ? -k : k));
      return [`${v.op === '-' ? '−' : '+'}${k} days`, shortDate(q)];
    });
    return {
      results: [
        { label: 'Result', value: longDate(d), big: true },
        { label: 'Calendar days apart', value: fmt(Math.abs(daysBetween(a, d))) },
        { label: 'ISO week', value: `${wk.year}-W${pad(wk.week)}` },
        { label: 'Day of year', value: dayOfYear(d) },
      ],
      element: dataTable(['Offset', 'Date'], quick, { title: `Common offsets from ${shortDate(a)}` }),
      note: v.unit === 'm' || v.unit === 'y' ? 'When the target month is shorter, the date is moved to its last day (e.g. Jan 31 + 1 month = Feb 28).' : undefined,
    };
  },
});

// ---------------------------------------------------------------------------
const ZODIAC: [number, number, string][] = [
  [1, 20, 'Capricorn'],
  [2, 19, 'Aquarius'],
  [3, 21, 'Pisces'],
  [4, 20, 'Aries'],
  [5, 21, 'Taurus'],
  [6, 21, 'Gemini'],
  [7, 23, 'Cancer'],
  [8, 23, 'Leo'],
  [9, 23, 'Virgo'],
  [10, 23, 'Libra'],
  [11, 22, 'Scorpio'],
  [12, 22, 'Sagittarius'],
  [12, 32, 'Capricorn'],
];
const CHINESE = ['Monkey', 'Rooster', 'Dog', 'Pig', 'Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat'];
const age = calcTool({
  fields: [
    { key: 'dob', label: 'Date of birth', type: 'date', default: '1995-08-15' },
    { key: 'at', label: 'Age on this date', type: 'date', default: todayISO() },
  ],
  compute: (v) => {
    const b = parseISODate(v.dob);
    const at = parseISODate(v.at);
    if (!b || !at) return bad('Choose your date of birth.');
    if (at < b) return bad('The date of birth is after the "age on" date.');
    const { y, m, d, months } = ymdDiff(b, at);
    const days = daysBetween(b, at);
    let next = addMonthsClamp(b, (y + 1) * 12);
    if (daysBetween(at, addMonthsClamp(b, y * 12)) === 0) next = at;
    const untilNext = daysBetween(at, next);
    const zodiac = ZODIAC.find(([mo, day]) => b.getMonth() + 1 < mo || (b.getMonth() + 1 === mo && b.getDate() < day))?.[2] ?? 'Capricorn';
    const milestones = [10000, 15000, 20000, 25000, 30000].map((k) => {
      const dd = new Date(b);
      dd.setDate(dd.getDate() + k);
      return [`${fmt(k)} days old`, shortDate(dd), daysBetween(at, dd) >= 0 ? `in ${fmt(daysBetween(at, dd))} days` : 'passed'];
    });
    return {
      results: [
        { label: 'Age', value: `${plural(y, 'year')}, ${plural(m, 'month')}, ${plural(d, 'day')}`, big: true },
        { label: 'Total months', value: fmt(months) },
        { label: 'Total weeks', value: `${fmt(Math.floor(days / 7))} weeks ${days % 7} days` },
        { label: 'Total days', value: fmt(days) },
        { label: 'Total hours (approx.)', value: fmt(days * 24) },
        { label: untilNext === 0 ? 'Happy birthday!' : 'Next birthday', value: untilNext === 0 ? `Turning ${y} today` : shortDate(next), hint: untilNext === 0 ? undefined : `in ${plural(untilNext, 'day')}, turning ${y + 1}` },
        { label: 'Born on a', value: WEEKDAYS[b.getDay()] },
        { label: 'Star sign', value: zodiac },
        { label: 'Chinese zodiac', value: CHINESE[b.getFullYear() % 12], hint: 'by calendar year' },
      ],
      element: col(dataTable(['Milestone', 'Date', ''], milestones, { title: 'Day milestones' })),
    };
  },
});

export default {
  'time-calculator': timeCalc,
  'date-difference': dateDiff,
  'week-number': weekNumber,
  'iso-8601-formatter': isoFormatter,
  'relative-time': relative,
  'duration-calculator': duration,
  'working-days': working,
  'add-days': addDays,
  'age-calculator': age,
};
