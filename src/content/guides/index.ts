import type { Guide } from './types';
import { TOOL_MAP } from '../../tools/registry';

const files = import.meta.glob<{ default: Guide }>(['./*.ts', '!./index.ts', '!./types.ts'], { eager: true });
export const GUIDES: Guide[] = Object.values(files)
  .map((m) => m.default)
  .sort((a, b) => b.updated.localeCompare(a.updated) || a.slug.localeCompare(b.slug));
for (const g of GUIDES)
  for (const s of [...g.tools, ...Object.values(g.text).flatMap((t) => t.sections.flatMap((x) => (x.tool ? [x.tool.slug] : [])))])
    if (!TOOL_MAP[s]) throw new Error(`Guide ${g.slug}: there is no tool "${s}"`);
export const guidesFor = (tool: string) => GUIDES.filter((g) => g.tools.includes(tool)).slice(0, 3);
