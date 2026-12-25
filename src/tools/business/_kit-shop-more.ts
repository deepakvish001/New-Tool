/** Shop kit, steps 5 to 7: price tags and UPI card, day report, files and backup. */
import { h, panel, button, field, input, checkbox, segmented, select, setChildren, persisted, debounce, toast, busy, downloadBlob, downloadText, downloadZip, notice, statGrid, badge, pickFiles, table, colorInput, sleep } from '../../lib/ui';
import {
  PAY_LABEL, amount, balances, billAddsUp, chargesGst, itemsCsv, khataCsv, niceDate, niceTime, parseBackup, rupees, salesCsv, taxByRate, toBackup, upiOk,
  type Bill, type Item, type ShopData,
} from './_kit-shop-core';
import { CARD_COLORS, CARD_SIZES, TAG_SIZES, billJob, cardJob, cardScans, jobPdf, jobPreview, printJob, tagsJob, type CardOpts, type Job, type TagOpts } from './_kit-shop-paint';
import { clearDraft } from './_kit-shop-bill';
import { attempt, checks, empty, head, shareButtons, sureButton, textOf, type Check, type View } from './_kit-shop-ui';
import { shopChecks } from './_kit-shop-setup';
import { isoDate, parseISODate } from '../utilities/_kit';

// ---------------------------------------------------------------------------
// Print: price tags and UPI card
// ---------------------------------------------------------------------------
interface PrintSet {
  tab: 'tags' | 'card';
  tags: TagOpts;
  /** Copies per item id. Items that are not listed get one tag. */
  copies: Record<string, number>;
  card: CardOpts;
}
const TAG_START: TagOpts = { size: 'a4-24', skip: 0, shop: true, mrp: true, barcode: true, lines: true };
const CARD_START: CardOpts = { size: 'a6', color: CARD_COLORS[0].value, hindi: true, phone: true };
const printStore = persisted<Partial<PrintSet>>('shop-kit-print', {});
const printSet = (): PrintSet => {
  const s = printStore.get();
  return { tab: s.tab === 'card' ? 'card' : 'tags', tags: { ...TAG_START, ...s.tags }, copies: { ...s.copies }, card: { ...CARD_START, ...s.card } };
};
const tagList = (items: Item[], s: PrintSet) => items.map((item) => ({ item, copies: s.copies[item.id] ?? 1 })).filter((x) => x.copies > 0);
const tagJobOf = (d: ShopData, s = printSet()) => tagsJob(tagList(d.items, s), s.tags, d.profile, chargesGst(d.profile));

