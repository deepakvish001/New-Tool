import { loadIndex, type IndexTool } from './search';

const norm = (s: string) => s.toLowerCase().normalize('NFC');

/** Filter links to tools inside [data-group] sections as the user types in [data-filter]. */
export function wireFilter(selector: string) {
  const input = document.querySelector<HTMLInputElement>('[data-filter]')!;
  const empty = document.querySelector<HTMLElement>('[data-empty]')!;
  const status = document.querySelector<HTMLElement>('[data-found]');
  const away = [...document.querySelectorAll<HTMLElement>('[data-hide]')];
  const lang = document.documentElement.lang === 'hi' ? 'hi' : 'en';
  interface Item { node: HTMLElement; slug: string; text: string; link: HTMLAnchorElement }
  /** The number of tools stands in the heading and in the row of sections. */
  interface Group { el: HTMLElement; jump: HTMLElement | null; counts: Element[]; total: string; items: Item[] }
  const bar = input.closest<HTMLElement>('.all-bar');
  const list = document.querySelector<HTMLElement>('[data-list]');
  let groups: Group[] | null = null;
  let words: Record<string, string> = {};
  const read = () =>
    (groups ??= [...document.querySelectorAll<HTMLElement>('[data-group]')].map((el) => {
      const jump = document.querySelector<HTMLElement>(`[data-jump] a[href="#${el.id}"]`);
      const counts = [el.querySelector('h2 > small, .index-head > span'), jump?.querySelector('small')].filter((x) => !!x);
      const items = [...el.querySelectorAll<HTMLElement>(selector)].map((node) => {
        const link = node.matches('a') ? (node as HTMLAnchorElement) : node.querySelector('a')!;
        return { node, link, slug: /tools\/([^/]+)/.exec(link.pathname)![1], text: norm((node.querySelector('.caption') ?? node).textContent!) };
      });
      return { el, jump, counts, total: counts[0]?.textContent ?? '', items };
    }));
  // What stands on the page is searched at once; the words people use for a tool arrive with the index.
  const learn = () =>
    loadIndex(lang)
      .then((x) => {
        if (Object.keys(words).length) return;
        words = Object.fromEntries(x.tools.map((t: IndexTool) => [t.slug, norm(`${t.name} ${t.desc} ${t.kw}`)]));
        if (input.value.trim()) apply();
      })
      .catch(() => {});

  const marks = 'highlights' in CSS ? new Highlight() : null;
  if (marks) CSS.highlights.set('found', marks);
  function mark(q: string[]) {
    marks?.clear();
    if (!marks || !q.length || q.join('').length < 2) return;
    let left = 400;
    for (const g of groups!)
      for (const it of g.items) {
        if (it.node.hidden || left < 0) continue;
        const walk = document.createTreeWalker(it.node.querySelector('.caption') ?? it.node, NodeFilter.SHOW_TEXT);
        for (let n = walk.nextNode(); n; n = walk.nextNode())
          for (const w of q) {
            const at = norm(n.nodeValue!).indexOf(w);
            if (at < 0 || w.length < 2) continue;
            const r = new Range();
            r.setStart(n, at);
            r.setEnd(n, Math.min(at + w.length, n.nodeValue!.length));
            marks.add(r);
            left--;
          }
      }
  }

  function apply() {
    const q = norm(input.value).trim().split(/\s+/).filter(Boolean);
    let total = 0;
    for (const g of read()) {
      let shown = 0;
      for (const it of g.items) {
        const ok = q.every((w) => it.text.includes(w) || words[it.slug]?.includes(w));
        if (it.node.hidden === ok) it.node.hidden = !ok;
        if (ok) shown++;
      }
      g.el.hidden = !shown;
      if (g.jump) g.jump.hidden = !shown;
      g.counts.forEach((x) => (x.textContent = q.length ? String(shown) : g.total));
      total += shown;
    }
    document.documentElement.toggleAttribute('data-filtering', q.length > 0);
    empty.hidden = total > 0;
    away.forEach((x) => (x.hidden = q.length > 0));
    // With a field that stays at the top, a shorter list starts right under it.
    if (list && bar && Math.abs(bar.getBoundingClientRect().top - (parseFloat(getComputedStyle(bar).top) || 0)) <= 1) scrollTo({ top: list.getBoundingClientRect().top + scrollY - bar.offsetHeight - (parseFloat(getComputedStyle(bar).top) || 0) - 4, behavior: 'instant' });
    if (status) status.textContent = q.length ? `${status.dataset.words}: ${total}` : '';
    mark(q);
  }
  const q = new URLSearchParams(location.search).get('q');
  if (q) input.value = q;
  input.addEventListener('focus', learn, { once: true });
  input.addEventListener('input', apply);
  input.addEventListener('keydown', (e) => {
    const shown = () => read().flatMap((g) => (g.el.hidden ? [] : g.items.filter((x) => !x.node.hidden)));
    if (e.key === 'Escape' && input.value) {
      e.preventDefault();
      input.value = '';
      apply();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      shown()[0]?.link.focus();
    } else if (e.key === 'Enter' && input.value.trim()) shown()[0]?.link.click();
  });
  // A browser may put back what was typed before the page was left.
  if (input.value) {
    apply();
    learn();
  }
  return {
    /** The lists have been rearranged. */
    again() {
      groups = null;
      apply();
    },
  };
}

/** The row of sections [data-jump]: the one being read is lit and kept in view. Returns a function that ends it. */
export function wireJump(): () => void {
  const nav = document.querySelector<HTMLElement>('[data-jump]');
  if (!nav) return () => {};
  const row = nav.firstElementChild as HTMLElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const links = new Map([...nav.querySelectorAll<HTMLAnchorElement>('a')].map((a) => [a.hash.slice(1), a]));
  let on = nav.querySelector<HTMLElement>('.on');
  const io = new IntersectionObserver(
    (list) =>
      list.forEach((x) => {
        const a = x.isIntersecting && links.get(x.target.id);
        if (!a || a === on) return;
        on?.classList.remove('on');
        on?.removeAttribute('aria-current');
        a.classList.add('on');
        a.setAttribute('aria-current', 'true');
        on = a;
        row.scrollTo({ left: a.offsetLeft - row.offsetLeft - 60, behavior: calm ? 'auto' : 'smooth' });
      }),
    { rootMargin: '-22% 0px -70% 0px' },
  );
  document.querySelectorAll('[data-group][id]').forEach((s) => io.observe(s));
  // Lists far away have an estimated height until they are drawn, so a jump is put right for a moment after it has arrived.
  const own = new AbortController();
  let moved = false;
  for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(type, () => (moved = true), { passive: true, signal: own.signal });
  const land = () => {
    const to = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!to?.matches('[data-group]')) return;
    moved = false;
    const until = performance.now() + 500;
    const check = () => {
      if (moved || own.signal.aborted) return;
      to.scrollIntoView({ behavior: 'instant' });
      if (performance.now() < until) requestAnimationFrame(check);
    };
    check();
  };
  const jumped = () => {
    if ('onscrollend' in window && !calm) addEventListener('scrollend', land, { once: true, signal: own.signal });
    else requestAnimationFrame(land);
  };
  addEventListener('hashchange', jumped, { signal: own.signal });
  if (location.hash) requestAnimationFrame(land);
  const edge = () => nav.classList.toggle('more', row.scrollLeft + row.clientWidth < row.scrollWidth - 8);
  row.addEventListener('scroll', edge, { passive: true });
  const size = new ResizeObserver(edge);
  size.observe(row);
  return () => {
    io.disconnect();
    size.disconnect();
    row.removeEventListener('scroll', edge);
    own.abort();
  };
}
