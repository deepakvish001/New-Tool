/** Sums of the salary slip, and the table with several employees. No drawing here, so it can be checked on its own. */
export interface Rates {
  pfAuto: boolean;
  pfRate: number;
  pfCap: number;
  /** basic: basic pay. half: basic pay, but at least half of the pay of the month. */
  pfBase: string;
  esiAuto: boolean;
  esiRate: number;
  esiCap: number;
  esiEmp: number;
}
export interface Person {
  name: string;
  code?: string;
  post?: string;
  joined?: string;
  uan?: string;
  esino?: string;
  pan?: string;
  acct?: string;
  /** Days of unpaid absence. */
  lop: number;
  basic: number;
  hra: number;
  conv: number;
  special: number;
  ot: number;
  bonus: number;
  /** Typed amounts; NaN means "work it out" when the automatic sum is on. */
  pf: number;
  esi: number;
  pt: number;
  tds: number;
  adv: number;
  other: number;
  more: { name: string; amt: number }[];
  less: { name: string; amt: number }[];
}
export interface Line {
  key: string;
  name?: string;
  /** Pay for a full month; equal to amt when nothing is cut. */
  full: number;
  amt: number;
}
export interface Slip {
  days: number;
  paid: number;
  lop: number;
  earn: Line[];
  cut: Line[];
  gross: number;
  fullGross: number;
  deductions: number;
  net: number;
  erPf: number;
  erEsi: number;
  /** PF or ESI was asked for but does not apply. */
  notes: string[];
}
const n0 = (v: unknown) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : 0);
const p2 = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100;
/** ESI is rounded up to the next rupee. */
const up = (v: number) => Math.ceil(Math.round(v * 1e4) / 1e4 - 1e-9);

