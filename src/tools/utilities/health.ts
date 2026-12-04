/** Health & fitness calculators: BMI, calories (TDEE), sleep cycles, pregnancy due date, running pace. */
import { calcTool, type CalcResult } from '../../lib/factories';
import { fmt } from '../../lib/ui';
import { isNum, dataTable, gauge, col, donutChart, parseISODate, todayISO, longDate, isoDate } from './_kit';
import { daysBetween } from './_time';

const bad = (msg: string): CalcResult => ({ error: msg });
const unitsField = { key: 'units', label: 'Units', type: 'segmented' as const, options: [{ value: 'metric', label: 'Metric (cm, kg)' }, { value: 'imperial', label: 'US (ft, in, lb)' }], default: 'metric' };
function heightM(v: any): number {
  return v.units === 'metric' ? v.cm / 100 : ((v.ft || 0) * 12 + (v.inch || 0)) * 0.0254;
}
const weightKg = (v: any) => (v.units === 'metric' ? v.kg : v.lb * 0.45359237);
const bodyFields = [
  unitsField,
  { key: 'cm', label: 'Height (cm)', type: 'number' as const, default: 175, min: 0, showIf: (v: any) => v.units === 'metric' },
  { key: 'kg', label: 'Weight (kg)', type: 'number' as const, default: 72, min: 0, showIf: (v: any) => v.units === 'metric' },
  { key: 'ft', label: 'Height (feet)', type: 'number' as const, default: 5, min: 0, width: 'sm' as const, showIf: (v: any) => v.units === 'imperial' },
  { key: 'inch', label: 'Height (inches)', type: 'number' as const, default: 9, min: 0, width: 'sm' as const, showIf: (v: any) => v.units === 'imperial' },
  { key: 'lb', label: 'Weight (lb)', type: 'number' as const, default: 160, min: 0, showIf: (v: any) => v.units === 'imperial' },
];
const wFmt = (kg: number, units: string) => (units === 'metric' ? `${fmt(kg, 1)} kg` : `${fmt(kg / 0.45359237, 1)} lb`);

// ---------------------------------------------------------------------------
const bmi = calcTool({
  fields: [...bodyFields, { key: 'asian', label: 'Use Asian / South Asian cut-offs (23 and 27.5)', type: 'checkbox', default: false }],
  compute: (v) => {
    const m = heightM(v);
    const kg = weightKg(v);
    if (!(m > 0.5 && m < 2.8)) return bad('Enter a realistic height.');
    if (!(kg > 10 && kg < 500)) return bad('Enter a realistic weight.');
    const b = kg / (m * m);
    const [normalTop, overTop] = v.asian ? [23, 27.5] : [25, 30];
    const cat =
      b < 16 ? 'Severely underweight' : b < 18.5 ? 'Underweight' : b < normalTop ? 'Healthy weight' : b < overTop ? 'Overweight' : b < 35 ? 'Obese (class I)' : b < 40 ? 'Obese (class II)' : 'Obese (class III)';
    const lo = 18.5 * m * m;
    const hi = (normalTop - 0.1) * m * m;
    const diff = kg < lo ? lo - kg : kg > hi ? kg - hi : 0;
    return {
      results: [
        { label: 'Your BMI', value: fmt(b, 1), big: true, hint: cat },
        { label: 'Healthy weight for your height', value: `${wFmt(lo, v.units)} – ${wFmt(hi, v.units)}` },
        { label: diff ? (kg < lo ? 'To reach a healthy BMI, gain' : 'To reach a healthy BMI, lose') : 'Weight status', value: diff ? wFmt(diff, v.units) : 'In the healthy range' },
        { label: 'BMI Prime', value: fmt(b / (normalTop - 0.1 + 0.1), 2), hint: 'BMI ÷ upper healthy limit' },
        { label: 'Ponderal index', value: `${fmt(kg / (m * m * m), 1)} kg/m³` },
      ],
      element: gauge(
        Math.min(45, Math.max(12, b)),
        [
          { to: 18.5, label: 'Under', color: '#60a5fa' },
          { to: normalTop, label: 'Healthy', color: '#22c55e' },
          { to: overTop, label: 'Over', color: '#f59e0b' },
          { to: 45, label: 'Obese', color: '#ef4444' },
        ],
        12,
        45,
      ),
      note: `BMI = weight (kg) ÷ height (m)². It is a screening measure for adults and does not account for muscle mass, age, sex or ethnicity; it is not a diagnosis. ${v.asian ? 'Asian cut-offs follow WHO expert consultation guidance.' : ''}`,
    };
  },
});

