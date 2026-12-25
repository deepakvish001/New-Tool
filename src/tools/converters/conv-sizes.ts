/** Shoe, ring and clothing sizes, height converter, paper size reference. */
import type { ToolMount } from '../types';
import {
  h, stack, panel, field, input, numberInput, select, segmented, statGrid, table, setChildren, copyButton, button, downloadText, grid2, notice, type SelectOption,
} from '../../lib/ui';
import { csv, feetInches, inchFraction, parseNum, show } from './_conv-num';
import { presets } from '../../lib/preset';

type Row = (string | number)[];

/** Table whose best row is highlighted. */
function markedTable(headers: string[], rows: Row[], active: number) {
  const el = table(headers, rows.map((r) => r.map(String)));
  const tr = el.querySelectorAll('tbody tr')[active] as HTMLElement | undefined;
  if (tr) {
    tr.style.background = 'var(--accent-soft)';
    tr.style.fontWeight = '600';
  }
  return el;
}
const csvButton = (get: () => (string | number)[][], name: string) =>
  button('CSV', { icon: 'download', size: 'sm', variant: 'ghost', onClick: () => downloadText(csv(get()), name, 'text/csv;charset=utf-8') });

const nearestIndex = (rows: Row[], col: number, v: number) => {
  let best = 0;
  rows.forEach((r, i) => {
    if (Math.abs(Number(r[col]) - v) < Math.abs(Number(rows[best][col]) - v)) best = i;
  });
  return best;
};

// ------------------------------------------------------------------ shoes
interface SizeChart {
  label: string;
  headers: string[];
  rows: Row[];
  /** Column of the body measurement in cm. */
  measure: number;
  measureLabel: string;
  start: [number, string];
}
/** Typical sports shoe chart. Foot length in cm is the last column. */
const SHOES: Record<string, SizeChart> = {
  men: {
    label: 'Men', headers: ['US men', 'UK / India', 'EU', 'Foot length (cm)'], measure: 3, measureLabel: 'Foot length', start: [1, '8'],
    rows: [
      ['6', '5.5', '38.5', 24], ['6.5', '6', '39', 24.5], ['7', '6', '40', 25], ['7.5', '6.5', '40.5', 25.5], ['8', '7', '41', 26], ['8.5', '7.5', '42', 26.5],
      ['9', '8', '42.5', 27], ['9.5', '8.5', '43', 27.5], ['10', '9', '44', 28], ['10.5', '9.5', '44.5', 28.5], ['11', '10', '45', 29], ['11.5', '10.5', '45.5', 29.5],
      ['12', '11', '46', 30], ['12.5', '11.5', '47', 30.5], ['13', '12', '47.5', 31], ['14', '13', '48.5', 32], ['15', '14', '49.5', 33],
    ],
  },
  women: {
    label: 'Women', headers: ['US women', 'UK / India', 'EU', 'Foot length (cm)'], measure: 3, measureLabel: 'Foot length', start: [1, '5'],
    rows: [
      ['5', '2.5', '35.5', 22], ['5.5', '3', '36', 22.5], ['6', '3.5', '36.5', 23], ['6.5', '4', '37.5', 23.5], ['7', '4.5', '38', 24], ['7.5', '5', '38.5', 24.5],
      ['8', '5.5', '39', 25], ['8.5', '6', '40', 25.5], ['9', '6.5', '40.5', 26], ['9.5', '7', '41', 26.5], ['10', '7.5', '42', 27], ['10.5', '8', '42.5', 27.5],
      ['11', '8.5', '43', 28], ['11.5', '9', '44', 28.5], ['12', '9.5', '44.5', 29],
    ],
  },
  kids: {
    label: 'Kids', headers: ['US kids', 'UK / India', 'EU', 'Foot length (cm)'], measure: 3, measureLabel: 'Foot length', start: [1, '10.5'],
    rows: [
      ['5C', '4.5', '21', 11], ['6C', '5.5', '22', 12], ['7C', '6.5', '23.5', 13], ['8C', '7.5', '25', 14], ['9C', '8.5', '26', 15], ['10C', '9.5', '27', 16],
      ['11C', '10.5', '28', 17], ['12C', '11.5', '29.5', 18], ['13C', '12.5', '31', 19], ['1Y', '13.5', '32', 20], ['2Y', '1.5', '33.5', 21], ['3Y', '2.5', '35', 22],
      ['4Y', '3.5', '36', 23], ['5Y', '4.5', '37.5', 23.5], ['6Y', '5.5', '38.5', 24], ['7Y', '6', '40', 25],
    ],
  },
};

