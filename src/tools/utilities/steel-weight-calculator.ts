/** Sariya: weight and price of TMT rods, and of plate, pipe, angle, square and flat bar. */
import { h, panel, statGrid, notice } from '../../lib/ui';
import { box, cards, choose, f, g, ghar, grid, hint, len, metres, need, num, opt, pick, rs, rs2, showLen, svg, swapLen, three, two, UNITS, type Ctx, type LenUnit, type St, type T } from './_ghar-kit';
import { angle, bar, BUNDLE, flat, pipe, plate, SIZES, square, tube } from './_ghar-steel';

const KINDS = ['bar', 'plate', 'pipe', 'tube', 'angle', 'sq', 'flat', 'own'] as const;
const KIND_OPTS = [
  { value: 'bar', label: 'TMT rod (sariya)' },
  { value: 'plate', label: 'Plate or sheet' },
  { value: 'pipe', label: 'Round pipe' },
  { value: 'tube', label: 'Square or box pipe' },
  { value: 'angle', label: 'Angle' },
  { value: 'sq', label: 'Square bar' },
  { value: 'flat', label: 'Flat bar (patti)' },
  { value: 'own', label: 'Channel, beam or other' },
];
const row = (d = '12', q = '20'): St => ({ kind: 'bar', d, own: '', a: '50', b: '50', w: '25', t: '6', kgm: '6.8', L: '40', L_in: '', PW: '4', PW_in: '', by: 'pcs', q, bn: '' });
const start = (): St => ({ unit: 'ft', rows: [row('8', '30'), row('12', '20'), row('16', '10')], price: '65', other: '70', gst: '', T: '40', T_in: '', kg: '1000' });

/** The section of the row, cut through. */
function art(r: St): SVGElement {
  const p = { fill: 'none', stroke: 'currentColor', 'stroke-width': 3 };
  const s: Record<string, SVGElement[]> = {
    bar: [svg('circle', { cx: 22, cy: 22, r: 14, fill: 'currentColor', opacity: 0.25 }), svg('circle', { cx: 22, cy: 22, r: 14, ...p }), svg('path', { d: 'M12 32 32 12', ...p, 'stroke-width': 2 })],
    plate: [svg('path', { d: 'M5 27 21 13h18L23 27zM5 27v5h18l16-14v-5M23 27v5', ...p, 'stroke-width': 2.4, 'stroke-linejoin': 'round' })],
    pipe: [svg('circle', { cx: 22, cy: 22, r: 15, ...p }), svg('circle', { cx: 22, cy: 22, r: 9, ...p, 'stroke-width': 2 })],
    tube: [svg('rect', { x: 7, y: 7, width: 30, height: 30, rx: 3, ...p }), svg('rect', { x: 13, y: 13, width: 18, height: 18, rx: 1, ...p, 'stroke-width': 2 })],
    angle: [svg('path', { d: 'M9 6h7v22h22v8H9z', ...p, fill: 'currentColor', 'fill-opacity': 0.25, 'stroke-linejoin': 'round' })],
    sq: [svg('rect', { x: 9, y: 9, width: 26, height: 26, ...p, fill: 'currentColor', 'fill-opacity': 0.25 })],
    flat: [svg('rect', { x: 5, y: 17, width: 34, height: 10, ...p, fill: 'currentColor', 'fill-opacity': 0.25 })],
    own: [svg('path', { d: 'M8 7h28v6H25v18h11v6H8v-6h11V13H8z', ...p, fill: 'currentColor', 'fill-opacity': 0.25, 'stroke-linejoin': 'round' })],
  };
  return svg('svg', { viewBox: '0 0 44 44', class: 'gh-art', 'aria-hidden': 'true' }, ...s[r.kind]);
}

