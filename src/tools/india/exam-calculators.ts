/** Exam age eligibility and negative-marking score calculators. */
import { calcTool, tools } from '../../lib/factories';
import { fmt } from '../../lib/ui';

interface D { y: number; m: number; d: number }
const parse = (s: string): D | null => {
  const r = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || '');
  return r ? { y: +r[1], m: +r[2], d: +r[3] } : null;
};
const dim = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const num = (a: D) => a.y * 10000 + a.m * 100 + a.d;
const show = (a: D) => new Date(Date.UTC(a.y, a.m - 1, a.d)).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const addDays = (a: D, n: number): D => {
  const t = new Date(Date.UTC(a.y, a.m - 1, a.d + n));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
};
const many = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'}`;
const minusYears = (a: D, n: number): D => ({ y: a.y - n, m: a.m, d: Math.min(a.d, dim(a.y - n, a.m)) });

function ageOn(dob: D, on: D) {
  let y = on.y - dob.y;
  let m = on.m - dob.m;
  let d = on.d - dob.d;
  if (d < 0) {
    m--;
    const pm = on.m === 1 ? 12 : on.m - 1;
    const len = dim(on.m === 1 ? on.y - 1 : on.y, pm);
    // Born on a day the previous month does not have (e.g. the 31st): count from its last day.
    d = on.d + Math.max(0, len - dob.d);
  }
  if (m < 0) {
    y--;
    m += 12;
  }
  return { y, m, d };
}

const RELAX: Record<string, [string, number]> = {
  ur: ['General / EWS', 0],
  obc: ['OBC (non-creamy layer)', 3],
  sc: ['SC / ST', 5],
  pwd: ['PwBD (general)', 10],
  pwdobc: ['PwBD + OBC', 13],
  pwdsc: ['PwBD + SC / ST', 15],
};

const thisYear = new Date().getFullYear();

const age = calcTool({
  formTitle: 'Your details and the exam rule',
  fields: [
    { key: 'dob', label: 'Date of birth', type: 'date', default: `${thisYear - 25}-06-15` },
    { key: 'cut', label: 'Age is counted on (cut-off date)', type: 'date', default: `${thisYear + 1}-08-01` },
    { key: 'min', label: 'Minimum age (years)', type: 'number', min: 0, max: 80, step: 1, default: 18, width: 'sm' },
    { key: 'max', label: 'Maximum age (years)', type: 'number', min: 0, max: 100, step: 1, default: 32, width: 'sm', hint: 'Limit for the general category' },
    {
      key: 'cat', label: 'Category', type: 'select', default: 'ur',
      options: [...Object.entries(RELAX).map(([value, [l, y]]) => ({ value, label: y ? `${l}: +${y} years` : `${l}: no relaxation` })), { value: 'custom', label: 'Set my own relaxation' }],
    },
    { key: 'relax', label: 'Category relaxation (years)', type: 'number', min: 0, max: 40, step: 1, default: 5, width: 'sm', showIf: (v) => v.cat === 'custom' },
    { key: 'extra', label: 'Other relaxation (years)', type: 'number', min: 0, max: 40, step: 1, default: 0, width: 'sm', hint: 'Ex-servicemen, departmental candidates, state rules' },
    {
      key: 'rule', label: 'Maximum age rule', type: 'select', default: 'before',
      options: [{ value: 'before', label: 'Must not have turned the maximum age (SSC, UPSC and IBPS dates)' }, { value: 'on', label: 'Turning the maximum age on the cut-off date is allowed' }, { value: 'full', label: 'Allowed until the next birthday (any age “32 years and some months”)' }],
    },
  ],
  compute: (v) => {
    const dob = parse(v.dob);
    const cut = parse(v.cut);
    if (!dob) return { error: 'Enter your date of birth.' };
    if (!cut) return { error: 'Enter the cut-off date from the notification.' };
    if (num(dob) > num(cut)) return { error: 'The date of birth is after the cut-off date.' };
    if (!Number.isFinite(v.min) || !Number.isFinite(v.max)) return { error: 'Enter the minimum and maximum age.' };
    const relax = (v.cat === 'custom' ? (Number.isFinite(v.relax) ? v.relax : 0) : RELAX[v.cat][1]) + (Number.isFinite(v.extra) ? v.extra : 0);
    const min = Math.round(v.min);
    const base = Math.round(v.max);
    const max = base + Math.round(relax);
    if (min < 0 || relax < 0) return { error: 'Ages and relaxation cannot be negative.' };
    if (min > base) return { error: 'The minimum age is higher than the maximum age.' };
    const latest = minusYears(cut, min);
    const earliestFor = (m: number) => (v.rule === 'on' ? minusYears(cut, m) : v.rule === 'full' ? addDays(minusYears(cut, m + 1), 1) : addDays(minusYears(cut, m), 1));
    const earliest = earliestFor(max);
    const a = ageOn(dob, cut);
    const young = num(dob) > num(latest);
    const old = num(dob) < num(earliest);
    const status = young ? 'Not eligible: too young' : old ? 'Not eligible: over the limit' : 'Eligible by age';
    const rows = [...Object.entries(RELAX).map(([, [l, y]]) => {
      const m = base + y + (Number.isFinite(v.extra) ? Math.round(v.extra) : 0);
      const e = earliestFor(m);
      return [l, `${m} years`, show(e), show(latest), num(dob) >= num(e) && !young ? 'Yes' : 'No'];
    })];
    return {
      results: [
        { label: `Age on ${show(cut)}`, value: `${many(a.y, 'year')} ${many(a.m, 'month')} ${many(a.d, 'day')}`, big: true },
        { label: 'Result', value: status },
        { label: 'Your maximum age', value: `${max} years`, hint: relax ? `${base} + ${relax} relaxation` : 'No relaxation applied' },
        { label: 'Born on or after', value: show(earliest) },
        { label: 'Born on or before', value: show(latest) },
      ],
      table: { headers: ['Category', 'Maximum age', 'Born on or after', 'Born on or before', 'You qualify'], rows, title: 'Limits for every category', csvName: 'exam-age-limits.csv' },
      note: 'The relaxation years are the usual central government values. Posts, states and exams differ, and relaxation may apply only to reserved vacancies, so compare the birth dates with the ones printed in your notification.',
    };
  },
});

