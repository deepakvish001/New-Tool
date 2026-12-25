// Command palette: Ctrl/Cmd+K or "/" to search every tool.
import { loadIndex, search, type IndexTool, type SearchIndex } from './search';
import { getRecent, getFavorites } from '../lib/storage';
import { cancelMissed, missedSearch } from './metrics';

let root: HTMLElement | null = null;

const esc = (s: string) => s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!);

export async function openPalette(initial = '') {
  if (root) return;
  const index = await loadIndex();
  const prevFocus = document.activeElement as HTMLElement | null;
  root = document.createElement('div');
  root.className = 'palette-backdrop';
  root.innerHTML = `
    <div class="palette" role="dialog" aria-modal="true" aria-label="Search tools">
      <div class="palette-input">
        <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/></svg>
        <input type="search" placeholder="Search ${index.tools.length} tools… e.g. compress pdf, json, qr" aria-label="Search tools" autocomplete="off" spellcheck="false" />
        <kbd>Esc</kbd>
      </div>
      <div class="palette-list" role="listbox"></div>
      <div class="palette-foot"><span><kbd>↑</kbd> <kbd>↓</kbd> navigate</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div>
    </div>`;
  document.body.append(root);
  document.body.style.overflow = 'hidden';
  const input = root.querySelector('input')!;
  const list = root.querySelector('.palette-list') as HTMLElement;
  let items: IndexTool[] = [];
  let sel = 0;

  const close = () => {
    root?.remove();
    root = null;
    document.body.style.overflow = '';
    prevFocus?.focus?.();
  };

  function render() {
    const q = input.value.trim();
    let html = '';
    if (!q) {
      const recent = getRecent().map((s) => index.bySlug[s]).filter(Boolean).slice(0, 6);
      const favs = getFavorites().map((s) => index.bySlug[s]).filter(Boolean).slice(0, 6);
      const popular = index.tools.filter((t) => t.popular).sort((a, b) => a.rank - b.rank).slice(0, 8);
      items = [];
      html += group('Favorites', favs, index);
      html += group('Recently used', recent.filter((t) => !favs.includes(t)), index);
      html += group('Popular', popular.filter((t) => !items.includes(t)), index);
    } else {
      items = [];
      const res = search(index, q, 50);
      html = res.length ? group(`${res.length === 50 ? '50+' : res.length} results`, res, index) : `<div class="palette-empty">No tools match “${esc(q)}”.<br><button type="button" class="tk-btn sm" data-request-tool="${esc(q)}">Request this tool</button></div>`;
      if (res.length) cancelMissed();
      else missedSearch(q, 'palette');
    }
    list.innerHTML = html;
    sel = Math.min(sel, Math.max(0, items.length - 1));
    highlight();
  }
  function group(title: string, tools: IndexTool[], idx: SearchIndex) {
    if (!tools.length) return '';
    let s = `<div class="palette-group">${esc(title)}</div>`;
    for (const t of tools) {
      const i = items.length;
      items.push(t);
      const c = idx.cats[t.cat];
      s += `<a class="palette-item" role="option" href="/tools/${t.slug}/" data-i="${i}">
        <span class="tile tile-sm" style="--cat:${c?.color}">${c?.svg ?? ''}</span>
        <span class="p-body"><div class="p-name">${esc(t.name)}</div><div class="p-desc">${esc(t.desc)}</div></span>
        <span class="p-cat">${esc(c?.name ?? '')}</span></a>`;
    }
    return s;
  }
  function highlight() {
    list.querySelectorAll('.palette-item').forEach((el) => {
      const on = Number((el as HTMLElement).dataset.i) === sel;
      el.setAttribute('aria-selected', String(on));
      if (on) (el as HTMLElement).scrollIntoView({ block: 'nearest' });
    });
  }

  input.value = initial;
  input.addEventListener('input', () => {
    sel = 0;
    render();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      sel = Math.min(items.length - 1, sel + 1);
      highlight();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      sel = Math.max(0, sel - 1);
      highlight();
    } else if (e.key === 'Enter') {
      const t = items[sel];
      if (t) location.href = `/tools/${t.slug}/`;
    } else if (e.key === 'Escape') close();
  });
  list.addEventListener('mousemove', (e) => {
    const el = (e.target as HTMLElement).closest('.palette-item') as HTMLElement | null;
    if (el && Number(el.dataset.i) !== sel) {
      sel = Number(el.dataset.i);
      highlight();
    }
  });
  root.addEventListener('mousedown', (e) => {
    if (e.target === root) close();
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
  });
  render();
  input.focus();
}
