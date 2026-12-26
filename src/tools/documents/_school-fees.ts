/** Fee receipts: what is stored, the sums and the drawing. Money is in paise. */
import type { Doc } from './_docs-studio';
import { safeName } from './_docs-studio';
import { PT, on, shade, tint, tw, wrap, type Surf, type Txt } from './_docs-draw';
import { rupeesInWords } from '../india/_words';
import { onGround } from './_school-draw';
import { monthName, numberIn, okDate, okMonth, showDate, str, type AnyReceipt, type Profile, type School } from './_school-core';

export type Mode = 'cash' | 'upi' | 'bank' | 'cheque' | 'card';
export const MODES: Mode[] = ['cash', 'upi', 'bank', 'cheque', 'card'];
export interface Head {
  name: string;
  /** For one month when monthly, otherwise once. */
  rate: number;
  monthly: boolean;
}
export interface Receipt extends AnyReceipt {
  /** Counter inside the prefix. */
  n: number;
  prefix: string;
  date: string;
  /** Student in the list, or '' for a typed name. */
  pid: string;
  name: string;
  cls: string;
  roll: string;
  adm: string;
  father: string;
  phone: string;
  months: string[];
  heads: Head[];
  late: number;
  disc: number;
  /** To pay from earlier; below zero = paid in advance. */
  due: number;
  /** The part of due that no earlier receipt explains. */
  adj: number;
  paid: number;
  mode: Mode;
  ref: string;
  note: string;
  cancelled: boolean;
}
const paise = (v: unknown, lo = 0) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= 1e11 ? Math.round(v) : 0);
export const toPaise = (t: string): number => {
  const n = numberIn(t);
  return Number.isFinite(n) ? Math.round(n * 100 + (n < 0 ? -1e-6 : 1e-6)) : NaN;
};
export const cleanHeads = (x: any): Head[] => (Array.isArray(x) ? x : []).slice(0, 14).map((h: any) => ({ name: str(h?.name, 60), rate: paise(h?.rate), monthly: h?.monthly === true }));
export function cleanReceipts(x: any[]): Receipt[] {
  const seen = new Set<string>();
  return x.flatMap((r): Receipt[] => {
    const id = str(r?.id, 40);
    const no = str(r?.no, 40);
    if (!id || !no || seen.has(id) || !okDate(r.date)) return [];
    seen.add(id);
    return [{
      id, no, n: Number.isInteger(r.n) ? r.n : 0, prefix: str(r.prefix, 20), date: r.date, pid: str(r.pid, 40), name: str(r.name), cls: str(r.cls, 60), roll: str(r.roll, 40), adm: str(r.adm, 40), father: str(r.father), phone: str(r.phone, 40),
      months: (Array.isArray(r.months) ? r.months : []).filter(okMonth).slice(0, 24), heads: cleanHeads(r.heads), late: paise(r.late), disc: paise(r.disc), due: paise(r.due, -1e11), adj: paise(r.adj, -1e11), paid: paise(r.paid),
      mode: MODES.includes(r.mode) ? r.mode : 'cash', ref: str(r.ref, 60), note: str(r.note, 200), cancelled: r.cancelled === true,
    }];
  }).sort((a, b) => (a.date === b.date ? b.n - a.n : a.date < b.date ? 1 : -1));
}
export const amountOf = (h: Head, months: number) => h.rate * (h.monthly ? Math.max(1, months) : 1);
export const feesOf = (r: Pick<Receipt, 'heads' | 'months'>) => r.heads.reduce((a, h) => a + amountOf(h, r.months.length), 0);
/** Fees of this receipt with late fee and discount. */
export const chargeOf = (r: Pick<Receipt, 'heads' | 'months' | 'late' | 'disc'>) => feesOf(r) + r.late - r.disc;
export const toPay = (r: Pick<Receipt, 'heads' | 'months' | 'late' | 'disc' | 'due'>) => chargeOf(r) + r.due;
export const balanceOf = (r: Receipt) => toPay(r) - r.paid;
const key = (r: Pick<Receipt, 'pid' | 'name' | 'cls'>) => r.pid || `${r.name}|${r.cls}`.toLowerCase().replace(/\s+/g, ' ').trim();
export interface Owing {
  key: string;
  last: Receipt;
  amount: number;
}
/** What everybody owes after all receipts that were not cancelled. */
export function ledger(list: Receipt[]): Map<string, Owing> {
  const out = new Map<string, Owing>();
  // The list has the newest first.
  for (const r of list) {
    if (r.cancelled) continue;
    const k = key(r);
    const o = out.get(k) ?? { key: k, last: r, amount: 0 };
    o.amount += r.adj + chargeOf(r) - r.paid;
    out.set(k, o);
  }
  return out;
}
export const owedBy = (list: Receipt[], r: Pick<Receipt, 'pid' | 'name' | 'cls'>) => ledger(list).get(key(r))?.amount ?? 0;
export const monthsPaid = (list: Receipt[], r: Pick<Receipt, 'pid' | 'name' | 'cls'>) => new Set(list.filter((x) => !x.cancelled && key(x) === key(r)).flatMap((x) => x.months));
export const numberFor = (prefix: string, n: number) => `${prefix}${String(n).padStart(4, '0')}`;
export const nextNumber = (list: Receipt[], prefix: string, start: number) => Math.max(start, ...list.filter((r) => r.prefix === prefix).map((r) => r.n + 1));

