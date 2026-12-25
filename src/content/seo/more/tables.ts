import type { SeoFile } from '../types';

// Tables of the converters that people look up most. The values are worked out here, not typed.
const n = (x: number, places = 2) => x.toLocaleString('en-US', { maximumFractionDigits: places, minimumFractionDigits: Number.isInteger(+x.toFixed(places)) ? 0 : Math.min(places, 2) });
const rows = (from: number[], f: (x: number) => number, a: string, b: string, places = 2) => from.map((x) => [`${n(x)} ${a}`, `${n(f(x), places)} ${b}`]);
const LB = 0.45359237;
const clock = (h: number) => {
  const m = ((Math.round(h * 60) % 1440) + 1440) % 1440;
  const day = h < 0 ? ', day before' : h >= 24 ? ', next day' : '';
  return `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')} ${m < 720 ? 'am' : 'pm'}${day}`;
};
/** Times of a day in India beside the other place, in its winter and summer time. */
const fromIndia = (winter: number, summer: number, hours = [6, 9, 10.5, 12, 15, 18, 19.5, 21, 23]) => hours.map((h) => [clock(h), clock(h + winter), clock(h + summer)]);

export default {
  'kg-to-lbs': {
    more: [
      { h: 'KG to pounds table', p: ['Multiply kilograms by 2.20462. For a quick guess, double the number and add a tenth: 70 kg is 140 + 14 = 154 lb.'], table: { head: ['Kilograms', 'Pounds'], rows: rows([1, 5, 10, 20, 23, 32, 50, 60, 70, 80, 100], (x) => x / LB, 'kg', 'lb') } },
    ],
  },
  'lbs-to-kg': {
    more: [
      { h: 'Pounds to KG table', p: ['Multiply pounds by 0.4536. For a quick guess, halve the number and take off a tenth: 150 lb is 75 − 7.5 = 67.5 kg, close to the exact 68.04 kg.'], table: { head: ['Pounds', 'Kilograms'], rows: rows([1, 5, 10, 25, 45, 50, 100, 120, 150, 180, 200], (x) => x * LB, 'lb', 'kg') } },
    ],
  },
  'kg-to-stone': {
    more: [
      {
        h: 'KG to stone and pounds table',
        p: ['One stone is 14 pounds, or 6.35029318 kg. British scales show whole stones and the pounds left over, so both forms are here.'],
        table: { head: ['Kilograms', 'Stone', 'Stone and pounds'], rows: [45, 50, 55, 60, 65, 70, 75, 80, 90, 100].map((x) => { const lb = Math.round((x / LB) * 10) / 10; return [`${x} kg`, n(x / LB / 14), `${Math.floor(lb / 14)} st ${n(lb % 14, 1)} lb`]; }) },
      },
    ],
  },
  'stone-to-kg': {
    more: [{ h: 'Stone to KG table', p: ['Multiply the stones by 6.35. Extra pounds count 0.4536 kg each, so 11 stone 6 is 69.85 + 2.72 = 72.57 kg.'], table: { head: ['Stone', 'Kilograms', 'Pounds'], rows: [7, 8, 9, 10, 11, 12, 13, 14, 15, 16].map((x) => [`${x} st`, `${n(x * 14 * LB)} kg`, `${x * 14} lb`]) } }],
  },
  'cm-to-inches': {
    more: [{ h: 'CM to inches table', p: ['Divide centimetres by 2.54, which is the exact length of an inch. The last column rounds to the nearest sixteenth, as marked on a tape measure.'], table: { head: ['Centimetres', 'Inches', 'On a tape'], rows: [1, 2, 3.5, 4.5, 5, 10, 15, 20, 30, 50, 100].map((x) => { const s = Math.round((x / 2.54) * 16); const g = [16, 8, 4, 2, 1].find((d) => s % 16 && (s % 16) % d === 0) ?? 1; return [`${x} cm`, `${n(x / 2.54, 3)} in`, `${Math.floor(s / 16) || (s % 16 ? '' : 0)}${s % 16 ? ` ${(s % 16) / g}/${16 / g}` : ''} in`.trim()]; }) } }],
  },
  'acre-to-sqft': {
    more: [{ h: 'Acre to square feet table', p: ['One acre is 43,560 square feet, 4,840 square yards (gaj) or 100 cents. That is a bit more than half of a football pitch.'], table: { head: ['Acres', 'Square feet', 'Square yards (gaj)'], rows: [0.05, 0.1, 0.25, 0.5, 1, 1.5, 2, 5, 10].map((x) => [n(x), n(x * 43560), n(x * 4840)]) } }],
  },
  'sqft-to-sqm': {
    more: [{ h: 'Square feet to square metres table', p: ['Multiply by 0.092903. For a quick guess, divide by 11: 1,100 sq ft is about 100 sq m, close to the exact 102.19.'], table: { head: ['Square feet', 'Square metres', 'Square yards (gaj)'], rows: [100, 250, 500, 600, 800, 1000, 1200, 1500, 2000, 2400].map((x) => [n(x), n(x * 0.09290304), n(x / 9)]) } }],
  },
  'hp-to-kw': {
    more: [{ h: 'HP to kW table for motors and pumps', p: ['One mechanical horsepower is 0.7457 kW. Motor plates in India often use metric horsepower (0.7355 kW), so a 5 HP pump may be marked 3.7 kW.'], table: { head: ['HP', 'kW (mechanical HP)', 'kW (metric HP)'], rows: [0.5, 1, 1.5, 2, 3, 5, 7.5, 10, 15, 20].map((x) => [`${x} HP`, n(x * 0.745699872, 3), n(x * 0.73549875, 3)]) } }],
  },
  'ounces-to-grams': {
    more: [{ h: 'Ounces to grams table', p: ['A kitchen ounce is 28.35 g. Gold and silver use the troy ounce of 31.1035 g, which is about a tenth heavier.'], table: { head: ['Ounces', 'Grams', 'Grams (troy ounce)'], rows: [0.5, 1, 2, 3, 4, 6, 8, 10, 12, 16].map((x) => [`${x} oz`, n(x * 28.349523125), n(x * 31.1034768)]) } }],
  },
  'ounces-to-ml': {
    more: [{ h: 'Fluid ounces to ML table', p: ['A US fluid ounce is 29.57 ml and a UK one 28.41 ml. Baby bottles and US recipes use the first.'], table: { head: ['Fluid ounces', 'ML (US)', 'ML (UK)'], rows: [1, 2, 3, 4, 5, 6, 8, 12, 16, 20].map((x) => [`${x} fl oz`, n(x * 29.5735295625, 1), n(x * 28.4130625, 1)]) } }],
  },
  'px-to-rem': {
    more: [{ h: 'PX to REM table at 16 px', p: ['Divide the pixels by the root font size, which is 16 px in every browser until the visitor or the style sheet changes it.'], table: { head: ['Pixels', 'REM'], rows: [8, 10, 12, 14, 16, 18, 20, 24, 32, 48, 64].map((x) => [`${x}px`, `${+(x / 16).toFixed(4)}rem`]) } }],
  },
  'ist-to-est': {
    more: [{ h: 'IST to EST and EDT table', p: ['New York is 10 hours 30 minutes behind India in winter (EST) and 9 hours 30 minutes behind from the second Sunday of March to the first Sunday of November (EDT).'], table: { head: ['India', 'New York in winter', 'New York in summer'], rows: fromIndia(-10.5, -9.5) } }],
  },
  'ist-to-pst': {
    more: [{ h: 'IST to PST and PDT table', p: ['California is 13 hours 30 minutes behind India in winter (PST) and 12 hours 30 minutes behind in summer (PDT). Office hours do not overlap: 9 am there is late evening in India.'], table: { head: ['India', 'California in winter', 'California in summer'], rows: fromIndia(-13.5, -12.5) } }],
  },
  'ist-to-cst': {
    more: [{ h: 'IST to CST and CDT table', p: ['Chicago and Texas are 11 hours 30 minutes behind India in winter (CST) and 10 hours 30 minutes behind in summer (CDT).'], table: { head: ['India', 'Chicago in winter', 'Chicago in summer'], rows: fromIndia(-11.5, -10.5) } }],
  },
  'ist-to-cet': {
    more: [{ h: 'IST to CET and CEST table', p: ['Germany, France, Italy and Spain are 4 hours 30 minutes behind India in winter (CET) and 3 hours 30 minutes behind from the last Sunday of March to the last Sunday of October (CEST).'], table: { head: ['India', 'Berlin in winter', 'Berlin in summer'], rows: fromIndia(-4.5, -3.5) } }],
  },
  'cgpa-to-percentage': {
    more: [{ h: 'CGPA to percentage table', p: ['With the old CBSE rule the percentage is CGPA × 9.5. Several universities use (CGPA − 0.75) × 10 instead, which gives a lower result, so use the formula printed on your own marksheet.'], table: { head: ['CGPA', '× 9.5', '(CGPA − 0.75) × 10'], rows: [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((x) => [n(x, 1), `${n(x * 9.5)}%`, `${n((x - 0.75) * 10)}%`]) } }],
  },
} satisfies SeoFile;
