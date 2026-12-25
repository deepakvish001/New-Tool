/** Unit pair converter pages. Each slug is a definition for the shared engine in _conv-pair.ts. */
import type { ToolMount } from '../types';
import { pairTool, type PairDef, type PSelect, type PUnit } from './_conv-pair';
import { feetInches, inchFraction, show, split } from './_conv-num';

const u = (s: string, n: string, o: Partial<PUnit> = {}): PUnit => ({ s, n, ...o });
const KG = u('kg', 'kilograms');
const LB = u('lb', 'pounds');
const CM = u('cm', 'centimetres');
const MM = u('mm', 'millimetres');
const M = u('m', 'metres');
const KM = u('km', 'kilometres');
const IN = u('in', 'inches', { frac: true });
const FT = u('ft', 'feet', { feet: true });
const YD = u('yd', 'yards', { frac: true });
const MI = u('mi', 'miles');
const C = u('°C', 'degrees Celsius');
const F = u('°F', 'degrees Fahrenheit');
const K = u('K', 'kelvins');
const G = u('g', 'grams');
const OZ = u('oz', 'ounces');
const CUP = u('cups', 'cups', { frac: true });
const ML = u('ml', 'millilitres');
const TBSP = u('tbsp', 'tablespoons', { frac: true });
const TSP = u('tsp', 'teaspoons', { frac: true });
const FLOZ = u('fl oz', 'fluid ounces');
const L = u('L', 'litres');
const GAL = u('gal', 'gallons');
const ST = u('st', 'stone', { frac: true });
const TON = u('t', 'tons');
const SQFT = u('sq ft', 'square feet');
const SQM = u('sq m', 'square metres');
const ACRE = u('ac', 'acres');
const HA = u('ha', 'hectares');
const KMH = u('km/h', 'kilometres per hour');
const MPH = u('mph', 'miles per hour');
const KN = u('kn', 'knots');
const MPS = u('m/s', 'metres per second');
const PSI = u('psi', 'pounds per square inch');
const BAR = u('bar', 'bar');
const PA = u('Pa', 'pascals');
const ATM = u('atm', 'atmospheres');
const J = u('J', 'joules');
const CAL = u('cal', 'calories');
const KWH = u('kWh', 'kilowatt hours');
const HP = u('hp', 'horsepower');
const KW = u('kW', 'kilowatts');
const BTU = u('BTU', 'British thermal units');
const NM = u('N·m', 'newton metres');
const FTLB = u('ft·lb', 'foot-pounds');
const KB = u('KB', 'kilobytes');
const MB = u('MB', 'megabytes');
const GB = u('GB', 'gigabytes');
const TB = u('TB', 'terabytes');
const MBPS = u('Mbps', 'megabits per second');
const MBS = u('MB/s', 'megabytes per second');
const MIN = u('min', 'minutes');
const HR = u('h', 'hours');
const SEC = u('s', 'seconds');
const DAY = u('days', 'days');
const WK = u('weeks', 'weeks');
const MO = u('months', 'months');
const DEG = u('deg', 'degrees');
const RAD = u('rad', 'radians', { pi: true });
const RPM = u('rpm', 'revolutions per minute');
const RADS = u('rad/s', 'radians per second');
const MPG = u('mpg', 'miles per gallon');
const KML = u('km/L', 'kilometres per litre');

// ------------------------------------------------------------------ selects
const US_CUP = 236.5882365;
/** Cup size as millilitres (base factor of cups pages is 1). */
const CUP_ML: PSelect = {
  label: 'Cup size',
  options: [
    { id: 'us', label: 'US cup (236.59 ml)', m: US_CUP },
    { id: 'metric', label: 'Metric cup, India / Australia (250 ml)', m: 250 },
    { id: 'legal', label: 'US nutrition label cup (240 ml)', m: 240 },
    { id: 'uk', label: 'Old imperial cup (284.13 ml)', m: 284.130625 },
    { id: 'jp', label: 'Japanese cup (200 ml)', m: 200 },
  ],
};
/** Cup size relative to the US cup, for weight per cup. */
const CUP_REL: PSelect = {
  label: 'Cup size',
  options: [
    { id: 'us', label: 'US cup (237 ml)', m: 1 },
    { id: 'metric', label: 'Metric cup (250 ml)', m: 250 / US_CUP },
  ],
};
const ing = (id: string, label: string, m: number, group: string) => ({ id, label: `${label} (${m} g per US cup)`, m, group });
/** Typical weight of one US cup, spooned and levelled. */
const INGREDIENT: PSelect = {
  label: 'Ingredient',
  hint: 'Typical weights for a spooned and levelled cup.',
  options: [
    ing('flour', 'All-purpose flour / maida', 120, 'Flours'),
    ing('bread', 'Bread flour', 120, 'Flours'),
    ing('whole', 'Whole wheat flour', 113, 'Flours'),
    ing('almond', 'Almond flour', 96, 'Flours'),
    ing('besan', 'Chickpea flour / besan', 92, 'Flours'),
    ing('semolina', 'Semolina / suji', 167, 'Flours'),
    ing('corn', 'Cornstarch / cornflour', 128, 'Flours'),
    ing('sugar', 'Granulated sugar', 200, 'Sugars and syrups'),
    ing('brown', 'Brown sugar, packed', 213, 'Sugars and syrups'),
    ing('icing', 'Powdered / icing sugar', 113, 'Sugars and syrups'),
    ing('honey', 'Honey', 336, 'Sugars and syrups'),
    ing('water', 'Water', 237, 'Liquids and fats'),
    ing('milk', 'Milk', 244, 'Liquids and fats'),
    ing('yogurt', 'Plain yogurt / curd', 245, 'Liquids and fats'),
    ing('oil', 'Vegetable oil', 218, 'Liquids and fats'),
    ing('butter', 'Butter', 227, 'Liquids and fats'),
    ing('peanut', 'Peanut butter', 258, 'Liquids and fats'),
    ing('rice', 'White rice, uncooked', 185, 'Grains and pulses'),
    ing('oats', 'Rolled oats', 90, 'Grains and pulses'),
    ing('lentils', 'Lentils / dal, dry', 192, 'Grains and pulses'),
    ing('cocoa', 'Cocoa powder', 85, 'Baking and nuts'),
    ing('chips', 'Chocolate chips', 170, 'Baking and nuts'),
    ing('raisins', 'Raisins', 145, 'Baking and nuts'),
    ing('walnuts', 'Chopped walnuts', 117, 'Baking and nuts'),
    ing('coconut', 'Desiccated coconut', 85, 'Baking and nuts'),
    ing('salt', 'Table salt', 292, 'Baking and nuts'),
  ],
};
const SPOON_TBSP: PSelect = {
  label: 'Tablespoon size',
  options: [
    { id: 'us', label: 'US tablespoon (14.79 ml)', m: 14.78676478125 },
    { id: 'metric', label: 'Metric tablespoon, UK / India (15 ml)', m: 15 },
    { id: 'au', label: 'Australian tablespoon (20 ml)', m: 20 },
  ],
};
const SPOON_TSP: PSelect = {
  label: 'Teaspoon size',
  options: [
    { id: 'us', label: 'US teaspoon (4.93 ml)', m: 4.92892159375 },
    { id: 'metric', label: 'Metric teaspoon (5 ml)', m: 5 },
  ],
};
const FL: PSelect = {
  label: 'Fluid ounce',
  options: [
    { id: 'us', label: 'US fluid ounce (29.574 ml)', m: 29.5735295625 },
    { id: 'uk', label: 'UK imperial fluid ounce (28.413 ml)', m: 28.4130625 },
    { id: 'label', label: 'US nutrition label (30 ml)', m: 30 },
  ],
};
const GALLON: PSelect = {
  label: 'Gallon',
  options: [
    { id: 'us', label: 'US gallon (3.7854 L)', m: 3.785411784 },
    { id: 'uk', label: 'UK imperial gallon (4.5461 L)', m: 4.54609 },
  ],
};
const TONS: PSelect = {
  label: 'Type of ton',
  options: [
    { id: 'metric', label: 'Metric ton / tonne (1,000 kg)', m: 1000 },
    { id: 'us', label: 'US short ton (907.185 kg)', m: 907.18474 },
    { id: 'uk', label: 'UK long ton (1,016.047 kg)', m: 1016.0469088 },
  ],
};
const CALORIE: PSelect = {
  label: 'Calorie type',
  options: [
    { id: 'small', label: 'Small calorie, cal (4.184 J)', m: 4.184 },
    { id: 'food', label: 'Food Calorie, kcal (4,184 J)', m: 4184, rename: { cal: 'kcal' } },
    { id: 'it', label: 'International Table calorie (4.1868 J)', m: 4.1868 },
  ],
};
const HORSE: PSelect = {
  label: 'Horsepower type',
  options: [
    { id: 'mech', label: 'Mechanical hp, US / UK (745.7 W)', m: 0.74569987158227 },
    { id: 'metric', label: 'Metric hp, PS / cv (735.5 W)', m: 0.73549875 },
    { id: 'elec', label: 'Electric motor hp (746 W)', m: 0.746 },
  ],
};
const DATA: PSelect = {
  label: 'Counting system',
  options: [
    { id: 'dec', label: 'Decimal, 1,000 (storage makers, macOS)', m: 1000 },
    { id: 'bin', label: 'Binary, 1,024 (Windows, RAM)', m: 1024 },
  ],
};
const MONTH: PSelect = {
  label: 'Month length',
  options: [
    { id: 'avg', label: 'Average calendar month (30.44 days)', m: 30.436875 / 7 },
    { id: '30', label: '30-day month', m: 30 / 7 },
    { id: '4', label: '4-week month (28 days)', m: 4 },
  ],
};
const MPG_GAL: PSelect = {
  label: 'Gallon used for mpg',
  options: [
    { id: 'us', label: 'US gallon', m: 1.609344 / 3.785411784 },
    { id: 'uk', label: 'UK imperial gallon', m: 1.609344 / 4.54609 },
  ],
};