export const printView: View = (app) => {
  const d = app.store.data;
  const s = printSet();
  const box = h('div', { class: 'tk-col' });
  const seg = segmented([{ value: 'tags', label: 'Price tags' }, { value: 'card', label: 'UPI counter card' }], { value: s.tab, onChange: (v) => ((s.tab = v as PrintSet['tab']), printStore.set(s), draw()) });

  const output = (make: () => Job, file: string, note: () => string) => {
    const paper = h('div', { class: 'sk-paper' });
    const info = h('div', { class: 'sk-msg' });
    const run = (b: HTMLButtonElement, fn: () => Promise<void>) => busy(b, async () => void (await attempt(fn)));
    const pdf = button('Download PDF', { variant: 'primary', icon: 'download', onClick: () => run(pdf, async () => downloadBlob(await jobPdf(make()), file)) });
    const print = button('Print', { icon: 'printer', onClick: () => run(print, () => printJob(make())) });
    let turn = 0;
    const refresh = debounce(async () => {
      const mine = ++turn;
      try {
        const j = make();
        const { first, count } = await jobPreview(j, j.w > 120 ? 5 : 8);
        paper.classList.toggle('fit', j.title !== 'Price tags' || j.w < 100);
        if (mine !== turn) return;
        info.textContent = note() + (count > 1 ? `, ${count} pages. First page shown.` : '');
        setChildren(paper, first);
      } catch (e: any) {
        setChildren(paper, notice(e?.message ?? String(e), 'error'));
      }
    }, 150);
    refresh();
    return { el: h('div', { class: 'tk-col sk-stick' }, h('div', { class: 'tk-row between' }, info, h('div', { class: 'tk-row' }, print, pdf)), paper), refresh };
  };

  function draw() {
    if (s.tab === 'card') return drawCard();
    if (!d.items.length) return setChildren(box, panel(null, empty('list', 'Price tags are made from your items.', button('Add items', { variant: 'primary', onClick: () => app.go('items') }))));
    const tagCount = () => tagList(d.items, s).reduce((a, x) => a + x.copies, 0);
    const out = output(() => {
      if (!tagCount()) throw new Error('Choose at least one item.');
      return tagJobOf(d, s);
    }, 'price-tags.pdf', () => `${tagCount()} tags`);
    const change = () => (printStore.set(s), out.refresh());
    const skipField = field('Labels already used on the first sheet', input({ type: 'number', min: 0, max: 64, value: s.tags.skip, onInput: (v) => ((s.tags.skip = Math.max(0, Math.floor(Number(v) || 0))), change()) }));
    const sheet = () => (skipField.hidden = lines.hidden = !TAG_SIZES.find((x) => x.value === s.tags.size)?.sheet);
    const lines = checkbox('Cutting lines', { checked: s.tags.lines, onChange: (v) => ((s.tags.lines = v), change()) });
    const list = h('div', { class: 'sk-scroll', style: 'max-height:380px' });
    const find = input({ placeholder: 'Search items', attrs: { 'aria-label': 'Search items' }, onInput: () => rows() });
    const rows = () => {
      const q = find.value.trim().toLowerCase();
      setChildren(
        list,
        d.items.filter((i) => i.name.toLowerCase().includes(q)).slice(0, 200).map((i) => {
          const n = s.copies[i.id] ?? 1;
          const num = input({ type: 'number', min: 0, max: 500, value: n, attrs: { 'aria-label': `Tags for ${i.name}` }, onInput: (v) => {
            s.copies[i.id] = Math.min(500, Math.max(0, Math.floor(Number(v) || 0)));
            tick.checked = s.copies[i.id] > 0;
            change();
          } });
          const tick = h('input', { type: 'checkbox', checked: n > 0, 'aria-label': `Print ${i.name}`, onChange: () => {
            s.copies[i.id] = tick.checked ? 1 : 0;
            num.value = String(s.copies[i.id]);
            change();
          } });
          return h('div', { class: 'sk-tags' }, tick, h('div', { style: 'min-width:0' }, h('div', { style: 'font-weight:600;font-size:.92rem;overflow-wrap:anywhere', dataset: { noTranslate: '1' } }, i.name), h('div', { class: 'tk-hint' }, rupees(i.price))), num);
        }),
      );
    };
    find.hidden = d.items.length < 8;
    const setAll = (n: number) => {
      for (const i of d.items) s.copies[i.id] = n;
      rows();
      change();
    };
    rows();
    sheet();
    setChildren(
      box,
      h(
        'div',
        { class: 'sk-split left' },
        h(
          'div',
          { class: 'tk-col' },
          panel(
            'Labels',
            field('Size', select(TAG_SIZES.map((x) => ({ value: x.value, label: x.label })), { value: s.tags.size, onChange: (v) => ((s.tags.size = v), sheet(), change()) })),
            h('div', { class: 'tk-row', style: 'gap:0 16px' }, checkbox('Shop name', { checked: s.tags.shop, onChange: (v) => ((s.tags.shop = v), change()) }), checkbox('MRP', { checked: s.tags.mrp, onChange: (v) => ((s.tags.mrp = v), change()) }), checkbox('Barcode', { checked: s.tags.barcode, onChange: (v) => ((s.tags.barcode = v), change()) }), lines),
            skipField,
            h('p', { class: 'tk-hint', style: 'margin-bottom:0' }, 'Print at 100% or "Actual size", or the labels will not line up.'),
          ),
          panel({ title: 'Tags per item', actions: [button('One each', { size: 'sm', variant: 'ghost', onClick: () => setAll(1) }), button('None', { size: 'sm', variant: 'ghost', onClick: () => setAll(0) })] }, find, list),
        ),
        out.el,
      ),
    );
  }

  function drawCard() {
    if (!upiOk(d.profile.upi)) return setChildren(box, panel(null, empty('qr-code', 'The counter card needs your UPI ID.', button('Add UPI ID', { variant: 'primary', onClick: () => app.go('shop') }))));
    const out = output(() => cardJob(s.card, d.profile), 'upi-counter-card.pdf', () => CARD_SIZES.find((x) => x.value === s.card.size)!.label);
    const scan = h('div');
    const test = debounce(async () => {
      const ok = await cardScans(s.card, d.profile).catch(() => false);
      setChildren(scan, checks([{ ok, label: ok ? `QR read back correctly: ${d.profile.upi}` : 'The QR on this card could not be read back' }]));
    }, 250);
    test();
    const change = () => (printStore.set(s), out.refresh(), test());
    const sw = CARD_COLORS.map((c) => h('button', { type: 'button', class: 'sk-sw', title: c.label, 'aria-label': c.label, style: { background: c.value }, onClick: () => ((s.card.color = custom.value = c.value), sync(), change()) }));
    const custom: HTMLElement & { value: string } = colorInput({ value: s.card.color, onInput: (v) => ((s.card.color = v), sync(), change()) });
    const sync = () => sw.forEach((b, i) => b.setAttribute('aria-pressed', String(CARD_COLORS[i].value === s.card.color)));
    sync();
    setChildren(
      box,
      h(
        'div',
        { class: 'sk-split left' },
        panel(
          'Card',
          field('Size', select(CARD_SIZES.map((x) => ({ value: x.value, label: x.label })), { value: s.card.size, onChange: (v) => ((s.card.size = v), change()) })),
          field('Colour', h('div', { class: 'tk-row', style: 'gap:10px' }, sw, custom)),
          h('div', { class: 'tk-row', style: 'gap:0 16px' }, checkbox('Add a line in Hindi', { checked: s.card.hindi, onChange: (v) => ((s.card.hindi = v), change()) }),
          checkbox('Show phone number', { checked: s.card.phone, onChange: (v) => ((s.card.phone = v), change()) })),
          scan,
          h('p', { class: 'tk-hint', style: 'margin-bottom:0' }, 'Customers type the amount themselves. Pay ₹1 to yourself once before you put the card out.'),
        ),
        out.el,
      ),
    );
  }
  draw();
  return h('div', { class: 'sk-view' }, head('Tags and counter card', 'Price tags for the shelf and a UPI card for the counter, ready to print.', seg), box);
};

