/** Printable planners, calendars, trackers and paper. All vector PDF. */
import type { ToolMount } from '../types';
import type { OptionSpec } from '../../lib/options';
import { studio, paperOption, paperOf, linesOf, safeName, parseISO, isoToday, type Doc, type RenderCtx, type V } from './_docs-studio';
import { type Surf, type Txt, type Cmd, leaf, tint, shade, mix, on, lum, PT } from './_docs-draw';

const THEMES: [string, string, string, string][] = [
  ['Slate and coral', '#2d3a55', '#e8735a', '#f6f4f0'],
  ['Sage', '#47614e', '#c98d4f', '#f3f6f1'],
  ['Lavender', '#574a8a', '#e29ab0', '#f6f4fb'],
  ['Sky', '#1f5f8b', '#f0a33e', '#f0f6fa'],
  ['Clay', '#8f4a33', '#3f8279', '#faf4ee'],
  ['Ink only', '#222222', '#777777', '#f4f4f4'],
];
const INK = '#2b2e36';
const MUTE = '#737884';
const LINE = '#c9ccd3';
const dark = (c: string) => (lum(c) > 0.3 ? shade(c, 0.35) : c);
const langs: OptionSpec = {
  key: 'lang', label: 'Language', type: 'select', default: 'en-GB',
  options: [
    { value: 'en-GB', label: 'English' }, { value: 'hi-IN', label: 'हिन्दी (Hindi)' }, { value: 'mr-IN', label: 'मराठी (Marathi)' },
    { value: 'es-ES', label: 'Español' }, { value: 'fr-FR', label: 'Français' }, { value: 'de-DE', label: 'Deutsch' }, { value: 'pt-BR', label: 'Português' }, { value: 'id-ID', label: 'Bahasa Indonesia' },
  ],
};
const weekStart: OptionSpec = { key: 'ws', label: 'Week starts on', type: 'segmented', options: [{ value: '1', label: 'Monday' }, { value: '0', label: 'Sunday' }, { value: '6', label: 'Saturday' }] };
const page: OptionSpec = paperOption(['a4', 'letter', 'a5', 'a3'], 'a4', 'Paper');
const orient = (def: 'p' | 'l'): OptionSpec => ({ key: 'orient', label: 'Orientation', type: 'segmented', default: def, options: [{ value: 'p', label: 'Portrait' }, { value: 'l', label: 'Landscape' }] });
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Weekday name; 0 = Sunday. 7 January 2024 was a Sunday. */
const dayName = (d: number, lang: string, len: 'short' | 'long' | 'narrow' = 'short') => cap(new Date(2024, 0, 7 + d).toLocaleDateString(lang, { weekday: len }).replace(/\.$/, ''));
const monthName = (m: number, lang: string, len: 'long' | 'short' = 'long') => cap(new Date(2024, m, 1).toLocaleDateString(lang, { month: len }).replace(/\.$/, ''));
const daysIn = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
const isoOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** ISO 8601 week number: the week that contains the year's first Thursday is week 1. */
function isoWeek(d: Date): number {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  return Math.ceil(((t.getTime() - Date.UTC(t.getUTCFullYear(), 0, 1)) / 86400000 + 1) / 7);
}
const ruled = (s: Surf, x: number, y: number, w: number, h: number, step: number, c = LINE, dash?: number[]) => {
  for (let yy = y + step; yy <= y + h + 0.01; yy += step) s.line(x, yy, x + w, yy, c, 0.2, dash);
};
const check = (s: Surf, x: number, y: number, z: number, c: string, round = false) => s.rect(x, y, z, z, { stroke: c, lw: 0.35, r: round ? z / 2 : z * 0.18 });
/** Titled box used by the planner templates. */
function box(s: Surf, x: number, y: number, w: number, h: number, title: string, c: RenderCtx, o: { fill?: string; lines?: number; checks?: boolean; style?: 'tab' | 'soft' | 'line' } = {}) {
  const { t } = c;
  const st = o.style ?? 'soft';
  let top = y + 9;
  if (st === 'tab') {
    s.rect(x, y, w, h, { stroke: t.m, lw: 0.35, r: 1.6 });
    s.rect(x, y, w, 7.4, { fill: t.m, r: 1.6 });
    s.rect(x, y + 4, w, 3.4, { fill: t.m });
    s.text(title, x + 3, y + 5.1, { b: true, z: 9, c: on(t.m), max: w - 6 });
  } else if (st === 'soft') {
    s.rect(x, y, w, h, { fill: o.fill ?? t.bg, r: 2.4 });
    s.text(title, x + 4, y + 6.6, { b: true, z: 9.5, c: dark(t.m), max: w - 8 });
  } else {
    s.text(title.toUpperCase(), x, y + 4.4, { b: true, z: 8.5, ls: 0.35, c: dark(t.m), max: w });
    s.line(x, y + 6.4, x + w, y + 6.4, t.a, 0.5);
    top = y + 7.4;
  }
  const n = o.lines ?? 0;
  if (!n) return;
  const pad = st === 'line' ? 0 : 4;
  const step = (y + h - top - (st === 'line' ? 0 : 3)) / n;
  for (let i = 1; i <= n; i++) {
    const yy = top + i * step;
    const off = o.checks ? 5.4 : 0;
    if (o.checks) check(s, x + pad, yy - Math.min(3.4, step * 0.75) - 0.4, Math.min(3.4, step * 0.75), dark(t.a));
    s.line(x + pad + off, yy, x + w - pad, yy, mix(LINE, t.m, 0.12), 0.22);
  }
}

