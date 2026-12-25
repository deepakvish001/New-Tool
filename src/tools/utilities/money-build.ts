/** Home, construction, energy and vehicle calculators. */
import { calcTool, type OptionSpec } from '../../lib/factories';
import type { ToolMount } from '../types';
import { fmt, h, pct, stack, panel, notice, statGrid, setChildren, input, numberInput, field } from '../../lib/ui';
import { currencyField, cur, isNum, dataTable, xyChart, col, monthsToText } from './_kit';
import { rowTool, num, bad, svg } from './_money-ui';

const unitField = (def = 'm'): OptionSpec => ({ key: 'u', label: 'Measure in', type: 'segmented', options: [{ value: 'm', label: 'Metres' }, { value: 'ft', label: 'Feet' }], default: def });
const toM = (v: number, u: string) => (u === 'ft' ? v * 0.3048 : v);
const SQFT = 10.76391041671;
const areaTxt = (m2: number, u: string) => (u === 'ft' ? `${fmt(m2 * SQFT, 1)} sq ft` : `${fmt(m2, 2)} m²`);
const areaAlt = (m2: number, u: string) => (u === 'ft' ? `${fmt(m2, 2)} m²` : `${fmt(m2 * SQFT, 1)} sq ft`);
const costField = (key: string, label: string): OptionSpec => ({ key, label, type: 'number', min: 0, placeholder: 'Optional' });

// ---------------------------------------------------------------------------
const paint = calcTool({
  fields: [
    unitField('ft'),
    { key: 'l', label: 'Room length', type: 'number', default: 14, min: 0 },
    { key: 'w', label: 'Room width', type: 'number', default: 12, min: 0 },
    { key: 'hh', label: 'Wall height', type: 'number', default: 10, min: 0 },
    { key: 'doors', label: 'Doors', type: 'number', default: 1, min: 0, step: 1 },
    { key: 'wins', label: 'Windows', type: 'number', default: 2, min: 0, step: 1 },
    { key: 'ceil', label: 'Paint the ceiling too', type: 'checkbox', default: false },
    { key: 'coats', label: 'Coats', type: 'range', min: 1, max: 4, default: 2 },
    { key: 'cov', label: 'Coverage (m² per litre, one coat)', type: 'number', default: 10, min: 0.1, step: 0.5, hint: 'Check the tin. 10 m² is about 108 sq ft.' },
    currencyField('INR'),
    costField('price', 'Paint price per litre'),
  ],
  compute: (v) => {
    const [l, w, hh] = [v.l, v.w, v.hh].map((x) => toM(x, v.u));
    if (!(l > 0 && w > 0 && hh > 0)) return bad('Enter the room length, width and height.');
    if (!(v.cov > 0)) return bad('Enter the coverage per litre.');
    const walls = 2 * (l + w) * hh;
    const open = num(v.doors) * 1.9 + num(v.wins) * 1.4;
    const net = walls - open + (v.ceil ? l * w : 0);
    if (net <= 0) return bad('The doors and windows are larger than the walls. Check the numbers.');
    const litres = (net * v.coats) / v.cov;
    const buy = Math.ceil(litres * 1.05 * 2) / 2;
    return {
      results: [
        { label: 'Paint needed', value: `${fmt(litres, 1)} L`, big: true, hint: `buy about ${fmt(buy, 1)} L to have a little spare` },
        { label: 'Area to paint', value: areaTxt(net, v.u), hint: areaAlt(net, v.u) },
        { label: 'US gallons', value: fmt(litres / 3.785411784, 2) },
        ...(v.price > 0 ? [{ label: 'Paint cost', value: cur(buy * v.price, v.currency, 0) }] : []),
      ],
      element: dataTable(['Coats', 'Litres'], [1, 2, 3, 4].map((k) => [k, fmt((net * k) / v.cov, 1)]), { title: 'By number of coats' }),
      note: 'Each door is counted as 1.9 m² and each window as 1.4 m². New plaster, dark colours and rough walls need more paint, and a primer coat is extra.',
    };
  },
});

// ---------------------------------------------------------------------------
const tile = calcTool({
  fields: [
    unitField('ft'),
    { key: 'l', label: 'Area length', type: 'number', default: 12, min: 0 },
    { key: 'w', label: 'Area width', type: 'number', default: 10, min: 0 },
    { key: 'size', label: 'Tile size', type: 'select', options: [{ value: '600x600', label: '600 × 600 mm (2 × 2 ft)' }, { value: '600x1200', label: '600 × 1200 mm (2 × 4 ft)' }, { value: '800x800', label: '800 × 800 mm' }, { value: '300x300', label: '300 × 300 mm (1 × 1 ft)' }, { value: '300x450', label: '300 × 450 mm' }, { value: '300x600', label: '300 × 600 mm (1 × 2 ft)' }, { value: 'custom', label: 'Custom size' }], default: '600x600' },
    { key: 'tl', label: 'Tile length (mm)', type: 'number', default: 200, min: 1, showIf: (v) => v.size === 'custom' },
    { key: 'tw', label: 'Tile width (mm)', type: 'number', default: 200, min: 1, showIf: (v) => v.size === 'custom' },
    { key: 'gap', label: 'Joint width (mm)', type: 'number', default: 2, min: 0, max: 50 },
    { key: 'waste', label: 'Wastage', type: 'range', min: 0, max: 25, default: 10, unit: '%', hint: '10% for straight, 15% for diagonal laying' },
    { key: 'box', label: 'Tiles per box', type: 'number', default: 4, min: 1, step: 1 },
    { key: 'thick', label: 'Tile thickness (mm)', type: 'number', default: 9, min: 1 },
    currencyField('INR'),
    costField('price', 'Price per box'),
  ],
  compute: (v) => {
    const l = toM(v.l, v.u) * 1000;
    const w = toM(v.w, v.u) * 1000;
    if (!(l > 0 && w > 0)) return bad('Enter the length and width of the area.');
    const [tl, tw] = v.size === 'custom' ? [v.tl, v.tw] : v.size.split('x').map(Number);
    if (!(tl > 0 && tw > 0)) return bad('Enter the tile size.');
    const g = Math.max(0, num(v.gap));
    const exact = (l * w) / ((tl + g) * (tw + g));
    const tiles = Math.ceil(exact * (1 + v.waste / 100) - 1e-9);
    const per = v.box >= 1 ? Math.round(v.box) : 1;
    const boxes = Math.ceil(tiles / per);
    const m2 = (l * w) / 1e6;
    const grout = ((tl + tw) / (tl * tw)) * num(v.thick) * g * 1.6 * m2;
    return {
      results: [
        { label: 'Tiles needed', value: fmt(tiles), big: true, hint: `includes ${v.waste}% wastage` },
        { label: 'Boxes', value: fmt(boxes), hint: `${fmt(boxes * per - tiles)} tiles left over` },
        { label: 'Area', value: areaTxt(m2, v.u), hint: areaAlt(m2, v.u) },
        { label: 'Grout', value: g ? `${fmt(grout, 1)} kg` : 'None', hint: 'approximate' },
        { label: 'Tile adhesive', value: `${fmt(m2 * 4.5, 0)} kg`, hint: 'about 4.5 kg per m²' },
        ...(v.price > 0 ? [{ label: 'Tile cost', value: cur(boxes * v.price, v.currency, 0) }] : []),
      ],
      note: 'Buy all boxes from one batch number, because shades differ between batches. Keep a few spare tiles for repairs.',
    };
  },
});