// ---------------------------------------------------------------------------
// Today
// ---------------------------------------------------------------------------
export const todayView: View = (app, arg) => {
  const { store } = app;
  const today = isoDate(new Date());
  let date = arg && parseISODate(arg) ? arg : today;
  let span: 'day' | 'month' = 'day';
  const body = h('div', { class: 'tk-col' });
  const pick = input({ type: 'date', value: date, max: today, attrs: { 'aria-label': 'Day', style: 'width:150px' }, onChange: (v) => {
    if (v) date = v;
    draw();
  } });
  const move = (n: number) => {
    const t = parseISODate(date)!;
    if (span === 'day') t.setDate(t.getDate() + n);
    else t.setMonth(t.getMonth() + n, 1);
    date = isoDate(t) > today ? today : isoDate(t);
    draw();
  };
  const nextBtn = button('', { icon: 'chevron-right', title: 'Next', onClick: () => move(1) });

  function draw() {
    pick.value = date;
    nextBtn.disabled = span === 'day' ? date >= today : date.slice(0, 7) >= today.slice(0, 7);
    const inSpan = (x: { date: string }) => (span === 'day' ? x.date === date : x.date.startsWith(date.slice(0, 7)));
    const all = store.data.bills.filter(inSpan);
    const good = all.filter((b) => !b.cancelled);
    const sum = (f: (b: Bill) => number) => good.reduce((a, b) => a + f(b), 0);
    const total = sum((b) => b.total);
    const tax = sum((b) => b.cgst + b.sgst);
    const got = store.data.entries.filter((e) => e.kind === 'payment' && inSpan(e));
    const gotSum = (m?: string) => got.filter((e) => !m || e.mode === m).reduce((a, e) => a + e.amount, 0);
    const modes = [...(['cash', 'upi', 'card'] as const).map((k) => ({ label: PAY_LABEL[k], v: sum((b) => b.pays[k]) })), { label: 'Udhaar', v: sum((b) => b.credit) }];
    const label = span === 'day' ? (date === today ? 'today' : `on ${niceDate(date)}`) : `in ${parseISODate(date)!.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}`;
    const rates = taxByRate(good.filter((b) => b.gst).flatMap((b) => b.lines));
    const exp = button('CSV', { size: 'sm', icon: 'download', title: 'Save this list as CSV', onClick: () => downloadText(salesCsv(all), `sales-${span === 'day' ? date : date.slice(0, 7)}.csv`, 'text/csv;charset=utf-8') });
    setChildren(
      body,
      statGrid([
        { label: `Sales ${label}`, value: rupees(total), hint: `${good.length} bill${good.length === 1 ? '' : 's'}${good.length ? `, average ${rupees(Math.round(total / good.length / 100) * 100)}` : ''}`, big: true },
        { label: 'GST in these sales', value: rupees(tax), hint: tax ? `CGST ${rupees(tax / 2)} + SGST ${rupees(tax / 2)}` : 'No GST charged' },
        { label: 'Udhaar received', value: rupees(gotSum()), hint: `${got.length} payment${got.length === 1 ? '' : 's'}` },
        { label: 'Cash that came in', value: rupees(modes[0].v + gotSum('cash')), hint: 'Cash sales + cash udhaar received' },
        { label: 'Discount given', value: rupees(sum((b) => b.discount)) },
      ]),
      all.length
        ? h(
            'div',
            { class: 'sk-split even' },
            h(
              'div',
              { class: 'tk-col' },
              panel('How it was paid', modes.map((m) => h('div', { class: 'sk-mode' }, h('span', null, m.label), h('div', { class: 'sk-bar' }, h('i', { style: { width: `${total ? (m.v / total) * 100 : 0}%` } })), h('span', { class: 'sk-num' }, rupees(m.v))))),
              tax ? panel('GST by rate', h('div', { class: 'sk-nums' }, table(['Rate', 'Taxable', 'CGST', 'SGST'], rates.map((r) => [`${r.gst / 100}%`, amount(r.taxable), amount(r.half), amount(r.half)]))), h('p', { class: 'tk-hint', style: 'margin-bottom:0' }, 'A summary for your records. Check it with your accountant before filing.')) : null,
            ),
            panel(
              { title: 'Bills', actions: [exp] },
              h(
                'div',
                { class: 'sk-scroll' },
                [...all].reverse().map((b) =>
                  h(
                    'div',
                    { class: 'sk-item', style: 'border-top:1px solid var(--border)' },
                    h('div', null, h('b', { class: b.cancelled ? 'void' : '' }, b.no), h('small', null, `${span === 'month' ? `${niceDate(b.date)}, ` : ''}${niceTime(b.at)}${b.customer.name ? `, ${b.customer.name}` : ''}${b.cancelled ? ', cancelled' : b.credit ? `, ${rupees(b.credit)} udhaar` : ''}`)),
                    h('div', { class: `sk-num ${b.cancelled ? 'void' : ''}` }, rupees(b.total)),
                    h('div', { class: 'tk-row', style: 'gap:2px;flex-wrap:nowrap' }, button('Open', { size: 'sm', variant: 'ghost', onClick: () => app.go('bill', b.id) }), b.cancelled ? null : sureButton('', 'Cancel bill?', async () => {
                      await store.cancelBill(b.id);
                      app.refresh();
                      draw();
                      toast(`${b.no} cancelled`);
                    }, { icon: 'x', title: `Cancel ${b.no}` })),
                  ),
                ),
              ),
            ),
          )
        : panel(null, empty('calendar', `No bills ${label}.`, date === today ? button('Make a bill', { variant: 'primary', icon: 'plus', onClick: () => app.go('bill') }) : null)),
      all.length && span === 'day' ? panel('Send the day summary', h('div', { class: 'tk-row' }, shareButtons(() => [`*${store.data.profile.name || 'My shop'}*, ${niceDate(date)}`, `Sales: ${rupees(total)} (${good.length} bills)`, ...modes.filter((m) => m.v).map((m) => `${m.label}: ${rupees(m.v)}`), tax ? `GST: ${rupees(tax)}` : '', got.length ? `Udhaar received: ${rupees(gotSum())}` : ''].filter(Boolean).join('\n'), () => store.data.profile.phone))) : null,
    );
  }
  draw();
  return h(
    'div',
    { class: 'sk-view' },
    head('Today', 'Sales, GST and how people paid, for any day or month.', segmented([{ value: 'day', label: 'Day' }, { value: 'month', label: 'Month' }], { value: span, onChange: (v) => ((span = v as typeof span), draw()) }), h('div', { class: 'tk-row', style: 'flex-wrap:nowrap;gap:4px' }, button('', { icon: 'chevron-left', title: 'Previous', onClick: () => move(-1) }), pick, nextBtn)),
    body,
  );
};