export const daysIn = (month: string): number => {
  const m = /^(\d{4})-(\d{2})$/.exec(month ?? '');
  return m ? new Date(+m[1], +m[2], 0).getDate() : NaN;
};
export const nextMonth = (month: string): string => {
  const m = /^(\d{4})-(\d{2})$/.exec(month ?? '');
  if (!m) return month;
  const d = new Date(+m[1], +m[2], 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

export function work(p: Person, days: number, r: Rates): Slip {
  const who = p.name.trim() || 'This employee';
  if (!Number.isFinite(days) || days < 1 || days > 31) throw new Error('Choose the month. The days of the month should be between 1 and 31.');
  const lop = n0(p.lop);
  if (lop < 0 || lop > days) throw new Error(`${who}: the days without pay should be between 0 and ${days}.`);
  const money: [string, number][] = [['basic', p.basic], ['hra', p.hra], ['conv', p.conv], ['special', p.special], ['ot', p.ot], ['bonus', p.bonus], ['pt', p.pt], ['tds', p.tds], ['adv', p.adv], ['other', p.other], ['pf', p.pf], ['esi', p.esi], ...p.more.map((x): [string, number] => ['more', x.amt]), ...p.less.map((x): [string, number] => ['less', x.amt])];
  for (const [, v] of money) if (n0(v) < 0 || n0(v) >= 1e9) throw new Error(`${who}: an amount is negative or too large.`);
  const share = (days - lop) / days;
  // Monthly pay is cut for unpaid days and rounded to a rupee. Overtime and bonus are what was typed.
  const monthly = (key: string, v: number, name?: string): Line => ({ key, name, full: p2(n0(v)), amt: lop ? Math.round(n0(v) * share + 1e-9) : p2(n0(v)) });
  const once = (key: string, v: number): Line => ({ key, full: p2(n0(v)), amt: p2(n0(v)) });
  const earn = [monthly('basic', p.basic), monthly('hra', p.hra), monthly('conv', p.conv), monthly('special', p.special), ...p.more.filter((x) => n0(x.amt) || x.name.trim()).map((x) => monthly('more', x.amt, x.name.trim())), once('ot', p.ot), once('bonus', p.bonus)].filter((x) => x.key === 'basic' || x.full);
  const sum = (l: Line[], k: 'amt' | 'full' = 'amt') => p2(l.reduce((t, x) => t + x[k], 0));
  const gross = sum(earn);
  const amt = (k: string) => earn.find((x) => x.key === k)?.amt ?? 0;
  const notes: string[] = [];

  let pf = n0(p.pf);
  let erPf = 0;
  if (r.pfAuto) {
    const base = Math.min(r.pfBase === 'half' ? Math.max(amt('basic'), gross / 2) : amt('basic'), r.pfCap > 0 ? r.pfCap : Infinity);
    const auto = Math.round((base * n0(r.pfRate)) / 100 + 1e-9);
    if (!Number.isFinite(p.pf)) pf = auto;
    erPf = pf;
  }
  let esi = n0(p.esi);
  let erEsi = 0;
  if (r.esiAuto) {
    // The limit looks at the pay of a full month without overtime and bonus; the contribution is on what was earned.
    const regular = p2(sum(earn, 'full') - amt('ot') - amt('bonus'));
    const inside = !(r.esiCap > 0) || regular <= r.esiCap;
    const base = gross - amt('bonus');
    if (!Number.isFinite(p.esi)) esi = inside ? up((base * n0(r.esiRate)) / 100) : 0;
    if (!inside && !esi) notes.push('esi');
    erEsi = esi ? up((base * n0(r.esiEmp)) / 100) : 0;
  }
  const cut = [once('pf', pf), once('esi', esi), once('pt', p.pt), once('tds', p.tds), once('adv', p.adv), once('other', p.other), ...p.less.filter((x) => n0(x.amt)).map((x) => ({ ...once('less', x.amt), name: x.name.trim() }))].filter((x) => x.amt);
  const deductions = sum(cut);
  const net = p2(gross - deductions);
  if (net < 0) throw new Error(`${who}: the deductions are more than the pay.`);
  return { days, paid: p2(days - lop), lop, earn, cut, gross, fullGross: sum(earn, 'full'), deductions, net, erPf, erEsi, notes };
}

// ---------------------------------------------------------------------------
// Several employees from a table
// ---------------------------------------------------------------------------
type Num = 'lop' | 'basic' | 'hra' | 'conv' | 'special' | 'ot' | 'bonus' | 'pf' | 'esi' | 'pt' | 'tds' | 'adv' | 'other';
type Str = 'name' | 'code' | 'post' | 'joined' | 'uan' | 'esino' | 'pan' | 'acct';
const NAMES: Record<Num | Str, string[]> = {
  name: ['name', 'employee', 'employee name', 'staff name', 'नाम', 'कर्मचारी', 'कर्मचारी का नाम'], code: ['code', 'employee code', 'employee no', 'employee id', 'emp code', 'emp id', 'emp no', 'id', 'कोड', 'कर्मचारी संख्या'],
  post: ['post', 'designation', 'role', 'job', 'पद'], joined: ['joined', 'joining date', 'date of joining', 'doj', 'नियुक्ति तारीख'], uan: ['uan', 'uan no', 'uan number'], esino: ['esi no', 'esic no', 'ip number', 'esi number'], pan: ['pan', 'pan no'], acct: ['account', 'account no', 'bank account', 'account number', 'खाता', 'खाता संख्या'],
  lop: ['lop', 'days absent', 'absent', 'absent days', 'days without pay', 'unpaid days', 'lwp', 'loss of pay', 'अनुपस्थित', 'बिना वेतन के दिन'], basic: ['basic', 'basic pay', 'basic salary', 'salary', 'pay', 'मूल वेतन', 'वेतन'], hra: ['hra', 'house rent', 'house rent allowance', 'मकान किराया भत्ता'],
  conv: ['conveyance', 'conveyance allowance', 'transport', 'travel', 'यात्रा भत्ता'], special: ['special', 'special allowance', 'allowance', 'विशेष भत्ता'], ot: ['overtime', 'ot', 'ओवरटाइम'], bonus: ['bonus', 'incentive', 'बोनस'],
  pf: ['pf', 'epf', 'provident fund'], esi: ['esi', 'esic'], pt: ['professional tax', 'pt', 'prof tax', 'व्यवसाय कर'], tds: ['tds', 'income tax'], adv: ['advance', 'salary advance', 'अग्रिम'], other: ['other', 'other deduction', 'other deductions', 'अन्य कटौती'],
};
const NUMS: Num[] = ['lop', 'basic', 'hra', 'conv', 'special', 'ot', 'bonus', 'pf', 'esi', 'pt', 'tds', 'adv', 'other'];
export const HEADER = ['Name', 'Code', 'Post', 'Basic', 'HRA', 'Conveyance', 'Special', 'Overtime', 'Bonus', 'Days absent', 'Professional tax', 'TDS', 'Advance'];
const key = (s: string) => s.toLowerCase().replace(/\(.*?\)|[₹.:_*]/g, ' ').replace(/\s+/g, ' ').trim();
export function numberIn(s: unknown): number {
  const t = String(s ?? '').replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966)).replace(/[₹,\s]|^rs\.?/gi, '').replace(/\/-$/, '');
  return t === '' || t === '-' ? NaN : /^-?\d*\.?\d+$/.test(t) || /^\d+\.$/.test(t) ? Number(t) : NaN;
}
export const nobody = (): Person => ({ name: '', lop: 0, basic: NaN, hra: NaN, conv: NaN, special: NaN, ot: NaN, bonus: NaN, pf: NaN, esi: NaN, pt: NaN, tds: NaN, adv: NaN, other: NaN, more: [], less: [] });
/** Rows of a table. Titles above the line with the column names are skipped. */
export function people(rows: string[][]): { list: Person[]; unused: string[]; problems: string[] } {
  const full = rows.map((r) => r.map((c) => String(c ?? '').trim()));
  const all = full.filter((r) => r.some(Boolean));
  if (!all.length) return { list: [], unused: [], problems: [] };
  const columns = (r: string[]) => {
    const m: (Num | Str | null)[] = r.map((c) => (Object.keys(NAMES) as (Num | Str)[]).find((k) => NAMES[k].includes(key(c))) ?? null);
    // Two columns for the same thing, such as "Salary" and "Basic": the plainer name counts, the other is reported as not used.
    return m.map((k, i) => {
      const same = k ? m.flatMap((x, j) => (x === k ? [j] : [])) : [];
      return same.length > 1 && i !== same.sort((a, b) => NAMES[k!].indexOf(key(r[a])) - NAMES[k!].indexOf(key(r[b])) || a - b)[0] ? null : k;
    });
  };
  const at = Math.max(0, all.slice(0, 10).findIndex((r) => ((m) => m.includes('name') && m.includes('basic'))(columns(r))));
  const head = all[at];
  const map = columns(head);
  if (!map.includes('name') || !map.includes('basic')) throw new Error('The first line needs column names, at least "Name" and "Basic".');
  if (all.length < at + 2) throw new Error('Add at least one employee under the column names.');
  if (all.length > at + 501) throw new Error('Up to 500 employees can be done at a time.');
  const problems: string[] = [];
  const list = all.slice(at + 1).flatMap((r): Person[] => {
    const p = nobody();
    const line = `Line ${full.indexOf(r) + 1}`;
    map.forEach((k, c) => {
      if (!k) return;
      const cell = r[c] ?? '';
      if ((NUMS as string[]).includes(k)) {
        const v = numberIn(cell);
        if (cell && cell !== '-' && !Number.isFinite(v)) problems.push(`${line}: "${cell}" is not a number.`);
        else if (k === 'basic' && !Number.isFinite(v)) problems.push(`${line}: the basic pay is missing.`);
        p[k as Num] = Number.isFinite(v) ? v : k === 'lop' ? 0 : NaN;
      } else p[k as Str] = cell;
    });
    // The sum at the end of a list is not a person.
    if (!p.name || /^(grand |sub ?)?total$|^(कुल|योग|कुल योग)$/i.test(p.name)) {
      const about = `${line}: `;
      while (problems[problems.length - 1]?.startsWith(about)) problems.pop();
      problems.push(p.name ? `${line} is a total, so it gets no slip.` : `${line} has no name, so it gets no slip.`);
      return [];
    }
    return [p];
  });
  if (!list.length) throw new Error('Add at least one employee under the column names.');
  return { list, unused: head.filter((c, i) => c && !map[i]), problems };
}
