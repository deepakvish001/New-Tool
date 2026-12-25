import type { SeoFile } from './types';

const files = import.meta.glob<{ default: SeoFile }>(['./*.ts', '!./index.ts', '!./types.ts'], { eager: true });
/** Extra page text per tool slug. */
export const SEO: SeoFile = Object.assign({}, ...Object.values(files).map((m) => m.default));
