import { calcTool } from '../../lib/factories';
import { fmt, pct } from '../../lib/ui';
import type { ToolMount } from '../types';
import {
  ACTIVITY, NOTE, ageField, bandOf, bars, feet, gauge, girthFields, heightFields, isImperial, kcal, mifflin, need, readCm, readGirth,
  readKg, round, sexField, showKg, stackEls, unitsField, weightFields, type Band,
} from './_health-core';

const bmiOf = (kg: number, cm: number) => kg / (cm / 100) ** 2;
const kgAt = (bmi: number, cm: number) => bmi * (cm / 100) ** 2;
const female = (v: Record<string, any>) => v.sex === 'female';

const tools: Record<string, ToolMount> = {
  'bmr-calculator': calcTool({
    fields: [
      unitsField, sexField, ageField(30), ...weightFields(70), ...heightFields(170),
      { key: 'fat', label: 'Body fat % (optional)', type: 'number', min: 3, max: 65, step: 0.1, placeholder: 'Leave empty if unknown', hint: 'Adds the Katch-McArdle estimate, which uses lean mass.' },
    ],
    compute: (v) => {
      const kg = readKg(v), cm = readCm(v), age = need(v.age, 'age', 15, 110);
      const m = mifflin(kg, cm, age, v.sex);
      const hb = female(v) ? 447.593 + 9.247 * kg + 3.098 * cm - 4.33 * age : 88.362 + 13.397 * kg + 4.799 * cm - 5.677 * age;
      if (m <= 0 || hb <= 0) throw new Error('These values are outside the range the formulas were made for.');
      const results = [
        { label: 'BMR (Mifflin-St Jeor)', value: `${kcal(m)}/day`, big: true, hint: `About ${fmt(m / 24, 0)} kcal per hour at complete rest` },
        { label: 'Harris-Benedict (revised 1984)', value: kcal(hb) },
      ];
      if (Number.isFinite(v.fat)) {
        const f = need(v.fat, 'body fat %', 3, 65);
        results.push({ label: 'Katch-McArdle', value: kcal(370 + 21.6 * kg * (1 - f / 100)) });
      }
      return {
        results,
        table: {
          title: 'Estimated daily calories by activity (Mifflin × factor)',
          headers: ['Activity', 'Factor', 'kcal per day'],
          rows: ACTIVITY.map((a) => [a.label, Number(a.value), fmt(m * Number(a.value), 0)]),
          csvName: 'bmr-by-activity.csv',
        },
        note: `Mifflin-St Jeor (1990): 10 × kg + 6.25 × cm − 5 × age ${female(v) ? '− 161' : '+ 5'}. For most adults the estimate is within about 10% of a measured value. ${NOTE}`,
      };
    },
  }),

  'body-fat-calculator': calcTool({
    fields: [
      unitsField, sexField, ageField(30), ...weightFields(75), ...heightFields(175),
      ...girthFields('neck', 'Neck', 38, undefined, 'Just below the larynx.'),
      ...girthFields('waist', 'Waist', 86, undefined, 'Men: at the navel. Women: at the narrowest point.'),
      ...girthFields('hip', 'Hips', 98, female, 'At the widest point.'),
    ],
    compute: (v) => {
      const kg = readKg(v), cm = readCm(v), age = need(v.age, 'age', 15, 110);
      const neck = readGirth(v, 'neck', 'neck', 20, 80), waist = readGirth(v, 'waist', 'waist', 40, 250);
      const f = female(v);
      let bf: number;
      if (f) {
        const hip = readGirth(v, 'hip', 'hips', 50, 250);
        const g = waist + hip - neck;
        if (g <= 0) throw new Error('Waist plus hips must be larger than the neck. Check the measurements.');
        bf = 495 / (1.29579 - 0.35004 * Math.log10(g) + 0.221 * Math.log10(cm)) - 450;
      } else {
        if (waist <= neck) throw new Error('The waist must be larger than the neck. Check the measurements.');
        bf = 495 / (1.0324 - 0.19077 * Math.log10(waist - neck) + 0.15456 * Math.log10(cm)) - 450;
      }
      if (!Number.isFinite(bf) || bf < 2 || bf > 70) throw new Error('These measurements give an unrealistic result. Please check them.');
      const bmi = bmiOf(kg, cm);
      const deur = 1.2 * bmi + 0.23 * age - 10.8 * (f ? 0 : 1) - 5.4;
      const b: Band[] = f
        ? [{ label: 'Essential <14%', to: 14, tone: 'info' }, { label: 'Athletic 14–20%', to: 21, tone: 'success' }, { label: 'Fitness 21–24%', to: 25, tone: 'success' }, { label: 'Average 25–31%', to: 32, tone: 'warning' }, { label: 'High 32%+', to: 50, tone: 'danger' }]
        : [{ label: 'Essential <6%', to: 6, tone: 'info' }, { label: 'Athletic 6–13%', to: 14, tone: 'success' }, { label: 'Fitness 14–17%', to: 18, tone: 'success' }, { label: 'Average 18–24%', to: 25, tone: 'warning' }, { label: 'High 25%+', to: 45, tone: 'danger' }];
      const shown = round(bf, 1);
      return {
        results: [
          { label: 'Body fat (US Navy method)', value: pct(shown, 1), big: true, hint: bandOf(shown, b).label },
          { label: 'Fat mass', value: showKg((kg * bf) / 100, v) },
          { label: 'Lean mass', value: showKg(kg * (1 - bf / 100), v) },
          { label: 'From BMI (Deurenberg)', value: deur > 0 ? pct(deur, 1) : '—', hint: 'For comparison' },
        ],
        element: gauge(shown, 0, b, `Body fat ${shown}%`),
        note: `US Navy circumference method (Hodgdon and Beckett, 1984); the usual error is 3 to 4 percentage points. Category ranges follow the American Council on Exercise. ${NOTE}`,
      };
    },
  }),

  'ideal-weight-calculator': calcTool({
    fields: [unitsField, sexField, ...heightFields(170)],
    compute: (v) => {
      const cm = readCm(v, 120, 230);
      const over = cm / 2.54 - 60;
      const f = female(v);
      const rows: [string, number][] = [
        ['Devine (1974)', (f ? 45.5 : 50) + 2.3 * over],
        ['Robinson (1983)', (f ? 49 : 52) + (f ? 1.7 : 1.9) * over],
        ['Miller (1983)', (f ? 53.1 : 56.2) + (f ? 1.36 : 1.41) * over],
        ['Hamwi (1964)', (f ? 45.5 : 48) + (f ? 2.2 : 2.7) * over],
      ];
      const lo = kgAt(18.5, cm), hi = kgAt(24.9, cm);
      const vals = rows.map((r) => r[1]);
      const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
      return {
        results: [
          { label: 'Average of four formulas', value: showKg(avg, v), big: true, hint: `Formulas range from ${showKg(Math.min(...vals), v)} to ${showKg(Math.max(...vals), v)}` },
          { label: 'Healthy BMI range (18.5–24.9)', value: `${showKg(lo, v)} – ${showKg(hi, v)}` },
        ],
        element: bars(rows.map(([label, x]) => ({ label, value: x, text: showKg(x, v) })), hi * 1.1),
        note: `${over < 0 ? 'You are under 5 feet tall. These formulas were made for adults of 5 feet and above, so rely on the BMI range instead. ' : ''}These formulas were written for medicine dosing, not as beauty targets, and they ignore muscle mass and frame size. ${NOTE}`,
      };
    },
  }),

  'healthy-weight-range': calcTool({
    fields: [
      unitsField, ...heightFields(170), ...weightFields(76),
      { key: 'std', label: 'BMI standard', type: 'select', options: [{ value: 'who', label: 'WHO international (18.5–24.9)' }, { value: 'asia', label: 'WHO Asian cut-offs (18.5–22.9)' }], default: 'who' },
    ],
    compute: (v) => {
      const cm = readCm(v, 120, 230), kg = readKg(v);
      const top = v.std === 'asia' ? 22.9 : 24.9;
      const lo = kgAt(18.5, cm), hi = kgAt(top, cm);
      const diff = lo - kg >= 0.05 ? `${showKg(lo - kg, v)} below the range` : kg - hi >= 0.05 ? `${showKg(kg - hi, v)} above the range` : 'Inside the range';
      const start = Math.round(cm) - 10;
      return {
        results: [
          { label: 'Healthy weight for your height', value: `${showKg(lo, v)} – ${showKg(hi, v)}`, big: true },
          { label: 'Your weight', value: showKg(kg, v), hint: diff },
          { label: 'Your BMI', value: fmt(bmiOf(kg, cm), 1) },
        ],
        element: gauge(bmiOf(kg, cm), 14, [
          { label: 'Below range', to: 18.5, tone: 'info' },
          { label: 'Healthy range', to: top + 0.1, tone: 'success' },
          { label: 'Above range', to: 40, tone: 'warning' },
        ], 'BMI'),
        table: {
          title: 'Heights near yours',
          headers: ['Height', 'Lowest', 'Highest'],
          rows: Array.from({ length: 11 }, (_, i) => start + i * 2).map((c) => [isImperial(v) ? feet(c) : `${c} cm`, showKg(kgAt(18.5, c), v), showKg(kgAt(top, c), v)]),
          csvName: 'healthy-weight-by-height.csv',
        },
        note: `For adults aged 18 and over; not for children, pregnancy or very muscular people. Cut-offs: World Health Organization. ${NOTE}`,
      };
    },
  }),

  'lean-body-mass': calcTool({
    fields: [unitsField, sexField, ...weightFields(75), ...heightFields(175)],
    compute: (v) => {
      const kg = readKg(v), cm = readCm(v), f = female(v);
      const boer = f ? 0.252 * kg + 0.473 * cm - 48.3 : 0.407 * kg + 0.267 * cm - 19.2;
      const james = f ? 1.07 * kg - 148 * (kg / cm) ** 2 : 1.1 * kg - 128 * (kg / cm) ** 2;
      const hume = f ? 0.29569 * kg + 0.41813 * cm - 43.2933 : 0.3281 * kg + 0.33929 * cm - 29.5336;
      if (boer <= 0 || boer > kg) throw new Error('This weight and height are outside the range the formulas cover.');
      return {
        results: [
          { label: 'Lean body mass (Boer)', value: showKg(boer, v), big: true, hint: `${pct((boer / kg) * 100, 1)} of body weight` },
          { label: 'Estimated fat mass', value: showKg(kg - boer, v), hint: pct((1 - boer / kg) * 100, 1) },
          { label: 'Hume (1966)', value: showKg(hume, v) },
          { label: 'James (1976)', value: james > 0 ? showKg(james, v) : '—' },
        ],
        element: bars([{ label: 'Lean', value: boer, text: showKg(boer, v), tone: 'success' }, { label: 'Fat', value: kg - boer, text: showKg(kg - boer, v), tone: 'warning' }], kg),
        note: `Lean mass is everything except fat: muscle, bone, organs and water. The formulas only use height and weight, so trained people will have more lean mass than shown; the James formula becomes unreliable at high BMI. ${NOTE}`,
      };
    },
  }),

  'waist-hip-ratio': calcTool({
    fields: [unitsField, sexField, ...girthFields('waist', 'Waist', 84, undefined, 'Midway between the lowest rib and the hip bone, after breathing out.'), ...girthFields('hip', 'Hips', 98, undefined, 'Around the widest part of the buttocks.')],
    compute: (v) => {
      const w = readGirth(v, 'waist', 'waist', 40, 250), hp = readGirth(v, 'hip', 'hips', 50, 250);
      const r = round(w / hp, 2), f = female(v), cut = f ? 0.85 : 0.9;
      const [inc, high] = f ? [80, 88] : [94, 102];
      return {
        results: [
          { label: 'Waist-to-hip ratio', value: r.toFixed(2), big: true, hint: r >= cut ? 'Substantially increased risk (WHO)' : 'Below the WHO risk threshold' },
          { label: 'WHO threshold', value: `${cut.toFixed(2)} or more`, hint: f ? 'Women' : 'Men' },
          { label: 'Waist on its own', value: w > high ? 'Substantially increased risk' : w > inc ? 'Increased risk' : 'Lower risk', hint: `WHO marks: over ${inc} cm and over ${high} cm` },
        ],
        element: gauge(r, 0.6, [{ label: `Below ${cut.toFixed(2)}`, to: cut, tone: 'success' }, { label: `${cut.toFixed(2)} and above`, to: 1.2, tone: 'danger' }], 'Waist-to-hip ratio'),
        note: `Ratio = waist ÷ hips. Thresholds: WHO expert consultation on waist circumference and waist-hip ratio (2008). For South Asian adults a lower waist mark is often used: 90 cm for men, 80 cm for women. ${NOTE}`,
      };
    },
  }),

  'waist-height-ratio': calcTool({
    fields: [unitsField, ...girthFields('waist', 'Waist', 84), ...heightFields(170)],
    compute: (v) => {
      const w = readGirth(v, 'waist', 'waist', 30, 250), cm = readCm(v);
      const r = round(w / cm, 2);
      const b: Band[] = [{ label: 'Low <0.40', to: 0.4, tone: 'info' }, { label: 'Healthy 0.40–0.49', to: 0.5, tone: 'success' }, { label: 'Increased risk 0.50–0.59', to: 0.6, tone: 'warning' }, { label: 'High risk 0.60+', to: 0.8, tone: 'danger' }];
      const target = isImperial(v) ? `${fmt((cm * 0.5) / 2.54, 1)} in` : `${fmt(cm * 0.5, 1)} cm`;
      return {
        results: [
          { label: 'Waist-to-height ratio', value: r.toFixed(2), big: true, hint: bandOf(r, b).label },
          { label: 'Half of your height', value: target, hint: 'Aim to keep your waist below this' },
        ],
        element: gauge(r, 0.3, b, 'Waist-to-height ratio'),
        note: `Ratio = waist ÷ height, using the bands in the UK NICE obesity guideline. The same bands apply to men and women of all ethnic groups with a BMI under 35, and NICE also uses them for children aged 5 and over. ${NOTE}`,
      };
    },
  }),

  'body-surface-area': calcTool({
    fields: [unitsField, ...weightFields(70), ...heightFields(170)],
    compute: (v) => {
      const kg = readKg(v, 'weight', 'weight', 2, 350), cm = readCm(v, 40, 250);
      const rows: [string, number, string][] = [
        ['Mosteller (1987)', Math.sqrt((kg * cm) / 3600), '√(cm × kg ÷ 3600)'],
        ['Du Bois (1916)', 0.007184 * kg ** 0.425 * cm ** 0.725, '0.007184 × kg^0.425 × cm^0.725'],
        ['Haycock (1978)', 0.024265 * kg ** 0.5378 * cm ** 0.3964, '0.024265 × kg^0.5378 × cm^0.3964'],
        ['Gehan-George (1970)', 0.0235 * kg ** 0.51456 * cm ** 0.42246, '0.0235 × kg^0.51456 × cm^0.42246'],
      ];
      return {
        results: [
          { label: 'Body surface area (Mosteller)', value: `${rows[0][1].toFixed(2)} m²`, big: true },
          { label: 'In square feet', value: `${fmt(rows[0][1] * 10.7639, 1)} ft²` },
        ],
        table: { title: 'All formulas', headers: ['Formula', 'Result', 'Equation'], rows: rows.map((r) => [r[0], `${r[1].toFixed(3)} m²`, r[2]]), csvName: 'body-surface-area.csv' },
        note: `Do not use this page to work out medicine doses; those must be checked by a clinician. ${NOTE}`,
      };
    },
  }),

  'bmi-for-asians': calcTool({
    fields: [unitsField, ...weightFields(68), ...heightFields(168)],
    compute: (v) => {
      const kg = readKg(v), cm = readCm(v, 120, 230);
      const bmi = round(bmiOf(kg, cm), 1);
      const who: Band[] = [{ label: 'Underweight <18.5', to: 18.5, tone: 'info' }, { label: 'Acceptable 18.5–22.9', to: 23, tone: 'success' }, { label: 'Increased risk 23–27.4', to: 27.5, tone: 'warning' }, { label: 'High risk 27.5+', to: 40, tone: 'danger' }];
      const india = bmi < 18.5 ? 'Underweight' : bmi < 23 ? 'Normal' : bmi < 25 ? 'Overweight' : 'Obese';
      const intl = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese';
      return {
        results: [
          { label: 'Your BMI', value: bmi.toFixed(1), big: true, hint: `WHO Asian cut-offs: ${bandOf(bmi, who).label}` },
          { label: 'Indian consensus (2009)', value: india, hint: 'Overweight from 23, obese from 25. A 2025 revision grades obesity above 23 by waist and health problems' },
          { label: 'International cut-offs', value: intl, hint: 'Overweight from 25, obese from 30' },
          { label: 'Weight for BMI 18.5–22.9', value: `${showKg(kgAt(18.5, cm), v)} – ${showKg(kgAt(22.9, cm), v)}` },
        ],
        element: stackEls(gauge(bmi, 14, who, 'BMI')),
        note: `BMI = kg ÷ m². Asian populations tend to have more body fat and a higher diabetes risk at the same BMI, so a 2004 WHO expert consultation added action points at 23 and 27.5. For adults only. ${NOTE}`,
      };
    },
  }),
};
export default tools;
