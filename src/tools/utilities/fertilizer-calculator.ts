/** Khaad: bags of urea, DAP, SSP, MOP or NPK for a wanted dose of N, P and K on any land. */
import { h, panel, statGrid, notice } from '../../lib/ui';
import { box, choose, conv, f, ghar, grid, hint, more, need, num, opt, pick, rs, three, toolLink, two, up, type Ctx, type St, type T } from './_ghar-kit';
import { ACRE_HA, hectares, LAND, LAND_ONE_OF, landBoth, landFields, landText } from './_ghar-land';
import { BAG_KG, CROPS, early, given, plan, ureaSplit, type Bags, type Source } from './_ghar-khaad';

/** Grade and a start price for a 50 kg bag. Without a price the visitor fills it in. */
const GRADES: Record<string, string> = { '12-32-16': '1700', '10-26-26': '1800', '14-35-14': '', '20-20-0': '', '15-15-15': '', '16-16-16': '', '19-19-19': '' };
const start = (): St => ({ ...LAND, crop: 'wheat', per: 'ha', N: '120', P: '60', K: '40', s1: '50', s2: '50', s3: '0', soilN: 'mid', soilP: 'mid', soilK: 'mid', src: 'dap', grade: '12-32-16', g1: '12', g2: '32', g3: '16', urea: '267', dap: '1350', ssp: '450', mop: '1700', npk: '1700' });
const LEVEL: Record<string, number> = { low: 1.25, mid: 1, high: 0.75 };
const NAMES: Record<keyof Bags, string> = { npk: 'NPK', dap: 'DAP', ssp: 'SSP', mop: 'MOP (potash)', urea: 'Urea' };
const ORDER: (keyof Bags)[] = ['npk', 'dap', 'ssp', 'mop', 'urea'];
const kilo = (n: number) => f(n, n < 10 ? 1 : 0);

