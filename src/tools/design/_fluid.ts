/** Fluid (clamp) math shared by the clamp generator and the responsive font calculator. */
import { n3 } from './_css';

export interface FluidInput {
  minSize: number; // px
  maxSize: number; // px
  minVw: number; // px
  maxVw: number; // px
  unit: 'px' | 'rem';
  root: number; // px per rem
}

export function fluid(o: FluidInput) {
  const slope = (o.maxSize - o.minSize) / (o.maxVw - o.minVw);
  const intercept = o.minSize - slope * o.minVw;
  const u = (px: number) => (o.unit === 'rem' ? `${n3(px / o.root, 4)}rem` : `${n3(px, 2)}px`);
  const lo = Math.min(o.minSize, o.maxSize);
  const hi = Math.max(o.minSize, o.maxSize);
  const pref = `${u(intercept)} ${slope >= 0 ? '+' : '-'} ${n3(Math.abs(slope) * 100, 4)}vw`;
  const css = `clamp(${u(lo)}, ${pref}, ${u(hi)})`;
  const at = (vw: number) => Math.min(hi, Math.max(lo, intercept + slope * vw));
  return { css, slope, intercept, at, preferred: pref };
}

export const COMMON_WIDTHS = [320, 375, 414, 768, 1024, 1280, 1440, 1920];
