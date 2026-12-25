import type { ToolMount } from '../types';
import { h, stack, panel, setChildren, statGrid, notice, table, copyButton } from '../../lib/ui';
import { renderOptions, type OptionSpec } from '../../lib/options';
import { inr } from './_fin';

const RATES = ['0.25', '3', '5', '12', '18', '28', '40'];

const fields: OptionSpec[] = [
  { key: 'amount', label: 'Amount (₹)', type: 'number', default: 10000, min: 0, step: 0.01 },
  {
    key: 'mode',
    label: 'The amount is',
    type: 'segmented',
    options: [
      { value: 'add', label: 'Before GST (add GST)' },
      { value: 'remove', label: 'GST-inclusive (remove GST)' },
    ],
    default: 'add',
  },
  {
    key: 'rate',
    label: 'GST rate',
    type: 'segmented',
    options: [...RATES.map((r) => ({ value: r, label: `${r}%` })), { value: 'custom', label: 'Custom' }],
    default: '18',
  },
  { key: 'custom', label: 'Custom GST rate (%)', type: 'number', default: 15, min: 0, max: 100, step: 0.01, showIf: (v) => v.rate === 'custom' },
  {
    key: 'supply',
    label: 'Type of supply',
    type: 'segmented',
    options: [
      { value: 'intra', label: 'Within state (CGST + SGST)' },
      { value: 'inter', label: 'Other state (IGST)' },
    ],
    default: 'intra',
  },
  { key: 'cess', label: 'Compensation cess (%)', type: 'number', default: 0, min: 0, max: 300, step: 0.01, hint: 'Leave at 0. It ended on 1 February 2026 and matters only for older bills.' },
  { key: 'qty', label: 'Quantity (optional)', type: 'number', default: 1, min: 0, step: 1, hint: 'Multiplies the amount (price per unit × quantity).' },
];

function split(amount: number, mode: string, rate: number, cessRate: number) {
  if (mode === 'remove') {
    const base = amount / (1 + (rate + cessRate) / 100);
    const gst = (base * rate) / 100;
    const cess = (base * cessRate) / 100;
    return { base, gst, cess, total: amount };
  }
  const gst = (amount * rate) / 100;
  const cess = (amount * cessRate) / 100;
  return { base: amount, gst, cess, total: amount + gst + cess };
}

const mount: ToolMount = (root) => {
  const out = h('div', { class: 'tk-col' });
  const opts = renderOptions(fields, () => update(), { stack: true });

  function update() {
    const v = opts.values;
    const qty = Number.isFinite(v.qty) && v.qty > 0 ? v.qty : 1;
    const amount = v.amount * qty;
    const rate = v.rate === 'custom' ? v.custom : Number(v.rate);
    const cessRate = Number.isFinite(v.cess) ? v.cess : 0;
    if (!Number.isFinite(amount) || amount < 0) return setChildren(out, notice('Enter an amount.', 'info'));
    if (!Number.isFinite(rate) || rate < 0) return setChildren(out, notice('Enter a valid GST rate.', 'warn'));
    const r = split(amount, v.mode, rate, cessRate);
    const intra = v.supply === 'intra';
    const half = r.gst / 2;
    const summary =
      v.mode === 'remove'
        ? `${inr(amount, 2)} incl. ${rate}% GST = ${inr(r.base, 2)} + ${inr(r.gst, 2)} GST${r.cess ? ` + ${inr(r.cess, 2)} cess` : ''}`
        : `${inr(amount, 2)} + ${rate}% GST (${inr(r.gst, 2)})${r.cess ? ` + cess ${inr(r.cess, 2)}` : ''} = ${inr(r.total, 2)}`;
    const breakdown: (string | number)[][] = [
      ['Taxable value (before GST)', inr(r.base, 2)],
      ...(intra
        ? [
            [`CGST @ ${rate / 2}%`, inr(half, 2)],
            [`SGST / UTGST @ ${rate / 2}%`, inr(half, 2)],
          ]
        : [[`IGST @ ${rate}%`, inr(r.gst, 2)]]),
      ...(r.cess ? [[`Compensation cess @ ${cessRate}%`, inr(r.cess, 2)]] : []),
      ['Total GST', inr(r.gst + r.cess, 2)],
      ['Total amount (incl. GST)', inr(r.total, 2)],
    ];
    const allRates = RATES.map((x) => {
      const rr = split(amount, v.mode, Number(x), 0);
      return [`${x}%`, inr(rr.base, 2), inr(rr.gst, 2), inr(rr.gst / 2, 2), inr(rr.total, 2)];
    });
    setChildren(
      out,
      statGrid([
        { label: v.mode === 'remove' ? 'Amount before GST' : 'Total with GST', value: inr(v.mode === 'remove' ? r.base : r.total, 2), big: true },
        { label: `GST @ ${rate}%`, value: inr(r.gst, 2) },
        intra ? { label: 'CGST + SGST (each)', value: inr(half, 2) } : { label: 'IGST', value: inr(r.gst, 2) },
      ]),
      h('div', { class: 'tk-row' }, h('span', { class: 'tk-mono', style: 'font-size:.88rem;color:var(--text-2)' }, summary), copyButton(() => summary)),
      panel('Tax breakdown', table(['Component', 'Amount'], breakdown)),
      panel(`Same amount at every GST rate (${v.mode === 'remove' ? 'GST-inclusive' : 'before GST'})`, table(['Rate', 'Taxable value', 'GST', 'CGST = SGST', 'Total'], allRates)),
      h(
        'p',
        { class: 'tk-hint', style: 'margin:0' },
        'Formula — add GST: GST = amount × rate ÷ 100. Remove GST: taxable value = amount × 100 ÷ (100 + rate). Within a state the GST is split equally into CGST and SGST (UTGST in union territories); for supplies to another state the full amount is IGST. ',
        'Since 22 September 2025 most goods and services use the 5% and 18% slabs, with 40% for luxury and sin goods; 0.25% (rough diamonds) and 3% (gold, silver) remain. 12% and 28% are here for older bills. Check the current rate for your HSN/SAC code on the GST portal.',
      ),
    );
  }

  root.append(stack(h('div', { class: 'tk-side' }, panel('GST details', opts.el), panel('Result', out))));
  update();
};

export default mount;
