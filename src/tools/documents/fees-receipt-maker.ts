/** Fee receipts for a school or coaching class: numbered, saved in a list, with dues, day and month totals. */
import type { ToolMount } from '../types';
import { renderOptions, type OptionSpec } from '../../lib/options';
import { h, stack, panel, button, field, input, notice, segmented, select, setChildren, setSelectOptions, statGrid, toast, checkbox, copyText } from '../../lib/ui';
import { injectStyle } from '../utilities/_kit';
import { waLink, waNumber } from '../business/_kit-shop-core';
import { group, jump, looks, paperStyle, rebuild, result, type Paper } from './_papers-shell';
import { School, className, groupsOf, inGroup, classLabel, monthName, newId, okDate, saveCsv, saveExcel, sessionMonths, sessionNow, shiftMonth, showDate, str, today, type Student } from './_school-core';
import { MODES, balanceOf, cash, cleanHeads, cleanReceipts, feeDoc, feesOf, ledger, monthsPaid, nextNumber, numberFor, owedBy, receiptRows, receiptText, rs, toPaise, toPay, type FeeStyle, type Head, type Mode, type Receipt } from './_school-fees';
import { backupGroup, classSelect, demoNote, hindiPage, peopleGroup, profileGroup, raw, schoolStyle, shown, storageNote } from './_school-ui';

