/** Lakdi: cubic feet of sawn timber and round logs, with a helper for door frames. */
import { button, h, panel, setChildren, statGrid } from '../../lib/ui';
import { box, cards, CFT, choose, f, FT, ghar, grid, hint, len, metres, need, num, opt, pick, rs, showLen, svg, swapLen, three, two, up, type Ctx, type LenUnit, type St, type T } from './_ghar-kit';

const piece = (L = '10', w = '4', t = '3', n = '1'): St => ({ kind: 'sawn', L, L_in: '', w, t, gw: '48', n, rate: '' });
const start = (): St => ({ unit: 'ft', sec: 'in', by: 'girth', log: 'hoppus', rows: [piece('7', '4', '2.5', '6'), { ...piece('10', '4', '3', '2'), kind: 'log' }], price: '1500', extra: '', dH: '7', dH_in: '', dW: '3', dW_in: '6', da: '4', db: '2.5', dn: '1', sill: 'no', horn: '0' });
const HOPPUS = 144;

export default ghar({
  slug: 'wood-cft-calculator',
  file: 'timber-cft',
  start,
  rule: { oneOf: { unit: ['ft', 'm'], sec: ['in', 'mm'], kind: ['sawn', 'log'], by: ['girth', 'dia'], log: ['hoppus', 'true'], sill: ['yes', 'no'] }, rows: { rows: piece } },
  hi: () => import('../../i18n/hi/tools/wood-cft-calculator'),
  view: (c: Ctx) => {
    const { s, t } = c;
    const unit = s.unit as LenUnit;
    /** Width, thickness and girth in inches. */
    const inch = (v: number) => (s.sec === 'mm' ? v / 25.4 : v);
    const mark = s.sec === 'mm' ? 'mm' : 'in';
    const work = () => {
      const base = opt(s.price, 'Enter the price of 1 cubic foot, or leave it empty.');
      const items = (s.rows as St[]).map((r) => {
        const L = metres(r, 'L', unit, 'Enter the length of the wood.');
        const ft = L / FT;
        const n = need(r.n, 'Enter how many pieces.');
        const price = opt(r.rate, 'Enter the price of 1 cubic foot, or leave it empty.', base);
        if (r.kind === 'sawn') {
          const w = need(r.w, 'Enter the width of the wood.');
          const th = need(r.t, 'Enter the thickness of the wood.');
          const one = (ft * inch(w) * inch(th)) / 144;
          return { kind: 'sawn', size: `${f(w)} × ${f(th)}`, L, n, one, cft: one * n, hoppus: 0, real: 0, money: one * n * price };
        }
        const v = inch(need(r.gw, s.by === 'dia' ? 'Enter the thickness across the log.' : 'Enter the girth of the log.'));
        const girth = s.by === 'dia' ? v * Math.PI : v;
        const hoppus = ((girth / 4) ** 2 * ft) / HOPPUS;
        const real = (girth ** 2 / (4 * Math.PI) / 144) * ft;
        const one = s.log === 'true' ? real : hoppus;
        return { kind: 'log', size: f(num(r.gw)), L, n, one, cft: one * n, hoppus: hoppus * n, real: real * n, money: one * n * price };
      });
      const cft = items.reduce((a, x) => a + x.cft, 0);
      const extra = opt(s.extra, 'Enter the extra in percent, or leave it empty.');
      return { items, net: cft, extra, cft: cft * (1 + extra / 100), money: items.reduce((a, x) => a + x.money, 0) * (1 + extra / 100), hoppus: items.reduce((a, x) => a + x.hoppus, 0), real: items.reduce((a, x) => a + x.real, 0) };
    };
    type Item = ReturnType<typeof work>['items'][number];
    const name = (x: Item, w: T) => `${x.kind === 'sawn' ? w('Sawn wood') : w('Log')} ${w(mark === 'mm' ? '# mm' : '# in', x.size)}${x.kind === 'log' ? ` ${w(s.by === 'dia' ? 'across' : 'round')}` : ''}, ${showLen(x.L, unit, w)}`;

    const outs: HTMLElement[] = [];
    const frameOut = h('div', { class: 'gh-out' });
    const pic = h('div');
    const frame = () => {
      const H = metres(s, 'dH', unit, 'Enter the height of the door frame.');
      const W = metres(s, 'dW', unit, 'Enter the width of the door frame.');
      const a = need(s.da, 'Enter the size of the frame wood.');
      const b = need(s.db, 'Enter the size of the frame wood.');
      const n = need(s.dn, 'Enter how many door frames.');
      const horn = (inch(opt(s.horn, 'Enter the horn, or leave it empty.')) * FT) / 12;
      const cross = W + 2 * horn;
      const k = s.sill === 'yes' ? 2 : 1;
      return { H, W, a, b, n, horn, cross, k, one: ((2 * H + k * cross) / FT) * inch(a) * inch(b) / 144 };
    };
    const fromMetres = (m: number): St => {
      const o: St = { L: String(Number(m.toFixed(4))), L_in: '' };
      if (unit === 'ft') swapLen(o, ['L'], 'ft');
      return o;
    };
    const drawFrame = () => {
      const x = frame();
      const k = Math.min(150 / x.H, 130 / x.W);
      const [w, hh] = [x.W * k, x.H * k];
      const p = Math.max(5, (inch(Math.min(x.a, x.b)) * FT * k) / 12);
      const x0 = 50;
      const y0 = 26;
      const st = { style: 'fill:var(--tint);stroke:var(--ink)', 'stroke-width': 1.6 };
      const hk = x.horn * k;
      setChildren(pic, svg('svg', { viewBox: `0 0 ${x0 + w + 40} ${y0 + hh + 10}`, class: 'gh-pic', style: `max-width:${Math.round(x0 + w + 40)}px`, role: 'img', 'aria-label': t('Drawing of the door frame') },
        svg('rect', { x: x0, y: y0, width: p, height: hh, ...st }), svg('rect', { x: x0 + w - p, y: y0, width: p, height: hh, ...st }), svg('rect', { x: x0 - hk, y: y0, width: w + 2 * hk, height: p, ...st }), x.k === 2 && svg('rect', { x: x0 - hk, y: y0 + hh - p, width: w + 2 * hk, height: p, ...st }),
        svg('text', { x: x0 + w / 2, y: 16, 'text-anchor': 'middle' }, showLen(x.W, unit, t)), svg('text', { x: x0 - 14 - hk, y: y0 + hh / 2, 'text-anchor': 'middle', transform: `rotate(-90 ${x0 - 14 - hk} ${y0 + hh / 2})` }, showLen(x.H, unit, t))));
      frameOut.textContent = `${t('One frame')}: ${t('# cft', f(x.one, 3))}${x.n > 1 ? `, ${t('# frames', f(x.n))}: ${t('# cft', f(x.one * x.n, 2))}` : ''}`;
    };

    return {
      form: [
        panel(
          'Your wood',
          two(
            choose(c, s, 'unit', 'Length in', [{ value: 'ft', label: 'Feet' }, { value: 'm', label: 'Metres' }], { then: () => {
              for (const r of s.rows) swapLen(r, ['L'], s.unit);
              swapLen(s, ['dH', 'dW'], s.unit);
            } }),
            choose(c, s, 'sec', 'Width and thickness in', [{ value: 'in', label: 'Inches' }, { value: 'mm', label: 'mm' }], { then: () => {
              const k = s.sec === 'mm' ? 25.4 : 1 / 25.4;
              const turn = (o: St, keys: string[]) => keys.forEach((key) => Number.isFinite(num(o[key])) && (o[key] = String(Number((num(o[key]) * k).toFixed(s.sec === 'mm' ? 1 : 3)))));
              for (const r of s.rows) turn(r, ['w', 't', 'gw']);
              turn(s, ['da', 'db', 'horn']);
            } }),
          ),
          cards(c, s.rows, {
            add: 'Add another size',
            blank: () => {
              const r = piece();
              if (unit === 'm') swapLen(r, ['L'], 'm');
              if (s.sec === 'mm') Object.assign(r, { w: '100', t: '75', gw: '1200' });
              return r;
            },
            art: (r) => svg('svg', { viewBox: '0 0 44 44', class: 'gh-art', 'aria-hidden': 'true' }, ...(r.kind === 'sawn'
              ? [svg('path', { d: 'M4 26 24 12h16L20 26zM4 26v8h16l20-14v-8M20 26v8', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.4, 'stroke-linejoin': 'round' })]
              : [svg('ellipse', { cx: 13, cy: 22, rx: 8, ry: 12, fill: 'none', stroke: 'currentColor', 'stroke-width': 2.4 }), svg('ellipse', { cx: 13, cy: 22, rx: 3.5, ry: 6, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8 }), svg('path', { d: 'M13 10h20c5 0 8 5 8 12s-3 12-8 12H13', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.4 })])),
            head: (r) => pick(c, r, 'kind', '', [{ value: 'sawn', label: 'Sawn wood' }, { value: 'log', label: 'Round log' }], { aria: 'Kind of wood' }),
            body: (r, i) => {
              outs[i] = h('div', { class: 'gh-out' });
              return [
                two(len(c, r, 'L', 'Length', unit), box(c, r, 'n', 'Pieces')),
                r.kind === 'sawn' ? three(box(c, r, 'w', 'Width', { unit: mark }), box(c, r, 't', 'Thickness', { unit: mark }), box(c, r, 'rate', 'Own price', { unit: '₹' })) : two(box(c, r, 'gw', s.by === 'dia' ? 'Across the middle' : 'Girth at the middle', { unit: mark }), box(c, r, 'rate', 'Own price', { unit: '₹' })),
                outs[i],
              ];
            },
          }),
          (s.rows as St[]).some((r) => r.kind === 'log') && [
            choose(c, s, 'by', 'Logs are measured', [{ value: 'girth', label: 'Around (girth)' }, { value: 'dia', label: 'Across (diameter)' }], { then: () => {
              for (const r of s.rows as St[]) if (r.kind === 'log' && Number.isFinite(num(r.gw))) r.gw = String(Number((s.by === 'dia' ? num(r.gw) / Math.PI : num(r.gw) * Math.PI).toFixed(2)));
            } }),
            choose(c, s, 'log', 'Rule for logs', [{ value: 'hoppus', label: 'Quarter girth' }, { value: 'true', label: 'True volume' }], { hint: 'Quarter girth (Hoppus) is the usual rule in the timber trade. It counts 78.5% of the true volume.' }),
          ],
          two(box(c, s, 'price', 'Price of 1 cubic foot', { unit: '₹', hint: 'Depends on the kind of wood and your town.' }), box(c, s, 'extra', 'Extra for cutting (optional)', { unit: '%' })),
        ),
      ],
      side() {
        (s.rows as St[]).forEach((r, i) => outs[i] && (outs[i].textContent = ''));
        try {
          work().items.forEach((x, i) => outs[i] && (outs[i].textContent = `${t('# cft', f(x.one, 3))} × ${f(x.n)} = ${t('# cft', f(x.cft, 3))}`));
        } catch {
          /* the result says what is missing */
        }
        frameOut.textContent = '';
        setChildren(pic);
        drawFrame();
      },
      result: () => {
        const x = work();
        const logs = x.items.some((i) => i.kind === 'log');
        return [
          panel(
            'Result',
            statGrid([
              { label: 'Total wood', value: t('# cubic feet', f(x.cft, 2)), big: true, hint: `${t('# cubic metres', f(x.cft / CFT, 4))}${x.extra ? `, ${t('with #% extra', f(x.extra))}` : ''}` },
              ...(x.money ? [{ label: 'Price', value: rs(x.money) }] : []),
              { label: 'Pieces', value: f(x.items.reduce((a, i) => a + i.n, 0), 0) },
              ...(logs ? [{ label: 'Logs by quarter girth', value: t('# cft', f(x.hoppus, 2)) }, { label: 'Logs by true volume', value: t('# cft', f(x.real, 2)) }] : []),
            ]),
            grid([t('Wood'), t('Pieces'), t('Cubic feet'), ...(x.money ? [t('Price')] : [])], x.items.map((i) => [name(i, t), f(i.n), f(i.cft, 3), ...(x.money ? [rs(i.money)] : [])]), [t('Total'), '', f(x.net, 3), ...(x.money ? [rs(x.money / (1 + x.extra / 100))] : [])]),
            hint('Sawn wood: length in feet × width in inches × thickness in inches ÷ 144. Log by quarter girth: (girth in inches ÷ 4) × (girth in inches ÷ 4) × length in feet ÷ 144.'),
          ),
        ];
      },
      sheet: (T) => {
        const x = work();
        return {
          title: T('Wood list'),
          parts: [{ cols: [T('Wood'), T('Pieces'), T('Cubic feet'), ...(x.money ? [T('Price')] : [])], rows: x.items.map((i) => [name(i, T), T('# pieces', f(i.n)), T('# cft', f(i.cft, 2)), ...(x.money ? [rs(i.money)] : [])]), sum: [T('Total'), '', T('# cft', f(x.net, 2)), ...(x.money ? [rs(x.money / (1 + x.extra / 100))] : [])] }],
          total: x.money ? [T('Price'), rs(x.money)] : [T('Total wood'), T('# cft', f(x.cft, 2))],
          notes: [
            ...(x.extra ? [`${T('With #% extra', f(x.extra))}: ${T('# cft', f(x.cft, 2))}`] : []),
            ...(x.items.some((i) => i.kind === 'log') ? [T(s.log === 'true' ? 'Logs are counted by their true volume.' : 'Logs are counted by the quarter girth (Hoppus) rule.')] : []),
          ],
        };
      },
      below: [
        panel(
          'Door frame (chaukhat)',
          h('div', { class: 'tk-grid-2' },
            h('div', { class: 'gh-form' },
              two(len(c, s, 'dH', 'Height, outside', unit), len(c, s, 'dW', 'Width, outside', unit)),
              three(box(c, s, 'da', 'Frame wood', { unit: mark }), box(c, s, 'db', 'by', { unit: mark }), box(c, s, 'dn', 'Frames')),
              two(choose(c, s, 'sill', 'Piece at the bottom', [{ value: 'no', label: 'No' }, { value: 'yes', label: 'Yes' }]), box(c, s, 'horn', 'Horn on each side', { unit: mark, hint: 'The part of the top piece that goes into the wall.' }))),
            h('div', { class: 'tk-col' }, pic, frameOut,
              h('div', { class: 'tk-row' }, button('Add to the wood list', { icon: 'plus', onClick: () => {
                let x;
                try {
                  x = frame();
                } catch (e: any) {
                  frameOut.textContent = t(e.message);
                  return;
                }
                const add = (m: number, n: number) => s.rows.push({ ...piece(), ...fromMetres(m), w: String(s.da), t: String(s.db), n: String(n) });
                if (s.rows.length > 58) return void (frameOut.textContent = t('60 rows are the most that fit here.'));
                add(x.H, 2 * up(x.n));
                add(x.cross, x.k * up(x.n));
                c.rebuild();
              } })),
            ),
          ),
          hint('Two uprights and one piece on top. Shutters (palla) are not counted; add them as sawn wood.'),
        ),
      ],
    };
  },
});
