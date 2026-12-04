/** Time zone and calendar helpers (Intl based, no data files). */

export const DAY = 86400000;

export function localTz(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

let zoneCache: string[] | null = null;
export function allZones(): string[] {
  if (zoneCache) return zoneCache;
  let list: string[] = [];
  try {
    list = (Intl as any).supportedValuesOf?.('timeZone') ?? [];
  } catch {
    list = [];
  }
  if (!list.length) list = Object.values(CITY_ZONES);
  if (!list.includes('UTC')) list = ['UTC', ...list];
  zoneCache = [...new Set(list)];
  return zoneCache;
}

/** Offset of a zone at an instant, in minutes east of UTC. */
export function tzOffset(tz: string, date: Date): number {
  try {
    const s = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'longOffset' }).formatToParts(date).find((p) => p.type === 'timeZoneName')?.value ?? 'GMT';
    const m = /GMT([+-])(\d{1,2})(?::?(\d{2}))?/.exec(s);
    if (!m) return 0;
    return (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3] ?? 0));
  } catch {
    return 0;
  }
}
export function offsetStr(min: number, colon = true): string {
  const sign = min < 0 ? '-' : '+';
  const a = Math.abs(min);
  return `${sign}${String(Math.floor(a / 60)).padStart(2, '0')}${colon ? ':' : ''}${String(a % 60).padStart(2, '0')}`;
}
export const gmtLabel = (min: number) => (min === 0 ? 'UTC' : `UTC${offsetStr(min)}`);

/** Wall-clock parts of an instant in a zone. */
export function zoneParts(date: Date, tz: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const g = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  return { y: g('year'), mo: g('month'), d: g('day'), h: g('hour') % 24, mi: g('minute'), s: g('second'), ms: date.getMilliseconds(), offset: tzOffset(tz, date) };
}

/** Instant for a wall-clock time in a zone (handles DST by iterating). */
export function fromZoneWall(y: number, mo: number, d: number, h: number, mi: number, tz: string, s = 0): Date {
  const guess = Date.UTC(y, mo - 1, d, h, mi, s);
  let off = tzOffset(tz, new Date(guess));
  let t = guess - off * 60000;
  const off2 = tzOffset(tz, new Date(t));
  if (off2 !== off) {
    off = off2;
    t = guess - off * 60000;
  }
  return new Date(t);
}

export const pad = (n: number, w = 2) => String(n).padStart(w, '0');

export function zoneCity(tz: string): string {
  const named = Object.entries(CITY_ZONES).find(([, z]) => z === tz);
  if (named) return named[0];
  const last = tz.split('/').pop() ?? tz;
  return last.replace(/_/g, ' ');
}

