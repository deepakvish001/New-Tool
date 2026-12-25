import type { SeoFile } from './types';

const files = import.meta.glob<{ default: SeoFile }>(['./*.ts', './more/*.ts', '!./index.ts', '!./types.ts'], { eager: true });
/** Extra page text per tool slug. */
export const SEO: SeoFile = {};
for (const m of Object.values(files)) for (const [slug, text] of Object.entries(m.default)) SEO[slug] = { ...SEO[slug], ...text };