// ---------------------------------------------------------------------------
const MIXES: Record<string, [number, number, number]> = { 'M10 (1:3:6)': [1, 3, 6], 'M15 (1:2:4)': [1, 2, 4], 'M20 (1:1.5:3)': [1, 1.5, 3], 'M25 (1:1:2)': [1, 1, 2] };
const concrete = calcTool({
  fields: [
    unitField('ft'),
    { key: 'shape', label: 'Shape', type: 'select', options: [{ value: 'slab', label: 'Slab, footing or beam' }, { value: 'col', label: 'Round column' }, { value: 'stairs', label: 'Steps (solid)' }], default: 'slab' },
    { key: 'l', label: 'Length', type: 'number', default: 20, min: 0, showIf: (v) => v.shape === 'slab' },
    { key: 'w', label: 'Width', type: 'number', default: 15, min: 0, showIf: (v) => v.shape !== 'col' },
    { key: 't', label: 'Thickness (cm)', type: 'number', default: 12.5, min: 0, showIf: (v) => v.shape === 'slab' },
    { key: 'd', label: 'Diameter (cm)', type: 'number', default: 30, min: 0, showIf: (v) => v.shape === 'col' },
    { key: 'hh', label: 'Height', type: 'number', default: 10, min: 0, showIf: (v) => v.shape === 'col' },
    { key: 'steps', label: 'Number of steps', type: 'number', default: 4, min: 1, step: 1, showIf: (v) => v.shape === 'stairs' },
    { key: 'rise', label: 'Step height (cm)', type: 'number', default: 16, min: 0, showIf: (v) => v.shape === 'stairs' },
    { key: 'run', label: 'Step depth (cm)', type: 'number', default: 28, min: 0, showIf: (v) => v.shape === 'stairs' },
    { key: 'qty', label: 'Quantity', type: 'number', default: 1, min: 1, step: 1 },
    { key: 'mix', label: 'Mix', type: 'select', options: Object.keys(MIXES), default: 'M20 (1:1.5:3)' },
    { key: 'waste', label: 'Wastage', type: 'range', min: 0, max: 20, default: 5, unit: '%' },
    { key: 'bag', label: 'Cement bag (kg)', type: 'number', default: 50, min: 1 },
  ],
  compute: (v) => {
    let one = 0;
    if (v.shape === 'slab') one = (toM(v.l, v.u) * toM(v.w, v.u) * v.t) / 100;
    else if (v.shape === 'col') one = Math.PI * Math.pow(v.d / 200, 2) * toM(v.hh, v.u);
    else {
      const n = Math.round(v.steps);
      one = toM(v.w, v.u) * (v.rise / 100) * (v.run / 100) * ((n * (n + 1)) / 2);
    }
    if (!(one > 0)) return bad('Enter all dimensions as numbers above zero.');
    const wet = one * Math.max(1, Math.round(num(v.qty, 1))) * (1 + v.waste / 100);
    const dry = wet * 1.54;
    const mix = MIXES[v.mix];
    const parts = mix[0] + mix[1] + mix[2];
    const cement = ((dry * mix[0]) / parts) * 1440;
    const sand = (dry * mix[1]) / parts;
    const agg = (dry * mix[2]) / parts;
    const cft = (m3: number) => `${fmt(m3 * 35.3146667, 1)} cu ft`;
    return {
      results: [
        { label: 'Concrete volume', value: `${fmt(wet, 2)} m³`, big: true, hint: `${cft(wet)} · ${fmt(wet * 1.30795062, 2)} cu yd` },
        { label: 'Cement', value: `${fmt(Math.ceil(cement / (v.bag > 0 ? v.bag : 50)))} bags`, hint: `${fmt(cement, 0)} kg` },
        { label: 'Sand', value: `${fmt(sand, 2)} m³`, hint: cft(sand) },
        { label: 'Aggregate', value: `${fmt(agg, 2)} m³`, hint: cft(agg) },
        { label: 'Water', value: `${fmt(cement * 0.5, 0)} L`, hint: 'at a 0.5 water-cement ratio' },
      ],
      element: dataTable(['Mix', 'Cement (kg)', 'Sand (m³)', 'Aggregate (m³)'], Object.entries(MIXES).map(([n, m]) => { const s = m[0] + m[1] + m[2]; return [n, fmt(((dry * m[0]) / s) * 1440, 0), fmt((dry * m[1]) / s, 2), fmt((dry * m[2]) / s, 2)]; }), { title: 'Compare mixes', highlight: (r) => r[0] === v.mix }),
      note: 'Dry volume is taken as 1.54 × the poured volume, and cement as 1440 kg/m³. Structural work needs a mix designed by an engineer.',
    };
  },
});

