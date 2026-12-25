// The search window: Ctrl K or "/" on any page. On Hindi pages it searches the Hindi tools.
import { hindiJob, jobHtml, loadIndex, resultHtml, search, type IndexTool } from './search';
import { getFavorites, getRecent } from '../lib/storage';
import { presetQuery } from '../lib/preset';
import { cancelMissed, missedSearch } from './metrics';

const WORDS = {
  en: { label: 'Search tools', hint: 'photo to 50 KB', close: 'Close search', saved: 'Saved', recent: 'Used lately', popular: 'Used often', none: (q: string) => `No tool matches “${q}”. Try a shorter word, like pdf or loan.`, ask: 'Request this tool', move: 'move', open: 'open', shut: 'close' },
  hi: { label: 'टूल खोजें', hint: 'फ़ोटो को 50 KB करो', close: 'खोज बंद करें', saved: 'पसंदीदा', recent: 'हाल में खोले हुए', popular: 'ज़्यादा काम आने वाले', none: (q: string) => `“${q}” हिन्दी टूलों में नहीं मिला। छोटा शब्द लिखकर देखें, जैसे फ़ोटो या लोन।`, ask: 'यह टूल माँगें', move: 'आगे पीछे', open: 'खोलें', shut: 'बंद' },
};
const esc = (s: string) => s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!);
let box: HTMLElement | null = null;

export async function openPalette(initial = '') {
  if (box) return;
  const lang = document.documentElement.lang === 'hi' ? 'hi' : 'en';
  const w = WORDS[lang];
  const prefix = lang === 'hi' ? '/hi/tools/' : '/tools/';
  const before = document.activeElement as HTMLElement | null;
  const win = (box = document.createElement('div'));
  win.className = 'search-window';
  win.dataset.noTranslate = '1';
  win.innerHTML = `<div class="search-window-box" role="dialog" aria-modal="true" aria-label="${w.label}">
    <div class="find-box">
      <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/></svg>
      <input type="search" placeholder="${w.hint}" aria-label="${w.label}" role="combobox" aria-expanded="true" aria-controls="search-results" autocomplete="off" spellcheck="false" enterkeyhint="go" />
      <button class="icon-btn" type="button" data-close aria-label="${w.close}"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
    </div>
    <div class="results" id="search-results" role="listbox" aria-label="${w.label}"></div>
    <div class="search-keys" aria-hidden="true"><span><kbd>↑</kbd> <kbd>↓</kbd> ${w.move}</span><span><kbd>Enter</kbd> ${w.open}</span><span><kbd>Esc</kbd> ${w.shut}</span></div></div>`;
  document.body.append(win);
  document.body.style.overflow = 'hidden';
  const input = win.querySelector('input')!;
  const list = win.querySelector<HTMLElement>('.results')!;
  input.value = initial;
  input.focus();

  const close = () => {
    win.remove();
    box = null;
    document.body.style.overflow = '';
    before?.focus?.();
  };
  let sel = 0;
  const rows = () => [...list.querySelectorAll<HTMLAnchorElement>('.hit')];
  const mark = () =>
    rows().forEach((el, i) => {
      el.setAttribute('role', 'option');
      el.id = `hit-${i}`;
      el.setAttribute('aria-selected', String(i === sel));
      if (i === sel) {
        el.scrollIntoView({ block: 'nearest' });
        input.setAttribute('aria-activedescendant', el.id);
      }
    });

  win.addEventListener('mousedown', (e) => e.target === win && close());
  win.querySelector('[data-close]')!.addEventListener('click', close);
  win.addEventListener('keydown', (e) => {
    const all = rows();
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      sel = Math.max(0, Math.min(all.length - 1, sel + (e.key === 'ArrowDown' ? 1 : -1)));
      mark();
    } else if (e.key === 'Enter' && document.activeElement === input) all[sel]?.click();
    else if (e.key === 'Tab') {
      // Focus stays in the window.
      const f = [...win.querySelectorAll<HTMLElement>('input, button, a')];
      const edge = e.shiftKey ? f[0] : f[f.length - 1];
      if (document.activeElement === edge) {
        e.preventDefault();
        (e.shiftKey ? f[f.length - 1] : f[0]).focus();
      }
    }
  });
  list.addEventListener('mousemove', (e) => {
    const i = rows().indexOf((e.target as HTMLElement).closest('.hit') as HTMLAnchorElement);
    if (i >= 0 && i !== sel) {
      sel = i;
      mark();
    }
  });

  const [index, { understand }] = await Promise.all([loadIndex(lang), import('../lib/intent')]);
  const group = (title: string, tools: IndexTool[]) => (tools.length ? `<p class="search-group">${title}</p>` + tools.map((t) => resultHtml(t, index.cats, 0, prefix)).join('') : '');
  function render() {
    const q = input.value.trim();
    sel = 0;
    if (!q) {
      const pick = (slugs: string[]) => slugs.map((s) => index.bySlug[s]).filter(Boolean).slice(0, 5);
      const saved = pick(getFavorites());
      const recent = pick(getRecent()).filter((t) => !saved.includes(t));
      const popular = index.tools.filter((t) => t.popular && !saved.includes(t) && !recent.includes(t)).sort((a, b) => a.rank - b.rank).slice(0, 8);
      list.innerHTML = group(w.saved, saved) + group(w.recent, recent) + group(w.popular, popular);
    } else {
      const jobs = understand(q).filter((j) => lang === 'hi' || index.bySlug[j.slug]).slice(0, 2);
      const found = search(index, q, 40).filter((t) => !jobs.some((j) => j.slug === t.slug));
      const first = jobs.map((j) => jobHtml(lang === 'hi' ? hindiJob(j, index, presetQuery(j.set)) : { title: j.title, href: `/tools/${j.slug}/${presetQuery(j.set)}`, sub: index.bySlug[j.slug].name, cat: index.bySlug[j.slug].cat }, index.cats)).join('');
      list.innerHTML = first + found.map((t) => resultHtml(t, index.cats, 0, prefix)).join('') || `<div class="search-empty">${esc(w.none(q))}<br /><button type="button" class="btn" data-request-tool="${esc(q)}">${w.ask}</button></div>`;
      if (jobs.length || found.length) cancelMissed();
      else missedSearch(q, lang === 'hi' ? 'hindi' : 'palette');
    }
    mark();
  }
  input.addEventListener('input', render);
  render();
}
