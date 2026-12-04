import type { ToolMount } from '../types';
import { h } from '../../lib/ui';
import { calcTool } from '../../lib/factories';
import { inr, donut, stackedBars, COLORS, disclaimer } from './_fin';

const pos = (n: number) => Number.isFinite(n) && n > 0;
const box = (...els: (HTMLElement | null)[]) => h('div', { class: 'tk-col' }, ...els);
const MF_NOTE = 'Mutual fund returns are market-linked and not guaranteed; past returns do not predict future ones. Equity gains above ₹1.25 lakh a year are taxed as LTCG.';

const lumpsum = calcTool({
  fields: [
    { key: 'p', label: 'One-time investment (₹)', type: 'number', default: 100000, min: 0 },
    { key: 'r', label: 'Expected return (% per year)', type: 'number', default: 12, min: 0, max: 40, step: 0.1 },
    { key: 'y', label: 'Time period', type: 'range', min: 1, max: 40, default: 10, unit: ' yr' },
    { key: 'inf', label: 'Show value in today’s money (inflation)', type: 'checkbox', default: false },
    { key: 'infRate', label: 'Inflation (% per year)', type: 'number', default: 6, min: 0, max: 20, step: 0.1, showIf: (v) => v.inf },
  ],
  compute: (v) => {
    if (!pos(v.p)) return { error: 'Enter the amount you will invest.' };
    const fv = (t: number) => v.p * Math.pow(1 + v.r / 100, t);
    const total = fv(v.y);
    const real = v.inf ? total / Math.pow(1 + (v.infRate || 0) / 100, v.y) : NaN;
    const rows: (string | number)[][] = [];
    const chart: { label: string; a: number; b: number }[] = [];
    for (let y = 1; y <= v.y; y++) {
      rows.push([y, inr(fv(y - 1)), inr(fv(y) - fv(y - 1)), inr(fv(y)), ...(v.inf ? [inr(fv(y) / Math.pow(1 + (v.infRate || 0) / 100, y))] : [])]);
      chart.push({ label: `Y${y}`, a: v.p, b: fv(y) - v.p });
    }
    return {
      results: [
        { label: 'Future value', value: inr(total), big: true },
        { label: 'Invested', value: inr(v.p) },
        { label: 'Estimated returns', value: inr(total - v.p), hint: `${(total / v.p).toFixed(2)}× your money` },
        ...(v.inf ? [{ label: 'Worth in today’s money', value: inr(real), hint: `at ${v.infRate}% inflation` }] : []),
      ],
      element: box(
        donut([
          { label: 'Invested', value: v.p, color: COLORS.invested },
          { label: 'Returns', value: total - v.p, color: COLORS.returns },
        ]),
        stackedBars(chart, { a: 'Invested', b: 'Returns' }),
        disclaimer(MF_NOTE),
      ),
      table: { title: 'Year-wise growth', headers: ['Year', 'Start value', 'Growth', 'End value', ...(v.inf ? ['In today’s money'] : [])], rows, csvName: 'lumpsum-growth.csv' },
      note: 'Future value = P × (1 + r)^t, compounded yearly.',
    };
  },
});

