import type { APIRoute } from 'astro';
import nodes from 'lucide-static/icon-nodes.json';
import { TOOLS, popularRank } from '../tools/registry';
import { CATEGORIES } from '../tools/categories';

const svg = (name: string) => {
  const all = nodes as unknown as Record<string, [string, Record<string, string>][]>;
  const node = all[name] ?? all['circle'];
  const inner = node
    .map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`)
    .join('');
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
};

export const GET: APIRoute = () => {
  const cats = Object.fromEntries(
    CATEGORIES.map((c) => [c.id, { id: c.id, name: c.name, color: c.color, svg: svg(c.icon) }]),
  );
  const tools = TOOLS.map((t) => [
    t.slug,
    t.name,
    t.description,
    t.category,
    [...(t.keywords ?? []), ...(t.also ?? [])].join(' '),
    popularRank(t),
    (t.accepts ?? []).join(','),
    t.isNew ? 1 : 0,
  ]);
  return new Response(JSON.stringify({ cats, tools }), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
