import type { ToolMount } from '../types';
import { h, stack, panel, setChildren, select, input, button, table, field, notice, persisted } from '../../lib/ui';

const IST = 'Asia/Kolkata';
const DEFAULT_ZONES = ['UTC', 'America/New_York', 'America/Los_Angeles', 'Europe/London', 'Europe/Berlin', 'Asia/Dubai', 'Asia/Singapore', 'Australia/Sydney'];
const FALLBACK = [
  'UTC', 'Asia/Kolkata', 'Asia/Dubai', 'Asia/Singapore', 'Asia/Tokyo', 'Asia/Shanghai', 'Asia/Hong_Kong', 'Asia/Karachi', 'Asia/Dhaka', 'Asia/Kathmandu', 'Asia/Colombo',
  'Europe/London', 'Europe/Berlin', 'Europe/Paris', 'Europe/Amsterdam', 'Europe/Moscow', 'Africa/Johannesburg', 'Africa/Nairobi', 'Africa/Lagos',
  'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'America/Toronto', 'America/Sao_Paulo', 'America/Mexico_City',
  'Australia/Sydney', 'Australia/Perth', 'Pacific/Auckland',
];

function validZone(z: string) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: z });
    return true;
  } catch {
    return false;
  }
}

function allZones(): string[] {
  let z: string[] = [];
  try {
    z = ((Intl as any).supportedValuesOf?.('timeZone') as string[] | undefined) ?? [];
  } catch {
    /* ignore */
  }
  // Browsers report ICU canonical names (e.g. Asia/Calcutta); prefer the modern IANA names.
  const set = new Set([...FALLBACK.filter(validZone), ...z]);
  for (const [old, cur] of [['Asia/Calcutta', 'Asia/Kolkata'], ['Asia/Katmandu', 'Asia/Kathmandu'], ['Asia/Saigon', 'Asia/Ho_Chi_Minh'], ['Europe/Kiev', 'Europe/Kyiv'], ['Asia/Rangoon', 'Asia/Yangon']])
    if (set.has(old) && validZone(cur)) {
      set.delete(old);
      set.add(cur);
    }
  return [...set].sort((a, b) => (a === 'UTC' ? -1 : b === 'UTC' ? 1 : a.localeCompare(b)));
}

/** Offset of a zone from UTC in minutes at instant ts. */
export function tzOffset(zone: string, ts: number): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(new Date(ts));
  const g = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(g('year'), g('month') - 1, g('day'), g('hour') % 24, g('minute'), g('second'));
  return Math.round((asUtc - Math.floor(ts / 1000) * 1000) / 60000);
}

/** Wall-clock "YYYY-MM-DDTHH:mm" in zone → UTC timestamp. */
export function zonedToUtc(local: string, zone: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(local);
  if (!m) return NaN;
  const guess = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  let ts = guess - tzOffset(zone, guess) * 60000;
  const off2 = tzOffset(zone, ts);
  ts = guess - off2 * 60000;
  return ts;
}

const fmtOffset = (min: number) => {
  const s = min >= 0 ? '+' : '−';
  const a = Math.abs(min);
  return `UTC${s}${String(Math.floor(a / 60)).padStart(2, '0')}:${String(a % 60).padStart(2, '0')}`;
};
const cityName = (z: string) => (z === 'UTC' ? 'UTC' : z.split('/').pop()!.replace(/_/g, ' '));

function fmtIn(zone: string, ts: number, opts: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('en-IN', { timeZone: zone, ...opts }).format(new Date(ts));
}

function nowLocal(zone: string): string {
  const ts = Date.now() + tzOffset(zone, Date.now()) * 60000;
  return new Date(ts).toISOString().slice(0, 16);
}

