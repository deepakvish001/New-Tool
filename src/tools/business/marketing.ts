/** Advertising metrics: ROAS, conversion rate, CTR, CPM, CPC (solve for whichever value is missing). */
import { calcTool, type CalcResult } from '../../lib/factories';
import { fmt, pct } from '../../lib/ui';
import { currencyField, cur, isNum, dataTable } from '../utilities/_kit';

const bad = (msg: string): CalcResult => ({ error: msg });
const blankHint = 'Leave the value you want to find empty.';

// ---------------------------------------------------------------------------
const roas = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'spend', label: 'Ad spend', type: 'number', default: 2500, min: 0 },
    { key: 'rev', label: 'Revenue from ads', type: 'number', default: 9800, min: 0 },
    { key: 'margin', label: 'Gross margin (%, optional)', type: 'number', default: 40, min: 0, max: 100 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.spend > 0)) return bad('Enter your ad spend.');
    if (!isNum(v.rev) || v.rev < 0) return bad('Enter the revenue attributed to the ads.');
    const r = v.rev / v.spend;
    const m = isNum(v.margin) && v.margin > 0 ? v.margin / 100 : NaN;
    const beRoas = isNum(m) ? 1 / m : NaN;
    const profit = isNum(m) ? v.rev * m - v.spend : NaN;
    return {
      results: [
        { label: 'ROAS', value: `${fmt(r, 2)}x`, big: true, hint: `${pct(r * 100, 0)} · ${cur(r, c)} back per ${cur(1, c, 0)} spent` },
        ...(isNum(beRoas)
          ? [
              { label: 'Break-even ROAS', value: `${fmt(beRoas, 2)}x`, hint: r >= beRoas ? 'you are above break-even' : 'below break-even: ads lose money' },
              { label: 'Profit after ad spend', value: cur(profit, c) },
              { label: 'Return on ad spend (profit)', value: pct((profit / v.spend) * 100, 1) },
            ]
          : []),
        { label: 'Cost of sale (ACoS)', value: v.rev ? pct((v.spend / v.rev) * 100, 2) : '—' },
      ],
      note: 'ROAS = revenue from ads ÷ ad spend. Break-even ROAS = 1 ÷ gross margin.',
    };
  },
});

// ---------------------------------------------------------------------------
const conversion = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'visitors', label: 'Visitors (or sessions, clicks)', type: 'number', default: 18000, min: 0 },
    { key: 'conv', label: 'Conversions (sales, sign-ups)', type: 'number', default: 486, min: 0 },
    { key: 'aov', label: 'Average order value (optional)', type: 'number', default: 72, min: 0 },
    { key: 'target', label: 'Target conversion rate (%, optional)', type: 'number', default: 3.5, min: 0, max: 100 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (!(v.visitors > 0)) return bad('Enter the number of visitors.');
    if (!isNum(v.conv) || v.conv < 0) return bad('Enter the number of conversions.');
    const cr = v.conv / v.visitors;
    const aov = isNum(v.aov) && v.aov > 0 ? v.aov : NaN;
    const out: CalcResult = {
      results: [
        { label: 'Conversion rate', value: pct(cr * 100, 2), big: true, hint: cr ? `1 in ${fmt(1 / cr, 1)} visitors` : undefined },
        ...(isNum(aov) ? [{ label: 'Revenue', value: cur(v.conv * aov, c) }, { label: 'Revenue per visitor', value: cur(cr * aov, c, 3) }] : []),
      ],
    };
    if (isNum(v.target) && v.target > 0) {
      const need = (v.visitors * v.target) / 100;
      out.results!.push({ label: `Conversions at ${fmt(v.target, 2)}%`, value: fmt(need, 0), hint: `${need >= v.conv ? '+' : ''}${fmt(need - v.conv, 0)} vs now${isNum(aov) ? ` · ${cur((need - v.conv) * aov, c)}` : ''}` });
    }
    out.element = dataTable(
      ['Conversion rate', 'Conversions', ...(isNum(aov) ? ['Revenue'] : [])],
      [0.5, 1, 2, 3, 4, 5, 7.5, 10].map((p) => [`${p}%`, fmt((v.visitors * p) / 100, 0), ...(isNum(aov) ? [cur(((v.visitors * p) / 100) * aov, c)] : [])]),
      { title: `What-if for ${fmt(v.visitors)} visitors` },
    );
    out.note = 'Conversion rate = conversions ÷ visitors × 100.';
    return out;
  },
});

