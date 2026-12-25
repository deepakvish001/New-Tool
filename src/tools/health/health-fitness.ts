import { calcTool } from '../../lib/factories';
import type { OptionSpec, OptionValues } from '../../lib/options';
import { fmt } from '../../lib/ui';
import type { ToolMount } from '../types';
import { NOTE, ageField, bars, heightFields, isImperial, kcal, need, readCm, readKg, round, sexField, unitsField, weightFields, KG_PER_LB } from './_health-core';

const KM_PER_MI = 1.609344;
const metric = (v: OptionValues) => !isImperial(v);
/** Gross energy: MET × 3.5 × kg ÷ 200 per minute. */
const metKcal = (met: number, kg: number, min: number) => ((met * 3.5 * kg) / 200) * min;
/** Energy from oxygen use (ml/kg/min), 5 kcal per litre of oxygen. */
const vo2Kcal = (vo2: number, kg: number, min: number) => ((vo2 * kg) / 1000) * 5 * min;
const dist = (km: number, v: OptionValues, d = 2) => (isImperial(v) ? `${fmt(km / KM_PER_MI, d)} mi` : `${fmt(km, d)} km`);
const minutesField = (def: number): OptionSpec => ({ key: 'min', label: 'Duration (minutes)', type: 'number', default: def, min: 1, max: 1440 });
const speedText = (kmh: number, v: OptionValues) => (isImperial(v) ? `${fmt(kmh / KM_PER_MI, 1)} mph` : `${fmt(kmh, 1)} km/h`);
const hm = (min: number) => {
  const m = Math.round(min);
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
};
const paceText = (minPerKm: number, v: OptionValues) => {
  const s = Math.round(minPerKm * (isImperial(v) ? KM_PER_MI : 1) * 60);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} /${isImperial(v) ? 'mi' : 'km'}`;
};

// MET values: 2011 Compendium of Physical Activities (Ainsworth et al.).
const MET: [group: string, name: string, met: number][] = [
  ['Walking', 'Walking, slow (4 km/h)', 3], ['Walking', 'Walking, moderate (4.5–5 km/h)', 3.5], ['Walking', 'Walking, brisk (5.6 km/h)', 4.3], ['Walking', 'Walking, very brisk (6.4 km/h)', 5], ['Walking', 'Hiking, cross-country', 6], ['Walking', 'Climbing stairs, slow', 4], ['Walking', 'Climbing stairs, fast', 8.8],
  ['Running', 'Jogging, general', 7], ['Running', 'Running 8 km/h', 8.3], ['Running', 'Running 9.7 km/h', 9.8], ['Running', 'Running 11.3 km/h', 11], ['Running', 'Running 12.9 km/h', 11.8],
  ['Cycling', 'Cycling, leisure (under 16 km/h)', 4], ['Cycling', 'Cycling 16–19 km/h', 6.8], ['Cycling', 'Cycling 19–22 km/h', 8], ['Cycling', 'Cycling 22–25 km/h', 10], ['Cycling', 'Exercise bike, general', 7],
  ['Gym', 'Weight training, moderate', 3.5], ['Gym', 'Weight training, vigorous', 6], ['Gym', 'Bodyweight exercise, moderate', 3.8], ['Gym', 'Bodyweight exercise, vigorous', 8], ['Gym', 'Circuit training', 4.3], ['Gym', 'Elliptical trainer', 5], ['Gym', 'Rowing machine, moderate', 4.8], ['Gym', 'Skipping rope, slow', 8.8], ['Gym', 'Skipping rope, moderate', 11.8], ['Gym', 'Aerobics, general', 7.3],
  ['Yoga and stretching', 'Yoga, hatha', 2.5], ['Yoga and stretching', 'Surya namaskar', 3.3], ['Yoga and stretching', 'Power yoga', 4], ['Yoga and stretching', 'Pilates', 3], ['Yoga and stretching', 'Stretching, mild', 2.3],
  ['Swimming', 'Swimming, leisure', 6], ['Swimming', 'Swimming laps, slow to moderate', 5.8], ['Swimming', 'Swimming laps, fast', 9.8],
  ['Sports', 'Badminton, social', 5.5], ['Sports', 'Badminton, competitive', 7], ['Sports', 'Cricket, batting or bowling', 4.8], ['Sports', 'Football, casual', 7], ['Sports', 'Football, competitive', 10], ['Sports', 'Basketball, general', 6.5], ['Sports', 'Tennis, general', 7.3], ['Sports', 'Table tennis', 4], ['Sports', 'Volleyball, competitive', 6], ['Sports', 'Field hockey', 7.8], ['Sports', 'Squash, general', 7.3], ['Sports', 'Martial arts, moderate pace', 10.3], ['Sports', 'Boxing, punching bag', 5.5],
  ['Everyday', 'Dancing, general', 7.8], ['Everyday', 'Gardening, general', 3.8], ['Everyday', 'Sweeping floors', 3.3], ['Everyday', 'Mopping floors', 3.5], ['Everyday', 'Playing with children, moderate', 3.5], ['Everyday', 'Desk work, sitting', 1.5],
];

const STEP_FIELDS: OptionSpec[] = [
  { key: 'how', label: 'Step length', type: 'segmented', options: [{ value: 'height', label: 'From height' }, { value: 'own', label: 'I measured it' }], default: 'height' },
  sexField,
  ...heightFields(170).map((f) => ({ ...f, showIf: (v: OptionValues) => v.how !== 'own' && f.showIf!(v) })),
  { key: 'stepCm', label: 'Step length (cm)', type: 'number', default: 70, min: 20, max: 200, step: 0.1, showIf: (v) => v.how === 'own' && metric(v), hint: 'Walk 10 steps, measure, divide by 10.' },
  { key: 'stepIn', label: 'Step length (inches)', type: 'number', default: 27.5, min: 8, max: 80, step: 0.1, showIf: (v) => v.how === 'own' && isImperial(v) },
];
STEP_FIELDS[1] = { ...sexField, showIf: (v) => v.how !== 'own' };
function stepMetres(v: OptionValues): number {
  if (v.how === 'own') return isImperial(v) ? (need(v.stepIn, 'step length', 8, 80, 'inches') * 2.54) / 100 : need(v.stepCm, 'step length', 20, 200, 'cm') / 100;
  return (readCm(v) * (v.sex === 'female' ? 0.413 : 0.415)) / 100;
}
const stepText = (m: number, v: OptionValues) => (isImperial(v) ? `${fmt((m * 100) / 2.54, 1)} in` : `${fmt(m * 100, 1)} cm`);

const PACES = [
  { value: '4|3', label: 'Slow (4 km/h, 2.5 mph)' },
  { value: '4.8|3.5', label: 'Normal (4.8 km/h, 3 mph)' },
  { value: '5.6|4.3', label: 'Brisk (5.6 km/h, 3.5 mph)' },
  { value: '6.4|5', label: 'Very brisk (6.4 km/h, 4 mph)' },
];

const ZONES: [name: string, lo: number, hi: number, use: string, tone: 'info' | 'success' | 'accent' | 'warning' | 'danger'][] = [
  ['Zone 1', 0.5, 0.6, 'Very light: warm-up and recovery', 'info'],
  ['Zone 2', 0.6, 0.7, 'Light: easy endurance, you can talk', 'success'],
  ['Zone 3', 0.7, 0.8, 'Moderate: aerobic fitness', 'accent'],
  ['Zone 4', 0.8, 0.9, 'Hard: threshold work', 'warning'],
  ['Zone 5', 0.9, 1, 'Maximum: short intervals', 'danger'],
];
const MAX_FORMULAS = [
  { value: 'tanaka', label: 'Tanaka: 208 − 0.7 × age' },
  { value: 'fox', label: 'Fox: 220 − age' },
  { value: 'gulati', label: 'Gulati (women): 206 − 0.88 × age' },
  { value: 'nes', label: 'Nes: 211 − 0.64 × age' },
  { value: 'own', label: 'I know my maximum' },
];
const maxHr = (id: string, age: number) => (id === 'fox' ? 220 - age : id === 'gulati' ? 206 - 0.88 * age : id === 'nes' ? 211 - 0.64 * age : 208 - 0.7 * age);
const hrFields = (): OptionSpec[] => [
  { key: 'formula', label: 'Maximum heart rate', type: 'select', options: MAX_FORMULAS, default: 'tanaka' },
  { ...ageField(30), showIf: (v) => v.formula !== 'own' },
  { key: 'max', label: 'My maximum (bpm)', type: 'number', default: 187, min: 100, max: 230, showIf: (v) => v.formula === 'own' },
  { key: 'rest', label: 'Resting heart rate (bpm, optional)', type: 'number', default: 65, min: 30, max: 120, hint: 'With a resting rate the Karvonen (heart rate reserve) method is used. Leave empty for a simple % of maximum.' },
];
function readHr(v: OptionValues) {
  const max = v.formula === 'own' ? need(v.max, 'maximum heart rate', 100, 230, 'bpm') : maxHr(v.formula, need(v.age, 'age', 10, 100));
  const rest = Number.isFinite(v.rest) ? need(v.rest, 'resting heart rate', 30, 120, 'bpm') : null;
  if (rest !== null && rest >= max - 20) throw new Error('The resting heart rate is too close to the maximum. Please check both values.');
  return { max, rest, at: (f: number) => Math.round(rest === null ? max * f : rest + (max - rest) * f) };
}

// 95th, 80th, 60th and 40th percentile VO2 max by age decade (The Cooper Institute norms).
const VO2: Record<'male' | 'female', number[][]> = {
  male: [[55.4, 51.1, 45.4, 41.7], [54, 48.3, 44, 40.5], [52.5, 46.4, 42.4, 38.5], [48.9, 43.4, 39.2, 35.6], [45.7, 39.5, 35.5, 32.3], [42.1, 36.7, 32.3, 29.4]],
  female: [[49.6, 43.9, 39.5, 36.1], [47.4, 42.4, 37.8, 34.4], [45.3, 39.7, 36.3, 33], [41.1, 36.7, 33, 30.1], [37.8, 33, 30, 27.5], [36.7, 30.9, 28.1, 25.9]],
};
const is = (m: string) => (v: OptionValues) => v.method === m;

const tools: Record<string, ToolMount> = {
  'calories-burned-calculator': calcTool({
    fields: [
      unitsField,
      { key: 'act', label: 'Activity', type: 'select', options: MET.map(([group, name], i) => ({ value: String(i), label: name, group })), default: '2' },
      ...weightFields(70), minutesField(30),
    ],
    compute: (v) => {
      const kg = readKg(v), min = need(v.min, 'duration', 1, 1440, 'minutes');
      const [, name, met] = MET[Number(v.act)] ?? MET[2];
      const total = metKcal(met, kg, min);
      return {
        results: [
          { label: name, value: kcal(total), big: true, hint: `${met} MET for ${hm(min)}` },
          { label: 'Extra over resting', value: kcal(metKcal(met - 1, kg, min)), hint: 'What the activity itself adds' },
          { label: 'Per hour', value: kcal(metKcal(met, kg, 60)) },
        ],
        table: { title: `All activities for ${hm(min)}`, headers: ['Activity', 'MET', 'kcal'], rows: MET.map(([, n, m]) => [n, m, Math.round(metKcal(m, kg, min))]), csvName: 'calories-burned.csv' },
        note: `kcal = MET × 3.5 × kg ÷ 200 × minutes. MET values: 2011 Compendium of Physical Activities (Ainsworth et al.). Real use varies with fitness, terrain and effort, often by 20% or more. ${NOTE}`,
      };
    },
  }),

  'steps-to-km': calcTool({
    fields: [
      unitsField,
      { key: 'dir', label: 'Convert', type: 'segmented', options: [{ value: 'steps', label: 'Steps to distance' }, { value: 'dist', label: 'Distance to steps' }], default: 'steps' },
      { key: 'steps', label: 'Steps', type: 'number', default: 10000, min: 1, max: 1000000, showIf: (v) => v.dir !== 'dist' },
      { key: 'km', label: 'Distance (km)', type: 'number', default: 5, min: 0.01, max: 1000, step: 0.1, showIf: (v) => v.dir === 'dist' && metric(v) },
      { key: 'mi', label: 'Distance (miles)', type: 'number', default: 3, min: 0.01, max: 620, step: 0.1, showIf: (v) => v.dir === 'dist' && isImperial(v) },
      ...STEP_FIELDS,
    ],
    compute: (v) => {
      const m = stepMetres(v);
      const back = v.dir === 'dist';
      const steps = back
        ? ((isImperial(v) ? need(v.mi, 'distance', 0.01, 620, 'miles') * KM_PER_MI : need(v.km, 'distance', 0.01, 1000, 'km')) * 1000) / m
        : need(v.steps, 'steps', 1, 1000000);
      const km = (steps * m) / 1000;
      return {
        results: [
          back
            ? { label: 'Steps needed', value: fmt(steps, 0), big: true, hint: dist(km, v) }
            : { label: 'Distance walked', value: dist(km, v), big: true, hint: isImperial(v) ? `${fmt(km, 2)} km` : `${fmt(km / KM_PER_MI, 2)} miles` },
          { label: 'Step length used', value: stepText(m, v) },
          { label: isImperial(v) ? 'Steps per mile' : 'Steps per km', value: fmt((isImperial(v) ? KM_PER_MI : 1) * (1000 / m), 0) },
        ],
        table: { title: 'Quick reference', headers: ['Steps', 'Km', 'Miles'], rows: [1000, 2000, 3000, 5000, 7500, 8000, 10000, 12000, 15000, 20000].map((s) => [fmt(s), round((s * m) / 1000, 2), round((s * m) / 1000 / KM_PER_MI, 2)]), csvName: 'steps-to-distance.csv' },
        note: `Step length is estimated as height × 0.415 for men and × 0.413 for women, a common pedometer rule for walking. Running steps are longer, so measure your own step for a better answer. ${NOTE}`,
      };
    },
  }),

  'steps-to-calories': calcTool({
    fields: [unitsField, { key: 'steps', label: 'Steps', type: 'number', default: 10000, min: 1, max: 200000 }, ...weightFields(70), { key: 'pace', label: 'Walking pace', type: 'select', options: PACES, default: '4.8|3.5' }, ...STEP_FIELDS],
    compute: (v) => {
      const kg = readKg(v), steps = need(v.steps, 'steps', 1, 200000), m = stepMetres(v);
      const [kmh, met] = String(v.pace).split('|').map(Number);
      const calc = (s: number) => {
        const km = (s * m) / 1000;
        const min = (km / kmh) * 60;
        return { km, min, total: metKcal(met, kg, min), net: metKcal(met - 1, kg, min) };
      };
      const r = calc(steps);
      return {
        results: [
          { label: 'Calories burned', value: kcal(r.total), big: true, hint: `${kcal(r.net)} more than sitting still` },
          { label: 'Distance', value: dist(r.km, v) },
          { label: 'Walking time', value: hm(r.min) },
          { label: 'Per 1,000 steps', value: kcal((r.total / steps) * 1000) },
        ],
        table: { title: 'Other step counts', headers: ['Steps', 'Distance', 'Time', 'kcal'], rows: [1000, 3000, 5000, 7500, 10000, 12500, 15000, 20000].map((s) => { const x = calc(s); return [fmt(s), dist(x.km, v), hm(x.min), Math.round(x.total)]; }), csvName: 'steps-to-calories.csv' },
        note: `Steps are turned into distance with your step length, distance into time with the pace, and time into energy with the ${met} MET value from the 2011 Compendium of Physical Activities. ${NOTE}`,
      };
    },
  }),

  'walking-calories': calcTool({
    fields: [
      unitsField, ...weightFields(70), minutesField(45),
      { key: 'kmh', label: 'Speed (km/h)', type: 'range', default: 5, min: 2.5, max: 7.5, step: 0.1, unit: ' km/h', showIf: metric },
      { key: 'mph', label: 'Speed (mph)', type: 'range', default: 3, min: 1.5, max: 4.6, step: 0.1, unit: ' mph', showIf: isImperial },
      { key: 'grade', label: 'Uphill incline', type: 'range', default: 0, min: 0, max: 20, step: 0.5, unit: '%' },
    ],
    compute: (v) => {
      const kg = readKg(v), min = need(v.min, 'duration', 1, 1440, 'minutes');
      const kmh = isImperial(v) ? v.mph * KM_PER_MI : v.kmh;
      const mpm = (kmh * 1000) / 60;
      const vo2 = (g: number, s = mpm) => 0.1 * s + 1.8 * s * (g / 100) + 3.5;
      const km = (kmh * min) / 60;
      const total = vo2Kcal(vo2(v.grade), kg, min);
      return {
        results: [
          { label: 'Calories burned', value: kcal(total), big: true, hint: `${kcal(total - vo2Kcal(3.5, kg, min))} more than resting` },
          { label: 'Distance', value: dist(km, v) },
          { label: isImperial(v) ? 'Per mile' : 'Per km', value: kcal(total / (isImperial(v) ? km / KM_PER_MI : km)) },
          { label: 'Intensity', value: `${fmt(vo2(v.grade) / 3.5, 1)} MET` },
        ],
        table: { title: 'Effect of incline', headers: ['Incline', 'MET', 'kcal'], rows: [0, 2, 4, 6, 8, 10, 12, 15].map((g) => [`${g}%`, round(vo2(g) / 3.5, 1), Math.round(vo2Kcal(vo2(g), kg, min))]), csvName: 'walking-calories.csv' },
        note: `ACSM walking equation: VO₂ = 0.1 × speed + 1.8 × speed × incline + 3.5 (speed in m/min), with 5 kcal per litre of oxygen. ${kmh > 6.1 ? 'Above about 6 km/h this equation tends to underestimate fast walking. ' : ''}${NOTE}`,
      };
    },
  }),

  'running-calories': calcTool({
    fields: [
      unitsField, ...weightFields(70),
      { key: 'km', label: 'Distance (km)', type: 'number', default: 5, min: 0.1, max: 200, step: 0.1, showIf: metric },
      { key: 'mi', label: 'Distance (miles)', type: 'number', default: 3.1, min: 0.1, max: 125, step: 0.1, showIf: isImperial },
      { key: 'min', label: 'Time (minutes)', type: 'number', default: 30, min: 1, max: 1440, step: 0.1 },
      { key: 'grade', label: 'Average incline', type: 'range', default: 0, min: 0, max: 15, step: 0.5, unit: '%' },
    ],
    compute: (v) => {
      const kg = readKg(v), min = need(v.min, 'time', 1, 1440, 'minutes');
      const km = isImperial(v) ? need(v.mi, 'distance', 0.1, 125, 'miles') * KM_PER_MI : need(v.km, 'distance', 0.1, 200, 'km');
      const kmh = km / (min / 60);
      if (kmh > 30) throw new Error(`That works out to ${speedText(kmh, v)}, which is faster than anyone runs over this distance. Check distance and time.`);
      if (kmh < 5) throw new Error(`That works out to ${speedText(kmh, v)}, which is walking speed. Use the walking calories tool instead.`);
      const vo2 = (s: number, g = v.grade) => 0.2 * s + 0.9 * s * (g / 100) + 3.5;
      const total = vo2Kcal(vo2((kmh * 1000) / 60), kg, min);
      const per = isImperial(v) ? km / KM_PER_MI : km;
      return {
        results: [
          { label: 'Calories burned', value: kcal(total), big: true, hint: `${kcal(total - vo2Kcal(3.5, kg, min))} more than resting` },
          { label: 'Pace', value: paceText(min / km, v), hint: speedText(kmh, v) },
          { label: isImperial(v) ? 'Per mile' : 'Per km', value: kcal(total / per) },
          { label: 'Intensity', value: `${fmt(vo2((kmh * 1000) / 60) / 3.5, 1)} MET` },
        ],
        table: { title: 'Same pace, common distances', headers: ['Distance', 'Time', 'kcal'], rows: ([['1 km', 1], ['1 mile', KM_PER_MI], ['5 km', 5], ['10 km', 10], ['Half marathon', 21.0975], ['Marathon', 42.195]] as [string, number][]).map(([n, d]) => [n, hm((d / kmh) * 60), Math.round((total / km) * d)]), csvName: 'running-calories.csv' },
        note: `ACSM running equation: VO₂ = 0.2 × speed + 0.9 × speed × incline + 3.5 (speed in m/min).${kmh < 8 ? ' It is less exact below 8 km/h.' : ''} A handy check: running costs roughly 1 kcal per kg per km. ${NOTE}`,
      };
    },
  }),

  'cycling-calories': calcTool({
    fields: [
      unitsField,
      { key: 'mode', label: 'I know my', type: 'segmented', options: [{ value: 'speed', label: 'Speed' }, { value: 'power', label: 'Power (watts)' }], default: 'speed' },
      { key: 'met', label: 'Cycling speed', type: 'select', default: '6.8', showIf: (v) => v.mode !== 'power', options: [{ value: '4', label: 'Leisure, under 16 km/h (10 mph)' }, { value: '6.8', label: 'Light, 16–19 km/h (10–12 mph)' }, { value: '8', label: 'Moderate, 19–22 km/h (12–14 mph)' }, { value: '10', label: 'Vigorous, 22–25 km/h (14–16 mph)' }, { value: '12', label: 'Racing, 25–30 km/h (16–19 mph)' }, { value: '15.8', label: 'Fast racing, over 32 km/h (20 mph)' }, { value: '8.5', label: 'Mountain biking, general' }] },
      { key: 'watts', label: 'Average power (watts)', type: 'number', default: 150, min: 10, max: 1000, showIf: (v) => v.mode === 'power' },
      { key: 'eff', label: 'Body efficiency', type: 'range', default: 24, min: 18, max: 26, step: 0.5, unit: '%', hint: 'Most riders are between 20% and 25%.', showIf: (v) => v.mode === 'power' },
      ...weightFields(70), minutesField(60),
    ],
    compute: (v) => {
      const kg = readKg(v), min = need(v.min, 'duration', 1, 1440, 'minutes');
      const times = [15, 30, 45, 60, 90, 120, 180];
      if (v.mode === 'power') {
        const w = need(v.watts, 'average power', 10, 1000, 'watts');
        const burn = (t: number) => (w * t * 60) / 1000 / 4.184 / (v.eff / 100);
        return {
          results: [{ label: 'Calories burned', value: kcal(burn(min)), big: true }, { label: 'Work done', value: `${fmt((w * min * 60) / 1000, 0)} kJ` }, { label: 'Power to weight', value: `${fmt(w / kg, 2)} W/kg` }],
          table: { title: `At ${fmt(w)} watts`, headers: ['Time', 'kJ', 'kcal'], rows: times.map((t) => [hm(t), Math.round((w * t * 60) / 1000), Math.round(burn(t))]), csvName: 'cycling-calories.csv' },
          note: `Work in kJ = watts × seconds ÷ 1000. Food energy = work ÷ 4.184 ÷ efficiency, which is why kJ and kcal end up nearly equal at about 24%. ${NOTE}`,
        };
      }
      const met = Number(v.met);
      return {
        results: [{ label: 'Calories burned', value: kcal(metKcal(met, kg, min)), big: true, hint: `${met} MET for ${hm(min)}` }, { label: 'Extra over resting', value: kcal(metKcal(met - 1, kg, min)) }, { label: 'Per hour', value: kcal(metKcal(met, kg, 60)) }],
        table: { title: 'Other ride times', headers: ['Time', 'kcal'], rows: times.map((t) => [hm(t), Math.round(metKcal(met, kg, t))]), csvName: 'cycling-calories.csv' },
        note: `kcal = MET × 3.5 × kg ÷ 200 × minutes, with MET values from the 2011 Compendium of Physical Activities. Wind, hills and drafting change the real figure; a power meter is more exact. E-bikes burn less. ${NOTE}`,
      };
    },
  }),

  'heart-rate-zones': calcTool({
    fields: hrFields(),
    compute: (v) => {
      const { max, rest, at } = readHr(v);
      return {
        results: [
          { label: 'Zone 2 (easy endurance)', value: `${at(0.6)}–${at(0.7)} bpm`, big: true },
          { label: 'Maximum used', value: `${Math.round(max)} bpm` },
          { label: 'Method', value: rest === null ? '% of maximum' : 'Karvonen', hint: rest === null ? undefined : `Heart rate reserve ${Math.round(max - rest)} bpm` },
        ],
        element: bars(ZONES.map(([n, lo, hi, , tone]) => ({ label: n, value: hi, text: `${at(lo)}–${at(hi)}`, tone })), 1),
        table: { title: 'Your zones', headers: ['Zone', 'Intensity', 'Beats per minute', 'Used for'], rows: ZONES.map(([n, lo, hi, use]) => [n, `${Math.round(lo * 100)}–${Math.round(hi * 100)}%`, `${at(lo)}–${at(hi)}`, use]), csvName: 'heart-rate-zones.csv' },
        note: `Karvonen: resting rate + (maximum − resting rate) × intensity. Age formulas can be off by 10 beats or more either way. Beta blockers and some other medicines lower heart rate, so zones do not apply. ${NOTE}`,
      };
    },
  }),

  'max-heart-rate': calcTool({
    fields: [ageField(30), sexField],
    compute: (v) => {
      const a = need(v.age, 'age', 10, 100);
      const rows: [string, number, string][] = [
        ['Tanaka (2001)', 208 - 0.7 * a, '208 − 0.7 × age'], ['Fox (1971)', 220 - a, '220 − age'], ['Gellish (2007)', 207 - 0.7 * a, '207 − 0.7 × age'], ['Nes, HUNT study (2013)', 211 - 0.64 * a, '211 − 0.64 × age'],
      ];
      if (v.sex === 'female') rows.push(['Gulati, women (2010)', 206 - 0.88 * a, '206 − 0.88 × age']);
      const all = rows.map((r) => Math.round(r[1]));
      return {
        results: [
          { label: 'Maximum heart rate (Tanaka)', value: `${all[0]} bpm`, big: true, hint: `Formulas range from ${Math.min(...all)} to ${Math.max(...all)} bpm` },
          { label: '85% of maximum', value: `${Math.round(rows[0][1] * 0.85)} bpm` },
          { label: '70% of maximum', value: `${Math.round(rows[0][1] * 0.7)} bpm` },
        ],
        table: { title: 'Formula comparison', headers: ['Formula', 'bpm', 'Equation'], rows: rows.map((r) => [r[0], Math.round(r[1]), r[2]]), csvName: 'max-heart-rate.csv' },
        note: `These are population averages; about one person in three differs by more than 10 beats. Only a supervised exercise test gives your true maximum. Do not try to reach it on your own if you have heart problems or are new to exercise. ${NOTE}`,
      };
    },
  }),

  'target-heart-rate': calcTool({
    fields: [
      ...hrFields(),
      { key: 'lo', label: 'My lower intensity', type: 'range', default: 60, min: 40, max: 95, unit: '%' },
      { key: 'hi', label: 'My upper intensity', type: 'range', default: 75, min: 45, max: 100, unit: '%' },
    ],
    compute: (v) => {
      if (v.lo >= v.hi) throw new Error('The upper intensity must be higher than the lower one.');
      const { max, rest, at } = readHr(v);
      const p = (f: number) => Math.round(max * f);
      const ten = (n: number) => Math.round(n / 6);
      return {
        results: [
          { label: `Target at ${v.lo}–${v.hi}%`, value: `${at(v.lo / 100)}–${at(v.hi / 100)} bpm`, big: true, hint: `${ten(at(v.lo / 100))} to ${ten(at(v.hi / 100))} beats in 10 seconds` },
          { label: 'Moderate (50–70% of max)', value: `${p(0.5)}–${p(0.7)} bpm`, hint: 'American Heart Association range' },
          { label: 'Vigorous (70–85% of max)', value: `${p(0.7)}–${p(0.85)} bpm`, hint: 'American Heart Association range' },
          { label: 'Maximum used', value: `${Math.round(max)} bpm` },
        ],
        table: { title: 'Every 5%', headers: ['Intensity', 'Beats per minute', 'In 10 seconds'], rows: Array.from({ length: 11 }, (_, i) => 50 + i * 5).map((x) => [`${x}%`, at(x / 100), ten(at(x / 100))]), csvName: 'target-heart-rate.csv' },
        note: `${rest === null ? 'Your target is a simple percentage of maximum.' : 'Your target uses the Karvonen method, so it is higher than the same percentage of maximum.'} Check by counting your pulse for 10 seconds and multiplying by 6. Stop if you feel chest pain, dizziness or unusual breathlessness. ${NOTE}`,
      };
    },
  }),

  'one-rep-max': calcTool({
    fields: [
      { key: 'unit', label: 'Units', type: 'segmented', options: ['kg', 'lb'], default: 'kg' },
      { key: 'w', label: 'Weight lifted', type: 'number', default: 80, min: 1, max: 1000, step: 0.5 },
      { key: 'reps', label: 'Reps completed', type: 'range', default: 5, min: 1, max: 15, hint: 'Best accuracy with 10 reps or fewer.' },
      { key: 'plate', label: 'Round to nearest', type: 'select', options: ['0.5', '1', '2.5', '5'], default: '2.5' },
    ],
    compute: (v) => {
      const w = need(v.w, 'weight lifted', 1, 1000), r = v.reps as number, u = v.unit as string;
      const f: [string, number][] = r === 1
        ? [['Your single', w]]
        : [
            ['Epley', w * (1 + r / 30)], ['Brzycki', (w * 36) / (37 - r)], ['Lander', (100 * w) / (101.3 - 2.67123 * r)], ['Lombardi', w * r ** 0.1],
            ["O'Conner", w * (1 + 0.025 * r)], ['Mayhew', (100 * w) / (52.2 + 41.9 * Math.exp(-0.055 * r))], ['Wathan', (100 * w) / (48.8 + 53.8 * Math.exp(-0.075 * r))],
          ];
      const avg = f.reduce((s, x) => s + x[1], 0) / f.length;
      const step = Number(v.plate);
      const near = (x: number) => fmt(Math.round(x / step) * step, 1);
      const load: [number, string][] = [[100, '1'], [95, '2'], [93, '3'], [90, '4'], [87, '5'], [85, '6'], [83, '7'], [80, '8'], [77, '9'], [75, '10'], [70, '11–12'], [65, '15'], [60, '15–20'], [50, 'Warm-up']];
      return {
        results: [
          { label: 'Estimated one-rep max', value: `${fmt(avg, 1)} ${u}`, big: true, hint: r === 1 ? 'You already lifted one rep' : `Average of ${f.length} formulas, ${fmt(Math.min(...f.map((x) => x[1])), 1)}–${fmt(Math.max(...f.map((x) => x[1])), 1)} ${u}` },
          { label: 'In the other unit', value: u === 'kg' ? `${fmt(avg / KG_PER_LB, 1)} lb` : `${fmt(avg * KG_PER_LB, 1)} kg` },
        ],
        element: bars(f.map(([label, x]) => ({ label, value: x, text: `${fmt(x, 1)} ${u}` }))),
        table: { title: 'Training loads', headers: ['% of max', `Weight (${u})`, 'Typical reps'], rows: load.map(([p, reps]) => [`${p}%`, near((avg * p) / 100), reps]), csvName: 'one-rep-max.csv' },
        note: `Estimates get less reliable above 10 reps and differ between lifts. If you test a true single, warm up well and use safety bars or a spotter. ${NOTE}`,
      };
    },
  }),

  'vo2-max-estimate': calcTool({
    fields: [
      { key: 'method', label: 'Test', type: 'select', default: 'cooper', options: [{ value: 'cooper', label: 'Cooper: distance run in 12 minutes' }, { value: 'mile15', label: '1.5 mile (2.4 km) run time' }, { value: 'rockport', label: 'Rockport: 1 mile (1.6 km) walk' }, { value: 'rest', label: 'No test: resting heart rate' }] },
      sexField, ageField(30),
      { key: 'm', label: 'Distance in 12 minutes (metres)', type: 'number', default: 2400, min: 500, max: 5000, showIf: is('cooper') },
      { key: 'mm', label: 'Time (minutes)', type: 'number', default: 13, min: 6, max: 40, showIf: (v) => v.method === 'mile15' || v.method === 'rockport' },
      { key: 'ss', label: 'Time (extra seconds)', type: 'number', default: 0, min: 0, max: 59, showIf: (v) => v.method === 'mile15' || v.method === 'rockport' },
      { key: 'hr', label: 'Heart rate at the finish (bpm)', type: 'number', default: 130, min: 60, max: 220, showIf: is('rockport') },
      { key: 'kg', label: 'Weight (kg)', type: 'number', default: 70, min: 30, max: 250, step: 0.1, showIf: is('rockport') },
      { key: 'rhr', label: 'Resting heart rate (bpm)', type: 'number', default: 60, min: 30, max: 120, showIf: is('rest') },
    ],
    compute: (v) => {
      const age = need(v.age, 'age', 13, 100);
      const time = () => need(v.mm, 'minutes', 5, 40) + (Number.isFinite(v.ss) ? need(v.ss, 'seconds', 0, 59.99) : 0) / 60;
      let x: number, how: string;
      if (v.method === 'cooper') { x = (need(v.m, 'distance', 500, 5000, 'metres') - 504.9) / 44.73; how = 'Cooper (1968): (metres − 504.9) ÷ 44.73.'; }
      else if (v.method === 'mile15') { x = 483 / time() + 3.5; how = '1.5 mile run (ACSM): 483 ÷ minutes + 3.5.'; }
      else if (v.method === 'rockport') {
        x = 132.853 - 0.0769 * (need(v.kg, 'weight', 30, 250, 'kg') / KG_PER_LB) - 0.3877 * age + (v.sex === 'male' ? 6.315 : 0) - 3.2649 * time() - 0.1565 * need(v.hr, 'finish heart rate', 60, 220, 'bpm');
        how = 'Rockport walk test (Kline et al., 1987).';
      } else { x = (15.3 * maxHr('tanaka', age)) / need(v.rhr, 'resting heart rate', 30, 120, 'bpm'); how = 'Uth et al. (2004): 15.3 × maximum ÷ resting heart rate. A rough guide only; it was developed on trained men.'; }
      if (!(x >= 8 && x <= 95)) throw new Error('These numbers give an unrealistic result. Please check them.');
      const sexKey = v.sex === 'female' ? 'female' : 'male';
      const idx = Math.min(5, Math.max(0, Math.floor(age / 10) - 2));
      const [sup, exc, good, fair] = VO2[sexKey][idx];
      const label = x >= sup ? 'Superior' : x >= exc ? 'Excellent' : x >= good ? 'Good' : x >= fair ? 'Fair' : 'Below average';
      return {
        results: [
          { label: 'Estimated VO₂ max', value: `${fmt(x, 1)} ml/kg/min`, big: true, hint: age >= 20 && age < 80 ? `${label} for ${v.sex === 'female' ? 'women' : 'men'} aged ${20 + idx * 10}–${29 + idx * 10}` : 'Norms cover ages 20–79' },
          { label: 'In METs', value: fmt(x / 3.5, 1) },
        ],
        table: { title: `${v.sex === 'female' ? 'Women' : 'Men'}: norms by age`, headers: ['Age', 'Fair from', 'Good from', 'Excellent from', 'Superior from'], rows: VO2[sexKey].map((r, i) => [`${20 + i * 10}–${29 + i * 10}`, r[3], r[2], r[1], r[0]]), csvName: 'vo2-max-norms.csv' },
        note: `${how} Norms: Cooper Institute percentiles. The running tests are all-out efforts, so check with a doctor first if you have a health condition or are not used to exercise. ${NOTE}`,
      };
    },
  }),
};
export default tools;
