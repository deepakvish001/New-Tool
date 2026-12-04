/** Time-zone helpers built on Intl (no libraries). */
import { select } from '../../lib/ui';

export const LOCAL_TZ = (() => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
})();

export function timeZones(): string[] {
  let list: string[] = [];
  try {
    list = (Intl as any).supportedValuesOf('timeZone') as string[];
  } catch {
    list = ['UTC', 'Europe/London', 'Europe/Berlin', 'Asia/Kolkata', 'Asia/Tokyo', 'America/New_York', 'America/Los_Angeles', 'Australia/Sydney'];
  }
  const set = new Set(list);
  set.delete('UTC');
  return ['UTC', ...[...set].sort()].filter((z, i, a) => a.indexOf(z) === i);
}

/** Select element listing every IANA zone; local zone first. */
export function tzSelect(value: string, onChange: (v: string) => void): HTMLSelectElement {
  const zones = timeZones();
  const opts = [
    { value: LOCAL_TZ, label: `Local time (${LOCAL_TZ})`, group: 'Common' },
    ...(LOCAL_TZ !== 'UTC' ? [{ value: 'UTC', label: 'UTC', group: 'Common' }] : []),
    ...zones.filter((z) => z !== 'UTC').map((z) => ({ value: z, label: z.replace(/_/g, ' '), group: 'All time zones' })),
  ];
  const el = select(opts, { value, onChange });
  return el;
}

interface Parts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  weekday: string;
}
const fmtCache = new Map<string, Intl.DateTimeFormat>();
function partsFmt(tz: string) {
  let f = fmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      weekday: 'long',
      era: 'short',
    });
    fmtCache.set(tz, f);
  }
  return f;
}
export function zonedParts(ms: number, tz: string): Parts {
  const p: Record<string, string> = {};
  for (const x of partsFmt(tz).formatToParts(new Date(ms))) p[x.type] = x.value;
  let year = Number(p.year);
  if (p.era === 'BC' || p.era === 'B') year = 1 - year;
  return {
    year,
    month: Number(p.month),
    day: Number(p.day),
    hour: Number(p.hour) % 24,
    minute: Number(p.minute),
    second: Number(p.second),
    weekday: p.weekday,
  };
}

/** Date.UTC that also works for years 0-99. */
export function utc(y: number, mo: number, d: number, hh = 0, mi = 0, ss = 0, ms = 0): number {
  const dt = new Date(Date.UTC(2000, mo, d, hh, mi, ss, ms));
  dt.setUTCFullYear(y);
  return dt.getTime();
}

/** Offset of tz from UTC at instant ms, in minutes (e.g. +330 for Asia/Kolkata). */
export function tzOffsetMinutes(ms: number, tz: string): number {
  const p = zonedParts(ms, tz);
  const asUtc = utc(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  const base = Math.floor(ms / 1000) * 1000;
  return Math.round((asUtc - base) / 60000);
}

/** Convert a wall-clock time in tz to an epoch in ms. */
export function zonedToEpoch(y: number, mo: number, d: number, hh: number, mi: number, ss: number, msPart: number, tz: string): number {
  const guess = utc(y, mo - 1, d, hh, mi, ss, msPart);
  let off = tzOffsetMinutes(guess, tz);
  let res = guess - off * 60000;
  const off2 = tzOffsetMinutes(res, tz);
  if (off2 !== off) {
    off = off2;
    res = guess - off * 60000;
  }
  return res;
}

export function offsetString(min: number, colon = true): string {
  const sign = min >= 0 ? '+' : '-';
  const a = Math.abs(min);
  const hh = String(Math.floor(a / 60)).padStart(2, '0');
  const mm = String(a % 60).padStart(2, '0');
  return `${sign}${hh}${colon ? ':' : ''}${mm}`;
}

const pad = (n: number, w = 2) => String(n).padStart(w, '0');
function yearStr(y: number) {
  if (y >= 0 && y <= 9999) return pad(y, 4);
  return (y < 0 ? '-' : '+') + pad(Math.abs(y), 6);
}

/** ISO 8601 string in a time zone, with offset. */
export function isoInZone(ms: number, tz: string): string {
  const p = zonedParts(ms, tz);
  const off = tzOffsetMinutes(ms, tz);
  const frac = ((ms % 1000) + 1000) % 1000;
  return `${yearStr(p.year)}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}:${pad(p.second)}${frac ? '.' + pad(frac, 3) : ''}${off === 0 && tz === 'UTC' ? 'Z' : offsetString(off)}`;
}

export function humanInZone(ms: number, tz: string): string {
  return new Intl.DateTimeFormat('en-US', { timeZone: tz, dateStyle: 'full', timeStyle: 'long' }).format(new Date(ms));
}

export function shortInZone(ms: number, tz: string): string {
  const p = zonedParts(ms, tz);
  return `${p.weekday.slice(0, 3)} ${p.year}-${pad(p.month)}-${pad(p.day)} ${pad(p.hour)}:${pad(p.minute)}:${pad(p.second)}`;
}

export function dayOfYear(p: { year: number; month: number; day: number }) {
  return Math.round((Date.UTC(p.year, p.month - 1, p.day) - Date.UTC(p.year, 0, 1)) / 864e5) + 1;
}

export function isoWeek(p: { year: number; month: number; day: number }): { year: number; week: number } {
  const d = new Date(Date.UTC(p.year, p.month - 1, p.day));
  const dow = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dow);
  const y = d.getUTCFullYear();
  const start = Date.UTC(y, 0, 1);
  return { year: y, week: Math.ceil(((d.getTime() - start) / 864e5 + 1) / 7) };
}