export default ghar({
  slug: 'fertilizer-calculator',
  file: 'fertilizer',
  start,
  rule: { oneOf: { ...LAND_ONE_OF, crop: CROPS.map((x) => x.id), per: ['ha', 'acre'], src: ['dap', 'ssp', 'npk'], grade: [...Object.keys(GRADES), 'own'], soilN: Object.keys(LEVEL), soilP: Object.keys(LEVEL), soilK: Object.keys(LEVEL) } },
  hi: () => import('../../i18n/hi/tools/fertilizer-calculator'),
  view: (c: Ctx) => {
    const { s, t } = c;
    const crop = () => CROPS.find((x) => x.id === s.crop)!;
    const each = (o: St) => (o.per === 'acre' ? ACRE_HA : 1);
    const npk = () => (s.grade === 'own' ? [s.g1, s.g2, s.g3].map((x) => opt(x, 'Enter the three numbers on the NPK bag.')) : s.grade.split('-').map(Number));
    const work = () => {
      const ha = hectares(s);
      const dose = (k: string, soil: string) => (opt(s[k], 'Enter the dose in kg.') / each(s)) * LEVEL[s[soil]];
      const d = { n: dose('N', 'soilN'), p: dose('P', 'soilP'), k: dose('K', 'soilK') };
      if (!(d.n + d.p + d.k > 0)) throw new Error('Enter a dose of N, P or K.');
      if (Math.max(d.n, d.p, d.k) > 1500) throw new Error('This dose is far too high. Enter kg for one hectare or one acre.');
      const want = { n: d.n * ha, p: d.p * ha, k: d.k * ha };
      const mix = npk();
      if (s.src === 'npk' && (mix.reduce((a, x) => a + x, 0) > 100 || !(mix[0] + mix[1] + mix[2] > 0))) throw new Error('Enter the three numbers on the NPK bag.');
      const price = (k: keyof Bags) => opt(s[k], 'Enter the price of a bag, or leave it empty.');
      const cost = (b: Bags) => ORDER.reduce((a, k) => a + up(b[k] / BAG_KG[k]) * price(k), 0);
      const make = (src: Source) => {
        const b = plan(want, src, mix);
        return { src, b, cost: cost(b), blank: ORDER.some((k) => b[k] > 0 && !price(k)) };
      };
      const main = make(s.src);
      const shares = [s.s1, s.s2, s.s3].map((x) => opt(x, 'Enter the share in percent.'));
      const total = shares.reduce((a, x) => a + x, 0);
      if (!total) throw new Error('Enter the share in percent.');
      const pc = shares.map((x) => (x / total) * 100);
      const urea = ureaSplit(main.b, want.n, mix, pc);
      return { ha, d, want, mix, ...main, total, pc, urea, got: given(main.b, mix), ahead: early(main.b, mix) > (want.n * pc[0]) / 100 + 0.5, sulphur: main.b.ssp * 0.11, others: (['dap', 'ssp', 'npk'] as Source[]).map(make) };
    };
    const label = (k: keyof Bags, w: T) => (k === 'npk' ? `${w('NPK')} ${npk().map((x) => f(x)).join('-')}` : w(NAMES[k]));
    const bags = (kg: number, k: keyof Bags, w: T) => w('# bags', f(kg / BAG_KG[k], 1));
    /** What goes in at which time. */
    const times = (x: ReturnType<typeof work>, w: T) =>
      x.urea.flatMap((u, i) => {
        const parts = [...(i ? [] : ORDER.filter((k) => k !== 'urea' && x.b[k] > 0).map((k) => `${label(k, w)} ${w('# kg', kilo(x.b[k]))}`)), ...(u > 0.05 ? [`${w('Urea')} ${w('# kg', kilo(u))}`] : [])];
        return parts.length ? [{ when: w(crop().when[i] || ['At sowing', 'Second time', 'Third time'][i]), parts }] : [];
      });
    const soil = (key: string, name: string) => pick(c, s, key, name, [{ value: 'low', label: 'Low' }, { value: 'mid', label: 'Medium' }, { value: 'high', label: 'High' }]);
    return {
      form: [
        panel('Land and crop', landFields(c), pick(c, s, 'crop', 'Crop', CROPS.map((x) => ({ value: x.id, label: x.name })), { then: () => {
          const x = crop();
          ['N', 'P', 'K'].forEach((k, i) => (s[k] = conv(x.dose[i], each(s))));
          ['s1', 's2', 's3'].forEach((k, i) => (s[k] = String(x.shares[i])));
        } })),
        panel(
          'Dose',
          choose(c, s, 'per', 'In kg for', [{ value: 'ha', label: '1 hectare' }, { value: 'acre', label: '1 acre' }], { then: (was) => {
            if (was !== s.per) for (const k of ['N', 'P', 'K']) if (Number.isFinite(num(s[k]))) s[k] = conv(num(s[k]), s.per === 'acre' ? ACRE_HA : 1 / ACRE_HA);
          } }),
          three(box(c, s, 'N', 'N (nitrogen)', { unit: 'kg' }), box(c, s, 'P', 'P (phosphate)', { unit: 'kg' }), box(c, s, 'K', 'K (potash)', { unit: 'kg' })),
          hint('A common general dose to start from. If you have a soil test card or the dose of your district, put in those numbers.'),
          more(c, 'soil', 'Result of the soil test', two(soil('soilN', 'N in the soil'), soil('soilP', 'P in the soil'), soil('soilK', 'K in the soil')), hint('Low adds a quarter to the dose, high takes a quarter off. Choose medium if the dose already comes from your soil test.')),
          more(c, 'split', 'When to give the nitrogen', three(...[0, 1, 2].map((i) => box(c, s, `s${i + 1}`, crop().when[i] || ['At sowing', 'Second time', 'Third time'][i], { unit: '%' }))), hint('Phosphate and potash all go in at the start.')),
        ),
        panel(
          'Which bags?',
          choose(c, s, 'src', 'Phosphate from', [{ value: 'dap', label: 'DAP' }, { value: 'ssp', label: 'SSP' }, { value: 'npk', label: 'NPK' }]),
          s.src === 'npk' && pick(c, s, 'grade', 'Numbers on the bag', [...Object.keys(GRADES).map((x) => ({ value: x, label: x })), { value: 'own', label: 'Other numbers' }], { then: () => (s.npk = GRADES[s.grade] ?? '') }),
          s.src === 'npk' && s.grade === 'own' && three(box(c, s, 'g1', 'N', { unit: '%' }), box(c, s, 'g2', 'P', { unit: '%' }), box(c, s, 'g3', 'K', { unit: '%' })),
          more(c, 'price', 'Price of a bag', two(box(c, s, 'urea', 'Urea, 45 kg', { unit: '₹' }), box(c, s, 'dap', 'DAP, 50 kg', { unit: '₹' }), box(c, s, 'ssp', 'SSP, 50 kg', { unit: '₹' }), box(c, s, 'mop', 'MOP, 50 kg', { unit: '₹' }), box(c, s, 'npk', 'NPK, 50 kg', { unit: '₹' })), hint('Start values from 2026. The price is printed on the bag, so correct it here.')),
        ),
      ],
      result: () => {
        const x = work();
        const used = ORDER.filter((k) => x.b[k] > 0);
        return [
          panel(
            'Bags you need',
            hint(landBoth(s, x.ha, t)),
            statGrid([
              ...used.map((k) => ({ label: label(k, t), value: bags(x.b[k], k, t), hint: t('# kg', kilo(x.b[k])) })),
              ...(x.cost ? [{ label: 'Cost in whole bags', value: rs(x.cost), big: true, hint: x.blank ? 'One price is missing.' : undefined }] : []),
            ]),
            s.src !== 'ssp' && x.b.ssp > 0 && notice('DAP brings nitrogen too. More of it would give too much nitrogen here, so SSP gives the rest of the phosphate.', 'info'),
            x.sulphur > 0 && hint(t('The SSP also brings about # kg of sulphur, which helps oilseeds, pulses and onion.', kilo(x.sulphur))),
          ),
          panel(
            'When to give what',
            h('div', { class: 'gh-words' }, grid([t('Time'), t('Give')], times(x, t).map((r) => [r.when, r.parts.join(', ')]))),
            x.ahead && hint('DAP or NPK already gives more nitrogen at the start than the share you set, so the later urea is a little less.'),
            Math.abs(x.total - 100) > 0.5 && hint(t('Your shares add up to #%. They were scaled to 100%.', f(x.total))),
          ),
          panel(
            'Check of the dose',
            grid([t('Food'), t('Wanted'), t('In the bags')], [[t('Nitrogen (N)'), t('# kg', f(x.want.n, 1)), t('# kg', f(x.got.n, 1))], [t('Phosphate (P₂O₅)'), t('# kg', f(x.want.p, 1)), t('# kg', f(x.got.p, 1))], [t('Potash (K₂O)'), t('# kg', f(x.want.k, 1)), t('# kg', f(x.got.k, 1))]]),
          ),
          panel(
            'The same dose with other bags',
            grid([t('Bags'), t('Cost')], x.others.map((o) => [`${o.src === s.src ? '✓ ' : ''}${ORDER.filter((k) => o.b[k] > 0).map((k) => `${label(k, t)} ${bags(o.b[k], k, t)}`).join(', ')}`, o.blank ? t('price missing') : rs(o.cost)])),
          ),
          notice('Too much urea makes plants fall over and brings pests. Ask your Krishi Vigyan Kendra or agriculture office for the dose of your district, and test the soil every two to three years.', 'warn'),
          hint('Also useful: ', toolLink('seed-rate-calculator', 'Seed rate', true), ', ', toolLink('land-area-converter-india', 'Land area converter', true)),
        ];
      },
      sheet: (T) => {
        const x = work();
        const used = ORDER.filter((k) => x.b[k] > 0);
        return {
          title: T('Fertiliser list'),
          sub: [`${T(crop().name)}, ${landText(s, T)}`, `${T(s.per === 'acre' ? 'Dose for 1 acre' : 'Dose for 1 hectare')}: ${(['n', 'p', 'k'] as const).map((k) => `${k.toUpperCase()} ${f(x.d[k] * each(s), 0)}`).join(', ')} ${T('kg')}`],
          parts: [
            { head: T('Bags you need'), rows: used.map((k) => [label(k, T), bags(x.b[k], k, T), T('# kg', kilo(x.b[k]))]) },
            { head: T('When to give what'), rows: times(x, T).flatMap((r) => r.parts.map((p, i) => [i ? '' : r.when, p])).map((r, i, all) => (r[0] ? r : [all.slice(0, i).reverse().find((q) => q[0])![0], r[1]])) },
          ],
          total: x.cost && !x.blank ? [T('Cost in whole bags'), rs(x.cost)] : undefined,
          notes: [T('General dose. A soil test and the local agriculture office give the right one for your field.')],
        };
      },
    };
  },
});