// ------------------------------------------------------------------ clothing
const inch = (n: number) => Math.round(n * 2.54);
const letters = ['XXS', 'XS', 'S', 'S', 'M', 'L', 'XL', 'XXL', '3XL'];
const CLOTHES: Record<string, SizeChart> = {
  'women-tops': {
    label: 'Women: dresses and tops', headers: ['Letter', 'US', 'UK / India / AU', 'EU (Germany)', 'France', 'Italy', 'Japan', 'Bust (cm)', 'Waist (cm)', 'Hip (cm)'],
    measure: 7, measureLabel: 'Bust', start: [2, '10'],
    rows: letters.map((l, i) => {
      const uk = 4 + i * 2;
      return [l, String(uk - 4), String(uk), String(uk + 26), String(uk + 28), String(uk + 32), uk < 6 ? '3' : String(uk - 1), 71 + i * 5, 53 + i * 5, 78 + i * 5];
    }),
  },
  'women-jeans': {
    label: 'Women: jeans and trousers', headers: ['Waist tag (in)', 'US', 'UK / India / AU', 'EU (Germany)', 'Letter', 'Body waist (cm)', 'Hip (cm)'],
    measure: 5, measureLabel: 'Body waist', start: [0, '28'],
    rows: [
      ['24', '00', '4', '30', 'XXS', 61, 86], ['25', '0', '4', '30', 'XS', 63, 89], ['26', '2', '6', '32', 'XS', 66, 91], ['27', '4', '8', '34', 'S', 68, 94], ['28', '6', '10', '36', 'S', 71, 96],
      ['29', '8', '12', '38', 'M', 74, 99], ['30', '10', '14', '40', 'M', 76, 102], ['31', '12', '16', '42', 'L', 80, 105], ['32', '14', '18', '44', 'L', 84, 109], ['34', '16', '20', '46', 'XL', 88, 113],
    ],
  },
  'men-tops': {
    label: 'Men: T-shirts, jackets and suits', headers: ['Letter', 'US / UK / India (chest in)', 'EU / Italy', 'Chest (cm)'],
    measure: 3, measureLabel: 'Chest', start: [1, '40'],
    rows: ([['XS', 34], ['S', 36], ['M', 38], ['M', 40], ['L', 42], ['L', 44], ['XL', 46], ['XXL', 48], ['XXL', 50], ['3XL', 52]] as [string, number][]).map(([l, c]) => [l, String(c), String(c + 10), inch(c)]),
  },
  'men-shirts': {
    label: 'Men: formal shirts (collar)', headers: ['Letter', 'US / UK collar (in)', 'EU / India collar (cm)', 'Neck (cm)'],
    measure: 3, measureLabel: 'Neck', start: [2, '39'],
    rows: [
      ['S', '14', '36', 35.6], ['S', '14.5', '37', 36.8], ['M', '15', '38', 38.1], ['M', '15.5', '39', 39.4], ['L', '16', '41', 40.6], ['L', '16.5', '42', 41.9], ['XL', '17', '43', 43.2], ['XL', '17.5', '44', 44.5], ['XXL', '18', '46', 45.7],
    ],
  },
  'men-trousers': {
    label: 'Men: jeans and trousers', headers: ['US / UK / India waist (in)', 'EU / Italy', 'Letter', 'Waist (cm)'],
    measure: 3, measureLabel: 'Waist', start: [0, '32'],
    rows: ([[28, 'XS'], [29, 'XS'], [30, 'S'], [31, 'S'], [32, 'M'], [33, 'M'], [34, 'L'], [36, 'L'], [38, 'XL'], [40, 'XL'], [42, 'XXL'], [44, 'XXL']] as [number, string][]).map(([w, l]) => [String(w), String(w + 16), l, inch(w)]),
  },
};

