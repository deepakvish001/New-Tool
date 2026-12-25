/** The month's bill of the daily supply tracker: words for WhatsApp and a page for picture, PDF and print. */
import { fmt, money } from '../../lib/ui';
import type { Doc } from '../documents/_docs-studio';
import type { Surf, Txt } from '../documents/_docs-draw';
import { wrap } from '../documents/_docs-draw';
import { lastDay, type Bill, type Item } from './_supply-core';

export type Lang = 'en' | 'hi';
/** Paise to text: ₹1,848 or ₹99.50 */
export const rs = (p: number) => (p < 0 ? '-' : '') + (Math.abs(p) % 100 ? money(Math.abs(p) / 100, 'INR') : money(Math.abs(p) / 100, 'INR', 0).replace(/\.00$/, ''));
export const qty = (n: number) => fmt(n, 3, 'en-IN');
const loc = (l: Lang) => (l === 'hi' ? 'hi-IN' : 'en-GB');
export const monthName = (m: string, l: Lang) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString(loc(l), { month: 'long', year: 'numeric', timeZone: 'UTC' });
export const dayName = (d: string, l: Lang) => new Date(`${d}T00:00:00Z`).toLocaleDateString(loc(l), { day: 'numeric', month: l === 'hi' ? 'long' : 'short', timeZone: 'UTC' });

const W = {
  en: {
    until: (d: string) => `Counted until ${d}`, days: (n: number) => `${n} day${n === 1 ? '' : 's'}`, none: 'Not taken', off: 'Days off', month: 'Pay for the month', cut: (n: string) => `Cut for ${n} day${n === '1' ? '' : 's'} off`, more: 'Extra days', total: 'Total quantity',
    this: 'This month', before: 'Left from before', ahead: 'Paid ahead from before', paid: 'Paid', adv: 'Advance', pay: 'To pay', back: 'Paid ahead', all: 'All supplies', made: 'Made on Tuloza', nothing: 'Nothing this month', extra: 'Extra',
  },
  hi: {
    until: (d: string) => `${d} तक गिना गया`, days: (n: number) => `${n} दिन`, none: 'नहीं लिया', off: 'छुट्टी के दिन', month: 'महीने की तनख़्वाह', cut: (n: string) => `${n} दिन की छुट्टी के कटे`, more: 'अतिरिक्त दिन', total: 'कुल मात्रा',
    this: 'इस महीने का', before: 'पिछला बाकी', ahead: 'पहले से जमा', paid: 'दिया', adv: 'एडवांस', pay: 'देना है', back: 'ज़्यादा जमा', all: 'सारा हिसाब', made: 'Tuloza पर बनाया गया', nothing: 'इस महीने कुछ नहीं', extra: 'अलग से',
  },
};
export interface Row {
  label: string;
  value: string;
  strong?: boolean;
  /** Long quiet line below, without a value. */
  note?: boolean;
}
export function rows(i: Item, b: Bill, l: Lang): Row[] {
  const w = W[l];
  const out: Row[] = [];
  // The month is still running, so the bill is not final. A month to come has nothing to count yet.
  const cur = i.pay === 'day' && b.until.startsWith(b.month) && Number(b.until.slice(8)) < lastDay(b.month);
  if (i.pay === 'month') {
    if (b.monthly) out.push({ label: w.month, value: rs(b.monthly) });
    if (b.cut) out.push({ label: w.cut(qty(Math.max(0, b.off - i.leave))), value: `-${rs(b.cut)}` });
    for (const g of b.groups) out.push({ label: `${w.more}: ${qty(g.qty)}`, value: rs(g.amount) });
  } else for (const g of b.groups) out.push({ label: `${w.days(g.days)} × ${qty(g.qty)}${i.unit ? ` ${i.unit}` : ''} × ${rs(g.rate)}`, value: rs(g.amount) });
  for (const x of b.extras) out.push({ label: `${dayName(x.date, l)}: ${x.name || w.extra}`, value: rs(x.amount) });
  if (!out.length) out.push({ label: w.nothing, value: rs(0) });
  if (i.pay === 'day' && b.groups.length > 1) out.push({ label: `${w.total}: ${qty(b.quantity)}${i.unit ? ` ${i.unit}` : ''}`, value: '', note: true });
  if (b.none.length) out.push({ label: `${i.pay === 'month' ? w.off : w.none}: ${b.none.map((d) => Number(d.slice(8))).join(', ')}`, value: '', note: true });
  if (cur) out.push({ label: w.until(dayName(b.until, l)), value: '', note: true });
  if (b.before || b.pays.length) out.push({ label: w.this, value: rs(b.supply + b.extra), strong: true });
  if (b.before) out.push({ label: b.before > 0 ? w.before : w.ahead, value: rs(b.before) });
  for (const p of b.pays) out.push({ label: `${p.advance ? w.adv : w.paid}, ${dayName(p.date, l)}`, value: `-${rs(p.amount)}` });
  return out;
}
const sum = (b: Bill, l: Lang): [string, string] => (b.total < 0 ? [W[l].back, rs(-b.total)] : [W[l].pay, rs(b.total)]);

