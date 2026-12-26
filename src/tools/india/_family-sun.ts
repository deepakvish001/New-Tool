/**
 * Sun and moon for one place and one day, worked out on the device.
 * Sun: the NOAA solar equations (after Meeus), repeated until the time settles. Moon: the largest terms of
 * the lunar theory in Meeus, chapter 47, good to a few minutes for the time of a full or new moon.
 * All moments are milliseconds since 1970 in UTC; NaN means that it does not happen on that day.
 */
const RAD = Math.PI / 180;
const DAY = 864e5;
const MIN = 6e4;
const sin = (d: number) => Math.sin(d * RAD);
const cos = (d: number) => Math.cos(d * RAD);
const turn = (d: number) => ((d % 360) + 360) % 360;

/** Middle of the sun 50 minutes of arc below the level horizon: half a disc of 16 and 34 of refraction. */
export const RISE = 90.833;
export const CIVIL = 96;
export const NAUTICAL = 102;
export const ASTRO = 108;

/** Seconds that clocks of the solar system run ahead of UTC; good enough from 1950 to 2100. */
const deltaT = (ms: number) => {
  const y = 1970 + ms / (365.2425 * DAY);
  return y < 2005 ? 45 + (y - 1975) * 0.64 : 69 + Math.max(0, y - 2020) * 0.15 + Math.max(0, y - 2050) * 1.2;
};
const century = (ms: number) => (ms / DAY + 2440587.5 - 2451545) / 36525;

/** Declination in degrees, equation of time in minutes and true longitude in degrees. */
export function sunAt(ms: number): { dec: number; eqt: number; lon: number } {
  const t = century(ms);
  const L = turn(280.46646 + t * (36000.76983 + t * 0.0003032));
  const M = 357.52911 + t * (35999.05029 - 0.0001537 * t);
  const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  const C = sin(M) * (1.914602 - t * (0.004817 + 0.000014 * t)) + sin(2 * M) * (0.019993 - 0.000101 * t) + sin(3 * M) * 0.000289;
  const om = 125.04 - 1934.136 * t;
  const lon = L + C - 0.00569 - 0.00478 * sin(om);
  const ob = 23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60 + 0.00256 * cos(om);
  const y = Math.tan((ob / 2) * RAD) ** 2;
  const eq = y * sin(2 * L) - 2 * e * sin(M) + 4 * e * y * sin(M) * cos(2 * L) - 0.5 * y * y * sin(4 * L) - 1.25 * e * e * sin(2 * M);
  return { dec: Math.asin(sin(ob) * sin(lon)) / RAD, eqt: (4 * eq) / RAD, lon: turn(lon) };
}
/** Height of the middle of the sun above the horizon in degrees, without refraction. */
export function height(ms: number, lat: number, lon: number): number {
  const { dec, eqt } = sunAt(ms);
  const min = (((ms % DAY) + DAY) % DAY) / MIN;
  const ha = (min + eqt + 4 * lon) / 4 - 180;
  return Math.asin(sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(ha)) / RAD;
}

// ---------------------------------------------------------------------------
// Time zones
// ---------------------------------------------------------------------------
const formats = new Map<string, Intl.DateTimeFormat>();
/** Calendar date and minutes after midnight at a place. */
export function local(ms: number, tz: string): { date: string; min: number } {
  let f = formats.get(tz);
  if (!f) formats.set(tz, (f = new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })));
  const p: Record<string, string> = {};
  for (const x of f.formatToParts(ms)) p[x.type] = x.value;
  return { date: `${p.year}-${p.month}-${p.day}`, min: Number(p.hour) * 60 + Number(p.minute) };
}
export const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
export const weekdayOf = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();
export function okZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export interface Place {
  lat: number;
  lon: number;
  tz: string;
}
/** Solar noon on this calendar day of the place. */
export function noonOf(date: string, p: Place): number {
  const day = Date.parse(`${date}T00:00:00Z`);
  for (const shift of [0, -1, 1]) {
    let ms = day + shift * DAY + (720 - 4 * p.lon) * MIN;
    for (let i = 0; i < 3; i++) ms = day + shift * DAY + (720 - 4 * p.lon - sunAt(ms).eqt) * MIN;
    // Far from its zone's meridian (Samoa, Kiribati) the noon of this UTC day can fall on the next date there.
    if (local(ms, p.tz).date === date) return ms;
  }
  return day + (720 - 4 * p.lon) * MIN;
}
/** The moment before or after a noon at which the middle of the sun is this far from the point overhead. */
export function cross(noon: number, p: Place, zenith: number, side: -1 | 1): number {
  let ms = noon + side * 6 * 60 * MIN;
  for (let i = 0; i < 8; i++) {
    const { dec, eqt } = sunAt(ms);
    const c = cos(zenith) / (cos(p.lat) * cos(dec)) - Math.tan(p.lat * RAD) * Math.tan(dec * RAD);
    if (c > 1 || c < -1) return NaN;
    const noonNow = noon + (sunAt(noon).eqt - eqt) * MIN;
    const next = noonNow + (side * 4 * Math.acos(c) * MIN) / RAD;
    if (Math.abs(next - ms) < 200) return next;
    ms = next;
  }
  return ms;
}

