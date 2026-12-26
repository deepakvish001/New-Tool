/** Crops for the seed calculator. Rates in kg for one hectare, distances in cm. Start values, all editable. */
export interface Seed {
  id: string;
  name: string;
  /** Usual seed rate, kg/ha. */
  rate: number;
  /** Between rows, between plants, seeds or seedlings in one place. */
  row: number;
  plant: number;
  hill?: number;
  /** Drilled crops are planned by plants in one square metre. */
  m2?: number;
  /** Weight of 1000 seeds, g. */
  tgw: number;
  germ: number;
  /** Nursery as a share of the field, percent. */
  nursery?: number;
  /** What is planted, when it is not a seed. */
  piece?: 'tuber' | 'clove' | 'sett';
}
export const SEEDS: Seed[] = [
  { id: 'wheat', name: 'Wheat (gehu)', rate: 100, row: 22.5, plant: 2, m2: 225, tgw: 40, germ: 85 },
  { id: 'rice', name: 'Paddy, transplanted (ropai)', rate: 40, row: 20, plant: 15, hill: 2, tgw: 25, germ: 80, nursery: 10 },
  { id: 'hybrid', name: 'Paddy, hybrid', rate: 15, row: 20, plant: 15, hill: 1, tgw: 23, germ: 80, nursery: 10 },
  { id: 'sri', name: 'Paddy, SRI way', rate: 7, row: 25, plant: 25, hill: 1, tgw: 25, germ: 80, nursery: 1 },
  { id: 'dsr', name: 'Paddy, direct sown', rate: 75, row: 20, plant: 2, m2: 180, tgw: 25, germ: 80 },
  { id: 'maize', name: 'Maize (makka)', rate: 20, row: 60, plant: 25, tgw: 250, germ: 90 },
  { id: 'bajra', name: 'Bajra', rate: 4, row: 45, plant: 12, tgw: 10, germ: 75 },
  { id: 'jowar', name: 'Jowar', rate: 10, row: 45, plant: 15, tgw: 28, germ: 75 },
  { id: 'barley', name: 'Barley (jau)', rate: 90, row: 22.5, plant: 2, m2: 180, tgw: 42, germ: 85 },
  { id: 'mustard', name: 'Mustard (sarson)', rate: 5, row: 30, plant: 10, tgw: 4.5, germ: 85 },
  { id: 'soybean', name: 'Soybean', rate: 75, row: 45, plant: 5, tgw: 110, germ: 70 },
  { id: 'groundnut', name: 'Groundnut kernels (moongfali)', rate: 125, row: 30, plant: 10, tgw: 350, germ: 80 },
  { id: 'gram', name: 'Gram (chana)', rate: 75, row: 30, plant: 10, tgw: 180, germ: 85 },
  { id: 'arhar', name: 'Arhar (tur)', rate: 12, row: 60, plant: 20, tgw: 90, germ: 75 },
  { id: 'moong', name: 'Moong', rate: 20, row: 30, plant: 10, tgw: 38, germ: 75 },
  { id: 'urad', name: 'Urad', rate: 20, row: 30, plant: 10, tgw: 40, germ: 75 },
  { id: 'masoor', name: 'Lentil (masoor)', rate: 40, row: 22.5, plant: 4, tgw: 25, germ: 75 },
  { id: 'cotton', name: 'Cotton, hybrid (kapas)', rate: 2.5, row: 90, plant: 60, tgw: 90, germ: 75 },
  { id: 'sunflower', name: 'Sunflower, hybrid', rate: 7.5, row: 60, plant: 30, tgw: 60, germ: 70 },
  { id: 'cane', name: 'Sugarcane, setts with 3 buds', rate: 8000, row: 90, plant: 22, tgw: 160000, germ: 100, piece: 'sett' },
  { id: 'potato', name: 'Potato (aloo)', rate: 3000, row: 60, plant: 20, tgw: 35000, germ: 100, piece: 'tuber' },
  { id: 'onion', name: 'Onion (pyaz), from a nursery', rate: 8, row: 15, plant: 10, tgw: 3.5, germ: 70, nursery: 4 },
  { id: 'garlic', name: 'Garlic (lahsun)', rate: 500, row: 15, plant: 10, tgw: 700, germ: 100, piece: 'clove' },
  { id: 'own', name: 'Other crop', rate: 20, row: 45, plant: 15, tgw: 100, germ: 80 },
];
