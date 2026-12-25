import { calcTool } from '../../lib/factories';
import type { OptionSpec, OptionValues } from '../../lib/options';
import { fmt, money } from '../../lib/ui';
import type { ToolMount } from '../types';
import { DAY, NOTE, activityField, ageField, bars, heightFields, isImperial, kcal, mifflin, need, plural, readCm, readKg, sexField, showDay, showKg, todayIso, parseDay, unitsField, weightFields } from './_health-core';

const litres = (ml: number, v: OptionValues) => (isImperial(v) ? `${fmt(ml / 29.5735, 0)} fl oz` : `${fmt(ml / 1000, 1)} L`);
const toMin = (s: unknown): number | null => {
  const m = /^(\d{2}):(\d{2})/.exec(String(s ?? ''));
  return m ? +m[1] * 60 + +m[2] : null;
};
const clockText = (min: number) => {
  const d = Math.floor(min / 1440);
  const m = Math.round(((min % 1440) + 1440) % 1440) % 1440;
  const hr = Math.floor(m / 60);
  return `${hr % 12 || 12}:${String(m % 60).padStart(2, '0')} ${hr < 12 ? 'am' : 'pm'}${d > 0 ? ' next day' : ''}`;
};

const DIETS: Record<string, [protein: number, carb: number, fat: number]> = {
  balanced: [25, 45, 30], highprotein: [35, 35, 30], lowcarb: [30, 25, 45], endurance: [20, 55, 25], keto: [25, 5, 70],
};
const PROTEIN: Record<string, [lo: number, hi: number, label: string]> = {
  general: [0.83, 1, 'General health, little exercise'], active: [1, 1.4, 'Regular light exercise'], endurance: [1.2, 1.6, 'Endurance training'], muscle: [1.6, 2.2, 'Building muscle with weight training'], loss: [1.6, 2.2, 'Losing fat while keeping muscle'], older: [1, 1.2, 'Age 65 and over'], pregnant: [1.1, 1.3, 'Pregnant or breastfeeding'],
};
const DRINKS: [key: string, label: string, ml: number, abv: number, def: number][] = [
  ['beer', 'Beer, 330 ml at 5%', 330, 5, 2], ['strong', 'Strong beer, 650 ml at 8%', 650, 8, 0], ['wine', 'Wine, 150 ml at 13%', 150, 13, 1], ['peg', 'Spirits, small peg 30 ml at 42.8%', 30, 42.8, 0], ['large', 'Spirits, large peg 60 ml at 42.8%', 60, 42.8, 0],
];
const doses = [1, 2, 3, 4];

