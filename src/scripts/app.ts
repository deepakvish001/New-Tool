// Script of every page: theme, side menu, search window, pictures that move, service worker.

const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

function applyTheme(pref: string) {
  const dark = pref === 'dark' || (pref === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  root.setAttribute('data-theme', dark ? 'dark' : 'light');
  // The browser's own bar takes the colour of the page.
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(root).getPropertyValue('--bg').trim());
}
export function setThemePref(pref: 'light' | 'dark' | 'system') {
  try {
    localStorage.setItem('tn:theme', pref);
  } catch {
    /* ignore */
  }
  applyTheme(pref);
}
const currentPref = () => {
  try {
    return localStorage.getItem('tn:theme') || 'system';
  } catch {
    return 'system';
  }
};
if (root.dataset.theme === 'dark') applyTheme('dark');

/** Change something with a view transition where the browser has them. */
function turn(change: () => void, cls = '') {
  if (calm || !document.startViewTransition) return change(), null;
  if (cls) root.classList.add(cls);
  const t = document.startViewTransition(change);
  t.finished.finally(() => cls && root.classList.remove(cls)).catch(() => {});
  return t;
}

// Theme: the new one opens as a circle from the button.
document.querySelectorAll<HTMLElement>('[data-theme-toggle]').forEach((b) =>
  b.addEventListener('click', () => {
    const r = b.getBoundingClientRect();
    const x = r.x + r.width / 2;
    const y = r.y + r.height / 2;
    const t = turn(() => setThemePref(root.dataset.theme === 'dark' ? 'light' : 'dark'), 'theme-turn');
    t?.ready
      .then(() => root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px at ${x}px ${y}px)`] }, { duration: 460, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', pseudoElement: '::view-transition-new(root)' }))
      .catch(() => {});
  }),
);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  if (currentPref() === 'system') applyTheme('system');
});

// ---- Side menu: narrow or wide on a computer, a drawer on a phone ----
const side = document.getElementById('menu')!;
const narrowBtn = side.querySelector<HTMLElement>('[data-menu-narrow]')!;
const nameNarrow = () => {
  const on = root.dataset.menu === 'narrow';
  narrowBtn.setAttribute('aria-expanded', String(!on));
  narrowBtn.title = narrowBtn.ariaLabel = (on ? narrowBtn.dataset.wide : narrowBtn.dataset.narrow)!;
};
nameNarrow();
narrowBtn.addEventListener('click', () =>
  turn(() => {
    const on = root.dataset.menu !== 'narrow';
    if (on) root.dataset.menu = 'narrow';
    else delete root.dataset.menu;
    try {
      localStorage.setItem('tn:menu', on ? 'narrow' : 'wide');
    } catch {
      /* ignore */
    }
    nameNarrow();
  }),
);
let opener: HTMLElement | null = null;
const openers = document.querySelectorAll<HTMLElement>('button[data-menu-open]');
function openMenu(on: boolean) {
  root.toggleAttribute('data-menu-open', on);
  openers.forEach((b) => b.setAttribute('aria-expanded', String(on)));
  if (on) side.querySelector<HTMLElement>('.menu-close')?.focus();
  else opener?.focus();
}
openers.forEach((b) => b.addEventListener('click', () => ((opener = b), openMenu(true))));
document.querySelectorAll('[data-menu-close]').forEach((b) => b.addEventListener('click', () => openMenu(false)));
// Tab stays inside the open drawer.
side.addEventListener('keydown', (e) => {
  if (e.key !== 'Tab' || !root.hasAttribute('data-menu-open')) return;
  const list = [...side.querySelectorAll<HTMLElement>('a, button')].filter((x) => x.offsetParent);
  const edge = e.shiftKey ? list[0] : list[list.length - 1];
  if (document.activeElement !== edge) return;
  e.preventDefault();
  (e.shiftKey ? list[list.length - 1] : list[0]).focus();
});

// ---- Search: the big box when it is on the screen, else the search window (loaded when asked for) ----
let searchWindow: Promise<typeof import('./palette')> | null = null;
function openSearch() {
  if (root.hasAttribute('data-menu-open')) openMenu(false);
  const box = document.querySelector<HTMLInputElement>('[data-main-search]');
  if (box) {
    const r = box.getBoundingClientRect();
    if (r.top > -40 && r.bottom < innerHeight) return box.focus({ preventScroll: true });
  }
  searchWindow ??= import('./palette');
  searchWindow.then((m) => m.openPalette());
}
// Fetch the window while the finger is still down: iPhones open the keyboard only when the box is focused at once.
document.addEventListener('pointerdown', (e) => {
  if (!(e.target as HTMLElement).closest?.('[data-open-search]')) return;
  searchWindow ??= import('./palette');
  import('./search').then((m) => m.loadIndex(document.documentElement.lang === 'hi' ? 'hi' : 'en')).catch(() => {});
});
document.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  if (t.closest?.('[data-open-search]')) openSearch();
  const ask = t.closest?.<HTMLElement>('[data-request-tool]');
  if (ask) import('./request').then((m) => m.openRequest(ask.dataset.requestTool || ''));
});
document.addEventListener('keydown', (e) => {
  const t = e.target as HTMLElement;
  const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
  if (e.key === 'Escape' && root.hasAttribute('data-menu-open')) return openMenu(false);
  if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !typing)) {
    e.preventDefault();
    openSearch();
  }
});

// Visit counts
import('./metrics');

// Offline support
if ('serviceWorker' in navigator && location.hostname !== 'localhost' && location.protocol === 'https:') {
  const sw = navigator.serviceWorker;
  window.addEventListener('load', () => sw.register('/sw.js').catch(() => {}));
  // The page of the first visit was loaded before the worker: ask for its files once more, so it is kept too.
  if (!sw.controller)
    sw.addEventListener('controllerchange', () => [location.pathname, ...performance.getEntriesByType('resource').map((r) => r.name).filter((n) => n.startsWith(location.origin + '/_astro/'))].forEach((u) => fetch(u).catch(() => {})), { once: true });
}

// The icon you press becomes the icon at the top of the next page.
if ('startViewTransition' in document) {
  document.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest?.('a');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const tile = a.querySelector<HTMLElement>('.tile:not(.plain)');
    const here = document.querySelector<HTMLElement>('.tile-xl');
    if (!tile || !/^\/(hi\/)?(tools\/)?[a-z0-9-]+\/$/.test(new URL(a.href).pathname)) return;
    if (here) here.style.viewTransitionName = 'none';
    tile.style.viewTransitionName = 'tool-icon';
  });
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    document.querySelectorAll<HTMLElement>('.tile').forEach((el) => (el.style.viewTransitionName = ''));
  });
}

// ---- Pictures act once when they are seen, and again when pointed at ----
const CARDS = '.picture-card, .kit-card, .lead-card, .guide-card, .shelf-picture, .trust-point';
const acted = new WeakMap<Element, number>();
/** Runs the movement of a picture. Every movement ends where it began. */
export function act(art: Element | null) {
  if (calm || !art) return;
  const now = performance.now();
  if (now - (acted.get(art) ?? -9e9) < 1700) return;
  acted.set(art, now);
  if (art.classList.contains('playing')) {
    art.classList.remove('playing');
    requestAnimationFrame(() => requestAnimationFrame(() => art.classList.add('playing')));
  } else art.classList.add('playing');
}
const idle = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 60));
if (!calm)
  idle(() => {
    const waiting = new Set<Element>();
    let timer = 0;
    // Nothing starts while the page is moving, and pictures in one row start one after another.
    const settle = () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        let i = 0;
        for (const art of waiting) {
          waiting.delete(art);
          seen.unobserve(art);
          setTimeout(act, i++ * 130, art);
        }
      }, 140);
    };
    const seen = new IntersectionObserver(
      (list) => {
        list.forEach((x) => (x.isIntersecting ? waiting.add(x.target) : waiting.delete(x.target)));
        if (waiting.size) settle();
      },
      { threshold: 0.4 },
    );
    document.querySelectorAll('.art:not(.living .art)').forEach((d) => seen.observe(d));
    addEventListener('scroll', () => waiting.size && settle(), { passive: true });
    document.addEventListener('pointerover', (e) => {
      const card = (e.target as HTMLElement).closest?.(CARDS);
      if (card && !card.contains(e.relatedTarget as Node)) act(card.querySelector('.art'));
    });
    document.addEventListener('focusin', (e) => {
      const card = (e.target as HTMLElement).closest?.(CARDS);
      if (card && (e.target as HTMLElement).matches(':focus-visible')) act(card.querySelector('.art'));
    });
  });
