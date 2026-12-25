import { loadIndex, type IndexTool } from './search';

/** Filter links to tools inside [data-group] sections as the user types in [data-filter]. */
export function wireFilter(selector: string) {
  const input = document.querySelector<HTMLInputElement>('[data-filter]')!;
  const empty = document.querySelector<HTMLElement>('[data-empty]')!;
  const groups = [...document.querySelectorAll<HTMLElement>('[data-group]')].map((el) => ({
    el,
    items: [...el.querySelectorAll<HTMLElement>(selector)].map((node) => {
      const a = node.matches('a') ? node : node.querySelector('a')!;
      return { node, slug: a.getAttribute('href')!.split('/')[2] };
    }),
  }));
  let text: Record<string, string> | null = null;
  const words = (t: IndexTool) => `${t.name} ${t.desc} ${t.kw}`.toLowerCase();
  const apply = async () => {
    if (!text) text = Object.fromEntries((await loadIndex()).tools.map((t) => [t.slug, words(t)]));
    const q = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let total = 0;
    for (const g of groups) {
      let shown = 0;
      for (const it of g.items) {
        const ok = q.every((w) => text![it.slug]?.includes(w));
        it.node.hidden = !ok;
        if (ok) shown++;
      }
      g.el.hidden = !shown;
      total += shown;
    }
    empty.hidden = total > 0;
  };
  const q = new URLSearchParams(location.search).get('q');
  if (q) input.value = q;
  input.addEventListener('focus', () => loadIndex(), { once: true });
  input.addEventListener('input', apply);
  if (q) apply();
}
