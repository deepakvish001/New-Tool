/** Fertiliser sums: which bags give the wanted N, P2O5 and K2O. Everything in kg. */
export interface Need { n: number; p: number; k: number }
export type Source = 'dap' | 'ssp' | 'npk';
export interface Bags { urea: number; dap: number; ssp: number; mop: number; npk: number }
/** N, P2O5, K2O in percent. */
export const GRADE = { urea: [46, 0, 0], dap: [18, 46, 0], ssp: [0, 16, 0], mop: [0, 0, 60] } as const;
export const BAG_KG = { urea: 45, dap: 50, ssp: 50, mop: 50, npk: 50 } as const;

/** Phosphorus first (it brings N along), then potash, and urea fills the rest of the N. Nothing goes over the need. */
export function plan(need: Need, src: Source, npk: number[]): Bags {
  const b: Bags = { urea: 0, dap: 0, ssp: 0, mop: 0, npk: 0 };
  let { n, p, k } = need;
  if (src === 'npk') {
    const fits = [n, p, k].flatMap((x, i) => (npk[i] > 0 ? [(x * 100) / npk[i]] : []));
    b.npk = fits.length ? Math.max(0, Math.min(...fits)) : 0;
    n -= (b.npk * npk[0]) / 100;
    p -= (b.npk * npk[1]) / 100;
    k -= (b.npk * npk[2]) / 100;
  }
  if (src !== 'ssp') {
    // DAP only as far as its N is wanted too; SSP gives the phosphorus that is left.
    b.dap = Math.max(0, Math.min(p / 0.46, n / 0.18));
    n -= b.dap * 0.18;
    p -= b.dap * 0.46;
  }
  b.ssp = Math.max(0, p / 0.16);
  b.mop = Math.max(0, k / 0.6);
  b.urea = Math.max(0, n / 0.46);
  for (const key of Object.keys(b) as (keyof Bags)[]) if (b[key] < 1e-6) b[key] = 0;
  return b;
}
export const given = (b: Bags, npk: number[]): Need => {
  const at = (i: number) => (b.urea * GRADE.urea[i] + b.dap * GRADE.dap[i] + b.ssp * GRADE.ssp[i] + b.mop * GRADE.mop[i] + b.npk * (npk[i] ?? 0)) / 100;
  return { n: at(0), p: at(1), k: at(2) };
};
/** N in the bags that go in at sowing, without urea. */
export const early = (b: Bags, npk: number[]) => b.dap * 0.18 + (b.npk * (npk[0] ?? 0)) / 100;
/** Urea for each date. The N of DAP or NPK counts for the first one. `shares` in percent. */
export function ureaSplit(b: Bags, total: number, npk: number[], shares: number[]): number[] {
  const first = Math.min(b.urea, Math.max(0, ((total * shares[0]) / 100 - early(b, npk)) / 0.46));
  const rest = shares.slice(1);
  const sum = rest.reduce((a, x) => a + x, 0);
  if (!sum) return [b.urea, ...rest.map(() => 0)];
  return [first, ...rest.map((x) => ((b.urea - first) * x) / sum)];
}

export interface Crop { id: string; name: string; dose: [number, number, number]; shares: [number, number, number]; when: [string, string, string] }
const SOW = 'At sowing';
const PULSE = { shares: [100, 0, 0] as [number, number, number], when: [SOW, '', ''] as [string, string, string] };
const VEG = { shares: [50, 25, 25] as [number, number, number], when: ['At planting', 'After about 30 days', 'After 45 to 60 days'] as [string, string, string] };
/** Common general doses in kg for one hectare. Start values only: states and districts have their own. */
export const CROPS: Crop[] = [
  { id: 'wheat', name: 'Wheat (gehu)', dose: [120, 60, 40], shares: [50, 50, 0], when: [SOW, 'First watering, 20 to 25 days', 'Second watering'] },
  { id: 'rice', name: 'Paddy (dhaan)', dose: [120, 60, 40], shares: [50, 25, 25], when: ['At transplanting', 'Tillering, about 21 days', 'Before the ears form'] },
  { id: 'maize', name: 'Maize (makka)', dose: [120, 60, 40], shares: [25, 50, 25], when: [SOW, 'Knee high, about 30 days', 'Before tassels'] },
  { id: 'bajra', name: 'Bajra', dose: [80, 40, 40], shares: [50, 50, 0], when: [SOW, 'After about 30 days', ''] },
  { id: 'jowar', name: 'Jowar', dose: [80, 40, 40], shares: [50, 50, 0], when: [SOW, 'After about 30 days', ''] },
  { id: 'barley', name: 'Barley (jau)', dose: [60, 30, 20], shares: [50, 50, 0], when: [SOW, 'First watering', ''] },
  { id: 'mustard', name: 'Mustard (sarson)', dose: [80, 40, 40], shares: [50, 50, 0], when: [SOW, 'First watering', ''] },
  { id: 'soybean', name: 'Soybean', dose: [25, 60, 40], ...PULSE },
  { id: 'groundnut', name: 'Groundnut (moongfali)', dose: [25, 50, 40], ...PULSE },
  { id: 'gram', name: 'Gram (chana)', dose: [20, 50, 20], ...PULSE },
  { id: 'arhar', name: 'Arhar (tur)', dose: [20, 50, 20], ...PULSE },
  { id: 'moong', name: 'Moong or urad', dose: [20, 40, 20], ...PULSE },
  { id: 'masoor', name: 'Lentil (masoor)', dose: [20, 40, 20], ...PULSE },
  { id: 'cotton', name: 'Cotton (kapas)', dose: [120, 60, 60], shares: [34, 33, 33], when: [SOW, 'After about 45 days', 'At flowering'] },
  { id: 'cane', name: 'Sugarcane (ganna)', dose: [175, 75, 75], shares: [34, 33, 33], when: ['At planting', 'After 45 to 60 days', 'After 90 to 120 days'] },
  { id: 'potato', name: 'Potato (aloo)', dose: [180, 80, 100], shares: [67, 33, 0], when: ['At planting', 'When earthing up, 25 to 30 days', ''] },
  { id: 'onion', name: 'Onion (pyaz)', dose: [110, 40, 60], ...VEG },
  { id: 'garlic', name: 'Garlic (lahsun)', dose: [100, 50, 50], ...VEG },
  { id: 'tomato', name: 'Tomato', dose: [120, 60, 60], ...VEG },
  { id: 'chilli', name: 'Chilli (mirch)', dose: [120, 60, 60], ...VEG },
  { id: 'own', name: 'Other crop', dose: [100, 50, 50], shares: [50, 25, 25], when: [SOW, 'Second time', 'Third time'] },
];