function sizeTool(charts: Record<string, SizeChart>, groupLabel: string, note: string, prefix: string, example: Record<string, number>): ToolMount {
  return (root) => {
    const ids = Object.keys(charts);
    let id = ids[0];
    let active = 0;
    const chartSel = select(ids.map((i) => ({ value: i, label: charts[i].label })), { value: id, onChange: (v) => { id = v; reset(); } });
    const sysSel = select([], { onChange: () => fillSizes() });
    const sizeSel = select([], { onChange: () => pick() });
    const measure = input({ attrs: { inputmode: 'decimal', autocomplete: 'off' }, onInput: () => byMeasure() });
    let unit = 'cm';
    const unitSeg = segmented([{ value: 'cm', label: 'cm' }, { value: 'in', label: 'inches' }], {
      value: 'cm',
      onChange: (v) => {
        const n = parseNum(measure.value);
        if (Number.isFinite(n)) measure.value = show(v === 'in' ? n / 2.54 : n * 2.54, '2', false);
        unit = v;
        byMeasure();
      },
    });
    const measureLabel = h('span', { class: 'tk-label' }, '');
    const msg = h('div', { class: 'tk-hint', 'aria-live': 'polite' });
    const stats = statGrid([]);
    const box = h('div');
    const chart = () => charts[id];
    // Columns that hold a size, not a body measurement in cm.
    const systems = () => chart().headers.map((t, i) => ({ t, i })).filter((x) => typeof chart().rows[0][x.i] === 'string');

    function fillSizes(value?: string) {
      const c = Number(sysSel.value);
      const seen = new Set<string>();
      const opts: SelectOption[] = [];
      for (const r of chart().rows) {
        const v = String(r[c]);
        if (!seen.has(v)) opts.push({ value: v, label: v });
        seen.add(v);
      }
      const keep = value ?? String(chart().rows[active]?.[c] ?? '');
      sizeSel.replaceChildren(...opts.map((o) => h('option', { value: (o as { value: string }).value }, (o as { label: string }).label)));
      sizeSel.value = keep;
      if (!sizeSel.value) sizeSel.selectedIndex = 0;
    }
    function reset() {
      const c = chart();
      active = 0;
      sysSel.replaceChildren(...systems().map((s) => h('option', { value: String(s.i) }, s.t)));
      sysSel.value = String(c.start[0]);
      fillSizes(c.start[1]);
      measureLabel.textContent = `Or start from your ${c.measureLabel.toLowerCase()}`;
      measure.value = '';
      measure.placeholder = `e.g. ${example[id] ?? c.rows[4][c.measure]}`;
      pick();
    }
    function pick() {
      const col = Number(sysSel.value);
      // Some brands map one size to two rows; the first match is kept.
      active = Math.max(0, chart().rows.findIndex((r) => String(r[col]) === sizeSel.value));
      measure.value = '';
      msg.textContent = '';
      draw();
    }
    function byMeasure() {
      const raw = measure.value.trim();
      if (!raw) {
        msg.textContent = '';
        return;
      }
      const n = parseNum(raw);
      const c = chart();
      if (!Number.isFinite(n) || n <= 0) {
        msg.textContent = 'Enter a length such as 26.5.';
        return;
      }
      const cm = unit === 'in' ? n * 2.54 : n;
      const lo = Number(c.rows[0][c.measure]);
      const hi = Number(c.rows[c.rows.length - 1][c.measure]);
      if (cm < lo * 0.9 || cm > hi * 1.1) {
        msg.textContent = `This chart covers a ${c.measureLabel.toLowerCase()} from ${lo} to ${hi} cm. Check the value and the unit.`;
        return;
      }
      // Go up when between sizes, so the item is not too tight.
      const up = c.rows.findIndex((r) => Number(r[c.measure]) >= cm - 0.15);
      active = up < 0 ? c.rows.length - 1 : up;
      fillSizes(String(c.rows[active][Number(sysSel.value)]));
      msg.textContent = up < 0 ? `${show(cm, '1')} cm is above the largest size here (${hi} cm). The largest size is shown.` : `Smallest size that fits ${show(cm, '1')} cm.`;
      draw();
    }
    function draw() {
      const c = chart();
      const r = c.rows[active];
      stats.update(c.headers.map((t, i) => (typeof r[i] === 'number' ? { label: t, value: `${r[i]} cm`, hint: `${show(Number(r[i]) / 2.54, '1')} in` } : { label: t, value: String(r[i]) })).map((s) => ({ ...s, label: s.label.replace(' (cm)', '') })));
      setChildren(box, markedTable(c.headers, c.rows, active));
    }

    root.append(
      stack(
        panel(
          null,
          h('div', { class: 'tk-options' }, field(groupLabel, chartSel), field('Size system you know', sysSel), field('Your size', sizeSel)),
          h('div', { class: 'tk-field', style: 'margin-top:12px' }, measureLabel, h('div', { class: 'tk-row' }, measure, unitSeg), msg),
          h('div', { style: 'margin-top:16px' }, stats),
          h('div', { class: 'tk-row', style: 'margin-top:12px' }, copyButton(() => chart().headers.map((t, i) => `${t}: ${chart().rows[active][i]}`).join('\n'), 'Copy sizes')),
        ),
        panel({ title: 'Full size chart', actions: [csvButton(() => [chart().headers, ...chart().rows], `${prefix}.csv`)] }, box),
        notice(note),
      ),
    );
    reset();
  };
}