// ---------------------------------------------------------------------------
const brick = calcTool({
  fields: [
    unitField('ft'),
    { key: 'l', label: 'Wall length', type: 'number', default: 20, min: 0 },
    { key: 'hh', label: 'Wall height', type: 'number', default: 10, min: 0 },
    { key: 't', label: 'Wall thickness (mm)', type: 'number', default: 230, min: 1, hint: '230 mm = 9 inch, 115 mm = 4.5 inch' },
    { key: 'open', label: 'Doors and windows, total area', type: 'number', default: 30, min: 0, hint: 'In square feet or square metres, like the wall' },
    { key: 'size', label: 'Brick', type: 'select', options: [{ value: '190x90x90', label: 'Modular 190 × 90 × 90 mm' }, { value: '230x110x75', label: 'Traditional 230 × 110 × 75 mm' }, { value: '215x102.5x65', label: 'UK 215 × 102.5 × 65 mm' }, { value: '194x92x57', label: 'US modular 194 × 92 × 57 mm' }, { value: '600x200x200', label: 'AAC block 600 × 200 × 200 mm' }, { value: '400x200x200', label: 'Concrete block 400 × 200 × 200 mm' }], default: '190x90x90' },
    { key: 'joint', label: 'Mortar joint (mm)', type: 'number', default: 10, min: 0, max: 30 },
    { key: 'mix', label: 'Mortar mix (cement : sand)', type: 'select', options: ['1:3', '1:4', '1:5', '1:6', '1:8'], default: '1:6' },
    { key: 'waste', label: 'Wastage', type: 'range', min: 0, max: 20, default: 5, unit: '%' },
    currencyField('INR'),
    costField('price', 'Price per brick'),
  ],
  compute: (v) => {
    const gross = toM(v.l, v.u) * toM(v.hh, v.u);
    const area = gross - (v.u === 'ft' ? num(v.open) / SQFT : num(v.open));
    if (!(gross > 0) || !(v.t > 0)) return bad('Enter the wall length, height and thickness.');
    if (area <= 0) return bad('The openings are larger than the wall.');
    const [a, b, c] = String(v.size).split('x').map(Number);
    const j = Math.max(0, num(v.joint));
    const vol = (area * v.t) / 1000;
    const net = vol / (((a + j) * (b + j) * (c + j)) / 1e9);
    const mortar = Math.max(0, vol - (net * a * b * c) / 1e9);
    const dry = mortar * 1.33;
    const s = Number(v.mix.split(':')[1]);
    const cement = (dry / (1 + s)) * 1440;
    const sand = (dry * s) / (1 + s);
    const n = Math.ceil(net * (1 + v.waste / 100));
    return {
      results: [
        { label: 'Bricks needed', value: fmt(n), big: true, hint: `includes ${v.waste}% wastage` },
        { label: 'Wall area', value: areaTxt(area, v.u), hint: `${fmt(vol, 2)} m³ of masonry` },
        { label: 'Cement', value: `${fmt(cement / 50, 1)} bags`, hint: '50 kg bags' },
        { label: 'Sand', value: `${fmt(sand, 2)} m³`, hint: `${fmt(sand * 35.3146667, 0)} cu ft` },
        { label: 'Bricks per m²', value: fmt(net / area, 0) },
        ...(v.price > 0 ? [{ label: 'Brick cost', value: cur(n * v.price, v.currency, 0) }] : []),
      ],
      note: 'Bricks = wall volume ÷ volume of one brick with its mortar joint. Dry mortar is taken as 1.33 × wet mortar.',
    };
  },
});

// ---------------------------------------------------------------------------
const flooring = rowTool({
  rowsTitle: 'Rooms',
  addLabel: 'Add room',
  fields: [
    unitField('ft'),
    { key: 'pack', label: 'One pack covers (m²)', type: 'number', default: 2.2, min: 0.01, step: 0.01, hint: 'Printed on the pack. 1 m² = 10.76 sq ft' },
    { key: 'waste', label: 'Wastage', type: 'range', min: 0, max: 25, default: 10, unit: '%', hint: '5–10% straight, 15% herringbone' },
    currencyField('INR'),
    costField('price', 'Price per pack'),
    { key: 'skirt', label: 'Skirting board length (m)', type: 'number', default: 2.4, min: 0.1, step: 0.1 },
  ],
  cols: [
    { key: 'name', label: 'Room', type: 'text' },
    { key: 'l', label: 'Length', type: 'number' },
    { key: 'w', label: 'Width', type: 'number' },
  ],
  initial: [
    { name: 'Living room', l: 16, w: 12 },
    { name: 'Bedroom', l: 12, w: 11 },
  ],
  blank: () => ({ name: '', l: NaN, w: NaN }),
  compute: (rows, v) => {
    const list = rows.map((r, i) => ({ name: String(r.name || `Room ${i + 1}`), l: toM(num(r.l), v.u), w: toM(num(r.w), v.u) })).filter((r) => r.l > 0 && r.w > 0);
    if (!list.length) return bad('Enter the length and width of at least one room.');
    if (!(v.pack > 0)) return bad('Enter how much one pack covers.');
    const area = list.reduce((a, r) => a + r.l * r.w, 0);
    const need = area * (1 + v.waste / 100);
    const packs = Math.ceil(need / v.pack - 1e-9);
    const per = list.reduce((a, r) => a + 2 * (r.l + r.w), 0);
    return {
      results: [
        { label: 'Packs to buy', value: fmt(packs), big: true, hint: `covers ${fmt(packs * v.pack, 1)} m²` },
        { label: 'Floor area', value: areaTxt(area, v.u), hint: areaAlt(area, v.u) },
        { label: 'Area with wastage', value: areaTxt(need, v.u) },
        { label: 'Skirting boards', value: v.skirt > 0 ? fmt(Math.ceil((per * 1.05) / v.skirt)) : '—', hint: `${fmt(per, 1)} m around the rooms, before door gaps` },
        ...(v.price > 0 ? [{ label: 'Flooring cost', value: cur(packs * v.price, v.currency, 0) }] : []),
      ],
      elements: [dataTable(['Room', 'Area', 'Perimeter (m)'], list.map((r) => [r.name, areaTxt(r.l * r.w, v.u), fmt(2 * (r.l + r.w), 1)]), { title: 'Rooms', csvName: 'flooring.csv' })],
      note: 'For an L-shaped room, split it into two rectangles and add both as rooms.',
    };
  },
});

// ---------------------------------------------------------------------------
const wallpaper = calcTool({
  fields: [
    unitField('m'),
    { key: 'l', label: 'Room length', type: 'number', default: 4, min: 0 },
    { key: 'w', label: 'Room width', type: 'number', default: 3.5, min: 0 },
    { key: 'walls', label: 'Cover', type: 'select', options: [{ value: 'all', label: 'All four walls' }, { value: 'long', label: 'One wall (room length)' }, { value: 'short', label: 'One wall (room width)' }], default: 'all' },
    { key: 'hh', label: 'Wall height', type: 'number', default: 2.7, min: 0 },
    { key: 'open', label: 'Total width of doors and full-height openings', type: 'number', default: 0.9, min: 0 },
    { key: 'rw', label: 'Roll width (cm)', type: 'number', default: 53, min: 1 },
    { key: 'rl', label: 'Roll length (m)', type: 'number', default: 10.05, min: 0.1, step: 0.05 },
    { key: 'rep', label: 'Pattern repeat (cm)', type: 'number', default: 53, min: 0, hint: '0 for plain paper' },
    currencyField('INR'),
    costField('price', 'Price per roll'),
  ],
  compute: (v) => {
    const [l, w, hh, op] = [v.l, v.w, v.hh, num(v.open)].map((x) => toM(x, v.u));
    if (!(l > 0 && w > 0 && hh > 0)) return bad('Enter the room size and wall height.');
    if (!(v.rw > 0 && v.rl > 0)) return bad('Enter the roll width and length.');
    const span = (v.walls === 'all' ? 2 * (l + w) : v.walls === 'long' ? l : w) - op;
    if (span <= 0) return bad('The openings are wider than the walls.');
    const strip = hh + 0.1;
    const rep = num(v.rep) / 100;
    const cut = rep > 0 ? Math.ceil(strip / rep - 1e-9) * rep : strip;
    const strips = Math.ceil(span / (v.rw / 100) - 1e-9);
    const per = Math.floor(v.rl / cut + 1e-9);
    if (per < 1) return bad('One roll is shorter than a single strip. Choose a longer roll.');
    const rolls = Math.ceil(strips / per);
    return {
      results: [
        { label: 'Rolls needed', value: fmt(rolls), big: true, hint: 'add one spare roll for mistakes' },
        { label: 'Strips', value: fmt(strips), hint: `${fmt(cut, 2)} m each, with 10 cm for trimming` },
        { label: 'Strips per roll', value: per },
        { label: 'Wall area', value: areaTxt(span * hh, v.u) },
        ...(v.price > 0 ? [{ label: 'Wallpaper cost', value: cur(rolls * v.price, v.currency, 0) }] : []),
      ],
      element: dataTable(['Pattern repeat', 'Strips per roll', 'Rolls'], [0, 32, 53, 64].map((r) => { const cc = r ? Math.ceil(strip / (r / 100) - 1e-9) * (r / 100) : strip; const p = Math.floor(v.rl / cc + 1e-9); return [r ? `${r} cm` : 'Plain', p, p ? Math.ceil(strips / p) : '—']; }), { title: 'How the pattern changes the count' }),
      note: 'Windows are not subtracted, because the strips above and below them are cut from full lengths.',
    };
  },
});

