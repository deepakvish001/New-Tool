/**
 * Server-side registry of every tool (used by Astro pages at build time).
 * Tool metadata lives in src/tools/<category>/meta.ts.
 */
import type { CategoryId, ToolMeta } from './types';
import { CATEGORIES, CATEGORY_MAP } from './categories';
import iconNodes from 'lucide-static/icon-nodes.json';
import fs from 'node:fs';
import path from 'node:path';

const metaModules = import.meta.glob<{ default: ToolMeta[] }>(['./*/meta.ts', './*/meta.*.ts'], { eager: true });

export const TOOLS: ToolMeta[] = Object.values(metaModules)
  .flatMap((m) => m.default ?? [])
  .sort((a, b) => a.name.localeCompare(b.name));

export const TOOL_MAP: Record<string, ToolMeta> = Object.fromEntries(TOOLS.map((t) => [t.slug, t]));

/** "images/image-compress" */
export const moduleId = (t: ToolMeta) => `${t.category}/${t.module ?? t.slug}`;

export function toolsIn(cat: CategoryId): ToolMeta[] {
  return TOOLS.filter((t) => t.category === cat || t.also?.includes(cat));
}

export function categoryCounts(): Record<CategoryId, number> {
  const out = {} as Record<CategoryId, number>;
  for (const c of CATEGORIES) out[c.id] = toolsIn(c.id).length;
  return out;
}

/** Related tools: same category first, sharing keywords, then popular. */
export function relatedTools(t: ToolMeta, n = 8): ToolMeta[] {
  const words = new Set([...(t.keywords ?? []), ...t.name.toLowerCase().split(/\W+/)].filter((w) => w.length > 2));
  const scored = TOOLS.filter((x) => x.slug !== t.slug).map((x) => {
    let s = 0;
    if (x.category === t.category) s += 3;
    if (x.also?.includes(t.category) || t.also?.includes(x.category)) s += 1;
    for (const w of x.name.toLowerCase().split(/\W+/)) if (words.has(w)) s += 2;
    for (const k of x.keywords ?? []) if (words.has(k)) s += 1;
    if (x.popular) s += 0.5;
    return { x, s };
  });
  return scored
    .sort((a, b) => b.s - a.s || a.x.name.localeCompare(b.x.name))
    .slice(0, n)
    .map((v) => v.x);
}

/** Hand-picked order for the home page; other tools flagged popular follow. */
const HOME_POPULAR = [
  'image-compress', 'pdf-merge', 'image-resize', 'qr-generator', 'pdf-compress', 'json-formatter',
  'word-counter', 'image-convert', 'pdf-to-images', 'images-to-pdf', 'password-generator', 'income-tax-calculator',
  'photo-editor', 'case-converter', 'emi-calculator', 'gst-calculator', 'pdf-split', 'video-to-gif',
  'upi-qr-generator', 'image-crop', 'pdf-sign', 'csv-to-json', 'audio-trimmer', 'screen-recorder',
];

/** 1..N for hand-picked tools, 100 for other popular tools, 0 otherwise. */
export function popularRank(t: ToolMeta): number {
  const i = HOME_POPULAR.indexOf(t.slug);
  return i >= 0 ? i + 1 : t.popular ? 100 : 0;
}

export function popularTools(n = 16): ToolMeta[] {
  const picked = HOME_POPULAR.map((s) => TOOL_MAP[s]).filter(Boolean);
  const rest = TOOLS.filter((t) => t.popular && !picked.includes(t));
  return [...picked, ...rest].slice(0, n);
}

// --- Validation ------------------------------------------------------------
export function validateRegistry(): string[] {
  const problems: string[] = [];
  const seen = new Map<string, string>();
  const icons = iconNodes as Record<string, unknown>;
  for (const t of TOOLS) {
    const where = `${t.category}/${t.slug}`;
    if (seen.has(t.slug)) problems.push(`Duplicate slug "${t.slug}" in ${seen.get(t.slug)} and ${t.category}`);
    seen.set(t.slug, t.category);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(t.slug)) problems.push(`${where}: slug must be kebab-case`);
    if (!t.name?.trim()) problems.push(`${where}: missing name`);
    if (!t.description?.trim()) problems.push(`${where}: missing description`);
    else if (t.description.length > 170) problems.push(`${where}: description longer than 170 characters`);
    if (!CATEGORY_MAP[t.category]) problems.push(`${where}: unknown category`);
    for (const a of t.also ?? []) if (!CATEGORY_MAP[a]) problems.push(`${where}: unknown also-category "${a}"`);
    if (t.icon && !icons[t.icon]) problems.push(`${where}: unknown Lucide icon "${t.icon}"`);
    if (!fs.existsSync(path.join(process.cwd(), 'src/tools', `${moduleId(t)}.ts`))) problems.push(`${where}: missing implementation src/tools/${moduleId(t)}.ts`);
  }
  return problems;
}

const problems = validateRegistry();
if (problems.length) {
  const msg = `Tool registry has ${problems.length} problem(s):\n - ` + problems.join('\n - ');
  if (import.meta.env.PROD && !process.env.ALLOW_REGISTRY_PROBLEMS) throw new Error(msg);
  else console.warn(msg);
}

export { CATEGORIES, CATEGORY_MAP };