// ------------------------------------------------------------------ rings
const ringUs = (d: number) => (d - 11.63) / 0.8128;
const ringDia: Record<string, (v: number) => number> = {
  us: (v) => 11.63 + 0.8128 * v,
  uk: (v) => (37.8 + 1.25 * v) / Math.PI,
  eu: (v) => v / Math.PI,
  india: (v) => (v + 40) / Math.PI,
  japan: (v) => 13 + (v - 1) / 3,
  dia: (v) => v,
};
const halfText = (n: number) => {
  const r = Math.round(n * 2) / 2;
  return r % 1 ? `${Math.floor(r) || ''}½` : String(r);
};
const ukLetter = (n: number) => {
  const r = Math.max(0, Math.round(n * 2) / 2);
  const i = Math.floor(r);
  const base = i <= 25 ? String.fromCharCode(65 + i) : `Z+${i - 25}`;
  return base + (r % 1 ? '½' : '');
};
export function ringSizes(d: number) {
  const c = d * Math.PI;
  return {
    us: Math.round(ringUs(d) * 4) / 4,
    uk: ukLetter((c - 37.8) / 1.25),
    eu: Math.round(c),
    india: Math.round(c - 40),
    japan: Math.round((d - 13) * 3 + 1),
    d,
    c,
  };
}
const ringTool: ToolMount = (root) => {
  const list = (from: number, to: number, step: number) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);
  const systems = {
    us: { label: 'US / Canada size', values: list(3, 15, 0.5), text: halfText, start: 7 },
    uk: { label: 'UK / Australia letter', values: list(5, 29, 0.5), text: ukLetter, start: 13 },
    eu: { label: 'EU / ISO size', values: list(44, 76, 1), text: String, start: 54 },
    india: { label: 'Indian size', values: list(4, 36, 1), text: String, start: 14 },
    japan: { label: 'Japanese size', values: list(3, 35, 1), text: String, start: 14 },
    dia: { label: 'Inside diameter (mm)', values: [], text: String, start: 17.3 },
    circ: { label: 'Finger circumference (mm)', values: [], text: String, start: 54.4 },
  };
  type Sys = keyof typeof systems;
  let sys: Sys = 'us';
  const sysSel = select(Object.entries(systems).map(([value, s]) => ({ value, label: s.label })), { value: 'us', onChange: (v) => { sys = v as Sys; build(); update(); } });
  const sizeSel = select([], { onChange: () => update() });
  const num = input({ attrs: { inputmode: 'decimal', autocomplete: 'off' }, onInput: () => update() });
  const slot = h('div', { class: 'tk-field' });
  const msg = h('div', { class: 'tk-hint', role: 'status' });
  const stats = statGrid([]);
  const box = h('div');
  let copy = '';
  const headers = ['US / Canada', 'UK / Australia', 'EU / ISO', 'India', 'Japan', 'Diameter (mm)', 'Circumference (mm)'];
  const rows: Row[] = list(3, 13, 0.5).map((x) => {
    const r = ringSizes(ringDia.us(x));
    return [halfText(x), r.uk, r.eu, r.india, r.japan, r.d.toFixed(1), r.c.toFixed(1)];
  });
  function build() {
    const s = systems[sys];
    if (s.values.length) {
      sizeSel.replaceChildren(...s.values.map((v) => h('option', { value: String(v) }, s.text(v))));
      sizeSel.value = String(s.start);
      setChildren(slot, h('span', { class: 'tk-label' }, 'Size'), sizeSel);
      sizeSel.setAttribute('aria-label', 'Size');
    } else {
      num.value = String(s.start);
      num.setAttribute('aria-label', s.label);
      setChildren(slot, h('span', { class: 'tk-label' }, 'Millimetres'), num);
    }
  }
  function update() {
    const v = systems[sys].values.length ? Number(sizeSel.value) : parseNum(num.value);
    const d = sys === 'circ' ? v / Math.PI : ringDia[sys](v);
    if (!Number.isFinite(d) || d < 13 || d > 26) {
      msg.textContent = 'Enter an inside diameter of 13 to 26 mm, or a circumference of 41 to 81 mm.';
      stats.update([]);
      setChildren(box, table(headers, rows.map((r) => r.map(String))));
      return;
    }
    msg.textContent = '';
    const r = ringSizes(d);
    stats.update([
      { label: 'US / Canada', value: show(r.us, '2') },
      { label: 'UK / Australia', value: r.uk },
      { label: 'EU / ISO', value: r.eu },
      { label: 'India', value: r.india },
      { label: 'Japan', value: r.japan },
      { label: 'Inside diameter', value: `${d.toFixed(1)} mm`, hint: `${(d / 25.4).toFixed(3)} in` },
      { label: 'Circumference', value: `${r.c.toFixed(1)} mm`, hint: `${(r.c / 25.4).toFixed(2)} in` },
    ]);
    copy = `Ring size: US ${show(r.us, '2')}, UK ${r.uk}, EU ${r.eu}, India ${r.india}, Japan ${r.japan}, ${d.toFixed(1)} mm inside diameter`;
    setChildren(box, markedTable(headers, rows, nearestIndex(rows, 5, d)));
  }
  root.append(
    stack(
      panel(
        null,
        h('div', { class: 'tk-options' }, field('What do you know?', sysSel), slot),
        msg,
        h('div', { style: 'margin-top:16px' }, stats),
        h('div', { class: 'tk-row', style: 'margin-top:12px' }, copyButton(() => copy, 'Copy sizes')),
      ),
      panel(
        'Measure at home',
        h('div', null, 'With a ring that fits: lay it on a ruler and read the widest inside distance in millimetres. That is the inside diameter.'),
        h('div', null, 'Without a ring: wrap a thin paper strip around the finger, mark where it meets, then measure the strip flat. That is the circumference.'),
        h('div', { class: 'tk-hint' }, 'Measure in the evening, when fingers are largest, and check that the ring passes over the knuckle. Go up half a size for bands wider than 6 mm.'),
      ),
      panel({ title: 'Ring size chart', actions: [csvButton(() => [headers, ...rows], 'ring-sizes.csv')] }, box, h('div', { class: 'tk-hint' }, 'Worked out from the inside diameter and rounded to the nearest size. Printed charts from jewellers can differ by half a size or one number, so confirm with the shop before you order.')),
    ),
  );
  build();
  update();
};

