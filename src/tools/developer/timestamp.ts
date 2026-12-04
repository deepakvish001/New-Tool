// Timestamp converter and live Unix timestamp clock.
import { tools } from '../../lib/factories';
import type { ToolMount } from '../types';
import {
  h,
  stack,
  panel,
  input,
  textarea,
  segmented,
  button,
  notice,
  setChildren,
  copyButton,
  debounce,
  field,
  table,
  copyText,
  toast,
  downloadButton,
} from '../../lib/ui';
import { ensureStyles, copyRows, relTime } from './_dev';
import { LOCAL_TZ, tzSelect, zonedParts, zonedToEpoch, isoInZone, humanInZone, dayOfYear, isoWeek, tzOffsetMinutes, offsetString } from './_time';

type Unit = 's' | 'ms' | 'us' | 'ns';
const UNIT_LABEL: Record<Unit, string> = { s: 'Unix seconds', ms: 'Unix milliseconds', us: 'Unix microseconds', ns: 'Unix nanoseconds' };

export interface ParsedTime {
  ms: number;
  /** exact nanoseconds when the input had more precision than ms */
  ns?: bigint;
  how: string;
}

/** Parse a timestamp or date string. Numeric units are auto-detected from the number of digits unless forced. */
export function parseTime(raw: string, unit: 'auto' | Unit, tz: string): ParsedTime {
  const s = raw.trim();
  if (!s) throw new Error('Enter a timestamp or a date.');
  if (/^now$/i.test(s)) return { ms: Date.now(), how: 'Current time' };
  if (/^[-+]?\d+(\.\d+)?$/.test(s)) {
    const intPart = s.replace(/^[-+]/, '').split('.')[0].replace(/^0+(?=\d)/, '');
    let u: Unit = unit === 'auto' ? 's' : unit;
    if (unit === 'auto') {
      const len = intPart.length;
      u = len <= 11 ? 's' : len <= 14 ? 'ms' : len <= 17 ? 'us' : 'ns';
    }
    const neg = s.startsWith('-');
    const [ip, fp = ''] = s.replace(/^[-+]/, '').split('.');
    const mult = { s: 9, ms: 6, us: 3, ns: 0 }[u];
    let ns = BigInt(ip) * 10n ** BigInt(mult) + (fp ? BigInt((fp + '000000000').slice(0, mult) || '0') : 0n);
    if (neg) ns = -ns;
    const ms = Number(ns / 1000000n) + (neg && ns % 1000000n !== 0n ? -1 : 0);
    if (!Number.isFinite(ms) || Math.abs(ms) > 8.64e15) throw new Error('That timestamp is outside the range JavaScript dates support (±275,000 years).');
    return { ms, ns, how: `${UNIT_LABEL[u]}${unit === 'auto' ? ' (auto-detected)' : ''}` };
  }
  // Wall-clock date/time without a zone: interpret in the chosen time zone.
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?)?$/.exec(s);
  if (m) {
    const [, y, mo, d, hh = '0', mi = '0', ss = '0', frac = '0'] = m;
    const ms = zonedToEpoch(+y, +mo, +d, +hh, +mi, +ss, Number((frac + '00').slice(0, 3)), tz);
    return { ms, how: `Date & time in ${tz}` };
  }
  const t = Date.parse(s);
  if (Number.isNaN(t)) throw new Error('Could not understand this date. Try a Unix timestamp, ISO 8601 (2026-01-31T14:30:00Z) or RFC 2822 (Sat, 31 Jan 2026 14:30:00 GMT).');
  return { ms: t, how: /[zZ]|[+-]\d{2}:?\d{2}$|GMT|UTC/.test(s) ? 'Date string with time zone' : 'Date string (browser local time)' };
}

function excelSerial(ms: number) {
  return ms / 864e5 + 25569;
}