interface Scheme { l: string; q: number; m: number; n: number; b: string }
/** n = marks deducted for one wrong answer; b = where the scheme comes from. */
const UPSC = 'the long-standing UPSC pattern, not confirmed against a 2026 notice';
const EXAMS: Record<string, Scheme> = {
  ssc: { l: 'SSC CGL / CHSL Tier 1', q: 100, m: 2, n: 0.5, b: 'SSC 2026 exam guides, not confirmed against the notice' },
  upsc: { l: 'UPSC Prelims GS Paper 1', q: 100, m: 2, n: 2 / 3, b: UPSC },
  csat: { l: 'UPSC Prelims CSAT', q: 80, m: 2.5, n: 2.5 / 3, b: UPSC },
  neet: { l: 'NEET UG', q: 180, m: 4, n: 1, b: 'the NEET (UG) 2026 bulletin, confirmed' },
  jee: { l: 'JEE Main Paper 1', q: 75, m: 4, n: 1, b: 'the JEE (Main) 2027 bulletin, confirmed' },
  ibps: { l: 'IBPS Clerk / SBI PO Prelims', q: 100, m: 1, n: 0.25, b: 'the IBPS Clerk 2026 notification, confirmed; SBI PO is from guides. IBPS PO 2026 gives sections different marks per question, so use a custom scheme for each section' },
  rrb: { l: 'RRB NTPC CBT 1', q: 100, m: 1, n: 1 / 3, b: 'the RRB NTPC (CEN 07/2026) notification, confirmed' },
  cuet: { l: 'CUET UG (one subject)', q: 50, m: 5, n: 1, b: 'the CUET (UG) 2026 bulletin, confirmed' },
  ndam: { l: 'NDA Mathematics', q: 120, m: 2.5, n: 2.5 / 3, b: UPSC },
  ndag: { l: 'NDA General Ability', q: 150, m: 4, n: 4 / 3, b: UPSC },
  net: { l: 'UGC NET (both papers)', q: 150, m: 2, n: 0, b: 'the UGC NET December 2026 bulletin, confirmed' },
  ctet: { l: 'CTET (one paper)', q: 150, m: 1, n: 0, b: 'the CTET September 2026 bulletin, confirmed' },
};
const isCustom = (v: Record<string, any>) => v.exam === 'custom';

