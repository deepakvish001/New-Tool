/** Trip and flat expenses of a group: who paid, who owes, and the fewest payments to settle. Kept on this device. */
import { h, stack, panel, button, busy, field, icon, input, notice, pickFiles, money, row, segmented, select, setChildren, toast, copyText, downloadBlob, downloadText } from '../../lib/ui';
import type { ToolMount } from '../types';
import { CURRENCIES, currencySymbol, injectStyle } from './_kit';
import { rs } from './_supply-bill';
import { parseMoney as money2, plain, waLink } from '../business/_kit-shop-core';
import { buildUpiUri, VPA_RE } from '../india/_upi';
import { digits, cut, excelDay, keeper, isoDay, newId, niceDate, pageLang, raw, readJson, textInput, toolLink, type Lang } from './_family-store';
import { balances, CATS, clean, cleanGroup, EXACT, items, merge, owed, people, person, problem, settle, sum, type Cat, type Data, type Entry, type Group, type Mode, type Pay, type Person } from './_family-split';
const parseMoney = (s: string) => money2(digits(s));

injectStyle(
  'family-split',
  `
.gx-e{display:grid;grid-template-columns:42px minmax(0,1fr) auto;gap:1px 11px;align-items:center;width:100%;min-height:62px;padding:8px 4px;border:0;border-bottom:1px solid var(--border);background:none;color:var(--text);font:inherit;text-align:left;cursor:pointer}
.gx-e:last-child{border-bottom:0}
.gx-e:hover{background:var(--tint-soft)}
.gx-e .i{grid-row:1/3;display:grid;place-items:center;width:42px;height:42px;border-radius:13px;background:var(--card);font-size:1.35rem;line-height:1}
.gx-e b{font-weight:600;overflow-wrap:anywhere;align-self:end}
.gx-e .a{font-weight:600;font-variant-numeric:tabular-nums;align-self:end;text-align:right}
.gx-e small{color:var(--text-2);font-size:.92rem;line-height:1.3;align-self:start;overflow-wrap:anywhere}
.gx-day{padding:12px 4px 2px;color:var(--text-2);font-weight:600;font-size:.93rem}
.gx-who{display:flex;flex-direction:column;gap:6px}
.gx-who>div{display:grid;grid-template-columns:minmax(0,1fr) minmax(110px,150px);gap:10px;align-items:center;min-height:48px}
.gx-who .tk-check{min-width:0;overflow-wrap:anywhere}
.gx-who .v{text-align:right;font-variant-numeric:tabular-nums;color:var(--text-2)}
.gx-who .tk-input{text-align:right}
.gx-bal{display:flex;flex-direction:column;gap:9px}
.gx-bal>div{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px;align-items:baseline}
.gx-bal b{font-weight:600;overflow-wrap:anywhere}
.gx-bal .v{font-weight:600;font-variant-numeric:tabular-nums;text-align:right}
.gx-bal .get .v{color:var(--success)}
.gx-bal .pay .v{color:var(--danger)}
.gx-bal .bar{grid-column:1/-1;height:8px;border-radius:8px;background:var(--surface-3);overflow:hidden}
.gx-bal .bar i{display:block;height:100%;border-radius:8px;background:var(--success)}
.gx-bal .pay .bar i{background:var(--danger)}
.gx-pay{padding:12px 14px;border-radius:16px;background:var(--card);display:grid;gap:8px}
.gx-pay .t{display:flex;justify-content:space-between;gap:12px;align-items:baseline;font-size:1.05rem}
.gx-pay .t>:first-child{overflow-wrap:anywhere}
.gx-pay .t b{font:600 1.35rem/1.2 var(--display);font-variant-numeric:tabular-nums;white-space:nowrap}
.gx-qr{display:flex;flex-wrap:wrap;gap:14px;align-items:center}
.gx-qr canvas{width:168px;height:168px;border-radius:12px;background:#fff;image-rendering:pixelated}
.gx-qr>div{flex:1 1 190px;display:grid;gap:8px}
.gx-cat>div{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:3px 12px;padding:6px 0}
.gx-cat .bar{grid-column:1/-1;height:8px;border-radius:8px;background:var(--surface-3);overflow:hidden}
.gx-cat .bar i{display:block;height:100%;background:var(--cat);border-radius:8px}
.gx-cat span:nth-child(2){font-variant-numeric:tabular-nums}
.gx-left{font-weight:600;padding:9px 13px;border-radius:13px;background:var(--card)}
.gx-left.bad{background:var(--warning-soft);color:var(--warning)}
.gx-left.ok{background:var(--success-soft);color:var(--success)}
.gx-name{display:grid;grid-template-columns:minmax(0,1fr) 44px;gap:8px}
`,
);
const CAT: Record<Cat, { e: string; en: string; hi: string }> = {
  food: { e: '🍽️', en: 'Food', hi: 'खाना' }, travel: { e: '🚕', en: 'Travel', hi: 'सफ़र' }, stay: { e: '🏨', en: 'Stay', hi: 'ठहरना' }, grocery: { e: '🛒', en: 'Groceries', hi: 'राशन' }, rent: { e: '🏠', en: 'Rent', hi: 'किराया' },
  bills: { e: '💡', en: 'Electricity, gas, internet', hi: 'बिजली, गैस, इंटरनेट' }, shopping: { e: '🛍️', en: 'Shopping', hi: 'ख़रीदारी' }, fun: { e: '🎟️', en: 'Tickets and fun', hi: 'टिकट और मौज' }, other: { e: '📌', en: 'Other', hi: 'दूसरा' },
};
const GROUP_APP = 'tuloza-group-expense-group';
const pctText = (v: number) => String(v / 100);

