/** Shop kit, steps 1 and 2: shop profile and price list. */
import { h, panel, button, field, input, textarea, select, checkbox, segmented, setChildren, toast, pickFiles, loadImage, debounce, notice, downloadText } from '../../lib/ui';
import {
  GST_OPTIONS, UNITS, barcodeProblem, billNo, chargesGst, computeBill, fyOf, gstinOk, gstinProblem, itemsCsv, makeBill, nextShopCode, parseItemsCsv, rupees, sampleData, stateOf, uid, upiOk, waNumber,
  type GstMode, type Item, type ItemImport, type Profile,
} from './_kit-shop-core';
import { receipt } from './_kit-shop-paint';
import { attempt, checks, empty, focusInvalid, head, invalid, logoData, textOf, moneyBox, sureButton, type App, type View } from './_kit-shop-ui';
import { addToDraft } from './_kit-shop-bill';
import { isoDate } from '../utilities/_kit';

// ---------------------------------------------------------------------------
// Shop
// ---------------------------------------------------------------------------
export const shopChecks = (p: Profile) => [
  { ok: !!p.name.trim(), label: p.name.trim() ? 'Shop name is set' : 'Add your shop name' },
  { ok: p.gstMode === 'none' || gstinOk(p.gstin), label: p.gstMode === 'none' ? 'Not registered for GST, so bills charge no GST' : gstinOk(p.gstin) ? `GSTIN is valid (${stateOf(p.gstin.trim())})` : gstinProblem(p.gstin) },
  { ok: upiOk(p.upi), label: upiOk(p.upi) ? 'UPI ID looks right' : p.upi.trim() ? 'UPI ID should look like name@bank' : 'Add a UPI ID to get payment QR codes' },
];

