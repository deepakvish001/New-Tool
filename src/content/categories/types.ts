import type { CategoryId } from '../../tools/types';
/** Words for a category page: /pdf/ and, where there are Hindi tools, /hi/pdf/. */
export interface CategoryText {
  /** <title> without the site name, at most 60 characters. */
  title: string;
  /** Meta description, 90 to 155 characters. */
  description: string;
  /** One or two paragraphs under the tools: what people come here to do and which tool does it. */
  about: string[];
  faq: { q: string; a: string }[];
}
export type CategoryFile = Partial<Record<CategoryId, CategoryText>>;
