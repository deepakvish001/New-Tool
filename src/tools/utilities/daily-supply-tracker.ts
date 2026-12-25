/** Doodh hisab: daily milk, newspaper, water, tiffin, help. A month calendar, payments and a bill. Kept on this device. */
import {
  h, stack, panel, button, busy, checkbox, field, icon, input, notice, persisted, pickFiles, row, segmented, select, setChildren, toast, copyText, downloadBlob, downloadText,
} from '../../lib/ui';
import type { ToolMount } from '../types';
import { injectStyle } from './_kit';
import { makePdf } from '../documents/_docs-studio';
import { loadFonts } from '../documents/_docs-draw';
import { waLink, waNumber } from '../business/_kit-shop-core';
import { pageJpg, printDoc } from '../india/_cards-print';
import { allDoc, allText, billDoc, billText, dayName, monthName, qty, rows, rs, type Lang } from './_supply-bill';
import { KINDS, bill, clean, comes, dates, empty, firstMonth, newId, okDate, parseBackup, rateOn, setDay, shift, taken, toBackup, weekday, type Data, type Item, type Kind, type Rate } from './_supply-core';

injectStyle(
  'supply',
  `
.dy{display:flex;flex-direction:column;gap:12px}
.dy :is(.tk-col,.tk-panel)>div:empty{display:none}
.dy-main{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);grid-template-rows:auto 1fr;gap:12px;align-items:start}
.dy-main>:nth-child(2){grid-column:2;grid-row:1/3}
.dy-change{background:var(--surface)!important;color:var(--text)!important}
@media (max-width:700px){.dy .tk-btn{min-height:44px;min-width:44px}}
@media (max-width:900px){.dy-main{grid-template-columns:minmax(0,1fr);grid-template-rows:none;gap:8px}.dy-main>:nth-child(2){grid-column:auto;grid-row:auto}.dy{gap:8px}}
.dy-items{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;scroll-snap-type:x proximity}
.dy-items::-webkit-scrollbar{display:none}
.dy-items button{flex:none;display:grid;grid-template-columns:auto auto;gap:0 9px;align-items:center;min-height:58px;padding:8px 15px 8px 11px;border:0;border-radius:17px;background:var(--surface);color:var(--text);font:600 1rem/1.25 var(--font);text-align:left;cursor:pointer;scroll-snap-align:start}
.dy-items button .e{grid-row:1/3;font-size:1.55rem;line-height:1}
.dy-items button small{font-weight:400;font-size:.9rem;color:var(--text-2);font-variant-numeric:tabular-nums}
.dy-items button[aria-pressed=true]{background:var(--pick);color:var(--pick-ink)}
.dy-items button[aria-pressed=true] small{color:inherit}
.dy-items .add{display:flex;gap:7px;color:var(--ink)}
.dy-start{display:grid;grid-template-columns:repeat(auto-fill,minmax(138px,1fr));gap:10px}
.dy-start button{display:flex;flex-direction:column;align-items:flex-start;gap:6px;min-height:96px;padding:14px;border:0;border-radius:18px;background:var(--card);color:var(--text);font:600 1.05rem/1.25 var(--font);cursor:pointer;text-align:left}
.dy-start button:hover{background:var(--tint);color:var(--ink)}
.dy-start .e{font-size:1.9rem;line-height:1.1}
.dy-month{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center;text-align:center;margin-bottom:12px}
.dy-month b{font:600 1.18rem/1.25 var(--display)}
.dy .dy-brush{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));width:100%}
.dy .dy-brush button{padding:6px 4px;line-height:1.2;min-height:46px}
.dy-cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px;margin-top:10px}
.dy-cal .wd{padding:4px 0;text-align:center;font-size:.86rem;color:var(--text-3)}
.dy-cal button{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-height:58px;padding:2px;border:0;border-radius:13px;background:var(--card);color:var(--text);font:600 1.05rem/1.15 var(--font);cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.dy-cal button small{font-weight:600;font-size:.82rem;line-height:1.1;font-variant-numeric:tabular-nums;color:var(--text-2)}
.dy-cal button.none{background:var(--danger-soft);color:var(--danger)}
.dy-cal button.none small{color:inherit}
.dy-cal button.more{background:var(--success-soft)}
.dy-cal button.less{background:var(--warning-soft)}
.dy-cal button:is(.more) small{color:var(--success)}
.dy-cal button:is(.less) small{color:var(--warning)}
.dy-cal button.out{background:none;color:var(--text-3)}
.dy-cal button.later:not(.none,.more,.less){opacity:.62}
.dy-cal button.today{box-shadow:inset 0 0 0 2.5px var(--cat)}
.dy-cal button[aria-current=true]{box-shadow:0 0 0 3px var(--accent)}
.dy-cal .dots{position:absolute;top:5px;right:6px;display:flex;gap:3px}
.dy-cal .dots i{width:7px;height:7px;border-radius:50%;background:var(--cat)}
.dy-cal .dots i.p{background:var(--success)}
.dy-key{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:10px;font-size:.9rem;color:var(--text-2)}
.dy-key span{display:inline-flex;align-items:center;gap:6px}
.dy-key i{width:9px;height:9px;border-radius:50%;background:var(--cat)}
.dy-key i.p{background:var(--success)}
.dy-qty{display:grid;grid-template-columns:52px minmax(0,1fr) 52px;gap:8px;align-items:center}
.dy-qty .tk-input{text-align:center;font-size:1.15rem;font-weight:600}
.dy-qty .tk-btn{width:52px;padding:0;font-size:1.3rem}
.dy-add{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) 44px;gap:8px}
.dy-pay{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.dy-list{display:flex;flex-direction:column}
.dy-list>div{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:8px;align-items:center;min-height:44px;border-bottom:1px solid var(--border);overflow-wrap:anywhere}
.dy-list>div:last-child{border-bottom:0}
.dy-list b{font-weight:600;font-variant-numeric:tabular-nums}
.dy-total{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:8px;padding:13px 16px;border-radius:16px;background:var(--tint);color:var(--ink);font-weight:600}
.dy-total b{font:600 clamp(1.7rem,1.4rem + 1.3vw,2.3rem)/1.1 var(--display)}
.dy-bill>div{display:flex;justify-content:space-between;gap:14px;padding:6px 2px;border-bottom:1px solid var(--border);line-height:1.4}
.dy-bill>div:last-child{border-bottom:0}
.dy-bill>div span:last-child{font-variant-numeric:tabular-nums;white-space:nowrap}
.dy-bill .note{color:var(--text-2);font-size:.93rem}
.dy-bill .strong{font-weight:600}
.dy-wd{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px}
.dy-wd button{min-height:44px;padding:0;border:0;border-radius:12px;background:var(--card);color:var(--text-2);font:600 .92rem/1 var(--font);cursor:pointer}
.dy-wd button[aria-pressed=true]{background:var(--pick);color:var(--pick-ink)}
.dy-hist{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
.dy-hist :is(td,th){padding:9px 4px;border-bottom:1px solid var(--border);text-align:right;font-weight:400}
.dy-hist :is(td,th):first-child{text-align:left}
.dy-hist button{padding:4px 0;border:0;background:none;color:var(--ink);font:600 1rem/1.3 var(--font);text-align:left;cursor:pointer;min-height:44px;text-decoration:underline;text-underline-offset:3px}
`,
);

