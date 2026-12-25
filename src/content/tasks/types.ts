import type { Lang } from '../../i18n/chrome';

/** One common job of a tool on its own page, with the tool already set up: /tools/image-resizer-kb/20kb/ */
export interface TaskPage {
  tool: string;
  /** Last part of the address. */
  id: string;
  /** Settings the tool opens with (option key -> value). */
  set: Record<string, string | number | boolean>;
  /** Hindi only when the tool has a Hindi page. */
  text: { en: TaskText } & Partial<Record<Lang, TaskText>>;
}
export interface TaskText {
  /** Short label for links, e.g. "20 KB". */
  label: string;
  h1: string;
  /** <title> without the site name, at most 60 characters. */
  title: string;
  /** 90 to 155 characters. */
  description: string;
  steps: string[];
  /** Facts that belong to this size or value only. */
  sections: { h: string; p: string[]; table?: { head: string[]; rows: string[][] } }[];
  faq: { q: string; a: string }[];
}