// ---------------------------------------------------------------------------
const ACTIVITY = [
  { value: '1.2', label: 'Sedentary (little or no exercise)' },
  { value: '1.375', label: 'Light (exercise 1–3 days/week)' },
  { value: '1.55', label: 'Moderate (exercise 3–5 days/week)' },
  { value: '1.725', label: 'Very active (6–7 days/week)' },
  { value: '1.9', label: 'Extra active (physical job or 2×/day)' },
];
const calories = calcTool({
  fields: [
    { key: 'sex', label: 'Sex', type: 'segmented', options: [{ value: 'm', label: 'Male' }, { value: 'f', label: 'Female' }], default: 'm' },
    { key: 'age', label: 'Age (years)', type: 'number', default: 30, min: 15, max: 100 },
    ...bodyFields,
    { key: 'activity', label: 'Activity level', type: 'select', options: ACTIVITY, default: '1.55' },
    { key: 'fat', label: 'Body fat % (optional, uses Katch-McArdle)', type: 'number', min: 3, max: 70 },
  ],
  compute: (v) => {
    const m = heightM(v);
    const kg = weightKg(v);
    if (!(v.age >= 15 && v.age <= 100)) return bad('This calculator is for ages 15 to 100.');
    if (!(m > 0.5 && m < 2.8) || !(kg > 20 && kg < 400)) return bad('Enter a realistic height and weight.');
    const cm = m * 100;
    const mifflin = 10 * kg + 6.25 * cm - 5 * v.age + (v.sex === 'm' ? 5 : -161);
    const useKatch = isNum(v.fat) && v.fat > 0;
    const katch = useKatch ? 370 + 21.6 * kg * (1 - v.fat / 100) : NaN;
    const bmr = useKatch ? katch : mifflin;
    const tdee = bmr * Number(v.activity);
    const minCal = v.sex === 'm' ? 1500 : 1200;
    const goals: [string, number, string][] = [
      ['Maintain weight', 0, '—'],
      ['Mild weight loss', -250, '≈0.25 kg (0.5 lb) per week'],
      ['Weight loss', -500, '≈0.5 kg (1 lb) per week'],
      ['Extreme weight loss', -1000, '≈1 kg (2 lb) per week'],
      ['Mild weight gain', 250, '≈0.25 kg (0.5 lb) per week'],
      ['Weight gain', 500, '≈0.5 kg (1 lb) per week'],
    ];
    const P = (tdee * 0.3) / 4;
    const C = (tdee * 0.4) / 4;
    const F = (tdee * 0.3) / 9;
    return {
      results: [
        { label: 'Maintenance calories (TDEE)', value: `${fmt(tdee, 0)} kcal/day`, big: true },
        { label: 'BMR (at rest)', value: `${fmt(bmr, 0)} kcal/day`, hint: useKatch ? 'Katch-McArdle' : 'Mifflin-St Jeor' },
        ...(useKatch ? [{ label: 'Mifflin-St Jeor BMR', value: `${fmt(mifflin, 0)} kcal` }] : []),
        { label: 'Weekly maintenance', value: `${fmt(tdee * 7, 0)} kcal` },
      ],
      element: col(
        dataTable(
          ['Goal', 'Calories per day', 'Expected change'],
          goals.map(([g, d, r]) => [g, `${fmt(Math.max(tdee + d, 0), 0)} kcal${tdee + d < minCal ? ' ⚠ below safe minimum' : ''}`, r]),
          { title: 'Daily targets' },
        ),
        donutChart(
          [
            { label: `Protein ${fmt(P, 0)} g`, value: P * 4 },
            { label: `Carbs ${fmt(C, 0)} g`, value: C * 4 },
            { label: `Fat ${fmt(F, 0)} g`, value: F * 9 },
          ],
          { center: `${fmt(tdee, 0)}`, centerLabel: 'kcal · 30/40/30', format: (x) => `${fmt(x, 0)} kcal` },
        ),
      ),
      note: `Mifflin-St Jeor: BMR = 10 × weight(kg) + 6.25 × height(cm) − 5 × age ${v.sex === 'm' ? '+ 5' : '− 161'}. TDEE = BMR × activity factor (${v.activity}). Estimates only; talk to a professional before big diet changes.`,
    };
  },
});