export const shopView: View = (app) => {
  const { store } = app;
  const p: Profile = { ...store.data.profile };
  const saved = h('span', { class: 'sk-msg' }, store.data.profile.name ? 'Saved on this device' : '');
  let timer = 0;
  const flush = async () => {
    if (!timer) return;
    clearTimeout(timer);
    timer = 0;
    if (await attempt(() => store.saveProfile({ ...p, paper: store.data.profile.paper }))) {
      saved.textContent = 'Saved on this device';
      app.refresh();
    }
  };
  // Other steps see the change at once; the disk write follows, at the latest when the box or the page is left.
  const persist = () => {
    store.data.profile = { ...p, paper: store.data.profile.paper };
    clearTimeout(timer);
    timer = window.setTimeout(flush, 350);
  };
  const leaving = () => (view.isConnected ? void flush() : document.removeEventListener('visibilitychange', leaving));
  document.addEventListener('visibilitychange', leaving);
  const statusBox = h('div');
  const prev = h('div', { class: 'sk-paper' });
  const preview = debounce(async () => {
    // A tiny example bill, so the header is seen the way a customer will see it.
    const t = computeBill([{ itemId: '', name: 'Example item', qty: 2000, unit: 'pc', rate: 5000, gst: 500, incl: true, hsn: '' }], { gst: chargesGst(p), discount: { type: 'amt', value: 0 }, roundOff: p.roundOff });
    const b = makeBill({ profile: p, seq: store.data.seq }, t, { mode: 'upi', paid: t.total, customer: { id: '', name: '', phone: '' }, at: Date.now() });
    setChildren(prev, await receipt(b, '58', p));
  }, 200);
  const change = () => {
    saved.textContent = 'Saving…';
    setChildren(statusBox, checks(shopChecks(p)));
    persist();
    preview();
  };
  const text = (k: 'name' | 'address' | 'phone' | 'footer', o: { ph?: string; max: number; rows?: number; type?: string }) =>
    o.rows
      ? textarea({ value: p[k], rows: o.rows, placeholder: o.ph, attrs: { maxlength: o.max }, onInput: (v) => ((p[k] = v), change()) })
      : input({ value: p[k], placeholder: o.ph, type: o.type, attrs: { maxlength: o.max }, onInput: (v) => ((p[k] = v), change()) });

  const gstMsg = h('span', { class: 'sk-msg' });
  const gstin = input({ value: p.gstin, placeholder: '27ABCDE1234F1Z5', mono: true, attrs: { maxlength: 20, autocapitalize: 'characters', autocomplete: 'off' }, onInput: (v) => ((p.gstin = v.toUpperCase().replace(/\s/g, '')), gstState(), change()) });
  const gstField = field('GSTIN', h('div', { class: 'tk-field' }, gstin, gstMsg));
  gstin.setAttribute('aria-label', 'GSTIN');
  const gstState = () => {
    gstField.hidden = p.gstMode === 'none';
    const problem = gstinProblem(p.gstin);
    invalid(gstin, !!p.gstin && !!problem);
    gstMsg.className = `sk-msg ${problem ? (p.gstin ? 'bad' : '') : 'ok'}`;
    gstMsg.textContent = problem || `Format and check digit are right. State: ${stateOf(p.gstin)}.`;
  };
  const upiMsg = h('span', { class: 'sk-msg' });
  const upi = input({ value: p.upi, placeholder: 'yourshop@bank', mono: true, attrs: { maxlength: 100, autocapitalize: 'none', autocomplete: 'off', 'aria-label': 'UPI ID', inputmode: 'email' }, onInput: (v) => ((p.upi = v.trim()), upiState(), change()) });
  const upiState = () => {
    const ok = upiOk(p.upi);
    invalid(upi, !!p.upi && !ok);
    upiMsg.className = `sk-msg ${p.upi && !ok ? 'bad' : ''}`;
    upiMsg.textContent = p.upi && !ok ? 'A UPI ID looks like name@bank.' : 'Used for the QR on bills and the counter card. Scan it once yourself to check the name.';
  };

  const logoBox = h('div', { class: 'sk-logo' });
  const removeLogo = button('Remove', { size: 'sm', variant: 'ghost', onClick: () => ((p.logo = ''), drawLogo(), change()) });
  const drawLogo = () => {
    setChildren(logoBox, p.logo ? h('img', { src: p.logo, alt: 'Shop logo' }) : 'Logo');
    removeLogo.hidden = !p.logo;
  };
  const addLogo = button('Choose logo', {
    size: 'sm', icon: 'image',
    onClick: async () => {
      const [f] = await pickFiles('image/png,image/jpeg,image/webp,image/svg+xml');
      if (!f) return;
      try {
        p.logo = await logoData(await loadImage(f));
        drawLogo();
        change();
      } catch (e: any) {
        toast(e.message, 'error');
      }
    },
  });

  // Bill numbers
  const fy = fyOf(isoDate(new Date()));
  const last = store.data.seq[fy] ?? 0;
  const used = store.data.bills.filter((b) => b.fy === fy).reduce((a, b) => Math.max(a, b.seq), 0);
  const noMsg = h('span', { class: 'sk-msg' });
  const next = input({ value: last + 1, attrs: { inputmode: 'numeric', 'aria-label': 'Next number' } });
  const showNo = () => {
    const n = /^\d{1,5}$/.test(next.value.trim()) ? Number(next.value) : 0;
    const ok = n > used;
    invalid(next, !ok);
    noMsg.className = `sk-msg ${ok ? '' : 'bad'}`;
    noMsg.textContent = ok ? `Next bill: ${billNo(p.prefix, fy, n)}. Starts again at 1 every April.` : used ? `Number ${used} is already used. Enter ${used + 1} or more.` : 'Enter a number from 1 to 99999.';
    return ok ? n : 0;
  };
  next.addEventListener('input', showNo);
  next.addEventListener('change', async () => {
    const n = showNo();
    if (n && (await attempt(() => store.setNext(fy, n)))) preview();
  });
  const prefix = input({ value: p.prefix, attrs: { maxlength: 4, 'aria-label': 'Prefix' }, onInput: (v) => {
    p.prefix = v.toUpperCase().replace(/[^A-Z0-9-]/g, '');
    if (prefix.value !== p.prefix) prefix.value = p.prefix;
    showNo();
    change();
  } });

  gstState();
  upiState();
  drawLogo();
  showNo();
  setChildren(statusBox, checks(shopChecks(p)));
  preview();

  const isNew = !store.data.profile.name && !store.data.bills.length && !store.data.items.length;
  const view = h(
    'div',
    { class: 'sk-view', onFocusout: () => void flush() },
    head('Your shop', 'Fill this once. It goes on every bill, price tag and UPI card.', saved),
    isNew
      ? notice(['New here? Look around with a made-up shop first, then clear it with one tap. ', button('Try a sample shop', { size: 'sm', icon: 'sparkles', onClick: async () => {
          if (await attempt(() => store.replaceAll(sampleData()))) app.go('bill');
        } })])
      : null,
    h(
      'div',
      { class: 'sk-split' },
      h(
        'div',
        { class: 'tk-col' },
        panel(
          'Name and contact',
          h('div', { class: 'tk-row', style: 'align-items:flex-start;gap:14px' }, h('div', { style: 'flex:1 1 230px;min-width:0' }, field('Shop name', text('name', { ph: 'Anand Kirana Store', max: 60 }))), h('div', { class: 'tk-row', style: 'gap:10px;flex-wrap:nowrap' }, logoBox, h('div', { class: 'tk-col', style: 'gap:2px' }, addLogo, removeLogo))),
          h('div', { class: 'sk-two' }, field('Address', text('address', { ph: 'Shop no., road, city, PIN', max: 200, rows: 3 })), field('Phone', text('phone', { ph: '98200 00000', max: 40, type: 'tel' }))),
        ),
        panel(
          'Payments and GST',
          field('UPI ID', h('div', { class: 'tk-field' }, upi, upiMsg)),
          field('GST registration', segmented([{ value: 'none', label: 'Not registered' }, { value: 'regular', label: 'Regular' }, { value: 'composition', label: 'Composition' }], { value: p.gstMode, onChange: (v) => ((p.gstMode = v as GstMode), gstState(), change()) }), 'Only a regular GST shop may charge GST. Composition shops give a bill of supply.'),
          gstField,
        ),
        panel(
          'Bills',
          h('div', { class: 'sk-two' }, field('Prefix', prefix), field('Next number', next)),
          noMsg,
          field('Line at the end of the bill', text('footer', { max: 200 })),
          checkbox('Round the total to a whole rupee', { checked: p.roundOff, onChange: (v) => ((p.roundOff = v), change()) }),
        ),
        h('div', { class: 'sk-next' }, button(store.data.items.length ? 'Make a bill' : 'Next: add items', { variant: 'primary', icon: 'arrow-right', onClick: () => app.go(store.data.items.length ? 'bill' : 'items') })),
      ),
      h('div', { class: 'tk-col sk-stick' }, panel('Ready check', statusBox), panel('On a 58 mm bill', prev)),
    ),
  );
  return view;
};

