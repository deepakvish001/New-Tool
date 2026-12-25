/**
 * Indian income tax engine for FY 2025-26 (AY 2026-27) and FY 2026-27 (tax year 2026-27), resident individuals.
 * Finance Act 2026 left the rates as they were; section numbers below are those of the 1961 Act.
 * New regime (section 115BAC) and old regime, rebate u/s 87A (with marginal relief in the new regime),
 * surcharge with marginal relief, 4% health & education cess, rounding u/s 288A/288B.
 */
export type Regime = 'new' | 'old';
export type AgeGroup = 'below60' | 'senior' | 'super';

export interface Slab {
  from: number;
  to: number; // Infinity for the top slab
  rate: number; // percent
}

export const NEW_SLABS: Slab[] = [
  { from: 0, to: 4_00_000, rate: 0 },
  { from: 4_00_000, to: 8_00_000, rate: 5 },
  { from: 8_00_000, to: 12_00_000, rate: 10 },
  { from: 12_00_000, to: 16_00_000, rate: 15 },
  { from: 16_00_000, to: 20_00_000, rate: 20 },
  { from: 20_00_000, to: 24_00_000, rate: 25 },
  { from: 24_00_000, to: Infinity, rate: 30 },
];

export function oldSlabs(age: AgeGroup): Slab[] {
  const exempt = age === 'super' ? 5_00_000 : age === 'senior' ? 3_00_000 : 2_50_000;
  const s: Slab[] = [{ from: 0, to: exempt, rate: 0 }];
  if (exempt < 5_00_000) s.push({ from: exempt, to: 5_00_000, rate: 5 });
  s.push({ from: 5_00_000, to: 10_00_000, rate: 20 }, { from: 10_00_000, to: Infinity, rate: 30 });
  return s;
}

export const slabsFor = (regime: Regime, age: AgeGroup) => (regime === 'new' ? NEW_SLABS : oldSlabs(age));

export const STD_DEDUCTION = { new: 75_000, old: 50_000 } as const;
export const REBATE = { new: { limit: 12_00_000, max: 60_000 }, old: { limit: 5_00_000, max: 12_500 } } as const;

export interface SlabRow {
  slab: Slab;
  amount: number;
  tax: number;
}

export function slabTax(income: number, slabs: Slab[]): { total: number; rows: SlabRow[] } {
  const rows: SlabRow[] = [];
  let total = 0;
  for (const s of slabs) {
    const amount = Math.max(0, Math.min(income, s.to) - s.from);
    const tax = (amount * s.rate) / 100;
    total += tax;
    rows.push({ slab: s, amount, tax });
  }
  return { total, rows };
}

/** Tax after the section 87A rebate (and its marginal relief in the new regime). */
export function taxAfterRebate(x: number, regime: Regime, age: AgeGroup) {
  const st = slabTax(x, slabsFor(regime, age)).total;
  const rb = REBATE[regime];
  if (x <= rb.limit) {
    const rebate = Math.min(st, rb.max);
    return { base: st, rebate, rebateRelief: 0, after: st - rebate };
  }
  if (regime === 'new') {
    // Marginal relief: tax may not exceed the income above ₹12 lakh.
    const after = Math.min(st, x - rb.limit);
    return { base: st, rebate: 0, rebateRelief: st - after, after };
  }
  return { base: st, rebate: 0, rebateRelief: 0, after: st };
}

export function surchargeRate(x: number, regime: Regime): number {
  if (x > 5_00_00_000) return regime === 'new' ? 25 : 37;
  if (x > 2_00_00_000) return 25;
  if (x > 1_00_00_000) return 15;
  if (x > 50_00_000) return 10;
  return 0;
}

export interface TaxResult {
  regime: Regime;
  taxable: number;
  slabRows: SlabRow[];
  slabTax: number;
  rebate: number;
  rebateRelief: number;
  afterRebate: number;
  surchargeRate: number;
  surcharge: number;
  surchargeRelief: number;
  cess: number;
  total: number;
  /** Rounded to the nearest ₹10 (section 288B). */
  totalRounded: number;
}

export function computeTax(taxableRaw: number, regime: Regime, age: AgeGroup): TaxResult {
  // Section 288A: total income rounded to the nearest multiple of ₹10.
  const x = Math.max(0, Math.round((Number.isFinite(taxableRaw) ? taxableRaw : 0) / 10) * 10);
  const slabs = slabsFor(regime, age);
  const st = slabTax(x, slabs);
  const t = taxAfterRebate(x, regime, age);
  const rate = surchargeRate(x, regime);
  const surcharge = (t.after * rate) / 100;
  let surchargeRelief = 0;
  if (rate > 0) {
    const T = [5_00_00_000, 2_00_00_000, 1_00_00_000, 50_00_000].find((th) => x > th && surchargeRate(th, regime) !== rate);
    if (T !== undefined) {
      const atT = taxAfterRebate(T, regime, age).after;
      const cap = atT * (1 + surchargeRate(T, regime) / 100) + (x - T);
      const total = t.after + surcharge;
      if (total > cap) surchargeRelief = Math.min(surcharge, total - cap);
    }
  }
  const netSurcharge = surcharge - surchargeRelief;
  const cess = (t.after + netSurcharge) * 0.04;
  const total = t.after + netSurcharge + cess;
  return {
    regime,
    taxable: x,
    slabRows: st.rows,
    slabTax: st.total,
    rebate: t.rebate,
    rebateRelief: t.rebateRelief,
    afterRebate: t.after,
    surchargeRate: rate,
    surcharge,
    surchargeRelief,
    cess,
    total,
    totalRounded: Math.round(total / 10) * 10,
  };
}