export const rs = (p: number) => (p < 0 ? '-' : '') + (Math.abs(p) / 100).toLocaleString('en-IN', p % 100 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : {});
/** "-Rs 100", "₹2,000" */
export const cash = (p: number, sign = 'Rs ') => `${p < 0 ? '-' : ''}${sign}${rs(Math.abs(p))}`;
export type Lang = 'en' | 'hi' | 'both';
const W: Record<string, [string, string]> = {
  title: ['Fee receipt', 'शुल्क रसीद'], no: ['Receipt no.', 'रसीद सं.'], date: ['Date', 'दिनांक'], name: ['Name', 'नाम'], father: ["Father's name", 'पिता का नाम'], cls: ['Class', 'कक्षा'], roll: ['Roll no.', 'रोल नं.'], adm: ['Admission no.', 'प्रवेश सं.'], months: ['Fees for', 'किस महीने का'],
  head: ['Details', 'विवरण'], amount: ['Amount (Rs)', 'राशि (रु)'], total: ['Total', 'कुल'], late: ['Late fee', 'विलंब शुल्क'], disc: ['Discount', 'छूट'], due: ['Earlier due', 'पिछला बकाया'], adv: ['Paid in advance', 'पहले का जमा'], pay: ['To pay', 'कुल देय'], paid: ['Paid', 'जमा किया'], bal: ['Balance due', 'बाकी राशि'], left: ['Advance left', 'अग्रिम जमा'],
  by: ['Paid by', 'भुगतान'], cash: ['Cash', 'नकद'], upi: ['UPI', 'UPI'], bank: ['Bank transfer', 'बैंक ट्रांसफ़र'], cheque: ['Cheque', 'चेक'], card: ['Card', 'कार्ड'],
  parent: ['Parent copy', 'अभिभावक प्रति'], school: ['School copy', 'स्कूल प्रति'], sign: ['Signature of the cashier', 'प्राप्तकर्ता के हस्ताक्षर'], session: ['Session', 'सत्र'], cancelled: ['CANCELLED', 'रद्द'], stamp: ['Revenue stamp', 'रसीदी टिकट'], code: ['School no.', 'स्कूल सं.'], phone: ['Phone', 'फ़ोन'],
};
export const say = (k: string, lang: Lang) => (lang === 'en' ? W[k][0] : lang === 'hi' ? W[k][1] : W[k][0] === W[k][1] ? W[k][0] : `${W[k][0]} / ${W[k][1]}`);
export const words = (p: number, hi: boolean) => rupeesInWords((p / 100).toFixed(2), { lang: hi ? 'hi' : 'en' });
/** "April, May 2026" */
export const monthsText = (m: string[], hi: boolean) => {
  const s = [...m].sort();
  return s.map((x, i) => (s[i + 1]?.slice(0, 4) === x.slice(0, 4) ? monthName(x, hi).replace(/\s*\d{4}$/, '') : monthName(x, hi))).join(', ');
};
const INK = '#1b1b21';
const GREY = '#5c5c67';

export interface FeeStyle {
  look: string;
  lang: Lang;
  colour: string;
  paper: 'a4' | 'half' | 'slip';
  /** Both copies or only the one for the parent. */
  copies: 'both' | 'parent';
  stamp: boolean;
  foot: string;
}
type Copy = 'parent' | 'school' | '';