// ---------------------------------------------------------------------------
const toMin = (t: string) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(t ?? '');
  return m ? +m[1] * 60 + +m[2] : NaN;
};
const clock = (min: number) => {
  const x = ((Math.round(min) % 1440) + 1440) % 1440;
  const hh = Math.floor(x / 60);
  const mm = x % 60;
  return `${((hh + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'AM' : 'PM'}  (${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')})`;
};
const sleep = calcTool({
  fields: [
    { key: 'mode', label: 'I want to', type: 'segmented', options: [{ value: 'wake', label: 'Wake up at…' }, { value: 'bed', label: 'Go to bed at…' }], default: 'wake' },
    { key: 'wake', label: 'Wake-up time', type: 'time', default: '07:00', showIf: (v) => v.mode === 'wake' },
    { key: 'bed', label: 'Bedtime (leave empty for now)', type: 'time', default: '', showIf: (v) => v.mode === 'bed' },
    { key: 'fall', label: 'Minutes to fall asleep', type: 'number', default: 15, min: 0, max: 120 },
    { key: 'cycle', label: 'Sleep cycle length (minutes)', type: 'number', default: 90, min: 60, max: 120 },
  ],
  compute: (v) => {
    const fall = isNum(v.fall) ? v.fall : 15;
    const cyc = isNum(v.cycle) && v.cycle >= 60 ? v.cycle : 90;
    const cycles = [6, 5, 4, 3];
    if (v.mode === 'wake') {
      const w = toMin(v.wake);
      if (!isNum(w)) return bad('Choose a wake-up time.');
      const rows = cycles.map((c) => [clock(w - c * cyc - fall), `${c} cycles`, `${fmt((c * cyc) / 60, 1)} h of sleep`, c >= 5 ? 'Recommended' : c === 4 ? 'OK' : 'Short']);
      return {
        results: [{ label: 'Go to bed at', value: clock(w - 6 * cyc - fall).split('  ')[0], big: true, hint: `or ${clock(w - 5 * cyc - fall).split('  ')[0]} for 5 cycles` }],
        element: dataTable(['Bedtime', 'Cycles', 'Sleep', ''], rows, { title: 'Bedtimes for waking at ' + clock(w).split('  ')[0] }),
        note: `Includes ${fall} minutes to fall asleep. Waking at the end of a ${cyc}-minute cycle helps you feel less groggy. Most adults need 7–9 hours.`,
      };
    }
    const now = new Date();
    const b = v.bed ? toMin(v.bed) : now.getHours() * 60 + now.getMinutes();
    const rows = [...cycles].reverse().map((c) => [clock(b + fall + c * cyc), `${c} cycles`, `${fmt((c * cyc) / 60, 1)} h of sleep`, c >= 5 ? 'Recommended' : c === 4 ? 'OK' : 'Short']);
    return {
      results: [{ label: 'Wake up at', value: clock(b + fall + 6 * cyc).split('  ')[0], big: true, hint: `or ${clock(b + fall + 5 * cyc).split('  ')[0]} for 5 cycles` }],
      element: dataTable(['Wake-up time', 'Cycles', 'Sleep', ''], rows, { title: `Wake-up times if you go to bed at ${clock(b).split('  ')[0]}` }),
      note: `Includes ${fall} minutes to fall asleep.`,
    };
  },
});

