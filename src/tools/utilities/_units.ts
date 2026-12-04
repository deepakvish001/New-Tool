/** Unit definitions shared by the unit converter hub and the single-category converters. */
import type { Unit } from '../../lib/factories';

export interface UnitX extends Unit {
  /** Extra names for the quick "5 ft to cm" parser (lowercase). */
  aliases?: string[];
}
export interface UnitCategory {
  id: string;
  label: string;
  units: UnitX[];
  from: string;
  to: string;
  value?: number;
  common?: [string, string][];
}

const u = (id: string, label: string, factor: number, aliases: string[] = []): UnitX => ({ id, label, factor, aliases });

export const LENGTH: UnitCategory = {
  id: 'length',
  label: 'Length',
  from: 'm',
  to: 'ft',
  units: [
    u('nm', 'Nanometres (nm)', 1e-9, ['nanometer', 'nanometers', 'nanometre', 'nanometres']),
    u('um', 'Micrometres (µm)', 1e-6, ['µm', 'micron', 'microns', 'micrometer', 'micrometers']),
    u('mm', 'Millimetres (mm)', 0.001, ['millimeter', 'millimeters', 'millimetre', 'millimetres']),
    u('cm', 'Centimetres (cm)', 0.01, ['centimeter', 'centimeters', 'centimetre', 'centimetres']),
    u('m', 'Metres (m)', 1, ['meter', 'meters', 'metre', 'metres']),
    u('km', 'Kilometres (km)', 1000, ['kilometer', 'kilometers', 'kilometre', 'kilometres', 'kms']),
    u('in', 'Inches (in)', 0.0254, ['inch', 'inches', '"']),
    u('ft', 'Feet (ft)', 0.3048, ['foot', 'feet', "'"]),
    u('yd', 'Yards (yd)', 0.9144, ['yard', 'yards']),
    u('mi', 'Miles (mi)', 1609.344, ['mile', 'miles']),
    u('nmi', 'Nautical miles (nmi)', 1852, ['nautical mile', 'nautical miles', 'nm (nautical)']),
    u('mil', 'Mils / thou (mil)', 0.0000254, ['thou', 'mils']),
    u('ly', 'Light-years (ly)', 9.4607304725808e15, ['light year', 'light years', 'lightyear']),
  ],
  common: [
    ['cm', 'in'],
    ['ft', 'm'],
    ['km', 'mi'],
    ['in', 'mm'],
  ],
};

export const MASS: UnitCategory = {
  id: 'mass',
  label: 'Weight',
  from: 'kg',
  to: 'lb',
  units: [
    u('ug', 'Micrograms (µg)', 1e-9, ['µg', 'mcg', 'microgram', 'micrograms']),
    u('mg', 'Milligrams (mg)', 1e-6, ['milligram', 'milligrams']),
    u('g', 'Grams (g)', 0.001, ['gram', 'grams', 'gm', 'gms']),
    u('kg', 'Kilograms (kg)', 1, ['kilogram', 'kilograms', 'kilo', 'kilos', 'kgs']),
    u('t', 'Metric tonnes (t)', 1000, ['tonne', 'tonnes', 'metric ton', 'metric tons']),
    u('ct', 'Carats (ct)', 0.0002, ['carat', 'carats']),
    u('gr', 'Grains (gr)', 0.00006479891, ['grain', 'grains']),
    u('oz', 'Ounces (oz)', 0.028349523125, ['ounce', 'ounces']),
    u('ozt', 'Troy ounces (oz t)', 0.0311034768, ['troy ounce', 'troy ounces']),
    u('lb', 'Pounds (lb)', 0.45359237, ['pound', 'pounds', 'lbs']),
    u('st', 'Stones (st)', 6.35029318, ['stone', 'stones']),
    u('ston', 'US short tons (ton)', 907.18474, ['short ton', 'short tons', 'us ton', 'ton', 'tons']),
    u('lton', 'UK long tons (ton)', 1016.0469088, ['long ton', 'long tons', 'uk ton']),
  ],
  common: [
    ['kg', 'lb'],
    ['g', 'oz'],
    ['st', 'kg'],
    ['oz', 'g'],
  ],
};

