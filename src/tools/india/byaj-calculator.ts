/** Byaj calculator: "2 rupaye saikda", simple or compound, date to date, with part payments and a slip. */
import {
  h, stack, sideLayout, panel, button, busy, field, input, notice, persisted, row, segmented, select, setChildren, statGrid, table, toast, copyText, downloadBlob, money, fmt, debounce,
} from '../../lib/ui';
import type { ToolMount } from '../types';
import { injectStyle } from '../utilities/_kit';
import { makePdf, isoToday, type Doc } from '../documents/_docs-studio';
import { loadFonts, type Surf } from '../documents/_docs-draw';
import { waLink } from '../business/_kit-shop-core';
import { inHindi } from './_cards-open';
import { pageJpg, printDoc } from './_cards-print';
import { plusMonths, utc, work, type Entry, type Line, type Loan, type RateKind, type Rest, type Result } from './_cards-byaj';

injectStyle(
  'byaj',
  `
.bj-rate{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.35fr);gap:8px;align-items:center}
.bj-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.bj .tk-seg{display:flex}
.bj .tk-seg button{flex:1 1 auto}
@media (max-width:700px){.bj .tk-btn{min-height:44px}}
.bj .tk-col>div:empty,.bj .tk-hint:empty{display:none}
.bj-same{padding:9px 13px;border-radius:12px;background:var(--tint);color:var(--ink);font-weight:600;line-height:1.35}
.bj-entry{display:grid;grid-template-columns:minmax(134px,1.2fr) minmax(0,1fr) 44px;gap:8px;padding:10px;border-radius:14px;background:var(--card)}
.bj-entry .tk-select{grid-column:1/3}
.bj-table td:nth-child(n+3),.bj-table th:nth-child(n+3){text-align:right}
.bj-table .tk-table td{vertical-align:top}
.bj-text{white-space:pre-wrap;overflow-wrap:anywhere;padding:14px 16px;border-radius:16px;background:var(--field);line-height:1.5;font-size:.97rem}
`,
);

const RESTS: { value: string; label: string }[] = [
  { value: '12', label: 'Every year' },
  { value: '6', label: 'Every 6 months' },
  { value: '3', label: 'Every 3 months' },
  { value: '1', label: 'Every month' },
];
interface Saved {
  amount: string;
  rate: string;
  rateKind: RateKind;
  compound: boolean;
  rest: string;
  from: string;
  to: string;
  count: '30' | '365';
  entries: { date: string; kind: Entry['kind']; amount: string }[];
  giver: string;
  taker: string;
  lang: 'en' | 'hi';
  /** The day on which this was saved. */
  day: string;
}
/** "1,00,000" and "₹ 2.50" are numbers too. */
export const parseAmount = (s: string): number => {
  const t = s.replace(/[₹,\s]/g, '').replace(/[०-९]/g, (c) => String(c.charCodeAt(0) - 0x966));
  return /^\d*\.?\d*$/.test(t) && /\d/.test(t) ? Number(t) : NaN;
};
const rs = (n: number) => (Number.isInteger(n) ? money(n, 'INR', 0) : money(n, 'INR')).replace(/\.00$/, '');