const mount: ToolMount = (root, ctx) => {
  const page = pageLang();
  const box = h('div', { class: 'fm' });
  const k = keeper<Data>({ key: 'group-expenses', app: 'tuloza-group-expenses', file: 'group-expenses-backup', empty: () => ({ groups: [] }), clean, count: (d) => d.groups.length, changed: () => ((view = null), draw()) });
  let cur = k.data.groups[0]?.id ?? '';
  let view: { k: 'group'; g: Group; isNew: boolean } | { k: 'entry'; e: Entry; isNew: boolean } | null = null;
  let lang: Lang = page;
  let openPay = '';
  let all = false;
  const group = () => k.data.groups.find((g) => g.id === cur);
  const name = (g: Group, id: string) => g.people.find((p) => p.id === id)?.name ?? '?';
  const mo = (g: Group, p: number) => (g.cur === 'INR' ? rs(p) : money(p / 100, g.cur));
  const save = () => k.save();
  const go = (v: typeof view) => {
    view = v;
    openPay = '';
    draw();
    box.scrollIntoView({ block: 'start' });
  };

  // ----- group form ------------------------------------------------------
  function groupPanel(v: { g: Group; isNew: boolean }) {
    const g = structuredClone(v.g);
    const err = h('div');
    const names = h('div', { class: 'tk-col', style: 'gap:8px' });
    const drawNames = (focus = -1) => {
      const list = people(g);
      setChildren(
        names,
        list.map((p, i) =>
          h('div', { class: 'gx-name' }, textInput(p.name, (s) => ((p.name = s), (p.at = Date.now())), { max: 40, label: 'Name', placeholder: page === 'hi' ? `नाम ${i + 1}` : `Name ${i + 1}` }), button('', { icon: 'x', variant: 'ghost', title: 'Remove', onClick: () => {
            if (g.items.some((e) => !e.gone && (p.id in e.paid || p.id in e.split))) return toast('This person is in an entry. Change or delete those entries first.', 'error', 4000);
            if (v.isNew || !v.g.people.some((q) => q.id === p.id)) g.people = g.people.filter((q) => q !== p);
            else (p.gone = true), (p.at = Date.now());
            drawNames();
          } })),
        ),
        row(button('Add person', { icon: 'plus', size: 'sm', onClick: () => (g.people.push(person('')), drawNames(list.length)) })),
      );
      const el = names.querySelectorAll('input')[focus];
      el?.focus();
      names.querySelectorAll('input').forEach((x, i, l) => x.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        if (l[i + 1]) l[i + 1].focus();
        else g.people.push(person('')), drawNames(l.length);
      }));
    };
    drawNames();
    const done = () => {
      const list = people(g);
      for (const p of list) p.name = p.name.trim();
      const used = (p: Person) => g.items.some((e) => p.id in e.paid || p.id in e.split);
      const left = list.filter((p) => p.name || used(p));
      const same = left.find((p, i) => left.some((q, j) => j < i && q.name.toLowerCase() === p.name.toLowerCase()));
      const bad = left.some((p) => !p.name) ? 'A person in an entry needs a name.' : left.length < 2 ? 'Enter at least two people.' : same ? 'Two people have the same name. Add a letter so you can tell them apart.' : '';
      if (bad) return setChildren(err, notice(bad, 'error'));
      g.people = g.people.filter((p) => p.gone || left.includes(p));
      g.name = g.name.trim() || (page === 'hi' ? 'हमारा ग्रुप' : 'Our group');
      g.at = Date.now();
      const at = k.data.groups.findIndex((x) => x.id === g.id);
      if (at < 0) k.data.groups.push(g);
      else k.data.groups[at] = g;
      cur = g.id;
      save();
      go(null);
    };
    return panel(
      v.isNew ? 'New group' : 'Group and people',
      h(
        'div',
        { class: 'tk-col' },
        h('div', { class: 'fm-two' }, field('What is it for?', textInput(g.name, (s) => (g.name = s), { placeholder: page === 'hi' ? 'जैसे: मनाली ट्रिप, फ़्लैट 302' : 'For example: Manali trip, Flat 302' })), field('Currency', select(page === 'hi' ? CURRENCIES.map((c) => ({ value: c.value, label: `${c.value} (${currencySymbol(c.value)})` })) : CURRENCIES, { value: g.cur, onChange: (c) => (g.cur = c), attrs: { 'data-no-translate': '' } }))),
        field('Who is in it?', names),
        err,
        row(
          button(v.isNew ? 'Start the group' : 'Save', { variant: 'primary', icon: 'check', onClick: done }),
          k.data.groups.length > 0 && button('Cancel', { variant: 'ghost', onClick: () => go(null) }),
          !v.isNew &&
            button('Delete group', { variant: 'danger', icon: 'trash', onClick: () => {
              if (!confirm('Delete this group with all its entries?')) return;
              k.data.groups = k.data.groups.filter((x) => x.id !== g.id);
              cur = k.data.groups[0]?.id ?? '';
              save();
              go(null);
            } }),
        ),
        v.isNew && h('div', null, h('span', null, 'Only one restaurant bill to share?'), ' ', toolLink('split-bill', 'Use the split bill calculator', false), '.'),
      ),
    );
  }

  // ----- entry form ------------------------------------------------------
  function entryPanel(v: { e: Entry; isNew: boolean }) {
    const g = group()!;
    const e = structuredClone(v.e);
    const err = h('div');
    const inside = people(g).concat(g.people.filter((p) => p.gone && (p.id in e.paid || p.id in e.split)));
    const back = e.kind === 'back';
    let several = Object.keys(e.paid).length > 1;
    /** What was typed, so that switching between the ways to split keeps it. */
    const typed: Record<Mode, Record<string, string>> = { equal: {}, share: {}, exact: {}, percent: {} };
    const on = new Set(Object.keys(e.split));
    for (const [i, n] of Object.entries(e.split)) if (e.mode !== 'equal') typed[e.mode][i] = e.mode === 'exact' ? plain(n) : pctText(n);
    const paidText: Record<string, string> = Object.fromEntries(Object.entries(e.paid).map(([i, n]) => [i, plain(n)]));
    let payer = Object.keys(e.paid)[0] ?? inside[0].id;
    let to = Object.keys(e.split)[0] ?? inside.find((p) => p.id !== payer)!.id;
    let amount = e.total ? plain(e.total) : '';
    const total = () => parseMoney(amount) ?? 0;
    const names = (skip?: string) => inside.filter((p) => p.id !== skip).map((p) => ({ value: p.id, label: p.name }));

    const paidBox = h('div', { class: 'tk-col', style: 'gap:8px' });
    const splitBox = h('div', { class: 'tk-col', style: 'gap:8px' });
    const paidLeft = h('div');
    const splitLeft = h('div');
    const cells = new Map<string, HTMLElement>();
    const left = (el: HTMLElement, n: number, unit: (n: number) => string) => {
      el.className = `gx-left ${n ? 'bad' : 'ok'}`;
      setChildren(el, n ? [h('span', null, n > 0 ? 'Still missing:' : 'Too much:'), ' ', raw(unit(Math.abs(n)))] : h('span', null, 'Adds up'));
    };
    /** Everything typed as whole numbers. */
    function collect(): Entry {
      e.total = total();
      e.paid = {};
      if (several && !back) {
        for (const p of inside) if (parseMoney(paidText[p.id] ?? '')) e.paid[p.id] = parseMoney(paidText[p.id])!;
      } else if (e.total) e.paid[payer] = e.total;
      e.split = {};
      if (back) (e.mode = 'exact'), e.total && (e.split[to] = e.total);
      else
        for (const p of inside) {
          if (e.mode === 'equal') on.has(p.id) && (e.split[p.id] = 1);
          else {
            const t = typed[e.mode][p.id] ?? '';
            // Shares and percentages may have two decimals, so 1.5 becomes 150.
            const n = parseMoney(t);
            if (n) e.split[p.id] = n;
          }
        }
      return e;
    }
    function check() {
      collect();
      if (several && !back) left(paidLeft, e.total - sum(Object.values(e.paid)), (n) => mo(g, n));
      if (back) return;
      const parts = e.mode === 'exact' || e.mode === 'percent' ? sum(Object.values(e.split)) : 0;
      splitLeft.hidden = e.mode === 'equal' || e.mode === 'share';
      if (e.mode === 'exact') left(splitLeft, e.total - parts, (n) => mo(g, n));
      if (e.mode === 'percent') left(splitLeft, 10000 - parts, (n) => `${pctText(n)}%`);
      const o = e.total && Object.keys(e.split).length && (e.mode !== 'percent' || parts === 10000) ? owed(e) : {};
      for (const [i, el] of cells) el.textContent = o[i] ? mo(g, o[i]) : '';
    }
    const small = (val: string, set: (s: string) => void, label: string) => input({ value: val, onInput: (s) => (set(s), check()), attrs: { inputmode: 'decimal', autocomplete: 'off', 'aria-label': label } });
    function drawPaid() {
      if (back) return;
      setChildren(
        paidBox,
        select([...names(), { value: '*', label: page === 'hi' ? 'कई लोगों ने मिलकर' : 'Several people' }], { value: several ? '*' : payer, attrs: { 'aria-label': 'Paid by', 'data-no-translate': '' }, onChange: (x) => {
          several = x === '*';
          if (!several) payer = x;
          else if (!Object.keys(paidText).length && amount) paidText[payer] = amount;
          drawPaid();
          check();
        } }),
        several && h('div', { class: 'gx-who' }, inside.map((p) => h('div', null, raw(p.name), small(paidText[p.id] ?? '', (s) => (paidText[p.id] = s), page === 'hi' ? `${p.name} ने दिया` : `${p.name} paid`)))),
        several && paidLeft,
      );
    }
    function drawSplit() {
      cells.clear();
      const line = (p: Person) => {
        const cell = h('span', { class: 'v', 'data-no-translate': '' });
        cells.set(p.id, cell);
        if (e.mode === 'equal') {
          const c = h('input', { type: 'checkbox', checked: on.has(p.id), onChange: () => (c.checked ? on.add(p.id) : on.delete(p.id), check()) });
          return h('div', null, h('label', { class: 'tk-check' }, c, raw(p.name)), cell);
        }
        const t = typed[e.mode];
        const el = small(t[p.id] ?? '', (s) => (t[p.id] = s), p.name);
        if (e.mode === 'exact') return h('div', null, raw(p.name), el);
        return h('div', null, h('div', { style: 'display:flex;justify-content:space-between;gap:10px' }, raw(p.name), cell), el);
      };
      setChildren(
        splitBox,
        segmented([{ value: 'equal', label: 'Equally' }, { value: 'share', label: 'By shares' }, { value: 'exact', label: 'Exact amounts' }, { value: 'percent', label: 'Percent' }], { value: e.mode, onChange: (m) => {
          e.mode = m as Mode;
          if (m === 'share' && !Object.keys(typed.share).length) for (const i of on) typed.share[i] = '1';
          drawSplit();
          check();
        } }),
        e.mode === 'share' && h('div', { class: 'tk-hint' }, 'A couple can have 2 shares, a child half a share: write 2 and 0.5. Leave out who did not join.'),
        h('div', { class: 'gx-who' }, inside.map(line)),
        splitLeft,
        e.mode === 'equal' && inside.length > 3 && row(button('All', { size: 'sm', variant: 'ghost', onClick: () => (inside.forEach((p) => on.add(p.id)), drawSplit(), check()) }), button('Nobody', { size: 'sm', variant: 'ghost', onClick: () => (on.clear(), drawSplit(), check()) })),
      );
    }
    drawPaid();
    if (!back) drawSplit();
    check();
    /** Something typed that is no number must not be left out silently. */
    const unread = () => (several && !back && inside.some((p) => (paidText[p.id] ?? '').trim() && parseMoney(paidText[p.id]) === null)) || (!back && e.mode !== 'equal' && inside.some((p) => (typed[e.mode][p.id] ?? '').trim() && parseMoney(typed[e.mode][p.id]) === null));
    const done = () => {
      collect();
      e.what = e.what.trim();
      const bad = amount.trim() && parseMoney(amount) === null ? 'Write the amount as a number with at most two decimals.' : back && payer === to ? 'Choose two different people.' : unread() ? 'One of the fields for a person has no clear number. Use at most two decimals.' : problem(e);
      if (bad) return setChildren(err, notice(bad, 'error'));
      e.at = Date.now();
      const at = g.items.findIndex((x) => x.id === e.id);
      if (at < 0) g.items.push(e);
      else g.items[at] = e;
      save();
      go(null);
    };
    const what = textInput(e.what, (s) => (e.what = s), { max: 80, placeholder: page === 'hi' ? 'जैसे: ढाबे पर खाना' : 'For example: dinner at the dhaba' });
    const amt = input({ value: amount, placeholder: g.cur === 'INR' ? '₹' : g.cur, onInput: (s) => ((amount = s), check()), attrs: { inputmode: 'decimal', autocomplete: 'off', style: 'font-size:1.25rem;font-weight:600' } });
    const date = input({ type: 'date', value: e.date, onInput: (d) => (e.date = d) });
    const el = panel(
      back ? (v.isNew ? 'Money paid back' : 'Change payment') : v.isNew ? 'New expense' : 'Change expense',
      h(
        'form',
        { class: 'tk-col', onSubmit: (x: Event) => (x.preventDefault(), done()) },
        back
          ? [
              h('div', { class: 'fm-two' }, field('Who paid?', select(names(), { value: payer, attrs: { 'data-no-translate': '' }, onChange: (x) => (payer = x) })), field('To whom?', select(names(), { value: to, attrs: { 'data-no-translate': '' }, onChange: (x) => (to = x) }))),
              h('div', { class: 'fm-two' }, field('Amount', amt), field('Date', date)),
            ]
          : [
              h('div', { class: 'fm-two' }, field('What was it?', what), field('Amount', amt)),
              h('div', { class: 'fm-two' }, field('Kind', select(CATS.map((c) => ({ value: c, label: `${CAT[c].e} ${CAT[c][page]}` })), { value: e.cat, attrs: { 'data-no-translate': '' }, onChange: (c) => (e.cat = c as Cat) })), field('Date', date)),
              field('Who paid?', paidBox),
              field('For whom?', splitBox),
            ],
        err,
        row(
          button('Save', { variant: 'primary', icon: 'check', attrs: { type: 'submit' } }),
          button('Cancel', { variant: 'ghost', onClick: () => go(null) }),
          !v.isNew &&
            button('Delete', { variant: 'danger', icon: 'trash', onClick: () => {
              if (!confirm('Delete this entry?')) return;
              const x = g.items.find((i) => i.id === e.id);
              // Kept as deleted, so that a friend's older copy does not bring it back.
              if (x) (x.gone = true), (x.at = Date.now());
              save();
              go(null);
            } }),
        ),
      ),
    );
    if (v.isNew) queueMicrotask(() => (back ? amt : what).focus({ preventScroll: true }));
    return el;
  }
  const newEntry = (g: Group): Entry => {
    const last = items(g).find((e) => e.kind === 'spend');
    return { id: newId(), at: 0, kind: 'spend', what: '', cat: last?.cat ?? 'food', date: isoDay(), total: 0, paid: {}, mode: 'equal', split: Object.fromEntries(people(g).map((p) => [p.id, 1])) };
  };

  // ----- list ------------------------------------------------------------
  function listPanel(g: Group) {
    const list = items(g);
    if (!list.length) return panel('Expenses', h('div', { class: 'tk-hint' }, 'Nothing here yet. Add the first expense: what it was, who paid and for whom.'));
    const shown = all ? list : list.slice(0, 15);
    let day = '';
    return panel(
      'Expenses',
      h(
        'div',
        null,
        shown.flatMap((e) => {
          const head = e.date !== day ? h('div', { class: 'gx-day', 'data-no-translate': '' }, niceDate((day = e.date), page, { weekday: 'short', day: 'numeric', month: page === 'hi' ? 'long' : 'short', year: 'numeric' })) : null;
          const payers = Object.keys(e.paid).map((i) => name(g, i)).join(', ');
          const n = Object.keys(owed(e)).length;
          const el = h(
            'button',
            { type: 'button', class: 'gx-e', onClick: () => go({ k: 'entry', e, isNew: false }) },
            h('span', { class: 'i', 'aria-hidden': 'true' }, e.kind === 'back' ? '🤝' : CAT[e.cat].e),
            e.kind === 'back' ? h('b', null, 'Paid back') : raw(h('b', null, e.what || CAT[e.cat][page])),
            h('span', { class: 'a', 'data-no-translate': '' }, mo(g, e.total)),
            h('small', { 'data-no-translate': '' }, e.kind === 'back' ? `${payers} → ${name(g, Object.keys(e.split)[0])}` : page === 'hi' ? `${payers} ने दिया, ${n} लोगों के लिए` : `${payers} paid for ${n === 1 ? name(g, Object.keys(e.split)[0]) : `${n} people`}`),
          );
          return head ? [head, el] : [el];
        }),
      ),
      list.length > shown.length && button('Show all entries', { icon: 'chevron-down', onClick: () => ((all = true), draw()) }),
    );
  }

  // ----- balances and payments ------------------------------------------
  function balancePanel(g: Group) {
    const list = balances(g);
    const top = Math.max(1, ...list.map((l) => Math.abs(l.net)));
    return panel(
      'Who gets and who pays',
      h(
        'div',
        { class: 'gx-bal' },
        [...list].sort((a, b) => b.net - a.net).map((l) =>
          h('div', { class: l.net > 0 ? 'get' : l.net < 0 ? 'pay' : '' }, h('b', { 'data-no-translate': '' }, name(g, l.id)), h('span', { class: 'v' }, l.net ? h('span', null, l.net > 0 ? 'gets' : 'pays') : h('span', null, 'even'), ' ', l.net ? raw(mo(g, Math.abs(l.net))) : null), h('div', { class: 'bar' }, h('i', { style: `width:${(Math.abs(l.net) / top) * 100}%` })), h('small', { class: 'tk-hint', 'data-no-translate': '', style: 'grid-column:1/-1' }, page === 'hi' ? `दिया ${mo(g, l.paid)}, हिस्सा ${mo(g, l.share)}` : `paid ${mo(g, l.paid)}, own share ${mo(g, l.share)}`)),
        ),
      ),
    );
  }
  const remind = (g: Group, p: Pay, l: Lang) => {
    const to = g.people.find((x) => x.id === p.to)!;
    const link = to.vpa && g.cur === 'INR' ? `\n${l === 'hi' ? 'UPI आईडी' : 'UPI ID'}: ${to.vpa}` : '';
    return l === 'hi' ? `नमस्ते ${name(g, p.from)}, "${g.name}" के हिसाब में ${to.name} को ${mo(g, p.amount)} देने हैं।${link}` : `Hi ${name(g, p.from)}, for "${g.name}" please pay ${mo(g, p.amount)} to ${to.name}.${link}`;
  };
  function upi(g: Group, p: Pay) {
    const to = g.people.find((x) => x.id === p.to)!;
    const canvas = h('canvas', { width: 1, height: 1 });
    const out = h('div');
    const show = async () => {
      if (!VPA_RE.test(to.vpa)) return setChildren(out);
      const uri = buildUpiUri({ vpa: to.vpa, name: to.name, amount: p.amount / 100, note: cut(g.name, 40) });
      const { default: QR } = await import('qrcode');
      await QR.toCanvas(canvas, uri, { width: 336, margin: 3, errorCorrectionLevel: 'M' });
      canvas.style.cssText = '';
      setChildren(out, h('div', { class: 'gx-qr' }, canvas, h('div', null, h('a', { class: 'tk-btn primary', href: uri }, icon('indian-rupee'), h('span', null, 'Open UPI app')), h('div', { class: 'tk-hint' }, 'On the phone of the person who pays: tap the button, or scan the QR. If the app refuses the link, scan the QR or type the UPI ID. Check the name before you pay.'))));
    };
    const id = textInput(to.vpa, (s) => {
      to.vpa = s.trim();
      to.at = Date.now();
      save();
      void show();
    }, { max: 100, mode: 'email', placeholder: 'name@bank' });
    void show();
    return h('div', { class: 'tk-col', style: 'gap:8px' }, field('UPI ID of the person who gets the money', id), out);
  }
  function settlePanel(g: Group) {
    const pays = settle(balances(g));
    if (!items(g).length) return null;
    if (!pays.length) return panel('Settle up', notice('Everybody is even. Nobody has to pay anything.', 'success'));
    return panel(
      'Settle up',
      h('div', { class: 'tk-hint' }, pays.length === 1 ? 'One payment is enough.' : balances(g).filter((l) => l.net).length > EXACT ? `${pays.length} payments are enough. With this many people there may be a slightly shorter plan.` : `${pays.length} payments are enough. No plan needs fewer.`),
      h(
        'div',
        { class: 'tk-col' },
        pays.map((p) => {
          const key = `${p.from}-${p.to}`;
          return h(
            'div',
            { class: 'gx-pay' },
            h('div', { class: 't' }, raw(`${name(g, p.from)} → ${name(g, p.to)}`), h('b', { 'data-no-translate': '' }, mo(g, p.amount))),
            row(
              button('Paid', { size: 'sm', icon: 'check', variant: 'primary', title: 'Write down that this was paid back', onClick: () => {
                g.items.push({ id: newId(), at: Date.now(), kind: 'back', what: '', cat: 'other', date: isoDay(), total: p.amount, paid: { [p.from]: p.amount }, mode: 'exact', split: { [p.to]: p.amount } });
                save();
                toast('Written down as paid back');
                draw();
              } }),
              g.cur === 'INR' && button('UPI', { size: 'sm', icon: 'qr-code', onClick: () => ((openPay = openPay === key ? '' : key), draw()) }),
              button('Remind', { size: 'sm', icon: 'phone', title: 'Opens WhatsApp with the text ready. You press send.', onClick: () => window.open(waLink(g.people.find((x) => x.id === p.from)!.phone, remind(g, p, lang)), '_blank', 'noopener') }),
            ),
            openPay === key ? upi(g, p) : null,
          );
        }),
      ),
    );
  }
  function totalsPanel(g: Group) {
    const list = items(g).filter((e) => e.kind === 'spend');
    if (!list.length) return null;
    const total = sum(list.map((e) => e.total));
    const by = CATS.map((c) => ({ c, v: sum(list.filter((e) => e.cat === c).map((e) => e.total)) })).filter((x) => x.v).sort((a, b) => b.v - a.v);
    return panel('Spent in all', h('div', { class: 'fm-total' }, h('span', null, list.length === 1 ? '1 expense' : `${list.length} expenses`), h('b', { 'data-no-translate': '' }, mo(g, total))), h('div', { class: 'gx-cat', 'data-no-translate': '' }, by.map((x) => h('div', null, h('span', null, `${CAT[x.c].e} ${CAT[x.c][page]}`), h('span', null, mo(g, x.v)), h('div', { class: 'bar' }, h('i', { style: `width:${(x.v / by[0].v) * 100}%` }))))));
  }

  // ----- sharing ---------------------------------------------------------
  function text(g: Group, l: Lang): string {
    const list = items(g);
    const spend = list.filter((e) => e.kind === 'spend');
    const pays = settle(balances(g));
    const w = l === 'hi' ? { total: 'कुल खर्च', each: 'किसका कितना', pay: 'कौन किसको दे', even: 'सब बराबर है, किसी को कुछ नहीं देना।', paid: 'दिया', share: 'हिस्सा', gets: 'मिलेंगे', pays: 'देने हैं', eq: 'बराबर' } : { total: 'Spent in all', each: 'Each person', pay: 'Who pays whom', even: 'Everybody is even.', paid: 'paid', share: 'share', gets: 'gets', pays: 'pays', eq: 'even' };
    return [
      `*${g.name}*`, `${w.total}: ${mo(g, sum(spend.map((e) => e.total)))}`, '',
      ...spend.slice(0, 30).map((e) => `${niceDate(e.date, l, { day: 'numeric', month: 'short' })}: ${e.what || CAT[e.cat][l]}, ${mo(g, e.total)} (${Object.keys(e.paid).map((i) => name(g, i)).join(', ')})`), ...(spend.length > 30 ? ['...'] : []), '',
      `*${w.each}*`, ...balances(g).map((x) => `${name(g, x.id)}: ${w.paid} ${mo(g, x.paid)}, ${w.share} ${mo(g, x.share)}, ${x.net ? `${x.net > 0 ? w.gets : w.pays} ${mo(g, Math.abs(x.net))}` : w.eq}`), '',
      `*${w.pay}*`, ...(pays.length ? pays.map((p) => `${name(g, p.from)} → ${name(g, p.to)}: ${mo(g, p.amount)}`) : [w.even]),
    ].join('\n');
  }
  async function excel(g: Group) {
    const X = await import('xlsx');
    const l = lang === 'hi';
    const list = items(g).slice().reverse();
    const ppl = g.people.filter((p) => !p.gone || g.items.some((e) => !e.gone && (p.id in e.paid || p.id in e.split)));
    const share = l ? 'का हिस्सा' : 'share';
    const heads = l ? ['तारीख', 'क्या', 'किस तरह का', 'रकम', 'किसने दिया'] : ['Date', 'What', 'Kind', 'Amount', 'Paid by'];
    const a = [
      [...heads, ...ppl.map((p) => `${p.name} (${share})`)],
      ...list.map((e) => {
        const o = owed(e);
        return [excelDay(e.date), e.kind === 'back' ? (l ? 'लौटाया' : 'Paid back') : e.what, e.kind === 'back' ? '' : CAT[e.cat][lang], e.total / 100, Object.entries(e.paid).map(([i, v]) => (Object.keys(e.paid).length > 1 ? `${name(g, i)} ${plain(v)}` : name(g, i))).join(', '), ...ppl.map((p) => (o[p.id] ?? 0) / 100)];
      }),
    ];
    const b = [l ? ['नाम', 'दिया', 'हिस्सा', 'लौटाया या मिला', 'बाकी (धन = मिलेगा)'] : ['Name', 'Paid', 'Share', 'Paid back or received', 'Balance (plus = gets)'], ...balances(g).map((x) => [name(g, x.id), x.paid / 100, x.share / 100, x.back / 100, x.net / 100])];
    const c = [l ? ['कौन दे', 'किसको', 'रकम'] : ['Who pays', 'To whom', 'Amount'], ...settle(balances(g)).map((p) => [name(g, p.from), name(g, p.to), p.amount / 100])];
    const book = X.utils.book_new();
    for (const [rows, title, widths] of [[a, l ? 'खर्च' : 'Expenses', [12, 28, 16, 11, 22, ...ppl.map(() => 16)]], [b, l ? 'हिसाब' : 'Balance', [20, 12, 12, 20, 22]], [c, l ? 'भुगतान' : 'Payments', [20, 20, 12]]] as [any[][], string, number[]][]) {
      const s = X.utils.aoa_to_sheet(rows);
      s['!cols'] = widths.map((wch) => ({ wch }));
      X.utils.book_append_sheet(book, s, title);
    }
    downloadBlob(new Blob([X.write(book, { type: 'array', bookType: 'xlsx' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `${file(g)}.xlsx`);
  }
  const file = (g: Group) => g.name.replace(/[\\/:*?"<>|\u0000-\u001f\s]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'group';
  function sharePanel(g: Group) {
    const xl: HTMLButtonElement = button('Excel', { icon: 'table', onClick: () => busy(xl, () => excel(g)).catch((e) => toast(e?.message ?? String(e), 'error', 4000)) });
    return panel(
      'Send to the group',
      h(
        'div',
        { class: 'tk-col' },
        field('Language of the message', segmented([{ value: 'en', label: 'English' }, { value: 'hi', label: 'Hindi' }], { value: lang, onChange: (v) => (lang = v as Lang) })),
        row(
          button('WhatsApp', { icon: 'phone', variant: 'primary', title: 'Opens WhatsApp with the text ready. You press send.', onClick: () => window.open(waLink('', text(g, lang)), '_blank', 'noopener') }),
          button('Copy text', { icon: 'copy', onClick: async () => (await copyText(text(g, lang)), toast('Copied')) }),
          xl,
        ),
        h('div', { class: 'tk-hint' }, 'For a friend who also wants to add expenses: send the group file. When it comes back, open it here and new and changed entries are put together with yours.'),
        row(
          button('Save group file', { icon: 'download', onClick: () => downloadText(JSON.stringify({ app: GROUP_APP, version: 1, savedAt: new Date().toISOString(), group: g }), `${file(g)}-group.json`, 'application/json') }),
          openGroup(),
        ),
      ),
    );
  }
  const openGroup = () =>
    button('Open group file', { icon: 'folder-open', onClick: async () => {
      const [f] = await pickFiles('.json,application/json');
      if (!f) return;
      try {
        const j = await readJson(f);
        const g = j?.app === GROUP_APP ? cleanGroup(j.group) : null;
        if (!g || g.people.length < 2) throw new Error('This file is not a group file of this tool.');
        const at = k.data.groups.findIndex((x) => x.id === g.id);
        if (at < 0) {
          k.data.groups.push(g);
          toast('Group added');
        } else {
          const m = merge(k.data.groups[at], g);
          k.data.groups[at] = m.group;
          toast(m.added || m.changed ? `${m.added} new and ${m.changed} changed entries taken over` : 'Nothing new in this file', 'info', 4000);
        }
        cur = g.id;
        save();
        go(null);
      } catch (e: any) {
        toast(e?.message ?? String(e), 'error', 4500);
      }
    } });

  // ----- page ------------------------------------------------------------
  const blank = (): Group => ({ id: newId(), name: '', cur: 'INR', at: 0, people: [person(''), person(''), person('')], items: [] });
  function draw() {
    const g = group() ?? k.data.groups[0];
    if (g) cur = g.id;
    const groups = k.data.groups.length > 0 &&
      h('div', { class: 'fm-items' }, k.data.groups.map((x) => h('button', { type: 'button', 'aria-pressed': String(x.id === cur && !(view?.k === 'group' && view.isNew)), onClick: () => ((cur = x.id), (all = false), go(null)) }, raw(x.name), h('small', { 'data-no-translate': '' }, people(x).map((p) => p.name).join(', ')))), h('button', { type: 'button', class: 'add', onClick: () => go({ k: 'group', g: blank(), isNew: true }) }, icon('plus'), h('span', null, 'New group')));
    if (!g || view?.k === 'group') {
      const v = view?.k === 'group' ? view : { g: blank(), isNew: true };
      return setChildren(box, k.warn, groups, groupPanel(v), !g && panel('Got a group file from a friend?', row(openGroup())), !g && panel('Backup', k.backup()));
    }
    if (view?.k === 'entry') return setChildren(box, k.warn, groups, entryPanel(view));
    setChildren(
      box,
      k.warn,
      groups,
      h(
        'div',
        { class: 'fm-main' },
        h(
          'div',
          { class: 'tk-col' },
          panel(
            null,
            row(
              button('Add expense', { variant: 'primary', icon: 'plus', size: 'lg', onClick: () => go({ k: 'entry', e: newEntry(g), isNew: true }) }),
              button('Paid back', { icon: 'arrow-left-right', onClick: () => go({ k: 'entry', e: { ...newEntry(g), kind: 'back', cat: 'other', mode: 'exact', split: {} }, isNew: true }) }),
              button('Group and people', { icon: 'user', variant: 'ghost', onClick: () => go({ k: 'group', g, isNew: false }) }),
            ),
          ),
          listPanel(g),
        ),
        h('div', { class: 'tk-col' }, settlePanel(g), balancePanel(g), totalsPanel(g), sharePanel(g), panel('Backup of all groups', k.backup())),
      ),
    );
  }
  draw();
  root.append(stack(box));
  ctx.signal.addEventListener('abort', k.end);
  return k.end;
};
export default mount;
