/** Ghar banane ka kharcha: a rough cost of a house from its area, split by material, work and stage. */
import { panel, statGrid, notice } from '../../lib/ui';
import { donutChart } from './_kit';
import { about, box, cards, choose, conv, f, ghar, grid, hint, len, metres, more, need, num, opt, pick, rs, three, toolLink, two, FT, type Ctx, type St } from './_ghar-kit';

const SQM = 10.7639104167;
const own = (what = '', amount = ''): St => ({ what, amount });
/** The two example costs follow the language of the page or the list, as long as nobody changes the words. */
const EXAMPLES = [['Boundary wall and gate', 'चारदीवारी और गेट'], ['Boring and water tank', 'बोरिंग और पानी की टंकी']];
const inHindi = () => document.documentElement.lang === 'hi';
const costName = (what: string, hi: boolean) => EXAMPLES.find((x) => x.includes(what))?.[hi ? 1 : 0] ?? what;
/** Thumb rules: [key, name, for 1 sq ft, unit, start amount, start price]. The price is for one unit. */
const MATERIAL = [
  ['cem', 'Cement', 'bags', '0.4', '400'],
  ['ste', 'Steel', 'kg', '4', '65'],
  ['san', 'Sand', 'cft', '1.8', '60'],
  ['agg', 'Stone chips (gitti)', 'cft', '1.35', '45'],
  ['bri', 'Bricks', 'pieces', '8', '8'],
] as const;
const FINISH = [
  ['fTile', 'Flooring and tiles', '22'],
  ['fDoor', 'Doors and windows', '22'],
  ['fPipe', 'Water pipes and bathroom', '18'],
  ['fWire', 'Wiring, switches and lights', '15'],
  ['fPaint', 'Putty and paint', '13'],
  ['fRest', 'Contractor and small things', '10'],
] as const;
const STAGES = [
  ['p1', 'Foundation and plinth', '15'],
  ['p2', 'Pillars and walls', '15'],
  ['p3', 'Roof slab', '20'],
  ['p4', 'Plaster inside and outside', '10'],
  ['p5', 'Flooring and tiles', '12'],
  ['p6', 'Doors and windows', '10'],
  ['p7', 'Wiring, water and bathroom', '10'],
  ['p8', 'Paint and finishing', '8'],
] as const;
const start = (): St => ({
  mode: 'area', au: 'sqft', A: '1000', L: '40', L_in: '', W: '25', W_in: '', plot: '150', cover: '70', floors: '1', upper: '', quality: 'mid', rLow: '1600', rMid: '2000', rTop: '2600', labour: '350', reserve: '10', own: EXAMPLES.map((x) => own(x[inHindi() ? 1 : 0])),
  ...Object.fromEntries(MATERIAL.flatMap(([k, , , q, p]) => [[`${k}Q`, q], [`${k}P`, p]])), ...Object.fromEntries([...FINISH, ...STAGES].map(([k, , v]) => [k, v])),
});
const RATE: Record<string, [string, string]> = { low: ['rLow', 'Simple'], mid: ['rMid', 'Medium'], top: ['rTop', 'Better'] };

const COLORS: Record<string, string> = Object.fromEntries(['#7d8b94', '#3f6fd8', '#e6b422', '#a2703a', '#d5482f', '#8a5bd6', '#12a07f', '#e98634', '#25aede', '#e7629f', '#6fae2e', '#b9a7e6'].map((c, i) => [[...MATERIAL.map((m) => m[1]), 'Labour', ...FINISH.map((x) => x[1])][i], c]));

