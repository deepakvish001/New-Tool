/** Product catalogue: photos with name and price become a PDF or pictures for WhatsApp. Everything is kept on this device. */
import {
  h, stack, panel, button, busy, checkbox, clamp, colorInput, createCanvas, canvasToBlob, debounce, dropzone, extName, field, formatBytes, icon, input, loadImage, notice, pickFiles, progressBar, readBytes, readText, row, segmented, select, setChildren, sleep, tabs, textarea, toast, copyText, downloadBlob, downloadZip, type Child,
} from '../../lib/ui';
import type { ToolMount } from '../types';
import { injectStyle } from '../utilities/_kit';
import { isoDay, newId, pageLang, raw, textInput, toolLink } from '../utilities/_family-store';
import { loadFonts } from '../documents/_docs-draw';
import { shrink } from '../documents/_docs-studio';
import { plain, rupees, waLink, waNumber } from './_kit-shop-core';
import { CatalogueStore, PER, blank, cleanProduct, cleanShop, freshShop, fromFile, fromRows, keyOf, mergeRows, parseMoney, smaller, type Product, type Shop } from './_family-catalogue';
import { CataloguePdf, orderLink, pagesOf, pageSize, toCanvas, type PageDef, type Photo } from './_family-catalogue-draw';

injectStyle(
  'family-catalogue',
  `
.ct-list{display:flex;flex-direction:column;gap:6px}
.ct-p{border-radius:16px;background:var(--card);overflow:hidden}
.ct-p>button{display:grid;grid-template-columns:58px minmax(0,1fr) auto;gap:2px 12px;align-items:center;width:100%;min-height:70px;padding:6px 12px 6px 6px;border:0;background:none;color:var(--text);font:inherit;text-align:left;cursor:pointer}
.ct-p .im{display:grid;place-items:center;grid-row:1/3;width:58px;height:58px;border-radius:12px;background:var(--surface-3);color:var(--text-3);overflow:hidden;font-size:22px}
.ct-p .im img{width:100%;height:100%;object-fit:cover}
.ct-p b{align-self:end;font-weight:600;line-height:1.25;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere}
.ct-p small{align-self:start;color:var(--text-2);font-size:.9rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ct-p .pr{grid-row:1/3;grid-column:3;text-align:right;font-weight:600;font-variant-numeric:tabular-nums}
.ct-p .pr s{display:block;font-weight:400;font-size:.88rem;color:var(--text-3)}
.ct-p.off>button{opacity:.55}
.ct-edit{padding:12px 14px 14px;display:flex;flex-direction:column;gap:12px;border-top:1px solid var(--border)}
.ct-big{display:flex;gap:12px;align-items:center;flex-wrap:wrap}
.ct-big img{width:112px;height:112px;object-fit:contain;border-radius:14px;background:#fff}
.ct-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.ct-colors{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.ct-colors button{width:44px;height:44px;border:3px solid var(--surface);border-radius:50%;cursor:pointer;box-shadow:0 0 0 1.5px var(--border)}
.ct-colors button[aria-pressed=true]{box-shadow:0 0 0 3px var(--accent)}
.ct-logo{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.ct-logo img{width:64px;height:64px;object-fit:contain;border-radius:12px;background:#fff}
.ct-prev{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px;max-height:calc(100vh - var(--header-h) - 60px);overflow:auto;padding:4px}
.ct-prev>div{border-radius:6px;background:#fff;box-shadow:0 1px 3px rgb(0 0 0/.18),0 6px 18px rgb(0 0 0/.12);overflow:hidden}
.ct-prev canvas{display:block;width:100%;height:auto}
@media(min-width:901px){.ct-look{grid-template-columns:minmax(0,1fr) minmax(0,1.1fr)}}
.ct-side{position:sticky;top:calc(var(--header-h) + 12px)}
.ct-prog{display:flex;gap:12px;align-items:center}
.ct-prog>div{flex:1}
.ct .tk-check{min-height:44px}
@media(max-width:900px){@media(min-width:901px){.ct-look{grid-template-columns:minmax(0,1fr) minmax(0,1.1fr)}}
.ct-side{position:static}.ct-prev{max-height:none;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}}
@media(max-width:560px){.ct-3{grid-template-columns:repeat(2,minmax(0,1fr))}.ct-3>:first-child:nth-last-child(3){grid-column:1/-1}}
`,
);
const COLORS = ['#8a1c4a', '#0f5f50', '#1d3f72', '#a3431a', '#5b2a86', '#22303a', '#c8871b'];
const MAX = 500;

