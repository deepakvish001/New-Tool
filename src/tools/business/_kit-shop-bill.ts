/** Shop kit, step 3: make a bill, take the payment, print or share it. */
import { h, panel, button, field, input, select, segmented, setChildren, persisted, toast, busy, downloadBlob, notice, icon } from '../../lib/ui';
import { buildUpiUri } from '../india/_upi';
import {
  GST_OPTIONS, PAY_LABEL, niceDate, plain, balances, billNo, billText, chargesGst, computeBill, findCustomer, fyOf, parseMoney, parsePct, parseQty, qtyText, rupees, amount, sameCode, toLine, uid, upiOk,
  type Bill, type Item, type Line, type Paper, type PayMode, type Totals,
} from './_kit-shop-core';
import { billJob, jobPages, jobPdf, printJob, printReceipt, qrCanvas, receipt } from './_kit-shop-paint';
import { attempt, empty, focusInvalid, head, invalid, moneyBox, shareButtons, sureButton, waHint, type App, type View } from './_kit-shop-ui';
import { isoDate } from '../utilities/_kit';

interface Draft {
  lines: Line[];
  discType: 'amt' | 'pct';
  disc: string;
  mode: PayMode | 'credit';
  paid: string;
  via: PayMode;
  name: string;
  phone: string;
}
const fresh = (): Draft => ({ lines: [], discType: 'amt', disc: '', mode: 'cash', paid: '', via: 'cash', name: '', phone: '' });
const store = persisted<Draft>('shop-kit-draft', fresh());
export const draftCount = () => store.get().lines?.length ?? 0;
export const clearDraft = () => store.set(fresh());
/** Put a saved item on the bill in progress. */
export function addToDraft(i: Item) {
  const d = { ...fresh(), ...store.get() };
  store.set({ ...d, lines: [...(d.lines ?? []), toLine(i)] });
}

const finePointer = typeof matchMedia === 'function' && matchMedia('(pointer:fine)').matches;

/** "chai 10" → name chai, ₹10 */
function quickItem(q: string): { name: string; rate: number | null } {
  const m = /^(.*\S)\s+(?:₹\s*)?(\d[\d,]*(?:\.\d{1,2})?)$/.exec(q.trim());
  const rate = m ? parseMoney(m[2]) : null;
  return m && rate ? { name: m[1], rate } : { name: q.trim(), rate: null };
}

