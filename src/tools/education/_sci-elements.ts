/**
 * The 118 chemical elements. Atomic weights: IUPAC abridged standard atomic weights; radioactive elements
 * without a standard weight use the mass number of a long-lived isotope.
 * Other properties compiled from the MIT-licensed "mendeleev" dataset (CRC Handbook, NIST ionisation energies).
 */
export type Family = 'n' | 'g' | 'a' | 'e' | 'm' | 'h' | 'p' | 't' | 'l' | 'c';
export interface ChemElement {
  z: number;
  sym: string;
  name: string;
  mass: number;
  /** True when the mass is an isotope mass number, not a standard atomic weight. */
  massNumber: boolean;
  /** IUPAC group 1-18; undefined for lanthanides and actinides. */
  group?: number;
  period: number;
  family: Family;
  /** Pauling electronegativity. */
  en?: number;
  /** First ionisation energy, eV. */
  ie?: number;
  /** Melting / boiling point, K at 1 atm. */
  mp?: number;
  bp?: number;
  sublimes: boolean;
  /** g/cm3 near room temperature (gases at 25 °C and 1 atm). */
  density?: number;
  year?: number;
  ox: string[];
  state: 'solid' | 'liquid' | 'gas' | 'unknown';
}
export const FAMILY: Record<Family, { name: string; hue: number }> = {
  a: { name: 'Alkali metals', hue: 8 },
  e: { name: 'Alkaline earth metals', hue: 32 },
  t: { name: 'Transition metals', hue: 52 },
  p: { name: 'Post-transition metals', hue: 150 },
  m: { name: 'Metalloids', hue: 178 },
  n: { name: 'Reactive nonmetals', hue: 205 },
  h: { name: 'Halogens', hue: 232 },
  g: { name: 'Noble gases', hue: 268 },
  l: { name: 'Lanthanides', hue: 305 },
  c: { name: 'Actinides', hue: 335 },
};

