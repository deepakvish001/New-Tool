/** Plaster: cement and sand for walls and ceilings, with openings taken off, and putty and paint if wanted. */
import { h, panel, statGrid, notice, setChildren } from '../../lib/ui';
import { box, cards, CFT, choose, conv, f, FT, ghar, grid, hint, len, metres, more, need, num, opt, pick, rs, showLen, svg, swapLen, three, tick, toolLink, two, UNITS, up, type Ctx, type LenUnit, type St, type T } from './_ghar-kit';

const THICK = ['6', '12', '15', '20'];
const KINDS = ['room', 'wall', 'ceil', 'area'] as const;
const place = (): St => ({ kind: 'room', L: '12', L_in: '', W: '10', W_in: '', H: '10', H_in: '', n: '1', top: true, A: '500' });
const hole = (w = '3', hh = '7', n = '1'): St => ({ OW: w, OW_in: '', OH: hh, OH_in: '', n });
const start = (): St => ({
  unit: 'ft', places: [place()], holes: [hole(), hole('4', '4', '2')], sides: '1', th: '12', thOwn: '', th2: '15', thTop: '6', mix: '6', mixTop: '4', rule: 'full',
  dry: '1.33', waste: '20', density: '1600', cement: '400', sand: '60', labour: '', putty: false, puttyCover: '15', puttyPrice: '900', paintCover: '140', paintPrice: '250',
});
/** Loose cement, kg per cubic metre. */
const CEMENT = 1440;
const SQFT = FT * FT;

