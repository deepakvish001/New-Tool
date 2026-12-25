import type { APIRoute } from 'astro';
import { TOOLS, popularRank } from '../tools/registry';
import { CATEGORIES } from '../tools/categories';
import { iconSvg } from '../lib/icon-svg';

export const GET: APIRoute = () => {
  const cats = Object.fromEntries(
    CATEGORIES.map((c) => [c.id, { id: c.id, name: c.name, svg: iconSvg(c.icon) }]),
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