// symbol|name|mass|group|period|family|electronegativity|ionisation eV|melting K|boiling K (s = sublimes)|density|year|common oxidation states
const RAW = `H|Hydrogen|1.008|1|1|n|2.2|13.598|13.99|20.27|8.2e-05|1766|-1,+1
He|Helium|4.002602|18|1|g||24.587||4.22|0.000164|1895|
Li|Lithium|6.94|1|2|a|0.98|5.3917|453.65|1615.15|0.534|1817|+1
Be|Beryllium|9.0121831|2|2|e|1.57|9.3227|1560.15|2741.15|1.85|1798|+2
B|Boron|10.81|13|2|m|2.04|8.298|2350.15|4273.15|2.34|1808|+3
C|Carbon|12.011|14|2|n|2.55|11.26||4098.15s|2.2||-4,+4
N|Nitrogen|14.007|15|2|n|3.04|14.534|63.15|77.35|0.001145|1772|-3,+3,+5
O|Oxygen|15.999|16|2|n|3.44|13.618|54.36|90.19|0.001308|1774|-2,-1
F|Fluorine|18.998403162|17|2|h|3.98|17.423|53.48|85.04|0.001553|1886|-1
Ne|Neon|20.1797|18|2|g||21.565|24.56|27.1|0.000825|1898|
Na|Sodium|22.98976928|1|3|a|0.93|5.1391|370.94|1156.09|0.97|1807|+1
Mg|Magnesium|24.305|2|3|e|1.31|7.6462|923.15|1363.15|1.74|1808|+2
Al|Aluminium|26.9815384|13|3|p|1.61|5.9858|933.47|2792.15|2.7|1825|+3
Si|Silicon|28.085|14|3|m|1.9|8.1517|1687.15|3538.15|2.33|1824|-4,+4
P|Phosphorus|30.973761998|15|3|n|2.19|10.487|317.3|553.65|1.823|1669|-3,+3,+5
S|Sulfur|32.06|16|3|n|2.58|10.36|388.36|717.76|2.07||-2,+2,+4,+6
Cl|Chlorine|35.45|17|3|h|3.16|12.968|171.65|239.11|0.002898|1774|-1,+1,+3,+5,+7
Ar|Argon|39.95|18|3|g||15.76|83.81|87.3|0.001633|1894|
K|Potassium|39.0983|1|4|a|0.82|4.3407|336.65|1032.15|0.89|1807|+1
Ca|Calcium|40.078|2|4|e|1|6.1132|1115.15|1757.15|1.54|1808|+2
Sc|Scandium|44.955907|3|4|t|1.36|6.5615|1814.15|3109.15|2.99|1879|+3
Ti|Titanium|47.867|4|4|t|1.54|6.8281|1943.15|3560.15|4.506|1791|+4
V|Vanadium|50.9415|5|4|t|1.63|6.7462|2183.15|3680.15|6|1830|+5
Cr|Chromium|51.9961|6|4|t|1.66|6.7665|2180.15|2944.15|7.15|1797|+3,+6
Mn|Manganese|54.938043|7|4|t|1.55|7.434|1519.15|2334.15|7.3|1774|+2,+4,+7
Fe|Iron|55.845|8|4|t|1.83|7.9025|1811.15|3134.15|7.87||+2,+3
Co|Cobalt|58.933194|9|4|t|1.88|7.881|1768.15|3200.15|8.86|1735|+2,+3
Ni|Nickel|58.6934|10|4|t|1.91|7.6399|1728.15|3186.15|8.9|1751|+2
Cu|Copper|63.546|11|4|t|1.9|7.7264|1357.77|2833.15|8.96||+1,+2
Zn|Zinc|65.38|12|4|t|1.65|9.3942|692.68|1180.15|7.134||+2
Ga|Gallium|69.723|13|4|p|1.81|5.9993|302.91|2502.15|5.91|1875|+3
Ge|Germanium|72.63|14|4|m|2.01|7.8994|1211.4|3106.15|5.323|1886|-4,+2,+4
As|Arsenic|74.921595|15|4|m|2.18|9.7886|1090.15|889.15s|5.75||-3,+3,+5
Se|Selenium|78.971|16|4|n|2.55|9.7524|493.95|958.15|4.809|1818|-2,+2,+4,+6
Br|Bromine|79.904|17|4|h|2.96|11.814|265.95|331.95|3.103|1826|-1,+1,+3,+5
Kr|Krypton|83.798|18|4|g|3|14|115.78|119.73|0.003425|1898|+2
Rb|Rubidium|85.4678|1|5|a|0.82|4.1771|312.45|961.15|1.53|1861|+1
Sr|Strontium|87.62|2|5|e|0.95|5.6949|1050.15|1650.15|2.64|1790|+2
Y|Yttrium|88.905838|3|5|t|1.22|6.2173|1795.15|3618.15|4.47|1794|+3
Zr|Zirconium|91.222|4|5|t|1.33|6.6341|2127.15|4679.15|6.52|1789|+4
Nb|Niobium|92.90637|5|5|t|1.6|6.7588|2750.15|5014.15|8.57|1801|+5
Mo|Molybdenum|95.95|6|5|t|2.16|7.0924|2895.15|4912.15|10.2|1778|+4,+6
Tc|Technetium|97|7|5|t|2.1|7.1194|2430.15|4535.15|11|1937|+4,+7
Ru|Ruthenium|101.07|8|5|t|2.2|7.3605|2606.15|4420.15|12.1|1844|+3,+4
Rh|Rhodium|102.90549|9|5|t|2.28|7.4589|2236.15|3968.15|12.4|1803|+3
Pd|Palladium|106.42|10|5|t|2.2|8.3368|1827.95|3236.15|12|1803|+2,+4
Ag|Silver|107.8682|11|5|t|1.93|7.5762|1234.93|2435.15|10.5||+1
Cd|Cadmium|112.414|12|5|t|1.69|8.9938|594.22|1040.15|8.69|1817|+2
In|Indium|114.818|13|5|p|1.78|5.7864|429.75|2300.15|7.31|1863|+3
Sn|Tin|118.71|14|5|p|1.96|7.3439|505.08|2859.15|7.287||-4,+2,+4
Sb|Antimony|121.76|15|5|m|2.05|8.6084|903.78|1860.15|6.68||-3,+3,+5
Te|Tellurium|127.6|16|5|m|2.1|9.0098|722.66|1261.15|6.232|1782|-2,+2,+4,+6
I|Iodine|126.90447|17|5|h|2.66|10.451|386.85|457.55|4.933|1811|-1,+1,+3,+5,+7
Xe|Xenon|131.293|18|5|g|2.6|12.13|161.4|165.05|0.005366|1898|+2,+4,+6
Cs|Caesium|132.90545196|1|6|a|0.79|3.8939|301.65|944.15|1.873|1860|+1
Ba|Barium|137.327|2|6|e|0.89|5.2117|1000.15|2118.15|3.62|1808|+2
La|Lanthanum|138.90547||6|l|1.1|5.5769|1193.15|3737.15|6.15|1839|+3
Ce|Cerium|140.116||6|l|1.12|5.5386|1072.15|3716.15|6.77|1803|+3,+4
Pr|Praseodymium|140.90766||6|l|1.13|5.4702|1204.15|3793.15|6.773|1885|+3
Nd|Neodymium|144.242||6|l|1.14|5.525|1289.15|3347.15|7.01|1885|+3
Pm|Promethium|145||6|l||5.5819|1315.15||7.26|1945|+3
Sm|Samarium|150.36||6|l|1.17|5.6437|1345.15|2067.15|7.52|1879|+3
Eu|Europium|151.964||6|l||5.6704|1095.15|1802.15|5.24|1901|+2,+3
Gd|Gadolinium|157.249||6|l|1.2|6.1498|1586.15|3546.15|7.9|1880|+3
Tb|Terbium|158.925354||6|l||5.8638|1632.15|3503.15|8.23|1843|+3
Dy|Dysprosium|162.5||6|l|1.22|5.9391|1685.15|2840.15|8.55|1886|+3
Ho|Holmium|164.930329||6|l|1.23|6.0215|1745.15|2973.15|8.8|1878|+3
Er|Erbium|167.259||6|l|1.24|6.1077|1802.15|3141.15|9.07|1843|+3
Tm|Thulium|168.934219||6|l|1.25|6.1844|1818.15|2223.15|9.321|1879|+3
Yb|Ytterbium|173.045||6|l||6.2542|1097.15|1469.15|6.9|1878|+3
Lu|Lutetium|174.96669||6|l|1.27|5.4259|1936.15|3675.15|9.84|1907|+3
Hf|Hafnium|178.486|4|6|t|1.3|6.8251|2506.15|4873.15|13.3|1923|+4
Ta|Tantalum|180.94788|5|6|t|1.5|7.5496|3290.15|5728.15|16.4|1802|+5
W|Tungsten|183.84|6|6|t|2.36|7.864|3687.15|5828.15|19.3|1783|+4,+6
Re|Rhenium|186.207|7|6|t|1.9|7.8335|3458.15|5863.15|20.8|1925|+4
Os|Osmium|190.23|8|6|t|2.2|8.4382|3306.15|5281.15|22.59|1804|+4
Ir|Iridium|192.217|9|6|t|2.2|8.967|2719.15|4701.15|22.56|1804|+3,+4
Pt|Platinum|195.084|10|6|t|2.28|8.9588|2041.35|4098.15|21.5|1735|+2,+4
Au|Gold|196.96657|11|6|t|2.54|9.2256|1337.33|3109.15|19.3||+1,+3
Hg|Mercury|200.592|12|6|t|2|10.438|234.32|629.77|13.53||+1,+2
Tl|Thallium|204.38|13|6|p|1.62|6.1083|577.15|1746.15|11.8|1861|+1,+3
Pb|Lead|207.2|14|6|p|2.33|7.4167|600.61|2022.15|11.3||+2,+4
Bi|Bismuth|208.9804|15|6|p|2.02|7.2855|544.55|1837.15|9.79||+3
Po|Polonium|209|16|6|m|2|8.4181|527.15|1235.15|9.2|1898|-2,+2,+4
At|Astatine|210|17|6|h|2.2|9.3175|575.15|||1940|-1,+1
Rn|Radon|222|18|6|g||10.748|202.15|211.45|0.009074|1899|
Fr|Francium|223|1|7|a|0.7|4.0727|294.15|||1939|+1
Ra|Radium|226|2|7|e|0.9|5.2784|969.15||5|1898|+2
Ac|Actinium|227||7|c|1.1|5.3802|1323.15|3473.15|10|1899|+3
Th|Thorium|232.0377||7|c|1.3|6.3067|2023.15|5058.15|11.7|1828|+4
Pa|Protactinium|231.03588||7|c|1.5|5.89|1845.15||15.4|1917|+5
U|Uranium|238.02891||7|c|1.38|6.194|1408.15|4404.15|19.1|1789|+6
Np|Neptunium|237||7|c|1.36|6.2655|917.15||20.2|1940|+5
Pu|Plutonium|244||7|c|1.28|6.0258|913.15|3501.15|19.7|1940|+4
Am|Americium|243||7|c|1.3|5.9738|1449.15||12|1945|+3
Cm|Curium|247||7|c|1.3|5.9922|1618.15||13.51|1944|+3
Bk|Berkelium|247||7|c|1.3|6.1978|1259.15||14.78|1949|+3
Cf|Californium|251||7|c|1.3|6.2819|1173.15||15.1|1950|+3
Es|Einsteinium|252||7|c|1.3|6.3684|1133.15||8.84|1952|+3
Fm|Fermium|257||7|c|1.3|6.5||||1953|+3
Md|Mendelevium|258||7|c|1.3|6.58||||1955|+3
No|Nobelium|259||7|c|1.3|6.6262||||1966|+3
Lr|Lawrencium|262||7|c||4.96||||1961|+3
Rf|Rutherfordium|267|4|7|t||||||1969|+4
Db|Dubnium|268|5|7|t||||||1970|
Sg|Seaborgium|269|6|7|t||||||1974|
Bh|Bohrium|270|7|7|t||||||1981|
Hs|Hassium|269|8|7|t||||||1984|
Mt|Meitnerium|277|9|7|t||||||1982|
Ds|Darmstadtium|281|10|7|t||||||1994|
Rg|Roentgenium|282|11|7|t||||||1994|
Cn|Copernicium|285|12|7|t||||||1996|
Nh|Nihonium|286|13|7|p||||||2003|
Fl|Flerovium|290|14|7|p||||||1999|
Mc|Moscovium|290|15|7|p||||||2003|
Lv|Livermorium|293|16|7|p||||||2000|
Ts|Tennessine|294|17|7|h||||||2010|
Og|Oganesson|294|18|7|g||||||2002|`;