interface Item {
  kind: string;
  /** "12 mm", "50 × 50 × 6 mm" */
  size: string;
  /** kg in one metre; for plate, in one square metre */
  per: number;
  /** kg in one piece */
  one: number;
  metres: number;
  pieces: number;
  len: number;
  wide?: number;
  bundle?: number;
  kg: number;
}
function work(r: St, unit: LenUnit): Item {
  const mm = (k: string, m: string) => need(r[k], m);
  let size = '';
  let per = 0;
  let d = 0;
  if (r.kind === 'bar') {
    d = r.d === 'own' ? mm('own', 'Enter the thickness of the rod in mm.') : Number(r.d);
    per = bar(d);
    size = f(d, 1);
  } else if (r.kind === 'plate') {
    const t = mm('t', 'Enter the thickness in mm.');
    per = plate(t);
    size = f(t, 2);
  } else if (r.kind === 'pipe') {
    const a = mm('a', 'Enter the outside size in mm.');
    const t = mm('t', 'Enter the thickness in mm.');
    if (t * 2 >= a) throw new Error('The wall of the pipe is too thick for its outside size.');
    per = pipe(a, t);
    size = `${f(a, 2)} × ${f(t, 2)}`;
  } else if (r.kind === 'tube' || r.kind === 'angle') {
    const a = mm('a', 'Enter the outside size in mm.');
    const b = mm('b', 'Enter the second side in mm.');
    const t = mm('t', 'Enter the thickness in mm.');
    if (r.kind === 'tube' ? t * 2 >= Math.min(a, b) : t >= Math.min(a, b)) throw new Error('The steel is too thick for its outside size.');
    per = r.kind === 'tube' ? tube(a, b, t) : angle(a, b, t);
    size = `${f(a, 2)} × ${f(b, 2)} × ${f(t, 2)}`;
  } else if (r.kind === 'sq') {
    const a = mm('a', 'Enter the side in mm.');
    per = square(a);
    size = `${f(a, 2)} × ${f(a, 2)}`;
  } else if (r.kind === 'flat') {
    const w = mm('w', 'Enter the width in mm.');
    const t = mm('t', 'Enter the thickness in mm.');
    per = flat(w, t);
    size = `${f(w, 2)} × ${f(t, 2)}`;
  } else per = mm('kgm', 'Enter the weight of one metre in kg.');
  const L = metres(r, 'L', unit, 'Enter the length of one piece.');
  const wide = r.kind === 'plate' ? metres(r, 'PW', unit, 'Enter the width of the plate.') : undefined;
  const one = per * L * (wide ?? 1);
  const q = need(r.q, r.by === 'kg' ? 'Enter the weight in kg.' : 'Enter how many pieces.');
  const bundle = r.kind === 'bar' && r.by === 'bundle' ? need(r.bn || BUNDLE[d] || '', 'Enter how many rods are in one bundle.') : undefined;
  const kg = r.by === 'kg' ? q : one * q * (bundle ?? 1);
  const pieces = kg / one;
  return { kind: r.kind, size, per, one, metres: pieces * L, pieces, len: L, wide, bundle: r.kind === 'bar' ? bundle ?? BUNDLE[d] : undefined, kg };
}
const NAME: Record<string, string> = { bar: 'Rod', plate: 'Plate', pipe: 'Pipe', tube: 'Box pipe', angle: 'Angle', sq: 'Square bar', flat: 'Flat bar', own: 'Other section' };
const title = (x: Item, t: T) => (x.size ? `${t(NAME[x.kind])} ${t('# mm', x.size)}` : t(NAME[x.kind]));
const count = (x: Item) => f(x.pieces, Math.abs(x.pieces - Math.round(x.pieces)) < 0.005 ? 0 : 1);

