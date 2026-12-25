/** Decimal to fraction and fraction to decimal. */
import type { ToolMount } from '../types';
import { h, stack, panel, field, input, select, statGrid, table, setChildren, copyButton, grid2, type Stat } from '../../lib/ui';
import { approximate, fracText, mixedText, nearest, parseDecimal, parseFraction, reduce, toDecimal, type Frac } from './_conv-frac';

const num = (f: Frac) => {
  const t = toDecimal(f, 14);
  return Number(`${f.n < 0n ? '-' : ''}${t.whole}.${(t.fixed + t.rep.repeat(14)).slice(0, 14) || '0'}`);
};
const round = (n: number, d: number) => (Number.isFinite(n) ? n.toLocaleString('en-US', { maximumFractionDigits: d }) : '—');
const lines = (list: string[]) => list.map((t) => h('div', { style: 'overflow-wrap:anywhere' }, t));
const short = (s: string, max = 60) => (s.length > max ? `${s.slice(0, max)}...` : s);

const decimalToFraction: ToolMount = (root) => {
  let last: 'a' | 'b' = 'a';
  const inA = input({ value: '0.375', onInput: () => { last = 'a'; update(); }, attrs: { autocomplete: 'off', style: 'font-size:1.25rem' } });
  const inB = input({ onInput: () => { last = 'b'; update(); }, attrs: { autocomplete: 'off', style: 'font-size:1.25rem' } });
  const mode = select(
    [
      { value: 'exact', label: 'Exact fraction' },
      ...['8', '16', '32', '64'].map((d) => ({ value: `n${d}`, label: `Round to the nearest 1/${d} (tape measure)` })),
      ...['10', '100', '1000'].map((d) => ({ value: `m${d}`, label: `Closest with denominator up to ${Number(d).toLocaleString('en-US')}` })),
    ],
    { value: 'exact', onChange: () => { last = 'a'; update(); } },
  );
  const big = h('div', { class: 'tk-big-result', style: 'overflow-wrap:anywhere', 'aria-live': 'polite' });
  const sub = h('div', { class: 'tk-hint' });
  const stats = statGrid([]);
  const steps = h('div', { class: 'tk-col' });

  function update() {
    try {
      if (last === 'b') {
        const f = reduce(parseFraction(inB.value));
        const t = toDecimal(f);
        inA.value = t.cut ? String(num(f)) : t.text;
        big.textContent = short(t.text);
        sub.textContent = `${mixedText(f)} as a decimal. Digits in brackets repeat for ever.`;
        stats.update([{ label: 'Percent', value: `${round(num(f) * 100, 6)}%` }, { label: 'Lowest terms', value: fracText(f) }]);
        setChildren(steps, lines([`Divide the top by the bottom: ${f.n} ÷ ${f.d} = ${short(t.text, 80)}`]));
        return;
      }
      const p = parseDecimal(inA.value);
      const exact = p.frac;
      const m = mode.value;
      const out = m === 'exact' ? exact : m[0] === 'n' ? nearest(exact, BigInt(m.slice(1))) : approximate(exact, BigInt(m.slice(1)));
      const same = out.n * exact.d === exact.n * out.d;
      inB.value = mixedText(out);
      big.textContent = mixedText(out);
      const err = num(out) - num(exact);
      sub.textContent = same ? `${inA.value.trim()} = ${fracText(out)} exactly` : `${inA.value.trim()} is about ${fracText(out)} (off by ${err > 0 ? '+' : ''}${Number(err.toPrecision(3))})`;
      const list: Stat[] = [
        { label: 'Improper fraction', value: short(fracText(out), 30) },
        { label: 'Mixed number', value: short(mixedText(out), 30) },
        { label: 'Percent', value: `${round(num(exact) * 100, 6)}%` },
      ];
      if (exact.d > 64n) list.push({ label: 'Nearest 1/16', value: short(mixedText(nearest(exact, 16n)), 30) });
      stats.update(list);
      const top = `${p.whole}${p.fixed}`.replace(/^0+(?=\d)/, '');
      const raw = 10n ** BigInt(p.fixed.length);
      const s: string[] = [];
      const neg = exact.n < 0n ? '-' : '';
      if (p.rep) {
        const nines = 10n ** BigInt(p.rep.length) - 1n;
        s.push(`1. The block "${p.rep}" repeats, so it equals ${p.rep} ÷ ${nines}${p.fixed.length ? ` shifted ${p.fixed.length} place${p.fixed.length > 1 ? 's' : ''} right` : ''}.`);
        s.push(`2. Add the part that does not repeat (${p.whole}${p.fixed ? '.' + p.fixed : ''}) over the common denominator ${raw * nines}.`);
        s.push(`3. Reduce to lowest terms${neg ? ' and put the minus sign back' : ''}: ${fracText(exact)}.`);
      } else if (!p.fixed.length) s.push(`${exact.n} is already a whole number, so the fraction is ${exact.n}/1.`);
      else {
        s.push(`1. There ${p.fixed.length === 1 ? 'is 1 digit' : `are ${p.fixed.length} digits`} after the point, so write it as ${neg}${top}/${raw}.`);
        s.push(`2. Divide top and bottom by their greatest common divisor, ${raw / exact.d}.`);
        s.push(`3. The result is ${fracText(exact)}${exact.d !== 1n && (exact.n > exact.d || -exact.n > exact.d) ? `, or ${mixedText(exact)} as a mixed number` : ''}.`);
      }
      if (!same) s.push(`Then ${m[0] === 'n' ? `round to the nearest 1/${m.slice(1)}` : 'take the closest simple fraction'}: ${mixedText(out)}.`);
      setChildren(steps, lines(s));
    } catch (e) {
      big.textContent = '—';
      sub.textContent = e instanceof Error ? e.message : 'That value cannot be converted.';
      stats.update([]);
      setChildren(steps, h('div', { class: 'tk-hint' }, 'The steps appear here once there is a valid number.'));
      (last === 'a' ? inB : inA).value = '';
    }
  }
  const vals = ['0.0625', '0.1', '0.125', '0.1(6)', '0.1875', '0.2', '0.25', '0.3', '0.3125', '0.(3)', '0.375', '0.4', '0.4375', '0.5', '0.5625', '0.6', '0.625', '0.(6)', '0.6875', '0.7', '0.75', '0.8', '0.8125', '0.8(3)', '0.875', '0.9', '0.9375', '1.5', '2.25'];
  root.append(
    stack(
      panel(
        null,
        grid2(field('Decimal', inA, 'Use brackets for repeating digits: 0.(3) or 0.333...'), field('Fraction', inB, 'For example 3/8 or 1 3/4')),
        h('div', { style: 'margin-top:12px' }, field('Kind of fraction', mode)),
        h('div', { style: 'margin-top:16px' }, big, sub),
        h('div', { class: 'tk-row', style: 'margin:12px 0' }, copyButton(() => big.textContent ?? '', 'Copy result')),
        stats,
      ),
      panel('Steps', steps),
      panel(
        'Common decimals as fractions',
        table(['Decimal', 'Fraction', 'Percent'], vals.map((v) => {
          const f = parseDecimal(v).frac;
          return [v, mixedText(f), `${round(num(f) * 100, 3)}%`];
        })),
      ),
    ),
  );
  update();
};