export function describeTime(p: ParsedTime, tz: string): [string, string, string?][] {
  const ms = p.ms;
  const secs = Math.floor(ms / 1000);
  const parts = zonedParts(ms, tz);
  const wk = isoWeek(parts);
  const ns = p.ns ?? BigInt(ms) * 1000000n;
  const leap = (parts.year % 4 === 0 && parts.year % 100 !== 0) || parts.year % 400 === 0;
  const off = tzOffsetMinutes(ms, tz);
  return [
    ['Unix timestamp (seconds)', String(secs)],
    ['Unix timestamp (milliseconds)', String(ms)],
    ['Microseconds / nanoseconds', `${ns / 1000n} / ${ns}`],
    ['ISO 8601 (UTC)', new Date(ms).toISOString()],
    ...(tz !== 'UTC' ? [[`ISO 8601 (${tz})`, isoInZone(ms, tz)] as [string, string]] : []),
    ['RFC 2822 / HTTP date', new Date(ms).toUTCString()],
    [`Human readable (${tz})`, humanInZone(ms, tz)],
    ['Relative', relTime(ms)],
    ['UTC offset', `UTC${offsetString(off)}`],
    ['Day of week / year', `${parts.weekday}, day ${dayOfYear(parts)} of ${leap ? 366 : 365}`],
    ['ISO week', `${wk.year}-W${String(wk.week).padStart(2, '0')}`],
    ['Excel / Sheets serial', excelSerial(ms).toFixed(6).replace(/\.?0+$/, ''), 'Days since 1899-12-30 (UTC)'],
  ];
}

// ---------------------------------------------------------------------------
// Live clock
// ---------------------------------------------------------------------------
function liveClock(signal: AbortSignal, big = false) {
  ensureStyles();
  const secEl = h('div', { class: 'dv-hero' });
  const msEl = h('div', { class: 'dv-mono dv-muted', style: 'font-size:15px' });
  const utcEl = h('div', { class: 'dv-sub' });
  const localEl = h('div', { class: 'dv-sub' });
  let paused = false;
  const pauseBtn = button('Pause', {
    size: 'sm',
    icon: 'pause',
    onClick: () => {
      paused = !paused;
      setChildren(pauseBtn, h('span', null, paused ? 'Resume' : 'Pause'));
    },
  });
  let lastSec = 0;
  const tick = () => {
    if (paused) return;
    const now = Date.now();
    msEl.textContent = `${now} ms`;
    const s = Math.floor(now / 1000);
    if (s !== lastSec) {
      lastSec = s;
      secEl.textContent = String(s);
      utcEl.textContent = 'UTC: ' + new Date(now).toISOString().replace('.000Z', 'Z').replace(/\.\d{3}Z$/, 'Z');
      localEl.textContent = `Local: ${new Date(now).toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'long' })}`;
    }
  };
  tick();
  const id = setInterval(tick, big ? 47 : 250);
  signal.addEventListener('abort', () => clearInterval(id));
  return panel(
    {
      title: 'Current Unix time',
      actions: [
        pauseBtn,
        button('Copy seconds', { size: 'sm', icon: 'copy', onClick: async () => { await copyText(String(Math.floor(Date.now() / 1000))); toast('Copied'); } }),
        button('Copy ms', { size: 'sm', icon: 'copy', onClick: async () => { await copyText(String(Date.now())); toast('Copied'); } }),
      ],
    },
    secEl,
    msEl,
    h('div', { style: 'margin-top:8px' }, utcEl, localEl),
  );
}

