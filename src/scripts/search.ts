// Shared client-side search index loader and scorer.

export interface IndexTool {
  slug: string;
  name: string;
  desc: string;
  cat: string;
  kw: string;
  popular: boolean;
  /** 1..N hand-picked order, 100 other popular, 0 not popular. */
  rank: number;
  accepts: string[];
  isNew: boolean;
}
export interface IndexCat {
  id: string;
  name: string;
  color: string;
  svg: string;
}
export interface SearchIndex {
  tools: IndexTool[];
  cats: Record<string, IndexCat>;
  bySlug: Record<string, IndexTool>;
}

let cache: Promise<SearchIndex> | null = null;
export function loadIndex(): Promise<SearchIndex> {
  cache ??= fetch('/search-index.json')
    .then((r) => r.json())
    .then((raw: { cats: Record<string, IndexCat>; tools: [string, string, string, string, string, number, string, number][] }) => {
      const tools = raw.tools.map(([slug, name, desc, cat, kw, popular, accepts, isNew]) => ({
        slug,
        name,
        desc,
        cat,
        kw,
        popular: !!popular,
        rank: popular,
        accepts: accepts ? accepts.split(',') : [],
        isNew: !!isNew,
      }));
      return { tools, cats: raw.cats, bySlug: Object.fromEntries(tools.map((t) => [t.slug, t])) };
    });
  return cache;
}

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');

function subsequence(needle: string, hay: string): boolean {
  let i = 0;
  for (const ch of hay) if (ch === needle[i]) i++;
  return i === needle.length;
}

/** Score a tool for a query; 0 means no match. */
export function score(t: IndexTool, q: string): number {
  const query = norm(q).trim();
  if (!query) return 0;
  const name = norm(t.name);
  const kw = norm(t.kw);
  const desc = norm(t.desc);
  const terms = query.split(/\s+/).filter(Boolean);
  let s = 0;
  if (name === query) s += 100;
  else if (name.startsWith(query)) s += 60;
  else if (name.includes(query)) s += 40;
  for (const term of terms) {
    const words = name.split(/[^a-z0-9]+/);
    if (words.some((w) => w.startsWith(term))) s += 14;
    else if (name.includes(term)) s += 9;
    else if (kw.includes(term)) s += 7;
    else if (desc.includes(term)) s += 3;
    else if (t.cat.startsWith(term)) s += 2;
    else return terms.length === 1 && subsequence(query.replace(/\s/g, ''), name.replace(/\s/g, '')) ? 0.5 : 0;
  }
  if (t.popular) s += 3;
  return s;
}

export function search(index: SearchIndex, q: string, limit = 40): IndexTool[] {
  const hits = index.tools.map((t) => ({ t, s: score(t, q) })).filter((x) => x.s > 0);
  // Loose letter-by-letter matches (0.5) are only useful when nothing really matches.
  const real = hits.filter((x) => x.s >= 1);
  return (real.length ? real : hits)
    .sort((a, b) => b.s - a.s || a.t.name.localeCompare(b.t.name))
    .slice(0, limit)
    .map((x) => x.t);
}

/** Render a tool card (same markup as ToolCard.astro). */
export function toolCardHtml(t: IndexTool, cats: Record<string, IndexCat>): string {
  const c = cats[t.cat];
  const esc = (s: string) => s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!);
  return `<a class="tool-card" href="/tools/${t.slug}/" style="--cat:${c?.color ?? 'var(--accent)'}" data-slug="${t.slug}">
    <span class="tile">${c?.svg ?? ''}</span>
    <span class="t-body"><span class="t-name">${esc(t.name)}</span>
    <span class="t-desc">${esc(t.desc)}</span></span></a>`;
}

/** Compact result row used by the home page finder. */
export function resultRowHtml(t: IndexTool, cats: Record<string, IndexCat>): string {
  const c = cats[t.cat];
  const esc = (s: string) => s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!);
  return `<a class="palette-item" href="/tools/${t.slug}/"><span class="tile tile-sm" style="--cat:${c?.color}">${c?.svg ?? ''}</span>
    <span class="p-body"><span class="p-name" style="display:block">${esc(t.name)}</span><span class="p-desc" style="display:block">${esc(t.desc)}</span></span>
    <span class="p-cat">${esc(c?.name ?? '')}</span></a>`;
}