// ------------------------------------------------------------------ height
const heightTool: ToolMount = (root) => {
  let last: 'ft' | 'cm' = 'ft';
  const given = presets();
  const ft = numberInput({ value: given.ft ?? 5, min: 0, max: 9, step: 1, onInput: () => { last = 'ft'; update(); } });
  const inch_ = input({ value: given.inch ?? (given.ft ? '0' : '7'), attrs: { inputmode: 'decimal', autocomplete: 'off' }, onInput: () => { last = 'ft'; update(); } });
  const cm = input({ attrs: { inputmode: 'decimal', autocomplete: 'off' }, onInput: () => { last = 'cm'; update(); } });
  const big = h('div', { class: 'tk-big-result', 'aria-live': 'polite' });
  const sub = h('div', { class: 'tk-hint' });
  const stats = statGrid([]);
  const steps = h('div', { class: 'tk-col' });
  const box = h('div');
  const headers = ['Feet and inches', 'Total inches', 'Centimetres', 'Metres'];
  const rows: Row[] = Array.from({ length: 27 }, (_, i) => 54 + i).map((t) => [`${Math.floor(t / 12)}'${t % 12}"`, t, (t * 2.54).toFixed(1), (t * 0.0254).toFixed(2)]);
  function fail(text: string) {
    if (last === 'ft') cm.value = '';
    else ft.value = inch_.value = '';
    big.textContent = '—';
    sub.textContent = text;
    stats.update([]);
    setChildren(steps);
    setChildren(box, table(headers, rows.map((r) => r.map(String))));
  }
  function update() {
    let total: number;
    if (last === 'ft') {
      const f = ft.value.trim() === '' ? 0 : Number(ft.value);
      const i = inch_.value.trim() === '' ? 0 : parseNum(inch_.value);
      if (ft.value.trim() === '' && inch_.value.trim() === '') return fail('Enter a height in feet and inches, or in centimetres.');
      if (!Number.isFinite(f) || !Number.isFinite(i) || f < 0 || i < 0) return fail('Use numbers of zero or more, for example 5 feet and 7 1/2 inches.');
      total = f * 12 + i;
    } else {
      const c = parseNum(cm.value);
      if (!cm.value.trim()) return fail('Enter a height in feet and inches, or in centimetres.');
      if (!Number.isFinite(c) || c < 0) return fail('Enter centimetres as a number, for example 172.5.');
      total = c / 2.54;
    }
    if (total <= 0) return fail('Enter a height above zero.');
    if (total > 120) return fail('This page is for people, so it stops at 10 feet (304.8 cm).');
    const c = last === 'cm' ? parseNum(cm.value) : total * 2.54;
    if (last === 'ft') cm.value = show(c, '1', false);
    else {
      const r = Math.round(total * 10) / 10;
      const f = Math.floor(r / 12 + 1e-9);
      ft.value = String(f);
      inch_.value = String(Number(Math.max(0, r - f * 12).toFixed(1)));
    }
    const fi = feetInches(total);
    big.textContent = last === 'ft' ? `${show(c, '1')} cm` : fi;
    sub.textContent = `${fi} = ${show(c, '1')} cm`;
    stats.update([
      { label: 'Metres', value: `${show(c / 100, '3')} m` },
      { label: 'Total inches', value: show(total, '2') },
      { label: 'Decimal feet', value: show(total / 12, '3'), hint: 'Not the same as feet and inches' },
      { label: 'Nearest half inch', value: `${Math.floor(Math.round(total * 2) / 24)} ft ${inchFraction((Math.round(total * 2) / 2) % 12, 2)} in` },
    ]);
    const f = Math.floor(total / 12 + 1e-9);
    const rest = Math.max(0, total - f * 12);
    setChildren(
      steps,
      (last === 'ft'
        ? [`1. ${f} ft × 12 = ${f * 12} in`, `2. ${f * 12} + ${show(rest, '3')} = ${show(total, '3')} in`, `3. ${show(total, '3')} × 2.54 = ${show(c, '2')} cm`]
        : [`1. ${show(c, '2')} ÷ 2.54 = ${show(total, '3')} in`, `2. ${show(total, '3')} ÷ 12 = ${f} whole feet`, `3. ${show(rest, '3')} in left over, so ${fi}`]
      ).map((t) => h('div', null, t)),
    );
    const at = nearestIndex(rows, 1, total);
    setChildren(box, markedTable(headers, rows, Math.abs(Number(rows[at][1]) - total) <= 0.51 ? at : -1));
  }
  root.append(
    stack(
      panel(
        null,
        h('div', { class: 'tk-options' }, field('Feet', ft), field('Inches', inch_, 'Fractions such as 7 1/2 work'), field('Centimetres', cm)),
        h('div', { style: 'margin-top:16px' }, big, sub),
        h('div', { class: 'tk-row', style: 'margin:12px 0' }, copyButton(() => sub.textContent ?? '', 'Copy result')),
        stats,
      ),
      panel('Worked example with your height', steps),
      panel({ title: 'Height chart, 4 ft 6 in to 6 ft 8 in', actions: [csvButton(() => [headers, ...rows], 'height-chart.csv')] }, box),
    ),
  );
  update();
};

