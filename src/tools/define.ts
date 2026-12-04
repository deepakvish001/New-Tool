import type { CategoryId, ToolMeta } from './types';

/** Declare the tools of one category folder. Used in src/tools/<category>/meta.ts. */
export function defineTools(category: CategoryId, tools: Omit<ToolMeta, 'category'>[]): ToolMeta[] {
  return tools.map((t) => ({ ...t, category }));
}