const swp = calcTool({
  fields: [
    { key: 'corpus', label: 'Total investment (₹)', type: 'number', default: 2500000, min: 0 },
    { key: 'w', label: 'Monthly withdrawal (₹)', type: 'number', default: 20000, min: 0 },
    { key: 'r', label: 'Expected return (% per year)', type: 'number', default: 8, min: 0, max: 30, step: 0.1 },
    { key: 'y', label: 'Time period', type: 'range', min: 1, max: 40, default: 15, unit: ' yr' },
    { key: 'inc', label: 'Increase withdrawal every year by (%)', type: 'number', default: 0, min: 0, max: 30, hint: 'To keep up with inflation.' },
  ],
  compute: (v) => {
    if (!pos(v.corpus)) return { error: 'Enter your investment amount.' };
    if (!pos(v.w)) return { error: 'Enter the monthly withdrawal.' };
    const i = v.r / 1200;
    let bal = v.corpus;
    let w = v.w;
    let withdrawn = 0;
    let returns = 0;
    let ranOut = 0;
    const rows: (string | number)[][] = [];
    const chart: { label: string; a: number; b: number }[] = [];
    for (let y = 1; y <= v.y; y++) {
      const opening = bal;
      let yw = 0;
      let yr = 0;
      for (let m = 1; m <= 12; m++) {
        if (bal <= 0) break;
        const gain = bal * i;
        bal += gain;
        yr += gain;
        const take = Math.min(w, bal);
        bal -= take;
        yw += take;
        if (bal <= 0 && !ranOut) ranOut = (y - 1) * 12 + m;
      }
      withdrawn += yw;
      returns += yr;
      rows.push([y, inr(w), inr(opening), inr(yw), inr(yr), inr(bal)]);
      chart.push({ label: `Y${y}`, a: Math.max(0, bal), b: withdrawn });
      w *= 1 + (v.inc || 0) / 100;
    }
    return {
      results: [
        { label: 'Value left at the end', value: inr(Math.max(0, bal)), big: true },
        { label: 'Total withdrawn', value: inr(withdrawn) },
        { label: 'Returns earned', value: inr(returns) },
        ranOut
          ? { label: 'Money runs out in', value: `${Math.floor(ranOut / 12)} yr ${ranOut % 12} mo`, hint: 'Lower the withdrawal or extend returns' }
          : { label: 'Lasts the full period', value: 'Yes', hint: `${v.y} years` },
      ],
      element: box(stackedBars(chart, { a: 'Remaining balance', b: 'Withdrawn so far' }, { a: COLORS.invested, b: COLORS.third }), disclaimer(MF_NOTE + ' Each SWP withdrawal is a redemption and may be taxed as capital gains.')),
      table: { title: 'Year-wise SWP schedule', headers: ['Year', 'Monthly withdrawal', 'Opening balance', 'Withdrawn', 'Returns', 'Closing balance'], rows, csvName: 'swp-schedule.csv' },
      note: 'Each month the balance first earns return ÷ 12, then the withdrawal is paid out.',
    };
  },
});

const stepUp = calcTool({
  fields: [
    { key: 'm', label: 'Monthly SIP (₹)', type: 'number', default: 10000, min: 0 },
    { key: 'step', label: 'Yearly step-up (%)', type: 'number', default: 10, min: 0, max: 100 },
    { key: 'r', label: 'Expected return (% per year)', type: 'number', default: 12, min: 0, max: 40, step: 0.1 },
    { key: 'y', label: 'Time period', type: 'range', min: 1, max: 40, default: 15, unit: ' yr' },
  ],
  compute: (v) => {
    if (!pos(v.m)) return { error: 'Enter your monthly SIP amount.' };
    const i = v.r / 1200;
    let bal = 0;
    let flat = 0;
    let invested = 0;
    let m = v.m;
    const rows: (string | number)[][] = [];
    const chart: { label: string; a: number; b: number }[] = [];
    for (let y = 1; y <= v.y; y++) {
      for (let k = 0; k < 12; k++) {
        bal = (bal + m) * (1 + i);
        flat = (flat + v.m) * (1 + i);
        invested += m;
      }
      rows.push([y, inr(m), inr(invested), inr(bal - invested), inr(bal)]);
      chart.push({ label: `Y${y}`, a: invested, b: bal - invested });
      m *= 1 + (v.step || 0) / 100;
    }
    return {
      results: [
        { label: 'Maturity value', value: inr(bal), big: true },
        { label: 'Total invested', value: inr(invested) },
        { label: 'Estimated returns', value: inr(bal - invested) },
        { label: 'Without step-up', value: inr(flat), hint: `You gain ${inr(bal - flat)} extra` },
      ],
      element: box(
        donut([
          { label: 'Invested', value: invested, color: COLORS.invested },
          { label: 'Returns', value: bal - invested, color: COLORS.returns },
        ]),
        stackedBars(chart, { a: 'Invested', b: 'Returns' }),
        disclaimer(MF_NOTE),
      ),
      table: { title: 'Year-wise SIP growth', headers: ['Year', 'Monthly SIP', 'Total invested', 'Returns', 'Value'], rows, csvName: 'step-up-sip.csv' },
      note: 'SIP instalments are invested at the start of each month and compounded monthly at return ÷ 12. The SIP amount increases by the step-up % once a year.',
    };
  },
});

export default {
  'lumpsum-calculator': lumpsum,
  'swp-calculator': swp,
  'step-up-sip-calculator': stepUp,
} satisfies Record<string, ToolMount>;
