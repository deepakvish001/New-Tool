// Cron expression helper: plain-English explanation, field breakdown, builder and next run times.
import type { ToolMount } from '../types';
import {
  h,
  stack,
  panel,
  input,
  select,
  notice,
  setChildren,
  debounce,
  field,
  table,
  copyButton,
  checkbox,
  segmented,
} from '../../lib/ui';
import cronstrue from 'cronstrue';
import { CronExpressionParser } from 'cron-parser';
import { ensureStyles, injectStyle, relTime } from './_dev';
import { LOCAL_TZ, tzSelect, shortInZone, tzOffsetMinutes, offsetString } from './_time';

const MACROS: Record<string, string> = {
  '@yearly': '0 0 1 1 *',
  '@annually': '0 0 1 1 *',
  '@monthly': '0 0 1 * *',
  '@weekly': '0 0 * * 0',
  '@daily': '0 0 * * *',
  '@midnight': '0 0 * * *',
  '@hourly': '0 * * * *',
};

const PRESETS: [string, string][] = [
  ['* * * * *', 'Every minute'],
  ['*/5 * * * *', 'Every 5 minutes'],
  ['*/15 * * * *', 'Every 15 minutes'],
  ['0 * * * *', 'Every hour'],
  ['0 */6 * * *', 'Every 6 hours'],
  ['0 0 * * *', 'Every day at midnight'],
  ['30 9 * * *', 'Every day at 09:30'],
  ['0 9 * * 1-5', 'Weekdays at 09:00'],
  ['0 18 * * 5', 'Fridays at 18:00'],
  ['0 10 * * 6,0', 'Weekends at 10:00'],
  ['0 0 * * 0', 'Every Sunday at midnight'],
  ['0 0 1 * *', 'First day of every month'],
  ['0 0 L * *', 'Last day of every month'],
  ['0 9 * * 1#1', 'First Monday of the month at 09:00'],
  ['0 0 1 */3 *', 'Every quarter'],
  ['0 0 1 1 *', 'Every year on 1 January'],
  ['*/30 * * * * *', 'Every 30 seconds (6 fields)'],
];

interface FieldDef {
  key: string;
  name: string;
  unit: string;
  plural?: string;
  min: number;
  max: number;
  names?: string[];
  picks: [string, string][];
}
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const FIELDS: FieldDef[] = [
  { key: 'second', name: 'Second', unit: 'second', min: 0, max: 59, picks: [['*', 'Every second'], ['0', 'At second 0'], ['*/10', 'Every 10 seconds'], ['*/30', 'Every 30 seconds']] },
  { key: 'minute', name: 'Minute', unit: 'minute', min: 0, max: 59, picks: [['*', 'Every minute'], ['0', 'At minute 0'], ['*/5', 'Every 5 minutes'], ['*/10', 'Every 10 minutes'], ['*/15', 'Every 15 minutes'], ['*/30', 'Every 30 minutes'], ['0,30', 'At 0 and 30']] },
  { key: 'hour', name: 'Hour', unit: 'hour', min: 0, max: 23, picks: [['*', 'Every hour'], ['0', 'Midnight (0)'], ['9', '9 AM'], ['12', 'Noon (12)'], ['18', '6 PM'], ['*/2', 'Every 2 hours'], ['*/6', 'Every 6 hours'], ['9-17', '9 to 17 (office hours)']] },
  { key: 'dom', name: 'Day of month', unit: 'day of the month', plural: 'days', min: 1, max: 31, picks: [['*', 'Every day'], ['1', '1st'], ['15', '15th'], ['L', 'Last day'], ['1,15', '1st and 15th'], ['*/2', 'Every 2 days'], ['1-7', 'First 7 days']] },
  { key: 'month', name: 'Month', unit: 'month', min: 1, max: 12, names: MONTHS, picks: [['*', 'Every month'], ['1', 'January'], ['*/3', 'Every 3 months'], ['1,4,7,10', 'Quarterly'], ['6-8', 'June to August'], ['12', 'December']] },
  { key: 'dow', name: 'Day of week', unit: 'day of the week', plural: 'days', min: 0, max: 7, names: DAYS, picks: [['*', 'Every day of the week'], ['1-5', 'Monday to Friday'], ['6,0', 'Weekends'], ['1', 'Monday'], ['5', 'Friday'], ['0', 'Sunday'], ['1#1', 'First Monday'], ['5L', 'Last Friday']] },
];