// ---------------------------------------------------------------------------
const roofPitch = calcTool({
  fields: [
    { key: 'mode', label: 'I know', type: 'select', options: [{ value: 'rr', label: 'Rise and run' }, { value: 'deg', label: 'Angle in degrees' }, { value: 'x12', label: 'Pitch (x in 12)' }], default: 'rr' },
    { key: 'rise', label: 'Rise', type: 'number', default: 2, min: 0, showIf: (v) => v.mode === 'rr', hint: 'Vertical height, any unit' },
    { key: 'run', label: 'Run', type: 'number', default: 4, min: 0, showIf: (v) => v.mode === 'rr', hint: 'Horizontal distance from wall to ridge' },
    { key: 'deg', label: 'Angle (degrees)', type: 'number', default: 30, min: 0, max: 89, showIf: (v) => v.mode === 'deg' },
    { key: 'x', label: 'Rise per 12 of run', type: 'number', default: 6, min: 0, showIf: (v) => v.mode === 'x12' },
    { key: 'span', label: 'Building width', type: 'number', default: 8, min: 0 },
    { key: 'len', label: 'Building length', type: 'number', default: 12, min: 0 },
    { key: 'over', label: 'Overhang on each side', type: 'number', default: 0.5, min: 0 },
  ],
  compute: (v) => {
    const s = v.mode === 'rr' ? v.rise / v.run : v.mode === 'deg' ? Math.tan((v.deg * Math.PI) / 180) : v.x / 12;
    if (!(s >= 0) || !Number.isFinite(s) || (v.mode === 'deg' && v.deg >= 90)) return bad('Enter a valid rise and run, an angle below 90° or a pitch.');
    const f = Math.sqrt(1 + s * s);
    const run = num(v.span) / 2;
    const raft = (run + num(v.over)) * f;
    const area = 2 * raft * (num(v.len) + 2 * num(v.over));
    const W = 320;
    const hgt = Math.min(150, 140 * s);
    const rx = hgt < 140 * s ? hgt / s : 140;
    const g = svg('svg', { viewBox: '0 0 320 200', width: '100%', style: 'max-width:380px;display:block', role: 'img', 'aria-label': 'Roof cross-section' });
    g.append(
      svg('path', { d: `M${W / 2 - rx},170 L${W / 2},${170 - hgt} L${W / 2 + rx},170 Z`, style: 'fill:var(--accent-soft);stroke:var(--accent)', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }),
      svg('line', { x1: W / 2, x2: W / 2, y1: 170 - hgt, y2: 170, style: 'stroke:var(--text-3)', 'stroke-dasharray': '4 4' }),
      svg('text', { x: W / 2 + 6, y: 170 - hgt / 2 + 4, style: 'fill:var(--text-2);font-size:13.5px' }, 'rise'),
      svg('text', { x: W / 2 - rx / 2, y: 187, 'text-anchor': 'middle', style: 'fill:var(--text-2);font-size:13.5px' }, 'run'),
    );
    return {
      results: [
        { label: 'Pitch', value: `${fmt(s * 12, 2)} : 12`, big: true, hint: `${fmt((Math.atan(s) * 180) / Math.PI, 2)}° angle` },
        { label: 'Slope', value: pct(s * 100, 1) },
        { label: 'Rafter length', value: fmt(raft, 2), hint: 'with overhang, same unit as the width' },
        { label: 'Ridge height', value: fmt(run * s, 2), hint: 'above the wall top' },
        { label: 'Roof area (gable)', value: fmt(area, 1), hint: 'both sides, square units' },
        { label: 'Slope factor', value: fmt(f, 4) },
      ],
      element: col(h('div', null, g), dataTable(['Pitch', 'Angle', 'Slope', 'Slope factor'], [1, 2, 3, 4, 5, 6, 8, 10, 12].map((x) => [`${x} : 12`, `${fmt((Math.atan(x / 12) * 180) / Math.PI, 1)}°`, pct((x / 12) * 100, 1), fmt(Math.sqrt(1 + (x / 12) ** 2), 3)]), { title: 'Common pitches' })),
    };
  },
});

