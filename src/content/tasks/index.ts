import type { TaskPage } from './types';
import type { Lang } from '../../i18n/chrome';
import { TOOL_MAP } from '../../tools/registry';
import { hasHindi } from '../../i18n/hi';

const files = import.meta.glob<{ default: TaskPage[] }>(['./*.ts', '!./index.ts', '!./types.ts'], { eager: true });
export const TASKS: TaskPage[] = Object.values(files).flatMap((m) => m.default);

const seen = new Set<string>();
for (const t of TASKS) {
  const key = `${t.tool}/${t.id}`;
  if (!TOOL_MAP[t.tool]) throw new Error(`Task page ${key}: there is no such tool`);
  if (seen.has(key)) throw new Error(`Task page ${key} is listed twice`);
  if (t.text.hi && !hasHindi(t.tool)) throw new Error(`Task page ${key}: the tool has no Hindi page`);
  seen.add(key);
}
/** "50kb" and "1mb" as a number, so that sizes stand in order whichever file they come from. */
const size = (id: string) => {
  const m = /^([\d.]+)(kb|mb|-lakh|-per-month|-percent)$/.exec(id);
  return m ? Number(m[1]) * (m[2] === 'mb' ? 1000 : 1) : NaN;
};
export const tasksOf = (tool: string, lang: Lang) => TASKS.filter((t) => t.tool === tool && t.text[lang]).sort((a, b) => size(a.id) - size(b.id) || 0);
