/** Shared helpers for the health tools: validated inputs, unit handling, dates and small charts. */
import type { OptionSpec, OptionValues } from '../../lib/options';
import { clamp, col, fmt, h } from '../../lib/ui';

export const NOTE = 'General information, not medical advice.';
export const KG_PER_LB = 0.45359237;

/** Return v when it is a number inside [min, max], otherwise throw a readable error. */
export function need(v: unknown, label: string, min: number, max: number, unit = ''): number {
  const n = typeof v === 'number' ? v : Number.NaN;
  if (!Number.isFinite(n)) throw new Error(`Enter a number for ${label}.`);
  if (n < min || n > max) throw new Error(`${cap(label)} should be between ${fmt(min)} and ${fmt(max)}${unit ? ' ' + unit : ''}.`);
  return n;
}
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const round = (n: number, d = 0) => Math.round(n * 10 ** d) / 10 ** d;

// ---------------------------------------------------------------------------
// Form fields with metric / imperial switch
// ---------------------------------------------------------------------------
const metric = (v: OptionValues) => v.units !== 'imperial';
const imperial = (v: OptionValues) => v.units === 'imperial';

export const unitsField: OptionSpec = {
  key: 'units',
  label: 'Units',
  type: 'segmented',
  options: [
    { value: 'metric', label: 'Metric' },
    { value: 'imperial', label: 'Imperial' },
  ],
  default: 'metric',
};
export const sexField: OptionSpec = {
  key: 'sex',
  label: 'Sex',
  type: 'segmented',
  options: [
    { value: 'male', label: 'Male' },
    { value: 'female', label: 'Female' },
  ],
  default: 'male',
};
export const ageField = (def = 30, hint?: string): OptionSpec => ({
  key: 'age',
  label: 'Age (years)',
  type: 'number',
  default: def,
  min: 1,
  max: 120,
  hint,
});
export const weightFields = (kg = 70, key = 'weight', label = 'Weight'): OptionSpec[] => [
  { key: key + 'Kg', label: `${label} (kg)`, type: 'number', default: kg, min: 1, max: 400, step: 0.1, showIf: metric },
  { key: key + 'Lb', label: `${label} (lb)`, type: 'number', default: Math.round(kg / KG_PER_LB), min: 2, max: 880, step: 0.1, showIf: imperial },
];
export const heightFields = (cm = 170): OptionSpec[] => {
  const inches = Math.round(cm / 2.54);
  return [
    { key: 'heightCm', label: 'Height (cm)', type: 'number', default: cm, min: 50, max: 250, step: 0.1, showIf: metric },
    { key: 'heightFt', label: 'Height (feet)', type: 'number', default: Math.floor(inches / 12), min: 1, max: 8, showIf: imperial },
    { key: 'heightIn', label: 'Height (extra inches)', type: 'number', default: inches % 12, min: 0, max: 11.9, step: 0.1, showIf: imperial },
  ];
};
/** Body circumference field in cm or inches. */
export const girthFields = (key: string, label: string, cm: number, showIf?: (v: OptionValues) => boolean, hint?: string): OptionSpec[] => [
  { key: key + 'Cm', label: `${label} (cm)`, type: 'number', default: cm, min: 10, max: 300, step: 0.1, hint, showIf: (v) => metric(v) && (!showIf || showIf(v)) },
  { key: key + 'In', label: `${label} (inches)`, type: 'number', default: round(cm / 2.54, 1), min: 4, max: 120, step: 0.1, hint, showIf: (v) => imperial(v) && (!showIf || showIf(v)) },
];

export function readKg(v: OptionValues, key = 'weight', label = 'weight', min = 20, max = 350): number {
  if (metric(v)) return need(v[key + 'Kg'], label, min, max, 'kg');
  return need(v[key + 'Lb'], label, Math.ceil(min / KG_PER_LB), Math.floor(max / KG_PER_LB), 'lb') * KG_PER_LB;
}
export function readCm(v: OptionValues, min = 90, max = 250): number {
  if (metric(v)) return need(v.heightCm, 'height', min, max, 'cm');
  const ft = need(v.heightFt, 'height in feet', 1, 8);
  const inch = Number.isFinite(v.heightIn) ? need(v.heightIn, 'extra inches', 0, 11.99) : 0;
  const cm = (ft * 12 + inch) * 2.54;
  if (cm < min || cm > max) throw new Error(`Height should be between ${feet(min)} and ${feet(max)}.`);
  return cm;
}
export function readGirth(v: OptionValues, key: string, label: string, min = 15, max = 250): number {
  if (metric(v)) return need(v[key + 'Cm'], label, min, max, 'cm');
  return need(v[key + 'In'], label, round(min / 2.54, 1), round(max / 2.54, 1), 'inches') * 2.54;
}
export const isImperial = imperial;
/** Weight formatted in the unit system the visitor selected. */
export const showKg = (kg: number, v: OptionValues, d = 1) => (imperial(v) ? `${fmt(kg / KG_PER_LB, d)} lb` : `${fmt(kg, d)} kg`);
export function feet(cm: number): string {
  const t = Math.round(cm / 2.54);
  return `${Math.floor(t / 12)}′${t % 12}″`;
}
export const kcal = (n: number) => `${fmt(n, 0)} kcal`;

