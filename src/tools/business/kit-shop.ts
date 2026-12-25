/** Shop Kit: billing, udhaar khata, price list, tags, UPI card and day report for a small shop. All data stays on the device. */
import type { ToolMount } from '../types';
import { h, icon, setChildren, persisted, button, notice, toast } from '../../lib/ui';
import { ShopStore } from './_kit-shop-store';
import { balances, rupees, type ShopData } from './_kit-shop-core';
import { attempt, sureButton, type App, type StepId, type View } from './_kit-shop-ui';
import { shopChecks, shopView, itemsView } from './_kit-shop-setup';
import { billView, clearDraft, draftCount } from './_kit-shop-bill';
import { khataView } from './_kit-shop-khata';
import { filesView, printView, todayView } from './_kit-shop-more';
import { isoDate } from '../utilities/_kit';

type State = { state: 'todo' | 'done' | 'warn'; text: string };
const STEPS: { id: StepId; label: string; view: View; status: (d: ShopData, s: ShopStore) => State }[] = [
  {
    id: 'shop', label: 'Shop', view: shopView,
    status: (d) => {
      const c = shopChecks(d.profile);
      return !c[0].ok ? { state: 'todo', text: 'Start here' } : c.every((x) => x.ok) ? { state: 'done', text: 'Ready' } : { state: 'warn', text: c[1].ok ? 'Add UPI ID' : 'Check GSTIN' };
    },
  },
  { id: 'items', label: 'Items', view: itemsView, status: (d) => (d.items.length ? { state: 'done', text: `${d.items.length} saved` } : { state: 'todo', text: 'Price list' }) },
  {
    id: 'bill', label: 'Bill', view: billView,
    status: (d) => {
      const n = draftCount();
      return n ? { state: 'warn', text: `${n} in draft` } : d.bills.length ? { state: 'done', text: 'New bill' } : { state: 'todo', text: 'New bill' };
    },
  },
  {
    id: 'khata', label: 'Udhaar', view: khataView,
    status: (d) => {
      const due = [...balances(d.entries).values()].filter((v) => v > 0).reduce((a, b) => a + b, 0);
      return d.customers.length ? { state: 'done', text: due ? `${rupees(due)} to get` : 'All settled' } : { state: 'todo', text: 'Khata' };
    },
  },
  { id: 'print', label: 'Print', view: printView, status: (d) => ({ state: d.items.length || d.profile.upi ? 'done' : 'todo', text: 'Tags, UPI card' }) },
  {
    id: 'today', label: 'Today', view: todayView,
    status: (d) => {
      const t = isoDate(new Date());
      const list = d.bills.filter((b) => b.date === t && !b.cancelled);
      return list.length ? { state: 'done', text: rupees(list.reduce((a, b) => a + b.total, 0)) } : { state: 'todo', text: 'No bills yet' };
    },
  },
  {
    id: 'files', label: 'Files', view: filesView,
    status: (d, s) => {
      if (!d.bills.length && !d.entries.length) return { state: 'todo', text: 'Backup' };
      const old = !s.lastBackup || Date.now() - Date.parse(s.lastBackup) > 7 * 864e5;
      return old && !d.sample ? { state: 'warn', text: 'Backup due' } : { state: 'done', text: d.sample ? 'Backup' : 'Backed up' };
    },
  },
];

