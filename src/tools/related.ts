/**
 * The "Use next" list of every tool, worked out once per build. Tools that share rare words come first, so that
 * "Capacitor Calculator" leads to other electronics and not to whatever else is in Education. Every tool is also
 * linked from at least a few others: a page that nothing links to is hard to find, for people and for search engines.
 */
import { TOOLS } from './registry';
import type { ToolMeta } from './types';

const COMMON = new Set('the a an of to for and or in on with from by your you is are it its as at any all into that this out up one two no not free online tool tools make maker calculator generator converter convert file files text use'.split(' '));
const words = (s: string) => s.toLowerCase().split(/[^\p{L}\p{N}\p{M}]+/u).filter((w) => w.length > 1 && !COMMON.has(w)).map((w) => (w.length > 4 ? w.replace(/(?:es|s)$/, '') : w));

const LISTED = 10;
const FEWEST = 5;
const made = new Map<string, Map<string, ToolMeta[]>>();

function build(tools: ToolMeta[]): Map<string, ToolMeta[]> {
  const bags = tools.map((t) => {
    const bag = new Map<string, number>();
    const add = (s: string, weight: number) => words(s).forEach((w) => bag.set(w, Math.max(bag.get(w) ?? 0, weight)));
    add(t.description, 0.6);
    add((t.keywords ?? []).join(' '), 1);
    add(t.name, 2.2);
    return bag;
  });
  const spread = new Map<string, number>();
  for (const b of bags) for (const w of b.keys()) spread.set(w, (spread.get(w) ?? 0) + 1);
  const holders = new Map<string, [number, number][]>();
  bags.forEach((b, i) => {
    for (const [w, n] of b) b.set(w, n * Math.log(tools.length / spread.get(w)!));
    const long = Math.hypot(...b.values()) || 1;
    for (const [w, n] of b) {
      b.set(w, n / long);
      if (!holders.has(w)) holders.set(w, []);
      holders.get(w)!.push([i, n / long]);
    }
  });
  const near = tools.map((t, i) => {
    const score = new Float64Array(tools.length);
    for (const [w, n] of bags[i]) for (const [j, m] of holders.get(w)!) score[j] += n * m;
    tools.forEach((x, j) => {
      if (x.category === t.category) score[j] += 0.16;
      else if (x.also?.includes(t.category) || t.also?.includes(x.category)) score[j] += 0.08;
      if (x.module && x.module === t.module && x.category === t.category) score[j] += 0.05;
      if (x.popular) score[j] += 0.02;
    });
    score[i] = -1;
    return score;
  });
  const best = (s: Float64Array, n: number) => [...s.keys()].sort((a, b) => s[b] - s[a] || a - b).slice(0, n);
  const lists = near.map((s) => best(s, Math.min(LISTED, tools.length - 1)));
  const linked = new Array(tools.length).fill(0);
  for (const l of lists) for (const j of l) linked[j]++;
  // The end of a list makes room for a neighbour that has too few links, unless that one would then have too few.
  const given = new Array(tools.length).fill(0);
  for (const j of [...linked.keys()].sort((a, b) => linked[a] - linked[b])) {
    for (const i of best(near[j], 60)) {
      if (linked[j] >= FEWEST) break;
      if (lists[i].includes(j) || given[i] >= 3) continue;
      const at = lists[i].findLastIndex((x) => linked[x] > FEWEST);
      if (at < 4) continue;
      linked[lists[i][at]]--;
      lists[i].splice(at, 1);
      lists[i].push(j);
      linked[j]++;
      given[i]++;
    }
  }
  return new Map(tools.map((t, i) => [t.slug, lists[i].map((j) => tools[j])]));
}
/** Up to ten tools to use next; `among` names the set, for example the tools with a Hindi page. */
export function relatedTools(slug: string, among: string, belongs: (t: ToolMeta) => boolean = () => true): ToolMeta[] {
  if (!made.has(among)) made.set(among, build(TOOLS.filter(belongs)));
  return made.get(among)!.get(slug) ?? [];
}
