/** Shop kit, step 4: udhaar khata. */
import { h, panel, button, field, input, textarea, select, segmented, setChildren, toast, pickFiles, notice, downloadText, downloadBlob, busy, table } from '../../lib/ui';
import { PAY_LABEL, amount, balances, byDate, findCustomer, khataCsv, niceDate, parseKhataCsv, reminderText, rupees, uid, type Customer, type Entry, type KhataImport, type Lang, type PayMode } from './_kit-shop-core';
import { jobPdf, statementJob } from './_kit-shop-paint';
import { attempt, checks, empty, head, moneyBox, shareButtons, sureButton, textOf, waHint, type View } from './_kit-shop-ui';
import { isoDate } from '../utilities/_kit';

let lang: Lang = 'hinglish';

export const khataView: View = (app, arg) => {
  const { store } = app;
  let current = arg ?? '';
  const listBox = h('div', { class: 'sk-scroll sk-rows' });
  const detail = h('div', { class: 'tk-col' });
  const importBox = h('div');
  const totals = h('div');
  const addBox = h('div', { hidden: true });
  const wide = matchMedia('(min-width:901px)');

  const find = input({ placeholder: 'Search by name or mobile', attrs: { 'aria-label': 'Search customers' }, onInput: () => list() });
  function list() {
    const bal = balances(store.data.entries);
    const all = store.data.customers.map((c) => ({ c, b: bal.get(c.id) ?? 0 })).sort((a, b) => b.b - a.b || a.c.name.localeCompare(b.c.name));
    const due = all.filter((x) => x.b > 0);
    const adv = all.filter((x) => x.b < 0);
    setChildren(totals, h('div', { class: 'tk-hint' }, 'You will get'), h('div', { class: 'sk-big' }, rupees(due.reduce((a, x) => a + x.b, 0))), h('div', { class: 'tk-hint' }, `from ${due.length} customer${due.length === 1 ? '' : 's'}${adv.length ? `, and you hold ${rupees(-adv.reduce((a, x) => a + x.b, 0))} as advance` : ''}`));
    const q = find.value.trim().toLowerCase();
    const hits = all.filter((x) => !q || x.c.name.toLowerCase().includes(q) || x.c.phone.replace(/\D/g, '').includes(q.replace(/\D/g, '') || '\0'));
    find.hidden = all.length < 5;
    exp.hidden = !all.length;
    if (!hits.length) return setChildren(listBox, empty('user', all.length ? 'No customer matches that search.' : 'No customers yet. Add one here, or choose Udhaar when you make a bill.'));
    setChildren(
      listBox,
      hits.slice(0, 300).map(({ c, b }) => h('button', { type: 'button', class: 'sk-pick', 'aria-pressed': String(c.id === current), onClick: () => open(c.id) }, h('span', null, h('b', { dataset: { noTranslate: '1' } }, c.name), h('br'), h('small', null, c.phone || 'No mobile number')), h('span', { class: `sk-num ${b > 0 ? 'due' : ''}` }, b < 0 ? `${rupees(-b)} advance` : b ? rupees(b) : 'Settled'))),
    );
  }
  function open(id: string) {
    current = id;
    list();
    show();
    if (!wide.matches) detail.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  // --- One customer
  function show() {
    const c = store.data.customers.find((x) => x.id === current);
    if (!c) return setChildren(detail, store.data.customers.length ? panel(null, empty('user', 'Choose a customer to see the khata, add an entry or send a reminder.')) : null);
    const mine = store.data.entries.filter((e) => e.custId === c.id).sort(byDate);
    const bal = balances(mine).get(c.id) ?? 0;
    let run = 0;
    const rows = mine.map((e) => ({ e, run: (run += e.kind === 'credit' ? e.amount : -e.amount) })).reverse();
    const pdf = button('Statement PDF', { size: 'sm', icon: 'download', onClick: () => busy(pdf, async () => void (await attempt(async () => downloadBlob(await jobPdf(statementJob(c, store.data.entries, store.data.profile)), `khata-${c.name.trim().replace(/[\\/:*?"<>|\s]+/g, '-')}.pdf`)))) });
    setChildren(
      detail,
      panel(
        null,
        h('div', { class: 'tk-row between', style: 'align-items:flex-start' }, h('div', null, h('h3', { style: 'font-size:1.1rem', dataset: { noTranslate: '1' } }, c.name), h('div', { class: 'tk-hint' }, c.phone || 'No mobile number')), h('div', { class: 'tk-row' }, button('Edit', { size: 'sm', variant: 'ghost', icon: 'pen', onClick: () => editCustomer(c) }), pdf)),
        h('div', null, h('div', { class: 'tk-hint' }, bal < 0 ? 'Advance with you' : 'Balance to get'), h('div', { class: 'sk-big' }, rupees(Math.abs(bal)))),
        entryForm(c, bal),
      ),
      bal > 0 ? reminder(c, bal) : null,
      panel(
        'Entries',
        rows.length
          ? h(
              'div',
              { class: 'sk-scroll' },
              rows.map(({ e, run }) =>
                h(
                  'div',
                  { class: 'sk-item', style: 'border-top:1px solid var(--border)' },
                  h('div', null, h('b', e.note && !e.billId ? { dataset: { noTranslate: '1' } } : null, e.note || (e.kind === 'credit' ? 'Udhaar given' : `Paid by ${PAY_LABEL[e.mode]}`)), h('small', null, `${niceDate(e.date)}, balance ${rupees(run)}`)),
                  h('div', { class: `sk-num ${e.kind === 'credit' ? 'due' : 'got'}` }, `${e.kind === 'credit' ? '+' : '-'}${rupees(e.amount)}`),
                  e.billId
                    ? button('Bill', { size: 'sm', variant: 'ghost', onClick: () => app.go('bill', e.billId) })
                    : sureButton('', 'Delete?', async () => {
                        await store.deleteEntry(e.id);
                        after();
                      }, { icon: 'trash', title: 'Delete this entry' }),
                ),
              ),
            )
          : h('p', { class: 'tk-hint', style: 'margin-bottom:0' }, 'No entries yet.'),
      ),
    );
  }
  const after = () => (app.refresh(), list(), show());

  function entryForm(c: Customer, bal: number) {
    let kind: Entry['kind'] = bal > 0 ? 'payment' : 'credit';
    let amt: number | null = null;
    let mode: PayMode = 'cash';
    const amtIn = moneyBox(null, (v) => (amt = v), { label: 'Amount', placeholder: 'Amount ₹' });
    const date = input({ type: 'date', value: isoDate(new Date()), max: isoDate(new Date()), attrs: { 'aria-label': 'Date' } });
    const note = input({ placeholder: 'Note, optional', attrs: { maxlength: 80, 'aria-label': 'Note' } });
    const via = select((['cash', 'upi', 'card'] as const).map((v) => ({ value: v, label: PAY_LABEL[v] })), { onChange: (v) => (mode = v as PayMode), attrs: { 'aria-label': 'Paid by' } });
    const full = button(`Full ${rupees(bal)}`, { size: 'sm', variant: 'ghost', onClick: () => {
      amtIn.value = (bal / 100).toFixed(2);
      amtIn.dispatchEvent(new Event('input'));
    } });
    const ok = h('button', { type: 'submit', class: 'tk-btn primary' });
    const sync = () => {
      via.hidden = full.hidden = kind === 'credit';
      if (bal <= 0) full.hidden = true;
      ok.textContent = kind === 'credit' ? 'Add udhaar' : 'Add payment';
    };
    const seg = segmented([{ value: 'credit', label: 'You gave udhaar' }, { value: 'payment', label: 'You got payment' }], { value: kind, onChange: (v) => ((kind = v as Entry['kind']), sync()) });
    sync();
    return h(
      'form',
      {
        class: 'tk-col',
        onSubmit: async (e: Event) => {
          e.preventDefault();
          if (!amt) return toast('Enter the amount', 'error'), amtIn.focus();
          if (!date.value) return toast('Choose the date', 'error'), date.focus();
          const en: Entry = { id: uid(), custId: c.id, kind, amount: amt, date: date.value, at: Date.now(), mode, note: note.value.trim(), billId: '' };
          if (await attempt(() => store.putKhata([], [en]))) {
            after();
            toast(kind === 'credit' ? `${rupees(en.amount)} added to khata` : `${rupees(en.amount)} received`);
          }
        },
      },
      h('div', { class: 'tk-row' }, seg, full),
      h('div', { class: 'sk-two' }, amtIn, via, date, note),
      ok,
    );
  }

  function reminder(c: Customer, bal: number) {
    const ta = textarea({ rows: 5, value: reminderText(lang, c, bal, store.data.profile), attrs: { 'aria-label': 'Reminder message' } });
    return panel(
      { title: 'Reminder', actions: [segmented([{ value: 'hinglish', label: 'Hinglish' }, { value: 'hi', label: 'हिन्दी' }, { value: 'en', label: 'English' }], { value: lang, onChange: (v) => {
        lang = v as Lang;
        ta.value = reminderText(lang, c, bal, store.data.profile);
      } })] },
      ta,
      h('div', { class: 'tk-row' }, shareButtons(() => ta.value, () => c.phone)),
      h('p', { class: 'tk-hint', style: 'margin-bottom:0' }, waHint(c.phone)),
    );
  }

  function editCustomer(c?: Customer) {
    const name = input({ value: c?.name ?? '', placeholder: 'Ramesh Patil', attrs: { maxlength: 60, autocomplete: 'off' } });
    const phone = input({ value: c?.phone ?? '', type: 'tel', placeholder: '98200 00000', attrs: { maxlength: 20, autocomplete: 'off' } });
    addBox.hidden = false;
    setChildren(
      addBox,
      panel(
        c ? 'Edit customer' : 'New customer',
        h(
          'form',
          {
            class: 'tk-col',
            onSubmit: async (e: Event) => {
              e.preventDefault();
              const row: Customer = { id: c?.id ?? uid(), name: name.value.trim(), phone: phone.value.trim() };
              if (!row.name) return toast('Enter the name', 'error'), name.focus();
              const same = findCustomer(store.data.customers.filter((x) => x.id !== row.id), row.name, row.phone);
              if (same) return toast(`${same.name} is already in the khata`, 'error');
              if (!(await attempt(() => store.putKhata([row], [])))) return;
              addBox.hidden = true;
              app.refresh();
              open(row.id);
            },
          },
          h('div', { class: 'sk-two' }, field('Name', name), field('Mobile', phone)),
          h(
            'div',
            { class: 'tk-row' },
            h('button', { type: 'submit', class: 'tk-btn primary' }, c ? 'Save' : 'Add customer'),
            button('Cancel', { variant: 'ghost', onClick: () => (addBox.hidden = true) }),
            c
              ? sureButton('Delete customer', `Delete ${rupees(Math.abs(balances(store.data.entries).get(c.id) ?? 0))} khata too?`, async () => {
                  await store.deleteCustomer(c.id);
                  addBox.hidden = true;
                  current = '';
                  after();
                }, { icon: 'trash', size: 'md' })
              : null,
          ),
        ),
      ),
    );
    addBox.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    name.focus({ preventScroll: true });
  }

  // --- CSV
  const review = (r: KhataImport, file: string) => {
    const n = r.entries.length + r.customers.length;
    const names = new Map([...store.data.customers, ...r.customers].map((c) => [c.id, c.name]));
    setChildren(
      importBox,
      panel(
        `Import ${file}`,
        checks([{ ok: n > 0, label: `${r.entries.length} entries and ${r.customers.length} new customers` }, ...(r.known ? [{ ok: true, label: `${r.known} entries are already here and will be skipped` }] : []), ...r.bad.slice(0, 6).map((label) => ({ ok: false, label })), ...(r.bad.length > 6 ? [{ ok: false, label: `and ${r.bad.length - 6} more rows left out` }] : [])]),
        r.entries.length ? table(['Customer', 'Date', 'Type', 'Amount'], r.entries.slice(0, 5).map((e) => [names.get(e.custId) ?? '', niceDate(e.date), e.kind === 'credit' ? 'Udhaar' : 'Payment', amount(e.amount)])) : null,
        h('div', { class: 'tk-row' }, button('Import', { variant: 'primary', disabled: !n, onClick: async () => {
          if (!(await attempt(() => store.putKhata(r.customers, r.entries)))) return;
          setChildren(importBox);
          after();
          toast('Khata imported');
        } }), button('Cancel', { variant: 'ghost', onClick: () => setChildren(importBox) })),
      ),
    );
  };
  const imp = button('Import', { size: 'sm', icon: 'upload', title: 'Import khata from a CSV file', onClick: async () => {
    const [f] = await pickFiles('.csv,text/csv');
    if (!f) return;
    try {
      review(await parseKhataCsv(await textOf(f), store.data), f.name);
    } catch (e: any) {
      setChildren(importBox, notice(e.message, 'error'));
    }
  } });
  const exp = button('Export', { size: 'sm', icon: 'download', title: 'Save the whole khata as a CSV file', onClick: () => downloadText(khataCsv(store.data.customers, store.data.entries), 'udhaar-khata.csv', 'text/csv;charset=utf-8') });

  if (!current && wide.matches) {
    const bal = balances(store.data.entries);
    current = [...store.data.customers].sort((a, b) => (bal.get(b.id) ?? 0) - (bal.get(a.id) ?? 0))[0]?.id ?? '';
  }
  list();
  show();
  return h(
    'div',
    { class: 'sk-view' },
    head('Udhaar khata', 'Who owes you, what they took and what they paid. Udhaar from bills lands here by itself.', button('New customer', { variant: 'primary', icon: 'plus', onClick: () => editCustomer() })),
    importBox,
    addBox,
    h('div', { class: 'sk-split left' }, panel({ title: 'Customers', actions: [imp, exp] }, totals, find, listBox), detail),
  );
};