// ------------------------------------------------------------------ paper
type Paper = { n: string; g: string; w: number; h: number; use: string };
const iso = (g: string, letter: string, sizes: [number, number][], uses: Record<number, string>): Paper[] => sizes.map(([w, hh], i) => ({ n: `${letter}${i}`, g, w, h: hh, use: uses[i] ?? '' }));
const us = (n: string, wi: number, hi: number, use: string, g = 'US and North America'): Paper => ({ n, g, w: wi * 25.4, h: hi * 25.4, use });
const PAPERS: Paper[] = [
  ...iso('ISO A', 'A', [[841, 1189], [594, 841], [420, 594], [297, 420], [210, 297], [148, 210], [105, 148], [74, 105], [52, 74], [37, 52], [26, 37]], {
    0: 'Technical drawings, posters', 1: 'Posters, flip charts', 2: 'Posters, drawings', 3: 'Drawings, large tables', 4: 'Letters, office printing, forms', 5: 'Notebooks, flyers', 6: 'Postcards, invitations', 7: 'Small flyers, tickets', 8: 'Cards, vouchers',
  }),
  ...iso('ISO B', 'B', [[1000, 1414], [707, 1000], [500, 707], [353, 500], [250, 353], [176, 250], [125, 176], [88, 125], [62, 88], [44, 62], [31, 44]], { 2: 'Posters', 4: 'Large envelopes', 5: 'Books', 6: 'Small books', 7: 'Passports (ID-3)' }),
  ...iso('ISO C envelopes', 'C', [[917, 1297], [648, 917], [458, 648], [324, 458], [229, 324], [162, 229], [114, 162], [81, 114], [57, 81], [40, 57], [28, 40]], { 4: 'Holds A4 flat', 5: 'Holds A4 folded once', 6: 'Holds A4 folded twice' }),
  { n: 'DL', g: 'ISO C envelopes', w: 110, h: 220, use: 'Holds A4 folded in three' },
  us('Letter', 8.5, 11, 'Office printing in the US and Canada'),
  us('Legal', 8.5, 14, 'Contracts, legal papers'),
  us('Tabloid', 11, 17, 'Small posters, spreadsheets (Ledger when turned)'),
  us('Executive', 7.25, 10.5, 'Personal letterheads'),
  us('Half Letter (Statement)', 5.5, 8.5, 'Booklets, planners'),
  us('ANSI C', 17, 22, 'Engineering drawings'),
  us('ANSI D', 22, 34, 'Engineering drawings'),
  us('ANSI E', 34, 44, 'Engineering drawings'),
  us('Arch A', 9, 12, 'Architectural drawings'),
  us('Arch B', 12, 18, 'Architectural drawings'),
  us('Arch C', 18, 24, 'Architectural drawings, posters'),
  us('Arch D', 24, 36, 'Building plans, posters'),
  us('Arch E', 36, 48, 'Building plans'),
  { n: 'JIS B4', g: 'Asia', w: 257, h: 364, use: 'Japan: exam papers, magazines' },
  { n: 'JIS B5', g: 'Asia', w: 182, h: 257, use: 'Japan: notebooks, magazines' },
  us('Folio (F4)', 8.5, 13, 'Files and forms in Asia, often sold as foolscap or FS. Some makers cut it 210 or 215 mm wide', 'Asia'),
  us('Photo 4 × 6 in (10 × 15 cm)', 4, 6, 'Standard photo print', 'Photos and cards'),
  us('Photo 5 × 7 in', 5, 7, 'Framed prints', 'Photos and cards'),
  us('Photo 8 × 10 in', 8, 10, 'Portrait prints', 'Photos and cards'),
  { n: 'Passport photo, India / UK / EU', g: 'Photos and cards', w: 35, h: 45, use: 'Many ID photos. Check the form for the exact size' },
  us('Passport photo, US', 2, 2, 'US passport and visa photos', 'Photos and cards'),
  { n: 'Bank card (ID-1)', g: 'Photos and cards', w: 53.98, h: 85.6, use: 'Debit cards, PAN card, driving licence' },
  { n: 'Business card, EU / UK', g: 'Photos and cards', w: 55, h: 85, use: 'Visiting cards' },
  us('Business card, US', 2, 3.5, 'Visiting cards', 'Photos and cards'),
];
const paperTool: ToolMount = (root) => {
  const groups = [...new Set(PAPERS.map((p) => p.g))];
  const q = input({ placeholder: 'Search: A4, legal, passport, poster', attrs: { type: 'search' }, onInput: () => draw() });
  const group = select([{ value: '', label: 'All families' }, ...groups.map((g) => ({ value: g, label: g }))], { onChange: () => draw() });
  let unit = 'mm';
  const unitSel = select([{ value: 'mm', label: 'Millimetres' }, { value: 'cm', label: 'Centimetres' }, { value: 'in', label: 'Inches' }, { value: 'pt', label: 'Points (1/72 in)' }, { value: 'px', label: 'Pixels at the DPI below' }], { value: 'mm', onChange: (v) => { unit = v; draw(); show2(); } });
  const dpi = numberInput({ value: 300, min: 1, max: 2400, step: 1, onInput: () => { draw(); show2(); } });
  const opt = PAPERS.map((p, i) => ({ value: String(i), label: p.n, group: p.g }));
  const idx = (n: string) => String(PAPERS.findIndex((p) => p.n === n));
  const s1 = select(opt, { value: idx('A4'), onChange: () => show2() });
  const s2 = select(opt, { value: idx('Letter'), onChange: () => show2() });
  let landscape = false;
  const orient = segmented([{ value: 'p', label: 'Portrait' }, { value: 'l', label: 'Landscape' }], { value: 'p', onChange: (v) => { landscape = v === 'l'; draw(); show2(); } });
  const box = h('div');
  const count = h('div', { class: 'tk-hint' });
  const stage = h('div', { style: 'position:relative;height:260px;border:1.5px solid transparent;border-radius:var(--radius);background:var(--surface-2);overflow:hidden' });
  const stats = statGrid([]);
  const dpiOk = () => {
    const d = Number(dpi.value);
    return Number.isFinite(d) && d >= 1 && d <= 2400 ? d : NaN;
  };
  const val = (mm: number, un = unit): string => {
    if (un === 'mm') return show(mm, '1');
    if (un === 'cm') return show(mm / 10, '2');
    if (un === 'in') return show(mm / 25.4, '2');
    if (un === 'pt') return show((mm / 25.4) * 72, '0');
    const d = dpiOk();
    return Number.isFinite(d) ? String(Math.round((mm / 25.4) * d)) : '—';
  };
  const dims = (p: Paper, un = unit) => (landscape ? `${val(p.h, un)} × ${val(p.w, un)} ${un}` : `${val(p.w, un)} × ${val(p.h, un)} ${un}`);
  const headers = ['Size', 'Selected unit', 'Millimetres', 'Inches', 'Pixels at DPI', 'Typical use'];
  let rows: Row[] = [];
  function draw() {
    const words = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const list = PAPERS.filter((p) => (!group.value || p.g === group.value) && words.every((w) => `${p.n} ${p.g} ${p.use}`.toLowerCase().includes(w)));
    rows = list.map((p) => [p.n, dims(p), dims(p, 'mm'), dims(p, 'in'), dims(p, 'px'), p.use]);
    count.textContent = `${list.length} of ${PAPERS.length} sizes`;
    setChildren(box, list.length ? table(headers, rows) : notice('No paper size matches. Try a shorter search or pick "All families".'));
  }
  function show2() {
    const a = PAPERS[Number(s1.value)];
    const b = PAPERS[Number(s2.value)];
    const wOf = (p: Paper) => (landscape ? p.h : p.w);
    const hOf = (p: Paper) => (landscape ? p.w : p.h);
    const width = stage.clientWidth || 600;
    const k = Math.min((width - 32) / Math.max(wOf(a), wOf(b)), 228 / Math.max(hOf(a), hOf(b)));
    const sheet = (p: Paper, color: string, right: boolean) =>
      h(
        'div',
        { style: `position:absolute;left:16px;bottom:16px;width:${(wOf(p) * k).toFixed(1)}px;height:${(hOf(p) * k).toFixed(1)}px;border:2px solid ${color};border-radius:2px;box-sizing:border-box;display:flex;align-items:${right ? 'flex-end' : 'flex-start'};justify-content:${right ? 'flex-end' : 'flex-start'};overflow:hidden` },
        h('span', { style: `font-size:13.5px;padding:2px 5px;color:${color};white-space:nowrap` }, p.n),
      );
    setChildren(stage, sheet(a, 'var(--accent)', false), sheet(b, 'var(--text-2)', true));
    const ratio = (b.w * b.h) / (a.w * a.h);
    const scale = Math.min(b.w / a.w, b.h / a.h) * 100;
    stats.update([
      { label: a.n, value: dims(a), hint: `${show((a.w * a.h) / 100, '0')} cm²` },
      { label: b.n, value: dims(b), hint: `${show((b.w * b.h) / 100, '0')} cm²` },
      { label: 'Area', value: `${show(ratio * 100, '1')}%`, hint: `${b.n} compared with ${a.n}` },
      { label: 'Print scale to fit', value: `${show(scale, '1')}%`, hint: `${a.n} artwork on ${b.n}` },
    ]);
  }
  root.append(
    stack(
      panel(null, h('div', { class: 'tk-options' }, field('Unit', unitSel), field('DPI for pixels', dpi, '300 for print, 96 for screens'), field('Orientation', orient))),
      panel('Compare two sizes', grid2(field('First size', s1), field('Second size', s2)), h('div', { style: 'margin:14px 0' }, stage), stats),
      panel({ title: 'All paper sizes', actions: [csvButton(() => [headers, ...rows], 'paper-sizes.csv')] }, h('div', { class: 'tk-options' }, field('Search', q), field('Family', group)), count, box),
    ),
  );
  draw();
  show2();
  const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => show2());
  ro?.observe(stage);
  return () => ro?.disconnect();
};

export default {
  'shoe-size-converter': sizeTool(SHOES, 'Shoes for', 'This is a typical sports shoe chart. Brands differ by half a size or more, so compare the foot length in centimetres with the chart of the brand you are buying. Most Indian brands print the UK number.', 'shoe-sizes', { men: 27, women: 24.5, kids: 17 }),
  'clothing-size-converter': sizeTool(CLOTHES, 'Garment', 'There is no single world standard for clothes. These are the usual conversions; body measurements are typical values, so check the size guide of the brand before you order.', 'clothing-sizes', { 'women-tops': 88, 'women-jeans': 72, 'men-tops': 100, 'men-shirts': 39, 'men-trousers': 81 }),
  'ring-size-converter': ringTool,
  'height-converter-feet-inches': heightTool,
  'paper-size-reference': paperTool,
} as Record<string, ToolMount>;
