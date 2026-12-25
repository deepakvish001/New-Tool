import { calcTool } from '../../lib/factories';
import { fmt } from '../../lib/ui';
import type { ToolMount } from '../types';
import { NOTE, gauge, need, round, stackEls, type Band } from './_health-core';

const GLU = 18.016;
const CHOL = 38.67;
const TRIG = 88.57;

const BP = [
  { label: 'Normal', sys: 'Below 120', dia: 'Below 80', tip: 'Keep up healthy habits and check at least once a year.' },
  { label: 'Elevated', sys: '120–129', dia: 'Below 80', tip: 'Less salt, more movement and regular checks help.' },
  { label: 'High, stage 1', sys: '130–139', dia: '80–89', tip: 'Talk to a doctor about your overall heart risk.' },
  { label: 'High, stage 2', sys: '140 or higher', dia: '90 or higher', tip: 'See a doctor; treatment is usually advised.' },
  { label: 'Severe', sys: 'Higher than 180', dia: 'Higher than 120', tip: 'Rest for a minute and measure again. If it stays this high, contact a doctor straight away.' },
];

const tools: Record<string, ToolMount> = {
  'blood-pressure-chart': calcTool({
    fields: [
      { key: 's1', label: 'Systolic, upper number', type: 'number', default: 124, min: 50, max: 280 },
      { key: 'd1', label: 'Diastolic, lower number', type: 'number', default: 78, min: 30, max: 180 },
      { key: 's2', label: 'Second reading, upper (optional)', type: 'number', min: 50, max: 280, hint: 'Two readings a minute apart are averaged.' },
      { key: 'd2', label: 'Second reading, lower (optional)', type: 'number', min: 30, max: 180 },
    ],
    compute: (v) => {
      let s = need(v.s1, 'systolic pressure', 50, 280, 'mmHg'), d = need(v.d1, 'diastolic pressure', 30, 180, 'mmHg');
      const h2 = Number.isFinite(v.s2), g2 = Number.isFinite(v.d2);
      if (h2 !== g2) throw new Error('Enter both numbers of the second reading, or leave both empty.');
      if (h2) {
        s = Math.round((s + need(v.s2, 'second systolic pressure', 50, 280, 'mmHg')) / 2);
        d = Math.round((d + need(v.d2, 'second diastolic pressure', 30, 180, 'mmHg')) / 2);
      }
      if (s <= d) throw new Error('The upper number must be higher than the lower number. Did you swap them?');
      const i = s > 180 || d > 120 ? 4 : s >= 140 || d >= 90 ? 3 : s >= 130 || d >= 80 ? 2 : s >= 120 ? 1 : 0;
      const low = i === 0 && (s < 90 || d < 60);
      const sb: Band[] = [{ label: 'Under 120', to: 120, tone: 'success' }, { label: '120–129', to: 130, tone: 'info' }, { label: '130–139', to: 140, tone: 'warning' }, { label: '140–180', to: 181, tone: 'danger' }, { label: 'Over 180', to: 210, tone: 'danger' }];
      const db: Band[] = [{ label: 'Under 80', to: 80, tone: 'success' }, { label: '80–89', to: 90, tone: 'warning' }, { label: '90–120', to: 121, tone: 'danger' }, { label: 'Over 120', to: 140, tone: 'danger' }];
      return {
        results: [
          { label: `${s}/${d} mmHg${h2 ? ' (average)' : ''}`, value: low ? 'Low' : BP[i].label, big: true, hint: low ? 'Below 90/60. Often harmless, but see a doctor if you feel dizzy or faint.' : BP[i].tip },
          { label: 'Pulse pressure', value: `${s - d} mmHg`, hint: 'Upper minus lower' },
          { label: 'Mean arterial pressure', value: `${fmt(d + (s - d) / 3, 0)} mmHg`, hint: 'Lower + ⅓ of the difference' },
        ],
        element: stackEls(gauge(s, 80, sb, 'Systolic'), gauge(d, 50, db, 'Diastolic')),
        table: { title: 'Blood pressure categories (mmHg)', headers: ['Category', 'Upper (systolic)', 'And / or', 'Lower (diastolic)'], rows: BP.map((b, n) => [b.label, b.sys, n < 2 ? 'and' : 'or', b.dia]), csvName: 'blood-pressure-chart.csv' },
        note: `${i === 4 ? 'If you also have chest pain, breathlessness, weakness, vision changes or trouble speaking, call emergency services now (112 or 108 in India, 911 in the US). ' : ''}Adult categories from the American Heart Association and American College of Cardiology; the higher category counts when the two numbers disagree. Many other guidelines diagnose hypertension from 140/90. One reading is not a diagnosis. ${NOTE}`,
      };
    },
  }),

  'blood-sugar-converter': calcTool({
    fields: [
      { key: 'unit', label: 'My value is in', type: 'segmented', options: [{ value: 'mg', label: 'mg/dL' }, { value: 'mmol', label: 'mmol/L' }], default: 'mg' },
      { key: 'mg', label: 'Blood sugar (mg/dL)', type: 'number', default: 100, min: 10, max: 1500, showIf: (v) => v.unit !== 'mmol' },
      { key: 'mmol', label: 'Blood sugar (mmol/L)', type: 'number', default: 5.5, min: 0.5, max: 85, step: 0.1, showIf: (v) => v.unit === 'mmol' },
      { key: 'when', label: 'When was it measured?', type: 'select', options: [{ value: 'fast', label: 'Fasting (8 hours without food)' }, { value: 'two', label: '2 hours after a glucose drink (OGTT)' }, { value: 'random', label: 'Random, any time of day' }], default: 'fast' },
    ],
    compute: (v) => {
      const mg = v.unit === 'mmol' ? need(v.mmol, 'blood sugar', 0.5, 85, 'mmol/L') * GLU : need(v.mg, 'blood sugar', 10, 1500, 'mg/dL');
      const mmol = mg / GLU, r = Math.round(mg);
      const sets: Record<string, Band[]> = {
        fast: [{ label: 'Low <70', to: 70, tone: 'danger' }, { label: 'Normal 70–99', to: 100, tone: 'success' }, { label: 'Prediabetes range 100–125', to: 126, tone: 'warning' }, { label: 'Diabetes range 126+', to: 220, tone: 'danger' }],
        two: [{ label: 'Low <70', to: 70, tone: 'danger' }, { label: 'Normal under 140', to: 140, tone: 'success' }, { label: 'Prediabetes range 140–199', to: 200, tone: 'warning' }, { label: 'Diabetes range 200+', to: 300, tone: 'danger' }],
        random: [{ label: 'Low <70', to: 70, tone: 'danger' }, { label: 'Below the diabetes threshold', to: 200, tone: 'info' }, { label: '200+ with symptoms suggests diabetes', to: 300, tone: 'danger' }],
      };
      const b = sets[v.when] ?? sets.fast;
      const label = (b.find((x) => r < x.to) ?? b[b.length - 1]).label;
      const main = v.unit === 'mmol' ? `${fmt(mg, 0)} mg/dL` : `${fmt(mmol, 1)} mmol/L`;
      return {
        results: [
          { label: v.unit === 'mmol' ? `${fmt(v.mmol, 1)} mmol/L is` : `${fmt(v.mg, 0)} mg/dL is`, value: main, big: true, hint: label },
        ],
        element: gauge(r, 40, b, 'Blood sugar in mg/dL'),
        table: { title: 'Conversion table', headers: ['mg/dL', 'mmol/L'], rows: [54, 70, 80, 90, 100, 110, 126, 140, 160, 180, 200, 250, 300, 400].map((x) => [x, round(x / GLU, 1)]), csvName: 'blood-sugar-conversion.csv' },
        note: `${r < 54 ? 'Under 54 mg/dL (3.0 mmol/L) is a serious low: take fast sugar now and get help. ' : r >= 300 ? 'A reading this high needs prompt medical advice. ' : ''}mg/dL ÷ 18 = mmol/L (exactly 18.016, from the weight of glucose). Ranges: American Diabetes Association; a diagnosis needs a lab test, usually repeated. People with diabetes and pregnant women have different targets. ${NOTE}`,
      };
    },
  }),

  'cholesterol-converter': calcTool({
    fields: [
      { key: 'unit', label: 'My report uses', type: 'segmented', options: [{ value: 'mg', label: 'mg/dL' }, { value: 'mmol', label: 'mmol/L' }], default: 'mg' },
      { key: 'sex', label: 'Sex', type: 'segmented', options: [{ value: 'male', label: 'Male' }, { value: 'female', label: 'Female' }], default: 'male' },
      ...(['tc|Total cholesterol|190|4.9', 'hdl|HDL cholesterol|50|1.3', 'ldl|LDL cholesterol (optional)||', 'tg|Triglycerides (optional)|130|1.5'] as const).flatMap((s) => {
        const [key, label, a, b] = s.split('|');
        return [
          { key: key + 'Mg', label: `${label}, mg/dL`, type: 'number' as const, default: a ? Number(a) : undefined, min: 5, max: 3000, showIf: (v: any) => v.unit !== 'mmol' },
          { key: key + 'Mmol', label: `${label}, mmol/L`, type: 'number' as const, default: b ? Number(b) : undefined, min: 0.1, max: 40, step: 0.01, showIf: (v: any) => v.unit === 'mmol' },
        ];
      }),
    ],
    compute: (v) => {
      const mm = v.unit === 'mmol';
      /** Value in mg/dL, or null when the field is empty. */
      const read = (key: string, label: string, f: number, max: number): number | null => {
        const x = v[key + (mm ? 'Mmol' : 'Mg')];
        if (!Number.isFinite(x)) return null;
        return mm ? need(x, label, 0.1, round(max / f, 1), 'mmol/L') * f : need(x, label, 5, max, 'mg/dL');
      };
      const tc = read('tc', 'total cholesterol', CHOL, 1000), hdl = read('hdl', 'HDL', CHOL, 200), tg = read('tg', 'triglycerides', TRIG, 3000);
      let ldl = read('ldl', 'LDL', CHOL, 800), calc = false;
      if (tc === null && hdl === null && tg === null && ldl === null) throw new Error('Enter at least one value from your report.');
      if (tc !== null && hdl !== null && hdl >= tc) throw new Error('HDL must be lower than total cholesterol. Please check the values.');
      if (tc !== null && ldl !== null && ldl >= tc) throw new Error('LDL must be lower than total cholesterol. Please check the values.');
      const noLdl = ldl === null && tc !== null && hdl !== null && tg !== null && tg >= 400;
      if (ldl === null && tc !== null && hdl !== null && tg !== null && tg < 400) {
        const x = tc - hdl - tg / 5;
        if (x > 0) { ldl = x; calc = true; }
      }
      const nonHdl = tc !== null && hdl !== null ? tc - hdl : null;
      const cat = (x: number, steps: [number, string][]) => steps.find((s) => Math.round(x) < s[0])?.[1] ?? '';
      const I = Infinity;
      const out: [string, number, number, string][] = [];
      if (tc !== null) out.push(['Total cholesterol', tc, CHOL, cat(tc, [[200, 'Desirable'], [240, 'Borderline high'], [I, 'High']])]);
      if (ldl !== null) out.push([calc ? 'LDL (calculated)' : 'LDL', ldl, CHOL, cat(ldl, [[100, 'Optimal'], [130, 'Near optimal'], [160, 'Borderline high'], [190, 'High'], [I, 'Very high']])]);
      if (hdl !== null) out.push(['HDL', hdl, CHOL, cat(hdl, [[v.sex === 'female' ? 50 : 40, 'Low (a risk factor)'], [60, 'Acceptable'], [I, 'Protective']])]);
      if (nonHdl !== null) out.push(['Non-HDL', nonHdl, CHOL, cat(nonHdl, [[130, 'Desirable'], [160, 'Above desirable'], [190, 'Borderline high'], [220, 'High'], [I, 'Very high']])]);
      if (tg !== null) out.push(['Triglycerides', tg, TRIG, cat(tg, [[150, 'Normal'], [200, 'Borderline high'], [500, 'High'], [I, 'Very high']])]);
      const show = (x: number, f: number) => (mm ? `${fmt(x, 0)} mg/dL` : `${fmt(x / f, 2)} mmol/L`);
      return {
        results: [
          ...out.map(([label, x, f, hint], i) => ({ label, value: show(x, f), hint, big: i === 0 })),
          ...(tc !== null && hdl !== null ? [{ label: 'Total / HDL ratio', value: fmt(tc / hdl, 1), hint: 'Lower is better; under 5 is a common goal' }] : []),
        ],
        table: { title: 'Both units', headers: ['Test', 'mg/dL', 'mmol/L', 'General category'], rows: out.map(([n, x, f, c]) => [n, Math.round(x), round(x / f, 2), c]), csvName: 'cholesterol.csv' },
        note: `mg/dL ÷ 38.67 = mmol/L for cholesterol and ÷ 88.57 for triglycerides. ${calc ? 'LDL uses the Friedewald formula (total − HDL − triglycerides ÷ 5), valid under 400 mg/dL triglycerides. ' : noLdl ? 'LDL is not calculated because triglycerides are 400 mg/dL (4.5 mmol/L) or more; ask for a direct LDL test. ' : ''}Categories: US NCEP ATP III. With diabetes, heart disease or other risks, LDL goals are much lower, so let your doctor judge the report. ${NOTE}`,
      };
    },
  }),

  'hba1c-calculator': calcTool({
    fields: [
      { key: 'from', label: 'Convert from', type: 'select', options: [{ value: 'a1c', label: 'HbA1c in % (NGSP)' }, { value: 'ifcc', label: 'HbA1c in mmol/mol (IFCC)' }, { value: 'mg', label: 'Average glucose in mg/dL' }, { value: 'mmol', label: 'Average glucose in mmol/L' }], default: 'a1c' },
      { key: 'a1c', label: 'HbA1c (%)', type: 'number', default: 5.8, min: 3, max: 20, step: 0.1, showIf: (v) => v.from === 'a1c' },
      { key: 'ifcc', label: 'HbA1c (mmol/mol)', type: 'number', default: 40, min: 9, max: 195, showIf: (v) => v.from === 'ifcc' },
      { key: 'mg', label: 'Average glucose (mg/dL)', type: 'number', default: 120, min: 40, max: 527, showIf: (v) => v.from === 'mg' },
      { key: 'mmol', label: 'Average glucose (mmol/L)', type: 'number', default: 6.7, min: 2.2, max: 29.2, step: 0.1, showIf: (v) => v.from === 'mmol' },
    ],
    compute: (v) => {
      const a =
        v.from === 'ifcc' ? 0.09148 * need(v.ifcc, 'HbA1c', 10, 195, 'mmol/mol') + 2.152
        : v.from === 'mg' ? (need(v.mg, 'average glucose', 40, 527, 'mg/dL') + 46.7) / 28.7
        : v.from === 'mmol' ? (need(v.mmol, 'average glucose', 2.2, 29.2, 'mmol/L') * GLU + 46.7) / 28.7
        : need(v.a1c, 'HbA1c', 3, 20, '%');
      const eag = (x: number) => 28.7 * x - 46.7;
      const ifcc = (x: number) => (x - 2.152) / 0.09148;
      const r = round(a, 1);
      const b: Band[] = [{ label: 'Normal, under 5.7%', to: 5.7, tone: 'success' }, { label: 'Prediabetes range 5.7–6.4%', to: 6.5, tone: 'warning' }, { label: 'Diabetes range 6.5%+', to: 12, tone: 'danger' }];
      const label = (b.find((x) => r < x.to) ?? b[2]).label;
      const fromGlucose = v.from === 'mg' || v.from === 'mmol';
      return {
        results: [
          fromGlucose
            ? { label: 'Matching HbA1c', value: `${fmt(r, 1)}%`, big: true, hint: label }
            : { label: 'Estimated average glucose (eAG)', value: `${fmt(eag(a), 0)} mg/dL`, big: true, hint: `${fmt(eag(a) / GLU, 1)} mmol/L` },
          { label: 'HbA1c, NGSP', value: `${fmt(r, 1)}%`, hint: label },
          { label: 'HbA1c, IFCC', value: `${fmt(ifcc(a), 0)} mmol/mol` },
          { label: 'Average glucose', value: `${fmt(eag(a) / GLU, 1)} mmol/L`, hint: `${fmt(eag(a), 0)} mg/dL` },
        ],
        element: gauge(r, 4, b, 'HbA1c'),
        table: { title: 'HbA1c to average glucose', headers: ['HbA1c %', 'mmol/mol', 'mg/dL', 'mmol/L'], rows: [5, 5.5, 6, 6.5, 7, 7.5, 8, 9, 10, 11, 12].map((x) => [x, Math.round(ifcc(x)), Math.round(eag(x)), round(eag(x) / GLU, 1)]), csvName: 'hba1c-eag.csv' },
        note: `eAG (mg/dL) = 28.7 × HbA1c − 46.7, from the ADAG study (Nathan et al., 2008). HbA1c reflects roughly the last 2 to 3 months. Anaemia, recent blood loss or transfusion, pregnancy, kidney disease and haemoglobin variants such as thalassaemia can make it misleading. Ranges: American Diabetes Association. ${NOTE}`,
      };
    },
  }),
};
export default tools;