// ---------------------------------------------------------------------------
// Date picker -> timestamp
// ---------------------------------------------------------------------------
function dateToTs(): HTMLElement {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const dt = input({ type: 'datetime-local', attrs: { step: 1 }, value: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}:00` });
  let tz = LOCAL_TZ;
  const tzs = tzSelect(tz, (v) => {
    tz = v;
    upd();
  });
  const out = h('div');
  function upd() {
    const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/.exec(dt.value);
    if (!m) return setChildren(out, h('div', { class: 'tk-hint' }, 'Pick a date and time.'));
    const ms = zonedToEpoch(+m[1], +m[2], +m[3], +m[4], +m[5], +(m[6] ?? 0), 0, tz);
    setChildren(out, copyRows([
      ['Unix seconds', String(Math.floor(ms / 1000))],
      ['Unix milliseconds', String(ms)],
      ['ISO 8601 (UTC)', new Date(ms).toISOString()],
    ]));
  }
  dt.addEventListener('input', upd);
  upd();
  return panel('Date & time → timestamp', h('div', { class: 'tk-options' }, field('Date and time', dt), field('Time zone', tzs)), h('div', { style: 'margin-top:10px' }, out));
}

// ---------------------------------------------------------------------------
// Converter tool
// ---------------------------------------------------------------------------
const converter: ToolMount = (root, ctx) => {
  ensureStyles();
  const inp = input({ mono: true, value: String(Math.floor(Date.now() / 1000)), placeholder: '1767225600, 1767225600000, 2026-01-01T00:00:00Z, now', attrs: { 'aria-label': 'Timestamp or date' } });
  let tz = LOCAL_TZ;
  const unit = segmented(
    [
      { value: 'auto', label: 'Auto' },
      { value: 's', label: 'Seconds' },
      { value: 'ms', label: 'Milliseconds' },
      { value: 'us', label: 'Microseconds' },
      { value: 'ns', label: 'Nanoseconds' },
    ],
    { value: 'auto', onChange: () => convert() },
  );
  const tzs = tzSelect(tz, (v) => {
    tz = v;
    convert();
    batchRun();
  });
  const how = h('div', { class: 'tk-hint' });
  const out = h('div');
  const err = h('div');
  function convert() {
    setChildren(err);
    try {
      const p = parseTime(inp.value, unit.value as any, tz);
      how.textContent = `Interpreted as: ${p.how}`;
      setChildren(out, copyRows(describeTime(p, tz)));
    } catch (e: any) {
      how.textContent = '';
      setChildren(out);
      setChildren(err, notice(e.message, 'warn'));
    }
  }
  inp.addEventListener('input', debounce(convert, 80));
  const quick = h(
    'div',
    { class: 'dv-flex' },
    h('span', { class: 'tk-hint' }, 'Try:'),
    ...[
      ['Now', 'now'],
      ['Start of today (UTC)', () => new Date(new Date().setUTCHours(0, 0, 0, 0)).toISOString()],
      ['In milliseconds', () => String(Date.now())],
      ['Y2K38 limit', '2147483647'],
      ['Epoch zero', '0'],
    ].map(([label, v]) =>
      button(label as string, {
        size: 'sm',
        variant: 'ghost',
        onClick: () => {
          inp.value = typeof v === 'function' ? v() : (v as string);
          convert();
        },
      }),
    ),
  );

  // Batch
  const batchIn = textarea({ rows: 6, mono: true, placeholder: 'One timestamp or date per line', value: '1700000000\n1767225600000\n2026-06-15T09:30:00Z' });
  const batchOut = h('div');
  let batchRows: string[][] = [];
  function batchRun() {
    const lines = batchIn.value.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 2000);
    batchRows = lines.map((l) => {
      try {
        const p = parseTime(l, 'auto', tz);
        return [l, String(Math.floor(p.ms / 1000)), new Date(p.ms).toISOString(), isoInZone(p.ms, tz)];
      } catch {
        return [l, '—', 'Invalid', '—'];
      }
    });
    setChildren(batchOut, batchRows.length ? table(['Input', 'Unix (s)', 'UTC', tz], batchRows) : null);
  }
  batchIn.addEventListener('input', debounce(batchRun, 150));

  root.append(
    stack(
      liveClock(ctx.signal),
      panel(
        'Convert a timestamp or date',
        h('div', { class: 'tk-options' }, field('Timestamp or date', inp, 'Seconds, milliseconds, microseconds or nanoseconds are detected by length. Dates without a zone use the selected time zone.', 'w-lg'), field('Time zone', tzs)),
        h('div', { class: 'dv-flex', style: 'margin-top:10px' }, h('span', { class: 'tk-hint' }, 'Unit'), unit),
        h('div', { style: 'margin-top:8px' }, quick),
        h('div', { style: 'margin-top:10px' }, how),
        err,
        out,
      ),
      dateToTs(),
      panel(
        {
          title: 'Batch convert',
          actions: [downloadButton('CSV', () => [['input', 'unix_seconds', 'utc', tz], ...batchRows].map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n'), 'timestamps.csv', 'text/csv')],
        },
        batchIn,
        h('div', { style: 'margin-top:10px' }, batchOut),
      ),
    ),
  );
  convert();
  batchRun();
};

// ---------------------------------------------------------------------------
// Unix timestamp tool
// ---------------------------------------------------------------------------
const SNIPPETS: [string, string][] = [
  ['JavaScript', 'Math.floor(Date.now() / 1000)'],
  ['Python', 'import time; int(time.time())'],
  ['PHP', 'time()'],
  ['Go', 'time.Now().Unix()'],
  ['Java', 'Instant.now().getEpochSecond()'],
  ['C#', 'DateTimeOffset.UtcNow.ToUnixTimeSeconds()'],
  ['Rust', 'SystemTime::now().duration_since(UNIX_EPOCH)?.as_secs()'],
  ['Ruby', 'Time.now.to_i'],
  ['Bash', 'date +%s'],
  ['PostgreSQL', 'SELECT EXTRACT(EPOCH FROM now())::bigint;'],
  ['MySQL', 'SELECT UNIX_TIMESTAMP();'],
  ['SQLite', "SELECT strftime('%s', 'now');"],
];

const unixTool: ToolMount = (root, ctx) => {
  ensureStyles();
  const tsIn = input({ mono: true, value: '1767225600', placeholder: 'e.g. 1767225600' });
  const tsOut = h('div');
  const tsErr = h('div');
  function conv() {
    setChildren(tsErr);
    try {
      const p = parseTime(tsIn.value, 'auto', 'UTC');
      setChildren(tsOut, copyRows([
        ['Interpreted as', p.how],
        ['UTC', new Date(p.ms).toUTCString()],
        ['Your local time', new Date(p.ms).toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'long' })],
        ['ISO 8601', new Date(p.ms).toISOString()],
        ['Relative', relTime(p.ms)],
      ]));
    } catch (e: any) {
      setChildren(tsOut);
      setChildren(tsErr, notice(e.message, 'warn'));
    }
  }
  tsIn.addEventListener('input', debounce(conv, 80));
  const ref: [string, string][] = [
    ['1 minute', '60'],
    ['1 hour', '3,600'],
    ['1 day', '86,400'],
    ['1 week', '604,800'],
    ['1 month (30.44 days)', '2,629,743'],
    ['1 year (365.24 days)', '31,556,926'],
  ];
  const notable: [string, string][] = [
    ['0', '1970-01-01 00:00:00 UTC (the Unix epoch)'],
    ['1,000,000,000', '2001-09-09 01:46:40 UTC'],
    ['1,234,567,890', '2009-02-13 23:31:30 UTC'],
    ['2,000,000,000', '2033-05-18 03:33:20 UTC'],
    ['2,147,483,647', '2038-01-19 03:14:07 UTC: the largest signed 32-bit value (Year 2038 problem)'],
  ];
  root.append(
    stack(
      liveClock(ctx.signal, true),
      h(
        'div',
        { class: 'tk-grid-2' },
        panel('Timestamp → date', field('Unix timestamp (s, ms, µs or ns)', tsIn), tsErr, h('div', { style: 'margin-top:8px' }, tsOut)),
        dateToTs(),
      ),
      h(
        'div',
        { class: 'tk-grid-2' },
        panel('Seconds in…', table(['Period', 'Seconds'], ref)),
        panel('Notable timestamps', table(['Timestamp', 'Date'], notable)),
      ),
      panel(
        'Get the current timestamp in code',
        table(
          ['Language', 'Code', ''],
          SNIPPETS.map(([l, c]) => [l, h('code', null, c), copyButton(() => c, '')]),
        ),
      ),
      notice('Unix time counts seconds since 1 January 1970 00:00:00 UTC, ignoring leap seconds. It is the same everywhere in the world; only its display depends on the time zone.', 'info'),
    ),
  );
  conv();
};

export default tools({
  'timestamp-converter': converter,
  'unix-timestamp': unixTool,
});