const mount: ToolMount = async (root, ctx) => {
  const store = await ShopStore.load();
  const saved = persisted<StepId>('shop-kit-step', 'shop');
  const known = (s: unknown): s is StepId => STEPS.some((x) => x.id === s);
  // The browser's own back and forward buttons move between steps and opened bills.
  type Place = { sk?: StepId; arg?: string } | null;
  const place = history.state as Place;
  let step: StepId = known(place?.sk) ? place.sk : known(saved.get()) ? saved.get() : 'shop';
  let arg: string | undefined = known(place?.sk) ? place.arg : undefined;
  const remember = (how: 'pushState' | 'replaceState') => history[how]({ ...(history.state ?? {}), sk: step, arg }, '');
  remember('replaceState');
  const nav = h('ol', { class: 'sk-steps' });
  const top = h('div', { class: 'tk-col' });
  const view = h('div');
  const steps = STEPS.map((s) => {
    const n = h('span', { class: 'n' });
    const t = h('span', { class: 's' });
    const b = h('button', { type: 'button', dataset: { step: s.id }, onClick: () => app.go(s.id) }, n, h('span', { class: 't' }, s.label), t);
    nav.append(h('li', null, b));
    return { b, n, t };
  });

  const app: App = {
    store,
    signal: ctx.signal,
    go(next, a) {
      const moved = next !== step || a !== arg;
      step = next;
      arg = a;
      saved.set(next);
      if (moved) remember('pushState');
      render();
      const y = root.getBoundingClientRect().top;
      if (y < 60) root.scrollIntoView({ block: 'start' });
    },
    opened(a) {
      arg = a;
      remember('replaceState');
    },
    refresh() {
      // Changed in place: replacing a button between press and release would lose the tap.
      STEPS.forEach((s, i) => {
        const st = s.status(store.data, store);
        const { b, n, t } = steps[i];
        const here = s.id === step;
        b.dataset.state = st.state;
        b.title = `${s.label}: ${st.text}`;
        if (here) b.setAttribute('aria-current', 'step');
        else b.removeAttribute('aria-current');
        const mark = st.state === 'done' && !here ? 'tick' : String(i + 1);
        if (n.dataset.mark !== mark) {
          n.dataset.mark = mark;
          setChildren(n, mark === 'tick' ? icon('check') : mark);
        }
        t.textContent = st.text;
      });
      const key = `${store.saves}|${store.data.sample}`;
      if (top.dataset.key === key) return;
      top.dataset.key = key;
      setChildren(
        top,
        store.saves ? null : notice('This browser is not letting the page save data (private window or blocked storage). You can use everything, but it is lost when you close the page.', 'warn'),
        store.data.sample
          ? h(
              'div',
              { class: 'sk-demo' },
              icon('sparkles'),
              h('span', null, h('b', null, 'Sample shop. '), 'Clear it before real billing.'),
              sureButton('Start my own shop', 'Yes, clear the sample', async () => {
                await store.erase();
                clearDraft();
                toast('Sample cleared');
                app.go('shop');
              }, { size: 'sm', solid: true }),
            )
          : null,
      );
      top.hidden = !top.childElementCount;
    },
  };
  function render() {
    app.refresh();
    try {
      setChildren(view, STEPS.find((s) => s.id === step)!.view(app, arg));
    } catch (e: any) {
      console.error(e);
      setChildren(view, notice(['This step could not be opened. ', button('Try again', { size: 'sm', onClick: render })], 'error'));
    }
  }
  // Another tab may have saved a bill: read again when this one is used.
  const wake = async () => {
    if (!store.stale || document.hidden) return;
    if (await attempt(() => store.reload())) render();
  };
  const back = (e: PopStateEvent) => {
    const to = e.state as Place;
    if (!known(to?.sk)) return;
    step = to.sk;
    arg = to.arg;
    saved.set(step);
    render();
  };
  const on = () => {
    addEventListener('focus', wake);
    addEventListener('popstate', back);
    document.addEventListener('visibilitychange', wake);
  };
  on();
  // The browser can bring this page back exactly as it was left, hours later: listen again and read what changed.
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    on();
    store.listen();
    store.stale = true;
    void wake();
  });
  root.append(h('div', { class: 'tk sk' }, h('nav', { 'aria-label': 'Shop kit steps' }, nav), top, view));
  render();
  return () => {
    removeEventListener('focus', wake);
    removeEventListener('popstate', back);
    document.removeEventListener('visibilitychange', wake);
    store.close();
  };
};
export default mount;
