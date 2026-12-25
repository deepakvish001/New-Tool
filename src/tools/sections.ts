import type { CategoryId } from './types';

/** How categories are grouped in the header menu, home directory and footer. */
export const SECTIONS: { name: string; cats: CategoryId[] }[] = [
  { name: 'Files and media', cats: ['images', 'pdf', 'media', 'documents', 'files'] },
  { name: 'Everyday', cats: ['india', 'utilities', 'converters', 'health', 'education'] },
  { name: 'Work', cats: ['business', 'data', 'developer', 'design'] },
  { name: 'Words and AI', cats: ['ai', 'text', 'social', 'security'] },
];