export const TEMPERATURE: UnitCategory = {
  id: 'temperature',
  label: 'Temperature',
  from: 'c',
  to: 'f',
  value: 25,
  units: [
    { id: 'c', label: 'Celsius (°C)', toBase: (v) => v, fromBase: (v) => v, aliases: ['°c', 'celsius', 'centigrade', 'degc', 'deg c'] },
    { id: 'f', label: 'Fahrenheit (°F)', toBase: (v) => ((v - 32) * 5) / 9, fromBase: (v) => (v * 9) / 5 + 32, aliases: ['°f', 'fahrenheit', 'degf', 'deg f'] },
    { id: 'k', label: 'Kelvin (K)', toBase: (v) => v - 273.15, fromBase: (v) => v + 273.15, aliases: ['kelvin', 'kelvins'] },
    { id: 'r', label: 'Rankine (°R)', toBase: (v) => ((v - 491.67) * 5) / 9, fromBase: (v) => ((v + 273.15) * 9) / 5, aliases: ['°r', 'rankine'] },
  ],
  common: [
    ['c', 'f'],
    ['f', 'c'],
    ['c', 'k'],
  ],
};

export const AREA: UnitCategory = {
  id: 'area',
  label: 'Area',
  from: 'm2',
  to: 'ft2',
  units: [
    u('mm2', 'Square millimetres (mm²)', 1e-6, ['mm²', 'sq mm', 'square millimeter', 'square millimeters']),
    u('cm2', 'Square centimetres (cm²)', 1e-4, ['cm²', 'sq cm', 'square centimeter', 'square centimeters']),
    u('m2', 'Square metres (m²)', 1, ['m²', 'sq m', 'sqm', 'square meter', 'square meters', 'square metre', 'square metres']),
    u('ha', 'Hectares (ha)', 10000, ['hectare', 'hectares']),
    u('km2', 'Square kilometres (km²)', 1e6, ['km²', 'sq km', 'square kilometer', 'square kilometers']),
    u('in2', 'Square inches (in²)', 0.00064516, ['in²', 'sq in', 'square inch', 'square inches']),
    u('ft2', 'Square feet (ft²)', 0.09290304, ['ft²', 'sq ft', 'sqft', 'square foot', 'square feet']),
    u('yd2', 'Square yards (yd²)', 0.83612736, ['yd²', 'sq yd', 'square yard', 'square yards', 'gaj']),
    u('ac', 'Acres (ac)', 4046.8564224, ['acre', 'acres']),
    u('mi2', 'Square miles (mi²)', 2589988.110336, ['mi²', 'sq mi', 'square mile', 'square miles']),
  ],
  common: [
    ['m2', 'ft2'],
    ['ac', 'ha'],
    ['ft2', 'm2'],
  ],
};

export const VOLUME: UnitCategory = {
  id: 'volume',
  label: 'Volume',
  from: 'l',
  to: 'galus',
  units: [
    u('ml', 'Millilitres (mL)', 1e-3, ['milliliter', 'milliliters', 'millilitre', 'millilitres', 'cc', 'cm3', 'cm³']),
    u('l', 'Litres (L)', 1, ['liter', 'liters', 'litre', 'litres', 'ltr']),
    u('m3', 'Cubic metres (m³)', 1000, ['m³', 'cubic meter', 'cubic meters', 'cubic metre', 'cubic metres', 'cbm']),
    u('tsp', 'US teaspoons (tsp)', 0.00492892159375, ['teaspoon', 'teaspoons']),
    u('tbsp', 'US tablespoons (tbsp)', 0.01478676478125, ['tablespoon', 'tablespoons']),
    u('flozus', 'US fluid ounces (fl oz)', 0.0295735295625, ['fl oz', 'floz', 'fluid ounce', 'fluid ounces', 'us fl oz']),
    u('cupus', 'US cups (cup)', 0.2365882365, ['cup', 'cups']),
    u('ptus', 'US pints (pt)', 0.473176473, ['pint', 'pints', 'pt']),
    u('qtus', 'US quarts (qt)', 0.946352946, ['quart', 'quarts', 'qt']),
    u('galus', 'US gallons (gal)', 3.785411784, ['gallon', 'gallons', 'gal', 'us gallon', 'us gallons']),
    u('flozuk', 'UK fluid ounces (fl oz)', 0.0284130625, ['uk fl oz', 'imperial fluid ounce']),
    u('ptuk', 'UK pints (pt)', 0.56826125, ['uk pint', 'uk pints', 'imperial pint']),
    u('galuk', 'UK gallons (gal)', 4.54609, ['uk gallon', 'uk gallons', 'imperial gallon', 'imperial gallons']),
    u('in3', 'Cubic inches (in³)', 0.016387064, ['in³', 'cubic inch', 'cubic inches']),
    u('ft3', 'Cubic feet (ft³)', 28.316846592, ['ft³', 'cubic foot', 'cubic feet', 'cu ft']),
    u('bbl', 'Oil barrels (bbl)', 158.987294928, ['barrel', 'barrels']),
  ],
  common: [
    ['l', 'galus'],
    ['ml', 'flozus'],
    ['cupus', 'ml'],
  ],
};