interface Settings extends FeeStyle {
  prefix: string;
  start: number;
  /** Usual fees, and what a class pays when it differs. */
  heads: Head[];
  byClass: Record<string, Head[]>;
  mode: Mode;
}
const LOOKS = [{ id: 'line', label: 'Line' }, { id: 'band', label: 'Colour band' }, { id: 'frame', label: 'Frame' }];
const usual = (hi: boolean): Head[] => [{ name: hi ? 'शिक्षण शुल्क' : 'Tuition fee', rate: 80000, monthly: true }, { name: hi ? 'परीक्षा शुल्क' : 'Exam fee', rate: 20000, monthly: false }];
function clean(x: any, hi: boolean): Settings {
  const s: Settings = { look: 'line', lang: hi ? 'hi' : 'en', colour: '#1f5673', paper: 'a4', copies: 'both', stamp: false, foot: hi ? 'जमा की गई फ़ीस वापस नहीं होगी।' : 'Fees once paid are not returned.', prefix: `${sessionNow()}/`, start: 1, heads: usual(hi), byClass: {}, mode: 'cash' };
  if (!x || typeof x !== 'object') return s;
  if (LOOKS.some((l) => l.id === x.look)) s.look = x.look;
  if (['en', 'hi', 'both'].includes(x.lang)) s.lang = x.lang;
  if (/^#[0-9a-f]{6}$/i.test(x.colour)) s.colour = x.colour;
  if (['a4', 'half', 'slip'].includes(x.paper)) s.paper = x.paper;
  if (['both', 'parent'].includes(x.copies)) s.copies = x.copies;
  s.stamp = x.stamp === true;
  if (typeof x.foot === 'string') s.foot = x.foot.slice(0, 200);
  if (typeof x.prefix === 'string') s.prefix = x.prefix.slice(0, 20);
  if (Number.isInteger(x.start) && x.start > 0 && x.start < 1e8) s.start = x.start;
  const heads = cleanHeads(x.heads);
  if (heads.length) s.heads = heads;
  for (const [k, v] of Object.entries(x.byClass && typeof x.byClass === 'object' ? x.byClass : {})) if (k !== '__proto__') s.byClass[k] = cleanHeads(v);
  if (MODES.includes(x.mode)) s.mode = x.mode;
  return s;
}
/** What is being typed. Money stays text until it is used. */
interface Draft {
  pid: string;
  name: string;
  cls: string;
  father: string;
  phone: string;
  roll: string;
  adm: string;
  date: string;
  months: string[];
  heads: { name: string; rate: string; monthly: boolean }[];
  late: string;
  disc: string;
  /** null = taken from the earlier receipts. */
  due: string | null;
  /** null = everything that is to pay. */
  paid: string | null;
  mode: Mode;
  ref: string;
  note: string;
}
const plain = (p: number) => (p ? String(p / 100) : '');

const mount: ToolMount = async (root, ctx) => {
  paperStyle();
  schoolStyle();
  injectStyle('school-fees', `
.fr-months{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:6px}
.fr-months button{min-height:44px;border:0;border-radius:12px;background:var(--card);color:var(--text);font:600 .95rem/1.1 var(--font);cursor:pointer;padding:2px}
.fr-months button small{display:block;font-weight:400;font-size:.76rem;color:var(--text-2)}
.fr-months button[aria-pressed=true],.fr-months button[aria-pressed=true] small{background:var(--pick);color:var(--pick-ink)}
.fr-months button.done:not([aria-pressed=true]){background:var(--success-soft);color:var(--success)}
.fr-months button.done:not([aria-pressed=true]) small{color:inherit}
.fr-head{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(74px,.8fr) auto 42px;gap:8px;align-items:center}
.fr-head .tk-input{min-width:0}
.fr-sum{display:flex;flex-direction:column;border-radius:16px;background:var(--surface-2);padding:6px 14px}
.fr-sum>div{display:flex;justify-content:space-between;gap:12px;padding:6px 0;border-bottom:1px solid var(--border);font-variant-numeric:tabular-nums}
.fr-sum>div:last-child{border:0}
.fr-sum .big{font-weight:600;font-size:1.12rem}
.fr-list{display:flex;flex-direction:column;border-radius:16px;background:var(--surface);overflow:hidden}
.fr-list>button{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px;width:100%;min-height:56px;padding:9px 14px;border:0;border-bottom:1px solid var(--border);background:none;color:var(--text);font:inherit;text-align:left;cursor:pointer}
.fr-list>button:last-child{border-bottom:0}
.fr-list>button:hover{background:var(--tint-soft)}
.fr-list>button[aria-current=true]{background:var(--tint)}
.fr-list b{font-weight:600;overflow-wrap:anywhere}
.fr-list small{color:var(--text-2);font-size:.9rem;overflow-wrap:anywhere}
.fr-list .r{text-align:right;font-variant-numeric:tabular-nums}
.fr-list .off b{text-decoration:line-through}
.fr-list .owe{color:var(--danger)}
.fr-bar{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
@media (max-width:560px){.fr-bar{grid-template-columns:repeat(2,minmax(0,1fr))}.fr-bar>:first-child{grid-column:1/-1}.fr-head{grid-template-columns:minmax(0,1fr) minmax(74px,.6fr) 42px}.fr-head .tk-check{grid-column:1/-1;grid-row:2;min-height:44px}}
`);
  const hi = hindiPage();
  const school = await School.load(ctx.signal);
  let list = cleanReceipts(await school.receipts());
  if (ctx.signal.aborted) return;
  let set = clean(school.get('fees'), hi);
  const demo = () => shown(school).demoPeople;
  const session = () => sessionMonths(/^(\d{4})/.test(school.profile.session) ? `${school.profile.session.slice(0, 4)}-04` : today().slice(0, 7));

  let clsKey = '';
  const headsFor = (key: string) => (set.byClass[key]?.length ? set.byClass[key] : set.heads).map((x) => ({ name: x.name, rate: plain(x.rate), monthly: x.monthly }));
  const blank = (key = clsKey): Draft => ({ pid: '', name: '', cls: '', father: '', phone: '', roll: '', adm: '', date: today(), months: [today().slice(0, 7)], heads: headsFor(key), late: '', disc: '', due: null, paid: null, mode: set.mode, ref: '', note: '' });
  let d = blank();
  /** 'draft', the id of a saved receipt, or 'many' for everything in the list. */
  let view = 'draft';

  const mny = (t: string, what: string) => {
    if (!t.trim()) return 0;
    const p = toPaise(t);
    if (!Number.isFinite(p)) throw new Error(`"${t}" is not a number (${what}).`);
    if (p < 0) throw new Error(`An amount can not be negative (${what}).`);
    if (p > 1e10) throw new Error(`This amount is too large (${what}).`);
    return p;
  };
  /** The sample shows somebody until a name is chosen or typed. */
  const example = () => (demo() && !d.pid && !d.name.trim() ? shown(school).people[0] : undefined);
  function receipt(preview = false): Receipt {
    const ex = example();
    const who = ex ? { name: ex.name, cls: className(ex), father: ex.father, phone: ex.phone, roll: ex.roll, adm: ex.adm } : { name: d.name.trim(), cls: d.cls.trim(), father: d.father.trim(), phone: d.phone.trim(), roll: d.roll.trim(), adm: d.adm.trim() };
    if (!who.name && !preview) throw new Error('Choose a student or type the name.');
    if (!okDate(d.date)) throw new Error('Choose a valid date.');
    const heads: Head[] = d.heads.map((x) => ({ name: x.name.trim(), rate: mny(x.rate, x.name.trim() || '?'), monthly: x.monthly })).filter((x) => x.rate);
    const n = nextNumber(list, set.prefix, set.start);
    const base = { pid: d.pid, ...who, months: [...d.months].sort(), heads, late: mny(d.late, hi ? 'विलंब शुल्क' : 'late fee'), disc: mny(d.disc, hi ? 'छूट' : 'discount') };
    const before = owedBy(list, base);
    let due = before;
    if (d.due !== null) {
      const p = d.due.trim() ? toPaise(d.due) : 0;
      if (!Number.isFinite(p)) throw new Error(`"${d.due}" is not a number (earlier due).`);
      due = p;
    }
    if (base.disc > feesOf(base) + base.late) throw new Error('The discount is more than the fees.');
    const all = toPay({ ...base, due });
    const paid = d.paid === null ? Math.max(0, all) : mny(d.paid, hi ? 'जमा' : 'paid');
    if (!heads.length && !paid) throw new Error('Enter at least one fee or the amount paid.');
    return { id: '', no: numberFor(set.prefix, n), n, prefix: set.prefix, date: d.date, ...base, due, adj: due - before, paid, mode: d.mode, ref: d.ref.trim(), note: d.note.trim(), cancelled: false };
  }

  // ---------------------------------------------------------------------------
  // Preview
  // ---------------------------------------------------------------------------
  const picked = () => list.find((r) => r.id === view);
  const make = (look = set.look): Paper => {
    const profile = shown(school).profile;
    let what: Receipt[];
    if (view === 'many') {
      what = filtered().filter((r) => !r.cancelled).reverse();
      if (!what.length) throw new Error('There are no receipts in this choice.');
      if (what.length > 300) throw new Error('Up to 300 receipts can be printed at a time. Choose a month or a day.');
    } else what = [picked() ?? receipt(true)];
    const st = { ...set, look };
    const warn: string[] = [];
    if (view === 'draft' && !example()) {
      const r = what[0];
      const again = r.months.filter((m) => monthsPaid(list, r).has(m));
      if (again.length) warn.push(`There is already a receipt for ${again.map((m) => monthName(m, hi)).join(', ')}.`);
      if (balanceOf(r) < 0) warn.push('More is paid than is due. The rest is kept as advance for the next receipt.');
    }
    return { doc: feeDoc(what, profile, school, st), text: what.length === 1 ? receiptText(what[0], profile, st.lang === 'hi') : what.map((r) => `${r.no} ${r.name} ${rs(r.paid)}`).join('\n') + (st.lang === 'en' ? '' : ' हि'), warn };
  };
  const out = result(ctx.signal, make, { copy: true });
  const tools = out.el.firstElementChild as HTMLElement;
  const status = h('div', { class: 'tk-col', style: 'gap:8px' });
  function paintStatus() {
    const r = picked();
    tools.hidden = view === 'draft';
    if (view === 'draft') {
      setChildren(status, h('div', { class: 'tk-row' }, saveBtn()), h('div', { class: 'tk-hint' }, 'Saving gives the receipt its number and puts it in the list. After that you can print, send or download it.'));
    } else if (view === 'many') setChildren(status, h('div', { class: 'tk-row' }, h('b', null, 'All receipts in the list below'), button('New receipt', { icon: 'plus', size: 'sm', onClick: fresh })));
    else if (r) {
      const wa = waNumber(r.phone);
      setChildren(status,
        notice(r.cancelled ? h('span', null, 'Cancelled receipt ', raw(r.no)) : h('span', null, 'Saved receipt ', raw(r.no)), r.cancelled ? 'warn' : 'success'),
        h('div', { class: 'tk-row' },
          button('New receipt', { icon: 'plus', size: 'sm', onClick: fresh }),
          wa && !r.cancelled ? h('a', { class: 'tk-btn sm', href: waLink(r.phone, receiptText(r, school.profile, set.lang === 'hi')), target: '_blank', rel: 'noopener' }, h('span', null, 'Message on WhatsApp')) : null,
          r.cancelled ? null : button('Cancel this receipt', { icon: 'x', size: 'sm', variant: 'ghost', onClick: async () => {
            if (!confirm('Cancel this receipt? It keeps its number and stays in the list, but its money is not counted any more.')) return;
            r.cancelled = true;
            await school.putReceipt(r);
            await again();
          } })));
    }
  }
  const saveBtn = () => button('Save receipt', { icon: 'check', variant: 'primary', onClick: () => void save() });
  let saving = false;
  async function save() {
    // A double tap must not make two receipts.
    if (saving) return;
    saving = true;
    try {
      if (!school.profile.name.trim()) throw new Error('Enter the name of your school first.');
      if (example()) throw new Error('Choose a student or type the name.');
      // Another tab may have used the next number.
      const store = async () => {
        list = cleanReceipts(await school.receipts());
        const x = { ...receipt(), id: newId() };
        await school.putReceipt(x);
        return x;
      };
      const r: Receipt = navigator.locks ? await navigator.locks.request('tn-school-receipt', store) : await store();
      set.mode = r.mode;
      // The next student of this class starts with the same fees.
      const heads = r.heads.map((x) => ({ ...x }));
      if (d.pid && clsKey) set.byClass[clsKey] = heads;
      else set.heads = heads.length ? heads : set.heads;
      void school.put('fees', set);
      view = r.id;
      // An empty form for the next one, so that the same receipt is not saved twice.
      d = blank();
      await again();
      if (matchMedia('(max-width:980px)').matches) document.getElementById('pp-result')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (e: any) {
      toast(e?.message ?? String(e), 'error', 4000);
    }
    saving = false;
  }
  function fresh() {
    view = 'draft';
    d = blank();
    paintDraft();
    refresh();
  }
  /** Receipts changed. */
  async function again() {
    list = cleanReceipts(await school.receipts());
    paintDraft();
    refresh();
  }

  const thumbs = looks(LOOKS, set.look, (id) => ({ ...make(id).doc, pages: make(id).doc.pages.slice(0, 1) }), (id) => ((set.look = id), setChanged()));
  const saveSet = () => school.soon('fees', () => set);
  function setChanged() {
    saveSet();
    refresh(false);
  }
  function refresh(all = true) {
    paintStatus();
    out.soon();
    thumbs.soon();
    if (all) paintList();
  }

  // ---------------------------------------------------------------------------
  // The receipt form
  // ---------------------------------------------------------------------------
  const draftBox = h('div', { class: 'tk-col' });
  const total = h('div', { class: 'fr-sum' });
  const cls = classSelect({ value: '', onChange: (k) => ((clsKey = k), (d = { ...d, pid: '', name: '', cls: '', father: '', phone: '', roll: '', adm: '', due: null, heads: headsFor(k) }), paintDraft(), typed()) });
  const typed = () => {
    if (view !== 'draft') view = 'draft';
    paintSum();
    refresh(false);
  };
  function paintSum() {
    try {
      const r = receipt(true);
      const line = (a: string, p: number, big = false) => h('div', { class: big ? 'big' : '' }, h('span', null, a), h('span', { 'data-no-translate': '' }, cash(p, '₹')));
      const b = balanceOf(r);
      setChildren(total, line('Fees', feesOf(r)), r.late ? line('Late fee', r.late) : null, r.disc ? line('Discount', -r.disc) : null, r.due > 0 ? line('Earlier due', r.due) : r.due < 0 ? line('Paid in advance', r.due) : null, line('To pay', toPay(r), true), line('Paid', r.paid), b < 0 ? line('Advance left', -b) : line('Balance due', b));
    } catch (e: any) {
      setChildren(total, h('div', null, e?.message ?? String(e)));
    }
  }
  function paintDraft() {
    const now = shown(school);
    const real = !now.demoPeople;
    if (real) clsKey = cls.fill(now.people, clsKey);
    const mine = real ? now.people.filter((s) => inGroup(s, clsKey)) : [];
    const pick = (s: Student | undefined) => {
      d = s ? { ...d, pid: s.id, name: s.name, cls: className(s), father: s.father, phone: s.phone, roll: s.roll, adm: s.adm, due: null, paid: null } : { ...d, pid: '', name: '', cls: '', father: '', phone: '', roll: '', adm: '', due: null, paid: null };
      paintDraft();
      typed();
    };
    const text = (k: 'name' | 'cls' | 'father' | 'phone' | 'ref' | 'note', label: string, wide = false, attrs = {}) => field(label, input({ value: d[k], attrs: { maxlength: 100, ...attrs }, onInput: (v) => ((d[k] = v), typed()) }), undefined, wide ? 'wide' : '');
    const amount = (value: string, label: string, onInput: (v: string) => void, placeholder = '', hint?: string) => field(label, input({ value, placeholder, attrs: { inputmode: 'decimal', maxlength: 14 }, onInput }), hint);
    const who = { pid: d.pid, name: d.name, cls: d.cls };
    const done = d.name.trim() ? monthsPaid(list, who) : new Set<string>();
    const cur = today().slice(0, 7);
    const months = session();
    const every = [...new Set([...months, ...d.months])].sort();
    const headRows = h('div', { class: 'tk-col', style: 'gap:8px' }, d.heads.map((x, i) =>
      h('div', { class: 'fr-head' },
        input({ value: x.name, placeholder: 'Name of the fee', attrs: { maxlength: 60, 'aria-label': 'Name of the fee' }, onInput: (v) => ((x.name = v), typed()) }),
        input({ value: x.rate, placeholder: '0', attrs: { inputmode: 'decimal', maxlength: 14, 'aria-label': 'Amount' }, onInput: (v) => ((x.rate = v), typed()) }),
        checkbox('Each month', { checked: x.monthly, onChange: (v) => ((x.monthly = v), typed()) }),
        button('', { icon: 'trash', size: 'sm', variant: 'ghost', title: 'Remove', onClick: () => (d.heads.splice(i, 1), paintDraft(), typed()) }))));
    const dueNow = (() => {
      try {
        return owedBy(list, who);
      } catch {
        return 0;
      }
    })();
    setChildren(draftBox,
      real
        ? h('div', { class: 'sc-form' }, field('Class', cls.el), field('Student', select([{ value: '', label: 'Type the name' }, ...mine.map((s) => ({ value: s.id, label: [s.roll, s.name].filter(Boolean).join(' ') }))], { value: d.pid, onChange: (id) => pick(mine.find((s) => s.id === id)) })))
        : null,
      d.pid ? null : h('div', { class: 'sc-form' }, text('name', 'Name of the student', true), text('cls', 'Class'), text('father', "Father's name"), text('phone', 'Phone', false, { inputmode: 'tel' })),
      h('div', { class: 'sc-form' }, field('Date', input({ type: 'date', value: d.date, onInput: (v) => ((d.date = v), typed()) })), h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Next number'), h('div', { style: 'min-height:44px;display:flex;align-items:center;font-weight:600', 'data-no-translate': '' }, numberFor(set.prefix, nextNumber(list, set.prefix, set.start))))),
      h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Months'),
        h('div', { class: 'fr-months' }, every.map((m) => h('button', { type: 'button', class: done.has(m) ? 'done' : '', 'aria-pressed': String(d.months.includes(m)), title: monthName(m, hi), onClick: () => {
          d.months = d.months.includes(m) ? d.months.filter((x) => x !== m) : [...d.months, m];
          paintDraft();
          typed();
        } }, h('span', { 'data-no-translate': '' }, monthName(m, hi, true)), h('small', null, done.has(m) ? 'has receipt' : m === cur ? 'this month' : raw(m.slice(0, 4)))))),
        h('span', { class: 'tk-hint' }, 'Leave all months off for a fee that is not monthly, such as admission.')),
      h('div', { class: 'tk-field' }, h('span', { class: 'tk-label' }, 'Fees'), headRows),
      h('div', null, button('Add fee', { icon: 'plus', size: 'sm', onClick: () => {
        if (d.heads.length >= 14) return toast('This list is full.');
        d.heads.push({ name: '', rate: '', monthly: false });
        paintDraft();
        draftBox.querySelectorAll<HTMLInputElement>('.fr-head > input:first-child').item(d.heads.length - 1)?.focus();
      } })),
      h('div', { class: 'sc-form' },
        amount(d.late, 'Late fee', (v) => ((d.late = v), typed()), '0'), amount(d.disc, 'Discount', (v) => ((d.disc = v), typed()), '0'),
        amount(d.due ?? plain(dueNow), 'Earlier due', (v) => ((d.due = v), typed()), '0', 'Taken from the earlier receipts. A minus means paid in advance.'),
        amount(d.paid ?? '', 'Paid now', (v) => ((d.paid = v.trim() === '' ? null : v), typed()), 'Everything', 'Leave empty if everything is paid. Enter 0 for nothing.'),
        field('Paid by', select([{ value: 'cash', label: 'Cash' }, { value: 'upi', label: 'UPI' }, { value: 'bank', label: 'Bank transfer' }, { value: 'cheque', label: 'Cheque' }, { value: 'card', label: 'Card' }], { value: d.mode, onChange: (v) => ((d.mode = v as Mode), typed()) })),
        text('ref', 'Reference or cheque number'), text('note', 'Note on the receipt (optional)', true)),
      total, h('div', { class: 'tk-row' }, saveBtn()));
    paintSum();
  }

  // ---------------------------------------------------------------------------
  // List, totals and dues
  // ---------------------------------------------------------------------------
  let tab: 'list' | 'owe' | 'open' = 'list';
  let month = '';
  let day = '';
  let find = '';
  let max = 40;
  const listBox = h('div', { class: 'tk-col' });
  const filtered = () => {
    const q = find.trim().toLowerCase();
    return list.filter((r) => (!month || r.date.startsWith(month)) && (!day || r.date === day) && (!q || [r.no, r.name, r.father, r.phone, r.adm, r.cls, r.ref].some((x) => x.toLowerCase().includes(q))));
  };
  const add = (l: Receipt[]) => l.reduce((a, r) => a + (r.cancelled ? 0 : r.paid), 0);
  function paintList() {
    const bar = segmented([{ value: 'list', label: 'Receipts' }, { value: 'owe', label: 'Who still owes' }, { value: 'open', label: 'Month not paid' }], { value: tab, onChange: (v) => ((tab = v as typeof tab), (max = 40), paintList()) });
    setChildren(listBox, bar, ...(tab === 'list' ? receiptsTab() : tab === 'owe' ? oweTab() : openTab()));
  }
  const more = (n: number) => (n > max ? h('div', null, button(`Show more (${n - max})`, { size: 'sm', onClick: () => ((max += 100), paintList()) })) : (null as any));
  function receiptsTab(): Node[] {
    if (!list.length) return [h('div', null, 'No receipts yet. A receipt appears here when you save it.')];
    const months = [...new Set(list.map((r) => r.date.slice(0, 7)))];
    if (month && !months.includes(month)) month = '';
    const box = h('div', { class: 'tk-col' });
    const body = () => {
      const hit = filtered();
      const t = today();
      const by = MODES.map((m) => [m, add(hit.filter((r) => r.mode === m))] as const).filter((x) => x[1]);
      const label = { cash: 'Cash', upi: 'UPI', bank: 'Bank transfer', cheque: 'Cheque', card: 'Card' };
      // Only the latest receipt of a student says what is still open; older balances were carried on.
      const latest = new Set([...ledger(list).values()].map((o) => o.last.id));
      const show = (r: Receipt) => {
        view = r.id;
        refresh();
        document.getElementById('pp-result')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
      setChildren(box,
        statGrid([
          { label: 'Today', value: cash(add(list.filter((r) => r.date === t)), '₹') }, { label: 'This month', value: cash(add(list.filter((r) => r.date.startsWith(t.slice(0, 7)))), '₹') },
          { label: 'In this list', value: cash(add(hit), '₹'), hint: `${hit.filter((r) => !r.cancelled).length} receipts` },
        ]),
        by.length > 1 ? h('div', { class: 'tk-hint' }, by.map(([m, p], i) => [i ? ', ' : null, h('span', null, label[m]), ' ', raw(cash(p, '₹'))])) : null,
        h('div', { class: 'fr-list' }, hit.slice(0, max).map((r) => {
          const b = balanceOf(r);
          return h('button', { type: 'button', 'aria-current': String(view === r.id), class: r.cancelled ? 'off' : '', onClick: () => show(r) },
            h('b', { 'data-no-translate': '' }, r.name + (r.cls ? `, ${r.cls}` : '')), h('b', { class: 'r', 'data-no-translate': '' }, cash(r.paid, '₹')),
            h('small', { 'data-no-translate': '' }, `${r.no}, ${showDate(r.date)}`),
            r.cancelled ? h('small', { class: 'r' }, 'Cancelled') : b > 0 && latest.has(r.id) ? h('small', { class: 'r owe' }, h('span', null, 'Balance'), ' ', raw(cash(b, '₹'))) : h('small', { class: 'r' }, label[r.mode]));
        })),
        hit.length ? null : h('div', { class: 'tk-hint' }, 'No receipt fits.'), more(hit.length),
        h('div', { class: 'tk-row' },
          button('Excel file', { icon: 'download', size: 'sm', onClick: () => void saveExcel([{ name: 'Receipts', rows: receiptRows([...hit].reverse()), widths: [15, 11, 24, 8, 8, 13, 22, 13, 20, 34] }, { name: 'Days', rows: dayRows(hit), widths: [12, 10, 12] }, { name: 'Balance', rows: oweRows(), widths: [24, 8, 14, 12, 15, 12] }], 'fee-receipts') }),
          button('CSV file', { icon: 'download', size: 'sm', onClick: () => saveCsv(receiptRows([...hit].reverse()), 'fee-receipts') }),
          button('All of these as PDF', { icon: 'printer', size: 'sm', onClick: () => {
            view = 'many';
            refresh();
            document.getElementById('pp-result')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          } })));
    };
    body();
    return [
      h('div', { class: 'fr-bar' },
        input({ value: find, type: 'search', placeholder: 'Name or number', attrs: { 'aria-label': 'Find a receipt' }, onInput: (v) => ((find = v), (max = 40), body()) }),
        select([{ value: '', label: 'All months' }, ...months.map((m) => ({ value: m, label: monthName(m, hi) }))], { value: month, onChange: (m) => ((month = m), (day = ''), (max = 40), paintList()), attrs: { 'aria-label': 'Month' } }),
        input({ type: 'date', value: day, attrs: { 'aria-label': 'Day' }, onInput: (v) => ((day = v), (max = 40), body()) })),
      box,
    ];
  }
  const dayRows = (hit: Receipt[]): (string | number)[][] => {
    const days = [...new Set(hit.map((r) => r.date))].sort();
    return [['Date', 'Receipts', 'Paid', ...MODES.map((m) => ({ cash: 'Cash', upi: 'UPI', bank: 'Bank transfer', cheque: 'Cheque', card: 'Card' })[m])],
      ...days.map((x) => {
        const l = hit.filter((r) => r.date === x && !r.cancelled);
        return [showDate(x), l.length, add(l) / 100, ...MODES.map((m) => add(l.filter((r) => r.mode === m)) / 100)];
      })];
  };
  const owing = () => [...ledger(list).values()].filter((o) => o.amount > 0).sort((a, b) => b.amount - a.amount);
  const oweRows = () => [['Name', 'Class', 'Phone', 'Balance', 'Last receipt', 'Date'], ...owing().map((o) => [o.last.name, o.last.cls, o.last.phone, o.amount / 100, o.last.no, showDate(o.last.date)])];
  const remind = (phone: string, text: string) => (waNumber(phone) ? h('a', { class: 'tk-btn sm', href: waLink(phone, text), target: '_blank', rel: 'noopener' }, h('span', null, 'Remind')) : null);
  function oweTab(): Node[] {
    const o = owing();
    if (!o.length) return [h('div', null, 'Nobody owes anything on the receipts saved here.')];
    const name = shown(school).profile.name;
    return [
      statGrid([{ label: 'Still to come in', value: cash(o.reduce((a, x) => a + x.amount, 0), '₹'), hint: `${o.length} students` }]),
      h('div', { class: 'tk-files' }, o.slice(0, max).map((x) => h('div', { class: 'tk-file' }, h('div', { style: 'flex:1;min-width:0', 'data-no-translate': '' }, h('b', null, x.last.name), h('div', { class: 'tk-hint' }, [x.last.cls, x.last.phone].filter(Boolean).join(', '))), h('b', { 'data-no-translate': '' }, cash(x.amount, '₹')),
        remind(x.last.phone, set.lang === 'hi' ? `नमस्ते, ${x.last.name} की फ़ीस के ${rs(x.amount)} रुपये बाकी हैं। कृपया जल्द जमा करें। ${name}` : `Hello, Rs ${rs(x.amount)} of the fees of ${x.last.name} is still to be paid. Please pay it soon. ${name}`)))),
      more(o.length),
      h('div', { class: 'tk-hint' }, 'This is the balance after all receipts, late fees and advances. Months without any receipt are under "Month not paid".'),
      h('div', { class: 'tk-row' }, button('Excel file', { icon: 'download', size: 'sm', onClick: () => void saveExcel([{ name: 'Balance', rows: oweRows(), widths: [24, 8, 14, 12, 15, 12] }], 'fees-to-come') })),
    ];
  }
  let openMonth = today().slice(0, 7);
  let openCls = '';
  function openTab(): Node[] {
    if (demo()) return [h('div', null, 'Add your list of students to see who has no receipt for a month.')];
    const people = shown(school).people;
    const groups = groupsOf(people);
    if (openCls && !groups.some((g) => g.key === openCls)) openCls = '';
    const paid = new Set(list.filter((r) => !r.cancelled && r.months.includes(openMonth)).map((r) => r.pid).filter(Boolean));
    const rest = people.filter((s) => inGroup(s, openCls) && !paid.has(s.id));
    const all = people.filter((s) => inGroup(s, openCls)).length;
    const name = shown(school).profile.name;
    const months = [...new Set([...session(), shiftMonth(today().slice(0, 7), -1), today().slice(0, 7)])].sort();
    const rows = () => [['Roll no', 'Name', 'Class', 'Father', 'Phone'], ...rest.map((s) => [s.roll, s.name, className(s), s.father, s.phone])];
    return [
      h('div', { class: 'sc-form' },
        field('Month', select(months.map((m) => ({ value: m, label: monthName(m, hi) })), { value: openMonth, onChange: (m) => ((openMonth = m), paintList()) })),
        field('Class', select([{ value: '', label: 'Everyone' }, ...groups.map((g) => ({ value: g.key, label: classLabel(g.name) }))], { value: openCls, onChange: (k) => ((openCls = k), paintList()) }))),
      h('div', null, h('b', null, `${rest.length} of ${all} students have no receipt for this month.`)),
      h('div', { class: 'tk-files' }, rest.slice(0, max).map((s) => h('div', { class: 'tk-file' }, h('div', { style: 'flex:1;min-width:0', 'data-no-translate': '' }, h('b', null, [s.roll, s.name].filter(Boolean).join(' ')), h('div', { class: 'tk-hint' }, [className(s), s.father, s.phone].filter(Boolean).join(', '))),
        remind(s.phone, set.lang === 'hi' ? `नमस्ते, ${s.name} की ${monthName(openMonth, true)} की फ़ीस अभी जमा नहीं हुई है। कृपया जल्द जमा करें। ${name}` : `Hello, the fees of ${s.name} for ${monthName(openMonth, false)} have not been paid yet. Please pay them soon. ${name}`),
        button('Receipt', { size: 'sm', onClick: () => {
          clsKey = `${s.cls}|${s.sec}`;
          view = 'draft';
          d = { ...blank(clsKey), months: [openMonth], pid: s.id, name: s.name, cls: className(s), father: s.father, phone: s.phone, roll: s.roll, adm: s.adm };
          cls.fill(people, clsKey);
          paintDraft();
          refresh();
          draftBox.closest('details')?.setAttribute('open', '');
          draftBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } })))),
      more(rest.length),
      rest.length ? h('div', { class: 'tk-row' }, button('Excel file', { icon: 'download', size: 'sm', onClick: () => void saveExcel([{ name: openMonth, rows: rows(), widths: [8, 24, 8, 24, 14] }], `not-paid-${openMonth}`) }), button('Copy the names', { icon: 'copy', size: 'sm', onClick: async () => (await copyText(rest.map((s) => s.name).join('\n')), toast('Copied to clipboard')) })) : (null as any),
    ];
  }

  // ---------------------------------------------------------------------------
  // Page
  // ---------------------------------------------------------------------------
  const form = h('div', { class: 'pp-form' });
  const note = h('div');
  let people: ReturnType<typeof peopleGroup>;
  function data() {
    const now = shown(school);
    setChildren(note, demoNote(now.demoPeople && !list.length, () => people.el));
    if (d.pid && !now.people.some((s) => s.id === d.pid)) d = blank();
    paintDraft();
    refresh();
  }
  const build = () => rebuild(form, fill);
  function fill() {
    const part = (specs: OptionSpec[]) => renderOptions(specs, (vals, key) => {
      const v = vals[key];
      if (key === 'start') set.start = Number.isInteger(v) && v > 0 && v < 1e8 ? v : 1;
      else (set as any)[key] = v;
      if (key === 'prefix' || key === 'start') paintDraft();
      setChanged();
    }, { initial: set }).el;
    people = peopleGroup(school, ctx, { onChange: () => data() });
    setChildren(form,
      group('New receipt', false, note, draftBox, jump()),
      profileGroup(school, () => refresh(false)),
      people.el,
      group('Look and page', false, thumbs.el, part([
        { key: 'paper', label: 'Paper', type: 'select', options: [{ value: 'a4', label: 'A4, two receipts on a page' }, { value: 'half', label: 'Half A4 (A5)' }, { value: 'slip', label: 'Small slip, 80 mm wide' }], width: 'full' },
        { key: 'copies', label: 'Copies', type: 'segmented', options: [{ value: 'both', label: 'Parent and school' }, { value: 'parent', label: 'Parent only' }] },
        { key: 'lang', label: 'Language of the receipt', type: 'segmented', options: [{ value: 'en', label: 'English' }, { value: 'hi', label: 'हिन्दी' }, { value: 'both', label: 'Both' }] },
        { key: 'colour', label: 'Colour', type: 'color' },
        { key: 'foot', label: 'Line at the end', type: 'text', width: 'full' },
        { key: 'stamp', label: 'Place for a revenue stamp', type: 'checkbox', width: 'full' },
      ])),
      group('Receipt numbers', true, part([
        { key: 'prefix', label: 'Text before the number', type: 'text' }, { key: 'start', label: 'Start at', type: 'number', min: 1, step: 1 },
      ]), h('div', { class: 'tk-hint' }, 'The number counts up by itself. Change the text before it for a new session, and counting starts again. Set the start when you go on from a paper receipt book.')),
      backupGroup(school, () => void restored()));
  }
  async function restored() {
    set = clean(school.get('fees'), hi);
    list = cleanReceipts(await school.receipts());
    view = 'draft';
    d = blank();
    build();
    data();
  }
  school.onOutside(() => void again());
  const lists = panel('Receipts and dues', listBox);
  root.append(stack(storageNote(school), h('div', { class: 'pp' }, form, out.el), lists));
  out.el.insertBefore(status, tools);
  build();
  data();
  await out.draw();
};
export default mount;
