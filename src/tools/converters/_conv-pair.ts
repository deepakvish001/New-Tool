/** Engine for unit pair pages: two linked inputs, formula, worked steps, reference table. */
import type { ToolMount } from '../types';
import {
  h, stack, panel, field, input, select, statGrid, table, setChildren, copyButton, button, downloadText, grid2, persisted,
  type Stat,
} from '../../lib/ui';
import { presets } from '../../lib/preset';
import { clean, csv, factorText, parseFeet, parseNum, parsePi, show } from './_conv-num';

export interface PUnit {
  /** Symbol used after numbers. */
  s: string;
  /** Plural name. */
  n: string;
  /** Accept 5'10" style input (value in feet). */
  feet?: boolean;
  /** Accept "pi/3" style input. */
  pi?: boolean;
  /** People type fractions here, so phones need the full keyboard. */
  frac?: boolean;
}

export interface PSelect {
  label: string;
  hint?: string;
  /** m multiplies the base factor k. */
  /** rename replaces a unit symbol while the option is selected. */
  options: { id: string; label: string; m: number; group?: string; rename?: Record<string, string> }[];
}

export interface PairDef {
  a: PUnit;
  b: PUnit;
  /** b = a * k, or b = a / k when inv is set. Use the exactly defined number for k. */
  k?: number;
  inv?: boolean;
  selects?: PSelect[];
  /** Non-linear conversions. */
  fn?: {
    to: (a: number) => number;
    from: (b: number) => number;
    words: string;
    back: string;
    steps: (a: number, b: number) => string[];
    min?: number;
    minText?: string;
  };
  /** Definition line, e.g. "1 lb = 0.45359237 kg exactly". */
  exact: string;
  tip?: string;
  start: number;
  vals: number[];
  neg?: boolean;
  extra?: (a: number, b: number) => Stat[];
  /** Optional third table column. */
  col?: { title: string; get: (a: number, b: number) => string };
}

const ONE: Record<string, string> = { cups: 'cup', days: 'day', weeks: 'week', months: 'month' };
/** "1 cup" but "2 cups". */
const qty = (n: string, sym: string) => `${n} ${n === '1' ? (ONE[sym] ?? sym) : sym}`;

/** Table values such as 1/3 or π/4 are kept exact and shown with 4 decimals. */
const tidy = (v: number) => show(v, Number(v.toFixed(6)) === v ? '10' : '4');
/** "Grams (g)", but plain "Cups" when name and symbol are the same. */
const title = (name: string, sym: string) => `${name.charAt(0).toUpperCase()}${name.slice(1)}${name === sym ? '' : ` (${sym})`}`;

