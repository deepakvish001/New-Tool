import nodes from 'lucide-static/icon-nodes.json';

/** A Lucide icon as text, for data files. Pages use components/Icon.astro. */
export function iconSvg(name: string): string {
  const all = nodes as unknown as Record<string, [string, Record<string, string>][]>;
  const inner = (all[name] ?? all['circle']).map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`).join('');
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
}