// ---------------------------------------------------------------------------
// Files and backup
// ---------------------------------------------------------------------------
interface Output {
  file: string;
  title: string;
  info: string;
  /** Empty outputs are listed, but left out of the ZIP. */
  ready: boolean;
  why?: string;
  checks: Check[];
  later?: () => Promise<Check>;
  make: () => Promise<Blob> | Blob;
}
const csvBlob = (s: string) => new Blob([s], { type: 'text/csv;charset=utf-8' });
const MAX_BILLS = 400;

const TABLES = ['items', 'customers', 'entries', 'bills'] as const;
/** JSON with sorted keys, so two copies of the same data compare equal. */
const stable = (v: unknown) => JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
/** Serial numbers that are missing between the first and the last bill of each year. */
function gaps(bills: Bill[]): number {
  const by = new Map<string, number[]>();
  for (const b of bills) by.set(b.fy, [...(by.get(b.fy) ?? []), b.seq]);
  let n = 0;
  for (const list of by.values()) n += Math.max(...list) - Math.min(...list) + 1 - new Set(list).size;
  return n;
}
function outputs(d: ShopData, month: string): Output[] {
  const s = printSet();
  const backup = toBackup(d);
  const back = parseBackup(backup);
  const same = TABLES.every((k) => stable(back[k]) === stable(d[k]));
  const codes = d.items.map((i) => i.barcode).filter(Boolean);
  const dup = codes.length - new Set(codes).size;
  const noPrice = d.items.filter((i) => !i.price).length;
  const bal = [...balances(d.entries).values()];
  const due = bal.filter((v) => v > 0).reduce((a, b) => a + b, 0);
  const khataBills = d.bills.filter((b) => !b.cancelled && b.credit);
  const linked = new Set(d.entries.filter((e) => e.billId).map((e) => e.billId));
  const unlinked = khataBills.filter((b) => !linked.has(b.id) && d.customers.some((c) => c.id === b.customer.id)).length;
  const wrong = d.bills.filter((b) => !billAddsUp(b)).length;
  const missing = d.bills.length ? gaps(d.bills) : 0;
  const nos = new Set(d.bills.map((b) => b.no)).size === d.bills.length;
  const monthBills = d.bills.filter((b) => b.date.startsWith(month));
  const tags = tagList(d.items, s);
  const shop = shopChecks(d.profile);
  const anything = !!(d.profile.name || d.items.length || d.customers.length || d.bills.length);
  return [
    { file: `shop-kit-backup-${isoDate(new Date())}.json`, title: 'Full backup', info: `${d.items.length} items, ${d.customers.length} customers, ${d.bills.length} bills`, ready: anything, why: 'Nothing to back up yet', checks: [{ ok: same, label: same ? 'Backup was read back and matches your data' : 'Backup does not match your data' }], make: () => new Blob([backup], { type: 'application/json' }) },
    { file: 'sales-register.csv', title: 'Sales register', info: `${d.bills.length} bill${d.bills.length === 1 ? '' : 's'}, all dates`, ready: d.bills.length > 0, why: 'Make a bill first', checks: [{ ok: !wrong, label: wrong ? `${wrong} bills do not add up` : 'Every bill adds up: value + CGST + SGST + round off = total' }, { ok: nos && !missing, label: !nos ? 'Some bill numbers repeat' : missing ? `${missing} bill numbers are missing in the series` : 'Bill numbers run in order with none missing' }], make: () => csvBlob(salesCsv(d.bills)) },
    { file: `bills-${month}.pdf`, title: 'Bills as PDF', info: `${monthBills.length} bill${monthBills.length === 1 ? '' : 's'} of ${parseISODate(month + '-01')!.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}${monthBills.length > MAX_BILLS ? `, last ${MAX_BILLS} only` : ''}`, ready: monthBills.length > 0, why: 'No bills in this month', checks: [shop[0], shop[1]], make: () => jobPdf(billJob(monthBills.slice(-MAX_BILLS), d.profile, `Bills ${month}`)) },
    { file: 'udhaar-khata.csv', title: 'Udhaar khata', info: `${d.customers.length} customers, ${rupees(due)} to get`, ready: d.customers.length > 0, why: 'No customers yet', checks: [{ ok: !unlinked, label: unlinked ? `${unlinked} udhaar bills are missing in the khata` : 'Every udhaar bill is in the khata' }], make: () => csvBlob(khataCsv(d.customers, d.entries)) },
    { file: 'items.csv', title: 'Price list', info: `${d.items.length} items`, ready: d.items.length > 0, why: 'Add items first', checks: [{ ok: !noPrice, label: noPrice ? `${noPrice} items have no price` : 'Every item has a price' }, { ok: !dup, label: dup ? `${dup} barcodes are used twice` : 'No barcode is used twice' }], make: () => csvBlob(itemsCsv(d.items)) },
    { file: 'price-tags.pdf', title: 'Price tags', info: `${tags.reduce((a, t) => a + t.copies, 0)} tags`, ready: tags.length > 0, why: 'Choose items under Print', checks: s.tags.barcode ? [{ ok: tags.every((t) => t.item.barcode), label: tags.every((t) => t.item.barcode) ? 'Every tag has a barcode' : `${tags.filter((t) => !t.item.barcode).length} items have no barcode, their tags show only the price` }] : [], make: () => jobPdf(tagJobOf(d, s)) },
    { file: 'upi-counter-card.pdf', title: 'UPI counter card', info: upiOk(d.profile.upi) ? d.profile.upi : 'No UPI ID', ready: upiOk(d.profile.upi), why: 'Add your UPI ID under Shop', checks: [], later: async () => (await cardScans(s.card, d.profile)) ? { ok: true, label: 'QR was read back and points to your UPI ID' } : { ok: false, label: 'The QR on the card could not be read back' }, make: () => jobPdf(cardJob(s.card, d.profile)) },
  ];
}