function nameOf(f: FieldDef, v: string): string {
  const n = Number(v);
  if (f.names && Number.isInteger(n)) {
    if (f.key === 'month') return f.names[n - 1] ?? v;
    return f.names[n % 7] ?? v;
  }
  if (f.names && /^[a-z]{3}$/i.test(v)) return v[0].toUpperCase() + v.slice(1).toLowerCase();
  return v;
}

/** Explain one cron field in words. */
export function explainField(f: FieldDef, raw: string): string {
  const v = raw.trim();
  const units = f.plural ?? f.unit + 's';
  const numeric = f.unit === 'minute' || f.unit === 'second' || f.unit === 'hour';
  if (v === '*' || v === '?') return `every ${f.unit}`;
  return v
    .split(',')
    .map((part) => {
      let m: RegExpExecArray | null;
      if ((m = /^\*\/(\d+)$/.exec(part))) return `every ${m[1]} ${units}`;
      if ((m = /^(\w+)-(\w+)\/(\d+)$/.exec(part))) return `every ${m[3]} ${units} from ${nameOf(f, m[1])} through ${nameOf(f, m[2])}`;
      if ((m = /^(\w+)\/(\d+)$/.exec(part))) return `every ${m[2]} ${units} starting at ${nameOf(f, m[1])}`;
      if ((m = /^(\w+)-(\w+)$/.exec(part))) return `${numeric ? units + ' ' : ''}${nameOf(f, m[1])} through ${nameOf(f, m[2])}`;
      if (part === 'L') return f.key === 'dom' ? 'the last day of the month' : 'Saturday (last day of week)';
      if ((m = /^(\d+)L$/.exec(part))) return `the last ${nameOf(f, m[1])} of the month`;
      if ((m = /^(\d+)#(\d)$/.exec(part))) return `the ${['', 'first', 'second', 'third', 'fourth', 'fifth'][+m[2]] ?? m[2] + 'th'} ${nameOf(f, m[1])} of the month`;
      if ((m = /^(\d+)W$/.exec(part))) return `the weekday nearest day ${m[1]}`;
      if (part === 'LW') return 'the last weekday of the month';
      return numeric ? `${f.unit} ${part}` : f.key === 'dom' ? `day ${part}` : nameOf(f, part);
    })
    .join(', ');
}

const mount: ToolMount = (root) => {
  ensureStyles();
  injectStyle(
    'dv-cron',
    `.dv-cron-expr{font-family:var(--mono);font-size:22px;padding:12px 14px;letter-spacing:.04em}
.dv-cron-desc{font-size:clamp(18px,2.6vw,24px);font-weight:600;line-height:1.35;margin:4px 0 2px}
.dv-cron-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
.dv-cron-cell{border:1px solid var(--border);border-radius:var(--radius-sm);padding:10px;background:var(--surface-2);display:flex;flex-direction:column;gap:6px}
.dv-cron-cell .lbl{font-size:12px;font-weight:600;color:var(--text-3);text-transform:uppercase;letter-spacing:.04em}
.dv-cron-cell input{font-family:var(--mono);text-align:center;font-size:16px}
.dv-cron-cell .exp{font-size:12.5px;color:var(--text-2);min-height:2.6em}`,
  );

  const exprIn = input({ value: '*/15 9-17 * * 1-5', mono: true, attrs: { 'aria-label': 'Cron expression', spellcheck: false } });
  exprIn.classList.add('dv-cron-expr');
  const presetSel = select([{ value: '', label: 'Common schedules…' }, ...PRESETS.map(([v, l]) => ({ value: v, label: `${l}  —  ${v}` }))], {
    value: '',
    onChange: (v) => {
      if (!v) return;
      exprIn.value = v;
      presetSel.value = '';
      update(true);
    },
  });
  const desc = h('div', { class: 'dv-cron-desc' });
  const err = h('div');
  const breakdown = h('div', { class: 'dv-cron-grid' });
  const runsBox = h('div');
  let tz = LOCAL_TZ;
  const tzs = tzSelect(tz, (v) => {
    tz = v;
    update(false);
  });
  const countSel = select(['5', '10', '25', '50'], { value: '10', onChange: () => update(false) });
  const h24 = checkbox('24-hour clock', { checked: true, onChange: () => update(false) });
  const mode = segmented(
    [
      { value: '5', label: 'Standard (5 fields)' },
      { value: '6', label: 'With seconds (6 fields)' },
    ],
    { value: '5', onChange: (v) => switchMode(v) },
  );
  const cells = new Map<string, HTMLInputElement>();
  const exps = new Map<string, HTMLElement>();

  function normalized(): { expr: string; macro?: string } {
    const raw = exprIn.value.trim().replace(/\s+/g, ' ');
    const low = raw.toLowerCase();
    if (MACROS[low]) return { expr: MACROS[low], macro: low };
    return { expr: raw };
  }

  function switchMode(v: string) {
    const parts = normalized().expr.split(' ');
    if (v === '6' && parts.length === 5) exprIn.value = ['0', ...parts].join(' ');
    if (v === '5' && parts.length === 6) exprIn.value = parts.slice(1).join(' ');
    update(true);
  }

  function buildCells(withSeconds: boolean) {
    const defs = withSeconds ? FIELDS : FIELDS.slice(1);
    const nodes = defs.map((f) => {
      let inp = cells.get(f.key);
      if (!inp) {
        inp = input({ mono: true, attrs: { 'aria-label': f.name } });
        inp.addEventListener('input', () => fromCells());
        cells.set(f.key, inp);
        exps.set(f.key, h('div', { class: 'exp' }));
      }
      const pick = select([{ value: '', label: 'Quick pick…' }, ...f.picks.map(([v, l]) => ({ value: v, label: `${l} (${v})` }))], {
        value: '',
        onChange: (v) => {
          if (!v) return;
          inp!.value = v;
          pick.value = '';
          fromCells();
        },
      });
      return h('div', { class: 'dv-cron-cell' }, h('div', { class: 'lbl' }, f.name), inp, pick, exps.get(f.key)!, h('div', { class: 'tk-hint' }, f.key === 'dow' ? '0-7 (0 and 7 = Sun) or SUN-SAT' : f.key === 'month' ? '1-12 or JAN-DEC' : `${f.min}-${f.max}`));
    });
    setChildren(breakdown, nodes);
  }

  function fromCells() {
    const withSeconds = mode.value === '6';
    const defs = withSeconds ? FIELDS : FIELDS.slice(1);
    exprIn.value = defs.map((f) => cells.get(f.key)!.value.trim() || '*').join(' ');
    update(false);
  }

  function update(syncCells: boolean) {
    setChildren(err);
    const { expr, macro } = normalized();
    if (/^@reboot$/i.test(expr)) {
      desc.textContent = 'Runs once when the cron daemon starts (at boot).';
      setChildren(runsBox, h('div', { class: 'tk-hint' }, '@reboot has no time schedule.'));
      return;
    }
    const parts = expr.split(' ').filter(Boolean);
    const withSeconds = parts.length === 6;
    if (parts.length !== 5 && parts.length !== 6) {
      desc.textContent = '';
      setChildren(err, notice(`A cron expression has 5 fields (minute hour day-of-month month day-of-week), or 6 with seconds first. This one has ${parts.length}.`, 'error'));
      setChildren(runsBox);
      return;
    }
    if (mode.value !== (withSeconds ? '6' : '5')) mode.value = withSeconds ? '6' : '5';
    if (syncCells || breakdown.childElementCount !== parts.length) buildCells(withSeconds);
    const defs = withSeconds ? FIELDS : FIELDS.slice(1);
    defs.forEach((f, i) => {
      const c = cells.get(f.key)!;
      if (syncCells || document.activeElement !== c) c.value = parts[i];
      exps.get(f.key)!.textContent = explainField(f, parts[i]);
    });
    try {
      desc.textContent = cronstrue.toString(expr, { use24HourTimeFormat: h24.input.checked, verbose: false }) + (macro ? ` (${macro})` : '');
    } catch (e: any) {
      desc.textContent = '';
      setChildren(err, notice(String(e?.message ?? e).replace(/^Error: /, ''), 'error'));
      setChildren(runsBox);
      return;
    }
    try {
      const it = CronExpressionParser.parse(expr, { tz, currentDate: new Date() });
      const n = Number(countSel.value);
      const dates = it.take(n).map((d) => d.toDate().getTime());
      const prevIt = CronExpressionParser.parse(expr, { tz, currentDate: new Date() });
      let prev: number | null = null;
      try {
        prev = prevIt.prev().toDate().getTime();
      } catch {
        prev = null;
      }
      const fmt = (ms: number) => {
        const s = shortInZone(ms, tz);
        return h24.input.checked ? s : new Date(ms).toLocaleString('en-US', { timeZone: tz, weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', second: withSeconds ? '2-digit' : undefined });
      };
      const rows = dates.map((ms, i) => [String(i + 1), h('span', { class: 'dv-mono' }, fmt(ms)), relTime(ms)]);
      setChildren(
        runsBox,
        dates.length ? table(['#', `Date & time (${tz}, UTC${offsetString(tzOffsetMinutes(dates[0], tz))})`, 'When'], rows) : h('div', { class: 'tk-hint' }, 'This expression never runs.'),
        prev ? h('div', { class: 'tk-hint', style: 'margin-top:8px' }, `Previous run: ${fmt(prev)} (${relTime(prev)})`) : null,
      );
    } catch (e: any) {
      setChildren(err, notice(String(e?.message ?? e), 'error'));
      setChildren(runsBox);
    }
  }

  exprIn.addEventListener('input', debounce(() => update(true), 120));

  const cheat = table(
    ['Symbol', 'Meaning', 'Example'],
    [
      [h('code', null, '*'), 'Any value', h('code', null, '* * * * *  → every minute')],
      [h('code', null, ','), 'List of values', h('code', null, '0 9,17 * * *  → 09:00 and 17:00')],
      [h('code', null, '-'), 'Range', h('code', null, '0 9 * * 1-5  → weekdays')],
      [h('code', null, '/'), 'Step', h('code', null, '*/10 * * * *  → every 10 minutes')],
      [h('code', null, 'L'), 'Last (day of month, or last weekday X)', h('code', null, '0 0 L * *  → last day of month')],
      [h('code', null, '#'), 'Nth weekday of the month', h('code', null, '0 9 * * 1#2  → 2nd Monday')],
      [h('code', null, 'W'), 'Nearest weekday', h('code', null, '0 0 15W * *')],
      [h('code', null, '@daily'), 'Macros: @yearly @monthly @weekly @daily @hourly @reboot', h('code', null, '@weekly  → 0 0 * * 0')],
    ],
  );

  root.append(
    stack(
      panel(
        { title: 'Cron expression', actions: [copyButton(() => exprIn.value)] },
        exprIn,
        h('div', { class: 'dv-flex', style: 'margin-top:10px' }, presetSel, mode),
        h('div', { style: 'margin-top:14px' }, desc),
        err,
      ),
      panel('Build it field by field', breakdown),
      panel(
        'Next runs',
        h('div', { class: 'tk-options' }, field('Time zone', tzs, undefined, 'w-lg'), field('How many', countSel, undefined, 'w-sm'), h('div', { class: 'tk-field is-check' }, h24)),
        h('div', { style: 'margin-top:10px' }, runsBox),
      ),
      panel('Cheat sheet', cheat, h('p', { class: 'tk-hint', style: 'margin:10px 0 0' }, 'When both day-of-month and day-of-week are restricted, standard cron runs when either matches. Times are computed in your browser for the chosen time zone, including daylight-saving changes.')),
    ),
  );
  update(true);
};

export default mount;