const fractionToDecimal: ToolMount = (root) => {
  let last: 'a' | 'b' = 'a';
  const inA = input({ value: '5/6', onInput: () => { last = 'a'; update(); }, attrs: { autocomplete: 'off', style: 'font-size:1.25rem' } });
  const inB = input({ onInput: () => { last = 'b'; update(); }, attrs: { autocomplete: 'off', style: 'font-size:1.25rem' } });
  const prec = select([{ value: 'full', label: 'All digits (repeating part in brackets)' }, ...['1', '2', '3', '4', '6', '8', '12'].map((d) => ({ value: d, label: `Round to ${d} decimal${d === '1' ? '' : 's'}` }))], {
    value: 'full',
    onChange: () => { last = 'a'; update(); },
  });
  const big = h('div', { class: 'tk-big-result', style: 'overflow-wrap:anywhere', 'aria-live': 'polite' });
  const sub = h('div', { class: 'tk-hint', style: 'overflow-wrap:anywhere' });
  const stats = statGrid([]);
  const steps = h('div', { class: 'tk-col' });

  /** Exact half-up rounding on the fraction itself. */
  const roundTo = (f: Frac, d: number) => {
    const scale = 10n ** BigInt(d);
    const a = f.n < 0n ? -f.n : f.n;
    const q = (2n * a * scale + f.d) / (2n * f.d);
    const s = String(q).padStart(d + 1, '0');
    return `${f.n < 0n && q ? '-' : ''}${s.slice(0, -d)}.${s.slice(-d)}`;
  };

  function update() {
    try {
      let f: Frac;
      if (last === 'b') {
        f = parseDecimal(inB.value).frac;
        inA.value = mixedText(f);
        big.textContent = short(mixedText(f));
        sub.textContent = `${inB.value.trim()} as a fraction in lowest terms`;
      } else {
        f = parseFraction(inA.value);
        const t = toDecimal(f);
        const out = prec.value === 'full' ? t.text : roundTo(f, Number(prec.value));
        inB.value = t.cut && prec.value === 'full' ? roundTo(f, 20) : out;
        big.textContent = short(out);
        sub.textContent = out.length > 60 ? `All digits: ${out}` : `${inA.value.trim()} = ${out}`;
      }
      const r = reduce(f);
      const t = toDecimal(r);
      stats.update([
        { label: 'Percent', value: `${round(num(r) * 100, 6)}%` },
        { label: 'Lowest terms', value: short(fracText(r), 30) },
        { label: 'Type of decimal', value: t.cut ? 'Very long' : t.rep ? 'Repeating' : t.fixed ? 'Terminating' : 'Whole number', hint: t.cut ? 'Repeats after more than 400 digits' : t.rep ? `${t.rep.length} ${t.rep.length > 1 ? 'digits repeat' : 'digit repeats'}` : undefined },
      ]);
      // First few rows of the long division.
      const a = r.n < 0n ? -r.n : r.n;
      const s = [`${a} ÷ ${r.d} = ${a / r.d} remainder ${a % r.d}`];
      let rem = a % r.d;
      const met = new Set<bigint>();
      for (let i = 0; i < 8 && rem && !met.has(rem); i++) {
        met.add(rem);
        const x = rem * 10n;
        s.push(`Bring down a 0: ${x} ÷ ${r.d} = ${x / r.d} remainder ${x % r.d}`);
        rem = x % r.d;
      }
      if (r.n < 0n) s.push('Work with the positive fraction and put the minus sign back at the end.');
      if (rem) s.push(t.rep ? `${met.has(rem) ? `The remainder ${rem} has come up before` : 'Carry on and a remainder comes back'}, so the digits "${short(t.rep, 40)}" repeat for ever.` : 'The division carries on in the same way.');
      else s.push('The remainder is 0, so the decimal stops here.');
      setChildren(steps, lines(s));
    } catch (e) {
      big.textContent = '—';
      sub.textContent = e instanceof Error ? e.message : 'That value cannot be converted.';
      stats.update([]);
      setChildren(steps, h('div', { class: 'tk-hint' }, 'The long division appears here once there is a valid fraction.'));
      (last === 'a' ? inB : inA).value = '';
    }
  }
  const vals = ['1/2', '1/3', '2/3', '1/4', '3/4', '1/5', '2/5', '3/5', '4/5', '1/6', '5/6', '1/7', '1/8', '3/8', '5/8', '7/8', '1/9', '1/10', '1/11', '1/12', '1/16', '3/16', '5/16', '7/16', '9/16', '11/16', '13/16', '15/16', '1/32', '1/64'];
  root.append(
    stack(
      panel(
        null,
        grid2(field('Fraction', inA, 'Proper, improper or mixed: 5/6, 7/2, 1 3/4'), field('Decimal', inB, 'Brackets mark repeating digits: 0.8(3)')),
        h('div', { style: 'margin-top:12px' }, field('Rounding', prec)),
        h('div', { style: 'margin-top:16px' }, big, sub),
        h('div', { class: 'tk-row', style: 'margin:12px 0' }, copyButton(() => big.textContent ?? '', 'Copy result')),
        stats,
      ),
      panel('Long division', steps),
      panel('Common fractions as decimals', table(['Fraction', 'Decimal', 'Percent'], vals.map((v) => {
        const f = parseFraction(v);
        return [v, toDecimal(f).text, `${round(num(f) * 100, 4)}%`];
      }))),
    ),
  );
  update();
};

export default { 'decimal-to-fraction': decimalToFraction, 'fraction-to-decimal': fractionToDecimal } as Record<string, ToolMount>;