export default ghar({
  slug: 'plaster-calculator',
  file: 'plaster',
  start,
  rule: { oneOf: { unit: ['ft', 'm'], kind: KINDS, sides: ['1', '2'], th: [...THICK, 'own'], th2: THICK, thTop: THICK, mix: ['3', '4', '5', '6'], mixTop: ['3', '4', '5', '6'], rule: ['full', 'is'] }, rows: { places: place, holes: hole }, empty: ['holes'] },
  hi: () => import('../../i18n/hi/tools/plaster-calculator'),
  view: (c: Ctx) => {
    const { s, t } = c;
    const unit = s.unit as LenUnit;
    const both = s.sides === '2';
    const hasTop = (s.places as St[]).some((p) => p.kind === 'ceil' || (p.kind === 'room' && p.top));
    const hasWall = (s.places as St[]).some((p) => p.kind !== 'ceil');
    const area = (m2: number, w: T) => (unit === 'm' ? w('# sq m', f(m2, 1)) : w('# sq ft', f(m2 / SQFT, 0)));
    const work = () => {
      let wall = 0;
      let top = 0;
      const list: { name: string; size: string; m2: number }[] = [];
      for (const p of s.places as St[]) {
        const n = need(p.n, 'Enter how many there are, at least 1.');
        if (p.kind === 'area') {
          const a = need(p.A, 'Enter the area.') * (unit === 'm' ? 1 : SQFT) * n;
          wall += a;
          list.push({ name: 'Wall area', size: '', m2: a });
          continue;
        }
        const L = metres(p, 'L', unit, 'Enter the length.');
        const W = p.kind === 'wall' ? 0 : metres(p, 'W', unit, 'Enter the width.');
        const H = p.kind === 'ceil' ? 0 : metres(p, 'H', unit, 'Enter the height.');
        const a = (p.kind === 'room' ? 2 * (L + W) * H : p.kind === 'wall' ? L * H : 0) * n;
        const b = p.kind === 'ceil' || (p.kind === 'room' && p.top) ? L * W * n : 0;
        wall += a;
        top += b;
        const dims = [L, W, H].filter(Boolean).map((x) => showLen(x, unit, t)).join(' × ');
        if (a) list.push({ name: p.kind === 'room' ? 'Room walls' : 'Wall', size: dims, m2: a });
        if (b) list.push({ name: 'Ceiling', size: dims, m2: b });
      }
      // Openings: first face and second face are counted apart, as the measuring code treats them differently.
      let off1 = 0;
      let off2 = 0;
      let open = 0;
      let big = false;
      if (hasWall)
        for (const o of s.holes as St[]) {
          const n = opt(o.n, 'Enter how many openings of this size there are.');
          if (!n) continue;
          const one = metres(o, 'OW', unit, 'Enter the width of the door or window.') * metres(o, 'OH', unit, 'Enter the height of the door or window.');
          open += one * n;
          if (s.rule === 'is') {
            if (one > 0.5) off1 += one * n;
            if (one > 3) off2 += one * n;
            if (one > 3) big = true;
          } else {
            off1 += one * n;
            off2 += one * n;
          }
        }
      if (hasWall && off1 >= wall) throw new Error('The doors and windows are larger than the walls. Check the sizes.');
      const th = s.th === 'own' ? need(s.thOwn, 'Enter the thickness in mm.') : Number(s.th);
      const faces = [
        { name: both ? 'Walls, first side' : 'Walls', m2: hasWall ? wall - off1 : 0, th, mix: Number(s.mix) },
        { name: 'Walls, other side', m2: hasWall && both ? wall - off2 : 0, th: Number(s.th2), mix: Number(s.mix) },
        { name: 'Ceiling', m2: top, th: Number(s.thTop), mix: Number(s.mixTop) },
      ].filter((x) => x.m2 > 0);
      const dry = need(s.dry, 'Enter the dry volume factor, for example 1.33.');
      if (dry < 1 || dry > 2) throw new Error('The dry volume factor is usually between 1.2 and 1.4.');
      const waste = opt(s.waste, 'Enter the extra in percent, or leave it empty.');
      if (waste > 200) throw new Error('The extra is too large. Enter for example 20.');
      const rows = faces.map((x) => {
        const wet = (x.m2 * x.th) / 1000;
        const full = wet * (1 + waste / 100) * dry;
        return { ...x, wet, full, cement: (full / (1 + x.mix)) * CEMENT, sand: (full * x.mix) / (1 + x.mix) };
      });
      const add = (k: 'm2' | 'wet' | 'full' | 'cement' | 'sand') => rows.reduce((a, x) => a + x[k], 0);
      const bags = add('cement') / 50;
      const sand = add('sand') * CFT;
      const m2 = add('m2');
      const inside = m2 - (rows.find((x) => x.name === 'Walls, other side')?.m2 ?? 0);
      const cost = {
        cement: up(bags) * opt(s.cement, 'Enter the price of cement, or leave it empty.'),
        sand: sand * opt(s.sand, 'Enter the price of sand, or leave it empty.'),
        labour: (m2 / SQFT) * opt(s.labour, 'Enter the labour rate, or leave it empty.'),
        putty: 0,
        paint: 0,
      };
      let putty = 0;
      let paint = 0;
      if (s.putty) {
        putty = inside / SQFT / need(s.puttyCover, 'Enter how much area 1 kg of putty covers.');
        paint = inside / SQFT / need(s.paintCover, 'Enter how much area 1 litre of paint covers.');
        cost.putty = up(putty / 40) * opt(s.puttyPrice, 'Enter the price of putty, or leave it empty.');
        cost.paint = up(paint) * opt(s.paintPrice, 'Enter the price of paint, or leave it empty.');
      }
      const money = Object.values(cost).reduce((a, b) => a + b, 0);
      return { list, rows, wall, top, open, off1, off2, big, wet: add('wet'), full: add('full'), bags, sand, tonnes: add('sand') * need(s.density, 'Enter the weight of 1 cubic metre of sand.') / 1000, m2, inside, putty, paint, cost, money, waste, dry };
    };

    const pic = h('div');
    /** The first wall with its doors and windows, to scale. */
    const drawWall = () => {
      const p = (s.places as St[]).find((x) => x.kind === 'room' || x.kind === 'wall');
      if (!p) return setChildren(pic);
      const L = metres(p, 'L', unit, '-');
      const H = metres(p, 'H', unit, '-');
      const k = Math.min(300 / L, 150 / H);
      const [w, hh] = [L * k, H * k];
      const x0 = 34;
      const y0 = 8;
      const kids: SVGElement[] = [svg('rect', { x: x0, y: y0, width: w, height: hh, rx: 2, style: 'fill:var(--tint);stroke:var(--ink)', 'stroke-width': 2 })];
      let x = x0 + 10;
      for (const o of s.holes as St[]) {
        const ow = metres(o, 'OW', unit, '-') * k;
        const oh = metres(o, 'OH', unit, '-') * k;
        for (let i = 0; i < Math.min(6, num(o.n) || 0); i++) {
          if (x + ow > x0 + w - 4 || oh > hh) break;
          const door = oh > hh * 0.55;
          kids.push(svg('rect', { x, y: door ? y0 + hh - oh : y0 + Math.max(4, hh * 0.3 - oh * 0.2), width: ow, height: oh, rx: 1, style: 'fill:var(--surface);stroke:var(--ink)', 'stroke-width': 1.5 }));
          x += ow + 12;
        }
      }
      kids.push(svg('text', { x: x0 + w / 2, y: y0 + hh + 18, 'text-anchor': 'middle' }, showLen(L, unit, t)), svg('text', { x: x0 - 9, y: y0 + hh / 2, 'text-anchor': 'middle', transform: `rotate(-90 ${x0 - 9} ${y0 + hh / 2})` }, showLen(H, unit, t)));
      setChildren(pic, svg('svg', { viewBox: `0 0 ${x0 + w + 8} ${y0 + hh + 26}`, class: 'gh-pic', style: `max-width:${Math.round((x0 + w + 8) * 1.25)}px`, role: 'img', 'aria-label': t('Drawing of the first wall') }, ...kids));
    };

    const thOpts = THICK.map((x) => ({ value: x, label: `${x} mm` }));
    const mixOpts = ['3', '4', '5', '6'].map((x) => ({ value: x, label: `1:${x}` }));
    return {
      form: [
        panel(
          'What gets plaster?',
          choose(c, s, 'unit', 'Measured in', UNITS, { then: () => {
            for (const p of s.places as St[]) {
              swapLen(p, ['L', 'W', 'H'], s.unit);
              const a = num(p.A);
              if (Number.isFinite(a)) p.A = conv(a, s.unit === 'm' ? SQFT : 1 / SQFT);
            }
            for (const o of s.holes) swapLen(o, ['OW', 'OH'], s.unit);
          } }),
          cards(c, s.places, {
            add: 'Add a room, wall or ceiling',
            blank: () => {
              const p = place();
              if (unit === 'm') swapLen(p, ['L', 'W', 'H'], 'm');
              return p;
            },
            head: (p) => pick(c, p, 'kind', '', [{ value: 'room', label: 'Room, all four walls' }, { value: 'wall', label: 'One wall' }, { value: 'ceil', label: 'Only a ceiling' }, { value: 'area', label: 'I know the wall area' }], { aria: 'What gets plaster?' }),
            body: (p) => [
              p.kind === 'area'
                ? two(box(c, p, 'A', 'Area', { unit: unit === 'm' ? 'sq m' : 'sq ft' }), box(c, p, 'n', 'How many'))
                : two(len(c, p, 'L', 'Length', unit), p.kind !== 'wall' && len(c, p, 'W', 'Width', unit), p.kind !== 'ceil' && len(c, p, 'H', 'Height', unit), box(c, p, 'n', 'How many')),
              p.kind === 'room' && tick(c, p, 'top', 'Also the ceiling'),
            ],
          }),
          hasWall && choose(c, s, 'sides', 'Plaster on the walls', [{ value: '1', label: 'One side' }, { value: '2', label: 'Both sides' }]),
        ),
        hasWall &&
          panel(
            'Doors and windows to take off',
            cards(c, s.holes, {
              add: 'Add a door or window',
              blank: () => {
                const o = hole('4', '4');
                if (unit === 'm') swapLen(o, ['OW', 'OH'], 'm');
                return o;
              },
              min: 0,
              head: (o) => box(c, o, 'n', 'How many of this size'),
              body: (o) => [two(len(c, o, 'OW', 'Width', unit), len(c, o, 'OH', 'Height', unit))],
            }),
          ),
        panel(
          'Thickness and mix',
          two(
            hasWall && pick(c, s, 'th', both ? 'Walls, first side' : 'Thickness on the walls', [...thOpts, { value: 'own', label: 'Other' }]),
            hasWall && s.th === 'own' && box(c, s, 'thOwn', 'Other thickness', { unit: 'mm' }),
            hasWall && both && pick(c, s, 'th2', 'Walls, other side', thOpts),
            hasWall && pick(c, s, 'mix', 'Mix for the walls', mixOpts, { hint: 'Cement to sand' }),
            hasTop && pick(c, s, 'thTop', 'Thickness on the ceiling', thOpts),
            hasTop && pick(c, s, 'mixTop', 'Mix for the ceiling', mixOpts),
          ),
          two(box(c, s, 'cement', 'Price of 1 bag of cement', { unit: '₹' }), box(c, s, 'sand', 'Price of 1 cubic foot of sand', { unit: '₹' })),
          more(
            c, 'more', 'Waste, dry volume and labour',
            two(
              box(c, s, 'waste', 'Extra for joints and waste', { unit: '%', hint: 'Fills the joints and hollows of the wall and what falls down.' }),
              box(c, s, 'dry', 'Dry volume factor', { hint: 'Dry cement and sand shrink when water is added.' }),
              box(c, s, 'density', 'Weight of 1 cubic metre of sand', { unit: 'kg' }),
              box(c, s, 'labour', 'Labour for 1 square foot', { unit: '₹' }),
            ),
            hasWall && choose(c, s, 'rule', 'Taking off doors and windows', [{ value: 'full', label: 'Their full size' }, { value: 'is', label: 'As in IS 1200' }], { hint: 'Full size is right for buying material. The IS 1200 way is how a mason or contractor may measure for the bill: nothing off up to 0.5 sq m, one side off up to 3 sq m, both sides above that.' }),
          ),
          tick(c, s, 'putty', 'Also putty and paint for the inside'),
          s.putty && two(box(c, s, 'puttyCover', '1 kg of putty covers', { unit: 'sq ft', hint: 'Two coats. Read the bag.' }), box(c, s, 'puttyPrice', 'Price of a 40 kg bag of putty', { unit: '₹' }), box(c, s, 'paintCover', '1 litre of paint covers', { unit: 'sq ft', hint: 'Two coats. Read the tin.' }), box(c, s, 'paintPrice', 'Price of 1 litre of paint', { unit: '₹' })),
          hint('Prices are only examples. They differ by place and date.'),
        ),
      ],
      side: drawWall,
      result: () => {
        const x = work();
        return [
          panel(
            'Result',
            statGrid([
              { label: 'Cement', value: t('# bags', f(up(x.bags), 0)), big: true, hint: t('# bags of 50 kg by the sum', f(x.bags, 2)) },
              { label: 'Sand', value: t('# cubic feet', f(x.sand, 1)), hint: `${t('# brass', f(x.sand / 100, 2))} = ${t('# tonne', f(x.tonnes, 2))}` },
              { label: 'Area to plaster', value: area(x.m2, t), hint: unit === 'm' ? t('# sq ft', f(x.m2 / SQFT, 0)) : t('# sq m', f(x.m2, 1)) },
              ...(s.putty ? [{ label: 'Putty', value: t('# kg', f(x.putty, 1)), hint: t('# bags of 40 kg', up(x.putty / 40)) }, { label: 'Paint', value: t('# litre', f(x.paint, 1)), hint: t('for # of inside walls and ceiling', area(x.inside, t)) }] : []),
              ...(x.money ? [{ label: 'Cost', value: rs(x.money), hint: `${rs(x.money / (x.m2 / SQFT))} ${t('for 1 sq ft')}` }] : []),
            ]),
            pic,
            grid([t('Where'), t('Area'), t('Cement'), t('Sand')], x.rows.map((r) => [`${t(r.name)}, ${t('# mm', r.th)}`, area(r.m2, t), t('# bags', f(r.cement / 50, 2)), t('# cft', f(r.sand * CFT, 1))])),
          ),
          panel(
            'How it adds up',
            grid(
              [t('Step'), t('Value')],
              [
                ...(x.wall ? [[t('Walls before doors and windows, one side'), area(x.wall, t)]] : []),
                ...(x.open ? [[t('Doors and windows'), area(x.open, t)]] : []),
                ...(x.off1 || x.off2 ? [[t('Taken off'), area(x.off1 + (both ? x.off2 : 0), t)]] : []),
                [t('Wet mortar: area × thickness'), t('# m³', f(x.wet, 3))],
                [t('With #% extra', f(x.waste)), t('# m³', f(x.wet * (1 + x.waste / 100), 3))],
                [t('Dry volume: × #', f(x.dry, 3)), t('# m³', f(x.full, 3))],
              ],
            ),
            hint('Cement = dry volume ÷ (1 + sand parts) × 1440 kg, in bags of 50 kg. Sand is the rest of the dry volume. 1 brass = 100 cubic feet.'),
            s.rule === 'is' && notice('With plaster on one side only, openings above 0.5 sq m are taken off here. The code lets some of them stay when the edge of the opening is as wide on the plastered side, so agree on it with the contractor.', 'info'),
            x.big && notice('For openings above 3 sq m, add the edges (jambs) that also get plaster as a wall of their own.', 'info'),
          ),
          hint('For brickwork and concrete: ', toolLink('brick-calculator', 'Brick Calculator'), ', ', toolLink('concrete-calculator', 'Concrete Calculator')),
        ];
      },
      sheet: (T) => {
        const x = work();
        return {
          title: T('Plaster material'),
          sub: [`${T('Area to plaster')}: ${area(x.m2, T)}`],
          parts: [
            { head: T('Work'), rows: x.rows.map((r) => [T(r.name), area(r.m2, T), T('# mm', r.th), `1:${r.mix}`]) },
            {
              head: T('To buy'),
              rows: [
                [T('Cement'), T('# bags', f(up(x.bags), 0)), x.cost.cement ? rs(x.cost.cement) : ''],
                [T('Sand'), T('# cft', f(x.sand, 0)), x.cost.sand ? rs(x.cost.sand) : ''],
                ...(s.putty ? [[T('Putty'), T('# bags of 40 kg', up(x.putty / 40)), x.cost.putty ? rs(x.cost.putty) : ''], [T('Paint'), T('# litre', up(x.paint)), x.cost.paint ? rs(x.cost.paint) : '']] : []),
                ...(x.cost.labour ? [[T('Labour'), '', rs(x.cost.labour)]] : []),
              ],
            },
          ],
          total: x.money ? [T('Cost'), rs(x.money)] : undefined,
          notes: [T('#% extra for joints and waste is included.', f(x.waste)), `${T('Sand')}: ${T('# brass', f(x.sand / 100, 2))} = ${T('# tonne', f(x.tonnes, 2))}`],
        };
      },
    };
  },
});