export interface IncomeInput {
  age: AgeGroup;
  salaried: boolean;
  salary: number;
  other: number;
  // Old-regime items
  basic: number;
  hraReceived: number;
  rent: number;
  metro: boolean;
  profTax: number;
  c80: number;
  d80self: number;
  d80parents: number;
  parentsSenior: boolean;
  homeLoan: number;
  nps1b: number;
  otherDed: number;
  // Both regimes
  employerNps: number;
}

export interface Line {
  label: string;
  amount: number;
  hint?: string;
}

export interface RegimeCalc {
  regime: Regime;
  gross: number;
  std: number;
  exemptions: Line[];
  deductions: Line[];
  totalReductions: number;
  tax: TaxResult;
}

const n0 = (v: number) => (Number.isFinite(v) && v > 0 ? v : 0);

export function hraExemption(basic: number, hraReceived: number, rent: number, metro: boolean) {
  const a = n0(hraReceived);
  const b = Math.max(0, n0(rent) - 0.1 * n0(basic));
  const c = (metro ? 0.5 : 0.4) * n0(basic);
  return { actual: a, rentMinus10: b, pctOfBasic: c, exempt: Math.min(a, b, c) };
}

export function computeRegime(i: IncomeInput, regime: Regime): RegimeCalc {
  const salary = n0(i.salary);
  const gross = salary + n0(i.other);
  const std = i.salaried ? Math.min(salary, STD_DEDUCTION[regime]) : 0;
  const exemptions: Line[] = [];
  const deductions: Line[] = [];
  const basic = n0(i.basic);
  if (regime === 'old') {
    if (i.salaried && basic > 0 && n0(i.hraReceived) > 0) {
      const hra = hraExemption(basic, i.hraReceived, i.rent, i.metro);
      if (hra.exempt > 0) exemptions.push({ label: 'HRA exemption u/s 10(13A)', amount: hra.exempt });
    }
    if (i.salaried && n0(i.profTax) > 0) exemptions.push({ label: 'Professional tax u/s 16(iii)', amount: Math.min(n0(i.profTax), 2500) });
    if (n0(i.homeLoan) > 0) exemptions.push({ label: 'Home loan interest u/s 24(b)', amount: Math.min(n0(i.homeLoan), 2_00_000) });
    const senior = i.age !== 'below60';
    const add = (label: string, v: number, cap: number) => {
      const a = Math.min(n0(v), cap);
      if (a > 0) deductions.push({ label, amount: a });
    };
    add('80C (PF, PPF, ELSS, LIC…)', i.c80, 1_50_000);
    add('80D health insurance (self/family)', i.d80self, senior ? 50_000 : 25_000);
    add('80D health insurance (parents)', i.d80parents, i.parentsSenior ? 50_000 : 25_000);
    add('80CCD(1B) NPS (own)', i.nps1b, 50_000);
    add('80CCD(2) employer NPS', i.employerNps, basic > 0 ? 0.1 * basic : Infinity);
    add('Other deductions (80E, 80G, 80TTA…)', i.otherDed, Infinity);
  } else {
    const cap = basic > 0 ? 0.14 * basic : Infinity;
    const a = Math.min(n0(i.employerNps), cap);
    if (a > 0) deductions.push({ label: '80CCD(2) employer NPS', amount: a });
  }
  const totalReductions = std + [...exemptions, ...deductions].reduce((s, l) => s + l.amount, 0);
  const taxable = Math.max(0, gross - totalReductions);
  return { regime, gross, std, exemptions, deductions, totalReductions, tax: computeTax(taxable, regime, i.age) };
}

/** Smallest old-regime deductions (beyond the standard deduction) at which the old regime costs no more than the new one. */
export function breakEvenDeductions(i: IncomeInput, newTax: number): number | null {
  const gross = n0(i.salary) + n0(i.other);
  const std = i.salaried ? Math.min(n0(i.salary), STD_DEDUCTION.old) : 0;
  const base = Math.max(0, gross - std);
  const oldAt = (d: number) => computeTax(Math.max(0, base - d), 'old', i.age).total;
  if (oldAt(0) <= newTax) return 0;
  if (oldAt(base) > newTax) return null;
  let lo = 0;
  let hi = base;
  for (let k = 0; k < 60; k++) {
    const mid = (lo + hi) / 2;
    if (oldAt(mid) <= newTax) hi = mid;
    else lo = mid;
  }
  return Math.ceil(hi / 100) * 100;
}

export function slabLabel(s: Slab): string {
  const f = (n: number) => '₹' + n.toLocaleString('en-IN');
  if (s.to === Infinity) return `Above ${f(s.from)}`;
  return `${f(s.from)} – ${f(s.to)}`;
}
