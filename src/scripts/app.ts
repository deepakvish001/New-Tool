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

// Offline support
if ('serviceWorker' in navigator && location.hostname !== 'localhost' && location.protocol === 'https:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