export function billText(i: Item, b: Bill, l: Lang): string {
  const [k, v] = sum(b, l);
  return [`*${i.name}, ${monthName(b.month, l)}*`, ...(i.person ? [i.person] : []), '', ...rows(i, b, l).map((r) => (r.value ? `${r.label} = ${r.value}` : r.label)), '', `*${k}: ${v}*`].join('\n');
}
export function allText(list: { i: Item; b: Bill }[], month: string, l: Lang): string {
  const total = list.reduce((a, x) => a + Math.max(0, x.b.total), 0);
  return [`*${W[l].all}, ${monthName(month, l)}*`, '', ...list.map(({ i, b }) => `${i.name}: ${b.total < 0 ? `${W[l].back} ${rs(-b.total)}` : rs(b.total)}`), '', `*${W[l].pay}: ${rs(total)}*`].join('\n');
}

const INK = '#5a2c00';
function sheet(title: string, sub: string, list: Row[], total: [string, string], l: Lang, file: string): Doc {
  const PW = 105;
  const L = 8;
  const R = PW - L;
  const base: Txt = { z: 9.5 };
  const lines = list.flatMap((r) => {
    const room = r.note ? R - L : R - L - 27;
    const parts = wrap(r.label, room, { ...base, z: r.note ? 8.5 : 9.5, b: r.strong });
    return parts.map((t, n) => ({ ...r, label: t, value: n ? '' : r.value, last: n === parts.length - 1 }));
  });
  const step = 6.2;
  // As long as the bill needs: it is mostly sent as a picture.
  const H = Math.max(100, 27 + lines.length * step + 31);
  const page = (s: Surf) => {
    s.rect(0, 0, PW, 20, { fill: '#ffe9d6' });
    s.text(title, L, 9.5, { z: 15, b: true, c: INK, max: R - L });
    s.text(sub, L, 15.8, { z: 9.5, c: INK, max: R - L });
    let y = 27;
    for (const r of lines) {
      s.text(r.label, L, y, { z: r.note ? 8.5 : 9.5, b: r.strong, c: r.note ? '#6a7880' : '#22303a' });
      if (r.value) s.text(r.value, R, y, { z: 9.5, b: r.strong, al: 'r', max: 26 });
      if (r.last) s.line(L, y + 2, R, y + 2, '#e3e8eb', 0.15);
      y += step;
    }
    y = Math.max(y + 1, H - 28);
    s.rect(L, y, R - L, 14, { fill: '#ffe9d6', r: 3 });
    s.text(total[0], L + 4, y + 9, { z: 12, b: true, c: INK, max: 36 });
    s.text(total[1], R - 4, y + 9.4, { z: 16, b: true, c: INK, al: 'r', max: 42 });
    s.text(W[l].made, L, H - 5, { z: 7, c: '#7b8890' });
  };
  return { w: PW, h: H, file, pages: [page] };
}
export const billDoc = (i: Item, b: Bill, l: Lang): Doc => sheet(i.name, [monthName(b.month, l), i.person].filter(Boolean).join(', '), rows(i, b, l), sum(b, l), l, `hisab-${b.month}`);
export const allDoc = (list: { i: Item; b: Bill }[], month: string, l: Lang): Doc =>
  sheet(W[l].all, monthName(month, l), list.map(({ i, b }) => ({ label: b.total < 0 ? `${i.name} (${W[l].back})` : i.name, value: rs(Math.abs(b.total)) })), [W[l].pay, rs(list.reduce((a, x) => a + Math.max(0, x.b.total), 0))], l, `hisab-${month}`);