// ---------------------------------------------------------------------------
// Words of the slip, in the language chosen for it
// ---------------------------------------------------------------------------
const W = {
  en: {
    title: 'Interest account', giver: 'Given by', taker: 'Taken by', amount: 'Amount given', rate: 'Rate', from: 'From', to: 'To', time: 'Time', interest: 'Interest', paid: 'Paid so far', more: 'Given later', total: 'Total to pay', back: 'Paid too much',
    left: 'Amount left', due: 'Interest left', date: 'Date', what: 'What', bal: 'Left', money: 'Money', simple: 'Simple interest', note: 'Made on Tuloza. Check the sums before you pay.', sign: 'Signature',
    saikda: (r: string) => `${r} rupees for each 100 a month`, year: (r: string) => `${r}% a year`,
    rest: { 12: 'compound, added every year', 6: 'compound, added every 6 months', 3: 'compound, added every 3 months', 1: 'compound, added every month' } as Record<number, string>,
    lines: { start: 'Money given', paid: 'Paid', given: 'More money given', added: 'Interest added', end: 'Until this date' } as Record<Line['what'], string>,
    time2: (y: number, m: number, d: number) => [y && `${y} year${y > 1 ? 's' : ''}`, m && `${m} month${m > 1 ? 's' : ''}`, (d || (!y && !m)) && `${d} day${d === 1 ? '' : 's'}`].filter(Boolean).join(' '),
    days: (n: number) => `${fmt(n, 0, 'en-IN')} days`,
  },
  hi: {
    title: 'ब्याज का हिसाब', giver: 'देने वाला', taker: 'लेने वाला', amount: 'दी गई रकम', rate: 'ब्याज दर', from: 'कब से', to: 'कब तक', time: 'समय', interest: 'ब्याज', paid: 'अब तक चुकाया', more: 'बाद में और दिया', total: 'कुल देना है', back: 'ज़्यादा चुका दिया',
    left: 'बाकी मूलधन', due: 'बाकी ब्याज', date: 'तारीख', what: 'क्या हुआ', bal: 'बाकी', money: 'रकम', simple: 'साधारण (मूल) ब्याज', note: 'Tuloza पर बनाया गया। पैसे देने से पहले हिसाब जाँच लें।', sign: 'हस्ताक्षर',
    saikda: (r: string) => `${r} रुपये सैकड़ा महीना`, year: (r: string) => `${r}% सालाना`,
    rest: { 12: 'चक्रवृद्धि, हर साल जुड़ता है', 6: 'चक्रवृद्धि, हर 6 महीने जुड़ता है', 3: 'चक्रवृद्धि, हर 3 महीने जुड़ता है', 1: 'चक्रवृद्धि, हर महीने जुड़ता है' } as Record<number, string>,
    lines: { start: 'पैसे दिए', paid: 'चुकाया', given: 'और पैसे दिए', added: 'ब्याज मूलधन में जुड़ा', end: 'यहाँ तक' } as Record<Line['what'], string>,
    time2: (y: number, m: number, d: number) => [y && `${y} साल`, m && (m === 1 ? '1 महीना' : `${m} महीने`), (d || (!y && !m)) && `${d} दिन`].filter(Boolean).join(' '),
    days: (n: number) => `${fmt(n, 0, 'en-IN')} दिन`,
  },
};
type Lang = keyof typeof W;
const day = (iso: string, lang: Lang) => new Date(utc(iso)).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-GB', { day: 'numeric', month: lang === 'hi' ? 'long' : 'short', year: 'numeric', timeZone: 'UTC' });
const spell = (l: Loan, r: Result, lang: Lang) => (l.count === '365' ? W[lang].days(r.realDays) : W[lang].time2(Math.floor(r.months / 12), r.months % 12, r.days));
const rateWords = (l: Loan, lang: Lang) => (l.rateKind === 'saikda' ? `${W[lang].saikda(fmt(l.rate, 3))} (${W[lang].year(fmt(l.rate * 12, 3))})` : W[lang].year(fmt(l.rate, 3)));