/** Popular cities mapped to IANA zones (for search and defaults). */
export const CITY_ZONES: Record<string, string> = {
  'New York': 'America/New_York',
  'Los Angeles': 'America/Los_Angeles',
  Chicago: 'America/Chicago',
  Denver: 'America/Denver',
  Phoenix: 'America/Phoenix',
  Anchorage: 'America/Anchorage',
  Honolulu: 'Pacific/Honolulu',
  Toronto: 'America/Toronto',
  Vancouver: 'America/Vancouver',
  'Mexico City': 'America/Mexico_City',
  'São Paulo': 'America/Sao_Paulo',
  'Buenos Aires': 'America/Argentina/Buenos_Aires',
  Bogotá: 'America/Bogota',
  Lima: 'America/Lima',
  Santiago: 'America/Santiago',
  London: 'Europe/London',
  Dublin: 'Europe/Dublin',
  Lisbon: 'Europe/Lisbon',
  Paris: 'Europe/Paris',
  Berlin: 'Europe/Berlin',
  Madrid: 'Europe/Madrid',
  Rome: 'Europe/Rome',
  Amsterdam: 'Europe/Amsterdam',
  Zurich: 'Europe/Zurich',
  Stockholm: 'Europe/Stockholm',
  Warsaw: 'Europe/Warsaw',
  Athens: 'Europe/Athens',
  Istanbul: 'Europe/Istanbul',
  Moscow: 'Europe/Moscow',
  Kyiv: 'Europe/Kyiv',
  Cairo: 'Africa/Cairo',
  Lagos: 'Africa/Lagos',
  Nairobi: 'Africa/Nairobi',
  Johannesburg: 'Africa/Johannesburg',
  Casablanca: 'Africa/Casablanca',
  Dubai: 'Asia/Dubai',
  Riyadh: 'Asia/Riyadh',
  Tehran: 'Asia/Tehran',
  Karachi: 'Asia/Karachi',
  'Mumbai / Delhi (India)': 'Asia/Kolkata',
  Kathmandu: 'Asia/Kathmandu',
  Dhaka: 'Asia/Dhaka',
  Colombo: 'Asia/Colombo',
  Bangkok: 'Asia/Bangkok',
  Jakarta: 'Asia/Jakarta',
  Singapore: 'Asia/Singapore',
  'Kuala Lumpur': 'Asia/Kuala_Lumpur',
  'Hong Kong': 'Asia/Hong_Kong',
  Shanghai: 'Asia/Shanghai',
  Manila: 'Asia/Manila',
  Taipei: 'Asia/Taipei',
  Seoul: 'Asia/Seoul',
  Tokyo: 'Asia/Tokyo',
  Perth: 'Australia/Perth',
  Adelaide: 'Australia/Adelaide',
  Sydney: 'Australia/Sydney',
  Brisbane: 'Australia/Brisbane',
  Auckland: 'Pacific/Auckland',
  Reykjavik: 'Atlantic/Reykjavik',
  UTC: 'UTC',
};

/** Options for a zone <select>: popular cities first, then every IANA zone grouped by region. */
export function zoneOptions(now = new Date()): { value: string; label: string; group?: string }[] {
  const opts: { value: string; label: string; group?: string }[] = [];
  const seen = new Set<string>();
  const local = localTz();
  opts.push({ value: local, label: `Your time zone · ${zoneCity(local)} (${gmtLabel(tzOffset(local, now))})`, group: 'Local' });
  for (const [city, tz] of Object.entries(CITY_ZONES)) {
    opts.push({ value: tz, label: `${city} (${gmtLabel(tzOffset(tz, now))})`, group: 'Popular cities' });
    seen.add(tz);
  }
  for (const tz of allZones()) {
    if (seen.has(tz)) continue;
    const region = tz.includes('/') ? tz.split('/')[0] : 'Other';
    opts.push({ value: tz, label: `${tz.split('/').slice(1).join(' / ').replace(/_/g, ' ') || tz} (${gmtLabel(tzOffset(tz, now))})`, group: region });
  }
  return opts;
}

// --- calendar ------------------------------------------------------------------
export function isoWeek(d: Date): { week: number; year: number } {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return { week: Math.ceil(((t.getTime() - y0.getTime()) / DAY + 1) / 7), year: t.getUTCFullYear() };
}
export function dayOfYear(d: Date): number {
  return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 1)) / DAY) + 1;
}
export const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
export const daysInMonth = (y: number, m0: number) => new Date(y, m0 + 1, 0).getDate();
/** Whole calendar days from a to b (local dates). */
export const daysBetween = (a: Date, b: Date) =>
  Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / DAY);

/** Add calendar months, clamping the day (Jan 31 + 1 month = Feb 28/29). */
export function addMonthsClamp(d: Date, n: number): Date {
  const r = new Date(d.getFullYear(), d.getMonth() + n, 1, d.getHours(), d.getMinutes(), d.getSeconds());
  r.setDate(Math.min(d.getDate(), daysInMonth(r.getFullYear(), r.getMonth())));
  return r;
}

/** Years, months, days from a to b (a <= b), counting whole months first. */
export function ymdDiff(a: Date, b: Date) {
  let total = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
  let anchor = addMonthsClamp(a, total);
  while (total > 0 && daysBetween(anchor, b) < 0) {
    total--;
    anchor = addMonthsClamp(a, total);
  }
  return { y: Math.floor(total / 12), m: total % 12, d: daysBetween(anchor, b), months: total };
}
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
