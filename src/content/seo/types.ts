/** Extra text for a tool page. It fills what the tool's metadata leaves out; `title` always wins. */
export interface SeoText {
  /** Start of the <title>, in the words people search for. No site name, at most 60 characters. */
  title?: string;
  about?: string;
  steps?: string[];
  faq?: { q: string; a: string }[];
}
export type SeoFile = Record<string, SeoText>;