function facts(l: Loan, r: Result, s: Saved): [string, string][] {
  const w = W[s.lang];
  return ([
    s.giver.trim() && [w.giver, s.giver.trim()],
    s.taker.trim() && [w.taker, s.taker.trim()],
    [w.amount, rs(l.amount)],
    [w.rate, rateWords(l, s.lang)],
    ['', l.rest ? w.rest[l.rest] : w.simple],
    [w.from, day(l.from, s.lang)],
    [w.to, day(l.to, s.lang)],
    [w.time, spell(l, r, s.lang)],
    r.given > l.amount && [w.more, rs(r.given - l.amount)],
    [w.interest, rs(r.interest)],
    r.paid > 0 && [w.paid, rs(r.paid)],
  ] as ([string, string] | false | '')[]).filter((x): x is [string, string] => !!x);
}
function message(l: Loan, r: Result, s: Saved): string {
  const w = W[s.lang];
  const out = [`*${w.title}*`];
  for (const [k, v] of facts(l, r, s)) out.push(k ? `${k}: ${v}` : v);
  const moves = r.lines.filter((x) => x.what === 'paid' || x.what === 'given');
  if (moves.length) out.push('', ...moves.map((m) => `${day(m.date, s.lang)}: ${w.lines[m.what]} ${rs(m.money)}`), '');
  if (r.paid > 0 && r.total > 0) out.push(`${w.left}: ${rs(r.amount)}`, `${w.due}: ${rs(r.due)}`);
  out.push(`*${w.total}: ${rs(r.total)}*`);
  if (r.extra) out.push(`${w.back}: ${rs(r.extra)}`);
  return out.join('\n');
}
/** `long`: everything on one page as tall as it needs, for a picture. */
function slip(l: Loan, r: Result, s: Saved, long = false): Doc {
  const w = W[s.lang];
  const PW = 148;
  const L = 13;
  const R = PW - L;
  let rows = r.lines.filter((x) => x.what !== 'start');
  // A picture of hundreds of lines can not be read: leave out the steps at which interest was added.
  if (long && rows.length > 100) rows = rows.filter((x) => x.what !== 'added').slice(-100);
  const showRows = rows.length > 1;
  const pages: ((p: Surf) => void)[] = [];
  const list = facts(l, r, s);
  const headH = 26 + list.length * 7;
  const PH = long ? Math.max(210, headH + 70 + rows.length * 6.4) : 210;
  const first = long ? rows.length : Math.max(0, Math.floor((PH - headH - 62) / 6.4));
  const parts: Line[][] = showRows ? [rows.slice(0, first)] : [[]];
  if (showRows) for (let i = first; i < rows.length; i += 26) parts.push(rows.slice(i, i + 26));
  // The total needs room below the last rows.
  if (!long && parts.length > 1 && parts[parts.length - 1].length > 20) parts.push([]);
  const sums = (p: Surf, y: number) => {
    p.rect(L, y, R - L, 17, { fill: '#fdf1dc', r: 3 });
    p.text(w.total, L + 5, y + 10.8, { z: 13, b: true, c: '#4a3000' });
    p.text(rs(r.total), R - 5, y + 11.2, { z: 17, b: true, c: '#4a3000', al: 'r', max: 70 });
    if (r.extra) p.text(`${w.back}: ${rs(r.extra)}`, L, y + 23, { z: 9.5 });
    else if (r.paid > 0 && r.total > 0) p.text(`${w.left}: ${rs(r.amount)}, ${w.due}: ${rs(r.due)}`, L, y + 23, { z: 9.5, max: R - L });
  };
  const grid = (p: Surf, y: number, part: Line[]) => {
    const cols = [L + 2, L + 26, R - 54, R - 28, R - 2];
    p.rect(L, y, R - L, 6.6, { fill: '#f1f3f5' });
    [w.date, w.what, w.interest, w.money, w.bal].forEach((t, i) => p.text(t, cols[i], y + 4.6, { z: 8, b: true, al: i > 1 ? 'r' : 'l', max: 26 }));
    part.forEach((x, i) => {
      const yy = y + 6.6 + i * 6.4;
      p.text(day(x.date, s.lang), cols[0], yy + 4.5, { z: 8, max: 25 });
      p.text(w.lines[x.what], cols[1], yy + 4.5, { z: 8, max: 25 });
      p.text(rs(x.interest), cols[2], yy + 4.5, { z: 8, al: 'r', max: 24 });
      p.text(x.what === 'paid' || x.what === 'given' ? rs(x.money) : '', cols[3], yy + 4.5, { z: 8, al: 'r', max: 24 });
      p.text(rs(x.amount + x.due), cols[4], yy + 4.5, { z: 8, al: 'r', max: 25 });
      p.line(L, yy + 6.4, R, yy + 6.4, '#dde2e6', 0.15);
    });
    return y + 6.6 + part.length * 6.4;
  };
  parts.forEach((part, n) =>
    pages.push((p) => {
      let y = 12;
      if (!n) {
        p.text(w.title, L, y + 6, { z: 17, b: true, c: '#4a3000' });
        p.line(L, y + 10, R, y + 10, '#db940e', 0.6);
        y += 17;
        for (const [k, v] of list) {
          if (k) p.text(k, L, y, { z: 10, c: '#56656e', max: 40 });
          p.text(v, L + 43, y, { z: 10.5, b: k === w.amount, max: R - L - 43 });
          y += 7;
        }
        y += 1;
      }
      if (part.length) y = grid(p, y, part) + 5;
      if (n === parts.length - 1) {
        sums(p, y);
        const sy = PH - 21;
        for (const [k, x] of [[w.giver, L], [w.taker, R - 48]] as [string, number][]) {
          p.line(x, sy, x + 48, sy, '#8a969d', 0.25);
          p.text(`${w.sign}: ${k}`, x, sy + 4.4, { z: 8, c: '#56656e', max: 48 });
        }
      }
      p.text(w.note, L, PH - 8, { z: 7.5, c: '#7b8890', max: R - L - 14 });
      if (parts.length > 1) p.text(`${n + 1} / ${parts.length}`, R, PH - 8, { z: 7.5, c: '#7b8890', al: 'r' });
    }),
  );
  return { w: PW, h: PH, file: 'interest-account', pages };
}