export const billView: View = (app, arg) => {
  const { data } = app.store;
  const old = arg ? data.bills.find((b) => b.id === arg) : undefined;
  const wrap = h('div', { class: 'sk-view' });
  if (old) {
    setChildren(wrap, sheet(app, old, false));
    return wrap;
  }
  const d: Draft = { ...fresh(), ...store.get() };
  d.lines = Array.isArray(d.lines) ? d.lines : [];
  const save = () => store.set(d);
  const gst = () => chargesGst(data.profile);

  // --- Add items
  const search = input({ placeholder: 'Item, barcode, or "chai 10"', attrs: { 'aria-label': 'Add an item', autocomplete: 'off', enterkeyhint: 'done' } });
  const tiles = h('div', { class: 'sk-tiles' });
  const often = (() => {
    const n = new Map<string, number>();
    for (const b of data.bills.slice(-300)) for (const l of b.lines) if (l.itemId) n.set(l.itemId, (n.get(l.itemId) ?? 0) + 1);
    return [...data.items].sort((a, b) => (n.get(b.id) ?? 0) - (n.get(a.id) ?? 0));
  })();
  const matches = (q: string) => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return often.filter((i) => words.every((w) => i.name.toLowerCase().includes(w) || i.barcode.startsWith(w)));
  };
  const add = (l: Line) => {
    const same = d.lines.find((x) => x.itemId && x.itemId === l.itemId && x.rate === l.rate);
    if (same) same.qty += 1000;
    else d.lines.push(l);
    search.value = '';
    showTiles();
    drawLines();
    // Tapping a tile on a phone must not bring up the keyboard.
    if (finePointer || document.activeElement === search) search.focus({ preventScroll: true });
  };
  const savedAs = (name: string) => data.items.find((i) => i.name.toLowerCase() === name.toLowerCase());
  const addNew = (q: string) => {
    const { name, rate } = quickItem(q);
    if (!name) return;
    // "chai 10" for a saved item keeps its GST, unit and HSN and only changes the rate.
    const have = savedAs(name);
    if (have) return add({ ...toLine(have), rate: rate ?? have.price });
    add({ itemId: '', name: name.slice(0, 80), qty: 1000, unit: 'pc', rate: rate ?? 0, gst: 0, incl: true, hsn: '' });
    if (rate === null) linesBox.lastElementChild?.querySelector<HTMLInputElement>('[data-rate]')?.focus();
  };
  function showTiles() {
    const q = search.value.trim();
    const hits = (q ? matches(q) : often).slice(0, innerWidth < 640 ? 6 : 8);
    const extra = quickItem(q);
    const code = /^\d{8,14}$/.test(q) && !hits.length;
    const exact = hits.some((i) => i.name.toLowerCase() === q.toLowerCase());
    setChildren(
      tiles,
      hits.map((i) => h('button', { type: 'button', class: 'sk-tile', onClick: () => add(toLine(i)) }, h('b', { dataset: { noTranslate: '1' } }, i.name), h('span', null, `${rupees(i.price)} / ${i.unit}`))),
      code
        ? h('button', { type: 'button', class: 'sk-tile new', onClick: () => app.go('items', `code:${q}`) }, h('b', null, 'New barcode'), h('span', null, 'Save it as an item'))
        : null,
      q && !exact && !code ? h('button', { type: 'button', class: 'sk-tile new', onClick: () => addNew(q) }, h('b', null, `Add "${extra.name}"`), h('span', null, extra.rate ? `${savedAs(extra.name) ? 'This time at' : 'New item at'} ${rupees(extra.rate)}` : 'New item, then type the price')) : null,
    );
  }
  search.addEventListener('input', showTiles);
  search.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.isComposing) return;
    e.preventDefault();
    const q = search.value.trim();
    if (!q) return;
    const scanned = data.items.find((i) => sameCode(i.barcode, q));
    if (scanned) return add(toLine(scanned));
    if (/^\d{8,14}$/.test(q)) {
      search.select(); // so the next scan replaces it
      return toast('No item has this barcode yet. Tap "New barcode" to save it.', 'error', 3500);
    }
    const first = matches(q)[0];
    // "tea 25" is a price, not the start of "Tea 250 g".
    const priced = quickItem(q).rate !== null && first && !first.name.toLowerCase().split(/[^\p{L}\p{N}.]+/u).includes(q.split(/\s+/).pop()!);
    if (first && !priced) add(toLine(first));
    else addNew(q);
  });

  // --- Lines
  const linesBox = h('div');
  const linesPanel = panel(null, linesBox);
  const lineEl = (l: Line): HTMLElement => {
    const amt = h('div', { class: 'amt' });
    const qty = input({
      value: qtyText(l.qty),
      attrs: { inputmode: 'decimal', 'aria-label': `Quantity of ${l.name}`, autocomplete: 'off' },
      onInput: (s) => {
        const v = parseQty(s);
        invalid(qty, !v);
        l.qty = v ?? 0;
        sync();
      },
    });
    qty.addEventListener('focus', () => qty.select());
    const bump = (by: number) => {
      l.qty = Math.max(l.qty > 1000 || by > 0 ? 1000 : l.qty, l.qty + by);
      qty.value = qtyText(l.qty);
      invalid(qty, !l.qty);
      sync();
    };
    const rate = moneyBox(l.rate || null, (p) => ((l.rate = p ?? 0), sync()), { label: `Rate of ${l.name}`, placeholder: 'Rate ₹' });
    rate.dataset.rate = '';
    invalid(rate, !l.rate && !l.itemId);
    const sync = () => {
      amt.textContent = rupees(computeBill([l], { gst: gst(), discount: { type: 'amt', value: 0 }, roundOff: false }).total);
      update();
    };
    amt.textContent = rupees(computeBill([l], { gst: gst(), discount: { type: 'amt', value: 0 }, roundOff: false }).total);
    const keep = button('Save to Items', {
      size: 'sm', variant: 'ghost', icon: 'save',
      onClick: async () => {
        if (!l.name.trim() || !l.rate) return toast('Give the item a name and a rate first', 'error');
        const it: Item = { id: uid(), name: l.name.trim(), price: l.rate, mrp: 0, unit: l.unit, gst: l.gst, incl: l.incl, barcode: '', hsn: l.hsn };
        if (await attempt(() => app.store.putItems([it]))) {
          l.itemId = it.id;
          keep.remove();
          save();
          app.refresh();
          toast(`${it.name} saved to Items`);
        }
      },
    });
    return h(
      'div',
      { class: 'sk-line' },
      h(
        'div',
        { class: 'nm' },
        input({ value: l.name, attrs: { 'aria-label': 'Item name', maxlength: 80 }, onInput: (s) => ((l.name = s), save()) }),
        h(
          'div',
          { class: 'sub' },
          `per ${l.unit}`,
          gst()
            ? [
                select(GST_OPTIONS.map((g) => ({ ...g, label: `GST ${g.label}` })), { value: String(l.gst), attrs: { class: '', 'aria-label': `GST rate of ${l.name}` }, onChange: (v) => ((l.gst = Number(v)), sync()) }),
                select([{ value: '1', label: 'included in rate' }, { value: '0', label: 'added to rate' }], { value: l.incl ? '1' : '0', attrs: { class: '', 'aria-label': `Is GST included for ${l.name}` }, onChange: (v) => ((l.incl = v === '1'), sync()) }),
              ]
            : null,
          l.itemId ? null : keep,
        ),
      ),
      h('div', { class: 'sk-step' }, h('button', { type: 'button', 'aria-label': `Less ${l.name}`, onClick: () => bump(-1000) }, icon('minus')), qty, h('button', { type: 'button', 'aria-label': `More ${l.name}`, onClick: () => bump(1000) }, icon('plus'))),
      rate,
      amt,
      button('', { icon: 'x', size: 'sm', variant: 'ghost', title: `Remove ${l.name}`, onClick: () => ((d.lines = d.lines.filter((x) => x !== l)), drawLines()) }),
    );
  };
  function drawLines() {
    if (d.lines.length) setChildren(linesBox, d.lines.map(lineEl));
    else setChildren(linesBox, empty('text-cursor-input', data.items.length ? 'Tap an item above, scan it, or type its name.' : 'Type an item with its price, like "chai 10", and press Enter.'));
    clear.hidden = !d.lines.length;
    update();
    app.refresh();
  }

  // --- Customer
  const listId = 'sk-customers';
  let filled = data.customers.some((c) => c.name === d.name && c.phone === d.phone) ? d.phone : '';
  const nameIn = input({ value: d.name, placeholder: 'Optional', attrs: { list: listId, maxlength: 60, autocomplete: 'off' }, onInput: (s) => {
    d.name = s;
    const c = data.customers.find((x) => x.name === s);
    // A number filled in for one customer must not stay behind for the next.
    if (c?.phone) phoneIn.value = d.phone = filled = c.phone;
    else if (filled && d.phone === filled) phoneIn.value = d.phone = filled = '';
    update();
  } });
  const phoneIn = input({ value: d.phone, type: 'tel', placeholder: 'For WhatsApp', attrs: { maxlength: 20, autocomplete: 'off' }, onInput: (s) => ((d.phone = s), update()) });

  // --- Discount and payment
  const discIn = input({ value: d.disc, placeholder: '0', attrs: { inputmode: 'decimal', autocomplete: 'off', 'aria-label': 'Discount' }, onInput: (s) => ((d.disc = s), update()) });
  const discType = segmented([{ value: 'amt', label: '₹' }, { value: 'pct', label: '%' }], { value: d.discType, onChange: (v) => ((d.discType = v as Draft['discType']), update()) });
  const paySeg = segmented([...(['cash', 'upi', 'card'] as const).map((v) => ({ value: v as string, label: PAY_LABEL[v] })), { value: 'credit', label: 'Udhaar' }], { value: d.mode, onChange: (v) => ((d.mode = v as Draft['mode']), update()) });
  paySeg.classList.add('sk-pay');
  const paidIn = moneyBox(parseMoney(d.paid) || 0, () => ((d.paid = paidIn.value), update()), { label: 'Paid now', placeholder: '0', optional: true });
  const viaSel = select((['cash', 'upi', 'card'] as const).map((v) => ({ value: v, label: PAY_LABEL[v] })), { value: d.via, onChange: (v) => ((d.via = v as PayMode), update()) });
  const creditBox = h('div', { class: 'sk-two' }, field('Paid now (₹)', paidIn), field('Paid by', viaSel));
  const gotIn = moneyBox(0, () => update(), { label: 'Cash received', placeholder: 'Optional', optional: true });
  const change = h('div', { class: 'sk-num', style: 'align-self:end;line-height:38px' });
  const cashBox = h('div', { class: 'sk-two' }, field('Cash received (₹)', gotIn), change);
  const note = h('div', { class: 'sk-msg' });
  const sums = h('div', { class: 'sk-sum' });
  const qrBox = h('div', { class: 'sk-qr' });
  const noLabel = h('span', { class: 'tk-badge' });

  const calc = (): { t: Totals; discBad: boolean } => {
    const v = !d.disc.trim() ? 0 : d.discType === 'pct' ? parsePct(d.disc) : parseMoney(d.disc);
    return { t: computeBill(d.lines, { gst: gst(), discount: { type: d.discType, value: v ?? 0 }, roundOff: data.profile.roundOff }), discBad: v === null };
  };
  const discMsg = h('span', { class: 'sk-msg bad' });
  // On a phone the total stays in view while items are added.
  const dockSum = h('b');
  const dockCount = h('small');
  const dock = h('div', { class: 'sk-dock off' }, h('div', null, dockCount, dockSum), button('Take payment', { variant: 'primary', onClick: () => payPanel.scrollIntoView({ block: 'start', behavior: 'smooth' }) }));
  dock.style.bottom = `${(document.querySelector<HTMLElement>('.mobile-nav')?.offsetHeight ?? 0) + 10}px`;
  let paySeen = false;
  const showDock = () => dock.classList.toggle('off', paySeen || !d.lines.length);
  let qrKey = '';
  function update() {
    save();
    const { t, discBad } = calc();
    invalid(discIn, discBad);
    const discV = d.discType === 'amt' && d.disc.trim() ? (parseMoney(d.disc) ?? 0) : 0;
    discMsg.textContent = discBad ? 'Type an amount, or a percentage up to 100.' : t.sub && discV > t.sub ? `More than the bill, so only ${rupees(t.sub)} is taken off.` : '';
    const p = data.profile;
    dockSum.textContent = rupees(t.total);
    dockCount.textContent = `${d.lines.length} item${d.lines.length === 1 ? '' : 's'}`;
    showDock();
    const row = (a: string, b: string, cls = '') => h('div', { class: cls }, h('span', null, a), h('span', null, b));
    setChildren(
      sums,
      t.discount || t.round ? row(`${d.lines.length} item${d.lines.length === 1 ? '' : 's'}`, `₹${amount(t.sub)}`) : null,
      t.discount ? row('Discount', `-₹${amount(t.discount)}`) : null,
      gst() && t.cgst ? [row('Taxable value', `₹${amount(t.taxable)}`), row('CGST + SGST', `₹${amount(t.cgst)} + ₹${amount(t.sgst)}`)] : null,
      t.round ? row('Round off', `${t.round > 0 ? '+' : '-'}₹${amount(Math.abs(t.round))}`) : null,
      row('Total', rupees(t.total), 'total'),
    );
    const today = isoDate(new Date());
    const next = billNo(p.prefix, fyOf(today), (data.seq[fyOf(today)] ?? 0) + 1);
    noLabel.textContent = next;
    creditBox.hidden = d.mode !== 'credit';
    cashBox.hidden = d.mode !== 'cash';
    const got = parseMoney(gotIn.value) ?? 0;
    change.textContent = got ? (got >= t.total ? `Return ${rupees(got - t.total)}` : `Short by ${rupees(t.total - got)}`) : '';
    change.classList.toggle('due', !!got && got < t.total);
    const paid = d.mode === 'credit' ? Math.min(parseMoney(paidIn.value) ?? 0, t.total) : t.total;
    const over = d.mode === 'credit' ? (parseMoney(paidIn.value) ?? 0) - t.total : 0;
    const c = findCustomer(data.customers, d.name, d.phone);
    const bal = c ? (balances(data.entries).get(c.id) ?? 0) : 0;
    note.className = 'sk-msg';
    note.textContent = '';
    if (d.mode === 'credit') {
      if (!d.name.trim()) {
        note.className = 'sk-msg bad';
        note.textContent = 'Udhaar needs a customer name.';
      } else note.textContent = `${rupees(t.total - paid)} goes on ${d.name.trim()}'s khata. ${c ? 'New balance' : 'New customer, balance'} ${rupees(bal + t.total - paid)}.${over > 0 ? ` ${rupees(over)} more than this bill is not recorded. Add it as a payment under Udhaar.` : ''}`;
    } else if (bal > 0) note.textContent = `${c!.name} already has ${rupees(bal)} on khata.`;
    // UPI QR for exactly what is to be paid by scanning
    const scan = d.mode === 'upi' ? t.total : d.mode === 'credit' && d.via === 'upi' ? paid : 0;
    const key = scan && upiOk(p.upi) ? buildUpiUri({ vpa: p.upi, name: p.name || p.upi, amount: scan / 100, note: `Bill ${next}` }) : '';
    qrBox.hidden = d.mode !== 'upi' && !scan;
    if (key !== qrKey || !key) {
      qrKey = key;
      if (key)
        qrCanvas(key, 6).then((cv) => qrKey === key && setChildren(qrBox, cv, h('div', null, h('b', null, `Scan to pay ${rupees(scan)}`), h('span', null, `Any UPI app. Money goes to ${p.upi}. Check your UPI app or soundbox before you save.`))));
      else setChildren(qrBox, h('div', null, upiOk(p.upi) ? 'The UPI QR appears when the bill has an amount.' : ['Add your UPI ID to show a QR here. ', button('Add UPI ID', { size: 'sm', onClick: () => app.go('shop') })]));
    }
  }

  // --- Save
  const saveBtn = button('Save bill', {
    variant: 'primary', size: 'lg', icon: 'check',
    onClick: () =>
      busy(saveBtn, async () => {
        if (!d.lines.length) return toast('Add at least one item', 'error');
        if (focusInvalid(wrap, 'Check the box marked in red')) return;
        if (d.lines.some((l) => !l.name.trim())) return toast('Every item needs a name', 'error');
        const { t } = calc();
        let c = findCustomer(data.customers, d.name, d.phone);
        const credit = d.mode === 'credit';
        if (credit && !d.name.trim()) {
          toast('Udhaar needs a customer name', 'error');
          return nameIn.focus();
        }
        const paid = credit ? (parseMoney(paidIn.value) ?? 0) : t.total;
        const onKhata = credit && paid < t.total;
        // A new customer, or a known one whose number was missing until now.
        const make = !c && onKhata ? { id: uid(), name: d.name.trim(), phone: d.phone.trim() } : c && !c.phone && d.phone.trim() ? { ...c, phone: d.phone.trim() } : null;
        c ??= make ?? undefined;
        let b: Bill | undefined;
        const ok = await attempt(async () => (b = await app.store.saveBill(t, { mode: d.mode === 'credit' ? d.via : d.mode, paid, customer: { id: c?.id ?? '', name: d.name.trim(), phone: d.phone.trim() } }, make)));
        if (!ok || !b) return;
        clearDraft();
        app.opened(b.id);
        app.refresh();
        setChildren(wrap, sheet(app, b, true));
        wrap.scrollIntoView({ block: 'start', behavior: 'smooth' });
      }, 'Saving…'),
  });
  saveBtn.style.width = '100%';
  const clear = sureButton('Clear', 'Clear this bill?', () => (clearDraft(), app.go('bill')), { icon: 'eraser' });

  let payPanel!: HTMLElement;
  setChildren(
    wrap,
    head('New bill', gst() ? 'GST is worked out per item and split into CGST and SGST.' : 'Add items, take the payment, then print or share.', clear, noLabel),
    data.profile.gstMode === 'regular' && !gst() ? notice(['GST is off, because your GSTIN is missing or not valid. ', button('Fix GSTIN', { size: 'sm', onClick: () => app.go('shop') })], 'warn') : null,
    h(
      'div',
      { class: 'sk-split' },
      h('div', { class: 'tk-col' }, panel(null, h('div', { class: 'sk-search' }, icon('search'), search), tiles), linesPanel),
      h(
        'div',
        { class: 'tk-col sk-stick' },
        (payPanel = panel(
          null,
          h('div', { class: 'sk-pair' }, field('Customer', nameIn), field('Mobile', phoneIn)),
          h('datalist', { id: listId }, data.customers.map((c) => h('option', { value: c.name }))),
          field('Discount', h('div', { class: 'tk-row', style: 'flex-wrap:nowrap' }, discIn, discType)),
          discMsg,
          sums,
          field('Payment', paySeg),
          creditBox,
          cashBox,
          qrBox,
          note,
          saveBtn,
        )),
      ),
    ),
    dock,
  );
  showTiles();
  drawLines();
  new IntersectionObserver((e) => ((paySeen = e[e.length - 1].isIntersecting), showDock()), { rootMargin: '0px 0px -90px' }).observe(sums);
  if (finePointer && matchMedia('(min-width:901px)').matches) requestAnimationFrame(() => search.focus({ preventScroll: true }));
  return wrap;
};