function sums(r: Receipt): [string, number, boolean?][] {
  const b = balanceOf(r);
  return ([
    ['total', feesOf(r)], r.late && ['late', r.late], r.disc && ['disc', -r.disc], r.due > 0 ? ['due', r.due] : r.due < 0 && ['adv', r.due], (r.late || r.disc || r.due) && ['pay', toPay(r)], ['paid', r.paid, true], [b < 0 ? 'left' : 'bal', Math.abs(b)],
  ] as ([string, number, boolean?] | false | 0)[]).filter(Boolean) as [string, number, boolean?][];
}
const lineName = (h: Head, months: number) => (h.monthly && months > 1 ? `${h.name} (${months} x ${rs(h.rate)})` : h.name);

/** One receipt in a box of the size of half an A4 sheet. */
function drawHalf(s: Surf, r: Receipt, copy: Copy, f: Profile, school: School, st: FeeStyle) {
  const { w: PW, h: PH } = s;
  const M = 11;
  const w = PW - 2 * M;
  const c = st.colour;
  const t = (k: string) => say(k, st.lang);
  const word = on(c) === '#ffffff' ? c : shade(c, 0.5);
  const paint = (S: Surf | null, k: number): number => {
    const tx = (v: string, x: number, y: number, e: Txt, ground = '') => {
      const q = { c: INK, ...e, z: (e.z ?? 10) * k };
      if (!S || !v) return;
      if (ground) onGround(S, v, x, y, q, ground);
      else S.text(v, x, y, q);
    };
    const band = st.look === 'band';
    const ground = band ? c : '';
    const ink = band ? on(c) : word;
    const hh = 23 * k;
    if (band) S?.rect(-1, -1, PW + 2, hh + 1, { fill: c });
    if (st.look === 'frame') S?.rect(6, 5, PW - 12, PH - 10, { stroke: c, lw: 0.5 });
    const top = band ? 0 : st.look === 'frame' ? 7 : 5;
    const lh = 16 * k;
    let x0 = M;
    if (school.logo) {
      if (band) S?.rect(M - 1, (hh - lh) / 2 - 1, lh + 2, lh + 2, { fill: '#ffffff', r: 1.5 });
      S?.img(school.logo, M, top + (hh - lh) / 2, lh, lh, { fit: 'contain' });
      x0 = M + lh + 4;
    }
    const rw = 52 * k;
    const nw = PW - M - rw - x0 - 3;
    const adr = wrap([f.address.replace(/\s*\n\s*/g, ', '), f.phone, f.web].filter((x) => x.trim()).join(', '), nw, { z: 8.6 * k }).slice(0, 2);
    tx(f.name, x0, top + (adr.length > 1 ? 8.6 : 10.4) * k, { b: true, z: 15, c: ink, max: nw }, ground);
    adr.forEach((l, i) => tx(l, x0, top + ((adr.length > 1 ? 13.2 : 15.4) + i * 4) * k, { z: 8.6, c: band ? ink : GREY }, ground));
    tx(t('title'), PW - M, top + 9.6 * k, { b: true, z: 13, al: 'r', c: ink, max: rw }, ground);
    const sub = [copy && t(copy), f.session.trim() && `${t('session')} ${f.session.trim()}`].filter(Boolean) as string[];
    sub.forEach((l, i) => tx(l, PW - M, top + (14.4 + i * 4.4) * k, { z: 8.8, al: 'r', c: band ? ink : GREY, max: rw }, ground));
    let y = top + hh + (band ? 3 : 0) * k;
    if (!band) S?.rect(M, y, w, 0.5, { fill: c }), (y += 2.4 * k);

    // ---- who
    const info = ([['no', r.no], ['date', showDate(r.date)], ['name', r.name], ['father', r.father], ['cls', r.cls], ['roll', r.roll], ['adm', r.adm]] as [string, string][]).filter((x) => x[1].trim());
    const rh = 5.7 * k;
    const lab = (st.lang === 'both' ? 0.46 : 0.31) * (w / 2);
    let at = 0;
    for (const [a, v] of info) {
      // A long name gets a line of its own rather than tiny letters.
      const long = tw(v, { z: 10 * k, b: true }) > (w / 2 - lab - 3) * 1.2;
      if (long && at % 2) at++;
      const x = M + (at % 2) * (w / 2);
      const yy = y + Math.floor(at / 2) * rh + 4 * k;
      tx(t(a), x, yy, { z: 8.8, c: GREY, max: lab - 2 });
      tx(v, x + lab, yy, { z: 10, b: true, max: (long ? w : w / 2) - lab - 3 });
      at += long ? 2 : 1;
    }
    y += Math.ceil(at / 2) * rh;
    if (r.months.length) {
      const l = wrap(monthsText(r.months, st.lang === 'hi'), w - lab, { z: 10 * k, b: true }).slice(0, 2);
      tx(t('months'), M, y + 4 * k, { z: 8.8, c: GREY, max: lab - 2 });
      l.forEach((v, i) => tx(v, M + lab, y + (4 + i * 4.6) * k, { z: 10, b: true }));
      y += rh + (l.length - 1) * 4.6 * k;
    }
    y += 2.6 * k;

    // ---- fees on the left, sums on the right
    const lw = w * 0.56;
    const gap = 5;
    const row = 5.9 * k;
    const y0 = y;
    S?.rect(M, y, lw, row + 0.6 * k, { fill: tint(c, 0.85) });
    tx(t('head'), M + 2.5, y + 4.3 * k, { b: true, z: 9.4, max: lw * 0.6 });
    tx(t('amount'), M + lw - 2.5, y + 4.3 * k, { b: true, z: 9.4, al: 'r', max: lw * 0.36 });
    y += row + 0.6 * k;
    for (const h of r.heads) {
      tx(lineName(h, r.months.length), M + 2.5, y + 4.2 * k, { z: 9.8, max: lw - 32 * k });
      tx(rs(amountOf(h, r.months.length)), M + lw - 2.5, y + 4.2 * k, { z: 9.8, al: 'r' });
      y += row;
      S?.line(M, y, M + lw, y, '#dcdce3', 0.15);
    }
    if (st.look === 'frame') S?.rect(M, y0, lw, y - y0, { stroke: '#a3a3ad', lw: 0.2 });
    const left = y;
    const sx = M + lw + gap;
    const sw = w - lw - gap;
    y = y0;
    for (const [a, v, strong] of sums(r)) {
      if (strong) S?.rect(sx, y, sw, row + 1.4 * k, { fill: band ? c : tint(c, 0.8) });
      const g = strong ? (band ? c : '') : '';
      const e: Txt = { z: strong ? 11.5 : 9.8, b: strong || a === 'pay', c: strong && band ? on(c) : INK };
      const yy = y + (strong ? 5 : 4.2) * k;
      tx(t(a), sx + 2.5, yy, { ...e, max: sw * 0.55 }, g);
      tx((strong ? 'Rs ' : '') + rs(v), sx + sw - 2.5, yy, { ...e, al: 'r', max: sw * 0.42 }, g);
      y += strong ? row + 1.4 * k : row;
      if (!strong) S?.line(sx, y, sx + sw, y, '#dcdce3', 0.15);
    }
    y = Math.max(left, y) + 3 * k;
    // ---- words, payment, note
    for (const v of [st.lang !== 'hi' && words(r.paid, false), st.lang !== 'en' && words(r.paid, true)].filter(Boolean) as string[]) for (const l of wrap(v, w, { z: 9.6 * k, i: true })) tx(l, M, y + 3.6 * k, { z: 9.6, i: true }), (y += 4.8 * k);
    tx(`${t('by')}: ${[t(r.mode), r.ref.trim()].filter(Boolean).join(', ')}`, M, y + 3.8 * k, { z: 9.4, c: GREY, max: w - 60 });
    y += 5 * k;
    for (const n of [r.note, st.foot]) if (n.trim()) for (const l of wrap(n, w - 62, { z: 8.8 * k }).slice(0, 3)) tx(l, M, y + 3.6 * k, { z: 8.8, c: GREY }), (y += 4.3 * k);
    return y;
  };
  const bottom = PH - (st.look === 'frame' ? 8 : 6);
  // The signature stands at the right below the payment line, so it needs room of its own.
  let k = 1.08;
  while (paint(null, k) + 9 > bottom && k > 0.45) k -= 0.02;
  paint(s, k);
  if (st.stamp) {
    s.rect(PW - M - 62 - 24, bottom - 20, 20, 17, { stroke: '#a3a3ad', lw: 0.2, dash: [1, 0.8] });
    wrap(t('stamp'), 18, { z: 7 }).forEach((l, i) => s.text(l, PW - M - 62 - 14, bottom - 12.4 + i * 3.2, { z: 7, al: 'c', c: '#8a8a94' }));
  }
  if (school.sign) s.img(school.sign, PW - M - 50, bottom - 15.5, 42, 10.5, { fit: 'contain' });
  s.line(PW - M - 56, bottom - 4.4, PW - M, bottom - 4.4, GREY, 0.25);
  s.text(t('sign'), PW - M - 28, bottom - 0.6, { z: 8.4, al: 'c', c: GREY, max: 56 });
  if (r.cancelled) s.text(t('cancelled'), PW / 2 - 14, PH / 2 + 26, { z: 54, b: true, c: '#c22a2a', alpha: 0.3, ang: 20, al: 'c', max: 150 });
}

