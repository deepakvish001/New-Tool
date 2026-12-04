import { calcTool } from '../../lib/factories';
import { h } from '../../lib/ui';
import { n3 } from './_css';

const PHI = (1 + Math.sqrt(5)) / 2;
const SVGNS = 'http://www.w3.org/2000/svg';

function spiral(): SVGSVGElement {
  // Golden rectangle subdivided into squares, with the classic spiral arcs.
  const W = 610;
  const H = 377;
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('style', 'width:100%;height:auto;display:block');
  const add = (tag: string, a: Record<string, string | number>) => {
    const e = document.createElementNS(SVGNS, tag);
    for (const [k, v] of Object.entries(a)) e.setAttribute(k, String(v));
    svg.append(e);
  };
  let x = 0;
  let y = 0;
  let w = W;
  let hh = H;
  let d = '';
  const fills = ['#6d5efc', '#8b7ffd', '#a79ffe', '#c3bdfe', '#ddd9ff', '#ece9ff', '#f5f3ff', '#faf9ff'];
  for (let i = 0; i < 8; i++) {
    const dir = i % 4;
    let s: number;
    if (dir === 0) {
      s = hh;
      add('rect', { x, y, width: s, height: s, fill: fills[i], stroke: '#fff', 'stroke-width': 2 });
      d += `${i === 0 ? `M${x},${y + s}` : ''} A${s},${s} 0 0 1 ${x + s},${y}`;
      x += s;
      w -= s;
    } else if (dir === 1) {
      s = w;
      add('rect', { x, y, width: s, height: s, fill: fills[i], stroke: '#fff', 'stroke-width': 2 });
      d += ` A${s},${s} 0 0 1 ${x + s},${y + s}`;
      y += s;
      hh -= s;
    } else if (dir === 2) {
      s = hh;
      add('rect', { x: x + w - s, y, width: s, height: s, fill: fills[i], stroke: '#fff', 'stroke-width': 2 });
      d += ` A${s},${s} 0 0 1 ${x + w - s},${y + s}`;
      w -= s;
    } else {
      s = w;
      add('rect', { x, y: y + hh - s, width: s, height: s, fill: fills[i], stroke: '#fff', 'stroke-width': 2 });
      d += ` A${s},${s} 0 0 1 ${x},${y + hh - s}`;
      hh -= s;
    }
  }
  add('path', { d, fill: 'none', stroke: '#111827', 'stroke-width': 3, 'stroke-linecap': 'round' });
  return svg;
}

export default calcTool({
  fields: [
    { key: 'value', label: 'Your number (size, width, font size…)', type: 'number', default: 960, min: 0 },
    {
      key: 'mode',
      label: 'This number is',
      type: 'segmented',
      options: [
        { value: 'whole', label: 'The total' },
        { value: 'long', label: 'The longer part' },
        { value: 'short', label: 'The shorter part' },
      ],
      default: 'whole',
    },
    { key: 'font', label: 'Font size for typography (px)', type: 'number', default: 16, min: 1 },
  ],
  compute: (v) => {
    if (!Number.isFinite(v.value) || v.value <= 0) return { error: 'Enter a positive number.' };
    let long: number;
    let short: number;
    if (v.mode === 'whole') {
      long = v.value / PHI;
      short = v.value - long;
    } else if (v.mode === 'long') {
      long = v.value;
      short = v.value / PHI;
    } else {
      short = v.value;
      long = v.value * PHI;
    }
    const total = long + short;
    const f = Number.isFinite(v.font) && v.font > 0 ? v.font : 16;
    const scale = [-2, -1, 0, 1, 2, 3, 4].map((i) => [i === 0 ? 'Base' : i > 0 ? `+${i}` : String(i), `${n3(f * PHI ** i, 2)}px`]);
    return {
      results: [
        { label: 'Longer part (a)', value: n3(long, 3), big: true },
        { label: 'Shorter part (b)', value: n3(short, 3) },
        { label: 'Total (a + b)', value: n3(total, 3) },
        { label: 'Total × φ', value: n3(total * PHI, 3) },
        { label: 'Golden rectangle', value: `${n3(total, 1)} × ${n3(total / PHI, 1)}` },
        { label: 'Line height for ' + f + 'px', value: `${n3(f * PHI, 2)}px` },
        { label: 'Ideal line width for ' + f + 'px', value: `${n3((f * PHI) ** 2, 0)}px` },
      ],
      table: { title: 'Golden-ratio type scale', headers: ['Step', 'Size'], rows: scale, csvName: 'golden-scale.csv' },
      note: `φ (phi) ≈ ${PHI.toFixed(6)}. A line is divided in the golden ratio when the whole relates to the longer part as the longer part relates to the shorter part (a + b) / a = a / b. Typography values follow the Golden Ratio Typography idea: line height ≈ font size × φ and line width ≈ (line height)².`,
      element: h('div', { style: 'border-radius:12px;overflow:hidden;border:1px solid var(--border)' }, spiral()),
    };
  },
});