/** A saved bill: preview, print, PDF, share. */
export function sheet(app: App, b: Bill, justSaved: boolean): HTMLElement[] {
  const prof = app.store.data.profile;
  let paper: Paper = prof.paper;
  const box = h('div', { class: 'sk-paper' });
  const draw = async () => {
    const now = paper;
    try {
      const el = now === 'a4' ? await jobPages(billJob([b], prof), 6) : [await receipt(b, now, prof)];
      if (now === paper) setChildren(box, el);
    } catch (e: any) {
      setChildren(box, notice(`The preview could not be drawn: ${e?.message ?? e}`, 'error'));
    }
  };
  void draw();
  const name = `bill-${b.no.replace(/[^\w-]+/g, '-')}.pdf`;
  const run = (btn: HTMLButtonElement, fn: () => Promise<void>, label?: string) => busy(btn, () => attempt(fn).then(() => undefined), label);
  const print = button('Print', { variant: 'primary', size: 'lg', icon: 'printer', onClick: () => run(print, () => (paper === 'a4' ? printJob(billJob([b], prof)) : printReceipt(b, paper, prof)), 'Opening…') });
  const pdf = button('A4 PDF', { icon: 'download', onClick: () => run(pdf, async () => downloadBlob(await jobPdf(billJob([b], prof)), name)) });
  const again = button('New bill', { variant: 'primary', icon: 'plus', onClick: () => app.go('bill') });
  const day = button(b.date === isoDate(new Date()) ? "Today's bills" : `Bills of ${niceDate(b.date)}`, { variant: 'ghost', icon: 'chevron-left', onClick: () => app.go('today', b.date) });
  /** Bills are never edited: the wrong one is cancelled and its items go on a new bill. */
  const redo = sureButton('Cancel it and bill again', `Yes, cancel ${b.no}`, async () => {
    if (draftCount()) throw new Error('Another bill is in progress. Save or clear it first.');
    await app.store.cancelBill(b.id);
    store.set({
      ...fresh(),
      lines: b.lines.map(({ itemId, name, qty, unit, rate, gst, incl, hsn }) => ({ itemId, name, qty, unit, rate, gst, incl, hsn })),
      disc: b.discount ? plain(b.discount) : '',
      mode: b.credit ? 'credit' : ((['cash', 'upi', 'card'] as const).find((k) => b.pays[k]) ?? 'cash'),
      paid: b.credit && b.total > b.credit ? plain(b.total - b.credit) : '',
      via: (['cash', 'upi', 'card'] as const).find((k) => b.pays[k]) ?? 'cash',
      name: b.customer.name,
      phone: b.customer.phone,
    });
    toast(`${b.no} cancelled. Correct the items and save again.`, 'info', 3500);
    app.go('bill');
  }, { icon: 'undo-2', solid: true });
  const phone = () => b.customer.phone;
  const pays = [...(['cash', 'upi', 'card'] as const).filter((k) => b.pays[k]).map((k) => `${PAY_LABEL[k]} ${rupees(b.pays[k])}`), b.credit ? `Udhaar ${rupees(b.credit)}` : ''].filter(Boolean).join(' + ');
  return [
    head(justSaved ? h('span', { class: 'sk-ok' }, icon('circle-check'), 'Bill saved') : `Bill ${b.no}`, `${justSaved ? `${b.no}. ` : ''}${pays || 'Nothing to pay'}${b.customer.name ? `, ${b.customer.name}` : ''}`, day, again),
    b.cancelled ? notice('This bill is cancelled. Its number stays in the series and its amounts are not counted.', 'warn') : null,
    h(
      'div',
      { class: 'sk-split left' },
      h(
        'div',
        { class: 'tk-col sk-stick' },
        panel(null, h('div', { class: 'tk-hint' }, 'Total'), h('div', { class: 'sk-big' }, rupees(b.total)), field('Paper', segmented([{ value: '58', label: '58 mm roll' }, { value: '80', label: '80 mm roll' }, { value: 'a4', label: 'A4' }], { value: paper, onChange: (v) => {
          paper = v as Paper;
          void draw();
          void attempt(() => app.store.saveProfile({ ...app.store.data.profile, paper }));
        } })), h('div', { class: 'tk-row' }, print, pdf), h('p', { class: 'tk-hint', style: 'margin-bottom:0' }, 'For a thermal printer, choose it in the print window and set margins to None and scale to 100%.')),
        panel('Send to customer', h('div', { class: 'tk-row' }, shareButtons(() => billText(b), phone)), h('p', { class: 'tk-hint', style: 'margin-bottom:0' }, waHint(phone()))),
        b.cancelled ? null : panel('Made a mistake?', h('p', { class: 'tk-hint', style: 'margin:0' }, 'The number stays in the series as cancelled, and the same items open on a new bill for you to correct.'), h('div', null, redo)),
      ),
      box,
    ),
  ].filter(Boolean) as HTMLElement[];
}