// ------------------------------------------------------------------ helpers
const st = (label: string, value: string, hint?: string) => ({ label, value, hint });
const lbOz = (lb: number) => {
  const total = Math.round(lb * 160) / 10;
  const w = Math.floor(total / 16 + 1e-9);
  return `${show(w)} lb ${show(Math.max(0, total - w * 16), '1')} oz`;
};
const hms = (sec: number) => {
  const s = Math.round(sec);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${Math.floor(s / 3600).toLocaleString('en-US')}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
};
const hm = (minutes: number) => {
  const m = Math.round(minutes);
  return `${Math.floor(m / 60).toLocaleString('en-US')} h ${m % 60} min`;
};
const dhm = (minutes: number) => {
  const m = Math.round(minutes);
  return `${Math.floor(m / 1440).toLocaleString('en-US')} d ${Math.floor((m % 1440) / 60)} h ${m % 60} min`;
};
const piText = (deg: number) => {
  // deg/180 as a reduced fraction, when the angle is a whole number of degrees.
  if (!Number.isInteger(deg) || Math.abs(deg) > 1e6) return `${show(deg / 180, '6')}π`;
  let a = Math.abs(deg);
  let b = 180;
  while (b) [a, b] = [b, a % b];
  const g = a || 1;
  const n = Math.abs(deg) / g;
  const den = 180 / g;
  if (!n) return '0';
  return `${deg < 0 ? '-' : ''}${n === 1 ? '' : n}π${den === 1 ? '' : `/${den}`}`;
};
/** Rounds first, so sin(180°) reads 0 and not 1.2e-16. */
const trig = (x: number) => show(Math.round(x * 1e5) / 1e5, '5');
const dms = (deg: number) => {
  const s = Math.round(Math.abs(deg) * 3600);
  return `${deg < 0 ? '-' : ''}${Math.floor(s / 3600).toLocaleString('en-US')}° ${Math.floor((s % 3600) / 60)}′ ${s % 60}″`;
};
const pace = (kmh: number) => (kmh > 0 ? hms(3600 / kmh).replace(/^0:0?/, '') + ' per km' : '—');
const paceMi = (mph: number) => (mph > 0 ? hms(3600 / mph).replace(/^0:0?/, '') + ' per mile' : '—');
const l100 = (kml: number) => (kml > 0 ? `${show(100 / kml, '2')} L/100 km` : '—');
const beaufort = (kn: number) => {
  const lim = [1, 4, 7, 11, 17, 22, 28, 34, 41, 48, 56, 64];
  const names = ['Calm', 'Light air', 'Light breeze', 'Gentle breeze', 'Moderate breeze', 'Fresh breeze', 'Strong breeze', 'Near gale', 'Gale', 'Strong gale', 'Storm', 'Violent storm', 'Hurricane force'];
  const i = lim.findIndex((x) => kn < x);
  const f = i < 0 ? 12 : i;
  return `Force ${f}, ${names[f].toLowerCase()}`;
};
const spoons = (ml: number) => [st('US tablespoons', show(ml / 14.78676478125, '2')), st('US teaspoons', show(ml / 4.92892159375, '2'))];

