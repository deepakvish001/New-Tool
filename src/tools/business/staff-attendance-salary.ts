/** Staff haazri: one tap a day, advances and payments, the salary of the month and a slip. Kept on this device. */
import { h, stack, panel, button, busy, field, fmt, icon, input, notice, row, segmented, select, setChildren, tabs, toast, copyText, downloadBlob } from '../../lib/ui';
import type { ToolMount } from '../types';
import { injectStyle } from '../utilities/_kit';
import { monthName, rs } from '../utilities/_supply-bill';
import { makePdf, type Doc } from '../documents/_docs-studio';
import { loadFonts, wrap, type Surf } from '../documents/_docs-draw';
import { pageJpg, printDoc } from '../india/_cards-print';
import { parseMoney as money2, plain, waLink, waNumber } from './_kit-shop-core';
import { digits, excelDay, isoDay, keeper, newId, niceDate, okDate, pageLang, raw, textInput, toolLink, type Lang } from '../utilities/_family-store';
import { clean, dates, empty, firstMonth, inside, MARKS, markOn, rateOn, setDay, sheet, shift, unit, weekday, type Data, type Kind, type Mark, type Pay, type PayKind, type Rate, type Rule, type Sheet, type Staff } from './_family-staff';
const parseMoney = (s: string) => money2(digits(s));

injectStyle(
  'family-staff',
  `
.hz-day{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;gap:6px;align-items:center;text-align:center}
.hz-day b{font:600 1.18rem/1.25 var(--display)}
.hz-p{padding:13px 14px;border-radius:18px;background:var(--surface)}
.hz-p .top{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:9px}
.hz-p .top button{border:0;background:none;padding:0;min-height:44px;color:var(--text);font:600 1.12rem/1.25 var(--font);text-align:left;cursor:pointer;overflow-wrap:anywhere}
.hz-p .top small{display:block;font-weight:400;font-size:.9rem;color:var(--text-2)}
.hz-m{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
.hz-m button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-height:56px;padding:4px 2px;border:0;border-radius:14px;background:var(--surface-2);color:var(--text);font:600 .9rem/1.15 var(--font);cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.hz-m button b{font:700 1.2rem/1.1 var(--display)}
.hz-m button[aria-pressed=true]{background:var(--c);color:var(--ci)}
.hz-m button.auto{box-shadow:inset 0 0 0 2px var(--c)}
.hz-P{--c:var(--success);--ci:var(--surface);--s:var(--success-soft)}
.hz-A{--c:var(--danger);--ci:var(--surface);--s:var(--danger-soft)}
.hz-H{--c:var(--warning);--ci:var(--surface);--s:var(--warning-soft)}
.hz-L{--c:var(--info);--ci:var(--surface);--s:var(--info-soft)}
.hz-W{--c:var(--text-2);--ci:var(--surface);--s:var(--surface-3)}
.hz-x{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:9px}
.hz-step{display:flex;align-items:center;gap:6px;color:var(--text-2);font-size:.95rem}
.hz-step .tk-btn{width:44px;padding:0;font-size:1.2rem}
.hz-step b{min-width:46px;text-align:center;color:var(--text);font-variant-numeric:tabular-nums}
.hz-count{display:flex;flex-wrap:wrap;gap:6px}
.hz-count span{padding:4px 12px;border-radius:99px;background:var(--s);color:var(--c);font-weight:600;font-size:.94rem}
.hz-cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px;margin-top:10px}
.hz-cal .wd{padding:4px 0;text-align:center;font-size:.86rem;color:var(--text-3)}
.hz-cal button{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:54px;padding:2px;border:0;border-radius:13px;background:var(--s,var(--card));color:var(--c,var(--text-3));font:600 1.03rem/1.15 var(--font);cursor:pointer}
.hz-cal button small{font-weight:700;font-size:.82rem;line-height:1.1}
.hz-cal button.auto{background:var(--card);box-shadow:inset 0 0 0 1.5px var(--s)}
.hz-cal button.today{outline:2.5px solid var(--cat);outline-offset:-2.5px}
.hz-cal button[aria-current=true]{outline:3px solid var(--accent)}
.hz-cal button i{position:absolute;top:5px;right:6px;width:7px;height:7px;border-radius:50%;background:var(--cat)}
.hz-edit{margin-top:12px;padding:13px;border-radius:16px;background:var(--card)}
.hz-edit .hz-m button{background:var(--surface)}
.hz-edit .hz-m button[aria-pressed=true]{background:var(--c)}
.hz-tab{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
.hz-tab :is(td,th){padding:9px 5px;border-bottom:1px solid var(--border);text-align:right;font-weight:400}
.hz-tab th{color:var(--text-2);font-size:.92rem}
.hz-tab :is(td,th):first-child{text-align:left;overflow-wrap:anywhere}
.hz-tab tr:last-child td{border-bottom:0}
.hz-tab tfoot td{font-weight:600;border-top:2px solid var(--border)}
.hz-tab button{padding:4px 0;border:0;background:none;color:var(--ink);font:600 1rem/1.3 var(--font);text-align:left;cursor:pointer;min-height:44px;text-decoration:underline;text-underline-offset:3px}
.hz-wd{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px}
.hz-wd button{min-height:44px;padding:0;border:0;border-radius:12px;background:var(--card);color:var(--text-2);font:600 .92rem/1 var(--font);cursor:pointer}
.hz-wd button[aria-pressed=true]{background:var(--pick);color:var(--pick-ink)}
@media(max-width:900px){.hz-one>.tk-col{display:contents}.hz-pay{order:1}.hz-back,.hz-one .tk-row:has(>.hz-back){order:2}}
@media(max-width:420px){.hz-m button{font-size:.84rem}.hz-tab :is(td,th){padding:9px 3px;font-size:.95rem}}
`,
);
type Two = Record<Lang, string>;
const MARK: Record<Mark, { k: Two; name: Two }> = {
  P: { k: { en: 'P', hi: 'हा' }, name: { en: 'Present', hi: 'हाज़िर' } },
  A: { k: { en: 'A', hi: 'ना' }, name: { en: 'Absent', hi: 'नागा' } },
  H: { k: { en: '½', hi: '½' }, name: { en: 'Half day', hi: 'आधा दिन' } },
  L: { k: { en: 'L', hi: 'छु' }, name: { en: 'Paid leave', hi: 'सवेतन छुट्टी' } },
  W: { k: { en: 'W', hi: 'सा' }, name: { en: 'Week off', hi: 'साप्ताहिक' } },
};
const hrs = (n: number) => fmt(n / 100, 2, 'en-IN');
const num = (n: number) => fmt(n, 2, 'en-IN');