export interface SunDay {
  date: string;
  rise: number;
  set: number;
  noon: number;
  /** Highest point of the sun, degrees. */
  top: number;
  /** Length of the day in minutes; 1440 and 0 for days without a sunrise. */
  length: number;
  civil: [number, number];
  nautical: [number, number];
  astro: [number, number];
  /** Low sun: from 4 degrees below to 6 above the horizon. */
  goldenAm: [number, number];
  goldenPm: [number, number];
}
export function sunDay(date: string, p: Place): SunDay {
  const noon = noonOf(date, p);
  const both = (z: number): [number, number] => [cross(noon, p, z, -1), cross(noon, p, z, 1)];
  const [rise, set] = both(RISE);
  const low = both(94);
  const high = both(84);
  const top = height(noon, p.lat, p.lon);
  return { date, rise, set, noon, top, length: Number.isNaN(rise) ? (top > -0.833 ? 1440 : 0) : (set - rise) / MIN, civil: both(CIVIL), nautical: both(NAUTICAL), astro: both(ASTRO), goldenAm: [low[0], high[0]], goldenPm: [high[1], low[1]] };
}

// ---------------------------------------------------------------------------
// Moon
// ---------------------------------------------------------------------------
/** Distance of the moon ahead of the sun in degrees: 0 new, 180 full. */
export function elongation(ms: number): number {
  const tt = ms + deltaT(ms) * 1000;
  const T = century(tt);
  const L = 218.3164477 + 481267.88123421 * T - 0.0015786 * T * T;
  const D = 297.8501921 + 445267.1114034 * T - 0.0018819 * T * T;
  const M = 357.5291092 + 35999.0502909 * T - 0.0001536 * T * T;
  const N = 134.9633964 + 477198.8675055 * T + 0.0087414 * T * T;
  const F = 93.272095 + 483202.0175233 * T - 0.0036539 * T * T;
  const E = 1 - 0.002516 * T;
  const moon =
    L + 6.288774 * sin(N) + 1.274027 * sin(2 * D - N) + 0.658314 * sin(2 * D) + 0.213618 * sin(2 * N) - 0.185116 * E * sin(M) - 0.114332 * sin(2 * F) + 0.058793 * sin(2 * D - 2 * N) +
    0.057066 * E * sin(2 * D - M - N) + 0.053322 * sin(2 * D + N) + 0.045758 * E * sin(2 * D - M) - 0.040923 * E * sin(M - N) - 0.03472 * sin(D) - 0.030383 * E * sin(M + N) + 0.015327 * sin(2 * D - 2 * F) -
    0.012528 * sin(N + 2 * F) + 0.01098 * sin(N - 2 * F) + 0.010675 * sin(4 * D - N) + 0.010034 * sin(3 * N) + 0.008548 * sin(4 * D - 2 * N) - 0.007888 * E * sin(2 * D + M - N) - 0.006766 * E * sin(2 * D + M) -
    0.005163 * sin(D - N) + 0.004987 * E * sin(D + M) + 0.004036 * E * sin(2 * D - M + N);
  return turn(moon - (sunAt(tt).lon + 0.00478 * sin(125.04 - 1934.136 * T)));
}
/** Lit part of the disc, 0 to 1. */
export const lit = (ms: number) => (1 - cos(elongation(ms))) / 2;
/** 0 new, 1 waxing crescent, 2 first quarter, 3 waxing, 4 full, 5 waning, 6 last quarter, 7 waning crescent. */
export function phaseOf(from: number, to: number): number {
  // A main phase belongs to the calendar day on which it happens.
  const a = elongation(from);
  const walk = turn(elongation(to) - a);
  for (let q = 0; q < 4; q++) if (turn(q * 90 - a) < walk) return q * 2;
  return Math.floor(a / 90) * 2 + 1;
}
/** Next moment after ms at which the moon is this far ahead of the sun. */
export function nextPhase(ms: number, angle: number): number {
  let t = ms + (turn(angle - elongation(ms)) / 360) * 29.530589 * DAY;
  for (let i = 0; i < 8; i++) {
    const off = turn(angle - elongation(t) + 180) - 180;
    t += (off / 360) * 29.530589 * DAY;
    if (Math.abs(off) < 0.0005) break;
  }
  return t < ms ? nextPhase(ms + 5 * DAY, angle) : t;
}

