import type { ToolMeta } from './types';

/** Converters by unit or format are shown as "KG -> LBS" tiles. */
const NOT_A_PAIR = /^(add|batch|resize|countdown|steps|ai|columns|hourly|query|timesheet|stereo|symbols|hindi (numbers|text)|ip range|docker|number|dna|ctc|images to pdf under|photo to (sk|co)|text to (speech|columns|handwriting|emoji))\b/i;
const SHORT: Record<string, [string, string]> = {
  'ist-to-gst-dubai': ['IST', 'Dubai'], 'ist-to-sgt': ['IST', 'Singapore'], 'image-to-svg': ['Image', 'SVG'], 'image-to-text': ['Image', 'Text'], 'image-to-ascii': ['Image', 'ASCII art'], 'hindi-to-roman': ['Hindi', 'Roman'],
  'sqft-to-sqm': ['Sq feet', 'Sq metres'], 'sqm-to-sqft': ['Sq metres', 'Sq feet'], 'acre-to-sqft': ['Acre', 'Sq feet'], 'sqft-to-acre': ['Sq feet', 'Acre'], 'cent-to-square-feet': ['Cent', 'Sq feet'], 'marla-to-square-feet': ['Marla', 'Sq feet'], 'fancy-to-plain-text': ['Fancy text', 'Plain'],
  'json-to-go': ['JSON', 'Go'], 'json-to-graphql': ['JSON', 'GraphQL'], 'json-to-mongoose': ['JSON', 'Mongoose'], 'json-to-prisma': ['JSON', 'Prisma'], 'json-to-python': ['JSON', 'Python'], 'json-to-rust': ['JSON', 'Rust'], 'json-to-zod': ['JSON', 'Zod'], 'sql-to-json-schema': ['SQL', 'Schema'], 'cgpa-to-gpa-4': ['CGPA', '4.0 GPA'],
};
/** The two sides of a converter, or nothing when the name is not of that kind. */
export function pairOf(t: ToolMeta): [string, string] | undefined {
  if (SHORT[t.slug]) return SHORT[t.slug];
  const m = /^(.{1,14}) to (.{1,14}?)( Converter)?$/.exec(t.name);
  return m && !NOT_A_PAIR.test(t.name) ? [m[1], m[2]] : undefined;
}

