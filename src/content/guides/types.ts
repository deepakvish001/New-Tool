import type { Lang } from '../../i18n/chrome';

/** A how-to article at /guides/<slug>/ and, in Hindi, /hi/guides/<slug>/. */
export interface Guide {
  slug: string;
  /** Date of the last real change, YYYY-MM-DD. */
  updated: string;
  /** Slugs of the tools the guide uses, most important first. */
  tools: string[];
  text: Record<Lang, GuideText>;
}
export interface GuideText {
  h1: string;
  /** <title> without the site name, at most 60 characters. */
  title: string;
  /** 90 to 155 characters. */
  description: string;
  /** Answers the question straight away, in two or three sentences. */
  intro: string;
  sections: GuideSection[];
  faq: { q: string; a: string }[];
}
export interface GuideSection {
  h: string;
  p?: string[];
  /** Numbered steps. */
  steps?: string[];
  list?: string[];
  table?: { head: string[]; rows: string[][] };
  /** Shows a button that opens this tool, with settings if given. */
  tool?: { slug: string; set?: Record<string, string | number | boolean>; label: string };
}
