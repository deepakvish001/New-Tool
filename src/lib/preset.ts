/**
 * Settings carried in the address, e.g. /tools/image-resizer-kb/?set=kb:50,fmt:jpeg
 * Used by "do it" search results so a tool opens already set up.
 */
let cache: Record<string, string> | null = null;

export function presets(): Record<string, string> {
  if (cache) return cache;
  cache = {};
  if (typeof location === 'undefined') return cache;
  // A page made for one job ("compress to 20 KB") carries its settings; the address may override them.
  const own = document.getElementById('tool-root')?.dataset.set;
  if (own) Object.assign(cache, JSON.parse(own));
  const raw = new URLSearchParams(location.search).get('set') ?? '';
  for (const part of raw.split(',')) {
    const i = part.indexOf(':');
    if (i <= 0) continue;
    try {
      cache[part.slice(0, i)] = decodeURIComponent(part.slice(i + 1)).slice(0, 200);
    } catch {
      /* a damaged address: ignore this setting */
    }
  }
  return cache;
}

export const presetQuery = (set: Record<string, string | number | boolean>) => {
  const s = Object.entries(set).map(([k, v]) => `${k}:${encodeURIComponent(String(v))}`).join(',');
  return s ? `?set=${encodeURIComponent(s)}` : '';
};