export default ghar({
  slug: 'house-construction-cost',
  file: 'house-cost',
  start,
  rule: { oneOf: { mode: ['area', 'size', 'plot'], au: ['sqft', 'gaj', 'sqm'], floors: ['1', '2', '3', '4', '5'], quality: ['low', 'mid', 'top'] }, rows: { own }, empty: ['own'] },
  hi: () => import('../../i18n/hi/tools/house-construction-cost'),
  view: (c: Ctx) => {
    const { s, t } = c;
    const size = (au: string) => (au === 'gaj' ? 9 : au === 'sqm' ? SQM : 1);
    // Length and width are in feet, so the area of an upper floor is in square feet there.
    const each = s.mode === 'size' ? 1 : size(s.au);
    for (const r of s.own as St[]) r.what = costName(r.what, inHindi());
    const work = () => {
      let ground: number;
      if (s.mode === 'size') ground = (metres(s, 'L', 'ft', 'Enter the length of the house.') / FT) * (metres(s, 'W', 'ft', 'Enter the width of the house.') / FT);
      else if (s.mode === 'plot') {
        const cover = need(s.cover, 'Enter how much of the plot is built, in percent.');
        if (cover > 100) throw new Error('More than 100% of the plot can not be built on.');
        ground = (need(s.plot, 'Enter the size of the plot.') * each * cover) / 100;
      } else ground = need(s.A, 'Enter the area of one floor.') * each;
      const floors = Number(s.floors);
      const upper = floors > 1 ? opt(s.upper, 'Enter the area of an upper floor, or leave it empty.', ground / each) * each : 0;
      const area = ground + upper * (floors - 1);
      const rate = need(s[RATE[s.quality][0]], 'Enter the rate for 1 square foot.');
      const base = area * rate;
      const material = MATERIAL.map(([k, name, unit]) => {
        const q = area * opt(s[`${k}Q`], 'Enter how much is needed for 1 square foot.');
        return { name, unit, q, money: q * opt(s[`${k}P`], 'Enter the price, or leave it empty.') };
      });
      const labour = area * opt(s.labour, 'Enter the labour rate, or leave it empty.');
      const hard = material.reduce((a, x) => a + x.money, 0) + labour;
      const soft = Math.max(0, base - hard);
      const finSum = FINISH.reduce((a, [k]) => a + opt(s[k], 'Enter the share in percent.'), 0) || 1;
      const finish = FINISH.map(([k, name]) => ({ name, money: (soft * opt(s[k], '')) / finSum }));
      const extra = (s.own as St[]).map((r) => ({ what: String(r.what).trim(), money: opt(r.amount, 'Enter the amount of your own cost, or leave it empty.') })).filter((r) => r.money > 0);
      const extras = extra.reduce((a, x) => a + x.money, 0);
      const reserve = opt(s.reserve, 'Enter the reserve in percent, or leave it empty.');
      if (reserve > 100) throw new Error('The reserve is too large. Enter for example 10.');
      const spare = ((base + extras) * reserve) / 100;
      let sum = 0;
      const stages = STAGES.map(([k, name]) => {
        const pc = opt(s[k], 'Enter the share in percent.');
        const money = (base * pc) / 100;
        sum += money;
        return { name, pc, money, sum };
      });
      return { ground, area, floors, rate, base, material, labour, hard, soft, short: hard > base, finish, extra, extras, reserve, spare, total: base + extras + spare, stages, pc: stages.reduce((a, x) => a + x.pc, 0) };
    };
    const split = (x: ReturnType<typeof work>) => [...x.material.map((m) => ({ name: m.name as string, money: m.money })), { name: 'Labour', money: x.labour }, ...x.finish].filter((r) => r.money > 0);
    const qty = (q: number) => f(q, q < 100 ? 1 : 0);
    const auOpts = [{ value: 'sqft', label: 'Square feet' }, { value: 'gaj', label: 'Gaj (square yard)' }, { value: 'sqm', label: 'Square metre' }];
    const mark = s.au === 'gaj' ? 'gaj' : s.au === 'sqm' ? 'sq m' : 'sq ft';
    const turn = (was: string) => {
      for (const k of ['A', 'plot', 'upper']) if (num(s[k]) > 0) s[k] = conv(num(s[k]), size(was) / size(s.au));
    };
    const unitPick = () => {
      const was = s.au;
      return pick(c, s, 'au', 'Unit', auOpts, { then: () => turn(was) });
    };
    return {
      form: [
        panel(
          'Your house',
          pick(c, s, 'mode', 'What do you know?', [{ value: 'area', label: 'Area of one floor' }, { value: 'size', label: 'Length and width of the house' }, { value: 'plot', label: 'Size of the plot' }], { then: () => {
            const now = s.mode === 'size' ? 1 : size(s.au);
            if (now !== each && num(s.upper) > 0) s.upper = conv(num(s.upper), each / now);
          } }),
          s.mode === 'area' && two(box(c, s, 'A', 'Built area of one floor', { unit: mark }), unitPick()),
          s.mode === 'size' && two(len(c, s, 'L', 'Length', 'ft'), len(c, s, 'W', 'Width', 'ft')),
          s.mode === 'plot' && two(box(c, s, 'plot', 'Plot', { unit: mark }), unitPick(), box(c, s, 'cover', 'How much of it is built', { unit: '%', hint: 'The local building rules say how much is allowed.' })),
          two(
            pick(c, s, 'floors', 'Floors', [{ value: '1', label: 'Ground floor' }, { value: '2', label: 'Ground + 1' }, { value: '3', label: 'Ground + 2' }, { value: '4', label: 'Ground + 3' }, { value: '5', label: 'Ground + 4' }]),
            s.floors !== '1' && box(c, s, 'upper', 'Each upper floor, if different', { unit: s.mode === 'size' ? 'sq ft' : mark }),
          ),
          choose(c, s, 'quality', 'Quality', [{ value: 'low', label: 'Simple' }, { value: 'mid', label: 'Medium' }, { value: 'top', label: 'Better' }]),
          two(box(c, s, RATE[s.quality][0], 'Rate for 1 square foot', { unit: '₹', hint: 'A rough start value. Ask two or three contractors in your town and put in their rate.' }), box(c, s, 'reserve', 'Reserve for surprises', { unit: '%' })),
        ),
        panel(
          'Change the rules',
          more(c, 'own', 'Own costs', cards(c, s.own, { add: 'Add a cost', blank: own, min: 0, head: (r) => box(c, r, 'what', 'What for', { text: true }), body: (r) => [box(c, r, 'amount', 'Amount', { unit: '₹' })] }), hint('For example map and approval, boundary wall, boring, solar, lift, furniture. Land is not in the estimate.')),
          more(
            c, 'mat', 'Material and labour for 1 square foot',
            MATERIAL.map(([k, name, unit]) => two(box(c, s, `${k}Q`, name, { unit }), box(c, s, `${k}P`, 'Price of one', { unit: '₹' }))),
            box(c, s, 'labour', 'Labour for 1 square foot', { unit: '₹' }),
            hint('Rules of thumb for a brick house with pillars and a concrete roof. A real house can need a quarter more or less.'),
          ),
          more(c, 'fin', 'Shares of the finishing', three(...FINISH.map(([k, name]) => box(c, s, k, name, { unit: '%' }))), hint('What is left of your rate after material and labour goes to finishing, in these shares.')),
          more(c, 'sta', 'Shares of the stages', two(...STAGES.map(([k, name]) => box(c, s, k, name, { unit: '%' })))),
        ),
      ],
      result: () => {
        const x = work();
        const parts = split(x);
        return [
          panel(
            'Result',
            statGrid([
              { label: 'Rough cost', value: about(x.total), big: true, hint: t('# sq ft at # for 1 sq ft', f(x.area, 0), rs(x.rate)) },
              { label: 'House', value: rs(x.base) },
              ...(x.extras ? [{ label: 'Own costs', value: rs(x.extras) }] : []),
              ...(x.spare ? [{ label: 'Reserve', value: rs(x.spare), hint: `${f(x.reserve)}%` }] : []),
              { label: 'Real cost may be', value: t('# to #', about(x.total * 0.85), about(x.total * 1.2)), hint: 'This is an idea for planning, not an offer.' },
            ]),
            x.short && notice(t('Material and labour alone come to # for 1 square foot, more than your rate of #. Nothing is left for tiles, doors, wiring and paint. Raise the rate or check the prices.', rs(x.hard / x.area), rs(x.rate)), 'warn'),
          ),
          panel('Where the money goes', donutChart(parts.map((r) => ({ label: t(r.name), value: r.money, color: COLORS[r.name] })), { format: about }), hint(t('Material # for 1 square foot, labour #, finishing #.', rs((x.hard - x.labour) / x.area), rs(x.labour / x.area), rs(x.soft / x.area)))),
          panel('Material, about', grid([t('Material'), t('Quantity'), t('Cost')], x.material.map((m) => [t(m.name), t(`# ${m.unit}`, qty(m.q)), about(m.money)]))),
          panel(
            'Money needed at each stage',
            grid([t('Stage'), t('Share'), t('Money'), t('So far')], x.stages.map((r) => [t(r.name), `${f(r.pc)}%`, about(r.money), about(r.sum)])),
            Math.abs(x.pc - 100) > 0.01 && notice(t('The stages add up to #%. They should make 100%.', f(x.pc)), 'warn'),
            hint('Without own costs and reserve. With more floors the foundation takes a smaller share and the structure a larger one.'),
          ),
          hint('Work out single parts: ', toolLink('steel-weight-calculator', 'Steel weight', true), ', ', toolLink('plaster-calculator', 'Plaster', true), ', ', toolLink('brick-calculator', 'Brick Calculator'), ', ', toolLink('concrete-calculator', 'Concrete Calculator')),
        ];
      },
      sheet: (T) => {
        const x = work();
        return {
          title: T('Rough cost of the house'),
          sub: [`${T('Built area')}: ${T('# sq ft', f(x.area, 0))}, ${T(x.floors === 1 ? '# floor' : '# floors', x.floors)}`, `${T('Quality')}: ${T(RATE[s.quality][1])}, ${rs(x.rate)} ${T('for 1 sq ft')}`],
          first: true,
          total: [T('Rough cost'), about(x.total)],
          parts: [
            { head: T('Cost'), rows: [[T('House'), rs(x.base)], ...x.extra.map((r) => [costName(r.what, T('Cost') !== 'Cost') || T('Own cost'), rs(r.money)]), ...(x.spare ? [[`${T('Reserve')} ${f(x.reserve)}%`, rs(x.spare)]] : [])] },
            { head: T('Where the money goes'), rows: split(x).map((r) => {
              const m = x.material.find((y) => y.name === r.name);
              return [T(r.name), m ? T(`# ${m.unit}`, qty(m.q)) : '', about(r.money)];
            }) },
            { head: T('Money needed at each stage'), rows: x.stages.map((r) => [T(r.name), `${f(r.pc)}%`, about(r.money)]) },
          ],
          notes: [T('Rough estimate from rules of thumb. Land, approvals and price rises are not included. Get a detailed estimate from an engineer before you sign anything.')],
        };
      },
    };
  },
});