// ---------------------------------------------------------------------------
const mount: ToolMount = (root) => {
  const now = isoToday();
  const fresh = (): Saved => ({ amount: '1,00,000', rate: '2', rateKind: 'saikda', compound: false, rest: '12', from: plusMonths(now, -14), to: now, count: '30', entries: [], giver: '', taker: '', lang: inHindi() ? 'hi' : 'en', day: now });
  const store = persisted<Partial<Saved>>('byaj', {});
  const s: Saved = { ...fresh(), ...store.get() };
  if (!Array.isArray(s.entries)) s.entries = [];
  // Counted until today last time: then until today again.
  if (s.to === s.day) s.to = now;
  s.day = now;

  const same = h('div', { class: 'bj-same' });
  const amount = input({ value: s.amount, attrs: { inputmode: 'decimal', autocomplete: 'off' }, onInput: (v) => ((s.amount = v), soon()) });
  const rate = input({ value: s.rate, attrs: { inputmode: 'decimal', autocomplete: 'off', 'aria-label': 'Interest rate' }, onInput: (v) => ((s.rate = v), soon()) });
  const rateKind = select(
    [{ value: 'saikda', label: 'rupees saikda' }, { value: 'year', label: '% a year' }],
    {
      value: s.rateKind,
      attrs: { 'aria-label': 'How the rate is said' },
      onChange: (v) => {
        // Keep the same interest and only say it the other way.
        const n = parseAmount(s.rate);
        if (Number.isFinite(n)) rate.value = s.rate = String(Math.round((v === 'saikda' ? n / 12 : n * 12) * 10000) / 10000);
        s.rateKind = v as RateKind;
        update();
      },
    },
  );
  const type = segmented([{ value: 's', label: 'Simple' }, { value: 'c', label: 'Compound' }], { value: s.compound ? 'c' : 's', onChange: (v) => ((s.compound = v === 'c'), update()) });
  const rest = select(RESTS, { value: s.rest, onChange: (v) => ((s.rest = v), update()) });
  const restField = field('Add unpaid interest to the amount', rest);
  const typeHint = h('div', { class: 'tk-hint' });
  const from = input({ type: 'date', value: s.from, onInput: (v) => ((s.from = v), soon()) });
  const to = input({ type: 'date', value: s.to, onInput: (v) => ((s.to = v), soon()) });
  const count = segmented([{ value: '30', label: '30-day months' }, { value: '365', label: 'Real days' }], { value: s.count, onChange: (v) => ((s.count = v as '30' | '365'), update()) });
  const countHint = h('div', { class: 'tk-hint' });
  const entryBox = h('div', { class: 'tk-col', style: 'gap:8px' });
  function drawEntries() {
    setChildren(
      entryBox,
      s.entries.map((e, i) =>
        h(
          'div',
          { class: 'bj-entry' },
          select([{ value: 'paid', label: 'Money paid back' }, { value: 'given', label: 'More money given' }], { value: e.kind, attrs: { 'aria-label': 'Kind of entry' }, onChange: (v) => ((e.kind = v as Entry['kind']), update()) }),
          button('', {
            icon: 'trash',
            title: 'Remove this entry',
            variant: 'ghost',
            onClick: () => {
              s.entries.splice(i, 1);
              drawEntries();
              update();
            },
          }),
          input({ type: 'date', value: e.date, attrs: { 'aria-label': 'Date' }, onInput: (v) => ((e.date = v), soon()) }),
          input({ value: e.amount, placeholder: 'Amount (₹)', attrs: { inputmode: 'decimal', autocomplete: 'off', 'aria-label': 'Amount (₹)' }, onInput: (v) => ((e.amount = v), soon()) }),
        ),
      ),
    );
  }
  const addEntry = button('Add a payment', {
    icon: 'plus',
    onClick: () => {
      s.entries.push({ date: '', kind: 'paid', amount: '' });
      drawEntries();
      update();
      entryBox.lastElementChild?.querySelector<HTMLInputElement>('input')?.focus();
    },
  });

  const stats = statGrid();
  const warn = h('div', { class: 'tk-col', style: 'gap:8px' });
  const tableBox = h('div', { class: 'bj-table' });
  const how = h('div', { class: 'tk-hint' });
  const text = h('div', { class: 'bj-text', 'data-no-translate': '' });
  const giver = input({ value: s.giver, attrs: { maxlength: 60 }, onInput: (v) => ((s.giver = v), soon()) });
  const taker = input({ value: s.taker, attrs: { maxlength: 60 }, onInput: (v) => ((s.taker = v), soon()) });
  const lang = segmented([{ value: 'en', label: 'English' }, { value: 'hi', label: 'Hindi' }], { value: s.lang, onChange: (v) => ((s.lang = v as Lang), update()) });
  let now2: { l: Loan; r: Result } | null = null;

  const doc = async (long = false) => {
    update();
    if (!now2) throw new Error('Correct the form first.');
    await loadFonts();
    return slip(now2.l, now2.r, s, long);
  };
  const act = (label: string, ic: string, fn: () => Promise<unknown>, primary = false) => {
    const b: HTMLButtonElement = button(label, { icon: ic, variant: primary ? 'primary' : undefined, onClick: () => busy(b, fn).catch((e) => toast(e?.message ?? String(e), 'error', 4000)) });
    return b;
  };
  const out = panel(
    'Slip to print or send',
    h('div', { class: 'tk-col' }, h('div', { class: 'bj-two' }, field('Given by (optional)', giver), field('Taken by (optional)', taker)), h('div', { class: 'tk-hint' }, 'This browser remembers what you type, only on this device, until you press "Start again".'), field('Language of the slip', lang), text,
      row(
        button('WhatsApp', { icon: 'phone', variant: 'primary', title: 'Opens WhatsApp with the message ready. You press send.', onClick: () => now2 && window.open(waLink('', message(now2.l, now2.r, s)), '_blank', 'noopener') }),
        button('Copy text', { icon: 'copy', onClick: async () => now2 && (await copyText(message(now2.l, now2.r, s)), toast('Message copied')) }),
        act('Download PDF', 'file-text', async () => downloadBlob(makePdf(await doc()), 'interest-account.pdf')),
        act('Picture', 'image', async () => downloadBlob(await pageJpg(await doc(true), 0, 200), 'interest-account.jpg')),
        act('Print', 'printer', async () => printDoc(await doc())),
      ),
      h('div', { class: 'tk-hint' }, 'In the PDF, Hindi words and the rupee sign are drawn as pictures: they print well but can not be searched or copied.'),
    ),
  );
  const good = h('div', { class: 'tk-col' }, stats, warn, panel('How it adds up', tableBox, how), out);
  const badBox = h('div');

  const some = (n: number, w: string) => (n ? `${n} ${w}${n === 1 ? '' : 's'}` : '');
  /** "after 2 months 5 days"; nothing when it is the same day. */
  const timeOf = (x: Line) => {
    const t = [some(x.months, 'month'), some(x.days, 'day')].filter(Boolean).join(' ');
    return t && h('div', { class: 'tk-hint' }, `after ${t}`);
  };
  function update() {
    restField.hidden = !s.compound;
    typeHint.textContent = s.compound ? 'Interest that is not paid is added to the amount and then earns interest too (chakravriddhi byaj).' : 'Interest is counted on the amount only, never on unpaid interest (mool byaj).';
    countHint.textContent = s.count === '30' ? 'Whole months from the start date count as months. The days left over count as thirtieths of a month. This is how it is mostly done by hand.' : 'Every day counts as one 365th of the yearly interest, as most banks do it.';
    const n = parseAmount(s.rate);
    same.textContent = Number.isFinite(n) ? (s.rateKind === 'saikda' ? `${fmt(n, 3)} rupees each month for every 100 rupees = ${fmt(n * 12, 3)}% a year` : `${fmt(n, 3)}% a year = ${fmt(n / 12, 3)} rupees saikda`) : 'Enter the interest rate.';
    store.set(s);
    try {
      const entries = s.entries.filter((e) => e.amount.trim() || e.date).map((e) => ({ date: e.date, kind: e.kind, amount: parseAmount(e.amount) }));
      const l: Loan = { amount: parseAmount(s.amount), rate: n, rateKind: s.rateKind, rest: s.compound ? (Number(s.rest) as Rest) : 0, from: s.from, to: s.to, count: s.count, entries };
      const r = work(l);
      now2 = { l, r };
      stats.update([
        { label: 'Total to pay', value: rs(r.total), big: true },
        { label: 'Interest', value: rs(r.interest) },
        { label: 'Time', value: spell(l, r, inHindi() ? 'hi' : 'en'), hint: l.count === '30' ? `${r.realDays} days on the calendar` : undefined },
        ...(r.paid ? [{ label: 'Paid so far', value: rs(r.paid) }, { label: 'Amount left', value: rs(r.amount) }, { label: 'Interest left', value: rs(r.due) }] : []),
        ...(r.total ? [{ label: 'Interest for one month from now', value: rs(r.perMonth) }] : []),
      ]);
      setChildren(
        warn,
        r.closed && notice('The money was paid back in full before the end date.', 'success'),
        r.extra > 0 && notice(`More was paid than was owed: ${rs(r.extra)} too much.`, 'warn'),
        r.yearly > 36 && notice('This is more than 36% a year. A bank or a gold loan usually costs much less.', 'info'),
      );
      const name: Record<Line['what'], string> = { start: 'Money given', paid: 'Paid', given: 'More money given', added: 'Interest added to the amount', end: 'Until this date' };
      const L = inHindi() ? 'hi' : 'en';
      setChildren(
        tableBox,
        table(
          ['Date', 'What', 'Interest', 'Paid', 'Amount', 'Interest left'],
          r.lines.map((x) => [day(x.date, L), h('div', null, h('div', null, name[x.what]), x.what === 'given' && h('div', null, rs(x.money)), timeOf(x) || null), x.what === 'start' ? '' : rs(x.interest), x.what === 'paid' ? rs(x.money) : '', rs(x.amount), rs(x.due)]),
        ),
      );
      const hasPay = r.lines.some((x) => x.what === 'paid');
      how.textContent = hasPay
        ? 'A payment first pays the interest that is due on that day. Only what is left of it makes the amount smaller, and from then on interest is counted on the smaller amount.'
        : l.rest
          ? 'For days after the last full period, simple interest is counted on the grown amount.'
          : 'Interest = amount × rate × time. Add a payment to see how it changes the amount.';
      text.textContent = message(l, r, s);
      setChildren(badBox);
      good.hidden = false;
    } catch (e: any) {
      now2 = null;
      good.hidden = true;
      setChildren(badBox, notice(e?.message ?? String(e), 'error'));
    }
  }
  const soon = debounce(update, 200);
  const again = button('Start again', {
    icon: 'rotate-ccw',
    variant: 'ghost',
    size: 'sm',
    onClick: () => {
      Object.assign(s, fresh());
      amount.value = s.amount;
      rate.value = s.rate;
      rateKind.value = s.rateKind;
      type.value = 's';
      rest.value = s.rest;
      from.value = s.from;
      to.value = s.to;
      count.value = s.count;
      giver.value = taker.value = '';
      lang.value = s.lang;
      drawEntries();
      update();
    },
  });
  const form = h(
    'div',
    { class: 'tk-col' },
    panel(
      { title: 'Money and rate', actions: [again] },
      field('Amount given (₹)', amount),
      h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Interest rate'), h('div', { class: 'bj-rate' }, rate, rateKind)),
      same,
      field('Kind of interest', type),
      typeHint,
      restField,
    ),
    panel('Dates', h('div', { class: 'bj-two' }, field('Given on', from), field('Count until', to)), field('How to count time', count), countHint),
    panel('Payments in between', entryBox, addEntry),
  );
  drawEntries();
  update();
  root.append(stack(h('div', { class: 'bj' }, sideLayout(form, h('div', { class: 'tk-col' }, badBox, good)))));
};
export default mount;