/** Holds the last change for a moment while the page is being left. */
const REST = 'tn:tool:catalogue-rest';
const mount: ToolMount = async (root, ctx) => {
  const page = pageLang();
  const box = h('div', { class: 'fm ct' });
  root.append(stack(box));
  const store = await CatalogueStore.open();
  let shop: Shop = freshShop(page);
  let items: Product[] = [];
  const loadAll = async () => {
    try {
      const got = await store.load();
      shop = cleanShop(got.shop, page);
      items = (Array.isArray(got.items) ? got.items : []).map(cleanProduct).filter((p): p is Product => !!p);
      // The last change before the page was left, when the database had no time to finish.
      const rest = JSON.parse(localStorage.getItem(REST) ?? 'null');
      if (rest && Array.isArray(rest.items)) {
        shop = cleanShop(rest.shop, page);
        items = (rest.items as unknown[]).map(cleanProduct).filter((p): p is Product => !!p);
        await store.save(shop, items);
        localStorage.removeItem(REST);
      }
    } catch (e) {
      console.warn(e);
    }
  };
  await loadAll();
  // The same catalogue open in a second tab: take over what was saved there, so that an old list never replaces it.
  const bus = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('tn-catalogue');
  let dirty = false;
  if (bus)
    bus.onmessage = async () => {
      if (working || dirty) return;
      await loadAll();
      draw();
    };
  let view: 'items' | 'look' = 'items';
  let open = '';
  let find = '';
  let shown = 60;
  let stopped = false;
  let working = false;
  const warn = h('div');
  const prog = h('div');
  const urls = new Map<string, string>();

  const dropRest = () => {
    try {
      localStorage.removeItem(REST);
    } catch {
      /* no storage: nothing to remove */
    }
  };
  const saveNow = async () => {
    try {
      await store.save(shop, items);
      dirty = false;
      dropRest();
      bus?.postMessage(1);
      setChildren(warn, !store.saves && notice('This browser does not keep data here, for example in a private window. Finish the catalogue before you close the page.', 'warn'));
    } catch (e: any) {
      setChildren(warn, notice(e?.message ?? String(e), 'error'));
    }
  };
  const later = debounce(saveNow, 400);
  const save = () => ((dirty = true), later(), redraw());

  /** Small photo of a list row, made only when the row is on the screen. */
  const seen = new IntersectionObserver((list) => {
    for (const x of list) {
      if (!x.isIntersecting) continue;
      seen.unobserve(x.target);
      void showPic(x.target as HTMLElement);
    }
  }, { rootMargin: '300px' });
  async function url(id: string, kind: 'thumb' | 'full'): Promise<string> {
    const key = `${kind}:${id}`;
    if (!urls.has(key)) {
      const b = await store.pic(id, kind).catch(() => undefined);
      if (!b) return '';
      urls.set(key, URL.createObjectURL(b));
    }
    return urls.get(key)!;
  }
  async function showPic(el: HTMLElement) {
    const u = await url(el.dataset.pic!, (el.dataset.kind as 'full') ?? 'thumb');
    if (u) setChildren(el, h('img', { src: u, alt: '' }));
  }
  const lazyPic = (id: string, cls: string) => {
    const el = h('span', { class: cls, dataset: { pic: id } }, icon('image'));
    if (id) seen.observe(el);
    return el;
  };

  /** Long work with progress and a stop button. False when it was stopped. */
  async function long(n: number, label: string, fn: (i: number) => Promise<void>): Promise<boolean> {
    if (working) throw new Error('Something is still being worked on. Wait for it or stop it.');
    working = true;
    stopped = false;
    const bar = progressBar();
    const count = h('span', null, `0 of ${n}`);
    setChildren(prog, panel(null, h('div', { class: 'ct-prog' }, h('div', { class: 'tk-col', style: 'gap:6px' }, h('div', { class: 'tk-row between' }, h('span', null, label), count), bar), button('Stop', { size: 'sm', icon: 'x', onClick: () => (stopped = true) }))));
    try {
      for (let i = 0; i < n; i++) {
        if (stopped || ctx.signal.aborted) return false;
        await fn(i);
        bar.set((i + 1) / n);
        count.textContent = `${i + 1} of ${n}`;
        await sleep(0);
      }
      return true;
    } finally {
      working = false;
      setChildren(prog);
    }
  }

  // ----- adding ----------------------------------------------------------
  async function addPhotos(files: File[]) {
    if (items.length + files.length > MAX) return toast(`Up to ${MAX} products are possible.`, 'error', 4000);
    const bad: string[] = [];
    let added = 0;
    let matched = 0;
    try {
      await long(files.length, 'Making the photos smaller', async (i) => {
        const f = files[i];
        try {
          const pic = await smaller(f);
          const id = newId();
          await store.putPic(id, pic);
          const { name, price } = fromFile(f.name);
          // A table may be here already: "K101.jpg" belongs to the product with the code K101.
          const own = name && items.find((p) => !p.pic && (keyOf(p.code) === keyOf(name) || keyOf(p.name) === keyOf(name)));
          if (own) (own.pic = id), matched++;
          else items.push({ ...blank(), name, price, pic: id, cat: find ? '' : (items.at(-1)?.cat ?? '') }), added++;
        } catch (e: any) {
          if (/storage|saved/.test(e?.message ?? '')) throw e;
          bad.push(f.name);
        }
      });
    } catch (e: any) {
      toast(e?.message ?? String(e), 'error', 5000);
    }
    await saveNow();
    draw();
    if (bad.length) setChildren(warn, notice(h('span', null, h('span', null, 'These files could not be read as photos:'), ' ', raw(bad.slice(0, 6).join(', '))), 'warn'));
    if (added || matched) toast(matched ? `${added} products added, ${matched} photos matched` : `${added} products added`, 'info', 3500);
  }
  function takeRows(rows: string[][], out: HTMLElement) {
    const r = fromRows(rows);
    if (!r.rows.length) return setChildren(out, notice('No products were found. Each line needs a name, for example: Cotton kurti, 499', 'error'));
    const m = mergeRows(items, r.rows);
    if (m.list.length > MAX) return setChildren(out, notice(`Up to ${MAX} products are possible.`, 'error'));
    items = m.list;
    void saveNow();
    draw();
    toast(`${m.added} products added, ${m.changed} changed`, 'info', 3500);
    if (r.bad.length) setChildren(warn, notice(h('span', null, h('span', null, 'The price could not be read in these lines:'), ' ', raw(r.bad.slice(0, 15).join(', '))), 'warn'));
  }
  function tablePanel() {
    const out = h('div');
    const ta = textarea({ rows: 5, placeholder: page === 'hi' ? 'नाम\tदाम\tMRP\tकोड\tसाइज़\tश्रेणी\nकॉटन कुर्ती\t499\t999\tK101\tS, M, L\tकुर्ती' : 'Name\tPrice\tMRP\tCode\tSizes\tCategory\nCotton kurti\t499\t999\tK101\tS, M, L\tKurtis', attrs: { 'aria-label': 'Table with products' } });
    ta.style.whiteSpace = 'pre';
    const parse = async (t: string) => {
      const { default: Papa } = await import('papaparse');
      return Papa.parse<string[]>(t.replace(/^\ufeff/, ''), { skipEmptyLines: 'greedy', delimitersToGuess: ['\t', ',', ';', '|'] }).data;
    };
    const file = async () => {
      const [f] = await pickFiles('.csv,.txt,.xlsx,.xls');
      if (!f) return;
      try {
        if (/^xlsx?$/.test(extName(f.name))) {
          const X = await import('xlsx');
          const b = X.read(await readBytes(f), { type: 'array' });
          takeRows((X.utils.sheet_to_json(b.Sheets[b.SheetNames[0]], { header: 1, raw: false, defval: '' }) as unknown[][]).map((r) => r.map(String)), out);
        } else takeRows(await parse(await readText(f)), out);
      } catch {
        setChildren(out, notice('This file could not be read. Save it as CSV and try again.', 'error'));
      }
    };
    return h(
      'details',
      null,
      h('summary', null, 'Add from a table (Excel, Google Sheets)'),
      h('div', { class: 'tk-col', style: 'margin-top:8px' }, h('div', { class: 'tk-hint' }, 'Copy the rows and paste them here. The first line can have column names: Name, Price, MRP, Code, Sizes, Category, Description. Products with the same code or name are updated and keep their photo.'), ta, out, row(button('Add the rows', { icon: 'plus', onClick: async () => takeRows(await parse(ta.value), out) }), button('Choose a CSV or Excel file', { icon: 'table', onClick: file }))),
    );
  }
  async function sample() {
    const list: [string, string, number, number, string, string, string, string][] = page === 'hi'
      ? [['कॉटन कुर्ती, नीली', 'K101', 499, 999, 'S, M, L, XL', 'कुर्ती', '👗', '#dbe7fb'], ['प्रिंटेड कुर्ती', 'K102', 649, 1199, 'M, L, XL', 'कुर्ती', '👚', '#fbe0ea'], ['सिल्क साड़ी', 'S201', 1850, 2999, 'ब्लाउज़ के साथ', 'साड़ी', '🥻', '#fde9d2'], ['चमड़े की चप्पल', 'F301', 399, 0, '6 से 10', 'जूते-चप्पल', '👡', '#e6f3e4'], ['कपड़े का थैला', 'B401', 199, 349, '', 'बैग', '👜', '#efe4fa'], ['झुमके', 'J501', 149, 249, '', 'गहने', '💍', '#fff3c9']]
      : [['Cotton kurti, blue', 'K101', 499, 999, 'S, M, L, XL', 'Kurtis', '👗', '#dbe7fb'], ['Printed kurti', 'K102', 649, 1199, 'M, L, XL', 'Kurtis', '👚', '#fbe0ea'], ['Silk saree', 'S201', 1850, 2999, 'With blouse piece', 'Sarees', '🥻', '#fde9d2'], ['Leather sandals', 'F301', 399, 0, '6 to 10', 'Footwear', '👡', '#e6f3e4'], ['Cloth bag', 'B401', 199, 349, '', 'Bags', '👜', '#efe4fa'], ['Earrings', 'J501', 149, 249, '', 'Jewellery', '💍', '#fff3c9']];
    for (const [name, code, price, mrp, sizes, cat, e, bg] of list) {
      const c = createCanvas(700, 700);
      const g = c.getContext('2d')!;
      g.fillStyle = bg;
      g.fillRect(0, 0, 700, 700);
      g.font = '380px "Segoe UI Emoji", "Noto Color Emoji", "Apple Color Emoji", sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(e, 350, 370);
      const id = newId();
      await store.putPic(id, await smaller(await canvasToBlob(c, 'image/png')));
      items.push({ ...blank(), name, code, price: price * 100, mrp: mrp * 100, sizes, cat, pic: id });
    }
    if (!shop.name) Object.assign(shop, page === 'hi' ? { name: 'राधा कलेक्शन', title: 'नया स्टॉक', tag: 'थोक और खुदरा', address: 'मेन बाज़ार, जयपुर' } : { name: 'Radha Collection', title: 'New arrivals', tag: 'Wholesale and retail', address: 'Main Bazaar, Jaipur' });
    await saveNow();
    draw();
  }

  // ----- product list ----------------------------------------------------
  const cats = () => [...new Set(items.map((p) => p.cat.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'en-IN', { numeric: true }));
  function editor(p: Product, el: HTMLElement) {
    const big = lazyPic(p.pic, 'im');
    big.dataset.kind = 'full';
    const money = (v: number, set: (n: number) => void, label: string) => {
      const el2 = textInput(v ? plain(v) : '', (s) => {
        const a = s.trim() ? parseMoney(s) : 0;
        el2.toggleAttribute('aria-invalid', a === null);
        if (a !== null) set(a), save(), refresh();
      }, { mode: 'decimal', label });
      return el2;
    };
    const head = el.querySelector('button')!;
    const refresh = () => head.replaceChildren(...rowHead(p));
    const text = (k: 'name' | 'code' | 'sizes' | 'cat', max: number, placeholder?: string) => {
      const i = textInput(p[k], (s) => ((p[k] = s), save(), refresh()), { max, placeholder });
      if (k === 'cat') i.setAttribute('list', 'ct-cats');
      return i;
    };
    const desc = textarea({ rows: 2, value: p.desc, onInput: (s) => ((p.desc = s.slice(0, 600)), save()) });
    const i = () => items.indexOf(p);
    const move = (n: number) => () => {
      const at = i();
      const to = clamp(at + n, 0, items.length - 1);
      items.splice(at, 1);
      items.splice(to, 0, p);
      save();
      draw();
    };
    return h(
      'div',
      { class: 'ct-edit' },
      h('div', { class: 'ct-big' }, p.pic ? h('span', { dataset: { pic: p.pic, kind: 'full' }, class: 'ph' }) : null, button(p.pic ? 'Change photo' : 'Add photo', { icon: 'image', size: 'sm', onClick: async () => {
        const [f] = await pickFiles('image/*');
        if (!f) return;
        try {
          const id = newId();
          await store.putPic(id, await smaller(f));
          p.pic = id;
          save();
          draw();
        } catch (e: any) {
          toast(e?.message ?? 'This photo could not be read.', 'error', 4000);
        }
      } })),
      field('Name', text('name', 120)),
      h('div', { class: 'ct-3' }, field('Price (₹)', money(p.price, (n) => (p.price = n), 'Price')), field('MRP (₹)', money(p.mrp, (n) => (p.mrp = n), 'MRP')), field('Code', text('code', 40))),
      h('div', { class: 'fm-two' }, field('Sizes or colours', text('sizes', 120, page === 'hi' ? 'जैसे: S, M, L' : 'For example: S, M, L')), field('Category', text('cat', 60, page === 'hi' ? 'जैसे: कुर्ती' : 'For example: Kurtis'))),
      field('Description', desc),
      checkbox('Leave out for now (sold out)', { checked: !!p.hide, onChange: (v) => {
        if (v) p.hide = true;
        else delete p.hide;
        save();
        el.classList.toggle('off', v);
      } }),
      row(button('', { icon: 'arrow-up', title: 'Move up', onClick: move(-1) }), button('', { icon: 'arrow-down', title: 'Move down', onClick: move(1) }), button('Delete', { icon: 'trash', variant: 'danger', onClick: () => {
        items = items.filter((x) => x !== p);
        open = '';
        save();
        draw();
      } }), button('Done', { icon: 'check', variant: 'primary', onClick: () => ((open = ''), drawList()) })),
    );
  }
  const rowHead = (p: Product): Node[] => {
    const meta = [p.code, p.sizes, p.cat].filter(Boolean).join(', ');
    return [
      lazyPic(p.pic, 'im'),
      p.name ? h('b', { 'data-no-translate': '' }, p.name) : h('b', { class: 'tk-hint' }, 'Tap to add a name'),
      h('small', { 'data-no-translate': '' }, meta || '\u00a0'),
      h('span', { class: 'pr', 'data-no-translate': '' }, p.price || p.mrp ? rupees(p.price || p.mrp) : '', p.price && p.mrp > p.price ? h('s', null, rupees(p.mrp)) : null),
    ];
  };
  const list = h('div', { class: 'tk-col' });
  function drawList() {
    const q = keyOf(find);
    const hit = q ? items.filter((p) => keyOf(`${p.name} ${p.code} ${p.cat}`).includes(q)) : items;
    setChildren(
      list,
      hit.length === 0 && items.length > 0 && h('div', { class: 'tk-hint' }, 'Nothing found.'),
      h(
        'div',
        { class: 'ct-list' },
        hit.slice(0, shown).map((p) => {
          const el = h('div', { class: `ct-p${p.hide ? ' off' : ''}` }, h('button', { type: 'button', 'aria-expanded': String(open === p.id), onClick: () => ((open = open === p.id ? '' : p.id), drawList()) }, rowHead(p)));
          if (open === p.id) {
            el.append(editor(p, el));
            const ph = el.querySelector<HTMLElement>('.ph');
            if (ph) void showPic(ph);
          }
          return el;
        }),
      ),
      hit.length > shown && button('Show more', { icon: 'chevron-down', onClick: () => ((shown += 100), drawList()) }),
    );
  }
  function itemsView(): Child[] {
    const noPrice = items.filter((p) => !p.price && !p.mrp && !p.hide).length;
    const noName = items.filter((p) => !p.name.trim() && !p.hide).length;
    return [
      panel(
        items.length ? 'Add products' : 'Start with your photos',
        dropzone({ accept: 'image/*', multiple: true, ctx, compact: items.length > 0, label: 'Choose product photos', hint: 'Many at once. The name is taken from the file name. Photos stay on your device.', onFiles: (f) => void addPhotos(f) }),
        tablePanel(),
        row(button('Add one without a photo', { icon: 'plus', size: 'sm', onClick: () => {
          const p = { ...blank(), cat: items.at(-1)?.cat ?? '' };
          items.push(p);
          open = p.id;
          find = '';
          shown = Math.max(shown, items.length);
          save();
          draw();
          box.querySelector('.ct-edit')?.scrollIntoView({ block: 'center' });
        } }), !items.length && button('Try with samples', { icon: 'sparkles', size: 'sm', onClick: () => void sample() })),
      ),
      items.length > 0 &&
        panel(
          { title: ' ', class: 'ct-items', actions: [button('Next: design', { size: 'sm', icon: 'arrow-right', variant: 'primary', onClick: () => ((view = 'look'), draw(), box.scrollIntoView({ block: 'start' })) })] },
          h(
            'div',
            { class: 'tk-col' },
            (noPrice > 0 || noName > 0) && h('div', { class: 'tk-hint' }, h('span', null, `Without a name: ${noName}, without a price: ${noPrice}`)),
            h(
              'div',
              { class: 'fm-two' },
              input({ value: find, placeholder: 'Search', type: 'search', onInput: (v) => ((find = v), (shown = 60), drawList()), attrs: { 'aria-label': 'Search' } }),
              select([{ value: '', label: 'Sort the list' }, { value: 'name', label: 'By name' }, { value: 'code', label: 'By code' }, { value: 'price', label: 'By price, low first' }, { value: 'cat', label: 'By category' }], { onChange: (v) => {
                if (!v) return;
                const by = (a: string, b: string) => a.localeCompare(b, 'en-IN', { numeric: true });
                items.sort((a, b) => (v === 'price' ? (a.price || a.mrp) - (b.price || b.mrp) : by(a[v as 'name'], b[v as 'name'])));
                save();
                draw();
              }, attrs: { 'aria-label': 'Sort' } }),
            ),
            list,
          ),
        ),
      panel('Backup', backup()),
    ];
  }

  // ----- design, preview and files ---------------------------------------
  const prev = h('div', { class: 'ct-prev' });
  const info = h('div', { class: 'tk-hint' });
  let logo: Photo | undefined;
  let logoSrc = '';
  const getLogo = async () => {
    if (shop.logo === logoSrc) return;
    logoSrc = shop.logo;
    logo = logoSrc ? await loadImage(logoSrc).catch(() => undefined) : undefined;
  };
  /** Load the photos of one page, use them, and let them go again. */
  async function withPhotos<T>(d: PageDef, fn: (get: (id: string) => Photo | undefined) => T): Promise<T> {
    const map = new Map<string, Photo>();
    if (d.kind === 'items')
      for (const p of d.items) {
        const b = p.pic && (await store.pic(p.pic, 'full').catch(() => undefined));
        if (!b) continue;
        const im = await (typeof createImageBitmap === 'function' ? createImageBitmap(b) : loadImage(b)).catch(() => undefined);
        if (im) map.set(p.pic, im);
      }
    try {
      return fn((id) => map.get(id));
    } finally {
      for (const im of map.values()) 'close' in im && im.close();
    }
  }
  let turn = 0;
  let watch: IntersectionObserver | null = null;
  async function drawPreview() {
    if (view !== 'look') return;
    const my = ++turn;
    await loadFonts();
    await getLogo();
    if (my !== turn || ctx.signal.aborted) return;
    const defs = pagesOf(shop, items);
    const [w, hh] = pageSize(shop);
    const n = items.filter((p) => !p.hide).length;
    setChildren(info, h('span', null, `${n} products on ${defs.length} pages`));
    watch?.disconnect();
    const waiting = new Set<Element>();
    let running = false;
    const run = async () => {
      if (running) return;
      running = true;
      while (waiting.size && my === turn) {
        const [el] = waiting;
        waiting.delete(el);
        const d = defs[Number((el as HTMLElement).dataset.i)];
        const c = await withPhotos(d, (get) => toCanvas(d, shop, get, logo, 560));
        if (my === turn) el.replaceChildren(c);
      }
      running = false;
    };
    // Pages off the screen are emptied again, so that a catalogue of 200 products does not fill the memory of a phone.
    watch = new IntersectionObserver((l) => {
      for (const x of l)
        if (x.isIntersecting) x.target.firstChild || waiting.add(x.target);
        else waiting.delete(x.target), x.target.replaceChildren();
      void run();
    }, { rootMargin: '400px' });
    const old = [...prev.children];
    const top = prev.scrollTop;
    setChildren(prev, defs.map((_, i) => {
      const el = h('div', { dataset: { i }, style: `aspect-ratio:${w}/${hh}`, role: 'img', 'aria-label': page === 'hi' ? `पेज ${i + 1}` : `Page ${i + 1}` });
      const was = old[i]?.firstChild;
      // The old picture stays until the new one is ready, so nothing flickers.
      if (was && i < 8) el.append(was), waiting.add(el);
      return el;
    }));
    prev.scrollTop = top;
    for (const el of prev.children) watch.observe(el);
    void run();
  }
  const redraw = debounce(() => void drawPreview().catch((e) => console.warn(e)), 250);
  const fileName = () => ([shop.name, shop.title].filter(Boolean).join(' ') || 'catalogue').replace(/[\\/:*?"<>|\u0000-\u001f\s]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
  function ready(): PageDef[] | null {
    const defs = pagesOf(shop, items);
    if (!defs.some((d) => d.kind === 'items')) return toast('Add at least one product first', 'error'), null;
    return defs;
  }
  async function makePdf(): Promise<Blob | null> {
    const defs = ready();
    if (!defs) return null;
    await loadFonts();
    await getLogo();
    const pdf = new CataloguePdf(structuredClone(shop));
    const ok = await long(defs.length, 'Making the PDF', (i) => withPhotos(defs[i], (get) => pdf.add(defs[i], get, logo)));
    return ok ? pdf.blob() : null;
  }
  async function makePictures(): Promise<File[] | null> {
    const defs = ready();
    if (!defs) return null;
    await loadFonts();
    await getLogo();
    const out: File[] = [];
    const now = structuredClone(shop);
    const ok = await long(defs.length, 'Making the pictures', async (i) => {
      const c = await withPhotos(defs[i], (get) => toCanvas(defs[i], now, get, logo, now.page === 'a4' ? 1240 : 1080));
      out.push(new File([await canvasToBlob(c, 'image/jpeg', 0.86)], `${fileName()}-${String(i + 1).padStart(2, '0')}.jpg`, { type: 'image/jpeg' }));
      c.width = c.height = 0;
    });
    return ok ? out : null;
  }
  const act = (label: string, ic: string, fn: () => Promise<unknown>, variant?: 'primary') => {
    const b: HTMLButtonElement = button(label, { icon: ic, variant, onClick: () => busy(b, fn).catch((e) => e?.name === 'AbortError' || toast(e?.message ?? String(e), 'error', 4500)) });
    return b;
  };
  const size = h('div');
  function lookView(): Child[] {
    const text = (k: 'name' | 'title' | 'tag' | 'phone' | 'address' | 'note', max: number, placeholder?: string, mode?: string) => textInput(shop[k], (s) => ((shop[k] = s), save()), { max, placeholder, mode });
    const set = <K extends keyof Shop>(k: K) => (v: any) => ((shop[k] = v), save());
    const check = (label: string, k: 'cover' | 'prices' | 'mrp' | 'codes' | 'byCat' | 'order') => checkbox(label, { checked: shop[k], onChange: set(k) });
    const chips = h('div', { class: 'ct-colors' });
    const pick = colorInput({ value: shop.color, onInput: (c) => ((shop.color = c), mark(), save()) });
    const mark = () => [...chips.children].forEach((b, i) => b.setAttribute('aria-pressed', String(COLORS[i] === shop.color)));
    setChildren(chips, COLORS.map((c, i) => h('button', { type: 'button', style: `background:${c}`, 'aria-label': page === 'hi' ? `रंग ${i + 1}` : `Colour ${i + 1}`, onClick: () => ((shop.color = pick.value = c), mark(), save()) })));
    mark();
    const logoBox = h('div', { class: 'ct-logo' });
    const drawLogo = () =>
      setChildren(logoBox, shop.logo ? h('img', { src: shop.logo, alt: '' }) : null, button(shop.logo ? 'Change' : 'Choose logo', { icon: 'image', size: 'sm', onClick: async () => {
        const [f] = await pickFiles('image/*');
        if (!f) return;
        try {
          shop.logo = await shrink(f);
          save();
          drawLogo();
        } catch (e: any) {
          toast(e?.message ?? 'This photo could not be read.', 'error', 4000);
        }
      } }), shop.logo ? button('Remove', { size: 'sm', variant: 'ghost', onClick: () => ((shop.logo = ''), save(), drawLogo()) }) : null);
    drawLogo();
    const link = h('div');
    const drawLink = () =>
      setChildren(link, waNumber(shop.phone)
        ? row(button('Test the WhatsApp order link', { icon: 'external-link', size: 'sm', variant: 'ghost', onClick: () => window.open(orderLink(shop, items.find((p) => !p.hide)), '_blank', 'noopener') }))
        : h('div', { class: 'tk-hint' }, 'With a mobile number the PDF gets a WhatsApp order button for each product and a QR code on the cover.'));
    drawLink();
    const phone = text('phone', 20, '98765 43210', 'tel');
    phone.addEventListener('input', drawLink);
    const canShare = typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File(['x'], 'x.jpg', { type: 'image/jpeg' })] });
    setChildren(size);
    queueMicrotask(redraw);
    return [
      h(
        'div',
        { class: 'fm-main ct-look' },
        h(
          'div',
          { class: 'tk-col' },
          panel('Your shop', h('div', { class: 'tk-col' }, field('Name of the shop', text('name', 80)), h('div', { class: 'fm-two' }, field('Title of the catalogue', text('title', 80, page === 'hi' ? 'जैसे: दिवाली कलेक्शन' : 'For example: Diwali collection')), field('WhatsApp number', phone)), field('Short line on the cover (optional)', text('tag', 160, page === 'hi' ? 'जैसे: थोक और खुदरा' : 'For example: wholesale and retail')), field('Address (optional)', text('address', 200)), field('Line at the foot of every page (optional)', text('note', 200, page === 'hi' ? 'जैसे: दाम GST समेत' : 'For example: prices include GST')), field('Logo (optional)', logoBox), link)),
          panel(
            'Design',
            h(
              'div',
              { class: 'tk-col' },
              field('Products on a page', segmented(PER.map((v) => ({ value: v, label: v === 'list' ? 'List' : v })), { value: shop.per, onChange: set('per') })),
              field('Page', segmented([{ value: 'a4', label: 'A4 (print, PDF)' }, { value: 'square', label: 'Square' }, { value: 'phone', label: 'Phone, tall' }], { value: shop.page, onChange: set('page') })),
              field('Photos', segmented([{ value: 'cover', label: 'Fill the box' }, { value: 'contain', label: 'Show the whole photo' }], { value: shop.fit, onChange: set('fit') })),
              field('Colour', h('div', { class: 'tk-col', style: 'gap:8px' }, chips, pick)),
              field('Language of the catalogue', segmented([{ value: 'en', label: 'English' }, { value: 'hi', label: 'Hindi' }], { value: shop.lang, onChange: set('lang') })),
              h('div', null, check('Cover page', 'cover'), h('br'), check('Show prices', 'prices'), h('br'), check('Show MRP and discount', 'mrp'), h('br'), check('Show codes', 'codes'), h('br'), check('Each category on its own pages', 'byCat'), h('br'), check('WhatsApp order button in the PDF', 'order')),
            ),
          ),
        ),
        h(
          'div',
          { class: 'tk-col ct-side' },
          panel(
            'Your catalogue',
            h(
              'div',
              { class: 'tk-col' },
              row(
                act('Download PDF', 'download', async () => {
                  const b = await makePdf();
                  if (!b) return;
                  downloadBlob(b, `${fileName()}.pdf`);
                  setChildren(size, h('div', { class: 'tk-hint' }, h('span', null, 'Size of the PDF:'), ' ', raw(formatBytes(b.size))));
                }, 'primary'),
                act('Pictures for WhatsApp', 'image', async () => {
                  const l = await makePictures();
                  if (!l) return;
                  if (l.length === 1) downloadBlob(l[0], l[0].name);
                  else await downloadZip(l.map((f) => ({ name: f.name, data: f })), `${fileName()}.zip`);
                }),
                canShare && act('Share PDF', 'share-2', async () => {
                  const b = await makePdf();
                  if (b) await sharing([new File([b], `${fileName()}.pdf`, { type: 'application/pdf' })]);
                }),
                button('Copy price list as text', { icon: 'copy', onClick: async () => (await copyText(asText()), toast('Copied')) }),
              ),
              size,
              info,
              prev,
              h('div', { class: 'tk-hint' }, 'Hindi letters and the rupee sign are placed in the PDF as small pictures. They look right everywhere but cannot be searched or copied there.'),
              h('div', null, h('span', null, 'Selling over the counter too?'), ' ', toolLink('shop-kit', 'Make bills with the shop kit'), '.'),
            ),
          ),
        ),
      ),
    ];
  }
  /** The picture took a while to make, so some phones ask for one more tap before they share. */
  async function sharing(files: File[]) {
    try {
      await navigator.share({ files });
    } catch (e: any) {
      if (e?.name === 'AbortError') return;
      setChildren(size, row(button('Tap to share', { icon: 'share-2', variant: 'primary', onClick: () => navigator.share({ files }).catch((x) => x?.name === 'AbortError' || toast('Sharing did not work here. Use Download PDF.', 'error', 4000)) })));
    }
  }
  function asText(): string {
    const l = items.filter((p) => !p.hide);
    const out = [`*${[shop.name, shop.title].filter(Boolean).join(', ') || (shop.lang === 'hi' ? 'दाम सूची' : 'Price list')}*`];
    let cat = '\u0000';
    for (const p of shop.byCat ? [...l].sort((a, b) => a.cat.localeCompare(b.cat, 'en-IN', { numeric: true })) : l) {
      if (shop.byCat && p.cat !== cat) (cat = p.cat), out.push('', ...(cat ? [`*${cat}*`] : []));
      out.push([p.name, shop.codes && p.code ? `(${p.code})` : '', p.sizes ? `[${p.sizes}]` : '', shop.prices && (p.price || p.mrp) ? `${rupees(p.price || p.mrp)}` : ''].filter(Boolean).join(' '));
    }
    if (waNumber(shop.phone)) out.push('', waLink(shop.phone, ''));
    return out.join('\n');
  }

  // ----- backup ----------------------------------------------------------
  function backup() {
    const out = h('div');
    const read = async () => {
      const [f] = await pickFiles('.zip,application/zip');
      if (!f) return;
      try {
        const { default: JSZip } = await import('jszip');
        const zip = await JSZip.loadAsync(f).catch(() => {
          throw new Error('This file could not be read.');
        });
        const j = JSON.parse((await zip.file('catalogue.json')?.async('string')) ?? 'null');
        if (j?.app !== 'tuloza-catalogue' || !Array.isArray(j.items)) throw new Error('This file is not a backup of this tool.');
        const next = (j.items as unknown[]).map(cleanProduct).filter((p): p is Product => !!p).slice(0, MAX);
        if (items.length && !confirm('Opening the backup removes the products that are here now. Go on?')) return;
        const pics = next.filter((p) => p.pic);
        const done = await long(Math.max(1, pics.length), 'Opening the photos', async (i) => {
          const p = pics[i];
          if (!p) return;
          const b = await zip.file(`photos/${p.pic}.jpg`)?.async('blob');
          const id = newId();
          if (b) await store.putPic(id, await smaller(new Blob([b], { type: 'image/jpeg' })));
          p.pic = b ? id : '';
        });
        if (!done) return;
        items = next;
        shop = cleanShop(j.shop, page);
        await saveNow();
        await store.sweep(items);
        draw();
        toast('Backup opened');
      } catch (e: any) {
        setChildren(out, notice(e instanceof SyntaxError ? 'This file could not be read.' : (e?.message ?? String(e)), 'error'));
      }
    };
    return h(
      'div',
      { class: 'tk-col' },
      h('div', { class: 'tk-hint' }, 'Products and photos are kept only in this browser, also when you close the page. Save a backup file to be safe or to move to another phone.'),
      row(
        act('Save backup file', 'download', async () => {
          if (!items.length) return toast('There is nothing to save yet');
          const files: { name: string; data: Blob | string }[] = [{ name: 'catalogue.json', data: JSON.stringify({ app: 'tuloza-catalogue', version: 1, savedAt: new Date().toISOString(), shop, items }) }];
          const pics = items.filter((p) => p.pic);
          const ok = await long(Math.max(1, pics.length), 'Packing the photos', async (i) => {
            const b = pics[i] && (await store.pic(pics[i].pic, 'full'));
            if (b) files.push({ name: `photos/${pics[i].pic}.jpg`, data: b });
          });
          if (ok) await downloadZip(files, `catalogue-backup-${isoDay()}.zip`);
        }),
        button('Open backup file', { icon: 'folder-open', onClick: () => void read() }),
        items.length > 0 && button('Delete everything', { icon: 'trash', variant: 'ghost', onClick: async () => {
          if (!confirm('Delete all products and photos from this device?')) return;
          items = [];
          open = '';
          await saveNow();
          await store.sweep(items).catch(() => undefined);
          draw();
        } }),
      ),
      out,
    );
  }

  // ----- page ------------------------------------------------------------
  const dl = h('datalist', { id: 'ct-cats' });
  function draw() {
    if (view === 'look' && !items.length) view = 'items';
    const bar = items.length > 0 && tabs([{ id: 'items', label: 'Products' }, { id: 'look', label: 'Design and download' }], { value: view, onChange: (v) => ((view = v as typeof view), draw()) });
    setChildren(dl, cats().map((c) => h('option', { value: c })));
    setChildren(box, warn, bar, prog, dl, ...(view === 'items' ? itemsView() : lookView()));
    if (view === 'items') {
      drawList();
      const t = box.querySelector('.ct-items .tk-panel-title > span');
      if (t) t.replaceChildren(h('span', null, items.length === 1 ? '1 product' : `${items.length} products`));
    }
  }
  if (!store.saves) await saveNow();
  draw();
  // Photos of deleted products are cleared at the start, never while something is being added.
  void store.sweep(items).catch(() => undefined);
  // A change made just before the page is left must not wait for the timer.
  const flush = (leaving = false) => {
    if (!(leaving || document.hidden) || !(dirty || working)) return;
    try {
      if (store.saves) localStorage.setItem(REST, JSON.stringify({ shop, items }));
    } catch {
      /* full: the database alone has to do */
    }
    void saveNow();
  };
  const onHide = () => flush();
  document.addEventListener('visibilitychange', onHide);
  const end = () => {
    // On leaving, this runs before the page counts as hidden.
    flush(true);
    document.removeEventListener('visibilitychange', onHide);
    bus?.close();
    seen.disconnect();
    watch?.disconnect();
    turn++;
    for (const u of urls.values()) URL.revokeObjectURL(u);
    urls.clear();
  };
  ctx.signal.addEventListener('abort', end);
  return end;
};
export default mount;