export const SPEED: UnitCategory = {
  id: 'speed',
  label: 'Speed',
  from: 'kmh',
  to: 'mph',
  value: 100,
  units: [
    u('ms', 'Metres per second (m/s)', 1, ['m/s', 'mps', 'meters per second']),
    u('kmh', 'Kilometres per hour (km/h)', 1 / 3.6, ['km/h', 'kph', 'kmph', 'km per hour']),
    u('mph', 'Miles per hour (mph)', 0.44704, ['mi/h', 'miles per hour']),
    u('kn', 'Knots (kn)', 1852 / 3600, ['knot', 'knots', 'kt']),
    u('fts', 'Feet per second (ft/s)', 0.3048, ['ft/s', 'fps', 'feet per second']),
    u('mach', 'Mach (at 20 °C)', 343, ['mach']),
    u('c', 'Speed of light (c)', 299792458, ['speed of light']),
  ],
  common: [
    ['kmh', 'mph'],
    ['ms', 'kmh'],
    ['kn', 'kmh'],
  ],
};

export const TIME: UnitCategory = {
  id: 'time',
  label: 'Time',
  from: 'h',
  to: 'min',
  units: [
    u('ns', 'Nanoseconds (ns)', 1e-9, ['nanosecond', 'nanoseconds']),
    u('us', 'Microseconds (µs)', 1e-6, ['µs', 'microsecond', 'microseconds']),
    u('ms', 'Milliseconds (ms)', 1e-3, ['millisecond', 'milliseconds']),
    u('s', 'Seconds (s)', 1, ['sec', 'secs', 'second', 'seconds']),
    u('min', 'Minutes (min)', 60, ['minute', 'minutes', 'mins']),
    u('h', 'Hours (h)', 3600, ['hr', 'hrs', 'hour', 'hours']),
    u('d', 'Days (d)', 86400, ['day', 'days']),
    u('wk', 'Weeks (wk)', 604800, ['week', 'weeks']),
    u('mo', 'Months (avg)', 2629746, ['month', 'months']),
    u('yr', 'Years (avg 365.2425 d)', 31556952, ['year', 'years', 'y']),
    u('dec', 'Decades', 315569520, ['decade', 'decades']),
    u('cen', 'Centuries', 3155695200, ['century', 'centuries']),
  ],
};

