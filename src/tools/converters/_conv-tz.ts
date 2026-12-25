/** Time zone maths on top of Intl: offsets, wall time to UTC, daylight saving changes. */

export interface Zone {
  /** IANA name. */
  id: string;
  /** Text in the "rule" selector. */
  label: string;
  /** Short name by UTC offset in minutes, e.g. { -300: 'EST', -240: 'EDT' }. */
  abbr: Record<number, string>;
  /** Place or zone name when this rule is not the default city of the pair. */
  place?: string;
}

const cache = new Map<string, Intl.DateTimeFormat>();
function formatter(zone: string) {
  let f = cache.get(zone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
    });
    cache.set(zone, f);
  }
  return f;
}

export interface Wall {
  y: number;
  mo: number;
  d: number;
  h: number;
  mi: number;
}

export function wall(zone: string, ts: number): Wall {
  const p: Record<string, number> = {};
  for (const x of formatter(zone).formatToParts(new Date(ts))) if (x.type !== 'literal') p[x.type] = Number(x.value);
  return { y: p.year, mo: p.month, d: p.day, h: p.hour % 24, mi: p.minute };
}

/** Offset from UTC in minutes. */
export function offset(zone: string, ts: number): number {
  const w = wall(zone, ts);
  return Math.round((Date.UTC(w.y, w.mo - 1, w.d, w.h, w.mi) - Math.floor(ts / 60000) * 60000) / 60000);
}

/** Wall clock time in a zone to a UTC timestamp. skipped is true for times removed by a spring clock change. */
export function toUtc(zone: string, w: Wall): { ts: number; skipped: boolean } {
  const guess = Date.UTC(w.y, w.mo - 1, w.d, w.h, w.mi);
  const o1 = offset(zone, guess - offset(zone, guess) * 60000);
  let ts = guess - o1 * 60000;
  let back = wall(zone, ts);
  if (back.h !== w.h || back.mi !== w.mi) {
    const other = guess - offset(zone, ts) * 60000;
    const b2 = wall(zone, other);
    if (b2.h === w.h && b2.mi === w.mi) {
      ts = other;
      back = b2;
    } else ts = Math.max(ts, other); // inside the gap: move forward, as phones do
  }
  return { ts, skipped: back.h !== w.h || back.mi !== w.mi };
}

/** Next clock change after ts, within about 13 months, or null when the zone has none. */
export function nextChange(zone: string, ts: number): { ts: number; from: number; to: number } | null {
  const DAY = 86400000;
  const start = offset(zone, ts);
  for (let i = 1; i <= 57; i++) {
    const t = ts + i * 7 * DAY;
    if (offset(zone, t) !== start) {
      let lo = t - 7 * DAY;
      let hi = t;
      while (hi - lo > 60000) {
        const mid = Math.floor((lo + hi) / 2);
        if (offset(zone, mid) === start) lo = mid;
        else hi = mid;
      }
      const at = Math.floor(hi / 60000) * 60000;
      return { ts: at, from: start, to: offset(zone, hi) };
    }
  }
  return null;
}

export const offsetText = (min: number) => {
  const a = Math.abs(min);
  return `UTC${min < 0 ? '-' : '+'}${Math.floor(a / 60)}${a % 60 ? ':' + String(a % 60).padStart(2, '0') : ''}`;
};

export const abbrOf = (z: Zone, ts: number) => {
  const o = offset(z.id, ts);
  return z.abbr[o] ?? offsetText(o);
};

/** Whole-day difference between two wall dates. */
export const dayDiff = (a: Wall, b: Wall) => Math.round((Date.UTC(b.y, b.mo - 1, b.d) - Date.UTC(a.y, a.mo - 1, a.d)) / 86400000);

export function clock(h: number, mi: number, h12: boolean): string {
  const mm = String(mi).padStart(2, '0');
  if (!h12) return `${String(h).padStart(2, '0')}:${mm}`;
  return `${h % 12 || 12}:${mm} ${h < 12 ? 'AM' : 'PM'}`;
}