const num = (s: string) => (s === '' ? undefined : Number(s));
const NO_STANDARD_WEIGHT = (z: number) => z === 43 || z === 61 || (z >= 84 && z !== 90 && z !== 91 && z !== 92);

export const ELEMENTS: ChemElement[] = RAW.split('\n').map((line, i) => {
  const p = line.split('|');
  const z = i + 1;
  const mp = num(p[8]);
  const sublimes = p[9].endsWith('s');
  const bp = num(p[9].replace('s', ''));
  const state = z >= 100 ? 'unknown' : z === 87 ? 'solid' : bp !== undefined && bp < 298.15 ? 'gas' : mp !== undefined && mp < 298.15 ? 'liquid' : 'solid';
  return {
    z, sym: p[0], name: p[1], mass: Number(p[2]), massNumber: NO_STANDARD_WEIGHT(z), group: num(p[3]), period: Number(p[4]), family: p[5] as Family,
    en: num(p[6]), ie: num(p[7]), mp, bp, sublimes, density: num(p[10]), year: num(p[11]), ox: p[12] ? p[12].split(',') : [], state,
  };
});
export const BY_SYMBOL = new Map(ELEMENTS.map((e) => [e.sym, e]));

/** Find an element by symbol, atomic number or name (accepts US spellings). */
export function findElement(q: string): ChemElement | undefined {
  const s = q.trim();
  if (/^\d+$/.test(s)) return ELEMENTS[Number(s) - 1];
  const l = s.toLowerCase();
  const alias: Record<string, string> = { aluminum: 'aluminium', cesium: 'caesium', sulphur: 'sulfur' };
  return BY_SYMBOL.get(s) ?? ELEMENTS.find((e) => e.sym.toLowerCase() === l) ?? ELEMENTS.find((e) => e.name.toLowerCase() === (alias[l] ?? l));
}