const EMOJI: Record<Kind, string> = { milk: '🥛', paper: '📰', water: '💧', tiffin: '🍱', help: '🧹', cook: '🍳', own: '📦' };
const KIND_NAME: Record<Kind, string> = { milk: 'Milk', paper: 'Newspaper', water: 'Water can', tiffin: 'Tiffin', help: 'Maid', cook: 'Cook', own: 'Something else' };
/** Words saved with the item, so they are written in the language of the page. */
const START: Record<Kind, { en: [string, string]; hi: [string, string]; pay: Item['pay']; qty: number; rate: number; step: number }> = {
  milk: { en: ['Milk', 'litre'], hi: ['दूध', 'लीटर'], pay: 'day', qty: 1, rate: 6000, step: 0.5 },
  paper: { en: ['Newspaper', ''], hi: ['अख़बार', ''], pay: 'day', qty: 1, rate: 500, step: 1 },
  water: { en: ['Water can', 'can'], hi: ['पानी का कैन', 'कैन'], pay: 'day', qty: 1, rate: 3000, step: 1 },
  tiffin: { en: ['Tiffin', 'tiffin'], hi: ['टिफ़िन', 'टिफ़िन'], pay: 'day', qty: 2, rate: 7000, step: 1 },
  help: { en: ['Maid', ''], hi: ['कामवाली', ''], pay: 'month', qty: 1, rate: 200000, step: 0.5 },
  cook: { en: ['Cook', ''], hi: ['रसोइया', ''], pay: 'month', qty: 1, rate: 300000, step: 0.5 },
  own: { en: ['', ''], hi: ['', ''], pay: 'day', qty: 1, rate: 0, step: 1 },
};
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** "66", "1,250.50" or Hindi digits. */
const number = (s: string): number => {
  const t = s.replace(/[₹,\s]/g, '').replace(/[०-९]/g, (c) => String(c.charCodeAt(0) - 0x966));
  return /^\d*\.?\d*$/.test(t) && /\d/.test(t) ? Number(t) : NaN;
};
const paise = (s: string) => Math.round(number(s) * 100);
const KEY = 'daily-supply';