// ---------------------------------------------------------------------------
const addDaysISO = (d: Date, n: number) => {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
};
const pregnancy = calcTool({
  fields: [
    {
      key: 'method',
      label: 'Calculate from',
      type: 'select',
      options: [
        { value: 'lmp', label: 'First day of last period (LMP)' },
        { value: 'conception', label: 'Conception date' },
        { value: 'ivf3', label: 'IVF transfer (day-3 embryo)' },
        { value: 'ivf5', label: 'IVF transfer (day-5 blastocyst)' },
      ],
      default: 'lmp',
    },
    { key: 'date', label: 'Date', type: 'date', default: todayISO(-70) },
    { key: 'cycle', label: 'Average cycle length (days)', type: 'number', default: 28, min: 20, max: 45, showIf: (v) => v.method === 'lmp' },
  ],
  compute: (v) => {
    const d = parseISODate(v.date);
    if (!d) return bad('Choose a date.');
    const cyc = isNum(v.cycle) ? Math.round(v.cycle) : 28;
    const offset = v.method === 'lmp' ? 280 + (cyc - 28) : v.method === 'conception' ? 266 : v.method === 'ivf3' ? 263 : 261;
    const due = addDaysISO(d, offset);
    const lmpEq = addDaysISO(due, -280);
    const today = parseISODate(todayISO())!;
    const ga = daysBetween(lmpEq, today);
    if (ga < 0) return bad('That date is in the future.');
    const weeks = Math.floor(ga / 7);
    const days = ga % 7;
    const tri = ga < 98 ? 'First trimester' : ga < 196 ? 'Second trimester' : 'Third trimester';
    const conception = addDaysISO(lmpEq, 14);
    const ms: [string, number][] = [
      ['Missed period / positive test (approx.)', 28],
      ['Heartbeat often seen on ultrasound', 42],
      ['End of first trimester', 13 * 7 + 6],
      ['Anatomy scan window opens', 18 * 7],
      ['Anatomy scan window closes', 22 * 7],
      ['Viability milestone', 24 * 7],
      ['Third trimester begins', 28 * 7],
      ['Full term (early term)', 37 * 7],
      ['Due date (40 weeks)', 280],
      ['Post-term (42 weeks)', 294],
    ];
    return {
      results: [
        { label: 'Estimated due date', value: longDate(due), big: true },
        ...(ga <= 300 ? [{ label: 'Currently', value: `${weeks} weeks ${days} days`, hint: tri }] : [{ label: 'Note', value: 'More than 42 weeks have passed since this date' }]),
        { label: 'Days to go', value: ga <= 280 ? fmt(280 - ga) : '0' },
        { label: 'Estimated conception', value: longDate(conception) },
      ],
      element: dataTable(
        ['Milestone', 'Week', 'Date', ''],
        ms.map(([label, day]) => [label, `${Math.floor(day / 7)}w ${day % 7}d`, isoDate(addDaysISO(lmpEq, day)), day <= ga ? 'passed' : `in ${daysBetween(today, addDaysISO(lmpEq, day))} days`]),
        { title: 'Milestones', highlight: (r) => r[3] !== 'passed' && ms.findIndex((m) => m[0] === r[0]) === ms.findIndex((m) => m[1] > ga) },
      ),
      note: 'This is general information, not medical advice. Only about 4% of babies arrive on their due date; your doctor or midwife may adjust it after an ultrasound. Naegele’s rule: LMP + 280 days, adjusted for cycle length.',
    };
  },
});

