import type { CategoryId } from './types';

/** How categories are grouped in the side menu and footer. The colours in categories.ts run through this order. */
export const SECTIONS: { name: string; cats: CategoryId[] }[] = [
  { name: 'Everyday', cats: ['india', 'utilities', 'converters', 'health', 'education'] },
  { name: 'Files and media', cats: ['pdf', 'images', 'media', 'documents', 'files'] },
  { name: 'Work', cats: ['business', 'data', 'developer', 'design'] },
  { name: 'Words and AI', cats: ['ai', 'text', 'social', 'security'] },
];