// ---------------------------------------------------------------------------
// Items
// ---------------------------------------------------------------------------
export const itemsView: View = (app, arg) => {
  // Opened from a bill with a barcode nobody has saved yet.
  let scanned = arg?.startsWith('code:') ? arg.slice(5) : '';
  const { store } = app;
  const gstShop = store.data.profile.gstMode === 'regular';
  const formBox = h('div');
  const listBox = h('div', { class: 'sk-scroll sk-rows' });
  const importBox = h('div');
  const count = h('span', { class: 'tk-badge' });
  let shown = 80;

  function form(edit?: Item) {
    const last = store.data.items[store.data.items.length - 1];
    const it: Item = edit ? { ...edit } : { id: uid(), name: '', price: 0, mrp: 0, unit: last?.unit ?? 'pc', gst: 0, incl: true, barcode: scanned, hsn: '' };
    const name = input({ value: it.name, placeholder: 'Toor dal', attrs: { maxlength: 80, autocomplete: 'off' }, onInput: (v) => (it.name = v) });
    const price = moneyBox(edit ? it.price : null, (v) => (it.price = v ?? 0), { label: 'Price', placeholder: '0' });
    const code = input({ value: it.barcode, placeholder: 'Scan or type', mono: true, attrs: { maxlength: 24, autocomplete: 'off' }, onInput: (v) => {
      it.barcode = v.trim();
      const problem = barcodeProblem(it.barcode);
      invalid(code, !!problem);
      codeMsg.className = `sk-msg ${problem ? 'bad' : ''}`;
      codeMsg.textContent = problem;
    } });
    const codeMsg = h('span', { class: 'sk-msg' });
    const save = async () => {
      it.name = it.name.trim();
      if (!it.name) return toast('Enter the item name', 'error'), name.focus();
      if (!it.price) return toast('Enter the price', 'error'), price.focus();
      if (focusInvalid(formBox, 'Check the box marked in red')) return;
      const clash = store.data.items.find((x) => x.id !== it.id && ((it.barcode && x.barcode === it.barcode) || x.name.toLowerCase() === it.name.toLowerCase()));
      if (clash) return toast(clash.barcode && clash.barcode === it.barcode ? `${clash.name} already has this barcode` : `${clash.name} is already in the list`, 'error', 3500);
      if (!(await attempt(() => store.putItems([it])))) return;
      if (scanned && !edit) {
        scanned = '';
        addToDraft(it);
        toast(`${it.name} saved and put on the bill`);
        return app.go('bill');
      }
      app.refresh();
      list();
      form();
      toast(edit ? 'Item updated' : `${it.name} added`);
      if (!edit) formBox.querySelector('input')?.focus();
    };
    setChildren(
      formBox,
      panel(
        { title: edit ? 'Edit item' : 'Add an item', actions: edit ? [button('Cancel', { size: 'sm', variant: 'ghost', onClick: () => form() })] : [] },
        h(
          'form',
          { class: 'tk-col', onSubmit: (e: Event) => (e.preventDefault(), void save()) },
          field('Name', name),
          h('div', { class: 'sk-pair' }, field('Selling price (₹)', price), field('Per', select(UNITS.includes(it.unit) ? UNITS : [...UNITS, it.unit], { value: it.unit, onChange: (v) => (it.unit = v) }))),
          gstShop
            ? h('div', { class: 'sk-pair' }, field('GST rate', select(GST_OPTIONS, { value: String(it.gst), onChange: (v) => (it.gst = Number(v)) })), field('Price is', select([{ value: '1', label: 'With GST' }, { value: '0', label: 'Before GST' }], { value: it.incl ? '1' : '0', onChange: (v) => (it.incl = v === '1') })))
            : null,
          h(
            'details',
            it.barcode || it.mrp || it.hsn ? { open: true } : null,
            h('summary', null, 'Barcode, MRP and HSN'),
            h(
              'div',
              { class: 'tk-col' },
              field('Barcode', h('div', { class: 'tk-field' }, h('div', { class: 'tk-row', style: 'flex-wrap:nowrap' }, code, button('Make one', { size: 'md', onClick: () => {
                code.value = nextShopCode(store.data.items);
                code.dispatchEvent(new Event('input'));
              } })), codeMsg)),
              h('div', { class: 'sk-two' }, field('MRP (₹)', moneyBox(it.mrp, (v) => (it.mrp = v ?? 0), { label: 'MRP', optional: true })), field('HSN', input({ value: it.hsn, mono: true, attrs: { maxlength: 8, inputmode: 'numeric' }, onInput: (v) => (it.hsn = v.trim()) }))),
            ),
          ),
          h('button', { type: 'submit', class: 'tk-btn primary' }, edit ? 'Save changes' : scanned ? 'Save and put on the bill' : 'Add item'),
        ),
      ),
    );
    code.setAttribute('aria-label', 'Barcode');
    if (edit) {
      formBox.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      name.focus({ preventScroll: true });
    }
  }

  const find = input({ placeholder: 'Search items', attrs: { 'aria-label': 'Search items' }, onInput: () => ((shown = 80), list()) });
  function list() {
    const q = find.value.trim().toLowerCase();
    const all = store.data.items;
    const hits = q ? all.filter((i) => i.name.toLowerCase().includes(q) || i.barcode.startsWith(q)) : all;
    count.textContent = `${all.length} item${all.length === 1 ? '' : 's'}`;
    find.hidden = all.length < 6;
    noCode.hidden = !all.some((i) => !i.barcode);
    exp.hidden = !all.length;
    if (!hits.length) return setChildren(listBox, empty('list', all.length ? 'No item matches that search.' : 'No items yet. Add the ones you sell most, or bring a price list from a spreadsheet as CSV.'));
    setChildren(
      listBox,
      hits.slice(0, shown).map((i) =>
        h(
          'div',
          { class: 'sk-item' },
          h('div', null, h('b', { dataset: { noTranslate: '1' } }, i.name), h('small', null, [gstShop ? `GST ${i.gst / 100}% ${i.gst ? (i.incl ? 'included' : 'extra') : ''}`.trim() : '', i.barcode].filter(Boolean).join(', ') || 'No barcode')),
          h('div', { class: 'sk-num' }, `${rupees(i.price)} / ${i.unit}`),
          h('div', { class: 'tk-row', style: 'gap:2px;flex-wrap:nowrap' }, button('', { icon: 'pen', size: 'sm', variant: 'ghost', title: `Edit ${i.name}`, onClick: () => form(i) }), sureButton('', 'Delete?', async () => {
            await store.deleteItem(i.id);
            app.refresh();
            list();
          }, { icon: 'trash', title: `Delete ${i.name}` })),
        ),
      ),
      hits.length > shown ? button(`Show more (${hits.length - shown})`, { size: 'sm', onClick: () => ((shown += 200), list()) }) : null,
    );
  }

  const imp = button('Import CSV', {
    size: 'sm', icon: 'upload',
    onClick: async () => {
      const [f] = await pickFiles('.csv,text/csv');
      if (!f) return;
      try {
        review(await parseItemsCsv(await textOf(f), store.data.items), f.name);
      } catch (e: any) {
        setChildren(importBox, notice(e.message, 'error'));
      }
    },
  });
  const review = (r: ItemImport, file: string) => {
    const n = r.add.length + r.update.length;
    setChildren(
      importBox,
      panel(
        `Import ${file}`,
        checks([{ ok: n > 0, label: `${r.add.length} new, ${r.update.length} updated (same name or barcode)` }, ...r.bad.slice(0, 6).map((label) => ({ ok: false, label })), ...(r.bad.length > 6 ? [{ ok: false, label: `and ${r.bad.length - 6} more rows left out` }] : [])]),
        h('div', { class: 'tk-row' }, button(`Import ${n} item${n === 1 ? '' : 's'}`, { variant: 'primary', disabled: !n, onClick: async () => {
          if (!(await attempt(() => store.putItems([...r.add, ...r.update])))) return;
          setChildren(importBox);
          app.refresh();
          list();
          toast(`${n} items imported`);
        } }), button('Cancel', { variant: 'ghost', onClick: () => setChildren(importBox) })),
      ),
    );
  };
  const exp = button('Export CSV', { size: 'sm', icon: 'download', onClick: () => downloadText(itemsCsv(store.data.items), 'items.csv', 'text/csv;charset=utf-8') });
  const noCode = button('Give codes to items without one', { size: 'sm', variant: 'ghost', icon: 'barcode', onClick: async () => {
    const pool = store.data.items.map((i) => ({ ...i }));
    const changed = pool.filter((i) => !i.barcode);
    for (const i of changed) i.barcode = nextShopCode(pool);
    if (await attempt(() => store.putItems(changed))) list(), toast(`${changed.length} barcodes made`);
  } });
  form();
  list();
  if (scanned) requestAnimationFrame(() => formBox.querySelector('input')?.focus());
  return h(
    'div',
    { class: 'sk-view' },
    head('Items', 'Your price list. Saved items are one tap on the bill and can be printed as price tags.', count),
    h('div', { class: 'sk-split left' }, h('div', { class: 'sk-stick' }, formBox), h('div', { class: 'tk-col' }, importBox, panel({ title: 'Price list', actions: [imp, exp] }, find, noCode, listBox), h('div', { class: 'sk-next' }, button('Next: make a bill', { variant: 'primary', icon: 'arrow-right', onClick: () => app.go('bill') })))),
  );
};