export const ACTIVITY = [
  { value: '1.2', label: 'Sedentary: desk job, little exercise' },
  { value: '1.375', label: 'Light: exercise 1–3 days a week' },
  { value: '1.55', label: 'Moderate: exercise 3–5 days a week' },
  { value: '1.725', label: 'Very active: exercise 6–7 days a week' },
  { value: '1.9', label: 'Extra active: physical job plus training' },
];
export const activityField: OptionSpec = { key: 'activity', label: 'Activity level', type: 'select', options: ACTIVITY, default: '1.375' };

export const mifflin = (kg: number, cm: number, age: number, sex: string) => 10 * kg + 6.25 * cm - 5 * age + (sex === 'female' ? -161 : 5);

// ---------------------------------------------------------------------------
// Dates (calendar days, handled in UTC so daylight saving never shifts them)
// ---------------------------------------------------------------------------
export const DAY = 86_400_000;
export function todayIso(offsetDays = 0): string {
  const d = new Date();
  return iso(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) + offsetDays * DAY);
}
export const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
export function parseDay(s: unknown, label = 'date'): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s ?? ''));
  const t = m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : Number.NaN;
  if (!m || !Number.isFinite(t) || iso(t) !== s) throw new Error(`Choose a valid ${label}.`);
  if (+m[1] < 1900 || +m[1] > 2200) throw new Error(`Check the year of the ${label}.`);
  return t;
}
export const showDay = (t: number, year = true) =>
  new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: year ? 'numeric' : undefined, timeZone: 'UTC' });
export function addMonths(t: number, n: number): number {
  const d = new Date(t);
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() + n;
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return Date.UTC(y, m, Math.min(d.getUTCDate(), last));
}
export const plural = (n: number, w: string) => `${fmt(n)} ${w}${n === 1 ? '' : 's'}`;

// ---------------------------------------------------------------------------
// Small visuals
// ---------------------------------------------------------------------------
export type Tone = 'success' | 'warning' | 'danger' | 'info' | 'accent';
export interface Band {
  label: string;
  /** Upper edge of the band on the scale. */
  to: number;
  tone: Tone;
}
/** First band whose upper edge is above the value (last band otherwise). */
export const bandOf = (v: number, bands: Band[]) => bands.find((b) => v < b.to) ?? bands[bands.length - 1];

/** Horizontal scale with coloured bands and a marker at the value. */
export function gauge(value: number, from: number, bands: Band[], text: string): HTMLElement {
  const end = bands[bands.length - 1].to;
  const pos = clamp(((value - from) / (end - from)) * 100, 0, 100);
  const active = bandOf(value, bands);
  let start = from;
  const segs = bands.map((b) => {
    const w = ((b.to - start) / (end - from)) * 100;
    start = b.to;
    return h('div', {
      title: b.label,
      style: `width:${w}%;background:var(--${b.tone});opacity:${b === active ? 1 : 0.32};border-right:2px solid var(--surface)`,
    });
  });
  return h(
    'div',
    { style: 'padding:6px 0 2px', role: 'img', 'aria-label': `${text}: ${active.label}` },
    h(
      'div',
      { style: 'position:relative;padding-top:16px' },
      h('div', {
        style: `position:absolute;top:0;left:clamp(6px,${pos}%,calc(100% - 6px));transform:translateX(-50%);width:0;height:0;border:7px solid transparent;border-top:10px solid var(--text)`,
      }),
      h('div', { style: 'display:flex;height:14px;border-radius:7px;overflow:hidden' }, segs),
    ),
    h(
      'div',
      { style: 'display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:8px;font-size:.78rem;color:var(--text-2)' },
      bands.map((b) =>
        h(
          'span',
          { style: `display:inline-flex;align-items:center;gap:6px;${b === active ? 'font-weight:700;color:var(--text)' : ''}` },
          h('span', { style: `width:9px;height:9px;border-radius:3px;background:var(--${b.tone})` }),
          b.label,
        ),
      ),
    ),
  );
}

/** Simple labelled horizontal bars. */
export function bars(items: { label: string; value: number; text: string; tone?: Tone }[], max?: number): HTMLElement {
  const top = max ?? Math.max(...items.map((i) => i.value), 1e-9);
  return h(
    'div',
    { style: 'display:grid;grid-template-columns:auto 1fr auto;gap:7px 10px;align-items:center;font-size:.84rem' },
    items.flatMap((i) => [
      h('span', { style: 'color:var(--text-2)' }, i.label),
      h(
        'div',
        { style: 'height:12px;border-radius:6px;background:var(--surface-3);overflow:hidden' },
        h('div', { style: `height:100%;border-radius:6px;width:${clamp((i.value / top) * 100, 0, 100)}%;background:var(--${i.tone ?? 'accent'})` }),
      ),
      h('span', { style: 'font-variant-numeric:tabular-nums;font-weight:600;text-align:right' }, i.text),
    ]),
  );
}
export const stackEls = (...els: (HTMLElement | null | undefined | false)[]) => col(...els);