// ---------------------------------------------------------------------------
// Electron configurations
// ---------------------------------------------------------------------------
export interface Subshell {
  n: number;
  l: number;
  e: number;
}
const FILL: [number, number][] = [[1, 0], [2, 0], [2, 1], [3, 0], [3, 1], [4, 0], [3, 2], [4, 1], [5, 0], [4, 2], [5, 1], [6, 0], [4, 3], [5, 2], [6, 1], [7, 0], [5, 3], [6, 2], [7, 1]];
/** Observed exceptions to the filling order: electrons moved [from, to, count]. */
const EXCEPTIONS: Record<number, [string, string, number]> = {
  24: ['4s', '3d', 1], 29: ['4s', '3d', 1], 41: ['5s', '4d', 1], 42: ['5s', '4d', 1], 44: ['5s', '4d', 1], 45: ['5s', '4d', 1], 46: ['5s', '4d', 2], 47: ['5s', '4d', 1],
  57: ['4f', '5d', 1], 58: ['4f', '5d', 1], 64: ['4f', '5d', 1], 78: ['6s', '5d', 1], 79: ['6s', '5d', 1],
  89: ['5f', '6d', 1], 90: ['5f', '6d', 2], 91: ['5f', '6d', 1], 92: ['5f', '6d', 1], 93: ['5f', '6d', 1], 96: ['5f', '6d', 1], 103: ['6d', '7p', 1],
};
export const isException = (z: number) => z in EXCEPTIONS;
export const subName = (s: Subshell) => `${s.n}${'spdf'[s.l]}`;
function aufbau(electrons: number): Subshell[] {
  const out: Subshell[] = [];
  let left = electrons;
  for (const [n, l] of FILL) {
    if (left <= 0) break;
    const e = Math.min(left, 4 * l + 2);
    out.push({ n, l, e });
    left -= e;
  }
  return out;
}
/** Ground-state configuration in filling order. charge > 0 removes electrons, outermost first. */
export function configuration(z: number, charge = 0): Subshell[] {
  if (charge < 0) return aufbau(z - charge);
  const c = aufbau(z);
  const ex = EXCEPTIONS[z];
  if (ex) {
    const [from, to, count] = ex;
    const get = (name: string) => {
      let s = c.find((x) => subName(x) === name);
      if (!s) c.push((s = { n: Number(name[0]), l: 'spdf'.indexOf(name[1]), e: 0 }));
      return s;
    };
    get(from).e -= count;
    get(to).e += count;
  }
  if (charge > 0) {
    const top = Math.max(...c.map((s) => s.n));
    const rank = (s: Subshell) => {
      if (s.n === top) return 100 + s.l;
      if (s.n === top - 1 && s.l === 2) return 99;
      if (s.n === top - 2 && s.l === 3) return 98;
      return s.n * 4 + s.l;
    };
    let left = charge;
    for (const s of [...c].sort((x, y) => rank(y) - rank(x))) {
      const t = Math.min(left, s.e);
      s.e -= t;
      left -= t;
    }
  }
  const order = new Map(FILL.map(([n, l], i) => [`${n}${l}`, i]));
  return c.filter((s) => s.e > 0).sort((x, y) => order.get(`${x.n}${x.l}`)! - order.get(`${y.n}${y.l}`)!);
}
export const unpaired = (c: Subshell[]) => c.reduce((a, s) => a + (s.e <= 2 * s.l + 1 ? s.e : 4 * s.l + 2 - s.e), 0);