/** A narrow slip for a small printer. Returns the height; draws when a surface is given. */
function drawSlip(S: Surf | null, W0: number, r: Receipt, copy: Copy, f: Profile, school: School, st: FeeStyle): number {
  const M = 4;
  const w = W0 - 2 * M;
  const t = (k: string) => say(k, st.lang);
  let y = 4;
  const mid = (v: string, o: Txt) => {
    for (const l of wrap(v, w, o)) S?.text(l, W0 / 2, y + (o.z ?? 9) * PT, { c: '#000000', al: 'c', ...o }), (y += (o.z ?? 9) * PT * 1.36);
  };
  const pair = (a: string, b: string, o: Txt = {}) => {
    const q: Txt = { z: 8.6, c: '#000000', ...o };
    const right = tw(b, q);
    const la = wrap(a, Math.max(18, w - right - 3), q);
    S?.text(b, W0 - M, y + 3.3, { ...q, al: 'r', max: w * 0.72 });
    la.forEach((l) => (S?.text(l, M, y + 3.3, q), (y += 4.5)));
  };
  const rule = () => ((y += 1), S?.line(M, y, W0 - M, y, '#000000', 0.2, [1, 0.8]), (y += 1.2));
  if (school.logo) S?.img(school.logo, W0 / 2 - 7, y, 14, 14, { fit: 'contain' }), (y += 15.5);
  mid(f.name, { z: 11, b: true });
  if (f.address.trim()) mid(f.address.replace(/\s*\n\s*/g, ', '), { z: 7.8 });
  if (f.phone.trim()) mid(f.phone, { z: 7.8 });
  rule();
  mid(t('title') + (copy ? ` (${t(copy)})` : ''), { z: 9.6, b: true });
  pair(t('no'), r.no, { b: true });
  pair(t('date'), showDate(r.date));
  for (const [a, v] of [['name', r.name], ['father', r.father], ['cls', r.cls], ['roll', r.roll], ['adm', r.adm]] as const) if (v.trim()) pair(t(a), v);
  if (r.months.length) {
    const v = monthsText(r.months, st.lang === 'hi');
    if (tw(v, { z: 8.6 }) < w * 0.6) pair(t('months'), v);
    else {
      pair(`${t('months')}:`, '');
      for (const l of wrap(v, w - 3, { z: 8.6 })) S?.text(l, M + 3, y + 3.3, { z: 8.6, c: '#000000' }), (y += 4.5);
    }
  }
  rule();
  for (const h of r.heads) pair(lineName(h, r.months.length), rs(amountOf(h, r.months.length)));
  rule();
  for (const [a, v, strong] of sums(r)) pair(t(a), (strong ? 'Rs ' : '') + rs(v), strong ? { b: true, z: 10.4 } : {});
  rule();
  for (const v of [st.lang !== 'hi' && words(r.paid, false), st.lang !== 'en' && words(r.paid, true)].filter(Boolean) as string[]) for (const l of wrap(v, w, { z: 8 })) S?.text(l, M, y + 3.1, { z: 8, c: '#000000' }), (y += 4.1);
  pair(`${t('by')}: ${[t(r.mode), r.ref.trim()].filter(Boolean).join(', ')}`, '');
  for (const n of [r.note, st.foot]) if (n.trim()) for (const l of wrap(n, w, { z: 7.8 }).slice(0, 4)) S?.text(l, M, y + 3, { z: 7.8, c: '#000000' }), (y += 4);
  y += 11;
  S?.line(W0 - M - 38, y, W0 - M, y, '#000000', 0.2);
  S?.text(t('sign'), W0 - M - 19, y + 3.4, { z: 7.4, al: 'c', c: '#000000', max: 38 });
  if (r.cancelled) S?.text(t('cancelled'), W0 / 2, y * 0.6, { z: 28, b: true, c: '#000000', alpha: 0.25, ang: 30, al: 'c', max: w });
  return y + 7;
}