const tools: Record<string, ToolMount> = {
  'water-intake-calculator': calcTool({
    fields: [
      unitsField, sexField, ...weightFields(70),
      { key: 'ex', label: 'Exercise per day (minutes)', type: 'number', default: 30, min: 0, max: 600 },
      { key: 'climate', label: 'Weather', type: 'segmented', options: [{ value: '0', label: 'Mild' }, { value: '500', label: 'Hot' }, { value: '800', label: 'Very hot' }], default: '0' },
      { key: 'state', label: 'Pregnancy', type: 'select', options: [{ value: '0', label: 'Not applicable' }, { value: '300', label: 'Pregnant (+300 ml)' }, { value: '700', label: 'Breastfeeding (+700 ml)' }], default: '0', showIf: (v) => v.sex === 'female' },
      { key: 'glass', label: 'Glass size', type: 'select', options: [{ value: '200', label: '200 ml' }, { value: '250', label: '250 ml' }, { value: '330', label: '330 ml' }, { value: '500', label: '500 ml bottle' }], default: '250' },
    ],
    compute: (v) => {
      const kg = readKg(v), ex = need(v.ex, 'exercise minutes', 0, 600);
      const parts: [string, number][] = [['Body weight (35 ml per kg)', kg * 35], ['Exercise sweat', ex * 10], ['Weather', Number(v.climate)], ['Pregnancy or breastfeeding', v.sex === 'female' ? Number(v.state) : 0]];
      const total = parts.reduce((s, p) => s + p[1], 0);
      const drink = total * 0.8;
      const glass = Number(v.glass);
      return {
        results: [
          { label: 'Drink about', value: `${litres(drink, v)} a day`, big: true, hint: `${Math.round(drink / glass)} glasses of ${glass} ml, spread over the day` },
          { label: 'Total water need', value: litres(total, v), hint: 'Including water in food' },
          { label: 'Usually from food', value: litres(total - drink, v), hint: 'Around 20%' },
          { label: 'EFSA adequate intake', value: `${litres(v.sex === 'female' ? 2000 + Number(v.state) : 2500, v)} total`, hint: 'Adults, mild climate, food included' },
        ],
        element: bars(parts.filter((p) => p[1] > 0).map(([label, x]) => ({ label, value: x, text: litres(x, v), tone: 'info' as const }))),
        note: `Uses the common 30–35 ml per kg rule, 10 ml per minute of exercise (typical sweat loss is 0.4–0.8 L an hour) and EFSA additions for pregnancy. Tea, milk and coffee count too. Thirst and pale yellow urine are good everyday guides. People with heart, liver or kidney disease may need to limit fluids and should follow their doctor's advice. ${NOTE}`,
      };
    },
  }),

  'macro-calculator': calcTool({
    fields: [
      { key: 'src', label: 'Daily calories', type: 'segmented', options: [{ value: 'est', label: 'Estimate for me' }, { value: 'own', label: 'I know them' }], default: 'est' },
      { key: 'kcal', label: 'Calories per day', type: 'number', default: 2000, min: 800, max: 8000, showIf: (v) => v.src === 'own' },
      ...[unitsField, sexField, ageField(30), ...weightFields(70), ...heightFields(170), activityField].map((f) => ({ ...f, showIf: (v: OptionValues) => v.src !== 'own' && (!f.showIf || f.showIf(v)) }) as OptionSpec),
      { key: 'goal', label: 'Goal', type: 'select', options: [{ value: '-20', label: 'Lose fat (−20%)' }, { value: '-10', label: 'Lose slowly (−10%)' }, { value: '0', label: 'Keep weight' }, { value: '10', label: 'Gain muscle (+10%)' }], default: '0', showIf: (v) => v.src !== 'own' },
      { key: 'diet', label: 'Split', type: 'select', options: [{ value: 'balanced', label: 'Balanced: 25% protein, 45% carbs, 30% fat' }, { value: 'highprotein', label: 'High protein: 35 / 35 / 30' }, { value: 'lowcarb', label: 'Lower carb: 30 / 25 / 45' }, { value: 'endurance', label: 'Endurance: 20 / 55 / 25' }, { value: 'keto', label: 'Keto style: 25 / 5 / 70' }, { value: 'custom', label: 'Custom' }], default: 'balanced' },
      { key: 'p', label: 'Protein %', type: 'number', default: 30, min: 0, max: 100, showIf: (v) => v.diet === 'custom' },
      { key: 'c', label: 'Carbs %', type: 'number', default: 40, min: 0, max: 100, showIf: (v) => v.diet === 'custom' },
      { key: 'f', label: 'Fat %', type: 'number', default: 30, min: 0, max: 100, showIf: (v) => v.diet === 'custom' },
      { key: 'meals', label: 'Meals per day', type: 'range', default: 4, min: 1, max: 6 },
    ],
    compute: (v) => {
      let cals: number, tdee = 0;
      if (v.src === 'own') cals = need(v.kcal, 'calories per day', 800, 8000);
      else {
        tdee = mifflin(readKg(v), readCm(v), need(v.age, 'age', 15, 110), v.sex) * Number(v.activity);
        cals = tdee * (1 + Number(v.goal) / 100);
        if (cals < 800) throw new Error('This gives fewer than 800 kcal a day, which is not a safe target. Please check your entries.');
      }
      const [p, c, f] = v.diet === 'custom' ? [need(v.p, 'protein %', 0, 100), need(v.c, 'carbs %', 0, 100), need(v.f, 'fat %', 0, 100)] : DIETS[v.diet];
      if (Math.abs(p + c + f - 100) > 0.01) throw new Error(`Protein, carbs and fat must add up to 100%. Now they add up to ${fmt(p + c + f)}%.`);
      const g = { p: (cals * p) / 400, c: (cals * c) / 400, f: (cals * f) / 900 };
      const row = (n: string, pc: number, gr: number, per: number) => [n, `${fmt(pc)}%`, `${fmt(gr, 0)} g`, `${fmt(gr / v.meals, 0)} g`, fmt(gr * per, 0)];
      return {
        results: [
          { label: 'Protein / carbs / fat', value: `${fmt(g.p, 0)} g / ${fmt(g.c, 0)} g / ${fmt(g.f, 0)} g`, big: true, hint: `${kcal(cals)} a day` },
          ...(tdee ? [{ label: 'Calories to keep weight', value: kcal(tdee) }] : []),
          { label: 'Fibre goal', value: `${fmt((cals / 1000) * 14, 0)} g`, hint: '14 g per 1,000 kcal' },
        ],
        element: bars([{ label: 'Protein', value: p, text: `${fmt(p)}%`, tone: 'success' }, { label: 'Carbs', value: c, text: `${fmt(c)}%`, tone: 'info' }, { label: 'Fat', value: f, text: `${fmt(f)}%`, tone: 'warning' }], 100),
        table: { title: 'Daily and per-meal targets', headers: ['Macro', 'Share', 'Per day', 'Per meal', 'kcal'], rows: [row('Protein', p, g.p, 4), row('Carbs', c, g.c, 4), row('Fat', f, g.f, 9)], csvName: 'macros.csv' },
        note: `Protein and carbs give 4 kcal per gram, fat gives 9. The US National Academies suggest 10–35% protein, 45–65% carbs and 20–35% fat for adults. ${v.diet === 'keto' ? 'Talk to a doctor before a keto diet if you take diabetes or blood pressure medicine. ' : ''}Calorie estimate: Mifflin-St Jeor × activity. ${NOTE}`,
      };
    },
  }),

  'protein-calculator': calcTool({
    fields: [unitsField, ...weightFields(70), { key: 'goal', label: 'Goal', type: 'select', options: Object.entries(PROTEIN).map(([value, p]) => ({ value, label: p[2] })), default: 'active' }, { key: 'meals', label: 'Meals per day', type: 'range', default: 4, min: 2, max: 6 }],
    compute: (v) => {
      const kg = readKg(v), [lo, hi] = PROTEIN[v.goal] ?? PROTEIN.active;
      const mid = (kg * (lo + hi)) / 2;
      const foods: [string, number, string][] = [['Whole eggs', 6.3, 'eggs'], ['Cooked dal', 5.5, 'small bowls (100 g)'], ['Paneer', 18, 'pieces of 100 g'], ['Cooked chicken breast', 31, 'pieces of 100 g'], ['Curd', 3.5, 'bowls of 100 g'], ['Cooked soya chunks', 17, 'bowls of 100 g'], ['Milk', 8, 'glasses (250 ml)']];
      return {
        results: [
          { label: 'Daily protein', value: `${fmt(kg * lo, 0)}–${fmt(kg * hi, 0)} g`, big: true, hint: `${lo}–${hi} g per kg of body weight` },
          { label: 'Per meal', value: `${fmt((kg * lo) / v.meals, 0)}–${fmt((kg * hi) / v.meals, 0)} g`, hint: `Over ${v.meals} meals` },
          { label: 'Calories from protein', value: `${fmt(kg * lo * 4, 0)}–${fmt(kg * hi * 4, 0)} kcal` },
        ],
        table: { title: `What ${fmt(mid, 0)} g looks like from one food`, headers: ['Food', 'Protein each', 'You would need'], rows: foods.map(([n, g, u]) => [n, `${g} g`, `${fmt(mid / g, 1)} ${u}`]), csvName: 'protein-foods.csv' },
        note: `Sources: WHO/FAO and ICMR-NIN minimum of about 0.83 g/kg, ISSN position stand (1.4–2.0 g/kg for active people) and the PROT-AGE group for older adults. With a high body weight, use your goal weight instead. People with kidney disease should ask their doctor before eating more protein. ${NOTE}`,
      };
    },
  }),

  'calorie-deficit-calculator': calcTool({
    fields: [
      unitsField, sexField, ageField(30), ...heightFields(170), ...weightFields(80), ...weightFields(72, 'goal', 'Goal weight'), activityField,
      { key: 'def', label: 'Daily deficit', type: 'range', default: 500, min: 100, max: 1000, step: 50, unit: ' kcal' },
    ],
    compute: (v) => {
      const kg = readKg(v), goal = readKg(v, 'goal', 'goal weight'), cm = readCm(v), age = need(v.age, 'age', 18, 110);
      if (goal >= kg) throw new Error('The goal weight must be lower than your current weight.');
      const act = Number(v.activity);
      const tdee = (w: number) => mifflin(w, cm, age, v.sex) * act;
      const start = tdee(kg), eat = start - v.def, floor = v.sex === 'female' ? 1200 : 1500;
      const goalBmi = goal / (cm / 100) ** 2;
      if (goalBmi < 18.5) throw new Error(`This goal weight is below the healthy range for your height (BMI ${fmt(Math.floor(goalBmi * 10) / 10, 1)}). Choose ${showKg(Math.ceil((18.5 * (cm / 100) ** 2 * 10) / (isImperial(v) ? 0.45359237 : 1)) / 10 * (isImperial(v) ? 0.45359237 : 1), v)} or more.`);
      if (eat < 800) throw new Error('This leaves fewer than 800 kcal a day, which is not safe without medical supervision. Choose a smaller deficit.');
      const today = parseDay(todayIso());
      const rows: (string | number)[][] = [];
      let w = kg, day = 0;
      while (w > goal && day < 7 * 260) {
        if (day % 28 === 0) rows.push([day / 7, showDay(today + day * DAY), showKg(w, v), Math.round(tdee(w))]);
        const gap = tdee(w) - eat;
        if (gap < 25) break;
        w -= gap / 7700;
        day++;
      }
      const reached = w <= goal;
      if (reached) rows.push([fmt(day / 7, 1), showDay(today + day * DAY), showKg(goal, v), Math.round(tdee(goal))]);
      const weekly = (v.def * 7) / 7700;
      const warn = [
        eat < floor ? `Your target is under ${fmt(floor)} kcal, a level usually only used with professional supervision. ` : '',
        weekly > kg * 0.01 ? 'This is faster than 1% of body weight a week, which raises the risk of losing muscle. ' : '',
      ].join('');
      return {
        results: [
          { label: 'Eat about', value: `${kcal(eat)} a day`, big: true, hint: `${fmt(v.def)} kcal below your maintenance of ${kcal(start)}` },
          { label: 'Reach your goal in', value: reached ? plural(Math.ceil(day / 7), 'week') : 'Not reached', hint: reached ? showDay(today + day * DAY) : `Weight levels off near ${showKg(w, v)}. Increase the deficit a little or move more.` },
          { label: 'Loss in the first weeks', value: `${showKg(weekly, v, 2)} a week` },
          { label: 'Simple 7,700 kcal rule', value: plural(Math.ceil(((kg - goal) * 7700) / (v.def * 7)), 'week'), hint: 'Ignores the slowdown' },
        ],
        table: { title: 'Projection every 4 weeks', headers: ['Week', 'Date', 'Weight', 'Maintenance kcal'], rows, csvName: 'calorie-deficit-plan.csv' },
        note: `${warn}Maintenance uses Mifflin-St Jeor × activity and is recalculated daily as you get lighter, so progress slows down like it does in real life. One kg of body fat is counted as 7,700 kcal. Not for pregnancy, under-18s or anyone with an eating disorder. ${NOTE}`,
      };
    },
  }),

  'caffeine-half-life': calcTool({
    fields: [
      ...doses.flatMap((i): OptionSpec[] => [
        { key: 'mg' + i, label: `Drink ${i}: caffeine (mg)`, type: 'number', default: i === 1 ? 95 : i === 2 ? 60 : undefined, min: 0, max: 600, placeholder: 'Optional', width: 'sm' },
        { key: 't' + i, label: `Drink ${i}: time`, type: 'time', default: ['08:00', '15:00', '17:00', '19:00'][i - 1], width: 'sm' },
      ]),
      { key: 'bed', label: 'Bedtime', type: 'time', default: '23:00' },
      { key: 'half', label: 'Half-life', type: 'range', default: 5, min: 2, max: 15, step: 0.5, unit: ' h', hint: 'About 5 h for most adults, near 3 h for smokers, up to 15 h late in pregnancy.' },
    ],
    compute: (v) => {
      const list: { mg: number; t: number }[] = [];
      for (const i of doses) {
        if (!Number.isFinite(v['mg' + i]) || v['mg' + i] === 0) continue;
        const t = toMin(v['t' + i]);
        if (t === null) throw new Error(`Choose a time for drink ${i}.`);
        list.push({ mg: need(v['mg' + i], `drink ${i} caffeine`, 0, 600, 'mg'), t });
      }
      if (!list.length) throw new Error('Enter the caffeine amount of at least one drink.');
      let bed = toMin(v.bed);
      if (bed === null) throw new Error('Choose a bedtime.');
      const first = Math.min(...list.map((d) => d.t)), last = Math.max(...list.map((d) => d.t));
      if (bed <= first) bed += 1440;
      const at = (m: number) => list.reduce((s, d) => s + (m >= d.t ? d.mg * 0.5 ** ((m - d.t) / 60 / v.half) : 0), 0);
      const total = list.reduce((s, d) => s + d.mg, 0);
      let low = last;
      while (at(low) > 50 && low < last + 5 * 1440) low += 5;
      const hours: number[] = [];
      for (let m = Math.ceil(first / 60) * 60; m <= Math.max(bed + 120, last + 120); m += 60) hours.push(m);
      const max = Math.max(...hours.map(at), ...list.map((d) => at(d.t)));
      const peak = Math.max(...list.map((d) => at(d.t)));
      const bedBar = hours.reduce((a, m) => (Math.abs(m - (bed as number)) < Math.abs(a - (bed as number)) ? m : a), hours[0]);
      return {
        results: [
          { label: 'Still in your body at bedtime', value: `${fmt(at(bed), 0)} mg`, big: true, hint: `About ${fmt((at(bed) / 95) * 100, 0)}% of a 95 mg cup of coffee` },
          { label: 'Under 50 mg from', value: peak <= 50 ? 'All day' : clockText(low), hint: peak <= 50 ? `Highest level ${fmt(peak, 0)} mg` : 'And falling from then on' },
          { label: 'Total today', value: `${fmt(total, 0)} mg`, hint: total > 400 ? 'Above the 400 mg adult guide' : 'Adult guide: up to 400 mg a day' },
        ],
        element: bars(hours.map((m) => ({ label: clockText(m).replace(' next day', '*'), value: at(m), text: `${fmt(at(m), 0)} mg`, tone: m === bedBar ? ('danger' as const) : ('accent' as const) })), max),
        table: { title: 'Typical caffeine content', headers: ['Drink', 'Caffeine'], rows: [['Filter coffee, 240 ml', '95 mg'], ['Instant coffee, 240 ml', '60 mg'], ['Espresso, single 30 ml', '63 mg'], ['South Indian filter coffee, 100 ml', '80 mg'], ['Black tea, 240 ml', '47 mg'], ['Masala chai, 150 ml', '30 mg'], ['Green tea, 240 ml', '28 mg'], ['Cola, 330 ml', '32 mg'], ['Energy drink, 250 ml', '80 mg'], ['Dark chocolate, 30 g', '24 mg']], csvName: 'caffeine-content.csv' },
        note: `Each drink is treated as absorbed at once and halved every ${fmt(v.half, 1)} hours; real absorption takes 15 to 45 minutes. The bar nearest bedtime is highlighted, and * means the next day. FDA and EFSA name 400 mg a day as generally safe for healthy adults, and 200 mg in pregnancy (EFSA). Strength varies a lot by brand and brewing. ${NOTE}`,
      };
    },
  }),

  'alcohol-units-calculator': calcTool({
    fields: [
      ...DRINKS.map(([key, label, , , def]): OptionSpec => ({ key, label, type: 'number', default: def, min: 0, max: 200 })),
      { key: 'cml', label: 'Other drink: size (ml)', type: 'number', default: 500, min: 1, max: 5000 },
      { key: 'cabv', label: 'Other drink: strength (% ABV)', type: 'number', default: 5, min: 0.1, max: 96, step: 0.1 },
      { key: 'cn', label: 'Other drink: how many', type: 'number', default: 0, min: 0, max: 200 },
    ],
    compute: (v) => {
      const items: { label: string; n: number; units: number }[] = [];
      for (const [key, label, ml, abv] of DRINKS) {
        const n = Number.isFinite(v[key]) ? need(v[key], label, 0, 200) : 0;
        if (n > 0) items.push({ label, n, units: (n * ml * abv) / 1000 });
      }
      const cn = Number.isFinite(v.cn) ? need(v.cn, 'the number of other drinks', 0, 200) : 0;
      if (cn > 0) {
        const ml = need(v.cml, 'drink size', 1, 5000, 'ml'), abv = need(v.cabv, 'strength', 0.1, 96, '%');
        items.push({ label: `Other, ${fmt(ml)} ml at ${fmt(abv, 1)}%`, n: cn, units: (cn * ml * abv) / 1000 });
      }
      const units = items.reduce((s, i) => s + i.units, 0);
      const grams = units * 10 * 0.789;
      return {
        results: [
          { label: 'Alcohol units (UK)', value: fmt(units, 1), big: true, hint: `${fmt((units / 14) * 100, 0)}% of the UK low-risk guideline of 14 units a week` },
          { label: 'Pure alcohol', value: `${fmt(grams, 0)} g` },
          { label: 'US standard drinks', value: fmt(grams / 14, 1), hint: '14 g each' },
          { label: 'Calories from alcohol', value: kcal(grams * 7), hint: 'Without sugar and mixers' },
        ],
        element: items.length ? bars(items.map((i) => ({ label: `${fmt(i.n, 1)} × ${i.label}`, value: i.units, text: fmt(i.units, 1) }))) : undefined,
        note: `One UK unit is 10 ml (about 8 g) of pure alcohol: ml × ABV ÷ 1000. The UK guideline is no more than 14 units a week, spread over 3 or more days. WHO states that no level of drinking is free of risk, and none is safe in pregnancy. Never use this to decide whether you can drive. ${NOTE}`,
      };
    },
  }),

  'smoking-cost-calculator': calcTool({
    fields: [
      { key: 'cur', label: 'Currency', type: 'select', options: ['INR', 'USD', 'EUR', 'GBP', 'AED', 'AUD', 'CAD'], default: 'INR' },
      { key: 'day', label: 'Cigarettes per day', type: 'number', default: 10, min: 0.1, max: 100 },
      { key: 'pack', label: 'Cigarettes in a pack', type: 'number', default: 20, min: 1, max: 100 },
      { key: 'price', label: 'Price of a pack', type: 'number', default: 480, min: 0.01, max: 100000, step: 0.01, hint: 'Example only. Type what you pay.' },
      { key: 'years', label: 'Years smoked so far', type: 'number', default: 5, min: 0, max: 80 },
      { key: 'rise', label: 'Price rise per year', type: 'range', default: 5, min: 0, max: 15, step: 0.5, unit: '%' },
    ],
    compute: (v) => {
      const n = need(v.day, 'cigarettes per day', 0.1, 100), per = need(v.price, 'price of a pack', 0.01, 100000) / need(v.pack, 'cigarettes in a pack', 1, 100), years = Number.isFinite(v.years) ? need(v.years, 'years smoked', 0, 80) : 0;
      const day = n * per, year = day * 365.25, cash = (x: number) => money(x, v.cur, x >= 1000 ? 0 : 2);
      const future = (y: number) => { let s = 0; for (let i = 0; i < y; i++) s += year * (1 + v.rise / 100) ** i; return s; };
      const life = (count: number) => { const hrs = (count * 20) / 60; return hrs >= 48 ? plural(Math.round(hrs / 24), 'day') : `${fmt(hrs, 1)} hours`; };
      return {
        results: [
          { label: 'You spend per year', value: cash(year), big: true, hint: `${cash(day)} a day, ${cash(year / 12)} a month` },
          { label: 'Spent so far', value: cash(year * years), hint: `${fmt(years, 1)} years at today's price` },
          { label: 'Cigarettes so far', value: fmt(n * 365.25 * years, 0) },
          { label: 'Saved in 10 years if you quit', value: cash(future(10)) },
        ],
        table: { title: 'If you quit today', headers: ['After', 'Cigarettes not smoked', 'Money saved', 'Life expectancy kept (average)'], rows: ([['1 week', 7 / 365.25], ['1 month', 1 / 12], ['1 year', 1], ['5 years', 5], ['10 years', 10], ['20 years', 20]] as [string, number][]).map(([l, y]) => [l, fmt(n * 365.25 * y, 0), cash(y < 1 ? year * y : future(y)), life(n * 365.25 * y)]), csvName: 'smoking-cost.csv' },
        note: `Life expectancy uses the University College London estimate (2024) of about 20 minutes lost per cigarette, a population average. Free help to quit in India: National Tobacco Quitline 1800-11-2356. ${NOTE}`,
      };
    },
  }),
};
export default tools;