const mount: ToolMount = (root, ctx) => {
  const page: Lang = document.documentElement.lang === 'hi' ? 'hi' : 'en';
  const loc = page === 'hi' ? 'hi-IN' : 'en-GB';
  let store = persisted<Data>(KEY, empty());
  let d = clean(store.get());
  const ui = persisted<{ lang: Lang; saved: string }>('daily-supply-ui', { lang: page, saved: '' });
  let today = iso(new Date());
  let month = today.slice(0, 7);
  let cur = d.items[0]?.id ?? '';
  let brush = 'none';
  let picked = '';
  let form: { item: Item; isNew: boolean } | null = null;
  const item = () => d.items.find((i) => i.id === cur);
  const root2 = h('div', { class: 'dy' });
  const raw = (t: string) => h('span', { 'data-no-translate': '' }, t);

  const storeWarn = h('div');
  /** The last change is only on the screen. */
  let unsaved = false;
  function save() {
    store.set(d);
    let ok = false;
    try {
      ok = localStorage.getItem('tn:tool:' + KEY) === JSON.stringify(d);
    } catch {
      /* storage is off */
    }
    unsaved = !ok;
    setChildren(storeWarn, !ok && notice('This browser did not save the change. Private windows and full storage do that. Save a backup file now.', 'error'));
    if (ok) void navigator.storage?.persist?.().catch(() => undefined);
  }
  /** Take what is saved now: the same account may be open in another tab. True when it was different. */
  function pull(): boolean {
    if (unsaved) return false;
    const next = persisted<Data>(KEY, empty());
    const got = clean(next.get());
    if (JSON.stringify(got) === JSON.stringify(clean(d))) return false;
    // Nothing is stored although there are entries here: storage is off, so keep what is on the screen.
    if (!got.items.length && d.items.length && !stored()) return false;
    store = next;
    d = got;
    return true;
  }
  const stored = () => {
    try {
      return localStorage.getItem('tn:tool:' + KEY) !== null;
    } catch {
      return false;
    }
  };
  function follow() {
    if (form || !pull()) return;
    if (cur && !item()) cur = d.items[0]?.id ?? '';
    draw();
  }
  const onStorage = (e: StorageEvent) => {
    if (e.key === 'tn:tool:' + KEY) follow();
  };
  addEventListener('storage', onStorage);
  const onShow = () => {
    if (document.hidden) return;
    follow(); // a sleeping tab is not told about changes in another one
    const t = iso(new Date());
    if (t === today) return;
    if (month === today.slice(0, 7)) month = t.slice(0, 7);
    today = t;
    if (!form) draw();
  };
  document.addEventListener('visibilitychange', onShow);
  addEventListener('pageshow', onShow);

  // ----- adding and changing an item -------------------------------------
  const kinds = () =>
    h('div', { class: 'dy-start' }, KINDS.map((k) => h('button', { type: 'button', onClick: () => create(k) }, h('span', { class: 'e', 'aria-hidden': 'true' }, EMOJI[k]), h('span', null, KIND_NAME[k]))));
  function create(k: Kind) {
    const t = START[k];
    form = {
      isNew: true,
      item: { id: newId(), kind: k, name: t[page][0], unit: t[page][1], pay: t.pay, rates: [{ from: '', qty: t.qty, rate: t.rate }], start: `${today.slice(0, 7)}-01`, end: '', days: [0, 1, 2, 3, 4, 5, 6], leave: 0, step: t.step, person: '', phone: '' },
    };
    draw();
    root2.querySelector<HTMLInputElement>('.dy-form input')?.focus();
  }
  function formPanel(): HTMLElement {
    const { isNew } = form!;
    const i: Item = structuredClone(form!.item);
    const err = h('div');
    const text = (v: string, set: (s: string) => void, o: { placeholder?: string; mode?: string; max?: number } = {}) => input({ value: v, placeholder: o.placeholder, onInput: set, attrs: { maxlength: o.max ?? 60, autocomplete: 'off', inputmode: o.mode } });
    // The newest rate is the one shown. Older ones are kept for older months.
    const last = i.rates[i.rates.length - 1];
    let rate = last.rate ? String(last.rate / 100) : '';
    let q = String(last.qty);
    let sun = last.sunday === undefined ? '' : String(last.sunday / 100);
    let since = '';
    const rateIn = text(rate, (s) => (rate = s), { mode: 'decimal' });
    const qtyIn = text(q, (s) => (q = s), { mode: 'decimal' });
    const sunIn = text(sun, (s) => (sun = s), { mode: 'decimal', placeholder: 'Same' });
    const unitIn = text(i.unit, (s) => (i.unit = s.trim()), { max: 20, placeholder: page === 'hi' ? 'लीटर, कैन, किलो' : 'litre, can, kg' });
    const leaveIn = text(String(i.leave), (s) => (i.leave = number(s)), { mode: 'decimal' });
    const qtyF = field('Usual quantity each day', qtyIn);
    const unitF = field('Unit', unitIn);
    const rateF = field('Rate', rateIn);
    const sunF = field('Rate on Sunday (if different)', sunIn);
    const leaveF = field('Days off in a month without a cut', leaveIn);
    const payHint = h('div', { class: 'tk-hint' });
    const pay = segmented([{ value: 'day', label: 'By quantity' }, { value: 'month', label: 'Monthly pay' }], { value: i.pay, onChange: (v) => ((i.pay = v as Item['pay']), sync()) });
    const wd = h('div', { class: 'dy-wd' });
    const drawWd = () =>
      setChildren(
        wd,
        weekNames('short').map((n, k) => h('button', { type: 'button', 'aria-pressed': String(i.days.includes(k)), onClick: () => ((i.days = i.days.includes(k) ? i.days.filter((x) => x !== k) : [...i.days, k]), drawWd()) }, n)),
      );
    drawWd();
    const startIn = input({ type: 'date', value: i.start, onInput: (v) => (i.start = v) });
    const endIn = input({ type: 'date', value: i.end, onInput: (v) => (i.end = v) });
    const sinceIn = input({ type: 'date', value: '', onInput: (v) => (since = v) });
    const sinceF = field('New rate and quantity count from', sinceIn, 'Leave empty to correct the old rate instead. A date keeps the earlier days as they were.');
    function sync() {
      const m = i.pay === 'month';
      qtyF.hidden = unitF.hidden = m;
      sunF.hidden = i.kind !== 'paper' || m;
      leaveF.hidden = !m;
      rateF.querySelector('.tk-label')!.textContent = m ? 'Pay for a month (₹)' : 'Rate for one (₹)';
      payHint.textContent = m ? 'A day off is cut by the pay divided by the days of that month. Half a day counts half.' : 'Each day costs its quantity times the rate.';
    }
    sync();
    const old = i.rates.slice(0, -1);
    const done = () => {
      try {
        i.name = i.name.trim();
        if (!i.name) throw new Error('Enter a name.');
        const r = paise(rate);
        if (!(r >= 0)) throw new Error(i.pay === 'month' ? 'Enter the pay for a month.' : 'Enter the rate.');
        const n = i.pay === 'month' ? 1 : number(q);
        if (!(n > 0) || n > 1000) throw new Error('Enter the usual quantity, for example 1 or 0.5.');
        if (!okDate(i.start)) throw new Error('Choose the date from which to count.');
        if (i.end && !okDate(i.end)) throw new Error('The last day is not a complete date.');
        if (since && !okDate(since)) throw new Error('The date of the new rate is not complete.');
        if (i.end && i.end < i.start) throw new Error('The last day is before the first day.');
        if (!i.days.length) throw new Error('Choose at least one weekday.');
        if (!(i.leave >= 0 && i.leave <= 31)) throw new Error('Enter how many days off are free, 0 to 31.');
        const now: Rate = { from: last.from, qty: n, rate: r };
        if (i.kind === 'paper' && i.pay === 'day' && sun.trim()) {
          now.sunday = paise(sun);
          if (!(now.sunday >= 0)) throw new Error('The rate on Sunday is not a number.');
        }
        if (!isNew && since) {
          if (since <= i.start || (last.from && since <= last.from)) throw new Error('The new rate has to start after the earlier one.');
          i.rates = [...i.rates, { ...now, from: since }];
        } else i.rates[i.rates.length - 1] = now;
        // How much one tap on Less or More is: half a litre, one can, a quarter when the usual is below one.
        if (i.pay === 'day') i.step = Number.isInteger(n) ? (i.kind === 'milk' ? 0.5 : 1) : n < 1 ? 0.25 : 0.5;
        pull(); // another tab may have written while this form was open
        const at = d.items.findIndex((x) => x.id === i.id);
        if (at < 0) d.items.push(i);
        else d.items[at] = i;
        cur = i.id;
        form = null;
        save();
        draw();
      } catch (e: any) {
        setChildren(err, notice(e?.message ?? String(e), 'error'));
      }
    };
    return panel(
      isNew ? 'New entry' : 'Change this entry',
      h(
        'div',
        { class: 'tk-col dy-form' },
        field('Name', text(i.name, (s) => (i.name = s), { placeholder: page === 'hi' ? 'जैसे: दही' : 'For example: curd' })),
        field('How it is paid', pay),
        payHint,
        h('div', { class: 'dy-pay' }, qtyF, unitF),
        h('div', { class: 'dy-pay' }, rateF, sunF, leaveF),
        !isNew && sinceF,
        old.length > 0 &&
          h(
            'div',
            { class: 'tk-col', style: 'gap:6px' },
            h('div', { class: 'tk-hint', 'data-no-translate': '' }, i.rates.map((r) => `${r.from ? dayName(r.from, page) : dayName(i.start, page)}: ${i.pay === 'day' ? `${qty(r.qty)}${i.unit ? ` ${i.unit}` : ''} × ` : ''}${rs(r.rate)}`).join(' → ')),
            row(button('Take back the last rate change', { size: 'sm', icon: 'undo-2', onClick: () => ((form = { item: { ...i, rates: old }, isNew }), draw()) })),
          ),
        field('Comes on', wd),
        h('div', { class: 'dy-pay' }, field('First day', startIn), field('Last day (if stopped)', endIn)),
        h('div', { class: 'dy-pay' }, field('Person (optional)', text(i.person, (s) => (i.person = s.trim()))), field('Mobile (optional)', text(i.phone, (s) => (i.phone = s.trim()), { mode: 'tel', max: 20 }))),
        err,
        row(
          button('Save', { variant: 'primary', icon: 'check', onClick: done }),
          button('Cancel', { variant: 'ghost', onClick: () => ((form = null), draw()) }),
          !isNew &&
            button('Delete', {
              variant: 'danger',
              icon: 'trash',
              onClick: () => {
                if (!confirm('Delete this entry with all its days and payments?')) return;
                pull();
                d.items = d.items.filter((x) => x.id !== i.id);
                delete d.days[i.id];
                d.pays = d.pays.filter((p) => p.item !== i.id);
                cur = d.items[0]?.id ?? '';
                form = null;
                save();
                draw();
              },
            }),
        ),
      ),
    );
  }
  const weekNames = (w: 'short' | 'narrow') => Array.from({ length: 7 }, (_, k) => new Date(Date.UTC(2023, 0, 1 + k)).toLocaleDateString(loc, { weekday: w, timeZone: 'UTC' }));

  // ----- calendar --------------------------------------------------------
  const itemBar = h('div', { class: 'dy-items' });
  const calBox = h('div');
  const side = h('div', { class: 'tk-col' });
  const rest = h('div', { class: 'tk-col' });
  const dayBox = h('div');

  function tap(i: Item, date: string) {
    if (brush === 'open') {
      picked = picked === date ? '' : date;
      return refresh();
    }
    const day = d.days[i.id]?.[date] ?? {};
    const usual = comes(i, date) ? rateOn(i, date).qty : 0;
    const now = taken(d, i, date);
    const one = rateOn(i, date).qty || 1;
    let q = usual;
    if (brush === 'none') q = usual ? (now === usual ? 0 : usual) : now ? 0 : one;
    else if (brush === 'more') q = i.pay === 'month' ? Math.min(2, now + i.step) : now + i.step;
    else q = Math.max(0, now - i.step);
    setDay(d, i, date, { ...day, q });
    if (picked) picked = date;
    save();
    refresh();
  }
  const unitOf = (i: Item, l: Lang) => (i.pay === 'month' ? (l === 'hi' ? ' दिन काम' : ' days worked') : i.unit ? ` ${i.unit}` : '');
  function calendar(i: Item): HTMLElement {
    const all = dates(month);
    const pad = weekday(all[0]);
    const paid = new Set(d.pays.filter((p) => p.item === i.id).map((p) => p.date));
    const focus = (document.activeElement as HTMLElement)?.dataset?.date;
    const el = h(
      'div',
      { class: 'dy-cal' },
      weekNames('short').map((n) => h('div', { class: 'wd', 'aria-hidden': 'true' }, n)),
      Array.from({ length: pad }, () => h('div')),
      all.map((date) => {
        const on = comes(i, date);
        const usual = on ? rateOn(i, date).qty : 0;
        const q = taken(d, i, date);
        const cls = [date === today && 'today', date > today && 'later', !on && !q && 'out', on && !q && 'none', q > usual && 'more', q && q < usual && 'less'].filter(Boolean).join(' ');
        const x = d.days[i.id]?.[date]?.extras?.length;
        const words = on && !q ? (i.pay === 'month' ? 'off' : 'none') : q ? (i.pay === 'month' && q === 1 ? '✓' : qty(q)) : '';
        return h(
          'button',
          { type: 'button', class: cls, dataset: { date }, 'aria-current': date === picked ? 'true' : undefined, 'aria-label': `${dayName(date, page)}: ${qty(q)}${unitOf(i, page)}`, onClick: () => tap(i, date) },
          h('span', null, String(Number(date.slice(8)))),
          h('small', null, words || '\u00a0'),
          (x || paid.has(date)) && h('span', { class: 'dots' }, x ? h('i') : null, paid.has(date) ? h('i', { class: 'p' }) : null),
        );
      }),
    );
    if (focus) queueMicrotask(() => el.querySelector<HTMLElement>(`[data-date="${focus}"]`)?.focus({ preventScroll: true }));
    return el;
  }
  const HINT: Record<string, string> = {
    none: 'Tap a day on which nothing came. Tap it again to set it back.',
    noneM: 'Tap a day off. Tap it again to set it back.',
    less: 'Each tap takes a little off that day.',
    more: 'Each tap adds a little to that day.',
    open: 'Tap a day to type the exact quantity or add something extra.',
  };
  function calPanel(i: Item): HTMLElement {
    const seg = segmented([{ value: 'none', label: i.pay === 'month' ? 'Day off' : 'Nothing' }, { value: 'less', label: 'Less' }, { value: 'more', label: 'More' }, { value: 'open', label: 'Open day' }], {
      value: brush,
      onChange: (v) => {
        brush = v;
        if (v !== 'open') picked = '';
        refresh();
      },
    });
    seg.classList.add('dy-brush');
    seg.setAttribute('aria-label', 'What a tap on a day does');
    const go = (n: number) => () => ((month = shift(month, n)), (picked = ''), draw());
    return panel(
      null,
      h('div', { class: 'dy-month' }, button('', { icon: 'chevron-left', title: 'Month before', variant: 'ghost', onClick: go(-1) }), h('b', { 'data-no-translate': '' }, monthName(month, page)), button('', { icon: 'chevron-right', title: 'Next month', variant: 'ghost', onClick: go(1) })),
      seg,
      h('div', { class: 'tk-hint', style: 'margin-top:8px' }, HINT[brush === 'none' && i.pay === 'month' ? 'noneM' : brush]),
      calendar(i),
      h('div', { class: 'dy-key' }, h('span', null, h('i'), 'Something extra'), h('span', null, h('i', { class: 'p' }), 'Payment')),
    );
  }
  function dayPanel(i: Item): HTMLElement | null {
    if (!picked) return null;
    const date = picked;
    const day = () => d.days[i.id]?.[date] ?? {};
    const put = (q: number) => {
      setDay(d, i, date, { ...day(), q });
      save();
      refresh();
    };
    const q = taken(d, i, date);
    const box = input({ value: qty(q).replace(/,/g, ''), attrs: { inputmode: 'decimal', 'aria-label': 'Quantity on this day' }, onChange: (v) => {
      const n = number(v);
      if (!(n >= 0) || n > 10000) return toast('Enter a quantity, for example 1 or 1.5', 'error');
      put(i.pay === 'month' ? Math.min(2, n) : n);
    } });
    const what = input({ placeholder: page === 'hi' ? 'जैसे: पनीर' : 'For example: paneer', attrs: { maxlength: 60, 'aria-label': 'Name of the extra item' } });
    const cost = input({ placeholder: '₹', attrs: { inputmode: 'decimal', 'aria-label': 'Amount' } });
    const addX = () => {
      const a = paise(cost.value);
      if (!(a > 0)) return toast('Enter the amount for the extra item', 'error');
      setDay(d, i, date, { q, ...day(), extras: [...(day().extras ?? []), { name: what.value.trim(), amount: a }] });
      save();
      refresh();
    };
    cost.addEventListener('keydown', (e) => e.key === 'Enter' && addX());
    return panel(
      { title: ' ', actions: [button('', { icon: 'x', size: 'sm', variant: 'ghost', title: 'Close', onClick: () => ((picked = ''), refresh()) })], class: 'dy-day' },
      h(
        'div',
        { class: 'tk-col' },
        field(i.pay === 'month' ? 'Worked on this day (1 = full, 0.5 = half)' : 'Taken on this day', h('div', { class: 'dy-qty' }, button('−', { title: 'Less', onClick: () => put(Math.max(0, q - i.step)) }), box, button('+', { title: 'More', onClick: () => put(i.pay === 'month' ? Math.min(2, q + i.step) : q + i.step) }))),
        field('Something extra on this day', h('div', { class: 'dy-add' }, what, cost, button('', { icon: 'plus', title: 'Add', onClick: addX }))),
        (day().extras?.length ?? 0) > 0 &&
          h('div', { class: 'dy-list' }, day().extras!.map((x, k) => h('div', null, x.name ? raw(x.name) : h('span', null, 'Extra'), h('b', null, rs(x.amount)), button('', { icon: 'trash', size: 'sm', variant: 'ghost', title: 'Remove', onClick: () => {
            setDay(d, i, date, { q, ...day(), extras: day().extras!.filter((_, n) => n !== k) });
            save();
            refresh();
          } })))),
      ),
    );
  }

  // ----- bill and payments -----------------------------------------------
  let payDate = '';
  function billPanel(i: Item): HTMLElement {
    const b = bill(d, i, month, today);
    const lang = ui.get().lang;
    const act = (label: string, ic: string, fn: () => Promise<unknown>) => {
      const el: HTMLButtonElement = button(label, { icon: ic, onClick: () => busy(el, fn).catch((e) => toast(e?.message ?? String(e), 'error', 4000)) });
      return el;
    };
    const doc = async () => (await loadFonts(), billDoc(i, bill(d, i, month, today), ui.get().lang));
    const txt = () => billText(i, bill(d, i, month, today), ui.get().lang);
    return panel(
      'Bill for this month',
      h('div', { class: 'dy-total' }, h('span', null, b.total < 0 ? 'Paid ahead' : 'To pay'), h('b', null, rs(Math.abs(b.total)))),
      h('div', { class: 'dy-bill', 'data-no-translate': '' }, rows(i, b, page).map((r) => h('div', { class: r.note ? 'note' : r.strong ? 'strong' : '' }, h('span', null, r.label), r.value ? h('span', null, r.value) : null))),
      h(
        'div',
        { class: 'tk-col' },
        field('Language of the bill', segmented([{ value: 'en', label: 'English' }, { value: 'hi', label: 'Hindi' }], { value: lang, onChange: (v) => ui.set({ ...ui.get(), lang: v as Lang }) })),
        row(
          button('WhatsApp', { icon: 'phone', variant: 'primary', title: 'Opens WhatsApp with the bill ready. You press send.', onClick: () => window.open(waLink(i.phone, txt()), '_blank', 'noopener') }),
          button('Copy text', { icon: 'copy', onClick: async () => (await copyText(txt()), toast('Bill copied')) }),
          act('Picture', 'image', async () => downloadBlob(await pageJpg(await doc(), 0, 200), `hisab-${month}.jpg`)),
          act('PDF', 'file-text', async () => downloadBlob(makePdf(await doc()), `hisab-${month}.pdf`)),
          act('Print', 'printer', async () => printDoc(await doc())),
        ),
        i.phone && !waNumber(i.phone) && h('div', { class: 'tk-hint' }, 'The mobile number does not look right, so WhatsApp will ask for the chat.'),
      ),
    );
  }
  function payPanel(i: Item): HTMLElement {
    const list = d.pays.filter((p) => p.item === i.id && p.date.startsWith(month)).sort((a, b) => (a.date < b.date ? -1 : 1));
    const amount = input({ placeholder: '₹', attrs: { inputmode: 'decimal', autocomplete: 'off' } });
    const date = input({ type: 'date', value: payDate || (month === today.slice(0, 7) ? today : `${month}-01`), onInput: (v) => (payDate = v) });
    const adv = checkbox('This is an advance');
    const add = () => {
      const a = paise(amount.value);
      if (!(a > 0)) return toast('Enter the amount that was paid', 'error');
      if (!okDate(date.value)) return toast('Choose the date of the payment', 'error');
      d.pays.push({ id: newId(), item: i.id, date: date.value, amount: a, advance: adv.input.checked });
      if (!date.value.startsWith(month)) toast('Saved in the month of its date');
      payDate = '';
      save();
      refresh();
    };
    amount.addEventListener('keydown', (e) => e.key === 'Enter' && add());
    return panel(
      'Payments',
      h(
        'div',
        { class: 'tk-col' },
        list.length > 0 &&
          h('div', { class: 'dy-list' }, list.map((p) => h('div', null, h('div', null, raw(dayName(p.date, page)), p.advance ? h('div', { class: 'tk-hint' }, 'Advance') : null), h('b', null, rs(p.amount)), button('', { icon: 'trash', size: 'sm', variant: 'ghost', title: 'Remove', onClick: () => {
            d.pays = d.pays.filter((x) => x.id !== p.id);
            save();
            refresh();
          } })))),
        h('div', { class: 'dy-pay' }, field('Paid (₹)', amount), field('On', date)),
        adv,
        button('Add payment', { icon: 'plus', onClick: add }),
        h('div', { class: 'tk-hint' }, 'What is left, or paid ahead, moves to the next month by itself.'),
      ),
    );
  }
  function lastMonths(i: Item): HTMLElement | null {
    const first = firstMonth(d, i);
    const list: string[] = [];
    for (let m = today.slice(0, 7); m >= first && list.length < 12; m = shift(m, -1)) list.push(m);
    if (list.length < 2) return null;
    return panel(
      'Last months',
      h(
        'table',
        { class: 'dy-hist' },
        h('thead', null, h('tr', null, ['Month', 'Cost', 'Paid', 'Left'].map((t) => h('th', null, t)))),
        h('tbody', null, list.map((m) => {
          const b = bill(d, i, m, today);
          return h('tr', null, h('td', null, h('button', { type: 'button', 'data-no-translate': '', onClick: () => ((month = m), (picked = ''), draw(), root2.scrollIntoView({ block: 'start' })) }, monthName(m, page))), h('td', null, rs(b.supply + b.extra)), h('td', null, rs(b.paid)), h('td', null, rs(b.total)));
        })),
      ),
    );
  }
  function allPanel(): HTMLElement | null {
    if (d.items.length < 2) return null;
    const list = () => d.items.map((i) => ({ i, b: bill(d, i, month, today) })).filter((x) => x.b.total || x.b.supply || x.b.extra);
    const l = list();
    const pic: HTMLButtonElement = button('Picture', { icon: 'image', onClick: () => busy(pic, async () => (await loadFonts(), downloadBlob(await pageJpg(allDoc(list(), month, ui.get().lang), 0, 200), `hisab-${month}.jpg`))).catch((e) => toast(e?.message ?? String(e), 'error')) });
    return panel(
      'Everything this month',
      h('div', { class: 'dy-total' }, h('span', null, 'To pay in all'), h('b', null, rs(l.reduce((a, x) => a + Math.max(0, x.b.total), 0)))),
      h('div', { class: 'dy-bill' }, l.map(({ i, b }) => h('div', null, raw(`${EMOJI[i.kind]} ${i.name}`), h('span', null, b.total < 0 ? h('span', null, 'Paid ahead') : null, b.total < 0 ? ' ' : null, rs(Math.abs(b.total)))))),
      h('div', { style: 'margin-top:10px' }, row(button('Copy text', { icon: 'copy', onClick: async () => (await copyText(allText(list(), month, ui.get().lang)), toast('Bill copied')) }), pic)),
    );
  }

  // ----- backup ----------------------------------------------------------
  const backBox = h('div');
  const backup = () => {
    const at = ui.get().saved;
    return panel(
      'Backup',
      h(
        'div',
        { class: 'tk-col' },
        h('div', { class: 'tk-hint' }, 'Everything is kept only in this browser. It is lost when the browser data is cleared or the phone is changed, so save a backup file now and then.'),
        at ? h('div', { class: 'tk-hint' }, 'Last backup: ', raw(new Date(at).toLocaleDateString(loc, { day: 'numeric', month: 'long', year: 'numeric' }))) : null,
        row(
          button('Save backup file', {
            icon: 'download',
            disabled: !d.items.length,
            onClick: () => {
              downloadText(toBackup(d), `doodh-hisab-backup-${today}.json`, 'application/json');
              ui.set({ ...ui.get(), saved: new Date().toISOString() });
            },
          }),
          button('Open backup file', {
            icon: 'folder-open',
            onClick: async () => {
              const [f] = await pickFiles('.json,application/json');
              if (!f) return;
              try {
                if (f.size > 20e6) throw new Error('This file is too large to be a backup of this tool.');
                const { savedAt, ...b } = parseBackup(await f.text());
                const put = () => {
                  d = b;
                  cur = d.items[0]?.id ?? '';
                  picked = '';
                  save();
                  setChildren(backBox);
                  draw();
                  toast('Backup opened');
                };
                if (!d.items.length) return put();
                setChildren(
                  backBox,
                  notice(
                    h('div', { class: 'tk-col', style: 'gap:8px' }, h('div', null, `The backup has ${b.items.length} entries, this device has ${d.items.length}. Opening it removes what is on this device now.`), Date.parse(savedAt) ? h('div', null, 'Saved on: ', raw(new Date(savedAt).toLocaleDateString(loc, { day: 'numeric', month: 'long', year: 'numeric' }))) : null, row(button('Replace with the backup', { variant: 'primary', onClick: put }), button('Cancel', { variant: 'ghost', onClick: () => setChildren(backBox) }))),
                    'warn',
                  ),
                );
              } catch (e: any) {
                setChildren(backBox, notice(e?.message ?? 'This file could not be read.', 'error'));
              }
            },
          }),
        ),
        backBox,
      ),
    );
  };

  // ----- drawing ---------------------------------------------------------
  function drawBar() {
    setChildren(
      itemBar,
      d.items.map((i) =>
        h('button', { type: 'button', 'aria-pressed': String(i.id === cur && !form), onClick: () => ((cur = i.id), (form = null), (picked = ''), draw()) }, h('span', { class: 'e', 'aria-hidden': 'true' }, EMOJI[i.kind]), raw(i.name), h('small', null, rs(bill(d, i, month, today).total))),
      ),
      h('button', { type: 'button', class: 'add', onClick: () => ((cur = ''), (form = null), draw()) }, icon('plus'), h('span', null, 'Add')),
    );
  }
  /** After a change on a day: keep the page where it is. */
  function refresh() {
    const i = item();
    if (!i) return draw();
    drawBar();
    setChildren(calBox, calPanel(i));
    const dp = dayPanel(i);
    setChildren(dayBox, dp);
    if (dp) dp.querySelector('.tk-panel-title > span')!.replaceChildren(raw(dayName(picked, page)));
    setChildren(side, billPanel(i), payPanel(i));
    setChildren(rest, lastMonths(i), allPanel(), backup());
  }
  function draw() {
    const i = item();
    if (form) return setChildren(root2, storeWarn, d.items.length > 0 && (drawBar(), itemBar), formPanel());
    if (!i) {
      drawBar();
      return setChildren(
        root2,
        storeWarn,
        d.items.length > 0 && itemBar,
        panel('What comes to your home?', h('div', { class: 'tk-col' }, h('div', { class: 'tk-hint' }, 'Choose one. You set the usual quantity and rate once, and then only tap the days that were different.'), kinds())),
        backup(),
      );
    }
    setChildren(
      root2,
      storeWarn,
      itemBar,
      h('div', { class: 'dy-main' }, h('div', { class: 'tk-col' }, calBox, dayBox, row(button('Change rate, quantity or name', { icon: 'settings', onClick: () => ((form = { item: i, isNew: false }), draw()), attrs: { class: 'tk-btn dy-change' } }))), side, rest),
    );
    refresh();
  }
  draw();
  root.append(stack(root2));
  const end = () => {
    removeEventListener('storage', onStorage);
    document.removeEventListener('visibilitychange', onShow);
    removeEventListener('pageshow', onShow);
  };
  ctx.signal.addEventListener('abort', end);
  return end;
};
export default mount;