const pl = (n: string | number, one: string) => `${n} ${one}${String(n) === '1' ? '' : 's'}`;
const T = {
  en: {
    slip: 'Salary slip', until: (d: string) => `Counted until ${d}`, whole: 'Pay for the month', days: (n: string, r: string) => `${pl(n, 'day')} × ${r}`, hours: (n: string, r: string) => `${pl(n, 'hour')} × ${r}`, part: (n: string, r: string) => `Days that count: ${n} × ${r}`, cut: (n: string, r: string) => `Cut for ${pl(n, 'day')} × ${r}`,
    extra: (n: string) => `Work on a week off, ${pl(n, 'day')}`, ot: (n: string, r: string) => `Overtime, ${pl(n, 'hour')} × ${r}`, bonus: 'Bonus', ded: 'Deduction', earned: 'Earned this month', before: 'Left from before', ahead: 'Advance from before', salary: 'Salary paid', advance: 'Advance', pay: 'To pay', over: 'Paid ahead', blank: (n: number) => `${pl(n, 'day')} without a mark, counted as present`, blankA: (n: number) => `${pl(n, 'day')} without a mark, counted as absent`,
    made: 'Made on Tuloza', sign: 'Signature', name: 'Name', staff: 'Staff',
  },
  hi: {
    slip: 'वेतन पर्ची', until: (d: string) => `${d} तक गिना गया`, whole: 'महीने का वेतन', days: (n: string, r: string) => `${n} दिन × ${r}`, hours: (n: string, r: string) => `${n} घंटे × ${r}`, part: (n: string, r: string) => `गिने गए ${n} दिन × ${r}`, cut: (n: string, r: string) => `${n} दिन के कटे × ${r}`,
    extra: (n: string) => `साप्ताहिक छुट्टी पर काम, ${n} दिन`, ot: (n: string, r: string) => `ओवरटाइम, ${n} घंटे × ${r}`, bonus: 'बोनस', ded: 'कटौती', earned: 'इस महीने की कमाई', before: 'पिछला बाकी', ahead: 'पिछला एडवांस', salary: 'वेतन दिया', advance: 'एडवांस', pay: 'देना है', over: 'ज़्यादा दिया हुआ', blank: (n: number) => `${n} दिन बिना निशान, हाज़िर माने गए`, blankA: (n: number) => `${n} दिन बिना निशान, नागा माने गए`,
    made: 'Tuloza पर बनाया गया', sign: 'हस्ताक्षर', name: 'नाम', staff: 'स्टाफ़',
  },
};
interface Line {
  label: string;
  value: string;
  strong?: boolean;
  note?: boolean;
}
function lines(d: Data, x: Sheet, l: Lang): Line[] {
  const w = T[l];
  const day = (s: string) => niceDate(s, l, { day: 'numeric', month: l === 'hi' ? 'long' : 'short' });
  const out: Line[] = [];
  out.push({ label: MARKS.filter((m) => x[m]).map((m) => `${MARK[m].name[l]} ${x[m]}`).join(', ') || '0', value: '', note: true });
  if (x.kind === 'hour') out.push({ label: w.hours(hrs(x.hours), rs(x.rate.pay)), value: rs(x.basic) });
  else if (x.kind === 'day') out.push({ label: w.days(num(x.paidDays), rs(x.rate.pay)), value: rs(x.basic) });
  else if (x.way === 'cut') {
    out.push({ label: w.whole, value: rs(x.rate.pay) });
    if (x.lost) out.push({ label: w.cut(num(x.lost), rs(Math.round(x.perDay))), value: `-${rs(x.rate.pay - x.basic)}` });
  } else out.push({ label: w.part(num(x.paidDays), rs(Math.round(x.perDay))), value: rs(x.basic) });
  if (x.extra) out.push({ label: w.extra(num(x.extra)), value: rs(x.extraPay) });
  if (x.ot) out.push({ label: w.ot(hrs(x.ot), rs(Math.round(x.otRate))), value: rs(x.otPay) });
  for (const p of x.pays) if (p.kind === 'bonus' || p.kind === 'cut') out.push({ label: `${p.kind === 'bonus' ? w.bonus : w.ded}, ${day(p.date)}${p.note ? `: ${p.note}` : ''}`, value: p.kind === 'bonus' ? rs(p.amount) : `-${rs(p.amount)}` });
  if (x.blank) out.push({ label: d.blank === 'P' ? w.blank(x.blank) : w.blankA(x.blank), value: '', note: true });
  if (x.open && x.until) out.push({ label: w.until(day(x.until)), value: '', note: true });
  out.push({ label: w.earned, value: rs(x.earned), strong: true });
  if (x.before) out.push({ label: x.before > 0 ? w.before : w.ahead, value: rs(x.before) });
  for (const p of x.pays) if (p.kind === 'salary' || p.kind === 'advance') out.push({ label: `${w[p.kind]}, ${day(p.date)}${p.note ? `: ${p.note}` : ''}`, value: `-${rs(p.amount)}` });
  return out;
}
const last = (x: Sheet, l: Lang): [string, string] => (x.total < 0 ? [T[l].over, rs(-x.total)] : [T[l].pay, rs(x.total)]);
function slipText(d: Data, s: Staff, x: Sheet, l: Lang): string {
  const [a, b] = last(x, l);
  return [...(d.shop ? [`*${d.shop}*`] : []), `*${T[l].slip}, ${s.name}, ${monthName(x.month, l)}*`, '', ...lines(d, x, l).map((r) => (r.value ? `${r.label} = ${r.value}` : r.label)), '', `*${a}: ${b}*`].join('\n');
}
/** A slip as long as it needs to be, because it is mostly sent as a picture. */
function slipDoc(d: Data, s: Staff, x: Sheet, l: Lang): Doc {
  const PW = 110;
  const L = 8;
  const R = PW - L;
  const list = lines(d, x, l).flatMap((r) => {
    const parts = wrap(r.label, r.note ? R - L : R - L - 27, { z: r.note ? 8.5 : 9.5, b: r.strong });
    return parts.map((t, n) => ({ ...r, label: t, value: n ? '' : r.value, end: n === parts.length - 1 }));
  });
  // The month as small boxes, so that every mark can be checked.
  const all = dates(x.month);
  const pad = weekday(all[0]);
  const weeks = Math.ceil((pad + all.length) / 7);
  const top = 29 + weeks * 8.2 + 6;
  const H = top + list.length * 6.2 + 46;
  const today = isoDay();
  const tone: Record<Mark, [string, string]> = { P: ['#e1f4e8', '#1f7a45'], A: ['#fde8e5', '#b23a30'], H: ['#fdf0d9', '#8a5a10'], L: ['#e4ecfb', '#2458b0'], W: ['#eceff1', '#56666f'] };
  const page = (g: Surf) => {
    g.rect(0, 0, PW, 23, { fill: '#143d59' });
    g.text(d.shop || T[l].slip, L, 9.8, { z: 14, b: true, c: '#ffffff', max: R - L });
    g.text(`${s.name}${s.post ? `, ${s.post}` : ''}`, L, 17.4, { z: 11, c: '#dbe8f1', max: 52 });
    g.text(`${d.shop ? `${T[l].slip}, ` : ''}${monthName(x.month, l)}`, R, 17.4, { z: 10, c: '#dbe8f1', al: 'r', max: 40 });
    const cw = (R - L) / 7;
    all.forEach((date, i) => {
      const n = pad + i;
      const [xx, yy] = [L + (n % 7) * cw, 27 + Math.floor(n / 7) * 8.2];
      const { m } = markOn(d, s, date, today);
      g.rect(xx + 0.4, yy, cw - 0.8, 7.4, { fill: m ? tone[m][0] : '#f7f9fa', r: 1.2 });
      g.text(String(i + 1), xx + 2, yy + 5, { z: 8.5, c: '#56666f' });
      if (m) g.text(MARK[m].k[l], xx + cw - 2.4, yy + 5, { z: 8.5, b: true, c: tone[m][1], al: 'r' });
    });
    let y = top;
    for (const r of list) {
      g.text(r.label, L, y, { z: r.note ? 8.5 : 9.5, b: r.strong, c: r.note ? '#6a7880' : '#22303a' });
      if (r.value) g.text(r.value, R, y, { z: 9.5, b: r.strong, al: 'r', max: 26 });
      if (r.end) g.line(L, y + 2, R, y + 2, '#e3e8eb', 0.15);
      y += 6.2;
    }
    const [a, b] = last(x, l);
    g.rect(L, y - 1, R - L, 13, { fill: '#e2edf5', r: 3 });
    g.text(a, L + 4, y + 7.3, { z: 12, b: true, c: '#143d59', max: 38 });
    g.text(b, R - 4, y + 7.7, { z: 16, b: true, c: '#143d59', al: 'r', max: 46 });
    g.line(R - 40, H - 9, R, H - 9, '#9aa7ae', 0.2);
    g.text(T[l].sign, R - 20, H - 5, { z: 7.5, al: 'c', c: '#56666f' });
    g.text(T[l].made, L, H - 5, { z: 7, c: '#7b8890' });
  };
  return { w: PW, h: H, file: `salary-${s.name.trim().replace(/[\\/:*?"<>|\s]+/g, '-') || 'slip'}-${x.month}`, pages: [page] };
}

