// Shared client-side search index loader and scorer.
import { shortLine } from '../lib/short-line';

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
  svg: string;
}
export interface SearchIndex {
  tools: IndexTool[];
  cats: Record<string, IndexCat>;
  bySlug: Record<string, IndexTool>;
  lang: 'en' | 'hi';
}

const cache: Record<string, Promise<SearchIndex>> = {};
/** Every tool of the site, or with 'hi' the ones that have a Hindi page, by their Hindi names. */
export function loadIndex(lang: 'en' | 'hi' = 'en'): Promise<SearchIndex> {
  cache[lang] ??= fetch(`${lang === 'hi' ? '/hi' : ''}/search-index.json`)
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
      return { tools, cats: raw.cats, bySlug: Object.fromEntries(tools.map((t) => [t.slug, t])), lang };
    });
  return cache[lang];
}

// Accents go, and so does the dot under Hindi letters: फोटो finds फ़ोटो.
const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u093c]/g, '');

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
    const words = name.split(/[^a-z0-9\u0900-\u097f]+/);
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

/** Small Hindi words that say nothing about the tool. */
const SMALL = new Set('ka ki ke ko karo karna kare karen kaise me mein se hai banana banao का की के को करो करना करे करें कैसे में मे से है हैं पर और बनाना बनाओ बनाएं बनाएँ'.split(' ').map(norm));

export function search(index: SearchIndex, query: string, limit = 40): IndexTool[] {
  let q = query;
  if (index.lang === 'hi') q = query.split(/\s+/).filter((w) => !SMALL.has(norm(w))).join(' ') || query;
  let hits = index.tools.map((t) => ({ t, s: score(t, q) })).filter((x) => x.s > 0);
  // A Hindi sentence rarely has only the words of one tool: then the tools with most of its words.
  if (index.lang === 'hi' && !hits.some((x) => x.s >= 1)) {
    const words = q.split(/\s+/);
    hits = index.tools.map((t) => ({ t, s: words.reduce((n, w) => n + Math.min(17, score(t, w)), 0) })).filter((x) => x.s >= 3);
    const best = Math.max(0, ...hits.map((x) => x.s));
    hits = hits.filter((x) => x.s > best / 2);
  }
  // Loose letter-by-letter matches (0.5) are only useful when nothing really matches.
  const real = hits.filter((x) => x.s >= 1);
  return (real.length ? real : hits)
    .sort((a, b) => b.s - a.s || a.t.name.localeCompare(b.t.name))
    .slice(0, limit)
    .map((x) => x.t);
}

const esc = (s: string) => s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!);

/** Same markup as components/ToolRow.astro. */
export function toolRowHtml(t: IndexTool, cats: Record<string, IndexCat>): string {
  return `<a class="tool-row" href="/tools/${t.slug}/" data-c="${t.cat}"><span class="tile">${cats[t.cat]?.svg ?? ''}</span><span><strong>${esc(t.name)}</strong><small>${esc(shortLine(t.desc))}</small></span></a>`;
}

/** One line in a list of search results. */
export function resultHtml(t: IndexTool, cats: Record<string, IndexCat>, n = 0, prefix = '/tools/'): string {
  const c = cats[t.cat];
  return `<a class="hit" href="${prefix}${t.slug}/" data-c="${t.cat}" style="--n:${n}"><span class="tile">${c?.svg ?? ''}</span><span><strong>${esc(t.name)}</strong><small>${esc(shortLine(t.desc, 62))}</small></span><span class="hit-cat">${esc(c?.name ?? '')}</span></a>`;
}

const ARROW = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-7-7 7 7-7 7"/></svg>';
/** A result that opens the tool already set up: "photo to 50 KB". */
export function jobHtml(job: { title: string; href: string; sub: string; cat: string }, cats: Record<string, IndexCat>, n = 0): string {
  return `<a class="hit job" href="${esc(job.href)}" data-c="${job.cat}" style="--n:${n}"><span class="tile">${cats[job.cat]?.svg ?? ARROW}</span><span><strong>${esc(job.title)}</strong><small>${esc(job.sub)}</small></span></a>`;
}

/** A ready-made job on a Hindi page: the Hindi name of the tool, and what is already filled in. */
export function hindiJob(job: { slug: string; title: string; set: Record<string, string | number | boolean> }, index: SearchIndex, query: string) {
  const t = index.bySlug[job.slug];
  if (!t) return { title: job.title, href: `/tools/${job.slug}/${query}`, sub: 'अंग्रेज़ी में खुलेगा', cat: '' };
  const { mb, amount, monthly, tenure, unit, years } = job.set;
  const kb = job.set.kb ?? job.set.maxKB;
  const rate = job.set.rate === 'custom' ? job.set.custom : job.set.rate;
  const rs = (v: unknown) => '₹' + String(v).replace(/(\d)(?=(\d\d)+\d$)/g, '$1,');
  const filled = [
    kb && `${kb} KB`, mb && `${mb} MB`, amount && rs(amount), monthly && `हर महीने ${rs(monthly)}`, rate && `${rate}%`,
    tenure && `${tenure} ${unit === 'm' ? 'महीने' : 'साल'}`, years && `${years} साल`,
  ].filter(Boolean);
  return { title: t.name, href: `/hi/tools/${job.slug}/${query}`, sub: filled.length ? `${filled.join(', ')} पहले से भरा हुआ` : t.desc, cat: t.cat };
}