export const DATA: UnitCategory = {
  id: 'data',
  label: 'Data',
  from: 'GB',
  to: 'MB',
  units: [
    u('bit', 'Bits (bit)', 1 / 8, ['bits', 'b']),
    u('B', 'Bytes (B)', 1, ['byte', 'bytes']),
    u('kbit', 'Kilobits (kbit)', 125, ['kb (bits)', 'kilobit', 'kilobits', 'kbps']),
    u('Mbit', 'Megabits (Mbit)', 125000, ['megabit', 'megabits', 'mbps']),
    u('Gbit', 'Gigabits (Gbit)', 125000000, ['gigabit', 'gigabits', 'gbps']),
    u('kB', 'Kilobytes (kB, 1000)', 1e3, ['kb', 'kilobyte', 'kilobytes']),
    u('MB', 'Megabytes (MB, 1000²)', 1e6, ['mb', 'megabyte', 'megabytes']),
    u('GB', 'Gigabytes (GB, 1000³)', 1e9, ['gb', 'gigabyte', 'gigabytes']),
    u('TB', 'Terabytes (TB, 1000⁴)', 1e12, ['tb', 'terabyte', 'terabytes']),
    u('PB', 'Petabytes (PB, 1000⁵)', 1e15, ['pb', 'petabyte', 'petabytes']),
    u('KiB', 'Kibibytes (KiB, 1024)', 1024, ['kib', 'kibibyte', 'kibibytes']),
    u('MiB', 'Mebibytes (MiB, 1024²)', 1024 ** 2, ['mib', 'mebibyte', 'mebibytes']),
    u('GiB', 'Gibibytes (GiB, 1024³)', 1024 ** 3, ['gib', 'gibibyte', 'gibibytes']),
    u('TiB', 'Tebibytes (TiB, 1024⁴)', 1024 ** 4, ['tib', 'tebibyte', 'tebibytes']),
    u('PiB', 'Pebibytes (PiB, 1024⁵)', 1024 ** 5, ['pib', 'pebibyte', 'pebibytes']),
  ],
  common: [
    ['GB', 'GiB'],
    ['MB', 'MiB'],
    ['Mbit', 'MB'],
  ],
};

export const PRESSURE: UnitCategory = {
  id: 'pressure',
  label: 'Pressure',
  from: 'bar',
  to: 'psi',
  units: [
    u('pa', 'Pascals (Pa)', 1, ['pascal', 'pascals']),
    u('hpa', 'Hectopascals (hPa)', 100, ['hectopascal', 'hectopascals']),
    u('kpa', 'Kilopascals (kPa)', 1000, ['kilopascal', 'kilopascals']),
    u('mpa', 'Megapascals (MPa)', 1e6, ['megapascal', 'megapascals']),
    u('bar', 'Bar (bar)', 1e5, ['bars']),
    u('mbar', 'Millibar (mbar)', 100, ['millibar', 'millibars']),
    u('atm', 'Atmospheres (atm)', 101325, ['atmosphere', 'atmospheres']),
    u('psi', 'Pounds per sq inch (psi)', 6894.757293168, ['lbf/in2', 'pound per square inch']),
    u('mmhg', 'mm of mercury (mmHg)', 133.322387415, ['torr', 'mm hg']),
    u('inhg', 'Inches of mercury (inHg)', 3386.388640341, ['in hg']),
  ],
};

export const ENERGY: UnitCategory = {
  id: 'energy',
  label: 'Energy',
  from: 'kcal',
  to: 'kj',
  units: [
    u('j', 'Joules (J)', 1, ['joule', 'joules']),
    u('kj', 'Kilojoules (kJ)', 1000, ['kilojoule', 'kilojoules']),
    u('mj', 'Megajoules (MJ)', 1e6, ['megajoule', 'megajoules']),
    u('cal', 'Calories (cal)', 4.184, ['calorie', 'calories']),
    u('kcal', 'Kilocalories (kcal / Cal)', 4184, ['kilocalorie', 'kilocalories', 'kcals']),
    u('wh', 'Watt-hours (Wh)', 3600, ['watt hour', 'watt hours']),
    u('kwh', 'Kilowatt-hours (kWh)', 3.6e6, ['kilowatt hour', 'kilowatt hours', 'units']),
    u('ev', 'Electronvolts (eV)', 1.602176634e-19, ['electronvolt', 'electronvolts']),
    u('btu', 'British thermal units (BTU)', 1055.05585262, ['btus']),
    u('ftlb', 'Foot-pounds (ft·lbf)', 1.3558179483314, ['ft-lb', 'foot pound', 'foot pounds']),
  ],
};

