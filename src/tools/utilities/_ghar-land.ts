/** Land area for the farm calculators, with the bigha of each state (same sizes as the land area converter). */
import { h } from '../../lib/ui';
import { box, f, need, num, pick, two, type Ctx, type St, type T } from './_ghar-kit';

const SQFT_HA = 107639.104167;
/** Square feet in one unit. */
const FIXED: Record<string, number> = { acre: 43560, ha: SQFT_HA, gunta: 1089, kanal: 5445, cent: 435.6, sqm: 10.7639104167, gaj: 9 };
const NAMES: Record<string, string> = { acre: 'Acre', bigha: 'Bigha', ha: 'Hectare', katha: 'Katha', biswa: 'Biswa', gunta: 'Gunta', kanal: 'Kanal', cent: 'Cent or decimal', sqm: 'Square metre', gaj: 'Gaj (square yard)' };
const SHORT: Record<string, string> = { acre: '# acre', bigha: '# bigha', ha: '# hectare', katha: '# katha', biswa: '# biswa', gunta: '# gunta', kanal: '# kanal', cent: '# cent', sqm: '# sq m', gaj: '# gaj' };
const STATES: [string, string, number][] = [
  ['up', 'Uttar Pradesh (pucca)', 27225], ['bihar', 'Bihar', 27225], ['jh', 'Jharkhand', 27225], ['wb', 'West Bengal', 14400], ['as', 'Assam', 14400], ['rjp', 'Rajasthan (pucca)', 27225], ['rjk', 'Rajasthan (kachcha)', 17424],
  ['gj', 'Gujarat', 17424], ['mp', 'Madhya Pradesh', 12000], ['pb', 'Punjab and Haryana', 9072], ['hp', 'Himachal Pradesh', 8712], ['uk', 'Uttarakhand', 6804], ['own', 'Own size', 0],
];
export const LAND = { land: '1', in: 'acre', state: 'up', bigha: '27225' };
export const LAND_ONE_OF = { in: Object.keys(NAMES), state: STATES.map((x) => x[0]) };
const local = (u: string) => u === 'bigha' || u === 'katha' || u === 'biswa';
function sqft(s: St): number {
  if (!local(s.in)) return FIXED[s.in];
  const b = need(s.bigha, 'Enter the size of 1 bigha in square feet.');
  return s.in === 'bigha' ? b : s.in === 'katha' && s.state === 'as' ? b / 5 : b / 20;
}
export const hectares = (s: St): number => (need(s.land, 'Enter the size of the land.') * sqft(s)) / SQFT_HA;
export const landText = (s: St, t: T) => t(SHORT[s.in], f(num(s.land), 3));
/** "5 bigha = 3.125 acre = 1.265 hectare" */
export const landBoth = (s: St, ha: number, t: T) => [landText(s, t), s.in !== 'acre' && t('# acre', f((ha * SQFT_HA) / 43560, 3)), s.in !== 'ha' && t('# hectare', f(ha, 3))].filter(Boolean).join(' = ');
export const ACRE_HA = 43560 / SQFT_HA;

export function landFields(c: Ctx): HTMLElement {
  const { s } = c;
  return h(
    'div',
    { class: 'tk-col' },
    two(box(c, s, 'land', 'Land'), pick(c, s, 'in', 'Unit', Object.entries(NAMES).map(([value, label]) => ({ value, label })))),
    local(s.in) &&
      two(
        pick(c, s, 'state', 'State', STATES.map(([value, label]) => ({ value, label })), { wide: true, then: () => {
          const b = STATES.find((x) => x[0] === s.state)![2];
          if (b) s.bigha = String(b);
        } }),
        box(c, s, 'bigha', '1 bigha is', { unit: 'sq ft', wide: true, hint: 'Differs even between districts. Ask the patwari or look in your land record.' }),
      ),
  );
}
