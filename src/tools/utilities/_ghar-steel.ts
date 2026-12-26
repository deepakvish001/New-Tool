/** Weight of steel by its measures. Sizes in mm, results in kg for one metre. Density 7850 kg per cubic metre. */
export const SIZES = [6, 8, 10, 12, 16, 20, 25, 28, 32, 36, 40];
/** How many 12 m rods mills usually tie in one bundle. 6 mm mostly comes as a coil. */
export const BUNDLE: Record<number, number> = { 8: 10, 10: 7, 12: 5, 16: 3, 20: 2, 25: 1, 28: 1, 32: 1, 36: 1, 40: 1 };
const PER_MM2 = 0.00785;
export const bar = (d: number) => (d * d) / 162.2;
export const square = (a: number) => a * a * PER_MM2;
export const flat = (w: number, t: number) => w * t * PER_MM2;
export const pipe = (d: number, t: number) => Math.PI * (d - t) * t * PER_MM2;
export const tube = (a: number, b: number, t: number) => 2 * t * (a + b - 2 * t) * PER_MM2;
export const angle = (a: number, b: number, t: number) => (a + b - t) * t * PER_MM2;
/** One square metre of plate, `t` mm thick. */
export const plate = (t: number) => t * 7.85;