export const dateText = (w: Wall) =>
  new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(Date.UTC(w.y, w.mo - 1, w.d)));

export const durationText = (min: number) => {
  const a = Math.abs(min);
  const h = Math.floor(a / 60);
  const m = a % 60;
  return [h ? `${h} hour${h === 1 ? '' : 's'}` : '', m ? `${m} minutes` : ''].filter(Boolean).join(' ') || '0 hours';
};

// ------------------------------------------------------------------ zones used by the pair pages
const fixed = (id: string, label: string, off: number, ab: string, place?: string): Zone => ({ id, label, abbr: { [off]: ab }, place });
export const ZONES: Record<string, { name: string; place: string; rules: Zone[] }> = {
  IST: { name: 'India', place: 'India', rules: [fixed('Asia/Kolkata', 'India Standard Time, all year', 330, 'IST')] },
  EST: {
    name: 'US Eastern', place: 'New York',
    rules: [
      { id: 'America/New_York', label: 'New York clock (EST or EDT by date)', abbr: { [-300]: 'EST', [-240]: 'EDT' } },
      fixed('Etc/GMT+5', 'Always EST, UTC-5 (no daylight saving)', -300, 'EST', 'EST'),
    ],
  },
  PST: {
    name: 'US Pacific', place: 'Los Angeles',
    rules: [
      { id: 'America/Los_Angeles', label: 'Los Angeles clock (PST or PDT by date)', abbr: { [-480]: 'PST', [-420]: 'PDT' } },
      fixed('Etc/GMT+8', 'Always PST, UTC-8 (no daylight saving)', -480, 'PST', 'PST'),
    ],
  },
  CST: {
    name: 'US Central', place: 'Chicago',
    rules: [
      { id: 'America/Chicago', label: 'Chicago clock (CST or CDT by date)', abbr: { [-360]: 'CST', [-300]: 'CDT' } },
      fixed('Etc/GMT+6', 'Always CST, UTC-6 (no daylight saving)', -360, 'CST', 'CST'),
      fixed('Asia/Shanghai', 'China Standard Time, UTC+8', 480, 'CST China', 'China'),
    ],
  },
  GMT: {
    name: 'GMT', place: 'GMT',
    rules: [
      fixed('Etc/GMT', 'GMT, UTC+0 all year', 0, 'GMT'),
      { id: 'Europe/London', label: 'London clock (GMT or BST by date)', abbr: { 0: 'GMT', 60: 'BST' }, place: 'London' },
    ],
  },
  UTC: { name: 'UTC', place: 'UTC', rules: [fixed('UTC', 'UTC, all year', 0, 'UTC')] },
  GST: { name: 'Dubai', place: 'Dubai', rules: [fixed('Asia/Dubai', 'Gulf Standard Time, all year', 240, 'GST')] },
  SGT: { name: 'Singapore', place: 'Singapore', rules: [fixed('Asia/Singapore', 'Singapore Time, all year', 480, 'SGT')] },
  AEST: {
    name: 'Eastern Australia', place: 'Sydney',
    rules: [
      { id: 'Australia/Sydney', label: 'Sydney / Melbourne clock (AEST or AEDT by date)', abbr: { 600: 'AEST', 660: 'AEDT' } },
      fixed('Australia/Brisbane', 'Brisbane clock (AEST all year)', 600, 'AEST', 'Brisbane'),
    ],
  },
  CET: {
    name: 'Central Europe', place: 'Berlin',
    rules: [
      { id: 'Europe/Berlin', label: 'Berlin / Paris clock (CET or CEST by date)', abbr: { 60: 'CET', 120: 'CEST' } },
      fixed('Etc/GMT-1', 'Always CET, UTC+1 (no daylight saving)', 60, 'CET', 'CET'),
    ],
  },
};