const HOUSE = [100, 200, 250, 300, 400, 500, 600, 750, 800, 1000, 1200, 1500, 1800, 2000, 2500, 3000, 5000];
const DEFS: Record<string, PairDef> = {
  // ---------------------------------------------------------------- weight
  'kg-to-lbs': {
    a: KG, b: LB, k: 0.45359237, inv: true, start: 70, exact: 'Definition: 1 lb = 0.45359237 kg exactly.',
    tip: 'double the kilograms, then add 10% of that result.',
    vals: [1, 2, 5, 10, 15, 20, 23, 25, 30, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 100, 120, 150],
    col: { title: 'Pounds and ounces', get: (_a, b) => lbOz(b) },
    extra: (a, b) => [st('Pounds and ounces', lbOz(b)), st('Stone and pounds', split(b, 14, 'st', 'lb')), st('Grams', show(a * 1000))],
  },
  'lbs-to-kg': {
    a: LB, b: KG, k: 0.45359237, start: 150, exact: 'Definition: 1 lb = 0.45359237 kg exactly.',
    tip: 'halve the pounds, then take away 10% of that result.',
    vals: [1, 2.5, 5, 10, 15, 20, 25, 35, 45, 50, 70, 100, 110, 120, 130, 140, 150, 160, 180, 200, 225, 250, 300],
    extra: (a, b) => [st('Stone and pounds', split(a, 14, 'st', 'lb')), st('Grams', show(b * 1000))],
  },
  'stone-to-kg': {
    a: ST, b: KG, k: 6.35029318, start: 11, exact: 'Definition: 1 stone = 14 lb = 6.35029318 kg exactly.',
    tip: 'multiply the stone by 6, then add a third of the stone figure.',
    vals: [1, 2, 5, 7, 8, 8.5, 9, 9.5, 10, 10.5, 11, 11.5, 12, 12.5, 13, 14, 15, 16, 18, 20],
    col: { title: 'Pounds', get: (a) => `${show(a * 14)} lb` },
    extra: (a) => [st('Stone and pounds', split(a * 14, 14, 'st', 'lb')), st('Pounds', show(a * 14, '2'))],
  },
  'kg-to-stone': {
    a: KG, b: ST, k: 6.35029318, inv: true, start: 75, exact: 'Definition: 1 stone = 14 lb = 6.35029318 kg exactly.',
    tip: 'divide the kilograms by 6.35, or take 10 stone as 63.5 kg and count from there.',
    vals: [40, 45, 50, 55, 60, 63.5, 65, 70, 75, 80, 85, 90, 95, 100, 110, 120, 130, 150],
    col: { title: 'Stone and pounds', get: (_a, b) => split(b * 14, 14, 'st', 'lb') },
    extra: (_a, b) => [st('Stone and pounds', split(b * 14, 14, 'st', 'lb')), st('Pounds', show(b * 14, '2'))],
  },
  'grams-to-ounces': {
    a: G, b: OZ, k: 28.349523125, inv: true, start: 100, exact: 'Definition: 1 oz (avoirdupois) = 28.349523125 g exactly.',
    tip: 'divide the grams by 28, or use 100 g as about 3.5 oz.',
    vals: [1, 5, 10, 15, 20, 25, 28, 30, 40, 50, 75, 100, 125, 150, 200, 225, 250, 340, 400, 454, 500, 750, 1000],
    extra: (a, b) => [st('Pounds and ounces', lbOz(b / 16)), st('Troy ounces', show(a / 31.1034768, '4'), 'Used for gold and silver')],
  },
  'ounces-to-grams': {
    a: OZ, b: G, k: 28.349523125, start: 8, exact: 'Definition: 1 oz (avoirdupois) = 28.349523125 g exactly.',
    tip: 'multiply the ounces by 28, then add a little: 4 oz is about 113 g.',
    vals: [0.25, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 16, 20, 24, 32, 48],
    extra: (a, b) => [st('Pounds and ounces', lbOz(a / 16)), st('Kilograms', show(b / 1000, '4'))],
  },
  'tons-to-kg': {
    a: TON, b: KG, k: 1, selects: [TONS], start: 1, exact: 'Metric ton = 1,000 kg. US short ton = 2,000 lb. UK long ton = 2,240 lb.',
    vals: [0.1, 0.25, 0.5, 0.75, 1, 1.5, 2, 2.5, 3, 4, 5, 7.5, 10, 15, 20, 25, 40, 50, 100],
    extra: (_a, b) => [st('Pounds', show(b / 0.45359237, '1')), st('Quintals (100 kg)', show(b / 100, '3'))],
  },
  // ---------------------------------------------------------------- length
  'cm-to-inches': {
    a: CM, b: IN, k: 2.54, inv: true, start: 30, exact: 'Definition: 1 in = 2.54 cm exactly.',
    tip: 'multiply by 4 and divide by 10, which lands within 2%.',
    vals: [1, 2, 2.54, 3, 4, 5, 7, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 75, 80, 90, 100, 120, 150],
    col: { title: 'Nearest 1/16 inch', get: (_a, b) => `${inchFraction(b)} in` },
    extra: (_a, b) => [st('Nearest 1/16 in', `${inchFraction(b)} in`), st('Feet and inches', feetInches(b))],
  },
  'inches-to-cm': {
    a: IN, b: CM, k: 2.54, start: 12, exact: 'Definition: 1 in = 2.54 cm exactly.',
    tip: 'multiply by 2.5 and add a touch: 10 in is 25.4 cm.',
    vals: [0.25, 0.5, 1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 15.6, 18, 20, 24, 27, 32, 36, 43, 50, 55, 65],
    extra: (a, b) => [st('Millimetres', show(b * 10, '2')), st('Feet and inches', feetInches(a))],
  },
  'mm-to-inches': {
    a: MM, b: IN, k: 25.4, inv: true, start: 10, exact: 'Definition: 1 in = 25.4 mm exactly.',
    tip: 'divide by 25: 50 mm is just under 2 in.',
    vals: [0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 13, 16, 19, 20, 22, 25, 25.4, 30, 40, 50, 75, 100],
    col: { title: 'Nearest 1/32 inch', get: (_a, b) => `${inchFraction(b, 32)} in` },
    extra: (_a, b) => [st('Nearest 1/32 in', `${inchFraction(b, 32)} in`), st('Nearest 1/64 in', `${inchFraction(b, 64)} in`), st('Thou (mils)', show(b * 1000, '2'))],
  },
  'inches-to-mm': {
    a: IN, b: MM, k: 25.4, start: 0.5, exact: 'Definition: 1 in = 25.4 mm exactly.',
    tip: 'multiply by 25, then add 0.4 mm for each inch.',
    vals: [0.0625, 0.125, 0.1875, 0.25, 0.3125, 0.375, 0.4375, 0.5, 0.5625, 0.625, 0.75, 0.875, 1, 1.25, 1.5, 2, 3, 4, 6, 12],
    col: { title: 'Fraction', get: (a) => `${inchFraction(a, 64)} in` },
    extra: (a, b) => [st('As a fraction', `${inchFraction(a, 64)} in`, 'Nearest 1/64'), st('Centimetres', show(b / 10, '4'))],
  },
  'feet-to-cm': {
    a: FT, b: CM, k: 30.48, start: 5.5, exact: 'Definition: 1 ft = 12 in = 30.48 cm exactly.',
    tip: 'multiply the feet by 30, then add half a centimetre per foot.',
    vals: [0.5, 1, 1.5, 2, 3, 4, 4.5, 5, 5.25, 5.5, 5.75, 6, 6.25, 6.5, 7, 8, 9, 10, 12, 20],
    col: { title: 'Feet and inches', get: (a) => feetInches(a * 12) },
    extra: (a, b) => [st('Feet and inches', feetInches(a * 12)), st('Metres', show(b / 100, '4'))],
  },
  'cm-to-feet': {
    a: CM, b: FT, k: 30.48, inv: true, start: 170, exact: 'Definition: 1 ft = 12 in = 30.48 cm exactly.',
    tip: 'divide by 30, then take off a little: 180 cm is 5.9 ft.',
    vals: [10, 20, 30, 50, 60, 75, 90, 100, 120, 140, 150, 155, 160, 165, 170, 175, 180, 185, 190, 200, 250, 300],
    col: { title: 'Feet and inches', get: (a) => feetInches(a / 2.54) },
    extra: (a) => [st('Feet and inches', feetInches(a / 2.54)), st('Total inches', show(a / 2.54, '2'))],
  },
  'meters-to-feet': {
    a: M, b: FT, k: 0.3048, inv: true, start: 10, exact: 'Definition: 1 ft = 0.3048 m exactly.',
    tip: 'multiply by 3, then add 10% of that result.',
    vals: [0.5, 1, 1.5, 1.8, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 50, 100, 500, 1000],
    col: { title: 'Feet and inches', get: (a) => feetInches(a / 0.0254) },
    extra: (a) => [st('Feet and inches', feetInches(a / 0.0254)), st('Yards', show(a / 0.9144, '3'))],
  },
  'feet-to-meters': {
    a: FT, b: M, k: 0.3048, start: 20, exact: 'Definition: 1 ft = 0.3048 m exactly.',
    tip: 'multiply by 3 and move the decimal point one place left.',
    vals: [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 100, 500, 1000, 5000, 10000],
    extra: (a, b) => [st('Feet and inches', feetInches(a * 12)), st('Centimetres', show(b * 100, '2'))],
  },
  'km-to-miles': {
    a: KM, b: MI, k: 1.609344, inv: true, start: 10, exact: 'Definition: 1 mi = 1.609344 km exactly.',
    tip: 'multiply by 6 and drop one zero: 50 km is about 30 mi.',
    vals: [1, 2, 3, 5, 8, 10, 15, 20, 21.0975, 25, 30, 40, 42.195, 50, 60, 75, 80, 100, 150, 200, 500, 1000],
    extra: (a) => [st('Metres', show(a * 1000)), st('Nautical miles', show(a / 1.852, '3'))],
  },
  'miles-to-km': {
    a: MI, b: KM, k: 1.609344, start: 5, exact: 'Definition: 1 mi = 1.609344 km exactly.',
    tip: 'use neighbouring Fibonacci numbers: 5 mi is about 8 km, 8 mi about 13 km.',
    vals: [0.25, 0.5, 1, 2, 3, 3.1, 4, 5, 6, 8, 10, 13.1, 15, 20, 26.2, 30, 50, 60, 70, 100, 200, 500, 1000],
    extra: (a, b) => [st('Metres', show(b * 1000, '1')), st('Feet', show(a * 5280, '1'))],
  },
  'yards-to-meters': {
    a: YD, b: M, k: 0.9144, start: 100, exact: 'Definition: 1 yd = 3 ft = 0.9144 m exactly.',
    tip: 'take away 10% of the yards, then add back about 1%.',
    vals: [1, 2, 3, 5, 10, 15, 20, 22, 25, 30, 40, 50, 60, 75, 100, 110, 150, 200, 300, 440, 1760],
    extra: (a, b) => [st('Feet', show(a * 3, '2')), st('Centimetres', show(b * 100, '2'))],
  },
  'meters-to-yards': {
    a: M, b: YD, k: 0.9144, inv: true, start: 50, exact: 'Definition: 1 yd = 3 ft = 0.9144 m exactly.',
    tip: 'add 10% to the metres, then take back a little: 100 m is 109.4 yd.',
    vals: [1, 1.5, 2, 2.5, 3, 4, 5, 10, 15, 20, 25, 50, 75, 100, 110, 200, 400, 800, 1000, 1500],
    extra: (a) => [st('Feet', show(a / 0.3048, '2')), st('Inches', show(a / 0.0254, '1'))],
  },
  // ---------------------------------------------------------------- temperature
  'celsius-to-fahrenheit': {
    a: C, b: F, neg: true, start: 37, exact: 'Exact relation: °F = °C × 9/5 + 32.',
    tip: 'double the Celsius value and add 30. It is exact at 10 °C and drifts as you move away.',
    vals: [-40, -20, -10, 0, 5, 10, 15, 20, 22, 25, 30, 35, 37, 38, 39, 40, 60, 100, 160, 180, 200, 220, 250],
    fn: {
      to: (c) => (c * 9) / 5 + 32, from: (f) => ((f - 32) * 5) / 9, min: -273.15, minText: 'Nothing can be colder than absolute zero, -273.15 °C or -459.67 °F.',
      words: 'Multiply the Celsius temperature by 9/5 (1.8), then add 32.', back: 'To go back, subtract 32 from the Fahrenheit value, then multiply by 5/9.',
      steps: (a, b) => [`1. ${show(a, '6')} °C × 1.8 = ${show(a * 1.8, '6')}`, `2. ${show(a * 1.8, '6')} + 32 = ${show(b, '6')}`, `3. So ${show(a, '6')} °C is ${show(b, '6')} °F.`],
    },
    extra: (a) => [st('Kelvin', show(Math.round((a + 273.15) * 100) / 100, '2'))],
  },
  'fahrenheit-to-celsius': {
    a: F, b: C, neg: true, start: 98.6, exact: 'Exact relation: °C = (°F - 32) × 5/9.',
    tip: 'subtract 30, then halve the result.',
    vals: [-40, 0, 20, 32, 40, 50, 60, 68, 70, 72, 75, 80, 90, 97, 98.6, 100, 100.4, 102, 104, 212, 325, 350, 375, 400, 425, 450],
    fn: {
      to: (f) => ((f - 32) * 5) / 9, from: (c) => (c * 9) / 5 + 32, min: -459.67, minText: 'Nothing can be colder than absolute zero, -459.67 °F or -273.15 °C.',
      words: 'Subtract 32 from the Fahrenheit temperature, then multiply by 5/9 (divide by 1.8).', back: 'To go back, multiply the Celsius value by 9/5, then add 32.',
      steps: (a, b) => [`1. ${show(a, '6')} °F - 32 = ${show(a - 32, '6')}`, `2. ${show(a - 32, '6')} × 5 ÷ 9 = ${show(b, '6')}`, `3. So ${show(a, '6')} °F is ${show(b, '6')} °C.`],
    },
    extra: (_a, b) => [st('Kelvin', show(Math.round((b + 273.15) * 100) / 100, '2'))],
  },
  'celsius-to-kelvin': {
    a: C, b: K, neg: true, start: 25, exact: 'Exact relation: K = °C + 273.15.',
    tip: 'add 273 and ignore the 0.15 unless the work is precise.',
    vals: [-273.15, -196, -100, -78.5, -50, -40, -20, 0, 4, 10, 15, 20, 25, 30, 37, 50, 100, 200, 500, 1000, 1500, 5500],
    fn: {
      to: (c) => c + 273.15, from: (k) => k - 273.15, min: -273.15, minText: 'Nothing can be colder than absolute zero, which is 0 K or -273.15 °C.',
      words: 'Add 273.15 to the Celsius temperature.', back: 'To go back, subtract 273.15 from the kelvin value.',
      steps: (a, b) => [`1. ${show(a, '6')} °C + 273.15 = ${show(b, '6')}`, `2. So ${show(a, '6')} °C is ${show(b, '6')} K.`],
    },
    extra: (a) => [st('Fahrenheit', `${show(a * 1.8 + 32, '2')} °F`)],
  },
  // ---------------------------------------------------------------- kitchen
  'grams-to-cups': {
    a: G, b: CUP, k: 1, inv: true, selects: [INGREDIENT, CUP_REL], start: 250, exact: 'Cups measure volume and grams measure weight, so the factor depends on the ingredient you choose.',
    vals: [10, 20, 25, 30, 50, 60, 75, 100, 120, 125, 150, 175, 200, 225, 250, 300, 350, 400, 500, 750, 1000],
    col: { title: 'Nearest 1/8 cup', get: (_a, b) => `${inchFraction(b, 8)} cup` },
    extra: (_a, b) => [st('Nearest 1/8 cup', inchFraction(b, 8)), st('Tablespoons', show(b * 16, '1'), '1/16 of the chosen cup')],
  },
  'cups-to-grams': {
    a: CUP, b: G, k: 1, selects: [INGREDIENT, CUP_REL], start: 1, exact: 'Cups measure volume and grams measure weight, so the factor depends on the ingredient you choose.',
    vals: [0.125, 0.25, 1 / 3, 0.5, 2 / 3, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 3, 3.5, 4, 5, 6],
    extra: (_a, b) => [st('Ounces', show(b / 28.349523125, '2')), st('Kilograms', show(b / 1000, '3'))],
  },
  'cups-to-ml': {
    a: CUP, b: ML, k: 1, selects: [CUP_ML], start: 1, exact: '1 US cup = 8 US fl oz = 236.5882365 ml. A metric cup is 250 ml.',
    vals: [0.125, 0.25, 1 / 3, 0.5, 2 / 3, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5, 6, 8, 10, 16],
    extra: (_a, b) => [...spoons(b), st('US fluid ounces', show(b / 29.5735295625, '2'))],
  },
  'ml-to-cups': {
    a: ML, b: CUP, k: 1, inv: true, selects: [CUP_ML], start: 500, exact: '1 US cup = 8 US fl oz = 236.5882365 ml. A metric cup is 250 ml.',
    vals: [15, 30, 50, 60, 75, 80, 100, 120, 125, 150, 175, 180, 200, 237, 250, 300, 350, 400, 500, 600, 750, 1000],
    col: { title: 'Nearest 1/8 cup', get: (_a, b) => `${inchFraction(b, 8)} cup` },
    extra: (a, b) => [st('Nearest 1/8 cup', inchFraction(b, 8)), ...spoons(a)],
  },
  'tablespoons-to-ml': {
    a: TBSP, b: ML, k: 1, selects: [SPOON_TBSP], start: 2, exact: '1 US tbsp = 14.78676478125 ml. Metric spoons are 15 ml, Australian ones 20 ml.',
    tip: 'multiply by 15 for US and metric spoons, or by 20 for Australian ones.',
    vals: [0.25, 0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 20, 32],
    extra: (_a, b) => [st('US teaspoons', show(b / 4.92892159375, '2')), st('US cups', show(b / US_CUP, '3'))],
  },
  'teaspoons-to-ml': {
    a: TSP, b: ML, k: 1, selects: [SPOON_TSP], start: 1, exact: '1 US tsp = 4.92892159375 ml. A metric teaspoon is 5 ml.',
    tip: 'multiply by 5.',
    vals: [0.125, 0.25, 0.5, 0.75, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10, 12, 24, 48],
    extra: (_a, b) => [st('US tablespoons', show(b / 14.78676478125, '3')), st('US cups', show(b / US_CUP, '4'))],
  },
  'ounces-to-ml': {
    a: FLOZ, b: ML, k: 1, selects: [FL], start: 8, exact: '1 US fl oz = 29.5735295625 ml. 1 UK fl oz = 28.4130625 ml.',
    tip: 'multiply by 30.',
    vals: [0.5, 1, 1.5, 2, 3, 3.4, 4, 5, 6, 8, 10, 12, 16, 17, 20, 24, 32, 40, 64, 128],
    extra: (_a, b) => [st('US cups', show(b / US_CUP, '3')), st('Litres', show(b / 1000, '4'))],
  },
  'ml-to-ounces': {
    a: ML, b: FLOZ, k: 1, inv: true, selects: [FL], start: 250, exact: '1 US fl oz = 29.5735295625 ml. 1 UK fl oz = 28.4130625 ml.',
    tip: 'divide by 30.',
    vals: [5, 10, 15, 20, 30, 40, 50, 60, 75, 90, 100, 120, 125, 150, 180, 200, 240, 250, 300, 330, 350, 473, 500, 750, 1000],
    extra: (a) => [st('US cups', show(a / US_CUP, '3')), st('Litres', show(a / 1000, '4'))],
  },
  'liters-to-gallons': {
    a: L, b: GAL, k: 1, inv: true, selects: [GALLON], start: 20, exact: '1 US gallon = 3.785411784 L. 1 UK gallon = 4.54609 L. Both are exact.',
    tip: 'divide by 4, then add about 5% for US gallons.',
    vals: [1, 2, 3, 3.785, 4, 5, 8, 10, 15, 20, 25, 30, 40, 45, 50, 60, 75, 100, 150, 200, 500, 1000],
    extra: (a) => [st('US quarts', show(a / 0.946352946, '3')), st('US pints', show(a / 0.473176473, '3'))],
  },
  'gallons-to-liters': {
    a: GAL, b: L, k: 1, selects: [GALLON], start: 5, exact: '1 US gallon = 3.785411784 L. 1 UK gallon = 4.54609 L. Both are exact.',
    tip: 'multiply by 4, then take off about 5% for US gallons.',
    vals: [0.25, 0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 55, 100],
    extra: (_a, b) => [st('Millilitres', show(b * 1000, '1')), st('Weight as water', `${show(b, '1')} kg`, 'About 1 kg per litre')],
  },
  // ---------------------------------------------------------------- area
  'sqft-to-sqm': {
    a: SQFT, b: SQM, k: 0.09290304, start: 1000, exact: 'Definition: 1 sq ft = 0.3048 m × 0.3048 m = 0.09290304 sq m exactly.',
    tip: 'divide by 11, then add a little: 1,100 sq ft is about 102 sq m.', vals: HOUSE,
    extra: (a, b) => [st('Square yards (gaj)', show(a / 9, '2')), st('Square room, each side', `${show(Math.sqrt(b), '2')} m`)],
  },
  'sqm-to-sqft': {
    a: SQM, b: SQFT, k: 0.09290304, inv: true, start: 100, exact: 'Definition: 1 sq ft = 0.09290304 sq m exactly.',
    tip: 'multiply by 11, then take off about 2%.',
    vals: [1, 5, 10, 12, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100, 120, 150, 200, 250, 500, 1000],
    extra: (a, b) => [st('Square yards (gaj)', show(b / 9, '2')), st('Square room, each side', `${show(Math.sqrt(b), '2')} ft`)],
  },
  'acre-to-sqft': {
    a: ACRE, b: SQFT, k: 43560, start: 1, exact: 'Definition: 1 acre = 43,560 sq ft exactly (4,840 sq yd).',
    tip: 'multiply by 44,000 for a figure about 1% high.',
    vals: [0.1, 0.125, 0.2, 0.25, 0.33, 0.5, 0.75, 1, 1.5, 2, 2.5, 3, 4, 5, 10, 20, 40, 50, 100],
    extra: (a, b) => [st('Square yards (gaj)', show(b / 9, '1')), st('Square plot, each side', `${show(Math.sqrt(b), '1')} ft`), st('Hectares', show(a * 0.40468564224, '4'))],
  },
  'sqft-to-acre': {
    a: SQFT, b: ACRE, k: 43560, inv: true, start: 10000, exact: 'Definition: 1 acre = 43,560 sq ft exactly.',
    tip: 'treat 4,400 sq ft as a tenth of an acre.',
    vals: [1000, 1200, 2400, 4356, 5000, 6000, 7500, 8000, 10000, 10890, 12000, 15000, 20000, 21780, 25000, 30000, 43560, 50000, 87120, 100000, 500000],
    extra: (a, b) => [st('Square yards (gaj)', show(a / 9, '1')), st('Hectares', show(b * 0.40468564224, '5')), st('Cents', show(b * 100, '2'), '100 cents per acre, South India')],
  },
  'acre-to-hectare': {
    a: ACRE, b: HA, k: 0.40468564224, start: 5, exact: 'Definition: 1 acre = 4,046.8564224 sq m = 0.40468564224 ha exactly.',
    tip: 'multiply by 0.4.',
    vals: [0.25, 0.5, 1, 2, 2.5, 3, 4, 5, 6, 8, 10, 15, 20, 25, 40, 50, 100, 200, 500, 640, 1000],
    extra: (a, b) => [st('Square metres', show(b * 10000, '1')), st('Square feet', show(a * 43560, '1'))],
  },
  'hectare-to-acre': {
    a: HA, b: ACRE, k: 0.40468564224, inv: true, start: 1, exact: 'Definition: 1 acre = 0.40468564224 ha exactly, and 1 ha = 10,000 sq m.',
    tip: 'multiply by 2.5, then take off about 1%.',
    vals: [0.1, 0.25, 0.4, 0.5, 1, 1.5, 2, 3, 4, 5, 8, 10, 15, 20, 25, 50, 75, 100, 250, 500, 1000],
    extra: (a, b) => [st('Square metres', show(a * 10000)), st('Square feet', show(b * 43560, '1'))],
  },
  // ---------------------------------------------------------------- speed
  'kmh-to-mph': {
    a: KMH, b: MPH, k: 1.609344, inv: true, start: 100, exact: 'Definition: 1 mph = 1.609344 km/h exactly.',
    tip: 'multiply by 6 and drop the last digit.',
    vals: [5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 160, 180, 200, 250, 300],
    extra: (a, b) => [st('Metres per second', show(a / 3.6, '3')), st('Running pace', pace(a), paceMi(b))],
  },
  'mph-to-kmh': {
    a: MPH, b: KMH, k: 1.609344, start: 60, exact: 'Definition: 1 mph = 1.609344 km/h exactly.',
    tip: 'add 60% to the mph figure: 50 mph is about 80 km/h.',
    vals: [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 90, 100, 120, 155, 200],
    extra: (a, b) => [st('Metres per second', show(b / 3.6, '3')), st('Running pace', paceMi(a), pace(b))],
  },
  'knots-to-kmh': {
    a: KN, b: KMH, k: 1.852, start: 20, exact: 'Definition: 1 knot = 1 nautical mile per hour = 1.852 km/h exactly.',
    tip: 'double the knots, then take off about 7%.',
    vals: [1, 3, 5, 7, 10, 12, 15, 18, 20, 22, 25, 30, 34, 40, 48, 50, 64, 75, 100, 150, 250, 480],
    col: { title: 'Beaufort wind force', get: (a) => beaufort(a) },
    extra: (a, b) => [st('Miles per hour', show(b / 1.609344, '2')), st('As a wind speed', beaufort(a))],
  },
  'mps-to-kmh': {
    a: MPS, b: KMH, k: 3.6, start: 10, exact: 'Exact factor: 3,600 seconds per hour ÷ 1,000 metres per kilometre = 3.6.',
    tip: 'multiply by 4, then take off 10%.',
    vals: [0.5, 1, 1.4, 2, 3, 4, 5, 6, 8, 10, 12, 12.42, 15, 20, 25, 30, 40, 50, 100, 340, 343],
    extra: (a) => [st('Miles per hour', show((a * 3.6) / 1.609344, '2')), st('Knots', show((a * 3.6) / 1.852, '2'))],
  },
  // ---------------------------------------------------------------- pressure
  'psi-to-bar': {
    a: PSI, b: BAR, k: 0.0689475729316836, start: 32, exact: '1 psi = 6,894.757293 Pa and 1 bar = 100,000 Pa.',
    tip: 'divide by 15 and add a little: 30 psi is about 2.07 bar.',
    vals: [1, 5, 10, 14.5, 15, 20, 25, 28, 30, 32, 33, 35, 36, 40, 45, 50, 60, 80, 100, 120, 150, 1000, 3000],
    extra: (_a, b) => [st('Kilopascals', show(b * 100, '2')), st('kgf/cm²', show(b / 0.980665, '3'))],
  },
  'bar-to-psi': {
    a: BAR, b: PSI, k: 0.0689475729316836, inv: true, start: 2.2, exact: '1 bar = 100,000 Pa and 1 psi = 6,894.757293 Pa.',
    tip: 'multiply by 15, then take off about 3%.',
    vals: [0.5, 1, 1.5, 1.8, 2, 2.1, 2.2, 2.3, 2.4, 2.5, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20, 100, 200, 300],
    extra: (a) => [st('Kilopascals', show(a * 100, '2')), st('kgf/cm²', show(a / 0.980665, '3'))],
  },
  'pascal-to-psi': {
    a: PA, b: PSI, k: 6894.757293168361, inv: true, start: 101325, exact: '1 psi = 6,894.757293 Pa (one pound-force on one square inch).',
    tip: 'divide by 7,000 for a figure about 1.5% low.',
    vals: [1, 100, 500, 1000, 2500, 5000, 6894.76, 10000, 20000, 50000, 100000, 101325, 150000, 200000, 220000, 250000, 300000, 500000, 700000, 1000000, 10000000],
    extra: (a) => [st('Kilopascals', show(a / 1000, '4')), st('Megapascals', show(a / 1e6, '6')), st('Bar', show(a / 1e5, '5'))],
  },
  'atm-to-bar': {
    a: ATM, b: BAR, k: 1.01325, start: 1, exact: 'Definition: 1 atm = 101,325 Pa = 1.01325 bar exactly.',
    tip: 'treat them as equal; the gap is only 1.3%.',
    vals: [0.1, 0.25, 0.5, 0.75, 0.9, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 20, 50, 100, 200],
    extra: (a) => [st('Kilopascals', show(a * 101.325, '3')), st('psi', show(a * 14.695948775514, '3')), st('mmHg (torr)', show(a * 760, '2'))],
  },
  // ---------------------------------------------------------------- energy and power
  'joules-to-calories': {
    a: J, b: CAL, k: 1, inv: true, selects: [CALORIE], start: 1000, exact: '1 thermochemical calorie = 4.184 J exactly. 1 food Calorie = 1 kcal = 4,184 J.',
    tip: 'divide by 4 for small calories, which gives a figure about 5% high. For food Calories, divide by 4,000.',
    vals: [1, 4.184, 10, 50, 100, 250, 500, 1000, 2000, 4184, 5000, 8400, 10000, 20000, 50000, 100000, 500000, 1000000],
    extra: (a) => [st('Kilojoules', show(a / 1000, '4')), st('Food Calories (kcal)', show(a / 4184, '4'))],
  },
  'calories-to-joules': {
    a: CAL, b: J, k: 1, selects: [CALORIE], start: 100, exact: '1 thermochemical calorie = 4.184 J exactly. 1 food Calorie = 1 kcal = 4,184 J.',
    tip: 'multiply small calories by 4, then add about 5%. The same sum on food Calories gives kilojoules.',
    vals: [1, 2, 5, 10, 25, 50, 100, 150, 200, 250, 300, 400, 500, 750, 1000, 1500, 2000, 2500],
    extra: (_a, b) => [st('Kilojoules', show(b / 1000, '4')), st('Watt hours', show(b / 3600, '4'))],
  },
  'kwh-to-joules': {
    a: KWH, b: J, k: 3600000, start: 1, exact: 'Exact factor: 1,000 W × 3,600 s = 3,600,000 J.',
    vals: [0.001, 0.01, 0.1, 0.25, 0.5, 1, 1.5, 2, 3, 5, 10, 15, 20, 30, 50, 75, 100, 500, 1000],
    col: { title: 'Megajoules', get: (a) => `${show(a * 3.6)} MJ` },
    extra: (a) => [st('Megajoules', show(a * 3.6, '4')), st('BTU', show(a * 3412.14163312794, '1')), st('Food Calories', show((a * 3600000) / 4184, '1'))],
  },
  'hp-to-kw': {
    a: HP, b: KW, k: 1, selects: [HORSE], start: 100, exact: 'Mechanical hp = 550 ft·lbf/s = 0.7457 kW. Metric hp (PS) = 75 kgf·m/s = 0.73549875 kW.',
    tip: 'take three quarters of the horsepower.',
    vals: [0.5, 1, 1.5, 2, 3, 5, 7.5, 10, 15, 20, 25, 50, 75, 100, 120, 150, 200, 250, 300, 400, 500, 1000],
    extra: (_a, b) => [st('Watts', show(b * 1000, '1')), st('Metric hp (PS)', show(b / 0.73549875, '2'))],
  },
  'kw-to-hp': {
    a: KW, b: HP, k: 1, inv: true, selects: [HORSE], start: 75, exact: 'Mechanical hp = 0.7457 kW. Metric hp (PS) = 0.73549875 kW.',
    tip: 'add a third to the kilowatts.',
    vals: [0.37, 0.55, 0.75, 1, 1.1, 1.5, 2.2, 3.7, 5.5, 7.5, 11, 15, 22, 30, 50, 75, 100, 110, 150, 200, 300, 500],
    extra: (a) => [st('Watts', show(a * 1000)), st('Metric hp (PS)', show(a / 0.73549875, '2'))],
  },
  'btu-to-kwh': {
    a: BTU, b: KWH, k: 3412.14163312794, inv: true, start: 12000, exact: '1 kWh = 3,412.1416 BTU, using the International Table BTU of 1,055.05585262 J.',
    tip: 'divide by 3,400.',
    vals: [100, 500, 1000, 3412, 5000, 6000, 8000, 9000, 10000, 12000, 15000, 18000, 20000, 24000, 30000, 36000, 48000, 60000, 100000],
    extra: (a, b) => [st('Megajoules', show(b * 3.6, '3')), st('Tons of cooling', show(a / 12000, '3'), 'If the figure is BTU per hour'), st('Therms', show(a / 100000, '5'))],
  },
  'nm-to-ftlb': {
    a: NM, b: FTLB, k: 1.3558179483314004, inv: true, start: 110, exact: '1 ft·lb (pound-force foot) = 1.3558179483 N·m.',
    tip: 'take three quarters of the newton metres.',
    vals: [1, 5, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80, 90, 100, 110, 120, 140, 150, 200, 250, 300, 400, 500],
    extra: (a, b) => [st('Inch-pounds', show(b * 12, '2')), st('kgf·m', show(a / 9.80665, '3'))],
  },
  // ---------------------------------------------------------------- data
  'mb-to-gb': {
    a: MB, b: GB, k: 1, inv: true, selects: [DATA], start: 1500, exact: 'Decimal: 1 GB = 1,000 MB. Binary: 1 GiB = 1,024 MiB, which Windows also labels GB.',
    vals: [1, 10, 50, 100, 128, 200, 250, 256, 500, 512, 700, 750, 1000, 1024, 1500, 2000, 2048, 4096, 5000, 8192, 10000],
    extra: (a) => [st('Decimal result', `${show(a / 1000, '6')} GB`), st('Binary result', `${show(a / 1024, '6')} GiB`)],
  },
  'gb-to-tb': {
    a: GB, b: TB, k: 1, inv: true, selects: [DATA], start: 500, exact: 'Decimal: 1 TB = 1,000 GB. Binary: 1 TiB = 1,024 GiB, which Windows also labels TB.',
    vals: [1, 10, 50, 64, 100, 120, 128, 240, 256, 480, 500, 512, 750, 1000, 1024, 2000, 2048, 4000, 5000, 8000, 10000],
    extra: (a) => [st('Decimal result', `${show(a / 1000, '6')} TB`), st('Binary result', `${show(a / 1024, '6')} TiB`)],
  },
  'kb-to-mb': {
    a: KB, b: MB, k: 1, inv: true, selects: [DATA], start: 500, exact: 'Decimal: 1 MB = 1,000 KB. Binary: 1 MiB = 1,024 KiB, which Windows also labels MB.',
    vals: [1, 10, 20, 50, 100, 150, 200, 250, 300, 500, 512, 750, 1000, 1024, 2000, 2048, 5000, 5120, 10000, 10240, 25600],
    extra: (a) => [st('Decimal result', `${show(a / 1000, '6')} MB`), st('Binary result', `${show(a / 1024, '6')} MiB`)],
  },
  'mbps-to-mbs': {
    a: MBPS, b: MBS, k: 8, inv: true, start: 100, exact: 'Exact factor: 1 byte = 8 bits, so 8 Mbps = 1 MB/s.',
    vals: [1, 2, 5, 8, 10, 16, 20, 25, 30, 40, 50, 75, 100, 150, 200, 300, 500, 1000, 2500, 10000],
    col: { title: 'Time for a 1 GB file', get: (_a, b) => (b > 0 ? hms(1000 / b) : '—') },
    extra: (_a, b) => [st('1 GB download', b > 0 ? hms(1000 / b) : '—', 'h:mm:ss at full speed'), st('50 GB game', b > 0 ? hms(50000 / b) : '—', 'h:mm:ss at full speed'), st('Data per hour', `${show(b * 3.6, '2')} GB`)],
  },
  // ---------------------------------------------------------------- time
  'minutes-to-hours': {
    a: MIN, b: HR, k: 60, inv: true, start: 135, exact: 'Exact: 1 hour = 60 minutes.',
    vals: [1, 5, 6, 10, 15, 20, 30, 40, 45, 50, 60, 75, 90, 100, 120, 135, 150, 180, 200, 240, 300, 480, 500, 600, 1000, 1440],
    col: { title: 'Hours and minutes', get: (a) => hm(a) },
    extra: (a) => [st('Hours and minutes', hm(a)), st('Days, hours, minutes', dhm(a))],
  },
  'hours-to-minutes': {
    a: HR, b: MIN, k: 60, start: 2.5, exact: 'Exact: 1 hour = 60 minutes.',
    vals: [0.1, 0.25, 0.3, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 3.5, 4, 5, 6, 7.5, 8, 9, 10, 12, 24, 40, 48],
    col: { title: 'Hours and minutes', get: (a) => hm(a * 60) },
    extra: (a) => [st('Hours and minutes', hm(a * 60)), st('Seconds', show(a * 3600))],
  },
  'seconds-to-hours': {
    a: SEC, b: HR, k: 3600, inv: true, start: 5400, exact: 'Exact: 1 hour = 60 × 60 = 3,600 seconds.',
    vals: [30, 60, 120, 300, 600, 900, 1000, 1200, 1800, 2700, 3600, 5000, 5400, 7200, 10000, 10800, 14400, 18000, 28800, 36000, 43200, 86400, 100000],
    col: { title: 'h:mm:ss', get: (a) => hms(a) },
    extra: (a) => [st('h:mm:ss', hms(a)), st('Minutes', show(a / 60, '3'))],
  },
  'days-to-weeks': {
    a: DAY, b: WK, k: 7, inv: true, start: 45, exact: 'Exact: 1 week = 7 days.',
    vals: [1, 3, 5, 7, 10, 14, 15, 20, 21, 25, 28, 30, 40, 42, 45, 50, 60, 75, 90, 100, 120, 180, 280, 365],
    col: { title: 'Weeks and days', get: (a) => split(a, 7, 'wk', 'd', 0) },
    extra: (a) => [st('Weeks and days', split(a, 7, 'weeks', 'days', 0)), st('Working days', show((a / 7) * 5, '1'), 'At 5 days a week')],
  },
  'weeks-to-months': {
    a: WK, b: MO, k: 1, inv: true, selects: [MONTH], start: 12, exact: 'The average Gregorian month is 365.2425 ÷ 12 = 30.436875 days, or 4.348 weeks.',
    vals: [1, 2, 3, 4, 5, 6, 8, 9, 10, 12, 13, 14, 16, 18, 20, 24, 26, 28, 30, 32, 36, 38, 40, 42, 52],
    extra: (a) => [st('Days', show(a * 7, '1')), st('Years', show((a * 7) / 365.2425, '3'))],
  },
  // ---------------------------------------------------------------- angle and rotation
  'degrees-to-radians': {
    a: DEG, b: RAD, k: Math.PI / 180, neg: true, start: 45, exact: 'Exact relation: 180° = π radians.',
    tip: 'divide by 57.3.',
    vals: [1, 5, 10, 15, 18, 20, 30, 36, 45, 57.3, 60, 72, 75, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330, 360],
    col: { title: 'In terms of π', get: (a) => piText(a) },
    extra: (a) => [st('In terms of π', piText(a)), st('Turns', show(a / 360, '5')), st('sin / cos', `${trig(Math.sin((a * Math.PI) / 180))} / ${trig(Math.cos((a * Math.PI) / 180))}`)],
  },
  'radians-to-degrees': {
    a: RAD, b: DEG, k: Math.PI / 180, inv: true, neg: true, start: 1, exact: 'Exact relation: π radians = 180°.',
    tip: 'multiply by 57.3.',
    vals: [0.01, 0.1, 0.25, 0.5, Math.PI / 6, Math.PI / 4, 1, Math.PI / 3, 1.5, Math.PI / 2, 2, (2 * Math.PI) / 3, 2.5, 3, Math.PI, 4, (3 * Math.PI) / 2, 5, 6, 2 * Math.PI, 10],
    extra: (a, b) => [st('Degrees, minutes, seconds', dms(b)), st('Turns', show(a / (2 * Math.PI), '5')), st('Within one turn', `${show(((b % 360) + 360) % 360, '4')}°`)],
  },
  'rpm-to-rads': {
    a: RPM, b: RADS, k: Math.PI / 30, neg: true, start: 1500, exact: 'Exact relation: 1 rpm = 2π ÷ 60 rad/s.',
    tip: 'divide by 10, then add about 5%.',
    vals: [1, 10, 33.333, 45, 60, 100, 120, 300, 500, 750, 1000, 1200, 1440, 1500, 1800, 2000, 2880, 3000, 3600, 5000, 6000, 7200, 10000],
    extra: (a) => [st('Revolutions per second (Hz)', show(a / 60, '4')), st('Time for one turn', a ? `${show(60000 / Math.abs(a), '3')} ms` : '—'), st('Degrees per second', show(a * 6, '2'))],
  },
  // ---------------------------------------------------------------- fuel economy
  'mpg-to-kml': {
    a: MPG, b: KML, k: 1, selects: [MPG_GAL], start: 30, exact: '1 mpg (US) = 0.425144 km/L. 1 mpg (UK) = 0.354006 km/L.',
    tip: 'for US mpg, multiply by 0.4 and add a little.',
    vals: [10, 12, 15, 18, 20, 22, 25, 28, 30, 32, 35, 38, 40, 45, 50, 55, 60, 70, 80, 100],
    col: { title: 'Litres per 100 km', get: (_a, b) => l100(b) },
    extra: (_a, b) => [st('Litres per 100 km', l100(b)), st('Fuel for 500 km', b > 0 ? `${show(500 / b, '1')} L` : '—')],
  },
  'kml-to-mpg': {
    a: KML, b: MPG, k: 1, inv: true, selects: [MPG_GAL], start: 18, exact: '1 km/L = 2.352146 mpg (US) = 2.824809 mpg (UK).',
    tip: 'for US mpg, multiply by 2.35.',
    vals: [5, 6, 8, 10, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 24, 25, 28, 30, 40, 45, 50, 60],
    col: { title: 'Litres per 100 km', get: (a) => l100(a) },
    extra: (a) => [st('Litres per 100 km', l100(a)), st('Fuel for 500 km', a > 0 ? `${show(500 / a, '1')} L` : '—')],
  },
};

export const UNIT_SLUGS = Object.keys(DEFS);
const map: Record<string, ToolMount> = {};
for (const [slug, def] of Object.entries(DEFS)) map[slug] = pairTool(slug, def);
export default map;