const marks = calcTool({
  fields: [
    { key: 'exam', label: 'Marking scheme', type: 'select', default: 'ssc', width: 'full', options: [...Object.entries(EXAMS).map(([value, e]) => ({ value, label: `${e.l} (+${fmt(e.m)}, ${e.n ? '−' + fmt(e.n) : 'no negative'})` })), { value: 'custom', label: 'Custom scheme' }] },
    { key: 'q', label: 'Total questions', type: 'number', min: 1, step: 1, default: 100, width: 'sm', showIf: isCustom },
    { key: 'm', label: 'Marks per correct', type: 'number', min: 0, default: 1, width: 'sm', showIf: isCustom },
    {
      key: 'neg', label: 'Negative marking', type: 'select', default: '0.25', showIf: isCustom,
      options: [{ value: '0', label: 'None' }, { value: '0.25', label: '1/4 of the marks' }, { value: '0.3333', label: '1/3 of the marks' }, { value: '0.5', label: '1/2 of the marks' }, { value: '1', label: 'Full marks' }, { value: 'fixed', label: 'Fixed marks' }],
    },
    { key: 'fixed', label: 'Marks cut per wrong answer', type: 'number', min: 0, default: 0.25, width: 'sm', showIf: (v) => isCustom(v) && v.neg === 'fixed' },
    { key: 'right', label: 'Correct answers', type: 'number', min: 0, step: 1, default: 68, width: 'sm' },
    { key: 'wrong', label: 'Wrong answers', type: 'number', min: 0, step: 1, default: 17, width: 'sm' },
    { key: 'bonus', label: 'Bonus or dropped-question marks', type: 'number', default: 0, width: 'sm' },
    { key: 'target', label: 'Target marks (cut-off)', type: 'number', min: 0, default: 130, width: 'sm' },
  ],
  compute: (v) => {
    const c = isCustom(v);
    const e = EXAMS[v.exam] ?? EXAMS.ssc;
    const q = c ? v.q : e.q;
    const m = c ? v.m : e.m;
    const n = !c ? e.n : v.neg === 'fixed' ? v.fixed : (v.neg === '0.3333' ? 1 / 3 : Number(v.neg)) * v.m;
    if (!Number.isInteger(q) || q < 1) return { error: 'Enter the total number of questions as a whole number.' };
    if (!(m > 0)) return { error: 'Enter the marks for a correct answer.' };
    if (!Number.isFinite(n) || n < 0) return { error: 'Enter the marks cut for a wrong answer, or choose None.' };
    if (![v.right, v.wrong].every((x) => Number.isInteger(x) && x >= 0)) return { error: 'Enter correct and wrong answers as whole numbers.' };
    if (v.right + v.wrong > q) return { error: `Correct and wrong answers add up to ${v.right + v.wrong}, but the paper has only ${q} questions.` };
    const bonus = Number.isFinite(v.bonus) ? v.bonus : 0;
    const score = v.right * m - v.wrong * n + bonus;
    const total = q * m;
    const att = v.right + v.wrong;
    const rows: (string | number)[][] = [];
    for (const a of [100, 90, 80, 70, 60, 50]) {
      const right = Math.round((att * a) / 100);
      const s = right * m - (att - right) * n + bonus;
      rows.push([`${a}%`, right, att - right, fmt(s), `${fmt((s / total) * 100, 1)}%`]);
    }
    const t = v.target;
    let need = '';
    if (Number.isFinite(t) && t > 0) {
      const gap = t - score;
      if (gap <= 1e-9) need = `You are ${fmt(-gap)} marks above the target.`;
      else {
        const more = Math.ceil(gap / m - 1e-9);
        need = more <= q - att ? `You need ${more} more correct answer${more === 1 ? '' : 's'} from the ${q - att} questions left to reach ${fmt(t)}.` : `The target is ${fmt(gap)} marks away, more than the ${q - att} questions left can add without fixing wrong answers.`;
      }
    }
    return {
      results: [
        { label: 'Your score', value: `${fmt(score)} / ${fmt(total)}`, big: true },
        { label: 'Percentage', value: `${fmt((score / total) * 100)}%` },
        { label: 'Accuracy', value: att ? `${fmt((v.right / att) * 100, 1)}%` : 'No attempts', hint: 'Correct out of attempted' },
        { label: 'Attempted', value: `${att} of ${q}`, hint: `${q - att} left blank` },
        { label: 'Marks lost to wrong answers', value: fmt(v.wrong * n) },
        { label: 'Break-even accuracy', value: `${fmt((n / (m + n)) * 100, 1)}%`, hint: 'Below this, guessing costs marks' },
      ],
      note: `Score = ${v.right} × ${fmt(m)} − ${v.wrong} × ${fmt(n, 3)}${bonus ? ` ${bonus < 0 ? '−' : '+'} ${fmt(Math.abs(bonus))}` : ''}. ${need} ${c ? '' : `Scheme from ${e.b}. `}This is a raw score; exams held in several shifts may normalise it.`,
      table: { headers: ['Accuracy', 'Correct', 'Wrong', 'Score', 'Percent'], rows, title: `Your score at other accuracy levels (${att} attempted)`, csvName: 'exam-score-scenarios.csv' },
    };
  },
});

export default tools({ 'exam-age-calculator': age, 'exam-marks-calculator': marks });