// ---------------------------------------------------------------------------
const stair = calcTool({
  fields: [
    { key: 'u', label: 'Measure in', type: 'segmented', options: [{ value: 'cm', label: 'cm' }, { value: 'in', label: 'inches' }], default: 'cm' },
    { key: 'total', label: 'Floor-to-floor height', type: 'number', default: 300, min: 0 },
    { key: 'riser', label: 'Preferred step height', type: 'number', default: 17, min: 0 },
    { key: 'tread', label: 'Step depth (tread)', type: 'number', default: 28, min: 0 },
    { key: 'space', label: 'Floor length available (optional)', type: 'number', min: 0 },
    { key: 'top', label: 'Top step is level with the upper floor', type: 'checkbox', default: false },
  ],
  compute: (v) => {
    if (!(v.total > 0 && v.riser > 0 && v.tread > 0)) return bad('Enter the total height, step height and step depth.');
    const n = Math.max(1, Math.round(v.total / v.riser));
    if (n > 500) return bad('That makes too many steps. Check the units.');
    const u = v.u;
    const k = u === 'in' ? 2.54 : 1;
    const opt = (cnt: number) => {
      const r = v.total / cnt;
      const treads = v.top ? cnt : cnt - 1;
      const run = treads * v.tread;
      const blondel = (2 * r + v.tread) * k;
      const okR = r * k >= 12 && r * k <= 19.7;
      const okB = blondel >= 60 && blondel <= 66;
      return { cnt, r, treads, run, blondel, ang: (Math.atan(r / v.tread) * 180) / Math.PI, string: Math.hypot(v.total, run), ok: okR && okB, okR, okB };
    };
    const o = opt(n);
    const d1 = (x: number) => `${fmt(x, 2)} ${u}`;
    const g = svg('svg', { viewBox: `-4 -4 ${Math.max(o.run, v.tread) + 8} ${v.total + 8}`, width: '100%', style: 'max-width:440px;max-height:260px;display:block', role: 'img', 'aria-label': 'Stair side view' });
    let d = `M0,${v.total}`;
    for (let i = 0; i < n; i++) d += ` V${v.total - (i + 1) * o.r}` + (i < o.treads ? ` H${(i + 1) * v.tread}` : '');
    g.append(svg('path', { d: d + ` V${v.total} Z`, style: 'fill:var(--accent-soft);stroke:var(--accent)', 'stroke-width': 2, 'vector-effect': 'non-scaling-stroke' }));
    return {
      results: [
        { label: 'Number of steps (risers)', value: n, big: true, hint: `${o.treads} treads` },
        { label: 'Exact step height', value: d1(o.r), hint: o.okR ? 'comfortable' : 'outside the usual 12–19.7 cm (4¾–7¾ in) range' },
        { label: 'Total length of the stairs', value: d1(o.run), hint: v.space > 0 ? (o.run <= v.space ? 'fits the space' : `${d1(o.run - v.space)} too long`) : undefined },
        { label: 'Angle', value: `${fmt(o.ang, 1)}°`, hint: '30–37° is typical at home' },
        { label: 'Stringer length', value: d1(o.string) },
        { label: 'Comfort rule 2R + T', value: `${fmt(o.blondel, 1)} cm`, hint: o.okB ? 'good: 60–66 cm' : 'aim for 60–66 cm' },
      ],
      element: col(h('div', null, g), dataTable(['Steps', 'Step height', 'Total length', 'Angle', 'Comfort'], [n - 2, n - 1, n, n + 1, n + 2].filter((x) => x > 1).map((x) => { const y = opt(x); return [x, d1(y.r), d1(y.run), `${fmt(y.ang, 1)}°`, y.ok ? 'Good' : 'Check']; }), { title: 'Other step counts', highlight: (r) => r[0] === n })),
      note: 'Building codes limit step height and depth, so check your local rules before you build.',
    };
  },
});

// ---------------------------------------------------------------------------
const tank = calcTool({
  fields: [
    unitField('m'),
    { key: 'shape', label: 'Tank shape', type: 'select', options: [{ value: 'cyl', label: 'Upright cylinder' }, { value: 'rect', label: 'Rectangular' }, { value: 'hcyl', label: 'Lying cylinder' }, { value: 'sph', label: 'Sphere' }], default: 'cyl' },
    { key: 'd', label: 'Inside diameter', type: 'number', default: 1.1, min: 0, showIf: (v) => v.shape !== 'rect' },
    { key: 'l', label: 'Inside length', type: 'number', default: 2, min: 0, showIf: (v) => v.shape === 'rect' || v.shape === 'hcyl' },
    { key: 'w', label: 'Inside width', type: 'number', default: 1.5, min: 0, showIf: (v) => v.shape === 'rect' },
    { key: 'hh', label: 'Inside height', type: 'number', default: 1.1, min: 0, showIf: (v) => v.shape === 'rect' || v.shape === 'cyl' },
    { key: 'fill', label: 'Water depth', type: 'range', min: 0, max: 100, default: 75, unit: '% of height' },
    { key: 'people', label: 'People in the home', type: 'number', default: 4, min: 0, step: 1 },
    { key: 'use', label: 'Use per person per day (L)', type: 'number', default: 135, min: 1 },
    { key: 'flow', label: 'Pump or tap flow (L per minute)', type: 'number', default: 20, min: 0 },
  ],
  compute: (v) => {
    const [d, l, w, hh] = [v.d, v.l, v.w, v.hh].map((x) => toM(x, v.u));
    const p = v.fill / 100;
    let full = NaN;
    let part = NaN;
    const r = d / 2;
    if (v.shape === 'rect') part = (full = l * w * hh) * p;
    else if (v.shape === 'cyl') part = (full = Math.PI * r * r * hh) * p;
    else if (v.shape === 'hcyl') {
      full = Math.PI * r * r * l;
      const y = d * p;
      part = l * (r * r * Math.acos(Math.max(-1, Math.min(1, (r - y) / r))) - (r - y) * Math.sqrt(Math.max(0, 2 * r * y - y * y)));
    } else {
      full = (4 / 3) * Math.PI * r ** 3;
      const y = d * p;
      part = (Math.PI * y * y * (3 * r - y)) / 3;
    }
    if (!(full > 0)) return bad('Enter all inside dimensions of the tank.');
    const L = full * 1000;
    const P = part * 1000;
    const day = num(v.people) * num(v.use, 135);
    return {
      results: [
        { label: 'Full capacity', value: `${fmt(L, 0)} L`, big: true, hint: `${fmt(L / 3.785411784, 0)} US gal · ${fmt(full, 3)} m³` },
        { label: 'Water in it now', value: `${fmt(P, 0)} L`, hint: `${fmt((P / L) * 100, 1)}% of the volume` },
        { label: 'Weight of the water', value: `${fmt(P, 0)} kg` },
        { label: 'Full tank lasts', value: day > 0 ? `${fmt(L / day, 1)} days` : '—', hint: day > 0 ? `${fmt(day)} L per day` : undefined },
        { label: 'Time to fill from now', value: v.flow > 0 ? `${fmt((L - P) / v.flow, 0)} min` : '—' },
      ],
      note: 'Measure the inside of the tank: thick concrete walls make the outside much bigger than the usable volume.',
    };
  },
});