// ---------------------------------------------------------------------------
function parseClock(s: string): number {
  const t = String(s ?? '').trim();
  if (!t) return NaN;
  const p = t.split(':').map(Number);
  if (p.some((x) => !Number.isFinite(x))) return NaN;
  if (p.length === 3) return p[0] * 3600 + p[1] * 60 + p[2];
  if (p.length === 2) return p[0] * 60 + p[1];
  return p[0] * 60;
}
function fmtClock(sec: number): string {
  const s = Math.round(sec);
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return hh ? `${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${mm}:${String(ss).padStart(2, '0')}`;
}
const RACES: [string, number][] = [
  ['1 mile', 1.609344],
  ['5K', 5],
  ['10K', 10],
  ['15K', 15],
  ['Half marathon', 21.0975],
  ['Marathon', 42.195],
];
const pace = calcTool({
  fields: [
    { key: 'mode', label: 'Calculate', type: 'segmented', options: [{ value: 'pace', label: 'Pace' }, { value: 'time', label: 'Finish time' }, { value: 'dist', label: 'Distance' }], default: 'pace' },
    { key: 'race', label: 'Distance', type: 'select', options: [...RACES.map(([n, k]) => ({ value: String(k), label: n })), { value: 'custom', label: 'Custom distance' }], default: '10', showIf: (v) => v.mode !== 'dist' },
    { key: 'dist', label: 'Custom distance', type: 'number', default: 8, min: 0, showIf: (v) => v.mode !== 'dist' && v.race === 'custom' },
    { key: 'unit', label: 'Distance unit', type: 'segmented', options: [{ value: 'km', label: 'km' }, { value: 'mi', label: 'miles' }], default: 'km' },
    { key: 'time', label: 'Time (h:mm:ss)', type: 'text', default: '52:30', mono: true, showIf: (v) => v.mode !== 'time' },
    { key: 'pace', label: 'Pace (min:sec per unit)', type: 'text', default: '5:15', mono: true, showIf: (v) => v.mode !== 'pace' },
  ],
  compute: (v) => {
    const per = v.unit === 'km' ? 1 : 1.609344;
    const raceKm = v.race === 'custom' ? v.dist * per : Number(v.race);
    let km: number;
    let sec: number;
    if (v.mode === 'pace') {
      km = raceKm;
      sec = parseClock(v.time);
      if (!(km > 0) || !(sec > 0)) return bad('Enter the distance and your time, e.g. 52:30 or 1:45:00.');
    } else if (v.mode === 'time') {
      km = raceKm;
      const p = parseClock(v.pace);
      if (!(km > 0) || !(p > 0)) return bad('Enter the distance and pace, e.g. 5:15.');
      sec = (p * km) / per;
    } else {
      sec = parseClock(v.time);
      const p = parseClock(v.pace);
      if (!(sec > 0) || !(p > 0)) return bad('Enter your time and pace.');
      km = (sec / p) * per;
    }
    const secPerKm = sec / km;
    const kmh = km / (sec / 3600);
    const unitKm = per;
    const splits: (string | number)[][] = [];
    const nSplits = Math.ceil(km / unitKm - 1e-9);
    for (let i = 1; i <= Math.min(nSplits, 200); i++) {
      const d = Math.min(i * unitKm, km);
      splits.push([`${fmt(d / unitKm, 2)} ${v.unit}`, fmtClock(secPerKm * d)]);
    }
    return {
      results: [
        v.mode === 'pace'
          ? { label: `Pace per ${v.unit}`, value: `${fmtClock(secPerKm * unitKm)} /${v.unit}`, big: true }
          : v.mode === 'time'
            ? { label: 'Finish time', value: fmtClock(sec), big: true }
            : { label: 'Distance', value: `${fmt(km / unitKm, 2)} ${v.unit}`, big: true },
        { label: 'Pace per km', value: `${fmtClock(secPerKm)} /km` },
        { label: 'Pace per mile', value: `${fmtClock(secPerKm * 1.609344)} /mi` },
        { label: 'Speed', value: `${fmt(kmh, 2)} km/h · ${fmt(kmh / 1.609344, 2)} mph` },
        { label: 'Finish time', value: fmtClock(sec) },
      ],
      element: col(
        dataTable(
          ['Race', 'Predicted time', 'Pace'],
          RACES.map(([n, d]) => {
            const t = sec * Math.pow(d / km, 1.06);
            return [n, fmtClock(t), `${fmtClock((t / d) * unitKm)} /${v.unit}`];
          }),
          { title: 'Race predictions (Riegel formula)' },
        ),
        dataTable([`Split`, 'Elapsed time'], splits, { title: `Even-pace splits per ${v.unit}`, csvName: 'splits.csv' }),
      ),
      note: 'Predictions use Riegel’s formula T₂ = T₁ × (D₂ ÷ D₁)^1.06 and assume equal training for the distance.',
    };
  },
});

export default {
  'bmi-calculator': bmi,
  'calorie-calculator': calories,
  'sleep-calculator': sleep,
  'pregnancy-due-date': pregnancy,
  'pace-calculator': pace,
};