/** The answer for one unit, shown on the tile. Time zones: how far ahead (+) or behind the second place is. */
export const PAIR_FACTS: Record<string, string> = {
  'kg-to-lbs': '1 kg = 2.205 lb', 'lbs-to-kg': '1 lb = 0.4536 kg', 'stone-to-kg': '1 stone = 6.35 kg', 'kg-to-stone': '10 kg = 1.575 stone', 'grams-to-ounces': '100 g = 3.527 oz',
  'ounces-to-grams': '1 oz = 28.35 g', 'tons-to-kg': '1 tonne = 1,000 kg', 'cm-to-inches': '10 cm = 3.937 in', 'inches-to-cm': '1 in = 2.54 cm', 'mm-to-inches': '10 mm = 0.3937 in',
  'inches-to-mm': '1 in = 25.4 mm', 'feet-to-cm': '1 ft = 30.48 cm', 'cm-to-feet': '100 cm = 3.281 ft', 'meters-to-feet': '1 m = 3.281 ft', 'feet-to-meters': '1 ft = 0.3048 m', 'km-to-miles': '1 km = 0.6214 mi',
  'miles-to-km': '1 mi = 1.609 km', 'yards-to-meters': '1 yd = 0.9144 m', 'meters-to-yards': '1 m = 1.094 yd', 'cups-to-ml': '1 US cup = 236.6 ml', 'ml-to-cups': '100 ml = 0.4227 US cup',
  'tablespoons-to-ml': '1 US tbsp = 14.79 ml', 'teaspoons-to-ml': '1 US tsp = 4.929 ml', 'ounces-to-ml': '1 US fl oz = 29.57 ml', 'ml-to-ounces': '100 ml = 3.381 US fl oz',
  'liters-to-gallons': '1 L = 0.2642 US gal', 'gallons-to-liters': '1 US gal = 3.785 L', 'sqft-to-sqm': '100 sq ft = 9.29 sq m', 'sqm-to-sqft': '1 sq m = 10.76 sq ft', 'acre-to-sqft': '1 acre = 43,560 sq ft',
  'sqft-to-acre': '10,000 sq ft = 0.2296 acre', 'acre-to-hectare': '1 acre = 0.4047 ha', 'hectare-to-acre': '1 ha = 2.471 acres', 'kmh-to-mph': '100 km/h = 62.14 mph', 'mph-to-kmh': '60 mph = 96.56 km/h',
  'knots-to-kmh': '1 knot = 1.852 km/h', 'mps-to-kmh': '1 m/s = 3.6 km/h', 'psi-to-bar': '30 psi = 2.068 bar', 'bar-to-psi': '1 bar = 14.5 psi', 'pascal-to-psi': '100,000 Pa = 14.5 psi',
  'atm-to-bar': '1 atm = 1.013 bar', 'joules-to-calories': '1 J = 0.239 cal', 'calories-to-joules': '1 cal = 4.184 J', 'kwh-to-joules': '1 kWh = 3.6 million J', 'hp-to-kw': '1 hp = 0.7457 kW',
  'kw-to-hp': '1 kW = 1.341 hp', 'btu-to-kwh': '10,000 BTU = 2.931 kWh', 'nm-to-ftlb': '1 N·m = 0.7376 ft·lb', 'mb-to-gb': '1,000 MB = 1 GB', 'gb-to-tb': '1,000 GB = 1 TB', 'kb-to-mb': '1,000 KB = 1 MB',
  'mbps-to-mbs': '100 Mbps = 12.5 MB/s', 'minutes-to-hours': '90 min = 1.5 h', 'hours-to-minutes': '1 h = 60 min', 'seconds-to-hours': '3,600 s = 1 h', 'days-to-weeks': '14 days = 2 weeks',
  'weeks-to-months': '10 weeks = 2.3 months', 'degrees-to-radians': '180° = 3.142 rad', 'radians-to-degrees': '1 rad = 57.3°', 'rpm-to-rads': '60 rpm = 6.283 rad/s', 'mpg-to-kml': '30 US mpg = 12.75 km/L',
  'kml-to-mpg': '1 km/L = 2.352 US mpg', 'celsius-to-fahrenheit': '37 °C = 98.6 °F', 'fahrenheit-to-celsius': '350 °F = 176.7 °C', 'celsius-to-kelvin': '25 °C = 298.15 K',
  'cups-to-grams': '1 cup of flour = 120 g', 'grams-to-cups': '200 g of sugar = 1 cup', 'decimal-to-fraction': '0.375 = 3/8', 'fraction-to-decimal': '5/8 = 0.625',
  'gunta-to-acre': '40 gunta = 1 acre', 'cent-to-square-feet': '1 cent = 435.6 sq ft', 'marla-to-square-feet': '1 marla = 272.25 sq ft', 'bigha-to-acre': 'Differs by state', 'tola-gram-converter': '1 tola = 11.66 g',
  'est-to-ist': '+10:30, in summer +9:30', 'ist-to-est': '−10:30, in summer −9:30', 'pst-to-ist': '+13:30, in summer +12:30', 'ist-to-pst': '−13:30, in summer −12:30', 'ist-to-cst': '−11:30, in summer −10:30',
  'gmt-to-ist': '+5:30', 'ist-to-gmt': '−5:30', 'utc-to-ist': '+5:30', 'utc-to-est': '−5:00, in summer −4:00', 'est-to-gmt': '+5:00, in summer +4:00', 'pst-to-est': '+3:00 all year', 'cet-to-est': '−6:00',
  'ist-to-cet': '−4:30, in summer −3:30', 'ist-to-gst-dubai': '−1:30 all year', 'ist-to-sgt': '+2:30 all year', 'ist-to-aest': '+4:30, in summer +5:30',
};