const mount: ToolMount = (root) => {
  const zones = allZones();
  const saved = persisted<string[]>('ist-converter-zones', DEFAULT_ZONES);
  let targets = saved.get().filter((z) => zones.includes(z));
  const zoneOpts = zones.map((z) => ({ value: z, label: z.replace(/_/g, ' ') }));

  const when = input({ type: 'datetime-local', value: nowLocal(IST), onInput: () => update() });
  const from = select(zoneOpts, { value: IST, onChange: () => update() });
  const nowBtn = button('Now', { size: 'sm', icon: 'clock', onClick: () => { when.value = nowLocal(from.value); update(); } });
  const swapBtn = button('IST ⇄ other', {
    size: 'sm',
    icon: 'arrow-left-right',
    title: 'Switch between converting from IST and to IST',
    onClick: () => {
      const ts = zonedToUtc(when.value, from.value);
      const next = from.value === IST ? targets.find((z) => z !== IST) ?? 'UTC' : IST;
      from.value = next;
      if (Number.isFinite(ts)) when.value = new Date(ts + tzOffset(next, ts) * 60000).toISOString().slice(0, 16);
      update();
    },
  });
  const addSel = select([{ value: '', label: '+ Add a time zone…' }, ...zoneOpts], {
    onChange: (v) => {
      if (v && !targets.includes(v)) {
        targets.push(v);
        saved.set(targets);
        update();
      }
      addSel.value = '';
    },
  });
  const workStart = input({ type: 'number', value: 9, min: 0, max: 23, onInput: () => update(), attrs: { style: 'width:80px' } });
  const workEnd = input({ type: 'number', value: 18, min: 1, max: 24, onInput: () => update(), attrs: { style: 'width:80px' } });

  const results = h('div', { class: 'tk-col' });
  const overlap = h('div', { class: 'tk-col' });

  function update() {
    const ts = zonedToUtc(when.value, from.value);
    if (!Number.isFinite(ts)) {
      setChildren(results, notice('Pick a date and time.', 'info'));
      return;
    }
    const list = [from.value, ...[IST, ...targets].filter((z, i, a) => z !== from.value && a.indexOf(z) === i)];
    const rows = list.map((z) => {
      const off = tzOffset(z, ts);
      const time = fmtIn(z, ts, { hour: '2-digit', minute: '2-digit', hour12: true });
      const date = fmtIn(z, ts, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
      const diff = off - tzOffset(IST, ts);
      const rel = z === IST ? 'India' : diff === 0 ? 'same as IST' : `${diff > 0 ? '+' : '−'}${Math.floor(Math.abs(diff) / 60)}h${Math.abs(diff) % 60 ? ` ${Math.abs(diff) % 60}m` : ''} vs IST`;
      const removable = z !== from.value && z !== IST;
      return [
        h('strong', null, z === IST ? 'India (IST)' : cityName(z)),
        h('span', { style: 'font-size:1.05rem;font-weight:650;font-variant-numeric:tabular-nums' }, time),
        date,
        `${fmtOffset(off)} · ${rel}`,
        removable
          ? button('', { size: 'sm', variant: 'ghost', icon: 'x', title: 'Remove', onClick: () => { targets = targets.filter((t) => t !== z); saved.set(targets); update(); } })
          : '',
      ];
    });
    setChildren(results, table(['Place', 'Time', 'Date', 'Offset', ''], rows));

    // Meeting planner: each IST hour of the chosen day, local hours in other zones.
    const ws = Math.max(0, Math.min(23, Number(workStart.value) || 0));
    const we = Math.max(ws + 1, Math.min(24, Number(workEnd.value) || 24));
    const istDay = fmtIn(IST, ts, { year: 'numeric', month: '2-digit', day: '2-digit' }).split('/').reverse().join('-');
    const dayStart = zonedToUtc(`${istDay}T00:00`, IST);
    const zs = [IST, ...targets.filter((z) => z !== IST)];
    const good: string[] = [];
    const tRows = Array.from({ length: 24 }, (_, hh) => {
      const t = dayStart + hh * 3600_000;
      let all = true;
      const cells = zs.map((z) => {
        const localH = Number(fmtIn(z, t, { hour: '2-digit', hourCycle: 'h23' } as any));
        const ok = localH >= ws && localH < we;
        if (!ok) all = false;
        return h('span', { style: `display:inline-block;min-width:64px;padding:2px 6px;border-radius:6px;background:${ok ? 'var(--success-soft)' : 'transparent'};color:${ok ? 'var(--success)' : 'var(--text-3)'}` }, fmtIn(z, t, { hour: 'numeric', minute: '2-digit', hour12: true }));
      });
      if (all) good.push(fmtIn(IST, t, { hour: 'numeric', minute: '2-digit', hour12: true }));
      return cells;
    });
    setChildren(
      overlap,
      good.length
        ? notice(`Everyone is within ${ws}:00–${we}:00 local time at these IST hours: ${good.join(', ')}.`, 'success')
        : notice(`No hour where all ${zs.length} places are within ${ws}:00–${we}:00. Try widening the working hours or removing a zone.`, 'warn'),
      table(zs.map((z) => (z === IST ? 'IST' : cityName(z))), tRows),
    );
  }

  root.append(
    stack(
      panel(
        null,
        h('div', { class: 'tk-options' }, field('Date & time', when), field('In time zone', from), h('div', { class: 'tk-field', style: 'flex:0 0 auto' }, h('div', { class: 'tk-row' }, nowBtn, swapBtn)), field('Compare with', addSel)),
      ),
      panel('Converted times', results),
      panel(
        { title: 'Meeting planner (working-hours overlap)' },
        h('div', { class: 'tk-row', style: 'margin-bottom:10px' }, h('span', { class: 'tk-hint' }, 'Working hours from'), workStart, h('span', { class: 'tk-hint' }, 'to'), workEnd, h('span', { class: 'tk-hint' }, '(local time in each place)')),
        overlap,
      ),
      notice('India Standard Time is UTC+05:30 all year (no daylight saving). Other zones may shift by an hour for daylight saving; the times above account for that on the chosen date.', 'info'),
    ),
  );
  update();
};

export default mount;