// ---------------------------------------------------------------------------
const CLIMATE: Record<string, number> = { mild: 25, warm: 45, hot: 80 };
const ac = calcTool({
  fields: [
    unitField('ft'),
    { key: 'l', label: 'Room length', type: 'number', default: 14, min: 0 },
    { key: 'w', label: 'Room width', type: 'number', default: 11, min: 0 },
    { key: 'hh', label: 'Ceiling height', type: 'number', default: 10, min: 0 },
    { key: 'clim', label: 'Climate', type: 'select', options: [{ value: 'hot', label: 'Hot (most of India, Gulf)' }, { value: 'warm', label: 'Warm' }, { value: 'mild', label: 'Mild, well insulated home' }], default: 'hot' },
    { key: 'people', label: 'People in the room', type: 'number', default: 2, min: 0, step: 1 },
    { key: 'top', label: 'Top floor under a sunny roof', type: 'checkbox', default: false },
    { key: 'sun', label: 'Direct afternoon sun', type: 'checkbox', default: false },
    { key: 'kit', label: 'Kitchen in the room', type: 'checkbox', default: false },
    { key: 'elec', label: 'Other electronics (watts)', type: 'number', default: 150, min: 0 },
  ],
  compute: (v) => {
    const [l, w, hh] = [v.l, v.w, v.hh].map((x) => toM(x, v.u));
    if (!(l > 0 && w > 0 && hh > 0)) return bad('Enter the room length, width and ceiling height.');
    const sq = l * w * SQFT;
    const ref = v.clim === 'hot' ? 3.05 : 2.44;
    let base = sq * CLIMATE[v.clim] * Math.max(0.85, hh / ref);
    const area = base;
    if (v.top) base += area * 0.15;
    if (v.sun) base += area * 0.1;
    const ppl = Math.max(0, num(v.people) - 2) * 600;
    const kit = v.kit ? 4000 : 0;
    const el = num(v.elec) * 3.412;
    const btu = base + ppl + kit + el;
    const tons = btu / 12000;
    const sizes = [0.75, 1, 1.5, 2, 2.5, 3, 4, 5];
    const pick = sizes.find((s) => s >= tons - 0.05);
    return {
      results: [
        { label: 'Suggested AC size', value: pick ? `${pick} ton` : `${fmt(tons, 1)} ton in total`, big: true, hint: pick ? undefined : 'use two or more units' },
        { label: 'Cooling load', value: `${fmt(tons, 2)} ton`, hint: `${fmt(btu, 0)} BTU per hour` },
        { label: 'Cooling power', value: `${fmt((btu * 0.29307107) / 1000, 2)} kW` },
        { label: 'Room area', value: areaTxt(l * w, v.u) },
      ],
      element: dataTable(['Heat source', 'BTU per hour'], [['Room size, height and climate', fmt(area, 0)], ['Top floor and sun', fmt(base - area, 0)], ['People above two', fmt(ppl, 0)], ['Kitchen', fmt(kit, 0)], ['Electronics', fmt(el, 0)]], { title: 'Where the heat comes from', foot: ['Total', fmt(btu, 0)] }),
      note: 'This is a rule-of-thumb estimate. An oversized AC cools fast but leaves the room damp; large glass walls or halls need a proper heat-load survey.',
    };
  },
});

// ---------------------------------------------------------------------------
const solar = calcTool({
  fields: [
    currencyField('INR'),
    { key: 'units', label: 'Electricity used per month (kWh / units)', type: 'number', default: 350, min: 0 },
    { key: 'tariff', label: 'Electricity price per kWh', type: 'number', default: 8, min: 0, step: 0.1 },
    { key: 'cover', label: 'Share of use to cover', type: 'range', min: 10, max: 150, step: 5, default: 100, unit: '%' },
    { key: 'sun', label: 'Peak sun hours per day', type: 'number', default: 4.8, min: 0.5, max: 9, step: 0.1, hint: 'India 4.5–5.5, US 3.5–6, UK about 2.7' },
    { key: 'loss', label: 'System losses', type: 'range', min: 5, max: 40, default: 20, unit: '%' },
    { key: 'panel', label: 'Panel size (watts)', type: 'number', default: 540, min: 50 },
    { key: 'cost', label: 'Installed cost per kW', type: 'number', default: 55000, min: 0 },
    { key: 'sub', label: 'Subsidy or tax credit (amount)', type: 'number', default: 0, min: 0, hint: 'Check the current scheme in your area' },
    { key: 'inf', label: 'Electricity price rise (% per year)', type: 'number', default: 3, step: 0.5 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.units > 0)) return bad('Enter your monthly electricity use.');
    if (!(v.sun > 0) || !(v.panel > 0)) return bad('Enter the sun hours and panel size.');
    const eff = 1 - v.loss / 100;
    const kw = (v.units * 12 * (v.cover / 100)) / (365 * v.sun * eff);
    const panels = Math.ceil((kw * 1000) / v.panel - 1e-9);
    const real = (panels * v.panel) / 1000;
    const gen = real * v.sun * eff * 365;
    const net = Math.max(0, real * num(v.cost) - num(v.sub));
    let bal = -net;
    let pay = 0;
    const line = [bal];
    let first = 0;
    for (let y = 1; y <= 25; y++) {
      const s = gen * Math.pow(0.995, y - 1) * num(v.tariff) * Math.pow(1 + num(v.inf) / 100, y - 1);
      if (y === 1) first = s;
      if (bal < 0 && bal + s >= 0) pay = y - 1 + -bal / s;
      bal += s;
      line.push(bal);
    }
    return {
      results: [
        { label: 'System size', value: `${fmt(real, 2)} kW`, big: true, hint: `${panels} panels of ${fmt(v.panel)} W` },
        { label: 'Energy made', value: `${fmt(gen / 12, 0)} kWh / month`, hint: `${fmt(gen, 0)} kWh a year` },
        { label: 'Roof area', value: `${fmt((panels * v.panel) / 210, 0)} m²`, hint: `${fmt(((panels * v.panel) / 210) * SQFT, 0)} sq ft of panels, more with row spacing` },
        { label: 'Cost after subsidy', value: cur(net, c, 0) },
        { label: 'Saved in the first year', value: cur(first, c, 0) },
        { label: 'Pays for itself in', value: net === 0 ? 'Right away' : pay ? `${fmt(pay, 1)} years` : 'More than 25 years' },
      ],
      element: xyChart({ labels: line.map((_, i) => i), type: 'line', series: [{ name: 'Savings minus cost', values: line }], title: 'Running balance over 25 years' }),
      note: 'Assumes panels lose 0.5% output per year and that all energy is used or credited at the full price. Batteries, cleaning and inverter replacement are not included.',
    };
  },
});