export function pairTool(slug: string, d: PairDef): ToolMount {
  return (root) => {
    const store = persisted<string>(`conv-precision-${slug}`, 'auto');
    let precision = 'auto';
    try {
      precision = store.get() || 'auto';
    } catch {
      /* storage blocked */
    }

    const parser = (x: PUnit) => (x.feet ? parseFeet : x.pi ? parsePi : parseNum);
    const parseA = parser(d.a);
    const parseB = parser(d.b);
    const mode = (x: PUnit) => (d.neg || x.feet || x.pi || x.frac ? 'text' : 'decimal');
    const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
    let last: 'a' | 'b' = 'a';

    const inA = input({ value: presets().v || show(d.start, '10', false), onInput: () => { last = 'a'; update(); }, attrs: { inputmode: mode(d.a), autocomplete: 'off', 'aria-label': cap(d.a.n) } });
    const inB = input({ onInput: () => { last = 'b'; update(); }, attrs: { inputmode: mode(d.b), autocomplete: 'off', 'aria-label': cap(d.b.n) } });
    for (const el of [inA, inB]) el.style.fontSize = '1.25rem';

    const sels = (d.selects ?? []).map((s) => ({
      spec: s,
      el: select(
        s.options.map((o) => ({ value: o.id, label: o.label, group: o.group })),
        { value: s.options[0].id, onChange: () => update(true) },
      ),
    }));
    const prec = select(
      [{ value: 'auto', label: 'Automatic' }, ...['0', '1', '2', '3', '4', '6', '8', '10'].map((p) => ({ value: p, label: p === '0' ? 'Whole number' : `${p} decimal${p === '1' ? '' : 's'}` }))],
      {
        value: precision,
        onChange: (v) => {
          precision = v;
          try {
            store.set(v);
          } catch {
            /* storage blocked */
          }
          update(true);
        },
      },
    );
    if (!prec.value) prec.value = precision = 'auto';

    const big = h('div', { class: 'tk-big-result', 'aria-live': 'polite' });
    const sub = h('div', { class: 'tk-hint' });
    const extras = statGrid([]);
    const formula = h('div', { class: 'tk-col' });
    const steps = h('div', { class: 'tk-col' });
    const tableBox = h('div');
    let csvRows: string[][] = [];

    const factor = () =>
      sels.reduce((k, s) => k * (s.spec.options.find((o) => o.id === s.el.value)?.m ?? 1), d.k ?? 1);
    const picked = () => sels.map((s) => s.spec.options.find((o) => o.id === s.el.value));
    const sym = (s: string) => picked().find((o) => o?.rename?.[s])?.rename?.[s] ?? s;
    const symA = () => sym(d.a.s);
    const symB = () => sym(d.b.s);
    const conv = (a: number) => (d.fn ? d.fn.to(a) : d.inv ? a / factor() : a * factor());
    const back = (b: number) => (d.fn ? d.fn.from(b) : d.inv ? b * factor() : b / factor());

    function renderStatic() {
      if (d.fn) {
        setChildren(formula, h('div', null, d.fn.words), h('div', null, d.fn.back), h('div', { class: 'tk-hint' }, d.exact), d.tip ? h('div', { class: 'tk-hint' }, `Quick mental estimate: ${d.tip}`) : null);
      } else {
        const K = factor();
        const mul = d.inv ? 1 / K : K;
        const div = d.inv ? K : 1 / K;
        const isInt = (x: number) => Math.abs(x - Math.round(x)) < 1e-9 && x >= 1;
        // Lead with whichever version uses the friendlier number.
        const useDiv = isInt(div) && !isInt(mul);
        const main = useDiv ? `divide by ${factorText(div)}` : `multiply by ${factorText(mul)}`;
        const other = useDiv ? `multiply by ${factorText(mul)}` : `divide by ${factorText(div)}`;
        const same = Math.abs(mul - 1) < 1e-12;
        setChildren(
          formula,
          h('div', null, `To turn ${d.a.n} into ${d.b.n}, ${same ? 'keep the number: the value is the same' : `${main} (or ${other})`}.`),
          same ? null : h('div', null, `To go back from ${d.b.n} to ${d.a.n}, ${useDiv ? `multiply by ${factorText(div)}` : `divide by ${factorText(mul)}`}.`),
          h('div', { class: 'tk-hint' }, d.exact),
          d.tip ? h('div', { class: 'tk-hint' }, `Quick mental estimate: ${d.tip}`) : null,
        );
      }
      const third = d.col;
      const rows = d.vals.map((v) => {
        const r = conv(v);
        return [qty(tidy(v), symA()), qty(show(r, precision), symB()), ...(third ? [third.get(v, r)] : [])];
      });
      // Plain numbers, so a spreadsheet can calculate with them.
      csvRows = d.vals.map((v) => {
        const r = conv(v);
        return [show(v, '10', false), show(r, precision === 'auto' ? '10' : precision, false), ...(third ? [third.get(v, r)] : [])];
      });
      labelA.textContent = title(d.a.n, symA());
      labelB.textContent = title(d.b.n, symB());
      setChildren(tableBox, table([cap(d.a.n), cap(d.b.n), ...(third ? [third.title] : [])], rows));
    }

    function fail(msg: string) {
      big.textContent = '—';
      sub.textContent = msg;
      extras.update([]);
      extras.hidden = true;
      setChildren(steps, h('div', { class: 'tk-hint' }, 'The steps appear here once there is a valid number.'));
      (last === 'a' ? inB : inA).value = '';
    }

    function update(all = false) {
      if (all) renderStatic();
      const src = last === 'a' ? inA : inB;
      const unit = last === 'a' ? d.a : d.b;
      const v = (last === 'a' ? parseA : parseB)(src.value);
      if (!src.value.trim()) return fail(`Type a value in ${d.a.n} or ${d.b.n}.`);
      if (!Number.isFinite(v)) return fail(`"${src.value.slice(0, 30)}" is not a number. Try something like ${unit.feet ? '5.5 or 5\'6"' : unit.pi ? '1.57 or pi/2' : '12.5 or 1 1/2'}.`);
      if (v < 0 && !d.neg) return fail(`${cap(unit.n)} cannot be negative here. Enter zero or more.`);
      const a = last === 'a' ? v : back(v);
      const b = last === 'a' ? conv(v) : v;
      if (d.fn?.min !== undefined && a < d.fn.min - 1e-9) return fail(d.fn.minText ?? 'That value is too low.');
      if (!Number.isFinite(a) || !Number.isFinite(b)) return fail('That number is too large to convert.');
      if (last === 'a') inB.value = show(b, precision, false);
      else inA.value = show(a, precision, false);
      const pa = last === 'a' ? show(a, '10') : show(a, precision);
      const pb = last === 'b' ? show(b, '10') : show(b, precision);
      const sa = symA();
      const sb = symB();
      big.textContent = last === 'a' ? qty(pb, sb) : qty(pa, sa);
      sub.textContent = last === 'a' ? `${qty(pa, sa)} = ${qty(pb, sb)}` : `${qty(pb, sb)} = ${qty(pa, sa)}`;
      const ex = d.extra?.(a, b) ?? [];
      extras.hidden = !ex.length;
      extras.update(ex);
      if (d.fn) setChildren(steps, d.fn.steps(clean(a), clean(b)).map((t) => h('div', null, t)));
      else {
        const K = factor();
        const mul = d.inv ? 1 / K : K;
        const op = (x: number, m: number) => {
          const dv = 1 / m;
          const useDiv = Math.abs(dv - Math.round(dv)) < 1e-9 && dv > 1;
          return useDiv ? `${show(x, '10')} ÷ ${factorText(dv)}` : `${show(x, '10')} × ${factorText(m)}`;
        };
        setChildren(
          steps,
          h('div', null, `1. Start with ${last === 'a' ? qty(show(a, '10'), sa) : qty(show(b, '10'), sb)}.`),
          h('div', null, last === 'a' ? `2. ${op(a, mul)} = ${show(b, '8')}` : `2. ${op(b, 1 / mul)} = ${show(a, '8')}`),
          h('div', null, last === 'a' ? `3. So ${qty(pa, sa)} is ${qty(pb, sb)}.` : `3. So ${qty(pb, sb)} is ${qty(pa, sa)}.`),
        );
      }
    }

    const boxA = field(title(d.a.n, d.a.s), inA);
    const boxB = field(title(d.b.n, d.b.s), inB);
    const labelA = boxA.querySelector('.tk-label')!;
    const labelB = boxB.querySelector('.tk-label')!;
    root.append(
      stack(
        panel(
          null,
          grid2(boxA, boxB),
          h('div', { class: 'tk-options', style: 'margin-top:12px' }, sels.map((s) => field(s.spec.label, s.el, s.spec.hint)), field('Rounding', prec)),
          h('div', { style: 'margin-top:16px' }, big, sub),
          h('div', { class: 'tk-row', style: 'margin-top:12px' }, copyButton(() => sub.textContent ?? '', 'Copy result')),
          extras,
        ),
        grid2(panel('Formula in words', formula), panel('Worked example with your number', steps)),
        panel(
          {
            title: `Common ${d.a.n} to ${d.b.n} values`,
            actions: [
              button('CSV', {
                icon: 'download',
                size: 'sm',
                variant: 'ghost',
                onClick: () => downloadText(csv([[title(d.a.n, symA()), title(d.b.n, symB()), ...(d.col ? [d.col.title] : [])], ...csvRows]), `${slug}-table.csv`, 'text/csv;charset=utf-8'),
              }),
            ],
          },
          tableBox,
        ),
      ),
    );
    update(true);
  };
}
