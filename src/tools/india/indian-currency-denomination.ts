import type { ToolMount } from '../types';
import { h, stack, panel, setChildren, numberInput, statGrid, button, copyButton, downloadButton, tabs, table, checkbox, notice, persisted } from '../../lib/ui';
import { inr } from './_fin';
import { rupeesInWords } from './_words';

const DENOMS: { v: number; kind: 'Note' | 'Coin'; note?: string }[] = [
  { v: 2000, kind: 'Note', note: 'withdrawn, still legal tender' },
  { v: 500, kind: 'Note' },
  { v: 200, kind: 'Note' },
  { v: 100, kind: 'Note' },
  { v: 50, kind: 'Note' },
  { v: 20, kind: 'Note' },
  { v: 10, kind: 'Note' },
  { v: 20, kind: 'Coin' },
  { v: 10, kind: 'Coin' },
  { v: 5, kind: 'Coin' },
  { v: 2, kind: 'Coin' },
  { v: 1, kind: 'Coin' },
];

const mount: ToolMount = (root) => {
  const saved = persisted<number[]>('denomination-counts', []);
  const counts = DENOMS.map((_, i) => saved.get()[i] ?? 0);
  const amountCells: HTMLElement[] = [];
  const stats = statGrid();
  const words = h('p', { style: 'margin:0;font-weight:600' });

  const summaryText = () => {
    const lines = DENOMS.map((d, i) => (counts[i] ? `₹${d.v} ${d.kind.toLowerCase()} × ${counts[i]} = ${inr(d.v * counts[i])}` : '')).filter(Boolean);
    const total = DENOMS.reduce((s, d, i) => s + d.v * counts[i], 0);
    return [...lines, `Total: ${inr(total)}`, rupeesInWords(String(total))].join('\n');
  };

  function recalc() {
    let total = 0;
    let pieces = 0;
    let notes = 0;
    DENOMS.forEach((d, i) => {
      const c = counts[i] || 0;
      total += d.v * c;
      pieces += c;
      if (d.kind === 'Note') notes += c;
      amountCells[i].textContent = c ? inr(d.v * c) : '—';
    });
    stats.update([
      { label: 'Total cash', value: inr(total), big: true },
      { label: 'Notes', value: notes },
      { label: 'Coins', value: pieces - notes },
    ]);
    words.textContent = total ? rupeesInWords(String(total)) : '';
    saved.set(counts);
  }

  const inputs: HTMLInputElement[] = [];
  const rows = DENOMS.map((d, i) => {
    const inp = numberInput({
      value: counts[i] || '',
      min: 0,
      step: 1,
      placeholder: '0',
      onInput: (v) => {
        const n = Math.max(0, Math.floor(Number(v) || 0));
        counts[i] = n;
        recalc();
      },
      attrs: { 'aria-label': `Number of ₹${d.v} ${d.kind.toLowerCase()}s`, style: 'max-width:120px' },
    });
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') inputs[i + 1]?.focus();
    });
    inputs.push(inp);
    const amt = h('span', { style: 'font-variant-numeric:tabular-nums;font-weight:600' }, '—');
    amountCells.push(amt);
    return [h('span', null, h('strong', null, `₹${d.v}`), ' ', h('span', { class: 'tk-hint' }, d.kind + (d.note ? ` (${d.note})` : ''))), '×', inp, amt];
  });

  const counter = h(
    'div',
    { class: 'tk-side' },
    panel({ title: 'Count your cash', actions: [button('Reset', { size: 'sm', variant: 'ghost', icon: 'rotate-ccw', onClick: () => { counts.fill(0); inputs.forEach((x) => (x.value = '')); recalc(); } })] }, table(['Denomination', '', 'Count', 'Amount'], rows)),
    panel(
      { title: 'Total', actions: [copyButton(summaryText, 'Copy summary'), downloadButton('Save', summaryText, 'cash-count.txt')] },
      stats,
      h('div', { style: 'margin-top:12px' }, words),
    ),
  );

  // --- Break an amount into notes ----------------------------------------------------------
  const amt = numberInput({ value: 18765, min: 0, step: 1, onInput: () => breakUp() });
  const no2000 = checkbox('Don’t use ₹2000 notes', { checked: true, onChange: () => breakUp() });
  const coinsToo = checkbox('Use coins for ₹1–₹5', { checked: true, onChange: () => breakUp() });
  const breakOut = h('div', { class: 'tk-col' });
  function breakUp() {
    let left = Math.floor(Number(amt.value) || 0);
    if (left <= 0) return setChildren(breakOut, notice('Enter an amount in whole rupees.', 'info'));
    const total = left;
    const list = [2000, 500, 200, 100, 50, 20, 10, 5, 2, 1].filter((v) => !(no2000.input.checked && v === 2000));
    const rs: (string | number)[][] = [];
    let pieces = 0;
    for (const v of list) {
      const n = Math.floor(left / v);
      if (n) {
        rs.push([`₹${v} ${v <= 5 ? (coinsToo.input.checked ? 'coin' : 'note') : v === 20 || v === 10 ? 'note/coin' : 'note'}`, n, inr(n * v)]);
        pieces += n;
        left -= n * v;
      }
    }
    setChildren(breakOut, statGrid([{ label: 'Fewest pieces', value: pieces, big: true }, { label: 'Amount', value: inr(total) }]), table(['Denomination', 'Count', 'Value'], rs), h('p', { class: 'tk-hint', style: 'margin:0' }, rupeesInWords(String(total))));
  }
  const breaker = panel('Break an amount into notes', h('div', { class: 'tk-row', style: 'margin-bottom:12px' }, amt, no2000, coinsToo), breakOut);
  breaker.hidden = true;

  const t = tabs(
    [
      { id: 'count', label: 'Cash counter' },
      { id: 'break', label: 'Amount → notes' },
    ],
    { onChange: (id) => { counter.hidden = id !== 'count'; breaker.hidden = id !== 'break'; } },
  );
  root.append(stack(t, counter, breaker));
  recalc();
  breakUp();
};

export default mount;
