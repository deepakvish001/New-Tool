import type { ToolText } from '../types';
import { TOOL_MAP } from '../../tools/registry';

const files = import.meta.glob<{ default: ToolText }>('./tools/*.ts', { eager: true });
/** Hindi text per tool slug. A tool has a Hindi page when it has an entry here. */
export const HI: Record<string, ToolText> = Object.fromEntries(
  Object.entries(files)
    .map(([p, m]) => [p.split('/').pop()!.replace('.ts', ''), m.default] as const)
    .filter(([slug]) => TOOL_MAP[slug]),
);
export const hasHindi = (slug: string) => slug in HI;