// ---------------------------------------------------------------------------
const inverter = rowTool({
  rowsTitle: 'Appliances during a power cut',
  addLabel: 'Add appliance',
  store: 'money-inverter',
  fields: [
    { key: 'hours', label: 'Backup time needed', type: 'range', min: 0.5, max: 24, step: 0.5, default: 4, unit: ' h' },
    { key: 'volt', label: 'Battery system', type: 'select', options: [{ value: '12', label: '12 V (1 battery)' }, { value: '24', label: '24 V (2 batteries)' }, { value: '48', label: '48 V (4 batteries)' }], default: '12' },
    { key: 'type', label: 'Battery type', type: 'select', options: [{ value: '0.8', label: 'Tubular lead-acid (80% usable)' }, { value: '0.5', label: 'Flat plate lead-acid (50% usable)' }, { value: '0.9', label: 'Lithium LFP (90% usable)' }], default: '0.8' },
    { key: 'eff', label: 'Inverter efficiency (%)', type: 'number', default: 85, min: 40, max: 100 },
    { key: 'pf', label: 'Power factor', type: 'number', default: 0.8, min: 0.4, max: 1, step: 0.05 },
  ],
  cols: [
    { key: 'name', label: 'Appliance', type: 'text' },
    { key: 'w', label: 'Watts', type: 'number' },
    { key: 'q', label: 'Quantity', type: 'number' },
    { key: 't', label: 'Total W', type: 'computed', compute: (r) => fmt(num(r.w) * num(r.q)) },
  ],
  initial: [
    { name: 'LED bulb', w: 9, q: 6 },
    { name: 'Ceiling fan', w: 70, q: 3 },
    { name: 'TV', w: 80, q: 1 },
    { name: 'Wi-Fi router', w: 12, q: 1 },
    { name: 'Laptop', w: 60, q: 1 },
  ],
  blank: () => ({ name: '', w: NaN, q: 1 }),
  compute: (rows, v) => {
    const load = rows.reduce((a, r) => a + Math.max(0, num(r.w)) * Math.max(0, num(r.q)), 0);
    if (!(load > 0)) return bad('Add at least one appliance with its watts and quantity.');
    if (!(v.eff > 0 && v.eff <= 100) || !(v.pf > 0 && v.pf <= 1)) return bad('Efficiency must be up to 100% and the power factor up to 1.');
    const V = Number(v.volt);
    const dod = Number(v.type);
    const ah = (hrs: number) => (load * hrs) / (V * dod * (v.eff / 100));
    const need = ah(v.hours);
    const va = (load * 1.25) / v.pf;
    const std = [300, 600, 700, 900, 1100, 1500, 2000, 2500, 3500, 5000, 7500, 10000].find((x) => x >= va);
    const sizes = [100, 120, 135, 150, 165, 180, 200, 220].map((s) => ({ s, n: Math.ceil(need / s - 1e-9) }));
    const best = sizes.reduce((a, b) => (b.n < a.n || (b.n === a.n && b.s < a.s) ? b : a));
    return {
      results: [
        { label: 'Battery needed', value: `${fmt(need, 0)} Ah at ${V} V`, big: true, hint: `${best.n > 1 ? `${best.n} strings of ` : ''}${best.s} Ah batteries${V > 12 ? `, ${V / 12} in series` : ''}` },
        { label: 'Inverter size', value: std ? `${fmt(std)} VA` : `${fmt(va, 0)} VA`, hint: `calculated ${fmt(va, 0)} VA with 25% headroom` },
        { label: 'Total load', value: `${fmt(load)} W` },
        { label: 'Energy used', value: `${fmt((load * v.hours) / 1000, 2)} kWh`, hint: `for ${v.hours} hours` },
      ],
      elements: [
        dataTable(['Battery', 'Backup with this load'], [100, 150, 200, 220].map((s) => [`${s} Ah × ${V / 12}`, `${fmt((s * V * dod * (v.eff / 100)) / load, 1)} hours`]), { title: 'How long will it last?' }),
      ],
      note: 'Fridges, pumps and ACs draw 3–7 times their watts when they start, so choose a bigger inverter for them. Lead-acid batteries give less at high loads and as they age.',
    };
  },
});

// ---------------------------------------------------------------------------
const led = calcTool({
  fields: [
    currencyField('INR'),
    { key: 'n', label: 'Number of bulbs', type: 'number', default: 10, min: 1, step: 1 },
    { key: 'old', label: 'Old bulb', type: 'select', options: [{ value: '60', label: 'Incandescent 60 W' }, { value: '100', label: 'Incandescent 100 W' }, { value: '40', label: 'Tube light T12 40 W' }, { value: '20', label: 'CFL 20 W' }, { value: '50', label: 'Halogen 50 W' }, { value: 'x', label: 'Other' }], default: '60' },
    { key: 'ow', label: 'Old bulb watts', type: 'number', default: 75, min: 0, showIf: (v) => v.old === 'x' },
    { key: 'lw', label: 'LED watts', type: 'number', default: 9, min: 0 },
    { key: 'h', label: 'Hours per day', type: 'range', min: 1, max: 24, default: 6, unit: ' h' },
    { key: 'tariff', label: 'Electricity price per kWh', type: 'number', default: 8, min: 0, step: 0.1 },
    { key: 'price', label: 'Price of one LED', type: 'number', default: 120, min: 0 },
    { key: 'co2', label: 'Grid CO₂ (kg per kWh)', type: 'number', default: 0.7, min: 0, step: 0.05, hint: 'India about 0.7, US 0.37, EU 0.2' },
  ],
  compute: (v) => {
    const c = v.currency;
    const ow = v.old === 'x' ? v.ow : Number(v.old);
    if (!(v.n > 0) || !(ow > 0) || !(v.lw > 0)) return bad('Enter the number of bulbs and both wattages.');
    if (v.lw >= ow) return bad('The LED uses as much power as the old bulb, so there is nothing to save.');
    const kwh = (w: number) => (w * v.n * v.h * 365) / 1000;
    const saved = kwh(ow) - kwh(v.lw);
    const m = saved * num(v.tariff);
    const cost = num(v.price) * v.n;
    return {
      results: [
        { label: 'Saved per year', value: cur(m, c, 0), big: true, hint: `${fmt(saved, 0)} kWh` },
        { label: 'Pays for itself in', value: m > 0 ? monthsToText(Math.max(1, Math.ceil((cost / m) * 12))) : '—', hint: `${cur(cost, c, 0)} for the LEDs` },
        { label: 'Saved over 5 years', value: cur(m * 5 - cost, c, 0), hint: 'after buying the LEDs' },
        { label: 'Less energy', value: pct((saved / kwh(ow)) * 100, 0) },
        { label: 'CO₂ avoided per year', value: `${fmt(saved * num(v.co2), 0)} kg` },
      ],
      element: dataTable(['', 'Old bulbs', 'LED'], [['Power on', `${fmt(ow * v.n)} W`, `${fmt(v.lw * v.n)} W`], ['Energy per year', `${fmt(kwh(ow), 0)} kWh`, `${fmt(kwh(v.lw), 0)} kWh`], ['Cost per year', cur(kwh(ow) * num(v.tariff), c, 0), cur(kwh(v.lw) * num(v.tariff), c, 0)]], { title: 'Before and after' }),
      note: 'To keep the same brightness compare lumens, not watts: a 60 W incandescent gives about 800 lumens, like an 8–10 W LED.',
    };
  },
});