// ---------------------------------------------------------------------------
// Calendar
// ---------------------------------------------------------------------------
function calendar(v: V, c: RenderCtx): Doc {
  const [w, h] = paperOf(v, v.orient === 'l');
  const t = c.t;
  const year = Math.round(v.year);
  if (!Number.isFinite(year) || year < 1900 || year > 2200) throw new Error('Enter a year between 1900 and 2200.');
  const ws = +v.ws;
  const lang = v.lang;
  const events = new Map<string, string>();
  for (const l of linesOf(v.events)) {
    const m = /^(?:(\d{4})-)?(\d{1,2})-(\d{1,2})\s+(.+)$/.exec(l);
    if (!m) throw new Error(`Could not read this event: "${l}". Use the form 01-26 Republic Day, or 2026-01-26 Republic Day for one year.`);
    // 2024 was a leap year, so 29 February is accepted when no year is given.
    if (+m[2] < 1 || +m[2] > 12 || +m[3] < 1 || +m[3] > daysIn(m[1] ? +m[1] : 2024, +m[2] - 1)) throw new Error(`There is no such date: "${l}". Write the month first, then the day.`);
    const key = `${m[1] ?? year}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
    events.set(key, events.has(key) ? events.get(key) + ', ' + m[4] : m[4]);
  }
  const wk = (d: number) => d === 0 || (v.sat && d === 6);
  const grid = (s: Surf, y0: number, m: number, b: { x: number; y: number; w: number; h: number }, big: boolean) => {
    const lead = (new Date(y0, m, 1).getDay() - ws + 7) % 7;
    const n = daysIn(y0, m);
    const rows = big ? Math.ceil((lead + n) / 7) : 6;
    const wc = v.weeks ? (big ? 8 : b.w / 9) : 0;
    const cw = (b.w - wc) / 7;
    const hh = big ? 8 : b.h / 7.4;
    const ch = (b.h - hh) / rows;
    const X = b.x + wc;
    const z = big ? Math.min(17, ch / PT / 2.1) : Math.min(ch / PT / 1.45, cw / PT / 1.7);
    for (let i = 0; i < 7; i++) {
      const d = (ws + i) % 7;
      const o: Txt = { b: true, z: big ? 9.5 : z * 0.82, al: 'c', max: cw - 0.6, c: wk(d) ? dark(t.a) : dark(t.m) };
      if (big && c.tpl === 'block') {
        s.rect(X + i * cw, b.y, cw, hh, { fill: wk(d) ? t.a : t.m });
        o.c = on(wk(d) ? t.a : t.m);
      }
      s.text(big && cw > 26 ? dayName(d, lang, 'long') : dayName(d, lang, big ? 'short' : 'narrow'), X + (i + 0.5) * cw, b.y + hh * 0.68, o);
    }
    for (let r = 0; r < rows; r++) {
      const y = b.y + hh + r * ch;
      if (wc) {
        const first = new Date(y0, m, 1 - lead + r * 7);
        // The week number belongs to the row's Thursday.
        const thu = new Date(first);
        thu.setDate(thu.getDate() + ((4 - ws + 7) % 7));
        if (r * 7 < lead + n) s.text(String(isoWeek(thu)), b.x + wc / 2, y + (big ? 5.5 : ch * 0.7), { z: big ? 7.5 : z * 0.65, c: MUTE, al: 'c' });
      }
      for (let i = 0; i < 7; i++) {
        const day = r * 7 + i - lead + 1;
        const x = X + i * cw;
        const inside = day >= 1 && day <= n;
        const d = (ws + i) % 7;
        if (big) {
          if (c.tpl === 'block') s.rect(x, y, cw, ch, { fill: !inside ? '#f6f6f7' : wk(d) ? tint(t.a, 0.88) : undefined, stroke: LINE, lw: 0.25 });
          else if (c.tpl === 'soft') s.rect(x + 0.7, y + 0.7, cw - 1.4, ch - 1.4, { fill: inside ? (wk(d) ? tint(t.a, 0.8) : t.bg) : undefined, r: 2 });
          else s.line(x + 1, y + 0.4, x + cw - 1, y + 0.4, inside ? (wk(d) ? t.a : t.m) : LINE, inside ? 0.5 : 0.2);
          if (!inside) continue;
          const ev = events.get(isoOf(new Date(y0, m, day)));
          s.text(String(day), x + 2.4, y + 1.6 + z * PT * 0.8, { b: c.tpl !== 'line', z, c: ev || wk(d) ? dark(t.a) : INK });
          if (ev) s.para(ev, x + 2.2, y + 2.6 + z * PT, cw - 4, { z: Math.min(7.5, cw / 3.4), c: INK, lh: 1.18 }, Math.max(1, Math.floor((ch - z * PT - 3) / (Math.min(7.5, cw / 3.4) * PT * 1.18))));
        } else if (inside) {
          const ev = events.get(isoOf(new Date(y0, m, day)));
          const cx = x + cw / 2;
          if (ev) s.circle(cx, y + ch * 0.5, Math.min(cw, ch) * 0.47, { fill: t.a });
          s.text(String(day), cx, y + ch * 0.5 + z * PT * 0.35, { z, al: 'c', b: !!ev, c: ev ? on(t.a) : wk(d) ? dark(t.a) : INK });
        }
      }
    }
  };
  const M = 12;
  if (v.mode === 'year') {
    const cols = w > h ? 4 : 3;
    const rows = 12 / cols;
    return {
      w, h, file: `Calendar-${year}`,
      pages: [(s: Surf) => {
        const H = w > h ? 24 : 32;
        if (c.tpl === 'block') s.rect(0, 0, w, H, { fill: t.m });
        else if (c.tpl === 'soft') s.bg('#ffffff'), s.rect(M, M - 2, w - 2 * M, H - M + 1, { fill: t.bg, r: 4 });
        else s.line(M, H, w - M, H, t.a, 0.6);
        s.text(String(year), c.tpl === 'line' ? M : w / 2, H * 0.72, { b: true, z: w > h ? 34 : 40, ls: 1, al: c.tpl === 'line' ? 'l' : 'c', c: c.tpl === 'block' ? on(t.m) : dark(t.m) });
        if (v.title?.trim()) s.text(v.title, w - M - 3, H * 0.68, { z: 10, al: 'r', c: c.tpl === 'block' ? on(t.m) : MUTE, max: 60 });
        const evs = [...events].filter(([k]) => k.startsWith(String(year))).sort();
        const foot = evs.length ? Math.min(3, Math.ceil(evs.length / 4)) * 4.4 + 4 : 0;
        const gx = 8;
        const gy = 5;
        const bw = (w - 2 * M - (cols - 1) * gx) / cols;
        const bh = (h - H - 6 - M - foot - (rows - 1) * gy) / rows;
        for (let m = 0; m < 12; m++) {
          const x = M + (m % cols) * (bw + gx);
          const y = H + 6 + Math.floor(m / cols) * (bh + gy);
          s.text(monthName(m, lang), x + 1, y + 4.4, { b: true, z: 12, c: dark(t.m), max: bw });
          grid(s, year, m, { x, y: y + 6, w: bw, h: bh - 6 }, false);
        }
        evs.slice(0, 12).forEach(([k, q], i) => {
          const [, mm, dd] = k.split('-');
          s.text(`${+dd} ${monthName(+mm - 1, lang, 'short')}  ${q}`, M + (i % 4) * ((w - 2 * M) / 4), h - M - foot + 5 + Math.floor(i / 4) * 4.4, { z: 7.5, c: MUTE, max: (w - 2 * M) / 4 - 3 });
        });
      }],
    };
  }
  const list = v.mode === 'all' ? Array.from({ length: 12 }, (_, i) => i) : [Math.min(11, Math.max(0, +v.month))];
  return {
    w, h, file: v.mode === 'all' ? `Monthly-Calendar-${year}` : `Calendar-${year}-${String(list[0] + 1).padStart(2, '0')}`,
    pages: list.map((m) => (s: Surf) => {
      const ph = c.img.photo;
      let y = M;
      if (ph) {
        const H = h * (w > h ? 0.34 : 0.42);
        s.img(ph, 0, 0, w, H);
        y = H + 5;
      }
      const name = monthName(m, lang);
      if (c.tpl === 'block') {
        s.text(name, M, y + 12, { b: true, z: 34, c: dark(t.m), max: w * 0.6 });
        s.text(String(year), w - M, y + 12, { z: 34, c: dark(t.a), al: 'r' });
        s.rect(M, y + 16, 24, 1.4, { fill: t.a });
        y += 21;
      } else if (c.tpl === 'soft') {
        s.rect(M, y, w - 2 * M, 17, { fill: t.m, r: 4 });
        s.text(`${name} ${year}`, w / 2, y + 11.8, { b: true, z: 25, c: on(t.m), al: 'c', max: w - 60 });
        y += 20;
      } else {
        s.text(name.toUpperCase(), M, y + 11, { f: 'serif', z: 30, ls: 1.2, c: dark(t.m), max: w * 0.65 });
        const other = [m - 1, m + 1].map((q) => new Date(year, q, 1));
        other.forEach((d, i) => {
          const x = w - M - 62 + i * 33;
          s.text(`${monthName(d.getMonth(), lang, 'short')} ${d.getFullYear()}`, x, y + 2, { z: 6.5, b: true, c: MUTE });
          grid(s, d.getFullYear(), d.getMonth(), { x, y: y + 2.4, w: 29, h: 15.6 }, false);
        });
        s.text(String(year), M, y + 17, { f: 'serif', z: 12, c: dark(t.a) });
        y += 21;
      }
      const noteH = v.notes ? 20 : 0;
      grid(s, year, m, { x: M, y, w: w - 2 * M, h: h - y - M - noteH }, true);
      if (noteH) {
        s.text(v.lang === 'hi-IN' ? 'नोट्स' : 'Notes', M, h - M - noteH + 7, { b: true, z: 9, c: dark(t.m) });
        ruled(s, M + 16, h - M - noteH + 1.5, w - 2 * M - 16, noteH - 2, 6);
      }
      if (v.title?.trim()) s.text(v.title, w / 2, h - 5, { z: 7.5, c: MUTE, al: 'c', max: w - 40 });
    }),
  };
}
const now = new Date();
const nextYear = now.getMonth() >= 10 ? now.getFullYear() + 1 : now.getFullYear();
const calendarTool = studio({
  id: 'calendar',
  themes: THEMES,
  templates: [{ id: 'block', label: 'Classic grid' }, { id: 'soft', label: 'Soft tiles' }, { id: 'line', label: 'Editorial' }],
  groups: [
    {
      title: 'Calendar',
      items: [
        { key: 'mode', label: 'Type', type: 'segmented', width: 'full', options: [{ value: 'one', label: 'One month' }, { value: 'all', label: '12 months' }, { value: 'year', label: 'Year on a page' }] },
        { key: 'year', label: 'Year', type: 'number', min: 1900, max: 2200, default: nextYear },
        { key: 'month', label: 'Month', type: 'select', default: String(nextYear > now.getFullYear() ? 0 : now.getMonth()), options: Array.from({ length: 12 }, (_, i) => ({ value: String(i), label: monthName(i, 'en-GB') })), showIf: (v) => v.mode === 'one' },
        weekStart, langs,
        { key: 'sat', label: 'Colour Saturday like Sunday', type: 'checkbox', default: false },
        { key: 'weeks', label: 'Show ISO week numbers', type: 'checkbox', default: false },
        { key: 'notes', label: 'Notes lines at the bottom', type: 'checkbox', default: false, showIf: (v) => v.mode !== 'year' },
      ],
    },
    {
      title: 'Events and page',
      items: [
        { key: 'events', label: 'Holidays and events (one per line)', type: 'textarea', rows: 5, width: 'full', default: '01-01 New Year\n01-26 Republic Day\n08-15 Independence Day\n10-02 Gandhi Jayanti\n12-25 Christmas', hint: 'Month-day and a name, e.g. "01-26 Republic Day". Add a year for a single year: "2026-03-04 School trip".' },
        { key: 'title', label: 'Small text (shop, school or family name)', type: 'text', width: 'full' },
        { image: 'photo', label: 'Photo on top of monthly pages (optional)' }, page, orient('l'),
      ],
    },
  ],
  render: calendar,
});

// ---------------------------------------------------------------------------
// Weekly planner
// ---------------------------------------------------------------------------
function weekly(v: V, c: RenderCtx): Doc {
  const land = c.tpl !== 'list';
  const [w, h] = paperOf(v, land);
  const t = c.t;
  const M = 11;
  const base = parseISO(v.date);
  const ws = +v.ws;
  base.setDate(base.getDate() - ((base.getDay() - ws + 7) % 7));
  const n = Math.min(54, Math.max(1, Number.isFinite(v.count) ? Math.round(v.count) : 1));
  const labels = linesOf(v.side);
  const draw = (k: number) => (s: Surf) => {
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(base);
      d.setDate(d.getDate() + k * 7 + i);
      return d;
    });
    const span = v.dated ? `${days[0].toLocaleDateString(v.lang, { day: 'numeric', month: 'short' })} – ${days[6].toLocaleDateString(v.lang, { day: 'numeric', month: 'short', year: 'numeric' })}` : v.blankLabel || 'Week of ____________';
    const dl = (d: Date, len: 'long' | 'short' = 'long') => dayName(d.getDay(), v.lang, len);
    s.text(v.title, M, M + 8, { b: true, z: 24, c: dark(t.m), max: w * 0.55 });
    s.text(span, w - M, M + 8, { z: 12, c: dark(t.a), b: true, al: 'r', max: w * 0.4 });
    s.rect(M, M + 11.5, w - 2 * M, 0.7, { fill: t.a });
    const top = M + 16;
    const H = h - top - M;
    if (c.tpl === 'columns') {
      const foot = H * 0.24;
      const gap = 2.6;
      const cw = (w - 2 * M - 6 * gap) / 7;
      days.forEach((d, i) => {
        const x = M + i * (cw + gap);
        const we = d.getDay() === 0 || d.getDay() === 6;
        s.rect(x, top, cw, H - foot - 4, { fill: we ? tint(t.a, 0.88) : t.bg, r: 2.4 });
        s.rect(x, top, cw, 11, { fill: we ? t.a : t.m, r: 2.4 });
        s.rect(x, top + 6, cw, 5, { fill: we ? t.a : t.m });
        s.text(dl(d), x + 3, top + 7.2, { b: true, z: 10, c: on(we ? t.a : t.m), max: cw - (v.dated ? 12 : 6) });
        if (v.dated) s.text(String(d.getDate()), x + cw - 3, top + 7.4, { b: true, z: 12, c: on(we ? t.a : t.m), al: 'r' });
        const rows = Math.floor((H - foot - 18) / 8);
        for (let r = 1; r <= rows; r++) {
          const y = top + 12 + r * ((H - foot - 19) / rows);
          check(s, x + 2.6, y - 3.5, 2.7, dark(t.a));
          s.line(x + 7, y, x + cw - 2.6, y, mix(LINE, t.m, 0.15), 0.2);
        }
      });
      const bw = (w - 2 * M - (labels.length - 1) * 4) / Math.max(1, labels.length);
      labels.forEach((q, i) => box(s, M + i * (bw + 4), h - M - foot, bw, foot, q, c, { lines: Math.max(2, Math.floor((foot - 10) / 7)), style: 'line' }));
    } else if (c.tpl === 'hours') {
      const [a, b] = [Math.min(22, Math.max(0, Math.round(v.from) || 0)), Math.min(24, Math.max(1, Math.round(v.to) || 20))];
      if (b <= a) throw new Error('The end hour must be later than the start hour.');
      const tc = 15;
      const cw = (w - 2 * M - tc) / 7;
      const hh = 10;
      const rh = (H - hh) / (b - a);
      days.forEach((d, i) => {
        const we = d.getDay() === 0 || d.getDay() === 6;
        const x = M + tc + i * cw;
        if (we) s.rect(x, top, cw, H, { fill: tint(t.a, 0.9) });
        s.text(dl(d, 'short'), x + (v.dated ? 3 : cw / 2), top + 6.8, { b: true, z: 11, c: dark(we ? t.a : t.m), al: v.dated ? 'l' : 'c' });
        if (v.dated) s.text(String(d.getDate()), x + cw - 3, top + 6.8, { z: 11, c: MUTE, al: 'r' });
        s.line(x, top, x, h - M, LINE, 0.25);
      });
      for (let r = 0; r < b - a; r++) {
        const y = top + hh + r * rh;
        s.line(M, y, w - M, y, r ? LINE : t.m, r ? 0.25 : 0.6);
        s.line(M + tc, y + rh / 2, w - M, y + rh / 2, LINE, 0.15, [0.8, 0.8]);
        s.text(hourLabel(a + r, v.h24), M + tc - 2, y + 3.6, { z: 7.5, c: MUTE, al: 'r' });
      }
      s.line(M, h - M, w - M, h - M, LINE, 0.25);
      s.line(w - M, top, w - M, h - M, LINE, 0.25);
    } else {
      const sw = (w - 2 * M) * 0.32;
      const mw = w - 2 * M - sw - 6;
      const rh = H / 7;
      days.forEach((d, i) => {
        const y = top + i * rh;
        const we = d.getDay() === 0 || d.getDay() === 6;
        s.rect(M, y + 1, 21, rh - 2, { fill: we ? tint(t.a, 0.7) : t.bg, r: 2 });
        s.text(dl(d, 'short'), M + 10.5, y + rh / 2 - (v.dated ? 1 : -1.4), { b: true, z: 11.5, c: dark(we ? t.a : t.m), al: 'c', max: 19 });
        if (v.dated) s.text(String(d.getDate()), M + 10.5, y + rh / 2 + 5.6, { z: 13, c: INK, al: 'c' });
        const rows = Math.max(2, Math.floor((rh - 2) / 7.4));
        for (let r = 1; r <= rows; r++) s.line(M + 24, y + (r * (rh - 1)) / rows, M + mw, y + (r * (rh - 1)) / rows, LINE, 0.22);
      });
      const bh = (H - (labels.length - 1) * 4) / Math.max(1, labels.length);
      labels.forEach((q, i) => box(s, w - M - sw, top + i * (bh + 4), sw, bh, q, c, { lines: Math.floor((bh - 11) / 7.2), checks: i < 2 }));
    }
  };
  return { w, h, file: safeName(v.title, 'Weekly-Planner'), pages: Array.from({ length: n }, (_, k) => draw(k)) };
}
const hourLabel = (x: number, h24: boolean) => (h24 ? `${String(x).padStart(2, '0')}:00` : `${x % 12 || 12} ${x % 24 < 12 ? 'am' : 'pm'}`);
const weeklyTool = studio({
  id: 'weekly',
  themes: THEMES,
  templates: [{ id: 'columns', label: 'Seven columns' }, { id: 'list', label: 'Rows and side boxes' }, { id: 'hours', label: 'Hourly grid' }],
  groups: [{
    title: 'Planner',
    items: [
      { key: 'title', label: 'Title', type: 'text', default: 'Weekly Planner' },
      { key: 'dated', label: 'Print dates', type: 'checkbox', default: true },
      { key: 'date', label: 'Any day in the first week', type: 'date', default: isoToday() },
      { key: 'count', label: 'Number of weeks', type: 'number', min: 1, max: 54, default: 1, showIf: (v) => v.dated },
      { key: 'blankLabel', label: 'Undated heading', type: 'text', default: 'Week of ____________', showIf: (v) => !v.dated },
      weekStart, langs,
      { key: 'side', label: 'Extra boxes (one per line)', type: 'textarea', rows: 3, width: 'full', default: 'Top priorities\nTo buy\nNotes', hint: 'Used by the first two templates.' },
      { key: 'from', label: 'First hour (0 to 23)', type: 'number', min: 0, max: 22, default: 7, width: 'sm' }, { key: 'to', label: 'Last hour (1 to 24)', type: 'number', min: 1, max: 24, default: 21, width: 'sm' },
      { key: 'h24', label: '24-hour clock', type: 'checkbox', default: false }, page,
    ],
  }],
  render: weekly,
});

// ---------------------------------------------------------------------------
// Daily planner
// ---------------------------------------------------------------------------
function daily(v: V, c: RenderCtx): Doc {
  const [w, h] = paperOf(v);
  const t = c.t;
  const M = 12;
  const n = Math.min(62, Math.max(1, Number.isFinite(v.count) ? Math.round(v.count) : 1));
  const [a, b] = [Math.min(22, Math.max(0, Math.round(v.from) || 0)), Math.min(24, Math.max(1, Math.round(v.to) || 21))];
  if (b <= a) throw new Error('The end hour must be later than the start hour.');
  const draw = (k: number) => (s: Surf) => {
    let date = 'Date: ____ / ____ / ______';
    if (v.dated) {
      const d = parseISO(v.date);
      d.setDate(d.getDate() + k);
      date = cap(d.toLocaleDateString(v.lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
    }
    const hours = (x: number, y: number, W: number, H: number, half: boolean) => {
      const rh = H / (b - a);
      for (let i = 0; i < b - a; i++) {
        const yy = y + i * rh;
        s.text(hourLabel(a + i, v.h24), x + 13, yy + rh * 0.5 + 1.1, { z: 8.5, c: dark(t.m), al: 'r', b: true });
        s.line(x + 16, yy + rh, x + W, yy + rh, LINE, 0.25);
        if (half) s.line(x + 16, yy + rh / 2, x + W, yy + rh / 2, LINE, 0.15, [0.8, 0.8]);
      }
    };
    const cups = (x: number, y: number, N: number, step: number) => {
      for (let i = 0; i < N; i++) {
        const X = x + i * step;
        s.poly([[X, y], [X + step * 0.62, y], [X + step * 0.52, y + step * 0.8], [X + step * 0.1, y + step * 0.8]], { stroke: dark(t.a), lw: 0.35 });
      }
    };
    if (c.tpl === 'classic') {
      s.rect(0, 0, w, 25, { fill: t.m });
      s.text(v.title, M, 13.5, { b: true, z: 21, c: on(t.m), max: w * 0.6 });
      s.text(date, M, 20, { z: 10.5, c: mix(on(t.m), t.a, 0.35), max: w - 2 * M });
      const top = 31;
      const H = h - top - M;
      const L = (w - 2 * M) * 0.52;
      s.text(v.l1 || 'Schedule', M, top + 4, { b: true, z: 11, c: dark(t.a) });
      hours(M, top + 6, L, H - 6, true);
      const x = M + L + 6;
      const W = w - M - x;
      box(s, x, top, W, H * 0.24, v.l2 || 'Top 3 priorities', c, { lines: 3, checks: true, style: 'tab' });
      box(s, x, top + H * 0.24 + 4, W, H * 0.38, v.l3 || 'To do', c, { lines: Math.floor((H * 0.38 - 10) / 7.4), checks: true, style: 'tab' });
      const y = top + H * 0.62 + 8;
      box(s, x, y, W, h - M - y - 15, v.l4 || 'Notes', c, { lines: Math.max(1, Math.floor((h - M - y - 26) / 7.4)), style: 'tab' });
      s.text(v.l5 || 'Water', x, h - M - 4, { b: true, z: 9, c: dark(t.m) });
      cups(x + 14, h - M - 9, 8, Math.min(8, (W - 14) / 8));
    } else if (c.tpl === 'blocks') {
      s.text(date, M, M + 6, { z: 11, b: true, c: dark(t.a), max: w - 2 * M });
      s.text(v.title, M, M + 17, { b: true, z: 27, c: dark(t.m), max: w - 2 * M });
      const top = M + 22;
      const H = h - top - M;
      const parts = [['Morning', a, Math.min(b, 12)], ['Afternoon', Math.max(a, 12), Math.min(b, 17)], ['Evening', Math.max(a, 17), b]].filter((p) => (p[2] as number) > (p[1] as number)) as [string, number, number][];
      const side = (w - 2 * M) * 0.36;
      const W = w - 2 * M - side - 5;
      let y = top;
      parts.forEach(([name, p, q], i) => {
        const bh = ((H - (parts.length - 1) * 4) * (q - p + 1)) / (b - a + parts.length);
        s.rect(M, y, W, bh, { fill: i % 2 ? tint(t.a, 0.85) : t.bg, r: 3 });
        s.text(name, M + 4, y + 7, { b: true, z: 11.5, c: dark(i % 2 ? t.a : t.m) });
        const rh = (bh - 11) / (q - p);
        for (let r = 0; r < q - p; r++) {
          const yy = y + 9.5 + r * rh;
          s.text(hourLabel(p + r, v.h24), M + 15, yy + rh * 0.62 + 0.6, { z: 8, c: MUTE, al: 'r' });
          s.line(M + 18, yy + rh * 0.85, M + W - 4, yy + rh * 0.85, mix(LINE, t.m, 0.15), 0.22);
        }
        y += bh + 4;
      });
      const x = M + W + 5;
      const hs = [0.26, 0.4, 0.34].map((q) => q * (H - 8));
      box(s, x, top, side, hs[0], v.l2 || 'Top 3 priorities', c, { lines: 3, checks: true, style: 'line' });
      box(s, x, top + hs[0] + 4, side, hs[1], v.l3 || 'To do', c, { lines: Math.floor((hs[1] - 9) / 7.6), checks: true, style: 'line' });
      box(s, x, top + hs[0] + hs[1] + 8, side, hs[2], v.l4 || 'Notes', c, { lines: Math.floor((hs[2] - 9) / 7.6), style: 'line' });
    } else {
      s.bg(t.bg);
      s.circle(w, 0, w * 0.26, { fill: tint(t.a, 0.55) });
      s.circle(w - 22, 20, 8, { fill: t.a });
      s.text(v.title, M + 2, 22, { f: 'serif', i: true, z: 30, c: dark(t.m), max: w * 0.66 });
      s.text(date, M + 2, 30, { f: 'serif', z: 12, c: INK, max: w * 0.66 });
      const top = 38;
      const H = h - top - M;
      const G = 5;
      const cw = (w - 2 * M - G) / 2;
      const white = '#ffffff';
      box(s, M, top, w - 2 * M, H * 0.14, v.l6 || 'Today I want to', c, { fill: white, lines: 2 });
      const y1 = top + H * 0.14 + G;
      const h1 = H * 0.42;
      box(s, M, y1, cw, h1, v.l3 || 'To do', c, { fill: white, lines: Math.floor((h1 - 12) / 7.6), checks: true });
      box(s, M + cw + G, y1, cw, h1 * 0.44, v.l2 || 'Top 3 priorities', c, { fill: white, lines: 3, checks: true });
      box(s, M + cw + G, y1 + h1 * 0.44 + G, cw, h1 * 0.56 - G, v.l7 || 'Meals', c, { fill: white, lines: 4 });
      const y2 = y1 + h1 + G;
      const h2 = h - M - y2 - 17;
      box(s, M, y2, cw, h2, v.l8 || 'Grateful for', c, { fill: white, lines: Math.max(2, Math.floor((h2 - 12) / 8)) });
      box(s, M + cw + G, y2, cw, h2, v.l4 || 'Notes', c, { fill: white, lines: Math.max(2, Math.floor((h2 - 12) / 8)) });
      const y3 = h - M - 12;
      s.rect(M, y3, w - 2 * M, 12, { fill: white, r: 2.4 });
      s.text(v.l5 || 'Water', M + 4, y3 + 7.6, { b: true, z: 9.5, c: dark(t.m) });
      cups(M + 20, y3 + 3.4, 8, Math.min(8, cw / 11));
      s.text('Mood', M + cw + G + 4, y3 + 7.6, { b: true, z: 9.5, c: dark(t.m) });
      for (let i = 0; i < 5; i++) {
        const st = Math.min(11, (cw - 24) / 5);
        const q = Math.min(1, (st * 0.43) / 3.4);
        const [X, Y] = [M + cw + G + 21 + i * st, y3 + 6];
        s.circle(X, Y, 3.4 * q, { stroke: dark(t.a), lw: 0.35 });
        for (const d of [-1, 1]) s.circle(X + d * 1.2 * q, Y - 0.9 * q, 0.3 * q, { fill: dark(t.a) });
        const cv = (2 - i) * -0.75 * q;
        s.path([['M', X - 1.5 * q, Y + 1.2 * q], ['C', X - 0.7 * q, Y + 1.2 * q + cv, X + 0.7 * q, Y + 1.2 * q + cv, X + 1.5 * q, Y + 1.2 * q]], { stroke: dark(t.a), lw: 0.35 });
      }
    }
  };
  return { w, h, file: safeName(v.title, 'Daily-Planner'), pages: Array.from({ length: v.dated ? n : 1 }, (_, k) => draw(k)) };
}
const dailyTool = studio({
  id: 'daily',
  themes: THEMES,
  templates: [{ id: 'classic', label: 'Schedule' }, { id: 'blocks', label: 'Time blocks' }, { id: 'calm', label: 'Wellness' }],
  groups: [
    {
      title: 'Planner',
      items: [
        { key: 'title', label: 'Title', type: 'text', default: 'Daily Planner' }, { key: 'dated', label: 'Print dates', type: 'checkbox', default: false },
        { key: 'date', label: 'First day', type: 'date', default: isoToday(1), showIf: (v) => v.dated }, { key: 'count', label: 'Number of days', type: 'number', min: 1, max: 62, default: 7, showIf: (v) => v.dated }, { ...langs, showIf: (v: V) => v.dated } as OptionSpec,
        { key: 'from', label: 'First hour (0 to 23)', type: 'number', min: 0, max: 22, default: 6, width: 'sm' }, { key: 'to', label: 'Last hour (1 to 24)', type: 'number', min: 1, max: 24, default: 21, width: 'sm' }, { key: 'h24', label: '24-hour clock', type: 'checkbox', default: false },
        paperOption(['a4', 'letter', 'a5'], 'a4', 'Paper'),
      ],
    },
    {
      title: 'Box titles', closed: true,
      items: [['l1', 'Schedule'], ['l2', 'Top 3 priorities'], ['l3', 'To do'], ['l4', 'Notes'], ['l5', 'Water'], ['l6', 'Today I want to'], ['l7', 'Meals'], ['l8', 'Grateful for']].map(([key, d]): OptionSpec => ({ key, label: d, type: 'text', default: d })),
    },
  ],
  render: daily,
});

// ---------------------------------------------------------------------------
// Habit tracker
// ---------------------------------------------------------------------------
function habit(v: V, c: RenderCtx): Doc {
  const [w, h] = paperOf(v, c.tpl === 'grid');
  const t = c.t;
  const M = 12;
  const list = linesOf(v.habits);
  if (!list.length) throw new Error('Add at least one habit.');
  const m = /^(\d{4})-(\d{2})$/.exec(v.month ?? '');
  if (v.dated && !m) throw new Error('Choose a month.');
  const [y, mo] = m ? [+m[1], +m[2] - 1] : [2024, 0];
  const n = v.dated ? daysIn(y, mo) : 31;
  const title = v.dated ? `${monthName(mo, v.lang)} ${y}` : 'Month: ______________';
  const col = (i: number) => [t.m, t.a, mix(t.m, t.a, 0.5), tint(t.m, 0.35), tint(t.a, 0.35)][i % 5];
  const head = (s: Surf) => {
    s.text(v.title, M, M + 8, { b: true, z: 24, c: dark(t.m), max: w * 0.55 });
    s.text(title, w - M, M + 8, { b: true, z: 13, c: dark(t.a), al: 'r' });
    s.rect(M, M + 11.5, w - 2 * M, 0.7, { fill: t.a });
  };
  const top = M + 17;
  let pages: ((s: Surf) => void)[];
  if (c.tpl === 'grid') {
    const per = 18;
    pages = Array.from({ length: Math.ceil(list.length / per) }, (_, p) => (s: Surf) => {
      head(s);
      const rows = list.slice(p * per, (p + 1) * per);
      const L = 48;
      const G = 13;
      const cw = (w - 2 * M - L - G) / n;
      const rh = Math.min(16, (h - top - M - 12) / rows.length);
      for (let d = 1; d <= n; d++) {
        const x = M + L + (d - 1) * cw;
        const wd = new Date(y, mo, d).getDay();
        if (v.dated && (wd === 0 || wd === 6)) s.rect(x, top, cw, 11 + rows.length * rh, { fill: tint(t.a, 0.88) });
        if (v.dated) s.text(dayName(wd, v.lang, 'narrow'), x + cw / 2, top + 3.6, { z: 7, c: MUTE, al: 'c' });
        s.text(String(d), x + cw / 2, top + 8.6, { z: 8, b: true, c: dark(t.m), al: 'c' });
      }
      s.text('Total', w - M - G / 2, top + 8.6, { z: 8, b: true, c: dark(t.a), al: 'c' });
      const z = Math.min(cw, rh) * 0.7;
      rows.forEach((q, i) => {
        const yy = top + 11 + i * rh;
        s.line(M, yy, w - M, yy, LINE, 0.2);
        s.text(q, M + 1, yy + rh / 2 + 1.3, { z: 10, c: INK, max: L - 4 });
        for (let d = 0; d < n; d++) check(s, M + L + d * cw + (cw - z) / 2, yy + (rh - z) / 2, z, col(i));
      });
      s.line(M, top + 11 + rows.length * rh, w - M, top + 11 + rows.length * rh, LINE, 0.2);
    });
  } else if (c.tpl === 'cards') {
    const cols = 2;
    const per = 8;
    const ws = 1;
    pages = Array.from({ length: Math.ceil(list.length / per) }, (_, p) => (s: Surf) => {
      head(s);
      const rows = list.slice(p * per, (p + 1) * per);
      const gap = 6;
      const cw = (w - 2 * M - gap) / cols;
      const ch = Math.min(62, (h - top - M - 3 * gap) / 4);
      rows.forEach((q, i) => {
        const [x, yy] = [M + (i % cols) * (cw + gap), top + Math.floor(i / cols) * (ch + gap)];
        s.rect(x, yy, cw, ch, { fill: t.bg, r: 3 });
        s.rect(x, yy, 2, ch, { fill: col(i) });
        s.text(q, x + 6, yy + 7, { b: true, z: 11.5, c: dark(t.m), max: cw - 10 });
        const lead = v.dated ? (new Date(y, mo, 1).getDay() - ws + 7) % 7 : 0;
        const nr = Math.ceil((lead + n) / 7);
        const top2 = v.dated ? 14 : 10.5;
        const [gw, gh] = [(cw - 10) / 7, (ch - top2 - 2.5) / nr];
        if (v.dated) for (let k = 0; k < 7; k++) s.text(dayName((ws + k) % 7, v.lang, 'narrow'), x + 6 + (k + 0.5) * gw, yy + 12.6, { z: 7, b: true, c: MUTE, al: 'c' });
        const r = Math.min(gw, gh) * 0.43;
        for (let d = 1; d <= n; d++) {
          const k = lead + d - 1;
          const [X, Y] = [x + 6 + ((k % 7) + 0.5) * gw, yy + top2 + (Math.floor(k / 7) + 0.5) * gh];
          s.circle(X, Y, r, { fill: v.dated && k % 7 > 4 ? tint(t.a, 0.72) : '#ffffff', stroke: col(i), lw: 0.35 });
          s.text(String(d), X, Y + 1, { z: Math.min(8, r / PT / 0.95), c: MUTE, al: 'c' });
        }
      });
    });
  } else {
    const per = 8;
    pages = Array.from({ length: Math.ceil(list.length / per) }, (_, p) => (s: Surf) => {
      head(s);
      const rows = list.slice(p * per, (p + 1) * per);
      const R = Math.min((w - 2 * M) / 2 - 7, (h - top - M) * 0.42);
      const r0 = R * 0.24;
      const [cx, cy] = [w / 2, top + R + 9];
      const span = Math.PI * 1.5;
      const a0 = -Math.PI / 2;
      const step = span / n;
      const rr = (R - r0) / rows.length;
      const pt = (r: number, a: number) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      const arc = (r: number, a: number, b: number, move: boolean): Cmd[] => {
        const k = (4 / 3) * Math.tan((b - a) / 4) * r;
        const [p1, p2] = [pt(r, a), pt(r, b)];
        return [[move ? 'M' : 'L', p1[0], p1[1]], ['C', p1[0] - k * Math.sin(a), p1[1] + k * Math.cos(a), p2[0] + k * Math.sin(b), p2[1] - k * Math.cos(b), p2[0], p2[1]]];
      };
      rows.forEach((q, i) => {
        const [o, inn] = [R - i * rr, R - (i + 1) * rr + rr * 0.08];
        for (let d = 0; d < n; d++) {
          const [a, b] = [a0 + d * step + 0.006, a0 + (d + 1) * step - 0.006];
          s.path([...arc(o, a, b, true), ...arc(inn, b, a, false), ['Z']], { fill: (v.dated ? [0, 6].includes(new Date(y, mo, d + 1).getDay()) : d % 2 === 0) ? tint(col(i), 0.8) : undefined, stroke: col(i), lw: 0.22 });
        }
        s.text(q, cx - 3, cy - (o + inn) / 2 + 1.2, { z: Math.min(10, (rr / PT) * 0.62), al: 'r', c: INK, max: R * 0.95 });
      });
      for (let d = 0; d < n; d++) {
        const [x, yy] = pt(R + 3.6, a0 + (d + 0.5) * step);
        s.text(String(d + 1), x, yy + 1.1, { z: 8, b: true, al: 'c', c: dark(t.m) });
      }
      s.text(v.dated ? monthName(mo, v.lang, 'short') : '', cx, cy + 2, { z: 14, b: true, al: 'c', c: dark(t.a), max: r0 * 1.7 });
      const y2 = cy + R + 12;
      if (h - M - y2 > 20) box(s, M, y2, w - 2 * M, h - M - y2, 'Notes and rewards', c, { lines: Math.floor((h - M - y2 - 10) / 8) });
    });
  }
  return { w, h, file: v.dated ? `Habit-Tracker-${v.month}` : 'Habit-Tracker', pages };
}
const habitTool = studio({
  id: 'habit',
  themes: THEMES,
  templates: [{ id: 'grid', label: 'Month grid' }, { id: 'circle', label: 'Circle' }, { id: 'cards', label: 'Habit cards' }],
  groups: [{
    title: 'Tracker',
    items: [
      { key: 'title', label: 'Title', type: 'text', default: 'Habit Tracker' }, { key: 'dated', label: 'Print the month', type: 'checkbox', default: true },
      { key: 'month', label: 'Month', type: 'month', default: isoToday().slice(0, 7), showIf: (v) => v.dated }, langs,
      { key: 'habits', label: 'Habits (one per line)', type: 'textarea', rows: 8, width: 'full', default: 'Wake up by 6:30\nDrink 8 glasses of water\nWalk 30 minutes\nRead 10 pages\nStretch\nNo phone after 10 pm\nWrite a journal line' },
      paperOption(['a4', 'letter', 'a5'], 'a4', 'Paper'),
    ],
  }],
  render: habit,
});

// ---------------------------------------------------------------------------
// To-do list
// ---------------------------------------------------------------------------
function todo(v: V, c: RenderCtx): Doc {
  const [w, h] = paperOf(v);
  const t = c.t;
  const M = 14;
  const groups: { title: string; items: string[] }[] = [];
  for (const l of linesOf(v.items)) {
    if (l.startsWith('#')) groups.push({ title: l.replace(/^#+\s*/, ''), items: [] });
    else {
      if (!groups.length) groups.push({ title: '', items: [] });
      groups[groups.length - 1].items.push(l.replace(/^[-*]\s*/, ''));
    }
  }
  const all = groups.flatMap((g) => g.items);
  const rh = Math.max(6, v.gap || 9);
  const line = (s: Surf, x: number, y: number, W: number, txt = '', cc = t.a) => {
    const z = Math.min(4.4, rh * 0.52);
    check(s, x, y - z + 0.2, z, dark(cc), v.round);
    s.text(txt, x + z + 3, y - 0.6, { z: Math.min(12, (rh * 0.45) / PT), c: INK, max: W - z - 4 });
    s.line(x + z + 2.4, y + 1.1, x + W, y + 1.1, LINE, 0.22);
  };
  const dateLine = v.date ? 'Date: __________________' : '';
  if (c.tpl === 'matrix') {
    const names = linesOf(v.quads);
    const land = [h, w];
    return {
      w: land[0], h: land[1], file: safeName(v.title, 'Priority-Matrix'),
      pages: [(s: Surf) => {
        const [W, H] = [s.w, s.h];
        s.text(v.title, M, M + 7, { b: true, z: 23, c: dark(t.m), max: W * 0.6 });
        s.text(dateLine, W - M, M + 7, { z: 10, c: MUTE, al: 'r' });
        const top = M + 13;
        const g = 5;
        const [bw, bh] = [(W - 2 * M - g) / 2, (H - top - M - g) / 2];
        const cols = [t.a, t.m, mix(t.a, t.m, 0.5), '#8b8f99'];
        for (let i = 0; i < 4; i++) {
          const [x, y] = [M + (i % 2) * (bw + g), top + Math.floor(i / 2) * (bh + g)];
          s.rect(x, y, bw, bh, { fill: tint(cols[i], 0.9), r: 3 });
          s.rect(x, y, bw, 9, { fill: cols[i], r: 3 });
          s.rect(x, y + 5, bw, 4, { fill: cols[i] });
          s.text(names[i] ?? '', x + 4, y + 6.2, { b: true, z: 11, c: on(cols[i]), max: bw - 8 });
          const items = groups[i]?.items ?? [];
          const n = Math.floor((bh - 12) / rh);
          for (let r = 0; r < n; r++) line(s, x + 4, y + 10 + (r + 0.85) * rh, bw - 8, items[r], cols[i]);
        }
      }],
    };
  }
  if (c.tpl === 'groups') {
    const gs = groups.length ? groups : [{ title: 'Tasks', items: [] }];
    const per = 6;
    return {
      w, h, file: safeName(v.title, 'To-Do-List'),
      pages: Array.from({ length: Math.ceil(gs.length / per) }, (_, p) => (s: Surf) => {
        const part = gs.slice(p * per, (p + 1) * per);
        s.bg(t.bg);
        for (let i = 0; i < 3; i++) leaf(s, w - 24, 32, i === 1 ? 19 : 15, -Math.PI / 2 + (i - 1) * 0.75, { fill: i % 2 ? tint(t.a, 0.35) : t.a }, 0.26);
        s.text(v.title, M, M + 10, { f: 'serif', b: true, z: 27, c: dark(t.m), max: w - 60 });
        s.text(dateLine, M, M + 18, { z: 10, c: MUTE });
        const top = M + 24;
        const rows = Math.ceil(part.length / 2);
        const g = 6;
        const bw = (w - 2 * M - g) / 2;
        const bh = (h - top - M - (rows - 1) * g) / rows;
        part.forEach((q, i) => {
          const wide = i === part.length - 1 && part.length % 2 === 1;
          const [x, y] = [M + (i % 2) * (bw + g), top + Math.floor(i / 2) * (bh + g)];
          const W = wide ? w - 2 * M : bw;
          s.rect(x, y, W, bh, { fill: '#ffffff', r: 3 });
          s.text(q.title || 'Tasks', x + 5, y + 8, { b: true, z: 12, c: dark(t.m), max: W - 10 });
          const n = Math.floor((bh - 13) / rh);
          for (let r = 0; r < n; r++) line(s, x + 5, y + 10 + (r + 0.85) * rh, W - 10, q.items[r]);
        });
      }),
    };
  }
  const first = Math.floor((h - 46 - M) / rh);
  const n = Math.max(1, Math.ceil(all.length / first));
  return {
    w, h, file: safeName(v.title, 'To-Do-List'),
    pages: Array.from({ length: n }, (_, p) => (s: Surf) => {
      s.rect(0, 0, w, 30, { fill: t.m });
      s.circle(w - 16, 4, 20, { fill: mix(t.m, on(t.m), 0.12) });
      s.circle(w - 40, 27, 6, { fill: t.a });
      s.text(v.title, M, 19, { b: true, z: 26, c: on(t.m), max: w - 80 });
      s.text(dateLine, w - M, 38, { z: 10, c: MUTE, al: 'r' });
      for (let r = 0; r < first; r++) line(s, M, 42 + (r + 0.85) * rh, w - 2 * M, all[p * first + r]);
    }),
  };
}
const todoTool = studio({
  id: 'todo',
  themes: THEMES,
  templates: [{ id: 'list', label: 'Simple list' }, { id: 'groups', label: 'By category' }, { id: 'matrix', label: 'Priority matrix' }],
  groups: [{
    title: 'List',
    items: [
      { key: 'title', label: 'Title', type: 'text', default: 'To-Do List' },
      { key: 'items', label: 'Tasks (optional, one per line)', type: 'textarea', rows: 9, width: 'full', default: '# Home\nPay electricity bill\nFix the kitchen tap\n# Work\nSend the project update\nBook train tickets\n# Shopping\nRice and lentils\nLight bulbs\n# Calls\nDentist appointment', hint: 'Start a category with "#". Leave this empty to print blank lines to fill in by hand.' },
      { key: 'quads', label: 'Matrix headings (four lines)', type: 'textarea', rows: 4, width: 'full', default: 'Urgent and important\nImportant, not urgent\nUrgent, not important\nLater or never', hint: 'Used by the Priority matrix template.' },
      { key: 'gap', label: 'Line spacing', type: 'range', min: 6, max: 14, step: 0.5, default: 9, unit: ' mm' },
      { key: 'round', label: 'Round tick boxes', type: 'checkbox', default: false }, { key: 'date', label: 'Date line', type: 'checkbox', default: true }, paperOption(['a4', 'letter', 'a5', 'a6'], 'a4', 'Paper'),
    ],
  }],
  render: todo,
});

// ---------------------------------------------------------------------------
// Graph paper
// ---------------------------------------------------------------------------
function graph(v: V, c: RenderCtx): Doc {
  const [w, h] = paperOf(v, v.orient === 'l');
  const g = v.size;
  if (!Number.isFinite(g) || g < 1 || g > 50) throw new Error('Enter a grid size between 1 and 50 mm.');
  const m = Math.min(Math.max(0, Number.isFinite(v.margin) ? v.margin : 10), Math.min(w, h) / 3);
  const every = Math.max(0, Math.round(v.bold) || 0);
  const lw = v.lw;
  const col = c.t.a;
  const major = c.t.m;
  const nx = Math.max(1, Math.floor((w - 2 * m) / g + 1e-6));
  const ny = Math.max(1, Math.floor((h - 2 * m) / g + 1e-6));
  const [W, H] = [nx * g, ny * g];
  const [x0, y0] = [(w - W) / 2, (h - H) / 2];
  const draw = (s: Surf) => {
    if (c.tpl === 'square' || c.tpl === 'axes') {
      for (const pass of [0, 1]) {
        for (let i = 0; i <= nx; i++) if (Number(!!every && i % every === 0) === pass) s.line(x0 + i * g, y0, x0 + i * g, y0 + H, pass ? major : col, pass ? lw * 2 : lw);
        for (let i = 0; i <= ny; i++) if (Number(!!every && i % every === 0) === pass) s.line(x0, y0 + i * g, x0 + W, y0 + i * g, pass ? major : col, pass ? lw * 2 : lw);
      }
      if (c.tpl === 'axes') {
        const cx = x0 + Math.round(nx / 2) * g;
        const cy = y0 + Math.round(ny / 2) * g;
        s.line(x0, cy, x0 + W, cy, '#222222', 0.5);
        s.line(cx, y0, cx, y0 + H, '#222222', 0.5);
        const a = 1.6;
        s.poly([[x0 + W + 2, cy], [x0 + W - 1, cy - a], [x0 + W - 1, cy + a]], { fill: '#222222' });
        s.poly([[cx, y0 - 2], [cx - a, y0 + 1], [cx + a, y0 + 1]], { fill: '#222222' });
        const st = every || 5;
        const z = Math.min(8, (g * st) / PT / 2.4);
        for (let i = Math.ceil((x0 - cx) / g / st) * st; cx + i * g <= x0 + W - g; i += st) if (i) s.text(String(i), cx + i * g, cy + 3.4, { z, al: 'c', c: '#222222' });
        for (let i = Math.ceil((cy - y0 - H) / g / st) * st; cy - i * g >= y0 + g; i += st) if (i) s.text(String(i), cx - 1.2, cy - i * g + 1, { z, al: 'r', c: '#222222' });
      }
    } else if (c.tpl === 'dot') {
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
        const b = every && i % every === 0 && j % every === 0;
        s.circle(x0 + i * g, y0 + j * g, b ? lw * 2.2 : lw * 1.6, { fill: b ? major : col });
      }
    } else if (c.tpl === 'iso') {
      // Equilateral triangles: vertical lines g·√3/2 apart plus two diagonal families.
      s.sub(m, m, w - 2 * m, h - 2 * m, (z) => {
        const sx = (g * Math.sqrt(3)) / 2;
        const N = Math.ceil(z.w / sx);
        for (let i = 0; i <= N; i++) s.line(i * sx, 0, i * sx, z.h, every && i % every === 0 ? major : col, every && i % every === 0 ? lw * 1.8 : lw);
        const rise = z.w / Math.sqrt(3);
        const K = Math.ceil((z.h + rise) / g);
        // Both families cross the left edge at whole multiples of g, so all three meet in the same points.
        for (let i = -K; i <= K; i++) {
          const b = every && i % every === 0;
          if (i >= 0) s.line(0, i * g, z.w, i * g - rise, b ? major : col, b ? lw * 1.8 : lw);
          if (i * g <= z.h) s.line(0, i * g, z.w, i * g + rise, b ? major : col, b ? lw * 1.8 : lw);
        }
      });
    } else if (c.tpl === 'hex') {
      s.sub(m, m, w - 2 * m, h - 2 * m, (z) => {
        const dx = g * Math.sqrt(3);
        for (let r = -1; r * g * 1.5 < z.h + g; r++)
          for (let i = -1; i * dx < z.w + dx; i++) {
            const [cx, cy] = [i * dx + (Math.abs(r) % 2 ? dx / 2 : 0), r * g * 1.5];
            // Three edges per cell draw every edge exactly once.
            const p = (k: number) => [cx + g * Math.sin((k * Math.PI) / 3), cy - g * Math.cos((k * Math.PI) / 3)];
            const e = [0, 1, 2, 3].map(p);
            z.path(e.map((q, k): Cmd => [k ? 'L' : 'M', q[0], q[1]]), { stroke: col, lw });
          }
      });
    } else {
      const [cx, cy] = [w / 2, h / 2];
      const n = Math.floor((Math.min(w, h) / 2 - m) / g);
      const R = n * g;
      for (let i = 1; i <= n; i++) s.circle(cx, cy, i * g, { stroke: every && i % every === 0 ? major : col, lw: every && i % every === 0 ? lw * 2 : lw });
      for (let a = 0; a < 360; a += 10) {
        const b = a % 30 === 0;
        const [q, k] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)];
        s.line(cx + (b ? 0 : g * q), cy - (b ? 0 : g * k), cx + R * q, cy - R * k, b ? major : col, b ? lw * 1.6 : lw);
        if (b) s.text(`${a}°`, cx + (R + 4) * q, cy - (R + 4) * k + 1, { z: 7.5, al: 'c', c: MUTE });
      }
    }
  };
  const n = Math.min(100, Math.max(1, Math.round(v.pages) || 1));
  return { w, h, file: `Graph-Paper-${c.tpl}-${g}mm`, pages: Array.from({ length: n }, () => draw) };
}
const paperThemes: [string, string, string, string][] = [
  ['Blue', '#3f78b5', '#a9c8e6', '#ffffff'], ['Green', '#3d8a5f', '#a8d2b9', '#ffffff'], ['Grey', '#7d828c', '#c6c9cf', '#ffffff'], ['Orange', '#d07a3c', '#efc3a0', '#ffffff'], ['Pink', '#c25d7f', '#ecbccb', '#ffffff'],
];
const graphTool = studio({
  id: 'graph',
  templateLabel: 'Paper type',
  themes: paperThemes,
  templates: [{ id: 'square', label: 'Square grid' }, { id: 'dot', label: 'Dot grid' }, { id: 'axes', label: 'X-Y axes' }, { id: 'iso', label: 'Isometric' }, { id: 'hex', label: 'Hexagon' }, { id: 'polar', label: 'Polar' }],
  groups: [{
    title: 'Grid',
    items: [
      { key: 'size', label: 'Grid size (mm)', type: 'number', min: 1, max: 50, step: 0.5, default: 5 }, { key: 'bold', label: 'Bold line every', type: 'number', min: 0, max: 20, default: 5, hint: 'Use 0 for none.' },
      { key: 'lw', label: 'Line thickness', type: 'range', min: 0.05, max: 0.6, step: 0.05, default: 0.15, unit: ' mm' }, { key: 'margin', label: 'Margin (mm)', type: 'number', min: 0, max: 60, default: 10 },
      page, orient('p'), { key: 'pages', label: 'Pages', type: 'number', min: 1, max: 100, default: 1 },
    ],
  }],
  render: graph,
});

// ---------------------------------------------------------------------------
// Lined paper
// ---------------------------------------------------------------------------
function lined(v: V, c: RenderCtx): Doc {
  const [w, h] = paperOf(v, v.orient === 'l');
  const { m: strong, a: soft } = c.t;
  const g = v.gap;
  if (!Number.isFinite(g) || g < 3 || g > 40) throw new Error('Enter a line spacing between 3 and 40 mm.');
  const lw = v.lw;
  const M = 12;
  const text: Txt = { z: 10, c: MUTE };
  const header = (s: Surf, x: number, W: number) => {
    if (!v.header) return 14;
    s.text('Name: ______________________', x, 13, text);
    s.text('Date: ______________', x + W, 13, { ...text, al: 'r' });
    return 20;
  };
  const rows = (top: number, unit: number) => Math.max(0, Math.floor((h - top - M) / unit + 1e-6));
  const draw = (s: Surf) => {
    if (c.tpl === 'ruled') {
      const mx = v.marginLine ? 30 : M;
      const top = Math.max(header(s, mx + 3, w - mx - 3 - M), 20);
      for (let i = 0; i <= rows(top, g); i++) s.line(0, top + i * g, w, top + i * g, soft, lw);
      if (v.marginLine) s.line(mx, 0, mx, h, '#d96a6a', lw * 1.4);
      if (v.holes) for (const y of [0.15, 0.5, 0.85]) s.circle(11, h * y, 3, { stroke: soft, lw: 0.25 });
    } else if (c.tpl === 'four') {
      // Four-line practice rows: two outer lines, two middle guides.
      const top = header(s, M, w - 2 * M);
      const u = g / 3;
      const unit = g * 1.55;
      for (let i = 0; i < rows(top, unit); i++) {
        const y = top + i * unit;
        s.rect(M, y + u, w - 2 * M, u, { fill: tint(soft, 0.75) });
        for (let k = 0; k < 4; k++) s.line(M, y + k * u, w - M, y + k * u, k === 0 || k === 3 ? '#d96a6a' : strong, lw);
      }
    } else if (c.tpl === 'dashed') {
      const top = header(s, M, w - 2 * M);
      const unit = g * 1.45;
      for (let i = 0; i < rows(top, unit); i++) {
        const y = top + i * unit;
        s.line(M, y, w - M, y, strong, lw);
        s.line(M, y + g / 2, w - M, y + g / 2, soft, lw, [2, 1.6]);
        s.line(M, y + g, w - M, y + g, strong, lw * 1.6);
        s.text(v.trace, M + 2, y + g, { f: 'sans', z: (g / 0.72 / PT) * 0.98, c: tint(soft, 0.15), max: w - 2 * M - 4 });
      }
    } else if (c.tpl === 'cornell') {
      const cue = w * 0.28;
      const sum = h * 0.8;
      s.text('Topic:', M, 13, { b: true, z: 11, c: strong });
      s.text('Date:', w - M - 42, 13, { b: true, z: 11, c: strong });
      s.line(0, 20, w, 20, strong, lw * 2.4);
      s.line(cue, 20, cue, sum, strong, lw * 2.4);
      s.line(0, sum, w, sum, strong, lw * 2.4);
      s.text('Questions / key words', M, 25.4, { b: true, z: 8.5, c: MUTE, max: cue - M - 3 });
      s.text('Notes', cue + 4, 25.4, { b: true, z: 8.5, c: MUTE });
      for (let y = 28 + g; y < sum - 2; y += g) s.line(cue + 4, y, w - M, y, soft, lw);
      s.text('Summary', M, sum + 6, { b: true, z: 8.5, c: MUTE });
      for (let y = sum + 7 + g; y < h - 8; y += g) s.line(M, y, w - M, y, soft, lw);
    } else {
      const top = v.header ? 26 : 18;
      if (v.header) s.text('Title: ____________________________', M, 14, text);
      const sp = Math.min(3, g / 4);
      const unit = sp * 4 + g * 1.1;
      for (let i = 0; i < Math.floor((h - top - M + g * 1.1) / unit); i++) {
        const y = top + i * unit;
        for (let k = 0; k < 5; k++) s.line(M, y + k * sp, w - M, y + k * sp, strong, lw);
        for (const x of [M, w - M]) s.line(x, y, x, y + 4 * sp, strong, lw * 1.6);
      }
    }
  };
  const n = Math.min(100, Math.max(1, Math.round(v.pages) || 1));
  return { w, h, file: `Lined-Paper-${c.tpl}`, pages: Array.from({ length: n }, () => draw) };
}
const linedTool = studio({
  id: 'lined',
  templateLabel: 'Paper type',
  themes: paperThemes,
  templates: [{ id: 'ruled', label: 'Ruled notebook' }, { id: 'four', label: 'Four-line' }, { id: 'dashed', label: 'Handwriting' }, { id: 'cornell', label: 'Cornell notes' }, { id: 'music', label: 'Music staves' }],
  presets: {
    label: 'Line spacing presets',
    options: [
      { value: 'n', label: 'Narrow ruled (6.4 mm)', set: { gap: 6.4 } }, { value: 'c', label: 'College ruled (7.1 mm)', set: { gap: 7.1 } }, { value: 'w', label: 'Wide ruled (8.7 mm)', set: { gap: 8.7 } }, { value: 'k', label: 'Children’s handwriting (15 mm)', set: { gap: 15 } },
    ],
  },
  groups: [{
    title: 'Lines',
    items: [
      { key: 'gap', label: 'Line spacing (mm)', type: 'number', min: 3, max: 40, step: 0.1, default: 8 }, { key: 'lw', label: 'Line thickness', type: 'range', min: 0.05, max: 0.6, step: 0.05, default: 0.2, unit: ' mm' },
      { key: 'trace', label: 'Letters to trace (Handwriting paper)', type: 'text', width: 'full', placeholder: 'Aa Bb Cc' },
      { key: 'header', label: 'Name and date line', type: 'checkbox', default: false }, { key: 'marginLine', label: 'Red margin line (Ruled)', type: 'checkbox', default: true }, { key: 'holes', label: 'Mark punch holes (Ruled)', type: 'checkbox', default: false },
      page, orient('p'), { key: 'pages', label: 'Pages', type: 'number', min: 1, max: 100, default: 1 },
    ],
  }],
  render: lined,
});

const tools: Record<string, ToolMount> = {
  'calendar-maker': calendarTool,
  'weekly-planner-maker': weeklyTool,
  'daily-planner-maker': dailyTool,
  'habit-tracker-printable': habitTool,
  'to-do-list-printable': todoTool,
  'graph-paper-generator': graphTool,
  'lined-paper-generator': linedTool,
};
export default tools;
