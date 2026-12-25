import type { CategoryId } from '../../tools/types';
import { CATEGORIES, TOOLS } from '../../tools/registry';
import { HI } from '.';

export const HI_CATS: Record<CategoryId, string> = { images: 'फ़ोटो', pdf: 'PDF', data: 'डेटा', developer: 'डेवलपर', text: 'टेक्स्ट', design: 'डिज़ाइन', files: 'फ़ाइलें', utilities: 'रोज़ के काम', business: 'बिज़नेस', social: 'सोशल', security: 'सुरक्षा', media: 'ऑडियो-वीडियो', india: 'भारत', ai: 'AI', education: 'पढ़ाई', health: 'सेहत', documents: 'कागज़ात', converters: 'कन्वर्टर' };
export const hiToolsIn = (id: CategoryId) => TOOLS.filter((t) => HI[t.slug] && (t.category === id || t.also?.includes(id)));
/** Categories with enough Hindi tools for a page of their own. */
export const hiCategories: CategoryId[] = CATEGORIES.map((c) => c.id).filter((id) => hiToolsIn(id).length >= 4);
