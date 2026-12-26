/** Beej: seed for the land by the usual rate or by plants and seed weight, with plants, nursery and cost. */
import { h, panel, setChildren, statGrid, notice } from '../../lib/ui';
import { box, choose, conv, f, g, ghar, grid, hint, more, need, num, opt, pick, rs, svg, toolLink, two, type Ctx, type St, type T } from './_ghar-kit';
import { ACRE_HA, hectares, LAND, LAND_ONE_OF, landBoth, landFields, landText } from './_ghar-land';
import { SEEDS, type Seed } from './_ghar-beej';

const fill = (x: Seed): St => ({ rate: String(x.rate), stand: x.m2 ? 'm2' : 'space', row: String(x.row), plant: String(x.plant), hill: String(x.hill ?? 1), m2: String(x.m2 ?? Math.round((10000 / x.row / x.plant) * 10) / 10), tgw: String(x.tgw), germ: String(x.germ), up: x.piece ? '100' : '90', nursery: String(x.nursery ?? '') });
const start = (): St => ({ ...LAND, crop: 'wheat', way: 'rate', per: 'ha', price: '', ...fill(SEEDS[0]) });

export default ghar({
  slug: 'seed-rate-calculator',
  file: 'seed',
  start,
  rule: { oneOf: { ...LAND_ONE_OF, crop: SEEDS.map((x) => x.id), way: ['rate', 'plants'], per: ['ha', 'acre'], stand: ['space', 'm2'] } },
  hi: () => import('../../i18n/hi/tools/seed-rate-calculator'),
  view: (c: Ctx) => {
    const { s, t } = c;
    const crop = () => SEEDS.find((x) => x.id === s.crop)!;
    const each = () => (s.per === 'acre' ? ACRE_HA : 1);
    const work = () => {
      const ha = hectares(s);
      const m2 = s.stand === 'm2' ? need(s.m2, 'Enter how many plants stand in one square metre.') : 0;
      const row = need(s.row, 'Enter the distance between two rows in cm.');
      const plant = s.stand === 'space' ? need(s.plant, 'Enter the distance between two plants in cm.') : 0;
      if (row < 1 || row > 2000 || (plant && (plant < 0.5 || plant > 2000))) throw new Error('Check the distances. They are in cm.');
      const places = s.stand === 'space' ? 10000 / (row * plant) : m2;
      const hill = s.stand === 'space' ? need(s.hill, 'Enter how many seeds go in one place.') : 1;
      const tgw = need(s.tgw, 'Enter the weight of 1000 seeds in grams.');
      const pct = (k: string, m: string) => {
        const v = need(s[k], m);
        if (v > 100) throw new Error('Germination can not be more than 100%.');
        return v;
      };
      const alive = (pct('germ', 'Enter the germination in percent.') * pct('up', 'Enter how many seedlings survive, in percent.')) / 10000;
      // Seeds for 1 m2 x weight of one seed in g = g/m2; times 10 = kg/ha.
      const byPlants = ((places * hill) / alive) * (tgw / 1000) * 10;
      const byRate = need(s.rate, 'Enter the seed rate in kg.') / each();
      const kgHa = s.way === 'rate' ? byRate : byPlants;
      const kg = kgHa * ha;
      const plants = places * ha * 10000;
      const nursery = opt(s.nursery, 'Enter the size of the nursery in percent, or leave it empty.');
      return { ha, places, hill, alive, tgw, byPlants, byRate, kg, plants, seeds: (kg / tgw) * 1e6, row, plant, rows: (ha * 10000) / (row / 100), nursery: (ha * 10000 * nursery) / 100, money: kg * opt(s.price, 'Enter the price of 1 kg of seed, or leave it empty.') };
    };
    const kilo = (n: number, w: T) => (n >= 1000 ? `${w('# quintal', f(n / 100, 1))}` : n < 1 ? w('# gram', f(n * 1000, 0)) : w('# kg', g(n)));
    const many = (n: number) => f(Number(n.toPrecision(3)), 0);
    const perWord = s.per === 'acre' ? '1 acre' : '1 hectare';
    const piece = crop().piece;
    const nameOne = piece === 'tuber' ? 'Weight of 1000 seed potatoes' : piece === 'clove' ? 'Weight of 1000 cloves' : piece === 'sett' ? 'Weight of 1000 setts' : 'Weight of 1000 seeds';

    const pic = h('div');
    /** Rows and plants seen from above. */
    const drawField = () => {
      if (s.stand !== 'space') return setChildren(pic);
      const row = need(s.row, '-');
      const plant = need(s.plant, '-');
      const k = Math.min(52 / plant, 74 / row, 6);
      const [px, py] = [Math.max(15, plant * k), Math.max(24, row * k)];
      const x0 = 26;
      const y0 = 30;
      const nx = Math.min(9, Math.floor(230 / px));
      const kids: SVGElement[] = [];
      for (let r = 0; r < 3; r++) {
        kids.push(svg('line', { x1: x0 - 14, x2: x0 + nx * px + 6, y1: y0 + r * py, y2: y0 + r * py, style: 'stroke:var(--ground)', 'stroke-width': 9, 'stroke-linecap': 'round' }));
        for (let i = 0; i <= nx; i++) kids.push(svg('circle', { cx: x0 + i * px, cy: y0 + r * py, r: 5, style: 'fill:var(--ink)' }));
      }
      const W = x0 + nx * px;
      kids.push(
        svg('path', { d: `M${x0} 14v6M${x0 + px} 14v6M${x0} 17h${px}`, style: 'stroke:var(--text-2)', fill: 'none', 'stroke-width': 1.5 }),
        svg('text', { x: x0 + px + 8, y: 20 }, t('# cm', f(plant, 1))),
        svg('path', { d: `M${W + 14} ${y0}h8M${W + 14} ${y0 + py}h8M${W + 18} ${y0}v${py}`, style: 'stroke:var(--text-2)', fill: 'none', 'stroke-width': 1.5 }),
        svg('text', { x: W + 28, y: y0 + py / 2 + 5 }, t('# cm', f(row, 1))),
      );
      setChildren(pic, svg('svg', { viewBox: `0 0 ${W + 92} ${y0 + 2 * py + 14}`, class: 'gh-pic', style: `max-width:${Math.round((W + 92) * 1.15)}px`, role: 'img', 'aria-label': t('Drawing of the rows and plants') }, ...kids));
    };
    return {
      form: [
        panel('Land and crop', landFields(c), pick(c, s, 'crop', 'Crop', SEEDS.map((x) => ({ value: x.id, label: x.name })), { then: () => {
          Object.assign(s, fill(crop()));
          s.rate = conv(crop().rate, each());
        } })),
        panel(
          'Seed',
          choose(c, s, 'way', 'Work it out by', [{ value: 'rate', label: 'Usual seed rate' }, { value: 'plants', label: 'Plants and seed weight' }]),
          s.way === 'rate' && two(box(c, s, 'rate', 'Seed rate', { unit: 'kg' }), pick(c, s, 'per', 'For', [{ value: 'ha', label: '1 hectare' }, { value: 'acre', label: '1 acre' }], { then: () => {
            if (Number.isFinite(num(s.rate))) s.rate = conv(num(s.rate), s.per === 'acre' ? ACRE_HA : 1 / ACRE_HA);
          } })),
          s.way === 'rate' && hint('A common rate to start from. The seed bag or your agriculture office gives the right one for the variety.'),
          [
            choose(c, s, 'stand', 'Plants in the field', [{ value: 'space', label: 'By distance' }, { value: 'm2', label: 'In 1 square metre' }]),
            s.stand === 'space'
              ? two(box(c, s, 'row', 'Between two rows', { unit: 'cm' }), box(c, s, 'plant', 'Between two plants', { unit: 'cm' }), box(c, s, 'hill', crop().nursery ? 'Seedlings in one place' : 'Seeds in one place'))
              : two(box(c, s, 'm2', 'Plants in 1 square metre'), box(c, s, 'row', 'Between two rows', { unit: 'cm' })),
          ],
          two(
            box(c, s, 'tgw', nameOne, { unit: 'g', hint: 'Weigh 100 and multiply by 10.' }),
            box(c, s, 'germ', 'Germination', { unit: '%', hint: 'Printed on the label of the seed bag.' }),
          ),
          more(c, 'more', 'Losses, nursery and price', two(box(c, s, 'up', 'Seedlings that survive', { unit: '%', hint: 'Birds, insects and dry soil take some.' }), box(c, s, 'nursery', 'Nursery, share of the field', { unit: '%' }), box(c, s, 'price', 'Price of 1 kg of seed', { unit: '₹' }))),
        ),
      ],
      side: drawField,
      result: () => {
        const x = work();
        const other = s.way === 'rate' ? x.byPlants : x.byRate;
        const far = other / (s.way === 'rate' ? x.byRate : x.byPlants);
        const show = (ha: number) => `${kilo(ha * each(), t)}`;
        return [
          panel(
            'Result',
            hint(landBoth(s, x.ha, t)),
            statGrid([
              { label: 'Seed for your land', value: kilo(x.kg, t), big: true, hint: x.kg >= 1000 ? t('# kg', f(x.kg, 0)) : undefined },
              { label: 'Plants on your land', value: many(x.plants * (s.stand === 'space' ? x.hill : 1)), hint: t('# in 1 square metre', f(x.places * (s.stand === 'space' ? x.hill : 1), 1)) },
              ...(x.nursery ? [{ label: 'Nursery', value: t('# sq m', f(x.nursery, 0)), hint: t('# sq ft', f(x.nursery * 10.7639, 0)) }] : []),
              ...(x.money ? [{ label: 'Cost of the seed', value: rs(x.money) }] : []),
              { label: 'Rows, all together', value: t('# metres', f(x.rows, 0)), hint: t('# g of seed for 10 metres of row', f((x.kg * 1000 * 10) / x.rows, 1)) },
            ]),
            pic,
          ),
          panel(
            'Both ways compared',
            grid([t('Way'), t(`For ${perWord}`), t('For your land')], [
              [t('Usual seed rate'), show(x.byRate), kilo(x.byRate * x.ha, t)],
              [t('Plants and seed weight'), show(x.byPlants), kilo(x.byPlants * x.ha, t)],
            ]),
            (far > 1.6 || far < 0.6) && hint('The two are far apart. The usual rate often has a reserve for thinning, weak seed or late sowing. Check the seed weight, the distances and the germination.'),
            hint('Seed in kg for 1 hectare = plants in 1 square metre × weight of 1000 seeds in g ÷ germination % ÷ survival % × 100'),
            hint(t('With your numbers about # of 100 seeds become a plant.', f(x.alive * 100, 0))),
          ),
          crop().nursery && notice('Sow the nursery first. Seedlings of paddy are usually moved after 20 to 25 days, in the SRI way after 8 to 14 days, and onion after 6 to 8 weeks.', 'info'),
          hint('Also useful: ', toolLink('fertilizer-calculator', 'Fertiliser bags', true), ', ', toolLink('land-area-converter-india', 'Land area converter', true)),
        ];
      },
      sheet: (T) => {
        const x = work();
        return {
          title: T('Seed for the field'),
          sub: [`${T(crop().name)}, ${landText(s, T)}`],
          parts: [{ rows: [
            [T('Seed for your land'), kilo(x.kg, T)],
            [T('Seed for 1 hectare'), kilo(x.kg / x.ha, T)],
            [T('Seed for 1 acre'), kilo((x.kg / x.ha) * ACRE_HA, T)],
            ...(s.stand === 'space' ? [[T('Between two rows'), T('# cm', f(x.row, 1))], [T('Between two plants'), T('# cm', f(x.plant, 1))]] : [[T('Plants in 1 square metre'), f(x.places, 0)]]),
            [T('Plants on your land'), many(x.plants * (s.stand === 'space' ? x.hill : 1))],
            [T('Germination'), `${f(num(s.germ))}%`],
            ...(x.nursery ? [[T('Nursery'), T('# sq m', f(x.nursery, 0))]] : []),
          ] }],
          total: x.money ? [T('Cost of the seed'), rs(x.money)] : undefined,
          notes: [T('Usual values. The right rate depends on the variety, the time of sowing and the soil.')],
        };
      },
    };
  },
});
