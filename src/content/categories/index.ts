import type { CategoryFile } from './types';
import type { Lang } from '../../i18n/chrome';

const files = import.meta.glob<{ default: CategoryFile }>(['./en.ts', './hi.ts'], { eager: true });
export const CATEGORY_TEXT: Record<Lang, CategoryFile> = { en: files['./en.ts']?.default ?? {}, hi: files['./hi.ts']?.default ?? {} };