// ---------------------------------------------------------------------------
function solve3(values: (number | undefined)[]): number {
  return values.filter((x) => !isNum(x)).length;
}
const ctr = calcTool({
  fields: [
    { key: 'imp', label: 'Impressions', type: 'number', default: 125000, min: 0 },
    { key: 'clicks', label: 'Clicks', type: 'number', default: 2350, min: 0 },
    { key: 'ctr', label: 'CTR (%)', type: 'number', min: 0, max: 100, hint: blankHint },
  ],
  compute: ({ imp, clicks, ctr: rate }) => {
    if (solve3([imp, clicks, rate]) !== 1) return bad('Fill in exactly two of the three values. ' + blankHint);
    if (!isNum(rate)) {
      if (!(imp > 0)) return bad('Impressions must be greater than zero.');
      const r = (clicks / imp) * 100;
      return { results: [{ label: 'Click-through rate', value: pct(r, 3), big: true, hint: `${fmt(clicks)} clicks from ${fmt(imp)} impressions` }, { label: 'Impressions per click', value: clicks ? fmt(imp / clicks, 1) : '—' }], note: 'CTR = clicks ÷ impressions × 100.' };
    }
    if (!isNum(clicks)) return { results: [{ label: 'Expected clicks', value: fmt((imp * rate) / 100, 0), big: true }], note: 'Clicks = impressions × CTR ÷ 100.' };
    if (!(rate > 0)) return bad('CTR must be greater than zero.');
    return { results: [{ label: 'Impressions needed', value: fmt((clicks / rate) * 100, 0), big: true }], note: 'Impressions = clicks ÷ CTR × 100.' };
  },
});

// ---------------------------------------------------------------------------
const cpm = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'cost', label: 'Campaign cost', type: 'number', default: 1500, min: 0 },
    { key: 'imp', label: 'Impressions', type: 'number', default: 250000, min: 0 },
    { key: 'cpm', label: 'CPM (cost per 1,000 impressions)', type: 'number', min: 0, hint: blankHint },
  ],
  compute: (v) => {
    const c = v.currency;
    if (solve3([v.cost, v.imp, v.cpm]) !== 1) return bad('Fill in exactly two of the three values. ' + blankHint);
    if (!isNum(v.cpm)) {
      if (!(v.imp > 0)) return bad('Impressions must be greater than zero.');
      return { results: [{ label: 'CPM', value: cur((v.cost / v.imp) * 1000, c), big: true }, { label: 'Cost per impression', value: cur(v.cost / v.imp, c, 5) }], note: 'CPM = cost ÷ impressions × 1,000.' };
    }
    if (!isNum(v.cost)) return { results: [{ label: 'Campaign cost', value: cur((v.imp * v.cpm) / 1000, c), big: true }], note: 'Cost = impressions × CPM ÷ 1,000.' };
    if (!(v.cpm > 0)) return bad('CPM must be greater than zero.');
    return { results: [{ label: 'Impressions you can buy', value: fmt((v.cost / v.cpm) * 1000, 0), big: true }], note: 'Impressions = cost ÷ CPM × 1,000.' };
  },
});

// ---------------------------------------------------------------------------
const cpc = calcTool({
  fields: [
    currencyField('USD'),
    { key: 'cost', label: 'Ad spend', type: 'number', default: 1200, min: 0 },
    { key: 'clicks', label: 'Clicks', type: 'number', default: 1650, min: 0 },
    { key: 'cpc', label: 'CPC (cost per click)', type: 'number', min: 0, hint: blankHint },
    { key: 'imp', label: 'Impressions (optional, for CTR & CPM)', type: 'number', min: 0 },
    { key: 'conv', label: 'Conversions (optional, for cost per acquisition)', type: 'number', min: 0 },
  ],
  compute: (v) => {
    const c = v.currency;
    if (solve3([v.cost, v.clicks, v.cpc]) !== 1) return bad('Fill in exactly two of cost, clicks and CPC. ' + blankHint);
    let cost = v.cost;
    let clicks = v.clicks;
    let rate = v.cpc;
    let main: CalcResult['results'];
    if (!isNum(rate)) {
      if (!(clicks > 0)) return bad('Clicks must be greater than zero.');
      rate = cost / clicks;
      main = [{ label: 'Cost per click', value: cur(rate, c, 3), big: true }];
    } else if (!isNum(cost)) {
      cost = clicks * rate;
      main = [{ label: 'Ad spend', value: cur(cost, c), big: true }];
    } else {
      if (!(rate > 0)) return bad('CPC must be greater than zero.');
      clicks = cost / rate;
      main = [{ label: 'Clicks you can buy', value: fmt(clicks, 0), big: true }];
    }
    const extra: CalcResult['results'] = [];
    if (isNum(v.imp) && v.imp > 0) extra.push({ label: 'CTR', value: pct((clicks / v.imp) * 100, 2) }, { label: 'CPM', value: cur((cost / v.imp) * 1000, c) });
    if (isNum(v.conv) && v.conv > 0) extra.push({ label: 'Cost per acquisition', value: cur(cost / v.conv, c) }, { label: 'Click-to-conversion rate', value: pct((v.conv / clicks) * 100, 2) });
    return { results: [...main!, ...extra], note: 'CPC = ad spend ÷ clicks.' };
  },
});

export default {
  'roas-calculator': roas,
  'conversion-rate': conversion,
  'ctr-calculator': ctr,
  'cpm-calculator': cpm,
  'cpc-calculator': cpc,
};