export const POWER: UnitCategory = {
  id: 'power',
  label: 'Power',
  from: 'kw',
  to: 'hp',
  units: [
    u('w', 'Watts (W)', 1, ['watt', 'watts']),
    u('kw', 'Kilowatts (kW)', 1000, ['kilowatt', 'kilowatts']),
    u('mw', 'Megawatts (MW)', 1e6, ['megawatt', 'megawatts']),
    u('hp', 'Horsepower (hp, mechanical)', 745.69987158227, ['horsepower', 'bhp']),
    u('ps', 'Metric horsepower (PS)', 735.49875, ['metric horsepower', 'cv', 'pk']),
    u('btuh', 'BTU per hour (BTU/h)', 0.29307107017222, ['btu/h', 'btu/hr']),
    u('kcalh', 'Kilocalories per hour (kcal/h)', 1.1622222222, ['kcal/h']),
    u('ton', 'Refrigeration tons (TR)', 3516.8528420667, ['tr', 'ton of refrigeration']),
  ],
};

export const ANGLE: UnitCategory = {
  id: 'angle',
  label: 'Angle',
  from: 'deg',
  to: 'rad',
  value: 90,
  units: [
    u('deg', 'Degrees (°)', Math.PI / 180, ['°', 'degree', 'degrees']),
    u('rad', 'Radians (rad)', 1, ['radian', 'radians']),
    u('grad', 'Gradians (gon)', Math.PI / 200, ['gon', 'gradian', 'gradians']),
    u('arcmin', 'Arcminutes (′)', Math.PI / 10800, ['arcminute', 'arcminutes']),
    u('arcsec', 'Arcseconds (″)', Math.PI / 648000, ['arcsecond', 'arcseconds']),
    u('turn', 'Turns (rev)', 2 * Math.PI, ['turns', 'revolution', 'revolutions', 'rev']),
  ],
};

export const FREQUENCY: UnitCategory = {
  id: 'frequency',
  label: 'Frequency',
  from: 'mhz',
  to: 'khz',
  units: [
    u('hz', 'Hertz (Hz)', 1, ['hertz']),
    u('khz', 'Kilohertz (kHz)', 1e3, ['kilohertz']),
    u('mhz', 'Megahertz (MHz)', 1e6, ['megahertz']),
    u('ghz', 'Gigahertz (GHz)', 1e9, ['gigahertz']),
    u('rpm', 'Revolutions per minute (rpm)', 1 / 60, ['rev/min']),
  ],
};

export const FUEL: UnitCategory = {
  id: 'fuel',
  label: 'Fuel economy',
  from: 'l100',
  to: 'mpgus',
  value: 6.5,
  units: [
    { id: 'kml', label: 'Kilometres per litre (km/L)', factor: 1, aliases: ['km/l', 'kmpl'] },
    { id: 'l100', label: 'Litres per 100 km (L/100 km)', toBase: (v) => 100 / v, fromBase: (b) => 100 / b, aliases: ['l/100km', 'l/100 km'] },
    { id: 'mpgus', label: 'Miles per US gallon (mpg)', factor: 1.609344 / 3.785411784, aliases: ['mpg', 'mpg us'] },
    { id: 'mpguk', label: 'Miles per UK gallon (mpg UK)', factor: 1.609344 / 4.54609, aliases: ['mpg uk', 'mpg imperial'] },
  ],
};

export const CATEGORIES: UnitCategory[] = [LENGTH, MASS, TEMPERATURE, AREA, VOLUME, SPEED, TIME, DATA, PRESSURE, ENERGY, POWER, ANGLE, FREQUENCY, FUEL];

export const toBase = (un: Unit, v: number) => (un.toBase ? un.toBase(v) : v * (un.factor ?? 1));
export const fromBase = (un: Unit, v: number) => (un.fromBase ? un.fromBase(v) : v / (un.factor ?? 1));

/** Find a unit by id, symbol or alias, optionally inside one category. */
export function findUnit(name: string, cats: UnitCategory[] = CATEGORIES): { cat: UnitCategory; unit: UnitX } | null {
  const n = name.trim();
  const low = n.toLowerCase();
  for (const pass of [0, 1, 2]) {
    for (const cat of cats)
      for (const un of cat.units) {
        if (pass === 0 && un.id === n) return { cat, unit: un };
        if (pass === 1 && un.id.toLowerCase() === low) return { cat, unit: un };
        if (pass === 2 && un.aliases?.includes(low)) return { cat, unit: un };
      }
  }
  return null;
}