export const filesView: View = (app) => {
  const { store } = app;
  const list = h('div');
  const summary = h('div', { class: 'tk-row' });
  const now = isoDate(new Date()).slice(0, 7);
  const months = [...new Set([now, ...store.data.bills.map((b) => b.date.slice(0, 7))])].sort().reverse();
  let month = store.data.bills.some((b) => b.date.startsWith(now)) ? now : (months[1] ?? now);
  let outs: Output[] = [];
  const lastLine = h('span', { class: 'tk-hint' });
  const showLast = () => {
    const t = store.lastBackup;
    const days = t ? Math.floor((Date.now() - Date.parse(t)) / 864e5) : -1;
    lastLine.textContent = !t ? 'No backup saved from this device yet.' : `Last backup: ${days ? `${days} day${days === 1 ? '' : 's'} ago` : 'today'}.`;
  };
  function draw() {
    outs = outputs(store.data, month);
    setChildren(
      list,
      outs.map((o) => {
        const bad = o.checks.some((c) => !c.ok);
        const state = h('span', null, !o.ready ? badge('Empty') : bad ? badge('Check', 'warn') : badge('Ready', 'ok'));
        const box = h('div', null, o.ready && o.checks.length ? checks(o.checks) : null);
        if (o.ready && o.later)
          o.later().then((c) => {
            setChildren(box, checks([...o.checks, c]));
            setChildren(state, c.ok && !bad ? badge('Ready', 'ok') : badge('Check', 'warn'));
          }, () => undefined);
        const save = button('Save', { size: 'sm', icon: 'download', title: `Save ${o.file}`, disabled: !o.ready, onClick: () => busy(save, async () => void (await attempt(async () => {
          downloadBlob(await o.make(), o.file);
          if (o.file.endsWith('.json')) await store.markBackup();
          showLast();
          app.refresh();
        }))) });
        return h('div', { class: 'sk-out' }, h('div', { style: 'min-width:0' }, h('h3', null, o.title, state), h('small', null, o.ready ? `${o.file}, ${o.info}` : o.why), box), save);
      }),
    );
    const ready = outs.filter((o) => o.ready).length;
    zip.disabled = !ready;
    setChildren(summary, zip, h('span', { class: 'tk-hint' }, `${ready} of ${outs.length} files ready. `), lastLine);
  }
  const zip = button('Download everything (ZIP)', {
    variant: 'primary', size: 'lg', icon: 'file-archive',
    onClick: () =>
      busy(zip, async () => void (await attempt(async () => {
        const files: { name: string; data: Blob }[] = [];
        const todo = outs.filter((x) => x.ready);
        for (const [i, o] of todo.entries()) {
          zip.lastElementChild!.textContent = `Making file ${i + 1} of ${todo.length}…`;
          await sleep(20); // let the page show it
          files.push({ name: o.file, data: await o.make() });
        }
        await downloadZip(files, `shop-kit-${isoDate(new Date())}.zip`);
        await store.markBackup();
        showLast();
        app.refresh();
        toast(`${files.length} files saved in one ZIP`);
      })), 'Packing…'),
  });

  // --- Restore and erase
  const restoreBox = h('div');
  const restore = button('Restore a backup', {
    icon: 'upload',
    onClick: async () => {
      const [f] = await pickFiles('.json,application/json,.zip');
      if (!f) return;
      setChildren(restoreBox, h('p', { class: 'tk-hint' }, 'Reading the backup…'));
      try {
        let text: string;
        if (/\.zip$/i.test(f.name) || (await f.slice(0, 2).text()) === 'PK') {
          const { default: JSZip } = await import('jszip');
          if (f.size > 300 * 1048576) throw new Error('This ZIP is too big to be a Shop Kit backup.');
          const entry = Object.values((await JSZip.loadAsync(f).catch(() => Promise.reject(new Error('This ZIP is damaged or not complete.')))).files).find((x) => /shop-kit-backup.*\.json$/.test(x.name));
          if (!entry) throw new Error('There is no Shop Kit backup in this ZIP.');
          text = await entry.async('text');
        } else text = await textOf(f, 200);
        const b = parseBackup(text);
        const d = store.data;
        const some = d.items.length + d.customers.length + d.bills.length > 0;
        const row = (n: string, k: 'items' | 'customers' | 'entries' | 'bills') => [n, b[k].length, d[k].length];
        const go = button(some ? 'Replace with this backup' : 'Restore', { variant: 'primary', onClick: async () => {
          if (!(await attempt(() => store.replaceAll(b, Number.isNaN(Date.parse(b.savedAt)) ? '' : b.savedAt)))) return;
          clearDraft();
          toast('Backup restored');
          app.go('today');
        } });
        setChildren(
          restoreBox,
          panel(
            `Backup of ${b.profile.name || 'a shop'}${b.savedAt ? `, ${new Date(b.savedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}`,
            table(['', 'In backup', 'On this device'], [row('Items', 'items'), row('Customers', 'customers'), row('Khata entries', 'entries'), row('Bills', 'bills')]),
            some ? notice('Restoring removes what is on this device now and puts the backup in its place. Save a backup of the current data first if you may need it.', 'warn') : null,
            h('div', { class: 'tk-row' }, go, button('Cancel', { variant: 'ghost', onClick: () => setChildren(restoreBox) })),
          ),
        );
      } catch (e: any) {
        setChildren(restoreBox, notice(e?.message ?? 'This file could not be read.', 'error'));
      }
    },
  });
  const erase = sureButton('Erase all shop data', 'Yes, erase everything here', async () => {
    await store.erase();
    clearDraft();
    toast('All shop data erased from this device');
    app.go('shop');
  }, { icon: 'trash', size: 'md', solid: true });
  showLast();
  draw();
  return h(
    'div',
    { class: 'sk-view' },
    head('Files and backup', 'Everything the kit has made, checked and ready to save.'),
    store.saves ? notice('Your shop data is only in this browser, on this device. Clearing browser data deletes it, and some browsers also clear sites you have not opened for a while. Save a backup every week and keep it on your phone, email or a pen drive.', 'warn') : notice('This browser is not letting the page save data (private window or blocked storage). Everything here is lost when you close the page, so download it before you leave.', 'error'),
    h(
      'div',
      { class: 'sk-split' },
      panel({ title: 'Your files', actions: months.length > 1 ? [select(months.map((m) => ({ value: m, label: `Bills of ${parseISODate(m + '-01')!.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}` })), { value: month, attrs: { 'aria-label': 'Month for the bills PDF' }, onChange: (v) => ((month = v), draw()) })] : [] }, summary, h('div', { style: 'border-top:1px solid var(--border)' }), list),
      h('div', { class: 'tk-col' }, panel('Move or restore', h('p', { class: 'tk-hint', style: 'margin-bottom:0' }, 'New phone or computer? Open Shop Kit there and restore the backup file or the whole ZIP.'), h('div', { class: 'tk-row' }, restore), restoreBox), panel('Start over', h('p', { class: 'tk-hint', style: 'margin-bottom:0' }, 'Removes the shop, items, bills and khata from this device. It cannot be undone without a backup.'), h('div', null, erase))),
    ),
  );
};