const mount: ToolMount = (root, ctx) => {
  const page = pageLang();
  const box = h('div', { class: 'fm' });
  const k = keeper<Data>({ key: 'staff-haazri', app: 'tuloza-staff-haazri', file: 'staff-attendance-backup', empty, clean, count: (d) => d.staff.length, changed: () => ((form = null), draw()) });
  let today = isoDay();
  let view: 'day' | 'one' | 'all' | 'set' = 'day';
  let day = today;
  let month = today.slice(0, 7);
  let cur = k.data.staff[0]?.id ?? '';
  let picked = '';
  let form: { s: Staff; isNew: boolean } | null = null;
  let lang: Lang = page;
  const d = () => k.data;
  const one = () => d().staff.find((s) => s.id === cur) ?? d().staff[0];
  /** People who work in this month, or still have an open balance. */
  const active = (m: string) => d().staff.filter((s) => s.start.slice(0, 7) <= m && (!s.end || s.end.slice(0, 7) >= m || sheet(d(), s, m, today).total !== 0));
  const kindText = (r: Rate): Two => ({ month: { en: `${rs(r.pay)} a month`, hi: `${rs(r.pay)} महीना` }, day: { en: `${rs(r.pay)} a day`, hi: `${rs(r.pay)} रोज़` }, hour: { en: `${rs(r.pay)} an hour`, hi: `${rs(r.pay)} घंटा` } })[r.kind];
  const wdNames = Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2023, 0, 1 + i)).toLocaleDateString(page === 'hi' ? 'hi-IN' : 'en-GB', { weekday: 'short', timeZone: 'UTC' }));
  const put = (s: Staff, date: string, x: { s?: Mark; h?: number; o?: number }) => {
    setDay(d(), s.id, date, x);
    k.save();
    draw();
  };

  // ----- marks -----------------------------------------------------------
  function marks(s: Staff, date: string) {
    const x = d().days[s.id]?.[date] ?? {};
    const { m, set } = markOn(d(), s, date, today);
    return h(
      'div',
      { class: 'hz-m', role: 'group', 'aria-label': s.name, 'data-no-translate': '' },
      MARKS.map((q) =>
        h('button', { type: 'button', class: `hz-${q}${!set && m === q ? ' auto' : ''}`, 'aria-pressed': String(set && m === q), 'aria-label': `${s.name}: ${MARK[q].name[page]}`, onClick: () => put(s, date, { ...x, s: x.s === q ? undefined : q }) }, h('b', { 'aria-hidden': 'true' }, MARK[q].k[page]), h('span', null, MARK[q].name[page])),
      ),
    );
  }
  function steps(s: Staff, date: string) {
    const x = d().days[s.id]?.[date] ?? {};
    const r = rateOn(s, date.slice(0, 7));
    const { m } = markOn(d(), s, date, today);
    const step = (label: string, v: number, set: (n: number) => void) =>
      h('div', { class: 'hz-step' }, h('span', null, label), button('−', { size: 'sm', title: 'Less', onClick: () => set(Math.max(0, v - 50)) }), raw(h('b', null, page === 'hi' ? `${hrs(v)} घं` : `${hrs(v)} h`)), button('+', { size: 'sm', title: 'More', onClick: () => set(Math.min(2400, v + 50)) }));
    return h(
      'div',
      { class: 'hz-x' },
      r.kind === 'hour' && (m === 'P' || m === 'H') && step('Hours worked', x.h ?? (m === 'H' ? r.hours / 2 : r.hours), (n) => put(s, date, { ...x, s: m, h: n })),
      m !== 'A' && step('Overtime', x.o ?? 0, (n) => put(s, date, { ...x, s: x.s ?? (n && !m ? 'P' : undefined), o: n })),
    );
  }

  // ----- the day ---------------------------------------------------------
  function dayView() {
    const list = d().staff.filter((s) => inside(s, day));
    const n = Object.fromEntries(MARKS.map((m) => [m, list.filter((s) => markOn(d(), s, day, today).m === m).length])) as Record<Mark, number>;
    const open = list.filter((s) => !d().days[s.id]?.[day]?.s && !s.off.includes(weekday(day)));
    const go = (x: number) => () => ((day = new Date(Date.parse(day) + x * 864e5).toISOString().slice(0, 10)), draw());
    const pick = input({ type: 'date', value: day, attrs: { 'aria-label': 'Date' }, onChange: (v) => okDate(v) && ((day = v), draw()) });
    return [
      panel(
        null,
        h('div', { class: 'hz-day' }, button('', { icon: 'chevron-left', title: 'Day before', variant: 'ghost', onClick: go(-1) }), h('div', null, h('b', { 'data-no-translate': '' }, niceDate(day, page, { weekday: 'long', day: 'numeric', month: 'long' })), day === today ? h('div', { class: 'tk-hint' }, 'Today') : null), button('', { icon: 'chevron-right', title: 'Next day', variant: 'ghost', onClick: go(1) })),
        h('div', { class: 'hz-count', 'data-no-translate': '' }, MARKS.filter((m) => n[m]).map((m) => h('span', { class: `hz-${m}` }, `${MARK[m].name[page]} ${n[m]}`))),
        row(
          button('Mark the rest present', { icon: 'check', variant: 'primary', disabled: !open.length, onClick: () => {
            for (const s of open) setDay(d(), s.id, day, { ...(d().days[s.id]?.[day] ?? {}), s: 'P' });
            k.save();
            draw();
          } }),
          day !== today && button('Today', { variant: 'ghost', onClick: () => ((day = today), draw()) }),
          pick,
        ),
      ),
      day > today && notice('This day is still to come.', 'info'),
      !list.length && notice('Nobody worked here on this day.', 'info'),
      ...list.map((s) =>
        h(
          'div',
          { class: 'hz-p' },
          h('div', { class: 'top' }, h('button', { type: 'button', title: 'Open the month of this person', onClick: () => ((cur = s.id), (view = 'one'), (month = day.slice(0, 7)), (picked = ''), draw(), box.scrollIntoView({ block: 'start' })) }, raw(s.name), h('small', { 'data-no-translate': '' }, [s.post, kindText(rateOn(s, day.slice(0, 7)))[page]].filter(Boolean).join(', '))), icon('chevron-right')),
          marks(s, day),
          steps(s, day),
        ),
      ),
      h('div', { class: 'tk-hint', style: 'padding:0 6px' }, 'Tap a mark again to take it away. A mark with a frame is assumed: a weekly day off, or a past day of monthly staff without a mark.'),
    ];
  }

  // ----- one person ------------------------------------------------------
  const monthNav = () => {
    const go = (n: number) => () => ((month = shift(month, n)), (picked = ''), draw());
    return h('div', { class: 'hz-day' }, button('', { icon: 'chevron-left', title: 'Month before', variant: 'ghost', onClick: go(-1) }), h('b', { 'data-no-translate': '' }, monthName(month, page)), button('', { icon: 'chevron-right', title: 'Next month', variant: 'ghost', onClick: go(1) }));
  };
  function calendar(s: Staff) {
    const all = dates(month);
    const paid = new Set(d().pays.filter((p) => p.staff === s.id).map((p) => p.date));
    return h(
      'div',
      { class: 'hz-cal', 'data-no-translate': '' },
      wdNames.map((n) => h('div', { class: 'wd', 'aria-hidden': 'true' }, n)),
      Array.from({ length: weekday(all[0]) }, () => h('div')),
      all.map((date) => {
        const { m, set } = markOn(d(), s, date, today);
        const o = d().days[s.id]?.[date]?.o;
        return h('button', { type: 'button', class: `${m ? `hz-${m}` : ''}${m && !set ? ' auto' : ''}${date === today ? ' today' : ''}`, 'aria-current': date === picked ? 'true' : undefined, 'aria-label': `${niceDate(date, page)}: ${m ? MARK[m].name[page] : '-'}`, onClick: () => ((picked = picked === date ? '' : date), draw()) }, h('span', null, String(Number(date.slice(8)))), h('small', null, m ? `${MARK[m].k[page]}${o ? ` +${hrs(o)}` : ''}` : '\u00a0'), paid.has(date) ? h('i') : null);
      }),
    );
  }
  const NAMES: Record<PayKind, string> = { salary: 'Salary paid', advance: 'Advance', bonus: 'Bonus', cut: 'Deduction' };
  const pay = { kind: 'advance' as PayKind, date: '' };
  function payPanel(s: Staff) {
    const list = d().pays.filter((p) => p.staff === s.id && p.date.startsWith(month)).sort((a, b) => (a.date < b.date ? -1 : 1));
    const amount = input({ placeholder: '₹', attrs: { inputmode: 'decimal', autocomplete: 'off' } });
    const date = input({ type: 'date', value: pay.date || (month === today.slice(0, 7) ? today : dates(month).at(-1)!), onInput: (v) => (pay.date = v) });
    let note = '';
    const add = () => {
      const a = parseMoney(amount.value);
      if (!a) return toast('Enter the amount', 'error');
      if (!okDate(date.value)) return toast('Choose the date', 'error');
      d().pays.push({ id: newId(), staff: s.id, date: date.value, amount: a, kind: pay.kind, note: note.trim() });
      if (!date.value.startsWith(month)) toast('Saved in the month of its date');
      pay.date = '';
      k.save();
      draw();
    };
    return panel(
      { title: 'Money given and other amounts', class: 'hz-pay' },
      h(
        'form',
        { class: 'tk-col', onSubmit: (e: Event) => (e.preventDefault(), add()) },
        list.length > 0 &&
          h('div', { class: 'fm-list' }, list.map((p) => h('div', null, h('div', null, h('span', null, NAMES[p.kind]), h('div', { class: 'tk-hint', 'data-no-translate': '' }, [niceDate(p.date, page), p.note].filter(Boolean).join(', '))), h('b', { 'data-no-translate': '' }, rs(p.amount)), button('', { icon: 'trash', size: 'sm', variant: 'ghost', title: 'Remove', onClick: () => {
            d().pays = d().pays.filter((x) => x.id !== p.id);
            k.save();
            draw();
          } })))),
        field('What', segmented([{ value: 'advance', label: 'Advance' }, { value: 'salary', label: 'Salary paid' }, { value: 'bonus', label: 'Bonus' }, { value: 'cut', label: 'Deduction' }], { value: pay.kind, onChange: (v) => (pay.kind = v as PayKind) })),
        h('div', { class: 'fm-two' }, field('Amount (₹)', amount), field('Date', date)),
        field('Note (optional)', textInput('', (v) => (note = v), { placeholder: page === 'hi' ? 'जैसे: दिवाली, UPI से' : 'For example: Diwali, by UPI' })),
        row(button('Add', { icon: 'plus', attrs: { type: 'submit' } })),
        h('div', { class: 'tk-hint' }, 'What is left, or was paid ahead, moves to the next month by itself.'),
      ),
    );
  }
  function sumPanel(s: Staff) {
    const x = sheet(d(), s, month, today);
    const [a, b] = [x.total < 0 ? 'Paid ahead' : 'To pay', rs(Math.abs(x.total))];
    const act = (label: string, ic: string, fn: () => Promise<unknown>) => {
      const el: HTMLButtonElement = button(label, { icon: ic, onClick: () => busy(el, fn).catch((e) => toast(e?.message ?? String(e), 'error', 4000)) });
      return el;
    };
    const doc = async () => (await loadFonts(), slipDoc(d(), s, sheet(d(), s, month, today), lang));
    const text = () => slipText(d(), s, sheet(d(), s, month, today), lang);
    return panel(
      'Salary of the month',
      h('div', { class: 'fm-total' }, h('span', null, a), h('b', { 'data-no-translate': '' }, b)),
      h('div', { class: 'fm-sum', 'data-no-translate': '' }, lines(d(), x, page).map((r) => h('div', { class: r.note ? 'note' : r.strong ? 'strong' : '' }, h('span', null, r.label), r.value ? h('span', null, r.value) : null))),
      h(
        'div',
        { class: 'tk-col' },
        x.total > 0 && !x.open && row(button('Write down as paid today', { icon: 'check', onClick: () => {
          d().pays.push({ id: newId(), staff: s.id, date: today, amount: x.total, kind: 'salary', note: '' });
          k.save();
          if (!today.startsWith(month)) toast('Saved with the date of today', 'info', 3500);
          draw();
        } })),
        field('Language of the slip', segmented([{ value: 'en', label: 'English' }, { value: 'hi', label: 'Hindi' }], { value: lang, onChange: (v) => (lang = v as Lang) })),
        row(
          button('WhatsApp', { icon: 'phone', variant: 'primary', title: 'Opens WhatsApp with the text ready. You press send.', onClick: () => window.open(waLink(s.phone, text()), '_blank', 'noopener') }),
          button('Copy text', { icon: 'copy', onClick: async () => (await copyText(text()), toast('Copied')) }),
          act('Picture', 'image', async () => {
            const o = await doc();
            downloadBlob(await pageJpg(o, 0, 200), `${o.file}.jpg`);
          }),
          act('PDF', 'file-text', async () => {
            const o = await doc();
            downloadBlob(makePdf(o), `${o.file}.pdf`);
          }),
          act('Print', 'printer', async () => printDoc(await doc())),
        ),
        s.phone && !waNumber(s.phone) ? h('div', { class: 'tk-hint' }, 'The mobile number does not look right, so WhatsApp will ask for the chat.') : null,
        h('div', null, h('span', null, 'Need a formal slip with PF, ESI and signature?'), ' ', toolLink('salary-slip-maker', 'Open the salary slip maker'), '.'),
      ),
    );
  }
  function oneView() {
    const s = one();
    if (!s) return [];
    cur = s.id;
    const first = firstMonth(d(), s);
    const back: string[] = [];
    for (let m = today.slice(0, 7); m >= first && back.length < 13; m = shift(m, -1)) back.push(m);
    return [
      h('div', { class: 'fm-items' }, d().staff.map((x) => h('button', { type: 'button', 'aria-pressed': String(x.id === s.id), onClick: () => ((cur = x.id), (picked = ''), draw()) }, raw(x.name), h('small', { 'data-no-translate': '' }, kindText(rateOn(x, month))[page])))),
      h(
        'div',
        { class: 'fm-main hz-one' },
        h(
          'div',
          { class: 'tk-col' },
          panel(
            null,
            monthNav(),
            calendar(s),
            picked && picked.startsWith(month)
              ? h('div', { class: 'hz-edit' }, h('div', { class: 'tk-row between', style: 'margin-bottom:9px' }, h('b', { 'data-no-translate': '' }, niceDate(picked, page, { weekday: 'long', day: 'numeric', month: 'long' })), button('', { icon: 'x', size: 'sm', variant: 'ghost', title: 'Close', onClick: () => ((picked = ''), draw()) })), marks(s, picked), steps(s, picked))
              : h('div', { class: 'tk-hint', style: 'margin-top:10px' }, 'Tap a day to change its mark. A dot means money was given on that day.'),
          ),
          payPanel(s),
        ),
        h(
          'div',
          { class: 'tk-col' },
          sumPanel(s),
          back.length > 1 &&
            panel({ title: 'Months back', class: 'hz-back' }, h('table', { class: 'hz-tab' }, h('thead', null, h('tr', null, ['Month', 'Earned', 'Paid', 'Left'].map((t) => h('th', null, t)))), h('tbody', { 'data-no-translate': '' }, back.map((m) => {
              const x = sheet(d(), s, m, today);
              return h('tr', null, h('td', null, h('button', { type: 'button', onClick: () => ((month = m), (picked = ''), draw(), box.scrollIntoView({ block: 'start' })) }, monthName(m, page))), h('td', null, rs(x.earned)), h('td', null, rs(x.paid)), h('td', null, rs(x.total)));
            })))),
          row(button('Change pay or details', { icon: 'settings', attrs: { class: 'tk-btn hz-back', style: 'background:var(--surface);color:var(--text)' }, onClick: () => ((form = { s, isNew: false }), draw()) })),
        ),
      ),
    ];
  }

  // ----- all staff -------------------------------------------------------
  function allView() {
    const list = active(month).map((s) => ({ s, x: sheet(d(), s, month, today) }));
    const add = (f: (x: Sheet) => number) => list.reduce((a, y) => a + f(y.x), 0);
    const xl: HTMLButtonElement = button('Excel', { icon: 'table', onClick: () => busy(xl, excel).catch((e) => toast(e?.message ?? String(e), 'error', 4000)) });
    return [
      panel(
        null,
        monthNav(),
        list.length
          ? h('table', { class: 'hz-tab' }, h('thead', null, h('tr', null, ['Name', 'Present', 'Earned', 'Left to pay'].map((t) => h('th', null, t)))), h('tbody', { 'data-no-translate': '' }, list.map(({ s, x }) => h('tr', null, h('td', null, h('button', { type: 'button', onClick: () => ((cur = s.id), (view = 'one'), (picked = ''), draw(), box.scrollIntoView({ block: 'start' })) }, s.name)), h('td', null, num(x.P + x.H / 2)), h('td', null, rs(x.earned)), h('td', null, rs(x.total))))), h('tfoot', null, h('tr', null, h('td', null, 'Total'), h('td'), h('td', { 'data-no-translate': '' }, rs(add((x) => x.earned))), h('td', { 'data-no-translate': '' }, rs(add((x) => Math.max(0, x.total)))))))
          : h('div', { class: 'tk-hint' }, 'Nobody worked here in this month.'),
        h('div', { class: 'tk-col' }, field('Language of the file and messages', segmented([{ value: 'en', label: 'English' }, { value: 'hi', label: 'Hindi' }], { value: lang, onChange: (v) => (lang = v as Lang) })), row(xl, button('Copy text', { icon: 'copy', onClick: async () => {
          await copyText([`*${[d().shop, monthName(month, lang)].filter(Boolean).join(', ')}*`, ...list.map(({ s, x }) => `${s.name}: ${MARK.P.name[lang]} ${num(x.P + x.H / 2)}, ${T[lang].earned} ${rs(x.earned)}, ${last(x, lang).join(' ')}`)].join('\n'));
          toast('Copied');
        } }))),
        h('div', { class: 'tk-hint' }, 'The Excel file has the attendance of every day and a sheet with the salaries. Paid ahead is not taken off the total.'),
      ),
    ];
  }
  async function excel() {
    const X = await import('xlsx');
    const l = lang;
    const hi = l === 'hi';
    const list = active(month).map((s) => ({ s, x: sheet(d(), s, month, today) }));
    if (!list.length) throw new Error('Nobody worked here in this month.');
    const all = dates(month);
    const a = [
      [d().shop || T[l].staff, monthName(month, l)],
      [T[l].name, ...all.map((_, i) => i + 1), ...MARKS.map((m) => MARK[m].name[l]), hi ? 'ओवरटाइम (घंटे)' : 'Overtime (hours)'],
      ...list.map(({ s, x }) => [s.name, ...all.map((date) => {
        const { m } = markOn(d(), s, date, today);
        const o = d().days[s.id]?.[date]?.o;
        return `${m ? MARK[m].k[l] : ''}${o ? ` +${hrs(o)}` : ''}`;
      }), ...MARKS.map((m) => x[m]), x.ot / 100]),
      [],
      [MARKS.map((m) => `${MARK[m].k[l]} = ${MARK[m].name[l]}`).join(', ')],
    ];
    const heads = hi
      ? ['नाम', 'पद', 'वेतन किस तरह', 'दर', 'गिने गए दिन', 'घंटे', 'मूल कमाई', 'छुट्टी पर काम', 'ओवरटाइम', 'बोनस', 'कटौती', 'इस महीने की कमाई', 'पिछला बाकी', 'दिया', 'देना बाकी']
      : ['Name', 'Post', 'Paid by', 'Rate', 'Days that count', 'Hours', 'Basic', 'Work on week off', 'Overtime', 'Bonus', 'Deduction', 'Earned this month', 'Left from before', 'Paid', 'Left to pay'];
    const kinds: Record<Kind, Two> = { month: { en: 'month', hi: 'महीना' }, day: { en: 'day', hi: 'दिन' }, hour: { en: 'hour', hi: 'घंटा' } };
    const b = [heads, ...list.map(({ s, x }) => [s.name, s.post, kinds[x.kind][l], x.rate.pay / 100, x.kind === 'hour' ? '' : x.paidDays, x.kind === 'hour' ? x.hours / 100 : '', ...[x.basic, x.extraPay, x.otPay, x.bonus, x.cut, x.earned, x.before, x.paid, x.total].map((v) => v / 100)])];
    const c = [hi ? ['तारीख', 'नाम', 'क्या', 'रकम', 'नोट'] : ['Date', 'Name', 'What', 'Amount', 'Note'], ...list.flatMap(({ s, x }) => x.pays.map((p: Pay) => [excelDay(p.date), s.name, { salary: T[l].salary, advance: T[l].advance, bonus: T[l].bonus, cut: T[l].ded }[p.kind], p.amount / 100, p.note]))];
    const book = X.utils.book_new();
    for (const [rows, title, w] of [[a, hi ? 'हाज़िरी' : 'Attendance', [20, ...all.map(() => 5), 9, 9, 9, 11, 11, 14]], [b, hi ? 'वेतन' : 'Salary', [20, 14, 12, 10, 14, 8, 11, 15, 11, 10, 11, 17, 15, 11, 12]], [c, hi ? 'भुगतान' : 'Payments', [12, 20, 14, 11, 26]]] as [any[][], string, number[]][]) {
      const s = X.utils.aoa_to_sheet(rows);
      s['!cols'] = w.map((wch) => ({ wch }));
      X.utils.book_append_sheet(book, s, title);
    }
    downloadBlob(new Blob([X.write(book, { type: 'array', bookType: 'xlsx' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `staff-${month}.xlsx`);
  }

  // ----- settings and forms ---------------------------------------------
  function setView() {
    return [
      panel(
        'Rules',
        h(
          'div',
          { class: 'tk-col' },
          field('Name of the shop or home (for the slip)', textInput(d().shop, (v) => ((d().shop = v), k.save()), { max: 80 })),
          field('One day of monthly pay is', select([{ value: 'month', label: 'Monthly pay ÷ days of the month (28 to 31)' }, { value: '30', label: 'Monthly pay ÷ 30, always' }, { value: 'work', label: 'Monthly pay ÷ working days (without weekly days off)' }], { value: d().rule, onChange: (v) => ((d().rule = v as Rule), k.save(), draw()) })),
          h('div', { class: 'tk-hint', 'data-no-translate': '' }, example()),
          field('A past day of monthly staff without a mark counts as', segmented([{ value: 'P', label: 'Present' }, { value: 'A', label: 'Absent' }], { value: d().blank, onChange: (v) => ((d().blank = v as 'P' | 'A'), k.save(), draw()) })),
          h('div', { class: 'tk-hint' }, 'Staff paid by the day or hour get money only for days that are marked. A rule counts for all months, also for earlier ones, so agree on it before you start.'),
        ),
      ),
      panel('Staff', d().staff.length ? h('div', { class: 'fm-list' }, d().staff.map((s) => h('div', null, h('div', null, raw(s.name), h('div', { class: 'tk-hint', 'data-no-translate': '' }, [s.post, kindText(rateOn(s, today.slice(0, 7)))[page], s.end ? `→ ${niceDate(s.end, page)}` : ''].filter(Boolean).join(', '))), h('span'), button('Change', { size: 'sm', icon: 'pen', onClick: () => ((form = { s, isNew: false }), draw()) })))) : null, row(button('Add staff', { icon: 'plus', onClick: add }))),
      panel('Backup', k.backup()),
    ];
  }
  const example = () => {
    const s: Staff = { id: 'x', name: '', post: '', phone: '', rates: [{ from: '', kind: 'month', pay: 1200000, hours: 800, ot: 0 }], start: '2020-01-01', end: '', off: [0], open: 0 };
    const v = rs(Math.round(unit(d(), s, month).day));
    return page === 'hi' ? `उदाहरण: ₹12,000 महीना, रविवार छुट्टी, ${monthName(month, page)}: एक दिन के ${v}` : `Example: ₹12,000 a month, Sunday off, ${monthName(month, page)}: one day is ${v}`;
  };
  const add = () => {
    form = { isNew: true, s: { id: newId(), name: '', post: '', phone: '', rates: [{ from: '', kind: 'month', pay: 0, hours: 800, ot: 0 }], start: `${today.slice(0, 7)}-01`, end: '', off: [0], open: 0 } };
    draw();
  };
  function formPanel() {
    const { isNew } = form!;
    const s = structuredClone(form!.s);
    const r = s.rates[s.rates.length - 1];
    const err = h('div');
    let payT = r.pay ? plain(r.pay) : '';
    let hoursT = String(r.hours / 100);
    let otT = r.ot ? plain(r.ot) : '';
    let openT = s.open ? plain(Math.abs(s.open)) : '';
    let owes = s.open < 0 ? 'adv' : 'due';
    let from = '';
    const payF = field('', textInput(payT, (v) => (payT = v), { mode: 'decimal' }));
    const otF = field('Overtime per hour (₹)', textInput(otT, (v) => (otT = v), { mode: 'decimal', placeholder: page === 'hi' ? 'खाली = सामान्य घंटे जितना' : 'Empty = like a normal hour' }), 'For factories and many shops the law asks for twice the normal rate. Check what applies to you.');
    const sync = () => (payF.querySelector('.tk-label')!.textContent = r.kind === 'month' ? 'Pay for a month (₹)' : r.kind === 'day' ? 'Pay for a day (₹)' : 'Pay for an hour (₹)');
    sync();
    const wd = h('div', { class: 'hz-wd', 'data-no-translate': '' });
    const drawWd = () => setChildren(wd, wdNames.map((n, i) => h('button', { type: 'button', 'aria-pressed': String(s.off.includes(i)), onClick: () => ((s.off = s.off.includes(i) ? s.off.filter((x) => x !== i) : [...s.off, i]), drawWd()) }, n)));
    drawWd();
    const months: { value: string; label: string }[] = [{ value: '', label: r.from ? (page === 'hi' ? `${monthName(r.from, page)} से (यही दर सुधारें)` : `${monthName(r.from, page)} (correct this pay)`) : page === 'hi' ? 'शुरू से (पुरानी दर सुधारें)' : 'The beginning (correct the old pay)' }];
    for (let i = 1; i > -13; i--) {
      const m = shift(today.slice(0, 7), i);
      if (m > (r.from || s.start.slice(0, 7))) months.push({ value: m, label: monthName(m, page) });
    }
    const save = () => {
      const p = parseMoney(payT);
      const hours = parseMoney(hoursT);
      const ot = otT.trim() ? parseMoney(otT) : 0;
      const open = openT.trim() ? parseMoney(openT) : 0;
      const bad = !s.name.trim() ? 'Enter the name.' : !p ? 'Enter the pay.' : p > 1e10 ? 'This amount is too large.' : !hours || hours > 2400 ? 'Enter the hours of a full day, 1 to 24.' : ot === null ? 'The overtime rate is not a number.' : open === null ? 'The amount from before is not a number.' : !okDate(s.start) ? 'Choose the day from which to count.' : s.end && !okDate(s.end) ? 'The last day is not a complete date.' : s.end && s.end < s.start ? 'The last day is before the first day.' : s.off.length > 6 ? 'At least one weekday must be a working day.' : '';
      if (bad) return setChildren(err, notice(bad, 'error'));
      s.name = s.name.trim();
      s.open = (owes === 'adv' ? -1 : 1) * open!;
      const now: Rate = { from: r.from, kind: r.kind, pay: p!, hours: hours!, ot: ot! };
      if (!isNew && from) s.rates.push({ ...now, from }), (s.rates[s.rates.length - 2] = form!.s.rates[form!.s.rates.length - 1]);
      else s.rates[s.rates.length - 1] = now;
      const at = d().staff.findIndex((x) => x.id === s.id);
      if (at < 0) d().staff.push(s);
      else d().staff[at] = s;
      cur = s.id;
      form = null;
      k.save();
      draw();
    };
    return panel(
      isNew ? 'New staff member' : 'Change pay or details',
      h(
        'form',
        { class: 'tk-col', onSubmit: (e: Event) => (e.preventDefault(), save()) },
        h('div', { class: 'fm-two' }, field('Name', textInput(s.name, (v) => (s.name = v), { max: 40, placeholder: page === 'hi' ? 'जैसे: रमेश' : 'For example: Ramesh' })), field('Work (optional)', textInput(s.post, (v) => (s.post = v.trim()), { max: 40, placeholder: page === 'hi' ? 'जैसे: ड्राइवर, सेल्समैन' : 'For example: driver, salesman' }))),
        field('Paid by the', segmented([{ value: 'month', label: 'Month' }, { value: 'day', label: 'Day' }, { value: 'hour', label: 'Hour' }], { value: r.kind, onChange: (v) => ((r.kind = v as Kind), sync()) })),
        h('div', { class: 'fm-two' }, payF, field('Hours of a full day', textInput(hoursT, (v) => (hoursT = v), { mode: 'decimal' }))),
        otF,
        !isNew && field('This pay counts from', select(months, { value: '', attrs: { 'data-no-translate': '' }, onChange: (v) => (from = v) }), 'Choose a month for a raise. Earlier months keep the old pay.'),
        s.rates.length > 1 && h('div', { class: 'tk-hint', 'data-no-translate': '' }, s.rates.map((x) => `${x.from ? monthName(x.from, page) : niceDate(s.start, page)}: ${kindText(x)[page]}`).join(' → ')),
        s.rates.length > 1 && row(button('Take back the last change of pay', { size: 'sm', icon: 'x', onClick: () => {
          if (!confirm('Remove the last change of pay? The pay before it counts again.')) return;
          const real = d().staff.find((x) => x.id === s.id);
          if (real && real.rates.length > 1) real.rates.pop();
          form = real ? { s: real, isNew: false } : null;
          k.save();
          draw();
        } })),
        field('Weekly day off', wd),
        h('div', { class: 'fm-two' }, field('Count from', input({ type: 'date', value: s.start, onInput: (v) => (s.start = v) }), isNew ? 'The first day in this account, or the day of joining.' : undefined), field('Mobile (optional)', textInput(s.phone, (v) => (s.phone = v.trim()), { mode: 'tel', max: 20 }))),
        h('div', { class: 'fm-two' }, field('From before (₹, optional)', textInput(openT, (v) => (openT = v), { mode: 'decimal' })), field('This amount is', select([{ value: 'due', label: 'Still to be paid to them' }, { value: 'adv', label: 'An advance they have to work off' }], { value: owes, onChange: (v) => (owes = v) }))),
        !isNew && field('Last day (if they left)', input({ type: 'date', value: s.end, onInput: (v) => (s.end = v) })),
        err,
        row(
          button('Save', { variant: 'primary', icon: 'check', attrs: { type: 'submit' } }),
          d().staff.length > 0 && button('Cancel', { variant: 'ghost', onClick: () => ((form = null), draw()) }),
          !isNew &&
            button('Delete', { variant: 'danger', icon: 'trash', onClick: () => {
              if (!confirm('Delete this person with the whole attendance and all payments? If they only left, enter the last day instead.')) return;
              d().staff = d().staff.filter((x) => x.id !== s.id);
              delete d().days[s.id];
              d().pays = d().pays.filter((p) => p.staff !== s.id);
              form = null;
              cur = d().staff[0]?.id ?? '';
              k.save();
              draw();
            } }),
        ),
      ),
    );
  }

  function draw() {
    const t = isoDay();
    if (t !== today) {
      if (day === today) day = t;
      if (month === today.slice(0, 7)) month = t.slice(0, 7);
      today = t;
    }
    if (!d().staff.length && !form) {
      form = null;
      return setChildren(box, k.warn, panel('Attendance and salary of your staff', h('div', { class: 'tk-col' }, h('div', null, 'Add each person once with their pay. After that it is one tap a day, and the salary of the month is worked out for you.'), row(button('Add staff', { variant: 'primary', icon: 'plus', size: 'lg', onClick: add })))), panel('Backup', k.backup()));
    }
    if (form) return setChildren(box, k.warn, formPanel());
    const bar = tabs([{ id: 'day', label: 'Attendance' }, { id: 'one', label: 'Person' }, { id: 'all', label: 'All salaries' }, { id: 'set', label: 'Staff and rules' }], { value: view, onChange: (v) => ((view = v as typeof view), (picked = ''), draw()) });
    const focus = document.activeElement instanceof HTMLElement && box.contains(document.activeElement) ? document.activeElement.getAttribute('aria-label') : null;
    setChildren(box, k.warn, bar, ...(view === 'day' ? dayView() : view === 'one' ? oneView() : view === 'all' ? allView() : setView()));
    // Keep the place for people who use a keyboard.
    if (focus) [...box.querySelectorAll<HTMLElement>('button[aria-label]')].find((x) => x.getAttribute('aria-label') === focus)?.focus({ preventScroll: true });
  }
  draw();
  root.append(stack(box));
  const onShow = () => !document.hidden && !form && isoDay() !== today && draw();
  document.addEventListener('visibilitychange', onShow);
  const end = () => (k.end(), document.removeEventListener('visibilitychange', onShow));
  ctx.signal.addEventListener('abort', end);
  return end;
};
export default mount;