// ---------------------------------------------------------------------------
// The traditional parts of the day
// ---------------------------------------------------------------------------
export type Cho = 'udveg' | 'char' | 'labh' | 'amrit' | 'kaal' | 'shubh' | 'rog';
/** By day the names follow each other in this order, by night in the other one. */
const BY_DAY: Cho[] = ['udveg', 'char', 'labh', 'amrit', 'kaal', 'shubh', 'rog'];
const BY_NIGHT: Cho[] = ['shubh', 'amrit', 'char', 'rog', 'kaal', 'labh', 'udveg'];
const FIRST_DAY: Cho[] = ['udveg', 'amrit', 'rog', 'labh', 'shubh', 'char', 'kaal'];
const FIRST_NIGHT: Cho[] = ['shubh', 'char', 'kaal', 'udveg', 'amrit', 'rog', 'labh'];
export function choNames(weekday: number, night: boolean): Cho[] {
  const order = night ? BY_NIGHT : BY_DAY;
  const at = order.indexOf((night ? FIRST_NIGHT : FIRST_DAY)[weekday]);
  return Array.from({ length: 8 }, (_, i) => order[(at + i) % 7]);
}
export type Planet = 'sun' | 'moon' | 'mars' | 'mercury' | 'jupiter' | 'venus' | 'saturn';
const LORD: Planet[] = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];
const HORA: Planet[] = ['sun', 'venus', 'mercury', 'moon', 'saturn', 'jupiter', 'mars'];
export const horaNames = (weekday: number): Planet[] => {
  const at = HORA.indexOf(LORD[weekday]);
  return Array.from({ length: 24 }, (_, i) => HORA[(at + i) % 7]);
};
/** Which eighth of the day, Sunday first. */
export const RAHU = [8, 2, 7, 5, 6, 4, 3];
export const YAMA = [5, 4, 3, 2, 1, 7, 6];
export const GULIKA = [7, 6, 5, 4, 3, 2, 1];

export interface Part<T> {
  name: T;
  from: number;
  to: number;
}
export interface PanchangDay {
  date: string;
  weekday: number;
  rise: number;
  set: number;
  next: number;
  day: Part<Cho>[];
  night: Part<Cho>[];
  hora: Part<Planet>[];
  rahu: [number, number];
  yama: [number, number];
  gulika: [number, number];
  abhijit: [number, number];
}
/** Null where the sun does not rise or set on that day. */
export function panchang(date: string, p: Place): PanchangDay | null {
  const { rise, set } = sunDay(date, p);
  const next = sunDay(addDays(date, 1), p).rise;
  if (!(set > rise && next > set)) return null;
  const weekday = weekdayOf(date);
  const cut = <T,>(names: T[], a: number, b: number): Part<T>[] => names.map((name, i) => ({ name, from: a + ((b - a) * i) / names.length, to: a + ((b - a) * (i + 1)) / names.length }));
  const eighth = (n: number): [number, number] => [rise + ((set - rise) * (n - 1)) / 8, rise + ((set - rise) * n) / 8];
  const hora = horaNames(weekday);
  return {
    date, weekday, rise, set, next,
    day: cut(choNames(weekday, false), rise, set),
    night: cut(choNames(weekday, true), set, next),
    hora: [...cut(hora.slice(0, 12), rise, set), ...cut(hora.slice(12), set, next)],
    rahu: eighth(RAHU[weekday]), yama: eighth(YAMA[weekday]), gulika: eighth(GULIKA[weekday]),
    abhijit: [rise + ((set - rise) * 7) / 15, rise + ((set - rise) * 8) / 15],
  };
}