export function feeDoc(list: Receipt[], f: Profile, school: School, st: FeeStyle): Doc {
  const file = safeName(list.length === 1 ? `fee receipt ${list[0].no} ${list[0].name}` : `fee receipts ${list.length}`, 'fee-receipt');
  const nameOf = (r: Receipt) => safeName(`${r.no} ${r.name}`, r.no);
  const both = st.copies === 'both';
  if (st.paper === 'slip') {
    const W0 = 80;
    const jobs = list.flatMap((r) => (both ? (['parent', 'school'] as Copy[]) : ([''] as Copy[])).map((c) => ({ r, c })));
    const h = Math.ceil(Math.max(...jobs.map((j) => drawSlip(null, W0, j.r, j.c, f, school, st))));
    return { w: W0, h: Math.max(h, W0 + 1), file, pages: jobs.map((j) => (s: Surf) => void drawSlip(s, W0, j.r, j.c, f, school, st)), names: jobs.map((j) => `${nameOf(j.r)}${j.c === 'school' ? ' school' : ''}`) };
  }
  const jobs = list.flatMap((r) => (both ? (['parent', 'school'] as Copy[]) : (['parent'] as Copy[])).map((c) => ({ r, c })));
  if (st.paper === 'half') return { w: 210, h: 148.5, file, pages: jobs.map((j) => (s: Surf) => drawHalf(s, j.r, j.c, f, school, st)), names: jobs.map((j) => `${nameOf(j.r)}${j.c === 'school' ? ' school' : ''}`) };
  const pages = Array.from({ length: Math.ceil(jobs.length / 2) }, (_, i) => (s: Surf) => {
    jobs.slice(i * 2, i * 2 + 2).forEach((j, n) => s.sub(0, n * 148.5, 210, 148.5, (z) => drawHalf(z, j.r, j.c, f, school, st)));
    s.line(4, 148.5, 206, 148.5, '#a3a3ad', 0.15, [2, 1.6]);
  });
  return { w: 210, h: 297, file, pages, ...(both && list.length > 1 ? { names: list.map(nameOf) } : {}) };
}
/** For a message to the parent. */
export function receiptText(r: Receipt, f: Profile, hi: boolean): string {
  const t = (k: string) => say(k, hi ? 'hi' : 'en');
  const b = balanceOf(r);
  return [
    f.name, `${t('title')}: ${r.no}, ${showDate(r.date)}`, `${t('name')}: ${r.name}${r.cls ? `, ${t('cls')} ${r.cls}` : ''}`, r.months.length ? `${t('months')}: ${monthsText(r.months, hi)}` : '', '',
    ...r.heads.map((h) => `${lineName(h, r.months.length)}: ${rs(amountOf(h, r.months.length))}`), ...sums(r).filter((x) => x[0] !== 'bal' && x[0] !== 'left').map(([a, v]) => `${t(a)}: ${cash(v)}`), `${t(b < 0 ? 'left' : 'bal')}: ${cash(Math.abs(b))}`, `${t('by')}: ${t(r.mode)}`,
    r.cancelled ? t('cancelled') : '',
  ].filter((x, i) => x || i === 4).join('\n');
}
export const receiptRows = (list: Receipt[]): (string | number)[][] => [
  ['Receipt no', 'Date', 'Name', 'Class', 'Roll no', 'Admission no', 'Father', 'Phone', 'Months', 'Details', 'Fees', 'Late fee', 'Discount', 'Earlier due', 'To pay', 'Paid', 'Balance', 'Paid by', 'Reference', 'Note', 'Status'],
  ...list.map((r) => [r.no, showDate(r.date), r.name, r.cls, r.roll, r.adm, r.father, r.phone, monthsText(r.months, false), r.heads.map((h) => `${h.name} ${amountOf(h, r.months.length) / 100}`).join('; '), feesOf(r) / 100, r.late / 100, r.disc / 100, r.due / 100, toPay(r) / 100, r.paid / 100, balanceOf(r) / 100, W[r.mode][0], r.ref, r.note, r.cancelled ? 'Cancelled' : '']),
];