export default ghar({
  slug: 'steel-weight-calculator',
  file: 'steel-weight',
  start,
  rule: { oneOf: { unit: ['ft', 'm'], kind: KINDS, d: [...SIZES.map(String), 'own'], by: ['pcs', 'bundle', 'kg'] }, rows: { rows: row } },
  hi: () => import('../../i18n/hi/tools/steel-weight-calculator'),
  view: (c: Ctx) => {
    const { s, t } = c;
    const unit = s.unit as LenUnit;
    const sum = () => {
      const items = (s.rows as St[]).map((r) => work(r, unit));
      const kg = items.reduce((a, x) => a + x.kg, 0);
      const bars = items.filter((x) => x.kind === 'bar').reduce((a, x) => a + x.kg, 0);
      const base = bars * opt(s.price, 'Enter the price of 1 kg, or leave it empty.') + (kg - bars) * opt(s.other, 'Enter the price of 1 kg, or leave it empty.');
      const gst = opt(s.gst, 'Enter the GST in percent, or leave it empty.');
      return { items, kg, bars, base, gst, money: base * (1 + gst / 100) };
    };
    const others = (s.rows as St[]).some((r) => r.kind !== 'bar');
    const outs: HTMLElement[] = [];
    const tableBox = h('div', { class: 'gh-tight' });
    return {
      form: [
        panel(
          'What steel?',
          choose(c, s, 'unit', 'Lengths in', UNITS, { then: () => {
            for (const r of s.rows) swapLen(r, ['L', 'PW'], s.unit);
            swapLen(s, ['T'], s.unit);
          } }),
          cards(c, s.rows, {
            add: 'Add another size',
            blank: () => ({ ...row('10', '10'), L: unit === 'm' ? '12' : '40' }),
            art,
            head: (r) => pick(c, r, 'kind', '', KIND_OPTS, { aria: 'Kind of steel' }),
            body: (r, i) => {
              const line = hint();
              line.className = 'gh-out';
              outs[i] = line;
              return [
                r.kind === 'bar' && two(pick(c, r, 'd', 'Thickness of the rod', [...SIZES.map((x) => ({ value: String(x), label: `${x} mm` })), { value: 'own', label: 'Other size' }]), r.d === 'own' ? box(c, r, 'own', 'Other size', { unit: 'mm' }) : null, len(c, r, 'L', 'Length of one rod', unit)),
                r.kind === 'plate' && two(len(c, r, 'L', 'Length', unit), len(c, r, 'PW', 'Width', unit), box(c, r, 't', 'Thickness', { unit: 'mm' })),
                r.kind === 'pipe' && two(box(c, r, 'a', 'Outside size', { unit: 'mm' }), box(c, r, 't', 'Wall thickness', { unit: 'mm' }), len(c, r, 'L', 'Length of one piece', unit)),
                (r.kind === 'tube' || r.kind === 'angle') && three(box(c, r, 'a', 'One side', { unit: 'mm' }), box(c, r, 'b', 'Other side', { unit: 'mm' }), box(c, r, 't', 'Thickness', { unit: 'mm' })),
                r.kind === 'sq' && two(box(c, r, 'a', 'Side', { unit: 'mm' }), len(c, r, 'L', 'Length of one piece', unit)),
                r.kind === 'flat' && two(box(c, r, 'w', 'Width', { unit: 'mm' }), box(c, r, 't', 'Thickness', { unit: 'mm' })),
                r.kind === 'own' && two(box(c, r, 'kgm', 'Weight of 1 metre', { unit: 'kg', hint: 'From the table of the maker.' }), len(c, r, 'L', 'Length of one piece', unit)),
                (r.kind === 'tube' || r.kind === 'angle' || r.kind === 'flat') && two(len(c, r, 'L', 'Length of one piece', unit)),
                two(
                  box(c, r, 'q', 'How much', { unit: r.by === 'kg' ? 'kg' : undefined }),
                  pick(c, r, 'by', 'Counted in', [{ value: 'pcs', label: 'Pieces' }, ...(r.kind === 'bar' ? [{ value: 'bundle', label: 'Bundles' }] : []), { value: 'kg', label: 'Kilos' }]),
                  r.kind === 'bar' && r.by === 'bundle' ? box(c, r, 'bn', 'Rods in one bundle', { placeholder: String(BUNDLE[Number(r.d)] ?? ''), hint: 'Leave empty for the usual number. Count the rods of your own bundle.' }) : null,
                ),
                line,
              ];
            },
          }),
          two(box(c, s, 'price', 'Price of 1 kg of TMT', { unit: '₹' }), others && box(c, s, 'other', 'Price of 1 kg of other steel', { unit: '₹' }), box(c, s, 'gst', 'GST to add (optional)', { unit: '%' })),
          hint('The prices are only examples. They change from day to day and from town to town, so put in what your dealer says.'),
        ),
      ],
      side() {
        (s.rows as St[]).forEach((r, i) => {
          if (!outs[i]) return;
          let x: Item | null = null;
          try {
            x = work(r, unit);
          } catch {
            /* the result says what is missing */
          }
          outs[i].textContent = x ? (r.by === 'kg' ? `${t('# kg', g(x.kg))} = ${t('# pieces', count(x))}` : `${t('# kg', g(x.one))} × ${count(x)} = ${t('# kg', g(x.kg))}`) : '';
        });
        const L = metres(s, 'T', unit, '-');
        const w = need(s.kg, '-');
        tableBox.replaceChildren(
          grid(
            [t('Size'), t('1 metre, kg'), t('1 rod, kg'), t('Rods in a bundle'), t('1 bundle, kg'), t('Rods in # kg', f(w))],
            SIZES.map((d) => {
              const one = bar(d) * L;
              const b = BUNDLE[d];
              return [t('# mm', d), f(bar(d), 3), f(one, 2), b ? String(b) : t('coil'), b ? f(one * b, 1) : '', f(w / one, 1)];
            }),
          ),
        );
      },
      result: () => {
        const x = sum();
        const lots = x.items.filter((i) => i.kind === 'bar');
        return [
          panel(
            'Result',
            statGrid([
              { label: 'Total weight', value: t('# kg', f(x.kg, x.kg < 100 ? 2 : 1)), big: true, hint: `${t('# quintal', f(x.kg / 100, 3))} = ${t('# tonne', f(x.kg / 1000, 4))}` },
              ...(x.money ? [{ label: x.gst ? 'Price with GST' : 'Price', value: rs(x.money), hint: x.gst ? t('# before GST', rs(x.base)) : undefined }] : []),
              ...(lots.length ? [{ label: 'Rods', value: f(lots.reduce((a, i) => a + i.pieces, 0), 1), hint: t('# metres in all', f(lots.reduce((a, i) => a + i.metres, 0), 0)) }] : []),
            ]),
            grid(
              [t('Steel'), t('1 metre'), t('Pieces'), t('Weight')],
              x.items.map((i) => [title(i, t), i.kind === 'plate' ? t('# kg/m²', g(i.per)) : t('# kg', f(i.per, 3)), count(i), t('# kg', g(i.kg))]),
              x.items.length > 1 ? [t('Total'), '', '', t('# kg', g(x.kg))] : undefined,
            ),
            hint('Weight of 1 metre of rod in kg = thickness in mm × thickness in mm ÷ 162.2'),
            x.items.some((i) => i.kind === 'bar' && Math.abs(i.pieces - Math.round(i.pieces)) > 0.005) && notice('Rods are sold whole. Round the number of rods up when you order.', 'info'),
          ),
        ];
      },
      sheet: (T) => {
        const x = sum();
        return {
          title: T('Steel list'),
          parts: [{ cols: [T('Steel'), T('Pieces'), T('Weight')], rows: x.items.map((i) => [`${title(i, T)}, ${i.wide ? `${showLen(i.len, unit, T)} × ${showLen(i.wide, unit, T)}` : showLen(i.len, unit, T)}`, T('# pieces', count(i)), T('# kg', g(i.kg))]), sum: [T('Total'), '', T('# kg', g(x.kg))] }],
          total: x.money ? [T(x.gst ? 'Price with GST' : 'Price'), rs(x.money)] : undefined,
          notes: [
            ...(x.money && x.bars ? [`${T('TMT rods')}: ${rs2(num(s.price) || 0)} ${T('for 1 kg')}`] : []),
            ...(x.money && x.kg - x.bars > 0.001 ? [`${T('Other steel')}: ${rs2(num(s.other) || 0)} ${T('for 1 kg')}`] : []),
            T('Weights by formula. The real lot can be a little lighter or heavier, so weigh it.'),
          ],
        };
      },
      below: [
        panel(
          'Weight table and rods in a given weight',
          h('div', { class: 'gh-two', style: 'max-width:560px' }, len(c, s, 'T', 'Length of one rod', unit), box(c, s, 'kg', 'Weight to fill', { unit: 'kg', hint: '1 tonne = 1000 kg, 1 quintal = 100 kg' })),
          tableBox,
          hint('Bundles are the usual ones for 12 metre rods (about 40 feet). Some mills tie other numbers.'),
        ),
      ],
    };
  },
});