// ---------------------------------------------------------------------------
const mileage = calcTool({
  fields: [
    currencyField('INR'),
    { key: 'a', label: 'Odometer at the first full tank (km)', type: 'number', default: 12450, min: 0 },
    { key: 'b', label: 'Odometer at the next full tank (km)', type: 'number', default: 12848, min: 0 },
    { key: 'fuel', label: 'Fuel filled the second time (litres)', type: 'number', default: 8.4, min: 0, step: 0.01 },
    { key: 'price', label: 'Fuel price per litre', type: 'number', default: 100, min: 0 },
    { key: 'tank', label: 'Tank size (litres)', type: 'number', default: 12, min: 0 },
    { key: 'month', label: 'Distance per month (km)', type: 'number', default: 900, min: 0 },
    { key: 'claim', label: 'Company claimed mileage (km/l, optional)', type: 'number', default: 55, min: 0 },
  ],
  compute: (v) => {
    const c = v.currency;
    const d = v.b - v.a;
    if (!isNum(d) || d <= 0) return bad('The second odometer reading must be higher than the first.');
    if (!(v.fuel > 0)) return bad('Enter how many litres you filled.');
    const kml = d / v.fuel;
    const per = num(v.price) / kml;
    return {
      results: [
        { label: 'Mileage', value: `${fmt(kml, 1)} km/l`, big: true, hint: `${fmt(d)} km on ${fmt(v.fuel)} L` },
        { label: 'Fuel cost per km', value: cur(per, c) },
        { label: 'Full tank range', value: v.tank > 0 ? `${fmt(kml * v.tank, 0)} km` : '—' },
        { label: 'Monthly fuel cost', value: cur(per * num(v.month), c, 0), hint: `${fmt(num(v.month) / kml, 1)} L` },
        { label: 'Other units', value: `${fmt(100 / kml, 2)} L/100 km`, hint: `${fmt(kml * 2.35214583, 1)} US mpg` },
        ...(v.claim > 0 ? [{ label: 'Compared with claimed', value: pct((kml / v.claim) * 100, 0), hint: kml < v.claim * 0.75 ? 'low: check tyre pressure, chain and air filter' : 'normal for real roads' }] : []),
      ],
      note: 'Tank-to-tank method: fill the tank completely, ride, then fill it completely again. The litres of the second fill are what you used.',
    };
  },
});

// ---------------------------------------------------------------------------
interface Tyre { w: number; ar: number; rim: number; d: number; side: number }
function parseTyre(s: string): Tyre | null {
  const m = /(\d{2,3}(?:\.\d+)?)\s*[/\- ]\s*(\d{2,3})\s*[-/ ]?\s*(?:Z?R|B|D|-)?\s*(\d{2}(?:\.\d)?)(?:\s*C)?(?:\s+[\dA-Z/()\s]*)?$/i.exec(s.trim().replace(/^(?:P|LT)\s*/i, ''));
  if (!m) return null;
  const [w, ar, rim] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (w < 40 || w > 455 || ar < 20 || ar > 110 || rim < 8 || rim > 30) return null;
  const side = (w * ar) / 100;
  return { w, ar, rim, side, d: rim * 25.4 + 2 * side };
}
const tyre: ToolMount = (root) => {
  const a = input({ value: '185/65 R15', mono: true, onInput: () => run() });
  const b = input({ value: '195/60 R15', mono: true, onInput: () => run() });
  const sp = numberInput({ value: 100, min: 1, onInput: () => run() });
  const box = h('div', { class: 'tk-col' });
  root.append(
    stack(
      panel('Tyre sizes', h('div', { class: 'tk-options' }, field('Current tyre', a, 'As printed on the sidewall'), field('New tyre', b), field('Speedometer shows (km/h)', sp))),
      panel('Result', box),
    ),
  );
  function draw(t: Tyre[], label: string[]) {
    const max = Math.max(...t.map((x) => x.d));
    const g = svg('svg', { viewBox: `0 0 ${max * 2 + 80} ${max + 60}`, width: '100%', style: 'max-width:460px;display:block', role: 'img', 'aria-label': 'Size comparison' });
    t.forEach((x, i) => {
      const cx = max / 2 + i * (max + 80);
      const cy = max - x.d / 2;
      g.append(
        svg('circle', { cx, cy, r: x.d / 2, style: 'fill:var(--surface-3);stroke:var(--text-2)', 'stroke-width': 4 }),
        svg('circle', { cx, cy, r: (x.rim * 25.4) / 2, style: `fill:var(--surface);stroke:${i ? '#f59e0b' : 'var(--accent)'}`, 'stroke-width': 8 }),
        svg('text', { x: cx, y: max + 44, 'text-anchor': 'middle', style: 'fill:var(--text);font-size:34px;font-weight:600' }, label[i]),
      );
    });
    return h('div', null, g);
  }
  function run() {
    const A = parseTyre(a.value);
    const B = parseTyre(b.value);
    if (!A || !B) return setChildren(box, notice(`${!A ? 'Current' : 'New'} tyre: write the size like 185/65 R15 or 90/90-17.`, 'warn'));
    const s = Number(sp.value) || 100;
    const diff = (B.d / A.d - 1) * 100;
    const row = (l: string, f: (t: Tyre) => number, u: string, dec = 1) => [l, `${fmt(f(A), dec)} ${u}`, `${fmt(f(B), dec)} ${u}`, `${f(B) >= f(A) ? '+' : ''}${fmt(f(B) - f(A), dec)}`];
    setChildren(
      box,
      statGrid([
        { label: 'Difference in diameter', value: `${diff >= 0 ? '+' : ''}${fmt(diff, 2)}%`, big: true, hint: Math.abs(diff) <= 3 ? 'within the usual 3% limit' : 'more than 3%: not recommended' },
        { label: `At ${fmt(s)} km/h shown`, value: `${fmt(s * (B.d / A.d), 1)} km/h`, hint: 'real speed with the new tyre' },
        { label: 'Ground clearance change', value: `${B.d >= A.d ? '+' : ''}${fmt((B.d - A.d) / 2, 1)} mm` },
      ]),
      draw([A, B], [a.value.trim().slice(0, 20), b.value.trim().slice(0, 20)]),
      dataTable(
        ['', 'Current', 'New', 'Change'],
        [row('Diameter', (t) => t.d, 'mm'), row('Width', (t) => t.w, 'mm', 0), row('Sidewall height', (t) => t.side, 'mm'), row('Circumference', (t) => t.d * Math.PI, 'mm', 0), row('Turns per km', (t) => 1e6 / (t.d * Math.PI), '', 0), row('Rim', (t) => t.rim, 'in', 1)],
        { title: 'Comparison', csvName: 'tyre-comparison.csv' },
      ),
      h('p', { class: 'tk-hint', style: 'margin:0' }, 'Also check the load index, speed rating and that the new width suits your rim. Your vehicle maker lists the approved sizes.'),
    );
  }
  run();
};

export default {
  'paint-calculator': paint,
  'tile-calculator': tile,
  'concrete-calculator': concrete,
  'brick-calculator': brick,
  'flooring-calculator': flooring,
  'wallpaper-calculator': wallpaper,
  'roof-pitch-calculator': roofPitch,
  'stair-calculator': stair,
  'water-tank-volume': tank,
  'ac-tonnage-calculator': ac,
  'solar-panel-calculator': solar,
  'inverter-battery-calculator': inverter,
  'led-savings-calculator': led,
  'bike-mileage-calculator': mileage,
  'tyre-size-calculator': tyre,
};
