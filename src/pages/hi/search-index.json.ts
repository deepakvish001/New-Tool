import type { APIRoute } from 'astro';
import { TOOL_MAP, popularRank } from '../../tools/registry';
import { CATEGORIES } from '../../tools/categories';
import { HI } from '../../i18n/hi';
import { HI_CATS } from '../../i18n/hi/categories';
import { iconSvg } from '../../lib/icon-svg';

/** Search data of the Hindi pages, in the same shape as /search-index.json. */
export const GET: APIRoute = () => {
  const cats = Object.fromEntries(CATEGORIES.map((c) => [c.id, { id: c.id, name: HI_CATS[c.id], svg: iconSvg(c.icon) }]));
  const tools = Object.keys(HI).filter((s) => TOOL_MAP[s]).map((s) => {
    const t = TOOL_MAP[s];
    return [s, HI[s].name, HI[s].description, t.category, [...HI[s].keywords, t.name, ...(t.keywords ?? [])].join(' '), popularRank(t), (t.accepts ?? []).join(','), 0];
  });
  return new Response(JSON.stringify({ cats, tools }), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
