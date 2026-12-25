/** Interest the way it is said: "2 rupaye saikda". Pure sums, no page. Dates are yyyy-mm-dd. */
export type RateKind = 'saikda' | 'year';
/** Months after which unpaid interest is added to the amount; 0 = simple interest. */
export type Rest = 0 | 1 | 3 | 6 | 12;
export interface Entry {
  date: string;
  kind: 'paid' | 'given';
  amount: number;
}
export interface Loan {
  amount: number;
  rate: number;
  rateKind: RateKind;
  rest: Rest;
  from: string;
  to: string;
  /** '30': whole months, and 30 days to a month. '365': real days, 365 to a year. */
  count: '30' | '365';
  entries: Entry[];
}
export interface Line {
  date: string;
  what: 'start' | 'paid' | 'given' | 'added' | 'end';
  /** Time since the line before. */
  months: number;
  days: number;
  interest: number;
  /** Money paid or given on this date. */
  money: number;
  toInterest: number;
  toAmount: number;
  /** After this line: what earns interest, and interest still to be paid. */
  amount: number;
  due: number;
}
export interface Result {
  lines: Line[];
  total: number;
  amount: number;
  due: number;
  interest: number;
  paid: number;
  given: number;
  /** Paid beyond what was owed. */
  extra: number;
  closed: string;
  months: number;
  days: number;
  realDays: number;
  perMonth: number;
  yearly: number;
}

export const r2 = (n: number) => Math.round((n + Number.EPSILON * Math.sign(n)) * 100) / 100;
const DAY = 86_400_000;
export function utc(iso: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  const t = m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN;
  return m && new Date(t).getUTCDate() === +m[3] ? t : NaN;
}
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
/** The same day n months later; 31 January + 1 month is the last day of February. */
export function plusMonths(from: string, n: number): string {
  const [y, m, d] = from.split('-').map(Number);
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return iso(Date.UTC(y, m - 1 + n, Math.min(d, last)));
}
export const realDays = (a: string, b: string) => Math.round((utc(b) - utc(a)) / DAY);
/** Whole months from the start date, and the days left over. */
export function monthsDays(from: string, to: string): { months: number; days: number } {
  const [y1, m1] = from.split('-').map(Number);
  const [y2, m2] = to.split('-').map(Number);
  let months = (y2 - y1) * 12 + m2 - m1;
  while (months > 0 && plusMonths(from, months) > to) months--;
  return { months, days: realDays(plusMonths(from, months), to) };
}

export function work(l: Loan): Result {
  if (!(l.amount > 0)) throw new Error('Enter the amount that was given.');
  if (l.amount > 1e12) throw new Error('This amount is too large.');
  if (!(l.rate >= 0)) throw new Error('Enter the interest rate.');
  if (l.rateKind === 'saikda' ? l.rate > 50 : l.rate > 600) throw new Error(l.rateKind === 'saikda' ? 'More than 50 rupees for each 100 a month can not be right. Check the rate.' : 'More than 600% a year can not be right. Check the rate.');
  if (Number.isNaN(utc(l.from))) throw new Error('Choose the date on which the money was given.');
  if (Number.isNaN(utc(l.to))) throw new Error('Choose the date up to which you want to count.');
  if (l.to < l.from) throw new Error('The end date is before the start date.');
  if (realDays(l.from, l.to) > 36600) throw new Error('Choose dates that are less than 100 years apart.');
  const yearly = l.rateKind === 'saikda' ? l.rate * 12 : l.rate;
  for (const e of l.entries) {
    if (Number.isNaN(utc(e.date))) throw new Error('One of the entries has no date.');
    if (!(e.amount > 0)) throw new Error('One of the entries has no amount.');
    if (e.date < l.from) throw new Error('One of the entries is before the start date.');
    if (e.date > l.to) throw new Error('One of the entries is after the end date.');
  }
  /** Time from the start: thirtieths of a month, or days. Always counted from the start, so parts add up to the whole. */
  const clock = (d: string) => {
    if (l.count === '365') return realDays(l.from, d);
    const t = monthsDays(l.from, d);
    return t.months * 30 + Math.min(30, t.days);
  };
  const perTick = l.count === '365' ? yearly / 100 / 365 : yearly / 100 / 360;

  type Ev = { date: string; order: number; e?: Entry; what: Line['what'] };
  const events: Ev[] = l.entries.map((e) => ({ date: e.date, order: e.kind === 'paid' ? 1 : 2, e, what: e.kind }));
  if (l.rest) for (let n = l.rest as number; ; n += l.rest) {
    const date = plusMonths(l.from, n);
    if (date >= l.to) break;
    events.push({ date, order: 3, what: 'added' });
  }
  events.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.order - b.order));
  events.push({ date: l.to, order: 9, what: 'end' });

  let amount = r2(l.amount);
  let due = 0;
  let at = l.from;
  const out: Result = { lines: [], total: 0, amount: 0, due: 0, interest: 0, paid: 0, given: amount, extra: 0, closed: '', months: 0, days: 0, realDays: realDays(l.from, l.to), perMonth: 0, yearly };
  out.lines.push({ date: l.from, what: 'start', months: 0, days: 0, interest: 0, money: amount, toInterest: 0, toAmount: 0, amount, due: 0 });
  for (const ev of events) {
    const ticks = clock(ev.date) - clock(at);
    const interest = r2(amount * perTick * ticks);
    due = r2(due + interest);
    out.interest = r2(out.interest + interest);
    const line: Line = { date: ev.date, what: ev.what, months: l.count === '30' ? Math.floor(ticks / 30) : 0, days: l.count === '30' ? ticks % 30 : ticks, interest, money: 0, toInterest: 0, toAmount: 0, amount, due };
    if (ev.what === 'paid') {
      const pay = r2(ev.e!.amount);
      line.money = pay;
      line.toInterest = Math.min(pay, due);
      line.toAmount = Math.min(r2(pay - line.toInterest), amount);
      const over = r2(pay - line.toInterest - line.toAmount);
      due = r2(due - line.toInterest);
      amount = r2(amount - line.toAmount);
      out.paid = r2(out.paid + pay);
      out.extra = r2(out.extra + over);
      if (!amount && !due && !out.closed) out.closed = ev.date;
    } else if (ev.what === 'given') {
      line.money = r2(ev.e!.amount);
      amount = r2(amount + line.money);
      out.given = r2(out.given + line.money);
      out.closed = '';
    } else if (ev.what === 'added') {
      if (!due) {
        at = ev.date;
        continue;
      }
      line.money = due;
      amount = r2(amount + due);
      due = 0;
    }
    line.amount = amount;
    line.due = due;
    out.lines.push(line);
    at = ev.date;
  }
  Object.assign(out, monthsDays(l.from, l.to));
  out.amount = amount;
  out.due = due;
  out.total = r2(amount + due);
  out.perMonth = r2((amount * yearly) / 1200);
  return out;
}
