// Global client script: theme toggle, command palette trigger, service worker.

function applyTheme(pref: string) {
  const dark = pref === 'dark' || (pref === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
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

document.querySelectorAll('[data-theme-toggle]').forEach((b) =>
  b.addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    setThemePref(isDark ? 'light' : 'dark');
  }),
);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  if (currentPref() === 'system') applyTheme('system');
});

// Command palette (lazy loaded)
let paletteMod: Promise<typeof import('./palette')> | null = null;
function openPalette(q = '') {
  paletteMod ??= import('./palette');
  paletteMod.then((m) => m.openPalette(q));
}
document.querySelectorAll('[data-open-palette]').forEach((b) => b.addEventListener('click', () => openPalette()));
document.addEventListener('keydown', (e) => {
  const t = e.target as HTMLElement;
  const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    openPalette();
  } else if (e.key === '/' && !typing) {
    e.preventDefault();
    openPalette();
  }
});

// Visit counts and "Request a tool"
import('./metrics');
document.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest?.<HTMLElement>('[data-request-tool]');
  if (b) import('./request').then((m) => m.openRequest(b.dataset.requestTool || ''));
});

// Offline support
if ('serviceWorker' in navigator && location.hostname !== 'localhost' && location.protocol === 'https:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}

// Category menu in the header
const megaBtn = document.querySelector<HTMLButtonElement>('[data-mega-toggle]');
const mega = document.getElementById('mega');
if (megaBtn && mega) {
  const setOpen = (open: boolean) => {
    mega.hidden = !open;
    megaBtn.setAttribute('aria-expanded', String(open));
  };
  megaBtn.addEventListener('click', () => setOpen(mega.hidden === true));
  document.addEventListener('click', (e) => {
    if (!mega.hidden && !mega.contains(e.target as Node) && !megaBtn.contains(e.target as Node)) setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !mega.hidden) {
      setOpen(false);
      megaBtn.focus();
    }
  });
}

// Shared-element transition: the icon you tap becomes the icon in the next page's header.
if ('startViewTransition' in document) {
  document.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest?.('a');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const tile = a.querySelector<HTMLElement>('.tile');
    const here = document.querySelector<HTMLElement>('.ph-icon');
    if (!tile || !/^\/(tools\/)?[a-z0-9-]+\/$/.test(new URL(a.href).pathname)) return;
    if (here) here.style.viewTransitionName = 'none';
    tile.style.viewTransitionName = 'tool-icon';
  });
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    document.querySelectorAll<HTMLElement>('.tile, .ph-icon').forEach((el) => (el.style.viewTransitionName = ''));
  });
}

// Play a demo while it is on screen; stop it when it leaves.
const demos = document.querySelectorAll<HTMLElement>('[data-play]');
if (demos.length && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const io = new IntersectionObserver(
    (entries) => entries.forEach((x) => x.target.classList.toggle('playing', x.isIntersecting)),
    { threshold: 0.45 },
  );
  demos.forEach((d) => io.observe(d));
}

// A cancelled page transition is not an error worth reporting.
for (const ev of ['pagereveal', 'pageswap'])
  addEventListener(ev, (e: any) => {
    e.viewTransition?.ready?.catch(() => {});
    e.viewTransition?.finished?.catch(() => {});
  });
